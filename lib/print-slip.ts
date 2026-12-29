import {
  isThermalPrinterConnected,
  printSlipsViaThermal,
} from "./thermal-printer";
import {
  SlipTemplateId,
  getElectionSymbolSvg,
  getSlipFieldIconSvg,
} from "./slip-templates";

export type SlipFieldKey =
  | "serial_no"
  | "name"
  | "father_husband_name"
  | "mother_name"
  | "occupation"
  | "birth_date"
  | "ward_name"
  | "address_full";

export type FontStyleId =
  | "hind_siliguri"
  | "noto_sans_bengali"
  | "tiro_bangla"
  | "mina"
  | "inter_clean";

export const FONT_STYLE_OPTIONS: {
  id: FontStyleId;
  label: string;
  cssFamily: string;
  googleHref: string;
}[] = [
  {
    id: "hind_siliguri",
    label: "Hind Siliguri (ক্লিন বাংলা)",
    cssFamily: "'Hind Siliguri', sans-serif",
    googleHref:
      "https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700;800&display=swap",
  },
  {
    id: "noto_sans_bengali",
    label: "Noto Sans Bengali (মডার্ন)",
    cssFamily: "'Noto Sans Bengali', sans-serif",
    googleHref:
      "https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700;800&display=swap",
  },
  {
    id: "tiro_bangla",
    label: "Tiro Bangla (এডিটোরিয়াল)",
    cssFamily: "'Tiro Bangla', serif",
    googleHref:
      "https://fonts.googleapis.com/css2?family=Tiro+Bangla:ital@0;1&display=swap",
  },
  {
    id: "mina",
    label: "Mina (সফট ক্যাম্পেইন)",
    cssFamily: "'Mina', sans-serif",
    googleHref:
      "https://fonts.googleapis.com/css2?family=Mina:wght@400;700&display=swap",
  },
  {
    id: "inter_clean",
    label: "Inter + Hind Siliguri",
    cssFamily: "'Inter', 'Hind Siliguri', sans-serif",
    googleHref:
      "https://fonts.googleapis.com/css2?family=Inter:wght@500;700;800&family=Hind+Siliguri:wght@400;600;700;800&display=swap",
  },
];

export type FreeformLayerType =
  | "header"
  | "candidate"
  | "slogan"
  | "serial"
  | "field"
  | "fields_table"
  | "logo"
  | "watermark"
  | "custom_text"
  | "badge"
  | "divider"
  | "image"
  | "footer";

export interface FreeformLayer {
  id: string;
  type: FreeformLayerType;
  label: string;
  fieldKey?: SlipFieldKey;
  text?: string;
  imageUrl?: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
  fontWeight: "normal" | "bold" | "extrabold";
  align: "left" | "center" | "right";
  color: string;
  bgColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  padding: number;
  opacity: number;
  rotation: number;
  visible: boolean;
  locked?: boolean;
  italic?: boolean;
  underline?: boolean;
  letterSpacing?: number;
  lineHeight?: number;
  shadow?: boolean;
}

export interface PrintLayoutConfig {
  headerTitle: string;
  candidateLine: string;
  slogan: string;
  electionDateText: string;
  logoUrl: string;
  showLogo: boolean;
  watermarkText: string;
  watermarkImageUrl: string;
  watermarkMode: "text" | "image" | "both";
  showWatermark: boolean;
  watermarkOpacity: number;
  fontStyle: FontStyleId;
  accentColor: string;
  borderStyle: "dashed" | "solid" | "double";
  fontScale: number;
  showSerialBadge: boolean;
  showFooter: boolean;
  fieldOrder: SlipFieldKey[];
  visibleFields: Record<SlipFieldKey, boolean>;
  fieldLabels: Record<SlipFieldKey, string>;
  designerMode?: "template" | "structured" | "freeform";
  templateId?: SlipTemplateId;
  candidatePhotoUrl?: string;
  candidateName?: string;
  candidateRole?: string;
  leftSlogan?: string;
  rightBadge?: string;
  symbolId?: string;
  symbolName?: string;
  symbolImageUrl?: string;
  showFieldIcons?: boolean;
  canvasHeightPx?: number;
  freeformLayers?: FreeformLayer[];
}

export function createDefaultFreeformLayers(
  cfg: Partial<PrintLayoutConfig> = {}
): FreeformLayer[] {
  const accent = cfg.accentColor || "#2563eb";
  return [
    {
      id: "layer-wm",
      type: "watermark",
      label: "ওয়াটারমার্ক",
      text: cfg.watermarkText || "বনভেটি",
      imageUrl: cfg.watermarkImageUrl || "",
      x: 15,
      y: 34,
      width: 70,
      fontSize: 30,
      fontWeight: "extrabold",
      align: "center",
      color: accent,
      bgColor: "transparent",
      borderColor: "transparent",
      borderWidth: 0,
      borderRadius: 0,
      padding: 0,
      opacity: cfg.watermarkOpacity ?? 0.1,
      rotation: -20,
      visible: cfg.showWatermark ?? true,
    },
    {
      id: "layer-logo",
      type: "logo",
      label: "লোগো",
      imageUrl: cfg.logoUrl || "",
      x: 38,
      y: 3,
      width: 24,
      fontSize: 12,
      fontWeight: "bold",
      align: "center",
      color: accent,
      bgColor: "transparent",
      borderColor: "transparent",
      borderWidth: 0,
      borderRadius: 8,
      padding: 2,
      opacity: 1,
      rotation: 0,
      visible: Boolean(cfg.showLogo && cfg.logoUrl),
    },
    {
      id: "layer-header",
      type: "header",
      label: "হেডার শিরোনাম",
      text: cfg.headerTitle || "৫ নং খরনা ইউনিয়ন পরিষদ নির্বাচন ২০২৭",
      x: 5,
      y: 12,
      width: 90,
      fontSize: 15,
      fontWeight: "extrabold",
      align: "center",
      color: accent,
      bgColor: "transparent",
      borderColor: "transparent",
      borderWidth: 0,
      borderRadius: 0,
      padding: 2,
      opacity: 1,
      rotation: 0,
      visible: true,
    },
    {
      id: "layer-candidate",
      type: "candidate",
      label: "প্রার্থীর নাম",
      text:
        cfg.candidateLine ||
        "প্রার্থী: মোঃ আব্দুর রউফ (বিমান) • ৩ নং ওয়ার্ড বনভেটি",
      x: 5,
      y: 19,
      width: 90,
      fontSize: 11,
      fontWeight: "bold",
      align: "center",
      color: "#475569",
      bgColor: "transparent",
      borderColor: "transparent",
      borderWidth: 0,
      borderRadius: 0,
      padding: 2,
      opacity: 1,
      rotation: 0,
      visible: true,
    },
    {
      id: "layer-div-1",
      type: "divider",
      label: "বিভাজক রেখা",
      x: 6,
      y: 26,
      width: 88,
      fontSize: 10,
      fontWeight: "normal",
      align: "center",
      color: "#94a3b8",
      bgColor: "transparent",
      borderColor: "#cbd5e1",
      borderWidth: 1,
      borderRadius: 0,
      padding: 0,
      opacity: 1,
      rotation: 0,
      visible: true,
    },
    {
      id: "layer-serial",
      type: "serial",
      label: "ক্রমিক ব্যাজ",
      x: 20,
      y: 29,
      width: 60,
      fontSize: 16,
      fontWeight: "extrabold",
      align: "center",
      color: accent,
      bgColor: "#eff6ff",
      borderColor: accent,
      borderWidth: 1,
      borderRadius: 10,
      padding: 6,
      opacity: 1,
      rotation: 0,
      visible: cfg.showSerialBadge ?? true,
    },
    {
      id: "layer-table",
      type: "fields_table",
      label: "ভোটার তথ্য তালিকা",
      x: 5,
      y: 41,
      width: 90,
      fontSize: 11.5,
      fontWeight: "normal",
      align: "left",
      color: "#0f172a",
      bgColor: "transparent",
      borderColor: "transparent",
      borderWidth: 0,
      borderRadius: 6,
      padding: 4,
      opacity: 1,
      rotation: 0,
      visible: true,
    },
    {
      id: "layer-slogan",
      type: "slogan",
      label: "স্লোগান",
      text: cfg.slogan || "আপনার মূল্যবান ভোট দিন • উন্নয়নের পক্ষে থাকুন",
      x: 5,
      y: 83,
      width: 90,
      fontSize: 10.5,
      fontWeight: "bold",
      align: "center",
      color: accent,
      bgColor: "transparent",
      borderColor: "transparent",
      borderWidth: 0,
      borderRadius: 0,
      padding: 2,
      opacity: 1,
      rotation: 0,
      visible: true,
    },
    {
      id: "layer-footer",
      type: "footer",
      label: "ফুটার / সময়",
      text: cfg.electionDateText || "ভোটের দিন: সকাল ৮টা - বিকাল ৪টা",
      x: 5,
      y: 90,
      width: 90,
      fontSize: 10,
      fontWeight: "normal",
      align: "center",
      color: "#475569",
      bgColor: "transparent",
      borderColor: "transparent",
      borderWidth: 0,
      borderRadius: 0,
      padding: 2,
      opacity: 1,
      rotation: 0,
      visible: cfg.showFooter ?? true,
    },
  ];
}

export const DEFAULT_PRINT_LAYOUT: PrintLayoutConfig = {
  headerTitle: "৫ নং খরনা ইউনিয়ন পরিষদ নির্বাচন ২০২৭",
  candidateLine: "প্রার্থী: মোঃ আব্দুর রউফ (বিমান) • ৩ নং ওয়ার্ড বনভেটি",
  slogan: "আপনার মূল্যবান ভোট দিন • উন্নয়নের পক্ষে থাকুন",
  electionDateText: "ভোটের দিন: সকাল ৮টা - বিকাল ৪টা",
  logoUrl: "",
  showLogo: true,
  watermarkText: "বনভেটি",
  watermarkImageUrl: "",
  watermarkMode: "text",
  showWatermark: true,
  watermarkOpacity: 0.09,
  fontStyle: "hind_siliguri",
  accentColor: "#2563eb",
  borderStyle: "dashed",
  fontScale: 1,
  showSerialBadge: true,
  showFooter: true,
  fieldOrder: [
    "name",
    "father_husband_name",
    "mother_name",
    "occupation",
    "birth_date",
    "ward_name",
    "address_full",
  ],
  visibleFields: {
    serial_no: true,
    name: true,
    father_husband_name: true,
    mother_name: true,
    occupation: true,
    birth_date: true,
    ward_name: true,
    address_full: true,
  },
  fieldLabels: {
    serial_no: "ক্রমিক নং",
    name: "নাম",
    father_husband_name: "পিতা/স্বামী",
    mother_name: "মাতা",
    occupation: "পেশা",
    birth_date: "জন্ম তারিখ",
    ward_name: "পাড়া",
    address_full: "ঠিকানা",
  },
  designerMode: "freeform",
  templateId: "photo_thermal_classic",
  candidatePhotoUrl: "",
  candidateName: "মোঃ আব্দুর রউফ (বিমান)",
  candidateRole: "৩ নং ওয়ার্ড মেম্বার প্রার্থী • ৫ নং খরনা ইউনিয়ন",
  leftSlogan: "সৎ নেতৃত্ব • উন্নত ওয়ার্ড • সবার জন্য সমৃদ্ধি",
  rightBadge: "আসন্ন ইউনিয়ন পরিষদ নির্বাচনে মেম্বার পদপ্রার্থী",
  symbolId: "biman",
  symbolName: "বিমান",
  symbolImageUrl: "",
  showFieldIcons: true,
  canvasHeightPx: 460,
  freeformLayers: createDefaultFreeformLayers({ accentColor: "#2563eb" }),
};

export function convertTemplateToFreeformLayers(
  cfg: PrintLayoutConfig,
  previewSize: "58mm" | "80mm" | "A4" = "80mm"
): FreeformLayer[] {
  const accent =
    previewSize !== "A4" ? "#0f172a" : cfg.accentColor || "#2563eb";
  const candName = cfg.candidateName || "মোঃ আব্দুর রউফ (বিমান)";
  const candRole =
    cfg.candidateRole || "৩ নং ওয়ার্ড মেম্বার প্রার্থী • ৫ নং খরনা ইউনিয়ন";
  const leftSlogan =
    cfg.leftSlogan || "সৎ নেতৃত্ব • উন্নত ওয়ার্ড • সবার জন্য সমৃদ্ধি";
  const rightBadge =
    cfg.rightBadge || "আসন্ন ইউনিয়ন পরিষদ নির্বাচনে মেম্বার পদপ্রার্থী";
  const sloganLine =
    cfg.slogan || "আপনার ভোটে, আমাদের আগামী • ভোট দিন";
  const footerText =
    cfg.electionDateText || "ভোট দিন, আপনার অধিকার নিশ্চিত করুন";
  const symbolName = cfg.symbolName || "বিমান";
  const tplId = cfg.templateId || "photo_thermal_classic";
  const hasPhoto = tplId.startsWith("photo_");

  const symbolSvgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    getElectionSymbolSvg(cfg.symbolId, accent, 96)
  )}`;
  const symbolSrc = cfg.symbolImageUrl || symbolSvgUrl;

  const baseLayer = (
    partial: Partial<FreeformLayer> & Pick<FreeformLayer, "id" | "type" | "label" | "x" | "y" | "width">
  ): FreeformLayer => ({
    fontSize: 11,
    fontWeight: "bold",
    align: "center",
    color: "#0f172a",
    bgColor: "transparent",
    borderColor: "transparent",
    borderWidth: 0,
    borderRadius: 6,
    padding: 2,
    opacity: 1,
    rotation: 0,
    visible: true,
    ...partial,
  });

  const addSlipDividerAndFooter = (
    arr: FreeformLayer[],
    divY: number,
    includePill = true
  ) => {
    if (includePill) {
      arr.push(
        baseLayer({
          id: "tpl-div",
          type: "divider",
          label: "কাটিং রেখা",
          x: 4,
          y: divY,
          width: 92,
          borderColor: "#64748b",
          borderWidth: 1,
          padding: 0,
        }),
        baseLayer({
          id: "tpl-slip-mini-sym",
          type: "image",
          label: "স্লিপ ছোট প্রতীক",
          imageUrl: symbolSrc,
          x: 16,
          y: divY + 2,
          width: 10,
          borderColor: accent,
          borderWidth: 1,
          borderRadius: 999,
          padding: 1,
        }),
        baseLayer({
          id: "tpl-slip-pill",
          type: "badge",
          label: "ভোটার তথ্য স্লিপ হেডার",
          text: "ভোটার তথ্য স্লিপ",
          x: 30,
          y: divY + 1.5,
          width: 52,
          fontSize: 10,
          fontWeight: "extrabold",
          color: "#ffffff",
          bgColor: accent,
          borderRadius: 999,
          padding: 3,
        }),
        baseLayer({
          id: "tpl-slip-sub",
          type: "custom_text",
          label: "যাচাই সাবটাইটেল",
          text: "নির্বাচন কমিশনের তথ্য অনুযায়ী যাচাই করুন",
          x: 26,
          y: divY + 6.5,
          width: 62,
          fontSize: 7.5,
          fontWeight: "normal",
          color: "#64748b",
          padding: 0,
        }),
        baseLayer({
          id: "tpl-table",
          type: "fields_table",
          label: "ভোটার তথ্য তালিকা",
          x: 4,
          y: divY + 11,
          width: 92,
          fontSize: 10,
          fontWeight: "normal",
          align: "left",
          color: "#0f172a",
        })
      );
    } else {
      arr.push(
        baseLayer({
          id: "tpl-div",
          type: "divider",
          label: "কাটিং রেখা",
          x: 4,
          y: divY,
          width: 92,
          borderColor: "#64748b",
          borderWidth: 1,
          padding: 0,
        }),
        baseLayer({
          id: "tpl-table",
          type: "fields_table",
          label: "ভোটার তথ্য তালিকা",
          x: 4,
          y: divY + 3,
          width: 92,
          fontSize: 10,
          fontWeight: "normal",
          align: "left",
          color: "#0f172a",
        })
      );
    }
    arr.push(
      baseLayer({
        id: "tpl-footer",
        type: "footer",
        label: "নিচের ফুটার লাইন",
        text: `— ${footerText} —`,
        x: 4,
        y: 93,
        width: 92,
        fontSize: 8.5,
        color: "#334155",
        visible: cfg.showFooter ?? true,
      })
    );
  };

  const layers: FreeformLayer[] = [];

  if (
    tplId === "photo_modern_split" ||
    tplId === "photo_top_ribbon" ||
    tplId === "photo_compact_receipt"
  ) {
    let topY = 2.5;
    if (tplId === "photo_top_ribbon") {
      layers.push(
        baseLayer({
          id: "tpl-header",
          type: "header",
          label: "উপরের রিবন",
          text: cfg.headerTitle,
          x: 4,
          y: 2,
          width: 92,
          fontSize: 9.5,
          color: "#ffffff",
          bgColor: accent,
          borderRadius: 6,
          padding: 3,
        })
      );
      topY = 9.5;
    }
    const isCompact = tplId === "photo_compact_receipt";
    layers.push(
      baseLayer({
        id: "tpl-cand-photo",
        type: "image",
        label: "প্রার্থীর ছবি",
        imageUrl: cfg.candidatePhotoUrl || "",
        x: 4,
        y: topY,
        width: isCompact ? 17 : 20,
        borderColor: accent,
        borderWidth: 1,
        borderRadius: 8,
      }),
      baseLayer({
        id: "tpl-cand-name",
        type: "candidate",
        label: "প্রার্থীর নাম",
        text: candName,
        x: isCompact ? 23 : 26,
        y: topY,
        width: isCompact ? 54 : 51,
        fontSize: isCompact ? 11.5 : 12.5,
        fontWeight: "extrabold",
        align: "left",
        color: "#0f172a",
        padding: 1,
      }),
      baseLayer({
        id: "tpl-cand-role",
        type: "custom_text",
        label: "পদবি ও এলাকা",
        text: candRole,
        x: isCompact ? 23 : 26,
        y: topY + 5.5,
        width: isCompact ? 54 : 51,
        fontSize: 8.5,
        align: "left",
        color: "#475569",
        padding: 1,
      }),
      baseLayer({
        id: "tpl-symbol-pill",
        type: "badge",
        label: "প্রতীক ব্যাজ",
        text: `প্রতীক: ${symbolName}`,
        x: isCompact ? 23 : 26,
        y: topY + 11.5,
        width: 34,
        fontSize: 8.5,
        color: "#ffffff",
        bgColor: accent,
        borderRadius: 999,
        padding: 2.5,
      }),
      baseLayer({
        id: "tpl-symbol-img",
        type: "image",
        label: "নির্বাচনী প্রতীক",
        imageUrl: symbolSrc,
        x: 80,
        y: topY + 1.5,
        width: 15,
        borderColor: accent,
        borderWidth: 1,
        borderRadius: 999,
        padding: 2,
      })
    );
    addSlipDividerAndFooter(layers, topY + 18.5, true);
    return layers;
  }

  if (tplId === "photo_double_frame") {
    layers.push(
      baseLayer({
        id: "tpl-header",
        type: "header",
        label: "উপরের শিরোনাম",
        text: cfg.headerTitle,
        x: 4,
        y: 2,
        width: 92,
        fontSize: 9.5,
        fontWeight: "extrabold",
        color: accent,
      }),
      baseLayer({
        id: "tpl-cand-photo",
        type: "image",
        label: "প্রার্থীর ছবি",
        imageUrl: cfg.candidatePhotoUrl || "",
        x: 24,
        y: 6.5,
        width: 20,
        borderColor: accent,
        borderWidth: 1.5,
        borderRadius: 999,
      }),
      baseLayer({
        id: "tpl-symbol-img",
        type: "image",
        label: "নির্বাচনী প্রতীক",
        imageUrl: symbolSrc,
        x: 56,
        y: 6.5,
        width: 16,
        borderColor: accent,
        borderWidth: 1.5,
        borderRadius: 999,
        padding: 2,
      }),
      baseLayer({
        id: "tpl-symbol-label",
        type: "custom_text",
        label: "প্রতীকের নাম",
        text: symbolName,
        x: 52,
        y: 17.5,
        width: 24,
        fontSize: 8.5,
        fontWeight: "extrabold",
        color: "#0f172a",
      }),
      baseLayer({
        id: "tpl-cand-name",
        type: "candidate",
        label: "প্রার্থীর নাম ব্যানার",
        text: candName,
        x: 6,
        y: 22.5,
        width: 88,
        fontSize: 12,
        fontWeight: "extrabold",
        color: "#ffffff",
        bgColor: accent,
        borderRadius: 6,
        padding: 3.5,
      })
    );
    addSlipDividerAndFooter(layers, 30.5, true);
    return layers;
  }

  if (tplId === "symbol_dual_corner") {
    layers.push(
      baseLayer({
        id: "tpl-symbol-img",
        type: "image",
        label: "বামের প্রতীক",
        imageUrl: symbolSrc,
        x: 4,
        y: 3,
        width: 15,
        borderColor: accent,
        borderWidth: 1,
        borderRadius: 999,
        padding: 2,
      }),
      baseLayer({
        id: "tpl-header",
        type: "header",
        label: "হেডার শিরোনাম",
        text: cfg.headerTitle,
        x: 21,
        y: 2.5,
        width: 58,
        fontSize: 8.5,
        color: "#64748b",
      }),
      baseLayer({
        id: "tpl-cand-name",
        type: "candidate",
        label: "প্রার্থীর নাম",
        text: candName,
        x: 21,
        y: 6.5,
        width: 58,
        fontSize: 12,
        fontWeight: "extrabold",
        color: "#0f172a",
        padding: 1,
      }),
      baseLayer({
        id: "tpl-symbol-label",
        type: "custom_text",
        label: "প্রতীক নাম",
        text: `${symbolName} মার্কা`,
        x: 21,
        y: 12,
        width: 58,
        fontSize: 8.5,
        fontWeight: "bold",
        color: accent,
      }),
      baseLayer({
        id: "tpl-symbol-img-right",
        type: "image",
        label: "ডানের প্রতীক",
        imageUrl: symbolSrc,
        x: 81,
        y: 3,
        width: 15,
        borderColor: accent,
        borderWidth: 1,
        borderRadius: 999,
        padding: 2,
      }),
      baseLayer({
        id: "tpl-slogan",
        type: "slogan",
        label: "মূল স্লোগান",
        text: sloganLine,
        x: 4,
        y: 17.5,
        width: 92,
        fontSize: 8.5,
        color: "#ffffff",
        bgColor: accent,
        borderRadius: 5,
        padding: 2.5,
      })
    );
    addSlipDividerAndFooter(layers, 24, true);
    return layers;
  }

  if (
    tplId === "symbol_receipt_clean" ||
    tplId === "symbol_official_box" ||
    tplId === "symbol_ultra_fast"
  ) {
    layers.push(
      baseLayer({
        id: "tpl-symbol-img",
        type: "image",
        label: "নির্বাচনী প্রতীক",
        imageUrl: symbolSrc,
        x: 4,
        y: 3,
        width: 17,
        borderColor: accent,
        borderWidth: 1,
        borderRadius: 999,
        padding: 2,
      }),
      baseLayer({
        id: "tpl-symbol-label",
        type: "custom_text",
        label: "প্রতীকের নাম",
        text: symbolName,
        x: 3,
        y: 13.5,
        width: 19,
        fontSize: 8.5,
        fontWeight: "extrabold",
        color: "#0f172a",
      }),
      baseLayer({
        id: "tpl-cand-name",
        type: "candidate",
        label: "প্রার্থীর নাম",
        text: candName,
        x: 24,
        y: 3.5,
        width: 72,
        fontSize: 12.5,
        fontWeight: "extrabold",
        align: "left",
        color: "#0f172a",
        padding: 1,
      }),
      baseLayer({
        id: "tpl-cand-role",
        type: "custom_text",
        label: "পদবি ও এলাকা",
        text: candRole,
        x: 24,
        y: 9.5,
        width: 72,
        fontSize: 8.5,
        align: "left",
        color: "#475569",
        padding: 1,
      })
    );
    addSlipDividerAndFooter(
      layers,
      19,
      tplId !== "symbol_ultra_fast"
    );
    return layers;
  }

  if (hasPhoto) {
    // photo_thermal_classic
    layers.push(
      baseLayer({
        id: "tpl-left-slogan",
        type: "custom_text",
        label: "বামের স্লোগান",
        text: leftSlogan,
        x: 3,
        y: 2.5,
        width: 29,
        fontSize: 8.5,
        align: "left",
      }),
      baseLayer({
        id: "tpl-cand-photo",
        type: "image",
        label: "প্রার্থীর ছবি",
        imageUrl: cfg.candidatePhotoUrl || "",
        x: 34,
        y: 2,
        width: 26,
        borderColor: accent,
        borderWidth: 1,
        borderRadius: 6,
      }),
      baseLayer({
        id: "tpl-right-badge",
        type: "badge",
        label: "ডানের ব্যাজ",
        text: rightBadge,
        x: 62,
        y: 2,
        width: 35,
        fontSize: 7.5,
        color: "#ffffff",
        bgColor: accent,
        borderRadius: 6,
        padding: 2.5,
      }),
      baseLayer({
        id: "tpl-symbol-img",
        type: "image",
        label: "নির্বাচনী প্রতীক",
        imageUrl: symbolSrc,
        x: 73,
        y: 11.5,
        width: 14,
        borderColor: accent,
        borderWidth: 1,
        borderRadius: 999,
        padding: 2,
      }),
      baseLayer({
        id: "tpl-symbol-pill",
        type: "badge",
        label: "প্রতীক ব্যাজ",
        text: `${symbolName} মার্কায় ভোট দিন`,
        x: 62,
        y: 21,
        width: 35,
        fontSize: 8,
        color: "#ffffff",
        bgColor: accent,
        borderRadius: 999,
        padding: 2,
      }),
      baseLayer({
        id: "tpl-cand-name",
        type: "candidate",
        label: "প্রার্থীর নাম ব্যানার",
        text: candName,
        x: 4,
        y: 26.5,
        width: 92,
        fontSize: 13,
        fontWeight: "extrabold",
        color: "#ffffff",
        bgColor: accent,
        borderRadius: 8,
        padding: 3.5,
      }),
      baseLayer({
        id: "tpl-cand-role",
        type: "custom_text",
        label: "পদবি ও এলাকা",
        text: candRole,
        x: 4,
        y: 34,
        width: 92,
        fontSize: 9,
        color: "#0f172a",
      }),
      baseLayer({
        id: "tpl-slogan",
        type: "slogan",
        label: "মূল স্লোগান",
        text: sloganLine,
        x: 4,
        y: 38.5,
        width: 92,
        fontSize: 8.5,
        color: "#ffffff",
        bgColor: accent,
        borderRadius: 5,
        padding: 2.5,
      })
    );
    addSlipDividerAndFooter(layers, 44, true);
    return layers;
  }

  // symbol_center_royal
  layers.push(
    baseLayer({
      id: "tpl-header",
      type: "header",
      label: "হেডার শিরোনাম",
      text: cfg.headerTitle,
      x: 4,
      y: 2,
      width: 92,
      fontSize: 9.5,
      color: "#475569",
    }),
    baseLayer({
      id: "tpl-symbol-img",
      type: "image",
      label: "নির্বাচনী প্রতীক",
      imageUrl: symbolSrc,
      x: 42,
      y: 6.5,
      width: 16,
      borderColor: accent,
      borderWidth: 1,
      borderRadius: 999,
      padding: 2,
    }),
    baseLayer({
      id: "tpl-symbol-pill",
      type: "badge",
      label: "প্রতীক ব্যাজ",
      text: `${symbolName} মার্কায় ভোট দিন`,
      x: 24,
      y: 17,
      width: 52,
      fontSize: 8.5,
      color: "#ffffff",
      bgColor: accent,
      borderRadius: 999,
      padding: 2.5,
    }),
    baseLayer({
      id: "tpl-cand-name",
      type: "candidate",
      label: "প্রার্থীর নাম ব্যানার",
      text: candName,
      x: 4,
      y: 23.5,
      width: 92,
      fontSize: 13,
      fontWeight: "extrabold",
      color: "#ffffff",
      bgColor: accent,
      borderRadius: 8,
      padding: 3.5,
    }),
    baseLayer({
      id: "tpl-cand-role",
      type: "custom_text",
      label: "পদবি ও এলাকা",
      text: candRole,
      x: 4,
      y: 31.5,
      width: 92,
      fontSize: 9,
      color: "#0f172a",
    })
  );
  addSlipDividerAndFooter(layers, 37, true);
  return layers;
}

export const PRINT_LAYOUT_STORAGE_KEY = "bonbheti_print_layout_v2";

function replaceLegacyCandidateText(str?: string): string {
  if (!str) return "";
  return str
    .replace(/প্রার্থী:\s*মোঃ\s*আব্দুল\s*করিম\s*•\s*বনভেটি/g, "প্রার্থী: মোঃ আব্দুর রউফ (বিমান) • ৩ নং ওয়ার্ড বনভেটি")
    .replace(/মোঃ\s*আব্দুল\s*করিম/g, "মোঃ আব্দুর রউফ (বিমান)")
    .replace(/আব্দুল\s*করিম/g, "মোঃ আব্দুর রউফ (বিমান)")
    .replace(/^খরনা ইউনিয়ন পরিষদ নির্বাচন ২০২৭$/g, "৫ নং খরনা ইউনিয়ন পরিষদ নির্বাচন ২০২৭");
}

export function sanitizePrintLayoutConfig(
  cfg: PrintLayoutConfig
): PrintLayoutConfig {
  return {
    ...cfg,
    headerTitle: replaceLegacyCandidateText(cfg.headerTitle) || DEFAULT_PRINT_LAYOUT.headerTitle,
    candidateLine:
      replaceLegacyCandidateText(cfg.candidateLine) ||
      DEFAULT_PRINT_LAYOUT.candidateLine,
    freeformLayers: Array.isArray(cfg.freeformLayers)
      ? cfg.freeformLayers.map((layer) => ({
          ...layer,
          text: layer.text ? replaceLegacyCandidateText(layer.text) : layer.text,
        }))
      : cfg.freeformLayers,
  };
}

export function getFontStyleMeta(id?: string) {
  return FONT_STYLE_OPTIONS.find((f) => f.id === id) || FONT_STYLE_OPTIONS[0];
}

export function loadPrintLayoutFromStorage(): PrintLayoutConfig {
  if (typeof window === "undefined") return DEFAULT_PRINT_LAYOUT;
  try {
    const raw =
      window.localStorage.getItem(PRINT_LAYOUT_STORAGE_KEY) ||
      window.localStorage.getItem("bonbheti_print_layout_v1");
    if (!raw) return DEFAULT_PRINT_LAYOUT;
    const parsed = JSON.parse(raw);
    const merged: PrintLayoutConfig = {
      ...DEFAULT_PRINT_LAYOUT,
      ...parsed,
      visibleFields: {
        ...DEFAULT_PRINT_LAYOUT.visibleFields,
        ...(parsed?.visibleFields || {}),
      },
      fieldLabels: {
        ...DEFAULT_PRINT_LAYOUT.fieldLabels,
        ...(parsed?.fieldLabels || {}),
      },
      fieldOrder:
        Array.isArray(parsed?.fieldOrder) && parsed.fieldOrder.length
          ? parsed.fieldOrder
          : DEFAULT_PRINT_LAYOUT.fieldOrder,
    };
    if (!Array.isArray(merged.freeformLayers) || merged.freeformLayers.length === 0) {
      merged.freeformLayers = createDefaultFreeformLayers(merged);
    }
    return sanitizePrintLayoutConfig(merged);
  } catch {
    return DEFAULT_PRINT_LAYOUT;
  }
}

export function printHtmlDocument(html: string) {
  if (typeof document === "undefined") return;
  const old = document.getElementById("bonvity-print-frame");
  if (old) old.remove();

  const iframe = document.createElement("iframe");
  iframe.id = "bonvity-print-frame";
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  const win = iframe.contentWindow;
  const doc = iframe.contentDocument || win?.document;
  if (!win || !doc) {
    iframe.remove();
    const w = window.open("", "_blank", "width=800,height=900");
    if (!w) return;
    w.document.open();
    w.document.write(html);
    w.document.close();
    setTimeout(() => {
      try {
        w.focus();
        w.print();
      } catch {}
    }, 350);
    return;
  }

  let printed = false;
  const cleanup = () => {
    setTimeout(() => {
      try {
        iframe.remove();
      } catch {}
    }, 1000);
  };

  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      win.focus();
      win.print();
    } catch {}
    if ("onafterprint" in win) {
      win.onafterprint = cleanup;
    }
    setTimeout(cleanup, 60000);
  };

  doc.open();
  doc.write(html);
  doc.close();

  const fallbackTimer = setTimeout(triggerPrint, 500);
  const imgs = Array.from(doc.images || []);
  const pendingImgs = imgs.filter((img) => !img.complete);

  const onReady = () => {
    clearTimeout(fallbackTimer);
    setTimeout(triggerPrint, 80);
  };

  if (pendingImgs.length === 0) {
    if (doc.fonts && doc.fonts.ready) {
      Promise.race([
        doc.fonts.ready,
        new Promise((r) => setTimeout(r, 400)),
      ]).then(onReady);
    } else {
      onReady();
    }
  } else {
    let left = pendingImgs.length;
    const done = () => {
      left -= 1;
      if (left <= 0) onReady();
    };
    pendingImgs.forEach((img) => {
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    });
  }
}

export function printVoterSlip(
  voter: any,
  size: "58mm" | "80mm" | "A4",
  customLayout?: Partial<PrintLayoutConfig>
) {
  printMultipleVoterSlips([voter], size, customLayout);
}

function renderTemplateSlipHtml(
  voter: any,
  cfg: PrintLayoutConfig,
  size: "58mm" | "80mm" | "A4",
  esc: (s: any) => string,
  safeColor: string,
  scale: number
): string {
  const tplId: SlipTemplateId = cfg.templateId || "photo_thermal_classic";
  const isThermalSize = size === "58mm" || size === "80mm";
  const darkInk = isThermalSize ? "#0f172a" : safeColor;
  const solidBg = isThermalSize ? "#0f172a" : safeColor;
  const f = size === "58mm" ? 0.78 : size === "80mm" ? 0.98 : 1.32;
  const px = (n: number) => Math.max(7, Math.round(n * scale * f));

  const candName = cfg.candidateName || "মোঃ আব্দুর রউফ (বিমান)";
  const candRole =
    cfg.candidateRole || "৩ নং ওয়ার্ড মেম্বার প্রার্থী • ৫ নং খরনা ইউনিয়ন";
  const leftSlogan =
    cfg.leftSlogan || "সৎ নেতৃত্ব • উন্নত ওয়ার্ড • সবার জন্য সমৃদ্ধি";
  const rightBadge =
    cfg.rightBadge || "আসন্ন ইউনিয়ন পরিষদ নির্বাচনে মেম্বার পদপ্রার্থী";
  const sloganLine =
    cfg.slogan || "আপনার ভোটে, আমাদের আগামী • ভোট দিন";
  const footerText =
    cfg.electionDateText || "ভোট দিন, আপনার অধিকার নিশ্চিত করুন";
  const symbolName = cfg.symbolName || "বিমান";
  const showIcons = cfg.showFieldIcons !== false;

  const renderSymbol = (boxPx: number, iconPx: number) => {
    if (cfg.symbolImageUrl) {
      return `<img src="${esc(
        cfg.symbolImageUrl
      )}" alt="" style="width:${iconPx}px;height:${iconPx}px;object-fit:contain;display:block;margin:0 auto;${
        isThermalSize ? "filter:grayscale(100%) contrast(1.35);" : ""
      }" />`;
    }
    return `<div style="width:${boxPx}px;height:${boxPx}px;border-radius:999px;border:1.8px solid ${darkInk};display:flex;align-items:center;justify-content:center;background:#fff;margin:0 auto;">${getElectionSymbolSvg(
      cfg.symbolId,
      darkInk,
      iconPx
    )}</div>`;
  };

  const renderPhoto = (w: number, h: number, round = false) => {
    const imgStyle = isThermalSize
      ? "filter:grayscale(100%) contrast(1.35);"
      : "";
    if (cfg.candidatePhotoUrl) {
      return `<img src="${esc(
        cfg.candidatePhotoUrl
      )}" alt="" style="width:${w}px;height:${h}px;object-fit:cover;object-position:top center;border-radius:${
        round ? "999px" : "6px"
      };border:1.5px solid ${darkInk};display:block;${imgStyle}" />`;
    }
    return `<div style="width:${w}px;height:${h}px;border-radius:${
      round ? "999px" : "6px"
    };border:1.5px dashed ${darkInk};background:#f8fafc;display:flex;align-items:center;justify-content:center;color:${darkInk};font-size:${px(
      8
    )}px;font-weight:700;text-align:center;">প্রার্থীর ছবি</div>`;
  };

  const orderedKeys = (cfg.fieldOrder || []).filter(
    (k) => cfg.visibleFields[k]
  );
  if (
    cfg.showSerialBadge &&
    cfg.visibleFields.serial_no &&
    !orderedKeys.includes("serial_no")
  ) {
    orderedKeys.splice(1, 0, "serial_no");
  }

  const rowsHtml = orderedKeys
    .map((k) => {
      const lbl = cfg.fieldLabels[k] || k;
      const val = voter?.[k] ?? "-";
      const iconHtml = showIcons
        ? `<span style="display:inline-flex;align-items:center;justify-content:center;width:${px(
            13
          )}px;height:${px(13)}px;flex-shrink:0;">${getSlipFieldIconSvg(
            k,
            darkInk,
            px(11)
          )}</span>`
        : "";
      return `<div style="display:flex;align-items:flex-start;gap:${px(
        5
      )}px;padding:${px(3)}px 0;border-bottom:1px dotted #cbd5e1;font-size:${px(
        9.5
      )}px;line-height:1.35;">
        <span style="display:inline-flex;align-items:center;gap:${px(
          4
        )}px;width:39%;flex-shrink:0;color:#334155;font-weight:600;">${iconHtml}<span>${esc(
          lbl
        )}</span></span>
        <span style="font-weight:700;color:#0f172a;">:</span>
        <span style="flex:1;font-weight:800;color:#0f172a;word-break:break-word;">${esc(
          val || "-"
        )}</span>
      </div>`;
    })
    .join("");

  const slipPillHeader = `<div style="display:flex;align-items:center;justify-content:center;gap:${px(
    7
  )}px;margin:${px(5)}px 0 ${px(4)}px 0;">
    ${renderSymbol(px(24), px(15))}
    <div style="text-align:center;">
      <div style="background:${solidBg};color:#fff;font-weight:800;font-size:${px(
        10.5
      )}px;padding:${px(2.5)}px ${px(
        12
      )}px;border-radius:999px;display:inline-block;">ভোটার তথ্য স্লিপ</div>
      <div style="font-size:${px(
        7.5
      )}px;color:#475569;font-weight:600;margin-top:2px;">নির্বাচন কমিশনের তথ্য অনুযায়ী যাচাই করুন</div>
    </div>
  </div>`;

  const footerCutHtml = cfg.showFooter
    ? `<div style="margin-top:${px(
        6
      )}px;padding-top:${px(4)}px;border-top:1.2px dashed #64748b;text-align:center;font-size:${px(
        8
      )}px;font-weight:700;color:#334155;">— ${esc(footerText)} —</div>`
    : "";

  let headerBlock = "";

  switch (tplId) {
    case "photo_thermal_classic":
      headerBlock = `
        <div style="display:grid;grid-template-columns:1fr auto 1fr;gap:${px(
          5
        )}px;align-items:center;margin-bottom:${px(4)}px;">
          <div style="font-size:${px(
            7.8
          )}px;font-weight:700;color:#0f172a;line-height:1.35;">${esc(
        leftSlogan
      )}</div>
          <div style="display:flex;justify-content:center;">${renderPhoto(
            px(56),
            px(66)
          )}</div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:${px(
            3
          )}px;text-align:center;">
            <div style="background:${solidBg};color:#fff;font-size:${px(
        7
      )}px;font-weight:700;padding:${px(2)}px ${px(
        5
      )}px;border-radius:5px;line-height:1.25;">${esc(rightBadge)}</div>
            ${renderSymbol(px(36), px(24))}
            <div style="background:${solidBg};color:#fff;font-size:${px(
        8
      )}px;font-weight:800;padding:${px(1.5)}px ${px(
        8
      )}px;border-radius:999px;">${esc(symbolName)} মার্কায় ভোট দিন</div>
          </div>
        </div>
        <div style="background:${solidBg};color:#fff;text-align:center;padding:${px(
        4
      )}px ${px(8)}px;border-radius:7px;font-size:${px(
        13
      )}px;font-weight:900;letter-spacing:0.2px;">${esc(candName)}</div>
        <div style="text-align:center;font-size:${px(
          8.8
        )}px;font-weight:800;color:#0f172a;margin-top:${px(2.5)}px;">${esc(
        candRole
      )}</div>
        <div style="background:${solidBg};color:#fff;text-align:center;padding:${px(
        2
      )}px ${px(6)}px;border-radius:4px;font-size:${px(
        8
      )}px;font-weight:700;margin-top:${px(2.5)}px;">${esc(sloganLine)}</div>
        <div style="border-bottom:1.4px dashed #475569;margin:${px(5)}px 0;"></div>
        ${slipPillHeader}
      `;
      break;

    case "photo_modern_split":
      headerBlock = `
        <div style="text-align:center;font-size:${px(
          9
        )}px;font-weight:800;color:${darkInk};border-bottom:1px solid #cbd5e1;padding-bottom:${px(
        3
      )}px;margin-bottom:${px(5)}px;">${esc(cfg.headerTitle)}</div>
        <div style="display:flex;align-items:center;gap:${px(
          7
        )}px;margin-bottom:${px(5)}px;">
          ${renderPhoto(px(50), px(58))}
          <div style="flex:1;min-width:0;">
            <div style="font-size:${px(
              11.5
            )}px;font-weight:900;color:#0f172a;line-height:1.2;">${esc(
        candName
      )}</div>
            <div style="font-size:${px(
              7.8
            )}px;font-weight:700;color:#475569;margin-top:2px;">${esc(
        candRole
      )}</div>
            <div style="display:inline-flex;align-items:center;gap:4px;margin-top:${px(
              4
            )}px;background:${solidBg};color:#fff;padding:${px(2)}px ${px(
        7
      )}px;border-radius:999px;font-size:${px(8)}px;font-weight:800;">প্রতীক: ${esc(
        symbolName
      )}</div>
          </div>
          <div style="flex-shrink:0;">${renderSymbol(px(34), px(22))}</div>
        </div>
        <div style="border-bottom:1.4px dashed #475569;margin:${px(4)}px 0;"></div>
        ${slipPillHeader}
      `;
      break;

    case "photo_double_frame":
      headerBlock = `
        <div style="border:1.5px solid ${darkInk};border-radius:8px;padding:${px(
        5
      )}px;margin-bottom:${px(5)}px;text-align:center;">
          <div style="font-size:${px(
            8.5
          )}px;font-weight:800;color:${darkInk};margin-bottom:${px(4)}px;">${esc(
        cfg.headerTitle
      )}</div>
          <div style="display:flex;align-items:center;justify-content:center;gap:${px(
            12
          )}px;">
            ${renderPhoto(px(48), px(48), true)}
            <div>
              ${renderSymbol(px(44), px(28))}
              <div style="font-size:${px(
                8
              )}px;font-weight:800;color:#0f172a;margin-top:2px;">${esc(
        symbolName
      )}</div>
            </div>
          </div>
          <div style="background:${solidBg};color:#fff;font-size:${px(
        11.5
      )}px;font-weight:900;padding:${px(3)}px ${px(
        8
      )}px;border-radius:6px;margin-top:${px(5)}px;">${esc(candName)}</div>
          <div style="font-size:${px(
            7.8
          )}px;font-weight:700;color:#475569;margin-top:2px;">${esc(
        candRole
      )}</div>
        </div>
        ${slipPillHeader}
      `;
      break;

    case "photo_top_ribbon":
      headerBlock = `
        <div style="background:${solidBg};color:#fff;text-align:center;padding:${px(
        4
      )}px ${px(6)}px;border-radius:6px;margin-bottom:${px(5)}px;">
          <div style="font-size:${px(9)}px;font-weight:900;">${esc(
        cfg.headerTitle
      )}</div>
          <div style="font-size:${px(7.5)}px;opacity:0.9;">${esc(
        rightBadge
      )}</div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:${px(
          6
        )}px;margin-bottom:${px(5)}px;">
          ${renderPhoto(px(46), px(54))}
          <div style="flex:1;text-align:center;">
            <div style="font-size:${px(
              11.5
            )}px;font-weight:900;color:#0f172a;">${esc(candName)}</div>
            <div style="font-size:${px(
              7.8
            )}px;font-weight:700;color:#475569;margin-top:2px;">${esc(
        sloganLine
      )}</div>
          </div>
          <div style="text-align:center;">
            ${renderSymbol(px(34), px(22))}
            <div style="font-size:${px(
              7.5
            )}px;font-weight:800;color:#0f172a;margin-top:2px;">${esc(
        symbolName
      )}</div>
          </div>
        </div>
        <div style="border-bottom:1.2px dashed #475569;margin:${px(4)}px 0;"></div>
        ${slipPillHeader}
      `;
      break;

    case "photo_compact_receipt":
      headerBlock = `
        <div style="display:flex;align-items:center;gap:${px(
          6
        )}px;border-bottom:1.4px dashed #475569;padding-bottom:${px(
        5
      )}px;margin-bottom:${px(4)}px;">
          ${renderPhoto(px(36), px(42))}
          <div style="flex:1;min-width:0;">
            <div style="font-size:${px(
              10.5
            )}px;font-weight:900;color:#0f172a;">${esc(candName)}</div>
            <div style="font-size:${px(
              7.5
            )}px;font-weight:700;color:#475569;">${esc(candRole)}</div>
          </div>
          <div style="text-align:center;">
            ${renderSymbol(px(28), px(18))}
            <div style="font-size:${px(
              7
            )}px;font-weight:800;">${esc(symbolName)}</div>
          </div>
        </div>
        <div style="text-align:center;margin-bottom:${px(4)}px;">
          <span style="background:${solidBg};color:#fff;font-size:${px(
        9.5
      )}px;font-weight:800;padding:${px(2)}px ${px(
        10
      )}px;border-radius:999px;">ভোটার তথ্য স্লিপ</span>
        </div>
      `;
      break;

    // 5 SYMBOL-ONLY TEMPLATES (NO CANDIDATE PHOTO)
    case "symbol_center_royal":
      headerBlock = `
        <div style="text-align:center;margin-bottom:${px(5)}px;">
          <div style="font-size:${px(
            8.2
          )}px;font-weight:800;color:#475569;">${esc(cfg.headerTitle)}</div>
          <div style="margin:${px(4)}px auto;">${renderSymbol(
        px(46),
        px(30)
      )}</div>
          <div style="display:inline-block;background:${solidBg};color:#fff;font-size:${px(
        8
      )}px;font-weight:800;padding:${px(1.5)}px ${px(
        10
      )}px;border-radius:999px;margin-bottom:${px(4)}px;">${esc(
        symbolName
      )} মার্কায় ভোট দিন</div>
          <div style="background:${solidBg};color:#fff;font-size:${px(
        12.5
      )}px;font-weight:900;padding:${px(4)}px ${px(
        8
      )}px;border-radius:7px;">${esc(candName)}</div>
          <div style="font-size:${px(
            8
          )}px;font-weight:700;color:#334155;margin-top:3px;">${esc(
        candRole
      )}</div>
        </div>
        <div style="border-bottom:1.4px dashed #475569;margin:${px(4)}px 0;"></div>
        ${slipPillHeader}
      `;
      break;

    case "symbol_dual_corner":
      headerBlock = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:${px(
          6
        )}px;margin-bottom:${px(5)}px;">
          ${renderSymbol(px(32), px(20))}
          <div style="flex:1;text-align:center;">
            <div style="font-size:${px(
              7.5
            )}px;font-weight:700;color:#475569;">${esc(cfg.headerTitle)}</div>
            <div style="font-size:${px(
              11.5
            )}px;font-weight:900;color:#0f172a;margin-top:1px;">${esc(
        candName
      )}</div>
            <div style="font-size:${px(
              7.5
            )}px;font-weight:800;color:${darkInk};">${esc(
        symbolName
      )} মার্কা</div>
          </div>
          ${renderSymbol(px(32), px(20))}
        </div>
        <div style="background:${solidBg};color:#fff;text-align:center;font-size:${px(
        8
      )}px;font-weight:700;padding:${px(2.5)}px ${px(
        6
      )}px;border-radius:5px;margin-bottom:${px(5)}px;">${esc(
        sloganLine
      )}</div>
        ${slipPillHeader}
      `;
      break;

    case "symbol_receipt_clean":
      headerBlock = `
        <div style="display:flex;align-items:center;gap:${px(
          8
        )}px;border-bottom:1.4px dashed #475569;padding-bottom:${px(
        5
      )}px;margin-bottom:${px(5)}px;">
          <div style="text-align:center;">
            ${renderSymbol(px(40), px(25))}
            <div style="font-size:${px(
              7.5
            )}px;font-weight:800;color:#0f172a;margin-top:2px;">${esc(
        symbolName
      )}</div>
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:${px(
              11.5
            )}px;font-weight:900;color:#0f172a;">${esc(candName)}</div>
            <div style="font-size:${px(
              7.8
            )}px;font-weight:700;color:#475569;margin-top:2px;">${esc(
        candRole
      )}</div>
            <div style="font-size:${px(
              7.5
            )}px;font-weight:700;color:${darkInk};margin-top:2px;">${esc(
        sloganLine
      )}</div>
          </div>
        </div>
        ${slipPillHeader}
      `;
      break;

    case "symbol_official_box":
      headerBlock = `
        <div style="border:1.6px solid ${darkInk};border-radius:7px;padding:${px(
        5
      )}px;text-align:center;margin-bottom:${px(5)}px;">
          <div style="font-size:${px(
            9.5
          )}px;font-weight:900;color:${darkInk};">${esc(cfg.headerTitle)}</div>
          <div style="display:flex;align-items:center;justify-content:center;gap:${px(
            8
          )}px;margin:${px(4)}px 0;">
            ${renderSymbol(px(30), px(19))}
            <div style="text-align:left;">
              <div style="font-size:${px(
                11
              )}px;font-weight:900;color:#0f172a;">${esc(candName)}</div>
              <div style="font-size:${px(
                7.8
              )}px;font-weight:700;color:#475569;">প্রতীক: ${esc(
        symbolName
      )} • ${esc(candRole)}</div>
            </div>
          </div>
        </div>
        <div style="text-align:center;margin-bottom:${px(4)}px;">
          <span style="background:${solidBg};color:#fff;font-size:${px(
        9.5
      )}px;font-weight:800;padding:${px(2)}px ${px(
        10
      )}px;border-radius:999px;">ভোটার তথ্য স্লিপ</span>
        </div>
      `;
      break;

    case "symbol_ultra_fast":
      headerBlock = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:${px(
          5
        )}px;border-bottom:1.2px solid #0f172a;padding-bottom:${px(
        4
      )}px;margin-bottom:${px(4)}px;">
          <div style="display:flex;align-items:center;gap:${px(5)}px;">
            ${renderSymbol(px(26), px(16))}
            <div>
              <div style="font-size:${px(
                10
              )}px;font-weight:900;color:#0f172a;">${esc(candName)}</div>
              <div style="font-size:${px(
                7.2
              )}px;font-weight:700;color:#475569;">প্রতীক: ${esc(
        symbolName
      )}</div>
            </div>
          </div>
          <span style="background:${solidBg};color:#fff;font-size:${px(
        8
      )}px;font-weight:800;padding:${px(2)}px ${px(
        7
      )}px;border-radius:999px;">ভোটার স্লিপ</span>
        </div>
      `;
      break;
  }

  return `<div class="slip">${headerBlock}<div>${rowsHtml}</div>${footerCutHtml}</div>`;
}

export function printMultipleVoterSlips(
  voters: any[],
  size: "58mm" | "80mm" | "A4",
  customLayout?: Partial<PrintLayoutConfig>
) {
  if (!voters || voters.length === 0) return;

  const base = loadPrintLayoutFromStorage();
  const cfg: PrintLayoutConfig = {
    ...base,
    ...(customLayout || {}),
    visibleFields: {
      ...base.visibleFields,
      ...(customLayout?.visibleFields || {}),
    },
    fieldLabels: {
      ...base.fieldLabels,
      ...(customLayout?.fieldLabels || {}),
    },
  };

  const esc = (s: any) =>
    String(s ?? "").replace(/[&<>"']/g, (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c] as string)
    );

  const fontMeta = getFontStyleMeta(cfg.fontStyle);
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(cfg.accentColor)
    ? cfg.accentColor
    : "#2563eb";
  const scale = Math.min(1.4, Math.max(0.75, Number(cfg.fontScale) || 1));
  const wmOpacity = Math.min(
    0.35,
    Math.max(0.03, Number(cfg.watermarkOpacity) || 0.09)
  );

  const isTemplate = cfg.designerMode === "template";
  const isFreeform =
    !isTemplate &&
    cfg.designerMode === "freeform" &&
    Array.isArray(cfg.freeformLayers) &&
    cfg.freeformLayers.length > 0;

  const canvasWidthPx = size === "58mm" ? 260 : size === "80mm" ? 330 : 380;
  const canvasRatio = (cfg.canvasHeightPx || 540) / canvasWidthPx;
  const slipWidthMm = size === "58mm" ? 54 : size === "80mm" ? 76 : 170;
  const slipHeightMm = Math.round(slipWidthMm * canvasRatio);
  const sizeFactor = size === "58mm" ? 0.785 : size === "80mm" ? 0.87 : 1.69;

  let slipsHtml = "";

  if (isTemplate) {
    slipsHtml = voters
      .map((voter) =>
        renderTemplateSlipHtml(voter, cfg, size, esc, safeColor, scale)
      )
      .join("\n");
  } else if (isFreeform) {
    slipsHtml = voters
      .map((voter) => {
        const layersHtml = (cfg.freeformLayers || [])
          .filter((l) => l.visible)
          .map((layer, idx) => {
            const fSize = Math.max(7, Math.round(layer.fontSize * scale * sizeFactor));
            const baseStyle = `box-sizing:border-box;position:absolute;left:${layer.x}%;top:${layer.y}%;width:${layer.width}%;font-size:${fSize}px;font-weight:${layer.fontWeight};font-style:${
              layer.italic ? "italic" : "normal"
            };${layer.underline ? "text-decoration:underline;" : ""}${
              layer.letterSpacing ? `letter-spacing:${layer.letterSpacing}px;` : ""
            }text-align:${layer.align};color:${esc(
              layer.color
            )};background:${esc(layer.bgColor)};border:${layer.borderWidth}px solid ${esc(
              layer.borderColor
            )};border-radius:${layer.borderRadius}px;padding:${Math.round(
              layer.padding * sizeFactor
            )}px;opacity:${layer.opacity};transform:rotate(${
              layer.rotation
            }deg);${
              layer.shadow ? "box-shadow:0 3px 10px rgba(15,23,42,0.18);" : ""
            }z-index:${layer.type === "watermark" ? 0 : idx + 1};line-height:${
              layer.lineHeight ?? 1.25
            };`;

            if (layer.type === "divider") {
              return `<div style="${baseStyle}height:0;padding:0;border-bottom:${Math.max(
                1,
                layer.borderWidth
              )}px dashed ${esc(layer.borderColor || "#94a3b8")};border-top:none;border-left:none;border-right:none;"></div>`;
            }

            if (layer.type === "logo" || layer.type === "image") {
              const src = layer.imageUrl || (layer.type === "logo" ? cfg.logoUrl : "");
              if (!src) return "";
              const isSymbol = layer.id.includes("symbol");
              const innerRadius = Math.max(0, layer.borderRadius - layer.borderWidth);
              const imgStyle = isSymbol
                ? `width:100%;aspect-ratio:1/1;object-fit:contain;display:block;border-radius:${innerRadius}px;`
                : `width:100%;aspect-ratio:${
                    layer.borderRadius >= 900 ? "1/1" : "4/5"
                  };object-fit:cover;object-position:top;display:block;border-radius:${innerRadius}px;`;
              return `<div style="${baseStyle}"><img src="${esc(
                src
              )}" alt="" style="${imgStyle}" /></div>`;
            }

            if (layer.type === "watermark") {
              const wmImg = layer.imageUrl || cfg.watermarkImageUrl;
              const wmTxt = layer.text ?? cfg.watermarkText;
              return `<div style="${baseStyle}pointer-events:none;">${
                wmImg
                  ? `<img src="${esc(
                      wmImg
                    )}" alt="" style="max-height:${Math.round(
                      72 * sizeFactor
                    )}px;max-width:100%;object-fit:contain;margin:0 auto;display:block;" />`
                  : ""
              }${wmTxt ? `<span>${esc(wmTxt)}</span>` : ""}</div>`;
            }

            if (layer.type === "serial") {
              return `<div style="${baseStyle}">${esc(
                cfg.fieldLabels.serial_no || "ক্রমিক নং"
              )}: ${esc(voter?.serial_no || "-")}</div>`;
            }

            if (layer.type === "field" && layer.fieldKey) {
              const lbl = cfg.fieldLabels[layer.fieldKey] || layer.fieldKey;
              const val = voter?.[layer.fieldKey] ?? "-";
              return `<div style="${baseStyle}">${esc(lbl)}: <strong>${esc(
                val || "-"
              )}</strong></div>`;
            }

            if (layer.type === "fields_table") {
              const keys = cfg.fieldOrder.filter((k) =>
                k === "serial_no"
                  ? !!(cfg.visibleFields.serial_no || cfg.showSerialBadge)
                  : !!cfg.visibleFields[k]
              );
              if (cfg.showSerialBadge && !keys.includes("serial_no")) {
                keys.splice(1, 0, "serial_no");
              }
              const iconPx = Math.max(9, Math.round(11 * sizeFactor));
              const showIcons = cfg.showFieldIcons !== false;
              const rows = keys
                .map((k) => {
                  const lbl = cfg.fieldLabels[k] || k;
                  const val = voter?.[k] ?? "-";
                  const iconHtml = showIcons
                    ? `<span style="display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${getSlipFieldIconSvg(
                        k,
                        "#0f172a",
                        iconPx
                      )}</span>`
                    : "";
                  return `<div style="display:flex;align-items:flex-start;gap:${Math.round(
                    4 * sizeFactor
                  )}px;padding:${Math.round(
                    2 * sizeFactor
                  )}px 0;border-bottom:1px dotted #e2e8f0;"><span style="display:inline-flex;align-items:center;gap:${Math.round(
                    3 * sizeFactor
                  )}px;width:39%;flex-shrink:0;color:#475569;font-weight:600;line-height:1.25;">${iconHtml}<span>${esc(
                    lbl
                  )}</span></span><span style="font-weight:700;line-height:1.25;">:</span><span style="flex:1;font-weight:700;color:#0f172a;word-break:break-word;line-height:1.25;">${esc(
                    val || "-"
                  )}</span></div>`;
                })
                .join("");
              return `<div style="${baseStyle}">${rows}</div>`;
            }

            const rawText =
              layer.type === "header"
                ? layer.text ?? cfg.headerTitle
                : layer.type === "candidate"
                ? layer.text ?? cfg.candidateLine
                : layer.type === "slogan"
                ? layer.text ?? cfg.slogan
                : layer.type === "footer"
                ? layer.text ?? cfg.electionDateText
                : layer.text || "";

            const resolvedText = rawText
              .replace(/\{name\}/g, voter?.name || "-")
              .replace(/\{serial_no\}/g, voter?.serial_no || "-")
              .replace(/\{ward_name\}/g, voter?.ward_name || "-")
              .replace(/\{address_full\}/g, voter?.address_full || "-");

            return `<div style="${baseStyle}">${esc(resolvedText)}</div>`;
          })
          .join("");

        return `<div class="slip freeform-slip">${layersHtml}</div>`;
      })
      .join("\n");
  } else {
    const logoHtml =
      cfg.showLogo && cfg.logoUrl
        ? `<img src="${esc(cfg.logoUrl)}" alt="logo" class="logo" />`
        : "";

    const showWmText =
      cfg.showWatermark &&
      (cfg.watermarkMode === "text" || cfg.watermarkMode === "both") &&
      cfg.watermarkText;
    const showWmImg =
      cfg.showWatermark &&
      (cfg.watermarkMode === "image" || cfg.watermarkMode === "both") &&
      cfg.watermarkImageUrl;

    const watermarkHtml =
      showWmText || showWmImg
        ? `<div class="watermark">
            ${
              showWmImg
                ? `<img src="${esc(
                    cfg.watermarkImageUrl
                  )}" alt="watermark" class="wm-img" />`
                : ""
            }
            ${
              showWmText
                ? `<span class="wm-text">${esc(cfg.watermarkText)}</span>`
                : ""
            }
          </div>`
        : "";

    const headerSloganHtml =
      !cfg.showFooter && cfg.slogan
        ? `<div class="slogan">${esc(cfg.slogan)}</div>`
        : "";

    const footerHtml = cfg.showFooter
      ? `<div class="foot">
          ${cfg.slogan ? `<p>${esc(cfg.slogan)}</p>` : ""}
          <small>${esc(cfg.electionDateText)}</small>
        </div>`
      : "";

    slipsHtml = voters
      .map((voter) => {
        const rowsHtml = cfg.fieldOrder
          .filter((k) => k !== "serial_no" && cfg.visibleFields[k])
          .map((k) => {
            const label = cfg.fieldLabels[k] || k;
            const val = voter?.[k] ?? "-";
            return `<div class="row"><span>${esc(label)}</span><span>${esc(
              val || "-"
            )}</span></div>`;
          })
          .join("");

        const serialHtml =
          cfg.showSerialBadge && cfg.visibleFields.serial_no
            ? `<div class="serial">${esc(
                cfg.fieldLabels.serial_no || "ক্রমিক নং"
              )}: ${esc(voter.serial_no)}</div>`
            : "";

        return `<div class="slip">
  ${watermarkHtml}
  <div class="content">
    <div class="head">
      ${logoHtml}
      <h1>${esc(cfg.headerTitle)}</h1>
      <p>${esc(cfg.candidateLine)}</p>
      ${headerSloganHtml}
    </div>
    ${serialHtml}
    ${rowsHtml}
    ${footerHtml}
  </div>
</div>`;
      })
      .join("\n");
  }

  const html = `<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8" /><title>ভোটার স্লিপ (${
    voters.length
  })</title>
<link href="${fontMeta.googleHref}" rel="stylesheet">
<style>
@page { size: ${size === "A4" ? "A4" : `${size} auto`}; margin: ${
    size === "A4" ? "12mm" : "2mm"
  }; }
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}
@media print {
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
}
body { font-family: ${fontMeta.cssFamily}; color: #0f172a; background: #fff; }
.slip {
  position: relative;
  overflow: hidden;
  width: ${slipWidthMm}mm;
  margin: 0 auto 10px auto;
  padding: ${size === "A4" ? "20px" : "7px"};
  border: ${
    size === "A4"
      ? `2px ${cfg.borderStyle} ${safeColor}`
      : `1px ${cfg.borderStyle} #64748b`
  };
  border-radius: ${size === "A4" ? "12px" : "4px"};
  page-break-after: always;
  break-after: page;
}
.freeform-slip {
  height: ${slipHeightMm}mm;
  padding: 0;
  border: 2px ${cfg.borderStyle} ${
    size !== "A4" && cfg.templateId ? "#0f172a" : safeColor
  };
  border-radius: 12px;
}
.slip:last-child { page-break-after: auto; break-after: auto; margin-bottom: 0; }
.watermark {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  opacity: ${wmOpacity};
  transform: rotate(-22deg);
  pointer-events: none;
  user-select: none;
  z-index: 0;
}
.wm-text { font-size: ${
    size === "A4" ? "64px" : "28px"
  }; font-weight: 800; color: ${safeColor}; }
.wm-img { max-width: ${size === "A4" ? "65%" : "72%"}; max-height: ${
    size === "A4" ? "45%" : "55%"
  }; object-fit: contain; }
.content { position: relative; z-index: 1; }
.head { text-align: center; border-bottom: 1px dashed #94a3b8; padding-bottom: 6px; margin-bottom: 6px; }
.logo { max-height: ${
    size === "A4" ? "46px" : "24px"
  }; max-width: 100%; object-fit: contain; margin: 0 auto 4px; display: block; }
.head h1 { font-size: ${Math.round(
    (size === "A4" ? 19 : 12) * scale
  )}px; color: ${safeColor}; font-weight: 800; }
.head p { font-size: ${Math.round(
    (size === "A4" ? 12 : 9) * scale
  )}px; color: #475569; }
.slogan { font-size: ${Math.round(
    (size === "A4" ? 12 : 9) * scale
  )}px; color: ${safeColor}; font-weight: 700; margin-top: 2px; }
.row { display: flex; justify-content: space-between; font-size: ${Math.round(
    (size === "A4" ? 14 : 10) * scale
  )}px; padding: 3px 0; border-bottom: 1px dotted #e2e8f0; gap: 8px; }
.row span:first-child { color: #64748b; }
.row span:last-child { font-weight: 700; text-align: right; max-width: 68%; }
.serial { font-size: ${Math.round(
    (size === "A4" ? 22 : 15) * scale
  )}px; font-weight: 800; color: ${safeColor}; text-align: center; margin: 5px 0; }
.foot { text-align: center; margin-top: 7px; padding-top: 6px; border-top: 1px dashed #94a3b8; }
.foot p { font-size: ${Math.round(
    (size === "A4" ? 12.5 : 9.5) * scale
  )}px; font-weight: 700; }
.foot small { font-size: ${Math.round(
    (size === "A4" ? 11 : 8) * scale
  )}px; color: #475569; }
</style></head><body>
${slipsHtml}
</body></html>`;
  if (size !== "A4" && isThermalPrinterConnected()) {
    void printSlipsViaThermal(voters, size, cfg).then((ok) => {
      if (!ok) printHtmlDocument(html);
    });
    return;
  }
  printHtmlDocument(html);
}
