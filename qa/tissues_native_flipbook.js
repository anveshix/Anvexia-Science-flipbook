#!/usr/bin/env node
/* Focused Chromium QA for curated Tissues original plates in the flipbook. */
const assert = require('assert');
const fs = require('fs');
let playwright;
try { playwright = require('playwright'); } catch (_) {}
if (!playwright) {
  if (process.env.QA_REQUIRE_BROWSER === '1') throw new Error('playwright not installed');
  console.log('SKIP tissues_native_flipbook: playwright not installed'); process.exit(0);
}
const base = process.env.QA_BASE || 'http://127.0.0.1:8080/';
const cases = [
  { spread: 13, file: 'rx/c9_tissues_ref_01_parenchyma.webp', candidate: true },
  { spread: 33, file: 'rx/c9_tissues_ref_08_neuron.webp', candidate: true },
  { spread: 34, file: 'rx/c9_tissues_ref_10_musculoskeletal.webp', candidate: true },
  { spread: 56, file: 'rx/c9_tissues_3_18_tendon_ligament.webp', prelabeled: true, exactPair: 'tendon_and_ligament' },
  { spread: 1, file: 'rx/c9_tissues_3_2_plant_vs_animal_tissues.webp', prelabeled: true },
  { spread: 5, hold: true }
];

async function swipe(page, selector, distance) {
  const box = await page.locator(selector).boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const y = box.y + box.height / 2, x0 = box.x + box.width * .78, x1 = x0 - distance;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 8, y }]
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach(); await page.waitForTimeout(350);
}

(async () => {
  const browser = await playwright.chromium.launch({
    headless: true,
    ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  fs.mkdirSync('.cache/qa', { recursive: true });
  try {
    for (const [name, width, height] of [['laptop', 1280, 720], ['phone', 390, 844]]) {
      const mobile = name === 'phone';
      const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
      await context.addInitScript(() => { try { localStorage.removeItem('evLabelsOn'); } catch (_) {} });
      const page = await context.newPage(), pageErrors = [];
      page.on('pageerror', e => pageErrors.push(e.message));
      await page.goto(base + 'index.html?mode=2d', { waitUntil: 'load', timeout: 60000 });
      await page.evaluate(() => { setLanguage('both'); EVLABEL.setEnabled(true); });
      for (const test of cases) {
        await page.evaluate(spread => SCIVERSE.openFlipbook('c9_tissues', spread), test.spread);
        if (mobile) { await page.locator('#svFlipNext').click(); await page.waitForTimeout(650); }
        if (test.hold) {
          const held = await page.evaluate(spread => {
            const pageEl = document.querySelector(`.svf-right-page[data-spread="${spread}"]`), fallback = pageEl.querySelector('.svf-quality-hold');
            return { status: fallback?.dataset.visualStatus, plates: pageEl.querySelectorAll('.svf-plate-host img').length,
              toggles: pageEl.querySelectorAll('[data-ev-labels]').length, text: fallback?.textContent || '' };
          }, test.spread);
          assert.equal(held.status, 'ORIGINAL_REQUIRED_HOLD'); assert.equal(held.plates, 0); assert.equal(held.toggles, 0);
          assert.ok(held.text.includes('no copied, blurry or mismatched substitute'));
          console.log(`  ${name} spread ${test.spread}: explicit original-art hold, zero substitute art`); continue;
        }
        await page.waitForFunction(({ spread, file }) => {
          const h = document.querySelector(`.svf-plate-host[data-svf-sp="${spread}"]`), img = h && h.querySelector('img');
          return h && h.dataset.evPlate === file && img && img.complete && img.naturalWidth > 0;
        }, { spread: test.spread, file: test.file }, { timeout: 20000 });
        const inspect = () => page.evaluate(({ spread, file, candidate, prelabeled }) => {
          const host = document.querySelector(`.svf-plate-host[data-svf-sp="${spread}"]`), img = host.querySelector('img');
          const wrap = host.closest('.svf-plate-wrap'), key = wrap.querySelector('.ev-label-key'), svg = wrap.querySelector('.ev-leader-layer');
          const inner = host.closest('.svf-page-inner'), meta = EVRASTER.metaFor(file, img);
          const hr = host.getBoundingClientRect(), errors = [], ratio = meta.width / meta.height;
          if (img.naturalWidth !== meta.width || img.naturalHeight !== meta.height) errors.push('decoded dimensions != plateMeta');
          if (Math.abs(hr.width / hr.height - ratio) > .015) errors.push('host/native aspect mismatch');
          if (hr.height > 341) errors.push('unbounded plate height');
          if (getComputedStyle(img).objectFit !== 'contain') errors.push('image not contain-fitted');
          if (meta.prelabeled !== !!prelabeled || host.dataset.evPrelabeled !== String(!!prelabeled)) errors.push('pre-labelled metadata mismatch');
          if (prelabeled) {
            if (EVLABEL.has(file) || key || svg || wrap.querySelector('[data-ev-labels]')) errors.push('pre-labelled art exposes runtime labels');
          } else {
            if (!key || !svg || key.hidden || svg.hasAttribute('hidden')) errors.push('missing external labels');
            else {
              const kr = key.getBoundingClientRect();
              if (kr.top < hr.bottom - 1) errors.push('external key overlaps art');
              if ([...wrap.querySelectorAll('.ev-leader')].filter(e => getComputedStyle(e).display !== 'none').length !== 1) errors.push('inline must show one leader');
            }
          }
          if (candidate && (hr.width > meta.width + 1 || hr.height > meta.height + 1 || host.dataset.evUpscaleBlocked !== 'true')) errors.push('candidate upscaled/unprotected');
          if (document.querySelectorAll('.ev-label-pin,.ev-label-chip').length) errors.push('legacy on-art widget');
          if (inner.scrollWidth > inner.clientWidth + 2) errors.push('horizontal page overflow');
          let scrolled = true;
          if (inner.scrollHeight > inner.clientHeight + 2) {
            if (!inner.classList.contains('svf-scrollable') || getComputedStyle(inner).overflowY !== 'auto' || inner.tabIndex !== 0) errors.push('overflow not keyboard-scrollable');
            else { inner.scrollTop = inner.scrollHeight; scrolled = inner.scrollTop > 0; inner.scrollTop = 0; if (!scrolled) errors.push('bottom reading unreachable'); }
          }
          return { file, natural: [meta.width, meta.height], host: [Math.round(hr.width), Math.round(hr.height)], scrolled, errors };
        }, test);
        const first = await inspect(); assert.deepEqual(first.errors, [], `${name} spread ${test.spread}: ${first.errors.join(', ')}`);
        if (test.spread === 34) await page.screenshot({ path: `.cache/qa/tissues_original_${name}.png` });
        if (mobile && test.spread === 34) {
          const track = `.svf-plate-host[data-svf-sp="34"] + .ev-label-key .ev-key-track`;
          const before = await page.locator(track).evaluate(el => ({ left: el.scrollLeft, width: el.clientWidth, scroll: el.scrollWidth }));
          assert.ok(before.scroll > before.width + 100, 'strip must be horizontally scrollable');
          await swipe(page, track, 230);
          const after = await page.evaluate(() => {
            const wrap = document.querySelector('.svf-plate-host[data-svf-sp="34"]').closest('.svf-plate-wrap');
            return { left: wrap.querySelector('.ev-key-track').scrollLeft,
              active: [...wrap.querySelectorAll('.ev-leader')].filter(e => getComputedStyle(e).display !== 'none').map(e => +e.dataset.labelIndex) };
          });
          console.log('  touch strip', JSON.stringify({ before, after }));
          assert.ok(after.left > before.left + 50, 'trusted touch swipe did not scroll external strip');
          assert.equal(after.active.length, 1); assert.notEqual(after.active[0], 0, 'visible leader did not follow touch-scrolled strip');
          // Return to the first item and activate with a trusted touch tap.
          await page.locator(track).evaluate(el => { el.scrollLeft = 0; el.dispatchEvent(new Event('scroll')); });
          await page.waitForTimeout(100);
          await page.locator(`${track} .ev-key-item`).first().tap();
          await page.waitForFunction(() => !document.querySelector('.svf-plate-host[data-svf-sp="34"] + .ev-label-key .ev-label-pop').hidden);
          assert.ok((await page.locator('.svf-plate-host[data-svf-sp="34"] + .ev-label-key .ev-label-pop').innerText()).includes('Wrist tendons'));
        }
        console.log(`  ${name} spread ${test.spread}: ${JSON.stringify(first)}`);
      }
      assert.deepEqual(pageErrors, []); await context.close();
    }
    console.log('PASS tissues_native_flipbook: active original candidates native-size/no-upscale · exact tendon pairing · pre-labelled suppression · quality hold · keyboard/touch scrolling');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
