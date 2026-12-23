/* ==========================================================================
   Anvexia — Experience & Discovery Layer
   "Science, brought to life."
   Pillars:
     1. 2D Flipbooks           — Tactile hardcover illustrated flipbook (StPageFlip)
     2. 3D Models              — Synchronized bridge to shared Three.js r187 world
     3. Interactive Experiments — Temml native MathML formulas + Confetti/TWEEN feedback
     4. Hindi–English Learning — Instant bilingual MiniSearch + live EN/HI switching
     + Higher Classes Studio   — Class XI & XII PCM/PCB blueprints & bridge modules
   ========================================================================== */

const SCIVERSE = (function () {
  "use strict";

  const SUB_MAP = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "₊": "+", "₋": "-", "ₙ": "n", "ₘ": "m", "ₓ": "x", "ₐ": "a", "ₑ": "e", "ₒ": "o" };
  const SUP_MAP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁺": "+", "⁻": "-" };

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /* ------------------------------------------------ 1. Temml MathML Engine */
  function asciiFormulaToLatex(raw) {
    let s = String(raw || "").trim();
    if (!s) return "";
    // Convert Unicode subscripts & superscripts into LaTeX _{...} and ^{...}
    s = s.replace(/[₀₁₂₃₄₅₆₇₈₉₊₋ₙₘₓₐₑₒ]+/g, m => "_{" + m.split("").map(c => SUB_MAP[c] || c).join("") + "}");
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, m => "^{" + m.split("").map(c => SUP_MAP[c] || c).join("") + "}");
    s = s
      .replace(/½/g, "\\frac{1}{2}")
      .replace(/¼/g, "\\frac{1}{4}")
      .replace(/¾/g, "\\frac{3}{4}")
      .replace(/⇌|↔/g, " \\rightleftharpoons ")
      .replace(/→/g, " \\rightarrow ")
      .replace(/↑/g, " \\uparrow ")
      .replace(/↓/g, " \\downarrow ")
      .replace(/×/g, " \\times ")
      .replace(/÷/g, " \\div ")
      .replace(/±/g, " \\pm ")
      .replace(/≤/g, " \\le ")
      .replace(/≥/g, " \\ge ")
      .replace(/≠/g, " \\ne ")
      .replace(/≈/g, " \\approx ")
      .replace(/∝/g, " \\propto ")
      .replace(/∞/g, "\\infty ")
      .replace(/Δ/g, "\\Delta ")
      .replace(/θ/g, "\\theta ")
      .replace(/λ/g, "\\lambda ")
      .replace(/μ/g, "\\mu ")
      .replace(/ρ/g, "\\rho ")
      .replace(/σ/g, "\\sigma ")
      .replace(/ω/g, "\\omega ")
      .replace(/Ω/g, "\\Omega ")
      .replace(/α/g, "\\alpha ")
      .replace(/β/g, "\\beta ")
      .replace(/γ/g, "\\gamma ")
      .replace(/π/g, "\\pi ")
      .replace(/·/g, " \\cdot ");
    // Convert clean numeric/variable fractions like 1/v, 1/u, 1/f, V/R, sin i / sin r
    s = s.replace(/\b(1|[A-Za-z0-9]+)\s*\/\s*([A-Za-z0-9]+)\b/g, "\\frac{$1}{$2}");
    return s;
  }

  /* A formula line mixes maths with words ("P = 1/f · f in metres, P in dioptres",
     "CH₄ mp 90 K · bp 111 K"). Typeset each " · " segment on its own: only a
     segment that is maths (an operator and no running words) goes to Temml;
     the rest stays upright text with proper sub/superscripts. */
  const MATH_WORDS = /^(sin|cos|tan|log|ln|exp|lim|max|min|mod)$/;
  function isMathSegment(seg) {
    if (!/[=+*/→⇌²³⁴₁₂₃₄ΔθρλΩ½∝×÷≈≤≥]/.test(seg)) return false;
    const words = seg.match(/\b[a-z]{2,}\b/g) || [];
    return !words.some(w => !MATH_WORDS.test(w));
  }
  function formatFormulaHtml(eq) {
    const raw = String(eq || "").trim();
    if (!raw) return "";
    if (raw.indexOf(" · ") > 0) return raw.split(" · ").map(formatFormulaHtml).join(' <span class="svf-fsep">·</span> ');
    if (/\b[a-z]{2,}\b/.test(raw) && !isMathSegment(raw) && !/^[A-Za-z][A-Za-z\s\-→↔,]*$/.test(raw)) {
      return esc(raw)
        .replace(/[₀₁₂₃₄₅₆₇₈₉₊₋ₙₘₓₐₑₒ]+/g, m => "<sub>" + m.split("").map(c => SUB_MAP[c] || c).join("") + "</sub>")
        .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, m => "<sup>" + m.split("").map(c => SUP_MAP[c] || c).join("") + "</sup>");
    }
    // Prose-heavy notes (4+ consecutive long English words without operators) stay crisp HTML
    const proseWords = (raw.match(/[A-Za-z]{5,}/g) || []).length;
    const hasMathOps = /[=+\-*/→⇌²³⁴₁₂₃₄ΔθρλΩ½]/.test(raw);
    /* a chain of words ("Cell → Tissue → Organ") is prose, not maths: keep it
       upright HTML so it wraps on narrow pages */
    const wordChain = /^[A-Za-z][A-Za-z\s\-→↔,]*$/.test(raw) && /→|↔/.test(raw);
    if (typeof window.temml !== "undefined" && hasMathOps && proseWords <= 5 && !wordChain) {
      try {
        const latex = asciiFormulaToLatex(raw);
        const out = window.temml.renderToString(latex, {
          displayMode: false,
          throwOnError: true,
          trust: false
        });
        if (!/ParseError|temml-error/.test(out)) return out;
      } catch (_err) {
        /* graceful fallback below */
      }
    }
    return esc(raw)
      .replace(/[₀₁₂₃₄₅₆₇₈₉₊₋ₙₘₓₐₑₒ]+/g, m => "<sub>" + m.split("").map(c => SUB_MAP[c] || c).join("") + "</sub>")
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, m => "<sup>" + m.split("").map(c => SUP_MAP[c] || c).join("") + "</sup>");
  }

  /* ------------------------------------- 2. TWEEN + Confetti Mastery Layer */
  let tweenLooping = false;
  function stepTweens(now) {
    if (typeof window.TWEEN === "undefined") { tweenLooping = false; return; }
    window.TWEEN.update(now);
    if (window.TWEEN.getAll && window.TWEEN.getAll().length > 0) {
      requestAnimationFrame(stepTweens);
    } else {
      tweenLooping = false;
    }
  }

  function animateScalePulse(el) {
    if (!el || reducedMotion() || typeof window.TWEEN === "undefined") return;
    const state = { s: 0.92 };
    new window.TWEEN.Tween(state)
      .to({ s: 1 }, 420)
      .easing(window.TWEEN.Easing.Back.Out)
      .onUpdate(() => { el.style.transform = `scale(${state.s.toFixed(3)})`; })
      .onComplete(() => { el.style.transform = ""; })
      .start();
    if (!tweenLooping) {
      tweenLooping = true;
      requestAnimationFrame(stepTweens);
    }
  }

  function celebrate(kind) {
    if (reducedMotion() || typeof window.confetti !== "function") return;
    try {
      const count = kind === "quiz" ? 85 : 52;
      window.confetti({
        particleCount: count,
        spread: kind === "quiz" ? 78 : 62,
        origin: { y: 0.68 },
        colors: ["#38e8ff", "#f7c96f", "#7ee0b8", "#8b5cf6", "#ff9b8a"],
        disableForReducedMotion: true,
        useWorker: false
      });
    } catch (_e) {}
  }

  /* ------------------------------ 3. Tactile 2D Flipbook (StPageFlip 2.0.7) */
  let flipInst = null;
  let flipWorld = null;
  let flipPlateIdx = {}; // spreadIndex -> current supplement image index
  /* Page parity (showCover:true pairs pages (1,2),(3,4),...): cover=0, contents=1,
     overview=2, then every NCERT section is ONE spread: concept on the left
     page (3+2i) and its 2D plate on the right page (4+2i). Back cover=3+2n. */
  const FIRST_SPREAD_PAGE = 3;
  const spreadPage = i => FIRST_SPREAD_PAGE + i * 2;
  /* A textbook keeps its exercises at the end of the chapter, not on every
     page. The questions section owns the pages between the last spread and
     the back cover. */
  const QUESTIONS_PER_PAGE = 5;
  const qPageCount = w => Math.max(1, Math.ceil(w.spreads.length / QUESTIONS_PER_PAGE));
  const qFirstPage = w => spreadPage(w.spreads.length);
  const chapterMindMap = w => (window.EV_CHAPTER_MINDMAPS || {})[w.id] || null;
  const mindMapPage = w => qFirstPage(w) + qPageCount(w);
  const backCoverPage = w => mindMapPage(w) + (chapterMindMap(w) ? 1 : 0);
  const plateSrc = (wid, file) => EVPLATE_SRC(wid, file);
  /* Only realistic 2D plates are shown in the flipbook. The generated
     composite JPEGs are line diagrams; they are never offered as a page
     image, so the old diagram can never reappear through the ↻ cycle. */
  /* Comparison spreads keep one section note but give every companion its own
     bilingual role in the caption, alt text and zoom title. */
  const plateRole = (w, sp, file) => {
    const policy = typeof EVRASTER !== "undefined" && EVRASTER.policyFor
      ? EVRASTER.policyFor(w.id, sp.section) : null;
    return (policy && policy.rolesByPlate && policy.rolesByPlate[file]) || { en: sp.title, hi: sp.titleHi };
  };
  const plateTitle = (w, sp, file) => {
    const role = plateRole(w, sp, file);
    return BI(role.en, role.hi);
  };
  const nextPlateTitle = (w, sp, files, index) =>
    files.length > 1 ? plateTitle(w, sp, files[(index + 1) % files.length]) : "";
  const plateFiles = (w, sp) => {
    const all = (typeof EVRASTER !== "undefined" && EVRASTER.filesFor) ? EVRASTER.filesFor(w.id, sp.section) : [];
    return all.filter(f => String(f).indexOf("rx/") === 0);
  };
  const decoded = new Map(); // src -> Promise, keeps decoded bitmaps warm for page turns
  function warmImage(src) {
    if (!src || decoded.has(src)) return decoded.get(src);
    const im = new Image();
    im.decoding = "async";
    im.src = src;
    const pr = (im.decode ? im.decode() : new Promise((ok, no) => { im.onload = ok; im.onerror = no; })).catch(() => {});
    decoded.set(src, pr);
    return pr;
  }
  function warmChapter(w, around) {
    /* decode the visible spread first, then neighbours, then the rest */
    const order = w.spreads.map((_, i) => i).sort((a, b) => Math.abs(a - around) - Math.abs(b - around));
    order.forEach(i => { const sp = w.spreads[i]; const f = plateFiles(w, sp)[flipPlateIdx[i] || 0]; warmImage(plateSrc(w.id, f)); });
  }

  function isFlipOpen() {
    const m = $("svFlipbookModal");
    return !!(m && !m.hidden);
  }

  function destroyFlipInstance() {
    const book = $("svFlipBook");
    if (book) {
      book.querySelectorAll(".svf-plate-host").forEach(h => {
        if (typeof EVLABEL !== "undefined") EVLABEL.destroy(h);
      });
    }
    if (flipInst) {
      try { flipInst.destroy(); } catch (_e) {}
      flipInst = null;
    }
    /* StPageFlip.destroy() REMOVES its root element. Hard-reset: always leave a
       fresh, empty #svFlipBook in the wrap so the next open can mount again. */
    const live = $("svFlipBook");
    if (live) { live.innerHTML = ""; if (live.style) live.style.cssText = ""; live.className = "sv-flip-book"; }
    else {
      const wrap = $("svFlipWrap");
      if (wrap) { const el = document.createElement("div"); el.id = "svFlipBook"; el.className = "sv-flip-book"; wrap.appendChild(el); }
    }
  }

  function stopFlipDragPropagation(root) {
    if (!root) return;
    root.querySelectorAll(".svf-interactive").forEach(el => {
      ["pointerdown", "mousedown", "touchstart"].forEach(evName => {
        el.addEventListener(evName, e => e.stopPropagation(), { passive: true });
      });
    });
    // Scrollable pages must accept touch/pointer gestures without starting a
    // page turn. The class is set later by fitting and can change after answers.
    root.querySelectorAll(".svf-page-inner").forEach(el => {
      ["pointerdown", "mousedown", "touchstart"].forEach(evName => {
        el.addEventListener(evName, e => { if (el.classList.contains("svf-scrollable")) e.stopPropagation(); }, { passive: true });
      });
    });
  }

  /* A click on a page corner must always turn the page, even when the page
     content is scrollable or a hotspot sits under the corner. StPageFlip's own
     click path is swallowed by scrollable pages, and its touch path only flips
     after a 250ms hold, so the corners get explicit, always-live targets.
     The handlers are delegated from the book because PageFlip clones pages for
     its turn animation and clones do not carry per-element listeners. */
  function addPageCorners(book) {
    if (!book) return;
    Array.from(book.querySelectorAll(".svf-page")).forEach((pg, i) => {
      if (pg.querySelector(".svf-corner")) return;
      /* Landscape: the whole left page turns back, the whole right page turns
         forward. Portrait shows one page, so the click position decides. */
      const back = pg.classList.contains("svf-back");
      const left = pg.classList.contains("svf-left-page");
      const right = pg.classList.contains("svf-right-page");
      const side = back || left ? "prev" : right ? "next" : (i % 2 ? "prev" : "next");
      ["tl", "tr", "bl", "br"].forEach(pos => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "svf-corner " + pos;
        btn.dataset.svfCorner = side;
        btn.tabIndex = -1;
        btn.setAttribute("aria-label", side === "next" ? BI("Next page", "अगला पृष्ठ") : BI("Previous page", "पिछला पृष्ठ"));
        pg.appendChild(btn);
      });
    });
    if (book.dataset.svfCorners === "1") return;
    book.dataset.svfCorners = "1";
    const cornerOf = e => (e.target && e.target.closest && e.target.closest(".svf-corner")) || null;
    ["pointerdown", "mousedown", "touchstart", "mousemove", "pointermove"].forEach(evName => {
      book.addEventListener(evName, e => { if (cornerOf(e)) e.stopPropagation(); }, { capture: true, passive: true });
    });
    book.addEventListener("click", e => {
      const btn = cornerOf(e);
      if (!btn || !flipInst || !flipWorld) return;
      e.preventDefault();
      e.stopPropagation();
      const p = flipInst.getCurrentPageIndex ? flipInst.getCurrentPageIndex() : 0;
      const last = backCoverPage(flipWorld);
      const portrait = !!(flipInst.getOrientation && flipInst.getOrientation() === "portrait");
      let side = btn.dataset.svfCorner;
      if (portrait) {
        const pg = btn.closest(".svf-page");
        const r = pg && pg.getBoundingClientRect();
        if (r) side = (e.clientX - r.left) < r.width / 2 ? "prev" : "next";
      }
      /* Ignore a corner click while a turn is already animating; PageFlip's
         state machine cannot start a second turn from mid-animation. */
      const state = flipInst.getState ? flipInst.getState() : "read";
      if (state === "flipping" || state === "user_fold") return;
      if (side === "next") {
        if (p >= last) return;
        if (portrait) { flipInst.flip(p + 1); updateFlipHud(p + 1); return; }
        if (p < FIRST_SPREAD_PAGE) { flipInst.flipNext(); return; }
        /* the questions section is single-page: turn forward one page at a time */
        if (p >= qFirstPage(flipWorld)) { flipInst.flipNext(); updateFlipHud(p + 1); return; }
        const target = Math.min(qFirstPage(flipWorld), p + (p % 2 === 1 ? 2 : 1));
        if (target > p) { flipInst.flip(target); updateFlipHud(target); }
      } else {
        if (p <= 0) return;
        if (portrait) { flipInst.flip(p - 1); updateFlipHud(p - 1); return; }
        if (p <= FIRST_SPREAD_PAGE) return;
        const target = p % 2 === 0 ? p - 1 : p - 2;
        /* flipToPage() to the first spread leaves PageFlip folded; its own
           flipPrev() is the reliable way back to the start page. */
        if (target === FIRST_SPREAD_PAGE) { flipInst.flipPrev(); updateFlipHud(FIRST_SPREAD_PAGE); }
        else { flipInst.flip(target); updateFlipHud(target); }
      }
    }, { capture: true });
  }

  function currentFlipSpreadIndex(pageIndex) {
    if (!flipInst || !flipWorld) return 0;
    const p = typeof pageIndex === "number" ? pageIndex : (flipInst.getCurrentPageIndex ? flipInst.getCurrentPageIndex() : 0);
    if (p < FIRST_SPREAD_PAGE) return 0;
    const idx = Math.floor((p - FIRST_SPREAD_PAGE) / 2);
    return Math.max(0, Math.min(flipWorld.spreads.length - 1, idx));
  }

  function updateFlipHud(pageIndex) {
    if (!flipWorld) return;
    const total = flipWorld.spreads.length;
    const p = typeof pageIndex === "number" ? pageIndex : (flipInst && flipInst.getCurrentPageIndex ? flipInst.getCurrentPageIndex() : 0);
    const counter = $("svFlipCounter");
    if (counter) {
      if (p < FIRST_SPREAD_PAGE) {
        counter.textContent = BI("Cover & Contents", "मुखपृष्ठ व सूची") + ` · ${total} ${BI("spreads", "स्प्रेड")}`;
      } else if (chapterMindMap(flipWorld) && p >= mindMapPage(flipWorld) && p < backCoverPage(flipWorld)) {
        counter.textContent = BI("Chapter Mind Map", "अध्याय का माइंड मैप");
      } else if (p >= backCoverPage(flipWorld)) {
        counter.textContent = BI("Chapter complete", "अध्याय पूर्ण");
      } else if (p >= qFirstPage(flipWorld)) {
        counter.textContent = BI("Chapter Questions", "अध्याय के प्रश्न");
      } else {
        const sIdx = currentFlipSpreadIndex(p);
        const sp = flipWorld.spreads[sIdx];
        counter.textContent = `${sp.section} · ${BI("Spread", "स्प्रेड")} ${sIdx + 1} / ${total}`;
      }
    }
    const activeIdx = p < FIRST_SPREAD_PAGE ? -1 : (p >= qFirstPage(flipWorld) ? total : currentFlipSpreadIndex(p));
    const dots = $("svFlipDots");
    if (dots) {
      dots.querySelectorAll("[data-svf-jump]").forEach(btn => {
        const j = +btn.dataset.svfJump;
        btn.classList.toggle("on", j === activeIdx);
      });
    }
  }

  function mountPlateLabels(root, w) {
    if (!root || typeof EVLABEL === "undefined" || typeof EVRASTER === "undefined") return;
    root.querySelectorAll(".svf-plate-host[data-svf-sp]").forEach(host => {
      const sIdx = +host.dataset.svfSp;
      const sp = w.spreads[sIdx];
      if (!sp) return;
      const files = plateFiles(w, sp);
      const fIdx = flipPlateIdx[sIdx] || 0;
      const file = files[fIdx];
      if (file) {
        /* the key goes after the caption, in the empty space under the plate */
        EVLABEL.render(host, EVPLATE_KEY(w.id, file), { keyHost: host.parentElement, keyBefore: host.nextElementSibling });
      }
    });
    /* keep the caption's Labels toggle in step with the shared label state */
    if (typeof EVLABEL !== "undefined") EVLABEL.syncToggles();
  }

  /* The figure study: the reading that goes under a plate's figure key. The
     key names each numbered part in one line; this paragraph explains how the
     parts work together, so the space under the picture carries teaching, not
     white paper. Authored per plate (src/realistic_plates.json), bilingual,
     and only where the page has the room for it. */
  const EV_FIGURE_STUDY = __EV_FIGURE_STUDY__;
  /* A plate can be placed on more than one section (Chapter 2 puts one salt
     plate on three), and the reading a section needs is not always the one the
     picture carries in general. The register therefore also allows a study
     keyed "plate|chapter/section", which wins for that section only; the plate
     reading stays as the fallback so every section keeps one either way. */
  function studyFor(key, wid, section) {
    if (!key) return null;
    if (wid && section) {
      const scoped = EV_FIGURE_STUDY[key + "|" + wid + "/" + section];
      if (scoped) return scoped;
    }
    return EV_FIGURE_STUDY[key] || null;
  }
  function fillFigureStudy(box, key, wid, section) {
    if (!box) return false;
    const study = studyFor(key, wid, section);
    /* the study is the fuller version of the figure note: on a page that
       carries both, the note would say the same thing twice */
    const inner = box.closest(".svf-page-inner");
    if (inner) inner.classList.toggle("svf-has-study", !!study);
    if (!study) { box.replaceChildren(); box.hidden = true; return false; }
    const h = document.createElement("h4");
    h.className = "svf-study-h";
    h.textContent = EV.lang === "hi" ? "चित्र पढ़ना" : EV.lang === "en" ? "Reading the figure" : "Reading the figure · चित्र पढ़ना";
    const body = document.createElement("p");
    body.className = "svf-study-body";
    const en = study.en || "", hi = study.hi || "";
    if (EV.lang === "both") {
      const e = document.createElement("span"); e.className = "svf-study-en"; e.textContent = en;
      const b = document.createElement("span"); b.className = "bi-hi"; b.textContent = hi;
      body.append(e, b);
    } else {
      body.textContent = EV.lang === "hi" ? hi : en;
    }
    box.replaceChildren(h, body);
    box.hidden = false;
    return true;
  }
  /* Authored per plate, not per section: whichever plate is showing carries its
     own reading, and a plate without one leaves the space to the figure note. */
  function mountFigureStudy(root, w) {
    const pages = new Set();
    root.querySelectorAll(".svf-figstudy[data-svf-study]").forEach(box => {
      const i = +box.dataset.svfStudy;
      const sp = w.spreads[i];
      if (!sp) return;
      const file = plateFiles(w, sp)[flipPlateIdx[i] || 0] || "";
      if (fillFigureStudy(box, file ? EVPLATE_KEY(w.id, file) : "", w.id, sp.section)) pages.add(box.closest(".svf-page"));
    });
    /* the study is mounted after buildFlipbookPagesHtml, so the page is fitted
       again with the reading in place instead of being measured without it */
    pages.forEach(pg => fitLive(pg));
  }

  function buildMindMapPageHtml(w, map) {
    if (!map) return "";
    const nodeCount = map.branches.reduce((n, branch) => n + branch.nodes.length, 0);
    const src = map.hero ? plateSrc(w.id, map.hero) : "";
    const heroAlt = BI(map.heroAlt || "Chapter illustration", map.heroAltHi || "अध्याय चित्र");
    const hero = src ? `<img class="svf-map-hero-img" src="${esc(src)}" alt="${esc(heroAlt)}" loading="lazy" decoding="async" draggable="false">` : "";
    const branches = map.branches.map((branch, bi) => `
      <section class="svf-map-branch" style="--map-accent:${esc(branch.color)}" aria-label="${esc(BI(branch.title, branch.titleHi))}">
        <span class="svf-map-joint" aria-hidden="true">${esc(branch.icon)}</span>
        <div class="svf-map-branchhead">
          <span class="svf-map-branch-index">${String(bi + 1).padStart(2, "0")}</span>
          <h4>${EV.lang === "both" ? BX(branch.title, branch.titleHi) : esc(BI(branch.title, branch.titleHi))}</h4>
          <p>${EV.lang === "both" ? BX(branch.summary, branch.summaryHi) : esc(BI(branch.summary, branch.summaryHi))}</p>
        </div>
        <div class="svf-map-nodes">
          ${branch.nodes.map(node => `<button type="button" class="svf-map-node svf-interactive" data-svf-goto="${node.spread}" data-svf-mindmap-node="${esc(node.section)}" aria-label="${esc(BI(`Review ${node.section}: ${node.en}`, `खंड ${node.section} दोबारा पढ़ें: ${node.hi}`))}">
            <span class="svf-map-node-sec">${esc(node.section)}</span>
            <span class="svf-map-node-title">${EV.lang === "both" ? BX(node.en, node.hi) : esc(BI(node.en, node.hi))}</span>
            <span class="svf-map-node-arrow" aria-hidden="true">↗</span>
          </button>`).join("")}
        </div>
      </section>`).join("");
    return `
      <div class="svf-page svf-mindmap-page" data-svf-mindmap="${esc(w.id)}">
        <div class="svf-page-inner svf-mindmap-inner">
          <div class="svf-map-topline">
            <div>
              <span class="svf-map-kicker">${esc(BI("CHAPTER SYNTHESIS", "अध्याय-सार"))}</span>
              <h2>${EV.lang === "both" ? BX(map.title, map.titleHi) : esc(BI(map.title, map.titleHi))}</h2>
              <p>${EV.lang === "both" ? BX(map.subtitle, map.subtitleHi) : esc(BI(map.subtitle, map.subtitleHi))}</p>
            </div>
            <span class="svf-map-count"><b>${nodeCount}</b><span>${esc(BI("topics", "विषय"))}</span><i aria-hidden="true">·</i><b>${map.branches.length}</b><span>${esc(BI("branches", "शाखाएँ"))}</span></span>
          </div>
          <div class="svf-map-root">
            ${hero ? `<div class="svf-map-hero">${hero}</div>` : ""}
            <div class="svf-map-root-copy">
              <span class="svf-map-root-label">${esc(BI("THE BIG IDEA", "मुख्य विचार"))}</span>
              <div class="svf-map-root-title"><span class="svf-map-cell-orbit" aria-hidden="true"><i></i><i></i><i></i></span><strong>${EV.lang === "both" ? BX(map.root, map.rootHi) : esc(BI(map.root, map.rootHi))}</strong></div>
              <p>${EV.lang === "both" ? BX(map.rootNote, map.rootNoteHi) : esc(BI(map.rootNote, map.rootNoteHi))}</p>
            </div>
          </div>
          <div class="svf-map-tree">${branches}</div>
          <div class="svf-map-foot"><span aria-hidden="true">✦</span>${esc(BI("Choose any topic to return to that illustrated spread.", "किसी विषय को चुनकर उसके सचित्र खंड पर लौटें।"))}</div>
          <div class="svf-pnum">${esc(BI("Chapter Mind Map", "अध्याय का माइंड मैप"))}</div>
        </div>
      </div>`;
  }

  function buildFlipbookPagesHtml(w) {
    const subjLabel = w.subject === "phy" ? BI("Physics", "भौतिक विज्ञान")
      : w.subject === "chem" ? BI("Chemistry", "रसायन विज्ञान")
      : BI("Biology", "जीव विज्ञान");
    const stamps = stampsFor(w);
    const mindMap = chapterMindMap(w);
    const heroFile = w.spreads.length ? plateFiles(w, w.spreads[0])[0] : "";
    const heroSrc = plateSrc(w.id, heroFile);
    const heroMeta = EVRASTER.metaFor(heroFile);
    const tocItems = w.spreads.map((sp, i) => {
      const stamped = (EV.progress[pkey(w, sp)] || {}).stamped;
      return `<button type="button" class="svf-toc-row svf-interactive" data-svf-goto="${i}">
        <span class="svf-toc-sec">${esc(sp.section)}</span>
        <span class="svf-toc-ttl">${EV.lang === "both" ? BX(sp.title, sp.titleHi) : esc(BI(sp.title, sp.titleHi))}</span>
        <span class="svf-toc-st">${stamped ? "★" : "→"}</span>
      </button>`;
    }).join("") + `
      <button type="button" class="svf-toc-row svf-interactive svf-toc-q" data-svf-goto-q="0">
        <span class="svf-toc-sec">Q</span>
        <span class="svf-toc-ttl">${esc(BI("Chapter Questions", "अध्याय के प्रश्न"))}</span>
        <span class="svf-toc-st">→</span>
      </button>` + (mindMap ? `
      <button type="button" class="svf-toc-row svf-interactive svf-toc-map" data-svf-goto-map="1">
        <span class="svf-toc-sec">✦</span>
        <span class="svf-toc-ttl">${esc(BI("Chapter Mind Map", "अध्याय का माइंड मैप"))}</span>
        <span class="svf-toc-st">→</span>
      </button>` : "");

    // Page 0: Hard Front Cover
    let pages = `
      <div class="svf-page svf-cover svf-hard" data-density="hard">
        <div class="svf-cover-inner">
          <div class="svf-cover-kicker">ANVEXIA · ${esc(BI("CLASS", "कक्षा"))} ${esc(w.cls || "X")} · ${esc(subjLabel.toUpperCase())}</div>
          <div class="svf-cover-ornament" aria-hidden="true">⚛</div>
          <h2 class="svf-cover-title">${EV.lang === "both" ? BX(w.title, w.titleHi) : esc(BI(w.title, w.titleHi))}</h2>
          <p class="svf-cover-tag">${esc(BI("Science, brought to life.", "विज्ञान को जीवंत देखिए।"))}</p>
          <div class="svf-cover-pills">
            <span>${w.spreads.length} ${esc(BI("Illustrated Spreads", "सचित्र स्प्रेड"))}</span>
            <span>${esc(BI("Completed", "पूर्ण"))} ${stamps}/${w.spreads.length}</span>
          </div>
          <div class="svf-cover-foot">${esc(BI("Peel corner or click Next → to open flipbook", "पन्ना पलटने के लिए कोना खींचें या आगे दबाएँ →"))}</div>
        </div>
      </div>
      <div class="svf-page svf-toc-page">
        <div class="svf-page-inner">
          <div class="svf-phead"><span>${esc(BI("Contents", "विषय-सूची"))}</span><span>${w.spreads.length} ${esc(BI("sections", "खंड"))}</span></div>
          <div class="svf-toc-list">${tocItems}</div>
        </div>
      </div>
      <div class="svf-page svf-overview-page">
        <div class="svf-page-inner">
          <div class="svf-phead"><span>${esc(BI("Chapter overview", "अध्याय परिचय"))}</span><span>${esc(subjLabel)}</span></div>
          ${heroSrc ? `<figure class="svf-hero ${heroMeta.background === "paper" ? "ev-plate-paper" : ""}" data-ev-plate="${esc(heroFile)}" style="${EVRASTER.hostStyle(heroFile, 320)}"><img src="${heroSrc}" alt="${esc(BI(w.title, w.titleHi))}" decoding="async" draggable="false" width="${heroMeta.width}" height="${heroMeta.height}" data-ev-plate="${esc(heroFile)}"></figure>` : ""}
          <h3 class="svf-title">${EV.lang === "both" ? BX(w.title, w.titleHi) : esc(BI(w.title, w.titleHi))}</h3>
          ${typeof RETIRED !== "undefined" && RETIRED[w.id]
            ? `<p class="svf-retired">${esc(BI(
                "Kept for reference — " + RETIRED[w.id].reason + ". Its plates and notes are still readable.",
                "संदर्भ के लिए रखा गया — 2026-27 की NCERT पुस्तक का अध्याय नहीं। इसके चित्र और टिप्पणियाँ अब भी पढ़ी जा सकती हैं।"))}</p>`
            : ""}
          <p class="svf-concept">${esc(BI("Each spread pairs one NCERT section (left) with its illustrated plate (right). The plate opens clean — tap Labels for the numbered figure key, then a number for its bilingual note, answer the question in the check strip, then turn the page.", "हर स्प्रेड में बाईं ओर NCERT खंड और दाईं ओर उसका चित्र है। चित्र साफ़ खुलता है — क्रमांकित कुंजी के लिए लेबल दबाएँ, फिर किसी नंबर पर टैप कर द्विभाषी नोट पढ़ें, नीचे दिए प्रश्न का उत्तर दें, फिर पन्ना पलटें।"))}</p>
          <div class="svf-pnum">2</div>
        </div>
      </div>`;

    // Spreads: 2 pages per NCERT section (Left = Concept + NCERT points, Right = Plate + Figure note)
    w.spreads.forEach((sp, i) => {
      const pg = pget(w, sp);
      const files = plateFiles(w, sp);
      const curIdx = Math.min(files.length - 1, Math.max(0, flipPlateIdx[i] || 0));
      const curFile = files[curIdx] || "";
      const curMeta = EVRASTER.metaFor(curFile);
      const imgSrc = plateSrc(w.id, curFile);

      const formulaHtml = sp.formula
        ? `<div class="svf-formula">
             <span class="svf-flabel">${esc(sp.formula.label)}</span>
             <div class="svf-feq">${formatFormulaHtml(sp.formula.eq)}</div>
             ${sp.formula.note ? `<small>${esc(sp.formula.note)}</small>` : ""}
           </div>`
        : "";

      /* Three NCERT bullets carry the extra text a textbook page has: a
         definition, a number, an example. No question on the page — the
         exercises live at the end of the chapter. */
      const pts = sp.points || [], ptsHi = sp.pointsHi || [];
      const pointsHtml = pts.length ? `<ul class="svf-points">${pts.map((p, pi) => {
        const en = EV.lang === "hi" ? "" : `<span>${esc(p)}</span>`;
        const hiTxt = (EV.lang === "both" || EV.lang === "hi") && ptsHi[pi]
          ? `<span class="bi-hi">${esc(ptsHi[pi])}</span>` : "";
        return `<li>${en}${hiTxt}</li>`;
      }).join("")}</ul>` : "";
      const fig = `${esc(BI("Figure", "चित्र"))} ${esc(sp.section)}`;
      const figNote = sp.figNote
        ? `<p class="svf-fignote">${EV.lang === "both" ? BX(sp.figNote, sp.figNoteHi || sp.figNote) : esc(EV.lang === "hi" ? (sp.figNoteHi || sp.figNote) : sp.figNote)}</p>`
        : "";

      pages += `
      <div class="svf-page svf-left-page" data-spread="${i}">
        <div class="svf-page-inner">
          <div class="svf-phead">
            <span class="svf-sec">${esc(sp.section)}</span>
            <span class="svf-stamp ${pg.stamped ? "earned" : ""}">${pg.stamped ? "★ " + esc(t("stamp")) : esc(BI("Section", "खंड")) + " " + (i + 1) + " / " + w.spreads.length}</span>
          </div>
          <h3 class="svf-title">${EV.lang === "both" ? BX(sp.title, sp.titleHi) : esc(BI(sp.title, sp.titleHi))}</h3>
          ${(() => {
            /* Book-faithful concepts: "¶" separates paragraphs and a "## "
               marks a book-style sub-heading (e.g. Mitosis / Meiosis / Need
               of Meiosis in the Cell Division section). Spreads without the
               markers render exactly as before — one <p class="svf-concept">. */
            const rawE = String(sp.concept || ""), rawH = String(sp.conceptHi || "");
            const pe = rawE.split(/\s*¶\s*/).map(s => s.trim()).filter(Boolean);
            const ph = rawH.split(/\s*¶\s*/).map(s => s.trim()).filter(Boolean);
            if (!rawE.includes("¶") || pe.length !== ph.length) {
              return `<p class="svf-concept">${EV.lang === "both" ? BX(rawE.replace(/\s*¶\s*/g, " ").replace(/## /g, ""), rawH.replace(/\s*¶\s*/g, " ").replace(/## /g, "")) : esc(BI(rawE, rawH).replace(/\s*¶\s*/g, " ").replace(/## /g, ""))}</p>`;
            }
            return `<div class="svf-concept svf-concept-blocks">` + pe.map((b, i) => {
              const subE = b.startsWith("## "), subH = ph[i].startsWith("## ");
              const e = subE ? b.slice(3) : b, h = subH ? ph[i].slice(3) : ph[i];
              const cls = subE || subH ? "svf-csub" : "svf-cpara";
              return `<p class="${cls}">${EV.lang === "both" ? BX(e, h) : esc(BI(e, h))}</p>`;
            }).join("") + `</div>`;
          })()}
          ${formulaHtml}
          ${pointsHtml}
          <div class="svf-pnum">${spreadPage(i)}</div>
        </div>
      </div>
      <div class="svf-page svf-right-page" data-spread="${i}">
        <div class="svf-page-inner">
          <div class="svf-phead">
            <span class="svf-sec">${fig}</span>
            ${files.length > 1 ? `<button type="button" class="svf-cycle svf-interactive" data-svf-cycle="${i}" aria-label="${esc(BI("Next illustration", "अगला चित्र") + ": " + nextPlateTitle(w, sp, files, curIdx))}">${curIdx + 1} / ${files.length} ↻</button>` : ""}
          </div>
          ${imgSrc ? `
            <figure class="svf-plate-wrap svf-interactive">
              <div class="svf-plate-host ${curMeta.background === "paper" ? "ev-plate-paper" : ""}" data-svf-sp="${i}" data-ev-plate="${esc(curFile)}" style="${EVRASTER.hostStyle(curFile, 340)}">
                <img src="${imgSrc}" alt="${esc(plateTitle(w, sp, curFile))}" decoding="async" draggable="false" width="${curMeta.width}" height="${curMeta.height}" data-ev-plate="${esc(curFile)}">
              </div>
              <figcaption class="svf-caption">
                <span class="svf-caption-text" data-svf-caption="${i}" aria-live="polite"><b>${fig}</b> ${EV.lang === "both" ? BX(plateRole(w, sp, curFile).en, plateRole(w, sp, curFile).hi) : esc(plateTitle(w, sp, curFile))}</span>
                <span class="svf-caption-actions" data-svf-actions="${i}">
                  ${typeof EVLABEL !== "undefined" && typeof EVPLATE_KEY === "function" && EVLABEL.has(EVPLATE_KEY(w.id, curFile)) ? `<button type="button" class="svf-labels svf-interactive" data-ev-labels data-svf-labels="${i}" aria-pressed="false">${esc(BI("Labels", "लेबल"))}</button>` : ""}
                  <button type="button" class="svf-zoom svf-interactive" data-svf-zoom="${i}">${esc(BI("Enlarge", "बड़ा करें"))}</button>
                </span>
              </figcaption>
            </figure>
          ` : (() => {
            const policy = typeof EVRASTER !== "undefined" && EVRASTER.policyFor ? EVRASTER.policyFor(w.id, sp.section) : null;
            const held = policy && policy.status === "ORIGINAL_REQUIRED_HOLD";
            const textOnly = policy && policy.status === "TEXT_OR_EXERCISE_NO_PLATE";
            return `<div class="svf-plate-fallback ${held ? "svf-quality-hold" : ""} ${textOnly ? "svf-text-exercise" : ""}" data-visual-status="${esc(policy ? policy.status : "UNMAPPED")}">
              <p>${esc(held
                ? BI("Original visual on quality hold — no copied, blurry or mismatched substitute is shown. Read the concept while the matched plate is reviewed.", "मूल चित्र गुणवत्ता-समीक्षा में है — नकल की हुई, धुंधली या असंगत तस्वीर नहीं दिखाई गई है। मिलान वाले चित्र की समीक्षा तक अवधारणा पढ़ें।")
                : textOnly
                  ? BI("Review and apply — use the facing questions and the chapter's matched figures; no unrelated filler image is needed here.", "पुनरावृत्ति और अभ्यास — सामने के प्रश्न तथा अध्याय के सुमेलित चित्र देखें; यहाँ असंबंधित चित्र की आवश्यकता नहीं है।")
                  : BI("The illustration for this section is not available yet. Read the concept on the facing page.", "इस खंड का चित्र अभी उपलब्ध नहीं है। सामने के पृष्ठ पर अवधारणा पढ़ें।"))}</p>
            </div>`;
          })()}
          <div class="svf-figstudy" data-svf-study="${i}" hidden></div>
          ${figNote}
          ${typeof EVSIMS !== "undefined" && EVSIMS.has(sp.id) ? `<button type="button" class="svf-sim svf-interactive" data-svf-sim="${esc(sp.id)}">▶ ${esc(BI("Try it", "प्रयोग करें"))} · ${esc(EVSIMS.label(sp.id))}</button>` : ""}
          <div class="svf-pnum">${spreadPage(i) + 1}</div>
        </div>
      </div>`;
    });

    /* ------------------------- chapter exercises ------------------------- */
    const qPages = qPageCount(w);
    for (let qp = 0; qp < qPages; qp++) {
      const from = qp * QUESTIONS_PER_PAGE;
      const items = w.spreads.slice(from, from + QUESTIONS_PER_PAGE);
      const cards = items.map((sp, k) => {
        const qi = from + k, pr = P(sp), raw = sp.predict || { q: "", options: [], a: 0 }, rawHi = sp.predictHi;
        const rawOpts = Array.isArray(raw.options) ? raw.options : pr.options;
        const rawHiOpts = rawHi && Array.isArray(rawHi.options) && rawHi.options.length === pr.options.length ? rawHi.options : null;
        const opts = pr.options.map((o, oi) => {
          const lbl = EV.lang === "both" && rawHiOpts ? BX(rawOpts[oi], rawHiOpts[oi]) : esc(o);
          return `<button type="button" class="svf-qopt svf-interactive" data-svf-q="${qi}" data-svf-opt="${oi}"><b>${String.fromCharCode(65 + oi)}</b><span>${lbl}</span></button>`;
        }).join("");
        return `<div class="svf-q" data-svf-qcard="${qi}">
          <div class="svf-qh"><b>${qi + 1}</b><span>${esc(sp.section)} · ${esc(BI(sp.title, sp.titleHi))}</span></div>
          <p class="svf-qstem">${EV.lang === "both" && rawHi ? BX(raw.q, rawHi.q) : esc(pr.q)}</p>
          <div class="svf-qopts">${opts}</div>
          <div class="svf-qwhy" hidden></div>
        </div>`;
      }).join("");
      pages += `
      <div class="svf-page svf-qpage" data-qpage="${qp}">
        <div class="svf-page-inner">
          <div class="svf-phead"><span class="svf-sec">${esc(BI("Chapter Questions", "अध्याय के प्रश्न"))}</span><span>${esc(BI("Exercises", "अभ्यास"))} ${qp + 1} / ${qPages}</span></div>
          <h3 class="svf-qtitle">${esc(BI("Answer these after reading the chapter", "अध्याय पढ़ने के बाद इनके उत्तर दें"))}</h3>
          <div class="svf-qlist">${cards}</div>
          <div class="svf-pnum">${spreadPage(w.spreads.length) + qp}</div>
        </div>
      </div>`;
    }

    // Chapter synthesis: the mind map follows the end-of-chapter questions.
    if (mindMap) pages += buildMindMapPageHtml(w, mindMap);

    // Hard Back Cover
    pages += `
      <div class="svf-page svf-cover svf-back svf-hard" data-density="hard">
        <div class="svf-cover-inner">
          <div class="svf-cover-kicker">ANVEXIA · END OF CHAPTER</div>
          <h2 class="svf-cover-title">${esc(BI("Chapter Questions", "अध्याय के प्रश्न"))}</h2>
          <p class="svf-cover-tag">${esc(BI("Sections completed", "पूर्ण खंड"))} · ${stamps} / ${w.spreads.length}</p>
          <div class="svf-back-actions svf-interactive">
            <button type="button" class="btn primary" id="svfStartQuiz">${esc(BI("Answer Chapter Questions →", "अध्याय के प्रश्न हल करें →"))}</button>
          </div>
        </div>
      </div>`;
    return pages;
  }

  function populateFlipChapterSelect(activeId) {
    const sel = $("svFlipChapter");
    if (!sel || typeof CATALOGUE_ALL === "undefined") return;
    sel.innerHTML = CATALOGUE_ALL.map(c =>
      `<option value="${esc(c.id)}" ${c.id === activeId ? "selected" : ""}>[${esc(c.cls)}] ${esc(BI(c.title, c.hi))}</option>`
    ).join("");
    if (flipWorld && !CATALOGUE_ALL.some(c => c.id === flipWorld.id)) {
      sel.insertAdjacentHTML("afterbegin", `<option value="${esc(flipWorld.id)}" selected>[${esc(flipWorld.cls || "XI")}] ${esc(BI(flipWorld.title, flipWorld.titleHi))}</option>`);
    }
  }

  function wireFlipInnerActions(book, w) {
    book.querySelectorAll(".svf-plate-host[data-svf-sp], .svf-hero[data-ev-plate]").forEach(host => {
      const img = host.querySelector("img"), file = host.dataset.evPlate || "";
      if (img && file) EVRASTER.applyImage(host, img, file, { maxHeight: host.classList.contains("svf-hero") ? 320 : 340 });
    });
    stopFlipDragPropagation(book);
    mountPlateLabels(book, w);
    mountFigureStudy(book, w);

    book.querySelectorAll("[data-svf-goto]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const sIdx = +btn.dataset.svfGoto;
        if (flipInst) flipInst.flip(spreadPage(sIdx));
      };
    });

    /* The contents page links to the exercises the way a textbook's contents
       lists its end-of-chapter questions. */
    book.querySelectorAll("[data-svf-goto-q]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        if (flipInst) flipInst.flip(qFirstPage(w));
      };
    });
    book.querySelectorAll("[data-svf-goto-map]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        if (flipInst && chapterMindMap(w)) flipInst.flip(mindMapPage(w));
      };
    });

    /* Chapter exercises: one question per section, answered at the end of the
       chapter. A correct answer completes that section in the progress table. */
    book.querySelectorAll(".svf-qopt[data-svf-q]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const qi = +btn.dataset.svfQ, optIdx = +btn.dataset.svfOpt;
        const sp = w.spreads[qi];
        const card = btn.closest(".svf-q");
        if (!sp || !card || card.dataset.answered) return;
        card.dataset.answered = "1";
        const prediction = P(sp), correct = prediction.a, ok = optIdx === correct;
        card.querySelectorAll("[data-svf-opt]").forEach(b => {
          const oi = +b.dataset.svfOpt;
          b.classList.add(oi === correct ? "correct" : (oi === optIdx ? "wrong" : "dim"));
          b.disabled = true;
        });
        const why = card.querySelector(".svf-qwhy");
        if (why) {
          const whyEn = sp.predict && sp.predict.why || prediction.why;
          const whyHi = sp.predictHi && sp.predictHi.why || whyEn;
          why.hidden = false;
          why.innerHTML = EV.lang === "both" && sp.predictHi
            ? BX(whyEn, whyHi) : esc(prediction.why || BI(sp.explain, sp.explainHi));
        }
        const pg = pget(w, sp);
        pg.answer = optIdx; pg.locked = true; pg.flap = true;
        const newly = ok && !pg.stamped;
        if (ok) pg.stamped = true;
        saveProgress();
        if (EV.world && EV.world.id === w.id) { renderLesson(); renderMeters(); }
        fitLive(card.closest(".svf-page"));
        if (newly) celebrate("stamp");
        toast(ok ? BI("Correct. Study the figure to confirm why.", "सही। कारण समझने के लिए चित्र देखें।")
                 : BI("Answer recorded — read the explanation below.", "उत्तर दर्ज — नीचे व्याख्या पढ़ें।"), "ok");
      };
    });

    book.querySelectorAll("[data-svf-cycle]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const sIdx = +btn.dataset.svfCycle;
        const sp = w.spreads[sIdx];
        const files = plateFiles(w, sp);
        if (files.length > 1) {
          const n = ((flipPlateIdx[sIdx] || 0) + 1) % files.length;
          flipPlateIdx[sIdx] = n;
          const host = book.querySelector(`.svf-plate-host[data-svf-sp="${sIdx}"]`);
          const img = host && host.querySelector("img");
          const src = plateSrc(w.id, files[n]);
          btn.textContent = `${n + 1} / ${files.length} ↻`;
          btn.setAttribute("aria-label", BI("Next illustration", "अगला चित्र") + ": " + nextPlateTitle(w, sp, files, n));
          const caption = book.querySelector(`[data-svf-caption="${sIdx}"]`);
          if (caption) {
            const role = plateRole(w, sp, files[n]);
            const figLabel = `<b>${esc(BI("Figure", "चित्र"))} ${esc(sp.section)}</b> `;
            caption.innerHTML = figLabel + (EV.lang === "both" ? BX(role.en, role.hi) : esc(BI(role.en, role.hi)));
          }
          if (img && host) {
            Promise.resolve(warmImage(src)).then(() => {
              if ((flipPlateIdx[sIdx] || 0) !== n) return;
              if (typeof EVLABEL !== "undefined") EVLABEL.destroy(host);
              EVRASTER.applyImage(host, img, files[n], { maxHeight: 340 });
              img.alt = plateTitle(w, sp, files[n]);
              img.src = src;
              if (typeof EVLABEL !== "undefined") EVLABEL.render(host, EVPLATE_KEY(w.id, files[n]), { keyHost: host.parentElement, keyBefore: host.nextElementSibling });
              /* keep this spread's Labels toggle in step with the plate it now shows */
              const hasLb = typeof EVLABEL !== "undefined" && EVLABEL.has(EVPLATE_KEY(w.id, files[n]));
              let lb = book.querySelector(`[data-svf-labels="${sIdx}"]`);
              const lbActions = book.querySelector(`[data-svf-actions="${sIdx}"]`);
              if (!lb && hasLb && lbActions) {
                lb = document.createElement("button");
                lb.type = "button"; lb.className = "svf-labels svf-interactive";
                lb.setAttribute("data-ev-labels", ""); lb.setAttribute("data-svf-labels", String(sIdx));
                lb.setAttribute("aria-pressed", "false"); lb.textContent = BI("Labels", "लेबल");
                lbActions.insertBefore(lb, lbActions.firstChild);
              }
              if (lb) {
                if (hasLb) lb.hidden = false;
                else lb.remove();
              }
              if (typeof EVLABEL !== "undefined") EVLABEL.syncToggles();
              const studyBox = book.querySelector(`.svf-figstudy[data-svf-study="${sIdx}"]`);
              const spNow = w.spreads[sIdx] || {};
              fillFigureStudy(studyBox, EVPLATE_KEY(w.id, files[n]), w.id, spNow.section);
              fitLive(studyBox && studyBox.closest(".svf-page"));
              fitLive(host.closest(".svf-page"));
            });
          }
        }
      };
    });

    book.querySelectorAll("[data-svf-zoom]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const sIdx = +btn.dataset.svfZoom;
        const sp = w.spreads[sIdx];
        const host = book.querySelector(`.svf-plate-host[data-svf-sp="${sIdx}"]`);
        const img = host && host.querySelector("img");
        const files = plateFiles(w, sp);
        const file = files[flipPlateIdx[sIdx] || 0];
        if (img && typeof EVZOOM !== "undefined" && EVZOOM.openImg) {
          EVZOOM.openImg(img.src, plateTitle(w, sp, file), file ? EVPLATE_KEY(w.id, file) : "");
        } else if (img) {
          window.open(img.src, "_blank", "noopener");
        }
      };
    });

    book.querySelectorAll("[data-svf-sim]").forEach(btn => {
      btn.onclick = e => { e.stopPropagation(); if (typeof EVSIMS !== "undefined") EVSIMS.open(btn.dataset.svfSim); };
    });

    const qBtn = $("svfStartQuiz");
    if (qBtn) qBtn.onclick = e => {
      e.stopPropagation();
      closeFlipbook();
      EV.world = w;
      setView("quiz");
    };
    /* a missing plate degrades to a text panel instead of a broken image */
    book.querySelectorAll(".svf-plate-host img, .svf-hero img").forEach(img => {
      img.addEventListener("error", () => {
        const wrap = img.closest(".svf-plate-wrap, .svf-hero");
        if (wrap) wrap.classList.add("svf-missing");
      }, { once: true });
    });
  }

  /* Prefer fitting, but never hide content that still exceeds the minimum font
     scale. Such pages become keyboard- and touch-scrollable instead. */
  function setPageScrollable(inner, on) {
    if (!inner) return;
    inner.classList.toggle("svf-scrollable", on);
    if (on) {
      inner.setAttribute("tabindex", "0");
      inner.setAttribute("role", "region");
      inner.setAttribute("aria-label", BI("Scrollable page. Scroll to read more.", "स्क्रॉल करने योग्य पृष्ठ। और पढ़ने के लिए नीचे स्क्रॉल करें।"));
    } else {
      inner.removeAttribute("tabindex");
      inner.removeAttribute("role");
      inner.removeAttribute("aria-label");
    }
  }

  function fitPages(book) {
    if (!flipInst || typeof document === "undefined" || !document.body || !document.body.appendChild) return true;
    let r = null;
    try { r = flipInst.getBoundsRect && flipInst.getBoundsRect(); } catch (_e) {}
    const shown = Array.from(book.querySelectorAll(".svf-page")).find(x => x.offsetWidth && x.offsetHeight);
    const pw = (shown && shown.offsetWidth) || (r && r.pageWidth);
    const ph = (shown && shown.offsetHeight) || (r && r.height);
    if (!pw || !ph) return false;
    const box = document.createElement("div");
    box.className = "sv-flip-book svf-measure";
    box.style.cssText = "position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;width:" + pw + "px";
    document.body.appendChild(box);
    book.querySelectorAll(".svf-page").forEach(pg => {
      if (pg.classList.contains("svf-cover")) return;
      const c = pg.cloneNode(true);
      c.style.cssText = "display:block;position:relative;width:" + pw + "px;height:" + ph + "px";
      box.appendChild(c);
      /* Full-width layout pass: text NEVER shrinks (--fs stays 1); a page
         that no longer fits simply becomes scrollable instead. */
      const inner = c.querySelector(".svf-page-inner");
      const over = !!inner && (inner.scrollHeight > inner.clientHeight + 1 || inner.scrollWidth > inner.clientWidth + 1);
      /* on the inner element: StPageFlip rewrites the page's own style attribute */
      const live = pg.querySelector(".svf-page-inner");
      if (live) {
        live.style.setProperty("--fs", "1");
        setPageScrollable(live, over);
      }
      c.remove();
    });
    box.remove();
    return true;
  }

  function fitLive(pg) {
    const inner = pg && pg.querySelector(".svf-page-inner");
    if (!inner || !inner.clientHeight) return;
    /* never shrink the text: keep --fs at 1 and let the page scroll */
    inner.style.setProperty("--fs", "1");
    setPageScrollable(inner, inner.scrollHeight > inner.clientHeight + 1 || inner.scrollWidth > inner.clientWidth + 1);
  }

  function openFlipbook(chapterId, spreadIdx, customWorld) {
    const modal = $("svFlipbookModal"), wrap = $("svFlipWrap");
    let book = $("svFlipBook");
    if (!modal || !wrap) return;
    if (!book) { destroyFlipInstance(); book = $("svFlipBook"); }

    const w = customWorld || (chapterId ? getWorld(chapterId) : (EV.world || getWorld("c10_carbon")));
    // A fresh open always starts on the realistic 2D plate (index 0). Only a
    // rebuild while the book is already open (language switch, resize) keeps
    // the current illustration cycle; never carry an index across chapters.
    if (!isFlipOpen() || (flipWorld && flipWorld.id !== w.id)) flipPlateIdx = {};
    flipWorld = w;
    const toQuestions = spreadIdx === "questions";
    const toMindMap = spreadIdx === "mindmap" && !!chapterMindMap(w);
    const targetSpread = toQuestions ? Math.max(0, w.spreads.length - 1)
      : typeof spreadIdx === "number" ? Math.max(0, Math.min(w.spreads.length - 1, spreadIdx))
      : (EV.world && EV.world.id === w.id ? (WORLD.index || 0) : 0);

    modal.hidden = false;
    destroyFlipInstance();
    book = $("svFlipBook");
    populateFlipChapterSelect(w.id);
    book.innerHTML = buildFlipbookPagesHtml(w);
    addPageCorners(book);

    const dots = $("svFlipDots");
    if (dots) {
      dots.innerHTML = `<button type="button" class="pdot" data-svf-jump="-1" title="Cover">C</button>` +
        w.spreads.map((s, idx) => {
          const st = (EV.progress[pkey(w, s)] || {}).stamped ? "stamped" : "";
          return `<button type="button" class="pdot ${st}" data-svf-jump="${idx}" title="${esc(s.section)} ${esc(s.title)}">${idx + 1}</button>`;
        }).join("");
      dots.querySelectorAll("[data-svf-jump]").forEach(b => {
        b.onclick = () => {
          const j = +b.dataset.svfJump;
          if (!flipInst) return;
          flipInst.flip(j < 0 ? 0 : spreadPage(j));
        };
      });
    }

    const startPage = toQuestions ? qFirstPage(w)
      : toMindMap ? mindMapPage(w)
      : typeof spreadIdx === "number" || (EV.world && EV.world.id === w.id) ? spreadPage(targetSpread) : 0;
    warmChapter(w, targetSpread);
    const rect = wrap.getBoundingClientRect();
    const availW = Math.max(320, rect.width || (window.innerWidth - 12));
    const availH = Math.max(360, rect.height || (window.innerHeight - 96));
    const portrait = availW < 900 || availW / availH < 1.15;
    const pageW = portrait ? Math.max(300, Math.floor(availW - 2)) : Math.max(360, Math.floor((availW - 4) / 2));
    const pageH = Math.max(360, Math.floor(availH - 2));

    const pageEls = book.querySelectorAll(".svf-page");
    if (typeof window.PageFlip === "function" && pageEls.length > 0) {
      flipInst = new window.PageFlip(book, {
        width: pageW,
        height: pageH,
        size: "stretch",
        minWidth: portrait ? pageW : 280,   /* StPageFlip goes single-page only below 2×minWidth */
        maxWidth: 4096,
        minHeight: 340,
        maxHeight: 2400,
        maxShadowOpacity: 0.42,
        showCover: true,
        usePortrait: portrait,
        mobileScrollSupport: false,
        startPage: startPage,
        flippingTime: reducedMotion() ? 90 : 540
      });
      /* fit once the book has real page sizes (StPageFlip lays out asynchronously) */
      const inst = flipInst;
      let tries = 0;
      const fitWhenReady = () => {
        if (flipInst !== inst) return;               /* book was rebuilt meanwhile */
        if (!fitPages(book) && ++tries < 30) requestAnimationFrame(fitWhenReady);
      };
      flipInst.loadFromHTML(pageEls);
      requestAnimationFrame(fitWhenReady);
      /* A second, delayed pass: the first fit can run before web fonts and
         async plate content settle, underestimating overflow on long spreads.
         Re-measure shortly after layout so svf-scrollable lands on every page
         that truly overflows. */
      setTimeout(() => { if (flipInst === inst) fitPages(book); }, 900);
      setTimeout(() => { if (flipInst === inst) fitPages(book); }, 1800);
      flipInst.on("flip", e => {
        const p = e && typeof e.data === "number" ? e.data : undefined;
        updateFlipHud(p);
        const sIdx = currentFlipSpreadIndex(p);
        warmChapter(w, sIdx);
        /* The initial async fitPages() pass can measure a page before web
           fonts/content settle, so it underestimates overflow and never adds
           svf-scrollable. The base .svf-page-inner has overflow:hidden, which
           then clips a long concept below the title. Re-measure the now-rendered
           current page (and its facing partner) on every flip so the scrollable
           class is always applied when a long spread is actually shown. */
        [pageEls[p], pageEls[p + 1]].forEach(pg => { if (pg) fitLive(pg); });
        try { localStorage.setItem("sciverse-flip-pos-v1", JSON.stringify({ id: w.id, s: sIdx })); } catch (_e) {}
        if (window.EV_2D_ONLY) { if (EV.world && EV.world.id === w.id) EV.flipSpread = sIdx; return; }
        if (EV.world && EV.world.id === w.id && EV.view === "book") {
          WORLD.jumpTo(sIdx);
          renderLesson(); renderMeters(); renderPageBar();
        }
      });
    }

    wireFlipInnerActions(book, w);
    updateFlipHud();
    animateScalePulse(modal.querySelector(".sv-flip-shell"));
  }

  function closeFlipbook() {
    const modal = $("svFlipbookModal");
    if (!modal || modal.hidden) return;
    destroyFlipInstance();
    modal.hidden = true;
  }

  /* ---------------------- 4. Instant Bilingual Search (MiniSearch 7.2.0) */
  let searchEngine = null;
  let allDocs = [];
  let activeFilter = "all";
  let selectedHitIdx = 0;
  let currentHits = [];

  function ensureSearchIndex() {
    if (searchEngine || typeof window.MiniSearch !== "function") return;
    const tokenize = str => String(str || "")
      .toLowerCase()
      .split(/[\s,.;:!?()[\]{}"'\/\\·—–\-+<>|=]+/)
      .filter(Boolean);

    searchEngine = new window.MiniSearch({
      fields: ["title", "titleHi", "concept", "conceptHi", "formula", "vocab", "chapterTitle", "chapterHi", "section"],
      storeFields: ["chapterId", "spreadIdx", "section", "title", "titleHi", "chapterTitle", "chapterHi", "cls", "subject", "formula"],
      tokenize,
      searchOptions: {
        boost: { title: 3.5, titleHi: 3.5, formula: 2.6, vocab: 2.2, concept: 1.4, conceptHi: 1.4, chapterTitle: 1.2 },
        prefix: true,
        fuzzy: 0.2
      }
    });

    allDocs = [];
    const catList = typeof CATALOGUE_ALL !== "undefined" ? CATALOGUE_ALL : CATALOGUE;
    catList.forEach(c => {
      const rawSpreads = typeof WORLDS !== "undefined" && WORLDS[c.id];
      /* Tools-shelf blueprint worlds use the same lazy getWorld() fallback as
         the reader; skipping raw-empty entries made six live spreads unsearchable. */
      const spreads = rawSpreads || (typeof getWorld === "function" ? getWorld(c.id).spreads : []);
      spreads.forEach((sp, sIdx) => {
        const doc = {
          id: `${c.id}__${sIdx}`,
          chapterId: c.id,
          spreadIdx: sIdx,
          cls: c.cls,
          subject: c.subject,
          chapterTitle: c.title || "",
          chapterHi: c.hi || "",
          section: sp.section || String(sIdx + 1),
          title: sp.title || "",
          titleHi: sp.titleHi || "",
          concept: String(sp.concept || "").replace(/\s*¶\s*/g, " ").replace(/## /g, ""),
          conceptHi: String(sp.conceptHi || "").replace(/\s*¶\s*/g, " ").replace(/## /g, ""),
          formula: sp.formula ? `${sp.formula.label || ""} ${sp.formula.eq || ""}` : "",
          vocab: (sp.vocab || []).map(v => v.join(" ")).join(" ") + " " + ((sp.vocabHi || []).map(v => v.join(" ")).join(" "))
        };
        allDocs.push(doc);
      });
    });
    searchEngine.addAll(allDocs);
  }

  function renderSearchResults() {
    ensureSearchIndex();
    const inp = $("svSearchInput"), box = $("svSearchResults");
    if (!box) return;
    const q = inp ? inp.value.trim() : "";
    let list = q && searchEngine ? searchEngine.search(q) : allDocs.slice(0, 40);
    if (activeFilter !== "all") {
      list = list.filter(d => d.cls === activeFilter || d.subject === activeFilter);
    }
    currentHits = list.slice(0, 32);
    if (selectedHitIdx >= currentHits.length) selectedHitIdx = 0;

    if (!currentHits.length) {
      box.innerHTML = `<div class="sv-search-empty">${esc(BI("No matching concepts found. Try English or हिंदी keywords (e.g., lens, कोशिका, Ohm, कार्बन, Bohr).", "कोई परिणाम नहीं मिला। अंग्रेज़ी या हिंदी शब्द लिखें (जैसे lens, कोशिका, Ohm, कार्बन)।"))}</div>`;
      return;
    }

    const subjBadge = s => s === "phy" ? "Physics · भौतिकी" : s === "chem" ? "Chemistry · रसायन" : "Biology · जीव";
    box.innerHTML = currentHits.map((h, idx) => {
      const files = (typeof EVRASTER !== "undefined" && EVRASTER.filesFor) ? EVRASTER.filesFor(h.chapterId, h.section).filter(f => String(f).indexOf("rx/") === 0) : [];
      const thumb = files.length ? EVPLATE_SRC(h.chapterId, files[0]) : "";
      return `
      <div class="sv-hit ${idx === selectedHitIdx ? "sel" : ""}" data-hit-idx="${idx}">
        ${thumb ? `<img class="sv-hit-thumb" src="${esc(thumb)}" alt="" loading="lazy" data-hit-3d="${idx}">` : ""}
        <div class="sv-hit-main" data-hit-3d="${idx}">
          <div class="sv-hit-meta">
            <span class="sv-hit-cls">Class ${esc(h.cls)}</span>
            <span class="sv-hit-subj ${esc(h.subject)}">${esc(subjBadge(h.subject))}</span>
            <span class="sv-hit-ch" data-section="${esc(h.section)}">${esc(BI(h.chapterTitle, h.chapterHi))} · ${esc(h.section)}</span>
          </div>
          <div class="sv-hit-title">${EV.lang === "both" ? BX(h.title, h.titleHi) : esc(BI(h.title, h.titleHi))}</div>
          ${h.formula ? `<div class="sv-hit-eq">${esc(h.formula)}</div>` : ""}
        </div>
        <div class="sv-hit-btns">
          <button type="button" class="btn ghost tiny" data-hit-2d="${idx}" title="Open in 2D Flipbook">2D</button>
          <button type="button" class="btn primary tiny" data-hit-3d="${idx}" title="Open in Book">Open</button>
        </div>
      </div>
    `;}).join("");

    box.querySelectorAll("[data-hit-3d]").forEach(el => {
      el.onclick = () => activateSearchHit(+el.getAttribute("data-hit-3d"), false);
    });
    box.querySelectorAll("[data-hit-2d]").forEach(el => {
      el.onclick = e => { e.stopPropagation(); activateSearchHit(+el.getAttribute("data-hit-2d"), true); };
    });
  }

  function activateSearchHit(idx, asFlipbook) {
    const h = currentHits[idx];
    if (!h) return;
    closeSearch();
    if (asFlipbook || window.EV_2D_ONLY) {
      openFlipbook(h.chapterId, h.spreadIdx);
    } else {
      openChapter(h.chapterId);
      WORLD.jumpTo(h.spreadIdx);
      renderLesson(); renderMeters(); renderPageBar(); renderSectionSelect();
    }
  }

  function searchableSpreadCount() {
    if (allDocs.length) return allDocs.length;
    const catList = typeof CATALOGUE_ALL !== "undefined" ? CATALOGUE_ALL : CATALOGUE;
    return catList.reduce((n, c) => {
      const raw = typeof WORLDS !== "undefined" && WORLDS[c.id];
      if (raw) return n + raw.length;
      return n + (typeof getWorld === "function" ? getWorld(c.id).spreads.length : 0);
    }, 0);
  }

  function searchPlaceholderText() {
    const count = searchableSpreadCount();
    return BI(`Search ${count} concepts, formulas, experiments in English or हिंदी…`,
      `अंग्रेज़ी या हिंदी में ${count} अवधारणाएँ, सूत्र, प्रयोग खोजें…`);
  }

  function openSearch(prefill) {
    const modal = $("svSearchModal"), inp = $("svSearchInput");
    if (!modal) return;
    closeFlipbook();
    modal.hidden = false;
    selectedHitIdx = 0;
    if (inp) {
      if (typeof prefill === "string") inp.value = prefill;
      inp.placeholder = searchPlaceholderText();
      setTimeout(() => inp.focus(), 20);
    }
    renderSearchResults();
  }

  function closeSearch() {
    const modal = $("svSearchModal");
    if (modal) modal.hidden = true;
  }

  /* -------------- 5. Higher Classes Expansion Studio (Class XI & XII) */
  const HIGHER_BLUEPRINTS = [
    {
      id: "c11_phy_mechanics",
      cls: "XI",
      subject: "phy",
      title: "Laws of Motion, Work-Energy & Rotational Equilibrium",
      hi: "गति के नियम, कार्य-ऊर्जा एवं घूर्णी संतुलन",
      text: `Laws of Motion and Work-Energy Theorem (NCERT Class XI Physics)

Newton's second law states that the net external force acting on a body equals the rate of change of linear momentum, F = dp/dt = m a. Impulse J = F Δt equals the change in momentum during collisions.

Friction on an inclined plane resolves weight mg into mg sin θ parallel to the incline and mg cos θ normal to the surface. Static friction prevents relative motion up to μs N while kinetic friction opposes sliding.

Work-Energy Theorem states that work done by the net force equals change in kinetic energy: W = ΔK = ½mv² - ½mu². Potential energy stored in an elastic spring obeys U = ½kx² where k is the spring constant.

Conservation of Mechanical Energy and Power: In conservative force fields, total mechanical energy E = K + U remains constant. Instantaneous mechanical power delivered by a force is P = F · v.`
    },
    {
      id: "c11_chem_bonding",
      cls: "XI",
      subject: "chem",
      title: "Chemical Bonding, VSEPR Geometry & Thermodynamics",
      hi: "रासायनिक आबंधन, VSEPR ज्यामिति एवं ऊष्मागतिकी",
      text: `Chemical Bonding and Molecular Structure (NCERT Class XI Chemistry)

Covalent bonding and VSEPR theory predict 3D molecular geometry from electron-pair repulsion: linear BeCl2 (180°), trigonal planar BF3 (120°), tetrahedral CH4 (109.5°), and pyramidal NH3 (107°).

Hybridisation mixes atomic orbitals into equivalent sp, sp2, and sp3 hybrid orbitals. Sigma bonds form by head-on overlap along the internuclear axis while pi bonds arise from lateral p-orbital overlap.

Chemical Thermodynamics and Enthalpy: The first law of thermodynamics states ΔU = q + w. Exothermic reactions release heat (ΔH < 0) while endothermic reactions absorb thermal energy (ΔH > 0).

Gibbs Free Energy and Chemical Equilibrium: Spontaneity is governed by ΔG = ΔH - TΔS. A reaction is spontaneous when ΔG < 0 and reaches dynamic equilibrium when ΔG = 0.`
    },
    {
      id: "c11_bio_cellcycle",
      cls: "XI",
      subject: "bio",
      title: "Cell Cycle, Mitosis, Biomolecules & Enzyme Kinetics",
      hi: "कोशिका चक्र, समसूत्री विभाजन, जैव-अणु एवं एंज़ाइम गतिकी",
      text: `Cell Cycle, Cell Division and Biomolecules (NCERT Class XI Biology)

Eukaryotic cell cycle progresses through Interphase (G1 growth, S phase DNA replication doubling DNA from 2C to 4C, and G2 preparation) followed by M phase mitosis and cytokinesis.

Mitosis stages — Prophase, Metaphase, Anaphase, and Telophase — align chromosomes on the equatorial metaphase plate and segregate sister chromatids equally to preserve chromosome number.

Biomolecules and Enzyme Catalysis: Enzymes are biological protein catalysts that lower activation energy Ea by forming a transient enzyme-substrate complex ES → E + P.

Factors Affecting Enzyme Activity: Reaction velocity rises with substrate concentration up to Vmax saturation (Michaelis-Menten kinetics) and exhibits optimal temperature and pH sensitivity.`
    },
    {
      id: "c12_phy_optics_em",
      cls: "XII",
      subject: "phy",
      title: "Electrostatics, Kirchhoff Circuits & Wave-Ray Optics",
      hi: "स्थिरवैद्युतिकी, किरचॉफ परिपथ एवं किरण-तरंग प्रकाशिकी",
      text: `Electrostatics, Current Electricity and Ray Optics (NCERT Class XII Physics)

Coulomb's Law and Electric Field: Force between two point charges is F = k q1 q2 / r². Electric field lines radiate outward from positive charge and electric flux obeys Gauss's law Φ = q / ε0.

Drift Velocity and Kirchhoff's Circuit Laws: Electric current I = n e A vd relates microscopic electron drift to macroscopic Ohm's law, while Kirchhoff's junction and loop rules govern multi-branch networks.

Refraction at Spherical Surfaces and Lensmaker's Formula: Thin lenses obey 1/f = (n - 1)(1/R1 - 1/R2) and 1/v - 1/u = 1/f, enabling compound microscopes and astronomical telescopes.`
    }
  ];

  function openHigherStudio() {
    const drawer = $("libDrawer"), listEl = $("ldList");
    if (!drawer || !listEl) return;
    if (window.EVLIB) EVLIB.setLibrary(true);

    $("ldEyebrow").textContent = BI("ANVEXIA · CLASS XI & XII EXPANSION STUDIO", "अन्वेक्सिया · कक्षा XI व XII विस्तार स्टूडियो");
    $("ldTitle").textContent = BI("Higher Classes · Class XI & XII Science", "उच्च कक्षाएँ · कक्षा XI व XII विज्ञान");
    $("ldSub").textContent = BI(
      "4 instant Class XI–XII PCM/PCB blueprints + 7 bridge chapters + full custom NCERT XI–XII compiler",
      "4 त्वरित कक्षा XI–XII मॉड्यूल + 7 सेतु अध्याय + पूर्ण कस्टम NCERT XI–XII कंपाइलर"
    );
    $("ldFoot").textContent = BI(
      "Click any XI–XII blueprint to compile & open its 3D World + 2D Flipbook immediately",
      "किसी भी XI–XII मॉड्यूल पर क्लिक कर तुरंत 3D विश्व व 2D फ़्लिपबुक खोलें"
    );

    const bridgeRows = CATALOGUE_ALL.filter(c => STUDENT_CHAPTERS.indexOf(c.id) < 0);
    const bpHtml = HIGHER_BLUEPRINTS.map((bp, i) => {
      const sLabel = bp.subject === "phy" ? BI("Physics", "भौतिकी") : bp.subject === "chem" ? BI("Chemistry", "रसायन") : BI("Biology", "जीव विज्ञान");
      return `<button type="button" class="ld-row sv-bp-row" data-sv-bp="${esc(bp.id)}">
        <span class="ld-num">${esc(bp.cls)}</span>
        <span class="ld-body">
          <b>${EV.lang === "both" ? BX(bp.title, bp.hi) : esc(BI(bp.title, bp.hi))}</b>
          <small>${esc(sLabel)} · ${esc(BI("Instant 3D World + 2D Flipbook Blueprint", "त्वरित 3D विश्व + 2D फ़्लिपबुक मॉड्यूल"))}</small>
        </span>
        <span class="ld-tag ${esc(bp.subject)}">Class ${esc(bp.cls)}</span>
        <span class="ld-arrow" aria-hidden="true">✦</span>
      </button>`;
    }).join("");

    const bridgeHtml = bridgeRows.map((r, i) => {
      const nSp = (typeof WORLDS !== "undefined" && WORLDS[r.id]) ? WORLDS[r.id].length : 0;
      return `<button type="button" class="ld-row" data-sv-ch="${esc(r.id)}">
        <span class="ld-num">B${i + 1}</span>
        <span class="ld-body">
          <b>${EV.lang === "both" ? BX(r.title, r.hi) : esc(BI(r.title, r.hi))}</b>
          <small>${esc(BI("Foundation Bridge Chapter", "आधार सेतु अध्याय"))} · ${nSp} ${esc(BI("spreads + 2D plates", "स्प्रेड + 2D चित्र"))}</small>
        </span>
        <span class="ld-tag ${esc(r.subject)}">${esc(r.cls)}→XI</span>
        <span class="ld-arrow" aria-hidden="true">→</span>
      </button>`;
    }).join("");

    const customBtnHtml = `
      <div class="sv-higher-compiler-cta">
        <div>
          <strong>⚙ ${esc(BI("Paste Any Class XI or XII NCERT Chapter", "कोई भी कक्षा XI या XII का अध्याय पेस्ट करें"))}</strong>
          <small>${esc(BI("Deterministic offline compiler builds illustrated spreads, questions & quizzes.", "ऑफ़लाइन कंपाइलर तुरंत सचित्र स्प्रेड, प्रश्न और प्रश्नोत्तरी बनाता है।"))}</small>
        </div>
        <button type="button" class="btn primary small" id="svOpenCompilerXI">${esc(BI("Open XI–XII Compiler →", "XI–XII कंपाइलर खोलें →"))}</button>
      </div>`;

    listEl.innerHTML = customBtnHtml +
      `<div class="sv-drawer-sec">${esc(BI("CLASS XI & XII STARTER MODULES (PCM / PCB)", "कक्षा XI व XII प्रारंभिक मॉड्यूल (PCM / PCB)"))}</div>` +
      bpHtml +
      `<div class="sv-drawer-sec">${esc(BI("BRIDGE & FOUNDATION CHAPTERS (WITH FULL 2D PLATES)", "सेतु एवं आधार अध्याय (पूर्ण 2D चित्रों सहित)"))}</div>` +
      bridgeHtml;

    listEl.querySelectorAll("[data-sv-bp]").forEach(btn => {
      btn.onclick = () => {
        const bp = HIGHER_BLUEPRINTS.find(x => x.id === btn.dataset.svBp);
        if (!bp) return;
        drawer.hidden = true;
        const w = compileChapter(bp.text, {
          title: bp.title,
          cls: bp.cls,
          subject: bp.subject,
          source: `Anvexia · Class ${bp.cls} Blueprint`
        });
        w.id = bp.id;
        w.titleHi = bp.hi;
        EV.world = w;
        setView("book");
        toast(`✦ Class ${bp.cls}: ${BI(bp.title, bp.hi)}`, "ok");
      };
    });

    listEl.querySelectorAll("[data-sv-ch]").forEach(btn => {
      btn.onclick = () => {
        const chId = btn.dataset.svCh;
        drawer.hidden = true;
        openChapter(chId);
      };
    });

    const compBtn = $("svOpenCompilerXI");
    if (compBtn) {
      compBtn.onclick = () => {
        drawer.hidden = true;
        setView("compiler");
        setTimeout(() => {
          const clsSel = $("compileCls");
          if (clsSel) clsSel.value = "XI";
          const txt = $("compileText");
          if (txt && !txt.value.trim()) {
            txt.value = HIGHER_BLUEPRINTS[0].text;
            if ($("compileTitle")) $("compileTitle").value = HIGHER_BLUEPRINTS[0].title;
            if ($("compileSubject")) $("compileSubject").value = "phy";
          }
        }, 30);
      };
    }

    drawer.hidden = false;
  }

  /* -------------------------------------------- 6. Global Event Wiring */
  function cycleLanguage() {
    const order = ["both", "hi", "en"];
    const next = order[(order.indexOf(EV.lang) + 1) % order.length];
    const sel = $("langSelect");
    if (sel) {
      sel.value = next;
      sel.dispatchEvent(new Event("change"));
    }
    if (isFlipOpen() && flipWorld) {
      openFlipbook(flipWorld.id, currentFlipSpreadIndex(), flipWorld);
    }
  }

  function install() {
    // Topbar & Library triggers
    if ($("btnFlipbookTop")) $("btnFlipbookTop").onclick = () => openFlipbook();
    if ($("btnSearchTop")) $("btnSearchTop").onclick = () => openSearch();
    if ($("svLibSearchBtn")) $("svLibSearchBtn").onclick = () => openSearch();

    // 2D Flipbook modal controls
    if ($("svFlipClose")) $("svFlipClose").onclick = closeFlipbook;
    document.querySelectorAll("[data-sv-flip-close]").forEach(el => { el.onclick = closeFlipbook; });
    if ($("svFlipPrev")) $("svFlipPrev").onclick = () => { if (flipInst) flipInst.flipPrev(); };
    if ($("svFlipNext")) $("svFlipNext").onclick = () => { if (flipInst) flipInst.flipNext(); };
    if ($("svFlipLangBtn")) $("svFlipLangBtn").onclick = cycleLanguage;
    if ($("svFlipOpen3D")) $("svFlipOpen3D").onclick = () => {
      if (!flipWorld || window.EV_2D_ONLY) return;
      const sIdx = currentFlipSpreadIndex();
      const w = flipWorld;
      closeFlipbook();
      if (WORLDS[w.id] || CATALOGUE_ALL.some(c => c.id === w.id)) openChapter(w.id);
      else { EV.world = w; setView("book"); }
      WORLD.jumpTo(sIdx);
      renderLesson(); renderMeters(); renderPageBar();
    };
    if ($("svFlipChapter")) $("svFlipChapter").onchange = e => {
      openFlipbook(e.target.value, 0);
    };

    // Search modal controls
    if ($("svSearchClose")) $("svSearchClose").onclick = closeSearch;
    document.querySelectorAll("[data-sv-search-close]").forEach(el => { el.onclick = closeSearch; });
    if ($("svSearchInput")) {
      $("svSearchInput").oninput = () => { selectedHitIdx = 0; renderSearchResults(); };
      $("svSearchInput").onkeydown = e => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          selectedHitIdx = Math.min(currentHits.length - 1, selectedHitIdx + 1);
          renderSearchResults();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          selectedHitIdx = Math.max(0, selectedHitIdx - 1);
          renderSearchResults();
        } else if (e.key === "Enter") {
          e.preventDefault();
          activateSearchHit(selectedHitIdx, e.shiftKey);
        } else if (e.key === "Escape") {
          e.preventDefault();
          closeSearch();
        }
      };
    }
    document.querySelectorAll("[data-sv-filter]").forEach(chip => {
      chip.onclick = () => {
        activeFilter = chip.dataset.svFilter || "all";
        document.querySelectorAll("[data-sv-filter]").forEach(c => c.classList.toggle("on", c === chip));
        selectedHitIdx = 0;
        renderSearchResults();
      };
    });

    // Global keyboard shortcuts (Ctrl+K / Cmd+K for search, Escape & arrows for Flipbook)
    document.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const sm = $("svSearchModal");
        if (sm && !sm.hidden) closeSearch(); else openSearch();
        return;
      }
      const sm = $("svSearchModal");
      if (sm && !sm.hidden) {
        if (e.key === "Escape") { e.preventDefault(); closeSearch(); }
        return;
      }
      if (isFlipOpen()) {
        if (e.key === "Escape") { e.preventDefault(); closeFlipbook(); }
        else if (e.key === "ArrowRight" && flipInst) { e.preventDefault(); flipInst.flipNext(); }
        else if (e.key === "ArrowLeft" && flipInst) { e.preventDefault(); flipInst.flipPrev(); }
      }
    });

    let flipResizeTimer = null;
    window.addEventListener("resize", () => {
      if (!isFlipOpen() || !flipWorld) return;
      clearTimeout(flipResizeTimer);
      flipResizeTimer = setTimeout(() => {
        if (isFlipOpen() && flipWorld) openFlipbook(flipWorld.id, currentFlipSpreadIndex(), flipWorld);
      }, 160);
    });
  }

  return {
    install,
    formatFormulaHtml,
    celebrate,
    animateScalePulse,
    openFlipbook,
    closeFlipbook,
    isFlipOpen,
    refitPage: page => fitLive(page),
    flipState: () => flipInst && flipInst.getState ? flipInst.getState() : null,
    openSearch,
    closeSearch,
    openHigherStudio
  };
})();
window.SCIVERSE = SCIVERSE;
