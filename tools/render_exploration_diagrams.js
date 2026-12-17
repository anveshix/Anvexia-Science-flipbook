#!/usr/bin/env node
/* Rasterise tracked Chapter 1 SVG masters to opaque 1376x768 PNG in Chromium. */
const fs = require('fs');
const path = require('path');
const playwright = require('playwright');

(async () => {
  const dir = 'authoring/exploration_diagrams';
  const out = path.resolve('assets/2d/gen/exploration_diagrams');
  fs.mkdirSync(out, { recursive: true });
  const browser = await playwright.chromium.launch({
    headless: true,
    ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-color-profile=srgb', '--font-render-hinting=none']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1376, height: 768 }, deviceScaleFactor: 1 });
    await page.setContent('<!doctype html><meta charset="utf-8"><title>Exploration SVG rasteriser</title>');
    for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.svg')).sort()) {
      const b64 = fs.readFileSync(path.join(dir, file)).toString('base64');
      const dataUrl = await page.evaluate(async b64 => {
        const img = new Image();
        img.src = 'data:image/svg+xml;base64,' + b64;
        await img.decode();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const canvas = document.createElement('canvas');
        canvas.width = 1376; canvas.height = 768;
        const ctx = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' });
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, 1376, 768);
        return canvas.toDataURL('image/png');
      }, b64);
      fs.writeFileSync(path.join(out, file.replace(/\.svg$/, '.png')), Buffer.from(dataUrl.split(',')[1], 'base64'));
      console.log('rendered', file);
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
