"use client";

import { useState } from "react";
import { SearchIcon } from "@/components/ui/Icons";

interface VoterSearchMatch {
  name: string;
  voting_center: string;
  serial_no: string;
}

interface VoterSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function VoterSearchModal({ open, onClose }: VoterSearchModalProps) {
  const [name, setName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [motherName, setMotherName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState<VoterSearchMatch[] | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !fatherName.trim() || !motherName.trim()) {
      setError("ভোটারের নাম, পিতার নাম এবং মাতার নাম তিনটিই লিখুন।");
      return;
    }

    setLoading(true);
    setError("");
    setMatches(null);

    try {
      const res = await fetch("/api/public/voter-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          fatherName: fatherName.trim(),
          motherName: motherName.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error || "খোঁজা যায়নি, আবার চেষ্টা করুন।");
      }
      setMatches(Array.isArray(json.matches) ? json.matches : []);
    } catch (err: any) {
      setError(err?.message || "খোঁজা যায়নি, আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[130] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white border border-blue-200 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-blue-50 to-sky-50 border-b border-blue-100 flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-blue-700 font-bold text-[11px] tracking-wider uppercase">
              <SearchIcon className="w-3.5 h-3.5" />
              লগইন ছাড়াই
            </span>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-0.5">
              আপনার <span className="grad-text">ভোটকেন্দ্র ও ক্রমিক</span> খুঁজুন
            </h2>
            <p className="text-[11px] text-slate-600 mt-0.5">
              নাম, পিতার নাম এবং মাতার নাম দিলেই আপনার ভোটকেন্দ্র ও ক্রমিক নম্বর বের হবে।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold shrink-0 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                আপনার নাম *
              </label>
              <input
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ভোটারের পূর্ণ নাম লিখুন"
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-3.5 py-2.5 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  পিতার নাম *
                </label>
                <input
                  required
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  placeholder="পিতার নাম লিখুন"
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-3.5 py-2.5 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  মাতার নাম *
                </label>
                <input
                  required
                  value={motherName}
                  onChange={(e) => setMotherName(e.target.value)}
                  placeholder="মাতার নাম লিখুন"
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-3.5 py-2.5 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 disabled:opacity-50 text-white py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md shadow-blue-600/20 cursor-pointer transition"
            >
              {loading ? "খুঁজছে..." : "কেন্দ্র ও ক্রমিক দেখুন"}
            </button>
          </form>

          {error && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
              {error}
            </p>
          )}

          {matches !== null && matches.length === 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 text-center">
              প্রদত্ত তথ্যের সাথে মিল রেখে কোনো ভোটার পাওয়া যায়নি। বানান যাচাই করে আবার চেষ্টা করুন।
            </div>
          )}

          {matches && matches.length > 0 && (
            <div className="space-y-2">
              {matches.map((m, idx) => (
                <div
                  key={`${m.serial_no}-${idx}`}
                  className="bg-blue-50/70 border border-blue-200 rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {m.name}
                    </p>
                    <p className="text-[11px] text-slate-700 truncate">
                      ভোটকেন্দ্র: {m.voting_center}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-extrabold shrink-0">
                    ক্রমিক #{m.serial_no}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
