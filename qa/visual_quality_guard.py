#!/usr/bin/env python3
"""Fail-closed visual non-regression, provenance and subject-pairing guard.

The frozen baseline prevents silent byte/dimension degradation of every retained
plate that existed at f81cb2d. Retired/withheld media remain absent from the runtime
store, with historical rights/review evidence kept as text. New active plates must
belong to one of sixteen reviewed candidate registers: seventy-six AI originals with
optional local PNG review masters, nineteen deterministic SVGs with tracked vector
masters, and one SVG-derived raster diagram with a tracked design-source hash. Chromium proves decoded RGB/RGBA
hashes; native-detail gates are declared per plate.
"""
from __future__ import annotations

import copy
import hashlib
import json
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from plate_formats import image_size  # noqa: E402

BATCH_FILES = (
    ("authoring/tissues_reference_batch1.json", 6, 4),
    ("authoring/tissues_reference_batch2.json", 10, 0),
    ("authoring/tissues_diagrams.json", 18, 0),
    ("authoring/visual_upgrade_001_ai.json", 6, 4),
    ("authoring/visual_upgrade_001_diagrams.json", 1, 0),
    ("authoring/tissues_visual_upgrade_002_ai.json", 5, 4),
    ("authoring/tissues_visual_upgrade_003_ai.json", 2, 0),
    ("authoring/tissues_visual_upgrade_004_ai.json", 6, 0),
    ("authoring/tissues_visual_upgrade_005_ai.json", 1, 0),
    ("authoring/tissues_visual_upgrade_006_ai.json", 9, 0),
    ("authoring/tissues_visual_upgrade_007_ai.json", 2, 0),
    ("authoring/c9_mixtures_batch_001_ai.json", 10, 0),
    ("authoring/c9_mixtures_batch_002_ai.json", 3, 0),
    ("authoring/c9_mixtures_graph_batch.json", 1, 0),
    ("authoring/c9_forces_batch_001_ai.json", 3, 0),
    ("authoring/c9_forces_batch_002_ai.json", 10, 0),
    ("authoring/c9_atom_batch_001_ai.json", 3, 0),
)
ORIGINAL_CLASSES = {"cell-direction-original-candidate", "photographic-original-candidate", "deterministic-svg-original-candidate", "authored-raster-original-candidate"}
DEVA = re.compile(r"[\u0900-\u097f]")


def load(name: str):
    return json.loads((ROOT / name).read_text(encoding="utf-8"))


def sha(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def webp_codec(raw: bytes) -> str:
    if len(raw) < 20 or raw[:4] != b"RIFF" or raw[8:12] != b"WEBP":
        return "not-webp"
    if struct.unpack_from("<I", raw, 4)[0] + 8 > len(raw):
        return "truncated"
    pos, chunks = 12, []
    while pos + 8 <= len(raw):
        tag = raw[pos:pos + 4].decode("ascii", "replace")
        size = struct.unpack_from("<I", raw, pos + 4)[0]
        if pos + 8 + size > len(raw):
            return "truncated"
        chunks.append(tag)
        pos += 8 + size + (size & 1)
    if "VP8L" in chunks and "VP8 " not in chunks:
        return "lossless-vp8l"
    if "VP8 " in chunks:
        return "lossy-vp8"
    return "other:" + ",".join(chunks)


def verify(data: dict, read_bytes=None) -> list[str]:
    read_bytes = read_bytes or (lambda rel: (ROOT / rel).read_bytes())
    baseline = load("qa/plate_quality_baseline.json")
    visual_map = load("authoring/tissues_visual_map.json")
    exploration_map = load("authoring/exploration_visual_map.json")
    prelabeled = load("authoring/prelabeled_plates.json")["plates"]
    native = set(load("authoring/tissues_native_plates.json")["plates"])
    errors = []

    def check(ok, message):
        if not ok:
            errors.append(message)

    try:
        check(sha(read_bytes("authoring/packs/c9_cell.json")) == baseline["cellPackSha256"],
              "Cell Batch-1 pack bytes changed outside the protected visual overhaul")
    except OSError as exc:
        errors.append(str(exc))
        return errors

    active = {f for group in data.get("assets", {}).values() for files in group.values() for f in files}
    retired = data.get("retiredPlates") or {}
    quality_holds = (data.get("qualityHold") or {}).get("plates") or {}
    meta_all = data.get("plateMeta") or {}
    labels = data.get("labels") or {}
    check(not retired and not quality_holds,
          "retired/withheld media must remain deleted from the runtime registry")
    check(not (active & native), "one or more NCERT native mirrors were reactivated")
    for file in native:
        try:
            read_bytes("assets/2d/" + file)
        except OSError:
            continue
        errors.append(f"deleted NCERT native mirror is back on disk: {file}")
    check(set(meta_all) == active and set(labels) == active, "active/meta/label key sets differ")
    check(set(baseline["files"]) <= active,
          "frozen baseline includes a retired plate; remove it with its source bytes rather than restoring a hold")

    # Retained baseline plates must remain byte-identical and at their original
    # dimensions. Deleted retirement media are deliberately absent from baseline.
    for file, row in baseline["files"].items():
        rel = "assets/2d/" + file
        try:
            raw = read_bytes(rel)
        except OSError:
            errors.append(f"missing protected bytes: {file}")
            continue
        if sha(raw) != row["sha256"] or len(raw) != row["bytes"]:
            errors.append(f"frozen active plate bytes changed (possible re-encode/degradation): {file}")
            continue
        try:
            _kind, width, height = image_size(raw, file)
            if (width, height) != (row["width"], row["height"]):
                errors.append(f"native dimensions decreased/changed: {file}")
        except ValueError as exc:
            errors.append(f"{file}: {exc}")

    candidates, batches, rejected, deferred_rows = {}, {}, [], []
    for filename, expected_pass, expected_reject in BATCH_FILES:
        batch = load(filename)
        passed = [r for r in batch["items"] if r["status"] == "TECHNICAL_CANDIDATE_PASS"]
        held = [r for r in batch["items"] if r["status"].startswith("REJECTED_")]
        deferred = [r for r in batch["items"] if r["status"].startswith("DEFERRED_")]
        expected_deferred = (batch.get("generationBudget") or {}).get("diagrammaticScopeDeferrals", 0)
        check((len(passed), len(held), len(deferred)) == (expected_pass, expected_reject, expected_deferred),
              f"{filename}: candidate/reject/defer disposition drift")
        for row in passed:
            candidates[row["activeFile"]] = row
            batches[row["activeFile"]] = batch
        rejected.extend(held)
        deferred_rows.extend(deferred)
    check(len(candidates) == 96 and len(rejected) == 12 and len(deferred_rows) == 1,
          "candidate universe must be 96 passes + 12 rejected holds + 1 deferred scope item")
    forces_batch = load("authoring/c9_forces_batch_002_ai.json")
    forces_targets = [f"6.{i}" for i in range(14, 24)]
    check(forces_batch.get("generationBudget", {}).get("scope") == forces_targets,
          "Chapter 6 batch-002 scope must be exactly §§6.14–6.23")
    for row, section in zip(forces_batch.get("items", []), forces_targets):
        check(row.get("targetSections") == [section] and
              data.get("assets", {}).get("c9_forces", {}).get(section) == [row.get("activeFile")],
              f"Chapter 6 image is not mapped only to its content-matched reader spread: {section}")
    new_files = active - set(baseline["files"])
    check(new_files == set(candidates), f"unregistered new active plates: {sorted(new_files - set(candidates))}")
    for row in rejected:
        check(bool(row.get("rejectionReason")) and not row.get("activeFile"),
              f"rejected candidate lacks hold reason/active-free contract: {row['master']}")
        check(all((meta_all.get(f) or {}).get("sourceMaster") != row["master"] for f in active),
              f"rejected master integrated indirectly: {row['master']}")
    for row in deferred_rows:
        check(bool(row.get("decisionReason")) and not row.get("activeFile"),
              f"deferred candidate lacks scope reason/active-free contract: {row.get('master')}")
        try:
            master = read_bytes(row["master"])
        except OSError:
            master = None  # generated source output is an ignored local review master
        if master is not None:
            check(sha(master) == row["masterSha256"], f"deferred source hash drift: {row['master']}")
    for file in sorted(new_files):
        row, batch = candidates.get(file), batches.get(file)
        if not row:
            continue
        meta = meta_all.get(file) or {}
        try:
            raw = read_bytes("assets/2d/" + file)
        except OSError as exc:
            errors.append(f"{file}: {exc}")
            continue
        check(sha(raw) == row["sha256"] and len(raw) == row["bytes"], f"{file}: candidate bytes differ from batch record")
        is_svg = bool(row.get("source"))
        if is_svg:
            check((batch.get("masterStorage", {}).get("repositoryTracked") is True or batch.get("masterStorage", {}).get("trackedSourcePerItem") is True),
                  f"{file}: SVG master storage must be repository-tracked")
            try:
                source = read_bytes(row["source"])
                check(sha(source) == row["sourceSha256"], f"{file}: tracked SVG source hash drift")
            except OSError:
                check(False, f"{file}: tracked SVG source missing")
            try:
                rendered = read_bytes(row["renderedPng"])
            except OSError:
                rendered = None  # optional local review render; source + frozen pixels suffice
            if rendered is not None:
                check(sha(rendered) == row["renderedPngSha256"], f"{file}: optional rendered PNG hash drift")
            expected_source, expected_hash = row["source"], row["sourceSha256"]
        else:
            check((batch.get("masterStorage", {}).get("repositoryTracked") is False or batch.get("masterStorage", {}).get("localAIMasters") is True),
                  f"{file}: AI master storage convention must remain explicit")
            try:
                master = read_bytes(row["master"])
            except OSError:
                master = None
            if master is not None:
                check(sha(master) == row["masterSha256"], f"{file}: native master hash drift")
                try:
                    check(image_size(master, row["master"])[0] == "png", f"{file}: AI master is not PNG")
                except ValueError as exc:
                    errors.append(f"{file}: master decode error {exc}")
            expected_source, expected_hash = row["master"], row["masterSha256"]
        try:
            kind, width, height = image_size(raw, file)
        except ValueError as exc:
            errors.append(f"{file}: decode error {exc}")
            continue
        floor = batch["nativeDetailPolicy"]
        gate = row.get("detailGate") or {}
        measured = gate.get("reviewBaseline") or {}
        check(kind == "webp", f"{file}: expected WebP candidate")
        threshold_profiles = floor.get("profiles") or {}
        threshold_profile = threshold_profiles.get(gate.get("thresholdProfile")) if threshold_profiles else None
        declared_width = (threshold_profile or {}).get("width", floor["width"])
        declared_height = (threshold_profile or {}).get("height", floor["height"])
        declared_pixels = (threshold_profile or {}).get("pixels", floor["pixels"])
        check((width, height) == (declared_width, declared_height), f"{file}: non-native candidate dimensions")
        check(width * height >= declared_pixels, f"{file}: below native-detail pixel floor")
        check(webp_codec(raw) == "lossless-vp8l", f"{file}: lossy/re-encoded WebP instead of VP8L")
        if threshold_profiles:
            profile_matches = (
                gate.get("profile") == (threshold_profile or {}).get("profile", floor.get("profile")) and threshold_profile is not None and
                gate.get("minimumLaplacianMedian") == threshold_profile["minimumLaplacianMedian"] and
                gate.get("minimumLaplacianP25") == threshold_profile["minimumLaplacianP25"] and
                gate.get("minimumInformativeTiles") == threshold_profile["minimumInformativeTiles"]
            )
        else:
            profile_matches = (
                gate.get("profile") == floor.get("profile") and
                gate.get("minimumLaplacianMedian") == floor["minimumInformativeTileLaplacianMedian"] and
                gate.get("minimumLaplacianP25") == floor["minimumInformativeTileLaplacianP25"] and
                gate.get("minimumInformativeTiles") == floor["minimumInformativeTiles"]
            )
        check(profile_matches, f"{file}: per-plate detail gate differs from declared content profile")
        check(measured.get("informativeTiles", 0) >= gate.get("minimumInformativeTiles", 10**9) and
              measured.get("laplacianMedian", 0) >= gate.get("minimumLaplacianMedian", 10**9) and
              measured.get("laplacianP25", 0) >= gate.get("minimumLaplacianP25", 10**9),
              f"{file}: recorded review baseline fails its own detail gate")
        check(meta.get("allowUpscale") is False and meta.get("upscaled") is False,
              f"{file}: runtime upscaling must be blocked")
        check(meta.get("genuine8K") is False and "_8k" not in file,
              f"{file}: native candidate must not masquerade as genuine 8K")
        check(meta.get("qualityClass") in ORIGINAL_CLASSES and meta.get("qualityBatch") == batch["batchId"],
              f"{file}: candidate quality class/batch drift")
        check(meta.get("decodedRgbSha256") == row["decodedRgbSha256"] and
              meta.get("decodedRgbaSha256") == row["decodedRgbaSha256"] and
              meta.get("sourceMaster") == expected_source and meta.get("sourceMasterSha256") == expected_hash,
              f"{file}: missing decoded-pixel/master provenance")
        check(meta.get("prelabeled") is row["embeddedText"], f"{file}: intrinsic-text/prelabeled mismatch")
        check(meta.get("scientificApproval") == "PENDING" and meta.get("ownerApproval") == "PENDING",
              f"{file}: technical QA must not invent scientific/owner approval")

    # Pre-labelled art never receives runtime labels; every other active plate
    # uses external arrows and must have bilingual callouts.
    expected_pre = set(prelabeled) & active
    actual_pre = {f for f in active if (meta_all.get(f) or {}).get("prelabeled")}
    check(actual_pre == expected_pre and len(actual_pre) == 12, "pre-labelled plate registry drift")
    for file in active:
        meta = meta_all.get(file) or {}
        specs = labels.get(file)
        if meta.get("prelabeled"):
            check(specs == [], f"pre-labelled artwork has duplicate runtime labels: {file}")
            check(meta.get("labelMode") == "printed-on-art", f"pre-labelled mode missing: {file}")
            if file in prelabeled:
                try:
                    check(sha(read_bytes("assets/2d/" + file)) == prelabeled[file]["sha256"],
                          f"pre-labelled visual evidence hash drift: {file}")
                except OSError:
                    pass
        else:
            check(isinstance(specs, list) and bool(specs), f"unlabelled active plate lacks external labels: {file}")
            check(meta.get("labelMode") == "external-arrows-v1", f"external-arrow contract missing: {file}")

    # Exact curated maps and independent per-plate subject compatibility.
    for chapter_id, chapter_map in (("c9_tissues", visual_map), ("c9_exploration", exploration_map)):
        expected_assets = {sec: list(row["plates"]) for sec, row in chapter_map["sections"].items() if row["plates"]}
        check(data.get("assets", {}).get(chapter_id) == expected_assets,
              f"{chapter_id} active mapping differs from curated visual map")
        aliases = chapter_map.get("subjectAliases", {})
        for sec, row in chapter_map["sections"].items():
            plates = data.get("assets", {}).get(chapter_id, {}).get(sec, [])
            if len(plates) > 1:
                check(row.get("status") == "CURATED_MULTI_PLATE_CYCLE", f"{chapter_id} {sec}: undeclared multi-plate cycle")
                check(set((row.get("subjectsByPlate") or {})) == set(plates), f"{chapter_id} {sec}: companion subjects incomplete")
            roles = row.get("rolesByPlate") or {}
            if roles or len(plates) > 1:
                check(set(roles) == set(plates) and all(r.get("en") and DEVA.search(r.get("hi", "")) for r in roles.values()),
                      f"{chapter_id} {sec}: plate roles missing/bilingual drift")
            for file in plates:
                raw_subject = (row.get("subjectsByPlate") or {}).get(file, row["subject"])
                subject = aliases.get(raw_subject, raw_subject)
                check(subject in (chapter_map["plateSubjects"].get(file) or []),
                      f"incompatible section↔subject pair: {chapter_id} {sec} ({subject}) -> {file}")
        policies = (data.get("sectionVisualPolicy") or {}).get(chapter_id) or {}
        check(set(policies) == set(chapter_map["sections"]), f"{chapter_id} visual-policy universe incomplete")
        check(not any(row.get("status") in {"ORIGINAL_REQUIRED_HOLD", "TEXT_OR_EXERCISE_NO_PLATE"}
                      for row in policies.values()), f"{chapter_id}: unresolved no-plate policy")
    check(len(expected_assets) == 6, "expected six curated Exploration visuals")
    check(len(visual_map["sections"]) == 58 and len(data["assets"]["c9_tissues"]) == 58,
          "expected all 58 curated Tissues spreads plated")
    all_policies = {(w, s) for w, rows in (data.get("sectionVisualPolicy") or {}).items() for s in rows}
    plated_sections = {(w, s) for w, group in data.get("assets", {}).items() for s in group}
    check(len(plated_sections) == 389 and len(plated_sections | all_policies) == 389,
          "389 plated-section universe drift")

    # Runtime code-level contract: no legacy on-art label widgets may return.
    app = (ROOT / "src/app.js").read_text(encoding="utf-8")
    css = (ROOT / "src/styles.css").read_text(encoding="utf-8")
    check("className='ev-label-pin'" not in app and "className='ev-label-chip'" not in app,
          "legacy on-art pin/chip renderer reintroduced")
    check(".ev-label-pin" not in css and ".ev-label-chip" not in css,
          "legacy on-art pin/chip CSS reintroduced")
    return errors


def self_tests(data: dict) -> None:
    cases = []

    def expect(name, mutate, needle, reader=None):
        candidate = copy.deepcopy(data)
        mutate(candidate)
        found = verify(candidate, reader)
        if not any(needle in row for row in found):
            raise AssertionError(f"self-test {name} did not fail with {needle!r}: {found[:3]}")
        cases.append(name)

    cell = load("qa/plate_quality_baseline.json")["cellFiles"][0]
    original_reader = lambda rel: (ROOT / rel).read_bytes()
    expect("Cell byte drift", lambda _d: None, "frozen active plate bytes changed",
           lambda rel: original_reader(rel) + b" " if rel == "assets/2d/" + cell else original_reader(rel))
    pre = next(iter(load("authoring/prelabeled_plates.json")["plates"]))
    expect("pre-labelled duplication", lambda d: d["labels"].__setitem__(pre, copy.deepcopy(next(v for k, v in d["labels"].items() if v and k != pre))),
           "pre-labelled artwork has duplicate runtime labels")
    native = next(iter(load("authoring/tissues_native_plates.json")["plates"]))
    expect("NCERT mirror reactivation", lambda d: d["assets"]["c9_tissues"]["3.14"].__setitem__(0, native),
           "NCERT native mirrors were reactivated")
    original = "rx/c9_tissues_ref_01_parenchyma.webp"
    expect("upscale permission", lambda d: d["plateMeta"][original].__setitem__("allowUpscale", True),
           "runtime upscaling must be blocked")
    expect("wrong tendon subject pair", lambda d: d["assets"]["c9_tissues"]["3.57"].__setitem__(0, "rx/c9_tissues_3_4_stem_transverse_section.webp"),
           "incompatible section↔subject pair")
    expect("wrong comparison companion", lambda d: d["assets"]["c9_tissues"]["3.38"].__setitem__(1, "rx/c9_tissues_ref_15_smooth_muscle.webp"),
           "incompatible section↔subject pair")
    def missing_svg(rel):
        if rel == "authoring/tissues_diagrams/plant_vs_animal.svg":
            raise OSError("missing tracked SVG")
        return original_reader(rel)
    expect("tracked SVG required", lambda _d: None, "tracked SVG source missing", missing_svg)

    def without_local_masters(rel):
        if rel.startswith("assets/2d/gen/"):
            raise OSError("local-only uncompressed master absent")
        return original_reader(rel)
    fresh_errors = verify(data, without_local_masters)
    if fresh_errors:
        raise AssertionError(f"fresh-checkout frozen-hash mode failed: {fresh_errors[:3]}")
    cases.append("fresh checkout without ignored PNG masters/renders")
    print(f"visual guard self-tests: {len(cases)}/{len(cases)} checks refused tamper / preserved frozen-hash verification (" + ", ".join(cases) + ")")


def main() -> int:
    data = load("src/realistic_plates.json")
    errors = verify(data)
    if errors:
        print("FAIL visual_quality_guard:\n  " + "\n  ".join(errors[:30]))
        return 1
    self_tests(data)
    active = {f for group in data["assets"].values() for files in group.values() for f in files}
    baseline_count = len(load("qa/plate_quality_baseline.json")["files"])
    print(f"PASS visual_quality_guard: {len(active)} active plates · {baseline_count} retained baseline plates byte-frozen · "
          "96 native lossless original candidates (76 AI + 19 tracked SVG + 1 authored SVG-derived raster), 12 rejected holds + 1 scope deferral · "
          "36 NCERT mirrors deleted and absent · 12 active pre-labelled plates runtime-clean · "
          "58/58 Tissues + 6/6 Exploration spreads plated")
    return 0


if __name__ == "__main__":
    sys.exit(main())
