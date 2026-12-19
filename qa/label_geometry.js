#!/usr/bin/env node
/* External-arrow label contract: static anchor audit + real Chromium geometry.
 * Artwork opens clean; full text and notes stay outside the painted contain
 * rectangle. Only SVG leaders/target dots/arrow tips enter the artwork.
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const base = process.env.QA_BASE || 'http://127.0.0.1:8080/';
const PLATES = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/realistic_plates.json'), 'utf8'));
const LABELS = Object.assign({}, JSON.parse(fs.readFileSync(path.join(ROOT, 'src/label_data.json'), 'utf8')), PLATES.labels);
const EXP_LABELS = Object.values(LABELS).reduce((n, v) => n + v.length, 0);
const RUNTIME_LABELS = Object.fromEntries(Object.entries(LABELS).filter(([key, specs]) =>
  key.startsWith('rx/') && specs.length && !(PLATES.plateMeta[key] || {}).prelabeled));
const EXP_RUNTIME_IMAGES = Object.keys(RUNTIME_LABELS).length;
const EXP_RUNTIME_LABELS = Object.values(RUNTIME_LABELS).reduce((n, v) => n + v.length, 0);

function verifyStaticGeometry() {
  const errors = [];
  let totalLabels = 0, prelabeled = 0;
  for (const [key, specs] of Object.entries(LABELS)) {
    const meta = PLATES.plateMeta[key] || { width: 1408, height: 768, labelWidth: 1408, labelHeight: 768 };
    const lw = meta.labelWidth, lh = meta.labelHeight;
    if (!(lw > 0 && lh > 0 && meta.width > 0 && meta.height > 0)) {
      errors.push(`${key}: invalid pixel/label dimensions`); continue;
    }
    if (meta.prelabeled) {
      prelabeled++;
      if (specs.length) errors.push(`${key}: pre-labelled artwork has runtime labels`);
    } else if (key.startsWith('rx/') && !specs.length) errors.push(`${key}: active plate lacks external-arrow labels`);
    specs.forEach((s, i) => {
      totalLabels++;
      if (!s.en || !s.hi || !s.info_en || !s.info_hi) errors.push(`${key}: missing bilingual text at ${i}`);
      const ax = s.anchor_x != null ? s.anchor_x : s.x + s.w / 2;
      const ay = s.anchor_y != null ? s.anchor_y : s.y + s.h / 2;
      if (![ax, ay].every(Number.isFinite) || ax < 0 || ax > lw || ay < 0 || ay > lh)
        errors.push(`${key}: external-arrow anchor outside ${lw}x${lh} at ${i}`);
      const present = ['x', 'y', 'w', 'h'].map(k => k in s);
      if (present.some(Boolean) && !present.every(Boolean)) errors.push(`${key}: partial legacy box at ${i}`);
      if (present.every(Boolean) && (!(s.w > 0 && s.h > 0) || s.x < 0 || s.y < 0 || s.x + s.w > lw || s.y + s.h > lh))
        errors.push(`${key}: invalid historical box (audit-only) at ${i}`);
    });
  }
  assert.deepEqual(errors, []);
  assert.equal(totalLabels, EXP_LABELS);
  console.log(`static geometry: ${Object.keys(LABELS).length} registered image keys · ${EXP_LABELS} external-arrow anchors · ${prelabeled} pre-labelled keys runtime-clean PASS`);
}

async function auditZoom(browser, mobile) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile, hasTouch: mobile
  });
  await context.addInitScript(() => { try { localStorage.removeItem('evLabelsOn'); } catch (_) {} });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  try {
    await page.goto(base + '?mode=2d', { waitUntil: 'load', timeout: 60000 });
    await page.evaluate(() => setLanguage('both'));
    const first = Object.keys(RUNTIME_LABELS)[0];
    await page.evaluate(key => EVZOOM.openImg('assets/2d/' + key, key, key), first);
    await page.waitForSelector('.evzoom-picture img');
    const clean = await page.evaluate(() => ({
      enabled: EVLABEL.isEnabled(), svg: !!document.querySelector('.evzoom-picture .ev-leader-layer:not([hidden])'),
      key: !!document.querySelector('.evzoom-picture .ev-label-key:not([hidden])'),
      legacy: document.querySelectorAll('.ev-label-pin,.ev-label-chip').length
    }));
    assert.deepEqual(clean, { enabled: false, svg: false, key: false, legacy: 0 }, 'zoom must open clean');
    await page.locator('.evzoom [data-ev-labels]').click();
    await page.waitForFunction(() => EVLABEL.isEnabled() && document.querySelector('.evzoom-picture .ev-leader-layer:not([hidden])'));

    const result = await page.evaluate(async ({ expectedImages, expectedLabels }) => {
      const host = document.querySelector('.evzoom-picture'), img = host.querySelector('img'), errors = [];
      const overlap = (a, b) => a.left < b.right - .5 && b.left < a.right - .5 && a.top < b.bottom - .5 && b.top < a.bottom - .5;
      const paintedRect = (image, meta) => {
        const r = image.getBoundingClientRect(), ar = (meta.width || image.naturalWidth) / (meta.height || image.naturalHeight);
        let w = Math.min(r.width, r.height * ar), h = w / ar;
        if (h > r.height) { h = r.height; w = h * ar; }
        const cs = getComputedStyle(image), [posX = '50%', posY = '50%'] = cs.objectPosition.split(' ');
        const frac = (v, fallback) => v.endsWith('%') ? parseFloat(v) / 100 : fallback;
        return { left: r.left + (r.width - w) * frac(posX, .5), top: r.top + (r.height - h) * frac(posY, .5),
          right: r.left + (r.width - w) * frac(posX, .5) + w, bottom: r.top + (r.height - h) * frac(posY, .5) + h, width: w, height: h };
      };
      const screenPoint = (svg, x, y) => { const p = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM()); return { x: p.x, y: p.y }; };
      let images = 0, notes = 0, maxLabels = 0, sideImages = 0, narrowImages = 0;
      for (const [key, entries] of Object.entries(EV_LABEL_DATA)) {
        img.src = new URL('assets/2d/' + key.split('|')[0], location.href).href;
        await img.decode();
        EVLABEL.render(host, key);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        images++; maxLabels = Math.max(maxLabels, entries.length);
        const svg = host.querySelector('.ev-leader-layer'), keyEl = host.querySelector('.ev-label-key');
        if (!svg || !keyEl) { errors.push(key + ': missing external callouts'); continue; }
        const meta = EVRASTER.metaFor(key.split('|')[0], img), art = paintedRect(img, meta);
        const orderedEntries = entries.map((spec, index) => ({ spec, index })).sort((a, b) => (a.spec.anchor_x - b.spec.anchor_x) || (a.index - b.index));
        const items = [...host.querySelectorAll('.ev-key-item')], leaders = [...svg.querySelectorAll('.ev-leader')]
          .filter(el => getComputedStyle(el).display !== 'none');
        const side = host.classList.contains('ev-side-callouts'); if (side) sideImages++; else narrowImages++;
        if (items.length !== entries.length) errors.push(key + ': external key count');
        if (leaders.length !== (side ? entries.length : 1)) errors.push(`${key}: expected ${side ? entries.length : 1} visible leaders, got ${leaders.length}`);
        if (document.querySelectorAll('.ev-label-pin,.ev-label-chip').length) errors.push(key + ': legacy on-art widget mounted');
        const kr = keyEl.getBoundingClientRect();
        if (overlap(kr, art)) errors.push(key + ': external key overlaps painted art');
        const itemRects = new Map();
        for (const item of items) {
          const ir = item.getBoundingClientRect(); itemRects.set(item.dataset.labelIndex, ir);
          if (overlap(ir, art)) errors.push(key + ': label button covers painted art');
          if (side) {
            const rail = item.closest('.ev-callout-rail'), rr = rail.getBoundingClientRect();
            if (ir.left < rr.left - 1 || ir.right > rr.right + 1 || ir.top < rr.top - 1 || ir.bottom > rr.bottom + 1)
              errors.push(`${key}: side label ${item.dataset.labelIndex} clipped/outside rail`);
          }
        }
        if (side) {
          for (const rail of host.querySelectorAll('.ev-callout-rail')) {
            const rects = [...rail.querySelectorAll('.ev-key-item')].map(x => x.getBoundingClientRect());
            for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++)
              if (overlap(rects[i], rects[j])) errors.push(`${key}: overlapping side labels ${i}/${j}`);
          }
        }
        for (const leader of leaders) {
          const index = leader.dataset.labelIndex, spec = orderedEntries[+index].spec;
          const d = leader.querySelector('.ev-leader-path').getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number);
          if (d.length !== 4) { errors.push(key + ': leader is not a single unambiguous segment'); continue; }
          const start = screenPoint(svg, d[0], d[1]), end = screenPoint(svg, d[2], d[3]);
          const ir = itemRects.get(index), lw = meta.labelWidth || meta.width, lh = meta.labelHeight || meta.height;
          const expected = { x: art.left + spec.anchor_x / lw * art.width, y: art.top + spec.anchor_y / lh * art.height };
          if (Math.hypot(end.x - expected.x, end.y - expected.y) > 2.5)
            errors.push(`${key}: leader ${index} misses painted-art anchor (${Math.hypot(end.x - expected.x, end.y - expected.y).toFixed(1)}px)`);
          if (start.x > art.left + 1 && start.x < art.right - 1 && start.y > art.top + 1 && start.y < art.bottom - 1)
            errors.push(key + ': leader starts inside artwork');
          if (start.x < ir.left - 3 || start.x > ir.right + 3 || start.y < ir.top - 3 || start.y > ir.bottom + 3)
            errors.push(key + ': leader detached from external label');
          const dot = leader.querySelector('.ev-leader-target'), dc = screenPoint(svg, +dot.getAttribute('cx'), +dot.getAttribute('cy'));
          if (Math.hypot(dc.x - expected.x, dc.y - expected.y) > 2.5) errors.push(key + ': target dot misses anchor');
        }
        for (let i = 0; i < items.length; i++) {
          items[i].click();
          const pop = keyEl.querySelector('.ev-label-pop'), pr = pop.getBoundingClientRect(), specEntry = orderedEntries[+items[i].dataset.labelIndex].spec;
          if (pop.hidden || !specEntry || !pop.textContent.includes(specEntry.info_hi)) errors.push(`${key}: bilingual note ${i}`);
          if (overlap(pr, paintedRect(img, meta))) errors.push(`${key}: note ${i} covers painted art`);
          const currentKey = keyEl.getBoundingClientRect();
          if (pr.top < currentKey.top - 1 || pr.bottom > currentKey.bottom + 1) errors.push(`${key}: note ${i} floats outside normal-flow key`);
          notes++;
        }
        keyEl.querySelector('.ev-label-close').click();
      }
      // New original candidates may shrink, never upscale beyond native pixels.
      const native = [];
      for (const [file, meta] of Object.entries(EV_PLATE_META).filter(([, m]) => m.allowUpscale === false)) {
        img.src = new URL('assets/2d/' + file, location.href).href; await img.decode();
        EVRASTER.applyImage(host, img, file); EVLABEL.render(host, file);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const art = paintedRect(img, EVRASTER.metaFor(file, img));
        if (art.width > meta.width + 1 || art.height > meta.height + 1) errors.push(file + ': original candidate upscaled');
        if (host.dataset.evUpscaleBlocked !== 'true' || host.dataset.evPrelabeled !== String(!!meta.prelabeled)) errors.push(file + ': no-upscale/pre-labelled metadata missing');
        native.push({ file, natural: [meta.width, meta.height], painted: [Math.round(art.width), Math.round(art.height)] });
      }
      const prelabeled = Object.entries(EV_PLATE_META).filter(([, m]) => m.prelabeled).map(([f]) => f);
      for (const file of prelabeled) {
        if (EVLABEL.has(file)) errors.push(file + ': pre-labelled art exposes a label toggle');
        EVLABEL.render(host, file);
        if (host.querySelector('.ev-leader-layer,.ev-label-key,.ev-label-pin,.ev-label-chip')) errors.push(file + ': pre-labelled art mounted runtime labels');
      }
      return { images, notes, sideImages, narrowImages, maxLabels, prelabeled: prelabeled.length, native, errors: [...new Set(errors)].slice(0, 40) };
    }, { expectedImages: EXP_RUNTIME_IMAGES, expectedLabels: EXP_RUNTIME_LABELS });
    assert.equal(result.images, EXP_RUNTIME_IMAGES);
    assert.equal(result.notes, EXP_RUNTIME_LABELS);
    assert.equal(result.prelabeled, 10);
    assert.equal(result.native.length, 76, `expected all 76 original candidates in no-upscale audit, got ${result.native.length}`);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(pageErrors, []);
    console.log(`${mobile ? 'mobile' : 'desktop'} zoom: ${result.images} plates · ${result.notes} normal-flow bilingual notes · ` +
      `${result.sideImages} side-rail / ${result.narrowImages} single-leader layouts · max ${result.maxLabels} labels · ` +
      `${result.prelabeled} pre-labelled suppressed PASS`);
  } finally { await context.close(); }
}

async function auditFlipbookAndLanguages(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(() => { try { localStorage.removeItem('evLabelsOn'); } catch (_) {} });
  const page = await context.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(base + '?mode=2d', { waitUntil: 'load', timeout: 60000 });
    await page.evaluate(() => { setLanguage('both'); SCIVERSE.openFlipbook('c9_tissues', 33); EVLABEL.setEnabled(true); });
    await page.waitForFunction(() => {
      const h = document.querySelector('.svf-plate-host[data-svf-sp="33"]');
      return h && h.dataset.evPlate === 'rx/c9_tissues_ref_34_neuron_atlas.webp' && h.querySelector('img')?.complete;
    }, null, { timeout: 20000 });
    const modes = await page.evaluate(async () => {
      const host = document.querySelector('.svf-plate-host[data-svf-sp="33"]'), wrap = host.closest('.svf-plate-wrap');
      const out = [], overlap = (a, b) => a.left < b.right - .5 && b.left < a.right - .5 && a.top < b.bottom - .5 && b.top < a.bottom - .5;
      for (const mode of ['en', 'hi', 'both']) {
        setLanguage(mode); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const item = wrap.querySelector('.ev-key-item'), en = item.querySelector('.ev-key-en'), hi = item.querySelector('.ev-key-hi');
        const visible = el => getComputedStyle(el).display !== 'none';
        if (visible(en) !== (mode !== 'hi') || visible(hi) !== (mode !== 'en')) out.push(mode + ': key language visibility');
        item.focus();
        const leaders = [...wrap.querySelectorAll('.ev-leader')].filter(e => getComputedStyle(e).display !== 'none');
        if (leaders.length !== 1) out.push(mode + ': inline must show one focused leader');
        item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        await new Promise(r => setTimeout(r, 30));
        // Native button Enter is covered by a trusted Playwright key below; check geometry here.
        const img = host.querySelector('img'), ir = img.getBoundingClientRect(), meta = EVRASTER.metaFor(host.dataset.evPlate, img);
        const w = Math.min(ir.width, ir.height * meta.width / meta.height), h = w / (meta.width / meta.height);
        const art = { left: ir.left + (ir.width - w) / 2, right: ir.left + (ir.width + w) / 2, top: ir.top + (ir.height - h) / 2, bottom: ir.top + (ir.height + h) / 2 };
        for (const el of wrap.querySelectorAll('.ev-label-key,.ev-label-pop:not([hidden])')) if (overlap(el.getBoundingClientRect(), art)) out.push(mode + ': flipbook key/note covers art');
      }
      return out;
    });
    assert.deepEqual(modes, []);
    const firstItem = page.locator('.svf-plate-host[data-svf-sp="33"] + .ev-label-key .ev-key-item').first();
    await firstItem.focus(); await page.keyboard.press('Enter');
    await page.waitForFunction(() => !document.querySelector('.svf-plate-host[data-svf-sp="33"] + .ev-label-key .ev-label-pop').hidden);
    const noteText = await page.locator('.svf-plate-host[data-svf-sp="33"] + .ev-label-key .ev-label-pop').innerText();
    assert.ok(noteText.includes('·'), 'both mode keyboard-opened note must be bilingual');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.svf-plate-host[data-svf-sp="33"] + .ev-label-key .ev-label-pop').isHidden(), true);
    assert.deepEqual(errors, []);
    console.log('flipbook inline: external key/one focused leader · EN/HI/both · trusted keyboard Enter/Escape · notes outside painted art PASS');
  } finally { await context.close(); }
}

(async () => {
  verifyStaticGeometry();
  let playwright = null;
  try { playwright = require('playwright'); } catch (_) {}
  if (!playwright) {
    if (process.env.QA_REQUIRE_BROWSER === '1') throw new Error('playwright not installed; real-browser geometry required');
    console.log('SKIP label_geometry browser checks: playwright not installed'); return;
  }
  const browser = await playwright.chromium.launch({
    headless: true,
    ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-dev-shm-usage']
  });
  try {
    await auditZoom(browser, false);
    await auditZoom(browser, true);
    await auditFlipbookAndLanguages(browser);
    console.log('PASS label_geometry: external SVG arrows only · painted contain coordinates · zero pins/chips · no text/note over artwork');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
