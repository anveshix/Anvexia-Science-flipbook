#!/usr/bin/env python3
"""Verify active plates and reconcile explicit owner-approval state.

Technical verification, owner approval, teacher review and distribution
clearance are independent. Running this script never grants human approval:
an approval is carried forward only for a byte-identical plate already in the
stored register. New or changed plates remain PENDING until the owner records
that decision. Native Tissues plates also keep their pixel-overlay review and
owner distribution-clearance requirement explicit.

Usage:
    python3 qa/plate_approval.py            # verify and reconcile the register
    python3 qa/plate_approval.py --check    # verify exact register parity
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from plate_formats import image_size

MANIFEST = ROOT / "src/realistic_plates.json"
PLATE_DIR = ROOT / "assets/2d/rx"
REGISTER = ROOT / "src/plate_approval.json"
NATIVE_REGISTER = ROOT / "authoring/tissues_native_plates.json"
REPORT = ROOT / "docs/PLATE_APPROVAL.md"
EXPECTED_CHAPTERS = 33
EXPECTED_SECTIONS = 389
EXPECTED_PLATES = 472
EXPECTED_PLATED_SECTIONS = 389
ALLOWED_SUFFIXES = {".webp", ".png", ".jpg", ".jpeg"}
DEVANAGARI = lambda s: any("\u0900" <= c <= "\u097f" for c in s)


def stored_approvals() -> dict[str, dict]:
    if not REGISTER.exists():
        return {}
    old = json.loads(REGISTER.read_text(encoding="utf-8"))
    out = {}
    for row in old.get("plates", []):
        review = row.get("review") or {}
        if old.get("schema") == "anvexia/plate-approval/v1":
            approved = bool(old.get("approvedAt") and old.get("approvedBy"))
            at, by = old.get("approvedAt"), old.get("approvedBy")
        else:
            approved = review.get("ownerApproval") == "APPROVED"
            at, by = review.get("ownerApprovedAt"), review.get("ownerApprovedBy")
        if approved and at and by and row.get("sha256"):
            out[row["file"]] = {"sha256": row["sha256"], "ownerApprovedAt": at, "ownerApprovedBy": by}
    return out


def verify(prior: dict[str, dict]) -> dict:
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets, labels = manifest["assets"], manifest["labels"]
    credits, plate_meta = manifest.get("credits") or {}, manifest.get("plateMeta") or {}
    retired = set(manifest.get("retiredPlates") or [])
    held = (manifest.get("qualityHold") or {}).get("plates") or {}
    native = json.loads(NATIVE_REGISTER.read_text(encoding="utf-8"))
    native_review = native["technicalReview"]
    assert native["canonical"] is True and native_review["status"] == "PIXEL_OVERLAY_QA_REVIEWED"
    assert native_review["teacherApproval"] == "PENDING"
    assert native_review["rightsClearance"] == "OWNER_DISTRIBUTION_CLEARANCE_REQUIRED"
    native_files = set(native["plates"])
    credits_md = (ROOT / "CREDITS.md").read_text(encoding="utf-8")

    files = sorted(p for p in PLATE_DIR.iterdir() if p.is_file())
    unexpected = [p.name for p in files if p.suffix.lower() not in ALLOWED_SUFFIXES]
    assert not unexpected, f"unsupported plate files in {PLATE_DIR}: {unexpected}"
    assert len(assets) == EXPECTED_CHAPTERS, f"expected {EXPECTED_CHAPTERS} chapters, got {len(assets)}"
    sections = {(chapter, section) for chapter, group in assets.items() for section in group}
    policies = {(chapter, section) for chapter, group in (manifest.get("sectionVisualPolicy") or {}).items()
                for section in group}
    universe = sections | policies
    assert len(sections) == EXPECTED_PLATED_SECTIONS, f"expected {EXPECTED_PLATED_SECTIONS} plated sections, got {len(sections)}"
    assert len(universe) == EXPECTED_SECTIONS, f"expected {EXPECTED_SECTIONS} section policies, got {len(universe)}"

    placed: dict[str, list[dict]] = {}
    for chapter, group in assets.items():
        for section, entries in group.items():
            assert entries, f"empty plate list for {chapter} {section}"
            for entry in entries:
                path = Path(entry)
                assert (len(path.parts) == 2 and path.parts[0] == "rx" and
                        path.suffix.lower() in ALLOWED_SUFFIXES and path.as_posix() == entry), (
                    f"only realistic rx/ raster plates may be mapped, found {entry!r} in {chapter} {section}")
                placed.setdefault(entry, []).append({"chapter": chapter, "section": section})

    on_disk = {f"rx/{p.name}": p for p in files}
    active, disk_names = set(placed), set(on_disk)
    assert len(active) == EXPECTED_PLATES, f"expected {EXPECTED_PLATES} active plates, got {len(active)}"
    assert active <= disk_names, f"missing active files {sorted(active - disk_names)[:5]}"
    assert not (active & native_files) and not (native_files & disk_names), "NCERT mirrors were deleted in the December 2026 cleanup; none may be active or on disk"
    assert disk_names == active and not retired, (
        f"retired plates were deleted: unmapped disk files={sorted(disk_names-active)[:5]}, retiredPlates={sorted(retired)[:5]}")

    plates, hashes = [], {}
    label_total = 0
    for name in sorted(active):
        path = on_disk[name]
        data = path.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        assert digest not in hashes, f"duplicate plate content: {name} == {hashes[digest]}"
        hashes[digest] = name
        kind, width, height = image_size(data, name)
        meta = plate_meta.get(name) or {}
        assert (meta.get("format"), meta.get("width"), meta.get("height")) == (kind, width, height), (
            f"{name}: plateMeta {meta} != decoded {(kind, width, height)}")
        lw, lh = meta.get("labelWidth"), meta.get("labelHeight")
        assert isinstance(lw, int) and isinstance(lh, int) and lw > 0 and lh > 0, f"{name}: invalid label space"
        credit = credits.get(name, "")
        assert credit.strip() and name in credits_md, f"{name}: missing provenance/CREDITS.md entry"

        specs = labels.get(name)
        prelabeled = bool(meta.get("prelabeled"))
        assert specs is not None and ((prelabeled and specs == []) or (not prelabeled and bool(specs))), (
            f"{name}: invalid pre-labelled/external-label contract")
        assert meta.get("labelMode") == ("printed-on-art" if prelabeled else "external-arrows-v1"), f"{name}: labelMode drift"
        seen_boxes = set()
        for spec in specs:
            for field in ("en", "hi", "info_en", "info_hi"):
                value = spec.get(field)
                assert isinstance(value, str) and value.strip(), f"{name}: empty {field}"
            for field in ("hi", "info_hi"):
                assert DEVANAGARI(spec[field]), f"{name}: {field} is not Devanagari: {spec[field]!r}"
            ax, ay = spec["anchor_x"], spec["anchor_y"]
            assert all(isinstance(v, (int, float)) for v in (ax, ay)), f"{name}: non-numeric external anchor"
            assert 0 <= ax <= lw and 0 <= ay <= lh, f"{name}: anchor outside {lw}x{lh} label space"
            present = [k in spec for k in ("x", "y", "w", "h")]
            assert all(present) or not any(present), f"{name}: partial legacy box"
            if all(present):
                x, y, w, h = (spec[k] for k in ("x", "y", "w", "h"))
                assert all(isinstance(v, (int, float)) for v in (x, y, w, h)), f"{name}: non-numeric legacy geometry"
                assert x >= 0 and y >= 0 and w > 0 and h > 0, f"{name}: invalid legacy box"
                assert x + w <= lw and y + h <= lh, f"{name}: legacy box outside label space"
                box = (x, y, w, h, spec["en"])
                assert box not in seen_boxes, f"{name}: duplicate label {spec['en']!r}"
                seen_boxes.add(box)
        label_total += len(specs)
        previous = prior.get(name)
        approved = bool(previous and previous["sha256"] == digest)
        is_native = name in native_files
        review = {
            "technicalVerification": "PASS",
            "ownerApproval": "APPROVED" if approved else "PENDING",
            "ownerApprovedAt": previous["ownerApprovedAt"] if approved else None,
            "ownerApprovedBy": previous["ownerApprovedBy"] if approved else None,
            "teacherApproval": "PENDING",
            "distributionClearance": ("OWNER_DISTRIBUTION_CLEARANCE_REQUIRED" if is_native
                                      else "NOT_CERTIFIED_BY_THIS_REGISTER"),
        }
        if is_native:
            review["pixelOverlayQa"] = {
                "status": native_review["status"],
                "platesSha256": native_review["platesSha256"],
            }
        plates.append({
            "file": name, "id": path.stem, "format": kind, "bytes": len(data), "sha256": digest,
            "width": width, "height": height, "labelWidth": lw, "labelHeight": lh,
            "labels": len(specs), "prelabeled": prelabeled,
            "qualityClass": meta.get("qualityClass", "legacy-frozen"), "subject": meta.get("subject"),
            "genuine8K": bool(meta.get("genuine8K", False)),
            "credit": credit, "sections": placed[name], "review": review,
        })

    dimensions = Counter(f"{p['width']}x{p['height']}" for p in plates)
    formats = Counter(p["format"] for p in plates)
    approved_count = sum(p["review"]["ownerApproval"] == "APPROVED" for p in plates)
    return {
        "schema": "anvexia/plate-approval/v3",
        "scope": "All active realistic raster plates offered by the reader; retired/withheld media are deleted from the runtime store.",
        "approvalPolicy": (
            "Automated technical QA never grants owner, teacher or rights approval. Prior owner approval "
            "is carried forward only when SHA-256 is unchanged; new/changed plates default to PENDING "
            "until an explicit owner decision is recorded."
        ),
        "nativeSourceNotice": (
            "The 36 historical Tissues NCERT mirrors were deleted from disk in the December 2026 cleanup (text register only). Their pixel-overlay "
            "technical QA is retained as history; teacher approval is PENDING and owner distribution clearance would "
            "still be REQUIRED before any reactivation."
        ),
        "checks": {
            "decodeAndDimensions": {"ok": True, "detail": f"{len(plates)} plates match plateMeta"},
            "uniqueContent": {"ok": True, "detail": f"{len(hashes)} unique active SHA-256; {len(retired)} retired excluded"},
            "sectionMapping": {"ok": True, "detail": f"{EXPECTED_CHAPTERS} chapters / {EXPECTED_SECTIONS} section policies ({len(sections)} plated + {len(universe-sections)} hold/text)"},
            "bilingualLabels": {"ok": True, "detail": f"{label_total} external-arrow labels, all with Devanagari Hindi; {sum(bool(p.get('prelabeled')) for p in plates)} pre-labelled plates suppressed"},
            "labelGeometry": {"ok": True, "detail": "all external-arrow anchors inside native label space; historical boxes audit-only; zero on-art runtime labels"},
            "provenance": {"ok": True, "detail": f"{len(plates)} active credits recorded in CREDITS.md"},
            "noLineArtFallback": {"ok": True, "detail": "only active rx/ WebP, PNG and JPEG plates mapped"},
        },
        "summary": {
            "plates": len(plates), "chapters": EXPECTED_CHAPTERS, "sections": EXPECTED_SECTIONS,
            "platedSections": len(sections), "policyOnlySections": len(universe - sections),
            "prelabeledPlates": sum(bool(p.get("prelabeled")) for p in plates),
            "activeNativePlates": 0, "nativeHeldPlates": len(native_files),
            "labels": label_total, "bytes": sum(p["bytes"] for p in plates), "uniqueSha256": len(hashes),
            "dimensions": dict(sorted(dimensions.items())), "formats": dict(sorted(formats.items())),
            "creditsRecorded": len(plates), "retiredPlates": len(retired),
            "ownerApproved": approved_count, "ownerApprovalPending": len(plates) - approved_count,
            "teacherApprovalPending": len(plates), "nativeDistributionClearanceRequired": len(native_files),
        },
        "plates": plates,
    }


def render_report(register: dict, register_sha256: str) -> str:
    chapters: dict[str, dict] = {}
    for plate in register["plates"]:
        for where in plate["sections"]:
            row = chapters.setdefault(where["chapter"], {"sections": set(), "plates": set(), "labels": 0,
                                                          "approved": set(), "pending": set()})
            row["sections"].add(where["section"])
            row["plates"].add(plate["file"])
            row["labels"] += plate["labels"]
            key = "approved" if plate["review"]["ownerApproval"] == "APPROVED" else "pending"
            row[key].add(plate["file"])
    s = register["summary"]
    lines = [
        "# Plate technical QA and approval register", "",
        f"All **{s['plates']}** active reader plates pass technical verification across "
        f"**{s['platedSections']} plated sections** in **{s['chapters']} chapters**, plus **{s['policyOnlySections']}** "
        f"explicit hold/text-led Tissues sections (**{s['sections']}** total), with **{s['labels']}** external-arrow "
        f"bilingual labels, **{s['prelabeledPlates']}** pre-labelled plates kept runtime-clean and **{s['creditsRecorded']}** provenance records.", "",
        f"Owner approval is recorded for **{s['ownerApproved']} active plates**; **{s['ownerApprovalPending']}** "
        "remain PENDING owner approval. Only byte-identical prior approvals are carried forward; new/changed plates "
        "default to PENDING until an explicit owner decision is recorded.", "",
        "## Independent review tracks", "",
        "- **Technical QA:** file decode, native dimensions/metadata, unique hash, active section mapping, "
        "bilingual labels in each plate's own label space, and provenance.",
        "- **Historical native pixel-overlay QA:** source/page records for all 36 Tissues NCERT mirrors and 175 anchors "
        "remain as text-only audit evidence; all extracted mirror files were deleted. Historical technical review is not teacher sign-off.",
        f"- **Teacher/subject approval:** PENDING for all {s['teacherApprovalPending']} plates; technical "
        "or owner approval has never certified scientific or medical review.",
        f"- **Distribution clearance:** {s['activeNativePlates']} native mirrors are active; {s['nativeHeldPlates']} "
        "historical NCERT mirror records remain text-only. Any future re-extraction/reactivation still REQUIRES owner "
        "distribution clearance. A code licence is not an image licence.",
        f"- **Retirements:** {s['retiredPlates']} retired media files are retained in the runtime store; all retired/withheld images have been deleted.", "",
        "## Automated checks", "", "| Check | Result |", "| --- | --- |",
    ]
    for name, result in register["checks"].items():
        lines.append(f"| `{name}` | PASS — {result['detail']} |")
    lines += [
        "", "## Summary", "",
        f"- Active plates: {s['plates']} (all unique SHA-256)",
        f"- Formats: " + ", ".join(f"{k}: {v}" for k, v in s["formats"].items()),
        f"- Owner approval: {s['ownerApproved']} retained / {s['ownerApprovalPending']} pending",
        f"- Bytes (active plates): {s['bytes']:,}",
        "- Distinct native dimensions: " + ", ".join(f"{k} × {v}" for k, v in s["dimensions"].items()),
        "", "## Per-chapter coverage", "",
        "| Chapter | Sections | Plates | Owner-approved | Pending | Placement labels |",
        "| --- | ---: | ---: | ---: | ---: | ---: |",
    ]
    for chapter in sorted(chapters):
        row = chapters[chapter]
        lines.append(f"| `{chapter}` | {len(row['sections'])} | {len(row['plates'])} | "
                     f"{len(row['approved'])} | {len(row['pending'])} | {row['labels']} |")
    lines += [
        "", "## Reproduce", "", "```sh",
        "python3 qa/plate_approval.py --check      # static verification + exact register parity",
        "node qa/plate_approval_browser.js         # Chromium decode proof for every active plate",
        "python3 qa/visual_quality_guard.py       # frozen bytes, lossless candidates, pre-label and pairing guard",
        "python3 qa/tissues_native_register.py     # historical 36/175 evidence + zero-active hold guard",
        "```", "", f"Register: `src/plate_approval.json` (SHA-256 `{register_sha256}`).", "",
    ]
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare against the stored register instead of writing it")
    args = parser.parse_args()
    register = verify(stored_approvals())
    payload = json.dumps(register, ensure_ascii=False, sort_keys=True)
    register_sha256 = hashlib.sha256(payload.encode("utf-8")).hexdigest()
    s = register["summary"]
    status = (f"{s['plates']} plates / {s['sections']} sections / {s['labels']} labels · "
              f"owner approval {s['ownerApproved']} APPROVED / {s['ownerApprovalPending']} PENDING · "
              f"teacher approval PENDING · native rights clearance REQUIRED")
    if args.check:
        if not REGISTER.exists():
            print(f"FAIL plate_approval: missing register {REGISTER}")
            return 1
        stored = json.loads(REGISTER.read_text(encoding="utf-8"))
        if stored != register:
            print("FAIL plate_approval: stored register is stale; run `python3 qa/plate_approval.py`")
            for key in ("schema", "summary", "checks", "plates"):
                if stored.get(key) != register.get(key):
                    print(f"  differs: {key}")
            return 1
        print("PASS plate_approval: exact register parity · " + status)
        return 0
    text = json.dumps(register, ensure_ascii=False, indent=1, sort_keys=True) + "\n"
    if not REGISTER.exists() or REGISTER.read_text(encoding="utf-8") != text:
        REGISTER.write_text(text, encoding="utf-8")
    report = render_report(register, register_sha256)
    if not REPORT.exists() or REPORT.read_text(encoding="utf-8") != report:
        REPORT.write_text(report, encoding="utf-8")
    print("PASS plate_approval: " + status + "; register reconciled")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (AssertionError, KeyError, ValueError) as error:
        print(f"FAIL plate_approval: {error}")
        sys.exit(1)
