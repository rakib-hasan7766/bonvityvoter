"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  getPushPermission,
  isPushSupported,
  subscribeToWebPush,
  syncExistingPushSubscription,
  triggerWebPush,
} from "@/lib/push-client";

const PUSH_SKIP_KEY = "bonbheti_push_prompt_skipped_v1";

export function PushNotificationGate() {
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >("granted");
  const [subscribedOk, setSubscribedOk] = useState(true);
  const [skipped, setSkipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    try {
      if (window.localStorage.getItem(PUSH_SKIP_KEY) === "1") {
        setSkipped(true);
        return;
      }
    } catch {}

    if (!isPushSupported()) return;
    setSupported(true);
    const perm = getPushPermission();
    setPermission(perm);

    if (perm === "granted") {
      syncExistingPushSubscription().then((res) => {
        if (!res.ok && res.error) {
          setSubscribedOk(false);
          setErrorMsg(res.error);
        } else {
          setSubscribedOk(true);
        }
      });
    } else {
      setSubscribedOk(false);
    }

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (
        (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") &&
        getPushPermission() === "granted"
      ) {
        syncExistingPushSubscription().then((res) => {
          if (res.ok) setSubscribedOk(true);
        });
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  if (skipped || !supported || (permission === "granted" && subscribedOk)) return null;

  const handleSkip = () => {
    try {
      window.localStorage.setItem(PUSH_SKIP_KEY, "1");
    } catch {}
    setSkipped(true);
  };

  const handleEnable = async () => {
    setBusy(true);
    setErrorMsg("");
    const res = await subscribeToWebPush();
    setPermission(res.permission);
    setSubscribedOk(res.ok);
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-[120] bg-blue-950/25 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4 text-slate-900">
        <button
          type="button"
          onClick={handleSkip}
          aria-label="এড়িয়ে যান"
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center text-xs font-bold cursor-pointer transition"
        >
          ✕
        </button>

        <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 mx-auto">
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </div>
        <div className="text-center space-y-1.5">
          <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900 border border-sky-200">
            রিয়েল-টাইম নোটিফিকেশন
          </span>
          <h2 className="text-lg font-black text-slate-900">
            ফোনে রিয়েল-টাইম নোটিফিকেশন চালু করুন
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            জরুরি নোটিশ, অভিযোগ আপডেট, রিকোয়েস্ট ও স্বেচ্ছাসেবক দায়িত্ব ব্রাউজার বন্ধ
            থাকলেও সরাসরি ফোনের নোটিফিকেশন বারে পেতে অনুমতি দিতে পারেন।
          </p>
        </div>

        {permission === "denied" ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 text-xs text-rose-900 space-y-2">
            <p className="font-bold text-rose-700">
              ব্রাউজারে নোটিফিকেশন ব্লক করা আছে!
            </p>
            <p className="leading-relaxed">
              ১. ব্রাউজারের অ্যাড্রেস বারের <strong>লক / সেটিংস</strong> আইকনে ট্যাপ করুন।
              <br />
              ২. <strong>Permissions → Notifications</strong> থেকে{" "}
              <strong>Allow</strong> নির্বাচন করুন।
              <br />
              ৩. নিচের বাটনে ট্যাপ করুন।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
            >
              অনুমতি দিয়েছি — রিলোড করুন
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={handleEnable}
            className="w-full py-3 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-extrabold text-sm shadow-sm cursor-pointer transition inline-flex items-center justify-center gap-2"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span>{busy ? "চালু হচ্ছে..." : "নোটিফিকেশন অনুমতি দিন"}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleSkip}
          className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition"
        >
          এড়িয়ে যান (Skip)
        </button>

        {errorMsg && (
          <div className="text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded-xl p-3 text-center space-y-2">
            <p>{errorMsg}</p>
            {permission === "granted" && (
              <button
                type="button"
                onClick={() => setSubscribedOk(true)}
                className="text-[11px] underline text-slate-600 cursor-pointer"
              >
                আপাতত বন্ধ করুন
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function PushTestButton() {
  const [label, setLabel] = useState("📲 পুশ");
  const [popup, setPopup] = useState<{
    type: "success" | "warning" | "error";
    title: string;
    message: string;
  } | null>(null);

  return (
    <>
      <button
        type="button"
        onClick={async () => {
          if (!isPushSupported()) {
            setPopup({
              type: "warning",
              title: "ব্রাউজার সাপোর্ট নেই",
              message:
                "এই ব্রাউজার/ইন-অ্যাপ ব্রাউজারে পুশ সাপোর্ট নেই। অনুগ্রহ করে Chrome/Edge দিয়ে খুলুন অথবা iPhone-এ Share → Add to Home Screen করে অ্যাপ খুলুন।",
            });
            return;
          }
          setLabel("পাঠাচ্ছে...");
          const subRes = await subscribeToWebPush();
          if (!subRes.ok) {
            setLabel("⚠️ সেটআপ বাকি");
            setPopup({
              type: "error",
              title: "সাবস্ক্রিপশন ব্যর্থ",
              message: subRes.error || "পুশ সাবস্ক্রিপশন ব্যর্থ হয়েছে।",
            });
            setTimeout(() => setLabel("📲 পুশ"), 3000);
            return;
          }
          const res = await triggerWebPush({
            eventType: "test",
            title: "বনভেটি ২০২৭ — টেস্ট নোটিফিকেশন",
            body: "ফোনে পুশ নোটিফিকেশন সঠিকভাবে কাজ করছে ✓",
            url: "/dashboard",
          });
          if (res.skipped) {
            setLabel("⚠️ Key নেই");
            setPopup({
              type: "warning",
              title: "VAPID / Service Key সেট নেই",
              message:
                "Vercel-এ NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY এবং SUPABASE_SERVICE_ROLE_KEY যোগ করে Redeploy করুন।",
            });
          } else if (!res.ok) {
            setLabel("❌ ব্যর্থ");
            setPopup({
              type: "error",
              title: "পুশ পাঠানো যায়নি",
              message: res.error || "পুশ পাঠানো যায়নি।",
            });
          } else if ((res.sent ?? 0) > 0) {
            setLabel(`✓ ${res.sent}টি`);
            setPopup({
              type: "success",
              title: "পুশ নোটিফিকেশন পাঠানো হয়েছে",
              message: `আপনার ${res.sent}টি ডিভাইসে টেস্ট নোটিফিকেশন পাঠানো হয়েছে!`,
            });
          } else {
            setLabel("⚠️ ০টি");
            setPopup({
              type: "warning",
              title: "কোনো ডিভাইস পাওয়া যায়নি",
              message:
                res.errors && res.errors.length > 0
                  ? `Push Error: ${res.errors[0]}`
                  : "কোনো সাবস্ক্রাইব করা ডিভাইস পাওয়া যায়নি।",
            });
          }
          setTimeout(() => setLabel("📲 পুশ"), 3500);
        }}
        title="পুশ নোটিফিকেশন টেস্ট করুন"
        className="text-[11px] font-semibold bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg cursor-pointer inline-flex items-center gap-1 shrink-0"
      >
        <span>{label}</span>
      </button>

      {popup && (
        <div
          className="fixed inset-0 z-[130] bg-blue-950/25 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPopup(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div
              className={`px-5 py-4 flex items-center gap-3 text-white ${
                popup.type === "success"
                  ? "bg-blue-700"
                  : popup.type === "warning"
                  ? "bg-sky-600"
                  : "bg-rose-600"
              }`}
            >
              <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-lg font-black shrink-0">
                {popup.type === "success"
                  ? "✓"
                  : popup.type === "warning"
                  ? "!"
                  : "✕"}
              </span>
              <h3 className="text-sm font-extrabold">{popup.title}</h3>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {popup.message}
              </p>
              <button
                type="button"
                onClick={() => setPopup(null)}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                ঠিক আছে
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
