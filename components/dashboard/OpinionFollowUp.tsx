"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Progress, PROGRESS_LABEL } from "@/lib/progress";

interface Props {
  id: string;
  trackingCode?: string;
  progress?: Progress;
  reply?: string | null;
  canEdit: boolean;
  onSaved: (progress: Progress, reply: string | null) => void;
  onError: (message: string) => void;
}

export default function OpinionFollowUp({ id, trackingCode, progress = "new", reply, canEdit, onSaved, onError }: Props) {
  const [nextProgress, setNextProgress] = useState<Progress>(progress);
  const [nextReply, setNextReply] = useState(reply || "");
  const [saving, setSaving] = useState(false);
  const changed = nextProgress !== progress || nextReply.trim() !== (reply || "");

  async function save() {
    setSaving(true);
    const value = nextReply.trim() || null;
    const { data, error } = await supabase
      .from("opinions")
      .update({ progress: nextProgress, reply: value })
      .eq("id", id)
      .select("id");
    setSaving(false);
    if (error || !data?.length) return onError("সেভ হয়নি" + (error ? `: ${error.message}` : ""));
    onSaved(nextProgress, value);
  }

  return (
    <div className="mt-2 space-y-2 border-t border-slate-100 pt-2">
      <p className="text-[11px] text-slate-500">
        ট্র্যাকিং নম্বর: <span className="select-text font-mono font-semibold text-slate-700">{trackingCode || "-"}</span>
        {!canEdit && <> • {PROGRESS_LABEL[progress]}</>}
      </p>
      {!canEdit && reply && <p className="whitespace-pre-line text-xs text-slate-600">উত্তর: {reply}</p>}
      {canEdit && (
        <>
          <select
            value={nextProgress}
            onChange={(e) => setNextProgress(e.target.value as Progress)}
            aria-label="অভিযোগের অবস্থা"
            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
          >
            {Object.entries(PROGRESS_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <textarea
            rows={2}
            value={nextReply}
            onChange={(e) => setNextReply(e.target.value)}
            placeholder="উত্তর (ট্র্যাকিং নম্বর যার কাছে আছে, তিনি দেখবেন)"
            className="w-full select-text rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
          />
          {changed && (
            <button type="button" onClick={save} disabled={saving} className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">
              {saving ? "সেভ হচ্ছে" : "সেভ করুন"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
