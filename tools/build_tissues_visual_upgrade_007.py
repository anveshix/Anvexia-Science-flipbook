#!/usr/bin/env python3
"""Fail-closed native builder for the two requested Tissues image upgrades.

This deterministic builder makes no image-generation calls. Each candidate is
visually screened, checked against the mandatory source-size policy, measured at
reader size against its predeclared content profile, then proportionally reduced
to a lossless 1376x768 WebP. No crop, stretch, upscale, sharpening, or embedded
text is allowed.
"""
from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from build_tissues_visual_upgrade_004 import SIZE, fit_to_reader_canvas, sha  # noqa: E402

SOURCE_DIR = ROOT / "assets/2d/gen/tissues_visual_upgrade_007/source"
FINAL_DIR = ROOT / "assets/2d/gen/tissues_visual_upgrade_007/final"
ACTIVE_DIR = ROOT / "assets/2d/rx"
BATCH = ROOT / "authoring/tissues_visual_upgrade_007_ai.json"
ANNOTATIONS = ROOT / "authoring/tissues_visual_upgrade_007_annotations.json"
REVIEWS = ROOT / "authoring/tissues_visual_upgrade_007_review.json"
QUALITY_POLICY_FILE = ROOT / "authoring/generated_visual_quality_policy.json"

SPECS = [
    ("41", "bone_marrow_atlas", "bone_marrow_environment_atlas",
     "section_3_43_bone_marrow_atlas.png",
     "rx/c9_tissues_ref_41_bone_marrow_environment_atlas.webp", "textured-atlas", "3.43"),
    ("42", "crown_gall_botanical", "crown_gall_botanical",
     "section_3_48_crown_gall_botanical.png",
     "rx/c9_tissues_ref_42_crown_gall_botanical.webp", "botanical-macro", "3.48"),
]

VISUAL_CHECK_KEYS = (
    "subjectMatch", "sharpAtReaderSize", "scientificallyPlausible",
    "noVisibleGenerationArtifacts", "noEmbeddedTextOrWatermark",
    "importantStructuresInFrame", "originalArtwork",
)
VISUAL_POLICY_COVERAGE = {
    "exact section subject and educational role": ("subjectMatch",),
    "clear, sharp details at reader size; no blur or pixelation": ("sharpAtReaderSize",),
    "scientifically plausible anatomy or botany; no malformed or duplicated structures": ("scientificallyPlausible",),
    "no visible generation artifacts, unintended text, watermark, or border":
        ("noVisibleGenerationArtifacts", "noEmbeddedTextOrWatermark"),
    "important structures are fully in frame and composition is uncluttered": ("importantStructuresInFrame",),
    "no copied textbook or third-party artwork": ("originalArtwork",),
}


def file_sha(path: Path) -> str:
    return sha(path.read_bytes())


def main() -> None:
    sys.path.insert(0, str(ROOT / "qa"))
    from tissues_native_detail import detail  # noqa: E402

    annotations = json.loads(ANNOTATIONS.read_text(encoding="utf-8"))["plates"]
    review_data = json.loads(REVIEWS.read_text(encoding="utf-8"))
    visual_reviews = review_data["images"]
    quality_policy = json.loads(QUALITY_POLICY_FILE.read_text(encoding="utf-8"))
    metric_policy = quality_policy["detailMetric"]
    source_policy = quality_policy["sourceRequirements"]
    assert set(VISUAL_POLICY_COVERAGE) == set(quality_policy["visualScreen"]["checks"]), \
        "visual-screen policy changed; explicitly review every mandatory check before building"
    covered_visual_checks = [key for values in VISUAL_POLICY_COVERAGE.values() for key in values]
    assert (len(covered_visual_checks) == len(set(covered_visual_checks)) and
            set(covered_visual_checks) == set(VISUAL_CHECK_KEYS)), \
        "the visual review checklist must cover every required check exactly once by name"
    profiles = metric_policy["profiles"]
    assert quality_policy["status"] == "MANDATORY_FAIL_CLOSED"
    assert quality_policy["visualScreen"]["requiredBeforeIntegration"] is True
    assert quality_policy["visualScreen"]["allChecksMustPass"] is True
    assert review_data["policy"] == "authoring/generated_visual_quality_policy.json"
    assert set(annotations) == {spec[1] for spec in SPECS}
    assert set(visual_reviews) == {spec[1] for spec in SPECS}
    FINAL_DIR.mkdir(parents=True, exist_ok=True)
    ACTIVE_DIR.mkdir(parents=True, exist_ok=True)

    native_policy = {
        "width": SIZE[0], "height": SIZE[1], "pixels": SIZE[0] * SIZE[1],
        "genuine8K": False, "upscalingAllowed": False, "codec": "webp-lossless-vp8l",
        "profile": quality_policy["version"], "profiles": profiles,
        "displayWidth": metric_policy["displayWidth"], "tileSize": metric_policy["tileSize"],
        "informativeLumaStddev": metric_policy["informativeLumaStddev"],
        "metric": metric_policy["metric"],
        "note": "Fail-closed, per-plate native-detail floors are combined with source-size and mandatory visual-screen checks.",
    }
    items = []
    passed = rejected = 0
    for ident, key, subject, filename, active_rel, profile_name, section in SPECS:
        source = SOURCE_DIR / filename
        assert source.is_file(), f"missing generated source for authorized section {section}: {source}"
        annotation = annotations[key]
        visual_review = visual_reviews[key]
        source_size = source.stat().st_size
        with Image.open(source) as image:
            source_width, source_height = image.size
            source_mode = image.mode
            source_rgb = image.convert("RGB")
            normalized, normalization = fit_to_reader_canvas(source_rgb)

        labels = annotation.get("labels")
        assert labels and all(all(label.get(field) for field in ("en", "hi", "info_en", "info_hi"))
                              for label in labels), f"{key}: bilingual external labels are mandatory"
        assert profile_name in profiles, f"{key}: unknown detail profile {profile_name}"
        profile = profiles[profile_name]
        visual_ok = (visual_review.get("status") == "PASS" and
                     all(visual_review.get("checks", {}).get(name, False) for name in VISUAL_CHECK_KEYS))
        source_ok = (source_width >= source_policy["minimumWidth"] and
                     source_height >= source_policy["minimumHeight"] and
                     source_mode in {"RGB", "RGBA"} and
                     source_policy["upscalingAllowed"] is False and
                     source_policy["croppingAllowed"] is False and
                     source_policy["stretchingAllowed"] is False and
                     source_policy["sharpeningAllowed"] is False and
                     source_policy["embeddedTextAllowed"] is False)

        # Keep a local normalized master for human review and exact decoded-pixel
        # checks. It is not an active asset unless every fail-closed gate passes.
        master = FINAL_DIR / f"{key}.png"
        normalized.save(master, format="PNG", optimize=False)
        measured = detail(master, native_policy)
        metric_ok = (measured["informativeTiles"] >= profile["minimumInformativeTiles"] and
                     measured["laplacianMedian"] >= profile["minimumLaplacianMedian"] and
                     measured["laplacianP25"] >= profile["minimumLaplacianP25"])
        failures = []
        if not source_ok:
            failures.append(
                f"source must be RGB/RGBA and >= {source_policy['minimumWidth']}x{source_policy['minimumHeight']} without forbidden transforms")
        if not visual_ok:
            failures.append("required visual-screen checklist did not pass")
        if not metric_ok:
            failures.append(f"native detail {measured} below profile {profile_name} thresholds {profile}")

        source_rel = f"assets/2d/gen/tissues_visual_upgrade_007/source/{filename}"
        master_rel = f"assets/2d/gen/tissues_visual_upgrade_007/final/{key}.png"
        item = {
            "id": ident, "key": key, "annotationKey": key, "subject": subject,
            "targetSections": [section], "originMaster": source_rel,
            "originMasterSha256": file_sha(source), "originWidth": source_width,
            "originHeight": source_height, "originBytes": source_size,
            "visualReview": visual_review,
            "width": SIZE[0], "height": SIZE[1], "status": "TECHNICAL_CANDIDATE_PASS",
            "embeddedText": False,
            "scientificApproval": "PENDING", "teacherApproval": "PENDING", "ownerApproval": "PENDING",
            "upscaled": False, "normalization": normalization,
            "detailGate": {
                "profile": quality_policy["version"], "thresholdProfile": profile_name,
                "minimumInformativeTiles": profile["minimumInformativeTiles"],
                "minimumLaplacianMedian": profile["minimumLaplacianMedian"],
                "minimumLaplacianP25": profile["minimumLaplacianP25"],
                "reviewBaseline": measured,
            },
        }
        if failures:
            master.unlink(missing_ok=True)
            (ACTIVE_DIR / Path(active_rel).name).unlink(missing_ok=True)
            item["status"] = "REJECTED_LOW_QUALITY"
            item["rejectionReason"] = "; ".join(failures)
            item["activeFile"] = None
            rejected += 1
            print(f"REJECTED_LOW_QUALITY {key}: {item['rejectionReason']}")
            items.append(item)
            continue

        active = ACTIVE_DIR / Path(active_rel).name
        normalized.save(active, format="WEBP", lossless=True, quality=100, method=6, exact=True)
        raw = active.read_bytes()
        assert b"VP8L" in raw[:64] and b"VP8 " not in raw[:64], f"{active_rel}: not lossless VP8L"
        rgb_sha = sha(normalized.tobytes())
        rgba_sha = sha(normalized.convert("RGBA").tobytes())
        item.update({
            "master": master_rel, "masterSha256": file_sha(master),
            "activeFile": active_rel, "sha256": sha(raw), "bytes": len(raw),
            "decodedRgbSha256": rgb_sha, "decodedRgbaSha256": rgba_sha,
            "encoding": "VP8L", "upscaled": False,
            "deterministicTransform": "RGB conversion; proportional LANCZOS downsample to 1376x768 with nearest-edge padding only; no crop, stretch, upscale, sharpening, or painting; lossless VP8L",
        })
        passed += 1
        items.append(item)
        print(f"PASS {active_rel} · {len(raw):,} bytes · {source_width}x{source_height} → {SIZE[0]}x{SIZE[1]} · {profile_name} · {measured}")

    batch = {
        "schema": "anvexia/original-plate-batch/v1",
        "batchId": "tissues-visual-upgrade-007-ai",
        "chapter": "c9_tissues",
        "generator": "User-authorized original synthetic teaching-image generation; this deterministic builder makes no generation calls.",
        "normalizer": "tools/build_tissues_visual_upgrade_007.py",
        "qualityPolicyVersion": quality_policy["version"],
        "qualityPolicyFile": "authoring/generated_visual_quality_policy.json",
        "generationBudget": {
            "userAuthorizedSections": 2, "generatedOutputs": 2,
            "technicalCandidatesIntegrated": passed, "rejectedLowQuality": rejected,
            "scope": ["3.43", "3.48"],
        },
        "masterStorage": {
            "repositoryTracked": False,
            "reason": "Generated source and normalized PNG masters are ignored local review evidence; shipped lossless VP8L bytes, source/master hashes, decoded RGB/RGBA hashes, and no-crop contain geometry are tracked. A rejected candidate leaves no normalized master or active WebP.",
        },
        "artDirection": "Two separate, unlabelled synthetic teaching visuals only: a high-detail bone-marrow environment atlas for 3.43 and a botanical crown-gall phenotype macro for 3.48. Neither is represented as a real micrograph, clinical specimen, field photograph, or evidence that an individual stem cell or bacterium is visible.",
        "syllabusReference": "Tissues sections 3.43 and 3.48 only: marrow environment supports the existing stem-cell lineage diagram; the crown-gall botanical view complements the existing Agrobacterium/Ti-plasmid mechanism schematic. No textbook artwork or third-party image was copied.",
        "nativeDetailPolicy": native_policy,
        "review": {
            "agentVisualScreen": f"PASS_{passed}_OF_2_CANDIDATES; {rejected} FAIL-CLOSED QUALITY HOLDS",
            "screenLimitation": "Visual screening and pixel-detail metrics are technical gates only; they are not independent scientific, clinical, teacher, rights, or owner approval.",
            "scientificTeacherApproval": "PENDING", "ownerApproval": "PENDING",
            "rightsStatus": "ORIGINAL_AI_ASSETS_NO_THIRD_PARTY_ART",
            "distributionClearance": "NOT_CERTIFIED_BY_THIS_REGISTER",
        },
        "items": items,
    }
    BATCH.write_text(json.dumps(batch, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"build_tissues_visual_upgrade_007: {passed} passed, {rejected} rejected; fail-closed quality policy {quality_policy['version']}")
    if rejected:
        raise SystemExit("FAIL build_tissues_visual_upgrade_007: rejected candidates are not encoded or integrated; do not map or ship them")


if __name__ == "__main__":
    main()
