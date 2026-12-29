"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "bonvity_pwa_install_dismissed";

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    if (isStandalone) return;

    try {
      if (sessionStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {}

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!visible || !deferredPrompt) return null;

  const handleInstall = async () => {
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setVisible(false);
      }
    } catch {
      setVisible(false);
    } finally {
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  };

  return (
    <div className="print:hidden fixed bottom-20 sm:bottom-5 left-4 right-4 sm:right-auto sm:w-80 z-50 bg-blue-700 text-white border border-blue-500/40 rounded-2xl p-3.5 shadow-2xl flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-bold text-blue-300">অ্যাপ ইনস্টল করুন</p>
        <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
          ফোনে সরাসরি শর্টকাট হিসেবে ব্যবহার করতে ইনস্টল করুন
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={handleInstall}
          className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
        >
          ইনস্টল
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="বন্ধ করুন"
          className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 text-xs cursor-pointer"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
