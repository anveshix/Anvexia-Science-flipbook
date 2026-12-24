#!/usr/bin/env python3
"""Audit every runtime draft mapping, rollout row, label entry, and 2D asset.

Checks two deliberately different scopes:
- Historical metadata snapshot: 288 ROLLOUT_STATUS.csv rows across 33 chapters,
  exact legacy EVRASTER keys/order, 296 deleted JPEG references and 681 hotspots.
- Active reader: all 475 realistic plates across 389 plated sections,
  decoded against plateMeta, plus optional ZIP and local HTTP byte parity.
ROLLOUT_STATUS.csv is a metadata-only historical snapshot (26 curated Carbon/Light,
31 expanded Tissues, and 16 expanded Motion sections are intentionally outside its
288 rows); its deleted JPEGs are not restored to the reader or publish archive.
"""
from pathlib import Path
import argparse
import csv
import hashlib
import json
import struct
import sys
import urllib.error
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from plate_formats import ALLOWED_EXTENSIONS, image_size

BASE = ROOT if (ROOT / "ROLLOUT_STATUS.csv").exists() else (ROOT.parent / "eduverse_2d_assets")
TOPIC_AUDIT = (ROOT / "eduverse_topic_audit") if (ROOT / "eduverse_topic_audit").exists() else (ROOT.parent / "eduverse_topic_audit")
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--zip", type=Path, default=ROOT / "eduverse-publish.zip", help="ZIP to verify, if present")
parser.add_argument("--require-zip", action="store_true", help="Fail rather than skip if ZIP is missing")
parser.add_argument("--no-http", action="store_true", help="Do not probe a local server")
args = parser.parse_args()


js = (ROOT / "src/app.js").read_text(encoding="utf-8")
raw = js.split("const EVRASTER = (() => {", 1)[1].split("  const assets = ", 1)[1].split("\n};", 1)[0] + "\n}"
assets = json.loads(raw)

label_data = json.loads((ROOT / "src/label_data.json").read_text(encoding="utf-8"))
assert len(label_data) == 296, f"Expected 296 label_data keys, got {len(label_data)}"
assert sum(len(v) for v in label_data.values()) == 681, "Expected 681 hotspots in label_data.json"

with (BASE / "ROLLOUT_STATUS.csv").open(encoding="utf-8-sig", newline="") as f:
    rows = list(csv.DictReader(f))
assert len({(r["chapter_id"], r["section"]) for r in rows}) == len(rows) == 288

status = {(r["chapter_id"], r["section"]): r for r in rows if r["asset_generation_status"] == "AI_DRAFT_REVIEW_PENDING"}
keys = {(chapter, section) for chapter, group in assets.items() for section in group}
assert len(assets) == 33, f"Expected 33 chapters in EVRASTER, got {len(assets)}"
assert keys == set(status), (sorted(keys - set(status)), sorted(set(status) - keys))

refs = []
short_keys = []
for chapter, section in sorted(keys):
    row = status[chapter, section]
    assert row["integrated_in_main_app"] == "DRAFT_ONLY"
    assert row["toggle_2d_currently_enabled"] == "True"
    paths = [chapter + "/" + name for name in assets[chapter][section]]
    assert paths == row["asset_file"].split("; "), (chapter, section, paths, row["asset_file"])
    for path in paths:
        f = ROOT / "assets/2d" / path
        # legacy composite JPEGs were deleted from disk (2026-12 cleanup); metadata only
        assert not f.exists(), f"legacy composite should stay deleted: {f}"
        refs.append("assets/2d/" + path)
        short_keys.append(path)

assert len(refs) == len(set(refs)) == 296
assert set(short_keys) == set(label_data.keys()), "Mismatch between EVRASTER assets and label_data.json"

realistic = json.loads((ROOT / "src/realistic_plates.json").read_text(encoding="utf-8"))
realistic_refs = set()
realistic_sections = set()
plate_meta = realistic.get("plateMeta") or {}
for chapter, sections in realistic["assets"].items():
    for section, files in sections.items():
        assert files, f"Empty active plate list: {chapter}/{section}"
        realistic_sections.add((chapter, section))
        for name in files:
            path = Path(name)
            assert (len(path.parts) == 2 and path.parts[0] == "rx" and
                    path.suffix.lower() in ALLOWED_EXTENSIONS and path.as_posix() == name), name
            ref = "assets/2d/" + name
            f = ROOT / ref
            assert f.is_file() and not f.is_symlink(), ref
            kind, width, height = image_size(f.read_bytes(), name)
            meta = plate_meta.get(name) or {}
            assert (meta.get("format"), meta.get("width"), meta.get("height")) == (kind, width, height), name
            realistic_refs.add(ref)
policy_universe = {(w, sec) for w, rows in (realistic.get("sectionVisualPolicy") or {}).items() for sec in rows}
realistic_universe = realistic_sections | policy_universe
assert len(realistic["assets"]) == 33 and len(realistic_universe) == 389 and len(realistic_sections) == 389
assert len(realistic_refs) == 475, f"Expected 475 active plates, got {len(realistic_refs)}"
assert keys <= realistic_universe, "Legacy snapshot contains a section absent from the active/policy register"
outside_snapshot = len(realistic_universe - keys)
assert outside_snapshot == 101, f"Expected 26 curated + 31 expanded Tissues + 16 Motion + 14 Chapter 5 mixtures + 12 Chapter 6 forces sections outside snapshot, got {outside_snapshot}"

zpath = args.zip
if args.require_zip:
    assert zpath.is_file(), f"Required ZIP missing: {zpath}"
if zpath.exists():
    with zipfile.ZipFile(zpath) as z:
        assert z.testzip() is None
        names = z.namelist()
        assert len(names) == len(set(names)), "Duplicate ZIP entries"
        non_runtime_assets = {n for n in names if n.startswith("assets/2d/") and not n.startswith("assets/2d/rx/")}
        assert not non_runtime_assets, f"ZIP restored deleted legacy assets: {sorted(non_runtime_assets)[:5]}"
        missing = realistic_refs - set(names)
        assert not missing, f"ZIP missing {len(missing)} active plates: {sorted(missing)[:5]}"
        assert z.read("index.html") == (ROOT / "index.html").read_bytes()
        models = {"assets/3d/" + p.name: p.read_bytes() for p in (ROOT / "assets/3d").glob("*.js")}
        assert models and {n for n in names if n.startswith("assets/3d/")} == set(models), "ZIP and assets/3d list different 3D models"
        assert all(z.read(n) == body for n, body in models.items()), "ZIP holds an older 3D model"
        if (ROOT / "publish/index.html").exists():
            assert z.read("index.html") == (ROOT / "publish/index.html").read_bytes()
        assert z.read("review/ROLLOUT_STATUS.csv") == (BASE / "ROLLOUT_STATUS.csv").read_bytes()
        assert z.read("review/CONCEPT_TRACKER_FIRST_PASS.csv") == (TOPIC_AUDIT / "CONCEPT_TRACKER_FIRST_PASS.csv").read_bytes()
        review_evidence = {
            "review/PLATE_APPROVAL.md": ROOT / "docs/PLATE_APPROVAL.md",
            "review/plate_approval.json": ROOT / "src/plate_approval.json",
            "review/tissues/license_verification.json": ROOT / "authoring/tissues_source/license_verification.json",
            "review/tissues/asset_sources.json": ROOT / "authoring/tissues_source/asset_sources.json",
            "review/tissues/generated_visual_quality_policy.json": ROOT / "authoring/generated_visual_quality_policy.json",
            "review/tissues/tissues_visual_upgrade_007_ai.json": ROOT / "authoring/tissues_visual_upgrade_007_ai.json",
            "review/tissues/tissues_visual_upgrade_007_annotations.json": ROOT / "authoring/tissues_visual_upgrade_007_annotations.json",
            "review/tissues/tissues_visual_upgrade_007_review.json": ROOT / "authoring/tissues_visual_upgrade_007_review.json",
            "review/mixtures/c9_mixtures_batch_001_ai.json": ROOT / "authoring/c9_mixtures_batch_001_ai.json",
            "review/mixtures/c9_mixtures_batch_001_annotations.json": ROOT / "authoring/c9_mixtures_batch_001_annotations.json",
        }
        for target, source in review_evidence.items():
            assert target in names and z.read(target) == source.read_bytes(), f"ZIP review evidence mismatch: {target}"
        for ref in realistic_refs:
            assert z.read(ref) == (ROOT / ref).read_bytes(), f"ZIP content mismatch: {ref}"

http_checked = False
if not args.no_http:
    try:
        root_bytes = urllib.request.urlopen("http://127.0.0.1:8080/", timeout=3).read()
    except (urllib.error.URLError, TimeoutError):
        root_bytes = None
    if root_bytes is not None:
        assert root_bytes == (ROOT / "index.html").read_bytes()
        for ref in sorted(realistic_refs):  # legacy composites were deleted (2026-12 cleanup)
            assert urllib.request.urlopen("http://127.0.0.1:8080/" + ref, timeout=5).read() == (ROOT / ref).read_bytes(), ref
        http_checked = True

print(
    f"PASS audit_draft_integration: legacy snapshot {len(keys)} spreads / {len(assets)} chapters · "
    f"{len(refs)} deleted JPEG references retained as metadata · {sum(len(v) for v in label_data.values())} hotspots · "
    f"{outside_snapshot} active sections intentionally outside snapshot (26 curated + 31 expanded Tissues + 16 Motion + 14 mixtures + 12 forces); "
    f"active reader {len(realistic_refs)} native-format plates / {len(realistic_sections)} plated + {len(realistic_universe-realistic_sections)} hold/text sections; "
    f"ZIP={'verified (active plates + review metadata)' if zpath.exists() else 'skipped'}; "
    f"HTTP(:8080)={'verified' if http_checked else 'skipped'}."
)
print("Index SHA-256:", hashlib.sha256((ROOT / "index.html").read_bytes()).hexdigest())
if zpath.exists():
    print("ZIP SHA-256:  ", hashlib.sha256(zpath.read_bytes()).hexdigest())
