import { NextRequest, NextResponse } from "next/server";
import {
  MUSE_PORTAL_SYSTEM_PROMPT,
  answerFromPortalKnowledge,
} from "@/lib/portal-ai-knowledge";

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

function extractMuseReply(payload: any): string {
  if (!payload) return "";
  if (typeof payload.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  const choiceMsg = payload?.choices?.[0]?.message?.content;
  if (typeof choiceMsg === "string" && choiceMsg.trim()) {
    return choiceMsg.trim();
  }
  if (Array.isArray(choiceMsg)) {
    const joined = choiceMsg
      .map((part: any) =>
        typeof part === "string" ? part : part?.text || part?.content || ""
      )
      .join("")
      .trim();
    if (joined) return joined;
  }
  if (Array.isArray(payload.output)) {
    const texts: string[] = [];
    for (const item of payload.output) {
      if (typeof item?.text === "string") texts.push(item.text);
      if (Array.isArray(item?.content)) {
        for (const c of item.content) {
          if (typeof c?.text === "string") texts.push(c.text);
        }
      }
    }
    const combined = texts.join("\n").trim();
    if (combined) return combined;
  }
  return "";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawMessages: ChatTurn[] = Array.isArray(body?.messages)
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
      return NextResponse.json(
        { error: "প্রশ্ন লিখুন।" },
        { status: 400 }
      );
    }

    const apiKey = (
      process.env.MUSE_API_KEY ||
      process.env.META_MODEL_API_KEY ||
      process.env.MODEL_API_KEY ||
      ""
    ).trim();

    if (apiKey) {
      const baseUrl = (
        process.env.MUSE_API_BASE_URL || "https://api.meta.ai/v1"
      ).replace(/\/+$/, "");
      const primaryModel = (
        process.env.MUSE_MODEL || "muse-spark-1.3"
      ).trim();

      const systemWithContext = `${MUSE_PORTAL_SYSTEM_PROMPT}\n\n[ইউজার বর্তমানে ওয়েবসাইটের "${currentPath}" পেজে আছেন।]`;

      // 1. Try Meta Model API OpenAI-compatible /chat/completions endpoint
      try {
        const chatRes = await fetch(`${baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: primaryModel,
            messages: [
              { role: "system", content: systemWithContext },
              ...rawMessages,
            ],
            temperature: 0.35,
            max_tokens: 900,
          }),
        });

        if (chatRes.ok) {
          const data = await chatRes.json();
          const reply = extractMuseReply(data);
          if (reply) {
            return NextResponse.json({
              reply,
              provider: "muse",
              model: primaryModel,
            });
          }
        }
      } catch {
        // Fall through to /responses endpoint
      }

      // 2. Fallback to Meta Model API /responses endpoint (muse-spark-1.3 or muse-ember-1.1)
      for (const candidateModel of [primaryModel, "muse-ember-1.1"]) {
        try {
          const respRes = await fetch(`${baseUrl}/responses`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: candidateModel,
              instructions: systemWithContext,
              input: rawMessages.map((m) => ({
                role: m.role,
                content: m.content,
              })),
            }),
          });

          if (respRes.ok) {
            const data = await respRes.json();
            const reply = extractMuseReply(data);
            if (reply) {
              return NextResponse.json({
                reply,
                provider: "muse",
                model: candidateModel,
              });
            }
          }
        } catch {
          // Continue to next fallback
        }
      }
    }

    // Built-in instant portal knowledge fallback so the assistant always works 24/7
    const fallbackReply = answerFromPortalKnowledge(
      lastUserMessage,
      currentPath
    );
    return NextResponse.json({
      reply: fallbackReply,
      provider: "portal-knowledge",
      model: "muse-portal-guide",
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
