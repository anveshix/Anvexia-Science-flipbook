#!/usr/bin/env python3
"""Compile curated visual placements, pre-labelled contracts and quality holds.

This compiler never creates, enlarges or re-encodes artwork. It combines the
frozen pre-overhaul audit snapshot with an explicit per-section/per-plate subject
map, registered original-AI batches and tracked deterministic SVG masters. Ignored
PNG review masters are optional on a fresh checkout; tracked SVG sources and all
shipped VP8L bytes/hashes remain mandatory. Rejected NCERT mirrors and withdrawn
art stay byte-preserved in ``retiredPlates``/``qualityHold``.
"""
from __future__ import annotations

import copy
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import build_chapters  # noqa: E402
from plate_formats import image_size  # noqa: E402

REGISTER = ROOT / "src/realistic_plates.json"
SNAPSHOT_FILE = ROOT / "authoring/tissues_source/pre_overhaul_plates.json"
MAP_FILE = ROOT / "authoring/tissues_visual_map.json"
EXPLORATION_MAP_FILE = ROOT / "authoring/exploration_visual_map.json"
EXPLORATION_SNAPSHOT_FILE = ROOT / "authoring/exploration_source/pre_upgrade_plates.json"
BATCH_SPECS = (
    ("authoring/tissues_reference_batch1.json", "authoring/tissues_reference_batch1_annotations.json", 6, 4),
    ("authoring/tissues_reference_batch2.json", "authoring/tissues_reference_batch2_annotations.json", 10, 0),
    ("authoring/tissues_diagrams.json", "authoring/tissues_diagram_annotations.json", 18, 0),
    ("authoring/visual_upgrade_001_ai.json", "authoring/visual_upgrade_001_annotations.json", 6, 4),
    ("authoring/visual_upgrade_001_diagrams.json", "authoring/visual_upgrade_001_annotations.json", 1, 0),
    ("authoring/tissues_visual_upgrade_002_ai.json", "authoring/tissues_visual_upgrade_002_annotations.json", 5, 4),
    ("authoring/tissues_visual_upgrade_003_ai.json", "authoring/tissues_visual_upgrade_003_annotations.json", 2, 0),
    ("authoring/tissues_visual_upgrade_004_ai.json", "authoring/tissues_visual_upgrade_004_annotations.json", 6, 0),
    ("authoring/tissues_visual_upgrade_005_ai.json", "authoring/tissues_visual_upgrade_005_annotations.json", 1, 0),
    ("authoring/tissues_visual_upgrade_006_ai.json", "authoring/tissues_visual_upgrade_006_annotations.json", 9, 0),
    ("authoring/tissues_visual_upgrade_007_ai.json", "authoring/tissues_visual_upgrade_007_annotations.json", 2, 0),
)
PRELABELED_FILE = ROOT / "authoring/prelabeled_plates.json"
NATIVE_FILE = ROOT / "authoring/tissues_native_plates.json"
DEVA = re.compile(r"[\u0900-\u097f]")
HOLD_DATE = "2026-12-13"
ORIGINAL_AI_CLASS = "cell-direction-original-candidate"
ORIGINAL_SVG_CLASS = "deterministic-svg-original-candidate"

# Historical retirement notices point only to currently active replacements.
RETIREMENT_REPLACEMENTS = {
    "rx/c9_tissues_3_4_fig34_annual_rings.webp": ["rx/c9_tissues_3_3_annual_rings.webp"],
    "rx/c9_tissues_3_5_xylem_transport.webp": ["rx/c9_tissues_ref_04_xylem.webp"],
    "rx/c9_tissues_3_6_phloem_transport.webp": ["rx/c9_tissues_ref_05_phloem.webp"],
    "rx/c9_tissues_3_7_epithelial_types.webp": [
        "rx/c9_tissues_diag_05_epithelial_types.webp", "rx/c9_tissues_diag_18_animal_epithelium.webp"],
    "rx/c9_tissues_3_9_fig39_vascular.webp": [
        "rx/c9_tissues_ref_04_xylem.webp", "rx/c9_tissues_ref_05_phloem.webp"],
    "rx/skeleton_joint--1.webp": ["rx/c9_tissues_ref_10_musculoskeletal.webp"],
    "rx/skeleton_joint--2.webp": ["rx/c9_tissues_ref_10_musculoskeletal.webp"],
}

DIRECT_REPLACEMENTS = {
    "rx/c9_tissues_fig3_8_simple_permanent.png": [
        "rx/c9_tissues_ref_01_parenchyma.webp", "rx/c9_tissues_ref_02_collenchyma.webp",
        "rx/c9_tissues_ref_03_sclerenchyma.webp"],
    "rx/c9_tissues_3_8_fig38_simple_permanent.webp": [
        "rx/c9_tissues_ref_01_parenchyma.webp", "rx/c9_tissues_ref_02_collenchyma.webp",
        "rx/c9_tissues_ref_03_sclerenchyma.webp"],
    "rx/c9_tissues_3_9_parenchyma.webp": ["rx/c9_tissues_ref_01_parenchyma.webp"],
    "rx/c9_tissues_3_10_collenchyma.webp": ["rx/c9_tissues_ref_02_collenchyma.webp"],
    "rx/c9_tissues_3_11_sclerenchyma.webp": ["rx/c9_tissues_ref_03_sclerenchyma.webp"],
    "rx/c9_tissues_fig3_9_vascular_tissue.png": [
        "rx/c9_tissues_ref_04_xylem.webp", "rx/c9_tissues_ref_05_phloem.webp"],
    "rx/c9_tissues_3_16_blood.webp": ["rx/c9_tissues_ref_06_blood.webp"],
    "rx/c9_tissues_fig3_14_neuron.png": ["rx/c9_tissues_ref_08_neuron.webp"],
    "rx/c9_tissues_fig3_15_musculoskeletal.png": ["rx/c9_tissues_ref_10_musculoskeletal.webp"],
    "rx/skeleton_joint.webp": ["rx/c9_tissues_ref_10_musculoskeletal.webp"],
    "rx/c9_tissues_3_2_plant_vs_animal_tissues.webp": ["rx/c9_tissues_diag_01_plant_vs_animal.webp"],
    "rx/c9_tissues_3_18_tendon_ligament.webp": ["rx/c9_tissues_diag_07_achilles_tendon_ligament.webp"],
}


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def digest(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def _clip(text: str, limit: int) -> str:
    if len(text) <= limit:
        return text
    return text[:limit - 1].rsplit(" ", 1)[0].rstrip(" ,;:") + "…"


def fit_reading(title: str, note: str, concept: str, fallback: str, role: str = "") -> str:
    """Scope a reading to both the section and the exact plate currently visible."""
    lead = f"{title.strip()}. {role.strip()}" if role else (
        f"{title.strip()}. {note.strip()}" if note else title.strip())
    lead = re.sub(r"\.\s*\.", ".", lead).strip()
    text = lead
    # The plate's own visual study comes first so a comparison companion never
    # inherits only its neighbour's reading. Section concept is added if space remains.
    for addition in (fallback.strip(), concept.split("¶")[0].strip()):
        if not addition or addition in text:
            continue
        remaining = 880 - len(text) - 2
        if remaining < 100:
            break
        text = (text.rstrip(".") + ". " + _clip(addition, remaining)).strip()
    return _clip(text, 880)


def expected_subject(visual_map: dict, section_row: dict, file: str) -> str:
    aliases = visual_map.get("subjectAliases", {})
    raw = (section_row.get("subjectsByPlate") or {}).get(file, section_row["subject"])
    return aliases.get(raw, raw)


def main(check: bool = False) -> None:
    current = load(REGISTER)
    snapshot = load(SNAPSHOT_FILE)
    exploration_snapshot = load(EXPLORATION_SNAPSHOT_FILE)
    visual_map = load(MAP_FILE)
    exploration_map = load(EXPLORATION_MAP_FILE)
    prelabeled = load(PRELABELED_FILE)["plates"]
    native_files = set(load(NATIVE_FILE)["plates"])
    baseline = load(ROOT / "qa/plate_quality_baseline.json")
    assert snapshot["sourceCommit"] == "f81cb2de27641701452e4c308c4b4f0b77ea20aa"

    old_tissues = snapshot["assets"]
    old_records = snapshot["plates"]
    old_tissues_files = set(old_records)
    assert len(old_tissues) == 58 and len(old_tissues_files) == 68
    old_exploration = exploration_snapshot["assets"]
    old_exploration_records = exploration_snapshot["plates"]
    old_exploration_files = set(old_exploration_records)
    assert exploration_snapshot["sourceCommit"] == "1aa33c42da6e6be6352556cf18a2253623d4b1ca"
    assert list(old_exploration) == [f"1.{i}" for i in range(1, 7)] and len(old_exploration_files) == 10

    # Load and independently validate all candidate provenance before mapping it.
    batches, candidates, rejected = [], {}, []
    for batch_name, annotation_name, expected_pass, expected_reject in BATCH_SPECS:
        batch = load(ROOT / batch_name)
        annotations = load(ROOT / annotation_name)["plates"]
        batches.append(batch)
        passed = [r for r in batch["items"] if r["status"] == "TECHNICAL_CANDIDATE_PASS"]
        held = [r for r in batch["items"] if r["status"].startswith("REJECTED_")]
        deferred = [r for r in batch["items"] if r["status"].startswith("DEFERRED_")]
        expected_deferred = (batch.get("generationBudget") or {}).get("diagrammaticScopeDeferrals", 0)
        assert (len(passed), len(held), len(deferred)) == (expected_pass, expected_reject, expected_deferred), batch_name
        for row in held:
            assert row.get("rejectionReason") and not row.get("activeFile")
            rejected.append((row, batch))
        for row in deferred:
            assert row.get("decisionReason") and not row.get("activeFile"), f"{batch_name}: invalid deferred disposition"
            master = ROOT / row["master"]
            if master.is_file():
                assert digest(master.read_bytes()) == row["masterSha256"], f"deferred source drift: {row['master']}"
        for row in passed:
            file = row["activeFile"]
            assert file not in candidates, f"duplicate candidate registration: {file}"
            ann = annotations[row["annotationKey"]]
            assert row["embeddedText"] == (not bool(ann["labels"])), f"{file}: printed-text/annotation contract"
            assert (file in prelabeled) == row["embeddedText"], f"{file}: pre-labelled registry mismatch"
            gate = row["detailGate"]
            assert gate["profile"] == batch["nativeDetailPolicy"]["profile"]
            assert gate["reviewBaseline"]["informativeTiles"] >= gate["minimumInformativeTiles"]
            assert gate["reviewBaseline"]["laplacianMedian"] >= gate["minimumLaplacianMedian"]
            assert gate["reviewBaseline"]["laplacianP25"] >= gate["minimumLaplacianP25"]
            if row.get("source"):
                source_raw = (ROOT / row["source"]).read_bytes()  # tracked SVG is never optional
                assert digest(source_raw) == row["sourceSha256"], f"{file}: tracked SVG hash drift"
                png = ROOT / row["renderedPng"]
                if png.is_file():
                    assert digest(png.read_bytes()) == row["renderedPngSha256"], f"{file}: rendered PNG drift"
            else:
                master = ROOT / row["master"]
                if master.is_file():  # ignored AI PNG masters are optional in fresh checkouts
                    assert digest(master.read_bytes()) == row["masterSha256"], f"{file}: AI master hash drift"
            candidates[file] = (row, batch, ann)
        for row in held:
            master = ROOT / row["master"]
            if master.is_file():
                assert digest(master.read_bytes()) == row["masterSha256"], f"rejected master drift: {row['master']}"
    assert len(candidates) == 66 and len(rejected) == 12

    def compile_map(chapter_map, expected_sections):
        compiled = {}
        for sec, row in chapter_map["sections"].items():
            plates = row["plates"]
            if row["status"] in {"ORIGINAL_REQUIRED_HOLD", "TEXT_OR_EXERCISE_NO_PLATE"}:
                assert not plates, f"{sec}: visual hold/text-only policy cannot map plates"
                compiled[sec] = []
                continue
            assert 1 <= len(plates) <= 4 and len(plates) == len(set(plates)), f"{sec}: invalid plate cycle"
            if len(plates) > 1:
                assert row["status"] == "CURATED_MULTI_PLATE_CYCLE", f"{sec}: undeclared multi-plate cycle"
                assert set(row.get("subjectsByPlate") or {}) == set(plates)
            else:
                assert row["status"] != "CURATED_MULTI_PLATE_CYCLE"
            if row.get("rolesByPlate"):
                assert set(row["rolesByPlate"]) == set(plates)
                for role in row["rolesByPlate"].values():
                    assert role.get("en") and DEVA.search(role.get("hi", "")), f"{sec}: plate role not bilingual"
            for file in plates:
                assert file not in native_files, f"{sec}: NCERT mirror cannot be active"
                assert expected_subject(chapter_map, row, file) in chapter_map["plateSubjects"].get(file, []), (
                    f"{sec}: incompatible plate/subject pair for {file}")
            compiled[sec] = list(plates)
        assert list(compiled) == expected_sections
        return compiled

    sections = visual_map["sections"]
    exploration_sections = exploration_map["sections"]
    new_tissues = compile_map(visual_map, [f"3.{i}" for i in range(1, 59)])
    new_exploration = compile_map(exploration_map, [f"1.{i}" for i in range(1, 7)])
    mapped_tissues = {f for files in new_tissues.values() for f in files}
    mapped_exploration = {f for files in new_exploration.values() for f in files}
    tissues_candidates = {f for f in candidates if f.startswith(("rx/c9_tissues_ref_", "rx/c9_tissues_diag_"))}
    exploration_candidates = {f for f in candidates if f.startswith("rx/c9_exploration_")}
    assert len(mapped_tissues) == 66 and len(tissues_candidates) == 60 and tissues_candidates <= mapped_tissues
    assert {f for f in mapped_tissues if f.startswith(("rx/c9_tissues_ref_", "rx/c9_tissues_diag_"))} == tissues_candidates
    assert len(mapped_exploration) == 10 and len(exploration_candidates) == 6 and exploration_candidates <= mapped_exploration
    for row, _batch in rejected:
        assert all(meta.get("sourceMaster") != row["master"] for meta in current.get("plateMeta", {}).values())

    # Only explicitly mapped chapters change; all other chapter mappings stay immutable.
    out = copy.deepcopy(current)
    out["schema"] = "anvexia/realistic-plates/v3"
    out["labelMode"] = "external-arrows-v1"
    out["assets"]["c9_tissues"] = new_tissues
    out["assets"]["c9_exploration"] = new_exploration
    out["sectionVisualPolicy"] = {
        "c9_tissues": {sec: {k: copy.deepcopy(v) for k, v in row.items() if k != "plates"}
                       for sec, row in sections.items()},
        "c9_exploration": {sec: {k: copy.deepcopy(v) for k, v in row.items() if k != "plates"}
                           for sec, row in exploration_sections.items()},
    }

    placements: dict[str, list[tuple[str, str]]] = {}
    for wid, groups in out["assets"].items():
        for sec, files in groups.items():
            assert files, f"empty active list: {wid}/{sec}; use sectionVisualPolicy"
            for file in files:
                placements.setdefault(file, []).append((wid, sec))
    active_files = set(placements)
    assert len(out["assets"]) == 33
    active_sections = {(w, s) for w, g in out["assets"].items() for s in g}
    policy_sections = {(w, s) for w, rows in out["sectionVisualPolicy"].items() for s in rows}
    placement_count = sum(len(files) for files in placements.values())
    assert len(active_files) == 441 and placement_count == 574
    assert len(active_sections) == 345 and len(active_sections | policy_sections) == 345

    # Rebuild every active-only table; historical material goes to qualityHold.
    out["labels"], out["plateMeta"], out["credits"], out["figureStudy"] = {}, {}, {}, {}
    for file in sorted(active_files):
        raw = (ROOT / "assets/2d" / file).read_bytes()
        kind, width, height = image_size(raw, file)
        previous_meta = ((old_records.get(file) or old_exploration_records.get(file) or {}).get("plateMeta")
                         or current.get("plateMeta", {}).get(file) or {})
        is_pre = file in prelabeled
        if is_pre:
            assert digest(raw) == prelabeled[file]["sha256"], f"pre-labelled evidence hash changed: {file}"
        meta = {
            "width": width, "height": height, "format": kind,
            "labelWidth": previous_meta.get("labelWidth", width),
            "labelHeight": previous_meta.get("labelHeight", height),
            "prelabeled": is_pre,
            "labelMode": "printed-on-art" if is_pre else "external-arrows-v1",
        }
        if previous_meta.get("background"):
            meta["background"] = previous_meta["background"]
        if file in candidates:
            row, batch, ann = candidates[file]
            is_svg = bool(row.get("source"))
            assert digest(raw) == row["sha256"] and len(raw) == row["bytes"]
            assert b"VP8L" in raw[:64], f"{file}: original candidate must be lossless VP8L"
            source_master = row["source"] if is_svg else row["master"]
            source_hash = row["sourceSha256"] if is_svg else row["masterSha256"]
            meta.update({
                "labelWidth": width, "labelHeight": height,
                "allowUpscale": False, "upscaled": False, "genuine8K": False,
                "qualityClass": ORIGINAL_SVG_CLASS if is_svg else ORIGINAL_AI_CLASS,
                "qualityBatch": batch["batchId"], "subject": row["subject"],
                "sourceKind": "tracked-svg" if is_svg else "local-png",
                "sourceMaster": source_master, "sourceMasterSha256": source_hash,
                "decodedRgbSha256": row["decodedRgbSha256"], "decodedRgbaSha256": row["decodedRgbaSha256"],
                "detailProfile": row["detailGate"]["profile"],
                "scientificApproval": "PENDING", "ownerApproval": "PENDING",
            })
            if is_svg:
                meta["renderedPng"] = row["renderedPng"]
                meta["renderedPngSha256"] = row["renderedPngSha256"]
            out["labels"][file] = [] if is_pre else copy.deepcopy(ann["labels"])
            out["figureStudy"][file] = copy.deepcopy(ann["study"])
            if is_svg:
                out["credits"][file] = (
                    f"Anvexia original deterministic SVG scientific illustration · batch {batch['batchId']} · "
                    "tracked vector master rendered at native 1376x768 and decoded-pixel-identical lossless VP8L · "
                    "embedded DejaVu Sans subsets where intrinsic text is used (vendor/diagram-sans-LICENSE.txt) · "
                    "agent visual/anatomy screen PASS; scientific/teacher and owner approval PENDING · "
                    f"see {batch_name_for(batch)} and CREDITS.md")
            else:
                out["credits"][file] = (
                    f"Anvexia original AI teaching illustration · batch {batch['batchId']} · authored from "
                    "NCERT syllabus concepts without copying NCERT artwork · native 1376x768 PNG master and "
                    "decoded-pixel-identical lossless VP8L · agent visual/anatomy screen PASS; scientific/teacher "
                    f"and owner approval PENDING · see {batch_name_for(batch)} and CREDITS.md")
        else:
            source = old_records.get(file) or old_exploration_records.get(file)
            labels = source["labels"] if source else current["labels"].get(file)
            assert labels is not None, f"missing labels source: {file}"
            out["labels"][file] = [] if is_pre else copy.deepcopy(labels)
            credit = (source or {}).get("credit") or current.get("credits", {}).get(file)
            assert credit, f"missing credit: {file}"
            out["credits"][file] = credit
            study = (source or {}).get("study") or current.get("figureStudy", {}).get(file)
            if study:
                out["figureStudy"][file] = copy.deepcopy(study)
        out["plateMeta"][file] = meta

    # Preserve byte-preserved history and put every withdrawn active plate on hold.
    prior_retired = current.get("retiredPlates") or {}
    retired = copy.deepcopy(snapshot.get("retiredPlates") or {})
    for file, replacements in RETIREMENT_REPLACEMENTS.items():
        row = retired[file]
        old_replacements = list(row.get("replacementPlates") or [])
        if old_replacements != replacements:
            row["supersededReplacementsHeld"] = old_replacements
            row["replacementPlates"] = replacements
            row["replacementAuditNote"] = (
                "Earlier NCERT/legacy replacement plates were themselves withdrawn to visual-quality hold; "
                "only currently active original/legacy matches are listed.")
    quality_hold = {}
    for file in sorted(old_tissues_files - active_files):
        raw = (ROOT / "assets/2d" / file).read_bytes()
        old = old_records[file]
        meta = old["plateMeta"]
        baseline_row = baseline["files"][file]
        assert digest(raw) == baseline_row["sha256"] and (meta["width"], meta["height"]) == image_size(raw, file)[1:]
        is_native = file in native_files
        former_secs = sorted(set(
            [sec for sec, files in old_tissues.items() if file in files]
            + [sec for sec, files in (current.get("assets", {}).get("c9_tissues") or {}).items() if file in files]
            + [where.split("/", 1)[1] for where in (prior_retired.get(file) or {}).get("formerPlacements", [])
               if where.startswith("c9_tissues/")]),
            key=lambda value: tuple(int(p) for p in value.split(".")))
        replacements = [f for f in DIRECT_REPLACEMENTS.get(file, []) if f in active_files]
        if not replacements:
            replacements = list(dict.fromkeys(
                f for sec in former_secs for f in new_tissues.get(sec, []) if f != file))[:4]
        reason = (
            "NCERT textbook mirror withdrawn from active display: syllabus reference only, not original "
            "Cell-direction artwork; printed labels/tiny panels/native raster detail do not meet the new visual policy."
            if is_native else
            "Legacy Tissues artwork withdrawn from active display after exact-subject original/deterministic-vector "
            "replacement or removal of generic/mismatched multi-plate inheritance; retained only for byte-level audit.")
        former = [f"c9_tissues/{sec}" for sec in former_secs]
        retired[file] = {
            "retiredAt": (prior_retired.get(file) or {}).get("retiredAt", HOLD_DATE),
            "chapter": "c9_tissues", "reason": reason,
            "formerPlacements": former, "replacementPlates": replacements,
            "bytesPreserved": True, "bytes": len(raw), "sha256": digest(raw),
            "width": meta["width"], "height": meta["height"], "credit": old["credit"],
            "qualityHold": "NCERT_MIRROR_HOLD" if is_native else "LEGACY_VISUAL_QUALITY_HOLD",
        }
        quality_hold[file] = {
            "status": retired[file]["qualityHold"], "reason": reason,
            "formerPlacements": former, "labels": copy.deepcopy(old["labels"]),
            "plateMeta": copy.deepcopy(meta), "study": copy.deepcopy(old["study"]),
            "sectionStudies": copy.deepcopy(old["sectionStudies"]), "credit": old["credit"],
            "sha256": digest(raw), "bytesPreserved": True,
        }
    # Withdraw the nine pale/cartoon/generic Chapter 1 plates without deleting
    # bytes or evidence. The reviewed measurement plate remains active.
    for file in sorted(old_exploration_files - active_files):
        raw = (ROOT / "assets/2d" / file).read_bytes()
        old = old_exploration_records[file]
        meta = old["plateMeta"]
        baseline_row = baseline["files"][file]
        assert digest(raw) == baseline_row["sha256"] and (meta["width"], meta["height"]) == image_size(raw, file)[1:]
        former_secs = sorted(sec for sec, files in old_exploration.items() if file in files)
        former = [f"c9_exploration/{sec}" for sec in former_secs]
        replacements = list(dict.fromkeys(
            f for sec in former_secs for f in new_exploration.get(sec, []) if f != file))[:4]
        reason = ("Generic pale/cartoon or intrinsically labelled Chapter 1 plate withdrawn from active display; "
                  "replaced by source-specific NCERT Chapter 1 visual roles with coherent dark-field scientific art. "
                  "Bytes and original provenance remain preserved for audit only.")
        retired[file] = {
            "retiredAt": (prior_retired.get(file) or {}).get("retiredAt", HOLD_DATE),
            "chapter": "c9_exploration", "reason": reason,
            "formerPlacements": former, "replacementPlates": replacements,
            "bytesPreserved": True, "bytes": len(raw), "sha256": digest(raw),
            "width": meta["width"], "height": meta["height"], "credit": old["credit"],
            "qualityHold": "LEGACY_VISUAL_QUALITY_HOLD",
        }
        quality_hold[file] = {
            "status": "LEGACY_VISUAL_QUALITY_HOLD", "reason": reason,
            "formerPlacements": former, "labels": copy.deepcopy(old["labels"]),
            "plateMeta": copy.deepcopy(meta), "study": copy.deepcopy(old["study"]),
            "sectionStudies": copy.deepcopy(old["sectionStudies"]), "credit": old["credit"],
            "sha256": digest(raw), "bytesPreserved": True,
        }
    assert native_files <= set(quality_hold), "every rejected native mirror must be held"
    out["retiredPlates"] = retired
    out["qualityHold"] = {
        "schema": "anvexia/plate-quality-hold/v1",
        "policy": "Inactive, byte-preserved audit evidence only; no held plate may be mapped or offered by the reader.",
        "plates": quality_hold,
    }

    # Record removals from shared plates without erasing their non-Tissues uses.
    removed = {(r["plate"], r["chapter"], str(r["formerSection"])): copy.deepcopy(r)
               for r in snapshot.get("removedPlacements") or []}
    for sec, files in old_tissues.items():
        for file in files:
            if file in new_tissues.get(sec, []) or file not in active_files:
                continue
            key = (file, "c9_tissues", sec)
            retained = sorted(f"{w}/{s}" for w, s in placements.get(file, []))
            removed[key] = {
                "plate": file, "chapter": "c9_tissues", "formerSection": sec,
                "reason": "Curated subject-map correction: generic or mismatched inherited Tissues placement removed.",
                "retainedPlacements": retained, "bytesPreserved": True,
                "sha256": digest((ROOT / "assets/2d" / file).read_bytes()),
            }
    for sec, files in old_exploration.items():
        for file in files:
            if file in new_exploration.get(sec, []) or file not in active_files:
                continue
            key = (file, "c9_exploration", sec)
            removed[key] = {
                "plate": file, "chapter": "c9_exploration", "formerSection": sec,
                "reason": "Chapter 1 visual-map correction: role replaced by a source-specific scientific plate.",
                "retainedPlacements": sorted(f"{w}/{s}" for w, s in placements.get(file, [])),
                "bytesPreserved": True, "sha256": digest((ROOT / "assets/2d" / file).read_bytes()),
            }
    out["removedPlacements"] = list(removed.values())

    # Keep unrelated scoped studies; author exact-plate readings for both managed chapters.
    out["figureStudyBySection"] = {
        k: copy.deepcopy(v) for k, v in current.get("figureStudyBySection", {}).items()
        if "|c9_tissues/" not in k and "|c9_exploration/" not in k and k.split("|", 1)[0] in active_files
    }
    managed_spreads = []
    for chapter_id, chapter_sections, chapter_mapping in (
        ("c9_tissues", sections, new_tissues), ("c9_exploration", exploration_sections, new_exploration)):
        chapter = next(c for c in build_chapters.parse() if c["id"] == chapter_id)
        spreads = [build_chapters.build_spread(chapter, i, t) for i, t in enumerate(chapter["topics"])]
        managed_spreads.extend((chapter_id, sp, chapter_sections, chapter_mapping) for sp in spreads)
    for chapter_id, sp, chapter_sections, chapter_mapping in managed_spreads:
        sec = sp["section"]
        policy = chapter_sections[sec]
        for file in chapter_mapping.get(sec, []):
            default = out["figureStudy"].get(file)
            if not default:
                continue
            key = f"{file}|{chapter_id}/{sec}"
            role = (policy.get("rolesByPlate") or {}).get(file) or {}
            out["figureStudyBySection"][key] = {
                "en": fit_reading(sp["title"], sp.get("figNote", ""), sp["concept"], default["en"], role.get("en", "")),
                "hi": fit_reading(sp["titleHi"], sp.get("figNoteHi", ""), sp["conceptHi"], default["hi"], role.get("hi", "")),
            }
            for lang in ("en", "hi"):
                study = out["figureStudyBySection"][key][lang]
                assert 260 <= len(study) <= 900, (key, lang, len(study))
            assert not DEVA.search(out["figureStudyBySection"][key]["en"])
            hi = out["figureStudyBySection"][key]["hi"]
            assert sum(1 for ch in hi if DEVA.search(ch)) >= len(hi) * 0.5, key

    # A newly reused plate also needs its original chapter's own reading; do not
    # leave the origin silently falling back to a neighbour's paragraph.
    for key, study in (exploration_map.get("originStudies") or {}).items():
        file, placement = key.split("|", 1)
        chapter_id, sec = placement.split("/", 1)
        assert (chapter_id, sec) in placements.get(file, set()), f"origin study is not an active placement: {key}"
        assert 260 <= len(study["en"]) <= 900 and 260 <= len(study["hi"]) <= 900
        assert not DEVA.search(study["en"]) and sum(1 for ch in study["hi"] if DEVA.search(ch)) >= len(study["hi"]) * 0.5
        out["figureStudyBySection"][key] = copy.deepcopy(study)
    missing_scopes = [f"{chapter_id}/{sec} ({file})" for file, where in placements.items() if len(where) > 1
                      for chapter_id, sec in sorted(where)
                      if f"{file}|{chapter_id}/{sec}" not in out["figureStudyBySection"]]
    assert not missing_scopes, f"shared plates lack section-scoped studies: {missing_scopes[:4]}"

    on_disk = {f"rx/{p.name}" for p in (ROOT / "assets/2d/rx").iterdir() if p.is_file()}
    assert on_disk == active_files | set(retired), (
        f"store mismatch: unclassified={sorted(on_disk-active_files-set(retired))}, "
        f"missing={sorted((active_files|set(retired))-on_disk)}")
    out["managedChapters"] = {"c9_tissues": "tools/sync_visual_plates.py", "c9_exploration": "tools/sync_visual_plates.py"}
    source = dict(out.get("source") or {})
    source["visualPolicy"] = (
        "Cell visual direction protected by qa/plate_quality_baseline.json; Tissues and Exploration use per-plate "
        "curated subject mapping and bilingual roles. Across all batches: 47 accepted AI candidates, 19 tracked SVG "
        "candidates, 12 rejected visual-upgrade/Tissues holds, one diagrammatic-scope deferral and seven reviewed "
        "legacy Tissues plates. "
        "NCERT mirrors and withdrawn generic Chapter 1 art are inactive byte-preserved holds.")
    source["originalBatches"] = [spec[0] for spec in BATCH_SPECS]
    out["source"] = source
    text = json.dumps(out, ensure_ascii=False, indent=2) + "\n"
    if check:
        if REGISTER.read_text(encoding="utf-8") != text:
            raise SystemExit("FAIL sync_visual_plates: register stale; run python3 tools/sync_visual_plates.py")
    else:
        REGISTER.write_text(text, encoding="utf-8")
    placement_count = sum(len(files) for files in placements.values())
    print(
        f"{'PASS' if check else 'Compiled'} visual plates: {len(active_files)} active / {placement_count} placements · "
        f"{len(active_sections)} plated sections + {len(policy_sections-active_sections)} explicit no-plate/hold sections · "
        f"Tissues {len(mapped_tissues)} unique / {sum(map(len, new_tissues.values()))} placements across {len(new_tissues)} spreads · "
        f"Exploration {len(mapped_exploration)} unique / {sum(map(len, new_exploration.values()))} placements across {len(new_exploration)} spreads · "
        f"{len(candidates)} registered original candidates across both chapters · "
        f"{len(retired)} byte-preserved retirements ({len(native_files)} NCERT mirrors held)")


def batch_name_for(batch: dict) -> str:
    return next(name for name, _ann, _p, _r in BATCH_SPECS
                if load(ROOT / name)["batchId"] == batch["batchId"])


if __name__ == "__main__":
    main(check="--check" in sys.argv)
