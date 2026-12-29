import { RelationType, toBn } from "@/lib/voter-utils";
import { AreaRow, Voter } from "@/lib/dashboard-types";

export const DEFAULT_HERO_IMAGE =
  "https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=800&q=80";
export const DEFAULT_ABOUT_IMAGE =
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80";
export const DEFAULT_GALLERY = [
  "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=600&q=80",
  "https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=600&q=80",
  "https://images.unsplash.com/photo-1541544741938-0af808871cc0?w=600&q=80",
  "https://images.unsplash.com/photo-1519861531473-9200262188bf?w=600&q=80",
];

export const AREA_ORDER_KEY = "bonbheti_area_order_v1";
export const TAB_STORAGE_KEY = "bonbheti_dashboard_tab_v1";
export const AREA_STORAGE_KEY = "bonbheti_dashboard_area_v1";

// supabase-js resolves with an error object instead of throwing.
export async function must(
  query: PromiseLike<{ error: { message: string } | null }>
) {
  const { error } = await query;
  if (error) throw new Error(error.message);
}

export function getTodayStr() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(
    new Date()
  );
}

export function formatDateTimeBn(iso?: string | null) {
  if (!iso) return "সময় উল্লেখ নেই";
  try {
    return new Date(iso).toLocaleString("bn-BD", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function formatDob(
  dob: string | null | undefined,
  canSeeFull: boolean
): string {
  if (!dob || dob === "-") return "-";
  if (canSeeFull) return dob;
  const parts = String(dob).split("/");
  if (parts.length === 3) return `${parts[0]}/••/••••`;
  return "••/••/••••";
}

export function relationChipStyle(rel: RelationType): string {
  switch (rel) {
    case "বাবা":
      return "bg-blue-600 text-white";
    case "মা":
      return "bg-purple-600 text-white";
    case "নির্বাচিত ভোটার":
      return "bg-blue-900 text-white";
    case "সম্ভাব্য আপন ভাই / বোন":
      return "bg-blue-600 text-white";
    case "সম্ভাব্য ভাই / বোন":
      return "bg-sky-500 text-slate-900";
    case "সম্ভাব্য বোন / ভাই":
      return "bg-sky-500 text-slate-900";
    case "সন্তান":
      return "bg-teal-600 text-white";
    case "স্বামী / স্ত্রী":
      return "bg-indigo-600 text-white";
    default:
      return "bg-slate-600 text-white";
  }
}

export function applySavedAreaOrder(list: AreaRow[]): AreaRow[] {
  if (typeof window === "undefined") return list;
  try {
    const raw = window.localStorage.getItem(AREA_ORDER_KEY);
    if (!raw) return list;
    const order = JSON.parse(raw) as string[];
    if (!Array.isArray(order) || order.length === 0) return list;
    const rank = new Map(order.map((id, i) => [id, i]));
    return [...list].sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id)! : 9999;
      const rb = rank.has(b.id) ? rank.get(b.id)! : 9999;
      if (ra !== rb) return ra - rb;
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
  } catch {
    return list;
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = String(text).split(" ");
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const test = current ? current + " " + w : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateVoterCardBlob(
  voter: Voter,
  areaName: string,
  hideSerial: boolean,
  dobText: string
): Promise<Blob> {
  const W = 760,
    H = 960;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#064e3b");
  bg.addColorStop(0.5, "#0f172a");
  bg.addColorStop(1, "#022c22");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(16,185,129,0.15)";
  ctx.beginPath();
  ctx.arc(W - 60, 80, 160, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(245,158,11,0.10)";
  ctx.beginPath();
  ctx.arc(60, H - 100, 150, 0, Math.PI * 2);
  ctx.fill();
  const pad = 40,
    cardX = pad,
    cardY = 130,
    cardW = W - pad * 2,
    cardH = H - cardY - 80;
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.strokeStyle = "rgba(255,255,255,0.15)";
  ctx.lineWidth = 2;
  roundRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#10b981";
  roundRect(ctx, 40, 36, 190, 42, 12);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px 'Hind Siliguri', sans-serif";
  ctx.fillText("বনভেটি ২০২৭", 56, 64);
  ctx.fillStyle = "#fbbf24";
  ctx.font = "bold 22px 'Hind Siliguri', sans-serif";
  ctx.fillText("ভোটার তথ্য কার্ড", 250, 64);
  ctx.fillStyle = "#059669";
  ctx.beginPath();
  ctx.arc(W / 2, cardY + 80, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 42px 'Hind Siliguri', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText((voter.name || "?").trim().charAt(0), W / 2, cardY + 95);
  ctx.font = "bold 32px 'Hind Siliguri', sans-serif";
  ctx.fillText(voter.name || "", W / 2, cardY + 170);
  ctx.fillStyle = "#6ee7b7";
  ctx.font = "600 19px 'Hind Siliguri', sans-serif";
  ctx.fillText(
    `${areaName} • ${voter.gender === "male" ? "পুরুষ" : "মহিলা"}${
      !hideSerial ? ` • ক্রমিক ${toBn(voter.serial_no)}` : ""
    }`,
    W / 2,
    cardY + 203
  );
  const rows: [string, string][] = [
    ["পিতা / স্বামী", voter.father_husband_name || "-"],
    ["মাতা", voter.mother_name || "-"],
    ["পেশা", voter.occupation || "-"],
    ["জন্ম তারিখ", dobText || "-"],
    ["পাড়া", voter.ward_name || "-"],
    ["ঠিকানা", voter.address_full || "-"],
  ];
  let y = cardY + 255;
  ctx.textAlign = "left";
  for (const [label, val] of rows) {
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    roundRect(ctx, cardX + 28, y - 24, cardW - 56, 58, 14);
    ctx.fill();
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 15px 'Hind Siliguri', sans-serif";
    ctx.fillText(label, cardX + 46, y - 3);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 19px 'Hind Siliguri', sans-serif";
    const lines = wrapText(ctx, val, cardW - 100);
    ctx.fillText(lines[0] || "-", cardX + 46, y + 20);
    y += 68;
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#fbbf24";
  ctx.font = "bold 20px 'Hind Siliguri', sans-serif";
  ctx.fillText(
    "প্রার্থী: মোঃ আব্দুর রউফ (বিমান) • ৩ নং ওয়ার্ড বনভেটি, ৫ নং খরনা ইউনিয়ন",
    W / 2,
    H - 44
  );
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
      },
      "image/png",
      0.95
    );
  });
}
