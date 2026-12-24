#!/usr/bin/env node
/* 3D bench (src/cutaway3d.js) and its model books: Cell (src/cutaway_cell.js),
 * Tissues (src/cutaway_tissues.js) and the moving models of Motion
 * (src/cutaway_motion.js).
 * Node part, always runs: the on-demand files in assets/3d against their sources
 * and the hashes in the page, bilingual text, tours, registry wiring, every model
 * built with the vendored three.js and checked for broken geometry, and every
 * moving model run through its controls and checked against the chapter's numbers.
 * Browser part, skipped without playwright: nothing is requested before "Try it";
 * then slider, hotspots, tour, camera, play and the flat fallback. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");
const assert = require("assert");
const ROOT = path.resolve(__dirname, "..");
const read = p => fs.readFileSync(path.join(ROOT, p), "utf8");
const html = read("index.html"), sims = read("src/sims.js");
const BOOKS = ["cell", "tissues", "motion"];

/* --------------------------- on-demand files ---------------------------- */
/* the models are not in the page: it carries only the name and hash of each file,
   and each file must be the one the page expects, built from the current source */
const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)[1].replace(/&#x27;/g, "'"), shipped = {};
const listed = html.match(/CUT_FILES=(\{[^}]*\})/) || html.match(/CUT_FILES = (\{[^}]*\})/);
assert(listed, "index.html has no list of on-demand 3D files; rebuild");
const sums = JSON.parse(listed[1]);
assert.deepStrictEqual(Object.keys(sums).sort(), ["engine", ...BOOKS].sort(), "a model book is not listed, or not checked here");
assert.deepStrictEqual(fs.readdirSync(path.join(ROOT, "assets/3d")).sort(), Object.keys(sums).map(k => k + ".js").sort(), "assets/3d holds other files than the page asks for");
assert(/script-src 'self' 'sha256-/.test(csp) && !/script-src[^;]*'unsafe/.test(csp) && !/script-src[^;]*https?:/.test(csp), "CSP must allow same-origin model files and nothing else");
for (const k of Object.keys(sums)) {
  shipped[k] = read("assets/3d/" + k + ".js");
  assert.strictEqual(sums[k], "sha256-" + crypto.createHash("sha256").update(shipped[k], "utf8").digest("base64"), "assets/3d/" + k + ".js is not the file the page expects; rebuild");
}
assert(!/EVCUT\.books\.\w+\s*=/.test(html) && !/id="ev-cut-/.test(html), "a 3D model book is inside index.html again; it must load on demand");
const load = files => {
  const box = vm.createContext({ console, Math, performance, setTimeout, clearTimeout, self: {}, document: { createElementNS: () => ({ style: {} }) } });
  vm.runInContext(read("vendor/three.min.js") + "\n;this.THREE=THREE;", box);
  files.forEach(f => vm.runInContext(f, box)); vm.runInContext("this.EVCUT=EVCUT;", box);
  return box;
};
const { THREE, EVCUT } = load([read("src/cutaway3d.js"), ...BOOKS.map(k => read("src/cutaway_" + k + ".js"))]);
const built = load([shipped.engine, ...BOOKS.map(k => shipped[k])]).EVCUT;
for (const k of BOOKS) assert.strictEqual(JSON.stringify(built.books[k].data), JSON.stringify(EVCUT.books[k].data), "assets/3d holds an older " + k + " book; rebuild");

/* ------------------------------- wiring --------------------------------- */
const WANT = {
  cell: { cell_2_6: "cells", cell_2_8: "animal", cell_2_9: "plant", cell_2_10: "prokaryote", cell_2_12: "wall", cell_2_13: "nucleus", cell_2_14: "energy", cell_2_15: "ship", tissues_3_2_plant_vs_animal_tissues: "firm" },
  tissues: { tissues_3_4: "meristem", tissues_3_9_parenchyma: "parenchyma", tissues_3_10_collenchyma: "collenchyma", tissues_3_11_sclerenchyma: "sclerenchyma", tissues_3_13: "xylem", tissues_3_14: "phloem", tissues_3_15: "epithelium", tissues_3_16_blood: "blood", tissues_3_19_skeletal_muscle: "muscle", tissues_3_22: "nerve" },
  motion: { motion_4_1: "frame", motion_4_2: "walk", motion_4_3: "race", motion_4_4: "swim", motion_4_5: "accel", motion_4_6: "xt", motion_4_7: "vt", motion_4_8: "eqs", motion_4_9: "circle" }
};
let wired = 0;
for (const [book, rows] of Object.entries(WANT)) {
  for (const [key, lab] of Object.entries(rows)) {
    const row = sims.split("\n").find(l => l.includes("c9_" + key + ":"));
    assert(row && row.includes('cut3("' + book + '", "' + lab + '", b => '), "c9_" + key + " is not wired to the " + lab + " model with a flat fallback");
    assert(EVCUT.books[book].data.LABS[lab], "unknown cutaway lab " + lab); wired++;
  }
  assert.deepStrictEqual(Object.keys(EVCUT.books[book].data.LABS).sort(), Object.values(rows).sort(), book + " has a lab no section opens");
}
assert.strictEqual((sims.match(/mount: cut3\(/g) || []).length, wired, "cutaway model mounted on an unlisted section");

/* --------------------------- moving models ------------------------------ */
/* every choice, both ends of every control and eleven moments of the motion:
   positions stay finite, the read-outs are clean and each hotspot can be reached */
let states = 0;
function runLive(m, spec, tick, root, spots) {
  const L = spec.live, base = {}; let combos = [{}];
  assert(typeof tick === "function" && (typeof L.dur === "function" || L.dur > 0) && L.still >= 0 && L.still <= 1, m + " has no running time");
  (L.pick || []).forEach(p => { base[p.id] = p.value; assert(p.opts.some(o => o[0] === p.value), m + " starts on an unknown choice"); Object.assign(base, p.opts.find(o => o[0] === p.value)[3]); });
  (L.ctl || []).forEach(c => { if (!(c.id in base)) base[c.id] = c.value; assert.strictEqual(base[c.id], c.value, m + "." + c.id + " starts differently from its choice"); assert(c.value >= c.min && c.value <= c.max && Math.abs((c.value - c.min) / c.step % 1) < 1e-9, m + "." + c.id + " starts off its scale"); });
  (L.pick || []).forEach(p => { combos = combos.flatMap(o => p.opts.map(x => ({ ...o, [p.id]: x[0], ...x[3] }))); });
  (L.ctl || []).forEach(c => { combos = combos.flatMap(o => [o, { ...o, [c.id]: c.min }, { ...o, [c.id]: c.max }]); });
  const clean = (s, w) => assert(typeof s === "string" && s && !/NaN|undefined|Infinity|null|-\d/.test(s), m + " shows " + s + " at " + w), hit = new Set();
  for (const o of combos) {
    const V = { ...base, ...o }; (L.ctl || []).forEach(c => { if (c.free) c.free(V); clean(c.show(V[c.id], V), c.id); if (c.off) assert.strictEqual(typeof c.off(V), "boolean"); });
    const dur = typeof L.dur === "function" ? L.dur(V) : L.dur; assert(dur > 0.5 && dur < 30, m + " runs for " + dur + " s");
    for (let i = 0; i <= 10; i++) {
      const c = i / 10, w = JSON.stringify(V) + " " + c, r = L.read(c, V, spec.parts[i % spec.parts.length].id); tick(c, V); root.updateMatrixWorld(true); states++;
      root.traverse(x => assert(x.matrixWorld.elements.every(Number.isFinite), m + " loses a part at " + w));
      clean(L.now(c, V), w); r.eq.forEach(x => clean(x, w)); r.reads.forEach(x => { clean(x[0], w); clean(x[1], w); clean(x[2], w); });
      assert(r.reads.length && r.reads.length < 5 && r.note[0] && r.note[1], m + " says nothing at " + w);
      spots.forEach(([part, p, rig]) => {
        for (let g = rig; g; g = g.parent) if (!g.visible) return;
        const q = new THREE.Vector3(...p); if (rig) q.applyMatrix4(rig.matrixWorld); hit.add(part);
        q.toArray().forEach((v, k) => assert(Math.abs(v) <= spec.half[k] * 1.35 + 0.4, m + "." + part + " hotspot leaves the scene at " + w));
      });
    }
  }
  spec.parts.forEach(p => {
    assert(hit.has(p.id), m + "." + p.id + " can never be pointed at");
    /* the tour's own moment must show the part it talks about */
    if (p.cut !== undefined) { const V = { ...base }; for (const [k, v] of Object.entries(p.set || {})) { const c = (L.pick || []).find(x => x.id === k); V[k] = v; if (c) { assert(c.opts.some(x => x[0] === v), m + "." + p.id + " tour choice " + v); Object.assign(V, c.opts.find(x => x[0] === v)[3]); } else assert((L.ctl || []).some(x => x.id === k), m + "." + p.id + " tour sets unknown " + k); }
      tick(p.cut, V); assert(spots.some(([part, , rig]) => { if (part !== p.id) return false; for (let g = rig; g; g = g.parent) if (!g.visible) return false; return true; }), m + "." + p.id + " is hidden at its own tour stop"); }
  });
}

/* every book goes through the same text, tour and geometry checks */
/* named on the plates, but a space or a pattern rather than a body of its own */
const EMPTY = ["paren.gap", "muscle.band"];
const sizes = []; let texts = 0;
for (const book of BOOKS) {
const { MODELS, LABS, T } = EVCUT.books[book].data;

/* -------------------------------- text ----------------------------------- */
const deva = /[\u0900-\u097F]/, latin = /[A-Za-z]/;
/* Motion texts name the chapter's symbols and SI units */
const allowed = s => s.replace(/\b(DNA|ATP|ER|nm)\b/g, "").replace(book === "motion" ? /(^|[^A-Za-z])(cm|km|m|s|h|u|v|a|t|x|R|T|ut|at|as)(?![A-Za-z])/g : /$^/, "$1").replace(book === "motion" ? /(^|[^A-Za-z])(cm|km|m|s|h|u|v|a|t|x|R|T|ut|at|as)(?![A-Za-z])/g : /$^/, "$1");
const pair = (en, hi, where) => {
  assert(en && latin.test(en) && !deva.test(en), "English text wrong at " + where);
  assert(hi && deva.test(hi) && !latin.test(allowed(hi)), "Hindi text is not pure Devanagari at " + where + ": " + hi);
  assert(!/[\u0590-\u05FF\u0600-\u06FF]/.test(hi), "foreign script at " + where);
};
for (const [m, spec] of Object.entries(MODELS)) {
  pair(spec.label[0], spec.label[1], m + ".label"); pair(spec.intro[0], spec.intro[1], m + ".intro");
  assert(spec.stages || spec.live, m + " neither opens nor moves");
  (spec.stages || []).forEach((s, i) => { pair(s[1], s[2], m + ".stage"); assert(i ? s[0] > spec.stages[i - 1][0] : s[0] === 0, m + " stages out of order"); });
  const ids = spec.parts.map(p => p.id);
  assert.strictEqual(new Set(ids).size, ids.length, m + " has duplicate parts");
  for (const p of spec.parts) {
    pair(p.en, p.hi, m + "." + p.id); pair(p.d[0], p.d[1], m + "." + p.id + ".d"); pair(p.job[0], p.job[1], m + "." + p.id + ".job"); texts += 3;
    assert(p.cut >= p.at || spec.live && p.cut === undefined, m + "." + p.id + " is chosen at a cut where it is still hidden");
    if (p.sub) assert(ids.includes(p.sub), m + "." + p.id + " belongs to a missing part");
  }
}
if (book === "cell") {
  assert(!MODELS.a.parts.some(p => /wall|chloro|plasmo/.test(p.id)), "animal cell must have no wall, plasmodesmata or chloroplast");
  assert(!MODELS.b.parts.some(p => /nucleus|mito|chloro|golgi|rer|ser|lysosome/.test(p.id)), "bacterium must have no membrane-bound organelle");
  assert(!MODELS.p.parts.some(p => p.id === "lysosome"), "plant plate does not show lysosomes");
} else if (book === "tissues") {
  const has = (m, re) => MODELS[m].parts.some(p => re.test(p.id));
  assert(!has("scler", /nuc|chlp|vac|living/), "sclerenchyma cells are dead: no nucleus, plastid or vacuole");
  assert(has("collen", /^nuc$/) && has("paren", /^nuc$/), "parenchyma and collenchyma cells are living");
  assert(!has("shoot", /cap/) && has("root", /^rootcap$/), "only the root tip has a cap");
  assert(!has("flat", /goblet|villi/) && has("tall", /^villi$/), "microvilli belong to the columnar lining");
}
if (T) Object.keys(T).forEach(id => assert(Object.values(MODELS).some(x => x.parts.some(p => p.id === id)), "text " + id + " is not used by any model"));
Object.keys(MODELS).forEach(m => assert(Object.values(LABS).some(l => l.models.includes(m)), "no lab shows model " + m));
for (const [name, lab] of Object.entries(LABS)) {
  lab.models.forEach(m => assert(MODELS[m], name + " uses unknown model " + m));
  for (const [m, id] of Object.entries(typeof lab.start === "string" ? { [lab.models[0]]: lab.start } : lab.start || {})) assert(lab.models.includes(m) && MODELS[m].parts.some(p => p.id === id), name + " starts on a missing part");
}
/* a tour may name parts one of its cells lacks; it must still have three stops
   on the first cell, and every id must exist somewhere */
for (const [name, lab] of Object.entries(LABS)) for (const [m, ids] of Object.entries(lab.tour || {})) {
  ids.forEach(id => assert(Object.values(MODELS).some(x => x.parts.some(p => p.id === id)), name + " tour names unknown part " + id));
  if (m === lab.models[0]) assert(ids.every(id => MODELS[m].parts.some(p => p.id === id)) && ids.length >= 3, name + " tour is broken on its first cell");
}

/* ------------------------------ geometry --------------------------------- */
for (const [m, spec] of Object.entries(MODELS)) {
  const K = EVCUT.kit(), seen = new Set(), anchors = {}, shells = [], layers = [], ids = spec.parts.map(p => p.id), dirs = spec.dirs || ["front", "top", "side"];
  let tris = 0; const spots = [];
  const ok = (g, part) => {
    for (const n of ["position", "normal", "aO"]) assert(g.attributes[n].array.every(Number.isFinite), m + "." + part + " has a broken " + n);
    const N = g.attributes.normal.array; let flat = 0;
    for (let i = 0; i < N.length; i += 3) if (Math.hypot(N[i], N[i + 1], N[i + 2]) < 0.5) flat++;
    assert(flat < N.length / 3 * 0.03, m + "." + part + " has " + flat + " missing normals");
    tris += g.index.count / 3; seen.add(part);
  };
  const free = { value: 99 }, holes = [];
  const root = new THREE.Group(), mesh = (g, rig) => { const x = new THREE.Mesh(g, new THREE.MeshStandardMaterial()); (rig || root).add(x); return x; };
  const tick = spec.build({
    K, U: { dir: { value: new THREE.Vector3(0, 0, 1) }, free, none: free, gel: free, org: free, nuc: free, vac: free },
    body: (part, items, o, cast, rig) => { assert(items.length, m + "." + part + " has an empty body"); const g = K.merge(items); ok(g, part); if (o && o.back) seen.add(o.back); return mesh(g, rig); },
    rig: parent => { const g = new THREE.Group(); (parent || root).add(g); return g; },
    reshape(x, items) { x.geometry = K.merge(items); for (const n of ["position", "normal"]) assert(x.geometry.attributes[n].array.every(Number.isFinite), m + " redraws a broken " + n); },
    text(str, o, rig) { const x = mesh(new THREE.PlaneGeometry(1, 1), rig); x.write = q => assert(q !== "" && !/NaN|undefined|Infinity/.test(q), m + " writes " + q); x.write(str); return x; },
    shell(part, R0, R1, o) {
      ok(K.merge([{ g: K.radial(R0, o.nu || 96, o.nv || 34) }].concat(R1 ? [{ g: K.radial(R1, 72, 26, true) }] : [])), part);
      if (R1) for (let i = 0; i < 400; i++) { const d = K.dir((i * 0.618) % 1, (i + 0.5) / 400); assert(R0(...d) > R1(...d), m + "." + part + " is inside out"); }
      const prev = shells[shells.length - 1];
      if (prev && prev.R1) for (let i = 0; i < 400; i++) { const d = K.dir((i * 0.618) % 1, (i + 0.5) / 400); assert(prev.R1(...d) >= R0(...d) - 1e-6, m + "." + part + " pokes through " + prev.part); }
      shells.push({ part, R0, R1 });
    },
    hole: (...h) => holes.push(h), free: () => true, shellPlane: () => free,
    /* flat layers of a tissue block: they must finish opening on the slider */
    layer(o) { assert((o.from || 0) < (o.until || 0.62) && (o.until || 0.62) <= 1, m + " has a layer that never opens"); layers.push(o); return { value: 99, clip: { constant: 99, normal: new THREE.Vector3() }, deep: free }; },
    whole: free, skin: () => new THREE.MeshBasicMaterial(),
    anchor(part, p, rig) { spots.push([part, p, rig]); assert(p && p.length === 3 && p.every(Number.isFinite), m + "." + part + " anchor broken"); assert(ids.includes(part), m + " anchors an unlisted part " + part); if (!anchors[part]) anchors[part] = p; },
    anchorAt(dir, part, p, lo, hi) { assert(["top", "side"].includes(dir) && dirs.includes(dir), m + "." + part + " is placed on a cut the model does not offer"); assert(p.length === 3 && p.every(Number.isFinite) && ids.includes(part) && !(lo >= hi), m + "." + part + " " + dir + " anchor broken"); }
  });
  if (shells.length) assert(shells.length >= 2 && !shells[shells.length - 1].R1, m + " needs a solid cytoplasm as its last shell");
  else assert(layers.length || spec.live, m + " has nothing that opens or moves");
  if (spec.live) runLive(m, spec, tick, root, spots);
  else assert(!tick, m + " moves without controls");
  /* a hotspot outside the block would float beside the model */
  if (!spec.live) for (const [id, p] of Object.entries(anchors)) p.forEach((v, i) => assert(Math.abs(v) <= spec.half[i] * 1.35 + 0.25, m + "." + id + " hotspot lies outside the model"));
  assert(holes.length <= 16, m + " has more openings than the shader holds");
  for (const p of spec.parts) { assert(seen.has(p.id) || EMPTY.includes(m + "." + p.id), m + "." + p.id + " has no geometry"); assert(anchors[p.id] || p.rim !== undefined, m + "." + p.id + " has no hotspot"); }
  assert(tris < 190000, m + " is too heavy for phones: " + tris + " triangles");
  sizes.push(m + " " + Math.round(tris / 1000) + "k");
}
}
console.log("cutaway3d: " + wired + " labs wired, " + texts + " bilingual texts, geometry " + sizes.join(" / ") + " triangles PASS");

/* the numbers the chapter gives must be the numbers the models show */
{
  const M = EVCUT.books.motion.data.MODELS, all = [];
  const at = (m, c, V, want) => { const L = M[m].live, B = {}; (L.pick || []).forEach(p => { const v = V[p.id] === undefined ? p.value : V[p.id]; B[p.id] = v; Object.assign(B, p.opts.find(o => o[0] === v)[3]); }); (L.ctl || []).forEach(x => { if (!(x.id in B)) B[x.id] = x.value; }); Object.assign(B, V); const r = L.read(c, B), got = r.reads.map(x => x[0]).concat(r.eq, r.note[0]).join(" | "); want.forEach(w => assert(got.includes(w), m + " should show " + w + ", shows " + got)); all.push(m); };
  at("train", 0.5, { see: "t" }, ["+2.0 m/s", "0.0 m/s", "at rest"]); at("train", 0.5, { see: "p", v: 1, w: -1 }, ["at rest"]);
  at("path", 1, { way: "2" }, ["0 m", "displacement is zero"]);
  at("race", 1, {}, ["5.0 m/s", "4.0 m/s", "3.0 m/s", "20.0 m ÷ 4.0 s"]);
  at("pool", 1, {}, ["50 m", "1.0 m/s", "0.00 m/s", "average velocity is zero"]); /* Sarang: 50 m in 50 s */
  at("bus", 1, { go: "up" }, ["15.0 m/s", "+0.5 m/s²", "125.0 m"]); at("bus", 1, { go: "stop" }, ["0.0 m/s", "\u22123.0 m/s²", "37.5 m"]);
  at("fall", 1, {}, ["29.4 m/s", "44.1 m", "9.8 m/s²"]);
  at("xt", 0.5, { go: "rest" }, ["10.0 m", "0.0 m/s"]); at("xt", 1, { go: "steady" }, ["40.0 m", "4.0 m/s"]);
  at("vt", 1, { go: "up" }, ["75.0 m", "+0.5 m/s²"]); at("vt", 1, { go: "flat" }, ["100.0 m", "0.0 m/s²"]);
  at("eq", 1, { go: "up" }, ["50.0 m", "+25.0 m", "75.0 m"]); at("eq", 1, { go: "stop" }, ["28.1 m", "3.75 s"]); at("eq", 1, { go: "stop", u: 30 }, ["112.5 m"]);
  at("ring", 1, { do: "keep" }, ["62.8 cm", "0.0 cm", "displacement is zero"]); at("ring", 1, { do: "lift" }, ["tangent"]);
  at("whirl", 0.5, {}, ["3.1 s", "2.0 m/s", "2.0 m"]);
  assert.deepStrictEqual([...new Set(all)].sort(), Object.keys(M).sort(), "a motion model has no number check");
}
console.log("cutaway3d: motion models checked in " + states + " moments against the chapter's numbers PASS");

/* ------------------------------- browser --------------------------------- */
let playwright;
try { playwright = require("playwright"); } catch (_) {}
if (!playwright) {
  if (process.env.QA_REQUIRE_BROWSER === "1") { console.error("FAIL cutaway3d browser: playwright not installed"); process.exit(1); }
  console.log("SKIP cutaway3d browser part: playwright not installed");
  process.exit(0);
}
(async () => {
  const browser = await playwright.chromium.launch({
    ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
  });
  const page = await browser.newPage({ viewport: { width: 700, height: 460 } }), errors = [], asked = [];
  page.on("request", r => { const f = r.url().match(/assets\/3d\/(\w+)\.js/); if (f) asked.push(f[1]); });
  page.on("pageerror", e => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" }); /* no easing: states settle at once */
  await page.goto(process.env.QA_BASE || "file://" + path.join(ROOT, "index.html"), { waitUntil: "load" });
  const until = (f, a, what) => page.waitForFunction(f, a, { timeout: 90000, polling: 250 }).catch(() => { throw new Error("timed out: " + what); });
  const click = s => page.evaluate(q => document.querySelector(q).click(), s);
  const title = () => page.evaluate(() => [...document.querySelectorAll(".cut-card strong")].map(x => x.textContent).join("|"));
  const open = async (id, lang, what) => {
    await page.evaluate(([i, l]) => { EV.lang = l; EVSIMS.open(i); }, [id, lang]);
    await until(() => document.querySelector(".cut-wrap .cut-slide input"), null, what || id + " opens as a 3D model");
  };
  assert.deepStrictEqual(asked, [], "a 3D file is requested before Try it is pressed");
  for (const [lang, want] of [["en", "Cell wall"], ["hi", "कोशिका भित्ति"], ["both", "Cell wall|कोशिका भित्ति"]]) {
    await open("c9_cell_2_9", lang);
    assert.deepStrictEqual(asked, ["engine", "cell"], "only the engine and this chapter's models load, and only once");
    assert.strictEqual(await title(), want, lang + " title");
    if (lang !== "both") await page.evaluate(() => EVSIMS.close());
  }
  await until(() => document.querySelector(".cut-slide input").value === "90" && document.querySelectorAll(".cut-dot:not([hidden])").length > 9, null, "opening view");
  await click('.cut-dot[data-cut-part="golgi"]');
  assert.strictEqual(await title(), "Golgi apparatus|गॉल्जीकाय");
  await click('[data-cut-tool="reset"]');
  assert.strictEqual(await title(), "", "reset clears the choice");
  await page.evaluate(() => { const s = document.querySelector(".cut-slide input"); s.value = 0; s.dispatchEvent(new Event("input", { bubbles: true })); });
  await until(() => document.querySelectorAll(".cut-dot:not([hidden])").length <= 2, null, "closed cell hides inner hotspots");
  await click('[data-cut-tour="start"]');
  const n = EVCUT.books.cell.data.MODELS.p.parts.length;
  for (let i = 1; i <= n; i++) {
    assert((await page.evaluate(() => document.querySelector(".cut-prog span").textContent)).startsWith("Step " + i + " of " + n));
    await click('[data-cut-tour="next"]');
  }
  assert(await page.evaluate(() => !!document.querySelector('[data-cut-tour="start"]')), "tour ends back at the overview");
  await click('[data-cut-dir="top"]'); await click('[data-cut-dir="side"]'); await click('[data-cut-model="a"]');
  assert(await page.evaluate(() => !document.querySelector('[data-cut-part="wall"]')), "animal cell lists a wall");
  await page.evaluate(() => document.querySelector(".cut-view canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
  await until(() => document.querySelector(".simmodal .sim-canvas") && !document.querySelector(".cut-wrap"), null, "flat lab after GPU loss");
  await page.evaluate(() => EVSIMS.close());
  assert(await page.evaluate(() => !document.querySelector(".simmodal")));
  /* Tissues: model switcher, per-model starting part, and the flow experiment behind the 3D model */
  await open("c9_tissues_3_14", "en");
  await click('[data-cut-model="stem"]');
  assert.strictEqual(await title(), "Phloem", "the stem opens on the lab's own tissue");
  await click(".cut-swap");
  assert(await page.evaluate(() => !document.querySelector(".cut-wrap") && !!document.querySelector(".simmodal .sim-canvas")), "flow experiment opens");
  await click(".cut-swap");
  await until(() => document.querySelector(".cut-wrap"), null, "3D model comes back");
  await page.evaluate(() => EVSIMS.close());
  await open("c9_tissues_3_16_blood", "hi");
  await until(() => document.querySelectorAll(".cut-dot:not([hidden])").length === 6, null, "all blood hotspots");
  await click('.cut-dot[data-cut-part="platelet"]');
  assert.strictEqual(await title(), "प्लेटलेट");
  await page.evaluate(() => EVSIMS.close());
  /* Motion: a moving model with controls, its tour, both models of a lab, and play */
  const readout = () => page.evaluate(() => document.querySelector(".cut-reads").textContent), set = (q, v) => page.evaluate(([a, b]) => { const s = document.querySelector(a); s.value = b; s.dispatchEvent(new Event("input", { bubbles: true })); }, [q, v]);
  for (const id of Object.keys(WANT.motion)) {
    await open("c9_" + id, "en");
    await until(() => document.querySelectorAll(".cut-dot:not([hidden])").length > 2, null, id + " hotspots");
    const over = await page.evaluate(() => document.querySelector(".cut-reads").scrollWidth > document.querySelector(".cut-view").clientWidth);
    assert(!over, id + " read-outs run out of the view");
    for (;;) { const more = await page.evaluate(() => { const b = document.querySelector('[data-cut-tour="start"],[data-cut-tour="next"]'); b.click(); return !!document.querySelector('[data-cut-tour="next"]'); }); assert(!/NaN|undefined/.test(await readout()), id + " tour read-out"); if (!more) break;
      assert(await page.evaluate(() => { const c = document.querySelector(".cut-card h3").getBoundingClientRect(), r = document.querySelector(".cut-panel").getBoundingClientRect(); return c.top >= r.top - 1 && c.bottom <= r.bottom + 1; }), id + " tour text is out of sight"); }
    for (const d of ["top", "side"]) { await click('[data-cut-dir="' + d + '"]'); await until(() => document.querySelectorAll(".cut-dot:not([hidden])").length > 2, null, id + " hotspots from the " + d); }
    await click(".cut-swap"); assert(await page.evaluate(() => !document.querySelector(".cut-wrap") && !!document.querySelector(".simmodal .sim-canvas,.simmodal canvas,.simmodal svg")), id + " flat experiment");
    await page.evaluate(() => EVSIMS.close());
  }
  await open("c9_motion_4_7", "en");
  await click('[data-live="go"][data-v="flat"]'); await set(".cut-slide input", 100);
  assert((await readout()).includes("100.0 m"), "flat velocity line gives 100 m");
  await click('[data-cut-dir="top"]'); assert((await readout()).includes("100.0 m"), "changing the view must not change the time");
  await set('[data-live="v"]', 0); assert((await readout()).includes("50.0 m"), "a control changes the read-out");
  await page.evaluate(() => EVSIMS.close());
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open("c9_motion_4_5", "en"); await click('[data-cut-model="fall"]');
  await until(() => document.querySelector(".cut-reads").textContent.includes("44.1 m") && document.querySelector(".cut-play").textContent.includes("Again"), null, "the ball reaches the ground");
  assert.deepStrictEqual(asked, ["engine", "cell", "tissues", "motion"], "each model file is requested once");
  await page.evaluate(() => EVSIMS.close());
  /* a model file that does not arrive: the flat lab with a note, and a second try */
  const weak = await browser.newPage({ viewport: { width: 700, height: 460 } }); weak.on("pageerror", e => errors.push(e.message));
  await weak.emulateMedia({ reducedMotion: "reduce" }); await weak.route(/assets\/3d\/motion/, r => r.abort());
  await weak.goto(process.env.QA_BASE || "file://" + path.join(ROOT, "index.html"), { waitUntil: "load" });
  await weak.evaluate(() => EVSIMS.open("c9_motion_4_7"));
  await weak.waitForFunction(() => document.querySelector(".simmodal .sim-hint[role=status]") && document.querySelector(".cut-swap") && !document.querySelector(".cut-wrap"), null, { timeout: 60000 }).catch(() => { throw new Error("no flat lab when the 3D file is missing"); });
  await weak.unroute(/assets\/3d\/motion/); await weak.click(".cut-swap");
  await weak.waitForFunction(() => document.querySelector(".cut-wrap"), null, { timeout: 60000 }).catch(() => { throw new Error("the second try does not open the 3D model"); });
  assert.deepStrictEqual(errors, [], "page errors");
  await browser.close();
  console.log("cutaway3d browser: languages, hotspots, slider, tour, directions, GPU-loss fallback, tissue models and flow swap, on-demand files, moving models, missing-file fallback PASS");
})().catch(e => { console.error("FAIL cutaway3d browser: " + e.message); process.exit(1); });
