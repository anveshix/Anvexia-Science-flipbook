#!/usr/bin/env python3
"""Compile curated visual placements, pre-labelled contracts and quality holds.

This compiler never creates, enlarges or re-encodes artwork. It combines the
frozen pre-overhaul audit snapshot with an explicit per-section subject map and
an independently generated original-art batch. Rejected NCERT mirrors remain
byte-preserved in ``retiredPlates``/``qualityHold`` and cannot be displayed.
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
BATCH_FILE = ROOT / "authoring/tissues_reference_batch1.json"
ANNOTATIONS_FILE = ROOT / "authoring/tissues_reference_batch1_annotations.json"
PRELABELED_FILE = ROOT / "authoring/prelabeled_plates.json"
NATIVE_FILE = ROOT / "authoring/tissues_native_plates.json"
DEVA = re.compile(r"[\u0900-\u097f]")
HOLD_DATE = "2026-12-14"  # Asia/Kolkata authoring/audit date

# Historical retirements pointed at NCERT plates that are now themselves held.
# Keep the old replacement list as evidence, but never point readers to held art.
RETIREMENT_REPLACEMENTS = {
    "rx/c9_tissues_3_4_fig34_annual_rings.webp": ["rx/c9_tissues_3_3_annual_rings.webp"],
    "rx/c9_tissues_3_5_xylem_transport.webp": ["rx/c9_tissues_ref_04_xylem.webp"],
    "rx/c9_tissues_3_6_phloem_transport.webp": ["rx/phloem_translocation.webp"],
    "rx/c9_tissues_3_7_epithelial_types.webp": ["rx/tissue_epithelial.webp"],
    "rx/c9_tissues_3_9_fig39_vascular.webp": [
        "rx/c9_tissues_ref_04_xylem.webp", "rx/phloem_translocation.webp"],
    "rx/skeleton_joint--1.webp": ["rx/c9_tissues_ref_10_musculoskeletal.webp"],
    "rx/skeleton_joint--2.webp": ["rx/c9_tissues_ref_10_musculoskeletal.webp"],
}

DIRECT_REPLACEMENTS = {
    "rx/c9_tissues_fig3_8_simple_permanent.png": [
        "rx/c9_tissues_ref_01_parenchyma.webp", "rx/c9_tissues_ref_02_collenchyma.webp",
        "rx/c9_tissues_3_11_sclerenchyma.webp"],
    "rx/c9_tissues_3_8_fig38_simple_permanent.webp": [
        "rx/c9_tissues_ref_01_parenchyma.webp", "rx/c9_tissues_ref_02_collenchyma.webp",
        "rx/c9_tissues_3_11_sclerenchyma.webp"],
    "rx/c9_tissues_3_9_parenchyma.webp": ["rx/c9_tissues_ref_01_parenchyma.webp"],
    "rx/c9_tissues_3_10_collenchyma.webp": ["rx/c9_tissues_ref_02_collenchyma.webp"],
    "rx/c9_tissues_fig3_9_vascular_tissue.png": [
        "rx/c9_tissues_ref_04_xylem.webp", "rx/phloem_translocation.webp"],
    "rx/c9_tissues_3_16_blood.webp": ["rx/c9_tissues_ref_06_blood.webp"],
    "rx/c9_tissues_fig3_14_neuron.png": ["rx/c9_tissues_ref_08_neuron.webp"],
    "rx/c9_tissues_fig3_15_musculoskeletal.png": ["rx/c9_tissues_ref_10_musculoskeletal.webp"],
    "rx/skeleton_joint.webp": ["rx/c9_tissues_ref_10_musculoskeletal.webp"],
}


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def digest(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def fit_reading(title: str, note: str, concept: str, fallback: str) -> str:
    """Make a section-scoped reading from authored pack text, never image claims."""
    base = f"{title.strip()}. {note.strip()}" if note else title.strip()
    base = re.sub(r"\.\s*\.", ".", base)
    text = base
    for addition in (concept.split("¶")[0].strip(), fallback.strip()):
        if len(text) >= 340:
            break
        if addition and addition not in text:
            text = (text.rstrip(".") + ". " + addition).strip()
    return text[:880].rsplit(" ", 1)[0].strip() + ("…" if len(text) > 880 else "")


def main(check: bool = False) -> None:
    current = load(REGISTER)
    snapshot = load(SNAPSHOT_FILE)
    visual_map = load(MAP_FILE)
    batch = load(BATCH_FILE)
    annotations = load(ANNOTATIONS_FILE)["plates"]
    prelabeled = load(PRELABELED_FILE)["plates"]
    native_files = set(load(NATIVE_FILE)["plates"])
    assert snapshot["sourceCommit"] == "f81cb2de27641701452e4c308c4b4f0b77ea20aa"

    old_tissues = snapshot["assets"]
    old_records = snapshot["plates"]
    old_tissues_files = set(old_records)
    assert len(old_tissues) == 58 and len(old_tissues_files) == 68

    sections = visual_map["sections"]
    assert list(sections) == [f"3.{i}" for i in range(1, 59)]
    new_tissues = {}
    for sec, row in sections.items():
        plates = row["plates"]
        if row["status"] in {"ORIGINAL_REQUIRED_HOLD", "TEXT_OR_EXERCISE_NO_PLATE"}:
            assert not plates, f"{sec}: visual hold/text-only policy cannot map plates"
            continue
        assert len(plates) == 1, f"{sec}: one clear visual subject is required"
        assert not set(plates) & native_files, f"{sec}: NCERT mirror cannot be active"
        assert plates[0] in visual_map["plateSubjects"] and visual_map.get("subjectAliases", {}).get(row["subject"], row["subject"]) in visual_map["plateSubjects"][plates[0]], f"{sec}: incompatible plate/subject pair"
        new_tissues[sec] = list(plates)
    batch_candidates = {
        row["activeFile"]: row for row in batch["items"]
        if row["status"] == "TECHNICAL_CANDIDATE_PASS"
    }
    assert len(batch_candidates) == 6
    assert {f for fs in new_tissues.values() for f in fs if f.startswith("rx/c9_tissues_ref_")} == set(batch_candidates)
    for row in batch["items"]:
        raw = (ROOT / row["master"]).read_bytes()
        assert row["width"] == 1376 and row["height"] == 768 and digest(raw) == row["masterSha256"]
        if row["status"] == "REJECTED_ANATOMY_HOLD":
            assert "activeFile" not in row and row.get("rejectionReason")
            assert all(meta.get("sourceMaster") != row["master"] for meta in current.get("plateMeta", {}).values())

    # Non-Tissues chapter mappings are structurally immutable here.
    out = copy.deepcopy(current)
    out["schema"] = "anvexia/realistic-plates/v3"
    out["labelMode"] = "external-arrows-v1"
    out["assets"]["c9_tissues"] = new_tissues
    out["sectionVisualPolicy"] = {"c9_tissues": {
        sec: {k: copy.deepcopy(v) for k, v in row.items() if k != "plates"}
        for sec, row in sections.items()
    }}

    placements: dict[str, list[tuple[str, str]]] = {}
    for wid, groups in out["assets"].items():
        for sec, files in groups.items():
            assert files, f"empty active list: {wid}/{sec}; use sectionVisualPolicy"
            for file in files:
                placements.setdefault(file, []).append((wid, sec))
    active_files = set(placements)
    assert len(out["assets"]) == 33
    active_sections = {(w, s) for w, g in out["assets"].items() for s in g}
    policy_sections = {("c9_tissues", s) for s in sections}
    assert len(active_sections | policy_sections) == 345

    # Rebuild every active-only table; historical material goes to qualityHold.
    out["labels"], out["plateMeta"], out["credits"] = {}, {}, {}
    out["figureStudy"] = {}
    for file in sorted(active_files):
        raw = (ROOT / "assets/2d" / file).read_bytes()
        kind, width, height = image_size(raw, file)
        previous_meta = (old_records.get(file) or {}).get("plateMeta") or current.get("plateMeta", {}).get(file) or {}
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
        if file in batch_candidates:
            row = batch_candidates[file]
            assert digest(raw) == row["sha256"] and len(raw) == row["bytes"]
            assert b"VP8L" in raw[:64], f"{file}: original candidate must be lossless VP8L"
            meta.update({
                "labelWidth": width, "labelHeight": height,
                "allowUpscale": False, "genuine8K": False,
                "qualityClass": "cell-direction-original-candidate",
                "qualityBatch": batch["batchId"], "subject": row["subject"],
                "sourceMaster": row["master"], "sourceMasterSha256": row["masterSha256"],
                "decodedRgbSha256": row["decodedRgbSha256"], "decodedRgbaSha256": row["decodedRgbaSha256"],
                "scientificApproval": "PENDING", "ownerApproval": "PENDING",
            })
            out["labels"][file] = copy.deepcopy(annotations[row["annotationKey"]]["labels"])
            out["figureStudy"][file] = copy.deepcopy(annotations[row["annotationKey"]]["study"])
            out["credits"][file] = (
                "Anvexia original AI teaching illustration · batch tissues-reference-001 · authored from "
                "NCERT syllabus concepts without copying NCERT artwork · native 1376x768 PNG master and "
                "decoded-pixel-identical lossless VP8L · agent visual/anatomy screen PASS; scientific/teacher "
                "and owner approval PENDING · see authoring/tissues_reference_batch1.json and CREDITS.md"
            )
        else:
            source = old_records.get(file)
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
    retired = copy.deepcopy(snapshot.get("retiredPlates") or {})
    for file, replacements in RETIREMENT_REPLACEMENTS.items():
        row = retired[file]
        old_replacements = list(row.get("replacementPlates") or [])
        if old_replacements != replacements:
            row["supersededReplacementsHeld"] = old_replacements
            row["replacementPlates"] = replacements
            row["replacementAuditNote"] = (
                "Earlier NCERT replacement plates were themselves withdrawn to visual-quality hold; "
                "only currently active original/legacy matches are listed."
            )
    quality_hold = {}
    for file in sorted(old_tissues_files - active_files):
        raw = (ROOT / "assets/2d" / file).read_bytes()
        old = old_records[file]
        meta = old["plateMeta"]
        baseline_row = load(ROOT / "qa/plate_quality_baseline.json")["files"][file]
        assert digest(raw) == baseline_row["sha256"] and (meta["width"], meta["height"]) == image_size(raw, file)[1:]
        is_native = file in native_files
        replacements = [f for f in DIRECT_REPLACEMENTS.get(file, []) if f in active_files]
        reason = (
            "NCERT textbook mirror withdrawn from active display: syllabus reference only, not original "
            "Cell-direction artwork; printed labels/tiny panels/native raster detail do not meet the new visual policy."
            if is_native else
            "Legacy Tissues artwork withdrawn from active display after exact-subject original replacement or "
            "removal of generic/mismatched multi-plate inheritance; retained only for byte-level audit."
        )
        former = [f"c9_tissues/{sec}" for sec, files in old_tissues.items() if file in files]
        retired[file] = {
            "retiredAt": HOLD_DATE, "chapter": "c9_tissues", "reason": reason,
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
    assert native_files <= set(quality_hold), "every rejected native mirror must be held"
    out["retiredPlates"] = retired
    out["qualityHold"] = {
        "schema": "anvexia/plate-quality-hold/v1",
        "policy": "Inactive, byte-preserved audit evidence only; no held plate may be mapped or offered by the reader.",
        "plates": quality_hold,
    }

    # Record removals from shared plates without erasing their non-Tissues uses.
    removed = { (r["plate"], r["chapter"], str(r["formerSection"])): copy.deepcopy(r)
                for r in snapshot.get("removedPlacements") or [] }
    for sec, files in old_tissues.items():
        for file in files:
            if file in new_tissues.get(sec, []) or file not in active_files:
                continue
            key = (file, "c9_tissues", sec)
            retained = sorted(f"{w}/{s}" for w, s in placements.get(file, []))
            removed[key] = {
                "plate": file, "chapter": "c9_tissues", "formerSection": sec,
                "reason": "Curated subject-map correction: generic or mismatched inherited Tissues placement removed.",
                "retainedPlacements": retained, "bytesPreserved": True, "sha256": digest((ROOT / "assets/2d" / file).read_bytes()),
            }
    out["removedPlacements"] = list(removed.values())

    # Keep unrelated scoped studies; author fresh Tissues readings from pack text.
    out["figureStudyBySection"] = {
        k: copy.deepcopy(v) for k, v in current.get("figureStudyBySection", {}).items()
        if "|c9_tissues/" not in k and k.split("|", 1)[0] in active_files
    }
    chapter = next(c for c in build_chapters.parse() if c["id"] == "c9_tissues")
    spreads = [build_chapters.build_spread(chapter, i, t) for i, t in enumerate(chapter["topics"])]
    for sp in spreads:
        sec = sp["section"]
        for file in new_tissues.get(sec, []):
            default = out["figureStudy"].get(file)
            if not default:
                continue
            key = f"{file}|c9_tissues/{sec}"
            out["figureStudyBySection"][key] = {
                "en": fit_reading(sp["title"], sp.get("figNote", ""), sp["concept"], default["en"]),
                "hi": fit_reading(sp["titleHi"], sp.get("figNoteHi", ""), sp["conceptHi"], default["hi"]),
            }
            for lang in ("en", "hi"):
                study = out["figureStudyBySection"][key][lang]
                assert 260 <= len(study) <= 900, (key, lang, len(study))
            assert not DEVA.search(out["figureStudyBySection"][key]["en"])
            assert sum(1 for ch in out["figureStudyBySection"][key]["hi"] if DEVA.search(ch)) >= len(out["figureStudyBySection"][key]["hi"]) * 0.5

    on_disk = {f"rx/{p.name}" for p in (ROOT / "assets/2d/rx").iterdir() if p.is_file()}
    assert on_disk == active_files | set(retired), (
        f"store mismatch: unclassified={sorted(on_disk-active_files-set(retired))}, "
        f"missing={sorted((active_files|set(retired))-on_disk)}")
    out["managedChapters"] = {"c9_tissues": "tools/sync_visual_plates.py"}
    source = dict(out.get("source") or {})
    source["visualPolicy"] = (
        "Cell visual direction protected by qa/plate_quality_baseline.json; Tissues uses curated subject "
        "mapping plus original lossless candidates. NCERT mirrors are inactive byte-preserved holds."
    )
    source["originalBatches"] = ["authoring/tissues_reference_batch1.json"]
    out["source"] = source
    text = json.dumps(out, ensure_ascii=False, indent=2) + "\n"
    if check:
        if REGISTER.read_text(encoding="utf-8") != text:
            raise SystemExit("FAIL sync_visual_plates: register stale; run python3 tools/sync_visual_plates.py")
    else:
        REGISTER.write_text(text, encoding="utf-8")
    print(
        f"{'PASS' if check else 'Compiled'} visual plates: {len(active_files)} active · "
        f"{len(active_sections)} plated sections + {len(policy_sections-active_sections)} explicit no-plate/hold sections · "
        f"Tissues {len(set(f for fs in new_tissues.values() for f in fs))} active ({len(batch_candidates)} original candidates) · "
        f"{len(retired)} byte-preserved retirements ({len(native_files)} NCERT mirrors held)"
    )


if __name__ == "__main__":
    main(check="--check" in sys.argv)
