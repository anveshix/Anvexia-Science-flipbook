# Plate technical QA and approval register

All **443** active reader plates pass technical verification across **345 sections** in **33 chapters**, with **2021** anchored bilingual labels and **443** provenance records.

Owner approval is retained for **407 byte-identical** previously approved plates. **36 newly added native Tissues plates are PENDING owner approval**; regenerating this report does not approve them.

## Independent review tracks

- **Technical QA:** file decode, native dimensions/metadata, unique hash, active section mapping, bilingual labels in each plate's own label space, and provenance.
- **Native pixel-overlay QA:** all 36 canonical Tissues plates and 175 anchors were checked against their pixels; this is still technical review, not teacher sign-off.
- **Teacher/subject approval:** PENDING for all 443 plates; technical or owner approval has never certified scientific or medical review.
- **Distribution clearance:** REQUIRED from the owner for the 36 native Tissues plates derived from Hariom/Litmus material. A code licence is not an image licence.
- **Retirements:** 7 byte-preserved files remain on disk for audit but are not active reader plates and are not counted as approved.

## Automated checks

| Check | Result |
| --- | --- |
| `decodeAndDimensions` | PASS — 443 plates match plateMeta |
| `uniqueContent` | PASS — 443 unique active SHA-256; 7 retired excluded |
| `sectionMapping` | PASS — 33 chapters / 345 sections |
| `bilingualLabels` | PASS — 2021 labels, all with Devanagari Hindi |
| `labelGeometry` | PASS — all anchors/chips inside each plate's independent label space |
| `provenance` | PASS — 443 active credits recorded in CREDITS.md |
| `noLineArtFallback` | PASS — only active rx/ WebP, PNG and JPEG plates mapped |

## Summary

- Active plates: 443 (all unique SHA-256)
- Formats: jpeg: 20, png: 16, webp: 407
- Owner approval: 407 retained / 36 pending
- Bytes (active plates): 58,039,503
- Distinct native dimensions: 1000x1500 × 2, 1041x494 × 1, 1087x397 × 1, 1090x581 × 1, 1094x232 × 1, 1101x772 × 1, 1181x801 × 1, 1217x295 × 1, 1256x1500 × 1, 1258x698 × 75, 1294x1500 × 1, 1321x1500 × 1, 1337x261 × 1, 1376x768 × 84, 1408x768 × 248, 1500x1000 × 5, 1500x1074 × 1, 1500x1371 × 2, 1500x652 × 1, 1500x750 × 1, 1500x833 × 1, 1649x880 × 1, 168x221 × 1, 175x219 × 1, 197x251 × 1, 245x276 × 1, 285x383 × 1, 301x363 × 1, 368x289 × 1, 374x261 × 1, 378x234 × 1, 566x242 × 1, 855x724 × 1

## Per-chapter coverage

| Chapter | Sections | Plates | Owner-approved | Pending | Placement labels |
| --- | ---: | ---: | ---: | ---: | ---: |
| `c10_acids` | 9 | 12 | 12 | 0 | 78 |
| `c10_carbon` | 16 | 13 | 13 | 0 | 70 |
| `c10_control` | 8 | 9 | 9 | 0 | 59 |
| `c10_electricity` | 9 | 8 | 8 | 0 | 49 |
| `c10_env` | 7 | 6 | 6 | 0 | 35 |
| `c10_eye` | 8 | 13 | 13 | 0 | 77 |
| `c10_heredity` | 7 | 9 | 9 | 0 | 33 |
| `c10_life` | 9 | 20 | 20 | 0 | 118 |
| `c10_light` | 10 | 10 | 10 | 0 | 60 |
| `c10_magnetism` | 9 | 16 | 16 | 0 | 69 |
| `c10_metals` | 8 | 12 | 12 | 0 | 53 |
| `c10_periodic` | 5 | 5 | 5 | 0 | 20 |
| `c10_reactions` | 9 | 11 | 11 | 0 | 55 |
| `c10_repro` | 9 | 10 | 10 | 0 | 55 |
| `c10_sources` | 4 | 5 | 5 | 0 | 19 |
| `c10_sustainable` | 4 | 6 | 6 | 0 | 23 |
| `c9_atom` | 12 | 20 | 20 | 0 | 85 |
| `c9_atomic_foundations` | 12 | 17 | 17 | 0 | 81 |
| `c9_atoms` | 3 | 3 | 3 | 0 | 15 |
| `c9_cell` | 21 | 45 | 45 | 0 | 254 |
| `c9_disease` | 3 | 3 | 3 | 0 | 13 |
| `c9_diversity` | 8 | 8 | 8 | 0 | 40 |
| `c9_earth` | 9 | 11 | 11 | 0 | 69 |
| `c9_exploration` | 6 | 10 | 10 | 0 | 37 |
| `c9_forces` | 9 | 20 | 20 | 0 | 93 |
| `c9_matter` | 4 | 3 | 3 | 0 | 22 |
| `c9_mixtures` | 10 | 23 | 23 | 0 | 105 |
| `c9_motion` | 9 | 15 | 15 | 0 | 87 |
| `c9_pure` | 3 | 3 | 3 | 0 | 16 |
| `c9_reproduction9` | 21 | 33 | 33 | 0 | 175 |
| `c9_sound` | 17 | 14 | 14 | 0 | 115 |
| `c9_tissues` | 58 | 68 | 32 | 36 | 648 |
| `c9_work_energy` | 9 | 16 | 16 | 0 | 85 |

## Reproduce

```sh
python3 qa/plate_approval.py --check      # static verification + exact register parity
node qa/plate_approval_browser.js         # Chromium decode proof for every active plate
python3 qa/tissues_native_register.py     # canonical 36-plate / 175-pin pixel-audit guard
```

Register: `src/plate_approval.json` (SHA-256 `7683d9a73c1cbe0365800c8f8198ac792f315b740cbc89dfbdda4b297f189322`).
