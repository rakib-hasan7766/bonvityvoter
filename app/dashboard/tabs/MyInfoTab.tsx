"use client";

import React, { useState } from "react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { supabase } from "@/lib/supabase";
import { toBn } from "@/lib/voter-utils";

interface MyVoterMatch {
  id: string;
  name: string;
  voting_center: string;
  serial_no: string;
}

const CORRECTION_FIELD_OPTIONS = [
  { value: "name", label: "নাম" },
  { value: "father_husband_name", label: "পিতা / স্বামী" },
  { value: "mother_name", label: "মাতা" },
  { value: "occupation", label: "পেশা" },
  { value: "birth_date", label: "জন্ম তারিখ" },
  { value: "ward_name", label: "পাড়া" },
  { value: "address_full", label: "ঠিকানা" },
];

export function MyInfoTab({
  onSubmitCorrection,
}: {
  onSubmitCorrection: (
    voterId: string,
    field: string,
    correctValue: string,
    reason?: string
  ) => Promise<boolean>;
}) {
  const [name, setName] = useState("");
  const [parentName, setParentName] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState<MyVoterMatch[] | null>(null);

  const [editingVoterId, setEditingVoterId] = useState<string | null>(null);
  const [corrField, setCorrField] = useState("name");
  const [corrValue, setCorrValue] = useState("");
  const [corrReason, setCorrReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !parentName.trim() || !birthYear.trim()) return;
    setSearching(true);
    setError("");
    setMatches(null);
    setEditingVoterId(null);
    try {
      const { data, error: rpcErr } = await supabase.rpc(
        "find_my_voter_info",
        {
          p_name: name.trim(),
          p_parent_name: parentName.trim(),
          p_birth_year: birthYear.trim(),
        }
      );
      if (rpcErr) throw rpcErr;
      setMatches((data as MyVoterMatch[]) || []);
    } catch (err: any) {
      setError(err?.message || "খোঁজা যায়নি, আবার চেষ্টা করুন।");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-base font-bold text-slate-900">আমার ভোটার তথ্য</h1>
        <p className="text-[11px] text-slate-500">
          নাম, পিতা বা মাতার নাম এবং জন্মসাল দিলে সর্বোচ্চ ৩টি ফলাফল দেখাবে।
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3"
      >
        <div className="grid sm:grid-cols-3 gap-2.5">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="আপনার নাম"
            className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs sm:text-sm select-text"
          />
          <input
            required
            value={parentName}
            onChange={(e) => setParentName(e.target.value)}
            placeholder="পিতা বা মাতার নাম"
            className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs sm:text-sm select-text"
          />
          <input
            required
            value={birthYear}
            onChange={(e) => setBirthYear(e.target.value)}
            placeholder="জন্মসাল (যেমন: ১৯৯৯ বা 1999)"
            className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs sm:text-sm select-text"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-5 py-2.5 rounded-lg text-xs font-bold cursor-pointer"
        >
          {searching ? "খুঁজছে..." : "তথ্য খুঁজুন"}
        </button>
      </form>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-xs font-semibold">
          {error}
        </div>
      )}

      {matches !== null && matches.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
          প্রদত্ত তথ্যের সাথে মিল রেখে কোনো ভোটার পাওয়া যায়নি।
        </div>
      )}

      {matches && matches.length > 0 && (
        <div className="grid sm:grid-cols-3 gap-3">
          {matches.map((m) => (
            <div
              key={m.id}
              className="bg-white border border-emerald-200 rounded-xl p-3.5 shadow-sm space-y-2.5"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{m.name}</p>
                <p className="text-xs text-slate-600 mt-1">
                  <strong>ভোটকেন্দ্র:</strong> {m.voting_center}
                </p>
                <p className="text-xs text-emerald-700 font-bold mt-0.5">
                  ক্রমিক: #{toBn(m.serial_no)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingVoterId(editingVoterId === m.id ? null : m.id);
                  setCorrValue("");
                  setCorrReason("");
                }}
                className="w-full py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold cursor-pointer"
              >
                ভুল আছে? জানান
              </button>

              {editingVoterId === m.id && (
                <div className="border-t border-slate-100 pt-2.5 space-y-2">
                  <CustomSelect
                    title="কোন ঘরটি ভুল?"
                    value={corrField}
                    onChange={setCorrField}
                    options={CORRECTION_FIELD_OPTIONS}
                  />
                  <input
                    value={corrValue}
                    onChange={(e) => setCorrValue(e.target.value)}
                    placeholder="সঠিক তথ্য লিখুন..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs select-text"
                  />
                  <input
                    value={corrReason}
                    onChange={(e) => setCorrReason(e.target.value)}
                    placeholder="মন্তব্য (ঐচ্ছিক)"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs select-text"
                  />
                  <button
                    type="button"
                    disabled={submitting || !corrValue.trim()}
                    onClick={async () => {
                      setSubmitting(true);
                      const ok = await onSubmitCorrection(
                        m.id,
                        corrField,
                        corrValue,
                        corrReason
                      );
                      setSubmitting(false);
                      if (ok) {
                        setEditingVoterId(null);
                        setCorrValue("");
                        setCorrReason("");
                      }
                    }}
                    className="w-full bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white py-2 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    {submitting ? "পাঠানো হচ্ছে..." : "অনুরোধ পাঠান"}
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
