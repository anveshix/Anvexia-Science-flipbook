#!/usr/bin/env python3
"""tools/study_brief.py — print everything needed to author a chapter's studies.

A figure study has to be written against the plate it sits under: the pins it
carries, the section it belongs to, and the chapter's own wording. Guessing from
the plate filename is how a reading ends up describing a picture that is not
there. This prints the brief for one chapter at a time so the authoring pass can
work chapter-by-chapter without loading a 1.2 MB register into view.

Usage:
    python3 tools/study_brief.py c10_reactions          # sections, plates, pins
    python3 tools/study_brief.py c10_reactions --todo   # only plates with no study
    python3 tools/study_brief.py --summary              # every chapter's shortfall
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REGISTER = ROOT / "src" / "realistic_plates.json"
GENERATED = ROOT / "src" / "chapters_generated.js"


def chapter_sections(chapter):
    """Section id -> (English heading, Hindi heading) from the generated packs.

    The packs are JS, not JSON, but each one stores a plain "sections" array, so
    a targeted regex is enough and keeps this tool dependency-free.
    """
    text = GENERATED.read_text(encoding="utf-8")
    marker = f'CHAPTER_PACKS["{chapter}"] = {{'
    start = text.find(marker)
    if start < 0:
        return {}
    blob = text[start:start + 40000]
    found = re.search(r'"sections":(\[.*?\]),"groups"', blob, re.S)
    if not found:
        return {}
    out = {}
    for sec in json.loads(found.group(1)):
        out[sec["id"]] = (sec.get("en", ""), sec.get("hi", ""))
    return out


def summary():
    data = json.loads(REGISTER.read_text(encoding="utf-8"))
    assets, studies = data["assets"], data["figureStudy"]
    rows = []
    for chapter in sorted(c for c in assets if c.startswith("c10")):
        sections = assets[chapter]
        unread = [s for s, plates in sections.items()
                  if not any(p in studies for p in plates)]
        need = {p for plates in sections.values() for p in plates if p not in studies}
        rows.append((chapter, len(sections), len(unread), len(need)))
    total_need = sum(r[3] for r in rows)
    for chapter, nsec, nunread, nneed in rows:
        print(f"{chapter:16s} sections {nsec:2d} · without a reading {nunread:2d} · plates needing a study {nneed:2d}")
    print(f"\ntotal: {sum(r[1] for r in rows)} sections · "
          f"{sum(r[2] for r in rows)} without a reading · {total_need} plates to write")


def brief(chapter, todo_only):
    data = json.loads(REGISTER.read_text(encoding="utf-8"))
    assets = data["assets"].get(chapter)
    if not assets:
        raise SystemExit(f"no such chapter in the register: {chapter}")
    studies, labels = data["figureStudy"], data["labels"]
    titles = chapter_sections(chapter)
    print(f"# {chapter} — {len(assets)} sections\n")
    for section in sorted(assets, key=lambda s: (len(s), s)):
        en, hi = titles.get(section, ("", ""))
        print(f"## {section}  {en}  |  {hi}")
        for plate in assets[section]:
            if todo_only and plate in studies:
                continue
            pins = labels.get(plate, [])
            state = "HAS STUDY" if plate in studies else "needs a study"
            print(f"   {plate}  [{state}] {len(pins)} pins")
            for pin in pins:
                note = (pin.get("info_en") or "").strip().replace("\n", " ")
                print(f"      · {pin.get('en','')} — {note[:110]}")
        print()


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    flags = {a for a in sys.argv[1:] if a.startswith("--")}
    if "--summary" in flags or not args:
        summary()
    else:
        brief(args[0], "--todo" in flags)
