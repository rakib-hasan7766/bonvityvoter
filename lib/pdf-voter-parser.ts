import * as XLSX from "xlsx";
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

const GARBLED_RE = /[\uFFFD\u25A1\u25AF\u25AB\u25AA?]{2,}|[\uFFFD\u25A1\u25AF]/;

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
  if (GARBLED_RE.test(v)) return true;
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

function detectUnclearFields(row: {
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
  uploadId?: string
): ParsedPdfVoter[] {
  const voters: ParsedPdfVoter[] = [];
  let cur: Record<string, string> | null = null;
  let seq = 1;

  const flush = () => {
    if (!cur) return;
    const name = (cur.name || "").trim();
    if (!name || name.includes("ভোটারের নাম") || name.includes("কর্তন")) {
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

    // Detect start of a new voter block (e.g. "০০১." or "001." or "নাম:")
    const serialPrefix = line.match(/^([০-৯0-9]{1,4})[\.\)]\s*(.*)$/);
    const hasNameLabel = /^(?:ভোটারের\s*)?নাম\s*[:：\-]/.test(line);

    if (serialPrefix && (serialPrefix[2].includes("নাম") || !cur)) {
      flush();
      cur = { serial_no: serialPrefix[1] };
      const rest = serialPrefix[2].trim();
      if (rest) {
        const m = rest.match(/^(?:ভোটারের\s*)?নাম\s*[:：\-]\s*(.+)$/);
        if (m) cur.name = m[1].trim();
        else cur.name = rest;
      }
      continue;
    }

    if (hasNameLabel) {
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
      cur.occupation = line.replace(/^পেশা\s*[:：\-]\s*/, "").trim();
    } else if (/^জন্ম\s*তারিখ\s*[:：\-]/.test(line)) {
      cur.birth_date = line.replace(/^জন্ম\s*তারিখ\s*[:：\-]\s*/, "").trim();
    } else if (/^ঠিকানা\s*[:：\-]/.test(line)) {
      cur.address_full = line.replace(/^ঠিকানা\s*[:：\-]\s*/, "").trim();
    } else if (cur.address_full && !cur.address_full.includes(line)) {
      cur.address_full = `${cur.address_full}, ${line}`;
    }
  }
  flush();
  return voters;
}

function parseTabularRows(
  rows: string[][],
  areaId: string,
  gender: "male" | "female",
  uploadId?: string
): ParsedPdfVoter[] {
  const voters: ParsedPdfVoter[] = [];
  let seq = 1;

  for (const cols of rows) {
    if (cols.length < 3) continue;
    const serialRaw = (cols[0] || "").trim();
    const nameRaw = (cols[1] || "").trim();
    if (!nameRaw || nameRaw.includes("ভোটারের নাম") || nameRaw.includes("কর্তন")) {
      continue;
    }
    const serialDigits = bnToEnDigits(serialRaw).replace(/\D/g, "");
    if (!serialDigits && cols.length < 4) continue;

    const serial = (serialDigits || String(seq)).padStart(3, "0");
    let voterNo = bnToEnDigits(cols[2] || "").replace(/\s+/g, "");
    const father = (cols[3] || "").trim();
    const mother = (cols[4] || "").trim();
    const occ = (cols[5] || "").trim();
    const birth = (cols[6] || "").trim();
    const addr = normalizeAddress((cols.slice(7).join(", ") || "").trim());

    const unclear = detectUnclearFields({
      serial_no: serial,
      name: nameRaw,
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

    voters.push({
      serial_no: serial,
      voter_no: voterNo,
      name: nameRaw,
      gender,
      father_husband_name: father,
      mother_name: mother,
      occupation: occ,
      birth_date: birth,
      age: calcAgeFromBirth(birth),
      address_full: addr,
      ward_name: extractWard(addr),
      family_id: `${coreName(father)}|${coreName(mother)}`,
      area_id: areaId,
      upload_id: uploadId,
      unclear_fields: unclear,
      follow_up_note: encodeUnclearNote(unclear),
    });
    seq += 1;
  }

  return voters;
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

  const allLines: string[] = [];
  const allTabularRows: string[][] = [];
  let totalTextItems = 0;

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items = (content.items as any[])
      .filter((it) => typeof it.str === "string" && it.str.trim() !== "")
      .map((it) => ({
        str: it.str as string,
        x: Math.round(it.transform?.[4] ?? 0),
        y: Math.round(it.transform?.[5] ?? 0),
      }));

    totalTextItems += items.length;

    // Group items by Y coordinate (within 4px tolerance)
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const yGroups: { y: number; items: { str: string; x: number }[] }[] = [];
    for (const item of items) {
      const last = yGroups[yGroups.length - 1];
      if (last && Math.abs(last.y - item.y) <= 4) {
        last.items.push({ str: item.str, x: item.x });
      } else {
        yGroups.push({ y: item.y, items: [{ str: item.str, x: item.x }] });
      }
    }

    for (const grp of yGroups) {
      grp.items.sort((a, b) => a.x - b.x);
      const lineStr = grp.items.map((i) => i.str).join(" ").replace(/\s+/g, " ").trim();
      if (lineStr) allLines.push(lineStr);

      // Build columns by large X gaps (>16px) for tabular PDFs
      const cols: string[] = [];
      let curCol = "";
      let prevX = -999;
      for (const it of grp.items) {
        if (prevX !== -999 && it.x - prevX > 18) {
          if (curCol.trim()) cols.push(curCol.trim());
          curCol = it.str;
        } else {
          curCol = curCol ? `${curCol} ${it.str}` : it.str;
        }
        prevX = it.x + it.str.length * 4;
      }
      if (curCol.trim()) cols.push(curCol.trim());
      if (cols.length >= 3) allTabularRows.push(cols);
    }
  }

  if (totalTextItems === 0) {
    return {
      voters: [],
      totalPages: pdf.numPages,
      isScannedOrEmpty: true,
      unclearCount: 0,
    };
  }

  // Try block-based EC format first, fallback to tabular if block yields fewer rows
  const blockVoters = parseBlockText(allLines, areaId, gender, uploadId);
  const tabularVoters = parseTabularRows(allTabularRows, areaId, gender, uploadId);
  const voters =
    blockVoters.length >= tabularVoters.length ? blockVoters : tabularVoters;

  const unclearCount = voters.filter((v) => v.unclear_fields.length > 0).length;

  return {
    voters,
    totalPages: pdf.numPages,
    isScannedOrEmpty: false,
    unclearCount,
  };
}

export function exportParsedPdfToExcel(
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

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Voters");
  const outName = sourceFilename.replace(/\.pdf$/i, "") + "_converted.xlsx";
  XLSX.writeFile(wb, outName);
}
