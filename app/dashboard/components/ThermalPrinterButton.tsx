"use client";

import { useEffect, useRef, useState } from "react";
import {
  connectThermalPrinter,
  disconnectThermalPrinter,
  getThermalState,
  printThermalTestPage,
  subscribeThermalState,
} from "@/lib/thermal-printer";

export function ThermalPrinterButton() {
  const [state, setState] = useState(getThermalState);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dismissedErr, setDismissedErr] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return subscribeThermalState((s) => {
      setState(s);
      if (s.error) setDismissedErr("");
    });
  }, []);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const showError = state.error && state.error !== dismissedErr;

  return (
    <div ref={boxRef} className="relative shrink-0">
      <button
        type="button"
        disabled={state.connecting}
        onClick={() => {
          if (state.connected) {
            setMenuOpen((v) => !v);
          } else {
            void connectThermalPrinter();
          }
        }}
        title={
          state.connected
            ? `কানেক্টেড: ${state.deviceName}`
            : "Bluetooth থার্মাল প্রিন্টার কানেক্ট করুন"
        }
        className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-bold cursor-pointer transition disabled:opacity-60 ${
          state.connected
            ? "bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800"
            : "bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className="w-4 h-4 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m7 7 10 10-5 5V2l5 5L7 17" />
        </svg>
        {state.connecting ? (
          <span>কানেক্ট...</span>
        ) : state.connected ? (
          <>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="sm:hidden">প্রিন্টার</span>
            <span className="hidden sm:inline max-w-[130px] truncate">
              {state.deviceName || "কানেক্টেড"}
            </span>
          </>
        ) : (
          <>
            <span className="sm:hidden">প্রিন্টার</span>
            <span className="hidden sm:inline">প্রিন্টার কানেক্ট</span>
          </>
        )}
      </button>

      {menuOpen && state.connected && (
        <div className="absolute right-0 mt-2 w-60 bg-white border border-blue-100 rounded-2xl shadow-xl p-3 z-50 space-y-2.5 text-slate-800">
          <div className="border-b border-slate-100 pb-2">
            <p className="text-xs font-extrabold text-emerald-700 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              থার্মাল প্রিন্টার সংযুক্ত
            </p>
            <p className="text-xs font-semibold text-slate-700 truncate mt-0.5">
              {state.deviceName}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              ৫৮মিমি / ৮০মিমি প্রিন্ট দিলে সরাসরি এই প্রিন্টারে প্রিন্ট হবে।
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              disabled={state.printing}
              onClick={() => void printThermalTestPage()}
              className="w-full py-2 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer transition disabled:opacity-50"
            >
              {state.printing ? "প্রিন্ট হচ্ছে..." : "টেস্ট প্রিন্ট দিন"}
            </button>
            <button
              type="button"
              onClick={() => {
                disconnectThermalPrinter();
                setMenuOpen(false);
              }}
              className="w-full py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer transition"
            >
              ডিসকানেক্ট করুন
            </button>
          </div>
        </div>
      )}

      {showError && (
        <div className="absolute right-0 mt-2 w-64 bg-white border border-rose-200 rounded-2xl shadow-xl p-3 z-50 space-y-2">
          <p className="text-xs font-semibold text-rose-700 leading-relaxed">
            {state.error}
          </p>
          <button
            type="button"
            onClick={() => setDismissedErr(state.error)}
            className="text-[11px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg cursor-pointer"
          >
            ঠিক আছে
          </button>
        </div>
      )}
    </div>
  );
}
