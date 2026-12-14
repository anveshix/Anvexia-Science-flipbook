#!/usr/bin/env python3
"""Compatibility entrypoint for the superseded Tissues NCERT-mirror compiler.

The former 36-mirror / 175-on-art-pin direction is in byte-preserved quality
hold and must not be regenerated. Running this historical command now invokes
the curated original-art/visual-policy compiler instead.
"""
from __future__ import annotations

import sys

from sync_visual_plates import main

if __name__ == "__main__":
    main(check="--check" in sys.argv)
