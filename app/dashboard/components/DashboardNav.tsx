"use client";

import { useState } from "react";
import { DashboardTabKey } from "@/lib/roles";
import { toBn } from "@/lib/voter-utils";

export interface NavTabItem {
  k: DashboardTabKey;
  label: string;
  badge: number;
  show: boolean;
}

function TabIcon({ tab, className = "w-4 h-4" }: { tab: DashboardTabKey; className?: string }) {
  switch (tab) {
    case "search":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
      );
    case "volunteer_hub":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 11l3 3L22 4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "my_info":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20a7 7 0 0 1 14 0" strokeLinecap="round" />
        </svg>
      );
    case "my_opinions":
    case "opinions":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" strokeLinejoin="round" />
        </svg>
      );
    case "inbox":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      );
    case "stats":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 20V10m6 10V4m6 16v-7m6 7v-4" strokeLinecap="round" />
        </svg>
      );
    case "requests":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="4" y="4" width="16" height="16" rx="3" />
        </svg>
      );
    case "volunteers":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="9" cy="7" r="3" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M3 20a6 6 0 0 1 12 0M14 20a5 5 0 0 1 7-4" strokeLinecap="round" />
        </svg>
      );
    case "notice":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" strokeLinejoin="round" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" strokeLinecap="round" />
        </svg>
      );
    case "public_info":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M8 9h8M8 13h8M8 17h5" strokeLinecap="round" />
        </svg>
      );
    case "upload":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 16V4m0 0-4 4m4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" />
        </svg>
      );
    case "print":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 9V4h12v5M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect x="6" y="14" width="12" height="6" />
        </svg>
      );
    case "settings":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.74 0-1.25.4-1.51 1z" />
        </svg>
      );
    case "users":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "recycle":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "activity_log":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 8v4l3 3" strokeLinecap="round" />
          <circle cx="12" cy="12" r="9" />
        </svg>
      );
    case "ai_settings":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "profile":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
        </svg>
      );
  }
}

export function DashboardSidebar({
  visibleTabs,
  activeTab,
  onSelectTab,
  activeAreaName,
}: {
  visibleTabs: NavTabItem[];
  activeTab: DashboardTabKey;
  onSelectTab: (tab: DashboardTabKey) => void;
  activeAreaName: string;
}) {
  const coreKeys: DashboardTabKey[] = ["volunteer_hub", "search", "inbox", "my_info", "my_opinions", "stats", "profile"];
  const serviceKeys: DashboardTabKey[] = ["opinions", "requests", "volunteers", "notice", "public_info"];
  const systemKeys: DashboardTabKey[] = ["ai_settings", "upload", "print", "users", "recycle", "activity_log"];

  const groups: { title: string; items: NavTabItem[] }[] = [
    { title: "মূল কার্যক্রম", items: visibleTabs.filter((t) => coreKeys.includes(t.k)) },
    { title: "টিম ও নাগরিক সেবা", items: visibleTabs.filter((t) => serviceKeys.includes(t.k)) },
    { title: "সিস্টেম ও ডেটা", items: visibleTabs.filter((t) => systemKeys.includes(t.k)) },
  ].filter((g) => g.items.length > 0);

  return (
    <aside className="hidden lg:flex flex-col w-64 xl:w-72 shrink-0 sticky top-[7.75rem] max-h-[calc(100vh-8.75rem)] bg-white border border-blue-100 rounded-2xl shadow-sm overflow-hidden">
      <div className="px-4 py-3.5 border-b border-blue-100 bg-blue-50/50">
        <p className="text-xs font-bold text-blue-700 uppercase tracking-wider">
          মেনু ও নেভিগেশন
        </p>
        <p className="text-sm font-semibold text-slate-700 mt-0.5 truncate">
          এলাকা: {activeAreaName}
        </p>
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-3.5">
        {groups.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-2.5 pt-1 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
              {group.title}
            </p>
            {group.items.map((t) => {
              const isActive = activeTab === t.k;
              return (
                <button
                  key={t.k}
                  type="button"
                  onClick={() => onSelectTab(t.k)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    isActive
                      ? "bg-blue-50 text-blue-800 border border-blue-200 shadow-xs"
                      : "text-slate-600 hover:bg-blue-50/50 hover:text-slate-900 border border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <TabIcon
                      tab={t.k}
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? "text-blue-700" : "text-slate-400"
                      }`}
                    />
                    <span className="truncate">{t.label}</span>
                  </span>
                  {t.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none shrink-0">
                      {t.k === "settings" ? "ON" : toBn(t.badge)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}

export function MobileBottomNav({
  visibleTabs,
  activeTab,
  onSelectTab,
}: {
  visibleTabs: NavTabItem[];
  activeTab: DashboardTabKey;
  onSelectTab: (tab: DashboardTabKey) => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const primaryTabs = visibleTabs.slice(0, 4);
  const moreTabs = visibleTabs.slice(4);
  const moreBadgeTotal = moreTabs.reduce((s, t) => s + (t.badge > 0 ? 1 : 0), 0);
  const isMoreActive = moreTabs.some((t) => t.k === activeTab);

  return (
    <>
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-blue-950/30 backdrop-blur-xs flex items-end"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl p-4 pb-8 max-h-[78vh] overflow-y-auto shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto" />
            <div className="flex items-center justify-between px-1">
              <p className="text-sm font-bold text-slate-800">সব মেনু</p>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="text-xs font-semibold text-slate-500 px-2.5 py-1 rounded-lg bg-slate-100"
              >
                বন্ধ করুন
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {visibleTabs.map((t) => {
                const isActive = activeTab === t.k;
                return (
                  <button
                    key={t.k}
                    type="button"
                    onClick={() => {
                      onSelectTab(t.k);
                      setDrawerOpen(false);
                    }}
                    className={`flex items-center justify-between gap-2 px-3 py-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      isActive
                        ? "bg-blue-50 text-blue-800 border-blue-300"
                        : "bg-slate-50 text-slate-700 border-blue-100 hover:bg-slate-100"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <TabIcon
                        tab={t.k}
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? "text-blue-700" : "text-slate-500"
                        }`}
                      />
                      <span className="truncate">{t.label}</span>
                    </span>
                    {t.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none shrink-0">
                        {t.k === "settings" ? "ON" : toBn(t.badge)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="মোবাইল নেভিগেশন"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-blue-100 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div
          className={`grid ${
            moreTabs.length > 0
              ? "grid-cols-5"
              : primaryTabs.length === 3
              ? "grid-cols-3"
              : primaryTabs.length === 2
              ? "grid-cols-2"
              : "grid-cols-4"
          } h-16`}
        >
          {primaryTabs.map((t) => {
            const isActive = activeTab === t.k;
            return (
              <button
                key={t.k}
                type="button"
                onClick={() => onSelectTab(t.k)}
                className={`relative flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-bold transition cursor-pointer ${
                  isActive ? "text-blue-700" : "text-slate-500"
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-4 h-0.5 bg-blue-600 rounded-b-full" />
                )}
                <div className="relative">
                  <TabIcon tab={t.k} className="w-5 h-5" />
                  {t.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center leading-none">
                      {t.k === "settings" ? "!" : toBn(t.badge)}
                    </span>
                  )}
                </div>
                <span className="truncate max-w-full">{t.label}</span>
              </button>
            );
          })}

          {moreTabs.length > 0 && (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className={`relative flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-bold transition cursor-pointer ${
                isMoreActive ? "text-blue-700" : "text-slate-500"
              }`}
            >
              {isMoreActive && (
                <span className="absolute top-0 inset-x-4 h-0.5 bg-blue-600 rounded-b-full" />
              )}
              <div className="relative">
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="4" y="4" width="6" height="6" rx="1.5" />
                  <rect x="14" y="4" width="6" height="6" rx="1.5" />
                  <rect x="4" y="14" width="6" height="6" rx="1.5" />
                  <rect x="14" y="14" width="6" height="6" rx="1.5" />
                </svg>
                {moreBadgeTotal > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center leading-none">
                    {toBn(moreBadgeTotal)}
                  </span>
                )}
              </div>
              <span>আরও</span>
            </button>
          )}
        </div>
      </nav>
    </>
  );
}
