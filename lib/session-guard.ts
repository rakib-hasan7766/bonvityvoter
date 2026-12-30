import { supabase } from "@/lib/supabase";

const LOCAL_SESSION_TOKEN_KEY = "bonvity_active_session_token";

export function generateSessionToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function getLocalSessionToken(): string | null {
  try {
    return window.localStorage.getItem(LOCAL_SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setLocalSessionToken(token: string) {
  try {
    window.localStorage.setItem(LOCAL_SESSION_TOKEN_KEY, token);
  } catch {}
}

export function clearLocalSessionToken() {
  try {
    window.localStorage.removeItem(LOCAL_SESSION_TOKEN_KEY);
  } catch {}
}

export async function claimSingleDeviceSession(userId: string): Promise<string> {
  const token = generateSessionToken();
  setLocalSessionToken(token);

  try {
    const { error: rpcErr } = await supabase.rpc("claim_active_session", {
      p_token: token,
    });
    if (rpcErr) {
      await supabase
        .from("users")
        .update({
          active_session_token: token,
          active_session_updated_at: new Date().toISOString(),
        })
        .eq("id", userId);
    }
  } catch {}

  return token;
}

export async function checkSingleDeviceSession(
  userId: string
): Promise<{ valid: boolean; reason?: string }> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { valid: true };
  }

  try {
    const { data, error } = await supabase
      .from("users")
      .select("active_session_token")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      // Gracefully allow if migration 023 hasn't been applied yet
      return { valid: true };
    }

    const serverToken = (data as { active_session_token?: string | null } | null)
      ?.active_session_token;
    const localToken = getLocalSessionToken();

    if (!serverToken) {
      if (!localToken) {
        await claimSingleDeviceSession(userId);
      }
      return { valid: true };
    }

    if (!localToken || localToken !== serverToken) {
      return {
        valid: false,
        reason:
          "অন্য একটি ডিভাইসে এই অ্যাকাউন্টে লগইন করা হয়েছে, তাই এই ডিভাইস থেকে লগআউট করা হলো।",
      };
    }

    return { valid: true };
  } catch {
    return { valid: true };
  }
}
