#!/usr/bin/env python3
"""Reproducible native-detail floor for Tissues original candidates.

This is a blur/detail diagnostic, never anatomy or approval evidence. Requires
the image-QA environment (Pillow + NumPy); QA_REQUIRE_IMAGEQA=1 makes a missing
dependency a hard failure rather than a skip.
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
try:
    import numpy as np
    from PIL import Image
except ImportError as exc:
    if os.environ.get("QA_REQUIRE_IMAGEQA") == "1":
        raise SystemExit(f"FAIL tissues_native_detail: Pillow + NumPy required: {exc}")
    print("SKIP tissues_native_detail: install Pillow + NumPy (or use /tmp/anvexia-imageqa/bin/python)")
    raise SystemExit(0)

batch = json.loads((ROOT / "authoring/tissues_reference_batch1.json").read_text(encoding="utf-8"))
policy = batch["nativeDetailPolicy"]


def detail(path: Path) -> dict:
    with Image.open(path) as original:
        rgb = original.convert("RGB")
        width = policy["displayWidth"]
        height = round(rgb.height * width / rgb.width)
        gray = np.asarray(rgb.resize((width, height), Image.Resampling.LANCZOS).convert("L"), dtype=np.float32)
    lap = (-4 * gray[1:-1, 1:-1] + gray[:-2, 1:-1] + gray[2:, 1:-1]
           + gray[1:-1, :-2] + gray[1:-1, 2:])
    tile = policy["tileSize"]
    values = []
    for y in range(0, lap.shape[0] - tile, tile):
        for x in range(0, lap.shape[1] - tile, tile):
            if float(gray[y:y + tile, x:x + tile].std()) >= policy["informativeLumaStddev"]:
                values.append(float(lap[y:y + tile, x:x + tile].var()))
    values = np.asarray(values, dtype=np.float64)
    if not len(values):
        return {"informativeTiles": 0, "laplacianMedian": 0.0, "laplacianP25": 0.0}
    return {"informativeTiles": int(len(values)),
            "laplacianMedian": round(float(np.median(values)), 1),
            "laplacianP25": round(float(np.quantile(values, 0.25)), 1)}


rows = []
errors = []
for item in batch["items"]:
    if item["status"] != "TECHNICAL_CANDIDATE_PASS":
        continue
    row = detail(ROOT / "assets/2d" / item["activeFile"])
    master_path = ROOT / item["master"]
    if os.environ.get("QA_IGNORE_LOCAL_MASTERS") != "1" and master_path.is_file():
        master = detail(master_path)
        if row != master:
            errors.append(f"{item['activeFile']}: shipped/master detail differs despite lossless claim")
    if row["laplacianMedian"] < policy["minimumInformativeTileLaplacianMedian"]:
        errors.append(f"{item['activeFile']}: informative Laplacian median below floor: {row}")
    if row["laplacianP25"] < policy["minimumInformativeTileLaplacianP25"]:
        errors.append(f"{item['activeFile']}: informative Laplacian p25 below floor: {row}")
    rows.append({"file": item["activeFile"], **row})
    print(f"  {item['activeFile']}: {row['informativeTiles']} informative tiles · "
          f"median {row['laplacianMedian']:.1f} · p25 {row['laplacianP25']:.1f}")

if errors:
    raise SystemExit("FAIL tissues_native_detail:\n  " + "\n  ".join(errors))
out = ROOT / ".cache/qa/tissues_native_detail.json"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps({"metric": policy["metric"], "technicalOnly": True,
                           "scientificApproval": "PENDING", "results": rows}, indent=2) + "\n",
               encoding="utf-8")
print(f"PASS tissues_native_detail: {len(rows)}/{len(rows)} candidates meet median >= "
      f"{policy['minimumInformativeTileLaplacianMedian']} and p25 >= {policy['minimumInformativeTileLaplacianP25']}; "
      "native 1376x768 is NOT genuine 8K; scientific/teacher approval remains PENDING")
