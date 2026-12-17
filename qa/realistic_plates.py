#!/usr/bin/env python3
"""QA for realistic plates imported by tools/import_realistic_plates.py.

Checks: every mapped WebP/PNG/JPEG exists, is untruncated and matches its real
pixel metadata; authored boxes/anchors fit the independent label space; every
chapter/section and bilingual study is real; active plates have explicit provenance;
retirements are hash-verified; generated composite fallbacks are never deleted.
"""
import hashlib
import json
import re
import struct
import sys
from pathlib import Path
from collections import Counter

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from plate_formats import ALLOWED_EXTENSIONS, image_size

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "src/realistic_plates.json").read_text(encoding="utf-8"))
labels = json.loads((ROOT / "src/label_data.json").read_text(encoding="utf-8"))
errors = []

# Locally generated drafts must survive upstream re-imports and stay first in
# their section while keeping their own bilingual metadata.
local = json.loads((ROOT / "src/local_illustrations.json").read_text(encoding="utf-8"))
local_files = set()
active_file_set = {f for sections in data["assets"].values() for files in sections.values() for f in files}
retired_register = data.get("retiredPlates") or {}
held_register = (data.get("qualityHold") or {}).get("plates") or {}
# ROLLOUT_STATUS.csv is a preserved 288-row legacy-composite snapshot, not the
# active 345-section universe. Explicitly held local plates remain in the local
# provenance register but must not be forced back into a managed chapter map.
runtime_sections = {(chapter, section) for chapter, sections in data["assets"].items()
                    for section in sections}
for chapter, sections in local["assets"].items():
    for section, names in sections.items():
        if (chapter, section) not in runtime_sections:
            errors.append(f"unknown local section: {chapter}/{section}")
        actual = data["assets"].get(chapter, {}).get(section, [])
        expected_active = [name for name in names if name in active_file_set]
        if actual[:len(expected_active)] != expected_active:
            errors.append(f"local plate order/mapping mismatch: {chapter}/{section}")
        for name in names:
            local_files.add(name)
            if name not in active_file_set:
                held = held_register.get(name) or {}
                if not (retired_register.get(name, {}).get("bytesPreserved") and
                        held.get("labels") == local["labels"].get(name)):
                    errors.append(f"inactive local plate lacks byte-preserved hold/labels: {name}")
                continue
            if not name.startswith("rx/local_") or data["labels"].get(name) != local["labels"].get(name):
                errors.append(f"local plate labels mismatch: {name}")
if local_files != set(local["labels"]):
    errors.append("local label keys differ from local plate files")


# chapter/section universe from the generated chapter source + the app's built-in asset map
src = (ROOT / "src/app.js").read_text(encoding="utf-8")
gen = (ROOT / "src/chapters_generated.js").read_text(encoding="utf-8")
known = set(re.findall(r'"(c(?:9|10)_[a-z0-9_]+)"', src + gen))

placements, n_labels = set(), 0
active_files, plate_meta = set(), data.get("plateMeta") or {}
for wid, secs in data["assets"].items():
    if wid not in known:
        errors.append(f"unknown chapter {wid}")
    for sec, fl in secs.items():
        if not isinstance(fl, list) or not fl or len(fl) != len(set(fl)):
            errors.append(f"{wid}/{sec}: plate list is empty or has duplicates")
        for f in fl:
            p = ROOT / "assets/2d" / f if f.startswith("rx/") else ROOT / "assets/2d" / wid / f
            if not f.startswith("rx/") or Path(f).name != f[3:] or Path(f).suffix.lower() not in ALLOWED_EXTENSIONS:
                errors.append(f"{wid}/{f}: imported plates need a safe shared assets/2d/rx/ path")
                continue
            if not p.is_file():
                errors.append(f"missing {wid}/{f}")
                continue
            active_files.add(f)
            placements.add((wid, sec, f))
            try:
                kind, width, height = image_size(p.read_bytes(), f)
            except ValueError as exc:
                errors.append(f"{wid}/{f}: invalid or truncated image: {exc}")
                continue
            meta = plate_meta.get(f)
            if not meta:
                errors.append(f"{f}: missing plateMeta")
            elif (meta.get("format"), meta.get("width"), meta.get("height")) != (kind, width, height):
                errors.append(f"{f}: plateMeta {meta} != decoded {kind} {width}x{height}")
            is_prelabeled = bool(meta and meta.get("prelabeled"))
            if is_prelabeled and data["labels"].get(f) != []:
                errors.append(f"pre-labelled art must have zero runtime labels: {f}")
            elif not is_prelabeled and not data["labels"].get(f):
                errors.append(f"no external-arrow labels for {f}")
            if meta and meta.get("labelMode") != ("printed-on-art" if is_prelabeled else "external-arrows-v1"):
                errors.append(f"labelMode/prelabeled mismatch: {f}")

if set(plate_meta) != active_files:
    errors.append(f"plateMeta/active mismatch: extra={sorted(set(plate_meta)-active_files)[:3]}, "
                  f"missing={sorted(active_files-set(plate_meta))[:3]}")
if set(data["labels"]) != active_files:
    errors.append("label keys must equal the active plate set")

for key, specs in data["labels"].items():
    if key in labels or not key.startswith("rx/"):
        errors.append(f"label key collides with label_data.json: {key}")
    boxes = []
    meta = plate_meta.get(key) or {}
    lw, lh = meta.get("labelWidth", 1408), meta.get("labelHeight", 768)
    if not (isinstance(lw, int) and isinstance(lh, int) and lw > 0 and lh > 0):
        errors.append(f"{key}: invalid label space {lw}x{lh}")
        continue
    for s in specs:
        n_labels += 1
        if not (s.get("en") and s.get("hi") and s.get("info_en") and s.get("info_hi")):
            errors.append(f"{key}: missing bilingual text")
        if not (isinstance(s.get("anchor_x"), (int, float)) and isinstance(s.get("anchor_y"), (int, float))
                and 0 <= s["anchor_x"] <= lw and 0 <= s["anchor_y"] <= lh):
            errors.append(f"{key}: external-arrow anchor outside image")
        # x/y/w/h are retained only on historical imported records for audit;
        # v3 external callouts need anchors alone and never render boxes on art.
        present = [k in s for k in ("x", "y", "w", "h")]
        if any(present) and not all(present):
            errors.append(f"{key}: partial legacy box geometry")
        elif all(present):
            if not (0 <= s["x"] and s["x"] + s["w"] <= lw and 0 <= s["y"] and s["y"] + s["h"] <= lh):
                errors.append(f"{key}: historical box outside label space")
            for b in boxes:
                if s["x"] < b["x"] + b["w"] and b["x"] < s["x"] + s["w"] and s["y"] < b["y"] + b["h"] and b["y"] < s["y"] + s["h"]:
                    errors.append(f"{key}: historical boxes overlap ({s['en']} / {b['en']})")
            boxes.append(s)

# Figure study: the reading that fills the band under the figure key on the
# right page. Bilingual, keyed to a plate that is actually placed, and long
# enough to earn the space (a two-line note belongs in the figure note).
def script_errors(where, study):
    """Both languages, in the script each one is meant to be written in.

    Present-or-absent is not a language check: an English sentence pasted into
    `hi` passes it and then ships as a Hindi reading, and a Devanagari line
    inside `en` renders in the English band.
    """
    out = []
    en, hi = study.get("en") or "", study.get("hi") or ""
    if not (en and hi):
        return [f"{where}: needs both languages"]
    devanagari = sum(1 for ch in hi if 0x900 <= ord(ch) <= 0x97F)
    if devanagari < len(hi) * 0.5:
        out.append(f"{where}: the Hindi reading is not mostly Devanagari")
    if any(0x900 <= ord(ch) <= 0x97F for ch in en):
        out.append(f"{where}: the English reading contains Devanagari")
    return out

n_study = 0
for key, study in data.get("figureStudy", {}).items():
    if key not in active_files:
        errors.append(f"figure study for an unplaced plate: {key}")
        continue
    if not (study.get("en") and study.get("hi")):
        errors.append(f"{key}: figure study needs both languages")
        continue
    errors.extend(script_errors(key, study))
    for lang in ("en", "hi"):
        if not 260 <= len(study[lang]) <= 900:
            errors.append(f"{key}: figure study {lang} is {len(study[lang])} characters (260-900)")
    n_study += 1

# Section-scoped studies: a plate placed on several sections can carry one
# reading in general and another for a single section, keyed
# "plate|chapter/section". The override must point at a plate that is really on
# that section, or it is a reading nobody will ever see.
placed_by = {}
for wid, sections in data["assets"].items():
    for sec, plates in sections.items():
        for f in plates:
            placed_by.setdefault(f, set()).add((wid, sec))
n_section_study = 0
for key, study in data.get("figureStudyBySection", {}).items():
    if "|" not in key:
        errors.append(f"section study key needs 'plate|chapter/section': {key}")
        continue
    plate, where = key.split("|", 1)
    if "/" not in where:
        errors.append(f"section study needs chapter/section: {key}")
        continue
    wid, sec = where.split("/", 1)
    if (wid, sec) not in placed_by.get(plate, set()):
        errors.append(f"section study for {plate} on {wid} {sec}, which does not place it")
        continue
    if not (study.get("en") and study.get("hi")):
        errors.append(f"{key}: section study needs both languages")
        continue
    errors.extend(script_errors(key, study))
    for lang in ("en", "hi"):
        if not 260 <= len(study[lang]) <= 900:
            errors.append(f"{key}: section study {lang} is {len(study[lang])} characters (260-900)")
    n_section_study += 1

# Every section that shares a plate with another must carry its own reading for
# that plate. A shared plate's default study was written for one of the sections
# that shows it, so any section without an override is silently reading a
# neighbour's paragraph. 168 overrides are in place and the runtime silently
# falls back, so without this check a removed override would still render and
# still pass every other gate.
unscoped = []
for plate, where in sorted(placed_by.items()):
    if len(where) < 2:
        continue
    for wid, sec in sorted(where):
        if f"{plate}|{wid}/{sec}" not in data.get("figureStudyBySection", {}):
            unscoped.append(f"{wid}/{sec} ({plate})")
if unscoped:
    errors.append(f"{len(unscoped)} shared-plate sections have no reading of their own, "
                  f"e.g. {', '.join(unscoped[:4])}")

# One copy per image. Retired art remains only when its record explicitly says
# bytesPreserved; shared-placement removals must retain their other real uses.
retired = data.get("retiredPlates") or {}
if active_files & set(retired):
    errors.append(f"retired plates are still active: {sorted(active_files & set(retired))[:3]}")
preserved_retired = set()
for f, row in sorted(retired.items()):
    p = ROOT / "assets/2d" / f
    if not row.get("reason") or not row.get("retiredAt") or not row.get("formerPlacements"):
        errors.append(f"{f}: incomplete retirement record")
    if row.get("bytesPreserved"):
        preserved_retired.add(f)
        if not p.is_file():
            errors.append(f"{f}: byte-preserved retirement missing from disk")
            continue
        raw = p.read_bytes()
        if hashlib.sha256(raw).hexdigest() != row.get("sha256") or len(raw) != row.get("bytes"):
            errors.append(f"{f}: retired bytes/hash do not match record")
        try:
            _kind, width, height = image_size(raw, f)
            if (width, height) != (row.get("width"), row.get("height")):
                errors.append(f"{f}: retired dimensions do not match record")
        except ValueError as exc:
            errors.append(f"{f}: invalid retired image: {exc}")
    for replacement in row.get("replacementPlates") or []:
        if replacement not in active_files:
            errors.append(f"{f}: replacement is not active: {replacement}")

placed_by_retired_check = {}
for wid, sections in data["assets"].items():
    for sec, plates in sections.items():
        for f in plates:
            placed_by_retired_check.setdefault(f, set()).add(f"{wid}/{sec}")
for row in data.get("removedPlacements") or []:
    f, wid, sec = row.get("plate"), row.get("chapter"), str(row.get("formerSection"))
    former = f"{wid}/{sec}"
    if former in placed_by_retired_check.get(f, set()):
        errors.append(f"removed placement is still active: {f} at {former}")
    actual_retained = sorted(placed_by_retired_check.get(f, set()))
    if sorted(row.get("retainedPlacements") or []) != actual_retained:
        errors.append(f"{f}: retainedPlacements drift after removing {former}")
    if f in active_files and hashlib.sha256((ROOT / "assets/2d" / f).read_bytes()).hexdigest() != row.get("sha256"):
        errors.append(f"{f}: shared-placement removal hash mismatch")

store = {f"rx/{p.name}" for p in (ROOT / "assets/2d/rx").iterdir() if p.is_file()}
if store != active_files | preserved_retired:
    errors.append(f"shared store mismatch: unclassified={sorted(store-active_files-preserved_retired)[:3]}, "
                  f"missing={sorted((active_files|preserved_retired)-store)[:3]}")
stale = list((ROOT / "assets/2d").glob("*/rx-*"))
if stale:
    errors.append(f"{len(stale)} stale per-chapter copies, e.g. {stale[0]}")

credited = set(data.get("credits", {}))
if credited != active_files:
    errors.append(f"active credit coverage mismatch: missing={len(active_files-credited)}, "
                  f"extra={len(credited-active_files)}; e.g. {sorted(active_files-credited)[:3]}")
creds_md = (ROOT / "CREDITS.md").read_text(encoding="utf-8")
for f in sorted(credited | set(retired)):
    if f not in creds_md:
        errors.append(f"licence/provenance credit for {f} missing from CREDITS.md")

# Native NCERT mirrors are inactive quality holds. Their historical pixels and
# metadata remain fully auditable, but none may leak back into active display.
native_source_path = ROOT / "authoring/tissues_source/asset_sources.json"
held_plates = (data.get("qualityHold") or {}).get("plates") or {}
if native_source_path.exists():
    native_sources = json.loads(native_source_path.read_text(encoding="utf-8"))["assets"]
    for row in native_sources:
        f = row["file"]
        raw = (ROOT / "assets/2d" / f).read_bytes()
        if hashlib.sha256(raw).hexdigest() != row["sha256"] or len(raw) != row["bytes"]:
            errors.append(f"{f}: native source bytes changed")
        if f in active_files or (retired.get(f) or {}).get("qualityHold") != "NCERT_MIRROR_HOLD":
            errors.append(f"{f}: NCERT mirror must be inactive in NCERT_MIRROR_HOLD")
        meta = (held_plates.get(f) or {}).get("plateMeta") or {}
        if meta.get("background") != "paper" or (meta.get("labelWidth"), meta.get("labelHeight")) != (meta.get("width"), meta.get("height")):
            errors.append(f"{f}: held native plate lost paper/native-pixel audit metadata")

# Active plate lists plus explicit no-plate/hold policies cover all 345 sections.
policy = data.get("sectionVisualPolicy") or {}
policy_universe = {(wid, sec) for wid, rows in policy.items() for sec in rows}
runtime_universe = {(wid, sec) for wid, rows in data["assets"].items() for sec in rows}
explicit_empty = {(wid, sec) for wid, rows in policy.items() for sec, row in rows.items()
                  if row.get("status") in {"ORIGINAL_REQUIRED_HOLD", "TEXT_OR_EXERCISE_NO_PLATE"}}
if len(runtime_universe | policy_universe) != 345 or runtime_universe & explicit_empty:
    errors.append("active placements and explicit visual policies do not partition the 345-section universe")

# generated composites stay as fallbacks
for key in labels:
    if not (ROOT / "assets/2d" / key).exists():
        errors.append(f"generated fallback plate missing: {key}")

if errors:
    print("FAIL realistic_plates:\n  " + "\n  ".join(errors[:40]))
    sys.exit(1)
sections = len(runtime_universe | policy_universe)
plated_sections = len(runtime_universe)
prelabeled_count = sum(bool(plate_meta[f].get("prelabeled")) for f in active_files)
kinds = dict(sorted(Counter(plate_meta[f]["format"] for f in active_files).items()))
print(f"PASS realistic_plates: {len(placements)} placements · {len(active_files)} active plates stored once {kinds} · "
      f"{len(preserved_retired)} byte-preserved retirements · {sections} sections ({plated_sections} plated + {sections-plated_sections} explicit holds/text) in {len(data['assets'])} chapters · "
      f"{len(credited)} provenance records · {n_labels} anchored bilingual labels · "
      f"{n_study} figure studies · {prelabeled_count} pre-labelled plates with runtime labels suppressed"
      + (f" (+{n_section_study} section-scoped)" if n_section_study else "")
      + f" · {len(labels)} generated fallbacks intact")
