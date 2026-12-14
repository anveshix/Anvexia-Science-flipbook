#!/usr/bin/env node
/* Focused real-browser QA for native-aspect Tissues flipbook plates. */
const assert = require("assert");
const fs = require("fs");
let playwright;
try { playwright = require("playwright"); } catch (_) {}
if (!playwright) {
  if (process.env.QA_REQUIRE_BROWSER === "1") throw new Error("playwright not installed");
  console.log("SKIP tissues_native_flipbook: playwright not installed");
  process.exit(0);
}
const base = process.env.QA_BASE || "http://127.0.0.1:8080/";
const cases = [
  { spread: 34, first: "rx/c9_tissues_fig3_15_musculoskeletal.png", second: "rx/skeleton_joint.webp" },
  { spread: 6, first: "rx/c9_tissues_fig3_2_onion_root_graph.jpg", second: "rx/c9_tissues_table3_1_root_growth.jpg" }
];

(async () => {
  const browser = await playwright.chromium.launch({
    headless: true,
    ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  });
  fs.mkdirSync(".cache/qa", { recursive: true });
  try {
    for (const [name, width, height] of [["laptop", 1280, 720], ["phone", 390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: name === "phone", hasTouch: name === "phone" });
      const pageErrors = [];
      page.on("pageerror", e => pageErrors.push(e.message));
      await page.goto(base + "index.html?mode=2d", { waitUntil: "load", timeout: 60000 });
      for (const test of cases) {
        await page.evaluate(spread => {
          EVLABEL.setEnabled(true);
          SCIVERSE.openFlipbook("c9_tissues", spread);
        }, test.spread);
        if (name === "phone") {
          await page.locator("#svFlipNext").click();
          await page.waitForTimeout(650);
        }
        const inspect = async expected => {
          await page.waitForFunction(({ spread, file }) => {
            const host = document.querySelector(`.svf-plate-host[data-svf-sp="${spread}"]`);
            const img = host && host.querySelector("img");
            const pages = [...document.querySelectorAll("#svFlipBook .stf__item")].filter(e => getComputedStyle(e).display !== "none");
            return host && host.dataset.evPlate === file && img && img.complete && img.naturalWidth > 0 &&
              pages.length && pages.every(p => {
                const inner = p.querySelector(".svf-page-inner");
                return !inner || inner.style.getPropertyValue("--fs");
              });
          }, { spread: test.spread, file: expected }, { timeout: 20000 });
          return page.evaluate(({ spread, file }) => {
            const host = document.querySelector(`.svf-plate-host[data-svf-sp="${spread}"]`);
            const img = host.querySelector("img"), layer = host.querySelector(".ev-label-layer");
            const wrap = host.closest(".svf-plate-wrap"), key = wrap.querySelector(".ev-label-key");
            const inner = host.closest(".svf-page-inner"), meta = EVRASTER.metaFor(file, img);
            const hr = host.getBoundingClientRect(), lr = layer.getBoundingClientRect(), kr = key.getBoundingClientRect();
            const errors = [], ratio = meta.width / meta.height;
            if (img.naturalWidth !== meta.width || img.naturalHeight !== meta.height) errors.push("decoded dimensions != plateMeta");
            if (+img.getAttribute("width") !== meta.width || +img.getAttribute("height") !== meta.height) errors.push("img width/height attrs stale");
            if (Math.abs(hr.width / hr.height - ratio) > 0.015) errors.push(`host aspect ${hr.width / hr.height} != ${ratio}`);
            if (Math.abs(lr.width / lr.height - ratio) > 0.015) errors.push("label layer aspect mismatch");
            if (hr.height > 341) errors.push(`unbounded plate height ${hr.height}`);
            if (getComputedStyle(img).objectFit !== "contain") errors.push("image is not contain-fitted");
            if (kr.top < hr.bottom - 1 || kr.left < hr.left - 1 || kr.right > hr.right + 1) errors.push("figure key placement/width");
            if (lr.left < hr.left - 1 || lr.right > hr.right + 1 || lr.top < hr.top - 1 || lr.bottom > hr.bottom + 1) errors.push("label layer outside host");
            const paper = meta.background === "paper";
            if (paper && getComputedStyle(host).backgroundColor !== "rgb(255, 253, 248)") errors.push("native plate lacks warm paper backing");
            if (!paper && host.classList.contains("ev-plate-paper")) errors.push("legacy plate retained native paper class");
            if (inner.scrollWidth > inner.clientWidth + 2) errors.push("horizontal page overflow");
            let scrolled = false;
            if (inner.scrollHeight > inner.clientHeight + 2) {
              if (!inner.classList.contains("svf-scrollable") || getComputedStyle(inner).overflowY !== "auto" || inner.tabIndex !== 0)
                errors.push("vertical overflow is not accessibly scrollable");
              else {
                inner.scrollTop = inner.scrollHeight;
                scrolled = inner.scrollTop > 0 && inner.lastElementChild.getBoundingClientRect().bottom <= inner.getBoundingClientRect().bottom + 2;
                if (!scrolled) errors.push("bottom reading/key unreachable");
                inner.scrollTop = 0;
              }
            }
            return { file, natural: [meta.width, meta.height], host: [Math.round(hr.width), Math.round(hr.height)],
              scroll: [inner.clientHeight, inner.scrollHeight], scrolled, errors };
          }, { spread: test.spread, file: expected });
        };
        const first = await inspect(test.first);
        assert.deepEqual(first.errors, [], `${name} §${test.spread + 1} first: ${first.errors.join(", ")}`);
        if (test.spread === 34) await page.screenshot({ path: `.cache/qa/tissues_native_${name}.png` });
        await page.evaluate(spread => document.querySelector(`[data-svf-cycle="${spread}"]`).click(), test.spread);
        const second = await inspect(test.second);
        assert.deepEqual(second.errors, [], `${name} §${test.spread + 1} cycled: ${second.errors.join(", ")}`);
        console.log(`  ${name} spread ${test.spread}: ${JSON.stringify(first)} -> ${JSON.stringify(second)}`);
      }
      assert.deepEqual(pageErrors, []);
      await page.close();
    }
    console.log("PASS tissues_native_flipbook: portrait/strip contain hosts, real dimensions, paper backing, cycle refit, key geometry and reachable reading overflow");
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
