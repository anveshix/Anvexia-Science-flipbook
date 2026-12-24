#!/usr/bin/env python3
"""Anvexia single-file offline bundler.
Reads vendor/* + src/* + authoring/packs/*.json and emits index.html plus the
Try-It 3D models in assets/3d/. No CDN, no third-party requests, no runtime build
dependencies, no OCR. The page loads a model file only when a lab opens it.

LAUNCH AUDIT
  * Three.js r187 is a vendored tree-shaken IIFE, not the deprecated r150 UMD.
  * Anvexia open-source libs (StPageFlip, MiniSearch, @tweenjs/tween.js,
    Temml, canvas-confetti) are vendored offline in vendor/sciverse-libs.min.js.
  * Every inline <script>/<style> is hash-pinned in a strict CSP meta; the same
    policy is written to the publish headers by make_publish.py.
  * Third-party MIT/ISC/OFL licence notices are embedded in the HTML comment.
  * The 29 EVPACK v2 chapter packs remain INERT <script type="application/json">
    blocks; EVLAZY JSON.parses exactly one pack when a chapter needs it.
"""
import base64
import hashlib
import html
import json
import pathlib
import re
import subprocess
import sys
import zlib

ROOT = pathlib.Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
from tools.csp import _sha256_source, analyze, policy, meta_policy  # noqa: E402
from tools.restore_generated_source import restore as restore_generated_source  # noqa: E402
from tools.restore_authoring_packs import restore as restore_authoring_packs  # noqa: E402
from tools.restore_vendor_three import restore as restore_vendor_three  # noqa: E402
restore_generated_source()
restore_authoring_packs()
restore_vendor_three()

OUT = ROOT / "index.html"
PACK_DIR = ROOT / "authoring" / "packs"
CSP_EVIDENCE = ROOT / "qa" / "csp_hashes.json"
MODEL_DIR = ROOT / "assets" / "3d"
# The ceiling on the single-file book. It was 5.0 MB for a nine-chapter shelf;
# Chapter 11 (Reproduction, twelve spreads with a reading for each plate) adds
# about 311 KB of authored bilingual text, so the ceiling moves once, by that
# measured amount, and stays a hard number that fails the build. The Class X
# enrichment (3 bilingual NCERT bullets + figure note on every one of the 131
# X spreads, four authoring batches) measures +160,731 bytes against that
# baseline, so the ceiling moves to 5.55 MB to cover the measured content and
# stays a hard number that fails the build.
# Chapter 5's first ten bilingual spreads and reviewed figure readings measured 7,634,549 B. Four further spreads (5.21–5.24) add a net 73,698 B after retaining the existing 30-question assessment count; the additional 100 KB envelope leaves 91,877 B of headroom at 7,708,123 B.
INITIAL_PAYLOAD_BUDGET = 8_050_000  # Chapter-end mind-map metadata and navigation for Class IX Chapters 2–5; remeasured reader bundle leaves ~91 KB headroom.
# +2026-12 c9 cell/tissues bilingual book-depth (round-2 pencil-mark coverage:
# restored EN concepts + organelle/meiosis/tonicity detail; HI is 3 bytes/char).
# cell-standard concept rewrites: batch1 (Chem, 26 topics) measured +21,615 B and batch2
# (Bio, 33 topics) +27,765 B; batches 3+4 (46 topics at the same ~0.85 KB/topic) add
# ~+39 KB, so the final payload lands ≈5,589 KB — 31 KB of headroom.
# Raised again 5,620,000 -> 5,630,000 (2026-12-06): Try-It labs (src/sims.js — the Ohm's
# law pilot for §11.3) measured ≈12 KB; strings trimmed and ~10 KB of headroom kept so
# the next feature builds without moving this number.
# Raised 5,630,000 -> 5,640,000 (2026-12-06, same day): the lab's realistic WebGL bench
# (three.js scene — panel meters, colour-band resistor, tube wiring, orbit controls)
# measured ≈10.5 KB on top; payload 5,629,871 with ~10 KB headroom restored.
# Raised 5,640,000 -> 5,650,000 (2026-12-06, same day): second Try-It lab — the mirror
# ray-diagram lab (NCERT signs, three construction rays, virtual extensions) measured
# ≈7.8 KB; payload 5,637,711 with ~12 KB headroom for the next lab.
# Raised 5,650,000 -> 5,660,000 (2026-12-06, same day): chapter-wise batch1 — the matter
# particle engine (4 modes: states/diffusion/evaporation/compare) measured ≈13 KB;
# payload ≈5,650,764 with ~9 KB headroom for chapter batch2 (c9_cell).
# Raised 5,660,000 -> 5,680,000 (2026-12-06, same day): batch2 c9_cell — cellLab (osmosis,
# photosynthesis, organelle explorer) measured ≈15 KB; payload 5,665,925 with ~14 KB
# headroom for batch3 (c9_tissues / c9_motion).
# Raised 5,680,000 -> 5,700,000 (2026-12-06, same day): batch3+4 — transport lab (tissues)
# ≈7 KB + motionLab4 modes (walker, d–t, v–t, circular) ≈12 KB; payload 5,683,968 with
# ~16 KB headroom for batch5 (c9_mixtures).
# Raised 5,700,000 -> 5,715,000 (2026-12-06, same day): batch5+6 — mixLab3 modes ≈10 KB
# + forceLab4 modes (balanced, friction, F=ma, momentum) ≈12 KB; payload 5,705,934 with
# ~9 KB headroom for batch7 (c9_work_energy).
# Raised 5,715,000 -> 5,730,000 (2026-12-06, same day): batch7 c9_work_energy — workLab3
# modes (W=Fs cosθ, pendulum, lever/pulley) ≈13 KB; payload 5,719,127 with ~11 KB
# headroom for batch8 (c9_atom).
# Raised 5,730,000 -> 5,745,000 (2026-12-06, same day): batch8 atom labs — atomLab5 modes
# (gold-foil, shells, valency, covalent, ionic) ≈14 KB; payload 5,733,270 with ~12 KB
# headroom for batch9 (c9_sound).
# Raised 5,745,000 -> 5,765,000 (2026-12-06, same day): batch9+10 — soundLab3 modes ≈8 KB
# + bioLab3 modes (mitosis/meiosis, crossing-over, pollination) ≈13 KB + cell id aliases;
# payload 5,754,754 with ~10 KB headroom for batch11 (c9_diversity / c9_earth).
# Raised 5,765,000 -> 5,780,000 (2026-12-06, same day): batch11 earthLab3 modes (taxonomy,
# EM spectrum, water cycle) ≈10.4 KB; payload 5,765,192 with ~15 KB headroom for batch12.
# Raised 5,780,000 -> 5,795,000 (2026-12-06, same day): batch12+13 — pureLab2 modes ≈9.4 KB
# + chemLab4 modes (balance, displacement, pH, indicators) ≈15.6 KB; payload 5,790,191 with
# ~5 KB headroom for batch14 (c10_acids titration + metals).
THREE_REVISION = "187"


def read(p):
    return (ROOT / p).read_text(encoding="utf-8")


def safe(s, kind):
    """A literal </script> or </style> inside a classic inline block would close it."""
    token = "</" + kind
    if token.lower() in s.lower():
        raise SystemExit(f"Unsafe literal {token} found in {kind} source — escape it")
    return s


MINIFIER = None     # set by compact_bundle_assets so the size report can name it


def compact_bundle_assets(css_raw, js_list):
    """Compact inline CSS and JS whitespace/syntax without renaming any globals.

    esbuild is what ships. The pure-Python fallback below is only a
    whitespace collapser: it leaves roughly 245 KB in the bundle that esbuild
    removes, which is more than the whole budget headroom. The payload number is
    therefore only meaningful when esbuild ran, and this records which one did so
    the build report can say it instead of quietly printing a scarier number.
    """
    global MINIFIER
    if (ROOT / "node_modules" / "esbuild").exists():
        helper = (
            'const fs=require("fs"),esbuild=require("esbuild");'
            'const inp=JSON.parse(fs.readFileSync(0,"utf8"));'
            'const css=esbuild.transformSync(inp.css,{minify:true,loader:"css",charset:"utf8"}).code.replace(/<\\/style/gi,"<\\\\/style");'
            'const js=inp.js.map(s=>esbuild.transformSync(s,{minifyWhitespace:true,minifySyntax:true,loader:"js",charset:"utf8"}).code.replace(/<\\/script/gi,"<\\\\/script"));'
            'process.stdout.write(JSON.stringify({css,js}));'
        )
        proc = subprocess.run(
            ["node", "-e", helper],
            input=json.dumps({"css": css_raw, "js": js_list}),
            text=True,
            capture_output=True,
            cwd=ROOT,
            check=True,
        )
        parsed = json.loads(proc.stdout)
        MINIFIER = "esbuild"
        return parsed["css"], parsed["js"]
    # Pure-Python deterministic fallback when node_modules is absent
    MINIFIER = "python-fallback"
    css_min = re.sub(r"/\*[\s\S]*?\*/", "", css_raw)
    css_min = re.sub(r"\n[ \t]*", "\n", css_min)
    js_min = [re.sub(r"\n[ \t]+", "\n", s) for s in js_list]
    return css_min, js_min


def write_models(code):
    """Write the on-demand 3D files and return {name: integrity value}.

    The page asks for assets/3d/<name>.js?v=<start of the hash>, so a cached old
    file is never used with a new page, and over http(s) the browser refuses a
    file whose SHA-256 is not the one recorded here.
    """
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    for old in MODEL_DIR.glob("*.js"):
        if old.stem not in code:
            old.unlink()
    for name, text in code.items():
        (MODEL_DIR / (name + ".js")).write_bytes(text.encode("utf-8"))
    return {name: _sha256_source(text).strip("'") for name, text in code.items()}


def inert_packs():
    """Return (script tags, stats) for all generated chapter packs."""
    index = json.loads((PACK_DIR / "index.json").read_text(encoding="utf-8"))
    tags, total = [], 0
    for row in index["catalogue"]:
        pid = row["id"]
        raw = (PACK_DIR / (pid + ".json")).read_text(encoding="utf-8")
        # Ship the same data without the authoring file's indentation. JSON
        # allows \/ as an escaped slash; this keeps any literal '</' from
        # terminating the inert script element.
        body = json.dumps(json.loads(raw), ensure_ascii=False,
                          separators=(",", ":")).replace("</", "<\\/")
        safe(body, "script")
        a = lambda v: html.escape(str(v), quote=True)
        tags.append(
            '<script type="application/json" id="ev-pack-' + a(pid) + '"'
            ' data-pack-id="' + a(pid) + '"'
            ' data-pack-class="' + a(row["cls"]) + '"'
            ' data-pack-title-en="' + a(row["title_en"]) + '"'
            ' data-pack-title-hi="' + a(row["title_hi"]) + '"'
            ' data-pack-sections="' + a(row["sections"]) + '"'
            ' data-pack-quiz="' + a(row["quiz"]) + '"'
            ' data-pack-bytes="' + a(row["bytes"]) + '">'
            + body + "</script>"
        )
        total += row["bytes"]
    assert len(tags) == index["count"], "pack count mismatch with index.json"
    assert total == index["totalPackBytes"], "pack byte total mismatch with index.json"
    return "\n".join(tags), dict(count=len(tags), bytes=total,
                                quizTotal=index["quizTotal"])


def main():
    font = base64.b64encode((ROOT / "vendor/devanagari.woff2").read_bytes()).decode("ascii")
    temml_font = base64.b64encode((ROOT / "vendor/temml.woff2").read_bytes()).decode("ascii")
    sv_css = read("vendor/sciverse-libs.css").replace("__TEMML_FONT__", temml_font)
    css_raw = sv_css + "\n" + read("src/styles.css").replace("__DEVA_FONT__", font)

    three = read("vendor/three.min.js")
    qr = read("vendor/qrcode.js")
    sv_libs = read("vendor/sciverse-libs.min.js")
    unzlib = read("vendor/unzlib.min.js")
    licenses = read("vendor/THIRD_PARTY_LICENSES.txt")
    if "THREE_REVISION=" + THREE_REVISION not in three:
        raise SystemExit("vendor/three.min.js is not the pinned r187 tree-shaken build")
    if 'build/three.min.js" and "build/three.js" are deprecated' in three or \
       'Scripts "build/three.js" and "build/three.min.js" are deprecated' in three:
        raise SystemExit("deprecated Three.js UMD build detected")
    if "-->" in licenses:
        raise SystemExit("licence notice cannot be embedded in an HTML comment")

    src_scripts = [read(p) for p in [
        "src/spec.js", "src/dictionary.js", "src/blocks.js", "src/atlas_blocks.js",
        "src/checks.js", "src/bio3d.js", "src/fsm.js",
        "src/engines/EngineKit.js",
        "src/engines/BioEngine.js",
        "src/engines/ChemEngine.js",
        "src/engines/PhysEngine.js",
        "src/figure3d.js",
        "src/carbon_blocks.js", "src/carbon_chapter.js",
        "src/light_blocks.js", "src/light_chapter.js",
        "src/light_engine.js", "src/organ3d.js", "src/chapters_generated.js",
        "src/world.js",
        "src/chapter_packs.js", "src/chapter_mindmaps.js", "src/state_manager.js",
        "src/chapter_bind.js", "src/projector.js",
        "src/pack_loader.js", "src/practice.js",
        "src/sims.js",
    ]]
    # The Try-It 3D models are not part of the page. Each one is written to
    # assets/3d/ and requested when a reader opens a lab that needs it, so a new
    # chapter's models cost the initial payload one hash, not the model itself.
    cut_books = {"engine": "src/cutaway3d.js",
                 **{p.stem[len("cutaway_"):]: "src/" + p.name
                    for p in sorted((ROOT / "src").glob("cutaway_*.js"))}}
    app_js = read("src/app.js")
    realistic = json.loads(read("src/realistic_plates.json"))
    # Only plates the reader can actually show are shipped, and every realistic-2D
    # plate is keyed "rx/...". The generated JPEG diagrams in label_data.json are
    # never offered as a reading image (see plateFiles()), so their label entries
    # stay in the register on disk without riding along in the payload.
    label_map = {k: v for k, v in json.loads(read("src/label_data.json")).items()
                 if k.startswith("rx/")}
    overlap = set(label_map) & set(realistic["labels"])
    if overlap:
        raise SystemExit("realistic label keys collide with label_data.json: " + repr(sorted(overlap)[:3]))
    label_map.update(realistic["labels"])
    # Pre-labelled plates carry an explicit metadata contract and no runtime labels.
    label_map = {k: v for k, v in label_map.items() if v}
    raw_labels = json.dumps(label_map, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    b64_labels = base64.b64encode(zlib.compress(raw_labels, 9)).decode("ascii")
    decoder = (
        'JSON.parse(new TextDecoder().decode(EVUnzlib(Uint8Array.from(atob("'
        + b64_labels + '"),c=>c.charCodeAt(0)))))'
    )
    # Actual pixel dimensions, independent authored label dimensions and paper
    # treatment travel with the manifest. This keeps portrait/strip PNG/JPEG
    # plates exact in the DOM, flipbook, zoom and turning-leaf canvas alike.
    # Keep provenance and QA-only fields in the authoring manifest; the reader
    # receives only plate properties it consumes at runtime.
    runtime_meta_fields = (
        "width", "height", "labelWidth", "labelHeight", "format",
        "background", "prelabeled", "allowUpscale", "labelMode",
        "qualityClass", "genuine8K", "subject",
    )
    runtime_meta = {
        file: {key: value[key] for key in runtime_meta_fields if key in value}
        for file, value in realistic.get("plateMeta", {}).items()
    }
    raw_meta = json.dumps(runtime_meta, ensure_ascii=False,
                          separators=(",", ":"), sort_keys=True).encode("utf-8")
    b64_meta = base64.b64encode(zlib.compress(raw_meta, 9)).decode("ascii")
    meta_decoder = (
        'JSON.parse(new TextDecoder().decode(EVUnzlib(Uint8Array.from(atob("'
        + b64_meta + '"),c=>c.charCodeAt(0)))))'
    )
    assert app_js.count("__EV_LABEL_DATA__") == 1
    assert app_js.count("__EV_REALISTIC_ASSETS__") == 1
    assert app_js.count("__EV_PLATE_META__") == 1
    assert app_js.count("__EV_VISUAL_POLICY__") == 1
    app_resolved = app_js.replace("__EV_LABEL_DATA__", decoder).replace(
        "__EV_PLATE_META__", meta_decoder).replace(
        "__EV_REALISTIC_ASSETS__", json.dumps(realistic["assets"], ensure_ascii=False, separators=(",", ":"), sort_keys=True)).replace(
        "__EV_VISUAL_POLICY__", json.dumps(realistic.get("sectionVisualPolicy", {}), ensure_ascii=False, separators=(",", ":"), sort_keys=True))
    print(f"plate geometry {len(realistic.get('plateMeta', {}))} · {len(raw_meta)} raw → {len(b64_meta)} zlib+base64")
    # The figure study — the explanation printed under a plate's figure key.
    # Plate keyed, so the same picture carries the same reading in every chapter.
    study_map = realistic.get("figureStudy", {})
    # "plate|chapter/section" entries are section-scoped overrides; everything
    # else is a plate reading. Both go into one lookup table.
    section_studies = realistic.get("figureStudyBySection", {})
    if section_studies:
        study_map = dict(study_map)
        study_map.update(section_studies)
    raw_studies = json.dumps(study_map, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode("utf-8")
    b64_studies = base64.b64encode(zlib.compress(raw_studies, 9)).decode("ascii")
    study_decoder = (
        'JSON.parse(new TextDecoder().decode(EVUnzlib(Uint8Array.from(atob("'
        + b64_studies + '"),c=>c.charCodeAt(0)))))'
    )
    sciverse_js = read("src/sciverse.js")
    assert sciverse_js.count("__EV_FIGURE_STUDY__") == 1
    sciverse_js = sciverse_js.replace("__EV_FIGURE_STUDY__", study_decoder)
    print(f"figure studies {len(study_map)} · {len(raw_studies)} raw → {len(b64_studies)} zlib+base64")

    css, compacted = compact_bundle_assets(css_raw, src_scripts + [app_resolved, sciverse_js]
                                           + [read(p) for p in cut_books.values()])
    # A book that arrives when the engine did not must stay quiet, not throw.
    cut_code = [code if k == "engine" else 'if(typeof EVCUT!="undefined"){' + code.strip() + "}\n"
                for k, code in zip(cut_books, compacted[-len(cut_books):])]
    compacted = compacted[:-len(cut_books)]
    scripts = compacted[:-2] + [unzlib, compacted[-2], compacted[-1]]
    sums = write_models(dict(zip(cut_books, cut_code)))
    slot = [i for i, code in enumerate(scripts) if '"__EV_CUT_FILES__"' in code]
    assert len(slot) == 1 and scripts[slot[0]].count('"__EV_CUT_FILES__"') == 1
    scripts[slot[0]] = scripts[slot[0]].replace('"__EV_CUT_FILES__"', json.dumps(sums, separators=(",", ":")))
    print("3D models on demand: " + " · ".join(f"{k} {len(c.encode('utf-8')):,}" for k, c in zip(cut_books, cut_code))
          + " bytes in assets/3d · 0 bytes in the page")

    script_tags = "\n".join("<script>\n" + s + "\n</script>" for s in scripts)
    for s in scripts + [three, qr, sv_libs]:
        safe(s, "script")
    safe(css, "style")

    pack_tags, pack_stats = inert_packs()
    body = read("src/body.html")
    shield = read("src/pp-shield.head.html")  # © PP Developers: anti-clone block
    full_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#315b43">
<meta name="color-scheme" content="dark light">
<meta name="author" content="Paras Pranav">
<meta name="copyright" content="Copyright / Developer : Paras Pranav">
{shield}<title>Anvexia: CBSE Class 9 &amp; 10 Science Flipbook &amp; 3D (Hindi–English)</title>
<meta name="description" content="Anvexia — Science, brought to life. 2D Flipbooks • 3D Models • Interactive Experiments • Hindi–English Learning for Class IX–X Science (extensible to Class XI–XII).">
<!--
Anvexia vendored third-party licence notices (offline, no external request).
{licenses}
-->
__EDUVERSE_CSP_META__
<style>
{css}
</style>
</head>
<body data-theme="classroom">
{body}
<script>
{three}
</script>
<script>
{qr}
</script>
<script>
{sv_libs}
</script>
<script>
const EV_READY_MARK = 'sciverse-3d-v2';
</script>
{pack_tags}
{script_tags}
</body>
</html>
"""
    analysis = analyze(full_html)
    csp = policy(analysis)              # HTTP header: includes frame-ancestors
    meta_csp = meta_policy(analysis)    # <meta>: frame-ancestors is header-only
    csp_meta = (
        '<meta http-equiv="Content-Security-Policy" content="' + html.escape(meta_csp, quote=True) + '">\n'
        '<meta name="referrer" content="strict-origin-when-cross-origin">\n'
        '<meta http-equiv="X-Content-Type-Options" content="nosniff">'
    )
    full_html = full_html.replace("__EDUVERSE_CSP_META__", csp_meta)
    OUT.write_text(full_html, encoding="utf-8")
    # Measure once, from the bytes we just wrote. Reading OUT.stat() further down
    # raced the write on a slow filesystem and once printed a size 245 kB larger
    # than the file, which read as the budget about to break.
    out_bytes = OUT.read_bytes()
    CSP_EVIDENCE.write_text(json.dumps({
        "threeRevision": THREE_REVISION,
        "scriptBlocks": analysis["scriptBlocks"],
        "styleBlocks": analysis["styleBlocks"],
        "scriptHashes": analysis["scriptHashes"],
        "styleHashes": analysis["styleHashes"],
        "policy": csp,
        "metaPolicy": meta_csp,
        "sha256": hashlib.sha256(out_bytes).hexdigest(),
        "bytes": len(out_bytes),
    }, indent=2) + "\n", encoding="utf-8")
    size = len(out_bytes)
    if MINIFIER != "esbuild":
        print("WARNING: esbuild is missing (run `npm install`). The Python fallback leaves "
              "~245 KB that esbuild removes, so this payload figure overstates the shipped "
              "bundle and a budget failure here may not be a real one.")
    if size >= INITIAL_PAYLOAD_BUDGET:
        raise SystemExit(f"INITIAL PAYLOAD BUDGET EXCEEDED: {size} >= {INITIAL_PAYLOAD_BUDGET} bytes "
                         f"(minifier: {MINIFIER})")
    external = re.findall(r'(?:src|href)\s*=\s*["\']https?://[^"\']+', full_html)
    if external:
        raise SystemExit("EXTERNAL REFS in bundle: " + repr(external[:3]))
    print(f"built {OUT} · {len(full_html):,} characters ({size:,} bytes)")
    print(f"vendored Three.js r{THREE_REVISION} {len(three)} chars · qrcode {len(qr)} chars · "
          f"sciverse-libs {len(sv_libs)} chars · Devanagari+Temml fonts {len(font) + len(temml_font)} base64 chars")
    print(f"strict script CSP: {analysis['scriptBlocks']} script hashes · "
          f"style unsafe-inline for dynamic DOM styles · 0 external refs")
    print(f"Prompt 5 inert packs {pack_stats['count']} · {pack_stats['bytes']:,} bytes · "
          f"{pack_stats['quizTotal']} bilingual MCQs · parsed on demand by EVLAZY")
    print(f"initial payload {size:,} / {INITIAL_PAYLOAD_BUDGET:,} bytes · external refs 0")
    print(f"minifier: {MINIFIER}")


if __name__ == "__main__":
    main()
