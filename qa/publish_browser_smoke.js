#!/usr/bin/env node
/* Real Chromium checks against a served, extracted publish ZIP (QA_BASE).
 * Requires Playwright and an installed Chromium; QA_REQUIRE_BROWSER=1 makes
 * a missing Playwright dependency an error instead of a source-only skip.
 * QA_CHROMIUM_EXECUTABLE can point to a local Chromium headless binary.
 */
const assert = require('assert');
let playwright;
try { playwright = require('playwright'); } catch (_) {}
if (!playwright) {
  if (process.env.QA_REQUIRE_BROWSER === '1') { console.error('FAIL publish_browser_smoke: playwright not installed'); process.exit(1); }
  console.log('SKIP publish_browser_smoke: playwright not installed'); process.exit(0);
}
const base = process.env.QA_BASE || 'http://127.0.0.1:8080/';
const options = {
  ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
};

(async () => {
  const browser = await playwright.chromium.launch(options);
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [], badResponses = [], external = new Set();
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (new URL(r.url()).origin !== new URL(base).origin && /^https?:/.test(r.url())) external.add(r.url()); });
    page.on('response', r => { if (r.status() >= 400) badResponses.push(`${r.status()} ${r.url()}`); });
    await page.goto(base + '?mode=2d', { waitUntil: 'load' });
    await page.locator('#btnFlipbookTop').click();
    assert(await page.locator('#svFlipbookModal').isVisible());
    await page.locator('#svFlipChapter').selectOption('c9_cell');
    await page.waitForFunction(() => document.querySelector('#svFlipCounter').textContent.includes('2.1'));
    const host = page.locator('.svf-plate-host[data-svf-sp="0"]');
    await host.locator('img').waitFor({ state: 'visible' });
    await page.locator('[data-svf-zoom="0"]').click();
    assert(await page.locator('.evzoom').isVisible());
    /* Labels are opt-in: enable external arrows + figure key, then open a note. */
    const zoomLabels = page.locator('.evzoom [data-ev-labels]');
    if (await zoomLabels.getAttribute('aria-pressed') !== 'true') await zoomLabels.click();
    await page.locator('.evzoom .ev-key-item').first().click();
    assert(await page.locator('.evzoom .ev-label-pop').isVisible());
    await page.locator('.evzoom-close').click();
    // Expanded Cell 2.1 has one curated realistic plate, so no cycle control
    // should be offered. Cell 2.3 (index 2) has two and exercises the contract.
    assert.equal(await page.locator('[data-svf-cycle="0"]').count(), 0, 'single-plate spread rendered a cycle control');
    await page.evaluate(() => SCIVERSE.openFlipbook('c9_cell', 2));
    await page.waitForFunction(() => document.querySelector('#svFlipCounter').textContent.includes('2.3'));
    const cycleHost = page.locator('.svf-plate-host[data-svf-sp="2"]');
    const before = await cycleHost.locator('img').getAttribute('src');
    await page.locator('[data-svf-cycle="2"]').click();
    await page.waitForFunction(old => document.querySelector('.svf-plate-host[data-svf-sp="2"] img').getAttribute('src') !== old, before);
    assert.notEqual(await cycleHost.locator('img').getAttribute('src'), before);
    const selected = await cycleHost.locator('img').getAttribute('src');
    await page.locator('#svFlipLangBtn').click();
    assert.equal(await cycleHost.locator('img').getAttribute('src'), selected, 'same chapter lost its image selection on language rebuild');
    for (let i = 0; i < 3 && await page.evaluate(() => EV.lang) !== 'both'; i++) await page.locator('#svFlipLangBtn').click();
    assert.equal(await page.evaluate(() => EV.lang), 'both');
    // A fresh chapter should start with its own first image, not inherit
    // another chapter's supplement index.
    await page.locator('#svFlipChapter').selectOption('c10_carbon');
    const newChapterSrc = await page.locator('.svf-plate-host[data-svf-sp="0"] img').getAttribute('src');
    const expectedFirst = await page.evaluate(() => EVPLATE_SRC('c10_carbon', EVRASTER.filesFor('c10_carbon', getWorld('c10_carbon').spreads[0].section)[0]));
    if (newChapterSrc !== expectedFirst) errors.push(`Chapter switch inherited image cycle: got ${newChapterSrc}, expected ${expectedFirst}`);
    // Return to Cell for the remaining control checks.
    await page.reload({ waitUntil: 'load' });
    await page.locator('#btnFlipbookTop').click();
    await page.locator('#svFlipChapter').selectOption('c9_cell');
    await page.locator('#svFlipLangBtn').click();
    assert.equal(await page.evaluate(() => EV.lang), 'hi');
    await page.locator('#svFlipLangBtn').click();
    assert.equal(await page.evaluate(() => EV.lang), 'en');
    await page.locator('#svFlipLangBtn').click();
    assert.equal(await page.evaluate(() => EV.lang), 'both');
    /* questions are collected at the end of the chapter; answer one there */
    await page.evaluate(() => SCIVERSE.openFlipbook('c9_cell', 'questions'));
    await page.waitForSelector('.svf-qpage .svf-qopt', {timeout: 10000});
    await page.locator('.svf-qpage .svf-qopt').first().click();
    assert(await page.locator('.svf-qpage .svf-qwhy').first().isVisible(), 'answer explanation not shown');
    await page.evaluate(() => SCIVERSE.openFlipbook('c9_cell', 0));
    await page.waitForTimeout(400);
    await page.locator('#svFlipNext').click();
    await page.waitForFunction(() => document.querySelector('#svFlipCounter').textContent.includes('2.2'), null, { timeout: 5000 });
    await page.locator('#svFlipClose').click();
    await page.locator('#svLibSearchBtn').click();
    for (const term of ['cell', 'कोशिका']) {
      await page.locator('#svSearchInput').fill(term);
      await page.waitForSelector('#svSearchResults .sv-hit');
      assert((await page.locator('#svSearchResults .sv-hit').count()) > 0, `no search result for ${term}`);
    }
    // In 2D-only mode the "Open" action routes to the flipbook and the
    // redundant 2D button is intentionally hidden.
    await page.locator('#svSearchResults button[data-hit-3d]').first().click();
    if (!(await page.locator('#svFlipbookModal').isVisible())) errors.push('Search result Open did not open the flipbook in 2D mode');
    // Clear the illustration cycle index before testing first views.
    await page.reload({ waitUntil: 'load' });

    // Exercise every first-view plate through the actual flipbook DOM against
    // the extracted archive. openFlipbook is used for coverage, not as a claim
    // that every navigation path has been manually exercised.
    const chapters = await page.evaluate(() => CATALOGUE_ALL.map(c => [c.id, getWorld(c.id).spreads.length]));
    let views = 0, platedViews = 0, holdViews = 0, textOnlyViews = 0;
    for (const [id, count] of chapters) {
      for (let i = 0; i < count; i++) {
        await page.evaluate(([id, i]) => SCIVERSE.openFlipbook(id, i), [id, i]);
        const headings = await page.evaluate(([id, i]) => ({
          section: document.querySelector(`.svf-left-page[data-spread="${i}"] .svf-sec`)?.textContent,
          figure: document.querySelector(`.svf-right-page[data-spread="${i}"] .svf-sec`)?.textContent,
          expected: getWorld(id).spreads[i].section,
          counter: document.querySelector('#svFlipCounter').textContent
        }), [id, i]);
        assert.equal(headings.section, headings.expected, `${id} spread ${i}: section heading`);
        assert(headings.figure?.includes(headings.expected) && !/[§$�]/.test(headings.figure), `${id} spread ${i}: figure heading ${headings.figure}`);
        assert(headings.counter.startsWith(headings.expected + ' ·'), `${id} spread ${i}: counter ${headings.counter}`);
        const image = await page.evaluate(async ([id, i]) => {
          const img = document.querySelector(`.svf-plate-host[data-svf-sp="${i}"] img`);
          const section = getWorld(id).spreads[i].section, policy = EVRASTER.policyFor(id, section);
          const fallback = document.querySelector(`.svf-right-page[data-spread="${i}"] .svf-plate-fallback`);
          if (!img) {
            if (fallback && (policy?.status === 'ORIGINAL_REQUIRED_HOLD' || policy?.status === 'TEXT_OR_EXERCISE_NO_PLATE'))
              return { policyOnly: true, status: policy.status, fallbackStatus: fallback.dataset.visualStatus,
                substituteControls: fallback.parentElement.querySelectorAll('[data-ev-labels],.svf-zoom').length };
            return { error: 'no image element or explicit visual policy', section, policy };
          }
          try { await img.decode(); } catch (e) { return { error: e.message, src: img.src }; }
          return { src: img.getAttribute('src'), width: img.naturalWidth, height: img.naturalHeight,
            missing: img.closest('.svf-plate-wrap').classList.contains('svf-missing') };
        }, [id, i]);
        if (image.policyOnly) {
          assert.equal(image.status, image.fallbackStatus, `${id} spread ${i}: fallback/policy status mismatch`);
          assert.equal(image.substituteControls, 0, `${id} spread ${i}: policy-only spread exposes substitute controls`);
          if (image.status === 'ORIGINAL_REQUIRED_HOLD') holdViews++; else textOnlyViews++;
        } else {
          assert(!image.error && image.width > 0 && image.height > 0 && !image.missing && image.src.includes('/rx/'),
            `${id} spread index ${i}: ${JSON.stringify(image)}`);
          platedViews++;
        }
        views++;
      }
    }
    assert.equal(views, 345); assert.equal(platedViews, 327); assert.equal(holdViews, 13); assert.equal(textOnlyViews, 5);
    console.log(`Checked Chromium ${browser.version()}: 33 chapters / ${platedViews} native plates + ${holdViews} original-art holds + ${textOnlyViews} text-led views (${views} total); navigation, zoom, opt-in labels, image cycle, prediction and EN/HI controls exercised`);
    if (errors.length || badResponses.length || external.size) {
      console.error('FAIL publish_browser_smoke:', JSON.stringify({ errors, badResponses, external: [...external] }, null, 2));
      process.exitCode = 1;
    } else {
      console.log('PASS publish_browser_smoke: search and all checks passed; no page/HTTP/external-request errors');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
