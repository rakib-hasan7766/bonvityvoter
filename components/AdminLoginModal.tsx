"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { fetchSiteSettings } from "@/lib/site-settings";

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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [autoLoaded, setAutoLoaded] = useState(false);
  const [fullName, setFullName] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (mode) {
      setTab(mode);
      setMsg(lockClose ? MAINTENANCE_MSG : "");
      if (mode === "login") {
        try {
          const raw = window.localStorage.getItem(SAVED_CREDENTIALS_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.email && parsed?.password) {
              setEmail(parsed.email);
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
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name: fullName } },
        });
        if (error) throw error;
        setMsg("রেজিস্ট্রেশন সফল! ইমেইল যাচাই করে লগইন করুন।");
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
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

      try {
        window.localStorage.setItem(REMEMBER_KEY, rememberSession ? "1" : "0");
        if (rememberSession) {
          window.localStorage.setItem(
            SAVED_CREDENTIALS_KEY,
            JSON.stringify({ email, password })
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
                    setEmail("");
                    setPassword("");
                    setAutoLoaded(false);
                  }}
                  className="text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  মুছুন
                </button>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                ইমেইল ঠিকানা
              </label>
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                placeholder="name@domain.com"
              />
            </div>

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
        </div>
      </div>
    </div>
  );
}
