#!/usr/bin/env python3
"""Deterministically compile the reviewed 27-spread Tissues base + expansion.

The section map is the only ordering authority.  Retained spreads come from the
immutable ``base_27_*`` snapshots unless an expansion record explicitly rescopes
that retained section.  New spreads use reviewed bilingual content and a Focus
card atlas activity.  Re-running this file is byte-idempotent.
"""
from __future__ import annotations

import copy
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "authoring/tissues_source"


def read(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, value) -> None:
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def spread_from_topic(topic: dict, answer: int) -> dict:
    terms = topic["terms"]
    labels = [row[0] for row in terms]
    labels_hi = [row[1] for row in terms]
    q = topic["quiz"]
    options = [q["d1"][0], q["d2"][0]]
    options_hi = [q["d1"][1], q["d2"][1]]
    options.insert(answer, q["correct"])
    options_hi.insert(answer, q["correctHi"])
    n = len(labels)
    eq, label, note = topic["formula"]
    return {
        "id": topic["id"],
        "short": topic["short"],
        "formula": {"label": label, "eq": eq, "note": note},
        "predict": {"q": q["q"], "options": options, "a": answer, "why": q["why"]},
        "predictHi": {"q": q["qHi"], "options": options_hi, "a": answer, "why": q["whyHi"]},
        "vocab": [[r[0], r[2]] for r in terms[:3]],
        "vocabHi": [[r[1], r[3]] for r in terms[:3]],
        "fig": f"3D {topic['kind']} · {topic['en']} · " + " → ".join(labels[:4]),
        "figHi": f"त्रिविम चित्र · {topic['hi']} · " + " / ".join(labels_hi[:3]),
        "tryHint": f"Move Focus card through all {n} labels; touch two diagram cards.",
        "hintHi": f"फ़ोकस कार्ड से सभी {n} लेबल देखें; दो चित्र-कार्ड छूएँ।",
        "challenge": {
            "text": f"Reach card {n} of {n} ({labels[-1]}), then touch two diagram cards.",
            "textHi": f"कार्ड {n}/{n} ({labels_hi[-1]}) तक पहुँचें और फिर दो चित्र-कार्ड छूएँ।",
            "target": {"key": "r0", "value": n, "op": "gte"},
        },
        "scene": {
            "type": "atlas",
            "fig": {"kind": topic["kind"], "labels": labels},
            "params": {},
            "controls": [{"id": "p", "min": 1, "max": n, "value": 1, "step": 1,
                          "label": {"en": "Focus card", "hi": "फ़ोकस कार्ड"}}],
            "readouts": [{"label": "Card", "labelHi": "कार्ड", "expr": "p", "unit": f"/ {n}"}],
        },
        "labelsHi": labels_hi,
        "groupDesc": topic["fact"],
    }


def topic_line(sec: str, topic: dict) -> str:
    labels = ";".join(r[0] for r in topic["terms"])
    fields = [
        f"@T {sec}", topic["en"], topic["hi"], topic["concept"], topic["conceptHi"],
        topic["fact"], topic["factHi"], topic["kind"], labels, "assessed",
        ";".join(topic["points"]), ";".join(topic["pointsHi"]),
        topic["figNote"], topic["figNoteHi"],
    ]
    assert all("|" not in field for field in fields), sec
    return "|".join(fields)


def main() -> None:
    section_map = read(SRC / "section_map.json")
    rows = section_map["sections"]
    expansion = read(ROOT / "authoring/tissues_expansion.json")["topics"]
    base_overlay = read(SRC / "base_27_overlay.json")
    base_captions = read(SRC / "base_27_captions.json")
    base_lines = {}
    for line in (SRC / "base_27_topics.txt").read_text(encoding="utf-8").splitlines():
        if line.strip():
            match = re.match(r"^@T(?:\|| )([^|]+)\|", line)
            assert match, line[:80]
            base_lines[match.group(1).strip()] = line

    assert section_map["count"] == len(rows) == 58
    assert len(base_lines) == len(base_overlay["spreads"]) == len(base_captions) == 27
    new_sections = [r["section"] for r in rows if r["retainedFrom"] is None]
    assert len(new_sections) == 31
    assert set(new_sections).issubset(expansion)

    # Verify every mapped native/imported raster before changing canonical files.
    plates = sorted({p for row in rows for p in row["plates"]})
    missing = [p for p in plates if not (ROOT / "assets/2d" / p).is_file()]
    assert not missing, f"Missing mapped Tissues plates: {missing}"
    assert len(plates) == 68, f"Expected 68 unique mapped plates, got {len(plates)}"

    # Preserve every unchanged legacy key, then place new/rescoped answers in
    # the currently least-used slot. Ties rotate by spread index, so the final
    # 58-item assessment key is balanced and reproducible.
    slot_counts = [0, 0, 0]
    for row in rows:
        if row["section"] not in expansion:
            slot_counts[base_overlay["spreads"][row["retainedFrom"]]["predict"]["a"]] += 1
    dynamic_answers = {}
    for i, row in enumerate(rows):
        if row["section"] in expansion:
            slot = min(range(3), key=lambda k: (slot_counts[k], (k - i) % 3))
            dynamic_answers[row["section"]] = slot
            slot_counts[slot] += 1

    spreads, captions, syllabus_lines, answer_positions = {}, {}, [], []
    used_ids, old_id_owners = set(), {}
    for i, row in enumerate(rows):
        sec, old_sec = row["section"], row["retainedFrom"]
        topic = expansion.get(sec)
        if topic is not None:
            # Rescoped retained rows deliberately carry the original stable ID;
            # all genuinely new rows must have IDs outside the retained set.
            answer = dynamic_answers[sec]
            spread = spread_from_topic(topic, answer)
            syllabus_lines.append(topic_line(sec, topic))
            cap_rows = [list(r) for r in topic["terms"]]
        else:
            assert old_sec in base_lines and old_sec in base_overlay["spreads"], row
            spread = copy.deepcopy(base_overlay["spreads"][old_sec])
            old_line = base_lines[old_sec].split("|")
            old_line[0] = f"@T {sec}"
            syllabus_lines.append("|".join(old_line))
            cap_rows = copy.deepcopy(base_captions[old_sec])
            answer = spread["predict"]["a"]
        if old_sec is not None:
            assert spread["id"] == base_overlay["spreads"][old_sec]["id"], (
                f"Retained ID changed for {old_sec} -> {sec}")
            old_id_owners[old_sec] = spread["id"]
        assert spread["id"] not in used_ids, f"Duplicate spread ID {spread['id']} at {sec}"
        used_ids.add(spread["id"])
        assert spread["predict"]["a"] == spread["predictHi"]["a"] == answer
        assert len(spread["predict"]["options"]) == len(spread["predictHi"]["options"]) == 3
        assert 3 <= len(cap_rows) <= 8
        assert all(len(r) == 4 and all(str(x).strip() for x in r) for r in cap_rows), sec
        spreads[sec] = spread
        captions[sec] = cap_rows
        answer_positions.append(answer)

    assert len(old_id_owners) == 27, "Every one of the 27 base spreads must be retained"
    assert len(used_ids) == 58
    assert len([a for a in answer_positions if a == 0]) >= 18
    assert max(answer_positions.count(k) for k in range(3)) - min(answer_positions.count(k) for k in range(3)) <= 1

    overlay = copy.deepcopy(base_overlay)
    overlay["source"] = "NCERT Curiosity Class IX Science, Chapter 3 Tissues (pp. 28–47) · 58-spread source-ordered edition"
    overlay["spreads"] = spreads
    overlay["answerPositions"] = answer_positions

    syllabus_path = ROOT / "authoring/syllabus_ix.txt"
    original = syllabus_path.read_text(encoding="utf-8").splitlines()
    # Replace by chapter ownership, not by line contents, so editing an
    # expansion record and re-running cannot leave an obsolete duplicate row.
    out, inserted, in_tissues = [], False, False
    for line in original:
        if line.startswith("@CH ") or line.startswith("@CH|"):
            in_tissues = line.split("|", 1)[0].strip() in ("@CH c9_tissues", "@CH")
            if line.startswith("@CH|"):
                in_tissues = line.split("|", 2)[1].strip() == "c9_tissues"
            out.append(line)
            continue
        if in_tissues and line.strip().startswith("@T"):
            if not inserted:
                out.extend(syllabus_lines)
                inserted = True
        else:
            out.append(line)
    assert inserted, "Could not locate canonical Tissues topic block"

    write_json(ROOT / "authoring/tissues_overlay.json", overlay)
    write_json(ROOT / "authoring/tissues_captions.json", captions)
    syllabus_path.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"Tissues migration complete: 58 spreads, {len(plates)} mapped plates, "
          f"{sum(len(v) for v in captions.values())} part captions; "
          f"answer positions={answer_positions}")


if __name__ == "__main__":
    main()
