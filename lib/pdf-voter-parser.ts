import {
  ParsedVoter,
  bnToEnDigits,
  calcAgeFromBirth,
  coreName,
  extractWard,
  normalizeAddress,
} from "./voter-utils";

export type VoterUnclearField =
  | "serial_no"
  | "name"
  | "voter_no"
  | "father_husband_name"
  | "mother_name"
  | "occupation"
  | "birth_date"
  | "address_full";

export const UNCLEAR_FIELD_LABELS: Record<VoterUnclearField, string> = {
  serial_no: "ক্রমিক নং",
  name: "নাম",
  voter_no: "ভোটার নং",
  father_husband_name: "পিতা/স্বামী",
  mother_name: "মাতা",
  occupation: "পেশা",
  birth_date: "জন্ম তারিখ",
  address_full: "ঠিকানা",
};

export interface ParsedPdfVoter extends ParsedVoter {
  unclear_fields: VoterUnclearField[];
  follow_up_note?: string | null;
}

export interface PdfParseResult {
  voters: ParsedPdfVoter[];
  totalPages: number;
  isScannedOrEmpty: boolean;
  unclearCount: number;
}

const EC_LIGATURE_MAP: Record<string, string> = {
  "\u0181": "রু",
  "\u017D": "গু",
  "\u008E": "ফ্ফ",
  "\u0125": "ন্ম",
  "\u0114": "ত্র",
  "\u013A": "ব্দ",
  "\u00D9": "ক্ষ",
  "\u00CB": "্য",
  "\u0117": "দ্দ",
  "\u0113": "ত্ত",
  "\u01A3": "কু",
  "\u017F": "নু",
  "\u0158": "শ্র",
  "\u0134": "প্র",
  "\u0183": "দু",
  "\u0147": "ম্ম",
  "\u0180": "সু",
  "\u0124": "ন্দ",
  "\u0122": "ন্ত",
  "\u0128": "ন্ন",
  "\u008C": "ন্ট",
  "\u0152": "ন্ট",
  "\u0154": "শ্চ",
  "\u00F5": "জ্জ",
  "\u0186": "হু",
  "\u0119": "দ্র",
  "\u013C": "ব্ব",
  "\u014C": "ল্ল",
  "\u0169": "স্ত",
  "\u0166": "স্ক",
  "\u00EA": "ঙ্গ",
  "\u0171": "স্ত্র",
  "\u012F": "ন্য",
  "\u008B": "ধ",
  "\u2039": "ধ",
  "\u00D7": "ক্ত",
  "\u0184": "শু",
  "\u0144": "ম্ব",
  "\u013D": "ব্র",
  "\u00D1": "ক্ক",
  "\u015B": "শ্ব",
  "\u015D": "ষ্ণ",
  "\u0103": "ড্র",
  "\u00D4": "ক্স",
  "\u0142": "ঞ্চ",
  "\u016E": "স্ব",
  "\u00FB": "ঞ্চ",
  "\u015E": "স্ট",
  "\u0170": "স্র",
  "\u00FA": "জ্ব",
  "\u016F": "জ্ব",
  "\u0127": "ন্দ্র",
  "\u012A": "দ্দা",
  "\u0098": "হ্",
  "\u02DC": "হ্",
  "\u0150": "ল্প",
  "\u0131": "প্ল",
  "\u0162": "স্ট্র",
  "\u00FD": "ঞ্জ",
  "\u010B": "ন",
  "\u0164": "র্ট",
  "\u0165": "র্ত",
  "\u0163": "র্ট",
  "\u0160": "ষ্ট",
  "\u017E": "ঞ্জ",
  "\u015F": "ষ্ম",
  "\u0161": "স্ক",
  "\u0178": "্য",
  "\u0159": "র",
  "\u0133": "স্মি",
  "\u0132": "স্মি",
  "\u2020": "ত্ত",
  "\u2021": "দ্দ",
  "\u02C6": "ন্ত",
  "\u2030": "ন্দ",
  "\u2122": "স্ম",
  "\u25CC": "",
};

const BN_CONS = "[ক-হড়ঢ়য়]";
const BN_CLUSTER = `${BN_CONS}(?:\u09CD${BN_CONS})*`;

export function decodeEcBengali(input: string): string {
  if (!input) return "";
  let s = input;

  // 1. Replace EC ANSI/hybrid ligatures
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    out += ch in EC_LIGATURE_MAP ? EC_LIGATURE_MAP[ch] : ch;
  }
  s = out;

  // Fix ‹য -> ধ্য (from ম‹যপাড়া)
  s = s.replace(/ধয/g, "ধ্য");

  // 2. Reorder Reph (Î = U+00CE) placed after consonant/cluster back before consonant/cluster
  s = s.replace(new RegExp(`(${BN_CLUSTER})\u00CE`, "g"), "র্$1");
  s = s.replace(/\u00CE/g, "র্");

  // 3. Reorder visual pre-base ি (U+09BF) placed before consonant/cluster (including conjuncts + u/uu/ri)
  s = s.replace(
    new RegExp(`\u09BF(${BN_CLUSTER}(?:[\u09C1-\u09C4])?)`, "g"),
    "$1\u09BF"
  );

  // 4. Reorder visual pre-base Ï (U+00CF = ে) or ে (U+09C7) + cluster + optional া/ৗ -> cluster + ো / ৌ / ে
  s = s.replace(
    new RegExp(`[\u00CF\u09C7](${BN_CLUSTER})\u09BE`, "g"),
    "$1\u09CB"
  );
  s = s.replace(
    new RegExp(`[\u00CF\u09C7](${BN_CLUSTER})\u09D7`, "g"),
    "$1\u09CC"
  );
  s = s.replace(
    new RegExp(`[\u00CF\u09C7](${BN_CLUSTER})`, "g"),
    "$1\u09C7"
  );

  // 5. Reorder visual pre-base Ð (U+00D0 = ৈ)
  s = s.replace(
    new RegExp(`\u00D0(${BN_CLUSTER})`, "g"),
    "$1\u09C8"
  );

  // 6. Normalize split ে + া -> ো
  s = s.replace(/\u09C7\u09BE/g, "\u09CB");

  return s.replace(/\s+/g, " ").trim();
}

const GARBLED_RE = /[\uFFFD\u25A1\u25AF\u25AB\u25AA?]{2,}|[\uFFFD\u25A1\u25AF]/;
const NON_BN_WEIRD_RE = /[^\u0980-\u09FF\u0020-\u007E]/;

export function encodeUnclearNote(
  fields: VoterUnclearField[],
  existingNote?: string | null
): string | null {
  const cleanExisting = stripUnclearNote(existingNote).trim();
  if (!fields || fields.length === 0) {
    return cleanExisting || null;
  }
  const tag = `[অস্পষ্ট: ${fields.join(", ")}]`;
  return cleanExisting ? `${tag} ${cleanExisting}` : tag;
}

export function extractUnclearFields(note?: string | null): VoterUnclearField[] {
  if (!note) return [];
  const m = note.match(/\[অস্পষ্ট:\s*([^\]]+)\]/);
  if (!m || !m[1]) return [];
  return m[1]
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is VoterUnclearField => s in UNCLEAR_FIELD_LABELS);
}

export function stripUnclearNote(note?: string | null): string {
  if (!note) return "";
  return note.replace(/\[অস্পষ্ট:[^\]]*\]\s*/g, "").trim();
}

function isFieldUnclear(key: VoterUnclearField, val: string): boolean {
  const v = (val || "").trim();
  if (!v || v === "-" || v === "—") return true;
  if (GARBLED_RE.test(v) || NON_BN_WEIRD_RE.test(v)) return true;
  if (key === "birth_date") {
    const en = bnToEnDigits(v);
    if (!/\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}/.test(en) && !/\d{4}/.test(en)) {
      return true;
    }
  }
  if (key === "voter_no") {
    const digits = bnToEnDigits(v).replace(/\D/g, "");
    if (digits.length < 6) return true;
  }
  return false;
}

export function detectUnclearFields(row: {
  serial_no: string;
  name: string;
  voter_no: string;
  father_husband_name: string;
  mother_name: string;
  occupation: string;
  birth_date: string;
  address_full: string;
}): VoterUnclearField[] {
  const keys: VoterUnclearField[] = [
    "name",
    "voter_no",
    "father_husband_name",
    "mother_name",
    "occupation",
    "birth_date",
    "address_full",
  ];
  return keys.filter((k) => isFieldUnclear(k, row[k]));
}

function parseBlockText(
  lines: string[],
  areaId: string,
  gender: "male" | "female",
  uploadId?: string,
  seqOffset = 1
): ParsedPdfVoter[] {
  const voters: ParsedPdfVoter[] = [];
  let cur: Record<string, string> | null = null;
  let seq = seqOffset;

  const flush = () => {
    if (!cur) return;
    const name = (cur.name || "").trim();
    if (
      !name ||
      cur.isDeleted === "1" ||
      name.includes("ভোটারের নাম") ||
      name.includes("কর্তন")
    ) {
      cur = null;
      return;
    }
    const serialDigits = bnToEnDigits(cur.serial_no || String(seq)).replace(/\D/g, "");
    const serial = (serialDigits || String(seq)).padStart(3, "0");
    let voterNo = bnToEnDigits(cur.voter_no || "").replace(/\s+/g, "");
    const father = (cur.father_husband_name || "").trim();
    const mother = (cur.mother_name || "").trim();
    const occ = (cur.occupation || "").trim();
    const birth = (cur.birth_date || "").trim();
    const addr = normalizeAddress((cur.address_full || "").trim());

    const unclear = detectUnclearFields({
      serial_no: serial,
      name,
      voter_no: voterNo,
      father_husband_name: father,
      mother_name: mother,
      occupation: occ,
      birth_date: birth,
      address_full: addr,
    });

    if (!voterNo) {
      voterNo = `PDF-${serial}-${seq}`;
    }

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
      unclear_fields: unclear,
      follow_up_note: encodeUnclearNote(unclear),
    });
    seq += 1;
    cur = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (
      /^(?:চূ[ড়ড়]ান্ত\s*ভোটার\s*তালিকা|ফরম[-–\s]*[১1]|ছবি\s*ছা[ড়ড়]া|প্রকাশের\s*তারিখ|অঞ্চল\s*[:：]|জেলা\s*[:：]|উপজেলা\/থানা|সিটি\s*কর্পোরেশন|ইউনি[য়য়]ন\/|ওয়া[রর্]্ড\s*নম্বর|ডাকঘর\s*[:：]|পোস্টকোড\s*[:：]|ভোটার\s*এলাকার|সর্বমোট|মোট\s*(?:পুরুষ|মহিলা)\s*ভোটার)/.test(
        line
      )
    ) {
      continue;
    }

    if (line.includes("কর্তন করা হয়েছে") || line.includes("কর্তন করা হয়েছে")) {
      if (cur) cur.isDeleted = "1";
      flush();
      continue;
    }

    // Detect start of a new voter block (e.g. "০০১. নাম: ..." or "০০৪.")
    const serialNameMatch = line.match(
      /^([০-৯0-9]{1,4})[\.\)]\s*(?:(?:ভোটারের\s*)?নাম\s*[:：\-]\s*(.*))?$/
    );
    if (serialNameMatch && (line.includes("নাম") || /^[০-৯0-9]{1,4}[\.\)]$/.test(line))) {
      flush();
      cur = { serial_no: serialNameMatch[1] };
      if (serialNameMatch[2]) cur.name = serialNameMatch[2].trim();
      continue;
    }

    if (/^(?:ভোটারের\s*)?নাম\s*[:：\-]/.test(line)) {
      if (cur && cur.name) flush();
      if (!cur) cur = {};
      cur.name = line.replace(/^(?:ভোটারের\s*)?নাম\s*[:：\-]\s*/, "").trim();
      continue;
    }

    if (!cur) continue;

    if (/^ক্রমিক(?:\s*নং)?\s*[:：\-]/.test(line)) {
      cur.serial_no = line.replace(/^ক্রমিক(?:\s*নং)?\s*[:：\-]\s*/, "").trim();
    } else if (/^ভোটার\s*নং\s*[:：\-]/.test(line)) {
      cur.voter_no = line.replace(/^ভোটার\s*নং\s*[:：\-]\s*/, "").trim();
    } else if (/^(?:পিতা|স্বামী|পিতা\/স্বামী|পিতার নাম|স্বামীর নাম)\s*[:：\-]/.test(line)) {
      cur.father_husband_name = line
        .replace(/^(?:পিতা|স্বামী|পিতা\/স্বামী|পিতার নাম|স্বামীর নাম)\s*[:：\-]\s*/, "")
        .trim();
    } else if (/^(?:মাতা|মাতার নাম)\s*[:：\-]/.test(line)) {
      cur.mother_name = line.replace(/^(?:মাতা|মাতার নাম)\s*[:：\-]\s*/, "").trim();
    } else if (/^পেশা\s*[:：\-]/.test(line)) {
      // EC PDFs often combine: "পেশা: কৃষক,জন্ম তারিখ:০১/০১/১৯৮৪"
      const body = line.replace(/^পেশা\s*[:：\-]\s*/, "").trim();
      const dobSplit = body.match(/^(.*?)[,，]?\s*জন্ম\s*তারিখ\s*[:：\-]\s*(.+)$/);
      if (dobSplit) {
        cur.occupation = dobSplit[1].trim();
        const rawDob = dobSplit[2].trim();
        const dateOnly = rawDob.match(/([০-৯0-9]{1,2}[\/\-\.][০-৯0-9]{1,2}[\/\-\.][০-৯0-9]{2,4})/);
        cur.birth_date = dateOnly ? dateOnly[1] : rawDob;
      } else {
        cur.occupation = body;
      }
    } else if (/^জন্ম\s*তারিখ\s*[:：\-]/.test(line)) {
      const rawDob = line.replace(/^জন্ম\s*তারিখ\s*[:：\-]\s*/, "").trim();
      const dateOnly = rawDob.match(/([০-৯0-9]{1,2}[\/\-\.][০-৯0-9]{1,2}[\/\-\.][০-৯0-9]{2,4})/);
      cur.birth_date = dateOnly ? dateOnly[1] : rawDob;
    } else if (/^ঠিকানা\s*[:：\-]/.test(line)) {
      cur.address_full = line.replace(/^ঠিকানা\s*[:：\-]\s*/, "").trim();
    } else if (cur.address_full && !cur.address_full.includes(line)) {
      cur.address_full = `${cur.address_full}, ${line}`;
    }
  }
  flush();
  return voters;
}

function groupItemsToLines(items: { str: string; x: number; y: number }[]): string[] {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const yGroups: { y: number; items: { str: string; x: number }[] }[] = [];
  for (const item of sorted) {
    const last = yGroups[yGroups.length - 1];
    if (last && Math.abs(last.y - item.y) <= 3) {
      last.items.push({ str: item.str, x: item.x });
    } else {
      yGroups.push({ y: item.y, items: [{ str: item.str, x: item.x }] });
    }
  }
  return yGroups
    .map((grp) => {
      grp.items.sort((a, b) => a.x - b.x);
      return decodeEcBengali(grp.items.map((i) => i.str).join(" "));
    })
    .filter(Boolean);
}

export async function parseVoterPdf(
  file: File,
  areaId: string,
  gender: "male" | "female",
  uploadId?: string
): Promise<PdfParseResult> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;

  const allVoters: ParsedPdfVoter[] = [];
  let totalTextItems = 0;

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const rawItems = (content.items as any[])
      .filter((it) => typeof it.str === "string" && it.str.trim() !== "")
      .map((it) => ({
        str: it.str as string,
        x: Math.round(it.transform?.[4] ?? 0),
        y: Math.round(it.transform?.[5] ?? 0),
      }));

    totalTextItems += rawItems.length;
    if (rawItems.length === 0) continue;

    // Detect if this page is an EC 3-column voter page (has multiple voter card X-columns)
    const voterCardStarts = rawItems.filter((it) =>
      /^[০-৯0-9]{1,4}[\.\)]\s*/.test(it.str.trim()) &&
      (decodeEcBengali(it.str).includes("নাম") || /^[০-৯0-9]{1,4}[\.\)]$/.test(it.str.trim()))
    );

    if (voterCardStarts.length >= 2) {
      // Cluster into up to 3 columns (EC standard: ~70, ~307, ~544)
      const col1: typeof rawItems = [];
      const col2: typeof rawItems = [];
      const col3: typeof rawItems = [];
      for (const it of rawItems) {
        if (it.x < 280) col1.push(it);
        else if (it.x < 520) col2.push(it);
        else col3.push(it);
      }
      for (const col of [col1, col2, col3]) {
        if (col.length === 0) continue;
        const lines = groupItemsToLines(col);
        const parsed = parseBlockText(lines, areaId, gender, uploadId, allVoters.length + 1);
        allVoters.push(...parsed);
      }
    } else {
      const lines = groupItemsToLines(rawItems);
      const parsed = parseBlockText(lines, areaId, gender, uploadId, allVoters.length + 1);
      allVoters.push(...parsed);
    }
  }

  // Sort by serial number so Excel & DB order is clean
  allVoters.sort((a, b) => Number(a.serial_no) - Number(b.serial_no));

  if (totalTextItems === 0) {
    return {
      voters: [],
      totalPages: pdf.numPages,
      isScannedOrEmpty: true,
      unclearCount: 0,
    };
  }

  const unclearCount = allVoters.filter((v) => v.unclear_fields.length > 0).length;

  return {
    voters: allVoters,
    totalPages: pdf.numPages,
    isScannedOrEmpty: false,
    unclearCount,
  };
}

export async function exportParsedPdfToExcel(
  voters: ParsedPdfVoter[],
  sourceFilename: string
) {
  const rows = voters.map((v) => ({
    ক্রমিক: v.serial_no,
    "ভোটারের নাম": v.name,
    "ভোটার নং": v.voter_no,
    "পিতা/স্বামী": v.father_husband_name,
    মাতা: v.mother_name,
    পেশা: v.occupation,
    "জন্ম তারিখ": v.birth_date,
    ঠিকানা: v.address_full,
    পাড়া: v.ward_name,
    "অস্পষ্ট ঘর":
      v.unclear_fields.length > 0
        ? v.unclear_fields.map((k) => UNCLEAR_FIELD_LABELS[k] || k).join(", ")
        : "সব ঠিক আছে",
  }));

  const XLSX = await import("xlsx");
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Voters");
  const outName = sourceFilename.replace(/\.pdf$/i, "") + "_converted.xlsx";
  XLSX.writeFile(wb, outName);
}
