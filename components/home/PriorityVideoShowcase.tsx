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
    <div className="mt-6 max-w-4xl mx-auto space-y-3">
      <style>{`
        @keyframes pvCarMove {
          0% { transform: translateX(-110px); }
          50% { transform: translateX(95px); }
          100% { transform: translateX(-110px); }
        }
        @keyframes pvRoadFlow {
          from { stroke-dashoffset: 36; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes pvHeartBeat {
          0%, 100% { transform: scale(1); }
          25% { transform: scale(1.18); }
          45% { transform: scale(0.98); }
          65% { transform: scale(1.12); }
        }
        @keyframes pvEcgWave {
          0% { stroke-dashoffset: 260; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes pvBookFloat {
          0%, 100% { transform: translateY(4px) rotate(-2.5deg); }
          50% { transform: translateY(-10px) rotate(2.5deg); }
        }
        @keyframes pvStarBlink {
          0%, 100% { opacity: 0.25; transform: scale(0.75); }
          50% { opacity: 1; transform: scale(1.3); }
        }
        @keyframes pvDropFall {
          0% { transform: translateY(-22px) scale(0.92); opacity: 0.85; }
          65% { transform: translateY(16px) scale(1.04); opacity: 1; }
          100% { transform: translateY(-22px) scale(0.92); opacity: 0.85; }
        }
        @keyframes pvRipple {
          0% { transform: scale(0.5); opacity: 0.85; }
          100% { transform: scale(1.45); opacity: 0; }
        }
        @keyframes pvShieldPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.09); }
        }
        @keyframes pvSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pvBallBounce {
          0%, 100% { transform: translateY(10px); }
          50% { transform: translateY(-24px); }
        }
        @keyframes pvShadowScale {
          0%, 100% { transform: scale(1); opacity: 0.45; }
          50% { transform: scale(0.6); opacity: 0.2; }
        }
        .pv-car { animation: pvCarMove 4s ease-in-out infinite; }
        .pv-road { animation: pvRoadFlow 0.75s linear infinite; }
        .pv-heart { animation: pvHeartBeat 1.25s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
        .pv-ecg { stroke-dasharray: 260; animation: pvEcgWave 1.8s linear infinite; }
        .pv-book { animation: pvBookFloat 2.4s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
        .pv-star { animation: pvStarBlink 1.6s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
        .pv-drop { animation: pvDropFall 2s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
        .pv-ripple { animation: pvRipple 2s ease-out infinite; transform-origin: center; transform-box: fill-box; }
        .pv-shield { animation: pvShieldPulse 1.8s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
        .pv-spin { animation: pvSpin 5s linear infinite; transform-origin: center; transform-box: fill-box; }
        .pv-spin-fast { animation: pvSpin 2.2s linear infinite; transform-origin: center; transform-box: fill-box; }
        .pv-bounce { animation: pvBallBounce 1.4s ease-in-out infinite; }
        .pv-shadow { animation: pvShadowScale 1.4s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
      `}</style>

      {/* Compact Auto-playing Animated Video Stage */}
      <div className="relative rounded-2xl overflow-hidden border border-blue-200/80 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 shadow-xl shadow-blue-900/15">
        {/* Top Controls Overlay */}
        <div className="relative z-10 flex items-center justify-between px-3.5 sm:px-5 pt-3">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white text-[11px] font-bold">
            <span
              className={`w-2 h-2 rounded-full ${
                playing ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
              }`}
            />
            <span>{playing ? "অটো ভিডিও" : "বিরতি"}</span>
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
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer transition"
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
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer transition"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Animated Vector Video Viewport (Compact Height) */}
        <div className="relative h-36 sm:h-44 flex items-center justify-center px-3">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(59,130,246,0.28),transparent_68%)] pointer-events-none" />

          {activeIdx === 0 && (
            <svg viewBox="0 0 480 180" className="w-full h-full max-w-xl">
              <circle cx="80" cy="30" r="2.2" fill="#93c5fd" className="pv-star" />
              <circle cx="395" cy="34" r="2.5" fill="#fde047" className="pv-star" style={{ animationDelay: "0.5s" }} />
              <g stroke="#64748b" strokeWidth="2.8" fill="none">
                <path d="M110 118 V52 H128" />
                <path d="M240 118 V52 H258" />
                <path d="M370 118 V52 H388" />
              </g>
              <circle cx="128" cy="54" r="5" fill="#fef08a" className="animate-pulse" />
              <circle cx="258" cy="54" r="5" fill="#fef08a" className="animate-pulse" />
              <circle cx="388" cy="54" r="5" fill="#fef08a" className="animate-pulse" />
              <rect x="24" y="118" width="432" height="46" rx="10" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.5" />
              <line x1="40" y1="141" x2="440" y2="141" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" strokeDasharray="18 18" className="pv-road" />
              {/* Outer position <g>, inner animated <g> so translate() never conflicts */}
              <g transform="translate(192,82)">
                <g className="pv-car">
                  <rect x="0" y="16" width="94" height="26" rx="9" fill="#2563eb" />
                  <path d="M15 16 L28 3 H66 L80 16 Z" fill="#60a5fa" />
                  <rect x="25" y="6" width="17" height="9" rx="2" fill="#dbeafe" />
                  <rect x="46" y="6" width="17" height="9" rx="2" fill="#dbeafe" />
                  <circle cx="23" cy="42" r="7.5" fill="#0f172a" stroke="#fbbf24" strokeWidth="2" />
                  <circle cx="71" cy="42" r="7.5" fill="#0f172a" stroke="#fbbf24" strokeWidth="2" />
                  <circle cx="93" cy="27" r="4" fill="#fef08a" className="animate-pulse" />
                </g>
              </g>
            </svg>
          )}

          {activeIdx === 1 && (
            <svg viewBox="0 0 480 180" className="w-full h-full max-w-xl">
              <rect x="75" y="18" width="330" height="142" rx="16" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" opacity="0.92" />
              <path
                d="M95 118 H165 L182 84 L202 142 L222 72 L242 130 L258 118 H385"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="pv-ecg"
              />
              <g transform="translate(240,56)">
                <g className="pv-heart">
                  <path
                    d="M0 9 C-9 -7 -30 -3 -30 14 C-30 28 0 42 0 42 C0 42 30 28 30 14 C30 -3 9 -7 0 9 Z"
                    fill="#f43f5e"
                  />
                  <rect x="-4.5" y="10" width="9" height="20" rx="2" fill="#ffffff" />
                  <rect x="-10" y="15.5" width="20" height="9" rx="2" fill="#ffffff" />
                </g>
              </g>
            </svg>
          )}

          {activeIdx === 2 && (
            <svg viewBox="0 0 480 180" className="w-full h-full max-w-xl">
              <circle cx="115" cy="42" r="4" fill="#fde047" className="pv-star" />
              <circle cx="365" cy="46" r="4.5" fill="#60a5fa" className="pv-star" style={{ animationDelay: "0.5s" }} />
              <circle cx="328" cy="28" r="3" fill="#fde047" className="pv-star" style={{ animationDelay: "1s" }} />
              <circle cx="150" cy="28" r="3" fill="#38bdf8" className="pv-star" style={{ animationDelay: "0.3s" }} />
              <g transform="translate(240,96)">
                <g className="pv-book">
                  <path d="M-82,-32 Q-40,-42 0,-25 L0,42 Q-40,25 -82,35 Z" fill="#f59e0b" />
                  <path d="M82,-32 Q40,-42 0,-25 L0,42 Q40,25 82,35 Z" fill="#fbbf24" />
                  <line x1="0" y1="-25" x2="0" y2="42" stroke="#78350f" strokeWidth="3.5" />
                  <line x1="-64" y1="-10" x2="-16" y2="-5" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.88" />
                  <line x1="-64" y1="6" x2="-16" y2="11" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
                  <line x1="16" y1="-5" x2="64" y2="-10" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.88" />
                  <line x1="16" y1="11" x2="64" y2="6" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
                </g>
              </g>
            </svg>
          )}

          {activeIdx === 3 && (
            <svg viewBox="0 0 480 180" className="w-full h-full max-w-xl">
              <ellipse cx="240" cy="142" rx="64" ry="12" fill="none" stroke="#38bdf8" strokeWidth="2.5" className="pv-ripple" />
              <ellipse cx="240" cy="142" rx="64" ry="12" fill="none" stroke="#7dd3fc" strokeWidth="2" className="pv-ripple" style={{ animationDelay: "0.95s" }} />
              <g transform="translate(240,82)">
                <g className="pv-drop">
                  <path d="M0 -46 C25 -9 30 16 0 38 C-30 16 -25 -9 0 -46 Z" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="2" />
                  <path d="M-8 -12 C-12 4 -5 14 4 20" stroke="#e0f2fe" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                </g>
              </g>
            </svg>
          )}

          {activeIdx === 4 && (
            <svg viewBox="0 0 480 180" className="w-full h-full max-w-xl">
              <circle cx="240" cy="90" r="68" fill="none" stroke="#60a5fa" strokeWidth="2" strokeDasharray="10 10" opacity="0.6" className="pv-spin" />
              <circle cx="240" cy="90" r="50" fill="none" stroke="#38bdf8" strokeWidth="1.5" opacity="0.35" />
              <g transform="translate(240,90)">
                <g className="pv-shield">
                  <path
                    d="M0 -46 L42 -30 L42 10 C42 36 0 50 0 50 C0 50 -42 36 -42 10 L-42 -30 Z"
                    fill="#2563eb"
                    stroke="#93c5fd"
                    strokeWidth="2.8"
                  />
                  <path d="M-17 2 L-5 15 L20 -12" fill="none" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </g>
            </svg>
          )}

          {activeIdx === 5 && (
            <svg viewBox="0 0 480 180" className="w-full h-full max-w-xl">
              <path d="M120 96 Q175 44 235 88" fill="none" stroke="#60a5fa" strokeWidth="2.5" strokeDasharray="6 6" opacity="0.7" />
              <ellipse cx="260" cy="146" rx="32" ry="7" fill="#38bdf8" className="pv-shadow" />
              <g transform="translate(260,92)">
                <g className="pv-bounce">
                  <g className="pv-spin-fast">
                    <circle cx="0" cy="0" r="36" fill="#2563eb" stroke="#93c5fd" strokeWidth="2.5" />
                    <polygon points="0,-16 15,-5 10,13 -10,13 -15,-5" fill="#eff6ff" />
                    <path d="M0 -36 L0 -16 M34 -10 L15 -5 M22 29 L10 13 M-22 29 L-10 13 M-34 -10 L-15 -5" stroke="#eff6ff" strokeWidth="2.8" />
                  </g>
                </g>
              </g>
            </svg>
          )}
        </div>

        {/* Bottom Caption & Video Timeline */}
        <div className="relative z-10 bg-gradient-to-t from-slate-950/95 via-slate-950/80 to-transparent px-3.5 sm:px-5 pb-3 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-block text-[10px] font-black tracking-wider text-sky-300 bg-sky-500/20 border border-sky-400/30 px-2 py-0.5 rounded-md">
                {current.num}
              </span>
              <h3 className="text-base sm:text-lg font-black text-white leading-tight">
                {current.title}
              </h3>
            </div>
            <p className="text-[11px] sm:text-xs text-blue-100/90 leading-relaxed">
              {current.desc}
            </p>
          </div>

          <div className="mt-2.5 h-1 w-full bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-blue-500 transition-[width] duration-75 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* 6 Clickable Chapter Cards (Responsive Desktop + Mobile) */}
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
