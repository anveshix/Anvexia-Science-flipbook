#!/usr/bin/env python3
"""Import realistic Class IX/X illustrations from the sibling
anveshix/ifinite-horizon repository (main branch) into Sci-flip:
  * realistic plates: public/2d/<class>/<subject>/images + DATA in assets/va-2d.js
  * condition variants (clean 3D teaching renders of one topic in several
    states, e.g. myopia / corrected): public/2d/conditions + conditions.js

    python3 tools/import_realistic_plates.py /path/to/ifinite-horizon [--check]

An existing register is authoritative and refresh-only: upstream parity is
verified transactionally and no placement, label, credit or image is silently
replaced. New upstream art, changed overlays, stale MAP candidates and filename
collisions fail closed for a reviewed chapter migration. MAP/EXTRA seed mappings
only when bootstrapping a project with no register; bootstrap also refuses to
overwrite different existing bytes.

Outputs for a reviewed bootstrap (deterministic, idempotent):
  assets/2d/rx/<id>.(webp|png|jpg)     each byte-preserved image stored ONCE
  src/realistic_plates.json            {"assets": {chapter: {section: ["rx/<id>.webp"]}},
                                        "labels": {"rx/<id>.webp": [label spec]},
                                        "credits": {"rx/<id>.webp": "..."}, "source": {...}}
Map entries are "<class>/<subject>/<id>" for a realistic plate, or
"<class>/<subject>/<id>#<n>" for condition variant n of that topic.
build.py merges "labels" into the compressed EV_LABEL_DATA blob and inlines
"assets" so EVRASTER shows the realistic plate FIRST for each mapped section;
the generated composite plate stays available as the next image (↻).

Label specs use EVLABEL's independent 1408x768 label space; plateMeta records
actual pixel dimensions. Existing overlays, studies, managed chapters and
retirements survive re-imports. Files are never pruned by glob: an unclassified
file is an error, and deletion requires an explicit hash-checked retirement.
"""
import argparse
import copy
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path
from collections import Counter

# Also support importlib.util.spec_from_file_location() used by the QA harness.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from plate_formats import ALLOWED_EXTENSIONS, image_size

ROOT = Path(__file__).resolve().parent.parent
OUT_JSON = ROOT / "src" / "realistic_plates.json"

B9, C9, P9 = "class9/biology/", "class9/chemistry/", "class9/physics/"
B10, C10, P10 = "class10/biology/", "class10/chemistry/", "class10/physics/"

# Curated NCERT section -> realistic image ids (most relevant first).
MAP = {
    "c9_matter": {"1.1": [C9 + "states"], "1.2": [C9 + "diffusion"], "1.3": [C9 + "states"], "1.4": [C9 + "evaporation"]},
    "c9_pure": {"1": [C9 + "separation"], "2": [C9 + "tyndall"], "3": [C9 + "fractional_distillation"]},
    "c9_atoms": {"1": [C9 + "molecule"], "2": [C10 + "ionic_bond_nacl"], "3": [C9 + "conservation_of_mass"]},
    "c9_disease": {"1": [B9 + "bacteriophage_virus"]},
    "c9_cell": {
        "2.1": [B9 + "compound_microscope", B9 + "microscope_resolution"],
        "2.2": [B9 + "cell_plant", B9 + "cell_animal"],
        "2.3": [B9 + "bacteriophage_virus"],
        "2.4": [B9 + "cell_membrane"],
        "2.5": [B9 + "cell_plant"],
        "2.6": [B9 + "cell_nucleus", B10 + "chromosome_structure"],
        "2.7": [B9 + "cell_mitochondria", B10 + "photosynthesis"],
        "2.8": [B9 + "cell_organelles"],
        "2.9": [B10 + "cell_cycle_division"],
        "2.11": [B9 + "recombinant_insulin", B9 + "bioreactor_growth_curve"],
    },
    "c9_tissues": {
        "3.1": [B9 + "tissue_epithelial"], "3.2": [B9 + "skin"],
        "3.5": [B10 + "absorption_roots", B10 + "transpiration"],
        "3.7": [B9 + "tissue_epithelial"], "3.8": [B9 + "tissue_connective"],
        "3.9": [B9 + "tissue_muscular", B9 + "tissue_nervous"],
        "3.10": [B9 + "skeleton_joint"], "3.11": [B9 + "balanced_diet"],
    },
    "c10_reactions": {
        "1.2": [C10 + "balancing_equation"], "1.3": [C10 + "combination"], "1.4": [C10 + "decomposition"],
        "1.5": [C10 + "displacement", C10 + "double_displacement"], "1.6": [C10 + "double_displacement"],
        "1.7": [C10 + "redox_reaction"], "1.9": [C10 + "corrosion_rancidity"],
    },
    "c10_acids": {
        "2.1": [C10 + "metal_acid"], "2.3": [C10 + "indicators"], "2.4": [C10 + "neutralisation"],
        "2.5": [C10 + "ph"], "2.6": [C10 + "ph"], "2.7": [C10 + "important_salts"],
        "2.8": [C10 + "important_salts"], "2.9": [C10 + "important_salts"],
    },
    "c10_metals": {
        "3.1": [C10 + "metals_nonmetals"], "3.2": [C10 + "metal_acid"], "3.3": [C10 + "reactivity"],
        "3.4": [C10 + "ionic_bond_nacl"], "3.5": [C10 + "extraction_metals"], "3.6": [C10 + "extraction_metals"],
        "3.7": [C10 + "prevent_corrosion", C10 + "corrosion_rancidity"],
    },
    "c10_carbon": {
        "4.1": [C10 + "covalent"], "4.1b": [C10 + "allotropes_carbon"], "4.2": [C10 + "carbon_homologous"],
        "4.2.1": [C10 + "covalent"], "4.2.4": [C10 + "carbon_homologous"],
        "4.4.1": [C10 + "ethanol_esterification"], "4.4.2b": [C10 + "ethanol_esterification"],
        "4.5": [C10 + "micelle"],
    },
    "c10_heredity": {"8.1": [B10 + "genetics_dna"], "8.3": [B10 + "genetics_dna"],
                     "8.6": [B10 + "chromosome_structure"], "8.7": [B10 + "human_evolution"]},
    "c10_light": {"9.1": [P10 + "reflection"], "9.2": [P10 + "reflection"], "9.3": [P10 + "refraction"],
                  "9.3.1": [P10 + "refraction"], "9.3.3": [P10 + "lens"], "9.3.7": [P10 + "lens"]},
    "c10_eye": {"10.1": [P10 + "human_eye_anatomy"], "10.2": [P10 + "human_eye_anatomy"],
                "10.5": [P10 + "dispersion"], "10.6": [P10 + "dispersion"],
                "10.7": [P10 + "scattering_light", C9 + "tyndall"]},
    "c10_electricity": {"11.1": [P10 + "circuit"], "11.2": [P10 + "circuit"], "11.3": [P10 + "ohm"],
                        "11.4": [P10 + "ohm"], "11.7": [P10 + "joule_heating"], "11.9": [P10 + "domestic_circuit"]},
    "c10_magnetism": {"12.1": [P10 + "magnetic_field_lines"], "12.4": [P10 + "electromagnet"],
                      "12.5": [P10 + "motor"], "12.8": [P10 + "domestic_circuit"],
                      "12.9": [P10 + "motor", P10 + "electromagnetic_induction"]},
    "c10_life": {
        "5.1": [B10 + "photosynthesis"], "5.2": [B10 + "photosynthesis"],
        "5.4": [B9 + "digestive_stomach", B9 + "digestive_mouth", B9 + "digestive_intestine", B9 + "digestive_liver", B9 + "teeth"],
        "5.5": [B9 + "plant_respiration"], "5.6": [B9 + "respiratory_system"],
        "5.7": [B10 + "absorption_roots", B10 + "transpiration"], "5.8": [B10 + "circulatory_system"],
        "5.9": [B10 + "excretory_system", B10 + "dialysis"],
    },
    "c10_control": {"6.1": [B10 + "chemical_coordination_plants"], "6.2": [B10 + "chemical_coordination_plants"],
                    "6.3": [B10 + "nervous_system", B9 + "tissue_nervous"], "6.4": [B10 + "nervous_system"],
                    "6.5": [B10 + "nervous_system"], "6.7": [B10 + "endocrine_system"]},
    "c10_repro": {"7.2": [B10 + "binary_fission", B10 + "budding_hydra"], "7.3": [B10 + "vegetative_propagation"],
                  "7.4": [B9 + "flower", B9 + "seeds_germination"], "7.5": [B10 + "reproductive_system"],
                  "7.6": [B10 + "reproductive_system"]},
    "c10_env": {"13.2": [B10 + "food_web"], "13.3": [B10 + "food_pyramid"], "13.4": [B10 + "food_pyramid"],
                "13.5": [B10 + "pollution"], "13.6": [B10 + "pollution"], "13.7": [B10 + "population"]},
    "c9_exploration": {"1.3": [P9 + "measurement_si_units"]},
    "c9_motion": {"4.1": [P9 + "frames_vectors_motion", P9 + "motion"], "4.2": [P9 + "frames_vectors_motion"],
                  "4.3": [P9 + "motion"], "4.9": [P9 + "circular_motion"]},
    "c9_forces": {"6.1": [P9 + "newton_laws"], "6.2": [P9 + "hookes_law_spring"],
                  "6.6": [P9 + "newton_laws", P9 + "pseudo_force"], "6.7": [P9 + "newton_laws"], "6.8": [P9 + "newton_laws"]},
    "c9_work_energy": {"7.1": [P9 + "work_energy"], "7.3": [P9 + "work_energy"], "7.4": [P9 + "hookes_law_spring"],
                       "7.6": [P9 + "work_energy"], "7.8": [P9 + "simple_machines"], "7.9": [P9 + "simple_machines"]},
    "c9_atom": {"8.1": [C9 + "atom"], "8.2": [C9 + "cathode_canal_rays"], "8.3": [C9 + "cathode_canal_rays"],
                "8.5": [C9 + "rutherford_vs_bohr"], "8.6": [C9 + "rutherford_vs_bohr", C9 + "hydrogen_line_spectrum"],
                "8.7": [C9 + "atom"], "8.10": [C9 + "chemical_bonding_lewis"]},
    "c9_atomic_foundations": {"9.1": [C9 + "conservation_of_mass"], "9.3": [C9 + "atom"], "9.4": [C9 + "molecule"],
                              "9.5": [C10 + "covalent"], "9.6": [C10 + "ionic_bond_nacl"]},
    "c9_sound": {"10.1": [P9 + "sound"], "10.3": [P9 + "sound"]},
    "c9_reproduction9": {"11.1": [B10 + "binary_fission"], "11.2": [B10 + "budding_hydra", B9 + "fungi_structure"],
                         "11.3": [B10 + "vegetative_propagation"], "11.4": [B9 + "flower"], "11.5": [B9 + "flower"],
                         "11.6": [B9 + "seeds_germination"], "11.7": [B10 + "reproductive_system"]},
    "c9_diversity": {"12.2": [B9 + "five_kingdoms"], "12.3": [B9 + "fungi_structure", B9 + "bacteriophage_virus"],
                     "12.8": [B9 + "bacteriophage_virus"]},
    "c9_earth": {"13.1": [P9 + "earth_spheres"], "13.3": [P9 + "differential_heating"], "13.4": [P9 + "sea_land_breeze"],
                 "13.5": [P9 + "biogeochemical_cycles"], "13.6": [P9 + "biogeochemical_cycles"],
                 "13.7": [P9 + "biogeochemical_cycles"], "13.8": [P9 + "biogeochemical_cycles"], "13.9": [B10 + "pollution"]},
    "c9_mixtures": {"5.1": [C9 + "separation"], "5.4": [C9 + "tyndall"], "5.7": [C9 + "separation", C9 + "evaporation"],
                    "5.8": [C9 + "fractional_distillation"], "5.9": [C9 + "column_chromatography"]},
    "c10_sustainable": {"M.1": [B10 + "population"]},
}

# Condition variants ("id#n") and newer realistic plates, appended after the
# realistic plate of each section (or first, where a section had none).
EXTRA = {
    "c9_cell": {"2.4": [B9 + "osmosis_tonicity", B9 + "cell_membrane#2", B9 + "cell_membrane#1"],
                "2.9": [B10 + "cell_cycle_division#3", B10 + "cell_cycle_division#4", B10 + "cell_cycle_division#6"]},
    "c9_tissues": {"3.9": [B10 + "nervous_system#1"], "3.10": [B9 + "skeleton_joint#1", B9 + "skeleton_joint#2"]},
    "c10_reactions": {"1.5": [C10 + "displacement#1", C10 + "displacement#3"]},
    "c10_acids": {"2.2": [C10 + "ph#3"], "2.3": [C10 + "ph#2"], "2.4": [C10 + "neutralisation#1", C10 + "neutralisation#2"],
                  "2.5": [C10 + "ph#1"], "2.6": [C10 + "ph#4", C10 + "neutralisation#3"]},
    "c10_metals": {"3.3": [C10 + "reactivity#1", C10 + "reactivity#3", C10 + "reactivity#4"]},
    "c10_heredity": {"8.2": [B10 + "genetics_dna#1"], "8.3": [B10 + "genetics_dna#4", B10 + "genetics_dna#5"],
                     "8.5": [B10 + "genetics_dna#2", B10 + "genetics_dna#3"]},
    "c10_light": {"9.2.1": [P10 + "reflection#1"], "9.2.2": [P10 + "reflection#2"], "9.3": [P10 + "refraction#4"],
                  "9.3.1": [P10 + "refraction#1"], "9.3.3": [P10 + "lens#1", P10 + "lens#2"],
                  "9.3.7": [P10 + "lens#1"], "9.3.8": [P10 + "lens#1", P10 + "lens#2"]},
    "c10_eye": {"10.1": [P10 + "human_eye_anatomy#5"], "10.2": [P10 + "human_eye_anatomy#3"],
                "10.3": [P10 + "human_eye_anatomy#6", P10 + "human_eye_anatomy#7"],
                "10.4": [P10 + "human_eye_anatomy#8", P10 + "human_eye_anatomy#9"],
                "10.7": [P10 + "scattering_light#1", P10 + "scattering_light#2"]},
    "c10_electricity": {"11.5": [P10 + "circuit#1"], "11.6": [P10 + "circuit#2", P10 + "circuit#3"]},
    "c10_magnetism": {"12.1": [P10 + "magnetic_field_lines#1", P10 + "magnetic_field_lines#2"],
                      "12.4": [P10 + "electromagnet#1", P10 + "electromagnet#2", P10 + "electromagnet#4"],
                      "12.5": [P10 + "motor#1"], "12.6": [P10 + "motor#1", P10 + "motor#2", P10 + "motor#3"]},
    "c10_life": {"5.6": [B9 + "respiratory_system#1", B9 + "respiratory_system#3"],
                 "5.8": [B10 + "circulatory_system#2", B10 + "circulatory_system#3"],
                 "5.9": [B10 + "excretory_system#4", B10 + "dialysis#4"]},
    "c10_control": {"6.3": [B10 + "nervous_system#1", B10 + "nervous_system#2"], "6.4": [B10 + "nervous_system#5"]},
    "c9_mixtures": {"5.3": [C9 + "tyndall#3"], "5.4": [C9 + "tyndall#1"], "5.7": [C9 + "tyndall#2"]},
    "c9_motion": {"4.4": [P9 + "motion#1"], "4.5": [P9 + "motion#2", P9 + "motion#3"], "4.6": [P9 + "motion#1"],
                  "4.7": [P9 + "motion#2"], "4.8": [P9 + "motion#2"]},
    "c9_forces": {"6.4": [P9 + "newton_laws#2"], "6.5": [P9 + "newton_laws#1"], "6.6": [P9 + "newton_laws#4"],
                  "6.7": [P9 + "newton_laws#2"], "6.8": [P9 + "newton_laws#3"], "6.9": [P9 + "newton_laws#3"]},
    # Ch 10 was rebuilt on the 17-section NCERT outline; the same speaker artwork
    # is no longer mapped to three sections and the sonar plate is held by 10.8.1.
    "c9_sound": {"10.2": [P9 + "sound#3"], "10.7": [P9 + "sound#1"], "10.8": [P9 + "sound#2"],
                 "10.8.1": [P9 + "echo_sonar"]},
    "c9_earth": {"13.2": [P9 + "differential_heating#1"],
                 "13.3": [P9 + "differential_heating#1", P9 + "differential_heating#2", P9 + "differential_heating#3"],
                 "13.4": [P9 + "sea_land_breeze#1", P9 + "sea_land_breeze#2", P9 + "sea_land_breeze#3"]},
}

DEVA = re.compile(r"[ऀ-ॿ]")
W, H = 1408, 768
PAD, GAP, CHIP_H, ROW_GAP, PER_ROW = 14, 10, 66, 10, 5


def split_title(t):
    parts = [p.strip() for p in re.split(r"\s+[—·]\s+", t) if p.strip()]
    en = next((p for p in parts if not DEVA.search(p)), parts[0] if parts else t)
    hi = next((p for p in parts if DEVA.search(p)), en)
    en = re.sub(r"\s*\(.*?\)\s*$", "", en) if en != hi else en
    return en, hi


def label_specs(entry):
    t = entry["title"]
    t_en, t_hi = (t.get("en", ""), t.get("hi", "")) if isinstance(t, dict) else split_title(t)
    marks = sorted(entry.get("marks") or [], key=lambda m: (m["x"]))
    if not marks:
        return []
    rows = [marks[i:i + PER_ROW] for i in range(0, len(marks), PER_ROW)]
    specs = []
    for r, row in enumerate(rows):
        row = sorted(row, key=lambda m: m["x"])
        k = len(row)
        w = int((W - 2 * PAD - (k - 1) * GAP) / k) if k > 1 else 420
        x0 = PAD if k > 1 else int(min(max(row[0]["x"] / 100 * W - w / 2, PAD), W - PAD - w))
        y = PAD + r * (CHIP_H + ROW_GAP)
        for i, m in enumerate(row):
            ax = round(max(8, min(W - 8, m["x"] / 100 * W)))
            ay = round(max(8, min(H - 8, m["y"] / 100 * H)))
            specs.append({
                "en": m["en"], "hi": m.get("hi") or m["en"],
                "x": x0 + i * (w + GAP), "y": y, "w": w, "h": CHIP_H,
                "info_en": f"{m['en']}: labelled part of the illustration “{t_en}”. Illustrative, not to scale.",
                "info_hi": f"{m.get('hi') or m['en']}: “{t_hi}” चित्र का अंकित भाग। सांकेतिक चित्र, पैमाने पर नहीं।",
                "anchor_x": ax, "anchor_y": ay,
            })
    return specs


UPSTREAM_RIGHTS_NOTICE = (
    "Imported from `anveshix/ifinite-horizon`, the owner's own project (an AI-generated plate or a render "
    "of its own 3D scene; see that repo's docs/ASSET_LICENSES.md). See CREDITS.md."
)
MANAGED_CHAPTERS = {"c9_tissues": "tools/sync_visual_plates.py"}


def load_conditions(src):
    js = (src / "public" / "2d" / "conditions.js").read_text(encoding="utf-8")
    start = js.index("{", js.index("VA_CONDS"))
    obj, _ = json.JSONDecoder().raw_decode(js[start:])
    return obj


def shared_name(key, suffix, variant=""):
    suffix = suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise ValueError(f"Unsupported shared plate extension: {key}{suffix}")
    return f"rx/{key}{variant}{suffix}"


def removed_keys(register):
    out = set()
    for row in register.get("removedPlacements", []):
        section = row.get("formerSection", row.get("section"))
        if row.get("plate") and row.get("chapter") and section:
            out.add((row["chapter"], str(section), row["plate"]))
    return out


def verify_retirement(path, row):
    if not path.is_file():
        if row.get("bytesPreserved", True):
            raise ValueError(f"Byte-preserved retired plate is missing: {path}")
        return False
    raw = path.read_bytes()
    if row.get("sha256") and hashlib.sha256(raw).hexdigest() != row["sha256"]:
        raise ValueError(f"Retired plate bytes differ from their retirement record: {path}")
    return True


class UpstreamDriftError(ValueError):
    """Unreviewed upstream/register divergence; carries a JSON-safe audit report."""

    def __init__(self, report):
        self.report = report
        counts = {k: len(report[k]) for k in
                  ("byteDrift", "labelDrift", "placementCandidates", "filenameCollisions", "unavailable")}
        examples = []
        for key in ("byteDrift", "labelDrift", "filenameCollisions"):
            examples.extend(row["plate"] for row in report[key][:3])
        examples.extend(f"{row['chapter']}/{row['section']} <- {row['plate']}"
                        for row in report["placementCandidates"][:3])
        super().__init__(
            "Upstream refresh refused before any write; a reviewed chapter migration is required. "
            + json.dumps(counts, sort_keys=True)
            + ("; examples: " + "; ".join(examples[:8]) if examples else "")
        )


def is_upstream_credit(credit):
    return isinstance(credit, str) and credit.startswith("Imported from `anveshix/ifinite-horizon`")


def resolve_plan(src, data, conds):
    """Resolve every historical rule in memory; never touch the destination."""
    resolved, unavailable = {}, []
    for table_name, table in (("MAP", MAP), ("EXTRA", EXTRA)):
        for wid, secs in table.items():
            for sec, ids in secs.items():
                for full in ids:
                    ref, _, n = full.partition("#")
                    group, key = ref.rsplit("/", 1)
                    entry = (conds.get(ref) or [])[int(n) - 1:int(n)] if n else None
                    if n:
                        entry = entry[0] if entry else None
                        source_path = src / "public" / "2d" / entry["img"] if entry else None
                    else:
                        entry = data.get(group, {}).get(key)
                        source_path = src / "public" / "2d" / group / entry["img"] if entry else None
                    if not entry or not source_path or not source_path.is_file():
                        unavailable.append({"table": table_name, "reference": full, "reason": "missing entry or file"})
                        continue
                    try:
                        fname = shared_name(key, source_path.suffix, f"--{n}" if n else "")
                        raw = source_path.read_bytes()
                        image_size(raw, fname)
                        specs = label_specs(entry)
                        if not specs:
                            raise ValueError("no labels")
                    except (ValueError, KeyError, IndexError) as exc:
                        unavailable.append({"table": table_name, "reference": full, "reason": str(exc)})
                        continue
                    digest = hashlib.sha256(raw).hexdigest()
                    row = resolved.setdefault(fname, {"plate": fname, "sha256": digest, "specs": specs, "uses": []})
                    if row["sha256"] != digest or row["specs"] != specs:
                        raise ValueError(f"Conflicting upstream definitions for shared output {fname}")
                    row["uses"].append({"chapter": wid, "section": str(sec), "reference": full})
    return resolved, unavailable


def refresh_existing(src, data, conds, prev):
    """Verify an authoritative register against upstream without mutating anything."""
    assets = prev.get("assets") or {}
    if not assets:
        raise ValueError("Existing register has no assets")
    labels, credits = prev.get("labels") or {}, prev.get("credits") or {}
    previous_meta = prev.get("plateMeta") or {}
    managed = dict(MANAGED_CHAPTERS, **(prev.get("managedChapters") or {}))
    removed = removed_keys(prev)
    retired = dict(prev.get("retiredPlates") or {})
    uses, placements = set(), {}
    for wid, secs in assets.items():
        for sec, row in secs.items():
            if not row:
                raise ValueError(f"Empty active plate list: {wid}/{sec}")
            for fname in row:
                path = Path(fname)
                if len(path.parts) != 2 or path.parts[0] != "rx" or path.suffix.lower() not in ALLOWED_EXTENSIONS:
                    raise ValueError(f"Invalid active plate path: {fname}")
                disk = ROOT / "assets" / "2d" / fname
                if not disk.is_file():
                    raise ValueError(f"Missing active plate: {fname}")
                image_size(disk.read_bytes(), fname)
                prelabeled = bool((previous_meta.get(fname) or {}).get("prelabeled"))
                if (not labels.get(fname) and not prelabeled) or (prelabeled and labels.get(fname) != []) or not str(credits.get(fname) or "").strip():
                    raise ValueError(f"Active plate lacks valid pre-labelled/external-label contract or provenance: {fname}")
                if fname in retired:
                    raise ValueError(f"Retired plate remains active: {fname}")
                uses.add((wid, str(sec), fname))
                placements.setdefault(fname, []).append((wid, str(sec)))

    resolved, unavailable = resolve_plan(src, data, conds)
    report = {
        "activePlates": len(placements),
        "mappedSections": sum(len(s) for s in assets.values()),
        "chapters": len(assets),
        "upstreamCredited": sum(is_upstream_credit(credits.get(f)) for f in placements),
        "managedExclusiveUpstream": 0,
        "unchangedUpstream": 0,
        "byteDrift": [], "labelDrift": [], "placementCandidates": [],
        "filenameCollisions": [], "unavailable": unavailable,
    }
    for fname in sorted(placements):
        if not is_upstream_credit(credits.get(fname)):
            continue
        if not any(wid not in managed for wid, _ in placements[fname]):
            report["managedExclusiveUpstream"] += 1
            continue
        row = resolved.get(fname)
        if not row:
            report["unavailable"].append({"plate": fname, "reason": "active upstream plate absent from MAP/EXTRA"})
            continue
        actual_hash = hashlib.sha256((ROOT / "assets" / "2d" / fname).read_bytes()).hexdigest()
        if actual_hash != row["sha256"]:
            report["byteDrift"].append({"plate": fname, "registeredSha256": actual_hash,
                                        "upstreamSha256": row["sha256"]})
        if labels[fname] != row["specs"]:
            report["labelDrift"].append({"plate": fname, "registeredLabels": len(labels[fname]),
                                         "upstreamLabels": len(row["specs"])})
        if actual_hash == row["sha256"] and labels[fname] == row["specs"]:
            report["unchangedUpstream"] += 1

    for fname, row in sorted(resolved.items()):
        if fname in placements and not is_upstream_credit(credits.get(fname)):
            actual_hash = hashlib.sha256((ROOT / "assets" / "2d" / fname).read_bytes()).hexdigest()
            if actual_hash != row["sha256"]:
                report["filenameCollisions"].append({"plate": fname, "registeredSha256": actual_hash,
                                                     "upstreamSha256": row["sha256"]})
        for use in row["uses"]:
            wid, sec = use["chapter"], use["section"]
            key = (wid, sec, fname)
            if wid in managed or key in uses or key in removed or fname in retired:
                continue
            report["placementCandidates"].append(dict(use, plate=fname, newFile=fname not in placements))

    # Validate the retirement/store contract even on a failing audit; no deletion
    # or copy occurs in refresh mode.
    keep = set(placements)
    for fname, row in retired.items():
        if verify_retirement(ROOT / "assets" / "2d" / fname, row) and row.get("bytesPreserved", True):
            keep.add(fname)
    store = ROOT / "assets" / "2d" / "rx"
    extras = {f"rx/{p.name}" for p in store.iterdir()
              if p.is_file() and p.suffix.lower() in ALLOWED_EXTENSIONS} - keep
    if extras:
        raise ValueError(f"Unclassified files in shared plate store: {sorted(extras)[:8]}")

    drift_keys = ("byteDrift", "labelDrift", "placementCandidates", "filenameCollisions", "unavailable")
    if any(report[key] for key in drift_keys):
        raise UpstreamDriftError(report)
    print(f"PASS import_realistic_plates refresh: {report['unchangedUpstream']} upstream plates byte/label-identical · "
          f"{report['managedExclusiveUpstream']} managed-chapter upstream records isolated · "
          f"{len(placements)} active plates / {report['mappedSections']} sections preserved · zero writes")
    return report


def main():
    parser = argparse.ArgumentParser(description="Bootstrap or safely validate realistic upstream plates.")
    parser.add_argument("upstream", type=Path, help="checkout of anveshix/ifinite-horizon")
    parser.add_argument("--check", action="store_true", help="read-only parity check (existing registers are always read-only)")
    args = parser.parse_args()
    src = args.upstream.resolve()
    va = (src / "assets" / "va-2d.js").read_text(encoding="utf-8")
    line = next(l for l in va.splitlines() if l.startswith("const DATA="))
    data = json.loads(line[len("const DATA="):].rstrip().rstrip(";"))
    conds = load_conditions(src)

    prev = json.loads(OUT_JSON.read_text(encoding="utf-8")) if OUT_JSON.exists() else {}
    if prev:
        return refresh_existing(src, data, conds, prev)
    if args.check:
        resolved, unavailable = resolve_plan(src, data, conds)
        if unavailable:
            raise UpstreamDriftError({"byteDrift": [], "labelDrift": [], "placementCandidates": [],
                                      "filenameCollisions": [], "unavailable": unavailable})
        print(f"PASS import_realistic_plates bootstrap dry-run: {len(resolved)} resolvable plates; zero writes")
        return
    out = copy.deepcopy(prev)
    managed = dict(MANAGED_CHAPTERS, **(prev.get("managedChapters") or {}))
    removed = removed_keys(prev)
    retired = dict(prev.get("retiredPlates") or {})
    store = ROOT / "assets" / "2d" / "rx"
    store.mkdir(parents=True, exist_ok=True)

    def resolve(full):
        """-> (source path, extension-preserving shared file name, entry) or None"""
        ref, _, n = full.partition("#")
        group, key = ref.rsplit("/", 1)
        if n:
            variants = conds.get(ref) or []
            idx = int(n) - 1
            if idx >= len(variants):
                return None
            entry = variants[idx]
            source_path = src / "public" / "2d" / entry["img"]
            return source_path, shared_name(key, source_path.suffix, f"--{n}"), entry
        entry = data.get(group, {}).get(key)
        if not entry:
            return None
        source_path = src / "public" / "2d" / group / entry["img"]
        return source_path, shared_name(key, source_path.suffix), entry

    # A chapter-specific compiler owns its complete mapping. An upstream import
    # may refresh other chapters but must never re-add superseded placements.
    plan = {}
    for table in (MAP, EXTRA):
        for wid, secs in table.items():
            if wid in managed:
                continue
            for sec, ids in secs.items():
                plan.setdefault(wid, {}).setdefault(str(sec), []).extend(ids)

    imported, missing = {}, []
    imported_labels, imported_credits = {}, {}
    for wid, secs in plan.items():
        for sec, ids in secs.items():
            for full in ids:
                resolved = resolve(full)
                if not resolved or not resolved[0].is_file():
                    missing.append(full)
                    continue
                img, fname, entry = resolved
                raw = img.read_bytes()
                image_size(raw, fname)  # extension, header, dimensions and truncation gate
                specs = label_specs(entry)
                if not specs:
                    missing.append(full + " (no labels)")
                    continue
                if (wid, sec, fname) in removed or fname in retired:
                    continue
                dest = ROOT / "assets" / "2d" / fname
                if dest.exists() and dest.read_bytes() != raw:
                    raise ValueError(f"Bootstrap refuses to overwrite different existing bytes: {fname}")
                if not dest.exists():
                    shutil.copyfile(img, dest)
                row = imported.setdefault(wid, {}).setdefault(sec, [])
                if fname not in row:
                    row.append(fname)
                # Marks are percentages authored in the legacy 1408x768 label
                # space; real pixel geometry is registered separately below.
                imported_labels[fname] = specs
                imported_credits[fname] = entry.get("credit") or UPSTREAM_RIGHTS_NOTICE

    # Local AI drafts remain first. All other pre-existing placements survive an
    # upstream refresh unless removedPlacements explicitly names that one use.
    local_by_section, local_labels, local_credits = {}, {}, {}
    local_path = ROOT / "src" / "local_illustrations.json"
    if local_path.exists():
        local = json.loads(local_path.read_text(encoding="utf-8"))
        local_source = str(local.get("source") or "Local Anvexia illustration draft; rights not separately stated")
        for wid, secs in local["assets"].items():
            for sec, names in secs.items():
                sec = str(sec)
                if wid in managed:
                    continue
                for fname in names:
                    if not re.fullmatch(r"rx/local_[a-z0-9_]+(?:\.webp|\.png|\.jpe?g)", fname):
                        raise ValueError(f"Invalid local plate path: {fname}")
                    path = ROOT / "assets" / "2d" / fname
                    if not path.is_file() or not local["labels"].get(fname):
                        raise ValueError(f"Missing local plate or labels: {fname}")
                    image_size(path.read_bytes(), fname)
                    local_labels[fname] = local["labels"][fname]
                    local_credits[fname] = (local.get("credits") or {}).get(fname) or (
                        f"{local_source} Source: src/local_illustrations.json; see CREDITS.md.")
                local_by_section[(wid, sec)] = list(names)

    previous_assets = prev.get("assets") or {}
    assets = {}
    chapter_order = list(dict.fromkeys(list(previous_assets) + list(plan) + [w for w, _ in local_by_section]))
    for wid in chapter_order:
        old_secs = previous_assets.get(wid) or {}
        new_secs = (imported.get(wid) or {}) if wid not in managed else {}
        sec_order = list(dict.fromkeys(
            list(old_secs) + list(new_secs) + [s for w, s in local_by_section if w == wid]))
        for sec in sec_order:
            sec = str(sec)
            if wid in managed:
                candidates = list(old_secs.get(sec, []))
            else:
                local_names = local_by_section.get((wid, sec), [])
                candidates = local_names + new_secs.get(sec, []) + list(old_secs.get(sec, []))
            row = []
            for fname in candidates:
                if fname in row or (wid, sec, fname) in removed or fname in retired:
                    continue
                if not fname.startswith("rx/") or Path(fname).name != fname[3:]:
                    raise ValueError(f"Invalid shared plate path: {fname}")
                path = ROOT / "assets" / "2d" / fname
                if not path.is_file():
                    raise ValueError(f"Existing plate would be lost or is missing: {wid}/{sec} {fname}")
                row.append(fname)
            if row:
                assets.setdefault(wid, {})[sec] = row

    active = {f for secs in assets.values() for row in secs.values() for f in row}
    overlap = active & set(retired)
    if overlap:
        raise ValueError(f"Retired plates cannot remain active: {sorted(overlap)}")

    # Preserve every register extension (studies, native metadata, retirements)
    # instead of rebuilding a lossy four-key document.
    out["assets"] = assets
    labels = {f: copy.deepcopy((prev.get("labels") or {})[f])
              for f in active if f in (prev.get("labels") or {})}
    labels.update(local_labels)
    labels.update(imported_labels)
    for fname in sorted(active - set(labels)):
        raise ValueError(f"Active plate has no labels: {fname}")
    out["labels"] = {f: labels[f] for f in sorted(labels)}

    credits = {f: (prev.get("credits") or {})[f]
               for f in active if (prev.get("credits") or {}).get(f)}
    for table in (local_credits, imported_credits):
        for fname, credit in table.items():
            if fname in active:
                credits[fname] = credit
    out["credits"] = {f: credits[f] for f in sorted(credits)}

    for field in ("figureStudy",):
        out[field] = {f: study for f, study in (prev.get(field) or {}).items() if f in active}
    valid_uses = {(f, wid, sec) for wid, secs in assets.items() for sec, row in secs.items() for f in row}
    scoped = {}
    for key, study in (prev.get("figureStudyBySection") or {}).items():
        if "|" not in key or "/" not in key.split("|", 1)[1]:
            raise ValueError(f"Invalid section study key: {key}")
        fname, where = key.split("|", 1)
        wid, sec = where.split("/", 1)
        if (fname, wid, sec) in valid_uses:
            scoped[key] = study
    out["figureStudyBySection"] = scoped

    previous_meta = prev.get("plateMeta") or {}
    plate_meta = {}
    for fname in sorted(active):
        raw = (ROOT / "assets" / "2d" / fname).read_bytes()
        kind, width, height = image_size(raw, fname)
        old = previous_meta.get(fname) or {}
        # Preserve quality provenance, no-upscale and pre-labelled contracts.
        meta = copy.deepcopy(old)
        meta.update({
            "width": width, "height": height, "format": kind,
            "labelWidth": old.get("labelWidth") or W,
            "labelHeight": old.get("labelHeight") or H,
        })
        meta.setdefault("prelabeled", False)
        meta.setdefault("labelMode", "printed-on-art" if meta["prelabeled"] else "external-arrows-v1")
        plate_meta[fname] = meta
    out["plateMeta"] = plate_meta

    # Deletion is opt-in and hash-checked. Preserved retirements stay on disk;
    # an unknown extra file is an authoring error, never something to glob away.
    keep = set(active)
    for fname, row in sorted(retired.items()):
        path = ROOT / "assets" / "2d" / fname
        present = verify_retirement(path, row)
        if row.get("bytesPreserved", True):
            keep.add(fname)
        elif present and row.get("deleteFile") is True:
            path.unlink()
    extras = {f"rx/{p.name}" for p in store.iterdir()
              if p.is_file() and p.suffix.lower() in ALLOWED_EXTENSIONS} - keep
    if extras:
        raise ValueError("Unclassified files in shared plate store; add a placement or explicit retirement "
                         f"instead of silently pruning: {sorted(extras)[:8]}")

    out["retiredPlates"] = retired
    out["removedPlacements"] = list(prev.get("removedPlacements") or [])
    out["managedChapters"] = managed
    if prev.get("source"):
        out["source"] = prev["source"]
    else:
        out["source"] = {
            "repo": "anveshix/ifinite-horizon", "branch": "main",
            "paths": ["public/2d/<class>/<subject>/images", "public/2d/conditions"],
            "data": ["assets/va-2d.js", "public/2d/conditions.js"],
            "kind": "Illustrative teaching plates and 3D-rendered condition views; not to scale, not micrographs.",
        }
    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    n_sec = sum(len(s) for s in assets.values())
    n_lab = sum(len(v) for v in out["labels"].values())
    size = sum((ROOT / "assets" / "2d" / f).stat().st_size for f in keep)
    kinds = Counter(plate_meta[f]["format"] for f in active)
    print(f"plates: {len(active)} active ({size / 1e6:.1f} MB incl. preserved retirements, stored once; "
          f"{dict(sorted(kinds.items()))}) · {n_sec} sections in {len(assets)} chapters · "
          f"{n_lab} anchored labels · {len(out['credits'])} credit records · {len(retired)} explicit retirements")
    if missing:
        print("upstream entries unavailable (existing local placements were preserved):",
              ", ".join(sorted(set(missing))))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, StopIteration) as error:
        raise SystemExit(f"FAIL import_realistic_plates: {error}")
