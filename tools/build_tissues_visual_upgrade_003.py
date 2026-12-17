#!/usr/bin/env python3
"""Normalize and register the user-authorized Tissues visual upgrade 003.

The two generated source illustrations are already at the established native
1376x768 canvas. This builder refuses any scaling, cropping, sharpening, or
lossy encoding, measures the unchanged pixels against the textured-generated
native-detail gate, and writes pending technical candidates only. It makes no
image-generation calls and does not claim scientific/teacher approval.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets/2d/gen/tissues_visual_upgrade_003/source"
FINAL = ROOT / "assets/2d/gen/tissues_visual_upgrade_003/final"
BATCH = ROOT / "authoring/tissues_visual_upgrade_003_ai.json"
ANNOTATIONS = ROOT / "authoring/tissues_visual_upgrade_003_annotations.json"
ACTIVE_DIR = ROOT / "assets/2d/rx"
SIZE = (1376, 768)
POLICY = {
    "width": 1376, "height": 768, "pixels": 1056768, "genuine8K": False,
    "upscalingAllowed": False, "codec": "webp-lossless-vp8l",
    "minimumInformativeTileLaplacianMedian": 900,
    "minimumInformativeTileLaplacianP25": 300,
    "minimumInformativeTiles": 40,
    "note": "Generated textured biology teaching plates must retain median >=900 and p25 >=300 over >=40 informative native tiles.",
    "metric": "Pillow RGB -> LANCZOS resize to 704px width -> ITU-R 601 luma; 32x32 informative tiles (luma stddev >=8); 4-neighbour Laplacian variance",
    "displayWidth": 704, "tileSize": 32, "informativeLumaStddev": 8,
    "profile": "textured-generated-v1",
}
SPECS = [
    ("01", "levels_of_organisation", "levels_of_organisation", "levels_of_organisation.png",
     "rx/c9_tissues_ref_23_levels_of_organisation.webp"),
    ("02", "intercalary_meristem", "intercalary_meristem", "intercalary_meristem.png",
     "rx/c9_tissues_ref_24_intercalary_meristem_histology.webp"),
]


def sha(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def file_sha(path: Path) -> str:
    return sha(path.read_bytes())


def detail_gate(measured: dict) -> dict:
    assert measured["informativeTiles"] >= POLICY["minimumInformativeTiles"], measured
    assert measured["laplacianMedian"] >= POLICY["minimumInformativeTileLaplacianMedian"], measured
    assert measured["laplacianP25"] >= POLICY["minimumInformativeTileLaplacianP25"], measured
    return {
        "profile": POLICY["profile"],
        "minimumInformativeTiles": POLICY["minimumInformativeTiles"],
        "minimumLaplacianMedian": POLICY["minimumInformativeTileLaplacianMedian"],
        "minimumLaplacianP25": POLICY["minimumInformativeTileLaplacianP25"],
        "reviewBaseline": measured,
    }


def main() -> None:
    import sys
    sys.path.insert(0, str(ROOT / "qa"))
    from tissues_native_detail import detail  # noqa: E402

    annotations = json.loads(ANNOTATIONS.read_text(encoding="utf-8"))["plates"]
    FINAL.mkdir(parents=True, exist_ok=True)
    ACTIVE_DIR.mkdir(parents=True, exist_ok=True)
    items = []
    for ident, key, subject, filename, active in SPECS:
        source = SOURCE / filename
        master = FINAL / f"{key}.png"
        webp = ACTIVE_DIR / Path(active).name
        assert source.is_file(), f"missing authorized source output: {source}"
        with Image.open(source) as image:
            assert image.size == SIZE, f"refusing any resize/crop from {image.size}: {source}"
            rgb = image.convert("RGB")
            rgb.save(master, format="PNG", optimize=False)
            assert rgb.size == SIZE
            rgb_sha = sha(rgb.tobytes())
            rgba_sha = sha(rgb.convert("RGBA").tobytes())
            rgb.save(webp, format="WEBP", lossless=True, quality=100, method=6, exact=True)
        raw = webp.read_bytes()
        assert b"VP8L" in raw[:64] and b"VP8 " not in raw[:64], f"not lossless VP8L: {active}"
        measured = detail(master, POLICY)
        gate = detail_gate(measured)
        annotation = annotations[key]
        assert annotation["labels"], f"{key}: bilingual external callouts are required"
        source_rel = f"assets/2d/gen/tissues_visual_upgrade_003/source/{filename}"
        master_rel = f"assets/2d/gen/tissues_visual_upgrade_003/final/{key}.png"
        items.append({
            "id": ident, "key": key, "annotationKey": key, "subject": subject,
            "originMaster": source_rel, "originMasterSha256": file_sha(source),
            "master": master_rel, "masterSha256": file_sha(master),
            "width": SIZE[0], "height": SIZE[1], "activeFile": active,
            "sha256": sha(raw), "bytes": len(raw),
            "status": "TECHNICAL_CANDIDATE_PASS", "embeddedText": False,
            "scientificApproval": "PENDING", "teacherApproval": "PENDING", "ownerApproval": "PENDING",
            "decodedRgbSha256": rgb_sha, "decodedRgbaSha256": rgba_sha,
            "encoding": "VP8L", "upscaled": False,
            "deterministicTransform": "RGB copy at original 1376x768; no scaling, crop or sharpening; lossless-VP8L",
            "detailGate": gate,
        })
        print(f"VP8L {active} · {len(raw):,} bytes · {measured}")

    batch = {
        "schema": "anvexia/original-plate-batch/v1",
        "batchId": "tissues-visual-upgrade-003-ai",
        "chapter": "c9_tissues",
        "generator": "User-authorized AI image-generation batch; this build script makes no generation calls.",
        "normalizer": "tools/build_tissues_visual_upgrade_003.py",
        "generationBudget": {"authorizedOutputsIncludingRejectedAndEdits": 2,
                             "technicalCandidatesIntegrated": 2, "detailGateHolds": 0,
                             "diagrammaticScopeDeferrals": 0, "additionalAiCallsAllowed": False},
        "masterStorage": {"repositoryTracked": False,
                          "reason": "Ignored local PNG source/normalization masters; frozen shipped VP8L and browser-decoded RGB/RGBA hashes are tracked."},
        "artDirection": "Two original, unlabelled, high-detail biology teaching illustrations in a bright neutral scientific-rendering style; the Cell-chapter image served only as a style reference. They are synthetic illustrations, not real micrographs or clinical specimens.",
        "syllabusReference": "NCERT Class IX Science Chapter 3 Tissues: concepts only; no NCERT artwork or specimen image copied.",
        "nativeDetailPolicy": POLICY,
        "review": {"agentVisualScreen": "COMPLETE_TWO_TECHNICAL_CANDIDATES",
                   "scientificTeacherApproval": "PENDING", "ownerApproval": "PENDING",
                   "rightsStatus": "ORIGINAL_AI_ASSETS_NO_THIRD_PARTY_ART",
                   "distributionClearance": "NOT_CERTIFIED_BY_THIS_REGISTER"},
        "items": items,
    }
    BATCH.write_text(json.dumps(batch, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("PASS build_tissues_visual_upgrade_003: 2 lossless native candidates; no generation calls from this script")


if __name__ == "__main__":
    main()
