#!/usr/bin/env python3
"""The 36 NCERT-mirror Tissues plates were deleted in the December 2026 cleanup.

The authoring register (authoring/tissues_native_plates.json) is kept as a text
record of the historical 36 plates / 175 pins only. This gate guarantees that the
register stays internally consistent and that none of those mirrors returns to the
reader or to the shared store without a deliberate, reviewed re-import.
"""
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
register = json.loads((ROOT / "authoring/tissues_native_plates.json").read_text(encoding="utf-8"))
compiled = json.loads((ROOT / "src/realistic_plates.json").read_text(encoding="utf-8"))
sources = json.loads((ROOT / "authoring/tissues_source/asset_sources.json").read_text(encoding="utf-8"))["assets"]
plates = register["plates"]
errors = []
active_files = {f for group in compiled["assets"].values() for files in group.values() for f in files}


def check(condition, message):
    if not condition:
        errors.append(message)


check(register.get("canonical") is True, "register must be explicitly canonical")
review = register.get("technicalReview") or {}
digest = hashlib.sha256(json.dumps(plates, ensure_ascii=False, sort_keys=True,
                                  separators=(",", ":")).encode("utf-8")).hexdigest()
check(review.get("platesSha256") == digest, "technicalReview.platesSha256 does not match plates")
check(review.get("teacherApproval") == "PENDING", "technical QA must not claim teacher approval")
check(review.get("rightsClearance") == "OWNER_DISTRIBUTION_CLEARANCE_REQUIRED",
      "native source distribution clearance is still required")
check(len(plates) == len(sources) == 36, "expected 36 native sources/records")
check(set(plates) == {row["file"] for row in sources}, "native register/source file sets differ")
pin_total = sum(len(rec.get("pins") or []) for rec in plates.values())
check(pin_total == review.get("pinCount") == 175, f"expected 175 recorded pins, got {pin_total}")
for file in plates:
    check(file not in active_files, f"{file}: deleted NCERT mirror is active again")
    check(not (ROOT / "assets/2d" / file).exists(), f"{file}: deleted NCERT mirror is back on disk")
    check(file not in (compiled.get("retiredPlates") or {}), f"{file}: unexpected retirement record")
    check(file not in ((compiled.get("qualityHold") or {}).get("plates") or {}), f"{file}: unexpected hold record")

if errors:
    print("FAIL tissues_native_register:\n  " + "\n  ".join(errors[:30]))
    sys.exit(1)
print(f"PASS tissues_native_register: 36 NCERT mirrors / {pin_total} pins kept as text record only · "
      "files deleted, 0 active, 0 on disk · teacher approval PENDING · rights clearance REQUIRED before any re-import")
