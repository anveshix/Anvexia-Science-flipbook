#!/usr/bin/env python3
"""QA for realistic plates imported by tools/import_realistic_plates.py.

Checks: every mapped file exists and is an 11:6 (1408x768-space) WebP; every mapped
chapter/section exists in the runtime chapter data; every placement has
bilingual anchored labels inside the image; chips never overlap; the
generated composite plates are kept as fallbacks (never deleted).
"""
import csv
import json
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "src/realistic_plates.json").read_text(encoding="utf-8"))
labels = json.loads((ROOT / "src/label_data.json").read_text(encoding="utf-8"))
errors = []

# Locally generated drafts must survive upstream re-imports and stay first in
# their section while keeping their own bilingual metadata.
local = json.loads((ROOT / "src/local_illustrations.json").read_text(encoding="utf-8"))
local_files = set()
with (ROOT / "ROLLOUT_STATUS.csv").open(encoding="utf-8-sig", newline="") as f:
    runtime_sections = {(r["chapter_id"], r["section"]) for r in csv.DictReader(f)}
for chapter, sections in local["assets"].items():
    for section, names in sections.items():
        if (chapter, section) not in runtime_sections:
            errors.append(f"unknown local section: {chapter}/{section}")
        actual = data["assets"].get(chapter, {}).get(section, [])
        if actual[:len(names)] != names:
            errors.append(f"local plate order/mapping mismatch: {chapter}/{section}")
        for name in names:
            local_files.add(name)
            if not name.startswith("rx/local_") or data["labels"].get(name) != local["labels"].get(name):
                errors.append(f"local plate labels mismatch: {name}")
if local_files != set(local["labels"]):
    errors.append("local label keys differ from local plate files")


def webp_size(b):
    if b[:4] != b"RIFF" or b[8:12] != b"WEBP":
        return None
    chunk = b[12:16]
    if chunk == b"VP8X":
        return 1 + int.from_bytes(b[24:27], "little"), 1 + int.from_bytes(b[27:30], "little")
    if chunk == b"VP8 ":
        w, h = struct.unpack("<HH", b[26:30]); return w & 0x3FFF, h & 0x3FFF
    if chunk == b"VP8L":
        v = int.from_bytes(b[21:25], "little"); return (v & 0x3FFF) + 1, ((v >> 14) & 0x3FFF) + 1
    return None


# chapter/section universe from the generated chapter source + the app's built-in asset map
src = (ROOT / "src/app.js").read_text(encoding="utf-8")
gen = (ROOT / "src/chapters_generated.js").read_text(encoding="utf-8")
known = set(re.findall(r'"(c(?:9|10)_[a-z0-9_]+)"', src + gen))

files, n_labels = set(), 0
for wid, secs in data["assets"].items():
    if wid not in known:
        errors.append(f"unknown chapter {wid}")
    for sec, fl in secs.items():
        for f in fl:
            p = ROOT / "assets/2d" / f if f.startswith("rx/") else ROOT / "assets/2d" / wid / f
            if not f.startswith("rx/"):
                errors.append(f"{wid}/{f}: imported plates must live in the shared store assets/2d/rx/")
            if not p.exists():
                errors.append(f"missing {wid}/{f}"); continue
            dim = webp_size(p.read_bytes()[:40])
            if not dim or abs(dim[0] / dim[1] / (1408 / 768) - 1) > 0.05 or dim[0] < 1200:
                errors.append(f"{wid}/{f} is not a landscape ~11:6 WebP (labels follow the image aspect): {dim}")
            files.add(f"{wid}/{f}")
            if not data["labels"].get(f):
                errors.append(f"no labels for {f}")

for key, specs in data["labels"].items():
    if key in labels or not key.startswith("rx/"):
        errors.append(f"label key collides with label_data.json: {key}")
    boxes = []
    for s in specs:
        n_labels += 1
        if not (s.get("en") and s.get("hi") and s.get("info_en") and s.get("info_hi")):
            errors.append(f"{key}: missing bilingual text")
        if not (0 <= s["x"] and s["x"] + s["w"] <= 1408 and 0 <= s["y"] and s["y"] + s["h"] <= 768):
            errors.append(f"{key}: chip outside image")
        if not (0 <= s["anchor_x"] <= 1408 and 0 <= s["anchor_y"] <= 768):
            errors.append(f"{key}: anchor outside image")
        for b in boxes:
            if s["x"] < b["x"] + b["w"] and b["x"] < s["x"] + s["w"] and s["y"] < b["y"] + b["h"] and b["y"] < s["y"] + s["h"]:
                errors.append(f"{key}: chips overlap ({s['en']} / {b['en']})")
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
    if f"{key}" not in {f.split("/", 1)[1] for f in files}:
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

# one copy per image: the store holds exactly the referenced files, no per-chapter copies
store = {"rx/" + p.name for p in (ROOT / "assets/2d/rx").glob("*")}
if store != {f.split("/", 1)[1] for f in files}:
    errors.append(f"shared store mismatch: unreferenced {sorted(store - {f.split('/', 1)[1] for f in files})[:3]}")
stale = list((ROOT / "assets/2d").glob("*/rx-*"))
if stale:
    errors.append(f"{len(stale)} stale per-chapter copies, e.g. {stale[0]}")
credited = set(data.get("credits", {}))
creds_md = (ROOT / "CREDITS.md").read_text(encoding="utf-8")
for f in credited:
    if f not in creds_md:
        errors.append(f"licence credit for {f} missing from CREDITS.md")

# generated composites stay as fallbacks
for key in labels:
    if not (ROOT / "assets/2d" / key).exists():
        errors.append(f"generated fallback plate missing: {key}")

if errors:
    print("FAIL realistic_plates:\n  " + "\n  ".join(errors[:40]))
    sys.exit(1)
sections = sum(len(s) for s in data["assets"].values())
print(f"PASS realistic_plates: {len(files)} placements · {len({f.split('/', 1)[1] for f in files})} unique WebP plates stored once · "
      f"{sections} sections in {len(data['assets'])} chapters · {n_labels} anchored bilingual labels · "
      f"{n_study} figure studies"
      + (f" (+{n_section_study} section-scoped)" if n_section_study else "")
      + f" · {len(labels)} generated fallbacks intact")
