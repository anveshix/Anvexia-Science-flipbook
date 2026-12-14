#!/usr/bin/env python3
"""One-time pre-native migration for the original 40 reviewed Tissues plates.

Its exact 40-asset guard intentionally refuses the expanded native register.
Current native edits belong in authoring/tissues_native_plates.json followed by
tools/migrate_tissues_plates.py and qa/tissues_native_register.py.
"""
from __future__ import annotations
import copy
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLATES = ROOT / "src/realistic_plates.json"
REVIEW = ROOT / "authoring/tissues_plate_text.json"
LATIN = re.compile(r"[A-Za-z]")


def main() -> None:
    rp = json.loads(PLATES.read_text(encoding="utf-8"))
    review = json.loads(REVIEW.read_text(encoding="utf-8"))
    before = copy.deepcopy(rp)
    placements = {k: v for k, v in rp["figureStudyBySection"].items() if "|c9_tissues/" in k}
    assets = list(dict.fromkeys(k.split("|")[0] for k in placements))
    assert len(assets) == 40 and set(assets) == set(review["studies"])
    asset_lists = rp["assets"]["c9_tissues"]
    assert set(assets) == {a for group in asset_lists.values() for a in group}

    for asset in assets:
        study = review["studies"][asset]
        for lang in ("en", "hi"):
            assert 260 <= len(study[lang]) <= 900, (asset, lang, len(study[lang]))
        assert not LATIN.search(study["hi"]), asset
        rp["figureStudy"][asset] = copy.deepcopy(study)

    for key in placements:
        rp["figureStudyBySection"][key] = copy.deepcopy(rp["figureStudy"][key.split("|")[0]])

    pin_count = 0
    for asset in assets:
        pins = rp["labels"][asset]
        quoted = next((re.search(r"[“\"]([^”\"]+)[”\"]", p["info_hi"]) for p in pins
                       if re.search(r"[“\"]([^”\"]+)[”\"]", p.get("info_hi", ""))), None)
        fallback_title = quoted.group(1) if quoted else "अंकित वैज्ञानिक चित्र"
        title = review["titles"].get(asset, fallback_title)
        for pin in pins:
            en = pin["en"]
            pin["hi"] = review.get("assetLabelOverrides", {}).get(asset, {}).get(
                en, review["labels"].get(en, pin["hi"]))
            pin["info_hi"] = review["customInfoHi"].get(
                en, f'{pin["hi"]}: “{title}” चित्र का अंकित भाग। सांकेतिक चित्र, पैमाने पर नहीं।')
            assert not LATIN.search(pin["hi"] + pin["info_hi"]), (asset, en, pin["hi"], pin["info_hi"])
            assert any("\u0900" <= c <= "\u097f" for c in pin["hi"] + pin["info_hi"])
            pin_count += 1

    # Structural guard: only figure-study text and pin en/hi/info text may differ.
    assert rp["assets"] == before["assets"]
    assert rp["credits"] == before["credits"]
    assert rp["source"] == before["source"]
    assert list(rp) == list(before)
    for section in ("figureStudy", "figureStudyBySection", "labels", "credits"):
        assert list(rp[section]) == list(before[section])
    geometry = ("x", "y", "w", "h", "anchor_x", "anchor_y")
    for asset, old_pins in before["labels"].items():
        new_pins = rp["labels"][asset]
        assert len(new_pins) == len(old_pins)
        for old, new in zip(old_pins, new_pins):
            assert all(old[k] == new[k] for k in geometry)
            if asset not in assets:
                assert new == old
    for key, old in before["figureStudy"].items():
        if key not in assets:
            assert rp["figureStudy"][key] == old
    for key, old in before["figureStudyBySection"].items():
        if key not in placements:
            assert rp["figureStudyBySection"][key] == old

    PLATES.write_text(json.dumps(rp, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Tissues plates repaired: {len(assets)} studies, {len(placements)} placements, {pin_count} pins; geometry/assets/credits unchanged")


if __name__ == "__main__":
    main()
