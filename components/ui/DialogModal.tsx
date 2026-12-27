"use client";

import { useState } from "react";

export interface DialogState {
  type: "alert" | "confirm" | "prompt";
  variant?: "info" | "success" | "warning" | "error" | "danger";
  title?: string;
  message: string;
  defaultValue?: string;
  placeholder?: string;
  onOk?: (val?: string) => void;
  onCancel?: () => void;
}

export function DialogModal({
  dialog,
  onClose,
}: {
  dialog: DialogState;
  onClose: () => void;
}) {
  const [value, setValue] = useState(dialog.defaultValue || "");
  const styles: Record<string, { icon: string; grad: string; btn: string }> = {
    info: { icon: "ℹ", grad: "from-sky-500 to-sky-700", btn: "bg-sky-600" },
    success: {
      icon: "✓",
      grad: "from-emerald-500 to-emerald-700",
      btn: "bg-emerald-600",
    },
    warning: {
      icon: "⚠",
      grad: "from-amber-500 to-amber-600",
      btn: "bg-amber-600",
    },
    error: { icon: "✕", grad: "from-rose-500 to-rose-700", btn: "bg-rose-600" },
    danger: {
      icon: "⚠",
      grad: "from-rose-600 to-rose-800",
      btn: "bg-rose-600",
    },
  };
  const v = styles[dialog.variant || "info"];

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`bg-gradient-to-br ${v.grad} text-white p-5 flex items-center gap-3`}
        >
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center text-2xl font-bold">
            {v.icon}
          </div>
          <p className="font-bold text-base">{dialog.title || "বার্তা"}</p>
        </div>
        <div className="p-5">
          <p className="text-sm text-slate-700 whitespace-pre-line">
            {dialog.message}
          </p>
          {dialog.type === "prompt" && (
            <input
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={dialog.placeholder || "লিখুন..."}
              className="w-full mt-4 bg-slate-50 border rounded-xl px-4 py-2.5 text-sm select-text"
            />
          )}
          <div className="flex gap-2 mt-5">
            {dialog.type !== "alert" && (
              <button
                onClick={() => {
                  onClose();
                  dialog.onCancel?.();
                }}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 font-bold text-sm cursor-pointer"
              >
                বাতিল
              </button>
            )}
            <button
              onClick={() => {
                onClose();
                dialog.onOk?.(dialog.type === "prompt" ? value : undefined);
              }}
              className={`flex-1 py-2.5 rounded-xl text-white font-bold text-sm cursor-pointer ${v.btn}`}
            >
              {dialog.type === "confirm" ? "হ্যাঁ" : "ঠিক আছে"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
