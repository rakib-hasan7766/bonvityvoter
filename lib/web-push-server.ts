import { createClient } from "@supabase/supabase-js";
import type webpushType from "web-push";

let vapidConfigured = false;

export async function getWebPush(): Promise<typeof webpushType | null> {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:info@kharnaunion.com";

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

export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) return null;
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
