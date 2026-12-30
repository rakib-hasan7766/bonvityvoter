import { supabase } from "./supabase";

interface BackupVoterRow {
  id: string;
  serial_no: string | null;
  voter_no: string | null;
  name: string | null;
  gender: string | null;
  father_husband_name: string | null;
  mother_name: string | null;
  occupation: string | null;
  birth_date: string | null;
  age: number | null;
  address_full: string | null;
  area_id: string | null;
  ward_name: string | null;
  slip_given: boolean | null;
  slip_given_at: string | null;
}

function formatSlipTime(iso?: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("en-GB", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function mapVoterRow(v: BackupVoterRow, areaMap: Record<string, string>) {
  return {
    "ক্রমিক": v.serial_no || "",
    "ভোটার নং": v.voter_no || "",
    "নাম": v.name || "",
    "পিতা / স্বামী": v.father_husband_name || "",
    "মাতা": v.mother_name || "",
    "পেশা": v.occupation || "",
    "জন্ম তারিখ": v.birth_date || "",
    "বয়স": v.age ?? "",
    "এলাকা": (v.area_id && areaMap[v.area_id]) || "",
    "পাড়া": v.ward_name || "",
    "ঠিকানা": v.address_full || "",
    "স্লিপ স্ট্যাটাস": v.slip_given ? "দেওয়া হয়েছে" : "বাকি",
    "স্লিপের সময়": v.slip_given ? formatSlipTime(v.slip_given_at) : "",
  };
}

export async function downloadVoterExcelBackup(options: {
  areaId: string; // "all" or uuid
  areaMap: Record<string, string>;
}): Promise<{ count: number; filename: string }> {
  const XLSX = await import("xlsx");
  const p_area_id = options.areaId === "all" ? null : options.areaId;
  const PAGE = 1000;
  let from = 0;
  const rows: BackupVoterRow[] = [];

  while (true) {
    const { data, error } = await supabase
      .rpc("export_voters_backup", { p_area_id })
      .range(from, from + PAGE - 1);

    if (error) {
      throw new Error(error.message);
    }
    const batch = (data as BackupVoterRow[]) || [];
    rows.push(...batch);
    if (batch.length < PAGE) break;
    from += PAGE;
  }

  const males = rows
    .filter((r) => r.gender === "male")
    .map((r) => mapVoterRow(r, options.areaMap));
  const females = rows
    .filter((r) => r.gender === "female")
    .map((r) => mapVoterRow(r, options.areaMap));

  const areaSummaryMap = new Map<
    string,
    { total: number; male: number; female: number; given: number }
  >();
  for (const r of rows) {
    const aName = (r.area_id && options.areaMap[r.area_id]) || "অজানা";
    const cur = areaSummaryMap.get(aName) || {
      total: 0,
      male: 0,
      female: 0,
      given: 0,
    };
    cur.total += 1;
    if (r.gender === "male") cur.male += 1;
    else cur.female += 1;
    if (r.slip_given) cur.given += 1;
    areaSummaryMap.set(aName, cur);
  }

  const summaryRows = Array.from(areaSummaryMap.entries()).map(
    ([areaName, s]) => ({
      "এলাকা": areaName,
      "মোট ভোটার": s.total,
      "পুরুষ": s.male,
      "মহিলা": s.female,
      "স্লিপ দেওয়া হয়েছে": s.given,
      "স্লিপ বাকি": s.total - s.given,
    })
  );

  const wb = XLSX.utils.book_new();
  const maleSheet = XLSX.utils.json_to_sheet(
    males.length > 0 ? males : [{ "তথ্য": "কোনো পুরুষ ভোটার নেই" }]
  );
  const femaleSheet = XLSX.utils.json_to_sheet(
    females.length > 0 ? females : [{ "তথ্য": "কোনো মহিলা ভোটার নেই" }]
  );
  const summarySheet = XLSX.utils.json_to_sheet(
    summaryRows.length > 0 ? summaryRows : [{ "তথ্য": "কোনো ডাটা নেই" }]
  );

  XLSX.utils.book_append_sheet(wb, maleSheet, "পুরুষ");
  XLSX.utils.book_append_sheet(wb, femaleSheet, "মহিলা");
  XLSX.utils.book_append_sheet(wb, summarySheet, "সারসংক্ষেপ");

  const dateTag = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
  }).format(new Date());
  const areaSlug =
    options.areaId === "all"
      ? "all-areas"
      : (options.areaMap[options.areaId] || "area").replace(/\s+/g, "-");
  const filename = `bonbheti-voter-backup-${areaSlug}-${dateTag}.xlsx`;

  XLSX.writeFile(wb, filename);
  return { count: rows.length, filename };
}
