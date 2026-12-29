"use client";

import { useRef, useState } from "react";
import {
  FONT_STYLE_OPTIONS,
  FontStyleId,
  FreeformLayer,
  FreeformLayerType,
  PrintLayoutConfig,
  SlipFieldKey,
  createDefaultFreeformLayers,
  getFontStyleMeta,
  printVoterSlip,
} from "@/lib/print-slip";
import { BUILTIN_ELECTION_SYMBOLS, getSlipFieldIconSvg } from "@/lib/slip-templates";
import { SlipTemplateDesigner } from "./SlipTemplateDesigner";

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
        className="w-full flex items-center justify-between gap-2 bg-slate-50 border border-blue-200 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition-colors text-left cursor-pointer"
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
          className="fixed inset-0 z-[130] bg-blue-950/30 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl shadow-2xl border border-blue-100 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-blue-100 flex items-center justify-between bg-blue-50/70">
              <p className="font-bold text-xs text-blue-900">{title}</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-7 h-7 rounded-lg bg-white border border-blue-200 hover:bg-blue-50 flex items-center justify-center text-slate-500 text-xs cursor-pointer"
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
                        ? "bg-blue-600 text-white"
                        : "hover:bg-blue-50 text-slate-700"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{opt.label}</p>
                      {opt.desc && (
                        <p
                          className={`text-[10px] truncate mt-0.5 ${
                            active ? "text-blue-100" : "text-slate-400"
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

const VOTER_FIELD_OPTIONS: PrintSelectOption[] = [
  { value: "serial_no", label: "ক্রমিক নং" },
  { value: "name", label: "ভোটারের নাম" },
  { value: "father_husband_name", label: "পিতা / স্বামী" },
  { value: "mother_name", label: "মাতা" },
  { value: "occupation", label: "পেশা" },
  { value: "birth_date", label: "জন্ম তারিখ" },
  { value: "ward_name", label: "পাড়া" },
  { value: "address_full", label: "ঠিকানা" },
];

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
  onUploadAsset: (
    file: File,
    kind: "logo" | "watermark" | "candidate" | "symbol"
  ) => Promise<string>;
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const mode = layout.designerMode || "freeform";
  const layers =
    layout.freeformLayers && layout.freeformLayers.length > 0
      ? layout.freeformLayers
      : createDefaultFreeformLayers(layout);

  const [selectedId, setSelectedId] = useState<string>(layers[2]?.id || layers[0]?.id || "");
  const [snapGrid, setSnapGrid] = useState(true);
  const [showGridOverlay, setShowGridOverlay] = useState(true);
  const [showRulers, setShowRulers] = useState(true);
  const [canvasZoom, setCanvasZoom] = useState<number>(1);
  const [activeTool, setActiveTool] = useState<"move" | "transform">("transform");
  const [previewSize, setPreviewSize] = useState<"58mm" | "80mm" | "A4">("80mm");
  const [uploadingKind, setUploadingKind] = useState<"logo" | "watermark" | null>(null);
  const [dragFieldKey, setDragFieldKey] = useState<SlipFieldKey | null>(null);
  const [rightTab, setRightTab] = useState<"layer" | "layers" | "global">("layer");
  const [symbolSearch, setSymbolSearch] = useState("");
  const [undoStack, setUndoStack] = useState<FreeformLayer[][]>([]);
  const [redoStack, setRedoStack] = useState<FreeformLayer[][]>([]);

  const canvasRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const transformRef = useRef<{
    id: string;
    handle: "nw" | "ne" | "sw" | "se" | "w" | "e" | "rotate";
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origWidth: number;
    origFontSize: number;
    origPadding: number;
    origRotation: number;
  } | null>(null);

  const selectedLayer = layers.find((l) => l.id === selectedId) || layers[0];
  const fontMeta = getFontStyleMeta(layout.fontStyle);
  const canvasHeight = layout.canvasHeightPx || 540;

  function pushUndoSnapshot(snapshot: FreeformLayer[]) {
    setUndoStack((prev) => [...prev.slice(-29), snapshot]);
    setRedoStack([]);
  }

  function updateLayers(
    updater: (prev: FreeformLayer[]) => FreeformLayer[],
    skipHistory = false
  ) {
    setLayout((p) => {
      const base =
        p.freeformLayers && p.freeformLayers.length > 0
          ? p.freeformLayers
          : createDefaultFreeformLayers(p);
      if (!skipHistory) {
        pushUndoSnapshot(base);
      }
      return { ...p, freeformLayers: updater(base) };
    });
  }

  function handleUndo() {
    if (undoStack.length === 0) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, layers]);
    setLayout((p) => ({ ...p, freeformLayers: prevSnapshot }));
    onToast("পূর্বের ধাপে ফেরা হয়েছে ↩");
  }

  function handleRedo() {
    if (redoStack.length === 0) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, layers]);
    setLayout((p) => ({ ...p, freeformLayers: nextSnapshot }));
    onToast("পুনরায় করা হয়েছে ↪");
  }

  function updateSelectedLayer(patch: Partial<FreeformLayer>) {
    if (!selectedLayer) return;
    updateLayers((prev) =>
      prev.map((l) => (l.id === selectedLayer.id ? { ...l, ...patch } : l))
    );
  }

  function addNewLayer(type: FreeformLayerType) {
    const id = `layer-${Date.now()}-${Math.floor(Math.random() * 999)}`;
    const base: FreeformLayer = {
      id,
      type,
      label:
        type === "custom_text"
          ? "নতুন টেক্সট"
          : type === "badge"
          ? "নতুন ব্যাজ"
          : type === "field"
          ? "ভোটার ফিল্ড"
          : type === "divider"
          ? "বিভাজক রেখা"
          : "ছবি / প্রতীক",
      text:
        type === "custom_text"
          ? "আপনার টেক্সট লিখুন"
          : type === "badge"
          ? "নতুন ব্যাজ"
          : undefined,
      fieldKey: type === "field" ? "name" : undefined,
      imageUrl: type === "image" ? layout.logoUrl || "" : undefined,
      x: 15,
      y: 45,
      width: type === "badge" ? 50 : 70,
      fontSize: type === "badge" ? 13 : 12,
      fontWeight: type === "badge" ? "extrabold" : "bold",
      align: "center",
      color: type === "badge" ? "#ffffff" : "#0f172a",
      bgColor: type === "badge" ? layout.accentColor : "transparent",
      borderColor: type === "divider" ? "#cbd5e1" : layout.accentColor,
      borderWidth: type === "divider" ? 1 : 0,
      borderRadius: type === "badge" ? 999 : 6,
      padding: type === "badge" ? 6 : 2,
      opacity: 1,
      rotation: 0,
      visible: true,
    };
    updateLayers((prev) => [...prev, base]);
    setSelectedId(id);
    setRightTab("layer");
  }

  function moveLayerOrder(id: string, dir: -1 | 1) {
    updateLayers((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      if (idx === -1) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  }

  function handleCanvasPointerDown(
    e: React.PointerEvent<HTMLDivElement>,
    layer: FreeformLayer
  ) {
    e.stopPropagation();
    setSelectedId(layer.id);
    setRightTab("layer");
    if (layer.locked) return;
    pushUndoSnapshot(layers);
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = {
      id: layer.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: layer.x,
      origY: layer.y,
    };
  }

  function scaleSelectedLayer(factor: number) {
    if (!selectedLayer || selectedLayer.locked) return;
    const nextWidth = Math.max(
      8,
      Math.min(100, Math.round(selectedLayer.width * factor))
    );
    const nextFontSize = Math.max(
      7,
      Math.min(48, Math.round(selectedLayer.fontSize * factor))
    );
    const nextPadding = Math.max(
      0,
      Math.min(24, Math.round(selectedLayer.padding * factor))
    );
    const dx = (selectedLayer.width - nextWidth) / 2;
    const nextX = Math.max(0, Math.min(92, Math.round(selectedLayer.x + dx)));
    updateSelectedLayer({
      x: nextX,
      width: nextWidth,
      fontSize: nextFontSize,
      padding: nextPadding,
    });
  }

  function handleTransformPointerDown(
    e: React.PointerEvent<HTMLDivElement>,
    layer: FreeformLayer,
    handle: "nw" | "ne" | "sw" | "se" | "w" | "e" | "rotate"
  ) {
    e.stopPropagation();
    if (layer.locked) return;
    pushUndoSnapshot(layers);
    e.currentTarget.setPointerCapture(e.pointerId);
    transformRef.current = {
      id: layer.id,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      origX: layer.x,
      origY: layer.y,
      origWidth: layer.width,
      origFontSize: layer.fontSize,
      origPadding: layer.padding,
      origRotation: layer.rotation,
    };
  }

  function handleCanvasPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const tr = transformRef.current;
    if (tr) {
      const dxPct = ((e.clientX - tr.startX) / rect.width) * 100;
      const dyPct = ((e.clientY - tr.startY) / rect.height) * 100;

      if (tr.handle === "rotate") {
        const nextRot = Math.max(
          -45,
          Math.min(45, Math.round(tr.origRotation + dxPct * 0.9))
        );
        updateLayers(
          (prev) =>
            prev.map((l) => (l.id === tr.id ? { ...l, rotation: nextRot } : l)),
          true
        );
        return;
      }

      if (tr.handle === "e") {
        let nextW = Math.max(8, Math.min(100 - tr.origX, tr.origWidth + dxPct));
        nextW = snapGrid ? Math.round(nextW / 2) * 2 : Math.round(nextW);
        updateLayers(
          (prev) =>
            prev.map((l) => (l.id === tr.id ? { ...l, width: nextW } : l)),
          true
        );
        return;
      }

      if (tr.handle === "w") {
        let nextW = Math.max(8, Math.min(100, tr.origWidth - dxPct));
        nextW = snapGrid ? Math.round(nextW / 2) * 2 : Math.round(nextW);
        const nextX = Math.max(
          0,
          Math.min(92, Math.round(tr.origX + (tr.origWidth - nextW)))
        );
        updateLayers(
          (prev) =>
            prev.map((l) =>
              l.id === tr.id ? { ...l, x: nextX, width: nextW } : l
            ),
          true
        );
        return;
      }

      // 4-Corner Proportional Scaling (NW, NE, SW, SE)
      const signedDx =
        tr.handle === "nw" || tr.handle === "sw" ? -dxPct : dxPct;
      const signedDy =
        tr.handle === "nw" || tr.handle === "ne" ? -dyPct : dyPct;
      const avgDelta =
        Math.abs(signedDx) >= Math.abs(signedDy) ? signedDx : signedDy;
      const scaleRatio = Math.max(
        0.3,
        Math.min(2.8, (tr.origWidth + avgDelta) / Math.max(8, tr.origWidth))
      );
      const nextWidth = Math.max(
        8,
        Math.min(100, Math.round(tr.origWidth * scaleRatio))
      );
      const nextFontSize = Math.max(
        7,
        Math.min(48, Math.round(tr.origFontSize * scaleRatio))
      );
      const nextPadding = Math.max(
        0,
        Math.min(24, Math.round(tr.origPadding * scaleRatio))
      );
      const nextX =
        tr.handle === "nw" || tr.handle === "sw"
          ? Math.max(
              0,
              Math.min(92, Math.round(tr.origX + (tr.origWidth - nextWidth)))
            )
          : tr.origX;
      const nextY =
        tr.handle === "nw" || tr.handle === "ne"
          ? Math.max(0, Math.min(95, Math.round(tr.origY + dyPct * 0.45)))
          : tr.origY;

      updateLayers(
        (prev) =>
          prev.map((l) =>
            l.id === tr.id
              ? {
                  ...l,
                  x: nextX,
                  y: nextY,
                  width: nextWidth,
                  fontSize: nextFontSize,
                  padding: nextPadding,
                }
              : l
          ),
        true
      );
      return;
    }

    const drag = draggingRef.current;
    if (!drag) return;
    const dxPct = ((e.clientX - drag.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startY) / rect.height) * 100;
    let nextX = Math.max(0, Math.min(92, drag.origX + dxPct));
    let nextY = Math.max(0, Math.min(95, drag.origY + dyPct));
    if (snapGrid) {
      nextX = Math.round(nextX / 2) * 2;
      nextY = Math.round(nextY / 2) * 2;
    } else {
      nextX = Math.round(nextX);
      nextY = Math.round(nextY);
    }
    updateLayers(
      (prev) =>
        prev.map((l) => (l.id === drag.id ? { ...l, x: nextX, y: nextY } : l)),
      true
    );
  }

  function handleCanvasPointerUp() {
    draggingRef.current = null;
    transformRef.current = null;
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
        setLayout((p) => ({
          ...p,
          logoUrl: url,
          showLogo: true,
          freeformLayers: (p.freeformLayers || layers).map((l) =>
            l.type === "logo" ? { ...l, imageUrl: url, visible: true } : l
          ),
        }));
        onToast("লোগো আপলোড হয়েছে ✓");
      } else {
        setLayout((p) => ({
          ...p,
          watermarkImageUrl: url,
          watermarkMode: p.watermarkMode === "text" ? "image" : p.watermarkMode,
          showWatermark: true,
          freeformLayers: (p.freeformLayers || layers).map((l) =>
            l.type === "watermark" ? { ...l, imageUrl: url, visible: true } : l
          ),
        }));
        onToast("ওয়াটারমার্ক ছবি আপলোড হয়েছে ✓");
      }
    } catch (err: any) {
      onError(
        "আপলোড ব্যর্থ: " + (err?.message || "site-assets বাকেট/RLS পলিসি চেক করুন")
      );
    } finally {
      setUploadingKind(null);
      e.target.value = "";
    }
  }

  function handleFieldDrop(targetKey: SlipFieldKey) {
    if (!dragFieldKey || dragFieldKey === targetKey) return;
    setLayout((prev) => {
      const next = [...prev.fieldOrder];
      const fromIdx = next.indexOf(dragFieldKey);
      const toIdx = next.indexOf(targetKey);
      if (fromIdx === -1 || toIdx === -1) return prev;
      next.splice(fromIdx, 1);
      next.splice(toIdx, 0, dragFieldKey);
      return { ...prev, fieldOrder: next };
    });
    setDragFieldKey(null);
  }

  const fontStyleOptions: PrintSelectOption[] = FONT_STYLE_OPTIONS.map((f) => ({
    value: f.id,
    label: f.label,
  }));

  const borderStyleOptions: PrintSelectOption[] = [
    { value: "dashed", label: "Dashed" },
    { value: "solid", label: "Solid" },
    { value: "double", label: "Double" },
  ];

  return (
    <div className="space-y-4">
      {/* Studio Top Toolbar */}
      <div className="bg-white border border-blue-100 rounded-2xl p-3.5 shadow-xs flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex p-1 rounded-xl bg-blue-50 border border-blue-100 flex-wrap">
            <button
              type="button"
              onClick={() => setLayout((p) => ({ ...p, designerMode: "template" }))}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                mode === "template"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-blue-800 hover:bg-blue-100/70"
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="9" rx="1.5" />
                <rect x="14" y="3" width="7" height="5" rx="1.5" />
                <rect x="14" y="12" width="7" height="9" rx="1.5" />
                <rect x="3" y="16" width="7" height="5" rx="1.5" />
              </svg>
              <span>১০টি রেডিমেড টেমপ্লেট</span>
            </button>
            <button
              type="button"
              onClick={() => setLayout((p) => ({ ...p, designerMode: "freeform" }))}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                mode === "freeform"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-blue-800 hover:bg-blue-100/70"
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
                <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
                <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
                <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
                <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.26-.29-.44-.69-.44-1.13a1.65 1.65 0 0 1 1.65-1.65H16c3.31 0 6-2.69 6-6 0-4.96-4.49-8.4-10-8.4Z" />
              </svg>
              <span>ফটোশপ ফ্রিফর্ম</span>
            </button>
            <button
              type="button"
              onClick={() => setLayout((p) => ({ ...p, designerMode: "structured" }))}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                mode === "structured"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-blue-800 hover:bg-blue-100/70"
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="8" y="2" width="8" height="4" rx="1" />
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              </svg>
              <span>ক্লাসিক টেমপ্লেট</span>
            </button>
          </div>

          {mode === "freeform" && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={undoStack.length === 0}
                onClick={handleUndo}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 bg-white hover:bg-blue-50 disabled:opacity-40 text-slate-700 cursor-pointer transition"
                title="পূর্বের ধাপে ফিরুন"
              >
                ↩ Undo
              </button>
              <button
                type="button"
                disabled={redoStack.length === 0}
                onClick={handleRedo}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 bg-white hover:bg-blue-50 disabled:opacity-40 text-slate-700 cursor-pointer transition"
                title="পুনরায় করুন"
              >
                ↪ Redo
              </button>
              <button
                type="button"
                onClick={() => setShowGridOverlay((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer transition ${
                  showGridOverlay
                    ? "bg-blue-50 border-blue-200 text-blue-700"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                # গ্রিড {showGridOverlay ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                onClick={() => setSnapGrid((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer transition ${
                  snapGrid
                    ? "bg-blue-50 border-blue-200 text-blue-700"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15" />
                </svg>
                <span>Snap {snapGrid ? "ON" : "OFF"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const fresh = createDefaultFreeformLayers(layout);
                  updateLayers(() => fresh);
                  setSelectedId(fresh[2]?.id || fresh[0]?.id || "");
                  onToast("ডিফল্ট লেয়ার রিসেট হয়েছে");
                }}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                ↺ রিসেট
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex gap-1">
            {(["58mm", "80mm", "A4"] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setPreviewSize(sz);
                  printVoterSlip(sampleVoter, sz, layout);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold cursor-pointer transition"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9V4h12v5M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <rect x="6" y="14" width="12" height="6" />
                </svg>
                <span>{sz}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-extrabold shadow-sm cursor-pointer transition"
          >
            {saving ? "সেভ হচ্ছে..." : "✓ ডিজাইন সেভ করুন"}
          </button>
        </div>
      </div>

      {mode === "template" ? (
        <SlipTemplateDesigner
          layout={layout}
          setLayout={setLayout}
          sampleVoter={sampleVoter}
          previewSize={previewSize}
          onChangePreviewSize={setPreviewSize}
          onUploadAsset={onUploadAsset}
          onToast={onToast}
          onError={onError}
        />
      ) : mode === "freeform" ? (
        <div
          tabIndex={0}
          onKeyDown={(e) => {
            const tag = (e.target as HTMLElement)?.tagName;
            if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
              e.preventDefault();
              handleUndo();
              return;
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
              e.preventDefault();
              handleRedo();
              return;
            }
            if (!selectedLayer || selectedLayer.locked) return;
            const step = e.shiftKey ? 5 : 1;
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              updateSelectedLayer({ x: Math.max(0, selectedLayer.x - step) });
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              updateSelectedLayer({ x: Math.min(92, selectedLayer.x + step) });
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              updateSelectedLayer({ y: Math.max(0, selectedLayer.y - step) });
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              updateSelectedLayer({ y: Math.min(95, selectedLayer.y + step) });
            }
          }}
          className="space-y-3 min-w-0 w-full outline-none"
        >
          {/* Photoshop Top Tool Options Bar */}
          <div className="bg-slate-900 text-slate-100 rounded-2xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-sm border border-slate-700">
            <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-bold">
              <span className="px-2 py-1 rounded-lg bg-blue-600 text-white text-[10px] font-extrabold">
                {activeTool === "transform" ? "ফ্রি ট্রান্সফর্ম (৪ পাশ)" : "মুভ টুল"}
              </span>
              {selectedLayer && (
                <div className="inline-flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-lg px-1.5 py-0.5">
                  <span className="text-[10px] text-slate-300 hidden sm:inline">৪ পাশ স্কেল:</span>
                  <button
                    type="button"
                    disabled={selectedLayer.locked}
                    onClick={() => scaleSelectedLayer(0.9)}
                    className="px-2 py-0.5 rounded bg-slate-700 hover:bg-blue-600 disabled:opacity-40 text-white text-[10px] cursor-pointer"
                    title="৪ পাশ সমান ১০% ছোট করুন"
                  >
                    − ছোট
                  </button>
                  <button
                    type="button"
                    disabled={selectedLayer.locked}
                    onClick={() => scaleSelectedLayer(1.1)}
                    className="px-2 py-0.5 rounded bg-slate-700 hover:bg-blue-600 disabled:opacity-40 text-white text-[10px] cursor-pointer"
                    title="৪ পাশ সমান ১০% বড় করুন"
                  >
                    + বড়
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowRulers((v) => !v)}
                className={`px-2 py-1 rounded-lg text-[10px] border cursor-pointer transition ${
                  showRulers
                    ? "bg-blue-600/25 border-blue-500 text-blue-200"
                    : "bg-slate-800 border-slate-700 text-slate-400"
                }`}
              >
                স্কেল {showRulers ? "ON" : "OFF"}
              </button>
              <div className="inline-flex items-center rounded-lg bg-slate-800 border border-slate-700 p-0.5">
                {[0.8, 1, 1.15].map((zm) => (
                  <button
                    key={zm}
                    type="button"
                    onClick={() => setCanvasZoom(zm)}
                    className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${
                      canvasZoom === zm
                        ? "bg-blue-600 text-white"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {Math.round(zm * 100)}%
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="inline-flex rounded-lg bg-slate-800 border border-slate-700 p-0.5 text-[10px] font-bold">
                {(["58mm", "80mm", "A4"] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setPreviewSize(sz)}
                    className={`px-2 py-0.5 rounded cursor-pointer transition ${
                      previewSize === sz
                        ? "bg-blue-600 text-white"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              {selectedLayer && (
                <span className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-[10px] font-bold text-sky-300">
                  X:{selectedLayer.x}% Y:{selectedLayer.y}% W:{selectedLayer.width}%
                </span>
              )}
            </div>
          </div>

          <div className="grid xl:grid-cols-12 gap-4 items-start min-w-0 w-full">
            {/* LEFT + CENTER: Photoshop Tool Rail + Dark Canvas Studio */}
            <div className="xl:col-span-8 flex items-stretch gap-2 bg-slate-800 border border-slate-700 rounded-2xl p-2.5 sm:p-3.5 shadow-md min-w-0 w-full">
              {/* Vertical Left Photoshop Tool Rail */}
              <div className="w-10 sm:w-11 shrink-0 bg-slate-900 border border-slate-700 rounded-xl py-2 px-1 flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTool("move")}
                  title="মুভ টুল (V)"
                  className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition ${
                    activeTool === "move"
                      ? "bg-blue-600 text-white shadow"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTool("transform")}
                  title="ফ্রি ট্রান্সফর্ম — ৪ পাশ ছোট-বড় ও ঘূর্ণন (T)"
                  className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition ${
                    activeTool === "transform"
                      ? "bg-blue-600 text-white shadow"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="5" y="5" width="14" height="14" rx="1" strokeDasharray="3 2" />
                    <rect x="2" y="2" width="4" height="4" fill="currentColor" />
                    <rect x="18" y="2" width="4" height="4" fill="currentColor" />
                    <rect x="2" y="18" width="4" height="4" fill="currentColor" />
                    <rect x="18" y="18" width="4" height="4" fill="currentColor" />
                  </svg>
                </button>

                <div className="w-6 h-px bg-slate-700 my-0.5" />

                <button
                  type="button"
                  onClick={() => addNewLayer("custom_text")}
                  title="+ টেক্সট যোগ করুন"
                  className="w-8 h-8 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white flex items-center justify-center text-xs font-black cursor-pointer"
                >
                  T+
                </button>
                <button
                  type="button"
                  onClick={() => addNewLayer("badge")}
                  title="+ ব্যাজ বক্স যোগ করুন"
                  className="w-8 h-8 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="6" width="18" height="12" rx="4" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => addNewLayer("image")}
                  title="+ ছবি / প্রতীক যোগ করুন"
                  className="w-8 h-8 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <path d="M21 15l-5-5L5 21" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => addNewLayer("field")}
                  title="+ ভোটার ফিল্ড যোগ করুন"
                  className="w-8 h-8 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M4 7h16M4 12h16M4 17h10" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => addNewLayer("divider")}
                  title="+ কাটিং রেখা যোগ করুন"
                  className="w-8 h-8 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M3 12h18" strokeDasharray="3 3" />
                  </svg>
                </button>

                <div className="w-6 h-px bg-slate-700 my-0.5" />

                {selectedLayer && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const copy: FreeformLayer = {
                          ...selectedLayer,
                          id: `layer-${Date.now()}`,
                          label: `${selectedLayer.label} কপি`,
                          x: Math.min(85, selectedLayer.x + 4),
                          y: Math.min(90, selectedLayer.y + 4),
                        };
                        updateLayers((prev) => [...prev, copy]);
                        setSelectedId(copy.id);
                      }}
                      title="লেয়ার ডুপ্লিকেট করুন"
                      className="w-8 h-8 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white flex items-center justify-center cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSelectedLayer({ locked: !selectedLayer.locked })}
                      title={selectedLayer.locked ? "আনলক করুন" : "লক করুন"}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                        selectedLayer.locked
                          ? "bg-amber-500/20 text-amber-300"
                          : "text-slate-300 hover:bg-slate-800 hover:text-white"
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="4" y="11" width="16" height="10" rx="2" />
                        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const rem = layers.filter((l) => l.id !== selectedLayer.id);
                        updateLayers(() => rem);
                        setSelectedId(rem[0]?.id || "");
                      }}
                      title="লেয়ার ডিলিট করুন"
                      className="w-8 h-8 rounded-lg text-rose-400 hover:bg-rose-500/20 flex items-center justify-center cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                      </svg>
                    </button>
                  </>
                )}
              </div>

              {/* Center Dark Studio Canvas Area with Rulers & Zoom */}
              <div className="flex-1 min-w-0 overflow-auto flex flex-col items-center justify-start py-2">
                <div
                  className="origin-top transition-transform"
                  style={{
                    transform: `scale(${canvasZoom})`,
                    width:
                      previewSize === "58mm"
                        ? "260px"
                        : previewSize === "80mm"
                        ? "330px"
                        : "380px",
                    maxWidth: "100%",
                  }}
                >
                  {showRulers && (
                    <div className="flex justify-between text-[8px] font-mono text-slate-400 px-1 pb-0.5 border-b border-slate-600 mb-1 select-none">
                      <span>0</span><span>20</span><span>40</span><span>60</span><span>80</span><span>100%</span>
                    </div>
                  )}

                  <div className="flex items-stretch">
                    {showRulers && (
                      <div className="w-4 shrink-0 flex flex-col justify-between text-[7px] font-mono text-slate-400 pr-1 border-r border-slate-600 mr-1 select-none">
                        <span>0</span><span>25</span><span>50</span><span>75</span><span>100</span>
                      </div>
                    )}

                    <div
                      ref={canvasRef}
                      onClick={() => setRightTab("global")}
                      className="relative bg-white text-slate-900 rounded-xl shadow-2xl flex-1 min-w-0 overflow-hidden select-none touch-none transition-all"
                      style={{
                        height: `${canvasHeight}px`,
                        border: `2px ${layout.borderStyle} ${
                          previewSize !== "A4" && layout.templateId
                            ? "#0f172a"
                            : layout.accentColor
                        }`,
                        fontFamily: fontMeta.cssFamily,
                        backgroundImage: showGridOverlay
                          ? "linear-gradient(to right, rgba(37,99,235,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(37,99,235,0.08) 1px, transparent 1px)"
                          : undefined,
                        backgroundSize: showGridOverlay ? "17px 17px" : undefined,
                      }}
                    >
                      {layers
                        .filter((l) => l.visible)
                        .map((layer, idx) => {
                          const isSel = layer.id === selectedLayer?.id;
                          const fSize = Math.max(8, Math.round(layer.fontSize * layout.fontScale));

                          return (
                            <div
                              key={layer.id}
                              onPointerDown={(e) => handleCanvasPointerDown(e, layer)}
                              onPointerMove={handleCanvasPointerMove}
                              onPointerUp={handleCanvasPointerUp}
                              onPointerCancel={handleCanvasPointerUp}
                              className={`absolute transition-shadow ${
                                layer.locked ? "cursor-not-allowed" : "cursor-move"
                              } ${
                                isSel
                                  ? "ring-2 ring-blue-500 ring-offset-1 shadow-sm"
                                  : "hover:ring-1 hover:ring-blue-300"
                              }`}
                              style={{
                                left: `${layer.x}%`,
                                top: `${layer.y}%`,
                                width: `${layer.width}%`,
                                fontSize: `${fSize}px`,
                                fontWeight: layer.fontWeight,
                                fontStyle: layer.italic ? "italic" : "normal",
                                textDecoration: layer.underline ? "underline" : undefined,
                                letterSpacing: layer.letterSpacing
                                  ? `${layer.letterSpacing}px`
                                  : undefined,
                                textAlign: layer.align,
                                color: layer.color,
                                backgroundColor: layer.bgColor,
                                border:
                                  layer.type === "divider"
                                    ? "none"
                                    : `${layer.borderWidth}px solid ${layer.borderColor}`,
                                borderBottom:
                                  layer.type === "divider"
                                    ? `${Math.max(1, layer.borderWidth)}px dashed ${layer.borderColor}`
                                    : undefined,
                                borderRadius: `${layer.borderRadius}px`,
                                padding: layer.type === "divider" ? 0 : `${layer.padding}px`,
                                opacity: layer.opacity,
                                transform: `rotate(${layer.rotation}deg)`,
                                boxShadow: layer.shadow
                                  ? "0 3px 10px rgba(15,23,42,0.18)"
                                  : undefined,
                                zIndex: layer.type === "watermark" ? 1 : idx + 2,
                                lineHeight: layer.lineHeight ?? 1.25,
                              }}
                            >
                              {isSel && !layer.locked && activeTool === "transform" && (
                                <>
                                  {/* Top Rotation Handle */}
                                  <div
                                    onPointerDown={(e) => handleTransformPointerDown(e, layer, "rotate")}
                                    onPointerMove={handleCanvasPointerMove}
                                    onPointerUp={handleCanvasPointerUp}
                                    title="টেনে ঘোরান (Rotate)"
                                    className="absolute left-1/2 -translate-x-1/2 -top-4 w-3 h-3 rounded-full bg-amber-400 border-2 border-white shadow cursor-grab z-30"
                                  />
                                  {/* 4 Corner Proportional Scale Handles */}
                                  <div
                                    onPointerDown={(e) => handleTransformPointerDown(e, layer, "nw")}
                                    onPointerMove={handleCanvasPointerMove}
                                    onPointerUp={handleCanvasPointerUp}
                                    title="বাম-উপর থেকে ছোট-বড় করুন"
                                    className="absolute -left-1.5 -top-1.5 w-3 h-3 rounded-xs bg-blue-600 border-2 border-white shadow cursor-nwse-resize z-30"
                                  />
                                  <div
                                    onPointerDown={(e) => handleTransformPointerDown(e, layer, "ne")}
                                    onPointerMove={handleCanvasPointerMove}
                                    onPointerUp={handleCanvasPointerUp}
                                    title="ডান-উপর থেকে ছোট-বড় করুন"
                                    className="absolute -right-1.5 -top-1.5 w-3 h-3 rounded-xs bg-blue-600 border-2 border-white shadow cursor-nesw-resize z-30"
                                  />
                                  <div
                                    onPointerDown={(e) => handleTransformPointerDown(e, layer, "sw")}
                                    onPointerMove={handleCanvasPointerMove}
                                    onPointerUp={handleCanvasPointerUp}
                                    title="বাম-নিচ থেকে ছোট-বড় করুন"
                                    className="absolute -left-1.5 -bottom-1.5 w-3 h-3 rounded-xs bg-blue-600 border-2 border-white shadow cursor-nesw-resize z-30"
                                  />
                                  <div
                                    onPointerDown={(e) => handleTransformPointerDown(e, layer, "se")}
                                    onPointerMove={handleCanvasPointerMove}
                                    onPointerUp={handleCanvasPointerUp}
                                    title="ডান-নিচ থেকে ছোট-বড় করুন"
                                    className="absolute -right-1.5 -bottom-1.5 w-3 h-3 rounded-xs bg-blue-600 border-2 border-white shadow cursor-nwse-resize z-30"
                                  />
                                  {/* Left & Right Width Handles */}
                                  <div
                                    onPointerDown={(e) => handleTransformPointerDown(e, layer, "w")}
                                    onPointerMove={handleCanvasPointerMove}
                                    onPointerUp={handleCanvasPointerUp}
                                    title="বাম পাশ থেকে প্রস্থ বদলান"
                                    className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-4 rounded-full bg-white border-2 border-blue-600 shadow cursor-ew-resize z-30"
                                  />
                                  <div
                                    onPointerDown={(e) => handleTransformPointerDown(e, layer, "e")}
                                    onPointerMove={handleCanvasPointerMove}
                                    onPointerUp={handleCanvasPointerUp}
                                    title="ডান পাশ থেকে প্রস্থ বদলান"
                                    className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-2.5 h-4 rounded-full bg-white border-2 border-blue-600 shadow cursor-ew-resize z-30"
                                  />
                                </>
                              )}
                      {(layer.type === "logo" || layer.type === "image") &&
                        (layer.imageUrl || (layer.type === "logo" && layout.logoUrl) ? (
                          <img
                            src={layer.imageUrl || layout.logoUrl}
                            alt={layer.label}
                            className={
                              layer.id.includes("symbol")
                                ? "w-full aspect-square object-contain block pointer-events-none"
                                : layer.borderRadius && layer.borderRadius >= 900
                                ? "w-full aspect-square object-cover object-top block pointer-events-none"
                                : "w-full aspect-[4/5] object-cover object-top block pointer-events-none"
                            }
                            style={{
                              borderRadius: layer.borderRadius
                                ? `${Math.max(0, layer.borderRadius - layer.borderWidth)}px`
                                : undefined,
                            }}
                          />
                        ) : (
                          <div className="border border-dashed border-blue-300 rounded-lg py-2 text-[10px] text-blue-600 text-center">
                            ছবি যোগ করুন
                          </div>
                        ))}

                      {layer.type === "watermark" && (
                        <div className="pointer-events-none text-center">
                          {(layer.imageUrl || layout.watermarkImageUrl) && (
                            <img
                              src={layer.imageUrl || layout.watermarkImageUrl}
                              alt="wm"
                              className="max-h-20 object-contain mx-auto"
                            />
                          )}
                          {(layer.text ?? layout.watermarkText) && (
                            <span>{layer.text ?? layout.watermarkText}</span>
                          )}
                        </div>
                      )}

                      {layer.type === "serial" && (
                        <div>
                          {layout.fieldLabels.serial_no}: {sampleVoter.serial_no}
                        </div>
                      )}

                      {layer.type === "field" && layer.fieldKey && (
                        <div>
                          <span className="text-slate-500 font-normal">
                            {layout.fieldLabels[layer.fieldKey]}:{" "}
                          </span>
                          <strong>{(sampleVoter as any)[layer.fieldKey] || "-"}</strong>
                        </div>
                      )}

                      {layer.type === "fields_table" && (
                        <div className="divide-y divide-dotted divide-slate-200 text-left">
                          {(() => {
                            const keys = layout.fieldOrder.filter((k) =>
                              k === "serial_no"
                                ? !!(layout.visibleFields.serial_no || layout.showSerialBadge)
                                : !!layout.visibleFields[k]
                            );
                            if (layout.showSerialBadge && !keys.includes("serial_no")) {
                              keys.splice(1, 0, "serial_no");
                            }
                            return keys;
                          })().map((k) => (
                              <div key={k} className="flex items-start py-0.5 gap-1.5">
                                <span className="inline-flex items-center gap-1 w-[39%] shrink-0 text-slate-600 font-semibold leading-tight">
                                  {layout.showFieldIcons !== false && (
                                    <span
                                      className="inline-flex items-center justify-center shrink-0"
                                      dangerouslySetInnerHTML={{
                                        __html: getSlipFieldIconSvg(
                                          k,
                                          layout.accentColor || "#0f172a",
                                          11
                                        ),
                                      }}
                                    />
                                  )}
                                  <span>{layout.fieldLabels[k] || k}</span>
                                </span>
                                <span className="font-bold leading-tight">:</span>
                                <span className="flex-1 font-bold text-slate-900 break-words leading-tight">
                                  {(sampleVoter as any)[k] || "-"}
                                </span>
                              </div>
                            ))}
                        </div>
                      )}

                      {(layer.type === "header" ||
                        layer.type === "candidate" ||
                        layer.type === "slogan" ||
                        layer.type === "footer" ||
                        layer.type === "custom_text" ||
                        layer.type === "badge") && (
                        <div>
                          {(layer.text ??
                            (layer.type === "header"
                              ? layout.headerTitle
                              : layer.type === "candidate"
                              ? layout.candidateLine
                              : layer.type === "slogan"
                              ? layout.slogan
                              : layout.electionDateText))
                            .replace(/\{name\}/g, sampleVoter.name)
                            .replace(/\{serial_no\}/g, sampleVoter.serial_no)
                            .replace(/\{ward_name\}/g, sampleVoter.ward_name)
                            .replace(/\{address_full\}/g, sampleVoter.address_full)}
                        </div>
                      )}
                    </div>
                  );
                })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

          {/* RIGHT: Properties Inspector, Layers & Global Settings */}
          <div className="xl:col-span-4 bg-white border border-blue-100 rounded-2xl p-4 shadow-xs space-y-3 min-w-0 w-full overflow-hidden">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-blue-50 border border-blue-100">
              <button
                type="button"
                onClick={() => setRightTab("layer")}
                className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition inline-flex items-center justify-center gap-1 ${
                  rightTab === "layer"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                <span>প্রোপার্টি</span>
              </button>
              <button
                type="button"
                onClick={() => setRightTab("layers")}
                className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition inline-flex items-center justify-center gap-1 ${
                  rightTab === "layers"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                <span>লেয়ার ({layers.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setRightTab("global")}
                className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition inline-flex items-center justify-center gap-1 ${
                  rightTab === "global"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                <span>গ্লোবাল</span>
              </button>
            </div>

            {rightTab === "layers" ? (
              <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-0.5">
                {[...layers].reverse().map((l) => {
                  const active = l.id === selectedLayer?.id;
                  return (
                    <div
                      key={l.id}
                      onClick={() => {
                        setSelectedId(l.id);
                        setRightTab("layer");
                      }}
                      className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border text-xs cursor-pointer transition ${
                        active
                          ? "bg-blue-50 border-blue-300 text-blue-900 font-bold"
                          : "bg-slate-50/70 border-slate-100 text-slate-700 hover:bg-blue-50/40"
                      }`}
                    >
                      <span className="truncate text-[11px]">{l.label}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          title="উপরে তুলুন"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveLayerOrder(l.id, 1);
                          }}
                          className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[9px] cursor-pointer"
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          title="নিচে নামান"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveLayerOrder(l.id, -1);
                          }}
                          className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[9px] cursor-pointer"
                        >
                          ▼
                        </button>
                        <button
                          type="button"
                          title={l.locked ? "আনলক" : "লক"}
                          onClick={(e) => {
                            e.stopPropagation();
                            updateLayers((prev) =>
                              prev.map((x) =>
                                x.id === l.id ? { ...x, locked: !x.locked } : x
                              )
                            );
                          }}
                          className="px-1.5 py-1 rounded bg-white border border-slate-200 text-slate-600 cursor-pointer text-[10px]"
                        >
                          {l.locked ? "🔒" : "🔓"}
                        </button>
                        <button
                          type="button"
                          title={l.visible ? "লুকান" : "দেখান"}
                          onClick={(e) => {
                            e.stopPropagation();
                            updateLayers((prev) =>
                              prev.map((x) =>
                                x.id === l.id ? { ...x, visible: !x.visible } : x
                              )
                            );
                          }}
                          className={`px-1.5 py-1 rounded border text-[10px] cursor-pointer ${
                            l.visible
                              ? "bg-white border-blue-200 text-blue-700"
                              : "bg-slate-100 border-slate-200 text-slate-400"
                          }`}
                        >
                          {l.visible ? "👁" : "—"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : rightTab === "layer" && selectedLayer ? (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-blue-50">
                  <input
                    value={selectedLayer.label}
                    onChange={(e) => updateSelectedLayer({ label: e.target.value })}
                    className="font-extrabold text-slate-900 bg-slate-50 border border-blue-100 rounded-lg px-2.5 py-1 text-xs w-44"
                  />
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const copy: FreeformLayer = {
                          ...selectedLayer,
                          id: `layer-${Date.now()}`,
                          label: `${selectedLayer.label} কপি`,
                          x: Math.min(85, selectedLayer.x + 4),
                          y: Math.min(90, selectedLayer.y + 4),
                        };
                        updateLayers((prev) => [...prev, copy]);
                        setSelectedId(copy.id);
                      }}
                      className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold text-[10px] cursor-pointer"
                    >
                      ডুপ্লিকেট
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const rem = layers.filter((l) => l.id !== selectedLayer.id);
                        updateLayers(() => rem);
                        setSelectedId(rem[0]?.id || "");
                      }}
                      className="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 font-bold text-[10px] cursor-pointer"
                    >
                      ডিলিট
                    </button>
                  </div>
                </div>

                {(selectedLayer.type === "custom_text" ||
                  selectedLayer.type === "badge" ||
                  selectedLayer.type === "header" ||
                  selectedLayer.type === "candidate" ||
                  selectedLayer.type === "slogan" ||
                  selectedLayer.type === "footer" ||
                  selectedLayer.type === "watermark") && (
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600">
                      টেক্সট (ডাইনামিক: {"{name}"}, {"{serial_no}"}, {"{ward_name}"})
                    </label>
                    <input
                      value={selectedLayer.text ?? ""}
                      onChange={(e) => updateSelectedLayer({ text: e.target.value })}
                      className="w-full mt-1 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2 text-xs select-text"
                    />
                  </div>
                )}

                {selectedLayer.type === "field" && (
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600">
                      ভোটার ফিল্ড নির্বাচন
                    </label>
                    <div className="mt-1">
                      <PrintCustomSelect
                        title="ভোটার ফিল্ড"
                        value={selectedLayer.fieldKey || "name"}
                        onChange={(v) =>
                          updateSelectedLayer({
                            fieldKey: v as SlipFieldKey,
                            label:
                              VOTER_FIELD_OPTIONS.find((o) => o.value === v)?.label || v,
                          })
                        }
                        options={VOTER_FIELD_OPTIONS}
                      />
                    </div>
                  </div>
                )}

                {(selectedLayer.type === "logo" ||
                  selectedLayer.type === "image" ||
                  selectedLayer.type === "watermark") && (
                  <div className="space-y-2 bg-slate-50 border border-blue-100 rounded-xl p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700">ছবির লিংক বা আপলোড</span>
                      <label className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[10px] font-bold cursor-pointer">
                        {uploadingKind ? "আপলোড..." : "আপলোড"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleFileChange(
                              e,
                              selectedLayer.type === "watermark" ? "watermark" : "logo"
                            )
                          }
                        />
                      </label>
                    </div>
                    <input
                      value={selectedLayer.imageUrl || ""}
                      onChange={(e) => updateSelectedLayer({ imageUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full bg-white border border-blue-100 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                    {selectedLayer.type !== "watermark" && (
                      <div className="space-y-1.5 pt-1 border-t border-blue-100 min-w-0 w-full">
                        <input
                          type="text"
                          value={symbolSearch}
                          onChange={(e) => setSymbolSearch(e.target.value)}
                          placeholder="প্রতীক খুঁজুন (যেমন: মোরগ, হাঁস, হরিণ)..."
                          className="w-full bg-white border border-blue-100 rounded-lg px-2.5 py-1 text-[11px] select-text"
                        />
                        <div
                          className="flex gap-1.5 overflow-x-auto pb-1 w-full max-w-full"
                          style={{ WebkitOverflowScrolling: "touch" }}
                        >
                          {BUILTIN_ELECTION_SYMBOLS.filter((s) =>
                            symbolSearch.trim()
                              ? s.name
                                  .normalize("NFC")
                                  .toLowerCase()
                                  .includes(symbolSearch.trim().normalize("NFC").toLowerCase())
                              : true
                          ).map((sym) => {
                            const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" style="color:#0f172a;display:block;">${sym.svgInner}</svg>`;
                            const dataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
                            return (
                              <button
                                key={sym.id}
                                type="button"
                                onClick={() => {
                                  updateSelectedLayer({ imageUrl: dataUri });
                                  onToast(`প্রতীক "${sym.name}" সেট হয়েছে ✓`);
                                }}
                                className="shrink-0 w-14 rounded-lg p-1.5 border border-slate-200 bg-white hover:bg-blue-50 flex flex-col items-center gap-0.5 cursor-pointer"
                              >
                                <span
                                  dangerouslySetInnerHTML={{
                                    __html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" style="color:#0f172a;display:block;">${sym.svgInner}</svg>`,
                                  }}
                                />
                                <span className="text-[9px] font-bold truncate w-full text-center text-slate-700">
                                  {sym.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Photoshop Nudge & Align Quick Controls */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 bg-slate-50 border border-blue-100 rounded-xl p-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateSelectedLayer({ x: Math.max(0, selectedLayer.x - 1) })}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-blue-50 text-xs font-bold cursor-pointer"
                      title="বামে ১%"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSelectedLayer({ y: Math.max(0, selectedLayer.y - 1) })}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-blue-50 text-xs font-bold cursor-pointer"
                      title="উপরে ১%"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSelectedLayer({ y: Math.min(95, selectedLayer.y + 1) })}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-blue-50 text-xs font-bold cursor-pointer"
                      title="নিচে ১%"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSelectedLayer({ x: Math.min(92, selectedLayer.x + 1) })}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-blue-50 text-xs font-bold cursor-pointer"
                      title="ডানে ১%"
                    >
                      →
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedLayer({
                          x: Math.max(0, Math.round((100 - selectedLayer.width) / 2)),
                        })
                      }
                      className="px-2 py-1 rounded-lg bg-white border border-blue-200 hover:bg-blue-50 text-[10px] font-bold text-blue-700 cursor-pointer"
                      title="ক্যানভাসের মাঝখানে আনুন"
                    >
                      মাঝে আনুন
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSelectedLayer({ x: 4, width: 92 })}
                      className="px-2 py-1 rounded-lg bg-white border border-blue-200 hover:bg-blue-50 text-[10px] font-bold text-blue-700 cursor-pointer"
                      title="পূর্ণ প্রস্থ"
                    >
                      ১০০% প্রস্থ
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold">X ({selectedLayer.x}%)</label>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={selectedLayer.x}
                      onChange={(e) => updateSelectedLayer({ x: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold">Y ({selectedLayer.y}%)</label>
                    <input
                      type="range"
                      min={0}
                      max={94}
                      value={selectedLayer.y}
                      onChange={(e) => updateSelectedLayer({ y: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold">প্রস্থ ({selectedLayer.width}%)</label>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={selectedLayer.width}
                      onChange={(e) => updateSelectedLayer({ width: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold">
                      ফন্ট সাইজ ({selectedLayer.fontSize}px)
                    </label>
                    <input
                      type="range"
                      min={8}
                      max={38}
                      value={selectedLayer.fontSize}
                      onChange={(e) => updateSelectedLayer({ fontSize: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold">
                      ঘূর্ণন ({selectedLayer.rotation}°)
                    </label>
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      value={selectedLayer.rotation}
                      onChange={(e) => updateSelectedLayer({ rotation: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold">
                      অপাসিটি ({Math.round(selectedLayer.opacity * 100)}%)
                    </label>
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.05}
                      value={selectedLayer.opacity}
                      onChange={(e) => updateSelectedLayer({ opacity: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold">
                      প্যাডিং ({selectedLayer.padding}px)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={16}
                      value={selectedLayer.padding}
                      onChange={(e) => updateSelectedLayer({ padding: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {(["left", "center", "right"] as const).map((al) => (
                    <button
                      key={al}
                      type="button"
                      onClick={() => updateSelectedLayer({ align: al })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        selectedLayer.align === al
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      {al === "left" ? "বামে" : al === "center" ? "মাঝে" : "ডানে"}
                    </button>
                  ))}
                  {(["normal", "bold", "extrabold"] as const).map((fw) => (
                    <button
                      key={fw}
                      type="button"
                      onClick={() => updateSelectedLayer({ fontWeight: fw })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        selectedLayer.fontWeight === fw
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      {fw === "normal" ? "নরমাল" : fw === "bold" ? "বোল্ড" : "হেভি"}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => updateSelectedLayer({ italic: !selectedLayer.italic })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold italic border cursor-pointer ${
                      selectedLayer.italic
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                    title="ইটালিক"
                  >
                    I
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedLayer({ underline: !selectedLayer.underline })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold underline border cursor-pointer ${
                      selectedLayer.underline
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                    title="আন্ডারলাইন"
                  >
                    U
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedLayer({ shadow: !selectedLayer.shadow })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      selectedLayer.shadow
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                    title="শ্যাডো / ছায়া"
                  >
                    ছায়া
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold">
                      লাইন হাইট ({(selectedLayer.lineHeight ?? 1.25).toFixed(2)})
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={2}
                      step={0.05}
                      value={selectedLayer.lineHeight ?? 1.25}
                      onChange={(e) => updateSelectedLayer({ lineHeight: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold">
                      অক্ষর ফাঁকা ({selectedLayer.letterSpacing ?? 0}px)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={4}
                      step={0.5}
                      value={selectedLayer.letterSpacing ?? 0}
                      onChange={(e) =>
                        updateSelectedLayer({ letterSpacing: Number(e.target.value) })
                      }
                      className="w-full accent-blue-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold">টেক্সট রঙ</label>
                    <input
                      type="color"
                      value={selectedLayer.color.startsWith("#") ? selectedLayer.color : "#0f172a"}
                      onChange={(e) => updateSelectedLayer({ color: e.target.value })}
                      className="w-full h-8 rounded-lg cursor-pointer mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold">ব্যাকগ্রাউন্ড</label>
                    <div className="flex items-center gap-1 mt-0.5">
                      <input
                        type="color"
                        value={
                          selectedLayer.bgColor.startsWith("#") ? selectedLayer.bgColor : "#eff6ff"
                        }
                        onChange={(e) => updateSelectedLayer({ bgColor: e.target.value })}
                        className="w-full h-8 rounded-lg cursor-pointer"
                      />
                      <button
                        type="button"
                        title="স্বচ্ছ করুন"
                        onClick={() => updateSelectedLayer({ bgColor: "transparent" })}
                        className="px-1.5 py-1.5 rounded bg-slate-100 text-[9px] font-bold cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold">বর্ডার রঙ</label>
                    <input
                      type="color"
                      value={
                        selectedLayer.borderColor.startsWith("#")
                          ? selectedLayer.borderColor
                          : "#2563eb"
                      }
                      onChange={(e) => updateSelectedLayer({ borderColor: e.target.value })}
                      className="w-full h-8 rounded-lg cursor-pointer mt-0.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold">
                      বর্ডার ({selectedLayer.borderWidth}px)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={6}
                      value={selectedLayer.borderWidth}
                      onChange={(e) => updateSelectedLayer({ borderWidth: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] text-slate-500 font-bold">
                        রাউন্ড ({selectedLayer.borderRadius}px)
                      </label>
                      <button
                        type="button"
                        onClick={() => updateSelectedLayer({ borderRadius: 999 })}
                        className="text-[9px] font-bold text-blue-600 hover:underline cursor-pointer"
                      >
                        গোল
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={50}
                      value={Math.min(50, selectedLayer.borderRadius)}
                      onChange={(e) => updateSelectedLayer({ borderRadius: Number(e.target.value) })}
                      className="w-full accent-blue-600"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">
                    ক্যানভাসের উচ্চতা ({canvasHeight}px)
                  </label>
                  <input
                    type="range"
                    min={340}
                    max={780}
                    step={10}
                    value={canvasHeight}
                    onChange={(e) =>
                      setLayout((p) => ({ ...p, canvasHeightPx: Number(e.target.value) }))
                    }
                    className="w-full mt-1 accent-blue-600"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600">বর্ডার রঙ</label>
                    <input
                      type="color"
                      value={layout.accentColor}
                      onChange={(e) => setLayout((p) => ({ ...p, accentColor: e.target.value }))}
                      className="w-full h-9 mt-1 rounded-lg cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600">বর্ডার স্টাইল</label>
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
                <div>
                  <p className="text-[11px] font-bold text-slate-700 mb-1.5">
                    টেবিল ফিল্ড অর্ডার ও লেবেল
                  </p>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {layout.fieldOrder.map((key) => (
                      <div
                        key={key}
                        draggable
                        onDragStart={() => setDragFieldKey(key)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleFieldDrop(key)}
                        className="flex items-center justify-between gap-2 bg-slate-50 border border-blue-100 rounded-lg px-2.5 py-1.5 cursor-grab"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-slate-400">⋮⋮</span>
                          <input
                            type="checkbox"
                            checked={layout.visibleFields[key]}
                            onChange={(e) =>
                              setLayout((p) => ({
                                ...p,
                                visibleFields: {
                                  ...p.visibleFields,
                                  [key]: e.target.checked,
                                },
                              }))
                            }
                          />
                          <input
                            value={layout.fieldLabels[key]}
                            onChange={(e) =>
                              setLayout((p) => ({
                                ...p,
                                fieldLabels: {
                                  ...p.fieldLabels,
                                  [key]: e.target.value,
                                },
                              }))
                            }
                            className="bg-white border border-blue-100 rounded px-2 py-0.5 text-xs font-semibold w-28"
                          />
                        </div>
                        <span className="text-[10px] text-slate-400">{key}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
      ) : (
        /* STRUCTURED CLASSIC TEMPLATE MODE */
        <div className="grid lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 bg-white border border-blue-100 rounded-2xl p-4 shadow-xs space-y-4">
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] font-semibold text-slate-600">হেডার শিরোনাম</label>
                <input
                  value={layout.headerTitle}
                  onChange={(e) => setLayout((p) => ({ ...p, headerTitle: e.target.value }))}
                  className="w-full mt-1 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">প্রার্থীর লাইন</label>
                <input
                  value={layout.candidateLine}
                  onChange={(e) => setLayout((p) => ({ ...p, candidateLine: e.target.value }))}
                  className="w-full mt-1 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">স্লোগান</label>
                <input
                  value={layout.slogan}
                  onChange={(e) => setLayout((p) => ({ ...p, slogan: e.target.value }))}
                  className="w-full mt-1 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">ভোটের তারিখ/সময়</label>
                <input
                  value={layout.electionDateText}
                  onChange={(e) => setLayout((p) => ({ ...p, electionDateText: e.target.value }))}
                  className="w-full mt-1 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2"
                />
              </div>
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
          </div>

          <div className="lg:col-span-5 bg-blue-50/50 border border-blue-200 rounded-2xl p-4 flex flex-col items-center">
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
              <div className="relative z-10 space-y-2 text-center">
                <p className="font-extrabold" style={{ color: layout.accentColor }}>
                  {layout.headerTitle}
                </p>
                <p className="text-slate-600 text-xs">{layout.candidateLine}</p>
                {layout.showSerialBadge && layout.visibleFields.serial_no && (
                  <p className="font-extrabold py-1" style={{ color: layout.accentColor }}>
                    {layout.fieldLabels.serial_no}: {sampleVoter.serial_no}
                  </p>
                )}
                <div className="text-left divide-y divide-dotted divide-slate-200 text-xs">
                  {layout.fieldOrder
                    .filter((k) => k !== "serial_no" && layout.visibleFields[k])
                    .map((k) => (
                      <div key={k} className="flex justify-between py-1 gap-2">
                        <span className="text-slate-500">{layout.fieldLabels[k]}</span>
                        <span className="font-bold text-right">{(sampleVoter as any)[k] || "-"}</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
