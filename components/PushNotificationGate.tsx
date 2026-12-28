"use client";

import { useEffect, useState } from "react";
import {
  getPushPermission,
  isPushSupported,
  subscribeToWebPush,
  syncExistingPushSubscription,
  triggerWebPush,
} from "@/lib/push-client";

export function PushNotificationGate() {
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >("granted");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isPushSupported()) return;
    setSupported(true);
    const perm = getPushPermission();
    setPermission(perm);
    if (perm === "granted") {
      syncExistingPushSubscription();
    }
  }, []);

  if (!supported || permission === "granted") return null;

  const handleEnable = async () => {
    setBusy(true);
    setErrorMsg("");
    const res = await subscribeToWebPush();
    setPermission(res.permission);
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-emerald-400/35 p-6 shadow-2xl space-y-4 text-white">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-2xl mx-auto">
          🔔
        </div>
        <div className="text-center space-y-1.5">
          <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950">
            বাধ্যতামূলক অনুমতি
          </span>
          <h2 className="text-lg font-black">
            ফোনে রিয়েল-টাইম নোটিফিকেশন চালু করুন
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            জরুরি নোটিশ, অভিযোগ আপডেট, রিকোয়েস্ট ও স্বেচ্ছাসেবক দায়িত্ব ব্রাউজার বন্ধ
            থাকলেও সরাসরি ফোনের নোটিফিকেশন বারে পেতে অনুমতি দেওয়া আবশ্যক।
          </p>
        </div>

        {permission === "denied" ? (
          <div className="bg-rose-500/15 border border-rose-400/30 rounded-2xl p-3.5 text-xs text-rose-100 space-y-2">
            <p className="font-bold text-rose-300">
              ব্রাউজারে নোটিফিকেশন ব্লক করা আছে!
            </p>
            <p className="leading-relaxed">
              ১. ব্রাউজারের অ্যাড্রেস বারের <strong>🔒 / সেটিংস</strong> আইকনে ট্যাপ করুন।
              <br />
              ২. <strong>Permissions → Notifications</strong> থেকে{" "}
              <strong>Allow</strong> নির্বাচন করুন।
              <br />
              ৩. নিচের বাটনে ট্যাপ করুন।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
            >
              অনুমতি দিয়েছি — রিলোড করুন
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={handleEnable}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 disabled:opacity-60 text-white font-extrabold text-sm shadow-lg shadow-emerald-600/30 cursor-pointer transition"
          >
            {busy ? "চালু হচ্ছে..." : "🔔 নোটিফিকেশন অনুমতি দিন"}
          </button>
        )}

        {errorMsg && (
          <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-400/25 rounded-xl p-2.5 text-center">
            {errorMsg}
          </p>
        )}
      </div>
    </div>
  );
}

export function PushTestButton() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(isPushSupported());
  }, []);

  if (!supported) return null;

  return (
    <button
      type="button"
      onClick={async () => {
        setStatus("sending");
        await subscribeToWebPush();
        await triggerWebPush({
          eventType: "test",
          title: "বনভেটি ২০২৭ — টেস্ট নোটিফিকেশন",
          body: "ফোনে পুশ নোটিফিকেশন সঠিকভাবে কাজ করছে ✓",
          url: "/dashboard",
        });
        setStatus("sent");
        setTimeout(() => setStatus("idle"), 2500);
      }}
      title="পুশ নোটিফিকেশন টেস্ট করুন"
      className="text-[11px] bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-lg cursor-pointer hidden sm:inline-flex items-center gap-1"
    >
      <span>{status === "sent" ? "✓ পাঠানো হয়েছে" : "📲 টেস্ট পুশ"}</span>
    </button>
  );
}
