#!/usr/bin/env python3
"""Compile the canonical six-spread Chapter 1 expansion into syllabus/overlay/captions."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXPANSION = ROOT / "authoring/exploration_expansion.json"
SYLLABUS = ROOT / "authoring/syllabus_ix.txt"
OVERLAY = ROOT / "authoring/exploration_overlay.json"
CAPTIONS = ROOT / "authoring/exploration_captions.json"
DEVA = re.compile(r"[\u0900-\u097f]")


def control(ident, low, high, value, step, en, hi_text):
    return {"id": ident, "min": low, "max": high, "value": value, "step": step,
            "label": {"en": en, "hi": hi_text}}


def readout(label, label_hi, expr, unit):
    return {"label": label, "labelHi": label_hi, "expr": expr, "unit": unit}


def scene_for(topic: dict) -> tuple[dict, dict]:
    labels, labels_hi = topic["labels"], topic["labelsHi"]
    kind = topic["sceneKind"]
    scene = {"type": "atlas", "fig": {"kind": topic["kind"], "labels": labels}, "params": {}}
    if kind == "focus":
        scene["controls"] = [control("p", 1, 5, 1, 1, "Focus card", "फ़ोकस कार्ड")]
        scene["readouts"] = [readout("Card", "कार्ड", "p", "/ 5")]
        challenge = {"text": f"Reach card 5 of 5 ({labels[-1]}), then touch two diagram cards.",
                     "textHi": f"कार्ड 5/5 ({labels_hi[-1]}) तक जाएँ और फिर दो चित्र-कार्ड छूएँ।",
                     "target": {"key": "r0", "value": 5, "op": "gte"}}
    elif kind == "commute":
        scene["controls"] = [
            control("d", 0.8, 4.0, 2.4, 0.1, "Route distance (km)", "मार्ग-दूरी (km)"),
            control("v", 6, 18, 12, 1, "Moving speed (km/h)", "चाल (km/h)"),
            control("s", 0, 12, 4, 1, "Stopped time (min)", "रुका समय (min)"),
        ]
        scene["readouts"] = [
            readout("Moving time", "चलने का समय", "d/v*60", "min"),
            readout("Stopped time", "रुका समय", "s", "min"),
            readout("Total commute", "कुल यात्रा-समय", "d/v*60+s", "min"),
        ]
        challenge = {"text": "Set Total commute to at least 25 min, then touch two diagram cards.",
                     "textHi": "कुल यात्रा-समय कम से कम 25 min करें और फिर दो चित्र-कार्ड छूएँ।",
                     "target": {"key": "r2", "value": 25, "op": "gte"}}
    elif kind == "light":
        scene["controls"] = [control("d", 1, 400, 150, 1, "Distance (million km)", "दूरी (मिलियन km)")]
        scene["readouts"] = [
            readout("Light travel time", "प्रकाश-यात्रा समय", "d*1000000000/299792458", "s"),
            readout("In minutes", "मिनट में", "d*1000000000/299792458/60", "min"),
        ]
        challenge = {"text": "Set Light travel time to at least 600 s, then touch two diagram cards.",
                     "textHi": "प्रकाश-यात्रा समय कम से कम 600 s करें और फिर दो चित्र-कार्ड छूएँ।",
                     "target": {"key": "r0", "value": 600, "op": "gte"}}
    elif kind == "breathing":
        scene["controls"] = [
            control("r", 8, 20, 14, 1, "Breathing rate (breaths/min)", "श्वसन-दर (श्वास/min)"),
            control("v", 0.3, 0.8, 0.5, 0.1, "Assumed tidal volume (L)", "माना प्रश्वासी आयतन (L)"),
            control("b", 1, 5, 3, 1, "Balloon rate (balloons/min)", "गुब्बारा-दर (गुब्बारे/min)"),
        ]
        scene["readouts"] = [
            readout("Breaths per day", "दैनिक श्वास", "r*1440", "breaths/day"),
            readout("Tidal-air estimate", "प्रश्वासी वायु-अनुमान", "r*1440*v", "L/day"),
            readout("Balloon cross-check", "गुब्बारा पुनर्जाँच", "b*2*1440", "L/day"),
            readout("Method gap", "विधियों का अंतर", "abs(r*1440*v-b*2*1440)", "L/day"),
        ]
        challenge = {"text": "Make Method gap at most 1000 L/day by changing model inputs, then touch two diagram cards.",
                     "textHi": "प्रतिरूप के inputs बदलकर विधियों का अंतर अधिकतम 1000 L/day करें और दो चित्र-कार्ड छूएँ।",
                     "target": {"key": "r3", "value": 1000, "op": "lte"}}
    else:
        raise AssertionError(kind)
    return scene, challenge


def compile_data() -> tuple[str, str, str]:
    data = json.loads(EXPANSION.read_text(encoding="utf-8"))
    topics = data["topics"]
    assert list(topics) == [f"1.{i}" for i in range(1, 7)]
    overlay = {"chapter": "c9_exploration", "source": data["source"],
               "answerPositions": [topics[f"1.{i}"]["answerPosition"] for i in range(1, 7)], "spreads": {}}
    captions, topic_lines = {}, []
    for sec, t in topics.items():
        assert t["id"] == f"c9_exploration_{sec.replace('.', '_')}", f"{sec}: stable runtime spread ID changed"
        assert len(t["labels"]) == len(t["labelsHi"]) == len(t["terms"]) == 5
        assert t["labels"] == [r[0] for r in t["terms"]], f"{sec}: A3 node label differs from its Focus definition"
        assert t["labelsHi"] == [r[1] for r in t["terms"]], f"{sec}: Hindi node label differs from its Focus definition"
        assert len(t["points"]) == len(t["pointsHi"]) == 3
        assert not any(";" in point for point in t["points"] + t["pointsHi"]), f"{sec}: semicolon is the @T bullet delimiter"
        assert t["answerPosition"] in (0, 1, 2)
        q = t["quiz"]
        en_options = [q["correct"], q["d1"][0], q["d2"][0]]
        hi_options = [q["correctHi"], q["d1"][1], q["d2"][1]]
        assert len(set(en_options)) == len(set(hi_options)) == 3
        assert all(en_options) and all(DEVA.search(x) for x in hi_options)
        pos = t["answerPosition"]
        ordered_en, ordered_hi = [], []
        distractors = [(q["d1"][0], q["d1"][1]), (q["d2"][0], q["d2"][1])]
        di = 0
        for i in range(3):
            if i == pos:
                ordered_en.append(q["correct"]); ordered_hi.append(q["correctHi"])
            else:
                ordered_en.append(distractors[di][0]); ordered_hi.append(distractors[di][1]); di += 1
        scene, challenge = scene_for(t)
        overlay["spreads"][sec] = {
            "id": t["id"], "short": t["short"],
            "formula": {"label": t["formula"][0], "eq": t["formula"][1], "note": t["formula"][2]},
            "predict": {"q": q["q"], "options": ordered_en, "a": pos, "why": q["why"]},
            "predictHi": {"q": q["qHi"], "options": ordered_hi, "a": pos, "why": q["whyHi"]},
            "vocab": [[row[0], row[2]] for row in t["terms"][:3]],
            "vocabHi": [[row[1], row[3]] for row in t["terms"][:3]],
            "fig": f"3D {t['kind']} · {t['short']} · " + " → ".join(t["labels"][:4]),
            "figHi": f"त्रिविम चित्र · {t['hi']} · " + " / ".join(t["labelsHi"][:3]),
            "tryHint": t["tryHint"], "hintHi": t["hintHi"], "challenge": challenge,
            "scene": scene, "labelsHi": t["labelsHi"], "groupDesc": t["groupDesc"],
        }
        captions[sec] = t["terms"]
        for row in t["terms"]:
            assert all(row) and DEVA.search(row[1] + row[3])
        fields = [f"@T {sec}", t["en"], t["hi"], t["concept"], t["conceptHi"], t["fact"], t["factHi"],
                  t["kind"], ";".join(t["labels"]), "assessed", ";".join(t["points"]),
                  ";".join(t["pointsHi"]), t["figNote"], t["figNoteHi"]]
        assert all("|" not in field and "\n" not in field for field in fields)
        topic_lines.append("|".join(fields))

    lines = SYLLABUS.read_text(encoding="utf-8").splitlines()
    start = next(i for i, line in enumerate(lines) if line.startswith("@CH c9_exploration|"))
    end = next((i for i in range(start + 1, len(lines)) if lines[i].startswith("@CH ")), len(lines))
    ch = lines[start].split("|")
    assert ch[5].startswith("NCERT Exploration IX")
    ch[5] = "NCERT Exploration IX · Ch 1 · official iesc101.pdf"
    replacement = ["|".join(ch)] + topic_lines
    # Preserve comments/blank lines after the six topic records, if any.
    old_topics = [i for i in range(start + 1, end) if lines[i].startswith("@T ")]
    assert len(old_topics) == 6
    tail = [line for line in lines[old_topics[-1] + 1:end]]
    updated = "\n".join(lines[:start] + replacement + tail + lines[end:]) + "\n"
    return updated, json.dumps(overlay, ensure_ascii=False, indent=2) + "\n", json.dumps(captions, ensure_ascii=False, indent=2) + "\n"


def main() -> None:
    syllabus, overlay, captions = compile_data()
    targets = ((SYLLABUS, syllabus), (OVERLAY, overlay), (CAPTIONS, captions))
    if "--check" in sys.argv[1:]:
        stale = [str(path.relative_to(ROOT)) for path, text in targets if path.read_text(encoding="utf-8") != text]
        assert not stale, f"Exploration authoring drift: {stale}; run tools/sync_exploration_authoring.py"
        print("PASS Exploration authoring: 6 reviewed spreads · 30 complete bilingual Focus definitions · 6 three-option quizzes/language")
    else:
        for path, text in targets:
            path.write_text(text, encoding="utf-8")
        print("Exploration authoring compiled: syllabus + overlay + captions (6 spreads / 30 Focus definitions)")


if __name__ == "__main__":
    main()
