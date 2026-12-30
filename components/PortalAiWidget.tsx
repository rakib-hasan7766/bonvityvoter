"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { DEFAULT_PUBLIC_AI_META, PublicAiMeta } from "@/lib/ai-providers";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const HOME_SUGGESTIONS = [
  "ওয়েবসাইটে কী কী সুবিধা আছে?",
  "ভোটার ক্রমিক কীভাবে খুঁজব?",
  "অভিযোগ ও ট্র্যাকিং নিয়ম কী?",
  "স্বেচ্ছাসেবক আবেদন কীভাবে করব?",
];

const DASHBOARD_SUGGESTIONS = [
  "কোন রোলের কী কী ক্ষমতা?",
  "থার্মাল প্রিন্টারে স্লিপ প্রিন্ট নিয়ম",
  "PDF ভোটার তালিকা কীভাবে আপলোড করব?",
  "পরিবার ভিউ ও স্লিপ ডিজাইন কীভাবে কাজ করে?",
];

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-extrabold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedReply({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-slate-700">
      {lines.map((raw, i) => {
        const line = raw.trim();
        if (!line) return <div key={i} className="h-1" />;
        if (line === "---") {
          return <hr key={i} className="border-blue-100 my-2" />;
        }
        if (line.startsWith("- ") || line.startsWith("• ")) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 shrink-0" />
              <span>{renderInlineBold(line.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

export function PortalAiWidget() {
  const pathname = usePathname() || "/";
  const isDashboard = pathname.startsWith("/dashboard");
  const [meta, setMeta] = useState<PublicAiMeta>(DEFAULT_PUBLIC_AI_META);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: DEFAULT_PUBLIC_AI_META.welcomeMessage,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const btnRef = useRef<HTMLDivElement | null>(null);
  const [btnPos, setBtnPos] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const clampBtnPos = (x: number, y: number) => {
    const w = btnRef.current?.offsetWidth || 136;
    const h = btnRef.current?.offsetHeight || 44;
    const maxX = Math.max(8, window.innerWidth - w - 8);
    const maxY = Math.max(8, window.innerHeight - h - 8);
    return {
      x: Math.min(Math.max(8, x), maxX),
      y: Math.min(Math.max(8, y), maxY),
    };
  };

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem("bonvity_ai_dismissed") === "1") {
        setDismissed(true);
      }
      const saved = window.localStorage.getItem("bonvity_ai_btn_pos");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.x === "number" && typeof parsed?.y === "number") {
          setBtnPos(clampBtnPos(parsed.x, parsed.y));
        }
      }
    } catch {}
    const onResize = () => {
      setBtnPos((prev) => (prev ? clampBtnPos(prev.x, prev.y) : prev));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/ai/chat")
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data) return;
        const nextMeta: PublicAiMeta = {
          enabled:
            typeof data.enabled === "boolean"
              ? data.enabled
              : DEFAULT_PUBLIC_AI_META.enabled,
          assistantName:
            typeof data.assistantName === "string" && data.assistantName.trim()
              ? data.assistantName.trim()
              : DEFAULT_PUBLIC_AI_META.assistantName,
          welcomeMessage:
            typeof data.welcomeMessage === "string" &&
            data.welcomeMessage.trim()
              ? data.welcomeMessage.trim()
              : DEFAULT_PUBLIC_AI_META.welcomeMessage,
        };
        setMeta(nextMeta);
        setMessages((prev) =>
          prev.length === 1 && prev[0].id === "welcome"
            ? [{ id: "welcome", role: "assistant", content: nextMeta.welcomeMessage }]
            : prev
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
  }, [open]);

  if (!meta.enabled || dismissed) return null;

  async function sendQuestion(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPath: pathname,
          messages: nextHistory
            .filter((m) => m.id !== "welcome")
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      const replyText =
        typeof data?.reply === "string" && data.reply.trim()
          ? data.reply.trim()
          : typeof data?.error === "string"
          ? data.error
          : "দুঃখিত, এই মুহূর্তে উত্তর দেওয়া সম্ভব হয়নি। আবার চেষ্টা করুন।";

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: replyText,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content:
            "নেটওয়ার্ক সমস্যার কারণে সংযোগ করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setMessages([
      { id: "welcome", role: "assistant", content: meta.welcomeMessage },
    ]);
    setInput("");
  }

  const suggestions = isDashboard ? DASHBOARD_SUGGESTIONS : HOME_SUGGESTIONS;

  return (
    <div className="print:hidden">
      {open && (
        <div
          role="dialog"
          aria-label={meta.assistantName}
          className={`fixed z-[95] right-3 left-3 sm:left-auto sm:right-5 sm:w-[395px] bg-white border border-blue-200 rounded-3xl shadow-[0_24px_64px_-12px_rgba(30,64,175,0.28)] flex flex-col overflow-hidden ${
            isDashboard
              ? "bottom-36 lg:bottom-20 max-h-[68vh] lg:max-h-[76vh]"
              : "bottom-20 max-h-[76vh]"
          }`}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600 px-4 py-3.5 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 text-white"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
                  <path d="M19 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-extrabold tracking-tight truncate">
                    {meta.assistantName}
                  </h3>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white/20 text-[9px] font-bold uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                    সক্রিয়
                  </span>
                </div>
                <p className="text-[11px] text-blue-100 truncate">
                  ওয়েবসাইটের সব কাজ ও নিয়মের গাইড
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={handleReset}
                  title="চ্যাট নতুন করে শুরু করুন"
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="চ্যাট বন্ধ করুন"
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-gradient-to-b from-blue-50/40 to-white"
          >
            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[84%] rounded-2xl rounded-br-md bg-blue-600 text-white px-3.5 py-2.5 text-xs sm:text-[13px] font-medium leading-relaxed shadow-xs">
                    {m.content}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex justify-start">
                  <div className="max-w-[92%] rounded-2xl rounded-bl-md bg-white border border-blue-100 px-3.5 py-2.5 shadow-xs">
                    <FormattedReply text={m.content} />
                  </div>
                </div>
              )
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-md bg-white border border-blue-100 px-4 py-3 shadow-xs flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce"
                    style={{ animationDelay: "150ms" }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce"
                    style={{ animationDelay: "300ms" }}
                  />
                </div>
              </div>
            )}

            {messages.length <= 2 && !loading && (
              <div className="pt-1 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  দ্রুত প্রশ্ন করুন
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendQuestion(q)}
                      className="text-left text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 rounded-xl px-2.5 py-1.5 transition cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="p-2.5 bg-white border-t border-blue-100 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="যেকোনো ফিচার বা নিয়ম জানতে লিখুন..."
              className="flex-1 min-w-0 bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none transition"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="প্রশ্ন পাঠান"
              className="w-10 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white flex items-center justify-center shrink-0 transition cursor-pointer shadow-xs"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 2L11 13" />
                <path d="M22 2l-7 20-4-9-9-4 20-7z" />
              </svg>
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button */}
      <div
        ref={btnRef}
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          const rect = e.currentTarget.getBoundingClientRect();
          dragStateRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: rect.left,
            origY: rect.top,
            moved: false,
          };
          setDragging(true);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
        }}
        onPointerMove={(e) => {
          const st = dragStateRef.current;
          if (!st) return;
          const dx = e.clientX - st.startX;
          const dy = e.clientY - st.startY;
          if (!st.moved && Math.hypot(dx, dy) > 5) {
            st.moved = true;
          }
          if (st.moved) {
            setBtnPos(clampBtnPos(st.origX + dx, st.origY + dy));
          }
        }}
        onPointerUp={(e) => {
          const st = dragStateRef.current;
          setDragging(false);
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {}
          if (st?.moved) {
            const next = clampBtnPos(
              st.origX + (e.clientX - st.startX),
              st.origY + (e.clientY - st.startY)
            );
            setBtnPos(next);
            try {
              window.localStorage.setItem(
                "bonvity_ai_btn_pos",
                JSON.stringify(next)
              );
            } catch {}
            setTimeout(() => {
              if (dragStateRef.current === st) {
                dragStateRef.current = null;
              }
            }, 0);
          } else {
            dragStateRef.current = null;
          }
        }}
        onPointerCancel={() => {
          setDragging(false);
          dragStateRef.current = null;
        }}
        style={
          btnPos
            ? { left: btnPos.x, top: btnPos.y, right: "auto", bottom: "auto" }
            : undefined
        }
        className={`fixed z-[94] touch-none select-none ${
          btnPos
            ? ""
            : `right-4 sm:right-5 ${
                isDashboard ? "bottom-20 lg:bottom-5" : "bottom-5"
              }`
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            if (dragStateRef.current?.moved) {
              e.preventDefault();
              dragStateRef.current = null;
              return;
            }
            setOpen((v) => !v);
          }}
          aria-label={`${meta.assistantName} খুলুন`}
          className={`group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-700 to-sky-600 hover:from-blue-600 hover:to-sky-500 text-white pl-3.5 pr-4 py-2.5 shadow-[0_12px_30px_-6px_rgba(37,99,235,0.55)] border border-white/30 ${
            dragging ? "scale-105 cursor-grabbing" : "transition-all active:scale-95 cursor-grab"
          }`}
        >
          <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center">
            {open ? (
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
                <path d="M19 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" />
              </svg>
            )}
          </span>
          <span className="text-xs font-extrabold tracking-tight">
            AI সহায়ক
          </span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
            setDismissed(true);
            try {
              window.sessionStorage.setItem("bonvity_ai_dismissed", "1");
            } catch {}
          }}
          title="AI সহায়ক বন্ধ করুন"
          aria-label="AI সহায়ক বন্ধ করুন"
          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-800 hover:bg-rose-600 text-white border border-white shadow flex items-center justify-center text-[10px] font-bold cursor-pointer transition"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
