"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { parseVoterExcel, strictMatch, toBn, printVoterSlip } from "@/lib/voter-utils";

/* ---------- Icons (inline SVG, no emoji) ---------- */
const Icon = {
  Search: () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  ),
  Upload: () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 16V4m0 0-4 4m4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 16v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2" strokeLinecap="round" />
    </svg>
  ),
  Users: () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="9" cy="7" r="4" /><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" strokeLinecap="round" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0-3-3.85" strokeLinecap="round" />
    </svg>
  ),
  Trash: () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" strokeLinecap="round" />
    </svg>
  ),
  Print: () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  ),
  X: () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
    </svg>
  ),
  Check: () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Logout: () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Arrow: () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Back: () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M19 12H5m6-6-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

interface Voter {
  id: string;
  serial_no: string;
  name: string;
  gender: "male" | "female";
  father_husband_name: string;
  mother_name: string;
  occupation: string;
  birth_date: string;
  age: number | null;
  address_full: string;
  area_id: string;
  ward_name: string;
  family_id: string;
  upload_id?: string;
}

interface Upload {
  id: string;
  filename: string;
  area_id: string;
  gender: string;
  row_count: number;
  uploaded_by: string;
  uploaded_at: string;
}

export default function DashboardPage() {
  const [userProfile, setUserProfile] = useState<any>(null);
  const [areas, setAreas] = useState<any[]>([]);
  const [voters, setVoters] = useState<Voter[]>([]);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState<"search" | "upload" | "users" | "requests">("search");

  // Search
  const [query, setQuery] = useState("");
  const [genderFilter, setGenderFilter] = useState<"all" | "male" | "female">("all");
  const [searchAreaId, setSearchAreaId] = useState<string>("all");
  const [searched, setSearched] = useState(false);
  const [searchResults, setSearchResults] = useState<{ voter: Voter; score: number }[]>([]);
  const [todaySearchCount, setTodaySearchCount] = useState(0);
  const [selectedVoter, setSelectedVoter] = useState<Voter | null>(null);

  // Admin upload
  const [uploadAreaId, setUploadAreaId] = useState("");
  const [uploadGender, setUploadGender] = useState<"male" | "female">("male");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Admin users & requests
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [managerAreas, setManagerAreas] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);

  const role = userProfile?.role || "user";
  const isAdmin = role === "admin";
  const isManager = role === "manager";
  const canSearch = isAdmin || isManager;

  const areaMap = useMemo(() => {
    const m: Record<string, string> = {};
    areas.forEach(a => (m[a.id] = a.name));
    return m;
  }, [areas]);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { setLoading(false); return; }

      const { data: profile } = await supabase.from("users").select("*").eq("id", session.user.id).single();
      setUserProfile(profile);

      const { data: areaList } = await supabase.from("areas").select("*");
      setAreas(areaList || []);
      if (areaList?.[0]) setUploadAreaId(areaList[0].id);

      await Promise.all([
        loadVoters(),
        loadSearchLogs(session.user.id),
        loadUploads(),
      ]);
      setLoading(false);
    })();
  }, []);

  async function loadVoters() {
    const { data, error } = await supabase
      .from("voters")
      .select("id,serial_no,name,gender,father_husband_name,mother_name,occupation,birth_date,age,address_full,area_id,ward_name,family_id,upload_id")
      .eq("is_deleted", false)
      .order("serial_no", { ascending: true });
    if (!error && data) {
      setVoters(data as Voter[]);
      try { localStorage.setItem("bonbheti_voters_cache", JSON.stringify(data)); } catch {}
    } else {
      try {
        const cached = localStorage.getItem("bonbheti_voters_cache");
        if (cached) setVoters(JSON.parse(cached));
      } catch {}
    }
  }

  async function loadSearchLogs(userId: string) {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const { count } = await supabase
      .from("search_logs")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", start.toISOString());
    setTodaySearchCount(count || 0);
  }

  async function loadUploads() {
    const { data } = await supabase
      .from("uploads")
      .select("*")
      .order("uploaded_at", { ascending: false });
    setUploads((data as Upload[]) || []);
  }

  async function loadAdminData() {
    const [{ data: u }, { data: ma }, { data: rq }] = await Promise.all([
      supabase.from("users").select("*").order("created_at", { ascending: false }),
      supabase.from("manager_areas").select("*"),
      supabase.from("delete_requests").select("*").order("created_at", { ascending: false }),
    ]);
    setAllUsers(u || []);
    setManagerAreas(ma || []);
    setRequests(rq || []);
  }

  useEffect(() => {
    if (isAdmin && (tab === "users" || tab === "requests")) loadAdminData();
  }, [isAdmin, tab]);

  async function handleSearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const q = query.trim();
    if (q.length < 2) { alert("অন্তত ২ অক্ষরের নাম লিখুন"); return; }

    if (!isAdmin && todaySearchCount >= 5) {
      alert("আজকের সার্চ লিমিট (৫টি) শেষ। রাত ১২টায় রিসেট হবে।");
      return;
    }

    let pool = voters;
    if (searchAreaId !== "all") pool = pool.filter(v => v.area_id === searchAreaId);
    if (genderFilter !== "all") pool = pool.filter(v => v.gender === genderFilter);

    const scored = pool
      .map(v => {
        const sName = strictMatch(q, v.name);
        const sFather = strictMatch(q, v.father_husband_name);
        const sMother = strictMatch(q, v.mother_name);
        const sSerial = strictMatch(q, v.serial_no);
        const score = Math.max(sName, sFather * 0.95, sMother * 0.9, sSerial);
        return { voter: v, score };
      })
      .filter(x => x.score >= 70)
      .sort((a, b) => b.score - a.score);

    const maxResults = isAdmin ? 30 : 5;
    const finalList = scored.slice(0, maxResults);

    setSearchResults(finalList);
    setSearched(true);

    if (!isAdmin && userProfile?.id) {
      await supabase.from("search_logs").insert({
        user_id: userProfile.id,
        query: q,
        result_count: finalList.length,
      });
      setTodaySearchCount(c => c + 1);
    }
  }

  const familyMembers = useMemo(() => {
    if (!selectedVoter) return [];
    return voters.filter(
      v =>
        v.id !== selectedVoter.id &&
        ((selectedVoter.family_id && v.family_id === selectedVoter.family_id) ||
          (v.father_husband_name &&
            v.father_husband_name === selectedVoter.father_husband_name &&
            v.mother_name === selectedVoter.mother_name))
    );
  }, [selectedVoter, voters]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !uploadAreaId) return;
    setUploading(true);
    setUploadMsg("ফাইল পড়া হচ্ছে...");

    try {
      // 1. Insert upload record first
      const { data: upData, error: upErr } = await supabase
        .from("uploads")
        .insert({
          filename: file.name,
          area_id: uploadAreaId,
          gender: uploadGender,
          row_count: 0,
          uploaded_by: userProfile?.id,
        })
        .select("id")
        .single();
      if (upErr) throw upErr;
      const uploadId = upData.id;

      // 2. Parse Excel with upload_id
      const parsed = await parseVoterExcel(file, uploadAreaId, uploadGender, uploadId);
      if (!parsed.length) {
        await supabase.from("uploads").delete().eq("id", uploadId);
        setUploadMsg("কোনো সক্রিয় ভোটার পাওয়া যায়নি।");
        setUploading(false);
        return;
      }

      setUploadMsg(`${parsed.length} জন পাওয়া গেছে — ডাটাবেজে সেভ হচ্ছে...`);

      // 3. Insert in chunks
      for (let i = 0; i < parsed.length; i += 100) {
        const chunk = parsed.slice(i, i + 100);
        await supabase.from("voters").upsert(chunk, {
          onConflict: "area_id,gender,voter_no",
          ignoreDuplicates: true,
        });
      }

      // 4. Update row_count with actual inserted count
      const { count } = await supabase
        .from("voters")
        .select("*", { count: "exact", head: true })
        .eq("upload_id", uploadId);
      await supabase.from("uploads").update({ row_count: count || 0 }).eq("id", uploadId);

      setUploadMsg(`সফল — ${count || 0} জন ভোটার আপলোড হয়েছে।`);
      await Promise.all([loadVoters(), loadUploads()]);
    } catch (err: any) {
      setUploadMsg("সমস্যা: " + (err?.message || "আপলোড ব্যর্থ"));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDeleteUpload(u: Upload) {
    if (!confirm(`"${u.filename}" (${u.row_count} জন) ডিলিট করবেন?`)) return;
    setDeletingId(u.id);
    try {
      const { error } = await supabase.from("uploads").delete().eq("id", u.id);
      if (error) throw error;
      await Promise.all([loadVoters(), loadUploads()]);
    } catch (err: any) {
      alert("ডিলিট ব্যর্থ: " + err.message);
    } finally {
      setDeletingId(null);
    }
  }

  async function updateUserRole(userId: string, newRole: string) {
    await supabase.from("users").update({ role: newRole }).eq("id", userId);
    loadAdminData();
  }

  async function toggleManagerArea(managerId: string, areaId: string) {
    const exists = managerAreas.find(m => m.manager_id === managerId && m.area_id === areaId);
    if (exists) await supabase.from("manager_areas").delete().eq("id", exists.id);
    else await supabase.from("manager_areas").insert({ manager_id: managerId, area_id: areaId });
    loadAdminData();
  }

  async function handleRequest(req: any, approve: boolean) {
    await supabase.from("delete_requests").update({
      status: approve ? "approved" : "rejected",
      reviewed_by: userProfile?.id,
      reviewed_at: new Date().toISOString(),
    }).eq("id", req.id);
    if (approve) await supabase.from("voters").update({ is_deleted: true }).eq("id", req.voter_id);
    loadAdminData();
    loadVoters();
  }

  async function requestDelete(voterId: string) {
    const reason = prompt("ডিলিট করার কারণ লিখুন:");
    if (!reason) return;
    await supabase.from("delete_requests").insert({
      voter_id: voterId,
      requested_by: userProfile?.id,
      reason,
    });
    alert("ডিলিট রিকোয়েস্ট অ্যাডমিনের কাছে পাঠানো হয়েছে।");
  }

  async function saveVoterEdit(v: Voter) {
    await supabase.from("voters").update({
      name: v.name,
      father_husband_name: v.father_husband_name,
      mother_name: v.mother_name,
      occupation: v.occupation,
      birth_date: v.birth_date,
      ward_name: v.ward_name,
      address_full: v.address_full,
    }).eq("id", v.id);
    setSelectedVoter(null);
    loadVoters();
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0E1A] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-500">লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="min-h-screen bg-[#0A0E1A] text-white flex flex-col items-center justify-center p-4 gap-4">
        <p className="text-sm text-slate-300">প্রথমে লগইন করুন</p>
        <Link href="/" className="bg-emerald-600 hover:bg-emerald-500 px-5 py-2 rounded-lg text-sm font-medium">
          হোমে ফিরুন
        </Link>
      </div>
    );
  }

  const pendingRequests = requests.filter(r => r.status === "pending").length;

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-slate-200 pb-24">
      {/* Topbar */}
      <header className="sticky top-0 z-40 bg-[#0A0E1A]/95 border-b border-slate-800/70">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-slate-400 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-slate-800">
              <Icon.Back />
            </Link>
            <div className="border-l border-slate-800 pl-3">
              <p className="text-sm font-medium text-white leading-tight">{userProfile.name || userProfile.email}</p>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">{role}</p>
            </div>
          </div>
          <button
            onClick={async () => { await supabase.auth.signOut(); window.location.href = "/"; }}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-rose-400 transition-colors px-2.5 py-1.5 rounded-lg hover:bg-slate-800/60"
          >
            <Icon.Logout />
            লগ আউট
          </button>
        </div>
      </header>

      {/* Tabs — underline style, no emoji */}
      {canSearch && (
        <div className="border-b border-slate-800/70 bg-[#0A0E1A]">
          <div className="max-w-5xl mx-auto px-4 flex gap-1 overflow-x-auto">
            <TabBtn active={tab === "search"} onClick={() => setTab("search")}>ভোটার সার্চ</TabBtn>
            {isAdmin && (
              <>
                <TabBtn active={tab === "upload"} onClick={() => setTab("upload")}>এক্সেল আপলোড</TabBtn>
                <TabBtn active={tab === "users"} onClick={() => setTab("users")}>ইউজার ও এলাকা</TabBtn>
                <TabBtn active={tab === "requests"} onClick={() => setTab("requests")}>
                  ডিলিট রিকোয়েস্ট
                  {pendingRequests > 0 && (
                    <span className="ml-1.5 text-[10px] bg-rose-500/20 text-rose-400 px-1.5 py-0.5 rounded-full font-semibold">
                      {toBn(pendingRequests)}
                    </span>
                  )}
                </TabBtn>
              </>
            )}
          </div>
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 py-6">
        {/* ================= SEARCH ================= */}
        {tab === "search" && canSearch && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-lg font-semibold text-white">ভোটার অনুসন্ধান</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  মোট {toBn(voters.length)} জন ভোটার • বাংলা বা বাংলিশে লিখুন
                </p>
              </div>
              {!isAdmin && (
                <div className="text-[11px] bg-slate-800/60 border border-slate-700/60 px-2.5 py-1 rounded-md text-slate-400 shrink-0">
                  আজ বাকি <span className="text-emerald-400 font-semibold">{toBn(Math.max(0, 5 - todaySearchCount))}/৫</span>
                </div>
              )}
            </div>

            <form onSubmit={handleSearch} className="bg-slate-900/60 border border-slate-800/70 rounded-lg p-4 space-y-3">
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                    <Icon.Search />
                  </span>
                  <input
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="নাম, পিতা/স্বামী, মাতা, ক্রমিক..."
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-md pl-9 pr-3 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 transition-all"
                  />
                </div>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-md font-medium text-sm transition-colors shrink-0"
                >
                  খুঁজুন
                </button>
              </div>

              {/* Filters row */}
              <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                <span className="text-slate-500">এলাকা:</span>
                <select
                  value={searchAreaId}
                  onChange={e => setSearchAreaId(e.target.value)}
                  className="bg-slate-950/60 border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-300 text-xs focus:outline-none focus:border-emerald-500/60"
                >
                  <option value="all" className="bg-slate-900">সব এলাকা</option>
                  {areas.map(a => (
                    <option key={a.id} value={a.id} className="bg-slate-900">{a.name}</option>
                  ))}
                </select>
                <span className="text-slate-500 ml-2">লিঙ্গ:</span>
                {[{ k: "all", label: "সব" }, { k: "male", label: "পুরুষ" }, { k: "female", label: "মহিলা" }].map(x => (
                  <button
                    type="button"
                    key={x.k}
                    onClick={() => setGenderFilter(x.k as any)}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      genderFilter === x.k
                        ? "bg-emerald-600 text-white font-medium"
                        : "bg-slate-950/60 border border-slate-800 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {x.label}
                  </button>
                ))}
              </div>
            </form>

            {searched && (
              <div>
                <p className="text-xs text-slate-500 mb-3">
                  {searchResults.length === 0
                    ? "কোনো মিল পাওয়া যায়নি। বানান যাচাই করুন অথবা আরও নির্দিষ্ট করে লিখুন।"
                    : `${toBn(searchResults.length)}টি ফলাফল পাওয়া গেছে`}
                </p>
                <div className="space-y-2">
                  {searchResults.map(({ voter: v, score }) => {
                    const badge = score >= 95 ? "হুবহু মিল" : score >= 80 ? "সঠিক মিল" : "কাছাকাছি";
                    const badgeCls = score >= 95
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                      : score >= 80
                      ? "bg-sky-500/15 text-sky-400 border-sky-500/30"
                      : "bg-amber-500/15 text-amber-400 border-amber-500/30";
                    return (
                      <button
                        key={v.id}
                        onClick={() => setSelectedVoter(v)}
                        className="w-full text-left bg-slate-900/60 border border-slate-800/70 hover:border-emerald-500/40 hover:bg-slate-900 rounded-lg p-3.5 transition-all group"
                      >
                        <div className="flex justify-between items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white truncate">{v.name}</p>
                            <p className="text-[11px] text-slate-500 mt-1 truncate">
                              পিতা/স্বামী: {v.father_husband_name || "-"}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              মাতা: {v.mother_name || "-"}
                            </p>
                            <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-500">
                              <span className="px-1.5 py-0.5 bg-slate-800 rounded">ক্রমিক {toBn(v.serial_no)}</span>
                              <span className="px-1.5 py-0.5 bg-slate-800 rounded">{v.ward_name}</span>
                              <span className="px-1.5 py-0.5 bg-slate-800 rounded">{v.gender === "male" ? "পুরুষ" : "মহিলা"}</span>
                              <span className="px-1.5 py-0.5 bg-slate-800 rounded">{areaMap[v.area_id] || "-"}</span>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-2 shrink-0">
                            <span className={`text-[10px] px-2 py-0.5 rounded-md border font-medium ${badgeCls}`}>
                              {badge}
                            </span>
                            <span className="text-slate-600 group-hover:text-emerald-400 transition-colors">
                              <Icon.Arrow />
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= UPLOAD ================= */}
        {tab === "upload" && isAdmin && (
          <div className="space-y-6">
            {/* Upload form */}
            <div>
              <h1 className="text-lg font-semibold text-white">এক্সেল আপলোড</h1>
              <p className="text-xs text-slate-500 mt-0.5">বনভেটি ভোটার তালিকা আপলোড করুন (শুধু অ্যাডমিন)</p>
            </div>

            <div className="bg-slate-900/60 border border-slate-800/70 rounded-lg p-5 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 mb-1.5 block">এলাকা</label>
                  <select
                    value={uploadAreaId}
                    onChange={e => setUploadAreaId(e.target.value)}
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-md px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500/60"
                  >
                    {areas.map(a => (
                      <option key={a.id} value={a.id} className="bg-slate-900">{a.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1.5 block">লিঙ্গ</label>
                  <select
                    value={uploadGender}
                    onChange={e => setUploadGender(e.target.value as any)}
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-md px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500/60"
                  >
                    <option value="male" className="bg-slate-900">পুরুষ</option>
                    <option value="female" className="bg-slate-900">মহিলা</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 mb-1.5 block">Excel ফাইল (.xlsx)</label>
                <label className={`flex items-center justify-center gap-2 border border-dashed border-slate-700 hover:border-emerald-500/50 hover:bg-emerald-500/5 rounded-md py-6 cursor-pointer transition-all ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
                  <Icon.Upload />
                  <span className="text-sm text-slate-300">{uploading ? "প্রসেস হচ্ছে..." : "ফাইল নির্বাচন করুন"}</span>
                  <input type="file" accept=".xlsx,.xls" disabled={uploading} onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              {uploadMsg && (
                <div className="bg-slate-950/60 border border-slate-800 rounded-md p-3 text-xs text-slate-300">
                  {uploadMsg}
                </div>
              )}
            </div>

            {/* Upload history */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-white">আপলোড হিস্ট্রি</h2>
                <span className="text-xs text-slate-500">{toBn(uploads.length)}টি আপলোড</span>
              </div>

              {uploads.length === 0 ? (
                <div className="bg-slate-900/60 border border-slate-800/70 rounded-lg p-8 text-center text-xs text-slate-500">
                  এখনো কোনো ফাইল আপলোড হয়নি
                </div>
              ) : (
                <div className="space-y-2">
                  {uploads.map(u => (
                    <div key={u.id} className="bg-slate-900/60 border border-slate-800/70 rounded-lg p-3.5 flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{u.filename}</p>
                        <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-500">
                          <span className="px-1.5 py-0.5 bg-slate-800 rounded">{areaMap[u.area_id] || "?"}</span>
                          <span className="px-1.5 py-0.5 bg-slate-800 rounded">{u.gender === "male" ? "পুরুষ" : "মহিলা"}</span>
                          <span className="text-emerald-400 font-medium">{toBn(u.row_count)} জন</span>
                          <span>{new Date(u.uploaded_at).toLocaleDateString("bn-BD")}</span>
                        </div>
                      </div>
                      <button
                        disabled={deletingId === u.id}
                        onClick={() => handleDeleteUpload(u)}
                        className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition-colors shrink-0"
                        title="আপলোড ও সব ভোটার ডিলিট করুন"
                      >
                        {deletingId === u.id ? (
                          <div className="w-4 h-4 border-2 border-rose-400 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Icon.Trash />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= USERS ================= */}
        {tab === "users" && isAdmin && (
          <div className="space-y-5">
            <div>
              <h1 className="text-lg font-semibold text-white">ইউজার ও ম্যানেজার এলাকা</h1>
              <p className="text-xs text-slate-500 mt-0.5">রোল পরিবর্তন করুন এবং ম্যানেজারকে এলাকা দিন</p>
            </div>

            <div className="space-y-2">
              {allUsers.map(u => (
                <div key={u.id} className="bg-slate-900/60 border border-slate-800/70 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">{u.name || "নামহীন"}</p>
                      <p className="text-xs text-slate-500 truncate">{u.email}</p>
                    </div>
                    <select
                      value={u.role}
                      onChange={e => updateUserRole(u.id, e.target.value)}
                      className="bg-slate-950/60 border border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-white font-medium focus:outline-none focus:border-emerald-500/60"
                    >
                      <option value="user" className="bg-slate-900">ইউজার</option>
                      <option value="manager" className="bg-slate-900">ম্যানেজার</option>
                      <option value="admin" className="bg-slate-900">অ্যাডমিন</option>
                    </select>
                  </div>
                  {u.role === "manager" && (
                    <div className="pt-3 border-t border-slate-800/70">
                      <p className="text-[11px] text-slate-500 mb-2">এলাকা অ্যাসাইন করুন:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {areas.map(a => {
                          const active = managerAreas.some(m => m.manager_id === u.id && m.area_id === a.id);
                          return (
                            <button
                              key={a.id}
                              onClick={() => toggleManagerArea(u.id, a.id)}
                              className={`text-[11px] px-2.5 py-1 rounded-md font-medium transition-colors ${
                                active
                                  ? "bg-emerald-600 text-white"
                                  : "bg-slate-950/60 border border-slate-800 text-slate-400 hover:text-slate-200"
                              }`}
                            >
                              {a.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= REQUESTS ================= */}
        {tab === "requests" && isAdmin && (
          <div className="space-y-5">
            <div>
              <h1 className="text-lg font-semibold text-white">ডিলিট রিকোয়েস্ট</h1>
              <p className="text-xs text-slate-500 mt-0.5">ম্যানেজারদের পাঠানো রিকোয়েস্ট</p>
            </div>

            {requests.length === 0 ? (
              <div className="bg-slate-900/60 border border-slate-800/70 rounded-lg p-8 text-center text-xs text-slate-500">
                কোনো রিকোয়েস্ট নেই
              </div>
            ) : (
              <div className="space-y-2">
                {requests.map(req => (
                  <div key={req.id} className="bg-slate-900/60 border border-slate-800/70 rounded-lg p-4">
                    <div className="flex justify-between items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-500">ভোটার আইডি {req.voter_id.slice(0, 8)}...</p>
                        <p className="text-sm text-slate-300 mt-1.5">{req.reason}</p>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-md font-medium shrink-0 ${
                        req.status === "pending"
                          ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                          : req.status === "approved"
                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                          : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                      }`}>
                        {req.status === "pending" ? "অপেক্ষমাণ" : req.status === "approved" ? "অনুমোদিত" : "প্রত্যাখ্যাত"}
                      </span>
                    </div>
                    {req.status === "pending" && (
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={() => handleRequest(req, true)}
                          className="flex-1 bg-emerald-600 hover:bg-emerald-500 py-2 rounded-md text-xs font-medium text-white transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Icon.Check /> অনুমোদন
                        </button>
                        <button
                          onClick={() => handleRequest(req, false)}
                          className="flex-1 bg-slate-800 hover:bg-slate-700 py-2 rounded-md text-xs font-medium text-slate-300 transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Icon.X /> প্রত্যাখ্যান
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {role === "user" && (
          <div className="bg-slate-900/60 border border-slate-800/70 rounded-lg p-8 text-center">
            <p className="text-sm font-medium text-white">আপনার রোল এখনো User</p>
            <p className="text-xs text-slate-500 mt-2">
              অ্যাডমিন আপনাকে Manager বা Admin রোল দিলে ভোটার সার্চ দেখতে পাবেন।
            </p>
          </div>
        )}
      </main>

      {/* ================= VOTER DETAIL MODAL ================= */}
      {selectedVoter && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center">
          <div className="w-full max-w-lg bg-[#0D1220] border border-slate-800 rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-[#0D1220] border-b border-slate-800 p-4 flex justify-between items-start">
              <div>
                <p className="text-lg font-semibold text-white">{selectedVoter.name}</p>
                <p className="text-xs text-emerald-400 mt-0.5">
                  ক্রমিক {toBn(selectedVoter.serial_no)} • {selectedVoter.gender === "male" ? "পুরুষ" : "মহিলা"}
                </p>
              </div>
              <button
                onClick={() => setSelectedVoter(null)}
                className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
              >
                <Icon.X />
              </button>
            </div>

            <div className="p-4 space-y-5">
              {/* Info grid */}
              <div className="grid grid-cols-2 gap-2 text-sm">
                <Field label="পিতা/স্বামী" value={selectedVoter.father_husband_name} />
                <Field label="মাতা" value={selectedVoter.mother_name} />
                <Field label="পেশা" value={selectedVoter.occupation} />
                <Field label="জন্ম তারিখ" value={selectedVoter.birth_date} />
                <Field label="পাড়া" value={selectedVoter.ward_name} />
                <Field label="এলাকা" value={areaMap[selectedVoter.area_id] || "-"} />
                <div className="col-span-2">
                  <Field label="ঠিকানা" value={selectedVoter.address_full} />
                </div>
              </div>

              {/* Print */}
              <div>
                <p className="text-xs text-slate-400 mb-2">স্লিপ প্রিন্ট করুন (ভোটার নং ছাড়া)</p>
                <div className="flex gap-2">
                  {(["58mm", "80mm", "A4"] as const).map(sz => (
                    <button
                      key={sz}
                      onClick={() => printVoterSlip(selectedVoter, sz)}
                      className="flex-1 bg-slate-800 hover:bg-emerald-600 py-2.5 rounded-md text-xs font-medium text-white transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Icon.Print /> {sz === "A4" ? "A4" : sz === "58mm" ? "৫৮মিমি" : "৮০মিমি"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Family */}
              <div className="pt-4 border-t border-slate-800">
                <p className="text-xs text-slate-400 mb-2">
                  পরিবারের সদস্য ({toBn(familyMembers.length)} জন)
                </p>
                {familyMembers.length === 0 ? (
                  <p className="text-xs text-slate-600">একই পরিবারের অন্য সদস্য পাওয়া যায়নি</p>
                ) : (
                  <div className="space-y-1.5">
                    {familyMembers.map(fm => (
                      <button
                        key={fm.id}
                        onClick={() => setSelectedVoter(fm)}
                        className="w-full text-left bg-slate-900/60 hover:bg-slate-800 border border-slate-800 rounded-md p-2.5 flex justify-between items-center text-xs transition-colors"
                      >
                        <div>
                          <p className="font-medium text-white">{fm.name}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            {fm.gender === "male" ? "পুরুষ" : "মহিলা"} • ক্রমিক {toBn(fm.serial_no)}
                          </p>
                        </div>
                        <span className="text-emerald-400"><Icon.Arrow /></span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-slate-800 flex gap-2">
                {isAdmin && (
                  <button
                    onClick={() => {
                      const newName = prompt("নতুন নাম:", selectedVoter.name);
                      if (newName) saveVoterEdit({ ...selectedVoter, name: newName });
                    }}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 py-2 rounded-md text-xs font-medium text-slate-300 transition-colors"
                  >
                    নাম এডিট
                  </button>
                )}
                {isManager && (
                  <button
                    onClick={() => requestDelete(selectedVoter.id)}
                    className="flex-1 bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 py-2 rounded-md text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Icon.Trash /> ডিলিট রিকোয়েস্ট
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap ${
        active ? "border-emerald-500 text-white" : "border-transparent text-slate-400 hover:text-slate-200"
      }`}
    >
      {children}
    </button>
  );
}

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="bg-slate-900/60 border border-slate-800/70 rounded-md p-2.5">
      <p className="text-[10px] text-slate-500">{label}</p>
      <p className="text-sm font-medium text-white mt-0.5">{value || "-"}</p>
    </div>
  );
}
