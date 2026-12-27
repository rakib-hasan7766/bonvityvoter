import { supabase } from "@/lib/supabase";

export interface SiteSettingsData {
  maintenanceMode: boolean;
  maintenanceTitle: string;
  maintenanceMessage: string;
  allowUserSearch: boolean;
  allowUserCardOpen: boolean;
  showNoticeBellOnHome: boolean;
  updatedAt: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  maintenanceMode: false,
  maintenanceTitle: "সাইট আপডেট ও রক্ষণাবেক্ষণ চলছে",
  maintenanceMessage:
    "বনভেটি ও খরনা ইউনিয়ন ভোটার পোর্টালের সার্ভার ও ডাটাবেজ আপডেট করা হচ্ছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
  allowUserSearch: true,
  allowUserCardOpen: true,
  showNoticeBellOnHome: true,
  updatedAt: "",
};

export const SITE_SETTINGS_KEY = "site_settings_v1";

export function parseSiteSettings(raw?: string | null): SiteSettingsData {
  if (!raw) return DEFAULT_SITE_SETTINGS;
  try {
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...parsed,
      maintenanceMode: Boolean(parsed?.maintenanceMode),
      allowUserSearch: parsed?.allowUserSearch !== false,
      allowUserCardOpen: parsed?.allowUserCardOpen !== false,
      showNoticeBellOnHome: parsed?.showNoticeBellOnHome !== false,
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchSiteSettings(): Promise<SiteSettingsData> {
  const { data } = await supabase
    .from("site_content")
    .select("value")
    .eq("key", SITE_SETTINGS_KEY)
    .maybeSingle();
  return parseSiteSettings(data?.value);
}

export async function saveSiteSettings(settings: SiteSettingsData): Promise<void> {
  const payload: SiteSettingsData = {
    ...settings,
    updatedAt: new Date().toISOString(),
  };
  const { error } = await supabase
    .from("site_content")
    .upsert(
      { key: SITE_SETTINGS_KEY, value: JSON.stringify(payload) },
      { onConflict: "key" }
    );
  if (error) throw error;
}
