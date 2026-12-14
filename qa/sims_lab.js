/* Try-It lab QA — the Ohm's law pilot (c10_electricity_11_3).
   Always runs static checks against the built index.html; runs the full
   functional test (slider math, drawing, close paths) when jsdom is
   installed, and skips that part otherwise — same pattern as playwright
   in label_geometry.js. */
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

/* ----------------------------- static checks ----------------------------- */
assert(html.includes("const EVSIMS="), "EVSIMS bundle missing from index.html");
assert(html.includes("c10_electricity_11_3"), "Ohm's law lab not registered");
assert(html.includes("data-svf-sim"), "spread template has no Try-It launcher");
assert(/\.simmodal\{position:fixed/.test(html), "lab modal CSS missing");
assert(/\.svf-sim\{/.test(html), "Try-It button CSS missing");
assert(html.includes("Ohm's Law Lab"), "lab title missing");
assert(html.includes("Ray Diagram Lab"), "mirror ray lab missing");
assert(/\.sim-stage\{/.test(html), "WebGL bench stage CSS missing");
assert(html.includes("sim-stage"), "WebGL bench stage missing");
const simCss = fs.readFileSync(path.join(ROOT, "src/styles.css"), "utf8");
for (const selector of [".sim-ctl span", ".sim-ctl output", ".sim-read b", ".sim-eq", ".sim-orgs button", ".simmodal-head h2"]) {
  const rule = simCss.slice(simCss.indexOf(selector + "{"));
  assert(rule.slice(0, rule.indexOf("}")).includes("'Noto Sans Devanagari Embedded'"),
    "simulation font stack drops Devanagari: " + selector);
}
const expectedCellIds = Array.from({ length: 21 }, (_, i) => "c9_cell_2_" + (i + 1));
const staticCellKeys = [...html.matchAll(/(?:^|[,{])(c9_cell_2_[0-9]+):\{label:/g)].map(x => x[1]);
assert.deepStrictEqual(staticCellKeys, expectedCellIds,
  "Cell registry must contain each current §2.1–§2.21 ID once, in source order");
const cellPackDisk = JSON.parse(fs.readFileSync(path.join(ROOT, "authoring/packs/c9_cell.json"), "utf8"));
const embeddedCellPack = html.match(/<script type="application\/json" id="ev-pack-c9_cell"[^>]*>([\s\S]*?)<\/script>/);
assert(embeddedCellPack, "Cell EVPACK missing from built index.html");
assert.deepStrictEqual(JSON.parse(embeddedCellPack[1]), cellPackDisk, "built Cell EVPACK differs from disk");
assert(/id="ev-pack-c9_cell"[^>]*data-pack-sections="21"[^>]*data-pack-quiz="21"/.test(html),
  "built Cell EVPACK metadata attributes stale");
const simsSource = fs.readFileSync(path.join(ROOT, "src/sims.js"), "utf8");
const cellLabSource = simsSource.slice(simsSource.indexOf("  function cellLab("), simsSource.indexOf("  /* ============================ WebGL bench"));
assert(cellLabSource.length > 1000 && !cellLabSource.includes('mode === "photosynthesis"'),
  "retired Cell photosynthesis alias returned; canonical c10_life_5_2/lifeLab model is tested below");
assert(html.includes("c10_life_5_2"), "canonical Life Processes photosynthesis lab missing");
console.log("static: EVSIMS bundle, §11.3 registry, Cell 21/21 unique IDs + pack parity, launcher template, modal CSS, WebGL stage PASS");

/* --------------------------- functional (jsdom) -------------------------- */
let JSDOM = null;
try { ({ JSDOM } = require("jsdom")); } catch (_) {}
if (!JSDOM) {
  console.log("SKIP functional sim test: jsdom not installed");
  return;
}

const m = html.match(/<script>\s*const EVSIMS=[\s\S]*?<\/script>/);
assert(m, "EVSIMS script block not extractable");
const code = m[0].replace(/^<script>\s*/, "").replace(/<\/script>$/, "");

/* ------------------- runtime id oracle (PR #45 hardening) -------------------
   Every EVSIMS registry key must exist as a runtime world spread id —
   spec-level ids are NOT enough when chapters_generated.js overwrites
   WORLDS (numbered ids win). Loads the same chain the page loads. */
let cellRuntime = null;
{
  const vm = require("vm");
  const load = f => fs.readFileSync(path.join(ROOT, "src", f), "utf8");
  const ctx = {
    console, QZP: e => ({ html: s => s }), WY: o => o, FX: e => String(e),
    BI: (a) => a, LAB: {}, CHAPTER_PACKS: { IX: [], X: [] },
    STUDENT_CHAPTERS: [], EV_SYLLABUS: {}, clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
    window: {}, EV: { lang: "en" }
  };
  vm.createContext(ctx);
  /* Page order matters: light_chapter declares const CHAPTER_PACKS before
     chapters_generated assigns into it — run each file as its own script. */
  const loaded = [];
  for (const f of ["spec.js", "light_chapter.js", "carbon_chapter.js", "chapters_generated.js"]) {
    try { vm.runInContext(load(f), ctx, { filename: f }); loaded.push(f); }
    catch (e) { console.log("runtime-id: skip " + f + " (" + e.message.slice(0, 60) + ")"); }
  }
  assert(loaded.includes("spec.js") && loaded.includes("chapters_generated.js"),
    "core sources failed to load: " + loaded.join(","));
  vm.runInContext(`
    ;globalThis.__RUNTIME_IDS = (() => {
      const ids = new Set();
      const all = new Set(Object.keys(WORLDS));
      try { CATALOGUE.forEach(c => all.add(c.id)); } catch (e) {}
      for (const k of all) {
        try { getWorld(k).spreads.forEach(s => ids.add(s.id)); } catch (e) {}
      }
      return ids;
    })();
    globalThis.__CELL_RUNTIME = {
      spreads: WORLDS.c9_cell.map(s => ({ id: s.id, section: s.section, title: s.title, titleHi: s.titleHi })),
      serialized: JSON.stringify(WORLDS.c9_cell)
    };`, ctx);
  const runtimeIds = ctx.__RUNTIME_IDS;
  cellRuntime = ctx.__CELL_RUNTIME;
  assert(runtimeIds && runtimeIds.size > 100, "runtime world id dump failed");
  const regKeys = [...code.matchAll(/(?:^|[,{])([A-Za-z][A-Za-z0-9_]*):\{label:/g)].map(x => x[1]);
  assert(regKeys.length >= 50, "registry key parse failed: " + regKeys.length);
  const orphans = regKeys.filter(k => !runtimeIds.has(k));
  assert.strictEqual(orphans.length, 0,
    "registry keys NOT in runtime WORLDS (orphan labs): " + orphans.join(", "));
  console.log("runtime-id: " + regKeys.length + " registry keys all exist in runtime WORLDS PASS");
}

const dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true });
const { window } = dom;
const { document } = window;

const drawn = [];
const ctxStub = new Proxy({}, {
  get(t, k) {
    if (k === "fillText") return s => { drawn.push(String(s)); };
    if (k === "measureText") return s => ({ width: String(s || "").length * 8 });
    if (k === "canvas") return { width: 0, height: 0 };
    if (k === "createLinearGradient" || k === "createRadialGradient" || k === "createConicGradient")
      return () => ({ addColorStop() {} });
    return t[k] !== undefined ? t[k] : () => {};
  },
  set() { return true; }
});
window.HTMLCanvasElement.prototype.getContext = function () { return ctxStub; };

let simLang = "en", pendingFrame = null, rafSeq = 0;
function stepSimFrame() {
  const frame = pendingFrame && pendingFrame.cb;
  pendingFrame = null;
  assert.strictEqual(typeof frame, "function", "simulation animation frame registered");
  frame(Date.now());
}
const sandbox = {
  document, window, console,
  BI: (en, hi) => simLang === "hi" ? (hi || en) : en,
  performance: { now: () => Date.now() },
  requestAnimationFrame: cb => { const id = ++rafSeq; pendingFrame = { id, cb }; return id; },
  cancelAnimationFrame: id => { if (pendingFrame && pendingFrame.id === id) pendingFrame = null; },
  ResizeObserver: class { observe() {} disconnect() {} },
  devicePixelRatio: 1
};
require("vm").createContext(sandbox);
require("vm").runInContext(code, sandbox);
const EVSIMS = require("vm").runInContext("EVSIMS", sandbox);

assert.strictEqual(EVSIMS.has("c10_electricity_11_3"), true, "registry misses §11.3");
assert.strictEqual(EVSIMS.has("no_such_spread"), false, "registry accepts unknown ids");
assert.strictEqual(EVSIMS.label("c10_electricity_11_3"), "Ohm's Law Lab");

/* Tissues registry must follow actual reviewed section IDs and topics. */
const expectedTissueLabs = [
  "c9_tissues_3_1", "c9_tissues_3_10_collenchyma", "c9_tissues_3_11_sclerenchyma",
  "c9_tissues_3_13", "c9_tissues_3_14", "c9_tissues_3_15", "c9_tissues_3_16_blood",
  "c9_tissues_3_19_skeletal_muscle", "c9_tissues_3_22", "c9_tissues_3_25",
  "c9_tissues_3_2_plant_vs_animal_tissues", "c9_tissues_3_3", "c9_tissues_3_4",
  "c9_tissues_3_9_parenchyma"
].sort();
const actualTissueLabs = [...code.matchAll(/(?:^|[,{])(c9_tissues_[A-Za-z0-9_]*):\{label:/g)]
  .map(x => x[1]).sort();
assert.deepStrictEqual(actualTissueLabs, expectedTissueLabs, "semantic Tissues lab registry drift");
["c9_tissues_3_5", "c9_tissues_3_6", "c9_tissues_3_7", "c9_tissues_3_8"]
  .forEach(id => assert.strictEqual(EVSIMS.has(id), false, "stale mechanical Tissues key: " + id));

EVSIMS.open("c10_electricity_11_3");
let ov = document.querySelector(".simmodal");
assert(ov, "overlay not mounted");
assert(ov.querySelector('[role="dialog"][aria-modal="true"]'), "dialog semantics missing");
const sV = ov.querySelectorAll('input[type="range"]')[0];
const sR = ov.querySelectorAll('input[type="range"]')[1];
assert(sV && sR, "sliders missing");
const reads = ov.querySelectorAll(".sim-read b");
const outs = ov.querySelectorAll(".sim-ctl output");
const eq = ov.querySelector(".sim-eq");
assert.strictEqual(reads[0].textContent, "1.00 A", "initial I");
assert.strictEqual(reads[1].textContent, "6.0 W", "initial P");
assert.strictEqual(outs[0].textContent, "6 V", "initial V out");
assert.strictEqual(outs[1].textContent, "6 Ω", "initial R out");
assert.strictEqual(eq.textContent, "V = IR → 6 V = 1.00 A × 6 Ω", "initial equation");

sV.value = "12"; sR.value = "3";
sV.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(reads[0].textContent, "4.00 A", "I after V=12 R=3");
assert.strictEqual(reads[1].textContent, "48.0 W", "P after V=12 R=3");
assert.strictEqual(eq.textContent, "V = IR → 12 V = 4.00 A × 3 Ω", "equation after");
assert.strictEqual(outs[0].textContent, "12 V", "V out after");
assert(drawn.includes("V = IR"), "circuit law watermark not drawn");
assert(drawn.includes("I (A)"), "graph axis label not drawn");
assert(drawn.includes("A") && drawn.includes("V"), "gauge letters not drawn");

ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "close button failed");

EVSIMS.open("c10_electricity_11_3");
document.querySelector(".simmodal").dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
assert(!document.querySelector(".simmodal"), "Escape failed");

EVSIMS.open("c10_electricity_11_3");
ov = document.querySelector(".simmodal");
ov.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
assert(!document.querySelector(".simmodal"), "scrim click failed");

/* ------------------------- mirror ray diagram lab ------------------------ */
assert.strictEqual(EVSIMS.has("mirrorformula_mirror_formula_magnificati"), true, "mirror lab not registered");
EVSIMS.open("mirrorformula_mirror_formula_magnificati");
ov = document.querySelector(".simmodal");
assert(ov, "mirror lab overlay not mounted");
const mReads = ov.querySelectorAll(".sim-read b");
const mNature = ov.querySelector(".sim-nature");
/* default: concave, F = 10, u = −30 → v = −15.0, m = −0.50, real */
assert.strictEqual(mReads[0].textContent, "−15.0", "mirror default v: " + mReads[0].textContent);
assert.strictEqual(mReads[1].textContent, "−0.50", "mirror default m: " + mReads[1].textContent);
assert(mNature.textContent.includes("Real"), "mirror default nature: " + mNature.textContent);
assert(ov.querySelector(".sim-eq").textContent.includes("1/(−10)"), "mirror eq substitution");
/* object at the focus → image at infinity */
const sU2 = ov.querySelectorAll('input[type="range"]')[0];
sU2.value = "10"; sU2.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(mReads[0].textContent, "∞", "u = f should be infinity");
assert(mNature.textContent.includes("infinity"), "infinity nature");
/* convex, F = 10, u = −10 → v = +5.0, m = +0.50, virtual & erect */
ov.querySelector('[data-m="v"]').click();
assert.strictEqual(mReads[0].textContent, "+5.0", "convex v: " + mReads[0].textContent);
assert.strictEqual(mReads[1].textContent, "+0.50", "convex m: " + mReads[1].textContent);
assert(mNature.textContent.includes("Virtual"), "convex nature: " + mNature.textContent);
assert(ov.querySelector('[data-m="v"]').getAttribute("aria-pressed") === "true", "toggle state");
assert(drawn.includes("u = −10"), "canvas dimension label drawn");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "mirror lab close failed");

/* --------------------- batch38: ions/compounds/wind/cycles/nom/models + ozone reuse ---- */
const B38 = [
  "c10_acids_2_1", "c10_acids_2_2", "c10_acids_2_7", "c10_acids_2_8", "c10_acids_2_9",
  "c9_earth_13_3", "c9_earth_13_4", "c9_earth_13_7", "c9_earth_13_9",
  "nomenclature_naming_a_carbon_compound",
  "c9_atom_8_1", "c9_atom_8_2", "c9_atom_8_2_1", "c9_atomic_foundations_9_3"
];
B38.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "b38 missing: " + id));
/* ions: Acid ↔ Base */
EVSIMS.open("c10_acids_2_1");
ov = document.querySelector(".simmodal");
const ionReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Acid", "ions default: " + ov.querySelector(".sim-ctl output").textContent);
assert(ionReads[0].textContent.includes("H⁺"), "ions H⁺: " + ionReads[0].textContent);
const ionR = ov.querySelector('input[type="range"]');
assert.strictEqual(ionR.max, "2", "ions max: " + ionR.max);
ionR.value = "2"; ionR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Base", "ions base: " + ov.querySelector(".sim-ctl output").textContent);
assert(ionReads[0].textContent.includes("OH⁻"), "ions OH⁻: " + ionReads[0].textContent);
ov.querySelector(".simmodal-close").click();
/* compounds: salt → PoP */
EVSIMS.open("c10_acids_2_7");
ov = document.querySelector(".simmodal");
const cmpReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Common salt", "cmp default: " + ov.querySelector(".sim-ctl output").textContent);
assert(cmpReads[0].textContent.includes("NaCl"), "cmp NaCl: " + cmpReads[0].textContent);
const cmpR = ov.querySelector('input[type="range"]');
assert.strictEqual(cmpR.max, "5", "cmp max: " + cmpR.max);
cmpR.value = "5"; cmpR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Plaster of Paris", "cmp pop: " + ov.querySelector(".sim-ctl output").textContent);
assert(cmpReads[0].textContent.includes("CaSO₄"), "cmp CaSO₄: " + cmpReads[0].textContent);
ov.querySelector(".simmodal-close").click();
/* wind: latitude belt */
EVSIMS.open("c9_earth_13_3");
ov = document.querySelector(".simmodal");
const wndReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Equator (0°)", "wind default: " + ov.querySelector(".sim-ctl output").textContent);
const wndR = ov.querySelector('input[type="range"]');
assert.strictEqual(wndR.max, "3", "wind max: " + wndR.max);
wndR.value = "3"; wndR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Pole (90°)", "wind pole: " + ov.querySelector(".sim-ctl output").textContent);
assert(wndReads.length > 0 && wndReads[0].textContent.length > 0, "wind reads");
ov.querySelector(".simmodal-close").click();
/* nitrogen cycle */
EVSIMS.open("c9_earth_13_7");
ov = document.querySelector(".simmodal");
const cyReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "N₂ in air", "cycles default: " + ov.querySelector(".sim-ctl output").textContent);
const cyR = ov.querySelector('input[type="range"]');
assert.strictEqual(cyR.max, "5", "cycles max: " + cyR.max);
cyR.value = "5"; cyR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Return", "cycles return: " + ov.querySelector(".sim-ctl output").textContent);
assert(cyReads.length > 0 && cyReads[0].textContent.length > 0, "cycles reads");
ov.querySelector(".simmodal-close").click();
/* ozone reuse on earth impact */
EVSIMS.open("c9_earth_13_9");
ov = document.querySelector(".simmodal");
const reuseR = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "20", "ozone default: " + ov.querySelector(".sim-ctl output").textContent);
assert(reuseR[0].textContent.includes("80%"), "ozone layer80: " + reuseR[0].textContent);
ov.querySelector(".simmodal-close").click();
/* nomenclature: methane → ethanoic acid */
EVSIMS.open("nomenclature_naming_a_carbon_compound");
ov = document.querySelector(".simmodal");
const nomReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Methane", "nom default: " + ov.querySelector(".sim-ctl output").textContent);
assert.strictEqual(nomReads[0].textContent, "CH₄", "nom CH₄: " + nomReads[0].textContent);
const nomR = ov.querySelector('input[type="range"]');
assert.strictEqual(nomR.max, "7", "nom max: " + nomR.max);
nomR.value = "7"; nomR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Ethanoic acid", "nom acid: " + ov.querySelector(".sim-ctl output").textContent);
assert(nomReads[0].textContent.includes("CH₃COOH"), "nom formula: " + nomReads[0].textContent);
ov.querySelector(".simmodal-close").click();
/* atomic models: Dalton → Bohr */
EVSIMS.open("c9_atom_8_2_1");
ov = document.querySelector(".simmodal");
const mdlReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Dalton (1808)", "mdl default: " + ov.querySelector(".sim-ctl output").textContent);
assert(mdlReads[0].textContent.includes("solid"), "mdl dalton: " + mdlReads[0].textContent);
const mdlR = ov.querySelector('input[type="range"]');
assert.strictEqual(mdlR.max, "3", "mdl max: " + mdlR.max);
mdlR.value = "3"; mdlR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Bohr (1913)", "mdl bohr: " + ov.querySelector(".sim-ctl output").textContent);
assert(mdlReads[0].textContent.includes("shell"), "mdl bohr idea: " + mdlReads[0].textContent);
ov.querySelector(".simmodal-close").click();
console.log("batch38 oracle:14 ids + modes OK");

/* --------------------- batch39: discovery/biomolecules/levels/care/newlands/forests/metals --- */
const B39 = [
  "c9_cell_2_2", "c9_cell_2_20", "c9_tissues_3_2_plant_vs_animal_tissues", "c9_tissues_3_11_sclerenchyma",
  "c10_periodic_P_2", "c10_sustainable_M_2", "c10_metals_3_1"
];
B39.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "b39 missing: " + id));
/* cell discovery §2.2: Hooke1665 → Virchow1858, with Schwann included */
EVSIMS.open("c9_cell_2_2");
ov = document.querySelector(".simmodal");
const clsReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "1665", "discovery default: " + ov.querySelector(".sim-ctl output").textContent);
assert(clsReads[0].textContent.includes("Hooke"), "discovery hooke: " + clsReads[0].textContent);
const clsR = ov.querySelector('input[type="range"]');
assert.strictEqual(clsR.max, "5", "discovery max: " + clsR.max);
clsR.value = "5"; clsR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "1858", "discovery1858: " + ov.querySelector(".sim-ctl output").textContent);
assert(clsReads[1].textContent.includes("pre-existing cell"), "discovery virchow: " + clsReads[1].textContent);
ov.querySelector(".simmodal-close").click();
/* biomolecules §2.20: carbs → nucleic acids */
EVSIMS.open("c9_cell_2_20");
ov = document.querySelector(".simmodal");
const bioReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Carbohydrates", "bio default: " + ov.querySelector(".sim-ctl output").textContent);
assert(bioReads[0].textContent.includes("glucose"), "bio glucose: " + bioReads[0].textContent);
const bioR = ov.querySelector('input[type="range"]');
bioR.value = "3"; bioR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Nucleic acids", "bio nucleic: " + ov.querySelector(".sim-ctl output").textContent);
assert(bioReads[0].textContent.includes("nucleotides"), "bio nucleotides: " + bioReads[0].textContent);
ov.querySelector(".simmodal-close").click();
/* tissue levels: Cell → Organism (§3.3, not the plant/animal comparison) */
EVSIMS.open("c9_tissues_3_3");
ov = document.querySelector(".simmodal");
const tisReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Cell", "levels default: " + ov.querySelector(".sim-ctl output").textContent);
assert(tisReads[1].textContent.includes("structural unit"), "levels unit: " + tisReads[1].textContent);
const tisR = ov.querySelector('input[type="range"]');
assert.strictEqual(tisR.max, "4", "levels max: " + tisR.max);
tisR.value = "4"; tisR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Organism", "levels organism: " + ov.querySelector(".sim-ctl output").textContent);
assert(tisReads[1].textContent.includes("living being"), "levels being: " + tisReads[1].textContent);
ov.querySelector(".simmodal-close").click();
/* plant/animal wall comparison belongs on §3.2 */
EVSIMS.open("c9_tissues_3_2_plant_vs_animal_tissues");
ov = document.querySelector(".simmodal");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Plant", "§3.2 begins with walled plant cell");
const wallCompare = ov.querySelector('.sim-ctl input[type="range"]');
wallCompare.value = "1"; wallCompare.dispatchEvent(new window.Event("input", { bubbles: true }));
assert(ov.querySelectorAll(".sim-read b")[0].textContent.includes("no wall"), "§3.2 contrasts animal cell without wall");
ov.querySelector(".simmodal-close").click();
/* tissue care: Posture → Injury care (§3.25) */
EVSIMS.open("c9_tissues_3_25");
ov = document.querySelector(".simmodal");
const carReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Posture", "care default: " + ov.querySelector(".sim-ctl output").textContent);
assert(carReads[1].textContent.includes("spine"), "care posture: " + carReads[1].textContent);
const carR = ov.querySelector('input[type="range"]');
carR.value = "3"; carR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Injury care", "care injury: " + ov.querySelector(".sim-ctl output").textContent);
assert(carReads[1].textContent.includes("ice"), " care ice: " + carReads[1].textContent);
ov.querySelector(".simmodal-close").click();
/* Newlands: Li → Na */
EVSIMS.open("c10_periodic_P_2");
ov = document.querySelector(".simmodal");
const nwReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Li", "newlands default: " + ov.querySelector(".sim-ctl output").textContent);
assert(nwReads[0].textContent.includes("Lithium · 7"), "newlands li: " + nwReads[0].textContent);
const nwR = ov.querySelector('input[type="range"]');
assert.strictEqual(nwR.max, "7", "newlands max: " + nwR.max);
nwR.value = "7"; nwR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Na", "newlands na: " + ov.querySelector(".sim-ctl output").textContent);
assert(nwReads[1].textContent.includes("lithium"), "newlands octave: " + nwReads[1].textContent);
ov.querySelector(".simmodal-close").click();
/* forests: deforestation → forest fires */
EVSIMS.open("c10_sustainable_M_2");
ov = document.querySelector(".simmodal");
const fstReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Deforestation", "forest default: " + ov.querySelector(".sim-ctl output").textContent);
assert(fstReads[0].textContent.includes("soil erodes"), "forest soil: " + fstReads[0].textContent);
const fstR = ov.querySelector('input[type="range"]');
fstR.value = "4"; fstR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Forest fires", "forest fires: " + ov.querySelector(".sim-ctl output").textContent);
assert(fstReads[1].textContent.includes("fire breaks"), "forest fix: " + fstReads[1].textContent);
ov.querySelector(".simmodal-close").click();
/* metals: lustre → sonority */
EVSIMS.open("c10_metals_3_1");
ov = document.querySelector(".simmodal");
const metReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Lustre", "metals default: " + ov.querySelector(".sim-ctl output").textContent);
assert(metReads[0].textContent.includes("shine"), "metals shine: " + metReads[0].textContent);
const metR = ov.querySelector('input[type="range"]');
assert.strictEqual(metR.max, "5", "metals max: " + metR.max);
metR.value = "5"; metR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Sonority", "metals sonority: " + ov.querySelector(".sim-ctl output").textContent);
assert(metReads[0].textContent.includes("bells"), "metals bell: " + metReads[0].textContent);
ov.querySelector(".simmodal-close").click();
console.log("batch39 oracle:7 ids + modes OK");

/* --------------------- batch40: heart/excrete/actions/method/fertilisation/animals ---------- */
const B40 = [
  "c10_life_5_8", "c10_life_5_9", "c10_control_6_6",
  "c9_exploration_1_1", "c9_exploration_1_2", "c9_exploration_1_3",
  "c9_exploration_1_5", "c9_exploration_1_6",
  "c9_reproduction9_11_2_5", "c9_reproduction9_11_3"
];
B40.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "b40 missing: " + id));
/* heart: To lungs → Veins return */
EVSIMS.open("c10_life_5_8");
ov = document.querySelector(".simmodal");
const hrtReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "To lungs (right side)", "heart default: " + ov.querySelector(".sim-ctl output").textContent);
assert(hrtReads[0].textContent.includes("right atrium"), "heart atrium: " + hrtReads[0].textContent);
const hrtR = ov.querySelector('input[type="range"]');
assert.strictEqual(hrtR.max, "4", "heart max: " + hrtR.max);
hrtR.value = "4"; hrtR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Veins return", "heart return: " + ov.querySelector(".sim-ctl output").textContent);
assert(hrtReads[0].textContent.includes("low-pressure"), "heart veins: " + hrtReads[0].textContent);
ov.querySelector(".simmodal-close").click();
/* excrete: Kidney → Bark */
EVSIMS.open("c10_life_5_9");
ov = document.querySelector(".simmodal");
const exrReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Kidney (urine)", "excrete default: " + ov.querySelector(".sim-ctl output").textContent);
assert(exrReads[0].textContent.includes("urea"), "excrete urea: " + exrReads[0].textContent);
const exrR = ov.querySelector('input[type="range"]');
exrR.value = "3"; exrR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Bark & old leaves (plants)", "excrete bark: " + ov.querySelector(".sim-ctl output").textContent);
assert(exrReads[1].textContent.includes("no kidneys"), "excrete plant: " + exrReads[1].textContent);
ov.querySelector(".simmodal-close").click();
/* actions: Voluntary → Autonomic */
EVSIMS.open("c10_control_6_6");
ov = document.querySelector(".simmodal");
const actReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Voluntary", "actions default: " + ov.querySelector(".sim-ctl output").textContent);
assert(actReads[0].textContent.includes("cerebrum"), "actions cerebrum: " + actReads[0].textContent);
const actR = ov.querySelector('input[type="range"]');
actR.value = "3"; actR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Autonomic", "actions autonomic: " + ov.querySelector(".sim-ctl output").textContent);
assert(actReads[1].textContent.includes("autonomic nerves"), "actions part: " + actReads[1].textContent);
ov.querySelector(".simmodal-close").click();
/* method: Observation → Maths & society (shared mode ×5 ids) */
EVSIMS.open("c9_exploration_1_1");
ov = document.querySelector(".simmodal");
const mthReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Observation", "method default: " + ov.querySelector(".sim-ctl output").textContent);
assert(mthReads[0].textContent.includes("describe"), "method observe: " + mthReads[0].textContent);
const mthR = ov.querySelector('input[type="range"]');
mthR.value = "4"; mthR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Maths & society", "method maths: " + ov.querySelector(".sim-ctl output").textContent);
assert(mthReads[0].textContent.includes("society decides"), "method society: " + mthReads[0].textContent);
ov.querySelector(".simmodal-close").click();
["c9_exploration_1_2", "c9_exploration_1_3", "c9_exploration_1_5", "c9_exploration_1_6"].forEach(id => {
  EVSIMS.open(id);
  assert(document.querySelector(".simmodal"), "method alias open: " + id);
  document.querySelector(".simmodal-close").click();
});
/* fertilisation: Pollination → Seed & fruit */
EVSIMS.open("c9_reproduction9_11_2_5");
ov = document.querySelector(".simmodal");
const ferReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Pollination", "fer default: " + ov.querySelector(".sim-ctl output").textContent);
assert(ferReads[0].textContent.includes("stigma"), "fer stigma: " + ferReads[0].textContent);
const ferR = ov.querySelector('input[type="range"]');
ferR.value = "4"; ferR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Seed & fruit", "fer seed: " + ov.querySelector(".sim-ctl output").textContent);
assert(ferReads[0].textContent.includes("ovule"), "fer ovule: " + ferReads[0].textContent);
ov.querySelector(".simmodal-close").click();
/* animals: Fertilisation → Adult */
EVSIMS.open("c9_reproduction9_11_3");
ov = document.querySelector(".simmodal");
const anmReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Fertilisation", "animals default: " + ov.querySelector(".sim-ctl output").textContent);
assert(anmReads[0].textContent.includes("frog spawns"), "animals frog: " + anmReads[0].textContent);
const anmR = ov.querySelector('input[type="range"]');
anmR.value = "4"; anmR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Adult", "animals adult: " + ov.querySelector(".sim-ctl output").textContent);
assert(anmReads[0].textContent.includes("carnivore"), "animals adult read: " + anmReads[0].textContent);
ov.querySelector(".simmodal-close").click();
console.log("batch40 oracle:10 ids + modes OK");

/* --------------------- batch41: human/health/evolution — final17 (X-policy covered) -------- */
const B41 = [
  "c9_reproduction9_11_5", "c9_reproduction9_11_5_1", "c9_reproduction9_11_5_2",
  "c9_reproduction9_11_5_3", "c9_reproduction9_11_5_4", "c9_reproduction9_11_5_5",
  "c9_reproduction9_11_5_6", "c9_reproduction9_11_5_7", "c9_reproduction9_11_5_8",
  "c9_reproduction9_11_5_9", "c9_reproduction9_11_5_10",
  "c10_repro_7_5", "c10_repro_7_6", "c10_repro_7_7", "c10_repro_7_8", "c10_repro_7_9",
  "c10_heredity_8_7"
];
B41.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "b41 missing: " + id));
/* human: Puberty → Birth & lactation (full sweep sample) */
EVSIMS.open("c9_reproduction9_11_5");
ov = document.querySelector(".simmodal");
const humReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Puberty", "human default: " + ov.querySelector(".sim-ctl output").textContent);
assert(humReads[0].textContent.includes("hormones"), "human puberty: " + humReads[0].textContent);
const humR = ov.querySelector('input[type="range"]');
assert.strictEqual(humR.max, "7", "human max: " + humR.max);
humR.value = "4"; humR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Fertilisation", "human fert: " + ov.querySelector(".sim-ctl output").textContent);
assert(humReads[0].textContent.includes("fallopian"), "human tube: " + humReads[0].textContent);
humR.value = "7"; humR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Birth & lactation", "human birth: " + ov.querySelector(".sim-ctl output").textContent);
ov.querySelector(".simmodal-close").click();
/* health: Contraception → Women's health */
EVSIMS.open("c10_repro_7_8");
ov = document.querySelector(".simmodal");
const heaReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Contraception", "health default: " + ov.querySelector(".sim-ctl output").textContent);
assert(heaReads[0].textContent.includes("barrier"), "health methods: " + heaReads[0].textContent);
const heaR = ov.querySelector('input[type="range"]');
assert.strictEqual(heaR.max, "3", "health max: " + heaR.max);
heaR.value = "2"; heaR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "HIV & AIDS", "health hiv: " + ov.querySelector(".sim-ctl output").textContent);
assert(heaReads[0].textContent.includes("not by touch"), "health hiv fact: " + heaReads[0].textContent);
heaR.value = "3"; heaR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Women's health", "health women: " + ov.querySelector(".sim-ctl output").textContent);
ov.querySelector(".simmodal-close").click();
/* evolution: Natural selection → Embryology */
EVSIMS.open("c10_heredity_8_7");
ov = document.querySelector(".simmodal");
const evoReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Natural selection", "evo default: " + ov.querySelector(".sim-ctl output").textContent);
assert(evoReads[0].textContent.includes("darwin") || evoReads[0].textContent.includes("variation"), "evo darwin: " + evoReads[0].textContent);
const evoR = ov.querySelector('input[type="range"]');
assert.strictEqual(evoR.max, "4", "evo max: " + evoR.max);
evoR.value = "4"; evoR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Embryology", "evo embryo: " + ov.querySelector(".sim-ctl output").textContent);
assert(evoReads[0].textContent.includes("embryo"), "evo embryo read: " + evoReads[0].textContent);
ov.querySelector(".simmodal-close").click();
/* remaining aliases open clean */
["c9_reproduction9_11_5_7", "c9_reproduction9_11_5_10", "c10_repro_7_9"].forEach(id => {
  EVSIMS.open(id);
  assert(document.querySelector(".simmodal"), "b41 alias open: " + id);
  document.querySelector(".simmodal-close").click();
});
console.log("batch41 oracle:17 ids +3 modes OK — coverage complete");

/* --------------------- batch42: final2 — infectious spread/treatment →288/288 ------------- */
assert.strictEqual(EVSIMS.has("flow_means_of_spread_of_infecti"), true, "b42 flow missing");
assert.strictEqual(EVSIMS.has("stack_treatment_prevention_immun"), true, "b42 stack missing");
EVSIMS.open("flow_means_of_spread_of_infecti");
ov = document.querySelector(".simmodal");
const sprReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Droplet & airborne", "spread default: " + ov.querySelector(".sim-ctl output").textContent);
assert(sprReads[0].textContent.includes("droplets"), "spread droplet: " + sprReads[0].textContent);
const sprR = ov.querySelector('input[type="range"]');
assert.strictEqual(sprR.max, "4", "spread max: " + sprR.max);
sprR.value = "1"; sprR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Water & food", "spread water: " + ov.querySelector(".sim-ctl output").textContent);
sprR.value = "4"; sprR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Prevention & immunisation", "spread immunise: " + ov.querySelector(".sim-ctl output").textContent);
assert(sprReads[1].textContent.includes("vaccine"), "spread stop: " + sprReads[1].textContent);
ov.querySelector(".simmodal-close").click();
EVSIMS.open("stack_treatment_prevention_immun");
ov = document.querySelector(".simmodal");
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Droplet & airborne", "stack opens: " + ov.querySelector(".sim-ctl output").textContent);
const stkR = ov.querySelector('input[type="range"]');
stkR.value = "3"; stkR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ov.querySelector(".sim-ctl output").textContent, "Treatment", "stack treatment: " + ov.querySelector(".sim-ctl output").textContent);
assert(ov.querySelectorAll(".sim-read b")[0].textContent.includes("course"), "stack course: " + ov.querySelectorAll(".sim-read b")[0].textContent);
ov.querySelector(".simmodal-close").click();
console.log("batch42 oracle: final2 OK —288/288 spreads covered");

/* --------------------- matter labs (batch1: c9_matter) ------------------ */
const MATTER = [
  "particles_matter_is_made_of_particle",
  "diffusion_diffusion_and_interminglin",
  "plot_evaporation_and_cooling",
  "race_states_of_matter_compared"
];
MATTER.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "matter lab missing: " + id));
/* states: the temperature slider drives the state readout + property chip */
EVSIMS.open("particles_matter_is_made_of_particle");
ov = document.querySelector(".simmodal");
let sReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(sReads[0].textContent, "Liquid", "25 °C default liquid: " + sReads[0].textContent);
let sT = ov.querySelector('input[type="range"]');
sT.value = "-10"; sT.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(sReads[0].textContent, "Solid", "−10 °C solid: " + sReads[0].textContent);
sT.value = "130"; sT.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(sReads[0].textContent, "Gas", "130 °C gas: " + sReads[0].textContent);
assert(ov.querySelector(".sim-nature").textContent.length > 0, "property chip populated");
ov.querySelector(".simmodal-close").click();
/* evaporation: defaults + wind slider */
EVSIMS.open("plot_evaporation_and_cooling");
ov = document.querySelector(".simmodal");
const eReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(eReads[0].textContent, "0", "escaped starts0");
assert.strictEqual(eReads[1].textContent, "45.0 °C", "liquid now starts at set T: " + eReads[1].textContent);
assert.strictEqual(ov.querySelectorAll('input[type="range"]').length, 2, "T + wind sliders");
ov.querySelector(".simmodal-close").click();
/* diffusion: starts unmixed with a reset */
EVSIMS.open("diffusion_diffusion_and_interminglin");
ov = document.querySelector(".simmodal");
assert.strictEqual(ov.querySelectorAll(".sim-read b")[0].textContent, "0%", "starts unmixed");
assert(ov.querySelector('[data-act]'), "reset button missing");
ov.querySelector(".simmodal-close").click();
/* compare: three property cards */
EVSIMS.open("race_states_of_matter_compared");
ov = document.querySelector(".simmodal");
assert.strictEqual(ov.querySelectorAll(".sim-card").length, 3, "three state cards");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "matter labs close cleanly");

/* ------------------- core cell labs on their true NCERT sections ----------------------- */
const CELLS = ["c9_cell_2_11", "c9_cell_2_8"];
CELLS.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "cell lab missing: " + id));
/* §2.11 membrane/osmosis: default flows in; hypertonic flips the flow */
EVSIMS.open("c9_cell_2_11");
ov = document.querySelector(".simmodal");
let fRead = ov.querySelectorAll(".sim-read b");
assert(fRead[0].textContent.includes("into cell"), "default hypotonic flow in: " + fRead[0].textContent);
assert(fRead[1].textContent.endsWith("%"), "volume readout: " + fRead[1].textContent);
let oT = ov.querySelector('input[type="range"]');
oT.value = "20"; oT.dispatchEvent(new window.Event("input", { bubbles: true }));
assert(fRead[0].textContent.includes("out of cell"), "hypertonic flow out: " + fRead[0].textContent);
let plantBtn = ov.querySelector('[data-cell="p"]');
plantBtn.click();
assert.strictEqual(plantBtn.getAttribute("aria-pressed"), "true", "plant toggle pressed");
ov.querySelector(".simmodal-close").click();
/* §2.8 animal-cell explorer: membrane first; plant toggle adds wall + chloroplast */
EVSIMS.open("c9_cell_2_8");
ov = document.querySelector(".simmodal");
let cReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(cReads[0].textContent, "Cell membrane", "animal structure opens at membrane: " + cReads[0].textContent);
assert(!ov.querySelector('[data-org="wall"]'), "animal cell has no wall button");
ov.querySelector('[data-cell="p"]').click();
assert(ov.querySelector('[data-org="wall"]'), "plant cell has wall button");
assert(ov.querySelector('[data-org="chloroplast"]'), "plant cell has chloroplast button");
ov.querySelector('[data-org="mitochondria"]').click();
assert.strictEqual(cReads[0].textContent, "Mitochondria", "selection updates: " + cReads[0].textContent);
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "cell labs close cleanly");

/* ----------------- vascular transport: §3.13 xylem and §3.14 phloem ------------- */
assert.strictEqual(EVSIMS.has("c9_tissues_3_13"), true, "xylem lab missing from §3.13");
assert.strictEqual(EVSIMS.has("c9_tissues_3_14"), true, "phloem lab missing from §3.14");
assert.strictEqual(EVSIMS.has("c9_tissues_3_5"), false, "apical meristem must not open transport");
EVSIMS.open("c9_tissues_3_13");
ov = document.querySelector(".simmodal");
let tReads = ov.querySelectorAll(".sim-read b");
assert(tReads[0].textContent.includes("root"), "xylem default root→leaf: " + tReads[0].textContent);
assert.strictEqual(ov.querySelector('[data-v="x"]').getAttribute("aria-pressed"), "true", "xylem initially selected");
let tSpeed = tReads[1].textContent;
let tR = ov.querySelector('input[type="range"]');
tR.value = "90"; tR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.notStrictEqual(tReads[1].textContent, tSpeed, "slider changes model sap speed");
assert(tReads[1].textContent.includes("10.8 cm/s"), "xylem scale: " + tReads[1].textContent);
const xylemRate = parseFloat(tReads[1].textContent);
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_tissues_3_14");
ov = document.querySelector(".simmodal");
tReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ov.querySelector('[data-v="p"]').getAttribute("aria-pressed"), "true", "phloem page opens in phloem mode");
assert.strictEqual(ov.querySelector('[data-v="x"]').getAttribute("aria-pressed"), "false", "xylem not pressed on phloem page");
assert(tReads[0].textContent.includes("source → sink"), "phloem source→sink: " + tReads[0].textContent);
tR = ov.querySelector('input[type="range"]');
tR.value = "90"; tR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert(tReads[1].textContent.includes("0.045 cm/s"), "phloem has its own scale: " + tReads[1].textContent);
assert(parseFloat(tReads[1].textContent) < xylemRate / 100, "phloem and xylem must not share one speed formula");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "transport labs close cleanly");

/* ------------------- motion labs (batch 4: c9_motion) ------------------- */
const MOTION = ["c9_motion_4_2", "c9_motion_4_6", "c9_motion_4_7", "c9_motion_4_9"];
MOTION.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "motion lab missing: " + id));
/* walker: distance vs displacement around the loop */
EVSIMS.open("c9_motion_4_2");
ov = document.querySelector(".simmodal");
let wReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(wReads[0].textContent, "0.0 m", "starts at zero distance");
assert.strictEqual(wReads[1].textContent, "0.0 m", "starts at zero displacement");
let wR = ov.querySelector('input[type="range"]');
wR.value = "35"; wR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(wReads[0].textContent, "35.0 m", "half loop distance");
assert.strictEqual(wReads[1].textContent, "25.0 m", "corner C displacement √(20²+15²): " + wReads[1].textContent);
wR.value = "70"; wR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(wReads[1].textContent, "0.0 m", "loop closed displacement zero");
assert(ov.querySelector(".sim-nature").textContent.includes("zero"), "loop-closed chip");
ov.querySelector(".simmodal-close").click();
/* d–t graph: slope = speed */
EVSIMS.open("c9_motion_4_6");
ov = document.querySelector(".simmodal");
let dReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(dReads[0].textContent, "3.0 m/s", "default slope3");
assert.strictEqual(dReads[1].textContent, "30.0 m", "d at t=10");
let dR = ov.querySelector('input[type="range"]');
dR.value = "7"; dR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(dReads[0].textContent, "7.0 m/s", "slope7");
ov.querySelector(".simmodal-close").click();
/* v–t graph: v = u + at, area = displacement */
EVSIMS.open("c9_motion_4_7");
ov = document.querySelector(".simmodal");
let vReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(vReads[0].textContent, "10.0 m/s", "u0 a2 → v(5)=10");
assert.strictEqual(vReads[1].textContent, "25.0 m", "area = 25");
let vRs = ov.querySelectorAll('input[type="range"]');
vRs[1].value = "-2"; vRs[1].dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(vReads[0].textContent, "-10.0 m/s", "retardation v(5)=−10");
assert.strictEqual(ov.querySelector(".sim-nature").textContent.includes("slowing"), true, "slowing chip");
vRs[1].value = "0"; vRs[1].dispatchEvent(new window.Event("input", { bubbles: true }));
assert(ov.querySelector(".sim-nature").textContent.includes("uniform"), "uniform chip at a=0");
ov.querySelector(".simmodal-close").click();
/* uniform circular motion: T = 2πr/v, ω = v/r */
EVSIMS.open("c9_motion_4_9");
ov = document.querySelector(".simmodal");
let cReads2 = ov.querySelectorAll(".sim-read b");
assert.strictEqual(cReads2[0].textContent, "4.7 s", "T r3 v4 = 4.7: " + cReads2[0].textContent);
assert.strictEqual(cReads2[1].textContent, "1.3 rad/s", "ω = 4/3");
let cRs = ov.querySelectorAll('input[type="range"]');
cRs[0].value = "2"; cRs[0].dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(cReads2[0].textContent, "3.1 s", "T r2 v4 = π ≈3.1");
assert.strictEqual(cReads2[1].textContent, "2.0 rad/s", "ω = 2");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "motion labs close cleanly");

/* ------------------- mixture labs (batch 5: c9_mixtures) --------------- */
const MIXES = ["c9_mixtures_5_4", "c9_mixtures_5_5", "c9_mixtures_5_7"];
MIXES.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "mixture lab missing: " + id));
/* Tyndall: solution hides the beam, colloid shows it */
EVSIMS.open("c9_mixtures_5_4");
ov = document.querySelector(".simmodal");
let yReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(yReads[0].textContent, "No", "solution beam hidden");
ov.querySelector('[data-mix="c"]').click();
assert.strictEqual(yReads[0].textContent, "Yes", "colloid beam visible");
assert.strictEqual(ov.querySelector('[data-mix="c"]').getAttribute("aria-pressed"), "true", "colloid pressed");
ov.querySelector(".simmodal-close").click();
/* mass%: solute / total ×100 */
EVSIMS.open("c9_mixtures_5_5");
ov = document.querySelector(".simmodal");
let mpReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(mpReads[0].textContent, "25.0 %", "25/100 default");
assert.strictEqual(mpReads[1].textContent, "100 g", "total100");
let mRs = ov.querySelectorAll('input[type="range"]');
mRs[0].value = "10"; mRs[1].value = "40";
mRs.forEach(r => r.dispatchEvent(new window.Event("input", { bubbles: true })));
assert.strictEqual(mpReads[0].textContent, "20.0 %", "10/50 =20%");
assert.strictEqual(mpReads[1].textContent, "50 g", "total50");
ov.querySelector(".simmodal-close").click();
/* filtration:20% residue,80% filtrate */
EVSIMS.open("c9_mixtures_5_7");
ov = document.querySelector(".simmodal");
let flReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(flReads[0].textContent, "10.0 g", "50 ml →10 g residue");
assert.strictEqual(flReads[1].textContent, "40.0 ml", "50 ml →40 ml filtrate");
let fR = ov.querySelector('input[type="range"]');
fR.value = "100"; fR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(flReads[0].textContent, "20.0 g", "100 ml →20 g residue");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "mixture labs close cleanly");

/* --------------------- force labs (batch 6: c9_forces) ----------------- */
const FORCES = ["c9_forces_6_4", "c9_forces_6_5", "c9_forces_6_7", "c9_forces_6_9"];
FORCES.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "force lab missing: " + id));
/* balanced vs unbalanced */
EVSIMS.open("c9_forces_6_4");
ov = document.querySelector(".simmodal");
let bReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(bReads[0].textContent, "0.0 N", "equal pushes net zero");
assert(bReads[1].textContent.includes("rest"), "balanced → at rest: " + bReads[1].textContent);
let bRs = ov.querySelectorAll('input[type="range"]');
bRs[0].value = "25"; bRs[0].dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(bReads[0].textContent, "+15.0 N", "25−10 net +15");
assert(bReads[1].textContent.includes("right"), "unbalanced → moves right");
ov.querySelector(".simmodal-close").click();
/* friction: static matches, kinetic caps at μN */
EVSIMS.open("c9_forces_6_5");
ov = document.querySelector(".simmodal");
let frReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(frReads[0].textContent, "10.0 N", "static friction = applied10");
assert(frReads[1].textContent.includes("static"), "block at rest initially");
let frRs = ov.querySelectorAll('input[type="range"]');
frRs[0].value = "40"; frRs[0].dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(frReads[0].textContent, "30.0 N", "kinetic caps at μN =0.3×100");
assert(frReads[1].textContent.includes("sliding"), "block slides when F>μN");
ov.querySelector(".simmodal-close").click();
/* F = ma */
EVSIMS.open("c9_forces_6_7");
ov = document.querySelector(".simmodal");
let fmReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(fmReads[0].textContent, "5.0 m/s²", "20 N /4 kg =5");
assert.strictEqual(fmReads[1].textContent, "15.0 m/s", "gain in3 s");
let fmRs = ov.querySelectorAll('input[type="range"]');
fmRs[0].value = "10"; fmRs[1].value = "4";
fmRs.forEach(r => r.dispatchEvent(new window.Event("input", { bubbles: true })));
assert.strictEqual(fmReads[0].textContent, "2.5 m/s²", "10 N /4 kg =2.5");
ov.querySelector(".simmodal-close").click();
/* conservation of momentum: before = after */
EVSIMS.open("c9_forces_6_9");
ov = document.querySelector(".simmodal");
let moReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(moReads[0].textContent, "24.0 kg·m/s", "m1=4 u1=6 → p=24");
assert.strictEqual(moReads[1].textContent, "24.0 kg·m/s", "after = before (conserved)");
let moRs = ov.querySelectorAll('input[type="range"]');
moRs[0].value = "2"; moRs[0].dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(moReads[0].textContent, "12.0 kg·m/s", "m1=2 → p=12");
assert.strictEqual(moReads[1].textContent, "12.0 kg·m/s", "still conserved");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "force labs close cleanly");

/* ------------------- work-energy labs (batch 7) ------------------------ */
const WORKS = ["c9_work_energy_7_1", "c9_work_energy_7_7", "c9_work_energy_7_9"];
WORKS.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "work lab missing: " + id));
/* W = F s cosθ */
EVSIMS.open("c9_work_energy_7_1");
ov = document.querySelector(".simmodal");
let wkReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(wkReads[0].textContent, "50.0 J", "F10 s5 θ0 →50 J");
assert.strictEqual(wkReads[1].textContent, "10.0 N", "full component along motion");
let wkRs = ov.querySelectorAll('input[type="range"]');
wkRs[2].value = "90"; wkRs[2].dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(wkReads[0].textContent, "0.0 J", "θ=90° zero work");
assert.strictEqual(wkReads[1].textContent, "0.0 N", "component vanishes");
assert(ov.querySelector(".sim-nature").textContent.includes("zero"), "zero-work chip");
wkRs[2].value = "60"; wkRs[2].dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(wkReads[0].textContent, "25.0 J", "F10 s5 cos60 →25 J");
ov.querySelector(".simmodal-close").click();
/* pendulum: PE release = KE bottom */
EVSIMS.open("c9_work_energy_7_7");
ov = document.querySelector(".simmodal");
let pdReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(pdReads[0].textContent, "1.0 J", "PE at20 cm");
assert.strictEqual(pdReads[1].textContent, "1.0 J", "KE equals PE (conserved)");
let pdR = ov.querySelector('input[type="range"]');
pdR.value = "50"; pdR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(pdReads[0].textContent, "2.5 J", "PE at50 cm =0.5×9.8×0.5");
assert.strictEqual(pdReads[1].textContent, "2.5 J", "KE still equals PE");
ov.querySelector(".simmodal-close").click();
/* lever + pulley MA */
EVSIMS.open("c9_work_energy_7_9");
ov = document.querySelector(".simmodal");
let mcReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(mcReads[0].textContent, "3.0×", "lever MA =30/10");
assert.strictEqual(mcReads[1].textContent, "16.7 N", "effort =50/3");
ov.querySelector('[data-mc="pulley"]').click();
assert.strictEqual(ov.querySelector('[data-mc="pulley"]').getAttribute("aria-pressed"), "true", "pulley pressed");
let pR = ov.querySelector('.w-ctl input[type="range"]');
pR.value = "4"; pR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(mcReads[0].textContent, "4.0×", "pulley MA =4 strands");
assert.strictEqual(mcReads[1].textContent, "12.5 N", "effort =50/4");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "work labs close cleanly");

/* --------------------- atom labs (batch 8) ----------------------------- */
const ATOMS = ["c9_atom_8_2_2", "c9_atom_8_7", "c9_atom_8_8",
               "c9_atomic_foundations_9_4_1", "c9_atomic_foundations_9_4_2"];
ATOMS.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "atom lab missing: " + id));
/* gold-foil: thickness drives pass/deflect percentages */
EVSIMS.open("c9_atom_8_2_2");
ov = document.querySelector(".simmodal");
let gfReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(gfReads[0].textContent, "100%", "zero foil → all pass");
assert.strictEqual(gfReads[1].textContent, "0%", "zero foil → none deflect");
let gfR = ov.querySelector('input[type="range"]');
gfR.value = "5"; gfR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(gfReads[0].textContent, "33%", "thick foil →33% pass (0.8^5)");
assert.strictEqual(gfReads[1].textContent, "67%", "67% deflected");
ov.querySelector(".simmodal-close").click();
/* shells:2,8,8,2 filling */
EVSIMS.open("c9_atom_8_7");
ov = document.querySelector(".simmodal");
let shReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(shReads[0].textContent, "2,6", "O config");
assert.strictEqual(shReads[1].textContent, "6", "O outermost");
let shR = ov.querySelector('input[type="range"]');
shR.value = "20"; shR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(shReads[0].textContent, "2,8,8,2", "Ca config");
shR.value = "10"; shR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert(ov.querySelector(".sim-nature").textContent.includes("noble"), "Ne noble chip");
ov.querySelector(".simmodal-close").click();
/* valency: dots + H bonding */
EVSIMS.open("c9_atom_8_8");
ov = document.querySelector(".simmodal");
let vaReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(vaReads[0].textContent, "6", "O valency6");
assert.strictEqual(vaReads[1].textContent, "2 H", "O binds2 H");
let vaR = ov.querySelector('input[type="range"]');
vaR.value = "17"; vaR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(vaReads[0].textContent, "7", "Cl valency7");
assert.strictEqual(vaReads[1].textContent, "1 H", "Cl binds1 H");
vaR.value = "10"; vaR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(vaReads[0].textContent, "0", "Ne valency0");
ov.querySelector(".simmodal-close").click();
/* covalent: single → triple */
EVSIMS.open("c9_atomic_foundations_9_4_1");
ov = document.querySelector(".simmodal");
let coReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(coReads[0].textContent, "single", "default single bond");
let coR = ov.querySelector('input[type="range"]');
coR.value = "3"; coR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(coReads[0].textContent, "triple", "3 pairs → triple");
assert.strictEqual(coReads[1].textContent, "3 pairs", "pair count");
ov.querySelector(".simmodal-close").click();
/* ionic: NaCl1 e⁻ → MgO2 e⁻ */
EVSIMS.open("c9_atomic_foundations_9_4_2");
ov = document.querySelector(".simmodal");
let ioReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ioReads[0].textContent, "1 electron", "NaCl transfers1");
assert.strictEqual(ioReads[1].textContent, "Na⁺ Cl⁻", "NaCl ions");
ov.querySelector('[data-ion="mgo"]').click();
assert.strictEqual(ioReads[0].textContent, "2 electrons", "MgO transfers2");
assert.strictEqual(ioReads[1].textContent, "Mg²⁺ O²⁻", "MgO ions");
assert.strictEqual(ov.querySelector('[data-ion="mgo"]').getAttribute("aria-pressed"), "true", "MgO pressed");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "atom labs close cleanly");

/* --------------------- sound labs (batch 9: c9_sound) ------------------ */
const SOUNDS = ["c9_sound_10_6", "c9_sound_10_6_3", "c9_sound_10_7_1"];
SOUNDS.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "sound lab missing: " + id));
/* wave: λ = v/f, T = 1/f */
EVSIMS.open("c9_sound_10_6");
ov = document.querySelector(".simmodal");
let wvReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(wvReads[0].textContent, "25.0 cm", "f4 → λ25");
assert.strictEqual(wvReads[1].textContent, "0.250 s", "f4 → T0.250");
let wvRs = ov.querySelectorAll('input[type="range"]');
wvRs[0].value = "5"; wvRs[0].dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(wvReads[0].textContent, "20.0 cm", "f5 → λ20");
ov.querySelector(".simmodal-close").click();
/* speed of sound: v =331 +0.6T */
EVSIMS.open("c9_sound_10_6_3");
ov = document.querySelector(".simmodal");
let spReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(spReads[0].textContent, "343.0 m/s", "T20 →343");
let spR = ov.querySelector('input[type="range"]');
spR.value = "0"; spR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(spReads[0].textContent, "331.0 m/s", "T0 →331");
spR.value = "50"; spR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(spReads[0].textContent, "361.0 m/s", "T50 →361");
ov.querySelector(".simmodal-close").click();
/* echo: t =2d/340 */
EVSIMS.open("c9_sound_10_7_1");
ov = document.querySelector(".simmodal");
let ecReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ecReads[0].textContent, "1.00 s", "d170 →1.00 s");
assert.strictEqual(ecReads[1].textContent, "170 m", "distance readout");
let ecR = ov.querySelector('input[type="range"]');
ecR.value = "340"; ecR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ecReads[0].textContent, "2.00 s", "d340 →2.00 s");
ecR.value = "100"; ecR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ecReads[0].textContent, "0.59 s", "d100 →0.59 s (200/340)");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "sound labs close cleanly");

/* -------- Cell semantic oracle: runtime topic → label → mounted model --------
   has(id) alone allowed the old 11-topic aliases to survive the 21-topic NCERT
   expansion. Check all 21 source topics, exact labels and initial model state,
   then exercise every newly aligned interaction. */
{
  assert(cellRuntime && cellRuntime.spreads.length === 21, "runtime Cell world missing");
  const oracle = [
    { id: "c9_cell_2_1", title: "What is a cell", label: "Cell: Unit of Life", outs: ["Cell"], reads: ["Cell", "basic structural unit"] },
    { id: "c9_cell_2_2", title: "Discovery of the cell", label: "Discovery of the Cell", outs: ["1665"], reads: ["Robert Hooke", "box-like compartments in dead cork — named cells"] },
    { id: "c9_cell_2_3", title: "Invention of the microscope", label: "Microscope & Magnification", outs: ["40×", "10×"], reads: ["400×", "≈0.2 μm"] },
    { id: "c9_cell_2_4", title: "How cells appear", label: "How Cells Appear", outs: ["Onion peel"], reads: ["Regular rectangles", "Transparent contents; faint nucleus"], pressed: ['[data-stain="off"]'] },
    { id: "c9_cell_2_5", title: "The cell theory", label: "Cell Theory Timeline", outs: ["1838"], reads: ["Matthias Schleiden", "all plants are made of cells"] },
    { id: "c9_cell_2_6", title: "Plant cell and animal cell", label: "Plant vs Animal Cell", outs: [], reads: ["Chloroplast", "Plant cell"], pressed: ['[data-cell="p"]', '[data-org="chloroplast"]'] },
    { id: "c9_cell_2_7", title: "Characteristics of cells", label: "Cell Size, Shape & Diversity", outs: ["Mycoplasma"], reads: ["≈0.1 μm", "Minute, variable"] },
    { id: "c9_cell_2_8", title: "Structure of an animal cell", label: "Animal Cell Structure", outs: [], reads: ["Cell membrane", "Animal cell"], pressed: ['[data-cell="a"]', '[data-org="membrane"]'] },
    { id: "c9_cell_2_9", title: "Structure of a plant cell", label: "Plant Cell Structure", outs: [], reads: ["Cell wall", "Plant cell"], pressed: ['[data-cell="p"]', '[data-org="wall"]'] },
    { id: "c9_cell_2_10", title: "Prokaryotic and eukaryotic cells", label: "Prokaryotic & Eukaryotic Cells", outs: ["Prokaryote"], reads: ["no membrane-bound nucleus", "bacteria · 1–10 µm · nucleoid + plasmids"] },
    { id: "c9_cell_2_11", title: "Plasma membrane and permeability", label: "Plasma Membrane & Osmosis", outs: ["10 %"], reads: null },
    { id: "c9_cell_2_12", title: "Cell wall and vacuoles", label: "Cell Wall & Vacuoles", outs: ["Plant"], reads: ["cellulose wall — rigid", "one large central vacuole"] },
    { id: "c9_cell_2_13", title: "Nucleus and chromosomes", label: "Nucleus & Chromosomes", outs: ["Nucleus"], reads: ["DNA control centre — growth & reproduction", "centre of cell"] },
    { id: "c9_cell_2_14", title: "Mitochondria and chloroplast", label: "Mitochondria & Chloroplast", outs: [], reads: ["Mitochondria", "Plant cell"], pressed: ['[data-cell="p"]', '[data-org="mitochondria"]'] },
    { id: "c9_cell_2_15", title: "Endoplasmic reticulum, Golgi and lysosomes", label: "ER, Golgi & Lysosomes", outs: ["Endoplasmic reticulum"], reads: ["Membrane network — makes & moves proteins and lipids", "near nucleus"] },
    { id: "c9_cell_2_16", title: "Cell division", label: "Cell Cycle & Division", outs: ["Interphase"], reads: ["Interphase", "→ 2 daughter cells · 2n"], pressed: ['[data-dv="mitosis"]'] },
    { id: "c9_cell_2_17", title: "Mitosis (mitotic cell division)", label: "Mitosis: Growth & Repair", outs: ["Prophase"], reads: ["Prophase", "→ 2 daughter cells · 2n"], pressed: ['[data-dv="mitosis"]'] },
    { id: "c9_cell_2_18", title: "Meiosis (meiotic cell division)", label: "Meiosis: Reduction Division", outs: ["Prophase I"], reads: ["Prophase I", "→ 4 haploid cells · n"], pressed: ['[data-dv="meiosis"]'] },
    { id: "c9_cell_2_19", title: "Need of meiosis", label: "Why Meiosis: n → 2n", outs: ["Human", "Body cell (2n)"], reads: ["2n = 46", "46 → 23 → 46"] },
    { id: "c9_cell_2_20", title: "Biomolecules and cell functions", label: "Biomolecules & Cell Functions", outs: ["Carbohydrates"], reads: ["monosaccharides (glucose)", "instant energy — ATP fuel"] },
    { id: "c9_cell_2_21", title: "Recent advances, cell division and cancer", label: "Checkpoints, Division & Cancer", outs: ["Round 4"], reads: ["Stopped at contact", "8 cells (model)"], pressed: ['[data-checkpoint="working"]'] }
  ];
  const actualTopics = Array.from(cellRuntime.spreads, s => ({ id: s.id, section: s.section, title: s.title }));
  assert.deepStrictEqual(actualTopics, oracle.map((r, i) => ({ id: r.id, section: "2." + (i + 1), title: r.title })),
    "Cell runtime topic order drift");
  assert(cellRuntime.spreads.every(s => typeof s.titleHi === "string" && s.titleHi.length > 1), "Cell Hindi title missing");

  /* Cell has no legitimate Arabic or Thai script and no CJK full stops. Catch
     the historical mixed-script tokens as well as future contamination, without
     rejecting intentional bilingual scientific tokens in other chapters. */
  const cellContamination = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufefc\u0e00-\u0e7f\u3002]/;
  assert(!cellContamination.test(cellRuntime.serialized), "cross-script/CJK contamination in generated Cell world");
  for (const bad of ["Latinتين", "Latinتिन", "chromatinتين", "chromatinتिन", "آवर्धक", "जाลิका", "बाक़"]) {
    assert(!cellRuntime.serialized.includes(bad), "corrupted Cell token returned: " + bad);
  }
  assert(cellRuntime.serialized.includes("Latin cellula"), "§2.2 Latin cellula repair missing");
  assert(cellRuntime.serialized.includes("chromatin, which condenses"), "§2.13 chromatin repair missing");
  assert(cellRuntime.serialized.includes("आवर्धक लेंस"), "§2.3 Hindi आवर्धक repair missing");
  assert(cellRuntime.serialized.includes("निर्जीव कॉर्क ऊतक"), "§2.2 Hindi cork repair missing");

  /* The lazy pack must independently mirror runtime topics, diagram nodes and
     per-topic Predict quizzes; an inert JSON pack is not updated by build_chapters. */
  const runtimeSpreads = JSON.parse(cellRuntime.serialized);
  const captionRegister = JSON.parse(fs.readFileSync(path.join(ROOT, "authoring/cell_captions.json"), "utf8"));
  assert.strictEqual(cellPackDisk.sections.length, 21, "Cell pack section count");
  assert.strictEqual(cellPackDisk["3d_blocks"].length, 21, "Cell pack scene count");
  assert.strictEqual(cellPackDisk.quiz.length, 21, "Cell pack quiz count");
  assert(!cellContamination.test(JSON.stringify(cellPackDisk)) && !JSON.stringify(cellPackDisk).includes("बाक़"),
    "cross-script/CJK/cork contamination in Cell EVPACK");
  const packPartIds = new Set();
  runtimeSpreads.forEach((sp, i) => {
    const sec = cellPackDisk.sections[i], block = cellPackDisk["3d_blocks"][i], quiz = cellPackDisk.quiz[i];
    assert.deepStrictEqual({ id: sec.id, spread: sec.spread, en: sec.title_en, hi: sec.title_hi },
      { id: sp.section, spread: i, en: sp.title, hi: sp.titleHi }, "Cell pack section drift " + sp.section);
    assert.strictEqual(block.spread, i, "Cell scene spread drift " + sp.section);
    assert.strictEqual(block.sceneId, "c9_cell::spread_" + sp.section.replace(".", "_"), "Cell scene ID " + sp.section);
    assert.strictEqual(block.title_en, sp.title, "Cell scene EN title " + sp.section);
    assert.strictEqual(block.title_hi, sp.titleHi, "Cell scene HI title " + sp.section);
    const parts = block.spec.parts;
    assert.deepStrictEqual(parts.map(p => p.label_en), sp.scene.fig.labels, "Cell scene node drift " + sp.section);
    assert.strictEqual(parts.length, captionRegister[sp.section].length, "caption arity " + sp.section);
    parts.forEach((part, j) => {
      const [en, hi, definitionEn, definitionHi] = captionRegister[sp.section][j];
      assert.strictEqual(part.id, sp.id + "__p" + j, "Cell part ID drift " + sp.section);
      assert(!packPartIds.has(part.id), "duplicate Cell part ID " + part.id);
      packPartIds.add(part.id);
      assert.strictEqual(part.label_hi, hi, "Cell part Hindi label " + part.id);
      assert.deepStrictEqual(cellPackDisk.bilingual_captions[part.id], {
        title_en: en, title_hi: hi, definition_en: definitionEn, definition_hi: definitionHi
      }, "Cell part caption drift " + part.id);
    });
    assert.deepStrictEqual(quiz, {
      id: "q_" + i, q_en: sp.predict.q, q_hi: sp.predictHi.q,
      options_en: sp.predict.options, options_hi: sp.predictHi.options,
      a: sp.predict.a, why_en: sp.predict.why, why_hi: sp.predictHi.why
    }, "Cell quiz drift " + sp.section);
  });
  assert.strictEqual(packPartIds.size, Object.keys(cellPackDisk.bilingual_captions).length,
    "orphan Cell bilingual caption");
  console.log("Cell EVPACK oracle: 21/21 sections, scenes, quizzes and " + packPartIds.size + " captions match runtime PASS");

  const readsOf = modal => [...modal.querySelectorAll(".sim-read b")].map(x => x.textContent);
  const outsOf = modal => [...modal.querySelectorAll(".sim-ctl output")].map(x => x.textContent);
  const fire = (input, value) => {
    input.value = String(value);
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  };
  const openCell = id => {
    EVSIMS.open(id);
    const modal = document.querySelector(".simmodal");
    assert(modal, "Cell lab did not mount: " + id);
    return modal;
  };
  const closeCell = () => {
    document.querySelector(".simmodal-close").click();
    assert(!document.querySelector(".simmodal"), "Cell lab did not close");
  };

  for (const row of oracle) {
    assert.strictEqual(EVSIMS.has(row.id), true, "missing current Cell lab: " + row.id);
    assert.strictEqual(EVSIMS.label(row.id), row.label, "wrong Cell launcher label: " + row.id);
    const modal = openCell(row.id);
    assert.deepStrictEqual(outsOf(modal), row.outs, "wrong initial controls: " + row.id);
    if (row.reads) assert.deepStrictEqual(readsOf(modal), row.reads, "wrong initial model: " + row.id);
    else {
      assert.strictEqual(readsOf(modal)[0], "→ into cell", "§2.11 must model osmosis");
      assert(/^\d+%$/.test(readsOf(modal)[1]), "§2.11 cell-volume readout");
    }
    (row.pressed || []).forEach(sel => {
      const button = modal.querySelector(sel);
      assert(button && button.getAttribute("aria-pressed") === "true", "wrong pressed initial state " + row.id + ": " + sel);
    });
    closeCell();
  }

  /* §2.3: compound magnification multiplies; light resolution stays distinct. */
  let modal = openCell("c9_cell_2_3");
  let sliders = modal.querySelectorAll('input[type="range"]');
  fire(sliders[0], 0); fire(sliders[1], 5);
  assert.strictEqual(readsOf(modal)[0], "20×", "4× objective × 5× eyepiece");
  assert(modal.querySelector(".sim-eq").textContent.includes("4 × 5 = 20×"), "microscope substitution");
  fire(sliders[0], 3); fire(sliders[1], 10);
  assert.strictEqual(readsOf(modal)[0], "1000×", "100× objective × 10× eyepiece");
  assert.strictEqual(readsOf(modal)[1], "≈0.2 μm", "magnification must not invent finer light resolution");
  closeCell();

  /* §2.4: onion/cheek stain contrast; cork remains empty dead walls. */
  modal = openCell("c9_cell_2_4");
  modal.querySelector('[data-stain="on"]').click();
  assert.strictEqual(readsOf(modal)[1], "Boundary + darker nucleus", "stained onion nucleus");
  fire(modal.querySelector('input[type="range"]'), 2);
  assert.strictEqual(outsOf(modal)[0], "Human cheek cell", "cheek mount sample");
  fire(modal.querySelector('input[type="range"]'), 0);
  assert.strictEqual(readsOf(modal)[1], "Dead cork — no living contents", "cork interpretation");
  assert([...modal.querySelectorAll("[data-stain]")].every(b => b.disabled), "stain disabled for dead cork");
  closeCell();

  /* §2.5: Schleiden → Schwann → Virchow completes the theory timeline. */
  modal = openCell("c9_cell_2_5");
  const theorySlider = modal.querySelector('input[type="range"]');
  fire(theorySlider, 4);
  assert.strictEqual(outsOf(modal)[0], "1839", "Schwann year");
  assert(readsOf(modal)[0].includes("Schwann") && readsOf(modal)[1].includes("animals"), "Schwann animal contribution");
  fire(theorySlider, 5);
  assert(readsOf(modal)[1].includes("pre-existing cell"), "Virchow omnis cellula-e-cellula");
  closeCell();

  /* §2.7: size extremes and the single-celled zygote origin. */
  modal = openCell("c9_cell_2_7");
  const diversitySlider = modal.querySelector('input[type="range"]');
  fire(diversitySlider, 5);
  assert.strictEqual(readsOf(modal)[0], "up to nearly 1 m", "nerve-cell scale");
  fire(diversitySlider, 7);
  assert.strictEqual(readsOf(modal)[0], "one diploid cell (2n)", "zygote organisation");
  assert(modal.querySelector(".sim-nature").textContent.includes("begins as one zygote"), "zygote characteristic");
  closeCell();

  /* §2.14: both energy organelles are inspectable on the plant-cell explorer. */
  modal = openCell("c9_cell_2_14");
  modal.querySelector('[data-org="chloroplast"]').click();
  assert.strictEqual(readsOf(modal)[0], "Chloroplast", "chloroplast selectable beside mitochondria");
  assert(modal.querySelector(".sim-eq").textContent.includes("photosynthesis"), "chloroplast function");
  closeCell();

  /* §2.19: meiosis halves 2n; fertilisation restores the species' diploid set. */
  modal = openCell("c9_cell_2_19");
  sliders = modal.querySelectorAll('input[type="range"]');
  fire(sliders[0], 0); fire(sliders[1], 2);
  assert.deepStrictEqual(readsOf(modal), ["n = 4", "8 → 4 → 8"], "fruit-fly gametes");
  fire(sliders[1], 4);
  assert.strictEqual(readsOf(modal)[0], "2n = 8", "fruit-fly zygote restored");
  fire(sliders[0], 3); fire(sliders[1], 3);
  assert.deepStrictEqual(readsOf(modal), ["23 + 23", "46 → 23 → 46"], "human fertilisation");
  closeCell();

  /* §2.21: identical rounds produce contact-limited growth versus a tumour model. */
  modal = openCell("c9_cell_2_21");
  modal.querySelector('[data-checkpoint="damaged"]').click();
  assert.deepStrictEqual(readsOf(modal), ["Ignores contact signal", "16 cells (model)"], "checkpoint loss at round 4");
  fire(modal.querySelector('input[type="range"]'), 5);
  assert.strictEqual(readsOf(modal)[1], "32 cells (model)", "uncontrolled round 5 population");
  assert(modal.querySelector(".sim-nature").textContent.includes("break away"), "malignant spread note");
  modal.querySelector('[data-checkpoint="working"]').click();
  assert.deepStrictEqual(readsOf(modal), ["Stopped at contact", "8 cells (model)"], "working checkpoint caps growth");
  closeCell();

  /* Hindi-only scientific terminology in the shared Cell labs. */
  simLang = "hi";
  try {
    modal = openCell("c9_cell_2_12");
    assert.strictEqual(readsOf(modal)[1], "एक बड़ी केंद्रीय रिक्तिका", "vacuole ≠ stoma");
    assert.strictEqual(modal.querySelector(".sim-lab-b").textContent, "रिक्तिका", "Hindi vacuole label");
    closeCell();
    modal = openCell("c9_cell_2_8");
    assert.strictEqual(readsOf(modal)[1], "जन्तु कोशिका", "animal cell Hindi term");
    closeCell();
    modal = openCell("c9_cell_2_14");
    assert.strictEqual(modal.querySelector('[data-org="mitochondria"]').textContent, "माइटोकॉन्ड्रिया", "mitochondria Hindi term");
    closeCell();
    modal = openCell("c9_cell_2_18");
    assert.strictEqual(readsOf(modal)[0], "प्रोफेज़ I", "explicit meiosis-I Hindi stage");
    assert.strictEqual(readsOf(modal)[1], "→ 4 अर्धगुणित कोशिकाएँ · n", "haploid Hindi term");
    closeCell();
    const hindiCanvasCases = [
      ["c9_cell_2_13", null, "केन्द्रक · केन्द्रिका"],
      ["c9_cell_2_13", "1", "प्रतिकृत गुणसूत्र · DNA + प्रोटीन"],
      ["c9_cell_2_15", "2", "अंतर्द्रव्यी जालिका · बिंदु = राइबोसोम"],
      ["c9_cell_2_15", "3", "गॉल्जी ढेर → पुटिकाएँ पदार्थ ले जाती हैं"],
      ["c9_cell_2_15", "4", "लाइसोसोम — भीतर पाचक एंज़ाइम"],
      ["c9_cell_2_10", "0", "न्यूक्लियॉइड — केन्द्रक झिल्ली नहीं"],
      ["c9_cell_2_10", "1", "झिल्ली-बद्ध केन्द्रक + अंगक"],
      ["c9_cell_2_12", "0", "बड़ी केंद्रीय रिक्तिका"],
      ["c9_cell_2_12", "1", "भित्ति नहीं — लचीली झिल्ली"]
    ];
    hindiCanvasCases.forEach(([id, value, expected]) => {
      modal = openCell(id); drawn.length = 0;
      const range = modal.querySelector('input[type="range"]');
      if (value !== null) range.value = value;
      range.dispatchEvent(new window.Event("input", { bubbles: true }));
      stepSimFrame();
      assert(drawn.includes(expected), id + " Hindi canvas label missing: " + expected + " | " + drawn.join(" / "));
      closeCell();
    });
    modal = openCell("c9_cell_2_12");
    assert.strictEqual(modal.querySelector(".sim-eq").textContent, "भित्ति: सेलूलोज़ · रिक्तिका: रिक्तिका-दाब", "Hindi wall equation");
    closeCell();
  } finally { simLang = "en"; }
  console.log("Cell semantic oracle: 21/21 topic→label→model mappings, text guard, targeted interactions and Hindi terms PASS");
}

/* ----------------- reproduction labs (batch 10) ------------------------ */
const BIOS = ["c9_cell_2_17", "c9_reproduction9_11_2_1", "c9_reproduction9_11_2_3"];
BIOS.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "bio lab missing: " + id));
/* mitosis vs meiosis: stages + outcome */
EVSIMS.open("c9_cell_2_17");
ov = document.querySelector(".simmodal");
let dvReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(dvReads[0].textContent, "Prophase", "default stage Prophase");
assert(dvReads[1].textContent.includes("2 daughter cells"), "mitosis →2 daughter cells: " + dvReads[1].textContent);
let dvR = ov.querySelector('input[type="range"]');
drawn.length = 0;
dvR.value = "3"; dvR.dispatchEvent(new window.Event("input", { bubbles: true })); stepSimFrame();
assert.strictEqual(dvReads[0].textContent, "Anaphase", "stage slider → Anaphase");
assert(drawn.includes("sister chromatids move to opposite poles"), "mitotic Anaphase separates sister chromatids");
dvR.value = "4"; dvR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(dvReads[0].textContent, "Telophase", "stage slider → Telophase");
ov.querySelector('[data-dv="meiosis"]').click();
drawn.length = 0; stepSimFrame();
assert.strictEqual(dvReads[0].textContent, "Telophase I", "meiosis slider identifies division I");
assert(dvReads[1].textContent.includes("4 haploid cells"), "meiosis I + II →4 haploid cells: " + dvReads[1].textContent);
assert(drawn.includes("2 haploid (n) cells; meiosis II → 4 cells"), "Telophase I canvas gives two cells before meiosis II");
drawn.length = 0;
dvR.value = "3"; dvR.dispatchEvent(new window.Event("input", { bubbles: true })); stepSimFrame();
assert.strictEqual(dvReads[0].textContent, "Anaphase I", "Anaphase I is distinct from mitotic Anaphase");
assert(drawn.includes("homologues separate; chromatids stay joined"), "Anaphase I separates homologues, not sister chromatids");
assert.strictEqual(ov.querySelector('[data-dv="meiosis"]').getAttribute("aria-pressed"), "true", "meiosis pressed");
ov.querySelector(".simmodal-close").click();
/* crossing over: recombinant % */
EVSIMS.open("c9_reproduction9_11_2_1");
ov = document.querySelector(".simmodal");
let vrReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(vrReads[0].textContent, "0.0 %", "no crossover →0%");
assert.strictEqual(vrReads[1].textContent, "0", "no new combos");
let vrR = ov.querySelector('input[type="range"]');
vrR.value = "4"; vrR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(vrReads[0].textContent, "50.0 %", "4 crossovers →50%");
assert.strictEqual(vrReads[1].textContent, "16", "16 new combos");
ov.querySelector(".simmodal-close").click();
/* self vs cross pollination */
EVSIMS.open("c9_reproduction9_11_2_3");
ov = document.querySelector(".simmodal");
let poReads = ov.querySelectorAll(".sim-read b");
assert(poReads[0].textContent.includes("Same"), "default self: " + poReads[0].textContent);
ov.querySelector('[data-po="cross"]').click();
assert(poReads[0].textContent.includes("Another"), "cross → another plant");
assert.strictEqual(poReads[1].textContent, "High", "cross → high variation");
assert.strictEqual(ov.querySelector('[data-po="cross"]').getAttribute("aria-pressed"), "true", "cross pressed");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "bio labs close cleanly");

/* ----------------- earth/diversity labs (batch 11) -------------------- */
const EARTHS = ["c9_diversity_12_7", "c9_earth_13_2", "c9_earth_13_5"];
EARTHS.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "earth lab missing: " + id));
/* taxonomy: rank → human example */
EVSIMS.open("c9_diversity_12_7");
ov = document.querySelector(".simmodal");
let txReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(txReads[0].textContent, "Kingdom", "default rank Kingdom");
assert.strictEqual(txReads[1].textContent, "Animalia", "human kingdom");
let txR = ov.querySelector('input[type="range"]');
txR.value = "6"; txR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(txReads[0].textContent, "Species", "rank6 Species");
assert.strictEqual(txReads[1].textContent, "Homo sapiens", "binomial name");
txR.value = "5"; txR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(txReads[1].textContent, "Homo", "genus");
ov.querySelector(".simmodal-close").click();
/* EM spectrum: slider → band + wavelength */
EVSIMS.open("c9_earth_13_2");
ov = document.querySelector(".simmodal");
let emReads = ov.querySelectorAll(".sim-read b");
let emR = ov.querySelector('input[type="range"]');
emR.value = "0"; emR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(emReads[1].textContent, "Gamma", "s0 → gamma");
assert.strictEqual(emReads[0].textContent, "1.0 pm", "s0 →1 pm");
emR.value = "38"; emR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(emReads[1].textContent, "Visible", "s38 → visible");
emR.value = "100"; emR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(emReads[1].textContent, "Radio", "s100 → radio");
assert(emReads[0].textContent.includes("km"), "radio λ in km: " + emReads[0].textContent);
ov.querySelector(".simmodal-close").click();
/* water cycle: sun drives evaporation + rainfall */
EVSIMS.open("c9_earth_13_5");
ov = document.querySelector(".simmodal");
let wtReads = ov.querySelectorAll(".sim-read b");
let wtR = ov.querySelector('input[type="range"]');
wtR.value = "0"; wtR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(wtReads[0].textContent, "0.0 mm/day", "no sun → no evaporation");
wtR.value = "100"; wtR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(wtReads[0].textContent, "50.0 mm/day", "full sun →50 evap");
assert.strictEqual(wtReads[1].textContent, "40.0 mm/day", "full sun →40 rain");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "earth labs close cleanly");

/* ------------- showcase labs (batch 12: c9_pure, c9_atoms) ------------ */
const SHOWS = ["showcase_separating_the_components_", "showcase_the_law_of_conservation_of"];
SHOWS.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "showcase lab missing: " + id));
/* separation steps */
EVSIMS.open("showcase_separating_the_components_");
ov = document.querySelector(".simmodal");
let sepReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(sepReads[0].textContent, "Mixture", "step0 Mixture");
assert.strictEqual(sepReads[1].textContent, "—", "nothing removed yet");
let sepR = ov.querySelector('input[type="range"]');
sepR.value = "1"; sepR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(sepReads[0].textContent, "Filtration", "step1");
assert.strictEqual(sepReads[1].textContent, "Sand", "filtration removes sand");
sepR.value = "2"; sepR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(sepReads[1].textContent, "Salt", "evaporation removes salt");
sepR.value = "3"; sepR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(sepReads[0].textContent, "Condensation", "step3");
assert.strictEqual(sepReads[1].textContent, "Water", "condensation recovers water");
ov.querySelector(".simmodal-close").click();
/* conservation of mass: balance stays level, totals match */
EVSIMS.open("showcase_the_law_of_conservation_of");
ov = document.querySelector(".simmodal");
let cmReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(cmReads[0].textContent, "8.0 g", "start: all reactants");
assert.strictEqual(cmReads[1].textContent, "0.0 g", "start: no product");
let cmR = ov.querySelector('input[type="range"]');
cmR.value = "50"; cmR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(cmReads[0].textContent, "4.0 g", "half:4 g left");
assert.strictEqual(cmReads[1].textContent, "4.0 g", "half:4 g made");
cmR.value = "100"; cmR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(cmReads[0].textContent, "0.0 g", "end: reactants gone");
assert.strictEqual(cmReads[1].textContent, "8.0 g", "end:8 g product (total conserved)");
assert(ov.querySelector(".sim-nature").textContent.includes("conserved"), "conservation chip");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "showcase labs close cleanly");

/* ----------------- chemistry labs (batch 13: c10_reactions) ---------- */
const CHEMS = ["c10_reactions_1_2", "c10_reactions_1_5",
               "c10_acids_2_5", "c10_acids_2_3"];
CHEMS.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "chem lab missing: " + id));
/* balancing: default balanced; wrong O2 breaks oxygen */
EVSIMS.open("c10_reactions_1_2");
ov = document.querySelector(".simmodal");
let blReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(blReads[0].textContent, "H: 4 = 4", "H balanced at h2o=2");
assert.strictEqual(blReads[1].textContent, "O: 4 = 4", "O balanced at o2=2 (CH4+2O2→CO2+2H2O)");
assert(ov.querySelector(".sim-nature").textContent.includes("balanced"), "balanced chip");
let blRs = ov.querySelectorAll('input[type="range"]');
blRs[0].value = "3"; blRs[0].dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(blReads[1].textContent, "O: 6 ≠ 4", "o2=3 breaks oxygen");
assert(!ov.querySelector(".sim-nature").textContent.includes("balanced —"), "unbalanced chip");
blRs[0].value = "2"; blRs[0].dispatchEvent(new window.Event("input", { bubbles: true }));
ov.querySelector(".simmodal-close").click();
/* displacement: Zn reacts, Cu does not */
EVSIMS.open("c10_reactions_1_5");
ov = document.querySelector(".simmodal");
let dsReads = ov.querySelectorAll(".sim-read b");
assert(dsReads[0].textContent.includes("Yes"), "Zn+CuSO4 reacts");
assert.strictEqual(dsReads[1].textContent, "Zn > Cu", "reactivity order");
ov.querySelector('[data-ds="cu"]').click();
assert(dsReads[0].textContent.includes("No reaction"), "Cu+ZnSO4 does not react");
assert.strictEqual(dsReads[1].textContent, "Cu < Zn", "reverse order");
ov.querySelector(".simmodal-close").click();
/* pH scale */
EVSIMS.open("c10_acids_2_5");
ov = document.querySelector(".simmodal");
let phReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(phReads[0].textContent, "pH 7", "default neutral");
assert.strictEqual(phReads[1].textContent, "Neutral", "nature neutral");
let phR = ov.querySelector('input[type="range"]');
phR.value = "2"; phR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(phReads[1].textContent, "Strong acid", "pH2 strong acid");
phR.value = "13"; phR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(phReads[1].textContent, "Strong base", "pH13 strong base");
ov.querySelector(".simmodal-close").click();
/* indicators: litmus red in acid, blue in base; phenolphthalein pink in base */
EVSIMS.open("c10_acids_2_3");
ov = document.querySelector(".simmodal");
let indReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(indReads[0].textContent, "Red", "litmus acid → Red");
assert.strictEqual(indReads[1].textContent, "Acidic", "solution acidic");
ov.querySelector('[data-sol="base"]').click();
assert.strictEqual(indReads[0].textContent, "Blue", "litmus base → Blue");
ov.querySelector('[data-ind="phph"]').click();
assert.strictEqual(indReads[0].textContent, "Pink", "phenolphthalein base → Pink");
ov.querySelector('[data-sol="acid"]').click();
assert.strictEqual(indReads[0].textContent, "Colorless", "phenolphthalein acid → Colorless");
ov.querySelector('[data-ind="mo"]').click();
assert.strictEqual(indReads[0].textContent, "Red", "methyl orange acid → Red");
ov.querySelector('[data-sol="base"]').click();
assert.strictEqual(indReads[0].textContent, "Yellow", "methyl orange base → Yellow");
ov.querySelector('.simmodal-close').click();
assert(!document.querySelector(".simmodal"), "chem labs close cleanly");

/* ------------- batch14: titration, reactivity, allotropes ------------ */
const B14 = ["c10_acids_2_4", "c10_metals_3_3",
             "allotrope_one_element_three_structur"];
B14.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "batch14 lab missing: " + id));
/* titration: pH rises to7 at25 mL, then basic */
EVSIMS.open("c10_acids_2_4");
ov = document.querySelector(".simmodal");
let ttReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ttReads[0].textContent, "1.0", "start pH1");
assert.strictEqual(ttReads[1].textContent, "Colorless", "acidic → colourless");
let ttR = ov.querySelector('input[type="range"]');
ttR.value = "25"; ttR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ttReads[0].textContent, "7.0", "endpoint pH7");
assert.strictEqual(ttReads[1].textContent, "Pink", "endpoint pink");
ttR.value = "50"; ttR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ttReads[0].textContent, "14.0", "excess base pH14");
ov.querySelector(".simmodal-close").click();
/* reactivity: Mg displaces Fe, Cu cannot displace Zn */
EVSIMS.open("c10_metals_3_3");
ov = document.querySelector(".simmodal");
let rrReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(rrReads[0].textContent, "Yes", "Mg + FeSO4 reacts");
assert.strictEqual(rrReads[1].textContent, "Mg > Fe", "order Mg>Fe");
ov.querySelector('[data-rm="cu"]').click();
assert.strictEqual(rrReads[0].textContent, "No", "Cu + FeSO4 no");
ov.querySelector('[data-rs="znso4"]').click();
assert.strictEqual(rrReads[1].textContent, "Cu < Zn", "Cu<Zn order");
ov.querySelector('.simmodal-close').click();
/* allotropes: diamond / graphite / fullerene */
EVSIMS.open("allotrope_one_element_three_structur");
ov = document.querySelector(".simmodal");
let alReads = ov.querySelectorAll(".sim-read b");
assert(alReads[0].textContent.includes("tetrahedral"), "diamond structure");
assert(alReads[1].textContent.includes("hardest"), "diamond property");
ov.querySelector('[data-al="graphite"]').click();
assert(alReads[0].textContent.includes("layers"), "graphite layers");
assert(alReads[1].textContent.includes("conducts"), "graphite conducts");
ov.querySelector('[data-al="fullerene"]').click();
assert(alReads[0].textContent.includes("C60"), "fullerene C60");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch14 labs close cleanly");

/* ------------- batch15: homologous, micelle, photosynthesis, transpiration ------------ */
const B15 = ["homologous_the_ch_ladder", "micelle_how_soap_lifts_oily_dirt",
             "c10_life_5_2", "c10_life_5_7"];
B15.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "batch15 lab missing: " + id));
/* homologous: C2H630u → C8H18114u */
EVSIMS.open("homologous_the_ch_ladder");
ov = document.querySelector(".simmodal");
let hoReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(hoReads[0].textContent, "C₂H₆", "ethane formula");
assert.strictEqual(hoReads[1].textContent, "30 u", "ethane mass");
let hoR = ov.querySelector('input[type="range"]');
hoR.value = "8"; hoR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(hoReads[0].textContent, "C₈H₁₈", "octane formula");
assert.strictEqual(hoReads[1].textContent, "114 u", "octane mass");
ov.querySelector(".simmodal-close").click();
/* micelle:0 soap → no; high → yes + lifted */
EVSIMS.open("micelle_how_soap_lifts_oily_dirt");
ov = document.querySelector(".simmodal");
let miReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(miReads[0].textContent, "No", "no micelle at0");
let miR = ov.querySelector('input[type="range"]');
miR.value = "100"; miR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(miReads[0].textContent, "Yes", "micelle at100");
assert.strictEqual(miReads[1].textContent, "Lifted away", "oil lifted");
ov.querySelector(".simmodal-close").click();
/* photosynthesis: dark →0; bright+high CO2 →10.0; low CO2 →4.0 */
EVSIMS.open("c10_life_5_2");
ov = document.querySelector(".simmodal");
let foReads = ov.querySelectorAll(".sim-read b");
let foR = ov.querySelector('input[type="range"]');
foR.value = "0"; foR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(foReads[0].textContent, "0.0", "dark rate0");
foR.value = "100"; foR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(foReads[0].textContent, "10.0", "full light high CO2");
ov.querySelector('[data-co2="low"]').click();
assert.strictEqual(foReads[0].textContent, "4.0", "low CO2 limits");
ov.querySelector(".simmodal-close").click();
/* transpiration: dry fast100%, humid slow30%, windy140% */
EVSIMS.open("c10_life_5_7");
ov = document.querySelector(".simmodal");
let trReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(trReads[0].textContent, "100%", "dry rate");
assert.strictEqual(trReads[1].textContent, "Fast", "dry fast");
ov.querySelector('[data-wc="humid"]').click();
assert.strictEqual(trReads[0].textContent, "30%", "humid rate");
ov.querySelector('[data-wc="windy"]').click();
assert.strictEqual(trReads[0].textContent, "140%", "windy rate");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch15 labs close cleanly");

/* ------------- batch16: reflex, neuron, fission, pollination-copy ------------ */
const B16 = ["c10_control_6_4", "c10_control_6_3",
             "c10_repro_7_2", "c10_repro_7_4"];
B16.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "batch16 lab missing: " + id));
/* reflex: pinch receptor; heat receptor */
EVSIMS.open("c10_control_6_4");
ov = document.querySelector(".simmodal");
let nrxReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(nrxReads[0].textContent, "Pain receptor", "pinch receptor");
ov.querySelector('[data-nx="heat"]').click();
assert.strictEqual(nrxReads[0].textContent, "Heat receptor", "heat receptor");
assert.strictEqual(nrxReads[1].textContent, "Withdraw — no brain wait", "reflex response");
ov.querySelector(".simmodal-close").click();
/* neuron: dendrite receives; axon carries */
EVSIMS.open("c10_control_6_3");
ov = document.querySelector(".simmodal");
let nrReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(nrReads[0].textContent, "Dendrite", "default dendrite");
assert.strictEqual(nrReads[1].textContent, "Receives signals", "dendrite function");
ov.querySelector('[data-np="axon"]').click();
assert.strictEqual(nrReads[0].textContent, "Axon", "axon part");
assert(nrReads[1].textContent.includes("away"), "axon carries away");
ov.querySelector(".simmodal-close").click();
/* fission: binary vs budding */
EVSIMS.open("c10_repro_7_2");
ov = document.querySelector(".simmodal");
let fiReads = ov.querySelectorAll(".sim-read b");
assert(fiReads[0].textContent.includes("Binary fission"), "default binary");
assert(fiReads[1].textContent.includes("identical"), "1→2 identical");
ov.querySelector('[data-fi="budding"]').click();
assert(fiReads[0].textContent.includes("Budding"), "budding process");
assert(fiReads[1].textContent.includes("Bud detaches"), "bud detaches");
ov.querySelector(".simmodal-close").click();
/* pollination copy: self/cross (reused bioLab mode) */
EVSIMS.open("c10_repro_7_4");
ov = document.querySelector(".simmodal");
let po2Reads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(po2Reads[0].textContent, "Same flower", "self default");
ov.querySelector('[data-po="cross"]').click();
assert.strictEqual(po2Reads[0].textContent, "Another plant", "cross pollen");
assert.strictEqual(po2Reads[1].textContent, "High", "cross variation high");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch16 labs close cleanly");

/* ------------- batch17: Punnett mono/di + sex determination ------------ */
const B17 = ["c10_heredity_8_3", "c10_heredity_8_4", "c10_heredity_8_6"];
B17.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "batch17 lab missing: " + id));
/* monohybrid: Tt×Tt →3:1; TT×tt →4:0 */
EVSIMS.open("c10_heredity_8_3");
ov = document.querySelector(".simmodal");
let mo2Reads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(mo2Reads[0].textContent, "3 : 1", "Tt×Tt ratio");
assert.strictEqual(mo2Reads[1].textContent, "75% tall", "75% dominant");
ov.querySelector('[data-gp="test"]').click();
assert.strictEqual(mo2Reads[0].textContent, "4 : 0", "TT×tt all dominant");
ov.querySelector(".simmodal-close").click();
/* dihybrid: RrYy →9:3:3:1; test cross →1:1:1:1 */
EVSIMS.open("c10_heredity_8_4");
ov = document.querySelector(".simmodal");
let diReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(diReads[0].textContent, "9 : 3 : 3 : 1", "dihybrid ratio");
ov.querySelector('[data-gd="test"]').click();
assert.strictEqual(diReads[0].textContent, "1 : 1 : 1 : 1", "test cross ratio");
ov.querySelector(".simmodal-close").click();
/* sex determination: human50/50; bird ZZ/ZW */
EVSIMS.open("c10_heredity_8_6");
ov = document.querySelector(".simmodal");
let sxReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(sxReads[0].textContent, "50% XX", "human girls");
assert.strictEqual(sxReads[1].textContent, "50% XY", "human boys");
ov.querySelector('[data-gs="bird"]').click();
assert.strictEqual(sxReads[0].textContent, "50% ZZ", "bird males");
assert.strictEqual(sxReads[1].textContent, "50% ZW", "bird females");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch17 labs close cleanly");

/* ------------- batch18: digestion, respiration, tropic, auxin ------------ */
const B18 = ["c10_life_5_4", "c10_life_5_5", "c10_control_6_1", "c10_control_6_2"];
B18.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "batch18 lab missing: " + id));
/* digestion: mouth → small intestine actions */
EVSIMS.open("c10_life_5_4");
ov = document.querySelector(".simmodal");
let dgReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(dgReads[0].textContent, "Mouth", "stage mouth");
assert(dgReads[1].textContent.includes("amylase"), "mouth amylase");
let dgR = ov.querySelector('input[type="range"]');
dgR.value = "2"; dgR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(dgReads[0].textContent, "Small intestine", "stage small intestine");
assert(dgReads[1].textContent.includes("Bile"), "bile action");
ov.querySelector(".simmodal-close").click();
/* respiration:12 →6.0 L/min;30 →15.0 L/min */
EVSIMS.open("c10_life_5_5");
ov = document.querySelector(".simmodal");
let rsReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(rsReads[0].textContent, "12 /min", "resting rate");
assert.strictEqual(rsReads[1].textContent, "6.0 L/min", "resting ventilation");
let rsR = ov.querySelector('input[type="range"]');
rsR.value = "30"; rsR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(rsReads[0].textContent, "30 /min", "exercise rate");
assert.strictEqual(rsReads[1].textContent, "15.0 L/min", "exercise ventilation");
ov.querySelector(".simmodal-close").click();
/* tropic: light → phototropism; gravity → roots down */
EVSIMS.open("c10_control_6_1");
ov = document.querySelector(".simmodal");
let tpReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(tpReads[0].textContent, "Phototropism", "light response");
ov.querySelector('[data-tr="gravity"]').click();
assert.strictEqual(tpReads[0].textContent, "Gravitropism", "gravity response");
assert(tpReads[1].textContent.includes("Roots down"), "roots down");
ov.querySelector(".simmodal-close").click();
/* auxin: light left → auxin right, bends left */
EVSIMS.open("c10_control_6_2");
ov = document.querySelector(".simmodal");
let axReads = ov.querySelectorAll(".sim-read b");
assert(axReads[0].textContent.includes("Right"), "auxin shaded right");
assert(axReads[1].textContent.includes("Bends left"), "bends toward light");
ov.querySelector('[data-hl="right"]').click();
assert(axReads[0].textContent.includes("Left"), "auxin shaded left");
assert(axReads[1].textContent.includes("Bends right"), "bends right");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch18 labs close cleanly");

/* ------------- batch19: resistivity, series, parallel, Joule ------------ */
const B19 = ["c10_electricity_11_4", "c10_electricity_11_5",
             "c10_electricity_11_6", "c10_electricity_11_7"];
B19.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "batch19 lab missing: " + id));
/* resistivity: nichrome L=5 →5.00 Ω; copperρ1.7 */
EVSIMS.open("c10_electricity_11_4");
ov = document.querySelector(".simmodal");
let reReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(reReads[0].textContent, "5.00 Ω", "nichrome R at L=5");
assert(reReads[1].textContent.startsWith("100"), "nichrome rho");
ov.querySelector('[data-rc="copper"]').click();
assert(reReads[1].textContent.startsWith("1.7"), "copper rho");
ov.querySelector(".simmodal-close").click();
/* series:2+3 →5 Ω,1.20 A */
EVSIMS.open("c10_electricity_11_5");
ov = document.querySelector(".simmodal");
let seReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(seReads[0].textContent, "5 Ω", "series sum");
assert.strictEqual(seReads[1].textContent, "1.20 A", "series current");
ov.querySelector(".simmodal-close").click();
/* parallel:2||3 →1.20 Ω,5.00 A */
EVSIMS.open("c10_electricity_11_6");
ov = document.querySelector(".simmodal");
let paReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(paReads[0].textContent, "1.20 Ω", "parallel equivalent");
assert.strictEqual(paReads[1].textContent, "5.00 A", "parallel current");
ov.querySelector(".simmodal-close").click();
/* Joule: I=2 →200 J */
EVSIMS.open("c10_electricity_11_7");
ov = document.querySelector(".simmodal");
let joReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(joReads[0].textContent, "200 J", "Joule heat I=2");
let joR = ov.querySelector('input[type="range"]');
joR.value = "4"; joR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(joReads[0].textContent, "800 J", "Joule heat I=4");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch19 labs close cleanly");

/* ------------- batch20: reflection laws, Snell, lens f, lens P ------------ */
const B20 = ["reflection_light_travels_in_rays_laws", "slab_refraction_refractive_inde",
             "lensformula_lens_formula_magnification", "lenspower_power_of_a_lens_dioptre_co"];
B20.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "batch20 lab missing: " + id));
/* reflection: i=r always */
EVSIMS.open("reflection_light_travels_in_rays_laws");
ov = document.querySelector(".simmodal");
let rfReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(rfReads[0].textContent, "θi = 30°", "default incidence");
assert.strictEqual(rfReads[1].textContent, "θr = 30°", "reflection equals");
let rfR = ov.querySelector('input[type="range"]');
rfR.value = "45"; rfR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(rfReads[0].textContent, "θi = 45°", "incidence45");
assert.strictEqual(rfReads[1].textContent, "θr = 45°", "reflection45");
ov.querySelector(".simmodal-close").click();
/* Snell: i=30 glass → r=19.5°, n=1.50 */
EVSIMS.open("slab_refraction_refractive_inde");
ov = document.querySelector(".simmodal");
let snReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(snReads[0].textContent, "r = 19.5°", "glass r at30");
assert.strictEqual(snReads[1].textContent, "n = 1.50", "glass n");
ov.querySelector('[data-om="water"]').click();
assert.strictEqual(snReads[1].textContent, "n = 1.33", "water n");
ov.querySelector(".simmodal-close").click();
/* lens formula: u=30 f=10 → v=15.0, m=0.50 */
EVSIMS.open("lensformula_lens_formula_magnification");
ov = document.querySelector(".simmodal");
let lfReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(lfReads[0].textContent, "v = 15.0 cm", "image distance");
assert.strictEqual(lfReads[1].textContent, "m = 0.50", "magnification");
ov.querySelector(".simmodal-close").click();
/* lens power: f=20 →5.00 D; contact →10.00 D */
EVSIMS.open("lenspower_power_of_a_lens_dioptre_co");
ov = document.querySelector(".simmodal");
let lpReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(lpReads[0].textContent, "5.00 D", "single power");
ov.querySelector('[data-op="contact"]').click();
assert.strictEqual(lpReads[0].textContent, "10.00 D", "contact power");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch20 labs close cleanly");

/* ------------- batch21: myopia, prism, wire field, loop/solenoid ------------ */
const B21 = ["c10_eye_10_3", "c10_eye_10_5", "c10_magnetism_12_2", "c10_magnetism_12_4"];
B21.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "batch21 lab missing: " + id));
/* myopia: far point2 → −0.50 D concave */
EVSIMS.open("c10_eye_10_3");
ov = document.querySelector(".simmodal");
let myReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(myReads[0].textContent, "-0.50 D", "far point2 power");
assert.strictEqual(myReads[1].textContent, "Concave lens", "concave type");
let myR = ov.querySelector('input[type="range"]');
myR.value = "5"; myR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(myReads[0].textContent, "-0.20 D", "far point5 power");
ov.querySelector(".simmodal-close").click();
/* prism: A=30 → δ15.0°; A=60 →30.0° */
EVSIMS.open("c10_eye_10_5");
ov = document.querySelector(".simmodal");
let prReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(prReads[0].textContent, "δ = 15.0°", "deviation at30");
let prR = ov.querySelector('input[type="range"]');
prR.value = "60"; prR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(prReads[0].textContent, "δ = 30.0°", "deviation at60");
ov.querySelector(".simmodal-close").click();
/* straight wire: I=5 →20 µT; I=10 →40 µT */
EVSIMS.open("c10_magnetism_12_2");
ov = document.querySelector(".simmodal");
let stReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(stReads[0].textContent, "20 µT", "B at I=5");
let stR = ov.querySelector('input[type="range"]');
stR.value = "10"; stR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(stReads[0].textContent, "40 µT", "B at I=10");
ov.querySelector(".simmodal-close").click();
/* loop/solenoid: loop I=5 →62.8 µT; solenoid →6.28 mT */
EVSIMS.open("c10_magnetism_12_4");
ov = document.querySelector(".simmodal");
let soReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(soReads[0].textContent, "62.8 µT", "loop centre B");
ov.querySelector('[data-mk="solenoid"]').click();
assert.strictEqual(soReads[0].textContent, "6.28 mT", "solenoid B");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch21 labs close cleanly");

/* ------------- batch22: ten percent law, extraction, vegetative ------------ */
const B22 = ["c10_env_13_3", "c10_metals_3_5", "c10_repro_7_3"];
B22.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "batch22 lab missing: " + id));
/* ten percent law: level0 →1000 J; level2 →10 J; level4 →0.01 J */
EVSIMS.open("c10_env_13_3");
ov = document.querySelector(".simmodal");
let evReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(evReads[0].textContent, "1000 J", "producer energy");
let evR = ov.querySelector('input[type="range"]');
evR.value = "2"; evR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(evReads[0].textContent, "10 J", "secondary consumer energy");
evR.value = "4"; evR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(evReads[0].textContent, "0.10 J", "top predator energy");
ov.querySelector(".simmodal-close").click();
/* extraction: concentration → refining stages */
EVSIMS.open("c10_metals_3_5");
ov = document.querySelector(".simmodal");
let exReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(exReads[0].textContent, "Concentration", "stage1");
let exR = ov.querySelector('input[type="range"]');
exR.value = "1"; exR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(exReads[0].textContent, "Roasting", "stage2 roasting");
exR.value = "3"; exR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(exReads[0].textContent, "Refining", "stage4 refining");
ov.querySelector(".simmodal-close").click();
/* vegetative: cutting Rose; grafting Mango */
EVSIMS.open("c10_repro_7_3");
ov = document.querySelector(".simmodal");
let vgReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(vgReads[0].textContent, "Cutting", "cutting method");
assert(vgReads[1].textContent.includes("Rose"), "cutting example");
ov.querySelector('[data-vg="grafting"]').click();
assert.strictEqual(vgReads[0].textContent, "Grafting", "grafting method");
assert(vgReads[1].textContent.includes("Mango"), "grafting example");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch22 labs close cleanly");

/* ------------- batch23: periodic trends (final plan row) ------------ */
assert.strictEqual(EVSIMS.has("c10_periodic_P_5"), true, "batch23 lab missing");
EVSIMS.open("c10_periodic_P_5");
ov = document.querySelector(".simmodal");
let ptReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ptReads[0].textContent, "Na · 186 pm", "Na radius");
ov.querySelector('[data-pt="en"]').click();
assert.strictEqual(ptReads[0].textContent, "Na · 0.9", "Na electronegativity");
let ptR = ov.querySelector('input[type="range"]');
ptR.value = "6"; ptR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ptReads[0].textContent, "Cl · 3.0", "Cl electronegativity");
ov.querySelector('[data-pt="metal"]').click();
assert.strictEqual(ptReads[0].textContent, "Cl · 5%", "Cl metallic char");
assert.strictEqual(ptReads[1].textContent, "Non-metal", "Cl non-metal");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch23 lab closes cleanly");

/* ------------- batch24: zero-lab chapters + showcase reuses ------------ */
const B24 = ["cell_health_disease_infectious_", "c10_sources_S_1", "c10_sustainable_M_4",
             "showcase_colloids_and_the_tyndall_e", "showcase_mixtures_and_solutions",
             "molecule_atoms_molecules_and_formul", "showcase_ionic_compounds_and_bondin"];
B24.forEach(id => assert.strictEqual(EVSIMS.has(id), true, "batch24 lab missing: " + id));
/* disease: virus → COVID; bacteria → typhoid; fungus → athletes foot */
EVSIMS.open("cell_health_disease_infectious_");
ov = document.querySelector(".simmodal");
let hpReads = ov.querySelectorAll(".sim-read b");
assert(hpReads[0].textContent.includes("COVID"), "virus example");
ov.querySelector('[data-pa="bacteria"]').click();
assert(hpReads[0].textContent.includes("Typhoid"), "bacteria example");
assert(hpReads[1].textContent.includes("Antibiotics"), "bacteria treatment");
ov.querySelector('[data-pa="fungus"]').click();
assert(hpReads[0].textContent.includes("Athlete"), "fungus example");
ov.querySelector(".simmodal-close").click();
/* sources: Coal conventional/non-renewable; Solar non-conventional/renewable */
EVSIMS.open("c10_sources_S_1");
ov = document.querySelector(".simmodal");
let scReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(scReads[0].textContent, "Conventional", "coal conventional");
assert.strictEqual(scReads[1].textContent, "Non-renewable", "coal finite");
let scR = ov.querySelector('input[type="range"]');
scR.value = "3"; scR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(scReads[0].textContent, "Non-conventional", "solar non-conventional");
assert.strictEqual(scReads[1].textContent, "Renewable", "solar renewable");
ov.querySelector(".simmodal-close").click();
/*3Rs: reduce → recycle */
EVSIMS.open("c10_sustainable_M_4");
ov = document.querySelector(".simmodal");
let rs3Reads = ov.querySelectorAll(".sim-read b");
assert(rs3Reads[0].textContent.includes("Use less"), "reduce meaning");
ov.querySelector('[data-rr="recycle"]').click();
assert(rs3Reads[0].textContent.includes("Process waste"), "recycle meaning");
ov.querySelector(".simmodal-close").click();
/* showcase reuses: open + readouts populated + close */
for (const rid of ["showcase_colloids_and_the_tyndall_e", "showcase_mixtures_and_solutions",
                   "molecule_atoms_molecules_and_formul", "showcase_ionic_compounds_and_bondin"]) {
  EVSIMS.open(rid);
  ov = document.querySelector(".simmodal");
  const rr = ov.querySelectorAll(".sim-read b");
  assert(rr.length === 2 && rr[0].textContent.length > 0, "reuse lab reads: " + rid);
  ov.querySelector(".simmodal-close").click();
}
assert(!document.querySelector(".simmodal"), "batch24 labs close cleanly");

/* ------------- batch25: exploration variables (last zero-lab chapter) ------------ */
assert.strictEqual(EVSIMS.has("c9_exploration_1_4"), true, "batch25 lab missing");
EVSIMS.open("c9_exploration_1_4");
ov = document.querySelector(".simmodal");
let ex2Reads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(ex2Reads[0].textContent, "Light: 4 h", "IV at default");
assert.strictEqual(ex2Reads[1].textContent, "Height: 20 cm", "DV at default");
let ex2R = ov.querySelector('input[type="range"]');
ex2R.value = "6"; ex2R.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ex2Reads[1].textContent, "Height: 30 cm", "DV plateaus at30");
ex2R.value = "0"; ex2R.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(ex2Reads[1].textContent, "Height: 0 cm", "DV zero without light");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch25 lab closes cleanly");

/* ------------- batch26: tissue explorer, five kingdoms + repro reuses ------------ */
assert.strictEqual(EVSIMS.has("c9_tissues_3_1"), true, "batch26 tissue lab missing");
assert.strictEqual(EVSIMS.has("c9_diversity_12_2"), true, "batch26 kingdom lab missing");
EVSIMS.open("c9_tissues_3_1");
ov = document.querySelector(".simmodal");
let tkReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(tkReads[0].textContent, "Cell", "cell-to-tissue opens at cell level");
const tkRange = ov.querySelector('.sim-controls input[type="range"]');
tkRange.value = "1"; tkRange.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(tkReads[0].textContent, "Tissue", "cell-to-tissue advances to tissue");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "tissue lab closes cleanly");
EVSIMS.open("c9_diversity_12_2");
ov = document.querySelector(".simmodal");
let kgdReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(kgdReads[0].textContent, "Prokaryotic · no nucleus", "monera default");
ov.querySelector('[data-kg="animalia"]').click();
assert.strictEqual(kgdReads[0].textContent, "Eukaryotic · no wall", "animalia cell");
assert.strictEqual(kgdReads[1].textContent, "Multicellular heterotrophs", "animalia members");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "kingdom lab closes cleanly");
EVSIMS.open("c9_reproduction9_11_1");
ov = document.querySelector(".simmodal");
assert(ov.querySelector(".sim-read b").textContent.length > 10, "repro reuse lab renders");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch26 reuse closes cleanly");

/* ------------- batch27: env magnification + sound/atomic reuses ------------ */
assert.strictEqual(EVSIMS.has("c10_env_13_4"), true, "batch27 magnify lab missing");
EVSIMS.open("c10_env_13_4");
ov = document.querySelector(".simmodal");
let mgReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(mgReads[0].textContent, "1 ppm", "crops default1 ppm");
let mgR = ov.querySelector('input[type="range"]');
mgR.value = "3"; mgR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(mgReads[0].textContent, "1,000 ppm", "top predator1000 ppm");
mgR.value = "4"; mgR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(mgReads[0].textContent, "10,000 ppm", "apex10000 ppm");
assert(ov.querySelector(".sim-nature").textContent.includes("accumulates"), "magnify chip");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "magnify lab closes cleanly");
EVSIMS.open("c9_sound_10_2_1");
ov = document.querySelector(".simmodal");
assert(ov.querySelector(".sim-read b").textContent.includes("m/s"), "medium reuse reads m/s: " + ov.querySelector(".sim-read b").textContent);
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_sound_10_8_1");
ov = document.querySelector(".simmodal");
assert(ov.querySelector(".sim-read b").textContent.length > 2, "echolocation reuse reads: " + ov.querySelector(".sim-read b").textContent);
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_atomic_foundations_9_5_1");
ov = document.querySelector(".simmodal");
assert(ov.querySelector(".sim-read b").textContent.length > 2, "formula reuse renders");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch27 reuses close cleanly");

/* ------------- batch28: bond order, hypermetropia + thin-chapter reuses ------------ */
assert.strictEqual(EVSIMS.has("bondorder_single_double_and_triple_b"), true, "batch28 bondorder missing");
EVSIMS.open("bondorder_single_double_and_triple_b");
ov = document.querySelector(".simmodal");
let boReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(boReads[0].textContent, "154 pm", "single bond length");
assert.strictEqual(boReads[1].textContent, "347 kJ/mol", "single bond energy");
let boR = ov.querySelector('input[type="range"]');
boR.value = "3"; boR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(boReads[0].textContent, "120 pm", "triple bond length");
assert.strictEqual(boReads[1].textContent, "839 kJ/mol", "triple bond energy");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "bondorder closes cleanly");
EVSIMS.open("c10_eye_10_4");
ov = document.querySelector(".simmodal");
let hyReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(hyReads[0].textContent, "+2.00 D", "hyper default NP50 → +2.00 D");
assert.strictEqual(hyReads[1].textContent, "Convex lens", "hyper convex lens");
let hyR = ov.querySelector('input[type="range"]');
hyR.value = "40"; hyR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(hyReads[0].textContent, "+1.50 D", "NP40 → +1.50 D");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "hyper closes cleanly");
EVSIMS.open("c9_tissues_3_15");
ov = document.querySelector(".simmodal");
assert(ov.querySelectorAll(".sim-read b")[0].textContent.includes("Skin"), "epi init selected on §3.15");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_tissues_3_16_blood");
ov = document.querySelector(".simmodal");
assert(ov.querySelectorAll(".sim-read b")[0].textContent.includes("Blood"), "con init selected on blood spread");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_tissues_3_19_skeletal_muscle");
ov = document.querySelector(".simmodal");
assert(ov.querySelectorAll(".sim-read b")[0].textContent.includes("Skeletal"), "mus init selected on skeletal-muscle spread");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_tissues_3_22");
ov = document.querySelector(".simmodal");
assert(ov.querySelectorAll(".sim-read b")[0].textContent.includes("Brain"), "nervous init selected on §3.22");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_diversity_12_6");
ov = document.querySelector(".simmodal");
assert(ov.querySelector(".sim-read b").textContent.includes("Kingdom"), "binomial taxonomy reuse");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_diversity_12_8");
ov = document.querySelector(".simmodal");
assert(ov.querySelector(".sim-read b").textContent.length > 5, "virus pathogen reuse");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c10_eye_10_6");
ov = document.querySelector(".simmodal");
assert(ov.querySelector(".sim-read b").textContent.includes("°"), "prism dispersion reuse");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c10_eye_10_7");
ov = document.querySelector(".simmodal");
assert([...ov.querySelectorAll(".sim-read b")].some(x => x.textContent.length > 2), "tyndall reuse renders: " + [...ov.querySelectorAll(".sim-read b")].map(x => x.textContent).join("|"));
ov.querySelector(".simmodal-close").click();
EVSIMS.open("covalent_carbon_shares_it_does_not_");
ov = document.querySelector(".simmodal");
assert(ov.querySelector(".sim-read b").textContent.length > 2, "carbon covalent reuse renders");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "batch28 reuses close cleanly");

/* ------------- batch29: hearing + combustion + sound/metals/repro reuses ------------ */
assert.strictEqual(EVSIMS.has("c9_sound_10_6_4"), true, "batch29 hearing missing");
EVSIMS.open("c9_sound_10_6_4");
ov = document.querySelector(".simmodal");
let hrReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(hrReads[0].textContent, "Audible", "10^3 audible default");
assert.strictEqual(hrReads[1].textContent, "Humans, birds", "audible heard by");
let hrR = ov.querySelector('input[type="range"]');
hrR.value = "5"; hrR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(hrReads[0].textContent, "Ultrasonic", "10^5 ultrasonic");
hrR.value = "0"; hrR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(hrReads[0].textContent, "Infrasonic", "10^0 infrasonic");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "hearing closes cleanly");
EVSIMS.open("combustion_clean_blue_flame_or_sooty_");
ov = document.querySelector(".simmodal");
let cbReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(cbReads[0].textContent, "Clean blue", "methane clean blue");
let cbR = ov.querySelector('input[type="range"]');
cbR.value = "1"; cbR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(cbReads[0].textContent, "Sooty yellow", "ethyne sooty yellow");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "combustion closes cleanly");
const b29Reuse = ["c9_sound_10_1", "c9_sound_10_8", "catenation_why_carbon_makes_millions_",
  "c10_metals_3_4", "c10_metals_3_6", "c9_reproduction9_11_4", "c9_reproduction9_11_2_2"];
for (const rid of b29Reuse) {
  assert.strictEqual(EVSIMS.has(rid), true, "b29 reuse missing " + rid);
  EVSIMS.open(rid);
  ov = document.querySelector(".simmodal");
  assert(ov.querySelectorAll(".sim-read b").length === 2, rid + " reads present");
  assert([...ov.querySelectorAll(".sim-read b")].some(x => x.textContent.length > 1), rid + " reads populated");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), rid + " closes cleanly");
}

/* ------------- batch30: functional groups + kingdom/tissue inits + carbon reuses ------------ */
assert.strictEqual(EVSIMS.has("functional_a_functional_group_changes"), true, "batch30 functional missing");
EVSIMS.open("functional_a_functional_group_changes");
ov = document.querySelector(".simmodal");
let fgReads = ov.querySelectorAll(".sim-read b");
assert(fgReads[0].textContent.includes("\u2013OH"), "alcohol default: " + fgReads[0].textContent);
let fgR = ov.querySelector('input[type="range"]');
fgR.value = "1"; fgR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert(fgReads[0].textContent.includes("COOH"), "acid group");
fgR.value = "2"; fgR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert(fgReads[0].textContent.includes("COO"), "ester group");
assert(fgReads[1].textContent.includes("sweet"), "ester sweet smell");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "functional closes cleanly");
EVSIMS.open("ethanol_ethanol_two_reactions_to_k");
ov = document.querySelector(".simmodal");
assert(ov.querySelectorAll(".sim-read b")[0].textContent.includes("OH"), "ethanol opens alcohol");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("ester_sweet_smelling_esters_and_");
ov = document.querySelector(".simmodal");
assert(ov.querySelectorAll(".sim-read b")[1].textContent.includes("sweet"), "ester opens ester");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_diversity_12_4");
ov = document.querySelector(".simmodal");
assert(ov.querySelectorAll(".sim-read b")[0].textContent.includes("cellulose"), "plantae init");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_diversity_12_3");
ov = document.querySelector(".simmodal");
assert(ov.querySelectorAll(".sim-read b")[0].textContent.includes("Prokaryotic"), "monera init");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_tissues_3_4");
ov = document.querySelector(".simmodal");
assert(ov.querySelectorAll(".sim-read b")[0].textContent.includes("Growing tips"), "meri init on §3.4");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_tissues_3_10_collenchyma");
ov = document.querySelector(".simmodal");
assert(ov.querySelectorAll(".sim-read b")[0].textContent.includes("Stem cortex"), "collenchyma location and mode");
assert(ov.querySelector(".sim-eq").textContent.includes("pectin"), "collenchyma pectin model");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_tissues_3_11_sclerenchyma");
ov = document.querySelector(".simmodal");
assert(ov.querySelectorAll(".sim-read b")[1].textContent.includes("mechanical strength"), "sclerenchyma strength mode");
assert(ov.querySelector(".sim-eq").textContent.includes("lignified"), "sclerenchyma lignin model");
ov.querySelector(".simmodal-close").click();
const b30Reuse = ["c9_diversity_12_1", "c9_diversity_12_5", "c9_tissues_3_14",
  "ethanoic_weak_acid_four_tests", "oxidation_ethanol_becomes_ethanoic_a",
  "hydrogenation_addition_across_the_double", "substitution_chlorine_replaces_hydrogen",
  "isomer_chains_branches_and_rings"];
for (const rid of b30Reuse) {
  assert.strictEqual(EVSIMS.has(rid), true, "b30 reuse missing " + rid);
  EVSIMS.open(rid);
  ov = document.querySelector(".simmodal");
  assert([...ov.querySelectorAll(".sim-read b")].some(x => x.textContent.length > 1), rid + " populated");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), rid + " closes cleanly");
}

/* ------------- batch31: formula, corrosion, eye structure, plant tissue + fills ------------ */
assert.strictEqual(EVSIMS.has("c9_atomic_foundations_9_7"), true, "batch31 formula key missing");
EVSIMS.open("c9_atomic_foundations_9_7");
ov = document.querySelector(".simmodal");
let f31Reads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(f31Reads[0].textContent, "18 u", "H2O molecular mass18");
assert.strictEqual(f31Reads[1].textContent, "Molecular mass", "covalent kind");
let f31R = ov.querySelector('input[type="range"]');
f31R.value = "3"; f31R.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(f31Reads[0].textContent, "58.5 u", "NaCl formula unit58.5");
assert.strictEqual(f31Reads[1].textContent, "Formula unit mass", "ionic kind");
f31R.value = "4"; f31R.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(f31Reads[0].textContent, "100 u", "CaCO3 =100 u");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "formula closes cleanly");
EVSIMS.open("c10_metals_3_7");
ov = document.querySelector(".simmodal");
let c31Reads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(c31Reads[0].textContent, "0%", "no rust at day0");
assert.strictEqual(c31Reads[1].textContent, "Shiny iron", "shiny at day0");
let c31R = ov.querySelector('input[type="range"]');
c31R.value = "60"; c31R.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(c31Reads[0].textContent, "100%", "full rust at day60");
assert.strictEqual(c31Reads[1].textContent, "Heavily corroded", "heavily corroded");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "corrosion closes cleanly");
EVSIMS.open("c10_eye_10_1");
ov = document.querySelector(".simmodal");
let s31Reads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(s31Reads[0].textContent, "Cornea", "cornea default");
let s31R = ov.querySelector('input[type="range"]');
s31R.value = "3"; s31R.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(s31Reads[0].textContent, "Retina", "retina part3");
assert(s31Reads[1].textContent.includes("rods"), "retina job");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "structure closes cleanly");
EVSIMS.open("c9_tissues_3_9_parenchyma");
ov = document.querySelector(".simmodal");
assert(ov.querySelectorAll(".sim-read b")[0].textContent.includes("Parenchyma"), "plant tissue init on parenchyma spread");
ov.querySelector(".simmodal-close").click();
const b31Reuse = ["c9_atomic_foundations_9_1", "c9_atomic_foundations_9_2",
  "c9_atomic_foundations_9_4", "c9_atomic_foundations_9_5", "c9_atomic_foundations_9_5_2",
  "c9_atomic_foundations_9_6", "c9_atomic_foundations_9_8",
  "c10_metals_3_2", "c10_metals_3_8", "c10_eye_10_2", "c10_eye_10_8"];
for (const rid of b31Reuse) {
  assert.strictEqual(EVSIMS.has(rid), true, "b31 reuse missing " + rid);
  EVSIMS.open(rid);
  ov = document.querySelector(".simmodal");
  assert([...ov.querySelectorAll(".sim-read b")].some(x => x.textContent.length > 1), rid + " populated");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), rid + " closes cleanly");
}

/* ------------- batch32: triad, renewable, atomic numbers + fills ------------ */
assert.strictEqual(EVSIMS.has("c10_periodic_P_1"), true, "batch32 triad missing");
EVSIMS.open("c10_periodic_P_1");
ov = document.querySelector(".simmodal");
let tdReads = ov.querySelectorAll(".sim-read b");
assert(tdReads[0].textContent.includes("Na"), "LiNaK middle Na: " + tdReads[0].textContent);
assert(tdReads[1].textContent.includes("23 u"), "mean23 u: " + tdReads[1].textContent);
let tdR = ov.querySelector('input[type="range"]');
tdR.value = "1"; tdR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert(tdReads[0].textContent.includes("Br"), "ClBrI middle Br");
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "triad closes cleanly");
EVSIMS.open("c10_sources_S_2");
ov = document.querySelector(".simmodal");
let rnReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(rnReads[0].textContent, "Daylight only", "solar init");
let rnR = ov.querySelector('input[type="range"]');
rnR.value = "2"; rnR.dispatchEvent(new window.Event("input", { bubbles: true }));
assert.strictEqual(rnReads[0].textContent, "Needs flowing water", "hydro condition");
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c10_sources_S_3");
ov = document.querySelector(".simmodal");
assert(ov.querySelectorAll(".sim-read b")[0].textContent.includes("wind"), "wind init: " + ov.querySelectorAll(".sim-read b")[0].textContent);
ov.querySelector(".simmodal-close").click();
EVSIMS.open("c9_atom_8_5");
ov = document.querySelector(".simmodal");
let nuReads = ov.querySelectorAll(".sim-read b");
assert.strictEqual(nuReads[0].textContent, "C \u00b7 Z = 6", "carbon Z6: " + nuReads[0].textContent);
assert.strictEqual(nuReads[1].textContent, "A = 12 (6p + 6n)", "A12: " + nuReads[1].textContent);
let nuR = ov.querySelectorAll('input[type="range"]');
nuR[0].value = "8"; nuR[0].dispatchEvent(new window.Event("input", { bubbles: true }));
nuR[1].value = "8"; nuR[1].dispatchEvent(new window.Event("input", { bubbles: true }));
assert(nuReads[0].textContent.startsWith("O"), "oxygen Z8");
assert(nuReads[1].textContent === "A = 16 (8p + 8n)", "O16: " + nuReads[1].textContent);
ov.querySelector(".simmodal-close").click();
assert(!document.querySelector(".simmodal"), "numbers closes cleanly");
const b32Reuse = ["c10_periodic_P_3", "c10_periodic_P_4", "c10_sources_S_4",
  "c10_sustainable_M_1", "c10_sustainable_M_3", "c9_atom_8_2_3",
  "c9_atom_8_3", "c9_atom_8_4", "c9_atom_8_6", "c9_atom_8_9",
  "c10_reactions_1_7", "c10_reactions_1_9"];
for (const rid of b32Reuse) {
  assert.strictEqual(EVSIMS.has(rid), true, "b32 reuse missing " + rid);
  EVSIMS.open(rid);
  ov = document.querySelector(".simmodal");
  assert([...ov.querySelectorAll(".sim-read b")].some(x => x.textContent.length > 1), rid + " populated");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), rid + " closes cleanly");
}

/* Batch33 — typeof/power/thumb/acdc + reuse loop (mixtures, work-energy,
   magnetism, repro, heredity, control, life, earth) */
{
  const R = ov => [...ov.querySelectorAll(".sim-read b")].map(x => x.textContent);
  const OUT = ov => [...ov.querySelectorAll(".sim-ctl output")].map(x => x.textContent);

  /* mixLab typeof (c9_mixtures_5_1): solution → colloid */
  EVSIMS.open("c9_mixtures_5_1");
  let ov = document.querySelector(".simmodal");
  let typeofReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Solution", "typeof default kind");
  assert.strictEqual(typeofReads[0], "Stable — never settles", "typeof solution stability");
  assert(typeofReads[1].includes("1 nm"), "typeof solution size");
  let sld = ov.querySelector(".sim-ctl input");
  sld.value = "2"; sld.dispatchEvent(new window.Event("input", { bubbles: true }));
  typeofReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Colloid", "typeof colloid kind");
  assert(typeofReads[1].includes("1–100 nm"), "typeof colloid size");
  sld.value = "1"; sld.dispatchEvent(new window.Event("input", { bubbles: true }));
  typeofReads = R(ov);
  assert(typeofReads[0].includes("Settles"), "typeof suspension settles");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "typeof closes cleanly");
  console.log("b33 typeof: solution/suspension/colloid reads PASS");

  /* workLab power (c9_work_energy_7_8): P = W/t */
  EVSIMS.open("c9_work_energy_7_8");
  ov = document.querySelector(".simmodal");
  let pwReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "500 J", "power default W");
  assert.strictEqual(OUT(ov)[1], "10 s", "power default t");
  assert.strictEqual(pwReads[0], "50 W", "power default P");
  const pwS = ov.querySelectorAll(".sim-ctl input");
  pwS[0].value = "1000"; pwS[0].dispatchEvent(new window.Event("input", { bubbles: true }));
  pwS[1].value = "1"; pwS[1].dispatchEvent(new window.Event("input", { bubbles: true }));
  pwReads = R(ov);
  assert.strictEqual(pwReads[0], "1000 W", "power P = W/t");
  assert(ov.querySelector(".sim-eq").textContent.includes("1000 J / 1 s"), "power equation");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "power closes cleanly");
  console.log("b33 power: W/t → P PASS");

  /* magLab thumb (c10_magnetism_12_3): out-of-page → anticlockwise */
  EVSIMS.open("c10_magnetism_12_3");
  ov = document.querySelector(".simmodal");
  let thReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Out of page", "thumb default");
  assert(thReads[0].includes("Anticlockwise"), "thumb curl default");
  sld = ov.querySelector(".sim-ctl input");
  sld.value = "0"; sld.dispatchEvent(new window.Event("input", { bubbles: true }));
  thReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Into page", "thumb into page");
  assert(thReads[0].includes("Clockwise"), "thumb curl into page");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "thumb closes cleanly");
  console.log("b33 thumb: rule directions PASS");

  /* magLab acdc (c10_magnetism_12_7): DC → AC50 Hz */
  EVSIMS.open("c10_magnetism_12_7");
  ov = document.querySelector(".simmodal");
  let acReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "DC", "acdc default");
  assert(acReads[0].includes("Steady"), "acdc DC steady");
  sld = ov.querySelector(".sim-ctl input");
  sld.value = "1"; sld.dispatchEvent(new window.Event("input", { bubbles: true }));
  acReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "AC", "acdc to AC");
  assert(acReads[0].includes("50 Hz"), "acdc AC frequency");
  assert(ov.querySelector(".sim-eq").textContent.includes("sin"), "acdc AC equation");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "acdc closes cleanly");
  console.log("b33 acdc: DC/AC PASS");

  /* reuse loop — every remaining b33 registry key mounts and populates */
  const b33Reuse = ["c9_mixtures_5_2", "c9_mixtures_5_3", "c9_mixtures_5_6",
    "c9_mixtures_5_8", "c9_mixtures_5_9", "c9_mixtures_5_10",
    "c9_work_energy_7_2", "c9_work_energy_7_3", "c9_work_energy_7_4",
    "c9_work_energy_7_5", "c9_work_energy_7_6",
    "c10_magnetism_12_1", "c10_magnetism_12_5", "c10_magnetism_12_6",
    "c10_magnetism_12_8", "c10_magnetism_12_9",
    "c10_repro_7_1", "c10_heredity_8_1", "c10_heredity_8_2", "c10_heredity_8_5",
    "c10_control_6_5", "c10_control_6_7", "c10_control_6_8",
    "c10_life_5_1", "c10_life_5_3", "c10_life_5_6",
    "c9_earth_13_6", "c9_earth_13_8"];
  for (const rid of b33Reuse) {
    assert.strictEqual(EVSIMS.has(rid), true, "b33 reuse missing " + rid);
    EVSIMS.open(rid);
    ov = document.querySelector(".simmodal");
    assert([...ov.querySelectorAll(".sim-read b")].some(x => x.textContent.length > 1), rid + " populated");
    ov.querySelector(".simmodal-close").click();
    assert(!document.querySelector(".simmodal"), rid + " closes cleanly");
  }
}


/* Batch34 — inertia/n3/accel/frame + reuse loop (forces, motion, cell,
   acids, electricity, env) */
{
  const R = ov => [...ov.querySelectorAll(".sim-read b")].map(x => x.textContent);
  const OUT = ov => [...ov.querySelectorAll(".sim-ctl output")].map(x => x.textContent);

  /* forceLab inertia (c9_forces_6_1): net force → motion state */
  EVSIMS.open("c9_forces_6_1");
  let ov = document.querySelector(".simmodal");
  let inReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "0 N", "inertia default push");
  assert.strictEqual(OUT(ov)[1], "0 N", "inertia default friction");
  assert.strictEqual(inReads[0], "0.0 N", "inertia default net");
  assert(inReads[1].includes("inertia"), "inertia rest state");
  const inS = ov.querySelectorAll(".sim-ctl input");
  inS[0].value = "10"; inS[0].dispatchEvent(new window.Event("input", { bubbles: true }));
  inReads = R(ov);
  assert.strictEqual(inReads[0], "+10.0 N", "inertia net push");
  assert(inReads[1].includes("speeding up"), "inertia accelerating");
  inS[1].value = "10"; inS[1].dispatchEvent(new window.Event("input", { bubbles: true }));
  inReads = R(ov);
  assert.strictEqual(inReads[0], "0.0 N", "inertia balanced net");
  assert(inReads[1].includes("balanced"), "inertia balanced state");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "inertia closes cleanly");
  console.log("b34 inertia: net force states PASS");

  /* forceLab n3 (c9_forces_6_8): equal opposite pair */
  EVSIMS.open("c9_forces_6_8");
  ov = document.querySelector(".simmodal");
  let n3Reads = R(ov);
  assert.strictEqual(OUT(ov)[0], "20 N", "n3 default force");
  assert.strictEqual(n3Reads[0], "20 N → B", "n3 force on B");
  assert.strictEqual(n3Reads[1], "20 N ← A", "n3 force on A");
  const n3S = ov.querySelector(".sim-ctl input");
  n3S.value = "50"; n3S.dispatchEvent(new window.Event("input", { bubbles: true }));
  n3Reads = R(ov);
  assert.strictEqual(n3Reads[0], "50 N → B", "n3 force scaled");
  assert(ov.querySelector(".sim-eq").textContent.includes("F_AB"), "n3 equation");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "n3 closes cleanly");
  console.log("b34 n3: action–reaction PASS");

  /* motionLab accel (c9_motion_4_3): a = (v−u)/t, area = s */
  EVSIMS.open("c9_motion_4_3");
  ov = document.querySelector(".simmodal");
  let accReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "4 m/s", "accel default u");
  assert.strictEqual(OUT(ov)[1], "12 m/s", "accel default v");
  assert.strictEqual(OUT(ov)[2], "4 s", "accel default t");
  assert.strictEqual(accReads[0], "2 m/s²", "accel default a");
  assert.strictEqual(accReads[1], "32 m", "accel default s");
  const accS = ov.querySelectorAll(".sim-ctl input");
  accS[2].value = "10"; accS[2].dispatchEvent(new window.Event("input", { bubbles: true }));
  accReads = R(ov);
  assert.strictEqual(accReads[0], "0.8 m/s²", "accel a at t=10");
  assert.strictEqual(accReads[1], "80 m", "accel s at t=10");
  assert(ov.querySelector(".sim-eq").textContent.includes("(v − u)/t"), "accel equation");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "accel closes cleanly");
  console.log("b34 accel: slope & area PASS");

  /* motionLab frame (c9_motion_4_1): relative velocity */
  EVSIMS.open("c9_motion_4_1");
  ov = document.querySelector(".simmodal");
  let frmReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "20 m/s", "frame train default");
  assert.strictEqual(frmReads[0], "21 m/s", "frame platform sum");
  const frmS = ov.querySelectorAll(".sim-ctl input");
  frmS[1].value = "0"; frmS[1].dispatchEvent(new window.Event("input", { bubbles: true }));
  frmReads = R(ov);
  assert(frmReads[1].includes("at rest"), "frame rest vs train");
  assert.strictEqual(frmReads[0], "20 m/s", "frame platform keeps train speed");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "frame closes cleanly");
  console.log("b34 frame: relative motion PASS");

  /* reuse loop — remaining b34 registry keys */
  const b34Reuse = ["c9_forces_6_2", "c9_forces_6_3", "c9_forces_6_6",
    "c9_motion_4_4", "c9_motion_4_5", "c9_motion_4_8",
    "c9_cell_2_11", "c10_acids_2_6", "c10_electricity_11_1", "c10_env_13_7"];
  for (const rid of b34Reuse) {
    assert.strictEqual(EVSIMS.has(rid), true, "b34 reuse missing " + rid);
    EVSIMS.open(rid);
    ov = document.querySelector(".simmodal");
    assert([...ov.querySelectorAll(".sim-read b")].some(x => x.textContent.length > 1), rid + " populated");
    ov.querySelector(".simmodal-close").click();
    assert(!document.querySelector(".simmodal"), rid + " closes cleanly");
  }
}


/* Batch35 — ecosystem/ozone/waste/rxntype + reuse loop (env, reactions,
   reproduction) */
{
  const R = ov => [...ov.querySelectorAll(".sim-read b")].map(x => x.textContent);
  const OUT = ov => [...ov.querySelectorAll(".sim-ctl output")].map(x => x.textContent);

  /* envLab ecosystem (c10_env_13_1): chain step → energy & role */
  EVSIMS.open("c10_env_13_1");
  let ov = document.querySelector(".simmodal");
  let ecoReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Grass", "ecosystem default step");
  assert.strictEqual(ecoReads[0], "100 J", "ecosystem producer energy");
  assert.strictEqual(ecoReads[1], "producer", "ecosystem producer role");
  assert(ov.querySelector(".sim-eq").textContent.includes("Sun → Grass"), "ecosystem chain eq");
  const ecoS = ov.querySelector(".sim-ctl input");
  ecoS.value = "5"; ecoS.dispatchEvent(new window.Event("input", { bubbles: true }));
  ecoReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Hawk", "ecosystem top step");
  assert.strictEqual(ecoReads[0], "0.01 J", "ecosystem top energy");
  assert.strictEqual(ecoReads[1], "top predator", "ecosystem top role");
  assert(ov.querySelector(".sim-eq").textContent.includes("Snake → Hawk"), "ecosystem full chain");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "ecosystem closes cleanly");
  console.log("b35 ecosystem: chain energy & roles PASS");

  /* envLab ozone (c10_env_13_5): CFC → shield % */
  EVSIMS.open("c10_env_13_5");
  ov = document.querySelector(".simmodal");
  let ozReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "20", "ozone default CFC");
  assert.strictEqual(ozReads[0], "80%", "ozone default shield");
  assert(ozReads[1].includes("healthy"), "ozone default state");
  const ozS = ov.querySelector(".sim-ctl input");
  ozS.value = "100"; ozS.dispatchEvent(new window.Event("input", { bubbles: true }));
  ozReads = R(ov);
  assert.strictEqual(ozReads[0], "5%", "ozone min shield");
  assert(ozReads[1].includes("hole"), "ozone hole state");
  assert(ov.querySelector(".sim-eq").textContent.includes("Cl"), "ozone CFC equation");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "ozone closes cleanly");
  console.log("b35 ozone: shield & CFC PASS");

  /* envLab waste (c10_env_13_6): item → kind & route */
  EVSIMS.open("c10_env_13_6");
  ov = document.querySelector(".simmodal");
  let wstReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Vegetable peel", "waste default item");
  assert(wstReads[0].includes("biodegradable"), "waste peel kind");
  assert.strictEqual(wstReads[1], "compost", "waste peel route");
  const wstS = ov.querySelector(".sim-ctl input");
  wstS.value = "4"; wstS.dispatchEvent(new window.Event("input", { bubbles: true }));
  wstReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Glass bottle", "waste glass item");
  assert(wstReads[0].includes("non-biodegradable"), "waste glass kind");
  assert(wstReads[1].includes("recycle"), "waste glass route");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "waste closes cleanly");
  console.log("b35 waste: segregation PASS");

  /* chemLab rxntype (c10_reactions_1_3): types & evidence */
  EVSIMS.open("c10_reactions_1_3");
  ov = document.querySelector(".simmodal");
  let rxtReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Combination", "rxntype default");
  assert(rxtReads[0].includes("white light"), "rxntype combination evidence");
  assert(ov.querySelector(".sim-eq").textContent.includes("Mg"), "rxntype combination eq");
  const rxtS = ov.querySelector(".sim-ctl input");
  rxtS.value = "3"; rxtS.dispatchEvent(new window.Event("input", { bubbles: true }));
  rxtReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Exothermic", "rxntype exothermic");
  assert(rxtReads[0].includes("heat"), "rxntype exothermic evidence");
  assert(rxtReads[1].includes("endo"), "rxntype endo note");
  rxtS.value = "2"; rxtS.dispatchEvent(new window.Event("input", { bubbles: true }));
  rxtReads = R(ov);
  assert(rxtReads[0].includes("precipitate"), "rxntype precipitation evidence");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "rxntype closes cleanly");
  console.log("b35 rxntype: types & evidence PASS");

  /* reuse loop — remaining b35 registry keys */
  const b35Reuse = ["c10_env_13_2", "c10_reactions_1_1", "c10_reactions_1_4",
    "c10_reactions_1_6", "c10_reactions_1_8",
    "c9_reproduction9_11_2", "c9_reproduction9_11_2_4"];
  for (const rid of b35Reuse) {
    assert.strictEqual(EVSIMS.has(rid), true, "b35 reuse missing " + rid);
    EVSIMS.open(rid);
    ov = document.querySelector(".simmodal");
    assert([...ov.querySelectorAll(".sim-read b")].some(x => x.textContent.length > 1), rid + " populated");
    ov.querySelector(".simmodal-close").click();
    assert(!document.querySelector(".simmodal"), rid + " closes cleanly");
  }
}


/* Batch36 — mirror/convexmirror/slab/lenses + reuse (light, earth) */
{
  const R = ov => [...ov.querySelectorAll(".sim-read b")].map(x => x.textContent);
  const OUT = ov => [...ov.querySelectorAll(".sim-ctl output")].map(x => x.textContent);

  /* opticLab mirror (mirror_spherical_mirrors_pole_foc): concave cases */
  EVSIMS.open("mirror_spherical_mirrors_pole_foc");
  let ov = document.querySelector(".simmodal");
  let mirReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Beyond C", "mirror default object");
  assert.strictEqual(mirReads[0], "Between F and C", "mirror beyond C image");
  assert(mirReads[1].includes("diminished"), "mirror beyond C nature");
  assert(ov.querySelector(".sim-eq").textContent.includes("1/v + 1/u"), "mirror formula");
  const mirS = ov.querySelector(".sim-ctl input");
  mirS.value = "4"; mirS.dispatchEvent(new window.Event("input", { bubbles: true }));
  mirReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Inside F", "mirror inside F");
  assert.strictEqual(mirReads[0], "Behind mirror", "mirror virtual position");
  assert(mirReads[1].includes("virtual") && mirReads[1].includes("erect"), "mirror virtual nature");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "mirror closes cleanly");
  console.log("b36 mirror: concave cases PASS");

  /* opticLab convexmirror (mirror_convex_mirror_rear_view_an) */
  EVSIMS.open("mirror_convex_mirror_rear_view_an");
  ov = document.querySelector(".simmodal");
  let cvxReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "20 m", "convex default distance");
  assert(cvxReads[0].includes("virtual"), "convex always virtual");
  assert(cvxReads[1].includes("wide field"), "convex wide field");
  const cvxS = ov.querySelector(".sim-ctl input");
  cvxS.value = "50"; cvxS.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.strictEqual(OUT(ov)[0], "50 m", "convex distance scaled");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "convex closes cleanly");
  console.log("b36 convexmirror: rear view PASS");

  /* opticLab slab (slab_rectangular_glass_slab_lat): lateral shift */
  EVSIMS.open("slab_rectangular_glass_slab_lat");
  ov = document.querySelector(".simmodal");
  let slbReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "30°", "slab default i");
  assert.strictEqual(slbReads[0], "19.5°", "slab r at i=30 n=1.5");
  assert.strictEqual(slbReads[1], "3.88 mm", "slab lateral shift at i=30");
  assert(ov.querySelector(".sim-eq").textContent.includes("sin i / sin r"), "slab snell eq");
  const slbS = ov.querySelector(".sim-ctl input");
  slbS.value = "80"; slbS.dispatchEvent(new window.Event("input", { bubbles: true }));
  slbReads = R(ov);
  assert.strictEqual(slbReads[0], "41°", "slab r at i=80");
  assert.strictEqual(slbReads[1], "16.7 mm", "slab shift at i=80");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "slab closes cleanly");
  console.log("b36 slab: lateral shift PASS");

  /* opticLab lenses (lens_spherical_lenses_convergin): converging/diverging */
  EVSIMS.open("lens_spherical_lenses_convergin");
  ov = document.querySelector(".simmodal");
  let lnsReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Converging", "lenses default kind");
  assert.strictEqual(OUT(ov)[1], "30", "lenses default u");
  assert.strictEqual(lnsReads[0], "between F and2F", "lenses u>2f image");
  assert(lnsReads[1].includes("real"), "lenses u>2f nature");
  const lnsS = ov.querySelectorAll(".sim-ctl input");
  lnsS[0].value = "1"; lnsS[0].dispatchEvent(new window.Event("input", { bubbles: true }));
  lnsReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Diverging", "lenses to diverging");
  assert(lnsReads[0].includes("between F"), "lenses concave image pos");
  assert(lnsReads[1].includes("virtual") && lnsReads[1].includes("diminished"), "lenses concave nature");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "lenses closes cleanly");
  console.log("b36 lenses: converging/diverging PASS");

  /* reuse loop */
  const b36Reuse = ["mirror_concave_mirror_table_9_1_o", "c9_earth_13_1"];
  for (const rid of b36Reuse) {
    assert.strictEqual(EVSIMS.has(rid), true, "b36 reuse missing " + rid);
    EVSIMS.open(rid);
    ov = document.querySelector(".simmodal");
    assert([...ov.querySelectorAll(".sim-read b")].some(x => x.textContent.length > 1), rid + " populated");
    ov.querySelector(".simmodal-close").click();
    assert(!document.querySelector(".simmodal"), rid + " closes cleanly");
  }
}


/* Batch37 — organelles/prokaryote/wall/power/symbols + reuse (cell,
   electricity) */
{
  const R = ov => [...ov.querySelectorAll(".sim-read b")].map(x => x.textContent);
  const OUT = ov => [...ov.querySelectorAll(".sim-ctl output")].map(x => x.textContent);

  /* cellLab organelles (c9_cell_2_13): nucleus → lysosome tour */
  EVSIMS.open("c9_cell_2_13");
  let ov = document.querySelector(".simmodal");
  let orgReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Nucleus", "organelles default");
  assert(orgReads[0].includes("control centre"), "organelles nucleus job");
  assert.strictEqual(orgReads[1], "centre of cell", "organelles nucleus where");
  const orgS = ov.querySelector(".sim-ctl input");
  orgS.value = "4"; orgS.dispatchEvent(new window.Event("input", { bubbles: true }));
  orgReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Lysosome", "organelles lysosome");
  assert(orgReads[0].includes("digests"), "organelles lysosome job");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "organelles closes cleanly");
  console.log("b37 organelles: tour PASS");

  /* cellLab prokaryote (c9_cell_2_10) */
  EVSIMS.open("c9_cell_2_10");
  ov = document.querySelector(".simmodal");
  let proReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Prokaryote", "prokaryote default");
  assert(proReads[0].includes("no membrane-bound nucleus"), "prokaryote nucleus note");
  assert(proReads[1].includes("bacteria"), "prokaryote who");
  const proS = ov.querySelector(".sim-ctl input");
  proS.value = "1"; proS.dispatchEvent(new window.Event("input", { bubbles: true }));
  proReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Eukaryote", "prokaryote toggle");
  assert(proReads[0].includes("true nucleus"), "eukaryote nucleus note");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "prokaryote closes cleanly");
  console.log("b37 prokaryote: split of life PASS");

  /* cellLab wall (c9_cell_2_12) */
  EVSIMS.open("c9_cell_2_12");
  ov = document.querySelector(".simmodal");
  let walReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Plant", "wall default plant");
  assert(walReads[0].includes("cellulose wall"), "wall plant note");
  assert(walReads[1].includes("large central vacuole"), "wall plant vacuole");
  const walS = ov.querySelector(".sim-ctl input");
  walS.value = "1"; walS.dispatchEvent(new window.Event("input", { bubbles: true }));
  walReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Animal", "wall toggle animal");
  assert(walReads[0].includes("no wall"), "wall animal note");
  assert(walReads[1].includes("small"), "wall animal vacuole");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "wall closes cleanly");
  console.log("b37 wall: plant vs animal PASS");

  /* circuitLab power (c10_electricity_11_8): P = VI, E = Pt */
  EVSIMS.open("c10_electricity_11_8");
  ov = document.querySelector(".simmodal");
  let ePReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "230 V", "power default V");
  assert.strictEqual(OUT(ov)[1], "5 A", "power default I");
  assert.strictEqual(OUT(ov)[2], "5 h", "power default t");
  assert.strictEqual(ePReads[0], "1.15 kW", "power P = VI");
  assert.strictEqual(ePReads[1], "5.75 kWh", "power E = Pt");
  assert(ov.querySelector(".sim-eq").textContent.includes("P = VI"), "power equation");
  const ePS = ov.querySelectorAll(".sim-ctl input");
  ePS[0].value = "240"; ePS[0].dispatchEvent(new window.Event("input", { bubbles: true }));
  ePReads = R(ov);
  assert.strictEqual(ePReads[0], "1.2 kW", "power at240V");
  assert.strictEqual(ePReads[1], "6 kWh", "energy at240V");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "power closes cleanly");
  console.log("b37 power: VI & units PASS");

  /* circuitLab symbols (c10_electricity_11_2): symbol stepper */
  EVSIMS.open("c10_electricity_11_2");
  ov = document.querySelector(".simmodal");
  let symReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Cell", "symbols default");
  assert(symReads[0].includes("source"), "symbols cell use");
  const symS = ov.querySelector(".sim-ctl input");
  symS.value = "6"; symS.dispatchEvent(new window.Event("input", { bubbles: true }));
  symReads = R(ov);
  assert.strictEqual(OUT(ov)[0], "Earth", "symbols earth");
  assert(symReads[0].includes("ground"), "symbols earth use");
  assert(symReads[1].includes("three-pin"), "symbols domestic note");
  ov.querySelector(".simmodal-close").click();
  assert(!document.querySelector(".simmodal"), "symbols closes cleanly");
  console.log("b37 symbols: components & safety PASS");

  /* reuse loop */
  const b37Reuse = ["c9_cell_2_8", "c10_electricity_11_9"];
  for (const rid of b37Reuse) {
    assert.strictEqual(EVSIMS.has(rid), true, "b37 reuse missing " + rid);
    EVSIMS.open(rid);
    ov = document.querySelector(".simmodal");
    assert([...ov.querySelectorAll(".sim-read b")].some(x => x.textContent.length > 1), rid + " populated");
    ov.querySelector(".simmodal-close").click();
    assert(!document.querySelector(".simmodal"), rid + " closes cleanly");
  }
}


console.log("functional: Ohm + mirror + matter×4 + cell×3 + transport + motion×4 + mixture×3 + force×4 + work×3 + atom×5 + sound×3 + bio×6 + earth×3 + showcase×2 + chem×8 + carbon×2 + life×4 + nerve×2 + gen×3 + plant×2 + circuit×4 + optic×4 + eye×2 + mag×2 + env×1 + periodic×1 + health×1 + src×2 + reuse×4 + expl×1 + tissue×1 + kingdom×1 + reuse2×2 + magnify×1 + reuse3×3 + bondorder×1 + hyper×1 + reuse4×8 + hearing×1 + combustion×1 + reuse5×7 + functional×1 + reuse6×14 + formula×1 + corrosion×1 + structure×1 + reuse7×12 + triad×1 + renewable×1 + numbers×1 + reuse8×13 + typeof×1 + power×1 + thumb×1 + acdc×1 + reuse9×28 + inertia×1 + n3×1 + accel×1 + frame×1 + reuse10×10 + ecosystem×1 + ozone×1 + waste×1 + rxntype×1 + reuse11×7 + mirror×1 + convex×1 + slab×1 + lenses×1 + reuse12×2 + organelles×1 + prokaryote×1 + wall×1 + power×1 + symbols×1 + reuse13×2 labs (with runtime id aliases) — registry, math, drawing, close paths PASS");
