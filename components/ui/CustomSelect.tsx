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
}: {
  value: string;
  onChange: (val: string) => void;
  options: SelectOption[];
  title?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value) || options[0];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`w-full flex items-center justify-between gap-2 bg-slate-50 border border-slate-300 hover:border-emerald-500 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition-colors text-left cursor-pointer ${className}`}
      >
        <span className="truncate">{current?.label || "নির্বাচন করুন"}</span>
        <svg
          viewBox="0 0 24 24"
          className="w-3.5 h-3.5 text-slate-400 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-emerald-50 to-white">
              <p className="font-bold text-xs text-emerald-900">
                {title || "নির্বাচন করুন"}
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500 text-xs cursor-pointer"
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
                        : "hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{opt.label}</p>
                      {opt.desc && (
                        <p
                          className={`text-[10px] truncate mt-0.5 ${
                            active ? "text-emerald-100" : "text-slate-400"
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
