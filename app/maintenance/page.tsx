"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  DEFAULT_SITE_SETTINGS,
  fetchSiteSettings,
  SiteSettingsData,
} from "@/lib/site-settings";

export default function MaintenancePage() {
  const [settings, setSettings] = useState<SiteSettingsData>(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    let active = true;
    (async () => {
      const s = await fetchSiteSettings();
      if (active) setSettings(s);
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#050A14] text-white flex items-center justify-center p-4 relative overflow-hidden">
      <div
        className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at center, rgba(16,185,129,0.28) 0%, transparent 70%)",
        }}
      />
      <div
        className="absolute -bottom-24 -left-24 w-[380px] h-[380px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at center, rgba(245,158,11,0.2) 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10 w-full max-w-lg rounded-3xl glass-card border border-emerald-400/25 p-7 sm:p-9 text-center space-y-5 shadow-2xl">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-300/35 flex items-center justify-center text-2xl">
          🛠️
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
            বনভেটি • খরনা ইউনিয়ন পোর্টাল
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight">
            {settings.maintenanceTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {settings.maintenanceMessage}
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer transition"
          >
            আবার চেক করুন
          </button>
          <Link
            href="/dashboard"
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs transition"
          >
            অ্যাডমিন / ম্যানেজার লগইন
          </Link>
        </div>

        <p className="text-[11px] text-slate-400 pt-2 border-t border-white/10">
          Developer: <span className="grad-text font-bold">Rakib Hasan</span>
        </p>
      </div>
    </main>
  );
}
