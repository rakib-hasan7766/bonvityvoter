"use client";

import React, { useState } from "react";
import {
  PrintLayoutConfig,
  SlipFieldKey,
  PRINT_LAYOUT_STORAGE_KEY,
  convertTemplateToFreeformLayers,
  getFontStyleMeta,
  printVoterSlip,
} from "@/lib/print-slip";
import {
  BUILTIN_ELECTION_SYMBOLS,
  SLIP_TEMPLATES,
  SlipTemplateId,
  getElectionSymbolMeta,
  getSlipFieldIconSvg,
} from "@/lib/slip-templates";
import type { PrintVoterSample } from "./PrintLayoutSection";

export function SlipTemplateDesigner({
  layout,
  setLayout,
  sampleVoter,
  previewSize,
  onChangePreviewSize,
  onUploadAsset,
  onToast,
  onError,
}: {
  layout: PrintLayoutConfig;
  setLayout: React.Dispatch<React.SetStateAction<PrintLayoutConfig>>;
  sampleVoter: PrintVoterSample;
  previewSize: "58mm" | "80mm" | "A4";
  onChangePreviewSize?: (sz: "58mm" | "80mm" | "A4") => void;
  onUploadAsset: (
    file: File,
    kind: "logo" | "watermark" | "candidate" | "symbol"
  ) => Promise<string>;
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [filterKind, setFilterKind] = useState<"all" | "photo" | "symbol">("all");
  const [uploading, setUploading] = useState<"candidate" | "symbol" | null>(null);
  const [dragKey, setDragKey] = useState<SlipFieldKey | null>(null);
  const [symbolQuery, setSymbolQuery] = useState("");

  function moveField(key: SlipFieldKey, dir: -1 | 1) {
    setLayout((p) => {
      const order = [...(p.fieldOrder || [])];
      const idx = order.indexOf(key);
      if (idx < 0) return p;
      const target = idx + dir;
      if (target < 0 || target >= order.length) return p;
      [order[idx], order[target]] = [order[target], order[idx]];
      return { ...p, fieldOrder: order };
    });
  }

  function handleDropField(targetKey: SlipFieldKey) {
    if (!dragKey || dragKey === targetKey) {
      setDragKey(null);
      return;
    }
    setLayout((p) => {
      const order = [...(p.fieldOrder || [])];
      const from = order.indexOf(dragKey);
      const to = order.indexOf(targetKey);
      if (from < 0 || to < 0) return p;
      const [item] = order.splice(from, 1);
      order.splice(to, 0, item);
      return { ...p, fieldOrder: order };
    });
    setDragKey(null);
  }

  function handleConvertToFreeform() {
    const layers = convertTemplateToFreeformLayers(layout, previewSize);
    setLayout((p) => ({
      ...p,
      designerMode: "freeform",
      canvasHeightPx: previewSize === "58mm" ? 500 : 540,
      freeformLayers: layers,
    }));
    onToast("রেডি টেমপ্লেট ড্র্যাগ অ্যান্ড ড্রপ এডিটরে খোলা হয়েছে ✓");
  }

  const tplId: SlipTemplateId = layout.templateId || "photo_thermal_classic";
  const fontMeta = getFontStyleMeta(layout.fontStyle);
  const symbolMeta = getElectionSymbolMeta(layout.symbolId);
  const symbolName = layout.symbolName || symbolMeta.name;
  const candName = layout.candidateName || "মোঃ আব্দুর রউফ (বিমান)";
  const candRole =
    layout.candidateRole || "৩ নং ওয়ার্ড মেম্বার প্রার্থী • ৫ নং খরনা ইউনিয়ন";
  const leftSlogan =
    layout.leftSlogan || "সৎ নেতৃত্ব • উন্নত ওয়ার্ড • সবার জন্য সমৃদ্ধি";
  const rightBadge =
    layout.rightBadge || "আসন্ন ইউনিয়ন পরিষদ নির্বাচনে মেম্বার পদপ্রার্থী";
  const sloganLine =
    layout.slogan || "আপনার ভোটে, আমাদের আগামী • ভোট দিন";
  const footerText =
    layout.electionDateText || "ভোট দিন, আপনার অধিকার নিশ্চিত করুন";
  const showIcons = layout.showFieldIcons !== false;
  const isThermalPreview = previewSize !== "A4";
  const accent = isThermalPreview ? "#0f172a" : layout.accentColor || "#2563eb";

  const visibleTemplates = SLIP_TEMPLATES.filter((t) => {
    if (filterKind === "photo") return t.hasCandidatePhoto;
    if (filterKind === "symbol") return !t.hasCandidatePhoto;
    return true;
  });

  async function handleAssetUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "candidate" | "symbol"
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(kind);
    try {
      const url = await onUploadAsset(file, kind);
      if (kind === "candidate") {
        setLayout((p) => ({ ...p, candidatePhotoUrl: url }));
        onToast("প্রার্থীর ছবি আপলোড হয়েছে ✓");
      } else {
        setLayout((p) => ({ ...p, symbolImageUrl: url }));
        onToast("প্রতীকের ছবি আপলোড হয়েছে ✓");
      }
    } catch (err: any) {
      onError("আপলোড ব্যর্থ: " + (err?.message || "আবার চেষ্টা করুন"));
    } finally {
      setUploading(null);
      e.target.value = "";
    }
  }

  const orderedKeys = (layout.fieldOrder || []).filter(
    (k) => layout.visibleFields[k]
  );
  if (
    layout.showSerialBadge &&
    layout.visibleFields.serial_no &&
    !orderedKeys.includes("serial_no")
  ) {
    orderedKeys.splice(1, 0, "serial_no");
  }

  const renderPreviewSymbol = (boxClass: string, iconSize: number) => {
    if (layout.symbolImageUrl) {
      return (
        <img
          src={layout.symbolImageUrl}
          alt={symbolName}
          className={`${boxClass} object-contain mx-auto`}
          style={
            isThermalPreview
              ? { filter: "grayscale(100%) contrast(1.35)" }
              : undefined
          }
        />
      );
    }
    return (
      <div
        className={`${boxClass} rounded-full border-2 flex items-center justify-center bg-white mx-auto`}
        style={{ borderColor: accent }}
        dangerouslySetInnerHTML={{
          __html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${iconSize}" height="${iconSize}" style="color:${accent};display:block;">${symbolMeta.svgInner}</svg>`,
        }}
      />
    );
  };

  const renderPreviewPhoto = (wClass: string, round = false) => {
    if (layout.candidatePhotoUrl) {
      return (
        <img
          src={layout.candidatePhotoUrl}
          alt={candName}
          className={`${wClass} object-cover object-top border-2 ${
            round ? "rounded-full" : "rounded-lg"
          }`}
          style={{
            borderColor: accent,
            ...(isThermalPreview
              ? { filter: "grayscale(100%) contrast(1.35)" }
              : {}),
          }}
        />
      );
    }
    return (
      <div
        className={`${wClass} border-2 border-dashed bg-slate-50 flex items-center justify-center text-[9px] font-bold text-center p-1 ${
          round ? "rounded-full" : "rounded-lg"
        }`}
        style={{ borderColor: accent, color: accent }}
      >
        প্রার্থীর ছবি
      </div>
    );
  };

  return (
    <div className="grid lg:grid-cols-12 gap-4 items-start min-w-0 w-full">
      {/* Left 7 Cols: 10 Template Gallery + Candidate & Symbol Controls */}
      <div className="lg:col-span-7 space-y-4 min-w-0 w-full">
        {/* 10 Templates Picker */}
        <div className="bg-white border border-blue-100 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                ১০টি রেডিমেড নির্বাচনী স্লিপ টেমপ্লেট
              </h3>
              <p className="text-[11px] text-slate-500">
                ৫টি প্রার্থীর ছবি + প্রতীকসহ এবং ৫টি ছবি ছাড়া শুধু প্রতীকসহ। যেকোনোটিতে ক্লিক করুন।
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-blue-50 border border-blue-100 text-[11px] font-bold">
              {(
                [
                  { k: "all", label: "সব (১০)" },
                  { k: "photo", label: "ছবি + প্রতীক (৫)" },
                  { k: "symbol", label: "শুধু প্রতীক (৫)" },
                ] as const
              ).map((f) => (
                <button
                  key={f.k}
                  type="button"
                  onClick={() => setFilterKind(f.k)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                    filterKind === f.k
                      ? "bg-blue-600 text-white"
                      : "text-blue-800 hover:bg-blue-100/70"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-2.5">
            {visibleTemplates.map((t) => {
              const active = tplId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    setLayout((p) => {
                      const next: PrintLayoutConfig = {
                        ...p,
                        designerMode: "template",
                        templateId: t.id,
                      };
                      if (typeof window !== "undefined") {
                        try {
                          window.localStorage.setItem(
                            PRINT_LAYOUT_STORAGE_KEY,
                            JSON.stringify(next)
                          );
                        } catch {}
                      }
                      return next;
                    })
                  }
                  className={`text-left rounded-xl p-3 border transition cursor-pointer flex items-start gap-2.5 ${
                    active
                      ? "bg-blue-50 border-blue-600 ring-2 ring-blue-500/20"
                      : "bg-slate-50/70 hover:bg-blue-50/40 border-slate-200"
                  }`}
                >
                  {/* Mini schematic thumbnail */}
                  <div className="w-11 h-14 rounded-lg bg-white border border-slate-300 p-1 shrink-0 flex flex-col justify-between">
                    {t.hasCandidatePhoto ? (
                      <div className="flex items-center justify-center gap-0.5">
                        <span className="w-3.5 h-4 rounded-xs bg-slate-700" />
                        <span className="w-3 h-3 rounded-full border border-slate-700" />
                      </div>
                    ) : (
                      <div className="flex justify-center pt-0.5">
                        <span className="w-4 h-4 rounded-full border-2 border-slate-800" />
                      </div>
                    )}
                    <div className="h-1.5 w-full rounded-xs bg-slate-800" />
                    <div className="space-y-0.5">
                      <div className="h-0.5 w-full bg-slate-300" />
                      <div className="h-0.5 w-4/5 bg-slate-300" />
                      <div className="h-0.5 w-full bg-slate-300" />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${
                          t.hasCandidatePhoto
                            ? "bg-blue-100 text-blue-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {t.badge}
                      </span>
                      {active && (
                        <span className="text-[10px] font-extrabold text-blue-700">
                          নির্বাচিত ✓
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-extrabold text-slate-900 mt-1 truncate">
                      {t.name}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                      {t.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Candidate Photo & Symbol Studio */}
        <div className="bg-white border border-blue-100 rounded-2xl p-4 shadow-xs space-y-4 min-w-0 w-full overflow-hidden">
          <h3 className="text-sm font-extrabold text-slate-900">
            প্রার্থীর ছবি ও নির্বাচনী প্রতীক সেটআপ
          </h3>

          {/* Candidate Photo */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-slate-800">
                  প্রার্থীর ছবি (থার্মাল অটো সাদা-কালো)
                </p>
                {layout.candidatePhotoUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setLayout((p) => ({ ...p, candidatePhotoUrl: "" }))
                    }
                    className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    সরান
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                {renderPreviewPhoto("w-12 h-14")}
                <div className="flex-1 space-y-1.5 min-w-0">
                  <label className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer">
                    {uploading === "candidate"
                      ? "আপলোড হচ্ছে..."
                      : "ছবি আপলোড করুন"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleAssetUpload(e, "candidate")}
                    />
                  </label>
                  <input
                    value={layout.candidatePhotoUrl || ""}
                    onChange={(e) =>
                      setLayout((p) => ({
                        ...p,
                        candidatePhotoUrl: e.target.value,
                      }))
                    }
                    placeholder="অথবা ছবির লিংক দিন..."
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] select-text"
                  />
                </div>
              </div>
            </div>

            {/* Custom Symbol Upload */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-slate-800">
                  প্রতীক (বিল্ট-ইন বা কাস্টম ছবি)
                </p>
                {layout.symbolImageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setLayout((p) => ({ ...p, symbolImageUrl: "" }))
                    }
                    className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    আইকনে ফিরুন
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                {renderPreviewSymbol("w-12 h-12", 26)}
                <div className="flex-1 space-y-1.5 min-w-0">
                  <label className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold cursor-pointer">
                    {uploading === "symbol"
                      ? "আপলোড হচ্ছে..."
                      : "কাস্টম প্রতীক আপলোড"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleAssetUpload(e, "symbol")}
                    />
                  </label>
                  <input
                    value={layout.symbolName || ""}
                    onChange={(e) =>
                      setLayout((p) => ({ ...p, symbolName: e.target.value }))
                    }
                    placeholder="প্রতীকের নাম (যেমন: বিমান)"
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] font-bold select-text"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Built-in Symbols Search + Horizontal Scroll */}
          {(() => {
            const q = symbolQuery.trim().normalize("NFC").toLowerCase();
            const filteredSymbols = q
              ? BUILTIN_ELECTION_SYMBOLS.filter(
                  (sym) =>
                    sym.name.normalize("NFC").toLowerCase().includes(q) ||
                    sym.id.toLowerCase().includes(q)
                )
              : BUILTIN_ELECTION_SYMBOLS;
            return (
              <div className="space-y-2 min-w-0 w-full">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <p className="text-[11px] font-bold text-slate-600">
                    রেডিমেড নির্বাচনী প্রতীক ({filteredSymbols.length}টি • ডানে-বামে স্ক্রল করুন):
                  </p>
                  <div className="relative w-full sm:w-64">
                    <svg
                      className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    >
                      <circle cx="11" cy="11" r="8" />
                      <path d="M21 21l-4.3-4.3" strokeLinecap="round" />
                    </svg>
                    <input
                      type="text"
                      value={symbolQuery}
                      onChange={(e) => setSymbolQuery(e.target.value)}
                      placeholder="প্রতীক খুঁজুন (যেমন: মোরগ, হাঁস, হরিণ)..."
                      className="w-full bg-slate-50 border border-blue-200 rounded-xl pl-8 pr-7 py-1.5 text-[11px] font-semibold text-slate-800 focus:outline-none focus:border-blue-500 select-text"
                    />
                    {symbolQuery && (
                      <button
                        type="button"
                        onClick={() => setSymbolQuery("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs font-bold cursor-pointer"
                        title="মুছুন"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>

                {filteredSymbols.length === 0 ? (
                  <p className="text-[11px] text-slate-500 py-2">
                    &ldquo;{symbolQuery}&rdquo; নামে কোনো প্রতীক পাওয়া যায়নি। চাইলে উপরে কাস্টম প্রতীকের ছবি আপলোড করতে পারেন।
                  </p>
                ) : (
                  <div
                    className="flex gap-2 overflow-x-auto pb-2 snap-x w-full max-w-full"
                    style={{ WebkitOverflowScrolling: "touch" }}
                  >
                    {filteredSymbols.map((sym) => {
                      const active =
                        !layout.symbolImageUrl &&
                        (layout.symbolId || "biman") === sym.id;
                      return (
                        <button
                          key={sym.id}
                          type="button"
                          onClick={() =>
                            setLayout((p) => ({
                              ...p,
                              symbolId: sym.id,
                              symbolName: sym.name,
                              symbolImageUrl: "",
                            }))
                          }
                          className={`shrink-0 w-20 snap-start rounded-xl p-2 border flex flex-col items-center gap-1 transition cursor-pointer ${
                            active
                              ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                              : "bg-slate-50 hover:bg-blue-50 text-slate-800 border-slate-200"
                          }`}
                        >
                          <span
                            dangerouslySetInnerHTML={{
                              __html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" style="color:${
                                active ? "#ffffff" : "#0f172a"
                              };display:block;">${sym.svgInner}</svg>`,
                            }}
                          />
                          <span className="text-[10px] font-bold truncate w-full text-center">
                            {sym.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Editable Text Fields */}
          <div className="grid sm:grid-cols-2 gap-2.5 text-xs pt-1">
            <div>
              <label className="text-[11px] font-semibold text-slate-600">
                প্রার্থীর নাম
              </label>
              <input
                value={layout.candidateName ?? "মোঃ আব্দুর রউফ (বিমান)"}
                onChange={(e) =>
                  setLayout((p) => ({ ...p, candidateName: e.target.value }))
                }
                className="w-full mt-1 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2 font-bold select-text"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">
                পদবি ও এলাকা
              </label>
              <input
                value={
                  layout.candidateRole ??
                  "৩ নং ওয়ার্ড মেম্বার প্রার্থী • ৫ নং খরনা ইউনিয়ন"
                }
                onChange={(e) =>
                  setLayout((p) => ({ ...p, candidateRole: e.target.value }))
                }
                className="w-full mt-1 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2 select-text"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">
                বাম পাশের ছোট স্লোগান
              </label>
              <input
                value={
                  layout.leftSlogan ??
                  "সৎ নেতৃত্ব • উন্নত ওয়ার্ড • সবার জন্য সমৃদ্ধি"
                }
                onChange={(e) =>
                  setLayout((p) => ({ ...p, leftSlogan: e.target.value }))
                }
                className="w-full mt-1 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2 select-text"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">
                ডান পাশের ব্যাজ লেখা
              </label>
              <input
                value={
                  layout.rightBadge ??
                  "আসন্ন ইউনিয়ন পরিষদ নির্বাচনে মেম্বার পদপ্রার্থী"
                }
                onChange={(e) =>
                  setLayout((p) => ({ ...p, rightBadge: e.target.value }))
                }
                className="w-full mt-1 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2 select-text"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">
                মূল স্লোগান (ডার্ক ব্যানার)
              </label>
              <input
                value={layout.slogan}
                onChange={(e) =>
                  setLayout((p) => ({ ...p, slogan: e.target.value }))
                }
                className="w-full mt-1 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2 select-text"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">
                নিচের কাটিং লাইন / সময়
              </label>
              <input
                value={layout.electionDateText}
                onChange={(e) =>
                  setLayout((p) => ({ ...p, electionDateText: e.target.value }))
                }
                className="w-full mt-1 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2 select-text"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={showIcons}
                onChange={(e) =>
                  setLayout((p) => ({ ...p, showFieldIcons: e.target.checked }))
                }
                className="w-4 h-4 accent-blue-600"
              />
              <span>প্রতিটি তথ্যের পাশে আইকন দেখান</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={layout.showFooter}
                onChange={(e) =>
                  setLayout((p) => ({ ...p, showFooter: e.target.checked }))
                }
                className="w-4 h-4 accent-blue-600"
              />
              <span>নিচের ফুটার লাইন দেখান</span>
            </label>
          </div>
        </div>

        {/* Step 4: Choose Fields & Reorder (Drag & Drop) */}
        <div className="bg-white border border-blue-200 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                ৪. কোন তথ্য থাকবে ও ক্রম সাজান (Drag &amp; Drop)
              </h3>
              <p className="text-[11px] text-slate-500">
                টিক দিয়ে তথ্য চালু/বন্ধ করুন, নাম বদলান এবং টেনে (Drag) বা ▲/▼ বাটনে ক্রম সাজান।
              </p>
            </div>
            <button
              type="button"
              onClick={handleConvertToFreeform}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer shadow-xs transition"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20" />
              </svg>
              <span>ফ্রিফর্ম ড্র্যাগ অ্যান্ড ড্রপ এডিটরে নিন</span>
            </button>
          </div>

          <div className="space-y-1.5">
            {(layout.fieldOrder || []).map((k, idx, arr) => {
              const isSerial = k === "serial_no";
              const checked = isSerial
                ? !!(layout.visibleFields.serial_no || layout.showSerialBadge)
                : !!layout.visibleFields[k];
              return (
                <div
                  key={k}
                  draggable
                  onDragStart={() => setDragKey(k)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropField(k)}
                  onDragEnd={() => setDragKey(null)}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 transition ${
                    dragKey === k
                      ? "border-blue-500 bg-blue-50 opacity-75"
                      : "border-slate-200 bg-slate-50/70 hover:border-blue-300"
                  }`}
                >
                  <span
                    title="টেনে ক্রম পরিবর্তন করুন"
                    className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-blue-600 shrink-0 select-none"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="9" cy="6" r="1" /><circle cx="15" cy="6" r="1" />
                      <circle cx="9" cy="12" r="1" /><circle cx="15" cy="12" r="1" />
                      <circle cx="9" cy="18" r="1" /><circle cx="15" cy="18" r="1" />
                    </svg>
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      const val = e.target.checked;
                      setLayout((p) => ({
                        ...p,
                        ...(isSerial ? { showSerialBadge: val } : {}),
                        visibleFields: { ...p.visibleFields, [k]: val },
                      }));
                    }}
                    className="w-4 h-4 accent-blue-600 shrink-0 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={layout.fieldLabels[k] || ""}
                    onChange={(e) =>
                      setLayout((p) => ({
                        ...p,
                        fieldLabels: { ...p.fieldLabels, [k]: e.target.value },
                      }))
                    }
                    className="flex-1 min-w-0 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveField(k, -1)}
                      className="w-6 h-6 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 disabled:opacity-35 text-[10px] font-bold text-slate-700 cursor-pointer"
                      title="উপরে নিন"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      disabled={idx === arr.length - 1}
                      onClick={() => moveField(k, 1)}
                      className="w-6 h-6 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 disabled:opacity-35 text-[10px] font-bold text-slate-700 cursor-pointer"
                      title="নিচে নিন"
                    >
                      ▼
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right 5 Cols: Live Paper Preview */}
      <div className="lg:col-span-5 bg-blue-50/50 border border-blue-200 rounded-2xl p-4 flex flex-col items-center space-y-3 lg:sticky lg:top-20 min-w-0 w-full">
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-slate-800">
            লাইভ স্লিপ প্রিভিউ ({previewSize})
          </p>
          <div className="flex items-center gap-1 flex-wrap">
            {(["58mm", "80mm", "A4"] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  onChangePreviewSize?.(sz);
                  printVoterSlip(sampleVoter, sz, {
                    ...layout,
                    designerMode: "template",
                    templateId: tplId,
                  });
                }}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer shadow-xs transition ${
                  previewSize === sz
                    ? "bg-blue-600 hover:bg-blue-700 text-white"
                    : "bg-white hover:bg-blue-100 text-blue-700 border border-blue-200"
                }`}
              >
                প্রিন্ট ({sz})
              </button>
            ))}
          </div>
        </div>

        <div
          className="bg-white text-slate-900 rounded-xl shadow-lg border border-slate-300 p-3.5 w-full transition-all"
          style={{
            maxWidth:
              previewSize === "58mm"
                ? "260px"
                : previewSize === "80mm"
                ? "330px"
                : "380px",
            fontFamily: fontMeta.cssFamily,
          }}
        >
          {/* Preview Header matching selected template */}
          {tplId === "photo_thermal_classic" && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-3 gap-1.5 items-center">
                <p className="text-[10px] font-bold leading-snug text-slate-900">
                  {leftSlogan}
                </p>
                <div className="flex justify-center">
                  {renderPreviewPhoto("w-16 h-20")}
                </div>
                <div className="flex flex-col items-center gap-1 text-center">
                  <span
                    className="text-white text-[8px] font-bold px-1.5 py-0.5 rounded leading-tight"
                    style={{ background: accent }}
                  >
                    {rightBadge}
                  </span>
                  {renderPreviewSymbol("w-10 h-10", 22)}
                  <span
                    className="text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full"
                    style={{ background: accent }}
                  >
                    {symbolName} মার্কায় ভোট দিন
                  </span>
                </div>
              </div>
              <div
                className="text-white text-center font-black text-sm py-1 px-2 rounded-lg"
                style={{ background: accent }}
              >
                {candName}
              </div>
              <p className="text-center text-[10px] font-extrabold text-slate-900">
                {candRole}
              </p>
              <div
                className="text-white text-center text-[9px] font-bold py-0.5 px-2 rounded"
                style={{ background: accent }}
              >
                {sloganLine}
              </div>
            </div>
          )}

          {(tplId === "photo_modern_split" ||
            tplId === "photo_top_ribbon" ||
            tplId === "photo_compact_receipt") && (
            <div className="space-y-1.5">
              {tplId === "photo_top_ribbon" && (
                <div
                  className="text-white text-center py-1 px-2 rounded-md text-[10px] font-extrabold"
                  style={{ background: accent }}
                >
                  {layout.headerTitle}
                </div>
              )}
              <div className="flex items-center gap-2.5">
                {renderPreviewPhoto(
                  tplId === "photo_compact_receipt" ? "w-11 h-14" : "w-14 h-16"
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-black text-slate-900 leading-tight">
                    {candName}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-600 mt-0.5">
                    {candRole}
                  </p>
                  <span
                    className="inline-block mt-1 text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full"
                    style={{ background: accent }}
                  >
                    প্রতীক: {symbolName}
                  </span>
                </div>
                {renderPreviewSymbol("w-10 h-10 shrink-0", 20)}
              </div>
            </div>
          )}

          {tplId === "photo_double_frame" && (
            <div
              className="border-2 rounded-xl p-2 text-center space-y-1.5"
              style={{ borderColor: accent }}
            >
              <p className="text-[10px] font-extrabold" style={{ color: accent }}>
                {layout.headerTitle}
              </p>
              <div className="flex items-center justify-center gap-3">
                {renderPreviewPhoto("w-14 h-14", true)}
                <div>
                  {renderPreviewSymbol("w-12 h-12", 24)}
                  <p className="text-[9px] font-extrabold mt-0.5">{symbolName}</p>
                </div>
              </div>
              <div
                className="text-white font-black text-xs py-1 rounded-md"
                style={{ background: accent }}
              >
                {candName}
              </div>
            </div>
          )}

          {tplId === "symbol_center_royal" && (
            <div className="text-center space-y-1.5">
              <p className="text-[9px] font-bold text-slate-500">
                {layout.headerTitle}
              </p>
              {renderPreviewSymbol("w-14 h-14", 30)}
              <span
                className="inline-block text-white text-[9px] font-extrabold px-2.5 py-0.5 rounded-full"
                style={{ background: accent }}
              >
                {symbolName} মার্কায় ভোট দিন
              </span>
              <div
                className="text-white font-black text-sm py-1 px-2 rounded-lg"
                style={{ background: accent }}
              >
                {candName}
              </div>
              <p className="text-[10px] font-bold text-slate-700">{candRole}</p>
            </div>
          )}

          {tplId === "symbol_dual_corner" && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                {renderPreviewSymbol("w-9 h-9", 18)}
                <div className="text-center flex-1">
                  <p className="text-[9px] font-bold text-slate-500">
                    {layout.headerTitle}
                  </p>
                  <p className="text-xs font-black text-slate-900">{candName}</p>
                  <p className="text-[9px] font-bold" style={{ color: accent }}>
                    {symbolName} মার্কা
                  </p>
                </div>
                {renderPreviewSymbol("w-9 h-9", 18)}
              </div>
              <div
                className="text-white text-center text-[9px] font-bold py-0.5 rounded"
                style={{ background: accent }}
              >
                {sloganLine}
              </div>
            </div>
          )}

          {(tplId === "symbol_receipt_clean" ||
            tplId === "symbol_official_box" ||
            tplId === "symbol_ultra_fast") && (
            <div className="flex items-center gap-2.5 pb-1.5 border-b border-dashed border-slate-400">
              <div className="text-center shrink-0">
                {renderPreviewSymbol("w-11 h-11", 22)}
                <p className="text-[9px] font-extrabold mt-0.5">{symbolName}</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-900">{candName}</p>
                <p className="text-[10px] font-semibold text-slate-600">
                  {candRole}
                </p>
              </div>
            </div>
          )}

          {/* Slip Pill Divider */}
          {tplId !== "symbol_ultra_fast" && (
            <div className="flex items-center justify-center gap-2 my-2 pt-1.5 border-t border-dashed border-slate-400">
              {renderPreviewSymbol("w-7 h-7 shrink-0", 14)}
              <div className="text-center">
                <span
                  className="inline-block text-white text-[10px] font-extrabold px-3 py-0.5 rounded-full"
                  style={{ background: accent }}
                >
                  ভোটার তথ্য স্লিপ
                </span>
                <p className="text-[8px] text-slate-500 font-semibold mt-0.5">
                  নির্বাচন কমিশনের তথ্য অনুযায়ী যাচাই করুন
                </p>
              </div>
            </div>
          )}

          {/* Voter Fields with Crisp Icons */}
          <div className="divide-y divide-dotted divide-slate-200 text-[11px] mt-1">
            {orderedKeys.map((k) => (
              <div key={k} className="flex items-start gap-1.5 py-1">
                <span className="inline-flex items-center gap-1.5 w-[39%] shrink-0 text-slate-600 font-semibold leading-tight">
                  {showIcons && (
                    <span
                      className="inline-flex items-center justify-center shrink-0"
                      dangerouslySetInnerHTML={{
                        __html: getSlipFieldIconSvg(k, accent, 12),
                      }}
                    />
                  )}
                  <span>{layout.fieldLabels[k] || k}</span>
                </span>
                <span className="font-bold leading-tight">:</span>
                <span className="flex-1 font-extrabold text-slate-900 break-words leading-tight">
                  {(sampleVoter as any)[k] || "-"}
                </span>
              </div>
            ))}
          </div>

          {layout.showFooter && (
            <p className="mt-2 pt-1.5 border-t border-dashed border-slate-400 text-center text-[9px] font-bold text-slate-700">
              — {footerText} —
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
