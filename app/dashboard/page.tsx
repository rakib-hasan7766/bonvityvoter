"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  parseVoterExcel, fuzzyScore, toBn, computeFamilyForTarget,
  FamilyRelation, RelationType,
} from "@/lib/voter-utils";
import {
  printVoterSlip,
  PrintLayoutConfig,
  SlipFieldKey,
  FontStyleId,
  FONT_STYLE_OPTIONS,
  getFontStyleMeta,
  DEFAULT_PRINT_LAYOUT,
  PRINT_LAYOUT_STORAGE_KEY,
  loadPrintLayoutFromStorage,
} from "@/lib/print-slip";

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
  id: string;
  voter_id: string;
  requested_by: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  request_type?: "delete" | "dob_view" | string;
  created_at?: string;
}

interface OpinionRow {
  id: string;
  name: string;
  phone?: string | null;
  message: string;
  status: "unread" | "read" | string;
  created_at: string;
}

interface DialogState {
  type: "alert" | "confirm" | "prompt";
  variant?: "info" | "success" | "warning" | "error" | "danger";
  title?: string; message: string; defaultValue?: string; placeholder?: string;
  onOk?: (val?: string) => void; onCancel?: () => void;
}

interface SelectOption { value: string; label: string; desc?: string; }

type ModalState =
  | { type: "voter"; voter: Voter }
  | { type: "family"; voter: Voter };

const DEFAULT_HERO_IMAGE =
  "https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=800&q=80";
const DEFAULT_ABOUT_IMAGE =
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80";
const DEFAULT_GALLERY = [
  "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=600&q=80",
  "https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=600&q=80",
  "https://images.unsplash.com/photo-1541544741938-0af808871cc0?w=600&q=80",
  "https://images.unsplash.com/photo-1519861531473-9200262188bf?w=600&q=80",
];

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
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`w-full flex items-center justify-between gap-2 bg-slate-50 border border-slate-300 hover:border-emerald-500 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition-colors text-left ${className}`}
      >
        <span className="truncate">{current?.label || "নির্বাচন করুন"}</span>
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-xs bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-emerald-50 to-white">
              <p className="font-bold text-xs text-emerald-900">{title || "নির্বাচন করুন"}</p>
              <button type="button" onClick={() => setOpen(false)} className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500 text-xs">✕</button>
            </div>
            <div className="p-1.5 max-h-[60vh] overflow-y-auto space-y-0.5">
              {options.map(opt => {
                const active = opt.value === value;
                return (
                  <button key={opt.value} type="button"
                    onClick={() => { onChange(opt.value); setOpen(false); }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-colors ${
                      active ? "bg-emerald-600 text-white" : "hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{opt.label}</p>
                      {opt.desc && <p className={`text-[10px] truncate mt-0.5 ${active ? "text-emerald-100" : "text-slate-400"}`}>{opt.desc}</p>}
                    </div>
                    {active && (
                      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="3">
                        <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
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

function getTodayStr() { return new Date().toISOString().split("T")[0]; }

function formatDateTimeBn(iso?: string | null) {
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
    case "আপন ভাই / বোন": return "bg-emerald-600 text-white";
    case "সম্ভাব্য ভাই / বোন": return "bg-amber-400 text-slate-900";
    case "সম্ভাব্য বোন / ভাই": return "bg-amber-400 text-slate-900";
    case "সন্তান": return "bg-teal-600 text-white";
    case "স্বামী / স্ত্রী": return "bg-indigo-600 text-white";
    default: return "bg-slate-600 text-white";
  }
}

async function generateVoterCardBlob(
  voter: Voter, areaName: string, hideSerial: boolean, dobText: string
): Promise<Blob> {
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
    ["পিতা / স্বামী", voter.father_husband_name || "-"],
    ["মাতা", voter.mother_name || "-"],
    ["পেশা", voter.occupation || "-"],
    ["জন্ম তারিখ", dobText || "-"],
    ["পাড়া", voter.ward_name || "-"],
    ["ঠিকানা", voter.address_full || "-"],
  ];
  let y = cardY + 255; ctx.textAlign = "left";
  for (const [label, val] of rows) {
    ctx.fillStyle = "rgba(255,255,255,0.06)"; roundRect(ctx, cardX + 28, y - 24, cardW - 56, 58, 14); ctx.fill();
    ctx.fillStyle = "#94a3b8"; ctx.font = "600 15px 'Hind Siliguri', sans-serif"; ctx.fillText(label, cardX + 46, y - 3);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 19px 'Hind Siliguri', sans-serif";
    const lines = wrapText(ctx, val, cardW - 100);
    ctx.fillText(lines[0] || "-", cardX + 46, y + 20);
    y += 68;
  }
  ctx.textAlign = "center"; ctx.fillStyle = "#fbbf24"; ctx.font = "bold 21px 'Hind Siliguri', sans-serif";
  ctx.fillText("প্রার্থী: মোঃ আব্দুল করিম • বনভেটি, খরনা ইউনিয়ন", W / 2, H - 44);
  return new Promise(resolve => { canvas.toBlob(blob => { if (blob) resolve(blob); }, "image/png", 0.95); });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = String(text).split(" "); const lines: string[] = []; let current = "";
  for (const w of words) {
    const test = current ? current + " " + w : w;
    if (ctx.measureText(test).width > maxWidth && current) { lines.push(current); current = w; }
    else current = test;
  }
  if (current) lines.push(current);
  return lines;
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<any>(null);
  const [areas, setAreas] = useState<any[]>([]);
  const [allVoters, setAllVoters] = useState<Voter[]>([]);
  const [loading, setLoading] = useState(true);
  const profileRef = useRef<any>(null);
  const myAreaIdsRef = useRef<string[]>([]);

  const [activeAreaId, setActiveAreaId] = useState<string>("all");
  const [tab, setTab] = useState<"search" | "stats" | "upload" | "users" | "requests" | "opinions" | "notice" | "print">("search");

  const [query, setQuery] = useState("");
  const [searchField, setSearchField] = useState<"all" | "name" | "father" | "mother" | "address" | "serial">("all");
  const [genderFilter, setGenderFilter] = useState<"all" | "male" | "female">("all");
  const [slipFilter, setSlipFilter] = useState<"all" | "given">("all");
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
  const [uploadMsg, setUploadMsg] = useState("");
  const [uploads, setUploads] = useState<UploadRow[]>([]);
  const [deletingUploadId, setDeletingUploadId] = useState<string | null>(null);

  const [allUsers, setAllUsers] = useState<any[]>([]);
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

  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const role = profile?.role || "user";
  const isAdmin = role === "admin";
  const isManager = role === "manager";
  const isUser = role === "user";
  const hasGlobalDob = isAdmin || isManager || profile?.can_view_dob === true;

  const canViewVoterDob = useCallback(
    (voterId: string) => hasGlobalDob || approvedDobVoterIds.includes(voterId),
    [hasGlobalDob, approvedDobVoterIds]
  );

  const dailySearchLimit = profile?.daily_search_limit ?? 5;
  const dailyCardLimit = profile?.daily_card_limit ?? 20;

  function showAlert(message: string, variant: DialogState["variant"] = "info", title?: string) {
    setDialog({ type: "alert", message, variant, title });
  }
  function showConfirm(message: string, onOk: () => void, variant: DialogState["variant"] = "warning", title?: string) {
    setDialog({ type: "confirm", message, variant, onOk, title });
  }
  function showPrompt(message: string, onOk: (val: string) => void, placeholder?: string, title?: string) {
    setDialog({ type: "prompt", message, onOk: (val) => onOk(val || ""), placeholder, title });
  }
  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(null), 2500); }

  const areaMap = useMemo(() => { const m: Record<string, string> = {}; areas.forEach(a => (m[a.id] = a.name)); return m; }, [areas]);
  const voterMap = useMemo(() => { const m: Record<string, Voter> = {}; allVoters.forEach(v => (m[v.id] = v)); return m; }, [allVoters]);
  const userMap = useMemo(() => { const m: Record<string, any> = {}; allUsers.forEach(u => (m[u.id] = u)); return m; }, [allUsers]);
  const visibleAreas = useMemo(() => { if (isManager) return areas.filter(a => myAreaIds.includes(a.id)); return areas; }, [areas, isManager, myAreaIds]);
  const voters = useMemo(() => { if (activeAreaId === "all") return allVoters; return allVoters.filter(v => v.area_id === activeAreaId); }, [allVoters, activeAreaId]);

  useEffect(() => {
    if (!isManager) return;
    if (visibleAreas.length === 0) return;
    if (activeAreaId === "all" || !visibleAreas.some(a => a.id === activeAreaId)) setActiveAreaId(visibleAreas[0].id);
  }, [isManager, visibleAreas, activeAreaId]);

  const loadUserDobRequests = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from("delete_requests")
      .select("voter_id,status,request_type")
      .eq("requested_by", userId)
      .eq("request_type", "dob_view");
    if (error || !data) return;
    const pending: string[] = [];
    const approved: string[] = [];
    data.forEach((row: any) => {
      if (!row.voter_id) return;
      if (row.status === "approved") approved.push(row.voter_id);
      else if (row.status === "pending") pending.push(row.voter_id);
    });
    setPendingDobVoterIds(Array.from(new Set(pending)));
    setApprovedDobVoterIds(Array.from(new Set(approved)));
  }, []);

  const loadSiteSettings = useCallback(async () => {
    const { data } = await supabase
      .from("site_content")
      .select("key,value")
      .in("key", [
        "notice_data", "hero_image", "about_image",
        "gallery_1", "gallery_2", "gallery_3", "gallery_4",
        "print_layout_config",
      ]);
    if (!data) return;
    const nextGallery = [...DEFAULT_GALLERY];
    data.forEach((row: any) => {
      if (row.key === "notice_data" && row.value) {
        try {
          const parsed = JSON.parse(row.value);
          setNoticeEnabled(Boolean(parsed.enabled));
          setNoticeTitle(parsed.title || "");
          setNoticeBody(parsed.body || "");
        } catch {}
      } else if (row.key === "hero_image" && row.value) setHeroImageUrl(row.value);
      else if (row.key === "about_image" && row.value) setAboutImageUrl(row.value);
      else if (row.key?.startsWith("gallery_") && row.value) {
        const idx = parseInt(row.key.replace("gallery_", ""), 10) - 1;
        if (idx >= 0 && idx < 4) nextGallery[idx] = row.value;
      } else if (row.key === "print_layout_config" && row.value) {
        try {
          const parsed = JSON.parse(row.value);
          const merged: PrintLayoutConfig = {
            ...DEFAULT_PRINT_LAYOUT,
            ...parsed,
            visibleFields: { ...DEFAULT_PRINT_LAYOUT.visibleFields, ...(parsed?.visibleFields || {}) },
            fieldLabels: { ...DEFAULT_PRINT_LAYOUT.fieldLabels, ...(parsed?.fieldLabels || {}) },
            fieldOrder: Array.isArray(parsed?.fieldOrder) && parsed.fieldOrder.length ? parsed.fieldOrder : DEFAULT_PRINT_LAYOUT.fieldOrder,
          };
          setPrintLayout(merged);
          try { window.localStorage.setItem(PRINT_LAYOUT_STORAGE_KEY, JSON.stringify(merged)); } catch {}
        } catch {}
      }
    });
    setGalleryUrls(nextGallery);
  }, []);

  const loadVoters = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const onlyAreas = profileRef.current?.role === "manager" ? myAreaIdsRef.current : null;
    if (onlyAreas && onlyAreas.length === 0) { setAllVoters([]); if (!silent) setLoading(false); return; }
    const PAGE = 1000; let from = 0; let all: Voter[] = [];
    while (true) {
      let q = supabase.from("voters")
        .select("id,serial_no,name,gender,father_husband_name,mother_name,occupation,birth_date,age,address_full,area_id,ward_name,family_id,slip_given,slip_given_at,slip_given_by,is_starred,upload_id")
        .eq("is_deleted", false).order("serial_no", { ascending: true });
      if (onlyAreas) q = q.in("area_id", onlyAreas);
      const { data, error } = await q.range(from, from + PAGE - 1);
      if (error || !data || data.length === 0) break;
      all = [...all, ...(data as Voter[])];
      if (data.length < PAGE) break;
      from += PAGE;
    }
    if (all.length > 0) {
      setAllVoters(all);
      try {
        const serialized = JSON.stringify(all);
        if (serialized.length < 4_000_000) localStorage.setItem("bonbheti_voters_cache", serialized);
        else { try { localStorage.removeItem("bonbheti_voters_cache"); } catch {} }
      } catch { try { localStorage.removeItem("bonbheti_voters_cache"); } catch {} }
    } else {
      try {
        const c = localStorage.getItem("bonbheti_voters_cache");
        if (c) { const parsed = JSON.parse(c); if (Array.isArray(parsed)) setAllVoters(parsed); }
      } catch {}
    }
    if (!silent) setLoading(false);
  }, []);

  const loadUserActivity = useCallback(async (userId: string) => {
    const today = getTodayStr();
    const { data } = await supabase.from("user_daily_activity").select("search_count,card_open_count").eq("user_id", userId).eq("activity_date", today).single();
    const s = data?.search_count || 0; const c = data?.card_open_count || 0;
    todayCountRef.current = s; cardOpensRef.current = c; setTodayCount(s); setCardOpens(c);
  }, []);

  const loadUploads = useCallback(async () => {
    const { data } = await supabase.from("uploads").select("*").order("uploaded_at", { ascending: false });
    setUploads((data as UploadRow[]) || []);
  }, []);

  const loadAdminData = useCallback(async () => {
    const today = getTodayStr();
    const roleNow = profileRef.current?.role;
    const [{ data: u }, { data: ma }, { data: rq }, { data: ar }, { data: act }, { data: op }] = await Promise.all([
      supabase.from("users").select("id,name,email,role,can_view_dob,dob_request_pending,daily_search_limit,daily_card_limit,created_at").order("created_at", { ascending: false }),
      supabase.from("manager_areas").select("*"),
      roleNow === "admin" ? supabase.from("delete_requests").select("*").order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
      supabase.from("areas").select("*").order("name"),
      roleNow === "admin" ? supabase.from("user_daily_activity").select("*").eq("activity_date", today) : Promise.resolve({ data: [] }),
      supabase.from("opinions").select("*").order("created_at", { ascending: false }),
    ]);
    setAllUsers(u || []);
    setManagerAreas(ma || []);
    setRequests((rq as DeleteRequestRow[]) || []);
    setAreas(ar || []);
    setOpinions((op as OpinionRow[]) || []);
    const actMap: Record<string, { search_count: number; card_open_count: number }> = {};
    (act || []).forEach((a: any) => { actMap[a.user_id] = { search_count: a.search_count, card_open_count: a.card_open_count }; });
    setUserActivities(actMap);
  }, []);

  const loadProfile = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;
    const { data: p } = await supabase.from("users").select("*").eq("id", session.user.id).single();
    if (p) { profileRef.current = p; setProfile(p); }
  }, []);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { setLoading(false); return; }
      const { data: p } = await supabase.from("users").select("*").eq("id", session.user.id).single();
      profileRef.current = p; setProfile(p);
      const { data: areaList } = await supabase.from("areas").select("*").order("name");
      setAreas(areaList || []); if (areaList?.[0]) setUploadAreaId(areaList[0].id);
      if (p?.role === "manager") {
        const { data: ma } = await supabase.from("manager_areas").select("area_id").eq("manager_id", session.user.id);
        const ids = (ma || []).map((x: any) => x.area_id);
        myAreaIdsRef.current = ids; setMyAreaIds(ids);
        if (ids[0]) setActiveAreaId(ids[0]);
      }
      await Promise.all([
        loadVoters(),
        loadUserActivity(session.user.id),
        loadUploads(),
        loadUserDobRequests(session.user.id),
        loadSiteSettings(),
      ]);
      if (p?.role === "admin" || p?.role === "manager") await loadAdminData();
    })();
  }, [loadVoters, loadUserActivity, loadUploads, loadUserDobRequests, loadAdminData, loadSiteSettings]);

  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.visibilityState === "visible") {
        if (isAdmin || isManager) await Promise.all([loadUploads(), loadAdminData(), loadVoters(true)]);
        if (profileRef.current?.id) await loadUserDobRequests(profileRef.current.id);
        await loadProfile();
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [isAdmin, isManager, loadVoters, loadUploads, loadAdminData, loadUserDobRequests, loadProfile]);

  async function saveNotice(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setSavingNotice(true);
    try {
      const payload = JSON.stringify({
        enabled: noticeEnabled, title: noticeTitle.trim(), body: noticeBody.trim(), updated_at: new Date().toISOString(),
      });
      const { error } = await supabase.from("site_content").upsert({ key: "notice_data", value: payload }, { onConflict: "key" });
      if (error) throw error;
      showToast(noticeEnabled ? "নোটিশ প্রকাশিত হয়েছে ✓" : "নোটিশ বন্ধ করা হয়েছে");
    } catch (err: any) { showAlert("নোটিশ সেভ ব্যর্থ: " + (err?.message || "অজানা সমস্যা"), "error"); }
    finally { setSavingNotice(false); }
  }

  async function saveSiteImages(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setSavingImages(true);
    try {
      const hero = heroImageUrl.trim() || DEFAULT_HERO_IMAGE;
      const about = aboutImageUrl.trim() || DEFAULT_ABOUT_IMAGE;
      const g = [0, 1, 2, 3].map(i => galleryUrls[i]?.trim() || DEFAULT_GALLERY[i]);
      const { error } = await supabase.from("site_content").upsert([
        { key: "hero_image", value: hero }, { key: "about_image", value: about },
        { key: "gallery_1", value: g[0] }, { key: "gallery_2", value: g[1] },
        { key: "gallery_3", value: g[2] }, { key: "gallery_4", value: g[3] },
      ], { onConflict: "key" });
      if (error) throw error;
      setHeroImageUrl(hero); setAboutImageUrl(about); setGalleryUrls(g);
      showToast("সব ছবির লিংক আপডেট হয়েছে ✓");
    } catch (err: any) { showAlert("ছবি সেভ ব্যর্থ: " + (err?.message || "অজানা সমস্যা"), "error"); }
    finally { setSavingImages(false); }
  }

  async function savePrintLayout() {
    if (!isAdmin) return;
    setSavingPrintLayout(true);
    try {
      const serialized = JSON.stringify(printLayout);
      try { window.localStorage.setItem(PRINT_LAYOUT_STORAGE_KEY, serialized); } catch {}
      const { error } = await supabase.from("site_content").upsert({ key: "print_layout_config", value: serialized }, { onConflict: "key" });
      if (error) throw error;
      showToast("প্রিন্ট লেআউট সেভ হয়েছে ✓");
    } catch (err: any) { showAlert("প্রিন্ট লেআউট সেভ ব্যর্থ: " + (err?.message || "অজানা সমস্যা"), "error"); }
    finally { setSavingPrintLayout(false); }
  }

  async function uploadPrintAsset(file: File, kind: "logo" | "watermark"): Promise<string> {
    const ext = (file.name.split(".").pop() || "png").toLowerCase();
    const path = `print/${kind}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("site-assets").upload(path, file, { upsert: true });
    if (error) throw error;
    const { data } = supabase.storage.from("site-assets").getPublicUrl(path);
    return data.publicUrl;
  }

  async function markOpinionRead(id: string) {
    if (!isAdmin) return;
    const { error } = await supabase.from("opinions").update({ status: "read" }).eq("id", id);
    if (!error) {
      setOpinions(prev => prev.map(o => (o.id === id ? { ...o, status: "read" } : o)));
      showToast("পঠিত মার্ক করা হয়েছে");
    }
  }

  async function recordActivity(field: "search_count" | "card_open_count") {
    if (!profile?.id) return;
    const today = getTodayStr();
    const currentVal = field === "search_count" ? todayCountRef.current : cardOpensRef.current;
    const { error } = await supabase.from("user_daily_activity").upsert(
      { user_id: profile.id, activity_date: today, [field]: currentVal }, { onConflict: "user_id,activity_date" }
    );
    if (error) console.error("recordActivity failed:", error.message);
  }

  const performSearch = useCallback(async (explicitQ?: string, explicitSlip?: "all" | "given") => {
    const q = (explicitQ ?? query).trim();
    const slipMode = explicitSlip ?? slipFilter;
    if (q.length < 1 && slipMode !== "given") { setSearched(false); setResults([]); return; }
    if (isUser && todayCountRef.current >= dailySearchLimit && q.length >= 1) {
      showAlert(`আজকের ${dailySearchLimit}টি সার্চের লিমিট শেষ! রাত ১২টায় রিসেট হবে।`, "warning", "সার্চ লিমিট শেষ");
      return;
    }
    let pool = voters;
    if (genderFilter !== "all") pool = pool.filter(v => v.gender === genderFilter);
    if (slipMode === "given") pool = pool.filter(v => v.slip_given);

    let finalList: { voter: Voter; score: number }[] = [];
    if (q.length < 1 && slipMode === "given") {
      finalList = pool.slice(0, isUser ? 20 : 300).map(voter => ({ voter, score: 100 }));
    } else {
      const scored = pool.map(v => {
        let score = 0;
        if (searchField === "all") {
          const sName = fuzzyScore(q, v.name), sFather = fuzzyScore(q, v.father_husband_name),
            sMother = fuzzyScore(q, v.mother_name), sSerial = fuzzyScore(q, v.serial_no),
            sAddr = q.length >= 3 ? fuzzyScore(q, v.address_full) : 0,
            sWard = q.length >= 3 ? fuzzyScore(q, v.ward_name) : 0;
          score = Math.max(sName, sFather >= 75 ? sFather - 4 : sFather, sMother >= 75 ? sMother - 5 : sMother,
            sSerial, sAddr >= 80 ? sAddr - 6 : sAddr, sWard >= 80 ? sWard - 10 : sWard);
        } else {
          const map: Record<string, string | null | undefined> = {
            name: v.name, father: v.father_husband_name, mother: v.mother_name,
            address: v.address_full, serial: v.serial_no,
          };
          score = fuzzyScore(q, map[searchField]);
        }
        return { voter: v, score };
      }).filter(x => x.score >= 55).sort((a, b) => b.score - a.score);
      finalList = scored.slice(0, isUser ? 20 : 100);
    }

    setResults(finalList); setSearched(true);
    if (isUser && profile?.id && q.length >= 1) {
      todayCountRef.current += 1; setTodayCount(todayCountRef.current);
      await recordActivity("search_count");
    }
  }, [query, searchField, genderFilter, slipFilter, voters, isUser, dailySearchLimit, profile]);

  useEffect(() => {
    if (isUser) return;
    if (slipFilter === "given" && query.trim().length === 0) {
      performSearch("", "given");
      return;
    }
    const q = query.trim();
    if (q.length < 2) { setSearched(false); setResults([]); return; }
    const timer = setTimeout(() => { performSearch(q); }, 600);
    return () => clearTimeout(timer);
  }, [isUser, query, searchField, genderFilter, slipFilter, activeAreaId, voters.length]);

  function pushModal(m: ModalState) { setModalStack(prev => [...prev, m]); }
  function closeModal() { setModalStack(prev => prev.slice(0, -1)); }

  function openVoterCard(v: Voter) {
    if (isUser) {
      if (cardOpensRef.current >= dailyCardLimit) {
        showAlert(`আজকের ${dailyCardLimit}টি কার্ড দেখার লিমিট শেষ! রাত ১২টায় রিসেট হবে।`, "warning", "কার্ড লিমিট শেষ");
        return;
      }
      cardOpensRef.current += 1; setCardOpens(cardOpensRef.current);
      recordActivity("card_open_count");
    }
    pushModal({ type: "voter", voter: v });
  }

  function openFamilyFromVoter(v: Voter) { pushModal({ type: "family", voter: v }); }

  async function requestDobForVoter(v: Voter) {
    if (!profile?.id || hasGlobalDob) return;
    if (approvedDobVoterIds.includes(v.id)) return;
    if (pendingDobVoterIds.includes(v.id)) { showToast("এই ভোটারের জন্ম তারিখের রিকোয়েস্ট ইতিমধ্যে অপেক্ষমাণ"); return; }
    const { error } = await supabase.from("delete_requests").insert({
      voter_id: v.id, requested_by: profile.id, request_type: "dob_view",
      reason: `জন্ম তারিখ দেখার অনুমতি: ${v.name} (ক্রমিক ${toBn(v.serial_no)})`,
    });
    if (error) { showAlert("অনুমতির রিকোয়েস্ট পাঠানো যায়নি: " + error.message, "error"); return; }
    setPendingDobVoterIds(prev => (prev.includes(v.id) ? prev : [...prev, v.id]));
    showAlert("জন্ম তারিখ দেখার রিকোয়েস্ট অ্যাডমিনের নতুন রিকোয়েস্ট ট্যাবে পাঠানো হয়েছে।", "success", "রিকোয়েস্ট পাঠানো হয়েছে");
  }

  async function approveDob(userId: string) {
    if (!isAdmin) return;
    const { error } = await supabase.from("users").update({ can_view_dob: true, dob_request_pending: false }).eq("id", userId);
    if (error) { showAlert("অনুমোদন ব্যর্থ: " + error.message, "error"); return; }
    await loadAdminData(); showToast("জন্ম তারিখ দেখার অনুমতি দেওয়া হয়েছে");
  }
  async function rejectDob(userId: string) {
    if (!isAdmin) return;
    const { error } = await supabase.from("users").update({ dob_request_pending: false }).eq("id", userId);
    if (error) { showAlert("প্রত্যাখ্যান ব্যর্থ: " + error.message, "error"); return; }
    await loadAdminData(); showToast("অনুরোধ প্রত্যাখ্যান করা হয়েছে");
  }

  async function toggleSlipGiven(v: Voter) {
    if (isUser) { showAlert("আপনার রোলে এই কাজ করা যাবে না", "warning", "অনুমতি নেই"); return; }
    const newVal = !v.slip_given; const now = new Date().toISOString();
    const updater = (x: Voter): Voter =>
      x.id === v.id ? { ...x, slip_given: newVal, slip_given_at: newVal ? now : null, slip_given_by: newVal ? profile?.id : null } : x;
    setAllVoters(prev => prev.map(updater));
    setResults(prev => prev.map(r => (r.voter.id === v.id ? { ...r, voter: updater(r.voter) } : r)));
    setModalStack(prev => prev.map(m => (m.voter.id === v.id ? { ...m, voter: updater(m.voter) } : m)));
    const { error } = await supabase.from("voters").update({ slip_given: newVal, slip_given_at: newVal ? now : null, slip_given_by: newVal ? profile?.id : null }).eq("id", v.id);
    if (error) { showAlert("আপডেট ব্যর্থ: " + error.message, "error"); loadVoters(true); }
    else showToast(newVal ? "✓ স্লিপ দেওয়া হয়েছে" : "স্লিপ মার্ক সরানো হয়েছে");
  }

  async function toggleStar(v: Voter) {
    if (isUser) { showAlert("আপনার রোলে স্টার দেওয়া যাবে না", "warning", "অনুমতি নেই"); return; }
    const newVal = !v.is_starred;
    const updater = (x: Voter): Voter => (x.id === v.id ? { ...x, is_starred: newVal } : x);
    setAllVoters(prev => prev.map(updater));
    setResults(prev => prev.map(r => (r.voter.id === v.id ? { ...r, voter: updater(r.voter) } : r)));
    setModalStack(prev => prev.map(m => (m.voter.id === v.id ? { ...m, voter: updater(m.voter) } : m)));
    const { error } = await supabase.from("voters").update({ is_starred: newVal }).eq("id", v.id);
    if (error) { showAlert("স্টার আপডেট ব্যর্থ: " + error.message, "error"); loadVoters(true); }
  }

  function handleDeleteVoter(v: Voter) {
    if (isAdmin) {
      showConfirm("এই ভোটার ডিলিট করবেন?", async () => {
        const { error } = await supabase.from("voters").update({ is_deleted: true }).eq("id", v.id);
        if (error) { showAlert("ডিলিট ব্যর্থ: " + error.message, "error"); return; }
        closeModal(); loadVoters(true); showToast("ভোটার ডিলিট হয়েছে");
      }, "danger", "ডিলিট নিশ্চিত করুন");
    } else if (isManager) {
      showPrompt("ডিলিট করার কারণ লিখুন:", async (reason) => {
        if (!reason.trim()) return;
        const { error } = await supabase.from("delete_requests").insert({ voter_id: v.id, requested_by: profile?.id, request_type: "delete", reason: reason.trim() });
        if (error) { showAlert("রিকোয়েস্ট পাঠানো যায়নি: " + error.message, "error"); return; }
        showAlert("ডিলিট রিকোয়েস্ট অ্যাডমিনের কাছে পাঠানো হয়েছে।", "success", "সফল");
      }, "যেমন: একই ভোটার দুইবার আছে", "ডিলিট রিকোয়েস্ট");
    } else showAlert("আপনার এই কাজের অনুমতি নেই", "warning", "অনুমতি নেই");
  }

  async function copyVoterInfo(v: Voter) {
    const dobStr = formatDob(v.birth_date, canViewVoterDob(v.id));
    const text = `নাম: ${v.name}\nপিতা/স্বামী: ${v.father_husband_name}\nমাতা: ${v.mother_name}\nপেশা: ${v.occupation}\nজন্ম: ${dobStr}\nঠিকানা: ${v.address_full}`;
    try { await navigator.clipboard.writeText(text); showToast("কপি হয়েছে ✓"); }
    catch { showPrompt("কপি করুন:", () => {}, text); }
  }

  async function saveVoterPicture(v: Voter) {
    try {
      showToast("ছবি তৈরি হচ্ছে...");
      const areaName = areaMap[v.area_id] || "বনভেটি";
      const canSee = canViewVoterDob(v.id);
      const dobStr = formatDob(v.birth_date, canSee);
      const blob = await generateVoterCardBlob(v, areaName, !canSee, dobStr);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `${(v.name || "voter").replace(/\s+/g, "_")}.png`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast("ছবি সেভ হয়েছে ✓");
    } catch { showAlert("ছবি সেভ করা যায়নি", "error"); }
  }

  async function shareVoterInfo(v: Voter) {
    const areaName = areaMap[v.area_id] || "বনভেটি";
    const canSee = canViewVoterDob(v.id);
    const dobStr = formatDob(v.birth_date, canSee);
    const text = `নাম: ${v.name}\nপিতা/স্বামী: ${v.father_husband_name}\nমাতা: ${v.mother_name}\nপেশা: ${v.occupation}\nজন্ম: ${dobStr}\nপাড়া: ${v.ward_name}\nঠিকানা: ${v.address_full}\nএলাকা: ${areaName}\n— প্রার্থী: মোঃ আব্দুল করিম (বনভেটি, খরনা ইউনিয়ন)`;
    try {
      if (typeof navigator !== "undefined" && (navigator as any).share) {
        try {
          const blob = await generateVoterCardBlob(v, areaName, !canSee, dobStr);
          const file = new File([blob], "voter-card.png", { type: "image/png" });
          if ((navigator as any).canShare && (navigator as any).canShare({ files: [file] })) {
            await (navigator as any).share({ title: v.name, text, files: [file] });
            return;
          }
        } catch {}
        await (navigator as any).share({ title: v.name, text });
      } else { await navigator.clipboard.writeText(text); showToast("তথ্য কপি হয়েছে ✓"); }
    } catch {
      try { await navigator.clipboard.writeText(text); showToast("তথ্য কপি হয়েছে ✓"); }
      catch { showAlert("শেয়ার করা যায়নি", "error"); }
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file || !uploadAreaId) return;
    setUploading(true); setUploadMsg("ফাইল পড়া হচ্ছে...");
    try {
      const { data: upData, error: upErr } = await supabase
        .from("uploads")
        .insert({ filename: file.name, area_id: uploadAreaId, gender: uploadGender, row_count: 0, uploaded_by: profile?.id })
        .select("id").single();
      if (upErr) throw upErr;
      const uploadId = upData.id;
      const parsed = await parseVoterExcel(file, uploadAreaId, uploadGender, uploadId);
      if (!parsed.length) { await supabase.from("uploads").delete().eq("id", uploadId); setUploadMsg("কোনো সক্রিয় ভোটার পাওয়া যায়নি।"); return; }
      const totalChunks = Math.ceil(parsed.length / 100);
      setUploadMsg(`${parsed.length} জন পাওয়া গেছে — ${totalChunks} ধাপে সেভ হচ্ছে...`);
      for (let i = 0; i < parsed.length; i += 100) {
        const chunkNum = Math.floor(i / 100) + 1;
        const chunk = parsed.slice(i, i + 100);
        const { error: chunkErr } = await supabase.from("voters").upsert(chunk, { onConflict: "area_id,gender,voter_no", ignoreDuplicates: true });
        if (chunkErr) {
          setUploadMsg(`ধাপ ${chunkNum}/${totalChunks} ব্যর্থ — রোলব্যাক হচ্ছে...`);
          await supabase.from("voters").delete().eq("upload_id", uploadId);
          await supabase.from("uploads").delete().eq("id", uploadId);
          throw new Error(`ধাপ ${chunkNum}-এ সমস্যা: ${chunkErr.message}`);
        }
        setUploadMsg(`${chunkNum}/${totalChunks} ধাপ সম্পন্ন (${Math.min(i + 100, parsed.length)}/${parsed.length})`);
      }
      const { count } = await supabase.from("voters").select("*", { count: "exact", head: true }).eq("upload_id", uploadId);
      await supabase.from("uploads").update({ row_count: count || 0 }).eq("id", uploadId);
      setUploadMsg(`✅ সফল — ${count || 0} জন ভোটার আপলোড হয়েছে।`);
      await Promise.all([loadVoters(true), loadUploads()]);
    } catch (err: any) { setUploadMsg("❌ আপলোড ব্যর্থ: " + (err?.message || "অজানা সমস্যা")); }
    finally { setUploading(false); e.target.value = ""; }
  }

  function deleteUpload(u: UploadRow) {
    if (!isAdmin) { showAlert("শুধু অ্যাডমিন আপলোড ডিলিট করতে পারবে", "warning", "অনুমতি নেই"); return; }
    showConfirm(`"${u.filename}" এর সব ভোটারসহ ডিলিট করবেন?`, async () => {
      setDeletingUploadId(u.id);
      try {
        await supabase.from("voters").delete().eq("upload_id", u.id);
        await supabase.from("uploads").delete().eq("id", u.id);
        await Promise.all([loadVoters(true), loadUploads()]);
        showToast("আপলোড ডিলিট হয়েছে");
      } catch (err: any) { showAlert("ডিলিট ব্যর্থ: " + err.message, "error"); }
      finally { setDeletingUploadId(null); }
    }, "danger", "নিশ্চিত করুন");
  }

  async function updateUserRole(userId: string, newRole: string) {
    if (!isAdmin) return;
    const { error } = await supabase.from("users").update({ role: newRole }).eq("id", userId);
    if (error) { showAlert("রোল আপডেট ব্যর্থ: " + error.message, "error"); return; }
    await loadAdminData(); showToast("রোল আপডেট হয়েছে");
  }

  async function updateUserLimit(userId: string, field: "daily_card_limit" | "daily_search_limit", value: number) {
    if (!isAdmin || isNaN(value) || value < 0) return;
    const { error } = await supabase.from("users").update({ [field]: value }).eq("id", userId);
    if (error) { showAlert("লিমিট আপডেট ব্যর্থ: " + error.message, "error"); return; }
    await loadAdminData();
  }

  function resetUserActivity(userId: string, userName: string) {
    if (!isAdmin) return;
    showConfirm(`"${userName}" এর আজকের সার্চ ও কার্ড লিমিট রিসেট করবেন?`, async () => {
      await supabase.from("user_daily_activity").delete().eq("user_id", userId).eq("activity_date", getTodayStr());
      await loadAdminData(); showToast("লিমিট রিসেট হয়েছে");
    }, "warning", "লিমিট রিসেট");
  }

  async function toggleManagerArea(managerId: string, areaId: string) {
    if (!isAdmin) return;
    const exists = managerAreas.find(m => m.manager_id === managerId && m.area_id === areaId);
    if (exists) await supabase.from("manager_areas").delete().eq("id", exists.id);
    else await supabase.from("manager_areas").insert({ manager_id: managerId, area_id: areaId });
    await loadAdminData();
  }

  async function handleAddArea(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) { showAlert("শুধু অ্যাডমিন এলাকা যোগ করতে পারবে", "warning", "অনুমতি নেই"); return; }
    const name = newAreaName.trim(); if (!name) return;
    if (areas.some(a => a.name === name)) { showAlert("এই নামে এলাকা আগেই আছে", "warning"); return; }
    setAddingArea(true);
    try {
      const { data, error } = await supabase.from("areas").insert({ name, union_name: "খরনা", district: "বগুড়া" }).select("id").single();
      if (error) throw error;
      setNewAreaName(""); await loadAdminData();
      if (data?.id) setUploadAreaId(data.id);
      showToast("নতুন এলাকা যোগ হয়েছে: " + name);
    } catch (err: any) { showAlert("সমস্যা: " + (err?.message || "এলাকা যোগ ব্যর্থ"), "error"); }
    finally { setAddingArea(false); }
  }

  function renameArea(area: any) {
    if (!isAdmin) { showAlert("শুধু অ্যাডমিন এলাকার নাম পরিবর্তন করতে পারবে", "warning", "অনুমতি নেই"); return; }
    showPrompt("নতুন এলাকার নাম লিখুন:", async (newName) => {
      const nm = newName.trim(); if (!nm) return;
      if (areas.some(a => a.name === nm && a.id !== area.id)) { showAlert("এই নামে আরেকটা এলাকা আছে", "warning"); return; }
      const { error } = await supabase.from("areas").update({ name: nm }).eq("id", area.id);
      if (error) { showAlert("এলাকা এডিট ব্যর্থ: " + error.message, "error"); return; }
      await loadAdminData(); showToast("এলাকার নাম পরিবর্তন হয়েছে");
    }, area.name, "এলাকা এডিট");
  }

  function deleteArea(area: any) {
    if (!isAdmin) { showAlert("শুধু অ্যাডমিন এলাকা ডিলিট করতে পারবে", "warning", "অনুমতি নেই"); return; }
    const count = allVoters.filter(v => v.area_id === area.id).length;
    const msg = count > 0 ? `"${area.name}" এলাকায় ${toBn(count)} জন ভোটার আছে। এলাকা ও সব ভোটার ডিলিট করবেন?` : `"${area.name}" এলাকা ডিলিট করবেন?`;
    showConfirm(msg, async () => {
      try {
        await supabase.from("voters").delete().eq("area_id", area.id);
        await supabase.from("manager_areas").delete().eq("area_id", area.id);
        const { error } = await supabase.from("areas").delete().eq("id", area.id);
        if (error) throw error;
        if (activeAreaId === area.id) setActiveAreaId("all");
        await Promise.all([loadAdminData(), loadVoters(true)]);
        showToast("এলাকা ডিলিট হয়েছে");
      } catch (err: any) { showAlert("ডিলিট ব্যর্থ: " + err.message, "error"); }
    }, "danger", "এলাকা ডিলিট");
  }

  async function handleRequest(req: DeleteRequestRow, approve: boolean) {
    if (!isAdmin) return;
    const { error } = await supabase.from("delete_requests")
      .update({ status: approve ? "approved" : "rejected", reviewed_by: profile?.id, reviewed_at: new Date().toISOString() }).eq("id", req.id);
    if (error) { showAlert("আপডেট ব্যর্থ: " + error.message, "error"); return; }
    if (approve && req.request_type !== "dob_view") await supabase.from("voters").update({ is_deleted: true }).eq("id", req.voter_id);
    await Promise.all([loadAdminData(), loadVoters(true)]);
    showToast(req.request_type === "dob_view" ? (approve ? "জন্ম তারিখের অনুমতি দেওয়া হয়েছে" : "প্রত্যাখ্যাত") : (approve ? "অনুমোদিত" : "প্রত্যাখ্যাত"));
  }

  const stats = useMemo(() => {
    const total = voters.length;
    const male = voters.filter(v => v.gender === "male").length;
    const female = total - male;
    const given = voters.filter(v => v.slip_given).length;
    const remaining = total - given;
    const areaStats = visibleAreas.map(a => {
      const list = allVoters.filter(v => v.area_id === a.id);
      const g = list.filter(v => v.slip_given).length;
      return { id: a.id, name: a.name, total: list.length, given: g, remaining: list.length - g };
    });
    const userGivenMap: Record<string, number> = {};
    allVoters.forEach(v => { if (v.slip_given && v.slip_given_by) userGivenMap[v.slip_given_by] = (userGivenMap[v.slip_given_by] || 0) + 1; });
    return { total, male, female, given, remaining, areaStats, userGivenMap };
  }, [voters, allVoters, visibleAreas]);

  const slipLogVoters = useMemo(() => {
    if (!slipLogUserId) return [];
    return allVoters
      .filter(v => v.slip_given && v.slip_given_by === slipLogUserId)
      .sort((a, b) => (b.slip_given_at || "").localeCompare(a.slip_given_at || ""));
  }, [allVoters, slipLogUserId]);

  const familyRelations: FamilyRelation<Voter>[] = useMemo(() => {
    if (!familyModalVoter) return [];
    return computeFamilyForTarget(familyModalVoter, voters);
  }, [familyModalVoter, voters]);

  const familyGen1 = useMemo(() => familyRelations.filter(r => r.relation === "বাবা" || r.relation === "মা"), [familyRelations]);
  const familyGen2 = useMemo(() => familyRelations.filter(r => ["নির্বাচিত ভোটার", "আপন ভাই / বোন", "সম্ভাব্য ভাই / বোন", "সম্ভাব্য বোন / ভাই", "স্বামী / স্ত্রী"].includes(r.relation)), [familyRelations]);
  const familyGen3 = useMemo(() => familyRelations.filter(r => r.relation === "সন্তান"), [familyRelations]);

  if (loading) return <div className="min-h-screen bg-slate-50 flex items-center justify-center"><div className="w-7 h-7 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" /></div>;

  if (!profile) return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 p-4">
      <p className="text-sm text-slate-600">প্রথমে লগইন করুন</p>
      <Link href="/" className="bg-emerald-600 text-white px-5 py-2 rounded-lg text-sm font-semibold">হোমে ফিরুন</Link>
    </div>
  );

  const pendingReqCount = requests.filter(r => r.status === "pending").length;
  const unreadOpinionCount = opinions.filter(o => o.status !== "read").length;
  const totalAdminBadge = pendingReqCount + unreadOpinionCount;

  const activeAreaName = activeAreaId === "all" ? "সব এলাকা" : (areaMap[activeAreaId] || "এলাকা");
  const searchFieldOptions: SelectOption[] = [
    { value: "all", label: "সব তথ্য", desc: "নাম, পিতা-মাতা, ঠিকানা, ক্রমিক" },
    { value: "name", label: "ভোটারের নাম" }, { value: "father", label: "পিতা / স্বামী" },
    { value: "mother", label: "মাতার নাম" }, { value: "address", label: "ঠিকানা" }, { value: "serial", label: "ক্রমিক নং" },
  ];
  const genderOptions: SelectOption[] = [
    { value: "all", label: "সব লিঙ্গ" }, { value: "male", label: "পুরুষ" }, { value: "female", label: "মহিলা" },
  ];
  const slipOptions: SelectOption[] = [
    { value: "all", label: "সব ভোটার" },
    { value: "given", label: "স্লিপ দেওয়া হয়েছে" },
  ];
  const roleOptions: SelectOption[] = [
    { value: "user", label: "ইউজার", desc: "সীমিত সার্চ ও কার্ড" },
    { value: "manager", label: "ম্যানেজার", desc: "এলাকার সব ভোটার" },
    { value: "admin", label: "অ্যাডমিন", desc: "সম্পূর্ণ নিয়ন্ত্রণ" },
  ];

  const sampleVoter: Voter = allVoters[0] || {
    id: "sample", serial_no: "৫১৩", name: "মোঃ রাকিবুল হাসান", gender: "male",
    father_husband_name: "মোঃ গোলাম মোস্তফা", mother_name: "মোছাঃ এলেখা বিবি",
    occupation: "ছাত্র/ছাত্রী", birth_date: "০৬/০২/১৯৯৯", age: 27,
    address_full: "বনভেটি মধ্য পাড়া, বনভেটি, শাজাহানপুর, বগুড়া",
    area_id: areas[0]?.id || "", ward_name: "মধ্য", family_id: "sample",
    slip_given: false, is_starred: false,
  };

  const renderFamilyCard = (v: Voter, relation: RelationType) => {
    const isTarget = relation === "নির্বাচিত ভোটার";
    const dobStr = formatDob(v.birth_date, canViewVoterDob(v.id));
    const cardBorder = isTarget ? "border-2 border-emerald-600"
      : v.slip_given && v.is_starred ? "border-2 border-emerald-500 ring-2 ring-amber-400"
      : v.slip_given ? "border-2 border-emerald-500" : v.is_starred ? "border-2 border-amber-500" : "border border-slate-200";
    return (
      <div key={`${relation}-${v.id}`} onClick={() => openVoterCard(v)} className={`bg-white ${cardBorder} rounded-2xl p-3 shadow-sm hover:shadow-md transition-all cursor-pointer active:scale-[0.99] space-y-2`}>
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {!isUser && <span className="text-[10px] font-bold bg-slate-900 text-white px-2 py-0.5 rounded-full">#{toBn(v.serial_no)}</span>}
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${relationChipStyle(relation)}`}>{relation}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
            {!isUser && <button onClick={() => toggleStar(v)} className={`p-1.5 rounded-lg border ${v.is_starred ? "bg-amber-50 border-amber-300 text-amber-500" : "bg-white border-slate-200 text-slate-400"}`} title="স্টার">★</button>}
            {!isUser && <button onClick={() => printVoterSlip(v, "80mm", printLayout)} className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 text-[10px] font-semibold">প্রিন্ট</button>}
            <button onClick={() => copyVoterInfo(v)} className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 text-[10px] font-semibold">কপি</button>
          </div>
        </div>
        <p className="font-bold text-sm text-slate-900 break-words">{v.name}</p>
        {!isUser && (
          <button onClick={e => { e.stopPropagation(); toggleSlipGiven(v); }} className={`w-full py-1.5 rounded-lg text-[11px] font-semibold border ${v.slip_given ? "bg-emerald-50 border-emerald-400 text-emerald-800" : "bg-white border-slate-200 text-slate-700 hover:bg-emerald-50"}`}>
            {v.slip_given ? "✓ স্লিপ দেওয়া হয়েছে" : "স্লিপ দেওয়া হয়েছে মার্ক করুন"}
          </button>
        )}
        <div className="space-y-1 text-[11px]">
          <p className="text-slate-600"><strong className="text-slate-400">পিতা/স্বামী:</strong> {v.father_husband_name || "-"}</p>
          <p className="text-slate-600"><strong className="text-slate-400">মাতা:</strong> {v.mother_name || "-"}</p>
          <p className="text-slate-600"><strong className="text-slate-400">জন্ম:</strong> {dobStr} • <strong className="text-slate-400">ঠিকানা:</strong> {v.address_full || "-"}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-20">
      <header className="sticky top-0 z-40 bg-emerald-900 text-white shadow">
        <div className="max-w-5xl mx-auto px-3 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link href="/" className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 shrink-0">
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5m6-6-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{profile.name || profile.email}</p>
              <p className="text-[10px] text-emerald-200 uppercase">{role}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(isAdmin || isManager) && (
              <button
                type="button"
                onClick={() => setTab(isAdmin && pendingReqCount > 0 ? "requests" : "opinions")}
                className="relative p-2 rounded-lg bg-white/10 hover:bg-white/20 transition"
                title="নতুন রিকোয়েস্ট ও অভিযোগ"
              >
                <span className="text-sm leading-none">🔔</span>
                {(isAdmin ? totalAdminBadge : unreadOpinionCount) > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow">
                    {toBn(isAdmin ? totalAdminBadge : unreadOpinionCount)}
                  </span>
                )}
              </button>
            )}
            <button onClick={async () => { await supabase.auth.signOut(); window.location.href = "/"; }} className="text-[11px] bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-lg shrink-0">লগ আউট</button>
          </div>
        </div>
      </header>

      <div className="bg-emerald-950 text-white sticky top-14 z-30 border-b border-emerald-800">
        <div className="max-w-5xl mx-auto px-3 py-2 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] text-emerald-300 font-semibold shrink-0">এলাকা:</span>
          {(isAdmin || isUser) && (
            <button onClick={() => setActiveAreaId("all")} className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${activeAreaId === "all" ? "bg-white text-emerald-950" : "bg-emerald-900 text-emerald-100"}`}>সব এলাকা</button>
          )}
          {visibleAreas.map(a => (
            <button key={a.id} onClick={() => setActiveAreaId(a.id)} className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${activeAreaId === a.id ? "bg-white text-emerald-950" : "bg-emerald-900 text-emerald-100"}`}>{a.name}</button>
          ))}
        </div>
      </div>

      <div className="bg-white border-b border-slate-200 sticky top-[6.1rem] z-20">
        <div className="max-w-5xl mx-auto px-2 flex gap-1 overflow-x-auto">
          {[
            { k: "search", label: "ভোটার সার্চ", badge: 0 },
            ...((isAdmin || isManager) ? [
              { k: "stats", label: "পরিসংখ্যান", badge: 0 },
              { k: "opinions", label: "অভিযোগ", badge: unreadOpinionCount },
            ] : []),
            ...(isAdmin ? [
              { k: "upload", label: "এক্সেল আপলোড", badge: 0 },
              { k: "users", label: "ইউজার ও এলাকা", badge: 0 },
              { k: "requests", label: "নতুন রিকোয়েস্ট", badge: pendingReqCount },
              { k: "notice", label: "নোটিশ ও ছবি", badge: 0 },
              { k: "print", label: "প্রিন্ট লেআউট", badge: 0 },
            ] : []),
          ].map(t => (
            <button key={t.k} onClick={() => setTab(t.k as any)} className={`px-3 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition-colors inline-flex items-center gap-1.5 ${tab === t.k ? "border-emerald-600 text-emerald-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
              <span>{t.label}</span>
              {t.badge > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none">
                  {toBn(t.badge)}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-3 py-4">
        {tab === "search" && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <h1 className="text-base font-bold text-slate-900">ভোটার অনুসন্ধান — <span className="text-emerald-700">{activeAreaName}</span></h1>
                <p className="text-[11px] text-slate-500">এই এলাকায় মোট {toBn(voters.length)} জন ভোটার</p>
              </div>
              {isUser && (
                <div className="flex gap-1.5 flex-wrap">
                  <span className="text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 rounded-md font-semibold">সার্চ বাকি {toBn(Math.max(0, dailySearchLimit - todayCount))}/{toBn(dailySearchLimit)}</span>
                  <span className="text-[11px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-1 rounded-md font-semibold">কার্ড বাকি {toBn(Math.max(0, dailyCardLimit - cardOpens))}/{toBn(dailyCardLimit)}</span>
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-3 shadow-sm">
              <form onSubmit={e => { e.preventDefault(); performSearch(); }} className="flex gap-2">
                <div className="flex-1 relative min-w-0">
                  <input value={query} onChange={e => setQuery(e.target.value)} placeholder="নাম, পিতা/মাতা, ঠিকানা, ক্রমিক (1 / ১)..." className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600" />
                </div>
                <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-lg font-semibold text-sm shrink-0">খুঁজুন</button>
              </form>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <CustomSelect title="কোথায় খুঁজবেন?" value={searchField} onChange={v => setSearchField(v as any)} options={searchFieldOptions} />
                <CustomSelect title="লিঙ্গ নির্বাচন" value={genderFilter} onChange={v => setGenderFilter(v as any)} options={genderOptions} />
                <CustomSelect title="স্লিপ স্ট্যাটাস" value={slipFilter} onChange={v => setSlipFilter(v as any)} options={slipOptions} />
                <button type="button" onClick={() => { setQuery(""); setSlipFilter("all"); setSearched(false); setResults([]); }} className="bg-slate-100 border border-slate-300 rounded-lg px-2 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200">রিসেট</button>
              </div>
            </div>

            {searched && (
              <div>
                <p className="text-xs text-slate-500 mb-2">{results.length === 0 ? "কোনো মিল পাওয়া যায়নি।" : `${toBn(results.length)}টি ফলাফল`}</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  {results.map(({ voter: v, score }) => {
                    const canSeeDob = canViewVoterDob(v.id);
                    const dobDisplay = formatDob(v.birth_date, canSeeDob);
                    const isDobPending = pendingDobVoterIds.includes(v.id);
                    return (
                      <div key={v.id} onClick={() => openVoterCard(v)} className={`bg-white ${v.slip_given ? "border-2 border-emerald-500" : "border border-slate-200"} hover:shadow-md rounded-xl p-3 shadow-sm space-y-2 cursor-pointer transition-all`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {!isUser && <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">#{toBn(v.serial_no)}</span>}
                            <span className="text-[10px] px-1.5 py-0.5 rounded border font-semibold bg-slate-100 text-slate-700">{score}% মিল</span>
                          </div>
                          <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                            {!isUser && <button onClick={() => toggleStar(v)} className={`p-1.5 rounded-md border ${v.is_starred ? "bg-amber-50 border-amber-300 text-amber-500" : "bg-slate-50 border-slate-200 text-slate-400"}`}>★</button>}
                            {!isUser && <button onClick={() => printVoterSlip(v, "80mm", printLayout)} className="p-1.5 rounded-md bg-slate-50 border border-slate-200 text-slate-600 text-[10px] font-bold">প্রিন্ট</button>}
                            <button onClick={() => shareVoterInfo(v)} className="p-1.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">শেয়ার</button>
                            <button onClick={() => copyVoterInfo(v)} className="p-1.5 rounded-md bg-slate-50 border border-slate-200 text-slate-600 text-[10px] font-bold">কপি</button>
                          </div>
                        </div>
                        <p className="font-bold text-sm text-slate-900">{v.name}</p>
                        {!isUser && (
                          <button onClick={e => { e.stopPropagation(); toggleSlipGiven(v); }} className={`w-full py-1.5 rounded-lg text-[11px] font-semibold border ${v.slip_given ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50"}`}>
                            {v.slip_given ? "✓ স্লিপ দেওয়া হয়েছে" : "○ স্লিপ দেওয়া হয়েছে মার্ক করুন"}
                          </button>
                        )}
                        <div className="text-[11px] space-y-1 text-slate-600">
                          <p><span className="text-slate-400">পিতা/স্বামী:</span> {v.father_husband_name || "-"}</p>
                          <p><span className="text-slate-400">মাতা:</span> {v.mother_name || "-"}</p>
                          <p>
                            <span className="text-slate-400">জন্ম:</span> {dobDisplay}
                            {!canSeeDob && !isDobPending && <button onClick={e => { e.stopPropagation(); requestDobForVoter(v); }} className="ml-1 text-[9px] text-emerald-700 underline">অনুমতি</button>}
                            {!canSeeDob && isDobPending && <span className="ml-1 text-[9px] text-amber-600">(অপেক্ষমাণ)</span>}
                          </p>
                          <p><span className="text-slate-400">ঠিকানা:</span> {v.address_full || "-"}</p>
                        </div>
                        <div className="bg-emerald-50/60 border border-emerald-100 rounded-lg p-2 flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-emerald-800">পরিবার দেখতে ট্যাপ করুন</span>
                          <button onClick={e => { e.stopPropagation(); openFamilyFromVoter(v); }} className="text-[10px] bg-emerald-600 text-white px-2 py-1 rounded font-semibold">ফ্যামিলি ট্রি</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "stats" && (isAdmin || isManager) && (
          <div className="space-y-5">
            <div className="flex items-baseline justify-between">
              <h1 className="text-base font-bold text-slate-900">পরিসংখ্যান ও অগ্রগতি</h1>
              <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 rounded-md font-semibold">{activeAreaName}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <StatCard label="মোট ভোটার" value={toBn(stats.total)} color="emerald" />
              <StatCard label="পুরুষ / মহিলা" value={`${toBn(stats.male)} / ${toBn(stats.female)}`} color="sky" />
              <StatCard label="স্লিপ দেওয়া হয়েছে" value={`${toBn(stats.given)} (${stats.total ? Math.round((stats.given / stats.total) * 100) : 0}%)`} color="amber" />
              <StatCard label="স্লিপ বাকি" value={toBn(stats.remaining)} color="violet" />
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 mb-3">স্লিপ বিতরণ অগ্রগতি</h2>
              <div className="flex items-center gap-5 flex-wrap">
                <Donut given={stats.given} remaining={stats.remaining} />
                <div className="space-y-2 text-xs flex-1 min-w-[160px]">
                  <div className="flex justify-between"><span className="text-slate-500">দেওয়া হয়েছে</span><span className="font-bold text-emerald-700">{toBn(stats.given)} জন</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">বাকি আছে</span><span className="font-bold text-amber-700">{toBn(stats.remaining)} জন</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">মোট</span><span className="font-bold">{toBn(stats.total)} জন</span></div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 mb-3">এলাকা ভিত্তিক ভোটার ও স্লিপ</h2>
              <div className="space-y-3">
                {stats.areaStats.map(a => {
                  const pct = a.total ? Math.round((a.given / a.total) * 100) : 0;
                  return (
                    <div key={a.id}>
                      <div className="flex justify-between text-xs mb-1"><span className="font-medium text-slate-800">{a.name}</span><span className="text-slate-500">{toBn(a.given)}/{toBn(a.total)} ({pct}%)</span></div>
                      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-emerald-600 rounded-full transition-all" style={{ width: `${pct}%` }} /></div>
                    </div>
                  );
                })}
              </div>
            </div>

            {(isAdmin || isManager) && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <h2 className="text-sm font-bold text-slate-900 mb-1">কার কতজন স্লিপ দিয়েছে</h2>
                <p className="text-[11px] text-slate-500 mb-3">কার্ডে ট্যাপ করলে কোন সময়ে কে কাকে স্লিপ দিয়েছে তার সম্পূর্ণ লগ দেখাবে।</p>
                {Object.keys(stats.userGivenMap).length === 0 ? <p className="text-xs text-slate-500">এখনো কেউ স্লিপ মার্ক করেনি</p> : (
                  <div className="grid sm:grid-cols-2 gap-2 text-xs">
                    {Object.entries(stats.userGivenMap).sort((a, b) => b[1] - a[1]).map(([uid, cnt]) => {
                      const u = allUsers.find(x => x.id === uid);
                      return (
                        <button
                          key={uid}
                          type="button"
                          onClick={() => setSlipLogUserId(uid)}
                          className="flex items-center justify-between bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl px-3.5 py-3 text-left transition cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 truncate">{u?.name || u?.email || "ইউজার"}</p>
                            <p className="text-[10px] text-emerald-700 mt-0.5">লগ দেখতে ট্যাপ করুন →</p>
                          </div>
                          <span className="font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg shrink-0">{toBn(cnt)} জন</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === "opinions" && (isAdmin || isManager) && (
          <div className="space-y-4">
            <h1 className="text-base font-bold text-slate-900">অভিযোগ ও মতামত ({toBn(opinions.length)})</h1>
            <div className="space-y-2.5">
              {opinions.length === 0 && <p className="text-xs text-slate-500 bg-white border border-slate-200 rounded-xl p-4">কোনো অভিযোগ আসেনি।</p>}
              {opinions.map(op => (
                <div key={op.id} className={`bg-white rounded-xl p-3.5 shadow-sm border ${op.status !== "read" ? "border-amber-400" : "border-slate-200"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-slate-900">{op.name}</p>
                        {op.phone && <span className="text-[11px] text-slate-500">📞 {op.phone}</span>}
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${op.status !== "read" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
                          {op.status !== "read" ? "নতুন" : "পঠিত"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 mt-1.5 whitespace-pre-line">{op.message}</p>
                      <p className="text-[10px] text-slate-400 mt-1.5">{formatDateTimeBn(op.created_at)}</p>
                    </div>
                    {isAdmin && op.status !== "read" && (
                      <button type="button" onClick={() => markOpinionRead(op.id)} className="text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-lg font-semibold shrink-0">পঠিত মার্ক</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "upload" && isAdmin && (
          <div className="space-y-5">
            <h1 className="text-base font-bold text-slate-900">এক্সেল আপলোড</h1>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-500">এলাকা</label>
                  <div className="mt-1"><CustomSelect title="এলাকা নির্বাচন" value={uploadAreaId} onChange={setUploadAreaId} options={areas.map(a => ({ value: a.id, label: a.name }))} /></div>
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">লিঙ্গ</label>
                  <div className="mt-1"><CustomSelect title="লিঙ্গ নির্বাচন" value={uploadGender} onChange={v => setUploadGender(v as any)} options={[{ value: "male", label: "পুরুষ" }, { value: "female", label: "মহিলা" }]} /></div>
                </div>
              </div>
              <label className={`flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl py-6 cursor-pointer text-sm text-slate-600 ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
                {uploading ? "প্রসেস হচ্ছে..." : "Excel ফাইল নির্বাচন করুন (.xlsx)"}
                <input type="file" accept=".xlsx,.xls" disabled={uploading} onChange={handleFileUpload} className="hidden" />
              </label>
              {uploadMsg && <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700">{uploadMsg}</div>}
            </div>
            <div className="space-y-2">
              {uploads.map(u => (
                <div key={u.id} className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2 shadow-sm">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 break-all">{u.filename}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{areaMap[u.area_id] || "?"} • {toBn(u.row_count)} জন</p>
                  </div>
                  <button disabled={deletingUploadId === u.id} onClick={() => deleteUpload(u)} className="text-xs bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-1.5 rounded-lg shrink-0">{deletingUploadId === u.id ? "..." : "ডিলিট"}</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "users" && isAdmin && (
          <div className="space-y-5">
            <h1 className="text-base font-bold text-slate-900">ইউজার ও এলাকা</h1>
            <form onSubmit={handleAddArea} className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex gap-2">
              <input value={newAreaName} onChange={e => setNewAreaName(e.target.value)} placeholder="নতুন এলাকার নাম..." className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <button type="submit" disabled={addingArea || !newAreaName.trim()} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-bold">+ যোগ করুন</button>
            </form>
            <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm space-y-1.5">
              {areas.map(a => (
                <div key={a.id} className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <span className="text-xs font-semibold text-slate-700">{a.name}</span>
                  <div className="flex gap-1">
                    <button onClick={() => renameArea(a)} className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-1 rounded-md font-semibold">এডিট</button>
                    <button onClick={() => deleteArea(a)} className="text-[10px] bg-rose-50 text-rose-600 border border-rose-200 px-2 py-1 rounded-md font-semibold">ডিলিট</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-3">
              {allUsers.map(u => {
                const activity = userActivities[u.id];
                return (
                  <div key={u.id} className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{u.name || "নামহীন"}</p>
                        <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
                      </div>
                      <div className="w-32 shrink-0">
                        <CustomSelect title="রোল পরিবর্তন" value={u.role} onChange={newRole => updateUserRole(u.id, newRole)} options={roleOptions} />
                      </div>
                    </div>
                    {u.dob_request_pending && (
                      <div className="flex gap-2">
                        <button onClick={() => approveDob(u.id)} className="flex-1 bg-emerald-600 text-white py-1.5 rounded-lg text-xs font-semibold">DOB অনুমোদন</button>
                        <button onClick={() => rejectDob(u.id)} className="flex-1 bg-slate-200 text-slate-700 py-1.5 rounded-lg text-xs font-semibold">প্রত্যাখ্যান</button>
                      </div>
                    )}
                    {u.role === "user" && (
                      <div className="space-y-2 border-t border-slate-100 pt-2">
                        <div className="flex items-center justify-between text-[11px] text-slate-600">
                          <span>আজ: {toBn(activity?.search_count || 0)} সার্চ • {toBn(activity?.card_open_count || 0)} কার্ড</span>
                          <button onClick={() => resetUserActivity(u.id, u.name || u.email)} className="text-[10px] bg-rose-50 text-rose-600 border border-rose-200 px-2 py-1 rounded-md font-semibold">রিসেট</button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] text-slate-500">দৈনিক সার্চ লিমিট</label>
                            <input type="number" min={0} defaultValue={u.daily_search_limit ?? 5} onBlur={e => updateUserLimit(u.id, "daily_search_limit", parseInt(e.target.value, 10))} className="w-full mt-1 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-xs" />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-500">দৈনিক কার্ড লিমিট</label>
                            <input type="number" min={0} defaultValue={u.daily_card_limit ?? 20} onBlur={e => updateUserLimit(u.id, "daily_card_limit", parseInt(e.target.value, 10))} className="w-full mt-1 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-xs" />
                          </div>
                        </div>
                      </div>
                    )}
                    {u.role === "manager" && (
                      <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2">
                        {areas.map(a => {
                          const active = managerAreas.some(m => m.manager_id === u.id && m.area_id === a.id);
                          return <button key={a.id} onClick={() => toggleManagerArea(u.id, a.id)} className={`text-[11px] px-2 py-1 rounded-md border ${active ? "bg-emerald-600 text-white border-emerald-600" : "bg-slate-50 text-slate-600 border-slate-300"}`}>{a.name}</button>;
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "requests" && isAdmin && (
          <div className="space-y-4">
            <h1 className="text-base font-bold text-slate-900">নতুন রিকোয়েস্ট</h1>
            <div className="space-y-2">
              {requests.map(req => {
                const isDobReq = req.request_type === "dob_view";
                const v = voterMap[req.voter_id];
                const requester = userMap[req.requested_by];
                return (
                  <div key={req.id} className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${isDobReq ? "bg-sky-100 text-sky-800" : "bg-rose-100 text-rose-800"}`}>
                          {isDobReq ? "জন্ম তারিখ অনুমতি" : "ডিলিট রিকোয়েস্ট"}
                        </span>
                        <p className="text-[11px] text-slate-500 mt-1">ভোটার: {v ? `${v.name} (#${toBn(v.serial_no)})` : req.voter_id.slice(0, 8)}</p>
                        {requester && <p className="text-[10px] text-slate-400">ইউজার: {requester.name || requester.email}</p>}
                        <p className="text-sm text-slate-800 mt-1">{req.reason}</p>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded border ${req.status === "pending" ? "bg-amber-50 text-amber-700 border-amber-200" : req.status === "approved" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-rose-50 text-rose-700 border-rose-200"}`}>
                        {req.status === "pending" ? "অপেক্ষমাণ" : req.status === "approved" ? "অনুমোদিত" : "প্রত্যাখ্যাত"}
                      </span>
                    </div>
                    {req.status === "pending" && (
                      <div className="flex gap-2 mt-3">
                        <button onClick={() => handleRequest(req, true)} className="flex-1 bg-emerald-600 text-white py-2 rounded-lg text-xs font-semibold">অনুমোদন</button>
                        <button onClick={() => handleRequest(req, false)} className="flex-1 bg-slate-100 text-slate-700 border border-slate-300 py-2 rounded-lg text-xs font-semibold">প্রত্যাখ্যান</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "notice" && isAdmin && (
          <div className="space-y-5">
            <h1 className="text-base font-bold text-slate-900">নোটিশ ও ছবি ম্যানেজমেন্ট</h1>
            <form onSubmit={saveNotice} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
              <label className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 cursor-pointer">
                <span className="text-xs font-bold text-slate-800">হোম পেজে নোটিশ চালু রাখুন</span>
                <input type="checkbox" checked={noticeEnabled} onChange={e => setNoticeEnabled(e.target.checked)} className="w-4 h-4 accent-emerald-600" />
              </label>
              <input value={noticeTitle} onChange={e => setNoticeTitle(e.target.value)} placeholder="নোটিশের শিরোনাম" className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <textarea rows={4} value={noticeBody} onChange={e => setNoticeBody(e.target.value)} placeholder="বিস্তারিত বিবরণ..." className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <button type="submit" disabled={savingNotice} className="w-full bg-emerald-600 text-white py-2.5 rounded-xl text-xs font-bold">{savingNotice ? "সেভ হচ্ছে..." : "নোটিশ সেভ ও প্রকাশ করুন"}</button>
            </form>
            <form onSubmit={saveSiteImages} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
              <input value={heroImageUrl} onChange={e => setHeroImageUrl(e.target.value)} placeholder="হিরো ছবির লিংক" className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs" />
              <input value={aboutImageUrl} onChange={e => setAboutImageUrl(e.target.value)} placeholder="প্রার্থীর ছবির লিংক" className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs" />
              <div className="grid sm:grid-cols-2 gap-3">
                {[0, 1, 2, 3].map(idx => (
                  <input key={idx} value={galleryUrls[idx] || ""} onChange={e => setGalleryUrls(prev => prev.map((x, i) => (i === idx ? e.target.value : x)))} placeholder={`গ্যালারি ছবি ${toBn(idx + 1)} লিংক`} className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                ))}
              </div>
              <button type="submit" disabled={savingImages} className="w-full bg-slate-900 text-white py-2.5 rounded-xl text-xs font-bold">{savingImages ? "সেভ হচ্ছে..." : "ছবির লিংক সেভ করুন"}</button>
            </form>
          </div>
        )}

        {tab === "print" && isAdmin && (
          <PrintLayoutSection
            layout={printLayout}
            setLayout={setPrintLayout}
            onSave={savePrintLayout}
            saving={savingPrintLayout}
            sampleVoter={sampleVoter}
            onUploadAsset={uploadPrintAsset}
            onToast={showToast}
            onError={msg => showAlert(msg, "error")}
          />
        )}
      </main>

      {slipLogUserId && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setSlipLogUserId(null)}>
          <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-200" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-emerald-900 text-white p-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">{userMap[slipLogUserId]?.name || userMap[slipLogUserId]?.email || "ইউজার"} — স্লিপ লগ</h3>
                <p className="text-[11px] text-emerald-200">মোট {toBn(slipLogVoters.length)} জনকে স্লিপ দেওয়া হয়েছে</p>
              </div>
              <button onClick={() => setSlipLogUserId(null)} className="p-2 bg-white/15 rounded-lg text-xs">✕</button>
            </div>
            <div className="p-4 space-y-2">
              {slipLogVoters.length === 0 && <p className="text-xs text-slate-500 text-center py-6">কোনো লগ পাওয়া যায়নি।</p>}
              {slipLogVoters.map(v => (
                <div key={v.id} onClick={() => { setSlipLogUserId(null); openVoterCard(v); }} className="bg-slate-50 hover:bg-emerald-50 border border-slate-200 rounded-xl p-3 cursor-pointer transition">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">{v.name} <span className="text-emerald-700">(#{toBn(v.serial_no)})</span></p>
                    <span className="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded">{areaMap[v.area_id] || "-"}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">সময়: {formatDateTimeBn(v.slip_given_at)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {selectedVoter && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={closeModal}>
          <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-gradient-to-br from-emerald-800 to-emerald-950 text-white p-5 rounded-t-3xl">
              <div className="flex justify-between items-start gap-3">
                <div className="min-w-0">
                  <p className="text-lg font-bold break-words">{selectedVoter.name}</p>
                  <p className="text-xs text-emerald-200 mt-1">ক্রমিক {toBn(selectedVoter.serial_no)} • {selectedVoter.gender === "male" ? "পুরুষ" : "মহিলা"}</p>
                </div>
                <button onClick={closeModal} className="p-2 bg-white/15 hover:bg-white/25 rounded-lg text-white shrink-0">✕</button>
              </div>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <InfoBox label="পিতা/স্বামী" value={selectedVoter.father_husband_name} />
                <InfoBox label="মাতা" value={selectedVoter.mother_name} />
                <InfoBox label="পেশা" value={selectedVoter.occupation} />
                <InfoBox label="জন্ম তারিখ" value={formatDob(selectedVoter.birth_date, canViewVoterDob(selectedVoter.id))} />
                <InfoBox label="পাড়া" value={selectedVoter.ward_name} />
                <InfoBox label="এলাকা" value={areaMap[selectedVoter.area_id] || "-"} />
                <div className="col-span-2"><InfoBox label="ঠিকানা" value={selectedVoter.address_full} /></div>
              </div>

              {!canViewVoterDob(selectedVoter.id) && !pendingDobVoterIds.includes(selectedVoter.id) && (
                <button onClick={() => requestDobForVoter(selectedVoter)} className="w-full bg-amber-50 border border-amber-300 text-amber-800 py-2.5 rounded-xl text-xs font-semibold">
                  এই ভোটারের জন্ম তারিখ দেখার অনুমতি চান
                </button>
              )}

              {!isUser && (
                <button onClick={() => toggleSlipGiven(selectedVoter)} className={`w-full py-2.5 rounded-xl text-xs font-semibold border transition-all ${selectedVoter.slip_given ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50"}`}>
                  {selectedVoter.slip_given ? "✓ স্লিপ দেওয়া হয়েছে" : "স্লিপ দেওয়া হয়েছে মার্ক করুন"}
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => shareVoterInfo(selectedVoter)} className="bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-xs font-semibold">শেয়ার করুন</button>
                <button onClick={() => saveVoterPicture(selectedVoter)} className="bg-sky-600 hover:bg-sky-700 text-white py-2.5 rounded-xl text-xs font-semibold">ছবি সেভ করুন</button>
              </div>

              {!isUser && (
                <div>
                  <p className="text-xs text-slate-500 mb-2 font-semibold">স্লিপ প্রিন্ট</p>
                  <div className="flex gap-2">
                    {(["58mm", "80mm", "A4"] as const).map(sz => (
                      <button key={sz} onClick={() => printVoterSlip(selectedVoter, sz, printLayout)} className="flex-1 bg-slate-800 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-xs font-semibold transition-colors">{sz}</button>
                    ))}
                  </div>
                </div>
              )}

              <button onClick={() => openFamilyFromVoter(selectedVoter)} className="w-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 py-2.5 rounded-xl text-xs font-semibold transition-colors">পরিবার দেখুন →</button>
              {isManager && <button onClick={() => handleDeleteVoter(selectedVoter)} className="w-full bg-rose-50 border border-rose-200 text-rose-600 py-2.5 rounded-xl text-xs font-semibold">ডিলিট রিকোয়েস্ট পাঠান</button>}
            </div>
          </div>
        </div>
      )}

      {familyModalVoter && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={closeModal}>
          <div className="w-full max-w-2xl bg-slate-100 rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-gradient-to-br from-emerald-900 to-emerald-950 text-white p-5 z-10 flex justify-between items-start gap-3">
              <div className="min-w-0">
                <h3 className="text-base font-bold break-words">{familyModalVoter.name} এর পরিবার</h3>
                <p className="text-xs text-emerald-200 mt-1 break-words">ঠিকানা: {familyModalVoter.address_full || areaMap[familyModalVoter.area_id] || "-"}</p>
              </div>
              <button onClick={closeModal} className="p-2 bg-white/15 hover:bg-white/25 rounded-lg text-white shrink-0">✕</button>
            </div>
            <div className="p-3 sm:p-4 space-y-6">
              {familyGen1.length > 0 && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{familyGen1.map(({ voter: v, relation }) => renderFamilyCard(v, relation))}</div>}
              {familyGen2.length > 0 && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{familyGen2.map(({ voter: v, relation }) => renderFamilyCard(v, relation))}</div>}
              {familyGen3.length > 0 && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{familyGen3.map(({ voter: v, relation }) => renderFamilyCard(v, relation))}</div>}
            </div>
          </div>
        </div>
      )}

      {dialog && <DialogModal dialog={dialog} onClose={() => setDialog(null)} />}
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl text-sm font-semibold">{toast}</div>}
    </div>
  );
}

function PrintLayoutSection({
  layout, setLayout, onSave, saving, sampleVoter, onUploadAsset, onToast, onError,
}: {
  layout: PrintLayoutConfig;
  setLayout: React.Dispatch<React.SetStateAction<PrintLayoutConfig>>;
  onSave: () => void;
  saving: boolean;
  sampleVoter: Voter;
  onUploadAsset: (file: File, kind: "logo" | "watermark") => Promise<string>;
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [dragKey, setDragKey] = useState<SlipFieldKey | null>(null);
  const [previewSize, setPreviewSize] = useState<"58mm" | "80mm" | "A4">("80mm");
  const [uploadingKind, setUploadingKind] = useState<"logo" | "watermark" | null>(null);

  const fontMeta = getFontStyleMeta(layout.fontStyle);

  function handleDrop(targetKey: SlipFieldKey) {
    if (!dragKey || dragKey === targetKey) return;
    setLayout(prev => {
      const next = [...prev.fieldOrder];
      const fromIdx = next.indexOf(dragKey);
      const toIdx = next.indexOf(targetKey);
      if (fromIdx === -1 || toIdx === -1) return prev;
      next.splice(fromIdx, 1);
      next.splice(toIdx, 0, dragKey);
      return { ...prev, fieldOrder: next };
    });
    setDragKey(null);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>, kind: "logo" | "watermark") {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKind(kind);
    try {
      const url = await onUploadAsset(file, kind);
      if (kind === "logo") {
        setLayout(p => ({ ...p, logoUrl: url, showLogo: true }));
        onToast("লোগো আপলোড হয়েছে ✓");
      } else {
        setLayout(p => ({
          ...p,
          watermarkImageUrl: url,
          watermarkMode: p.watermarkMode === "text" ? "image" : p.watermarkMode,
          showWatermark: true,
        }));
        onToast("ওয়াটারমার্ক ছবি আপলোড হয়েছে ✓");
      }
    } catch (err: any) {
      onError("আপলোড ব্যর্থ: " + (err?.message || "site-assets বাকেট চেক করুন"));
    } finally {
      setUploadingKind(null);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-base font-bold text-slate-900">কাস্টম প্রিন্ট লেআউট বিল্ডার</h1>
        <div className="flex gap-1.5">
          {(["58mm", "80mm", "A4"] as const).map(sz => (
            <button
              key={sz}
              type="button"
              onClick={() => { setPreviewSize(sz); printVoterSlip(sampleVoter, sz, layout); }}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              টেস্ট {sz}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-4">
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[11px] font-semibold text-slate-600">হেডার শিরোনাম</label>
              <input value={layout.headerTitle} onChange={e => setLayout(p => ({ ...p, headerTitle: e.target.value }))} className="w-full mt-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">প্রার্থীর লাইন</label>
              <input value={layout.candidateLine} onChange={e => setLayout(p => ({ ...p, candidateLine: e.target.value }))} className="w-full mt-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">স্লোগান</label>
              <input value={layout.slogan} onChange={e => setLayout(p => ({ ...p, slogan: e.target.value }))} className="w-full mt-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">ভোটের তারিখ/সময়</label>
              <input value={layout.electionDateText} onChange={e => setLayout(p => ({ ...p, electionDateText: e.target.value }))} className="w-full mt-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2" />
            </div>
          </div>

          {/* Logo Upload + URL */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-800">লোগো আপলোড / লিংক</span>
              <label className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer">
                {uploadingKind === "logo" ? "আপলোড হচ্ছে..." : "ফাইল আপলোড"}
                <input type="file" accept="image/*" disabled={uploadingKind !== null} onChange={e => handleFileChange(e, "logo")} className="hidden" />
              </label>
            </div>
            <input value={layout.logoUrl} onChange={e => setLayout(p => ({ ...p, logoUrl: e.target.value }))} placeholder="https://... (বা ফাইল আপলোড করুন)" className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2" />
          </div>

          {/* Watermark Upload + Mode */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-bold text-slate-800">ওয়াটারমার্ক (টেক্সট ও ছবি)</span>
              <div className="flex items-center gap-2">
                <select
                  value={layout.watermarkMode}
                  onChange={e => setLayout(p => ({ ...p, watermarkMode: e.target.value as any }))}
                  className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs"
                >
                  <option value="text">শুধু টেক্সট</option>
                  <option value="image">শুধু ছবি</option>
                  <option value="both">টেক্সট + ছবি</option>
                </select>
                <label className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white font-semibold cursor-pointer">
                  {uploadingKind === "watermark" ? "আপলোড হচ্ছে..." : "ছবি আপলোড"}
                  <input type="file" accept="image/*" disabled={uploadingKind !== null} onChange={e => handleFileChange(e, "watermark")} className="hidden" />
                </label>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              <input value={layout.watermarkText} onChange={e => setLayout(p => ({ ...p, watermarkText: e.target.value }))} placeholder="ওয়াটারমার্ক টেক্সট" className="bg-white border border-slate-300 rounded-lg px-3 py-2" />
              <input value={layout.watermarkImageUrl} onChange={e => setLayout(p => ({ ...p, watermarkImageUrl: e.target.value }))} placeholder="ওয়াটারমার্ক ছবির URL" className="bg-white border border-slate-300 rounded-lg px-3 py-2" />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
              <input type="checkbox" checked={layout.showLogo} onChange={e => setLayout(p => ({ ...p, showLogo: e.target.checked }))} />
              <span>লোগো</span>
            </label>
            <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
              <input type="checkbox" checked={layout.showWatermark} onChange={e => setLayout(p => ({ ...p, showWatermark: e.target.checked }))} />
              <span>ওয়াটারমার্ক</span>
            </label>
            <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
              <input type="checkbox" checked={layout.showSerialBadge} onChange={e => setLayout(p => ({ ...p, showSerialBadge: e.target.checked }))} />
              <span>ক্রমিক ব্যাজ</span>
            </label>
            <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
              <input type="checkbox" checked={layout.showFooter} onChange={e => setLayout(p => ({ ...p, showFooter: e.target.checked }))} />
              <span>ফুটার</span>
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[11px] font-semibold text-slate-600">ফন্ট স্টাইল</label>
              <select
                value={layout.fontStyle}
                onChange={e => setLayout(p => ({ ...p, fontStyle: e.target.value as FontStyleId }))}
                className="w-full h-9 mt-1 bg-slate-50 border border-slate-300 rounded-lg px-2.5 font-semibold"
              >
                {FONT_STYLE_OPTIONS.map(f => (
                  <option key={f.id} value={f.id}>{f.label}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-600">কালার</label>
                <input type="color" value={layout.accentColor} onChange={e => setLayout(p => ({ ...p, accentColor: e.target.value }))} className="w-full h-9 mt-1 rounded-lg cursor-pointer" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">বর্ডার</label>
                <select value={layout.borderStyle} onChange={e => setLayout(p => ({ ...p, borderStyle: e.target.value as any }))} className="w-full h-9 mt-1 bg-slate-50 border border-slate-300 rounded-lg px-2">
                  <option value="dashed">Dashed</option>
                  <option value="solid">Solid</option>
                  <option value="double">Double</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600">ফন্ট সাইজ ({layout.fontScale.toFixed(2)}x)</label>
            <input type="range" min={0.75} max={1.4} step={0.05} value={layout.fontScale} onChange={e => setLayout(p => ({ ...p, fontScale: parseFloat(e.target.value) }))} className="w-full mt-1 accent-emerald-600" />
          </div>

          <div>
            <p className="text-xs font-bold text-slate-800 mb-2">Drag & Drop ফিল্ড অর্ডার</p>
            <div className="space-y-1.5">
              {layout.fieldOrder.map(key => (
                <div
                  key={key}
                  draggable
                  onDragStart={() => setDragKey(key)}
                  onDragOver={e => e.preventDefault()}
                  onDrop={() => handleDrop(key)}
                  className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs cursor-grab active:cursor-grabbing"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-slate-400">⋮⋮</span>
                    <input type="checkbox" checked={layout.visibleFields[key]} onChange={e => setLayout(p => ({ ...p, visibleFields: { ...p.visibleFields, [key]: e.target.checked } }))} />
                    <input value={layout.fieldLabels[key]} onChange={e => setLayout(p => ({ ...p, fieldLabels: { ...p.fieldLabels, [key]: e.target.value } }))} className="bg-white border border-slate-200 rounded px-2 py-1 text-xs font-semibold w-36" />
                  </div>
                  <span className="text-[10px] text-slate-400">{key}</span>
                </div>
              ))}
            </div>
          </div>

          <button type="button" disabled={saving} onClick={onSave} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-xs font-bold cursor-pointer">
            {saving ? "সেভ হচ্ছে..." : "প্রিন্ট লেআউট সেভ করুন"}
          </button>
        </div>

        {/* Live Preview (Font Style + Font Scale reactive) */}
        <div className="lg:col-span-5 bg-slate-200/70 border border-slate-300 rounded-2xl p-4 flex flex-col items-center">
          <p className="text-xs font-bold text-slate-700 mb-3">লাইভ প্রিভিউ ({previewSize} • {layout.fontScale.toFixed(2)}x)</p>
          <div
            className="relative overflow-hidden bg-white text-slate-900 p-4 rounded-xl shadow-md w-full max-w-[340px]"
            style={{
              border: `2px ${layout.borderStyle} ${layout.accentColor}`,
              fontFamily: fontMeta.cssFamily,
              fontSize: `${Math.round(13 * layout.fontScale)}px`,
            }}
          >
            {layout.showWatermark && (
              <div
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 -rotate-22 select-none"
                style={{ opacity: layout.watermarkOpacity }}
              >
                {(layout.watermarkMode === "image" || layout.watermarkMode === "both") && layout.watermarkImageUrl && (
                  <img src={layout.watermarkImageUrl} alt="wm" className="max-h-24 object-contain" />
                )}
                {(layout.watermarkMode === "text" || layout.watermarkMode === "both") && layout.watermarkText && (
                  <span className="font-extrabold" style={{ color: layout.accentColor, fontSize: `${Math.round(28 * layout.fontScale)}px` }}>
                    {layout.watermarkText}
                  </span>
                )}
              </div>
            )}
            <div className="relative z-10 space-y-2 text-center">
              {layout.showLogo && layout.logoUrl && (
                <img src={layout.logoUrl} alt="logo" className="h-8 mx-auto object-contain" />
              )}
              <p className="font-extrabold" style={{ color: layout.accentColor, fontSize: `${Math.round(15 * layout.fontScale)}px` }}>
                {layout.headerTitle}
              </p>
              <p className="text-slate-600" style={{ fontSize: `${Math.round(11 * layout.fontScale)}px` }}>
                {layout.candidateLine}
              </p>
              {layout.slogan && (
                <p className="font-bold" style={{ color: layout.accentColor, fontSize: `${Math.round(11 * layout.fontScale)}px` }}>
                  {layout.slogan}
                </p>
              )}
              {layout.showSerialBadge && layout.visibleFields.serial_no && (
                <p className="font-extrabold py-1" style={{ color: layout.accentColor, fontSize: `${Math.round(17 * layout.fontScale)}px` }}>
                  {layout.fieldLabels.serial_no}: {sampleVoter.serial_no}
                </p>
              )}
              <div className="text-left divide-y divide-dotted divide-slate-200">
                {layout.fieldOrder.filter(k => k !== "serial_no" && layout.visibleFields[k]).map(k => (
                  <div key={k} className="flex justify-between py-1 gap-2">
                    <span className="text-slate-500">{layout.fieldLabels[k]}</span>
                    <span className="font-bold text-right">{(sampleVoter as any)[k] || "-"}</span>
                  </div>
                ))}
              </div>
              {layout.showFooter && (
                <p className="text-slate-500 pt-2 border-t border-dashed border-slate-300" style={{ fontSize: `${Math.round(10.5 * layout.fontScale)}px` }}>
                  {layout.electionDateText}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DialogModal({ dialog, onClose }: { dialog: DialogState; onClose: () => void }) {
  const [value, setValue] = useState(dialog.defaultValue || "");
  const styles: Record<string, { icon: string; grad: string; btn: string }> = {
    info: { icon: "ℹ", grad: "from-sky-500 to-sky-700", btn: "bg-sky-600 hover:bg-sky-700" },
    success: { icon: "✓", grad: "from-emerald-500 to-emerald-700", btn: "bg-emerald-600 hover:bg-emerald-700" },
    warning: { icon: "⚠", grad: "from-amber-500 to-amber-600", btn: "bg-amber-600 hover:bg-amber-700" },
    error: { icon: "✕", grad: "from-rose-500 to-rose-700", btn: "bg-rose-600 hover:bg-rose-700" },
    danger: { icon: "⚠", grad: "from-rose-600 to-rose-800", btn: "bg-rose-600 hover:bg-rose-700" },
  };
  const v = styles[dialog.variant || "info"];
  return (
    <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className={`bg-gradient-to-br ${v.grad} text-white p-5`}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center text-2xl font-bold">{v.icon}</div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-base">{dialog.title || (dialog.type === "confirm" ? "নিশ্চিত করুন" : dialog.type === "prompt" ? "তথ্য দিন" : "বার্তা")}</p>
            </div>
          </div>
        </div>
        <div className="p-5">
          <p className="text-sm text-slate-700 leading-relaxed break-words whitespace-pre-line">{dialog.message}</p>
          {dialog.type === "prompt" && (
            <input autoFocus value={value} onChange={e => setValue(e.target.value)} placeholder={dialog.placeholder || "লিখুন..."} className="w-full mt-4 bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-600" />
          )}
          <div className="flex gap-2 mt-5">
            {dialog.type !== "alert" && (
              <button onClick={() => { onClose(); dialog.onCancel?.(); }} className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition">বাতিল</button>
            )}
            <button onClick={() => { onClose(); dialog.onOk?.(dialog.type === "prompt" ? value : undefined); }} className={`flex-1 py-2.5 rounded-xl text-white font-bold text-sm transition ${v.btn}`}>{dialog.type === "confirm" ? "হ্যাঁ" : "ঠিক আছে"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  const colors: Record<string, string> = {
    emerald: "from-emerald-500 to-emerald-700",
    sky: "from-sky-500 to-sky-700",
    amber: "from-amber-500 to-amber-600",
    violet: "from-violet-500 to-violet-700",
  };
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm">
      <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${colors[color] || colors.emerald} mb-2`} />
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="text-base font-bold text-slate-900 mt-0.5 break-words">{value}</p>
    </div>
  );
}

function InfoBox({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
      <p className="text-[10px] text-slate-500 font-semibold">{label}</p>
      <p className="text-xs font-bold text-slate-800 mt-0.5 break-words">{value || "-"}</p>
    </div>
  );
}

function Donut({ given, remaining }: { given: number; remaining: number }) {
  const total = given + remaining || 1;
  const pct = given / total;
  const r = 34; const c = 2 * Math.PI * r; const dash = c * pct;
  return (
    <svg viewBox="0 0 90 90" className="w-24 h-24 shrink-0">
      <circle cx="45" cy="45" r={r} fill="none" stroke="#E2E8F0" strokeWidth="10" />
      <circle cx="45" cy="45" r={r} fill="none" stroke="#059669" strokeWidth="10" strokeDasharray={`${dash} ${c - dash}`} strokeLinecap="round" transform="rotate(-90 45 45)" />
      <text x="45" y="48" textAnchor="middle" className="fill-slate-800" style={{ fontSize: "14px", fontWeight: 700 }}>{Math.round(pct * 100)}%</text>
    </svg>
  );
}
