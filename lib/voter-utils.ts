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
  if (!text) return "";
  let s = bnToEnDigits(String(text)).trim().toLowerCase();
  if (stripTitles) {
    s = s.replace(/(মোঃ|মোছাঃ|মোছা|মোসাঃ|মোহাম্মদ|মো\.|মোছা\.|মিস্টার|মিসেস|মৃতা|মৃত)/g, " ");
    s = s.replace(/(বিবি|বেগম|খাতুন|আক্তার|আখতার|প্রাং|প্রামাণিক|সরকার|ফকির|আকন্দ|মন্ডল|মণ্ডল|মোল্লা|সেখ|শেখ|মিয়া|মিয়া|সাকিদার|খন্দকার|জায়দার|সরদার|মীর|কাজী|চৌধুরী)/g, " ");
  }
  s = s
    .replace(/আব্দুল|আবদুল|আব্দুর|আবদুর/g, "আবদুল")
    .replace(/ইছাহাক|ইসহাক/g, "ইসহাক")
    .replace(/রইছ|রইস|রইচ/g, "রইস")
    .replace(/মোখলেছার|মোখলেছুর/g, "মোখলেছুর")
    .replace(/আমেনা|আমিনা/g, "আমেনা")
    .replace(/ছালেহা|সালেহা/g, "সালেহা")
    .replace(/আছমা|আসমা/g, "আসমা")
    .replace(/[ঈ]/g, "ই").replace(/[ী]/g, "ি")
    .replace(/[ঊ]/g, "উ").replace(/[ূ]/g, "ু")
    .replace(/[ষ]/g, "শ").replace(/[ণ]/g, "ন")
    .replace(/[য]/g, "জ").replace(/[ড়]/g, "র")
    .replace(/[ঢ়]/g, "ঢ").replace(/[ঁ]/g, "");
  return s.replace(/[^অ-হৎa-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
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
  const digitsOnly = /^[0-9\s]+$/.test(qEn.trim()) && qDigits.length > 0;
  if (digitsOnly) {
    const tDigits = bnToEnDigits(tRaw).replace(/[^0-9]/g, "");
    if (!tDigits) return 0;
    const qPad = qDigits.padStart(3, "0");
    const tPad = tDigits.padStart(3, "0");
    if (qPad === tPad) return 100;
    if (tPad.startsWith(qPad) || tPad.endsWith(qPad)) return 88;
    return 0;
  }

  if (qRaw.length < 2) return 0;

  const qNorm = normalizeBn(qRaw);
  const tNorm = normalizeBn(tRaw);
  if (!tNorm) return 0;

  if (qNorm) {
    if (tNorm === qNorm) return 100;
    if (tNorm.startsWith(qNorm + " ")) return 96;
    if (tNorm.endsWith(" " + qNorm)) return 93;
    if (qNorm.length >= 3 && tNorm.includes(qNorm)) return 88;

    const qTokens = qNorm.split(/\s+/).filter(Boolean);
    const tTokens = tNorm.split(/\s+/).filter(Boolean);
    if (qTokens.length && tTokens.length) {
      let matched = 0, sum = 0;
      for (const qt of qTokens) {
        let best = 0;
        for (const tt of tTokens) {
          if (tt === qt) { best = 100; break; }
          if (tt.startsWith(qt) && qt.length >= 2) best = Math.max(best, 88);
          if (qt.startsWith(tt) && tt.length >= 3 && qt.length - tt.length <= 2) best = Math.max(best, 80);
          if (qt.length >= 4 && tt.length >= 4) {
            const d = levenshtein(qt, tt);
            if (d <= 1) best = Math.max(best, 82);
            else if (qt.length >= 6 && d <= 2) best = Math.max(best, 70);
          }
        }
        if (best > 0) { matched++; sum += best; }
      }
      if (qTokens.length > 0 && matched === qTokens.length) return Math.round(sum / qTokens.length);
      if (qTokens.length >= 2 && matched >= Math.ceil(qTokens.length / 2)) return Math.round((sum / qTokens.length) * 0.85);
    }
  }

  const qPh = phonetic(qRaw);
  const tPh = phonetic(tRaw);
  if (qPh && tPh) {
    if (tPh === qPh) return 95;
    if (qPh.length >= 3 && tPh.startsWith(qPh)) return 90;
    if (qPh.length >= 4 && tPh.includes(qPh)) return 84;
    const qT = qPh.split(/\s+/).filter(t => t.length >= 2);
    const tT = tPh.split(/\s+/).filter(Boolean);
    if (qT.length && tT.length) {
      let all = true, total = 0;
      for (const qt of qT) {
        let best = 0;
        for (const tt of tT) {
          if (tt === qt) { best = 100; break; }
          if (tt.startsWith(qt) && qt.length >= 3) best = Math.max(best, 92);
          if (qt.startsWith(tt) && tt.length >= 3) best = Math.max(best, 85);
          if (qt.length >= 5 && levenshtein(qt, tt) <= 1) best = Math.max(best, 82);
        }
        if (!best) { all = false; break; }
        total += best;
      }
      if (all) return Math.round(total / qT.length);
    }
  }

  const qSk = consonantSkeleton(qRaw);
  const tSk = consonantSkeleton(tRaw);
  if (qSk && tSk) {
    const a = qSk.replace(/\s+/g, "");
    const b = tSk.replace(/\s+/g, "");
    if (a && b) {
      if (a === b) return 92;
      if (a.length >= 3 && (b.startsWith(a) || b.includes(a))) return 86;
      if (a.length >= 4 && levenshtein(a, b) <= 1) return 78;
      if (a.length >= 7 && levenshtein(a, b) <= 2) return 70;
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

// ফ্যামিলি ম্যাচিংয়ের জন্য — উপাধি রাখে, শুধু মোঃ/মোছাঃ বাদ দেয়
export function coreName(name: string): string {
  if (!name) return "";
  let s = bnToEnDigits(String(name)).trim().toLowerCase();
  s = s.replace(/(মোঃ|মোছাঃ|মোছা|মোসাঃ|মোহাম্মদ|মো\.|মোছা\.|মিস্টার|মিসেস|মৃতা|মৃত)/g, " ");
  s = s
    .replace(/আব্দুল|আবদুল|আব্দুর|আবদুর/g, "আবদুল")
    .replace(/ইছাহাক|ইসহাক/g, "ইসহাক")
    .replace(/রইছ|রইস|রইচ/g, "রইস")
    .replace(/[ঈ]/g, "ই").replace(/[ী]/g, "ি")
    .replace(/[ঊ]/g, "উ").replace(/[ূ]/g, "ু")
    .replace(/[ষ]/g, "শ").replace(/[ণ]/g, "ন")
    .replace(/[য]/g, "জ").replace(/[ড়]/g, "র")
    .replace(/[ঢ়]/g, "ঢ").replace(/[ঁ]/g, "");
  return s.replace(/[^অ-হৎa-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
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

function calcAgeFromBirth(birth: string): number | null {
  if (!birth) return null;
  const en = bnToEnDigits(birth).replace(/[-.]/g, "/");
  const parts = en.split("/").map(x => parseInt(x, 10));
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  let [d, m, y] = parts;
  if (y < 100) y += 2000;
  const dob = new Date(y, m - 1, d);
  if (isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const md = now.getMonth() - dob.getMonth();
  if (md < 0 || (md === 0 && now.getDate() < dob.getDate())) age--;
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

export interface FamilyVoter {
  id: string;
  name: string;
  gender: string;
  father_husband_name?: string | null;
  mother_name?: string | null;
  address_full?: string | null;
  ward_name?: string | null;
  family_id?: string | null;
  birth_date?: string | null;
  age?: number | null;
  area_id?: string | null;
}

export function computeFamilies<T extends FamilyVoter>(voters: T[]) {
  const n = voters.length;
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const union = (a: number, b: number) => {
    const ra = find(a), rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  const getAge = (v: T): number | null => {
    if (typeof v.age === "number" && v.age > 0) return v.age;
    if (!v.birth_date) return null;
    const en = bnToEnDigits(v.birth_date).replace(/[-.]/g, "/");
    const parts = en.split("/").map(x => parseInt(x, 10));
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    let [d, m, y] = parts;
    if (y < 100) y += 2000;
    const dob = new Date(y, m - 1, d);
    if (isNaN(dob.getTime())) return null;
    const now = new Date();
    let a = now.getFullYear() - dob.getFullYear();
    const md = now.getMonth() - dob.getMonth();
    if (md < 0 || (md === 0 && now.getDate() < dob.getDate())) a--;
    return a > 0 && a < 120 ? a : null;
  };

  const ages = voters.map(getAge);
  const fKeys = voters.map(v => coreName(v.father_husband_name || ""));
  const mKeys = voters.map(v => coreName(v.mother_name || ""));
  const nameKeys = voters.map(v => coreName(v.name || ""));
  const wards = voters.map(v => (v.ward_name || "").trim());

  // ১. সহোদর ভাই-বোন: বাবা ও মা দুজনেই হুবহু এক
  const byParents = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    if (fKeys[i].length >= 2 && mKeys[i].length >= 2) {
      const k = `${fKeys[i]}|${mKeys[i]}`;
      if (byParents.has(k)) union(i, byParents.get(k)!);
      else byParents.set(k, i);
    }
  }

  const byName = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const nk = nameKeys[i];
    if (nk.length >= 4) {
      if (!byName.has(nk)) byName.set(nk, []);
      byName.get(nk)!.push(i);
    }
  }

  const sameWard = (i: number, j: number) => {
    const wi = wards[i], wj = wards[j];
    if (!wi || wi === "সাধারণ" || !wj || wj === "সাধারণ") return true;
    return wi === wj;
  };

  // ২. সন্তান → বাবা / মা ম্যাচিং
  for (let i = 0; i < n; i++) {
    const childAge = ages[i];
    const fk = fKeys[i];
    if (fk.length >= 4 && byName.has(fk)) {
      const candidates = byName.get(fk)!;
      let best = -1;
      for (const j of candidates) {
        if (j === i) continue;
        if (voters[j].gender !== "male") continue;
        if (!sameWard(i, j)) continue;
        if (childAge != null && ages[j] != null && ages[j]! < childAge + 12) continue;
        if (best === -1 || (ages[j] != null && ages[best] != null && ages[j]! < ages[best]!)) best = j;
      }
      if (best !== -1) union(i, best);
      else {
        const eligible = candidates.filter(j =>
          j !== i && sameWard(i, j) && (childAge == null || ages[j] == null || ages[j]! >= childAge + 12)
        );
        if (eligible.length === 1) union(i, eligible[0]);
      }
    }

    const mk = mKeys[i];
    if (mk.length >= 4 && byName.has(mk)) {
      const candidates = byName.get(mk)!;
      let best = -1;
      for (const j of candidates) {
        if (j === i) continue;
        if (voters[j].gender !== "female") continue;
        if (!sameWard(i, j)) continue;
        if (childAge != null && ages[j] != null && ages[j]! < childAge + 12) continue;
        if (best === -1 || (ages[j] != null && ages[best] != null && ages[j]! < ages[best]!)) best = j;
      }
      if (best !== -1) union(i, best);
    }

    // বিবাহিত মহিলার D কলামে স্বামীর নাম থাকলে স্বামীর সাথে লিংক
    if (voters[i].gender === "female" && fk.length >= 4 && byName.has(fk)) {
      const candidates = byName.get(fk)!;
      for (const j of candidates) {
        if (j === i || voters[j].gender !== "male") continue;
        if (!sameWard(i, j)) continue;
        if (childAge != null && ages[j] != null) {
          const diff = ages[j]! - childAge;
          if (diff >= -2 && diff <= 15) union(i, j);
        }
      }
    }
  }

  // ৩. সন্তানের মাধ্যমে বাবা ↔ মা লিংক
  for (let i = 0; i < n; i++) {
    const fk = fKeys[i], mk = mKeys[i];
    if (fk.length >= 4 && mk.length >= 4 && byName.has(fk) && byName.has(mk)) {
      const fathers = byName.get(fk)!.filter(j => j !== i && voters[j].gender === "male" && sameWard(i, j));
      const mothers = byName.get(mk)!.filter(j => j !== i && voters[j].gender === "female" && sameWard(i, j));
      if (fathers.length === 1 && mothers.length === 1) {
        union(fathers[0], mothers[0]);
      }
    }
  }

  const groupOf = new Map<string, string>();
  const groupMembers = new Map<string, T[]>();
  const rootId = new Map<number, string>();

  voters.forEach((v, i) => {
    const r = find(i);
    if (!rootId.has(r)) rootId.set(r, `fam_${r}`);
    const gid = rootId.get(r)!;
    groupOf.set(v.id, gid);
    if (!groupMembers.has(gid)) groupMembers.set(gid, []);
    groupMembers.get(gid)!.push(v);
  });

  return { groupOf, groupMembers };
}
