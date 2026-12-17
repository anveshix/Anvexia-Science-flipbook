#!/usr/bin/env python3
"""Fail-closed native builder for the requested realistic Tissues plates.

This script makes no image-generation calls. A candidate reaches the reader only
when its source dimensions, measured native detail, and required visual-review
checklist all pass the shared generated-visual quality policy.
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

SOURCE_DIR = ROOT / "assets/2d/gen/tissues_visual_upgrade_006/source"
FINAL_DIR = ROOT / "assets/2d/gen/tissues_visual_upgrade_006/final"
ACTIVE_DIR = ROOT / "assets/2d/rx"
BATCH = ROOT / "authoring/tissues_visual_upgrade_006_ai.json"
ANNOTATIONS = ROOT / "authoring/tissues_visual_upgrade_006_annotations.json"
REVIEWS = ROOT / "authoring/tissues_visual_upgrade_006_review.json"
QUALITY_POLICY_FILE = ROOT / "authoring/generated_visual_quality_policy.json"

SPECS = [
    ("32", "connective_tissues_at_ankle", "tendon_and_ligament", "section_3_29_connective_tissues.png",
     "rx/c9_tissues_ref_32_connective_tissue_atlas.webp", "textured-atlas", "3.29"),
    ("33", "cardiac_muscle_atlas", "cardiac_muscle", "section_3_32_cardiac_muscle.png",
     "rx/c9_tissues_ref_33_cardiac_muscle_atlas.webp", "textured-atlas", "3.32"),
    ("34", "neuron_atlas", "neuron", "section_3_34_nervous_tissue.png",
     "rx/c9_tissues_ref_34_neuron_atlas.webp", "textured-atlas", "3.34"),
    ("35", "shoulder_ball_socket_atlas", "ball_and_socket_joint", "section_3_38_ball_socket_shoulder.png",
     "rx/c9_tissues_ref_35_shoulder_ball_socket_atlas.webp", "smooth-anatomy", "3.38"),
    ("36", "pivot_joint_atlas", "pivot_joint_atlas_axis", "section_3_40_pivot_joint.png",
     "rx/c9_tissues_ref_36_pivot_joint_atlas.webp", "smooth-anatomy", "3.40"),
    ("37", "fixed_skull_sutures_atlas", "fixed_skull_sutures", "section_3_41_fixed_skull_sutures.png",
     "rx/c9_tissues_ref_37_skull_sutures_atlas.webp", "smooth-anatomy", "3.41"),
    ("38", "spine_ribcage_atlas", "spine_ribcage_musculoskeletal", "section_3_44_spine_ribcage.png",
     "rx/c9_tissues_ref_38_spine_ribcage_atlas.webp", "textured-atlas", "3.44"),
    ("39", "surya_namaskar_lunge_pose", "surya_namaskar_lunge_pose", "section_3_45_surya_namaskar.png",
     "rx/c9_tissues_ref_39_surya_namaskar_lunge.webp", "real-photo", "3.45"),
    ("40", "carrot_totipotency_culture", "carrot_totipotency_culture", "section_3_46_totipotency_culture.png",
     "rx/c9_tissues_ref_40_carrot_totipotency_culture.webp", "botanical-macro", "3.46"),
]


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
    visual_checks = quality_policy["visualScreen"]["checks"]
    min_source = quality_policy["sourceRequirements"]
    profiles = metric_policy["profiles"]
    assert quality_policy["status"] == "MANDATORY_FAIL_CLOSED"
    assert review_data["policy"] == "authoring/generated_visual_quality_policy.json"
    FINAL_DIR.mkdir(parents=True, exist_ok=True)
    ACTIVE_DIR.mkdir(parents=True, exist_ok=True)

    native_policy = {
        "width": SIZE[0], "height": SIZE[1], "pixels": SIZE[0] * SIZE[1],
        "genuine8K": False, "upscalingAllowed": False, "codec": "webp-lossless-vp8l",
        "profile": quality_policy["version"], "profiles": profiles,
        "displayWidth": metric_policy["displayWidth"], "tileSize": metric_policy["tileSize"],
        "informativeLumaStddev": metric_policy["informativeLumaStddev"],
        "metric": metric_policy["metric"],
        "note": "Fail-closed, per-content native detail floors are combined with source-size and mandatory visual-screen checks."
    }
    items = []
    passed = 0
    rejected = 0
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
        assert annotation.get("labels"), f"{key}: bilingual external labels are mandatory"
        assert profile_name in profiles, f"{key}: unknown detail profile {profile_name}"
        profile = profiles[profile_name]
        visual_ok = (visual_review.get("status") == "PASS" and
                     all(visual_review.get("checks", {}).get(name, False) for name in (
                         "subjectMatch", "sharpAtReaderSize", "scientificallyPlausible",
                         "noVisibleGenerationArtifacts", "noEmbeddedTextOrWatermark",
                         "importantStructuresInFrame", "originalArtwork")))
        source_ok = (source_width >= min_source["minimumWidth"] and
                     source_height >= min_source["minimumHeight"] and source_mode in {"RGB", "RGBA"})

        # Build an ignored normalized review master first, but do not encode or
        # leave a runtime WebP behind unless every gate passes.
        master = FINAL_DIR / f"{key}.png"
        normalized.save(master, format="PNG", optimize=False)
        measured = detail(master, native_policy)
        metric_ok = (measured["informativeTiles"] >= profile["minimumInformativeTiles"] and
                     measured["laplacianMedian"] >= profile["minimumLaplacianMedian"] and
                     measured["laplacianP25"] >= profile["minimumLaplacianP25"])
        failures = []
        if not source_ok:
            failures.append(f"source must be RGB/RGBA and >= {min_source['minimumWidth']}x{min_source['minimumHeight']} without upscaling")
        if not visual_ok:
            failures.append("required independent visual-screen checklist did not pass")
        if not metric_ok:
            failures.append(f"native detail {measured} below profile {profile_name} thresholds {profile}")

        source_rel = f"assets/2d/gen/tissues_visual_upgrade_006/source/{filename}"
        master_rel = f"assets/2d/gen/tissues_visual_upgrade_006/final/{key}.png"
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
        "batchId": "tissues-visual-upgrade-006-ai",
        "chapter": "c9_tissues",
        "generator": "User-authorized high-realism educational image generation; this deterministic builder makes no generation calls.",
        "normalizer": "tools/build_tissues_visual_upgrade_006.py",
        "qualityPolicyVersion": quality_policy["version"],
        "qualityPolicyFile": "authoring/generated_visual_quality_policy.json",
        "generationBudget": {
            "userAuthorizedSections": 10,
            "generatedOutputs": len(SPECS),
            "technicalCandidatesIntegrated": passed,
            "rejectedLowQuality": rejected,
            "standaloneImageFor337": False,
            "section337Plan": "Four-view, explicitly labelled joint cycle uses the new realistic shoulder, pivot and skull plates plus the existing detailed knee plate; no low-quality placeholder was substituted.",
            "generationLimitReached": True,
        },
        "masterStorage": {
            "repositoryTracked": False,
            "reason": "Ignored source and normalized PNG masters; shipped lossless VP8L, source/master hashes, decoded RGB/RGBA hashes, and deterministic contain geometry are tracked. Rejected candidates leave no normalized master or active WebP."
        },
        "artDirection": "Nine distinct, unlabelled photorealistic educational images for the requested Tissues sections, including medical-atlas anatomy, tissue-level visualization, a single safe yoga posture, and carrot tissue culture. Synthetic teaching visuals only—not real micrographs, clinical specimens, diagnostic images, or medical advice. Section 3.37 uses a four-view anatomical joint cycle with realistic images; no extra generated composite was used.",
        "syllabusReference": "NCERT Class IX Science Chapter 3 Tissues, requested sections 3.29, 3.32, 3.34, 3.37, 3.38, 3.40, 3.41, 3.44, 3.45, and 3.46: concepts and figure roles only; no NCERT artwork or specimen image copied.",
        "nativeDetailPolicy": native_policy,
        "review": {
            "agentVisualScreen": f"PASS_{passed}_OF_{len(SPECS)}_CANDIDATES; {rejected} FAIL-CLOSED QUALITY HOLDS",
            "screenLimitation": "Visual screening and pixel-detail metrics are technical gates only; they are not independent scientific, clinical, teacher, rights, or owner approval.",
            "scientificTeacherApproval": "PENDING", "ownerApproval": "PENDING",
            "rightsStatus": "ORIGINAL_AI_ASSETS_NO_THIRD_PARTY_ART",
            "distributionClearance": "NOT_CERTIFIED_BY_THIS_REGISTER",
        },
        "items": items,
    }
    BATCH.write_text(json.dumps(batch, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"build_tissues_visual_upgrade_006: {passed} passed, {rejected} rejected; fail-closed quality policy {quality_policy['version']}")
    if rejected:
        raise SystemExit("FAIL build_tissues_visual_upgrade_006: rejected images are not encoded or active; remove them from mapping and regenerate only when authorized")


if __name__ == "__main__":
    main()
