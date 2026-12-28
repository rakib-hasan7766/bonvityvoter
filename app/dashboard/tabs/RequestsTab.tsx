"use client";

import { DeleteRequestRow, UserProfile, Voter } from "@/lib/dashboard-types";
import { toBn } from "@/lib/voter-utils";

const FIELD_LABELS: Record<string, string> = {
  name: "নাম",
  father_husband_name: "পিতা / স্বামী",
  mother_name: "মাতা",
  occupation: "পেশা",
  birth_date: "জন্ম তারিখ",
  ward_name: "পাড়া",
  address_full: "ঠিকানা",
};

export function RequestsTab({
  requests,
  voterMap,
  userMap,
  onHandleRequest,
  onDeleteRequest,
}: {
  requests: DeleteRequestRow[];
  voterMap: Record<string, Voter>;
  userMap: Record<string, UserProfile>;
  onHandleRequest: (req: DeleteRequestRow, approve: boolean) => void;
  onDeleteRequest: (reqId: string) => void;
}) {
  return (
    <div className="space-y-3">
      <h1 className="text-base font-bold text-slate-900">
        রিকোয়েস্ট ({toBn(requests.length)})
      </h1>
      {requests.length === 0 ? (
        <div className="bg-white border border-amber-200 rounded-xl p-6 text-center space-y-1.5 shadow-sm">
          <p className="text-sm font-bold text-slate-800">
            বর্তমানে কোনো পেন্ডিং বা পুরোনো রিকোয়েস্ট নেই
          </p>
          <p className="text-xs text-slate-500">
            ম্যানেজার বা ইউজাররা ডিলিট, জন্ম তারিখ অথবা তথ্য সংশোধনের অনুরোধ
            করলে এখানে দেখাবে।
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {requests.map((req) => {
            const v = voterMap[req.voter_id];
            const requester = userMap[req.requested_by];
            const isCorrection = req.request_type === "correction";
            const isDob = req.request_type === "dob_view";
            const fieldLabel = req.correction_field
              ? FIELD_LABELS[req.correction_field] || req.correction_field
              : "";
            const currentVal =
              v && req.correction_field
                ? String((v as any)[req.correction_field] || "-")
                : "-";

            return (
              <div
                key={req.id}
                className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm space-y-2"
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        isDob
                          ? "bg-sky-100 text-sky-800"
                          : isCorrection
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {isDob
                        ? "জন্ম তারিখ অনুমতি"
                        : isCorrection
                        ? "তথ্য সংশোধন"
                        : "ডিলিট রিকোয়েস্ট"}
                    </span>
                    <p className="text-[11px] text-slate-500 mt-1">
                      ভোটার:{" "}
                      {v
                        ? `${v.name} (#${toBn(v.serial_no)})`
                        : req.voter_id.slice(0, 8)}
                    </p>
                    {requester && (
                      <p className="text-[10px] text-slate-400">
                        ইউজার: {requester.name || requester.email}
                      </p>
                    )}
                    {isCorrection && req.correction_field && (
                      <div className="mt-1.5 bg-amber-50 border border-amber-200 rounded-lg p-2 text-xs space-y-0.5">
                        <p>
                          <strong>ঘর:</strong> {fieldLabel}
                        </p>
                        <p className="text-slate-500">
                          <strong>আগের তথ্য:</strong> {currentVal}
                        </p>
                        <p className="text-emerald-800 font-bold">
                          <strong>নতুন সঠিক তথ্য:</strong>{" "}
                          {req.correction_value}
                        </p>
                      </div>
                    )}
                    <p className="text-sm text-slate-800 mt-1">{req.reason}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] px-2 py-0.5 rounded border bg-slate-50">
                      {req.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteRequest(req.id)}
                      className="text-[10px] bg-rose-50 text-rose-600 border border-rose-200 px-2 py-1 rounded font-semibold cursor-pointer"
                    >
                      ডিলিট
                    </button>
                  </div>
                </div>
                {req.status === "pending" && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => onHandleRequest(req, true)}
                      className="flex-1 bg-emerald-600 text-white py-2 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      অনুমোদন
                    </button>
                    <button
                      onClick={() => onHandleRequest(req, false)}
                      className="flex-1 bg-slate-100 text-slate-700 border py-2 rounded-lg text-xs font-semibold cursor-pointer"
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
    </div>
  );
}
