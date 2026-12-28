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
    <div className="space-y-4">
      {requests.length === 0 ? (
        <div className="bg-white border border-blue-100 rounded-2xl p-8 text-center space-y-1.5 shadow-xs">
          <p className="text-sm font-bold text-slate-800">
            বর্তমানে কোনো পেন্ডিং বা পুরোনো রিকোয়েস্ট নেই
          </p>
          <p className="text-xs text-slate-500">
            ম্যানেজার বা ইউজাররা ডিলিট, জন্ম তারিখ অথবা তথ্য সংশোধনের অনুরোধ
            করলে এখানে দেখাবে।
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3.5">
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
            const statusLabel =
              req.status === "approved"
                ? "অনুমোদিত"
                : req.status === "rejected"
                ? "বাতিল"
                : "অপেক্ষমাণ";
            const statusCls =
              req.status === "approved"
                ? "bg-blue-50 text-blue-700 border-blue-200"
                : req.status === "rejected"
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : "bg-sky-50 text-sky-700 border-sky-200";

            return (
              <div
                key={req.id}
                className="bg-white border border-blue-100 rounded-2xl p-4 shadow-xs space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <span
                        className={`inline-block text-[10px] px-2.5 py-0.5 rounded-full font-bold border ${
                          isDob
                            ? "bg-sky-50 text-sky-700 border-sky-200"
                            : isCorrection
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        {isDob
                          ? "জন্ম তারিখ অনুমতি"
                          : isCorrection
                          ? "তথ্য সংশোধন"
                          : "ডিলিট রিকোয়েস্ট"}
                      </span>
                      <p className="text-xs font-bold text-slate-800 mt-1.5">
                        ভোটার:{" "}
                        {v
                          ? `${v.name} (#${toBn(v.serial_no)})`
                          : req.voter_id.slice(0, 8)}
                      </p>
                      {requester && (
                        <p className="text-[11px] text-slate-500">
                          অনুরোধকারী: {requester.name || requester.email}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`text-[10px] px-2.5 py-0.5 rounded-full border font-bold ${statusCls}`}>
                        {statusLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteRequest(req.id)}
                        className="text-[10px] bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 px-2.5 py-0.5 rounded-full font-bold cursor-pointer transition"
                      >
                        ডিলিট
                      </button>
                    </div>
                  </div>
                  {isCorrection && req.correction_field && (
                    <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-2.5 text-xs space-y-1">
                      <p className="text-slate-700">
                        <strong className="text-slate-900">ঘর:</strong> {fieldLabel}
                      </p>
                      <p className="text-slate-500">
                        <strong>আগের তথ্য:</strong> {currentVal}
                      </p>
                      <p className="text-blue-700 font-bold">
                        <strong>নতুন সঠিক তথ্য:</strong>{" "}
                        {req.correction_value}
                      </p>
                    </div>
                  )}
                  {req.reason && (
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
                      {req.reason}
                    </p>
                  )}
                </div>
                {req.status === "pending" && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => onHandleRequest(req, true)}
                      className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-xs font-semibold cursor-pointer"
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
