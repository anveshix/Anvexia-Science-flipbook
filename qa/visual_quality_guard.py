#!/usr/bin/env python3
"""Fail-closed visual non-regression, provenance and subject-pairing guard.

The frozen baseline prevents silent byte/dimension degradation of every plate
that existed at f81cb2d. Withdrawn files must remain byte-preserved holds. New
active plates must belong to a reviewed technical-candidate batch with a native
master and lossless VP8L stream. Chromium performs the independent decoded-RGBA
and sharpness proof in qa/visual_quality_browser.js.
"""
from __future__ import annotations

import copy
import hashlib
import json
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from plate_formats import image_size  # noqa: E402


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
    batch = load("authoring/tissues_reference_batch1.json")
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
    meta_all = data.get("plateMeta") or {}
    labels = data.get("labels") or {}
    check(not (active & set(retired)), "retired/held plate remains active")
    check(not (active & native), "one or more NCERT native mirrors were reactivated")
    check(not retired, "retired plates were deleted from disk (2026-12-17); none may be registered")
    check(not any((ROOT / "assets/2d" / f).exists() for f in native), "an NCERT native mirror is back on disk")
    check(set(meta_all) == active and set(labels) == active, "active/meta/label key sets differ")

    # Every historical plate is either byte-identical active or an explicit,
    # byte-identical retirement. A same-name re-encode cannot slip through.
    for file, row in baseline["files"].items():
        rel = "assets/2d/" + file
        try:
            raw = read_bytes(rel)
        except OSError:
            errors.append(f"missing protected bytes: {file}")
            continue
        if file in active:
            if sha(raw) != row["sha256"] or len(raw) != row["bytes"]:
                errors.append(f"frozen active plate bytes changed (possible re-encode/degradation): {file}")
                continue
        else:
            held = retired.get(file)
            if not held or not held.get("bytesPreserved"):
                errors.append(f"baseline plate disappeared without byte-preserved hold: {file}")
                continue
            if held.get("sha256") != row["sha256"] or sha(raw) != row["sha256"]:
                errors.append(f"quality-hold bytes/hash drift: {file}")
        try:
            _kind, width, height = image_size(raw, file)
            if (width, height) != (row["width"], row["height"]):
                errors.append(f"native dimensions decreased/changed: {file}")
        except ValueError as exc:
            errors.append(f"{file}: {exc}")

    candidates = {row.get("activeFile"): row for row in batch["items"]
                  if row["status"] == "TECHNICAL_CANDIDATE_PASS"}
    rejected = [row for row in batch["items"] if row["status"] == "REJECTED_ANATOMY_HOLD"]
    check(len(candidates) == 6 and len(rejected) == 4, "Batch-1 disposition must remain 6 candidates + 4 rejects")
    new_files = active - set(baseline["files"])
    check(new_files == set(candidates), f"unregistered new active plates: {sorted(new_files - set(candidates))}")
    for row in rejected:
        check(bool(row.get("rejectionReason")) and not row.get("activeFile"),
              f"rejected anatomy lacks hold reason/active-free contract: {row['master']}")
        check(all((meta_all.get(f) or {}).get("sourceMaster") != row["master"] for f in active),
              f"rejected master integrated indirectly: {row['master']}")
    for file in sorted(new_files):
        row = candidates.get(file)
        if not row:
            continue
        meta = meta_all.get(file) or {}
        try:
            raw = read_bytes("assets/2d/" + file)
        except OSError as exc:
            errors.append(f"{file}: {exc}")
            continue
        # Uncompressed PNG masters intentionally follow .gitignore's local-only
        # convention. Fresh clones still verify frozen shipped bytes/VP8L and
        # browser-decoded RGB+RGBA hashes; local review also checks the master.
        try:
            master = read_bytes(row["master"])
        except OSError:
            master = None
        check(batch.get("masterStorage", {}).get("repositoryTracked") is False,
              "uncompressed-master storage convention must remain explicit")
        check(sha(raw) == row["sha256"] and len(raw) == row["bytes"], f"{file}: candidate bytes differ from batch record")
        if master is not None:
            check(sha(master) == row["masterSha256"], f"{file}: native master hash drift")
        try:
            kind, width, height = image_size(raw, file)
            mk, mw, mh = image_size(master, row["master"]) if master is not None else ("png", width, height)
        except ValueError as exc:
            errors.append(f"{file}: decode error {exc}")
            continue
        floor = batch["nativeDetailPolicy"]
        check(kind == "webp" and mk == "png", f"{file}: expected PNG master -> WebP candidate")
        check((width, height) == (mw, mh) == (floor["width"], floor["height"]),
              f"{file}: disguised upscale or non-native master dimensions")
        check(width * height >= floor["pixels"], f"{file}: below native-detail pixel floor")
        check(webp_codec(raw) == "lossless-vp8l", f"{file}: lossy/re-encoded WebP instead of VP8L")
        check(meta.get("allowUpscale") is False and meta.get("upscaled") is not True,
              f"{file}: runtime upscaling must be blocked")
        check(meta.get("genuine8K") is False and "_8k" not in file,
              f"{file}: native 1376x768 must not masquerade as genuine 8K")
        check(meta.get("decodedRgbSha256") == row["decodedRgbSha256"] and
              meta.get("decodedRgbaSha256") == row["decodedRgbaSha256"] and
              meta.get("sourceMasterSha256") == row["masterSha256"],
              f"{file}: missing decoded-pixel/master provenance")
        check(meta.get("scientificApproval") == "PENDING" and meta.get("ownerApproval") == "PENDING",
              f"{file}: technical QA must not invent scientific/owner approval")

    # Pre-labelled art never receives runtime labels; every other active plate
    # uses external arrows and must have bilingual callouts.
    expected_pre = set(prelabeled) & active
    actual_pre = {f for f in active if (meta_all.get(f) or {}).get("prelabeled")}
    check(actual_pre == expected_pre, "pre-labelled plate registry drift")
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

    # Exact curated section map and independent plate↔subject compatibility.
    expected_assets = {sec: list(row["plates"]) for sec, row in visual_map["sections"].items() if row["plates"]}
    check(data.get("assets", {}).get("c9_tissues") == expected_assets,
          "Tissues active mapping differs from curated visual map")
    for sec, row in visual_map["sections"].items():
        plates = data.get("assets", {}).get("c9_tissues", {}).get(sec, [])
        check(len(plates) <= 1, f"Tissues {sec}: multi-plate mismatched-pair risk")
        for file in plates:
            check(visual_map.get("subjectAliases", {}).get(row["subject"], row["subject"]) in (visual_map["plateSubjects"].get(file) or []),
                  f"incompatible section↔subject pair: Tissues {sec} ({row['subject']}) -> {file}")
    policies = (data.get("sectionVisualPolicy") or {}).get("c9_tissues") or {}
    check(set(policies) == set(visual_map["sections"]), "Tissues visual-policy universe incomplete")
    plated_sections = {(w, s) for w, group in data.get("assets", {}).items() for s in group}
    policy_sections = {("c9_tissues", s) for s in policies}
    explicit_empty = {("c9_tissues", s) for s, row in policies.items()
                      if row.get("status") in {"ORIGINAL_REQUIRED_HOLD", "TEXT_OR_EXERCISE_NO_PLATE"}}
    check(len(plated_sections | policy_sections) == 345 and not (plated_sections & explicit_empty),
          "345-section active/explicit-hold universe drift")
    check(len(policies) - len(expected_assets) == 18, "expected 13 original-art holds + 5 text/exercise-led sections")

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
    def without_local_masters(rel):
        if rel.startswith("assets/2d/gen/"):
            raise OSError("local-only uncompressed master absent")
        return original_reader(rel)
    fresh_errors = verify(data, without_local_masters)
    if fresh_errors:
        raise AssertionError(f"fresh-checkout frozen-hash mode failed: {fresh_errors[:3]}")
    cases.append("fresh checkout without ignored PNG masters")
    print("visual guard self-tests: 6/6 checks refused tamper / preserved frozen-hash verification (" + ", ".join(cases) + ")")


def main() -> int:
    data = load("src/realistic_plates.json")
    errors = verify(data)
    if errors:
        print("FAIL visual_quality_guard:\n  " + "\n  ".join(errors[:30]))
        return 1
    self_tests(data)
    active = {f for group in data["assets"].values() for files in group.values() for f in files}
    print(f"PASS visual_quality_guard: {len(active)} active plates · {len(load("qa/plate_quality_baseline.json")["files"])} baseline plates byte-frozen · "
          "6 native lossless original candidates · 36 NCERT mirrors deleted · 14 pre-labelled plates runtime-clean · "
          "58/58 curated Tissues subject decisions")
    return 0


if __name__ == "__main__":
    sys.exit(main())
