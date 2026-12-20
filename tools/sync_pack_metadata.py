#!/usr/bin/env python3
"""Project machine-verifiable EVPACK metadata from the JSON files on disk.

This never regenerates a pack or changes human review status. Counts and byte
sizes come from the actual packs; structural validity comes from the runtime's
own EVPACK.validate implementation. `quizPerPack` remains the 20-item baseline
and `quizExceptions` records expanded packs explicitly.
"""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / "authoring/packs/index.json"
CONTRACT = ROOT / "qa/chapter_pack_generator_contract.json"
VALIDATION = ROOT / "qa/chapter_pack_validation.json"
PAYLOAD_BUDGET = 7_900_000
BASELINE_QUIZ = 20


def runtime_validate(packs: dict[str, dict]) -> dict[str, list[str]]:
    source = (ROOT / "src/chapter_packs.js").read_text(encoding="utf-8")
    helper = (
        "const fs=require('fs'),vm=require('vm');"
        "const packs=JSON.parse(fs.readFileSync(0,'utf8'));"
        "const ctx={console};vm.createContext(ctx);"
        "vm.runInContext(fs.readFileSync('src/chapter_packs.js','utf8')+';this.__validate=EVPACK.validate',ctx);"
        "const out={};for(const [id,p] of Object.entries(packs))out[id]=ctx.__validate(p);"
        "process.stdout.write(JSON.stringify(out));"
    )
    proc = subprocess.run(["node", "-e", helper], input=json.dumps(packs), text=True,
                          capture_output=True, cwd=ROOT, check=True)
    return json.loads(proc.stdout)


def write_json(path: Path, value: dict) -> None:
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    index = json.loads(INDEX.read_text(encoding="utf-8"))
    catalogue = index["catalogue"]
    ids = [row["id"] for row in catalogue]
    assert len(ids) == len(set(ids)) == index["count"] == 29
    disk_ids = {p.stem for p in INDEX.parent.glob("*.json") if p.name != "index.json"}
    assert disk_ids == set(ids), (sorted(disk_ids - set(ids)), sorted(set(ids) - disk_ids))

    packs, raw_sizes = {}, {}
    for row in catalogue:
        path = ROOT / row["file"]
        raw = path.read_bytes()
        pack = json.loads(raw.decode("utf-8"))
        packs[row["id"]], raw_sizes[row["id"]] = pack, len(raw)
        # Descriptive catalogue fields are stable identities, not regenerated prose.
        for row_key, pack_key in (("title_en", "title_en"), ("title_hi", "title_hi"),
                                  ("subject", "subject"), ("engine", "engine"), ("cls", "class")):
            assert row[row_key] == pack[pack_key], f"{row['id']}: {row_key} identity drift"
        assert pack.get("credit") == index["credit"], f"{row['id']}: credit drift"
        assert pack.get("schema") in ("eduverse.chapter-pack/v2", "EVPACK")

    problems = runtime_validate(packs)
    bad = {pid: rows for pid, rows in problems.items() if rows}
    assert not bad, f"EVPACK validation failed: {bad}"

    quiz_exceptions = {}
    validation_rows = []
    for row in catalogue:
        pid = row["id"]
        pack = packs[pid]
        counts = {
            "sections": len(pack["sections"]),
            "blocks": len(pack["3d_blocks"]),
            "quiz": len(pack["quiz"]),
            "bytes": raw_sizes[pid],
        }
        assert counts["quiz"] >= BASELINE_QUIZ, f"{pid}: below baseline quiz count"
        if counts["quiz"] != BASELINE_QUIZ:
            quiz_exceptions[pid] = counts["quiz"]
        row.update(counts)
        validation_rows.append({
            "id": pid, "problems": [], "quiz": counts["quiz"],
            "sections": counts["sections"], "blocks": counts["blocks"],
            "bytes": counts["bytes"], "pass_": True,
        })

    assert quiz_exceptions == {"c9_cell": 21, "c9_forces": 28, "c9_mixtures": 30, "c9_motion": 36, "c9_tissues": 58}, quiz_exceptions
    total_bytes = sum(raw_sizes.values())
    total_quiz = sum(len(p["quiz"]) for p in packs.values())
    index.update({
        "quizPerPack": BASELINE_QUIZ, "quizExceptions": quiz_exceptions,
        "quizTotal": total_quiz, "totalPackBytes": total_bytes,
        "initialPayloadBudget": PAYLOAD_BUDGET,
    })
    write_json(INDEX, index)

    contract = json.loads(CONTRACT.read_text(encoding="utf-8"))
    assert contract["packIds"] == ids and contract["packs"] == len(ids)
    contract.update({
        "quizPerPack": BASELINE_QUIZ, "quizExceptions": quiz_exceptions,
        "quizTotal": total_quiz, "totalPackBytes": total_bytes,
        "initialPayloadBudget": PAYLOAD_BUDGET,
        "metadataTool": "tools/sync_pack_metadata.py",
    })
    old_guarantee = "20 bilingual MCQs per chapter with EN+HI questions, options and why"
    exceptions_text = ", ".join(f"{pid}: {count}" for pid, count in sorted(quiz_exceptions.items()))
    new_guarantee = ("at least 20 bilingual MCQs per chapter with EN+HI questions, options and why; "
                     f"expanded packs record their higher count in quizExceptions ({exceptions_text})")
    contract["guarantees"] = [new_guarantee if g == old_guarantee or g.startswith("at least 20 bilingual MCQs per chapter") else g
                              for g in contract["guarantees"]]
    assert new_guarantee in contract["guarantees"]
    write_json(CONTRACT, contract)

    validation = json.loads(VALIDATION.read_text(encoding="utf-8"))
    validation.update({"count": len(ids), "allPass": True, "packs": validation_rows})
    write_json(VALIDATION, validation)
    print(f"EVPACK metadata synchronised: {len(ids)} packs · {total_quiz} quizzes · "
          f"{total_bytes} bytes · exceptions {quiz_exceptions}")


if __name__ == "__main__":
    main()
