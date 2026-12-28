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
    <main className="min-h-screen bg-slate-50 dot-grid text-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full hero-glow-1 pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-[380px] h-[380px] rounded-full hero-glow-2 pointer-events-none" />

      <div className="relative z-10 w-full max-w-lg rounded-3xl bento-card p-7 sm:p-9 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-2xl">
          🛠️
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">
            বনভেটি • খরনা ইউনিয়ন পোর্টাল
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
            {settings.maintenanceTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {settings.maintenanceMessage}
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs cursor-pointer transition"
          >
            আবার চেক করুন
          </button>
          <Link
            href="/dashboard"
            className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-semibold text-xs transition"
          >
            অ্যাডমিন / ম্যানেজার লগইন
          </Link>
        </div>

        <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-200">
          Developer: <span className="grad-text font-bold">Rakib Hasan</span>
        </p>
      </div>
    </main>
  );
}
