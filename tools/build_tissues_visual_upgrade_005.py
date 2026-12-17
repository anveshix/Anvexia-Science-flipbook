#!/usr/bin/env python3
"""Normalize and register the direct user-authorized Tissues 3.2 correction."""
from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from build_tissues_visual_upgrade_004 import (  # noqa: E402
    SIZE, POLICY, detail_gate, file_sha, fit_to_reader_canvas, sha,
)

SOURCE = ROOT / "assets/2d/gen/tissues_visual_upgrade_005/source/plant_animal_tissue.png"
FINAL = ROOT / "assets/2d/gen/tissues_visual_upgrade_005/final/plant_animal_histology.png"
ACTIVE = ROOT / "assets/2d/rx/c9_tissues_ref_31_plant_animal_histology.webp"
BATCH = ROOT / "authoring/tissues_visual_upgrade_005_ai.json"
ANNOTATIONS = ROOT / "authoring/tissues_visual_upgrade_005_annotations.json"


def main() -> None:
    import sys
    sys.path.insert(0, str(ROOT / "qa"))
    from tissues_native_detail import detail  # noqa: E402

    assert SOURCE.is_file(), f"missing user-authorized generated image: {SOURCE}"
    annotation = json.loads(ANNOTATIONS.read_text(encoding="utf-8"))["plates"]["plant_animal_histology"]
    FINAL.parent.mkdir(parents=True, exist_ok=True)
    ACTIVE.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(SOURCE) as image:
        assert image.mode in {"RGB", "RGBA"}, f"unexpected generated color mode: {image.mode}"
        rgb, normalization = fit_to_reader_canvas(image.convert("RGB"))
        rgb.save(FINAL, format="PNG", optimize=False)
        rgb_sha = sha(rgb.tobytes())
        rgba_sha = sha(rgb.convert("RGBA").tobytes())
        rgb.save(ACTIVE, format="WEBP", lossless=True, quality=100, method=6, exact=True)
    raw = ACTIVE.read_bytes()
    assert b"VP8L" in raw[:64] and b"VP8 " not in raw[:64], "output is not lossless VP8L"
    measured = detail(FINAL, POLICY)
    gate = detail_gate(measured)
    assert annotation["labels"], "bilingual external labels required"
    origin_rel = "assets/2d/gen/tissues_visual_upgrade_005/source/plant_animal_tissue.png"
    master_rel = "assets/2d/gen/tissues_visual_upgrade_005/final/plant_animal_histology.png"
    item = {
        "id": "31", "key": "plant_animal_histology", "annotationKey": "plant_animal_histology",
        "subject": "plant_vs_animal_tissues",
        "originMaster": origin_rel, "originMasterSha256": file_sha(SOURCE),
        "originWidth": normalization["inputWidth"], "originHeight": normalization["inputHeight"],
        "master": master_rel, "masterSha256": file_sha(FINAL),
        "width": SIZE[0], "height": SIZE[1],
        "activeFile": "rx/c9_tissues_ref_31_plant_animal_histology.webp",
        "sha256": sha(raw), "bytes": len(raw),
        "status": "TECHNICAL_CANDIDATE_PASS", "embeddedText": False,
        "scientificApproval": "PENDING", "teacherApproval": "PENDING", "ownerApproval": "PENDING",
        "decodedRgbSha256": rgb_sha, "decodedRgbaSha256": rgba_sha,
        "encoding": "VP8L", "upscaled": False,
        "deterministicTransform": "RGB conversion; proportional LANCZOS downsample to standard 1376x768 reader canvas; nearest-edge padding only; no crop, stretch, upscaling, sharpening, or painting; lossless-VP8L",
        "normalization": normalization, "detailGate": gate,
    }
    batch = {
        "schema": "anvexia/original-plate-batch/v1",
        "batchId": "tissues-visual-upgrade-005-ai",
        "chapter": "c9_tissues",
        "generator": "One original AI teaching illustration created to directly correct the user's reported unchanged section 3.2 preview; this builder makes no generation calls.",
        "normalizer": "tools/build_tissues_visual_upgrade_005.py",
        "generationBudget": {"userAuthorizedSectionImages": 1, "generatedOutputs": 1,
                             "technicalCandidatesIntegrated": 1, "detailGateHolds": 0},
        "masterStorage": {"repositoryTracked": False,
                          "reason": "Ignored original and normalized PNG review masters; tracked lossless VP8L, source/normalized hashes, decoded RGB/RGBA hashes, and deterministic contain/edge-padding geometry provide reproducibility evidence."},
        "artDirection": "High-detail synthetic comparison of a photosynthetic plant leaf tissue/cell with a contractile animal skeletal-muscle tissue/fibre. These are representative examples, not universal cell types, actual micrographs, clinical specimens, diagnostic images, or medical advice. No textbook artwork or third-party art was copied.",
        "syllabusReference": "NCERT Class IX Science Chapter 3 Tissues, section 3.2 Why plant and animal tissues differ: concepts only; no NCERT artwork or specimen image copied.",
        "nativeDetailPolicy": POLICY,
        "review": {"agentVisualScreen": "COMPLETE_ONE_CORRECTIVE_CANDIDATE_SCREENED_FOR_OBVIOUS_RENDERING_OR_ANATOMY_DEFECTS",
                   "screenLimitation": "Visual screening is not independent scientific, clinical, or teacher validation; the plate is synthetic.",
                   "scientificTeacherApproval": "PENDING", "ownerApproval": "PENDING",
                   "rightsStatus": "ORIGINAL_AI_ASSET_NO_THIRD_PARTY_ART",
                   "distributionClearance": "NOT_CERTIFIED_BY_THIS_REGISTER"},
        "items": [item],
    }
    BATCH.write_text(json.dumps(batch, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"VP8L {item['activeFile']} · {len(raw):,} bytes · {normalization['inputWidth']}x{normalization['inputHeight']} → {SIZE[0]}x{SIZE[1]} · {measured}")
    print("PASS build_tissues_visual_upgrade_005: direct section 3.2 correction registered; no approval wait")


if __name__ == "__main__":
    main()
