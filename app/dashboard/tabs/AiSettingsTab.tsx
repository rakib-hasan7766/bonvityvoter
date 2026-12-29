"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { CustomSelect } from "@/components/ui/CustomSelect";
import {
  DEFAULT_PUBLIC_AI_META,
  FREE_AI_PROVIDERS,
  FreeAiProviderId,
  SuperAdminAiSettingsView,
  SuperAdminProviderSlotView,
  getProviderMeta,
} from "@/lib/ai-providers";

interface ProviderDraft {
  model: string;
  customBaseUrl: string;
  apiKeyInput: string;
  clearKey: boolean;
}

function buildInitialSettings(): SuperAdminAiSettingsView {
  const providers = {} as Record<FreeAiProviderId, SuperAdminProviderSlotView>;
  for (const p of FREE_AI_PROVIDERS) {
    providers[p.id] = {
      model: p.defaultModel,
      customBaseUrl: p.defaultBaseUrl,
      hasKey: false,
      keyMask: "",
      updatedAt: "",
    };
  }
  return {
    enabled: DEFAULT_PUBLIC_AI_META.enabled,
    assistantName: DEFAULT_PUBLIC_AI_META.assistantName,
    welcomeMessage: DEFAULT_PUBLIC_AI_META.welcomeMessage,
    activeProvider: "gemini",
    autoFallback: true,
    customTrainingNotes: "",
    providers,
  };
}

export function AiSettingsTab({
  onShowToast,
}: {
  onShowToast: (msg: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [settings, setSettings] = useState<SuperAdminAiSettingsView>(
    buildInitialSettings
  );
  const [selectedTabProvider, setSelectedTabProvider] =
    useState<FreeAiProviderId>("gemini");
  const [drafts, setDrafts] = useState<Record<FreeAiProviderId, ProviderDraft>>(
    () => {
      const init = {} as Record<FreeAiProviderId, ProviderDraft>;
      for (const p of FREE_AI_PROVIDERS) {
        init[p.id] = {
          model: p.defaultModel,
          customBaseUrl: p.defaultBaseUrl,
          apiKeyInput: "",
          clearKey: false,
        };
      }
      return init;
    }
  );
  const [showKey, setShowKey] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    latencyMs?: number;
  } | null>(null);

  const syncFromServerView = useCallback((view: SuperAdminAiSettingsView) => {
    setSettings(view);
    setSelectedTabProvider(view.activeProvider);
    setDrafts(() => {
      const next = {} as Record<FreeAiProviderId, ProviderDraft>;
      for (const p of FREE_AI_PROVIDERS) {
        const slot = view.providers?.[p.id];
        next[p.id] = {
          model: slot?.model || p.defaultModel,
          customBaseUrl: slot?.customBaseUrl || p.defaultBaseUrl,
          apiKeyInput: "",
          clearKey: false,
        };
      }
      return next;
    });
  }, []);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;
      const res = await fetch("/api/admin/ai-settings", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json?.settings) {
        syncFromServerView(json.settings);
      }
    } finally {
      setLoading(false);
    }
  }, [syncFromServerView]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const currentProviderMeta = getProviderMeta(selectedTabProvider);
  const currentSlot = settings.providers[selectedTabProvider];
  const currentDraft = drafts[selectedTabProvider];

  function updateCurrentDraft(patch: Partial<ProviderDraft>) {
    setDrafts((prev) => ({
      ...prev,
      [selectedTabProvider]: {
        ...prev[selectedTabProvider],
        ...patch,
      },
    }));
    setTestResult(null);
  }

  async function handleSaveAll(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setSaving(true);
    setTestResult(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        onShowToast("লগইন সেশন পাওয়া যায়নি");
        return;
      }

      const providersPayload: Record<string, any> = {};
      for (const p of FREE_AI_PROVIDERS) {
        const d = drafts[p.id];
        providersPayload[p.id] = {
          model: d.model.trim() || p.defaultModel,
          customBaseUrl: d.customBaseUrl.trim() || p.defaultBaseUrl,
          apiKey: d.apiKeyInput.trim(),
          clearKey: d.clearKey,
        };
      }

      const res = await fetch("/api/admin/ai-settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "save",
          enabled: settings.enabled,
          assistantName: settings.assistantName,
          welcomeMessage: settings.welcomeMessage,
          activeProvider: settings.activeProvider,
          autoFallback: settings.autoFallback,
          customTrainingNotes: settings.customTrainingNotes,
          providers: providersPayload,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onShowToast(json?.error || "সেভ করা যায়নি");
        return;
      }
      if (json?.settings) {
        syncFromServerView(json.settings);
      }
      onShowToast("AI API সেটিংস সুরক্ষিতভাবে সেভ হয়েছে ✓");
    } finally {
      setSaving(false);
    }
  }

  async function handleTestProvider() {
    setTesting(true);
    setTestResult(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setTestResult({ ok: false, message: "লগইন সেশন পাওয়া যায়নি।" });
        return;
      }

      const res = await fetch("/api/admin/ai-settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "test",
          provider: selectedTabProvider,
          model: currentDraft.model,
          customBaseUrl: currentDraft.customBaseUrl,
          apiKey: currentDraft.apiKeyInput.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (json?.ok) {
        setTestResult({
          ok: true,
          message: json.reply || "কানেকশন সফল হয়েছে!",
          latencyMs: json.latencyMs,
        });
      } else {
        setTestResult({
          ok: false,
          message:
            json?.error ||
            "কানেকশন ব্যর্থ হয়েছে। API Key ও মডেল নাম যাচাই করুন।",
        });
      }
    } catch {
      setTestResult({
        ok: false,
        message: "নেটওয়ার্ক ত্রুটির কারণে টেস্ট করা যায়নি।",
      });
    } finally {
      setTesting(false);
    }
  }

  const configuredCount = FREE_AI_PROVIDERS.filter(
    (p) => settings.providers[p.id]?.hasKey
  ).length;
  const activeMeta = getProviderMeta(settings.activeProvider);
  const activeHasKey = settings.providers[settings.activeProvider]?.hasKey;

  if (loading) {
    return (
      <div className="bg-white border border-blue-100 rounded-2xl p-8 text-center text-xs text-slate-500">
        AI সেটিংস লোড হচ্ছে...
      </div>
    );
  }

  const presetModelOptions = [
    ...currentProviderMeta.models.map((m) => ({
      value: m.id,
      label: m.label,
    })),
    ...(currentProviderMeta.models.some((m) => m.id === currentDraft.model)
      ? []
      : [
          {
            value: currentDraft.model,
            label: `${currentDraft.model} (কাস্টম মডেল)`,
          },
        ]),
  ];

  return (
    <form onSubmit={handleSaveAll} className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-extrabold uppercase tracking-wider">
            <svg
              viewBox="0 0 24 24"
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <span>Super Admin Only • AES-256 Encrypted</span>
          </div>
          <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
            ফ্রি AI API কন্ট্রোল প্যানেল
          </h1>
          <p className="text-xs text-slate-500">
            যেকোনো ফ্রি AI সার্ভিসের (Gemini, Groq, OpenRouter, Mistral, Cerebras) API Key এখান থেকে বসান বা পরিবর্তন করুন।
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-1 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
              activeHasKey
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-amber-50 border-amber-200 text-amber-800"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                activeHasKey ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {activeHasKey
              ? `সক্রিয়: ${activeMeta.name}`
              : "অফলাইন নলেজ মোড (API Key যুক্ত নেই)"}
          </span>
          <span className="text-[11px] text-slate-500">
            মোট যুক্ত ফ্রি API: {configuredCount}টি
          </span>
        </div>
      </div>

      {/* General Controls */}
      <div className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        <h2 className="text-sm font-extrabold text-slate-900">
          ১. মূল AI সহায়ক কনফিগারেশন
        </h2>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="flex items-center justify-between bg-blue-50/60 border border-blue-100 rounded-xl px-3.5 py-3 cursor-pointer">
            <div className="pr-2">
              <p className="text-xs font-extrabold text-slate-900">
                ওয়েবসাইটে AI সহায়ক চালু রাখুন
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                বন্ধ করলে হোম ও ড্যাশবোর্ডে AI চ্যাট বাটন লুকানো থাকবে
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) =>
                setSettings((s) => ({ ...s, enabled: e.target.checked }))
              }
              className="w-4 h-4 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3 cursor-pointer">
            <div className="pr-2">
              <p className="text-xs font-extrabold text-slate-900">
                অটো ব্যাকআপ AI (Auto-Failover)
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                প্রধান ফ্রি API-র লিমিট শেষ হলে অন্য সেভ করা ফ্রি API অটো কাজ করবে
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoFallback}
              onChange={(e) =>
                setSettings((s) => ({ ...s, autoFallback: e.target.checked }))
              }
              className="w-4 h-4 accent-blue-600 shrink-0"
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">
              প্রধান সক্রিয় ফ্রি AI প্রোভাইডার
            </label>
            <CustomSelect
              title="প্রধান AI প্রোভাইডার নির্বাচন করুন"
              value={settings.activeProvider}
              onChange={(val) => {
                const pid = val as FreeAiProviderId;
                setSettings((s) => ({ ...s, activeProvider: pid }));
                setSelectedTabProvider(pid);
              }}
              options={FREE_AI_PROVIDERS.map((p) => ({
                value: p.id,
                label: `${p.name}${
                  settings.providers[p.id]?.hasKey ? " (Key সেট আছে)" : ""
                }`,
              }))}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">
              AI সহায়কের নাম
            </label>
            <input
              value={settings.assistantName}
              onChange={(e) =>
                setSettings((s) => ({ ...s, assistantName: e.target.value }))
              }
              placeholder="বনভেটি AI সহায়ক"
              className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none select-text"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700">
            চ্যাট ওপেন হলে প্রথম স্বাগতম বার্তা
          </label>
          <textarea
            rows={2}
            value={settings.welcomeMessage}
            onChange={(e) =>
              setSettings((s) => ({ ...s, welcomeMessage: e.target.value }))
            }
            className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none select-text"
          />
        </div>
      </div>

      {/* Free AI Providers API Key Vault */}
      <div className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              ২. ফ্রি AI প্রোভাইডার ও API Key সেটআপ
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              এক বা একাধিক ফ্রি প্রোভাইডারের API Key সেভ করে রাখতে পারেন। Key সার্ভারে এনক্রিপ্ট হয়ে সেভ থাকে।
            </p>
          </div>
        </div>

        {/* Provider Selector Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {FREE_AI_PROVIDERS.map((p) => {
            const isSelected = selectedTabProvider === p.id;
            const hasSavedKey =
              settings.providers[p.id]?.hasKey && !drafts[p.id]?.clearKey;
            const isPrimary = settings.activeProvider === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedTabProvider(p.id);
                  setTestResult(null);
                }}
                className={`text-left rounded-xl p-2.5 border transition cursor-pointer ${
                  isSelected
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-slate-50 hover:bg-blue-50/70 text-slate-800 border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      hasSavedKey
                        ? isSelected
                          ? "bg-emerald-300"
                          : "bg-emerald-500"
                        : isSelected
                        ? "bg-white/40"
                        : "bg-slate-300"
                    }`}
                  />
                  {isPrimary && (
                    <span
                      className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      প্রধান
                    </span>
                  )}
                </div>
                <p className="text-xs font-extrabold mt-1.5 truncate">
                  {p.name.split(" (")[0]}
                </p>
                <p
                  className={`text-[10px] truncate mt-0.5 ${
                    isSelected ? "text-blue-100" : "text-slate-500"
                  }`}
                >
                  {hasSavedKey ? "API যুক্ত আছে" : "ফ্রি API"}
                </p>
              </button>
            );
          })}
        </div>

        {/* Active Selected Provider Setup Box */}
        <div className="rounded-2xl border border-blue-200 bg-blue-50/35 p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  {currentProviderMeta.name}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold">
                  {currentProviderMeta.badge}
                </span>
                {settings.activeProvider !== selectedTabProvider && (
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((s) => ({
                        ...s,
                        activeProvider: selectedTabProvider,
                      }))
                    }
                    className="px-2.5 py-0.5 rounded-full bg-white hover:bg-blue-600 hover:text-white border border-blue-300 text-blue-700 text-[10px] font-extrabold transition cursor-pointer"
                  >
                    এটিকে প্রধান প্রোভাইডার করুন
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {currentProviderMeta.description}
              </p>
            </div>

            <a
              href={currentProviderMeta.getKeyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-blue-50 border border-blue-200 text-blue-700 text-xs font-extrabold shrink-0 shadow-2xs transition"
            >
              <span>{currentProviderMeta.getKeyLabel}</span>
              <svg
                viewBox="0 0 24 24"
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path d="M7 17L17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          </div>

          {/* Saved Key Status */}
          {currentSlot?.hasKey && !currentDraft.clearKey ? (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
              <div className="text-xs text-emerald-900 font-semibold">
                সেভ করা API Key:{" "}
                <code className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-emerald-200">
                  {currentSlot.keyMask}
                </code>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateCurrentDraft({ clearKey: true, apiKeyInput: "" })
                }
                className="text-[11px] font-extrabold text-rose-700 hover:text-rose-800 bg-white border border-rose-200 px-2.5 py-1 rounded-lg cursor-pointer"
              >
                এই Key মুছে ফেলুন
              </button>
            </div>
          ) : currentDraft.clearKey ? (
            <div className="flex items-center justify-between gap-2 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2 text-xs text-rose-800 font-semibold">
              <span>সেভ বাটনে চাপ দিলে আগের সেভ করা API Key মুছে যাবে।</span>
              <button
                type="button"
                onClick={() => updateCurrentDraft({ clearKey: false })}
                className="underline font-bold cursor-pointer"
              >
                বাতিল করুন
              </button>
            </div>
          ) : null}

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                ফ্রি মডেল নির্বাচন করুন
              </label>
              <CustomSelect
                title="মডেল নির্বাচন করুন"
                value={currentDraft.model}
                onChange={(m) => updateCurrentDraft({ model: m })}
                options={presetModelOptions}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                অথবা যেকোনো মডেল ID লিখুন
              </label>
              <input
                value={currentDraft.model}
                onChange={(e) => updateCurrentDraft({ model: e.target.value })}
                placeholder={currentProviderMeta.defaultModel}
                className="w-full bg-white border border-slate-200 focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none select-text"
              />
            </div>
          </div>

          {selectedTabProvider === "custom" && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                কাস্টম API Base URL (OpenAI-Compatible)
              </label>
              <input
                value={currentDraft.customBaseUrl}
                onChange={(e) =>
                  updateCurrentDraft({ customBaseUrl: e.target.value })
                }
                placeholder="https://models.inference.ai.azure.com"
                className="w-full bg-white border border-slate-200 focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none select-text"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">
              {currentSlot?.hasKey && !currentDraft.clearKey
                ? "নতুন API Key বসান (খালি রাখলে আগের সেভ করা Key বহাল থাকবে)"
                : `${currentProviderMeta.name}-এর API Key বসান`}
            </label>
            <div className="flex gap-2">
              <input
                type={showKey ? "text" : "password"}
                value={currentDraft.apiKeyInput}
                onChange={(e) =>
                  updateCurrentDraft({
                    apiKeyInput: e.target.value,
                    clearKey: false,
                  })
                }
                placeholder={currentProviderMeta.keyPlaceholder}
                autoComplete="off"
                className="flex-1 bg-white border border-slate-200 focus:border-blue-500 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none select-text"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold cursor-pointer shrink-0"
              >
                {showKey ? "লুকান" : "দেখুন"}
              </button>
            </div>
          </div>

          {testResult && (
            <div
              className={`rounded-xl border px-3.5 py-3 text-xs leading-relaxed ${
                testResult.ok
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              }`}
            >
              <p className="font-extrabold">
                {testResult.ok
                  ? `কানেকশন সফল ✓ (${testResult.latencyMs || 0} ms)`
                  : "কানেকশন ব্যর্থ হয়েছে"}
              </p>
              <p className="mt-1">{testResult.message}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={testing}
              onClick={handleTestProvider}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-blue-50 border border-blue-300 text-blue-700 text-xs font-extrabold cursor-pointer disabled:opacity-50 transition"
            >
              {testing
                ? "কানেকশন চেক হচ্ছে..."
                : `${currentProviderMeta.name.split(" (")[0]} টেস্ট করুন`}
            </button>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 shadow-sm transition"
            >
              {saving ? "সেভ হচ্ছে..." : "সব AI সেটিংস সেভ করুন"}
            </button>
          </div>
        </div>
      </div>

      {/* Training Ready Notice */}
      <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-blue-600/10 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
          </svg>
        </div>
        <div className="text-xs text-slate-700 space-y-1 leading-relaxed">
          <p className="font-extrabold text-slate-900">
            ওয়েবসাইটের বেসিক নলেজ যুক্ত আছে • কাস্টম ট্রেনিংয়ের জন্য প্রস্তুত
          </p>
          <p>
            উপরে যেকোনো ফ্রি AI API Key বসিয়ে সেভ করলেই আপনার ওয়েবসাইটের AI সহায়ক সেই মডেলে চলবে। এরপর আপনি যেভাবে ট্রেনিং দিতে চাইবেন, ঠিক এখানেই কাস্টম প্রশ্নোত্তর ও ট্রেনিং সিস্টেম যুক্ত করা হবে।
          </p>
        </div>
      </div>
    </form>
  );
}
