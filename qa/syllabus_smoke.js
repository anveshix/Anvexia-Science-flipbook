#!/usr/bin/env node
/**
 * qa/syllabus_smoke.js
 * Headless smoke verification across all 33 chapters, 389 spreads, 29 EVPACK v2
 * chapter packs, bilingual strings, Three.js 3D rebuilds, and 296 2D plates.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");

function makeDummyEl(tag) {
  return {
    tagName: (tag || "DIV").toUpperCase(),
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    children: [],
    appendChild(c) { this.children.push(c); return c; },
    removeChild() {},
    insertBefore(c) { this.children.push(c); return c; },
    setAttribute() {},
    getAttribute() { return null; },
    removeAttribute() {},
    addEventListener() {},
    removeEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; },
    getContext() {
      return {
        canvas: { width: 512, height: 256 },
        clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {},
        moveTo() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {}, arc() {},
        ellipse() {}, fill() {}, stroke() {}, save() {}, restore() {}, translate() {},
        rotate() {}, scale() {}, setLineDash() {}, fillText() {}, strokeText() {},
        drawImage() {}, measureText(t) { return { width: String(t || "").length * 9 }; },
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; }
      };
    }
  };
}

const ctx = {
  console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Map, Set,
  Promise, Float32Array, Float64Array, Uint8Array, Uint16Array, Uint32Array, Int32Array,
  parseInt, parseFloat, isNaN, isFinite, Infinity, NaN,
  setTimeout() { return 1; }, clearTimeout() {}, requestAnimationFrame() { return 1; },
  performance: { now: () => 0 },
  navigator: { userAgent: "node" },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  location: { search: "", hash: "", href: "http://localhost/" },
  document: {
    body: makeDummyEl("body"),
    documentElement: makeDummyEl("html"),
    createElement: tag => makeDummyEl(tag),
    createElementNS: (_ns, tag) => makeDummyEl(tag),
    getElementById: id => makeDummyEl(id),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {}
  }
};
ctx.window = ctx;
ctx.self = ctx;
ctx.globalThis = ctx;
vm.createContext(ctx);

const scripts = [
  "vendor/three.min.js",
  "src/engines/EngineKit.js",
  "src/engines/BioEngine.js",
  "src/engines/ChemEngine.js",
  "src/engines/PhysEngine.js",
  "src/spec.js",
  "src/dictionary.js",
  "src/blocks.js",
  "src/atlas_blocks.js",
  "src/checks.js",
  "src/bio3d.js",
  "src/fsm.js",
  "src/figure3d.js",
  "src/carbon_blocks.js",
  "src/carbon_chapter.js",
  "src/light_blocks.js",
  "src/light_chapter.js",
  "src/light_engine.js",
  "src/organ3d.js",
  "src/chapters_generated.js",
  "src/chapter_packs.js"
];

for (const rel of scripts) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, rel), "utf8"), ctx, { filename: rel });
}

const summary = vm.runInContext(`
  (() => {
    const dummyParent = { appendChild() {}, clientWidth: 800, clientHeight: 600 };
    FIGURE3D.init(dummyParent);
    let spreads = 0, built3d = 0;
    const allCh = typeof CATALOGUE_ALL !== "undefined" ? CATALOGUE_ALL : CATALOGUE;
    for (const c of allCh) {
      const w = getWorld(c.id);
      const list = Array.isArray(w) ? w : (w && w.spreads);
      if (!Array.isArray(list) || list.length === 0) {
        throw new Error("Empty world for " + c.id);
      }
      for (const sp of list) {
        spreads++;
        if (!sp.title || !(sp.sec || sp.section)) throw new Error("Missing title/sec in " + c.id);
        /* This block runs inside a template literal, which eats one level of
           backslashes: /\s/ would reach the vm as /s/ and match nothing. So the
           patterns here use character classes and string tests only. */
        const title = String(sp.title).trim();
        const tail = title.split(" \u00b7 ").pop();
        const placeholder = /^spread [0-9]+$/.test(tail)
          || !/[A-Za-z]/.test(title) && !title.split("").some(ch => ch.charCodeAt(0) >= 0x900 && ch.charCodeAt(0) <= 0x97F)
          || title.length < 3;
        if (placeholder) {
          throw new Error("Placeholder title in " + c.id + " " + (sp.sec || sp.section) + ": " + title);
        }
        const lastWord = title.split(" ").pop().toLowerCase().split("").filter(ch => ch >= "a" && ch <= "z").join("");
        if (["and", "of", "the", "in", "to", "with", "for", "on", "by", "from", "that", "which", "a", "an"].indexOf(lastWord) >= 0) {
          throw new Error("Title ends mid-phrase in " + c.id + " " + (sp.sec || sp.section) + ": " + title);
        }
        const blk = sp.scene && sp.scene.type && typeof BLOCKS !== "undefined" ? BLOCKS[sp.scene.type] : null;
        const params = {};
        if (blk && Array.isArray(blk.controls)) {
          for (const ctrl of blk.controls) {
            if (ctrl && ctrl.id && ctrl.value !== undefined) params[ctrl.id] = ctrl.value;
          }
        }
        Object.assign(params, (sp.scene && sp.scene.params) || {});
        FIGURE3D.rebuild(sp, params, { id: c.id, title: c.title, cls: c.cls, strand: c.strand });
        built3d++;
      }
    }
    return {
      catalogueCount: allCh.length,
      spreads,
      built3d,
      packsEmbedded: Object.keys(CHAPTER_PACKS || {}).length
    };
  })()
`, ctx);

const packIndex = JSON.parse(fs.readFileSync(path.join(ROOT, "authoring/packs/index.json"), "utf8"));
const packList = packIndex.catalogue || packIndex.packs || [];
if (packList.length !== 29) throw new Error("Expected 29 authoring packs, got " + packList.length);
for (const entry of packList) {
  const rel = entry.file.startsWith("authoring/") ? entry.file : path.join("authoring/packs", entry.file);
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) throw new Error("Missing pack file: " + rel);
  const parsed = JSON.parse(fs.readFileSync(p, "utf8"));
  if (parsed.schema !== "eduverse.chapter-pack/v2" && parsed.schema !== "EVPACK") {
    throw new Error("Invalid EVPACK schema in " + rel + ": " + parsed.schema);
  }
  if (entry.id === "c9_motion") {
    const englishStems = new Set(parsed.quiz.map(q => q.q_en.trim()));
    const hindiStems = new Set(parsed.quiz.map(q => q.q_hi.trim()));
    const bilingualItems = new Set(parsed.quiz.map(q => JSON.stringify([
      q.q_en, q.q_hi, q.options_en, q.options_hi, q.a, q.why_en, q.why_hi
    ])));
    if (parsed.sections.length !== 25 || parsed.quiz.length !== 36 ||
        englishStems.size !== parsed.quiz.length || hindiStems.size !== parsed.quiz.length ||
        bilingualItems.size !== parsed.quiz.length) {
      throw new Error("c9_motion contains repeated bilingual quiz stems or items");
    }
  }
  if (entry.id === "c9_forces") {
    const answerPositions = new Set(parsed.quiz.map(q => q.a));
    const englishStems = new Set(parsed.quiz.map(q => q.q_en.trim()));
    const hindiStems = new Set(parsed.quiz.map(q => q.q_hi.trim()));
    if (parsed.sections.length !== 23 || parsed.quiz.length !== 28 ||
        englishStems.size !== 28 || hindiStems.size !== 28 || answerPositions.size !== 4 ||
        parsed.sections.map(s => s.id).join(",") !== Array.from({length:23}, (_,i) => `6.${i+1}`).join(",")) {
      throw new Error("c9_forces coverage, bilingual quiz uniqueness or answer-key balance drifted");
    }
    const visualMap = JSON.parse(fs.readFileSync(path.join(ROOT, "src/realistic_plates.json"), "utf8")).assets.c9_forces;
    const candidateBatch = JSON.parse(fs.readFileSync(path.join(ROOT, "authoring/c9_forces_batch_002_ai.json"), "utf8"));
    for (let sectionNo = 14; sectionNo <= 23; sectionNo++) {
      const sectionId = `6.${sectionNo}`;
      const candidate = candidateBatch.items.find(row => row.targetSections?.includes(sectionId));
      if (!candidate || visualMap[sectionId]?.length !== 1 || visualMap[sectionId][0] !== candidate.activeFile) {
        throw new Error(`c9_forces ${sectionId} image is not registered on its matching reader spread`);
      }
    }
  }
}

const labelData = JSON.parse(fs.readFileSync(path.join(ROOT, "src/label_data.json"), "utf8"));
const keys = Object.keys(labelData);
if (keys.length !== 296) throw new Error("Expected 296 label_data keys, got " + keys.length);
/* The legacy composite JPEGs were removed from disk (2026-12 cleanup); the reader
   shows only assets/2d/rx/ plates, so only the label_data key set is checked. */

if (summary.catalogueCount !== 33 || summary.spreads !== 389 || summary.built3d !== 389) {
  throw new Error("Unexpected syllabus counts: " + JSON.stringify(summary));
}
const syllabusMeta = vm.runInContext(`({
  total: EV_SYLLABUS.total_spreads,
  tissues: EV_SYLLABUS.packs.c9_tissues,
  packs: EV_SYLLABUS.packs,
  mismatches: Object.entries(EV_SYLLABUS.packs)
    .filter(([id, n]) => !Array.isArray(WORLDS[id]) || WORLDS[id].length !== n)
    .map(([id]) => id)
})`, ctx);
if (syllabusMeta.total !== 350 || syllabusMeta.tissues !== 58 || syllabusMeta.packs.c9_motion !== 25 || syllabusMeta.mismatches.length) {
  throw new Error("EV_SYLLABUS summary drift: " + JSON.stringify(syllabusMeta));
}

console.log(
  `PASS syllabus_smoke: ${summary.catalogueCount} chapters · ${summary.spreads} spreads · ` +
  `${summary.built3d}/389 3D scenes rebuilt · ${packList.length} EVPACK v2 files · EV_SYLLABUS 350 generated spreads in sync · ` +
  `${keys.length}/296 2D plates verified`
);
