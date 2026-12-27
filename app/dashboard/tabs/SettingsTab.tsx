"use client";

import React from "react";
import Link from "next/link";
import { SiteSettingsData } from "@/lib/site-settings";

export function SettingsTab({
  siteSettings,
  setSiteSettings,
  savingSettings,
  onSaveSettings,
  canWipeAll,
  wipeConfirmText,
  setWipeConfirmText,
  wipingData,
  onWipeAllData,
}: {
  siteSettings: SiteSettingsData;
  setSiteSettings: React.Dispatch<React.SetStateAction<SiteSettingsData>>;
  savingSettings: boolean;
  onSaveSettings: (e: React.FormEvent) => void;
  canWipeAll: boolean;
  wipeConfirmText: string;
  setWipeConfirmText: (v: string) => void;
  wipingData: boolean;
  onWipeAllData: () => void;
}) {
  return (
    <div className="space-y-5">
      <h1 className="text-base font-bold text-slate-900">
        সাইট সেটিংস ও মেইনটেন্যান্স
      </h1>
      <form
        onSubmit={onSaveSettings}
        className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3"
      >
        <label className="flex items-center justify-between bg-amber-50 border border-amber-300 rounded-xl px-3.5 py-3 cursor-pointer">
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
        <div className="grid sm:grid-cols-3 gap-2 text-xs">
          <label className="flex items-center gap-2 bg-slate-50 border rounded-lg px-3 py-2">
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
          <label className="flex items-center gap-2 bg-slate-50 border rounded-lg px-3 py-2">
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
          <label className="flex items-center gap-2 bg-slate-50 border rounded-lg px-3 py-2">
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
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={savingSettings}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            {savingSettings ? "সেভ হচ্ছে..." : "সেটিংস সেভ করুন"}
          </button>
          <Link
            href="/maintenance"
            className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center"
          >
            মেইনটেন্যান্স পেজ →
          </Link>
        </div>
      </form>

      {canWipeAll && (
        <div className="bg-rose-50/70 border border-rose-300 rounded-2xl p-4 space-y-3">
          <div>
            <h2 className="text-sm font-extrabold text-rose-900">
              Danger Zone — All Data Delete
            </h2>
            <p className="text-xs text-rose-700 mt-0.5">
              সব ভোটার, আপলোড হিস্ট্রি, রিকোয়েস্ট ও অভিযোগ স্থায়ীভাবে মুছে
              যাবে। নিশ্চিত করতে <strong>DELETE ALL</strong> লিখুন।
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
              {wipingData ? "মুছছে..." : "All Data Delete"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
