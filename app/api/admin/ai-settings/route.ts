import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  FREE_AI_PROVIDERS,
  FreeAiProviderId,
  getProviderMeta,
} from "@/lib/ai-providers";
import {
  AI_CONFIG_SITE_CONTENT_KEY,
  StoredAiVaultConfig,
  callFreeAiProvider,
  decryptApiKey,
  encryptApiKey,
  maskApiKey,
  parseStoredAiVaultConfig,
  sanitizeTrainingPairs,
  toSuperAdminAiView,
} from "@/lib/ai-crypto-server";
import {
  VOTER_PRIVACY_REFUSAL_TEXT,
  answerFromPortalKnowledge,
  buildPortalSystemPrompt,
  isVoterDataExtractionAttempt,
} from "@/lib/portal-ai-knowledge";

async function authenticateSuperAdmin(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!token) {
    return { error: "লগইন সেশন পাওয়া যায়নি।", status: 401 as const };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_KEY?.trim();
  if (!url || !anonKey) {
    return { error: "সার্ভার কনফিগারেশন অনুপস্থিত।", status: 500 as const };
  }

  const sb = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data: authData, error: authErr } = await sb.auth.getUser(token);
  if (authErr || !authData?.user?.id) {
    return { error: "অবৈধ সেশন। আবার লগইন করুন।", status: 401 as const };
  }

  const { data: userRow } = await sb
    .from("users")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  if (userRow?.role !== "super_admin") {
    return {
      error: "শুধুমাত্র সুপার অ্যাডমিন AI API সেটিংস পরিচালনা করতে পারবেন।",
      status: 403 as const,
    };
  }

  return { sb, userId: authData.user.id };
}

export async function GET(req: NextRequest) {
  const auth = await authenticateSuperAdmin(req);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { data } = await auth.sb
    .from("site_content")
    .select("value")
    .eq("key", AI_CONFIG_SITE_CONTENT_KEY)
    .maybeSingle();

  const stored = parseStoredAiVaultConfig(data?.value);
  return NextResponse.json({
    settings: toSuperAdminAiView(stored),
  });
}

export async function POST(req: NextRequest) {
  const auth = await authenticateSuperAdmin(req);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => ({}));
  const action = body?.action || "save";

  const { data: existingRow } = await auth.sb
    .from("site_content")
    .select("value")
    .eq("key", AI_CONFIG_SITE_CONTENT_KEY)
    .maybeSingle();

  const current: StoredAiVaultConfig = parseStoredAiVaultConfig(
    existingRow?.value
  );
  const validIds = FREE_AI_PROVIDERS.map((p) => p.id);

  if (action === "test") {
    const provider: FreeAiProviderId = validIds.includes(body?.provider)
      ? body.provider
      : current.activeProvider;
    const meta = getProviderMeta(provider);
    const slot = current.providers?.[provider];
    const typedKey =
      typeof body?.apiKey === "string" ? body.apiKey.trim() : "";
    const resolvedKey = typedKey || decryptApiKey(slot?.encryptedKey);

    if (!resolvedKey) {
      return NextResponse.json(
        {
          ok: false,
          error: `${meta.name}-এর জন্য কোনো API Key দেওয়া বা সেভ করা নেই।`,
        },
        { status: 400 }
      );
    }

    const model =
      (typeof body?.model === "string" && body.model.trim()) ||
      slot?.model ||
      meta.defaultModel;
    const customBaseUrl =
      (typeof body?.customBaseUrl === "string" && body.customBaseUrl.trim()) ||
      slot?.customBaseUrl ||
      meta.defaultBaseUrl;

    const started = Date.now();
    const res = await callFreeAiProvider({
      provider,
      model,
      apiKey: resolvedKey,
      customBaseUrl,
      systemPrompt:
        "তুমি বনভেটি ২০২৭ ভোটার পোর্টালের AI সহায়ক। এক বাক্যে সংক্ষিপ্ত ও পরিষ্কার বাংলায় উত্তর দাও।",
      messages: [
        {
          role: "user",
          content: "এক বাক্যে বাংলায় নিশ্চিত করো যে API কানেকশন সচল আছে।",
        },
      ],
    });
    const latencyMs = Date.now() - started;

    return NextResponse.json({
      ok: res.ok,
      reply: res.reply || "",
      error: res.error || "",
      latencyMs,
      provider,
      model,
    });
  }

  if (action === "test_training") {
    const question =
      typeof body?.question === "string" ? body.question.trim().slice(0, 800) : "";
    if (!question) {
      return NextResponse.json(
        { ok: false, error: "টেস্ট করার জন্য একটি প্রশ্ন লিখুন।" },
        { status: 400 }
      );
    }

    if (isVoterDataExtractionAttempt(question)) {
      return NextResponse.json({
        ok: true,
        reply: VOTER_PRIVACY_REFUSAL_TEXT,
        provider: "privacy-guard",
        model: "voter-privacy-shield",
        latencyMs: 0,
      });
    }

    const useBuiltIn =
      typeof body?.useBuiltInTraining === "boolean"
        ? body.useBuiltInTraining
        : current.useBuiltInTraining;
    const customNotes =
      typeof body?.customTrainingNotes === "string"
        ? body.customTrainingNotes.slice(0, 12000)
        : current.customTrainingNotes;
    const pairs = Array.isArray(body?.trainingPairs)
      ? sanitizeTrainingPairs(body.trainingPairs)
      : current.trainingPairs;
    const assistantName =
      typeof body?.assistantName === "string" && body.assistantName.trim()
        ? body.assistantName.trim().slice(0, 60)
        : current.assistantName;

    const systemPrompt = buildPortalSystemPrompt(assistantName, {
      useBuiltInTraining: useBuiltIn,
      customTrainingNotes: customNotes,
      trainingPairs: pairs,
    });

    const provider: FreeAiProviderId = validIds.includes(body?.activeProvider)
      ? body.activeProvider
      : current.activeProvider;
    const candidateOrder: FreeAiProviderId[] = [provider];
    if (current.autoFallback) {
      for (const p of FREE_AI_PROVIDERS) {
        if (!candidateOrder.includes(p.id)) candidateOrder.push(p.id);
      }
    }

    const started = Date.now();
    for (const pid of candidateOrder) {
      const slot = current.providers?.[pid];
      const apiKey = decryptApiKey(slot?.encryptedKey);
      if (!apiKey) continue;
      const meta = getProviderMeta(pid);
      const model = slot?.model || meta.defaultModel;
      const res = await callFreeAiProvider({
        provider: pid,
        model,
        apiKey,
        customBaseUrl: slot?.customBaseUrl || meta.defaultBaseUrl,
        systemPrompt,
        messages: [{ role: "user", content: question }],
      });
      if (res.ok && res.reply) {
        return NextResponse.json({
          ok: true,
          reply: res.reply,
          provider: pid,
          model,
          latencyMs: Date.now() - started,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      reply: answerFromPortalKnowledge(
        question,
        "/dashboard",
        assistantName,
        pairs
      ),
      provider: "portal-knowledge",
      model: "built-in",
      latencyMs: Date.now() - started,
    });
  }

  // Save settings
  const nextConfig: StoredAiVaultConfig = {
    enabled:
      typeof body?.enabled === "boolean" ? body.enabled : current.enabled,
    assistantName:
      typeof body?.assistantName === "string" && body.assistantName.trim()
        ? body.assistantName.trim().slice(0, 60)
        : current.assistantName,
    welcomeMessage:
      typeof body?.welcomeMessage === "string" && body.welcomeMessage.trim()
        ? body.welcomeMessage.trim().slice(0, 500)
        : current.welcomeMessage,
    activeProvider: validIds.includes(body?.activeProvider)
      ? body.activeProvider
      : current.activeProvider,
    autoFallback:
      typeof body?.autoFallback === "boolean"
        ? body.autoFallback
        : current.autoFallback,
    useBuiltInTraining:
      typeof body?.useBuiltInTraining === "boolean"
        ? body.useBuiltInTraining
        : current.useBuiltInTraining,
    customTrainingNotes:
      typeof body?.customTrainingNotes === "string"
        ? body.customTrainingNotes.slice(0, 12000)
        : current.customTrainingNotes,
    trainingPairs: Array.isArray(body?.trainingPairs)
      ? sanitizeTrainingPairs(body.trainingPairs)
      : current.trainingPairs,
    providers: { ...(current.providers || {}) },
  };

  const incomingProviders =
    body?.providers && typeof body.providers === "object"
      ? body.providers
      : {};

  const nowIso = new Date().toISOString();
  for (const meta of FREE_AI_PROVIDERS) {
    const prevSlot = current.providers?.[meta.id] || {
      model: meta.defaultModel,
      customBaseUrl: meta.defaultBaseUrl,
    };
    const inc = incomingProviders[meta.id] || {};
    const nextModel =
      typeof inc.model === "string" && inc.model.trim()
        ? inc.model.trim().slice(0, 120)
        : prevSlot.model || meta.defaultModel;
    const nextBaseUrl =
      typeof inc.customBaseUrl === "string" && inc.customBaseUrl.trim()
        ? inc.customBaseUrl.trim().slice(0, 250)
        : prevSlot.customBaseUrl || meta.defaultBaseUrl;

    let encryptedKey = prevSlot.encryptedKey;
    let keyMask = prevSlot.keyMask;
    let updatedAt = prevSlot.updatedAt;

    if (inc.clearKey === true) {
      encryptedKey = "";
      keyMask = "";
      updatedAt = nowIso;
    } else if (typeof inc.apiKey === "string" && inc.apiKey.trim()) {
      const cleanKey = inc.apiKey.trim();
      encryptedKey = encryptApiKey(cleanKey);
      keyMask = maskApiKey(cleanKey);
      updatedAt = nowIso;
    }

    nextConfig.providers[meta.id] = {
      model: nextModel,
      customBaseUrl: nextBaseUrl,
      encryptedKey,
      keyMask,
      updatedAt,
    };
  }

  const { error: saveErr } = await auth.sb.from("site_content").upsert(
    {
      key: AI_CONFIG_SITE_CONTENT_KEY,
      value: JSON.stringify(nextConfig),
    },
    { onConflict: "key" }
  );

  if (saveErr) {
    return NextResponse.json(
      { error: `সেভ করা যায়নি: ${saveErr.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    settings: toSuperAdminAiView(nextConfig),
  });
}
