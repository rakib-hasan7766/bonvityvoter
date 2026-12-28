"use client";

import type { PrintLayoutConfig } from "./print-slip";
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

function renderVoterSlipToCanvas(
  voter: any,
  size: "58mm" | "80mm",
  cfg: PrintLayoutConfig
): HTMLCanvasElement {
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
      const canvas = renderVoterSlipToCanvas(v, size, cfg);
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
