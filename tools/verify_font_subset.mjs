#!/usr/bin/env node
/** Render every Hindi string in the repo twice — with the shipped full font and
 *  with the text-subset font — and assert the pixels are identical. Devanagari
 *  needs GSUB/GPOS shaping, so this is the only safe way to accept a subset. */
import fs from "node:fs";
import { createRequire } from "node:module";
import crypto from "node:crypto";

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require("@napi-rs/canvas");

const [fullPath, subsetPath] = process.argv.slice(2);
const strings = JSON.parse(fs.readFileSync("/tmp/deva_strings.json", "utf8"));

GlobalFonts.registerFromPath(fullPath, "DevaFull");
GlobalFonts.registerFromPath(subsetPath, "DevaSub");

const W = 1400, LINE = 64, SIZE = 30;
function render(fontFamily, text) {
  const c = createCanvas(W, LINE);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, LINE);
  ctx.fillStyle = "#000";
  ctx.font = `${SIZE}px "${fontFamily}"`;
  ctx.fillText(text, 4, 44);
  return c.toBuffer("image/png");
}

let checked = 0, bad = [];
for (const s of strings) {
  for (const t of [s, s.replace(/\s+/g, " ").trim()]) {
    const a = render("DevaFull", t), b = render("DevaSub", t);
    checked++;
    if (!a.equals(b)) bad.push({ text: t, full: crypto.createHash("sha1").update(a).digest("hex").slice(0, 10), sub: crypto.createHash("sha1").update(b).digest("hex").slice(0, 10) });
  }
}
// the punctuation and digits the plates rely on
for (const t of ["।॥ 0123456789 · — – ( ) % + ×", "कि की कु कू के कै को कौ कं कः क्ष त्र ज्ञ श्र"]) {
  const a = render("DevaFull", t), b = render("DevaSub", t);
  checked++;
  if (!a.equals(b)) bad.push({ text: t });
}
if (bad.length) {
  console.error(`FAIL font subset: ${bad.length}/${checked} strings render differently`);
  console.error(JSON.stringify(bad.slice(0, 5), null, 1));
  process.exit(1);
}
console.log(`PASS font subset: ${checked} renderings pixel-identical (full ${fs.statSync(fullPath).size} B -> subset ${fs.statSync(subsetPath).size} B)`);
