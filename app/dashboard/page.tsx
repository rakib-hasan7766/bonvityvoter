"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabase";
import {
  parseVoterExcel,
  fuzzyScore,
  toBn,
  computeFamilyForTarget,
  FamilyRelation,
} from "@/lib/voter-utils";
import { parseVoterPdf } from "@/lib/pdf-voter-parser";
import type { PdfPreviewState } from "./tabs/UploadTab";
import {
  PrintLayoutConfig,
  DEFAULT_PRINT_LAYOUT,
  PRINT_LAYOUT_STORAGE_KEY,
  loadPrintLayoutFromStorage,
  sanitizePrintLayoutConfig,
} from "@/lib/print-slip";
import {
  DEFAULT_SITE_SETTINGS,
  SiteSettingsData,
  fetchSiteSettings,
  parseSiteSettings,
  saveSiteSettings,
} from "@/lib/site-settings";
import {
  DEMO_AREAS,
  DEMO_INBOX_MESSAGES,
  DEMO_OPINIONS,
  DEMO_READONLY_WARNING,
  DEMO_USERS,
  DEMO_VOLUNTEER_APPS,
  DEMO_VOTERS,
  clearDemoSession,
  getDemoSession,
} from "@/lib/demo-mode";
import {
  DashboardTabKey,
  canChangeUserRole,
  canDeleteOpinions,
  canExportBackup,
  canManageAreas,
  canManageAiSettings,
  canManageNotice,
  canManagePrintLayout,
  canManagePublicInfo,
  canManageRequests,
  canManageSettings,
  canManageUsers,
  canManageVolunteers,
  canViewVolunteers,
  canUploadVoters,
  canViewActivityLog,
  canViewInbox,
  canViewMyInfo,
  canViewMyOpinions,
  canViewOpinions,
  canViewRecycleBin,
  canViewStats,
  canViewVolunteerHub,
  canWipeAllData,
  getAllowedDashboardTabs,
  isAdminRole,
  isManagerRole,
  isSuperAdminRole,
  isUserRole,
  isVolunteerRole,
  normalizeRole,
} from "@/lib/roles";
import {
  DEFAULT_PUBLIC_INFO,
  PUBLIC_INFO_KEY,
  PublicInfoData,
  parsePublicInfo,
  savePublicInfo,
} from "@/lib/public-info";
import { downloadVoterExcelBackup } from "@/lib/excel-backup";
import { queueViewActivity } from "@/lib/activity-logger";
import {
  OfflineSlipEvent,
  enqueueSlipEvents,
  flushOfflineSlipQueue,
  getPendingSlipEvents,
  loadOfflineSnapshot,
  saveOfflineSnapshot,
} from "@/lib/offline-slip-queue";
import {
  ActivityLogRow,
  AreaRow,
  DeleteBatchRow,
  DeleteRequestRow,
  InboxMessageRow,
  ManagerAreaRow,
  ModalState,
  OpinionRow,
  UploadRow,
  UserProfile,
  VolunteerApplicationRow,
  VolunteerCheckinRow,
  VolunteerTaskRow,
  VolunteerTaskStatus,
  VolunteerTaskType,
  Voter,
} from "@/lib/dashboard-types";
import { DialogModal, DialogState } from "@/components/ui/DialogModal";
import {
  AREA_ORDER_KEY,
  AREA_STORAGE_KEY,
  DEFAULT_ABOUT_IMAGE,
  DEFAULT_GALLERY,
  DEFAULT_HERO_IMAGE,
  TAB_STORAGE_KEY,
  applySavedAreaOrder,
  formatDob,
  generateVoterCardBlob,
  getTodayStr,
  must,
} from "./utils";
import { SearchTab, WardStat } from "./tabs/SearchTab";
import { MyOpinionsTab } from "./tabs/MyOpinionsTab";
import { MyInfoTab } from "./tabs/MyInfoTab";
import { VolunteerHubTab } from "./tabs/VolunteerHubTab";

const PrintLayoutSection = dynamic(() => import("@/components/PrintLayoutSection"), { ssr: false });
const StatsTab = dynamic(() => import("./tabs/StatsTab").then((m) => m.StatsTab), { ssr: false });
const OpinionsTab = dynamic(() => import("./tabs/OpinionsTab").then((m) => m.OpinionsTab), { ssr: false });
const InboxTab = dynamic(() => import("./tabs/InboxTab").then((m) => m.InboxTab), { ssr: false });
const ActivityLogTab = dynamic(() => import("./tabs/ActivityLogTab").then((m) => m.ActivityLogTab), { ssr: false });
const RequestsTab = dynamic(() => import("./tabs/RequestsTab").then((m) => m.RequestsTab), { ssr: false });
const NoticeTab = dynamic(() => import("./tabs/NoticeTab").then((m) => m.NoticeTab), { ssr: false });
const PublicInfoTab = dynamic(() => import("./tabs/PublicInfoTab").then((m) => m.PublicInfoTab), { ssr: false });
const VolunteersTab = dynamic(() => import("./tabs/VolunteersTab").then((m) => m.VolunteersTab), { ssr: false });
const UploadTab = dynamic(() => import("./tabs/UploadTab").then((m) => m.UploadTab), { ssr: false });
const SettingsTab = dynamic(() => import("./tabs/SettingsTab").then((m) => m.SettingsTab), { ssr: false });
const AiSettingsTab = dynamic(() => import("./tabs/AiSettingsTab").then((m) => m.AiSettingsTab), { ssr: false });
const ProfileTab = dynamic(() => import("./tabs/ProfileTab").then((m) => m.ProfileTab), { ssr: false });
const UsersTab = dynamic(() => import("./tabs/UsersTab").then((m) => m.UsersTab), { ssr: false });
const RecycleBinTab = dynamic(() => import("./tabs/RecycleBinTab").then((m) => m.RecycleBinTab), { ssr: false });
import { VoterCardModal } from "./components/VoterCardModal";
import { FamilyModal } from "./components/FamilyModal";
import { SlipLogModal } from "./components/SlipLogModal";
import { DashboardSidebar, MobileBottomNav } from "./components/DashboardNav";
import { ThermalPrinterButton } from "./components/ThermalPrinterButton";
import { BellIcon } from "@/components/ui/Icons";
import { triggerWebPush } from "@/lib/push-client";
import {
  checkSingleDeviceSession,
  clearLocalSessionToken,
  getLocalSessionToken,
} from "@/lib/session-guard";

export default function DashboardPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [areas, setAreas] = useState<AreaRow[]>([]);
  const [draggedAreaId, setDraggedAreaId] = useState<string | null>(null);
  const [allVoters, setAllVoters] = useState<Voter[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const isDemoModeRef = useRef(false);
  const profileRef = useRef<UserProfile | null>(null);
  const myAreaIdsRef = useRef<string[]>([]);

  const [activeAreaId, setActiveAreaId] = useState<string>(() => {
    if (typeof window === "undefined") return "all";
    try {
      return window.localStorage.getItem(AREA_STORAGE_KEY) || "all";
    } catch {
      return "all";
    }
  });
  const [tab, setTab] = useState<DashboardTabKey>(() => {
    if (typeof window === "undefined") return "search";
    try {
      const saved = window.localStorage.getItem(TAB_STORAGE_KEY);
      return (saved as DashboardTabKey) || "search";
    } catch {
      return "search";
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(TAB_STORAGE_KEY, tab);
    } catch {}
  }, [tab]);

  useEffect(() => {
    try {
      window.localStorage.setItem(AREA_STORAGE_KEY, activeAreaId);
    } catch {}
  }, [activeAreaId]);

  const [query, setQuery] = useState("");
  const [searchField, setSearchField] = useState<
    "all" | "name" | "father" | "mother" | "address" | "serial"
  >("name");
  const [genderFilter, setGenderFilter] = useState<"all" | "male" | "female">(
    "all"
  );
  const [slipFilter, setSlipFilter] = useState<"all" | "given">("all");
  const [wardFilter, setWardFilter] = useState<string>("all");
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [volunteerApps, setVolunteerApps] = useState<
    VolunteerApplicationRow[]
  >([]);
  const [volunteerTasks, setVolunteerTasks] = useState<VolunteerTaskRow[]>([]);
  const [volunteerCheckins, setVolunteerCheckins] = useState<
    VolunteerCheckinRow[]
  >([]);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [syncingOffline, setSyncingOffline] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [offlineSnapshotAt, setOfflineSnapshotAt] = useState<string | null>(
    null
  );
  const [searched, setSearched] = useState(false);
  const [results, setResults] = useState<{ voter: Voter; score: number }[]>([]);
  const [todayCount, setTodayCount] = useState(0);
  const [cardOpens, setCardOpens] = useState(0);
  const todayCountRef = useRef(0);
  const cardOpensRef = useRef(0);

  const [pendingDobVoterIds, setPendingDobVoterIds] = useState<string[]>([]);
  const [approvedDobVoterIds, setApprovedDobVoterIds] = useState<string[]>([]);

  const [modalStack, setModalStack] = useState<ModalState[]>([]);
  const currentModal =
    modalStack.length > 0 ? modalStack[modalStack.length - 1] : null;
  const selectedVoter =
    currentModal?.type === "voter" ? currentModal.voter : null;
  const familyModalVoter =
    currentModal?.type === "family" ? currentModal.voter : null;

  const [slipLogUserId, setSlipLogUserId] = useState<string | null>(null);

  const [uploadAreaId, setUploadAreaId] = useState("");
  const [uploadGender, setUploadGender] = useState<"male" | "female">("male");
  const [uploading, setUploading] = useState(false);
  const [uploadDragActive, setUploadDragActive] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [uploadLogs, setUploadLogs] = useState<
    { name: string; status: string; ok: boolean }[]
  >([]);
  const [uploads, setUploads] = useState<UploadRow[]>([]);
  const [deletingUploadId, setDeletingUploadId] = useState<string | null>(null);
  const [pdfPreview, setPdfPreview] = useState<PdfPreviewState | null>(null);

  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<
    "all" | "user" | "volunteer" | "manager" | "admin" | "super_admin"
  >("all");
  const [managerAreas, setManagerAreas] = useState<ManagerAreaRow[]>([]);
  const [requests, setRequests] = useState<DeleteRequestRow[]>([]);
  const [opinions, setOpinions] = useState<OpinionRow[]>([]);
  const [myOpinions, setMyOpinions] = useState<OpinionRow[]>([]);
  const [inboxMessages, setInboxMessages] = useState<InboxMessageRow[]>([]);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [isAnyAdminOnline, setIsAnyAdminOnline] = useState(false);
  const [myAreaIds, setMyAreaIds] = useState<string[]>([]);
  const [newAreaName, setNewAreaName] = useState("");
  const [addingArea, setAddingArea] = useState(false);
  const [userActivities, setUserActivities] = useState<
    Record<string, { search_count: number; card_open_count: number }>
  >({});

  const [noticeEnabled, setNoticeEnabled] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");
  const [savingNotice, setSavingNotice] = useState(false);

  const [heroImageUrl, setHeroImageUrl] = useState(DEFAULT_HERO_IMAGE);
  const [aboutImageUrl, setAboutImageUrl] = useState(DEFAULT_ABOUT_IMAGE);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(DEFAULT_GALLERY);
  const [savingImages, setSavingImages] = useState(false);

  const [printLayout, setPrintLayout] = useState<PrintLayoutConfig>(() =>
    loadPrintLayoutFromStorage()
  );
  const [savingPrintLayout, setSavingPrintLayout] = useState(false);

  const [siteSettings, setSiteSettings] = useState<SiteSettingsData>(
    DEFAULT_SITE_SETTINGS
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [wipeConfirmText, setWipeConfirmText] = useState("");
  const [wipingData, setWipingData] = useState(false);
  const [clearMarksConfirmText, setClearMarksConfirmText] = useState("");
  const [clearingCardMarks, setClearingCardMarks] = useState(false);
  const [deleteBatches, setDeleteBatches] = useState<DeleteBatchRow[]>([]);
  const [busyBatchId, setBusyBatchId] = useState<string | null>(null);
  const [purgingExpired, setPurgingExpired] = useState(false);
  const [exportingBackup, setExportingBackup] = useState(false);
  const [activityLogs, setActivityLogs] = useState<ActivityLogRow[]>([]);
  const [refreshingLogs, setRefreshingLogs] = useState(false);
  const [publicInfo, setPublicInfo] =
    useState<PublicInfoData>(DEFAULT_PUBLIC_INFO);
  const [savingPublicInfo, setSavingPublicInfo] = useState(false);

  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const role = normalizeRole(profile?.role);
  const isSuperAdmin = isSuperAdminRole(role);
  const isAdmin = isAdminRole(role);
  const isManager = isManagerRole(role);
  const isVolunteer = isVolunteerRole(role);
  const isUser = isUserRole(role);
  const hasGlobalDob =
    isAdmin || isManager || profile?.can_view_dob === true;

  const canViewVoterDob = useCallback(
    (voterId: string) =>
      hasGlobalDob || approvedDobVoterIds.includes(voterId),
    [hasGlobalDob, approvedDobVoterIds]
  );
  const dailySearchLimit = profile?.daily_search_limit ?? 5;
  const dailyCardLimit = isVolunteer
    ? profile?.daily_card_limit && profile.daily_card_limit !== 20
      ? profile.daily_card_limit
      : 30
    : profile?.daily_card_limit ?? 20;

  function showAlert(
    message: string,
    variant: DialogState["variant"] = "info",
    title?: string
  ) {
    setDialog({ type: "alert", message, variant, title });
  }
  function guardDemoAction(): boolean {
    if (!isDemoModeRef.current && !isDemoMode) return false;
    showAlert(DEMO_READONLY_WARNING, "warning", "ডেমো মোড");
    return true;
  }
  function showConfirm(
    message: string,
    onOk: () => void,
    variant: DialogState["variant"] = "warning",
    title?: string
  ) {
    setDialog({ type: "confirm", message, variant, onOk, title });
  }
  function showPrompt(
    message: string,
    onOk: (val: string) => void,
    placeholder?: string,
    title?: string
  ) {
    setDialog({
      type: "prompt",
      message,
      onOk: (val) => onOk(val || ""),
      placeholder,
      title,
    });
  }
  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  const areaMap = useMemo(() => {
    const m: Record<string, string> = {};
    areas.forEach((a) => (m[a.id] = a.name));
    return m;
  }, [areas]);

  const voterMap = useMemo(() => {
    const m: Record<string, Voter> = {};
    allVoters.forEach((v) => (m[v.id] = v));
    return m;
  }, [allVoters]);

  const userMap = useMemo(() => {
    const m: Record<string, UserProfile> = {};
    allUsers.forEach((u) => (m[u.id] = u));
    return m;
  }, [allUsers]);

  const visibleAreas = useMemo(() => {
    if (isManager) return areas.filter((a) => myAreaIds.includes(a.id));
    return areas;
  }, [areas, isManager, myAreaIds]);

  const voters = useMemo(() => {
    if (activeAreaId === "all") return allVoters;
    return allVoters.filter((v) => v.area_id === activeAreaId);
  }, [allVoters, activeAreaId]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return allUsers.filter((u) => {
      const roleMatch =
        userRoleFilter === "all" || u.role === userRoleFilter;
      if (!roleMatch) return false;
      if (!q) return true;
      return (
        String(u.name || "")
          .toLowerCase()
          .includes(q) ||
        String(u.email || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [allUsers, userSearch, userRoleFilter]);

  useEffect(() => {
    if (!isManager || visibleAreas.length === 0) return;
    if (
      activeAreaId === "all" ||
      !visibleAreas.some((a) => a.id === activeAreaId)
    ) {
      setActiveAreaId(visibleAreas[0].id);
    }
  }, [isManager, visibleAreas, activeAreaId]);

  useEffect(() => {
    if (!profile) return;
    const allowedTabs = getAllowedDashboardTabs(profile.role);
    if (!allowedTabs.includes(tab)) {
      setTab("search");
    }
  }, [profile, tab]);

  const persistAreaOrder = useCallback((nextAreas: AreaRow[]) => {
    setAreas(nextAreas);
    try {
      window.localStorage.setItem(
        AREA_ORDER_KEY,
        JSON.stringify(nextAreas.map((a) => a.id))
      );
    } catch {}
  }, []);

  const moveAreaByIndex = useCallback(
    (fromIdx: number, toIdx: number) => {
      if (
        fromIdx === toIdx ||
        fromIdx < 0 ||
        toIdx < 0 ||
        toIdx >= areas.length
      )
        return;
      const next = [...areas];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      persistAreaOrder(next);
      showToast("এলাকার ক্রম আপডেট হয়েছে ✓");
    },
    [areas, persistAreaOrder]
  );

  const loadUserDobRequests = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from("delete_requests")
      .select("voter_id,status,request_type")
      .eq("requested_by", userId)
      .eq("request_type", "dob_view");
    if (error || !data) return;
    const pending: string[] = [],
      approved: string[] = [];
    data.forEach((row: { voter_id?: string; status?: string }) => {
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
        "notice_data",
        "hero_image",
        "about_image",
        "gallery_1",
        "gallery_2",
        "gallery_3",
        "gallery_4",
        "print_layout_config",
        "site_settings_v1",
        PUBLIC_INFO_KEY,
      ]);
    if (!data) return;
    const nextGallery = [...DEFAULT_GALLERY];
    data.forEach((row: { key?: string; value?: string }) => {
      if (row.key === "notice_data" && row.value) {
        try {
          const parsed = JSON.parse(row.value);
          setNoticeEnabled(Boolean(parsed.enabled));
          setNoticeTitle(parsed.title || "");
          setNoticeBody(parsed.body || "");
        } catch {}
      } else if (row.key === "hero_image" && row.value)
        setHeroImageUrl(row.value);
      else if (row.key === "about_image" && row.value)
        setAboutImageUrl(row.value);
      else if (row.key?.startsWith("gallery_") && row.value) {
        const idx = parseInt(row.key.replace("gallery_", ""), 10) - 1;
        if (idx >= 0 && idx < 4) nextGallery[idx] = row.value;
      } else if (row.key === "print_layout_config" && row.value) {
        try {
          const parsed = JSON.parse(row.value);
          const merged: PrintLayoutConfig = sanitizePrintLayoutConfig({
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
            fieldOrder:
              Array.isArray(parsed?.fieldOrder) && parsed.fieldOrder.length
                ? parsed.fieldOrder
                : DEFAULT_PRINT_LAYOUT.fieldOrder,
          });
          setPrintLayout(merged);
          try {
            window.localStorage.setItem(
              PRINT_LAYOUT_STORAGE_KEY,
              JSON.stringify(merged)
            );
          } catch {}
        } catch {}
      } else if (row.key === "site_settings_v1" && row.value) {
        setSiteSettings(parseSiteSettings(row.value));
      } else if (row.key === PUBLIC_INFO_KEY && row.value) {
        setPublicInfo(parsePublicInfo(row.value));
      }
    });
    setGalleryUrls(nextGallery);
  }, []);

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
    let useFallback = false;

    const fetchPage = async (offset: number, starFallback: boolean) => {
      if (!starFallback) {
        let q = supabase
          .from("voters")
          .select(
            "id,serial_no,name,gender,father_husband_name,mother_name,occupation,birth_date,age,address_full,area_id,ward_name,family_id,slip_given,slip_given_at,slip_given_by,is_starred,upload_id,campaign_tag,follow_up_note,voter_status,is_deleted"
          )
          .or("is_deleted.eq.false,is_deleted.is.null")
          .order("serial_no", { ascending: true })
          .order("id");
        if (onlyAreas) q = q.in("area_id", onlyAreas);
        return q.range(offset, offset + PAGE - 1);
      }
      let q = supabase
        .from("voters")
        .select("*")
        .order("serial_no", { ascending: true })
        .order("id");
      if (onlyAreas) q = q.in("area_id", onlyAreas);
      return q.range(offset, offset + PAGE - 1);
    };

    const firstRes = await fetchPage(0, false);
    let firstData = firstRes.data;
    if (firstRes.error) {
      useFallback = true;
      const retryRes = await fetchPage(0, true);
      if (retryRes.error) {
        console.error("loadVoters error:", retryRes.error);
        if (!silent) setLoading(false);
        return;
      }
      firstData = retryRes.data;
    }

    if (firstData && firstData.length > 0) {
      all.push(
        ...((firstData as any[]).filter((r) => r.is_deleted !== true) as Voter[])
      );
      if (firstData.length === PAGE) {
        from = PAGE;
        while (true) {
          const batchOffsets = [from, from + PAGE, from + PAGE * 2];
          const batchResults = await Promise.all(
            batchOffsets.map((off) => fetchPage(off, useFallback))
          );
          let done = false;
          for (const res of batchResults) {
            if (res.error) {
              console.error("loadVoters batch error:", res.error);
              done = true;
              break;
            }
            const rows = res.data || [];
            if (rows.length === 0) {
              done = true;
              break;
            }
            all.push(
              ...((rows as any[]).filter((r) => r.is_deleted !== true) as Voter[])
            );
            if (rows.length < PAGE) {
              done = true;
              break;
            }
          }
          if (done) break;
          from += PAGE * 3;
        }
      }
    }
    if (all.length > 0 || from === 0) {
      setAllVoters(all);
    }
    if (!silent) setLoading(false);
  }, []);

  const loadUserActivity = useCallback(async (userId: string) => {
    const today = getTodayStr();
    const { data } = await supabase
      .from("user_daily_activity")
      .select("search_count,card_open_count")
      .eq("user_id", userId)
      .eq("activity_date", today)
      .single();
    const s = data?.search_count || 0,
      c = data?.card_open_count || 0;
    todayCountRef.current = s;
    cardOpensRef.current = c;
    setTodayCount(s);
    setCardOpens(c);
  }, []);

  const loadUploads = useCallback(async () => {
    const { data } = await supabase
      .from("uploads")
      .select("*")
      .is("deleted_at", null)
      .order("uploaded_at", { ascending: false });
    setUploads((data as UploadRow[]) || []);
  }, []);

  const loadInboxMessages = useCallback(async () => {
    const uid = profileRef.current?.id;
    const roleNow = profileRef.current?.role;
    if (!uid) return;
    const q = isAdminRole(roleNow)
      ? supabase
          .from("inbox_messages")
          .select("*")
          .order("created_at", { ascending: true })
          .limit(500)
      : supabase
          .from("inbox_messages")
          .select("*")
          .eq("user_id", uid)
          .order("created_at", { ascending: true })
          .limit(200);
    const { data, error } = await q;
    if (!error && data) {
      setInboxMessages(data as InboxMessageRow[]);
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    const today = getTodayStr();
    const isAdminNow = isAdminRole(profileRef.current?.role);
    const [
      { data: u },
      { data: ma },
      { data: rq },
      { data: ar },
      { data: act },
      { data: op },
      { data: reads },
      { data: batches },
      { data: logs },
      { data: vols },
      { data: volTasks },
      { data: volChecks },
    ] = await Promise.all([
      supabase
        .from("users")
        .select(
          "id,name,email,role,can_view_dob,dob_request_pending,daily_search_limit,daily_card_limit,is_suspended,suspended_reason,created_at"
        )
        .order("created_at", { ascending: false }),
      supabase.from("manager_areas").select("*"),
      isAdminNow
        ? supabase
            .from("delete_requests")
            .select("*")
            .is("deleted_at", null)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      supabase.from("areas").select("*").is("deleted_at", null).order("name"),
      isAdminNow
        ? supabase
            .from("user_daily_activity")
            .select("*")
            .eq("activity_date", today)
        : Promise.resolve({ data: [] }),
      isAdminNow
        ? supabase
            .from("opinions")
            .select("*")
            .is("deleted_at", null)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      // RLS limits this to the signed-in user's own rows.
      supabase.from("opinion_reads").select("opinion_id"),
      isAdminNow
        ? supabase
            .from("delete_batches")
            .select("*")
            .order("deleted_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      isAdminNow
        ? supabase
            .from("activity_log")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(150)
        : Promise.resolve({ data: [] }),
      isAdminNow
        ? supabase
            .from("volunteer_applications")
            .select("*")
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      supabase
        .from("volunteer_tasks")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("volunteer_checkins")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    const orderedAreas = applySavedAreaOrder((ar as AreaRow[]) || []);
    setAllUsers((u as UserProfile[]) || []);
    setManagerAreas((ma as ManagerAreaRow[]) || []);
    setRequests((rq as DeleteRequestRow[]) || []);
    setAreas(orderedAreas);
    setDeleteBatches((batches as DeleteBatchRow[]) || []);
    setActivityLogs((logs as ActivityLogRow[]) || []);
    setVolunteerApps((vols as VolunteerApplicationRow[]) || []);
    setVolunteerTasks((volTasks as VolunteerTaskRow[]) || []);
    setVolunteerCheckins((volChecks as VolunteerCheckinRow[]) || []);
    const readIds = new Set(
      (reads || []).map((r: { opinion_id: string }) => r.opinion_id)
    );
    setOpinions(
      ((op as OpinionRow[]) || []).map((o) => ({
        ...o,
        is_read: readIds.has(o.id),
      }))
    );
    if (orderedAreas[0]) setUploadAreaId((prev) => prev || orderedAreas[0].id);
    const actMap: Record<
      string,
      { search_count: number; card_open_count: number }
    > = {};
    (act || []).forEach(
      (a: {
        user_id: string;
        search_count: number;
        card_open_count: number;
      }) => {
        actMap[a.user_id] = {
          search_count: a.search_count,
          card_open_count: a.card_open_count,
        };
      }
    );
    setUserActivities(actMap);
  }, []);

  const refreshActivityLogs = useCallback(async () => {
    if (!isAdminRole(profileRef.current?.role)) return;
    setRefreshingLogs(true);
    try {
      const { data } = await supabase
        .from("activity_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(300);
      setActivityLogs((data as ActivityLogRow[]) || []);
    } finally {
      setRefreshingLogs(false);
    }
  }, []);

  function handleDeleteActivityLog(logId: string) {
    if (!isSuperAdmin) return;
    showConfirm(
      "এই কার্যকলাপ লগটি স্থায়ীভাবে মুছে ফেলতে চান?",
      async () => {
        const { data: deletedRows, error } = await supabase
          .from("activity_log")
          .delete()
          .eq("id", logId)
          .select("id");
        if (error || !deletedRows || deletedRows.length === 0) {
          const { data: rpcCnt, error: rpcErr } = await supabase.rpc(
            "delete_activity_log",
            { p_log_id: logId, p_delete_all: false }
          );
          if (rpcErr || !rpcCnt) {
            showAlert(
              "লগ মুছতে ব্যর্থ। Supabase SQL Editor-এ 013_super_admin_delete_activity_logs.sql রান করুন।",
              "error"
            );
            return;
          }
        }
        setActivityLogs((prev) => prev.filter((l) => l.id !== logId));
        showToast("লগ মুছে ফেলা হয়েছে ✓");
      },
      "danger",
      "লগ ডিলিট"
    );
  }

  function handleDeleteAllActivityLogs() {
    if (!isSuperAdmin) return;
    showConfirm(
      "সতর্কতা: সব কার্যকলাপ লগ স্থায়ীভাবে মুছে ফেলতে চান? এটি আর ফেরত আনা যাবে না।",
      async () => {
        const { data: deletedRows, error } = await supabase
          .from("activity_log")
          .delete()
          .neq("id", "00000000-0000-0000-0000-000000000000")
          .select("id");
        if (error || !deletedRows || deletedRows.length === 0) {
          const { error: rpcErr } = await supabase.rpc("delete_activity_log", {
            p_log_id: null,
            p_delete_all: true,
          });
          if (rpcErr) {
            showAlert(
              "সব লগ মুছতে ব্যর্থ। Supabase SQL Editor-এ 013_super_admin_delete_activity_logs.sql রান করুন।",
              "error"
            );
            return;
          }
        }
        setActivityLogs([]);
        showToast("সব কার্যকলাপ লগ মুছে ফেলা হয়েছে ✓");
      },
      "danger",
      "সব লগ মুছুন"
    );
  }

  useEffect(() => {
    let active = true;
    // Remove the voter list that earlier versions cached on this device.
    try {
      window.localStorage.removeItem("bonbheti_voters_cache");
    } catch {}

    const hydrateFromOffline = async (targetUid?: string) => {
      const snap = await loadOfflineSnapshot(targetUid);
      if (!active || !snap?.profile) return false;
      profileRef.current = snap.profile as UserProfile;
      setProfile(snap.profile as UserProfile);
      const orderedAreas = applySavedAreaOrder((snap.areas as AreaRow[]) || []);
      setAreas(orderedAreas);
      if (orderedAreas[0]) setUploadAreaId(orderedAreas[0].id);
      if (Array.isArray(snap.myAreaIds)) {
        myAreaIdsRef.current = snap.myAreaIds;
        setMyAreaIds(snap.myAreaIds);
      }
      let cachedVoters: Voter[] = Array.isArray(snap.voters)
        ? (snap.voters as Voter[])
        : [];
      const pending = await getPendingSlipEvents();
      if (pending.length > 0) {
        const latestByVoter = new Map<string, OfflineSlipEvent>();
        pending.forEach((ev) => latestByVoter.set(ev.voter_id, ev));
        cachedVoters = cachedVoters.map((v) => {
          const ev = latestByVoter.get(v.id);
          return ev
            ? {
                ...v,
                slip_given: ev.slip_given,
                slip_given_at: ev.slip_given ? ev.acted_at : null,
              }
            : v;
        });
      }
      setAllVoters(cachedVoters);
      if (snap.siteSettings) setSiteSettings(snap.siteSettings);
      if (snap.publicInfo) setPublicInfo(snap.publicInfo);
      if (snap.printLayout) {
        setPrintLayout(sanitizePrintLayoutConfig(snap.printLayout));
      } else {
        setPrintLayout(loadPrintLayoutFromStorage());
      }
      setOfflineSnapshotAt(snap.savedAt || null);
      setLoading(false);
      return true;
    };

    const initDashboard = async (userId?: string) => {
      const demoSession = !userId ? getDemoSession() : null;
      if (demoSession) {
        let fetchedSettings = DEFAULT_SITE_SETTINGS;
        try {
          fetchedSettings = await fetchSiteSettings();
        } catch {}
        if (!active) return;
        if (!fetchedSettings.demoRoles?.[demoSession.role]) {
          clearDemoSession();
          window.location.replace("/?login=1");
          return;
        }
        isDemoModeRef.current = true;
        setIsDemoMode(true);
        setSiteSettings(fetchedSettings);

        const demoProfile: UserProfile = {
          id: demoSession.id,
          name: demoSession.name,
          email: demoSession.email,
          phone: demoSession.phone,
          role: demoSession.role,
          can_view_dob: false,
          daily_search_limit: 50,
          daily_card_limit: 30,
        };
        profileRef.current = demoProfile;
        setProfile(demoProfile);

        let rawAreas: Record<string, unknown>[] = [];
        let rawVoters: Record<string, unknown>[] = [];
        try {
          const res = await fetch("/api/demo/preview-voters", {
            cache: "no-store",
          });
          if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json?.areas)) {
              rawAreas = json.areas;
            }
            if (Array.isArray(json?.voters)) {
              rawVoters = json.voters;
            }
            if (json?.source === "fallback" || json?.source === "live_areas_only") {
              showToast(
                "লাইভ ভোটার লোড করতে Supabase-এ ডেমো RPC SQL রান করুন"
              );
            }
          }
        } catch {}
        if (!active) return;

        const mappedAreas: AreaRow[] = rawAreas.map((a) => ({
          id: String(a.id ?? ""),
          name: String(a.name ?? "এলাকা"),
          gender: a.gender === "female" ? "female" : "male",
        }));
        const mappedVoters: Voter[] = rawVoters.map((v) => ({
          id: String(v.id ?? ""),
          area_id: String(v.area_id ?? mappedAreas[0]?.id ?? ""),
          serial_no: "***",
          name: String(v.name ?? ""),
          voter_no: String(v.voter_no ?? ""),
          father_husband_name: String(
            v.father_husband_name ?? v.father_name ?? ""
          ),
          mother_name: String(v.mother_name ?? ""),
          occupation: String(v.occupation ?? v.profession ?? ""),
          birth_date: "**/**/****",
          address_full: String(v.address_full ?? v.address ?? ""),
          ward_name: String(v.ward_name ?? ""),
          gender: v.gender === "female" ? "female" : "male",
          age: v.age ? Number(v.age) : null,
          family_id: String(v.family_id ?? ""),
          is_starred: Boolean(v.is_starred),
          slip_given: Boolean(v.slip_given),
          campaign_tag: v.campaign_tag
            ? String(v.campaign_tag)
            : v.voter_tag
            ? String(v.voter_tag)
            : null,
          voter_status: v.voter_status
            ? String(v.voter_status)
            : v.status
            ? String(v.status)
            : "active",
          follow_up_note: String(v.follow_up_note ?? v.note ?? ""),
        }));

        setAreas(mappedAreas);
        setActiveAreaId((prev) =>
          prev === "all" || mappedAreas.some((a) => a.id === prev) ? prev : "all"
        );
        setAllVoters(mappedVoters);
        setAllUsers(DEMO_USERS as unknown as UserProfile[]);
        setOpinions(DEMO_OPINIONS as unknown as OpinionRow[]);
        setVolunteerApps(
          DEMO_VOLUNTEER_APPS as unknown as VolunteerApplicationRow[]
        );
        setInboxMessages(DEMO_INBOX_MESSAGES as unknown as InboxMessageRow[]);
        setLoading(false);
        return;
      }

      let uid = userId;
      if (!uid) {
        try {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          uid = session?.user?.id;
          if (!uid && typeof navigator !== "undefined" && navigator.onLine) {
            await new Promise((r) => setTimeout(r, 350));
            const { data: retry } = await supabase.auth.getSession();
            uid = retry.session?.user?.id;
          }
        } catch {}
      }
      if (!active) return;

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        const ok = await hydrateFromOffline(uid);
        if (ok) return;
      }

      if (!uid) {
        setLoading(false);
        return;
      }

      // Instant cache-first hydration so UI opens immediately while fresh data syncs
      void hydrateFromOffline(uid);

      let p: any = null;
      let areaList: any[] | null = null;
      let settingsRes: any = null;
      try {
        const [userRes, areasRes, fetchedSettings] = await Promise.all([
          supabase.from("users").select("*").eq("id", uid).single(),
          supabase.from("areas").select("*").is("deleted_at", null).order("name"),
          fetchSiteSettings(),
        ]);
        p = userRes.data;
        areaList = areasRes.data;
        settingsRes = fetchedSettings;
      } catch {}
      if (!active) return;
      if (!p) {
        const ok = await hydrateFromOffline(uid);
        if (!ok) setLoading(false);
        return;
      }
      if (p?.is_suspended) {
        clearLocalSessionToken();
        await supabase.auth.signOut();
        window.location.replace("/?login=1");
        return;
      }
      const singleSessionCheck = await checkSingleDeviceSession(uid);
      if (!active) return;
      if (!singleSessionCheck.valid) {
        clearLocalSessionToken();
        await supabase.auth.signOut();
        window.location.replace("/?login=1&session_kicked=1");
        return;
      }
      if (!isAdminRole(p?.role) && settingsRes?.maintenanceMode) {
        window.location.replace("/maintenance");
        return;
      }
      profileRef.current = p as UserProfile;
      setProfile(p as UserProfile);

      const orderedAreas = applySavedAreaOrder((areaList as AreaRow[]) || []);
      setAreas(orderedAreas);
      if (orderedAreas[0]) setUploadAreaId(orderedAreas[0].id);

      if (isManagerRole(p?.role)) {
        const { data: ma } = await supabase
          .from("manager_areas")
          .select("area_id")
          .eq("manager_id", uid);
        const ids = (ma || []).map((x: { area_id: string }) => x.area_id);
        myAreaIdsRef.current = ids;
        setMyAreaIds(ids);
        if (ids[0]) {
          setActiveAreaId((prev) =>
            prev && (prev === "all" ? false : ids.includes(prev))
              ? prev
              : ids[0]
          );
        }
      }
      await Promise.all([
        loadVoters(true),
        loadUserActivity(uid),
        loadUploads(),
        loadUserDobRequests(uid),
        loadSiteSettings(),
        loadInboxMessages(),
        ...(isAdminRole(p?.role) || isManagerRole(p?.role) ? [loadAdminData()] : []),
      ]);
      setLoading(false);
      if (!isAdminRole(p?.role) && !isManagerRole(p?.role)) {
        const [{ data: myOps }, { data: volTasks }, { data: volChecks }] =
          await Promise.all([
            supabase.rpc("get_my_opinions"),
            isVolunteerRole(p?.role)
              ? supabase
                  .from("volunteer_tasks")
                  .select("*")
                  .eq("volunteer_id", uid)
                  .order("created_at", { ascending: false })
              : Promise.resolve({ data: [] }),
            isVolunteerRole(p?.role)
              ? supabase
                  .from("volunteer_checkins")
                  .select("*")
                  .eq("volunteer_id", uid)
                  .order("created_at", { ascending: false })
                  .limit(100)
              : Promise.resolve({ data: [] }),
          ]);
        if (active && Array.isArray(myOps)) {
          setMyOpinions(myOps as OpinionRow[]);
        }
        if (active && isVolunteerRole(p?.role)) {
          setVolunteerTasks((volTasks as VolunteerTaskRow[]) || []);
          setVolunteerCheckins((volChecks as VolunteerCheckinRow[]) || []);
        }
      }
    };

    initDashboard();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!active) return;
        if (
          event === "SIGNED_IN" &&
          session?.user?.id &&
          !profileRef.current
        ) {
          initDashboard(session.user.id);
        } else if (event === "SIGNED_OUT") {
          profileRef.current = null;
          setProfile(null);
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [
    loadVoters,
    loadUserActivity,
    loadUploads,
    loadUserDobRequests,
    loadAdminData,
    loadSiteSettings,
  ]);

  useEffect(() => {
    if (!profile?.id || allVoters.length === 0) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    const now = new Date().toISOString();
    const timer = setTimeout(() => {
      saveOfflineSnapshot({
        userId: profile.id,
        savedAt: now,
        profile,
        areas,
        myAreaIds,
        voters: allVoters,
        printLayout,
        siteSettings,
        publicInfo,
      }).then(() => setOfflineSnapshotAt(now));
    }, 2500);
    return () => clearTimeout(timer);
  }, [profile, areas, myAreaIds, allVoters, printLayout, siteSettings, publicInfo]);

  useEffect(() => {
    if (!loading && !profile) {
      window.location.replace("/?login=1");
    }
  }, [loading, profile]);

  async function saveNotice(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setSavingNotice(true);
    try {
      const payload = JSON.stringify({
        enabled: noticeEnabled,
        title: noticeTitle.trim(),
        body: noticeBody.trim(),
        updated_at: new Date().toISOString(),
      });
      const { error } = await supabase
        .from("site_content")
        .upsert({ key: "notice_data", value: payload }, { onConflict: "key" });
      if (error) throw error;
      if (noticeEnabled && noticeTitle.trim()) {
        const pushRes = await triggerWebPush({
          eventType: "notice",
          title: `জরুরি নোটিশ: ${noticeTitle.trim()}`,
          body: noticeBody.trim() || "নতুন নোটিশ প্রকাশিত হয়েছে — বিস্তারিত দেখতে ট্যাপ করুন।",
          url: "/#notice",
        });
        if (pushRes.skipped) {
          showToast("নোটিশ প্রকাশিত ✓ (পুশ পাঠাতে Vercel-এ Key যোগ করে Redeploy করুন)");
        } else if ((pushRes.sent ?? 0) > 0) {
          showToast(`নোটিশ প্রকাশিত ও ${pushRes.sent}টি ফোনে পুশ পাঠানো হয়েছে ✓`);
        } else {
          showToast("নোটিশ প্রকাশিত হয়েছে ✓ (সাবস্ক্রাইব করা ফোন ০টি)");
        }
      } else {
        showToast("নোটিশ বন্ধ করা হয়েছে");
      }
    } catch (err: any) {
      showAlert("নোটিশ সেভ ব্যর্থ: " + (err?.message || ""), "error");
    } finally {
      setSavingNotice(false);
    }
  }

  async function saveSiteImages(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setSavingImages(true);
    try {
      const hero = heroImageUrl.trim() || DEFAULT_HERO_IMAGE;
      const about = aboutImageUrl.trim() || DEFAULT_ABOUT_IMAGE;
      const g = [0, 1, 2, 3].map(
        (i) => galleryUrls[i]?.trim() || DEFAULT_GALLERY[i]
      );
      const { error } = await supabase.from("site_content").upsert(
        [
          { key: "hero_image", value: hero },
          { key: "about_image", value: about },
          { key: "gallery_1", value: g[0] },
          { key: "gallery_2", value: g[1] },
          { key: "gallery_3", value: g[2] },
          { key: "gallery_4", value: g[3] },
        ],
        { onConflict: "key" }
      );
      if (error) throw error;
      setHeroImageUrl(hero);
      setAboutImageUrl(about);
      setGalleryUrls(g);
      showToast("সব ছবির লিংক আপডেট হয়েছে ✓");
    } catch (err: any) {
      showAlert("ছবি সেভ ব্যর্থ: " + (err?.message || ""), "error");
    } finally {
      setSavingImages(false);
    }
  }

  async function handleSavePublicInfo(nextInfo?: PublicInfoData) {
    if (guardDemoAction()) return;
    if (!canManagePublicInfo(role)) return;
    setSavingPublicInfo(true);
    try {
      await savePublicInfo(nextInfo || publicInfo);
      showToast("পাবলিক তথ্য সেভ হয়েছে ✓");
    } catch (err: any) {
      showAlert("তথ্য সেভ ব্যর্থ: " + (err?.message || ""), "error");
    } finally {
      setSavingPublicInfo(false);
    }
  }

  async function savePrintLayout() {
    if (guardDemoAction()) return;
    if (!isAdmin) return;
    setSavingPrintLayout(true);
    try {
      const serialized = JSON.stringify(printLayout);
      try {
        window.localStorage.setItem(PRINT_LAYOUT_STORAGE_KEY, serialized);
      } catch {}
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        showToast("অফলাইনে লোকাল প্রিন্ট ডিজাইন সেভ হয়েছে ✓");
        return;
      }
      const { error } = await supabase
        .from("site_content")
        .upsert(
          { key: "print_layout_config", value: serialized },
          { onConflict: "key" }
        );
      if (error) throw error;
      showToast("প্রিন্ট লেআউট সেভ হয়েছে ✓");
    } catch (err: any) {
      showAlert("প্রিন্ট লেআউট সেভ ব্যর্থ: " + (err?.message || ""), "error");
    } finally {
      setSavingPrintLayout(false);
    }
  }

  async function handleSaveSiteSettings(e: React.FormEvent) {
    e.preventDefault();
    if (guardDemoAction()) return;
    if (!canManageSettings(role)) return;
    setSavingSettings(true);
    try {
      await saveSiteSettings(siteSettings);
      showToast(
        siteSettings.maintenanceMode
          ? "মেইনটেন্যান্স মোড চালু হয়েছে ✓"
          : "সেটিংস সেভ হয়েছে ✓"
      );
    } catch (err: any) {
      showAlert("সেটিংস সেভ ব্যর্থ: " + (err?.message || ""), "error");
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleExportBackup(areaId: string) {
    if (guardDemoAction()) return;
    if (!canExportBackup(role)) return;
    setExportingBackup(true);
    try {
      const { count } = await downloadVoterExcelBackup({ areaId, areaMap });
      showToast(`Excel ব্যাকআপ ডাউনলোড হয়েছে (${toBn(count)} জন) ✓`);
    } catch (err: any) {
      showAlert("ব্যাকআপ ডাউনলোড ব্যর্থ: " + (err?.message || ""), "error");
    } finally {
      setExportingBackup(false);
    }
  }

  async function handleWipeAllData() {
    if (guardDemoAction()) return;
    if (!canWipeAllData(role) || wipeConfirmText.trim() !== "DELETE ALL")
      return;
    setWipingData(true);
    try {
      await downloadVoterExcelBackup({ areaId: "all", areaMap });
      const { error } = await supabase.rpc("soft_delete_all_data");
      if (error) throw new Error(error.message);
      setWipeConfirmText("");
      await Promise.all([loadVoters(true), loadUploads(), loadAdminData()]);
      showToast(
        "ব্যাকআপ ডাউনলোড হয়েছে এবং সব ডেটা রিসাইকেল বিনে পাঠানো হয়েছে ✓"
      );
    } catch (err: any) {
      showAlert("All Data Delete ব্যর্থ: " + (err?.message || ""), "error");
    } finally {
      setWipingData(false);
    }
  }

  async function handleClearCardMarks() {
    if (guardDemoAction()) return;
    if (!canManageSettings(role) || clearMarksConfirmText.trim() !== "CLEAR TAGS")
      return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      showAlert("ইন্টারনেট সংযোগ ছাড়া সব কার্ডের ট্যাগ/স্লিপ ক্লিয়ার করা যাবে না।", "warning");
      return;
    }
    setClearingCardMarks(true);
    try {
      const { error } = await supabase
        .from("voters")
        .update({
          slip_given: false,
          slip_given_at: null,
          slip_given_by: null,
          is_starred: false,
          campaign_tag: null,
          follow_up_note: null,
          voter_status: "active",
        })
        .eq("is_deleted", false);
      if (error) throw new Error(error.message);

      setAllVoters((prev) =>
        prev.map((v) => ({
          ...v,
          slip_given: false,
          slip_given_at: null,
          slip_given_by: null,
          is_starred: false,
          campaign_tag: null,
          follow_up_note: null,
          voter_status: "active",
        }))
      );
      setClearMarksConfirmText("");
      showToast("সব ভোটার কার্ডের স্লিপ, ট্যাগ, স্টার ও নোট ক্লিয়ার হয়েছে ✓");
    } catch (err: any) {
      showAlert("ট্যাগ ও স্লিপ ক্লিয়ার ব্যর্থ: " + (err?.message || ""), "error");
    } finally {
      setClearingCardMarks(false);
    }
  }

  async function handleRestoreBatch(batch: DeleteBatchRow) {
    if (!canViewRecycleBin(role)) return;
    setBusyBatchId(batch.id);
    try {
      const { error } = await supabase.rpc("restore_delete_batch", {
        p_batch_id: batch.id,
      });
      if (error) throw new Error(error.message);
      await Promise.all([loadVoters(true), loadUploads(), loadAdminData()]);
      showToast("ডেটা সফলভাবে ফেরত আনা হয়েছে ✓");
    } catch (err: any) {
      showAlert("ফেরত আনা ব্যর্থ: " + (err?.message || ""), "error");
    } finally {
      setBusyBatchId(null);
    }
  }

  function handlePurgeBatch(batch: DeleteBatchRow) {
    if (!canViewRecycleBin(role)) return;
    showConfirm(
      `"${batch.label}" স্থায়ীভাবে মুছে ফেলবেন? এরপর আর ফেরানো যাবে না।`,
      async () => {
        setBusyBatchId(batch.id);
        try {
          const { error } = await supabase.rpc("purge_delete_batch", {
            p_batch_id: batch.id,
          });
          if (error) throw new Error(error.message);
          await loadAdminData();
          showToast("স্থায়ীভাবে ডিলিট হয়েছে ✓");
        } catch (err: any) {
          showAlert("স্থায়ী ডিলিট ব্যর্থ: " + (err?.message || ""), "error");
        } finally {
          setBusyBatchId(null);
        }
      },
      "danger",
      "স্থায়ী ডিলিট"
    );
  }

  async function handlePurgeExpiredBatches() {
    if (!canViewRecycleBin(role)) return;
    setPurgingExpired(true);
    try {
      const { error } = await supabase.rpc("purge_expired_delete_batches");
      if (error) throw new Error(error.message);
      await loadAdminData();
      showToast("মেয়াদোত্তীর্ণ ব্যাচ পরিষ্কার হয়েছে ✓");
    } catch (err: any) {
      showAlert("পরিষ্কার ব্যর্থ: " + (err?.message || ""), "error");
    } finally {
      setPurgingExpired(false);
    }
  }

  async function compressImageToDataUrl(
    file: File,
    maxDim = 420,
    asPng = false
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("ছবি পড়া যায়নি"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("অবৈধ ছবি ফাইল"));
        img.onload = () => {
          const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * ratio));
          const h = Math.max(1, Math.round(img.height * ratio));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(String(reader.result || ""));
            return;
          }
          if (!asPng) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, w, h);
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(
            asPng
              ? canvas.toDataURL("image/png")
              : canvas.toDataURL("image/jpeg", 0.84)
          );
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  async function uploadPrintAsset(
    file: File,
    kind: "logo" | "watermark" | "candidate" | "symbol"
  ): Promise<string> {
    try {
      const ext = (file.name.split(".").pop() || "png").toLowerCase();
      const path = `print/${kind}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("site-assets")
        .upload(path, file, { upsert: true });
      if (!error) {
        return supabase.storage.from("site-assets").getPublicUrl(path).data
          .publicUrl;
      }
    } catch {
      // Fallback below when storage bucket RLS blocks direct upload
    }
    return compressImageToDataUrl(
      file,
      kind === "symbol" ? 320 : 420,
      kind === "symbol" || kind === "logo"
    );
  }

  async function markOpinionRead(id: string) {
    if ((!isAdmin && !isManager) || !profile?.id) return;
    const { error } = await supabase
      .from("opinion_reads")
      .upsert(
        { opinion_id: id, user_id: profile.id },
        { onConflict: "opinion_id,user_id", ignoreDuplicates: true }
      );
    if (error) {
      showAlert("আপডেট হয়নি: " + error.message, "error");
      return;
    }
    setOpinions((prev) =>
      prev.map((o) => (o.id === id ? { ...o, is_read: true } : o))
    );
    showToast("পঠিত মার্ক করা হয়েছে");
  }

  async function updateOpinionTracking(
    id: string,
    patch: {
      status?: "নতুন" | "চলছে" | "সমাধান";
      assigned_to?: string | null;
      admin_reply?: string;
    }
  ) {
    if (!isAdmin && !isManager) return;
    const { data, error } = await supabase.rpc("update_opinion_tracking", {
      p_opinion_id: id,
      p_status: patch.status ?? null,
      p_assigned_to: patch.assigned_to ?? null,
      p_clear_assigned: patch.assigned_to === null,
      p_admin_reply:
        patch.admin_reply !== undefined ? patch.admin_reply : null,
    });
    if (error) {
      showAlert("আপডেট ব্যর্থ: " + error.message, "error");
      return;
    }
    if (data) {
      setOpinions((prev) =>
        prev.map((o) =>
          o.id === id ? { ...(data as OpinionRow), is_read: o.is_read } : o
        )
      );
      showToast("অভিযোগ আপডেট হয়েছে ✓");
    }
  }

  async function deleteOpinion(id: string) {
    if (!canDeleteOpinions(role)) return;
    showConfirm(
      "এই অভিযোগ ডিলিট করবেন?",
      async () => {
        const { data, error } = await supabase
          .from("opinions")
          .delete()
          .eq("id", id)
          .select("id");
        if (error) {
          showAlert("ডিলিট ব্যর্থ: " + error.message, "error");
          return;
        }
        if (!data || data.length === 0) {
          showAlert(
            "ডাটাবেস থেকে ডিলিট হয়নি (Supabase RLS DELETE পলিসি চেক করুন)।",
            "warning",
            "অনুমতি নেই"
          );
          return;
        }
        setOpinions((prev) => prev.filter((o) => o.id !== id));
        showToast("অভিযোগ ডিলিট হয়েছে ✓");
      },
      "danger",
      "অভিযোগ ডিলিট"
    );
  }

  async function deleteRequestRow(reqId: string) {
    if (!isAdmin) return;
    showConfirm(
      "এই রিকোয়েস্ট ডিলিট করবেন?",
      async () => {
        const { data, error } = await supabase
          .from("delete_requests")
          .delete()
          .eq("id", reqId)
          .select("id");
        if (error) {
          showAlert("ডিলিট ব্যর্থ: " + error.message, "error");
          return;
        }
        if (!data || data.length === 0) {
          showAlert(
            "ডাটাবেস থেকে ডিলিট হয়নি (Supabase RLS DELETE পলিসি চেক করুন)।",
            "warning",
            "অনুমতি নেই"
          );
          return;
        }
        setRequests((prev) => prev.filter((r) => r.id !== reqId));
        showToast("রিকোয়েস্ট ডিলিট হয়েছে ✓");
      },
      "danger",
      "রিকোয়েস্ট ডিলিট"
    );
  }

  async function recordActivity(field: "search_count" | "card_open_count") {
    if (!profile?.id) return;
    const today = getTodayStr();
    const currentVal =
      field === "search_count"
        ? todayCountRef.current
        : cardOpensRef.current;
    await supabase
      .from("user_daily_activity")
      .upsert(
        { user_id: profile.id, activity_date: today, [field]: currentVal },
        { onConflict: "user_id,activity_date" }
      );
  }

  const performSearch = useCallback(
    async (explicitQ?: string, explicitSlip?: "all" | "given") => {
      const q = (explicitQ ?? query).trim();
      const slipMode = explicitSlip ?? slipFilter;
      if (
        q.length < 1 &&
        slipMode !== "given" &&
        wardFilter === "all" &&
        tagFilter === "all" &&
        genderFilter === "all"
      ) {
        setSearched(false);
        setResults([]);
        return;
      }
      if (isUser && !siteSettings.allowUserSearch) {
        showAlert("বর্তমানে ইউজার সার্চ সাময়িকভাবে বন্ধ আছে।", "warning");
        return;
      }
      if (isUser && todayCountRef.current >= dailySearchLimit && q.length >= 1) {
        showAlert(`আজকের ${dailySearchLimit}টি সার্চের লিমিট শেষ!`, "warning");
        return;
      }
      let pool = voters;
      if (genderFilter !== "all")
        pool = pool.filter((v) => v.gender === genderFilter);
      if (!isUser && wardFilter !== "all")
        pool = pool.filter((v) => (v.ward_name || "সাধারণ") === wardFilter);
      if (!isUser && tagFilter !== "all" && tagFilter !== "all_list") {
        if (tagFilter === "unclear") {
          pool = pool.filter((v) =>
            (v.follow_up_note || "").includes("[অস্পষ্ট:")
          );
        } else if (tagFilter.startsWith("tag:")) {
          const t = tagFilter.slice(4);
          pool = pool.filter((v) => v.campaign_tag === t);
        } else if (tagFilter.startsWith("status:")) {
          const s = tagFilter.slice(7);
          pool = pool.filter((v) => (v.voter_status || "active") === s);
        }
      }
      if (slipMode === "given") pool = pool.filter((v) => v.slip_given);
      let finalList: { voter: Voter; score: number }[] = [];
      if (
        q.length < 1 &&
        (slipMode === "given" ||
          wardFilter !== "all" ||
          tagFilter !== "all" ||
          genderFilter !== "all")
      ) {
        finalList = pool
          .slice(0, isUser ? 20 : 300)
          .map((voter) => ({ voter, score: 100 }));
      } else {
        finalList = pool
          .map((v) => {
            let score = 0;
            if (searchField === "all") {
              score = Math.max(
                fuzzyScore(q, v.name),
                fuzzyScore(q, v.father_husband_name) - 4,
                fuzzyScore(q, v.mother_name) - 5,
                fuzzyScore(q, v.serial_no)
              );
            } else {
              score = fuzzyScore(
                q,
                {
                  name: v.name,
                  father: v.father_husband_name,
                  mother: v.mother_name,
                  address: v.address_full,
                  serial: v.serial_no,
                }[searchField]
              );
            }
            return { voter: v, score };
          })
          .filter((x) => x.score >= 55)
          .sort((a, b) => b.score - a.score)
          .slice(0, isUser ? 20 : 100);
      }
      setResults(finalList);
      setSearched(true);
      if (q.length >= 1) {
        queueViewActivity("search", {
          query: q,
          field: searchField,
          count: finalList.length,
        });
      }
      if (isUser && profile?.id && q.length >= 1) {
        todayCountRef.current += 1;
        setTodayCount(todayCountRef.current);
        await recordActivity("search_count");
      }
    },
    [
      query,
      searchField,
      genderFilter,
      slipFilter,
      wardFilter,
      tagFilter,
      voters,
      isUser,
      dailySearchLimit,
      profile,
      siteSettings.allowUserSearch,
    ]
  );

  useEffect(() => {
    setWardFilter("all");
  }, [activeAreaId]);

  useEffect(() => {
    if (isUser) return;
    if (
      (slipFilter === "given" || wardFilter !== "all" || tagFilter !== "all") &&
      query.trim().length === 0
    ) {
      performSearch("", slipFilter);
      return;
    }
    const q = query.trim();
    if (q.length < 2) {
      setSearched(false);
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      performSearch(q);
    }, 600);
    return () => clearTimeout(timer);
  }, [
    isUser,
    query,
    searchField,
    genderFilter,
    slipFilter,
    wardFilter,
    tagFilter,
    activeAreaId,
    voters.length,
  ]);

  function pushModal(m: ModalState) {
    setModalStack((prev) => [...prev, m]);
  }
  function closeModal() {
    setModalStack((prev) => prev.slice(0, -1));
  }
  function openVoterCard(v: Voter) {
    if (isUser && !siteSettings.allowUserCardOpen) {
      showAlert("বর্তমানে কার্ড দেখা সাময়িকভাবে বন্ধ আছে।", "warning");
      return;
    }
    if ((isUser || isVolunteer) && cardOpensRef.current >= dailyCardLimit) {
      showAlert(`আজকের ${dailyCardLimit}টি কার্ড দেখার লিমিট শেষ!`, "warning");
      return;
    }
    if (isUser || isVolunteer) {
      cardOpensRef.current += 1;
      setCardOpens(cardOpensRef.current);
      recordActivity("card_open_count");
    }
    queueViewActivity(
      "card_open",
      { name: v.name, serial_no: v.serial_no },
      v.id
    );
    pushModal({ type: "voter", voter: v });
  }
  function openFamilyFromVoter(v: Voter) {
    pushModal({ type: "family", voter: v });
  }

  async function requestDobForVoter(v: Voter) {
    if (!profile?.id || hasGlobalDob || approvedDobVoterIds.includes(v.id))
      return;
    if (pendingDobVoterIds.includes(v.id)) {
      showToast("রিকোয়েস্ট ইতিমধ্যে অপেক্ষমাণ");
      return;
    }
    const { error } = await supabase.from("delete_requests").insert({
      voter_id: v.id,
      requested_by: profile.id,
      request_type: "dob_view",
      reason: `জন্ম তারিখ দেখার অনুমতি: ${v.name} (ক্রমিক ${toBn(v.serial_no)})`,
    });
    if (error) {
      showAlert("রিকোয়েস্ট পাঠানো যায়নি: " + error.message, "error");
      return;
    }
    setPendingDobVoterIds((prev) => [...prev, v.id]);
    triggerWebPush({
      eventType: "request",
      title: "নতুন জন্ম তারিখ দেখার রিকোয়েস্ট",
      body: `${profile.name || profile.email} — ${v.name} (ক্রমিক ${toBn(v.serial_no)})`,
      url: "/dashboard",
    });
    showAlert("রিকোয়েস্ট পাঠানো হয়েছে।", "success");
  }

  async function approveDob(userId: string) {
    if (!isAdmin) return;
    await supabase
      .from("users")
      .update({ can_view_dob: true, dob_request_pending: false })
      .eq("id", userId);
    await loadAdminData();
    showToast("অনুমোদন দেওয়া হয়েছে");
  }

  async function rejectDob(userId: string) {
    if (!isAdmin) return;
    await supabase
      .from("users")
      .update({ dob_request_pending: false })
      .eq("id", userId);
    await loadAdminData();
    showToast("প্রত্যাখ্যান করা হয়েছে");
  }

  const syncOfflineQueueNow = useCallback(
    async (silent = true) => {
      setSyncingOffline(true);
      try {
        const { syncedCount, remainingCount } = await flushOfflineSlipQueue();
        setPendingSyncCount(remainingCount);
        if (syncedCount > 0) {
          await loadVoters(true);
          if (!silent) {
            showToast(`${toBn(syncedCount)}টি অফলাইন মার্ক sync হয়েছে ✓`);
          }
        }
      } catch (err: any) {
        if (!silent) {
          showAlert("Sync ব্যর্থ: " + (err?.message || ""), "error");
        }
      } finally {
        setSyncingOffline(false);
      }
    },
    [loadVoters]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    getPendingSlipEvents().then((list) => {
      setPendingSyncCount(list.length);
      if (list.length > 0 && navigator.onLine) {
        syncOfflineQueueNow(true);
      }
    });
    const onOnline = () => {
      setIsOnline(true);
      syncOfflineQueueNow(false);
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [syncOfflineQueueNow]);

  async function applySlipEvents(targetVoters: Voter[], slipGiven: boolean) {
    if (isUser) {
      showAlert("আপনার রোলে এই কাজ করা যাবে না", "warning");
      return;
    }
    if (targetVoters.length === 0) return;
    const now = new Date().toISOString();
    const targetIds = new Set(targetVoters.map((v) => v.id));

    const updater = (x: Voter): Voter =>
      targetIds.has(x.id)
        ? {
            ...x,
            slip_given: slipGiven,
            slip_given_at: slipGiven ? now : null,
            slip_given_by: slipGiven ? profile?.id : null,
          }
        : x;

    setAllVoters((prev) => prev.map(updater));
    setResults((prev) =>
      prev.map((r) =>
        targetIds.has(r.voter.id) ? { ...r, voter: updater(r.voter) } : r
      )
    );
    setModalStack((prev) =>
      prev.map((m) =>
        targetIds.has(m.voter.id) ? { ...m, voter: updater(m.voter) } : m
      )
    );

    const events: OfflineSlipEvent[] = targetVoters.map((v) => ({
      client_event_id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${v.id}-${Math.random().toString(36).slice(2)}`,
      voter_id: v.id,
      slip_given: slipGiven,
      acted_at: now,
    }));

    const queuedTotal = await enqueueSlipEvents(events);
    setPendingSyncCount(queuedTotal);

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      showToast(
        `${toBn(targetVoters.length)}টি মার্ক ডিভাইসে জমা হয়েছে (নেট এলে sync হবে)`
      );
      return;
    }

    try {
      const { remainingCount } = await flushOfflineSlipQueue();
      setPendingSyncCount(remainingCount);
      if (remainingCount === 0) {
        showToast(
          targetVoters.length > 1
            ? `✓ ${toBn(targetVoters.length)} জনের স্লিপ মার্ক হয়েছে`
            : slipGiven
            ? "✓ স্লিপ দেওয়া হয়েছে"
            : "স্লিপ মার্ক সরানো হয়েছে"
        );
      } else {
        showToast("ডিভাইসে জমা হয়েছে — নেট এলে sync হবে");
      }
    } catch {
      showToast("নেট দুর্বল — ডিভাইসে জমা আছে, নেট এলে sync হবে");
    }
  }

  async function toggleSlipGiven(v: Voter) {
    if (guardDemoAction()) return;
    await applySlipEvents([v], !v.slip_given);
  }

  async function handleBulkMarkSlip(
    targetVoters: Voter[],
    slipGiven: boolean
  ) {
    if (guardDemoAction()) return;
    await applySlipEvents(targetVoters, slipGiven);
  }

  async function toggleStar(v: Voter) {
    if (guardDemoAction()) return;
    if (isUser) return;
    const newVal = !v.is_starred;
    const updater = (x: Voter): Voter =>
      x.id === v.id ? { ...x, is_starred: newVal } : x;
    setAllVoters((prev) => prev.map(updater));
    setResults((prev) =>
      prev.map((r) => (r.voter.id === v.id ? { ...r, voter: updater(r.voter) } : r))
    );
    setModalStack((prev) =>
      prev.map((m) => (m.voter.id === v.id ? { ...m, voter: updater(m.voter) } : m))
    );
    const { error } = await supabase
      .from("voters")
      .update({ is_starred: newVal })
      .eq("id", v.id);
    if (error) {
      showAlert("আপডেট ব্যর্থ: " + error.message, "error");
      loadVoters(true);
    }
  }

  function handleDeleteVoter(v: Voter) {
    if (guardDemoAction()) return;
    if (isAdmin) {
      showConfirm(
        "এই ভোটার ডিলিট করবেন?",
        async () => {
          const { error } = await supabase
            .from("voters")
            .update({ is_deleted: true })
            .eq("id", v.id);
          if (error) {
            showAlert("ডিলিট ব্যর্থ: " + error.message, "error");
            return;
          }
          closeModal();
          loadVoters(true);
          showToast("ভোটার ডিলিট হয়েছে");
        },
        "danger"
      );
    } else if (isManager) {
      showPrompt("ডিলিট করার কারণ লিখুন:", async (reason) => {
        if (!reason.trim()) return;
        const { error } = await supabase.from("delete_requests").insert({
          voter_id: v.id,
          requested_by: profile?.id,
          request_type: "delete",
          reason: reason.trim(),
        });
        if (error) {
          showAlert("রিকোয়েস্ট পাঠানো যায়নি: " + error.message, "error");
          return;
        }
        showAlert("ডিলিট রিকোয়েস্ট পাঠানো হয়েছে।", "success");
      });
    }
  }

  async function copyVoterInfo(v: Voter) {
    const text = `নাম: ${v.name}\nপিতা/স্বামী: ${v.father_husband_name}\nমাতা: ${v.mother_name}\nপেশা: ${v.occupation}\nজন্ম: ${formatDob(
      v.birth_date,
      canViewVoterDob(v.id)
    )}\nঠিকানা: ${v.address_full}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast("কপি হয়েছে ✓");
    } catch {}
  }

  async function saveVoterPicture(v: Voter) {
    const blob = await generateVoterCardBlob(
      v,
      areaMap[v.area_id] || "বনভেটি",
      !canViewVoterDob(v.id),
      formatDob(v.birth_date, canViewVoterDob(v.id))
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${v.name}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast("ছবি সেভ হয়েছে ✓");
  }

  async function shareVoterInfo(v: Voter) {
    const text = `নাম: ${v.name}\nপিতা/স্বামী: ${v.father_husband_name}\nমাতা: ${v.mother_name}\nঠিকানা: ${v.address_full}`;
    if ((navigator as any).share) {
      try {
        await (navigator as any).share({ title: v.name, text });
        return;
      } catch {}
    }
    await navigator.clipboard.writeText(text);
    showToast("তথ্য কপি হয়েছে ✓");
  }

  const processExcelFiles = useCallback(
    async (fileList: File[]) => {
      const validFiles = fileList.filter((f) => /\.(xlsx|xls|pdf)$/i.test(f.name));
      if (validFiles.length === 0 || !uploadAreaId) return;
      setUploading(true);
      setUploadLogs([]);
      setUploadMsg(`${toBn(validFiles.length)}টি ফাইল প্রসেস হচ্ছে...`);
      let totalImported = 0;

      for (const file of validFiles) {
        try {
          if (/\.pdf$/i.test(file.name)) {
            const res = await parseVoterPdf(file, uploadAreaId, uploadGender);
            if (res.isScannedOrEmpty || res.voters.length === 0) {
              setUploadLogs((prev) => [
                ...prev,
                {
                  name: file.name,
                  status:
                    "PDF থেকে টেক্সট পড়া যায়নি (স্ক্যান করা ছবি হলে আগে OCR/Excel করুন)",
                  ok: false,
                },
              ]);
              continue;
            }
            setPdfPreview({
              fileName: file.name,
              voters: res.voters,
              unclearCount: res.unclearCount,
              totalPages: res.totalPages,
            });
            setUploadLogs((prev) => [
              ...prev,
              {
                name: file.name,
                status: `PDF থেকে ${toBn(res.voters.length)} জন পড়া হয়েছে (${toBn(
                  res.unclearCount
                )} জনের অস্পষ্ট তথ্য) — নিচে প্রিভিউ দেখুন`,
                ok: true,
              },
            ]);
            continue;
          }

          const { data: upData, error: upErr } = await supabase
            .from("uploads")
            .insert({
              filename: file.name,
              area_id: uploadAreaId,
              gender: uploadGender,
              row_count: 0,
              uploaded_by: profile?.id,
            })
            .select("id")
            .single();
          if (upErr) throw upErr;

          const parsed = await parseVoterExcel(
            file,
            uploadAreaId,
            uploadGender,
            upData.id
          );
          let added = 0;
          for (let i = 0; i < parsed.length; i += 100) {
            const { data: inserted, error } = await supabase
              .from("voters")
              .upsert(parsed.slice(i, i + 100), {
                onConflict: "area_id,gender,voter_no",
                ignoreDuplicates: true,
              })
              .select("id");
            if (error) throw error;
            added += inserted?.length ?? 0;
          }
          await supabase
            .from("uploads")
            .update({ row_count: added })
            .eq("id", upData.id);
          totalImported += added;
          setUploadLogs((prev) => [
            ...prev,
            {
              name: file.name,
              status: `নতুন ${toBn(added)} জন, আগে থেকে ছিল ${toBn(
                parsed.length - added
              )} জন`,
              ok: true,
            },
          ]);
        } catch (err: any) {
          setUploadLogs((prev) => [
            ...prev,
            {
              name: file.name,
              status: err?.message || "আপলোড ব্যর্থ",
              ok: false,
            },
          ]);
        }
      }

      if (totalImported > 0) {
        setUploadMsg(
          `সম্পন্ন — মোট ${toBn(totalImported)} জন নতুন ভোটার যোগ হয়েছে।`
        );
        await Promise.all([loadVoters(true), loadUploads()]);
      } else {
        setUploadMsg("প্রসেস সম্পন্ন — নিচের প্রিভিউ বা লগ দেখুন।");
      }
      setUploading(false);
    },
    [uploadAreaId, uploadGender, profile?.id, loadVoters, loadUploads]
  );

  async function importPdfPreview(overwriteExisting = false) {
    if (!pdfPreview || !uploadAreaId || pdfPreview.voters.length === 0) return;
    setUploading(true);
    try {
      const { data: upData, error: upErr } = await supabase
        .from("uploads")
        .insert({
          filename: pdfPreview.fileName,
          area_id: uploadAreaId,
          gender: uploadGender,
          row_count: 0,
          uploaded_by: profile?.id,
        })
        .select("id")
        .single();
      if (upErr) throw upErr;

      const dedupMap = new Map<string, any>();
      for (const item of pdfPreview.voters) {
        const { unclear_fields: _u, ...rest } = item;
        if (!dedupMap.has(rest.voter_no)) {
          dedupMap.set(rest.voter_no, {
            ...rest,
            area_id: uploadAreaId,
            gender: uploadGender,
            upload_id: upData.id,
            is_deleted: false,
          });
        }
      }
      const rows = Array.from(dedupMap.values());

      let affected = 0;
      for (let i = 0; i < rows.length; i += 100) {
        const { data: inserted, error } = await supabase
          .from("voters")
          .upsert(rows.slice(i, i + 100), {
            onConflict: "area_id,gender,voter_no",
            ignoreDuplicates: !overwriteExisting,
          })
          .select("id");
        if (error) throw error;
        affected += inserted?.length ?? 0;
      }

      const existingCount = Math.max(0, rows.length - affected);
      if (affected === 0 && !overwriteExisting) {
        await supabase.from("uploads").delete().eq("id", upData.id);
        setUploadMsg(
          `সব ${toBn(rows.length)} জন ভোটার আগে থেকেই এই এলাকায় আছে! তথ্য আপডেট করতে চাইলে "আগে থাকা ভোটার আপডেট করুন" টিক দিয়ে সেভ করুন।`
        );
        showToast(`সব ${toBn(rows.length)} জন আগে থেকেই আছে`);
      } else {
        await supabase
          .from("uploads")
          .update({ row_count: affected })
          .eq("id", upData.id);

        setUploadMsg(
          overwriteExisting
            ? `PDF থেকে ${toBn(affected)} জন ভোটার আপডেট/সেভ হয়েছে! (${toBn(
                pdfPreview.unclearCount
              )} জনের অস্পষ্ট তথ্য কার্ডে মার্ক করা আছে)`
            : `নতুন ${toBn(affected)} জন যোগ হয়েছে, আগে থেকে ছিল ${toBn(
                existingCount
              )} জন (${toBn(pdfPreview.unclearCount)} জনের অস্পষ্ট তথ্য)`
        );
        setPdfPreview(null);
        setActiveAreaId(uploadAreaId);
        await Promise.all([loadVoters(true), loadUploads()]);
        showToast(`PDF থেকে ${toBn(affected)} জন ভোটার সেভ হয়েছে ✓`);
      }
    } catch (err: any) {
      showAlert(err?.message || "PDF ইমপোর্ট ব্যর্থ হয়েছে।", "error");
    } finally {
      setUploading(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    if (files.length === 0) return;
    await processExcelFiles(files);
  }

  function deleteUpload(u: UploadRow) {
    if (!isAdmin) return;
    showConfirm(
      `"${u.filename}" ডিলিট করবেন?`,
      async () => {
        setDeletingUploadId(u.id);
        try {
          const { error } = await supabase.rpc("soft_delete_upload", {
            p_upload_id: u.id,
          });
          if (error) throw new Error(error.message);
          showToast("রিসাইকেল বিনে পাঠানো হয়েছে ✓");
        } catch (err: any) {
          showAlert("ডিলিট ব্যর্থ: " + err.message, "error");
        } finally {
          setDeletingUploadId(null);
          await Promise.all([loadVoters(true), loadUploads(), loadAdminData()]);
        }
      },
      "danger"
    );
  }

  async function updateUserRole(userId: string, newRole: string) {
    if (!isAdmin) return;
    const targetUser = allUsers.find((u) => u.id === userId);
    if (!targetUser) return;

    if (!canChangeUserRole(role, targetUser.role, newRole)) {
      showAlert(
        "আপনার রোলে এই ইউজারের রোল পরিবর্তন করার অনুমতি নেই।",
        "warning",
        "অনুমতি নেই"
      );
      return;
    }

    if (targetUser.role === "super_admin" && newRole !== "super_admin") {
      const otherSuperAdmins = allUsers.filter(
        (u) => u.role === "super_admin" && u.id !== userId
      );
      if (otherSuperAdmins.length === 0) {
        showAlert(
          "শেষ সুপার অ্যাডমিনকে সরানো যাবে না।",
          "warning",
          "অনুমতি নেই"
        );
        return;
      }
    }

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
      showAlert(
        "ডাটাবেসে রোল আপডেট হয়নি (Supabase users টেবিলের UPDATE RLS পলিসি চেক করুন)।",
        "warning",
        "অনুমতি নেই"
      );
      return;
    }
    setAllUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
    );
    showToast("রোল আপডেট হয়েছে ✓");
  }

  async function updateUserLimit(
    userId: string,
    field: "daily_card_limit" | "daily_search_limit",
    value: number
  ) {
    if (!isAdmin || isNaN(value) || value < 0) return;
    await supabase
      .from("users")
      .update({ [field]: value })
      .eq("id", userId);
    await loadAdminData();
  }

  function resetUserActivity(userId: string, userName: string) {
    if (!isAdmin) return;
    showConfirm(
      `"${userName}" এর আজকের লিমিট রিসেট করবেন?`,
      async () => {
        await supabase
          .from("user_daily_activity")
          .delete()
          .eq("user_id", userId)
          .eq("activity_date", getTodayStr());
        await loadAdminData();
        showToast("রিসেট হয়েছে");
      },
      "warning"
    );
  }

  function toggleUserSuspend(target: UserProfile) {
    if (!isAdmin) return;
    const label = target.name || target.email || "ইউজার";
    if (target.is_suspended) {
      showConfirm(
        `"${label}" এর সাসপেনশন তুলে অ্যাকাউন্ট চালু করবেন?`,
        async () => {
          const { error } = await supabase.rpc("toggle_user_suspend", {
            p_user_id: target.id,
            p_suspend: false,
            p_reason: null,
          });
          if (error) {
            showAlert("আপডেট ব্যর্থ: " + error.message, "error");
            return;
          }
          await loadAdminData();
          showToast("অ্যাকাউন্ট পুনরায় চালু হয়েছে ✓");
        },
        "info"
      );
      return;
    }

    showPrompt(
      `"${label}" কে ব্লক/সাসপেন্ড করার কারণ লিখুন (ঐচ্ছিক):`,
      async (reason) => {
        const { error } = await supabase.rpc("toggle_user_suspend", {
          p_user_id: target.id,
          p_suspend: true,
          p_reason: reason.trim() || null,
        });
        if (error) {
          showAlert("সাসপেন্ড ব্যর্থ: " + error.message, "error");
          return;
        }
        await loadAdminData();
        showToast("অ্যাকাউন্ট সাসপেন্ড করা হয়েছে ✓");
      },
      ""
    );
  }

  async function toggleManagerArea(managerId: string, areaId: string) {
    if (!isAdmin) return;
    const ex = managerAreas.find(
      (m) => m.manager_id === managerId && m.area_id === areaId
    );
    let err: any = null;
    if (ex) {
      const res = await supabase
        .from("manager_areas")
        .delete()
        .eq("manager_id", managerId)
        .eq("area_id", areaId);
      err = res.error;
    } else {
      const res = await supabase
        .from("manager_areas")
        .insert({ manager_id: managerId, area_id: areaId });
      err = res.error;
    }

    if (err) {
      const { data: sess } = await supabase.auth.getSession();
      const accessToken = sess?.session?.access_token;
      if (accessToken) {
        try {
          const apiRes = await fetch("/api/admin/toggle-manager-area", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ managerId, areaId }),
          });
          const json = await apiRes.json();
          if (apiRes.ok && json?.ok) {
            await loadAdminData();
            showToast(json.assigned ? "এলাকা যুক্ত হয়েছে ✓" : "এলাকা সরানো হয়েছে ✓");
            return;
          }
          showAlert(json?.error || err.message || "এলাকা পরিবর্তন করা যায়নি।", "error");
          return;
        } catch (fetchErr: any) {
          showAlert(fetchErr?.message || err.message || "এলাকা পরিবর্তন করা যায়নি।", "error");
          return;
        }
      }
      showAlert(err.message || "এলাকা পরিবর্তন করা যায়নি।", "error");
      return;
    }

    await loadAdminData();
    showToast(ex ? "এলাকা সরানো হয়েছে ✓" : "এলাকা যুক্ত হয়েছে ✓");
  }

  async function handleAddArea(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin || !newAreaName.trim()) return;
    setAddingArea(true);
    await supabase.from("areas").insert({
      name: newAreaName.trim(),
      union_name: "৫ নং খরনা ইউনিয়ন",
      district: "শাজাহানপুর, বগুড়া",
    });
    setNewAreaName("");
    setAddingArea(false);
    await loadAdminData();
    showToast("এলাকা যোগ হয়েছে");
  }

  function renameArea(area: AreaRow) {
    if (!isAdmin) return;
    showPrompt(
      "নতুন নাম:",
      async (nm) => {
        if (!nm.trim()) return;
        await supabase
          .from("areas")
          .update({ name: nm.trim() })
          .eq("id", area.id);
        await loadAdminData();
        showToast("নাম পরিবর্তন হয়েছে");
      },
      area.name
    );
  }

  function deleteArea(area: AreaRow) {
    if (!isAdmin) return;
    showConfirm(
      `"${area.name}" ডিলিট করবেন?`,
      async () => {
        try {
          const { error } = await supabase.rpc("soft_delete_area", {
            p_area_id: area.id,
          });
          if (error) throw new Error(error.message);
          showToast("এলাকা রিসাইকেল বিনে পাঠানো হয়েছে ✓");
        } catch (err: any) {
          showAlert("ডিলিট ব্যর্থ: " + err.message, "error");
        } finally {
          await Promise.all([loadAdminData(), loadVoters(true), loadUploads()]);
        }
      },
      "danger"
    );
  }

  async function submitVoterCorrection(
    voterId: string,
    field: string,
    correctValue: string,
    reason?: string
  ): Promise<boolean> {
    if (guardDemoAction()) return false;
    if (!profile?.id) return false;
    const { error } = await supabase.rpc("submit_voter_correction", {
      p_voter_id: voterId,
      p_field: field,
      p_correct_value: correctValue.trim(),
      p_reason: reason?.trim() || null,
    });
    if (error) {
      showAlert("সংশোধন অনুরোধ পাঠানো যায়নি: " + error.message, "error");
      return false;
    }
    triggerWebPush({
      eventType: "request",
      title: "নতুন তথ্য সংশোধন অনুরোধ",
      body: `${profile.name || profile.email} একটি ভোটার তথ্য সংশোধনের অনুরোধ পাঠিয়েছেন।`,
      url: "/dashboard",
    });
    showAlert(
      "তথ্য সংশোধনের অনুরোধ অ্যাডমিনের কাছে পাঠানো হয়েছে।",
      "success"
    );
    if (isAdmin) {
      await loadAdminData();
    }
    return true;
  }

  async function updateVoterFieldMeta(
    voterId: string,
    patch: {
      campaign_tag?: string | null;
      follow_up_note?: string;
      voter_status?: string;
    }
  ) {
    if (guardDemoAction()) return;
    if (isUser) return;
    const { data, error } = await supabase.rpc("update_voter_field_meta", {
      p_voter_id: voterId,
      p_campaign_tag: patch.campaign_tag ?? null,
      p_clear_tag: patch.campaign_tag === null,
      p_follow_up_note:
        patch.follow_up_note !== undefined ? patch.follow_up_note : null,
      p_voter_status: patch.voter_status ?? null,
    });
    if (error) {
      showAlert("আপডেট ব্যর্থ: " + error.message, "error");
      return;
    }
    if (data) {
      const updated = data as Voter;
      const updater = (x: Voter): Voter =>
        x.id === voterId
          ? {
              ...x,
              campaign_tag: updated.campaign_tag,
              follow_up_note: updated.follow_up_note,
              voter_status: updated.voter_status,
            }
          : x;
      setAllVoters((prev) => prev.map(updater));
      setResults((prev) =>
        prev.map((r) =>
          r.voter.id === voterId ? { ...r, voter: updater(r.voter) } : r
        )
      );
      setModalStack((prev) =>
        prev.map((m) =>
          m.voter.id === voterId ? { ...m, voter: updater(m.voter) } : m
        )
      );
      showToast("তথ্য সেভ হয়েছে ✓");
    }
  }

  async function reviewVolunteerApplication(id: string, approve: boolean) {
    if (!isAdmin) return;
    const { error } = await supabase.rpc("review_volunteer_application", {
      p_application_id: id,
      p_approve: approve,
    });
    if (error) {
      showAlert("আপডেট ব্যর্থ: " + error.message, "error");
      return;
    }
    await loadAdminData();
    showToast(approve ? "স্বেচ্ছাসেবক অনুমোদিত ✓" : "প্রত্যাখ্যাত");
  }

  async function deleteInboxThread(targetUserId: string) {
    if (!isSuperAdmin) return;
    const targetUser = allUsers.find((u) => u.id === targetUserId);
    const isTargetAdmin = isAdminRole(targetUser?.role);
    showConfirm(
      "আপনি কি এই ইউজারের সাথে সব চ্যাট ডিলিট করতে চান? ডিলিট করলে নতুন করে চ্যাট শুরু হবে।",
      async () => {
        if (isTargetAdmin) {
          const [r1, r2] = await Promise.all([
            supabase
              .from("inbox_messages")
              .delete()
              .eq("user_id", targetUserId)
              .eq("sender_id", profile?.id || ""),
            supabase
              .from("inbox_messages")
              .delete()
              .eq("user_id", profile?.id || "")
              .eq("sender_id", targetUserId),
          ]);
          const err = r1.error || r2.error;
          if (err) {
            showAlert("চ্যাট ডিলিট ব্যর্থ: " + err.message, "error");
            return;
          }
          setInboxMessages((prev) =>
            prev.filter(
              (m) =>
                !(
                  (m.user_id === targetUserId && m.sender_id === profile?.id) ||
                  (m.user_id === profile?.id && m.sender_id === targetUserId)
                )
            )
          );
        } else {
          const { error } = await supabase
            .from("inbox_messages")
            .delete()
            .eq("user_id", targetUserId);
          if (error) {
            showAlert("চ্যাট ডিলিট ব্যর্থ: " + error.message, "error");
            return;
          }
          setInboxMessages((prev) =>
            prev.filter((m) => m.user_id !== targetUserId)
          );
        }
        showToast("চ্যাট ডিলিট হয়েছে — নতুন করে চ্যাট শুরু করতে পারবেন ✓");
      },
      "danger"
    );
  }

  useEffect(() => {
    if (!profile?.id) return;
    const ch = supabase
      .channel(`inbox-live-${profile.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "inbox_messages" },
        () => {
          void loadInboxMessages();
        }
      )
      .subscribe();

    const presenceCh = supabase.channel("bonvity-online-presence", {
      config: { presence: { key: profile.id } },
    });
    presenceCh
      .on("presence", { event: "sync" }, () => {
        const state = presenceCh.presenceState();
        const ids: string[] = [];
        let adminPresent = false;
        Object.entries(state).forEach(([key, metas]) => {
          ids.push(key);
          if (Array.isArray(metas)) {
            metas.forEach((m: any) => {
              if (m?.user_id) ids.push(String(m.user_id));
              if (isAdminRole(m?.role)) adminPresent = true;
            });
          }
        });
        setOnlineUserIds(Array.from(new Set(ids)));
        setIsAnyAdminOnline(adminPresent);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await presenceCh.track({
            user_id: profile.id,
            role: normalizeRole(profile.role),
          });
        }
      });

    const sessionCh = supabase
      .channel(`single-session-${profile.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "users",
          filter: `id=eq.${profile.id}`,
        },
        async (payload) => {
          const nextToken = (payload.new as { active_session_token?: string | null })
            ?.active_session_token;
          const localToken = getLocalSessionToken();
          if (nextToken && localToken && nextToken !== localToken) {
            clearLocalSessionToken();
            await supabase.auth.signOut();
            window.location.replace("/?login=1&session_kicked=1");
          }
        }
      )
      .subscribe();

    const timer = window.setInterval(async () => {
      if (isDemoModeRef.current) return;
      if (typeof document !== "undefined" && document.hidden) return;
      if (typeof navigator !== "undefined" && navigator.onLine) {
        void loadInboxMessages();
        const res = await checkSingleDeviceSession(profile.id);
        if (!res.valid) {
          clearLocalSessionToken();
          await supabase.auth.signOut();
          window.location.replace("/?login=1&session_kicked=1");
        }
      }
    }, 30000);
    return () => {
      window.clearInterval(timer);
      supabase.removeChannel(ch);
      supabase.removeChannel(presenceCh);
      supabase.removeChannel(sessionCh);
    };
  }, [profile?.id, profile?.role, loadInboxMessages]);

  async function sendInboxMessage(targetUserId: string, text: string) {
    if (guardDemoAction()) return false;
    if (!profile?.id) return false;
    const roleNow = normalizeRole(profile.role);
    const isAdminSender = isAdminRole(roleNow);
    const targetUser = allUsers.find((u) => u.id === targetUserId);
    const isTargetAdmin = isAdminRole(targetUser?.role);
    const senderName =
      profile.name?.trim() || profile.email?.trim() || "";
    let { data, error } = await supabase
      .from("inbox_messages")
      .insert({
        user_id: targetUserId,
        sender_id: profile.id,
        sender_role: roleNow,
        sender_name: senderName || null,
        message: text,
        is_read_by_admin: isTargetAdmin ? false : isAdminSender,
        is_read_by_user: isTargetAdmin ? true : !isAdminSender,
      })
      .select("*")
      .single();
    if (error && /sender_name/i.test(error.message || "")) {
      const retry = await supabase
        .from("inbox_messages")
        .insert({
          user_id: targetUserId,
          sender_id: profile.id,
          sender_role: roleNow,
          message: text,
          is_read_by_admin: isTargetAdmin ? false : isAdminSender,
          is_read_by_user: isTargetAdmin ? true : !isAdminSender,
        })
        .select("*")
        .single();
      data = retry.data;
      error = retry.error;
    }
    if (error) {
      showAlert("মেসেজ পাঠানো যায়নি: " + error.message, "error");
      return false;
    }
    if (data) {
      setInboxMessages((prev) =>
        prev.some((m) => m.id === (data as InboxMessageRow).id)
          ? prev
          : [...prev, data as InboxMessageRow]
      );
    }

    const preview = text.length > 100 ? text.slice(0, 97) + "..." : text;
    if (isAdminSender) {
      void triggerWebPush({
        eventType: "inbox_reply",
        targetUserId,
        title: `নতুন মেসেজ — ${profile.name || "অ্যাডমিন"}`,
        body: preview,
        url: "/dashboard",
        tag: "bonvity-inbox",
      });
    } else {
      void triggerWebPush({
        eventType: "inbox_message",
        title: `নতুন ইনবক্স মেসেজ — ${profile.name || profile.email || "ইউজার"}`,
        body: preview,
        url: "/dashboard",
        tag: "bonvity-inbox",
      });
    }
    return true;
  }

  async function markInboxThreadRead(targetUserId: string) {
    if (!profile?.id) return;
    const isAdminNow = isAdminRole(profile.role);
    const targetUser = allUsers.find((u) => u.id === targetUserId);
    const isTargetAdmin = isAdminRole(targetUser?.role);
    if (isAdminNow && isTargetAdmin) {
      setInboxMessages((prev) =>
        prev.map((m) =>
          m.user_id === profile.id &&
          m.sender_id === targetUserId &&
          !m.is_read_by_admin
            ? { ...m, is_read_by_admin: true }
            : m
        )
      );
      await supabase
        .from("inbox_messages")
        .update({ is_read_by_admin: true })
        .eq("user_id", profile.id)
        .eq("sender_id", targetUserId)
        .eq("is_read_by_admin", false);
    } else if (isAdminNow) {
      setInboxMessages((prev) =>
        prev.map((m) =>
          m.user_id === targetUserId && !m.is_read_by_admin
            ? { ...m, is_read_by_admin: true }
            : m
        )
      );
      await supabase
        .from("inbox_messages")
        .update({ is_read_by_admin: true })
        .eq("user_id", targetUserId)
        .eq("is_read_by_admin", false);
    } else {
      setInboxMessages((prev) =>
        prev.map((m) =>
          m.user_id === targetUserId && !m.is_read_by_user
            ? { ...m, is_read_by_user: true }
            : m
        )
      );
      await supabase
        .from("inbox_messages")
        .update({ is_read_by_user: true })
        .eq("user_id", targetUserId)
        .eq("is_read_by_user", false);
    }
  }

  async function editInboxMessage(messageId: string, newText: string) {
    if (guardDemoAction()) return false;
    if (!profile?.id) return false;
    const trimmed = newText.trim();
    if (!trimmed) return false;
    const target = inboxMessages.find((m) => m.id === messageId);
    if (!target || target.sender_id !== profile.id) return false;
    if (Date.now() - new Date(target.created_at).getTime() > 60_000) {
      showAlert("১ মিনিট পার হয়ে গেছে, এখন মেসেজ এডিট করা যাবে না।", "warning");
      return false;
    }

    const editedAt = new Date().toISOString();
    let { error } = await supabase
      .from("inbox_messages")
      .update({ message: trimmed, edited_at: editedAt })
      .eq("id", messageId)
      .eq("sender_id", profile.id);

    if (error && /edited_at/i.test(error.message || "")) {
      const retry = await supabase
        .from("inbox_messages")
        .update({ message: trimmed })
        .eq("id", messageId)
        .eq("sender_id", profile.id);
      error = retry.error;
    }

    if (error) {
      showAlert("মেসেজ এডিট ব্যর্থ: " + error.message, "error");
      return false;
    }

    setInboxMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, message: trimmed, edited_at: editedAt } : m
      )
    );
    showToast("মেসেজ এডিট হয়েছে ✓");
    return true;
  }

  async function unsendInboxMessage(messageId: string) {
    if (guardDemoAction()) return false;
    if (!profile?.id) return false;
    const target = inboxMessages.find((m) => m.id === messageId);
    if (!target || target.sender_id !== profile.id) return false;
    if (Date.now() - new Date(target.created_at).getTime() > 60_000) {
      showAlert("১ মিনিট পার হয়ে গেছে, এখন মেসেজ আনসেন্ড করা যাবে না।", "warning");
      return false;
    }

    const { error } = await supabase
      .from("inbox_messages")
      .delete()
      .eq("id", messageId)
      .eq("sender_id", profile.id);

    if (error) {
      showAlert("মেসেজ আনসেন্ড ব্যর্থ: " + error.message, "error");
      return false;
    }

    setInboxMessages((prev) => prev.filter((m) => m.id !== messageId));
    showToast("মেসেজ আনসেন্ড হয়েছে ✓");
    return true;
  }

  async function assignVolunteerTask(payload: {
    volunteer_id: string;
    area_id?: string | null;
    ward_name?: string;
    title: string;
    task_type: VolunteerTaskType;
    description?: string;
    target_count: number;
    due_date?: string;
  }) {
    if (!isAdmin) return false;
    const { error } = await supabase.from("volunteer_tasks").insert({
      ...payload,
      assigned_by: profile?.id || null,
    });
    if (error) {
      showAlert("দায়িত্ব যোগ ব্যর্থ: " + error.message, "error");
      return false;
    }
    triggerWebPush({
      eventType: "volunteer_task",
      targetUserId: payload.volunteer_id,
      title: "নতুন স্বেচ্ছাসেবক দায়িত্ব পেয়েছেন",
      body: `${payload.title} (লক্ষ্যমাত্রা: ${toBn(payload.target_count)})`,
      url: "/dashboard",
    });
    await loadAdminData();
    showToast("দায়িত্ব নির্ধারণ হয়েছে ✓");
    return true;
  }

  async function deleteVolunteerTask(taskId: string) {
    if (!isAdmin) return;
    const { error } = await supabase
      .from("volunteer_tasks")
      .delete()
      .eq("id", taskId);
    if (error) {
      showAlert("ডিলিট ব্যর্থ: " + error.message, "error");
      return;
    }
    setVolunteerTasks((prev) => prev.filter((t) => t.id !== taskId));
    showToast("দায়িত্ব মুছে ফেলা হয়েছে");
  }

  async function updateVolunteerTask(
    taskId: string,
    patch: {
      completed_count?: number;
      status?: VolunteerTaskStatus;
      volunteer_note?: string;
    }
  ) {
    const { error } = await supabase
      .from("volunteer_tasks")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", taskId);
    if (error) {
      showAlert("আপডেট ব্যর্থ: " + error.message, "error");
      return;
    }
    setVolunteerTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t))
    );
    showToast("কাজের অগ্রগতি সেভ হয়েছে ✓");
  }

  async function submitVolunteerCheckin(payload: {
    slips_distributed: number;
    houses_visited: number;
    voters_assisted: number;
    note?: string;
  }) {
    if (!profile?.id) return false;
    const { data, error } = await supabase
      .from("volunteer_checkins")
      .insert({
        volunteer_id: profile.id,
        ...payload,
      })
      .select("*")
      .single();
    if (error) {
      showAlert("রিপোর্ট জমা ব্যর্থ: " + error.message, "error");
      return false;
    }
    if (data) {
      setVolunteerCheckins((prev) => [data as VolunteerCheckinRow, ...prev]);
    }
    showToast("দৈনিক রিপোর্ট জমা হয়েছে ✓");
    return true;
  }

  async function handleRequest(req: DeleteRequestRow, approve: boolean) {
    if (!isAdmin) return;
    try {
      if (req.request_type === "correction") {
        const { error } = await supabase.rpc("approve_voter_correction", {
          p_request_id: req.id,
          p_approve: approve,
        });
        if (error) throw new Error(error.message);
        showToast(approve ? "তথ্য সংশোধন অনুমোদিত ✓" : "প্রত্যাখ্যাত");
      } else {
        // Delete first, so a failure leaves the request pending and it can be retried.
        if (approve && req.request_type !== "dob_view") {
          await must(
            supabase
              .from("voters")
              .update({ is_deleted: true })
              .eq("id", req.voter_id)
          );
        }
        await must(
          supabase
            .from("delete_requests")
            .update({
              status: approve ? "approved" : "rejected",
              reviewed_by: profile?.id,
              reviewed_at: new Date().toISOString(),
            })
            .eq("id", req.id)
        );
        showToast(approve ? "অনুমোদিত" : "প্রত্যাখ্যাত");
      }
    } catch (err: any) {
      showAlert("রিকোয়েস্ট আপডেট ব্যর্থ: " + err.message, "error");
    } finally {
      await Promise.all([loadAdminData(), loadVoters(true)]);
    }
  }

  const stats = useMemo(() => {
    const total = voters.length,
      male = voters.filter((v) => v.gender === "male").length,
      female = total - male;
    const given = voters.filter((v) => v.slip_given).length,
      remaining = total - given;
    const areaStats = visibleAreas.map((a) => {
      const list = allVoters.filter((v) => v.area_id === a.id);
      const g = list.filter((v) => v.slip_given).length;
      return {
        id: a.id,
        name: a.name,
        total: list.length,
        given: g,
        remaining: list.length - g,
      };
    });
    const userGivenMap: Record<string, number> = {};
    allVoters.forEach((v) => {
      if (v.slip_given && v.slip_given_by)
        userGivenMap[v.slip_given_by] =
          (userGivenMap[v.slip_given_by] || 0) + 1;
    });
    return { total, male, female, given, remaining, areaStats, userGivenMap };
  }, [voters, allVoters, visibleAreas]);

  const slipLogVoters = useMemo(
    () =>
      slipLogUserId
        ? allVoters
            .filter((v) => v.slip_given && v.slip_given_by === slipLogUserId)
            .sort((a, b) =>
              (b.slip_given_at || "").localeCompare(a.slip_given_at || "")
            )
        : [],
    [allVoters, slipLogUserId]
  );

  const familyRelations: FamilyRelation<Voter>[] = useMemo(
    () => (familyModalVoter ? computeFamilyForTarget(familyModalVoter, voters) : []),
    [familyModalVoter, voters]
  );
  const familyGen1 = useMemo(
    () =>
      familyRelations.filter(
        (r) => r.relation === "বাবা" || r.relation === "মা"
      ),
    [familyRelations]
  );
  const familyGen2 = useMemo(
    () =>
      familyRelations.filter((r) =>
        [
          "নির্বাচিত ভোটার",
          "সম্ভাব্য আপন ভাই / বোন",
          "সম্ভাব্য ভাই / বোন",
          "সম্ভাব্য বোন / ভাই",
          "স্বামী / স্ত্রী",
        ].includes(r.relation)
      ),
    [familyRelations]
  );
  const familyGen3 = useMemo(
    () => familyRelations.filter((r) => r.relation === "সন্তান"),
    [familyRelations]
  );

  const wardStats: WardStat[] = useMemo(() => {
    const map = new Map<string, { total: number; given: number }>();
    for (const v of voters) {
      const w = v.ward_name || "সাধারণ";
      const cur = map.get(w) || { total: 0, given: 0 };
      cur.total += 1;
      if (v.slip_given) cur.given += 1;
      map.set(w, cur);
    }
    return Array.from(map.entries())
      .map(([ward, s]) => ({
        ward,
        total: s.total,
        given: s.given,
        remaining: s.total - s.given,
      }))
      .sort((a, b) => a.ward.localeCompare(b.ward, "bn"));
  }, [voters]);

  const wardNames = useMemo(() => wardStats.map((w) => w.ward), [wardStats]);

  const remainingInSelectedWard = useMemo(() => {
    if (wardFilter === "all") return [];
    return voters.filter(
      (v) => (v.ward_name || "সাধারণ") === wardFilter && !v.slip_given
    );
  }, [voters, wardFilter]);

  const managerTodayGivenCount = useMemo(() => {
    if (!profile?.id) return 0;
    const today = getTodayStr();
    const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" });
    return allVoters.filter((v) => {
      if (!v.slip_given || v.slip_given_by !== profile.id || !v.slip_given_at)
        return false;
      try {
        return fmt.format(new Date(v.slip_given_at)) === today;
      } catch {
        return false;
      }
    }).length;
  }, [allVoters, profile?.id]);

  if (loading || !profile) {
    return (
      <div className="min-h-screen bg-[#f8fbff] arch-grid flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const pendingReqCount = requests.filter((r) => r.status === "pending").length;
  const unreadOpinionCount = opinions.filter(
    (o) => !o.is_read && (isAdmin || o.assigned_to === profile.id)
  ).length;
  const staffUsers = allUsers
    .filter((u) => ["manager", "admin", "super_admin"].includes(u.role))
    .sort((a, b) => {
      const order = (r: string) =>
        r === "manager" ? 0 : r === "admin" ? 1 : 2;
      return order(a.role) - order(b.role);
    });
  const totalAdminBadge = pendingReqCount + unreadOpinionCount;
  const activeAreaName =
    activeAreaId === "all" ? "সব এলাকা" : areaMap[activeAreaId] || "এলাকা";
  const sampleVoter = allVoters[0] || {
    id: "sample",
    serial_no: "৫১৩",
    name: "মোঃ রাকিবুল হাসান",
    gender: "male" as const,
    father_husband_name: "মোঃ গোলাম মোস্তফা",
    mother_name: "মোছাঃ এলেখা বিবি",
    occupation: "ছাত্র/ছাত্রী",
    birth_date: "০৬/০২/১৯৯৯",
    address_full: "৩ নং ওয়ার্ড বনভেটি, ৫ নং খরনা ইউনিয়ন, শাজাহানপুর, বগুড়া",
    ward_name: "মধ্য",
  };

  const menuTabs: {
    k: DashboardTabKey;
    label: string;
    badge: number;
    show: boolean;
  }[] = [
    {
      k: "volunteer_hub",
      label: "স্বেচ্ছাসেবক হাব",
      badge: volunteerTasks.filter((t) => t.status !== "completed").length,
      show: canViewVolunteerHub(role),
    },
    { k: "search", label: "ভোটার সার্চ", badge: 0, show: true },
    { k: "stats", label: "পরিসংখ্যান", badge: 0, show: canViewStats(role) },
    {
      k: "inbox",
      label: "ইনবক্স",
      badge: isAdmin
        ? inboxMessages.filter(
            (m) =>
              !m.is_read_by_admin &&
              m.sender_id !== profile.id &&
              (!isAdminRole(m.sender_role) || m.user_id === profile.id)
          ).length
        : inboxMessages.filter(
            (m) => !m.is_read_by_user && isAdminRole(m.sender_role)
          ).length,
      show: canViewInbox(role),
    },
    {
      k: "my_info",
      label: "আমার তথ্য",
      badge: 0,
      show: canViewMyInfo(role),
    },
    {
      k: "my_opinions",
      label: "আমার অভিযোগ",
      badge: myOpinions.length,
      show: canViewMyOpinions(role),
    },
    {
      k: "volunteers",
      label: "স্বেচ্ছাসেবক",
      badge: isAdmin
        ? volunteerApps.filter((a) => a.status === "pending").length
        : volunteerApps.filter(
            (a) => a.status === "pending" && a.assigned_to === profile.id
          ).length,
      show: canViewVolunteers(role),
    },
    {
      k: "opinions",
      label: "অভিযোগ",
      badge: unreadOpinionCount,
      show: canViewOpinions(role),
    },
    {
      k: "requests",
      label: "রিকোয়েস্ট",
      badge: pendingReqCount,
      show: canManageRequests(role),
    },
    {
      k: "notice",
      label: "নোটিশ ও ছবি",
      badge: 0,
      show: canManageNotice(role),
    },
    {
      k: "public_info",
      label: "তথ্য ও খবর",
      badge: 0,
      show: canManagePublicInfo(role),
    },
    {
      k: "upload",
      label: "এক্সেল আপলোড",
      badge: 0,
      show: canUploadVoters(role),
    },
    {
      k: "print",
      label: "প্রিন্ট লেআউট",
      badge: 0,
      show: canManagePrintLayout(role),
    },
    {
      k: "profile",
      label: "প্রোফাইল",
      badge: isSuperAdmin && siteSettings.maintenanceMode ? 1 : 0,
      show: false,
    },
    {
      k: "ai_settings",
      label: "AI ও API",
      badge: 0,
      show: canManageAiSettings(role),
    },
    {
      k: "users",
      label: "ইউজার ও এলাকা",
      badge: 0,
      show: isAdmin,
    },
    {
      k: "recycle",
      label: "রিসাইকেল বিন",
      badge: deleteBatches.filter((b) => !b.restored_at).length,
      show: canViewRecycleBin(role),
    },
    {
      k: "activity_log",
      label: "কার্যকলাপ লগ",
      badge: 0,
      show: canViewActivityLog(role),
    },
  ];
  const visibleTabs = menuTabs.filter((t) => t.show);

  return (
    <div
      className="dashboard-shell min-h-screen bg-[#f8fbff] arch-grid text-slate-800 pb-24 lg:pb-12 overflow-x-hidden select-none"
      style={{ touchAction: "manipulation" }}
    >
      {isDemoMode && (
        <div className="bg-amber-500 text-slate-950 px-3 sm:px-6 py-2 text-xs font-bold flex flex-wrap items-center justify-between gap-2 shadow-sm">
          <span>
            ডেমো মোড ({profile?.name || "ভিজিটর"}) — শুধুমাত্র দেখার জন্য। কোনো তথ্য বা স্ট্যাটাস পরিবর্তন করা যাবে না এবং ক্রমিক নং ও জন্ম তারিখ লুকানো আছে।
          </span>
          <button
            type="button"
            onClick={() => {
              clearDemoSession();
              window.location.href = "/";
            }}
            className="px-3 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 cursor-pointer"
          >
            ডেমো থেকে বের হন
          </button>
        </div>
      )}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-blue-100 text-slate-900 shadow-sm">
        <div className="w-full px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/"
              className="p-2 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 shrink-0 transition"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  d="M19 12H5m6-6-6 6 6 6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {profile.name || profile.email}
              </p>
              <p className="text-[11px] text-blue-700 font-extrabold uppercase tracking-wider">{role}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThermalPrinterButton />
            {(isAdmin || isManager) && (
              <button
                type="button"
                onClick={() =>
                  setTab(
                    isAdmin && pendingReqCount > 0 ? "requests" : "opinions"
                  )
                }
                className="relative p-2 rounded-lg bg-blue-50/70 hover:bg-blue-100 text-blue-700 cursor-pointer transition"
              >
                <BellIcon className="w-4 h-4" />
                {(isAdmin ? totalAdminBadge : unreadOpinionCount) > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center">
                    {toBn(isAdmin ? totalAdminBadge : unreadOpinionCount)}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab("profile")}
              className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-lg cursor-pointer transition border ${
                tab === "profile"
                  ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                  : "bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700"
              }`}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
              </svg>
              <span>প্রোফাইল</span>
            </button>
          </div>
        </div>
      </header>

      <div className="bg-white/90 backdrop-blur-sm text-slate-700 sticky top-14 sm:top-16 z-30 border-b border-blue-100">
        <div className="w-full px-3 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2 overflow-x-auto">
          <span className="text-xs sm:text-sm text-blue-700 font-bold shrink-0">
            এলাকা:
          </span>
          {(isAdmin || isUser) && (
            <button
              onClick={() => setActiveAreaId("all")}
              className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold cursor-pointer transition ${
                activeAreaId === "all"
                  ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                  : "bg-blue-50/70 hover:bg-blue-100 text-blue-800 border border-blue-100"
              }`}
            >
              সব এলাকা
            </button>
          )}
          {visibleAreas.map((a) => (
            <button
              key={a.id}
              onClick={() => setActiveAreaId(a.id)}
              className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold cursor-pointer transition ${
                activeAreaId === a.id
                  ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                  : "bg-blue-50/70 hover:bg-blue-100 text-blue-800 border border-blue-100"
              }`}
            >
              {a.name}
            </button>
          ))}
        </div>
      </div>

      {(pendingSyncCount > 0 || !isOnline) && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-950">
          <div className="w-full px-3 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex flex-wrap items-center gap-2 font-semibold">
              {!isOnline && (
                <span>
                  অফলাইন মোড চালু ({toBn(allVoters.length)} জন ভোটার ক্যাশ করা আছে) — সার্চ, কার্ড/পরিবার দেখা, স্লিপ প্রিন্ট ও মার্ক করা যাবে।
                </span>
              )}
              {pendingSyncCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-950 text-[11px] font-bold">
                  {toBn(pendingSyncCount)}টি মার্ক Sync বাকি
                </span>
              )}
              {!isOnline && offlineSnapshotAt && (
                <span className="text-[11px] text-amber-800">
                  (শেষ আপডেট: {new Date(offlineSnapshotAt).toLocaleTimeString("bn-BD")})
                </span>
              )}
            </div>
            {pendingSyncCount > 0 && isOnline && (
              <button
                type="button"
                disabled={syncingOffline}
                onClick={() => syncOfflineQueueNow(false)}
                className="bg-amber-700 hover:bg-amber-800 disabled:opacity-50 text-white px-3 py-1 rounded-md font-bold cursor-pointer shrink-0"
              >
                {syncingOffline ? "Sync হচ্ছে..." : "এখনই Sync করুন"}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="w-full px-3 sm:px-6 lg:px-8 py-5 flex flex-col lg:flex-row gap-6 items-start">
        <DashboardSidebar
          visibleTabs={visibleTabs}
          activeTab={tab}
          onSelectTab={setTab}
          activeAreaName={activeAreaName}
        />
        <main className="flex-1 min-w-0 w-full space-y-4">
        <div className="bg-white border border-blue-100 rounded-2xl px-4 py-3.5 shadow-xs flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2 h-6 rounded-full bg-blue-600 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                {visibleTabs.find((t) => t.k === tab)?.label || "ড্যাশবোর্ড"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 truncate">
                সক্রিয় এলাকা: <span className="font-semibold text-blue-700">{activeAreaName}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {canViewStats(role) && tab !== "stats" && (
              <button
                type="button"
                onClick={() => setTab("stats")}
                className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs sm:text-sm font-bold cursor-pointer transition"
              >
                পরিসংখ্যান দেখুন →
              </button>
            )}
            {tab !== "search" && (
              <button
                type="button"
                onClick={() => setTab("search")}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold cursor-pointer transition"
              >
                ভোটার সার্চ
              </button>
            )}
          </div>
        </div>
        {tab === "search" && (
          <SearchTab
            activeAreaName={activeAreaName}
            votersCount={voters.length}
            isUser={isUser}
            isVolunteer={isVolunteer}
            isManager={isManager}
            isAdmin={isAdmin}
            isDemoMode={isDemoMode}
            dailySearchLimit={dailySearchLimit}
            dailyCardLimit={dailyCardLimit}
            todayCount={todayCount}
            cardOpens={cardOpens}
            managerTodayGivenCount={managerTodayGivenCount}
            wardStats={wardStats}
            wardNames={wardNames}
            wardFilter={wardFilter}
            setWardFilter={setWardFilter}
            remainingInSelectedWard={remainingInSelectedWard}
            query={query}
            setQuery={setQuery}
            searchField={searchField}
            setSearchField={setSearchField}
            genderFilter={genderFilter}
            setGenderFilter={setGenderFilter}
            slipFilter={slipFilter}
            setSlipFilter={setSlipFilter}
            tagFilter={tagFilter}
            setTagFilter={setTagFilter}
            searched={searched}
            setSearched={setSearched}
            results={results}
            setResults={setResults}
            performSearch={performSearch}
            openVoterCard={openVoterCard}
            openFamilyFromVoter={openFamilyFromVoter}
            toggleStar={toggleStar}
            toggleSlipGiven={toggleSlipGiven}
            shareVoterInfo={shareVoterInfo}
            saveVoterPicture={saveVoterPicture}
            copyVoterInfo={copyVoterInfo}
            handleDeleteVoter={handleDeleteVoter}
            canViewVoterDob={canViewVoterDob}
            printLayout={printLayout}
          />
        )}

        {tab === "stats" && canViewStats(role) && (
          <StatsTab
            stats={stats}
            allUsers={allUsers}
            allVoters={allVoters}
            managerAreas={managerAreas}
            areaMap={areaMap}
            opinions={opinions}
            isAdmin={isAdmin}
            onSelectSlipLogUser={setSlipLogUserId}
          />
        )}

        {tab === "my_info" && canViewMyInfo(role) && (
          <MyInfoTab onSubmitCorrection={submitVoterCorrection} />
        )}

        {tab === "my_opinions" && canViewMyOpinions(role) && (
          <MyOpinionsTab opinions={myOpinions} />
        )}

        {tab === "inbox" && canViewInbox(role) && (
          <InboxTab
            messages={inboxMessages}
            isAdmin={isAdmin}
            isSuperAdmin={isSuperAdmin}
            currentUser={profile}
            allUsers={allUsers}
            onlineUserIds={onlineUserIds}
            isAnyAdminOnline={isAnyAdminOnline}
            onSendMessage={sendInboxMessage}
            onMarkThreadRead={markInboxThreadRead}
            onDeleteThread={deleteInboxThread}
            onEditMessage={editInboxMessage}
            onUnsendMessage={unsendInboxMessage}
          />
        )}

        {tab === "opinions" && canViewOpinions(role) && (
          <OpinionsTab
            opinions={opinions}
            isAdmin={isAdmin}
            currentUserId={profile.id}
            staffUsers={staffUsers}
            userMap={userMap}
            canDelete={canDeleteOpinions(role)}
            onMarkRead={markOpinionRead}
            onDelete={deleteOpinion}
            onUpdateTracking={updateOpinionTracking}
          />
        )}

        {tab === "requests" && canManageRequests(role) && (
          <RequestsTab
            requests={requests}
            voterMap={voterMap}
            userMap={userMap}
            onHandleRequest={handleRequest}
            onDeleteRequest={deleteRequestRow}
          />
        )}

        {tab === "volunteer_hub" && canViewVolunteerHub(role) && (
          <VolunteerHubTab
            volunteerName={profile.name || profile.email || "স্বেচ্ছাসেবক"}
            tasks={volunteerTasks.filter((t) => t.volunteer_id === profile.id)}
            checkins={volunteerCheckins.filter(
              (c) => c.volunteer_id === profile.id
            )}
            areaMap={areaMap}
            onUpdateTask={updateVolunteerTask}
            onSubmitCheckin={submitVolunteerCheckin}
            onGoToSearch={() => setTab("search")}
          />
        )}

        {tab === "volunteers" && canViewVolunteers(role) && (
          <VolunteersTab
            applications={volunteerApps}
            volunteers={allUsers.filter((u) => isVolunteerRole(u.role))}
            tasks={volunteerTasks}
            checkins={volunteerCheckins}
            areas={areas}
            areaMap={areaMap}
            userMap={userMap}
            onReview={reviewVolunteerApplication}
            onAssignTask={assignVolunteerTask}
            onDeleteTask={deleteVolunteerTask}
          />
        )}

        {tab === "notice" && canManageNotice(role) && (
          <NoticeTab
            noticeEnabled={noticeEnabled}
            setNoticeEnabled={setNoticeEnabled}
            noticeTitle={noticeTitle}
            setNoticeTitle={setNoticeTitle}
            noticeBody={noticeBody}
            setNoticeBody={setNoticeBody}
            savingNotice={savingNotice}
            onSaveNotice={saveNotice}
            heroImageUrl={heroImageUrl}
            setHeroImageUrl={setHeroImageUrl}
            aboutImageUrl={aboutImageUrl}
            setAboutImageUrl={setAboutImageUrl}
            galleryUrls={galleryUrls}
            setGalleryUrls={setGalleryUrls}
            savingImages={savingImages}
            onSaveImages={saveSiteImages}
          />
        )}

        {tab === "public_info" && canManagePublicInfo(role) && (
          <PublicInfoTab
            publicInfo={publicInfo}
            setPublicInfo={setPublicInfo}
            saving={savingPublicInfo}
            onSave={handleSavePublicInfo}
          />
        )}

        {tab === "upload" && canUploadVoters(role) && (
          <UploadTab
            areas={areas}
            areaMap={areaMap}
            uploadAreaId={uploadAreaId}
            setUploadAreaId={setUploadAreaId}
            uploadGender={uploadGender}
            setUploadGender={setUploadGender}
            uploading={uploading}
            uploadDragActive={uploadDragActive}
            setUploadDragActive={setUploadDragActive}
            uploadMsg={uploadMsg}
            uploadLogs={uploadLogs}
            uploads={uploads}
            deletingUploadId={deletingUploadId}
            pdfPreview={pdfPreview}
            onClearPdfPreview={() => setPdfPreview(null)}
            onImportPdfPreview={importPdfPreview}
            onUpdatePdfVoter={(idx, updated) => {
              setPdfPreview((prev) => {
                if (!prev) return prev;
                const nextVoters = prev.voters.map((item, i) =>
                  i === idx ? updated : item
                );
                return {
                  ...prev,
                  voters: nextVoters,
                  unclearCount: nextVoters.filter((x) => x.unclear_fields.length > 0)
                    .length,
                };
              });
              showToast("ভোটারের তথ্য আপডেট হয়েছে ✓");
            }}
            onProcessFiles={processExcelFiles}
            onFileInputChange={handleFileUpload}
            onDeleteUpload={deleteUpload}
          />
        )}

        {tab === "print" && canManagePrintLayout(role) && (
          <PrintLayoutSection
            layout={printLayout}
            setLayout={setPrintLayout}
            onSave={savePrintLayout}
            saving={savingPrintLayout}
            sampleVoter={sampleVoter}
            onUploadAsset={uploadPrintAsset}
            onToast={showToast}
            onError={(msg) => showAlert(msg, "error")}
          />
        )}

        {tab === "profile" && (
          <ProfileTab
            profile={profile}
            isSuperAdmin={isSuperAdmin}
            onProfileUpdated={(next) => {
              profileRef.current = next;
              setProfile(next);
            }}
            onShowToast={showToast}
            onShowAlert={showAlert}
            onLogout={async () => {
              if (isDemoMode) {
                clearDemoSession();
                window.location.href = "/";
                return;
              }
              clearLocalSessionToken();
              await supabase.auth.signOut();
              window.location.href = "/";
            }}
            settingsSlot={
              isSuperAdmin && canManageSettings(role) ? (
                <SettingsTab
                  siteSettings={siteSettings}
                  setSiteSettings={setSiteSettings}
                  savingSettings={savingSettings}
                  onSaveSettings={handleSaveSiteSettings}
                  canExportBackup={canExportBackup(role)}
                  areas={areas}
                  exportingBackup={exportingBackup}
                  onExportBackup={handleExportBackup}
                  canWipeAll={canWipeAllData(role)}
                  wipeConfirmText={wipeConfirmText}
                  setWipeConfirmText={setWipeConfirmText}
                  wipingData={wipingData}
                  onWipeAllData={handleWipeAllData}
                  canClearCardMarks={canManageSettings(role)}
                  clearMarksConfirmText={clearMarksConfirmText}
                  setClearMarksConfirmText={setClearMarksConfirmText}
                  clearingCardMarks={clearingCardMarks}
                  onClearCardMarks={handleClearCardMarks}
                  onOpenAiSettings={
                    canManageAiSettings(role) ? () => setTab("ai_settings") : undefined
                  }
                />
              ) : undefined
            }
          />
        )}

        {tab === "ai_settings" && canManageAiSettings(role) && (
          <AiSettingsTab onShowToast={showToast} />
        )}

        {tab === "recycle" && canViewRecycleBin(role) && (
          <RecycleBinTab
            batches={deleteBatches}
            userMap={userMap}
            isSuperAdmin={isSuperAdmin}
            busyBatchId={busyBatchId}
            purgingExpired={purgingExpired}
            onRestore={handleRestoreBatch}
            onPurge={handlePurgeBatch}
            onPurgeExpired={handlePurgeExpiredBatches}
          />
        )}

        {tab === "activity_log" && canViewActivityLog(role) && (
          <ActivityLogTab
            logs={activityLogs}
            allUsers={allUsers}
            userMap={userMap}
            refreshing={refreshingLogs}
            onRefresh={refreshActivityLogs}
            isSuperAdmin={isSuperAdmin}
            onDeleteLog={handleDeleteActivityLog}
            onDeleteAllLogs={handleDeleteAllActivityLogs}
          />
        )}

        {tab === "users" && isAdmin && (
          <UsersTab
            currentUserId={profile.id}
            currentUserRole={role}
            canManageUsers={canManageUsers(role)}
            canManageAreas={canManageAreas(role)}
            activeAreaName={activeAreaName}
            areas={areas}
            draggedAreaId={draggedAreaId}
            setDraggedAreaId={setDraggedAreaId}
            moveAreaByIndex={moveAreaByIndex}
            newAreaName={newAreaName}
            setNewAreaName={setNewAreaName}
            addingArea={addingArea}
            onAddArea={handleAddArea}
            onRenameArea={renameArea}
            onDeleteArea={deleteArea}
            allUsers={allUsers}
            filteredUsers={filteredUsers}
            userSearch={userSearch}
            setUserSearch={setUserSearch}
            userRoleFilter={userRoleFilter}
            setUserRoleFilter={setUserRoleFilter}
            userActivities={userActivities}
            managerAreas={managerAreas}
            onUpdateUserRole={updateUserRole}
            onUpdateUserLimit={updateUserLimit}
            onResetUserActivity={resetUserActivity}
            onToggleManagerArea={toggleManagerArea}
            onApproveDob={approveDob}
            onRejectDob={rejectDob}
            onToggleUserSuspend={toggleUserSuspend}
          />
        )}
      </main>
      </div>

      <MobileBottomNav
        visibleTabs={visibleTabs}
        activeTab={tab}
        onSelectTab={setTab}
      />

      {slipLogUserId && (
        <SlipLogModal
          user={userMap[slipLogUserId]}
          voters={slipLogVoters}
          areaMap={areaMap}
          onClose={() => setSlipLogUserId(null)}
          onSelectVoter={openVoterCard}
        />
      )}

      {selectedVoter && (
        <VoterCardModal
          voter={selectedVoter}
          areaName={areaMap[selectedVoter.area_id] || "-"}
          isUser={isUser}
          isManager={isManager}
          isDemoMode={isDemoMode}
          canViewDob={canViewVoterDob(selectedVoter.id)}
          isDobPending={pendingDobVoterIds.includes(selectedVoter.id)}
          printLayout={printLayout}
          onClose={closeModal}
          onRequestDob={requestDobForVoter}
          onToggleSlipGiven={toggleSlipGiven}
          onShare={shareVoterInfo}
          onSavePicture={saveVoterPicture}
          onOpenFamily={openFamilyFromVoter}
          onRequestDelete={handleDeleteVoter}
          onSubmitCorrection={submitVoterCorrection}
          onUpdateFieldMeta={updateVoterFieldMeta}
        />
      )}

      {familyModalVoter && (
        <FamilyModal
          targetVoter={familyModalVoter}
          areaName={areaMap[familyModalVoter.area_id] || "-"}
          familyGen1={familyGen1}
          familyGen2={familyGen2}
          familyGen3={familyGen3}
          isUser={isUser}
          isVolunteer={isVolunteer}
          isDemoMode={isDemoMode}
          canViewVoterDob={canViewVoterDob}
          printLayout={printLayout}
          onClose={closeModal}
          onOpenVoterCard={openVoterCard}
          onToggleStar={toggleStar}
          onCopyVoterInfo={copyVoterInfo}
          onToggleSlipGiven={toggleSlipGiven}
          onBulkMarkSlip={handleBulkMarkSlip}
        />
      )}

      {dialog && <DialogModal dialog={dialog} onClose={() => setDialog(null)} />}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[90] bg-blue-700 text-white px-4 py-2.5 rounded-xl shadow-2xl shadow-blue-900/20 text-sm font-semibold">
          {toast}
        </div>
      )}
    </div>
  );
}
