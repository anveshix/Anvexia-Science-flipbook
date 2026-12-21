#!/usr/bin/env python3
"""Reproducible per-plate native-detail gates for original teaching-image candidates.

This is a blur/detail diagnostic, never anatomy or approval evidence. Each batch
declares its content profile before integration and every plate freezes its own
explicit gate plus measured review baseline. Smooth laboratory glass, bone and
vector negative space are not counted as missing detail: only informative native
tiles are scored, with a minimum informative-tile count as a separate guard.

Requires Pillow + NumPy; QA_REQUIRE_IMAGEQA=1 makes a missing dependency fatal.
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BATCH_FILES = (
    "authoring/tissues_reference_batch1.json",
    "authoring/tissues_reference_batch2.json",
    "authoring/tissues_diagrams.json",
    "authoring/visual_upgrade_001_ai.json",
    "authoring/visual_upgrade_001_diagrams.json",
    "authoring/tissues_visual_upgrade_002_ai.json",
    "authoring/tissues_visual_upgrade_003_ai.json",
    "authoring/tissues_visual_upgrade_004_ai.json",
    "authoring/tissues_visual_upgrade_005_ai.json",
    "authoring/tissues_visual_upgrade_006_ai.json",
    "authoring/tissues_visual_upgrade_007_ai.json",
    "authoring/c9_mixtures_batch_001_ai.json",
    "authoring/c9_mixtures_batch_002_ai.json",
    "authoring/c9_mixtures_graph_batch.json",
    "authoring/c9_forces_batch_001_ai.json",
    "authoring/c9_forces_batch_002_ai.json",
    "authoring/c9_atom_batch_001_ai.json",
)
try:
    import numpy as np
    from PIL import Image
except ImportError as exc:
    if os.environ.get("QA_REQUIRE_IMAGEQA") == "1":
        raise SystemExit(f"FAIL tissues_native_detail: Pillow + NumPy required: {exc}")
    print("SKIP tissues_native_detail: install Pillow + NumPy (or use /tmp/anvexia-imageqa/bin/python)")
    raise SystemExit(0)


def detail(path: Path, policy: dict) -> dict:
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


def main() -> int:
    rows, errors, warnings = [], [], []
    for filename in BATCH_FILES:
        batch = json.loads((ROOT / filename).read_text(encoding="utf-8"))
        policy = batch["nativeDetailPolicy"]
        for item in batch["items"]:
            if item["status"] != "TECHNICAL_CANDIDATE_PASS":
                continue
            gate = item.get("detailGate")
            if not gate:
                errors.append(f"{item['activeFile']}: missing explicit per-plate detailGate")
                continue
            row = detail(ROOT / "assets/2d" / item["activeFile"], policy)
            # SVG sources are tracked; optional local PNG renders are compared only when present.
            master_rel = item.get("master") or item.get("renderedPng")
            master_path = ROOT / master_rel
            if os.environ.get("QA_IGNORE_LOCAL_MASTERS") != "1" and master_path.is_file():
                master = detail(master_path, policy)
                if row != master:
                    errors.append(f"{item['activeFile']}: shipped/master detail differs despite lossless claim")
            for measured_key, gate_key in (
                ("informativeTiles", "minimumInformativeTiles"),
                ("laplacianMedian", "minimumLaplacianMedian"),
                ("laplacianP25", "minimumLaplacianP25"),
            ):
                if row[measured_key] < gate[gate_key]:
                    errors.append(f"{item['activeFile']}: {measured_key} {row[measured_key]} below per-plate {gate_key}={gate[gate_key]}")
            observed = gate.get("reviewBaseline") or {}
            if observed and any(abs(row[k] - observed.get(k, row[k])) > (0 if k == "informativeTiles" else 0.2)
                                for k in row):
                warnings.append(f"{item['activeFile']}: QA-library metric differs slightly from recorded baseline")
            rows.append({"file": item["activeFile"], "batch": batch["batchId"],
                         "profile": gate["profile"], "gate": {k: gate[k] for k in gate if k.startswith("minimum")},
                         **row})
            print(f"  {item['activeFile']} [{gate['profile']}]: {row['informativeTiles']} informative tiles · "
                  f"median {row['laplacianMedian']:.1f} · p25 {row['laplacianP25']:.1f}")
    for warning in warnings:
        print("  WARN", warning)
    if errors:
        print("FAIL tissues_native_detail:\n  " + "\n  ".join(errors))
        return 1
    out = ROOT / ".cache/qa/tissues_native_detail.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"technicalOnly": True, "genuine8K": False,
                               "scientificApproval": "PENDING", "teacherApproval": "PENDING",
                               "results": rows}, indent=2) + "\n", encoding="utf-8")
    print(f"PASS tissues_native_detail: {len(rows)}/{len(rows)} candidates meet their declared per-plate "
          "tile/median/p25 gates at declared native dimensions; no 4K/8K claim; scientific/teacher approval remains PENDING")
    return 0


if __name__ == "__main__":
    sys.exit(main())
