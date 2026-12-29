export type SlipTemplateId =
  | "photo_thermal_classic"
  | "photo_modern_split"
  | "photo_double_frame"
  | "photo_top_ribbon"
  | "photo_compact_receipt"
  | "symbol_center_royal"
  | "symbol_dual_corner"
  | "symbol_receipt_clean"
  | "symbol_official_box"
  | "symbol_ultra_fast";

export interface SlipTemplateMeta {
  id: SlipTemplateId;
  name: string;
  subtitle: string;
  hasCandidatePhoto: boolean;
  badge: string;
}

export const SLIP_TEMPLATES: SlipTemplateMeta[] = [
  // 5 Templates with Candidate Photo + Symbol
  {
    id: "photo_thermal_classic",
    name: "১. ক্ল্যাসিক থার্মাল ব্যানার",
    subtitle: "বামে স্লোগান, মাঝে ছবি, ডানে প্রতীক ও নিচে ডার্ক ব্যানার",
    hasCandidatePhoto: true,
    badge: "ছবি + প্রতীক",
  },
  {
    id: "photo_modern_split",
    name: "২. মডার্ন কার্ড স্প্লিট",
    subtitle: "বামে ফ্রেম করা ছবি, ডানে নাম-পদবি ও প্রতীক",
    hasCandidatePhoto: true,
    badge: "ছবি + প্রতীক",
  },
  {
    id: "photo_double_frame",
    name: "৩. ডাবল বর্ডার পোস্টার",
    subtitle: "গোল ছবি ও প্রতীক পাশাপাশি + ডাবল বর্ডার",
    hasCandidatePhoto: true,
    badge: "ছবি + প্রতীক",
  },
  {
    id: "photo_top_ribbon",
    name: "৪. টপ রিবন ক্যাম্পেইন",
    subtitle: "উপরে ডার্ক রিবন + মাঝে ছবি, প্রতীক ও সিরিয়াল পিল",
    hasCandidatePhoto: true,
    badge: "ছবি + প্রতীক",
  },
  {
    id: "photo_compact_receipt",
    name: "৫. কম্প্যাক্ট থার্মাল রিসিট",
    subtitle: "কম কাগজে ছোট ছবি + প্রতীক ও দ্রুত প্রিন্ট",
    hasCandidatePhoto: true,
    badge: "ছবি + প্রতীক",
  },

  // 5 Templates WITHOUT Candidate Photo (Symbol Only)
  {
    id: "symbol_center_royal",
    name: "৬. সেন্টার প্রতীক রয়্যাল",
    subtitle: "ছবি ছাড়া বড় গোল প্রতীক, ডার্ক ব্যানার ও স্লোগান",
    hasCandidatePhoto: false,
    badge: "শুধু প্রতীক",
  },
  {
    id: "symbol_dual_corner",
    name: "৭. দুই পাশে প্রতীক ব্যানার",
    subtitle: "দুই কোণায় প্রতীক ও মাঝে বোল্ড প্রার্থীর নাম",
    hasCandidatePhoto: false,
    badge: "শুধু প্রতীক",
  },
  {
    id: "symbol_receipt_clean",
    name: "৮. আইকনিক থার্মাল স্লিপ",
    subtitle: "বামে প্রতীক, ডানে নাম ও ডার্ক ভোটার তথ্য পিল",
    hasCandidatePhoto: false,
    badge: "শুধু প্রতীক",
  },
  {
    id: "symbol_official_box",
    name: "৯. অফিশিয়াল বক্স লেআউট",
    subtitle: "বক্স ফ্রেমে নির্বাচন হেডার, প্রতীক ও বড় ক্রমিক",
    hasCandidatePhoto: false,
    badge: "শুধু প্রতীক",
  },
  {
    id: "symbol_ultra_fast",
    name: "১০. আল্ট্রা-কম্প্যাক্ট দ্রুত প্রিন্ট",
    subtitle: "ন্যূনতম কাগজে মিনি প্রতীক, ক্রমিক ও মূল তথ্য",
    hasCandidatePhoto: false,
    badge: "শুধু প্রতীক",
  },
];

export interface ElectionSymbolMeta {
  id: string;
  name: string;
  svgInner: string;
}

export const BUILTIN_ELECTION_SYMBOLS: ElectionSymbolMeta[] = [
  {
    id: "biman",
    name: "বিমান",
    svgInner: `<path d="M12 2.5c.9 0 1.6.7 1.6 1.6v4.6l6.8 4.2c.4.2.6.6.6 1v1.2c0 .4-.4.7-.8.6l-6.6-2v4.3l2.2 1.7c.2.2.3.4.3.7v.9c0 .4-.4.7-.8.5L12 20.6l-3.3 1.2c-.4.2-.8-.1-.8-.5v-.9c0-.3.1-.5.3-.7l2.2-1.7v-4.3l-6.6 2c-.4.1-.8-.2-.8-.6v-1.2c0-.4.2-.8.6-1l6.8-4.2V4.1c0-.9.7-1.6 1.6-1.6z" fill="currentColor"/>`,
  },
  {
    id: "pineapple",
    name: "আনারস",
    svgInner: `<path d="M12 2l1.6 2.5 2.4-1.3-.9 2.7 2.2.6-2.3 1.4H9L6.7 6.5l2.2-.6L8 3.2l2.4 1.3L12 2z" fill="currentColor"/><ellipse cx="12" cy="14.5" rx="5.2" ry="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.2 11.2l7.6 6.6M15.8 11.2l-7.6 6.6M7.3 14.5h9.4M12 8.2v12.6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>`,
  },
  {
    id: "football",
    name: "ফুটবল",
    svgInner: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.9"/><polygon points="12,7.5 15.6,10.2 14.2,14.5 9.8,14.5 8.4,10.2" fill="currentColor"/><path d="M12 3v4.5M15.6 10.2l4.8-1.3M14.2 14.5l2.9 4.2M9.8 14.5l-2.9 4.2M8.4 10.2L3.6 8.9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>`,
  },
  {
    id: "lock",
    name: "তালা",
    svgInner: `<rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="15" r="1.4" fill="currentColor"/><path d="M12 16v2.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  {
    id: "tubewell",
    name: "টিউবওয়েল",
    svgInner: `<path d="M10 4h4v12h-4z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 20h10M12 16v4M14 9h4l2 2.5M10 7H5l-1.5 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="14.5" r="1" fill="currentColor"/><circle cx="18" cy="17.5" r="1" fill="currentColor"/>`,
  },
  {
    id: "book",
    name: "বই",
    svgInner: `<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v16H4.5A2.5 2.5 0 0 0 2 21V5.5zM22 5.5A2.5 2.5 0 0 0 19.5 3H13v16h6.5a2.5 2.5 0 0 1 2.5 2V5.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M5.5 7.5h3.5M5.5 11h3.5M15 7.5h3.5M15 11h3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  },
  {
    id: "glasses",
    name: "চশমা",
    svgInner: `<circle cx="6.5" cy="13.5" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="13.5" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.5 13.5c.8-.9 2.2-.9 3 0M2.5 13l1.5-5.5M21.5 13L20 7.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  {
    id: "kite",
    name: "ঘুড়ি",
    svgInner: `<polygon points="12,2.5 20,10.5 12,18.5 4,10.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M12 2.5v16M4 10.5h16M12 18.5c0 1.8-2 2.2-2 3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  },
  {
    id: "umbrella",
    name: "ছাতা",
    svgInner: `<path d="M3 13a9 9 0 0 1 18 0H3z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M12 4v-1.5M12 13v6a2 2 0 0 1-4 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
  },
  {
    id: "fan",
    name: "হাতপাখা",
    svgInner: `<rect x="5" y="4" width="13" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M11.5 14v7M8 7.5h7M8 10.5h7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  },
  {
    id: "cup",
    name: "কাপ-পিরিচ",
    svgInner: `<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 10.5h2a2 2 0 0 1 0 4h-2M3 20.5h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8 5.5c0-1 .8-1.5.8-2.5M12 5.5c0-1 .8-1.5.8-2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  },
  {
    id: "bicycle",
    name: "বাইসাইকেল",
    svgInner: `<circle cx="5.5" cy="16.5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="18.5" cy="16.5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 16.5L10 9.5h5l3.5 7M10 9.5l2 7h6.5M8.5 7h3M15 7h2.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  {
    id: "camel",
    name: "উট",
    svgInner: `<path d="M4 13c1-3 3-4.5 4.5-4.5S11 10 12 10s1.5-2 3-2 2.5 1.5 2.5 3.5h2l1.5-4.5h2v2.5l-1.5 1.5v3.5l-2 1.5v5h-1.8v-4.5h-3.2V21h-1.8v-4.5H8.5V21H6.7v-5L4 14.5V13z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>`,
  },
  {
    id: "ship",
    name: "জাহাজ",
    svgInner: `<path d="M3 16l2.5 4h13L21 16l-9-3-9 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M6 14.5V9.5h12v5M9 9.5V5.5h6v4M12 5.5V3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 21.5c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  },
  {
    id: "torch",
    name: "টর্চলাইট",
    svgInner: `<path d="M4 10h9l4-3v10l-4-3H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7.5 10v4M19 8.5l2-1.5M19 12h2.5M19 15.5l2 1.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  },
  {
    id: "tractor",
    name: "ট্রাক্টর",
    svgInner: `<circle cx="7" cy="16" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="7" cy="16" r="1.4" fill="currentColor"/><circle cx="18.5" cy="17.5" r="2.7" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 11.8V7h5.5l1.5 4.5h5v4.5M11.2 16h4.6M16 11.5V8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  {
    id: "ceiling_fan",
    name: "বৈদ্যুতিক পাখা",
    svgInner: `<path d="M12 4v4.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="11.5" r="2.3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9.7 11.5L3 10.2c-.8 0-.8 2.6 0 2.6l6.7-1.3zM14.3 11.5L21 10.2c.8 0 .8 2.6 0 2.6l-6.7-1.3zM12 13.8l-1.3 6.5c0 .8 2.6.8 2.6 0L12 13.8z" fill="currentColor"/>`,
  },
  {
    id: "bulb",
    name: "বৈদ্যুতিক বাল্ব",
    svgInner: `<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4.2 10.3c.8.8 1.2 1.7 1.2 2.7h6c0-1 .4-1.9 1.2-2.7A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.5 11.5l1.5-2 1.5 2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  },
  {
    id: "rooster",
    name: "মোরগ",
    svgInner: `<path d="M14 5c.5-1.5 2-2 3-1 .5-1 2-.8 2.2.5.8 0 1.3 1 .5 1.8l1.3 1.2-1.5.7c-.2 3-2 5.3-5.5 6.3-2.5.7-5 0-6.5-1.5L4 15c.5-3 2-5 4.5-6l1 1.5c1.5-1 3-2 4.5-5.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M11 15.5v4.5M14.5 15v5M9.5 20h3M13 20h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  },
  {
    id: "computer",
    name: "কম্পিউটার",
    svgInner: `<rect x="3" y="4" width="18" height="12" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 16v3.5M15 16v3.5M6.5 19.5h11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  {
    id: "banana",
    name: "কলার ছড়ি",
    svgInner: `<path d="M12 3v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 6c-3 1.5-6 5.5-5.5 10.5.3 2.5 1.5 3.8 2.5 3.5 1-.3.8-2.5 1-5 .3-2.8 1-6 2-9zM12 6c3 1.5 6 5.5 5.5 10.5-.3 2.5-1.5 3.8-2.5 3.5-1-.3-.8-2.5-1-5-.3-2.8-1-6-2-9zM12 6v14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`,
  },
  {
    id: "bell",
    name: "ঘণ্টা",
    svgInner: `<path d="M18 15c0-4-2-7-6-7s-6 3-6 7l-2 2.5h16L18 15z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 8V4.5M10 17.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  {
    id: "horse",
    name: "ঘোড়া",
    svgInner: `<path d="M15.5 4l2.5 3.5 2 1.5-1 2.2-2.5-.7-1.5 2.5v7.5h-2V15H8.5v5.5h-2v-7c0-2 1.5-3.5 3.5-4l3-4.5 2.5-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M6.5 11.5L4 14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  },
  {
    id: "shrimp",
    name: "চিংড়ি",
    svgInner: `<path d="M16 7c-3.5-2-8 0-9.5 4-1.2 3.2.5 6.8 3.5 8 1.5.6 3 .5 4-.3l-1.5-1.7M16 7l3.5-2M16 7l4.5.5M10 11h5M9.5 14h4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  {
    id: "jug",
    name: "জগ",
    svgInner: `<path d="M7 5h8l1.5 3.5V19a2 2 0 0 1-2 2H8.5a2 2 0 0 1-2-2V8.5L5 6l2-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M16.5 9.5H19a2 2 0 0 1 0 4h-2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>`,
  },
  {
    id: "table",
    name: "টেবিল",
    svgInner: `<rect x="3" y="7" width="18" height="2.8" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 9.8V19M18.5 9.8V19M5.5 13h13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  {
    id: "table_clock",
    name: "টেবিল ঘড়ি",
    svgInner: `<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8.5v3.8l2.5 1.5M5.5 5.5L8 4M18.5 5.5L16 4M7 18.5L5.5 21M17 18.5L18.5 21" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  {
    id: "telephone",
    name: "টেলিফোন",
    svgInner: `<path d="M4 9.5c0-2.5 3.5-4.5 8-4.5s8 2 8 4.5v1.5h-3.5v-1.5c0-.8-2-1.5-4.5-1.5s-4.5.7-4.5 1.5V11H4V9.5z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M6.5 12h11l1.5 6.5H5L6.5 12z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="15.2" r="1.4" fill="currentColor"/>`,
  },
  {
    id: "building",
    name: "দালান",
    svgInner: `<rect x="5" y="4" width="14" height="16" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 20h18M8.5 8h2M13.5 8h2M8.5 12h2M13.5 12h2M10.5 20v-4h3v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  },
  {
    id: "double_bus",
    name: "দোতলা বাস",
    svgInner: `<rect x="3" y="4.5" width="18" height="12.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 10.5h18M7 7.5h3M12 7.5h3M7 13.5h3M12 13.5h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="7" cy="18.5" r="2" fill="currentColor"/><circle cx="17" cy="18.5" r="2" fill="currentColor"/>`,
  },
  {
    id: "turban",
    name: "পাগড়ি",
    svgInner: `<path d="M5 15c0-4.5 3-8.5 7-8.5s7 4 7 8.5c0 1.8-1.5 3-3.5 3H8.5C6.5 18 5 16.8 5 15z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 12.5c3-1.5 9-1.5 12 0M7.5 15.5c3-1 6-1 9 0M12 6.5V4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  },
  {
    id: "babytaxi",
    name: "বেবিট্যাক্সি",
    svgInner: `<path d="M5 15V9.5c0-2 1.5-3.5 3.5-3.5h6l3.5 5v4H5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 6v9M13.5 11h4" stroke="currentColor" stroke-width="1.6"/><circle cx="6.5" cy="17.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="17.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/>`,
  },
  {
    id: "peacock",
    name: "ময়ূর",
    svgInner: `<path d="M4 13a8 8 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-dasharray="2 2"/><path d="M12 20v-7c0-2.5 1.5-4.5 3-4.5.8 0 1.5.6 1.5 1.5 0 .6-.4 1-.9 1.2l1.4.8-1.5.6c-.2 2.8-1.5 5-3.5 7.4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M7 20h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  },
  {
    id: "mobile",
    name: "মোবাইল ফোন",
    svgInner: `<rect x="7" y="3" width="10" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.5 6h3M11.5 18h1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  {
    id: "motorcycle",
    name: "মোটরসাইকেল",
    svgInner: `<circle cx="5.5" cy="16.5" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="18.5" cy="16.5" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 16.5L9 11h5l2-3h2.5M14 11l4.5 5.5M11 8.5h3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  {
    id: "stool",
    name: "মোড়া",
    svgInner: `<ellipse cx="12" cy="6.5" rx="6.5" ry="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6.5 8l1.5 11.5M17.5 8l-1.5 11.5M7 14h10M8.5 19.5h7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  },
  {
    id: "train",
    name: "রেল-ইঞ্জিন",
    svgInner: `<rect x="4" y="8" width="13" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M17 10h2.5l1.5 3v3h-4M7 8V5h3M13 8V6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="18" r="1.8" fill="currentColor"/><circle cx="12" cy="18" r="1.8" fill="currentColor"/><circle cx="17.5" cy="18" r="1.8" fill="currentColor"/>`,
  },
  {
    id: "sofa",
    name: "সোফা",
    svgInner: `<path d="M5 11V7.5A2.5 2.5 0 0 1 7.5 5h9A2.5 2.5 0 0 1 19 7.5V11" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 12.5A1.5 1.5 0 0 1 4.5 11h1A1.5 1.5 0 0 1 7 12.5V14h10v-1.5A1.5 1.5 0 0 1 18.5 11h1a1.5 1.5 0 0 1 1.5 1.5V17H3v-4.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M5 17v2.5M19 17v2.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  {
    id: "duck",
    name: "হাঁস",
    svgInner: `<path d="M15 6.5a2.5 2.5 0 0 1 2.5 2.5c0 .7-.3 1.4-.8 1.8l2.8.7-2.5 1.2c-.3 3.2-2.5 5.3-6.5 5.3-3.5 0-6-2-6.5-4.8l3.5.8c1-1.5 3-2 4.5-2 .5-1.5.5-3 .5-3a2.5 2.5 0 0 1 2.5-2.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 18v2.5M13.5 18v2.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  },
  {
    id: "almirah",
    name: "আলমিরা",
    svgInner: `<rect x="5.5" y="3.5" width="13" height="17" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 3.5v17M10 10.5v2M14 10.5v2M5.5 17h13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  },
  {
    id: "pitcher",
    name: "কলস",
    svgInner: `<path d="M9 4.5h6M9.5 4.5l.8 2.5c-3 1.5-4.8 4.2-4.8 7 0 3.6 2.9 6.5 6.5 6.5s6.5-2.9 6.5-6.5c0-2.8-1.8-5.5-4.8-7l.8-2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  {
    id: "dressing_table",
    name: "ড্রেসিং টেবিল",
    svgInner: `<rect x="7.5" y="3.5" width="9" height="9.5" rx="4.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4.5" y="13" width="15" height="6.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 13v6.5M6.5 19.5V21M17.5 19.5V21" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  },
  {
    id: "palanquin",
    name: "পালকি",
    svgInner: `<path d="M2 13h20" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><rect x="6.5" y="7" width="11" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 7v8M15 7v8M6.5 7L12 4.5 17.5 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`,
  },
  {
    id: "fruit_basket",
    name: "ফলের ঝুড়ি",
    svgInner: `<path d="M4.5 11.5h15l-2 7.5h-11l-2-7.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="9" cy="9" r="2.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="15" cy="9" r="2.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="7.5" r="2.3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6.5 15h11" stroke="currentColor" stroke-width="1.4"/>`,
  },
  {
    id: "mic",
    name: "মাইক",
    svgInner: `<path d="M4 11v2l11 4V7L4 11z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M15 7c2.5 1.5 2.5 8.5 0 10M8.5 14.8l1.5 5.2h2.2l-1.4-4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  {
    id: "sewing_machine",
    name: "সেলাই মেশিন",
    svgInner: `<path d="M3.5 18.5h17v-2h-17v2zM18 16.5V8.5a2 2 0 0 0-2-2H8.5v4.5h5v5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 11v3M18 9.5h2.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
  },
  {
    id: "sunflower",
    name: "সূর্যমুখী ফুল",
    svgInner: `<circle cx="12" cy="12" r="3.5" fill="currentColor"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
  },
  {
    id: "deer",
    name: "হরিণ",
    svgInner: `<path d="M14.5 9.5l3-1.5 2 1-.5 2-2.5.5-1.5 2v6.5h-1.8v-5H8.5v5H6.7v-6c0-1.8 1.2-3 3-3.5l3.5-1.5 1.3.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M15.5 7.5L14 4M15.5 7.5l2-3M14 4l-1.5-.5M17.5 4.5l1.5-.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  },
  {
    id: "helicopter",
    name: "হেলিকপ্টার",
    svgInner: `<path d="M3 6.5h15M10.5 6.5V9.5M6.5 10.5h7a3 3 0 0 1 3 3v1.5H6.5v-4.5zM16.5 13h4.5l1-2M8 15v2.5M14 15v2.5M5.5 17.5h11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
];

export function getElectionSymbolMeta(symbolId?: string): ElectionSymbolMeta {
  return (
    BUILTIN_ELECTION_SYMBOLS.find((s) => s.id === symbolId) ||
    BUILTIN_ELECTION_SYMBOLS[0]
  );
}

export function getElectionSymbolSvg(
  symbolId?: string,
  color = "#0f172a",
  sizePx = 44
): string {
  const meta = getElectionSymbolMeta(symbolId);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${sizePx}" height="${sizePx}" style="color:${color};display:block;">${meta.svgInner}</svg>`;
}

export function getSlipFieldIconSvg(
  fieldKey: string,
  color = "#0f172a",
  sizePx = 14
): string {
  let inner = `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/>`;
  switch (fieldKey) {
    case "name":
      inner = `<circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" fill="currentColor"/>`;
      break;
    case "serial_no":
      inner = `<rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7.5 9.5h9M7.5 14h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`;
      break;
    case "father_husband_name":
    case "mother_name":
      inner = `<circle cx="9" cy="8" r="3" fill="currentColor"/><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5" fill="currentColor"/><circle cx="17" cy="9" r="2.2" fill="currentColor"/><path d="M15.5 19c.2-2.2 1.8-3.8 4.5-3.8 1.1 0 2 .3 2.5.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;
      break;
    case "birth_date":
      inner = `<rect x="3.5" y="5" width="17" height="15.5" rx="2.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 3v4M16 3v4M3.5 10h17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="7.5" y="13" width="3" height="3" fill="currentColor"/><rect x="13" y="13" width="3" height="3" fill="currentColor"/>`;
      break;
    case "ward_name":
      inner = `<path d="M12 2.5a6.5 6.5 0 0 0-6.5 6.5c0 4.5 6.5 12 6.5 12s6.5-7.5 6.5-12A6.5 6.5 0 0 0 12 2.5zm0 8.8a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6z" fill="currentColor"/>`;
      break;
    case "address_full":
      inner = `<path d="M3 11l9-7.5L21 11v9.5a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1V11z" fill="currentColor"/>`;
      break;
    case "occupation":
      inner = `<rect x="3" y="7" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 7V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v2M3 12.5h18" stroke="currentColor" stroke-width="1.8"/>`;
      break;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${sizePx}" height="${sizePx}" style="color:${color};display:inline-block;vertical-align:middle;flex-shrink:0;">${inner}</svg>`;
}

export function getSlipTemplateMeta(id?: string): SlipTemplateMeta {
  return (
    SLIP_TEMPLATES.find((t) => t.id === id) || SLIP_TEMPLATES[0]
  );
}
