#!/usr/bin/env python3
"""Synchronise reviewed Tissues expansion records without reverting curated text.

``section_map.json`` is the reading-order authority and ``tissues_visual_map.json``
is the active plate authority. Expansion topics compile into the syllabus, quiz
overlay and Focus captions. Retained sections that have already received surgical
science/language corrections remain authoritative in the tracked 58-spread files;
they are never overwritten from the older 27-spread frozen snapshot. Stable IDs
and answer slots are preserved. ``--check`` proves byte-idempotence.
"""
from __future__ import annotations

import copy
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "authoring/tissues_source"
SYLLABUS = ROOT / "authoring/syllabus_ix.txt"
OVERLAY = ROOT / "authoring/tissues_overlay.json"
CAPTIONS = ROOT / "authoring/tissues_captions.json"


def read(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def encode_json(value) -> str:
    return json.dumps(value, ensure_ascii=False, indent=2) + "\n"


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
        "id": topic["id"], "short": topic["short"],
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
            "type": "atlas", "fig": {"kind": topic["kind"], "labels": labels}, "params": {},
            "controls": [{"id": "p", "min": 1, "max": n, "value": 1, "step": 1,
                          "label": {"en": "Focus card", "hi": "फ़ोकस कार्ड"}}],
            "readouts": [{"label": "Card", "labelHi": "कार्ड", "expr": "p", "unit": f"/ {n}"}],
        },
        "labelsHi": labels_hi, "groupDesc": topic["fact"],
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


def strings(value):
    if isinstance(value, dict):
        for child in value.values():
            yield from strings(child)
    elif isinstance(value, list):
        for child in value:
            yield from strings(child)
    elif isinstance(value, str):
        yield value


def main() -> None:
    check = "--check" in sys.argv[1:]
    section_map = read(SRC / "section_map.json")
    rows = section_map["sections"]
    visual_sections = read(ROOT / "authoring/tissues_visual_map.json")["sections"]
    expansion = read(ROOT / "authoring/tissues_expansion.json")["topics"]
    base_overlay = read(SRC / "base_27_overlay.json")
    current_overlay = read(OVERLAY)
    current_captions = read(CAPTIONS)
    base_lines = {}
    for line in (SRC / "base_27_topics.txt").read_text(encoding="utf-8").splitlines():
        if line.strip():
            match = re.match(r"^@T(?:\|| )([^|]+)\|", line)
            assert match, line[:80]
            base_lines[match.group(1).strip()] = line

    assert section_map["count"] == len(rows) == len(current_overlay["spreads"]) == len(current_captions) == 58
    assert set(visual_sections) == {r["section"] for r in rows}
    plates = sorted({p for policy in visual_sections.values() for p in policy["plates"]})
    missing = [p for p in plates if not (ROOT / "assets/2d" / p).is_file()]
    assert not missing, f"Missing active Tissues plates: {missing}"
    assert len(plates) == 66, f"Expected 66 active unique Tissues plates, got {len(plates)}"

    # Every explicit NCERT figure reference must name a real source element in
    # this chapter. Cross-references are valid; only ungrounded numbers fail.
    known_figs = set(re.findall(r"Fig\.\s*(3\.\d+)", " ".join(r["sourceElement"] for r in rows)))
    assert known_figs == {f"3.{n}" for n in range(1, 26)}, known_figs

    original_lines = SYLLABUS.read_text(encoding="utf-8").splitlines()
    current_lines, in_tissues = {}, False
    for line in original_lines:
        if line.startswith("@CH ") or line.startswith("@CH|"):
            in_tissues = line.split("|", 2)[1].strip() == "c9_tissues" if line.startswith("@CH|") else line.split("|", 1)[0].strip() == "@CH c9_tissues"
        elif in_tissues and line.strip().startswith("@T"):
            current_lines[line.split("|", 1)[0].replace("@T ", "@T|").split("|", 1)[1].strip()] = line
    assert set(current_lines) == set(visual_sections), "Canonical Tissues @T block is incomplete"

    spreads, captions, syllabus_lines, answer_positions = {}, {}, [], []
    used_ids, old_id_owners = set(), {}
    for row in rows:
        sec, old_sec = row["section"], row["retainedFrom"]
        prior = current_overlay["spreads"][sec]
        answer = prior["predict"]["a"]
        assert answer == prior["predictHi"]["a"] and answer in (0, 1, 2), sec
        topic = expansion.get(sec)
        if topic is not None:
            spread = spread_from_topic(topic, answer)
            line = topic_line(sec, topic)
            cap_rows = [list(r) for r in topic["terms"]]
        else:
            # Preserve surgical text/caption corrections to retained spreads.
            spread = copy.deepcopy(prior)
            line = current_lines[sec]
            cap_rows = copy.deepcopy(current_captions[sec])
            # Captions are the bilingual Focus-term authority; mirror corrected
            # Hindi labels into the retained overlay without flattening its
            # separately curated three-item glossary.
            spread["labelsHi"] = [r[1] for r in cap_rows]
            n = len(cap_rows)
            spread["challenge"]["textHi"] = (
                f"कार्ड {n}/{n} ({cap_rows[-1][1]}) तक पहुँचें और फिर दो चित्र-कार्ड छूएँ।")
            if old_sec is not None:
                assert old_sec in base_lines and old_sec in base_overlay["spreads"]
        if old_sec is not None:
            assert spread["id"] == base_overlay["spreads"][old_sec]["id"], (
                f"Retained ID changed for {old_sec} -> {sec}")
            old_id_owners[old_sec] = spread["id"]
        assert spread["id"] not in used_ids, f"Duplicate spread ID {spread['id']} at {sec}"
        used_ids.add(spread["id"])
        assert len(spread["predict"]["options"]) == len(spread["predictHi"]["options"]) == 3
        assert 3 <= len(cap_rows) <= 8
        assert all(len(r) == 4 and all(str(x).strip() for x in r) for r in cap_rows), sec
        # Focus labels, overlay atlas labels and caption rows must stay in lockstep.
        assert spread["scene"]["fig"]["labels"] == [r[0] for r in cap_rows], sec
        assert spread["labelsHi"] == [r[1] for r in cap_rows], sec
        if topic is not None:
            assert spread["vocab"] == [[r[0], r[2]] for r in cap_rows[:3]], sec
            assert spread["vocabHi"] == [[r[1], r[3]] for r in cap_rows[:3]], sec
        for text in list(strings(spread)) + [line] + list(strings(cap_rows)):
            for fig in re.findall(r"(?:Fig\.|Figure|चित्र)\s*(3\.\d+)", text):
                assert fig in known_figs, f"{sec}: ungrounded NCERT figure reference {fig}"
            assert "rx/" not in text, f"{sec}: obsolete hard-coded plate path in text/overlay"
        spreads[sec], captions[sec] = spread, cap_rows
        syllabus_lines.append(line)
        answer_positions.append(answer)

    assert len(old_id_owners) == 27, "Every one of the 27 base spreads must be retained"
    assert len(used_ids) == 58
    assert max(answer_positions.count(k) for k in range(3)) - min(answer_positions.count(k) for k in range(3)) <= 1
    overlay = copy.deepcopy(current_overlay)
    overlay["source"] = "NCERT Curiosity Class IX Science, Chapter 3 Tissues (pp. 28–47) · 58-spread source-ordered edition"
    overlay["spreads"], overlay["answerPositions"] = spreads, answer_positions

    out, inserted, in_tissues = [], False, False
    for line in original_lines:
        if line.startswith("@CH ") or line.startswith("@CH|"):
            in_tissues = line.split("|", 2)[1].strip() == "c9_tissues" if line.startswith("@CH|") else line.split("|", 1)[0].strip() == "@CH c9_tissues"
            out.append(line)
            continue
        if in_tissues and line.strip().startswith("@T"):
            if not inserted:
                out.extend(syllabus_lines)
                inserted = True
        else:
            out.append(line)
    assert inserted, "Could not locate canonical Tissues topic block"
    outputs = {
        OVERLAY: encode_json(overlay),
        CAPTIONS: encode_json(captions),
        SYLLABUS: "\n".join(out) + "\n",
    }
    drift = [str(p.relative_to(ROOT)) for p, text in outputs.items() if p.read_text(encoding="utf-8") != text]
    if check:
        assert not drift, f"Tissues authoring drift: {drift}; run tools/migrate_tissues_expansion.py"
    else:
        for path, text in outputs.items():
            path.write_text(text, encoding="utf-8")
    print(f"{'PASS' if check else 'Tissues authoring synchronised'}: 58 spreads · {len(expansion)} expansion topics · "
          f"{len(plates)} active unique plates · {sum(len(v) for v in captions.values())} Focus captions · "
          f"25/25 NCERT source figures indexed; text references grounded · retained corrections preserved · drift={len(drift)}")


if __name__ == "__main__":
    main()
