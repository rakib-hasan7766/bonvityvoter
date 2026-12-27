"use client";

import { UserProfile, Voter } from "@/lib/dashboard-types";
import { toBn } from "@/lib/voter-utils";
import { formatDateTimeBn } from "../utils";

export function SlipLogModal({
  user,
  voters,
  areaMap,
  onClose,
  onSelectVoter,
}: {
  user?: UserProfile;
  voters: Voter[];
  areaMap: Record<string, string>;
  onClose: () => void;
  onSelectVoter: (v: Voter) => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[85vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-emerald-900 text-white p-4 flex justify-between items-center">
          <div>
            <h3 className="text-sm font-bold">
              {user?.name || user?.email || "ইউজার"} — স্লিপ লগ
            </h3>
            <p className="text-[11px] text-emerald-200">
              মোট {toBn(voters.length)} জন
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-white/15 rounded-lg text-xs"
          >
            ✕
          </button>
        </div>
        <div className="p-4 space-y-2">
          {voters.map((v) => (
            <div
              key={v.id}
              onClick={() => {
                onClose();
                onSelectVoter(v);
              }}
              className="bg-slate-50 hover:bg-emerald-50 border rounded-xl p-3 cursor-pointer"
            >
              <div className="flex justify-between">
                <p className="text-xs font-bold">
                  {v.name}{" "}
                  <span className="text-emerald-700">
                    (#{toBn(v.serial_no)})
                  </span>
                </p>
                <span className="text-[10px] bg-white border px-2 py-0.5 rounded">
                  {areaMap[v.area_id] || "-"}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                সময়: {formatDateTimeBn(v.slip_given_at)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
