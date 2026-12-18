#!/usr/bin/env node
/* Exhaustive Chromium QA for the curated 58-section Tissues flipbook.
 * Covers all 58 plated spreads / 106 placements (including twenty-nine comparison
 * cycles), all 60 Tissues native no-upscale candidates, ten active printed-text
 * plates globally (four in Tissues), with zero unresolved text-only sections.
 */
const assert = require('assert');
const fs = require('fs');
let playwright;
try { playwright = require('playwright'); } catch (_) {}
if (!playwright) {
  if (process.env.QA_REQUIRE_BROWSER === '1') throw new Error('playwright not installed');
  console.log('SKIP tissues_native_flipbook: playwright not installed'); process.exit(0);
}
const base = process.env.QA_BASE || 'http://127.0.0.1:8080/';
const manifest = JSON.parse(fs.readFileSync('src/realistic_plates.json', 'utf8'));
const visualMap = JSON.parse(fs.readFileSync('authoring/tissues_visual_map.json', 'utf8')).sections;
const sectionNumbers = Object.keys(visualMap).sort((a, b) => {
  const [am, an] = a.split('.').map(Number), [bm, bn] = b.split('.').map(Number);
  return am - bm || an - bn;
});
assert.equal(sectionNumbers.length, 58);
const cases = sectionNumbers.map((section, spread) => ({
  spread: spread, section,
  files: manifest.assets.c9_tissues[section] || [],
  status: visualMap[section].status
}));
assert.equal(cases.filter(c => c.files.length).length, 58);
assert.equal(cases.reduce((n, c) => n + c.files.length, 0), 106);
assert.equal(cases.filter(c => c.status === 'TEXT_OR_EXERCISE_NO_PLATE').length, 0);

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
  const totals = {};
  try {
    for (const [name, width, height] of [['laptop', 1280, 720], ['phone', 390, 844]]) {
      const mobile = name === 'phone';
      const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
      await context.addInitScript(() => { try { localStorage.removeItem('evLabelsOn'); } catch (_) {} });
      const page = await context.newPage(), pageErrors = [], badResponses = [];
      page.on('pageerror', e => pageErrors.push(e.message));
      page.on('response', r => { if (r.status() >= 400) badResponses.push(`${r.status()} ${r.url()}`); });
      await page.goto(base + 'index.html?mode=2d', { waitUntil: 'load', timeout: 60000 });
      await page.evaluate(() => { setLanguage('both'); EVLABEL.setEnabled(true); });
      let placements = 0, candidates = 0, prelabeled = 0, textOnly = 0, cycles = 0;
      const candidateFiles = new Set(), prelabeledFiles = new Set();
      for (const test of cases) {
        await page.evaluate(spread => SCIVERSE.openFlipbook('c9_tissues', spread), test.spread);
        if (mobile && test.files.length) {
          await page.locator('#svFlipNext').click();
          await page.waitForTimeout(500);
        }
        if (!test.files.length) {
          const state = await page.evaluate(spread => {
            const pageEl = document.querySelector(`.svf-right-page[data-spread="${spread}"]`);
            const fallback = pageEl && pageEl.querySelector('.svf-text-exercise');
            return { status: fallback?.dataset.visualStatus, plates: pageEl?.querySelectorAll('.svf-plate-host img').length || 0,
              toggles: pageEl?.querySelectorAll('[data-ev-labels]').length || 0, text: fallback?.textContent || '' };
          }, test.spread);
          assert.equal(state.status, 'TEXT_OR_EXERCISE_NO_PLATE', `${name} §${test.section}`);
          assert.equal(state.plates, 0); assert.equal(state.toggles, 0);
          assert.ok(state.text.includes('no unrelated filler image'));
          textOnly++; continue;
        }
        for (let index = 0; index < test.files.length; index++) {
          const file = test.files[index];
          if (index) {
            await page.locator(`[data-svf-cycle="${test.spread}"]`).click();
            cycles++;
          }
          try {
            await page.waitForFunction(({ spread, file }) => {
              const h = document.querySelector(`.svf-plate-host[data-svf-sp="${spread}"]`), img = h && h.querySelector('img');
              return h && h.dataset.evPlate === file && img && img.complete && img.naturalWidth > 0;
            }, { spread: test.spread, file }, { timeout: 20000 });
          } catch (error) {
            const actual = await page.evaluate(spread => {
              const h = document.querySelector(`.svf-plate-host[data-svf-sp="${spread}"]`), img = h && h.querySelector('img');
              return { plate: h?.dataset.evPlate, complete: img?.complete, naturalWidth: img?.naturalWidth };
            }, test.spread);
            throw new Error(`${name} §${test.section} expected ${file}, got ${JSON.stringify(actual)}: ${error.message}`);
          }
          const inspected = await page.evaluate(({ spread, file, files, section, cycleCount, index }) => {
            const host = document.querySelector(`.svf-plate-host[data-svf-sp="${spread}"]`), img = host.querySelector('img');
            const wrap = host.closest('.svf-plate-wrap'), key = wrap.querySelector('.ev-label-key'), svg = wrap.querySelector('.ev-leader-layer');
            const inner = host.closest('.svf-page-inner'), meta = EVRASTER.metaFor(file, img);
            const hr = host.getBoundingClientRect(), errors = [], ratio = meta.width / meta.height;
            const isPre = !!meta.prelabeled, candidate = meta.allowUpscale === false;
            const policy = EVRASTER.policyFor('c9_tissues', section);
            const expectedRole = (policy && policy.rolesByPlate && policy.rolesByPlate[file]) || null;
            const caption = wrap.querySelector(`[data-svf-caption="${spread}"]`);
            const cycle = document.querySelector(`[data-svf-cycle="${spread}"]`);
            if (img.naturalWidth !== meta.width || img.naturalHeight !== meta.height) errors.push('decoded dimensions != plateMeta');
            if (Math.abs(hr.width / hr.height - ratio) > .015) errors.push('host/native aspect mismatch');
            if (hr.height > 341) errors.push('unbounded plate height');
            if (getComputedStyle(img).objectFit !== 'contain') errors.push('image not contain-fitted');
            if (host.dataset.evPrelabeled !== String(isPre)) errors.push('pre-labelled metadata mismatch');
            if (expectedRole) {
              if (!caption.textContent.includes(expectedRole.en) || !caption.textContent.includes(expectedRole.hi)) errors.push('visible bilingual comparison role mismatch');
              if (!img.alt.includes(expectedRole.en) || !img.alt.includes(expectedRole.hi)) errors.push('comparison alt does not name visible bilingual role');
            }
            if (cycleCount > 1) {
              if (!expectedRole) errors.push('multi-plate companion lacks an explicit bilingual role');
              if (!cycle || cycle.textContent.trim() !== `${index + 1} / ${cycleCount} ↻`) errors.push('cycle counter mismatch');
              const nextFile = files[(index + 1) % files.length];
              const nextRole = policy && policy.rolesByPlate && policy.rolesByPlate[nextFile];
              if (!cycle.getAttribute('aria-label').includes('Next illustration') ||
                  (nextRole && (!cycle.getAttribute('aria-label').includes(nextRole.en) || !cycle.getAttribute('aria-label').includes(nextRole.hi))))
                errors.push('cycle accessible label does not name next role');
            } else if (cycle) errors.push('single plate exposes cycle control');
            if (isPre) {
              if (EVLABEL.has(EVPLATE_KEY('c9_tissues', file)) || key || svg || wrap.querySelector('[data-ev-labels]')) errors.push('pre-labelled art exposes runtime labels');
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
            return { file, section, candidate, prelabeled: isPre, rawPrelabeled: EV_PLATE_META[file]?.prelabeled,
              hostPrelabeled: host.dataset.evPrelabeled, natural: [meta.width, meta.height],
              host: [Math.round(hr.width), Math.round(hr.height)], scrolled, errors };
          }, { ...test, file, cycleCount: test.files.length, index });
          assert.deepEqual(inspected.errors, [], `${name} §${test.section} ${file}: ${inspected.errors.join(', ')} · ${JSON.stringify(inspected)}`);
          placements++;
          if (inspected.candidate) { candidates++; candidateFiles.add(file); }
          if (inspected.prelabeled) { prelabeled++; prelabeledFiles.add(file); }
          if (name === 'laptop' && file === 'rx/c9_tissues_diag_12_bone_marrow_stem_cells.webp')
            await page.screenshot({ path: '.cache/qa/tissues_marrow_laptop.png' });
          if (name === 'laptop' && file === 'rx/c9_tissues_ref_15_smooth_muscle.webp')
            await page.screenshot({ path: '.cache/qa/tissues_muscle_cycle_laptop.png' });
          if (name === 'laptop' && file === 'rx/c9_tissues_ref_17_meristematic_cells.webp')
            await page.screenshot({ path: '.cache/qa/tissues_meristem_laptop.png' });
          if (name === 'laptop' && ['3.50', '3.52', '3.55', '3.56', '3.58'].includes(test.section))
            await page.screenshot({ path: `.cache/qa/tissues_cycle_${test.section.replace('.', '_')}_${index + 1}.png` });
          if (mobile && file === 'rx/c9_tissues_ref_10_musculoskeletal.webp') {
            const track = `.svf-plate-host[data-svf-sp="${test.spread}"] + .ev-label-key .ev-key-track`;
            const before = await page.locator(track).evaluate(el => ({ left: el.scrollLeft, width: el.clientWidth, scroll: el.scrollWidth }));
            assert.ok(before.scroll > before.width + 100, 'strip must be horizontally scrollable');
            await swipe(page, track, 230);
            const after = await page.evaluate(spread => {
              const wrap = document.querySelector(`.svf-plate-host[data-svf-sp="${spread}"]`).closest('.svf-plate-wrap');
              return { left: wrap.querySelector('.ev-key-track').scrollLeft,
                active: [...wrap.querySelectorAll('.ev-leader')].filter(e => getComputedStyle(e).display !== 'none').map(e => +e.dataset.labelIndex) };
            }, test.spread);
            assert.ok(after.left > before.left + 50, 'trusted touch swipe did not scroll external strip');
            assert.equal(after.active.length, 1); assert.notEqual(after.active[0], 0, 'visible leader did not follow strip');
            await page.locator(track).evaluate(el => { el.scrollLeft = 0; el.dispatchEvent(new Event('scroll')); });
            await page.waitForTimeout(100);
            await page.locator(`${track} .ev-key-item`).first().tap();
            await page.waitForFunction(spread => !document.querySelector(`.svf-plate-host[data-svf-sp="${spread}"] + .ev-label-key .ev-label-pop`).hidden, test.spread);
            assert.ok((await page.locator(`${track} + .ev-label-pop, .svf-plate-host[data-svf-sp="${test.spread}"] + .ev-label-key .ev-label-pop`).first().innerText()).includes('Wrist tendons'));
          }
        }
      }
      assert.equal(placements, 106); assert.equal(candidateFiles.size, 60); assert.equal(candidates, 92);
      assert.equal(prelabeledFiles.size, 4); assert.equal(textOnly, 0);
      assert.equal(cycles, 48, 'twenty-nine cycles contain 48 companion transitions');
      assert.deepEqual(pageErrors, []); assert.deepEqual(badResponses, []);
      totals[name] = { placements, candidatePlacements: candidates, uniqueCandidates: candidateFiles.size, prelabeledPlacements: prelabeled, uniquePrelabeled: prelabeledFiles.size, textOnly, cycles };
      console.log(`  ${name}: 58 plated / 106 placements · ${candidateFiles.size} unique candidates native/no-upscale (${candidates} placements) · ${prelabeledFiles.size} intrinsic-text SVGs runtime-clean · 0 text-only · 48 comparison transitions`);
      await context.close();
    }
    fs.writeFileSync('.cache/qa/tissues_native_flipbook.json', JSON.stringify({ technicalOnly: true, totals }, null, 2) + '\n');
    console.log('PASS tissues_native_flipbook: every curated Tissues placement verified on laptop + touch phone; exact roles, labels, native limits, keyboard/touch scrolling');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
