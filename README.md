# Anvexia

**[▶ Open the live app (ऐप खोलें)](https://anveshix.github.io/Anvexia-Science-flipbook/)** · [All chapters (सभी अध्याय)](https://anveshix.github.io/Anvexia-Science-flipbook/learn/)

**Science, brought to life.**
*विज्ञान को जीवंत देखिए।*

`2D Flipbooks • 3D Models • Interactive Experiments • Hindi–English Learning`

---

**Anvexia** is an offline-first, self-contained bilingual (**English + हिंदी**) interactive science platform built for **CBSE / NCERT Class IX & X Science** (33 chapters · 375 searchable spreads · 455 active realistic plates stored once in native lossless WebP · 296 legacy image references retained as metadata only · 645 bilingual EVPACK MCQs) with clean architectural scalability to **Class XI & XII** Physics, Chemistry, and Biology.

## Core Pillars

1. **📖 2D Flipbooks (`StPageFlip`)**: Tactile hardcover two-page illustrated Science Flipbooks with corner-peel physics, dynamic spine shadows, clickable bilingual diagram hotspots (`EVLABEL`), and instant jump-to-3D synchronization.
2. **🧊 3D Models (`Three.js r187`)**: Interactive 3D apparatus, molecules, ray-optics benches, circuits, and procedural biological organs rising directly from the textbook page on a single shared WebGL renderer.
3. **⚗️ Interactive Experiments (`Temml` + `TWEEN` + `canvas-confetti`)**: Guided **Predict → Try → Observe → Explain → Stamp** discovery loop with native W3C MathML equation typesetting, live numerical readouts, invariant checks, and celebratory mastery feedback.
4. **अ/A Hindi–English Learning (`EVDICT` + `MiniSearch`)**: Side-by-side `EN + हिंदी`, pure `हिंदी` (embedded Noto Sans Devanagari), and `English` modes plus instant offline bilingual search (`Ctrl+K` / `⌘K`) across all 375 spreads, formulas, and key terms.
5. **✦ Higher Classes Studio (Class XI & XII Ready)**: Engine-level support for `Classes IX, X, XI, XII` (`EVENGINE` + deterministic offline Chapter Compiler) with instant PCM/PCB Class XI–XII starter blueprints.

## Open-Source Stack & Architecture

All runtime libraries are vendored and bundled offline into `index.html` (`< 7.9 MB` strict initial payload budget, **zero** external CDN/network requests, strict SHA-256 script CSP):

| Package | Version | License | Role in Anvexia |
| --- | --- | --- | --- |
| `three` (custom r187 IIFE) | `0.187.x` | MIT | Shared 3D WebGL textbook world, pop-up apparatus, ray optics & organs |
| `page-flip` (`StPageFlip`) | `2.0.7` | MIT | Tactile 2D hardcover & soft-page Science Flipbooks |
| `minisearch` | `7.2.0` | MIT | Instant offline English + Devanagari Hindi concept & formula search (`Ctrl+K`) |
| `temml` | `0.14.0` | MIT | LaTeX-to-native-MathML scientific & chemical equation typesetting (`~9 KB` font) |
| `@tweenjs/tween.js` | `25.0.0` | MIT | Smooth easing transitions for UI and interactive motion |
| `canvas-confetti` | `1.9.4` | ISC | Discovery Stamp & ≥80% quiz mastery celebration (`useWorker: false`) |
| `qrcode-generator` | `1.4.4` | MIT | Printable textbook-page QR markers on the Teacher Desk |
| `esbuild` + `@napi-rs/canvas` | `dev` | MIT | Deterministic offline bundling (`tools/vendor_libs.mjs`) & 2D plate generation (`tools/build_2d_plates.mjs`) |

## Repository Structure

| Path | Description |
| --- | --- |
| `index.html`, `.nojekyll` | Self-contained offline single-file runtime bundle (`~7.63 MB`, strict 63-hash script CSP, zero external URLs). |
| `src/` | Modular sources (`body.html`, `styles.css`, `spec.js`, `dictionary.js`, `app.js`, `sciverse.js`, `world.js`, `blocks.js`, `engines/*`, `chapters_generated.js`, `label_data.json`, etc.). |
| `vendor/` | Vendored offline bundles & fonts (`three.min.js`, `sciverse-libs.min.js`, `sciverse-libs.css`, `qrcode.js`, `unzlib.min.js`, `devanagari.woff2`, `temml.woff2`, `THIRD_PARTY_LICENSES.txt`). |
| `assets/2d/<33 chapters>/` | No composite fallback JPEGs are retained; `ROLLOUT_STATUS.csv` remains a metadata-only historical 288-row snapshot of **681** legacy bilingual hotspots. |
| `assets/2d/rx/` | **455** active native WebP plates across **375 plated sections**, each stored once. Retired/withheld media are removed from disk; their review and rights status remains in text-only authoring records. |
| `authoring/` | `syllabus_ix.txt`, `syllabus_x.txt`, `coverage.json`, and 29 EVPACK v2 bilingual chapter packs (`authoring/packs/*.json`). |
| `tools/` | `vendor_libs.mjs`, `build_2d_plates.mjs`, `build_chapters.py`, `build_clickable_labels.py`, `sync_2d_assets.py`, `csp.py`. |
| `qa/` | Automated verification suites: `syllabus_smoke.js`, `label_geometry.js`, `sciverse_smoke.js`, `audit_draft_integration.py`, `csp_hashes.json`. |

## Realistic 2D plates · 3D book · 2D flipbook (aligned pipeline)

| Concern | Source of truth | How it reaches the app |
| --- | --- | --- |
| Realistic plates, condition views, local drafts & curated Tissues/Exploration/Chapter 5 plates (455 active, each stored once) | `anveshix/ifinite-horizon` (main) → `public/2d/**/images`, `public/2d/conditions` + `assets/va-2d.js`, `conditions.js`; 73 in-repo plates → `tools/plates_73/`; local AI drafts → `src/local_illustrations.json` | `src/realistic_plates.json` → shared store `assets/2d/rx/` (native `rx/<id>.(webp|png|jpg)`; all 455 credits in `CREDITS.md`). Existing registers are authoritative: `python3 tools/import_realistic_plates.py <checkout> --check` verifies upstream parity and refuses unreviewed byte/label/placement drift without writing. `tools/migrate_tissues_plates.py` owns the 36-plate / 175-pin Tissues register. |
| Legacy composite references (296 historical paths) | `src/label_data.json` + `ROLLOUT_STATUS.csv` | metadata-only audit history; JPEG files were removed from disk and are not loaded or shipped |
| Bilingual hotspots | `src/label_data.json` + `realistic_plates.json` labels | merged and compressed by `build.py` |
| 3D book | `src/world.js` | the realistic plate is painted **into the page texture**, so it turns with the paper; the HTML overlay adds sharp pixels and clickable labels when the page is still |
| 2D flipbook | `src/sciverse.js` (StPageFlip) | concept (left) + plate (right) per section; images pre-decoded before page turns |

**Modes:** 2D flipbook by default · explicit `?mode=3d` enables the interactive 3D book (with 2D fallback if WebGL is unavailable) · `?mode=2d` forces 2D · `?far=1` opens Far-read.

**Review & rights:** all 455 active plates pass the configured technical QA and carry provenance. Owner approval is retained for 375 previously approved byte-identical plates and 10 original Chapter 5 plates mapped to sections 5.11–5.20 (385 approved total); the remaining 70 plates, including four new 5.21–5.24 teaching illustrations, remain **PENDING owner approval**. Teacher/subject approval remains **PENDING for all 455 plates**. The 36 native NCERT Tissues mirror files are deleted; their source/page history remains text-only, and **owner distribution clearance is REQUIRED** before any future re-extraction or reactivation. Upstream asset-specific rights notices remain explicit in `CREDITS.md`. See `docs/PLATE_APPROVAL.md`.

**QA:** `npm run qa` runs the syllabus, native-register, plate, coverage, importer, approval, geometry, flipbook, simulation and archive gates. Install Playwright/Chromium and set `QA_REQUIRE_BROWSER=1` to make browser checks mandatory rather than skipped.

## Quick Start & Commands

```bash
# Install build & authoring dependencies
npm install

# Bundle vendored libraries + rebuild index.html & CSP headers
npm run build
python3 make_publish.py --headers-only

# Run the full automated QA gate (browser checks require Playwright/Chromium)
npm run qa

# Start local preview server on http://0.0.0.0:8080
npm start          # same layout as the offline ZIP, but refuses .git/, node_modules/ and .venv/
```
