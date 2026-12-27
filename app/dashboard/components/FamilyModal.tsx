"use client";

import { Voter } from "@/lib/dashboard-types";
import { PrintLayoutConfig, printVoterSlip } from "@/lib/print-slip";
import { FamilyRelation, RelationType, toBn } from "@/lib/voter-utils";
import { formatDob, relationChipStyle } from "../utils";

export function FamilyModal({
  targetVoter,
  areaName,
  familyGen1,
  familyGen2,
  familyGen3,
  isUser,
  canViewVoterDob,
  printLayout,
  onClose,
  onOpenVoterCard,
  onToggleStar,
  onCopyVoterInfo,
  onToggleSlipGiven,
}: {
  targetVoter: Voter;
  areaName: string;
  familyGen1: FamilyRelation<Voter>[];
  familyGen2: FamilyRelation<Voter>[];
  familyGen3: FamilyRelation<Voter>[];
  isUser: boolean;
  canViewVoterDob: (voterId: string) => boolean;
  printLayout: PrintLayoutConfig;
  onClose: () => void;
  onOpenVoterCard: (v: Voter) => void;
  onToggleStar: (v: Voter) => void;
  onCopyVoterInfo: (v: Voter) => void;
  onToggleSlipGiven: (v: Voter) => void;
}) {
  const renderFamilyCard = (v: Voter, relation: RelationType) => (
    <div
      key={`${relation}-${v.id}`}
      onClick={() => onOpenVoterCard(v)}
      className={`bg-white ${
        relation === "নির্বাচিত ভোটার"
          ? "border-2 border-emerald-600"
          : v.slip_given
          ? "border-2 border-emerald-500"
          : "border border-slate-200"
      } rounded-2xl p-3 shadow-sm space-y-2 cursor-pointer`}
    >
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        <div className="flex items-center gap-1.5">
          {!isUser && (
            <span className="text-[10px] font-bold bg-slate-900 text-white px-2 py-0.5 rounded-full">
              #{toBn(v.serial_no)}
            </span>
          )}
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${relationChipStyle(
              relation
            )}`}
          >
            {relation}
          </span>
        </div>
        <div
          className="flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          {!isUser && (
            <button
              onClick={() => onToggleStar(v)}
              className={`p-1.5 rounded-lg border ${
                v.is_starred
                  ? "bg-amber-50 text-amber-500"
                  : "text-slate-400"
              }`}
            >
              ★
            </button>
          )}
          {!isUser && (
            <button
              onClick={() => printVoterSlip(v, "80mm", printLayout)}
              className="px-2 py-1 rounded-lg border text-[10px] font-semibold"
            >
              প্রিন্ট
            </button>
          )}
          <button
            onClick={() => onCopyVoterInfo(v)}
            className="px-2 py-1 rounded-lg border text-[10px] font-semibold"
          >
            কপি
          </button>
        </div>
      </div>
      <p className="font-bold text-sm text-slate-900">{v.name}</p>
      {!isUser && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleSlipGiven(v);
          }}
          className={`w-full py-1.5 rounded-lg text-[11px] font-semibold border ${
            v.slip_given
              ? "bg-emerald-50 border-emerald-400 text-emerald-800"
              : "bg-white border-slate-200 text-slate-700"
          }`}
        >
          {v.slip_given
            ? "✓ স্লিপ দেওয়া হয়েছে"
            : "স্লিপ দেওয়া হয়েছে মার্ক করুন"}
        </button>
      )}
      <div className="text-[11px] space-y-1 text-slate-600">
        <p>
          <strong className="text-slate-400">পিতা/স্বামী:</strong>{" "}
          {v.father_husband_name || "-"}
        </p>
        <p>
          <strong className="text-slate-400">মাতা:</strong>{" "}
          {v.mother_name || "-"}
        </p>
        <p>
          <strong className="text-slate-400">পেশা:</strong>{" "}
          {v.occupation || "-"} •{" "}
          <strong className="text-slate-400">জন্ম:</strong>{" "}
          {formatDob(v.birth_date, canViewVoterDob(v.id))}
        </p>
        <p>
          <strong className="text-slate-400">ঠিকানা:</strong>{" "}
          {v.address_full || "-"}
        </p>
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-slate-100 rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-emerald-900 text-white p-5 flex justify-between items-start z-10">
          <div>
            <h3 className="text-base font-bold">{targetVoter.name} এর পরিবার</h3>
            <p className="text-xs text-emerald-200 mt-1">
              {targetVoter.address_full || areaName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-white/15 rounded-lg text-white"
          >
            ✕
          </button>
        </div>
        <div className="p-3 sm:p-4 space-y-6">
          {familyGen1.length > 0 && (
            <section>
              <p className="text-xs font-bold text-emerald-800 mb-2">
                প্রজন্ম ১ • পিতা ও মাতা ({toBn(familyGen1.length)})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {familyGen1.map(({ voter: v, relation }) =>
                  renderFamilyCard(v, relation)
                )}
              </div>
            </section>
          )}
          {familyGen2.length > 0 && (
            <section>
              <p className="text-xs font-bold text-emerald-800 mb-2">
                প্রজন্ম ২ • মূল ভোটার, ভাই/বোন ও স্বামী/স্ত্রী (
                {toBn(familyGen2.length)})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {familyGen2.map(({ voter: v, relation }) =>
                  renderFamilyCard(v, relation)
                )}
              </div>
            </section>
          )}
          {familyGen3.length > 0 && (
            <section>
              <p className="text-xs font-bold text-emerald-800 mb-2">
                প্রজন্ম ৩ • সন্তান ({toBn(familyGen3.length)})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {familyGen3.map(({ voter: v, relation }) =>
                  renderFamilyCard(v, relation)
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
