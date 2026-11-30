#!/usr/bin/env node
/**
 * qa/flipbook_layout.js — the 2D flipbook must never overflow or clip text.
 * Opens every section of every chapter on the tightest landscape screen
 * (1280x720) and a chapter sample on a phone (390x844), then checks the
 * visible pages: excess content must be scrollable and reachable; no option,
 * term or label is clipped, and no formula falls back to a Temml parse error.
 * Needs the local server (npm start) and Playwright; skips if unavailable.
 */
const base = process.env.QA_BASE || "http://127.0.0.1:8080/";
let playwright = null;
try { playwright = require("playwright"); } catch (_) {}
if (!playwright) {
  if (process.env.QA_REQUIRE_BROWSER === "1") { console.error("FAIL flipbook_layout: playwright not installed"); process.exit(1); }
  console.log("SKIP flipbook_layout: playwright not installed"); process.exit(0);
}

const audit = () => {
  const out = [];
  const pages = [...document.querySelectorAll("#svFlipBook .stf__item")].filter(e => getComputedStyle(e).display !== "none");
  pages.forEach(pg => {
    const inner = pg.querySelector(".svf-page-inner");
    if (inner && inner.scrollWidth > inner.clientWidth + 2)
      out.push("horizontal overflow " + inner.scrollWidth + " in " + inner.clientWidth);
    if (inner && inner.scrollHeight > inner.clientHeight + 2) {
      if (!inner.classList.contains("svf-scrollable") || getComputedStyle(inner).overflowY !== "auto" || inner.tabIndex !== 0 || inner.getAttribute("role") !== "region" || !inner.getAttribute("aria-label")) {
        out.push("vertical overflow without accessible scroll " + inner.scrollHeight + " in " + inner.clientHeight);
      } else {
        const previous = inner.scrollTop;
        inner.scrollTop = inner.scrollHeight;
        const last = inner.lastElementChild;
        if (!inner.scrollTop || (last && last.getBoundingClientRect().bottom > inner.getBoundingClientRect().bottom + 2)) out.push("scroll content unreachable");
        inner.scrollTop = previous;
      }
    }
    pg.querySelectorAll(".svf-qopt,.svf-qstem,.svf-qwhy,.svf-caption,.svf-points li,.ev-key-item,.ev-label-pin").forEach(el => {
      if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2) out.push("clipped " + el.className.split(" ")[0] + ": " + el.textContent.trim().slice(0, 40));
    });
    if (/ParseError/.test(pg.textContent)) out.push("formula ParseError");
    /* a page that prints a figure study must not print the shorter figure note
       underneath it: two paragraphs saying the same thing is not a textbook */
    const study = pg.querySelector(".svf-figstudy");
    const note = pg.querySelector(".svf-fignote");
    if (study && !study.hidden && study.textContent.trim()) {
      if (!study.querySelector(".svf-study-en") && !study.querySelector(".svf-study-body"))
        out.push("figure study mounted without text");
      if (note && getComputedStyle(note).display !== "none")
        out.push("figure study and figure note printed together");
    }
  });
  return out;
};

(async () => {
  const b = await playwright.chromium.launch({
    ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  });
  const errors = [];
  let checked = 0;
  for (const [name, w, h, sample] of [["laptop", 1280, 720, 0], ["phone", 390, 844, 4]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on("pageerror", e => errors.push(name + " pageerror " + e.message));
    await p.goto(base + "index.html?mode=2d", { waitUntil: "load" });
    await p.waitForTimeout(1200);
    const chapters = await p.evaluate(() => CATALOGUE_ALL.map(c => [c.id, getWorld(c.id).spreads.length]));
    for (const [id, n] of (sample ? chapters.slice(0, sample) : chapters)) {
      for (let i = 0; i < n; i++) {
        await p.evaluate(([cid, si]) => SCIVERSE.openFlipbook(cid, si), [id, i]);
        try {
          await p.waitForFunction(() => {
            const v = [...document.querySelectorAll("#svFlipBook .stf__item")].filter(e => getComputedStyle(e).display !== "none");
            return v.length && v.every(x => { const i = x.querySelector(".svf-page-inner"); return !i || i.style.getPropertyValue("--fs"); });
          }, null, { timeout: 20000 });
        } catch (e) {
          throw new Error(`${name} ${id} §${i + 1}: page fitting did not complete: ${e.message}`);
        }
        const found = await p.evaluate(audit);
        found.forEach(f => errors.push(`${name} ${id} §${i + 1}: ${f}`));
        checked++;
        /* phone shows one page: check the figure page too */
        if (name === "phone") {
          await p.evaluate(() => document.getElementById("svFlipNext").click());
          await p.waitForTimeout(700);
          (await p.evaluate(audit)).forEach(f => errors.push(`${name} ${id} §${i + 1} figure: ${f}`));
        }
      }
    }
    await p.close();
  }
  await b.close();
  if (errors.length) {
    console.error("FAIL flipbook_layout:\n  " + errors.slice(0, 30).join("\n  ") + (errors.length > 30 ? `\n  … ${errors.length - 30} more` : ""));
    process.exit(1);
  }
  console.log(`PASS flipbook_layout: ${checked} section views (laptop all chapters + phone sample) · overflow reachable by scrolling, no clipped text or formula errors`);
})();
