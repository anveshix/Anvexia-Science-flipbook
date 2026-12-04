#!/usr/bin/env node
/* Rewrite an authored chapter pack from runtime truth (page titles win).

   Usage: node tools/rewrite_pack_content.js c10_carbon

   For chapter <id> (c10_carbon | c10_light) this:
     1. loads spec.js + chapters_generated.js + src/<chapter>_chapter.js in a vm,
     2. rewrites authoring/packs/<id>.json:
        - sections[].title_en/hi      <- spread page titles
        - 3d_blocks title + part labels <- spread page titles / vocab terms
        - bilingual_captions          <- vocab terms + vocab definitions
        - quiz                        <- CHAPTER quiz arrays (real whys),
                                         leading "N. " stripped
     3. rewrites the <PREFIX>_SECTIONS const in the chapter source so the
        section navigator shows the same page titles.

   Pack JSON stays compact single-line + trailing newline, like its siblings. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const id = process.argv[2];
if (!id) {
  console.error("usage: node tools/rewrite_pack_content.js <chapter_id>");
  process.exit(2);
}
const m = /^c10_(.+)$/.exec(id);
if (!m) {
  console.error("expected a c10_* chapter, got: " + id);
  process.exit(2);
}
const PREFIX = m[1].toUpperCase();                       // CARBON | LIGHT
const chapterFile = `src/${m[1]}_chapter.js`;

/* ---------------------------------------------------------------- load vm */
const ctx = {
  console, Math, JSON, String, Number, Array, Object, Boolean,
  parseFloat, parseInt, isFinite, isNaN,
};
ctx.window = ctx;
ctx.globalThis = ctx;
vm.createContext(ctx);
// No CHAPTER_PACKS stub: src/light_chapter.js declares it (carbon + light
// entries) and chapters_generated.js assigns the rest into it, so load order
// mirrors build.py — spec, carbon, light, generated.
vm.runInContext(
  "var QZP = function(){ return []; };" +
  "var WY = function(x){ return x; }; var FX = {};" +
  "var BI = function(a){ return a; };", ctx);
const loadList = ["src/spec.js", "src/carbon_chapter.js", "src/light_chapter.js", "src/chapters_generated.js"];
if (!loadList.includes(chapterFile)) loadList.push(chapterFile);
for (const f of loadList) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f });
}
const grab = (expr) => JSON.parse(vm.runInContext("JSON.stringify(" + expr + ")", ctx));
const spreads = grab(`WORLDS[${JSON.stringify(id)}]`);
const sectionsConst = grab(`${PREFIX}_SECTIONS`);
const quizEn = grab(`${PREFIX}_QUIZ`);
const quizHi = grab(`${PREFIX}_QUIZ_HI`);
if (!Array.isArray(spreads) || !spreads.length) throw new Error("no spreads for " + id);
if (!Array.isArray(sectionsConst) || !sectionsConst.length) throw new Error("no " + PREFIX + "_SECTIONS");
if (quizEn.length !== quizHi.length) throw new Error("quiz en/hi length mismatch");
for (let i = 0; i < quizEn.length; i++) {
  if (quizEn[i].a !== quizHi[i].a) throw new Error("quiz answer index mismatch at " + i);
  if (quizEn[i].options.length !== quizHi[i].options.length) throw new Error("quiz options mismatch at " + i);
}
const bySection = new Map(spreads.map((s) => [s.section, s]));

/* ------------------------------------------------------------- rewrite pack */
const packPath = path.join(ROOT, "authoring", "packs", id + ".json");
const pack = JSON.parse(fs.readFileSync(packPath, "utf8"));

for (const sec of pack.sections) {
  const sp = bySection.get(sec.id);
  if (!sp) throw new Error(`pack section ${sec.id} has no runtime spread`);
  sec.title_en = sp.title;
  sec.title_hi = sp.titleHi;
}

const captions = {};
for (const b of pack["3d_blocks"]) {
  const sp = spreads[b.spread];
  if (!sp) throw new Error(`block ${b.id} spread ${b.spread} out of range`);
  b.title_en = sp.title;
  b.title_hi = sp.titleHi;
  if (b.spec) {
    b.spec.title_en = sp.title;
    b.spec.title_hi = sp.titleHi;
  }
  const vocab = sp.vocab || [];
  const vocabHi = sp.vocabHi || [];
  (b.spec && b.spec.parts ? b.spec.parts : []).forEach((p, j) => {
    const term = vocab[j];
    const termHi = vocabHi[j];
    if (term) {
      p.label_en = term[0];
      p.label_hi = termHi ? termHi[0] : term[0];
    }
    captions[p.id] = {
      title_en: p.label_en,
      title_hi: p.label_hi,
      definition_en: term ? term[1] : sp.concept,
      definition_hi: termHi ? termHi[1] : (sp.conceptHi || sp.concept),
    };
  });
}
pack.bilingual_captions = captions;

pack.quiz = quizEn.map((q, i) => ({
  id: "q_" + i,
  q_en: q.q.replace(/^\d+\.\s*/, ""),
  q_hi: quizHi[i].q.replace(/^\d+\.\s*/, ""),
  options_en: q.options,
  options_hi: quizHi[i].options,
  a: q.a,
  why_en: q.why,
  why_hi: quizHi[i].why,
}));

fs.writeFileSync(packPath, JSON.stringify(pack) + "\n", "utf8");

/* ------------------------------------------------- rewrite SECTIONS const */
const srcPath = path.join(ROOT, chapterFile);
let src = fs.readFileSync(srcPath, "utf8");
const rebuilt = sectionsConst.map((s, i) => {
  const sp = spreads[s.spread];
  if (!sp) throw new Error(`SECTIONS[${i}] spread ${s.spread} out of range`);
  const comma = i < sectionsConst.length - 1 ? "," : "";
  return `  { id: ${JSON.stringify(s.id)}, en: ${JSON.stringify(sp.title)},` +
    ` hi: ${JSON.stringify(sp.titleHi)}, spread: ${s.spread},` +
    ` color: ${JSON.stringify(s.color)} }${comma}`;
});
const constName = `${PREFIX}_SECTIONS`;
const re = new RegExp(`const ${constName} = \\[[\\s\\S]*?\\n\\];`);
if (!re.test(src)) throw new Error(`const ${constName} not found in ${chapterFile}`);
src = src.replace(re, `const ${constName} = [\n${rebuilt.join("\n")}\n];`);
fs.writeFileSync(srcPath, src, "utf8");

console.log(`rewrite_pack_content(${id}): sections=${pack.sections.length}` +
  ` blocks=${pack["3d_blocks"].length} captions=${Object.keys(captions).length}` +
  ` quiz=${pack.quiz.length}`);
console.log(`  sample section: ${pack.sections[0].title_en}`);
console.log(`  sample quiz: ${pack.quiz[0].q_en}`);
console.log(`  sample caption: ${Object.values(captions)[0].title_en} — ${Object.values(captions)[0].definition_en}`);
