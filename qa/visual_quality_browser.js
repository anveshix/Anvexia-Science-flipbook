#!/usr/bin/env node
/* Browser-decoded RGBA equality and native-detail gate for original Tissues plates.
 * This proves lossless pixels and objective texture/detail only; it never grants
 * scientific, teacher, owner or rights approval.
 */
const assert = require('assert');
const fs = require('fs');
let playwright;
try { playwright = require('playwright'); } catch (_) {}
if (!playwright) {
  if (process.env.QA_REQUIRE_BROWSER === '1') throw new Error('playwright not installed');
  console.log('SKIP visual_quality_browser: playwright not installed');
  process.exit(0);
}
const base = process.env.QA_BASE || 'http://127.0.0.1:8080/';
const batch = JSON.parse(fs.readFileSync('authoring/tissues_reference_batch1.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('src/realistic_plates.json', 'utf8'));

(async () => {
  const browser = await playwright.chromium.launch({
    headless: true,
    ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(base + 'index.html?mode=2d', { waitUntil: 'domcontentloaded', timeout: 60000 });
    assert.equal(await page.evaluate(() => typeof ImageDecoder), 'function', 'ImageDecoder required for lossless-pixel QA');
    const rows = batch.items.filter(row => row.status === 'TECHNICAL_CANDIDATE_PASS');
    const results = [];
    for (const row of rows) {
      const file = row.activeFile;
      const payload = {
        candidate: fs.readFileSync('assets/2d/' + file).toString('base64'),
        master: process.env.QA_IGNORE_LOCAL_MASTERS !== '1' && fs.existsSync(row.master) ? fs.readFileSync(row.master).toString('base64') : null
      };
      const result = await page.evaluate(async ({ candidate, master }) => {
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
        const a = await decode(candidate, 'image/webp');
        const b = master ? await decode(master, 'image/png') : null;
        const mismatch = (() => {
          if (!b) return 0;
          if (a.width !== b.width || a.height !== b.height) return -1;
          for (let i = 0; i < a.rgba.length; i++) if (a.rgba[i] !== b.rgba[i]) return i;
          return 0;
        })();
        return { width: a.width, height: a.height, candidateSha: a.sha256, masterSha: b ? b.sha256 : null, candidateRgbSha: a.rgbSha256, masterRgbSha: b ? b.rgbSha256 : null, masterCompared: !!b,
          mismatch };
      }, payload);
      const meta = manifest.plateMeta[file];
      assert.equal(result.mismatch, 0, `${file}: decoded RGBA differs from PNG master`);
      assert.equal(result.candidateRgbSha, meta.decodedRgbSha256, `${file}: decoded RGB SHA drift`);
      assert.equal(result.candidateSha, meta.decodedRgbaSha256, `${file}: decoded RGBA SHA drift`);
      if (result.masterCompared) {
        assert.equal(result.masterRgbSha, meta.decodedRgbSha256, `${file}: master/candidate decoded RGB SHA differ`);
        assert.equal(result.candidateSha, result.masterSha, `${file}: master/candidate decoded RGBA SHA differ`);
      }
      assert.equal(meta.genuine8K, false);
      results.push({ file, native: `${result.width}x${result.height}`, ...result });
      console.log(`  ${file}: ${result.masterCompared ? 'RGBA-identical to local PNG master' : 'frozen decoded RGB+RGBA hashes verified (local-only master absent)'}`);
    }
    fs.mkdirSync('.cache/qa', { recursive: true });
    fs.writeFileSync('.cache/qa/tissues_visual_quality.json', JSON.stringify({ technicalOnly: true, genuine8K: false,
      scientificApproval: 'PENDING', teacherApproval: 'PENDING', ownerApproval: 'PENDING', results }, null, 2) + '\n');
    const compared = results.filter(r => r.masterCompared).length;
    console.log(`PASS visual_quality_browser: ${rows.length} WebP candidates match frozen decoded RGB+RGBA hashes (${compared} also RGBA-identical to local PNG masters); run qa/tissues_native_detail.py for the independent detail floor; 8K/approval claims remain blocked`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
