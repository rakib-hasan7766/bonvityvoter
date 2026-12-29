import crypto from "crypto";
import {
  AI_CONFIG_SITE_CONTENT_KEY,
  AiTrainingPair,
  DEFAULT_PUBLIC_AI_META,
  FREE_AI_PROVIDERS,
  FreeAiProviderId,
  SuperAdminAiSettingsView,
  SuperAdminProviderSlotView,
  getProviderMeta,
} from "./ai-providers";

export interface StoredProviderVaultSlot {
  model: string;
  customBaseUrl?: string;
  encryptedKey?: string;
  keyMask?: string;
  updatedAt?: string;
}

export interface StoredAiVaultConfig {
  enabled: boolean;
  assistantName: string;
  welcomeMessage: string;
  activeProvider: FreeAiProviderId;
  autoFallback: boolean;
  useBuiltInTraining: boolean;
  customTrainingNotes: string;
  trainingPairs: AiTrainingPair[];
  providers: Partial<Record<FreeAiProviderId, StoredProviderVaultSlot>>;
}

export function sanitizeTrainingPairs(raw: unknown): AiTrainingPair[] {
  if (!Array.isArray(raw)) return [];
  const out: AiTrainingPair[] = [];
  for (let i = 0; i < raw.length && out.length < 60; i++) {
    const item = raw[i] as any;
    const question =
      typeof item?.question === "string" ? item.question.trim().slice(0, 400) : "";
    const answer =
      typeof item?.answer === "string" ? item.answer.trim().slice(0, 1500) : "";
    if (!question || !answer) continue;
    out.push({
      id:
        typeof item?.id === "string" && item.id.trim()
          ? item.id.trim().slice(0, 64)
          : `qa-${i + 1}`,
      question,
      answer,
      enabled: typeof item?.enabled === "boolean" ? item.enabled : true,
    });
  }
  return out;
}

function getVaultKey(): Buffer {
  const secretMaterial = [
    process.env.AI_ENCRYPTION_SECRET || "",
    process.env.VAPID_PRIVATE_KEY || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    "bonvity-super-admin-ai-vault-v1",
  ].join("::");
  return crypto.createHash("sha256").update(secretMaterial).digest();
}

export function maskApiKey(plain: string): string {
  const trimmed = plain.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 8) {
    return `${trimmed.slice(0, 2)}••••${trimmed.slice(-2)}`;
  }
  return `${trimmed.slice(0, 4)}••••••••${trimmed.slice(-4)}`;
}

export function encryptApiKey(plain: string): string {
  const trimmed = plain.trim();
  if (!trimmed) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getVaultKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(trimmed, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptApiKey(payload?: string): string {
  if (!payload || !payload.startsWith("v1:")) return "";
  try {
    const parts = payload.split(":");
    if (parts.length !== 4) return "";
    const iv = Buffer.from(parts[1], "base64");
    const tag = Buffer.from(parts[2], "base64");
    const data = Buffer.from(parts[3], "base64");
    const decipher = crypto.createDecipheriv("aes-256-gcm", getVaultKey(), iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(data), decipher.final()]);
    return plain.toString("utf8");
  } catch {
    return "";
  }
}

export function parseStoredAiVaultConfig(raw?: string | null): StoredAiVaultConfig {
  const base: StoredAiVaultConfig = {
    enabled: DEFAULT_PUBLIC_AI_META.enabled,
    assistantName: DEFAULT_PUBLIC_AI_META.assistantName,
    welcomeMessage: DEFAULT_PUBLIC_AI_META.welcomeMessage,
    activeProvider: "gemini",
    autoFallback: true,
    useBuiltInTraining: true,
    customTrainingNotes: "",
    trainingPairs: [],
    providers: {},
  };
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw);
    const validIds = FREE_AI_PROVIDERS.map((p) => p.id);
    const activeProvider: FreeAiProviderId = validIds.includes(
      parsed?.activeProvider
    )
      ? parsed.activeProvider
      : "gemini";
    return {
      enabled:
        typeof parsed?.enabled === "boolean" ? parsed.enabled : base.enabled,
      assistantName:
        typeof parsed?.assistantName === "string" && parsed.assistantName.trim()
          ? parsed.assistantName.trim()
          : base.assistantName,
      welcomeMessage:
        typeof parsed?.welcomeMessage === "string" &&
        parsed.welcomeMessage.trim()
          ? parsed.welcomeMessage.trim()
          : base.welcomeMessage,
      activeProvider,
      autoFallback:
        typeof parsed?.autoFallback === "boolean" ? parsed.autoFallback : true,
      useBuiltInTraining:
        typeof parsed?.useBuiltInTraining === "boolean"
          ? parsed.useBuiltInTraining
          : true,
      customTrainingNotes:
        typeof parsed?.customTrainingNotes === "string"
          ? parsed.customTrainingNotes
          : "",
      trainingPairs: sanitizeTrainingPairs(parsed?.trainingPairs),
      providers:
        parsed?.providers && typeof parsed.providers === "object"
          ? parsed.providers
          : {},
    };
  } catch {
    return base;
  }
}

export function toSuperAdminAiView(
  cfg: StoredAiVaultConfig
): SuperAdminAiSettingsView {
  const providers = {} as Record<FreeAiProviderId, SuperAdminProviderSlotView>;
  for (const meta of FREE_AI_PROVIDERS) {
    const slot = cfg.providers?.[meta.id];
    const decrypted = decryptApiKey(slot?.encryptedKey);
    const hasKey = Boolean(decrypted);
    providers[meta.id] = {
      model: slot?.model?.trim() || meta.defaultModel,
      customBaseUrl: slot?.customBaseUrl?.trim() || meta.defaultBaseUrl,
      hasKey,
      keyMask: hasKey ? slot?.keyMask || maskApiKey(decrypted) : "",
      updatedAt: slot?.updatedAt || "",
    };
  }
  return {
    enabled: cfg.enabled,
    assistantName: cfg.assistantName,
    welcomeMessage: cfg.welcomeMessage,
    activeProvider: cfg.activeProvider,
    autoFallback: cfg.autoFallback,
    useBuiltInTraining: cfg.useBuiltInTraining,
    customTrainingNotes: cfg.customTrainingNotes,
    trainingPairs: cfg.trainingPairs || [],
    providers,
  };
}

function cleanModelText(raw: string): string {
  // Strip <think>...</think> blocks emitted by reasoning models like Qwen3 / DeepSeek
  return raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

export interface ChatTurnInput {
  role: "user" | "assistant";
  content: string;
}

export async function callFreeAiProvider({
  provider,
  model,
  apiKey,
  customBaseUrl,
  systemPrompt,
  messages,
}: {
  provider: FreeAiProviderId;
  model: string;
  apiKey: string;
  customBaseUrl?: string;
  systemPrompt: string;
  messages: ChatTurnInput[];
}): Promise<{ ok: boolean; reply?: string; error?: string }> {
  const meta = getProviderMeta(provider);
  const targetModel = (model || meta.defaultModel).trim();
  const key = apiKey.trim();
  if (!key) {
    return { ok: false, error: "API Key দেওয়া হয়নি।" };
  }

  try {
    if (provider === "gemini") {
      const base = (
        customBaseUrl || "https://generativelanguage.googleapis.com/v1beta"
      ).replace(/\/+$/, "");
      const url = `${base}/models/${encodeURIComponent(
        targetModel
      )}:generateContent?key=${encodeURIComponent(key)}`;

      const contents = messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents,
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 1000,
          },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          data?.error?.message || `Gemini API Error (HTTP ${res.status})`;
        return { ok: false, error: msg };
      }

      const parts = data?.candidates?.[0]?.content?.parts;
      const text = Array.isArray(parts)
        ? parts
            .map((p: any) => (typeof p?.text === "string" ? p.text : ""))
            .join("")
        : "";
      const cleaned = cleanModelText(text);
      if (!cleaned) {
        return { ok: false, error: "মডেল থেকে কোনো টেক্সট উত্তর আসেনি।" };
      }
      return { ok: true, reply: cleaned };
    }

    // OpenAI-compatible providers: Groq, OpenRouter, Mistral, Cerebras, Custom
    const baseUrl = (customBaseUrl || meta.defaultBaseUrl).replace(/\/+$/, "");
    const endpoint = baseUrl.endsWith("/chat/completions")
      ? baseUrl
      : `${baseUrl}/chat/completions`;

    const headers: Record<string, string> = {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    };
    if (provider === "openrouter") {
      headers["HTTP-Referer"] = "https://bonvityvoter.vercel.app";
      headers["X-Title"] = "Bonvity 2027 Portal";
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: targetModel,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
        ],
        temperature: 0.35,
        max_tokens: 1000,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg =
        data?.error?.message ||
        data?.message ||
        `${meta.name} Error (HTTP ${res.status})`;
      return { ok: false, error: String(errMsg) };
    }

    const choiceContent = data?.choices?.[0]?.message?.content;
    let rawReply = "";
    if (typeof choiceContent === "string") {
      rawReply = choiceContent;
    } else if (Array.isArray(choiceContent)) {
      rawReply = choiceContent
        .map((c: any) =>
          typeof c === "string" ? c : c?.text || c?.content || ""
        )
        .join("");
    }
    const cleaned = cleanModelText(rawReply);
    if (!cleaned) {
      return { ok: false, error: "মডেল থেকে খালি উত্তর এসেছে।" };
    }
    return { ok: true, reply: cleaned };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || "নেটওয়ার্ক বা কানেকশন ত্রুটি হয়েছে।",
    };
  }
}

export { AI_CONFIG_SITE_CONTENT_KEY };
