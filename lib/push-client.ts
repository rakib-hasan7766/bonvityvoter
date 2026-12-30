"use client";

import { supabase } from "@/lib/supabase";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function getPushPermission(): NotificationPermission | "unsupported" {
  if (!isPushSupported()) return "unsupported";
  return Notification.permission;
}

async function saveSubscriptionToDb(sub: PushSubscription): Promise<string | null> {
  const json = sub.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!sub.endpoint || !p256dh || !auth) {
    return "সাবস্ক্রিপশন কী পাওয়া যায়নি।";
  }

  const { error } = await supabase.rpc("upsert_push_subscription", {
    p_endpoint: sub.endpoint,
    p_p256dh: p256dh,
    p_auth: auth,
    p_user_agent: navigator.userAgent.slice(0, 200),
  });

  if (error) {
    return error.message;
  }
  return null;
}

export async function subscribeToWebPush(): Promise<{
  ok: boolean;
  permission: NotificationPermission | "unsupported";
  error?: string;
}> {
  if (!isPushSupported()) {
    return {
      ok: false,
      permission: "unsupported",
      error: "এই ব্রাউজারটি পুশ নোটিফিকেশন সাপোর্ট করে না।",
    };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      return {
        ok: false,
        permission,
        error:
          permission === "denied"
            ? "নোটিফিকেশন ব্লক করা আছে — ব্রাউজার সেটিংস থেকে Allow করুন।"
            : "নোটিফিকেশন অনুমতি দেওয়া হয়নি।",
      };
    }

    if (!VAPID_PUBLIC_KEY) {
      return {
        ok: false,
        permission,
        error:
          "VAPID Public Key বিল্ডে যুক্ত হয়নি (Vercel-এ NEXT_PUBLIC_VAPID_PUBLIC_KEY যোগ করে Redeploy করুন)।",
      };
    }

    await navigator.serviceWorker.register("/sw.js");
    const reg = await navigator.serviceWorker.ready;

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      });
    }

    const dbErr = await saveSubscriptionToDb(sub);
    if (dbErr) {
      return { ok: false, permission, error: `DB Error: ${dbErr}` };
    }
    return { ok: true, permission: "granted" };
  } catch (err: any) {
    return {
      ok: false,
      permission: getPushPermission(),
      error: err?.message || "নোটিফিকেশন চালু করা যায়নি।",
    };
  }
}

export async function syncExistingPushSubscription(): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (!isPushSupported() || Notification.permission !== "granted") {
    return { ok: false };
  }
  if (!VAPID_PUBLIC_KEY) {
    return {
      ok: false,
      error:
        "VAPID Public Key সেট করা নেই (Vercel-এ NEXT_PUBLIC_VAPID_PUBLIC_KEY যোগ করে Redeploy করুন)।",
    };
  }
  try {
    await navigator.serviceWorker.register("/sw.js");
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      });
    }
    const dbErr = await saveSubscriptionToDb(sub);
    if (dbErr) return { ok: false, error: dbErr };
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message };
  }
}

export interface TriggerPushResult {
  ok: boolean;
  sent?: number;
  total?: number;
  skipped?: boolean;
  reason?: string;
  error?: string;
  errors?: string[];
}

export async function triggerWebPush(payload: {
  eventType:
    | "notice"
    | "opinion"
    | "request"
    | "volunteer_application"
    | "volunteer_task"
    | "inbox_message"
    | "inbox_reply"
    | "test";
  targetUserId?: string;
  title: string;
  body: string;
  url?: string;
  tag?: string;
}): Promise<TriggerPushResult> {
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    const res = await fetch("/api/push/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as TriggerPushResult;
    return json;
  } catch (err: any) {
    return { ok: false, error: err?.message || "Network error" };
  }
}
