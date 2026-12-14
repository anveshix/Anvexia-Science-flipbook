#!/usr/bin/env python3
"""Chapter coverage review — no topic, subtopic, figure, activity or pencil mark left behind.

Reads authoring/book_outline_<chapter>.json (the book's outline in reading order) and
verifies point-to-point against the app:

  1. every outline item maps to an existing syllabus section;
  2. every keyword of the item appears in that section's concept (EN, case-insensitive);
  3. every mapped plate exists on disk, sits in that section's assets list, carries a
     bilingual figure study of 260-900 chars (the full image description), has either
     printed-on-art label suppression or valid external-arrow anchors in native label space,
     decoded pixel metadata matching plateMeta, a credit entry and CREDITS.md mention;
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

from plate_formats import image_size

ROOT = Path(__file__).resolve().parent.parent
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
    syllabus = "\n".join((ROOT / "authoring" / name).read_text(encoding="utf-8")
                          for name in ("syllabus_ix.txt", "syllabus_x.txt"))
    credits_md = (ROOT / "CREDITS.md").read_text(encoding="utf-8")

    # Syllabus sections for this chapter only; section numbers repeat across books.
    sections, active_chapter = {}, None
    for line in syllabus.split("\n"):
        if line.startswith("@CH "):
            active_chapter = line.split("|", 1)[0].split()[1]
        elif line.startswith("@T ") and active_chapter == chapter:
            b = line.split("|")
            sec = b[0].split()[1]
            sections[sec] = {"concept_en": b[3].lower(), "concept_hi": b[4]}

    assets = rp["assets"].get(chapter, {})
    labels = rp["labels"]
    studies = rp["figureStudy"]
    credits = rp["credits"]
    plate_meta = rp.get("plateMeta") or {}
    policies = (rp.get("sectionVisualPolicy") or {}).get(chapter) or {}
    explicit_empty = {sec for sec, row in policies.items()
                      if row.get("status") in {"ORIGINAL_REQUIRED_HOLD", "TEXT_OR_EXERCISE_NO_PLATE"}}
    curated = chapter == "c9_tissues"
    decoded_cache = {}

    errors, warns, stats = [], [], {"items": 0, "pencil": 0, "plates": set()}

    def check_plate(plate, where):
        stats["plates"].add(plate)
        disk = ROOT / "assets" / "2d" / plate
        if not disk.is_file():
            errors.append(f"{where}: image file missing assets/2d/{plate}")
        elif plate not in decoded_cache:
            try:
                decoded_cache[plate] = image_size(disk.read_bytes(), plate)
            except ValueError as exc:
                decoded_cache[plate] = exc
        decoded = decoded_cache.get(plate)
        meta = plate_meta.get(plate)
        if isinstance(decoded, ValueError):
            errors.append(f"{where}: {plate} invalid image: {decoded}")
        elif decoded and (not meta or (meta.get("format"), meta.get("width"), meta.get("height")) != decoded):
            errors.append(f"{where}: {plate} plateMeta does not match decoded {decoded}")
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
        # Every active plate has explicit provenance; this does not imply approval.
        if plate not in credits:
            errors.append(f"{where}: {plate} missing credit entry")
        if plate not in credits_md:
            errors.append(f"{where}: {plate} missing from CREDITS.md")
        # Pre-labelled artwork carries zero runtime labels; every other plate
        # uses native-pixel anchors with external SVG arrows.
        pins = labels.get(plate, [])
        prelabeled = bool((meta or {}).get("prelabeled"))
        if (prelabeled and pins) or (not prelabeled and not pins):
            errors.append(f"{where}: {plate} invalid pre-labelled/external-arrow label contract")
        lw = (meta or {}).get("labelWidth", 1408)
        lh = (meta or {}).get("labelHeight", 768)
        if not (isinstance(lw, int) and isinstance(lh, int) and lw > 0 and lh > 0):
            errors.append(f"{where}: {plate} invalid label space {lw}x{lh}")
            return
        for p in pins:
            if not p.get("info_en") or not p.get("info_hi"):
                errors.append(f"{where}: {plate} pin '{p.get('en')}' missing info_en/info_hi")
            if not (0 <= p["anchor_x"] <= lw and 0 <= p["anchor_y"] <= lh):
                errors.append(f"{where}: {plate} external label '{p.get('en')}' anchor out of label space")
            present = [k in p for k in ("x", "y", "w", "h")]
            if any(present) and not all(present):
                errors.append(f"{where}: {plate} partial historical box for '{p.get('en')}'")
            elif all(present) and not (0 <= p["x"] and p["x"] + p["w"] <= lw and 0 <= p["y"] and p["y"] + p["h"] <= lh):
                errors.append(f"{where}: {plate} historical audit box out of label space")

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
            if curated and item["plate"] not in assets.get(sec, []):
                errors.append(f"{tag}: curated plate {item['plate']} is not placed in exact section {sec}")
            check_plate(item["plate"], tag)
        for extra in item.get("also_plates", []):
            if curated and extra not in assets.get(sec, []):
                errors.append(f"{tag}: curated companion plate {extra} is not placed in exact section {sec}")
            check_plate(extra, tag)
        if curated:
            policy = policies.get(sec)
            if not policy or item.get("visualStatus") != policy.get("status") or item.get("visualSubject") != policy.get("subject"):
                errors.append(f"{tag}: outline visual status/subject differs from curated policy")
            if sec in explicit_empty and (item.get("plate") or item.get("also_plates")):
                errors.append(f"{tag}: explicit hold/text-only section cannot request active artwork")

    # 4: every plate of the chapter fully described, even if the book never shows it
    for sec, plates in assets.items():
        for plate in plates:
            check_plate(plate, f"assets[{sec}]")

    visual_universe = set(assets) | explicit_empty
    if visual_universe != set(sections) or (set(assets) & explicit_empty):
        errors.append(f"chapter active/policy/syllabus sections differ: active-only={sorted(set(assets)-set(sections))}, "
                      f"syllabus-uncovered={sorted(set(sections)-visual_universe)}, active-explicit-empty={sorted(set(assets)&explicit_empty)}")
    if visual_universe - set(app_order):
        errors.append(f"chapter sections absent from outline: {sorted(visual_universe-set(app_order))}")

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
