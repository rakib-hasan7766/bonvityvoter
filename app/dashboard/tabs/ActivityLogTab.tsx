"use client";

import { useMemo, useState } from "react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { ActivityLogRow, UserProfile } from "@/lib/dashboard-types";
import { toBn } from "@/lib/voter-utils";
import { formatDateTimeBn } from "../utils";

const ACTION_LABELS: Record<string, { label: string; style: string }> = {
  slip_given: { label: "স্লিপ দিয়েছেন", style: "bg-blue-100 text-blue-800" },
  slip_removed: { label: "স্লিপ সরিয়েছেন", style: "bg-amber-100 text-amber-800" },
  role_change: { label: "রোল পরিবর্তন", style: "bg-purple-100 text-purple-800" },
  soft_delete: { label: "সফট ডিলিট", style: "bg-rose-100 text-rose-800" },
  delete: { label: "ডিলিট", style: "bg-rose-100 text-rose-800" },
  restore: { label: "পুনরুদ্ধার", style: "bg-blue-100 text-blue-800" },
  insert: { label: "নতুন যোগ", style: "bg-sky-100 text-sky-800" },
  update: { label: "আপডেট", style: "bg-slate-100 text-slate-700" },
  star: { label: "স্টার মার্ক", style: "bg-amber-100 text-amber-800" },
  unstar: { label: "স্টার সরানো", style: "bg-slate-100 text-slate-700" },
  search: { label: "সার্চ", style: "bg-indigo-100 text-indigo-800" },
  card_open: { label: "কার্ড দেখা", style: "bg-cyan-100 text-cyan-800" },
};

const ENTITY_LABELS: Record<string, string> = {
  voters: "ভোটার",
  users: "ইউজার",
  areas: "এলাকা",
  uploads: "আপলোড",
  opinions: "অভিযোগ",
};

function formatDetails(row: ActivityLogRow): string {
  const d = row.details || {};
  const parts: string[] = [];
  if (d.name) parts.push(String(d.name));
  if (d.serial_no) parts.push(`#${toBn(d.serial_no)}`);
  if (d.filename) parts.push(String(d.filename));
  if (d.tracking_code) parts.push(String(d.tracking_code));
  if (d.old_role && d.new_role) parts.push(`${d.old_role} → ${d.new_role}`);
  if (d.status) parts.push(`স্ট্যাটাস: ${d.status}`);
  if (d.query) parts.push(`"${d.query}"`);
  if (parts.length === 0 && row.entity_id) {
    parts.push(row.entity_id.slice(0, 8));
  }
  return parts.join(" • ");
}

function getDhakaDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function ActivityLogTab({
  logs,
  allUsers,
  userMap,
  refreshing,
  onRefresh,
  isSuperAdmin = false,
  onDeleteLog,
  onDeleteAllLogs,
}: {
  logs: ActivityLogRow[];
  allUsers: UserProfile[];
  userMap: Record<string, UserProfile>;
  refreshing: boolean;
  onRefresh: () => void;
  isSuperAdmin?: boolean;
  onDeleteLog?: (logId: string) => void;
  onDeleteAllLogs?: () => void;
}) {
  const [actorFilter, setActorFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      if (actorFilter !== "all" && l.actor !== actorFilter) return false;
      if (actionFilter !== "all" && l.action !== actionFilter) return false;
      if (dateFilter && getDhakaDate(l.created_at) !== dateFilter) return false;
      return true;
    });
  }, [logs, actorFilter, actionFilter, dateFilter]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-base font-bold text-slate-900">
            কার্যকলাপ লগ ({toBn(filteredLogs.length)})
          </h1>
          <p className="text-[11px] text-slate-500">
            {isSuperAdmin
              ? "সব পরিবর্তন স্বয়ংক্রিয়ভাবে সংরক্ষিত হয় — কেবল সুপার এডমিন লগ মুছতে পারবেন।"
              : "সব পরিবর্তন ডাটাবেস ট্রিগার থেকে স্বয়ংক্রিয়ভাবে সংরক্ষিত হয় — কেউ বদল বা মুছতে পারবে না।"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isSuperAdmin && onDeleteAllLogs && logs.length > 0 && (
            <button
              type="button"
              onClick={onDeleteAllLogs}
              className="inline-flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 px-3 py-2 rounded-lg text-xs font-bold cursor-pointer transition"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14" />
              </svg>
              <span>সব লগ মুছুন</span>
            </button>
          )}
          <button
            type="button"
            disabled={refreshing}
            onClick={onRefresh}
            className="bg-blue-700 hover:bg-slate-800 disabled:opacity-50 text-white px-3 py-2 rounded-lg text-xs font-bold cursor-pointer"
          >
            {refreshing ? "লোড হচ্ছে..." : "রিফ্রেশ"}
          </button>
        </div>
      </div>

      <div className="bg-white border border-blue-100 rounded-xl p-3 grid sm:grid-cols-3 gap-2 shadow-sm">
        <CustomSelect
          title="ব্যক্তি"
          value={actorFilter}
          onChange={setActorFilter}
          options={[
            { value: "all", label: "সব ব্যক্তি" },
            ...allUsers.map((u) => ({
              value: u.id,
              label: u.name || u.email || "ইউজার",
            })),
          ]}
        />
        <CustomSelect
          title="কাজের ধরন"
          value={actionFilter}
          onChange={setActionFilter}
          options={[
            { value: "all", label: "সব কাজ" },
            { value: "slip_given", label: "স্লিপ দিয়েছেন" },
            { value: "slip_removed", label: "স্লিপ সরিয়েছেন" },
            { value: "role_change", label: "রোল পরিবর্তন" },
            { value: "insert", label: "নতুন যোগ" },
            { value: "update", label: "আপডেট" },
            { value: "soft_delete", label: "সফট ডিলিট" },
            { value: "delete", label: "ডিলিট" },
            { value: "restore", label: "পুনরুদ্ধার" },
            { value: "search", label: "সার্চ" },
            { value: "card_open", label: "কার্ড দেখা" },
          ]}
        />
        <div className="flex gap-1.5">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter("")}
              className="px-2.5 py-2 bg-slate-100 border border-slate-300 rounded-lg text-xs font-bold cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <div className="bg-white border border-blue-100 rounded-xl p-6 text-center text-xs text-slate-500">
          এই ফিল্টারে কোনো কার্যকলাপ লগ পাওয়া যায়নি।
        </div>
      ) : (
        <div className="bg-white border border-blue-100 rounded-xl divide-y divide-slate-100 shadow-sm">
          {filteredLogs.map((row) => {
            const actor = row.actor ? userMap[row.actor] : undefined;
            const meta = ACTION_LABELS[row.action] || {
              label: row.action,
              style: "bg-slate-100 text-slate-700",
            };
            const entityLabel = ENTITY_LABELS[row.entity] || row.entity;
            const detailText = formatDetails(row);

            return (
              <div
                key={row.id}
                className="p-3 flex items-start justify-between gap-3 flex-wrap"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${meta.style}`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {entityLabel}
                    </span>
                    <span className="text-xs font-bold text-slate-900">
                      {actor?.name || actor?.email || "সিস্টেম"}
                    </span>
                  </div>
                  {detailText && (
                    <p className="text-xs text-slate-600 break-words">
                      {detailText}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] text-slate-400">
                    {formatDateTimeBn(row.created_at)}
                  </span>
                  {isSuperAdmin && onDeleteLog && (
                    <button
                      type="button"
                      onClick={() => onDeleteLog(row.id)}
                      title="লগ ডিলিট করুন"
                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 cursor-pointer transition"
                    >
                      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
