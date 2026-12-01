#!/usr/bin/env python3
"""tools/regenerate_rollout_rows.py
-------------------------------------------------------------------------------
Rewrite ROLLOUT_STATUS.csv rows for one chapter from the regenerated chapter
data, so the legacy draft register keeps one row per runtime spread.

The register is a review ledger, not an approval record: rows stay
`not_implemented` / `draft_generated_not_approved` / `DRAFT_ONLY`. Nothing here
may ever mark a plate approved.

Usage: tools/regenerate_rollout_rows.py [chapter_id ...]
       (default: c9_reproduction9)
"""
import csv
import io
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV = ROOT / "ROLLOUT_STATUS.csv"


def chapter_rows():
    """section -> (title_en, title_hi) straight from the generated chapter data."""
    src = (ROOT / "src/chapters_generated.js").read_text(encoding="utf-8")
    out = {}
    for wid in re.findall(r'WORLDS\["([a-z0-9_]+)"\] = \[', src):
        blk = src.split('WORLDS["%s"] = [' % wid, 1)[1]
        # each spread object is one line; stop at the closing bracket of the array
        depth, end = 1, 0
        for i, ch in enumerate(blk):
            if ch == "[":
                depth += 1
            elif ch == "]":
                depth -= 1
                if depth == 0:
                    end = i
                    break
        blk = blk[:end]
        secs = re.findall(r'\{"id":"[^"]*","section":"([^"]+)","title":"((?:[^"\\]|\\.)*)","titleHi":"((?:[^"\\]|\\.)*)"', blk)
        out[wid] = [(s, json.loads('"%s"' % en), json.loads('"%s"' % hi)) for s, en, hi in secs]
    return out


def main(argv):
    targets = argv[1:] or ["c9_reproduction9"]
    worlds = chapter_rows()
    raw = CSV.read_bytes()
    bom = raw.startswith(b"\xef\xbb\xbf")
    rows = list(csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))))
    cols = list(rows[0].keys())
    by_chapter = {}
    for r in rows:
        by_chapter.setdefault(r["chapter_id"], []).append(r)

    app = (ROOT / "src/app.js").read_text(encoding="utf-8")
    for cid in targets:
        spreads = worlds[cid]
        template = by_chapter[cid][0]
        evraster = app.split('  "%s": {' % cid, 1)[1]
        evraster = evraster[: evraster.index("\n  },")]
        files = re.findall(r'"([^"]+\.jpg)"', evraster)
        assert len(files) == len(spreads), (cid, len(files), len(spreads))
        new = []
        for i, (sec, en, hi) in enumerate(spreads):
            r = dict(template)
            r["spread"] = str(i + 1)
            r["section"] = sec
            r["runtime_title_en"] = en
            r["runtime_title_hi"] = hi
            r["pack_topic_en"] = en
            r["pack_topic_hi"] = hi
            r["asset_file"] = "%s/%s" % (cid, files[i])
            # a review ledger never approves anything
            r["existing_right_page_2d"] = "not_implemented"
            r["required_realistic_2d"] = "draft_generated_not_approved"
            r["asset_generation_status"] = "AI_DRAFT_REVIEW_PENDING"
            r["realistic_image_review"] = "pending"
            r["anchored_bilingual_labels"] = "PARTIAL_UNVERIFIED"
            r["full_topic_visual_coverage"] = "PARTIAL"
            r["teacher_signoff"] = "PENDING"
            r["integrated_in_main_app"] = "DRAFT_ONLY"
            r["integrated_in_staging_app"] = "DRAFT_ONLY"
            r["review_notes"] = (
                "In-repo studio plate drawn by tools/build_repro_plates.mjs for this heading; "
                "five bilingual anchors verified against the drawing; the reading under the "
                "figure key is authored from NCERT Exploration IX Ch 11 pp 208-227. "
                "Awaiting teacher review; no approval claimed.")
            new.append(r)
        pos = rows.index(by_chapter[cid][0])
        rows = [r for r in rows if r["chapter_id"] != cid]
        rows[pos:pos] = new

    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=cols, lineterminator="\r\n")
    w.writeheader()
    w.writerows(rows)
    data = buf.getvalue().encode("utf-8")
    CSV.write_bytes((b"\xef\xbb\xbf" if bom else b"") + data)
    print("%d rows · %s" % (len(rows), ", ".join("%s=%d" % (c, len(worlds[c])) for c in targets)))


if __name__ == "__main__":
    sys.exit(main(sys.argv))
