#!/usr/bin/env node
/* Browser-decoded RGBA equality, live SVG re-render and provenance gate.
 * Fifty-seven AI candidates compare lossless WebP with optional local PNG review masters.
 * Nineteen deterministic SVG candidates are re-rasterised from tracked source
 * inside Chromium and must match the shipped WebP pixel-for-pixel, even when
 * QA_IGNORE_LOCAL_MASTERS=1. This is technical QA, never scientific approval.
 */
const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
let playwright;
try { playwright = require('playwright'); } catch (_) {}
if (!playwright) {
  if (process.env.QA_REQUIRE_BROWSER === '1') throw new Error('playwright not installed');
  console.log('SKIP visual_quality_browser: playwright not installed');
  process.exit(0);
}
const base = process.env.QA_BASE || 'http://127.0.0.1:8080/';
const batchFiles = [
  'authoring/tissues_reference_batch1.json',
  'authoring/tissues_reference_batch2.json',
  'authoring/tissues_diagrams.json',
  'authoring/visual_upgrade_001_ai.json',
  'authoring/visual_upgrade_001_diagrams.json',
  'authoring/tissues_visual_upgrade_002_ai.json',
  'authoring/tissues_visual_upgrade_003_ai.json',
  'authoring/tissues_visual_upgrade_004_ai.json',
  'authoring/tissues_visual_upgrade_005_ai.json',
  'authoring/tissues_visual_upgrade_006_ai.json',
  'authoring/tissues_visual_upgrade_007_ai.json',
  'authoring/c9_mixtures_batch_001_ai.json',
  'authoring/c9_mixtures_batch_002_ai.json',
  'authoring/c9_mixtures_graph_batch.json'
];
const batches = batchFiles.map(file => JSON.parse(fs.readFileSync(file, 'utf8')));
const manifest = JSON.parse(fs.readFileSync('src/realistic_plates.json', 'utf8'));
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

(async () => {
  const browser = await playwright.chromium.launch({
    headless: true,
    ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-color-profile=srgb', '--font-render-hinting=none']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1376, height: 768 }, deviceScaleFactor: 1 });
    await page.goto(base + 'index.html?mode=2d', { waitUntil: 'domcontentloaded', timeout: 60000 });
    assert.equal(await page.evaluate(() => typeof ImageDecoder), 'function', 'ImageDecoder required for lossless-pixel QA');
    const rows = batches.flatMap(batch => batch.items
      .filter(row => row.status === 'TECHNICAL_CANDIDATE_PASS').map(row => ({ row, batch })));
    assert.equal(rows.length, 80);
    const results = [];
    for (const { row, batch } of rows) {
      const file = row.activeFile;
      const webpBytes = fs.readFileSync('assets/2d/' + file);
      assert.equal(sha256(webpBytes), row.sha256, `${file}: shipped byte hash drift`);
      if (row.source) assert.equal(sha256(fs.readFileSync(row.source)), row.sourceSha256, `${file}: tracked SVG hash drift`);
      const masterRel = row.master || row.renderedPng;
      const payload = {
        candidate: webpBytes.toString('base64'),
        master: process.env.QA_IGNORE_LOCAL_MASTERS !== '1' && masterRel && fs.existsSync(masterRel)
          ? fs.readFileSync(masterRel).toString('base64') : null,
        svg: row.source ? fs.readFileSync(row.source).toString('base64') : null
      };
      const result = await page.evaluate(async ({ candidate, master, svg }) => {
        const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const digest = async data => [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))]
          .map(x => x.toString(16).padStart(2, '0')).join('');
        async function decode(b64, type) {
          const dec = new ImageDecoder({ data: bytes(b64), type });
          await dec.tracks.ready;
          const { image: frame } = await dec.decode();
          const width = frame.visibleRect.width, height = frame.visibleRect.height;
          const raw = new Uint8Array(frame.allocationSize());
          const layout = await frame.copyTo(raw);
          const rgba = new Uint8Array(width * height * 4);
          let k = 0;
          for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
            const at = layout[0].offset + y * layout[0].stride + x * 4;
            const bgr = frame.format === 'BGRA' || frame.format === 'BGRX';
            rgba[k++] = raw[at + (bgr ? 2 : 0)]; rgba[k++] = raw[at + 1];
            rgba[k++] = raw[at + (bgr ? 0 : 2)]; rgba[k++] = bgr && frame.format.endsWith('X') ? 255 : raw[at + 3];
          }
          const sha256 = await digest(rgba);
          const rgb = new Uint8Array(width * height * 3);
          for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) { rgb[i] = rgba[j]; rgb[i + 1] = rgba[j + 1]; rgb[i + 2] = rgba[j + 2]; }
          const rgbSha256 = await digest(rgb);
          frame.close(); dec.close();
          return { width, height, rgba, sha256, rgbSha256 };
        }
        async function rasteriseSvg(b64) {
          const img = new Image();
          img.src = 'data:image/svg+xml;base64,' + b64;
          await img.decode();
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const canvas = document.createElement('canvas');
          canvas.width = 1376; canvas.height = 768;
          const ctx = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' });
          ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, 1376, 768);
          return digest(ctx.getImageData(0, 0, 1376, 768).data);
        }
        const a = await decode(candidate, 'image/webp');
        const b = master ? await decode(master, 'image/png') : null;
        const sourceRenderedSha = svg ? await rasteriseSvg(svg) : null;
        const mismatch = (() => {
          if (!b) return 0;
          if (a.width !== b.width || a.height !== b.height) return -1;
          for (let i = 0; i < a.rgba.length; i++) if (a.rgba[i] !== b.rgba[i]) return i;
          return 0;
        })();
        return { width: a.width, height: a.height, candidateSha: a.sha256, masterSha: b ? b.sha256 : null,
          candidateRgbSha: a.rgbSha256, masterRgbSha: b ? b.rgbSha256 : null, masterCompared: !!b,
          sourceRenderedSha, mismatch };
      }, payload);
      const meta = manifest.plateMeta[file];
      assert.equal(result.mismatch, 0, `${file}: decoded RGBA differs from PNG master`);
      assert.equal(result.candidateRgbSha, meta.decodedRgbSha256, `${file}: decoded RGB SHA drift`);
      assert.equal(result.candidateSha, meta.decodedRgbaSha256, `${file}: decoded RGBA SHA drift`);
      if (result.masterCompared) {
        assert.equal(result.masterRgbSha, meta.decodedRgbSha256, `${file}: master/candidate decoded RGB SHA differ`);
        assert.equal(result.candidateSha, result.masterSha, `${file}: master/candidate decoded RGBA SHA differ`);
      }
      if (row.source) assert.equal(result.sourceRenderedSha, result.candidateSha,
        `${file}: fresh Chromium rasterisation of tracked SVG differs from shipped WebP RGBA`);
      assert.equal(meta.genuine8K, false);
      results.push({ file, batch: batch.batchId, native: `${result.width}x${result.height}`, ...result });
      console.log(`  ${file}: ${row.source ? 'tracked SVG re-render RGBA-identical' : 'frozen AI candidate verified'}${result.masterCompared ? ' + local PNG RGBA-identical' : ''}`);
    }
    fs.mkdirSync('.cache/qa', { recursive: true });
    fs.writeFileSync('.cache/qa/tissues_visual_quality.json', JSON.stringify({
      technicalOnly: true, genuine8K: false, chromium: browser.version(),
      scientificApproval: 'PENDING', teacherApproval: 'PENDING', ownerApproval: 'PENDING', results
    }, null, 2) + '\n');
    const compared = results.filter(r => r.masterCompared).length;
    const svgProved = results.filter(r => r.sourceRenderedSha).length;
    console.log(`PASS visual_quality_browser (${browser.version()}): 80 WebP candidates match frozen RGB+RGBA hashes; ` +
      `${svgProved}/19 tracked SVGs freshly re-rendered pixel-identical; ${compared} optional local PNG masters also identical; ` +
      'run qa/tissues_native_detail.py for per-plate detail floors; 8K/approval claims remain blocked');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
