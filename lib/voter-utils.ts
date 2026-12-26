import * as XLSX from "xlsx";

const BN_DIGITS = ["০","১","২","৩","৪","৫","৬","৭","৮","৯"];

export function toBn(num: string | number): string {
  return String(num).split("").map(d => (/\d/.test(d) ? BN_DIGITS[+d] : d)).join("");
}

export function bnToEnDigits(str: string): string {
  if (!str) return "";
  const map: Record<string, string> = {
    "০":"0","১":"1","২":"2","৩":"3","৪":"4",
    "৫":"5","৬":"6","৭":"7","৮":"8","৯":"9",
  };
  return String(str).replace(/[০-৯]/g, m => map[m] || m);
}

// বাংলা নাম নরমালাইজ
export function normalizeBn(text: string): string {
  if (!text) return "";
  let s = bnToEnDigits(String(text)).trim().toLowerCase();
  // উপাধি ও প্রিফিক্স বাদ
  s = s.replace(/(মোঃ|মোছাঃ|মোছা|মোসাঃ|মোহাম্মদ|মোঃ|মো\.|মোছা\.|মিস্টার|মিসেস)/g, " ");
  s = s.replace(/(বিবি|বেগম|খাতুন|আক্তার|আখতার|প্রাং|প্রামাণিক|সরকার|ফকির|আকন্দ|মন্ডল|মণ্ডল|মোল্লা|মোল্লা|সেখ|শেখ|মিয়া|মিয়া|সাকিদার|খন্দকার|জায়দার|সরদার|মীর|কাজী|চৌধুরী)/g, " ");
  // বানান ভ্যারিয়েশন
  s = s
    .replace(/আব্দুল|আবদুল|আব্দুর|আবদুর/g, "আবদুল")
    .replace(/ইছাহাক|ইসহাক/g, "ইসহাক")
    .replace(/রইছ|রইস|রইচ/g, "রইস")
    .replace(/মোখলেছার|মোখলেছুর/g, "মোখলেছুর")
    .replace(/আমেনা|আমিনা/g, "আমেনা")
    .replace(/ছালেহা|সালেহা/g, "সালেহা")
    .replace(/আছমা|আসমা/g, "আসমা")
    .replace(/রহিমা|রহিমা/g, "রহিমা");
  // ঈ/ী/ূ/ণ/ষ/শ/য/ড়/ঢ়/ঁ
  s = s
    .replace(/[ঈ]/g, "ই").replace(/[ী]/g, "ি")
    .replace(/[ঊ]/g, "উ").replace(/[ূ]/g, "ু")
    .replace(/[ষ]/g, "শ").replace(/[ণ]/g, "ন")
    .replace(/[য]/g, "জ").replace(/[ড়]/g, "র")
    .replace(/[ঢ়]/g, "ঢ").replace(/[ঁ]/g, "");
  return s.replace(/[^অ-হৎa-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

// বাংলা থেকে রোমান ফোনেটিক স্কেলিটন (বাংলিশ সার্চের জন্য)
export function toPhoneticSkeleton(text: string): string {
  const s = normalizeBn(text);
  const map: Record<string, string> = {
    "ক":"k","খ":"k","গ":"g","ঘ":"g","ঙ":"ng",
    "চ":"c","ছ":"c","জ":"j","ঝ":"j","ঞ":"n",
    "ট":"t","ঠ":"t","ড":"d","ঢ":"d","ণ":"n",
    "ত":"t","থ":"t","দ":"d","ধ":"d","ন":"n",
    "প":"p","ফ":"f","ব":"b","ভ":"v","ম":"m",
    "য":"j","র":"r","ল":"l","শ":"s","ষ":"s","স":"s","হ":"h",
    "অ":"a","আ":"a","ই":"i","ঈ":"i","উ":"u","ঊ":"u","এ":"e","ঐ":"o","ও":"o","ঔ":"o",
    "া":"a","ি":"i","ী":"i","ু":"u","ূ":"u","ে":"e","ৈ":"o","ো":"o","ৌ":"o","ং":"ng","ঃ":"","্":"",
  };
  let out = "";
  for (const ch of s) {
    out += map[ch] ?? ch;
  }
  return out
    .replace(/chh|ch/g, "c")
    .replace(/kh/g, "k")
    .replace(/gh/g, "g")
    .replace(/th/g, "t")
    .replace(/dh/g, "d")
    .replace(/ph|bh/g, "b")
    .replace(/sh/g, "s")
    .replace(/[aeiouy]+/g, "a")
    .replace(/(.)\1+/g, "$1")
    .replace(/[^a-z0-9]/g, "");
}

export function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

// ফাজি ম্যাচ স্কোর (বাংলা + বাংলিশ)
export function fuzzyScore(query: string, target: string): number {
  if (!query || !target) return 0;
  const qRaw = bnToEnDigits(query).trim().toLowerCase();
  const tRaw = bnToEnDigits(target).trim().toLowerCase();
  if (!qRaw || !tRaw) return 0;

  // সরাসরি ম্যাচ (সংখ্যা/ক্রমিক বা টেক্সট)
  if (tRaw === qRaw) return 100;
  if (tRaw.startsWith(qRaw)) return 95;
  if (tRaw.includes(qRaw)) return 88;

  const qNorm = normalizeBn(query);
  const tNorm = normalizeBn(target);
  if (!qNorm || !tNorm) return 0;
  if (tNorm === qNorm) return 100;
  if (tNorm.startsWith(qNorm)) return 92;
  if (tNorm.includes(qNorm)) return 84;

  // টোকেন ভিত্তিক ম্যাচ
  const qTokens = qNorm.split(" ").filter(Boolean);
  const tTokens = tNorm.split(" ").filter(Boolean);
  if (qTokens.length && tTokens.length) {
    let allFound = true;
    for (const qt of qTokens) {
      const found = tTokens.some(tt => {
        if (tt === qt || tt.startsWith(qt) || qt.startsWith(tt)) return true;
        const dist = levenshtein(qt, tt);
        const limit = qt.length <= 3 ? 1 : qt.length <= 6 ? 2 : 3;
        return dist <= limit;
      });
      if (!found) { allFound = false; break; }
    }
    if (allFound) return 78;
  }

  // ফোনেটিক স্কেলিটন (বাংলিশ ↔ বাংলা)
  const qSk = toPhoneticSkeleton(query);
  const tSk = toPhoneticSkeleton(target);
  if (qSk && tSk) {
    if (tSk === qSk) return 85;
    if (tSk.startsWith(qSk) || tSk.includes(qSk)) return 75;
    const dist = levenshtein(qSk, tSk);
    const limit = qSk.length <= 4 ? 1 : qSk.length <= 7 ? 2 : 3;
    if (dist <= limit) return 65;
  }

  // সরাসরি Levenshtein
  const dist2 = levenshtein(qNorm, tNorm);
  const limit2 = qNorm.length <= 3 ? 1 : qNorm.length <= 6 ? 2 : 3;
  if (dist2 <= limit2) return 55;

  return 0;
}

// ঠিকানা থেকে পাড়া বের করা
export function extractWard(address: string): string {
  if (!address) return "সাধারণ";
  const wards = ["উত্তর", "দক্ষিণ", "মধ্য", "মাদ্রাসা", "পশ্চিম", "সুলতান"];
  for (const w of wards) {
    if (address.includes(w)) return w;
  }
  return "সাধারণ";
}

// ঠিকানা নরমালাইজ
export function normalizeAddress(addr: string): string {
  if (!addr) return "";
  return String(addr)
    .replace(/বনভেটী|বনভিটি|বনভেট/g, "বনভেটি")
    .replace(/উত্তরপাড়া|উঃ\s*পাড়া|উত্তর\s*পাড়া/g, "উত্তর পাড়া")
    .replace(/দক্ষিণপাড়া|দঃ\s*পাড়া|দক্ষিণ\s*পাড়া/g, "দক্ষিণ পাড়া")
    .replace(/মধ্যপাড়া|মধ্য\s*পাড়া/g, "মধ্য পাড়া")
    .replace(/^\s*,+|,+\s*$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// নামের কোর (ফ্যামিলি ম্যাচিংয়ের জন্য)
export function coreName(name: string): string {
  return normalizeBn(name).replace(/[^অ-হৎ\s]/g, "").trim();
}

// এক্সেল পার্স করা
export interface ParsedVoter {
  serial_no: string;
  voter_no: string;
  name: string;
  gender: "male" | "female";
  father_husband_name: string;
  mother_name: string;
  occupation: string;
  birth_date: string;
  age: number | null;
  address_full: string;
  ward_name: string;
  family_id: string;
  area_id: string;
}

function calcAgeFromBirth(birth: string): number | null {
  if (!birth) return null;
  const en = bnToEnDigits(birth).replace(/[-.]/g, "/");
  const parts = en.split("/").map(x => parseInt(x, 10));
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  let d = parts[0], m = parts[1], y = parts[2];
  if (y < 100) y += 2000;
  const dob = new Date(y, m - 1, d);
  if (isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const md = now.getMonth() - dob.getMonth();
  if (md < 0 || (md === 0 && now.getDate() < dob.getDate())) age--;
  return age >= 18 && age <= 120 ? age : null;
}

export function parseVoterExcel(file: File, areaId: string, gender: "male" | "female"): Promise<ParsedVoter[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: "array" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
        const voters: ParsedVoter[] = [];

        for (let i = 0; i < rows.length; i++) {
          const r = rows[i];
          if (!r || r.length < 2) continue;
          const serialRaw = String(r[0] ?? "").trim();
          const nameRaw = String(r[1] ?? "").trim();
          // হেডার বা খালি বা কর্তন বাদ
          if (!nameRaw || nameRaw.includes("ভোটারের নাম") || nameRaw.includes("কর্তন")) continue;
          if (!serialRaw && !nameRaw) continue;

          const serial = bnToEnDigits(serialRaw).replace(/[^0-9]/g, "").padStart(3, "0");
          const voterNo = bnToEnDigits(String(r[2] ?? "")).trim();
          if (!voterNo) continue; // কর্তন করা / খালি ভোটার বাদ

          const name = nameRaw;
          const father = String(r[3] ?? "").trim();
          const mother = String(r[4] ?? "").trim();
          const occ = String(r[5] ?? "").trim();
          const birth = String(r[6] ?? "").trim();
          const addr = normalizeAddress(String(r[7] ?? "").trim());

          const familyKey = `${coreName(father)}|${coreName(mother)}`;
          const age = calcAgeFromBirth(birth);

          voters.push({
            serial_no: serial,
            voter_no: voterNo,
            name,
            gender,
            father_husband_name: father,
            mother_name: mother,
            occupation: occ,
            birth_date: birth,
            age,
            address_full: addr,
            ward_name: extractWard(addr),
            family_id: familyKey,
            area_id: areaId,
          });
        }
        resolve(voters);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

// ফ্যামিলি গ্রুপিং অপ্টিমাইজ (পুরুষ ↔ মহিলা ক্রস-ম্যাচ)
export function refineFamilyIds(voters: any[]): any[] {
  // নিজের নামের কোর ম্যাপ (যারা পরিবারের প্রধান/স্বামী/বাবা হতে পারে)
  const selfMap = new Map<string, string>();
  for (const v of voters) {
    const core = coreName(v.name);
    if (core && v.family_id) {
      if (!selfMap.has(core)) selfMap.set(core, v.family_id);
    }
  }
  return voters.map(v => {
    const fCore = coreName(v.father_husband_name);
    if (fCore && selfMap.has(fCore)) {
      return { ...v, family_id: selfMap.get(fCore)! };
    }
    return v;
  });
}

// স্লিপ প্রিন্ট HTML
export function printVoterSlip(voter: any, size: "58mm" | "80mm" | "A4") {
  const w = window.open("", "_blank", "width=420,height=640");
  if (!w) return;
  const html = `<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8" />
<title>ভোটার স্লিপ</title>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&display=swap" rel="stylesheet">
<style>
  @page { size: ${size === "A4" ? "A4" : `${size} auto`}; margin: ${size === "A4" ? "12mm" : "2mm"}; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Hind Siliguri', sans-serif; color: #0f172a; background: #fff; }
  .slip {
    width: ${size === "58mm" ? "54mm" : size === "80mm" ? "76mm" : "170mm"};
    margin: 0 auto; padding: ${size === "A4" ? "18px" : "6px"};
    border: ${size === "A4" ? "2px solid #059669" : "1px dashed #64748b"};
    border-radius: ${size === "A4" ? "10px" : "4px"};
  }
  .head { text-align: center; border-bottom: 1px dashed #64748b; padding-bottom: 5px; margin-bottom: 6px; }
  .head h1 { font-size: ${size === "A4" ? "18px" : "12px"}; color: #047857; }
  .head p { font-size: ${size === "A4" ? "12px" : "9px"}; color: #475569; }
  .row { display: flex; justify-content: space-between; font-size: ${size === "A4" ? "14px" : "10px"}; padding: 2px 0; border-bottom: 1px dotted #e2e8f0; }
  .row span:first-child { color: #64748b; }
  .row span:last-child { font-weight: 700; text-align: right; max-width: 65%; }
  .serial { font-size: ${size === "A4" ? "22px" : "15px"}; font-weight: 800; color: #059669; text-align: center; margin: 4px 0; }
  .foot { text-align: center; margin-top: 6px; padding-top: 5px; border-top: 1px dashed #64748b; }
  .foot p { font-size: ${size === "A4" ? "12px" : "9px"}; font-weight: 700; }
  .foot small { font-size: ${size === "A4" ? "11px" : "8px"}; color: #475569; }
</style>
</head>
<body>
  <div class="slip">
    <div class="head">
      <h1>বনভেটি ইউনিয়ন পরিষদ নির্বাচন ২০২৫</h1>
      <p>প্রার্থী: মোঃ আব্দুল করিম • মেম্বার</p>
    </div>
    <div class="serial">ক্রমিক নং: ${toBn(voter.serial_no || "")}</div>
    <div class="row"><span>নাম</span><span>${voter.name || ""}</span></div>
    <div class="row"><span>পিতা/স্বামী</span><span>${voter.father_husband_name || ""}</span></div>
    <div class="row"><span>মাতা</span><span>${voter.mother_name || ""}</span></div>
    <div class="row"><span>পেশা</span><span>${voter.occupation || "-"}</span></div>
    <div class="row"><span>জন্ম তারিখ</span><span>${voter.birth_date || "-"}</span></div>
    <div class="row"><span>পাড়া</span><span>${voter.ward_name || "-"}</span></div>
    <div class="row"><span>ঠিকানা</span><span>${voter.address_full || ""}</span></div>
    <div class="foot">
      <p>আপনার মূল্যবান ভোট দিন 🗳️</p>
      <small>তারিখ: ০১/০১/২০২৫ • সকাল ৮টা - বিকাল ৪টা</small>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;
  w.document.write(html);
  w.document.close();
}
