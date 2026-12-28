"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export function TrackOpinionModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    tracking_code: string;
    status: string;
    admin_reply?: string | null;
  } | null>(null);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-2xl text-slate-900"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
              অভিযোগ ট্র্যাক করুন
            </p>
            <h3 className="text-lg font-black text-slate-900 mt-0.5">
              আপনার অভিযোগের অবস্থা দেখুন
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              আপনার নাম ও ২ সংখ্যার ট্র্যাকিং কোড দিন (যেমন: করিম-42)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!code.trim()) return;
            setLoading(true);
            setError("");
            setResult(null);
            try {
              const { data, error: rpcErr } = await supabase.rpc(
                "lookup_opinion_status",
                {
                  p_tracking_code: code.trim(),
                  p_phone: phone.trim() || null,
                }
              );
              if (rpcErr) throw rpcErr;
              if (!data?.found) {
                setError(
                  data?.phone_required
                    ? "সঠিক মোবাইল নম্বর দিন।"
                    : "এই ট্র্যাকিং নম্বরে কোনো অভিযোগ পাওয়া যায়নি।"
                );
              } else {
                setResult(data);
              }
            } catch (err: any) {
              setError(err?.message || "খোঁজা যায়নি, আবার চেষ্টা করুন।");
            } finally {
              setLoading(false);
            }
          }}
          className="space-y-2.5"
        >
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="ট্র্যাকিং কোড (যেমন: করিম-42)"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-emerald-600"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="মোবাইল নম্বর (যদি দিয়ে থাকেন)"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-emerald-600"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white py-2.5 rounded-xl font-bold text-xs sm:text-sm cursor-pointer transition"
          >
            {loading ? "খুঁজছে..." : "অবস্থা দেখুন"}
          </button>
        </form>

        {error && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
            {error}
          </p>
        )}

        {result && (
          <div className="bg-slate-50 border border-emerald-200 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-extrabold text-emerald-800 tracking-wider">
                {result.tracking_code}
              </span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                {result.status}
              </span>
            </div>
            {result.admin_reply ? (
              <p className="text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-3 whitespace-pre-line">
                {result.admin_reply}
              </p>
            ) : (
              <p className="text-xs text-slate-500">এখনও কোনো উত্তর যুক্ত হয়নি।</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
