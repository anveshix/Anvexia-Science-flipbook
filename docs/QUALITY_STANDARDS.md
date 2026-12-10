# Anvexia Quality Standards — Strict Consistency Rules

**Date:** 2026-12-03
**Status:** Mandatory — applies to every image and every text string in the app, on every change, in every chapter.
**Objective:** Quality must never drift or vary between chapters, batches or contributors. The whole app has one bar. If a change cannot meet this bar, it does not get merged.

---

## 1. The one-bar rule

Every image and every piece of text shipped in the app must meet **exactly the same standard**, regardless of chapter, batch or how it was produced. There is no "good enough for a small chapter", no "temporary plate", no "we'll fix it later". The app ships at one quality level at all times.

- **No tier drift:** A chapter that already has ultra-realistic medical-grade plates does not get a line-art or low-detail plate next to them. A chapter that has clean diagrammatic plates does not get photorealistic ones unless the whole chapter is upgraded deliberately.
- **No batch drift:** The last batch of plates and the first batch must look like they belong to the same book.
- **No regression on approval:** Once a plate or text has passed verification, it is protected. A later change may improve it, but it may **never** lower its resolution, its realism level, its label accuracy or its content quality. Regeneration or replacement only happens on explicit owner decision, never as an accidental by-product of another edit.

## 2. Image quality — mandatory rules

All 2D plates follow these rules without exception:

| # | Rule | Enforced by |
| --- | --- | --- |
| I-1 | Every plate is **1408 × 768** WebP, quality ≥ 90, stored once (no duplicate files). | `qa/realistic_plates.py` — `webpHeaderAndDimensions`, `uniqueContent` |
| I-2 | Every plate is **unique content** — no two plates may reuse the same image, even across chapters. Duplicates must be replaced, never mapped twice. | `uniqueContent` (SHA-256), `ASSET_DEDUP_MANIFEST.json` |
| I-3 | Every plate belongs to the **registered style tier** of its chapter. The tier is fixed in `src/realistic_plates.json` and only the owner may change it. | `plate_approval`, register schema |
| I-4 | New plates must be generated at the chapter's **declared realism level** (ultra-realistic / medical-grade where the chapter declares it). No downgrading to "quick" generations to save time. | `generate_image` prompt spec, review step |
| I-5 | Plates that are duplicates or misaligned must be **replaced with a new unique generation** that matches the chapter's tier — never with a cropped, stretched or copied version. | PR review checklist |
| I-6 | Composite JPEG fallbacks are **never** offered to readers. Only `rx/*.webp` plates appear in the app. | `noLineArtFallback` check |
| I-7 | A plate may only be deleted or replaced through the **owner approval process** (PR + owner sign-off), never through a silent edit. | Git history review |

## 3. Text quality — mandatory rules

All bilingual (English + हिंदी) text — titles, descriptions, figure studies, label info, tooltips — follows these rules:

| # | Rule | Enforced by |
| --- | --- | --- |
| T-1 | **Every label has both languages.** English text and Devanagari Hindi text must be present and correct. Romanised Hindi (e.g. `chimta`) is a defect, not a style. | `bilingualLabels` — all 1841 labels |
| T-2 | Hindi is **pure Devanagari**. No transliteration, no Latin-script Hindi in user-visible text. | `bilingualLabels`, owner review |
| T-3 | Text must be **scientifically correct** for CBSE/NCERT Class IX–X. No invented facts, no contradictory statements between label and description. | Owner subject review |
| T-4 | **Length limits are fixed, not decided per change.** Label info: brief and to the point. Figure studies: enough to teach, never padded. When the payload budget is tight, the fix is trimming *redundant* wording — never dropping accuracy, never switching to a lower-quality image. | `build.py` payload budget; `qa/realistic_plates.py` length bounds |
| T-5 | The **wording style is consistent** across the book: same terminology for the same concept in every chapter (e.g. one term for a structure, used everywhere). A new chapter must reuse existing approved terminology rather than inventing synonyms. | Owner glossary, review step |
| T-6 | **Descriptions are written once and kept.** Once a figure study is approved, its meaning stays stable. Trimming for budget keeps the first, most important sentences and never removes the teaching content. | Commit review |

## 4. Class IX chapter building — mandatory mapping rule

Every Class IX chapter is built from the official NCERT *Science* (2026-27) textbook structure — the same document the syllabus and chapter packs are derived from. Topics and subtopics are mapped **carefully and deliberately**; nothing is invented, nothing is dropped, nothing is merged.

| # | Rule | Enforced by |
| --- | --- | --- |
| C-1 | **Map topics and subtopics one-to-one from the textbook.** Each chapter's topic list and subtopic list must match the chapter's *Key Concepts* from the NCERT 2026-27 Class IX book — the same structure carried in `SYLLABUS_2026_27.md` and the `authoring/packs/*.json` section lists. A topic may only be renamed for bilingual clarity; its substance and order must stay aligned with the book. | `tools/review_chapter_coverage.py`; owner review |
| C-2 | **No invented topics, no dropped topics.** A topic exists in a chapter only if the textbook lists it; every textbook topic must appear. A topic may be split into spreads, but the split must keep the textbook subtopics intact and traceable — never merge two distinct textbook subtopics into one, never split one subtopic into unrelated pieces. | Coverage review; PR checklist |
| C-3 | **Extra knowledge goes only into its own "Extra Knowledge" section.** Anything beyond the textbook syllabus — deeper detail, applications, extensions, enrichment, real-life connections, Indian-contribution notes, competency extensions — must be placed in a clearly separated **Extra Knowledge** area, never mixed into the main topic text, concept notes, figure studies or labels. Main topic content teaches exactly the textbook point; extra knowledge sits clearly apart and clearly labelled as extra. | Owner review; PR checklist |
| C-4 | **Extra knowledge must not dilute or contradict the main content.** It may deepen, illustrate or extend the textbook point, but it must never redefine a topic, introduce a syllabus topic that the textbook does not list, or contradict the main explanation. If extra knowledge and the main text would overlap, the main text keeps the textbook wording and the extra goes to Extra Knowledge. | Owner subject review |
| C-5 | **Mapping changes are deliberate and recorded.** When a chapter's topics/subtopics are re-mapped (rename, split, reorder, new mapping), the PR must state the textbook source it follows and why the mapping changed. Mapping is never adjusted silently as a side effect of another edit. | PR checklist; git history review |

## 5. Consistency enforcement — hard gates

No change enters `main` without passing all of these gates, in this order:

1. **Build gate:** `python3 build.py` — must succeed with the initial payload within the **6,260,000-byte budget**. Over-budget changes must fix the payload by trimming redundant text or code — **never** by lowering image quality, dropping labels or removing approved content.
2. **Coverage gate:** `tools/review_chapter_coverage.py` — every topic, subtopic, figure and activity must still be mapped. No silent removal.
3. **QA gate:** `npm run qa` must exit 0. Every check (syllabus smoke, plate register, bilingual labels, geometry, CSP, runtime registry) must PASS. A check that fails must be fixed, not bypassed.
4. **Owner review gate:** changes to the plate register (new, replaced, removed plates) and to any approved text are reviewed by the owner before merge. The PR must state which plates were touched and why.

**If a gate cannot be passed, the change stops there.** It does not get partially merged, and it does not get "fixed in the next PR".

## 6. The no-random-change rule

Quality must be **deliberate and verifiable**, not accidental:

- No edit may change the quality of content **as an incidental side effect** of another change (e.g. regenerating a plate while editing a label, trimming a description to fix a budget overage by cutting teaching content, swapping an approved image for a different one by copy-paste).
- Every PR that touches images or text must state its **quality intent**: what standard it maintains or improves, and what it does not touch.
- The plate register (`src/realistic_plates.json`) is the single source of truth. Mappings are edited deliberately — the register must never be regenerated or bulk-rewritten without owner review.

## 7. What "consistent quality" means in practice

- **A reader opening any chapter** sees the same clarity, the same bilingual completeness and the same visual style as any other chapter.
- **A teacher zooming into any plate** gets the same readability, the same label quality and the same description standard everywhere.
- **A future contributor** can add a chapter and know exactly what bar to meet, with no guesswork and no room to "improve" or "lower" the bar arbitrarily.

## 8. Amendment

This policy can only be amended by the repository owner, in a dedicated PR, with the reason recorded. Version: **1.1 — 2026-12-03** (added §4 Class IX chapter building mapping rule).
