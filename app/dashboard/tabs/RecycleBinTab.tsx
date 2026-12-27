"use client";

import { DeleteBatchRow, UserProfile } from "@/lib/dashboard-types";
import { toBn } from "@/lib/voter-utils";
import { formatDateTimeBn } from "../utils";

function batchTypeLabel(type: string): string {
  switch (type) {
    case "all_data":
      return "All Data";
    case "area":
      return "এলাকা";
    case "upload":
      return "আপলোড";
    default:
      return "ভোটার";
  }
}

function daysRemaining(expiresAt: string): number {
  const diff = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function RecycleBinTab({
  batches,
  userMap,
  isSuperAdmin,
  busyBatchId,
  purgingExpired,
  onRestore,
  onPurge,
  onPurgeExpired,
}: {
  batches: DeleteBatchRow[];
  userMap: Record<string, UserProfile>;
  isSuperAdmin: boolean;
  busyBatchId: string | null;
  purgingExpired: boolean;
  onRestore: (batch: DeleteBatchRow) => void;
  onPurge: (batch: DeleteBatchRow) => void;
  onPurgeExpired: () => void;
}) {
  const activeBatches = batches.filter((b) => !b.restored_at);
  const restoredBatches = batches.filter((b) => Boolean(b.restored_at));
  const expiredCount = activeBatches.filter(
    (b) => daysRemaining(b.expires_at) === 0
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-base font-bold text-slate-900">
            রিসাইকেল বিন ({toBn(activeBatches.length)})
          </h1>
          <p className="text-[11px] text-slate-500">
            ডিলিট করা এলাকা, আপলোড বা All Data ৩০ দিন পর্যন্ত এখান থেকে এক
            ক্লিকে ফেরানো যাবে।
          </p>
        </div>
        {expiredCount > 0 && (
          <button
            type="button"
            disabled={purgingExpired}
            onClick={onPurgeExpired}
            className="bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white px-3 py-2 rounded-lg text-xs font-bold cursor-pointer"
          >
            {purgingExpired
              ? "পরিষ্কার হচ্ছে..."
              : `মেয়াদোত্তীর্ণ মুছুন (${toBn(expiredCount)})`}
          </button>
        )}
      </div>

      {activeBatches.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-1 shadow-sm">
          <p className="text-sm font-bold text-slate-800">
            রিসাইকেল বিন খালি
          </p>
          <p className="text-xs text-slate-500">
            কোনো এলাকা, আপলোড বা ডেটা ডিলিট করলে এখানে জমা হবে।
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {activeBatches.map((b) => {
            const actor = b.deleted_by ? userMap[b.deleted_by] : undefined;
            const days = daysRemaining(b.expires_at);
            const restricted = b.batch_type === "all_data" && !isSuperAdmin;
            const busy = busyBatchId === b.id;

            return (
              <div
                key={b.id}
                className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                          b.batch_type === "all_data"
                            ? "bg-rose-100 text-rose-800"
                            : b.batch_type === "area"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-sky-100 text-sky-800"
                        }`}
                      >
                        {batchTypeLabel(b.batch_type)}
                      </span>
                      <span className="text-[10px] text-slate-500 font-semibold">
                        {days > 0
                          ? `আর ${toBn(days)} দিন বাকি`
                          : "মেয়াদ শেষ"}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 mt-1 break-words">
                      {b.label}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      ডিলিট করেছেন: {actor?.name || actor?.email || "অ্যাডমিন"} •{" "}
                      {formatDateTimeBn(b.deleted_at)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-600">
                  <span className="bg-slate-100 px-2 py-0.5 rounded">
                    ভোটার: {toBn(b.voter_count)}
                  </span>
                  {b.upload_count > 0 && (
                    <span className="bg-slate-100 px-2 py-0.5 rounded">
                      আপলোড: {toBn(b.upload_count)}
                    </span>
                  )}
                  {b.area_count > 0 && (
                    <span className="bg-slate-100 px-2 py-0.5 rounded">
                      এলাকা: {toBn(b.area_count)}
                    </span>
                  )}
                  {b.opinion_count > 0 && (
                    <span className="bg-slate-100 px-2 py-0.5 rounded">
                      অভিযোগ: {toBn(b.opinion_count)}
                    </span>
                  )}
                  {b.request_count > 0 && (
                    <span className="bg-slate-100 px-2 py-0.5 rounded">
                      রিকোয়েস্ট: {toBn(b.request_count)}
                    </span>
                  )}
                </div>

                {restricted ? (
                  <p className="text-[11px] text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                    All Data Delete শুধু সুপার অ্যাডমিন ফেরাতে বা স্থায়ীভাবে
                    মুছতে পারবেন।
                  </p>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onRestore(b)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2 rounded-lg text-xs font-bold cursor-pointer"
                    >
                      {busy ? "কাজ চলছে..." : "ফেরত আনুন"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onPurge(b)}
                      className="px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      স্থায়ী ডিলিট
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {restoredBatches.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2">
          <p className="text-xs font-bold text-slate-700">
            সম্প্রতি ফেরত আনা হয়েছে ({toBn(restoredBatches.length)})
          </p>
          <div className="space-y-1.5">
            {restoredBatches.slice(0, 10).map((b) => {
              const restorer = b.restored_by
                ? userMap[b.restored_by]
                : undefined;
              return (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 text-[11px] bg-emerald-50/60 border border-emerald-200 rounded-lg px-3 py-2"
                >
                  <span className="font-semibold text-slate-800 truncate">
                    {b.label} ({toBn(b.voter_count)} ভোটার)
                  </span>
                  <span className="text-emerald-800 shrink-0">
                    ফেরত: {restorer?.name || restorer?.email || "অ্যাডমিন"} •{" "}
                    {formatDateTimeBn(b.restored_at)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
