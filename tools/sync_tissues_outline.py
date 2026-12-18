#!/usr/bin/env python3
"""Project the reviewed Class IX Tissues outline into the 58-spread source order."""
from __future__ import annotations
import copy
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "authoring/tissues_source"


def item_type(source: str) -> str:
    s = source.lower()
    if "activity" in s:
        return "activity"
    if "exercise" in s or "revise" in s:
        return "exercise"
    if "table" in s:
        return "table"
    if "scientist" in s:
        return "scientist"
    if "journey" in s or "quest" in s:
        return "inquiry"
    if "glance" in s:
        return "summary"
    if "fig." in s:
        return "figure"
    return "heading"


def main() -> None:
    base = json.loads((SRC / "base_27_outline.json").read_text(encoding="utf-8"))
    rows = json.loads((SRC / "section_map.json").read_text(encoding="utf-8"))["sections"]
    topics = json.loads((ROOT / "authoring/tissues_expansion.json").read_text(encoding="utf-8"))["topics"]
    visual_sections = json.loads((ROOT / "authoring/tissues_visual_map.json").read_text(encoding="utf-8"))["sections"]
    by_old = {}
    for item in base["items"]:
        by_old.setdefault(item["section"], []).append(item)
    out, seq = [], 0
    for row in rows:
        sec, old = row["section"], row["retainedFrom"]
        if sec in topics or old is None:
            topic = topics[sec]
            concept = topic["concept"].lower()
            keywords = []
            for term in topic["terms"]:
                label = term[0]
                candidates = [label, label.split(":", 1)[0], label.split("—", 1)[0].strip()]
                hit = next((c for c in candidates if len(c) > 2 and c.lower() in concept), None)
                if hit and hit not in keywords:
                    keywords.append(hit)
                if len(keywords) == 4:
                    break
            item = {"section": sec, "seq": 0, "title": topic["en"],
                    "type": item_type(row["sourceElement"]), "keywords": keywords,
                    "sourceElement": row["sourceElement"], "printedPages": row["printedPages"]}
            items = [item]
        else:
            items = []
            for old_item in by_old[old]:
                item = copy.deepcopy(old_item)
                item["section"] = sec
                items.append(item)
        policy = visual_sections[sec]
        plates = policy["plates"]
        for j, item in enumerate(items):
            seq += 1
            item["seq"] = seq
            item["visualStatus"] = policy["status"]
            item["visualSubject"] = policy["subject"]
            item.pop("plate", None)
            item.pop("also_plates", None)
            if j == 0 and plates:
                item["plate"] = plates[0]
                if len(plates) > 1:
                    item["also_plates"] = plates[1:]
            out.append(item)
    result = {"book_title": base["book_title"], "chapter": "c9_tissues", "items": out}
    path = ROOT / "authoring/book_outline_c9_tissues.json"
    encoded = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if "--check" in sys.argv[1:]:
        assert path.read_text(encoding="utf-8") == encoded, "Tissues outline drift; run tools/sync_tissues_outline.py"
        print(f"PASS Tissues outline: {len(out)} reading-order items across 58 sections")
    else:
        path.write_text(encoded, encoding="utf-8")
        print(f"Tissues outline synchronised: {len(out)} reading-order items across 58 sections")


if __name__ == "__main__":
    main()
