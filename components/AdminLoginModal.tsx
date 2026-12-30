"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import {
  DEFAULT_DEMO_ROLES,
  fetchSiteSettings,
  type DemoRolesConfig,
} from "@/lib/site-settings";
import {
  DEMO_ACCOUNTS,
  matchDemoCredentials,
  setDemoSession,
} from "@/lib/demo-mode";
import type { UserRole } from "@/lib/roles";
import {
  isEmailIdentifier,
  normalizeBdPhone,
  phoneToSyntheticEmail,
} from "@/lib/auth-identifier";
import { claimSingleDeviceSession } from "@/lib/session-guard";

const REMEMBER_KEY = "kharna_remember_session";
export const SAVED_CREDENTIALS_KEY = "bonvity_saved_login";
const MAINTENANCE_MSG = "মেইনটেন্যান্স চলছে, এখন লগইন করা যাবে না।";

interface AdminLoginModalProps {
  mode: "login" | "register" | null;
  lockClose?: boolean;
  onClose: () => void;
  onLoginSuccess: (info: { isAdmin: boolean }) => void;
}

export default function AdminLoginModal({
  mode,
  lockClose = false,
  onClose,
  onLoginSuccess,
}: AdminLoginModalProps) {
  const [tab, setTab] = useState<"login" | "register">(mode || "login");
  const [identifier, setIdentifier] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [autoLoaded, setAutoLoaded] = useState(false);
  const [fullName, setFullName] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoRoles, setDemoRoles] = useState<DemoRolesConfig>(DEFAULT_DEMO_ROLES);

  const handleDemoLogin = useCallback(
    (role: UserRole) => {
      if (!demoRoles[role]) {
        setMsg("এই রোলের ডেমো লগইন বর্তমানে বন্ধ রাখা হয়েছে।");
        return;
      }
      setDemoSession(role);
      setMsg("ডেমো লগইন সফল! ড্যাশবোর্ডে নিয়ে যাচ্ছি...");
      onLoginSuccess({ isAdmin: role !== "user" });
      setTimeout(() => {
        window.location.replace("/dashboard");
      }, 250);
    },
    [demoRoles, onLoginSuccess]
  );

  useEffect(() => {
    if (mode) {
      setTab(mode);
      fetchSiteSettings()
        .then((s) => setDemoRoles(s.demoRoles))
        .catch(() => {});
      let kicked = false;
      try {
        kicked =
          new URLSearchParams(window.location.search).get("session_kicked") ===
          "1";
      } catch {}
      setMsg(
        lockClose
          ? MAINTENANCE_MSG
          : kicked
          ? "অন্য একটি ডিভাইসে এই অ্যাকাউন্টে লগইন করা হয়েছে, তাই এই ডিভাইস থেকে লগআউট করা হয়েছে।"
          : ""
      );
      if (mode === "login") {
        try {
          const raw = window.localStorage.getItem(SAVED_CREDENTIALS_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            const savedId = parsed?.identifier || parsed?.email;
            if (savedId && parsed?.password) {
              setIdentifier(savedId);
              setPassword(parsed.password);
              setAutoLoaded(true);
            }
          }
        } catch {}
      }
    }
  }, [mode, lockClose]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REMEMBER_KEY);
      if (saved === "0") setRememberSession(false);
    } catch {}
  }, []);

  const handleClose = useCallback(() => {
    setMsg("");
    setShowPassword(false);
    if (lockClose) {
      window.location.replace("/maintenance");
      return;
    }
    onClose();
  }, [lockClose, onClose]);

  useEffect(() => {
    if (!mode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, handleClose]);

  if (!mode) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg("");

    try {
      const latestSettings = await fetchSiteSettings();
      const isMaint = Boolean(latestSettings.maintenanceMode);

      if (tab === "register") {
        if (isMaint) {
          setMsg(MAINTENANCE_MSG);
          return;
        }
        const trimmedName = fullName.trim();
        const trimmedEmail = email.trim();
        const trimmedPhone = phone.trim();

        if (!trimmedName) {
          setMsg("আপনার পুরো নাম লিখুন।");
          return;
        }

        const normalizedPhone = trimmedPhone
          ? normalizeBdPhone(trimmedPhone)
          : null;
        if (trimmedPhone && !normalizedPhone) {
          setMsg("সঠিক ১১ ডিজিটের মোবাইল নম্বর লিখুন (যেমন: 017XXXXXXXX)।");
          return;
        }

        if (!trimmedEmail && !normalizedPhone) {
          setMsg("মোবাইল নম্বর অথবা ইমেইল ঠিকানা—কমপক্ষে একটি দিন।");
          return;
        }

        if (trimmedEmail && !isEmailIdentifier(trimmedEmail)) {
          setMsg("সঠিক ইমেইল ঠিকানা লিখুন।");
          return;
        }

        const signupEmail =
          trimmedEmail || phoneToSyntheticEmail(normalizedPhone!);

        const { data: signUpData, error } = await supabase.auth.signUp({
          email: signupEmail,
          password,
          options: {
            data: {
              name: trimmedName,
              ...(normalizedPhone ? { phone: normalizedPhone } : {}),
            },
          },
        });
        if (error) throw error;

        if (signUpData?.session && signUpData?.user?.id && normalizedPhone) {
          await supabase
            .from("users")
            .update({ phone: normalizedPhone })
            .eq("id", signUpData.user.id);
        }

        if (signUpData?.session) {
          if (signUpData.user?.id) {
            await claimSingleDeviceSession(signUpData.user.id);
          }
          setMsg("রেজিস্ট্রেশন সফল! ড্যাশবোর্ডে নিয়ে যাচ্ছি...");
          onLoginSuccess({ isAdmin: false });
          setTimeout(() => {
            window.location.replace("/dashboard");
          }, 400);
          return;
        }

        setMsg("রেজিস্ট্রেশন সফল! ইমেইল যাচাই করে লগইন করুন।");
        return;
      }

      const rawId = identifier.trim();
      if (!rawId) {
        setMsg("ইমেইল অথবা মোবাইল নম্বর লিখুন।");
        return;
      }

      const matchedDemo = matchDemoCredentials(rawId, password);
      if (matchedDemo) {
        if (!demoRoles[matchedDemo.role]) {
          setMsg("এই রোলের ডেমো লগইন বর্তমানে সুপার অ্যাডমিন কর্তৃক বন্ধ রাখা হয়েছে।");
          return;
        }
        handleDemoLogin(matchedDemo.role);
        return;
      }

      let loginEmail = rawId;
      if (!isEmailIdentifier(rawId)) {
        const normalizedPhone = normalizeBdPhone(rawId);
        if (!normalizedPhone) {
          setMsg("সঠিক ইমেইল অথবা ১১ ডিজিটের মোবাইল নম্বর দিন।");
          return;
        }
        const res = await fetch("/api/auth/resolve-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier: normalizedPhone }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json?.email) {
          throw new Error(json?.error || "এই নম্বরের অ্যাকাউন্ট খুঁজে পাওয়া যায়নি।");
        }
        loginEmail = json.email;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password,
      });
      if (error) throw error;

      const userId = data.user?.id;
      const { data: u } = await supabase
        .from("users")
        .select("role, is_suspended, suspended_reason")
        .eq("id", userId || "")
        .maybeSingle();

      if (u?.is_suspended) {
        await supabase.auth.signOut();
        setMsg(
          `আপনার অ্যাকাউন্টটি সাসপেন্ড/ব্লক করা হয়েছে।${
            u.suspended_reason ? ` কারণ: ${u.suspended_reason}` : ""
          }`
        );
        return;
      }

      const role = u?.role || "user";
      const isAdmin = role === "admin" || role === "super_admin";

      if (isMaint && !isAdmin) {
        await supabase.auth.signOut();
        setMsg(MAINTENANCE_MSG);
        return;
      }

      const { data: sessCheck } = await supabase.auth.getSession();
      if (!sessCheck.session?.user) {
        await supabase.auth.refreshSession();
      }

      if (userId) {
        await claimSingleDeviceSession(userId);
      }

      try {
        window.localStorage.setItem(REMEMBER_KEY, rememberSession ? "1" : "0");
        if (rememberSession) {
          window.localStorage.setItem(
            SAVED_CREDENTIALS_KEY,
            JSON.stringify({ identifier: rawId, email: loginEmail, password })
          );
        } else {
          window.localStorage.removeItem(SAVED_CREDENTIALS_KEY);
        }
      } catch {}

      setMsg("লগইন সফল! ড্যাশবোর্ডে নিয়ে যাচ্ছি...");
      onLoginSuccess({ isAdmin });
      setTimeout(() => {
        window.location.replace("/dashboard");
      }, 400);
    } catch (err: any) {
      setMsg(err?.message || "সমস্যা হয়েছে, আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[999] bg-blue-950/30 backdrop-blur-md flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white text-slate-900 border-2 border-blue-700/20 shadow-[0_28px_80px_rgba(0,0,0,0.55)] overflow-hidden"
      >
        <div className="bg-gradient-to-r from-blue-800 via-blue-700 to-sky-600 px-6 py-5 text-white relative">
          <button
            type="button"
            onClick={handleClose}
            aria-label="বন্ধ করুন"
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-xs font-bold cursor-pointer transition"
          >
            ✕
          </button>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-100 text-slate-900 text-[10px] font-black uppercase tracking-wider">
            <svg viewBox="0 0 24 24" className="w-3 h-3 text-blue-700" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <span>Portal Gate</span>
          </div>
          <h3 className="text-xl font-black mt-2 tracking-tight">
            {tab === "login" ? "পোর্টাল লগইন" : "নতুন রেজিস্ট্রেশন"}
          </h3>
          <p className="text-xs text-blue-100/90 mt-0.5">
            ৩ নং ওয়ার্ড বনভেটি • ৫ নং খরনা ইউনিয়ন, শাজাহানপুর, বগুড়া
          </p>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-blue-950/10 border border-blue-900/10">
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setMsg(lockClose ? MAINTENANCE_MSG : "");
              }}
              className={`py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                tab === "login"
                  ? "bg-blue-700 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              লগইন
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("register");
                setMsg(lockClose ? MAINTENANCE_MSG : "");
              }}
              className={`py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                tab === "register"
                  ? "bg-sky-500 text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              রেজিস্টার
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {tab === "register" && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  পুরো নাম
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                  placeholder="যেমন: মো. রাকিব হাসান"
                />
              </div>
            )}

            {tab === "login" && autoLoaded && (
              <div className="text-[11px] font-bold text-blue-800 bg-blue-50 border border-blue-200 rounded-xl px-3 py-1.5 flex items-center justify-between">
                <span>✓ সেভ করা লগইন তথ্য অটো-ফিল হয়েছে</span>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier("");
                    setPassword("");
                    setAutoLoaded(false);
                  }}
                  className="text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  মুছুন
                </button>
              </div>
            )}

            {tab === "login" ? (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  ইমেইল অথবা মোবাইল নম্বর
                </label>
                <input
                  required
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                  placeholder="name@domain.com অথবা 01XXXXXXXXX"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    মোবাইল নম্বর
                  </label>
                  <input
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                    placeholder="01XXXXXXXXX"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    ইমেইল ঠিকানা
                  </label>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                    placeholder="name@domain.com"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    মোবাইল নম্বর ও ইমেইল—উভয়ই অথবা যেকোনো একটি দিন।
                  </p>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                পাসওয়ার্ড
              </label>
              <div className="relative">
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  autoComplete={tab === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl pl-3.5 pr-16 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-blue-700 hover:text-blue-900 px-2 py-1 cursor-pointer"
                >
                  {showPassword ? "লুকান" : "দেখুন"}
                </button>
              </div>
            </div>

            {tab === "login" && (
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberSession}
                  onChange={(e) => setRememberSession(e.target.checked)}
                  className="rounded border-slate-300 accent-blue-700"
                />
                <span>লগইন মনে রাখুন</span>
              </label>
            )}

            {msg && (
              <div
                className={`text-xs rounded-xl px-3.5 py-2.5 border font-semibold ${
                  msg.startsWith("রেজিস্ট্রেশন সফল") || msg.startsWith("লগইন সফল")
                    ? "bg-blue-50 border-blue-300 text-blue-800"
                    : "bg-amber-50 border-sky-500 text-amber-900"
                }`}
              >
                {msg}
              </div>
            )}

            <button
              disabled={loading}
              type="submit"
              className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl text-sm shadow-md transition cursor-pointer"
            >
              {loading
                ? "যাচাই করা হচ্ছে..."
                : tab === "login"
                ? "ড্যাশবোর্ডে প্রবেশ করুন →"
                : "অ্যাকাউন্ট তৈরি করুন →"}
            </button>
          </form>

          {tab === "login" &&
            DEMO_ACCOUNTS.some((acc) => demoRoles[acc.role]) && (
              <div className="mt-4 pt-3.5 border-t border-slate-200 space-y-2.5 max-h-60 overflow-y-auto pr-0.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-blue-900">
                    ডেমো লগইন (শুধুমাত্র দেখার জন্য)
                  </p>
                  <span className="text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                    ক্রমিক নং ও জন্ম তারিখ লুকানো থাকবে
                  </span>
                </div>
                <div className="space-y-1.5">
                  {DEMO_ACCOUNTS.filter((acc) => demoRoles[acc.role]).map(
                    (acc) => (
                      <div
                        key={acc.role}
                        className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">
                            {acc.label}
                          </p>
                          <p className="text-[11px] text-slate-600 font-mono truncate">
                            {acc.email} • {acc.password}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDemoLogin(acc.role)}
                          className="shrink-0 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold shadow-xs transition cursor-pointer"
                        >
                          ডেমো লগইন
                        </button>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
