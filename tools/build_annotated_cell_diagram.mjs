#!/usr/bin/env node
/**
 * tools/build_annotated_cell_diagram.mjs
 * Generates a clear annotated diagram plate for c9_cell §2.6
 * (Plant cell and animal cell) with arrows and labels pointing to each part.
 * Output: assets/2d/rx/c9_cell_2_6_annotated_plant_animal.webp (1408x768)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require("@napi-rs/canvas");

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");
const W = 1408, H = 768;

GlobalFonts.registerFromPath(path.join(ROOT, "vendor/devanagari.woff2"), "Noto Sans Devanagari Embedded");
GlobalFonts.registerFromPath(path.join(ROOT, "vendor/devanagari.woff2"), "Noto Sans Devanagari");

const FONT = '"DejaVu Sans", "Noto Sans Devanagari", sans-serif';

function roundRect(ctx, x, y, w, h, r = 18) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawArrow(ctx, x1, y1, x2, y2, color, width = 6, head = 18) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = width; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - Math.cos(ang) * head * 0.7, y2 - Math.sin(ang) * head * 0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
  ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLabel(ctx, x, y, text_en, text_hi, color, bg) {
  ctx.save();
  ctx.font = `700 20px ${FONT}`;
  const tw = Math.max(ctx.measureText(text_en).width, ctx.measureText(text_hi).width);
  const pw = tw + 32, ph = 52;
  ctx.fillStyle = bg;
  ctx.strokeStyle = color; ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, pw, ph, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText(text_en, x + pw / 2, y + 17);
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText(text_hi, x + pw / 2, y + 37);
  ctx.restore();
  return { w: pw, h: ph, cx: x + pw / 2, cy: y + ph / 2 };
}

// Build the canvas
const cv = createCanvas(W, H);
const ctx = cv.getContext("2d");

// Background gradient
const bg = ctx.createLinearGradient(0, 0, 0, H);
bg.addColorStop(0, "#f0f7f4");
bg.addColorStop(1, "#d9eee5");
ctx.fillStyle = bg;
ctx.fillRect(0, 0, W, H);

// Title bar
ctx.fillStyle = "#0b221c";
ctx.font = `800 30px ${FONT}`;
ctx.textAlign = "left"; ctx.textBaseline = "middle";
ctx.fillText("Plant Cell and Animal Cell", 60, 42);
ctx.font = `600 22px ${FONT}`;
ctx.fillStyle = "#146c54";
ctx.fillText("पादप कोशिका और जन्तु कोशिका", 60, 76);

// Divider
ctx.strokeStyle = "rgba(20, 108, 84, 0.2)";
ctx.lineWidth = 2;
ctx.beginPath(); ctx.moveTo(60, 100); ctx.lineTo(W - 60, 100); ctx.stroke();

// ===== PLANT CELL (left) =====
const px = 340, py = 420; // cell center
const pR = 200; // cell radius

// Cell wall (outer rounded rect)
ctx.save();
ctx.fillStyle = "#d4e8c8";
ctx.strokeStyle = "#5a8a3e"; ctx.lineWidth = 8;
roundRect(ctx, px - pR, py - pR, pR * 2, pR * 2, 40);
ctx.fill(); ctx.stroke();
ctx.restore();

// Cell membrane (just inside wall)
ctx.save();
ctx.strokeStyle = "#4a7aba"; ctx.lineWidth = 4;
roundRect(ctx, px - pR + 14, py - pR + 14, pR * 2 - 28, pR * 2 - 28, 34);
ctx.stroke();
ctx.restore();

// Cytoplasm fill
ctx.save();
ctx.fillStyle = "rgba(180, 220, 190, 0.3)";
roundRect(ctx, px - pR + 18, py - pR + 18, pR * 2 - 36, pR * 2 - 36, 32);
ctx.fill();
ctx.restore();

// Large central vacuole
ctx.save();
ctx.fillStyle = "rgba(130, 200, 255, 0.25)";
ctx.strokeStyle = "#4a90d0"; ctx.lineWidth = 3;
roundRect(ctx, px - 70, py - 80, 140, 160, 25);
ctx.fill(); ctx.stroke();
ctx.font = `700 18px ${FONT}`; ctx.fillStyle = "#2c6db0";
ctx.textAlign = "center"; ctx.textBaseline = "middle";
ctx.fillText("VACUOLE", px, py);
ctx.restore();

// Chloroplasts (green ovals)
function drawChloroplast(cx, cy, rx, ry, rot) {
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.fillStyle = "#4caf50"; ctx.strokeStyle = "#2e7d32"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Starch grains
  ctx.fillStyle = "#fff9c4";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc((i - 1) * 18, 0, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
drawChloroplast(px - 120, py - 60, 45, 22, -0.3);
drawChloroplast(px - 80, py + 40, 40, 20, 0.4);
drawChloroplast(px + 100, py - 30, 42, 21, -0.2);

// Nucleus
ctx.save();
ctx.fillStyle = "#8b3a3a"; ctx.strokeStyle = "#5a2020"; ctx.lineWidth = 3;
ctx.beginPath(); ctx.arc(px + 50, py - 100, 45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
ctx.fillStyle = "#c0392b";
ctx.beginPath(); ctx.arc(px + 50, py - 100, 20, 0, Math.PI * 2); ctx.fill();
ctx.restore();

// Cell wall label with arrow
drawArrow(ctx, 70, 200, px - pR - 20, py - pR - 10, "#5a8a3e", 6, 18);
drawLabel(ctx, 40, 165, "Cell Wall", "कोशिका भित्ति", "#5a8a3e", "#ffffff");

// Membrane label
drawArrow(ctx, 100, 280, px - pR - 5, py - 30, "#4a7aba", 5, 16);
drawLabel(ctx, 60, 245, "Cell Membrane", "कोशिका झिल्ली", "#4a7aba", "#ffffff");

// Vacuole label
drawArrow(ctx, 250, 380, px - 40, py + 50, "#4a90d0", 5, 16);
drawLabel(ctx, 100, 345, "Central Vacuole", "केंद्रीय रसकोष", "#4a90d0", "#ffffff");

// Chloroplast label
drawArrow(ctx, 480, 250, px - 100, py - 75, "#2e7d32", 5, 16);
drawLabel(ctx, 400, 215, "Chloroplast", "क्लोरोप्लास्ट", "#2e7d32", "#ffffff");

// Nucleus label
drawArrow(ctx, 540, 300, px + 65, py - 95, "#5a2020", 5, 16);
drawLabel(ctx, 460, 265, "Nucleus", "केंद्रक", "#8b3a3a", "#ffffff");

// ===== ANIMAL CELL (right) =====
const ax = 950, ay = 420;
const aR = 175;

// Cell membrane (rounded, no wall)
ctx.save();
ctx.fillStyle = "rgba(180, 200, 230, 0.25)";
ctx.strokeStyle = "#4a7aba"; ctx.lineWidth = 6;
roundRect(ctx, ax - aR, ay - aR, aR * 2, aR * 2, 60);
ctx.fill(); ctx.stroke();
ctx.restore();

// Cytoplasm
ctx.save();
ctx.fillStyle = "rgba(190, 210, 240, 0.15)";
roundRect(ctx, ax - aR + 10, ay - aR + 10, aR * 2 - 20, aR * 2 - 20, 55);
ctx.fill();
ctx.restore();

// Nucleus
ctx.save();
ctx.fillStyle = "#8b3a3a"; ctx.strokeStyle = "#5a2020"; ctx.lineWidth = 3;
ctx.beginPath(); ctx.arc(ax - 30, ay - 50, 40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
ctx.fillStyle = "#c0392b";
ctx.beginPath(); ctx.arc(ax - 30, ay - 50, 18, 0, Math.PI * 2); ctx.fill();
ctx.restore();

// Mitochondria (bean shapes)
function drawMitochondria(cx, cy, rx, ry, rot) {
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.fillStyle = "#d4a040"; ctx.strokeStyle = "#8a6010"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Inner cristae
  ctx.strokeStyle = "#8a6010"; ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 12 - rx * 0.6, -ry * 0.4);
    ctx.lineTo(i * 12 + rx * 0.3, ry * 0.4);
    ctx.stroke();
  }
  ctx.restore();
}
drawMitochondria(ax + 60, ay - 100, 35, 18, 0.3);
drawMitochondria(ax + 90, ay + 50, 30, 15, -0.2);
drawMitochondria(ax - 80, ay + 70, 32, 16, 0.5);

// Golgi apparatus (stacked cisternae)
ctx.save();
ctx.strokeStyle = "#7c3aed"; ctx.lineWidth = 4;
for (let i = 0; i < 5; i++) {
  ctx.beginPath();
  ctx.ellipse(ax + 100, ay + 20 - i * 12, 40 - i * 4, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
}
ctx.restore();

// ER (network)
ctx.save();
ctx.strokeStyle = "rgba(100, 120, 160, 0.5)"; ctx.lineWidth = 3;
ctx.beginPath();
for (let i = 0; i < 6; i++) {
  const ex = ax - 130 + i * 10;
  ctx.moveTo(ex, ay - 60);
  ctx.lineTo(ex + 20, ay - 30 + i * 8);
}
ctx.stroke();
ctx.restore();

// Lysosomes (small circles)
ctx.save();
ctx.fillStyle = "#c0392b"; ctx.strokeStyle = "#7a2020"; ctx.lineWidth = 2;
ctx.beginPath(); ctx.arc(ax - 80, ay - 110, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
ctx.beginPath(); ctx.arc(ax - 50, ay + 100, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
ctx.restore();

// Cell membrane label
drawArrow(ctx, 850, 180, ax - aR - 15, ay - aR + 30, "#4a7aba", 6, 18);
drawLabel(ctx, 740, 145, "Cell Membrane", "कोशिका झिल्ली", "#4a7aba", "#ffffff");

// Nucleus label
drawArrow(ctx, 1180, 240, ax - 40, ay - 55, "#8b3a3a", 5, 16);
drawLabel(ctx, 1100, 205, "Nucleus", "केंद्रक", "#8b3a3a", "#ffffff");

// Mitochondria label
drawArrow(ctx, 1240, 320, ax + 65, ay - 85, "#8a6010", 5, 16);
drawLabel(ctx, 1160, 285, "Mitochondria", "सूत्रकणिकाएँ", "#d4a040", "#ffffff");

// Golgi label
drawArrow(ctx, 1280, 400, ax + 105, ay + 20, "#7c3aed", 5, 16);
drawLabel(ctx, 1180, 365, "Golgi Apparatus", "गॉल्जी उपकरण", "#7c3aed", "#ffffff");

// Lysosome label
drawArrow(ctx, 750, 580, ax - 70, ay - 100, "#c0392b", 5, 16);
drawLabel(ctx, 640, 545, "Lysosomes", "लाइसोसोम", "#c0392b", "#ffffff");

// Section headers above each cell
ctx.save();
ctx.fillStyle = "#146c54";
ctx.font = `800 24px ${FONT}`;
ctx.textAlign = "center"; ctx.textBaseline = "middle";
ctx.fillText("PLANT CELL", px, 170);
ctx.fillStyle = "#1a5286";
ctx.fillText("PADPA KOSIKA", px, 200);
ctx.font = `600 18px ${FONT}`;
ctx.fillStyle = "#146c54";
ctx.fillText("पादप कोशिका", px, 170 + 28);

ctx.fillStyle = "#1a5286";
ctx.font = `800 24px ${FONT}`;
ctx.fillText("ANIMAL CELL", ax, 170);
ctx.font = `600 18px ${FONT}`;
ctx.fillText("जंतु कोशिका", ax, 200);
ctx.restore();

// Footer note
ctx.save();
ctx.fillStyle = "rgba(11, 34, 28, 0.6)";
ctx.font = `400 14px ${FONT}`;
ctx.textAlign = "center";
ctx.fillText("Both cells have a cell membrane, cytoplasm, nucleus and organelles. Plant cell has a cell wall, large vacuole and chloroplasts; animal cell is rounder with no chloroplast.", W / 2, H - 25);
ctx.restore();

// Write output
const outDir = path.join(ROOT, "assets/2d/rx");
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "c9_cell_2_6_annotated_plant_animal.webp");
const buf = cv.toBuffer("image/webp", 85);
fs.writeFileSync(outPath, buf);
console.log(`Wrote ${outPath} (${buf.length} bytes)`);
