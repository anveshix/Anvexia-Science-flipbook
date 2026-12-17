#!/usr/bin/env python3
"""Downsample and register the already-authorized Tissues visual batch 002.

This script performs no image generation, sharpening, or upscaling. It center-
crops only the ~8-pixel height excess needed to preserve source aspect ratio,
then downsamples to the established 1376x768 native plate canvas and encodes
lossless VP8L. Five visually screened plates are technical candidates; four
below-floor outputs are held; one technically detailed meristem output is
intentionally deferred to preserve the existing diagrammatic lesson.
"""
from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "qa"))
from tissues_native_detail import detail  # noqa: E402

SOURCE = ROOT / "assets/2d/gen/tissues_visual_upgrade_002/source"
FINAL = ROOT / "assets/2d/gen/tissues_visual_upgrade_002/final"
BATCH = ROOT / "authoring/tissues_visual_upgrade_002_ai.json"
ANNOTATIONS = ROOT / "authoring/tissues_visual_upgrade_002_annotations.json"
ACTIVE_DIR = ROOT / "assets/2d/rx"
SIZE = (1376, 768)
POLICY = {
    "width": 1376, "height": 768, "pixels": 1056768, "genuine8K": False,
    "upscalingAllowed": False, "codec": "webp-lossless-vp8l",
    "minimumInformativeTileLaplacianMedian": 900,
    "minimumInformativeTileLaplacianP25": 300,
    "minimumInformativeTiles": 40,
    "note": "Generated textured histology-style plates must retain median >=900 and p25 >=300 over >=40 informative native tiles.",
    "metric": "Pillow RGB -> LANCZOS resize to 704px width -> ITU-R 601 luma; 32x32 informative tiles (luma stddev >=8); 4-neighbour Laplacian variance",
    "displayWidth": 704, "tileSize": 32, "informativeLumaStddev": 8,
    "profile": "textured-generated-v1",
}

PASS = [
    ("01", "epithelial_histology", "epithelial_tissue", "epithelial_histology.png",
     "rx/c9_tissues_ref_18_epithelial_histology.webp", "center-crop-to-16:9; LANCZOS-downsample; lossless-VP8L"),
    ("02", "neuron_histology", "neuron", "neuron_histology.png",
     "rx/c9_tissues_ref_19_neuron_histology.webp", "center-crop-to-16:9; LANCZOS-downsample; lossless-VP8L"),
    ("03", "smooth_muscle_histology", "smooth_muscle", "smooth_muscle_histology.png",
     "rx/c9_tissues_ref_20_smooth_muscle_histology.webp", "center-crop-to-16:9; LANCZOS-downsample; lossless-VP8L"),
    ("04", "cardiac_muscle_histology", "cardiac_muscle", "cardiac_muscle_histology.png",
     "rx/c9_tissues_ref_21_cardiac_muscle_histology.webp", "center-crop-to-16:9; LANCZOS-downsample; lossless-VP8L"),
    ("05", "bone_marrow_histology", "bone_marrow_histology", "bone_marrow_histology.png",
     "rx/c9_tissues_ref_22_bone_marrow_histology.webp", "center-crop-to-16:9; LANCZOS-downsample; lossless-VP8L"),
]
REJECT = [
    ("06", "anther_culture", "anther_culture.png",
     "Native-detail screen failed: median 104.9 and P25 31.0, below 900/300."),
    ("07", "blood_histology", "blood_histology.png",
     "Native-detail screen failed: median 388.2 and P25 247.5, below 900/300."),
    ("08", "botanical_research", "botanical_research.png",
     "Native-detail screen failed: median 500.7 and P25 222.3, below 900/300."),
    ("09", "skeletal_muscle_histology", "skeletal_muscle_histology.png",
     "Native-detail screen failed: median 351.9 and P25 232.9, below 900/300."),
]
DEFERRED = ("10", "intercalary_meristem", "intercalary_meristem.png",
            "Technical detail passes, but this section remains a deliberately diagrammatic meristem lesson; keep the existing deterministic diagram active.")


def sha(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def file_sha(path: Path) -> str:
    return sha(path.read_bytes())


def native_downsample(source: Path, output: Path) -> None:
    with Image.open(source) as im:
        rgb = im.convert("RGB")
        assert rgb.width >= SIZE[0] and rgb.height >= SIZE[1], f"refusing upscale from {rgb.size}"
        target_ratio = SIZE[0] / SIZE[1]
        width, height = rgb.size
        if width / height > target_ratio:
            crop_w = round(height * target_ratio)
            left = (width - crop_w) // 2
            rgb = rgb.crop((left, 0, left + crop_w, height))
        else:
            crop_h = round(width / target_ratio)
            top = (height - crop_h) // 2
            rgb = rgb.crop((0, top, width, top + crop_h))
        rgb = rgb.resize(SIZE, Image.Resampling.LANCZOS)
        assert rgb.size == SIZE
        output.parent.mkdir(parents=True, exist_ok=True)
        rgb.save(output, format="PNG", optimize=False)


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


def candidate_row(spec: tuple, annotations: dict) -> dict:
    ident, key, subject, source_name, active, transform = spec
    source = SOURCE / source_name
    master = FINAL / f"{key}.png"
    webp = ACTIVE_DIR / Path(active).name
    assert source.is_file(), f"missing authorized source output: {source}"
    native_downsample(source, master)
    with Image.open(master) as im:
        assert im.size == SIZE
        im.save(webp, format="WEBP", lossless=True, quality=100, method=6, exact=True)
        rgb_sha = sha(im.convert("RGB").tobytes())
        rgba_sha = sha(im.convert("RGBA").tobytes())
    raw = webp.read_bytes()
    assert b"VP8L" in raw[:64] and b"VP8 " not in raw[:64]
    ann = annotations[key]
    assert ann["labels"]
    measured = detail(master, POLICY)
    row = {
        "id": ident, "key": key, "annotationKey": key, "subject": subject,
        "originMaster": f"assets/2d/gen/tissues_visual_upgrade_002/source/{source_name}",
        "originMasterSha256": file_sha(source), "master": f"assets/2d/gen/tissues_visual_upgrade_002/final/{key}.png",
        "masterSha256": file_sha(master), "width": SIZE[0], "height": SIZE[1],
        "activeFile": active, "sha256": sha(raw), "bytes": len(raw),
        "status": "TECHNICAL_CANDIDATE_PASS", "embeddedText": False,
        "scientificApproval": "PENDING", "teacherApproval": "PENDING", "ownerApproval": "PENDING",
        "decodedRgbSha256": rgb_sha, "decodedRgbaSha256": rgba_sha,
        "encoding": "VP8L", "upscaled": False, "deterministicTransform": transform,
        "detailGate": detail_gate(measured),
    }
    print(f"VP8L {active} · {len(raw):,} bytes · {measured}")
    return row


def hold_row(ident: str, key: str, filename: str, status: str, reason: str) -> dict:
    source = SOURCE / filename
    assert source.is_file(), f"missing authorized source output: {source}"
    with Image.open(source) as im:
        width, height = im.size
    measured = detail(source, POLICY)
    row = {
        "id": ident, "key": key, "subject": key, "master": f"assets/2d/gen/tissues_visual_upgrade_002/source/{filename}",
        "masterSha256": file_sha(source), "width": width, "height": height,
        "status": status, "embeddedText": None,
        "scientificApproval": "PENDING", "teacherApproval": "PENDING", "ownerApproval": "PENDING",
        "detailGate": {"profile": POLICY["profile"], "minimumInformativeTiles": POLICY["minimumInformativeTiles"],
                       "minimumLaplacianMedian": POLICY["minimumInformativeTileLaplacianMedian"],
                       "minimumLaplacianP25": POLICY["minimumInformativeTileLaplacianP25"],
                       "reviewBaseline": measured},
    }
    if status.startswith("REJECTED_"):
        row["rejectionReason"] = reason
    else:
        row["decisionReason"] = reason
    print(f"{status} {key} · {measured}")
    return row


def main() -> None:
    annotations = json.loads(ANNOTATIONS.read_text(encoding="utf-8"))["plates"]
    FINAL.mkdir(parents=True, exist_ok=True)
    ACTIVE_DIR.mkdir(parents=True, exist_ok=True)
    items = [candidate_row(spec, annotations) for spec in PASS]
    items.extend(hold_row(i, key, filename, "REJECTED_NATIVE_DETAIL_HOLD", reason)
                 for i, key, filename, reason in REJECT)
    ident, key, filename, reason = DEFERRED
    items.append(hold_row(ident, key, filename, "DEFERRED_DIAGRAMMATIC_SCOPE", reason))
    assert len(items) == 10
    batch = {
        "schema": "anvexia/original-plate-batch/v1",
        "batchId": "tissues-visual-upgrade-002-ai",
        "chapter": "c9_tissues",
        "generator": "Authorized image-generation batch supplied in local QA cache; no further calls are made by this build script.",
        "normalizer": "tools/build_tissues_visual_upgrade_002.py",
        "generationBudget": {"authorizedOutputsIncludingRejectedAndEdits": 10, "technicalCandidatesIntegrated": 5,
                             "detailGateHolds": 4, "diagrammaticScopeDeferrals": 1,
                             "additionalAiCallsAllowed": False},
        "masterStorage": {"repositoryTracked": False,
                          "reason": "Ignored local PNG generation/normalization masters; frozen shipped VP8L and browser-decoded RGB/RGBA hashes are tracked."},
        "artDirection": "Unlabelled histology-style teaching references for specialised animal tissues; synthetic illustrations, not real clinical micrographs or diagnostic specimens.",
        "syllabusReference": "NCERT Class IX Science Chapter 3 Tissues: concepts only; no NCERT artwork or real patient specimen copied.",
        "nativeDetailPolicy": POLICY,
        "review": {"agentVisualScreen": "COMPLETE_FIVE_TECHNICAL_CANDIDATES_FOUR_DETAIL_HOLDS_ONE_DIAGRAMMATIC_DEFERRAL",
                   "scientificTeacherApproval": "PENDING", "ownerApproval": "PENDING",
                   "rightsStatus": "ORIGINAL_AI_ASSETS_NO_THIRD_PARTY_ART", "distributionClearance": "NOT_CERTIFIED_BY_THIS_REGISTER"},
        "items": items,
    }
    BATCH.write_text(json.dumps(batch, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"PASS build_tissues_visual_upgrade_002: {len(PASS)} lossless candidates, {len(REJECT)} detail holds, 1 diagrammatic deferral; no new generation")


if __name__ == "__main__":
    main()
