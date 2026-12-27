"use client";

import React from "react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { AreaRow, UploadRow } from "@/lib/dashboard-types";
import { toBn } from "@/lib/voter-utils";

export function UploadTab({
  areas,
  areaMap,
  uploadAreaId,
  setUploadAreaId,
  uploadGender,
  setUploadGender,
  uploading,
  uploadDragActive,
  setUploadDragActive,
  uploadMsg,
  uploadLogs,
  uploads,
  deletingUploadId,
  onProcessFiles,
  onFileInputChange,
  onDeleteUpload,
}: {
  areas: AreaRow[];
  areaMap: Record<string, string>;
  uploadAreaId: string;
  setUploadAreaId: (id: string) => void;
  uploadGender: "male" | "female";
  setUploadGender: (g: "male" | "female") => void;
  uploading: boolean;
  uploadDragActive: boolean;
  setUploadDragActive: (v: boolean) => void;
  uploadMsg: string;
  uploadLogs: { name: string; status: string; ok: boolean }[];
  uploads: UploadRow[];
  deletingUploadId: string | null;
  onProcessFiles: (files: File[]) => void;
  onFileInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDeleteUpload: (u: UploadRow) => void;
}) {
  return (
    <div className="space-y-4">
      <h1 className="text-base font-bold text-slate-900">এক্সেল আপলোড</h1>
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <CustomSelect
            title="এলাকা"
            value={uploadAreaId}
            onChange={setUploadAreaId}
            options={areas.map((a) => ({ value: a.id, label: a.name }))}
          />
          <CustomSelect
            title="লিঙ্গ"
            value={uploadGender}
            onChange={(v) => setUploadGender(v as "male" | "female")}
            options={[
              { value: "male", label: "পুরুষ" },
              { value: "female", label: "মহিলা" },
            ]}
          />
        </div>
        <label
          onDragOver={(e) => {
            e.preventDefault();
            if (!uploading) setUploadDragActive(true);
          }}
          onDragLeave={() => setUploadDragActive(false)}
          onDrop={async (e) => {
            e.preventDefault();
            setUploadDragActive(false);
            if (uploading) return;
            const files = Array.from(e.dataTransfer.files || []);
            if (files.length > 0) await onProcessFiles(files);
          }}
          className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl py-7 px-4 cursor-pointer text-sm transition ${
            uploadDragActive
              ? "border-emerald-500 bg-emerald-50 text-emerald-800"
              : "border-slate-300 bg-slate-50/60 text-slate-700 hover:border-emerald-400"
          } ${uploading ? "opacity-50 pointer-events-none" : ""}`}
        >
          <span className="font-bold">
            {uploading
              ? "ফাইলগুলো প্রসেস হচ্ছে..."
              : "Excel ফাইল Drag & Drop করুন বা ক্লিক করুন (.xlsx, .xls)"}
          </span>
          <span className="text-[11px] text-slate-500 mt-1">
            একসাথে একাধিক ফাইল আপলোড করা যাবে
          </span>
          <input
            type="file"
            accept=".xlsx,.xls"
            multiple
            disabled={uploading}
            onChange={onFileInputChange}
            className="hidden"
          />
        </label>
        {uploadMsg && (
          <div className="bg-slate-50 border rounded-lg p-2.5 text-xs font-semibold">
            {uploadMsg}
          </div>
        )}
        {uploadLogs.length > 0 && (
          <div className="space-y-1.5">
            {uploadLogs.map((l, i) => (
              <div
                key={`${l.name}-${i}`}
                className={`flex items-center justify-between text-xs px-3 py-2 rounded-lg border ${
                  l.ok
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                <span className="truncate font-medium">{l.name}</span>
                <span className="shrink-0 font-bold ml-2">{l.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="grid sm:grid-cols-2 gap-2.5">
        {uploads.map((u) => (
          <div
            key={u.id}
            className="bg-white border rounded-xl p-3 flex items-center justify-between gap-2"
          >
            <div>
              <p className="text-xs font-semibold break-all">{u.filename}</p>
              <p className="text-[10px] text-slate-500">
                {areaMap[u.area_id] || "?"} •{" "}
                {u.gender === "female" ? "মহিলা" : "পুরুষ"} • {toBn(u.row_count)}{" "}
                জন
              </p>
            </div>
            <button
              disabled={deletingUploadId === u.id}
              onClick={() => onDeleteUpload(u)}
              className="text-xs bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-1.5 rounded-lg cursor-pointer"
            >
              ডিলিট
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
