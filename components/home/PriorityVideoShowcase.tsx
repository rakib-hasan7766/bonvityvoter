"use client";

import { useEffect, useState } from "react";
import { toBn } from "@/lib/voter-utils";

export interface PlanItem {
  num: string;
  title: string;
  desc: string;
  glow: string;
}

const DURATION_MS = 4500;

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
    <div className="mt-8 space-y-4">
      {/* Auto-playing Animated Video Stage */}
      <div className="relative rounded-3xl overflow-hidden border border-blue-200/80 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 shadow-2xl shadow-blue-900/15">
        {/* Top Controls Overlay */}
        <div className="relative z-10 flex items-center justify-between px-4 sm:px-6 pt-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white text-[11px] font-bold">
            <span
              className={`w-2 h-2 rounded-full ${
                playing ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
              }`}
            />
            <span>{playing ? "অটো ভিডিও চলছে" : "বিরতি"}</span>
            <span className="text-blue-200">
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
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer transition"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? "বিরতি" : "চালান"}
              className="px-3 h-8 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shadow-md"
            >
              {playing ? (
                <>
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
                    <rect x="6" y="5" width="4" height="14" rx="1" />
                    <rect x="14" y="5" width="4" height="14" rx="1" />
                  </svg>
                  <span className="hidden sm:inline">থামান</span>
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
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
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer transition"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Animated Vector Video Viewport */}
        <div className="relative h-52 sm:h-72 flex items-center justify-center px-4">
          {/* Subtle glowing backdrop */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(59,130,246,0.28),transparent_68%)] pointer-events-none" />

          {activeIdx === 0 && (
            <svg viewBox="0 0 480 210" className="w-full h-full max-w-2xl">
              {/* Sky & stars */}
              <circle cx="70" cy="36" r="2" fill="#93c5fd" className="anim-star" />
              <circle cx="400" cy="42" r="2.5" fill="#fde047" className="anim-star" style={{ animationDelay: "0.6s" }} />
              {/* Streetlamps */}
              <g stroke="#64748b" strokeWidth="3" fill="none">
                <path d="M110 132 V62 H128" />
                <path d="M240 132 V62 H258" />
                <path d="M370 132 V62 H388" />
              </g>
              <circle cx="128" cy="64" r="5" fill="#fef08a" className="animate-pulse" />
              <circle cx="258" cy="64" r="5" fill="#fef08a" className="animate-pulse" />
              <circle cx="388" cy="64" r="5" fill="#fef08a" className="animate-pulse" />
              {/* Road */}
              <rect x="20" y="132" width="440" height="54" rx="10" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.5" />
              <line x1="40" y1="159" x2="440" y2="159" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" strokeDasharray="18 16" className="anim-dash" />
              {/* Moving Car */}
              <g className="anim-car" transform="translate(170,96)">
                <rect x="0" y="18" width="96" height="28" rx="10" fill="#2563eb" />
                <path d="M16 18 L30 4 H68 L82 18 Z" fill="#60a5fa" />
                <rect x="26" y="7" width="18" height="10" rx="2" fill="#dbeafe" />
                <rect x="48" y="7" width="18" height="10" rx="2" fill="#dbeafe" />
                <circle cx="24" cy="46" r="8" fill="#0f172a" stroke="#fbbf24" strokeWidth="2" />
                <circle cx="72" cy="46" r="8" fill="#0f172a" stroke="#fbbf24" strokeWidth="2" />
                <circle cx="95" cy="30" r="4" fill="#fef08a" className="animate-pulse" />
              </g>
            </svg>
          )}

          {activeIdx === 1 && (
            <svg viewBox="0 0 480 210" className="w-full h-full max-w-2xl">
              {/* Monitor frame */}
              <rect x="65" y="25" width="350" height="160" rx="18" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" opacity="0.9" />
              {/* ECG wave */}
              <path
                d="M85 132 H165 L182 95 L202 158 L222 80 L242 146 L258 132 H395"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="anim-ecg"
              />
              {/* Beating Heart */}
              <g className="anim-heart" transform="translate(240,66)">
                <path
                  d="M0 10 C-10 -8 -34 -4 -34 16 C-34 32 0 48 0 48 C0 48 34 32 34 16 C34 -4 10 -8 0 10 Z"
                  fill="#f43f5e"
                />
                <rect x="-5" y="12" width="10" height="22" rx="2" fill="#ffffff" />
                <rect x="-11" y="18" width="22" height="10" rx="2" fill="#ffffff" />
              </g>
            </svg>
          )}

          {activeIdx === 2 && (
            <svg viewBox="0 0 480 210" className="w-full h-full max-w-2xl">
              {/* Twinkling stars */}
              <circle cx="110" cy="48" r="4" fill="#fde047" className="anim-star" />
              <circle cx="370" cy="52" r="4.5" fill="#60a5fa" className="anim-star" style={{ animationDelay: "0.6s" }} />
              <circle cx="330" cy="34" r="3" fill="#fde047" className="anim-star" style={{ animationDelay: "1.1s" }} />
              <circle cx="145" cy="34" r="3" fill="#38bdf8" className="anim-star" style={{ animationDelay: "0.3s" }} />
              {/* Floating Open Book */}
              <g className="anim-book" transform="translate(240,115)">
                <path d="M-86,-36 Q-42,-46 0,-28 L0,46 Q-42,28 -86,38 Z" fill="#f59e0b" />
                <path d="M86,-36 Q42,-46 0,-28 L0,46 Q42,28 86,38 Z" fill="#fbbf24" />
                <line x1="0" y1="-28" x2="0" y2="46" stroke="#78350f" strokeWidth="3.5" />
                <line x1="-68" y1="-12" x2="-18" y2="-6" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
                <line x1="-68" y1="4" x2="-18" y2="10" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
                <line x1="18" y1="-6" x2="68" y2="-12" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
                <line x1="18" y1="10" x2="68" y2="4" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
              </g>
            </svg>
          )}

          {activeIdx === 3 && (
            <svg viewBox="0 0 480 210" className="w-full h-full max-w-2xl">
              {/* Expanding ripples */}
              <ellipse cx="240" cy="162" rx="68" ry="14" fill="none" stroke="#38bdf8" strokeWidth="2.5" className="anim-ripple" />
              <ellipse cx="240" cy="162" rx="68" ry="14" fill="none" stroke="#7dd3fc" strokeWidth="2" className="anim-ripple" style={{ animationDelay: "1s" }} />
              {/* Falling Water Drop */}
              <g className="anim-drop" transform="translate(240,95)">
                <path d="M0 -52 C28 -10 34 18 0 42 C-34 18 -28 -10 0 -52 Z" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="2" />
                <path d="M-9 -14 C-13 4 -6 16 4 22" stroke="#e0f2fe" strokeWidth="4" fill="none" strokeLinecap="round" />
              </g>
            </svg>
          )}

          {activeIdx === 4 && (
            <svg viewBox="0 0 480 210" className="w-full h-full max-w-2xl">
              {/* Rotating radar ring */}
              <circle cx="240" cy="105" r="76" fill="none" stroke="#60a5fa" strokeWidth="2" strokeDasharray="10 10" opacity="0.55" className="anim-radar" />
              <circle cx="240" cy="105" r="56" fill="none" stroke="#38bdf8" strokeWidth="1.5" opacity="0.35" />
              {/* Pulsing Shield */}
              <g className="anim-shield" transform="translate(240,105)">
                <path
                  d="M0 -52 L48 -34 L48 12 C48 40 0 58 0 58 C0 58 -48 40 -48 12 L-48 -34 Z"
                  fill="#2563eb"
                  stroke="#93c5fd"
                  strokeWidth="3"
                />
                <path d="M-20 2 L-6 18 L24 -14" fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </svg>
          )}

          {activeIdx === 5 && (
            <svg viewBox="0 0 480 210" className="w-full h-full max-w-2xl">
              {/* Pitch arc & ground shadow */}
              <path d="M110 112 Q170 55 240 102" fill="none" stroke="#60a5fa" strokeWidth="2.5" strokeDasharray="6 6" opacity="0.7" />
              <ellipse cx="265" cy="166" rx="34" ry="8" fill="#0284c7" opacity="0.35" />
              {/* Spinning Football */}
              <g className="anim-ball" transform="translate(265,105)">
                <circle cx="0" cy="0" r="42" fill="#2563eb" stroke="#93c5fd" strokeWidth="2.5" />
                <polygon points="0,-18 18,-6 12,16 -12,16 -18,-6" fill="#eff6ff" />
                <path d="M0 -42 L0 -18 M40 -12 L18 -6 M26 34 L12 16 M-26 34 L-12 16 M-40 -12 L-18 -6" stroke="#eff6ff" strokeWidth="3" />
              </g>
            </svg>
          )}
        </div>

        {/* Bottom Caption & Video Timeline */}
        <div className="relative z-10 bg-gradient-to-t from-slate-950/95 via-slate-950/80 to-transparent px-4 sm:px-6 pb-4 pt-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-1">
              <span className="inline-block text-[11px] font-black tracking-wider text-sky-300 bg-sky-500/20 border border-sky-400/30 px-2.5 py-0.5 rounded-lg">
                অগ্রাধিকার {current.num}
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-white leading-tight">
                {current.title}
              </h3>
              <p className="text-xs sm:text-sm text-blue-100/90 max-w-2xl leading-relaxed">
                {current.desc}
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4 h-1.5 w-full bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-blue-500 transition-[width] duration-75 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* 6 Clickable Chapter Cards (Responsive Desktop + Mobile) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {plans.map((p, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={p.num}
              type="button"
              onClick={() => selectScene(idx)}
              className={`text-left rounded-2xl p-3 border transition-all cursor-pointer relative overflow-hidden ${
                isActive
                  ? "bg-blue-50 border-blue-500 shadow-md shadow-blue-500/10"
                  : "bg-white border-blue-100 hover:border-blue-300 hover:bg-blue-50/40"
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "bg-sky-50 text-sky-700 border border-sky-200"
                  }`}
                >
                  {p.num}
                </span>
                {isActive && (
                  <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                )}
              </div>
              <p className="text-xs sm:text-[13px] font-bold text-slate-900 truncate">
                {p.title}
              </p>
              <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                {p.desc}
              </p>
              {isActive && (
                <div
                  className="absolute bottom-0 left-0 h-1 bg-blue-600 transition-[width] duration-75"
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
