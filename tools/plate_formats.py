"""Dependency-free dimension/header checks for shared 2D teaching plates."""
from __future__ import annotations
import struct
from pathlib import Path

ALLOWED_EXTENSIONS = {".webp", ".png", ".jpg", ".jpeg"}


def webp_size(data: bytes) -> tuple[int, int]:
    if data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        raise ValueError("not a WebP RIFF file")
    declared = struct.unpack("<I", data[4:8])[0] + 8
    if declared > len(data):
        raise ValueError("truncated WebP RIFF payload")
    i = 12
    while i + 8 <= len(data):
        tag, length = data[i:i + 4], struct.unpack("<I", data[i + 4:i + 8])[0]
        chunk = data[i + 8:i + 8 + length]
        if len(chunk) != length:
            raise ValueError("truncated WebP chunk")
        if tag == b"VP8 ":
            if chunk[3:6] != b"\x9d\x01\x2a":
                raise ValueError("invalid VP8 frame signature")
            w, h = struct.unpack("<HH", chunk[6:10])
            return w & 0x3FFF, h & 0x3FFF
        if tag == b"VP8L":
            if chunk[0] != 0x2F:
                raise ValueError("invalid VP8L signature")
            bits = struct.unpack("<I", chunk[1:5])[0]
            return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
        if tag == b"VP8X":
            return (1 + int.from_bytes(chunk[4:7], "little"),
                    1 + int.from_bytes(chunk[7:10], "little"))
        i += 8 + length + (length & 1)
    raise ValueError("WebP has no size chunk")


def png_size(data: bytes) -> tuple[int, int]:
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("not a PNG file")
    if data[12:16] != b"IHDR" or struct.unpack(">I", data[8:12])[0] != 13:
        raise ValueError("PNG has no leading IHDR")
    w, h = struct.unpack(">II", data[16:24])
    if not w or not h or data[-12:] != b"\x00\x00\x00\x00IEND\xaeB`\x82":
        raise ValueError("invalid PNG dimensions or missing IEND")
    return w, h


def jpeg_size(data: bytes) -> tuple[int, int]:
    if data[:2] != b"\xff\xd8" or data[-2:] != b"\xff\xd9":
        raise ValueError("JPEG SOI/EOI missing")
    i, n = 2, len(data)
    sof = {0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7,
           0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF}
    while i < n:
        while i < n and data[i] != 0xFF:
            i += 1
        while i < n and data[i] == 0xFF:
            i += 1
        if i >= n:
            break
        marker = data[i]
        i += 1
        if marker in (0xD8, 0xD9) or 0xD0 <= marker <= 0xD7 or marker == 0x01:
            continue
        if i + 2 > n:
            break
        length = struct.unpack(">H", data[i:i + 2])[0]
        if length < 2 or i + length > n:
            raise ValueError("invalid JPEG segment length")
        if marker in sof:
            h, w = struct.unpack(">HH", data[i + 3:i + 7])
            if not w or not h:
                raise ValueError("empty JPEG frame")
            return w, h
        if marker == 0xDA:  # entropy-coded scan follows a baseline SOF
            break
        i += length
    raise ValueError("JPEG has no supported SOF dimensions")


def image_size(data: bytes, name: str | Path = "") -> tuple[str, int, int]:
    suffix = Path(name).suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise ValueError(f"unsupported plate extension: {name}")
    if suffix == ".webp":
        w, h = webp_size(data)
        kind = "webp"
    elif suffix == ".png":
        w, h = png_size(data)
        kind = "png"
    else:
        w, h = jpeg_size(data)
        kind = "jpeg"
    if not (0 < w <= 16384 and 0 < h <= 16384):
        raise ValueError(f"implausible plate dimensions {w}x{h}: {name}")
    return kind, w, h
