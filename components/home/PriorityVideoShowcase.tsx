"use client";

import { useEffect, useState } from "react";
import { toBn } from "@/lib/voter-utils";
import { PriorityCartoonCanvas } from "./PriorityCartoonCanvas";

export interface PlanItem {
  num: string;
  title: string;
  desc: string;
  glow: string;
}

const DURATION_MS = 5000;

export function PriorityVideoShowcase({ plans }: { plans: PlanItem[] }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!playing || plans.length === 0) return;
    const stepMs = 50;
    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / DURATION_MS) * 100;
        if (next >= 100) {
          setActiveIdx((i) => (i + 1) % plans.length);
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => clearInterval(timer);
  }, [playing, plans.length]);

  const selectScene = (idx: number) => {
    setActiveIdx(idx);
    setProgress(0);
  };

  const current = plans[activeIdx] || plans[0];
  if (!current) return null;

  return (
    <div className="mt-6 max-w-4xl mx-auto space-y-3">
      {/* Compact Cartoon Video Player */}
      <div className="relative rounded-2xl overflow-hidden border border-blue-200 shadow-xl shadow-blue-900/10 bg-slate-900">
        {/* 2D Cartoon Canvas Viewport */}
        <div className="relative h-44 sm:h-60 w-full overflow-hidden">
          <PriorityCartoonCanvas sceneIndex={activeIdx} playing={playing} />

          {/* Top Controls Overlay */}
          <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-3.5 sm:px-5 pt-3">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-slate-950/55 backdrop-blur-md border border-white/20 text-white text-[11px] font-bold">
              <span
                className={`w-2 h-2 rounded-full ${
                  playing ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                }`}
              />
              <span>{playing ? "কার্টুন ভিডিও" : "বিরতি"}</span>
              <span className="text-sky-200">
                • {toBn(activeIdx + 1)}/{toBn(plans.length)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  selectScene((activeIdx - 1 + plans.length) % plans.length)
                }
                aria-label="আগের"
                className="w-7 h-7 rounded-full bg-slate-950/55 hover:bg-slate-950/80 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer transition"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? "বিরতি" : "চালান"}
                className="px-2.5 h-7 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition shadow-md"
              >
                {playing ? (
                  <>
                    <svg viewBox="0 0 24 24" className="w-3 h-3" fill="currentColor">
                      <rect x="6" y="5" width="4" height="14" rx="1" />
                      <rect x="14" y="5" width="4" height="14" rx="1" />
                    </svg>
                    <span className="hidden sm:inline">থামান</span>
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" className="w-3 h-3" fill="currentColor">
                      <polygon points="6,4 20,12 6,20" />
                    </svg>
                    <span className="hidden sm:inline">চালান</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => selectScene((activeIdx + 1) % plans.length)}
                aria-label="পরের"
                className="w-7 h-7 rounded-full bg-slate-950/55 hover:bg-slate-950/80 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer transition"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Caption & Timeline */}
        <div className="bg-slate-950 px-3.5 sm:px-5 py-2.5 border-t border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-block text-[10px] font-black tracking-wider text-sky-300 bg-sky-500/20 border border-sky-400/30 px-2 py-0.5 rounded-md">
                {current.num}
              </span>
              <h3 className="text-sm sm:text-base font-black text-white leading-tight">
                {current.title}
              </h3>
            </div>
            <p className="text-[11px] sm:text-xs text-blue-100/90 leading-relaxed">
              {current.desc}
            </p>
          </div>

          <div className="mt-2 h-1 w-full bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-blue-500 transition-[width] duration-75 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* 6 Clickable Chapter Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {plans.map((p, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={p.num}
              type="button"
              onClick={() => selectScene(idx)}
              className={`text-left rounded-xl p-2.5 border transition-all cursor-pointer relative overflow-hidden ${
                isActive
                  ? "bg-blue-50 border-blue-500 shadow-sm shadow-blue-500/10"
                  : "bg-white border-blue-100 hover:border-blue-300 hover:bg-blue-50/40"
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-0.5">
                <span
                  className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "bg-sky-50 text-sky-700 border border-sky-200"
                  }`}
                >
                  {p.num}
                </span>
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
                )}
              </div>
              <p className="text-xs font-bold text-slate-900 truncate">
                {p.title}
              </p>
              {isActive && (
                <div
                  className="absolute bottom-0 left-0 h-0.5 bg-blue-600 transition-[width] duration-75"
                  style={{ width: `${progress}%` }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
