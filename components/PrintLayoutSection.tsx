"use client";

import { useState } from "react";
import {
  FONT_STYLE_OPTIONS,
  FontStyleId,
  PrintLayoutConfig,
  SlipFieldKey,
  getFontStyleMeta,
  printVoterSlip,
} from "@/lib/print-slip";

export interface PrintSelectOption {
  value: string;
  label: string;
  desc?: string;
}

export interface PrintVoterSample {
  id: string;
  serial_no: string;
  name: string;
  gender: "male" | "female";
  father_husband_name: string;
  mother_name: string;
  occupation: string;
  birth_date: string;
  address_full: string;
  ward_name: string;
}

function PrintCustomSelect({
  value,
  onChange,
  options,
  title,
}: {
  value: string;
  onChange: (val: string) => void;
  options: PrintSelectOption[];
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value) || options[0];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-between gap-2 bg-slate-50 border border-slate-300 hover:border-emerald-500 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition-colors text-left cursor-pointer"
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
          className="fixed inset-0 z-[130] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-emerald-50 to-white">
              <p className="font-bold text-xs text-emerald-900">{title}</p>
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
                        <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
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

export default function PrintLayoutSection({
  layout,
  setLayout,
  onSave,
  saving,
  sampleVoter,
  onUploadAsset,
  onToast,
  onError,
}: {
  layout: PrintLayoutConfig;
  setLayout: React.Dispatch<React.SetStateAction<PrintLayoutConfig>>;
  onSave: () => void;
  saving: boolean;
  sampleVoter: PrintVoterSample;
  onUploadAsset: (file: File, kind: "logo" | "watermark") => Promise<string>;
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [dragKey, setDragKey] = useState<SlipFieldKey | null>(null);
  const [previewSize, setPreviewSize] = useState<"58mm" | "80mm" | "A4">("80mm");
  const [uploadingKind, setUploadingKind] = useState<"logo" | "watermark" | null>(null);

  const fontMeta = getFontStyleMeta(layout.fontStyle);

  const watermarkModeOptions: PrintSelectOption[] = [
    { value: "text", label: "শুধু টেক্সট", desc: "টেক্সট ওয়াটারমার্ক" },
    { value: "image", label: "শুধু ছবি", desc: "আপলোড করা ছবির ওয়াটারমার্ক" },
    { value: "both", label: "টেক্সট + ছবি", desc: "দুটো একসাথে" },
  ];

  const fontStyleOptions: PrintSelectOption[] = FONT_STYLE_OPTIONS.map((f) => ({
    value: f.id,
    label: f.label,
  }));

  const borderStyleOptions: PrintSelectOption[] = [
    { value: "dashed", label: "Dashed" },
    { value: "solid", label: "Solid" },
    { value: "double", label: "Double" },
  ];

  function handleDrop(targetKey: SlipFieldKey) {
    if (!dragKey || dragKey === targetKey) return;
    setLayout((prev) => {
      const next = [...prev.fieldOrder];
      const fromIdx = next.indexOf(dragKey);
      const toIdx = next.indexOf(targetKey);
      if (fromIdx === -1 || toIdx === -1) return prev;
      next.splice(fromIdx, 1);
      next.splice(toIdx, 0, dragKey);
      return { ...prev, fieldOrder: next };
    });
    setDragKey(null);
  }

  async function handleFileChange(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "logo" | "watermark"
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKind(kind);
    try {
      const url = await onUploadAsset(file, kind);
      if (kind === "logo") {
        setLayout((p) => ({ ...p, logoUrl: url, showLogo: true }));
        onToast("লোগো আপলোড হয়েছে ✓");
      } else {
        setLayout((p) => ({
          ...p,
          watermarkImageUrl: url,
          watermarkMode: p.watermarkMode === "text" ? "image" : p.watermarkMode,
          showWatermark: true,
        }));
        onToast("ওয়াটারমার্ক ছবি আপলোড হয়েছে ✓");
      }
    } catch (err: any) {
      onError("আপলোড ব্যর্থ: " + (err?.message || "site-assets বাকেট/RLS পলিসি চেক করুন"));
    } finally {
      setUploadingKind(null);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-base font-bold text-slate-900">কাস্টম প্রিন্ট লেআউট বিল্ডার</h1>
        <div className="flex gap-1.5">
          {(["58mm", "80mm", "A4"] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => {
                setPreviewSize(sz);
                printVoterSlip(sampleVoter, sz, layout);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              টেস্ট {sz}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-4">
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[11px] font-semibold text-slate-600">হেডার শিরোনাম</label>
              <input
                value={layout.headerTitle}
                onChange={(e) => setLayout((p) => ({ ...p, headerTitle: e.target.value }))}
                className="w-full mt-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">প্রার্থীর লাইন</label>
              <input
                value={layout.candidateLine}
                onChange={(e) => setLayout((p) => ({ ...p, candidateLine: e.target.value }))}
                className="w-full mt-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">স্লোগান</label>
              <input
                value={layout.slogan}
                onChange={(e) => setLayout((p) => ({ ...p, slogan: e.target.value }))}
                className="w-full mt-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">ভোটের তারিখ/সময়</label>
              <input
                value={layout.electionDateText}
                onChange={(e) => setLayout((p) => ({ ...p, electionDateText: e.target.value }))}
                className="w-full mt-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-800">লোগো আপলোড / লিংক</span>
              <label className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer">
                {uploadingKind === "logo" ? "আপলোড হচ্ছে..." : "ফাইল আপলোড"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingKind !== null}
                  onChange={(e) => handleFileChange(e, "logo")}
                  className="hidden"
                />
              </label>
            </div>
            <input
              value={layout.logoUrl}
              onChange={(e) => setLayout((p) => ({ ...p, logoUrl: e.target.value }))}
              placeholder="https://... (বা ফাইল আপলোড করুন)"
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-bold text-slate-800">ওয়াটারমার্ক (টেক্সট ও ছবি)</span>
              <div className="flex items-center gap-2">
                <div className="w-40">
                  <PrintCustomSelect
                    title="ওয়াটারমার্ক মোড"
                    value={layout.watermarkMode}
                    onChange={(v) => setLayout((p) => ({ ...p, watermarkMode: v as any }))}
                    options={watermarkModeOptions}
                  />
                </div>
                <label className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white font-semibold cursor-pointer">
                  {uploadingKind === "watermark" ? "আপলোড হচ্ছে..." : "ছবি আপলোড"}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingKind !== null}
                    onChange={(e) => handleFileChange(e, "watermark")}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              <input
                value={layout.watermarkText}
                onChange={(e) => setLayout((p) => ({ ...p, watermarkText: e.target.value }))}
                placeholder="ওয়াটারমার্ক টেক্সট"
                className="bg-white border border-slate-300 rounded-lg px-3 py-2"
              />
              <input
                value={layout.watermarkImageUrl}
                onChange={(e) => setLayout((p) => ({ ...p, watermarkImageUrl: e.target.value }))}
                placeholder="ওয়াটারমার্ক ছবির URL"
                className="bg-white border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
              <input
                type="checkbox"
                checked={layout.showLogo}
                onChange={(e) => setLayout((p) => ({ ...p, showLogo: e.target.checked }))}
              />
              <span>লোগো</span>
            </label>
            <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
              <input
                type="checkbox"
                checked={layout.showWatermark}
                onChange={(e) => setLayout((p) => ({ ...p, showWatermark: e.target.checked }))}
              />
              <span>ওয়াটারমার্ক</span>
            </label>
            <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
              <input
                type="checkbox"
                checked={layout.showSerialBadge}
                onChange={(e) => setLayout((p) => ({ ...p, showSerialBadge: e.target.checked }))}
              />
              <span>ক্রমিক ব্যাজ</span>
            </label>
            <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
              <input
                type="checkbox"
                checked={layout.showFooter}
                onChange={(e) => setLayout((p) => ({ ...p, showFooter: e.target.checked }))}
              />
              <span>ফুটার</span>
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[11px] font-semibold text-slate-600">ফন্ট স্টাইল</label>
              <div className="mt-1">
                <PrintCustomSelect
                  title="ফন্ট স্টাইল নির্বাচন"
                  value={layout.fontStyle}
                  onChange={(v) => setLayout((p) => ({ ...p, fontStyle: v as FontStyleId }))}
                  options={fontStyleOptions}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-600">কালার</label>
                <input
                  type="color"
                  value={layout.accentColor}
                  onChange={(e) => setLayout((p) => ({ ...p, accentColor: e.target.value }))}
                  className="w-full h-9 mt-1 rounded-lg cursor-pointer"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">বর্ডার</label>
                <div className="mt-1">
                  <PrintCustomSelect
                    title="বর্ডার স্টাইল"
                    value={layout.borderStyle}
                    onChange={(v) => setLayout((p) => ({ ...p, borderStyle: v as any }))}
                    options={borderStyleOptions}
                  />
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600">
              ফন্ট সাইজ ({layout.fontScale.toFixed(2)}x)
            </label>
            <input
              type="range"
              min={0.75}
              max={1.4}
              step={0.05}
              value={layout.fontScale}
              onChange={(e) => setLayout((p) => ({ ...p, fontScale: parseFloat(e.target.value) }))}
              className="w-full mt-1 accent-emerald-600"
            />
          </div>

          <div>
            <p className="text-xs font-bold text-slate-800 mb-2">Drag & Drop ফিল্ড অর্ডার</p>
            <div className="space-y-1.5">
              {layout.fieldOrder.map((key) => (
                <div
                  key={key}
                  draggable
                  onDragStart={() => setDragKey(key)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(key)}
                  className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs cursor-grab active:cursor-grabbing"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-slate-400">⋮⋮</span>
                    <input
                      type="checkbox"
                      checked={layout.visibleFields[key]}
                      onChange={(e) =>
                        setLayout((p) => ({
                          ...p,
                          visibleFields: { ...p.visibleFields, [key]: e.target.checked },
                        }))
                      }
                    />
                    <input
                      value={layout.fieldLabels[key]}
                      onChange={(e) =>
                        setLayout((p) => ({
                          ...p,
                          fieldLabels: { ...p.fieldLabels, [key]: e.target.value },
                        }))
                      }
                      className="bg-white border border-slate-200 rounded px-2 py-1 text-xs font-semibold w-36"
                    />
                  </div>
                  <span className="text-[10px] text-slate-400">{key}</span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            {saving ? "সেভ হচ্ছে..." : "প্রিন্ট লেআউট সেভ করুন"}
          </button>
        </div>

        <div className="lg:col-span-5 bg-slate-200/70 border border-slate-300 rounded-2xl p-4 flex flex-col items-center">
          <p className="text-xs font-bold text-slate-700 mb-3">
            লাইভ প্রিভিউ ({previewSize} • {layout.fontScale.toFixed(2)}x)
          </p>
          <div
            className="relative overflow-hidden bg-white text-slate-900 p-4 rounded-xl shadow-md w-full max-w-[340px]"
            style={{
              border: `2px ${layout.borderStyle} ${layout.accentColor}`,
              fontFamily: fontMeta.cssFamily,
              fontSize: `${Math.round(13 * layout.fontScale)}px`,
            }}
          >
            {layout.showWatermark && (
              <div
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 -rotate-22 select-none"
                style={{ opacity: layout.watermarkOpacity }}
              >
                {(layout.watermarkMode === "image" || layout.watermarkMode === "both") &&
                  layout.watermarkImageUrl && (
                    <img src={layout.watermarkImageUrl} alt="wm" className="max-h-24 object-contain" />
                  )}
                {(layout.watermarkMode === "text" || layout.watermarkMode === "both") &&
                  layout.watermarkText && (
                    <span
                      className="font-extrabold"
                      style={{
                        color: layout.accentColor,
                        fontSize: `${Math.round(28 * layout.fontScale)}px`,
                      }}
                    >
                      {layout.watermarkText}
                    </span>
                  )}
              </div>
            )}
            <div className="relative z-10 space-y-2 text-center">
              {layout.showLogo && layout.logoUrl && (
                <img src={layout.logoUrl} alt="logo" className="h-8 mx-auto object-contain" />
              )}
              <p
                className="font-extrabold"
                style={{ color: layout.accentColor, fontSize: `${Math.round(15 * layout.fontScale)}px` }}
              >
                {layout.headerTitle}
              </p>
              <p className="text-slate-600" style={{ fontSize: `${Math.round(11 * layout.fontScale)}px` }}>
                {layout.candidateLine}
              </p>
              {layout.slogan && (
                <p
                  className="font-bold"
                  style={{ color: layout.accentColor, fontSize: `${Math.round(11 * layout.fontScale)}px` }}
                >
                  {layout.slogan}
                </p>
              )}
              {layout.showSerialBadge && layout.visibleFields.serial_no && (
                <p
                  className="font-extrabold py-1"
                  style={{ color: layout.accentColor, fontSize: `${Math.round(17 * layout.fontScale)}px` }}
                >
                  {layout.fieldLabels.serial_no}: {sampleVoter.serial_no}
                </p>
              )}
              <div className="text-left divide-y divide-dotted divide-slate-200">
                {layout.fieldOrder
                  .filter((k) => k !== "serial_no" && layout.visibleFields[k])
                  .map((k) => (
                    <div key={k} className="flex justify-between py-1 gap-2">
                      <span className="text-slate-500">{layout.fieldLabels[k]}</span>
                      <span className="font-bold text-right">{(sampleVoter as any)[k] || "-"}</span>
                    </div>
                  ))}
              </div>
              {layout.showFooter && (
                <p
                  className="text-slate-500 pt-2 border-t border-dashed border-slate-300"
                  style={{ fontSize: `${Math.round(10.5 * layout.fontScale)}px` }}
                >
                  {layout.electionDateText}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
