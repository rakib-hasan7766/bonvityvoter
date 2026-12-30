"use client";

import { useState } from "react";
import { SafeImage } from "@/components/ui/SafeImage";

const DEFAULT_POSTER_IMAGE =
  "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=800&q=80";

interface ShowcaseSlide {
  id: string;
  tag: string;
  title: string;
  summary: string;
  points: string[];
  metricLabel: string;
  metricValue: string;
}

const SLIDES: ShowcaseSlide[] = [
  {
    id: "vision",
    tag: "ভিশন ২০২৭",
    title: "৩ নং ওয়ার্ড বনভেটি ও ৫ নং খরনা ইউনিয়নের আধুনিক উন্নয়ন পরিকল্পনা",
    summary:
      "রাস্তাঘাট, ড্রেনেজ, বিশুদ্ধ পানি ও ডিজিটাল নাগরিক সেবা — ৩ নং ওয়ার্ড বনভেটির প্রতিটি পাড়ায় সমান উন্নয়ন।",
    points: [
      "প্রতিটি পাড়ায় পাকা ও আলোকিত সড়ক নেটওয়ার্ক",
      "দ্রুত জন্ম নিবন্ধন, সনদ ও ডিজিটাল তথ্য সেবা",
      "যুবসমাজের জন্য ক্রীড়া ও কারিগরি প্রশিক্ষণ কেন্দ্র",
    ],
    metricLabel: "প্রধান খাত",
    metricValue: "৬+ উন্নয়ন প্রকল্প",
  },
  {
    id: "voter",
    tag: "ডিজিটাল সেবা",
    title: "লগইন ছাড়াই ভোটকেন্দ্র, ক্রমিক ও অভিযোগ ট্র্যাকিং",
    summary:
      "যেকোনো নাগরিক ঘরে বসেই নিজের ভোটকেন্দ্র, ক্রমিক নম্বর এবং অভিযোগের অবস্থা দেখতে পারবেন।",
    points: [
      "নাম, পিতা/মাতার নাম ও জন্মসালে তাৎক্ষণিক ক্রমিক খোঁজা",
      "নাম+২ ডিজিট কোডে অভিযোগের রিয়েল-টাইম অবস্থা",
      "ফোনে জরুরি নোটিশ ও সরাসরি পুশ আপডেট",
    ],
    metricLabel: "নাগরিক সুবিধা",
    metricValue: "২৪/৭ অনলাইন পোর্টাল",
  },
  {
    id: "field",
    tag: "জনসেবা",
    title: "স্বেচ্ছাসেবক টিমের মাধ্যমে ঘরে ঘরে ভোটার সহায়তা",
    summary:
      "৩ নং ওয়ার্ড বনভেটির প্রতিটি পাড়ায় প্রশিক্ষিত স্বেচ্ছাসেবক টিম ভোটার স্লিপ ও কেন্দ্রের তথ্য পৌঁছে দিচ্ছেন।",
    points: [
      "৩ নং ওয়ার্ড বনভেটির পাড়াভিত্তিক স্বেচ্ছাসেবক সমন্বয়",
      "প্রবীণ ও অসুস্থ ভোটারদের কেন্দ্রে যাতায়াত সহায়তা",
      "স্বচ্ছ ও জবাবদিহিতামূলক দৈনিক কাজের রিপোর্ট",
    ],
    metricLabel: "মাঠ পর্যায়",
    metricValue: "৩ নং ওয়ার্ড বনভেটিতে টিম সক্রিয়",
  },
];

export function VideoShowcase({ posterImage }: { posterImage: string }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const active = SLIDES[activeIdx];

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 reveal">
      <div className="bg-blue-50/40 border border-blue-100 rounded-[28px] p-5 sm:p-8 lg:p-10 shadow-sm">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
              ইন্টারঅ্যাক্টিভ ক্যাম্পেইন ও ভিডিও প্রিভিউ
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight tracking-tight">
              আমাদের কাজের <span className="grad-text">ভিশন ও ডিজিটাল সেবা</span> এক নজরে
            </h2>

            <div className="flex flex-wrap gap-2">
              {SLIDES.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all duration-200 cursor-pointer ${
                    activeIdx === i
                      ? "bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-600/20"
                      : "bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-700"
                  }`}
                >
                  {s.tag}
                </button>
              ))}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs transition-all duration-300">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
                  {active.metricLabel}
                </span>
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
                  {active.metricValue}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                {active.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {active.summary}
              </p>
              <ul className="space-y-1.5 pt-1">
                {active.points.map((pt) => (
                  <li
                    key={pt}
                    className="flex items-start gap-2 text-xs text-slate-700 font-medium"
                  >
                    <span className="mt-0.5 w-4 h-4 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px] font-bold shrink-0">
                      ✓
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-white border border-slate-200 rounded-3xl shadow-xl overflow-hidden transition-transform duration-300 hover:-translate-y-1">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
                </div>
                <span className="text-[11px] font-semibold text-slate-500">
                  bonvityvoter.vercel.app
                </span>
                <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                  LIVE
                </span>
              </div>

              <div className="relative aspect-video bg-slate-900 overflow-hidden group">
                <SafeImage
                  src={posterImage}
                  fallbackSrc={DEFAULT_POSTER_IMAGE}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover object-top scale-110 blur-xl opacity-50"
                />
                <SafeImage
                  src={posterImage}
                  fallbackSrc={DEFAULT_POSTER_IMAGE}
                  alt="ক্যাম্পেইন প্রিভিউ"
                  loading="lazy"
                  decoding="async"
                  className="relative w-full h-full object-contain transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent" />
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 cursor-pointer"
                >
                  <span className="float-badge w-16 h-16 rounded-full bg-white/95 text-blue-700 shadow-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                    <svg viewBox="0 0 24 24" className="w-7 h-7 ml-0.5" fill="currentColor">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                  <span className="px-3.5 py-1 rounded-full bg-white/95 text-slate-900 text-xs font-extrabold shadow">
                    ক্যাম্পেইন প্রিভিউ ও ভিশন দেখুন
                  </span>
                </button>
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-xs">
                  <span className="font-bold drop-shadow">{active.title}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {previewOpen && (
        <div
          className="fixed inset-0 z-[120] bg-blue-600/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-blue-700 uppercase">
                  {active.tag}
                </p>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  {active.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 sm:p-6 space-y-4 bg-slate-50">
              <div className="aspect-video rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 relative">
                <SafeImage
                  src={posterImage}
                  fallbackSrc={DEFAULT_POSTER_IMAGE}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-top scale-110 blur-xl opacity-50"
                />
                <SafeImage
                  src={posterImage}
                  fallbackSrc={DEFAULT_POSTER_IMAGE}
                  alt={active.title}
                  className="relative w-full h-full object-contain"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/25 to-transparent flex flex-col justify-end p-5 text-white">
                  <span className="inline-block w-fit text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-sky-400 text-slate-950 mb-2">
                    {active.metricValue}
                  </span>
                  <p className="text-base sm:text-lg font-black">{active.title}</p>
                  <p className="text-xs text-slate-100 mt-1">{active.summary}</p>
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-2.5">
                {SLIDES.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveIdx(i)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      activeIdx === i
                        ? "bg-blue-50 border-blue-400 text-blue-950"
                        : "bg-white border-slate-200 text-slate-700 hover:border-blue-200"
                    }`}
                  >
                    <p className="text-[10px] font-bold text-blue-700">{s.tag}</p>
                    <p className="text-xs font-bold mt-0.5 line-clamp-2">{s.title}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
