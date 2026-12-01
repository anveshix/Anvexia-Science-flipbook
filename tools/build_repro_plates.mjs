#!/usr/bin/env node
/**
 * tools/build_repro_plates.mjs
 * ---------------------------------------------------------------------------
 * Deterministic studio plates for Class IX Ch 11 "Reproduction: How Life
 * Continues" — one 1408 x 768 JPEG per NCERT heading (21 headings).
 *
 * Layout contract (same as the rest of the draft register):
 *   left  : the subject rendered as a labelled studio scene on a bench grid
 *   right : an NCERT callout card, bilingual labels and the teaching note
 *   NO text at the five chip slots the runtime draws its clickable labels in:
 *     1408 x 768  ->  chips at (14,14) (292,14) (570,14) (14,688) (292,688)
 *                      each 268 x 66, in the shipped c9_sound geometry
 *
 * Usage: node tools/build_repro_plates.mjs [--only 11-01,11-02]
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require("@napi-rs/canvas");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "assets/2d/c9_reproduction9");
for (const face of ["Noto Sans Devanagari Embedded", "Noto Sans Devanagari"]) {
  GlobalFonts.registerFromPath(path.join(ROOT, "vendor/devanagari.woff2"), face);
}

const W = 1408, H = 768, SS = 2;                 // supersampled render
const INK = "#1e3a5f", MUTED = "#51617a", ACCENT = "#b2749c", PAPER = "#ffffff";
const FONT = "'Noto Sans Devanagari Embedded', 'DejaVu Sans', sans-serif";

/* --- primitives ---------------------------------------------------------- */
const rr = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};
const shadow = (ctx, x, y, w, h) => {
  const g = ctx.createRadialGradient(x + w / 2, y + h, 2, x + w / 2, y + h, w / 2);
  g.addColorStop(0, "rgba(30,58,95,0.16)");
  g.addColorStop(1, "rgba(30,58,95,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h, w / 2, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
};
const ball = (ctx, cx, cy, r, c1, c2) => {
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.15, cx, cy, r);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
};
const label = (ctx, txt, x, y, size = 20, color = INK, weight = "600") => {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillText(txt, x, y);
};
const arrow = (ctx, x1, y1, x2, y2, color = ACCENT, w = 4, head = 14) => {
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(a - 0.42), y2 - head * Math.sin(a - 0.42));
  ctx.lineTo(x2 - head * Math.cos(a + 0.42), y2 - head * Math.sin(a + 0.42));
  ctx.closePath(); ctx.fill();
};

/* --- the studio bench ---------------------------------------------------- */
function bench(ctx) {
  ctx.fillStyle = "#f7f9fc"; ctx.fillRect(0, 0, W, H);
  // left bench panel
  ctx.fillStyle = "#ffffff";
  rr(ctx, 20, 26, 690, 620, 22); ctx.fill();
  ctx.strokeStyle = "rgba(148,163,184,0.45)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.save();
  rr(ctx, 20, 26, 690, 620, 22); ctx.clip();
  ctx.strokeStyle = "rgba(160,178,204,0.22)"; ctx.lineWidth = 1;
  for (let x = 20; x < 710; x += 32) { ctx.beginPath(); ctx.moveTo(x, 26); ctx.lineTo(x, 646); ctx.stroke(); }
  for (let y = 26; y < 646; y += 32) { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(710, y); ctx.stroke(); }
  ctx.restore();
  // bench horizon + floor shadow band
  ctx.fillStyle = "rgba(148,163,184,0.10)"; ctx.fillRect(20, 470, 690, 176);
  // right info card outline
  ctx.fillStyle = "#fbfcfe";
  rr(ctx, 726, 330, 662, 316, 20); ctx.fill();
  ctx.strokeStyle = "rgba(148,163,184,0.45)"; ctx.lineWidth = 2; ctx.stroke();
}

function infoCard(ctx, sec, en, hi, chips, noteEn, noteHi) {
  // heading strip
  const badge = `NCERT IX · § ${sec}`;
  ctx.font = `700 15px ${FONT}`;
  const bw = ctx.measureText(badge).width + 24;
  ctx.fillStyle = INK;
  rr(ctx, 746, 346, bw, 26, 8); ctx.fill();
  label(ctx, badge, 758, 365, 15, "#ffffff", "700");
  label(ctx, en, 746, 402, 26, INK, "700");
  label(ctx, hi, 746, 432, 22, MUTED, "600");
  // chip path — shrink to fit the 622 px card, never overflow past 1368
  let size = 17, pad = 34, gap = 30;
  const widths = () => chips.map(c => { ctx.font = `600 ${size}px ${FONT}`; return Math.max(size * 5, ctx.measureText(c).width + pad); });
  let w0 = widths(), total = w0.reduce((a, b) => a + b, 0) + gap * (chips.length - 1);
  while (total > 620 && size > 12) {
    size -= 1; pad = Math.max(20, pad - 2); gap = Math.max(18, gap - 2);
    w0 = widths(); total = w0.reduce((a, b) => a + b, 0) + gap * (chips.length - 1);
  }
  let cx = 746;
  chips.forEach((c, i) => {
    const w = w0[i];
    rr(ctx, cx, 446, w, 34, 17);
    ctx.fillStyle = i === chips.length - 1 ? ACCENT : "#ffffff";
    ctx.fill();
    ctx.strokeStyle = i === chips.length - 1 ? ACCENT : "rgba(148,163,184,0.7)";
    ctx.lineWidth = 2; ctx.stroke();
    label(ctx, c, cx + pad / 2, 469, size, i === chips.length - 1 ? "#ffffff" : INK, "600");
    if (i < chips.length - 1) {
      ctx.strokeStyle = "rgba(148,163,184,0.7)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx + w + 4, 463); ctx.lineTo(cx + w + gap - 6, 463); ctx.stroke();
    }
    cx += w + gap;
  });
  // teaching note (wrapped)
  const wrap = (txt, x, y, maxW, size, color, weight = "500", lh = 25) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    let line = "", yy = y;
    for (const word of txt.split(" ")) {
      const t = line ? line + " " + word : word;
      if (ctx.measureText(t).width > maxW && line) { label(ctx, line, x, yy, size, color, weight); yy += lh; line = word; }
      else line = t;
    }
    if (line) label(ctx, line, x, yy, size, color, weight);
    return yy;
  };
  wrap(noteEn, 746, 512, 620, 19, INK, "500", 26);
  ctx.fillStyle = "rgba(178,116,156,0.10)";
  rr(ctx, 746, 566, 622, 58, 10); ctx.fill();
  wrap(noteHi, 756, 590, 600, 18, "#7a4763", "500", 24);
  // footer rule
  ctx.strokeStyle = "rgba(148,163,184,0.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(746, 634); ctx.lineTo(1368, 634); ctx.stroke();
  label(ctx, "DRAFT PLATE · illustrative, not to scale", 746, 654, 14, "rgba(81,97,122,0.85)", "600");
}

/* --- the 21 plates ------------------------------------------------------- */
const PLATES = [];

/* 11.1 asexual reproduction — potato and ginger with shoots and buds */
PLATES.push({
  file: "11-01-asexual-reproduction.jpg",
  sec: "11.1", en: "Asexual Reproduction", hi: "अलैंगिक जनन",
  chips: ["One parent", "No gametes", "Clones", "Potato eyes", "Bryophyllum"],
  noteEn: "One parent, no gamete fusion: every shoot above is a clone of the tuber or leaf below it.",
  noteHi: "एक जनक, कोई युग्मक संलयन नहीं: ऊपर का हर अंकुर नीचे के कंद या पत्ती की क्लोन है।",
  draw(ctx) {
    // potato tuber
    shadow(ctx, 120, 470, 250, 60);
    ctx.fillStyle = "#c9a677";
    ctx.beginPath();
    ctx.ellipse(245, 412, 132, 86, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a9norm";
    ctx.fillStyle = "rgba(120,92,54,0.35)";
    for (const [ex, ey] of [[180, 372], [248, 350], [312, 384], [200, 448], [286, 452]]) {
      ctx.beginPath(); ctx.ellipse(ex, ey, 11, 7, 0.3, 0, Math.PI * 2); ctx.fill();
    }
    // sprouting shoots from the eyes
    ctx.strokeStyle = "#4b8c4f"; ctx.lineWidth = 7;
    let shoots = [[297, 352, 330, 250], [214, 348, 196, 244], [252, 344, 252, 232]];
    for (const [x1, y1, x2, y2] of shoots) {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2 + 14, (y1 + y2) / 2, x2, y2); ctx.stroke();
      ball(ctx, x2, y2 - 6, 15, "#9ed36f", "#4b8c4f");
      ball(ctx, x2 + 20, y2 + 22, 12, "#c6e39b", "#5f9e57");
      ball(ctx, x2 - 22, y2 + 24, 12, "#c6e39b", "#5f9e57");
    }
    // ginger rhizome with buds
    shadow(ctx, 380, 520, 250, 52);
    ctx.fillStyle = "#dfc08e";
    for (const [gx, gy, gw, gh, rot] of [[452, 486, 74, 44, -0.25], [520, 466, 82, 46, 0.2], [592, 490, 66, 42, -0.1]]) {
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(rot);
      rr(ctx, -gw / 2, -gh / 2, gw, gh, 22); ctx.fill();
      ctx.restore();
    }
    for (const [bx, by] of [[470, 448], [546, 430], [604, 462]]) ball(ctx, bx, by, 10, "#f6e6c4", "#b98f52");
    // bryophyllum leaf with plantlets
    ctx.save(); ctx.translate(520, 300); ctx.rotate(-0.18);
    ctx.fillStyle = "#6aa84f";
    ctx.beginPath();
    ctx.moveTo(-90, 0); ctx.quadraticCurveTo(0, -70, 96, 0); ctx.quadraticCurveTo(0, 70, -90, 0);
    ctx.fill();
    ctx.strokeStyle = "#3f7a3a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-86, 0); ctx.lineTo(88, 0); ctx.stroke();
    for (let k = 0; k < 5; k++) {
      const x = -62 + k * 34;
      for (const side of [-1, 1]) {
        ball(ctx, x, side * 30, 9, "#d9f0b0", "#4b8c4f");
        ball(ctx, x - 6, side * 44, 6, "#eaf7cf", "#6aa84f");
      }
    }
    ctx.restore();
  },
});

/* 11.1.1 agriculture — four propagation methods around one stock plant */
PLATES.push({
  file: "11-02-vegetative-propagation-methods.jpg",
  sec: "11.1.1", en: "Vegetative Propagation in Agriculture", hi: "कृषि में वानस्पतिक प्रवर्धन",
  chips: ["Cutting", "Grafting", "Layering", "Tissue culture", "Same genes"],
  noteEn: "Four techniques, one result: the new plants carry exactly the genes of the stock plant the farmer chose.",
  noteHi: "चार तकनीकें, एक परिणाम: नए पौधों में किसान द्वारा चुने मूल पौधे के ही जीन होते हैं।",
  draw(ctx) {
    const pot = (x, y, w) => {
      ctx.fillStyle = "#c07a4e"; rr(ctx, x, y, w, 62, 8); ctx.fill();
      ctx.fillStyle = "#a5633c"; rr(ctx, x, y, w, 12, 6); ctx.fill();
      ctx.fillStyle = "#e6d7bd"; rr(ctx, x + 6, y, w - 12, 8, 4); ctx.fill();
    };
    const stem = (x, y, h, lean = 0) => {
      ctx.strokeStyle = "#4b8c4f"; ctx.lineWidth = 8; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean, y - h / 2, x + lean * 2, y - h); ctx.stroke();
      for (let k = 1; k <= 3; k++) {
        const yy = y - (h * k) / 3.4, xx = x + lean * (k / 3.4) * 2;
        ball(ctx, xx - 20, yy, 13, "#b7dd8f", "#5f9e57");
        ball(ctx, xx + 20, yy - 6, 13, "#b7dd8f", "#5f9e57");
      }
      return [x + lean * 2, y - h];
    };
    // cutting
    pot(70, 470, 120); stem(130, 470, 150, 4);
    label(ctx, "45–60°", 84, 556, 16, MUTED, "600");
    // grafting: stock A with a tied graft of B
    pot(280, 470, 130);
    ctx.strokeStyle = "#6b7a8f"; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(345, 470); ctx.lineTo(345, 372); ctx.stroke();
    ctx.strokeStyle = "#4b8c4f"; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(340, 372); ctx.lineTo(352, 292); ctx.stroke();
    ctx.strokeStyle = "#f0e3c8"; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(338, 366); ctx.lineTo(350, 350); ctx.stroke();
    ball(ctx, 356, 300, 15, "#f6d1e0", "#c0507f");
    ball(ctx, 330, 306, 14, "#f9dcc8", "#d98324");
    // layering: a twig bent into the soil
    pot(520, 470, 140);
    ctx.strokeStyle = "#4b8c4f"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(590, 470); ctx.quadraticCurveTo(560, 400, 604, 360); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(596, 468); ctx.quadraticCurveTo(650, 452, 656, 490); ctx.stroke();
    ctx.strokeStyle = "rgba(120,92,54,0.55)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(650, 492, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#8a6b3f"; ctx.lineWidth = 4;
    for (const a of [-0.7, 0, 0.7]) {
      ctx.beginPath(); ctx.moveTo(648, 494);
      ctx.lineTo(648 + 16 * Math.cos(a + Math.PI / 2), 494 + 16 * Math.sin(a + Math.PI / 2)); ctx.stroke();
    }
    // tissue culture: rack of tubes with shoot tips
    for (let k = 0; k < 4; k++) {
      const x = 96 + k * 92;
      ctx.fillStyle = "rgba(190,215,235,0.65)";
      rr(ctx, x, 118, 58, 116, 26); ctx.fill();
      ctx.strokeStyle = "rgba(120,150,180,0.7)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "rgba(200,232,180,0.85)";
      rr(ctx, x + 4, 190, 50, 40, 12); ctx.fill();
      ball(ctx, x + 29, 176, 9, "#d9f0b0", "#4b8c4f");
      ball(ctx, x + 22, 160, 7, "#eaf7cf", "#6aa84f");
      ball(ctx, x + 36, 162, 7, "#eaf7cf", "#6aa84f");
    }
    ctx.fillStyle = "#eef2f7"; rr(ctx, 84, 232, 372, 14, 6); ctx.fill();
    arrow(ctx, 470, 300, 500, 400, "rgba(178,116,156,0.8)", 3, 12);
  },
});

/* 11.2 sexual reproduction — meiosis halving 46 to 23 */
PLATES.push({
  file: "11-03-sexual-reproduction-meiosis.jpg",
  sec: "11.2", en: "Sexual Reproduction and Meiosis", hi: "लैंगिक जनन और अर्धसूत्री विभाजन",
  chips: ["Two parents", "Meiosis", "Four gametes", "23 chromosomes", "Zygote 46"],
  noteEn: "One diploid cell with 46 chromosomes gives four gametes with 23 each, so the next generation is 46 again.",
  noteHi: "46 गुणसूत्रों वाली एक द्विगुणित कोशिका से 23-23 गुणसूत्रों वाले चार युग्मक बनते हैं, अगली पीढ़ी फिर 46 की होती है।",
  draw(ctx) {
    // parent cell
    shadow(ctx, 190, 470, 220, 50);
    ball(ctx, 300, 360, 108, "#e8f1fb", "#b9cfe6");
    ctx.strokeStyle = "rgba(120,150,180,0.8)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(300, 360, 108, 0, Math.PI * 2); ctx.stroke();
    // 46 chromosomes -> 23 pairs drawn as little rods
    let n = 0;
    for (let ring = 0; ring < 3; ring++) {
      const count = 8 + ring * 6, rad = 44 + ring * 24;
      for (let k = 0; k < count; k++) {
        const a = (k / count) * Math.PI * 2 + ring;
        ctx.save();
        ctx.translate(300 + rad * Math.cos(a), 360 + rad * Math.sin(a));
        ctx.rotate(a);
        ctx.fillStyle = n % 2 ? "#b2749c" : "#5f8fc0";
        rr(ctx, -7, -3.5, 14, 7, 3); ctx.fill();
        ctx.restore(); n++;
      }
    }
    label(ctx, "46", 286, 368, 26, INK, "700");
    // four gametes
    const gx = [452, 520, 452, 520], gy = [268, 268, 356, 356];
    for (const [x, y] of [[470, 250], [556, 250], [470, 348], [556, 348]]) {
      ball(ctx, x, y, 40, "#fbe9f1", "#d9a3c0");
      ctx.strokeStyle = "rgba(178,116,156,0.8)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 40, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        ctx.save(); ctx.translate(x + 20 * Math.cos(a), y + 20 * Math.sin(a)); ctx.rotate(a);
        ctx.fillStyle = k % 2 ? "#b2749c" : "#5f8fc0";
        rr(ctx, -6, -3, 12, 6, 3); ctx.fill(); ctx.restore();
      }
      label(ctx, "23", x - 12, y + 7, 16, INK, "700");
    }
    arrow(ctx, 408, 360, 430, 360);
    // zygote 46 on the bench below
    shadow(ctx, 560, 560, 120, 40);
    ball(ctx, 470, 520, 46, "#e5f4e1", "#a8cfa4");
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.save(); ctx.translate(470 + 24 * Math.cos(a), 520 + 24 * Math.sin(a)); ctx.rotate(a);
      ctx.fillStyle = k % 2 ? "#b2749c" : "#5f8fc0";
      rr(ctx, -6, -3, 12, 6, 3); ctx.fill(); ctx.restore();
    }
    label(ctx, "46", 458, 527, 18, INK, "700");
    arrow(ctx, 540, 470, 512, 510, "rgba(178,116,156,0.8)", 3, 12);
  },
});

/* 11.2.1 variation — three bead pairs, eight combinations */
PLATES.push({
  file: "11-04-meiosis-variation-beads.jpg",
  sec: "11.2.1", en: "Meiosis and Variation", hi: "अर्धसूत्री विभाजन और विभिन्नता",
  chips: ["Three pairs", "Eight mixes", "2^23", "Unique child", "Adaptation"],
  noteEn: "Three bead pairs already give eight combinations; the 23 chromosome pairs of a human give more than eight million.",
  noteHi: "तीन मोती जोड़ियाँ आठ संयोजन देती हैं; मनुष्य की 23 गुणसूत्र जोड़ियाँ आठ लाख से अधिक संयोजन देती हैं।",
  draw(ctx) {
    const cols = [["#bfe3b4", "#3f7a3a"], ["#bcd6f2", "#2f5f96"], ["#f4c7cf", "#a33a54"]];
    cols.forEach(([c1, c2], i) => {
      const y = 168 + i * 84;
      label(ctx, `Pair ${i + 1}`, 92, y - 34, 18, MUTED, "700");
      ball(ctx, 190, y, 26, c1, c1);
      ball(ctx, 258, y, 26, c2, c2);
      ctx.strokeStyle = "rgba(120,150,180,0.7)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(190, y); ctx.lineTo(258, y); ctx.stroke();
    });
    // bead tray with the eight combinations
    ctx.fillStyle = "#eef2f7"; rr(ctx, 360, 130, 300, 360, 18); ctx.fill();
    ctx.strokeStyle = "rgba(148,163,184,0.6)"; ctx.lineWidth = 2; ctx.stroke();
    const picks = [[0, 0, 0], [0, 0, 1], [0, 1, 0], [0, 1, 1], [1, 0, 0], [1, 0, 1], [1, 1, 0], [1, 1, 1]];
    picks.forEach((p, k) => {
      const x = 384 + (k % 2) * 140, y = 170 + Math.floor(k / 2) * 78;
      p.forEach((s, j) => ball(ctx, x + j * 26, y, 11, cols[j][s], cols[j][s]));
    });
    label(ctx, "8 combinations", 384, 476, 20, INK, "700");
    arrow(ctx, 300, 300, 352, 300, "rgba(178,116,156,0.85)", 3, 12);
  },
});

/* 11.2.2 flower parts */
PLATES.push({
  file: "11-05-flower-four-whorls.jpg",
  sec: "11.2.2", en: "Sexual Reproduction in Flowering Plants", hi: "पुष्पी पादपों में लैंगिक जनन",
  chips: ["Sepal", "Petal", "Stamen", "Pistil", "Ovule"],
  noteEn: "Four whorls read from outside in: green sepals guard the bud, coloured petals attract, stamen makes pollen, pistil holds ovules.",
  noteHi: "चार चक्र बाहर से भीतर: हरे बाह्यदल कली की रक्षा करते हैं, रंगीन दल आकर्षित करते हैं, पुंकेसर पराग बनाता है, स्त्रीकेसर बीजांड रखता है।",
  draw(ctx) {
    const cx = 360, cy = 330;
    shadow(ctx, 260, 540, 220, 48);
    // stem
    ctx.strokeStyle = "#4b8c4f"; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, 540); ctx.stroke();
    // sepals
    ctx.fillStyle = "#7fb069";
    for (const a of [-2.7, -0.45, 0.45, 2.7]) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(0, -86, 30, 84, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // petals
    ctx.fillStyle = "#e58aa8";
    for (let k = 0; k < 5; k++) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate((k / 5) * Math.PI * 2 - 0.3);
      ctx.beginPath(); ctx.ellipse(0, -108, 46, 112, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "#f6c3d3";
    ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.fill();
    // stamens
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.4;
      const x = cx + 40 * Math.cos(a), y = cy + 40 * Math.sin(a);
      ctx.strokeStyle = "#e0b155"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x + 22 * Math.cos(a), y + 22 * Math.sin(a)); ctx.stroke();
      ball(ctx, x + 22 * Math.cos(a), y + 22 * Math.sin(a), 11, "#f7e2a1", "#c99a1e");
    }
    // pistil: sticky stigma, long style, ovary with ovules
    ctx.strokeStyle = "#8fbf6a"; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(cx, cy + 44); ctx.lineTo(cx, cy + 116); ctx.stroke();
    ball(ctx, cx, cy + 40, 16, "#bfe3a4", "#5f9e41");
    ctx.fillStyle = "#cfe8b4";
    ctx.beginPath(); ctx.ellipse(cx, cy + 132, 34, 30, 0, 0, Math.PI * 2); ctx.fill();
    for (const [ox, oy] of [[-13, 126], [10, 128], [-2, 142]]) ball(ctx, cx + ox, cy + oy, 8, "#f0f7df", "#7d9f56");
    // longitudinal cut-away of the ovary on the bench
    ctx.fillStyle = "rgba(207,232,180,0.9)";
    rr(ctx, 556, 300, 118, 104, 46); ctx.fill();
    ctx.strokeStyle = "#7d9f56"; ctx.lineWidth = 3; ctx.stroke();
    for (const [ox, oy] of [[28, 334], [60, 320], [88, 340], [52, 372]]) ball(ctx, 556 + ox, oy, 10, "#f0f7df", "#7d9f56");
    label(ctx, "ovary cut", 566, 434, 16, MUTED, "600");
  },
});

/* 11.2.3 self vs cross pollination */
PLATES.push({
  file: "11-06-self-and-cross-pollination.jpg",
  sec: "11.2.3", en: "Self-pollination and Cross-pollination", hi: "स्वपरागण और परपरागण",
  chips: ["Anther", "Stigma", "Same flower", "Another plant", "Pollen tube"],
  noteEn: "Pollen moving within one plant is self-pollination; pollen arriving from another plant of the same kind is cross-pollination.",
  noteHi: "एक ही पौधे के भीतर पराग जाना स्वपरागण है; उसी प्रकार के दूसरे पौधे से पराग आना परपरागण है।",
  draw(ctx) {
    const flower = (x, y, s, hue) => {
      ctx.strokeStyle = "#4b8c4f"; ctx.lineWidth = 8 * s;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 150 * s); ctx.stroke();
      ctx.fillStyle = hue;
      for (let k = 0; k < 5; k++) {
        ctx.save(); ctx.translate(x, y); ctx.rotate((k / 5) * Math.PI * 2);
        ctx.beginPath(); ctx.ellipse(0, -46 * s, 22 * s, 50 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = "#f7e7c6";
      ctx.beginPath(); ctx.arc(x, y, 22 * s, 0, Math.PI * 2); ctx.fill();
      // anther and stigma
      ball(ctx, x - 12 * s, y - 8 * s, 7 * s, "#f7e2a1", "#c99a1e");
      ball(ctx, x + 12 * s, y - 12 * s, 8 * s, "#bfe3a4", "#5f9e41");
    };
    flower(200, 250, 1.0, "#e58aa8");
    // self pollination: curved arrow within the same flower
    ctx.strokeStyle = "#b2749c"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(200, 236, 34, -1.2, 1.2); ctx.stroke();
    arrow(ctx, 200, 236, 214, 216, "#b2749c", 4, 12);
    label(ctx, "self", 138, 214, 18, "#8a4f6c", "700");
    // second plant for cross pollination
    flower(430, 250, 1.0, "#f0b64a");
    ctx.setLineDash([9, 8]);
    ctx.strokeStyle = "#5f8fc0"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(212, 244); ctx.quadraticCurveTo(320, 150, 424, 238); ctx.stroke();
    ctx.setLineDash([]);
    arrow(ctx, 380, 186, 424, 238, "#5f8fc0", 3, 12);
    label(ctx, "cross", 296, 158, 18, "#2f5f96", "700");
    // magnified pistil with a growing pollen tube
    ctx.fillStyle = "rgba(255,255,255,0.9)"; rr(ctx, 512, 200, 160, 300, 18); ctx.fill();
    ctx.strokeStyle = "rgba(148,163,184,0.7)"; ctx.lineWidth = 2; ctx.stroke();
    ball(ctx, 592, 236, 15, "#bfe3a4", "#5f9e41");
    ctx.strokeStyle = "#5f9e41"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(592, 250); ctx.lineTo(592, 452); ctx.stroke();
    ctx.strokeStyle = "#c99a1e"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(592, 236); ctx.quadraticCurveTo(600, 340, 594, 448); ctx.stroke();
    arrow(ctx, 594, 420, 594, 462, "#c99a1e", 4, 12);
    label(ctx, "pollen tube", 606, 340, 15, MUTED, "600");
  },
});

/* 11.2.4 pollination strategies — wind vs insect pollen and seed counts */
PLATES.push({
  file: "11-07-pollination-strategies.jpg",
  sec: "11.2.4", en: "Pollination Strategies and Reproductive Success", hi: "परागण की रणनीतियाँ और सफलता",
  chips: ["Wind", "Insect", "Feathery stigma", "Sticky pollen", "Seed set"],
  noteEn: "Wind releases 5–10 lakh pollen grains for 50–200 seeds; an insect-pollinated sunflower releases 20–40 thousand for 800–1000 seeds.",
  noteHi: "वायु 50–200 बीजों के लिए 5–10 लाख पराग छोड़ती है; कीट-परागित सूरजमुखी 800–1000 बीजों के लिए 20–40 हज़ार।",
  draw(ctx) {
    // maize with feathery stigma on the left
    ctx.strokeStyle = "#4b8c4f"; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(180, 520); ctx.lineTo(180, 180); ctx.stroke();
    ctx.fillStyle = "#9ecf7a";
    for (let k = 0; k < 5; k++) {
      ctx.save(); ctx.translate(180, 240 + k * 54); ctx.rotate(k % 2 ? 0.5 : -0.5);
      ctx.beginPath(); ctx.ellipse(0, 0, 16, 54, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    for (let k = 0; k < 9; k++) {
      ctx.strokeStyle = "#e0b155"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(180, 190);
      ctx.quadraticCurveTo(180 + (k - 4) * 12, 150, 180 + (k - 4) * 16, 118 + Math.abs(k - 4) * 6);
      ctx.stroke();
    }
    // drifting pollen grains
    for (let k = 0; k < 26; k++) {
      const x = 210 + ((k * 73) % 200), y = 150 + ((k * 97) % 180);
      ball(ctx, x, y, 3.4, "#f3e2b3", "#c9a54a");
    }
    // sunflower + bee on the right
    const sx = 560, sy = 320;
    ctx.strokeStyle = "#4b8c4f"; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, 540); ctx.stroke();
    ctx.fillStyle = "#f0b64a";
    for (let k = 0; k < 16; k++) {
      ctx.save(); ctx.translate(sx, sy); ctx.rotate((k / 16) * Math.PI * 2);
      ctx.beginPath(); ctx.ellipse(0, -86, 20, 56, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ball(ctx, sx, sy, 62, "#8a5a2b", "#4a2f14");
    for (let k = 0; k < 30; k++) {
      const a = k * 2.39996, rad = 10 + 2.6 * Math.sqrt(k) * 4;
      if (rad > 56) continue;
      ball(ctx, sx + rad * Math.cos(a), sy + rad * Math.sin(a), 3, "#d9b97a", "#7a5322");
    }
    // bee
    ctx.save(); ctx.translate(sx - 96, sy - 78); ctx.rotate(-0.3);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath(); ctx.ellipse(-6, -20, 16, 9, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10, -22, 16, 9, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3b3b3b";
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f0b64a";
    for (const dx of [-10, 6]) { rr(ctx, dx, -18, 9, 36, 4); ctx.fill(); }
    ctx.restore();
    // pollen on the bee's legs
    for (const [dx, dy] of [[-14, 22], [8, 26], [22, 16]]) ball(ctx, sx - 110 + dx, sy - 62 + dy, 5, "#f3e2b3", "#c9a54a");
  },
});

/* 11.2.5 fertilisation and fruit */
PLATES.push({
  file: "11-08-fertilisation-to-fruit.jpg",
  sec: "11.2.5", en: "Fertilisation and Seed Formation", hi: "निषेचन और बीज निर्माण",
  chips: ["Pollen tube", "Fusion", "Zygote", "Ovary → fruit", "Ovule → seed"],
  noteEn: "The pollen tube carries the male gamete to the egg; after fusion the ovary becomes the fruit and each ovule becomes a seed.",
  noteHi: "पराग नलिका नर युग्मक को अंड तक ले जाती है; संलयन के बाद अंडाशय फल और हर बीजांड बीज बनता है।",
  draw(ctx) {
    // pistil with pollen tube down the style
    ctx.strokeStyle = "rgba(120,150,180,0.5)"; ctx.lineWidth = 2;
    ctx.fillStyle = "#ffffff"; rr(ctx, 44, 96, 230, 330, 16); ctx.fill(); ctx.stroke();
    ball(ctx, 152, 132, 18, "#bfe3a4", "#5f9e41");
    ball(ctx, 132, 122, 7, "#f7e2a1", "#c99a1e");
    ctx.strokeStyle = "#5f9e41"; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(152, 150); ctx.lineTo(152, 330); ctx.stroke();
    ctx.strokeStyle = "#c99a1e"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(136, 128); ctx.quadraticCurveTo(168, 240, 154, 330); ctx.stroke();
    ctx.fillStyle = "rgba(207,232,180,0.95)";
    ctx.beginPath(); ctx.ellipse(152, 352, 66, 54, 0, 0, Math.PI * 2); ctx.fill();
    for (const [ox, oy] of [[-24, 348], [18, 340], [-4, 372]]) ball(ctx, 152 + ox, oy, 13, "#f0f7df", "#7d9f56");
    arrow(ctx, 130, 340, 124, 300, "#b2749c", 4, 12);
    label(ctx, "fusion", 60, 300, 16, "#8a4f6c", "700");
    // ovary -> fruit, ovule -> seed
    const fruitX = 400, fruitY = 300;
    shadow(ctx, fruitX - 90, fruitY + 96, 180, 44);
    const g = ctx.createRadialGradient(fruitX - 26, fruitY - 30, 12, fruitX, fruitY, 96);
    g.addColorStop(0, "#f39a3d"); g.addColorStop(1, "#c9541a");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(fruitX, fruitY, 84, 96, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#4b8c4f";
    ctx.beginPath(); ctx.ellipse(fruitX + 34, fruitY - 92, 26, 12, -0.5, 0, Math.PI * 2); ctx.fill();
    // cut half showing seeds
    ctx.fillStyle = "rgba(255,244,224,0.95)";
    ctx.beginPath(); ctx.ellipse(590, 320, 76, 86, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#d98a4a"; ctx.lineWidth = 4; ctx.stroke();
    for (const [ox, oy] of [[-30, -34], [12, -44], [34, -6], [-8, 6], [-34, 30], [18, 44], [44, 26]]) {
      ctx.fillStyle = "#f0d9a8"; ctx.beginPath(); ctx.ellipse(590 + ox, 320 + oy, 11, 7, 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#b08a45"; ctx.lineWidth = 1.5; ctx.stroke();
    }
    label(ctx, "one seed = one ovule", 504, 448, 16, MUTED, "600");
    arrow(ctx, 336, 320, 386, 320, "#b2749c", 3, 12);
  },
});

/* 11.3 external vs internal fertilisation */
PLATES.push({
  file: "11-09-external-internal-fertilisation.jpg",
  sec: "11.3", en: "Sexual Reproduction in Animals", hi: "जन्तुओं में लैंगिक जनन",
  chips: ["External", "Fish and frog", "Internal", "Reptile and bird", "Mammal"],
  noteEn: "Fish and frogs release eggs and sperm into the water; reptiles, birds and mammals fertilise inside the female body.",
  noteHi: "मछली और मेंढक अंड व शुक्राणु जल में छोड़ते हैं; सरीसृप, पक्षी और स्तनधारी मादा के शरीर के भीतर निषेचन करते हैं।",
  draw(ctx) {
    // pond block
    ctx.fillStyle = "rgba(150,205,235,0.45)"; rr(ctx, 44, 300, 300, 200, 18); ctx.fill();
    ctx.strokeStyle = "rgba(95,143,192,0.55)"; ctx.lineWidth = 2; ctx.stroke();
    for (let r = 0; r < 4; r++) {
      ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(194, 250 + r * 12, 130 - r * 18, 8, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // fish
    ctx.save(); ctx.translate(120, 372); ctx.rotate(0.12);
    ctx.fillStyle = "#e08a5a";
    ctx.beginPath(); ctx.ellipse(0, 0, 62, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-58, 0); ctx.lineTo(-96, -26); ctx.lineTo(-96, 26); ctx.closePath(); ctx.fill();
    ball(ctx, 26, -6, 5, "#ffffff", "#ffffff");
    ctx.restore();
    // eggs and sperm clouds
    for (let k = 0; k < 16; k++) ball(ctx, 96 + (k * 37) % 210, 420 + (k * 23) % 60, 6, "#fff7e0", "#e0c98a");
    for (let k = 0; k < 40; k++) ball(ctx, 100 + (k * 53) % 210, 448 + (k * 31) % 40, 2.4, "#bcd6f2", "#7fa7d2");
    label(ctx, "water", 74, 490, 16, "#2f5f96", "700");
    // internal: bird egg on a nest
    ctx.fillStyle = "#c9a677";
    ctx.beginPath(); ctx.ellipse(560, 470, 110, 44, 0, 0, Math.PI * 2); ctx.fill();
    const eg = ctx.createRadialGradient(536, 386, 8, 560, 400, 86);
    eg.addColorStop(0, "#fdf6e6"); eg.addColorStop(1, "#e6d3ae");
    ctx.fillStyle = eg;
    ctx.beginPath(); ctx.ellipse(560, 396, 56, 72, 0, 0, Math.PI * 2); ctx.fill();
    label(ctx, "internal, protected", 470, 548, 16, MUTED, "600");
    arrow(ctx, 352, 400, 470, 400, "#b2749c", 3, 12);
  },
});

/* 11.4 egg numbers vs survival */
PLATES.push({
  file: "11-10-animal-egg-numbers.jpg",
  sec: "11.4", en: "Variation in Animal Strategies", hi: "जन्तु रणनीतियों में विभिन्नता",
  chips: ["Fish", "Frog", "Lizard", "Bird", "Survival"],
  noteEn: "Fish lay hundreds to thousands of eggs, a frog up to 50,000, a lizard 2–20 and a bird 1–15: fewer eggs, more care.",
  noteHi: "मछली सैकड़ों से हज़ारों अंड देती है, मेंढक 50,000 तक, छिपकली 2–20 और पक्षी 1–15: कम अंड, अधिक देखभाल।",
  draw(ctx) {
    const rows = [["Fish", "100s–1000s", "#8fc2e6", 0.95], ["Frog", "5,000–50,000", "#9ed36f", 0.8], ["Lizard", "2–20", "#d8b96a", 0.4], ["Bird", "1–15", "#e0a3bb", 0.22]];
    rows.forEach(([name, cnt, col, frac], i) => {
      const y = 180 + i * 92;
      label(ctx, name, 60, y + 8, 20, INK, "700");
      ctx.fillStyle = "rgba(226,232,240,0.9)";
      rr(ctx, 170, y - 20, 360, 40, 20); ctx.fill();
      ctx.fillStyle = col;
      rr(ctx, 170, y - 20, Math.max(28, 360 * frac), 40, 20); ctx.fill();
      label(ctx, cnt, 546, y + 7, 17, MUTED, "700");
      // an egg cluster whose count reads as the bar
      for (let k = 0; k < Math.round(4 + 14 * frac); k++) {
        ball(ctx, 120 + (k % 5) * 9, y - 6 + Math.floor(k / 5) * 9, 4, "#ffffff", col);
      }
    });
    ctx.strokeStyle = "rgba(178,116,156,0.7)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(64, 540); ctx.lineTo(600, 540); ctx.stroke();
    label(ctx, "egg number falls  →", 64, 570, 16, MUTED, "600");
    label(ctx, "→ parental care rises", 330, 570, 16, "#8a4f6c", "700");
  },
});

/* 11.5 human reproduction overview */
PLATES.push({
  file: "11-11-human-reproduction-overview.jpg",
  sec: "11.5", en: "Reproduction in Human Beings", hi: "मनुष्य में जनन",
  chips: ["Gametes", "Zygote", "Embryo", "Foetus", "Baby"],
  noteEn: "From two gametes to one baby: sperm and egg, then zygote, embryo, foetus and birth, all inside the mother's body.",
  noteHi: "दो युग्मकों से एक शिशु तक: शुक्राणु और अंड, फिर युग्मनज, भ्रूण, फीटस और जन्म, सब माँ के शरीर में।",
  draw(ctx) {
    const stages = [
      { t: "gametes", draw: (x, y) => { ball(ctx, x - 26, y, 22, "#fbe9f1", "#d9a3c0"); ball(ctx, x + 24, y - 6, 9, "#cfe0f5", "#7fa7d2"); ctx.strokeStyle = "#7fa7d2"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 22, y + 6); ctx.quadraticCurveTo(x + 32, y + 18, x + 22, y + 24); ctx.stroke(); } },
      { t: "zygote", draw: (x, y) => { ball(ctx, x, y, 26, "#e5f4e1", "#a8cfa4"); } },
      { t: "embryo", draw: (x, y) => { ball(ctx, x, y, 26, "#e5f4e1", "#a8cfa4"); ball(ctx, x + 8, y - 6, 12, "#e5f4e1", "#a8cfa4"); ball(ctx, x + 2, y + 12, 11, "#e5f4e1", "#a8cfa4"); } },
      { t: "foetus", draw: (x, y) => { ball(ctx, x, y, 30, "#f6e5d6", "#d9b08c"); ctx.strokeStyle = "#b98a63"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + 2, y, 20, -0.4, 2.2); ctx.stroke(); } },
      { t: "baby", draw: (x, y) => { ball(ctx, x, y, 28, "#fbe3d0", "#e0b49a"); ball(ctx, x - 10, y - 4, 3, "#7a4a32", "#7a4a32"); ball(ctx, x + 10, y - 4, 3, "#7a4a32", "#7a4a32"); } },
    ];
    stages.forEach((s, i) => {
      const x = 96 + i * 128, y = 330;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(x, y, 62, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(148,163,184,0.6)"; ctx.lineWidth = 2; ctx.stroke();
      s.draw(x, y);
      label(ctx, s.t, x - ctx.measureText(s.t).width / 2 + 4, y + 96, 17, INK, "700");
      if (i < stages.length - 1) arrow(ctx, x + 66, y, x + 118, y, "rgba(178,116,156,0.7)", 3, 12);
    });
    // uterus outline behind the middle stages
    ctx.strokeStyle = "rgba(178,116,156,0.25)"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(352, 330, 250, 118, 0, 0, Math.PI * 2); ctx.stroke();
  },
});

/* 11.5.1 reproductive maturity */
PLATES.push({
  file: "11-12-reproductive-maturity.jpg",
  sec: "11.5.1", en: "Reproductive Maturity", hi: "जनन परिपक्वता",
  chips: ["Childhood", "Puberty", "Mature organs", "Gametes", "Adulthood"],
  noteEn: "The reproductive organs mature during adolescence and only then begin to make gametes, sperm in the male and eggs in the female.",
  noteHi: "किशोरावस्था में जनन अंग परिपक्व होते हैं और तभी युग्मक बनाने लगते हैं, नर में शुक्राणु और मादा में अंड।",
  draw(ctx) {
    // growth curve
    ctx.strokeStyle = "rgba(148,163,184,0.7)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(80, 520); ctx.lineTo(660, 520); ctx.moveTo(80, 520); ctx.lineTo(80, 150); ctx.stroke();
    ctx.strokeStyle = "#b2749c"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(80, 500);
    ctx.bezierCurveTo(220, 470, 300, 440, 400, 330);
    ctx.bezierCurveTo(470, 260, 540, 220, 660, 190);
    ctx.stroke();
    const pt = (x, y) => { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#b2749c"; ctx.lineWidth = 4; ctx.stroke(); };
    pt(120, 488); pt(300, 440); pt(430, 306); pt(600, 202);
    label(ctx, "growth", 88, 176, 16, MUTED, "600");
    label(ctx, "age →", 600, 546, 16, MUTED, "600");
    // gamete counts start at the pubertal rise
    ctx.fillStyle = "rgba(178,116,156,0.12)"; ctx.fillRect(360, 150, 300, 370);
    label(ctx, "gametes begin", 372, 300, 16, "#8a4f6c", "700");
    for (let k = 0; k < 10; k++) ball(ctx, 400 + (k % 5) * 24, 340 + Math.floor(k / 5) * 26, 7, "#cfe0f5", "#7fa7d2");
    for (let k = 0; k < 4; k++) ball(ctx, 540 + (k % 2) * 30, 344 + Math.floor(k / 2) * 34, 13, "#fbe9f1", "#d9a3c0");
  },
});

/* 11.5.2 male system */
PLATES.push({
  file: "11-13-male-reproductive-system.jpg",
  sec: "11.5.2", en: "The Male Reproductive System", hi: "नर जनन तंत्र",
  chips: ["Testis", "Scrotum", "Vas deferens", "Prostate", "Sperm"],
  noteEn: "The scrotum keeps the testes slightly cool, the vas deferens carries sperm to the urethra, and two glands add fluid.",
  noteHi: "अंडकोश वृषणों को थोड़ा ठंडा रखता है, शुक्रवाहिका शुक्राणु को मूत्रमार्ग तक ले जाती है, और दो ग्रंथियाँ तरल जोड़ती हैं।",
  draw(ctx) {
    // schematic: bladder, vas deferens, prostate, urethra, testis in scrotum
    const px = 330, py = 300;
    // bladder
    ctx.fillStyle = "rgba(240,214,168,0.95)";
    ctx.beginPath(); ctx.ellipse(px - 46, py - 96, 48, 40, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c9a14a"; ctx.lineWidth = 3; ctx.stroke();
    // vas deferens
    ctx.strokeStyle = "#c96a6a"; ctx.lineWidth = 12; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(px - 40, py - 70); ctx.quadraticCurveTo(px + 40, py - 30, px + 30, py + 60); ctx.lineTo(px + 6, py + 150); ctx.stroke();
    // seminal vesicle + prostate
    ctx.fillStyle = "rgba(178,116,156,0.55)";
    ctx.beginPath(); ctx.ellipse(px - 30, py + 20, 34, 46, -0.4, 0, Math.PI * 2); ctx.fill();
    ball(ctx, px + 12, py + 108, 32, "#e5c7d6", "#b2749c");
    // urethra
    ctx.strokeStyle = "#8a97a8"; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(px + 6, py + 130); ctx.lineTo(px + 2, py + 230); ctx.stroke();
    // scrotum + testis
    ctx.fillStyle = "rgba(233,201,179,0.95)";
    ctx.beginPath(); ctx.ellipse(px - 30, py + 226, 74, 58, 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c09a7c"; ctx.lineWidth = 3; ctx.stroke();
    ball(ctx, px - 52, py + 214, 28, "#f2d3c2", "#c98a6a");
    ball(ctx, px - 6, py + 232, 28, "#f2d3c2", "#c98a6a");
    // a sperm cell magnified
    ctx.save(); ctx.translate(560, 220); ctx.rotate(-0.2);
    ball(ctx, 0, 0, 24, "#cfe0f5", "#6f95c4");
    ctx.strokeStyle = "#6f95c4"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(22, 0); ctx.quadraticCurveTo(64, -16, 96, 6); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.92)"; rr(ctx, 500, 168, 190, 120, 14); ctx.fill();
    ctx.strokeStyle = "rgba(148,163,184,0.6)"; ctx.lineWidth = 2; ctx.stroke();
    label(ctx, "head + tail", 528, 262, 15, MUTED, "600");
    arrow(ctx, 470, 250, 512, 232, "rgba(178,116,156,0.8)", 3, 12);
  },
});

/* 11.5.3 female system */
PLATES.push({
  file: "11-14-female-reproductive-system.jpg",
  sec: "11.5.3", en: "The Female Reproductive System", hi: "मादा जनन तंत्र",
  chips: ["Ovary", "Oviduct", "Uterus", "Cervix", "Vagina"],
  noteEn: "Two ovaries feed two oviducts, the uterus between them shelters the foetus, and the narrow cervix opens into the vagina.",
  noteHi: "दो अंडाशय दो अंडवाहिकाओं को जोड़ते हैं, बीच का गर्भाशय फीटस को आश्रय देता है, और संकीर्ण ग्रीवा योनि में खुलती है।",
  draw(ctx) {
    const cx = 360, cy = 320;
    // uterus body
    ctx.fillStyle = "rgba(240,200,214,0.95)";
    ctx.beginPath();
    ctx.moveTo(cx - 96, cy + 40);
    ctx.bezierCurveTo(cx - 110, cy - 60, cx - 60, cy - 96, cx, cy - 96);
    ctx.bezierCurveTo(cx + 60, cy - 96, cx + 110, cy - 60, cx + 96, cy + 40);
    ctx.lineTo(cx + 34, cy + 96); ctx.lineTo(cx - 34, cy + 96); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#c98aa2"; ctx.lineWidth = 3; ctx.stroke();
    // oviducts looped to the ovaries
    ctx.strokeStyle = "#c96a8a"; ctx.lineWidth = 11; ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 92, cy + 10);
      ctx.bezierCurveTo(cx + s * 190, cy - 10, cx + s * 200, cy - 90, cx + s * 150, cy - 120);
      ctx.stroke();
      ball(ctx, cx + s * 148, cy - 132, 26, "#f6e2ea", "#c98aa2");
      // fimbrae
      ctx.strokeStyle = "#c96a8a"; ctx.lineWidth = 4;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath(); ctx.moveTo(cx + s * 148, cy - 132);
        ctx.lineTo(cx + s * (148 + k * 16), cy - 170 + Math.abs(k) * 6); ctx.stroke();
      }
      ctx.strokeStyle = "#c96a8a"; ctx.lineWidth = 11;
    }
    // cervix + vagina
    ctx.fillStyle = "rgba(214,166,186,0.95)";
    rr(ctx, cx - 34, cy + 96, 68, 44, 16); ctx.fill();
    ctx.fillStyle = "rgba(240,200,214,0.9)";
    ctx.beginPath(); ctx.moveTo(cx - 44, cy + 140); ctx.lineTo(cx + 44, cy + 140);
    ctx.lineTo(cx + 30, cy + 250); ctx.lineTo(cx - 30, cy + 250); ctx.closePath(); ctx.fill();
    // an egg in one oviduct
    ball(ctx, cx - 150, cy - 40, 14, "#fbe9f1", "#d9a3c0");
    arrow(ctx, cx - 150, cy - 24, cx - 120, cy + 24, "rgba(178,116,156,0.85)", 3, 12);
  },
});

/* 11.5.4 gametogenesis, sperm vs egg */
PLATES.push({
  file: "11-15-sperm-and-egg.jpg",
  sec: "11.5.4", en: "How Reproductive Cells Are Made", hi: "जनन कोशिकाएँ कैसे बनती हैं",
  chips: ["Meiosis", "23 each", "Millions of sperm", "One large egg", "Zygote 46"],
  noteEn: "Meiosis halves 46 to 23: the male makes millions of tiny motile sperm, the female one large egg that stores food and cannot swim.",
  noteHi: "अर्धसूत्री विभाजन 46 को 23 करता है: नर लाखों नन्हे गतिशील शुक्राणु बनाता है, मादा एक बड़ा अंड जो भोजन संचित करता है और तैर नहीं सकता।",
  draw(ctx) {
    // sperm swarm
    for (let k = 0; k < 26; k++) {
      const x = 80 + (k * 61) % 240, y = 170 + (k * 47) % 300;
      ctx.save(); ctx.translate(x, y); ctx.rotate((k % 7) * 0.4);
      ball(ctx, 0, 0, 8, "#cfe0f5", "#6f95c4");
      ctx.strokeStyle = "#6f95c4"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(7, 0); ctx.quadraticCurveTo(22, -6, 34, 2); ctx.stroke();
      ctx.restore();
    }
    label(ctx, "millions", 84, 512, 17, MUTED, "700");
    // one large egg with stored yolk and corona
    const eg = ctx.createRadialGradient(478, 264, 14, 500, 300, 110);
    eg.addColorStop(0, "#fdf1dd"); eg.addColorStop(1, "#e0bd84");
    ctx.fillStyle = eg;
    ctx.beginPath(); ctx.arc(500, 300, 96, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c9a14a"; ctx.lineWidth = 3; ctx.stroke();
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * Math.PI * 2;
      ball(ctx, 500 + 108 * Math.cos(a), 300 + 108 * Math.sin(a), 8, "#f7e7c6", "#c9a14a");
    }
    ball(ctx, 500, 300, 26, "#fffaf0", "#ecd8b0");
    label(ctx, "stored food, no tail", 426, 448, 16, MUTED, "600");
    // zygote 46
    ball(ctx, 500, 520, 44, "#e5f4e1", "#a8cfa4");
    label(ctx, "46", 488, 527, 18, INK, "700");
    arrow(ctx, 430, 430, 470, 486, "rgba(178,116,156,0.85)", 3, 12);
  },
});

/* 11.5.5 sperm meets egg */
PLATES.push({
  file: "11-16-sperm-meets-egg.jpg",
  sec: "11.5.5", en: "When a Sperm Meets an Egg", hi: "जब शुक्राणु अंड से मिलता है",
  chips: ["Ovulation", "Oviduct", "One sperm", "Zygote divides", "Implantation"],
  noteEn: "One egg is released, one sperm fuses with it in the oviduct, and the dividing zygote implants in the prepared lining of the uterus.",
  noteHi: "एक अंड निकलता है, अंडवाहिका में एक शुक्राणु उससे मिलता है, और बँटता युग्मनज गर्भाशय की तैयार परत में स्थापित होता है।",
  draw(ctx) {
    // ovary with ovulation
    ball(ctx, 132, 300, 62, "#f6e2ea", "#c98aa2");
    for (const [ox, oy] of [[-20, -14], [10, -24], [22, 8], [-8, 20]]) ball(ctx, 132 + ox, 300 + oy, 11, "#fbe9f1", "#d9a3c0");
    ball(ctx, 196, 250, 17, "#fbe9f1", "#d9a3c0");
    arrow(ctx, 150, 274, 186, 258, "#b2749c", 4, 12);
    // oviduct funnel
    ctx.strokeStyle = "#c96a8a"; ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(212, 262); ctx.bezierCurveTo(300, 300, 340, 380, 430, 360); ctx.stroke();
    // egg in the tube with sperm arriving
    ball(ctx, 330, 336, 30, "#fdf1dd", "#e0bd84");
    for (let k = 0; k < 7; k++) {
      const x = 260 + k * 16, y = 300 - k * 6;
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.6);
      ball(ctx, 0, 0, 6, "#cfe0f5", "#6f95c4");
      ctx.strokeStyle = "#6f95c4"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(20, 0); ctx.stroke();
      ctx.restore();
    }
    // zygote dividing as it travels
    ball(ctx, 492, 356, 20, "#e5f4e1", "#a8cfa4");
    ball(ctx, 528, 356, 20, "#e5f4e1", "#a8cfa4");
    arrow(ctx, 452, 358, 470, 358, "#b2749c", 3, 10);
    // uterus with implantation
    ctx.fillStyle = "rgba(240,200,214,0.8)";
    ctx.beginPath(); ctx.ellipse(600, 340, 86, 100, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c98aa2"; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = "rgba(178,80,110,0.5)"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(600, 340, 70, -0.6, 1.8); ctx.stroke();
    ball(ctx, 578, 300, 13, "#dff0da", "#8dbf8a");
    label(ctx, "implantation", 508, 468, 16, "#8a4f6c", "700");
  },
});

/* 11.5.6 menstrual cycle */
PLATES.push({
  file: "11-17-menstrual-cycle.jpg",
  sec: "11.5.6", en: "When an Egg Is Not Fertilised", hi: "जब अंड निषेचित नहीं होता",
  chips: ["Day 1–5 shed", "Day 6–14 rebuild", "Day 14 ovulation", "Day 15–28 thicken", "Repeat"],
  noteEn: "Without fertilisation the lining sheds for three to seven days, and the cycle repeats every 21 to 35 days.",
  noteHi: "निषेचन न होने पर परत तीन से सात दिन टूटती है, और चक्र 21 से 35 दिन में दोहराता है।",
  draw(ctx) {
    // 28-day ring
    const cx = 350, cy = 330, R = 150;
    const segs = [["#d76a8a", 5], ["#e0b64a", 9], ["#7fb069", 1], ["#8fa8d0", 13]];
    let a0 = -Math.PI / 2;
    for (const [col, days] of segs) {
      const a1 = a0 + (days / 28) * Math.PI * 2;
      ctx.strokeStyle = col; ctx.lineWidth = 34; ctx.lineCap = "butt";
      ctx.beginPath(); ctx.arc(cx, cy, R, a0, a1); ctx.stroke();
      a0 = a1;
    }
    ball(ctx, cx, cy, 74, "#ffffff", "#eef2f7");
    label(ctx, "28 days", cx - 40, cy + 8, 22, INK, "700");
    // day chips on the ring
    const days = [["1–5", -Math.PI / 2 + 0.3], ["6–14", Math.PI / 2 - 0.5], ["14", 1.75 * Math.PI], ["15–28", 0.35 * Math.PI]];
    for (const [txt, ang] of days) {
      label(ctx, txt, cx + (R + 44) * Math.cos(ang) - 22, cy + (R + 44) * Math.sin(ang) + 6, 16, MUTED, "700");
    }
    // lining thickness against the days
    ctx.strokeStyle = "rgba(148,163,184,0.6)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(548, 500); ctx.lineTo(670, 500); ctx.stroke();
    ctx.fillStyle = "rgba(215,106,138,0.55)";
    const th = [6, 12, 22, 34, 40, 34, 18, 8];
    th.forEach((h, i) => { rr(ctx, 552 + i * 14, 500 - h * 2.6, 10, h * 2.6, 4); ctx.fill(); });
    label(ctx, "lining", 566, 528, 15, MUTED, "600");
  },
});

/* 11.5.7 pregnancy and childbirth */
PLATES.push({
  file: "11-18-pregnancy-childbirth.jpg",
  sec: "11.5.7", en: "Pregnancy and Childbirth", hi: "गर्भावस्था और प्रसव",
  chips: ["1st trimester", "Foetus", "2nd trimester", "3rd trimester", "Birth"],
  noteEn: "Nine months in three trimesters: organs form first, the foetus grows and moves next, and contractions push it out at birth.",
  noteHi: "नौ महीने तीन तिमाहियों में: पहले अंग बनते हैं, फिर फीटस बढ़ता व हिलता है, और जन्म पर संकुचन उसे बाहर धकेलते हैं।",
  draw(ctx) {
    const panel = (x, label_, size, babyRot) => {
      ctx.fillStyle = "#ffffff"; rr(ctx, x, 150, 170, 330, 16); ctx.fill();
      ctx.strokeStyle = "rgba(148,163,184,0.55)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "rgba(240,200,214,0.85)";
      ctx.beginPath(); ctx.ellipse(x + 85, 320, 62, 112, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(x + 85, 330); ctx.rotate(babyRot);
      ball(ctx, 0, 0, size, "#f6e5d6", "#d9b08c");
      ball(ctx, size * 0.45, -size * 0.7, size * 0.62, "#f6e5d6", "#d9b08c");
      ctx.restore();
      label(ctx, label_, x + 56, 508, 16, INK, "700");
    };
    panel(64, "1st", 16, 0.1);
    panel(250, "2nd", 28, 0.5);
    panel(436, "3rd", 38, 3.0);
    arrow(ctx, 596, 320, 646, 320, "rgba(178,116,156,0.85)", 3, 12);
    // birth arrow
    ctx.strokeStyle = "rgba(178,116,156,0.6)"; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.moveTo(646, 400); ctx.lineTo(646, 500); ctx.stroke(); ctx.setLineDash([]);
    label(ctx, "contractions", 560, 470, 15, MUTED, "600");
  },
});

/* 11.5.8 mother's health */
PLATES.push({
  file: "11-19-mother-health-pregnancy.jpg",
  sec: "11.5.8", en: "Mother's Health during Pregnancy", hi: "गर्भावस्था में माँ का स्वास्थ्य",
  chips: ["Balanced diet", "Check-ups", "Rest", "Family support", "Breast milk"],
  noteEn: "A balanced diet, regular check-ups, rest and family support protect the mother; after birth breast milk feeds and protects the baby.",
  noteHi: "संतुलित आहार, नियमित जाँच, विश्राम और परिवार का सहयोग माँ की रक्षा करते हैं; जन्म के बाद माँ का दूध शिशु को पोषण व सुरक्षा देता है।",
  draw(ctx) {
    // diet plate
    ball(ctx, 150, 330, 92, "#ffffff", "#e6eef7");
    ctx.strokeStyle = "rgba(148,163,184,0.8)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(150, 330, 92, 0, Math.PI * 2); ctx.stroke();
    ball(ctx, 120, 300, 26, "#f2c14e", "#c98a1a");
    ball(ctx, 178, 312, 22, "#7fb069", "#3f7a3a");
    ball(ctx, 140, 366, 24, "#e07a5f", "#a8442a");
    ball(ctx, 186, 360, 18, "#e6e0f8", "#9f8ecb");
    // check-up: stethoscope loop
    ctx.strokeStyle = "#3b3b3b"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(330, 330, 54, -0.6, 3.4); ctx.stroke();
    ctx.strokeStyle = "#3b3b3b"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(330, 384); ctx.quadraticCurveTo(360, 430, 400, 430); ctx.stroke();
    ball(ctx, 404, 430, 14, "#e6eef7", "#7a8798");
    // rest: crescent moon
    ctx.fillStyle = "#7fa7d2";
    ctx.beginPath(); ctx.arc(520, 320, 56, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(546, 300, 48, 0, Math.PI * 2); ctx.fill();
    // family support: three linked dots
    for (const [x, y, r] of [[590, 430, 20], [632, 452, 16], [566, 454, 16]]) ball(ctx, x, y, r, "#f6d1e0", "#c0507f");
    ctx.strokeStyle = "rgba(192,80,127,0.6)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(590, 430); ctx.lineTo(632, 452); ctx.moveTo(590, 430); ctx.lineTo(566, 454); ctx.stroke();
  },
});

/* 11.5.9 sexual maturity vs emotional maturity */
PLATES.push({
  file: "11-20-two-timetables.jpg",
  sec: "11.5.9", en: "What Sexual Maturity Means", hi: "यौन परिपक्वता का अर्थ",
  chips: ["Body matures", "Can reproduce", "Emotions later", "Decisions", "Responsibility"],
  noteEn: "The body becomes capable of reproduction before the person is ready for adult responsibility; emotional maturity takes longer.",
  noteHi: "शरीर वयस्क ज़िम्मेदारी के लिए तैयार होने से पहले प्रजनन योग्य हो जाता है; भावनात्मक परिपक्वता अधिक समय लेती है।",
  draw(ctx) {
    // two timelines
    const line = (y, col, txt, frac) => {
      ctx.strokeStyle = "rgba(148,163,184,0.6)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(90, y); ctx.lineTo(620, y); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 12; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(90, y); ctx.lineTo(90 + 530 * frac, y); ctx.stroke();
      label(ctx, txt, 90, y - 26, 18, col, "700");
      ball(ctx, 90 + 530 * frac, y, 13, "#ffffff", col);
      arrow(ctx, 90 + 530 * frac + 20, y, 90 + 530 * frac + 54, y, col, 3, 12);
    };
    line(220, "#b2749c", "sexual maturity", 0.42);
    line(400, "#5f8fc0", "emotional maturity", 0.8);
    ctx.strokeStyle = "rgba(178,116,156,0.35)"; ctx.lineWidth = 2; ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.moveTo(90 + 530 * 0.42, 180); ctx.lineTo(90 + 530 * 0.42, 440); ctx.stroke();
    ctx.setLineDash([]);
    label(ctx, "body ready", 260, 470, 15, MUTED, "600");
    label(ctx, "judgement ready", 420, 470, 15, MUTED, "600");
  },
});

/* 11.5.10 contraception and STIs */
PLATES.push({
  file: "11-21-contraception-and-sti.jpg",
  sec: "11.5.10", en: "Preventing Unwanted Pregnancy and Infection", hi: "अनचाही गर्भावस्था और संक्रमण से बचाव",
  chips: ["Condom", "Oral pills", "Copper-T", "Surgery", "STI risk"],
  noteEn: "Only the condom blocks both infection and sperm; pills, the copper-T and surgery act on pregnancy alone.",
  noteHi: "केवल कंडोम संक्रमण और शुक्राणु दोनों रोकता है; गोलियाँ, ताम्र-टी और शल्य विधि केवल गर्भावस्था पर काम करते हैं।",
  draw(ctx) {
    // condom packet + rolled ring
    ctx.fillStyle = "rgba(95,143,192,0.18)"; rr(ctx, 70, 170, 150, 190, 14); ctx.fill();
    ctx.strokeStyle = "#5f8fc0"; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = "#7fa7d2"; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(145, 250, 40, 0, Math.PI * 2); ctx.stroke();
    label(ctx, "barrier", 118, 386, 16, "#2f5f96", "700");
    // blister of pills
    ctx.fillStyle = "#ffffff"; rr(ctx, 270, 180, 130, 160, 12); ctx.fill();
    ctx.strokeStyle = "rgba(148,163,184,0.7)"; ctx.lineWidth = 2; ctx.stroke();
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      ball(ctx, 296 + c * 40, 208 + r * 34, 13, "#ffffff", "#cbd5e1");
      ctx.strokeStyle = "rgba(148,163,184,0.8)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(296 + c * 40, 208 + r * 34, 13, 0, Math.PI * 2); ctx.stroke();
    }
    label(ctx, "hormones", 284, 386, 16, "#2f5f96", "700");
    // copper-T
    ctx.strokeStyle = "#c96a3a"; ctx.lineWidth = 10; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(500, 190); ctx.lineTo(500, 300); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(470, 196); ctx.lineTo(530, 196); ctx.stroke();
    for (const [x, y] of [[494, 232], [506, 244], [494, 258]]) { ball(ctx, x, y, 12, "#e0a06a", "#a5491f"); }
    label(ctx, "in the uterus", 462, 386, 16, "#2f5f96", "700");
    // infection prevention shield
    ctx.strokeStyle = "rgba(178,116,156,0.85)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(600, 180); ctx.lineTo(660, 180); ctx.lineTo(660, 250);
    ctx.quadraticCurveTo(630, 300, 600, 250); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = "rgba(178,116,156,0.12)"; ctx.fill();
    label(ctx, "barrier only", 574, 386, 15, "#8a4f6c", "700");
  },
});

/* --- render -------------------------------------------------------------- */
function renderPlate(p) {
  const cv = createCanvas(W * SS, H * SS);
  const ctx = cv.getContext("2d");
  ctx.scale(SS, SS);
  bench(ctx);
  ctx.save();
  // keep drawings inside the left bench panel
  rr(ctx, 20, 26, 690, 620, 22); ctx.clip();
  p.draw(ctx);
  ctx.restore();
  infoCard(ctx, p.sec, p.en, p.hi, p.chips, p.noteEn, p.noteHi);
  // frame
  ctx.strokeStyle = "rgba(30,58,95,0.35)"; ctx.lineWidth = 3;
  rr(ctx, 6, 6, W - 12, H - 12, 12); ctx.stroke();
  const out = createCanvas(W, H);
  out.getContext("2d").drawImage(cv, 0, 0, W, H);
  return out;
}

const onlyArg = process.argv.indexOf("--only");
const only = onlyArg > -1 && process.argv[onlyArg + 1]
  ? new Set(process.argv[onlyArg + 1].split(",").map(s => s.trim())) : null;

fs.mkdirSync(OUT, { recursive: true });
let n = 0;
for (const p of PLATES) {
  if (only && !only.has(p.file) && !only.has(p.file.replace(/\.jpg$/, ""))) continue;
  const cv = renderPlate(p);
  fs.writeFileSync(path.join(OUT, p.file), cv.toBuffer("image/jpeg", 88));
  n++;
  console.log(`built ${p.file}  § ${p.sec}  ${p.en}`);
}
console.log(`${n} plate(s) written to assets/2d/c9_reproduction9/`);
