"use client";

import { useState } from "react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Voter } from "@/lib/dashboard-types";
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

export function VoterCardModal({
  voter,
  areaName,
  isUser,
  isManager,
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
}: {
  voter: Voter;
  areaName: string;
  isUser: boolean;
  isManager: boolean;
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
}) {
  const [corrOpen, setCorrOpen] = useState(false);
  const [corrField, setCorrField] = useState("name");
  const [corrValue, setCorrValue] = useState("");
  const [corrReason, setCorrReason] = useState("");
  const [submittingCorr, setSubmittingCorr] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-gradient-to-br from-emerald-800 to-emerald-950 text-white p-5 rounded-t-3xl flex justify-between items-start">
          <div>
            <p className="text-lg font-bold">{voter.name}</p>
            <p className="text-xs text-emerald-200 mt-1">
              ক্রমিক {toBn(voter.serial_no)} •{" "}
              {voter.gender === "male" ? "পুরুষ" : "মহিলা"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-white/15 rounded-lg text-white"
          >
            ✕
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <InfoBox label="পিতা/স্বামী" value={voter.father_husband_name} />
            <InfoBox label="মাতা" value={voter.mother_name} />
            <InfoBox label="পেশা" value={voter.occupation} />
            <InfoBox
              label="জন্ম তারিখ"
              value={formatDob(voter.birth_date, canViewDob)}
            />
            <InfoBox label="পাড়া" value={voter.ward_name} />
            <InfoBox label="এলাকা" value={areaName} />
            <div className="col-span-2">
              <InfoBox label="ঠিকানা" value={voter.address_full} />
            </div>
          </div>
          {!canViewDob && !isDobPending && (
            <button
              onClick={() => onRequestDob(voter)}
              className="w-full bg-amber-50 border border-amber-300 text-amber-800 py-2.5 rounded-xl text-xs font-semibold"
            >
              জন্ম তারিখ দেখার অনুমতি চান
            </button>
          )}
          {!isUser && (
            <button
              onClick={() => onToggleSlipGiven(voter)}
              className={`w-full py-2.5 rounded-xl text-xs font-semibold border ${
                voter.slip_given
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-white text-emerald-700 border-emerald-300"
              }`}
            >
              {voter.slip_given
                ? "✓ স্লিপ দেওয়া হয়েছে"
                : "স্লিপ দেওয়া হয়েছে মার্ক করুন"}
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onShare(voter)}
              className="bg-emerald-600 text-white py-2.5 rounded-xl text-xs font-semibold"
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
            className="w-full bg-emerald-50 border border-emerald-200 text-emerald-800 py-2.5 rounded-xl text-xs font-semibold"
          >
            পরিবার দেখুন →
          </button>

          <button
            type="button"
            onClick={() => setCorrOpen((v) => !v)}
            className="w-full bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
          >
            ভুল আছে? জানান
          </button>

          {corrOpen && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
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
                className="w-full bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white py-2 rounded-xl text-xs font-bold cursor-pointer"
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

function InfoBox({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
      <p className="text-[10px] text-slate-500 font-semibold">{label}</p>
      <p className="text-xs font-bold text-slate-800 mt-0.5 break-words">
        {value || "-"}
      </p>
    </div>
  );
}
