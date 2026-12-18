#!/usr/bin/env python3
"""Synchronise the expanded Tissues EVPACK without regenerating other chapters.

Retained scenes keep their original block IDs, part IDs and geometry; only their
spread indices move to the source order. New scenes are deterministic declarative
part rings whose captions come from the same reviewed bilingual Focus terms.
"""
from __future__ import annotations

import copy
import json
import math
import re
import sys
from pathlib import Path
import build_chapters

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "authoring/tissues_source"
PACK = ROOT / "authoring/packs/c9_tissues.json"
PALETTE = [0x2F8FD8, 0x14A07A, 0xE0A02A, 0x8B5FC7, 0xD4594F, 0x2C93A8]
SHAPES = ["capsule", "sphere", "torus", "box", "cylinder", "cone"]


def slug(value: str) -> str:
    return re.sub(r"^_+|_+$", "", re.sub(r"[^a-z0-9]+", "_", value.lower()))[:48] or "part"


def new_block(spread: dict, index: int) -> dict:
    sid = f"c9_tissues::spread_{spread['section'].replace('.', '_')}"
    rows = list(zip(spread["labelsHi"], spread["vocab"] + spread["vocab"][0:0]))
    # Every Focus card, including cards four and five, has a definition in the
    # expansion record. Read it from the caption register instead of vocab's
    # three-card glossary window.
    captions = json.loads((ROOT / "authoring/tissues_captions.json").read_text(encoding="utf-8"))[spread["section"]]
    parts = []
    n = len(captions)
    stem = slug(spread["id"])
    for j, (en, hi, definition_en, definition_hi) in enumerate(captions):
        parts.append({
            "id": f"{stem}__p{j}",
            "kind": SHAPES[(index + j) % len(SHAPES)],
            "label_en": en,
            "label_hi": hi,
            "position": [round(math.cos(j / n * math.tau) * 1.15, 3),
                         round(math.sin(j / n * math.tau) * 0.66, 3),
                         -0.45 + (j % 3) * 0.3],
            "radius": [0.25, 0.28, 0.32, 0.27, 0.30, 0.25][j % 6],
            "color": PALETTE[j % len(PALETTE)],
            "opacity": 1,
            "pickable": True,
        })
    return {
        "id": sid, "sceneId": sid, "spread": index,
        "engine": "bio", "class": "IX", "subject": "biology",
        "title_en": spread["title"], "title_hi": spread["titleHi"],
        "spec": {
            "id": sid + "::spec", "class": "IX", "subject": "biology", "engine": "bio",
            "title_en": spread["title"], "title_hi": spread["titleHi"],
            "captions": {"en": "Data-driven 3D figure", "hi": "आँकड़ा-आधारित त्रिविम आकृति"},
            "parts": parts,
        },
    }


def main() -> None:
    base = json.loads((SRC / "base_27_pack.json").read_text(encoding="utf-8"))
    section_map = json.loads((SRC / "section_map.json").read_text(encoding="utf-8"))["sections"]
    captions = json.loads((ROOT / "authoring/tissues_captions.json").read_text(encoding="utf-8"))
    chapter = next(c for c in build_chapters.parse() if c["id"] == "c9_tissues")
    spreads = [build_chapters.build_spread(chapter, i, t) for i, t in enumerate(chapter["topics"])]
    assert len(spreads) == len(section_map) == len(captions) == 58
    base_blocks = {row["id"]: block for row, block in zip(base["sections"], base["3d_blocks"])}
    assert len(base_blocks) == 27

    pack = copy.deepcopy(base)
    pack["sections"], pack["3d_blocks"], pack["quiz"], pack["bilingual_captions"] = [], [], [], {}
    used_parts, retained_parts = set(), set()
    for i, (row, sp) in enumerate(zip(section_map, spreads)):
        assert row["section"] == sp["section"] == list(captions)[i]
        pack["sections"].append({
            "id": sp["section"], "title_en": sp["title"], "title_hi": sp["titleHi"],
            "spread": i, "color": "#4f9c6b",
        })
        if row["retainedFrom"] is not None:
            block = copy.deepcopy(base_blocks[row["retainedFrom"]])
            block["spread"] = i
            for target in (block, block["spec"]):
                target["title_en"], target["title_hi"] = sp["title"], sp["titleHi"]
            retained_parts.update(p["id"] for p in block["spec"]["parts"])
        else:
            block = new_block(sp, i)
        parts = block["spec"]["parts"]
        rows = captions[sp["section"]]
        assert len(parts) == len(rows), f"{sp['section']}: part/caption arity"
        for part, (en, hi, definition_en, definition_hi) in zip(parts, rows):
            assert part["id"] not in used_parts, f"Duplicate part ID {part['id']}"
            used_parts.add(part["id"])
            assert en and hi and definition_en and definition_hi
            assert any("\u0900" <= ch <= "\u097f" for ch in hi + definition_hi), part["id"]
            part["label_en"], part["label_hi"] = en, hi
            pack["bilingual_captions"][part["id"]] = {
                "title_en": en, "title_hi": hi,
                "definition_en": definition_en, "definition_hi": definition_hi,
            }
        pack["3d_blocks"].append(block)
        en, hi = sp["predict"], sp["predictHi"]
        pack["quiz"].append({
            "id": f"q_{i}", "q_en": en["q"], "q_hi": hi["q"],
            "options_en": en["options"], "options_hi": hi["options"],
            "a": en["a"], "why_en": en["why"], "why_hi": hi["why"],
        })

    expected_retained = {p["id"] for b in base["3d_blocks"] for p in b["spec"]["parts"]}
    assert retained_parts == expected_retained, "A retained 3D part was dropped or renamed"
    assert len(used_parts) == sum(len(rows) for rows in captions.values()) == 280
    pack["generated_by"] = "EVPACK surgical Tissues 58-spread source-order compiler · tools/sync_tissues_pack.py"
    encoded = json.dumps(pack, ensure_ascii=False, indent=2) + "\n"
    if "--check" in sys.argv[1:]:
        assert PACK.read_text(encoding="utf-8") == encoded, "Tissues EVPACK drift; run tools/sync_tissues_pack.py"
        print(f"PASS Tissues EVPACK: 58 sections/quizzes/scenes, {len(used_parts)} bilingual part captions")
    else:
        PACK.write_text(encoded, encoding="utf-8")
        print(f"Tissues EVPACK synchronised: 58 sections/quizzes/scenes, {len(used_parts)} bilingual part captions")


if __name__ == "__main__":
    main()
