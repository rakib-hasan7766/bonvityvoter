import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  DEFAULT_PUBLIC_AI_META,
  FREE_AI_PROVIDERS,
  FreeAiProviderId,
  getProviderMeta,
} from "@/lib/ai-providers";
import {
  AI_CONFIG_SITE_CONTENT_KEY,
  ChatTurnInput,
  StoredAiVaultConfig,
  callFreeAiProvider,
  decryptApiKey,
  parseStoredAiVaultConfig,
} from "@/lib/ai-crypto-server";
import {
  VOTER_PRIVACY_REFUSAL_TEXT,
  answerFromPortalKnowledge,
  buildPortalSystemPrompt,
  isVoterDataExtractionAttempt,
} from "@/lib/portal-ai-knowledge";

export const dynamic = "force-dynamic";

async function loadStoredConfig(): Promise<StoredAiVaultConfig> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_KEY?.trim();
  if (!url || !anonKey) {
    return parseStoredAiVaultConfig(null);
  }
  try {
    const sb = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data } = await sb
      .from("site_content")
      .select("value")
      .eq("key", AI_CONFIG_SITE_CONTENT_KEY)
      .maybeSingle();
    return parseStoredAiVaultConfig(data?.value);
  } catch {
    return parseStoredAiVaultConfig(null);
  }
}

export async function GET() {
  const cfg = await loadStoredConfig();
  return NextResponse.json({
    enabled: cfg.enabled,
    assistantName: cfg.assistantName || DEFAULT_PUBLIC_AI_META.assistantName,
    welcomeMessage: cfg.welcomeMessage || DEFAULT_PUBLIC_AI_META.welcomeMessage,
  });
}

export async function POST(req: NextRequest) {
  try {
    const cfg = await loadStoredConfig();
    if (!cfg.enabled) {
      return NextResponse.json(
        { error: "AI সহায়ক বর্তমানে বন্ধ রাখা হয়েছে।" },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawMessages: ChatTurnInput[] = Array.isArray(body?.messages)
      ? body.messages
          .filter(
            (m: any) =>
              (m?.role === "user" || m?.role === "assistant") &&
              typeof m?.content === "string" &&
              m.content.trim().length > 0
          )
          .slice(-12)
          .map((m: any) => ({
            role: m.role,
            content: String(m.content).slice(0, 1500),
          }))
      : [];

    const currentPath =
      typeof body?.currentPath === "string" ? body.currentPath : "/";
    const lastUserMessage =
      [...rawMessages].reverse().find((m) => m.role === "user")?.content || "";

    if (!lastUserMessage) {
      return NextResponse.json({ error: "প্রশ্ন লিখুন।" }, { status: 400 });
    }

    // Hard server-side privacy guard: never reveal or look up voter personal data
    if (isVoterDataExtractionAttempt(lastUserMessage)) {
      return NextResponse.json({
        reply: VOTER_PRIVACY_REFUSAL_TEXT,
        provider: "privacy-guard",
        model: "voter-privacy-shield",
      });
    }

    const assistantName =
      cfg.assistantName || DEFAULT_PUBLIC_AI_META.assistantName;
    const systemPrompt = `${buildPortalSystemPrompt(assistantName, {
      useBuiltInTraining: cfg.useBuiltInTraining,
      customTrainingNotes: cfg.customTrainingNotes,
      trainingPairs: cfg.trainingPairs,
    })}\n\n[ইউজার বর্তমানে ওয়েবসাইটের "${currentPath}" পেজে আছেন।]`;

    // Build provider execution order: activeProvider first, then other configured providers if autoFallback is ON
    const candidateOrder: FreeAiProviderId[] = [cfg.activeProvider];
    if (cfg.autoFallback) {
      for (const p of FREE_AI_PROVIDERS) {
        if (!candidateOrder.includes(p.id)) {
          candidateOrder.push(p.id);
        }
      }
    }

    for (const providerId of candidateOrder) {
      const slot = cfg.providers?.[providerId];
      const apiKey = decryptApiKey(slot?.encryptedKey);
      if (!apiKey) continue;

      const meta = getProviderMeta(providerId);
      const model = slot?.model || meta.defaultModel;
      const customBaseUrl = slot?.customBaseUrl || meta.defaultBaseUrl;

      const result = await callFreeAiProvider({
        provider: providerId,
        model,
        apiKey,
        customBaseUrl,
        systemPrompt,
        messages: rawMessages,
      });

      if (result.ok && result.reply) {
        return NextResponse.json({
          reply: result.reply,
          provider: providerId,
          model,
        });
      }
    }

    // Built-in instant portal knowledge fallback when no API key is configured yet or free rate limits are exhausted
    const fallbackReply = answerFromPortalKnowledge(
      lastUserMessage,
      currentPath,
      assistantName,
      cfg.trainingPairs
    );
    return NextResponse.json({
      reply: fallbackReply,
      provider: "portal-knowledge",
      model: "built-in",
    });
  } catch {
    return NextResponse.json(
      {
        reply:
          "দুঃখিত, এই মুহূর্তে উত্তর লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।",
        provider: "portal-knowledge",
      },
      { status: 200 }
    );
  }
}
