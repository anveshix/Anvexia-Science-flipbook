#!/usr/bin/env node
/* Cross-surface acceptance: wide-zoom notes, live resize, and projected 3D-page
 * external leaders during real orbit/zoom. Screenshots are opt-in. */
const assert = require('assert');
const fs = require('fs');
let playwright;
try { playwright = require('playwright'); } catch (_) {}
if (!playwright) {
  if (process.env.QA_REQUIRE_BROWSER === '1') throw new Error('playwright not installed');
  console.log('SKIP visual_callout_surfaces: playwright not installed'); process.exit(0);
}
const base = process.env.QA_BASE || 'http://127.0.0.1:8080/';
const file = 'rx/c9_tissues_ref_34_neuron_atlas.webp';
const launch = {
  headless: true,
  ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
};
const settle = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

async function auditZoomResize(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(() => { try { localStorage.removeItem('evLabelsOn'); } catch (_) {} });
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(base + '?mode=2d', { waitUntil: 'load', timeout: 60000 });
    await page.evaluate(file => { setLanguage('both'); EVZOOM.openImg('assets/2d/' + file, 'Neuron', file); EVLABEL.setEnabled(true); }, file);
    await page.locator('.evzoom-picture .ev-rail-right .ev-key-item').last().click(); await settle(page);
    const inspect = () => page.evaluate(file => {
      const host = document.querySelector('.evzoom-picture'), img = host.querySelector('img'), meta = EVRASTER.metaFor(file, img);
      const ir = img.getBoundingClientRect(), w = Math.min(ir.width, ir.height * meta.width / meta.height), h = w / (meta.width / meta.height);
      const art = { left: ir.left + (ir.width - w) / 2, right: ir.left + (ir.width + w) / 2, top: ir.top + (ir.height - h) / 2, bottom: ir.top + (ir.height + h) / 2, width: w, height: h };
      const pop = host.querySelector('.ev-label-pop'), pr = pop.getBoundingClientRect();
      const overlap = pr.left < art.right && art.left < pr.right && pr.top < art.bottom && art.top < pr.bottom;
      return { side: host.classList.contains('ev-side-callouts'),
        leaders: [...host.querySelectorAll('.ev-leader')].filter(e => getComputedStyle(e).display !== 'none').length,
        railsVisible: [...host.querySelectorAll('.ev-callout-rail')].filter(e => !e.hidden).length,
        inTrack: host.querySelectorAll('.ev-key-track > .ev-key-item').length,
        expandedMatchesArrow: pop.hidden || (()=>{const expanded=host.querySelector('.ev-key-item[aria-expanded="true"]'),visible=[...host.querySelectorAll('.ev-leader')].filter(e=>getComputedStyle(e).display!=='none');return !!expanded&&expanded.dataset.arrowVisible==='true'&&(host.classList.contains('ev-side-callouts')||(visible.length===1&&visible[0].dataset.labelIndex===expanded.dataset.labelIndex))})(),
        noteHidden: pop.hidden, overlap, artHeight: Math.round(art.height), note: pop.textContent };
    }, file);
    const wide = await inspect();
    assert.ok(wide.side && wide.leaders === 7 && wide.railsVisible === 2 && !wide.noteHidden && wide.expandedMatchesArrow && !wide.overlap && wide.artHeight > 350, JSON.stringify(wide));
    assert.ok(wide.note.includes('Axon terminals') && wide.note.includes('अक्षतंतु के अंतिम सिरे'));
    if (process.env.QA_SCREENSHOTS === '1') { fs.mkdirSync('.cache/qa', { recursive: true }); await page.screenshot({ path: '.cache/qa/tissues_zoom_note_desktop.png' }); }
    await page.setViewportSize({ width: 720, height: 820 }); await page.waitForTimeout(250); await settle(page);
    const narrow = await inspect();
    assert.ok(!narrow.side && narrow.leaders === 1 && narrow.railsVisible === 0 && narrow.inTrack === 7 && !narrow.noteHidden && narrow.expandedMatchesArrow && !narrow.overlap && narrow.artHeight > 120, JSON.stringify(narrow));
    if (process.env.QA_SCREENSHOTS === '1') await page.screenshot({ path: '.cache/qa/tissues_zoom_note_narrow.png' });
    await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(250); await settle(page);
    const restored = await inspect();
    assert.ok(restored.side && restored.leaders === 7 && restored.railsVisible === 2 && !restored.noteHidden && restored.expandedMatchesArrow && !restored.overlap, JSON.stringify(restored));
    assert.deepEqual(errors, []);
    console.log('zoom resize: 7-leader wide gutters + normal-flow note → 1-leader narrow strip → wide restore PASS');
  } finally { await context.close(); }
}

async function auditProjectedDraft(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(() => { try { localStorage.removeItem('evLabelsOn'); } catch (_) {} });
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(base + '?mode=3d&world=c9_tissues&spread=33', { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => EV.world?.id === 'c9_tissues' && WORLD.index === 33 && EVRASTER.isVisible(), null, { timeout: 30000 });
    const clean = await page.evaluate(() => !document.querySelector('#aiDraftPlate .ev-leader-layer') || document.querySelector('#aiDraftPlate .ev-leader-layer').hasAttribute('hidden'));
    assert.ok(clean, '3D draft must open without arrows until Labels is requested');
    await page.evaluate(() => { setLanguage('both'); EVLABEL.setEnabled(true); }); await page.waitForTimeout(300); await settle(page);
    const inspect = () => page.evaluate(file => {
      const stage = document.querySelector('#stage'), root = document.querySelector('#aiDraftPlate'), host = root.querySelector('.ai-draft-visual');
      const img = host.querySelector('img'), svg = root.querySelector('.ev-leader-layer'), meta = EVRASTER.metaFor(file, img);
      const sr = stage.getBoundingClientRect(), matrix = new DOMMatrix(getComputedStyle(root).transform), corners = WORLD.draftPlateCorners();
      const divide = p => ({ x:p.x/p.w, y:p.y/p.w });
      const projectedPoints = [[0,0],[708,0],[708,610],[0,610]].map(([x,y]) => divide(matrix.transformPoint(new DOMPoint(x,y))));
      const projected = projectedPoints.map((p,i) => Math.hypot(p.x - corners[i].x, p.y - corners[i].y));
      function local(el) {
        let x = el.offsetLeft || 0, y = el.offsetTop || 0, n = el.offsetParent;
        while (n && n !== root) { x += n.offsetLeft || 0; y += n.offsetTop || 0; n = n.offsetParent; }
        for (let p = el.parentElement; p && p !== root; p = p.parentElement) { x -= p.scrollLeft || 0; y -= p.scrollTop || 0; }
        return { x, y, w: el.offsetWidth, h: el.offsetHeight };
      }
      const br = local(img), ar = meta.width / meta.height, iw = Math.min(br.w, br.h * ar), ih = iw / ar;
      const art = { x: br.x + (br.w - iw) / 2, y: br.y + (br.h - ih) / 2, w: iw, h: ih };
      const visible = [...svg.querySelectorAll('.ev-leader')].filter(e => getComputedStyle(e).display !== 'none');
      const leaderErrors = [];
      for (const leader of visible) {
        const idx = +leader.dataset.labelIndex, ordered = EV_LABEL_DATA[file].map((spec,index)=>({spec,index})).sort((a,b)=>a.spec.anchor_x-b.spec.anchor_x||a.index-b.index);
        const spec = ordered[idx].spec, d = leader.querySelector('.ev-leader-path').getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number);
        const localExpected = { x: art.x + spec.anchor_x / meta.labelWidth * art.w, y: art.y + spec.anchor_y / meta.labelHeight * art.h };
        const screenExpected = divide(matrix.transformPoint(new DOMPoint(root.clientLeft + localExpected.x, root.clientTop + localExpected.y)));
        const dotRect = leader.querySelector('.ev-leader-target').getBoundingClientRect();
        const actual = { x:(dotRect.left+dotRect.right)/2, y:(dotRect.top+dotRect.bottom)/2 };
        const localMiss = Math.hypot(d[2]-localExpected.x,d[3]-localExpected.y);
        const distance = Math.hypot(sr.left + screenExpected.x - actual.x, sr.top + screenExpected.y - actual.y);
        if (distance > 2 || localMiss > .1) leaderErrors.push({ idx, distance, localMiss });
      }
      const strip = document.querySelector('#pageBar .pdots'), active = strip.querySelector('.pdot.on'), a = active.getBoundingClientRect(), s = strip.getBoundingClientRect();
      const pop = root.querySelector('.ev-label-pop'), pr = pop.getBoundingClientRect(), rr = root.getBoundingClientRect();
      return { stageScroll: [stage.scrollLeft,stage.scrollTop], maxCornerError: Math.max(...projected), leaders: visible.length,
        leaderErrors, activeDotVisible: a.left >= s.left - 1 && a.right <= s.right + 1, root: [Math.round(rr.left),Math.round(rr.right)],
        noteHidden: pop.hidden, noteInsideRoot: pop.hidden || (pr.top >= rr.top && pr.bottom <= rr.bottom + 1), transform: root.style.transform };
    }, file);
    let state = await inspect();
    assert.deepEqual(state.stageScroll, [0,0]); assert.ok(state.maxCornerError < 1.5, JSON.stringify(state));
    assert.equal(state.leaders, 1); assert.deepEqual(state.leaderErrors, []); assert.ok(state.activeDotVisible); assert.ok(state.root[0] > 500 && state.root[1] < 1440);
    if (process.env.QA_SCREENSHOTS === '1') { fs.mkdirSync('.cache/qa', { recursive: true }); await page.screenshot({ path: '.cache/qa/tissues_draft3d.png', timeout: 90000 }); }
    await page.locator('#aiDraftPlate .ev-key-item').nth(1).click(); await settle(page); state = await inspect();
    assert.ok(!state.noteHidden && state.noteInsideRoot && state.maxCornerError < 1.5 && !state.leaderErrors.length, JSON.stringify(state));
    await page.keyboard.press('Escape'); await settle(page); assert.ok((await inspect()).noteHidden);

    if (await page.evaluate(() => WORLD.getShot() === 'board')) await page.locator('#btnBoard').click();
    if (await page.evaluate(() => WORLD.getShot() === 'read')) await page.locator('#btnShotTop').click();
    await page.waitForTimeout(1400); await settle(page);
    const beforeOrbit = (await inspect()).transform;
    await page.mouse.move(300, 310); await page.mouse.down(); await page.mouse.move(390, 340, { steps: 10 }); await page.mouse.up();
    await page.waitForTimeout(800); const afterOrbit = await inspect();
    assert.notEqual(afterOrbit.transform, beforeOrbit, 'real pointer orbit did not update projected plate');
    if (process.env.QA_SCREENSHOTS === '1') await page.screenshot({ path: '.cache/qa/tissues_draft3d_orbit.png', timeout: 90000 });
    assert.ok(afterOrbit.maxCornerError < 1.5 && !afterOrbit.leaderErrors.length && afterOrbit.stageScroll[0] === 0, JSON.stringify(afterOrbit));
    await page.mouse.move(300, 310); await page.mouse.wheel(0, -260); await page.waitForTimeout(900);
    const afterWheel = await inspect();
    assert.notEqual(afterWheel.transform, afterOrbit.transform, 'real wheel zoom did not update projected plate');
    assert.ok(afterWheel.maxCornerError < 1.5 && !afterWheel.leaderErrors.length && afterWheel.stageScroll[0] === 0, JSON.stringify(afterWheel));
    assert.deepEqual(errors, []);
    console.log(`3D draft projection: corner error <1.5px · native-anchor SVG alignment · note/Escape · pager isolation · real orbit + wheel zoom PASS`);
  } finally { await context.close(); }
}

(async () => {
  const browser = await playwright.chromium.launch(launch);
  try { await auditZoomResize(browser); await auditProjectedDraft(browser); console.log('PASS visual_callout_surfaces'); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
