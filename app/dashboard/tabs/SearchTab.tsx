"use client";

import { CustomSelect } from "@/components/ui/CustomSelect";
import { Voter } from "@/lib/dashboard-types";
import {
  PrintLayoutConfig,
  printMultipleVoterSlips,
  printVoterSlip,
} from "@/lib/print-slip";
import { toBn } from "@/lib/voter-utils";
import { formatDob } from "../utils";

export interface WardStat {
  ward: string;
  total: number;
  given: number;
  remaining: number;
}

export interface SearchTabProps {
  activeAreaName: string;
  votersCount: number;
  isUser: boolean;
  isManager: boolean;
  isAdmin: boolean;
  dailySearchLimit: number;
  dailyCardLimit: number;
  todayCount: number;
  cardOpens: number;
  managerTodayGivenCount: number;
  wardStats: WardStat[];
  wardNames: string[];
  wardFilter: string;
  setWardFilter: (w: string) => void;
  remainingInSelectedWard: Voter[];
  query: string;
  setQuery: (q: string) => void;
  searchField: "all" | "name" | "father" | "mother" | "address" | "serial";
  setSearchField: (
    f: "all" | "name" | "father" | "mother" | "address" | "serial"
  ) => void;
  genderFilter: "all" | "male" | "female";
  setGenderFilter: (g: "all" | "male" | "female") => void;
  slipFilter: "all" | "given";
  setSlipFilter: (s: "all" | "given") => void;
  tagFilter: string;
  setTagFilter: (t: string) => void;
  searched: boolean;
  setSearched: (s: boolean) => void;
  results: { voter: Voter; score: number }[];
  setResults: (r: { voter: Voter; score: number }[]) => void;
  performSearch: (explicitQ?: string, explicitSlip?: "all" | "given") => void;
  openVoterCard: (v: Voter) => void;
  openFamilyFromVoter: (v: Voter) => void;
  toggleStar: (v: Voter) => void;
  toggleSlipGiven: (v: Voter) => void;
  shareVoterInfo: (v: Voter) => void;
  saveVoterPicture: (v: Voter) => void;
  copyVoterInfo: (v: Voter) => void;
  handleDeleteVoter: (v: Voter) => void;
  canViewVoterDob: (voterId: string) => boolean;
  printLayout: PrintLayoutConfig;
}

export function SearchTab({
  activeAreaName,
  votersCount,
  isUser,
  isManager,
  isAdmin,
  dailySearchLimit,
  dailyCardLimit,
  todayCount,
  cardOpens,
  managerTodayGivenCount,
  wardStats,
  wardNames,
  wardFilter,
  setWardFilter,
  remainingInSelectedWard,
  query,
  setQuery,
  searchField,
  setSearchField,
  genderFilter,
  setGenderFilter,
  slipFilter,
  setSlipFilter,
  tagFilter,
  setTagFilter,
  searched,
  setSearched,
  results,
  setResults,
  performSearch,
  openVoterCard,
  openFamilyFromVoter,
  toggleStar,
  toggleSlipGiven,
  shareVoterInfo,
  saveVoterPicture,
  copyVoterInfo,
  handleDeleteVoter,
  canViewVoterDob,
  printLayout,
}: SearchTabProps) {
  return (
    <div className="space-y-4">
      {isManager && (
        <div className="bg-white border border-emerald-200 rounded-xl p-3.5 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-sm font-extrabold text-emerald-950">
                আজকের কাজ — {activeAreaName}
              </h2>
              <p className="text-[11px] text-slate-500">
                পাড়ায় ট্যাপ করলে ওই পাড়ার ফিল্টার চালু হবে।
              </p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5 text-right">
              <p className="text-[10px] text-emerald-700 font-semibold">
                আজ নিজে দিয়েছেন
              </p>
              <p className="text-sm font-extrabold text-emerald-900">
                {toBn(managerTodayGivenCount)} জন
              </p>
            </div>
          </div>
          {wardStats.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {wardStats.map((w) => {
                const active = wardFilter === w.ward;
                return (
                  <button
                    key={w.ward}
                    type="button"
                    onClick={() =>
                      setWardFilter(active ? "all" : w.ward)
                    }
                    className={`text-left rounded-lg border p-2.5 transition cursor-pointer ${
                      active
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-slate-50 hover:bg-emerald-50 border-slate-200 text-slate-800"
                    }`}
                  >
                    <p className="text-xs font-bold truncate">{w.ward} পাড়া</p>
                    <p
                      className={`text-[10px] mt-1 ${
                        active ? "text-emerald-100" : "text-slate-500"
                      }`}
                    >
                      মোট {toBn(w.total)} • দেওয়া {toBn(w.given)} • বাকি{" "}
                      <strong>{toBn(w.remaining)}</strong>
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900">
            ভোটার অনুসন্ধান —{" "}
            <span className="text-emerald-700">{activeAreaName}</span>
          </h1>
          <p className="text-[11px] text-slate-500">
            মোট {toBn(votersCount)} জন ভোটার
          </p>
        </div>
        {isUser && (
          <div className="flex gap-1.5">
            <span className="text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 rounded-md font-semibold">
              সার্চ {toBn(Math.max(0, dailySearchLimit - todayCount))}/
              {toBn(dailySearchLimit)}
            </span>
            <span className="text-[11px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-1 rounded-md font-semibold">
              কার্ড {toBn(Math.max(0, dailyCardLimit - cardOpens))}/
              {toBn(dailyCardLimit)}
            </span>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 space-y-3 shadow-sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            performSearch();
          }}
          className="flex gap-2"
        >
          <div className="flex-1 relative min-w-0">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400">
              🔍
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="নাম, পিতা/মাতা, ঠিকানা, ক্রমিক..."
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-8 py-2.5 text-sm select-text"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSearched(false);
                  setResults([]);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
          <button
            type="submit"
            className="bg-emerald-600 text-white px-5 py-2.5 rounded-lg font-semibold text-sm cursor-pointer"
          >
            খুঁজুন
          </button>
        </form>

        <div
          className={`grid grid-cols-2 ${
            !isUser ? "sm:grid-cols-5" : "sm:grid-cols-4"
          } gap-2`}
        >
          <CustomSelect
            title="কোথায় খুঁজবেন?"
            value={searchField}
            onChange={(v) => setSearchField(v as any)}
            options={[
              { value: "all", label: "সব তথ্য" },
              { value: "name", label: "নাম" },
              { value: "father", label: "পিতা/স্বামী" },
              { value: "mother", label: "মাতা" },
              { value: "address", label: "ঠিকানা" },
              { value: "serial", label: "ক্রমিক" },
            ]}
          />
          <CustomSelect
            title="লিঙ্গ"
            value={genderFilter}
            onChange={(v) => setGenderFilter(v as any)}
            options={[
              { value: "all", label: "সব লিঙ্গ" },
              { value: "male", label: "পুরুষ" },
              { value: "female", label: "মহিলা" },
            ]}
          />
          {!isUser && (
            <CustomSelect
              title="পাড়া"
              value={wardFilter}
              onChange={setWardFilter}
              options={[
                { value: "all", label: "সব পাড়া" },
                ...wardNames.map((w) => ({ value: w, label: `${w} পাড়া` })),
              ]}
            />
          )}
          <CustomSelect
            title="স্লিপ স্ট্যাটাস"
            value={slipFilter}
            onChange={(v) => setSlipFilter(v as any)}
            options={[
              { value: "all", label: "সব ভোটার" },
              { value: "given", label: "স্লিপ দেওয়া হয়েছে" },
            ]}
          />
          {!isUser && (
            <CustomSelect
              title="ট্যাগ / স্ট্যাটাস"
              value={tagFilter}
              onChange={setTagFilter}
              options={[
                { value: "all", label: "সব ট্যাগ/স্ট্যাটাস" },
                { value: "tag:supporter", label: "ট্যাগ: সমর্থক" },
                { value: "tag:undecided", label: "ট্যাগ: দোদুল্যমান" },
                { value: "tag:needs_transport", label: "ট্যাগ: যানবাহন লাগবে" },
                { value: "tag:expatriate", label: "ট্যাগ: প্রবাসী" },
                { value: "status:active", label: "স্ট্যাটাস: সক্রিয়" },
                { value: "status:duplicate", label: "স্ট্যাটাস: ডুপ্লিকেট" },
                { value: "status:deceased", label: "স্ট্যাটাস: মৃত" },
                { value: "status:expatriate", label: "স্ট্যাটাস: প্রবাসী" },
              ]}
            />
          )}
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSlipFilter("all");
              setWardFilter("all");
              setTagFilter("all");
              setSearched(false);
              setResults([]);
            }}
            className="bg-slate-100 border border-slate-300 rounded-lg px-2 py-2 text-xs font-semibold cursor-pointer"
          >
            রিসেট
          </button>
        </div>

        {!isUser && wardFilter !== "all" && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5 flex items-center justify-between gap-2 flex-wrap">
            <p className="text-xs font-semibold text-emerald-950">
              {wardFilter} পাড়ার বাকি সবার স্লিপ ({toBn(remainingInSelectedWard.length)} জন)
            </p>
            {remainingInSelectedWard.length > 0 ? (
              <div className="flex items-center gap-1.5">
                {(["58mm", "80mm", "A4"] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() =>
                      printMultipleVoterSlips(
                        remainingInSelectedWard,
                        sz,
                        printLayout
                      )
                    }
                    className="bg-emerald-700 hover:bg-emerald-800 text-white px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer"
                  >
                    একসাথে প্রিন্ট ({sz})
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-[11px] font-bold text-emerald-700">
                এই পাড়ার সবার স্লিপ দেওয়া শেষ ✓
              </span>
            )}
          </div>
        )}
      </div>

      {searched && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {results.map(({ voter: v, score }) => (
            <div
              key={v.id}
              onClick={() => openVoterCard(v)}
              className={`bg-white ${
                v.slip_given
                  ? "border-2 border-emerald-500"
                  : v.is_starred
                  ? "border-2 border-amber-500"
                  : "border border-slate-200"
              } rounded-xl p-3 shadow-sm space-y-2 cursor-pointer`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {!isUser && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                      #{toBn(v.serial_no)}
                    </span>
                  )}
                  <span className="text-[10px] px-1.5 py-0.5 rounded border font-semibold bg-slate-100 text-slate-700">
                    {score}% মিল
                  </span>
                </div>
                <div
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  {!isUser && (
                    <button
                      onClick={() => toggleStar(v)}
                      className={`p-1.5 rounded-md border ${
                        v.is_starred
                          ? "bg-amber-50 text-amber-500"
                          : "text-slate-400"
                      }`}
                    >
                      ★
                    </button>
                  )}
                  {!isUser && (
                    <button
                      onClick={() => printVoterSlip(v, "80mm", printLayout)}
                      className="p-1.5 rounded-md border text-[10px] font-bold"
                    >
                      প্রিন্ট
                    </button>
                  )}
                  <button
                    onClick={() => shareVoterInfo(v)}
                    className="p-1.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold"
                  >
                    শেয়ার
                  </button>
                  <button
                    onClick={() => saveVoterPicture(v)}
                    className="p-1.5 rounded-md bg-sky-50 text-sky-700 text-[10px] font-bold"
                  >
                    ছবি
                  </button>
                  <button
                    onClick={() => copyVoterInfo(v)}
                    className="p-1.5 rounded-md border text-[10px] font-bold"
                  >
                    কপি
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => handleDeleteVoter(v)}
                      className="p-1.5 rounded-md bg-rose-50 text-rose-600 text-[10px] font-bold"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
              <p className="font-bold text-sm text-slate-900">{v.name}</p>
              {!isUser && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSlipGiven(v);
                  }}
                  className={`w-full py-1.5 rounded-lg text-[11px] font-semibold border ${
                    v.slip_given
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white text-emerald-700 border-emerald-300"
                  }`}
                >
                  {v.slip_given
                    ? "✓ স্লিপ দেওয়া হয়েছে"
                    : "○ স্লিপ দেওয়া হয়েছে মার্ক করুন"}
                </button>
              )}
              <div className="text-[11px] space-y-1 text-slate-600">
                <p>
                  <span className="text-slate-400">পিতা/স্বামী:</span>{" "}
                  {v.father_husband_name || "-"}
                </p>
                <p>
                  <span className="text-slate-400">মাতা:</span>{" "}
                  {v.mother_name || "-"}
                </p>
                <p>
                  <span className="text-slate-400">পেশা:</span>{" "}
                  {v.occupation || "-"} •{" "}
                  <span className="text-slate-400">জন্ম:</span>{" "}
                  {formatDob(v.birth_date, canViewVoterDob(v.id))}
                </p>
                <p>
                  <span className="text-slate-400">ঠিকানা:</span>{" "}
                  {v.address_full || "-"}
                </p>
              </div>
              <div className="bg-emerald-50/60 border border-emerald-100 rounded-lg p-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-emerald-800">
                  পরিবার দেখতে ট্যাপ করুন
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openFamilyFromVoter(v);
                  }}
                  className="text-[10px] bg-emerald-600 text-white px-2 py-1 rounded font-semibold"
                >
                  ফ্যামিলি ট্রি
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
