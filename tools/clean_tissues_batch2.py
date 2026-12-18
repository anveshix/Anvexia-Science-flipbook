#!/usr/bin/env python3
"""Deterministic, non-generative cleanup for reviewed Tissues Batch-2 masters.

Currently removes unrelated neuron-like background debris from phloem_v2 while
preserving every pixel in the central specimen core. No resampling, enlargement,
anatomy synthesis or lossy encoding is performed. Local PNGs are authoring
inputs; shipped VP8L bytes and decoded hashes are independently frozen.
"""
from pathlib import Path
import hashlib
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets/2d/gen/tissues_reference_batch2/phloem_v2.png"
DST = ROOT / "assets/2d/gen/tissues_reference_batch2/phloem_v2_clean.png"
OUT = ROOT / "assets/2d/rx/c9_tissues_ref_05_phloem.webp"


def main() -> None:
    with Image.open(SRC) as image:
        source = np.asarray(image.convert("RGB"), dtype=np.float32)
    assert source.shape == (768, 1376, 3)
    yy, xx = np.mgrid[0:768, 0:1376]
    radial = np.sqrt(((xx - 700) / 850) ** 2 + ((yy - 350) / 620) ** 2)
    # Quiet navy/cyan field matched to the other dark-field masters.
    t = np.clip(radial, 0, 1)[..., None]
    centre = np.array([11, 31, 48], dtype=np.float32)
    edge = np.array([3, 10, 20], dtype=np.float32)
    background = centre * (1 - t) + edge * t
    # Preserve the specimen and its immediate cyan rim; feather only background.
    left = np.clip((xx - 532) / 8, 0, 1)
    right = np.clip((916 - xx) / 8, 0, 1)
    alpha = np.minimum(left, right)
    alpha = alpha * alpha * (3 - 2 * alpha)
    cleaned = np.rint(source * alpha[..., None] + background * (1 - alpha[..., None])).astype(np.uint8)
    assert np.array_equal(cleaned[:, 540:908], source[:, 540:908].astype(np.uint8))
    image = Image.fromarray(cleaned, "RGB").convert("RGBA")
    DST.parent.mkdir(parents=True, exist_ok=True)
    image.save(DST, "PNG", optimize=False)
    image.save(OUT, "WEBP", lossless=True, quality=100, method=6, exact=True)
    with Image.open(OUT) as check:
        assert check.convert("RGBA").tobytes() == image.tobytes()
    assert b"VP8L" in OUT.read_bytes()[:64]
    print("Cleaned phloem background; preserved core x=540..907 at native 1376x768")
    print("cleaned PNG sha256", hashlib.sha256(DST.read_bytes()).hexdigest())
    print("VP8L sha256", hashlib.sha256(OUT.read_bytes()).hexdigest())


if __name__ == "__main__":
    main()
