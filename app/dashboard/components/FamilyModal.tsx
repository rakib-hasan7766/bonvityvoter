"use client";

import { useEffect, useMemo, useState } from "react";
import { Voter } from "@/lib/dashboard-types";
import {
  PrintLayoutConfig,
  printMultipleVoterSlips,
  printVoterSlip,
} from "@/lib/print-slip";
import { FamilyRelation, RelationType, toBn } from "@/lib/voter-utils";
import { formatDob, relationChipStyle } from "../utils";

export function FamilyModal({
  targetVoter,
  areaName,
  familyGen1,
  familyGen2,
  familyGen3,
  isUser,
  isVolunteer = false,
  isDemoMode = false,
  canViewVoterDob,
  printLayout,
  onClose,
  onOpenVoterCard,
  onToggleStar,
  onCopyVoterInfo,
  onToggleSlipGiven,
  onBulkMarkSlip,
}: {
  targetVoter: Voter;
  areaName: string;
  familyGen1: FamilyRelation<Voter>[];
  familyGen2: FamilyRelation<Voter>[];
  familyGen3: FamilyRelation<Voter>[];
  isUser: boolean;
  isVolunteer?: boolean;
  isDemoMode?: boolean;
  canViewVoterDob: (voterId: string) => boolean;
  printLayout: PrintLayoutConfig;
  onClose: () => void;
  onOpenVoterCard: (v: Voter) => void;
  onToggleStar: (v: Voter) => void;
  onCopyVoterInfo: (v: Voter) => void;
  onToggleSlipGiven: (v: Voter) => void;
  onBulkMarkSlip: (voters: Voter[], slipGiven: boolean) => void;
}) {
  const allFamilyVoters = useMemo(() => {
    const seen = new Set<string>();
    const list: Voter[] = [];
    for (const rel of [...familyGen1, ...familyGen2, ...familyGen3]) {
      if (!seen.has(rel.voter.id)) {
        seen.add(rel.voter.id);
        list.push(rel.voter);
      }
    }
    return list;
  }, [familyGen1, familyGen2, familyGen3]);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    setSelectedIds(
      allFamilyVoters.filter((v) => !v.slip_given).map((v) => v.id)
    );
  }, [targetVoter.id]);

  const allSelected =
    allFamilyVoters.length > 0 &&
    allFamilyVoters.every((v) => selectedIds.includes(v.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(allFamilyVoters.map((v) => v.id));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectedVoters = allFamilyVoters.filter((v) =>
    selectedIds.includes(v.id)
  );

  const renderFamilyCard = (v: Voter, relation: RelationType) => {
    const checked = selectedIds.includes(v.id);
    return (
      <div
        key={`${relation}-${v.id}`}
        onClick={() => onOpenVoterCard(v)}
        className={`bg-white ${
          relation === "নির্বাচিত ভোটার"
            ? "border-2 border-blue-600"
            : v.slip_given
            ? "border-2 border-blue-500"
            : "border border-blue-100"
        } rounded-2xl p-3 shadow-sm space-y-2 cursor-pointer`}
      >
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          <div className="flex items-center gap-1.5">
            {!isUser && (
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleOne(v.id)}
                onClick={(e) => e.stopPropagation()}
                className="w-4 h-4 accent-blue-600 cursor-pointer"
                aria-label={`${v.name} নির্বাচন`}
              />
            )}
            {!isUser && !isVolunteer && !isDemoMode && (
              <span className="text-[10px] font-bold bg-blue-700 text-white px-2 py-0.5 rounded-full">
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
                ? "bg-blue-50 border-blue-400 text-blue-800"
                : "bg-white border-blue-100 text-slate-700"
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
            {isDemoMode ? "লুকানো (ডেমো)" : formatDob(v.birth_date, canViewVoterDob(v.id))}
          </p>
          <p>
            <strong className="text-slate-400">ঠিকানা:</strong>{" "}
            {v.address_full || "-"}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-slate-100 rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-blue-900 text-white px-5 pt-3 pb-4 z-10 rounded-t-3xl">
          <div className="w-10 h-1 bg-white/35 rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex justify-between items-start gap-2">
            <div>
              <h3 className="text-base font-bold">{targetVoter.name} এর ফ্যামিলি ট্রি</h3>
              <p className="text-xs text-blue-200 mt-1">
                {targetVoter.address_full || areaName} • মোট {toBn(allFamilyVoters.length)} জন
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

        {!isUser && allFamilyVoters.length > 0 && (
          <div className="bg-white border-b border-blue-100 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={toggleSelectAll}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                {allSelected ? "নির্বাচন বাতিল" : "সবাই নির্বাচন"}
              </button>
              <button
                type="button"
                disabled={selectedVoters.length === 0}
                onClick={() => onBulkMarkSlip(selectedVoters, true)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                স্লিপ দেওয়া হয়েছে ({toBn(selectedVoters.length)})
              </button>
            </div>
            <div className="flex items-center gap-1">
              {(["58mm", "80mm", "A4"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() =>
                    printMultipleVoterSlips(allFamilyVoters, sz, printLayout)
                  }
                  className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  সবার প্রিন্ট ({sz})
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="p-3 sm:p-5 space-y-4">
          {familyGen1.length > 0 && (
            <section className="relative pl-4 border-l-2 border-blue-400 space-y-2.5">
              <span className="absolute -left-[9px] top-0.5 w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow" />
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900">
                  প্রজন্ম ১ • পিতা ও মাতা ({toBn(familyGen1.length)})
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {familyGen1.map(({ voter: v, relation }) =>
                  renderFamilyCard(v, relation)
                )}
              </div>
            </section>
          )}
          {familyGen2.length > 0 && (
            <section className="relative pl-4 border-l-2 border-blue-500 space-y-2.5">
              <span className="absolute -left-[9px] top-0.5 w-4 h-4 rounded-full bg-blue-700 border-2 border-white shadow" />
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-blue-600 text-white">
                  প্রজন্ম ২ • মূল ভোটার, ভাই/বোন ও স্বামী/স্ত্রী ({toBn(familyGen2.length)})
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {familyGen2.map(({ voter: v, relation }) =>
                  renderFamilyCard(v, relation)
                )}
              </div>
            </section>
          )}
          {familyGen3.length > 0 && (
            <section className="relative pl-4 border-l-2 border-sky-400 space-y-2.5">
              <span className="absolute -left-[9px] top-0.5 w-4 h-4 rounded-full bg-sky-600 border-2 border-white shadow" />
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900">
                  প্রজন্ম ৩ • সন্তান ({toBn(familyGen3.length)})
                </span>
              </div>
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
