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

export function normalizeBn(text: string, stripTitles = true): string {
  if (!text || text === "-" || text === "অস্পষ্ট") return "";
  let s = bnToEnDigits(String(text)).toLowerCase().trim();

  s = s
    .replace(/মোছাঃ|মোছা\.|মোছাম্মৎ|মোসাম্মৎ/g, "মোছা")
    .replace(/মোহাম্মদ|মোহাম্মাদ|মোহাঃ|মোঃ|মো\./g, "মো")
    .replace(/আব্দুল|আবদুল|আঃ/g, "আবদুল")
    .replace(/আব্দুর|আবদুর/g, "আবদুর")
    .replace(/আব্দুস|আবদুস/g, "আবদুস")
    .replace(/আলহাজ্ব|আলহাজ|হাজী|মৃতা|মৃত/g, "");

  s = s.replace(/[।,.\-:ঃ()\[\]{}"'ঁ=]/g, " ");

  s = s
    .replace(/ী/g, "ি")
    .replace(/ঈ/g, "ই")
    .replace(/ূ/g, "ু")
    .replace(/ঊ/g, "উ")
    .replace(/[শষ]/g, "স")
    .replace(/য/g, "জ")
    .replace(/ণ/g, "ন")
    .replace(/[ড়ঢ়]/g, "র")
    .replace(/ং/g, "ঙ")
    .replace(/ৎ/g, "ত")
    .replace(/ক্ষ/g, "খ")
    .replace(/জ্ঞ/g, "গ")
    .replace(/্য/g, "")
    .replace(/্ব/g, "")
    .replace(/্/g, "");

  if (stripTitles) {
    s = s.replace(/(বিবি|বেগম|খাতুন|আক্তার|আখতার|নেছা|বেওয়া|প্রাং|প্রামাণিক|সরকার|ফকির|আকন্দ|মন্ডল|মণ্ডল|মোল্লা|সেখ|শেখ|মিয়া|মিয়া|সাকিদার|খন্দকার|জায়দার|সরদার|মীর|কাজী|চৌধুরী|দপ্তরী|খাঁ|শাহ)/g, " ");
  }

  // ✅ সব বাংলা অক্ষর ও কার (মাত্রা) অক্ষুণ্ণ রাখে
  return s.replace(/[^\u0980-\u09FFa-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

export function coreName(name: string): string {
  const norm = normalizeBn(name, true);
  if (!norm) return "";
  return norm.replace(/^(মোছা|মো|মিস|মিসেস|শ্রী|শ্রীমতি)\s+/g, "").trim();
}

function transliterateChar(ch: string): string {
  const map: Record<string, string> = {
    "ক":"k","খ":"k","গ":"g","ঘ":"g","ঙ":"ng",
    "চ":"c","ছ":"c","জ":"j","ঝ":"j","ঞ":"n",
    "ট":"t","ঠ":"t","ড":"d","ঢ":"d","ণ":"n",
    "ত":"t","থ":"t","দ":"d","ধ":"d","ন":"n",
    "প":"p","ফ":"f","ব":"b","ভ":"v","ম":"m",
    "য":"j","র":"r","ল":"l","শ":"s","ষ":"s","স":"s","হ":"h",
    "অ":"o","আ":"a","ই":"i","ঈ":"i","উ":"u","ঊ":"u","এ":"e","ঐ":"oi","ও":"o","ঔ":"ou",
    "া":"a","ি":"i","ী":"i","ু":"u","ূ":"u","ে":"e","ৈ":"oi","ো":"o","ৌ":"ou","ং":"ng","ঃ":"","্":"",
    "ড়":"r","ঢ়":"r","য়":"y","ৎ":"t",
  };
  return map[ch] ?? (/[a-z0-9]/.test(ch) ? ch : " ");
}

export function phonetic(text: string): string {
  if (!text) return "";
  const s = normalizeBn(text, false);
  let out = "";
  for (const ch of s) out += transliterateChar(ch);
  out = out.toLowerCase()
    .replace(/z/g, "j").replace(/x/g, "ks").replace(/q/g, "k")
    .replace(/c(?!h)/g, "k").replace(/ch/g, "c")
    .replace(/ph/g, "f").replace(/bh/g, "v").replace(/sh/g, "s").replace(/w/g, "v")
    .replace(/([a-z])\1+/g, "$1");
  return out.replace(/\s+/g, " ").trim();
}

export function consonantSkeleton(text: string): string {
  const ph = phonetic(text);
  return ph.split(/\s+/).map(w => w.replace(/[aeiou]/g, "")).filter(Boolean).join(" ").trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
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

export function fuzzyScore(query: string, target?: string | null): number {
  if (!query || !target) return 0;
  const qRaw = String(query).trim();
  const tRaw = String(target).trim();
  if (!qRaw || !tRaw) return 0;

  const qEn = bnToEnDigits(qRaw);
  const qDigits = qEn.replace(/[^0-9]/g, "");
  const digitsOnly = /^[0-9\s#]+$/.test(qEn.trim()) && qDigits.length > 0;
  if (digitsOnly) {
    const tDigits = bnToEnDigits(tRaw).replace(/[^0-9]/g, "");
    if (!tDigits) return 0;
    const numQ = parseInt(qDigits, 10);
    const numT = parseInt(tDigits, 10);
    if (!isNaN(numQ) && !isNaN(numT) && numQ === numT) return 100;
    const qPad = qDigits.padStart(3, "0");
    const tPad = tDigits.padStart(3, "0");
    if (tPad === qPad) return 100;
    if (tPad.startsWith(qPad) || tPad.endsWith(qPad)) return 75;
    return 0;
  }

  if (qRaw.length < 2) return 0;

  const targetLower = tRaw.toLowerCase();
  const queryLower = qRaw.toLowerCase();

  if (targetLower === queryLower) return 100;
  if (targetLower.startsWith(queryLower)) return 92;
  if (targetLower.includes(queryLower)) return 82;

  const qNorm = normalizeBn(qRaw);
  const tNorm = normalizeBn(tRaw);
  if (!tNorm || !qNorm) return 0;

  if (tNorm === qNorm) return 100;
  if (tNorm.startsWith(qNorm + " ") || tNorm === qNorm) return 94;
  if (tNorm.endsWith(" " + qNorm)) return 90;
  if (qNorm.length >= 4 && tNorm.includes(qNorm)) return 80;

  const qTokens = qNorm.split(/\s+/).filter(w => w.length >= 2);
  const tTokens = tNorm.split(/\s+/).filter(w => w.length >= 2);

  if (qTokens.length && tTokens.length) {
    let exactTokenMatches = 0;
    let fuzzyTokenMatches = 0;
    let sum = 0;

    for (const qt of qTokens) {
      let best = 0;
      for (const tt of tTokens) {
        if (tt === qt) { best = 100; break; }
        if (qt.length >= 3 && tt.startsWith(qt)) best = Math.max(best, 86);
        if (qt.length >= 3 && qt.startsWith(tt) && qt.length - tt.length <= 2) best = Math.max(best, 78);
        const maxErr = qt.length <= 3 ? 0 : qt.length <= 5 ? 1 : 2;
        if (maxErr > 0) {
          const d = levenshtein(qt, tt);
          if (d <= maxErr) {
            const sim = 1 - d / Math.max(qt.length, tt.length);
            best = Math.max(best, Math.round(sim * 72));
          }
        }
      }
      if (best >= 90) exactTokenMatches++;
      if (best >= 60) fuzzyTokenMatches++;
      if (best > 0) sum += best;
    }

    if (exactTokenMatches === qTokens.length) return 95;
    if (exactTokenMatches >= Math.ceil(qTokens.length * 0.6) && fuzzyTokenMatches === qTokens.length) {
      return Math.min(86, Math.round(sum / qTokens.length));
    }
    if (fuzzyTokenMatches === qTokens.length && qTokens.every(t => t.length >= 4)) {
      return Math.min(68, Math.round(sum / qTokens.length));
    }
  }

  if (qNorm.length >= 3) {
    const qPh = phonetic(qRaw);
    const tPh = phonetic(tRaw);
    if (qPh && tPh && qPh.length >= 3) {
      if (tPh === qPh) return 88;
      if (tPh.startsWith(qPh) && qPh.length >= 4) return 80;
      const qT = qPh.split(/\s+/).filter(t => t.length >= 3);
      const tT = tPh.split(/\s+/).filter(Boolean);
      if (qT.length && tT.length) {
        let all = true, total = 0;
        for (const qt of qT) {
          let best = 0;
          for (const tt of tT) {
            if (tt === qt) { best = 100; break; }
            if (tt.startsWith(qt) && qt.length >= 4) best = Math.max(best, 85);
            if (qt.length >= 5 && levenshtein(qt, tt) <= 1) best = Math.max(best, 74);
          }
          if (!best) { all = false; break; }
          total += best;
        }
        if (all) return Math.min(80, Math.round(total / qT.length));
      }
    }
  }

  return 0;
}

export function extractWard(address: string): string {
  if (!address) return "সাধারণ";
  for (const w of ["উত্তর", "দক্ষিণ", "মধ্য", "মাদ্রাসা", "পশ্চিম", "সুলতান"]) {
    if (address.includes(w)) return w;
  }
  return "সাধারণ";
}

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
  upload_id?: string;
}

export function extractBirthYear(dob?: string | null): number | null {
  if (!dob) return null;
  const eng = bnToEnDigits(dob);
  const match = eng.match(/(19\d{2}|20\d{2})/);
  return match ? parseInt(match[1], 10) : null;
}

function calcAgeFromBirth(birth: string): number | null {
  const y = extractBirthYear(birth);
  if (!y) return null;
  const age = new Date().getFullYear() - y;
  return age >= 18 && age <= 120 ? age : null;
}

export function parseVoterExcel(
  file: File,
  areaId: string,
  gender: "male" | "female",
  uploadId?: string
): Promise<ParsedVoter[]> {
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
          if (!nameRaw || nameRaw.includes("ভোটারের নাম") || nameRaw.includes("কর্তন")) continue;
          if (!serialRaw && !nameRaw) continue;

          const serial = bnToEnDigits(serialRaw).replace(/[^0-9]/g, "").padStart(3, "0");
          const voterNo = bnToEnDigits(String(r[2] ?? "")).trim();
          if (!voterNo) continue;

          const name = nameRaw;
          const father = String(r[3] ?? "").trim();
          const mother = String(r[4] ?? "").trim();
          const occ = String(r[5] ?? "").trim();
          const birth = String(r[6] ?? "").trim();
          const addr = normalizeAddress(String(r[7] ?? "").trim());
          const familyKey = `${coreName(father)}|${coreName(mother)}`;

          voters.push({
            serial_no: serial,
            voter_no: voterNo,
            name,
            gender,
            father_husband_name: father,
            mother_name: mother,
            occupation: occ,
            birth_date: birth,
            age: calcAgeFromBirth(birth),
            address_full: addr,
            ward_name: extractWard(addr),
            family_id: familyKey,
            area_id: areaId,
            upload_id: uploadId,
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

export type RelationType =
  | "বাবা"
  | "মা"
  | "নির্বাচিত ভোটার"
  | "আপন ভাই / বোন"
  | "সম্ভাব্য ভাই / বোন"
  | "সন্তান"
  | "স্বামী / স্ত্রী";

export interface FamilyVoter {
  id: string;
  name: string;
  gender: string;
  father_husband_name?: string | null;
  mother_name?: string | null;
  address_full?: string | null;
  ward_name?: string | null;
  birth_date?: string | null;
  serial_no?: string;
  area_id?: string | null;
  occupation?: string | null;
  slip_given?: boolean;
  is_starred?: boolean;
}

export interface FamilyRelation<T = any> {
  voter: T;
  relation: RelationType;
  priority: number;
}

export function isSamePersonName(coreA: string, coreB: string): boolean {
  if (!coreA || !coreB || coreA.length < 3 || coreB.length < 3) return false;
  if (coreA === coreB) return true;
  const noSpaceA = coreA.replace(/\s+/g, "");
  const noSpaceB = coreB.replace(/\s+/g, "");
  if (noSpaceA === noSpaceB) return true;
  if (Math.abs(noSpaceA.length - noSpaceB.length) <= 1 && noSpaceA.length >= 5) {
    return levenshtein(noSpaceA, noSpaceB) <= 1;
  }
  return false;
}

const RELATION_PRIORITY: Record<RelationType, number> = {
  "বাবা": 1,
  "মা": 2,
  "নির্বাচিত ভোটার": 3,
  "আপন ভাই / বোন": 4,
  "স্বামী / স্ত্রী": 5,
  "সন্তান": 6,
  "সম্ভাব্য ভাই / বোন": 7,
};

export function computeFamilyForTarget<T extends FamilyVoter>(
  target: T,
  allVoters: T[]
): FamilyRelation<T>[] {
  const aName = coreName(target.name);
  const aFather = coreName(target.father_husband_name || "");
  const aMother = coreName(target.mother_name || "");
  const aYear = extractBirthYear(target.birth_date);
  const aWard = (target.ward_name || "").trim();
  const aAddr = normalizeAddress(target.address_full || "");

  // নাম মেলানোর কঠোর নিয়ম: হুবহু, অথবা এক-অক্ষরের বানান ভুল (দুই নামই >=৫ অক্ষরের হলে)
  const strictSame = (a: string, b: string): boolean => {
    if (!a || !b) return false;
    if (a === b) return true;
    const x = a.replace(/\s+/g, "");
    const y = b.replace(/\s+/g, "");
    if (x === y) return true;
    if (x.length < 5 || y.length < 5) return false;
    if (Math.abs(x.length - y.length) > 1) return false;
    return levenshtein(x, y) <= 1;
  };

  const sameArea = (b: T) => !target.area_id || !b.area_id || target.area_id === b.area_id;

  const sameWard = (b: T) => {
    const bw = (b.ward_name || "").trim();
    if (!aWard || aWard === "সাধারণ" || !bw || bw === "সাধারণ") return true;
    return aWard === bw;
  };

  const sameAddrExact = (b: T) => {
    const ba = normalizeAddress(b.address_full || "");
    return !!aAddr && !!ba && aAddr === ba;
  };

  const candidates = allVoters.filter(b => b.id !== target.id && sameArea(b));

  const relations: FamilyRelation<T>[] = [
    { voter: target, relation: "নির্বাচিত ভোটার", priority: RELATION_PRIORITY["নির্বাচিত ভোটার"] },
  ];
  const added = new Set<string>([target.id]);

  const pushRel = (b: T, relation: RelationType) => {
    if (added.has(b.id)) return;
    added.add(b.id);
    relations.push({ voter: b, relation, priority: RELATION_PRIORITY[relation] || 9 });
  };

  // ১) আপন ভাই / বোন — বাবা ও মা দুজনেই মেলে
  const siblings: T[] = [];
  for (const b of candidates) {
    const bFather = coreName(b.father_husband_name || "");
    const bMother = coreName(b.mother_name || "");
    if (strictSame(aFather, bFather) && strictSame(aMother, bMother)) {
      siblings.push(b);
    }
  }
  siblings.sort((x, y) => String(x.serial_no || "").localeCompare(String(y.serial_no || "")));
  siblings.forEach(b => pushRel(b, "আপন ভাই / বোন"));

  // ২) বাবা — শুধু সবচেয়ে উপযুক্ত একজন
  if (aFather.length >= 3) {
    let best: { b: T; score: number } | null = null;
    for (const b of candidates) {
      if (added.has(b.id) || b.gender !== "male") continue;
      if (!strictSame(aFather, coreName(b.name))) continue;
      if (!sameWard(b) && !sameAddrExact(b)) continue;
      const bYear = extractBirthYear(b.birth_date);
      let score = sameAddrExact(b) ? 90 : 60;
      if (aYear && bYear) {
        const diff = aYear - bYear;
        if (diff < 15 || diff > 55) continue;
        score += Math.max(0, 50 - Math.abs(diff - 28));
      }
      if (!best || score > best.score) best = { b, score };
    }
    if (best) pushRel(best.b, "বাবা");
  }

  // ৩) মা — শুধু সবচেয়ে উপযুক্ত একজন
  if (aMother.length >= 3) {
    let best: { b: T; score: number } | null = null;
    for (const b of candidates) {
      if (added.has(b.id) || b.gender !== "female") continue;
      if (!strictSame(aMother, coreName(b.name))) continue;
      if (!sameWard(b) && !sameAddrExact(b)) continue;
      const bYear = extractBirthYear(b.birth_date);
      let score = sameAddrExact(b) ? 90 : 60;
      if (aYear && bYear) {
        const diff = aYear - bYear;
        if (diff < 15 || diff > 48) continue;
        score += Math.max(0, 50 - Math.abs(diff - 25));
      }
      if (!best || score > best.score) best = { b, score };
    }
    if (best) pushRel(best.b, "মা");
  }

  // ৪) স্বামী / স্ত্রী — D কলামের নাম অন্য ভোটারের নামের সাথে মিল + বয়স কাছাকাছি
  if (aFather.length >= 3) {
    let best: { b: T; score: number } | null = null;
    for (const b of candidates) {
      if (added.has(b.id) || b.gender === target.gender) continue;
      if (!strictSame(aFather, coreName(b.name))) continue;
      const bYear = extractBirthYear(b.birth_date);
      if (aYear && bYear && Math.abs(aYear - bYear) > 12) continue;
      let score = 70;
      if (aYear && bYear) score = 100 - Math.abs(aYear - bYear);
      if (sameAddrExact(b)) score += 20;
      if (!best || score > best.score) best = { b, score };
    }
    if (best) pushRel(best.b, "স্বামী / স্ত্রী");
  }

  // ৫) সন্তান — টার্গেটের নাম = অন্য ভোটারের বাবা/মায়ের নাম
  if (aName.length >= 3) {
    for (const b of candidates) {
      if (added.has(b.id)) continue;
      const bFather = coreName(b.father_husband_name || "");
      const bMother = coreName(b.mother_name || "");
      if (!strictSame(aName, bFather) && !strictSame(aName, bMother)) continue;
      if (!sameWard(b) && !sameAddrExact(b)) continue;
      const bYear = extractBirthYear(b.birth_date);
      if (aYear && bYear && aYear - bYear < 15) continue;
      pushRel(b, "সন্তান");
    }
  }

  // ৬) সম্ভাব্য ভাই / বোন — শুধু বাবা মিললেই নয়; মা-ও কাছাকাছি অথবা ঠিকানা হুবহু এক হতে হবে
  for (const b of candidates) {
    if (added.has(b.id)) continue;
    const bFather = coreName(b.father_husband_name || "");
    if (aFather.length < 4 || !strictSame(aFather, bFather)) continue;
    const bYear = extractBirthYear(b.birth_date);
    const ydiff = aYear && bYear ? Math.abs(aYear - bYear) : null;
    if (ydiff !== null && ydiff > 20) continue;

    const bMother = coreName(b.mother_name || "");
    let motherClose = false;
    if (aMother.length >= 3 && bMother.length >= 3) {
      const x = aMother.replace(/\s+/g, "");
      const y = bMother.replace(/\s+/g, "");
      motherClose = Math.abs(x.length - y.length) <= 1 && levenshtein(x, y) <= 1;
    }

    if (motherClose || sameAddrExact(b)) {
      pushRel(b, "সম্ভাব্য ভাই / বোন");
    }
  }

  relations.sort((a, b) => a.priority - b.priority);
  return relations;
}
