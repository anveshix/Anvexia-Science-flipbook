#!/usr/bin/env python3
"""Compile the reviewed 58-spread Tissues plate migration without re-encoding art.

Active native PNG/JPEG plates and legacy WebPs share one extension-agnostic
manifest. Pixel dimensions and authored label-space dimensions are independent.
Seven superseded Tissues-exclusive files remain byte-preserved in an explicit
retirement register; a shared nervous-system file loses only its Tissues use.
"""
from __future__ import annotations

import copy
import hashlib
import json
import re
from pathlib import Path

import build_chapters
from plate_formats import image_size

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "authoring/tissues_source"
REGISTER = ROOT / "src/realistic_plates.json"
BASE_FILE = SRC / "base_27_realistic_plates.json"
HASH_FILE = SRC / "legacy_40_plate_hashes.json"
LATIN = re.compile(r"[A-Za-z]")
DEVA = re.compile(r"[\u0900-\u097f]")

RETIRE_REASONS = {
    "rx/c9_tissues_3_4_fig34_annual_rings.webp": (
        "Garbled lettering in the legacy synthetic annual-ring render; superseded by the native Fig. 3.4 plate.",
        ["rx/c9_tissues_fig3_4_annual_rings.png"]),
    "rx/c9_tissues_3_5_xylem_transport.webp": (
        "Unlabelled stylised xylem render superseded by the native four-component Fig. 3.9 plate.",
        ["rx/c9_tissues_fig3_9_vascular_tissue.png"]),
    "rx/c9_tissues_3_6_phloem_transport.webp": (
        "Unlabelled stylised phloem render superseded by the native four-component Fig. 3.9 plate.",
        ["rx/c9_tissues_fig3_9_vascular_tissue.png"]),
    "rx/c9_tissues_3_7_epithelial_types.webp": (
        "Unlabelled stylised epithelial render superseded by the native five-panel Fig. 3.11 and Table 3.2.",
        ["rx/c9_tissues_fig3_11_epithelial_types.png", "rx/c9_tissues_table3_2_epithelial_functions.jpg"]),
    "rx/c9_tissues_3_9_fig39_vascular.webp": (
        "Legacy study/lettering overgeneralised maturity: xylem parenchyma is living and phloem fibres are dead at maturity; superseded by native Fig. 3.9.",
        ["rx/c9_tissues_fig3_9_vascular_tissue.png"]),
    "rx/skeleton_joint--1.webp": (
        "Incomplete/cropped limb render superseded by native musculoskeletal and joint figures.",
        ["rx/c9_tissues_fig3_15_musculoskeletal.png", "rx/c9_tissues_fig3_16_joint_types.png"]),
    "rx/skeleton_joint--2.webp": (
        "Incomplete/cropped limb render superseded by native musculoskeletal and joint figures.",
        ["rx/c9_tissues_fig3_15_musculoskeletal.png", "rx/c9_tissues_fig3_16_joint_types.png"]),
}


def norm(text: str) -> str:
    text = re.sub(r"^\([a-z]\)\s*", "", text.lower())
    text = re.split(r"\s+[—:]\s+|\s+\(", text, maxsplit=1)[0]
    return re.sub(r"[^a-z0-9]+", " ", text).strip()


def fit_reading(title: str, note: str, concept: str, fallback: str) -> str:
    base = f"{title.strip()}. {note.strip()}" if note else title.strip()
    base = re.sub(r"\.\s*\.", ".", base)
    additions = [concept.split("¶")[0].strip(), fallback.strip()]
    text = base
    for addition in additions:
        if len(text) >= 340:
            break
        room = 875 - len(text) - 1
        if room < 80:
            break
        part = addition[:room]
        if len(part) < len(addition):
            cuts = [part.rfind(mark) for mark in ("。 ", "। ", ". ", "? ", "! ", " ", "।")]
            cut = max(cuts)
            if cut >= 70:
                part = part[:cut + (1 if cut == cuts[-1] else 0)].rstrip()
        if part and part not in text:
            text += " " + part
    if len(text) > 900:
        text = text[:899].rstrip() + "…"
    return text.strip()


def chip_specs(record: dict, width: int, height: int, glossary: dict) -> list[dict]:
    pins = record["pins"]
    per_row = 5 if width >= 1100 else 4 if width >= 600 else 2
    pad, gap = max(4, round(width * 0.01)), max(4, round(width * 0.007))
    chip_h = max(28, min(66, round(height * 0.085)))
    row_gap = max(4, round(height * 0.012))
    specs = []
    for i, pin in enumerate(pins):
        row, col = divmod(i, per_row)
        count = min(per_row, len(pins) - row * per_row)
        bw = (width - 2 * pad - (count - 1) * gap) // count
        x = pad + col * (bw + gap)
        if col == count - 1:
            bw = width - pad - x
        fx, fy = pin["anchor"]
        assert 0 < fx < 1 and 0 < fy < 1
        ax, ay = round(fx * width), round(fy * height)
        hit = glossary.get(norm(pin["en"]))
        info_en = hit[0] if hit else (
            f"{pin['en']} is the marked feature in “{record['title_en']}”. Compare its position with the adjacent labels and the figure study.")
        info_hi = hit[1] if hit else (
            f"{pin['hi']}: “{record['title_hi']}” में अंकित भाग। आसपास के नामों और चित्र-विवरण के साथ इसका स्थान व कार्य समझें।")
        assert not LATIN.search(pin["hi"] + info_hi), (record["title_en"], pin["en"], info_hi)
        assert DEVA.search(pin["hi"] + info_hi)
        specs.append({
            "en": pin["en"], "hi": pin["hi"],
            "x": x, "y": pad + row * (chip_h + row_gap), "w": bw, "h": chip_h,
            "info_en": info_en, "info_hi": info_hi,
            "anchor_x": ax, "anchor_y": ay,
        })
    return specs


def main() -> None:
    current_text = REGISTER.read_text(encoding="utf-8")
    if not BASE_FILE.exists():
        BASE_FILE.write_text(current_text, encoding="utf-8")
    current = json.loads(current_text)
    base = json.loads(BASE_FILE.read_text(encoding="utf-8"))
    assert len(base["assets"]["c9_tissues"]) == 27

    old_tissues = base["assets"]["c9_tissues"]
    old_files = sorted({p for files in old_tissues.values() for p in files})
    assert len(old_files) == 40
    actual_hashes = {p: hashlib.sha256((ROOT / "assets/2d" / p).read_bytes()).hexdigest() for p in old_files}
    if HASH_FILE.exists():
        assert actual_hashes == json.loads(HASH_FILE.read_text(encoding="utf-8")), "legacy Tissues bytes changed"
    else:
        HASH_FILE.write_text(json.dumps(actual_hashes, indent=2) + "\n", encoding="utf-8")

    section_rows = json.loads((SRC / "section_map.json").read_text(encoding="utf-8"))["sections"]
    native_assets = json.loads((SRC / "asset_sources.json").read_text(encoding="utf-8"))["assets"]
    native_by_file = {a["file"]: a for a in native_assets}
    native_records = json.loads((ROOT / "authoring/tissues_native_plates.json").read_text(encoding="utf-8"))["plates"]
    assert len(section_rows) == 58 and len(native_by_file) == len(native_records) == 36
    new_tissues = {row["section"]: list(row["plates"]) for row in section_rows}
    new_files = {p for files in new_tissues.values() for p in files}
    assert len(new_files) == 68 and len(new_files & set(old_files)) == 32
    assert set(native_by_file) == new_files - set(old_files)

    chapter = next(c for c in build_chapters.parse() if c["id"] == "c9_tissues")
    spreads = [build_chapters.build_spread(chapter, i, t) for i, t in enumerate(chapter["topics"])]
    captions = json.loads((ROOT / "authoring/tissues_captions.json").read_text(encoding="utf-8"))
    glossary = {}
    for rows in captions.values():
        for en, _hi, definition_en, definition_hi in rows:
            glossary.setdefault(norm(en), (definition_en, definition_hi))

    out = copy.deepcopy(current)
    # Remove every old or previously generated Tissues placement before rebuilding.
    out["assets"]["c9_tissues"] = new_tissues
    out["figureStudyBySection"] = {
        k: v for k, v in out.get("figureStudyBySection", {}).items() if "|c9_tissues/" not in k
    }
    out.setdefault("plateMeta", {})
    out["retiredPlates"] = {}
    out["removedPlacements"] = []

    # Native hashes and dimensions are hard gates; source bytes are never rewritten.
    for file, source in native_by_file.items():
        data = (ROOT / "assets/2d" / file).read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        assert digest == source["sha256"] and len(data) == source["bytes"], f"native bytes changed: {file}"
        kind, width, height = image_size(data, file)
        assert (width, height) == (source["width"], source["height"]), file
        record = native_records[file]
        out["figureStudy"][file] = copy.deepcopy(record["study"])
        out["labels"][file] = chip_specs(record, width, height, glossary)
        mirror = "Hariomkr147/Group-2-DS-and-AI-Lab-Project" if "Hariomkr147" in source["upstream"] else "hms2186/Litmus"
        rights = ("NCERT textbook imagery; extraction mirror licenses its code Apache-2.0, not NCERT images"
                  if mirror.startswith("Hariom") else
                  "NCERT-derived diagram; upstream Litmus has no repository licence and requires permission checking")
        out["credits"][file] = (
            f"NCERT Exploration Grade 9 Science, Ch. 3 {source['sourceLabel']}, printed p. {source['printedPage']} · "
            f"byte-preserved {kind.upper()} mirror: {mirror} · {source['upstream']} · {rights}; see CREDITS.md and "
            "authoring/tissues_source/license_verification.json")

    # Retire only files that have no placement outside old Tissues and no new use.
    other_placed = {p for wid, groups in current["assets"].items() if wid != "c9_tissues"
                    for files in groups.values() for p in files}
    exclusive = sorted(set(old_files) - new_files - other_placed - {"rx/nervous_system--1.webp"})
    assert set(exclusive) == set(RETIRE_REASONS) and len(exclusive) == 7
    for file in exclusive:
        path = ROOT / "assets/2d" / file
        data = path.read_bytes()
        assert hashlib.sha256(data).hexdigest() == actual_hashes[file]
        kind, width, height = image_size(data, file)
        reason, replacements = RETIRE_REASONS[file]
        out["retiredPlates"][file] = {
            "retiredAt": "2026-12-14", "chapter": "c9_tissues", "reason": reason,
            "formerPlacements": [f"c9_tissues/{sec}" for sec, files in old_tissues.items() if file in files],
            "replacementPlates": replacements, "bytesPreserved": True,
            "bytes": len(data), "sha256": actual_hashes[file], "width": width, "height": height,
            "credit": base.get("credits", {}).get(file, ""),
        }
        for key in ("figureStudy", "labels", "credits", "plateMeta"):
            out.get(key, {}).pop(file, None)

    shared_file = "rx/nervous_system--1.webp"
    out["removedPlacements"].append({
        "plate": shared_file, "chapter": "c9_tissues", "formerSection": "3.22",
        "reason": "Shared condition render removed from Tissues only; native Fig. 3.14 is the Tissues neuron plate.",
        "retainedPlacements": sorted(f"{wid}/{sec}" for wid, groups in out["assets"].items()
                                     for sec, files in groups.items() if wid != "c9_tissues" and shared_file in files),
        "bytesPreserved": True, "sha256": actual_hashes[shared_file],
    })
    assert out["removedPlacements"][0]["retainedPlacements"] == ["c10_control/6.3"]

    # Global placement index after the Tissues replacement.
    placements = {}
    for wid, groups in out["assets"].items():
        for sec, files in groups.items():
            for file in files:
                placements.setdefault(file, []).append((wid, sec))

    # Preserve moved reviewed readings and author readings for every new shared use.
    for row, sp in zip(section_rows, spreads):
        sec, old_sec = row["section"], row["retainedFrom"]
        for file in row["plates"]:
            key = f"{file}|c9_tissues/{sec}"
            moved = base.get("figureStudyBySection", {}).get(f"{file}|c9_tissues/{old_sec}") if old_sec else None
            if moved:
                out["figureStudyBySection"][key] = copy.deepcopy(moved)
            elif len(placements[file]) > 1:
                default = out["figureStudy"][file]
                out["figureStudyBySection"][key] = {
                    "en": fit_reading(sp["title"], sp.get("figNote", ""), sp["concept"], default["en"]),
                    "hi": fit_reading(sp["titleHi"], sp.get("figNoteHi", ""), sp["conceptHi"], default["hi"]),
                }
            if key in out["figureStudyBySection"]:
                study = out["figureStudyBySection"][key]
                for lang in ("en", "hi"):
                    assert 260 <= len(study[lang]) <= 900, (key, lang, len(study[lang]))
                assert not DEVA.search(study["en"]), key
                assert sum(1 for ch in study["hi"] if "\u0900" <= ch <= "\u097f") >= len(study["hi"]) * 0.5, key

    # Register actual pixel space and independent authored label space for every active plate.
    active_files = set(placements)
    out["plateMeta"] = {}
    for file in sorted(active_files):
        data = (ROOT / "assets/2d" / file).read_bytes()
        kind, width, height = image_size(data, file)
        native = file in native_by_file
        meta = {
            "width": width, "height": height, "format": kind,
            "labelWidth": width if native else 1408,
            "labelHeight": height if native else 768,
        }
        if native:
            meta["background"] = "paper"
        out["plateMeta"][file] = meta

    # Structural non-Tissues and legacy-geometry invariants.
    for wid, groups in current["assets"].items():
        if wid != "c9_tissues":
            assert out["assets"][wid] == groups, f"non-Tissues mapping drift: {wid}"
    for key, value in current.get("figureStudyBySection", {}).items():
        if "|c9_tissues/" not in key:
            assert out["figureStudyBySection"][key] == value, f"non-Tissues study drift: {key}"
    geometry = ("x", "y", "w", "h", "anchor_x", "anchor_y")
    for file in set(old_files) & new_files:
        assert len(out["labels"][file]) == len(base["labels"][file])
        for before, after in zip(base["labels"][file], out["labels"][file]):
            assert all(before[k] == after[k] for k in geometry), f"legacy pin geometry moved: {file}"
    for file, study in current["figureStudy"].items():
        if file not in set(old_files) | set(native_by_file):
            assert out["figureStudy"][file] == study, f"unrelated study drift: {file}"

    on_disk = {f"rx/{p.name}" for p in (ROOT / "assets/2d/rx").iterdir() if p.is_file()}
    assert on_disk == active_files | set(exclusive), (
        f"store mismatch: unclassified={sorted(on_disk - active_files - set(exclusive))}, missing={sorted(active_files - on_disk)}")
    sections = {(wid, sec) for wid, groups in out["assets"].items() for sec in groups}
    assert len(active_files) == 443 and len(sections) == 345 and len(out["assets"]) == 33, (
        len(active_files), len(sections), len(out["assets"]))
    out["managedChapters"] = {"c9_tissues": "tools/migrate_tissues_plates.py"}
    out["source"] = dict(base["source"], additionalSources=[
        "NCERT Exploration Grade 9 Science Ch. 3 pp. 28-47 — verified Drive PDF (authoring/tissues_source/pdf_verification.json)",
        "36 byte-preserved Tissues PNG/JPEG plates — provenance in authoring/tissues_source/asset_sources.json; rights status in license_verification.json",
    ])
    REGISTER.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    native_pins = sum(len(out["labels"][f]) for f in native_by_file)
    print(f"Tissues plates migrated: 68 active (32 legacy + 36 native), 58 sections, {native_pins} native pins; "
          f"443 active plates / 345 mapped sections; 7 retirements + 1 shared placement removal recorded")


if __name__ == "__main__":
    main()
