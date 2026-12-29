export type FreeAiProviderId =
  | "gemini"
  | "groq"
  | "openrouter"
  | "mistral"
  | "cerebras"
  | "custom";

export interface FreeAiModelOption {
  id: string;
  label: string;
}

export interface FreeAiProviderMeta {
  id: FreeAiProviderId;
  name: string;
  badge: string;
  description: string;
  getKeyUrl: string;
  getKeyLabel: string;
  keyPlaceholder: string;
  defaultBaseUrl: string;
  defaultModel: string;
  models: FreeAiModelOption[];
}

export const FREE_AI_PROVIDERS: FreeAiProviderMeta[] = [
  {
    id: "gemini",
    name: "Google Gemini (AI Studio)",
    badge: "ফ্রি টিয়ার • বাংলায় সেরা",
    description:
      "Google AI Studio থেকে ফ্রি API Key নিয়ে সরাসরি Gemini 2.5 Flash ব্যবহার করা যায় (ক্রেডিট কার্ড লাগে না)।",
    getKeyUrl: "https://aistudio.google.com/apikey",
    getKeyLabel: "Google AI Studio থেকে ফ্রি Key নিন",
    keyPlaceholder: "AIzaSy...",
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
    defaultModel: "gemini-2.5-flash",
    models: [
      {
        id: "gemini-2.5-flash",
        label: "Gemini 2.5 Flash (সেরা বাংলা ও দ্রুত)",
      },
      {
        id: "gemini-2.5-flash-lite",
        label: "Gemini 2.5 Flash Lite (বেশি ফ্রি কোটা)",
      },
      {
        id: "gemini-2.0-flash",
        label: "Gemini 2.0 Flash (স্টেবল ফ্রি)",
      },
    ],
  },
  {
    id: "groq",
    name: "Groq Cloud",
    badge: "ফ্রি • আলট্রা ফাস্ট",
    description:
      "Groq ডেভেলপার কনসোল থেকে ফ্রি API Key নিয়ে সেকেন্ডের ভগ্নাংশে Llama 3.3 70B বা Qwen মডেল চালানো যায়।",
    getKeyUrl: "https://console.groq.com/keys",
    getKeyLabel: "Groq Console থেকে ফ্রি Key নিন",
    keyPlaceholder: "gsk_...",
    defaultBaseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    models: [
      {
        id: "llama-3.3-70b-versatile",
        label: "Llama 3.3 70B Versatile (সবচেয়ে স্মার্ট)",
      },
      {
        id: "llama-3.1-8b-instant",
        label: "Llama 3.1 8B Instant (বেশি ফ্রি লিমিট ও সুপার ফাস্ট)",
      },
      {
        id: "qwen/qwen3-32b",
        label: "Qwen 3 32B (বহুভাষিক ও বাংলা সাপোর্ট)",
      },
      {
        id: "gemma2-9b-it",
        label: "Google Gemma 2 9B",
      },
    ],
  },
  {
    id: "openrouter",
    name: "OpenRouter (Free Models)",
    badge: "ফ্রি মডেল কালেকশন",
    description:
      "একটি ফ্রি OpenRouter Key দিয়ে DeepSeek, Llama, Qwen ও Gemini-র `:free` মডেলগুলো বিনামূল্যে ব্যবহার করা যায়।",
    getKeyUrl: "https://openrouter.ai/keys",
    getKeyLabel: "OpenRouter থেকে ফ্রি Key নিন",
    keyPlaceholder: "sk-or-v1-...",
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "openrouter/free",
    models: [
      {
        id: "openrouter/free",
        label: "OpenRouter Auto Free (অটো সেরা ফ্রি মডেল)",
      },
      {
        id: "deepseek/deepseek-chat-v3-0324:free",
        label: "DeepSeek V3 Chat (ফ্রি)",
      },
      {
        id: "meta-llama/llama-3.3-70b-instruct:free",
        label: "Meta Llama 3.3 70B Instruct (ফ্রি)",
      },
      {
        id: "qwen/qwen-2.5-72b-instruct:free",
        label: "Qwen 2.5 72B Instruct (ফ্রি)",
      },
      {
        id: "google/gemini-2.0-flash-exp:free",
        label: "Gemini 2.0 Flash Exp (ফ্রি)",
      },
    ],
  },
  {
    id: "mistral",
    name: "Mistral AI",
    badge: "ফ্রি এক্সপেরিমেন্ট প্ল্যান",
    description:
      "Mistral La Plateforme-এর ফ্রি প্ল্যানে Mistral Small ও Nemo মডেল বিনামূল্যে ব্যবহার করা যায়।",
    getKeyUrl: "https://console.mistral.ai/api-keys",
    getKeyLabel: "Mistral Console থেকে ফ্রি Key নিন",
    keyPlaceholder: "mistral api key...",
    defaultBaseUrl: "https://api.mistral.ai/v1",
    defaultModel: "mistral-small-latest",
    models: [
      {
        id: "mistral-small-latest",
        label: "Mistral Small Latest (ফ্রি ও ব্যালেন্সড)",
      },
      {
        id: "open-mistral-nemo",
        label: "Open Mistral Nemo (বহুভাষিক)",
      },
    ],
  },
  {
    id: "cerebras",
    name: "Cerebras Cloud",
    badge: "ফ্রি টিয়ার • হাই-স্পিড",
    description:
      "Cerebras Cloud থেকে ফ্রি API Key নিয়ে দ্রুতগতির Llama 3.3 70B ও 3.1 8B চালানো যায়।",
    getKeyUrl: "https://cloud.cerebras.ai",
    getKeyLabel: "Cerebras Cloud থেকে ফ্রি Key নিন",
    keyPlaceholder: "csk-...",
    defaultBaseUrl: "https://api.cerebras.ai/v1",
    defaultModel: "llama-3.3-70b",
    models: [
      {
        id: "llama-3.3-70b",
        label: "Llama 3.3 70B (ফ্রি)",
      },
      {
        id: "llama3.1-8b",
        label: "Llama 3.1 8B (ফ্রি ও দ্রুত)",
      },
    ],
  },
  {
    id: "custom",
    name: "Custom Free API (OpenAI-Compatible)",
    badge: "যেকোনো কাস্টম API",
    description:
      "GitHub Models, HuggingFace Router, Cloudflare বা যেকোনো OpenAI-compatible ফ্রি API Base URL ও Model বসিয়ে যুক্ত করুন।",
    getKeyUrl: "https://github.com/marketplace/models",
    getKeyLabel: "GitHub Models / কাস্টম API",
    keyPlaceholder: "Bearer API Key...",
    defaultBaseUrl: "https://models.inference.ai.azure.com",
    defaultModel: "gpt-4o-mini",
    models: [
      {
        id: "gpt-4o-mini",
        label: "gpt-4o-mini (GitHub Models Free)",
      },
    ],
  },
];

export const AI_CONFIG_SITE_CONTENT_KEY = "ai_assistant_config_v1";

export interface PublicAiMeta {
  enabled: boolean;
  assistantName: string;
  welcomeMessage: string;
}

export interface AiTrainingPair {
  id: string;
  question: string;
  answer: string;
  enabled: boolean;
}

export interface SuperAdminProviderSlotView {
  model: string;
  customBaseUrl: string;
  hasKey: boolean;
  keyMask: string;
  updatedAt: string;
}

export interface SuperAdminAiSettingsView {
  enabled: boolean;
  assistantName: string;
  welcomeMessage: string;
  activeProvider: FreeAiProviderId;
  autoFallback: boolean;
  useBuiltInTraining: boolean;
  customTrainingNotes: string;
  trainingPairs: AiTrainingPair[];
  providers: Record<FreeAiProviderId, SuperAdminProviderSlotView>;
}

export const AI_TRAINING_TEMPLATES: {
  title: string;
  question: string;
  answer: string;
}[] = [
  {
    title: "প্রার্থীর প্রতীক ও পরিচিতি",
    question: "মোঃ আব্দুর রউফ (বিমান)-এর নির্বাচনী প্রতীক ও পরিচয় কী?",
    answer:
      "৩ নং ওয়ার্ড বনভেটি, ৫ নং খরনা ইউনিয়ন (শাজাহানপুর, বগুড়া)-এর মেম্বার প্রার্থী মোঃ আব্দুর রউফ (বিমান)। তিনি দীর্ঘদিন ধরে এলাকার মানুষের চিকিৎসা, শিক্ষা ও সামাজিক উন্নয়নে কাজ করে যাচ্ছেন।",
  },
  {
    title: "ভোটকেন্দ্রের নাম ও ঠিকানা",
    question: "৩ নং ওয়ার্ড বনভেটির ভোটকেন্দ্র কোথায়?",
    answer:
      "আপনার নির্দিষ্ট ভোটকেন্দ্র ও ক্রমিক নম্বর জানতে হোম পেজের 'ভোটার সার্চ' সেকশন থেকে নিজের নাম ও জন্মসাল দিয়ে খুঁজুন অথবা /info পেজে কেন্দ্রের তালিকা দেখুন।",
  },
  {
    title: "ক্যাম্পেইন অফিস ও হেল্পলাইন",
    question: "প্রার্থীর ক্যাম্পেইন অফিস বা স্বেচ্ছাসেবক টিমের সাথে কীভাবে যোগাযোগ করব?",
    answer:
      "সরাসরি মতামত বা সাহায্যের জন্য হোম পেজের 'মতামত দিন' ফর্মে আপনার নাম, মোবাইল নম্বর ও বার্তা পাঠান। আমাদের টিম দ্রুত আপনার সাথে যোগাযোগ করবে।",
  },
  {
    title: "ভোটের দিনের সময়সূচি",
    question: "ভোট গ্রহণ কখন শুরু ও শেষ হবে?",
    answer:
      "ভোটের দিন সকাল ৮টা থেকে বিকেল ৪টা পর্যন্ত বিরতিহীনভাবে ভোট গ্রহণ চলবে। অনুগ্রহ করে আপনার ভোটার স্লিপ ও জাতীয় পরিচয়পত্র (NID) সঙ্গে নিয়ে কেন্দ্রে আসবেন।",
  },
];

export const DEFAULT_PUBLIC_AI_META: PublicAiMeta = {
  enabled: true,
  assistantName: "বনভেটি AI সহায়ক",
  welcomeMessage:
    "আসসালামু আলাইকুম! আমি **বনভেটি AI সহায়ক**। **মোঃ আব্দুর রউফ (বিমান)**-এর ৩ নং ওয়ার্ড বনভেটি পোর্টালের যেকোনো ফিচার, ভোটার সার্চ, স্লিপ প্রিন্ট বা ড্যাশবোর্ডের নিয়ম জানতে আমাকে প্রশ্ন করুন।",
};

export function getProviderMeta(id: FreeAiProviderId): FreeAiProviderMeta {
  return (
    FREE_AI_PROVIDERS.find((p) => p.id === id) || FREE_AI_PROVIDERS[0]
  );
}
