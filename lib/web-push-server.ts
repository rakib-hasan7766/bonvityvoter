import { createClient } from "@supabase/supabase-js";
import type webpushType from "web-push";

let vapidConfigured = false;

export async function getWebPush(): Promise<typeof webpushType | null> {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = (process.env.VAPID_SUBJECT || "mailto:info@kharnaunion.com").trim();

  if (!publicKey || !privateKey) {
    return null;
  }

  const wpMod: any = await import("web-push");
  const wp: typeof webpushType = wpMod?.default?.setVapidDetails
    ? wpMod.default
    : wpMod;

  if (!wp || typeof wp.setVapidDetails !== "function") {
    return null;
  }

  if (!vapidConfigured) {
    wp.setVapidDetails(subject, publicKey, privateKey);
    vapidConfigured = true;
  }
  return wp;
}

export function getSupabaseAdmin(keyOverride?: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey =
    keyOverride?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !serviceRoleKey) return null;
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getSupabaseAdminFallback() {
  const primary = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const secondary = process.env.SUPABASE_SECRET_KEY?.trim();
  if (secondary && secondary !== primary) {
    return getSupabaseAdmin(secondary);
  }
  return null;
}

export async function verifyCallerUserId(token: string): Promise<string | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_KEY?.trim();
  if (url && anonKey) {
    const anon = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data } = await anon.auth.getUser(token);
    if (data?.user?.id) return data.user.id;
  }
  const admin = getSupabaseAdmin();
  if (admin) {
    const { data } = await admin.auth.getUser(token);
    if (data?.user?.id) return data.user.id;
  }
  return null;
}
