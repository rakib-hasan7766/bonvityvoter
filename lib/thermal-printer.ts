"use client";

import type { PrintLayoutConfig } from "./print-slip";
import {
  SlipTemplateId,
  getElectionSymbolSvg,
  getSlipFieldIconSvg,
} from "./slip-templates";
import { toBn } from "./voter-utils";

const PRINTER_SERVICES = [
  "000018f0-0000-1000-8000-00805f9b34fb",
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455",
  "0000ff00-0000-1000-8000-00805f9b34fb",
  "0000ae30-0000-1000-8000-00805f9b34fb",
  "0000fee7-0000-1000-8000-00805f9b34fb",
];

type ThermalState = {
  connected: boolean;
  connecting: boolean;
  printing: boolean;
  deviceName: string;
  error: string;
};

let activeDevice: any = null;
let activeCharacteristic: any = null;
let currentState: ThermalState = {
  connected: false,
  connecting: false,
  printing: false,
  deviceName: "",
  error: "",
};

const listeners = new Set<(s: ThermalState) => void>();

function notify(patch: Partial<ThermalState>) {
  currentState = { ...currentState, ...patch };
  listeners.forEach((fn) => fn(currentState));
}

export function subscribeThermalState(fn: (s: ThermalState) => void) {
  listeners.add(fn);
  fn(currentState);
  return () => {
    listeners.delete(fn);
  };
}

export function getThermalState(): ThermalState {
  return currentState;
}

export function isThermalPrinterConnected(): boolean {
  return Boolean(
    currentState.connected &&
      activeDevice?.gatt?.connected &&
      activeCharacteristic
  );
}

export function isWebBluetoothSupported(): boolean {
  return typeof navigator !== "undefined" && Boolean((navigator as any).bluetooth);
}

export async function connectThermalPrinter(): Promise<boolean> {
  if (!isWebBluetoothSupported()) {
    notify({
      error:
        "এই ব্রাউজারে Bluetooth সাপোর্ট নেই। অনুগ্রহ করে Android বা Desktop Chrome/Edge ব্যবহার করুন।",
    });
    return false;
  }

  notify({ connecting: true, error: "" });
  try {
    const bt = (navigator as any).bluetooth;
    const device = await bt.requestDevice({
      acceptAllDevices: true,
      optionalServices: PRINTER_SERVICES,
    });

    if (!device || !device.gatt) {
      notify({ connecting: false, error: "প্রিন্টার পাওয়া যায়নি।" });
      return false;
    }

    device.addEventListener("gattserverdisconnected", () => {
      activeCharacteristic = null;
      notify({ connected: false, connecting: false, deviceName: "" });
    });

    const server = await device.gatt.connect();
    const services = await server.getPrimaryServices();

    let foundChar: any = null;
    for (const service of services) {
      try {
        const chars = await service.getCharacteristics();
        for (const ch of chars) {
          if (ch.properties?.writeWithoutResponse || ch.properties?.write) {
            foundChar = ch;
            break;
          }
        }
        if (foundChar) break;
      } catch {
        // Skip unreadable service
      }
    }

    if (!foundChar) {
      try {
        device.gatt.disconnect();
      } catch {}
      notify({
        connecting: false,
        connected: false,
        error: "এই ডিভাইসে প্রিন্ট করার উপযোগী চ্যানেল পাওয়া যায়নি।",
      });
      return false;
    }

    activeDevice = device;
    activeCharacteristic = foundChar;
    notify({
      connected: true,
      connecting: false,
      deviceName: device.name || "Thermal Printer",
      error: "",
    });
    return true;
  } catch (err: any) {
    const msg = String(err?.message || err || "");
    if (msg.toLowerCase().includes("cancel")) {
      notify({ connecting: false, error: "" });
    } else {
      notify({
        connecting: false,
        connected: false,
        error: "প্রিন্টার কানেক্ট করা যায়নি। Bluetooth চালু আছে কিনা দেখুন।",
      });
    }
    return false;
  }
}

export function disconnectThermalPrinter() {
  try {
    if (activeDevice?.gatt?.connected) {
      activeDevice.gatt.disconnect();
    }
  } catch {}
  activeDevice = null;
  activeCharacteristic = null;
  notify({ connected: false, connecting: false, deviceName: "", error: "" });
}

async function writeBleBytes(data: Uint8Array) {
  if (!activeCharacteristic) throw new Error("Printer not connected");
  const chunkSize = 160;
  const useWithoutResponse = Boolean(
    activeCharacteristic.properties?.writeWithoutResponse
  );

  for (let i = 0; i < data.length; i += chunkSize) {
    const slice = data.slice(i, i + chunkSize);
    if (useWithoutResponse) {
      await activeCharacteristic.writeValueWithoutResponse(slice);
    } else {
      await activeCharacteristic.writeValue(slice);
    }
    await new Promise((r) => setTimeout(r, 22));
  }
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function drawDitheredImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  round = false
) {
  const off = document.createElement("canvas");
  off.width = dw;
  off.height = dh;
  const octx = off.getContext("2d")!;
  octx.fillStyle = "#ffffff";
  octx.fillRect(0, 0, dw, dh);

  // Cover-fit (top-aligned for portraits)
  const scale = Math.max(dw / img.width, dh / img.height);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = Math.max(0, (img.width - sw) / 2);
  const sy = Math.max(0, (img.height - sh) * 0.15);
  octx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);

  const imgData = octx.getImageData(0, 0, dw, dh);
  const d = imgData.data;
  const gray = new Float32Array(dw * dh);
  for (let i = 0; i < dw * dh; i++) {
    const lum =
      0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    // Boost contrast slightly for thermal clarity
    const boosted = Math.min(255, Math.max(0, (lum - 128) * 1.25 + 128));
    gray[i] = boosted;
  }

  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const idx = y * dw + x;
      const oldVal = gray[idx];
      const newVal = oldVal < 128 ? 0 : 255;
      const err = oldVal - newVal;
      d[idx * 4] = newVal;
      d[idx * 4 + 1] = newVal;
      d[idx * 4 + 2] = newVal;
      d[idx * 4 + 3] = 255;
      if (x + 1 < dw) gray[idx + 1] += (err * 7) / 16;
      if (y + 1 < dh) {
        if (x > 0) gray[(y + 1) * dw + (x - 1)] += (err * 3) / 16;
        gray[(y + 1) * dw + x] += (err * 5) / 16;
        if (x + 1 < dw) gray[(y + 1) * dw + (x + 1)] += (err * 1) / 16;
      }
    }
  }
  octx.putImageData(imgData, 0, 0);

  ctx.save();
  if (round) {
    ctx.beginPath();
    ctx.arc(dx + dw / 2, dy + dh / 2, Math.min(dw, dh) / 2, 0, Math.PI * 2);
    ctx.clip();
  }
  ctx.drawImage(off, dx, dy);
  ctx.restore();

  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 2;
  if (round) {
    ctx.beginPath();
    ctx.arc(dx + dw / 2, dy + dh / 2, Math.min(dw, dh) / 2, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeRect(dx, dy, dw, dh);
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawThermalBanner(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  font: string,
  radius = 8
) {
  ctx.fillStyle = "#000000";
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + w / 2, y + h / 2 + 1, w - 16);
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#000000";
}

function drawDashedLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number
) {
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#000000";
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

async function renderTemplateToThermalCanvas(
  voter: any,
  size: "58mm" | "80mm",
  cfg: PrintLayoutConfig
): Promise<HTMLCanvasElement> {
  const width = size === "58mm" ? 384 : 576;
  const pad = size === "58mm" ? 12 : 18;
  const innerW = width - pad * 2;
  const k = size === "58mm" ? 1 : 1.42;
  const scale = Math.min(1.35, Math.max(0.8, Number(cfg.fontScale) || 1));
  const f = (n: number) => Math.round(n * k * scale);
  const fontFamily = "'Hind Siliguri', 'Noto Sans Bengali', sans-serif";

  const tplId: SlipTemplateId = cfg.templateId || "photo_thermal_classic";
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

  const symbolSrc =
    cfg.symbolImageUrl ||
    svgToDataUrl(getElectionSymbolSvg(cfg.symbolId, "#000000", 96));

  const [photoImg, symbolImg] = await Promise.all([
    cfg.candidatePhotoUrl ? loadCanvasImage(cfg.candidatePhotoUrl) : Promise.resolve(null),
    loadCanvasImage(symbolSrc),
  ]);

  const drawSymbolBox = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    boxSize: number
  ) => {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, boxSize / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (symbolImg) {
      const iSize = Math.round(boxSize * 0.66);
      ctx.drawImage(symbolImg, cx - iSize / 2, cy - iSize / 2, iSize, iSize);
    }
  };

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = 1500;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#000000";

  let y = pad + 4;

  const drawSlipPill = () => {
    const miniSize = Math.round(34 * k);
    drawSymbolBox(ctx, pad + miniSize / 2 + 6, y + miniSize / 2, miniSize);
    const pillX = pad + miniSize + 14;
    const pillW = innerW - miniSize - 18;
    const pillH = Math.round(28 * k);
    drawThermalBanner(
      ctx,
      "ভোটার তথ্য স্লিপ",
      pillX,
      y + 2,
      pillW,
      pillH,
      `800 ${f(16)}px ${fontFamily}`,
      14
    );
    y += pillH + Math.round(14 * k);
    ctx.font = `600 ${f(11)}px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#000000";
    ctx.fillText(
      "নির্বাচন কমিশনের তথ্য অনুযায়ী যাচাই করুন",
      pillX + pillW / 2,
      y
    );
    y += Math.round(12 * k);
  };

  switch (tplId) {
    case "photo_thermal_classic": {
      const photoW = Math.round(96 * k);
      const photoH = Math.round(112 * k);
      const photoX = Math.round((width - photoW) / 2);
      const sideW = photoX - pad - 8;

      // Left slogan
      ctx.font = `700 ${f(12)}px ${fontFamily}`;
      ctx.textAlign = "left";
      const lLines = wrapCanvasText(ctx, leftSlogan, sideW);
      let ly = y + Math.round(20 * k);
      for (const ln of lLines.slice(0, 4)) {
        ctx.fillText(ln, pad, ly);
        ly += f(15);
      }

      // Center photo
      if (photoImg) {
        drawDitheredImage(ctx, photoImg, photoX, y, photoW, photoH, false);
      } else {
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 2;
        ctx.strokeRect(photoX, y, photoW, photoH);
        ctx.font = `700 ${f(11)}px ${fontFamily}`;
        ctx.textAlign = "center";
        ctx.fillText("প্রার্থীর ছবি", photoX + photoW / 2, y + photoH / 2);
      }

      // Right badge + circle symbol + vote pill
      const rx = photoX + photoW + 8;
      const rw = width - pad - rx;
      drawThermalBanner(
        ctx,
        rightBadge.slice(0, 26),
        rx,
        y + 2,
        rw,
        Math.round(26 * k),
        `700 ${f(10)}px ${fontFamily}`,
        6
      );
      const symBox = Math.round(54 * k);
      drawSymbolBox(ctx, rx + rw / 2, y + Math.round(60 * k), symBox);
      drawThermalBanner(
        ctx,
        `${symbolName} মার্কায় ভোট দিন`,
        rx,
        y + Math.round(92 * k),
        rw,
        Math.round(20 * k),
        `800 ${f(10)}px ${fontFamily}`,
        10
      );

      y += photoH + Math.round(8 * k);
      drawThermalBanner(
        ctx,
        candName,
        pad,
        y,
        innerW,
        Math.round(32 * k),
        `800 ${f(20)}px ${fontFamily}`,
        8
      );
      y += Math.round(32 * k) + Math.round(16 * k);
      ctx.font = `700 ${f(13)}px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(candRole, width / 2, y, innerW);
      y += Math.round(8 * k);
      drawThermalBanner(
        ctx,
        sloganLine,
        pad,
        y,
        innerW,
        Math.round(22 * k),
        `700 ${f(12)}px ${fontFamily}`,
        5
      );
      y += Math.round(28 * k);
      drawDashedLine(ctx, pad, width - pad, y);
      y += Math.round(8 * k);
      drawSlipPill();
      break;
    }

    case "photo_modern_split":
    case "photo_top_ribbon":
    case "photo_compact_receipt": {
      const isCompact = tplId === "photo_compact_receipt";
      const photoW = Math.round((isCompact ? 62 : 84) * k);
      const photoH = Math.round((isCompact ? 72 : 98) * k);
      if (tplId === "photo_top_ribbon") {
        drawThermalBanner(
          ctx,
          cfg.headerTitle || "৫ নং খরনা ইউনিয়ন পরিষদ নির্বাচন",
          pad,
          y,
          innerW,
          Math.round(26 * k),
          `800 ${f(13)}px ${fontFamily}`,
          6
        );
        y += Math.round(32 * k);
      }
      if (photoImg) {
        drawDitheredImage(ctx, photoImg, pad, y, photoW, photoH, false);
      } else {
        ctx.strokeRect(pad, y, photoW, photoH);
      }
      const symSize = Math.round((isCompact ? 46 : 56) * k);
      drawSymbolBox(
        ctx,
        width - pad - symSize / 2,
        y + symSize / 2 + 4,
        symSize
      );
      const textX = pad + photoW + 10;
      const textW = width - pad - symSize - 10 - textX;
      ctx.font = `800 ${f(17)}px ${fontFamily}`;
      ctx.textAlign = "left";
      const nameLines = wrapCanvasText(ctx, candName, textW);
      let ty = y + Math.round(22 * k);
      for (const ln of nameLines.slice(0, 2)) {
        ctx.fillText(ln, textX, ty);
        ty += f(20);
      }
      ctx.font = `600 ${f(12)}px ${fontFamily}`;
      for (const ln of wrapCanvasText(ctx, candRole, textW).slice(0, 2)) {
        ctx.fillText(ln, textX, ty);
        ty += f(15);
      }
      drawThermalBanner(
        ctx,
        `প্রতীক: ${symbolName}`,
        textX,
        ty - 4,
        Math.min(textW, Math.round(130 * k)),
        Math.round(20 * k),
        `800 ${f(11)}px ${fontFamily}`,
        10
      );
      y += Math.max(photoH, symSize + 10) + Math.round(8 * k);
      drawDashedLine(ctx, pad, width - pad, y);
      y += Math.round(8 * k);
      drawSlipPill();
      break;
    }

    case "photo_double_frame": {
      const boxH = Math.round(136 * k);
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(pad, y, innerW, boxH);
      const pSize = Math.round(68 * k);
      if (photoImg) {
        drawDitheredImage(
          ctx,
          photoImg,
          width / 2 - pSize - 12,
          y + 10,
          pSize,
          pSize,
          true
        );
      } else {
        ctx.beginPath();
        ctx.arc(width / 2 - pSize / 2 - 12, y + 10 + pSize / 2, pSize / 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawSymbolBox(ctx, width / 2 + pSize / 2 + 12, y + 10 + pSize / 2, pSize);
      drawThermalBanner(
        ctx,
        candName,
        pad + 8,
        y + pSize + 18,
        innerW - 16,
        Math.round(28 * k),
        `800 ${f(17)}px ${fontFamily}`,
        6
      );
      ctx.font = `700 ${f(11)}px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(candRole, width / 2, y + boxH - 6, innerW - 12);
      y += boxH + Math.round(8 * k);
      drawSlipPill();
      break;
    }

    // 5 SYMBOL-ONLY TEMPLATES
    case "symbol_center_royal": {
      const symSize = Math.round(74 * k);
      drawSymbolBox(ctx, width / 2, y + symSize / 2 + 4, symSize);
      y += symSize + Math.round(10 * k);
      drawThermalBanner(
        ctx,
        `${symbolName} মার্কায় ভোট দিন`,
        width / 2 - Math.round(90 * k),
        y,
        Math.round(180 * k),
        Math.round(22 * k),
        `800 ${f(12)}px ${fontFamily}`,
        11
      );
      y += Math.round(28 * k);
      drawThermalBanner(
        ctx,
        candName,
        pad,
        y,
        innerW,
        Math.round(32 * k),
        `800 ${f(19)}px ${fontFamily}`,
        7
      );
      y += Math.round(32 * k) + Math.round(15 * k);
      ctx.font = `700 ${f(12)}px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(candRole, width / 2, y, innerW);
      y += Math.round(10 * k);
      drawDashedLine(ctx, pad, width - pad, y);
      y += Math.round(8 * k);
      drawSlipPill();
      break;
    }

    case "symbol_dual_corner": {
      const symSize = Math.round(52 * k);
      drawSymbolBox(ctx, pad + symSize / 2, y + symSize / 2, symSize);
      drawSymbolBox(ctx, width - pad - symSize / 2, y + symSize / 2, symSize);
      ctx.font = `800 ${f(17)}px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillText(candName, width / 2, y + Math.round(24 * k), innerW - symSize * 2 - 16);
      ctx.font = `700 ${f(12)}px ${fontFamily}`;
      ctx.fillText(`${symbolName} মার্কা`, width / 2, y + Math.round(44 * k));
      y += symSize + Math.round(10 * k);
      drawThermalBanner(
        ctx,
        sloganLine,
        pad,
        y,
        innerW,
        Math.round(22 * k),
        `700 ${f(12)}px ${fontFamily}`,
        5
      );
      y += Math.round(28 * k);
      drawSlipPill();
      break;
    }

    case "symbol_receipt_clean":
    case "symbol_official_box":
    case "symbol_ultra_fast":
    default: {
      const isUltra = tplId === "symbol_ultra_fast";
      const symSize = Math.round((isUltra ? 46 : 62) * k);
      drawSymbolBox(ctx, pad + symSize / 2 + 2, y + symSize / 2 + 2, symSize);
      const tx = pad + symSize + 12;
      const tw = width - pad - tx;
      ctx.font = `800 ${f(isUltra ? 16 : 18)}px ${fontFamily}`;
      ctx.textAlign = "left";
      ctx.fillText(candName, tx, y + Math.round(22 * k), tw);
      ctx.font = `700 ${f(12)}px ${fontFamily}`;
      ctx.fillText(`প্রতীক: ${symbolName}`, tx, y + Math.round(40 * k), tw);
      if (!isUltra) {
        ctx.font = `600 ${f(11)}px ${fontFamily}`;
        ctx.fillText(candRole, tx, y + Math.round(56 * k), tw);
      }
      y += symSize + Math.round(10 * k);
      drawDashedLine(ctx, pad, width - pad, y);
      y += Math.round(8 * k);
      if (!isUltra) drawSlipPill();
      break;
    }
  }

  // Voter Field Rows with Crisp Icons
  const dobVal = voter.birth_date || "-";
  const fieldValues: Record<string, string> = {
    serial_no: toBn(voter.serial_no),
    name: String(voter.name || "-"),
    father_husband_name: String(voter.father_husband_name || "-"),
    mother_name: String(voter.mother_name || "-"),
    occupation: String(voter.occupation || "-"),
    birth_date: String(dobVal),
    ward_name: voter.ward_name ? `${voter.ward_name} পাড়া` : "-",
    address_full: String(voter.address_full || "-"),
  };

  const orderedKeys = (cfg.fieldOrder || []).filter(
    (key) => cfg.visibleFields[key]
  );
  if (
    cfg.showSerialBadge &&
    cfg.visibleFields.serial_no !== false &&
    !orderedKeys.includes("serial_no")
  ) {
    orderedKeys.splice(1, 0, "serial_no");
  }

  const iconImgs = showIcons
    ? await Promise.all(
        orderedKeys.map((key) =>
          loadCanvasImage(svgToDataUrl(getSlipFieldIconSvg(key, "#000000", 28)))
        )
      )
    : [];

  const iconSize = showIcons ? Math.round(17 * k) : 0;
  const labelX = pad + (showIcons ? iconSize + 7 : 2);
  const colonX = pad + Math.round(innerW * 0.43);
  const valX = colonX + 10;
  const valMaxW = width - pad - valX;

  ctx.textBaseline = "middle";
  for (let i = 0; i < orderedKeys.length; i++) {
    const key = orderedKeys[i];
    const label = cfg.fieldLabels[key] || key;
    const val = fieldValues[key] || "-";

    ctx.font = `700 ${f(14)}px ${fontFamily}`;
    const valLines = wrapCanvasText(ctx, val, valMaxW);
    const rowCenterY = y + Math.round(14 * k);

    if (showIcons && iconImgs[i]) {
      ctx.drawImage(
        iconImgs[i]!,
        pad,
        rowCenterY - Math.round(iconSize / 2),
        iconSize,
        iconSize
      );
    }

    ctx.font = `600 ${f(13)}px ${fontFamily}`;
    ctx.textAlign = "left";
    ctx.fillText(label, labelX, rowCenterY, colonX - labelX - 4);
    ctx.fillText(":", colonX, rowCenterY);

    ctx.font = `700 ${f(14)}px ${fontFamily}`;
    let vy = rowCenterY;
    for (let li = 0; li < valLines.length; li++) {
      ctx.fillText(valLines[li], valX, vy, valMaxW);
      if (li + 1 < valLines.length) vy += f(17);
    }

    y = vy + Math.round(14 * k);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();
  }
  ctx.textBaseline = "alphabetic";

  // Footer cut line
  if (cfg.showFooter) {
    y += Math.round(12 * k);
    drawDashedLine(ctx, pad, width - pad, y);
    y += Math.round(16 * k);
    ctx.font = `700 ${f(12)}px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.fillText(`— ${footerText} —`, width / 2, y, innerW);
  }

  y += pad + 18;
  const finalCanvas = document.createElement("canvas");
  finalCanvas.width = width;
  finalCanvas.height = Math.min(canvas.height, Math.ceil(y));
  const fctx = finalCanvas.getContext("2d")!;
  fctx.fillStyle = "#ffffff";
  fctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);
  fctx.drawImage(canvas, 0, 0);
  return finalCanvas;
}

async function renderVoterSlipToCanvas(
  voter: any,
  size: "58mm" | "80mm",
  cfg: PrintLayoutConfig
): Promise<HTMLCanvasElement> {
  if (cfg.designerMode === "template") {
    return renderTemplateToThermalCanvas(voter, size, cfg);
  }

  const width = size === "58mm" ? 384 : 576;
  const pad = size === "58mm" ? 14 : 20;
  const innerW = width - pad * 2;
  const scale = Math.min(1.35, Math.max(0.8, Number(cfg.fontScale) || 1));
  const fBase = Math.round((size === "58mm" ? 19 : 23) * scale);
  const fSmall = Math.round((size === "58mm" ? 16 : 19) * scale);
  const fHead = Math.round((size === "58mm" ? 23 : 28) * scale);
  const fSerial = Math.round((size === "58mm" ? 28 : 34) * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#000000";

  const fontFamily = "'Hind Siliguri', 'Noto Sans Bengali', sans-serif";
  let y = pad + 6;

  // Header title
  if (cfg.headerTitle) {
    ctx.font = `700 ${fHead}px ${fontFamily}`;
    ctx.textAlign = "center";
    const lines = wrapCanvasText(ctx, cfg.headerTitle, innerW);
    for (const ln of lines) {
      y += fHead + 4;
      ctx.fillText(ln, width / 2, y);
    }
  }

  if (cfg.candidateLine) {
    ctx.font = `500 ${fSmall}px ${fontFamily}`;
    ctx.textAlign = "center";
    const lines = wrapCanvasText(ctx, cfg.candidateLine, innerW);
    for (const ln of lines) {
      y += fSmall + 4;
      ctx.fillText(ln, width / 2, y);
    }
  }

  if (cfg.slogan) {
    ctx.font = `700 ${fSmall}px ${fontFamily}`;
    ctx.textAlign = "center";
    const lines = wrapCanvasText(ctx, cfg.slogan, innerW);
    for (const ln of lines) {
      y += fSmall + 4;
      ctx.fillText(ln, width / 2, y);
    }
  }

  // Dashed divider
  y += 12;
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#000000";
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(width - pad, y);
  ctx.stroke();
  ctx.setLineDash([]);
  y += 10;

  // Serial No
  if (cfg.showSerialBadge && cfg.visibleFields.serial_no !== false) {
    ctx.font = `800 ${fSerial}px ${fontFamily}`;
    ctx.textAlign = "center";
    y += fSerial + 2;
    ctx.fillText(
      `${cfg.fieldLabels.serial_no || "ক্রমিক নং"}: #${toBn(voter.serial_no)}`,
      width / 2,
      y
    );
    y += 10;
  }

  const dobVal = voter.birth_date || "-";
  const fieldValues: Record<string, string> = {
    serial_no: `#${toBn(voter.serial_no)}`,
    name: String(voter.name || "-"),
    father_husband_name: String(voter.father_husband_name || "-"),
    mother_name: String(voter.mother_name || "-"),
    occupation: String(voter.occupation || "-"),
    birth_date: String(dobVal),
    ward_name: voter.ward_name ? `${voter.ward_name} পাড়া` : "-",
    address_full: String(voter.address_full || "-"),
  };

  const rows: [string, string][] = [];
  const order = Array.isArray(cfg.fieldOrder) ? cfg.fieldOrder : [];
  for (const key of order) {
    if (key === "serial_no" && cfg.showSerialBadge) continue;
    if (!cfg.visibleFields[key]) continue;
    rows.push([cfg.fieldLabels[key] || key, fieldValues[key] || "-"]);
  }

  for (const [label, val] of rows) {
    ctx.font = `600 ${fSmall}px ${fontFamily}`;
    ctx.textAlign = "left";
    const labelText = `${label}: `;
    const labelW = ctx.measureText(labelText).width;
    const valMaxW = Math.max(120, innerW - labelW - 6);
    ctx.font = `700 ${fBase}px ${fontFamily}`;
    const valLines = wrapCanvasText(ctx, val, valMaxW);

    y += fBase + 6;
    ctx.font = `600 ${fSmall}px ${fontFamily}`;
    ctx.textAlign = "left";
    ctx.fillText(labelText, pad, y);

    ctx.font = `700 ${fBase}px ${fontFamily}`;
    ctx.textAlign = "right";
    ctx.fillText(valLines[0] || "-", width - pad, y);

    for (let li = 1; li < valLines.length; li++) {
      y += fBase + 4;
      ctx.fillText(valLines[li], width - pad, y);
    }

    y += 8;
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();
  }

  // Footer
  if (cfg.showFooter) {
    y += 12;
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#000000";
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();
    ctx.setLineDash([]);

    if (cfg.electionDateText) {
      ctx.font = `700 ${fSmall}px ${fontFamily}`;
      ctx.textAlign = "center";
      const lines = wrapCanvasText(ctx, cfg.electionDateText, innerW);
      for (const ln of lines) {
        y += fSmall + 5;
        ctx.fillText(ln, width / 2, y);
      }
    }
    if (cfg.candidateLine) {
      ctx.font = `500 ${Math.max(13, fSmall - 2)}px ${fontFamily}`;
      ctx.textAlign = "center";
      const lines = wrapCanvasText(ctx, cfg.candidateLine, innerW);
      for (const ln of lines) {
        y += fSmall + 3;
        ctx.fillText(ln, width / 2, y);
      }
    }
  }

  y += pad + 18;

  // Crop to exact height
  const finalCanvas = document.createElement("canvas");
  finalCanvas.width = width;
  finalCanvas.height = Math.min(canvas.height, Math.ceil(y));
  const fctx = finalCanvas.getContext("2d")!;
  fctx.fillStyle = "#ffffff";
  fctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);
  fctx.drawImage(canvas, 0, 0);
  return finalCanvas;
}

function canvasToEscPosRaster(canvas: HTMLCanvasElement): Uint8Array {
  const width = canvas.width;
  const height = canvas.height;
  const bytesPerRow = Math.ceil(width / 8);
  const ctx = canvas.getContext("2d")!;
  const imgData = ctx.getImageData(0, 0, width, height).data;

  const xL = bytesPerRow & 0xff;
  const xH = (bytesPerRow >> 8) & 0xff;

  const chunks: number[] = [];
  // ESC @ (Initialize printer)
  chunks.push(0x1b, 0x40);

  // Send in bands of up to 120 rows so printer buffer stays happy
  const bandHeight = 120;
  for (let startY = 0; startY < height; startY += bandHeight) {
    const h = Math.min(bandHeight, height - startY);
    const yL = h & 0xff;
    const yH = (h >> 8) & 0xff;
    // GS v 0 m xL xH yL yH
    chunks.push(0x1d, 0x76, 0x30, 0x00, xL, xH, yL, yH);

    for (let y = startY; y < startY + h; y++) {
      for (let bx = 0; bx < bytesPerRow; bx++) {
        let byte = 0;
        for (let bit = 0; bit < 8; bit++) {
          const x = bx * 8 + bit;
          if (x < width) {
            const idx = (y * width + x) * 4;
            const lum =
              0.299 * imgData[idx] +
              0.587 * imgData[idx + 1] +
              0.114 * imgData[idx + 2];
            if (lum < 165) {
              byte |= 1 << (7 - bit);
            }
          }
        }
        chunks.push(byte);
      }
    }
  }

  // Feed 3 lines & partial cut (ignored if no cutter)
  chunks.push(0x1b, 0x64, 0x03);
  chunks.push(0x1d, 0x56, 0x42, 0x00);

  return new Uint8Array(chunks);
}

export async function printSlipsViaThermal(
  voters: any[],
  size: "58mm" | "80mm",
  cfg: PrintLayoutConfig
): Promise<boolean> {
  if (!isThermalPrinterConnected()) return false;
  notify({ printing: true, error: "" });
  try {
    if (typeof document !== "undefined" && document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 400)),
      ]);
    }
    for (const v of voters) {
      const canvas = await renderVoterSlipToCanvas(v, size, cfg);
      const escpos = canvasToEscPosRaster(canvas);
      await writeBleBytes(escpos);
    }
    notify({ printing: false });
    return true;
  } catch (err) {
    notify({
      printing: false,
      error: "থার্মাল প্রিন্টারে পাঠানো যায়নি। কানেকশন চেক করুন।",
    });
    return false;
  }
}

export async function printThermalTestPage(): Promise<boolean> {
  if (!isThermalPrinterConnected()) return false;
  notify({ printing: true, error: "" });
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 170;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#000000";
    ctx.textAlign = "center";
    ctx.font = "700 24px 'Hind Siliguri', sans-serif";
    ctx.fillText("বনভেটি ভোটার পোর্টাল", 192, 46);
    ctx.font = "600 18px 'Hind Siliguri', sans-serif";
    ctx.fillText("থার্মাল প্রিন্টার কানেকশন সফল ✓", 192, 86);
    ctx.font = "500 15px 'Hind Siliguri', sans-serif";
    ctx.fillText(new Date().toLocaleString("bn-BD"), 192, 122);

    const escpos = canvasToEscPosRaster(canvas);
    await writeBleBytes(escpos);
    notify({ printing: false });
    return true;
  } catch {
    notify({
      printing: false,
      error: "টেস্ট প্রিন্ট করা যায়নি।",
    });
    return false;
  }
}
