#!/usr/bin/env node
/* Render a Try-It lab offscreen to PNG using jsdom + @napi-rs/canvas.
   Usage: node tools/render_lab.js <spreadId> [out.png] [frames] [sliderVals csv]
   Drives N animation frames, optionally sweeps sliders, then exports the canvas. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { JSDOM } = require("jsdom");
const { createCanvas } = require("@napi-rs/canvas");

const ROOT = path.resolve(__dirname, "..");
const id = process.argv[2] || "c10_electricity_11_3";
const out = process.argv[3] || path.join(ROOT, "artifacts", `lab_${id}.png`);
const frames = parseInt(process.argv[4] || "90", 10);
const sliderVals = (process.argv[5] || "").split(",").filter(Boolean).map(Number);

const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const m = html.match(/<script>\s*const EVSIMS=[\s\S]*?<\/script>/);
if (!m) { console.error("EVSIMS block missing"); process.exit(1); }
const code = m[0].replace(/^<script>\s*/, "").replace(/<\/script>$/, "");

const dom = new JSDOM('<!doctype html><html><body><div id="mount"></div></body></html>', { pretendToBeVisual: true });
const { window } = dom;
const { document } = window;

/* real napi canvas behind the lab's2d context */
let napi = createCanvas(640, 400);
let nctx = napi.getContext("2d");
function wrapCtx(ctx) {
  const cache = new Map();
  return new Proxy(ctx, {
    get(t, k) {
      if (k === "canvas") return { width: napi.width, height: napi.height };
      if (typeof t[k] === "function") {
        if (!cache.has(k)) cache.set(k, t[k].bind(t));
        return cache.get(k);
      }
      return t[k];
    },
    set(t, k, v) { t[k] = v; return true; }
  });
}
window.HTMLCanvasElement.prototype.getContext = function () {
  if (!this.__napi) {
    this.__napi = napi;
    this.__ctx = wrapCtx(nctx);
    Object.defineProperty(this, "width", {
      get: () => napi.width,
      set: v => { napi.width = v; nctx = napi.getContext("2d"); this.__ctx = wrapCtx(nctx); },
      configurable: true
    });
    Object.defineProperty(this, "height", {
      get: () => napi.height,
      set: v => { napi.height = v; nctx = napi.getContext("2d"); this.__ctx = wrapCtx(nctx); },
      configurable: true
    });
  }
  return this.__ctx;
};

/* animation driver: capture RAF callbacks and pump them */
let rafCbs = [];
window.requestAnimationFrame = cb => { rafCbs.push(cb); return rafCbs.length; };
window.cancelAnimationFrame = () => {};
let t0 = 1000;
function pump(n) {
  for (let i = 0; i < n; i++) {
    const cbs = rafCbs; rafCbs = [];
    t0 += 16.7;
    cbs.forEach(cb => { try { cb(t0); } catch (e) { console.error("raf:", e.message); } });
  }
}

const ctxSandbox = {
  document, window, console,
  BI: a => a,
  performance: { now: () => t0 },
  requestAnimationFrame: window.requestAnimationFrame,
  cancelAnimationFrame: window.cancelAnimationFrame,
  ResizeObserver: class { observe() {} disconnect() {} unobserve() {} },
  devicePixelRatio: 1,
  THREE: undefined,
  localStorage: { getItem: () => null, setItem() {} },
  location: { search: "", hash: "", href: "http://localhost/" }
};
vm.createContext(ctxSandbox);
vm.runInContext(code, ctxSandbox, { filename: "sims.js" });
const EVSIMS = vm.runInContext("EVSIMS", ctxSandbox);

try {
  EVSIMS.open(id);
} catch (e) {
  console.error("open failed:", e.message);
  process.exit(1);
}
pump(10);
/* apply slider positions if given */
const ov = document.querySelector(".simmodal");
if (ov && sliderVals.length) {
  const ranges = ov.querySelectorAll('input[type="range"]');
  ranges.forEach((r, i) => {
    if (sliderVals[i] === undefined) return;
    const v = Math.min(+r.max, Math.max(+r.min, sliderVals[i]));
    r.value = String(v);
    r.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  pump(5);
}
pump(frames);

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, napi.toBuffer("image/png"));
console.log("rendered:", out, `${napi.width}x${napi.height}`, "frames:", frames);
