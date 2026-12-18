#!/usr/bin/env python3
"""Synchronise the six-spread Exploration EVPACK from reviewed chapter authoring."""
from __future__ import annotations

import copy
import json
import math
import re
import sys
from pathlib import Path
import build_chapters

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / "authoring/packs/c9_exploration.json"
PALETTE = [0x4F8FB0, 0x20B8A6, 0xF0B35A, 0x8F7AD8, 0xE27368]
SHAPES = ["capsule", "sphere", "torus", "box", "cylinder"]


def slug(value: str) -> str:
    return re.sub(r"^_+|_+$", "", re.sub(r"[^a-z0-9]+", "_", value.lower()))[:48]


def block_for(spread: dict, index: int, captions: list) -> dict:
    sid = f"c9_exploration::spread_{spread['section'].replace('.', '_')}"
    parts = []
    for j, (en, hi, _def_en, _def_hi) in enumerate(captions):
        angle = j / len(captions) * math.tau
        parts.append({
            "id": f"{slug(spread['id'])}__p{j}", "kind": SHAPES[j],
            "label_en": en, "label_hi": hi,
            "position": [round(math.cos(angle) * 1.15, 3), round(math.sin(angle) * 0.68, 3), -0.36 + (j % 3) * 0.36],
            "radius": [0.28, 0.31, 0.34, 0.29, 0.32][j], "color": PALETTE[j], "opacity": 1, "pickable": True,
        })
    return {
        "id": sid, "sceneId": sid, "spread": index, "engine": "bio", "class": "IX", "subject": "biology",
        "title_en": spread["title"], "title_hi": spread["titleHi"],
        "spec": {"id": sid + "::spec", "class": "IX", "subject": "biology", "engine": "bio",
                 "title_en": spread["title"], "title_hi": spread["titleHi"],
                 "captions": {"en": "Data-driven inquiry figure", "hi": "आँकड़ा-आधारित अन्वेषण आकृति"},
                 "parts": parts},
    }


def main() -> None:
    base = json.loads(PACK.read_text(encoding="utf-8"))
    captions = json.loads((ROOT / "authoring/exploration_captions.json").read_text(encoding="utf-8"))
    chapter = next(c for c in build_chapters.parse() if c["id"] == "c9_exploration")
    spreads = [build_chapters.build_spread(chapter, i, t) for i, t in enumerate(chapter["topics"])]
    assert len(spreads) == len(captions) == 6
    pack = copy.deepcopy(base)
    pack["title_en"], pack["title_hi"] = chapter["en"], chapter["hi"]
    pack["sections"], pack["3d_blocks"], pack["quiz"], pack["bilingual_captions"] = [], [], [], {}
    used = set()
    for i, sp in enumerate(spreads):
        sec = sp["section"]
        rows = captions[sec]
        assert len(rows) == len(sp["scene"]["fig"]["labels"]) == 5
        pack["sections"].append({"id": sec, "title_en": sp["title"], "title_hi": sp["titleHi"],
                                 "spread": i, "color": "#4f8fb0"})
        block = block_for(sp, i, rows)
        for part, (en, hi, def_en, def_hi) in zip(block["spec"]["parts"], rows):
            assert part["id"] not in used and all((en, hi, def_en, def_hi))
            used.add(part["id"])
            pack["bilingual_captions"][part["id"]] = {
                "title_en": en, "title_hi": hi, "definition_en": def_en, "definition_hi": def_hi}
        pack["3d_blocks"].append(block)
        en, hi = sp["predict"], sp["predictHi"]
        pack["quiz"].append({"id": f"q_{i}", "q_en": en["q"], "q_hi": hi["q"],
                             "options_en": en["options"], "options_hi": hi["options"],
                             "a": en["a"], "why_en": en["why"], "why_hi": hi["why"]})
    assert len(used) == 30
    extras = json.loads((ROOT / "authoring/exploration_assessments.json").read_text(encoding="utf-8"))["items"]
    assert len(extras) == 14 and len({row["id"] for row in extras}) == 14
    spread_ids = {sp["section"] for sp in spreads}
    for row in extras:
        assert row["spread"] in spread_ids and row["a"] in (0, 1, 2)
        assert len(row["options_en"]) == len(row["options_hi"]) == 3
        assert len(set(row["options_en"])) == len(set(row["options_hi"])) == 3
        assert row["q_en"] and row["q_hi"] and row["why_en"] and row["why_hi"]
        pack["quiz"].append({"id": row["id"], "q_en": row["q_en"], "q_hi": row["q_hi"],
                             "options_en": row["options_en"], "options_hi": row["options_hi"],
                             "a": row["a"], "why_en": row["why_en"], "why_hi": row["why_hi"]})
    assert len(pack["quiz"]) == 20 and len({row["q_en"] for row in pack["quiz"]}) == 20
    answer_counts = [sum(row["a"] == i for row in pack["quiz"]) for i in range(3)]
    assert max(answer_counts) - min(answer_counts) <= 1, answer_counts
    pack["generated_by"] = "EVPACK Exploration six-spread source-order compiler · tools/sync_exploration_pack.py"
    encoded = json.dumps(pack, ensure_ascii=False, indent=2) + "\n"
    if "--check" in sys.argv[1:]:
        assert PACK.read_text(encoding="utf-8") == encoded, "Exploration EVPACK drift; run tools/sync_exploration_pack.py"
        print("PASS Exploration EVPACK: 6 sections/scenes · 20 bilingual quizzes · 30 complete bilingual part captions")
    else:
        PACK.write_text(encoded, encoding="utf-8")
        print("Exploration EVPACK synchronised: 6 sections/scenes · 20 bilingual quizzes · 30 bilingual part captions")


if __name__ == "__main__":
    main()
