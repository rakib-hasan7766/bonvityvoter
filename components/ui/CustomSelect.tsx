"use client";

import { useState } from "react";

export interface SelectOption {
  value: string;
  label: string;
  desc?: string;
}

export function CustomSelect({
  value,
  onChange,
  options,
  title,
  className = "",
  variant = "light",
}: {
  value: string;
  onChange: (val: string) => void;
  options: SelectOption[];
  title?: string;
  className?: string;
  variant?: "light" | "dark";
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value) || options[0];
  const isDark = variant === "dark";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-colors text-left cursor-pointer ${
          isDark
            ? "bg-white/5 border border-white/10 hover:border-emerald-400 text-white"
            : "bg-slate-50 border border-slate-300 hover:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-700"
        } ${className}`}
      >
        <span className="truncate">{current?.label || "নির্বাচন করুন"}</span>
        <svg
          viewBox="0 0 24 24"
          className={`w-3.5 h-3.5 shrink-0 ${
            isDark ? "text-slate-400" : "text-slate-400"
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className={`w-full max-w-xs rounded-2xl shadow-2xl overflow-hidden border ${
              isDark
                ? "bg-[#071326] border-emerald-400/25 text-slate-100"
                : "bg-white border-slate-200 text-slate-800"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`px-4 py-3 border-b flex items-center justify-between ${
                isDark
                  ? "border-white/10 bg-emerald-950/60"
                  : "border-slate-100 bg-gradient-to-r from-emerald-50 to-white"
              }`}
            >
              <p
                className={`font-bold text-xs ${
                  isDark ? "text-emerald-300" : "text-emerald-900"
                }`}
              >
                {title || "নির্বাচন করুন"}
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs cursor-pointer ${
                  isDark
                    ? "bg-white/5 border-white/15 hover:bg-white/10 text-slate-300"
                    : "bg-white border-slate-200 hover:bg-slate-100 text-slate-500"
                }`}
              >
                ✕
              </button>
            </div>
            <div className="p-1.5 max-h-[60vh] overflow-y-auto space-y-0.5">
              {options.map((opt) => {
                const active = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-emerald-600 text-white"
                        : isDark
                        ? "hover:bg-white/10 text-slate-200"
                        : "hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{opt.label}</p>
                      {opt.desc && (
                        <p
                          className={`text-[10px] truncate mt-0.5 ${
                            active
                              ? "text-emerald-100"
                              : isDark
                              ? "text-slate-400"
                              : "text-slate-400"
                          }`}
                        >
                          {opt.desc}
                        </p>
                      )}
                    </div>
                    {active && (
                      <svg
                        viewBox="0 0 24 24"
                        className="w-3.5 h-3.5 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                      >
                        <path
                          d="m5 13 4 4L19 7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
