#!/usr/bin/env python3
"""Fill only missing plate provenance from existing, auditable source classes.

No licence or approval is invented. Existing credit strings are immutable here.
The generated CREDITS.md appendix indexes every active plate and all fourteen
reviewed visual candidate registers without implying human clearance.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import import_realistic_plates as importer

ROOT = Path(__file__).resolve().parents[1]
REGISTER = ROOT / "src/realistic_plates.json"
CREDITS = ROOT / "CREDITS.md"
BEGIN = "<!-- BEGIN GENERATED PLATE PROVENANCE -->"
END = "<!-- END GENERATED PLATE PROVENANCE -->"
IN_REPO_CREDIT = "Anvexia chapter plate · original AI illustration authored in-repo; see CREDITS.md"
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
)


def upstream_references() -> set[str]:
    names = set()
    for table in (importer.MAP, importer.EXTRA):
        for sections in table.values():
            for refs in sections.values():
                for ref in refs:
                    leaf, _, variant = ref.rsplit("/", 1)[1].partition("#")
                    names.add(f"rx/{leaf}" + (f"--{variant}" if variant else "") + ".webp")
    return names


def list_lines(files: set[str] | list[str]) -> list[str]:
    return [f"- `{name}`" for name in sorted(files)]


def main() -> None:
    check = "--check" in sys.argv[1:]
    register = json.loads(REGISTER.read_text(encoding="utf-8"))
    local = json.loads((ROOT / "src/local_illustrations.json").read_text(encoding="utf-8"))
    native = json.loads((ROOT / "authoring/tissues_source/asset_sources.json").read_text(encoding="utf-8"))["assets"]
    rights = json.loads((ROOT / "authoring/tissues_source/license_verification.json").read_text(encoding="utf-8"))
    batches = [json.loads((ROOT / name).read_text(encoding="utf-8")) for name in BATCH_FILES]
    batch_by_file = {row["activeFile"]: batch for batch in batches for row in batch["items"] if row.get("activeFile")}
    batch_files = set(batch_by_file)
    active = {f for sections in register["assets"].values() for files in sections.values() for f in files}
    local_files = {f for sections in local["assets"].values() for files in sections.values() for f in files}
    upstream = upstream_references()
    documented_in_repo = (
        {f"rx/c9_atomic_9_{i}.webp" for i in range(1, 10)}
        | {f"rx/c10_sound_10_{i}.webp" for i in range(1, 11)}
        | {"rx/c9_atom_8_9.webp", "rx/c9_atom_8_10.webp"}
    )
    assert documented_in_repo <= active

    missing = active - set(register.get("credits") or {})
    classified = (missing & upstream) | (missing & local_files) | (missing & documented_in_repo) | (missing & batch_files)
    assert classified == missing, f"Unclassified provenance: {sorted(missing - classified)}"
    assert not ((missing & upstream) & local_files)

    before = dict(register["credits"])
    local_source = str(local["source"])
    for fname in sorted(missing):
        if fname in documented_in_repo:
            credit = IN_REPO_CREDIT
        elif fname in batch_files:
            batch = batch_by_file[fname]
            if batch["schema"] == "anvexia/diagram-plate-batch/v1":
                source_register = BATCH_FILES[batches.index(batch)]
                credit = (f"Anvexia original deterministic SVG illustration · batch {batch['batchId']} · tracked vector "
                          "master and decoded-pixel-identical lossless VP8L · scientific/teacher and owner approval "
                          f"PENDING; see {source_register}")
            else:
                credit = (f"Anvexia original AI teaching illustration · batch {batch['batchId']} · native PNG master "
                          "and decoded-pixel-identical lossless VP8L · scientific/teacher and owner approval PENDING; "
                          f"see {BATCH_FILES[batches.index(batch)]}")
        elif fname in upstream:
            credit = importer.UPSTREAM_RIGHTS_NOTICE
        else:
            credit = f"{local_source} Source: src/local_illustrations.json; see CREDITS.md."
        register["credits"][fname] = credit
    assert all(register["credits"][k] == v for k, v in before.items()), "Existing credit changed"
    assert set(register["credits"]) == active
    upstream_notice_files = {f for f in active if register["credits"][f] == importer.UPSTREAM_RIGHTS_NOTICE}
    active_local = {f for f in active & local_files if register["credits"][f].startswith(local_source)}
    active_documented = active & documented_in_repo
    assert len(active_local) == 10 and len(active_documented) == 21
    register_text = json.dumps(register, ensure_ascii=False, indent=2) + "\n"

    plated_sections = sum(len(s) for s in register["assets"].values())
    policy_sections = {(w, sec) for w, rows in (register.get("sectionVisualPolicy") or {}).items() for sec in rows}
    active_universe = {(w, sec) for w, rows in register["assets"].items() for sec in rows}
    total_sections = len(active_universe | policy_sections)
    appendix = [
        BEGIN, "", "### Machine-reconciled plate provenance and rights status", "",
        "Generated by `tools/reconcile_plate_credits.py` from `src/realistic_plates.json`, "
        "`src/local_illustrations.json`, `authoring/tissues_source/` and the sixteen reviewed visual candidate "
        "registers. This is a provenance record, **not** teacher approval or owner distribution clearance.", "",
        f"- Active plates: **{len(active)}** across **{plated_sections}** plated sections in "
        f"**{len(register['assets'])}** worlds, plus **{total_sections-plated_sections}** explicit self-contained "
        f"text/exercise sections (**{total_sections}** total section policies; **0 unresolved visual holds**); "
        "every active plate has a `credits` entry.",
        f"- Native NCERT Tissues mirrors: **0 active / {len(native)} deleted from runtime storage**; their "
        f"source/page evidence remains text-only. Any future reactivation still has publication gate "
        f"**{rights['publicationStatus']}**. Hariom's Apache-2.0 repository licence covers code, not extracted "
        "NCERT images; Litmus grants no repository image licence.", "",
        f"#### Imports from the owner's ifinite-horizon project ({len(upstream_notice_files)})", "",
        "Each comes from `anveshix/ifinite-horizon`, the owner's own project. Its docs/ASSET_LICENSES.md records the "
        "class plates as AI-generated in-session and `public/2d/conditions/` as renders of its own 3D scenes. Renders "
        "that show its anatomy meshes (eye, nervous system, excretory system, dialysis) carry CC BY-SA 4.0: "
        "BodyParts3D, The Database Center for Life Science, CC BY-SA 2.1 Japan, and Z-Anatomy, CC BY-SA 4.0, "
        "modified. `rx/human_evolution.webp` no longer matches an upstream file byte for byte; check it before sale.", "",
        *list_lines(upstream_notice_files), "",
        f"#### Local Anvexia AI conceptual drafts ({len(active_local)})", "",
        f"Source declaration: {local_source} Mappings and hotspots: `src/local_illustrations.json`. "
        "No third-party licence or scientific/language approval is inferred.", "",
        *list_lines(active_local), "",
        f"#### In-repo chapter illustrations newly indexed in the register ({len(active_documented)})", "",
        "These filenames belong to the original in-repo AI chapter illustration sets already "
        "described above; no external licence is claimed.", "",
        *list_lines(active_documented), "",
    ]
    for batch, filename in zip(batches, BATCH_FILES):
        active_rows = [row for row in batch["items"] if row.get("activeFile") in active]
        held_rows = [row for row in batch["items"] if row["status"].startswith("REJECTED_")]
        deferred_rows = [row for row in batch["items"] if row["status"].startswith("DEFERRED_")]
        is_svg = batch["schema"] == "anvexia/diagram-plate-batch/v1"
        source_register = BATCH_FILES[batches.index(batch)]
        deterministic_raster = batch.get("batchId") == "c9-mixtures-graph-001"
        appendix += [
            f"#### {'Deterministic SVG' if is_svg else ('SVG-derived raster diagram' if deterministic_raster else 'Original AI')} "
            f"{'visual-upgrade' if batch['batchId'].startswith('visual-upgrade') else ('Class IX mixtures' if batch.get('chapter') == 'c9_mixtures' else ('Chapter 6 forces' if batch.get('chapter') == 'c9_forces' else 'Tissues'))} batch `{batch['batchId']}` "
            f"({len(active_rows)} active candidates / {len(held_rows)} rejected holds / {len(deferred_rows)} deferred)", "",
        ]
        if is_svg:
            appendix += [
                ("Original SVG masters under `authoring/tissues_diagrams/` are tracked in Git and regenerated by "
                 "`tools/author_tissues_diagrams.py`. " if not batch['batchId'].startswith('visual-upgrade') else
                 "The Exploration SVG master under `authoring/exploration_diagrams/` is tracked in Git and regenerated by "
                 "`tools/author_exploration_diagrams.py` and `render_exploration_diagrams.js`. ") +
                "Chromium re-renders each tracked SVG and proves RGBA equality "
                "with its shipped lossless VP8L plate. Embedded DejaVu Sans subsets cover intrinsic table/graph/pose "
                "text under `vendor/diagram-sans-LICENSE.txt`. Native 1376×768 is not 8K; scientific/teacher and "
                "owner approvals remain PENDING.", "",
                "| Subject | Tracked SVG master | Intrinsic printed text | Active plate |", "|---|---|---|---|",
                *[f"| `{row.get('subject') or row.get('id')}` | `{row['source']}` | {'yes — runtime labels suppressed' if row['embeddedText'] else 'no — bilingual external arrows'} | `{row['activeFile']}` |"
                  for row in batch["items"]], "",
            ]
        else:
            image_origin_note = (
                "The solubility graph is a source-described deterministic raster based on the tracked SVG geometry; its local PNG master is optional review evidence, while shipped WebP pixel hashes are frozen. It shows only two named example points. "
                if deterministic_raster else
                "The Class IX mixtures scenes use Indian school-lab and rural grain-cleaning contexts; they are "
                "original generated visuals, not textbook artwork or documentary evidence. Native 1672×941 is not "
                "4K or 8K and is never upscaled under those names. "
                if batch.get("chapter") == "c9_mixtures" else
                "The Chapter 6 forces batch illustrates the source-matched §§6.14–6.23 teaching topics. Native 1672×941 "
                "is not 4K or 8K and is never upscaled. These original scenes are qualitative illustrations, not "
                "measurement data; scientific/teacher and owner approvals remain PENDING. "
                if batch.get("chapter") == "c9_forces" else
                "Original AI masters use NCERT only for syllabus concepts. Cell plates were style references, not "
                "templates. Native 1376×768 is not genuine 8K and is never upscaled under that name. "
            )
            appendix += [
                image_origin_note + "Uncompressed PNG masters under `assets/2d/gen/` are local-only review evidence "
                "(ignored by Git); fresh checkouts verify tracked lossless WebP bytes and frozen browser-decoded "
                "RGB/RGBA hashes, and additionally compare the PNG master whenever present. Per-plate native-detail "
                f"profiles are explicit in `{filename}`. Scientific/teacher and owner approvals remain PENDING.", "",
                "| Subject | Review master | Disposition | Active plate / reason |", "|---|---|---|---|",
                *[f"| `{row.get('subject') or row.get('id')}` | `{row.get('master') or row.get('source')}`" + (f" · tracked geometry `{row['designSource']}`" if row.get('designSource') else "") + f" | {row['status']} | " +
                  (f"`{row['activeFile']}`" if row.get("activeFile") else
                   row.get("rejectionReason") or row.get("decisionReason", "")) + " |"
                  for row in batch["items"]], "",
            ]
    appendix += [
        f"#### Deleted native NCERT Tissues mirror records ({len(native)}; text-only)", "",
        "The extracted mirror files were deleted from `assets/2d/rx`; source/page/right-status evidence remains in "
        "`authoring/tissues_native_plates.json` and `authoring/tissues_source/`. They are not active reader art. "
        "Teacher review is PENDING and owner distribution clearance remains REQUIRED before any future reactivation.", "",
        "| Plate | NCERT Ch. 3 source | Printed page | Extraction mirror |", "|---|---|---:|---|",
    ]
    for row in native:
        mirror = ("Hariomkr147/Group-2-DS-and-AI-Lab-Project"
                  if "Hariomkr147" in row["upstream"] else "hms2186/Litmus")
        appendix.append(f"| `{row['file']}` | {row['sourceLabel']} | {row['printedPage']} | `{mirror}` |")
    appendix += [
        "", f"#### Explicitly retired chapter-exclusive plates ({len(register.get('retiredPlates') or {})})", "",
        "Retired/withheld image files were deleted from `assets/2d/rx`; text-only provenance and review history "
        "remains in authoring registers. Nine generic Exploration drafts and 36 NCERT mirrors are not shipped. "
        "Chapter 1 printed pagination is UNVERIFIED because only text chunks were retrieved. Four rejected Batch-1 v1 "
        "masters (sclerenchyma, phloem, skeletal muscle and anther culture) were never integrated; their separately "
        "reviewed Batch-2 v2 replacements are indexed above. `rx/tissue_epithelial.webp` is also absent.", "",
        "| Retired plate | Former placement(s) | Replacement plate(s) |", "|---|---|---|",
    ]
    for fname, row in sorted((register.get("retiredPlates") or {}).items()):
        former = ", ".join(f"`{p}`" for p in row["formerPlacements"]) or "review candidate — never integrated"
        replacements = ", ".join(f"`{p}`" for p in row["replacementPlates"]) or "held without replacement"
        appendix.append(f"| `{fname}` | {former} | {replacements} |")
    appendix += [
        "", f"#### Active plate credits ({len(active)})", "",
        "| Active file | Recorded credit and provenance |", "|---|---|",
        *[f"| `{fname}` | {register['credits'][fname]} |" for fname in sorted(active)], "",
    ]
    assert all("\\n" not in register["credits"][fname] and "|" not in register["credits"][fname]
               for fname in active), "active credit text must be single-line and table-safe"
    appendix += ["", END]

    text = CREDITS.read_text(encoding="utf-8")
    text = re.sub(
        r"Shared single-copy WebP/PNG/JPEG plates at (?:their )?verified native dimensions cover[^\n]*",
        f"Shared single-copy WebP/PNG/JPEG plates at verified native dimensions cover **{total_sections} / {total_sections}** "
        f"section policies across 33 worlds (**{len(active)}** active plates: {plated_sections} plated sections + "
        f"{total_sections-plated_sections} explicit text-only; **{len(register.get('retiredPlates') or {})}** "
        "retired runtime records; retired/withheld media files are deleted). Geometry/provenance coverage is technical QA, not approval:",
        text, count=1)
    assert f"**{len(active)}** active plates" in text
    text, replaced = re.subn(
        r"^- (?:\d+|Eleven|Eight) (?:additional |active )?AI-generated local drafts[^\n]*",
        f"- {len(active_local)} active AI-generated local drafts (`rx/local_*`), with mappings and bilingual hotspots "
        "in `src/local_illustrations.json`; superseded local draft media are removed from the runtime store.",
        text, count=1, flags=re.MULTILINE)
    assert replaced == 1, "Could not update local-draft provenance summary"
    new_upstream = (
        "- Upstream references from `anveshix/ifinite-horizon` (`main`) are imported by "
        f"`tools/import_realistic_plates.py`; {len(upstream_notice_files)} active plates without asset-specific "
        "upstream rights text carry a provenance notice pointing to that repo's asset register (index below). Existing "
        "asset-specific third-party and in-repo notices remain authoritative where recorded.")
    old_upstream = "- 193 plates imported from `anveshix/ifinite-horizon` (`main`) by `tools/import_realistic_plates.py`."
    if old_upstream in text:
        text = text.replace(old_upstream, new_upstream, 1)
    else:
        text, replaced = re.subn(
            r"^- Upstream references from `anveshix/ifinite-horizon`[^\n]*",
            new_upstream, text, count=1, flags=re.MULTILINE)
        assert replaced == 1, "Could not update upstream provenance summary"
    assert new_upstream in text
    if BEGIN in text:
        start = text.index(BEGIN)
        end = text.index(END, start) + len(END)
        text = text[:start] + "\n".join(appendix) + text[end:]
    else:
        marker = "\n\nIllustrative teaching images, not to scale and not micrographs."
        assert marker in text
        text = text.replace(marker, "\n\n" + "\n".join(appendix) + marker, 1)
    outputs = ((REGISTER, register_text), (CREDITS, text))
    drift = [str(path.relative_to(ROOT)) for path, encoded in outputs
             if path.read_text(encoding="utf-8") != encoded]
    if check:
        assert not drift, f"Plate provenance drift: {drift}; run tools/reconcile_plate_credits.py"
    else:
        for path, encoded in outputs:
            path.write_text(encoded, encoding="utf-8")
    print(f"{'PASS' if check else 'Plate provenance reconciled'}: filled {len(missing)} empty credits; "
          f"{len(before)} existing credits unchanged; {len(active)} active, {len(native)} deleted native mirror records and "
          f"{len(register.get('retiredPlates') or {})} retired runtime records; drift={len(drift)}")


if __name__ == "__main__":
    main()
