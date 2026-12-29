"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Entry {
  id: number;
  actor_id: string | null;
  action: string;
  target: string | null;
  created_at: string;
}

export default function ActivityLog({ userNames }: { userNames: Record<string, string> }) {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    supabase
      .from("activity_log")
      .select("id,actor_id,action,target,created_at")
      .order("id", { ascending: false })
      .limit(200)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError(error.message);
        setEntries((data as Entry[]) || []);
      });
    return () => { active = false; };
  }, []);

  return (
    <section className="space-y-3">
      <h1 className="text-base font-bold text-slate-900">কার্যকলাপ লগ</h1>
      {error && <p className="text-sm text-rose-600">লগ আনা যায়নি: {error}</p>}
      {!entries && <p className="text-sm text-slate-500">আনা হচ্ছে...</p>}
      {entries && !error && entries.length === 0 && <p className="text-sm text-slate-500">এখনো কোনো কার্যকলাপ নেই।</p>}
      {entries && entries.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {entries.map((e) => (
            <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-x-3 px-3 py-2 text-xs">
              <p className="text-slate-800">
                <span className="font-semibold">{(e.actor_id && userNames[e.actor_id]) || "সিস্টেম"}</span> {e.action}
                {e.target && <span className="text-slate-500"> • {e.target}</span>}
              </p>
              <time className="text-slate-400">{new Date(e.created_at).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" })}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
