"use client";

import React, { useState } from "react";
import { supabase } from "@/lib/supabase";
import { normalizeBdPhone } from "@/lib/auth-identifier";
import { ROLE_LABELS, normalizeRole } from "@/lib/roles";
import type { UserProfile } from "@/lib/dashboard-types";

export function ProfileTab({
  profile,
  isSuperAdmin,
  onProfileUpdated,
  onShowToast,
  onShowAlert,
  onLogout,
  settingsSlot,
}: {
  profile: UserProfile;
  isSuperAdmin: boolean;
  onProfileUpdated: (next: UserProfile) => void;
  onShowToast: (msg: string) => void;
  onShowAlert: (msg: string, variant?: "info" | "success" | "warning" | "error") => void;
  onLogout?: () => void | Promise<void>;
  settingsSlot?: React.ReactNode;
}) {
  const [name, setName] = useState(profile.name || "");
  const [email, setEmail] = useState(profile.email || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);

  const roleLabel = ROLE_LABELS[normalizeRole(profile.role)];

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      onShowAlert("প্রোফাইল ও পাসওয়ার্ড পরিবর্তনের জন্য ইন্টারনেট সংযোগ প্রয়োজন।", "warning");
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const normalizedPhone = trimmedPhone ? normalizeBdPhone(trimmedPhone) : null;

    if (!trimmedName) {
      onShowAlert("আপনার নাম লিখুন।", "warning");
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      onShowAlert("সঠিক ইমেইল ঠিকানা দিন।", "warning");
      return;
    }
    if (trimmedPhone && !normalizedPhone) {
      onShowAlert("সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।", "warning");
      return;
    }
    if (newPassword && newPassword.length < 6) {
      onShowAlert("নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।", "warning");
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      onShowAlert("নতুন পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড মিলছে না।", "warning");
      return;
    }

    setSaving(true);
    try {
      const authPayload: {
        email?: string;
        password?: string;
        data?: { name?: string; phone?: string };
      } = {
        data: { name: trimmedName, phone: normalizedPhone || "" },
      };

      const emailChanged =
        trimmedEmail.toLowerCase() !== String(profile.email || "").toLowerCase();
      if (emailChanged) {
        authPayload.email = trimmedEmail;
      }
      if (newPassword) {
        authPayload.password = newPassword;
      }

      const { error: authErr } = await supabase.auth.updateUser(authPayload);
      if (authErr) throw authErr;

      const dbPatch: Record<string, string | null> = {
        name: trimmedName,
        phone: normalizedPhone,
      };
      if (emailChanged) {
        dbPatch.email = trimmedEmail;
      }
      let { error: dbErr } = await supabase
        .from("users")
        .update(dbPatch)
        .eq("id", profile.id);

      // Fallback if users.phone column is not migrated yet
      if (dbErr && /phone/i.test(dbErr.message || "")) {
        const fallbackPatch: Record<string, string> = { name: trimmedName };
        if (emailChanged) fallbackPatch.email = trimmedEmail;
        const retry = await supabase
          .from("users")
          .update(fallbackPatch)
          .eq("id", profile.id);
        dbErr = retry.error;
      }
      if (dbErr) throw dbErr;

      onProfileUpdated({
        ...profile,
        name: trimmedName,
        email: trimmedEmail,
        phone: normalizedPhone,
      });
      setNewPassword("");
      setConfirmPassword("");

      if (emailChanged) {
        onShowAlert(
          "প্রোফাইল আপডেট হয়েছে। নতুন ইমেইলে ভেরিফিকেশন লিংক পাঠানো হয়ে থাকলে সেটি কনফার্ম করুন।",
          "success"
        );
      } else {
        onShowToast(
          newPassword
            ? "নাম ও নতুন পাসওয়ার্ড সেভ হয়েছে ✓"
            : "প্রোফাইল তথ্য সেভ হয়েছে ✓"
        );
      }
    } catch (err: any) {
      onShowAlert("প্রোফাইল সেভ ব্যর্থ: " + (err?.message || "আবার চেষ্টা করুন"), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-blue-100 rounded-2xl p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-50 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-extrabold text-lg shadow-xs">
              {(profile.name || profile.email || "U").slice(0, 1).toUpperCase()}
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                আমার প্রোফাইল
              </h2>
              <p className="text-xs text-slate-500">
                নাম, মোবাইল নম্বর, ইমেইল ও পাসওয়ার্ড পরিবর্তন করুন
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-extrabold">
            পদবি: {roleLabel}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              আপনার নাম
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="পুরো নাম লিখুন"
              className="w-full bg-slate-50 border border-blue-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-600 select-text"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              মোবাইল নম্বর (নম্বর দিয়ে লগইনের জন্য)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full bg-slate-50 border border-blue-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-600 select-text"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              ইমেইল ঠিকানা
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              className="w-full bg-slate-50 border border-blue-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-600 select-text"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              নতুন পাসওয়ার্ড (পরিবর্তন না করলে খালি রাখুন)
            </label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="কমপক্ষে ৬ অক্ষর"
                autoComplete="new-password"
                className="w-full bg-slate-50 border border-blue-200 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 select-text"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600 cursor-pointer"
                title={showPass ? "লুকান" : "দেখুন"}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              নতুন পাসওয়ার্ড নিশ্চিত করুন
            </label>
            <input
              type={showPass ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="পুনরায় নতুন পাসওয়ার্ড দিন"
              autoComplete="new-password"
              className="w-full bg-slate-50 border border-blue-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 select-text"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={async () => {
              if (onLogout) {
                await onLogout();
              } else {
                await supabase.auth.signOut();
                window.location.href = "/";
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs sm:text-sm font-extrabold cursor-pointer transition"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>লগ আউট</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer transition"
          >
            {saving ? "সেভ হচ্ছে..." : "✓ প্রোফাইল সেভ করুন"}
          </button>
        </div>
      </form>

      {isSuperAdmin && settingsSlot && (
        <div className="space-y-3 pt-2 border-t border-blue-100">
          <div className="flex items-center gap-2">
            <span className="w-2 h-5 rounded-full bg-blue-600" />
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
              সিস্টেম সেটিংস (শুধুমাত্র সুপার অ্যাডমিন)
            </h3>
          </div>
          {settingsSlot}
        </div>
      )}
    </div>
  );
}
