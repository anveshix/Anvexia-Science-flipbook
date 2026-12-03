#!/usr/bin/env python3
"""tools/apply_figure_studies.py
-------------------------------------------------------------------------------
Merge authored figure studies into `src/realistic_plates.json`.

A figure study is the bilingual reading that fills the band under a plate's
figure key (see the "Figure study" section of docs/REALISTIC_2D_STATUS.md). The
prose is written and reviewed as plain JSON under `tools/figure_studies/`, one
file per chapter, and this tool is the only thing that writes it into the plate
register — the same split the Chapter 11 work used, so a wording change is a
readable diff in the per-chapter file rather than a needle in a 1.2 MB blob.

Every entry is validated before anything is written, against the rules
`qa/realistic_plates.py` enforces, so a bad study cannot reach the register:

  * the plate must actually be placed in `assets` (an orphan study is dead weight)
  * both languages must be present and non-blank
  * each language must be 260-900 characters — shorter is a figure note, not a study
  * a sentence may not be reused elsewhere in the book (studies must earn their space)

Usage:
    tools/apply_figure_studies.py                     # write every tools/figure_studies/*.json
    tools/apply_figure_studies.py --check             # validate only, change nothing
    tools/apply_figure_studies.py --chapter c10_acids # only plates placed in that chapter

A key may be "plate|chapter/section" to author a reading for one section only,
which is how a plate placed on several sections stops repeating itself. Those
entries are validated against the register too: the plate must be placed on that
exact chapter and section, or the override would never be read.

The chapter filter reads the register, not the filenames: a filter that matched
nothing used to pass silently, which is the one failure mode that makes a check
worthless. It now stops with an error instead.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REGISTER = ROOT / "src" / "realistic_plates.json"
SOURCE_DIR = ROOT / "tools" / "figure_studies"

MIN_CHARS, MAX_CHARS = 260, 900


def sentences(text):
    """Split prose into sentences for the duplication check.

    Hindi uses the same danda-and-full-stop endings as the rest of the book, so
    one splitter serves both languages. Short fragments are ignored: "Fig. 2"
    or a bare number is not a sentence anyone is trying to pad with.
    """
    parts = re.split(r"(?<=[.!?।])\s+", text.strip())
    return {p.strip() for p in parts if len(p.strip()) >= 40}


def split_key(key):
    """"rx/a.webp" -> (plate, None); "rx/a.webp|c10_x/2.8" -> (plate, (chapter, section))."""
    if "|" not in key:
        return key, None
    plate, where = key.split("|", 1)
    if "/" not in where:
        raise SystemExit(f"{key}: a section key must look like chapter/section")
    chapter, section = where.split("/", 1)
    return plate, (chapter, section)


def load_source():
    """plate key -> (study, source file) for every chapter file."""
    if not SOURCE_DIR.exists():
        raise SystemExit(f"no study sources at {SOURCE_DIR.relative_to(ROOT)}")
    merged = {}
    for path in sorted(SOURCE_DIR.glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        for plate, study in data.items():
            if plate.startswith("_"):        # per-file comments
                continue
            if plate in merged:
                raise SystemExit(f"{plate} is authored in both {merged[plate][1].name} and {path.name}")
            merged[plate] = (study, path)
    return merged


def main(argv):
    check = "--check" in argv
    chapter = None
    positional = []
    rest = argv[1:]
    for i, arg in enumerate(rest):
        if arg == "--chapter" and i + 1 < len(rest):
            chapter = rest[i + 1]
        elif not arg.startswith("-") and (i == 0 or rest[i - 1] != "--chapter"):
            positional.append(arg)
    if chapter is None and positional:
        chapter = positional[0]

    register = json.loads(REGISTER.read_text(encoding="utf-8"))
    placed = {f for chapter in register["assets"].values() for files in chapter.values() for f in files}
    studies = register.setdefault("figureStudy", {})
    already = len(studies)          # on disk, before any of this run is counted
    by_section = register.setdefault("figureStudyBySection", {})
    source = load_source()

    if chapter is not None:
        if chapter not in register["assets"]:
            raise SystemExit(f"no such chapter in the register: {chapter}")
        in_chapter = {f for files in register["assets"][chapter].values() for f in files}
        source = {k: v for k, v in source.items() if split_key(k)[0] in in_chapter}
        if not source:
            raise SystemExit(f"no authored studies for plates placed in {chapter}")

    errors, applied = [], []
    # sentences already in the book, so a new study cannot repeat an old one
    seen = {}
    for key, study in studies.items():
        for lang in ("en", "hi"):
            for s in sentences(study.get(lang, "")):
                seen.setdefault(s, key)

    for plate, (study, path) in sorted(source.items()):
        where = f"{path.name}: {plate}"
        plate, scope = split_key(plate)
        if plate not in placed:
            errors.append(f"{where}: not placed in any chapter's assets")
            continue
        if scope:
            chapter, section = scope
            if plate not in register["assets"].get(chapter, {}).get(section, []):
                errors.append(f"{where}: {plate} is not placed on {chapter} {section}")
                continue
        if not isinstance(study, dict) or not study.get("en") or not study.get("hi"):
            errors.append(f"{where}: needs both 'en' and 'hi'")
            continue
        bad = False
        for lang in ("en", "hi"):
            text = study[lang].strip()
            if not MIN_CHARS <= len(text) <= MAX_CHARS:
                errors.append(f"{where}: {lang} is {len(text)} chars (must be {MIN_CHARS}-{MAX_CHARS})")
                bad = True
            for s in sentences(text):
                owner = seen.get(s)
                if owner and owner != plate:
                    errors.append(f"{where}: {lang} sentence already used by {owner}: {s[:60]}...")
                    bad = True
        if bad:
            continue
        # a note key says which section's reading this is; it is documentation
        # for the reviewer, never part of what ships
        study = {k: v for k, v in study.items() if not k.startswith("_")}
        body = {"en": study["en"].strip(), "hi": study["hi"].strip()}
        if scope:                             # section-scoped override
            scoped_key = plate + "|" + scope[0] + "/" + scope[1]
            if by_section.get(scoped_key) == body:
                continue
            by_section[scoped_key] = body
            applied.append(scoped_key)
        else:
            if studies.get(plate) == body:
                continue                      # already in the register, no-op
            studies[plate] = body
            applied.append(plate)

    if errors:
        print("FAIL apply_figure_studies:\n  " + "\n  ".join(errors[:40]))
        return 1

    if check:
        print(f"OK apply_figure_studies --check: {len(source)} authored studies valid"
              f"{f' for {chapter}' if chapter else ''}, {len(applied)} would be written, "
              f"{already} already in the register")
        return 0

    if applied:
        if not by_section:
            register.pop("figureStudyBySection", None)   # keep the register clean
        REGISTER.write_text(
            json.dumps(register, ensure_ascii=False, indent=1, sort_keys=True) + "\n",
            encoding="utf-8")
    print(f"figure studies: {len(applied)} written"
          f"{f' for {chapter} ({len(source)} authored)' if chapter else ''}, "
          f"{len(studies)} now in the register "
          f"({len(placed)} plates placed, {len(placed) - len(studies)} still without a reading)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
