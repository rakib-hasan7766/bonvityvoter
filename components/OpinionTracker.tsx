"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Progress, PROGRESS_LABEL } from "@/lib/progress";

interface Result {
  progress: Progress;
  reply: string | null;
  created_at: string;
}

export default function OpinionTracker() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    setMessage("");
    setResult(null);
    const { data, error } = await supabase.rpc("track_opinion", { p_code: code.trim() });
    setLoading(false);
    if (error) return setMessage("এখন দেখা যাচ্ছে না, পরে আবার চেষ্টা করুন।");
    if (!data?.length) return setMessage("এই নম্বরে কোনো অভিযোগ পাওয়া যায়নি।");
    setResult(data[0] as Result);
  }

  return (
    <div className="mt-6 border-t border-white/10 pt-5 text-left">
      <p className="text-sm font-semibold text-white">আগের অভিযোগের অবস্থা দেখুন</p>
      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          maxLength={8}
          placeholder="ট্র্যাকিং নম্বর"
          aria-label="ট্র্যাকিং নম্বর"
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm uppercase text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
        />
        <button type="submit" disabled={loading} className="rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15 disabled:opacity-60">
          {loading ? "খোঁজা হচ্ছে" : "দেখুন"}
        </button>
      </form>
      {message && <p className="mt-3 text-sm text-amber-200">{message}</p>}
      {result && (
        <div className="mt-3 rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-slate-200">
          <p>অবস্থা: <span className="font-semibold text-emerald-300">{PROGRESS_LABEL[result.progress]}</span></p>
          <p className="mt-1 text-xs text-slate-400">জমার তারিখ: {new Date(result.created_at).toLocaleDateString("bn-BD")}</p>
          {result.reply && <p className="mt-2 whitespace-pre-line border-t border-white/10 pt-2">{result.reply}</p>}
        </div>
      )}
    </div>
  );
}
