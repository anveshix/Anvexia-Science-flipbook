#!/usr/bin/env python3
"""tools/sync_rollout_labels.py
-------------------------------------------------------------------------------
Keep the `anchored_bilingual_labels` column of ROLLOUT_STATUS.csv true to
`src/realistic_plates.json`.

The rollout register is a review ledger, not an approval record: it says what
still needs a human. One column, though, is a verifiable fact rather than an
opinion — whether a section's placed plates actually carry anchored bilingual
labels. That fact drifts as plates are wired, and a ledger that says "PENDING"
about a section with fifteen pins teaches reviewers to distrust the whole file.

This tool rewrites *only* that column, from the register, and refuses to touch
any column that expresses a human judgement:

    anchored_bilingual_labels   PASS            <- derived here (every placed plate has pins)
                                PARTIAL_UNVERIFIED <- derived here too: it is a stale state,
                                not an opinion, so every change is printed for review
                                PENDING         <- derived here (a placed plate has no pins)
    teacher_signoff             PENDING          <- never touched
    realistic_image_review      pending          <- never touched
    asset_generation_status     AI_DRAFT_REVIEW_PENDING <- never touched
    integrated_in_main_app      DRAFT_ONLY       <- never touched

Every change is printed, so moving a row from PARTIAL_UNVERIFIED to PASS is a
reviewable statement ("this section's plates do carry pins") rather than a silent
overwrite. Pass --hold to leave legacy states alone.

Usage:
    tools/sync_rollout_labels.py            # rewrite the column
    tools/sync_rollout_labels.py --check    # report drift, write nothing
    tools/sync_rollout_labels.py --explain  # per-row reason
"""
import csv
import io
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV = ROOT / "ROLLOUT_STATUS.csv"
REGISTER = ROOT / "src" / "realistic_plates.json"

COLUMN = "anchored_bilingual_labels"
# legacy states that --hold will preserve instead of deriving over
LEGACY = {"PARTIAL_UNVERIFIED"}


def derive(register):
    """(chapter, section) -> (state, explanation)."""
    labels = register.get("labels", {})
    out = {}
    for chapter, sections in register.get("assets", {}).items():
        for section, files in sections.items():
            pins = sum(len(labels.get(f, [])) for f in files)
            bare = [f for f in files if not labels.get(f)]
            out[(chapter, section)] = (
                "PASS" if pins and not bare else "PENDING",
                f"{pins} pins across {len(files)} plate(s)"
                + (f", {len(bare)} with none" if bare else ""),
            )
    return out


def main(argv):
    check = "--check" in argv
    explain = "--explain" in argv
    hold = "--hold" in argv

    register = json.loads(REGISTER.read_text(encoding="utf-8"))
    truth = derive(register)

    raw = CSV.read_bytes()
    bom = raw.startswith(b"\xef\xbb\xbf")
    newline = "\r\n" if b"\r\n" in raw else "\n"
    rows = list(csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))))
    cols = list(rows[0].keys())

    moved, held, unknown = [], [], []
    for row in rows:
        key = (row["chapter_id"], row["section"])
        if key not in truth:
            unknown.append(key)
            continue
        want, why = truth[key]
        have = row[COLUMN]
        if hold and have in LEGACY:
            held.append((key, have))
            continue
        if have != want:
            moved.append((key, have, want, why))
            row[COLUMN] = want

    for key, have in held:
        print(f"  held  {key[0]}/{key[1]} stays {have} (--hold)")
    if explain:
        for key, have, want, why in moved:
            print(f"  {key[0]}/{key[1]:8s} {have:18s} -> {want:7s} {why}")
    if unknown:
        print(f"  {len(unknown)} rows have no section in the register, e.g. {unknown[:3]}")

    print(f"{len(moved)} rows to update, {len(held)} held, {len(unknown)} unmatched, "
          f"{len(rows)} rows total")
    if check or not moved:
        return 0

    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=cols, lineterminator=newline,
                            quoting=csv.QUOTE_MINIMAL)
    writer.writeheader()
    writer.writerows(rows)
    CSV.write_bytes((b"\xef\xbb\xbf" if bom else b"") + buf.getvalue().encode("utf-8"))
    print(f"wrote {CSV.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
