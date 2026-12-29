import { supabase } from "./supabase";

export interface ElectionNewsItem {
  id: string;
  title: string;
  body: string;
  published: boolean;
  created_at: string;
}

export interface VotingCenterItem {
  id: string;
  name: string;
  address: string;
  mapUrl: string;
}

export interface LocalContactItem {
  id: string;
  title: string;
  category: string;
  phone: string;
  note?: string;
}

export interface ServiceGuideItem {
  id: string;
  title: string;
  office: string;
  documents: string;
  steps: string;
}

export interface PublicInfoData {
  news: ElectionNewsItem[];
  centers: VotingCenterItem[];
  localContacts: LocalContactItem[];
  serviceGuides: ServiceGuideItem[];
}

export const NATIONAL_EMERGENCY_NUMBERS = [
  {
    number: "999",
    display: "৯৯৯",
    title: "জাতীয় জরুরি সেবা",
    desc: "পুলিশ, ফায়ার সার্ভিস ও অ্যাম্বুলেন্স (২৪ ঘণ্টা)",
  },
  {
    number: "333",
    display: "৩৩৩",
    title: "সরকারি তথ্য ও সেবা",
    desc: "সরকারি সেবা, অভিযোগ ও জরুরি তথ্য",
  },
  {
    number: "109",
    display: "১০৯",
    title: "নারী ও শিশু নির্যাতন প্রতিরোধ",
    desc: "তাৎক্ষণিক আইনি ও পুলিশি সহায়তা",
  },
  {
    number: "1098",
    display: "১০৯৮",
    title: "শিশু সহায়তা হেল্পলাইন",
    desc: "শিশু সুরক্ষা ও জরুরি সহায়তা",
  },
  {
    number: "16263",
    display: "১৬২৬৩",
    title: "স্বাস্থ্য বাতায়ন",
    desc: "২৪ ঘণ্টা ডাক্তারের পরামর্শ ও স্বাস্থ্যসেবা",
  },
  {
    number: "16430",
    display: "১৬৪৩০",
    title: "সরকারি আইনগত সহায়তা",
    desc: "বিনামূল্যে আইনি পরামর্শ (লিগ্যাল এইড)",
  },
];

export const DEFAULT_SERVICE_GUIDES: ServiceGuideItem[] = [
  {
    id: "birth-reg",
    title: "জন্মনিবন্ধন (নতুন / সংশোধন)",
    office: "৫ নং খরনা ইউনিয়ন পরিষদ কার্যালয়, শাজাহানপুর, বগুড়া",
    documents:
      "হাসপাতাল/টিকা কার্ড, পিতা-মাতার NID কপি, হোল্ডিং ট্যাক্স রসিদ ও পাসপোর্ট সাইজ ছবি।",
    steps:
      "১. bdris.gov.bd-এ অনলাইন আবেদন করুন।\n২. আবেদনের প্রিন্ট কপি ও কাগজপত্র ইউনিয়ন পরিষদে জমা দিন।\n৩. নির্ধারিত ফি জমা দিয়ে সনদ সংগ্রহ করুন।",
  },
  {
    id: "nid-fix",
    title: "জাতীয় পরিচয়পত্র (NID) সংশোধন",
    office: "উপজেলা নির্বাচন অফিস, শাজাহানপুর, বগুড়া",
    documents:
      "মূল NID কপি, এসএসসি/জন্মনিবন্ধন সনদ, কাবিননামা বা প্রযোজ্য প্রমাণপত্র।",
    steps:
      "১. services.nidw.gov.bd-এ অ্যাকাউন্ট করে সংশোধনের আবেদন করুন।\n২. নির্ধারিত ফি (বিকাশ/রকেট) পরিশোধ করে প্রমাণপত্র আপলোড করুন।\n৩. অনুমোদনের পর অনলাইন কপি ডাউনলোড করুন।",
  },
  {
    id: "allowance",
    title: "বয়স্ক / বিধবা / প্রতিবন্ধী ভাতা",
    office: "উপজেলা সমাজসেবা কার্যালয় ও ইউনিয়ন পরিষদ",
    documents:
      "NID কপি, সচল মোবাইল নম্বর (নগদ/বিকাশ), ইউনিয়ন পরিষদের প্রত্যয়নপত্র, প্রযোজ্য ক্ষেত্রে মৃত্যু সনদ বা সুবর্ণ নাগরিক কার্ড।",
    steps:
      "১. সমাজসেবা অধিদপ্তরের অনলাইন আবেদন পোর্টাল খোলা হলে আবেদন করুন।\n২. ওয়ার্ড মেম্বার/ইউনিয়ন পরিষদে কাগজপত্র যাচাই করান।\n৩. চূড়ান্ত তালিকায় নাম এলে মোবাইল ব্যাংকিংয়ে ভাতা পাবেন।",
  },
];

export const DEFAULT_PUBLIC_INFO: PublicInfoData = {
  news: [],
  centers: [],
  localContacts: [],
  serviceGuides: DEFAULT_SERVICE_GUIDES,
};

export const PUBLIC_INFO_KEY = "public_info_v1";

export function parsePublicInfo(raw?: string | null): PublicInfoData {
  if (!raw) return DEFAULT_PUBLIC_INFO;
  try {
    const parsed = JSON.parse(raw);
    return {
      news: Array.isArray(parsed?.news) ? parsed.news : [],
      centers: Array.isArray(parsed?.centers) ? parsed.centers : [],
      localContacts: Array.isArray(parsed?.localContacts)
        ? parsed.localContacts
        : [],
      serviceGuides:
        Array.isArray(parsed?.serviceGuides) && parsed.serviceGuides.length > 0
          ? parsed.serviceGuides
          : DEFAULT_SERVICE_GUIDES,
    };
  } catch {
    return DEFAULT_PUBLIC_INFO;
  }
}

export async function fetchPublicInfo(): Promise<PublicInfoData> {
  const { data } = await supabase
    .from("site_content")
    .select("value")
    .eq("key", PUBLIC_INFO_KEY)
    .single();
  return parsePublicInfo(data?.value);
}

export async function savePublicInfo(info: PublicInfoData): Promise<void> {
  const { error } = await supabase
    .from("site_content")
    .upsert(
      { key: PUBLIC_INFO_KEY, value: JSON.stringify(info) },
      { onConflict: "key" }
    );
  if (error) throw new Error(error.message);
}
