"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { fetchSiteSettings, parseSiteSettings } from "@/lib/site-settings";
import {
  DEFAULT_PUBLIC_INFO,
  PUBLIC_INFO_KEY,
  PublicInfoData,
  parsePublicInfo,
} from "@/lib/public-info";
import AdminLoginModal from "@/components/AdminLoginModal";
import { VideoShowcase } from "@/components/home/VideoShowcase";
import { TrackOpinionModal } from "@/components/home/TrackOpinionModal";
import { VolunteerModal } from "@/components/home/VolunteerModal";
import { triggerWebPush } from "@/lib/push-client";

const DEFAULT: Record<string, string> = {
  hero_badge: "ইউনিয়ন পরিষদ নির্বাচন ২০২৭ • বনভেটি, খরনা ইউনিয়ন",
  hero_title: "বনভেটির মানুষের পাশে, সদা সর্বদা",
  hero_subtitle:
    "স্বচ্ছতা, জবাবদিহিতা ও উন্নয়নের প্রতিশ্রুতি নিয়ে আপনার সেবায়। চলুন একসাথে এগিয়ে যাই — একটি সমৃদ্ধ বনভেটি ও খরনা ইউনিয়নের জন্য।",
  hero_cta: "পরিকল্পনা দেখুন",
  hero_image:
    "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=800&q=80",
  about_image:
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80",
  gallery_1:
    "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=600&q=80",
  gallery_2:
    "https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=600&q=80",
  gallery_3:
    "https://images.unsplash.com/photo-1541544741938-0af808871cc0?w=600&q=80",
  gallery_4:
    "https://images.unsplash.com/photo-1519861531473-9200262188bf?w=600&q=80",
};

interface NoticeData {
  enabled: boolean;
  title: string;
  body: string;
  updated_at: string;
}

const DEFAULT_NOTICE: NoticeData = {
  enabled: false,
  title: "",
  body: "",
  updated_at: "",
};

const NOTICE_SEEN_KEY = "bonbheti_seen_notice_version";

function BrandMark() {
  return (
    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 via-blue-600 to-blue-800 flex items-center justify-center shadow-md shadow-blue-600/40 ring-1 ring-blue-400/40 shrink-0">
      <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
        <circle
          cx="16"
          cy="16"
          r="11"
          stroke="#FDE68A"
          strokeWidth="1.4"
          strokeDasharray="2 2.5"
          opacity="0.7"
        />
        <path
          d="M16 5 L25 9 V16 C25 21.5 16 26 16 26 C16 26 7 21.5 7 16 V9 L16 5 Z"
          fill="#022C22"
          stroke="#6EE7B7"
          strokeWidth="1.4"
        />
        <path
          d="M11.5 15.5 L14.8 19 L21 12.2"
          stroke="#FBBF24"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function Counter({ target }: { target: number }) {
  const [val, setVal] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let started = false;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && !started) {
            started = true;
            let cur = 0;
            const step = Math.max(1, Math.ceil(target / 35));
            const timer = setInterval(() => {
              cur += step;
              if (cur >= target) {
                cur = target;
                clearInterval(timer);
              }
              setVal(cur);
            }, 35);
            io.unobserve(el);
          }
        });
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [target]);

  const bn = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return (
    <span ref={ref}>
      {String(val)
        .split("")
        .map((d) => bn[+d])
        .join("")}
    </span>
  );
}

export default function Home() {
  const [c, setC] = useState<Record<string, string>>(DEFAULT);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [authModal, setAuthModal] = useState<"login" | "register" | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceLocked, setMaintenanceLocked] = useState(false);
  const [checkingGuard, setCheckingGuard] = useState(true);

  const [notice, setNotice] = useState<NoticeData>(DEFAULT_NOTICE);
  const [noticeSeen, setNoticeSeen] = useState(true);
  const [showNoticeBell, setShowNoticeBell] = useState(true);
  const [showGalleryOnHome, setShowGalleryOnHome] = useState(true);

  const [opinionName, setOpinionName] = useState("");
  const [opinionPhone, setOpinionPhone] = useState("");
  const [opinionMessage, setOpinionMessage] = useState("");
  const [opinionSending, setOpinionSending] = useState(false);
  const [opinionPopup, setOpinionPopup] = useState<{
    type: "success" | "error";
    title: string;
    message: string;
    trackingCode?: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [lookupResult, setLookupResult] = useState<{
    tracking_code: string;
    status: string;
    admin_reply?: string | null;
    created_at?: string;
    updated_at?: string;
  } | null>(null);
  const [publicInfo, setPublicInfo] =
    useState<PublicInfoData>(DEFAULT_PUBLIC_INFO);
  const [publicAreas, setPublicAreas] = useState<{ id: string; name: string }[]>([]);
  const [vcName, setVcName] = useState("");
  const [vcParent, setVcParent] = useState("");
  const [vcYear, setVcYear] = useState("");
  const [vcLoading, setVcLoading] = useState(false);
  const [vcError, setVcError] = useState("");
  const [vcMatches, setVcMatches] = useState<
    { name: string; voting_center: string; serial_no: string }[] | null
  >(null);

  const [trackModalOpen, setTrackModalOpen] = useState(false);
  const [volunteerModalOpen, setVolunteerModalOpen] = useState(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("login") === "1") {
        setAuthModal("login");
      }
    } catch {}

    let active = true;

    const resolveSessionRole = async (
      userId: string | undefined,
      isMaint: boolean
    ) => {
      if (!userId) {
        if (active) {
          setIsLoggedIn(false);
          setIsAdminLoggedIn(false);
        }
        return { loggedIn: false, role: null as string | null };
      }

      const { data: u } = await supabase
        .from("users")
        .select("role")
        .eq("id", userId)
        .maybeSingle();

      const role = u?.role || "user";
      const isAdminRole = role === "admin" || role === "super_admin";
      if (isMaint && !isAdminRole) {
        await supabase.auth.signOut();
        if (active) {
          setIsLoggedIn(false);
          setIsAdminLoggedIn(false);
        }
        return { loggedIn: false, role };
      }

      if (active) {
        setIsLoggedIn(true);
        setIsAdminLoggedIn(isAdminRole);
      }
      return { loggedIn: true, role };
    };

    (async () => {
      const [{ data: sessionData }, settings] = await Promise.all([
        supabase.auth.getSession(),
        fetchSiteSettings(),
      ]);
      if (!active) return;

      const isMaint = Boolean(settings.maintenanceMode);
      setMaintenanceMode(isMaint);
      setShowNoticeBell(settings.showNoticeBellOnHome);

      const { role } = await resolveSessionRole(
        sessionData.session?.user?.id,
        isMaint
      );
      if (!active) return;

      const params = new URLSearchParams(window.location.search);
      const wantsLogin = params.get("login") === "1";

      if (isMaint && role !== "admin" && role !== "super_admin") {
        setMaintenanceLocked(true);
        if (wantsLogin) {
          setAuthModal("login");
          setCheckingGuard(false);
          return;
        }
        window.location.replace("/maintenance");
        return;
      }

      setMaintenanceLocked(false);
      setCheckingGuard(false);
    })();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;
        if (!session?.user) {
          setIsLoggedIn(false);
          setIsAdminLoggedIn(false);
          return;
        }
        resolveSessionRole(session.user.id, maintenanceMode);
      }
    );

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [maintenanceMode]);

  useEffect(() => {
    (async () => {
      const [{ data }, { data: arData }] = await Promise.all([
        supabase.from("site_content").select("key,value"),
        supabase
          .from("areas")
          .select("id,name")
          .is("deleted_at", null)
          .order("name"),
      ]);
      if (arData) setPublicAreas(arData as { id: string; name: string }[]);
      if (data) {
        const map: Record<string, string> = { ...DEFAULT };
        data.forEach((x: any) => {
          if (x.value) map[x.key] = x.value;
        });
        setC(map);

        if (map.notice_data) {
          try {
            const parsed = JSON.parse(map.notice_data) as NoticeData;
            setNotice(parsed);
            if (parsed.enabled && parsed.title) {
              const seenVer =
                typeof window !== "undefined"
                  ? window.localStorage.getItem(NOTICE_SEEN_KEY)
                  : null;
              setNoticeSeen(seenVer === parsed.updated_at);
            } else {
              setNoticeSeen(true);
            }
          } catch {}
        }
        if (map[PUBLIC_INFO_KEY]) {
          setPublicInfo(parsePublicInfo(map[PUBLIC_INFO_KEY]));
        }
        if (map.site_settings_v1) {
          const parsedSettings = parseSiteSettings(map.site_settings_v1);
          setShowGalleryOnHome(parsedSettings.showGalleryOnHome);
        }
      }
    })();
  }, []);

  const handleNoticeClick = () => {
    if (notice.updated_at) {
      try {
        window.localStorage.setItem(NOTICE_SEEN_KEY, notice.updated_at);
      } catch {}
    }
    setNoticeSeen(true);
    const el = document.getElementById("notice");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [c, checkingGuard, maintenanceLocked]);

  const renderTitle = (text: string) => {
    const parts = text.split("পাশে");
    if (parts.length === 2) {
      return (
        <>
          {parts[0]}
          <span className="grad-text">পাশে</span>
          {parts[1]}
        </>
      );
    }
    return text;
  };

  const plans = [
    {
      num: "০১",
      title: "রাস্তা ও ড্রেনেজ",
      desc: "প্রতিটি পাড়ায় মসৃণ রাস্তা ও বর্ষায় জলাবদ্ধতামুক্ত আধুনিক ড্রেনেজ।",
      glow: "from-blue-500/25",
    },
    {
      num: "০২",
      title: "স্বাস্থ্যসেবা",
      desc: "কমিউনিটি ক্লিনিক সক্রিয় ও নিয়মিত ডাক্তারের উপস্থিতি নিশ্চিতকরণ।",
      glow: "from-rose-500/25",
    },
    {
      num: "০৩",
      title: "শিক্ষা",
      desc: "মানসম্মত প্রাথমিক শিক্ষা ও মেধাবী শিক্ষার্থীদের জন্য বৃত্তি সহায়তা।",
      glow: "from-sky-500/25",
    },
    {
      num: "০৪",
      title: "বিশুদ্ধ পানি",
      desc: "গভীর নলকূপ স্থাপন ও নিরাপদ পানির নিশ্চয়তা প্রতিটি পরিবারে।",
      glow: "from-sky-500/25",
    },
    {
      num: "০৫",
      title: "নারী নিরাপত্তা",
      desc: "নিরাপদ চলাচল, সচেতনতা কার্যক্রম ও নারীদের ক্ষমতায়ন।",
      glow: "from-purple-500/25",
    },
    {
      num: "০৬",
      title: "খেলাধুলা",
      desc: "যুবকদের জন্য আধুনিক খেলার মাঠ ও ক্রীড়া সামগ্রীর ব্যবস্থা।",
      glow: "from-indigo-500/25",
    },
  ];

  const showNoticeButton = Boolean(
    showNoticeBell && notice.enabled && notice.title && !noticeSeen
  );

  if (checkingGuard) {
    return (
      <main className="min-h-screen bg-white arch-grid flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </main>
    );
  }

  if (maintenanceLocked && !isAdminLoggedIn) {
    return (
      <main className="min-h-screen bg-white arch-grid text-slate-900 flex items-center justify-center p-4">
        <AdminLoginModal
          mode={authModal || "login"}
          lockClose={true}
          onClose={() => window.location.replace("/maintenance")}
          onLoginSuccess={({ isAdmin }) => {
            setIsLoggedIn(true);
            setIsAdminLoggedIn(isAdmin);
            if (isAdmin) setMaintenanceLocked(false);
          }}
        />
      </main>
    );
  }

  return (
    <main className="bg-white arch-grid text-slate-800 overflow-x-hidden selection:bg-blue-100 selection:text-blue-900">
      {/* ================= NAVBAR ================= */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
          scrolled || menuOpen ? "nav-solid" : "bg-transparent"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <a href="#" className="flex items-center gap-2.5 group">
            <div className="relative">
              <img
                src={c.hero_image}
                alt="প্রার্থী"
                className="w-8 h-8 rounded-full object-cover ring-2 ring-blue-400/80 shadow-md"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-blue-400 rounded-full border-2 border-white" />
            </div>
            <div className="leading-tight">
              <p className="font-bold text-[13px] sm:text-sm tracking-tight text-slate-900">
                মোঃ আব্দুল করিম
              </p>
              <p className="text-[9px] sm:text-[10px] text-blue-700/90 font-medium">
                বনভেটি, খরনা ইউনিয়ন • ২০২৭
              </p>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-1 text-[13px] font-medium">
            <a href="#" className="nav-link active px-2.5 py-1.5 text-blue-700">
              হোম
            </a>
            <a
              href="#voter-lookup"
              className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 hover:bg-blue-500/25 transition-all font-bold text-xs"
            >
              ভোটকেন্দ্র ও ক্রমিক খুঁজুন
            </a>
            <button
              type="button"
              onClick={() => setTrackModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 transition-all font-semibold text-xs cursor-pointer"
            >
              🔍 অভিযোগ ট্র্যাক
            </button>
            <a
              href="#story"
              className="nav-link px-2.5 py-1.5 text-slate-600 hover:text-white"
            >
              গল্প
            </a>
            <a
              href="#plan"
              className="nav-link px-2.5 py-1.5 text-slate-600 hover:text-white"
            >
              পরিকল্পনা
            </a>

            {showNoticeButton && (
              <button
                type="button"
                onClick={handleNoticeClick}
                title="নতুন নোটিশ দেখুন"
                className="notice-wiggle animate-bounce ml-1 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-sky-400/70 bg-sky-400/20 text-sky-200 ring-2 ring-sky-400/30 shadow-lg shadow-sky-500/30 hover:bg-sky-400/30 transition-all font-bold cursor-pointer shrink-0"
              >
                <span>🔔</span>
                <span>নোটিশ</span>
              </button>
            )}

            {isLoggedIn ? (
              <a
                href="/dashboard"
                className="ml-1 px-3.5 py-1.5 rounded-xl border border-blue-400/40 bg-blue-500/15 text-blue-800 hover:bg-blue-500/25 transition-all font-semibold"
              >
                {isAdminLoggedIn ? "ড্যাশবোর্ড →" : "প্যানেল →"}
              </a>
            ) : (
              <button
                onClick={() => setAuthModal("login")}
                className="ml-1 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-blue-50/70 text-slate-700 hover:border-blue-400 hover:text-blue-700 transition-all font-semibold cursor-pointer"
              >
                লগইন
              </button>
            )}
            <a
              href="#opinion"
              className="ml-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white px-3.5 py-1.5 rounded-xl font-bold shadow-lg shadow-blue-600/25 transition-all"
            >
              মতামত দিন
            </a>
          </nav>

          <div className="flex items-center gap-1.5 md:hidden">
            <a
              href="#voter-lookup"
              className="text-[11px] font-extrabold px-2.5 py-1.5 rounded-lg bg-blue-500/20 border border-blue-400/40 text-blue-800"
            >
              ক্রমিক
            </a>
            <button
              type="button"
              onClick={() => setTrackModalOpen(true)}
              className="text-[11px] font-bold px-2 py-1.5 rounded-lg bg-blue-50 border border-slate-200 text-slate-800 cursor-pointer"
              title="অভিযোগ ট্র্যাক"
            >
              🔍 ট্র্যাক
            </button>
            {showNoticeButton && (
              <button
                type="button"
                onClick={handleNoticeClick}
                title="নতুন নোটিশ দেখুন"
                className="notice-wiggle animate-bounce inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-1.5 rounded-lg border border-sky-400/70 bg-sky-400/20 text-sky-200 cursor-pointer"
              >
                <span>🔔</span>
              </button>
            )}
            {isLoggedIn ? (
              <a
                href="/dashboard"
                className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-blue-600/90 text-white"
              >
                ড্যাশবোর্ড
              </a>
            ) : (
              <button
                onClick={() => setAuthModal("login")}
                className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-blue-600/90 text-white cursor-pointer"
              >
                লগইন
              </button>
            )}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
              aria-label="Menu"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                viewBox="0 0 24 24"
              >
                {menuOpen ? (
                  <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
                ) : (
                  <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden absolute right-3 top-16 w-60 rounded-2xl bg-white border border-slate-200 shadow-2xl p-2.5 space-y-1 text-xs font-medium z-50">
            <a
              href="#"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-blue-50 text-blue-800 font-bold"
            >
              <span>🏠</span> হোম
            </a>
            <a
              href="#story"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-blue-50/70"
            >
              <span>📖</span> আমার গল্প
            </a>
            <a
              href="#plan"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-blue-50/70"
            >
              <span>📋</span> পরিকল্পনা
            </a>
            <a
              href="#gallery"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-blue-50/70"
            >
              <span>🖼️</span> গ্যালারি
            </a>
            {notice.enabled && notice.title && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  handleNoticeClick();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sky-700 hover:bg-sky-400/10 cursor-pointer"
              >
                <span>🔔</span> নোটিশ
              </button>
            )}
            <div className="border-t border-slate-200 pt-1.5 mt-1.5 space-y-1.5">
              {isLoggedIn ? (
                <a
                  href="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="block text-center w-full py-2 rounded-xl border border-blue-400/40 text-blue-700 text-xs font-bold"
                >
                  ড্যাশবোর্ডে যান →
                </a>
              ) : (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setAuthModal("register");
                  }}
                  className="w-full py-2 rounded-xl border border-blue-400/40 text-blue-700 text-xs font-bold cursor-pointer"
                >
                  নতুন রেজিস্ট্রেশন
                </button>
              )}
              <a
                href="#opinion"
                onClick={() => setMenuOpen(false)}
                className="block text-center w-full py-2 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold text-xs"
              >
                মতামত দিন
              </a>
            </div>
          </div>
        )}
      </header>

      {/* ================= HERO ================= */}
      <section className="relative min-h-[92vh] flex items-center overflow-hidden pt-16">
        <div
          className="absolute top-[-110px] right-[-80px] w-[520px] h-[520px] rounded-full hero-glow-1 glow-breathe pointer-events-none opacity-95"
        />
        <div
          className="absolute bottom-[-110px] left-[-80px] w-[480px] h-[480px] rounded-full hero-glow-2 glow-breathe pointer-events-none opacity-95"
          style={{ animationDelay: "2.2s" }}
        />
        <div className="absolute inset-0 arch-grid-hero pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 py-12 grid lg:grid-cols-2 gap-10 items-center w-full">
          <div>
            <div className="rise d1 inline-flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-full px-3.5 py-1 text-[11px] text-blue-700 font-semibold float-badge">
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
              {c.hero_badge}
            </div>

            <h1 className="rise d2 mt-4 text-3xl sm:text-5xl md:text-6xl font-black leading-[1.1] tracking-tight text-slate-900">
              {renderTitle(c.hero_title)}
            </h1>

            <p className="rise d3 mt-4 text-slate-700 text-sm sm:text-base max-w-lg leading-relaxed">
              {c.hero_subtitle}
            </p>

            <div className="rise d4 flex flex-wrap gap-2.5 mt-6">
              <a
                href="#plan"
                className="group relative bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white px-5 py-3 rounded-xl font-bold text-sm shadow-lg shadow-blue-600/30 transition-all flex items-center gap-2 overflow-hidden"
              >
                <span className="shimmer absolute inset-0" />
                <span className="relative">{c.hero_cta}</span>
                <svg
                  className="w-4 h-4 relative group-hover:translate-x-1 transition-transform"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" d="M5 12h14m-6-6l6 6-6 6" />
                </svg>
              </a>
              <a
                href="#story"
                className="bg-white border border-slate-300 text-slate-800 px-5 py-3 rounded-xl font-semibold text-sm hover:bg-blue-50 hover:border-blue-400/50 transition-all"
              >
                আমার গল্প পড়ুন
              </a>
            </div>

            <div className="rise d4 mt-5 grid grid-cols-3 gap-2 max-w-lg">
              <a
                href="#voter-lookup"
                className="card-drift drift-d1 rounded-xl bg-white hover:bg-blue-50/70 border border-blue-100 hover:border-blue-300 px-3 py-2 text-center shadow-xs transition"
              >
                <span className="block text-[11px] font-bold text-blue-700">লগইন ছাড়াই</span>
                <span className="block text-[10px] text-slate-600 mt-0.5">কেন্দ্র ও ক্রমিক খুঁজুন</span>
              </a>
              <Link
                href="/info#voting-guide"
                className="card-drift drift-d2 rounded-xl bg-white hover:bg-blue-50/70 border border-blue-100 hover:border-blue-300 px-3 py-2 text-center shadow-xs transition"
              >
                <span className="block text-[11px] font-bold text-sky-700">ভোটের নিয়ম</span>
                <span className="block text-[10px] text-slate-600 mt-0.5">জরুরি নম্বর</span>
              </Link>
              <a
                href="#opinion"
                className="card-drift drift-d3 rounded-xl bg-white hover:bg-blue-50/70 border border-blue-100 hover:border-blue-300 px-3 py-2 text-center shadow-xs transition"
              >
                <span className="block text-[11px] font-bold text-sky-700">মতামত দিন</span>
                <span className="block text-[10px] text-slate-600 mt-0.5">সরাসরি বার্তা</span>
              </a>
            </div>

            <div className="rise d4 mt-6 flex items-center gap-4 text-[11px] text-slate-700 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[9px] font-bold">
                  ✓
                </span>
                বনভেটির সন্তান
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[9px] font-bold">
                  ✓
                </span>
                ১৫+ বছর জনসেবা
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[9px] font-bold">
                  ✓
                </span>
                দলমতের ঊর্ধ্বে
              </div>
            </div>
          </div>

          <div className="relative rise d3 flex justify-center">
            <div
              className="absolute inset-2 rounded-full pointer-events-none glow-breathe"
              style={{
                background:
                  "radial-gradient(circle at center, rgba(37, 99, 235, 0.22) 0%, rgba(14, 165, 233, 0.12) 48%, transparent 74%)",
              }}
            />
            <div className="relative w-[250px] sm:w-[320px] md:w-[360px] pb-4 float-slow">
              <div
                aria-hidden="true"
                className="absolute inset-x-3 top-3 bottom-6 rounded-[30px] -rotate-3 bg-gradient-to-br from-blue-100 via-sky-50 to-white border border-blue-200/90 shadow-sm"
              />
              <div className="relative bg-white rounded-[30px] p-3 border border-blue-200 shadow-[0_22px_50px_-16px_rgba(37,99,235,0.24)] ring-4 ring-blue-50/90 transition-transform duration-300 hover:-translate-y-1">
                <div className="relative aspect-[4/5] rounded-[22px] overflow-hidden bg-blue-50 border border-blue-100">
                  <img
                    src={c.hero_image}
                    alt="প্রার্থী"
                    className="w-full h-full object-cover"
                  />
                  <div className="float-badge absolute top-3 left-3 inline-flex items-center gap-1.5 bg-white/95 backdrop-blur-sm border border-blue-200 text-blue-700 px-2.5 py-1 rounded-full text-[10px] font-extrabold shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
                    জনগণের প্রার্থী
                  </div>
                </div>
                <div className="float-badge absolute -bottom-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-blue-600 to-sky-600 text-white px-5 py-2 rounded-2xl font-extrabold text-xs shadow-lg shadow-blue-600/30 border-2 border-white whitespace-nowrap">
                  মেম্বার প্রার্থী • বনভেটি, খরনা ইউনিয়ন
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= COMPACT STATS BAR ================= */}
      <section className="relative -mt-4 z-10 max-w-5xl mx-auto px-4">
        <div className="bg-white border border-slate-200 rounded-2xl grid grid-cols-2 md:grid-cols-4 divide-x divide-slate-200 overflow-hidden shadow-xl">
          <div className="p-3.5 sm:p-5 text-center">
            <p className="text-xl sm:text-3xl font-black grad-gold">
              <Counter target={15} />+
            </p>
            <p className="text-[11px] text-slate-700 mt-0.5 font-semibold">
              বছরের জনসেবা
            </p>
          </div>
          <div className="p-3.5 sm:p-5 text-center">
            <p className="text-xl sm:text-3xl font-black grad-gold">
              <Counter target={6} />+
            </p>
            <p className="text-[11px] text-slate-700 mt-0.5 font-semibold">
              প্রধান সেবা খাত
            </p>
          </div>
          <div className="p-3.5 sm:p-5 text-center">
            <p className="text-xl sm:text-3xl font-black grad-gold">
              <Counter target={9} />
            </p>
            <p className="text-[11px] text-slate-700 mt-0.5 font-semibold">
              খরনা ইউনিয়ন ওয়ার্ড
            </p>
          </div>
          <div className="p-3.5 sm:p-5 text-center">
            <p className="text-xl sm:text-3xl font-black grad-gold">
              <Counter target={100} />%
            </p>
            <p className="text-[11px] text-slate-700 mt-0.5 font-semibold">
              মানুষের পাশে থাকার অঙ্গীকার
            </p>
          </div>
        </div>
      </section>
      <section className="max-w-5xl mx-auto px-4 pt-8">
        <p className="rounded-2xl border border-sky-400/40 bg-sky-50 p-4 text-sm text-sky-900 font-medium leading-relaxed">
          খরনা ইউনিয়ন পরিষদের ২১ জানুয়ারি ২০২৭-এর নির্বাচন স্থগিত করা হয়েছে। নতুন তারিখ জানতে উপজেলা নির্বাচন অফিসে যোগাযোগ করুন।
        </p>
      </section>


      {/* ================= NOTICE SECTION ================= */}
      {notice.enabled && notice.title && (
        <section id="notice" className="max-w-5xl mx-auto px-4 pt-8 scroll-mt-24">
          <div className="glass-card rounded-2xl border border-sky-400/30 bg-gradient-to-r from-sky-500/10 via-white to-blue-500/10 p-4 sm:p-5 flex items-start gap-3.5 shadow-xl">
            <div className="w-10 h-10 rounded-xl bg-sky-400/20 border border-sky-300/40 flex items-center justify-center text-lg shrink-0">
              📢
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-sky-400 text-slate-950 px-2 py-0.5 rounded-md">
                  জরুরি নোটিশ
                </span>
                {notice.updated_at && (
                  <span className="text-[10px] text-slate-500">
                    {new Date(notice.updated_at).toLocaleDateString("bn-BD")}
                  </span>
                )}
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 mt-1.5">
                {notice.title}
              </h3>
              {notice.body && (
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed whitespace-pre-line">
                  {notice.body}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ================= STORY & BIOGRAPHY ================= */}
      <section id="story" className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="glass-card rounded-3xl p-5 sm:p-7 reveal grid lg:grid-cols-3 gap-5 items-center">
          <div className="flex items-center gap-4 lg:block">
            <div className="w-24 h-24 sm:w-28 sm:h-28 lg:w-full lg:h-48 rounded-2xl overflow-hidden border border-slate-200 shrink-0 lg:mb-3">
              <img
                src={c.about_image}
                alt="মোঃ আব্দুল করিম"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="inline-block text-sky-700 font-bold text-[10px] tracking-widest uppercase bg-sky-500/10 border border-sky-400/20 px-2.5 py-0.5 rounded-full">
                আমার গল্প
              </span>
              <h2 className="font-black text-base sm:text-lg text-white mt-1.5">
                মোঃ আব্দুল করিম
              </h2>
              <p className="text-[11px] text-blue-700 font-semibold mt-0.5">
                মেম্বার প্রার্থী • বনভেটি, খরনা ইউনিয়ন
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                স্নাতক (সম্মান) — সমাজবিজ্ঞান
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3 text-slate-600 text-xs sm:text-sm leading-relaxed">
            <div className="border-l-4 border-blue-500 pl-3.5 bg-blue-500/5 py-2 rounded-r-xl">
              <p className="text-blue-800 font-semibold italic">
                “রাজনীতি আমার কাছে ক্ষমতার প্রদর্শনী নয় — এটা মানুষের দেওয়া আমানত। যেখানে অন্যায় বা বিপদ, সেখানেই আমি পাশে আছি।”
              </p>
            </div>
            <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
              <div className="bg-slate-50 border border-slate-200 text-slate-900 rounded-xl p-3">
                <p className="font-bold text-slate-900">শিকড় ও সেবা</p>
                <p className="text-slate-500 mt-1">
                  বনভেটির কৃষক পরিবারে জন্ম; ১৫ বছর ধরে চিকিৎসা, ত্রাণ ও জরুরি সহায়তায় মানুষের পাশে।
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 text-slate-900 rounded-xl p-3">
                <p className="font-bold text-slate-900">শিক্ষা ও যুব</p>
                <p className="text-slate-500 mt-1">
                  অসচ্ছল শিক্ষার্থীদের বিনা মূল্যে টিউশন, বই ও ব্যক্তিগত তহবিল থেকে বৃত্তি সহায়তা।
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 text-slate-900 rounded-xl p-3">
                <p className="font-bold text-slate-900">নিরাপত্তা ও ভাতা</p>
                <p className="text-slate-500 mt-1">
                  নারী ও প্রবীণদের নিরাপদ চলাচল এবং বয়স্ক-বিধবা ভাতা সঠিক মানুষের হাতে পৌঁছানো।
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= LARAVEL-INSPIRED VIDEO & CAMPAIGN SHOWCASE ================= */}
      <VideoShowcase posterImage={c.hero_image} />

      {/* ================= PLAN ================= */}
      <section id="plan" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-xl mx-auto reveal">
          <span className="inline-block text-blue-700 font-bold text-xs tracking-widest uppercase bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
            আমার পরিকল্পনা
          </span>
          <h2 className="text-2xl sm:text-4xl font-black mt-3 tracking-tight">
            ৬+ মূল <span className="grad-text">অগ্রাধিকার</span>
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-2">
            প্রতিটি পাড়ার মানুষের দৈনন্দিন সমস্যার বাস্তব সমাধান — কথায় নয়, কাজে।
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5 mt-8">
          {plans.map((p, idx) => (
            <div
              key={idx}
              className={`glass-card rounded-2xl p-3.5 sm:p-5 relative overflow-hidden group reveal stagger-${
                idx + 1
              } card-drift drift-d${(idx % 4) + 1}`}
            >
              <div
                className={`absolute -top-10 -right-10 w-28 h-28 bg-gradient-to-br ${p.glow} to-transparent rounded-full blur-2xl pointer-events-none`}
              />

              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-black tracking-wider text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-lg">
                  {p.num}
                </span>
              </div>

              <div className="relative h-20 sm:h-24 rounded-xl bg-blue-50/70 border border-blue-100 overflow-hidden flex items-center justify-center mb-3">
                {idx === 0 && (
                  <svg viewBox="0 0 160 90" className="w-full h-full">
                    <rect x="0" y="52" width="160" height="38" fill="#1e3a8a" />
                    <line x1="0" y1="52" x2="160" y2="52" stroke="#60a5fa" strokeWidth="1.5" opacity="0.7" />
                    <line x1="12" y1="72" x2="38" y2="72" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="10 10" className="anim-dash" />
                    <line x1="58" y1="72" x2="84" y2="72" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="10 10" className="anim-dash" />
                    <line x1="104" y1="72" x2="130" y2="72" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="10 10" className="anim-dash" />
                    <g className="anim-car" transform="translate(46,32)">
                      <rect x="0" y="10" width="36" height="12" rx="5" fill="#2563eb" />
                      <rect x="6" y="3" width="18" height="9" rx="3" fill="#60a5fa" />
                      <circle cx="9" cy="23" r="3.5" fill="#0f172a" stroke="#FBBF24" strokeWidth="1" />
                      <circle cx="27" cy="23" r="3.5" fill="#0f172a" stroke="#FBBF24" strokeWidth="1" />
                      <circle cx="36" cy="16" r="2" fill="#FEF08A" className="animate-pulse" />
                    </g>
                  </svg>
                )}
                {idx === 1 && (
                  <svg viewBox="0 0 160 90" className="w-full h-full">
                    <path d="M10 55 H55 L65 35 L75 68 L85 42 L95 55 H150" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="anim-ecg" />
                    <g className="anim-heart" transform="translate(80,25)">
                      <path d="M0 6 C-6 -4 -20 -2 -20 10 C-20 20 0 30 0 30 C0 30 20 20 20 10 C20 -2 6 -4 0 6 Z" fill="#F43F5E" />
                      <rect x="-3" y="6" width="6" height="14" rx="1.5" fill="#fff" />
                      <rect x="-7" y="10" width="14" height="6" rx="1.5" fill="#fff" />
                    </g>
                  </svg>
                )}
                {idx === 2 && (
                  <svg viewBox="0 0 160 90" className="w-full h-full">
                    <g className="anim-star" transform="translate(130,22)"><circle cx="0" cy="0" r="3" fill="#FBBF24" /></g>
                    <g className="anim-star" style={{ animationDelay: "0.7s" }} transform="translate(28,20)"><circle cx="0" cy="0" r="2.5" fill="#2563eb" /></g>
                    <g className="anim-book" transform="translate(80,48)">
                      <path d="M-42,-20 Q-20,-25 0,-15 L0,24 Q-20,14 -42,19 Z" fill="#F59E0B" />
                      <path d="M42,-20 Q20,-25 0,-15 L0,24 Q20,14 42,19 Z" fill="#FBBF24" />
                      <line x1="0" y1="-15" x2="0" y2="24" stroke="#78350F" strokeWidth="2" />
                      <line x1="-32" y1="-6" x2="-10" y2="-4" stroke="#fff" strokeWidth="2" opacity="0.8" />
                      <line x1="10" y1="-4" x2="32" y2="-6" stroke="#fff" strokeWidth="2" opacity="0.8" />
                    </g>
                  </svg>
                )}
                {idx === 3 && (
                  <svg viewBox="0 0 160 90" className="w-full h-full">
                    <ellipse cx="80" cy="74" rx="26" ry="6" fill="none" stroke="#38BDF8" strokeWidth="1.8" className="anim-ripple" />
                    <ellipse cx="80" cy="74" rx="26" ry="6" fill="none" stroke="#38BDF8" strokeWidth="1.2" className="anim-ripple" style={{ animationDelay: "1s" }} />
                    <g className="anim-drop" transform="translate(80,42)">
                      <path d="M0 -28 C14 -6 18 8 0 22 C-18 8 -14 -6 0 -28 Z" fill="#0284c7" />
                      <path d="M-4 -8 C-6 2 -2 8 2 11" stroke="#E0F2FE" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                    </g>
                  </svg>
                )}
                {idx === 4 && (
                  <svg viewBox="0 0 160 90" className="w-full h-full">
                    <circle cx="80" cy="45" r="34" fill="none" stroke="#3b82f6" strokeWidth="1.2" strokeDasharray="6 8" opacity="0.45" className="anim-radar" />
                    <g className="anim-shield" transform="translate(80,45)">
                      <path d="M0 -28 L26 -18 L26 6 C26 21 0 31 0 31 C0 31 -26 21 -26 6 L-26 -18 Z" fill="#2563eb" stroke="#93c5fd" strokeWidth="1.8" />
                      <path d="M-11 1 L-3 10 L13 -8" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                  </svg>
                )}
                {idx === 5 && (
                  <svg viewBox="0 0 160 90" className="w-full h-full">
                    <path d="M18 45 Q42 28 68 45" fill="none" stroke="#60a5fa" strokeWidth="2" strokeDasharray="4 4" opacity="0.7" />
                    <ellipse cx="98" cy="76" rx="16" ry="4" fill="#94a3b8" opacity="0.4" />
                    <g className="anim-ball" transform="translate(98,44)">
                      <circle cx="0" cy="0" r="21" fill="#2563eb" stroke="#93c5fd" strokeWidth="1.5" />
                      <polygon points="0,-9 9,-3 6,8 -6,8 -9,-3" fill="#eff6ff" />
                      <path d="M0 -21 L0 -9 M20 -6 L9 -3 M13 17 L6 8 M-13 17 L-6 8 M-20 -6 L-9 -3" stroke="#eff6ff" strokeWidth="2" />
                    </g>
                  </svg>
                )}
              </div>

              <h3 className="font-bold text-sm sm:text-base text-slate-900 leading-snug">
                {p.title}
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-600 mt-1.5 leading-relaxed">
                {p.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= PUBLIC INFO & CENTERS ================= */}
      <section id="public-info" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 reveal">
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <div>
            <span className="text-blue-700 font-bold text-xs tracking-widest uppercase">
              ভোটকেন্দ্র ও জরুরি তথ্য
            </span>
            <h2 className="text-2xl sm:text-3xl font-black mt-2">
              নির্বাচনের <span className="grad-text">খবর</span> ও কেন্দ্র
            </h2>
          </div>
          <Link
            href="/info#voting-guide"
            className="px-4 py-2 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-400/30 text-blue-700 text-xs sm:text-sm font-bold transition"
          >
            ভোট দেওয়ার নিয়ম, জরুরি নম্বর ও সেবা গাইড →
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-4 mt-7">
          <div className="glass-card rounded-2xl p-5 border border-slate-200 space-y-3">
            <h3 className="text-sm sm:text-base font-extrabold text-blue-700">
              সর্বশেষ নির্বাচনের খবর
            </h3>
            {publicInfo.news.filter((n) => n.published).length === 0 ? (
              <p className="text-xs text-slate-500">
                এখনও কোনো খবর প্রকাশিত হয়নি।
              </p>
            ) : (
              <div className="space-y-3">
                {publicInfo.news
                  .filter((n) => n.published)
                  .slice(0, 3)
                  .map((n) => (
                    <div
                      key={n.id}
                      className="bg-slate-50 border border-slate-200 text-slate-900 rounded-xl p-3 space-y-1"
                    >
                      <p className="text-xs sm:text-sm font-bold text-slate-900">
                        {n.title}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {n.body}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className="glass-card rounded-2xl p-5 border border-slate-200 space-y-3">
            <h3 className="text-sm sm:text-base font-extrabold text-blue-700">
              ভোটকেন্দ্রের তালিকা
            </h3>
            {publicInfo.centers.length === 0 ? (
              <p className="text-xs text-slate-500">
                ভোটকেন্দ্রের তথ্য শীঘ্রই যুক্ত হবে।
              </p>
            ) : (
              <div className="space-y-2.5">
                {publicInfo.centers.slice(0, 4).map((center) => (
                  <div
                    key={center.id}
                    className="bg-slate-50 border border-slate-200 text-slate-900 rounded-xl p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {center.name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {center.address}
                      </p>
                    </div>
                    {center.mapUrl && (
                      <a
                        href={center.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-blue-100 text-blue-800 text-[11px] font-bold shrink-0"
                      >
                        ম্যাপ →
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================= PUBLIC VOTER CENTER LOOKUP ================= */}
      <section id="voter-lookup" className="max-w-3xl mx-auto px-4 sm:px-6 py-12 scroll-mt-20 reveal">
        <div className="glass-card rounded-3xl p-6 sm:p-8 border border-blue-400/25 space-y-4">
          <div>
            <span className="text-blue-700 font-bold text-xs tracking-widest uppercase">
              লগইন ছাড়াই
            </span>
            <h2 className="text-xl sm:text-2xl font-black mt-1">
              আপনার <span className="grad-text">ভোটকেন্দ্র ও ক্রমিক</span> খুঁজুন
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              লগইন ছাড়াই নাম, পিতা বা মাতার নাম এবং জন্মসাল দিয়ে আপনার ভোটার ক্রমিক নম্বর ও ভোটকেন্দ্র বের করুন।
            </p>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!vcName.trim() || !vcParent.trim() || !vcYear.trim()) return;
              setVcLoading(true);
              setVcError("");
              setVcMatches(null);
              try {
                const { data, error } = await supabase.rpc(
                  "public_find_voter_center",
                  {
                    p_name: vcName.trim(),
                    p_parent_name: vcParent.trim(),
                    p_birth_year: vcYear.trim(),
                  }
                );
                if (error) throw error;
                setVcMatches(
                  (data as {
                    name: string;
                    voting_center: string;
                    serial_no: string;
                  }[]) || []
                );
              } catch (err: any) {
                setVcError(err?.message || "খোঁজা যায়নি, আবার চেষ্টা করুন।");
              } finally {
                setVcLoading(false);
              }
            }}
            className="space-y-2.5"
          >
            <input
              required
              value={vcName}
              onChange={(e) => setVcName(e.target.value)}
              placeholder="আপনার নাম"
              className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-blue-400"
            />
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                required
                value={vcParent}
                onChange={(e) => setVcParent(e.target.value)}
                placeholder="পিতা বা মাতার নাম"
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-blue-400"
              />
              <input
                required
                value={vcYear}
                onChange={(e) => setVcYear(e.target.value)}
                placeholder="জন্মসাল (যেমন: ১৯৯৯)"
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-blue-400"
              />
            </div>
            <button
              type="submit"
              disabled={vcLoading}
              className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 disabled:opacity-50 text-white py-2.5 rounded-xl font-bold text-xs sm:text-sm cursor-pointer"
            >
              {vcLoading ? "খুঁজছে..." : "কেন্দ্র ও ক্রমিক দেখুন"}
            </button>
          </form>
          {vcError && (
            <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-400/25 rounded-xl p-2.5">
              {vcError}
            </p>
          )}
          {vcMatches !== null && vcMatches.length === 0 && (
            <p className="text-xs text-slate-600">
              প্রদত্ত তথ্যের সাথে মিল রেখে কোনো ভোটার পাওয়া যায়নি।
            </p>
          )}
          {vcMatches && vcMatches.length > 0 && (
            <div className="space-y-2">
              {vcMatches.map((m, idx) => (
                <div
                  key={`${m.serial_no}-${idx}`}
                  className="bg-slate-50 border border-blue-200 rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {m.name}
                    </p>
                    <p className="text-[11px] text-slate-700 truncate">
                      ভোটকেন্দ্র: {m.voting_center}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-800 text-xs font-extrabold shrink-0">
                    ক্রমিক #{m.serial_no}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ================= OPINION ================= */}
      <section id="opinion" className="max-w-3xl mx-auto px-4 py-16 reveal">
        <div className="glass-card rounded-3xl p-6 sm:p-8 text-center">
          <span className="text-blue-700 font-bold text-xs tracking-widest uppercase">
            আপনার মতামত
          </span>
          <h2 className="text-2xl sm:text-3xl font-black mt-2">
            এলাকার <span className="grad-text">সমস্যা</span> আমাদের জানান
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-2">
            আপনার পরামর্শ ও অভিযোগ সরাসরি পৌঁছাবে প্রার্থীর কাছে — সম্পূর্ণ গোপনীয়।
          </p>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!opinionName.trim() || !opinionMessage.trim()) return;
              setOpinionSending(true);
              try {
                const { data, error } = await supabase.rpc("submit_opinion", {
                  p_name: opinionName.trim(),
                  p_phone: opinionPhone.trim() || null,
                  p_message: opinionMessage.trim(),
                });
                if (error) throw error;
                triggerWebPush({
                  eventType: "opinion",
                  title: "নতুন অভিযোগ / মতামত এসেছে",
                  body: `${opinionName.trim()} (${data?.tracking_code || "নতুন"}): ${opinionMessage.trim().slice(0, 80)}`,
                  url: "/dashboard",
                });
                setOpinionName("");
                setOpinionPhone("");
                setOpinionMessage("");
                setCopiedCode(false);
                setOpinionPopup({
                  type: "success",
                  title: "মতামত গ্রহণ করা হয়েছে",
                  message:
                    "ধন্যবাদ! আপনার মতামত ও অভিযোগ সরাসরি প্রার্থীর কাছে পৌঁছে গেছে। নিচের ট্র্যাকিং নম্বরটি সংরক্ষণ করুন।",
                  trackingCode: data?.tracking_code || undefined,
                });
              } catch (err: any) {
                setOpinionPopup({
                  type: "error",
                  title: "পাঠানো যায়নি",
                  message: err?.message || "আবার চেষ্টা করুন।",
                });
              } finally {
                setOpinionSending(false);
              }
            }}
            className="mt-6 text-left space-y-3"
          >
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                required
                value={opinionName}
                onChange={(e) => setOpinionName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-4 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-blue-400"
                placeholder="আপনার নাম"
              />
              <input
                value={opinionPhone}
                onChange={(e) => setOpinionPhone(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-4 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-blue-400"
                placeholder="মোবাইল (ঐচ্ছিক)"
              />
            </div>
            <textarea
              required
              rows={3}
              value={opinionMessage}
              onChange={(e) => setOpinionMessage(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-4 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-blue-400"
              placeholder="আপনার মতামত..."
            />
            <button
              type="submit"
              disabled={opinionSending}
              className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 disabled:opacity-60 text-white py-3 rounded-xl font-bold text-sm shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
            >
              {opinionSending ? "পাঠানো হচ্ছে..." : "পাঠান"}
            </button>
          </form>

          {/* অভিযোগের অবস্থা দেখুন */}
          <div className="mt-8 pt-6 border-t border-slate-200 text-left space-y-3">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                অভিযোগের অবস্থা দেখুন
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                ট্র্যাকিং নম্বর (এবং মোবাইল নম্বর দিয়ে থাকলে সেটি) দিন।
              </p>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!lookupCode.trim()) return;
                setLookupLoading(true);
                setLookupError("");
                setLookupResult(null);
                try {
                  const { data, error } = await supabase.rpc(
                    "lookup_opinion_status",
                    {
                      p_tracking_code: lookupCode.trim(),
                      p_phone: lookupPhone.trim() || null,
                    }
                  );
                  if (error) throw error;
                  if (!data?.found) {
                    setLookupError(
                      data?.phone_required
                        ? "সঠিক মোবাইল নম্বর দিন।"
                        : "এই ট্র্যাকিং নম্বরে কোনো অভিযোগ পাওয়া যায়নি।"
                    );
                  } else {
                    setLookupResult(data);
                  }
                } catch (err: any) {
                  setLookupError(err?.message || "খোঁজা যায়নি, আবার চেষ্টা করুন।");
                } finally {
                  setLookupLoading(false);
                }
              }}
              className="grid sm:grid-cols-3 gap-2"
            >
              <input
                required
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="যেমন: করিম-42"
                className="bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-blue-400"
              />
              <input
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                placeholder="মোবাইল নম্বর (যদি দিয়ে থাকেন)"
                className="bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-blue-400"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="bg-slate-100 hover:bg-slate-200 border border-slate-200 text-white py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm cursor-pointer disabled:opacity-50"
              >
                {lookupLoading ? "খুঁজছে..." : "অবস্থা দেখুন"}
              </button>
            </form>

            {lookupError && (
              <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-400/25 rounded-xl px-3.5 py-2.5">
                {lookupError}
              </p>
            )}

            {lookupResult && (
              <div className="bg-slate-50 border border-blue-200 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-blue-700 tracking-wider">
                    {lookupResult.tracking_code}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      lookupResult.status === "সমাধান"
                        ? "bg-blue-100 text-blue-800 border border-blue-400/30"
                        : lookupResult.status === "চলছে"
                        ? "bg-sky-500/20 text-sky-700 border border-sky-400/30"
                        : "bg-sky-500/20 text-sky-700 border border-sky-400/30"
                    }`}
                  >
                    {lookupResult.status}
                  </span>
                </div>
                {lookupResult.admin_reply ? (
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                    <p className="text-[11px] text-blue-700 font-bold">
                      উত্তর:
                    </p>
                    <p className="text-xs sm:text-sm text-slate-800 mt-1 whitespace-pre-line">
                      {lookupResult.admin_reply}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    এখনও কোনো উত্তর যুক্ত হয়নি।
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================= OPINION POPUP ================= */}
      {opinionPopup && (
        <div
          className="fixed inset-0 z-[110] bg-blue-950/25 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setOpinionPopup(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl glass-card border border-blue-400/25 overflow-hidden shadow-2xl"
          >
            <div
              className={`p-5 flex items-center gap-3 ${
                opinionPopup.type === "success"
                  ? "bg-gradient-to-r from-blue-600/90 to-blue-800/90"
                  : "bg-gradient-to-r from-rose-600/90 to-rose-800/90"
              }`}
            >
              <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center text-xl font-black text-white shrink-0">
                {opinionPopup.type === "success" ? "✓" : "✕"}
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-white/75 font-bold">
                  বনভেটি • খরনা ইউনিয়ন
                </p>
                <h3 className="text-base font-extrabold text-slate-900">
                  {opinionPopup.title}
                </h3>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {opinionPopup.message}
              </p>
              {opinionPopup.trackingCode && (
                <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] text-blue-700 font-bold uppercase">
                      ট্র্যাকিং নম্বর
                    </p>
                    <p className="text-base font-black text-white tracking-wider">
                      {opinionPopup.trackingCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!opinionPopup.trackingCode) return;
                      try {
                        await navigator.clipboard.writeText(
                          opinionPopup.trackingCode
                        );
                        setCopiedCode(true);
                      } catch {}
                    }}
                    className="px-3 py-1.5 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/30 text-blue-800 text-xs font-bold cursor-pointer"
                  >
                    {copiedCode ? "কপি হয়েছে ✓" : "কপি করুন"}
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setOpinionPopup(null)}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-slate-950 font-extrabold text-xs cursor-pointer transition"
              >
                ঠিক আছে
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= TRACK OPINION MODAL (TOPBAR) ================= */}
      <TrackOpinionModal
        open={trackModalOpen}
        onClose={() => setTrackModalOpen(false)}
      />

      {/* ================= VOLUNTEER APPLICATION MODAL (FOOTER LINK) ================= */}
      <VolunteerModal
        open={volunteerModalOpen}
        areas={publicAreas}
        onClose={() => setVolunteerModalOpen(false)}
        onOpenLogin={() => setAuthModal("login")}
      />

      {/* ================= SEPARATE LOGIN MODAL ================= */}
      <AdminLoginModal
        mode={authModal}
        lockClose={maintenanceMode && !isAdminLoggedIn}
        onClose={() => setAuthModal(null)}
        onLoginSuccess={({ isAdmin }) => {
          setIsLoggedIn(true);
          setIsAdminLoggedIn(isAdmin);
          if (isAdmin) setMaintenanceLocked(false);
        }}
      />

      {/* ================= GALLERY (Bottom, toggleable from Settings) ================= */}
      {showGalleryOnHome && (
        <section id="gallery" className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex items-end justify-between reveal">
            <div>
              <span className="text-blue-700 font-bold text-xs tracking-widest uppercase">
                গ্যালারি
              </span>
              <h2 className="text-xl sm:text-2xl font-black mt-1">
                কাজের <span className="grad-text">ছবি</span>
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">
            {[c.gallery_1, c.gallery_2, c.gallery_3, c.gallery_4].map((url, i) => (
              <div
                key={i}
                className="reveal aspect-square rounded-2xl overflow-hidden border border-slate-200 hover:border-blue-400/50 transition-all duration-300 shadow-lg group relative"
              >
                <img
                  src={url}
                  alt={`gallery ${i + 1}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ================= FOOTER ================= */}
      <footer className="border-t border-slate-200 bg-slate-50 text-slate-600 py-10 mt-8">
        <div className="max-w-6xl mx-auto px-5 grid md:grid-cols-4 gap-8">
          <div>
            <p className="font-bold text-slate-900 text-sm tracking-wide">
              মোঃ আব্দুল করিম
            </p>
            <p className="text-[11px] text-blue-700/90 mt-0.5">
              বনভেটি, খরনা ইউনিয়ন • ২০২৭
            </p>
            <p className="text-xs mt-3 leading-relaxed">
              বনভেটি ও খরনা ইউনিয়নের মানুষের পাশে, সদা সর্বদা। স্বচ্ছতা ও উন্নয়নের প্রতিশ্রুতি।
            </p>
          </div>
          <div>
            <p className="text-slate-900 font-bold text-xs mb-3">দ্রুত লিংক</p>
            <ul className="space-y-1.5 text-xs">
              <li>
                <a href="#voter-lookup" className="hover:text-blue-700 transition-colors">
                  ভোটকেন্দ্র ও ক্রমিক খুঁজুন
                </a>
              </li>
              <li>
                <a href="#story" className="hover:text-blue-700 transition-colors">
                  আমার গল্প
                </a>
              </li>
              <li>
                <a href="#plan" className="hover:text-blue-700 transition-colors">
                  পরিকল্পনা
                </a>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-slate-900 font-bold text-xs mb-3">যোগাযোগ</p>
            <ul className="space-y-1.5 text-xs">
              <li>✉️ info@kharnaunion.com</li>
              <li>📍 বনভেটি, খরনা ইউনিয়ন, শাজাহানপুর, বগুড়া</li>
            </ul>
          </div>
          <div>
            <p className="text-slate-900 font-bold text-xs mb-3">অ্যাকাউন্ট ও টিম</p>
            {isLoggedIn ? (
              <a
                href="/dashboard"
                className="text-xs text-blue-700 font-bold hover:underline block mb-1.5"
              >
                ড্যাশবোর্ডে যান →
              </a>
            ) : (
              <>
                <button
                  onClick={() => setAuthModal("login")}
                  className="text-xs text-blue-700 font-bold hover:underline block mb-1.5 cursor-pointer"
                >
                  লগইন করুন →
                </button>
                <button
                  onClick={() => setAuthModal("register")}
                  className="text-xs text-sky-700 font-bold hover:underline block mb-1.5 cursor-pointer"
                >
                  রেজিস্ট্রেশন করুন →
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setVolunteerModalOpen(true)}
              className="text-xs text-sky-700 font-bold hover:underline block cursor-pointer"
            >
              স্বেচ্ছাসেবক আবেদন →
            </button>
          </div>
        </div>
        <div className="border-t border-slate-200 mt-8 pt-5 text-center text-[11px] space-y-1">
          <p>© ২০২৭ মোঃ আব্দুল করিম — বনভেটি, খরনা ইউনিয়ন • সর্বস্বত্ব সংরক্ষিত</p>
          <p className="text-slate-500 tracking-wider font-medium">
            Developer:{" "}
            <span className="grad-text font-extrabold text-xs tracking-wide">
              Rakib Hasan
            </span>
          </p>
        </div>
      </footer>
    </main>
  );
}
