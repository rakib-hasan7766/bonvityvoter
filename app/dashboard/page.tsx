"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  parseVoterExcel,
  refineFamilyIds,
  fuzzyScore,
  toBn,
  printVoterSlip,
} from "@/lib/voter-utils";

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
  is_deleted: boolean;
}

export default function DashboardPage() {
  const [userProfile, setUserProfile] = useState<any>(null);
  const [areas, setAreas] = useState<any[]>([]);
  const [voters, setVoters] = useState<Voter[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"search" | "admin-upload" | "admin-users" | "admin-requests">("search");

  // Search states
  const [query, setQuery] = useState("");
  const [genderFilter, setGenderFilter] = useState<"all" | "male" | "female">("all");
  const [searched, setSearched] = useState(false);
  const [searchResults, setSearchResults] = useState<Voter[]>([]);
  const [todaySearchCount, setTodaySearchCount] = useState(0);
  const [selectedVoter, setSelectedVoter] = useState<Voter | null>(null);

  // Admin Upload
  const [uploadAreaId, setUploadAreaId] = useState("");
  const [uploadGender, setUploadGender] = useState<"male" | "female">("male");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");

  // Admin Users & Requests
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [managerAreas, setManagerAreas] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [myAreaIds, setMyAreaIds] = useState<string[]>([]);

  const role = userProfile?.role || "user";
  const isAdmin = role === "admin";
  const isManager = role === "manager";

  // Load session & initial data
  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("*")
        .eq("id", session.user.id)
        .single();
      setUserProfile(profile);

      const { data: areaList } = await supabase.from("areas").select("*");
      setAreas(areaList || []);
      if (areaList?.[0]) setUploadAreaId(areaList[0].id);

      if (profile?.role === "manager") {
        const { data: ma } = await supabase
          .from("manager_areas")
          .select("area_id")
          .eq("manager_id", session.user.id);
        const ids = (ma || []).map((x: any) => x.area_id);
        setMyAreaIds(ids);
      }

      await loadVoters(profile?.role, session.user.id);
      await loadSearchLogs(session.user.id);
      setLoading(false);
    })();
  }, []);

  async function loadVoters(roleArg?: string, userId?: string) {
    let q = supabase
      .from("voters")
      .select(
        "id,serial_no,name,gender,father_husband_name,mother_name,occupation,birth_date,age,address_full,area_id,ward_name,family_id,is_deleted"
      )
      .eq("is_deleted", false)
      .order("serial_no", { ascending: true });

    const { data, error } = await q;
    if (!error && data) {
      const refined = refineFamilyIds(data);
      setVoters(refined as Voter[]);
      try {
        localStorage.setItem("bonbheti_voters_cache", JSON.stringify(refined));
      } catch {}
    } else {
      // Fallback offline cache
      try {
        const cached = localStorage.getItem("bonbheti_voters_cache");
        if (cached) setVoters(JSON.parse(cached));
      } catch {}
    }
  }

  async function loadSearchLogs(userId: string) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const { count } = await supabase
      .from("search_logs")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", start.toISOString());
    setTodaySearchCount(count || 0);
  }

  async function handleSearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const q = query.trim();
    if (!q) return;

    const limitReached = !isAdmin && todaySearchCount >= 5;
    if (limitReached) {
      alert("আজকের সার্চ লিমিট (৫টি) শেষ! রাত ১২টায় রিসেট হবে।");
      return;
    }

    const scored = voters
      .map(v => {
        const s1 = fuzzyScore(q, v.name);
        const s2 = fuzzyScore(q, v.father_husband_name);
        const s3 = fuzzyScore(q, v.mother_name);
        const s4 = fuzzyScore(q, v.serial_no);
        const s5 = fuzzyScore(q, v.ward_name);
        const score = Math.max(s1 * 1.1, s2 * 0.95, s3 * 0.9, s4, s5 * 0.7);
        return { voter: v, score, exact: s1 >= 95 };
      })
      .filter(x => x.score >= 50 && (genderFilter === "all" || x.voter.gender === genderFilter))
      .sort((a, b) => b.score - a.score);

    const maxResults = isAdmin ? 30 : 5;
    const finalList = scored.slice(0, maxResults).map(x => x.voter);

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

  // Family members for selected voter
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

  // Admin: Excel Upload
  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !uploadAreaId) return;
    setUploading(true);
    setUploadMsg("ফাইল পড়া হচ্ছে...");
    try {
      const parsed = await parseVoterExcel(file, uploadAreaId, uploadGender);
      if (!parsed.length) {
        setUploadMsg("কোনো সক্রিয় ভোটার পাওয়া যায়নি।");
        setUploading(false);
        return;
      }
      setUploadMsg(`${parsed.length} জন ভোটার পাওয়া গেছে — ডাটাবেজে সেভ হচ্ছে...`);

      // insert in chunks of 100 with ignoreDuplicates
      let inserted = 0;
      for (let i = 0; i < parsed.length; i += 100) {
        const chunk = parsed.slice(i, i + 100);
        const { error } = await supabase
          .from("voters")
          .upsert(chunk, { onConflict: "area_id,gender,voter_no", ignoreDuplicates: true });
        if (!error) inserted += chunk.length;
      }

      await supabase.from("uploads").insert({
        filename: file.name,
        area_id: uploadAreaId,
        gender: uploadGender,
        row_count: inserted,
        uploaded_by: userProfile?.id,
      });

      setUploadMsg(`✅ সফল! ${inserted} জন ভোটার আপলোড হয়েছে।`);
      await loadVoters();
    } catch (err: any) {
      setUploadMsg("❌ সমস্যা: " + (err?.message || "আপলোড ব্যর্থ"));
    } finally {
      setUploading(false);
    }
  }

  // Admin: Load users, manager areas, requests
  async function loadAdminData() {
    const { data: u } = await supabase.from("users").select("*").order("created_at", { ascending: false });
    setAllUsers(u || []);
    const { data: ma } = await supabase.from("manager_areas").select("*");
    setManagerAreas(ma || []);
    const { data: rq } = await supabase
      .from("delete_requests")
      .select("*")
      .order("created_at", { ascending: false });
    setRequests(rq || []);
  }

  useEffect(() => {
    if (isAdmin) loadAdminData();
  }, [isAdmin, tab]);

  async function updateUserRole(userId: string, newRole: string) {
    await supabase.from("users").update({ role: newRole }).eq("id", userId);
    loadAdminData();
  }

  async function toggleManagerArea(managerId: string, areaId: string) {
    const exists = managerAreas.find(m => m.manager_id === managerId && m.area_id === areaId);
    if (exists) {
      await supabase.from("manager_areas").delete().eq("id", exists.id);
    } else {
      await supabase.from("manager_areas").insert({ manager_id: managerId, area_id: areaId });
    }
    loadAdminData();
  }

  async function handleRequest(req: any, approve: boolean) {
    await supabase
      .from("delete_requests")
      .update({ status: approve ? "approved" : "rejected", reviewed_by: userProfile?.id, reviewed_at: new Date().toISOString() })
      .eq("id", req.id);
    if (approve) {
      await supabase.from("voters").update({ is_deleted: true }).eq("id", req.voter_id);
    }
    loadAdminData();
    loadVoters();
  }

  // Manager: Send delete request
  async function requestDelete(voterId: string) {
    const reason = prompt("ডিলিট করার কারণ লিখুন:");
    if (!reason) return;
    await supabase.from("delete_requests").insert({
      voter_id: voterId,
      requested_by: userProfile?.id,
      reason,
    });
    alert("✅ ডিলিট রিকোয়েস্ট অ্যাডমিনের কাছে পাঠানো হয়েছে।");
  }

  // Edit voter (Admin/Manager)
  async function saveVoterEdit(v: Voter) {
    await supabase
      .from("voters")
      .update({
        name: v.name,
        father_husband_name: v.father_husband_name,
        mother_name: v.mother_name,
        occupation: v.occupation,
        birth_date: v.birth_date,
        ward_name: v.ward_name,
        address_full: v.address_full,
      })
      .eq("id", v.id);
    setSelectedVoter(null);
    loadVoters();
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050A14] text-white flex items-center justify-center">
        <p className="text-sm text-slate-400 animate-pulse">লোড হচ্ছে...</p>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="min-h-screen bg-[#050A14] text-white flex flex-col items-center justify-center p-4">
        <p className="font-bold text-lg">প্রথমে লগইন করুন</p>
        <Link href="/" className="mt-4 bg-emerald-600 px-5 py-2.5 rounded-xl text-sm font-bold">
          হোমে ফিরুন
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050A14] text-white pb-20">
      {/* Topbar */}
      <header className="sticky top-0 z-40 bg-[#081120] border-b border-white/10 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href="/" className="font-black text-sm text-emerald-400">← হোম</Link>
          <span className="text-slate-600">|</span>
          <span className="text-xs font-bold">{userProfile.name || userProfile.email}</span>
          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full uppercase font-bold">
            {role}
          </span>
        </div>
        <button
          onClick={async () => {
            await supabase.auth.signOut();
            window.location.href = "/";
          }}
          className="text-xs bg-rose-500/20 text-rose-300 px-3 py-1.5 rounded-lg font-bold"
        >
          লগআউট
        </button>
      </header>

      {/* Admin Tabs */}
      {(isAdmin || isManager) && (
        <div className="max-w-4xl mx-auto px-4 pt-4 flex gap-2 overflow-x-auto text-xs font-bold">
          <button
            onClick={() => setTab("search")}
            className={`px-4 py-2 rounded-xl whitespace-nowrap ${tab === "search" ? "bg-emerald-600 text-white" : "bg-white/5 text-slate-300"}`}
          >
            🔍 ভোটার সার্চ
          </button>
          {isAdmin && (
            <>
              <button
                onClick={() => setTab("admin-upload")}
                className={`px-4 py-2 rounded-xl whitespace-nowrap ${tab === "admin-upload" ? "bg-emerald-600 text-white" : "bg-white/5 text-slate-300"}`}
              >
                📤 এক্সেল আপলোড
              </button>
              <button
                onClick={() => setTab("admin-users")}
                className={`px-4 py-2 rounded-xl whitespace-nowrap ${tab === "admin-users" ? "bg-emerald-600 text-white" : "bg-white/5 text-slate-300"}`}
              >
                👥 ইউজার ও এলাকা
              </button>
              <button
                onClick={() => setTab("admin-requests")}
                className={`px-4 py-2 rounded-xl whitespace-nowrap ${tab === "admin-requests" ? "bg-emerald-600 text-white" : "bg-white/5 text-slate-300"}`}
              >
                📝 ডিলিট রিকোয়েস্ট ({requests.filter(r => r.status === "pending").length})
              </button>
            </>
          )}
        </div>
      )}

      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* ====== SEARCH TAB ====== */}
        {tab === "search" && (isAdmin || isManager) && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h1 className="font-black text-lg">ভোটার খুঁজুন</h1>
                <p className="text-[11px] text-slate-400">
                  মোট ডাটা: {toBn(voters.length)} জন • বাংলা বা বাংলিশে লিখুন
                </p>
              </div>
              {!isAdmin && (
                <span className="text-[11px] bg-amber-500/15 text-amber-300 border border-amber-400/20 px-3 py-1 rounded-full font-bold">
                  আজ বাকি: {toBn(Math.max(0, 5 - todaySearchCount))} / ৫
                </span>
              )}
            </div>

            <form onSubmit={handleSearch} className="bg-[#0B1426] border border-white/10 rounded-2xl p-4 space-y-3">
              <div className="flex gap-2">
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="নাম, পিতা/স্বামী, মাতা, ক্রমিক... (যেমন: রেজাউল / rezaul)"
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 px-5 py-3 rounded-xl font-bold text-sm shrink-0"
                >
                  খুঁজুন
                </button>
              </div>
              <div className="flex gap-2 text-xs">
                {[
                  { k: "all", label: "সবাই" },
                  { k: "male", label: "পুরুষ" },
                  { k: "female", label: "মহিলা" },
                ].map(x => (
                  <button
                    type="button"
                    key={x.k}
                    onClick={() => setGenderFilter(x.k as any)}
                    className={`px-3 py-1.5 rounded-full font-semibold ${
                      genderFilter === x.k ? "bg-emerald-600 text-white" : "bg-white/5 text-slate-300"
                    }`}
                  >
                    {x.label}
                  </button>
                ))}
              </div>
            </form>

            {/* Results */}
            {searched && (
              <div className="mt-5 space-y-2.5">
                <p className="text-xs text-slate-400">
                  {toBn(searchResults.length)}টি ফলাফল দেখানো হচ্ছে
                </p>
                {searchResults.map(v => (
                  <div
                    key={v.id}
                    onClick={() => setSelectedVoter(v)}
                    className="bg-[#0B1426] border border-white/10 hover:border-emerald-400/50 rounded-2xl p-4 cursor-pointer transition-all"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-bold text-sm text-white">{v.name}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          পিতা/স্বামী: {v.father_husband_name} • মাতা: {v.mother_name}
                        </p>
                        <p className="text-[11px] text-emerald-300/90 mt-1">
                          ক্রমিক: {toBn(v.serial_no)} • {v.ward_name} পাড়া • {v.gender === "male" ? "পুরুষ" : "মহিলা"}
                        </p>
                      </div>
                      <span className="text-[10px] bg-emerald-500/15 text-emerald-300 px-2 py-1 rounded-full font-bold shrink-0">
                        বিস্তারিত →
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ====== ADMIN UPLOAD ====== */}
        {tab === "admin-upload" && isAdmin && (
          <div className="bg-[#0B1426] border border-white/10 rounded-2xl p-5 space-y-4">
            <h2 className="font-black text-base">📤 ভোটার এক্সেল আপলোড</h2>
            <div>
              <label className="text-xs text-slate-400">এলাকা</label>
              <select
                value={uploadAreaId}
                onChange={e => setUploadAreaId(e.target.value)}
                className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
              >
                {areas.map(a => (
                  <option key={a.id} value={a.id} className="bg-slate-900">
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400">লিঙ্গ</label>
              <select
                value={uploadGender}
                onChange={e => setUploadGender(e.target.value as any)}
                className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
              >
                <option value="male" className="bg-slate-900">পুরুষ</option>
                <option value="female" className="bg-slate-900">মহিলা</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400">Excel ফাইল (.xlsx)</label>
              <input
                type="file"
                accept=".xlsx,.xls"
                disabled={uploading}
                onChange={handleFileUpload}
                className="w-full mt-1 text-xs file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-emerald-600 file:text-white file:font-bold"
              />
            </div>
            {uploadMsg && (
              <p className="text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 p-3 rounded-xl">
                {uploadMsg}
              </p>
            )}
          </div>
        )}

        {/* ====== ADMIN USERS & AREAS ====== */}
        {tab === "admin-users" && isAdmin && (
          <div className="space-y-3">
            <h2 className="font-black text-base">👥 ইউজার ও ম্যানেজার এলাকা</h2>
            {allUsers.map(u => (
              <div key={u.id} className="bg-[#0B1426] border border-white/10 rounded-2xl p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-bold text-sm">{u.name || "নামহীন"}</p>
                    <p className="text-xs text-slate-400">{u.email}</p>
                  </div>
                  <select
                    value={u.role}
                    onChange={e => updateUserRole(u.id, e.target.value)}
                    className="bg-white/10 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                  >
                    <option value="user" className="bg-slate-900">User</option>
                    <option value="manager" className="bg-slate-900">Manager</option>
                    <option value="admin" className="bg-slate-900">Admin</option>
                  </select>
                </div>
                {u.role === "manager" && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                    <span className="text-[11px] text-slate-400">এলাকা:</span>
                    {areas.map(a => {
                      const active = managerAreas.some(m => m.manager_id === u.id && m.area_id === a.id);
                      return (
                        <button
                          key={a.id}
                          onClick={() => toggleManagerArea(u.id, a.id)}
                          className={`text-[11px] px-2.5 py-1 rounded-lg font-bold ${
                            active ? "bg-emerald-600 text-white" : "bg-white/5 text-slate-400"
                          }`}
                        >
                          {a.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ====== ADMIN DELETE REQUESTS ====== */}
        {tab === "admin-requests" && isAdmin && (
          <div className="space-y-3">
            <h2 className="font-black text-base">📝 ডিলিট রিকোয়েস্ট</h2>
            {requests.length === 0 && <p className="text-xs text-slate-400">কোনো রিকোয়েস্ট নেই</p>}
            {requests.map(req => (
              <div key={req.id} className="bg-[#0B1426] border border-white/10 rounded-2xl p-4">
                <p className="text-xs text-slate-400">ভোটার আইডি: {req.voter_id.slice(0, 8)}...</p>
                <p className="text-sm mt-1">কারণ: {req.reason}</p>
                <p className="text-xs text-amber-300 mt-1">স্ট্যাটাস: {req.status}</p>
                {req.status === "pending" && (
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => handleRequest(req, true)}
                      className="flex-1 bg-emerald-600 py-2 rounded-xl text-xs font-bold"
                    >
                      ✓ অনুমোদন
                    </button>
                    <button
                      onClick={() => handleRequest(req, false)}
                      className="flex-1 bg-rose-500/20 text-rose-300 py-2 rounded-xl text-xs font-bold"
                    >
                      ✕ প্রত্যাখ্যান
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Normal user message */}
        {role === "user" && (
          <div className="text-center py-16">
            <p className="font-bold text-base">আপনার রোল এখনো User</p>
            <p className="text-xs text-slate-400 mt-2">
              অ্যাডমিন আপনাকে Manager বা Admin রোল দিলে ভোটার সার্চ দেখতে পাবেন।
            </p>
          </div>
        )}
      </main>

      {/* ====== VOTER DETAIL & FAMILY MODAL ====== */}
      {selectedVoter && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-lg bg-[#0B1426] border border-white/15 rounded-t-3xl sm:rounded-3xl p-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="font-black text-lg">{selectedVoter.name}</h3>
                <p className="text-xs text-emerald-400">
                  ক্রমিক: {toBn(selectedVoter.serial_no)} • {selectedVoter.gender === "male" ? "পুরুষ" : "মহিলা"}
                </p>
              </div>
              <button
                onClick={() => setSelectedVoter(null)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white/5 p-2.5 rounded-xl">
                <p className="text-slate-400">পিতা/স্বামী</p>
                <p className="font-bold mt-0.5">{selectedVoter.father_husband_name}</p>
              </div>
              <div className="bg-white/5 p-2.5 rounded-xl">
                <p className="text-slate-400">মাতা</p>
                <p className="font-bold mt-0.5">{selectedVoter.mother_name}</p>
              </div>
              <div className="bg-white/5 p-2.5 rounded-xl">
                <p className="text-slate-400">পেশা</p>
                <p className="font-bold mt-0.5">{selectedVoter.occupation || "-"}</p>
              </div>
              <div className="bg-white/5 p-2.5 rounded-xl">
                <p className="text-slate-400">জন্ম তারিখ</p>
                <p className="font-bold mt-0.5">{selectedVoter.birth_date || "-"}</p>
              </div>
              <div className="bg-white/5 p-2.5 rounded-xl col-span-2">
                <p className="text-slate-400">ঠিকানা</p>
                <p className="font-bold mt-0.5">{selectedVoter.address_full}</p>
              </div>
            </div>

            {/* Print Buttons */}
            <div className="mt-4">
              <p className="text-xs font-bold text-slate-300 mb-2">🖨️ স্লিপ প্রিন্ট করুন (ভোটার নং ছাড়া):</p>
              <div className="flex gap-2">
                <button
                  onClick={() => printVoterSlip(selectedVoter, "58mm")}
                  className="flex-1 bg-emerald-600 py-2.5 rounded-xl text-xs font-bold"
                >
                  ৫৮mm
                </button>
                <button
                  onClick={() => printVoterSlip(selectedVoter, "80mm")}
                  className="flex-1 bg-emerald-600 py-2.5 rounded-xl text-xs font-bold"
                >
                  ৮০mm
                </button>
                <button
                  onClick={() => printVoterSlip(selectedVoter, "A4")}
                  className="flex-1 bg-slate-800 py-2.5 rounded-xl text-xs font-bold"
                >
                  A4
                </button>
              </div>
            </div>

            {/* Family members */}
            <div className="mt-4 pt-4 border-t border-white/10">
              <p className="text-xs font-bold text-slate-300 mb-2">
                🔗 পরিবারের সদস্য ({toBn(familyMembers.length)} জন)
              </p>
              {familyMembers.length === 0 ? (
                <p className="text-xs text-slate-500">একই পরিবারের অন্য সদস্য পাওয়া যায়নি</p>
              ) : (
                <div className="space-y-2">
                  {familyMembers.map(fm => (
                    <div
                      key={fm.id}
                      onClick={() => setSelectedVoter(fm)}
                      className="bg-white/5 hover:bg-emerald-500/10 border border-white/5 rounded-xl p-2.5 text-xs flex justify-between cursor-pointer"
                    >
                      <div>
                        <p className="font-bold">{fm.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {fm.gender === "male" ? "পুরুষ" : "মহিলা"} • ক্রমিক {toBn(fm.serial_no)}
                        </p>
                      </div>
                      <span className="text-emerald-400 self-center">→</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="mt-4 pt-4 border-t border-white/10 flex gap-2">
              {isAdmin && (
                <button
                  onClick={() => {
                    const newName = prompt("নতুন নাম:", selectedVoter.name);
                    if (newName) saveVoterEdit({ ...selectedVoter, name: newName });
                  }}
                  className="flex-1 bg-white/10 py-2 rounded-xl text-xs font-bold"
                >
                  ✏️ এডিট
                </button>
              )}
              {isManager && (
                <button
                  onClick={() => requestDelete(selectedVoter.id)}
                  className="flex-1 bg-rose-500/20 text-rose-300 py-2 rounded-xl text-xs font-bold"
                >
                  🗑️ ডিলিট রিকোয়েস্ট
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
