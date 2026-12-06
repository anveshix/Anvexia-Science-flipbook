/* Anvexia Try-It labs — small interactive simulations mounted from a spread.
   Pilot: Class X §11.3 Ohm's law (c10_electricity_11_3); more labs register
   in LABS keyed by spread id.
   STANDING RULE (viewer): a lab opens near-fullscreen with only a tiny edge
   margin, and every piece of descriptive text lives in a panel OUTSIDE the
   interactive area — never over it. Keep this for all future changes. */
const EVSIMS = (() => {
  const LABS = Object.assign(Object.create(null), {
    c10_electricity_11_3: { label: () => BI("Ohm's Law Lab", "ओम का नियम प्रयोग"), mount: ohmsLaw }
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

    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const gcv = body.querySelector(".sim-graph"), gctx = gcv.getContext("2d");
    const ctl = [...body.querySelectorAll('input[type="range"]')];
    const sV = ctl[0], sR = ctl[1];
    const outV = sV.nextElementSibling, outR = sR.nextElementSibling;
    const reads = body.querySelectorAll(".sim-read b"), eq = body.querySelector(".sim-eq");
    const LW = 640, LH = 400, GW = 300, GH = 180;
    let V = 6, R = 6, I = 1, dash = 0, last = performance.now(), raf = 0;
    let scale = 1, gscale = 1;

        function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const box = cv.parentElement, bw = box.clientWidth, bh = box.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
      const gw = gcv.parentElement.clientWidth;
      if (gw > 0) {
        gscale = Math.max(0.5, (gw - 8) / GW);
        gcv.style.width = (GW * gscale) + "px"; gcv.style.height = (GH * gscale) + "px";
        gcv.width = Math.round(GW * gscale * dpr); gcv.height = Math.round(GH * gscale * dpr);
        gctx.setTransform(gscale * dpr, 0, 0, gscale * dpr, 0, 0);
      }
      drawCircuit(); drawGraph();
    }

    /* rectangle loop: (80,80)→(560,80)→(560,320)→(80,320), clockwise */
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
      /* moving charges — speed rises with current */
      ctx.fillStyle = "#ffd166"; ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 6;
      for (let i = 0; i < 12; i++) {
        const [x, y] = ptAt(dash + i * (PERIM / 12));
        ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;
      /* battery (left wire) */
      ctx.fillStyle = "#0a1826"; ctx.fillRect(72, 186, 16, 30);
      ctx.strokeStyle = "#eaf6ff"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(60, 194); ctx.lineTo(100, 194); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(71, 210); ctx.lineTo(89, 210); ctx.stroke();
      ctx.font = "700 13px Arial,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#9be7ff";
      ctx.fillText(V + " V", 104, 174);
      /* ammeter (top wire) */
      gauge(320, 80, 26, I, 6, "A", I.toFixed(2) + " A");
      /* resistor (right wire) */
      ctx.fillStyle = "#0a1826"; ctx.fillRect(549, 152, 22, 96);
      ctx.beginPath(); ctx.moveTo(560, 155);
      const zz = [[570, 165], [550, 175], [570, 185], [550, 195], [570, 205], [550, 215], [570, 225], [550, 235], [560, 245]];
      zz.forEach(p => ctx.lineTo(p[0], p[1]));
      ctx.strokeStyle = "#eaf6ff"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.textAlign = "right"; ctx.fillStyle = "#9be7ff";
      ctx.fillText("R = " + R + " Ω", 634, 142);
      /* voltmeter in parallel with the resistor */
      ctx.beginPath();
      ctx.moveTo(560, 158); ctx.lineTo(452, 158); ctx.lineTo(452, 174);
      ctx.moveTo(560, 242); ctx.lineTo(452, 242); ctx.lineTo(452, 226);
      ctx.strokeStyle = "#7fd0ef"; ctx.lineWidth = 2.5; ctx.stroke();
      gauge(452, 200, 26, V, 12, "V", V + " V", true);
      /* law, stated where the circuit lives */
      ctx.textAlign = "left"; ctx.font = "700 16px Georgia,serif"; ctx.fillStyle = "#557a99";
      ctx.fillText("V = IR", 92, 364);
    }
    function drawGraph() {
      gctx.clearRect(0, 0, GW, GH);
      gctx.fillStyle = "#0d2135"; gctx.fillRect(0, 0, GW, GH);
      const x0 = 40, y0 = 148, pw = 246, ph = 132; /* x:0–6 A, y:0–12 V */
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
      /* V = R·I : slope changes with the resistance slider */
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
      drawCircuit(); drawGraph();
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      dash += dt * (36 + I * 44);
      drawCircuit();
      raf = requestAnimationFrame(frame);
    }
    ctl.forEach(c => c.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    fit(); update();
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); ctl.forEach(c => c.removeEventListener("input", update)); };
  }

  return {
    has: id => !!LABS[id],
    label: id => (LABS[id] ? LABS[id].label() : ""),
    open, close
  };
})();
