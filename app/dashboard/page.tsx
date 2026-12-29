"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  parseVoterExcel, fuzzyScore, toBn, computeFamilyForTarget,
  FamilyRelation, RelationType,
} from "@/lib/voter-utils";
import {
  printVoterSlip, PrintLayoutConfig, DEFAULT_PRINT_LAYOUT,
  PRINT_LAYOUT_STORAGE_KEY, loadPrintLayoutFromStorage,
} from "@/lib/print-slip";
import {
  DEFAULT_SITE_SETTINGS, SiteSettingsData, fetchSiteSettings, parseSiteSettings, saveSiteSettings,
} from "@/lib/site-settings";
import PrintLayoutSection from "@/components/PrintLayoutSection";
import ActivityLog from "@/components/dashboard/ActivityLog";
import OpinionFollowUp from "@/components/dashboard/OpinionFollowUp";
import { downloadVoterBackup } from "@/lib/backup";
import type { Progress } from "@/lib/progress";

interface Voter {
  id: string; serial_no: string; name: string; gender: "male" | "female";
  father_husband_name: string; mother_name: string; occupation: string;
  birth_date: string; age: number | null; address_full: string; area_id: string;
  ward_name: string; family_id: string; slip_given: boolean;
  slip_given_at?: string | null; slip_given_by?: string | null;
  is_starred: boolean; upload_id?: string;
}

interface UploadRow {
  id: string; filename: string; area_id: string; gender: string;
  row_count: number; uploaded_by: string; uploaded_at: string;
}

interface DeleteRequestRow {
  id: string; voter_id: string; requested_by: string; reason: string;
  status: "pending" | "approved" | "rejected";
  request_type?: "delete" | "dob_view" | string; created_at?: string;
}

interface OpinionRow {
  id: string; name: string; phone?: string | null; message: string;
  status: "unread" | "read" | string; created_at: string;
  tracking_code?: string; progress?: Progress; reply?: string | null;
}

interface DialogState {
  type: "alert" | "confirm" | "prompt";
  variant?: "info" | "success" | "warning" | "error" | "danger";
  title?: string; message: string; defaultValue?: string; placeholder?: string;
  onOk?: (val?: string) => void; onCancel?: () => void;
}

interface SelectOption { value: string; label: string; desc?: string; }
type ModalState = { type: "voter"; voter: Voter } | { type: "family"; voter: Voter };

const DEFAULT_HERO_IMAGE = "https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=800&q=80";
const DEFAULT_ABOUT_IMAGE = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80";
const DEFAULT_GALLERY = [
  "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=600&q=80",
  "https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=600&q=80",
  "https://images.unsplash.com/photo-1541544741938-0af808871cc0?w=600&q=80",
  "https://images.unsplash.com/photo-1519861531473-9200262188bf?w=600&q=80",
];
const AREA_ORDER_KEY = "bonbheti_area_order_v1";
const TAB_STORAGE_KEY = "bonbheti_dashboard_tab_v1";
const AREA_STORAGE_KEY = "bonbheti_dashboard_area_v1";

function CustomSelect({
  value, onChange, options, title, className = "",
}: {
  value: string; onChange: (val: string) => void;
  options: SelectOption[]; title?: string; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find(o => o.value === value) || options[0];
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`w-full flex items-center justify-between gap-2 bg-slate-50 border border-slate-300 hover:border-emerald-500 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition-colors text-left cursor-pointer ${className}`}>
        <span className="truncate">{current?.label || "নির্বাচন করুন"}</span>
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <div className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-xs bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-emerald-50 to-white">
              <p className="font-bold text-xs text-emerald-900">{title || "নির্বাচন করুন"}</p>
              <button type="button" onClick={() => setOpen(false)} className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500 text-xs cursor-pointer">✕</button>
            </div>
            <div className="p-1.5 max-h-[60vh] overflow-y-auto space-y-0.5">
              {options.map(opt => {
                const active = opt.value === value;
                return (
                  <button key={opt.value} type="button" onClick={() => { onChange(opt.value); setOpen(false); }} className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${active ? "bg-emerald-600 text-white" : "hover:bg-slate-100 text-slate-700"}`}>
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{opt.label}</p>
                      {opt.desc && <p className={`text-[10px] truncate mt-0.5 ${active ? "text-emerald-100" : "text-slate-400"}`}>{opt.desc}</p>}
                    </div>
                    {active && <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="3"><path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// supabase-js resolves with an error object instead of throwing.
async function must(query: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await query;
  if (error) throw new Error(error.message);
}

function getTodayStr() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date()); }
function formatDateTimeBn(iso?: string | null) {
  if (!iso) return "সময় উল্লেখ নেই";
  try { return new Date(iso).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" }); }
  catch { return iso; }
}
function formatDob(dob: string | null | undefined, canSeeFull: boolean): string {
  if (!dob || dob === "-") return "-";
  if (canSeeFull) return dob;
  const parts = String(dob).split("/");
  if (parts.length === 3) return `${parts[0]}/••/••••`;
  return "••/••/••••";
}
function relationChipStyle(rel: RelationType): string {
  switch (rel) {
    case "বাবা": return "bg-blue-600 text-white";
    case "মা": return "bg-purple-600 text-white";
    case "নির্বাচিত ভোটার": return "bg-emerald-900 text-white";
    case "সম্ভাব্য আপন ভাই / বোন": return "bg-emerald-600 text-white";
    case "সম্ভাব্য ভাই / বোন": return "bg-amber-400 text-slate-900";
    case "সম্ভাব্য বোন / ভাই": return "bg-amber-400 text-slate-900";
    case "সন্তান": return "bg-teal-600 text-white";
    case "স্বামী / স্ত্রী": return "bg-indigo-600 text-white";
    default: return "bg-slate-600 text-white";
  }
}

function applySavedAreaOrder(list: any[]): any[] {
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

async function generateVoterCardBlob(voter: Voter, areaName: string, hideSerial: boolean, dobText: string): Promise<Blob> {
  const W = 760, H = 960;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#064e3b"); bg.addColorStop(0.5, "#0f172a"); bg.addColorStop(1, "#022c22");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(16,185,129,0.15)"; ctx.beginPath(); ctx.arc(W - 60, 80, 160, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(245,158,11,0.10)"; ctx.beginPath(); ctx.arc(60, H - 100, 150, 0, Math.PI * 2); ctx.fill();
  const pad = 40, cardX = pad, cardY = 130, cardW = W - pad * 2, cardH = H - cardY - 80;
  ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.strokeStyle = "rgba(255,255,255,0.15)"; ctx.lineWidth = 2;
  roundRect(ctx, cardX, cardY, cardW, cardH, 28); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#10b981"; roundRect(ctx, 40, 36, 190, 42, 12); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 20px 'Hind Siliguri', sans-serif"; ctx.fillText("বনভেটি ২০২৭", 56, 64);
  ctx.fillStyle = "#fbbf24"; ctx.font = "bold 22px 'Hind Siliguri', sans-serif"; ctx.fillText("ভোটার তথ্য কার্ড", 250, 64);
  ctx.fillStyle = "#059669"; ctx.beginPath(); ctx.arc(W / 2, cardY + 80, 48, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 42px 'Hind Siliguri', sans-serif"; ctx.textAlign = "center";
  ctx.fillText((voter.name || "?").trim().charAt(0), W / 2, cardY + 95);
  ctx.font = "bold 32px 'Hind Siliguri', sans-serif"; ctx.fillText(voter.name || "", W / 2, cardY + 170);
  ctx.fillStyle = "#6ee7b7"; ctx.font = "600 19px 'Hind Siliguri', sans-serif";
  ctx.fillText(`${areaName} • ${voter.gender === "male" ? "পুরুষ" : "মহিলা"}${!hideSerial ? ` • ক্রমিক ${toBn(voter.serial_no)}` : ""}`, W / 2, cardY + 203);
  const rows: [string, string][] = [
    ["পিতা / স্বামী", voter.father_husband_name || "-"], ["মাতা", voter.mother_name || "-"],
    ["পেশা", voter.occupation || "-"], ["জন্ম তারিখ", dobText || "-"],
    ["পাড়া", voter.ward_name || "-"], ["ঠিকানা", voter.address_full || "-"],
  ];
  let y = cardY + 255; ctx.textAlign = "left";
  for (const [label, val] of rows) {
    ctx.fillStyle = "rgba(255,255,255,0.06)"; roundRect(ctx, cardX + 28, y - 24, cardW - 56, 58, 14); ctx.fill();
    ctx.fillStyle = "#94a3b8"; ctx.font = "600 15px 'Hind Siliguri', sans-serif"; ctx.fillText(label, cardX + 46, y - 3);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 19px 'Hind Siliguri', sans-serif";
    const lines = wrapText(ctx, val, cardW - 100); ctx.fillText(lines[0] || "-", cardX + 46, y + 20); y += 68;
  }
  ctx.textAlign = "center"; ctx.fillStyle = "#fbbf24"; ctx.font = "bold 21px 'Hind Siliguri', sans-serif";
  ctx.fillText("প্রার্থী: মোঃ আব্দুল করিম • বনভেটি, খরনা ইউনিয়ন", W / 2, H - 44);
  return new Promise(resolve => { canvas.toBlob(blob => { if (blob) resolve(blob); }, "image/png", 0.95); });
}
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = String(text).split(" "); const lines: string[] = []; let current = "";
  for (const w of words) { const test = current ? current + " " + w : w; if (ctx.measureText(test).width > maxWidth && current) { lines.push(current); current = w; } else current = test; }
  if (current) lines.push(current); return lines;
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<any>(null);
  const [areas, setAreas] = useState<any[]>([]);
  const [draggedAreaId, setDraggedAreaId] = useState<string | null>(null);
  const [allVoters, setAllVoters] = useState<Voter[]>([]);
  const [loading, setLoading] = useState(true);
  const profileRef = useRef<any>(null);
  const myAreaIdsRef = useRef<string[]>([]);

  const [activeAreaId, setActiveAreaId] = useState<string>(() => {
    if (typeof window === "undefined") return "all";
    try { return window.localStorage.getItem(AREA_STORAGE_KEY) || "all"; } catch { return "all"; }
  });
  const [tab, setTab] = useState<"search" | "stats" | "opinions" | "requests" | "notice" | "upload" | "print" | "settings" | "users" | "log">(() => {
    if (typeof window === "undefined") return "search";
    try {
      const saved = window.localStorage.getItem(TAB_STORAGE_KEY);
      return (saved as any) || "search";
    } catch { return "search"; }
  });

  useEffect(() => {
    try { window.localStorage.setItem(TAB_STORAGE_KEY, tab); } catch {}
  }, [tab]);

  useEffect(() => {
    try { window.localStorage.setItem(AREA_STORAGE_KEY, activeAreaId); } catch {}
  }, [activeAreaId]);

  const [query, setQuery] = useState("");
  const [searchField, setSearchField] = useState<"all" | "name" | "father" | "mother" | "address" | "serial">("name");
  const [genderFilter, setGenderFilter] = useState<"all" | "male" | "female">("all");
  const [slipFilter, setSlipFilter] = useState<"all" | "given" | "pending">("all");
  const [wardFilter, setWardFilter] = useState("all");
  const [hasBackup, setHasBackup] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [searched, setSearched] = useState(false);
  const [results, setResults] = useState<{ voter: Voter; score: number }[]>([]);
  const [todayCount, setTodayCount] = useState(0);
  const [cardOpens, setCardOpens] = useState(0);
  const todayCountRef = useRef(0);
  const cardOpensRef = useRef(0);

  const [pendingDobVoterIds, setPendingDobVoterIds] = useState<string[]>([]);
  const [approvedDobVoterIds, setApprovedDobVoterIds] = useState<string[]>([]);

  const [modalStack, setModalStack] = useState<ModalState[]>([]);
  const currentModal = modalStack.length > 0 ? modalStack[modalStack.length - 1] : null;
  const selectedVoter = currentModal?.type === "voter" ? currentModal.voter : null;
  const familyModalVoter = currentModal?.type === "family" ? currentModal.voter : null;

  const [slipLogUserId, setSlipLogUserId] = useState<string | null>(null);

  const [uploadAreaId, setUploadAreaId] = useState("");
  const [uploadGender, setUploadGender] = useState<"male" | "female">("male");
  const [uploading, setUploading] = useState(false);
  const [uploadDragActive, setUploadDragActive] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [uploadLogs, setUploadLogs] = useState<{ name: string; status: string; ok: boolean }[]>([]);
  const [uploads, setUploads] = useState<UploadRow[]>([]);
  const [deletingUploadId, setDeletingUploadId] = useState<string | null>(null);

  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<"all" | "user" | "manager" | "admin" | "super_admin">("all");
  const [managerAreas, setManagerAreas] = useState<any[]>([]);
  const [requests, setRequests] = useState<DeleteRequestRow[]>([]);
  const [opinions, setOpinions] = useState<OpinionRow[]>([]);
  const [myAreaIds, setMyAreaIds] = useState<string[]>([]);
  const [newAreaName, setNewAreaName] = useState("");
  const [addingArea, setAddingArea] = useState(false);
  const [userActivities, setUserActivities] = useState<Record<string, { search_count: number; card_open_count: number }>>({});

  const [noticeEnabled, setNoticeEnabled] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");
  const [savingNotice, setSavingNotice] = useState(false);

  const [heroImageUrl, setHeroImageUrl] = useState(DEFAULT_HERO_IMAGE);
  const [aboutImageUrl, setAboutImageUrl] = useState(DEFAULT_ABOUT_IMAGE);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(DEFAULT_GALLERY);
  const [savingImages, setSavingImages] = useState(false);

  const [printLayout, setPrintLayout] = useState<PrintLayoutConfig>(() => loadPrintLayoutFromStorage());
  const [savingPrintLayout, setSavingPrintLayout] = useState(false);

  const [siteSettings, setSiteSettings] = useState<SiteSettingsData>(DEFAULT_SITE_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);
  const [wipeConfirmText, setWipeConfirmText] = useState("");
  const [wipingData, setWipingData] = useState(false);

  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const role = profile?.role || "user";
  const isSuperAdmin = role === "super_admin";
  const isAdmin = role === "admin" || isSuperAdmin;
  const isManager = role === "manager";
  const isUser = role === "user";
  const hasGlobalDob = isAdmin || isManager || profile?.can_view_dob === true;

  const canViewVoterDob = useCallback((voterId: string) => hasGlobalDob || approvedDobVoterIds.includes(voterId), [hasGlobalDob, approvedDobVoterIds]);
  const dailySearchLimit = profile?.daily_search_limit ?? 5;
  const dailyCardLimit = profile?.daily_card_limit ?? 20;

  function showAlert(message: string, variant: DialogState["variant"] = "info", title?: string) { setDialog({ type: "alert", message, variant, title }); }
  function showConfirm(message: string, onOk: () => void, variant: DialogState["variant"] = "warning", title?: string) { setDialog({ type: "confirm", message, variant, onOk, title }); }
  function showPrompt(message: string, onOk: (val: string) => void, placeholder?: string, title?: string) { setDialog({ type: "prompt", message, onOk: (val) => onOk(val || ""), placeholder, title }); }
  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(null), 2500); }

  const areaMap = useMemo(() => { const m: Record<string, string> = {}; areas.forEach(a => (m[a.id] = a.name)); return m; }, [areas]);
  const voterMap = useMemo(() => { const m: Record<string, Voter> = {}; allVoters.forEach(v => (m[v.id] = v)); return m; }, [allVoters]);
  const userMap = useMemo(() => { const m: Record<string, any> = {}; allUsers.forEach(u => (m[u.id] = u)); return m; }, [allUsers]);
  const visibleAreas = useMemo(() => { if (isManager) return areas.filter(a => myAreaIds.includes(a.id)); return areas; }, [areas, isManager, myAreaIds]);
  const voters = useMemo(() => { if (activeAreaId === "all") return allVoters; return allVoters.filter(v => v.area_id === activeAreaId); }, [allVoters, activeAreaId]);

  const wards = useMemo(() => Array.from(new Set(voters.map(v => v.ward_name).filter(Boolean))).sort(), [voters]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return allUsers.filter(u => {
      const roleMatch = userRoleFilter === "all" || u.role === userRoleFilter;
      if (!roleMatch) return false;
      if (!q) return true;
      return String(u.name || "").toLowerCase().includes(q) || String(u.email || "").toLowerCase().includes(q);
    });
  }, [allUsers, userSearch, userRoleFilter]);

  useEffect(() => {
    if (!isManager || visibleAreas.length === 0) return;
    if (activeAreaId === "all" || !visibleAreas.some(a => a.id === activeAreaId)) setActiveAreaId(visibleAreas[0].id);
  }, [isManager, visibleAreas, activeAreaId]);

  useEffect(() => {
    if (!profile) return;
    const r = profile.role || "user";
    const allowedTabs =
      r === "user"
        ? ["search"]
        : r === "manager"
        ? ["search", "stats", "opinions"]
        : ["search", "stats", "opinions", "requests", "notice", "upload", "print", "settings", "users", "log"];

    if (!allowedTabs.includes(tab)) {
      setTab("search");
    }
  }, [profile, tab]);

  const persistAreaOrder = useCallback((nextAreas: any[]) => {
    setAreas(nextAreas);
    try { window.localStorage.setItem(AREA_ORDER_KEY, JSON.stringify(nextAreas.map(a => a.id))); } catch {}
  }, []);

  const moveAreaByIndex = useCallback((fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || toIdx >= areas.length) return;
    const next = [...areas];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    persistAreaOrder(next);
    showToast("এলাকার ক্রম আপডেট হয়েছে ✓");
  }, [areas, persistAreaOrder]);

  const loadUserDobRequests = useCallback(async (userId: string) => {
    const { data, error } = await supabase.from("delete_requests").select("voter_id,status,request_type").eq("requested_by", userId).eq("request_type", "dob_view");
    if (error || !data) return;
    const pending: string[] = [], approved: string[] = [];
    data.forEach((row: any) => { if (!row.voter_id) return; if (row.status === "approved") approved.push(row.voter_id); else if (row.status === "pending") pending.push(row.voter_id); });
    setPendingDobVoterIds(Array.from(new Set(pending))); setApprovedDobVoterIds(Array.from(new Set(approved)));
  }, []);

  const loadSiteSettings = useCallback(async () => {
    const { data } = await supabase.from("site_content").select("key,value").in("key", [
      "notice_data", "hero_image", "about_image", "gallery_1", "gallery_2", "gallery_3", "gallery_4", "print_layout_config", "site_settings_v1",
    ]);
    if (!data) return;
    const nextGallery = [...DEFAULT_GALLERY];
    data.forEach((row: any) => {
      if (row.key === "notice_data" && row.value) {
        try { const parsed = JSON.parse(row.value); setNoticeEnabled(Boolean(parsed.enabled)); setNoticeTitle(parsed.title || ""); setNoticeBody(parsed.body || ""); } catch {}
      } else if (row.key === "hero_image" && row.value) setHeroImageUrl(row.value);
      else if (row.key === "about_image" && row.value) setAboutImageUrl(row.value);
      else if (row.key?.startsWith("gallery_") && row.value) { const idx = parseInt(row.key.replace("gallery_", ""), 10) - 1; if (idx >= 0 && idx < 4) nextGallery[idx] = row.value; }
      else if (row.key === "print_layout_config" && row.value) {
        try {
          const parsed = JSON.parse(row.value);
          const merged: PrintLayoutConfig = {
            ...DEFAULT_PRINT_LAYOUT, ...parsed,
            visibleFields: { ...DEFAULT_PRINT_LAYOUT.visibleFields, ...(parsed?.visibleFields || {}) },
            fieldLabels: { ...DEFAULT_PRINT_LAYOUT.fieldLabels, ...(parsed?.fieldLabels || {}) },
            fieldOrder: Array.isArray(parsed?.fieldOrder) && parsed.fieldOrder.length ? parsed.fieldOrder : DEFAULT_PRINT_LAYOUT.fieldOrder,
          };
          setPrintLayout(merged);
          try { window.localStorage.setItem(PRINT_LAYOUT_STORAGE_KEY, JSON.stringify(merged)); } catch {}
        } catch {}
      } else if (row.key === "site_settings_v1" && row.value) setSiteSettings(parseSiteSettings(row.value));
    });
    setGalleryUrls(nextGallery);
  }, []);

  const loadVoters = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const onlyAreas = profileRef.current?.role === "manager" ? myAreaIdsRef.current : null;
    if (onlyAreas && onlyAreas.length === 0) { setAllVoters([]); if (!silent) setLoading(false); return; }
    const PAGE = 1000; let from = 0; let all: Voter[] = [];
    while (true) {
      let q = supabase.from("voters").select("id,serial_no,name,gender,father_husband_name,mother_name,occupation,birth_date,age,address_full,area_id,ward_name,family_id,slip_given,slip_given_at,slip_given_by,is_starred,upload_id").eq("is_deleted", false).order("serial_no", { ascending: true }).order("id");
      if (onlyAreas) q = q.in("area_id", onlyAreas);
      const { data, error } = await q.range(from, from + PAGE - 1);
      if (error || !data || data.length === 0) break;
      all = [...all, ...(data as Voter[])];
      if (data.length < PAGE) break;
      from += PAGE;
    }
    if (all.length > 0) {
      setAllVoters(all);
    }
    if (!silent) setLoading(false);
  }, []);

  const loadUserActivity = useCallback(async (userId: string) => {
    const today = getTodayStr();
    const { data } = await supabase.from("user_daily_activity").select("search_count,card_open_count").eq("user_id", userId).eq("activity_date", today).single();
    const s = data?.search_count || 0, c = data?.card_open_count || 0;
    todayCountRef.current = s; cardOpensRef.current = c; setTodayCount(s); setCardOpens(c);
  }, []);

  const loadUploads = useCallback(async () => {
    const { data } = await supabase.from("uploads").select("*").order("uploaded_at", { ascending: false });
    setUploads((data as UploadRow[]) || []);
  }, []);

  const loadAdminData = useCallback(async () => {
    const today = getTodayStr();
    const roleNow = profileRef.current?.role;
    const isAdminNow = roleNow === "admin" || roleNow === "super_admin";
    const [{ data: u }, { data: ma }, { data: rq }, { data: ar }, { data: act }, { data: op }, { data: reads }] = await Promise.all([
      supabase.from("users").select("id,name,email,role,can_view_dob,dob_request_pending,daily_search_limit,daily_card_limit,created_at").order("created_at", { ascending: false }),
      supabase.from("manager_areas").select("*"),
      isAdminNow ? supabase.from("delete_requests").select("*").order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
      supabase.from("areas").select("*").order("name"),
      isAdminNow ? supabase.from("user_daily_activity").select("*").eq("activity_date", today) : Promise.resolve({ data: [] }),
      supabase.from("opinions").select("*").order("created_at", { ascending: false }),
      // RLS limits this to the signed-in user's own rows.
      supabase.from("opinion_reads").select("opinion_id"),
    ]);
    const orderedAreas = applySavedAreaOrder(ar || []);
    setAllUsers(u || []); setManagerAreas(ma || []); setRequests((rq as DeleteRequestRow[]) || []); setAreas(orderedAreas); 
    const readIds = new Set((reads || []).map((r: any) => r.opinion_id));
    setOpinions(((op as OpinionRow[]) || []).map(o => (readIds.has(o.id) ? { ...o, status: "read" } : o)));
    if (orderedAreas[0]) setUploadAreaId(prev => prev || orderedAreas[0].id);
    const actMap: Record<string, { search_count: number; card_open_count: number }> = {};
    (act || []).forEach((a: any) => { actMap[a.user_id] = { search_count: a.search_count, card_open_count: a.card_open_count }; });
    setUserActivities(actMap);
  }, []);

  useEffect(() => {
    let active = true;
    // Remove the voter list that earlier versions cached on this device.
    try { window.localStorage.removeItem("bonbheti_voters_cache"); } catch {}

    const initDashboard = async (userId?: string) => {
      let uid = userId;
      if (!uid) {
        const { data: { session } } = await supabase.auth.getSession();
        uid = session?.user?.id;
        if (!uid) {
          await new Promise((r) => setTimeout(r, 350));
          const { data: retry } = await supabase.auth.getSession();
          uid = retry.session?.user?.id;
        }
      }
      if (!active) return;
      if (!uid) { setLoading(false); return; }

      const { data: p } = await supabase.from("users").select("*").eq("id", uid).single();
      if (!active) return;
      if (p?.role !== "admin" && p?.role !== "super_admin") {
        const settings = await fetchSiteSettings();
        if (!active) return;
        if (settings.maintenanceMode) { window.location.replace("/maintenance"); return; }
      }
      profileRef.current = p; setProfile(p);

      const { data: areaList } = await supabase.from("areas").select("*").order("name");
      if (!active) return;
      const orderedAreas = applySavedAreaOrder(areaList || []);
      setAreas(orderedAreas); if (orderedAreas[0]) setUploadAreaId(orderedAreas[0].id);

      if (p?.role === "manager") {
        const { data: ma } = await supabase.from("manager_areas").select("area_id").eq("manager_id", uid);
        const ids = (ma || []).map((x: any) => x.area_id); myAreaIdsRef.current = ids; setMyAreaIds(ids);
        if (ids[0]) setActiveAreaId(prev => (prev && (prev === "all" ? false : ids.includes(prev)) ? prev : ids[0]));
      }
      await Promise.all([loadVoters(), loadUserActivity(uid), loadUploads(), loadUserDobRequests(uid), loadSiteSettings()]);
      if (p?.role === "admin" || p?.role === "super_admin" || p?.role === "manager") await loadAdminData();
    };

    initDashboard();

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "SIGNED_IN" && session?.user?.id && !profileRef.current) {
        initDashboard(session.user.id);
      } else if (event === "SIGNED_OUT") {
        profileRef.current = null; setProfile(null);
      }
    });

    return () => { active = false; listener.subscription.unsubscribe(); };
  }, [loadVoters, loadUserActivity, loadUploads, loadUserDobRequests, loadAdminData, loadSiteSettings]);

  useEffect(() => {
    if (!loading && !profile) {
      window.location.replace("/?login=1");
    }
  }, [loading, profile]);

  async function saveNotice(e: React.FormEvent) {
    e.preventDefault(); if (!isAdmin) return; setSavingNotice(true);
    try {
      const payload = JSON.stringify({ enabled: noticeEnabled, title: noticeTitle.trim(), body: noticeBody.trim(), updated_at: new Date().toISOString() });
      const { error } = await supabase.from("site_content").upsert({ key: "notice_data", value: payload }, { onConflict: "key" });
      if (error) throw error; showToast(noticeEnabled ? "নোটিশ প্রকাশিত হয়েছে ✓" : "নোটিশ বন্ধ করা হয়েছে");
    } catch (err: any) { showAlert("নোটিশ সেভ ব্যর্থ: " + (err?.message || ""), "error"); } finally { setSavingNotice(false); }
  }

  async function saveSiteImages(e: React.FormEvent) {
    e.preventDefault(); if (!isAdmin) return; setSavingImages(true);
    try {
      const hero = heroImageUrl.trim() || DEFAULT_HERO_IMAGE;
      const about = aboutImageUrl.trim() || DEFAULT_ABOUT_IMAGE;
      const g = [0, 1, 2, 3].map(i => galleryUrls[i]?.trim() || DEFAULT_GALLERY[i]);
      const { error } = await supabase.from("site_content").upsert([
        { key: "hero_image", value: hero }, { key: "about_image", value: about },
        { key: "gallery_1", value: g[0] }, { key: "gallery_2", value: g[1] }, { key: "gallery_3", value: g[2] }, { key: "gallery_4", value: g[3] },
      ], { onConflict: "key" });
      if (error) throw error; setHeroImageUrl(hero); setAboutImageUrl(about); setGalleryUrls(g); showToast("সব ছবির লিংক আপডেট হয়েছে ✓");
    } catch (err: any) { showAlert("ছবি সেভ ব্যর্থ: " + (err?.message || ""), "error"); } finally { setSavingImages(false); }
  }

  async function savePrintLayout() {
    if (!isAdmin) return; setSavingPrintLayout(true);
    try {
      const serialized = JSON.stringify(printLayout);
      try { window.localStorage.setItem(PRINT_LAYOUT_STORAGE_KEY, serialized); } catch {}
      const { error } = await supabase.from("site_content").upsert({ key: "print_layout_config", value: serialized }, { onConflict: "key" });
      if (error) throw error; showToast("প্রিন্ট লেআউট সেভ হয়েছে ✓");
    } catch (err: any) { showAlert("প্রিন্ট লেআউট সেভ ব্যর্থ: " + (err?.message || ""), "error"); } finally { setSavingPrintLayout(false); }
  }

  async function handleSaveSiteSettings(e: React.FormEvent) {
    e.preventDefault(); if (!isAdmin) return; setSavingSettings(true);
    try { await saveSiteSettings(siteSettings); showToast(siteSettings.maintenanceMode ? "মেইনটেন্যান্স মোড চালু হয়েছে ✓" : "সেটিংস সেভ হয়েছে ✓"); }
    catch (err: any) { showAlert("সেটিংস সেভ ব্যর্থ: " + (err?.message || ""), "error"); } finally { setSavingSettings(false); }
  }

  async function handleBackup() {
    if (!isAdmin) return;
    setBackingUp(true);
    try {
      const count = await downloadVoterBackup(areaMap);
      setHasBackup(true);
      showToast(count ? `${toBn(count)} জনের ব্যাকআপ ডাউনলোড হয়েছে` : "ব্যাকআপ নেওয়ার মতো ভোটার নেই");
    } catch (err: any) {
      showAlert("ব্যাকআপ ব্যর্থ: " + err.message, "error");
    } finally {
      setBackingUp(false);
    }
  }

  async function handleWipeAllData() {
    if (!isSuperAdmin || !hasBackup || wipeConfirmText.trim() !== "DELETE ALL") return;
    setWipingData(true);
    try {
      // Runs as one database transaction, so it cannot stop halfway.
      await must(supabase.rpc("wipe_all_data"));
      setAllVoters([]); setResults([]); setWipeConfirmText(""); setHasBackup(false);
      await Promise.all([loadUploads(), loadAdminData()]);
      showToast("সব ভোটার, আপলোড, রিকোয়েস্ট ও অভিযোগ ডিলিট হয়েছে");
    } catch (err: any) { showAlert("All Data Delete ব্যর্থ: " + (err?.message || ""), "error"); } finally { setWipingData(false); }
  }

  async function uploadPrintAsset(file: File, kind: "logo" | "watermark"): Promise<string> {
    const ext = (file.name.split(".").pop() || "png").toLowerCase();
    const path = `print/${kind}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("site-assets").upload(path, file, { upsert: true });
    if (error) throw error;
    return supabase.storage.from("site-assets").getPublicUrl(path).data.publicUrl;
  }

  async function markOpinionRead(id: string) {
    if ((!isAdmin && !isManager) || !profile?.id) return;
    const { error } = await supabase
      .from("opinion_reads")
      .upsert({ opinion_id: id, user_id: profile.id }, { onConflict: "opinion_id,user_id", ignoreDuplicates: true });
    if (error) { showAlert("আপডেট হয়নি: " + error.message, "error"); return; }
    setOpinions(prev => prev.map(o => (o.id === id ? { ...o, status: "read" } : o)));
    showToast("পঠিত মার্ক করা হয়েছে");
  }
  async function deleteOpinion(id: string) {
    if (!isAdmin) return;
    showConfirm("এই অভিযোগ ডিলিট করবেন?", async () => {
      const { data, error } = await supabase.from("opinions").delete().eq("id", id).select("id");
      if (error) { showAlert("ডিলিট ব্যর্থ: " + error.message, "error"); return; }
      if (!data || data.length === 0) {
        showAlert("ডাটাবেস থেকে ডিলিট হয়নি (Supabase RLS DELETE পলিসি চেক করুন)।", "warning", "অনুমতি নেই");
        return;
      }
      setOpinions(prev => prev.filter(o => o.id !== id));
      showToast("অভিযোগ ডিলিট হয়েছে ✓");
    }, "danger", "অভিযোগ ডিলিট");
  }
  async function deleteRequestRow(reqId: string) {
    if (!isAdmin) return;
    showConfirm("এই রিকোয়েস্ট ডিলিট করবেন?", async () => {
      const { data, error } = await supabase.from("delete_requests").delete().eq("id", reqId).select("id");
      if (error) { showAlert("ডিলিট ব্যর্থ: " + error.message, "error"); return; }
      if (!data || data.length === 0) {
        showAlert("ডাটাবেস থেকে ডিলিট হয়নি (Supabase RLS DELETE পলিসি চেক করুন)।", "warning", "অনুমতি নেই");
        return;
      }
      setRequests(prev => prev.filter(r => r.id !== reqId));
      showToast("রিকোয়েস্ট ডিলিট হয়েছে ✓");
    }, "danger", "রিকোয়েস্ট ডিলিট");
  }

  async function recordActivity(field: "search_count" | "card_open_count") {
    if (!profile?.id) return;
    const today = getTodayStr();
    const currentVal = field === "search_count" ? todayCountRef.current : cardOpensRef.current;
    await supabase.from("user_daily_activity").upsert({ user_id: profile.id, activity_date: today, [field]: currentVal }, { onConflict: "user_id,activity_date" });
  }

  const performSearch = useCallback(async (explicitQ?: string, explicitSlip?: "all" | "given" | "pending") => {
    const q = (explicitQ ?? query).trim(); const slipMode = explicitSlip ?? slipFilter;
    const ward = isUser ? "all" : wardFilter;
    const browsing = q.length < 1 && (slipMode !== "all" || ward !== "all");
    if (q.length < 1 && !browsing) { setSearched(false); setResults([]); return; }
    if (isUser && !siteSettings.allowUserSearch) { showAlert("বর্তমানে ইউজার সার্চ সাময়িকভাবে বন্ধ আছে।", "warning"); return; }
    if (isUser && todayCountRef.current >= dailySearchLimit && q.length >= 1) { showAlert(`আজকের ${dailySearchLimit}টি সার্চের লিমিট শেষ!`, "warning"); return; }
    let pool = voters;
    if (genderFilter !== "all") pool = pool.filter(v => v.gender === genderFilter);
    if (slipMode === "given") pool = pool.filter(v => v.slip_given);
    if (slipMode === "pending") pool = pool.filter(v => !v.slip_given);
    if (ward !== "all") pool = pool.filter(v => v.ward_name === ward);
    let finalList: { voter: Voter; score: number }[] = [];
    if (browsing) finalList = pool.slice(0, isUser ? 20 : 300).map(voter => ({ voter, score: 0 }));
    else {
      finalList = pool.map(v => {
        let score = 0;
        if (searchField === "all") score = Math.max(fuzzyScore(q, v.name), fuzzyScore(q, v.father_husband_name) - 4, fuzzyScore(q, v.mother_name) - 5, fuzzyScore(q, v.serial_no));
        else score = fuzzyScore(q, { name: v.name, father: v.father_husband_name, mother: v.mother_name, address: v.address_full, serial: v.serial_no }[searchField]);
        return { voter: v, score };
      }).filter(x => x.score >= 55).sort((a, b) => b.score - a.score).slice(0, isUser ? 20 : 100);
    }
    setResults(finalList); setSearched(true);
    if (isUser && profile?.id && q.length >= 1) { todayCountRef.current += 1; setTodayCount(todayCountRef.current); await recordActivity("search_count"); }
  }, [query, searchField, genderFilter, slipFilter, wardFilter, voters, isUser, dailySearchLimit, profile, siteSettings.allowUserSearch]);

  useEffect(() => {
    if (isUser) return;
    if ((slipFilter !== "all" || wardFilter !== "all") && query.trim().length === 0) { performSearch("", slipFilter); return; }
    const q = query.trim();
    if (q.length < 2) { setSearched(false); setResults([]); return; }
    const timer = setTimeout(() => { performSearch(q); }, 600);
    return () => clearTimeout(timer);
  }, [isUser, query, searchField, genderFilter, slipFilter, wardFilter, activeAreaId, voters.length]);

  useEffect(() => { setWardFilter("all"); }, [activeAreaId]);

  function pushModal(m: ModalState) { setModalStack(prev => [...prev, m]); }
  function closeModal() { setModalStack(prev => prev.slice(0, -1)); }
  function openVoterCard(v: Voter) {
    if (isUser && !siteSettings.allowUserCardOpen) { showAlert("বর্তমানে কার্ড দেখা সাময়িকভাবে বন্ধ আছে।", "warning"); return; }
    if (isUser && cardOpensRef.current >= dailyCardLimit) { showAlert(`আজকের ${dailyCardLimit}টি কার্ড দেখার লিমিট শেষ!`, "warning"); return; }
    if (isUser) { cardOpensRef.current += 1; setCardOpens(cardOpensRef.current); recordActivity("card_open_count"); }
    pushModal({ type: "voter", voter: v });
  }
  function openFamilyFromVoter(v: Voter) { pushModal({ type: "family", voter: v }); }

  async function requestDobForVoter(v: Voter) {
    if (!profile?.id || hasGlobalDob || approvedDobVoterIds.includes(v.id)) return;
    if (pendingDobVoterIds.includes(v.id)) { showToast("রিকোয়েস্ট ইতিমধ্যে অপেক্ষমাণ"); return; }
    const { error } = await supabase.from("delete_requests").insert({ voter_id: v.id, requested_by: profile.id, request_type: "dob_view", reason: `জন্ম তারিখ দেখার অনুমতি: ${v.name} (ক্রমিক ${toBn(v.serial_no)})` });
    if (error) { showAlert("রিকোয়েস্ট পাঠানো যায়নি: " + error.message, "error"); return; }
    setPendingDobVoterIds(prev => [...prev, v.id]); showAlert("রিকোয়েস্ট পাঠানো হয়েছে।", "success");
  }
  async function approveDob(userId: string) { if (!isAdmin) return; await supabase.from("users").update({ can_view_dob: true, dob_request_pending: false }).eq("id", userId); await loadAdminData(); showToast("অনুমোদন দেওয়া হয়েছে"); }
  async function rejectDob(userId: string) { if (!isAdmin) return; await supabase.from("users").update({ dob_request_pending: false }).eq("id", userId); await loadAdminData(); showToast("প্রত্যাখ্যান করা হয়েছে"); }

  async function toggleSlipGiven(v: Voter) {
    if (isUser) { showAlert("আপনার রোলে এই কাজ করা যাবে না", "warning"); return; }
    const newVal = !v.slip_given, now = new Date().toISOString();
    const updater = (x: Voter): Voter => x.id === v.id ? { ...x, slip_given: newVal, slip_given_at: newVal ? now : null, slip_given_by: newVal ? profile?.id : null } : x;
    setAllVoters(prev => prev.map(updater)); setResults(prev => prev.map(r => (r.voter.id === v.id ? { ...r, voter: updater(r.voter) } : r)));
    setModalStack(prev => prev.map(m => (m.voter.id === v.id ? { ...m, voter: updater(m.voter) } : m)));
    const { error } = await supabase.from("voters").update({ slip_given: newVal, slip_given_at: newVal ? now : null, slip_given_by: newVal ? profile?.id : null }).eq("id", v.id);
    if (error) { showAlert("আপডেট ব্যর্থ: " + error.message, "error"); loadVoters(true); } else showToast(newVal ? "✓ স্লিপ দেওয়া হয়েছে" : "স্লিপ মার্ক সরানো হয়েছে");
  }

  function markFamilySlips(members: Voter[]) {
    if (isUser) return;
    const pending = members.filter(v => !v.slip_given);
    if (pending.length === 0) { showToast("সবার স্লিপ দেওয়া হয়ে গেছে"); return; }
    // Family links are inferred from names, so the list is shown before saving.
    showConfirm(`এই ${toBn(pending.length)} জনের স্লিপ দেওয়া হয়েছে মার্ক করবেন?\n\n${pending.map(v => v.name).join("\n")}`, async () => {
      const patch = { slip_given: true, slip_given_at: new Date().toISOString(), slip_given_by: profile?.id as string };
      const { data, error } = await supabase.from("voters").update(patch).in("id", pending.map(v => v.id)).select("id");
      if (error) { showAlert("আপডেট ব্যর্থ: " + error.message, "error"); return; }
      const saved = new Set((data || []).map((r: any) => r.id));
      const apply = (v: Voter): Voter => (saved.has(v.id) ? { ...v, ...patch } : v);
      setAllVoters(prev => prev.map(apply));
      setResults(prev => prev.map(r => ({ ...r, voter: apply(r.voter) })));
      setModalStack(prev => prev.map(m => ({ ...m, voter: apply(m.voter) })));
      showToast(`${toBn(saved.size)} জনের স্লিপ মার্ক হয়েছে`);
    }, "info", "পরিবারের স্লিপ");
  }

  async function toggleStar(v: Voter) {
    if (isUser) return;
    const newVal = !v.is_starred;
    const updater = (x: Voter): Voter => (x.id === v.id ? { ...x, is_starred: newVal } : x);
    setAllVoters(prev => prev.map(updater)); setResults(prev => prev.map(r => (r.voter.id === v.id ? { ...r, voter: updater(r.voter) } : r)));
    setModalStack(prev => prev.map(m => (m.voter.id === v.id ? { ...m, voter: updater(m.voter) } : m)));
    const { error } = await supabase.from("voters").update({ is_starred: newVal }).eq("id", v.id);
    if (error) { showAlert("আপডেট ব্যর্থ: " + error.message, "error"); loadVoters(true); }
  }

  function handleDeleteVoter(v: Voter) {
    if (isAdmin) {
      showConfirm("এই ভোটার ডিলিট করবেন?", async () => { const { error } = await supabase.from("voters").update({ is_deleted: true }).eq("id", v.id); if (error) { showAlert("ডিলিট ব্যর্থ: " + error.message, "error"); return; } closeModal(); loadVoters(true); showToast("ভোটার ডিলিট হয়েছে"); }, "danger");
    } else if (isManager) {
      showPrompt("ডিলিট করার কারণ লিখুন:", async (reason) => { if (!reason.trim()) return; const { error } = await supabase.from("delete_requests").insert({ voter_id: v.id, requested_by: profile?.id, request_type: "delete", reason: reason.trim() }); if (error) { showAlert("রিকোয়েস্ট পাঠানো যায়নি: " + error.message, "error"); return; } showAlert("ডিলিট রিকোয়েস্ট পাঠানো হয়েছে।", "success"); });
    }
  }

  async function copyVoterInfo(v: Voter) {
    const text = `নাম: ${v.name}\nপিতা/স্বামী: ${v.father_husband_name}\nমাতা: ${v.mother_name}\nপেশা: ${v.occupation}\nজন্ম: ${formatDob(v.birth_date, canViewVoterDob(v.id))}\nঠিকানা: ${v.address_full}`;
    try { await navigator.clipboard.writeText(text); showToast("কপি হয়েছে ✓"); } catch {}
  }

  async function saveVoterPicture(v: Voter) {
    const blob = await generateVoterCardBlob(v, areaMap[v.area_id] || "বনভেটি", !canViewVoterDob(v.id), formatDob(v.birth_date, canViewVoterDob(v.id)));
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `${v.name}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000); showToast("ছবি সেভ হয়েছে ✓");
  }

  async function shareVoterInfo(v: Voter) {
    const text = `নাম: ${v.name}\nপিতা/স্বামী: ${v.father_husband_name}\nমাতা: ${v.mother_name}\nঠিকানা: ${v.address_full}`;
    if ((navigator as any).share) { try { await (navigator as any).share({ title: v.name, text }); return; } catch {} }
    await navigator.clipboard.writeText(text); showToast("তথ্য কপি হয়েছে ✓");
  }

  const processExcelFiles = useCallback(async (fileList: File[]) => {
    const validFiles = fileList.filter(f => /\.(xlsx|xls)$/i.test(f.name));
    if (validFiles.length === 0 || !uploadAreaId) return;
    setUploading(true);
    setUploadLogs([]);
    setUploadMsg(`${toBn(validFiles.length)}টি ফাইল প্রসেস হচ্ছে...`);
    let totalImported = 0;

    for (const file of validFiles) {
      try {
        const { data: upData, error: upErr } = await supabase
          .from("uploads")
          .insert({ filename: file.name, area_id: uploadAreaId, gender: uploadGender, row_count: 0, uploaded_by: profile?.id })
          .select("id")
          .single();
        if (upErr) throw upErr;

        const parsed = await parseVoterExcel(file, uploadAreaId, uploadGender, upData.id);
        let added = 0;
        for (let i = 0; i < parsed.length; i += 100) {
          const { data: inserted, error } = await supabase
            .from("voters")
            .upsert(parsed.slice(i, i + 100), { onConflict: "area_id,gender,voter_no", ignoreDuplicates: true })
            .select("id");
          if (error) throw error;
          added += inserted?.length ?? 0;
        }
        await supabase.from("uploads").update({ row_count: added }).eq("id", upData.id);
        totalImported += added;
        setUploadLogs(prev => [...prev, { name: file.name, status: `নতুন ${toBn(added)} জন, আগে থেকে ছিল ${toBn(parsed.length - added)} জন`, ok: true }]);
      } catch (err: any) {
        setUploadLogs(prev => [...prev, { name: file.name, status: err?.message || "আপলোড ব্যর্থ", ok: false }]);
      }
    }

    setUploadMsg(`✅ সম্পন্ন — মোট ${toBn(totalImported)} জন নতুন ভোটার যোগ হয়েছে।`);
    await Promise.all([loadVoters(true), loadUploads()]);
    setUploading(false);
  }, [uploadAreaId, uploadGender, profile?.id, loadVoters, loadUploads]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    if (files.length === 0) return;
    await processExcelFiles(files);
  }

  function deleteUpload(u: UploadRow) {
    if (!isAdmin) return;
    showConfirm(`"${u.filename}" ডিলিট করবেন?`, async () => { setDeletingUploadId(u.id); try { await must(supabase.from("voters").delete().eq("upload_id", u.id)); await must(supabase.from("uploads").delete().eq("id", u.id)); showToast("ডিলিট হয়েছে"); } catch (err: any) { showAlert("ডিলিট ব্যর্থ: " + err.message, "error"); } finally { setDeletingUploadId(null); await Promise.all([loadVoters(true), loadUploads()]); } }, "danger");
  }

  async function updateUserRole(userId: string, newRole: string) {
    if (!isAdmin) return;
    if (userId === profile?.id) { showAlert("নিজের রোল নিজে বদলানো যাবে না।", "warning"); return; }
    const { data, error } = await supabase
      .from("users")
      .update({ role: newRole })
      .eq("id", userId)
      .select("id, role");

    if (error) {
      showAlert("রোল আপডেট ব্যর্থ: " + error.message, "error");
      return;
    }
    if (!data || data.length === 0) {
      showAlert("ডাটাবেসে রোল আপডেট হয়নি (Supabase users টেবিলের UPDATE RLS পলিসি চেক করুন)।", "warning", "অনুমতি নেই");
      return;
    }
    setAllUsers(prev => prev.map(u => (u.id === userId ? { ...u, role: newRole } : u)));
    showToast("রোল আপডেট হয়েছে ✓");
  }
  async function updateUserLimit(userId: string, field: "daily_card_limit" | "daily_search_limit", value: number) { if (!isAdmin || isNaN(value) || value < 0) return; await supabase.from("users").update({ [field]: value }).eq("id", userId); await loadAdminData(); }
  function resetUserActivity(userId: string, userName: string) { if (!isAdmin) return; showConfirm(`"${userName}" এর আজকের লিমিট রিসেট করবেন?`, async () => { await supabase.from("user_daily_activity").delete().eq("user_id", userId).eq("activity_date", getTodayStr()); await loadAdminData(); showToast("রিসেট হয়েছে"); }, "warning"); }
  async function toggleManagerArea(managerId: string, areaId: string) { if (!isAdmin) return; const ex = managerAreas.find(m => m.manager_id === managerId && m.area_id === areaId); if (ex) await supabase.from("manager_areas").delete().eq("id", ex.id); else await supabase.from("manager_areas").insert({ manager_id: managerId, area_id: areaId }); await loadAdminData(); }
  async function handleAddArea(e: React.FormEvent) { e.preventDefault(); if (!isAdmin || !newAreaName.trim()) return; setAddingArea(true); await supabase.from("areas").insert({ name: newAreaName.trim(), union_name: "খরনা", district: "বগুড়া" }); setNewAreaName(""); setAddingArea(false); await loadAdminData(); showToast("এলাকা যোগ হয়েছে"); }
  function renameArea(area: any) { if (!isAdmin) return; showPrompt("নতুন নাম:", async (nm) => { if (!nm.trim()) return; await supabase.from("areas").update({ name: nm.trim() }).eq("id", area.id); await loadAdminData(); showToast("নাম পরিবর্তন হয়েছে"); }, area.name); }
  function deleteArea(area: any) { if (!isAdmin) return; showConfirm(`"${area.name}" ডিলিট করবেন?`, async () => { try { await must(supabase.from("voters").delete().eq("area_id", area.id)); await must(supabase.from("areas").delete().eq("id", area.id)); showToast("এলাকা ডিলিট হয়েছে"); } catch (err: any) { showAlert("ডিলিট ব্যর্থ: " + err.message, "error"); } finally { await Promise.all([loadAdminData(), loadVoters(true)]); } }, "danger"); }
  async function handleRequest(req: DeleteRequestRow, approve: boolean) {
    if (!isAdmin) return;
    try {
      // Delete first, so a failure leaves the request pending and it can be retried.
      if (approve && req.request_type !== "dob_view") await must(supabase.from("voters").update({ is_deleted: true }).eq("id", req.voter_id));
      await must(supabase.from("delete_requests").update({ status: approve ? "approved" : "rejected", reviewed_by: profile?.id, reviewed_at: new Date().toISOString() }).eq("id", req.id));
      showToast(approve ? "অনুমোদিত" : "প্রত্যাখ্যাত");
    } catch (err: any) {
      showAlert("রিকোয়েস্ট আপডেট ব্যর্থ: " + err.message, "error");
    } finally {
      await Promise.all([loadAdminData(), loadVoters(true)]);
    }
  }

  const stats = useMemo(() => {
    const total = voters.length, male = voters.filter(v => v.gender === "male").length, female = total - male;
    const given = voters.filter(v => v.slip_given).length, remaining = total - given;
    const areaStats = visibleAreas.map(a => { const list = allVoters.filter(v => v.area_id === a.id); const g = list.filter(v => v.slip_given).length; return { id: a.id, name: a.name, total: list.length, given: g, remaining: list.length - g }; });
    const userGivenMap: Record<string, number> = {};
    allVoters.forEach(v => { if (v.slip_given && v.slip_given_by) userGivenMap[v.slip_given_by] = (userGivenMap[v.slip_given_by] || 0) + 1; });
    return { total, male, female, given, remaining, areaStats, userGivenMap };
  }, [voters, allVoters, visibleAreas]);

  const slipLogVoters = useMemo(() => slipLogUserId ? allVoters.filter(v => v.slip_given && v.slip_given_by === slipLogUserId).sort((a, b) => (b.slip_given_at || "").localeCompare(a.slip_given_at || "")) : [], [allVoters, slipLogUserId]);
  const familyRelations: FamilyRelation<Voter>[] = useMemo(() => familyModalVoter ? computeFamilyForTarget(voterMap[familyModalVoter.id] || familyModalVoter, voters) : [], [familyModalVoter, voters, voterMap]);
  const familyGen1 = useMemo(() => familyRelations.filter(r => r.relation === "বাবা" || r.relation === "মা"), [familyRelations]);
  const familyGen2 = useMemo(() => familyRelations.filter(r => ["নির্বাচিত ভোটার", "সম্ভাব্য আপন ভাই / বোন", "সম্ভাব্য ভাই / বোন", "সম্ভাব্য বোন / ভাই", "স্বামী / স্ত্রী"].includes(r.relation)), [familyRelations]);
  const familyGen3 = useMemo(() => familyRelations.filter(r => r.relation === "সন্তান"), [familyRelations]);

  if (loading || !profile) return <div className="min-h-screen bg-slate-50 flex items-center justify-center"><div className="w-7 h-7 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" /></div>;

  const pendingReqCount = requests.filter(r => r.status === "pending").length;
  const unreadOpinionCount = opinions.filter(o => o.status !== "read").length;
  const totalAdminBadge = pendingReqCount + unreadOpinionCount;
  const activeAreaName = activeAreaId === "all" ? "সব এলাকা" : (areaMap[activeAreaId] || "এলাকা");
  const sampleVoter = allVoters[0] || { id: "sample", serial_no: "৫১৩", name: "মোঃ রাকিবুল হাসান", gender: "male" as const, father_husband_name: "মোঃ গোলাম মোস্তফা", mother_name: "মোছাঃ এলেখা বিবি", occupation: "ছাত্র/ছাত্রী", birth_date: "০৬/০২/১৯৯৯", address_full: "বনভেটি মধ্য পাড়া, খরনা ইউনিয়ন", ward_name: "মধ্য" };

  const menuTabs = [
    { k: "search", label: "ভোটার সার্চ", badge: 0, show: true },
    { k: "stats", label: "পরিসংখ্যান", badge: 0, show: isAdmin || isManager },
    { k: "opinions", label: "অভিযোগ", badge: unreadOpinionCount, show: isAdmin || isManager },
    { k: "requests", label: "রিকোয়েস্ট", badge: pendingReqCount, show: isAdmin },
    { k: "notice", label: "নোটিশ ও ছবি", badge: 0, show: isAdmin },
    { k: "upload", label: "এক্সেল আপলোড", badge: 0, show: isAdmin },
    { k: "print", label: "প্রিন্ট লেআউট", badge: 0, show: isAdmin },
    { k: "settings", label: "সেটিংস", badge: siteSettings.maintenanceMode ? 1 : 0, show: isAdmin },
    { k: "users", label: "ইউজার ও এলাকা", badge: 0, show: isAdmin },
    { k: "log", label: "কার্যকলাপ লগ", badge: 0, show: isAdmin },
  ].filter(t => t.show);

  const renderFamilyCard = (v: Voter, relation: RelationType) => (
    <div key={`${relation}-${v.id}`} onClick={() => openVoterCard(v)} className={`bg-white ${relation === "নির্বাচিত ভোটার" ? "border-2 border-emerald-600" : v.slip_given ? "border-2 border-emerald-500" : "border border-slate-200"} rounded-2xl p-3 shadow-sm space-y-2 cursor-pointer`}>
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        <div className="flex items-center gap-1.5">
          {!isUser && <span className="text-[10px] font-bold bg-slate-900 text-white px-2 py-0.5 rounded-full">#{toBn(v.serial_no)}</span>}
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${relationChipStyle(relation)}`}>{relation}</span>
        </div>
        <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
          {!isUser && <button onClick={() => toggleStar(v)} className={`p-1.5 rounded-lg border ${v.is_starred ? "bg-amber-50 text-amber-500" : "text-slate-400"}`}>★</button>}
          {!isUser && <button onClick={() => printVoterSlip(v, "80mm", printLayout)} className="px-2 py-1 rounded-lg border text-[10px] font-semibold">প্রিন্ট</button>}
          <button onClick={() => copyVoterInfo(v)} className="px-2 py-1 rounded-lg border text-[10px] font-semibold">কপি</button>
        </div>
      </div>
      <p className="font-bold text-sm text-slate-900">{v.name}</p>
      {!isUser && <button onClick={e => { e.stopPropagation(); toggleSlipGiven(v); }} className={`w-full py-1.5 rounded-lg text-[11px] font-semibold border ${v.slip_given ? "bg-emerald-50 border-emerald-400 text-emerald-800" : "bg-white border-slate-200 text-slate-700"}`}>{v.slip_given ? "✓ স্লিপ দেওয়া হয়েছে" : "স্লিপ দেওয়া হয়েছে মার্ক করুন"}</button>}
      <div className="text-[11px] space-y-1 text-slate-600">
        <p><strong className="text-slate-400">পিতা/স্বামী:</strong> {v.father_husband_name || "-"}</p>
        <p><strong className="text-slate-400">মাতা:</strong> {v.mother_name || "-"}</p>
        <p><strong className="text-slate-400">পেশা:</strong> {v.occupation || "-"} • <strong className="text-slate-400">জন্ম:</strong> {formatDob(v.birth_date, canViewVoterDob(v.id))}</p>
        <p><strong className="text-slate-400">ঠিকানা:</strong> {v.address_full || "-"}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-20 overflow-x-hidden select-none" style={{ touchAction: "manipulation" }}>
      <header className="sticky top-0 z-40 bg-emerald-900 text-white shadow">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link href="/" className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 shrink-0"><svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5m6-6-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" /></svg></Link>
            <div className="min-w-0"><p className="text-xs sm:text-sm font-semibold truncate">{profile.name || profile.email}</p><p className="text-[10px] text-emerald-200 uppercase">{role}</p></div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {(isAdmin || isManager) && (
              <button type="button" onClick={() => setTab(isAdmin && pendingReqCount > 0 ? "requests" : "opinions")} className="relative p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer">
                <span className="text-sm leading-none">🔔</span>
                {(isAdmin ? totalAdminBadge : unreadOpinionCount) > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center">{toBn(isAdmin ? totalAdminBadge : unreadOpinionCount)}</span>}
              </button>
            )}
            <button onClick={async () => { await supabase.auth.signOut(); window.location.href = "/"; }} className="text-[11px] sm:text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg cursor-pointer">লগ আউট</button>
          </div>
        </div>
      </header>

      <div className="bg-emerald-950 text-white sticky top-14 z-30 border-b border-emerald-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] text-emerald-300 font-semibold shrink-0">এলাকা:</span>
          {(isAdmin || isUser) && <button onClick={() => setActiveAreaId("all")} className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${activeAreaId === "all" ? "bg-white text-emerald-950" : "bg-emerald-900 text-emerald-100"}`}>সব এলাকা</button>}
          {visibleAreas.map(a => <button key={a.id} onClick={() => setActiveAreaId(a.id)} className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${activeAreaId === a.id ? "bg-white text-emerald-950" : "bg-emerald-900 text-emerald-100"}`}>{a.name}</button>)}
        </div>
      </div>

      <div className="bg-white border-b border-slate-200 sticky top-[6.1rem] z-20">
        <div className="max-w-7xl mx-auto px-2 sm:px-6 flex gap-1 sm:gap-2 overflow-x-auto">
          {menuTabs.map(t => (
            <button key={t.k} onClick={() => setTab(t.k as any)} className={`px-3 sm:px-4 py-2.5 text-xs sm:text-[13px] font-semibold border-b-2 whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${tab === t.k ? "border-emerald-600 text-emerald-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
              <span>{t.label}</span>
              {t.badge > 0 && <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none">{t.k === "settings" ? "ON" : toBn(t.badge)}</span>}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-5">
        {tab === "search" && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div><h1 className="text-base sm:text-lg font-bold text-slate-900">ভোটার অনুসন্ধান — <span className="text-emerald-700">{activeAreaName}</span></h1><p className="text-[11px] text-slate-500">মোট {toBn(voters.length)} জন ভোটার</p></div>
              {isUser && <div className="flex gap-1.5"><span className="text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 rounded-md font-semibold">সার্চ {toBn(Math.max(0, dailySearchLimit - todayCount))}/{toBn(dailySearchLimit)}</span><span className="text-[11px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-1 rounded-md font-semibold">কার্ড {toBn(Math.max(0, dailyCardLimit - cardOpens))}/{toBn(dailyCardLimit)}</span></div>}
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 space-y-3 shadow-sm">
              <form onSubmit={e => { e.preventDefault(); performSearch(); }} className="flex gap-2">
                <div className="flex-1 relative min-w-0">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
                  <input value={query} onChange={e => setQuery(e.target.value)} placeholder="নাম, পিতা/মাতা, ঠিকানা, ক্রমিক..." className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-8 py-2.5 text-sm select-text" />
                  {query && <button type="button" onClick={() => { setQuery(""); setSearched(false); setResults([]); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer">✕</button>}
                </div>
                <button type="submit" className="bg-emerald-600 text-white px-5 py-2.5 rounded-lg font-semibold text-sm cursor-pointer">খুঁজুন</button>
              </form>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <CustomSelect title="কোথায় খুঁজবেন?" value={searchField} onChange={v => setSearchField(v as any)} options={[{ value: "all", label: "সব তথ্য" }, { value: "name", label: "নাম" }, { value: "father", label: "পিতা/স্বামী" }, { value: "mother", label: "মাতা" }, { value: "address", label: "ঠিকানা" }, { value: "serial", label: "ক্রমিক" }]} />
                <CustomSelect title="লিঙ্গ" value={genderFilter} onChange={v => setGenderFilter(v as any)} options={[{ value: "all", label: "সব লিঙ্গ" }, { value: "male", label: "পুরুষ" }, { value: "female", label: "মহিলা" }]} />
                <CustomSelect title="স্লিপ স্ট্যাটাস" value={slipFilter} onChange={v => setSlipFilter(v as any)} options={[{ value: "all", label: "সব ভোটার" }, { value: "given", label: "স্লিপ দেওয়া হয়েছে" }, { value: "pending", label: "স্লিপ বাকি" }]} />
                {!isUser && <CustomSelect title="পাড়া" value={wardFilter} onChange={setWardFilter} options={[{ value: "all", label: "সব পাড়া" }, ...wards.map(w => ({ value: w, label: w }))]} />}
                <button type="button" onClick={() => { setQuery(""); setSlipFilter("all"); setWardFilter("all"); setSearched(false); setResults([]); }} className="bg-slate-100 border border-slate-300 rounded-lg px-2 py-2 text-xs font-semibold cursor-pointer">রিসেট</button>
              </div>
            </div>
            {searched && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {results.map(({ voter: v, score }) => (
                  <div key={v.id} onClick={() => openVoterCard(v)} className={`bg-white ${v.slip_given ? "border-2 border-emerald-500" : v.is_starred ? "border-2 border-amber-500" : "border border-slate-200"} rounded-xl p-3 shadow-sm space-y-2 cursor-pointer`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {!isUser && <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">#{toBn(v.serial_no)}</span>}
                        {score > 0 && <span className="text-[10px] px-1.5 py-0.5 rounded border font-semibold bg-slate-100 text-slate-700">{score}% মিল</span>}
                      </div>
                      <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                        {!isUser && <button onClick={() => toggleStar(v)} className={`p-1.5 rounded-md border ${v.is_starred ? "bg-amber-50 text-amber-500" : "text-slate-400"}`}>★</button>}
                        {!isUser && <button onClick={() => printVoterSlip(v, "80mm", printLayout)} className="p-1.5 rounded-md border text-[10px] font-bold">প্রিন্ট</button>}
                        <button onClick={() => shareVoterInfo(v)} className="p-1.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold">শেয়ার</button>
                        <button onClick={() => saveVoterPicture(v)} className="p-1.5 rounded-md bg-sky-50 text-sky-700 text-[10px] font-bold">ছবি</button>
                        <button onClick={() => copyVoterInfo(v)} className="p-1.5 rounded-md border text-[10px] font-bold">কপি</button>
                        {isAdmin && <button onClick={() => handleDeleteVoter(v)} className="p-1.5 rounded-md bg-rose-50 text-rose-600 text-[10px] font-bold">✕</button>}
                      </div>
                    </div>
                    <p className="font-bold text-sm text-slate-900">{v.name}</p>
                    {!isUser && <button onClick={e => { e.stopPropagation(); toggleSlipGiven(v); }} className={`w-full py-1.5 rounded-lg text-[11px] font-semibold border ${v.slip_given ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-emerald-700 border-emerald-300"}`}>{v.slip_given ? "✓ স্লিপ দেওয়া হয়েছে" : "○ স্লিপ দেওয়া হয়েছে মার্ক করুন"}</button>}
                    <div className="text-[11px] space-y-1 text-slate-600">
                      <p><span className="text-slate-400">পিতা/স্বামী:</span> {v.father_husband_name || "-"}</p>
                      <p><span className="text-slate-400">মাতা:</span> {v.mother_name || "-"}</p>
                      <p><span className="text-slate-400">পেশা:</span> {v.occupation || "-"} • <span className="text-slate-400">জন্ম:</span> {formatDob(v.birth_date, canViewVoterDob(v.id))}</p>
                      <p><span className="text-slate-400">ঠিকানা:</span> {v.address_full || "-"}</p>
                    </div>
                    <div className="bg-emerald-50/60 border border-emerald-100 rounded-lg p-2 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-emerald-800">পরিবার দেখতে ট্যাপ করুন</span>
                      <button onClick={e => { e.stopPropagation(); openFamilyFromVoter(v); }} className="text-[10px] bg-emerald-600 text-white px-2 py-1 rounded font-semibold">ফ্যামিলি ট্রি</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "stats" && (isAdmin || isManager) && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <StatCard label="মোট ভোটার" value={toBn(stats.total)} color="emerald" />
              <StatCard label="পুরুষ / মহিলা" value={`${toBn(stats.male)} / ${toBn(stats.female)}`} color="sky" />
              <StatCard label="স্লিপ দেওয়া হয়েছে" value={`${toBn(stats.given)} (${stats.total ? Math.round((stats.given / stats.total) * 100) : 0}%)`} color="amber" />
              <StatCard label="স্লিপ বাকি" value={toBn(stats.remaining)} color="violet" />
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center gap-5 flex-wrap">
              <Donut given={stats.given} remaining={stats.remaining} />
              <div className="space-y-1.5 text-xs flex-1 min-w-[160px]">
                <div className="flex justify-between"><span>দেওয়া হয়েছে</span><strong className="text-emerald-700">{toBn(stats.given)}</strong></div>
                <div className="flex justify-between"><span>বাকি আছে</span><strong className="text-amber-700">{toBn(stats.remaining)}</strong></div>
                <div className="flex justify-between"><span>মোট</span><strong>{toBn(stats.total)}</strong></div>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
              <h2 className="text-sm font-bold text-slate-900">এলাকা ভিত্তিক ভোটার ও স্লিপ</h2>
              {stats.areaStats.map(a => {
                const pct = a.total ? Math.round((a.given / a.total) * 100) : 0;
                return <div key={a.id}><div className="flex justify-between text-xs mb-1"><span className="font-medium">{a.name}</span><span>{toBn(a.given)}/{toBn(a.total)} ({pct}%)</span></div><div className="h-2.5 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-emerald-600" style={{ width: `${pct}%` }} /></div></div>;
              })}
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 mb-1">কার কতজন স্লিপ দিয়েছে</h2>
              <p className="text-[11px] text-slate-500 mb-3">কার্ডে ট্যাপ করলে কোন সময়ে কাকে স্লিপ দিয়েছে তার লগ দেখাবে।</p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                {Object.entries(stats.userGivenMap).sort((a, b) => b[1] - a[1]).map(([uid, cnt]) => {
                  const u = allUsers.find(x => x.id === uid);
                  return (
                    <button key={uid} type="button" onClick={() => setSlipLogUserId(uid)} className="flex items-center justify-between bg-slate-50 hover:bg-emerald-50 border border-slate-200 rounded-xl px-3.5 py-3 text-left cursor-pointer">
                      <div className="min-w-0"><p className="font-bold text-slate-800 truncate">{u?.name || u?.email || "ইউজার"}</p><p className="text-[10px] text-emerald-700">লগ দেখুন →</p></div>
                      <span className="font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg">{toBn(cnt)} জন</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === "opinions" && (isAdmin || isManager) && (
          <div className="space-y-3">
            <h1 className="text-base font-bold text-slate-900">অভিযোগ ও মতামত ({toBn(opinions.length)})</h1>
            {opinions.length === 0 ? (
              <div className="bg-white border border-amber-200 rounded-xl p-6 text-center space-y-1.5 shadow-sm">
                <p className="text-sm font-bold text-slate-800">বর্তমানে কোনো অভিযোগ বা মতামত নেই</p>
                <p className="text-xs text-slate-500">হোম পেজ থেকে কেউ মতামত বা অভিযোগ পাঠালে এখানে দেখাবে।</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {opinions.map(op => (
                  <div key={op.id} className={`bg-white rounded-xl p-3.5 shadow-sm border ${op.status !== "read" ? "border-amber-400" : "border-slate-200"} flex items-start justify-between gap-2`}>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap"><p className="text-sm font-bold">{op.name}</p>{op.phone && <span className="text-[11px] text-slate-500">📞 {op.phone}</span>}<span className={`text-[10px] px-2 py-0.5 rounded font-bold ${op.status !== "read" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{op.status !== "read" ? "নতুন" : "পঠিত"}</span></div>
                      <p className="text-xs text-slate-700 mt-1.5 whitespace-pre-line select-text">{op.message}</p>
                      <p className="text-[10px] text-slate-400 mt-1.5">{formatDateTimeBn(op.created_at)}</p>
                      <OpinionFollowUp
                        id={op.id} trackingCode={op.tracking_code} progress={op.progress} reply={op.reply} canEdit={isAdmin}
                        onSaved={(progress, reply) => { setOpinions(prev => prev.map(o => (o.id === op.id ? { ...o, progress, reply } : o))); showToast("সেভ হয়েছে"); }}
                        onError={message => showAlert(message, "error")}
                      />
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      {op.status !== "read" && <button type="button" onClick={() => markOpinionRead(op.id)} className="text-[11px] bg-emerald-600 text-white px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer">পঠিত</button>}
                      {isAdmin && <button type="button" onClick={() => deleteOpinion(op.id)} className="text-[11px] bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer">ডিলিট</button>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "requests" && isAdmin && (
          <div className="space-y-3">
            <h1 className="text-base font-bold text-slate-900">রিকোয়েস্ট ({toBn(requests.length)})</h1>
            {requests.length === 0 ? (
              <div className="bg-white border border-amber-200 rounded-xl p-6 text-center space-y-1.5 shadow-sm">
                <p className="text-sm font-bold text-slate-800">বর্তমানে কোনো পেন্ডিং বা পুরোনো রিকোয়েস্ট নেই</p>
                <p className="text-xs text-slate-500">ম্যানেজার বা ইউজাররা ডিলিট অথবা জন্ম তারিখ দেখার অনুমতি চাইলে এখানে দেখাবে।</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {requests.map(req => {
                  const v = voterMap[req.voter_id]; const requester = userMap[req.requested_by];
                  return (
                    <div key={req.id} className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm space-y-2">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${req.request_type === "dob_view" ? "bg-sky-100 text-sky-800" : "bg-rose-100 text-rose-800"}`}>{req.request_type === "dob_view" ? "জন্ম তারিখ অনুমতি" : "ডিলিট রিকোয়েস্ট"}</span>
                          <p className="text-[11px] text-slate-500 mt-1">ভোটার: {v ? `${v.name} (#${toBn(v.serial_no)})` : req.voter_id.slice(0, 8)}</p>
                          {requester && <p className="text-[10px] text-slate-400">ইউজার: {requester.name || requester.email}</p>}
                          <p className="text-sm text-slate-800 mt-1">{req.reason}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] px-2 py-0.5 rounded border bg-slate-50">{req.status}</span>
                          <button type="button" onClick={() => deleteRequestRow(req.id)} className="text-[10px] bg-rose-50 text-rose-600 border border-rose-200 px-2 py-1 rounded font-semibold cursor-pointer">ডিলিট</button>
                        </div>
                      </div>
                      {req.status === "pending" && (
                        <div className="flex gap-2">
                          <button onClick={() => handleRequest(req, true)} className="flex-1 bg-emerald-600 text-white py-2 rounded-lg text-xs font-semibold cursor-pointer">অনুমোদন</button>
                          <button onClick={() => handleRequest(req, false)} className="flex-1 bg-slate-100 text-slate-700 border py-2 rounded-lg text-xs font-semibold cursor-pointer">প্রত্যাখ্যান</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === "notice" && isAdmin && (
          <div className="grid lg:grid-cols-2 gap-4">
            <form onSubmit={saveNotice} className="bg-white border rounded-xl p-4 space-y-3">
              <label className="flex items-center justify-between bg-slate-50 border rounded-xl px-3 py-2.5"><span className="text-xs font-bold">নোটিশ চালু রাখুন</span><input type="checkbox" checked={noticeEnabled} onChange={e => setNoticeEnabled(e.target.checked)} /></label>
              <input value={noticeTitle} onChange={e => setNoticeTitle(e.target.value)} placeholder="নোটিশের শিরোনাম" className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-sm select-text" />
              <textarea rows={4} value={noticeBody} onChange={e => setNoticeBody(e.target.value)} placeholder="বিস্তারিত..." className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-sm select-text" />
              <button type="submit" disabled={savingNotice} className="w-full bg-emerald-600 text-white py-2.5 rounded-xl text-xs font-bold cursor-pointer">{savingNotice ? "সেভ হচ্ছে..." : "নোটিশ সেভ করুন"}</button>
            </form>
            <form onSubmit={saveSiteImages} className="bg-white border rounded-xl p-4 space-y-3">
              <input value={heroImageUrl} onChange={e => setHeroImageUrl(e.target.value)} placeholder="হিরো ছবির লিংক" className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text" />
              <input value={aboutImageUrl} onChange={e => setAboutImageUrl(e.target.value)} placeholder="প্রার্থীর ছবির লিংক" className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text" />
              <div className="grid sm:grid-cols-2 gap-3">{[0, 1, 2, 3].map(idx => <input key={idx} value={galleryUrls[idx] || ""} onChange={e => setGalleryUrls(prev => prev.map((x, i) => (i === idx ? e.target.value : x)))} placeholder={`গ্যালারি ছবি ${toBn(idx + 1)}`} className="bg-slate-50 border rounded-lg px-3 py-2 text-xs select-text" />)}</div>
              <button type="submit" disabled={savingImages} className="w-full bg-slate-900 text-white py-2.5 rounded-xl text-xs font-bold cursor-pointer">{savingImages ? "সেভ হচ্ছে..." : "ছবির লিংক সেভ করুন"}</button>
            </form>
          </div>
        )}

        {tab === "upload" && isAdmin && (
          <div className="space-y-4">
            <h1 className="text-base font-bold text-slate-900">এক্সেল আপলোড</h1>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <CustomSelect title="এলাকা" value={uploadAreaId} onChange={setUploadAreaId} options={areas.map(a => ({ value: a.id, label: a.name }))} />
                <CustomSelect title="লিঙ্গ" value={uploadGender} onChange={v => setUploadGender(v as any)} options={[{ value: "male", label: "পুরুষ" }, { value: "female", label: "মহিলা" }]} />
              </div>
              <label
                onDragOver={e => { e.preventDefault(); if (!uploading) setUploadDragActive(true); }}
                onDragLeave={() => setUploadDragActive(false)}
                onDrop={async e => {
                  e.preventDefault();
                  setUploadDragActive(false);
                  if (uploading) return;
                  const files = Array.from(e.dataTransfer.files || []);
                  if (files.length > 0) await processExcelFiles(files);
                }}
                className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl py-7 px-4 cursor-pointer text-sm transition ${
                  uploadDragActive ? "border-emerald-500 bg-emerald-50 text-emerald-800" : "border-slate-300 bg-slate-50/60 text-slate-700 hover:border-emerald-400"
                } ${uploading ? "opacity-50 pointer-events-none" : ""}`}
              >
                <span className="font-bold">{uploading ? "ফাইলগুলো প্রসেস হচ্ছে..." : "Excel ফাইল Drag & Drop করুন বা ক্লিক করুন (.xlsx, .xls)"}</span>
                <span className="text-[11px] text-slate-500 mt-1">একসাথে একাধিক ফাইল আপলোড করা যাবে</span>
                <input type="file" accept=".xlsx,.xls" multiple disabled={uploading} onChange={handleFileUpload} className="hidden" />
              </label>
              {uploadMsg && <div className="bg-slate-50 border rounded-lg p-2.5 text-xs font-semibold">{uploadMsg}</div>}
              {uploadLogs.length > 0 && (
                <div className="space-y-1.5">
                  {uploadLogs.map((l, i) => (
                    <div key={`${l.name}-${i}`} className={`flex items-center justify-between text-xs px-3 py-2 rounded-lg border ${l.ok ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-700"}`}>
                      <span className="truncate font-medium">{l.name}</span>
                      <span className="shrink-0 font-bold ml-2">{l.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {uploads.map(u => (
                <div key={u.id} className="bg-white border rounded-xl p-3 flex items-center justify-between gap-2">
                  <div><p className="text-xs font-semibold break-all">{u.filename}</p><p className="text-[10px] text-slate-500">{areaMap[u.area_id] || "?"} • {u.gender === "female" ? "মহিলা" : "পুরুষ"} • {toBn(u.row_count)} জন</p></div>
                  <button disabled={deletingUploadId === u.id} onClick={() => deleteUpload(u)} className="text-xs bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-1.5 rounded-lg cursor-pointer">ডিলিট</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "print" && isAdmin && (
          <PrintLayoutSection layout={printLayout} setLayout={setPrintLayout} onSave={savePrintLayout} saving={savingPrintLayout} sampleVoter={sampleVoter} onUploadAsset={uploadPrintAsset} onToast={showToast} onError={msg => showAlert(msg, "error")} />
        )}

        {tab === "settings" && isAdmin && (
          <div className="space-y-5">
            <h1 className="text-base font-bold text-slate-900">সাইট সেটিংস ও মেইনটেন্যান্স</h1>
            <form onSubmit={handleSaveSiteSettings} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
              <label className="flex items-center justify-between bg-amber-50 border border-amber-300 rounded-xl px-3.5 py-3 cursor-pointer">
                <div><p className="text-xs font-extrabold text-amber-950">মেইনটেন্যান্স মোড (ON / OFF)</p><p className="text-[10px] text-amber-800">চালু করলে `/maintenance` পেজ সক্রিয় হবে</p></div>
                <input type="checkbox" checked={siteSettings.maintenanceMode} onChange={e => setSiteSettings(s => ({ ...s, maintenanceMode: e.target.checked }))} className="w-4 h-4 accent-amber-600" />
              </label>
              <input value={siteSettings.maintenanceTitle} onChange={e => setSiteSettings(s => ({ ...s, maintenanceTitle: e.target.value }))} placeholder="মেইনটেন্যান্স শিরোনাম" className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-sm select-text" />
              <textarea rows={3} value={siteSettings.maintenanceMessage} onChange={e => setSiteSettings(s => ({ ...s, maintenanceMessage: e.target.value }))} placeholder="মেইনটেন্যান্স বার্তা" className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-sm select-text" />
              <div className="grid sm:grid-cols-3 gap-2 text-xs">
                <label className="flex items-center gap-2 bg-slate-50 border rounded-lg px-3 py-2"><input type="checkbox" checked={siteSettings.allowUserSearch} onChange={e => setSiteSettings(s => ({ ...s, allowUserSearch: e.target.checked }))} /><span>ইউজার সার্চ</span></label>
                <label className="flex items-center gap-2 bg-slate-50 border rounded-lg px-3 py-2"><input type="checkbox" checked={siteSettings.allowUserCardOpen} onChange={e => setSiteSettings(s => ({ ...s, allowUserCardOpen: e.target.checked }))} /><span>কার্ড ওপেন</span></label>
                <label className="flex items-center gap-2 bg-slate-50 border rounded-lg px-3 py-2"><input type="checkbox" checked={siteSettings.showNoticeBellOnHome} onChange={e => setSiteSettings(s => ({ ...s, showNoticeBellOnHome: e.target.checked }))} /><span>হোম নোটিশ বেল</span></label>
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={savingSettings} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-xs font-bold cursor-pointer">{savingSettings ? "সেভ হচ্ছে..." : "সেটিংস সেভ করুন"}</button>
                <Link href="/maintenance" className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center">মেইনটেন্যান্স পেজ →</Link>
              </div>
            </form>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-sm font-bold text-slate-900">ভোটার ব্যাকআপ</h2><p className="text-xs text-slate-500">সব ভোটারের Excel ফাইল। ফাইলটি ব্যক্তিগত তথ্য, নিরাপদে রাখুন।</p></div>
              <button type="button" onClick={handleBackup} disabled={backingUp} className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">{backingUp ? "তৈরি হচ্ছে..." : "ব্যাকআপ ডাউনলোড"}</button>
            </div>

            {isSuperAdmin && (
              <div className="bg-rose-50/70 border border-rose-300 rounded-2xl p-4 space-y-3">
                <div><h2 className="text-sm font-bold text-rose-900">সব ডাটা মুছুন</h2><p className="text-xs text-rose-700 mt-0.5">ভোটার, আপলোড, রিকোয়েস্ট ও অভিযোগ স্থায়ীভাবে মুছে যাবে। আগে ব্যাকআপ ডাউনলোড করুন, তারপর <strong>DELETE ALL</strong> লিখুন। ব্যাকআপে শুধু ভোটার থাকে।</p></div>
                <div className="flex gap-2">
                  <input value={wipeConfirmText} onChange={e => setWipeConfirmText(e.target.value)} placeholder="DELETE ALL" className="min-w-0 flex-1 bg-white border border-rose-300 rounded-lg px-3 py-2 text-xs font-semibold select-text" />
                  <button type="button" disabled={wipingData || !hasBackup || wipeConfirmText.trim() !== "DELETE ALL"} onClick={handleWipeAllData} className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer">{wipingData ? "মুছছে..." : "মুছুন"}</button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "users" && isAdmin && (
          <div className="space-y-4">
            <h1 className="text-base font-bold text-slate-900">
              ইউজার ও এলাকা
            </h1>
              <form onSubmit={handleAddArea} className="bg-white border rounded-xl p-3 flex gap-2">
                <input value={newAreaName} onChange={e => setNewAreaName(e.target.value)} placeholder="নতুন এলাকার নাম..." className="flex-1 bg-slate-50 border rounded-lg px-3 py-2 text-sm select-text" />
                <button type="submit" disabled={addingArea} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-bold cursor-pointer">+ যোগ করুন</button>
              </form>
            <div className="bg-white border rounded-xl p-3 space-y-1.5">
              <p className="text-[11px] font-bold text-slate-500 mb-1">
                এলাকার তালিকা (Drag & Drop করে সাজান)
              </p>
              {areas.map((a, idx) => (
                <div
                  key={a.id}
                  draggable
                  onDragStart={() => setDraggedAreaId(a.id)}
                  onDragOver={e => e.preventDefault()}
                  onDrop={() => {
                    if (!draggedAreaId || draggedAreaId === a.id) return;
                    const fromIdx = areas.findIndex(x => x.id === draggedAreaId);
                    moveAreaByIndex(fromIdx, idx);
                    setDraggedAreaId(null);
                  }}
                  onDragEnd={() => setDraggedAreaId(null)}
                  className={`flex items-center justify-between bg-slate-50 border rounded-lg px-3 py-2 transition ${draggedAreaId === a.id ? "opacity-60 border-emerald-500 bg-emerald-50" : "border-slate-200"}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-slate-400 cursor-grab active:cursor-grabbing text-sm" title="Drag & Drop">⋮⋮</span>
                    <span className="text-xs font-semibold truncate">{a.name}</span>
                  </div>
                    <div className="flex gap-1 shrink-0">
                      <button type="button" disabled={idx === 0} onClick={() => moveAreaByIndex(idx, idx - 1)} className="text-[10px] bg-white border px-1.5 py-1 rounded disabled:opacity-30 cursor-pointer">▲</button>
                      <button type="button" disabled={idx === areas.length - 1} onClick={() => moveAreaByIndex(idx, idx + 1)} className="text-[10px] bg-white border px-1.5 py-1 rounded disabled:opacity-30 cursor-pointer">▼</button>
                      <button onClick={() => renameArea(a)} className="text-[10px] bg-amber-50 text-amber-700 border px-2 py-1 rounded cursor-pointer">এডিট</button>
                      <button onClick={() => deleteArea(a)} className="text-[10px] bg-rose-50 text-rose-600 border px-2 py-1 rounded cursor-pointer">ডিলিট</button>
                    </div>
                </div>
              ))}
            </div>
              <>
                <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5 shadow-sm">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-xs font-bold text-slate-800">
                      ইউজার তালিকা ({toBn(filteredUsers.length)}/{toBn(allUsers.length)})
                    </p>
                    {userSearch && (
                      <button type="button" onClick={() => setUserSearch("")} className="text-[11px] text-emerald-700 font-semibold cursor-pointer">
                        ক্লিয়ার
                      </button>
                    )}
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2">
                    <div className="sm:col-span-2 relative">
                      <input
                        value={userSearch}
                        onChange={e => setUserSearch(e.target.value)}
                        placeholder="নাম বা ইমেইল দিয়ে ইউজার খুঁজুন..."
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-3 pr-8 py-2 text-xs select-text focus:outline-none focus:border-emerald-600"
                      />
                      {userSearch && (
                        <button type="button" onClick={() => setUserSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs cursor-pointer">
                          ✕
                        </button>
                      )}
                    </div>
                    <CustomSelect
                      title="রোল ফিল্টার"
                      value={userRoleFilter}
                      onChange={v => setUserRoleFilter(v as any)}
                      options={[
                        { value: "all", label: "সব রোল" },
                        { value: "user", label: "ইউজার" },
                        { value: "manager", label: "ম্যানেজার" },
                        { value: "admin", label: "অ্যাডমিন" },
                        { value: "super_admin", label: "সুপার অ্যাডমিন" },
                      ]}
                    />
                  </div>
                </div>

                {filteredUsers.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
                    এই নামে বা ইমেইলে কোনো ইউজার পাওয়া যায়নি।
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredUsers.map(u => {
                      const act = userActivities[u.id];
                      return (
                        <div key={u.id} className="bg-white border rounded-xl p-3 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0"><p className="text-sm font-semibold truncate">{u.name || "নামহীন"}</p><p className="text-[11px] text-slate-500 truncate">{u.email}</p></div>
                            <div className="w-36 shrink-0">
                              {!isSuperAdmin && (u.role === "admin" || u.role === "super_admin") ? (
                                <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">{u.role === "admin" ? "অ্যাডমিন" : "সুপার অ্যাডমিন"}</p>
                              ) : <CustomSelect
                                title="রোল"
                                value={u.role}
                                onChange={nr => updateUserRole(u.id, nr)}
                                options={[
                                  { value: "user", label: "ইউজার" },
                                  { value: "manager", label: "ম্যানেজার" },
                                  ...(isSuperAdmin ? [{ value: "admin", label: "অ্যাডমিন" }, { value: "super_admin", label: "সুপার অ্যাডমিন" }] : []),
                                ]}
                              />}
                            </div>
                          </div>
                          {u.dob_request_pending && <div className="flex gap-2"><button onClick={() => approveDob(u.id)} className="flex-1 bg-emerald-600 text-white py-1.5 rounded-lg text-xs">DOB অনুমোদন</button><button onClick={() => rejectDob(u.id)} className="flex-1 bg-slate-200 py-1.5 rounded-lg text-xs">প্রত্যাখ্যান</button></div>}
                          {u.role === "user" && (
                            <div className="space-y-2 border-t pt-2">
                              <div className="flex justify-between text-[11px]"><span>আজ: {toBn(act?.search_count || 0)} সার্চ • {toBn(act?.card_open_count || 0)} কার্ড</span><button onClick={() => resetUserActivity(u.id, u.name || u.email)} className="text-[10px] bg-rose-50 text-rose-600 border px-2 py-0.5 rounded">রিসেট</button></div>
                              <div className="grid grid-cols-2 gap-2">
                                <input type="number" min={0} defaultValue={u.daily_search_limit ?? 5} onBlur={e => updateUserLimit(u.id, "daily_search_limit", parseInt(e.target.value, 10))} className="bg-slate-50 border rounded-lg px-2 py-1.5 text-xs select-text" />
                                <input type="number" min={0} defaultValue={u.daily_card_limit ?? 20} onBlur={e => updateUserLimit(u.id, "daily_card_limit", parseInt(e.target.value, 10))} className="bg-slate-50 border rounded-lg px-2 py-1.5 text-xs select-text" />
                              </div>
                            </div>
                          )}
                          {u.role === "manager" && (
                            <div className="flex flex-wrap gap-1.5 border-t pt-2">
                              {areas.map(a => { const active = managerAreas.some(m => m.manager_id === u.id && m.area_id === a.id); return <button key={a.id} onClick={() => toggleManagerArea(u.id, a.id)} className={`text-[11px] px-2 py-1 rounded-md border ${active ? "bg-emerald-600 text-white border-emerald-600" : "bg-slate-50"}`}>{a.name}</button>; })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
          </div>
        )}

        {tab === "log" && isAdmin && <ActivityLog userNames={Object.fromEntries(allUsers.map(u => [u.id, u.name || u.email]))} />}
      </main>

      {slipLogUserId && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setSlipLogUserId(null)}>
          <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[85vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-emerald-900 text-white p-4 flex justify-between items-center"><div><h3 className="text-sm font-bold">{userMap[slipLogUserId]?.name || userMap[slipLogUserId]?.email || "ইউজার"} — স্লিপ লগ</h3><p className="text-[11px] text-emerald-200">মোট {toBn(slipLogVoters.length)} জন</p></div><button onClick={() => setSlipLogUserId(null)} className="p-2 bg-white/15 rounded-lg text-xs">✕</button></div>
            <div className="p-4 space-y-2">{slipLogVoters.map(v => <div key={v.id} onClick={() => { setSlipLogUserId(null); openVoterCard(v); }} className="bg-slate-50 hover:bg-emerald-50 border rounded-xl p-3 cursor-pointer"><div className="flex justify-between"><p className="text-xs font-bold">{v.name} <span className="text-emerald-700">(#{toBn(v.serial_no)})</span></p><span className="text-[10px] bg-white border px-2 py-0.5 rounded">{areaMap[v.area_id] || "-"}</span></div><p className="text-[10px] text-slate-500 mt-1">সময়: {formatDateTimeBn(v.slip_given_at)}</p></div>)}</div>
          </div>
        </div>
      )}

      {selectedVoter && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={closeModal}>
          <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-gradient-to-br from-emerald-800 to-emerald-950 text-white p-5 rounded-t-3xl flex justify-between items-start"><div><p className="text-lg font-bold">{selectedVoter.name}</p><p className="text-xs text-emerald-200 mt-1">ক্রমিক {toBn(selectedVoter.serial_no)} • {selectedVoter.gender === "male" ? "পুরুষ" : "মহিলা"}</p></div><button onClick={closeModal} className="p-2 bg-white/15 rounded-lg text-white">✕</button></div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <InfoBox label="পিতা/স্বামী" value={selectedVoter.father_husband_name} /><InfoBox label="মাতা" value={selectedVoter.mother_name} />
                <InfoBox label="পেশা" value={selectedVoter.occupation} /><InfoBox label="জন্ম তারিখ" value={formatDob(selectedVoter.birth_date, canViewVoterDob(selectedVoter.id))} />
                <InfoBox label="পাড়া" value={selectedVoter.ward_name} /><InfoBox label="এলাকা" value={areaMap[selectedVoter.area_id] || "-"} />
                <div className="col-span-2"><InfoBox label="ঠিকানা" value={selectedVoter.address_full} /></div>
              </div>
              {!canViewVoterDob(selectedVoter.id) && !pendingDobVoterIds.includes(selectedVoter.id) && <button onClick={() => requestDobForVoter(selectedVoter)} className="w-full bg-amber-50 border border-amber-300 text-amber-800 py-2.5 rounded-xl text-xs font-semibold">জন্ম তারিখ দেখার অনুমতি চান</button>}
              {!isUser && <button onClick={() => toggleSlipGiven(selectedVoter)} className={`w-full py-2.5 rounded-xl text-xs font-semibold border ${selectedVoter.slip_given ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-emerald-700 border-emerald-300"}`}>{selectedVoter.slip_given ? "✓ স্লিপ দেওয়া হয়েছে" : "স্লিপ দেওয়া হয়েছে মার্ক করুন"}</button>}
              <div className="grid grid-cols-2 gap-2"><button onClick={() => shareVoterInfo(selectedVoter)} className="bg-emerald-600 text-white py-2.5 rounded-xl text-xs font-semibold">শেয়ার করুন</button><button onClick={() => saveVoterPicture(selectedVoter)} className="bg-sky-600 text-white py-2.5 rounded-xl text-xs font-semibold">ছবি সেভ করুন</button></div>
              {!isUser && <div className="flex gap-2">{(["58mm", "80mm", "A4"] as const).map(sz => <button key={sz} onClick={() => printVoterSlip(selectedVoter, sz, printLayout)} className="flex-1 bg-slate-800 text-white py-2.5 rounded-xl text-xs font-semibold">{sz}</button>)}</div>}
              <button onClick={() => openFamilyFromVoter(selectedVoter)} className="w-full bg-emerald-50 border border-emerald-200 text-emerald-800 py-2.5 rounded-xl text-xs font-semibold">পরিবার দেখুন →</button>
              {isManager && <button onClick={() => handleDeleteVoter(selectedVoter)} className="w-full bg-rose-50 border border-rose-200 text-rose-600 py-2.5 rounded-xl text-xs font-semibold">ডিলিট রিকোয়েস্ট পাঠান</button>}
            </div>
          </div>
        </div>
      )}

      {familyModalVoter && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={closeModal}>
          <div className="w-full max-w-2xl bg-slate-100 rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-emerald-900 text-white p-5 flex justify-between items-start z-10"><div><h3 className="text-base font-bold">{familyModalVoter.name} এর পরিবার</h3><p className="text-xs text-emerald-200 mt-1">{familyModalVoter.address_full || areaMap[familyModalVoter.area_id] || "-"}</p></div><button onClick={closeModal} className="p-2 bg-white/15 rounded-lg text-white">✕</button></div>
            <div className="p-3 sm:p-4 space-y-6">
              {!isUser && <button type="button" onClick={() => markFamilySlips(familyRelations.map(r => r.voter))} className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white">পরিবারের সবার স্লিপ মার্ক করুন</button>}
              {familyGen1.length > 0 && <section><p className="text-xs font-bold text-emerald-800 mb-2">প্রজন্ম ১ • পিতা ও মাতা ({toBn(familyGen1.length)})</p><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{familyGen1.map(({ voter: v, relation }) => renderFamilyCard(v, relation))}</div></section>}
              {familyGen2.length > 0 && <section><p className="text-xs font-bold text-emerald-800 mb-2">প্রজন্ম ২ • মূল ভোটার, ভাই/বোন ও স্বামী/স্ত্রী ({toBn(familyGen2.length)})</p><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{familyGen2.map(({ voter: v, relation }) => renderFamilyCard(v, relation))}</div></section>}
              {familyGen3.length > 0 && <section><p className="text-xs font-bold text-emerald-800 mb-2">প্রজন্ম ৩ • সন্তান ({toBn(familyGen3.length)})</p><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{familyGen3.map(({ voter: v, relation }) => renderFamilyCard(v, relation))}</div></section>}
            </div>
          </div>
        </div>
      )}

      {dialog && <DialogModal dialog={dialog} onClose={() => setDialog(null)} />}
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl text-sm font-semibold">{toast}</div>}
    </div>
  );
}

function DialogModal({ dialog, onClose }: { dialog: DialogState; onClose: () => void }) {
  const [value, setValue] = useState(dialog.defaultValue || "");
  const styles: Record<string, { icon: string; grad: string; btn: string }> = {
    info: { icon: "ℹ", grad: "from-sky-500 to-sky-700", btn: "bg-sky-600" }, success: { icon: "✓", grad: "from-emerald-500 to-emerald-700", btn: "bg-emerald-600" },
    warning: { icon: "⚠", grad: "from-amber-500 to-amber-600", btn: "bg-amber-600" }, error: { icon: "✕", grad: "from-rose-500 to-rose-700", btn: "bg-rose-600" }, danger: { icon: "⚠", grad: "from-rose-600 to-rose-800", btn: "bg-rose-600" },
  };
  const v = styles[dialog.variant || "info"];
  return (
    <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className={`bg-gradient-to-br ${v.grad} text-white p-5 flex items-center gap-3`}><div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center text-2xl font-bold">{v.icon}</div><p className="font-bold text-base">{dialog.title || "বার্তা"}</p></div>
        <div className="p-5">
          <p className="text-sm text-slate-700 whitespace-pre-line">{dialog.message}</p>
          {dialog.type === "prompt" && <input autoFocus value={value} onChange={e => setValue(e.target.value)} placeholder={dialog.placeholder || "লিখুন..."} className="w-full mt-4 bg-slate-50 border rounded-xl px-4 py-2.5 text-sm select-text" />}
          <div className="flex gap-2 mt-5">
            {dialog.type !== "alert" && <button onClick={() => { onClose(); dialog.onCancel?.(); }} className="flex-1 py-2.5 rounded-xl bg-slate-100 font-bold text-sm cursor-pointer">বাতিল</button>}
            <button onClick={() => { onClose(); dialog.onOk?.(dialog.type === "prompt" ? value : undefined); }} className={`flex-1 py-2.5 rounded-xl text-white font-bold text-sm cursor-pointer ${v.btn}`}>{dialog.type === "confirm" ? "হ্যাঁ" : "ঠিক আছে"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  const colors: Record<string, string> = { emerald: "from-emerald-500 to-emerald-700", sky: "from-sky-500 to-sky-700", amber: "from-amber-500 to-amber-600", violet: "from-violet-500 to-violet-700" };
  return <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm"><div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${colors[color] || colors.emerald} mb-2`} /><p className="text-[11px] text-slate-500">{label}</p><p className="text-base font-bold text-slate-900 mt-0.5">{value}</p></div>;
}
function InfoBox({ label, value }: { label: string; value?: string | null }) {
  return <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5"><p className="text-[10px] text-slate-500 font-semibold">{label}</p><p className="text-xs font-bold text-slate-800 mt-0.5 break-words">{value || "-"}</p></div>;
}
function Donut({ given, remaining }: { given: number; remaining: number }) {
  const total = given + remaining || 1, pct = given / total, r = 34, c = 2 * Math.PI * r, dash = c * pct;
  return <svg viewBox="0 0 90 90" className="w-24 h-24 shrink-0"><circle cx="45" cy="45" r={r} fill="none" stroke="#E2E8F0" strokeWidth="10" /><circle cx="45" cy="45" r={r} fill="none" stroke="#059669" strokeWidth="10" strokeDasharray={`${dash} ${c - dash}`} strokeLinecap="round" transform="rotate(-90 45 45)" /><text x="45" y="48" textAnchor="middle" className="fill-slate-800" style={{ fontSize: "14px", fontWeight: 700 }}>{Math.round(pct * 100)}%</text></svg>;
}
