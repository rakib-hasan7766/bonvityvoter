"use client";

import { OpinionRow } from "@/lib/dashboard-types";
import { toBn } from "@/lib/voter-utils";
import { formatDateTimeBn } from "../utils";

export function OpinionsTab({
  opinions,
  canDelete,
  onMarkRead,
  onDelete,
}: {
  opinions: OpinionRow[];
  canDelete: boolean;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="space-y-3">
      <h1 className="text-base font-bold text-slate-900">
        অভিযোগ ও মতামত ({toBn(opinions.length)})
      </h1>
      {opinions.length === 0 ? (
        <div className="bg-white border border-amber-200 rounded-xl p-6 text-center space-y-1.5 shadow-sm">
          <p className="text-sm font-bold text-slate-800">
            বর্তমানে কোনো অভিযোগ বা মতামত নেই
          </p>
          <p className="text-xs text-slate-500">
            হোম পেজ থেকে কেউ মতামত বা অভিযোগ পাঠালে এখানে দেখাবে।
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {opinions.map((op) => (
            <div
              key={op.id}
              className={`bg-white rounded-xl p-3.5 shadow-sm border ${
                op.status !== "read" ? "border-amber-400" : "border-slate-200"
              } flex items-start justify-between gap-2`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-bold">{op.name}</p>
                  {op.phone && (
                    <span className="text-[11px] text-slate-500">
                      📞 {op.phone}
                    </span>
                  )}
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                      op.status !== "read"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {op.status !== "read" ? "নতুন" : "পঠিত"}
                  </span>
                </div>
                <p className="text-xs text-slate-700 mt-1.5 whitespace-pre-line select-text">
                  {op.message}
                </p>
                <p className="text-[10px] text-slate-400 mt-1.5">
                  {formatDateTimeBn(op.created_at)}
                </p>
              </div>
              <div className="flex gap-1.5 shrink-0">
                {op.status !== "read" && (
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
          ))}
        </div>
      )}
    </div>
  );
}
