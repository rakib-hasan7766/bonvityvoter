"use client";

import { useEffect, useRef } from "react";

interface CartoonCanvasProps {
  sceneIndex: number;
  playing: boolean;
}

const W = 960;
const H = 360;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  alpha = 0.9
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.arc(24, -6, 26, 0, Math.PI * 2);
  ctx.arc(52, 0, 20, 0, Math.PI * 2);
  ctx.arc(26, 8, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  sway = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Trunk
  ctx.fillStyle = "#78350f";
  drawRoundedRect(ctx, -7, -42, 14, 44, 4);
  ctx.fill();
  // Canopy
  ctx.save();
  ctx.rotate(sway);
  ctx.fillStyle = "#16a34a";
  ctx.beginPath();
  ctx.arc(0, -64, 30, 0, Math.PI * 2);
  ctx.arc(-20, -48, 22, 0, Math.PI * 2);
  ctx.arc(20, -48, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.arc(-6, -68, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawCottage(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  wallColor = "#fef3c7",
  roofColor = "#dc2626"
) {
  ctx.save();
  ctx.translate(x, y);
  // Body
  ctx.fillStyle = wallColor;
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, -45, -56, 90, 56, 4);
  ctx.fill();
  ctx.stroke();
  // Roof
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(-55, -54);
  ctx.lineTo(0, -92);
  ctx.lineTo(55, -54);
  ctx.closePath();
  ctx.fill();
  // Door & window
  ctx.fillStyle = "#92400e";
  drawRoundedRect(ctx, -10, -34, 20, 34, 3);
  ctx.fill();
  ctx.fillStyle = "#38bdf8";
  drawRoundedRect(ctx, 18, -42, 16, 16, 2);
  ctx.fill();
  ctx.restore();
}

function drawCartoonPerson(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: {
    shirt: string;
    pants: string;
    skin?: string;
    hair?: string;
    isFemale?: boolean;
    isDoctor?: boolean;
    hasBackpack?: boolean;
    walkPhase?: number;
    scale?: number;
    flip?: boolean;
  }
) {
  const {
    shirt,
    pants,
    skin = "#f5c6a5",
    hair = "#1e293b",
    isFemale = false,
    isDoctor = false,
    hasBackpack = false,
    walkPhase = 0,
    scale = 1,
    flip = false,
  } = opts;

  const legSwing = Math.sin(walkPhase) * 10;
  const armSwing = Math.cos(walkPhase) * 9;
  const bob = Math.abs(Math.sin(walkPhase)) * 3;

  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(flip ? -scale : scale, scale);

  // Backpack
  if (hasBackpack) {
    ctx.fillStyle = "#f59e0b";
    drawRoundedRect(ctx, -18, -56, 12, 22, 4);
    ctx.fill();
  }

  // Legs
  ctx.strokeStyle = pants;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-5, -24);
  ctx.lineTo(-5 + legSwing, 0);
  ctx.moveTo(5, -24);
  ctx.lineTo(5 - legSwing, 0);
  ctx.stroke();

  // Shoes
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.ellipse(-5 + legSwing, 1, 6, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(5 - legSwing, 1, 6, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Torso / Dress
  ctx.fillStyle = isDoctor ? "#ffffff" : shirt;
  if (isFemale) {
    ctx.beginPath();
    ctx.moveTo(-11, -56);
    ctx.lineTo(11, -56);
    ctx.lineTo(16, -20);
    ctx.lineTo(-16, -20);
    ctx.closePath();
    ctx.fill();
    // Dupatta / scarf accent
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-9, -55);
    ctx.quadraticCurveTo(0, -40, 11, -30);
    ctx.stroke();
  } else {
    drawRoundedRect(ctx, -12, -56, 24, 34, 6);
    ctx.fill();
    if (isDoctor) {
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Stethoscope
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -52, 8, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }

  // Arms
  ctx.strokeStyle = isDoctor ? "#e2e8f0" : shirt;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-10, -52);
  ctx.lineTo(-14 - armSwing * 0.6, -32);
  ctx.moveTo(10, -52);
  ctx.lineTo(14 + armSwing * 0.6, -32);
  ctx.stroke();

  // Head
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -70, 14, 0, Math.PI * 2);
  ctx.fill();

  // Hair / Hijab
  ctx.fillStyle = hair;
  if (isFemale) {
    ctx.beginPath();
    ctx.arc(0, -72, 15, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-11, -64, 5, 0, Math.PI * 2);
    ctx.arc(11, -64, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, -74, 14, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Eyes & Smile
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(-4.5, -71, 1.8, 0, Math.PI * 2);
  ctx.arc(4.5, -71, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#9a3412";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -67, 4.5, 0.15, Math.PI - 0.15);
  ctx.stroke();

  ctx.restore();
}

export function PriorityCartoonCanvas({
  sceneIndex,
  playing,
}: CartoonCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const renderFrame = (t: number) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = W * dpr;
      const targetH = H * dpr;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, W, H);

      const sway = Math.sin(t * 1.8) * 0.04;

      if (sceneIndex === 0) {
        // Scene 0: রাস্তা ও ড্রেনেজ (Road & Modern Drain)
        const sky = ctx.createLinearGradient(0, 0, 0, 240);
        sky.addColorStop(0, "#bae6fd");
        sky.addColorStop(1, "#eff6ff");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // Sun
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(840, 64, 30, 0, Math.PI * 2);
        ctx.fill();

        // Clouds
        drawCloud(ctx, ((t * 28) % (W + 160)) - 80, 58, 0.9);
        drawCloud(ctx, ((t * 18 + 420) % (W + 160)) - 80, 86, 0.72);

        // Ground & cottages
        ctx.fillStyle = "#bbf7d0";
        ctx.fillRect(0, 210, W, 60);
        drawCottage(ctx, 145, 224, "#fef3c7", "#ea580c");
        drawCottage(ctx, 780, 224, "#e0f2fe", "#2563eb");
        drawTree(ctx, 270, 226, 0.95, sway);
        drawTree(ctx, 640, 226, 1.05, -sway);

        // Streetlamps
        [200, 480, 760].forEach((lx) => {
          ctx.strokeStyle = "#475569";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(lx, 232);
          ctx.lineTo(lx, 128);
          ctx.lineTo(lx + 18, 128);
          ctx.stroke();
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(lx + 20, 132, 6, 0, Math.PI * 2);
          ctx.fill();
        });

        // Footpath
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(0, 228, W, 24);

        // Walking villager
        const walkerX = ((t * 55) % (W + 120)) - 60;
        drawCartoonPerson(ctx, walkerX, 242, {
          shirt: "#0284c7",
          pants: "#1e293b",
          walkPhase: t * 6,
          scale: 0.75,
        });

        // Asphalt Road
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(0, 250, W, 74);
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 5;
        ctx.setLineDash([28, 22]);
        ctx.lineDashOffset = -t * 90;
        ctx.beginPath();
        ctx.moveTo(0, 287);
        ctx.lineTo(W, 287);
        ctx.stroke();
        ctx.setLineDash([]);

        // Moving Cartoon Car
        const carX = ((t * 165) % (W + 240)) - 140;
        const carBob = Math.sin(t * 14) * 1.5;
        ctx.save();
        ctx.translate(carX, 240 + carBob);
        // Exhaust puff
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.beginPath();
        ctx.arc(-14 - (t * 30) % 18, 30, 5, 0, Math.PI * 2);
        ctx.fill();
        // Car body
        ctx.fillStyle = "#2563eb";
        drawRoundedRect(ctx, 0, 14, 128, 32, 12);
        ctx.fill();
        ctx.fillStyle = "#60a5fa";
        ctx.beginPath();
        ctx.moveTo(22, 14);
        ctx.lineTo(38, -4);
        ctx.lineTo(88, -4);
        ctx.lineTo(106, 14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#dbeafe";
        drawRoundedRect(ctx, 38, 0, 22, 12, 3);
        ctx.fill();
        drawRoundedRect(ctx, 64, 0, 22, 12, 3);
        ctx.fill();
        // Headlight
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(125, 28, 5, 0, Math.PI * 2);
        ctx.fill();
        // Wheels
        [28, 98].forEach((wx) => {
          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.arc(wx, 46, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fbbf24";
          ctx.beginPath();
          ctx.arc(wx, 46, 4.5, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();

        // Modern Drain with flowing water at bottom
        ctx.fillStyle = "#64748b";
        ctx.fillRect(0, 324, W, 36);
        ctx.fillStyle = "#0ea5e9";
        ctx.fillRect(0, 332, W, 22);
        ctx.strokeStyle = "#bae6fd";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([20, 18]);
        ctx.lineDashOffset = -t * 110;
        ctx.beginPath();
        ctx.moveTo(0, 343);
        ctx.lineTo(W, 343);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (sceneIndex === 1) {
        // Scene 1: স্বাস্থ্যসেবা (Clinic, Cartoon Doctor & Ambulance)
        const sky = ctx.createLinearGradient(0, 0, 0, 260);
        sky.addColorStop(0, "#dbeafe");
        sky.addColorStop(1, "#f8fafc");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        drawCloud(ctx, ((t * 22) % (W + 160)) - 80, 56, 0.95);
        drawCloud(ctx, ((t * 16 + 500) % (W + 160)) - 80, 74, 0.75);

        ctx.fillStyle = "#dcfce7";
        ctx.fillRect(0, 238, W, 42);
        drawTree(ctx, 130, 250, 1.05, sway);
        drawTree(ctx, 830, 250, 1.0, -sway);

        // Community Clinic Building
        ctx.save();
        ctx.translate(360, 248);
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#93c5fd";
        ctx.lineWidth = 3;
        drawRoundedRect(ctx, -110, -135, 220, 135, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#2563eb";
        drawRoundedRect(ctx, -118, -148, 236, 18, 6);
        ctx.fill();
        // Red Cross sign
        ctx.fillStyle = "#f43f5e";
        drawRoundedRect(ctx, -10, -124, 20, 44, 4);
        ctx.fill();
        drawRoundedRect(ctx, -22, -112, 44, 20, 4);
        ctx.fill();
        // Door
        ctx.fillStyle = "#bae6fd";
        drawRoundedRect(ctx, -24, -64, 48, 64, 4);
        ctx.fill();
        ctx.restore();

        // Cartoon Doctor & Villager
        drawCartoonPerson(ctx, 520, 256, {
          shirt: "#ffffff",
          pants: "#1e3a8a",
          isDoctor: true,
          walkPhase: Math.sin(t * 2) * 0.2,
          scale: 1.05,
        });
        drawCartoonPerson(ctx, 575, 256, {
          shirt: "#0ea5e9",
          pants: "#334155",
          walkPhase: Math.sin(t * 2 + 1) * 0.2,
          scale: 0.98,
        });

        // Floating beating Heart + ECG badge
        const hScale = 1 + Math.abs(Math.sin(t * 3.5)) * 0.16;
        ctx.save();
        ctx.translate(710, 95);
        ctx.scale(hScale, hScale);
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.bezierCurveTo(-12, -12, -36, -6, -36, 16);
        ctx.bezierCurveTo(-36, 36, 0, 52, 0, 52);
        ctx.bezierCurveTo(0, 52, 36, 36, 36, 16);
        ctx.bezierCurveTo(36, -6, 12, -12, 0, 8);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        drawRoundedRect(ctx, -4, 12, 8, 22, 2);
        ctx.fill();
        drawRoundedRect(ctx, -11, 19, 22, 8, 2);
        ctx.fill();
        ctx.restore();

        // Road & Moving Ambulance
        ctx.fillStyle = "#334155";
        ctx.fillRect(0, 274, W, 86);
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 4;
        ctx.setLineDash([26, 22]);
        ctx.lineDashOffset = -t * 100;
        ctx.beginPath();
        ctx.moveTo(0, 318);
        ctx.lineTo(W, 318);
        ctx.stroke();
        ctx.setLineDash([]);

        const ambX = ((t * 150) % (W + 240)) - 150;
        ctx.save();
        ctx.translate(ambX, 268 + Math.sin(t * 14) * 1.3);
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, 0, 6, 130, 48, 10);
        ctx.fill();
        ctx.stroke();
        // Siren light flashing
        ctx.fillStyle = Math.floor(t * 6) % 2 === 0 ? "#ef4444" : "#3b82f6";
        drawRoundedRect(ctx, 54, -4, 18, 10, 4);
        ctx.fill();
        // Red cross on ambulance
        ctx.fillStyle = "#ef4444";
        drawRoundedRect(ctx, 34, 16, 8, 24, 2);
        ctx.fill();
        drawRoundedRect(ctx, 26, 24, 24, 8, 2);
        ctx.fill();
        // Window
        ctx.fillStyle = "#38bdf8";
        drawRoundedRect(ctx, 84, 14, 34, 18, 4);
        ctx.fill();
        // Wheels
        [28, 100].forEach((wx) => {
          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.arc(wx, 54, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#e2e8f0";
          ctx.beginPath();
          ctx.arc(wx, 54, 4.5, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      } else if (sceneIndex === 2) {
        // Scene 2: শিক্ষা (School, Flag, Happy Students & Floating Book)
        const sky = ctx.createLinearGradient(0, 0, 0, 260);
        sky.addColorStop(0, "#bae6fd");
        sky.addColorStop(1, "#fef9c3");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(130, 70, 34, 0, Math.PI * 2);
        ctx.fill();

        drawCloud(ctx, ((t * 24) % (W + 160)) - 80, 62, 0.9);
        drawCloud(ctx, ((t * 15 + 480) % (W + 160)) - 80, 84, 0.72);

        // Grass
        ctx.fillStyle = "#86efac";
        ctx.fillRect(0, 248, W, 112);

        drawTree(ctx, 115, 256, 1.05, sway);
        drawTree(ctx, 845, 256, 1.05, -sway);

        // School Building
        ctx.save();
        ctx.translate(480, 254);
        ctx.fillStyle = "#fef3c7";
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 3;
        drawRoundedRect(ctx, -165, -124, 330, 124, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#b45309";
        drawRoundedRect(ctx, -175, -138, 350, 18, 6);
        ctx.fill();
        // Windows
        [-120, -65, 65, 120].forEach((wx) => {
          ctx.fillStyle = "#38bdf8";
          drawRoundedRect(ctx, wx - 16, -92, 32, 32, 4);
          ctx.fill();
        });
        // Door
        ctx.fillStyle = "#92400e";
        drawRoundedRect(ctx, -24, -68, 48, 68, 5);
        ctx.fill();
        ctx.restore();

        // Flagpole & Waving Green/Red Flag
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(270, 254);
        ctx.lineTo(270, 96);
        ctx.stroke();
        const wave = Math.sin(t * 5) * 4;
        ctx.fillStyle = "#16a34a";
        ctx.beginPath();
        ctx.moveTo(270, 98);
        ctx.quadraticCurveTo(298, 94 + wave, 324, 100);
        ctx.lineTo(324, 132);
        ctx.quadraticCurveTo(298, 126 + wave, 270, 132);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#dc2626";
        ctx.beginPath();
        ctx.arc(296, 115 + wave * 0.4, 9, 0, Math.PI * 2);
        ctx.fill();

        // Two smiling students walking to school
        const s1x = 180 + ((t * 52) % 260);
        const s2x = 690 - ((t * 48) % 220);
        drawCartoonPerson(ctx, s1x, 296, {
          shirt: "#2563eb",
          pants: "#1e293b",
          hasBackpack: true,
          walkPhase: t * 6.5,
          scale: 0.95,
        });
        drawCartoonPerson(ctx, s2x, 296, {
          shirt: "#ec4899",
          pants: "#1e293b",
          isFemale: true,
          hasBackpack: true,
          walkPhase: t * 6.5,
          scale: 0.92,
          flip: true,
        });

        // Floating Golden Open Book in sky
        ctx.save();
        ctx.translate(740, 86 + Math.sin(t * 2.5) * 8);
        ctx.rotate(Math.sin(t * 2) * 0.05);
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.moveTo(-48, -20);
        ctx.quadraticCurveTo(-24, -26, 0, -14);
        ctx.lineTo(0, 26);
        ctx.quadraticCurveTo(-24, 14, -48, 20);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.moveTo(48, -20);
        ctx.quadraticCurveTo(24, -26, 0, -14);
        ctx.lineTo(0, 26);
        ctx.quadraticCurveTo(24, 14, 48, 20);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (sceneIndex === 3) {
        // Scene 3: বিশুদ্ধ পানি (Tubewell, Flowing Pure Water & Smiling Villager)
        const sky = ctx.createLinearGradient(0, 0, 0, 250);
        sky.addColorStop(0, "#bae6fd");
        sky.addColorStop(1, "#e0f2fe");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        drawCloud(ctx, ((t * 20) % (W + 160)) - 80, 56, 0.95);
        drawCloud(ctx, ((t * 14 + 420) % (W + 160)) - 80, 82, 0.72);

        ctx.fillStyle = "#86efac";
        ctx.fillRect(0, 240, W, 120);
        drawCottage(ctx, 180, 248, "#fef3c7", "#0284c7");
        drawTree(ctx, 790, 252, 1.15, sway);

        // Tubewell Platform
        ctx.fillStyle = "#cbd5e1";
        drawRoundedRect(ctx, 370, 266, 210, 26, 6);
        ctx.fill();

        // Tubewell Body
        ctx.fillStyle = "#0369a1";
        drawRoundedRect(ctx, 438, 174, 24, 94, 4);
        ctx.fill();
        // Spout
        drawRoundedRect(ctx, 460, 198, 26, 12, 3);
        ctx.fill();
        // Pumping Handle
        const handleAngle = Math.sin(t * 4) * 0.35;
        ctx.save();
        ctx.translate(450, 182);
        ctx.rotate(handleAngle);
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-56, -24);
        ctx.stroke();
        ctx.restore();

        // Flowing water stream & droplets
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(484, 210);
        ctx.quadraticCurveTo(494, 224, 494, 248);
        ctx.stroke();

        // Pitcher (কলসি)
        ctx.fillStyle = "#d97706";
        ctx.beginPath();
        ctx.ellipse(494, 256, 20, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#b45309";
        drawRoundedRect(ctx, 484, 236, 20, 8, 3);
        ctx.fill();

        // Water droplets & ripples
        const dropY = (t * 80) % 34;
        ctx.fillStyle = "#0ea5e9";
        ctx.beginPath();
        ctx.arc(494, 212 + dropY, 4, 0, Math.PI * 2);
        ctx.fill();

        // Big sparkling water drop emblem in sky
        ctx.save();
        ctx.translate(650, 102 + Math.sin(t * 2.5) * 10);
        ctx.fillStyle = "#0ea5e9";
        ctx.beginPath();
        ctx.moveTo(0, -38);
        ctx.bezierCurveTo(22, -8, 26, 14, 0, 32);
        ctx.bezierCurveTo(-26, 14, -22, -8, 0, -38);
        ctx.fill();
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(-4, 6, 10, 2.2, 3.8);
        ctx.stroke();
        ctx.restore();

        // Smiling villager pumping
        drawCartoonPerson(ctx, 392, 268, {
          shirt: "#2563eb",
          pants: "#1e293b",
          walkPhase: Math.sin(t * 4) * 0.25,
          scale: 1.0,
        });
      } else if (sceneIndex === 4) {
        // Scene 4: নারী নিরাপত্তা (Lit Evening Safe Street, Woman Walking & Shield)
        const sky = ctx.createLinearGradient(0, 0, 0, 260);
        sky.addColorStop(0, "#0f172a");
        sky.addColorStop(1, "#1e3a8a");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // Crescent Moon & Stars
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(820, 68, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(830, 62, 21, 0, Math.PI * 2);
        ctx.fill();

        [
          [120, 48],
          [240, 74],
          [380, 40],
          [620, 56],
          [710, 88],
        ].forEach(([sx, sy], i) => {
          const a = 0.4 + Math.abs(Math.sin(t * 2.5 + i)) * 0.6;
          ctx.fillStyle = `rgba(254,240,138,${a})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
          ctx.fill();
        });

        // Safe lit pathway
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(0, 250, W, 110);
        ctx.fillStyle = "#334155";
        ctx.fillRect(0, 250, W, 38);

        // Streetlamps with warm light cones
        [180, 480, 780].forEach((lx) => {
          const cone = ctx.createLinearGradient(lx, 116, lx, 286);
          cone.addColorStop(0, "rgba(254, 240, 138, 0.32)");
          cone.addColorStop(1, "rgba(254, 240, 138, 0.02)");
          ctx.fillStyle = cone;
          ctx.beginPath();
          ctx.moveTo(lx - 8, 118);
          ctx.lineTo(lx - 75, 286);
          ctx.lineTo(lx + 75, 286);
          ctx.lineTo(lx + 8, 118);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = "#94a3b8";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(lx, 256);
          ctx.lineTo(lx, 112);
          ctx.stroke();
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(lx, 112, 8, 0, Math.PI * 2);
          ctx.fill();
        });

        // Confident Cartoon Woman walking safely
        const womanX = ((t * 58) % (W + 120)) - 60;
        drawCartoonPerson(ctx, womanX, 276, {
          shirt: "#ec4899",
          pants: "#be185d",
          isFemale: true,
          walkPhase: t * 5.8,
          scale: 1.05,
        });

        // Glowing Shield in sky
        const shScale = 1 + Math.sin(t * 3) * 0.07;
        ctx.save();
        ctx.translate(480, 96);
        ctx.scale(shScale, shScale);
        ctx.fillStyle = "#2563eb";
        ctx.strokeStyle = "#93c5fd";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.lineTo(32, -22);
        ctx.lineTo(32, 8);
        ctx.bezierCurveTo(32, 28, 0, 42, 0, 42);
        ctx.bezierCurveTo(0, 42, -32, 28, -32, 8);
        ctx.lineTo(-32, -22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(-12, 2);
        ctx.lineTo(-3, 12);
        ctx.lineTo(14, -8);
        ctx.stroke();
        ctx.restore();
      } else {
        // Scene 5: খেলাধুলা (Green Football Field, Cartoon Players & Spinning Ball)
        const sky = ctx.createLinearGradient(0, 0, 0, 220);
        sky.addColorStop(0, "#7dd3fc");
        sky.addColorStop(1, "#e0f2fe");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        drawCloud(ctx, ((t * 25) % (W + 160)) - 80, 52, 0.9);
        drawCloud(ctx, ((t * 16 + 440) % (W + 160)) - 80, 74, 0.72);

        // Stadium Grass Field
        ctx.fillStyle = "#16a34a";
        ctx.fillRect(0, 210, W, 150);
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(0, 236, W, 38);
        ctx.fillRect(0, 304, W, 38);

        // White pitch lines
        ctx.strokeStyle = "rgba(255,255,255,0.75)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(480, 210);
        ctx.lineTo(480, 360);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(480, 285, 36, 0, Math.PI * 2);
        ctx.stroke();

        // Goalpost on right
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(790, 276);
        ctx.lineTo(790, 166);
        ctx.lineTo(865, 166);
        ctx.lineTo(865, 276);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.4)";
        ctx.lineWidth = 1.5;
        for (let gx = 805; gx < 865; gx += 15) {
          ctx.beginPath();
          ctx.moveTo(gx, 166);
          ctx.lineTo(gx, 276);
          ctx.stroke();
        }

        // Two Cartoon Youth Players running
        const p1x = 240 + Math.sin(t * 2.2) * 55;
        const p2x = 620 + Math.cos(t * 2.2) * 45;
        drawCartoonPerson(ctx, p1x, 294, {
          shirt: "#2563eb",
          pants: "#0f172a",
          walkPhase: t * 8,
          scale: 1.02,
        });
        drawCartoonPerson(ctx, p2x, 294, {
          shirt: "#f59e0b",
          pants: "#0f172a",
          walkPhase: t * 8 + 1.5,
          scale: 1.02,
          flip: true,
        });

        // Bouncing & Spinning Football
        const ballProgress = (t * 0.55) % 1;
        const ballX = 310 + ballProgress * 460;
        const ballY = 266 - Math.sin(ballProgress * Math.PI) * 120;
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        ctx.beginPath();
        ctx.ellipse(ballX, 292, 16, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(ballX, ballY);
        ctx.rotate(t * 6);
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (playing) {
        timeRef.current += dt;
      }
      renderFrame(timeRef.current);
      if (running) rafId = requestAnimationFrame(tick);
    };

    // Draw only while the canvas is on screen and the tab is visible.
    let running = false;
    let onScreen = true;
    const sync = () => {
      const shouldRun = onScreen && !document.hidden;
      if (shouldRun && !running) {
        running = true;
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(rafId);
      }
    };
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting;
            sync();
          }, { threshold: 0.05 })
        : null;
    observer?.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [sceneIndex, playing]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full object-cover block"
      aria-label="কার্টুন অ্যানিমেটেড ভিডিও"
    />
  );
}
