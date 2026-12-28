"use client";

import { VolunteerApplicationRow } from "@/lib/dashboard-types";
import { toBn } from "@/lib/voter-utils";
import { formatDateTimeBn } from "../utils";

export function VolunteersTab({
  applications,
  areaMap,
  onReview,
}: {
  applications: VolunteerApplicationRow[];
  areaMap: Record<string, string>;
  onReview: (id: string, approve: boolean) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-base font-bold text-slate-900">
          স্বেচ্ছাসেবক আবেদন ({toBn(applications.length)})
        </h1>
        <p className="text-[11px] text-slate-500">
          লগইন অবস্থায় আবেদন করলে অনুমোদনের সাথে সাথেই তিনি ম্যানেজার ও
          নির্বাচিত এলাকার দায়িত্ব পাবেন।
        </p>
      </div>

      {applications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
          বর্তমানে কোনো স্বেচ্ছাসেবক আবেদন নেই।
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {applications.map((app) => (
            <div
              key={app.id}
              className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">{app.name}</p>
                  <p className="text-xs text-emerald-700 font-semibold">
                    📞 {app.phone}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    এলাকা: {(app.area_id && areaMap[app.area_id]) || "নির্ধারিত নয়"}
                    {app.ward_name ? ` • পাড়া: ${app.ward_name}` : ""}
                  </p>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                    app.status === "approved"
                      ? "bg-emerald-100 text-emerald-800"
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
                {app.user_id ? " • রেজিস্টার্ড ইউজার" : " • লগইন ছাড়া আবেদন"}
              </p>
              {app.status === "pending" && (
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onReview(app.id, true)}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-xs font-bold cursor-pointer"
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
          ))}
        </div>
      )}
    </div>
  );
}
