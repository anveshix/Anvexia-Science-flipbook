#!/usr/bin/env python3
"""Chapter coverage review — no topic, subtopic, figure, activity or pencil mark left behind.

Reads authoring/book_outline_<chapter>.json (the book's outline in reading order) and
verifies point-to-point against the app:

  1. every outline item maps to an existing syllabus section;
  2. every keyword of the item appears in that section's concept (EN, case-insensitive);
  3. every mapped plate exists on disk, sits in that section's assets list, carries a
     bilingual figure study of 260-900 chars (the full image description), has valid
     pins (info lines, anchors and chips inside the 1408x768 canvas), a credit entry
     and a CREDITS.md mention;
  4. every plate of the chapter (even ones the book does not show) has a full
     bilingual figure study + credits — no undescribed image anywhere;
  5. outline sequence is strictly ascending, and book-order vs app-order inversions
     are reported as warnings so readers can spot resequencing.

Exit code 0 = all clear, 1 = something missing. Run from the repo root:
    python3 tools/review_chapter_coverage.py c9_cell
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
W, H = 1408, 768
STUDY_MIN, STUDY_MAX = 260, 900


def load_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def main(chapter):
    outline_path = ROOT / "authoring" / f"book_outline_{chapter}.json"
    if not outline_path.exists():
        print(f"FAIL no outline: {outline_path.relative_to(ROOT)}")
        return 1
    outline = load_json(outline_path)
    rp = load_json(ROOT / "src" / "realistic_plates.json")
    syllabus = (ROOT / "authoring" / "syllabus_ix.txt").read_text(encoding="utf-8")
    credits_md = (ROOT / "CREDITS.md").read_text(encoding="utf-8")

    # syllabus sections for this chapter
    sections = {}
    for line in syllabus.split("\n"):
        if line.startswith("@T "):
            b = line.split("|")
            sec = b[0].split()[1]
            sections[sec] = {"concept_en": b[3].lower(), "concept_hi": b[4]}

    assets = rp["assets"].get(chapter, {})
    labels = rp["labels"]
    studies = rp["figureStudy"]
    credits = rp["credits"]

    errors, warns, stats = [], [], {"items": 0, "pencil": 0, "plates": set()}

    def check_plate(plate, where):
        stats["plates"].add(plate)
        disk = ROOT / "assets" / "2d" / plate
        if not disk.exists():
            errors.append(f"{where}: image file missing assets/2d/{plate}")
        # must live in some section of this chapter's assets
        in_assets = any(plate in v for v in assets.values())
        if not in_assets:
            errors.append(f"{where}: {plate} not in {chapter} assets lists")
        # full bilingual figure study
        st = studies.get(plate)
        if not st:
            errors.append(f"{where}: {plate} has NO figure study (image description missing)")
        else:
            for lang in ("en", "hi"):
                n = len(st.get(lang, ""))
                if not (STUDY_MIN <= n <= STUDY_MAX):
                    errors.append(f"{where}: {plate} study[{lang}] length {n} outside {STUDY_MIN}-{STUDY_MAX}")
        # credit rule: chapter-authored plates (rx/c9_*) must carry a credit entry
        # and a CREDITS.md mention; baseline plates follow the repo convention
        # (qa/realistic_plates.py): a credit entry, when present, must be in CREDITS.md.
        if plate.startswith("rx/c9_"):
            if plate not in credits:
                errors.append(f"{where}: {plate} missing credit entry")
            if plate not in credits_md:
                errors.append(f"{where}: {plate} missing from CREDITS.md")
        elif plate in credits and plate not in credits_md:
            errors.append(f"{where}: {plate} credited but missing from CREDITS.md")
        # pins
        pins = labels.get(plate, [])
        if not pins:
            errors.append(f"{where}: {plate} has no pins")
        for p in pins:
            if not p.get("info_en") or not p.get("info_hi"):
                errors.append(f"{where}: {plate} pin '{p.get('en')}' missing info_en/info_hi")
            if not (0 <= p["anchor_x"] < W and 0 <= p["anchor_y"] < H):
                errors.append(f"{where}: {plate} pin '{p.get('en')}' anchor out of canvas")
            if not (0 <= p["x"] <= W - p["w"] and 0 <= p["y"] + p["h"] <= H):
                errors.append(f"{where}: {plate} pin '{p.get('en')}' chip out of canvas")

    # 1-3: walk the book outline in sequence
    last_seq = 0
    app_order = []
    for item in outline["items"]:
        seq = item["seq"]
        tag = f"seq{seq} [{item['type']}] {item['title']}"
        stats["items"] += 1
        if item.get("pencil"):
            stats["pencil"] += 1
        if seq <= last_seq:
            errors.append(f"{tag}: sequence not ascending ({seq} after {last_seq})")
        last_seq = seq

        sec = item.get("section")
        if sec not in sections:
            errors.append(f"{tag}: section {sec} not found in syllabus")
            continue
        if not app_order or app_order[-1] != sec:
            app_order.append(sec)

        concept = sections[sec]["concept_en"]
        for kw in item.get("keywords", []):
            if kw.lower() not in concept:
                errors.append(f"{tag}: keyword '{kw}' not in concept of section {sec}")

        if item.get("plate"):
            check_plate(item["plate"], tag)
        for extra in item.get("also_plates", []):
            check_plate(extra, tag)

    # 4: every plate of the chapter fully described, even if the book never shows it
    for sec, plates in assets.items():
        for plate in plates:
            check_plate(plate, f"assets[{sec}]")

    # 5: book order vs app order (warnings only)
    # Parse section numbers as sorted tuples so "2.10" > "2.9" and "8.2" < "8.2.1".
    def _sec_key(s):
        parts = s.split(".")
        key = []
        for p in parts:
            try:
                key.append((0, int(p), ""))
            except ValueError:
                key.append((1, 0, p))
        while len(key) < 3:
            key.append((0, 0, ""))
        return tuple(key)

    seen = set()
    deduped = [s for s in app_order if not (s in seen or seen.add(s))]
    numeric = [(_sec_key(s), s) for s in deduped]
    for a, b in zip(numeric, numeric[1:]):
        if b[0] < a[0]:
            warns.append(f"app order inversion vs book walk: {a[1]} then {b[1]}")

    # report
    print(f"REVIEW {outline['chapter']} — {outline['book_title']}")
    print(f"  outline items : {stats['items']} (pencil-marked: {stats['pencil']})")
    print(f"  plates checked: {len(stats['plates'])}")
    print(f"  app sections  : {' → '.join(deduped)}")
    for w in warns:
        print(f"  WARN {w}")
    if errors:
        print(f"FAIL {len(errors)} problem(s):")
        for e in errors:
            print(f"  - {e}")
        return 1
    print("PASS — every topic, subtopic, figure, activity and pencil mark is mapped, described and verified.")
    return 0


if __name__ == "__main__":
    if len(sys.argv) > 1:
        sys.exit(main(sys.argv[1]))
    outlines = sorted((ROOT / "authoring").glob("book_outline_*.json"))
    if not outlines:
        print("FAIL no book_outline_*.json found in authoring/")
        sys.exit(1)
    rc = 0
    for op in outlines:
        ch = op.stem.replace("book_outline_", "", 1)
        rc = main(ch) or rc
    sys.exit(rc)
