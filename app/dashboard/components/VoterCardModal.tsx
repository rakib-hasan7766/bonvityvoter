"use client";

import { useEffect, useState } from "react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Voter } from "@/lib/dashboard-types";
import {
  UNCLEAR_FIELD_LABELS,
  extractUnclearFields,
  stripUnclearNote,
} from "@/lib/pdf-voter-parser";
import { PrintLayoutConfig, printVoterSlip } from "@/lib/print-slip";
import { toBn } from "@/lib/voter-utils";
import { formatDob } from "../utils";

const CORRECTION_FIELDS = [
  { value: "name", label: "নাম" },
  { value: "father_husband_name", label: "পিতা / স্বামী" },
  { value: "mother_name", label: "মাতা" },
  { value: "occupation", label: "পেশা" },
  { value: "birth_date", label: "জন্ম তারিখ" },
  { value: "ward_name", label: "পাড়া" },
  { value: "address_full", label: "ঠিকানা" },
];

const TAG_OPTIONS = [
  { value: "", label: "কোনো ট্যাগ নেই" },
  { value: "supporter", label: "সমর্থক" },
  { value: "undecided", label: "দোদুল্যমান" },
  { value: "expatriate", label: "প্রবাসী / এলাকায় নেই" },
  { value: "needs_transport", label: "যানবাহন লাগবে" },
];

const STATUS_OPTIONS = [
  { value: "active", label: "সক্রিয় ভোটার" },
  { value: "duplicate", label: "ডুপ্লিকেট" },
  { value: "deceased", label: "মৃত" },
  { value: "expatriate", label: "প্রবাসী" },
];

export function VoterCardModal({
  voter,
  areaName,
  isUser,
  isManager,
  isDemoMode = false,
  canViewDob,
  isDobPending,
  printLayout,
  onClose,
  onRequestDob,
  onToggleSlipGiven,
  onShare,
  onSavePicture,
  onOpenFamily,
  onRequestDelete,
  onSubmitCorrection,
  onUpdateFieldMeta,
}: {
  voter: Voter;
  areaName: string;
  isUser: boolean;
  isManager: boolean;
  isDemoMode?: boolean;
  canViewDob: boolean;
  isDobPending: boolean;
  printLayout: PrintLayoutConfig;
  onClose: () => void;
  onRequestDob: (v: Voter) => void;
  onToggleSlipGiven: (v: Voter) => void;
  onShare: (v: Voter) => void;
  onSavePicture: (v: Voter) => void;
  onOpenFamily: (v: Voter) => void;
  onRequestDelete: (v: Voter) => void;
  onSubmitCorrection: (
    voterId: string,
    field: string,
    correctValue: string,
    reason?: string
  ) => Promise<boolean>;
  onUpdateFieldMeta: (
    voterId: string,
    patch: {
      campaign_tag?: string | null;
      follow_up_note?: string;
      voter_status?: string;
    }
  ) => Promise<void>;
}) {
  const [corrOpen, setCorrOpen] = useState(false);
  const [corrField, setCorrField] = useState("name");
  const [corrValue, setCorrValue] = useState("");
  const [corrReason, setCorrReason] = useState("");
  const [submittingCorr, setSubmittingCorr] = useState(false);

  const [tag, setTag] = useState<string>(voter.campaign_tag || "");
  const [status, setStatus] = useState<string>(voter.voter_status || "active");
  const [note, setNote] = useState<string>(voter.follow_up_note || "");
  const [savingMeta, setSavingMeta] = useState(false);
  const unclearFields = extractUnclearFields(voter.follow_up_note);

  useEffect(() => {
    setTag(voter.campaign_tag || "");
    setStatus(voter.voter_status || "active");
    setNote(voter.follow_up_note || "");
  }, [voter.id, voter.campaign_tag, voter.voter_status, voter.follow_up_note]);

  return (
    <div
      className="fixed inset-0 z-50 bg-blue-950/35 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-gradient-to-br from-blue-700 to-blue-900 text-white px-5 pt-3 pb-4 rounded-t-3xl">
          <div className="w-10 h-1 bg-white/35 rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex justify-between items-start gap-2">
            <div>
              <p className="text-lg font-bold leading-snug">{voter.name}</p>
              <p className="text-xs text-blue-100 mt-1">
                {!isDemoMode ? <>ক্রমিক {toBn(voter.serial_no)} • </> : null}
                {voter.gender === "male" ? "পুরুষ" : "মহিলা"}
              </p>
            </div>
            <button
              onClick={onClose}
              className="min-w-[36px] min-h-[36px] p-2 bg-white/15 hover:bg-white/25 rounded-xl text-white flex items-center justify-center cursor-pointer"
              aria-label="বন্ধ করুন"
            >
              ✕
            </button>
          </div>
        </div>
        <div className="p-5 space-y-4">
          {unclearFields.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs text-amber-950">
                  <p className="font-extrabold flex items-center gap-1.5">
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0 text-amber-700" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                      <path d="M12 9v4M12 17h.01" />
                    </svg>
                    <span>PDF থেকে কিছু তথ্য অস্পষ্ট / পড়া যায়নি:</span>
                  </p>
                  <p className="text-[11px] text-amber-800 mt-0.5 font-semibold">
                    অস্পষ্ট ঘর:{" "}
                    {unclearFields
                      .map((f) => UNCLEAR_FIELD_LABELS[f] || f)
                      .join(", ")}
                  </p>
                </div>
                {!isUser && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const first = unclearFields[0];
                        if (first && first !== "serial_no" && first !== "voter_no") {
                          setCorrField(first);
                        }
                        setCorrOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[10px] font-bold cursor-pointer hover:bg-blue-700"
                    >
                      <svg viewBox="0 0 24 24" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                      </svg>
                      এডিট
                    </button>
                    <button
                      type="button"
                      disabled={savingMeta}
                      onClick={async () => {
                        setSavingMeta(true);
                        try {
                          const clean = stripUnclearNote(voter.follow_up_note);
                          await onUpdateFieldMeta(voter.id, {
                            follow_up_note: clean,
                          });
                          setNote(clean);
                        } finally {
                          setSavingMeta(false);
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 text-[10px] font-bold cursor-pointer hover:bg-amber-100"
                    >
                      ✓ মার্ক সরান
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <InfoBox
              label="পিতা/স্বামী"
              value={voter.father_husband_name}
              unclear={unclearFields.includes("father_husband_name")}
            />
            <InfoBox
              label="মাতা"
              value={voter.mother_name}
              unclear={unclearFields.includes("mother_name")}
            />
            <InfoBox
              label="পেশা"
              value={voter.occupation}
              unclear={unclearFields.includes("occupation")}
            />
            <InfoBox
              label="জন্ম তারিখ"
              value={isDemoMode ? "লুকানো (ডেমো)" : formatDob(voter.birth_date, canViewDob)}
              unclear={unclearFields.includes("birth_date")}
            />
            <InfoBox label="পাড়া" value={voter.ward_name} />
            <InfoBox label="এলাকা" value={areaName} />
            <div className="col-span-2">
              <InfoBox
                label="ঠিকানা"
                value={voter.address_full}
                unclear={unclearFields.includes("address_full")}
              />
            </div>
          </div>
          {!canViewDob && !isDobPending && (
            <button
              onClick={() => onRequestDob(voter)}
              className="w-full bg-amber-50 border border-sky-100 text-amber-800 py-2.5 rounded-xl text-xs font-semibold"
            >
              জন্ম তারিখ দেখার অনুমতি চান
            </button>
          )}
          {!isUser && (
            <button
              onClick={() => onToggleSlipGiven(voter)}
              className={`w-full py-2.5 rounded-xl text-xs font-semibold border ${
                voter.slip_given
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-blue-700 border-blue-300"
              }`}
            >
              {voter.slip_given
                ? "✓ স্লিপ দেওয়া হয়েছে"
                : "স্লিপ দেওয়া হয়েছে মার্ক করুন"}
            </button>
          )}

          {!isUser && (
            <div className="bg-slate-50 border border-blue-100 rounded-2xl p-3.5 space-y-2.5">
              <p className="text-xs font-bold text-slate-800">
                ফলো-আপ ট্যাগ, ভোটার স্ট্যাটাস ও নোট (শুধু টিম দেখবে)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <CustomSelect
                  title="ট্যাগ"
                  value={tag}
                  onChange={setTag}
                  options={TAG_OPTIONS}
                />
                <CustomSelect
                  title="ভোটার স্ট্যাটাস"
                  value={status}
                  onChange={setStatus}
                  options={STATUS_OPTIONS}
                />
              </div>
              <div className="flex gap-2">
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="ফলো-আপ নোট (যেমন: বিকেলে যাবেন / গাড়ি লাগবে)..."
                  className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs select-text"
                />
                <button
                  type="button"
                  disabled={savingMeta}
                  onClick={async () => {
                    setSavingMeta(true);
                    await onUpdateFieldMeta(voter.id, {
                      campaign_tag: tag || null,
                      follow_up_note: note,
                      voter_status: status,
                    });
                    setSavingMeta(false);
                  }}
                  className="bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer shrink-0"
                >
                  {savingMeta ? "..." : "সেভ"}
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onShare(voter)}
              className="bg-blue-600 text-white py-2.5 rounded-xl text-xs font-semibold"
            >
              শেয়ার করুন
            </button>
            <button
              onClick={() => onSavePicture(voter)}
              className="bg-sky-600 text-white py-2.5 rounded-xl text-xs font-semibold"
            >
              ছবি সেভ করুন
            </button>
          </div>
          {!isUser && (
            <div className="flex gap-2">
              {(["58mm", "80mm", "A4"] as const).map((sz) => (
                <button
                  key={sz}
                  onClick={() => printVoterSlip(voter, sz, printLayout)}
                  className="flex-1 bg-slate-800 text-white py-2.5 rounded-xl text-xs font-semibold"
                >
                  {sz}
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => onOpenFamily(voter)}
            className="w-full bg-blue-50 border border-blue-200 text-blue-800 py-2.5 rounded-xl text-xs font-semibold"
          >
            পরিবার দেখুন →
          </button>

          <button
            type="button"
            onClick={() => setCorrOpen((v) => !v)}
            className="w-full bg-amber-50 hover:bg-amber-100 border border-sky-100 text-amber-900 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
          >
            ভুল আছে? জানান
          </button>

          {corrOpen && (
            <div className="bg-slate-50 border border-blue-100 rounded-2xl p-3.5 space-y-2.5">
              <p className="text-xs font-bold text-slate-800">
                সঠিক তথ্য জানান (অ্যাডমিন যাচাই করে আপডেট করবেন)
              </p>
              <CustomSelect
                title="কোন ঘরটি ভুল?"
                value={corrField}
                onChange={setCorrField}
                options={CORRECTION_FIELDS}
              />
              <input
                value={corrValue}
                onChange={(e) => setCorrValue(e.target.value)}
                placeholder="সঠিক তথ্য লিখুন..."
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs select-text"
              />
              <input
                value={corrReason}
                onChange={(e) => setCorrReason(e.target.value)}
                placeholder="মন্তব্য (ঐচ্ছিক)"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs select-text"
              />
              <button
                type="button"
                disabled={submittingCorr || !corrValue.trim()}
                onClick={async () => {
                  setSubmittingCorr(true);
                  const ok = await onSubmitCorrection(
                    voter.id,
                    corrField,
                    corrValue,
                    corrReason
                  );
                  setSubmittingCorr(false);
                  if (ok) {
                    setCorrOpen(false);
                    setCorrValue("");
                    setCorrReason("");
                  }
                }}
                className="w-full bg-blue-700 hover:bg-slate-800 disabled:opacity-40 text-white py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                {submittingCorr ? "পাঠানো হচ্ছে..." : "সংশোধন অনুরোধ পাঠান"}
              </button>
            </div>
          )}

          {isManager && (
            <button
              onClick={() => onRequestDelete(voter)}
              className="w-full bg-rose-50 border border-rose-200 text-rose-600 py-2.5 rounded-xl text-xs font-semibold"
            >
              ডিলিট রিকোয়েস্ট পাঠান
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoBox({
  label,
  value,
  unclear,
}: {
  label: string;
  value?: string | null;
  unclear?: boolean;
}) {
  return (
    <div
      className={`rounded-xl p-2.5 border ${
        unclear
          ? "bg-amber-50/70 border-amber-400 ring-1 ring-amber-200"
          : "bg-slate-50 border-blue-100"
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <p className="text-[10px] text-slate-500 font-semibold">{label}</p>
        {unclear && (
          <span className="text-[9px] font-extrabold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded-full">
            অস্পষ্ট
          </span>
        )}
      </div>
      <p
        className={`text-xs font-bold mt-0.5 break-words ${
          unclear ? "text-amber-950" : "text-slate-800"
        }`}
      >
        {value || "-"}
      </p>
    </div>
  );
}
