#!/usr/bin/env node
/**
 * qa/sciverse_smoke.js
 * End-to-end verification of the Anvexia bundle (`index.html`), CSP hashes,
 * vendored open-source libraries (PageFlip, MiniSearch, TWEEN, Temml, confetti),
 * 2D Flipbook generation, Hindi-English search, MathML formulas, and Class XI-XII expansion.
 */
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

// 1. Verify <title>, branding, and zero external URLs
if (!html.includes("<title>Anvexia: CBSE Class 9 &amp; 10 Science Flipbook &amp; 3D (Hindi–English)</title>")) {
  throw new Error("Missing Anvexia <title> in index.html");
}
for (const pillar of ["2D Flipbooks", "3D Models", "Interactive Experiments", "Hindi–English Learning"]) {
  if (!html.includes(pillar)) throw new Error("Missing core pillar in index.html: " + pillar);
}
// The SEO block holds only canonical / Open Graph / JSON-LD metadata (absolute URLs are required there, nothing is fetched).
const withoutSeo = html.replace(/<!-- seo:begin -->[\s\S]*?<!-- seo:end -->/, "");
if (/(?:src|href)\s*=\s*["']https?:\/\//i.test(withoutSeo)) {
  throw new Error("External URL found in index.html");
}

// 2. Verify every classic <script> block SHA-256 matches the embedded CSP meta policy
const cspMatch = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
if (!cspMatch) throw new Error("Missing CSP meta tag in index.html");
const cspContent = cspMatch[1].replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

const scriptRe = /<script(?![^>]*type=["']application\/(?:ld\+)?json["'])[^>]*>([\s\S]*?)<\/script>/gi;
const executableScripts = [];
let m;
while ((m = scriptRe.exec(html)) !== null) {
  const body = m[1];
  const sha = "sha256-" + crypto.createHash("sha256").update(body, "utf8").digest("base64");
  if (!cspContent.includes(`'${sha}'`)) {
    throw new Error(`Script block #${executableScripts.length} missing SHA-256 in CSP: ${sha}`);
  }
  executableScripts.push(body);
}

// 3. Execute bundled scripts in VM and test all Anvexia subsystems
const elements = new Map();
function makeEl(idOrTag) {
  const el = {
    id: idOrTag,
    tagName: "DIV",
    hidden: false,
    complete: true,
    naturalWidth: 1408,
    naturalHeight: 768,
    value: "",
    innerHTML: "",
    textContent: "",
    style: { setProperty() {} },
    dataset: {},
    clientWidth: 960,
    clientHeight: 640,
    classList: {
      _s: new Set(),
      add(...a) { a.forEach(x => this._s.add(x)); },
      remove(...a) { a.forEach(x => this._s.delete(x)); },
      toggle(x, f) { if (f === undefined) { this._s.has(x) ? this._s.delete(x) : this._s.add(x); } else { f ? this._s.add(x) : this._s.delete(x); } },
      contains(x) { return this._s.has(x); }
    },
    children: [],
    append(...c) { this.children.push(...c); },
    appendChild(c) { this.children.push(c); return c; },
    removeChild() {},
    remove() {},
    insertAdjacentHTML(_pos, h) { this.innerHTML += h; },
    setAttribute(k, v) { this[k] = v; },
    getAttribute(k) { return this[k] || null; },
    removeAttribute(k) { delete this[k]; },
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    focus() {},
    closest() { return null; },
    querySelector() { return makeEl("child"); },
    querySelectorAll(sel) {
      if (sel === ".svf-page" && this.innerHTML) {
        const cnt = (this.innerHTML.match(/class="svf-page/g) || []).length;
        return Array.from({ length: cnt }, (_, i) => {
          const p = makeEl("page" + i);
          p.parentElement = this;
          p.cloneNode = () => makeEl("clone" + i);
          if (i === 0 || i === cnt - 1) p.dataset.density = "hard";
          return p;
        });
      }
      return [];
    },
    getBoundingClientRect() { return { left: 0, top: 0, width: 1040, height: 680 }; },
    getClientRects() { return [{ width: 100, height: 20 }]; },
    getContext() {
      return {
        canvas: { width: 512, height: 256 },
        clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {},
        moveTo() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {}, arc() {},
        ellipse() {}, fill() {}, stroke() {}, save() {}, restore() {}, translate() {},
        rotate() {}, scale() {}, setLineDash() {}, fillText() {}, strokeText() {},
        drawImage() {}, putImageData() {}, getImageData: () => ({ data: new Uint8ClampedArray(16) }),
        measureText(t) { return { width: String(t || "").length * 8 }; },
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; }
      };
    }
  };
  return el;
}

const ctx = {
  console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Map, Set, WeakMap, WeakSet,
  Promise, Symbol, Error, TypeError, RangeError,
  Float32Array, Float64Array, Uint8Array, Uint8ClampedArray, Uint16Array, Uint32Array, Int32Array,
  TextDecoder, TextEncoder, URLSearchParams,
  atob: b => Buffer.from(b, "base64").toString("binary"),
  btoa: s => Buffer.from(s, "binary").toString("base64"),
  parseInt, parseFloat, isNaN, isFinite, Infinity, NaN, encodeURIComponent, decodeURIComponent,
  setTimeout() { return 1; }, clearTimeout() {}, setInterval() { return 1; }, clearInterval() {},
  requestAnimationFrame() { return 1; }, cancelAnimationFrame() {},
  ResizeObserver: class { observe() {} disconnect() {} },
  Image: class {
    constructor() { this.complete = false; this.naturalWidth = 0; }
    set src(v) { this._src = v; this.complete = true; this.naturalWidth = 1408; this.naturalHeight = 768; if (this.onload) this.onload(); }
    get src() { return this._src || ""; }
  },
  MutationObserver: class { observe() {} disconnect() {} },
  Event: class { constructor(type) { this.type = type; } },
  CustomEvent: class { constructor(type) { this.type = type; } },
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  performance: { now: () => 0 },
  navigator: { userAgent: "node", clipboard: { writeText: async () => {} } },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  location: { search: "", hash: "", href: "http://localhost:8080/" },
  history: { replaceState() {} },
  addEventListener() {},
  removeEventListener() {},
  getComputedStyle: () => ({ getPropertyValue: () => "520" }),
  document: {
    compatMode: "CSS1Compat",
    body: makeEl("body"),
    head: makeEl("head"),
    documentElement: makeEl("html"),
    fonts: { ready: Promise.resolve() },
    createElement: tag => makeEl(tag),
    createElementNS: (_ns, tag) => makeEl(tag),
    createTextNode: txt => ({ textContent: txt }),
    getElementById: id => {
      if (!elements.has(id)) elements.set(id, makeEl(id));
      return elements.get(id);
    },
    querySelector: sel => {
      if (sel && sel.startsWith("#")) return ctx.document.getElementById(sel.slice(1));
      if (sel === ".dock") {
        const st = ctx.document.getElementById("stage");
        const bothHidden = st.classList.contains("hide-left") && st.classList.contains("hide-right");
        const d = makeEl("dock");
        d.clientHeight = bothHidden ? 38 : 204;
        return d;
      }
      return makeEl(sel || "q");
    },
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {}
  }
};
ctx.window = ctx;
ctx.self = ctx;
ctx.globalThis = ctx;
vm.createContext(ctx);

executableScripts.forEach((code, idx) => {
  vm.runInContext(code, ctx, { filename: `index.html:script[${idx}]` });
});
for (const [id, map] of Object.entries(ctx.EV_CHAPTER_MINDMAPS || {})) {
  if (id.startsWith("c9_") && (!map.hero || !fs.existsSync(path.join(ROOT, "assets/2d", map.hero)))) {
    throw new Error("Class IX mind-map hero asset is missing: " + id + " → " + (map.hero || "(none)"));
  }
}

const report = vm.runInContext(`
  (() => {
    if (typeof PageFlip !== "function") throw new Error("PageFlip missing");
    if (typeof MiniSearch !== "function") throw new Error("MiniSearch missing");
    if (typeof TWEEN !== "object") throw new Error("TWEEN missing");
    if (typeof temml !== "object") throw new Error("temml missing");
    if (typeof confetti !== "function") throw new Error("confetti missing");
    if (typeof SCIVERSE !== "object") throw new Error("SCIVERSE missing");

    // Verify Temml MathML equation rendering
    const mathOut = SCIVERSE.formatFormulaHtml("1/v - 1/u = 1/f");
    if (!mathOut.includes("<math")) throw new Error("Expected MathML <math> from Temml, got: " + mathOut.slice(0, 80));

    // Verify English + Hindi MiniSearch indexing across all 389 searchable spreads
    const expectedSearchDocs = CATALOGUE_ALL.reduce((n, c) =>
      n + (WORLDS[c.id] || getWorld(c.id).spreads).length, 0);
    if (expectedSearchDocs !== 389) throw new Error("Unexpected searchable spread count: " + expectedSearchDocs);
    document.getElementById("svSearchInput").value = "refraction";
    SCIVERSE.openSearch("refraction");
    const placeholder = document.getElementById("svSearchInput").placeholder;
    if (!placeholder.includes("Search 389 concepts")) throw new Error("Stale search placeholder: " + placeholder);
    const enHtml = document.getElementById("svSearchResults").innerHTML;
    if (!enHtml.includes("Refraction") && !enHtml.includes("अपवर्तन")) {
      throw new Error("English MiniSearch failed to find refraction");
    }

    SCIVERSE.openSearch("कोशिका");
    const hiHtml = document.getElementById("svSearchResults").innerHTML;
    if (!hiHtml.includes("कोशिका")) {
      throw new Error("Hindi MiniSearch failed to find कोशिका");
    }
    SCIVERSE.closeSearch();

    // Verify 2D Flipbook HTML generation & plate mapping
    SCIVERSE.openFlipbook("c10_light", 0);
    const flipHtml = document.getElementById("svFlipBook").innerHTML;
    if (!flipHtml.includes("assets/2d/rx/reflection.webp")) {
      throw new Error("2D Flipbook missing realistic rx/reflection.webp plate");
    }
    // Page parity: cover | contents + overview | concept(left) + plate(right) per section
    const kinds = (flipHtml.match(/class="svf-page [a-z-]+/g) || []).map(k => k.replace('class="svf-page ', ""));
    if (kinds[0] !== "svf-cover" || kinds[1] !== "svf-toc-page" || kinds[2] !== "svf-overview-page" ||
        kinds[3] !== "svf-left-page" || kinds[4] !== "svf-right-page" || kinds.length % 2 !== 0) {
      throw new Error("Flipbook page parity broken: " + kinds.slice(0, 6).join(","));
    }
    if (!window.EV_2D_ONLY) throw new Error("2D must be the default; ?mode=3d is the QA escape hatch");
    SCIVERSE.closeFlipbook();

    // Chapter-end synthesis map: source-aligned topics, chapter-end placement,
    // bilingual labels, and jump targets must all survive the generated bundle.
    const cellWorld = getWorld("c9_cell");
    const cellMap = window.EV_CHAPTER_MINDMAPS && window.EV_CHAPTER_MINDMAPS.c9_cell;
    if (!cellMap || cellMap.branches.length !== 5) throw new Error("Cell mind map missing its five reviewed topic branches");
    const mapNodes = cellMap.branches.flatMap(b => b.nodes);
    if (mapNodes.length !== 21 || mapNodes.some(n => !n.hi || !n.en || !n.section || !Number.isInteger(n.spread) ||
        !cellWorld.spreads[n.spread] || !cellWorld.spreads[n.spread].title.startsWith(n.en))) {
      throw new Error("Cell mind-map nodes must be bilingual and match their linked chapter spreads");
    }
    const OriginalPageFlip = window.PageFlip;
    let mindMapStartPage = null;
    window.PageFlip = function (...args) {
      mindMapStartPage = args[1] && args[1].startPage;
      return new OriginalPageFlip(...args);
    };
    SCIVERSE.openFlipbook("c9_cell", "mindmap");
    window.PageFlip = OriginalPageFlip;
    const expectedMindMapPage = 3 + cellWorld.spreads.length * 2 + Math.ceil(cellWorld.spreads.length / 5);
    if (mindMapStartPage !== expectedMindMapPage) throw new Error("Mind-map navigation started at " + mindMapStartPage + ", expected " + expectedMindMapPage);
    const cellFlipHtml = document.getElementById("svFlipBook").innerHTML;
    const mapStart = cellFlipHtml.indexOf('data-svf-mindmap="c9_cell"');
    const backStart = cellFlipHtml.indexOf('class="svf-page svf-cover svf-back');
    if (mapStart < 0 || backStart < 0 || mapStart > backStart ||
        cellFlipHtml.indexOf('class="svf-page svf-qpage') < 0 ||
        cellFlipHtml.indexOf('class="svf-page svf-qpage') > mapStart) {
      throw new Error("Cell mind map must appear after chapter questions and before the back cover");
    }
    if ((cellFlipHtml.match(/class="svf-map-node svf-interactive"/g) || []).length !== 21 ||
        !cellFlipHtml.includes('data-svf-goto="20"') || !cellFlipHtml.includes("data-svf-goto-map")) {
      throw new Error("Cell mind map is missing chapter-spread or contents-page navigation links");
    }
    SCIVERSE.closeFlipbook();

    // The next reviewed chapter batch: Tissues.
    const tissueWorld = getWorld("c9_tissues");
    const tissueMap = window.EV_CHAPTER_MINDMAPS && window.EV_CHAPTER_MINDMAPS.c9_tissues;
    if (!tissueMap || tissueMap.branches.length !== 11) throw new Error("Tissues mind map missing its eleven full-coverage branches");
    const tissueNodes = tissueMap.branches.flatMap(b => b.nodes);
    if (tissueNodes.length !== 58 || tissueWorld.spreads.length !== 58 || tissueNodes.some(n =>
        !n.en || !n.hi || !Number.isInteger(n.spread) || !tissueWorld.spreads[n.spread] ||
        tissueWorld.spreads[n.spread].section !== n.section)) {
      throw new Error("Tissues mind-map nodes must be bilingual and target their matching source sections");
    }
    let tissueMapStartPage = null;
    window.PageFlip = function (...args) {
      tissueMapStartPage = args[1] && args[1].startPage;
      return new OriginalPageFlip(...args);
    };
    SCIVERSE.openFlipbook("c9_tissues", "mindmap");
    window.PageFlip = OriginalPageFlip;
    const expectedTissueMapPage = 3 + tissueWorld.spreads.length * 2 + Math.ceil(tissueWorld.spreads.length / 5);
    if (tissueMapStartPage !== expectedTissueMapPage) throw new Error("Tissues mind-map navigation started at " + tissueMapStartPage + ", expected " + expectedTissueMapPage);
    const tissueFlipHtml = document.getElementById("svFlipBook").innerHTML;
    const tissueMapStart = tissueFlipHtml.indexOf('data-svf-mindmap="c9_tissues"');
    const tissueBackStart = tissueFlipHtml.indexOf('class="svf-page svf-cover svf-back');
    if (tissueMapStart < 0 || tissueBackStart < 0 || tissueMapStart > tissueBackStart ||
        tissueFlipHtml.indexOf('class="svf-page svf-qpage') > tissueMapStart ||
        (tissueFlipHtml.match(/class="svf-map-node svf-interactive"/g) || []).length !== 58 ||
        !tissueFlipHtml.includes('data-svf-goto="47"')) {
      throw new Error("Tissues mind map is misplaced or missing its spread links");
    }
    SCIVERSE.closeFlipbook();

    // Chapter 4 Motion: every spread has a source-grounded bilingual map target.
    const motionWorld = getWorld("c9_motion");
    const motionMap = window.EV_CHAPTER_MINDMAPS && window.EV_CHAPTER_MINDMAPS.c9_motion;
    if (!motionMap || motionMap.branches.length !== 5) throw new Error("Motion mind map missing its five conceptual stages");
    const motionNodes = motionMap.branches.flatMap(b => b.nodes);
    const motionTargets = motionNodes.map(n => n.spread).sort((a, b) => a - b);
    if (motionNodes.length !== 25 || motionWorld.spreads.length !== 25 ||
        motionNodes.some(n => !n.en || !n.hi || !Number.isInteger(n.spread) || !motionWorld.spreads[n.spread] ||
          motionWorld.spreads[n.spread].section !== n.section) || motionTargets.some((n, i) => n !== i)) {
      throw new Error("Motion mind-map nodes must be bilingual and cover each matching chapter spread exactly once");
    }
    let motionMapStartPage = null;
    window.PageFlip = function (...args) {
      motionMapStartPage = args[1] && args[1].startPage;
      return new OriginalPageFlip(...args);
    };
    SCIVERSE.openFlipbook("c9_motion", "mindmap");
    window.PageFlip = OriginalPageFlip;
    const expectedMotionMapPage = 3 + motionWorld.spreads.length * 2 + Math.ceil(motionWorld.spreads.length / 5);
    if (motionMapStartPage !== expectedMotionMapPage) throw new Error("Motion mind-map navigation started at " + motionMapStartPage + ", expected " + expectedMotionMapPage);
    const motionFlipHtml = document.getElementById("svFlipBook").innerHTML;
    const motionMapStart = motionFlipHtml.indexOf('data-svf-mindmap="c9_motion"');
    const motionBackStart = motionFlipHtml.indexOf('class="svf-page svf-cover svf-back');
    if (motionMapStart < 0 || motionBackStart < 0 || motionMapStart > motionBackStart ||
        motionFlipHtml.indexOf('class="svf-page svf-qpage') > motionMapStart ||
        (motionFlipHtml.match(/class="svf-map-node svf-interactive"/g) || []).length !== 25 ||
        !motionFlipHtml.includes('data-svf-goto="24"')) {
      throw new Error("Motion mind map is misplaced or missing spread navigation");
    }
    SCIVERSE.closeFlipbook();

    // Chapter 5 Mixtures: each concept target must match one of the 24 source spreads.
    const mixtureWorld = getWorld("c9_mixtures");
    const mixtureMap = window.EV_CHAPTER_MINDMAPS && window.EV_CHAPTER_MINDMAPS.c9_mixtures;
    if (!mixtureMap || mixtureMap.branches.length !== 5) throw new Error("Mixtures mind map missing its five learning branches");
    const mixtureNodes = mixtureMap.branches.flatMap(b => b.nodes);
    const mixtureTargets = mixtureNodes.map(n => n.spread).sort((a, b) => a - b);
    if (mixtureNodes.length !== 24 || mixtureWorld.spreads.length !== 24 ||
        mixtureNodes.some(n => !n.en || !n.hi || !Number.isInteger(n.spread) || !mixtureWorld.spreads[n.spread] ||
          mixtureWorld.spreads[n.spread].section !== n.section) || mixtureTargets.some((n, i) => n !== i)) {
      throw new Error("Mixtures mind-map nodes must be bilingual and cover each matching chapter spread exactly once");
    }
    let mixtureMapStartPage = null;
    window.PageFlip = function (...args) {
      mixtureMapStartPage = args[1] && args[1].startPage;
      return new OriginalPageFlip(...args);
    };
    SCIVERSE.openFlipbook("c9_mixtures", "mindmap");
    window.PageFlip = OriginalPageFlip;
    const expectedMixtureMapPage = 3 + mixtureWorld.spreads.length * 2 + Math.ceil(mixtureWorld.spreads.length / 5);
    if (mixtureMapStartPage !== expectedMixtureMapPage) throw new Error("Mixtures mind-map navigation started at " + mixtureMapStartPage + ", expected " + expectedMixtureMapPage);
    const mixtureFlipHtml = document.getElementById("svFlipBook").innerHTML;
    const mixtureMapStart = mixtureFlipHtml.indexOf('data-svf-mindmap="c9_mixtures"');
    const mixtureBackStart = mixtureFlipHtml.indexOf('class="svf-page svf-cover svf-back');
    if (mixtureMapStart < 0 || mixtureBackStart < 0 || mixtureMapStart > mixtureBackStart ||
        mixtureFlipHtml.indexOf('class="svf-page svf-qpage') > mixtureMapStart ||
        (mixtureFlipHtml.match(/class="svf-map-node svf-interactive"/g) || []).length !== 24 ||
        !mixtureFlipHtml.includes('data-svf-goto="23"')) {
      throw new Error("Mixtures mind map is misplaced or missing spread navigation");
    }
    SCIVERSE.closeFlipbook();

    // Every Class IX map covers each live chapter spread exactly once; all
    // bilingual metadata, hero assets, page placement and end-page routing are valid.
    const classIXMindMaps = [
      { id: "c9_cell", branches: 5 },
      { id: "c9_tissues", branches: 11 },
      { id: "c9_motion", branches: 5 },
      { id: "c9_mixtures", branches: 5 },
      { id: "c9_exploration", branches: 5 },
      { id: "c9_forces", branches: 5 },
      { id: "c9_work_energy", branches: 4 },
      { id: "c9_atom", branches: 4 },
      { id: "c9_atomic_foundations", branches: 4 },
      { id: "c9_sound", branches: 4 },
      { id: "c9_reproduction9", branches: 6 },
      { id: "c9_diversity", branches: 6 },
      { id: "c9_earth", branches: 4 }
    ];
    for (const spec of classIXMindMaps) {
      const world = getWorld(spec.id), map = window.EV_CHAPTER_MINDMAPS && window.EV_CHAPTER_MINDMAPS[spec.id];
      if (!map || map.branches.length !== spec.branches ||
          [map.title, map.titleHi, map.subtitle, map.subtitleHi, map.root, map.rootHi,
            map.rootNote, map.rootNoteHi, map.hero, map.heroAlt, map.heroAltHi].some(v => !v)) {
        throw new Error("Missing or incomplete Class IX mind map: " + spec.id);
      }
      const branchIds = map.branches.map(b => b.id);
      const nodes = map.branches.flatMap(b => b.nodes);
      const targets = nodes.map(n => n.spread).sort((a, b) => a - b);
      if (new Set(branchIds).size !== map.branches.length ||
          map.branches.some(b => !b.icon || !b.color || !b.title || !b.titleHi || !b.summary || !b.summaryHi || !b.nodes.length) ||
          nodes.length !== world.spreads.length || new Set(nodes.map(n => n.section)).size !== world.spreads.length ||
          nodes.some(n => !n.en || !n.hi || !Number.isInteger(n.spread) ||
            !world.spreads[n.spread] || world.spreads[n.spread].section !== n.section) ||
          targets.some((n, i) => n !== i)) {
        throw new Error("Mind-map coverage, bilingual content or section links invalid for " + spec.id);
      }
      let startPage = null;
      window.PageFlip = function (...args) {
        startPage = args[1] && args[1].startPage;
        return new OriginalPageFlip(...args);
      };
      SCIVERSE.openFlipbook(spec.id, "mindmap");
      window.PageFlip = OriginalPageFlip;
      const expectedPage = 3 + world.spreads.length * 2 + Math.ceil(world.spreads.length / 5);
      const bookHtml = document.getElementById("svFlipBook").innerHTML;
      const mapAt = bookHtml.indexOf('data-svf-mindmap="' + spec.id + '"');
      const backAt = bookHtml.indexOf('class="svf-page svf-cover svf-back');
      const firstQuestionsAt = bookHtml.indexOf('class="svf-page svf-qpage');
      const heroPath = "assets/2d/" + map.hero;
      if (startPage !== expectedPage || mapAt < 0 || backAt < 0 || mapAt > backAt ||
          firstQuestionsAt < 0 || firstQuestionsAt > mapAt || !bookHtml.includes('data-svf-goto-map') ||
          !bookHtml.includes('class="svf-map-root-mark"') || !bookHtml.includes(heroPath) ||
          (bookHtml.match(/class="svf-map-node svf-interactive"/g) || []).length !== world.spreads.length) {
        throw new Error("Mind-map page, hero or navigation missing for " + spec.id);
      }
      SCIVERSE.closeFlipbook();
    }

    // Verify Higher Classes (XI & XII) studio & compiler support
    SCIVERSE.openHigherStudio();
    const drawerHtml = document.getElementById("ldList").innerHTML;
    if (!drawerHtml.includes("Class XI") || !drawerHtml.includes("Class XII")) {
      throw new Error("Higher Classes studio missing Class XI/XII blueprints");
    }
    const xiWorld = compileChapter(
      "Laws of Motion. Newton second law F = m a relates force and acceleration. Work energy theorem W = ΔK relates net work to kinetic energy.",
      { title: "Laws of Motion", cls: "XI", subject: "phy" }
    );
    if (xiWorld.cls !== "XI" || !xiWorld.spreads.length) {
      throw new Error("Class XI chapter compilation failed");
    }

    // Verify full-screen edge-to-edge book fitting (>= 96% horizontal width fill, zero side waste)
    const gl = document.getElementById("gl");
    gl.clientWidth = 1440; gl.clientHeight = 780;
    const bm1440 = WORLD.boardMetrics();
    gl.clientWidth = 1920; gl.clientHeight = 920;
    const bm1920 = WORLD.boardMetrics();
    if (bm1440.fraction < 0.96 || bm1920.fraction < 0.96) {
      throw new Error("Book does not fill full screen width: " + JSON.stringify({ bm1440, bm1920 }));
    }
    if (EV.panels.left !== false || EV.panels.right !== false) {
      throw new Error("Book should default to full-screen reader mode with side/bottom panels collapsed");
    }
    // Verify all 33 chapters activate realistic topic images by default on openChapter()
    const thumbs33 = CATALOGUE_ALL.map(c => EVRASTER.firstThumb(c.id)).filter(Boolean);
    if (EVRASTER.filesFor("c10_light", "9.1").join() !== "rx/reflection.webp") {
      throw new Error("Only the realistic plate may be offered as a reading image: " + EVRASTER.filesFor("c10_light", "9.1").join());
    }
    if (thumbs33.length !== 33) {
      throw new Error("Expected 33 chapter thumbnails from EVRASTER, got " + thumbs33.length);
    }
    openChapter("c10_light");
    if (!SCIVERSE.isFlipOpen()) throw new Error("2D-only: openChapter must open the flipbook");
    if (!EVRASTER.enabled || !WORLD.plate2d) {
      throw new Error("Realistic topic image should be enabled by default on openChapter");
    }
    const flipHtml2 = document.getElementById("svFlipBook").innerHTML;
    if (!flipHtml2.includes("assets/2d/rx/reflection.webp")) {
      throw new Error("Expected realistic image rx/reflection.webp in the opened flipbook");
    }
    // 2D-only: an explicit 3D request must never replace the realistic plate.
    setPlateView("3d");
    if (WORLD.plate2d !== true) throw new Error("2D-only: setPlateView('3d') must keep the realistic plate");
    setPlateView("2d");
    if (WORLD.plate2d !== true || !EVRASTER.enabled) throw new Error("Expected 2D realistic image restored");

    // Verify toggling left/right/both panels preserves FSM health
    togglePanel("left");
    togglePanel("right");
    togglePanel("both");
    const fsmHealth = EVFSM.health();
    if (!fsmHealth.ok) {
      throw new Error("EVFSM unhealthy after panel/plate toggles: " + JSON.stringify(fsmHealth));
    }

    return {
      scriptsVerified: ${executableScripts.length},
      temmlSampleLen: mathOut.length,
      classesSupported: EVENGINE ? ["IX", "X", "XI", "XII"] : [],
      xiSpreads: xiWorld.spreads.length,
      fraction1440: bm1440.fraction,
      fraction1920: bm1920.fraction,
      thumbs33: thumbs33.length
    };
  })()
`, ctx);

console.log(
  `PASS sciverse_smoke: ${report.scriptsVerified} CSP-verified <script> blocks · ` +
  `Full-screen book fill ${(report.fraction1440 * 100).toFixed(1)}%-${(report.fraction1920 * 100).toFixed(1)}% · ` +
  `${report.thumbs33}/33 realistic topic plates active by default · ` +
  `EN+HI search · 2D Flipbook · Class IX-XII compiler (${report.xiSpreads} spreads)`
);
