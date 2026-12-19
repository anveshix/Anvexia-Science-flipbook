#!/usr/bin/env node
/* Chromium decode proof for every active realistic 2D plate.
 * Loads each plate listed in src/plate_approval.json in a real browser,
 * awaits decode(), and compares the decoded size with the register. Also
 * checks that technical QA is not presented as blanket human approval. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
let playwright;
try { playwright = require('playwright'); } catch (_) {}
if (!playwright) {
  if (process.env.QA_REQUIRE_BROWSER === '1') { console.error('FAIL plate_approval_browser: playwright not installed'); process.exit(1); }
  console.log('SKIP plate_approval_browser: playwright not installed');
  process.exit(0);
}
const base = process.env.QA_BASE || 'http://127.0.0.1:8080/';
const register = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'plate_approval.json'), 'utf8'));

(async () => {
  const browser = await playwright.chromium.launch({
    ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [], badResponses = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) badResponses.push(`${r.status()} ${r.url()}`); });
    await page.goto(base, { waitUntil: 'load' });

    const badge = await page.evaluate(() => ({
      badge: document.querySelector('[data-i18n="draft.badge"]')?.textContent.trim() || '',
      foot: document.querySelector('[data-i18n="draft.labels"]')?.textContent.trim() || '',
      body: document.body.innerText
    }));
    assert(/TECH-QA/i.test(badge.badge) && /तकनीकी/.test(badge.badge), `badge is not scoped to technical QA: ${badge.badge}`);
    assert(/Labels checked/i.test(badge.foot) && /समीक्षा/.test(badge.foot), `footnote does not separate review tracks: ${badge.foot}`);
    assert(!/APPROVED 2D PLATE|स्वीकृत 2D पटल/i.test(badge.badge), 'badge still implies blanket approval');
    const s = register.summary;
    assert.equal(register.schema, 'anvexia/plate-approval/v3');
    assert.equal(s.ownerApproved + s.ownerApprovalPending, register.plates.length);
    assert.equal(s.ownerApproved, 385);
    assert.equal(s.ownerApprovalPending, 66);
    assert.equal(s.activeNativePlates, 0); assert.equal(s.nativeHeldPlates, 36); assert.equal(s.prelabeledPlates, 10);
    const approvalScope = register.plates.filter(p => p.sections.some(where =>
      where.chapter === 'c9_mixtures' && /^5\.(?:1[1-9]|20)$/.test(where.section)));
    assert.equal(approvalScope.length, 10, 'Chapter 5 sections 5.11–5.20 must map to exactly ten plates');
    assert(approvalScope.every(p => p.review.ownerApproval === 'APPROVED' &&
      p.review.ownerApprovedAt === '2026-12-13' && p.review.ownerApprovedBy === 'Anvexia repository owner' &&
      p.review.technicalVerification === 'PASS' && p.review.teacherApproval === 'PENDING' &&
      p.review.distributionClearance === 'NOT_CERTIFIED_BY_THIS_REGISTER'),
    'Chapter 5 owner approval must stay limited to 5.11–5.20 with teacher and distribution tracks separate');
    const pending = register.plates.filter(p => p.review.ownerApproval === 'PENDING');
    assert(pending.every(p => ['cell-direction-original-candidate', 'photographic-original-candidate', 'deterministic-svg-original-candidate'].includes(p.qualityClass) &&
      p.genuine8K === false && p.review.technicalVerification === 'PASS' &&
      p.review.teacherApproval === 'PENDING' &&
      p.review.distributionClearance === 'NOT_CERTIFIED_BY_THIS_REGISTER'),
    'original candidate plates lost their separate technical/scientific/owner review state');
    assert(register.plates.filter(p => p.prelabeled).every(p => p.labels === 0),
      'pre-labelled artwork must have zero active runtime labels');

    const files = register.plates.map(p => p.file);
    const decoded = [];
    for (let i = 0; i < files.length; i += 32) {
      const batch = files.slice(i, i + 32);
      decoded.push(...await page.evaluate(async list => {
        const out = [];
        await Promise.all(list.map(file => new Promise(resolve => {
          const img = new Image();
          img.onload = async () => {
            try { await img.decode(); out.push({ file, ok: true, w: img.naturalWidth, h: img.naturalHeight }); }
            catch (e) { out.push({ file, ok: false, error: e.message }); }
            resolve();
          };
          img.onerror = () => { out.push({ file, ok: false, error: 'image request failed' }); resolve(); };
          img.src = 'assets/2d/' + file;
        })));
        return out;
      }, batch));
    }
    assert.equal(decoded.length, register.plates.length, 'not every registered plate was decoded');
    for (const result of decoded) {
      const record = register.plates.find(p => p.file === result.file);
      assert(result.ok, `${result.file}: ${result.error || 'decode failed'}`);
      assert.equal(result.w, record.width, `${result.file}: width ${result.w} != ${record.width}`);
      assert.equal(result.h, record.height, `${result.file}: height ${result.h} != ${record.height}`);
    }
    assert.deepEqual(errors, [], `page errors: ${errors.join(' | ')}`);
    assert.deepEqual(badResponses, [], `HTTP errors: ${badResponses.join(' | ')}`);
    console.log(`PASS plate_approval_browser: ${decoded.length} plates decoded in Chromium at registered sizes · ${s.ownerApproved} owner-approved / ${s.ownerApprovalPending} PENDING · TECH-QA badge is non-misleading · no page or HTTP errors`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
