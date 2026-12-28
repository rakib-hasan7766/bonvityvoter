"use client";

import { useState } from "react";
import Link from "next/link";
import { CustomSelect } from "@/components/ui/CustomSelect";
import {
  VolunteerCheckinRow,
  VolunteerTaskRow,
  VolunteerTaskStatus,
  VolunteerTaskType,
} from "@/lib/dashboard-types";
import { toBn } from "@/lib/voter-utils";
import { formatDateTimeBn } from "../utils";

export const TASK_TYPE_LABELS: Record<VolunteerTaskType, string> = {
  slip: "স্লিপ বিতরণ",
  campaign: "প্রচারণা ও গণসংযোগ",
  center_support: "ভোটকেন্দ্র সহায়তা",
  transport: "যানবাহন সমন্বয়",
  survey: "ভোটার জরিপ",
  other: "অন্যান্য",
};

const STATUS_OPTIONS = [
  { value: "pending", label: "অপেক্ষমাণ" },
  { value: "in_progress", label: "চলমান" },
  { value: "completed", label: "সম্পন্ন" },
];

export function VolunteerHubTab({
  volunteerName,
  tasks,
  checkins,
  areaMap,
  onUpdateTask,
  onSubmitCheckin,
  onGoToSearch,
}: {
  volunteerName: string;
  tasks: VolunteerTaskRow[];
  checkins: VolunteerCheckinRow[];
  areaMap: Record<string, string>;
  onUpdateTask: (
    taskId: string,
    patch: {
      completed_count?: number;
      status?: VolunteerTaskStatus;
      volunteer_note?: string;
    }
  ) => Promise<void>;
  onSubmitCheckin: (payload: {
    slips_distributed: number;
    houses_visited: number;
    voters_assisted: number;
    note?: string;
  }) => Promise<boolean>;
  onGoToSearch: () => void;
}) {
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingTaskId, setSavingTaskId] = useState<string | null>(null);

  const [slips, setSlips] = useState("0");
  const [houses, setHouses] = useState("0");
  const [assisted, setAssisted] = useState("0");
  const [checkinNote, setCheckinNote] = useState("");
  const [submittingCheckin, setSubmittingCheckin] = useState(false);

  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const totalTarget = tasks.reduce((s, t) => s + Math.max(0, t.target_count), 0);
  const totalDone = tasks.reduce((s, t) => s + Math.max(0, t.completed_count), 0);
  const overallPct =
    totalTarget > 0 ? Math.min(100, Math.round((totalDone / totalTarget) * 100)) : 0;

  const totalCheckinSlips = checkins.reduce(
    (s, c) => s + (c.slips_distributed || 0),
    0
  );
  const totalHouses = checkins.reduce((s, c) => s + (c.houses_visited || 0), 0);

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-emerald-900 to-emerald-800 text-white rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950">
            স্বেচ্ছাসেবক ড্যাশবোর্ড
          </span>
          <h1 className="text-lg sm:text-xl font-black mt-1.5">
            স্বাগতম, {volunteerName}
          </h1>
          <p className="text-xs text-emerald-100 mt-0.5">
            আপনার নির্ধারিত দায়িত্ব, দৈনিক কাজের রিপোর্ট ও মাঠ পর্যায়ের টুলস
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onGoToSearch}
            className="px-3.5 py-2 rounded-xl bg-white text-emerald-900 text-xs font-extrabold cursor-pointer hover:bg-emerald-50"
          >
            ভোটার সার্চ ও স্লিপ →
          </button>
          <Link
            href="/info#voting-guide"
            className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
          >
            ভোটের নিয়ম ও জরুরি নম্বর
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500">মোট দায়িত্ব</p>
          <p className="text-xl font-black text-slate-900 mt-1">
            {toBn(tasks.length)} টি
          </p>
          <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
            সম্পন্ন: {toBn(completedTasks)} টি
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500">লক্ষ্যমাত্রা অগ্রগতি</p>
          <p className="text-xl font-black text-emerald-700 mt-1">
            {toBn(overallPct)}%
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">
            {toBn(totalDone)} / {toBn(totalTarget)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500">রিপোর্টকৃত স্লিপ</p>
          <p className="text-xl font-black text-sky-700 mt-1">
            {toBn(totalCheckinSlips)}
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">দৈনিক লগ অনুযায়ী</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500">বাড়ি ভিজিট</p>
          <p className="text-xl font-black text-amber-700 mt-1">
            {toBn(totalHouses)}
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">
            মোট রিপোর্ট: {toBn(checkins.length)} দিন
          </p>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-extrabold text-slate-900">
          অ্যাডমিন প্রদত্ত দায়িত্বসমূহ ({toBn(tasks.length)})
        </h2>
        {tasks.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
            এখনো আপনাকে কোনো নির্দিষ্ট দায়িত্ব দেওয়া হয়নি। অ্যাডমিন দায়িত্ব দিলে
            এখানে দেখা যাবে।
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-3.5">
            {tasks.map((t) => {
              const pct =
                t.target_count > 0
                  ? Math.min(100, Math.round((t.completed_count / t.target_count) * 100))
                  : 0;
              const noteVal =
                noteDrafts[t.id] !== undefined
                  ? noteDrafts[t.id]
                  : t.volunteer_note || "";
              const isSaving = savingTaskId === t.id;
              return (
                <div
                  key={t.id}
                  className={`bg-white rounded-2xl p-4 shadow-xs space-y-3 border ${
                    t.status === "completed"
                      ? "border-emerald-300 bg-emerald-50/20"
                      : "border-slate-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {TASK_TYPE_LABELS[t.task_type] || "অন্যান্য"}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 mt-1">
                        {t.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        এলাকা: {(t.area_id && areaMap[t.area_id]) || "সকল এলাকা"}
                        {t.ward_name ? ` • পাড়া: ${t.ward_name}` : ""}
                        {t.due_date ? ` • শেষ তারিখ: ${t.due_date}` : ""}
                      </p>
                    </div>
                    <div className="w-32 shrink-0">
                      <CustomSelect
                        title="অবস্থা"
                        value={t.status}
                        onChange={async (val) => {
                          setSavingTaskId(t.id);
                          await onUpdateTask(t.id, {
                            status: val as VolunteerTaskStatus,
                          });
                          setSavingTaskId(null);
                        }}
                        options={STATUS_OPTIONS}
                      />
                    </div>
                  </div>

                  {t.description && (
                    <p className="text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                      {t.description}
                    </p>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-slate-600">
                        অগ্রগতি: {toBn(t.completed_count)} / {toBn(t.target_count)}
                      </span>
                      <span className="text-emerald-700">{toBn(pct)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={async () => {
                          setSavingTaskId(t.id);
                          const nextCount = t.completed_count + 1;
                          await onUpdateTask(t.id, {
                            completed_count: nextCount,
                            status:
                              nextCount >= t.target_count
                                ? "completed"
                                : "in_progress",
                          });
                          setSavingTaskId(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold cursor-pointer"
                      >
                        +১ সম্পন্ন
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={async () => {
                          setSavingTaskId(t.id);
                          const nextCount = t.completed_count + 5;
                          await onUpdateTask(t.id, {
                            completed_count: nextCount,
                            status:
                              nextCount >= t.target_count
                                ? "completed"
                                : "in_progress",
                          });
                          setSavingTaskId(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold cursor-pointer"
                      >
                        +৫ সম্পন্ন
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <input
                      value={noteVal}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [t.id]: e.target.value,
                        }))
                      }
                      placeholder="কাজের আপডেট নোট লিখুন..."
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={async () => {
                        setSavingTaskId(t.id);
                        await onUpdateTask(t.id, { volunteer_note: noteVal });
                        setSavingTaskId(null);
                      }}
                      className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      {isSaving ? "..." : "সেভ"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900">
            দৈনিক কাজের রিপোর্ট জমা দিন
          </h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSubmittingCheckin(true);
              const ok = await onSubmitCheckin({
                slips_distributed: Math.max(0, Number(slips) || 0),
                houses_visited: Math.max(0, Number(houses) || 0),
                voters_assisted: Math.max(0, Number(assisted) || 0),
                note: checkinNote.trim() || undefined,
              });
              if (ok) {
                setSlips("0");
                setHouses("0");
                setAssisted("0");
                setCheckinNote("");
              }
              setSubmittingCheckin(false);
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  স্লিপ বিতরণ
                </label>
                <input
                  type="number"
                  min={0}
                  value={slips}
                  onChange={(e) => setSlips(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  বাড়ি ভিজিট
                </label>
                <input
                  type="number"
                  min={0}
                  value={houses}
                  onChange={(e) => setHouses(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  ভোটার সহায়তা
                </label>
                <input
                  type="number"
                  min={0}
                  value={assisted}
                  onChange={(e) => setAssisted(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
                />
              </div>
            </div>
            <input
              value={checkinNote}
              onChange={(e) => setCheckinNote(e.target.value)}
              placeholder="আজকের কাজের সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={submittingCheckin}
              className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              {submittingCheckin ? "জমা হচ্ছে..." : "আজকের রিপোর্ট জমা দিন"}
            </button>
          </form>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900">
            সাম্প্রতিক দৈনিক রিপোর্ট ({toBn(checkins.length)})
          </h2>
          {checkins.length === 0 ? (
            <p className="text-xs text-slate-500">এখনো কোনো রিপোর্ট জমা দেওয়া হয়নি।</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {checkins.slice(0, 10).map((c) => (
                <div
                  key={c.id}
                  className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>{c.checkin_date}</span>
                    <span className="text-emerald-700">
                      স্লিপ {toBn(c.slips_distributed)} • বাড়ি {toBn(c.houses_visited)} •
                      সহায়তা {toBn(c.voters_assisted)}
                    </span>
                  </div>
                  {c.note && <p className="text-slate-600 text-[11px]">{c.note}</p>}
                  <p className="text-[10px] text-slate-400">
                    {formatDateTimeBn(c.created_at)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
