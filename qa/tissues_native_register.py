#!/usr/bin/env python3
"""Preserve historical 36-plate/175-pin QA while enforcing inactive NCERT holds."""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from plate_formats import image_size

DEVA = re.compile(r"[\u0900-\u097f]")
LATIN = re.compile(r"[A-Za-z]")
register = json.loads((ROOT / "authoring/tissues_native_plates.json").read_text(encoding="utf-8"))
compiled = json.loads((ROOT / "src/realistic_plates.json").read_text(encoding="utf-8"))
sources = json.loads((ROOT / "authoring/tissues_source/asset_sources.json").read_text(encoding="utf-8"))["assets"]
plates = register["plates"]
errors = []
active_files = {f for group in compiled["assets"].values() for files in group.values() for f in files}
held_plates = (compiled.get("qualityHold") or {}).get("plates") or {}


def check(condition, message):
    if not condition:
        errors.append(message)


check(register.get("canonical") is True, "register must be explicitly canonical")
review = register.get("technicalReview") or {}
digest = hashlib.sha256(json.dumps(plates, ensure_ascii=False, sort_keys=True,
                                  separators=(",", ":")).encode("utf-8")).hexdigest()
check(review.get("platesSha256") == digest, "technicalReview.platesSha256 does not match plates")
check(review.get("status") == "PIXEL_OVERLAY_QA_REVIEWED", "unexpected technical review status")
check(review.get("teacherApproval") == "PENDING", "technical QA must not claim teacher approval")
check(review.get("rightsClearance") == "OWNER_DISTRIBUTION_CLEARANCE_REQUIRED",
      "native source distribution clearance is still required")
check(len(plates) == len(sources) == 36, "expected 36 native sources/records")
check(set(plates) == {row["file"] for row in sources}, "native register/source file sets differ")

pin_total = 0
for source in sources:
    file = source["file"]
    record = plates.get(file) or {}
    pins = record.get("pins") or []
    pin_total += len(pins)
    raw = (ROOT / "assets/2d" / file).read_bytes()
    check(hashlib.sha256(raw).hexdigest() == source["sha256"] and len(raw) == source["bytes"],
          f"{file}: shipped bytes differ from source evidence")
    kind, width, height = image_size(raw, file)
    check((width, height) == (source["width"], source["height"]), f"{file}: native dimensions drift")
    check(file not in active_files, f"{file}: rejected NCERT mirror is still active")
    check((compiled.get("retiredPlates", {}).get(file) or {}).get("qualityHold") == "NCERT_MIRROR_HOLD",
          f"{file}: missing explicit NCERT_MIRROR_HOLD retirement")
    held = held_plates.get(file) or {}
    specs = held.get("labels") or []
    check(len(specs) == len(pins), f"{file}: held historical pin count differs")
    check(held.get("study") == record.get("study"), f"{file}: held historical study differs")
    check((held.get("plateMeta") or {}).get("labelWidth") == width and
          (held.get("plateMeta") or {}).get("labelHeight") == height,
          f"{file}: held label space must remain native pixels")
    for index, (pin, spec) in enumerate(zip(pins, specs)):
        where = f"{file} pin {index} ({pin.get('en')})"
        fx, fy = pin.get("anchor") or [None, None]
        check(isinstance(fx, (int, float)) and isinstance(fy, (int, float)) and 0 < fx < 1 and 0 < fy < 1,
              where + ": fractional anchor outside (0,1)")
        check(pin.get("en") and pin.get("hi") and not DEVA.search(pin["en"]) and
              DEVA.search(pin["hi"]) and not LATIN.search(pin["hi"]), where + ": bilingual pin script")
        check((spec.get("en"), spec.get("hi")) == (pin.get("en"), pin.get("hi")), where + ": held historical names differ")
        check((spec.get("anchor_x"), spec.get("anchor_y")) == (round(fx * width), round(fy * height)),
              where + ": held native-pixel anchor differs")
    study = record.get("study") or {}
    en, hi = study.get("en", ""), study.get("hi", "")
    check(260 <= len(en) <= 900 and 260 <= len(hi) <= 900, f"{file}: study length")
    check(not DEVA.search(en), f"{file}: English study contains Devanagari")
    check(sum(1 for ch in hi if DEVA.search(ch)) >= len(hi) * 0.5, f"{file}: Hindi study script ratio")

check(pin_total == review.get("pinCount") == 175, f"expected 175 reviewed pins, got {pin_total}")
# High-risk pixel-audit corrections: fail loudly if an old draft is regenerated.
check([p["en"] for p in plates["rx/c9_tissues_ch3_opener.jpg"]["pins"]][-2:] ==
      ["Culture vessels", "Soil-grown plant"], "opener culture vessel / soil plant separation regressed")
surya = plates["rx/c9_tissues_fig3_18_surya_namaskar.png"]["pins"]
check(len(surya) == 8 and [p["en"].split(":", 1)[0] for p in surya] == [f"Pose {i}" for i in range(1, 9)],
      "Surya Namaskar must name illustrated poses 1-8")
t36 = plates["rx/c9_tissues_table3_6_culture_conditions.jpg"]["pins"]
check([p["anchor"][1] for p in t36[2:]] == [0.484, 0.695, 0.893], "Table 3.6 treatment rows regressed")
t37 = plates["rx/c9_tissues_table3_7_teak_rings.jpg"]["pins"]
check([p["anchor"][1] for p in t37[-2:]] == [0.326, 0.941], "Table 3.7 age/ring rows regressed")
ankle = plates["rx/c9_tissues_fig3_24_tendon.jpg"]
check([p["anchor"] for p in ankle["pins"]] == [[0.7, 0.67], [0.66, 0.55], [0.13, 0.73]],
      "Fig. 3.24 ankle palpation anchors regressed")
check("Point your toes down and then up" in ankle["study"]["en"] and
      "light touch only" in ankle["study"]["en"] and "not medical diagnosis" in ankle["study"]["en"],
      "Fig. 3.24 activity/safety wording regressed")

if errors:
    print("FAIL tissues_native_register:\n  " + "\n  ".join(errors[:30]))
    sys.exit(1)
print(f"PASS tissues_native_register: historical 36 plates / {pin_total} pins and high-risk corrections preserved; "
      f"36/36 byte-preserved NCERT_MIRROR_HOLD · 0 active · teacher approval PENDING · rights clearance REQUIRED before any reactivation")
