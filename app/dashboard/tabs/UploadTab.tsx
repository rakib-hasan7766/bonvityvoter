"use client";

import React, { useState } from "react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { AreaRow, UploadRow } from "@/lib/dashboard-types";
import {
  ParsedPdfVoter,
  UNCLEAR_FIELD_LABELS,
  detectUnclearFields,
  encodeUnclearNote,
  exportParsedPdfToExcel,
} from "@/lib/pdf-voter-parser";
import {
  calcAgeFromBirth,
  coreName,
  extractWard,
  normalizeAddress,
  toBn,
} from "@/lib/voter-utils";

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
  onUpdatePdfVoter,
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
  onImportPdfPreview: (overwriteExisting?: boolean) => void;
  onUpdatePdfVoter: (index: number, updated: ParsedPdfVoter) => void;
  onProcessFiles: (files: File[]) => void;
  onFileInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDeleteUpload: (u: UploadRow) => void;
}) {
  const [previewFilter, setPreviewFilter] = useState<"all" | "unclear">("all");
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [draft, setDraft] = useState<ParsedPdfVoter | null>(null);

  const indexedVoters = pdfPreview
    ? pdfPreview.voters
        .map((v, idx) => ({ v, idx }))
        .filter(({ v }) =>
          previewFilter === "unclear" ? v.unclear_fields.length > 0 : true
        )
    : [];

  function openEdit(idx: number, v: ParsedPdfVoter) {
    setEditingIdx(idx);
    setDraft({ ...v });
  }

  function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (editingIdx === null || !draft) return;
    const addr = normalizeAddress(draft.address_full || "");
    const unclear = detectUnclearFields({
      serial_no: draft.serial_no,
      name: draft.name,
      voter_no: draft.voter_no,
      father_husband_name: draft.father_husband_name,
      mother_name: draft.mother_name,
      occupation: draft.occupation,
      birth_date: draft.birth_date,
      address_full: addr,
    });
    const updated: ParsedPdfVoter = {
      ...draft,
      address_full: addr,
      ward_name: extractWard(addr),
      age: calcAgeFromBirth(draft.birth_date),
      family_id: `${coreName(draft.father_husband_name)}|${coreName(
        draft.mother_name
      )}`,
      unclear_fields: unclear,
      follow_up_note: encodeUnclearNote(unclear),
    };
    onUpdatePdfVoter(editingIdx, updated);
    setEditingIdx(null);
    setDraft(null);
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-blue-100 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              এক্সেল ও PDF ভোটার আপলোড
            </h2>
            <p className="text-[11px] text-slate-500">
              PDF দিলে অটোমেটিক Excel ফরম্যাটে ভাগ হবে ও অস্পষ্ট তথ্য আলাদাভাবে এডিট করা যাবে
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
                <p className="text-xs font-semibold text-amber-700 mt-0.5 flex items-center gap-1.5">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                    <path d="M12 9v4M12 17h.01" />
                  </svg>
                  <span>{toBn(pdfPreview.unclearCount)} জনের কার্ডে কিছু তথ্য অস্পষ্ট পাওয়া গেছে — আলাদা ট্যাবে দেখে এডিট করতে পারবেন।</span>
                </p>
              ) : (
                <p className="text-xs font-semibold text-blue-700 mt-0.5">
                  ✓ সব ভোটারের তথ্য নিখুঁতভাবে পড়া হয়েছে!
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <label className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-50 border border-blue-100 text-[11px] font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={overwriteExisting}
                  onChange={(e) => setOverwriteExisting(e.target.checked)}
                  className="accent-blue-600"
                />
                <span>আগে থাকা ভোটার আপডেট করুন</span>
              </label>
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
                onClick={() => onImportPdfPreview(overwriteExisting)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer transition"
              >
                {overwriteExisting ? "↻ আপডেট ও সেভ করুন" : "✓ ডাটাবেজে সেভ করুন"}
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

          {/* Separate Preview Tabs: All vs Unclear Only */}
          <div className="flex items-center gap-2 flex-wrap border-b border-blue-100 pb-2.5">
            <button
              type="button"
              onClick={() => setPreviewFilter("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                previewFilter === "all"
                  ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                  : "bg-blue-50/70 text-blue-800 border-blue-100 hover:bg-blue-100"
              }`}
            >
              সব ভোটার ({toBn(pdfPreview.voters.length)})
            </button>
            <button
              type="button"
              onClick={() => setPreviewFilter("unclear")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                previewFilter === "unclear"
                  ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                  : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <path d="M12 9v4M12 17h.01" />
              </svg>
              <span>শুধু অস্পষ্ট ({toBn(pdfPreview.unclearCount)})</span>
            </button>
          </div>

          {indexedVoters.length === 0 ? (
            <div className="bg-blue-50/40 border border-blue-100 rounded-xl p-6 text-center text-xs font-semibold text-blue-800">
              ✓ কোনো অস্পষ্ট তথ্য নেই — সব ভোটারের তথ্য পরিষ্কার!
            </div>
          ) : (
            <div className="overflow-x-auto border border-blue-100 rounded-xl max-h-80 overflow-y-auto">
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
                    <th className="p-2 border-b border-blue-100 text-right">এডিট</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {indexedVoters.slice(0, 100).map(({ v, idx }) => (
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
                      <td className="p-2 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(idx, v)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 font-bold text-[10px] cursor-pointer"
                        >
                          <svg viewBox="0 0 24 24" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                          </svg>
                          এডিট
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {indexedVoters.length > 100 && (
            <p className="text-[11px] text-slate-500 text-center">
              প্রথম ১০০ জন দেখানো হচ্ছে; সেভ করলে সব {toBn(pdfPreview.voters.length)} জন সেভ হবে।
            </p>
          )}
        </div>
      )}

      {/* Inline Edit Modal for PDF Row */}
      {editingIdx !== null && draft && (
        <div
          className="fixed inset-0 z-[120] bg-blue-950/35 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            setEditingIdx(null);
            setDraft(null);
          }}
        >
          <form
            onSubmit={saveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-blue-200 rounded-3xl p-5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between border-b border-blue-50 pb-2.5">
              <div>
                <p className="text-[11px] font-bold text-blue-700 uppercase">
                  PDF ভোটার তথ্য সংশোধন
                </p>
                <h3 className="text-base font-extrabold text-slate-900">
                  ক্রমিক #{toBn(draft.serial_no)} — {draft.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingIdx(null);
                  setDraft(null);
                }}
                className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-500">ক্রমিক নং</label>
                <input
                  value={draft.serial_no}
                  onChange={(e) => setDraft({ ...draft, serial_no: e.target.value })}
                  className="w-full mt-0.5 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">ভোটার নং</label>
                <input
                  value={draft.voter_no}
                  onChange={(e) => setDraft({ ...draft, voter_no: e.target.value })}
                  className="w-full mt-0.5 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2"
                />
              </div>
              <div className="col-span-2">
                <label className="text-[10px] font-bold text-slate-500">ভোটারের নাম</label>
                <input
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full mt-0.5 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">পিতা / স্বামী</label>
                <input
                  value={draft.father_husband_name}
                  onChange={(e) =>
                    setDraft({ ...draft, father_husband_name: e.target.value })
                  }
                  className="w-full mt-0.5 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">মাতা</label>
                <input
                  value={draft.mother_name}
                  onChange={(e) => setDraft({ ...draft, mother_name: e.target.value })}
                  className="w-full mt-0.5 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">পেশা</label>
                <input
                  value={draft.occupation}
                  onChange={(e) => setDraft({ ...draft, occupation: e.target.value })}
                  className="w-full mt-0.5 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">জন্ম তারিখ</label>
                <input
                  value={draft.birth_date}
                  onChange={(e) => setDraft({ ...draft, birth_date: e.target.value })}
                  className="w-full mt-0.5 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2"
                />
              </div>
              <div className="col-span-2">
                <label className="text-[10px] font-bold text-slate-500">ঠিকানা</label>
                <input
                  value={draft.address_full}
                  onChange={(e) => setDraft({ ...draft, address_full: e.target.value })}
                  className="w-full mt-0.5 bg-slate-50 border border-blue-100 rounded-xl px-3 py-2"
                />
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer"
              >
                ✓ সেভ ও যাচাই করুন
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingIdx(null);
                  setDraft(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                বাতিল
              </button>
            </div>
          </form>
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
