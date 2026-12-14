#!/usr/bin/env python3
"""Retired pre-overhaul migration guard.

This historical script used to rewrite the generated manifest in place with
40-asset/pin-era assumptions. Direct manifest edits would now bypass the v3
compiler, frozen byte/detail checks, curated subject map and approval register.
"""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]

if __name__ == "__main__":
    sys.stderr.write(
        "REFUSED tools/repair_tissues_plates.py: obsolete one-time pin-era migration.\n"
        "Edit authoring/tissues_visual_map.json and the relevant authoring batch/source "
        "records, then run `python3 tools/sync_visual_plates.py`, "
        "`python3 tools/reconcile_plate_credits.py` and `python3 build.py`.\n"
        "Validate with `npm run qa` and `npm run qa:browser`; never edit "
        f"{ROOT / 'src/realistic_plates.json'} in place.\n"
    )
    raise SystemExit(2)
