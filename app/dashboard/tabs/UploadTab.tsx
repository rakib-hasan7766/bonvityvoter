"use client";

import React from "react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { AreaRow, UploadRow } from "@/lib/dashboard-types";
import {
  ParsedPdfVoter,
  UNCLEAR_FIELD_LABELS,
  exportParsedPdfToExcel,
} from "@/lib/pdf-voter-parser";
import { toBn } from "@/lib/voter-utils";

export interface PdfPreviewState {
  fileName: string;
  voters: ParsedPdfVoter[];
  unclearCount: number;
  totalPages: number;
}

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
  pdfPreview,
  onClearPdfPreview,
  onImportPdfPreview,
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
  pdfPreview: PdfPreviewState | null;
  onClearPdfPreview: () => void;
  onImportPdfPreview: () => void;
  onProcessFiles: (files: File[]) => void;
  onFileInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDeleteUpload: (u: UploadRow) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="bg-white border border-blue-100 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              এক্সেল ও PDF ভোটার আপলোড
            </h2>
            <p className="text-[11px] text-slate-500">
              PDF দিলে অটোমেটিক Excel ফরম্যাটে ভাগ হবে ও অস্পষ্ট তথ্য কার্ডে মার্ক থাকবে
            </p>
          </div>
        </div>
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
          className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl py-7 px-4 cursor-pointer text-sm transition ${
            uploadDragActive
              ? "border-blue-500 bg-blue-50 text-blue-800"
              : "border-blue-200 bg-blue-50/30 text-slate-700 hover:border-blue-400"
          } ${uploading ? "opacity-50 pointer-events-none" : ""}`}
        >
          <span className="font-bold text-center">
            {uploading
              ? "ফাইলগুলো প্রসেস হচ্ছে..."
              : "Excel বা PDF ফাইল Drag & Drop করুন বা ক্লিক করুন (.xlsx, .xls, .pdf)"}
          </span>
          <span className="text-[11px] text-slate-500 mt-1 text-center">
            একসাথে একাধিক Excel বা PDF ফাইল আপলোড করা যাবে
          </span>
          <input
            type="file"
            accept=".xlsx,.xls,.pdf"
            multiple
            disabled={uploading}
            onChange={onFileInputChange}
            className="hidden"
          />
        </label>
        {uploadMsg && (
          <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-2.5 text-xs font-semibold text-slate-800">
            {uploadMsg}
          </div>
        )}
        {uploadLogs.length > 0 && (
          <div className="space-y-1.5">
            {uploadLogs.map((l, i) => (
              <div
                key={`${l.name}-${i}`}
                className={`flex items-center justify-between text-xs px-3 py-2 rounded-xl border ${
                  l.ok
                    ? "bg-blue-50 border-blue-200 text-blue-800"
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

      {pdfPreview && (
        <div className="bg-white border-2 border-blue-200 rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <span className="inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                PDF → Excel প্রিভিউ ({toBn(pdfPreview.totalPages)} পৃষ্ঠা)
              </span>
              <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                {pdfPreview.fileName} — {toBn(pdfPreview.voters.length)} জন ভোটার
              </h3>
              {pdfPreview.unclearCount > 0 ? (
                <p className="text-xs font-semibold text-amber-700 mt-0.5">
                  ⚠️ {toBn(pdfPreview.unclearCount)} জনের কার্ডে কিছু তথ্য অস্পষ্ট পাওয়া গেছে — সেগুলো কার্ডে অটো মার্ক হয়ে যাবে।
                </p>
              ) : (
                <p className="text-xs font-semibold text-blue-700 mt-0.5">
                  ✓ সব ভোটারের তথ্য নিখুঁতভাবে পড়া হয়েছে!
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() =>
                  exportParsedPdfToExcel(pdfPreview.voters, pdfPreview.fileName)
                }
                className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold cursor-pointer transition"
              >
                ⬇ Excel (.xlsx) ডাউনলোড
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={onImportPdfPreview}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer transition"
              >
                ✓ ডাটাবেজে সেভ করুন
              </button>
              <button
                type="button"
                onClick={onClearPdfPreview}
                className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-blue-100 rounded-xl max-h-72 overflow-y-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead className="bg-blue-50 text-blue-900 sticky top-0">
                <tr>
                  <th className="p-2 border-b border-blue-100">ক্রমিক</th>
                  <th className="p-2 border-b border-blue-100">নাম</th>
                  <th className="p-2 border-b border-blue-100">ভোটার নং</th>
                  <th className="p-2 border-b border-blue-100">পিতা/স্বামী</th>
                  <th className="p-2 border-b border-blue-100">মাতা</th>
                  <th className="p-2 border-b border-blue-100">জন্ম তারিখ</th>
                  <th className="p-2 border-b border-blue-100">অস্পষ্ট ঘর</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pdfPreview.voters.slice(0, 60).map((v, idx) => (
                  <tr
                    key={`${v.voter_no}-${idx}`}
                    className={
                      v.unclear_fields.length > 0 ? "bg-amber-50/50" : "bg-white"
                    }
                  >
                    <td className="p-2 font-bold text-blue-800">{toBn(v.serial_no)}</td>
                    <td className="p-2 font-semibold text-slate-900">{v.name}</td>
                    <td className="p-2 text-slate-600">{v.voter_no}</td>
                    <td className="p-2 text-slate-600">{v.father_husband_name || "-"}</td>
                    <td className="p-2 text-slate-600">{v.mother_name || "-"}</td>
                    <td className="p-2 text-slate-600">{v.birth_date || "-"}</td>
                    <td className="p-2">
                      {v.unclear_fields.length > 0 ? (
                        <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[10px]">
                          {v.unclear_fields
                            .map((k) => UNCLEAR_FIELD_LABELS[k] || k)
                            .join(", ")}
                        </span>
                      ) : (
                        <span className="text-blue-700 font-bold">✓ ঠিক আছে</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pdfPreview.voters.length > 60 && (
            <p className="text-[11px] text-slate-500 text-center">
              প্রথম ৬০ জন প্রিভিউ দেখানো হচ্ছে; সেভ করলে সব {toBn(pdfPreview.voters.length)} জন সেভ হবে।
            </p>
          )}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-2.5">
        {uploads.map((u) => (
          <div
            key={u.id}
            className="bg-white border border-blue-100 rounded-xl p-3 flex items-center justify-between gap-2"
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
