"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { AreaRow } from "@/lib/dashboard-types";
import { SiteSettingsData } from "@/lib/site-settings";

export function SettingsTab({
  siteSettings,
  setSiteSettings,
  savingSettings,
  onSaveSettings,
  canExportBackup,
  areas,
  exportingBackup,
  onExportBackup,
  canWipeAll,
  wipeConfirmText,
  setWipeConfirmText,
  wipingData,
  onWipeAllData,
  canClearCardMarks,
  clearMarksConfirmText = "",
  setClearMarksConfirmText,
  clearingCardMarks = false,
  onClearCardMarks,
  onOpenAiSettings,
}: {
  siteSettings: SiteSettingsData;
  setSiteSettings: React.Dispatch<React.SetStateAction<SiteSettingsData>>;
  savingSettings: boolean;
  onSaveSettings: (e: React.FormEvent) => void;
  canExportBackup: boolean;
  areas: AreaRow[];
  exportingBackup: boolean;
  onExportBackup: (areaId: string) => void;
  canWipeAll: boolean;
  wipeConfirmText: string;
  setWipeConfirmText: (v: string) => void;
  wipingData: boolean;
  onWipeAllData: () => void;
  canClearCardMarks?: boolean;
  clearMarksConfirmText?: string;
  setClearMarksConfirmText?: (v: string) => void;
  clearingCardMarks?: boolean;
  onClearCardMarks?: () => void;
  onOpenAiSettings?: () => void;
}) {
  const [backupAreaId, setBackupAreaId] = useState("all");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-base font-bold text-slate-900">
          সাইট সেটিংস ও মেইনটেন্যান্স
        </h1>
        {onOpenAiSettings && (
          <button
            type="button"
            onClick={onOpenAiSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer shadow-xs transition"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>ফ্রি AI ও API সেটআপ প্যানেল →</span>
          </button>
        )}
      </div>
      <form
        onSubmit={onSaveSettings}
        className="bg-white border border-blue-100 rounded-2xl p-4 shadow-sm space-y-3"
      >
        <label className="flex items-center justify-between bg-amber-50 border border-sky-100 rounded-xl px-3.5 py-3 cursor-pointer">
          <div>
            <p className="text-xs font-extrabold text-amber-950">
              মেইনটেন্যান্স মোড (ON / OFF)
            </p>
            <p className="text-[10px] text-amber-800">
              চালু করলে `/maintenance` পেজ সক্রিয় হবে
            </p>
          </div>
          <input
            type="checkbox"
            checked={siteSettings.maintenanceMode}
            onChange={(e) =>
              setSiteSettings((s) => ({
                ...s,
                maintenanceMode: e.target.checked,
              }))
            }
            className="w-4 h-4 accent-amber-600"
          />
        </label>
        <input
          value={siteSettings.maintenanceTitle}
          onChange={(e) =>
            setSiteSettings((s) => ({
              ...s,
              maintenanceTitle: e.target.value,
            }))
          }
          placeholder="মেইনটেন্যান্স শিরোনাম"
          className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-sm select-text"
        />
        <textarea
          rows={3}
          value={siteSettings.maintenanceMessage}
          onChange={(e) =>
            setSiteSettings((s) => ({
              ...s,
              maintenanceMessage: e.target.value,
            }))
          }
          placeholder="মেইনটেন্যান্স বার্তা"
          className="w-full bg-slate-50 border rounded-lg px-3 py-2 text-sm select-text"
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          <label className="flex items-center gap-2 bg-slate-50 border rounded-lg px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={siteSettings.allowUserSearch}
              onChange={(e) =>
                setSiteSettings((s) => ({
                  ...s,
                  allowUserSearch: e.target.checked,
                }))
              }
            />
            <span>ইউজার সার্চ</span>
          </label>
          <label className="flex items-center gap-2 bg-slate-50 border rounded-lg px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={siteSettings.allowUserCardOpen}
              onChange={(e) =>
                setSiteSettings((s) => ({
                  ...s,
                  allowUserCardOpen: e.target.checked,
                }))
              }
            />
            <span>কার্ড ওপেন</span>
          </label>
          <label className="flex items-center gap-2 bg-slate-50 border rounded-lg px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={siteSettings.showNoticeBellOnHome}
              onChange={(e) =>
                setSiteSettings((s) => ({
                  ...s,
                  showNoticeBellOnHome: e.target.checked,
                }))
              }
            />
            <span>হোম নোটিশ বেল</span>
          </label>
          <label className="flex items-center gap-2 bg-slate-50 border rounded-lg px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={siteSettings.showGalleryOnHome}
              onChange={(e) =>
                setSiteSettings((s) => ({
                  ...s,
                  showGalleryOnHome: e.target.checked,
                }))
              }
            />
            <span>হোমে কাজের ছবি</span>
          </label>
        </div>

        <div className="bg-slate-50 border border-blue-100 rounded-xl p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-800">
                ডেমো লগইন কন্ট্রোল (রোল অনুযায়ী ON / OFF)
              </p>
              <p className="text-[11px] text-slate-500">
                যেই রোলগুলো অন থাকবে, শুধু সেগুলো লগইন পেজে দেখাবে। সব অফ করলে লগইন পেজ থেকে ডেমো লগইন অংশটি চলে যাবে।
              </p>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setSiteSettings((s) => ({
                    ...s,
                    demoRoles: {
                      super_admin: true,
                      admin: true,
                      manager: true,
                      volunteer: true,
                      user: true,
                    },
                  }))
                }
                className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold hover:bg-emerald-200 cursor-pointer"
              >
                সব অন
              </button>
              <button
                type="button"
                onClick={() =>
                  setSiteSettings((s) => ({
                    ...s,
                    demoRoles: {
                      super_admin: false,
                      admin: false,
                      manager: false,
                      volunteer: false,
                      user: false,
                    },
                  }))
                }
                className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 text-[11px] font-bold hover:bg-rose-200 cursor-pointer"
              >
                সব অফ
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs">
            {(
              [
                ["super_admin", "সুপার অ্যাডমিন"],
                ["admin", "অ্যাডমিন"],
                ["manager", "ম্যানেজার"],
                ["volunteer", "স্বেচ্ছাসেবক"],
                ["user", "সাধারণ ইউজার"],
              ] as const
            ).map(([roleKey, roleLabel]) => (
              <label
                key={roleKey}
                className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-2 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(siteSettings.demoRoles?.[roleKey])}
                  onChange={(e) =>
                    setSiteSettings((s) => ({
                      ...s,
                      demoRoles: {
                        ...(s.demoRoles || {
                          super_admin: true,
                          admin: true,
                          manager: true,
                          volunteer: true,
                          user: true,
                        }),
                        [roleKey]: e.target.checked,
                      },
                    }))
                  }
                />
                <span className="font-medium text-slate-700">{roleLabel}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={savingSettings}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            {savingSettings ? "সেভ হচ্ছে..." : "সেটিংস সেভ করুন"}
          </button>
          <Link
            href="/maintenance"
            className="px-4 py-2.5 rounded-xl bg-blue-700 text-white text-xs font-bold flex items-center"
          >
            মেইনটেন্যান্স পেজ →
          </Link>
        </div>
      </form>

      {canExportBackup && (
        <div className="bg-white border border-blue-100 rounded-2xl p-4 shadow-sm space-y-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Excel ব্যাকআপ ডাউনলোড
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              পুরুষ, মহিলা ও সারসংক্ষেপ আলাদা শিটে, স্লিপ স্ট্যাটাসসহ `.xlsx`
              ফাইল ডাউনলোড হবে।
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-2">
            <div className="sm:col-span-2">
              <CustomSelect
                title="ব্যাকআপের এলাকা"
                value={backupAreaId}
                onChange={setBackupAreaId}
                options={[
                  { value: "all", label: "সব এলাকা" },
                  ...areas.map((a) => ({ value: a.id, label: a.name })),
                ]}
              />
            </div>
            <button
              type="button"
              disabled={exportingBackup}
              onClick={() => onExportBackup(backupAreaId)}
              className="bg-blue-700 hover:bg-slate-800 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
            >
              {exportingBackup ? "তৈরি হচ্ছে..." : "Excel ডাউনলোড"}
            </button>
          </div>
        </div>
      )}

      {canClearCardMarks && onClearCardMarks && setClearMarksConfirmText && (
        <div className="bg-amber-50/70 border border-amber-300 rounded-2xl p-4 space-y-3">
          <div>
            <h2 className="text-sm font-extrabold text-amber-950">
              কার্ডের স্লিপ, ট্যাগ ও নোট ক্লিয়ার (Reset Card Marks)
            </h2>
            <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
              ভোটার তালিকা বা এলাকা ডিলিট হবে না — শুধু সব ভোটার কার্ডের{" "}
              <strong>স্লিপ দেওয়া, স্টার, ক্যাম্পেইন ট্যাগ, ফলো-আপ নোট এবং ভোটার স্ট্যাটাস</strong>{" "}
              রিসেট হয়ে যাবে। নিশ্চিত করতে <strong>CLEAR TAGS</strong> লিখুন।
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              value={clearMarksConfirmText}
              onChange={(e) => setClearMarksConfirmText(e.target.value)}
              placeholder="CLEAR TAGS লিখুন"
              className="flex-1 min-w-[160px] bg-white border border-amber-300 rounded-lg px-3 py-2 text-xs font-semibold select-text"
            />
            <button
              type="button"
              disabled={
                clearingCardMarks ||
                clearMarksConfirmText.trim() !== "CLEAR TAGS"
              }
              onClick={onClearCardMarks}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer transition"
            >
              {clearingCardMarks ? "ক্লিয়ার হচ্ছে..." : "ট্যাগ ও স্লিপ ক্লিয়ার করুন"}
            </button>
          </div>
        </div>
      )}

      {canWipeAll && (
        <div className="bg-rose-50/70 border border-rose-300 rounded-2xl p-4 space-y-3">
          <div>
            <h2 className="text-sm font-extrabold text-rose-900">
              Danger Zone — All Data Delete
            </h2>
            <p className="text-xs text-rose-700 mt-0.5">
              ডিলিটের আগে স্বয়ংক্রিয়ভাবে পূর্ণ Excel ব্যাকআপ ডাউনলোড হবে, এবং
              সব ডেটা ৩০ দিনের জন্য রিসাইকেল বিনে যাবে। নিশ্চিত করতে{" "}
              <strong>DELETE ALL</strong> লিখুন।
            </p>
          </div>
          <div className="flex gap-2">
            <input
              value={wipeConfirmText}
              onChange={(e) => setWipeConfirmText(e.target.value)}
              placeholder="DELETE ALL লিখুন"
              className="flex-1 bg-white border border-rose-300 rounded-lg px-3 py-2 text-xs font-semibold select-text"
            />
            <button
              type="button"
              disabled={wipingData || wipeConfirmText.trim() !== "DELETE ALL"}
              onClick={onWipeAllData}
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
            >
              {wipingData ? "কাজ চলছে..." : "All Data Delete"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
