#!/usr/bin/env python3
"""Deterministic cleanup, native VP8L encoding and batch evidence for visual-upgrade-001.

No generation or upscaling occurs here. Larger AI outputs are only downsampled;
cricket's non-tangent arrow is removed, bicycle's tailwind is replaced by an
explicit leftward headwind, and Saha's misleading rainbow fan is cropped out.
Rejected masters remain immutable local review evidence and are never integrated.
"""
from __future__ import annotations

import hashlib
import json
import math
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "qa"))
from tissues_native_detail import detail  # noqa: E402

SRC = ROOT / "assets/2d/gen/visual_upgrade_001"
FINAL = SRC / "final"
SIZE = (1376, 768)
AI_POLICY = {
    "width": 1376, "height": 768, "pixels": 1056768, "genuine8K": False,
    "upscalingAllowed": False, "codec": "webp-lossless-vp8l",
    "minimumInformativeTileLaplacianMedian": 900,
    "minimumInformativeTileLaplacianP25": 300,
    "minimumInformativeTiles": 40,
    "note": "Cell-direction textured plates retain median >=900 and p25 >=300 over >=40 informative native tiles.",
    "metric": "Pillow RGB -> LANCZOS resize to 704px width -> ITU-R 601 luma; 32x32 informative tiles (luma stddev >=8); 4-neighbour Laplacian variance",
    "displayWidth": 704, "tileSize": 32, "informativeLumaStddev": 8,
    "profile": "textured-generated-v1",
}
SVG_POLICY = dict(AI_POLICY, profile="authored-vector-v1",
                  note="Tracked vector master retains the same >=40 informative-tile, median >=900 and p25 >=300 native-detail floor.")


def sha(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def file_sha(path: Path) -> str:
    return sha(path.read_bytes())


def rel(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def resize_native(im: Image.Image) -> Image.Image:
    im = im.convert("RGB")
    assert im.width >= SIZE[0] and im.height >= SIZE[1], f"refusing upscale from {im.size}"
    return im if im.size == SIZE else im.resize(SIZE, Image.Resampling.LANCZOS)


def inpaint_rows(im: Image.Image, mask: Image.Image) -> Image.Image:
    """Interpolate narrow masked graphic strokes from horizontal + vertical neighbours."""
    arr = np.asarray(im.convert("RGB"), dtype=np.float32)
    m = np.asarray(mask, dtype=bool)
    h, w = m.shape
    horizontal, vertical = arr.copy(), arr.copy()

    def runs(row):
        padded = np.concatenate(([False], row, [False])).astype(np.int8)
        changes = np.diff(padded)
        return zip(np.flatnonzero(changes == 1), np.flatnonzero(changes == -1))

    for y in range(h):
        for a, b in runs(m[y]):
            left, right = a - 1, b
            while left >= 0 and m[y, left]:
                left -= 1
            while right < w and m[y, right]:
                right += 1
            if left >= 0 and right < w:
                t = np.linspace(0, 1, b - a + 2, dtype=np.float32)[1:-1, None]
                horizontal[y, a:b] = arr[y, left] * (1 - t) + arr[y, right] * t
            elif left >= 0:
                horizontal[y, a:b] = arr[y, left]
            elif right < w:
                horizontal[y, a:b] = arr[y, right]
    for x in range(w):
        for a, b in runs(m[:, x]):
            top, bottom = a - 1, b
            while top >= 0 and m[top, x]:
                top -= 1
            while bottom < h and m[bottom, x]:
                bottom += 1
            if top >= 0 and bottom < h:
                t = np.linspace(0, 1, b - a + 2, dtype=np.float32)[1:-1, None]
                vertical[a:b, x] = arr[top, x] * (1 - t) + arr[bottom, x] * t
            elif top >= 0:
                vertical[a:b, x] = arr[top, x]
            elif bottom < h:
                vertical[a:b, x] = arr[bottom, x]
    filled = (horizontal + vertical) * 0.5
    result = arr.copy()
    result[m] = filled[m]
    base = Image.fromarray(np.uint8(np.clip(result, 0, 255)), "RGB")
    softened = base.filter(ImageFilter.GaussianBlur(1.4))
    feather = mask.filter(ImageFilter.GaussianBlur(1.5))
    return Image.composite(softened, base, feather)


def clean_cricket(im: Image.Image) -> Image.Image:
    im = im.convert("RGB")
    assert im.size == (1678, 937)
    core = Image.new("L", im.size, 0)
    d = ImageDraw.Draw(core)
    d.line([(600, 542), (810, 427)], fill=255, width=24)
    d.ellipse((778, 407, 832, 461), fill=255)
    d.rectangle((596, 535, 746, 559), fill=255)
    # Include faint cyan fringe inside a region that cannot touch the trajectory.
    region = Image.new("L", im.size, 0)
    ImageDraw.Draw(region).polygon([(588, 523), (738, 414), (836, 405), (842, 470), (748, 568), (588, 568)], fill=255)
    a = np.asarray(im, dtype=np.int16)
    cyan = ((a.max(axis=2) > 118) & (a[:, :, 1] - a[:, :, 0] > 14) &
            (a[:, :, 2] - a[:, :, 0] > 14) & (np.asarray(region) > 0))
    fringe = Image.fromarray(np.uint8(cyan) * 255, "L").filter(ImageFilter.MaxFilter(9))
    mask = Image.fromarray(np.maximum(np.asarray(core), np.asarray(fringe)), "L")
    # Borrow nearby native sky texture instead of leaving horizontal interpolation bands.
    shifted = Image.new("RGB", im.size)
    shifted.paste(im.crop((260, 0, im.width, im.height)), (0, 0))
    shifted.paste(im.crop((0, 0, 260, im.height)), (im.width - 260, 0))
    repaired = Image.composite(shifted, im, mask.filter(ImageFilter.GaussianBlur(2.2)))
    return resize_native(repaired)


def bezier(p0, p1, p2, p3, n=72):
    pts = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        pts.append((u**3*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t**3*p3[0],
                    u**3*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t**3*p3[1]))
    return pts


def clean_bicycle(im: Image.Image) -> Image.Image:
    im = im.convert("RGB")
    assert im.size == (1678, 937)
    a = np.asarray(im, dtype=np.int16)
    yy, xx = np.mgrid[:im.height, :im.width]
    roi = (xx >= 1050) & (xx <= 1370) & (yy >= 298) & (yy <= 480)
    strokes = (roi & (a.max(axis=2) > 68) & (a[:, :, 1] > 60) & (a[:, :, 2] > 72) &
               (a[:, :, 1] - a[:, :, 0] > 13) & (a[:, :, 2] - a[:, :, 0] > 14))
    colour_mask = Image.fromarray(np.uint8(strokes) * 255, "L").filter(ImageFilter.MaxFilter(11))
    trace = Image.new("L", im.size, 0)
    td = ImageDraw.Draw(trace)
    for old in (
        bezier((1070, 323), (1160, 315), (1250, 329), (1332, 342)),
        bezier((1065, 353), (1150, 347), (1230, 360), (1303, 375)),
        bezier((1058, 386), (1145, 382), (1220, 395), (1292, 410)),
        bezier((1055, 417), (1135, 416), (1205, 434), (1265, 451)),
        bezier((1050, 425), (1140, 430), (1210, 458), (1270, 475)),
    ):
        td.line(old, fill=255, width=26)
    mask = Image.fromarray(np.maximum(np.asarray(colour_mask), np.asarray(trace)), "L")
    cleaned_rgb = inpaint_rows(im, mask)
    # The old fourth streamline passed close to the rider. Restore exact native
    # rider/bicycle pixels after removal so no interpolation touches anatomy.
    restore = Image.new("L", im.size, 0)
    rd = ImageDraw.Draw(restore)
    rd.polygon([(1015,355),(1065,350),(1085,385),(1105,425),(1085,455),(1065,440),(1055,470),(1005,465),(995,410)], fill=255)
    rd.polygon([(985,440),(1115,435),(1130,515),(980,520)], fill=255)
    cleaned_rgb = Image.composite(im, cleaned_rgb, restore.filter(ImageFilter.GaussianBlur(2.0)))
    clean = cleaned_rgb.convert("RGBA")
    curves = [
        bezier((1370, 340), (1290, 327), (1215, 331), (1140, 343)),
        bezier((1350, 374), (1275, 361), (1205, 364), (1135, 376)),
        bezier((1330, 408), (1260, 395), (1195, 399), (1130, 414)),
    ]
    glow = Image.new("RGBA", im.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for pts in curves:
        gd.line(pts, fill=(92, 220, 255, 150), width=9)
    glow = glow.filter(ImageFilter.GaussianBlur(5.5))
    clean = Image.alpha_composite(clean, glow)
    ink = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ink)
    for pts in curves:
        d.line(pts, fill=(145, 229, 255, 175), width=3)
        d.line(pts, fill=(213, 250, 255, 210), width=1)
        x, y = pts[-1]  # arrowhead at the LEFT end: wind opposes rightward travel
        d.polygon([(x - 5, y), (x + 21, y - 10), (x + 16, y), (x + 21, y + 10)],
                  fill=(190, 246, 255, 235))
    clean = Image.alpha_composite(clean, ink).convert("RGB")
    return resize_native(clean)


def clean_saha(im: Image.Image) -> Image.Image:
    """Crop out the rainbow fan; downsample the star into a dark atlas field."""
    im = im.convert("RGB")
    assert im.size == (1678, 937)
    crop = im.crop((90, 75, 970, 905))
    height = 728
    width = round(crop.width * height / crop.height)
    assert width <= crop.width and height <= crop.height
    crop = crop.resize((width, height), Image.Resampling.LANCZOS)
    yy, xx = np.mgrid[:SIZE[1], :SIZE[0]]
    radial = np.sqrt(((xx - 430) / 900)**2 + ((yy - 384) / 620)**2)
    t = np.clip(radial, 0, 1)[..., None]
    inner, outer = np.array([9, 25, 43]), np.array([1, 5, 13])
    canvas = Image.fromarray(np.uint8(inner * (1 - t) + outer * t), "RGB").convert("RGBA")
    rng = random.Random(1909)
    stars = Image.new("RGBA", SIZE, (0, 0, 0, 0))
    sd = ImageDraw.Draw(stars)
    for _ in range(125):
        x, y = rng.randrange(20, 1356), rng.randrange(16, 752)
        if x < 790 and 20 < y < 748:
            continue
        r = rng.choice((0.5, 0.7, 1.0, 1.2))
        sd.ellipse((x-r, y-r, x+r, y+r), fill=(175, 220, 255, rng.randrange(35, 125)))
    canvas = Image.alpha_composite(canvas, stars)
    my, mx = np.mgrid[:height, :width]
    # Elliptical falloff removes any rectangular crop boundary while retaining the whole limb.
    cx = width * 0.44
    rx = np.where(mx < cx, width * 0.44, width * 0.56)
    norm = np.sqrt(((mx - cx) / rx)**2 + ((my - height * 0.50) / (height * 0.50))**2)
    alpha = np.clip((1.0 - norm) / 0.10, 0, 1)
    alpha = alpha * alpha * (3 - 2 * alpha)
    mask = Image.fromarray(np.uint8(alpha * 255), "L")
    layer = Image.new("RGBA", SIZE, (0, 0, 0, 0))
    layer.paste(crop.convert("RGBA"), (28, 20), mask)
    return Image.alpha_composite(canvas, layer).convert("RGB")


AI_SPECS = [
    dict(id="01", key="meristematic_cells", source="meristematic_cells.png", active="rx/c9_tissues_ref_17_meristematic_cells.webp",
         subject="division_ready_meristem_cells", transform="native-copy"),
    dict(id="02", key="weather_prediction", source="weather_prediction.png", active="rx/c9_exploration_1_4_weather_prediction.webp",
         subject="weather_observation_prediction_uncertainty", transform="downsample-1679x937-to-1376x768; mild-unsharp-r0.7-p60-t2"),
    dict(id="03", key="cricket_ball_model", source="cricket_ball_model.png", active="rx/c9_exploration_1_2_cricket_point_mass.webp",
         subject="cricket_point_mass_simplification", transform="remove-offset-nontangent-launch-arrow-and-dashed-reference; downsample"),
    dict(id="04", key="bicycle_commute_model", source="bicycle_commute_model.png", active="rx/c9_exploration_1_2_bicycle_commute.webp",
         subject="bicycle_commute_time_model", transform="remove-tailwind-streamlines; draw-leftward-headwind; downsample"),
    dict(id="05", key="saha_star_model", source="saha_star_model.png", active="rx/c9_exploration_1_2_saha_stellar_model.webp",
         subject="saha_hot_gas_ionisation_schematic", transform="crop-out-rainbow-fan; feathered-downsampled-star-on-dark-field"),
    dict(id="06", key="mask_filtration", source="mask_filtration_science_v2.png", active="rx/c9_exploration_1_6_mask_filtration.webp",
         subject="interdisciplinary_mask_filtration", transform="native-copy-of-reviewed-v2-edit", editParent="mask_filtration_science.png"),
]
REJECT_SPECS = [
    ("07", "lotus_leaf_adaptation.png", "Duplicate/competing petiole-cutaway anatomy and crater-like surface rings cannot honestly serve as a clean leaf-adaptation reference; existing focused epidermis/parenchyma plates are used instead."),
    ("08", "lotus_leaf_adaptation_v2.png", "Plankton/bacteria-like debris and a severed block-cutaway appearance introduce misleading biological structures."),
    ("09", "breathing_volume_estimation.png", "The oversized spherical lower-lung cluster resembles a pathological mass rather than an honestly scaled alveolar sac; the breathing estimate is taught numerically without this render."),
    ("10", "mask_filtration_science.png", "Gold tadpole/worm-like particle cues are biologically misleading; superseded by separately screened mask_filtration_science_v2.png with smooth spherical aerosols."),
]
CLEANERS = {"native-copy": lambda im: resize_native(im),
            "downsample-1679x937-to-1376x768; mild-unsharp-r0.7-p60-t2": lambda im: resize_native(im).filter(ImageFilter.UnsharpMask(radius=0.7, percent=60, threshold=2)),
            "remove-offset-nontangent-launch-arrow-and-dashed-reference; downsample": clean_cricket,
            "remove-tailwind-streamlines; draw-leftward-headwind; downsample": clean_bicycle,
            "crop-out-rainbow-fan; feathered-downsampled-star-on-dark-field": clean_saha,
            "native-copy-of-reviewed-v2-edit": lambda im: resize_native(im)}


def gate(measured: dict, policy: dict) -> dict:
    assert measured["informativeTiles"] >= policy["minimumInformativeTiles"], measured
    assert measured["laplacianMedian"] >= policy["minimumInformativeTileLaplacianMedian"], measured
    assert measured["laplacianP25"] >= policy["minimumInformativeTileLaplacianP25"], measured
    return {
        "profile": policy["profile"],
        "minimumInformativeTiles": policy["minimumInformativeTiles"],
        "minimumLaplacianMedian": policy["minimumInformativeTileLaplacianMedian"],
        "minimumLaplacianP25": policy["minimumInformativeTileLaplacianP25"],
        "reviewBaseline": measured,
    }


def candidate_common(active: str, webp: Path, png: Path, policy: dict) -> dict:
    raw = webp.read_bytes()
    assert b"VP8L" in raw[:64] and b"VP8 " not in raw[:64]
    with Image.open(webp) as im:
        assert im.size == SIZE
        rgb_sha = sha(im.convert("RGB").tobytes())
        rgba_sha = sha(im.convert("RGBA").tobytes())
    return {
        "activeFile": active, "sha256": sha(raw), "bytes": len(raw),
        "width": 1376, "height": 768, "status": "TECHNICAL_CANDIDATE_PASS",
        "embeddedText": False, "scientificApproval": "PENDING", "ownerApproval": "PENDING",
        "decodedRgbSha256": rgb_sha, "decodedRgbaSha256": rgba_sha,
        "encoding": "VP8L", "upscaled": False,
        "detailGate": gate(detail(png, policy), policy),
    }


def main() -> None:
    FINAL.mkdir(parents=True, exist_ok=True)
    ai_items = []
    for spec in AI_SPECS:
        original = SRC / spec["source"]
        master = FINAL / (spec["key"] + ".png")
        cleaned = CLEANERS[spec["transform"]](Image.open(original))
        assert cleaned.size == SIZE
        cleaned.save(master, format="PNG", optimize=False)
        webp = ROOT / "assets/2d" / spec["active"]
        webp.parent.mkdir(parents=True, exist_ok=True)
        with Image.open(master) as im:
            im.save(webp, format="WEBP", lossless=True, quality=100, method=6, exact=True)
        row = dict(candidate_common(spec["active"], webp, master, AI_POLICY),
                   subject=spec["subject"], master=rel(master), masterSha256=file_sha(master),
                   originMaster=rel(original), originMasterSha256=file_sha(original),
                   deterministicTransform=spec["transform"], annotationKey=spec["key"])
        if spec.get("editParent"):
            parent = SRC / spec["editParent"]
            row["editParent"], row["editParentSha256"] = rel(parent), file_sha(parent)
        ai_items.append(row)
        print(f"VP8L {spec['active']} · {webp.stat().st_size:,} bytes · {spec['transform']}")
    for ident, filename, reason in REJECT_SPECS:
        master = SRC / filename
        ai_items.append({
            "id": ident, "master": rel(master), "masterSha256": file_sha(master),
            "status": "REJECTED_ANATOMY_HOLD", "embeddedText": None,
            "scientificApproval": "PENDING", "ownerApproval": "PENDING", "rejectionReason": reason,
        })
    ai_batch = {
        "schema": "anvexia/original-plate-batch/v1", "batchId": "visual-upgrade-001-ai",
        "chapter": ["c9_tissues", "c9_exploration"], "generator": "tools/build_visual_upgrade_001.py",
        "generationBudget": {"aiOutputsIncludingRejectedAndEdits": 10, "acceptedAiCandidates": 6,
                             "rejectedAiOutputs": 4, "additionalAiCallsAllowed": False},
        "masterStorage": {"repositoryTracked": False, "reason": "Ignored local PNG review masters; frozen shipped VP8L/RGB/RGBA hashes remain mandatory."},
        "artDirection": "Cell-direction dark-field scientific/medical-atlas plates; no printed labels, logos or copied NCERT artwork.",
        "syllabusReference": "NCERT Class IX Exploration Chapter 1 (iesc101.pdf) and Chapter 3 Tissues: concepts only.",
        "nativeDetailPolicy": AI_POLICY,
        "review": {"agentVisualAndScientificScreen": "COMPLETE_6_PASS_4_REJECT_AFTER_DETERMINISTIC_CORRECTION",
                   "scientificTeacherApproval": "PENDING", "ownerApproval": "PENDING",
                   "rightsStatus": "ORIGINAL_AI_ASSET_PROVENANCE_RECORDED_NO_THIRD_PARTY_ART"},
        "items": ai_items,
    }
    (ROOT / "authoring/visual_upgrade_001_ai.json").write_text(json.dumps(ai_batch, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    svg = ROOT / "authoring/exploration_diagrams/solar_eclipse_shadows.svg"
    png = ROOT / "assets/2d/gen/exploration_diagrams/solar_eclipse_shadows.png"
    assert svg.is_file() and png.is_file(), "run author_exploration_diagrams.py and render_exploration_diagrams.js first"
    webp = ROOT / "assets/2d/rx/c9_exploration_1_5_solar_eclipse_shadows.webp"
    with Image.open(png) as im:
        assert im.size == SIZE
        im.save(webp, format="WEBP", lossless=True, quality=100, method=6, exact=True)
    svg_row = dict(candidate_common("rx/c9_exploration_1_5_solar_eclipse_shadows.webp", webp, png, SVG_POLICY),
                   id="01", subject="solar_eclipse_tangent_shadow_model",
                   source=rel(svg), sourceSha256=file_sha(svg), renderedPng=rel(png), renderedPngSha256=file_sha(png),
                   printedTextPolicy="No printed text; all callouts are external bilingual arrows.", embeddedFont=[],
                   annotationKey="solar_eclipse")
    svg_batch = {
        "schema": "anvexia/diagram-plate-batch/v1", "batchId": "visual-upgrade-001-diagrams",
        "chapter": "c9_exploration", "generator": "tools/author_exploration_diagrams.py",
        "rasteriser": "tools/render_exploration_diagrams.js",
        "masterStorage": {"repositoryTracked": True, "reason": "Deterministic vector geometry is reviewable source; optional Chromium PNG render is ignored."},
        "artDirection": "Original tangent-exact dark-field eclipse geometry; no embedded labels and no scale deception.",
        "syllabusReference": "NCERT Class IX Exploration Chapter 1 Fig. 1.2 concept: an eclipse is a play of shadows, not a food-contamination mechanism.",
        "nativeDetailPolicy": SVG_POLICY,
        "review": {"agentVisualAndGeometryScreen": "COMPLETE_1_PASS", "scientificTeacherApproval": "PENDING",
                   "ownerApproval": "PENDING", "rightsStatus": "ORIGINAL_DETERMINISTIC_VECTOR_SOURCE_TRACKED"},
        "items": [svg_row],
    }
    (ROOT / "authoring/visual_upgrade_001_diagrams.json").write_text(json.dumps(svg_batch, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"VP8L {svg_row['activeFile']} · {webp.stat().st_size:,} bytes · tracked SVG")
    print("PASS visual-upgrade-001 build: 10 AI outputs accounted (6 pass + 4 reject) + 1 tracked SVG; no upscaling")


if __name__ == "__main__":
    main()
