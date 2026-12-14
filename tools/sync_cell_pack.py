#!/usr/bin/env python3
"""Synchronise only the 21-spread Class IX Cell EVPACK from declarative truth.

The pack is lazy/inert at runtime, so surgical chapter generation does not update
it. This compiler keeps the pack's identity/credit and rebuilds its section,
scene, bilingual-caption and quiz arrays in the same source order as WORLDS.c9_cell.
Run tools/sync_pack_metadata.py afterwards.
"""
from __future__ import annotations

import copy
import json
import math
import re
from pathlib import Path

import build_chapters

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / "authoring/packs/c9_cell.json"
CAPTIONS = ROOT / "authoring/cell_captions.json"
PALETTE = [0x2F8FD8, 0x14A07A, 0xE0A02A, 0x8B5FC7, 0xD4594F, 0x2C93A8]
SHAPES = ["capsule", "sphere", "torus", "box", "cylinder", "cone"]
CONTAMINATION = re.compile(r"[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufefc\u0e00-\u0e7f\u3002]|बाक़")


def new_block(spread: dict, index: int, captions: list[list[str]]) -> dict:
    sid = f"c9_cell::spread_{spread['section'].replace('.', '_')}"
    parts = []
    n = len(captions)
    for j, (en, hi, _definition_en, _definition_hi) in enumerate(captions):
        parts.append({
            "id": f"{spread['id']}__p{j}",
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
    pack = json.loads(PACK.read_text(encoding="utf-8"))
    captions = json.loads(CAPTIONS.read_text(encoding="utf-8"))
    chapter = next(c for c in build_chapters.parse() if c["id"] == "c9_cell")
    spreads = [build_chapters.build_spread(chapter, i, t) for i, t in enumerate(chapter["topics"])]
    assert len(spreads) == len(captions) == 21
    colors = {row["id"]: row["color"] for row in pack["sections"]}
    assert set(colors) == set(captions)

    rebuilt = copy.deepcopy(pack)
    rebuilt["sections"], rebuilt["3d_blocks"], rebuilt["quiz"], rebuilt["bilingual_captions"] = [], [], [], {}
    used_parts = set()
    for i, spread in enumerate(spreads):
        section = spread["section"]
        rows = captions[section]
        labels = spread["scene"]["fig"]["labels"]
        assert list(captions)[i] == section
        assert [row[0] for row in rows] == labels, f"{section}: caption/diagram node drift"
        rebuilt["sections"].append({
            "id": section, "title_en": spread["title"], "title_hi": spread["titleHi"],
            "spread": i, "color": colors[section],
        })
        block = new_block(spread, i, rows)
        for part, (en, hi, definition_en, definition_hi) in zip(block["spec"]["parts"], rows):
            assert part["id"] not in used_parts
            used_parts.add(part["id"])
            assert all((en, hi, definition_en, definition_hi))
            assert any("\u0900" <= ch <= "\u097f" for ch in hi + definition_hi)
            assert not CONTAMINATION.search(en + hi + definition_en + definition_hi)
            rebuilt["bilingual_captions"][part["id"]] = {
                "title_en": en, "title_hi": hi,
                "definition_en": definition_en, "definition_hi": definition_hi,
            }
        rebuilt["3d_blocks"].append(block)
        en, hi = spread["predict"], spread["predictHi"]
        assert en["a"] == hi["a"] and len(en["options"]) == len(hi["options"]) == 3
        rebuilt["quiz"].append({
            "id": f"q_{i}", "q_en": en["q"], "q_hi": hi["q"],
            "options_en": en["options"], "options_hi": hi["options"],
            "a": en["a"], "why_en": en["why"], "why_hi": hi["why"],
        })

    serialised = json.dumps(rebuilt, ensure_ascii=False, indent=2) + "\n"
    assert not CONTAMINATION.search(serialised), "Unexpected script contamination in Cell pack"
    PACK.write_text(serialised, encoding="utf-8")
    print(f"Cell EVPACK synchronised: 21 sections/quizzes/scenes, {len(used_parts)} bilingual part captions")


if __name__ == "__main__":
    main()
