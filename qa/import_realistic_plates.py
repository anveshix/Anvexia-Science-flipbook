#!/usr/bin/env python3
"""Exercise safe bootstrap and transactional, non-destructive upstream refreshes."""
import contextlib
import hashlib
import importlib.util
import io
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("plate_import", ROOT / "tools/import_realistic_plates.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
actual = json.loads((ROOT / "src/realistic_plates.json").read_text(encoding="utf-8"))
local = json.loads((ROOT / "src/local_illustrations.json").read_text(encoding="utf-8"))
chapter, section = "c9_exploration", "1.1"
active_files = {f for sections in actual["assets"].values() for files in sections.values() for f in files}
local_file = next(f for f in sorted(f for ss in local["assets"].values() for files in ss.values() for f in files)
                  if f in active_files and f in actual["credits"])
studio_file = "rx/c9_tissues_ref_11_botanical_research.webp"
native_file = "rx/c9_tissues_fig3_15_musculoskeletal.png"
retired_file = "rx/c9_tissues_3_4_fig34_annual_rings.webp"
_fx = json.loads((ROOT / "qa/fixtures/import_plate_fixtures.json").read_text(encoding="utf-8"))
held_native = _fx["heldNative"]  # real NCERT mirror files were deleted in the December 2026 cleanup; synthetic bytes below
assert studio_file in actual["assets"][chapter][section]
help_run = subprocess.run([sys.executable, str(ROOT / "tools/import_realistic_plates.py"), "--help"],
                          capture_output=True, text=True)
assert help_run.returncode == 0 and "--check" in help_run.stdout, "direct CLI entrypoint missing"


def tree_hashes(project):
    return {str(p.relative_to(project)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(project.rglob("*")) if p.is_file()}


def run_main(upstream, *flags):
    sys.argv = ["import_realistic_plates.py", str(upstream), *flags]
    with contextlib.redirect_stdout(io.StringIO()) as out:
        mod.main()
    return out.getvalue()


with tempfile.TemporaryDirectory() as tmp:
    tmp = Path(tmp)
    project, upstream = tmp / "project", tmp / "upstream"
    store = project / "assets/2d/rx"
    store.mkdir(parents=True)
    (project / "src").mkdir()
    for f in (local_file, studio_file):
        shutil.copy2(ROOT / "assets/2d" / f, project / "assets/2d" / f)
    from PIL import Image  # synthetic stand-ins for the deleted native/retired plates
    Image.new("RGB", (1000, 1500), (240, 230, 210)).save(project / "assets/2d" / native_file, "PNG")
    Image.new("RGB", (1408, 768), (200, 210, 220)).save(project / "assets/2d" / retired_file, "WEBP", lossless=True)
    (project / "src/local_illustrations.json").write_text(json.dumps({
        "assets": {chapter: {section: [local_file]}},
        "labels": {local_file: local["labels"][local_file]},
    }), encoding="utf-8")
    (upstream / "assets").mkdir(parents=True)
    images = upstream / "public/2d/class9/biology/images"
    images.mkdir(parents=True)
    shutil.copy2(ROOT / "assets/2d" / local_file, images / "test.webp")
    data = {"class9/biology": {"test": {"img": "images/test.webp", "title": "Test", "marks": [
        {"x": 50, "y": 50, "en": "Example", "hi": "उदाहरण"}
    ]}}}

    def write_upstream(payload):
        (upstream / "assets/va-2d.js").write_text("const DATA=" + json.dumps(payload) + ";\n", encoding="utf-8")

    write_upstream(data)
    (upstream / "public/2d/conditions.js").write_text("const VA_CONDS = {};\n", encoding="utf-8")
    mod.MAP = {chapter: {section: ["class9/biology/test"]}, "c9_tissues": {"3.7": ["class9/biology/test"]}}
    mod.EXTRA = {}
    imported_file = "rx/test.webp"
    imported_specs = mod.label_specs(data["class9/biology"]["test"])
    imported_meta_raw = (ROOT / "assets/2d" / local_file).read_bytes()
    _, imported_w, imported_h = mod.image_size(imported_meta_raw, imported_file)
    baseline = {
        "assets": {chapter: {section: [local_file, studio_file]},
                   "c9_tissues": {"3.7": [native_file]}},
        "labels": {local_file: local["labels"][local_file], studio_file: actual["labels"][studio_file],
                   native_file: held_native["labels"]},
        "credits": {local_file: actual["credits"][local_file], studio_file: actual["credits"][studio_file],
                    native_file: held_native["credit"]},
        "figureStudy": {native_file: held_native["study"]},
        "plateMeta": {
            local_file: dict(actual["plateMeta"][local_file]),
            studio_file: dict(actual["plateMeta"][studio_file]),
            native_file: held_native["plateMeta"],
        },
        "retiredPlates": {retired_file: {
            **_fx["retired"],
            "bytes": (project / "assets/2d" / retired_file).stat().st_size,
            "sha256": hashlib.sha256((project / "assets/2d" / retired_file).read_bytes()).hexdigest(),
            "bytesPreserved": True,
        }},
        "removedPlacements": list(actual["removedPlacements"]),
        "managedChapters": {"c9_tissues": "tools/sync_visual_plates.py"},
    }
    # Native-format historical fixture now represents pre-labelled art: empty
    # runtime labels are valid only with an explicit metadata contract.
    baseline["labels"][native_file] = []
    baseline["plateMeta"][native_file]["prelabeled"] = True
    baseline["plateMeta"][native_file]["labelMode"] = "printed-on-art"
    mod.ROOT, mod.OUT_JSON = project, project / "src/realistic_plates.json"

    # A historical MAP addition cannot silently reorder/extend an existing register.
    mod.OUT_JSON.write_text(json.dumps(baseline), encoding="utf-8")
    before = tree_hashes(project)
    try:
        run_main(upstream)
        raise AssertionError("placement candidate was not refused")
    except mod.UpstreamDriftError as exc:
        assert exc.report["placementCandidates"][0]["plate"] == imported_file
    assert tree_hashes(project) == before, "refused placement mutated the project"

    # Record a reviewed adoption explicitly, then prove refresh is read-only and idempotent.
    shutil.copy2(images / "test.webp", project / "assets/2d" / imported_file)
    baseline["assets"][chapter][section] = [local_file, imported_file, studio_file]
    baseline["labels"][imported_file] = imported_specs
    baseline["credits"][imported_file] = mod.UPSTREAM_RIGHTS_NOTICE
    baseline["plateMeta"][imported_file] = {"width": imported_w, "height": imported_h, "format": "webp",
                                            "labelWidth": imported_w, "labelHeight": imported_h}
    mod.OUT_JSON.write_text(json.dumps(baseline), encoding="utf-8")
    before = tree_hashes(project)
    for _ in range(2):
        message = run_main(upstream, "--check")
        assert "PASS import_realistic_plates refresh" in message and "zero writes" in message
        assert tree_hashes(project) == before, "refresh wrote to an unchanged project"
        result = json.loads(mod.OUT_JSON.read_text(encoding="utf-8"))
        assert result["assets"][chapter][section] == [local_file, imported_file, studio_file]
        assert result["assets"]["c9_tissues"] == {"3.7": [native_file]}
        assert result["labels"][local_file] == local["labels"][local_file]
        assert result["labels"][studio_file] == actual["labels"][studio_file]
        assert result["figureStudy"][native_file] == held_native["study"]
        assert result["labels"][native_file] == [] and result["plateMeta"][native_file]["prelabeled"] is True
        assert result["credits"][studio_file] == actual["credits"][studio_file]
        assert result["plateMeta"][native_file]["height"] > result["plateMeta"][native_file]["width"]
        assert (store / Path(retired_file).name).read_bytes() == (project / "assets/2d" / retired_file).read_bytes()

    def assert_refused(category, expected_plate):
        snapshot = tree_hashes(project)
        try:
            run_main(upstream)
            raise AssertionError(category + " was not refused")
        except mod.UpstreamDriftError as exc:
            assert any(row["plate"] == expected_plate for row in exc.report[category]), (category, exc.report)
        assert tree_hashes(project) == snapshot, category + " mutated project files"

    # Changed bytes, changed reviewed labels and an in-repo name collision are all fail-closed.
    shutil.copy2(ROOT / "assets/2d" / studio_file, images / "test.webp")
    assert_refused("byteDrift", imported_file)
    shutil.copy2(ROOT / "assets/2d" / local_file, images / "test.webp")
    changed_labels = json.loads(json.dumps(data))
    changed_labels["class9/biology"]["test"]["marks"][0]["en"] = "Changed upstream label"
    write_upstream(changed_labels)
    assert_refused("labelDrift", imported_file)
    collision_key = Path(studio_file).stem
    collision = {"class9/biology": {collision_key: data["class9/biology"]["test"]}}
    write_upstream(collision)
    mod.MAP = {chapter: {section: ["class9/biology/" + collision_key]}}
    assert_refused("filenameCollisions", studio_file)

    # Bootstrap is still available for a new register, is idempotent, and never overwrites collisions.
    write_upstream(data)
    mod.MAP = {chapter: {section: ["class9/biology/test"]}}
    bootstrap = tmp / "bootstrap"
    (bootstrap / "assets/2d/rx").mkdir(parents=True)
    (bootstrap / "src").mkdir()
    mod.ROOT, mod.OUT_JSON = bootstrap, bootstrap / "src/realistic_plates.json"
    shutil.copy2(ROOT / "assets/2d" / studio_file, bootstrap / "assets/2d" / imported_file)
    collision_hash = tree_hashes(bootstrap)
    try:
        run_main(upstream)
        raise AssertionError("bootstrap overwrote a collision")
    except ValueError as exc:
        assert "refuses to overwrite" in str(exc)
    assert tree_hashes(bootstrap) == collision_hash and not mod.OUT_JSON.exists()
    (bootstrap / "assets/2d" / imported_file).unlink()
    assert "resolvable plates" in run_main(upstream, "--check") and not mod.OUT_JSON.exists()
    first = None
    for _ in range(2):
        run_main(upstream)
        raw = mod.OUT_JSON.read_bytes()
        if first is not None:
            assert raw == first
        first = raw
    seeded = json.loads(first)
    assert seeded["assets"][chapter][section] == [imported_file]
    assert seeded["credits"][imported_file] == mod.UPSTREAM_RIGHTS_NOTICE

print("PASS import_realistic_plates: CLI + idempotent bootstrap; refresh preserves local/upstream/studio/native plates, "
      "portrait geometry, studies, managed mappings, credits and retirements; placements/bytes/labels/collisions fail closed with zero writes")
