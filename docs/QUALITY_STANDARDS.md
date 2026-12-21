# Anvexia Quality Standards — Strict Consistency Rules

**Date:** 2026-12-03 · native-format/curated-register rules reconciled 2026-12-13
**Status:** Mandatory — applies to every image and every text string in the app, on every change, in every chapter.
**Objective:** Quality must never drift or vary between chapters, batches or contributors. The whole app has one bar. If a change cannot meet this bar, it does not get merged.

---

## 1. The one-bar rule

Every image and every piece of text shipped in the app must meet **exactly the same standard**, regardless of chapter, batch or how it was produced. There is no "good enough for a small chapter", no "temporary plate", no "we'll fix it later". The app ships at one quality level at all times.

- **No tier drift:** A chapter that already has ultra-realistic medical-grade plates does not get a line-art or low-detail plate next to them. A chapter that has clean diagrammatic plates does not get photorealistic ones unless the whole chapter is upgraded deliberately.
- **No batch drift:** The last batch of plates and the first batch must look like they belong to the same book.
- **No regression on approval:** Once a plate or text has passed verification, it is protected. A later change may improve it, but it may **never** lower its resolution, its realism level, its label accuracy or its content quality. Regeneration or replacement only happens on explicit owner decision, never as an accidental by-product of another edit.

### Tissues sections 3.3 and 3.10: consistency finding (2026-12-13)

The earlier mismatch was not a deliberate chapter-specific standard: section 3.3 was retained as a legacy match, while section 3.10 was deferred to preserve a diagrammatic style. Legacy status and illustration type were therefore being used as exceptions to the Cell chapter's image-quality bar. Both sections now use the same native-resolution detail and clarity gate. Only 3.3 and 3.10 were remapped for this upgrade; the former 3.3 image is no longer mapped there, and no retired/withheld copy is retained as an inactive hold, while the earlier 3.10 diagram remains mapped to its separate 3.55 placement. The new plates are technical candidates, not scientific/teacher, owner, or rights approval.

## 2. Image quality — mandatory rules

All 2D plates follow these rules without exception:

| # | Rule | Enforced by |
| --- | --- | --- |
| I-1 | Every active plate is stored once at its **verified native dimensions and format**. The 76 registered original candidates include 66 native **1376 × 768** plates and ten Chapter 5 photographic scenes at native **1672 × 941**, all lossless VP8L WebP; none is upscaled or marketed as 4K/8K; active legacy WebP/PNG/JPEG bytes are frozen unless deliberately replaced. Retired/withheld media are not retained in the runtime store; their provenance and rights history is text-only. | `qa/realistic_plates.py` — `webpHeaderAndDimensions`, `uniqueContent` |
| I-2 | Every stored file has **unique bytes/content** — duplicate copies under multiple filenames are forbidden. A single compatible plate may be mapped to multiple sections only with explicit subject pairing and a distinct bilingual section-scoped study for every placement. | `uniqueContent` (SHA-256), `ASSET_DEDUP_MANIFEST.json` |
| I-3 | Every plate belongs to the **registered style tier** of its chapter. The tier is fixed in `src/realistic_plates.json` and only the owner may change it. | `plate_approval`, register schema |
| I-4 | New plates must be generated at the chapter's **declared realism level** (ultra-realistic / medical-grade where the chapter declares it). No downgrading to "quick" generations to save time. | `generate_image` prompt spec, review step |
| I-5 | Duplicate files or misaligned plates must be **replaced with a reviewed unique plate** that matches the chapter's tier — never with a cropped, stretched or copied version. | PR review checklist |
| I-6 | Composite JPEG fallbacks are **never** offered to readers. Only verified active native `rx/*` plates appear in the app; inactive holds never render. | `noLineArtFallback` check |
| I-7 | An **active** plate may only be deleted or replaced through the **owner approval process** (PR + owner sign-off), never through a silent edit. Retired/withheld media are not retained as runtime holds, and their rights gate still applies before any re-import. | Git history review |

## 3. Text quality — mandatory rules

All bilingual (English + हिंदी) text — titles, descriptions, figure studies, label info, tooltips — follows these rules:

| # | Rule | Enforced by |
| --- | --- | --- |
| T-1 | **Every label has both languages.** English text and Devanagari Hindi text must be present and correct. Romanised Hindi (e.g. `chimta`) is a defect, not a style. | `bilingualLabels` — all 2075 active external-arrow labels |
| T-2 | Hindi is **pure Devanagari**. No transliteration, no Latin-script Hindi in user-visible text. | `bilingualLabels`, owner review |
| T-3 | Text must be **scientifically correct** for CBSE/NCERT Class IX–X. No invented facts, no contradictory statements between label and description. | Owner subject review |
| T-4 | **Length limits are fixed, not decided per change.** Label info: brief and to the point. Figure studies: enough to teach, never padded. When the payload budget is tight, the fix is trimming *redundant* wording — never dropping accuracy, never switching to a lower-quality image. | `build.py` payload budget; `qa/realistic_plates.py` length bounds |
| T-5 | The **wording style is consistent** across the book: same terminology for the same concept in every chapter (e.g. one term for a structure, used everywhere). A new chapter must reuse existing approved terminology rather than inventing synonyms. | Owner glossary, review step |
| T-6 | **Descriptions are written once and kept.** Once a figure study is approved, its meaning stays stable. Trimming for budget keeps the first, most important sentences and never removes the teaching content. | Commit review |

## 4. Class IX chapter building — mandatory mapping rule

Every Class IX chapter is built from the **actual NCERT *Science* (2026-27) Class IX textbook PDFs**, which are the single authoritative source. The full 13-chapter textbook is available in Google Drive (folder **`class ix`**, one PDF per chapter: `iesc101.pdf` = Chapter 1 … `iesc113.pdf` = Chapter 13). The textbook is read directly before every build or update — topics and subtopics are mapped **carefully and deliberately** from the PDF itself; nothing is invented, nothing is dropped, nothing is merged.

| # | Rule | Enforced by |
| --- | --- | --- |
| C-1 | **The textbook PDF is the source of truth.** Each chapter's topic list and subtopic list must match the actual chapter PDF in the Drive `class ix` folder — the same structure carried in `SYLLABUS_2026_27.md` and the `authoring/packs/*.json` section lists. Before building or updating a chapter, the corresponding PDF is read and its section headings are the mapping basis. A topic may only be renamed for bilingual clarity; its substance and order must stay aligned with the book. | `tools/review_chapter_coverage.py`; owner review |
| C-2 | **No invented topics, no dropped topics.** A topic exists in a chapter only if the textbook PDF lists it; every textbook topic must appear. A topic may be split into spreads, but the split must keep the textbook subtopics intact and traceable — never merge two distinct textbook subtopics into one, never split one subtopic into unrelated pieces. Completeness is checked against the PDF's own section headings, not from memory. | Coverage review; PR checklist |
| C-3 | **Extra knowledge goes only into its own "Extra Knowledge" section.** Anything beyond the textbook syllabus — deeper detail, applications, extensions, enrichment, real-life connections, Indian-contribution notes, competency extensions — must be placed in a clearly separated **Extra Knowledge** area, never mixed into the main topic text, concept notes, figure studies or labels. Main topic content teaches exactly the textbook point; extra knowledge sits clearly apart and clearly labelled as extra. | Owner review; PR checklist |
| C-4 | **Extra knowledge must not dilute or contradict the main content.** It may deepen, illustrate or extend the textbook point, but it must never redefine a topic, introduce a syllabus topic that the textbook does not list, or contradict the main explanation. If extra knowledge and the main text would overlap, the main text keeps the textbook wording and the extra goes to Extra Knowledge. | Owner subject review |
| C-5 | **Mapping changes are deliberate and recorded.** When a chapter's topics/subtopics are re-mapped (rename, split, reorder, new mapping), the PR must state the textbook PDF it follows and why the mapping changed. Mapping is never adjusted silently as a side effect of another edit. | PR checklist; git history review |
| C-6 | **Read the PDF before you build.** Any task that adds, edits or reviews Class IX chapter content must start from the actual chapter PDF (Drive `class ix` folder), not from assumptions or memory. If the PDF is not accessible for a chapter, the task stops and the gap is reported — it is never worked around by guessing topics. | Build/review workflow; PR checklist |

## 5. Consistency enforcement — hard gates

No change enters `main` without passing all of these gates, in this order:

1. **Build gate:** `python3 build.py` — must succeed with the initial payload within the currently measured **7,920,000-byte budget**. The previous 7,900,000-byte ceiling was just exceeded by the Chapter 7 additions. Chapter 7 source alignment, a correctly dimensioned interactive work/power lab, and four integrated visuals measure 7,900,924 B on 2026-12-20; the ceiling was raised by 20 KB to retain about 19 KB headroom. This budget adjustment is not permission to lower image quality, drop labels or remove approved content.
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

## 8. The self-improving next-step system

The app must improve on **every** next instruction — no prompt may leave the app worse, incomplete or drifting. This is the operating rule for all work on the app.

| # | Rule | Enforced by |
| --- | --- | --- |
| S-1 | **Every next prompt must improve or add, immediately.** When the next instruction arrives, it is applied directly to the app: it fixes, adds, or improves something concrete. A prompt is never answered with only talk — the change lands in the code/content in the same turn. | Every PR; turn review |
| S-2 | **The app only moves forward.** After any change, the app is **more complete and more consistent** than before — never less. No partial edits, no half-applied changes, no regressions left behind. If a change cannot be completed cleanly, it is not applied. | Build gate; QA gate; PR review |
| S-3 | **No re-explaining the same standard.** The Quality Standards document is the standing rulebook. Once a standard is written here, future work follows it automatically — it does not need to be re-explained or re-negotiated in each prompt. New instructions add to or refine the standards; they do not repeat them. | Owner review; docs kept current |
| S-4 | **Consistency is checked after every step.** Before a change is considered done, the build and QA gates run and confirm the whole app is still consistent and clear. A change that makes one part better but another part inconsistent is not accepted. | Build gate; QA gate |
| S-5 | **The goal is a finished, shining app.** Every step moves toward the finished product: complete chapters, correct textbook mapping, perfect images, clean bilingual text, consistent UI. The standard is not "good enough" — it is "students open it and say wow". | Owner review; final acceptance |

## 9. GitHub repositories & multi-agent alignment

The project may span several GitHub repositories and multiple agents working on different parts. All of it must stay **aligned** with this policy and with the single source of truth.

| # | Rule | Enforced by |
| --- | --- | --- |
| G-1 | **Every repository involved in the app is registered and active.** The main app repo (`anveshix/Anvexia-Science-flipbook`) is the central repository. Related repos that contribute to the app (e.g. `ifinite-horizon`, `EduVerse`, `virtual-physics-lab`) stay public, active and in sync with the app's standards. No orphaned or stale repo is left without a stated purpose. | Owner review; `gh repo list` |
| G-2 | **The main repo is the single source of truth.** Plate register, chapter mappings, syllabus and quality gates live in the main app repository. Other repos contribute assets or code, but the canonical content and standards live here — nothing important exists only in a side repo. | Owner review; PR checklist |
| G-3 | **Multi-agentic work is aligned, not parallel drift.** When multiple agents work on the app (text, images, chapters, UI), every agent follows the same Quality Standards and the same source of truth. An agent's work must not contradict another agent's work — the build and QA gates catch any drift before merge. | Build gate; QA gate; PR review |
| G-4 | **Cross-repo changes are recorded.** A change that affects another repository (shared assets, shared mappings, shared standards) must state that in the PR, so the other repo can be updated or kept in sync deliberately — never left to drift. | PR checklist |
| G-5 | **Repositories carry their purpose.** Each repo's description states what it is and how it relates to the app, so any agent or contributor can see the role at a glance. | Owner review; `gh repo list` |

## 10. Amendment

This policy can only be amended by the repository owner, in a dedicated PR, with the reason recorded. Version: **1.2 — 2026-12-03** (added §4 textbook source of truth + C-6, §8 self-improving next-step system, §9 GitHub repositories & multi-agent alignment).
