#!/usr/bin/env node
/* Exploration Chapter 1 runtime/model/EVPACK contract.
   Loads the same generated WORLDS chain and A3 evaluator used by the reader,
   checks exact unit conversions and exhaustively proves challenge reachability
   over every declared slider step (no sampling-only reachability claim). */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const ROOT = path.resolve(__dirname, "..");
const sourceOnly = process.argv.includes("--source-only");
const load = f => fs.readFileSync(path.join(ROOT, "src", f), "utf8");
const ctx = {
  console, QZP: e => ({ html: s => s }), WY: o => o, FX: e => String(e),
  BI: a => a, LAB: {}, BLOCKS: {}, CHAPTER_PACKS: { IX: [], X: [] }, STUDENT_CHAPTERS: [],
  EV_SYLLABUS: {}, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), window: {}, EV: { lang: "en" }
};
vm.createContext(ctx);
for (const f of ["spec.js", "light_chapter.js", "carbon_chapter.js", "chapters_generated.js", "atlas_blocks.js"]) {
  vm.runInContext(load(f), ctx, { filename: f });
}
vm.runInContext(`globalThis.__EX = {
  spreads: WORLDS.c9_exploration,
  model: (params, i) => atlasModel(params, WORLDS.c9_exploration[i]),
  raw: (expr, vars) => A3eval(expr, vars)
};`, ctx);
const ex = ctx.__EX;
assert(ex && ex.spreads.length === 6, "six-spread runtime Exploration world missing");
vm.runInContext(`EV.lang = "both"; globalThis.__NORMALIZED_EX = getWorld("c9_exploration");`, ctx);
const normalized = ctx.__NORMALIZED_EX;
assert(normalized.spreads.every(sp => sp.scene.controls.every(c => typeof c.label === "function" &&
  /[\u0900-\u097f]/.test(c.label(sp)))), "getWorld stripped bilingual slider-label functions");
assert(ex.spreads.every(sp => sp.index === undefined), "getWorld normalization mutated authored WORLDS");
assert.deepStrictEqual(Array.from(ex.spreads, s => s.id),
  [1, 2, 3, 4, 5, 6].map(i => "c9_exploration_1_" + i), "stable Exploration spread IDs drifted");
assert.deepStrictEqual(Array.from(ex.spreads, s => s.section), ["1.1", "1.2", "1.3", "1.4", "1.5", "1.6"]);
const deva = /[\u0900-\u097f]/;
const defaults = sp => Object.fromEntries(sp.scene.controls.map(c => [c.id, c.value]));
const near = (actual, expected, tolerance, message) =>
  assert(Math.abs(actual - expected) <= tolerance, `${message}: got ${actual}, expected ${expected}±${tolerance}`);

// Worked examples and dimensional conversions, evaluated by production A3eval.
let sp = ex.spreads[1], vars = defaults(sp), reads = ex.model(vars, 1).readouts;
assert.deepStrictEqual(Array.from(reads, r => r.value + " " + r.unit), ["12 min", "4 min", "16 min"],
  "Activity 1.1 worked commute no longer agrees with its lab");
vars = { d: 4, v: 6, s: 12 };
near(ex.model(vars, 1).r2, 52, 1e-9, "commute endpoint");
sp = ex.spreads[2]; vars = defaults(sp);
const lightSeconds = ex.raw(sp.scene.readouts[0].expr, vars);
near(lightSeconds, 150e9 / 299792458, 1e-9, "million-km → metres conversion");
near(lightSeconds, 500.3461427972281, 1e-9, "150 million km light-time regression");
near(ex.raw(sp.scene.readouts[1].expr, vars) * 60, lightSeconds, 1e-9, "seconds/minutes consistency");
assert.strictEqual(ex.model(vars, 2).r0, 500, "reader must display ≈500 s, not 0.5 s");
assert(ex.model({ d: 180 }, 2).r0 >= 600, "600 s light-time challenge must be reachable");
sp = ex.spreads[4]; vars = defaults(sp); reads = ex.model(vars, 4).readouts;
assert.deepStrictEqual(Array.from(reads, r => r.value + " " + r.unit),
  ["20160 breaths/day", "10080 L/day", "8640 L/day", "1440 L/day"], "breathing base estimate drift");
assert(ex.model({ r: 14, v: 0.4, b: 3 }, 4).r3 <= 1000, "breathing method-gap challenge unreachable");

// Every discrete slider tuple: finite outputs + at least one reachable target.
let tuplesChecked = 0;
for (let i = 0; i < ex.spreads.length; i++) {
  sp = ex.spreads[i];
  assert.strictEqual(sp.scene.type, "atlas");
  assert(sp.scene.controls.length && sp.scene.readouts.length, `§${sp.section}: custom controls/readouts missing`);
  assert(sp.labelsHi.length === sp.scene.fig.labels.length && sp.labelsHi.every(x => deva.test(x)),
    `§${sp.section}: bilingual figure labels drift`);
  assert(sp.predict.a === sp.predictHi.a && sp.predict.options.length === 3 &&
    new Set(sp.predict.options).size === 3 && new Set(sp.predictHi.options).size === 3,
    `§${sp.section}: quiz parity drift`);
  const axes = sp.scene.controls.map(c => {
    const out = [];
    for (let k = 0; k <= Math.floor((c.max - c.min) / c.step + 1e-9); k++) {
      out.push(+(c.min + k * c.step).toFixed(8));
    }
    return { id: c.id, values: out };
  });
  let reachable = false, combinations = 0;
  const walk = (axis, current) => {
    if (axis < axes.length) {
      for (const value of axes[axis].values) walk(axis + 1, Object.assign(current, { [axes[axis].id]: value }));
      return;
    }
    combinations++;
    const model = ex.model(Object.assign({}, current), i);
    assert(model.readouts.every(r => Number.isFinite(Number(r.value)) && r.label && r.unit),
      `§${sp.section}: non-finite/unlabelled readout at ${JSON.stringify(current)}`);
    sp.scene.readouts.forEach((r, k) => {
      const raw = ex.raw(r.expr, current);
      assert(Number.isFinite(raw), `§${sp.section}: raw expression failed`);
      const dec = Math.abs(raw) < 10 && Math.abs(raw % 1) > 0.001 ? 2 : (Math.abs(raw) < 100 ? 1 : 0);
      assert.strictEqual(model.readouts[k].value, String(+raw.toFixed(dec)),
        `§${sp.section} ${r.label} display rounding`);
    });
    const target = sp.challenge.target, got = model[target.key];
    if (target.op === "gte" && got >= target.value) reachable = true;
    if (target.op === "lte" && got <= target.value) reachable = true;
    if (target.op === "eq" && got === target.value) reachable = true;
  };
  walk(0, {});
  tuplesChecked += combinations;
  assert(reachable, `§${sp.section}: challenge ${JSON.stringify(sp.challenge.target)} unreachable across ${combinations} states`);
}

// Declarative pack mirrors all six spreads/parts and meets the 20-MCQ baseline.
const diskPack = JSON.parse(fs.readFileSync(path.join(ROOT, "authoring/packs/c9_exploration.json"), "utf8"));
const captions = JSON.parse(fs.readFileSync(path.join(ROOT, "authoring/exploration_captions.json"), "utf8"));
assert.strictEqual(diskPack.sections.length, 6);
assert.strictEqual(diskPack["3d_blocks"].length, 6);
assert.strictEqual(diskPack.quiz.length, 20);
assert.strictEqual(new Set(diskPack.quiz.map(q => q.id)).size, 20);
assert.strictEqual(new Set(diskPack.quiz.map(q => q.q_en)).size, 20);
assert(diskPack.quiz.every(q => deva.test(q.q_hi) && q.options_en.length === 3 && q.options_hi.length === 3 &&
  q.why_en && deva.test(q.why_hi) && q.options_en[q.a] && q.options_hi[q.a]), "incomplete Exploration bilingual quiz");
const partIds = new Set();
ex.spreads.forEach((spread, i) => {
  const block = diskPack["3d_blocks"][i];
  assert.strictEqual(block.spread, i);
  assert.deepStrictEqual(Array.from(block.spec.parts, p => p.label_en), Array.from(spread.scene.fig.labels));
  block.spec.parts.forEach((part, j) => {
    assert(!partIds.has(part.id)); partIds.add(part.id);
    const [en, hi, defEn, defHi] = captions[spread.section][j];
    assert.deepStrictEqual(diskPack.bilingual_captions[part.id],
      { title_en: en, title_hi: hi, definition_en: defEn, definition_hi: defHi });
  });
  assert.deepStrictEqual(diskPack.quiz[i], {
    id: "q_" + i, q_en: spread.predict.q, q_hi: spread.predictHi.q,
    options_en: Array.from(spread.predict.options), options_hi: Array.from(spread.predictHi.options),
    a: spread.predict.a, why_en: spread.predict.why, why_hi: spread.predictHi.why
  });
});
assert.strictEqual(partIds.size, 30);
assert.strictEqual(Object.keys(diskPack.bilingual_captions).length, 30);

if (!sourceOnly) {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const embedded = html.match(/<script type="application\/json" id="ev-pack-c9_exploration"[^>]*>([\s\S]*?)<\/script>/);
  assert(embedded, "Exploration EVPACK missing from built index.html");
  assert.deepStrictEqual(JSON.parse(embedded[1]), diskPack, "built Exploration EVPACK differs from disk");
  assert(/id="ev-pack-c9_exploration"[^>]*data-pack-sections="6"[^>]*data-pack-quiz="20"/.test(html),
    "built Exploration EVPACK metadata stale");
  assert(!html.includes("function explLab("), "retired generic Exploration popup implementation still bundled");
  assert(html.includes("d*1000000000/299792458"), "corrected light conversion missing from built reader");
}
console.log(`PASS exploration_labs${sourceOnly ? " --source-only" : ""}: 6 stable spreads · ` +
  `${tuplesChecked} exhaustive slider states · 150 million km = ${lightSeconds.toFixed(3)} s · ` +
  "all challenges reachable · 20 bilingual MCQs · 30 part captions · EVPACK parity");
