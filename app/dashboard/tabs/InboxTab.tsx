"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { InboxMessageRow, UserProfile } from "@/lib/dashboard-types";
import { ROLE_LABELS, isAdminRole, isSuperAdminRole, normalizeRole } from "@/lib/roles";
import { toBn } from "@/lib/voter-utils";
import { formatDateTimeBn } from "../utils";

export function InboxTab({
  messages,
  isAdmin,
  isSuperAdmin = false,
  currentUser,
  allUsers,
  onlineUserIds,
  isAnyAdminOnline,
  onSendMessage,
  onMarkThreadRead,
  onDeleteThread,
  onEditMessage,
  onUnsendMessage,
}: {
  messages: InboxMessageRow[];
  isAdmin: boolean;
  isSuperAdmin?: boolean;
  currentUser: UserProfile;
  allUsers: UserProfile[];
  onlineUserIds: string[];
  isAnyAdminOnline: boolean;
  onSendMessage: (targetUserId: string, text: string) => Promise<boolean>;
  onMarkThreadRead: (targetUserId: string) => Promise<void>;
  onDeleteThread?: (targetUserId: string) => Promise<void>;
  onEditMessage?: (messageId: string, newText: string) => Promise<boolean>;
  onUnsendMessage?: (messageId: string) => Promise<boolean>;
}) {
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [deletingThread, setDeletingThread] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [busyMsgId, setBusyMsgId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const onlineSet = useMemo(() => new Set(onlineUserIds), [onlineUserIds]);

  const chatTargets = useMemo(() => {
    if (!isAdmin) return [];
    const list = allUsers.filter((u) => {
      if (u.id === currentUser.id) return false;
      if (!isAdminRole(u.role)) return true;
      return isSuperAdmin ? true : isSuperAdminRole(u.role);
    });
    const q = search.trim().toLowerCase();

    const enriched = list.map((u) => {
      const targetIsAdmin = isAdminRole(u.role);
      const threadMsgs = messages.filter((m) =>
        targetIsAdmin
          ? (m.user_id === u.id && m.sender_id === currentUser.id) ||
            (m.user_id === currentUser.id && m.sender_id === u.id)
          : m.user_id === u.id
      );
      const lastMsg = threadMsgs[threadMsgs.length - 1];
      const unread = threadMsgs.filter((m) =>
        targetIsAdmin
          ? !m.is_read_by_admin && m.sender_id === u.id
          : !m.is_read_by_admin && !isAdminRole(m.sender_role)
      ).length;
      return {
        user: u,
        lastMsg,
        unread,
        lastTime: lastMsg ? new Date(lastMsg.created_at).getTime() : 0,
      };
    });

    const filtered = q
      ? enriched.filter((item) => {
          const name = (item.user.name || "").toLowerCase();
          const email = (item.user.email || "").toLowerCase();
          const phone = (item.user.phone || "").toLowerCase();
          return name.includes(q) || email.includes(q) || phone.includes(q);
        })
      : enriched;

    return filtered.sort((a, b) => {
      if (b.lastTime !== a.lastTime) return b.lastTime - a.lastTime;
      if (b.unread !== a.unread) return b.unread - a.unread;
      return (a.user.name || a.user.email || "").localeCompare(
        b.user.name || b.user.email || ""
      );
    });
  }, [isAdmin, isSuperAdmin, allUsers, currentUser.id, messages, search]);

  const activeUserId = isAdmin ? selectedUserId : currentUser.id;

  const activeUser = useMemo(() => {
    if (!isAdmin) return null;
    return allUsers.find((u) => u.id === selectedUserId) || null;
  }, [isAdmin, allUsers, selectedUserId]);

  const activeThread = useMemo(() => {
    if (!activeUserId) return [];
    const targetIsAdmin = activeUser ? isAdminRole(activeUser.role) : false;
    return messages
      .filter((m) =>
        targetIsAdmin
          ? (m.user_id === activeUserId && m.sender_id === currentUser.id) ||
            (m.user_id === currentUser.id && m.sender_id === activeUserId)
          : m.user_id === activeUserId
      )
      .sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
  }, [messages, activeUserId, activeUser, currentUser.id]);

  useEffect(() => {
    if (!activeUserId) return;
    const targetIsAdmin = activeUser ? isAdminRole(activeUser.role) : false;
    const hasUnread = isAdmin
      ? targetIsAdmin
        ? activeThread.some((m) => !m.is_read_by_admin && m.sender_id === activeUserId)
        : activeThread.some((m) => !m.is_read_by_admin && !isAdminRole(m.sender_role))
      : activeThread.some((m) => !m.is_read_by_user && isAdminRole(m.sender_role));
    if (hasUnread) {
      void onMarkThreadRead(activeUserId);
    }
  }, [activeUserId, activeUser, activeThread, isAdmin, onMarkThreadRead]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread.length, activeUserId]);

  useEffect(() => {
    const hasRecentOwnMsg = activeThread.some(
      (m) =>
        m.sender_id === currentUser.id &&
        Date.now() - new Date(m.created_at).getTime() <= 65_000
    );
    if (!hasRecentOwnMsg) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 2000);
    return () => window.clearInterval(id);
  }, [activeThread, currentUser.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeUserId || sending) return;
    setSending(true);
    const ok = await onSendMessage(activeUserId, text);
    if (ok) {
      setDraft("");
    }
    setSending(false);
  };

  const renderMessageBubble = (m: InboxMessageRow, isMineSide: boolean) => {
    const canModify =
      m.sender_id === currentUser.id &&
      nowMs - new Date(m.created_at).getTime() <= 60_000;
    const isEditing = editingId === m.id;
    const isBusy = busyMsgId === m.id;
    const senderUser =
      m.sender_id === currentUser.id
        ? currentUser
        : allUsers.find((u) => u.id === m.sender_id);
    const senderDisplayName =
      m.sender_name?.trim() ||
      senderUser?.name?.trim() ||
      senderUser?.email?.trim() ||
      ROLE_LABELS[normalizeRole(m.sender_role)];

    const isSeenByRecipient = isAdmin
      ? activeUser && isAdminRole(activeUser.role)
        ? Boolean(m.is_read_by_admin)
        : Boolean(m.is_read_by_user)
      : Boolean(m.is_read_by_admin);

    return (
      <div
        key={m.id}
        className={`flex flex-col ${isMineSide ? "items-end" : "items-start"}`}
      >
        <div
          className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-3.5 py-2 shadow-2xs ${
            isMineSide
              ? "bg-blue-600 text-white rounded-br-sm"
              : "bg-white border border-blue-100 text-slate-800 rounded-bl-sm"
          }`}
        >
          {((!isAdmin && !isMineSide) || (isAdmin && isMineSide)) && (
            <p
              className={`text-[10px] font-bold mb-0.5 ${
                isMineSide ? "text-blue-100" : "text-blue-700"
              }`}
            >
              {senderDisplayName}
            </p>
          )}

          {isEditing ? (
            <div className="space-y-1.5 min-w-[200px]">
              <input
                value={editDraft}
                onChange={(e) => setEditDraft(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === "Escape") {
                    setEditingId(null);
                  } else if (e.key === "Enter" && onEditMessage && editDraft.trim()) {
                    setBusyMsgId(m.id);
                    const ok = await onEditMessage(m.id, editDraft);
                    setBusyMsgId(null);
                    if (ok) setEditingId(null);
                  }
                }}
                autoFocus
                className="w-full rounded-lg px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-blue-200 focus:outline-none select-text"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="px-2 py-0.5 rounded bg-white/20 hover:bg-white/30 text-[10px] font-bold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  disabled={isBusy || !editDraft.trim()}
                  onClick={async () => {
                    if (!onEditMessage) return;
                    setBusyMsgId(m.id);
                    const ok = await onEditMessage(m.id, editDraft);
                    setBusyMsgId(null);
                    if (ok) setEditingId(null);
                  }}
                  className="px-2 py-0.5 rounded bg-white text-blue-700 text-[10px] font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {isBusy ? "..." : "সেভ"}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs sm:text-sm whitespace-pre-wrap break-words leading-relaxed select-text">
              {m.message}
            </p>
          )}

          <div
            className={`text-[9px] mt-1 flex items-center gap-1 ${
              isMineSide ? "text-blue-100 justify-end" : "text-slate-400"
            }`}
          >
            <span>
              {formatDateTimeBn(m.created_at)}
              {m.edited_at ? " • (সম্পাদিত)" : ""}
            </span>
            {isMineSide && (
              <span
                title={isSeenByRecipient ? "দেখা হয়েছে" : "পাঠানো হয়েছে"}
                aria-label={isSeenByRecipient ? "দেখা হয়েছে" : "পাঠানো হয়েছে"}
                className={`inline-flex items-center ${
                  isSeenByRecipient ? "text-cyan-200" : "text-blue-100/80"
                }`}
              >
                {isSeenByRecipient ? (
                  <svg
                    viewBox="0 0 20 14"
                    className="w-3.5 h-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M1.5 7.5 5 11l6.5-8" />
                    <path d="M7.5 7.5 11 11l7-8.5" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 14 14"
                    className="w-3 h-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M2 7.5 5.5 11 12 3.5" />
                  </svg>
                )}
              </span>
            )}
          </div>
        </div>

        {canModify && !isEditing && (
          <div className="flex items-center gap-2 mt-1 px-1">
            {onEditMessage && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setEditingId(m.id);
                  setEditDraft(m.message);
                }}
                className="text-[10px] font-bold text-slate-500 hover:text-blue-700 cursor-pointer"
              >
                এডিট
              </button>
            )}
            {onUnsendMessage && (
              <button
                type="button"
                disabled={isBusy}
                onClick={async () => {
                  setBusyMsgId(m.id);
                  await onUnsendMessage(m.id);
                  setBusyMsgId(null);
                }}
                className="text-[10px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                {isBusy ? "..." : "আনসেন্ড"}
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  if (!isAdmin) {
    return (
      <div className="bg-white border border-blue-100 rounded-2xl shadow-sm overflow-hidden flex flex-col h-[calc(100vh-14rem)] min-h-[420px] max-h-[680px]">
        <div className="px-4 py-3 bg-gradient-to-r from-blue-700 to-sky-600 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-9 h-9 rounded-full bg-white/20 flex items-center justify-center font-black text-sm shrink-0">
              A
              {isAnyAdminOnline && (
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-blue-700" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-extrabold truncate">
                অ্যাডমিন ও সুপার অ্যাডমিন ইনবক্স
              </h1>
              <p className="text-[11px] text-blue-100 truncate">
                {isAnyAdminOnline ? "অনলাইন • সরাসরি কথা বলুন" : "সরাসরি মেসেঞ্জারের মতো কথা বলুন"}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/20 shrink-0">
            সরাসরি চ্যাট
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-2.5 bg-slate-50">
          {activeThread.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 text-slate-500 space-y-1.5">
              <p className="text-sm font-bold text-slate-700">
                অ্যাডমিনের সাথে চ্যাট শুরু করুন
              </p>
              <p className="text-xs max-w-xs">
                কোনো প্রশ্ন, সমস্যা বা সহায়তার প্রয়োজন হলে নিচে মেসেজ লিখে পাঠান।
              </p>
            </div>
          ) : (
            activeThread.map((m) =>
              renderMessageBubble(m, !isAdminRole(m.sender_role))
            )
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-3 bg-white border-t border-blue-100 flex items-center gap-2"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="মেসেজ লিখুন..."
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-blue-500 select-text"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer transition shrink-0"
          >
            {sending ? "..." : "পাঠান"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="bg-white border border-blue-100 rounded-2xl shadow-sm overflow-hidden flex h-[calc(100vh-14rem)] min-h-[460px] max-h-[720px]">
      {/* Left: User list */}
      <div
        className={`${
          selectedUserId ? "hidden lg:flex" : "flex"
        } w-full lg:w-80 xl:w-88 shrink-0 flex-col border-r border-blue-100 bg-white`}
      >
        <div className="p-3.5 border-b border-blue-100 bg-blue-50/50 space-y-2.5">
          <div className="flex items-center justify-between">
            <h1 className="text-sm font-extrabold text-slate-900">
              ইনবক্স ({toBn(chatTargets.length)})
            </h1>
            <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
              ১-টু-১ চ্যাট
            </span>
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="নাম, ইমেইল বা নম্বর খুঁজুন..."
            className="w-full bg-white border border-blue-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 select-text"
          />
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {chatTargets.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              কোনো ইউজার পাওয়া যায়নি।
            </div>
          ) : (
            chatTargets.map(({ user, lastMsg, unread }) => {
              const isSelected = selectedUserId === user.id;
              const isOnline = onlineSet.has(user.id);
              const label = user.name || user.email || user.phone || "ইউজার";
              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => setSelectedUserId(user.id)}
                  className={`w-full text-left px-3.5 py-3 flex items-center gap-3 transition cursor-pointer ${
                    isSelected
                      ? "bg-blue-50 border-l-4 border-l-blue-600"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-sky-500 text-white flex items-center justify-center font-extrabold text-sm shrink-0">
                    {label.slice(0, 1).toUpperCase()}
                    {isOnline && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="text-xs font-extrabold text-slate-900 truncate">
                        {label}
                      </p>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                        {ROLE_LABELS[normalizeRole(user.role)]}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {lastMsg
                        ? `${
                            (
                              isAdminRole(user.role)
                                ? lastMsg.sender_id === currentUser.id
                                : isAdminRole(lastMsg.sender_role)
                            )
                              ? "আপনি: "
                              : ""
                          }${lastMsg.message}`
                        : user.phone || user.email || "কথা শুরু করুন"}
                    </p>
                  </div>
                  {unread > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                      {toBn(unread)}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Conversation */}
      <div
        className={`${
          selectedUserId ? "flex" : "hidden lg:flex"
        } flex-1 flex-col bg-slate-50 min-w-0`}
      >
        {!activeUser ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-500 space-y-1.5">
            <p className="text-sm font-extrabold text-slate-700">
              যেকোনো ইউজার সিলেক্ট করুন
            </p>
            <p className="text-xs max-w-xs">
              বাম পাশ থেকে ইউজার, স্বেচ্ছাসেবক বা ম্যানেজার সিলেক্ট করে আলাদাভাবে মেসেজ পাঠান।
            </p>
          </div>
        ) : (
          <>
            <div className="px-4 py-3 bg-white border-b border-blue-100 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedUserId("")}
                className="lg:hidden px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                ←
              </button>
              <div className="relative w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-extrabold text-sm shrink-0">
                {(activeUser.name || activeUser.email || "U")
                  .slice(0, 1)
                  .toUpperCase()}
                {onlineSet.has(activeUser.id) && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-extrabold text-slate-900 truncate">
                    {activeUser.name || activeUser.email || "ইউজার"}
                  </p>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 shrink-0">
                    {ROLE_LABELS[normalizeRole(activeUser.role)]}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate">
                  {onlineSet.has(activeUser.id) ? (
                    <span className="text-emerald-600 font-bold">অনলাইন</span>
                  ) : (
                    activeUser.phone || activeUser.email || ""
                  )}
                </p>
              </div>
              {isSuperAdmin && onDeleteThread && activeThread.length > 0 && (
                <button
                  type="button"
                  disabled={deletingThread}
                  onClick={async () => {
                    setDeletingThread(true);
                    await onDeleteThread(activeUser.id);
                    setDeletingThread(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer shrink-0 transition"
                >
                  {deletingThread ? "ডিলিট হচ্ছে..." : "চ্যাট ডিলিট"}
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-2.5">
              {activeThread.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 text-xs">
                  এখনো কোনো মেসেজ নেই — নিচে লিখে কথোপকথন শুরু করুন।
                </div>
              ) : (
                activeThread.map((m) =>
                  renderMessageBubble(
                    m,
                    isAdminRole(activeUser.role)
                      ? m.sender_id === currentUser.id
                      : isAdminRole(m.sender_role)
                  )
                )
              )}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-3 bg-white border-t border-blue-100 flex items-center gap-2"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`${
                  activeUser.name || "ইউজার"
                }-কে মেসেজ লিখুন...`}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-blue-500 select-text"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer transition shrink-0"
              >
                {sending ? "..." : "পাঠান"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
