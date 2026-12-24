#!/usr/bin/env node
/* Cutaway 3D bench (src/cutaway3d.js) and its model books: the Cell chapter
 * (src/cutaway_cell.js) and the Tissues chapter (src/cutaway_tissues.js).
 * Node part, always runs: compressed bundles and their CSP hashes, bilingual
 * text, tours, registry wiring, and every model built with the vendored
 * three.js and checked for broken geometry.
 * Browser part, skipped without playwright: opens the labs in the built page and
 * drives the slider, hotspots, tour, camera and the flat fallback. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const zlib = require("zlib");
const crypto = require("crypto");
const assert = require("assert");
const ROOT = path.resolve(__dirname, "..");
const read = p => fs.readFileSync(path.join(ROOT, p), "utf8");
const html = read("index.html"), sims = read("src/sims.js");
const BOOKS = ["cell", "tissues"];

/* ------------------------------- bundles -------------------------------- */
/* the page carries each file compressed; the script it unpacks to must be the
   one whose hash the CSP allows, and must be the current source */
const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)[1], shipped = {};
for (const k of ["engine", ...BOOKS]) {
  const tag = html.match(new RegExp('<script type="application/json" id="ev-cut-' + k + '">([^<]+)</script>'));
  assert(tag, "cutaway bundle " + k + " missing from index.html; rebuild");
  shipped[k] = zlib.inflateSync(Buffer.from(JSON.parse(tag[1]), "base64")).toString("utf8");
  assert(csp.includes("sha256-" + crypto.createHash("sha256").update(shipped[k], "utf8").digest("base64")), "CSP does not allow the unpacked " + k + " bundle");
}
const load = files => {
  const box = vm.createContext({ console, Math, performance, setTimeout, clearTimeout, self: {}, document: { createElementNS: () => ({ style: {} }) } });
  vm.runInContext(read("vendor/three.min.js") + "\n;this.THREE=THREE;", box);
  files.forEach(f => vm.runInContext(f, box)); vm.runInContext("this.EVCUT=EVCUT;", box);
  return box;
};
const { THREE, EVCUT } = load([read("src/cutaway3d.js"), ...BOOKS.map(k => read("src/cutaway_" + k + ".js"))]);
const built = load([shipped.engine, ...BOOKS.map(k => shipped[k])]).EVCUT;
for (const k of BOOKS) assert.strictEqual(JSON.stringify(built.books[k].data), JSON.stringify(EVCUT.books[k].data), "index.html holds an older " + k + " book; rebuild");

/* ------------------------------- wiring --------------------------------- */
const WANT = {
  cell: { cell_2_6: "cells", cell_2_8: "animal", cell_2_9: "plant", cell_2_10: "prokaryote", cell_2_12: "wall", cell_2_13: "nucleus", cell_2_14: "energy", cell_2_15: "ship", tissues_3_2_plant_vs_animal_tissues: "firm" },
  tissues: { tissues_3_4: "meristem", tissues_3_9_parenchyma: "parenchyma", tissues_3_10_collenchyma: "collenchyma", tissues_3_11_sclerenchyma: "sclerenchyma", tissues_3_13: "xylem", tissues_3_14: "phloem", tissues_3_15: "epithelium", tissues_3_16_blood: "blood", tissues_3_19_skeletal_muscle: "muscle", tissues_3_22: "nerve" }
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

/* every book goes through the same text, tour and geometry checks */
/* named on the plates, but a space or a pattern rather than a body of its own */
const EMPTY = ["paren.gap", "muscle.band"];
const sizes = []; let texts = 0;
for (const book of BOOKS) {
const { MODELS, LABS, T } = EVCUT.books[book].data;

/* -------------------------------- text ----------------------------------- */
const deva = /[\u0900-\u097F]/, latin = /[A-Za-z]/;
const allowed = s => s.replace(/\b(DNA|ATP|ER|nm)\b/g, "");
const pair = (en, hi, where) => {
  assert(en && latin.test(en) && !deva.test(en), "English text wrong at " + where);
  assert(hi && deva.test(hi) && !latin.test(allowed(hi)), "Hindi text is not pure Devanagari at " + where + ": " + hi);
  assert(!/[\u0590-\u05FF\u0600-\u06FF]/.test(hi), "foreign script at " + where);
};
for (const [m, spec] of Object.entries(MODELS)) {
  pair(spec.label[0], spec.label[1], m + ".label"); pair(spec.intro[0], spec.intro[1], m + ".intro");
  spec.stages.forEach((s, i) => { pair(s[1], s[2], m + ".stage"); assert(i ? s[0] > spec.stages[i - 1][0] : s[0] === 0, m + " stages out of order"); });
  const ids = spec.parts.map(p => p.id);
  assert.strictEqual(new Set(ids).size, ids.length, m + " has duplicate parts");
  for (const p of spec.parts) {
    pair(p.en, p.hi, m + "." + p.id); pair(p.d[0], p.d[1], m + "." + p.id + ".d"); pair(p.job[0], p.job[1], m + "." + p.id + ".job"); texts += 3;
    assert(p.cut >= p.at, m + "." + p.id + " is chosen at a cut where it is still hidden");
    if (p.sub) assert(ids.includes(p.sub), m + "." + p.id + " belongs to a missing part");
  }
}
if (book === "cell") {
  assert(!MODELS.a.parts.some(p => /wall|chloro|plasmo/.test(p.id)), "animal cell must have no wall, plasmodesmata or chloroplast");
  assert(!MODELS.b.parts.some(p => /nucleus|mito|chloro|golgi|rer|ser|lysosome/.test(p.id)), "bacterium must have no membrane-bound organelle");
  assert(!MODELS.p.parts.some(p => p.id === "lysosome"), "plant plate does not show lysosomes");
} else {
  const has = (m, re) => MODELS[m].parts.some(p => re.test(p.id));
  assert(!has("scler", /nuc|chlp|vac|living/), "sclerenchyma cells are dead: no nucleus, plastid or vacuole");
  assert(has("collen", /^nuc$/) && has("paren", /^nuc$/), "parenchyma and collenchyma cells are living");
  assert(!has("shoot", /cap/) && has("root", /^rootcap$/), "only the root tip has a cap");
  assert(!has("flat", /goblet|villi/) && has("tall", /^villi$/), "microvilli belong to the columnar lining");
  Object.keys(T).forEach(id => assert(Object.values(MODELS).some(x => x.parts.some(p => p.id === id)), "text " + id + " is not used by any model"));
}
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
  let tris = 0;
  const ok = (g, part) => {
    for (const n of ["position", "normal", "aO"]) assert(g.attributes[n].array.every(Number.isFinite), m + "." + part + " has a broken " + n);
    const N = g.attributes.normal.array; let flat = 0;
    for (let i = 0; i < N.length; i += 3) if (Math.hypot(N[i], N[i + 1], N[i + 2]) < 0.5) flat++;
    assert(flat < N.length / 3 * 0.03, m + "." + part + " has " + flat + " missing normals");
    tris += g.index.count / 3; seen.add(part);
  };
  const free = { value: 99 }, holes = [];
  spec.build({
    K, U: { dir: { value: new THREE.Vector3(0, 0, 1) }, free, none: free, gel: free, org: free, nuc: free, vac: free },
    body: (part, items, o) => { assert(items.length, m + "." + part + " has an empty body"); ok(K.merge(items), part); if (o && o.back) seen.add(o.back); },
    shell(part, R0, R1, o) {
      ok(K.merge([{ g: K.radial(R0, o.nu || 96, o.nv || 34) }].concat(R1 ? [{ g: K.radial(R1, 72, 26, true) }] : [])), part);
      if (R1) for (let i = 0; i < 400; i++) { const d = K.dir((i * 0.618) % 1, (i + 0.5) / 400); assert(R0(...d) > R1(...d), m + "." + part + " is inside out"); }
      const prev = shells[shells.length - 1];
      if (prev && prev.R1) for (let i = 0; i < 400; i++) { const d = K.dir((i * 0.618) % 1, (i + 0.5) / 400); assert(prev.R1(...d) >= R0(...d) - 1e-6, m + "." + part + " pokes through " + prev.part); }
      shells.push({ part, R0, R1 });
    },
    hole: (...h) => holes.push(h), free: () => true, shellPlane: () => free,
    /* flat layers of a tissue block: they must finish opening on the slider */
    layer(o) { assert((o.from || 0) < (o.until || 0.62) && (o.until || 0.62) <= 1, m + " has a layer that never opens"); layers.push(o); return { value: 99, clip: null, deep: free }; },
    whole: free, skin: () => new THREE.MeshBasicMaterial(),
    anchor(part, p) { assert(p && p.length === 3 && p.every(Number.isFinite), m + "." + part + " anchor broken"); assert(ids.includes(part), m + " anchors an unlisted part " + part); if (!anchors[part]) anchors[part] = p; },
    anchorAt(dir, part, p, lo, hi) { assert(["top", "side"].includes(dir) && dirs.includes(dir), m + "." + part + " is placed on a cut the model does not offer"); assert(p.length === 3 && p.every(Number.isFinite) && ids.includes(part) && !(lo >= hi), m + "." + part + " " + dir + " anchor broken"); }
  });
  if (shells.length) assert(shells.length >= 2 && !shells[shells.length - 1].R1, m + " needs a solid cytoplasm as its last shell");
  else assert(layers.length, m + " has nothing that opens");
  /* a hotspot outside the block would float beside the model */
  for (const [id, p] of Object.entries(anchors)) p.forEach((v, i) => assert(Math.abs(v) <= spec.half[i] * 1.35 + 0.25, m + "." + id + " hotspot lies outside the model"));
  assert(holes.length <= 16, m + " has more openings than the shader holds");
  for (const p of spec.parts) { assert(seen.has(p.id) || EMPTY.includes(m + "." + p.id), m + "." + p.id + " has no geometry"); assert(anchors[p.id] || p.rim !== undefined, m + "." + p.id + " has no hotspot"); }
  assert(tris < 190000, m + " is too heavy for phones: " + tris + " triangles");
  sizes.push(m + " " + Math.round(tris / 1000) + "k");
}
}
console.log("cutaway3d: " + wired + " Cell and Tissues labs wired, " + texts + " bilingual texts, geometry " + sizes.join(" / ") + " triangles PASS");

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
  const page = await browser.newPage({ viewport: { width: 700, height: 460 } }), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" }); /* no easing: states settle at once */
  await page.goto(process.env.QA_BASE || "file://" + path.join(ROOT, "index.html"), { waitUntil: "load" });
  const until = (f, a, what) => page.waitForFunction(f, a, { timeout: 90000, polling: 250 }).catch(() => { throw new Error("timed out: " + what); });
  const click = s => page.evaluate(q => document.querySelector(q).click(), s);
  const title = () => page.evaluate(() => [...document.querySelectorAll(".cut-card strong")].map(x => x.textContent).join("|"));
  for (const [lang, want] of [["en", "Cell wall"], ["hi", "कोशिका भित्ति"], ["both", "Cell wall|कोशिका भित्ति"]]) {
    await page.evaluate(l => { EV.lang = l; EVSIMS.open("c9_cell_2_9"); }, lang);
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
  await page.evaluate(() => { EV.lang = "en"; EVSIMS.open("c9_tissues_3_14"); });
  assert(await page.evaluate(() => !!document.querySelector(".cut-wrap")), "phloem opens as a 3D model");
  await click('[data-cut-model="stem"]');
  assert.strictEqual(await title(), "Phloem", "the stem opens on the lab's own tissue");
  await click(".cut-swap");
  assert(await page.evaluate(() => !document.querySelector(".cut-wrap") && !!document.querySelector(".simmodal .sim-canvas")), "flow experiment opens");
  await click(".cut-swap");
  assert(await page.evaluate(() => !!document.querySelector(".cut-wrap")), "3D model comes back");
  await page.evaluate(() => { EVSIMS.close(); EV.lang = "hi"; EVSIMS.open("c9_tissues_3_16_blood"); });
  await until(() => document.querySelectorAll(".cut-dot:not([hidden])").length === 6, null, "all blood hotspots");
  await click('.cut-dot[data-cut-part="platelet"]');
  assert.strictEqual(await title(), "प्लेटलेट");
  await page.evaluate(() => EVSIMS.close());
  assert.deepStrictEqual(errors, [], "page errors");
  await browser.close();
  console.log("cutaway3d browser: languages, hotspots, slider, tour, directions, GPU-loss fallback, tissue models and flow swap PASS");
})().catch(e => { console.error("FAIL cutaway3d browser: " + e.message); process.exit(1); });
