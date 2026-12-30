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
  isVolunteer: boolean;
  isManager: boolean;
  isAdmin: boolean;
  isDemoMode?: boolean;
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
  isVolunteer,
  isManager,
  isAdmin,
  isDemoMode = false,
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
        <div className="bg-white border border-blue-200 rounded-xl p-3.5 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-sm font-extrabold text-blue-950">
                আজকের কাজ — {activeAreaName}
              </h2>
              <p className="text-[11px] text-slate-500">
                পাড়ায় ট্যাপ করলে ওই পাড়ার ফিল্টার চালু হবে।
              </p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5 text-right">
              <p className="text-[10px] text-blue-700 font-semibold">
                আজ নিজে দিয়েছেন
              </p>
              <p className="text-sm font-extrabold text-blue-900">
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
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-slate-50 hover:bg-blue-50 border-blue-100 text-slate-800"
                    }`}
                  >
                    <p className="text-xs font-bold truncate">{w.ward} পাড়া</p>
                    <p
                      className={`text-[10px] mt-1 ${
                        active ? "text-blue-100" : "text-slate-500"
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
            <span className="text-blue-700">{activeAreaName}</span>
          </h1>
          <p className="text-[11px] text-slate-500">
            মোট {toBn(votersCount)} জন ভোটার
          </p>
        </div>
        {(isUser || isVolunteer) && (
          <div className="flex gap-1.5">
            <span className="text-[11px] bg-blue-50 text-blue-700 border border-blue-200 px-2 py-1 rounded-md font-semibold">
              {isVolunteer
                ? "সার্চ আনলিমিটেড"
                : `সার্চ ${toBn(Math.max(0, dailySearchLimit - todayCount))}/${toBn(
                    dailySearchLimit
                  )}`}
            </span>
            <span className="text-[11px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-1 rounded-md font-semibold">
              কার্ড {toBn(Math.max(0, dailyCardLimit - cardOpens))}/
              {toBn(dailyCardLimit)}
            </span>
          </div>
        )}
        {!isUser && !isVolunteer && (
          <div className="flex gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setTagFilter("all_list")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                tagFilter === "all_list"
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="8" y="2" width="8" height="4" rx="1" />
                  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                  <path d="M9 12h6M9 16h4" />
                </svg>
                সব ভোটার দেখুন
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTagFilter("unclear")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                tagFilter === "unclear"
                  ? "bg-amber-600 text-white border-amber-600"
                  : "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                  <path d="M12 9v4M12 17h.01" />
                </svg>
                অস্পষ্ট তথ্য
              </span>
            </button>
          </div>
        )}
      </div>

      <div className="bg-white border border-blue-100 rounded-xl p-3 sm:p-4 space-y-3 shadow-sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            performSearch();
          }}
          className="flex gap-2"
        >
          <div className="flex-1 relative min-w-0">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400">
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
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
            className="bg-blue-600 text-white px-5 py-2.5 rounded-lg font-semibold text-sm cursor-pointer"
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
                { value: "all_list", label: "সব ভোটার তালিকা" },
                { value: "unclear", label: "অস্পষ্ট তথ্য (PDF)" },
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
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2.5 flex items-center justify-between gap-2 flex-wrap">
            <p className="text-xs font-semibold text-blue-950">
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
                    className="bg-blue-700 hover:bg-blue-800 text-white px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer"
                  >
                    একসাথে প্রিন্ট ({sz})
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-[11px] font-bold text-blue-700">
                এই পাড়ার সবার স্লিপ দেওয়া শেষ ✓
              </span>
            )}
          </div>
        )}
      </div>

      {searched && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {results.map(({ voter: v, score }) => {
            const tagLabel =
              v.campaign_tag === "supporter"
                ? "সমর্থক"
                : v.campaign_tag === "undecided"
                ? "দোদুল্যমান"
                : v.campaign_tag === "needs_transport"
                ? "যানবাহন"
                : v.campaign_tag === "expatriate"
                ? "প্রবাসী"
                : null;
            return (
              <div
                key={v.id}
                onClick={() => openVoterCard(v)}
                className={`bg-white ${
                  v.slip_given
                    ? "border-2 border-blue-500 shadow-blue-50"
                    : v.is_starred
                    ? "border-2 border-amber-500"
                    : "border border-blue-100"
                } rounded-2xl p-4 shadow-sm space-y-3.5 cursor-pointer active:scale-[0.99] transition`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {!isUser && !isVolunteer && !isDemoMode && (
                      <span className="text-xs font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                        #{toBn(v.serial_no)}
                      </span>
                    )}
                    <span className="text-[11px] sm:text-xs px-2.5 py-0.5 rounded-full border font-semibold bg-slate-100 text-slate-700">
                      {score}% মিল
                    </span>
                    {!isUser && tagLabel && (
                      <span className="text-[11px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold bg-sky-50 text-sky-700 border border-sky-200">
                        {tagLabel}
                      </span>
                    )}
                    {!isUser && v.voter_status && v.voter_status !== "active" && (
                      <span className="text-[11px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        {v.voter_status === "deceased"
                          ? "মৃত"
                          : v.voter_status === "duplicate"
                          ? "ডুপ্লিকেট"
                          : "প্রবাসী"}
                      </span>
                    )}
                    {!isUser && (v.follow_up_note || "").includes("[অস্পষ্ট:") && (
                      <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold bg-amber-50 text-amber-800 border border-amber-300">
                        <svg viewBox="0 0 24 24" className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                          <path d="M12 9v4M12 17h.01" />
                        </svg>
                        অস্পষ্ট তথ্য
                      </span>
                    )}
                  </div>
                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => toggleStar(v)}
                        aria-label="স্টার"
                        className={`min-w-[36px] min-h-[36px] rounded-lg border flex items-center justify-center text-base cursor-pointer ${
                          v.is_starred
                            ? "bg-amber-50 border-sky-100 text-amber-500"
                            : "border-blue-100 text-slate-400"
                        }`}
                      >
                        ★
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDeleteVoter(v)}
                        aria-label="ডিলিট"
                        className="min-w-[36px] min-h-[36px] rounded-lg bg-rose-50 border border-rose-200 text-rose-600 text-sm font-bold flex items-center justify-center cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div
                    title={v.gender === "male" ? "পুরুষ" : "মহিলা"}
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                      v.gender === "male"
                        ? "bg-blue-50 border-blue-200 text-blue-600"
                        : "bg-rose-50 border-rose-200 text-rose-600"
                    }`}
                  >
                    {v.gender === "male" ? (
                      <svg
                        viewBox="0 0 24 24"
                        className="w-7 h-7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="7" r="3.8" />
                        <path d="M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2" />
                        <path d="m10 14 2 2.2 2-2.2" />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        className="w-7 h-7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="7.5" r="3.3" />
                        <path d="M7.5 11.5C7 7.5 8.5 3.5 12 3.5s5 4 4.5 8" />
                        <path d="M6.5 21l2-6.2a3.6 3.6 0 0 1 7 0l2 6.2H6.5Z" />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-lg text-slate-900 leading-snug truncate">
                      {v.name}
                    </p>
                    <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5">
                      {v.gender === "male" ? "পুরুষ" : "মহিলা"} •{" "}
                      {v.ward_name ? `${v.ward_name} পাড়া` : "সাধারণ"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs sm:text-[13px] bg-slate-50 border border-slate-100 rounded-xl p-3 text-slate-700">
                  <p className="truncate">
                    <span className="text-slate-400 block text-[11px]">পিতা/স্বামী</span>
                    {v.father_husband_name || "-"}
                  </p>
                  <p className="truncate">
                    <span className="text-slate-400 block text-[11px]">মাতা</span>
                    {v.mother_name || "-"}
                  </p>
                  <p className="truncate">
                    <span className="text-slate-400 block text-[11px]">পেশা</span>
                    {v.occupation || "-"}
                  </p>
                  <p className="truncate">
                    <span className="text-slate-400 block text-[11px]">জন্ম তারিখ</span>
                    {isDemoMode ? "লুকানো (ডেমো)" : formatDob(v.birth_date, canViewVoterDob(v.id))}
                  </p>
                  <p className="col-span-2 text-slate-600 pt-1.5 border-t border-blue-100/70">
                    <span className="text-slate-400">ঠিকানা:</span>{" "}
                    {v.address_full || "-"}
                  </p>
                </div>

                {!isUser && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSlipGiven(v);
                    }}
                    className={`w-full min-h-[42px] py-2 rounded-xl text-[13px] sm:text-sm font-bold border transition cursor-pointer ${
                      v.slip_given
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white text-blue-700 border-blue-300 hover:bg-blue-50"
                    }`}
                  >
                    {v.slip_given
                      ? "✓ স্লিপ দেওয়া হয়েছে"
                      : "○ স্লিপ দেওয়া হয়েছে মার্ক করুন"}
                  </button>
                )}

                <div
                  className={`grid ${!isUser ? "grid-cols-4" : "grid-cols-3"} gap-1.5`}
                  onClick={(e) => e.stopPropagation()}
                >
                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => printVoterSlip(v, "80mm", printLayout)}
                      className="min-h-[38px] rounded-lg border border-blue-100 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      প্রিন্ট
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => shareVoterInfo(v)}
                    className="min-h-[38px] rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer"
                  >
                    শেয়ার
                  </button>
                  <button
                    type="button"
                    onClick={() => saveVoterPicture(v)}
                    className="min-h-[38px] rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold cursor-pointer"
                  >
                    ছবি
                  </button>
                  <button
                    type="button"
                    onClick={() => copyVoterInfo(v)}
                    className="min-h-[38px] rounded-lg border border-blue-100 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    কপি
                  </button>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openFamilyFromVoter(v);
                  }}
                  className="w-full min-h-[40px] bg-blue-50/80 hover:bg-blue-100/80 border border-blue-200 rounded-xl px-3 py-2 flex items-center justify-between text-xs sm:text-[13px] font-bold text-blue-800 cursor-pointer"
                >
                  <span>ফ্যামিলি ট্রি ও পরিবার দেখুন</span>
                  <span>→</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
