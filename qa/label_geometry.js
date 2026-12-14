const fs = require("fs");
const path = require("path");
const assert = require("assert");

const ROOT = path.resolve(__dirname, "..");
const base = process.env.QA_BASE || "http://127.0.0.1:8080/";
/* expected totals = authored labels (label_data.json) + imported realistic plates */
const PLATES = JSON.parse(fs.readFileSync(path.join(ROOT, "src/realistic_plates.json"), "utf8"));
const LABELS = Object.assign({},
  JSON.parse(fs.readFileSync(path.join(ROOT, "src/label_data.json"), "utf8")),
  PLATES.labels);
const EXP_IMAGES = Object.keys(LABELS).length;
const EXP_LABELS = Object.values(LABELS).reduce((n, v) => n + v.length, 0);
// build.py intentionally ships only reader-showable rx/ plates in the payload.
const RUNTIME_LABELS = Object.fromEntries(Object.entries(LABELS).filter(([key]) => key.startsWith("rx/")));
const EXP_RUNTIME_IMAGES = Object.keys(RUNTIME_LABELS).length;
const EXP_RUNTIME_LABELS = Object.values(RUNTIME_LABELS).reduce((n, v) => n + v.length, 0);

function verifyStaticGeometry() {
  const errors = [];
  let totalLabels = 0;
  for (const [key, specs] of Object.entries(LABELS)) {
    const meta = PLATES.plateMeta[key] || { width: 1408, height: 768, labelWidth: 1408, labelHeight: 768 };
    const lw = meta.labelWidth, lh = meta.labelHeight;
    if (!(lw > 0 && lh > 0 && meta.width > 0 && meta.height > 0)) {
      errors.push(`${key}: invalid pixel/label dimensions`);
      continue;
    }
    specs.forEach((s, i) => {
      totalLabels++;
      if (!s.en || !s.hi || !s.info_en || !s.info_hi) errors.push(`${key}: missing bilingual text at ${i}`);
      const ax = s.anchor_x != null ? s.anchor_x : s.x + s.w / 2;
      const ay = s.anchor_y != null ? s.anchor_y : s.y + s.h / 2;
      const nums = [s.x, s.y, s.w, s.h, ax, ay];
      if (!nums.every(Number.isFinite) || s.w <= 0 || s.h <= 0) {
        errors.push(`${key}: invalid authored geometry at ${i}`);
        return;
      }
      if (s.x < 0 || s.y < 0 || s.x + s.w > lw || s.y + s.h > lh)
        errors.push(`${key}: box outside ${lw}x${lh} label space at ${i}`);
      if (ax < 0 || ax > lw || ay < 0 || ay > lh)
        errors.push(`${key}: anchor outside ${lw}x${lh} label space at ${i}`);
    });
  }
  assert.deepEqual(errors, []);
  assert.equal(Object.keys(LABELS).length, EXP_IMAGES);
  assert.equal(totalLabels, EXP_LABELS);
  console.log(`static geometry: ${EXP_IMAGES} images, ${EXP_LABELS} pins, independent pixel/label spaces PASS`);
}

(async () => {
  verifyStaticGeometry();
  let playwright = null;
  try { playwright = require("playwright"); } catch (_) {}
  if (!playwright) {
    if (process.env.QA_REQUIRE_BROWSER === "1") throw new Error("playwright not installed; real-browser geometry required");
    return;
  }
  const { chromium } = playwright;
  for (const mobile of [false, true]) {
    const b = await chromium.launch({
      headless: true,
      ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox", "--disable-dev-shm-usage"]
    });
    try {
      const p = await b.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
        isMobile: mobile,
        hasTouch: mobile
      });
      const errors = [];
      p.on("pageerror", e => errors.push(e.message));
      await p.goto(base + "?mode=3d&world=c10_control&spread=2", { waitUntil: "load", timeout: 60000 });
      await p.evaluate(() => setLanguage("both"));
      await p.locator("#plate2d").click();
      await p.waitForFunction(() => EVRASTER.isVisible());
      await p.locator("#btnZoomFigure").click();
      await p.evaluate(() => EVLABEL.setEnabled(true));
      await p.waitForSelector(".evzoom-picture .ev-label-pin");
      const res = await p.evaluate(async () => {
        EVLABEL.setEnabled(true);
        const host = document.querySelector(".evzoom-picture"), data = EV_LABEL_DATA, errors = [];
        const img = host.querySelector("img");
        let n = 0;
        const rect = (a, b) => a.left < b.right - 0.2 && b.left < a.right - 0.2 && a.top < b.bottom - 0.2 && b.top < a.bottom - 0.2;
        for (const [key, entries] of Object.entries(data)) {
          EVLABEL.render(host, key);
          const layer = host.querySelector(".ev-label-layer");
          const keyEl = host.querySelector(".ev-label-key");
          const pins = [...layer.querySelectorAll(".ev-label-pin")];
          const items = [...keyEl.querySelectorAll(".ev-key-item")];
          if (pins.length !== entries.length) errors.push(key + ": pin count");
          if (items.length !== entries.length) errors.push(key + ": key count");
          if (!keyEl || !layer) { errors.push(key + ": missing layer"); continue; }
          const lr = layer.getBoundingClientRect();
          const meta = EVRASTER.metaFor(String(key).split("|")[0], img);
          if (!(lr.width > 2 && lr.height > 2) || Math.abs(lr.width / lr.height - meta.width / meta.height) > 0.015)
            errors.push(key + ": layer does not match native contain aspect");
          const pinRects = pins.map(pin => pin.getBoundingClientRect());
          pinRects.forEach((pr, i) => {
            if (pr.left < lr.left - 0.5 || pr.right > lr.right + 0.5 || pr.top < lr.top - 0.5 || pr.bottom > lr.bottom + 0.5) errors.push(key + ": pin outside image");
            for (let j = i + 1; j < pinRects.length; j++) {
              const other = pinRects[j];
              const distance = Math.hypot((pr.left + pr.right - other.left - other.right) / 2,
                (pr.top + pr.bottom - other.top - other.bottom) / 2);
              if (distance < (pr.width + other.width) / 2 - 0.5)
                errors.push(key + `: overlapping pins ${i}/${j}`);
            }
          });
          const chipRects = [...layer.querySelectorAll(".ev-label-chip")]
            .filter(el => getComputedStyle(el).display !== "none").map(el => el.getBoundingClientRect());
          chipRects.forEach((cr, i) => {
            if (cr.left < lr.left - 1 || cr.right > lr.right + 1 || cr.top < lr.top - 1 || cr.bottom > lr.bottom + 1)
              errors.push(key + ": zoom chip outside actual image rectangle");
            for (let j = i + 1; j < chipRects.length; j++)
              if (rect(cr, chipRects[j])) errors.push(key + `: overlapping zoom chips ${i}/${j}`);
          });
          for (let i = 0; i < items.length; i++) {
            items[i].click();
            const pop = keyEl.querySelector(".ev-label-pop") || layer.querySelector(".ev-label-pop"), pr = pop.getBoundingClientRect();
            if (pop.hidden || !pop.textContent.includes(entries[i].info_en) || !pop.textContent.includes(entries[i].info_hi)) errors.push(key + ": info " + i);
            /* STANDING RULE: the note lives OUTSIDE the picture — never over the artwork */
            const visibleImage = layer.getBoundingClientRect();
            if (rect(pr, visibleImage)) errors.push(key + ": popup overlays the image");
            if (!pop.closest(".ev-label-key")) errors.push(key + ": popup not in the figure key");
            n++;
          }
          /* every pin opens its own note too (close the open note first:
             clicking the selected pin again toggles it shut) */
          for (let i = 0; i < pins.length; i++) {
            const openPop = layer.querySelector(".ev-label-pop") || keyEl.querySelector(".ev-label-pop");
            if (openPop && !openPop.hidden) openPop.querySelector(".ev-label-close").click();
            pins[i].click();
            const pop = layer.querySelector(".ev-label-pop") || keyEl.querySelector(".ev-label-pop");
            if (pop.hidden || !pop.textContent.includes(entries[i].info_en)) errors.push(key + ": pin info " + i);
          }
        }
        const nativeChecks = [
          ["rx/c9_tissues_fig3_15_musculoskeletal.png", false],
          ["rx/c9_tissues_table3_1_root_growth.jpg", false],
          ["rx/c9_tissues_scientist_bgl_swamy.jpg", true]
        ];
        const native = [];
        for (const [file, mustUpscale] of nativeChecks) {
          img.src = new URL("assets/2d/" + file, location.href).href;
          await img.decode();
          EVLABEL.render(host, file);
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const layer = host.querySelector(".ev-label-layer"), lr = layer.getBoundingClientRect();
          const meta = EVRASTER.metaFor(file, img);
          if (img.naturalWidth !== meta.width || img.naturalHeight !== meta.height)
            errors.push(file + ": decoded dimensions differ from plateMeta");
          if (Math.abs(lr.width / lr.height - meta.width / meta.height) > 0.015)
            errors.push(file + ": decoded image contain aspect mismatch");
          if (mustUpscale && !(lr.width > img.naturalWidth && lr.height > img.naturalHeight))
            errors.push(file + `: small portrait did not upscale (${lr.width}x${lr.height} vs ${img.naturalWidth}x${img.naturalHeight})`);
          native.push({ file, natural: [img.naturalWidth, img.naturalHeight], rendered: [Math.round(lr.width), Math.round(lr.height)] });
        }
        return { images: Object.keys(data).length, labels: n, native, errors };
      });
      assert.deepEqual(res.errors, []);
      assert.equal(res.images, EXP_RUNTIME_IMAGES);
      assert.equal(res.labels, EXP_RUNTIME_LABELS);
      assert.deepEqual(errors, []);
      console.log((mobile ? "mobile" : "desktop"), `${EXP_RUNTIME_IMAGES} images, ${EXP_RUNTIME_LABELS} pins + key entries, native contain geometry, bilingual info PASS`,
        JSON.stringify(res.native));
      await p.close();
    } finally {
      await b.close();
    }
  }

  /* Flipbook: the key must sit below the plate, never over the artwork. */
  const b = await chromium.launch({
    headless: true,
    ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox", "--disable-dev-shm-usage"]
  });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    await p.goto(base + "?world=c9_cell&spread=0", { waitUntil: "load" });
    await p.waitForTimeout(2500);
    await p.evaluate(() => EVLABEL.setEnabled(true));
    await p.waitForTimeout(150);
    const res = await p.evaluate(() => {
      const out = [];
      const right = document.querySelector(".svf-right-page");
      const host = right.querySelector(".svf-plate-host");
      const keyEl = right.querySelector(".ev-label-key");
      const layer = right.querySelector(".ev-label-layer");
      if (!host || !keyEl || !layer) return ["missing flipbook key parts"];
      const hb = host.getBoundingClientRect(), kb = keyEl.getBoundingClientRect(), lb = layer.getBoundingClientRect();
      if (kb.top < hb.bottom - 1) out.push("figure key overlaps the plate");
      if (kb.left < hb.left - 1 || kb.right > hb.right + 1) out.push("figure key wider than the plate");
      if (lb.width < 2 || lb.height < 2) out.push("pin layer is empty");
      if (lb.left < hb.left - 1 || lb.right > hb.right + 1 || lb.top < hb.top - 1 || lb.bottom > hb.bottom + 1) out.push("pin layer outside the plate");
      const pins = [...layer.querySelectorAll(".ev-label-pin")];
      if (!pins.length) out.push("no pins on the plate");
      for (const pin of pins) {
        const r = pin.getBoundingClientRect();
        if (r.left < lb.left - 1 || r.right > lb.right + 1 || r.top < lb.top - 1 || r.bottom > lb.bottom + 1) out.push("pin outside the plate");
      }
      const items = [...keyEl.querySelectorAll(".ev-key-item")];
      if (items.length !== pins.length) out.push("key entries != pins");
      return out;
    });
    assert.deepEqual(res, []);
    assert.deepEqual(errors, []);
    console.log("flipbook: figure key sits under the plate, pins stay on the artwork PASS");
    await p.close();
  } finally {
    await b.close();
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
