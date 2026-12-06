/* Anvexia Try-It labs — small interactive simulations mounted from a spread.
   Pilot: Class X §11.3 Ohm's law (c10_electricity_11_3); more labs register
   in LABS keyed by spread id.
   The lab renders a realistic WebGL bench (three.js, already shipped for
   mode=3d): panel meters with spring-damped needles, a resistor whose colour
   bands follow R, copper wiring and moving charges. When WebGL/THREE is
   unavailable it falls back to the original flat circuit — same math, same
   panel.
   STANDING RULE (viewer): a lab opens near-fullscreen with only a tiny edge
   margin, and every piece of descriptive text lives in a panel OUTSIDE the
   interactive area — never over it. Keep this for all future changes. */
const EVSIMS = (() => {
  const LABS = Object.assign(Object.create(null), {
    c10_electricity_11_3: { label: () => BI("Ohm's Law Lab", "ओम का नियम प्रयोग"), mount: ohmsLaw },
    mirrorformula_mirror_formula_magnificati: { label: () => BI("Ray Diagram Lab", "दर्पण आरेख प्रयोग"), mount: mirrorLab }
  });
  let overlay = null, returnFocus = null, teardown = null;

  function close() {
    if (!overlay) return;
    const node = overlay; overlay = null;
    if (teardown) { try { teardown(); } catch (e) {} teardown = null; }
    node.remove();
    if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }

  function open(id) {
    const lab = LABS[id];
    if (!lab || typeof document === "undefined") return;
    if (overlay) close();
    returnFocus = document.activeElement;
    overlay = document.createElement("div");
    overlay.className = "simmodal";
    overlay.innerHTML =
      '<section class="simmodal-dialog" role="dialog" aria-modal="true" aria-labelledby="simModalTitle">' +
      '<div class="simmodal-head"><h2 id="simModalTitle">' + lab.label() + '</h2>' +
      '<button type="button" class="simmodal-close" aria-label="Close · बंद करें">×</button></div>' +
      '<div class="simmodal-body"></div></section>';
    document.body.appendChild(overlay);
    teardown = lab.mount(overlay.querySelector(".simmodal-body")) || null;
    overlay.querySelector(".simmodal-close").onclick = close;
    overlay.addEventListener("click", e => { if (e.target === overlay) close(); });
    overlay.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key === "Tab") {
        const f = [...overlay.querySelectorAll('button,input,[tabindex]:not([tabindex="-1"])')].filter(el => el.getClientRects().length);
        const i = f.indexOf(document.activeElement);
        if (f.length && ((e.shiftKey && i <= 0) || (!e.shiftKey && i === f.length - 1) || i < 0)) {
          e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus();
        }
      }
    });
    overlay.querySelector(".simmodal-close").focus({ preventScroll: true });
  }

  /* ----------------------------- Ohm's law lab ----------------------------- */
  function ohmsLaw(body) {
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Ohm’s law circuit · ओम का नियम परिपथ"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + BI("Move the sliders — everything follows.", "स्लाइडर खिसकाएँ — सब साथ बदलें।") + '</p>' +
      '<label class="sim-ctl"><span>' + BI("Potential difference V", "विभवांतर V") + '</span>' +
      '<input type="range" min="1" max="12" step="0.5" value="6"><output>6 V</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Resistance R", "प्रतिरोध R") + '</span>' +
      '<input type="range" min="2" max="20" step="1" value="6"><output>6 Ω</output></label>' +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>1.00 A</b><span>' + BI("Current I", "धारा I") + '</span></div>' +
      '<div class="sim-read"><b>6.0 W</b><span>' + BI("Power P", "शक्ति P") + '</span></div>' +
      '</div>' +
      '<div class="sim-eq">V = IR → 6 V = 1 A × 6 Ω</div>' +
      '<canvas class="sim-graph" role="img" aria-label="V–I graph · V–I आलेख"></canvas>' +
      '<p class="sim-cap">' + BI("Straight line, slope = R", "सीधी रेखा, ढाल = R") + '</p>' +
      '</div>';

    const host = body.querySelector(".sim-circuit");
    const cv = host.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const gcv = body.querySelector(".sim-graph"), gctx = gcv.getContext("2d");
    const ctl = [...body.querySelectorAll('input[type="range"]')];
    const sV = ctl[0], sR = ctl[1];
    const outV = sV.nextElementSibling, outR = sR.nextElementSibling;
    const reads = body.querySelectorAll(".sim-read b"), eq = body.querySelector(".sim-eq");
    const LW = 640, LH = 400, GW = 300, GH = 180;
    let V = 6, R = 6, I = 1, dash = 0, last = performance.now(), raf = 0;
    let scale = 1, gscale = 1;

    /* realistic WebGL bench when three.js + WebGL are here, flat circuit otherwise */
    let bench = null;
    try { bench = initBench(host); } catch (e) { bench = null; }
    if (bench) cv.remove();

    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!bench) {
        const bw = host.clientWidth, bh = host.clientHeight;
        if (bw > 0 && bh > 0) {
          scale = Math.min(bw / LW, bh / LH);
          cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
          cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
          ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        }
      } else bench.resize();
      const gw = gcv.parentElement.clientWidth;
      if (gw > 0) {
        gscale = Math.max(0.5, (gw - 8) / GW);
        gcv.style.width = (GW * gscale) + "px"; gcv.style.height = (GH * gscale) + "px";
        gcv.width = Math.round(GW * gscale * dpr); gcv.height = Math.round(GH * gscale * dpr);
        gctx.setTransform(gscale * dpr, 0, 0, gscale * dpr, 0, 0);
      }
      if (bench) drawGraph(); else { drawCircuit(); drawGraph(); }
    }

    /* ------------------------- flat fallback circuit ------------------------ */
    const SEG = [[80, 80, 560, 80], [560, 80, 560, 320], [560, 320, 80, 320], [80, 320, 80, 80]];
    const PERIM = SEG.reduce((n, s) => n + Math.hypot(s[2] - s[0], s[3] - s[1]), 0);
    function ptAt(d) {
      d = ((d % PERIM) + PERIM) % PERIM;
      for (const [x0, y0, x1, y1] of SEG) {
        const len = Math.hypot(x1 - x0, y1 - y0);
        if (d <= len) { const t = d / len; return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]; }
        d -= len;
      }
      return [80, 80];
    }
    function gauge(x, y, r, val, max, letter, unit, unitBelow) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = "#0d2135"; ctx.fill(); ctx.strokeStyle = "#eaf6ff"; ctx.lineWidth = 2.5; ctx.stroke();
      const a = (-120 + Math.min(1, Math.max(0, val / max)) * 240) * Math.PI / 180;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin(a) * (r - 7), y - Math.cos(a) * (r - 7));
      ctx.strokeStyle = "#ff7b72"; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fillStyle = "#eaf6ff"; ctx.fill();
      ctx.font = "700 13px Arial,sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = "#9be7ff"; ctx.fillText(letter, x, y + r - 6);
      ctx.font = "700 13px Arial,sans-serif"; ctx.fillStyle = "#ffd166";
      ctx.fillText(unit, x, unitBelow ? y + r + 44 : y - r - 8);
    }
    function drawCircuit() {
      ctx.clearRect(0, 0, LW, LH);
      ctx.fillStyle = "#0a1826"; ctx.fillRect(0, 0, LW, LH);
      ctx.beginPath(); ctx.rect(80, 80, 480, 240);
      ctx.strokeStyle = "#7fd0ef"; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 6;
      for (let i = 0; i < 12; i++) {
        const [x, y] = ptAt(dash + i * (PERIM / 12));
        ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#0a1826"; ctx.fillRect(72, 186, 16, 30);
      ctx.strokeStyle = "#eaf6ff"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(60, 194); ctx.lineTo(100, 194); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(71, 210); ctx.lineTo(89, 210); ctx.stroke();
      ctx.font = "700 13px Arial,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#9be7ff";
      ctx.fillText(V + " V", 104, 174);
      gauge(320, 80, 26, I, 6, "A", I.toFixed(2) + " A");
      ctx.fillStyle = "#0a1826"; ctx.fillRect(549, 152, 22, 96);
      ctx.beginPath(); ctx.moveTo(560, 155);
      [[570, 165], [550, 175], [570, 185], [550, 195], [570, 205], [550, 215], [570, 225], [550, 235], [560, 245]]
        .forEach(p => ctx.lineTo(p[0], p[1]));
      ctx.strokeStyle = "#eaf6ff"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.textAlign = "right"; ctx.fillStyle = "#9be7ff";
      ctx.fillText("R = " + R + " Ω", 634, 142);
      ctx.beginPath();
      ctx.moveTo(560, 158); ctx.lineTo(452, 158); ctx.lineTo(452, 174);
      ctx.moveTo(560, 242); ctx.lineTo(452, 242); ctx.lineTo(452, 226);
      ctx.strokeStyle = "#7fd0ef"; ctx.lineWidth = 2.5; ctx.stroke();
      gauge(452, 200, 26, V, 12, "V", V + " V", true);
      ctx.textAlign = "left"; ctx.font = "700 16px Georgia,serif"; ctx.fillStyle = "#557a99";
      ctx.fillText("V = IR", 92, 364);
    }

    /* -------------------------------- V–I graph ---------------------------- */
    function drawGraph() {
      gctx.clearRect(0, 0, GW, GH);
      gctx.fillStyle = "#0d2135"; gctx.fillRect(0, 0, GW, GH);
      const x0 = 40, y0 = 148, pw = 246, ph = 132;
      const px = i => x0 + (i / 6) * pw, py = v => y0 - (v / 12) * ph;
      gctx.strokeStyle = "#1d3b52"; gctx.lineWidth = 1;
      for (let i = 1; i <= 6; i++) { gctx.beginPath(); gctx.moveTo(px(i), y0); gctx.lineTo(px(i), y0 - ph); gctx.stroke(); }
      for (let v = 3; v <= 12; v += 3) { gctx.beginPath(); gctx.moveTo(x0, py(v)); gctx.lineTo(x0 + pw, py(v)); gctx.stroke(); }
      gctx.strokeStyle = "#7fa4c0"; gctx.lineWidth = 1.5;
      gctx.beginPath(); gctx.moveTo(x0, y0 - ph); gctx.lineTo(x0, y0); gctx.lineTo(x0 + pw, y0); gctx.stroke();
      gctx.font = "10px Arial,sans-serif"; gctx.fillStyle = "#7fa4c0"; gctx.textAlign = "center";
      for (let i = 1; i <= 6; i++) gctx.fillText(String(i), px(i), y0 + 12);
      gctx.textAlign = "right";
      for (let v = 3; v <= 12; v += 3) gctx.fillText(String(v), x0 - 5, py(v) + 3);
      gctx.textAlign = "left"; gctx.fillText("I (A)", x0 + pw - 26, y0 + 24);
      gctx.save(); gctx.translate(13, y0 - ph + 38); gctx.rotate(-Math.PI / 2); gctx.fillText("V (V)", 0, 0); gctx.restore();
      const iEnd = Math.min(6, 12 / R);
      gctx.beginPath(); gctx.moveTo(px(0), py(0)); gctx.lineTo(px(iEnd), py(R * iEnd));
      gctx.strokeStyle = "#4fd1a5"; gctx.lineWidth = 2.5; gctx.stroke();
      gctx.setLineDash([4, 4]); gctx.strokeStyle = "rgba(255,209,102,.55)"; gctx.lineWidth = 1;
      gctx.beginPath(); gctx.moveTo(px(I), y0); gctx.lineTo(px(I), py(V)); gctx.lineTo(x0, py(V)); gctx.stroke();
      gctx.setLineDash([]);
      gctx.beginPath(); gctx.arc(px(I), py(V), 5, 0, Math.PI * 2);
      gctx.fillStyle = "#ffd166"; gctx.shadowColor = "#ffd166"; gctx.shadowBlur = 7; gctx.fill(); gctx.shadowBlur = 0;
    }

    function update() {
      V = +sV.value; R = +sR.value; I = V / R;
      outV.textContent = V + " V"; outR.textContent = R + " Ω";
      reads[0].textContent = I.toFixed(2) + " A";
      reads[1].textContent = (V * I).toFixed(1) + " W";
      eq.textContent = "V = IR → " + V + " V = " + I.toFixed(2) + " A × " + R + " Ω";
      if (bench) bench.set(V, R, I); else drawCircuit();
      drawGraph();
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (bench) bench.tick(dt, I);
      else { dash += dt * (36 + I * 44); drawCircuit(); }
      raf = requestAnimationFrame(frame);
    }
    ctl.forEach(c => c.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(host);
    fit(); update();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ctl.forEach(c => c.removeEventListener("input", update));
      if (bench) { try { bench.dispose(); } catch (e) {} }
    };
  }

  /* ========================== mirror ray lab ============================= */
  /* NCERT sign convention: light runs left → right, the mirror sits at the
     pole on the right, u is always negative, f < 0 concave / f > 0 convex.
     Three construction rays (parallel→F, through F→parallel, through C→back)
     all pass through the image; virtual parts are drawn dashed behind the
     mirror. Static scene with marching dashes so the light looks alive. */
  function mirrorLab(body) {
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Mirror ray diagram · दर्पण किरण आरेख"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + BI("Move the object, switch the mirror — the rays follow the rules.", "वस्तु खिसकाएँ, दर्पण बदलें — किरणें नियम पर चलेंगी।") + '</p>' +
      '<div class="sim-seg" role="group" aria-label="Mirror type · दर्पण प्रकार">' +
      '<button type="button" data-m="c" aria-pressed="true">' + BI("Concave", "अवतल") + '</button>' +
      '<button type="button" data-m="v" aria-pressed="false">' + BI("Convex", "उत्तल") + '</button></div>' +
      '<label class="sim-ctl"><span>' + BI("Object distance u", "वस्तु दूरी u") + '</span>' +
      '<input type="range" min="6" max="60" step="1" value="30"><output>u = −30</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Focal length f", "फोकस दूरी f") + '</span>' +
      '<input type="range" min="5" max="15" step="1" value="10"><output>f = −10</output></label>' +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>−15.0</b><span>' + BI("Image distance v", "प्रतिबिम्ब दूरी v") + '</span></div>' +
      '<div class="sim-read"><b>−0.50</b><span>' + BI("Magnification m", "आवर्धन m") + '</span></div></div>' +
      '<div class="sim-eq">1/f = 1/v + 1/u</div>' +
      '<div class="sim-nature"></div>' +
      '<p class="sim-cap">' + BI("NCERT signs: light travels left → right", "NCERT चिह्न: प्रकाश बाएँ → दाएँ") + '</p>' +
      '</div>';

    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ctl = [...body.querySelectorAll('input[type="range"]')];
    const sU = ctl[0], sF = ctl[1];
    const outU = sU.nextElementSibling, outF = sF.nextElementSibling;
    const seg = [...body.querySelectorAll(".sim-seg button")];
    const reads = body.querySelectorAll(".sim-read b");
    const eq = body.querySelector(".sim-eq"), nature = body.querySelector(".sim-nature");
    const LW = 640, LH = 400, mx = 520, cy = 196, H = 2.5;
    let conc = true, U = 30, F = 10, v = -15, m = -0.5, finV = true;
    let S = 8, dash = 0, last = performance.now(), raf = 0, scale = 1;

    const neg = x => "−" + Math.abs(x);
    const signed = (x, d) => (x < 0 ? "−" : "+") + Math.abs(x).toFixed(d);
    const fmtv = x => (x < 0 ? "−" : "+") + Math.abs(x).toFixed(1);

    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }

    function draw() {
      const f = conc ? -F : F, u = -U;
      const inv = 1 / f - 1 / u;
      finV = Math.abs(inv) > 1e-9 && Math.abs(1 / inv) <= 60;
      v = Math.abs(inv) > 1e-9 ? 1 / inv : Infinity;
      m = isFinite(v) ? -v / u : Infinity;
      const mh = finV ? m * H : null;
      const y2 = H * f / (f - u);
      const y3ok = Math.abs(2 * f - u) > 0.5;
      const y3 = y3ok ? H * 2 * f / (2 * f - u) : null;
      const vis = Math.max(U, finV ? Math.abs(v) : 0, 2 * F, 10);
      const tall = Math.max(H, finV ? Math.abs(mh) : 0, Math.abs(y2), y3ok ? Math.abs(y3) : 0);
      S = Math.min((mx - 66) / vis, (cy - 46) / (tall + 1.1));
      const X = q => mx + q * S, Y = q => cy - q * S;
      const xL = (34 - mx) / S; /* left canvas edge in units */

      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      c.fillStyle = "#0a1826"; c.fillRect(0, 0, LW, LH);

      /* principal axis + pole / focus / centre ticks */
      c.strokeStyle = "#41607c"; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(24, cy); c.lineTo(LW - 16, cy); c.stroke();
      c.fillStyle = "#9fc3dd"; c.font = "600 13px Arial,sans-serif"; c.textAlign = "center";
      const tick = (qu, lab) => {
        const px = X(qu);
        if (px < 30 || px > mx - 4) return;
        c.strokeStyle = "#9fc3dd"; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(px, cy - 7); c.lineTo(px, cy + 7); c.stroke();
        c.fillStyle = "#cfe3f5"; c.fillText(lab, px, cy + 24);
      };
      tick(0, "P"); tick(f, "F"); if (Math.abs(2 * f) < vis) tick(2 * f, "C");

      /* mirror: concave ")" hatched on the back-right, convex "(" back-left */
      const yM = Math.min(tall + 0.7, (cy - 26) / S);
      c.strokeStyle = "#d7ecff"; c.lineWidth = 4;
      c.beginPath();
      for (let i = -14; i <= 14; i++) {
        const yu = (i / 14) * yM;
        const xu = conc ? 2 * f + Math.sqrt(Math.max(0, 4 * f * f - yu * yu))
                        : 2 * f - Math.sqrt(Math.max(0, 4 * f * f - yu * yu));
        const px = X(xu), py = Y(yu);
        i === -14 ? c.moveTo(px, py) : c.lineTo(px, py);
      }
      c.stroke();
      c.strokeStyle = "#5b7893"; c.lineWidth = 2;
      for (let i = -6; i <= 6; i++) {
        const yu = (i / 6) * yM * 0.94;
        const xu = conc ? 2 * f + Math.sqrt(Math.max(0, 4 * f * f - yu * yu))
                        : 2 * f - Math.sqrt(Math.max(0, 4 * f * f - yu * yu));
        const px = X(xu), py = Y(yu);
        c.beginPath(); c.moveTo(px, py); c.lineTo(px + (conc ? 11 : -11), py + 7); c.stroke();
      }

      /* three construction rays — incident solid, reflected solid on the real
         side, dashed where the eye only traces them behind the mirror */
      const ray = (pts, dashed) => {
        if (!pts || pts.length < 2) return;
        c.save();
        c.strokeStyle = "#8fe3ff"; c.lineWidth = 2.2;
        c.shadowColor = "#4ac6ff"; c.shadowBlur = 6;
        if (dashed) { c.setLineDash([7, 6]); c.shadowBlur = 0; c.globalAlpha = 0.9; }
        else { c.setLineDash([12, 8]); c.lineDashOffset = -dash; }
        c.beginPath();
        c.moveTo(X(pts[0][0]), Y(pts[0][1]));
        for (let i = 1; i < pts.length; i++) c.lineTo(X(pts[i][0]), Y(pts[i][1]));
        c.stroke();
        c.restore();
      };
      const inc = [[u, H], [0, H]];
      ray(inc); ray([[u, H], [0, y2]]);
      if (y3ok) ray([[u, H], [0, y3]]);
      /* R1: mirror → through F, on to the image (or the left edge) */
      if (finV && v < 0) ray([[0, H], [v, mh]]);
      else ray([[0, H], [xL, H * (1 - xL / f)]]);
      if (finV && v > 0) ray([[0, H], [v, mh]], true);
      /* R2: mirror → parallel, on to the image */
      if (finV && v < 0) ray([[0, y2], [v, mh]]);
      else ray([[0, y2], [xL, y2]]);
      if (finV && v > 0) ray([[0, y2], [v, mh]], true);
      /* R3: back along itself; dashed continuation when the image hides behind */
      if (y3ok && finV && v > 0) ray([[0, y3], [v, mh]], true);

      /* object and image arrows (image dashed when virtual) */
      c.setLineDash([]);
      const arrow = (x0, hTop, color, dashed, lab) => {
        const px = X(x0), py = Y(hTop);
        c.save();
        if (dashed) c.setLineDash([6, 5]);
        c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 3;
        c.beginPath(); c.moveTo(px, cy); c.lineTo(px, py); c.stroke();
        const dir = hTop >= 0 ? -1 : 1;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(px - 6, py + dir * 10);
        c.lineTo(px + 6, py + dir * 10);
        c.closePath(); c.fill();
        c.restore();
        c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(lab, px + (x0 < u / 2 ? -14 : 14), py + (hTop >= 0 ? -4 : 14));
      };
      arrow(u, H, "#ff8a5c", false, "O");
      if (finV) arrow(v, mh, "#4fd1a5", v > 0, "I");

      /* dimension brackets under the axis, textbook style */
      const dim = (x0, lab, color) => {
        const a = X(x0), b = X(0), yd = cy + 66;
        c.strokeStyle = color; c.lineWidth = 1.2;
        c.save(); c.setLineDash([4, 4]); c.globalAlpha = 0.8;
        c.beginPath(); c.moveTo(a, cy + 8); c.lineTo(a, yd); c.stroke();
        c.restore();
        c.beginPath(); c.moveTo(a, yd); c.lineTo(b, yd); c.stroke();
        [a, b].forEach(px => { c.beginPath(); c.moveTo(px, yd - 5); c.lineTo(px, yd + 5); c.stroke(); });
        c.fillStyle = color; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(lab, (a + b) / 2, yd - 9);
      };
      dim(u, "u = " + neg(U), "#ffd166");
      if (finV) dim(v, "v = " + fmtv(v), v < 0 ? "#8fe3ff" : "#4fd1a5");

      if (!finV) {
        c.fillStyle = "#ff9d8a"; c.font = "700 16px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("u = f  →  image at infinity", "u = f  →  प्रतिबिम्ब अनंत पर"), mx - 150, cy - 46);
      }
    }

    function update() {
      U = +sU.value; F = +sF.value;
      outU.textContent = "u = " + neg(U);
      outF.textContent = "f = " + (conc ? neg(F) : "+" + F);
      draw();
      const fin = finV && isFinite(v);
      reads[0].textContent = fin ? fmtv(v) : "∞";
      reads[1].textContent = fin ? signed(m, 2) : "∞";
      nature.textContent = !fin
        ? BI("At infinity", "अनंत पर")
        : v < 0 ? BI("Real, inverted", "वास्तविक, उल्टा")
                : BI("Virtual, erect", "आभासी, सीधा");
      eq.textContent = fin
        ? "1/(" + (conc ? neg(F) : "+" + F) + ") = 1/(" + reads[0].textContent + ") + 1/(" + neg(U) + ")"
        : "1/f = 1/v + 1/u → v = ∞";
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      dash += dt * 42;
      draw();
      raf = requestAnimationFrame(frame);
    }
    ctl.forEach(c => c.addEventListener("input", update));
    seg.forEach(b => b.addEventListener("click", () => {
      conc = b.dataset.m === "c";
      seg.forEach(x => x.setAttribute("aria-pressed", String(x.dataset.m === (conc ? "c" : "v"))));
      update();
    }));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    fit(); update();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ctl.forEach(c => c.removeEventListener("input", update));
      /* the toggle buttons die with the overlay DOM — nothing else to free */
    };
  }

  /* ============================ WebGL bench ============================== */
  function initBench(host) {
    if (typeof THREE === "undefined") return null;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch (e) { return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x0a1826, 1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = renderer.domElement;
    canvas.className = "sim-stage";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "3D circuit bench · 3D परिपथ मेज़");
    canvas.style.touchAction = "none";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(38, 1.6, 0.1, 60);
    const target = new THREE.Vector3(0, 0.45, -0.2);
    let yaw = 0.28, polar = 1.02, dist = 9.8;
    function placeCam() {
      cam.position.set(
        target.x + dist * Math.sin(polar) * Math.sin(yaw),
        target.y + dist * Math.cos(polar),
        target.z + dist * Math.sin(polar) * Math.cos(yaw)
      );
      cam.lookAt(target);
    }
    placeCam();

    scene.add(new THREE.HemisphereLight(0xdfeaff, 0x18242f, 1.15));
    const key = new THREE.DirectionalLight(0xffffff, 2.7);
    key.position.set(5, 9, 4); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
    key.shadow.bias = -0.0005;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x9fc4ff, 0.65);
    fill.position.set(-6, 4, -5); scene.add(fill);

    const disposables = [];
    const mat = m => { disposables.push(m); return m; };
    const geo = g => { disposables.push(g); return g; };
    const std = (o) => mat(new THREE.MeshStandardMaterial(o));
    function mesh(g, m, x, y, z, shadow) {
      const o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      if (shadow) { o.castShadow = true; o.receiveShadow = true; }
      scene.add(o); return o;
    }

    /* bench */
    mesh(geo(new THREE.PlaneGeometry(26, 18)), std({ color: 0x16222f, roughness: 0.95 }), 0, 0, 0).rotation.x = -Math.PI / 2;

    /* battery: black can, copper caps, label ring */
    const bat = new THREE.Group();
    const bodyG = geo(new THREE.CylinderGeometry(0.5, 0.5, 2.0, 28)); bodyG.rotateX(Math.PI / 2);
    const body = new THREE.Mesh(bodyG, std({ color: 0x22262b, roughness: 0.6, metalness: 0.35 }));
    body.castShadow = true; bat.add(body);
    const capG1 = geo(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 28)); capG1.rotateX(Math.PI / 2);
    const capG2 = geo(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 24)); capG2.rotateX(Math.PI / 2);
    const nubG = geo(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 20)); nubG.rotateX(Math.PI / 2);
    const copper = std({ color: 0xb87333, roughness: 0.32, metalness: 0.9 });
    const c1 = new THREE.Mesh(capG1, copper); c1.position.z = 1.02; c1.castShadow = true; bat.add(c1);
    const c2 = new THREE.Mesh(capG2, copper); c2.position.z = -1.04; bat.add(c2);
    const nub = new THREE.Mesh(nubG, copper); nub.position.z = 1.12; nub.castShadow = true; bat.add(nub);
    const labelCv = document.createElement("canvas"); labelCv.width = 512; labelCv.height = 128;
    const lc = labelCv.getContext("2d");
    lc.fillStyle = "#e8e2d0"; lc.fillRect(0, 0, 512, 128);
    lc.fillStyle = "#1a1a1a"; lc.font = "bold 54px Arial,sans-serif"; lc.textAlign = "center";
    lc.fillText("DC SUPPLY  0–12 V", 256, 78);
    const labelTex = mat(new THREE.CanvasTexture(labelCv));
    if (THREE.SRGBColorSpace) labelTex.colorSpace = THREE.SRGBColorSpace;
    const ringG = geo(new THREE.CylinderGeometry(0.51, 0.51, 1.1, 28, 1, true)); ringG.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(ringG, std({ map: labelTex, roughness: 0.7 }));
    bat.add(ring);
    bat.position.set(-3.2, 0.5, 0); scene.add(bat);

    /* panel meter: housing, cream dial, static scale, sprung needle, glass */
    const BAND = ["#0a0a0a", "#7a4a1e", "#c62828", "#e8590c", "#f4c20d", "#2e7d32", "#1565c0", "#6a1b9a", "#9e9e9e", "#f5f5f5"];
    const GOLD = "#d4af37";
    function dialTexture(unit, max, step) {
      const c = document.createElement("canvas"); c.width = 1024; c.height = 640;
      const g = c.getContext("2d");
      g.fillStyle = "#f2ead6"; g.fillRect(0, 0, 1024, 640);
      g.strokeStyle = "#b9ad8f"; g.lineWidth = 10; g.strokeRect(5, 5, 1014, 630);
      const px = 512, py = 548, R0 = 390, a = t => (-90 - 58 + t * 116) * Math.PI / 180;
      const pt = (t, r) => [px + Math.cos(a(t)) * r, py + Math.sin(a(t)) * r];
      /* red zone at the top of the scale */
      g.strokeStyle = "#c62828"; g.lineWidth = 16;
      g.beginPath(); g.arc(px, py, R0, a(0.85), a(1)); g.stroke();
      g.strokeStyle = "#1a1a1a"; g.fillStyle = "#1a1a1a"; g.textAlign = "center";
      const majors = Math.round(max / step);
      for (let i = 0; i <= majors; i++) {
        const t = i / majors;
        const [x1, y1] = pt(t, R0), [x2, y2] = pt(t, R0 - 42);
        g.lineWidth = 7; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        const [nx, ny] = pt(t, R0 - 88);
        g.font = "bold 42px Arial,sans-serif"; g.fillText(String(i * step), nx, ny + 15);
        if (i < majors) {
          const [m1x, m1y] = pt(t + 0.5 / majors, R0), [m2x, m2y] = pt(t + 0.5 / majors, R0 - 22);
          g.lineWidth = 3; g.beginPath(); g.moveTo(m1x, m1y); g.lineTo(m2x, m2y); g.stroke();
        }
      }
      g.font = "bold 76px Georgia,serif"; g.fillText(unit, px, 452);
      g.font = "bold 30px Arial,sans-serif"; g.fillText("0–" + max + " " + unit, px, 500);
      g.font = "600 22px Arial,sans-serif"; g.fillStyle = "#6b644f"; g.fillText("ANVEXIA", px, 618);
      const t = new THREE.CanvasTexture(c);
      if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      disposables.push(t); return t;
    }
    function makeMeter(unit, max, step, x, z) {
      const grp = new THREE.Group();
      const house = new THREE.Mesh(
        geo(new THREE.BoxGeometry(1.7, 1.32, 0.56)),
        std({ color: 0x2b3947, roughness: 0.45, metalness: 0.55 })
      );
      house.position.y = 0.73; house.castShadow = true; house.receiveShadow = true; grp.add(house);
      const face = new THREE.Mesh(
        geo(new THREE.PlaneGeometry(1.5, 1.1)),
        std({ map: dialTexture(unit, max, step), roughness: 0.85 })
      );
      face.position.set(0, 0.78, 0.282); grp.add(face);
      const pivotY = 0.78 + (0.5 - 548 / 640) * 1.1;
      const needleGrp = new THREE.Group();
      needleGrp.position.set(0, pivotY, 0.30);
      const needle = new THREE.Mesh(
        geo(new THREE.BoxGeometry(0.026, 0.44, 0.01)),
        std({ color: 0xc62828, roughness: 0.5 })
      );
      needle.position.y = 0.21; needleGrp.add(needle);
      const tail = new THREE.Mesh(
        geo(new THREE.BoxGeometry(0.03, 0.09, 0.012)),
        std({ color: 0x333333, roughness: 0.6 })
      );
      tail.position.y = -0.045; needleGrp.add(tail);
      const hub = new THREE.Mesh(
        geo(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16)),
        std({ color: 0x3a3f45, metalness: 0.7, roughness: 0.35 })
      );
      hub.rotation.x = Math.PI / 2; needleGrp.add(hub);
      grp.add(needleGrp);
      const glass = new THREE.Mesh(
        geo(new THREE.PlaneGeometry(1.5, 1.1)),
        std({ color: 0xffffff, transparent: true, opacity: 0.07, roughness: 0.08, metalness: 0 })
      );
      glass.position.set(0, 0.78, 0.312); grp.add(glass);
      /* bezel screws */
      const screwG = geo(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12));
      const screwM = std({ color: 0xb9c2c9, metalness: 0.85, roughness: 0.3 });
      [[-0.76, 1.34], [0.76, 1.34], [-0.76, 0.14], [0.76, 0.14]].forEach(([sx, sy]) => {
        const s = new THREE.Mesh(screwG, screwM);
        s.rotation.x = Math.PI / 2; s.position.set(sx, sy, 0.29); grp.add(s);
      });
      /* binding posts */
      const postG = geo(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 14));
      const postM = std({ color: 0x8a939b, metalness: 0.8, roughness: 0.35 });
      [-0.5, 0.5].forEach(px2 => {
        const p = new THREE.Mesh(postG, postM);
        p.rotation.x = Math.PI / 2; p.position.set(px2, 0.14, 0.33); p.castShadow = true; grp.add(p);
      });
      grp.position.set(x, 0, z);
      scene.add(grp);
      const st = { needle: needleGrp, pos: 0, vel: 0, max };
      st.set = v => { st.target = Math.min(1, Math.max(0, v / max)); };
      st.target = st.pos;
      return st;
    }
    const amm = makeMeter("A", 6, 1, 0, 1.9);
    const volt = makeMeter("V", 12, 2, 0, -2.6);

    /* resistor with real4-band colour code */
    const res = new THREE.Group();
    const resBodyG = geo(new THREE.CylinderGeometry(0.26, 0.26, 1.5, 22)); resBodyG.rotateZ(Math.PI / 2);
    const resBody = new THREE.Mesh(resBodyG, std({ color: 0xcbb88f, roughness: 0.9 }));
    resBody.castShadow = true; res.add(resBody);
    const leadG = geo(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 10)); leadG.rotateZ(Math.PI / 2);
    const leadM = std({ color: 0xa8b0b7, metalness: 0.85, roughness: 0.35 });
    const l1 = new THREE.Mesh(leadG, leadM); l1.position.x = 1.05; l1.castShadow = true; res.add(l1);
    const l2 = new THREE.Mesh(leadG, leadM); l2.position.x = -1.05; res.add(l2);
    const bandG = geo(new THREE.CylinderGeometry(0.27, 0.27, 0.1, 22)); bandG.rotateZ(Math.PI / 2);
    const bandX = [-0.55, -0.35, -0.15, 0.5];
    const bandM = bandX.map(() => std({ color: 0x111111, roughness: 0.55 }));
    bandM.forEach((m, i) => {
      const b = new THREE.Mesh(bandG, m);
      b.position.x = bandX[i]; res.add(b);
    });
    res.position.set(0, 0.32, -1.8); scene.add(res);
    function setBands(r) {
      const d1 = r < 10 ? r : Math.floor(r / 10), d2 = r < 10 ? 0 : r % 10;
      bandM[0].color.set(BAND[d1]); bandM[1].color.set(BAND[d2]);
      bandM[2].color.set(BAND[0]); bandM[3].color.set(GOLD);
    }

    /* copper wiring: series loop + the voltmeter's parallel pair */
    function wire(pts, color, radius) {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
      const m = new THREE.Mesh(
        geo(new THREE.TubeGeometry(curve, 48, radius || 0.045, 7, false)),
        std({ color, roughness: 0.55 })
      );
      m.castShadow = true; scene.add(m); return m;
    }
    wire([[-3.2, 0.5, 1.1], [-3.2, 0.28, 1.95], [-0.5, 0.14, 2.30]], 0xb5342f);
    wire([[0.5, 0.14, 2.30], [3.25, 0.3, 1.95], [3.25, 0.3, -1.95], [1.05, 0.32, -1.8]], 0xb5342f);
    wire([[-1.05, 0.32, -1.8], [-3.25, 0.3, -1.95], [-3.2, 0.5, -1.1]], 0x1b1b1f);
    wire([[1.05, 0.32, -1.8], [0.7, 0.28, -2.05], [0.5, 0.14, -2.20]], 0xb5342f, 0.035);
    wire([[-1.05, 0.32, -1.8], [-0.7, 0.28, -2.05], [-0.5, 0.14, -2.20]], 0x1b1b1f, 0.035);

    /* charges travel the whole series loop (through the cell, inside the can) */
    const loop = new THREE.CatmullRomCurve3([
      [-3.2, 0.5, 1.1], [-3.2, 0.28, 1.95], [-0.5, 0.14, 2.30], [0.5, 0.14, 2.30],
      [3.25, 0.3, 1.95], [3.25, 0.3, -1.95], [1.05, 0.32, -1.8], [-1.05, 0.32, -1.8],
      [-3.25, 0.3, -1.95], [-3.2, 0.5, -1.1], [-3.2, 0.5, 0]
    ].map(p => new THREE.Vector3(p[0], p[1], p[2])), true, "catmullrom", 0.1);
    const chargeG = geo(new THREE.SphereGeometry(0.07, 10, 8));
    const chargeM = mat(new THREE.MeshBasicMaterial({ color: 0xffc14d }));
    const charges = [];
    for (let i = 0; i < 10; i++) {
      const s = new THREE.Mesh(chargeG, chargeM);
      scene.add(s); charges.push(s);
    }
    let travel = 0;

    /* drag to orbit, wheel to dolly — bounded so the bench stays framed */
    let drag = null;
    const onDown = e => { drag = { x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (err) {} };
    const onMove = e => {
      if (!drag) return;
      yaw = Math.max(-1.25, Math.min(1.25, yaw - (e.clientX - drag.x) * 0.006));
      polar = Math.max(0.5, Math.min(1.4, polar - (e.clientY - drag.y) * 0.005));
      drag = { x: e.clientX, y: e.clientY };
      placeCam();
    };
    const onUp = () => { drag = null; };
    const onWheel = e => {
      e.preventDefault();
      dist = Math.max(6.5, Math.min(14, dist + e.deltaY * 0.012));
      placeCam();
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    function resize() {
      const w = host.clientWidth, h = host.clientHeight;
      if (w < 2 || h < 2) return;
      renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      renderer.render(scene, cam);
    }
    resize();

    return {
      resize,
      set(v, r, i) {
        amm.set(i); volt.set(v); setBands(r);
      },
      tick(dt, i) {
        /* sprung needles: a real meter overshoots a touch, then settles */
        [amm, volt].forEach(m => {
          m.vel += ((m.target - m.pos) * 90 - m.vel * 9) * dt;
          m.pos += m.vel * dt;
          m.needle.rotation.z = (-58 + m.pos * 116) * Math.PI / 180;
        });
        travel = (travel + dt * (0.05 + i * 0.055)) % 1;
        for (let k = 0; k < charges.length; k++) {
          const p = loop.getPointAt((travel + k / charges.length) % 1);
          charges[k].position.copy(p);
        }
        renderer.render(scene, cam);
      },
      dispose() {
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerup", onUp);
        canvas.removeEventListener("pointercancel", onUp);
        canvas.removeEventListener("wheel", onWheel);
        disposables.forEach(d => { try { d.dispose(); } catch (e) {} });
        try { renderer.dispose(); } catch (e) {}
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      }
    };
  }

  return {
    has: id => !!LABS[id],
    label: id => (LABS[id] ? LABS[id].label() : ""),
    open, close
  };
})();
