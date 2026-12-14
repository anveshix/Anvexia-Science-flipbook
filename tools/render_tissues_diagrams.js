#!/usr/bin/env node
/* Rasterise tracked SVG masters to opaque 1376x768 PNG using Chromium's SVG engine. */
const fs = require('fs');
const path = require('path');
const playwright = require('playwright');

(async () => {
  const out = path.resolve(process.argv[2] || 'assets/2d/gen/tissues_diagrams');
  fs.mkdirSync(out, { recursive: true });
  const dir = 'authoring/tissues_diagrams';
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.svg')).sort();
  const browser = await playwright.chromium.launch({
    headless: true,
    ...(process.env.QA_CHROMIUM_EXECUTABLE ? { executablePath: process.env.QA_CHROMIUM_EXECUTABLE } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-color-profile=srgb', '--font-render-hinting=none']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1376, height: 768 }, deviceScaleFactor: 1 });
    await page.setContent('<!doctype html><meta charset="utf-8"><title>SVG rasteriser</title>');
    for (const file of files) {
      const b64 = fs.readFileSync(path.join(dir, file)).toString('base64');
      const dataUrl = await page.evaluate(async ({ b64 }) => {
        const img = new Image();
        img.src = 'data:image/svg+xml;base64,' + b64;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = 1376; canvas.height = 768;
        const ctx = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' });
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, 1376, 768);
        return canvas.toDataURL('image/png');
      }, { b64 });
      fs.writeFileSync(path.join(out, file.replace(/\.svg$/, '.png')), Buffer.from(dataUrl.split(',')[1], 'base64'));
      console.log('rendered', file);
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
