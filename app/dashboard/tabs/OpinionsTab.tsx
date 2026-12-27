"use client";

import { useMemo, useState } from "react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { OpinionRow, UserProfile } from "@/lib/dashboard-types";
import { ROLE_LABELS, normalizeRole } from "@/lib/roles";
import { toBn } from "@/lib/voter-utils";
import { formatDateTimeBn } from "../utils";

function normalizeStatus(status?: string | null): "নতুন" | "চলছে" | "সমাধান" {
  if (status === "সমাধান") return "সমাধান";
  if (status === "চলছে" || status === "read") return "চলছে";
  return "নতুন";
}

function statusBadgeStyle(status: string): string {
  if (status === "সমাধান") return "bg-emerald-100 text-emerald-800";
  if (status === "চলছে") return "bg-sky-100 text-sky-800";
  return "bg-amber-100 text-amber-800";
}

export function OpinionsTab({
  opinions,
  isAdmin,
  currentUserId,
  staffUsers,
  userMap,
  canDelete,
  onMarkRead,
  onDelete,
  onUpdateTracking,
}: {
  opinions: OpinionRow[];
  isAdmin: boolean;
  currentUserId: string;
  staffUsers: UserProfile[];
  userMap: Record<string, UserProfile>;
  canDelete: boolean;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateTracking: (
    id: string,
    patch: {
      status?: "নতুন" | "চলছে" | "সমাধান";
      assigned_to?: string | null;
      admin_reply?: string;
    }
  ) => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [assignedFilter, setAssignedFilter] = useState<string>("all");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const visibleBase = useMemo(() => {
    if (isAdmin) return opinions;
    return opinions.filter((o) => o.assigned_to === currentUserId);
  }, [opinions, isAdmin, currentUserId]);

  const filtered = useMemo(() => {
    return visibleBase.filter((o) => {
      const st = normalizeStatus(o.status);
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (isAdmin && assignedFilter !== "all") {
        if (assignedFilter === "unassigned") {
          if (o.assigned_to) return false;
        } else if (o.assigned_to !== assignedFilter) {
          return false;
        }
      }
      return true;
    });
  }, [visibleBase, statusFilter, assignedFilter, isAdmin]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-base font-bold text-slate-900">
          {isAdmin ? "অভিযোগ ও মতামত" : "আমার দায়িত্বের অভিযোগ"} (
          {toBn(filtered.length)})
        </h1>
      </div>

      <div
        className={`bg-white border border-slate-200 rounded-xl p-3 grid ${
          isAdmin ? "sm:grid-cols-2" : "sm:grid-cols-1"
        } gap-2 shadow-sm`}
      >
        <CustomSelect
          title="স্ট্যাটাস ফিল্টার"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: "all", label: "সব স্ট্যাটাস" },
            { value: "নতুন", label: "নতুন" },
            { value: "চলছে", label: "চলছে" },
            { value: "সমাধান", label: "সমাধান" },
          ]}
        />
        {isAdmin && (
          <CustomSelect
            title="দায়িত্বপ্রাপ্ত ব্যক্তি"
            value={assignedFilter}
            onChange={setAssignedFilter}
            options={[
              { value: "all", label: "সবাই" },
              { value: "unassigned", label: "দায়িত্ব দেওয়া হয়নি" },
              ...staffUsers.map((u) => ({
                value: u.id,
                label: `${u.name || u.email || "স্টাফ"} (${
                  ROLE_LABELS[normalizeRole(u.role)]
                })`,
              })),
            ]}
          />
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-amber-200 rounded-xl p-6 text-center space-y-1.5 shadow-sm">
          <p className="text-sm font-bold text-slate-800">
            {isAdmin
              ? "এই ফিল্টারে কোনো অভিযোগ বা মতামত নেই"
              : "আপনার দায়িত্বে কোনো অভিযোগ নেই"}
          </p>
          <p className="text-xs text-slate-500">
            {isAdmin
              ? "হোম পেজ থেকে কেউ মতামত বা অভিযোগ পাঠালে এখানে দেখাবে।"
              : "অ্যাডমিন কোনো অভিযোগের দায়িত্ব দিলে এখানে দেখাবে।"}
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {filtered.map((op) => {
            const st = normalizeStatus(op.status);
            const assignee = op.assigned_to ? userMap[op.assigned_to] : undefined;
            const draftReply =
              replyDrafts[op.id] !== undefined
                ? replyDrafts[op.id]
                : op.admin_reply || "";

            return (
              <div
                key={op.id}
                className={`bg-white rounded-xl p-3.5 shadow-sm border ${
                  !op.is_read ? "border-amber-400" : "border-slate-200"
                } space-y-3`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold">{op.name}</p>
                      {op.tracking_code && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 text-white font-bold tracking-wider">
                          {op.tracking_code}
                        </span>
                      )}
                      {op.phone && (
                        <span className="text-[11px] text-slate-500">
                          📞 {op.phone}
                        </span>
                      )}
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold ${statusBadgeStyle(
                          st
                        )}`}
                      >
                        {st}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 mt-1.5 whitespace-pre-line select-text">
                      {op.message}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1.5">
                      {formatDateTimeBn(op.created_at)}
                      {assignee
                        ? ` • দায়িত্ব: ${assignee.name || assignee.email}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    {!op.is_read && (
                      <button
                        type="button"
                        onClick={() => onMarkRead(op.id)}
                        className="text-[11px] bg-emerald-600 text-white px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer"
                      >
                        পঠিত
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(op.id)}
                        className="text-[11px] bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer"
                      >
                        ডিলিট
                      </button>
                    )}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-2.5 space-y-2">
                  <div
                    className={`grid ${
                      isAdmin ? "grid-cols-2" : "grid-cols-1"
                    } gap-2`}
                  >
                    <CustomSelect
                      title="স্ট্যাটাস"
                      value={st}
                      onChange={async (val) => {
                        setSavingId(op.id);
                        await onUpdateTracking(op.id, {
                          status: val as "নতুন" | "চলছে" | "সমাধান",
                        });
                        setSavingId(null);
                      }}
                      options={[
                        { value: "নতুন", label: "নতুন" },
                        { value: "চলছে", label: "চলছে" },
                        { value: "সমাধান", label: "সমাধান" },
                      ]}
                    />
                    {isAdmin && (
                      <CustomSelect
                        title="দায়িত্ব দিন"
                        value={op.assigned_to || ""}
                        onChange={async (val) => {
                          setSavingId(op.id);
                          await onUpdateTracking(op.id, {
                            assigned_to: val || null,
                          });
                          setSavingId(null);
                        }}
                        options={[
                          { value: "", label: "দায়িত্ব দেওয়া হয়নি" },
                          ...staffUsers.map((u) => ({
                            value: u.id,
                            label: `${u.name || u.email || "স্টাফ"} (${
                              ROLE_LABELS[normalizeRole(u.role)]
                            })`,
                          })),
                        ]}
                      />
                    )}
                  </div>

                  {isAdmin ? (
                    <div className="flex gap-2">
                      <input
                        value={draftReply}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [op.id]: e.target.value,
                          }))
                        }
                        placeholder="অভিযোগকারীর জন্য উত্তর লিখুন..."
                        className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs select-text"
                      />
                      <button
                        type="button"
                        disabled={savingId === op.id}
                        onClick={async () => {
                          setSavingId(op.id);
                          await onUpdateTracking(op.id, {
                            admin_reply: draftReply,
                          });
                          setSavingId(null);
                        }}
                        className="bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer shrink-0"
                      >
                        {savingId === op.id ? "..." : "উত্তর সেভ"}
                      </button>
                    </div>
                  ) : (
                    op.admin_reply && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-700">
                        <strong className="text-slate-900">উত্তর:</strong>{" "}
                        {op.admin_reply}
                      </div>
                    )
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
