#!/usr/bin/env python3
"""Exercise the ZIP audit against missing/corrupted native plates and HTTP extraction.

Run after `npm run publish`; skip if no archive exists in a normal source-only QA run.
"""
from collections import Counter
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.request import urlopen
import json
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parent.parent
ZIP = ROOT / "eduverse-publish.zip"
AUDIT = ROOT / "qa/audit_draft_integration.py"

if not ZIP.is_file():
    print("SKIP publish_archive_regression: run npm run publish first")
    raise SystemExit(0)

mapping = json.loads((ROOT / "src/realistic_plates.json").read_text(encoding="utf-8"))["assets"]
plates = sorted({"assets/2d/" + name for sections in mapping.values() for files in sections.values() for name in files})
assert len(plates) == 475, f"Expected 475 active plates, got {len(plates)}"
assert all(n.endswith(".webp") for n in plates), "Active reader must ship native WebP only"
manifest = json.loads((ROOT / "src/realistic_plates.json").read_text(encoding="utf-8"))
prelabeled_webp = next("assets/2d/" + n for n, meta in manifest["plateMeta"].items()
                       if meta.get("prelabeled") and "assets/2d/" + n in plates)
candidate_webp = next("assets/2d/" + n for n, meta in manifest["plateMeta"].items()
                      if meta.get("allowUpscale") is False)
formats = Counter(Path(n).suffix.lower() for n in plates)


def audit(path):
    return subprocess.run([sys.executable, str(AUDIT), "--zip", str(path), "--require-zip", "--no-http"],
                          cwd=ROOT, capture_output=True, text=True)


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


with TemporaryDirectory(prefix="sciflip-package-test-") as tmp:
    tmp = Path(tmp)
    missing_zip = audit(tmp / "does-not-exist.zip")
    assert missing_zip.returncode != 0 and "Required ZIP missing" in missing_zip.stderr
    cases = (
        ("missing-plate", plates[0], "ZIP missing"),
        ("corrupt-plate", plates[0], "ZIP content mismatch"),
        ("missing-prelabeled-webp", prelabeled_webp, "ZIP missing"),
        ("corrupt-original-candidate-webp", candidate_webp, "ZIP content mismatch"),
        ("missing-3d-model", "assets/3d/engine.js", "different 3D models"),
        ("corrupt-3d-model", "assets/3d/cell.js", "older 3D model"),
    )
    for kind, target, expected in cases:
        modified = tmp / (kind + ".zip")
        with zipfile.ZipFile(ZIP) as src, zipfile.ZipFile(modified, "w", zipfile.ZIP_STORED) as dst:
            for info in src.infolist():
                if info.filename == target and kind.startswith("missing"):
                    continue
                data = src.read(info.filename)
                if info.filename == target and kind.startswith("corrupt"):
                    data += b"modified"
                dst.writestr(info.filename, data)
        result = audit(modified)
        assert result.returncode != 0 and expected in result.stderr, (kind, result.stdout, result.stderr)
        modified.unlink()

    unexpected_legacy = tmp / "unexpected-legacy-jpeg.zip"
    legacy_path = "assets/2d/c9_tissues/3-01-what-tissue.jpg"
    with zipfile.ZipFile(ZIP) as src, zipfile.ZipFile(unexpected_legacy, "w", zipfile.ZIP_STORED) as dst:
        for info in src.infolist():
            dst.writestr(info.filename, src.read(info.filename))
        dst.writestr(legacy_path, b"retired legacy image must not ship")
    result = audit(unexpected_legacy)
    assert result.returncode != 0 and "ZIP restored deleted legacy assets" in result.stderr, (
        "deleted legacy JPEG was accepted", result.stdout, result.stderr)
    unexpected_legacy.unlink()

    extracted = tmp / "extracted"
    with zipfile.ZipFile(ZIP) as z:
        names = set(z.namelist())
        for source_name, target in (
            ("CREDITS.md", "review/CREDITS.md"),
            ("authoring/tissues_visual_map.json", "review/tissues/tissues_visual_map.json"),
            ("authoring/tissues_reference_batch2_annotations.json", "review/tissues/tissues_reference_batch2_annotations.json"),
            ("authoring/tissues_diagrams.json", "review/tissues/tissues_diagrams.json"),
            ("authoring/generated_visual_quality_policy.json", "review/tissues/generated_visual_quality_policy.json"),
            ("authoring/tissues_visual_upgrade_007_ai.json", "review/tissues/tissues_visual_upgrade_007_ai.json"),
            ("authoring/tissues_visual_upgrade_007_annotations.json", "review/tissues/tissues_visual_upgrade_007_annotations.json"),
            ("authoring/tissues_visual_upgrade_007_review.json", "review/tissues/tissues_visual_upgrade_007_review.json"),
            ("vendor/diagram-sans-LICENSE.txt", "review/tissues/diagram-sans-LICENSE.txt"),
        ):
            assert target in names and z.read(target) == (ROOT / source_name).read_bytes(), target
        packaged_svgs = sorted(n for n in names if n.startswith("review/tissues/diagrams/") and n.endswith(".svg"))
        assert len(packaged_svgs) == 18, f"Expected 18 tracked SVG review masters, got {len(packaged_svgs)}"
        for target in packaged_svgs:
            source = ROOT / "authoring/tissues_diagrams" / Path(target).name
            assert z.read(target) == source.read_bytes(), target
        z.extractall(extracted)
        non_runtime_media = sorted(n for n in names if n.startswith("assets/2d/") and
                                   not n.startswith("assets/2d/rx/"))
        assert not non_runtime_media, f"Unexpected deleted media in archive: {non_runtime_media[:5]}"
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(extracted)))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        for ref in ["index.html", *plates]:
            with urlopen(f"http://127.0.0.1:{server.server_port}/" + ref, timeout=5) as response:
                assert response.read() == (ROOT / ref).read_bytes(), ref
    finally:
        server.shutdown()
        server.server_close()
        thread.join()

print(f"PASS publish_archive_regression: missing/corrupt active plates and restored legacy assets rejected; "
      f"extracted HTTP serves index + {len(plates)} active WebP plates "
      f"{dict(sorted(formats.items()))} byte-for-byte")
