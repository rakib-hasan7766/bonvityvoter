"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  parseVoterExcel,
  fuzzyScore,
  toBn,
  computeFamilyForTarget,
  FamilyRelation,
  RelationType,
} from "@/lib/voter-utils";
import { printVoterSlip } from "@/lib/print-slip";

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
  slip_given: boolean;
  slip_given_at?: string | null;
  slip_given_by?: string | null;
  is_starred: boolean;
  upload_id?: string;
}

interface UploadRow {
  id: string;
  filename: string;
  area_id: string;
  gender: string;
  row_count: number;
  uploaded_by: string;
  uploaded_at: string;
}

// রঙিন রিলেশন ব্যাজ
function relationStyle(rel: RelationType): { chip: string; label: string; ring: string } {
  switch (rel) {
    case "আপন ভাই":
      return { chip: "bg-emerald-600 text-white border-emerald-700", label: "আপন ভাই", ring: "ring-emerald-300" };
    case "আপন বোন":
      return { chip: "bg-emerald-600 text-white border-emerald-700", label: "আপন বোন", ring: "ring-emerald-300" };
    case "বাবা":
      return { chip: "bg-blue-600 text-white border-blue-700", label: "বাবা", ring: "ring-blue-300" };
    case "মা":
      return { chip: "bg-pink-600 text-white border-pink-700", label: "মা", ring: "ring-pink-300" };
    case "সম্ভাব্য ভাই":
      return { chip: "bg-amber-500 text-amber-950 border-amber-600", label: "সম্ভাব্য ভাই", ring: "ring-amber-300" };
    case "সম্ভাব্য বোন":
      return { chip: "bg-purple-600 text-white border-purple-700", label: "সম্ভাব্য বোন", ring: "ring-purple-300" };
    case "সন্তান":
      return { chip: "bg-teal-600 text-white border-teal-700", label: "সন্তান", ring: "ring-teal-300" };
    case "স্বামী / স্ত্রী":
      return { chip: "bg-indigo-600 text-white border-indigo-700", label: "স্বামী / স্ত্রী", ring: "ring-indigo-300" };
    default:
      return { chip: "bg-slate-500 text-white border-slate-600", label: rel, ring: "ring-slate-300" };
  }
}

const USER_DAILY_SEARCH_LIMIT = 5;
const USER_DAILY_CARD_LIMIT = 5;

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<any>(null);
  const [areas, setAreas] = useState<any[]>([]);
  const [allVoters, setAllVoters] = useState<Voter[]>([]);
  const [loading, setLoading] = useState(true);

  const profileRef = useRef<any>(null);
  const myAreaIdsRef = useRef<string[]>([]);

  const [activeAreaId, setActiveAreaId] = useState<string>("all");
  const [tab, setTab] = useState<"search" | "stats" | "upload" | "users" | "requests">("search");

  // Search
  const [query, setQuery] = useState("");
  const [searchField, setSearchField] = useState<"all" | "name" | "father" | "mother" | "address" | "serial">("all");
  const [genderFilter, setGenderFilter] = useState<"all" | "male" | "female">("all");
  const [searched, setSearched] = useState(false);
  const [results, setResults] = useState<{ voter: Voter; score: number }[]>([]);
  const [todayCount, setTodayCount] = useState(0);
  const [cardOpens, setCardOpens] = useState(0);

  const [selectedVoter, setSelectedVoter] = useState<Voter | null>(null);
  const [familyModalVoter, setFamilyModalVoter] = useState<Voter | null>(null);

  // Upload
  const [uploadAreaId, setUploadAreaId] = useState("");
  const [uploadGender, setUploadGender] = useState<"male" | "female">("male");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [uploads, setUploads] = useState<UploadRow[]>([]);
  const [deletingUploadId, setDeletingUploadId] = useState<string | null>(null);

  // Admin
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [managerAreas, setManagerAreas] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [myAreaIds, setMyAreaIds] = useState<string[]>([]);
  const [newAreaName, setNewAreaName] = useState("");
  const [addingArea, setAddingArea] = useState(false);

  const role = profile?.role || "user";
  const isAdmin = role === "admin";
  const isManager = role === "manager";
  const isUser = role === "user";

  // সব লগইন করা ইউজারই সার্চ করতে পারবে (limits অনুযায়ী)
  const canSearch = true;

  const areaMap = useMemo(() => {
    const m: Record<string, string> = {};
    areas.forEach(a => (m[a.id] = a.name));
    return m;
  }, [areas]);

  const visibleAreas = useMemo(() => {
    if (isManager) return areas.filter(a => myAreaIds.includes(a.id));
    return areas; // Admin ও Normal user সব এলাকা দেখবে
  }, [areas, isManager, myAreaIds]);

  const voters = useMemo(() => {
    if (activeAreaId === "all") return allVoters;
    return allVoters.filter(v => v.area_id === activeAreaId);
  }, [allVoters, activeAreaId]);

  // ম্যানেজার হলে ডিফল্ট তার প্রথম এলাকা
  useEffect(() => {
    if (!isManager) return;
    if (visibleAreas.length === 0) return;
    if (activeAreaId === "all" || !visibleAreas.some(a => a.id === activeAreaId)) {
      setActiveAreaId(visibleAreas[0].id);
    }
  }, [isManager, visibleAreas, activeAreaId]);

  // ===== Paginated Load =====
  const loadVoters = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);

    const onlyAreas =
      profileRef.current?.role === "manager" ? myAreaIdsRef.current : null;

    if (onlyAreas && onlyAreas.length === 0) {
      setAllVoters([]);
      if (!silent) setLoading(false);
      return;
    }

    const PAGE = 1000;
    let from = 0;
    let all: Voter[] = [];

    while (true) {
      let q = supabase
        .from("voters")
        .select(
          "id,serial_no,name,gender,father_husband_name,mother_name,occupation,birth_date,age,address_full,area_id,ward_name,family_id,slip_given,slip_given_at,slip_given_by,is_starred,upload_id"
        )
        .eq("is_deleted", false)
        .order("serial_no", { ascending: true });

      if (onlyAreas) q = q.in("area_id", onlyAreas);

      const { data, error } = await q.range(from, from + PAGE - 1);

      if (error || !data || data.length === 0) break;
      all = [...all, ...(data as Voter[])];
      if (data.length < PAGE) break;
      from += PAGE;
    }

    if (all.length > 0) {
      setAllVoters(all);
      try { localStorage.setItem("bonbheti_voters_cache", JSON.stringify(all)); } catch {}
    } else {
      try {
        const cached = localStorage.getItem("bonbheti_voters_cache");
        if (cached) setAllVoters(JSON.parse(cached));
      } catch {}
    }
    if (!silent) setLoading(false);
  }, []);

  const loadSearchCount = useCallback(async (userId: string) => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const { count } = await supabase
      .from("search_logs")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", start.toISOString());
    setTodayCount(count || 0);
  }, []);

  const loadCardOpenCount = useCallback((userId: string) => {
    try {
      const raw = localStorage.getItem(`bonbheti_card_opens_${userId}_${todayKey()}`);
      setCardOpens(raw ? parseInt(raw, 10) || 0 : 0);
    } catch { setCardOpens(0); }
  }, []);

  const loadUploads = useCallback(async () => {
    const { data } = await supabase.from("uploads").select("*").order("uploaded_at", { ascending: false });
    setUploads((data as UploadRow[]) || []);
  }, []);

  const loadAdminData = useCallback(async () => {
    const [{ data: u }, { data: ma }, { data: rq }, { data: ar }] = await Promise.all([
      supabase.from("users").select("*").order("created_at", { ascending: false }),
      supabase.from("manager_areas").select("*"),
      supabase.from("delete_requests").select("*").order("created_at", { ascending: false }),
      supabase.from("areas").select("*").order("name"),
    ]);
    setAllUsers(u || []);
    setManagerAreas(ma || []);
    setRequests(rq || []);
    setAreas(ar || []);
  }, []);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { setLoading(false); return; }

      const { data: p } = await supabase.from("users").select("*").eq("id", session.user.id).single();
      profileRef.current = p;
      setProfile(p);

      const { data: areaList } = await supabase.from("areas").select("*").order("name");
      setAreas(areaList || []);
      if (areaList?.[0]) setUploadAreaId(areaList[0].id);

      if (p?.role === "manager") {
        const { data: ma } = await supabase
          .from("manager_areas")
          .select("area_id")
          .eq("manager_id", session.user.id);
        const ids = (ma || []).map((x: any) => x.area_id);
        myAreaIdsRef.current = ids;
        setMyAreaIds(ids);
        if (ids[0]) setActiveAreaId(ids[0]);
      }

      await Promise.all([
        loadVoters(),
        loadSearchCount(session.user.id),
        loadUploads(),
      ]);
      loadCardOpenCount(session.user.id);
      if (p?.role === "admin") await loadAdminData();
    })();
  }, [loadVoters, loadSearchCount, loadUploads, loadAdminData, loadCardOpenCount]);

  // Polling every 10s
  useEffect(() => {
    if (!isAdmin && !isManager) return;
    const timer = setInterval(async () => {
      if (document.visibilityState === "visible") {
        await loadVoters(true);
        if (isAdmin) await loadUploads();
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [isAdmin, isManager, loadVoters, loadUploads]);

  async function runSearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const q = query.trim();
    if (q.length < 2) { alert("অন্তত ২ অক্ষরের নাম লিখুন"); return; }

    // Normal user: দিনে ৫টি সার্চ
    if (isUser && todayCount >= USER_DAILY_SEARCH_LIMIT) {
      alert("আজকের ৫টি সার্চের লিমিট শেষ! রাত ১২টায় রিসেট হবে।");
      return;
    }

    let pool = voters;
    if (genderFilter !== "all") pool = pool.filter(v => v.gender === genderFilter);

    const scored = pool
      .map(v => {
        let score = 0;
        if (searchField === "all") {
          score = Math.max(
            fuzzyScore(q, v.name) * 1.05,
            fuzzyScore(q, v.father_husband_name) * 0.98,
            fuzzyScore(q, v.mother_name) * 0.95,
            fuzzyScore(q, v.serial_no),
            fuzzyScore(q, v.address_full) * 0.85,
            fuzzyScore(q, v.ward_name) * 0.8
          );
        } else {
          const map: Record<string, string | null | undefined> = {
            name: v.name,
            father: v.father_husband_name,
            mother: v.mother_name,
            address: v.address_full,
            serial: v.serial_no,
          };
          score = fuzzyScore(q, map[searchField]);
        }
        return { voter: v, score };
      })
      .filter(x => x.score >= 50)
      .sort((a, b) => b.score - a.score);

    const maxResults = isUser ? 5 : isAdmin ? 50 : 50;
    const finalList = scored.slice(0, maxResults);

    setResults(finalList);
    setSearched(true);

    if (profile?.id) {
      await supabase.from("search_logs").insert({
        user_id: profile.id, query: q, result_count: finalList.length,
      });
      if (isUser) setTodayCount(c => c + 1);
    }
  }

  // ===== কার্ড ওপেন (Normal user-এর ৫ কার্ড লিমিটসহ) =====
  function openVoterCard(v: Voter) {
    if (isUser) {
      if (cardOpens >= USER_DAILY_CARD_LIMIT) {
        alert("আজকের ৫টি কার্ড দেখার লিমিট শেষ! রাত ১২টায় রিসেট হবে।");
        return;
      }
      const next = cardOpens + 1;
      setCardOpens(next);
      try {
        localStorage.setItem(`bonbheti_card_opens_${profile?.id}_${todayKey()}`, String(next));
      } catch {}
      supabase.from("search_logs").insert({
        user_id: profile?.id, query: "__CARD_OPEN__", result_count: 1,
      });
    }
    setSelectedVoter(v);
  }

  async function toggleSlipGiven(v: Voter) {
    if (isUser) { alert("আপনার রোলে এই কাজ করা যাবে না"); return; }
    const newVal = !v.slip_given;
    const now = new Date().toISOString();
    setAllVoters(prev =>
      prev.map(x =>
        x.id === v.id
          ? { ...x, slip_given: newVal, slip_given_at: newVal ? now : null, slip_given_by: newVal ? profile?.id : null }
          : x
      )
    );
    setResults(prev => prev.map(r => (r.voter.id === v.id ? { ...r, voter: { ...r.voter, slip_given: newVal } } : r)));
    setSelectedVoter(prev => (prev && prev.id === v.id ? { ...prev, slip_given: newVal } : prev));
    setFamilyModalVoter(prev => (prev && prev.id === v.id ? { ...prev, slip_given: newVal } : prev));

    const { error } = await supabase
      .from("voters")
      .update({
        slip_given: newVal,
        slip_given_at: newVal ? now : null,
        slip_given_by: newVal ? profile?.id : null,
      })
      .eq("id", v.id);
    if (error) { alert("আপডেট ব্যর্থ: " + error.message); loadVoters(true); }
  }

  async function toggleStar(v: Voter) {
    const newVal = !v.is_starred;
    setAllVoters(prev => prev.map(x => (x.id === v.id ? { ...x, is_starred: newVal } : x)));
    setResults(prev => prev.map(r => (r.voter.id === v.id ? { ...r, voter: { ...r.voter, is_starred: newVal } } : r)));
    setSelectedVoter(prev => (prev && prev.id === v.id ? { ...prev, is_starred: newVal } : prev));
    setFamilyModalVoter(prev => (prev && prev.id === v.id ? { ...prev, is_starred: newVal } : prev));
    await supabase.from("voters").update({ is_starred: newVal }).eq("id", v.id);
  }

  async function handleDeleteVoter(v: Voter) {
    if (!confirm("এই ভোটার ডিলিট করবেন?")) return;
    if (isAdmin) {
      await supabase.from("voters").update({ is_deleted: true }).eq("id", v.id);
      setSelectedVoter(null);
      loadVoters(true);
    } else if (isManager) {
      const reason = prompt("ডিলিট করার কারণ লিখুন:");
      if (!reason) return;
      await supabase.from("delete_requests").insert({ voter_id: v.id, requested_by: profile?.id, reason });
      alert("ডিলিট রিকোয়েস্ট অ্যাডমিনের কাছে পাঠানো হয়েছে।");
    }
  }

  async function copyVoterInfo(v: Voter) {
    const text = `নাম: ${v.name}\nপিতা/স্বামী: ${v.father_husband_name}\nমাতা: ${v.mother_name}\nপেশা: ${v.occupation}\nজন্ম: ${v.birth_date}\nঠিকানা: ${v.address_full}`;
    try { await navigator.clipboard.writeText(text); alert("কপি হয়েছে"); }
    catch { prompt("কপি করুন:", text); }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !uploadAreaId) return;
    setUploading(true);
    setUploadMsg("ফাইল পড়া হচ্ছে...");
    try {
      const { data: upData, error: upErr } = await supabase
        .from("uploads")
        .insert({ filename: file.name, area_id: uploadAreaId, gender: uploadGender, row_count: 0, uploaded_by: profile?.id })
        .select("id").single();
      if (upErr) throw upErr;
      const uploadId = upData.id;

      const parsed = await parseVoterExcel(file, uploadAreaId, uploadGender, uploadId);
      if (!parsed.length) {
        await supabase.from("uploads").delete().eq("id", uploadId);
        setUploadMsg("কোনো সক্রিয় ভোটার পাওয়া যায়নি।");
        setUploading(false); return;
      }
      setUploadMsg(`${parsed.length} জন পাওয়া গেছে — সেভ হচ্ছে...`);

      for (let i = 0; i < parsed.length; i += 100) {
        const chunk = parsed.slice(i, i + 100);
        await supabase.from("voters").upsert(chunk, { onConflict: "area_id,gender,voter_no", ignoreDuplicates: true });
      }

      const { count } = await supabase.from("voters").select("*", { count: "exact", head: true }).eq("upload_id", uploadId);
      await supabase.from("uploads").update({ row_count: count || 0 }).eq("id", uploadId);

      setUploadMsg(`সফল — ${count || 0} জন ভোটার আপলোড হয়েছে।`);
      await Promise.all([loadVoters(true), loadUploads()]);
    } catch (err: any) {
      setUploadMsg("সমস্যা: " + (err?.message || "আপলোড ব্যর্থ"));
    } finally {
      setUploading(false); e.target.value = "";
    }
  }

  async function deleteUpload(u: UploadRow) {
    if (!confirm(`"${u.filename}" এর সব ভোটারসহ ডিলিট করবেন?`)) return;
    setDeletingUploadId(u.id);
    try {
      await supabase.from("voters").delete().eq("upload_id", u.id);
      await supabase.from("uploads").delete().eq("id", u.id);
      await Promise.all([loadVoters(true), loadUploads()]);
    } catch (err: any) { alert("ডিলিট ব্যর্থ: " + err.message); }
    finally { setDeletingUploadId(null); }
  }

  async function updateUserRole(userId: string, newRole: string) {
    await supabase.from("users").update({ role: newRole }).eq("id", userId);
    await loadAdminData();
  }

  async function toggleManagerArea(managerId: string, areaId: string) {
    const exists = managerAreas.find(m => m.manager_id === managerId && m.area_id === areaId);
    if (exists) await supabase.from("manager_areas").delete().eq("id", exists.id);
    else await supabase.from("manager_areas").insert({ manager_id: managerId, area_id: areaId });
    await loadAdminData();
  }

  async function handleAddArea(e: React.FormEvent) {
    e.preventDefault();
    const name = newAreaName.trim();
    if (!name) return;
    if (areas.some(a => a.name === name)) { alert("এই নামে এলাকা আগেই আছে"); return; }
    setAddingArea(true);
    try {
      const { data, error } = await supabase
        .from("areas").insert({ name, union_name: "বনভেটি", district: "বগুড়া" }).select("id").single();
      if (error) throw error;
      setNewAreaName("");
      await loadAdminData();
      if (data?.id) setUploadAreaId(data.id);
      alert("নতুন এলাকা যোগ হয়েছে: " + name);
    } catch (err: any) { alert("সমস্যা: " + (err?.message || "এলাকা যোগ ব্যর্থ")); }
    finally { setAddingArea(false); }
  }

  async function handleRequest(req: any, approve: boolean) {
    await supabase.from("delete_requests").update({
      status: approve ? "approved" : "rejected",
      reviewed_by: profile?.id, reviewed_at: new Date().toISOString(),
    }).eq("id", req.id);
    if (approve) await supabase.from("voters").update({ is_deleted: true }).eq("id", req.voter_id);
    await Promise.all([loadAdminData(), loadVoters(true)]);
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
    voters.forEach(v => {
      if (v.slip_given && v.slip_given_by) userGivenMap[v.slip_given_by] = (userGivenMap[v.slip_given_by] || 0) + 1;
    });
    return { total, male, female, given, remaining, areaStats, userGivenMap };
  }, [voters, allVoters, visibleAreas]);

  const familyRelations: FamilyRelation<Voter>[] = useMemo(() => {
    if (!familyModalVoter) return [];
    return computeFamilyForTarget(familyModalVoter, voters);
  }, [familyModalVoter, voters]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 p-4">
        <p className="text-sm text-slate-600">প্রথমে লগইন করুন</p>
        <Link href="/" className="bg-emerald-600 text-white px-5 py-2 rounded-lg text-sm font-semibold">হোমে ফিরুন</Link>
      </div>
    );
  }

  const pendingCount = requests.filter(r => r.status === "pending").length;
  const activeAreaName = activeAreaId === "all" ? "সব এলাকা" : (areaMap[activeAreaId] || "এলাকা");

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-20">
      <header className="sticky top-0 z-40 bg-emerald-900 text-white shadow">
        <div className="max-w-5xl mx-auto px-3 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link href="/" className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 shrink-0">
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5m6-6-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{profile.name || profile.email}</p>
              <p className="text-[10px] text-emerald-200 uppercase">{role}</p>
            </div>
          </div>
          <button onClick={async () => { await supabase.auth.signOut(); window.location.href = "/"; }}
            className="text-[11px] bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-lg shrink-0">
            লগ আউট
          </button>
        </div>
      </header>

      {canSearch && (
        <div className="bg-emerald-950 text-white sticky top-14 z-30 border-b border-emerald-800">
          <div className="max-w-5xl mx-auto px-3 py-2 flex items-center gap-2 overflow-x-auto">
            <span className="text-[11px] text-emerald-300 font-semibold shrink-0">এলাকা:</span>
            {(isAdmin || isUser) && (
              <button onClick={() => setActiveAreaId("all")}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${activeAreaId === "all" ? "bg-white text-emerald-950" : "bg-emerald-900 text-emerald-100"}`}>
                সব এলাকা
              </button>
            )}
            {visibleAreas.map(a => (
              <button key={a.id} onClick={() => setActiveAreaId(a.id)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${activeAreaId === a.id ? "bg-white text-emerald-950" : "bg-emerald-900 text-emerald-100"}`}>
                {a.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {canSearch && (
        <div className="bg-white border-b border-slate-200 sticky top-[6.1rem] z-20">
          <div className="max-w-5xl mx-auto px-2 flex gap-1 overflow-x-auto">
            {[
              { k: "search", label: "ভোটার সার্চ" },
              ...((isAdmin || isManager) ? [{ k: "stats", label: "পরিসংখ্যান" }] : []),
              ...(isAdmin ? [
                { k: "upload", label: "এক্সেল আপলোড" },
                { k: "users", label: "ইউজার ও এলাকা" },
                { k: "requests", label: `ডিলিট রিকোয়েস্ট${pendingCount ? ` (${toBn(pendingCount)})` : ""}` },
              ] : []),
            ].map(t => (
              <button key={t.k} onClick={() => setTab(t.k as any)}
                className={`px-3 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
                  tab === t.k ? "border-emerald-600 text-emerald-700" : "border-transparent text-slate-500 hover:text-slate-800"
                }`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <main className="max-w-5xl mx-auto px-3 py-4">
        {tab === "search" && canSearch && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <h1 className="text-base font-bold text-slate-900">
                  ভোটার অনুসন্ধান — <span className="text-emerald-700">{activeAreaName}</span>
                </h1>
                <p className="text-[11px] text-slate-500">
                  এই এলাকায় মোট {toBn(voters.length)} জন ভোটার • বাংলা বা বাংলিশে লিখুন
                </p>
              </div>
              {isUser && (
                <div className="flex gap-1.5 flex-wrap">
                  <span className="text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 rounded-md font-semibold">
                    সার্চ বাকি {toBn(Math.max(0, USER_DAILY_SEARCH_LIMIT - todayCount))}/৫
                  </span>
                  <span className="text-[11px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-1 rounded-md font-semibold">
                    কার্ড বাকি {toBn(Math.max(0, USER_DAILY_CARD_LIMIT - cardOpens))}/৫
                  </span>
                </div>
              )}
            </div>

            {isManager && myAreaIds.length === 0 && (
              <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs p-3 rounded-lg">
                আপনার কোনো এলাকা অ্যাসাইন করা নেই। অ্যাডমিনের সাথে যোগাযোগ করুন।
              </div>
            )}

            <form onSubmit={runSearch} className="bg-white border border-slate-200 rounded-xl p-3 space-y-3 shadow-sm">
              <div className="flex gap-2">
                <div className="flex-1 relative min-w-0">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" strokeLinecap="round" />
                    </svg>
                  </span>
                  <input value={query} onChange={e => setQuery(e.target.value)}
                    placeholder="নাম, পিতা/মাতা, ঠিকানা, ক্রমিক..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600" />
                </div>
                <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-lg font-semibold text-sm shrink-0">
                  খুঁজুন
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <select value={searchField} onChange={e => setSearchField(e.target.value as any)}
                  className="bg-slate-50 border border-slate-300 rounded-md px-2 py-1.5 text-slate-700">
                  <option value="all">সব তথ্য</option>
                  <option value="name">ভোটারের নাম</option>
                  <option value="father">পিতা/স্বামী</option>
                  <option value="mother">মাতার নাম</option>
                  <option value="address">ঠিকানা</option>
                  <option value="serial">ক্রমিক নং</option>
                </select>
                <select value={genderFilter} onChange={e => setGenderFilter(e.target.value as any)}
                  className="bg-slate-50 border border-slate-300 rounded-md px-2 py-1.5 text-slate-700">
                  <option value="all">সব লিঙ্গ</option>
                  <option value="male">পুরুষ</option>
                  <option value="female">মহিলা</option>
                </select>
                <button type="button" onClick={() => { setQuery(""); setSearched(false); setResults([]); }}
                  className="bg-slate-100 border border-slate-300 rounded-md px-2 py-1.5 text-slate-600 hover:bg-slate-200">
                  রিসেট
                </button>
              </div>
            </form>

            {searched && (
              <div>
                <p className="text-xs text-slate-500 mb-2">
                  {results.length === 0 ? "কোনো মিল পাওয়া যায়নি — বানান বা ফিল্টার বদলে দেখুন।" : `${toBn(results.length)}টি ফলাফল`}
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  {results.map(({ voter: v, score }) => {
                    const badge =
                      score >= 95 ? { text: "হুবহু মিল", cls: "bg-emerald-100 text-emerald-700 border-emerald-300" }
                      : score >= 80 ? { text: "সঠিক মিল", cls: "bg-sky-100 text-sky-700 border-sky-300" }
                      : { text: "কাছাকাছি মিল", cls: "bg-amber-100 text-amber-700 border-amber-300" };

                    return (
                      <div
                        key={v.id}
                        onClick={() => openVoterCard(v)}
                        className="bg-white border border-slate-200 hover:border-emerald-400 hover:shadow-md rounded-xl p-3 shadow-sm space-y-2 cursor-pointer transition-all active:scale-[0.99]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                            {/* Normal user-এর ক্ষেত্রে ক্রমিক নং লুকানো */}
                            {!isUser && (
                              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                #{toBn(v.serial_no)}
                              </span>
                            )}
                            <span className={`text-[10px] px-1.5 py-0.5 rounded border ${badge.cls}`}>
                              {badge.text}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                            <button onClick={() => toggleStar(v)}
                              className={`p-1.5 rounded-md border ${v.is_starred ? "bg-amber-50 border-amber-300 text-amber-500" : "bg-slate-50 border-slate-200 text-slate-400"}`}>
                              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill={v.is_starred ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                                <path d="m12 2 3.1 6.3L22 9.3l-5 4.9 1.2 6.9L12 17.8 5.8 21l1.2-6.9-5-4.9 6.9-1z" />
                              </svg>
                            </button>
                            <button onClick={() => printVoterSlip(v, "80mm")}
                              className="p-1.5 rounded-md bg-slate-50 border border-slate-200 text-slate-600">
                              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                                <rect x="6" y="14" width="12" height="8" />
                              </svg>
                            </button>
                            <button onClick={() => copyVoterInfo(v)}
                              className="p-1.5 rounded-md bg-slate-50 border border-slate-200 text-slate-600">
                              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="9" y="9" width="13" height="13" rx="2" />
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                              </svg>
                            </button>
                            {isAdmin && (
                              <button onClick={() => handleDeleteVoter(v)}
                                className="p-1.5 rounded-md bg-rose-50 border border-rose-200 text-rose-500">
                                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="font-bold text-sm text-slate-900 break-words">{v.name}</p>

                        {!isUser && (
                          <button
                            onClick={e => { e.stopPropagation(); toggleSlipGiven(v); }}
                            className={`w-full py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                              v.slip_given
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : "bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                            }`}
                          >
                            {v.slip_given ? "✓ স্লিপ দেওয়া হয়েছে" : "○ স্লিপ দেওয়া হয়েছে মার্ক করুন"}
                          </button>
                        )}

                        <div className="text-[11px] space-y-1 text-slate-600">
                          <p className="break-words"><span className="text-slate-400">পিতা/স্বামী:</span> {v.father_husband_name || "-"}</p>
                          <p className="break-words"><span className="text-slate-400">মাতা:</span> {v.mother_name || "-"}</p>
                          <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                            <span><span className="text-slate-400">পেশা:</span> {v.occupation || "-"}</span>
                            <span><span className="text-slate-400">জন্ম:</span> {v.birth_date || "-"}</span>
                          </div>
                          <p className="break-words"><span className="text-slate-400">ঠিকানা:</span> {v.address_full || "-"}</p>
                          <div className="flex flex-wrap gap-1 pt-1">
                            <span className="bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-[10px]">{areaMap[v.area_id] || "-"}</span>
                            <span className="bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-[10px]">{v.ward_name}</span>
                            <span className="bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-[10px]">{v.gender === "male" ? "পুরুষ" : "মহিলা"}</span>
                          </div>
                        </div>

                        <div className="bg-emerald-50/60 border border-emerald-100 rounded-lg p-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-emerald-800">
                              পরিবার দেখতে ট্যাপ করুন
                            </p>
                          </div>
                          <button
                            onClick={e => { e.stopPropagation(); setFamilyModalVoter(v); }}
                            className="text-[10px] bg-emerald-600 text-white px-2 py-1 rounded shrink-0 font-semibold"
                          >
                            ফ্যামিলি ট্রি
                          </button>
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
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-slate-800">{a.name}</span>
                        <span className="text-slate-500">{toBn(a.given)}/{toBn(a.total)} ({pct}%)</span>
                      </div>
                      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            {isAdmin && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <h2 className="text-sm font-bold text-slate-900 mb-3">কার কতজন স্লিপ দিয়েছে</h2>
                {Object.keys(stats.userGivenMap).length === 0 ? <p className="text-xs text-slate-500">এখনো কেউ স্লিপ মার্ক করেনি</p> : (
                  <div className="space-y-2 text-xs">
                    {Object.entries(stats.userGivenMap).sort((a, b) => b[1] - a[1]).map(([uid, cnt]) => {
                      const u = allUsers.find(x => x.id === uid);
                      return (
                        <div key={uid} className="flex justify-between border-b border-slate-100 pb-2">
                          <span className="text-slate-700">{u?.name || u?.email || "ইউজার"}</span>
                          <span className="font-bold text-emerald-700">{toBn(cnt)} জন</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === "upload" && isAdmin && (
          <div className="space-y-5">
            <h1 className="text-base font-bold text-slate-900">এক্সেল আপলোড</h1>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-500">এলাকা</label>
                  <select value={uploadAreaId} onChange={e => setUploadAreaId(e.target.value)}
                    className="w-full mt-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    {areas.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">লিঙ্গ</label>
                  <select value={uploadGender} onChange={e => setUploadGender(e.target.value as any)}
                    className="w-full mt-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    <option value="male">পুরুষ</option>
                    <option value="female">মহিলা</option>
                  </select>
                </div>
              </div>
              <label className={`flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl py-6 cursor-pointer text-sm text-slate-600 ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
                {uploading ? "প্রসেস হচ্ছে..." : "Excel ফাইল নির্বাচন করুন (.xlsx)"}
                <input type="file" accept=".xlsx,.xls" disabled={uploading} onChange={handleFileUpload} className="hidden" />
              </label>
              {uploadMsg && <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700">{uploadMsg}</div>}
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2">আপলোড হিস্ট্রি ({toBn(uploads.length)})</h2>
              <div className="space-y-2">
                {uploads.map(u => (
                  <div key={u.id} className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2 shadow-sm">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 break-all">{u.filename}</p>
                      <div className="flex flex-wrap gap-1.5 mt-1 text-[10px] text-slate-500">
                        <span className="bg-slate-100 px-1.5 py-0.5 rounded">{areaMap[u.area_id] || "?"}</span>
                        <span className="bg-slate-100 px-1.5 py-0.5 rounded">{u.gender === "male" ? "পুরুষ" : "মহিলা"}</span>
                        <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-semibold">{toBn(u.row_count)} জন</span>
                      </div>
                    </div>
                    <button disabled={deletingUploadId === u.id} onClick={() => deleteUpload(u)}
                      className="text-xs bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-1.5 rounded-lg shrink-0">
                      {deletingUploadId === u.id ? "..." : "ডিলিট"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "users" && isAdmin && (
          <div className="space-y-5">
            <h1 className="text-base font-bold text-slate-900">ইউজার ও এলাকা</h1>
            <form onSubmit={handleAddArea} className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm space-y-2">
              <p className="text-xs font-bold text-slate-800">নতুন এলাকা যোগ করুন</p>
              <div className="flex gap-2">
                <input value={newAreaName} onChange={e => setNewAreaName(e.target.value)}
                  placeholder="এলাকার নাম (যেমন: দেশমা, চকবোয়াল...)"
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-600" />
                <button type="submit" disabled={addingArea || !newAreaName.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-bold shrink-0">
                  {addingArea ? "যোগ হচ্ছে..." : "+ যোগ করুন"}
                </button>
              </div>
            </form>
            <div className="space-y-2">
              {allUsers.map(u => {
                const assigned = managerAreas.filter(m => m.manager_id === u.id).map(m => areaMap[m.area_id]).filter(Boolean);
                return (
                  <div key={u.id} className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{u.name || "নামহীন"}</p>
                        <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
                      </div>
                      <select value={u.role} onChange={e => updateUserRole(u.id, e.target.value)}
                        className="bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-medium">
                        <option value="user">ইউজার</option>
                        <option value="manager">ম্যানেজার</option>
                        <option value="admin">অ্যাডমিন</option>
                      </select>
                    </div>
                    {u.role === "manager" && (
                      <div className="border-t border-slate-100 pt-2">
                        <p className="text-[11px] text-slate-500 mb-1.5">
                          দায়িত্ব এলাকা: {assigned.length ? assigned.join(", ") : "কোনো এলাকা দেওয়া হয়নি"}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {areas.map(a => {
                            const active = managerAreas.some(m => m.manager_id === u.id && m.area_id === a.id);
                            return (
                              <button key={a.id} onClick={() => toggleManagerArea(u.id, a.id)}
                                className={`text-[11px] px-2 py-1 rounded-md border ${active ? "bg-emerald-600 text-white border-emerald-600" : "bg-slate-50 text-slate-600 border-slate-300"}`}>
                                {a.name}
                              </button>
                            );
                          })}
                        </div>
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
            <h1 className="text-base font-bold text-slate-900">ডিলিট রিকোয়েস্ট</h1>
            <div className="space-y-2">
              {requests.map(req => (
                <div key={req.id} className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">ভোটার আইডি: {req.voter_id.slice(0, 8)}...</p>
                      <p className="text-sm text-slate-800 mt-1 break-words">{req.reason}</p>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded border shrink-0 ${
                      req.status === "pending" ? "bg-amber-50 text-amber-700 border-amber-200"
                        : req.status === "approved" ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    }`}>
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
              ))}
            </div>
          </div>
        )}
      </main>

      {/* ================= VOTER DETAIL MODAL (প্রিমিয়াম ডিজাইন) ================= */}
      {selectedVoter && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedVoter(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="sticky top-0 bg-gradient-to-br from-emerald-800 to-emerald-950 text-white p-5 rounded-t-3xl">
              <div className="flex justify-between items-start gap-3">
                <div className="min-w-0">
                  <p className="text-lg font-bold break-words">{selectedVoter.name}</p>
                  <p className="text-xs text-emerald-200 mt-1">
                    ক্রমিক {toBn(selectedVoter.serial_no)} • {selectedVoter.gender === "male" ? "পুরুষ" : "মহিলা"}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedVoter(null)}
                  className="p-2 bg-white/15 hover:bg-white/25 rounded-lg text-white shrink-0 transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <InfoBox label="পিতা/স্বামী" value={selectedVoter.father_husband_name} />
                <InfoBox label="মাতা" value={selectedVoter.mother_name} />
                <InfoBox label="পেশা" value={selectedVoter.occupation} />
                <InfoBox label="জন্ম তারিখ" value={selectedVoter.birth_date} />
                <InfoBox label="পাড়া" value={selectedVoter.ward_name} />
                <InfoBox label="এলাকা" value={areaMap[selectedVoter.area_id] || "-"} />
                <div className="col-span-2">
                  <InfoBox label="ঠিকানা" value={selectedVoter.address_full} />
                </div>
              </div>

              {!isUser && (
                <button
                  onClick={() => toggleSlipGiven(selectedVoter)}
                  className={`w-full py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                    selectedVoter.slip_given
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                  }`}
                >
                  {selectedVoter.slip_given ? "✓ স্লিপ দেওয়া হয়েছে" : "স্লিপ দেওয়া হয়েছে মার্ক করুন"}
                </button>
              )}

              <div>
                <p className="text-xs text-slate-500 mb-2 font-semibold">স্লিপ প্রিন্ট (ভোটার নং ছাড়া)</p>
                <div className="flex gap-2">
                  {(["58mm", "80mm", "A4"] as const).map(sz => (
                    <button
                      key={sz}
                      onClick={() => printVoterSlip(selectedVoter, sz)}
                      className="flex-1 bg-slate-800 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-xs font-semibold transition-colors"
                    >
                      {sz === "A4" ? "A4" : sz === "58mm" ? "৫৮mm" : "৮০mm"}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => { setFamilyModalVoter(selectedVoter); setSelectedVoter(null); }}
                className="w-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 py-2.5 rounded-xl text-xs font-semibold transition-colors"
              >
                পরিবার দেখুন →
              </button>

              {isManager && (
                <button
                  onClick={() => handleDeleteVoter(selectedVoter)}
                  className="w-full bg-rose-50 border border-rose-200 text-rose-600 py-2.5 rounded-xl text-xs font-semibold"
                >
                  ডিলিট রিকোয়েস্ট পাঠান
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= FAMILY TREE MODAL (রঙিন ব্যাজ + সাজানো) ================= */}
      {familyModalVoter && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setFamilyModalVoter(null)}
        >
          <div
            className="w-full max-w-lg bg-slate-50 rounded-t-3xl sm:rounded-3xl max-h-[88vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="sticky top-0 bg-gradient-to-br from-slate-900 to-emerald-950 text-white p-5 rounded-t-3xl z-10">
              <div className="flex justify-between items-start gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-bold break-words">
                    {familyModalVoter.name} — পরিবার
                  </h3>
                  <p className="text-xs text-emerald-200 mt-1">
                    {areaMap[familyModalVoter.area_id] || "-"} • মোট {toBn(familyRelations.length)} জন
                  </p>
                </div>
                <button
                  onClick={() => setFamilyModalVoter(null)}
                  className="p-2 bg-white/15 hover:bg-white/25 rounded-lg text-white shrink-0"
                >
                  ✕
                </button>
              </div>

              {/* রঙিন লেজেন্ড */}
              <div className="flex flex-wrap gap-1.5 mt-3 text-[10px] font-semibold">
                <span className="bg-emerald-600 text-white px-2 py-0.5 rounded-md">● আপন ভাই/বোন</span>
                <span className="bg-blue-600 text-white px-2 py-0.5 rounded-md">● বাবা</span>
                <span className="bg-pink-600 text-white px-2 py-0.5 rounded-md">● মা</span>
                <span className="bg-amber-500 text-amber-950 px-2 py-0.5 rounded-md">● ভাই</span>
                <span className="bg-purple-600 text-white px-2 py-0.5 rounded-md">● বোন</span>
                <span className="bg-teal-600 text-white px-2 py-0.5 rounded-md">● সন্তান</span>
              </div>
            </div>

            <div className="p-4 space-y-2">
              {familyRelations.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">
                  এই এলাকায় একই পরিবারের অন্য কেউ পাওয়া যায়নি
                </p>
              ) : (
                familyRelations.map(({ voter: fm, relation }) => {
                  const st = relationStyle(relation);
                  return (
                    <div
                      key={fm.id}
                      className="bg-white border border-slate-200 rounded-2xl p-3 flex justify-between items-center gap-3 shadow-sm hover:shadow-md transition-shadow"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-bold text-slate-900 break-words">{fm.name}</p>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                          <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold border ${st.chip}`}>
                            {st.label}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {fm.gender === "male" ? "পুরুষ" : "মহিলা"} • ক্রমিক {toBn(fm.serial_no)}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => { setFamilyModalVoter(null); setSelectedVoter(fm); }}
                        className="text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg shrink-0 font-semibold transition-colors"
                      >
                        দেখুন
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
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
  const r = 34;
  const c = 2 * Math.PI * r;
  const dash = c * pct;
  return (
    <svg viewBox="0 0 90 90" className="w-24 h-24 shrink-0">
      <circle cx="45" cy="45" r={r} fill="none" stroke="#E2E8F0" strokeWidth="10" />
      <circle cx="45" cy="45" r={r} fill="none" stroke="#059669" strokeWidth="10"
        strokeDasharray={`${dash} ${c - dash}`} strokeLinecap="round" transform="rotate(-90 45 45)" />
      <text x="45" y="48" textAnchor="middle" className="fill-slate-800" style={{ fontSize: "14px", fontWeight: 700 }}>
        {Math.round(pct * 100)}%
      </text>
    </svg>
  );
}
