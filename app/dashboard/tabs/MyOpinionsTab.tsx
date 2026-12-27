"use client";

import { OpinionRow } from "@/lib/dashboard-types";
import { toBn } from "@/lib/voter-utils";
import { formatDateTimeBn } from "../utils";

function statusBadgeStyle(status: string): string {
  if (status === "সমাধান") return "bg-emerald-100 text-emerald-800";
  if (status === "চলছে" || status === "read") return "bg-sky-100 text-sky-800";
  return "bg-amber-100 text-amber-800";
}

function statusLabel(status?: string | null): string {
  if (status === "সমাধান") return "সমাধান";
  if (status === "চলছে" || status === "read") return "চলছে";
  return "নতুন";
}

export function MyOpinionsTab({ opinions }: { opinions: OpinionRow[] }) {
  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-base font-bold text-slate-900">
          আমার অভিযোগ ({toBn(opinions.length)})
        </h1>
        <p className="text-[11px] text-slate-500">
          লগইন অবস্থায় পাঠানো আপনার অভিযোগগুলোর বর্তমান অবস্থা ও উত্তর।
        </p>
      </div>

      {opinions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-1 shadow-sm">
          <p className="text-sm font-bold text-slate-800">
            আপনার কোনো অভিযোগ নেই
          </p>
          <p className="text-xs text-slate-500">
            হোম পেজ থেকে লগইন অবস্থায় অভিযোগ পাঠালে এখানে দেখাবে।
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {opinions.map((op) => {
            const label = statusLabel(op.status);
            return (
              <div
                key={op.id}
                className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  {op.tracking_code ? (
                    <span className="text-[11px] font-extrabold bg-slate-900 text-white px-2.5 py-0.5 rounded tracking-wider">
                      {op.tracking_code}
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-slate-500">
                      অভিযোগ
                    </span>
                  )}
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${statusBadgeStyle(
                      label
                    )}`}
                  >
                    {label}
                  </span>
                </div>
                <p className="text-xs text-slate-800 whitespace-pre-line select-text">
                  {op.message}
                </p>
                {op.admin_reply ? (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                    <p className="text-[10px] font-bold text-emerald-800">
                      প্রার্থীর পক্ষ থেকে উত্তর:
                    </p>
                    <p className="text-xs text-emerald-950 mt-0.5 whitespace-pre-line">
                      {op.admin_reply}
                    </p>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    এখনও কোনো উত্তর যুক্ত হয়নি।
                  </p>
                )}
                <p className="text-[10px] text-slate-400">
                  পাঠানো: {formatDateTimeBn(op.created_at)}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
