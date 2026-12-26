"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

const DEFAULT: Record<string, string> = {
  hero_badge: "ইউনিয়ন পরিষদ নির্বাচন ২০২৫ • বনভেটি",
  hero_title: "বনভেটির মানুষের পাশে, সদা সর্বদা",
  hero_subtitle:
    "স্বচ্ছতা, জবাবদিহিতা ও উন্নয়নের প্রতিশ্রুতি নিয়ে আপনার সেবায়। চলুন একসাথে এগিয়ে যাই — একটি সমৃদ্ধ বনভেটির জন্য।",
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
            const step = Math.max(1, Math.ceil(target / 40));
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

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("site_content").select("key,value");
      if (data) {
        const map: Record<string, string> = { ...DEFAULT };
        data.forEach((x: any) => {
          if (x.value) map[x.key] = x.value;
        });
        setC(map);
      }
    })();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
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
      { threshold: 0.1 }
    );
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [c]);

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
      glow: "from-emerald-500/25",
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
      glow: "from-amber-500/25",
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

  return (
    <main className="bg-[#050A14] text-white overflow-x-hidden selection:bg-emerald-500/30">
      {/* ================= NAVBAR (Transparent -> Frosted Glass on Scroll) ================= */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled ? "nav-glass py-0" : "bg-transparent py-1"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <a href="#" className="flex items-center gap-2.5 group">
            <div className="relative w-9 h-9 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-xl flex items-center justify-center text-white font-extrabold text-lg shadow-lg shadow-emerald-500/30 group-hover:scale-105 transition-transform">
              ক
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 rounded-full animate-pulse border-2 border-[#050A14]" />
            </div>
            <div className="leading-tight">
              <p className="font-bold text-[15px] tracking-tight text-white">
                মোঃ আব্দুল করিম
              </p>
              <p className="text-[10px] text-emerald-300/80 font-medium">
                বনভেটি ইউনিয়ন • ২০২৫
              </p>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-1.5 text-sm font-medium">
            <a href="#" className="nav-link active px-3.5 py-2 text-emerald-300">
              হোম
            </a>
            <a href="#about" className="nav-link px-3.5 py-2 text-slate-300 hover:text-white">
              পরিচয়
            </a>
            <a href="#plan" className="nav-link px-3.5 py-2 text-slate-300 hover:text-white">
              পরিকল্পনা
            </a>
            <a href="#gallery" className="nav-link px-3.5 py-2 text-slate-300 hover:text-white">
              গ্যালারি
            </a>
            <a
              href="#opinion"
              className="ml-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.02]"
            >
              মতামত দিন
            </a>
          </nav>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors"
            aria-label="Menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              {menuOpen ? (
                <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Animated Drawer */}
        <div
          className={`md:hidden overflow-hidden transition-all duration-300 ${
            menuOpen ? "max-h-80 opacity-100 border-t border-white/10" : "max-h-0 opacity-0"
          } bg-[#050A14]/95 backdrop-blur-2xl px-4`}
        >
          <div className="py-4 space-y-1 text-sm font-medium">
            <a href="#" onClick={() => setMenuOpen(false)} className="block px-4 py-2.5 rounded-xl bg-emerald-500/15 text-emerald-300 font-bold">
              হোম
            </a>
            <a href="#about" onClick={() => setMenuOpen(false)} className="block px-4 py-2.5 rounded-xl text-slate-300 hover:bg-white/5">
              পরিচয়
            </a>
            <a href="#plan" onClick={() => setMenuOpen(false)} className="block px-4 py-2.5 rounded-xl text-slate-300 hover:bg-white/5">
              পরিকল্পনা
            </a>
            <a href="#gallery" onClick={() => setMenuOpen(false)} className="block px-4 py-2.5 rounded-xl text-slate-300 hover:bg-white/5">
              গ্যালারি
            </a>
            <a href="#opinion" onClick={() => setMenuOpen(false)} className="block px-4 py-3 rounded-xl bg-emerald-600 text-white font-bold text-center mt-2">
              মতামত দিন
            </a>
          </div>
        </div>
      </header>

      {/* ================= HERO ================= */}
      <section className="relative min-h-[96vh] flex items-center overflow-hidden pt-20">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-12%] right-[-8%] w-[460px] h-[460px] bg-emerald-500/20 rounded-full blur-[130px] orb" />
          <div className="absolute bottom-[-15%] left-[-8%] w-[420px] h-[420px] bg-amber-500/15 rounded-full blur-[130px] orb orb-2" />
          <div className="absolute top-[28%] left-[32%] w-[280px] h-[280px] bg-emerald-400/10 rounded-full blur-[110px] orb orb-3" />
        </div>
        <div
          className="absolute inset-0 opacity-[0.035] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />

        <div className="relative max-w-7xl mx-auto px-5 py-14 grid lg:grid-cols-2 gap-12 items-center w-full">
          <div>
            <div className="rise d1 inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-400/20 rounded-full px-4 py-1.5 text-xs text-emerald-300 font-semibold">
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
              {c.hero_badge}
            </div>

            <h1 className="rise d2 mt-5 text-4xl sm:text-5xl md:text-6xl font-black leading-[1.08] tracking-tight text-white">
              {renderTitle(c.hero_title)}
            </h1>

            <p className="rise d3 mt-5 text-slate-300 text-base md:text-lg max-w-lg leading-relaxed">
              {c.hero_subtitle}
            </p>

            <div className="rise d4 flex flex-wrap gap-3 mt-8">
              <a
                href="#plan"
                className="group relative bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white px-6 py-3.5 rounded-xl font-bold shadow-xl shadow-emerald-600/30 transition-all flex items-center gap-2 overflow-hidden"
              >
                <span className="shimmer absolute inset-0" />
                <span className="relative">{c.hero_cta}</span>
                <svg className="w-4 h-4 relative group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" d="M5 12h14m-6-6l6 6-6 6" />
                </svg>
              </a>
              <a
                href="#about"
                className="bg-white/5 border border-white/15 backdrop-blur-md text-white px-6 py-3.5 rounded-xl font-semibold hover:bg-white/10 hover:border-emerald-400/40 transition-all"
              >
                পরিচয় জানুন
              </a>
            </div>

            <div className="rise d4 mt-9 flex items-center gap-5 text-xs text-slate-400 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold">✓</span>
                স্থানীয় বাসিন্দা
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold">✓</span>
                ১৫+ বছর সমাজসেবা
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold">✓</span>
                দলমত নির্বিশেষে সেবা
              </div>
            </div>
          </div>

          {/* Hero Portrait */}
          <div className="relative rise d3 flex justify-center">
            <div className="relative w-[270px] sm:w-[330px] md:w-[370px]">
              <div className="absolute -inset-4 bg-gradient-to-tr from-emerald-500/35 via-emerald-400/10 to-amber-400/25 rounded-[36px] blur-2xl" />
              <div className="relative glass-card rounded-[28px] p-3">
                <div className="aspect-[4/5] rounded-[20px] overflow-hidden">
                  <img
                    src={c.hero_image}
                    alt="প্রার্থী"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 px-5 py-2 rounded-xl font-extrabold text-xs sm:text-sm shadow-2xl whitespace-nowrap">
                  মেম্বার প্রার্থী • বনভেটি
                </div>
              </div>
              <div className="absolute -top-3 -right-3 bg-white/95 text-slate-900 rounded-xl px-3 py-1.5 shadow-xl flex items-center gap-2 text-[11px] font-extrabold">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
                লাইভ ক্যাম্পেইন
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= COMPACT STATS BAR ================= */}
      <section className="relative -mt-6 z-10 max-w-5xl mx-auto px-4">
        <div className="glass-card rounded-2xl grid grid-cols-2 md:grid-cols-4 divide-x divide-white/10 overflow-hidden">
          <div className="p-4 sm:p-5 text-center">
            <p className="text-2xl sm:text-3xl font-black grad-gold"><Counter target={15} /></p>
            <p className="text-[11px] text-slate-400 mt-1 font-medium">বছরের অভিজ্ঞতা</p>
          </div>
          <div className="p-4 sm:p-5 text-center">
            <p className="text-2xl sm:text-3xl font-black grad-gold"><Counter target={6} /></p>
            <p className="text-[11px] text-slate-400 mt-1 font-medium">মূল পরিকল্পনা</p>
          </div>
          <div className="p-4 sm:p-5 text-center">
            <p className="text-2xl sm:text-3xl font-black grad-gold"><Counter target={9} /></p>
            <p className="text-[11px] text-slate-400 mt-1 font-medium">ওয়ার্ড কভারেজ</p>
          </div>
          <div className="p-4 sm:p-5 text-center">
            <p className="text-2xl sm:text-3xl font-black grad-gold"><Counter target={100} /></p>
            <p className="text-[11px] text-slate-400 mt-1 font-medium">শতভাগ প্রতিশ্রুতি</p>
          </div>
        </div>
      </section>

      {/* ================= PLAN — COMPACT DARK GLASS CARDS + ANIMATED SVGs ================= */}
      <section id="plan" className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center max-w-xl mx-auto reveal">
          <span className="inline-block text-emerald-400 font-bold text-xs tracking-widest uppercase bg-emerald-500/10 border border-emerald-400/20 px-3 py-1 rounded-full">
            আমার পরিকল্পনা
          </span>
          <h2 className="text-2xl sm:text-4xl font-black mt-3 tracking-tight">
            ৬টি মূল <span className="grad-text">অগ্রাধিকার</span>
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-2">
            প্রতিটি পাড়ার মানুষের দৈনন্দিন সমস্যার বাস্তব সমাধান — কথায় নয়, কাজে।
          </p>
        </div>

        {/* Compact 2-col on mobile, 3-col on desktop */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5 mt-8 sm:mt-10">
          {plans.map((p, idx) => (
            <div key={idx} className="glass-card rounded-2xl p-3.5 sm:p-5 relative overflow-hidden group">
              {/* Soft radial glow top */}
              <div className={`absolute -top-10 -right-10 w-28 h-28 bg-gradient-to-br ${p.glow} to-transparent rounded-full blur-2xl pointer-events-none`} />

              {/* Top row: number + compact illustration */}
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-black tracking-wider text-amber-400/90 bg-amber-400/10 border border-amber-400/20 px-2 py-0.5 rounded-lg">
                  {p.num}
                </span>
              </div>

              {/* Illustration Box — sleek transparent glow */}
              <div className="relative h-20 sm:h-24 rounded-xl bg-white/[0.03] border border-white/[0.06] overflow-hidden flex items-center justify-center mb-3">
                {idx === 0 && (
                  <svg viewBox="0 0 160 90" className="w-full h-full">
                    <defs>
                      <linearGradient id="roadG" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1E293B" />
                        <stop offset="100%" stopColor="#0F172A" />
                      </linearGradient>
                    </defs>
                    <rect x="0" y="52" width="160" height="38" fill="url(#roadG)" />
                    <line x1="0" y1="52" x2="160" y2="52" stroke="#34D399" strokeWidth="1.5" opacity="0.5" />
                    <line x1="12" y1="72" x2="38" y2="72" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="10 10" className="anim-dash" />
                    <line x1="58" y1="72" x2="84" y2="72" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="10 10" className="anim-dash" />
                    <line x1="104" y1="72" x2="130" y2="72" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="10 10" className="anim-dash" />
                    <g className="anim-car" transform="translate(46,32)">
                      <rect x="0" y="10" width="36" height="12" rx="5" fill="#10B981" />
                      <rect x="6" y="3" width="18" height="9" rx="3" fill="#34D399" />
                      <circle cx="9" cy="23" r="3.5" fill="#020617" stroke="#FBBF24" strokeWidth="1" />
                      <circle cx="27" cy="23" r="3.5" fill="#020617" stroke="#FBBF24" strokeWidth="1" />
                      <circle cx="36" cy="16" r="2" fill="#FEF08A" className="animate-pulse" />
                    </g>
                  </svg>
                )}

                {idx === 1 && (
                  <svg viewBox="0 0 160 90" className="w-full h-full">
                    <path d="M10 55 H55 L65 35 L75 68 L85 42 L95 55 H150" fill="none" stroke="#34D399" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="anim-ecg" />
                    <g className="anim-heart" transform="translate(80,25)">
                      <path d="M0 6 C-6 -4 -20 -2 -20 10 C-20 20 0 30 0 30 C0 30 20 20 20 10 C20 -2 6 -4 0 6 Z" fill="#F43F5E" />
                      <rect x="-3" y="6" width="6" height="14" rx="1.5" fill="#fff" />
                      <rect x="-7" y="10" width="14" height="6" rx="1.5" fill="#fff" />
                    </g>
                  </svg>
                )}

                {idx === 2 && (
                  <svg viewBox="0 0 160 90" className="w-full h-full">
                    <g className="anim-star" transform="translate(130,22)">
                      <circle cx="0" cy="0" r="3" fill="#FBBF24" />
                    </g>
                    <g className="anim-star" style={{ animationDelay: "0.7s" }} transform="translate(28,20)">
                      <circle cx="0" cy="0" r="2.5" fill="#34D399" />
                    </g>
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
                      <path d="M0 -28 C14 -6 18 8 0 22 C-18 8 -14 -6 0 -28 Z" fill="#38BDF8" />
                      <path d="M-4 -8 C-6 2 -2 8 2 11" stroke="#E0F2FE" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                    </g>
                  </svg>
                )}

                {idx === 4 && (
                  <svg viewBox="0 0 160 90" className="w-full h-full">
                    <circle cx="80" cy="45" r="34" fill="none" stroke="#A855F7" strokeWidth="1.2" strokeDasharray="6 8" opacity="0.4" className="anim-radar" />
                    <g className="anim-shield" transform="translate(80,45)">
                      <path d="M0 -28 L26 -18 L26 6 C26 21 0 31 0 31 C0 31 -26 21 -26 6 L-26 -18 Z" fill="#10B981" stroke="#6EE7B7" strokeWidth="1.8" />
                      <path d="M-11 1 L-3 10 L13 -8" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                  </svg>
                )}

                {idx === 5 && (
                  <svg viewBox="0 0 160 90" className="w-full h-full">
                    <path d="M18 45 Q42 28 68 45" fill="none" stroke="#818CF8" strokeWidth="2" strokeDasharray="4 4" opacity="0.6" />
                    <ellipse cx="98" cy="76" rx="16" ry="4" fill="#000" opacity="0.4" />
                    <g className="anim-ball" transform="translate(98,44)">
                      <circle cx="0" cy="0" r="21" fill="#6366F1" stroke="#A5B4FC" strokeWidth="1.5" />
                      <polygon points="0,-9 9,-3 6,8 -6,8 -9,-3" fill="#0F172A" />
                      <path d="M0 -21 L0 -9 M20 -6 L9 -3 M13 17 L6 8 M-13 17 L-6 8 M-20 -6 L-9 -3" stroke="#0F172A" strokeWidth="2" />
                    </g>
                  </svg>
                )}
              </div>

              <h3 className="font-bold text-sm sm:text-base text-white leading-snug">
                {p.title}
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-400 mt-1.5 leading-relaxed">
                {p.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= ABOUT ================= */}
      <section id="about" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-card rounded-3xl p-6 sm:p-10 grid lg:grid-cols-2 gap-8 items-center reveal">
          <div>
            <span className="text-emerald-400 font-bold text-xs tracking-widest uppercase">
              পরিচয়
            </span>
            <h2 className="text-2xl sm:text-3xl font-black mt-2 leading-tight">
              কে এই <span className="grad-text">মোঃ আব্দুল করিম</span>?
            </h2>
            <p className="text-slate-300 text-sm mt-4 leading-relaxed">
              বনভেটি ইউনিয়নের মাটি ও মানুষের সন্তান। দীর্ঘ ১৫ বছর ধরে এলাকার শিক্ষা, স্বাস্থ্য ও অবকাঠামো উন্নয়নে নিবেদিতভাবে কাজ করছি। বিশ্বাস করি — সেবা মানে শুধু প্রতিশ্রুতি নয়, বাস্তবে কাজ দেখানো।
            </p>
            <div className="grid grid-cols-2 gap-2.5 mt-6">
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <p className="text-[10px] text-slate-400">শিক্ষা</p>
                <p className="font-bold text-xs sm:text-sm mt-0.5">স্নাতক (সম্মান)</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <p className="text-[10px] text-slate-400">পেশা</p>
                <p className="font-bold text-xs sm:text-sm mt-0.5">কৃষি ও সমাজসেবা</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <p className="text-[10px] text-slate-400">অভিজ্ঞতা</p>
                <p className="font-bold text-xs sm:text-sm mt-0.5">১৫ বছর সমাজসেবা</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <p className="text-[10px] text-slate-400">অঙ্গীকার</p>
                <p className="font-bold text-xs sm:text-sm mt-0.5">সবার সাথে, সবসময়</p>
              </div>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-3 bg-emerald-500/15 rounded-3xl blur-2xl" />
            <div className="relative rounded-2xl overflow-hidden border border-white/10">
              <img
                src={c.about_image}
                alt="আব্দুল করিম"
                className="w-full aspect-[4/3] sm:aspect-square object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ================= GALLERY ================= */}
      <section id="gallery" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex items-end justify-between reveal">
          <div>
            <span className="text-emerald-400 font-bold text-xs tracking-widest uppercase">গ্যালারি</span>
            <h2 className="text-2xl sm:text-3xl font-black mt-2">
              কাজের <span className="grad-text">ছবি</span>
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-7">
          {[c.gallery_1, c.gallery_2, c.gallery_3, c.gallery_4].map((url, i) => (
            <div
              key={i}
              className="reveal aspect-square rounded-2xl overflow-hidden border border-white/10 hover:border-emerald-400/50 hover:scale-[1.03] transition-all duration-300 cursor-pointer shadow-lg group relative"
            >
              <img src={url} alt={`gallery ${i + 1}`} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          ))}
        </div>
      </section>

      {/* ================= OPINION ================= */}
      <section id="opinion" className="max-w-3xl mx-auto px-4 py-16 reveal">
        <div className="glass-card rounded-3xl p-6 sm:p-8 text-center">
          <span className="text-emerald-400 font-bold text-xs tracking-widest uppercase">
            আপনার মতামত
          </span>
          <h2 className="text-2xl sm:text-3xl font-black mt-2">
            এলাকার <span className="grad-text">সমস্যা</span> আমাদের জানান
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-2">
            আপনার পরামর্শ ও অভিযোগ সরাসরি পৌঁছাবে প্রার্থীর কাছে — সম্পূর্ণ গোপনীয়।
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              alert("ধন্যবাদ! আপনার মতামত গ্রহণ করা হয়েছে।");
            }}
            className="mt-6 text-left space-y-3"
          >
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                required
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all"
                placeholder="আপনার নাম"
              />
              <input
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all"
                placeholder="মোবাইল (ঐচ্ছিক)"
              />
            </div>
            <textarea
              required
              rows={3}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all"
              placeholder="আপনার মতামত..."
            />
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white py-3 rounded-xl font-bold text-sm shadow-lg shadow-emerald-600/30 transition-all"
            >
              পাঠান
            </button>
          </form>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="border-t border-white/10 bg-[#030710] text-slate-400 py-10 mt-8">
        <div className="max-w-6xl mx-auto px-5 grid md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                ক
              </div>
              <div>
                <p className="font-bold text-white text-sm">মোঃ আব্দুল করিম</p>
                <p className="text-[10px]">বনভেটি ইউনিয়ন • ২০২৫</p>
              </div>
            </div>
            <p className="text-xs mt-3 leading-relaxed">
              বনভেটির মানুষের পাশে, সদা সর্বদা। স্বচ্ছতা ও উন্নয়নের প্রতিশ্রুতি।
            </p>
          </div>
          <div>
            <p className="text-white font-bold text-xs mb-3">দ্রুত লিংক</p>
            <ul className="space-y-1.5 text-xs">
              <li><a href="#about" className="hover:text-emerald-400 transition-colors">পরিচয়</a></li>
              <li><a href="#plan" className="hover:text-emerald-400 transition-colors">পরিকল্পনা</a></li>
              <li><a href="#gallery" className="hover:text-emerald-400 transition-colors">গ্যালারি</a></li>
            </ul>
          </div>
          <div>
            <p className="text-white font-bold text-xs mb-3">যোগাযোগ</p>
            <ul className="space-y-1.5 text-xs">
              <li>📞 ০১৭XX-XXXXXX</li>
              <li>✉️ info@bonbheti2025.com</li>
              <li>📍 বনভেটি, শাজাহানপুর, বগুড়া</li>
            </ul>
          </div>
          <div>
            <p className="text-white font-bold text-xs mb-3">সোশ্যাল</p>
            <div className="flex gap-2">
              <a href="#" className="w-8 h-8 bg-white/5 rounded-lg flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all text-xs">f</a>
              <a href="#" className="w-8 h-8 bg-white/5 rounded-lg flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all text-xs">in</a>
            </div>
          </div>
        </div>
        <div className="border-t border-white/5 mt-8 pt-5 text-center text-[11px]">
          © ২০২৫ মোঃ আব্দুল করিম — সর্বস্বত্ব সংরক্ষিত
        </div>
      </footer>
    </main>
  );
}
