# Plate technical QA and approval register

All **472** active reader plates pass technical verification across **389 plated sections** in **33 chapters**, plus **0** explicit hold/text-led Tissues sections (**389** total), with **2133** external-arrow bilingual labels, **11** pre-labelled plates kept runtime-clean and **472** provenance records.

Owner approval is recorded for **385 active plates**; **87** remain PENDING owner approval. Only byte-identical prior approvals are carried forward; new/changed plates default to PENDING until an explicit owner decision is recorded.

## Independent review tracks

- **Technical QA:** file decode, native dimensions/metadata, unique hash, active section mapping, bilingual labels in each plate's own label space, and provenance.
- **Historical native pixel-overlay QA:** source/page records for all 36 Tissues NCERT mirrors and 175 anchors remain as text-only audit evidence; all extracted mirror files were deleted. Historical technical review is not teacher sign-off.
- **Teacher/subject approval:** PENDING for all 472 plates; technical or owner approval has never certified scientific or medical review.
- **Distribution clearance:** 0 native mirrors are active; 36 historical NCERT mirror records remain text-only. Any future re-extraction/reactivation still REQUIRES owner distribution clearance. A code licence is not an image licence.
- **Retirements:** 0 retired media files are retained in the runtime store; all retired/withheld images have been deleted.

## Automated checks

| Check | Result |
| --- | --- |
| `decodeAndDimensions` | PASS — 472 plates match plateMeta |
| `uniqueContent` | PASS — 472 unique active SHA-256; 0 retired excluded |
| `sectionMapping` | PASS — 33 chapters / 389 section policies (389 plated + 0 hold/text) |
| `bilingualLabels` | PASS — 2133 external-arrow labels, all with Devanagari Hindi; 11 pre-labelled plates suppressed |
| `labelGeometry` | PASS — all external-arrow anchors inside native label space; historical boxes audit-only; zero on-art runtime labels |
| `provenance` | PASS — 472 active credits recorded in CREDITS.md |
| `noLineArtFallback` | PASS — only active rx/ WebP, PNG and JPEG plates mapped |

## Summary

- Active plates: 472 (all unique SHA-256)
- Formats: webp: 472
- Owner approval: 385 retained / 87 pending
- Bytes (active plates): 120,802,762
- Distinct native dimensions: 1258x698 × 75, 1376x768 × 152, 1408x768 × 219, 1672x941 × 26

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
| `c9_cell` | 21 | 45 | 45 | 0 | 222 |
| `c9_disease` | 3 | 3 | 3 | 0 | 13 |
| `c9_diversity` | 8 | 8 | 8 | 0 | 40 |
| `c9_earth` | 9 | 11 | 11 | 0 | 69 |
| `c9_exploration` | 6 | 10 | 3 | 7 | 61 |
| `c9_forces` | 23 | 33 | 20 | 13 | 142 |
| `c9_matter` | 4 | 3 | 3 | 0 | 22 |
| `c9_mixtures` | 24 | 37 | 33 | 4 | 144 |
| `c9_motion` | 25 | 15 | 15 | 0 | 163 |
| `c9_pure` | 3 | 3 | 3 | 0 | 16 |
| `c9_reproduction9` | 21 | 33 | 33 | 0 | 175 |
| `c9_sound` | 17 | 14 | 14 | 0 | 115 |
| `c9_tissues` | 58 | 66 | 6 | 60 | 575 |
| `c9_work_energy` | 9 | 20 | 16 | 4 | 93 |

## Reproduce

```sh
python3 qa/plate_approval.py --check      # static verification + exact register parity
node qa/plate_approval_browser.js         # Chromium decode proof for every active plate
python3 qa/visual_quality_guard.py       # frozen bytes, lossless candidates, pre-label and pairing guard
python3 qa/tissues_native_register.py     # historical 36/175 evidence + zero-active hold guard
```

Register: `src/plate_approval.json` (SHA-256 `10bfeb8d0b9e09bcf534359284eff297e4ed49b7ed16e69753040edfeeed3d41`).
