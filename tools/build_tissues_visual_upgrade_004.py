#!/usr/bin/env python3
"""Normalize and register six user-authorized, original Tissues illustrations.

The image-generation outputs are preserved as ignored source masters. This
builder makes a deterministic, centered crop to the established 1376x768 reader
canvas and downsamples only (no upscaling, sharpening, or painting), measures
native detail, and writes lossless VP8L candidates plus provenance. Technical
checks are not scientific or teacher approval.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets/2d/gen/tissues_visual_upgrade_004/source"
FINAL = ROOT / "assets/2d/gen/tissues_visual_upgrade_004/final"
BATCH = ROOT / "authoring/tissues_visual_upgrade_004_ai.json"
ANNOTATIONS = ROOT / "authoring/tissues_visual_upgrade_004_annotations.json"
ACTIVE_DIR = ROOT / "assets/2d/rx"
SIZE = (1376, 768)
POLICY = {
    "width": SIZE[0], "height": SIZE[1], "pixels": SIZE[0] * SIZE[1],
    "genuine8K": False, "upscalingAllowed": False, "codec": "webp-lossless-vp8l",
    "minimumInformativeTileLaplacianMedian": 900,
    "minimumInformativeTileLaplacianP25": 300,
    "minimumInformativeTiles": 40,
    "note": "Generated textured biology teaching plates are center-cropped to the standard 1376x768 reader canvas and downsampled only; native-detail floor is median >=900 and p25 >=300 over >=40 informative tiles.",
    "metric": "Pillow RGB -> LANCZOS resize to 704px width -> ITU-R 601 luma; 32x32 informative tiles (luma stddev >=8); 4-neighbour Laplacian variance",
    "displayWidth": 704, "tileSize": 32, "informativeLumaStddev": 8,
    "profile": "textured-generated-v1",
}
SPECS = [
    ("25", "differentiation_root", "meristem_to_permanent_differentiation", "differentiation.png",
     "rx/c9_tissues_ref_25_differentiation_root.webp"),
    ("26", "epidermis_protection", "epidermis_stoma_root_hair", "epidermis.png",
     "rx/c9_tissues_ref_26_epidermis_protection.webp"),
    ("27", "epithelial_tissue", "epithelial_tissue", "epithelial_tissue.png",
     "rx/c9_tissues_ref_27_epithelial_tissue.webp"),
    ("28", "epithelial_types", "epithelial_tissue", "epithelial_types.png",
     "rx/c9_tissues_ref_28_epithelial_types.webp"),
    ("29", "bone_cartilage", "bone_and_cartilage", "bone_cartilage.png",
     "rx/c9_tissues_ref_29_bone_cartilage.webp"),
    ("30", "tendon_ligament", "tendon_and_ligament", "tendon_ligament.png",
     "rx/c9_tissues_ref_30_tendon_ligament.webp"),
]


def sha(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def file_sha(path: Path) -> str:
    return sha(path.read_bytes())


def fit_to_reader_canvas(image: Image.Image) -> tuple[Image.Image, dict]:
    """Proportionally downsample the complete source and edge-pad to canvas."""
    width, height = image.size
    scale = min(SIZE[0] / width, SIZE[1] / height, 1.0)
    content_width = min(SIZE[0], max(1, int(width * scale)))
    content_height = min(SIZE[1], max(1, int(height * scale)))
    assert content_width <= width and content_height <= height, (image.size, content_width, content_height)
    scaled = image.resize((content_width, content_height), Image.Resampling.LANCZOS)
    left = (SIZE[0] - content_width) // 2
    top = (SIZE[1] - content_height) // 2
    right = SIZE[0] - content_width - left
    bottom = SIZE[1] - content_height - top
    canvas = Image.new("RGB", SIZE)
    canvas.paste(scaled, (left, top))
    # Repeat only the nearest boundary pixels into sub-1%-wide canvas margins;
    # all generated source content remains intact and its geometry is unchanged.
    if left:
        canvas.paste(scaled.crop((0, 0, 1, content_height)).resize((left, content_height), Image.Resampling.NEAREST), (0, top))
    if right:
        edge = scaled.crop((content_width - 1, 0, content_width, content_height))
        canvas.paste(edge.resize((right, content_height), Image.Resampling.NEAREST), (left + content_width, top))
    if top:
        row = canvas.crop((0, top, SIZE[0], top + 1))
        canvas.paste(row.resize((SIZE[0], top), Image.Resampling.NEAREST), (0, 0))
    if bottom:
        row = canvas.crop((0, top + content_height - 1, SIZE[0], top + content_height))
        canvas.paste(row.resize((SIZE[0], bottom), Image.Resampling.NEAREST), (0, top + content_height))
    return canvas, {
        "inputWidth": width, "inputHeight": height,
        "contentWidth": content_width, "contentHeight": content_height,
        "padding": {"left": left, "top": top, "right": right, "bottom": bottom},
        "outputWidth": SIZE[0], "outputHeight": SIZE[1],
        "resampling": "Pillow LANCZOS proportional downsample; nearest-edge padding; source not cropped or stretched",
    }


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
        assert source.is_file(), f"missing user-authorized generated output: {source}"
        with Image.open(source) as image:
            assert image.mode in {"RGB", "RGBA"}, f"unexpected generated color mode {image.mode}: {source}"
            rgb, transform = fit_to_reader_canvas(image.convert("RGB"))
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
        origin_rel = f"assets/2d/gen/tissues_visual_upgrade_004/source/{filename}"
        master_rel = f"assets/2d/gen/tissues_visual_upgrade_004/final/{key}.png"
        items.append({
            "id": ident, "key": key, "annotationKey": key, "subject": subject,
            "originMaster": origin_rel, "originMasterSha256": file_sha(source),
            "originWidth": transform["inputWidth"], "originHeight": transform["inputHeight"],
            "master": master_rel, "masterSha256": file_sha(master),
            "width": SIZE[0], "height": SIZE[1], "activeFile": active,
            "sha256": sha(raw), "bytes": len(raw),
            "status": "TECHNICAL_CANDIDATE_PASS", "embeddedText": False,
            "scientificApproval": "PENDING", "teacherApproval": "PENDING", "ownerApproval": "PENDING",
            "decodedRgbSha256": rgb_sha, "decodedRgbaSha256": rgba_sha,
            "encoding": "VP8L", "upscaled": False,
            "deterministicTransform": "RGB conversion; centered aspect crop to the standard 1376x768 reader canvas; LANCZOS downsample only; no upscaling, sharpening, or painting; lossless-VP8L",
            "normalization": transform,
            "detailGate": gate,
        })
        print(f"VP8L {active} · {len(raw):,} bytes · {transform['inputWidth']}x{transform['inputHeight']} → {SIZE[0]}x{SIZE[1]} · {measured}")

    batch = {
        "schema": "anvexia/original-plate-batch/v1",
        "batchId": "tissues-visual-upgrade-004-ai",
        "chapter": "c9_tissues",
        "generator": "Six original AI teaching illustrations generated for the user's explicitly authorized Tissues sections; this build script makes no generation calls.",
        "normalizer": "tools/build_tissues_visual_upgrade_004.py",
        "generationBudget": {"userAuthorizedSectionImages": 6, "generatedOutputs": 6,
                             "technicalCandidatesIntegrated": 6, "detailGateHolds": 0,
                             "correctionOutputs": 0},
        "masterStorage": {"repositoryTracked": False,
                          "reason": "Ignored original and normalized PNG review masters; tracked lossless VP8L, source/normalized hashes, browser-decoded RGB/RGBA hashes, and deterministic crop/resample geometry provide reproducibility evidence."},
        "artDirection": "Six original synthetic, high-detail botanical and medical-atlas teaching illustrations, one per requested section. They are illustrations, not real micrographs, clinical specimens, diagnostic images, or medical advice. No NCERT artwork or third-party art was copied.",
        "syllabusReference": "NCERT Class IX Science Chapter 3 Tissues: concepts and figure roles only; no NCERT artwork or specimen image copied.",
        "nativeDetailPolicy": POLICY,
        "review": {"agentVisualScreen": "COMPLETE_SIX_CANDIDATES_SCREENED_FOR_OBVIOUS_RENDERING_OR_ANATOMY_DEFECTS",
                   "screenLimitation": "Visual screening is not independent scientific, clinical, or teacher validation; illustrations are synthetic.",
                   "scientificTeacherApproval": "PENDING", "ownerApproval": "PENDING",
                   "rightsStatus": "ORIGINAL_AI_ASSETS_NO_THIRD_PARTY_ART",
                   "distributionClearance": "NOT_CERTIFIED_BY_THIS_REGISTER"},
        "items": items,
    }
    BATCH.write_text(json.dumps(batch, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("PASS build_tissues_visual_upgrade_004: six user-authorized lossless candidates; no generation calls from this script")


if __name__ == "__main__":
    main()
