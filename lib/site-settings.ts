import { supabase } from "./supabase";

export interface SiteSettingsData {
  maintenanceMode: boolean;
  maintenanceTitle: string;
  maintenanceMessage: string;
  allowUserSearch: boolean;
  allowUserCardOpen: boolean;
  showNoticeBellOnHome: boolean;
  showGalleryOnHome: boolean;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  maintenanceMode: false,
  maintenanceTitle: "সাইট মেইনটেন্যান্স চলছে",
  maintenanceMessage:
    "সিস্টেম উন্নয়নের কাজ চলছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
  allowUserSearch: true,
  allowUserCardOpen: true,
  showNoticeBellOnHome: true,
  showGalleryOnHome: true,
};

export const SITE_SETTINGS_KEY = "site_settings_v1";

export function parseSiteSettings(raw?: string | null): SiteSettingsData {
  if (!raw) return DEFAULT_SITE_SETTINGS;
  try {
    const parsed = JSON.parse(raw);
    return {
      maintenanceMode: Boolean(parsed?.maintenanceMode),
      maintenanceTitle:
        parsed?.maintenanceTitle || DEFAULT_SITE_SETTINGS.maintenanceTitle,
      maintenanceMessage:
        parsed?.maintenanceMessage || DEFAULT_SITE_SETTINGS.maintenanceMessage,
      allowUserSearch: parsed?.allowUserSearch ?? true,
      allowUserCardOpen: parsed?.allowUserCardOpen ?? true,
      showNoticeBellOnHome: parsed?.showNoticeBellOnHome ?? true,
      showGalleryOnHome: parsed?.showGalleryOnHome ?? true,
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
    .single();
  return parseSiteSettings(data?.value);
}

export async function saveSiteSettings(
  settings: SiteSettingsData
): Promise<void> {
  const { error } = await supabase
    .from("site_content")
    .upsert(
      { key: SITE_SETTINGS_KEY, value: JSON.stringify(settings) },
      { onConflict: "key" }
    );
  if (error) throw new Error(error.message);
}
