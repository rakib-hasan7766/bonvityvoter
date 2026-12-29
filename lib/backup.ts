import * as XLSX from "xlsx";
import { supabase } from "@/lib/supabase";

const PAGE_SIZE = 1000;
// Column order matches parseVoterExcel, so a sheet can be uploaded again.
const HEADER = ["ক্রমিক", "ভোটারের নাম", "ভোটার নং", "পিতা/স্বামী", "মাতা", "পেশা", "জন্ম তারিখ", "ঠিকানা", "স্লিপ দেওয়া"];

/** Downloads every active voter, one sheet per area and gender. Returns the row count. */
export async function downloadVoterBackup(areaNames: Record<string, string>): Promise<number> {
  const rows: any[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("voters")
      .select("area_id,gender,serial_no,name,voter_no,father_husband_name,mother_name,occupation,birth_date,address_full,slip_given")
      .eq("is_deleted", false)
      .order("serial_no")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data || []));
    if (!data || data.length < PAGE_SIZE) break;
  }
  if (rows.length === 0) return 0;

  const sheets = new Map<string, any[][]>();
  for (const v of rows) {
    const key = `${areaNames[v.area_id] || "অজানা"} ${v.gender === "female" ? "মহিলা" : "পুরুষ"}`;
    if (!sheets.has(key)) sheets.set(key, [HEADER]);
    sheets.get(key)!.push([
      v.serial_no, v.name, v.voter_no, v.father_husband_name, v.mother_name,
      v.occupation, v.birth_date, v.address_full, v.slip_given ? "হ্যাঁ" : "না",
    ]);
  }

  const workbook = XLSX.utils.book_new();
  let index = 0;
  sheets.forEach((data, key) => {
    index += 1;
    // Sheet names are limited to 31 characters and must be unique.
    const title = `${index} ${key}`.replace(/[\\/?*[\]:]/g, " ").slice(0, 31);
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(data), title);
  });
  XLSX.writeFile(workbook, `voter-backup-${new Date().toISOString().slice(0, 10)}.xlsx`);
  return rows.length;
}
