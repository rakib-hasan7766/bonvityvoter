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
