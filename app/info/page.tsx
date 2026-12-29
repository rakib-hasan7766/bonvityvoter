"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  DEFAULT_PUBLIC_INFO,
  NATIONAL_EMERGENCY_NUMBERS,
  PublicInfoData,
  fetchPublicInfo,
} from "@/lib/public-info";

export default function PublicInfoPage() {
  const [info, setInfo] = useState<PublicInfoData>(DEFAULT_PUBLIC_INFO);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetchPublicInfo()
      .then((data) => {
        if (active) setInfo(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const publishedNews = info.news.filter((n) => n.published);

  async function handleSharePage() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if ((navigator as any).share) {
      try {
        await (navigator as any).share({
          title:
            "৩ নং ওয়ার্ড বনভেটি, ৫ নং খরনা ইউনিয়ন • ভোটকেন্দ্র, জরুরি নম্বর ও সরকারি সেবা",
          url,
        });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  }

  return (
    <div className="min-h-screen bg-[#f8fbff] arch-grid text-slate-900 pb-20">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-blue-100 shadow-xs">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/"
              className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold shrink-0 transition"
            >
              ← হোম
            </Link>
            <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
              ৩ নং ওয়ার্ড বনভেটি, ৫ নং খরনা ইউনিয়ন • তথ্য ও সেবা গাইড
            </p>
          </div>
          <button
            type="button"
            onClick={handleSharePage}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer shrink-0 shadow-xs transition"
          >
            {copied ? "লিংক কপি হয়েছে ✓" : "শেয়ার করুন"}
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-10">
        {loading && (
          <div className="text-xs text-slate-500 text-center py-4">
            তথ্য লোড হচ্ছে...
          </div>
        )}

        {/* নির্বাচনের খবর */}
        <section id="news" className="space-y-4">
          <div>
            <span className="text-blue-700 font-bold text-xs tracking-widest uppercase">
              নির্বাচন আপডেট
            </span>
            <h1 className="text-xl sm:text-2xl font-black mt-1">
              নির্বাচনের খবর ও ঘোষণা
            </h1>
          </div>
          {publishedNews.length === 0 ? (
            <div className="glass-card rounded-2xl p-5 text-xs text-slate-500 border border-slate-200">
              বর্তমানে কোনো নতুন খবর প্রকাশিত হয়নি।
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {publishedNews.map((n) => (
                <article
                  key={n.id}
                  className="glass-card rounded-2xl p-4 border border-blue-400/20 space-y-2"
                >
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                    {n.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 whitespace-pre-line leading-relaxed">
                    {n.body}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {new Date(n.created_at).toLocaleDateString("bn-BD", {
                      dateStyle: "medium",
                    })}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* ভোটকেন্দ্রের তালিকা */}
        <section id="centers" className="space-y-4">
          <div>
            <span className="text-blue-700 font-bold text-xs tracking-widest uppercase">
              ভোটকেন্দ্র
            </span>
            <h2 className="text-xl sm:text-2xl font-black mt-1">
              ভোটকেন্দ্রের নাম ও ঠিকানা
            </h2>
          </div>
          {info.centers.length === 0 ? (
            <div className="glass-card rounded-2xl p-5 text-xs text-slate-500 border border-slate-200">
              ভোটকেন্দ্রের তালিকা শীঘ্রই যুক্ত হবে।
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {info.centers.map((c) => (
                <div
                  key={c.id}
                  className="glass-card rounded-2xl p-4 border border-slate-200 flex flex-col justify-between gap-3"
                >
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      {c.name}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">{c.address}</p>
                  </div>
                  {c.mapUrl && (
                    <a
                      href={c.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold"
                    >
                      Google Map-এ দেখুন →
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* জরুরি নম্বর */}
        <section id="emergency" className="space-y-4">
          <div>
            <span className="text-sky-600 font-bold text-xs tracking-widest uppercase">
              জরুরি হেল্পলাইন
            </span>
            <h2 className="text-xl sm:text-2xl font-black mt-1">
              জাতীয় ও স্থানীয় জরুরি নম্বর
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {NATIONAL_EMERGENCY_NUMBERS.map((item) => (
              <a
                key={item.number}
                href={`tel:${item.number}`}
                className="glass-card rounded-2xl p-4 border border-sky-400/25 hover:border-sky-400/60 transition space-y-1.5"
              >
                <p className="text-xl sm:text-2xl font-black text-sky-600">
                  {item.display}
                </p>
                <p className="text-xs sm:text-sm font-bold text-slate-900">
                  {item.title}
                </p>
                <p className="text-[11px] text-slate-500">{item.desc}</p>
              </a>
            ))}
          </div>

          {info.localContacts.length > 0 && (
            <div className="space-y-2.5 pt-2">
              <h3 className="text-sm font-extrabold text-blue-700">
                স্থানীয় জরুরি নম্বর (থানা, UNO, ইউনিয়ন ও হাসপাতাল)
              </h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {info.localContacts.map((lc) => (
                  <a
                    key={lc.id}
                    href={`tel:${lc.phone}`}
                    className="glass-card rounded-2xl p-4 border border-slate-200 hover:border-blue-400/40 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                        {lc.category}
                      </span>
                      <p className="text-sm font-bold text-slate-900 mt-1 truncate">
                        {lc.title}
                      </p>
                      {lc.note && (
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {lc.note}
                        </p>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-blue-700 shrink-0">
                      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" />
                      </svg>
                      {lc.phone}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* সরকারি সেবা গাইড */}
        <section id="guides" className="space-y-4">
          <div>
            <span className="text-blue-700 font-bold text-xs tracking-widest uppercase">
              নাগরিক সেবা
            </span>
            <h2 className="text-xl sm:text-2xl font-black mt-1">
              সরকারি সেবা গাইড
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {info.serviceGuides.map((g) => (
              <div
                key={g.id}
                className="glass-card rounded-2xl p-4 border border-slate-200 space-y-2.5"
              >
                <h3 className="text-sm sm:text-base font-extrabold text-blue-700">
                  {g.title}
                </h3>
                <p className="text-[11px] text-slate-600">
                  <strong className="text-slate-900">কোথায় যাবেন:</strong>{" "}
                  {g.office}
                </p>
                <p className="text-[11px] text-slate-600">
                  <strong className="text-slate-900">প্রয়োজনীয় কাগজপত্র:</strong>{" "}
                  {g.documents}
                </p>
                <div className="bg-blue-50/80 border border-blue-100 rounded-xl p-3 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                  {g.steps}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ভোট দেওয়ার নিয়ম ও সচেতনতা গাইড */}
        <section id="voting-guide" className="space-y-4">
          <div>
            <span className="text-blue-700 font-bold text-xs tracking-widest uppercase">
              ভোট সচেতনতা
            </span>
            <h2 className="text-xl sm:text-2xl font-black mt-1 text-slate-900">
              ভোট দেওয়ার নিয়ম ও প্রস্তুতি
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="glass-card rounded-2xl p-5 border border-blue-100 space-y-2.5">
              <h3 className="text-sm font-extrabold text-blue-700">
                ভোট দেওয়ার ৪টি সহজ ধাপ
              </h3>
              <ol className="text-xs sm:text-[13px] text-slate-700 space-y-2 list-decimal list-inside leading-relaxed">
                <li>হোম পেজ থেকে আপনার ভোটকেন্দ্র ও ক্রমিক নম্বর জেনে নিন।</li>
                <li>নির্ধারিত বুথে গিয়ে পোলিং অফিসারের কাছ থেকে ব্যালট পেপার সংগ্রহ করুন।</li>
                <li>গোপন কক্ষে গিয়ে পছন্দের প্রতীকে স্পষ্টভাবে রাবার স্ট্যাম্প দিয়ে সিল দিন।</li>
                <li>কালি শুকিয়ে গেলে ব্যালট পেপার ভাঁজ করে স্বচ্ছ ব্যালট বাক্সে ফেলুন।</li>
              </ol>
            </div>
            <div className="glass-card rounded-2xl p-5 border border-sky-200 space-y-2.5">
              <h3 className="text-sm font-extrabold text-sky-700">
                জরুরি পরামর্শ ও সতর্কতা
              </h3>
              <ul className="text-xs sm:text-[13px] text-slate-700 space-y-2 list-disc list-inside leading-relaxed">
                <li>ভোটগ্রহণের সময়: সকাল ৮:০০টা থেকে বিকাল ৪:০০টা পর্যন্ত।</li>
                <li>সাথে মূল জাতীয় পরিচয়পত্র (NID) বা ভোটার স্লিপ নিয়ে যান।</li>
                <li>ভোটকেন্দ্রের ভেতরে মোবাইল ফোন, ক্যামেরা বা দাহ্য পদার্থ নেবেন না।</li>
                <li>সিল দেওয়ার পর এমনভাবে ভাঁজ করুন যেন অন্য প্রতীকে কালি না লাগে।</li>
              </ul>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
