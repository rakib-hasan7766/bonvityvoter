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
    "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=500&q=80",
  gallery_2:
    "https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=500&q=80",
  gallery_3:
    "https://images.unsplash.com/photo-1541544741938-0af808871cc0?w=500&q=80",
  gallery_4:
    "https://images.unsplash.com/photo-1519861531473-9200262188bf?w=500&q=80",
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

  return (
    <main className="bg-[#0B1220] text-white overflow-x-hidden">
      {/* NAVBAR */}
      <header className="glass fixed top-0 left-0 right-0 z-50">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between">
          <a href="#" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 bg-emerald-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-emerald-600/30 group-hover:scale-105 transition-transform">
              ক
            </div>
            <div className="leading-tight">
              <p className="font-bold text-[15px] tracking-tight">
                মোঃ আব্দুল করিম
              </p>
              <p className="text-[10px] text-slate-400 font-medium">
                বনভেটি ইউনিয়ন • ২০২৫
              </p>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            <a href="#" className="px-4 py-2 rounded-lg text-emerald-400 bg-emerald-500/10">
              হোম
            </a>
            <a href="#about" className="px-4 py-2 rounded-lg text-slate-300 hover:text-emerald-400 hover:bg-white/5 transition-all">
              পরিচয়
            </a>
            <a href="#plan" className="px-4 py-2 rounded-lg text-slate-300 hover:text-emerald-400 hover:bg-white/5 transition-all">
              পরিকল্পনা
            </a>
            <a href="#gallery" className="px-4 py-2 rounded-lg text-slate-300 hover:text-emerald-400 hover:bg-white/5 transition-all">
              গ্যালারি
            </a>
            <a href="#opinion" className="ml-2 bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-semibold shadow-lg shadow-emerald-600/30 hover:bg-emerald-500 transition-all">
              মতামত দিন
            </a>
          </nav>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center"
            aria-label="Menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden bg-[#0B1220]/95 border-t border-white/10 px-5 py-4 space-y-1 text-sm">
            <a href="#" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 font-semibold">
              হোম
            </a>
            <a href="#about" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg text-slate-300 hover:bg-white/5">
              পরিচয়
            </a>
            <a href="#plan" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg text-slate-300 hover:bg-white/5">
              পরিকল্পনা
            </a>
            <a href="#gallery" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg text-slate-300 hover:bg-white/5">
              গ্যালারি
            </a>
            <a href="#opinion" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg bg-emerald-600 text-white font-semibold text-center mt-2">
              মতামত দিন
            </a>
          </div>
        )}
      </header>

      {/* HERO */}
      <section className="relative min-h-screen flex items-center overflow-hidden pt-16">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-emerald-500/20 rounded-full blur-[120px] orb" />
          <div className="absolute bottom-[-15%] left-[-5%] w-[450px] h-[450px] bg-amber-500/15 rounded-full blur-[120px] orb orb-2" />
          <div className="absolute top-[30%] left-[30%] w-[300px] h-[300px] bg-emerald-400/10 rounded-full blur-[100px] orb orb-3" />
        </div>
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />

        <div className="relative max-w-7xl mx-auto px-5 py-16 grid lg:grid-cols-2 gap-14 items-center w-full">
          <div>
            <div className="rise d1 inline-flex items-center gap-2 bg-white/5 border border-white/10 backdrop-blur rounded-full px-4 py-1.5 text-xs text-emerald-300 font-medium">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
              {c.hero_badge}
            </div>

            <h1 className="rise d2 mt-6 text-4xl md:text-6xl font-extrabold leading-[1.08] tracking-tight text-white">
              {renderTitle(c.hero_title)}
            </h1>

            <p className="rise d3 mt-6 text-slate-300 text-base md:text-lg max-w-lg leading-relaxed">
              {c.hero_subtitle}
            </p>

            <div className="rise d4 flex flex-wrap gap-3 mt-8">
              <a
                href="#plan"
                className="group relative bg-emerald-600 text-white px-7 py-3.5 rounded-xl font-bold shadow-xl shadow-emerald-600/30 hover:bg-emerald-500 transition-all flex items-center gap-2 overflow-hidden"
              >
                <span className="shimmer absolute inset-0" />
                <span className="relative">{c.hero_cta}</span>
                <svg className="w-4 h-4 relative group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" d="M5 12h14m-6-6l6 6-6 6" />
                </svg>
              </a>
              <a
                href="#about"
                className="bg-white/5 border border-white/15 backdrop-blur text-white px-7 py-3.5 rounded-xl font-semibold hover:bg-white/10 transition-all"
              >
                পরিচয় জানুন
              </a>
            </div>

            <div className="rise d4 mt-10 flex items-center gap-5 text-xs text-slate-400 flex-wrap">
              <div className="flex items-center gap-2"><span className="text-emerald-400 text-base">✓</span> স্থানীয় বাসিন্দা</div>
              <div className="flex items-center gap-2"><span className="text-emerald-400 text-base">✓</span> ১৫+ বছর সমাজসেবা</div>
              <div className="flex items-center gap-2"><span className="text-emerald-400 text-base">✓</span> দলমত নির্বিশেষে সেবা</div>
            </div>
          </div>

          <div className="relative rise d3">
            <div className="relative mx-auto w-[280px] md:w-[360px]">
              <div className="absolute -inset-4 bg-gradient-to-tr from-emerald-500/30 to-amber-400/20 rounded-[36px] blur-2xl" />
              <div className="relative bg-white/5 border border-white/10 backdrop-blur rounded-[28px] p-3 shadow-2xl">
                <div className="aspect-[4/5] rounded-[20px] overflow-hidden">
                  <img
                    src={c.hero_image}
                    alt="প্রার্থী"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 bg-amber-500 text-slate-900 px-5 py-2 rounded-xl font-extrabold text-sm shadow-2xl whitespace-nowrap">
                  মেম্বার প্রার্থী • বনভেটি
                </div>
              </div>
              <div className="absolute -top-3 -right-3 bg-white rounded-xl px-3 py-2 shadow-xl flex items-center gap-2 text-xs font-bold text-slate-800">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" /> লাইভ
              </div>
            </div>
          </div>
        </div>

        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden md:flex flex-col items-center gap-1 text-slate-500 text-[10px]">
          <span>নিচে স্ক্রল করুন</span>
          <div className="w-5 h-8 border border-slate-600 rounded-full flex justify-center pt-1.5">
            <div className="w-1 h-2 bg-emerald-400 rounded-full animate-bounce" />
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="relative -mt-8 z-10 max-w-6xl mx-auto px-5">
        <div className="bg-white text-slate-900 rounded-2xl shadow-2xl shadow-slate-900/30 border border-slate-100 grid grid-cols-2 md:grid-cols-4 divide-x divide-slate-100">
          <div className="p-6 text-center">
            <p className="text-3xl font-extrabold text-emerald-600"><Counter target={15} /></p>
            <p className="text-xs text-slate-500 mt-1 font-medium">বছরের অভিজ্ঞতা</p>
          </div>
          <div className="p-6 text-center">
            <p className="text-3xl font-extrabold text-emerald-600"><Counter target={6} /></p>
            <p className="text-xs text-slate-500 mt-1 font-medium">মূল পরিকল্পনা</p>
          </div>
          <div className="p-6 text-center">
            <p className="text-3xl font-extrabold text-emerald-600"><Counter target={9} /></p>
            <p className="text-xs text-slate-500 mt-1 font-medium">ওয়ার্ড কভারেজ</p>
          </div>
          <div className="p-6 text-center">
            <p className="text-3xl font-extrabold text-emerald-600"><Counter target={100} /></p>
            <p className="text-xs text-slate-500 mt-1 font-medium">শতভাগ প্রতিশ্রুতি</p>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="max-w-7xl mx-auto px-5 py-24">
        <div className="grid lg:grid-cols-2 gap-14 items-center">
          <div className="reveal">
            <span className="text-emerald-400 font-bold text-sm tracking-wide uppercase">পরিচয়</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-3 leading-tight text-white">
              কে এই <span className="grad-text">মোঃ আব্দুল করিম</span>?
            </h2>
            <p className="text-slate-300 mt-5 leading-relaxed">
              বনভেটি ইউনিয়নের মাটি ও মানুষের সন্তান। দীর্ঘ ১৫ বছর ধরে এলাকার শিক্ষা, স্বাস্থ্য ও অবকাঠামো উন্নয়নে নিবেদিতভাবে কাজ করছি। বিশ্বাস করি — সেবা মানে শুধু প্রতিশ্রুতি নয়, বাস্তবে কাজ দেখানো।
            </p>
            <div className="grid sm:grid-cols-2 gap-3 mt-8">
              <div className="bg-white/5 border border-white/10 rounded-xl p-4 lift">
                <p className="text-xs text-slate-400">শিক্ষা</p>
                <p className="font-bold mt-1 text-white">স্নাতক (সম্মান)</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-4 lift">
                <p className="text-xs text-slate-400">পেশা</p>
                <p className="font-bold mt-1 text-white">কৃষি ও সমাজসেবা</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-4 lift">
                <p className="text-xs text-slate-400">অভিজ্ঞতা</p>
                <p className="font-bold mt-1 text-white">১৫ বছর সমাজসেবা</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-4 lift">
                <p className="text-xs text-slate-400">নিবেদন</p>
                <p className="font-bold mt-1 text-white">সবার সাথে, সবসময়</p>
              </div>
            </div>
          </div>
          <div className="reveal relative">
            <div className="absolute -inset-4 bg-gradient-to-tr from-emerald-500/10 to-amber-400/10 rounded-3xl blur-2xl" />
            <div className="relative bg-white/5 border border-white/10 rounded-3xl p-3 shadow-xl">
              <div className="aspect-square rounded-2xl overflow-hidden">
                <img
                  src={c.about_image}
                  alt="আব্দুল করিম"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PLAN — CARTOON ANIMATED SVGs */}
      <section id="plan" className="bg-slate-50 text-slate-900 py-24">
        <div className="max-w-7xl mx-auto px-5">
          <div className="text-center max-w-2xl mx-auto reveal">
            <span className="text-emerald-600 font-bold text-sm tracking-wide uppercase">আমার পরিকল্পনা</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-3">৬টি মূল <span className="grad-text">অগ্রাধিকার</span></h2>
            <p className="text-slate-600 mt-4">প্রতিটি পাড়ার মানুষের দৈনন্দিন সমস্যার বাস্তব সমাধান — কার্টুনে দেখুন, বাস্তবে পাবেন।</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mt-12">
            {/* 1 Road */}
            <div className="reveal bg-white border border-slate-100 rounded-2xl p-7 lift relative overflow-hidden">
              <div className="relative h-36 flex items-center justify-center">
                <svg viewBox="0 0 200 120" className="w-full h-full">
                  <rect x="0" y="0" width="200" height="70" fill="#ECFDF5" />
                  <ellipse cx="40" cy="20" rx="14" ry="7" fill="#fff" opacity=".9" />
                  <ellipse cx="50" cy="22" rx="10" ry="5" fill="#fff" opacity=".9" />
                  <ellipse cx="150" cy="15" rx="12" ry="6" fill="#fff" opacity=".9" />
                  <rect x="0" y="65" width="200" height="55" fill="#374151" />
                  <rect x="0" y="65" width="200" height="4" fill="#6B7280" />
                  <line x1="10" y1="92" x2="40" y2="92" stroke="#F59E0B" strokeWidth="4" strokeDasharray="12 12" className="anim-dash" />
                  <line x1="60" y1="92" x2="90" y2="92" stroke="#F59E0B" strokeWidth="4" strokeDasharray="12 12" className="anim-dash" />
                  <line x1="110" y1="92" x2="140" y2="92" stroke="#F59E0B" strokeWidth="4" strokeDasharray="12 12" className="anim-dash" />
                  <line x1="160" y1="92" x2="190" y2="92" stroke="#F59E0B" strokeWidth="4" strokeDasharray="12 12" className="anim-dash" />
                  <g className="anim-car" transform="translate(30,50)">
                    <rect x="0" y="10" width="40" height="14" rx="4" fill="#059669" />
                    <rect x="6" y="2" width="20" height="10" rx="3" fill="#10B981" />
                    <circle cx="10" cy="26" r="4" fill="#0F172A" />
                    <circle cx="30" cy="26" r="4" fill="#0F172A" />
                  </g>
                </svg>
              </div>
              <h3 className="font-bold text-lg mt-3">রাস্তা ও ড্রেনেজ</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">প্রতিটি পাড়ায় ভালো রাস্তা ও বর্ষায় জলাবদ্ধতা মুক্ত ড্রেনেজ ব্যবস্থা।</p>
            </div>

            {/* 2 Healthcare */}
            <div className="reveal bg-white border border-slate-100 rounded-2xl p-7 lift relative overflow-hidden">
              <div className="relative h-36 flex items-center justify-center">
                <svg viewBox="0 0 200 120" className="w-full h-full">
                  <rect x="0" y="0" width="200" height="120" fill="#FEF2F2" />
                  <rect x="60" y="45" width="80" height="65" fill="#fff" rx="4" />
                  <rect x="60" y="45" width="80" height="6" fill="#059669" />
                  <rect x="70" y="60" width="10" height="10" fill="#FEE2E2" />
                  <rect x="86" y="60" width="10" height="10" fill="#FEE2E2" />
                  <rect x="118" y="60" width="10" height="10" fill="#FEE2E2" />
                  <rect x="134" y="60" width="10" height="10" fill="#FEE2E2" />
                  <rect x="92" y="80" width="16" height="30" fill="#FEE2E2" />
                  <g className="anim-cross" transform="translate(100,35)">
                    <rect x="-8" y="-3" width="16" height="6" fill="#DC2626" rx="1" />
                    <rect x="-3" y="-8" width="6" height="16" fill="#DC2626" rx="1" />
                  </g>
                </svg>
              </div>
              <h3 className="font-bold text-lg mt-3">স্বাস্থ্যসেবা</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">কমিউনিটি ক্লিনিক চালু ও নিয়মিত ডাক্তারের উপস্থিতি নিশ্চিত করা।</p>
            </div>

            {/* 3 Education */}
            <div className="reveal bg-white border border-slate-100 rounded-2xl p-7 lift relative overflow-hidden">
              <div className="relative h-36 flex items-center justify-center">
                <svg viewBox="0 0 200 120" className="w-full h-full">
                  <rect x="0" y="0" width="200" height="120" fill="#FFFBEB" />
                  <g className="anim-book" transform="translate(100,60)">
                    <path d="M-50,-25 Q-25,-30 0,-20 L0,30 Q-25,20 -50,25 Z" fill="#F59E0B" />
                    <path d="M50,-25 Q25,-30 0,-20 L0,30 Q25,20 50,25 Z" fill="#FBBF24" />
                    <path d="M-50,-25 Q-25,-30 0,-20 L0,30 Q-25,20 -50,25 Z" fill="none" stroke="#92400E" strokeWidth="1.5" />
                    <path d="M50,-25 Q25,-30 0,-20 L0,30 Q25,20 50,25 Z" fill="none" stroke="#92400E" strokeWidth="1.5" />
                    <line x1="0" y1="-20" x2="0" y2="30" stroke="#92400E" strokeWidth="1.5" />
                  </g>
                </svg>
              </div>
              <h3 className="font-bold text-lg mt-3">শিক্ষা</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">প্রাথমিক বিদ্যালয়ে মানসম্মত শিক্ষা ও মেধাবী শিক্ষার্থীদের সহায়তা।</p>
            </div>

            {/* 4 Water */}
            <div className="reveal bg-white border border-slate-100 rounded-2xl p-7 lift relative overflow-hidden">
              <div className="relative h-36 flex items-center justify-center">
                <svg viewBox="0 0 200 120" className="w-full h-full">
                  <rect x="0" y="0" width="200" height="120" fill="#EFF6FF" />
                  <ellipse cx="100" cy="100" rx="30" ry="8" fill="#3B82F6" opacity=".3" className="anim-ripple" />
                  <ellipse cx="100" cy="100" rx="45" ry="12" fill="#3B82F6" opacity=".15" className="anim-ripple" style={{ animationDelay: ".5s" }} />
                  <g className="anim-drop">
                    <path d="M100 25 Q118 65 100 90 Q82 65 100 25 Z" fill="#3B82F6" />
                    <path d="M97 40 Q95 55 99 68" stroke="#DBEAFE" strokeWidth="2" fill="none" strokeLinecap="round" />
                  </g>
                </svg>
              </div>
              <h3 className="font-bold text-lg mt-3">বিশুদ্ধ পানি</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">বিশুদ্ধ পানির নিশ্চয়তা ও নলকূপের রক্ষণাবেক্ষণ।</p>
            </div>

            {/* 5 Women safety */}
            <div className="reveal bg-white border border-slate-100 rounded-2xl p-7 lift relative overflow-hidden">
              <div className="relative h-36 flex items-center justify-center">
                <svg viewBox="0 0 200 120" className="w-full h-full">
                  <rect x="0" y="0" width="200" height="120" fill="#FAF5FF" />
                  <g className="anim-shield">
                    <path d="M100 20 L140 35 L140 70 Q140 90 100 105 Q60 90 60 70 L60 35 Z" fill="#059669" />
                    <path d="M100 20 L140 35 L140 70 Q140 90 100 105 Q60 90 60 70 L60 35 Z" fill="none" stroke="#047857" strokeWidth="2" />
                    <path d="M80 65 L95 80 L125 50" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                </svg>
              </div>
              <h3 className="font-bold text-lg mt-3">নারী নিরাপত্তা</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">নারীদের জন্য নিরাপদ পরিবেশ ও সচেতনতা কার্যক্রম।</p>
            </div>

            {/* 6 Sports */}
            <div className="reveal bg-white border border-slate-100 rounded-2xl p-7 lift relative overflow-hidden">
              <div className="relative h-36 flex items-center justify-center">
                <svg viewBox="0 0 200 120" className="w-full h-full">
                  <rect x="0" y="0" width="200" height="120" fill="#EEF2FF" />
                  <line x1="20" y1="55" x2="50" y2="55" stroke="#6366F1" strokeWidth="2" opacity=".4" strokeLinecap="round" />
                  <line x1="25" y1="70" x2="45" y2="70" stroke="#6366F1" strokeWidth="2" opacity=".4" strokeLinecap="round" />
                  <g className="anim-ball" transform="translate(120,55)">
                    <circle cx="0" cy="0" r="28" fill="#6366F1" />
                    <path d="M-20,-15 Q0,-8 20,-15 Q15,-30 0,-28 Q-15,-30 -20,-15" fill="#fff" />
                    <path d="M-25,5 Q-15,10 -10,25 Q-25,20 -25,5" fill="#fff" />
                    <path d="M25,5 Q15,10 10,25 Q25,20 25,5" fill="#fff" />
                  </g>
                </svg>
              </div>
              <h3 className="font-bold text-lg mt-3">খেলাধুলা</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">যুবকদের জন্য খেলার মাঠ ও ক্রীড়া সামগ্রীর ব্যবস্থা।</p>
            </div>
          </div>
        </div>
      </section>

      {/* GALLERY */}
      <section id="gallery" className="max-w-7xl mx-auto px-5 py-24">
        <div className="flex items-end justify-between reveal">
          <div>
            <span className="text-emerald-400 font-bold text-sm tracking-wide uppercase">গ্যালারি</span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-3 text-white">কাজের <span className="grad-text">ছবি</span></h2>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-10">
          {[c.gallery_1, c.gallery_2, c.gallery_3, c.gallery_4].map((url, i) => (
            <div key={i} className="reveal aspect-square rounded-2xl overflow-hidden hover:scale-[1.03] transition-transform cursor-pointer shadow-lg">
              <img src={url} alt={`gallery ${i + 1}`} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      </section>

      {/* OPINION */}
      <section id="opinion" className="bg-[#070B14] py-24 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-emerald-500/10 rounded-full blur-[120px]" />
        <div className="relative max-w-3xl mx-auto px-5 text-center reveal">
          <span className="text-emerald-400 font-bold text-sm tracking-wide uppercase">আপনার মতামত</span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white mt-3">
            এলাকার <span className="grad-text">সমস্যা</span> আমাদের জানান
          </h2>
          <p className="text-slate-400 mt-4">আপনার পরামর্শ ও অভিযোগ সরাসরি পৌঁছাবে প্রার্থীর কাছে — সম্পূর্ণ গোপনীয়।</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              alert("ধন্যবাদ! আপনার মতামত গ্রহণ করা হয়েছে।");
            }}
            className="mt-10 bg-white/5 border border-white/10 backdrop-blur rounded-2xl p-6 text-left space-y-4"
          >
            <div className="grid sm:grid-cols-2 gap-4">
              <input required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all" placeholder="আপনার নাম" />
              <input className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all" placeholder="মোবাইল (ঐচ্ছিক)" />
            </div>
            <textarea required rows={3} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all" placeholder="আপনার মতামত..." />
            <button type="submit" className="w-full bg-emerald-600 text-white py-3.5 rounded-xl font-bold hover:bg-emerald-500 transition-all shadow-lg shadow-emerald-600/30">
              পাঠান
            </button>
          </form>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#070B14] text-slate-400 py-14 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-5 grid md:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-emerald-600 rounded-xl flex items-center justify-center text-white font-bold">ক</div>
              <div>
                <p className="font-bold text-white text-sm">মোঃ আব্দুল করিম</p>
                <p className="text-[10px]">বনভেটি ইউনিয়ন • ২০২৫</p>
              </div>
            </div>
            <p className="text-xs mt-4 leading-relaxed">বনভেটির মানুষের পাশে, সদা সর্বদা। স্বচ্ছতা ও উন্নয়নের প্রতিশ্রুতি।</p>
          </div>
          <div>
            <p className="text-white font-bold text-sm mb-4">দ্রুত লিংক</p>
            <ul className="space-y-2 text-xs">
              <li><a href="#about" className="hover:text-emerald-400 transition-colors">পরিচয়</a></li>
              <li><a href="#plan" className="hover:text-emerald-400 transition-colors">পরিকল্পনা</a></li>
              <li><a href="#gallery" className="hover:text-emerald-400 transition-colors">গ্যালারি</a></li>
            </ul>
          </div>
          <div>
            <p className="text-white font-bold text-sm mb-4">যোগাযোগ</p>
            <ul className="space-y-2 text-xs">
              <li>📞 ০১৭XX-XXXXXX</li>
              <li>✉️ info@bonbheti2025.com</li>
              <li>📍 বনভেটি, শাজাহানপুর, বগুড়া</li>
            </ul>
          </div>
          <div>
            <p className="text-white font-bold text-sm mb-4">সোশ্যাল</p>
            <div className="flex gap-2">
              <a href="#" className="w-9 h-9 bg-white/5 rounded-lg flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all">f</a>
              <a href="#" className="w-9 h-9 bg-white/5 rounded-lg flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all">in</a>
            </div>
          </div>
        </div>
        <div className="border-t border-white/5 mt-10 pt-6 text-center text-[11px]">
          © ২০২৫ মোঃ আব্দুল করিম — সর্বস্বত্ব সংরক্ষিত
        </div>
      </footer>
    </main>
  );
}
