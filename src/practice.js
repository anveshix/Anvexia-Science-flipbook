/* ==========================================================================
   Adaptive Practice Engine (P0) — diagnostic → mastery map → spaced review.
   Fully offline: the question bank is every spread's predict/predictHi that
   already ships in the payload; history lives in localStorage under
   eduverse-adaptive-v1 with an SM-2-lite scheduler — the interval doubles
   while answers stay correct (cap 60 days) and resets to today on a miss.
   No server, no network, no new payload data.
   ========================================================================== */
const EVADAPT = (function () {
  const KEY = "eduverse-adaptive-v1", DAY = 86400000, CAP = 60, DIAG_CAP = 20;
  let mem = null, bankCache = null;

  function load() {
    if (mem) return mem;
    try { mem = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { mem = null; }
    if (!mem || mem.v !== 1 || typeof mem.items !== "object" || !mem.items) mem = { v: 1, items: {}, taken: 0 };
    return mem;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }
  function forget() { try { localStorage.removeItem(KEY); } catch (e) {} mem = null; bankCache = null; }

  /* Chapter order = the syllabus order the reader already sees in the shelf. */
  function chapterIds() {
    const syl = (typeof window !== "undefined" && window.EV_SYLLABUS) || {};
    const ordered = (syl.assessed || []).concat(syl.reference || [])
      .filter(id => typeof WORLDS !== "undefined" && Array.isArray(WORLDS[id]) && WORLDS[id].length);
    if (ordered.length) return ordered;
    return Object.keys(typeof WORLDS !== "undefined" ? WORLDS : {});
  }
  function catEntry(ch) {
    return (typeof CATALOGUE_ALL !== "undefined" && CATALOGUE_ALL.find) ? CATALOGUE_ALL.find(c => c.id === ch) : null;
  }
  function chapterTitle(ch) {
    const c = catEntry(ch);
    if (c) return { en: c.title || ch, hi: c.hi || "" };
    const pack = (typeof CHAPTER_PACKS !== "undefined" && CHAPTER_PACKS[ch]) || null;
    return { en: (pack && pack.title) || ch, hi: (pack && pack.titleHi) || "" };
  }
  function chapterCls(ch) {
    const c = catEntry(ch);
    if (c && c.cls) return c.cls;
    return ch.indexOf("c9") === 0 ? "IX" : "X";
  }

  /* ------------------------------------------------------------ question bank */
  function bank() {
    if (bankCache) return bankCache;
    const items = [];
    chapterIds().forEach(ch => {
      (WORLDS[ch] || []).forEach((sp, idx) => {
        if (!sp || !sp.predict || !sp.predict.q) return;
        const hi = sp.predictHi;
        items.push({
          id: sp.id, ch, idx,
          q: sp.predict.q, opts: sp.predict.options || [], a: sp.predict.a | 0,
          why: sp.predict.why || sp.explain || "",
          qh: hi ? hi.q : "", optsh: hi && hi.options ? hi.options : null,
          whyh: hi ? (hi.why || sp.explainHi || "") : "",
          t: sp.title || sp.short || "", th: sp.titleHi || ""
        });
      });
    });
    bankCache = items;
    return items;
  }
  function itemsOf(ch) { return bank().filter(it => it.ch === ch); }

  /* ------------------------------------------------- history + SM-2-lite */
  function hist(id) { return load().items[id] || null; }
  function record(id, ok) {
    const m = load();
    let it = m.items[id];
    if (!it) it = m.items[id] = { n: 0, c: 0, iv: 0, e: 2.2, due: 0, last: 0 };
    it.n++; it.last = Date.now();
    if (ok) {
      it.c++;
      it.iv = it.iv <= 0 ? 1 : Math.min(Math.round(it.iv * Math.max(2, it.e)), CAP);
      it.due = it.last + it.iv * DAY;
      it.e = Math.min(it.e + 0.05, 3);
    } else {
      /* a miss puts the item back in today's queue */
      it.iv = 0; it.due = it.last; it.e = Math.max(it.e - 0.2, 1.3);
    }
    m.taken++; save();
    return it;
  }
  function level(id) {
    const h = hist(id);
    if (!h || !h.n) return "new";
    const s = h.c / h.n;
    if (s >= 0.85 && h.n >= 2) return "mastered";
    if (s >= 0.6) return "good";
    return "weak";
  }

  /* --------------------------------------------------------------- stats */
  function stats() {
    const b = bank(), now = Date.now();
    const out = { total: b.length, tested: 0, due: 0, weak: 0, mastered: 0, taken: load().taken };
    b.forEach(it => {
      const h = hist(it.id);
      if (!h || !h.n) return;
      out.tested++;
      if (h.due <= now) out.due++;
      const lv = level(it.id);
      if (lv === "weak") out.weak++;
      if (lv === "mastered") out.mastered++;
    });
    return out;
  }
  function mastery() {
    const now = Date.now();
    return chapterIds().map(ch => {
      const list = itemsOf(ch);
      let seen = 0, s = 0, due = 0;
      list.forEach(it => {
        const h = hist(it.id);
        if (h && h.n) { seen++; s += h.c / h.n; if (h.due <= now) due++; }
      });
      const score = seen ? s / seen : null;
      const t = chapterTitle(ch);
      let lv = "new";
      if (seen) {
        const frac = seen / list.length;
        lv = (score >= 0.85 && frac >= 0.6) ? "mastered" : (score >= 0.6 ? "good" : "weak");
      }
      return { ch, cls: chapterCls(ch), en: t.en, hi: t.hi, total: list.length, seen, due, score, level: lv };
    });
  }

  /* ------------------------------------------------------------ sessions */
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  /* mode: diagnostic | review | weak | chapter — returns [] when nothing applies */
  function buildSession(mode, ch) {
    const b = bank(), now = Date.now();
    if (mode === "chapter") return shuffle(ch ? itemsOf(ch) : b.slice());
    if (mode === "review") {
      return b.filter(it => { const h = hist(it.id); return h && h.n && h.due <= now; })
        .sort((x, y) => (hist(x.id).due - hist(y.id).due) || (hist(x.id).iv - hist(y.id).iv))
        .slice(0, 15);
    }
    if (mode === "weak") {
      const weak = b.filter(it => { const h = hist(it.id); return h && h.n && h.c / h.n < 0.6; })
        .sort((x, y) => (hist(x.id).c / hist(x.id).n) - (hist(y.id).c / hist(y.id).n))
        .slice(0, 12);
      if (weak.length) return weak;
      /* nothing weak yet → warm up with unseen questions */
      return shuffle(b.filter(it => { const h = hist(it.id); return !h || !h.n; })).slice(0, 12);
    }
    /* diagnostic: round-robin across chapters so every chapter speaks once */
    const pools = shuffle(chapterIds()).map(id => shuffle(itemsOf(id))).filter(p => p.length);
    const out = [];
    for (let round = 0; out.length < DIAG_CAP; round++) {
      let added = false;
      for (const p of pools) { if (p[round] && out.length < DIAG_CAP) { out.push(p[round]); added = true; } }
      if (!added) break;
    }
    return out;
  }

  return { bank, itemsOf, record, level, stats, mastery, buildSession, forget, chapterTitle, chapterCls };
})();
