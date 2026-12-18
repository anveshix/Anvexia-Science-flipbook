#!/usr/bin/env node
/* Exhaustive Chromium QA for the curated six-spread Exploration flipbook.
 * Covers 6 spreads / 11 placements, all 6 new native candidates plus the reused native botanical plate, five
 * comparison transitions across three cycles and all six live A3 labs.
 */
const assert = require('assert');
const fs = require('fs');
let playwright;
try { playwright = require('playwright'); } catch (_) {}
if (!playwright) {
  if (process.env.QA_REQUIRE_BROWSER === '1') throw new Error('playwright not installed');
  console.log('SKIP exploration_native_flipbook: playwright not installed'); process.exit(0);
}
const base = process.env.QA_BASE || 'http://127.0.0.1:8080/';
const manifest = JSON.parse(fs.readFileSync('src/realistic_plates.json', 'utf8'));
const visualMap = JSON.parse(fs.readFileSync('authoring/exploration_visual_map.json', 'utf8')).sections;
const sectionNumbers = Object.keys(visualMap).sort((a, b) => {
  const [am, an] = a.split('.').map(Number), [bm, bn] = b.split('.').map(Number);
  return am - bm || an - bn;
});
assert.equal(sectionNumbers.length, 6);
const cases = sectionNumbers.map((section, spread) => ({
  spread: spread, section,
  files: manifest.assets.c9_exploration[section] || [],
  status: visualMap[section].status
}));
assert.equal(cases.filter(c => c.files.length).length, 6);
assert.equal(cases.reduce((n, c) => n + c.files.length, 0), 11);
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
        await page.evaluate(spread => SCIVERSE.openFlipbook('c9_exploration', spread), test.spread);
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
            const policy = EVRASTER.policyFor('c9_exploration', section);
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
              if (EVLABEL.has(EVPLATE_KEY('c9_exploration', file)) || key || svg || wrap.querySelector('[data-ev-labels]')) errors.push('pre-labelled art exposes runtime labels');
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
          if (name === 'laptop')
            await page.screenshot({ path: `.cache/qa/exploration_${test.section.replace('.', '_')}_${index + 1}_laptop.png` });
          if (mobile && file === 'rx/c9_exploration_1_4_weather_prediction.webp') {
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
            const popText = await page.locator(`${track} + .ev-label-pop, .svf-plate-host[data-svf-sp="${test.spread}"] + .ev-label-key .ev-label-pop`).first().innerText();
            assert.ok(manifest.labels[file].some(label => popText.includes(label.info_en) && popText.includes(label.info_hi)),
              `bilingual popover mismatch: ${popText}`);
          }
        }
      }
      assert.equal(placements, 11); assert.equal(candidateFiles.size, 7); assert.equal(prelabeledFiles.size, 0); assert.equal(textOnly, 0);
      assert.equal(cycles, 5, 'three cycles contain five companion transitions');
      for (const file of ['rx/c9_exploration_1_2_cricket_point_mass.webp', 'rx/c9_exploration_1_2_bicycle_commute.webp',
        'rx/c9_exploration_1_2_saha_stellar_model.webp', 'rx/c9_exploration_1_4_weather_prediction.webp',
        'rx/c9_exploration_1_5_solar_eclipse_shadows.webp', 'rx/c9_exploration_1_6_mask_filtration.webp']) assert(candidateFiles.has(file));
      assert.deepEqual(pageErrors, []); assert.deepEqual(badResponses, []);
      totals[name] = { placements, candidatePlacements: candidates, uniqueCandidates: candidateFiles.size, prelabeledPlacements: prelabeled, uniquePrelabeled: prelabeledFiles.size, textOnly, cycles };
      console.log(`  ${name}: 6 plated / 11 placements · ${candidateFiles.size} unique candidates native/no-upscale (${candidates} placements) · ${prelabeledFiles.size} pre-labelled plates · 0 text-only · 5 comparison transitions`);
      if (name === 'laptop') {
        await page.goto(base + 'index.html?mode=3d', { waitUntil: 'load', timeout: 60000 });
        await page.evaluate(() => { if (window.SCIVERSE?.closeFlipbook) SCIVERSE.closeFlipbook(); setLanguage('both'); openChapter('c9_exploration'); WORLD.jumpTo(0); });
        await page.locator('[data-panel="right"]').click();
        await page.waitForFunction(() => {
          const r = document.querySelector('#meterCard')?.getBoundingClientRect();
          return r && r.width > 180 && r.height > 100 && getComputedStyle(document.querySelector('#meterCard')).display !== 'none';
        });
        const challengeInputs = [{ p: 5 }, { d: 4, v: 6, s: 12 }, { d: 180 },
          { p: 5 }, { r: 14, v: 0.4, b: 3 }, { p: 5 }];
        for (let i = 0; i < 6; i++) {
          await page.evaluate(index => { openChapter('c9_exploration'); WORLD.jumpTo(index); }, i);
          await page.waitForFunction(index => EV.world?.id === 'c9_exploration' && WORLD.index === index &&
            document.querySelectorAll('[data-cid]').length === EV.world.spreads[index].scene.controls.length, i);
          const baseState = await page.evaluate(index => {
            const sp = EV.world.spreads[index], st = WORLD.getState(), model = evalModel(sp, st.params);
            return { id: sp.id, controls: [...document.querySelectorAll('[data-cid]')].map(el => ({
              id: el.dataset.cid, min: +el.min, max: +el.max, step: +el.step, value: +el.value,
              label: el.closest('.ctrl').querySelector('label').textContent })),
              readouts: model.readouts.map(r => r.value + ' ' + r.unit),
              expectedControls: sp.scene.controls.map(c => ({ id: c.id, min: c.min, max: c.max, step: c.step, value: c.value })),
              overflow: document.querySelector('#meterCard').scrollWidth > document.querySelector('#meterCard').clientWidth + 2 };
          }, i);
          assert.equal(baseState.id, `c9_exploration_1_${i + 1}`);
          assert.deepEqual(baseState.controls.map(({ label, ...c }) => c), baseState.expectedControls);
          assert(baseState.controls.every(c => /[ऀ-ॿ]/.test(c.label)), `§1.${i + 1}: Hindi slider label missing (${JSON.stringify(baseState.controls)})`);
          assert(!baseState.overflow, `§1.${i + 1}: meter card horizontal overflow`);
          assert(await page.locator('#meterCard').isVisible(), `§1.${i + 1}: live control dock is hidden`);
          const visibleControls = await page.locator('#meterCard [data-cid]').evaluateAll(els => els.every(el => {
            const r = el.getBoundingClientRect(); return r.width > 40 && r.height >= 6 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && getComputedStyle(el).visibility !== 'hidden';
          }));
          assert(visibleControls, `§1.${i + 1}: sliders are not visibly reachable`);
          if (i === 1) assert.deepEqual(baseState.readouts, ['12 min', '4 min', '16 min']);
          if (i === 2) assert.deepEqual(baseState.readouts, ['500 s', '8.34 min']);
          if (i === 4) assert.deepEqual(baseState.readouts, ['20160 breaths/day', '10080 L/day', '8640 L/day', '1440 L/day']);
          for (const [id, value] of Object.entries(challengeInputs[i])) {
            await page.locator(`[data-cid="${id}"]`).evaluate((el, v) => {
              el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true }));
            }, value);
          }
          await page.waitForFunction(() => document.querySelector('#challengeBox')?.classList.contains('done'));
          const reached = await page.evaluate(index => {
            const sp = EV.world.spreads[index], st = WORLD.getState(), model = evalModel(sp, st.params);
            return { target: sp.challenge.target, value: model[sp.challenge.target.key],
              light: model.readouts.map(r => r.value + ' ' + r.unit) };
          }, i);
          assert(reached.target.op !== 'gte' || reached.value >= reached.target.value);
          assert(reached.target.op !== 'lte' || reached.value <= reached.target.value);
          if (i === 2) assert.equal(reached.light[0], '600 s');
          await page.screenshot({ path: `.cache/qa/exploration_lab_1_${i + 1}_laptop.png` });
        }
        console.log('  laptop A3 UI: 6/6 custom labs · bilingual controls · worked readouts · live slider challenges reached');
      }
      await context.close();
    }
    fs.writeFileSync('.cache/qa/exploration_native_flipbook.json', JSON.stringify({ technicalOnly: true, totals }, null, 2) + '\n');
    console.log('PASS exploration_native_flipbook: every curated Exploration placement and all six live A3 labs verified on Chromium; laptop + touch phone geometry/roles/labels');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
