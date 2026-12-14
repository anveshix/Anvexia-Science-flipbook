# Plate technical QA and approval register

All **419** active reader plates pass technical verification across **340 plated sections** in **33 chapters**, plus **5** explicit hold/text-led Tissues sections (**345** total), with **1916** external-arrow bilingual labels, **10** pre-labelled plates kept runtime-clean and **419** provenance records.

Owner approval is retained for **385 byte-identical** previously approved plates. **34** active plates are PENDING owner approval; regenerating this report does not approve them.

## Independent review tracks

- **Technical QA:** file decode, native dimensions/metadata, unique hash, active section mapping, bilingual labels in each plate's own label space, and provenance.
- **Historical native pixel-overlay QA:** all 36 Tissues NCERT mirrors and 175 anchors remain in inactive byte-preserved quality hold; zero are offered by the reader. Historical technical review is not teacher sign-off.
- **Teacher/subject approval:** PENDING for all 419 plates; technical or owner approval has never certified scientific or medical review.
- **Distribution clearance:** 0 native mirrors are active; 36 held NCERT mirrors would still REQUIRE owner clearance before any reactivation. A code licence is not an image licence.
- **Retirements:** 65 byte-preserved files remain on disk for audit but are not active reader plates and are not counted as approved.

## Automated checks

| Check | Result |
| --- | --- |
| `decodeAndDimensions` | PASS — 419 plates match plateMeta |
| `uniqueContent` | PASS — 419 unique active SHA-256; 65 retired excluded |
| `sectionMapping` | PASS — 33 chapters / 345 section policies (340 plated + 5 hold/text) |
| `bilingualLabels` | PASS — 1916 external-arrow labels, all with Devanagari Hindi; 10 pre-labelled plates suppressed |
| `labelGeometry` | PASS — all external-arrow anchors inside native label space; historical boxes audit-only; zero on-art runtime labels |
| `provenance` | PASS — 419 active credits recorded in CREDITS.md |
| `noLineArtFallback` | PASS — only active rx/ WebP, PNG and JPEG plates mapped |

## Summary

- Active plates: 419 (all unique SHA-256)
- Formats: webp: 419
- Owner approval: 385 retained / 34 pending
- Bytes (active plates): 47,417,188
- Distinct native dimensions: 1258x698 × 75, 1376x768 × 117, 1408x768 × 227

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
| `c9_exploration` | 6 | 10 | 10 | 0 | 37 |
| `c9_forces` | 9 | 20 | 20 | 0 | 93 |
| `c9_matter` | 4 | 3 | 3 | 0 | 22 |
| `c9_mixtures` | 10 | 23 | 23 | 0 | 105 |
| `c9_motion` | 9 | 15 | 15 | 0 | 87 |
| `c9_pure` | 3 | 3 | 3 | 0 | 16 |
| `c9_reproduction9` | 21 | 33 | 33 | 0 | 175 |
| `c9_sound` | 17 | 14 | 14 | 0 | 115 |
| `c9_tissues` | 53 | 41 | 7 | 34 | 375 |
| `c9_work_energy` | 9 | 16 | 16 | 0 | 85 |

## Reproduce

```sh
python3 qa/plate_approval.py --check      # static verification + exact register parity
node qa/plate_approval_browser.js         # Chromium decode proof for every active plate
python3 qa/visual_quality_guard.py       # frozen bytes, lossless candidates, pre-label and pairing guard
python3 qa/tissues_native_register.py     # historical 36/175 evidence + zero-active hold guard
```

Register: `src/plate_approval.json` (SHA-256 `18478f8040c759ae2e44afbaae32f9c05f418ae2f19fd4535c32a1d99e236a0c`).
