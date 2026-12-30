"use client";

import { useState } from "react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import {
  AreaRow,
  UserProfile,
  VolunteerApplicationRow,
  VolunteerCheckinRow,
  VolunteerTaskRow,
  VolunteerTaskType,
} from "@/lib/dashboard-types";
import { ROLE_LABELS, normalizeRole } from "@/lib/roles";
import { toBn } from "@/lib/voter-utils";
import { formatDateTimeBn } from "../utils";
import { TASK_TYPE_LABELS } from "./VolunteerHubTab";

const TASK_TYPE_OPTIONS = [
  { value: "slip", label: "স্লিপ বিতরণ" },
  { value: "campaign", label: "প্রচারণা ও গণসংযোগ" },
  { value: "center_support", label: "ভোটকেন্দ্র সহায়তা" },
  { value: "transport", label: "যানবাহন সমন্বয়" },
  { value: "survey", label: "ভোটার জরিপ" },
  { value: "other", label: "অন্যান্য" },
];

export function VolunteersTab({
  applications,
  isAdmin,
  currentUserId,
  staffUsers,
  volunteers,
  tasks,
  checkins,
  areas,
  areaMap,
  userMap,
  onReview,
  onTransfer,
  onAssignTask,
  onDeleteTask,
}: {
  applications: VolunteerApplicationRow[];
  isAdmin: boolean;
  currentUserId: string;
  staffUsers: UserProfile[];
  volunteers: UserProfile[];
  tasks: VolunteerTaskRow[];
  checkins: VolunteerCheckinRow[];
  areas: AreaRow[];
  areaMap: Record<string, string>;
  userMap: Record<string, UserProfile>;
  onReview: (id: string, approve: boolean) => void;
  onTransfer: (id: string, assignedTo: string | null) => Promise<void>;
  onAssignTask: (payload: {
    volunteer_id: string;
    area_id?: string | null;
    ward_name?: string;
    title: string;
    task_type: VolunteerTaskType;
    description?: string;
    target_count: number;
    due_date?: string;
  }) => Promise<boolean>;
  onDeleteTask: (taskId: string) => void;
}) {
  const [volId, setVolId] = useState(volunteers[0]?.id || "");
  const [taskType, setTaskType] = useState<VolunteerTaskType>("slip");
  const [areaId, setAreaId] = useState("");
  const [wardName, setWardName] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetCount, setTargetCount] = useState("25");
  const [dueDate, setDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [transferringId, setTransferringId] = useState<string | null>(null);

  const visibleApplications = isAdmin
    ? applications
    : applications.filter((a) => a.assigned_to === currentUserId);

  const selectedVolunteerId =
    volId && volunteers.some((v) => v.id === volId)
      ? volId
      : volunteers[0]?.id || "";

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div>
          <h1 className="text-base font-bold text-slate-900">
            {isAdmin
              ? `স্বেচ্ছাসেবক আবেদন (${toBn(visibleApplications.length)})`
              : `আমার দায়িত্বের স্বেচ্ছাসেবক আবেদন (${toBn(visibleApplications.length)})`}
          </h1>
          <p className="text-[11px] text-slate-500">
            {isAdmin
              ? "অনুমোদন করলে আবেদনকারী স্বেচ্ছাসেবক রোল পাবেন। চাইলে ম্যানেজারের কাছে ট্রান্সফার করতে পারবেন।"
              : "অ্যাডমিন বা সুপার অ্যাডমিন যেসব আবেদন আপনার কাছে ট্রান্সফার করেছেন সেগুলো এখানে দেখাবে।"}
          </p>
        </div>

        {visibleApplications.length === 0 ? (
          <div className="bg-white border border-blue-100 rounded-xl p-6 text-center text-xs text-slate-500">
            {isAdmin
              ? "বর্তমানে কোনো স্বেচ্ছাসেবক আবেদন নেই।"
              : "আপনার কাছে কোনো স্বেচ্ছাসেবক আবেদন ট্রান্সফার করা হয়নি।"}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {visibleApplications.map((app) => {
              const assignee = app.assigned_to
                ? userMap[app.assigned_to]
                : undefined;
              return (
                <div
                  key={app.id}
                  className="bg-white border border-blue-100 rounded-xl p-3.5 shadow-sm space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{app.name}</p>
                      <p className="text-xs text-blue-700 font-semibold flex items-center gap-1.5 mt-0.5">
                        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" />
                        </svg>
                        <span>{app.phone}</span>
                      </p>
                      {app.generated_email && (
                        <p className="text-[11px] text-slate-600 mt-0.5 flex items-center gap-1.5">
                          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="2" y="4" width="20" height="16" rx="2" />
                            <path d="m22 7-10 6L2 7" />
                          </svg>
                          <span>{app.generated_email}</span>
                        </p>
                      )}
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        এলাকা: {(app.area_id && areaMap[app.area_id]) || "নির্ধারিত নয়"}
                        {app.ward_name ? ` • পাড়া: ${app.ward_name}` : ""}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        app.status === "approved"
                          ? "bg-blue-100 text-blue-800"
                          : app.status === "rejected"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {app.status === "approved"
                        ? "অনুমোদিত"
                        : app.status === "rejected"
                        ? "প্রত্যাখ্যাত"
                        : "অপেক্ষমাণ"}
                    </span>
                  </div>
                  {app.message && (
                    <p className="text-xs text-slate-700 bg-slate-50 border rounded-lg p-2">
                      {app.message}
                    </p>
                  )}
                  <p className="text-[10px] text-slate-400">
                    {formatDateTimeBn(app.created_at)}
                    {app.user_id ? " • অটো-অ্যাকাউন্ট যুক্ত" : " • লগইন ছাড়া আবেদন"}
                    {assignee
                      ? ` • ট্রান্সফার: ${assignee.name || assignee.email}`
                      : ""}
                  </p>

                  {isAdmin && (
                    <div className="pt-1">
                      <CustomSelect
                        title="ম্যানেজারকে ট্রান্সফার করুন"
                        value={app.assigned_to || ""}
                        onChange={async (val) => {
                          setTransferringId(app.id);
                          await onTransfer(app.id, val || null);
                          setTransferringId(null);
                        }}
                        options={[
                          { value: "", label: "ট্রান্সফার করা হয়নি" },
                          ...staffUsers.map((u) => ({
                            value: u.id,
                            label: `${u.name || u.email || "স্টাফ"} (${
                              ROLE_LABELS[normalizeRole(u.role)]
                            })`,
                          })),
                        ]}
                      />
                      {transferringId === app.id && (
                        <p className="text-[10px] text-blue-600 mt-1">
                          ট্রান্সফার হচ্ছে...
                        </p>
                      )}
                    </div>
                  )}

                  {app.status === "pending" && (
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onReview(app.id, true)}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-xs font-bold cursor-pointer"
                      >
                        অনুমোদন
                      </button>
                      <button
                        type="button"
                        onClick={() => onReview(app.id, false)}
                        className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border py-2 rounded-lg text-xs font-bold cursor-pointer"
                      >
                        প্রত্যাখ্যান
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {isAdmin && (
      <>
      <section className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900">
            স্বেচ্ছাসেবককে দায়িত্ব দিন (Admin / Super Admin)
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            প্রতিটি স্বেচ্ছাসেবকের জন্য কাজের ধরন, এলাকা, পাড়া ও লক্ষ্যমাত্রা নির্ধারণ করুন।
          </p>
        </div>

        {volunteers.length === 0 ? (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
            এখনো কোনো স্বেচ্ছাসেবক অনুমোদিত নেই। আবেদন অনুমোদন করুন অথবা ইউজার ও এলাকা ট্যাব থেকে রোল পরিবর্তন করুন।
          </p>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!selectedVolunteerId || !title.trim()) return;
              setSubmitting(true);
              const ok = await onAssignTask({
                volunteer_id: selectedVolunteerId,
                area_id: areaId || null,
                ward_name: wardName.trim() || undefined,
                title: title.trim(),
                task_type: taskType,
                description: description.trim() || undefined,
                target_count: Math.max(1, Number(targetCount) || 20),
                due_date: dueDate || undefined,
              });
              if (ok) {
                setTitle("");
                setDescription("");
                setWardName("");
              }
              setSubmitting(false);
            }}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3"
          >
            <CustomSelect
              title="স্বেচ্ছাসেবক নির্বাচন"
              value={selectedVolunteerId}
              onChange={setVolId}
              options={volunteers.map((v) => ({
                value: v.id,
                label: `${v.name || v.email} (${v.role === "volunteer" ? "স্বেচ্ছাসেবক" : "ম্যানেজার"})`,
              }))}
            />
            <CustomSelect
              title="কাজের ধরন"
              value={taskType}
              onChange={(v) => setTaskType(v as VolunteerTaskType)}
              options={TASK_TYPE_OPTIONS}
            />
            <CustomSelect
              title="এলাকা"
              value={areaId}
              onChange={setAreaId}
              options={[
                { value: "", label: "সকল এলাকা" },
                ...areas.map((a) => ({ value: a.id, label: a.name })),
              ]}
            />
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="দায়িত্বের শিরোনাম (যেমন: মধ্য পাড়া স্লিপ বিতরণ)"
              className="bg-slate-50 border border-blue-100 rounded-xl px-3 py-2 text-xs"
            />
            <input
              value={wardName}
              onChange={(e) => setWardName(e.target.value)}
              placeholder="পাড়া / ওয়ার্ড (ঐচ্ছিক)"
              className="bg-slate-50 border border-blue-100 rounded-xl px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                value={targetCount}
                onChange={(e) => setTargetCount(e.target.value)}
                placeholder="লক্ষ্যমাত্রা"
                className="bg-slate-50 border border-blue-100 rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="bg-slate-50 border border-blue-100 rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="বিস্তারিত নির্দেশনা (ঐচ্ছিক)..."
              className="sm:col-span-2 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white py-2.5 rounded-xl text-xs font-bold cursor-pointer"
            >
              {submitting ? "যোগ হচ্ছে..." : "+ দায়িত্ব নির্ধারণ করুন"}
            </button>
          </form>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-extrabold text-slate-900">
          নির্ধারিত দায়িত্ব ও অগ্রগতি ({toBn(tasks.length)})
        </h2>
        {tasks.length === 0 ? (
          <div className="bg-white border border-blue-100 rounded-xl p-5 text-center text-xs text-slate-500">
            এখনো কোনো দায়িত্ব নির্ধারণ করা হয়নি।
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {tasks.map((t) => {
              const vol = userMap[t.volunteer_id];
              const pct =
                t.target_count > 0
                  ? Math.min(100, Math.round((t.completed_count / t.target_count) * 100))
                  : 0;
              return (
                <div
                  key={t.id}
                  className="bg-white border border-blue-100 rounded-xl p-3.5 shadow-xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                        {TASK_TYPE_LABELS[t.task_type] || "অন্যান্য"}
                      </span>
                      <p className="text-sm font-bold text-slate-900 mt-1">{t.title}</p>
                      <p className="text-[11px] text-slate-600">
                        দায়িত্বপ্রাপ্ত: <strong>{vol?.name || vol?.email || "-"}</strong>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        এলাকা: {(t.area_id && areaMap[t.area_id]) || "সকল"}
                        {t.ward_name ? ` • পাড়া: ${t.ward_name}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                          t.status === "completed"
                            ? "bg-blue-100 text-blue-800"
                            : t.status === "in_progress"
                            ? "bg-sky-100 text-sky-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {t.status === "completed"
                          ? "সম্পন্ন"
                          : t.status === "in_progress"
                          ? "চলমান"
                          : "অপেক্ষমাণ"}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(t.id)}
                        className="p-1 rounded bg-rose-50 text-rose-600 text-[10px] font-bold cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span>
                        {toBn(t.completed_count)} / {toBn(t.target_count)}
                      </span>
                      <span className="text-blue-700">{toBn(pct)}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  {t.volunteer_note && (
                    <p className="text-[11px] text-slate-600 bg-slate-50 rounded-lg p-2">
                      নোট: {t.volunteer_note}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {checkins.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-sm font-extrabold text-slate-900">
            সাম্প্রতিক স্বেচ্ছাসেবক দৈনিক রিপোর্ট ({toBn(checkins.length)})
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {checkins.slice(0, 9).map((c) => {
              const vol = userMap[c.volunteer_id];
              return (
                <div
                  key={c.id}
                  className="bg-white border border-blue-100 rounded-xl p-3 text-xs space-y-1"
                >
                  <p className="font-bold text-slate-900">
                    {vol?.name || vol?.email || "স্বেচ্ছাসেবক"}
                  </p>
                  <p className="text-[11px] font-semibold text-blue-700">
                    স্লিপ {toBn(c.slips_distributed)} • বাড়ি {toBn(c.houses_visited)} •
                    সহায়তা {toBn(c.voters_assisted)}
                  </p>
                  {c.note && <p className="text-[11px] text-slate-600">{c.note}</p>}
                  <p className="text-[10px] text-slate-400">{c.checkin_date}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}
      </>
      )}
    </div>
  );
}
