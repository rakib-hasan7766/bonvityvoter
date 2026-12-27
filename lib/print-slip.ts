export type SlipFieldKey =
  | "serial_no"
  | "name"
  | "father_husband_name"
  | "mother_name"
  | "occupation"
  | "birth_date"
  | "ward_name"
  | "address_full";

export interface PrintLayoutConfig {
  headerTitle: string;
  candidateLine: string;
  slogan: string;
  electionDateText: string;
  logoUrl: string;
  showLogo: boolean;
  watermarkText: string;
  showWatermark: boolean;
  watermarkOpacity: number; // 0.04 - 0.25
  accentColor: string; // hex
  borderStyle: "dashed" | "solid" | "double";
  fontScale: number; // 0.85 - 1.25
  showSerialBadge: boolean;
  showFooter: boolean;
  fieldOrder: SlipFieldKey[];
  visibleFields: Record<SlipFieldKey, boolean>;
  fieldLabels: Record<SlipFieldKey, string>;
}

export const DEFAULT_PRINT_LAYOUT: PrintLayoutConfig = {
  headerTitle: "খরনা ইউনিয়ন পরিষদ নির্বাচন ২০২৭",
  candidateLine: "প্রার্থী: মোঃ আব্দুল করিম • বনভেটি",
  slogan: "আপনার মূল্যবান ভোট দিন • উন্নয়নের পক্ষে থাকুন",
  electionDateText: "ভোটের দিন: সকাল ৮টা - বিকাল ৪টা",
  logoUrl: "",
  showLogo: true,
  watermarkText: "বনভেটি",
  showWatermark: true,
  watermarkOpacity: 0.08,
  accentColor: "#059669",
  borderStyle: "dashed",
  fontScale: 1,
  showSerialBadge: true,
  showFooter: true,
  fieldOrder: [
    "name",
    "father_husband_name",
    "mother_name",
    "occupation",
    "birth_date",
    "ward_name",
    "address_full",
  ],
  visibleFields: {
    serial_no: true,
    name: true,
    father_husband_name: true,
    mother_name: true,
    occupation: true,
    birth_date: true,
    ward_name: true,
    address_full: true,
  },
  fieldLabels: {
    serial_no: "ক্রমিক নং",
    name: "নাম",
    father_husband_name: "পিতা/স্বামী",
    mother_name: "মাতা",
    occupation: "পেশা",
    birth_date: "জন্ম তারিখ",
    ward_name: "পাড়া",
    address_full: "ঠিকানা",
  },
};

export const PRINT_LAYOUT_STORAGE_KEY = "bonbheti_print_layout_v1";

export function loadPrintLayoutFromStorage(): PrintLayoutConfig {
  if (typeof window === "undefined") return DEFAULT_PRINT_LAYOUT;
  try {
    const raw = window.localStorage.getItem(PRINT_LAYOUT_STORAGE_KEY);
    if (!raw) return DEFAULT_PRINT_LAYOUT;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PRINT_LAYOUT,
      ...parsed,
      visibleFields: {
        ...DEFAULT_PRINT_LAYOUT.visibleFields,
        ...(parsed?.visibleFields || {}),
      },
      fieldLabels: {
        ...DEFAULT_PRINT_LAYOUT.fieldLabels,
        ...(parsed?.fieldLabels || {}),
      },
      fieldOrder: Array.isArray(parsed?.fieldOrder) && parsed.fieldOrder.length
        ? parsed.fieldOrder
        : DEFAULT_PRINT_LAYOUT.fieldOrder,
    };
  } catch {
    return DEFAULT_PRINT_LAYOUT;
  }
}

export function printVoterSlip(
  voter: any,
  size: "58mm" | "80mm" | "A4",
  customLayout?: Partial<PrintLayoutConfig>
) {
  const w = window.open("", "_blank", "width=440,height=680");
  if (!w) return;

  const cfg: PrintLayoutConfig = {
    ...loadPrintLayoutFromStorage(),
    ...(customLayout || {}),
    visibleFields: {
      ...loadPrintLayoutFromStorage().visibleFields,
      ...(customLayout?.visibleFields || {}),
    },
    fieldLabels: {
      ...loadPrintLayoutFromStorage().fieldLabels,
      ...(customLayout?.fieldLabels || {}),
    },
  };

  const esc = (s: any) =>
    String(s ?? "").replace(/[&<>"']/g, c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string)
    );

  const safeColor = /^#[0-9a-fA-F]{6}$/.test(cfg.accentColor) ? cfg.accentColor : "#059669";
  const scale = Math.min(1.25, Math.max(0.85, Number(cfg.fontScale) || 1));
  const wmOpacity = Math.min(0.25, Math.max(0.03, Number(cfg.watermarkOpacity) || 0.08));

  const rowsHtml = cfg.fieldOrder
    .filter(k => k !== "serial_no" && cfg.visibleFields[k])
    .map(k => {
      const label = cfg.fieldLabels[k] || k;
      const val = voter?.[k] ?? "-";
      return `<div class="row"><span>${esc(label)}</span><span>${esc(val || "-")}</span></div>`;
    })
    .join("");

  const logoHtml =
    cfg.showLogo && cfg.logoUrl
      ? `<img src="${esc(cfg.logoUrl)}" alt="logo" class="logo" />`
      : "";

  const watermarkHtml =
    cfg.showWatermark && cfg.watermarkText
      ? `<div class="watermark">${esc(cfg.watermarkText)}</div>`
      : "";

  const serialHtml =
    cfg.showSerialBadge && cfg.visibleFields.serial_no
      ? `<div class="serial">${esc(cfg.fieldLabels.serial_no || "ক্রমিক নং")}: ${esc(voter.serial_no)}</div>`
      : "";

  const html = `<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8" /><title>ভোটার স্লিপ</title>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
@page { size: ${size === "A4" ? "A4" : `${size} auto`}; margin: ${size === "A4" ? "12mm" : "2mm"}; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Hind Siliguri', sans-serif; color: #0f172a; background: #fff; }
.slip {
  position: relative;
  overflow: hidden;
  width: ${size === "58mm" ? "54mm" : size === "80mm" ? "76mm" : "170mm"};
  margin: 0 auto;
  padding: ${size === "A4" ? "20px" : "7px"};
  border: ${size === "A4" ? `2px ${cfg.borderStyle} ${safeColor}` : `1px ${cfg.borderStyle} #64748b`};
  border-radius: ${size === "A4" ? "12px" : "4px"};
}
.watermark {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: ${size === "A4" ? "64px" : "28px"};
  font-weight: 800;
  color: ${safeColor};
  opacity: ${wmOpacity};
  transform: rotate(-24deg);
  pointer-events: none;
  user-select: none;
  z-index: 0;
}
.content { position: relative; z-index: 1; }
.head { text-align: center; border-bottom: 1px dashed #94a3b8; padding-bottom: 6px; margin-bottom: 6px; }
.logo { max-height: ${size === "A4" ? "46px" : "24px"}; max-width: 100%; object-fit: contain; margin: 0 auto 4px; display: block; }
.head h1 { font-size: ${Math.round((size === "A4" ? 19 : 12) * scale)}px; color: ${safeColor}; font-weight: 800; }
.head p { font-size: ${Math.round((size === "A4" ? 12 : 9) * scale)}px; color: #475569; }
.slogan { font-size: ${Math.round((size === "A4" ? 12 : 9) * scale)}px; color: ${safeColor}; font-weight: 700; margin-top: 2px; }
.row { display: flex; justify-content: space-between; font-size: ${Math.round((size === "A4" ? 14 : 10) * scale)}px; padding: 3px 0; border-bottom: 1px dotted #e2e8f0; gap: 8px; }
.row span:first-child { color: #64748b; shrink: 0; }
.row span:last-child { font-weight: 700; text-align: right; max-width: 68%; }
.serial { font-size: ${Math.round((size === "A4" ? 22 : 15) * scale)}px; font-weight: 800; color: ${safeColor}; text-align: center; margin: 5px 0; }
.foot { text-align: center; margin-top: 7px; padding-top: 6px; border-top: 1px dashed #94a3b8; }
.foot p { font-size: ${Math.round((size === "A4" ? 12.5 : 9.5) * scale)}px; font-weight: 700; }
.foot small { font-size: ${Math.round((size === "A4" ? 11 : 8) * scale)}px; color: #475569; }
</style></head><body>
<div class="slip">
  ${watermarkHtml}
  <div class="content">
    <div class="head">
      ${logoHtml}
      <h1>${esc(cfg.headerTitle)}</h1>
      <p>${esc(cfg.candidateLine)}</p>
      ${cfg.slogan ? `<div class="slogan">${esc(cfg.slogan)}</div>` : ""}
    </div>
    ${serialHtml}
    ${rowsHtml}
    ${
      cfg.showFooter
        ? `<div class="foot"><p>${esc(cfg.slogan || "আপনার মূল্যবান ভোট দিন")}</p><small>${esc(cfg.electionDateText)}</small></div>`
        : ""
    }
  </div>
</div>
<script>window.onload = () => window.print();</script>
</body></html>`;
  w.document.write(html);
  w.document.close();
}
