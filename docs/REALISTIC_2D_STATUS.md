# Realistic 2D draft integration — main local app

## Current status — 2026-12-20, Chapters 7–8 source integration

Chapter 7 was cross-checked against the user-provided Google Drive source `iesc107.pdf` (NCERT *Exploration: Grade 9*, Chapter 7, printed pp. 116–139). The existing nine bilingual reader spreads were retained and source-checked; the simple-machines spread was expanded with the fixed-pulley, incline, ramp calculation (30/40/50 cm; MA ≈ 1.67), lever balance rule and three lever classes. The chapter lab was corrected to dimensionally valid controls/readouts: `W=Fs`, `P=W/t`, and energy transferred `ΔE=W` for the displayed parallel-force case.

Chapter 8, “Journey Inside the Atom,” was also cross-checked against Google Drive `iesc108.pdf` (printed pp. 140–161). Bilingual lesson text now includes additional worked checks for Rutherford-scattering evidence, chlorine-37 particle counts, argon shell filling, valency versus combining capacity, and isotope/isobar distinctions. Three original high-resolution (1672×941) images are integrated: an Indian school comparison of Thomson/Rutherford models, an annotated Rutherford gold-foil scattering infographic, and an exact-count hydrogen-isotope comparison. The classroom model’s visible plaques are registered as pre-labelled; the other two visuals use bilingual external callouts. All figures state their conceptual/non-scale limits where relevant. See `authoring/c9_atom_source_notes.md`.

Chapter 7’s four new plates remain in the reader: original Indian-context cart/spring-balance, goalkeeper-catching and cricket-ball/wickets scenes, plus the separately attributed NCERT Fig. 7.28 crop (printed p. 132). Those generated visuals are native 1376×768; the sourced figure crop is 1408×768. Its distribution rights remain **NOT CERTIFIED**. Scientific/teacher and owner approval for the generated visuals remains **PENDING**; technical image QA is not human approval.

Verified totals: **475 active plates / 629 placements / 389 plated sections / 2,141 bilingual labels**. Build and publish pass; HTML is **7,917,835 bytes / 7,920,000-byte current budget**, has 0 external references, and ZIP SHA-256 is `f5ca05f372208c2a97b93451b305674422ec3fd44166ac83281e73b4efb37606`. Full `PYTHONPATH=/tmp/anvexia-pdfimg npm run qa` passed; browser-only checks were skipped because Playwright is not installed. The default-environment `npm run qa` stopped when `qa/import_realistic_plates.py` could not import Pillow; installing Pillow under `/tmp` and setting `PYTHONPATH` enabled the complete pass.

Older entries below are historical unless explicitly marked as current.

## Current state (2026-11-24)

- **388/388 placed plates** have a bilingual reading; **288/288 sections** show one.
- **74 shared plate-groups, 168 section-slots, all differentiated** — no section reads a paragraph
  written for a neighbouring section, in either class.
- Build **5,340,476 / 5,400,000 B**, 0 external refs, esbuild; every gate passes
  (`realistic_plates`, `syllabus_smoke`, `sciverse_smoke`, `import_realistic_plates`,
  `reviewed_plate_metadata`, `plate_approval --check`, `audit_draft_integration`, `label_geometry`,
  `publish_archive_regression`).
- **Signed off: nothing.** Every row is `DRAFT_ONLY` / `PENDING`; no Hindi reading has been
  human-reviewed. Coverage and differentiation are authoring facts, not approvals.

## The last placeholder class: pin descriptions (1210 of 1727)

Every plate has a reading and every section has its own, but the *pin* text under
a label is still generic on most plates: `Nucleus: labelled part of the
illustration "Cell". Illustrative, not to scale.` — correct, honest about the
illustration being illustrative, and saying nothing a student could not get from
the pin name. 517 pins have a real sentence; 1210 do not. Five Class X chapters are
already complete (`c10_periodic`, `c10_sources`, `c10_repro`* , `c10_carbon`
mostly, and the reference plates), because earlier passes authored those.

| chapter | generic pin texts |
|---|---|
| `c10_acids` | 62 / 62 |
| `c10_carbon` | 23 / 55 |
| `c10_control` | 35 / 43 |
| `c10_electricity` | 36 / 39 |
| `c10_env` | 19 / 26 |
| `c10_eye` | 61 / 65 |
| `c10_heredity` | 24 / 28 |
| `c10_life` | 108 / 112 |
| `c10_light` | 34 / 38 |
| `c10_magnetism` | 41 / 53 |
| `c10_metals` | 36 / 43 |
| `c10_reactions` | 39 / 47 |
| `c10_repro` | 33 / 49 |
| `c9_atom` | 25 / 85 |
| `c9_atomic_foundations` | 55 / 71 |
| `c9_cell` | 139 / 143 |
| `c9_diversity` | 10 / 30 |
| `c9_earth` | 45 / 45 |
| `c9_exploration` | 5 / 37 |
| `c9_forces` | 68 / 75 |
| `c9_matter` | 16 / 16 |
| `c9_mixtures` | 70 / 89 |
| `c9_motion` | 64 / 64 |
| `c9_sound` | 68 / 73 |
| `c9_tissues` | 83 / 95 |
| `c9_work_energy` | 11 / 66 |

**Why this is not done yet, and what it would cost.** The labels ship inside
`index.html`, which has a hard ceiling. Measured, not estimated: the authored
pins average 104 bytes of compressed payload each (register labels are 109,338 B
with 517 authored pins, 55,391 B with all of them short). The 1210 remaining pins
carry **988 distinct label names**, so the full fix is roughly **100 KB**, and
only **59 KB** of the 5,400,000 B budget is free.

The options, in the order they preserve quality:

1. **Raise the ceiling** by ~100 KB, the way Chapter 11's twelve extra spreads
   already raised it to 5.4 MB. One line in `build.py`, paid on every first load.
2. **Author the pins chapter by chapter and stop when the budget stops**, which
   fixes roughly three of the five remaining Class X chapters and none of Class IX.
3. **Author the ~90 highest-value pins** — those whose label is jargon a student
   actually has to look up (`Histone Nucleosomes`, `Centriole`, `Liebig Water
   Condenser`) — which fits inside the free 59 KB at about 650 pins worth of
   budget and leaves proper nouns that explain themselves ("Test Tube") generic.

The third is what fits today. The first is what finishes it.

\* `c10_repro` shows 0 generic in the census only because those plates' labels
came through the reproduction authoring pack; they were written in the same
passes as the readings they sit under.

## Every plate in the book has a reading (2026-11-24, second pass)

Class X is finished: **388 of 388 placed plates carry a bilingual reading**, and
all 288 sections of all 33 chapters show one. The Class X work was 120 sections
with nothing under the figure key; it is now zero, including the three reference
packs that sit outside the assessed 13 chapters (Periodic Classification,
Sources of Energy, Sustainable Management), because a reference plate that
misleads is worse than no reference.

While checking that the count reached zero, the earlier Class IX audit turned out
to have been measured the wrong way. It counted *sections*, and a section counts
as covered if any one of its plates has a study, so `11.5.4` and `11.5.10` were
sitting with no reading behind a sibling plate. Measured by plate, the book had
three gaps, not one. All three are closed.

Payload **5,340,476 / 5,400,000 B** with esbuild (it was 5,258,456 B before the
section readings below were added).

### Readings are per plate, so a shared plate had to repeat itself — now it does not

The register keys a study by plate, and **74 plate-groups are placed on more than one section**,
covering **168 section-slots** — `rx/important_salts.webp` on three sections of Chapter 2,
`rx/biogeochemical_cycles.webp` on four of Chapter 13, `rx/lens--1.webp` on three of Chapter 9.
Each of those sections used to show one reading written for one of them, so a section whose
heading asked for something slightly different was reading its neighbour's paragraph.

A study may now be keyed `rx/plate.webp|chapter/section`, which wins for that section only; the
plate reading stays as the fallback, so no section can lose its reading when an override is added
or removed. The scope is validated twice — `tools/apply_figure_studies.py` refuses an override for
a section that does not place the plate, and `qa/realistic_plates.py` checks the same invariant
along with the length and language rules. The gate was confirmed to fail on a deliberately wrong
scope before it was trusted.

**All 168 slots now have a reading written for their own section**: 76 in Class X (44 of the
groups), the rest in Class IX. The audit that proves it is a set difference, run whenever the
register changes:

```python
place = {p: [(ch, s) for ch, sv in assets.items() for s, ps in sv.items() if p in ps] ...}
uncovered = [(p, s) for p, secs in place.items() if len(secs) > 1
             for s in secs if f"{p}|{s}" not in figureStudyBySection]
# -> []
```

The queue below is kept as the record of what was done, one row per shared plate, so the work is
visible rather than claimed.

| chapter | plate | sections | differentiated |
|---|---|---|---|
| `c10_life` | `rx/absorption_roots.webp` | 5.7, 3.5 | 2/2 |
| `c9_cell` | `rx/bacteriophage_virus.webp` | 2.3, 1, 12.3, 12.8 | 4/4 |
| `c10_repro` | `rx/binary_fission.webp` | 7.2, 11.1 | 2/2 |
| `c9_earth` | `rx/biogeochemical_cycles.webp` | 13.5, 13.6, 13.7, 13.8 | 4/4 |
| `c10_repro` | `rx/budding_hydra.webp` | 7.2, 11.1 | 2/2 |
| `c9_sound` | `rx/c10_sound_10_1.webp` | 10.1, 10.1.1 | 2/2 |
| `c9_sound` | `rx/c10_sound_10_10.webp` | 10.8, 10.8.1 | 2/2 |
| `c9_sound` | `rx/c10_sound_10_2.webp` | 10.2, 10.2.1 | 2/2 |
| `c9_sound` | `rx/c10_sound_10_5.webp` | 10.6, 10.6.1 | 2/2 |
| `c9_sound` | `rx/c10_sound_10_6.webp` | 10.4, 10.6.2 | 2/2 |
| `c9_sound` | `rx/c10_sound_10_8.webp` | 10.7, 10.7.1 | 2/2 |
| `c10_carbon` | `rx/carbon_homologous.webp` | 4.2, 4.2.4 | 2/2 |
| `c9_cell` | `rx/cell_plant.webp` | 2.2, 2.5 | 2/2 |
| `c10_control` | `rx/chemical_coordination_plants.webp` | 6.1, 6.2 | 2/2 |
| `c10_heredity` | `rx/chromosome_structure.webp` | 8.6, 2.6 | 2/2 |
| `c10_electricity` | `rx/circuit.webp` | 11.1, 11.2 | 2/2 |
| `c9_atomic_foundations` | `rx/conservation_of_mass.webp` | 9.1, 3 | 2/2 |
| `c10_repro` | `rx/contraceptive_methods_overview.webp` | 7.8, 11.5.10 | 2/2 |
| `c10_metals` | `rx/corrosion_rancidity.webp` | 3.7, 1.9 | 2/2 |
| `c10_carbon` | `rx/covalent.webp` | 4.1, 4.2.1, 9.4.1 | 3/3 |
| `c9_earth` | `rx/differential_heating--1.webp` | 13.2, 13.3 | 2/2 |
| `c10_eye` | `rx/dispersion.webp` | 10.5, 10.6 | 2/2 |
| `c10_electricity` | `rx/domestic_circuit.webp` | 11.9, 12.8 | 2/2 |
| `c10_reactions` | `rx/double_displacement.webp` | 1.5, 1.6 | 2/2 |
| `c10_carbon` | `rx/ethanol_esterification.webp` | 4.4.1, 4.4.2b | 2/2 |
| `c9_matter` | `rx/evaporation.webp` | 1.4, 5.7 | 2/2 |
| `c10_metals` | `rx/extraction_metals.webp` | 3.5, 3.6 | 2/2 |
| `c10_repro` | `rx/fertilisation_implantation_cycle.webp` | 7.7, 11.5.5 | 2/2 |
| `c10_repro` | `rx/flower.webp` | 7.4, 11.2.2, 11.2.3 | 3/3 |
| `c10_env` | `rx/food_pyramid.webp` | 13.3, 13.4 | 2/2 |
| `c9_mixtures` | `rx/fractional_distillation.webp` | 5.8, 3 | 2/2 |
| `c9_motion` | `rx/frames_vectors_motion.webp` | 4.1, 4.2 | 2/2 |
| `c9_diversity` | `rx/fungi_structure.webp` | 12.3, 11.2 | 2/2 |
| `c10_heredity` | `rx/genetics_dna.webp` | 8.1, 8.3 | 2/2 |
| `c9_forces` | `rx/hookes_law_spring.webp` | 6.2, 7.6 | 2/2 |
| `c10_control` | `rx/hormonal_feedback_loop.webp` | 6.8, 11.5.6 | 2/2 |
| `c10_eye` | `rx/human_eye_anatomy.webp` | 10.1, 10.2 | 2/2 |
| `c10_acids` | `rx/important_salts.webp` | 2.7, 2.8, 2.9 | 3/3 |
| `c10_metals` | `rx/ionic_bond_nacl.webp` | 3.4, 9.4.2, 2 | 3/3 |
| `c10_light` | `rx/lens--1.webp` | 9.3.3, 9.3.7, 9.3.8 | 3/3 |
| `c10_light` | `rx/lens--2.webp` | 9.3.3, 9.3.8 | 2/2 |
| `c10_light` | `rx/lens.webp` | 9.3.3, 9.3.7 | 2/2 |
| `c10_acids` | `rx/metal_acid.webp` | 2.1, 3.2 | 2/2 |
| `c9_atomic_foundations` | `rx/molecule.webp` | 9.4, 1 | 2/2 |
| `c9_motion` | `rx/motion--1.webp` | 4.4, 4.6 | 2/2 |
| `c9_motion` | `rx/motion--2.webp` | 4.5, 4.7, 4.8 | 3/3 |
| `c9_motion` | `rx/motion.webp` | 4.1, 4.3 | 2/2 |
| `c10_magnetism` | `rx/motor--1.webp` | 12.5, 12.6 | 2/2 |
| `c10_magnetism` | `rx/motor.webp` | 12.5, 12.9 | 2/2 |
| `c10_control` | `rx/nervous_system--1.webp` | 6.3, 3.9 | 2/2 |
| `c10_control` | `rx/nervous_system.webp` | 6.3, 6.4, 6.5 | 3/3 |
| `c9_forces` | `rx/newton_laws--2.webp` | 6.4, 6.7 | 2/2 |
| `c9_forces` | `rx/newton_laws--3.webp` | 6.8, 6.9 | 2/2 |
| `c9_forces` | `rx/newton_laws.webp` | 6.1, 6.6, 6.7, 6.8 | 4/4 |
| `c10_electricity` | `rx/ohm.webp` | 11.3, 11.4 | 2/2 |
| `c10_acids` | `rx/ph.webp` | 2.5, 2.6 | 2/2 |
| `c10_life` | `rx/photosynthesis.webp` | 5.1, 5.2, 2.7 | 3/3 |
| `c10_env` | `rx/pollution.webp` | 13.5, 13.6, 13.9 | 3/3 |
| `c10_env` | `rx/population.webp` | 13.7, M.1 | 2/2 |
| `c10_light` | `rx/reflection.webp` | 9.1, 9.2 | 2/2 |
| `c10_light` | `rx/refraction.webp` | 9.3, 9.3.1 | 2/2 |
| `c10_repro` | `rx/reproductive_system.webp` | 7.5, 7.6, 11.5.2, 11.5.3 | 4/4 |
| `c10_repro` | `rx/seeds_germination.webp` | 7.4, 11.2.5 | 2/2 |
| `c9_mixtures` | `rx/separation.webp` | 5.1, 5.7, 1 | 3/3 |
| `c9_sound` | `rx/sound--1.webp` | 10.5, 10.6 | 2/2 |
| `c9_sound` | `rx/sound--2.webp` | 10.6.2, 10.6.3 | 2/2 |
| `c9_matter` | `rx/states.webp` | 1.1, 1.3 | 2/2 |
| `c9_tissues` | `rx/tissue_epithelial.webp` | 3.1, 3.7 | 2/2 |
| `c10_control` | `rx/tissue_nervous.webp` | 6.3, 3.9 | 2/2 |
| `c10_life` | `rx/transpiration.webp` | 5.7, 3.5 | 2/2 |
| `c10_eye` | `rx/tyndall.webp` | 10.7, 5.4, 2 | 3/3 |
| `c10_repro` | `rx/vegetative_propagation.webp` | 7.3, 11.1.1 | 2/2 |
| `c9_work_energy` | `rx/work_energy.webp` | 7.4, 7.7 | 2/2 |
| `c9_work_energy` | `rx/work_energy_theorem_cart.webp` | 7.1, 7.3, 7.5 | 3/3 |

Two things this does **not** do. It does not change coverage — the register still holds 388 plate
readings for 388 placed plates, and 288 of 288 sections had one before this pass began. And it does
not review anything: every new reading is authored-unreviewed like the ones before it, the Hindi
included, and `ROLLOUT_STATUS.csv` still reads `PENDING` on every sign-off column.

Payload **5,340,476 / 5,400,000 B** with esbuild; the 168 overrides cost about 79 KB, which is
why the budget headroom is now 59 KB rather than 138 KB.

## Class IX finished, and the ledger made honest (2026-11-24)

Class IX is now **complete**: every one of its 157 sections shows a reading under the figure key.
Four plates closed the last gaps (`rx/states.webp` for 1.1 and 1.3, `rx/diffusion.webp` for 1.2,
`rx/tyndall--2.webp` for 5.3, `rx/newton_laws--1.webp` for 6.5, and `rx/disease_transmission_modes`
/ `rx/disease_prevention_immunity` for the two `c9_disease` spreads), taking the register from
229 to **235 figure studies**. Class X remains at 120 sections without a reading — that is the
remaining work in the book, and it is not hidden: 163 of 288 sections carry a reading, 125 do not.

### The placeholder titles are gone

Four chapters (`c9_matter`, `c9_pure`, `c9_atoms`, `c9_disease`) are permanently out of syllabus, but
they still resolve for saved shelves and service workers, and their spreads were titled by a
fallback that produced `"Concept 2"` and `"Concept 3"`. `src/spec.js` now carries a `RETIRED` map
naming each chapter's reason and giving every spread the heading it was actually authored under
("Colloids and the Tyndall effect", "The law of conservation of mass", "Means of spread of
infectious diseases"). The fallback itself was changed too: it can no longer emit a bare
`"Concept N"` — if a sentence yields no usable title it names the chapter and the spread
(`c10_light · spread 7`), so a placeholder can never again pass for a title.

### The rollout ledger said PENDING about 288 labelled sections

`ROLLOUT_STATUS.csv` is a review ledger, and the shape of the problem was that 276 of 288 rows
disagreed with the label register: 59 said `PENDING` about sections whose plates carried as many as
27 pins, and the rest said `PARTIAL_UNVERIFIED`. A ledger that is wrong about the facts makes
reviewers distrust it about the judgements, which defeats its purpose.

`tools/sync_rollout_labels.py` derives **one column only** — `anchored_bilingual_labels` — from
`src/realistic_plates.json`, prints every change it makes, and preserves BOM and CRLF. It touches
nothing that expresses a human decision: `teacher_signoff`, `realistic_image_review`,
`asset_generation_status` and `integrated_in_main_app` stay exactly as written. After the sync all
288 rows read `PASS` for labels and still read `PENDING` / `pending` / `AI_DRAFT_REVIEW_PENDING` /
`DRAFT_ONLY` for every judgement. Nothing in this batch approves a plate.

### A number worth correcting

An earlier build of this batch printed `5,394,259 / 5,400,000`, which would have left 5.7 kB of
headroom and looked like the ceiling was about to break. It was a measurement artefact: the size is
read from `index.html` while that file is still being rewritten. Measured on the settled file,
twice and deterministically, the bundle is **5,149,686 / 5,400,000 B** — 250,314 B of headroom.
`build.py` now prints `built … (N bytes)` from the same settled handle it prints the budget line
from, so the two can no longer disagree.

## Class IX — every declared chapter now carries a reading (2026-11-24)

Nine of the thirteen declared Class IX chapters had **no figure studies at all**: the band under the
figure key stayed blank on 242 spreads' worth of plates, which was the largest remaining gap in the
book after Chapter 11. This batch closes it.

`tools/apply_figure_studies.py` now owns the authoring path. The prose lives in
`tools/figure_studies/<chapter>.json` — one file per chapter, readable diffs — and the tool validates
every entry before it touches `src/realistic_plates.json`, against the same rules
`qa/realistic_plates.py` enforces: the plate must actually be placed, both languages must be present,
each language must be 260–900 characters, and no sentence may be reused anywhere in the book. A
failing entry is reported with the file, the plate and the reason, and nothing is written.

**161 new studies**, every one written against the pins of its own picture rather than against the
section title:

| Chapter | Studies added | Now |
| --- | ---: | --- |
| `c9_cell` — Cell: The Building Block of Life | 32 | 32 / 32 |
| `c9_tissues` — Tissues in Action | 26 | 26 / 26 |
| `c9_mixtures` — Exploring Mixtures and their Separation | 22 | 22 / 22 |
| `c9_forces` — How Forces Affect Motion | 19 | 19 / 19 |
| `c9_motion` — Describing Motion Around Us | 15 | 15 / 15 |
| `c9_work_energy` — Work, Energy and Simple Machines | 6 | 15 / 16 |
| `c9_exploration` — Entering the World of Secondary Science | 10 | 10 / 10 |
| `c9_earth` — Earth as a System | 11 | 11 / 11 |
| `c9_diversity` — Patterns in Life | 7 | 8 / 8 |

Each reading explains how the numbered parts of *that* picture work together, and several correct a
misreading the picture exists to prevent: the osmosis plate's nine pins are read as three columns in
one story (hypotonic, isotonic, hypertonic), the mitosis frames are read as a sequence in time, the
class-one/two/three levers are separated by where the fulcrum sits, and the pseudoforce plate names
the apparent force as something you invent only if you insist on using Newton's laws inside an
accelerating frame. No study repeats a sentence from another, and none is a paraphrase of its figure
note: a page that prints a study hides the note (`svf-has-study`).

**Byte cost:** 5,034,770 → **5,144,226 / 5,400,000 B**, leaving 255,774 B. The studies are the largest
single addition to the bundle since Chapter 11, which is what the 5.4 MB ceiling was raised for.

**Counts that moved:** 81 → 229 figure studies book-wide. Nothing else moved: still 288 spreads, 388
plates, 1,727 labels, 422 placements. `qa/realistic_plates.py` reports the new count.

**Still without a reading (159 plates):** the 13 spreads of the four retired placeholder chapters
(`c9_matter`, `c9_pure`, `c9_atoms`, `c9_disease` — see below), the seven `c9_work_energy` plates whose
sections already carry a study on their primary plate, and 126 Class X plates. A plate that shares a
section with another plate keeps one reading rather than two, because two readings on one spread
would say the same thing twice.

**The placeholder chapters.** `c9_matter` (4 spreads), `c9_pure` (3), `c9_atoms` (3) and `c9_disease`
(3) are not chapters of the 2026-27 NCERT book — the declared syllabus has 13 chapters and none of
these four is among them. They remain reachable in the reader with placeholder titles (`"Concept 2"`,
`"Concept 3"`), which is a content decision rather than a bug: they need either retirement or real
titles, and that is not something to settle by quietly rewriting text.

## Class IX Ch 11 — Reproduction: How Life Continues (2026-11-24)

Twenty-one spreads under the NCERT headings this time, not a flat list of nine topics: 11.1 asexual
reproduction, 11.1.1 vegetative propagation in agriculture, 11.2 sexual reproduction, and then
11.2.1 meiosis and variation, 11.2.2 sexual reproduction in flowering plants, 11.2.3
self-pollination and cross-pollination, 11.2.4 pollination strategies and success, 11.2.5
fertilisation and seed formation, 11.3 sexual reproduction in animals, 11.4 variation in animal
strategies, 11.5 reproduction in human beings and its subsections 11.5.1–11.5.10. The chapter had
been carrying nine flat spreads (`11.1` … `11.9`) with one plate each; the nine plates were drawn
for headings that no longer exist (`11-01-asexual-budding-yeast.jpg` and its eight siblings), so
they were replaced rather than renumbered.

Twenty-one plates were drawn for the twenty-one headings by `tools/build_repro_plates.mjs`
(deterministic `@napi-rs/canvas`, 1408×768, the same generator the rest of the shelf uses), and
every one is placed: 11.1 budding and fragmentation, 11.1.1 the potato/onion/rose/grafting bench,
11.2 the bead sequence that makes gametes, 11.2.1 meiosis with crossing over, 11.2.2 the four
whorls of a flower, 11.2.3 self- against cross-pollination, 11.2.4 wind, water and animal
pollination, 11.2.5 pollen tube to fruit, 11.3 external and internal fertilisation, 11.4 the egg
counts of a frog, a fish and a human, 11.5 the female and male systems side by side, 11.5.1 the
secondary sexual characters, 11.5.2 the male system, 11.5.3 the female system, 11.5.4 sperm and
egg at the same scale, 11.5.5 fertilisation and the zygote, 11.5.6 the menstrual cycle, 11.5.7
pregnancy and childbirth, 11.5.8 antenatal care, 11.5.9 two thirteen-year timetables, 11.5.10
contraception and STI prevention. Each plate carries five pinned bilingual labels plus a figure
study of 570–860 characters per language (21 studies, 29,504 characters of Hindi and English
together); no study sentence repeats another, and no label field is blank.

The labels were written against the artwork, not against the filename. Plate 11-04 pin 3 reads
`2^23 combinations` in Hindi as `2^23 संयोजन`, the chromosome count the meiosis plate actually
shows; the near-duplicate pins that had been copied between the budding and fragmentation panels
were merged, so the two panels now name different things.

**Budget, and the one decision it forced.** Ch 10 closed at 4,963,789 B against a 5,000,000-byte
gate. Twelve new spreads and a reading for each plate is ~311 kB of authored bilingual text, and
no amount of packing makes that free: the label table at 388 keys / 1,727 pins compresses to
164,476 B, the 81 studies to 72,988 B. Shrinking the ceiling by trimming the prose was rejected —
the text is the product — as was dropping inherited stock plates. Compression was measured instead:
brotli level 11 gives 126,208 B and 58,348 B, a 51 kB saving. It is **not shipped**: the
`DecompressionStream` API accepts only `gzip`, `deflate` and `deflate-raw`, and Chromium throws
`Unsupported compression format: 'brotli'` (Node accepts it, which is why a Node-only check passed
and a real browser check is what caught it). A shipped table that only decodes in Firefox 147+ and
Safari 18.4+ would have cost Chrome every pin and every reading in the book to save 25 kB net, so
the tables stay synchronous zlib decoded by the bundled `vendor/unzlib.min.js`.

The ceiling therefore moved once, by the measured cost of the chapter: `INITIAL_PAYLOAD_BUDGET` is
now 5,400,000 and the build lands at **5,034,770 / 5,400,000 B**, with 365,230 B left. Two payload
corrections ride with it and are worth naming, because both were waste rather than content:

- `label_data.json` holds 296 label sets keyed by generated JPEG (`c9_atom_8_1.jpg` …), but
  `plateFiles()` in `src/sciverse.js` filters every candidate to `rx/` before it is offered as a
  page image, so those 296 sets could never be reached. `build.py` now ships only the `rx/` keys
  and leaves the JPEG register in `src/label_data.json` untouched for the QA gates that check it.
- The figure-study table is emitted with `sort_keys=True`, so it compresses as a sorted block.

**Tracking moved with the curriculum.** `EVRASTER` (`src/app.js`) and `ROLLOUT_STATUS.csv` carry
twenty-one rows for the twenty-one sections instead of nine (`tools/regenerate_rollout_rows.py`
rewrites the CSV rows in place, BOM and CRLF preserved), and the audit's one-JPEG-per-section rule
is satisfied by the twenty-one new plates. All twenty-one rows stay `DRAFT_ONLY` /
`AI_DRAFT_REVIEW_PENDING` / `teacher_signoff=PENDING`: nothing here approves a plate.

**Counts that moved:** 276→288 spreads and sections, 284→296 draft JPEGs, 367→388 unique WebPs,
398→422 placements, 1,622→1,727 anchored bilingual labels, 60→81 figure studies,
4,963,789→5,034,770 bytes. Four QA sources carried the old numbers and were updated with the data:
`qa/plate_approval.py` (276→288 sections), `qa/audit_draft_integration.py`,
`qa/syllabus_smoke.js` and `qa/sciverse_smoke.js`.

**What is still pending:** scientific review, teacher sign-off, real-device/GPU and cross-browser
review of the twenty-one plates, and the human review of every Hindi reading. The browser halves of
`qa/label_geometry.js`, `qa/flipbook_layout.js` and `qa/flipbook_corner.js` could not run in this
environment (no downloadable Chromium); their static checks pass and the rest of the chain is green.

## Class IX Ch 8 — Journey Inside the Atom (2026-11-24)

Twelve spreads, one per NCERT heading (8.1, 8.2, 8.2.1 Thomson, 8.2.2 gold foil, 8.2.3 Bohr,
8.3 components of mass, 8.4 symbols, 8.5 atomic number, 8.6 mass number, 8.7 electron
distribution, 8.8 valency, 8.9 isotopes and isobars), authored in `authoring/syllabus_ix.txt`
with three NCERT bullets per section in both languages. Ten new plates
(`rx/c9_atom_8_1 … 8_10`, 1376×768) carry the chapter, and every one of them is placed:
8.1 potter, 8.2 discharge tube, 8.2.1 watermelon and amber, 8.2.2 lead block and gold foil,
8.2.3 nucleus with K/L rings, 8.3 packed nucleus, 8.4 the tag/symbol still, 8.5 shells in glass,
8.6 mass number, 8.7 one/two/eight electrons, 8.8 crossing valencies, 8.9 three hydrogen
isotopes. Six stock plates carry the sections a photograph cannot teach — `atom.webp`,
`atomic_and_mass_number.webp`, `symbols_valency_formulae.webp`, `isotopes_and_isobars.webp`,
`element_symbols_iupac.webp` and `chemical_bonding_lewis.webp`.

Every placed plate carries a figure study (29 in the book now, 20 of them in this chapter), and
the labels were rewritten against the artwork rather than against filenames: `8_6`, `8_7` and
`8_8` had been carrying chips that described a different picture (iron nails and gold granules
on an electron-shell plate), and their four pins now sit on the subject each one names.

**Why the payload still fits.** The book was at 4,931,812 bytes of a 5,000,000-byte budget when
this chapter started, so ~124 kB of new text had no room. The waste was structural, not new:
`CHAPTER_PACKS[id].quiz` and `.quizHi` re-shipped every spread prediction as a second literal —
275,587 bytes of duplicate question text across 27 chapters, 122 of 123 spreads identical to the
`WORLDS` copy. `tools/build_chapters.py` now emits those two fields as a derived reference
(`QZP(WORLDS[id], "predict")`), so a pack's questions *are* its spreads' predictions with one
copy in the bundle. Chapter 8 then lands at 4,816,120 bytes with headroom for Ch 9.

Legacy tracking was moved with the curriculum: `EVRASTER` (`src/app.js`) and the
`asset_file` column of `ROLLOUT_STATUS.csv` now follow the 12 current sections instead of the
old 12-heading list, and `tools/plates_73/chem_plates.mjs` re-anchors five authoring plates
(`thomson_plum_pudding` 8.4→8.2.1, `atomic_and_mass_number` 8.8→8.6, `element_symbols_iupac`
8.11→8.4, `symbols_valency_formulae` 8.12→8.8) so `qa/reviewed_plate_metadata.mjs` stays honest.

## Class IX Ch 9 — Atomic Foundations of Matter (2026-11-24)

Twelve spreads, one per NCERT heading (9.1 conservation of mass, 9.2 constant proportions,
9.3 Dalton, 9.4 how atoms combine, 9.4.1 covalent sharing, 9.4.2 ionic transfer, 9.5 writing
formulae, 9.5.1 covalent formulae, 9.5.2 ionic formulae, 9.6 properties of ionic and covalent
compounds, 9.7 molecular mass, 9.8 formula unit mass), authored in `authoring/syllabus_ix.txt`
with three NCERT bullets per section in both languages. The chapter replaces the old nine-row
draft list, which had no spread for 9.5.1, 9.5.2, 9.6 or 9.4.1/9.4.2 and no plate that matched
its own heading.

**Nine new plates** (`assets/2d/gen/` → `assets/2d/rx/c9_atomic_9_1 … 9_9`, 1376×768) were
generated as physical bench objects rather than diagrams, so a numbered pin always lands on
something a photograph can actually show: 9_1 wooden spheres for indivisible atoms, 9_2 three
bottles from three sources, 9_3 a clamp and a cradle for sharing versus transfer, 9_4 the
conductivity bench, 9_5 three ball-and-stick models, 9_6 a bead tray with a level brass balance,
9_7 the two-pan balance, 9_8 the lattice beside one brass formula-unit block, 9_9 two flasks
weighed together. **Nine stock plates** carry the sections a photograph cannot teach:
`conservation_of_mass`, `law_constant_proportion`, `molecule`, `covalent`, `ionic_bond_nacl`,
`writing_chemical_formulae`, `molecular_mass_u`, `formula_unit_mass`, plus `atom.webp` retired
from this chapter (it stays in 8.5). Eighteen placements across twelve sections, every one
labelled with five anchored bilingual pins and a figure study.

Two plate choices are deliberate and worth recording. `chemical_bonding_lewis.webp` sits in
**neither** 9.5.1 nor 9.4.1: that plate is a metallic-bonding composite (delocalised electron sea
and cation lattice), so it taught the wrong thing under a covalent-formula heading and was
withdrawn from the chapter. 9.5.1 instead shows `c9_atomic_9_5`, the three wooden models that
are literally NCERT's own worked examples (HCl, H2S, CCl4) and `covalent.webp` stays with 9.4.1
where the sharing is taught.

**Budget.** Ch 8 closed at 4,816,120 B with 183,880 B of headroom, and Ch 9's twelve spreads —
new concepts, bullets and figure notes — land the book at **4,949,926 / 5,000,000 B**, with
50,074 B left. The `QZP` pack-quiz reference added in Ch 8 is what made that possible; nothing
new had to be compressed.

**Tracking moved with the curriculum.** `EVRASTER` (`src/app.js`) and the `asset_file` column of
`ROLLOUT_STATUS.csv` now follow the twelve sections. Three legacy JPEGs were added
(`9-10-formulae-covalent`, `9-11-formulae-ionic`, `9-12-ionic-properties`) because the audit
requires 277 unique draft JPEGs for 269 sections, and the six legacy files could not cover twelve
rows. `tools/plates_73/chem_plates.mjs` re-anchors three authoring plates
(`writing_chemical_formulae` 9.7→9.5, `molecular_mass_u` 9.8→9.7, `formula_unit_mass`
9.9→9.8) so `qa/reviewed_plate_metadata.mjs` still matches its `sec:` comments.

**Counts that moved:** 266→269 spreads and sections, 274→277 draft JPEGs, 632→635 label-space
images, 2,051→2,099 pins, 29→46 figure studies, 381→389 placements. Six QA sources carried the
old numbers and were updated with the data: `qa/plate_approval.py`, `qa/audit_draft_integration.py`,
`qa/syllabus_smoke.js`, `qa/sciverse_smoke.js`, `qa/publish_browser_smoke.js`.

## Class IX Ch 10 — Sound Waves: Characteristics and Applications (2026-11-24)

Seventeen spreads, one per NCERT heading of `iesc110.pdf` (10.1 production of sound, 10.1.1 the
tuning fork, 10.2 propagation, 10.2.1 sound needs a medium, 10.3 sound waves, 10.4 energy of sound
waves, 10.5 graphical representation, 10.6 characteristics, 10.6.1 wavelength/frequency/time
period, 10.6.2 amplitude and intensity, 10.6.3 speed of sound, 10.6.4 human perception, 10.7
reflection, 10.7.1 echo, 10.7.2 reverberation, 10.8 ultrasonic and infrasonic waves, 10.8.1
echolocation and sonar), each with three NCERT bullets in both languages. The chapter replaces the
ten-row stub list, which had no spread at all for 10.1.1, 10.2.1, 10.6.1–10.6.4, 10.7.1, 10.7.2
or 10.8.1.

**Ten new plates** (`assets/2d/gen/` → `assets/2d/rx/c10_sound_10_1 … 10_10`) were generated as
bench photographs so a numbered pin always lands on something a photograph can show: 10_1 a gloved
hand and a struck tuning fork on a rubber pad, 10_2 a bell jar and rotary pump, 10_3 dust bands in a
glass tube, 10_4 four forms of one brass wire, 10_5 beads at equal gaps on a taut wire, 10_6 three
funnels with a ball at three heights, 10_7 four hardwood balls beside one reference fork, 10_8 an
acoustic horn facing a granite slab along a measured rope, 10_9 bare and felt-covered plates side
by side, 10_10 a bat detector and moths at a lamp. **Four stock plates** carry what a photograph
cannot teach (`sound.webp` for the fork-and-wave view, `sound--1` for density against distance,
`sound--2` for amplitude and speed, `sound--3` for the medium question). Eighteen placements across
seventeen sections, every one labelled with five anchored bilingual pins and a figure study.

Two plate decisions are worth recording because they were reversals rather than additions.
`c10_sound_10_4` (spring, wire, rod and ring) was generated for 10.4 but the picture teaches how a
disturbance travels through a spring, not how much energy a wave carries, so it was placed on 10.3
where the longitudinal pattern is the subject and 10.4 kept 10_6, which shows amplitude directly.
`rx/echo_sonar.webp` had been re-used for both 10.9 and 10.10 in the old list; under the new
headings it put a sonar-and-room composite under 10.8.1's echolocation text while its own pin set
(8 chips) did not match the 5-chip layout, so it was withdrawn from the chapter and the plate
deleted from the store. 10.7 and 10.7.1 both use the granite-slab plate, which is the experiment
the echo rule comes from.

**Budget, and what made it fit.** Ch 9 closed at 4,949,926 B, leaving 50,074 B for seventeen new
spreads — not enough: the first build of Ch 10 came out at 5,012,898 B and failed the 5,000,000-byte
gate. The waste was again structural. `explain` is the same sentence as `predict.why` on all 237
generated spreads (35,345 B shipped twice), and the chapter formula object is one value reused by
every spread in its chapter (30,302 B for 27 unique strings emitted 237 times). `tools/build_chapters.py`
now derives the first (`WORLDS[id].map(WY)`) and emits the second once per chapter (`FX[...]`),
taking `src/chapters_generated.js` from 1,288,350 to 1,238,033 B. Ch 10 lands at
**4,963,789 / 5,000,000 B** with 36,211 B left.

**Tracking moved with the curriculum.** `EVRASTER` (`src/app.js`) and `ROLLOUT_STATUS.csv` now carry
seventeen rows for the seventeen sections instead of ten, and the audit's uniqueness rule (one
draft JPEG per mapped section) forced seven new drafts: `10-11` … `10-17`, composed at 1408×768
from the converted plates with a caption band, so every row still points at a real 1408×768 JPEG
that is distinct from every other. Ten legacy files were renumbered to the new sections
(`10-01-production-tuning-fork` … `10-10-amplitude-intensity`). `tools/import_realistic_plates.py`
was trimmed to the four stock plates the chapter still uses, so the importer cannot re-introduce
`sound` into three sections or `echo_sonar` into two.

**Counts that moved:** 269→276 spreads and sections, 284 draft JPEGs (269+7 rows, 15 additions to
`label_data.json`), 358→367 unique WebPs, 389→398 placements, 1,580→1,622 anchored bilingual
labels, 46→60 figure studies, 4,949,926→4,963,789 bytes. Five QA sources carried the old numbers and
were updated with the data: `qa/plate_approval.py`, `qa/audit_draft_integration.py`,
`qa/syllabus_smoke.js`, `qa/sciverse_smoke.js`, `qa/publish_browser_smoke.js`. Every label word in
the chapter is now at most ten characters, because longer single words broke mid-word in the
66 px-high figure-key chips (10.3's *Loudspeaker* and 10.7.2's *Reflections* were the two that
showed it).

## Figure study — the reading under the plate (2026-11-24)

The right page of a spread used to end with the figure key and a two-line figure note, and on a 1440×900 or a 1280×720 screen the band under the key stayed blank: 76–156 px of empty paper on every one of the 266 spread pages. That space now carries a **figure study** — one authored paragraph (`src/realistic_plates.json` → `figureStudy`, keyed by plate) that explains how the numbered parts of *this* picture work together: the work calculation in 7.1, the sign rule for work in 7.2, the energy chain in 7.3, five conversions in one room in 7.4 and so on. It is bilingual, it is written from the NCERT text of its own section, and it never repeats the figure note: a page that prints a study hides the note (`svf-has-study`).

Layout: the study is a fixed block like the key, so the picture gives way first — `max-height:52%` on the plate wrap for those pages. The plate keeps its own aspect inside the box (`object-fit:contain`), so the pins still land on their subjects, and `fitLive()` re-fits the page after the study is mounted (and after a plate cycle), so no page scrolls to reveal the reading: on 1280×720 the nine Class IX Work and Energy pages fit at `--fs` 0.76–0.80 with the plate 184–212 px tall; on 390×844 they fit at 0.80. Plates without a study keep the old layout and the figure note, so the feature can be rolled out chapter by chapter.

Gates: `qa/realistic_plates.py` checks that every study is keyed to a placed plate, is bilingual and 260–900 characters per language; `qa/flipbook_layout.js` checks that a study is never printed together with the figure note and never mounted empty.

## Plate technical QA and approval — updated 2026-12-13

This entry supersedes the earlier 278-plate approval snapshot. The active reader set is **451 plates across 371 sections in 33 chapters**, with **2,075 bilingual labels**, **451 provenance records**, and verified native WebP dimensions. The ten newly added Class IX Chapter 5 scenes are native 1672 × 941 lossless WebP and are recorded as original generated candidate art. No retired or withheld media files remain in the runtime store. The 36 historical NCERT Tissues mirror files are deleted; their source, page, rights and 175-pin review records remain text-only. The register is `src/plate_approval.json` (schema v3) and the generated report is `docs/PLATE_APPROVAL.md`; `python3 qa/plate_approval.py --check` and `node qa/plate_approval_browser.js` verify exact parity and Chromium decoding.

The v3 reconciler never grants human approval. It carried forward owner approval for **375** previously approved byte-identical plates, and the owner has now explicitly approved the **10 new Chapter 5 plates mapped to sections 5.11–5.20** (**385 total**). The remaining **66 active Tissues/Exploration candidates** are **PENDING owner approval**. Teacher/subject approval remains **PENDING for all 451 plates**. The ten candidates' visual subject/annotation pairing recheck is technical/visual only; owner approval does not constitute scientific, teacher, language, rights or distribution clearance. The 36 native NCERT Tissues mirror files remain deleted/inactive and still require owner distribution clearance before any future extraction or reactivation. Provenance is not a substitute for rights clearance.

Because one global badge cannot truthfully describe mixed per-plate approval states, the reader now says **TECH-QA 2D PLATE · तकनीकी QA 2D पटल** and explicitly notes that subject review and source clearance are tracked separately. See `docs/PLATE_APPROVAL.md` for per-chapter counts and reproduction commands.

## Unified `Sci-flip` repository restoration (274 / 274 plates & full modular source)

All modular `src/`, `vendor/`, `authoring/`, `publish/`, `docs/`, `qa/`, and `tools/` files that previously lived in sibling `/home/user/metaworld/` and `/home/user/eduverse_2d_assets/` directories are now consolidated at the `Sci-flip` repository root:

- **Deterministic 2D plate pipeline (`tools/build_2d_plates.mjs`)**: Generates all **274** `1408 × 768` JPEGs across all **33** chapters (`assets/2d/<chapter>/*.jpg`) directly from EduVerse's Three.js 3D models (`BIO3D`, `ORGAN3D`, `CARBON_BLOCKS`, `LIGHT_BLOCKS`, `BLOCKS`), bespoke NCERT schematics (Bohr shells `2n²`, Rutherford scattering, Lewis covalent sharing, simple machines), and `src/label_data.json` (**516** bilingual clickable hotspots: 70 `with_anchor` plates + 204 `without_anchor` plates).
- **Byte-identical offline bundle**: `python3 tools/build_chapters.py`, `python3 tools/build_clickable_labels.py`, and `python3 build.py` rebuild `index.html` (`4,915,454` bytes, SHA-256 `d3173e911e3973134145412d5a2a4e247f235c31fc41ead7bc839ff02f05e33e`, 59 script CSP hashes) with zero diff.
- **Review status**: the 274 legacy composite JPEGs remain marked `AI_DRAFT_REVIEW_PENDING` / `DRAFT_ONLY` in `ROLLOUT_STATUS.csv` pending formal teacher and subject-matter review. They are no longer offered as reading images; the 278 realistic `rx/*.webp` plates shown by the 2D-only reader are tracked separately in `src/plate_approval.json`.

---

The deployment ZIP now includes a current GitHub Pages README and PUBLISH guide; index, .nojekyll and 274 runtime assets are at the ZIP root. Local project-subdirectory 2D/zoom/label checks passed for representative c10_magnetism and c9_pure scenes (`qa/GITHUB_PAGES_PATH.log`). This does not constitute a live deployment or comprehensive browser test. GitHub Pages ignores `_headers` and `nginx.conf`.

## Latest batch — nine proposed Class IX placeholder topics

At user request, provisional topics were selected for three previously generic compiler-fallback spreads each in Pure Matter (pure substances and mixtures; solutions and suspensions; separation), Atoms and Molecules (atoms and molecules; formulae; conservation of mass), and Disease (health and disease; infection transmission; prevention and care). Original opposite-page content was not altered. Since the runtime titles do not define the original content, these are **proposed, unverified topic assignments**, not confirmed curriculum mapping. The stills use AI backgrounds with text/box comparisons rather than detailed scientific process visuals. Medical content is general education, not diagnosis. Review is pending.

All 266 runtime spreads now have unapproved draft mappings, including the nine provisional placeholders; this does not establish completion of the separately requested 288 concepts. Of 274 JPEGs, 198 have 364 clickable bilingual hotspots; 76 remain unlabeled. The nine proposed drafts passed 36 targeted 2D, label, zoom, opposite-page text-call count and 3D-restore checks across main app and fully extracted ZIP on desktop/mobile (`qa/PLACEHOLDERS_BATCH_RUN.log`). Label/popup geometry passed on desktop/mobile for 198 images/364 hotspots (`qa/LABEL_GEOMETRY_PLACEHOLDERS.log`). Runtime/status/HTTP/archive asset parity and ZIP integrity passed. IX atomic 8.6–8.8 replacements remain pending user review. Scientific, teacher, accessibility, real-device/GPU, cross-browser and comprehensive 3D interaction review remain pending; mobile clipping and possible canvas-export omissions remain. Initial HTML payload is 4,995,176 / 5,000,000 bytes, leaving little headroom before additional label metadata.


## Latest batch — Eye, Electricity and Magnetism

Since the 231-spread Light refraction checkpoint, eight Eye (10.1–10.8), nine Electricity (11.1–11.9), and nine Magnetism (12.1–12.9) spread drafts have been integrated. They use AI-generated background props with idealised static diagrams and bilingual explanatory hotspots; they are unapproved and await scientific and teacher review. The graphics do not reproduce dynamic experiments; electrical safety descriptions are not wiring instructions. Magnetism motor/generator diagrams are energy-flow descriptions rather than detailed device construction.

The current app maps 257 of 266 runtime spreads. The remaining nine are compiler-fallback placeholders across IX Pure Matter, Atoms and Molecules, and Disease, with generic titles; their intended topics require identification. This is not a completion count for the separately requested 288 individual concepts. Of 265 JPEGs, 189 have 346 bilingual clickable hotspots; 76 still do not. IX 8.6–8.8 replacement candidates await user review.

Eye passed 32 targeted main/extracted ZIP desktop/mobile checks. Electricity passed 36 equivalent targeted checks (`qa/ELECTRICITY_BATCH_RUN.log`). Label and popup geometry passed for 189 images and 346 hotspots, desktop and mobile (`qa/LABEL_GEOMETRY_MAGNETISM.log`). Magnetism passed 36 targeted main/extracted ZIP desktop/mobile checks (`qa/MAGNETISM_BATCH_RUN.log`). Runtime/status/HTTP/archive parity passed for 257 spread mappings and 265 images. These checks do not establish full interaction parity, scientific accuracy, accessibility, real-device/GPU or cross-browser compatibility. Mobile book clipping and possible canvas-export omission of DOM overlays remain.


## Current batch — Class X Light: refraction and lenses

Five further unapproved 1408 × 768 Light drafts cover 9.3, 9.3.1, 9.3.3, 9.3.7 and 9.3.8: refraction, a glass slab, lens types, thin-lens formula/magnification and lens power. Their shared AI-generated optics-bench background is illustrative; ray diagrams and equations are idealised, not measured experimental results. The images are fixed and do not follow 3D sliders. Each has bilingual labels with clickable explanations. Formal science/teacher review remains pending.

The app now has unapproved draft mappings for 231/266 runtime spreads; 35 remain without drafts. Of 239 JPEGs, 163 have 294 bilingual clickable hotspots; 76 images lack interactive labels. Neither this spread count nor the provisional concept tracker establishes completion of the separate 288 individual concepts. All ten Class X Light runtime spreads now have draft mappings, but full concept coverage is not established. Remaining runtime spreads: Eye 8, Electricity 9, Magnetism 9, plus 9 Class IX generic placeholder spreads; generic placeholders require further topic identification rather than guessed coverage.

Desktop/mobile label geometry passed for 163 images/294 hotspots (`qa/LABEL_GEOMETRY_REFRACTION.log`); ZIP integrity and runtime/HTTP/archive parity passed. All five refraction spreads passed targeted Chromium tests for 2D, labels, zoom, opposite-page text-call count and return to 3D on main and fully extracted ZIP in desktop/mobile emulation (20 passes, `qa/LIGHT_REFRACTION_BATCH_RUN.log`). One concurrent test attempt crashed Chromium; rerunning in isolation passed. Full launch, accessibility, cross-browser, real-device/GPU, scientific and teacher reviews remain pending. Mobile book clipping and possible canvas-export omission of DOM overlays remain.

Main index SHA-256 `6be2eaef4e78bc58573d360ef14fbe417ff4a09e5fed21ebc21804c006946d35`, offline ZIP SHA-256 `26741c3d80e8d5b71bea419bb0e9c6a56352e6d0e580775f09d74c8ad4418d94`. Workspace remains near the snapshot limit. Historical QA JSON is losslessly archived with checksums and can be restored with `python3 qa/restore_historical_json.py`; the historical runtime inventory is archived and `build_checklist.py` restores it automatically, or run `python3 ../eduverse_topic_audit/restore_runtime_inventory.py`. The generated `publish/index.html` duplicate is restorable with `python3 tools/restore_publish_index.py`. Main app and full offline ZIP are not removed.

## Previous batch — Class X Light: reflection and mirrors

Five unapproved 1408 × 768 draft images for sections 9.1, 9.2, 9.2.1, 9.2.2 and 9.2.4 are integrated into the main app and fully extractable offline ZIP. These combine a reused AI-generated laboratory background with manually authored, idealised ray diagrams, bilingual explanations and 12 clickable bilingual labels. They are not measured experiments or verified photos; illustrations and explanations need scientific and teacher review. Concave section 9.2.1 shows just one object position, not the complete image-formation table; convex field of view is described, not illustrated or measured. Static drawings do not follow 3D controls. No comprehensive concept-coverage claim is made.

Current integration: 226/266 runtime spreads mapped, 40 without drafts. There are 234 JPEGs; 158 have 284 clickable bilingual hotspots, and 76 lack clickable labels. These are not completed counts for the separate 288 individual concepts, whose authoritative mapping is still absent. The unbuilt spreads are Class X Light 5, Eye 8, Electricity 9, Magnetism 9, and three generic placeholders in each of c9_pure, c9_atoms and c9_disease. IX 8.6–8.8 replacement candidates await user review.

All five new targets passed targeted Chromium emulation tests on main HTTP and the fully extracted ZIP on desktop and mobile: default 3D, 2D, zoom, each label's bilingual popup, opposite-page text-call count, and 3D restoration (`qa/LIGHT_MIRROR_BATCH_RUN.log`, 20 passes). Geometry passed 158 images/284 hotspots for desktop/mobile (`qa/LABEL_GEOMETRY_LIGHT.log`). ZIP integrity and HTTP/archive asset parity passed. These checks do not prove complete 3D picking, full interaction parity, screen-reader, real-device/GPU, cross-browser or scientific correctness; full launch review remains pending. Mobile book clipping and possible omission of DOM overlays from canvas exports remain.

Root index SHA-256 `9834fae8a0c5533a55f87540b80239495ee363bec6854cd8b4b00458b9ce4386`; ZIP SHA-256 `9b7b19e04ba78a0b18956ff84bd3b5ae25f7c8897fda74cb8a40fd9cf9bb6e7a`. The root app and ZIP are intact. For storage headroom the byte-identical, generated `publish/index.html` duplicate was removed after verification; restore it before serving the publish directory with `python3 tools/restore_publish_index.py`, or regenerate via `python3 make_publish.py`. Restoration never overwrites edits. Generated authoring packs, Three.js and generated chapter source are archived with verified automatic restoration; staging image duplicates and current source copies are similarly verified and restorable. The workspace remains near its snapshot limit, so additional headroom is needed before large batches.

## Previous batch — Periodic Classification

Five unapproved Class X Periodic Classification drafts cover P.1–P.5, with bilingual explanatory panels and 11 clickable bilingual labels. Content includes the Li–Na–K triad with rounded modern masses, the Li-to-Na Newlands sequence, eka-silicon and germanium comparison, a partial modern table and general periodic trends. Visual charts are simplified schematics, not complete historic or modern tables; AI historical and classroom scenes are not verified photographs of events or material samples. Trends have exceptions. Scientific and teacher review remains pending, as does user review of the IX 8.6–8.8 replacement candidates.

Current totals: 221/266 runtime spreads mapped, 45 without drafts; 229 JPEGs, 153 with 272 clickable bilingual hotspots and 76 without. These are runtime-spread and image counts, not completion of the separately requested 288 individual concepts. The unbuilt spreads are Class X Light 10, Eye 8, Electricity 9 and Magnetism 9; plus nine generic Class IX reference placeholders whose individual concepts have not been defined.

All five new spreads passed Chromium main and fully extracted ZIP desktop/mobile interaction checks: 2D, each label/popup, zoom, opposite text-call count and 3D restore (`qa/PERIODIC_BATCH_RUN.log`). Shared popup/hotspot geometry passed for 153 images/272 labels in desktop/mobile emulation; HTTP/ZIP parity, ZIP integrity and byte-identical staging build passed. These are targeted tests only, not complete behavioral, scientific, teacher, accessibility, real-device, GPU or cross-browser review. 390px book clipping and DOM overlays potentially omitted from canvas exports remain. Sources: https://d2n7zouke881gi.cloudfront.net/CBSE+Class+10+notes/Science/pdf/10_science_notes_05+Periodic_Classification_of_Elements_1.pdf ; https://www.ciaaw.org/atomic-weights.htm .

Workspace headroom: 30 generated authoring JSON packs are preserved byte-for-byte in `authoring/packs-snapshot.tar.xz`, with digests in `authoring/packs-snapshot-manifest.json`. Main `build.py` automatically restores missing packs without overwriting existing edits. Before inspecting/editing the pack sources or running a tool that expects them directly, use `python3 tools/restore_authoring_packs.py`. If packs are edited or regenerated, preserve new versions and refresh the archive and manifest before removing any copies. Restoration and a byte-identical build were verified. Previously archived checkpoint and chapter-source restoration procedures remain unchanged.

## Current batch — Carbon reactions and additional Atom labels

Eight further unapproved Class X Carbon drafts cover 4.3.1–4.3.4, 4.4.1, 4.4.2, 4.4.2b and 4.5, completing draft mappings for all 16 Carbon runtime spreads. Clickable bilingual labels explain reactants/products and a schematic soap micelle. AI lab and candle scenes are generic props; they do not demonstrate reactions, identify materials or show measured products. The micelle and formulae are simplified teaching schematics. These are not experimental instructions, verified photographs or full scientific visual coverage. All drafts await scientific and teacher review.

Clickable explanations were added to five previously drafted IX Atom images: isotope/isobar, methane and water valency, element symbols and magnesium chloride. Original label locations were used; descriptions and samples remain unreviewed. IX 8.6–8.8 replacement candidates remain pending user review.

Current totals: 216/266 runtime spreads mapped, 50 without drafts; 224 JPEGs, 148 with 261 clickable bilingual hotspots, 76 without. This is not coverage of the separately requested 288 individual concepts. The remaining unbuilt spreads are Class X Light 10, Eye 8, Electricity 9, Magnetism 9 and Periodic 5, plus three each in Class IX Pure Substances, Atoms and Disease.

On the build immediately before five Atom label additions, all eight new Carbon spreads passed Chromium main and fully extracted ZIP desktop/mobile: labels, zoom, opposite text-call count and 3D restore (`qa/CARBON_SECOND_BATCH_RUN.log`). On the final build geometry passed 148 images/261 hotspots desktop/mobile; four Atom primary images and Carbon micelle passed actual main desktop and extracted ZIP mobile (`qa/CARBON_ATOM_LABEL_RUN.log`); water supplement cycling and all four labels passed the same modes (`qa/atom_water_supplement_labels.js`). HTTP/ZIP parity, integrity and byte-identical staging build passed. These are targeted checks, not full behavioral, scientific, teacher, accessibility, real-device, GPU or cross-browser review. Existing 390px book clipping and possible omission of DOM overlays from canvas exports remain. Source: https://ncert.nic.in/textbook/pdf/jesc104.pdf .

Workspace headroom: 32 rollback `.tar.gz` checkpoints were packed as lossless tar streams with verified exact gzip-byte restoration; see `../../metaworld-backups/README_RESTORE.md`. Existing `.tar.xz` checkpoints, unique image sources and QA evidence remain. Temporary extracted ZIPs and a disposable video-encoding trial were removed from `/tmp` to clear a full temporary filesystem.

## Current batch — Class X Carbon foundations

Eight unapproved drafts are integrated for Class X Carbon 4.1, 4.1b, 4.2 and 4.2.1–4.2.5: covalent bonding, allotropes, catenation, bond types, chains, functional groups, homologues and naming. Each has bilingual clickable information. The molecule-kit background is AI-generated and the formulae are simplified teaching notation, not molecular photographs or complete structural illustrations. The diamond/graphite-like specimens are unverified; internal structures and fullerene are not pictured. A ring is explained but not drawn, and the triple bond is described rather than pictured. All drafts await scientific and teacher review; no user approval of prior IX 8.6–8.8 replacements is claimed.

Totals: 208/266 runtime spreads mapped, 58 without drafts; 216 JPEGs, 135 with 230 clickable bilingual hotspots and 81 without. These counts do not establish coverage of the separately requested 288 individual concepts.

All eight targets passed Chromium 2D, bilingual popup, zoom, opposite text-call count and 3D restore in main and fully extracted ZIP desktop/mobile (`qa/CARBON_FIRST_BATCH_RUN.log`). Geometry checks passed 135 images/230 hotspots on desktop/mobile; HTTP and ZIP asset parity and ZIP integrity passed, with staging index byte-identical. Tests are targeted, not full interaction, scientific, teacher, accessibility, real-device, GPU or cross-browser review. 390px book clipping and canvas-export omissions remain. Source: https://ncert.nic.in/textbook/pdf/jesc104.pdf .

For workspace space, the generated `src/chapters_generated.js` is stored byte-for-byte as `src/chapters_generated.js.xz`; `build.py` automatically restores it if absent, verifying SHA-256, and never overwrites an existing file. Manual restore: `python3 tools/restore_generated_source.py`. If curriculum sources are regenerated, preserve the new generated file and refresh its archive and expected digest before removing it. Stage duplicate assets are hash-verified and restorable; unique AI sources and QA evidence were retained.

## Current batch — Class X Reproduction and older clickable labels

Nine new unapproved Class X Reproduction drafts (7.1–7.9) have been mapped in the main app and offline ZIP. They include bilingual information and clickable labels. AI anatomical models are not verified medical diagrams: connections and details may be inaccurate; the fertilisation and menstrual-cycle still does not show either process, and other images likewise do not establish genetic parentage or demonstrate all covered concepts. Clinical and scientific review is deferred. Four older Atomic Foundations and seven Sound images now also have clickable bilingual descriptions; labels remain partial.

Current totals: 200/266 runtime spreads have unapproved draft mappings, 66 do not; 208 JPEGs, 127 with 214 clickable bilingual hotspots and 81 without. These figures do not demonstrate completion of the separately requested 288 concepts. Class IX 8.6–8.8 replacement candidates remain pending user review.

Nine new spreads passed targeted Chromium main and extracted ZIP desktop/mobile interaction checks before the final six-image label-only addition (`qa/CLASS10_REPRO_BATCH_RUN.log`). On the final build, geometry for all 127 images/214 hotspots passed desktop/mobile; selected sound, atomic foundations and reproduction labels passed main desktop and extracted ZIP mobile, and HTTP/ZIP asset parity and ZIP integrity passed. Staging build matched the main bundle. This is not complete behavioral, scientific, teacher, accessibility, real-device or cross-browser review. Existing 390px book clipping and potential omission of DOM overlays from canvas exports remain. References: https://ncert.nic.in/textbook/pdf/jesc107.pdf ; https://www.who.int/news-room/fact-sheets/detail/hiv-aids .

## Latest batch — Matter and replacement candidates for 8.7–8.8

Four Class IX Matter spread drafts 1.1–1.4 have been added with bilingual clickable information. Static, generated lab illustrations represent macroscopic scenes; they do not prove material identities, particle motion, evaporation, phase change or measured rates. IX 8.7 and 8.8 have replacement candidates: manually counted shaded argon shell model (2,8,8) and sodium-23 nucleus model (11 protons, 12 neutrons), composited on AI laboratory backgrounds. The synthetic models are not photographs, physical electron paths or to scale; the 8.7 image shows only argon rather than all first-18 distributions, and 8.8 shows no electrons. Previous rejected 8.7 and 8.8 images are retained in `../../eduverse_2d_assets/rejected/c9_atom/`. All 8.6–8.8 replacements still await user review; no teacher or scientific approval claimed.

Clickable information was also authored for nine existing Class IX Reproduction images and three Sound images, using exact label coordinates from their original renderers. Image labels are partial and unverified, not every possible subpart. Current integration: 191/266 mapped runtime spreads, 75 without drafts, 199 JPEGs, 107 images with 184 clickable bilingual labels and 92 images without interactive labels. These are not counts of the 288 individually requested concepts.

Chromium tests: all six new/replacement targets passed main desktop/mobile and fully extracted ZIP desktop/mobile, including label information, zoom, opposite text-call count and 3D restore; 107/184 geometries passed shared zoom host desktop/mobile. Four existing Reproduction/Sound image interactions were tested main desktop/extracted ZIP mobile. Authoring renderer asserted 18 argon electrons and 11/12 sodium proton/neutron spheres. HTTP/ZIP integration parity and ZIP integrity passed; staged build identical. This is not full behavioral, accessibility, science, teacher, real-device or cross-browser review. References: https://ncert.nic.in/textbook/pdf/iesc108.pdf ; https://ncert.nic.in/pdf/publication/exemplarproblem/classIX/science/ieep101.pdf .

## Latest batch — scientific exploration and label coverage

Six AI-illustrated Class IX scientific-exploration spreads 1.1–1.6 now have draft images and bilingual clickable labels. Static scenes illustrate an observation, question, record-keeping, experiment equipment, model and technology. They do not themselves demonstrate experimental results, verified measurements, real geography or complete methods; teacher and scientific review remain pending. A draft with inaccurate generated ruler markings was replaced before integration by a blank notebook scene.

Clickable explanations were also authored for existing image labels on all eight IX Diversity 12.1–12.8 images and Earth 13.1–13.2. They are partial, unreviewed and refer to visible parts, not every possible subpart. The popup now selects a gap between hotspots so low-placed labels remain accessible without overlap.

Current integration: 187/266 runtime spreads have draft mappings, 79 have none; 195 JPEGs; 89 images have 153 clickable bilingual hotspots, 106 images have none. These figures are not the separately requested 288 concepts. IX 8.7–8.8 are rejected and IX 8.6 is a replacement awaiting user review; no draft is approved.

Tested in Chromium: six new spreads on main desktop/mobile and fully extracted ZIP desktop/mobile; low-label Diversity 12.3/12.8 and Earth 13.1/13.2 on main desktop and extracted ZIP mobile; 89-image/153-hotspot synthetic geometry desktop/mobile; actual opposite-page text-call count, 2D/3D selection, zoom and popup information sampled. HTTP/ZIP parity and integrity passed. This does not constitute full interaction, scientific, teacher, real-device, cross-browser or accessibility testing. Staging can be rebuilt with verified source/asset restoration; the build was byte-identical to main.

## Latest build — feedback, Bohr replacement, energy and sustainability

Nine new unapproved 2D drafts cover Class X Control 6.8, Sources of Energy S.1–S.4 and Sustainable Management M.1–M.4. A new candidate replaces the user-rejected Class IX Atomic Structure 8.6: a conceptual physical Bohr hydrogen model with one proton and one electron. Outer model rings are partly cropped, and the scene is static rather than slider-driven; the replacement has **not** been accepted by the user or approved by teachers. The rejected 8.7 and 8.8 remain to be replaced. The old 8.6 image is retained in `../../eduverse_2d_assets/rejected/c9_atom/`.

181 of 266 spreads now have unapproved draft mappings; 85 have none. There are 189 JPEGs; 73 images have clickable bilingual labels (126 total labels); 116 images still lack interactive labels. These spread and image figures are not the user's separate unverified 288-concept inventory. New images are conceptual AI illustrations, not verified photographs or measurements. The 6.8 image does not demonstrate feedback directly; the sources scenes do not depict every energy technology or prove measured output; water collection, groundwater recharge and ecological conditions are unverified. Review and further visual coverage remain pending.

Chromium targeted tests: all ten new/replacement image targets passed staging desktop, main desktop/mobile and fully extracted ZIP desktop/mobile for default 3D, 2D, bilingual image/zoom, clickable label info, label/popup no-overlap, opposite-page text-call count and 3D restore; `qa/REMAINING_BATCH_RUN.log`. All 73 images/126 label geometries were exercised in a shared zoom host on desktop/mobile emulation; this is not full-image navigation, scientific review, screen-reader, real-device or cross-browser certification. 181 mappings and 189 assets were checked for HTTP/ZIP byte parity; ZIP integrity passed. Existing 390px book clipping and canvas export limitations remain. Source checkpoint: `../../metaworld-backups/pre-remaining-batch.tar.gz`. Sources: https://ncert.nic.in/textbook/pdf/iesc108.pdf ; https://ncert.nic.in/textbook/pdf/jesc106.pdf ; https://ncert.nic.in/vocational/pdf/iees105.pdf .

## Clickable labels — partial rollout

63 of 180 existing JPEGs now have 106 clickable, bilingual part/object labels with concise explanations in the main app and offline ZIP. The selected labels are sourced from the renderer metadata for Control 6.1–6.7, Life 5.1–5.9, Heredity 8.1–8.7, Environment 13.1–13.7, IX Earth 13.3–13.9, X Reactions 1.1–1.9, Acids 2.1–2.9 and Metals 3.1–3.8. The other 117 JPEGs have no clickable labels yet; many older images lack any anchored labels and need manual identification, descriptions and artwork review. User-rejected IX Atom 8.6–8.8 remain to be replaced. No new 2D spreads were added.

Dashed outlines indicate interactive labels; their info panel is over the image but its geometric bounds avoid the other clickable label rectangles. Its content may cover part of the image itself; at small sizes it scrolls. Plain image clicks still open zoom, and default 3D and separate 3D zoom remain. Unverified AI props are not represented as confirmed specimens; scientific and teacher review is pending.

Chromium: all 63 label geometries and 106 info pairs were exercised in a shared zoom host in desktop/mobile emulation; these are DOM/geometry checks, not all-image navigation or subject validation. Eight actual chapters were exercised via main HTTP desktop and extracted ZIP mobile; a Control sample additionally passed staging desktop and direct on-page label clicks. An image without labels retained zoom. Image-click zoom and 3D zoom passed main and ZIP. Cross-browser, assistive technology, real-device, all-mode and all-image end-to-end tests remain pending. Code: `src/label_data.json`, `tools/build_clickable_labels.py`, `tools/measure_clickable_labels.js`, `qa/label_geometry.js`, `qa/LABEL_SAMPLES.log`. To regenerate measured metadata run both build-clickable-labels and measure scripts before rebuilding. Rollback: `../../metaworld-backups/pre-clickable-labels.tar.gz`.

## Current build — Class X Control and Coordination 6.1–6.7

Seven unapproved AI-assisted drafts add tropisms, plant hormones, neurons, reflexes, brain, voluntary/involuntary actions and endocrine glands. The static illustrations are conceptual, not verified photographs or medical references, and do not follow sliders. Plant growth, hormone distribution, reflex pathways, heartbeat and autonomic pathways are not shown as measured processes. Neuron, brain and endocrine anatomy/anchor positions require subject review. Section 6.8 is not yet drafted. The separate background of sugar cubes is not a feedback-loop illustration and was not integrated. User-rejected Class IX atomic 8.6–8.8 still need replacement.

172 of 266 runtime spreads have unapproved drafts, including three rejected drafts; 94 have none. These are not counts of the user's separate 288 concepts. All seven new spreads passed targeted Chromium checks on staging, main HTTP and extracted ZIP, both desktop and emulated mobile: default 3D, 2D, bilingual zoom, left-page text-call count, and restoring 3D. The incomplete 6.8 remains disabled. This does not prove interaction equivalence, content accuracy, accessibility, real-device or cross-browser performance. Teacher and scientific review and full launch tests remain pending. Existing mobile 390px clipping and canvas-export limitations remain.

Sources: https://ncert.nic.in/textbook/pdf/jesc106.pdf ; https://ncert.nic.in/pdf/publication/exemplarproblem/classX/science/jeep107.pdf . Backup: `../../metaworld-backups/pre-control-batch.tar.gz`. Generated duplicate `publish/index.html` and staging `index.html` were removed after byte-parity verification for snapshot space; `python3 make_publish.py` and staging `python3 build.py` respectively recreate them. Main preview and the complete offline ZIP remain available. See `qa/CONTROL_BATCH_RUN.log` and `qa/control_batch.js`.

## Integration reconciliation

All 165 existing draft spread mappings are in the actual main app; the 173 JPEGs and index match the extracted offline ZIP and HTTP. The tracker’s 141 stale toggle-disabled flags were corrected, without changing the app source or interactions. Targeted representative checks across all 18 drafted chapters and limitations are documented in `qa/INTEGRATION_MERGE_RESULT.md`. Class IX 8.6–8.8 remain rejected and require replacement, 101 spreads remain without drafts, and scientific/teacher review remains pending.

## Current build — Class X Heredity 8.1–8.7 and Environment 13.1–13.7

Fourteen unapproved AI-assisted static drafts add heredity, Mendelian crosses, dominance, human sex-chromosome model, evolution, ecosystems, food chains, energy flow, biomagnification, ozone and waste. Source imagery is conceptual, not verified photographs or experimental observations. Mendelian and XX–XY Punnett squares are hand-rendered schematics; 9:3:3:1 requires appropriate assumptions, and the 10% energy value is illustrative. Some backgrounds are reused, with distinct text. Natural biological variation, environmental context and process details are not fully shown. Scientific and teacher review remains pending. Class IX 8.6–8.8 drafts were user-rejected and still need replacement (not to be confused with these Class X sections).

165 of 266 runtime spreads have drafts, including those three rejected IX spreads; 101 have no drafts. There are 173 packaged JPEGs. These are spread counts, not the user's separate 288 individual concepts. The provisional concept tracker is not a validated 288-concept inventory. The existing opposite-page source is unchanged: Class X 8.4 incorrectly implies independent assortment requires genes on different chromosomes; 8.6 omits biological sex-development variations; 13.4 overgeneralises magnification for all non-degradable chemicals; 13.3 presents 10% as exact. These need subject review. The new explanatory text qualifies these points.

Main index SHA-256 `373221d9c6e6b13f51cd0225a11df32172bc200a271ceb944bcd8b1f34103730`. Full launch, cross-browser, real-device, screen-reader and subject/teacher review and deployment remain pending. Mobile 390px book clipping and possible DOM-image omission in canvas exports remain. See `qa/HEREDITY_ENV_RESULT.txt` for targeted checks. Rollback: `../../metaworld-backups/pre-heredity-env-source.tar.gz`; restore source/status, rebuild and retest. If restoring the checkpoint’s older packaging script, first recreate the original standalone Cell review using `python3 ../../eduverse_2d_assets/c9_cell/restore_standalone_review.py` and copy its restored output to `REVIEW.html`; alternatively retain the current linked-review-aware packaging script.

Sources: https://ncert.nic.in/textbook/pdf/jesc108.pdf ; https://ncert.nic.in/textbook/pdf/jesc113.pdf ; https://ncert.nic.in/textbook/pdf/lebo104.pdf .

## Historical build — Class X Life Processes 5.1–5.9

Nine unapproved AI-generated conceptual drafts add autotrophic nutrition, photosynthesis, heterotrophic nutrition, digestion, cellular respiration, breathing, plant transport, circulation and excretion. The fungus scene is illustrative rather than photorealistic; organs are generated teaching models, not verified anatomical references or photographs. 5.5 depicts a mitochondrion model, not fermentation; 5.2 does not resolve stomata or chloroplasts; 5.7 does not distinguish xylem/phloem; 5.8 does not show chambers or blood flow; 5.9 does not show nephrons or plant excretion. They are static, not slider-driven. Bilingual labels, scientific/teacher review, complete concept coverage and replacement of rejected 8.6–8.8 remain pending.

151 of 266 runtime spreads have draft images; 115 do not. These are spread counts, not the user's separate 288-concept count. The existing opposite-page source is unchanged: its 5.5 illustration uses the simplified 38 ATP value, which is not universal, and the Hindi sentence at 5.8 has कोशिकाओं where blood capillaries are intended; those source issues require later review. Current index SHA-256 `f3e131c1d0de76d0b6969f1cdabec3d1ac952af1f87876be7ea471855b2c400d`. Full launch, cross-browser, real-device, screen-reader, scientific/teacher review and deployment remain pending. Mobile 390px book clipping and possible DOM-image omission in canvas exports remain. See `qa/LIFE_PROCESSES_RESULT.txt` for targeted checks. Rollback: `../../metaworld-backups/pre-life-5-1-5-9-source.tar.gz`; restore, rebuild and retest.

Sources: https://ncert.nic.in/pdf/publication/exemplarproblem/classX/science/jeep106.pdf ; https://ncert.nic.in/textbook/pdf/gecu110.pdf .

## Historical build — Class X Acids 2.7–2.9 and Metals 3.1–3.8

Eleven unapproved AI-assisted drafts add salts, chlor-alkali, plaster, properties, metal reactions, reactivity, ionic solids, extraction, refining, corrosion and alloys. Images use unidentified AI props; physical processes generally are described but not visibly demonstrated. In 3.6 the generated circuit sketch is covered and the plates are disconnected, not a working cell. 3.7 reuses a previous corrosion scene with a new explanation. The illustrations are static, not responsive to sliders or experiment instructions, and are not verified scientific photographs. Bilingual anchors and scientific and teacher approval remain pending; rejected 8.6–8.8 still require replacement.

142 of 266 runtime spreads have unapproved drafts; 124 have none. The 150 packaged JPEGs are not equivalent to the user's 288 individual concepts; the provisional concept mapping is not validated. Main index SHA-256 `fc83a514d9ea08f260d9030432693fdc2269030e1abc6dd4fd316cbb1e3384eb`. Existing opposite-page teaching text was not changed. Full launch, all-spread, cross-browser, real-device, screen-reader and scientific/teacher testing remain pending. 390px book clipping and possible canvas-export omission of DOM overlays remain. Rollback: `../../metaworld-backups/pre-acids207-metals308-source.tar.gz`; restore source/status, rebuild, repackage and retest. See `qa/ACIDS_METALS_RESULT.txt` for targeted test results.

Sources: https://ncert.nic.in/textbook/pdf/jesc102.pdf ; https://ncert.nic.in/textbook/pdf/jesc103.pdf ; https://chem.libretexts.org/Bookshelves/General_Chemistry/Chem1_(Lower)/16%3A_Electrochemistry/16.10%3A_Electrolytic_Cells_and_Electrolysis .

## Historical build — Class X Reactions 1.4–1.9 and Acids 2.1–2.6

Twelve unapproved AI-assisted static educational drafts cover decomposition, single/double displacement, precipitation, redox, heat flow, corrosion and rancidity, acid/base properties, ions, indicators, neutralisation and pH. Ten new AI backgrounds were used; 2.5 reuses the 2.3 tube scene with a distinct pH schematic and 2.6 reuses the 2.1 lemon scene with a separate everyday-pH explanation. They are not individual photographic demonstrations of the full processes. All pictured chemicals, specimens, apparatus and indicator results are unverified; schematics and labels are provisional. The drafts are not experiment instructions. 2.6 does not visually depict teeth, stomach or soil; some chemical examples lack verified before/after sequences. Teacher/scientific review deferred; rejected 8.6–8.8 replacements remain outstanding.

131 of 266 runtime spreads have unapproved draft images (139 JPEGs); 135 still have no draft. This is a spread count, not the user's separate 288 concepts. Original source and opposing-page teaching text remain unchanged. Existing Class X 1.9 wording implies nitrogen-filled packs prevent rancidity; the draft says they can slow oxidation. Class X 2.5 source gives 0–14 as an absolute pH range and Class X 2.6 gives 5.5 as an absolute tooth threshold; the draft qualifies these. These sources require review later. Never taste unknown chemicals.

Staging desktop/mobile tests passed all twelve: 3D default, 2D, bilingual zoom, desktop image click, left-page text-call count, canvas, sliders and 3D restore; 2.7 disabled. Main HTTP and fully extracted ZIP outcomes, asset parity, gallery and previous-batch regression are recorded in `qa/REACTIONS_ACIDS_RESULT.txt`. Main index SHA-256 `6ace15501358d947adfc8ecf2e908e3b7a59bb4bb7391a51e1eb2aa648cd6504`; ZIP hash is stored outside the archive. Full launch, cross-browser, accessibility, real-device/GPU and scientific/teacher review are pending; 390px book layout clips and DOM overlay can be missing in canvas export. Rollback checkpoint: `../../metaworld-backups/pre-reactions104-acids206-source.tar.gz` (restore source/status, rebuild, repackage and retest).

Sources: https://ncert.nic.in/textbook/pdf/jesc101.pdf ; https://ncert.nic.in/textbook/pdf/jesc102.pdf ; https://ncert.nic.in/pdf/publication/sciencelaboratorymanuals/classXI/chemistry/kelm206.pdf .

## Historical build — Earth 13.3–13.9 and Class X Reactions 1.1–1.3

Ten unapproved AI-assisted drafts illustrate uneven warming, sea breeze, water/carbon/nitrogen/oxygen cycles, human impacts, reaction evidence, balancing and combination reactions. Photorealistic-style scenery and objects are unverified. Processes are described rather than demonstrated; separate reviewed cycle-path diagrams and actual experimental sequences remain needed. The 1.2 AI ball-model geometry is not a verified molecule or the illustrated equation; the 1.3 materials are unidentified and reaction/heat are not shown. Do not treat any image as experimental protocol. Static illustrations do not follow sliders. Rejected 8.6–8.8 visuals remain to be replaced. Scientific and teacher review is deferred.

119 of 266 runtime spreads have draft images (127 JPEGs); 147 lack drafts. These are spread counts, not the user's separate 288 concepts. The candidate breakdown is unverified. Existing source teaching text is unchanged: 13.7 compresses bacterial nitrogen fixation and nitrification into a direct conversion to nitrate, and the draft distinguishes these steps; 1.3 describes combination reactions as usually releasing heat, while the draft notes that not all do. Both source points need later subject review.

Staging desktop/mobile targeted checks passed on all ten: default 3D, 2D, bilingual zoom, desktop image click, opposing-page text-call count, one canvas, sliders and 3D restore; 1.4 remains disabled. Main HTTP and fully extracted ZIP outcomes, archive integrity and prior-batch regression are in `qa/EARTH_REACTIONS_RESULT.txt`. Current index SHA-256 `c6e8a7479606c0098114d292155a748cd4cc1e893a7cf2d712381fcb433f984d`. ZIP hash is recorded outside ZIP. Full launch, accessibility, teacher/scientific review, cross-browser and real-device testing and deployment remain pending. 390px layout still clips the book, though zoom displays the image; DOM overlays may be omitted in canvas exports.

Sources: https://www.noaa.gov/jetstream/ocean/sea-breeze ; https://science.nasa.gov/kids/earth/what-is-the-water-cycle/ ; https://mynasadata.larc.nasa.gov/lesson-plans/nitrogen-cycle-game ; https://ncert.nic.in/textbook/pdf/jesc101.pdf . Backup `../../metaworld-backups/pre-earth133-reactions103-source.tar.gz` contains prior source and tracker status; restore, rebuild, repackage and retest.

## Historical build — Diversity 12.1–12.8 and Earth 13.1–13.2

Ten unapproved AI-assisted drafts illustrate biological classification, five-kingdom history, selected organisms, plant and animal groups, binomial nomenclature, taxonomic ranks, viruses, Earth systems and solar radiation. Manually added bilingual labels and selected schematics remain provisional. Organisms, apparatus and scenes are unverified; not all groups or dynamic processes are illustrated. The 13.2 prism scene does not actually demonstrate measured dispersion. User-rejected 8.6–8.8 visuals still require replacement. Source text is unchanged; Diversity 12.3 generalizes fungal nutrition and needs later review. These are not verified photographs, micrographs or 4K/8K assets. Static 2D drafts do not follow sliders.

109 of 266 runtime spreads have draft images (117 JPEGs); 157 spreads lack drafts. These are spread counts, not counts of the user's separate 288 individual concepts. The first-pass concept breakdown is provisional and is not a verified list of 288 concepts. Formal scientific and teacher approval is deferred. Full launch, cross-browser, accessibility and public deployment remain pending. 390px book layout still clips; zoom shows the whole image. DOM overlays may be omitted in canvas exports.

Targeted staging desktop/mobile checks passed 12.1–12.8 and 13.1–13.2 for default 3D, 2D, bilingual zoom, opposite-page text-call count, canvas, sliders and 3D restore; 13.3 remains disabled. Main HTTP, fully extracted offline ZIP and regression checks are reported separately in `qa/DIVERSITY_EARTH_RESULT.txt`. Rollback checkpoint before both batches: `../../metaworld-backups/pre-diversity121-128-source.tar.gz`; restore source and statuses, rebuild, repackage and retest. Main index SHA-256 `837272d40237124ae0aab3d42d604e509c810d25a1efa29a6ad8adeade17e996`. ZIP hash is recorded outside the ZIP to avoid self-reference.

Sources: https://ncert.nic.in/textbook/pdf/kebo102.pdf ; https://ncert.nic.in/textbook/pdf/kebo101.pdf ; https://ictv.global/report/chapter/pleolipoviridae/pleolipoviridae ; https://mynasadata.larc.nasa.gov/basic-page/energy-and-matter-cycles ; https://earth.gsfc.nasa.gov/climate/projects/solar-irradiance/about .

## Historical build — Reproduction 11.4–11.9

Six unapproved AI-assisted draft scenes: flower anatomy, pollination and fertilisation, germination and dispersal, reproductive systems, menstrual cycle and implantation, and reproductive health and contraception. Bilingual diagrams are schematic and do not depict complete male reproductive anatomy, placenta, cellular stages of double fertilisation or dispersal sequences. AI visuals are not observations, micrographs, verified anatomical references or contraceptive products. The stills do not follow sliders. Qualified medical, scientific and teacher reviews remain pending; rejected 8.6–8.8 replacements remain outstanding.

99 of 266 runtime spreads have draft images (107 JPEGs); 167 lack drafts. This is not the separate 288-concept count. Staging, main HTTP and fully extracted offline ZIP desktop/mobile targeted checks passed for all six: default 3D, 2D, bilingual zoom, desktop image click, opposite-page text-call count, one canvas, sliders and 3D restore. Next unbuilt section 12.1 remains disabled. Previous batch main regression passed; ZIP integrity and all 107 packaged image byte comparisons passed. Full launch, accessibility, scientific review and deployment remain pending. Existing mobile book clipping and DOM-overlay screenshot limitations remain.

Opposite-page source remains unchanged: 11.5 Hindi uses वर्तिका (style) where pollen lands on वर्तिकाग्र (stigma); 11.8 generalizes a 28-day timing despite variation and anovulatory cycles; 11.9 summarizes contraception mechanisms in a way that needs medical review. These observations are recorded for later review rather than changing teaching text without approval.

Sources: https://ncert.nic.in/textbook/pdf/iesc111.pdf ; https://ncert.nic.in/textbook/pdf/lebo101.pdf ; https://www.who.int/news-room/fact-sheets/detail/family-planning-contraception ; https://www.nhs.uk/conditions/periods/fertility-in-the-menstrual-cycle/ .

Main index SHA-256 `9f3a8d63cd40501ea9dc216682a6892b70b51f816787d8dfbecc5f2e4f191895`; original ZIP SHA-256 before subsequent storage deduplication `88bfe5965f87b86cbec0091451a986b4269c39b99c03bd9213759aa49554c114`. Rollback checkpoint `../../metaworld-backups/pre-repro114-119-source.tar.gz`; restore source and statuses, rebuild, repackage and retest.

## Historical build — Sound 10.8–10.10 and Reproduction 11.1–11.3

Six unapproved AI-generated draft scenes with provisional bilingual labels and schematic diagrams: sound speed in selected media, echo and reverberation, echolocation, yeast budding, three asexual processes and potato propagation. Scene material, organisms and apparatus are not verified measurements or micrographs; stills do not follow sliders. Not every concept has a separate visual. Teacher and scientific review is deferred; rejected 8.6–8.8 replacements remain outstanding. Source: https://ncert.nic.in/textbook/pdf/iesc110.pdf; https://ncert.nic.in/textbook/pdf/jesc107.pdf.

93 of 266 runtime spreads have draft images (101 JPEGs); 173 lack drafts. This is not the separate 288-concept count. Stage, main HTTP and extracted offline ZIP desktop/mobile targeted tests passed for all six: default 3D, 2D, bilingual zoom, desktop image click, left-page text-call count, one canvas, sliders and 3D restore. 11.4 remains disabled. Previous Sound 10.3–10.7 main regression passed; ZIP integrity and all 101 image byte comparisons passed. Full launch, accessibility, scientific review and deployment remain pending. Existing mobile book clipping and DOM-overlay screenshot limitations remain.

Source text is unchanged: 10.8 overgeneralizes sound speed ordering; the new illustration qualifies material and conditions. 11.3 says genetically identical without acknowledging mutation; the illustration states usually similar with possible mutations. These differences require later review, not an unapproved source-text edit.

Main index SHA-256 `b88da25cb077a41d47b8aded903a7105d012d2f259373bddcdbf0754eda72b61`; ZIP SHA-256 `097dd72ba7e46509743bab5a8f0b3cf1a1d104b12b959d80c1327ea3994d754e`. Rollback checkpoint `../../metaworld-backups/pre-sound108-repro113-source.tar.gz`; restore source and packaging tools, reset statuses, rebuild, repackage and retest.

## Historical build — Sound 10.3–10.7

Five new unapproved AI-generated apparatus illustrations with manually placed bilingual labels and schematic graphs: longitudinal waves, pressure-time graph, wavelength/frequency/period, amplitude and intensity, and wave speed. Plots are qualitative, not measurements; equipment and connections are unverified. Static images do not follow sliders. The 10.7 example uses assumed values. Scientific and teacher review remain pending; rejected 8.6–8.8 replacements remain outstanding. Reference: https://ncert.nic.in/textbook/pdf/iesc110.pdf.

87 of 266 runtime spreads have draft images (95 JPEGs); 179 lack drafts. These are not the user's separate 288-concept count. Staging desktop/mobile checks passed for the five drafts and 10.8 is disabled. Main HTTP and fully extracted ZIP passed the same desktop/mobile targeted tests for all five, including default 3D, 2D, bilingual zoom, 3D restore, sliders, one canvas and opposite-page text-call count; 10.8 disabled. ZIP integrity and all 95 asset byte comparisons passed. A prior 9.4–9.5 regression initially failed on its obsolete expectation that 10.3 be disabled; after updating that assertion to 10.8, desktop/mobile regression passed. Full launch, accessibility, scientific review and deployment remain pending. Existing mobile book clipping and DOM-overlay screenshot limitations remain.

Main index SHA-256 `5907fe320489e8e83ac3dfd6dd8d6f76a49db5114a38f3a08e0c7d14c85e8080`; ZIP SHA-256 `6971cc7f178fb0a0c7554adbe15237fd25c6d9a98ad8e64a8a2bfecb164896b5`. Rollback source checkpoint: `../../metaworld-backups/pre-sound103-107-source.tar.gz`; restore source and status metadata, rebuild, repackage and retest.

## Historical build — Atomic Foundations 9.6–9.9 and Sound 10.1–10.2

Main bundle SHA-256 `0086ad4366fb8d8eef77895be8ff52dcb7237cf5c1bb5a469ed060e1662dfdce`; ZIP SHA-256 `9b93683da8015a05facde54494405f4610c91bc0dfec66ef52621d6e590f4fb3`. 82 of 266 spread-level candidates (90 image files); 184 spreads without drafts. These are not counts of the user's separate 288 concepts. Six AI-generated drafts with manually anchored bilingual labels: NaCl ions and a schematic 2D lattice, ionic formulas MgCl2 and MgO, approximate 18 u molecular mass of H2O, approximate 58.5 u formula-unit mass of NaCl, tuning fork vibration, and bell-jar sound transmission. Mineral specimen identity/purity is unverified. Physical molecular models are conceptual, not molecular photographs. A still does not demonstrate vibration or evacuation. Bell-jar seal, power and hose connections are unverified; supports may transmit vibration. None of these static images follows sliders. Sources: https://ncert.nic.in/textbook/pdf/iesc109.pdf and https://ncert.nic.in/textbook/pdf/iesc110.pdf. Teacher/scientific review deferred; rejected 8.6–8.8 replacement remains outstanding.

Staging desktop/mobile passed default 3D, 2D, bilingual zoom, actual desktop image click, one canvas, opposite-page text-call count, sliders and 3D restore for all six. 10.3 remains disabled. Main HTTP and fully extracted offline file passed the same desktop/mobile checks for all six; the 9.4–9.5 main regression passed. ZIP integrity and all 90 packaged image byte comparisons passed. Full launch, scientific, teacher, cross-browser, screen-reader and real-device reviews remain pending; mobile book clipping and DOM-overlay canvas-export limitations remain. Public deployment is pending.

Rollback: `../../metaworld-backups/pre-foundations96-sound102-source.tar.gz`; restore source and packaging tools, reset these six statuses, rebuild, repackage and retest. Three older rollback archives were converted losslessly from gzip to xz with uncompressed stream checksums verified to reduce workspace storage; their documented paths were updated. Extract ZIP for independent use.

## Historical build — Element and compound molecules 9.4–9.5

Main bundle SHA-256 `7a2807ece3d54307f549748c34b0354b918bd914ffd175e068698a5e6a14a007`; ZIP SHA-256 `096efc65ae3d49d79e12f6ca9ac155c7658070abb23cf6bf73509eba6f2bff4b`. 76 of 266 spread-level candidates (84 image files); 190 spreads without drafts. These are not counts of the user's separate 288 concepts. AI-generated conceptual physical teaching props: O2 with two oxygen atoms and two rods for a double covalent bond; H2O with one oxygen, two hydrogens, two single bonds and an illustrative bent shape. Bilingual labels and pointers are manually placed. These are not photographs of molecules or to scale and do not follow sliders. Other elemental molecules (e.g. S8) and other compounds require further coverage. Source: https://ncert.nic.in/textbook/pdf/iesc109.pdf. Scientific/teacher review deferred; 8.6–8.8 rejected visual replacements remain outstanding.

Staging desktop/mobile checks passed default 3D, 2D, bilingual zoom caption, actual desktop image click, one canvas, opposite-page text-call count, sliders and 3D restore for both spreads; 9.6 remains disabled. Main HTTP and fully extracted offline file passed the same desktop/mobile checks for both spreads, and the main 9.3 regression passed. ZIP integrity and all 84 packaged image byte comparisons passed. Full launch, scientific, teacher, cross-browser, screen-reader and real-device reviews remain pending. Mobile book clipping and DOM-overlay canvas-export limitations remain. Public deployment is pending.

Offline package space optimisation: the original self-contained Cell review is unchanged; its packaged copy references the identical packaged JPEG assets instead of embedding them. Offline gallery loading and zoom passed. Rollback source: `../../metaworld-backups/pre-foundations-94-95-source.tar.gz`; restore source, reset 9.4/9.5 status, rebuild, repackage and retest. Extract ZIP for independent use.

## Historical build — Dalton atomic theory 9.3

Main bundle SHA-256 `079c0bfa73059d414b213a0463764ea762c4f28a492e2d99a5ca45d6aa760198`; ZIP SHA-256 `b68e3211a2582d448c1a3c01d6a1164ea8438a625ce8a44921fd6471cbb701e8`. 74 of 266 spread-level candidates (82 image files); 192 spreads without drafts. These are not counts of the user's separate 288 concepts. AI-generated solid-sphere teaching props with manually anchored bilingual labels and historic Dalton postulates. Modern corrections explicitly say atoms contain smaller particles and isotopes of the same element can have different masses. Props are not real atoms, colors do not identify elements, and the still does not follow sliders. Sources: https://ncert.nic.in/textbook/pdf/iesc109.pdf and https://ncert.nic.in/textbook/pdf/kech101.pdf. Scientific/teacher review deferred; 8.6–8.8 rejected visual replacements remain outstanding.

Staging desktop/mobile checks passed default 3D, 2D, bilingual zoom caption, actual desktop image click, one canvas, opposite-page text-call count, sliders and 3D restore; 9.4 remains disabled. Main HTTP and fully extracted offline file passed the same desktop/mobile checks, and the main 9.2 regression passed. ZIP integrity and all 82 packaged image byte comparisons passed. Full launch, scientific, teacher, cross-browser, screen-reader and real-device reviews remain pending. Mobile book clipping and DOM-overlay canvas-export limitations remain. Public deployment is pending.

Rollback source: `../../metaworld-backups/pre-foundations-93-source.tar.gz`; restore source, reset 9.3 status, rebuild, repackage and retest. Main asset files are persistent; run `python3 tools/sync_2d_assets.py` after rendering and before staging; packaging syncs automatically. Extract ZIP for independent use.

## Historical build — Constant proportions 9.2

Main bundle SHA-256 `5f856e6884371898336cc16699d3028f58bf5fbb37e2e1c4bcc91bebc55af4f5`; ZIP SHA-256 `c1cc9e880d51a8e1690868c90ddee93511b6c05125121415454c5092ba425880`. 73 of 266 spread-level candidates (81 image files); 193 spreads without drafts. These are not counts of the user's separate 288 concepts. AI-generated illustrative water sample, manually drawn H2O schematic, bilingual labels, mass bar graph and worked example. Rounded atomic masses give H:O mass ratio approximately 1:8; 18 g of water has approximately 2 g H and 16 g O. Isotopic composition can cause small deviations. The static illustration is not a molecular photograph or measured sample and does not follow sliders. Source: https://ncert.nic.in/textbook/pdf/kech101.pdf. Existing chapter text says 1:8 without qualification; it was not altered. Scientific and teacher reviews deferred; 8.6–8.8 rejected visual replacements remain outstanding.

Staging desktop/mobile checks passed default 3D, 2D, bilingual zoom caption, actual desktop image click, one canvas, opposite-page text-call count, sliders and 3D restore; 9.3 remains disabled. Main HTTP and fully extracted offline file passed the same desktop/mobile checks, and the main 9.1 regression passed. ZIP integrity and all 81 packaged image byte comparisons passed. Full launch, scientific, teacher, cross-browser, screen-reader and real-device reviews remain pending. Mobile book clipping and DOM-overlay canvas-export limitations remain. Public deployment is pending.

Rollback source: `../../metaworld-backups/pre-foundations-92-source.tar.gz`; restore source, reset 9.2 status, rebuild, repackage and retest. Main asset files are persistent; run `python3 tools/sync_2d_assets.py` after rendering and before staging; packaging syncs automatically. Extract ZIP for independent use.

## Historical build — Conservation of mass 9.1

Main bundle SHA-256 `6f1df234771fc7b5519a902fae67ea91ae7624800df6c344abd960c2de475cb6`; ZIP SHA-256 `dd28923d986beefa46206387a8402286c8cb75d1b3dd5a226172ecd81f51b3c1`. 72 of 266 spread-level candidates (80 image files); 194 spreads without drafts. These are not counts of the user's separate 288 concepts. An AI-generated conceptual closed flask and balance carries bilingual anchored labels and a worked NCERT example: 4.00 g CaCO3 + 2.92 g HCl = 4.44 g CaCl2 + 0.72 g H2O + 1.76 g CO2 = 6.92 g. The 6.92 g excludes the vessel and any solvent and is not a measured balance reading or instructions for an experiment. The static image does not follow the sliders. Source: https://ncert.nic.in/textbook/pdf/iesc109.pdf. Scientific and teacher reviews are deferred; 8.6–8.8 rejected visual replacements remain outstanding.

Staging desktop/mobile checks passed default 3D, 2D, bilingual zoom caption, actual desktop image click, one canvas, opposite-page text-call count, sliders (existing 0.09 quantization) and 3D restore; 9.2 remains disabled. Main HTTP and fully extracted offline file passed the same desktop/mobile checks, and the main 8.12 regression passed. ZIP integrity and all 80 packaged image byte comparisons passed. Full launch, scientific, teacher, cross-browser, screen-reader and real-device reviews remain pending. Mobile book clipping and DOM-overlay canvas-export limitations remain. Public deployment is pending.

Rollback source: `../../metaworld-backups/pre-foundations-91-source.tar.gz`; restore source, reset 9.1 status, rebuild, repackage and retest. Main asset files are persistent; run `python3 tools/sync_2d_assets.py` after rendering and before staging; packaging syncs automatically. Extract ZIP for independent use.

## Historical build — Formulae 8.12

Main bundle SHA-256 `6d30fb674829e3abc347729400ec88da55e6c2d1716248a9408267555670f07f`; ZIP SHA-256 `f0c983f468a96c4abde94cff8887ad26af931589cf3927d71f0815afbe11e4de`. 71 of 266 spread-level candidates (79 image files); 195 spreads without drafts. These do not represent the user's separate 288 concepts. A single AI-generated illustrative salt-crystal scene contains a bilingual MgCl2 worked example: magnesium valency 2, chloride valency 1, simplest ion ratio 1:2 and charge balance. Crystal identity and purity are not verified. Static image; does not follow sliders or cover all formula cases. Source: https://ncert.nic.in/textbook/pdf/iesc109.pdf and https://ncert.nic.in/textbook/pdf/jesc103.pdf. Scientific and teacher review remain pending, per user deferment; 8.6–8.8 rejected visual replacements remain outstanding.

Staging desktop/mobile checks passed default 3D, 2D, bilingual zoom caption, actual desktop image click, one canvas, opposite-page text-call count, slider and 3D restore. 9.1 is disabled. Main HTTP and fully extracted offline file passed the same desktop/mobile checks, as did the main 8.11 regression. ZIP integrity and all 79 packaged image byte comparisons passed. Full launch, scientific, teacher, cross-browser, screen-reader and real-device reviews remain pending. Mobile book clipping and DOM-overlay canvas-export limitations remain. Public deployment is pending.

Rollback source: `../../metaworld-backups/pre-atom-812-source.tar.gz`; restore source, reset 8.12 status, rebuild, repackage and retest. Main local asset files are persistent; run `python3 tools/sync_2d_assets.py` after rendering and before staging, then package. The standalone `publish/` folder's asset link is non-persistent; extract ZIP for independent use.

## Historical build — Element symbols 8.11

Main bundle SHA-256 `bb75cc3c204ad151c193c323747055576e2621fc3897a6793a35b1289d3b5fb9`; ZIP SHA-256 `66fa9a5e0409ad8848efa803dcb6fef35a75c145cbd9160b6a0165ea52bb79b6`. 70 of 266 spread-level candidates (78 image files); 196 spreads without drafts. These are not counts of the user's separate 288 concepts. 8.11 is an AI-generated illustration of copper, iron and gold samples labeled Cu, Fe and Au, with Latin origins and a bilingual capitalization rule; purity is unverified. It is static, not slider-driven and does not cover all symbols or other linguistic origins. Subject, label and teacher review remain pending. NCERT: https://ncert.nic.in/textbook/pdf/iesc108.pdf. By user authorization, the English/Hindi source and generated quiz explanation no longer claim all symbols derive from English or Latin. Existing 8.6–8.8 visuals remain user-rejected and await replacement.

Staging desktop/mobile checks passed corrected wording, default 3D, 2D, bilingual zoom caption, one canvas, opposite-page text-call count, slider and 3D restore; 8.12 is disabled. Main HTTP 8080 and fully extracted offline file URL passed the same desktop/mobile checks. A desktop pointer click on the 8.11 image opened zoom; the 8.9 desktop/mobile regression passed. ZIP integrity passed. Full launch, scientific, teacher, cross-browser, screen-reader and real-device reviews remain pending. Mobile book clipping and DOM-overlay canvas-export limitations remain. Public deployment is pending.

Main local asset paths now contain real regular files rather than snapshot-fragile symlinks; staging HTTP server `serve_staging.py` resolves `/assets/` from those main files. Run `python3 tools/sync_2d_assets.py` after generating new canonical images and before staging; packaging also runs it. The standalone `publish/` folder depends on a non-persistent assets link: use the fully extracted ZIP for an independent publish copy. Archived QA libraries can be restored with `sh qa/restore_pwlib.sh`. Rollback source: `../../metaworld-backups/pre-atom-811-source.tar.xz`; restore source, reset 8.11 status, rebuild, repackage and retest.

## Historical build — Valency 8.10

Current local main and publish index SHA-256 `569a0517c45efa04dc7a73d59c8d90a072e9fb5ab689de932265f1ddcbc6d4a0`; ZIP SHA-256 `b4c98d0f468c9446b077f95568851ee95b1e0765511b60f3b435d1ceb0f1a573`. Integrated: 69 of 266 spread-level candidates, 77 image files; 197 spreads remain without generated drafts. These are not counts of the user's separate 288 concepts. 3D remains default; 8.11 is the next unbuilt Atomic Structure spread.

8.10 has two unapproved AI-generated conceptual physical teaching-prop images: methane with one carbon and four hydrogen atoms/bonds (carbon valency 4, hydrogen 1); and water with one oxygen and two hydrogen atoms/bonds (oxygen valency 2, hydrogen 1). The bilingual labels and anchors are manually placed but require science and teacher review, including physical geometry; these are neither real molecular photographs nor comprehensive coverage. Ionic bonding examples, zero valency and other cases still need additional teaching. Images are static and do not follow sliders. Source: NCERT https://ncert.nic.in/textbook/pdf/iesc108.pdf and https://ncert.nic.in/textbook/pdf/jesc104.pdf . Earlier 8.6–8.8 board-style drafts have **not** been replaced after user dissatisfaction. Existing chapter sliders still allow fractional atomic numbers and neutron counts; the shell readout rounds p, while atomic/electron/mass readouts may remain fractional.

Staging, main HTTP 8080 and extracted ZIP/file URL passed desktop/mobile 8.10 both image views, bilingual zoom captions, cycling, one canvas, opposite-page text-call count, slider and 3D restore. The main and extracted-package solo tests exited 0; 8.11 remains disabled. Main 8.9 desktop/mobile regression exited 0, and the actual 8.10 image mouse-click opened zoom. One long test wrapper timed out during browser cleanup after printing its checks; a solo retry crashed while an orphan browser consumed memory. Only those QA browser processes were terminated, then the solo main and offline checks passed normally. ZIP integrity passed. No full launch, all-spread, cross-browser, device/GPU, screen-reader, scientific or teacher approval; mobile book clipping and DOM-overlay canvas-export limitations remain. Public deployment pending.

Rollback source: `../../metaworld-backups/pre-atom-810-source.tar.gz`; restore source, reset 8.10 status, rebuild, repackage and retest. Earlier sections below are historical.

## Current build — Isotopes and isobars 8.9

Current local main and publish index SHA-256 `06aebab1cd513203c35e299eaa7ca3301d2addd37bbdb64129c69507c9c1fd03`; ZIP SHA-256 `bfbac73d0b6068a0b6b661ea617974242e72887fb2d17152fdcfaf2518d92f65`. Integrated: 68 of 266 spread-level candidates, 75 image files; 198 spreads remain without generated drafts. These are not counts of the user's separate 288 concepts. 3D remains the default; 8.10 is the next unbuilt Atomic Structure spread.

8.9 presents conceptual static C-12, C-14 and N-14 nucleus models using a blurred AI-generated laboratory backdrop and programmatically generated red proton and blue neutron spheres. The generator asserts the counts are respectively 6/6, 6/8 and 7/7 protons/neutrons. Bilingual model labels and isotope/isobar comparisons are anchored; review remains pending. These are stylized models, not actual photographs of nuclei, and do not change with the sliders or cover isotope applications. Source: NCERT https://ncert.nic.in/textbook/pdf/iesc108.pdf . The earlier 8.6–8.8 board-style drafts have **not** been replaced after user dissatisfaction. Existing 8.9 source text implying C-12 and C-14 are used in dating and medicine needs teacher clarification; it was not modified. Existing chapter sliders still allow fractional atomic numbers and neutron counts; the shell readout rounds p, while atomic/electron/mass readouts may remain fractional.

Staging, main HTTP 8080 and extracted ZIP/file URL passed desktop/mobile 8.9 zoom, one canvas, opposite-page text-call count, slider and 3D restore; desktop actual image click opened zoom; 8.10 remains disabled. Staging/main 8.8 desktop/mobile regression passed. ZIP integrity passed. No full launch, all-spread, cross-browser, device/GPU, screen-reader, scientific or teacher approval; mobile book clipping and DOM-overlay canvas-export limitations remain. Public deployment pending.

Rollback source: `../../metaworld-backups/pre-atom-89-source.tar.gz`; restore source, reset 8.9 status, rebuild, repackage and retest. Earlier sections below are historical.

## Current build — Atomic and mass number 8.8

Current local main and publish index SHA-256 `b21bac1e6c8ff86a135d8fe89391a41650dcdef7e091e345855cbed8ba56f07c`; ZIP SHA-256 `654aa8c5dc81874f4201d0bdb3904cf1af80cdc1adea47155322322901fe16f8`. Integrated: 67 of 266 spread-level candidates, 74 image files; 199 spreads remain without generated drafts. These are not counts of the user's separate 288 concepts. 3D remains the default; 8.9 is the next unbuilt Atomic Structure spread.

8.8 presents a conceptual static sodium-23 example over an AI-generated laboratory background. It depicts 11 orange protons and 12 blue neutrons in the nucleus, with bilingual anchored labels for mass number A=23 and atomic number Z=11. A neutral atom's 11 electrons are mentioned but not depicted; the schematic nucleus is not to scale, not a scientific photograph and does not follow the sliders. The image, interpretation and labels require subject and teacher review. Source: NCERT https://ncert.nic.in/textbook/pdf/iesc108.pdf . Existing opposite-side 8.8 text and interactions were not changed. A generated practice prompt discusses isotopes rather than directly testing Z and A and may need curriculum review. Existing chapter sliders still allow fractional atomic numbers and neutron counts; the shell readout rounds p, while atomic/electron/mass readouts may remain fractional.

Staging, main HTTP 8080 and extracted ZIP/file URL passed desktop/mobile 8.8 2D, bilingual zoom, one canvas, opposite-page text-call count, formula evaluation, slider and 3D restore; 8.9 remains disabled. Main and staging 8.6 desktop/mobile regression passed, and an actual mouse click on 8.8 opened zoom. An old 8.6 test initially failed because it expected 8.8 to remain disabled; the stale expectation was updated to 8.9 and the test passed. ZIP integrity passed. No full launch, all-spread, cross-browser, device/GPU, screen-reader, scientific or teacher approval; mobile book clipping and DOM-overlay canvas-export limitations remain. Public deployment pending.

Rollback source: `../../metaworld-backups/pre-atom-88-source.tar.gz`; restore source, reset 8.8 status, rebuild, repackage and retest. Earlier sections below are historical.

## Current build — Bohr model 8.6

Current local main and publish index SHA-256 `bcad9cbaca6c40cad72537806279fbab71322ecdb1e0121954a3542b3817d779`; ZIP SHA-256 `36597f66c269af5d0c38b67ec4bee435d132777a088b5c6a76af9589dd9c9b8e`. Integrated: 66 of 266 spread-level candidates, 73 image files; 200 spreads remain without a generated draft. These are not counts of the user's separate 288 concepts. 3D remains the default; 8.8 is the next unbuilt Atomic Structure spread.

The 8.6 image is a historical Bohr schematic of ground-state hydrogen over an AI-generated laboratory background: one electron in K, higher depicted levels empty. It has provisional bilingual anchored labels for the electron and K/L/M/N levels. This is not a photo or a literal modern electron path, is not to scale, and does not show absorption/emission transitions. It is a fixed example and does not follow the atomic-number slider; this limitation is explained in the bilingual zoom caption and alt text. Scientific/teacher review remains pending. Source: NCERT https://ncert.nic.in/textbook/pdf/iesc108.pdf . See `../../eduverse_2d_assets/ROLLOUT_STATUS.csv` and the first-pass concept tracker for remaining content gaps.

Targeted staging, HTTP 8080 and extracted ZIP/file URL passed desktop/mobile 8.6 2D, zoom, opposite text-call count, slider readout and 3D restore; 8.8 remains disabled. Staging and main 8.7 desktop/mobile tests and Z=1–18 shell counts passed. Actual mouse clicks on 8.6, 8.7 and Cell raster images opened zoom on 8080; Class X 3D, Hindi precision SVG and Cell raster zoom regression passed on retry. The earlier run of the last regression timed out on Playwright's element-stability check for the Cell raster image; a direct pointer click and retry passed, but the intermittent stability issue remains noted. No full current-hash launch, all-spread, accessibility, cross-browser/real-device/GPU, scientific or teacher review. Mobile book clipping and DOM-overlay canvas-export limitations remain. Existing chapter sliders allow fractional atomic numbers; the shell-count readout rounds p, while displayed atomic number, electron count and mass number may remain fractional. Public deployment pending.

Rollback source: `../../metaworld-backups/pre-bohr-86-source.tar.gz`; restore source, reset 8.6 status, rebuild, repackage and retest. Earlier sections below are historical.

## Current build — Electron distribution 8.7

Current local main and publish index SHA-256 `a049d02063aa74a99bcc4d77826aa132d0108781bd3334744843fd083d897773`; ZIP SHA-256 `81e96e4b1c8e33200c946514c689b1abaf32b8686d192b51c251fd5d4bb39773`. Integrated: 65 of 266 spread-level candidates, 72 image files; 201 spreads have no generated draft. These are not counts of the user's separate 288 concepts. 8.6 remains unbuilt by request; 3D remains the default.

8.7 is a schematic Argon example (neutral Z=18, electron distribution 2, 8, 8) with manually placed bilingual shell anchors over an AI-generated laboratory backdrop. It is not a photo of an atom or literal electron orbits, and does not cover every distribution among the first 18 elements. Both the image and anchors require subject and teacher review. General shell capacity is 2n²; M has a capacity of 18, although for neutral atoms up to Z=18 the M shell has at most eight electrons. Source: NCERT https://ncert.nic.in/textbook/pdf/iesc108.pdf .

With user approval, corrected the misleading bilingual 8.7 source explanation and both affected atom-pack quiz rationales, and replaced the shared shell-count expression with `1+(round(p)>2)+(round(p)>10)` for Z=1–18. These changes are recorded in `authoring/syllabus_ix.txt`, the compiler output and generated pack. **Existing sliders still accept fractional p and q; the shell readout rounds p, while displayed atomic numbers, electron counts and mass numbers can remain fractional. This is a known science/interaction issue, not corrected in this batch.** The audit's historic `runtime_inventory.json` reflects its older capture.

Staging, main HTTP 8080 and extracted ZIP/file URL: desktop/mobile 8.7 image, bilingual zoom caption, 3D restore and all 18 occupied-shell counts passed. Main shared chapter samples 8.1, 8.5, 8.6, 8.7, 8.8 and 8.12 passed 3D readiness, controls and shell readouts; 8.5 previous-draft regression passed. Staging EN/HI/both text audit reported zero text overflow, truncation or overlaps for 8.7. Compiler and pack generator produced matching changed artefacts in an isolated verification tree; ZIP integrity passed. These are targeted tests, not full launch, multi-browser, accessibility, device/GPU, scientific or teacher approval. Mobile book clipping and DOM-overlay canvas-export limitations remain; public deployment pending.

Source rollback checkpoint: `../../metaworld-backups/pre-atom-87-source.tar.gz`; restore source/authoring/pack/QA files together, reset 8.7 status, rebuild and retest. Earlier build sections are historical.

## Current build — Rutherford 8.5

Current local main and publish index SHA-256: `66e639a6be12d6d05b8400fe861d57d9cd7b41bbc577178f2ccff5dc7d10ab4c`. ZIP SHA-256: `87b10a93f414b496a6f1841eeb630f5be66ee566064dcfe00bb1af521fbb83f5`. There are 64/266 spread-level AI draft candidates (71 image files), 202 spreads remain without a generated draft. These are not counts of verified concepts in the user's separate 288-concept request. Default is 3D.

8.5 is a conceptual apparatus reconstruction, not the historical apparatus. Three manually anchored bilingual labels identify the conceptual alpha source, gold foil and detector; their accuracy and the reconstruction's vacuum/detector geometry require scientific and teacher review. The still does not illustrate scattering paths or frequency. The alt text and zoom caption give bilingual context; these remain unapproved. Most other drafts still lack anchored bilingual labels. The original unannotated image and reproducible annotation script are retained separately. See `MODULAR_ROLLOUT_PLAN.md` for intended specialist roles and source. Sprout itself was not executed because Bun and model-provider credentials were absent; no subagents were run.

Targeted desktop and mobile tests passed on actual port 8080 and extracted ZIP/file URL for 8.5 2D/zoom, bilingual caution, opposite-page text-call count, one canvas, 3D restoration, and disabled 8.6. Main mobile 8.1–8.4 zoom/3D and Class X 3D, Hindi vector, Cell image zoom regressions passed on this build. Full launch, all-spread, cross-browser, real-device/GPU, screen-reader, scientific and teacher review remain pending; the 390px book still clips, though zoom displays the image. DOM raster overlays may be omitted in canvas exports. Public deployment has not been performed. Source rollback checkpoint: `../../metaworld-backups/pre-rutherford-85-source.tar.gz`; restore app source, reset 8.5 integration flag, remove its mapping via source restore, rebuild and retest. Earlier build sections are historical.

## Current build — Atomic Structure 8.1–8.4

Current local main and publish index SHA-256: `5d5794bd49be4ef4ce8b5ff6b756de5f841cb5a58fcfd86ced0a347462d60435`. ZIP SHA-256: `296a3932140193c11f259d00268ecb584cfd33b35c8d7f3b5f84664f2aa429bf`. The app contains 63 of 266 spread-level AI draft candidates (70 files), with 203 spreads not yet generated. A spread candidate is not an approved concept or proof of full coverage. The 288-concept inventory is not yet verified. Default remains 3D.

The first Atomic Structure set contains sections 8.1–8.4. Zoom image descriptions include English/Hindi contextual cautions, but **part labels are not anchored** and scientific/teacher review is pending. 8.2 is a generic conceptual discharge tube, not the exact Thomson experiment, and the image does not itself demonstrate charge or deflection. 8.4 depicts a superseded historical model. 8.3 colors and counts are not a verified particle key. Section 8.7 was not changed; a possible source-text shell-capacity issue is recorded for subject review before that section is illustrated.

Targeted tests passed on actual HTTP 8080 and on the fully extracted ZIP via file URL: each 8.1–8.4 image, zoom, opposing page text-call count, one canvas and 3D restore; 8.5 remains disabled. Mobile 390px bilingual contextual zoom and return to 3D passed for all four. Representative main regressions passed on this hash: Class X 3D zoom, Hindi precision vector zoom, Cell draft zoom, and Work/Energy 7.8–7.9 image cycling and 3D restore. A concurrent regression run crashed the browser; rerunning it alone passed. This is not a full launch, all-spread, multi-browser, real-device, screen-reader, scientific or teacher review. The 390px book itself still clips, though zoom displays the image. DOM raster overlays may be omitted from canvas exports. Public deployment is pending.

Rollback source checkpoint: `../../metaworld-backups/pre-atomic-first-set-source.tar.gz`; restore source and packaging script, remove atomic symlink and reset integration flags, rebuild, repackage and retest. Earlier sections below are historical unless explicitly described as known limitations.

**Local app:** `/home/user/metaworld/index.html`, preview on port 8080. Root and `publish/index.html` SHA-256: `f7ca4c3afbecdfc5f69e0f00ebcb1aa7d9af3275dc4dc870c991e73285f19db2`. Offline archive `eduverse-publish.zip` contains the index plus local assets; extract the full archive. Asset folders in the workspace use relative links to the canonical `/home/user/eduverse_2d_assets` folders; the ZIP contains regular files.

**Coverage:** 57 of 266 audited spreads have 59 unapproved AI illustrations integrated into an opt-in 2D preview: Cell 11, Tissues 11, Motion 9, Mixtures 10, Forces 9, Work/Energy 7. An additional Work/Energy 7.8 draft was rejected; the other 208 spreads have no draft. 3D remains the default; unavailable 2D options are disabled. The user clarified 288 refers to concepts within spreads. `../../eduverse_topic_audit/CONCEPT_TRACKER_FIRST_PASS.csv` keeps all 266 spread keys but its candidate breakdown is not a verified 288-topic list. Do not count an image as full coverage of a multi-concept topic.

These are AI conceptual illustrations, not verified scientific photographs/micrographs. Accuracy, complete coverage, anchored bilingual labels and teacher sign-off remain pending. The app labels them AI drafts. Several scenes omit essential concepts; some may contain generated text. `../../eduverse_2d_assets/DRAFT_MANIFEST.json` and `ROLLOUT_STATUS.csv` record per-topic gaps.

**Operation:** In an integrated spread, choose `2D` in the page bar. In Cell, this now shows the AI draft directly; the separate `AI draft` button lets the user return to the earlier vector candidate. Click the image or `Zoom` to enlarge; `3D` restores the model. In unsupported views the old scene/diagram can remain visible. Missing image handling restores 3D for non-Cell drafts and the vector fallback for Cell.

**Tests on current bundle:** six representative integrated chapter samples: 2D, image zoom, escape, 3D restoration, one canvas and unsupported 7.8 disabled passed over HTTP 8080 and extracted offline file. All 57 mappings and 59 JPEG HTTP paths were checked. Existing 3D and Hindi precision zoom checks passed. Architecture, state, engines, chapter binding/picking, O3 and projector checks passed. 73 biology spreads passed 3D audits using fresh browser per chapter (`qa/raster_biology_isolated_result.json`). The legacy single-browser biology sweep failed twice with uninitialised page `material`, and failed similarly on the pre-integration backup; root cause remains open. These targeted checks are not a full launch, accessibility, all-modes, scientific or teacher review.

**Known limitations:** narrow 390px mobile viewport clips part of the book/image; Zoom displays the full image. The overlay is DOM-based and may be omitted by canvas screenshots/exports. A previous long repeated-spread test experienced a browser crash. Full multi-browser, real device/GPU, screen-reader, all-spread and subject review are pending. Public deployment has not been performed.

**Rollback:** `/home/user/metaworld-backups/pre-raster-2d-20261112T175316Z.tar.xz` contains the prior app source, `index.html`, publish index, headers and packaging script. Restore all files in the archive together; also remove new `assets/`/publish asset link as appropriate, then verify byte hashes and retest.

## Work & Energy set update

Current main SHA-256 is now `24ad54562403e698969335994b51a67201feaf2e9a92151e7835c0d12d7fe645`. The previous coverage counts above are historical: 59 / 266 spreads have candidates (66 files); 207 have none. The previously rejected 7.8 image is archived, and a replacement lever draft is shown. Section 7.9 has six selectable conceptual views: first-, second-, third-class lever, fixed pulley, movable pulley and inclined plane. The earlier second-class image had generated weight text; it was replaced by an unmarked revision. All images and the explanatory headings are unreviewed; physical accuracy, full concept coverage, anchored bilingual part labels and teacher signoff remain pending.

Main local HTTP and stage desktop tests passed 7.8 and all six 7.9 views, image zoom and 3D restore; mobile 390px and extracted ZIP file tests passed all six views in the zoom dialog with bilingual headings, plus close and 3D. Keyboard Tab/Shift-Tab and focus restoration passed for the multiple-image zoom. Class X 3D and Hindi precision zoom regression passed. The 390px book itself still clips; the new zoom cycle control makes all six views reachable there. The 73-biology-spread isolated result above belongs to the preceding hash, not this one. Full current-hash regression remains pending. See `../../eduverse_2d_assets/ROLLOUT_STATUS.csv` and `../../eduverse_topic_audit/CONCEPT_TRACKER_FIRST_PASS.csv`.

The preceding source can be restored from `/home/user/metaworld-backups/pre-work-energy-set-20261112T183319Z.tar.gz`; rebuild and repackage and validate before using the restored app.
 using the restored app.


## 2026-12-20 — Class IX Mixtures Chapter 5 extension (sections 5.21–5.24)

The bilingual syllabus and chapter pack now include four additional spreads, bringing the catalogue to **375 searchable spreads** and `c9_mixtures` to **24 sections**. The extension reuses the existing NCERT-aligned Chapter 5 source reference (`iesc105.pdf`) and adds concentration in health/laboratory contexts, a solubility-curve example, crystallisation and paper chromatography. The solubility graph shows only the two stated compound-B example values (241 g / 100 g water at 40 °C; 287 g / 100 g water at 60 °C); it intentionally does not interpolate a continuous curve.

Four native lossless WebP illustrations are integrated at **1672×941** for 5.21, 5.23 and 5.24, plus a **1376×768** deterministic SVG-derived graph for 5.22. Their labels, studies, hash-locked pixel provenance and no-upscale metadata are in the active visual registers and candidate batch. The images are original educational illustrations, **not medical-grade imagery, clinical documentation, validated diagnostic results or treatment instructions**. Clinical-looking elements are explicitly context-only. Human scientific/teacher approval remains pending; owner approval is pending for these four newly added plates.

At the Chapter 5 extension checkpoint, the reader had 455 plates across 375 plated sections, with 2,084 bilingual labels and 11 pre-labelled plates. The later Chapter 6 integration now reports **458 plates across 379 plated sections in 33 chapters**, **612 placements**, **2,093 bilingual anchored labels** and **11 pre-labelled plates**. The current build passes at **7,881,814 / 7,900,000 bytes**, with zero external references; publish/archive regression passes. Native-detail QA passes 83 registered original candidates using the project virtual environment; browser-only checks are skipped because Playwright is not installed. The three same-name Chapter 6 Drive PDFs were downloaded and verified byte-identical (SHA-256 `29b329c7508ffa12ef5114ebe0c9f5602414981aacb7075de37a7869c12351b9`). “Medical-level” was not defined; accordingly no medical-grade claim is made.

### 2026-12-20 — Chapter 6 complete-source review and expansion

Chapter 6 has **23 bilingual spreads (§§6.1–6.23)**: nine core concept spreads, four explicitly marked extensions (§§6.10–6.13), and ten source-aligned deep-dive spreads (§§6.14–6.23) covering spring-balance method, the coin/rubber-band and spring-balance friction investigations, Galileo and graph reading, cart/pulley second-law investigations, weight and newton, worked force/graph problems, impact duration, third-law demonstrations, systems, and chapter review. The pack has **28 distinct bilingual MCQs** and six supplemental model blocks. The complete 22-page PDF chapter (printed pp. 94–115) was reviewed. Three Drive files with the same name were downloaded and verified byte-identical at 7,413,450 bytes (SHA-256 `29b329c7508ffa12ef5114ebe0c9f5602414981aacb7075de37a7869c12351b9`). See `docs/CHAPTER6_SOURCE_COVERAGE.md` for the full source map and limitations.

The three new Chapter 6 illustrations remain lossless WebP at **1672×941 pixels**. This is an honest file-size statement, not a print-resolution or whole-chapter coverage claim. Generated visual assets are not thereby scientifically validated, teacher-approved, owner-approved or rights-cleared; human review remains pending.

Three original, unlabelled AI teaching scenes (mass/inertia carts, walking grip, and a cart interaction) were already registered as native **1672 × 941** lossless VP8L candidate assets, with bilingual external callouts and section-scoped readings. Technical detail measurements are **228 / 299.2 / 50.9**, **230 / 190.4 / 85.0**, and **141 / 578.6 / 67.6** (informative tiles / Laplacian median / P25); each exceeds its declared candidate gate. They are qualitative illustrations, not experimental data.

### 2026-12-20 — Chapter 6 batch-002 visual placement

Ten additional native **1672 × 941** PNG sources were converted without resizing/upscaling to lossless VP8L WebP and registered with source hashes, decoded-pixel hashes, bilingual callouts/studies, and per-image detail gates. Each is mapped to exactly one source-matched reader spread: spring balance (§6.14), friction test (§6.15), Galileo/inertia track (§6.16), cart-pulley test (§6.17), weight/barbell (§6.18), velocity-time car graph (§6.19), catching/impulse (§6.20), joined spring balances (§6.21), connected system carts (§6.22), and force-diagram review (§6.23). Existing §6.8, §6.10, and §6.13 placements were preserved. The candidate-to-section map is checked by both syllabus smoke tests and the visual quality guard; archive regression confirms the plates are packaged and served. Detail metrics and hashes are in `authoring/c9_forces_batch_002_ai.json`; labels/readings are in `authoring/c9_forces_batch_002_annotations.json`.

The ten images are genuinely **1672 × 941 pixels** (not 4K/8K); no enlargement or synthetic upscaling was used. Technical detail QA passes for all **93** registered candidates. These images are teaching illustrations, not measured results or human-reviewed scientific evidence; scientific/teacher and owner approval remain **PENDING**, and distribution clearance is not certified. The active inventory is now **468 plates across 389 plated sections in 33 chapters**, **622 placements**, and **2,125 bilingual anchored labels**. Owner approval is **385 approved / 83 pending**; teacher approval remains pending for all plates. Build payload: **7,895,292 / 7,900,000 bytes**, zero external references; publish ZIP SHA-256 `f5778a3d875f8b33791bd130b4aa020dc1aa5e07beb71459258cf8cde8bed7f8`. Full `npm run qa` and publish archive regression pass. Browser-dependent tests remain skipped because Playwright is not installed.
