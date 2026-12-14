#!/usr/bin/env python3
"""Author deterministic, original dark-field scientific diagrams for Tissues.

Each 1376x768 SVG is a tracked master. Biological process arrows are part of
the authored diagram; structural callouts remain external and bilingual unless
printed text is intrinsic to a table, graph or numbered yoga sequence.
"""
from __future__ import annotations

import base64
import hashlib
import html
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "authoring/tissues_diagrams"
ANNOTATIONS = ROOT / "authoring/tissues_diagram_annotations.json"
BATCH = ROOT / "authoring/tissues_diagrams.json"
FONT_REGULAR = ROOT / "vendor/diagram-sans-regular.woff2"
FONT_BOLD = ROOT / "vendor/diagram-sans-bold.woff2"
W, H = 1376, 768

# id, key, curated subject, printed-text-on-art
SPECS = [
    ("01", "plant_vs_animal", "plant_vs_animal_tissues", False),
    ("02", "intercalary_meristem", "intercalary_meristem", False),
    ("03", "differentiation", "meristem_to_permanent_differentiation", False),
    ("04", "epidermis", "epidermis_stoma_root_hair", False),
    ("05", "epithelial_types", "epithelial_tissue", True),
    ("06", "bone_cartilage", "bone_and_cartilage", False),
    ("07", "achilles_tendon_ligament", "tendon_and_ligament", False),
    ("08", "cardiac_muscle", "cardiac_muscle", False),
    ("09", "shoulder_ball_socket", "ball_and_socket_joint", False),
    ("10", "pivot_atlas_axis", "pivot_joint_atlas_axis", False),
    ("11", "spine_ribcage", "spine_ribcage_musculoskeletal", False),
    ("12", "bone_marrow_stem_cells", "bone_marrow_stem_cells", False),
    ("13", "carrot_totipotency", "carrot_totipotency_culture", False),
    ("14", "carrot_culture_conditions", "carrot_culture_condition_table", True),
    ("15", "crown_gall", "crown_gall_agrobacterium", False),
    ("16", "onion_root_graph", "onion_root_data_table_graph", True),
    ("17", "surya_namaskar", "complete_surya_namaskar_sequence", True),
    ("18", "animal_epithelium", "epithelial_tissue", False),
]


def esc(v) -> str:
    return html.escape(str(v), quote=True)


def circle(cx, cy, r, fill, stroke="none", sw=0, extra=""):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'


def ellipse(cx, cy, rx, ry, fill, stroke="none", sw=0, extra=""):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'


def rect(x, y, w, h, fill, rx=0, stroke="none", sw=0, extra=""):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'


def path(d, fill="none", stroke="none", sw=0, extra=""):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'


def line(x1, y1, x2, y2, stroke, sw=2, extra=""):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'


def text(x, y, value, size=18, fill="#e8f7ff", weight=500, anchor="start", extra=""):
    weight = 700 if int(weight) >= 650 else 400
    return (f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" font-weight="{weight}" '
            f'text-anchor="{anchor}" {extra}>{esc(value)}</text>')


def group(items, transform="", extra=""):
    return f'<g transform="{transform}" {extra}>' + "".join(items) + "</g>"


def nucleus(cx, cy, r=25):
    return "".join([
        circle(cx, cy, r + 5, "#61e7f2", extra='opacity=".14" filter="url(#glow)"'),
        circle(cx, cy, r, "url(#nucleus)", "#c4a8ff", 1.5),
        circle(cx + r * .16, cy + r * .08, r * .38, "url(#nucleolus)"),
        ellipse(cx - r * .3, cy - r * .35, r * .25, r * .13, "#ffffff", extra='opacity=".28"'),
    ])


def chloroplast(cx, cy, rot=0, scale=1):
    parts = [ellipse(0, 0, 24, 13, "url(#chloro)", "#a6ff9d", 1.2)]
    for x in (-11, 0, 11):
        parts += [line(x - 4, -7, x - 4, 7, "#144f39", 2), line(x + 2, -7, x + 2, 7, "#d4ff8a", 1.4)]
    return group(parts, f"translate({cx} {cy}) rotate({rot}) scale({scale})")


def mitochondrion(cx, cy, rot=0, scale=1):
    d = "M-25 0 C-24-17 18-20 26-3 C31 14-14 20-25 0Z"
    folds = path("M-16-4 Q-9-14-2-3 T12-4 T20 1 M-15 6 Q-7-2 0 7 T15 5", stroke="#ffd39b", sw=2.2)
    return group([path(d, "url(#mito)", "#ffc18e", 1.2), folds], f"translate({cx} {cy}) rotate({rot}) scale({scale})")


def droplet(cx, cy, s=1, color="#7defff"):
    return path(f"M{cx} {cy-12*s} C{cx-4*s} {cy-4*s} {cx-10*s} {cy+2*s} {cx-8*s} {cy+8*s} C{cx-4*s} {cy+16*s} {cx+7*s} {cy+14*s} {cx+9*s} {cy+6*s} C{cx+10*s} {cy} {cx+3*s} {cy-6*s} {cx} {cy-12*s}Z", color, extra='opacity=".8"')


def svg_doc(body: str, printed=False, extra_defs="") -> str:
    font = ""
    if printed:
        regular = base64.b64encode(FONT_REGULAR.read_bytes()).decode("ascii")
        bold = base64.b64encode(FONT_BOLD.read_bytes()).decode("ascii")
        font = ("@font-face{font-family:AnvexiaDiagram;src:url(data:font/woff2;base64," + regular +
                ") format('woff2');font-weight:400;font-style:normal;}"
                "@font-face{font-family:AnvexiaDiagram;src:url(data:font/woff2;base64," + bold +
                ") format('woff2');font-weight:700;font-style:normal;}"
                "text{font-family:AnvexiaDiagram,sans-serif;}")
    particles = []
    for i in range(28):
        x = 28 + ((i * 191) % 1320)
        y = 25 + ((i * 107) % 710)
        r = 1.2 + (i % 3) * .7
        particles.append(circle(x, y, r, "#83eaf5", extra=f'opacity="{.06 + (i % 4) * .025:.3f}"'))
    defs = f"""
    <radialGradient id="bg" cx="52%" cy="43%" r="72%"><stop offset="0" stop-color="#15354d"/><stop offset=".55" stop-color="#091a2c"/><stop offset="1" stop-color="#030a13"/></radialGradient>
    <linearGradient id="cyan" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d0ffff"/><stop offset=".35" stop-color="#50dce9"/><stop offset="1" stop-color="#14768e"/></linearGradient>
    <linearGradient id="coral" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffb09d"/><stop offset=".42" stop-color="#eb6f6c"/><stop offset="1" stop-color="#8f304d"/></linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0a6"/><stop offset=".45" stop-color="#e9ad45"/><stop offset="1" stop-color="#87501f"/></linearGradient>
    <linearGradient id="green" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#c7ff9c"/><stop offset=".5" stop-color="#48b979"/><stop offset="1" stop-color="#146055"/></linearGradient>
    <linearGradient id="bone" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff9df"/><stop offset=".48" stop-color="#d9c9a6"/><stop offset="1" stop-color="#877764"/></linearGradient>
    <radialGradient id="cell"><stop stop-color="#b9fff4" stop-opacity=".65"/><stop offset=".72" stop-color="#36a9b8" stop-opacity=".42"/><stop offset="1" stop-color="#0d536c" stop-opacity=".75"/></radialGradient>
    <radialGradient id="plantCell"><stop stop-color="#d9ffd5" stop-opacity=".7"/><stop offset=".7" stop-color="#57b982" stop-opacity=".45"/><stop offset="1" stop-color="#175a4b" stop-opacity=".8"/></radialGradient>
    <radialGradient id="vacuole"><stop stop-color="#efffff" stop-opacity=".8"/><stop offset="1" stop-color="#72d8e8" stop-opacity=".18"/></radialGradient>
    <radialGradient id="nucleus" cx="35%" cy="30%"><stop stop-color="#e5b4ff"/><stop offset=".5" stop-color="#9b62c7"/><stop offset="1" stop-color="#4d276f"/></radialGradient>
    <radialGradient id="nucleolus"><stop stop-color="#f0a5e9"/><stop offset="1" stop-color="#69245f"/></radialGradient>
    <linearGradient id="chloro"><stop stop-color="#d4ff75"/><stop offset=".5" stop-color="#4fa93d"/><stop offset="1" stop-color="#1c5a35"/></linearGradient>
    <linearGradient id="mito"><stop stop-color="#ffcf83"/><stop offset="1" stop-color="#b84e44"/></linearGradient>
    <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#173b54" stop-opacity=".9"/><stop offset="1" stop-color="#0a1d31" stop-opacity=".94"/></linearGradient>
    <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="12" stdDeviation="12" flood-color="#000814" flood-opacity=".7"/></filter>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#7cecff" stroke-opacity=".045" stroke-width="1"/></pattern>
    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#72eced"/></marker>
    <marker id="arrowGold" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#ffd176"/></marker>
    {extra_defs}
    """
    defs = "\n".join(line.rstrip() for line in defs.splitlines())
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
            f'<defs>{defs}</defs><style>{font} text{{paint-order:stroke;stroke:#061322;stroke-width:2px;stroke-opacity:.45;}}</style>'
            f'{rect(0,0,W,H,"url(#bg)")}{rect(0,0,W,H,"url(#grid)")}{"".join(particles)}{body}</svg>')


def plant_cell(cx, cy, w=240, h=230, scale=1):
    x, y = -w / 2, -h / 2
    p = [rect(x-8, y-8, w+16, h+16, "#77d9a1", 24, "#b8ffd2", 3),
         rect(x, y, w, h, "url(#plantCell)", 18, "#6be4cf", 2),
         rect(x+35, y+25, w-70, h-50, "url(#vacuole)", 38, "#baf9ff", 1.5),
         nucleus(x+40, y+h-42, 23),
         chloroplast(x+w-35, y+34, -18, .8), chloroplast(x+w-32, y+h-42, 20, .82),
         chloroplast(x+65, y+30, 8, .7), mitochondrion(x+w-68, y+h-24, -15, .65)]
    return group(p, f"translate({cx} {cy}) scale({scale})", 'filter="url(#shadow)"')


def animal_cell(cx, cy, r=145, scale=1):
    d = f"M{-r} 0 C{-r-8} {-r*.58} {-r*.35} {-r*1.02} {r*.18} {-r*.88} C{r*.75} {-r*.82} {r*1.03} {-r*.25} {r*.9} {r*.25} C{r*.8} {r*.86} {r*.18} {r*1.02} {-r*.35} {r*.82} C{-r*.85} {r*.7} {-r*1.04} {r*.35} {-r} 0Z"
    p = [path(d, "url(#cell)", "#8cf5f2", 4), nucleus(5, 0, r*.29),
         mitochondrion(-r*.5, -r*.38, -28, .85), mitochondrion(r*.48, r*.35, 25, .8),
         ellipse(-r*.35, r*.4, 28, 12, "#8dd6ef", "#c8fbff", 1, 'opacity=".55"'),
         path(f"M{r*.25} {-r*.55} q35 -25 48 8 q-18 22 -45 15", stroke="#f6a5dd", sw=6, extra='opacity=".65"')]
    return group(p, f"translate({cx} {cy}) scale({scale})", 'filter="url(#shadow)"')


def d_plant_vs_animal():
    b = [ellipse(690, 680, 570, 30, "#020914", extra='opacity=".65"'),
         plant_cell(320, 322, 310, 330), animal_cell(1010, 318, 172)]
    # Tissue communities make the cell-to-tissue contrast explicit.
    for row in range(2):
        for col in range(3):
            b.append(plant_cell(440 + col*82, 550 + row*65, 76, 58, .94))
    for i, (x, y, r) in enumerate([(870,560,52),(965,555,56),(1065,565,50),(1160,552,55),(915,635,52),(1020,635,55),(1120,632,50)]):
        b.append(animal_cell(x, y, r))
    b += [path("M540 340 C650 300 730 300 810 340", stroke="#6cebf0", sw=2, extra='stroke-dasharray="6 12" opacity=".45"'),
          circle(688, 316, 8, "#9dfcf3", extra='filter="url(#glow)"')]
    return "".join(b)


def d_intercalary():
    b = [ellipse(720, 680, 570, 34, "#020812", extra='opacity=".7"')]
    # Cutaway grass stem: nodes, internodes and meristem band above a node.
    b += [path("M280 650 C310 500 290 270 340 85 L420 85 C380 285 405 500 380 650Z", "url(#green)", "#9df5b5", 2.5, 'filter="url(#shadow)"'),
          path("M332 118 C250 105 190 62 165 25 C250 38 315 55 350 105Z", "url(#green)", "#9df5b5", 2),
          path("M345 295 C450 230 520 160 535 92 C440 145 375 205 340 265Z", "url(#green)", "#9df5b5", 2),
          rect(294, 286, 102, 28, "#b4ff9c", 10, "#e6ffc8", 2),
          rect(300, 520, 90, 26, "#a5ec8a", 9, "#e6ffc8", 2),
          rect(302, 475, 86, 34, "#53f2dc", 8, "#c7ffff", 2, 'filter="url(#glow)"')]
    for x in range(312, 384, 12):
        b.append(line(x, 480, x, 504, "#147f80", 2))
    b += [path("M385 302 C455 300 490 340 512 395 C455 375 415 345 380 318Z", "url(#green)", "#a9ffbd", 2),
          path("M520 620 H1260", stroke="#8b6844", sw=18),
          path("M520 632 H1260", stroke="#342b25", sw=34)]
    # Mown grass and basal regeneration.
    for i in range(15):
        x = 565 + i * 45
        top = 355 + (i % 4) * 18
        b.append(path(f"M{x} 620 Q{x-8} {480} {x+(-18 if i%2 else 18)} {top}", stroke="url(#green)", sw=13, extra='stroke-linecap="round"'))
        b.append(line(x-12, top-8, x+14, top-8, "#ffd17d", 3, 'opacity=".8"'))
        b.append(path(f"M{x+6} 618 Q{x+28} 520 {x+14} {445-(i%3)*18}", stroke="#75f4de", sw=8, extra='stroke-linecap="round" filter="url(#glow)"'))
        b.append(circle(x+3, 592, 9, "#8fffe5", extra='opacity=".8"'))
    b.append(path("M420 492 C480 492 510 540 565 585", stroke="#74ece4", sw=2, extra='stroke-dasharray="5 9" marker-end="url(#arrow)" opacity=".65"'))
    return "".join(b)


def d_differentiation():
    b = [path("M75 410 C120 270 290 190 500 200 L1240 235 L1240 585 L500 600 C285 600 125 540 75 410Z", "#113b48", "#6ddfd6", 2, 'opacity=".45" filter="url(#shadow)"'),
         path("M65 410 C82 330 130 290 185 285 L185 535 C125 520 82 475 65 410Z", "url(#gold)", "#ffe4a0", 2)]
    # Root cap and apical meristem: tiny dense cells with large nuclei.
    for row in range(5):
        for col in range(4):
            x, y = 205 + col*48 + (row%2)*8, 295 + row*48
            b += [rect(x, y, 43, 42, "url(#cell)", 9, "#8df4e8", 1.3), nucleus(x+22, y+21, 12)]
    # Elongation: vacuoles expand, cells lengthen.
    for row in range(4):
        for col in range(3):
            x, y = 425 + col*105, 282 + row*68
            b += [rect(x, y, 98, 60, "url(#plantCell)", 12, "#79ded6", 1.5),
                  rect(x+18, y+9, 52+col*8, 42, "url(#vacuole)", 15, "#c8ffff", 1), nucleus(x+82, y+42, 9)]
    # Maturation: ground tissue plus a continuous vascular cylinder and root hair.
    for row in range(4):
        for col in range(4):
            x, y = 765 + col*104, 275 + row*72
            b += [rect(x, y, 96, 64, "url(#plantCell)", 16, "#76d9cc", 1.4), rect(x+15,y+10,66,44,"url(#vacuole)",18), nucleus(x+82,y+46,8)]
    b += [rect(950, 318, 190, 56, "#092536", 24, "#ffc66e", 5), rect(950, 438, 190, 56, "#092536", 24, "#ffc66e", 5)]
    for x in range(970, 1135, 24):
        b += [path(f"M{x} 325 l14 42 l14-42", stroke="#e4a94f", sw=3), path(f"M{x} 445 l14 42 l14-42", stroke="#e4a94f", sw=3)]
    b += [path("M1185 278 C1270 210 1305 145 1325 80", stroke="#9df7ea", sw=22, extra='stroke-linecap="round"'),
          path("M1185 278 C1270 210 1305 145 1325 80", stroke="#e2ffff", sw=3, extra='opacity=".65"'),
          path("M390 408 H440 M715 408 H770", stroke="#79f3ed", sw=4, extra='marker-end="url(#arrow)"'),
          path("M250 640 H1130", stroke="#5ddfdc", sw=2, extra='stroke-dasharray="4 12" opacity=".45"')]
    return "".join(b)


def d_epidermis():
    b = []
    # Leaf surface and cutaway.
    b += [path("M80 315 C260 165 610 170 790 310 C610 440 280 450 80 315Z", "#2c8768", "#8cf4ce", 2.5, 'filter="url(#shadow)"'),
          path("M92 299 C275 155 605 162 780 294", stroke="#d7fff1", sw=10, extra='opacity=".85"'),
          path("M100 342 C290 450 585 452 770 340 L760 480 C560 575 290 560 110 455Z", "#235f50", "#63cbb0", 2)]
    for i in range(9):
        x = 130 + i*70
        b.append(path(f"M{x} 315 q28-32 58 0 v58 q-28 25-58 0Z", "url(#plantCell)", "#a4f3ce", 1.5))
    for i in range(14):
        x = 140 + (i%7)*85; y = 405 + (i//7)*65
        b += [ellipse(x,y,34,25,"#4eac65","#9ee59c",1), chloroplast(x+5,y,15,.55)]
    # Stoma on upper epidermis.
    b += [ellipse(430, 278, 72, 32, "#051b28", "#b9fff4", 2),
          path("M355 278 C365 210 425 205 433 265 C420 295 380 305 355 278Z", "url(#green)", "#d5ffb0", 3),
          path("M505 278 C495 210 438 205 430 265 C445 295 482 305 505 278Z", "url(#green)", "#d5ffb0", 3)]
    for i in range(6):
        b.append(droplet(400+i*14, 190-i*17, .55))
    # Root epidermis with absorbing hairs and soil water.
    b += [rect(905, 245, 250, 330, "#8d693c", 95, "#e4c487", 3, 'filter="url(#shadow)"'),
          rect(935, 260, 190, 300, "url(#plantCell)", 70, "#b7f1ce", 2),
          rect(1000, 290, 70, 240, "#714d3c", 28, "#f0b36c", 4)]
    for i, (y, side) in enumerate([(295,-1),(365,1),(440,-1),(510,1)]):
        x0 = 915 if side<0 else 1145
        x1 = x0 + side*(110+(i%2)*35)
        b.append(path(f"M{x0} {y} Q{(x0+x1)/2} {y-35} {x1} {y-48}", stroke="#c6fff1", sw=15, extra='stroke-linecap="round"'))
        for j in range(3):
            b.append(droplet(x1+side*(18+j*17), y-50+j*17, .55))
    for i in range(18):
        b.append(circle(790+(i*47)%520, 610+(i%3)*25, 7+(i%4)*2, "#886b4d", "#b99c6d", 1))
    return "".join(b)


def d_animal_epithelium():
    """Columnar epithelium in oblique section with apical and basal context."""
    b = [ellipse(700,690,530,28,"#020913",extra='opacity=".7"'),
         path("M125 555 Q360 505 610 555 T1250 540 L1240 675 Q960 710 680 665 T135 680Z","#6f3b58",extra='opacity=".55" filter="url(#shadow)"')]
    # Collagen bundles and fibroblasts beneath the basement membrane.
    for i in range(9):
        y=578+i*10
        b.append(path(f"M150 {y} C380 {y-38} 520 {y+35} 760 {y-4} T1220 {y-12}",stroke="#e89bab" if i%2 else "#b76c91",sw=3,extra='opacity=".45"'))
    for x,y in [(220,610),(500,640),(815,600),(1090,635)]:
        b.append(ellipse(x,y,22,8,"#9a69b5","#e0bfff",1,extra=f'transform="rotate(-18 {x} {y})"'))
    # Capillary below the epithelium, with biconcave red cells in its lumen.
    b += [path("M240 625 C500 575 850 690 1135 600",stroke="#7de5e8",sw=58,extra='opacity=".25" stroke-linecap="round"'),
          path("M240 625 C500 575 850 690 1135 600",stroke="#d66b79",sw=40,extra='opacity=".65" stroke-linecap="round"')]
    for x,y,a in [(325,611,-12),(530,613,8),(760,644,-8),(1010,627,-18)]:
        b.append(group([ellipse(0,0,22,13,"url(#coral)","#ffc0ad",1.2),ellipse(0,0,9,5,"#9e3f55")],f"translate({x} {y}) rotate({a})"))
    # Basement membrane and basal lamina form one continuous selective support.
    b += [path("M145 548 Q390 500 635 548 T1230 532",stroke="#ffd77e",sw=18,extra='opacity=".28" filter="url(#glow)"'),
          path("M145 548 Q390 500 635 548 T1230 532",stroke="#ffe3a2",sw=8,extra='stroke-linecap="round"')]
    # A cohesive sheet of tall polarised cells; alternating goblet cells secrete mucus.
    xs=[190+i*82 for i in range(12)]
    for i,x in enumerate(xs):
        top=250+(i%3)*8;base=535+int(12*math.sin(i*.75));w=76
        d=f"M{x+5} {top+18} Q{x+w/2} {top-8} {x+w-5} {top+18} L{x+w-10} {base-12} Q{x+w/2} {base+8} {x+10} {base-12}Z"
        b.append(path(d,"url(#cell)","#8aeaf0",2,'filter="url(#shadow)"'))
        if i in (2,7,10):
            b += [path(f"M{x+23} {top+25} Q{x+38} {top+2} {x+54} {top+25} L{x+58} {top+125} Q{x+38} {top+155} {x+20} {top+125}Z","#b9f5e4","#effff8",1.5,'opacity=".78"')]
            for j in range(7):
                b.append(circle(x+30+(j%2)*15,top+38+j*12,5,"#e9fff3",extra='opacity=".7"'))
            b.append(nucleus(x+38,base-48,16))
        else:
            b.append(nucleus(x+38,base-68,19))
        # Apical microvilli (brush border) and terminal-web tight junctions.
        for j in range(7):
            mx=x+10+j*9
            b.append(line(mx,top+3,mx-2,top-34,"#d8ffff",3,'stroke-linecap="round"'))
        if i<len(xs)-1:
            jx=x+w-3
            b += [line(jx,top+24,jx,top+62,"#ffd67d",5,'stroke-linecap="round"'),circle(jx,top+42,4,"#fff0ad")]
    b.append(path("M165 205 Q465 175 690 210 T1190 200",stroke="#c8ffff",sw=4,extra='opacity=".45"'))
    return "".join(b)


def d_epithelial_types():
    b = [text(688, 58, "EPITHELIAL STRUCTURE → FUNCTION", 30, "#d9ffff", 800, "middle"),
         text(688, 88, "Five specialised cell arrangements on a delicate basement membrane", 16, "#8ec9d9", 500, "middle")]
    names = [("a", "EXCHANGE", "Simple squamous", "Thin flat single layer", "Lungs • blood vessels"),
             ("b", "PROTECTION", "Stratified squamous", "Many protective layers", "Skin • mouth • oesophagus"),
             ("c", "SECRETION", "Glandular", "Cuboidal secretory cells", "Salivary & sweat glands"),
             ("d", "SENSATION", "Sensory receptors", "Receptors + nerve fibres", "Nose • taste buds • inner ear"),
             ("e", "ABSORPTION", "Columnar + microvilli", "Tall cells + brush border", "Intestinal lining")]
    for i, (letter, head, sub, l1, l2) in enumerate(names):
        x = 32 + i*268
        b += [rect(x, 118, 250, 595, "url(#panel)", 20, "#3e9eb1", 1.5, 'filter="url(#shadow)"'),
              circle(x+28, 148, 17, "#174d64", "#83f5f2", 1.5), text(x+28,155,f"({letter})",15,"#eaffff",800,"middle"),
              text(x+125, 153, head, 18, "#ffd17d", 800, "middle"), text(x+125,180,sub,15,"#bceaf1",600,"middle"),
              line(x+20,198,x+230,198,"#387c91",1)]
        cx = x + 125
        if i == 0:
            b.append(rect(x+25,245,200,90,"#461f3c",18,extra='opacity=".55"'))
            for j in range(5):
                b.append(path(f"M{x+24+j*42} 365 Q{x+45+j*42} 333 {x+66+j*42} 365Z", "url(#cell)", "#a9f7f2", 1.5))
                b.append(ellipse(x+45+j*42,354,9,4,"#b784dd"))
            b += [line(x+22,370,x+228,370,"#ffd58c",5), droplet(cx,270,.8)]
        elif i == 1:
            for row in range(6):
                for col in range(4):
                    xx=x+30+col*50+(row%2)*5; yy=405-row*27; hh=20 if row>2 else 28
                    b.append(rect(xx,yy,47,hh,"url(#cell)",9,"#9bece8",1))
                    if row<4:b.append(ellipse(xx+23,yy+hh/2,6,5,"#a778ce"))
            b.append(line(x+22,420,x+228,420,"#ffd58c",5))
        elif i == 2:
            b.append(circle(cx,325,82,"#173b4a","#7ce3df",2))
            b.append(circle(cx,325,30,"#071a2a","#ffd58c",2))
            for a in range(0,360,45):
                rad=math.radians(a);xx=cx+57*math.cos(rad);yy=325+57*math.sin(rad)
                b.append(rect(xx-18,yy-18,36,36,"url(#cell)",8,"#a6f4e8",1.2))
                b.append(nucleus(xx,yy,7))
            b.append(path(f"M{cx+30} 325 H{x+220} V250",stroke="#ffd58c",sw=10))
        elif i == 3:
            for j in range(4):
                xx=x+48+j*50
                b.append(path(f"M{xx} 405 L{xx+5} 265 Q{xx+22} 245 {xx+36} 265 L{xx+40} 405Z","url(#cell)","#a6f4e8",1.5))
                b.append(nucleus(xx+21,345,9))
                for k in range(4):b.append(line(xx+8+k*7,258,xx+5+k*8,238-(k%2)*8,"#d4ffff",2))
                b.append(path(f"M{xx+20} 405 C{xx+10} 445 {xx+45} 452 {xx+30} 480",stroke="#ffd176",sw=3))
            b.append(line(x+22,410,x+228,410,"#ffd58c",5))
        else:
            for j in range(4):
                xx=x+34+j*49
                b.append(rect(xx,275,44,135,"url(#cell)",12,"#a6f4e8",1.5))
                b.append(nucleus(xx+22,375,8))
                for k in range(6):b.append(line(xx+4+k*7,274,xx+4+k*7,249-(k%2)*5,"#c7fff4",2.5))
            b.append(line(x+22,416,x+228,416,"#ffd58c",5))
        b += [rect(x+16,510,218,170,"#0a2033",14,"#295c71",1),
              text(cx,552,l1,16,"#ebfaff",700,"middle"),
              text(cx,590,l2.split(" • ")[0],15,"#8fd6df",500,"middle")]
        if " • " in l2:
            b.append(text(cx,615," • ".join(l2.split(" • ")[1:]),15,"#8fd6df",500,"middle"))
        b.append(text(cx,662,["Fast diffusion","Barrier & wear resistance","Release useful secretions","Detect stimuli","Large absorptive area"][i],14,"#ffd58c",600,"middle"))
    return "".join(b)


def d_bone_cartilage():
    b = [ellipse(690,670,560,32,"#020913",extra='opacity=".7"')]
    # Compact bone block with osteons and radiating canaliculi.
    b += [path("M120 175 L520 135 L610 560 L190 615Z","url(#bone)","#fff0c8",3,'filter="url(#shadow)"'),
          path("M520 135 L580 190 L660 540 L610 560Z","#9c886d","#d6c29e",2)]
    for cx,cy,r in [(270,285,70),(440,255,55),(340,455,78),(510,445,55)]:
        b.append(circle(cx,cy,r,"#bca783","#7f6a53",3))
        for rr in (r*.78,r*.55):b.append(circle(cx,cy,rr,"none","#e8d8b8",3))
        b.append(circle(cx,cy,16,"#5c3834","#ffd394",3))
        for a in range(0,360,45):
            rad=math.radians(a);x=cx+r*.72*math.cos(rad);y=cy+r*.72*math.sin(rad)
            b.append(ellipse(x,y,9,5,"#5c4b52","#f0d9c2",1,f'transform="rotate({a} {x} {y})"'))
            b.append(line(cx+20*math.cos(rad),cy+20*math.sin(rad),x,y,"#79634f",1.2))
    # Hyaline cartilage: smooth matrix, isogenous groups and perichondrium.
    b += [path("M770 185 Q980 110 1205 190 L1220 555 Q1000 640 770 560Z","#75c8d8","#c9ffff",3,'opacity=".78" filter="url(#shadow)"'),
          path("M770 185 Q980 110 1205 190",stroke="#f1ffff",sw=18),
          path("M770 560 Q1000 640 1220 555",stroke="#e3b7df",sw=14,extra='opacity=".75"')]
    for x,y,ang in [(850,270,-15),(1010,245,20),(1120,315,-20),(890,430,15),(1050,465,-10),(1160,480,25),(970,355,0)]:
        b.append(ellipse(x,y,29,20,"#d8fbf3","#5b9dac",3,f'transform="rotate({ang} {x} {y})"'))
        b.append(nucleus(x,y,11))
        if (x+y)%2<1:b.append(nucleus(x+13,y-3,8))
    for i in range(12):
        b.append(path(f"M{805+i*32} 215 Q{790+i*35} 365 {810+i*31} 540",stroke="#d9ffff",sw=1,extra='opacity=".16"'))
    return "".join(b)


def d_achilles():
    b = [ellipse(720,690,480,28,"#020913",extra='opacity=".7"')]
    # Tibia, fibula, talus and calcaneus in lateral view.
    b += [path("M620 105 L690 105 L705 455 Q680 495 630 460Z","url(#bone)","#fff0cf",3,'filter="url(#shadow)"'),
          path("M745 130 L775 135 L770 480 L735 480Z","url(#bone)","#e9d9ba",2.5),
          path("M600 465 Q675 430 755 475 L790 540 Q715 575 625 545Z","url(#bone)","#fff0cf",3),
          path("M620 535 Q735 525 835 580 L930 640 L850 685 L620 665 Q565 610 620 535Z","url(#bone)","#fff0cf",3)]
    # Calf muscle and Achilles tendon inserting on calcaneus.
    b += [path("M355 75 C450 35 560 85 590 190 C610 280 560 345 545 405 L455 400 C425 315 330 210 355 75Z","url(#coral)","#ffb6a8",3,'filter="url(#shadow)"')]
    for i in range(9):
        b.append(path(f"M{375+i*20} 90 C{400+i*17} 200 {470+i*9} 285 {475+i*6} 385",stroke="#8f3450",sw=3,extra='opacity=".55"'))
    b += [path("M455 385 C465 470 505 555 650 625 L705 642 C590 530 565 455 545 390Z","url(#gold)","#fff2bc",3,'filter="url(#glow)"')]
    for i in range(8):
        b.append(path(f"M{465+i*9} 402 C{480+i*7} 485 {535+i*8} 555 {660+i*4} 625",stroke="#a86a2d",sw=1.6,extra='opacity=".6"'))
    # Lateral ankle ligaments: bone to bone, distinct from muscle tendon.
    b += [path("M755 455 Q800 485 785 535",stroke="#65eced",sw=17,extra='stroke-linecap="round"'),
          path("M750 468 Q795 540 835 600",stroke="#65eced",sw=15,extra='stroke-linecap="round"'),
          path("M690 455 Q725 485 755 480",stroke="#65eced",sw=13,extra='stroke-linecap="round"'),
          path("M755 455 Q800 485 785 535 M750 468 Q795 540 835 600",stroke="#d8ffff",sw=2,extra='opacity=".8"'),
          ellipse(680,475,68,18,"#7cf7ef",extra='opacity=".35"')]
    return "".join(b)


def striated_fibre(points, nucleus_at=None, width=58):
    d = "M" + " L".join(f"{x} {y}" for x,y in points)
    b = [path(d,stroke="#7b2947",sw=width+8,extra='stroke-linecap="round" stroke-linejoin="round"'),
         path(d,stroke="url(#coral)",sw=width,extra='stroke-linecap="round" stroke-linejoin="round"')]
    for (x1,y1),(x2,y2) in zip(points,points[1:]):
        dist=math.hypot(x2-x1,y2-y1);n=max(4,int(dist/9));dx=-(y2-y1)/dist;dy=(x2-x1)/dist
        for j in range(1,n):
            t=j/n;x=x1+(x2-x1)*t;y=y1+(y2-y1)*t
            b.append(line(x-dx*width*.44,y-dy*width*.44,x+dx*width*.44,y+dy*width*.44,"#571d3b" if j%2 else "#ffe0c8",2.4 if j%2 else 1.3,f'opacity="{.76 if j%2 else .40}"'))
    if nucleus_at:b.append(nucleus(*nucleus_at,15))
    return b


def cardiac_cell(segments, nucleus_at=None, width=58):
    """One branched or unbranched cardiomyocyte; discs belong only at its ends."""
    b = []
    for points in segments:
        b += striated_fibre(points, None, width)
    for points in segments:
        for (x1,y1),(x2,y2) in zip(points,points[1:]):
            dist=math.hypot(x2-x1,y2-y1);nx,ny=-(y2-y1)/dist,(x2-x1)/dist
            for off in (-22,-15,-8,0,8,15,22):
                b.append(line(x1+nx*off,y1+ny*off,x2+nx*off,y2+ny*off,"#ffd1bd" if off%2 else "#6e2544",1.5,'opacity=".38"'))
    if nucleus_at:
        b.append(nucleus(*nucleus_at,15))
    return b


def d_cardiac():
    b = [path("M690 655 C570 565 420 440 435 275 C450 115 620 115 690 225 C760 115 930 115 945 275 C960 440 810 565 690 655Z","#9e3555",extra='opacity=".10" filter="url(#glow)"')]
    # Each item is one cell with one nucleus. Branches share a cell junction;
    # separate cells meet only at the six explicitly marked intercalated discs.
    cells = [
        ([[(130,220),(470,220)]], (300,220)),
        ([[(470,220),(700,145),(1050,170)], [(700,145),(850,290)]], (625,170)),
        ([[(1050,170),(1210,220)]], (1130,195)),
        ([[(850,290),(1160,250)]], (1005,270)),
        ([[(150,430),(500,430)]], (325,430)),
        ([[(500,430),(690,340),(900,385)], [(690,340),(770,535)]], (625,365)),
        ([[(900,385),(1210,410)]], (1050,398)),
        ([[(770,535),(1160,520)]], (970,528)),
    ]
    for segments,nuc in cells:
        b += cardiac_cell(segments,nuc)
    for x,y,ang in [(470,220,76),(1050,170,98),(850,290,72),(500,430,88),(900,385,98),(770,535,84)]:
        b.append(group([path("M-32 -8 L-10 -8 L-10 6 L12 6 L12 -5 L32 -5",stroke="#fff0a4",sw=6,extra='filter="url(#glow)"')],f"translate({x} {y}) rotate({ang})"))
    return "".join(b)


def d_shoulder():
    b = [ellipse(700,690,410,26,"#020913",extra='opacity=".7"')]
    # Scapula, clavicle and shallow glenoid cavity.
    b += [path("M350 160 Q500 100 620 210 L600 490 Q475 585 345 500 Q430 365 350 160Z","url(#bone)","#fff1cf",3,'filter="url(#shadow)"'),
          path("M305 145 Q500 115 710 165 L790 145",stroke="url(#bone)",sw=34,extra='stroke-linecap="round"'),
          path("M520 185 Q610 100 745 155 L700 205 Q610 185 565 250Z","url(#bone)","#fff1cf",3),
          ellipse(640,335,48,105,"#233b4b","#f4e4c5",16),
          ellipse(651,335,35,91,"none","#78efef",10)]
    # Humeral ball and shaft, cartilage cap and partial capsule.
    b += [path("M780 375 L850 390 L910 680 L790 680 L755 420Z","url(#bone)","#fff1cf",3,'filter="url(#shadow)"'),
          circle(765,335,108,"url(#bone)","#fff1cf",3),
          path("M695 265 A108 108 0 0 0 710 415",stroke="#7ff5f0",sw=16,extra='stroke-linecap="round"'),
          path("M660 230 C775 165 890 240 880 370 C870 450 805 475 745 450",stroke="#d995b7",sw=18,extra='opacity=".58"'),
          path("M590 260 Q680 210 770 235",stroke="#ffd180",sw=12,extra='stroke-linecap="round"'),
          path("M880 245 A235 235 0 0 1 920 480 M600 120 A260 260 0 0 1 895 155",stroke="#6ce7ed",sw=3,extra='stroke-dasharray="7 10" marker-end="url(#arrow)" opacity=".7"')]
    return "".join(b)


def d_pivot():
    b = [ellipse(700,655,440,32,"#020913",extra='opacity=".7"'),
         # Axis (C2) body and protected vertebral canal.
         path("M500 445 Q690 390 880 445 L850 590 Q690 665 530 590Z","url(#bone)","#fff0cf",3,'filter="url(#shadow)"'),
         ellipse(690,515,76,48,"#081b2b","#cfbd9e",16),
         # Atlas (C1) ring and lateral masses.
         ellipse(690,335,245,122,"none","#8b7964",76),
         ellipse(690,325,245,122,"none","url(#bone)",60,'filter="url(#shadow)"'),
         ellipse(690,325,122,55,"#071a29","#dbc8a6",8),
         rect(455,275,95,105,"url(#bone)",35,"#fff1cf",3,'transform="rotate(-10 500 330)"'),
         rect(830,275,95,105,"url(#bone)",35,"#fff1cf",3,'transform="rotate(10 875 330)"'),
         # Transverse ligament lies behind the dens and retains it against the anterior arch.
         path("M570 330 Q690 385 810 330",stroke="#67efed",sw=15,extra='filter="url(#glow)"'),
         path("M595 322 Q690 355 785 322",stroke="#e4ffff",sw=2),
         # Draw the dens continuously through the cutaway ring so it is not visually severed.
         path("M645 430 L650 195 Q690 145 730 195 L735 430Z","url(#bone)","#fff1cf",3),
         ellipse(690,200,40,20,"#fff5da","#c8b591",2),
         # Base of skull above C1 and axial rotation cues.
         path("M430 120 Q690 25 950 120 L900 205 Q820 155 760 165 L620 165 Q550 155 480 205Z","url(#bone)","#fff0cf",3,'opacity=".9"'),
         path("M445 325 A245 122 0 0 0 935 325",stroke="url(#bone)",sw=60,extra='stroke-linecap="round"'),
         path("M355 300 A350 190 0 0 1 1000 250 M1015 365 A350 190 0 0 1 390 420",stroke="#72e9ed",sw=4,extra='stroke-dasharray="8 11" marker-end="url(#arrow)" opacity=".8"')]
    return "".join(b)


def d_spine_ribcage():
    b = [ellipse(690,700,470,28,"#020913",extra='opacity=".7"'),
         ellipse(505,365,140,230,"#4bbcc7",extra='opacity=".10"'),ellipse(870,365,140,230,"#4bbcc7",extra='opacity=".10"'),
         path("M690 555 C585 465 590 345 675 275 C705 230 770 250 780 305 C855 390 790 500 690 555Z","#ed6a73",extra='opacity=".18" filter="url(#glow)"')]
    # Twelve thoracic levels plus two lumbar levels; cutaway centres reveal the canal.
    for i in range(14):
        y=105+i*39
        b += [rect(650,y,92,28,"url(#bone)",9,"#fff0cf",1.5),rect(654,y+29,84,7,"#61dfe6",3,"#c9ffff",1),circle(696,y+14,8,"#152c3b")]
    b.append(path("M696 95 V655",stroke="#e5aa68",sw=6,extra='opacity=".8"'))
    # Complete bilateral cage: seven true, three indirect and two floating pairs.
    previous_cartilage = {-1: None, 1: None}
    for i in range(12):
        y=122+i*39;spread=245+min(i,6)*15-(max(0,i-7)*24)
        for sign in (-1,1):
            sx=680 if sign<0 else 712
            outer=696+sign*spread
            if i<7:
                endx, endy = 688, y+105
                d=(f"M{sx} {y} C{696+sign*spread*.45:.1f} {y-28} {outer:.1f} {y+5} {outer:.1f} {y+62} "
                   f"C{outer-sign*12:.1f} {y+125} {696+sign*spread*.62:.1f} {endy+22} {endx} {endy}")
                b.append(path(d,stroke="url(#bone)",sw=12,extra='stroke-linecap="round" filter="url(#shadow)"'))
                startx=696+sign*spread*.56; starty=endy+12
                b.append(path(f"M{startx:.1f} {starty:.1f} Q{696+sign*90} {endy+5} {endx} {endy}",stroke="#73e5e6",sw=9,extra='stroke-linecap="round" opacity=".9"'))
                if i==6:
                    previous_cartilage[sign]=((startx+endx)/2,(starty+endy)/2)
            elif i<10:
                # Ribs 8-10 join the cartilage immediately above, forming the costal margin.
                endx=696+sign*(170-20*(i-7));endy=y+105
                d=(f"M{sx} {y} C{696+sign*spread*.45:.1f} {y-28} {outer:.1f} {y+5} {outer:.1f} {y+62} "
                   f"C{outer-sign*12:.1f} {y+125} {endx+sign*35:.1f} {endy+12} {endx:.1f} {endy:.1f}")
                b.append(path(d,stroke="url(#bone)",sw=12,extra='stroke-linecap="round" filter="url(#shadow)"'))
                tx,ty=previous_cartilage[sign]
                b.append(path(f"M{endx:.1f} {endy:.1f} Q{(endx+tx)/2+sign*18:.1f} {(endy+ty)/2:.1f} {tx:.1f} {ty:.1f}",stroke="#73e5e6",sw=9,extra='stroke-linecap="round" opacity=".9"'))
                previous_cartilage[sign]=((endx+tx)/2,(endy+ty)/2)
            else:
                endx=696+sign*(spread*.70);endy=y+38;short_outer=696+sign*(spread*.86)
                d=(f"M{sx} {y} C{696+sign*spread*.45:.1f} {y-24} {short_outer:.1f} {y+2} {short_outer:.1f} {y+32} "
                   f"Q{short_outer-sign*6:.1f} {y+58} {endx:.1f} {endy:.1f}")
                b.append(path(d,stroke="url(#bone)",sw=10,extra='stroke-linecap="round" filter="url(#shadow)"'))
    b += [path("M666 135 L718 135 L714 505 L692 550 L670 505Z","url(#bone)","#fff0cf",2.5,'opacity=".62"'),
          path("M650 120 Q692 92 734 120 L720 165 L664 165Z","url(#bone)","#fff0cf",2,'opacity=".75"')]
    return "".join(b)


def blood_cell(cx,cy,kind="rbc",scale=1):
    if kind=="rbc":
        return group([ellipse(0,2,39,28,"#9f3e52"),ellipse(0,0,39,27,"url(#coral)","#ffb19e",1.8),ellipse(0,0,17,9,"#f59a91",extra='opacity=".82"'),ellipse(-12,-11,13,5,"#ffd8c4",extra='opacity=".45"')],f"translate({cx} {cy}) rotate(-16) scale({scale})")
    if kind=="wbc":
        p=[circle(0,0,43,"#bcecf2","#e8ffff",2),path("M-20-8 Q-28-28-5-25 Q10-35 18-15 Q35 0 15 14 Q0 32-12 15 Q-32 12-20-8Z","url(#nucleus)","#d6b8ff",1.5)]
        for i in range(10):p.append(circle(-25+(i*17)%55,-25+(i*23)%55,2.5,"#7aa9c5"))
        return group(p,f"translate({cx} {cy}) scale({scale})")
    return group([circle(-10,2,12,"url(#gold)","#fff0a5",1),circle(11,-7,10,"url(#gold)","#fff0a5",1),circle(9,12,8,"url(#gold)","#fff0a5",1)],f"translate({cx} {cy}) scale({scale})")


def d_marrow():
    b = [ellipse(680,680,580,30,"#020913",extra='opacity=".7"')]
    # Long-bone cutaway with compact wall and trabecular/red marrow cavity.
    b += [path("M175 125 Q245 65 315 125 L335 210 L315 560 Q360 650 275 680 Q175 700 120 635 Q105 585 155 545 L165 210Z","url(#bone)","#fff0cf",3,'filter="url(#shadow)"'),
          path("M205 165 Q245 135 280 170 L275 565 Q305 610 255 630 Q190 635 180 595 L205 540Z","#8e3b48","#ff9b8e",3),
          path("M220 200 L260 550 M195 290 L285 360 M195 430 L280 490 M270 240 L195 370 M275 410 L190 520",stroke="#f4b083",sw=5,extra='opacity=".6"')]
    for i in range(13):b.append(blood_cell(205+(i*31)%65,220+(i*43)%350,"rbc",.32))
    b += [path("M350 380 H540",stroke="#78efeb",sw=4,extra='marker-end="url(#arrow)"'),
          nucleus(650,380,52),circle(650,380,68,"none","#7bf1e8",3,'filter="url(#glow)"'),
          path("M610 300 C540 220 675 175 720 260",stroke="#ffd176",sw=3,extra='marker-end="url(#arrowGold)"'),
          circle(705,245,36,"url(#cell)","#8df5ef",2),nucleus(705,245,20),
          path("M725 330 C830 235 940 180 1040 170 M730 380 H1030 M725 430 C830 520 940 565 1040 580",stroke="#78efeb",sw=4,extra='marker-end="url(#arrow)"')]
    for x,y,s in [(1120,145,.9),(1210,195,.72),(1115,220,.65)]:b.append(blood_cell(x,y,"rbc",s))
    b += [blood_cell(1160,380,"wbc",1.05),blood_cell(1160,580,"platelet",1.25)]
    return "".join(b)


def petri(cx,cy,rx=160,ry=62):
    return "".join([ellipse(cx,cy+28,rx,ry,"#143448","#71edf0",4,'opacity=".75"'),
                    ellipse(cx,cy,rx,ry,"#5bbbc0","#b9ffff",3,'opacity=".28"'),
                    path(f"M{cx-rx} {cy} V{cy+28} M{cx+rx} {cy} V{cy+28}",stroke="#71edf0",sw=3)])


def d_carrot():
    b = [ellipse(690,665,580,30,"#020913",extra='opacity=".7"')]
    # Carrot cross-section with central vascular cylinder/phloem ring.
    b += [path("M120 160 Q230 110 335 175 L290 590 L230 675 L180 580Z","#d97936","#ffd08b",3,'filter="url(#shadow)"'),
          ellipse(230,185,112,72,"#f5a04b","#ffd695",3),ellipse(230,185,62,42,"#d8b75d","#fff0a6",4),
          ellipse(230,185,82,54,"none","#83f0bf",8),
          path("M305 190 C400 175 445 200 500 240",stroke="#76eee5",sw=3,extra='marker-end="url(#arrow)"'),
          plant_cell(535,260,92,92),petri(680,475,175,62)]
    # Callus with many small dividing cells in the same dish.
    for i in range(24):
        a=i*2.399;r=12+7*math.sqrt(i);x=680+math.cos(a)*r*1.5;y=430+math.sin(a)*r*.65
        b.append(circle(x,y,16+(i%3)*3,"url(#plantCell)","#b7f5b5",1.3))
    b += [path("M585 285 Q640 315 660 365",stroke="#76eee5",sw=3,extra='marker-end="url(#arrow)"'),
          path("M855 440 H945",stroke="#76eee5",sw=4,extra='marker-end="url(#arrow)"'),
          petri(1100,500,185,65),
          path("M1100 485 C1095 390 1090 285 1110 180",stroke="url(#green)",sw=10,extra='stroke-linecap="round"')]
    # Carrot foliage is finely divided and pinnate, not a monocot grass tuft.
    fronds=[((1100,390),(1010,235)),((1102,360),(1190,215)),((1104,330),(1050,155)),((1106,305),(1160,145)),((1108,285),(1105,115))]
    for (x1,y1),(x2,y2) in fronds:
        b.append(line(x1,y1,x2,y2,"#72d993",5,'stroke-linecap="round"'))
        dx,dy=x2-x1,y2-y1;length=math.hypot(dx,dy);nx,ny=-dy/length,dx/length
        for k in range(2,9):
            t=k/10;cx,cy=x1+dx*t,y1+dy*t;span=29*(1-t*.65)
            for sign in (-1,1):
                ex,ey=cx+nx*span*sign+dx*.07,cy+ny*span*sign+dy*.07
                b.append(path(f"M{cx:.1f} {cy:.1f} Q{(cx+ex)/2+nx*sign*5:.1f} {(cy+ey)/2+ny*sign*5:.1f} {ex:.1f} {ey:.1f} Q{(cx+ex)/2:.1f} {(cy+ey)/2:.1f} {cx:.1f} {cy:.1f}Z","url(#green)","#b7ffad",.8))
    for i in range(9):
        x=1100+(i-4)*9
        b.append(path(f"M{x} 495 Q{x+(i-4)*12} 555 {x+(i-4)*16} 615",stroke="#d6fff2",sw=3))
    return "".join(b)


def d_culture_conditions():
    b = [text(688,62,"CARROT TISSUE CULTURE: TESTING THE CONDITIONS",30,"#ddffff",800,"middle"),
         text(688,94,"Steward's culture comparison — read each row as one combined treatment",17,"#8ecbd8",500,"middle")]
    x0,y0=70,135
    widths=[110,210,190,250,280,230]
    heads=["ROW","LIGHT","AIR","MEDIUM","FRESH-WEIGHT RESPONSE","EVIDENCE"]
    x=x0
    for w,h in zip(widths,heads):
        b += [rect(x,y0,w,70,"#17475e",10,"#4da9b6",1.2),text(x+w/2,y0+43,h,17,"#ffd782",800,"middle")];x+=w
    rows=[("1","PRESENT","ABSENT","Solid nutrients","REDUCED","Combined treatment reduced"),
          ("2","PRESENT","PRESENT","Liquid nutrients","+20% INCREASE","Successful combination"),
          ("3","ABSENT","PRESENT","Liquid nutrients","REDUCED","Combined treatment reduced")]
    for ri,row in enumerate(rows):
        y=y0+82+ri*128;x=x0
        for ci,(w,val) in enumerate(zip(widths,row)):
            fill="#103346" if ri!=1 else "#124c49"
            b.append(rect(x,y,w,116,fill,10,"#326f82",1.2))
            color="#ffac9d" if val=="REDUCED" else ("#9dffbc" if "+20%" in val else "#e5f8ff")
            if ci==0:
                b += [circle(x+w/2,y+51,28,"#1c5a70","#89f1ec",2),text(x+w/2,y+60,val,25,"#ffffff",800,"middle")]
            elif ci==4:
                b += [text(x+w/2,y+55,val,22,color,800,"middle"),text(x+w/2,y+84,"vs initial fresh weight" if ri==1 else "exact decrease not ranked",13,"#9ccbd5",500,"middle")]
            else:
                words=val.split(" ")
                if len(val)>17 and len(words)>1:
                    cut=len(words)//2;b.append(text(x+w/2,y+49," ".join(words[:cut]),18,color,700,"middle"));b.append(text(x+w/2,y+76," ".join(words[cut:]),18,color,700,"middle"))
                else:b.append(text(x+w/2,y+65,val,19,color,700,"middle"))
            x+=w
    b += [rect(70,612,1236,122,"#0c2639",18,"#4b9daf",1.5),
          text(688,650,"LIGHT  +  AIR  +  LIQUID NUTRIENT MEDIUM   →   +20% FRESH WEIGHT",25,"#a6ffcb",800,"middle"),
          text(688,686,"Rows 1 and 3 both report “reduced”: this table alone cannot rank which decreased more.",18,"#ffd38d",600,"middle"),
          text(688,715,"Rows compare combined treatments; isolate one variable in a follow-up test before assigning a single cause.",16,"#a9dbe3",500,"middle")]
    return "".join(b)


def d_crown_gall():
    b = [ellipse(690,680,590,32,"#020913",extra='opacity=".7"')]
    # Plant with crown and stem galls.
    b += [path("M310 610 C330 440 300 260 345 90",stroke="url(#green)",sw=48,extra='stroke-linecap="round" filter="url(#shadow)"')]
    for x,y,sgn in [(330,210,-1),(330,300,1),(320,390,-1)]:
        b.append(path(f"M{x} {y} Q{x+sgn*110} {y-85} {x+sgn*190} {y-60} Q{x+sgn*125} {y+15} {x} {y+18}Z","url(#green)","#afffaf",2))
    for i in range(10):b.append(path(f"M{290+i*6} 595 Q{210+i*20} 645 {170+i*28} 700",stroke="#b99b72",sw=5))
    for cx,cy,rx,ry in [(320,555,88,68),(355,355,58,74),(295,485,52,45)]:
        b.append(ellipse(cx,cy,rx,ry,"url(#gold)","#ffd08a",3,'filter="url(#shadow)"'))
        for i in range(12):b.append(circle(cx-rx*.6+(i*23)%int(rx*1.2),cy-ry*.5+(i*31)%int(ry),8,"#9a5d37","#ffd397",1))
    # Magnified gene-transfer chamber.
    b += [circle(970,370,285,"#0c2b3d","#66dce5",3,'opacity=".95" filter="url(#shadow)"'),
          path("M470 520 Q610 500 705 450",stroke="#72e9e8",sw=2,extra='stroke-dasharray="6 10"'),
          # Agrobacterium and Ti plasmid.
          rect(755,240,190,78,"url(#green)",39,"#c2ffb1",3)]
    for i in range(6):b.append(path(f"M{760+i*30} 250 q15 25 0 52",stroke="#1c7458",sw=2))
    for y in (245,265,290):b.append(path(f"M755 {y} Q700 {y-35} 680 {y+10}",stroke="#a8f5cf",sw=2.5))
    b += [circle(855,275,25,"none","#ffd779",5),path("M868 255 A25 25 0 0 1 879 280",stroke="#ff8f81",sw=7),
          # Plant cell and nucleus receiving T-DNA.
          rect(930,390,255,205,"url(#plantCell)",28,"#a9f5c5",4),
          rect(952,418,118,142,"url(#vacuole)",32),
          nucleus(1100,500,46),
          path("M880 292 C945 300 990 370 1070 450",stroke="#ffd176",sw=5,extra='marker-end="url(#arrowGold)"'),
          path("M1065 485 q18-28 36 0 t30 0",stroke="#ffcb78",sw=4),
          path("M1070 507 q18-28 36 0 t28 0",stroke="#7debf0",sw=4)]
    return "".join(b)


def d_onion_graph():
    b = [text(688,52,"ONION ROOT ELONGATION: INTACT TIP vs CUT TIP",30,"#dcffff",800,"middle"),
         text(688,82,"Representative Fig. 3.2 pattern; record your own class measurements in blank Table 3.1",16,"#94ccd8",500,"middle"),
         rect(55,110,1266,410,"url(#panel)",20,"#377f95",1.5)]
    gx,gy,gw,gh=155,455,1030,290
    # Axes and grid: x Day 1–7, y 0–6 cm.
    for cm in range(7):
        y=gy-cm*(gh/6);b += [line(gx,y,gx+gw,y,"#4a8193",1,'opacity=".45"'),text(gx-22,y+6,str(cm),15,"#bfe6ed",600,"end")]
    for day in range(1,8):
        x=gx+(day-1)*(gw/6);b += [line(x,gy-gh,x,gy,"#4a8193",1,'opacity=".3"'),text(x,gy+28,f"Day {day}",14,"#bfe6ed",600,"middle")]
    b += [line(gx,gy-gh,gx,gy+2,"#d8fbff",3),line(gx,gy,gx+gw+18,gy,"#d8fbff",3),
          text(gx-80,gy-gh-28,"Root length (cm)",17,"#d8fbff",700),
          text(gx+gw-20,gy+58,"Days",17,"#d8fbff",700,"end")]
    a=[(1,.4),(2,1.1),(3,1.8),(4,2.8),(5,3.8),(6,4.8),(7,5.7)]
    bb=[(1,.4),(2,1.1),(3,1.8),(4,1.8),(5,1.8),(6,1.8),(7,1.8)]
    def pts(rows):return " ".join(f"{gx+(d-1)*gw/6:.1f},{gy-v*gh/6:.1f}" for d,v in rows)
    b += [f'<polyline points="{pts(a)}" fill="none" stroke="#8fffc1" stroke-width="6" stroke-linejoin="round" filter="url(#glow)"/>',
          f'<polyline points="{pts(bb)}" fill="none" stroke="#ffac91" stroke-width="6" stroke-linejoin="round"/>']
    for rows,col in ((a,"#d6ffe2"),(bb,"#ffe0ce")):
        for d,v in rows:b.append(circle(gx+(d-1)*gw/6,gy-v*gh/6,7,col,"#092031",2))
    cutx=gx+2*gw/6
    b += [line(cutx,gy-gh,cutx,gy,"#ffd27d",2,'stroke-dasharray="7 8"'),text(cutx+14,gy-gh+25,"Tips cut after Day 3",16,"#ffd27d",700),
          line(170,214,205,214,"#8fffc1",5),text(215,220,"Jar A — intact apical meristem",18,"#9effc5",700),line(740,404,775,404,"#ffac91",5),text(785,410,"Jar B — no further elongation (~1.8 cm)",18,"#ffb59e",700),
          text(980,130,"Jar A Day 7 ≈ 5.7 cm",16,"#dffff0",600),
          text(380,148,"Slope = added root length ÷ time; a horizontal line means zero added length.",15,"#a9d9e2",500)]
    # Blank record table, deliberately not fabricated measurements.
    b += [rect(55,545,1266,170,"#0c2639",18,"#377f95",1.5),text(80,578,"TABLE 3.1 — YOUR ROOT-LENGTH RECORD (cm)",18,"#ffd681",800)]
    tx,ty=80,595;cw=145
    headers=["JAR"]+[f"Day {i}" for i in range(1,8)]+["NOTES"]
    widths=[110]+[125]*7+[216]
    x=tx
    for w,h in zip(widths,headers):b += [rect(x,ty,w,34,"#17475e",4,"#3c8293",1),text(x+w/2,ty+23,h,14,"#e6fbff",700,"middle")];x+=w
    for ri,name in enumerate(("A — intact","B — tips cut")):
        y=ty+38+ri*34;x=tx
        for ci,w in enumerate(widths):
            b.append(rect(x,y,w,30,"#102f42",3,"#315f72",1))
            if ci==0:b.append(text(x+w/2,y+21,name,13,"#cbeaf0",600,"middle"))
            elif ci==9:b.append(text(x+w/2,y+21,"Observe & question",12,"#729faf",500,"middle"))
            x+=w
    return "".join(b)


POSES = [
    ("Pranamasana", "Prayer pose", "prayer"),
    ("Hasta Uttanasana", "Raised arms", "raised"),
    ("Padahastasana", "Hand-to-foot", "fold"),
    ("Ashwa Sanchalanasana", "Low lunge", "lunge"),
    ("Dandasana", "Plank support", "plank"),
    ("Ashtanga Namaskara", "Eight-limbed salute", "eight"),
    ("Bhujangasana", "Cobra pose", "cobra"),
    ("Parvatasana", "Mountain pose", "mountain"),
    ("Ashwa Sanchalanasana", "Return lunge", "lunge_return"),
    ("Padahastasana", "Hand-to-foot", "fold"),
    ("Hasta Uttanasana", "Raised arms", "raised"),
    ("Pranamasana", "Prayer pose", "prayer"),
]


def pose_figure(kind):
    # Side/front articulated silhouettes in a 180x165 local frame.
    j = {
      "head":(85,24),"neck":(85,43),"ls":(68,48),"rs":(102,48),"le":(65,78),"re":(105,78),"lw":(82,68),"rw":(88,68),
      "hip":(85,98),"lk":(74,132),"rk":(96,132),"la":(72,162),"ra":(98,162)}
    if kind=="raised":j.update(le=(58,28),re=(112,28),lw=(45,5),rw=(125,5))
    elif kind=="fold":j.update(head=(102,118),neck=(96,104),ls=(92,100),rs=(98,106),hip=(70,95),le=(105,122),re=(110,124),lw=(102,154),rw=(110,154),lk=(68,130),rk=(82,130),la=(66,162),ra=(84,162))
    elif kind in ("lunge","lunge_return"):
        j.update(head=(108,54),neck=(96,70),ls=(86,78),rs=(98,82),le=(98,112),re=(106,116),lw=(112,156),rw=(120,156),hip=(72,108),lk=(122,120),rk=(40,133),la=(124,160),ra=(8,158))
        if kind=="lunge_return":j.update(lk=(48,138),rk=(122,120),la=(22,150),ra=(125,158))
    elif kind=="plank":j.update(head=(150,105),neck=(132,110),ls=(114,108),rs=(120,116),le=(112,134),re=(118,138),lw=(110,160),rw=(118,160),hip=(70,114),lk=(38,130),rk=(38,136),la=(10,150),ra=(8,154))
    elif kind=="eight":j.update(head=(145,148),neck=(125,148),ls=(110,138),rs=(115,145),le=(92,138),re=(98,145),lw=(128,158),rw=(134,158),hip=(65,75),lk=(45,150),rk=(52,154),la=(10,150),ra=(14,154))
    elif kind=="cobra":j.update(head=(124,48),neck=(112,70),ls=(102,82),rs=(110,86),le=(98,122),re=(105,124),lw=(104,156),rw=(112,156),hip=(72,145),lk=(42,150),rk=(40,154),la=(10,152),ra=(8,156))
    elif kind=="mountain":j.update(head=(128,102),neck=(114,88),ls=(106,92),rs=(112,98),le=(126,120),re=(130,124),lw=(138,156),rw=(142,158),hip=(72,40),lk=(45,92),rk=(54,96),la=(20,156),ra=(30,158))
    pts=j
    b=[line(8,166,166,166,"#3e8ca0",2)]
    # Rear limbs, torso, front limbs, head and joint lights.
    for a,c in [("ls","le"),("le","lw"),("rs","re"),("re","rw"),("hip","lk"),("lk","la"),("hip","rk"),("rk","ra")]:
        b.append(line(*pts[a],*pts[c],"#e69074",14,'stroke-linecap="round"'))
    b.append(line(*pts["neck"],*pts["hip"],"url(#gold)",28,'stroke-linecap="round"'))
    b.append(line(*pts["ls"],*pts["rs"],"#f0a17e",14,'stroke-linecap="round"'))
    b.append(line(*pts["head"],*pts["neck"],"#e7a263",12,'stroke-linecap="round"'))
    b += [circle(*pts["head"],15,"url(#gold)","#fff0b2",1.5),path(f"M{pts['head'][0]-13} {pts['head'][1]-5} Q{pts['head'][0]} {pts['head'][1]-24} {pts['head'][0]+13} {pts['head'][1]-5}",stroke="#153a48",sw=6)]
    for key in ("ls","rs","le","re","hip","lk","rk"):
        b.append(circle(*pts[key],3.5,"#9afff1"))
    return "".join(b)


def d_surya():
    b=[text(688,44,"SURYA NAMASKAR — TWELVE LINKED POSITIONS",29,"#ddffff",800,"middle"),
       text(688,73,"Move gently through a comfortable range; never force a painful posture",15,"#9bd3df",500,"middle")]
    cw=322
    for i,(name,sub,kind) in enumerate(POSES):
        row=i//4
        # Serpentine reading keeps 4→5 and 8→9 adjacent with short vertical arrows.
        col=(i%4) if row!=1 else (3-i%4)
        x=30+col*332;y=94+row*218
        b += [rect(x,y,cw,202,"url(#panel)",16,"#326f83",1.2),
              circle(x+25,y+25,16,"#1b586b","#8ff8ef",1.5),text(x+25,y+31,str(i+1),15,"#ffffff",800,"middle"),
              text(x+50,y+25,name,16,"#ffd583",800),text(x+50,y+45,sub,13,"#99ccd7",500),
              group([pose_figure(kind)],f"translate({x+68} {y+45}) scale(.84)")]
        if row!=1 and col<3:
            b.append(path(f"M{x+cw+2} {y+102} H{x+cw+9}",stroke="#77eae9",sw=2,extra='marker-end="url(#arrow)"'))
        elif row==1 and col>0:
            b.append(path(f"M{x-2} {y+102} H{x-9}",stroke="#77eae9",sw=2,extra='marker-end="url(#arrow)"'))
        if i in (3,7):
            b.append(path(f"M{x+cw/2} {y+203} V{y+214}",stroke="#77eae9",sw=2,extra='marker-end="url(#arrow)"'))
    b.append(text(688,744,"Breathing, aligned posture, balanced nutrition and regular safe activity complement tissue care.",15,"#a9dce4",500,"middle"))
    return "".join(b)


BUILDERS = {
    "plant_vs_animal": d_plant_vs_animal,
    "intercalary_meristem": d_intercalary,
    "differentiation": d_differentiation,
    "epidermis": d_epidermis,
    "animal_epithelium": d_animal_epithelium,
    "epithelial_types": d_epithelial_types,
    "bone_cartilage": d_bone_cartilage,
    "achilles_tendon_ligament": d_achilles,
    "cardiac_muscle": d_cardiac,
    "shoulder_ball_socket": d_shoulder,
    "pivot_atlas_axis": d_pivot,
    "spine_ribcage": d_spine_ribcage,
    "bone_marrow_stem_cells": d_marrow,
    "carrot_totipotency": d_carrot,
    "carrot_culture_conditions": d_culture_conditions,
    "crown_gall": d_crown_gall,
    "onion_root_graph": d_onion_graph,
    "surya_namaskar": d_surya,
}


def L(x,y,en,hi,info_en,info_hi):
    return {"anchor_x":x,"anchor_y":y,"en":en,"hi":hi,"info_en":info_en,"info_hi":info_hi}


def S(en,hi):
    return {"en":en,"hi":hi}


# Native-pixel anchors refer to the exact SVG geometry above.
ANNS = {
 "plant_vs_animal": {
  "labels":[
   L(155,260,"Rigid cellulose cell wall","कठोर सेल्यूलोज़ कोशिका भित्ति","The outer cellulose wall gives plant cells a fixed shape and mechanical support.","बाहरी सेल्यूलोज़ भित्ति पादप कोशिका को स्थिर आकार और यांत्रिक सहारा देती है।"),
   L(205,215,"Large central vacuole","बड़ी केंद्रीय रसधानी","A large sap-filled vacuole maintains turgor in a mature plant cell.","परिपक्व पादप कोशिका की बड़ी रसधानी कोशिका-रस भरकर तनाव बनाए रखती है।"),
   L(430,230,"Chloroplasts for photosynthesis","प्रकाश-संश्लेषण के क्लोरोप्लास्ट","Chloroplasts contain chlorophyll and enable plant cells to manufacture food.","क्लोरोप्लास्ट में क्लोरोफिल होता है जिससे पादप कोशिका भोजन बनाती है।"),
   L(490,555,"Closely fitted plant tissue","पास-पास संगठित पादप ऊतक","Walled cells fit into a comparatively rigid tissue suited to support and storage.","भित्तियुक्त कोशिकाएँ मिलकर सहारा और संग्रहण के लिए अपेक्षाकृत कठोर ऊतक बनाती हैं।"),
   L(1015,320,"Animal-cell nucleus","जन्तु-कोशिका का केंद्रक","The nucleus controls cell activities in both plant and animal cells.","केंद्रक पादप और जन्तु दोनों कोशिकाओं की क्रियाओं को नियंत्रित करता है।"),
   L(890,205,"Flexible plasma membrane","लचीली प्लाज़्मा झिल्ली","An animal cell has a plasma membrane but no rigid cellulose wall outside it.","जन्तु कोशिका में प्लाज़्मा झिल्ली होती है, किंतु उसके बाहर कठोर सेल्यूलोज़ भित्ति नहीं होती।"),
   L(1130,400,"Mitochondrion releasing usable energy","ऊर्जा मुक्त करने वाला माइटोकॉन्ड्रियन","Mitochondria release usable energy during respiration in both cell types.","दोनों प्रकार की कोशिकाओं में माइटोकॉन्ड्रियन श्वसन के दौरान उपयोगी ऊर्जा मुक्त करते हैं।"),
   L(1065,565,"Flexible animal tissue","लचीला जन्तु ऊतक","Closely packed wall-free cells can form flexible linings and other specialised animal tissues.","बिना भित्ति वाली पास-पास रखी कोशिकाएँ लचीली आस्तर और अन्य विशिष्ट जन्तु ऊतक बना सकती हैं।")],
  "study":S("Plant and animal tissues begin with cells adapted to different ways of life. A plant cell has a cellulose wall outside its membrane, a large vacuole and often chloroplasts; walled cells pack into tissues suited to support, storage and transport. An animal cell lacks a cellulose wall, so its flexible membrane encloses a less rigid shape. Both cells possess nuclei, cytoplasm and mitochondria, but their tissues specialise for different organism-level needs such as photosynthesis and stationary support in plants or movement, sensation and digestion in animals.","पादप और जन्तु ऊतक अपने जीवन-तरीके के अनुरूप कोशिकाओं से बनते हैं। पादप कोशिका की झिल्ली के बाहर सेल्यूलोज़ भित्ति, बड़ी रसधानी और प्रायः क्लोरोप्लास्ट होते हैं; भित्तियुक्त कोशिकाएँ सहारा, संग्रहण और संवहन के अनुरूप ऊतक बनाती हैं। जन्तु कोशिका में सेल्यूलोज़ भित्ति नहीं होती, इसलिए लचीली झिल्ली अपेक्षाकृत नरम आकार को घेरती है। दोनों में केंद्रक, साइटोप्लाज़्म और माइटोकॉन्ड्रियन होते हैं, पर ऊतक क्रमशः प्रकाश-संश्लेषण एवं स्थिर सहारा अथवा गति, संवेदना और पाचन के लिए विशिष्ट होते हैं।")},
 "intercalary_meristem": {
  "labels":[
   L(345,300,"Node with leaf attachment","पर्ण-संलग्न ग्रंथि","A node is the stem region where a leaf or branch arises.","ग्रंथि तने का वह भाग है जहाँ से पत्ती या शाखा निकलती है।"),
   L(355,405,"Internode between two nodes","दो ग्रंथियों के बीच अंतर्ग्रंथि","The stem segment separating successive nodes is an internode.","क्रमिक दो ग्रंथियों के बीच तने के खंड को अंतर्ग्रंथि कहते हैं।"),
   L(345,492,"Intercalary meristem band","अंतर्वेशी विभज्योतक पट्टी","Dividing cells near the base of an internode, just above a node, add length and enable regrowth.","अंतर्ग्रंथि के आधार के निकट, ग्रंथि के ऊपर स्थित विभाजनशील कोशिकाएँ लंबाई और पुनर्वृद्धि कराती हैं।"),
   L(470,340,"New shoot from a node","ग्रंथि से नई शाखा","After tip removal, buds at nodes can produce new lateral shoots.","शीर्ष कटने के बाद ग्रंथियों की कलिकाएँ नई पार्श्व शाखाएँ बना सकती हैं।"),
   L(1010,360,"Mown grass blade above the cut","कटे घास-पत्त का ऊपरी भाग","Mowing removes exposed blade tips while leaving basal growth regions behind.","घास काटने से ऊपरी सिरे हटते हैं, पर आधार के वृद्धि-भाग सुरक्षित रहते हैं।"),
   L(930,470,"Regenerating basal shoot","आधार से पुनः बढ़ती पत्र-शाखा","Fresh blades elongate from surviving intercalary meristems near the plant base.","पौधे के आधार के सुरक्षित अंतर्वेशी विभज्योतकों से नई पत्तियाँ बढ़ती हैं।")],
  "study":S("Intercalary meristem is meristematic tissue retained near the base of an internode, commonly just above a node. Its cells continue dividing after nearby cells have matured, so internodes lengthen and cut or grazed grass can regrow from its base. The cutaway stem also shows how nodes bear leaves and lateral shoots: removing an apical tip can release node buds to make a hedge bushy. Regrowth therefore depends on which meristem remains after cutting, not on the severed tip growing back by itself.","अंतर्वेशी विभज्योतक अंतर्ग्रंथि के आधार के निकट, प्रायः ग्रंथि के ठीक ऊपर बचा रहने वाला विभज्योतकी ऊतक है। पास की कोशिकाओं के परिपक्व होने के बाद भी इसकी कोशिकाएँ विभाजित होती हैं, जिससे अंतर्ग्रंथि लंबा होता है और कटी या चरी घास आधार से फिर उगती है। तने की काट में ग्रंथियों पर पत्तियाँ और पार्श्व शाखाएँ भी दिखती हैं; शीर्ष हटने से ग्रंथि-कलिकाएँ झाड़ी को गुछेदार बनाती हैं। पुनर्वृद्धि इस पर निर्भर है कि कटने के बाद कौन-सा विभज्योतक शेष बचा है।")},
 "differentiation": {
  "labels":[
   L(115,410,"Protective root cap","सुरक्षात्मक मूलाग्र-टोपी","The root cap protects the delicate dividing zone as the tip pushes through soil.","मिट्टी में आगे बढ़ते समय मूलाग्र-टोपी कोमल विभाजन क्षेत्र की रक्षा करती है।"),
   L(285,385,"Small dividing meristematic cell","छोटी विभाजनशील विभज्योतकी कोशिका","Meristematic cells are small, tightly packed and thin-walled, with dense cytoplasm and a large nucleus.","विभज्योतकी कोशिकाएँ छोटी, पास-पास और पतली भित्ति वाली होती हैं; साइटोप्लाज़्म सघन और केंद्रक बड़ा होता है।"),
   L(280,340,"Prominent nucleus, no large vacuole","प्रमुख केंद्रक, बड़ी रसधानी नहीं","Rapidly dividing cells generally lack the large central vacuole typical of mature storage cells.","शीघ्र विभाजन वाली कोशिकाओं में सामान्यतः परिपक्व संग्रहण कोशिकाओं जैसी बड़ी केंद्रीय रसधानी नहीं होती।"),
   L(565,350,"Cell elongation and vacuole growth","कोशिका-दीर्घीकरण और रसधानी-वृद्धि","Newly formed cells enlarge and develop vacuoles as they stop rapid division and change structure.","नई कोशिकाओं के विभाजन धीमा होने पर वे बड़ी होती हैं और रसधानी बनाते हुए संरचना बदलती हैं।"),
   L(1045,345,"Differentiated xylem vessel","विभेदित जाइलम वाहिका","Specialised hollow, reinforced vessels differentiate inside the vascular cylinder for water conduction.","संवहन-खंड में जल-संवहन के लिए विशिष्ट खोखली और मजबूत भित्ति वाली वाहिकाएँ विभेदित होती हैं।"),
   L(920,560,"Living permanent ground tissue","जीवित स्थायी भूतल ऊतक","Vacuolated living cells form permanent ground tissue for storage, photosynthesis or support.","रसधानी-युक्त जीवित कोशिकाएँ संग्रहण, प्रकाश-संश्लेषण या सहारे का स्थायी भूतल ऊतक बनाती हैं।"),
   L(1270,175,"Root hair in the maturation zone","परिपक्वता क्षेत्र का मूलरोम","An epidermal cell differentiates a long projection that increases absorptive surface area.","बाह्यत्वचा की कोशिका लंबा विस्तार बनाकर जल-अवशोषण का पृष्ठ-क्षेत्र बढ़ाती है।")],
  "study":S("Differentiation is the structural and functional specialisation of cells produced by a meristem. The continuous root model begins with a protective cap and small, densely cytoplasmic apical cells with large nuclei and no large vacuoles. Daughter cells left behind elongate, enlarge their vacuoles and acquire distinct wall and organelle features. In the maturation region they form permanent ground and vascular tissues, while selected epidermal cells extend root hairs. Permanent tissue is therefore a differentiated state, not a synonym for dead tissue: ground cells can remain alive while xylem vessels lose living contents.","विभेदन विभज्योतक से बनी कोशिकाओं का संरचना और कार्य के अनुसार विशिष्टीकरण है। सतत मूल-प्रतिरूप में सुरक्षात्मक टोपी और छोटी, सघन साइटोप्लाज़्म वाली शीर्षस्थ कोशिकाएँ हैं, जिनमें बड़ा केंद्रक तथा बड़ी रसधानी नहीं होती। पीछे रहने वाली नई कोशिकाएँ लंबी होती हैं, रसधानी बढ़ाती हैं और भित्ति तथा अंगकों में विशिष्ट परिवर्तन करती हैं। परिपक्वता भाग में वे स्थायी भूतल और संवहन ऊतक बनाती हैं तथा चुनी बाह्यत्वचा-कोशिकाएँ मूलरोम निकालती हैं। स्थायी ऊतक का अर्थ मृत ऊतक नहीं है; भूतल कोशिकाएँ जीवित रह सकती हैं।")},
 "epidermis": {
  "labels":[
   L(250,205,"Waxy water-resistant cuticle","मोमयुक्त जलरोधी क्यूटिकल","Cutin forms a surface coating that limits evaporation from aerial plant parts.","क्यूटिन की सतही परत वायवीय भागों से जल-वाष्पीकरण घटाती है।"),
   L(235,340,"Single-layered leaf epidermis","एकल-स्तरीय पर्ण बाह्यत्वचा","Closely fitted epidermal cells create a continuous protective outer sheet.","पास-पास जुड़ी बाह्यत्वचा-कोशिकाएँ सतत सुरक्षात्मक बाहरी परत बनाती हैं।"),
   L(390,250,"Pair of kidney-shaped guard cells","गुर्दे-आकारी रक्षी कोशिकाओं का युग्म","Two guard cells change turgor to regulate the size of a stomatal pore.","दो रक्षी कोशिकाएँ तनाव बदलकर वातरंध्र के छिद्र का आकार नियंत्रित करती हैं।"),
   L(430,280,"Open stomatal pore","खुला वातरंध्र-छिद्र","The pore permits carbon dioxide, oxygen and water vapour exchange.","यह छिद्र कार्बन डाइऑक्साइड, ऑक्सीजन और जल-वाष्प के विनिमय की अनुमति देता है।"),
   L(445,135,"Water vapour leaving by transpiration","वाष्पोत्सर्जन से निकलता जल-वाष्प","Evaporation through stomata contributes to the upward transpiration pull.","वातरंध्रों से वाष्पीकरण ऊपर की ओर लगने वाले वाष्पोत्सर्जन-खिंचाव में योगदान देता है।"),
   L(925,410,"Root epidermal layer","मूल की बाह्यत्वचा-परत","The outermost root layer contacts soil water and mineral solutions.","मूल की सबसे बाहरी परत मिट्टी के जल और खनिज-विलयन के संपर्क में रहती है।"),
   L(795,390,"Long absorptive root hair","लंबा जल-अवशोषी मूलरोम","A slender epidermal extension greatly enlarges contact with water films between soil particles.","बाह्यत्वचा का पतला विस्तार मिट्टी-कणों के बीच जल-परतों के संपर्क-क्षेत्र को बहुत बढ़ा देता है।")],
  "study":S("Epidermis is the outer protective tissue of plant organs, usually one tightly packed cell layer thick. On the leaf, a waxy cuticle restricts water loss while specialised pairs of guard cells surround stomatal pores for gas exchange and transpiration. Beneath the surface, photosynthetic mesophyll is protected without sealing the leaf completely. On the root, the epidermis lacks a heavy waterproof cuticle where absorption occurs; long root hairs extend between soil particles to absorb water and dissolved minerals. One tissue therefore modifies its surface specialisations according to organ and habitat.","बाह्यत्वचा पादप-अंगों का बाहरी सुरक्षात्मक ऊतक है, जो सामान्यतः पास-पास जुड़ी कोशिकाओं की एक परत होता है। पत्ती पर मोमयुक्त क्यूटिकल जल-हानि घटाता है और रक्षी-कोशिका युग्मों के बीच वातरंध्र गैस-विनिमय तथा वाष्पोत्सर्जन कराते हैं। सतह के नीचे का प्रकाश-संश्लेषी मध्योतक सुरक्षित रहता है, पर पत्ती पूरी तरह सील नहीं होती। मूल के अवशोषी भाग में भारी जलरोधी क्यूटिकल नहीं होता; लंबे मूलरोम मिट्टी-कणों के बीच जल और खनिज अवशोषित करते हैं।")},
 "animal_epithelium": {
  "labels":[
   L(440,218,"Dense apical microvilli","शीर्षीय सूक्ष्मरोम-पंक्ति","Closely packed apical projections enlarge the absorptive surface of intestinal columnar cells.","आंत की स्तंभाकार कोशिकाओं के शीर्ष पर स्थित घने सूक्ष्मरोम अवशोषण-पृष्ठ को बहुत बढ़ा देते हैं।"),
   L(680,300,"Apical tight junction","शीर्षीय सघन संधि","Junctional complexes seal neighbouring cells near their apical ends and help maintain tissue polarity.","शीर्ष के पास संधि-संकुल पास की कोशिकाओं को सील करके ऊतक की ध्रुवीयता बनाए रखते हैं।"),
   L(392,365,"Mucus-secreting goblet cell","श्लेष्मा-स्रावी प्याला कोशिका","Specialised goblet cells release mucus that lubricates and protects the epithelial surface.","विशिष्ट प्याला कोशिकाएँ श्लेष्मा छोड़ती हैं जो उपकला-सतह को चिकनाई और सुरक्षा देता है।"),
   L(520,455,"Basally placed nucleus","आधार की ओर स्थित केंद्रक","The elongated nucleus lies toward the basal end of this polarised columnar epithelial cell.","ध्रुवीकृत स्तंभाकार उपकला-कोशिका का लंबा केंद्रक उसके आधारीय सिरे की ओर रहता है।"),
   L(880,548,"Delicate basement membrane","सूक्ष्म आधार-झिल्ली","A thin non-cellular basement membrane anchors the epithelial sheet to underlying connective tissue.","पतली अकोशिकीय आधार-झिल्ली उपकला-परत को नीचे के संयोजी ऊतक से जोड़कर टिकाए रखती है।"),
   L(760,644,"Capillary in connective tissue","संयोजी ऊतक की रक्त-केशिका","Epithelium lacks blood vessels; dissolved nutrients diffuse from nearby capillaries across the basement membrane.","उपकला में रक्त-वाहिकाएँ नहीं होतीं; पोषक तत्व पास की केशिकाओं से आधार-झिल्ली पार करके विसरित होते हैं।")],
  "study":S("This dark-field section shows one specialised animal epithelium in structural context rather than a white-background textbook trace. Tall columnar cells pack into a continuous polar sheet with almost no intercellular space. Their apical microvilli expand absorptive area, goblet cells secrete protective mucus, and apical junctions join neighbouring cells. Elongated nuclei lie toward the basal ends. Every cell rests on a thin basement membrane above vascular connective tissue. Epithelial tissue itself is avascular, so oxygen and nutrients diffuse from capillaries below. Other organs modify this basic plan into flat exchange layers, many-layered protective linings, glands or sensory epithelia.","यह गहरे पृष्ठभूमि वाला अनुभाग एक विशिष्ट जन्तु उपकला को उसके संरचनात्मक संदर्भ में दिखाता है। लंबी स्तंभाकार कोशिकाएँ लगभग बिना अंतराकोशिकीय स्थान के सतत ध्रुवीय परत बनाती हैं। शीर्षीय सूक्ष्मरोम अवशोषण-क्षेत्र बढ़ाते हैं, प्याला कोशिकाएँ सुरक्षात्मक श्लेष्मा बनाती हैं और शीर्षीय संधियाँ कोशिकाओं को जोड़ती हैं। लंबे केंद्रक आधारीय सिरे की ओर होते हैं। सभी कोशिकाएँ संवहनी संयोजी ऊतक के ऊपर पतली आधार-झिल्ली पर टिकी हैं। उपकला स्वयं अवाहिकीय होती है, इसलिए ऑक्सीजन और पोषक नीचे की केशिकाओं से विसरित होते हैं। अन्य अंगों में यही योजना चपटी विनिमय परत, बहुस्तरीय आस्तर, ग्रंथि या संवेदी उपकला बनती है।")},
 "epithelial_types": {
  "labels":[],
  "study":S("This printed five-panel key matches epithelial cell arrangement to function. Simple squamous epithelium forms a very short diffusion path for exchange in lungs and blood vessels. Stratified squamous epithelium stacks many cell layers to resist friction and entry of microbes. Glandular cuboidal or columnar cells manufacture and release secretions. Sensory epithelium places receptor cells and their nerve connections near incoming stimuli. Absorptive columnar epithelium adds a dense microvillus border to increase intestinal surface area. All panels show closely joined cells resting on a delicate basement membrane with very little intercellular space.","मुद्रित पाँच-भागीय कुंजी उपकला-संरचना को कार्य से जोड़ती है। एकल चपटी उपकला फेफड़ों और रक्त-वाहिकाओं में विनिमय के लिए अत्यंत छोटा विसरण-पथ देती है। स्तरित चपटी उपकला की अनेक परतें घर्षण और सूक्ष्मजीवों के प्रवेश का प्रतिरोध करती हैं। ग्रंथिल घनाकार या स्तंभाकार कोशिकाएँ स्राव बनाकर मुक्त करती हैं। संवेदी उपकला में ग्राही कोशिकाएँ और तंत्रिका-संबंध उद्दीपनों के निकट होते हैं। अवशोषी स्तंभाकार उपकला का सूक्ष्मरोम-किनारा आंत का पृष्ठ-क्षेत्र बढ़ाता है। सभी में कोशिकाएँ पास-पास होकर पतली आधार-झिल्ली पर टिकी हैं।")},
 "bone_cartilage": {
  "labels":[
   L(205,215,"Mineral-hardened bone matrix","खनिज-कठोरित अस्थि मूलद्रव्य","Calcium and phosphorus salts embedded in matrix make bone solid and rigid.","मूलद्रव्य में जमे कैल्शियम और फॉस्फोरस लवण अस्थि को ठोस और कठोर बनाते हैं।"),
   L(270,285,"Central canal of an osteon","अस्थि-इकाई की केंद्रीय नाल","Concentric mineralised lamellae surround a canal carrying small blood vessels and nerves.","केंद्रीय नाल जिसमें छोटी रक्त-वाहिकाएँ और तंत्रिकाएँ हैं, के चारों ओर संकेंद्रित कठोर परतें होती हैं।"),
   L(390,430,"Osteocyte inside a lacuna","कोटरिका में स्थित अस्थि-कोशिका","Living bone cells occupy tiny spaces and maintain the surrounding matrix.","जीवित अस्थि-कोशिकाएँ छोटे रिक्त स्थानों में रहकर आसपास के मूलद्रव्य का रखरखाव करती हैं।"),
   L(300,370,"Fine canaliculi between cells","कोशिकाओं को जोड़ती सूक्ष्म नालिकाएँ","Tiny channels connect lacunae so bone cells can exchange nutrients and signals.","सूक्ष्म नालिकाएँ कोटरिकाओं को जोड़कर पोषक तत्वों और संकेतों का आदान-प्रदान कराती हैं।"),
   L(1110,410,"Soft hydrated cartilage matrix","मृदु जलयुक्त उपास्थि मूलद्रव्य","A firm but flexible gel-like matrix cushions and supports without mineral rigidity.","दृढ़ किंतु लचीला जेली-सा मूलद्रव्य बिना खनिज-कठोरता के सहारा और गद्दीदार सुरक्षा देता है।"),
   L(1010,245,"Chondrocyte in cartilage lacuna","उपास्थि-कोटरिका की कोशिका","Cartilage cells sit in lacunae, sometimes in small isogenous groups after division.","उपास्थि-कोशिकाएँ कोटरिकाओं में रहती हैं और विभाजन के बाद कभी-कभी छोटे समूह बनाती हैं।"),
   L(1000,160,"Smooth protective surface","चिकनी सुरक्षात्मक सतह","A smooth cartilage surface reduces friction where it covers articulating bone ends.","संधि पर अस्थि-सिरों को ढकने वाली चिकनी उपास्थि घर्षण कम करती है।")],
  "study":S("Bone and cartilage are supportive connective tissues whose cells live in lacunae but secrete very different matrices. Compact bone contains calcium- and phosphorus-hardened lamellae arranged around vascular canals; fine canaliculi link osteocytes through the rigid material. Hyaline cartilage instead has a smooth, hydrated, flexible matrix around chondrocytes, without the dense osteon system of bone. These material differences explain their functions: bone supplies strong leverage and protection, whereas cartilage provides resilient support, shapes flexible structures such as the ear and nose, and forms low-friction cushioning surfaces at joints.","अस्थि और उपास्थि सहारा देने वाले संयोजी ऊतक हैं; दोनों की कोशिकाएँ कोटरिकाओं में रहती हैं पर अलग मूलद्रव्य बनाती हैं। संघन अस्थि में रक्त-वाहिका नालों के चारों ओर कैल्शियम और फॉस्फोरस से कठोर परतें होती हैं तथा सूक्ष्म नालिकाएँ अस्थि-कोशिकाओं को जोड़ती हैं। कांच-उपास्थि में कोशिकाओं के चारों ओर चिकना, जलयुक्त और लचीला मूलद्रव्य होता है। इसीलिए अस्थि मजबूत उत्तोलन और सुरक्षा देती है, जबकि उपास्थि लचीला सहारा, कान-नाक का आकार और संधियों पर कम-घर्षण गद्दीदार सतह देती है।")},
 "achilles_tendon_ligament": {
  "labels":[
   L(440,190,"Calf muscle belly","पिंडली की पेशी-उदर","Calf muscle contraction generates the pulling force used to lift the heel.","पिंडली की पेशी के संकुचन से एड़ी उठाने के लिए आवश्यक खिंचाव बनता है।"),
   L(510,455,"Achilles tendon: muscle to bone","अकिलीज पार्श्विका: पेशी से अस्थि","This thick collagen-rich tendon transmits calf-muscle force to the calcaneus.","कोलेजन-युक्त मोटी पार्श्विका पिंडली-पेशी का बल एड़ी की अस्थि तक पहुँचाती है।"),
   L(535,500,"Parallel collagen fascicles","समांतर कोलेजन-रेशा-पुंज","Aligned collagen bundles give a tendon high tensile strength along the pull direction.","एक ही दिशा में व्यवस्थित कोलेजन-पुंज खिंचाव की दिशा में पार्श्विका को अत्यंत मजबूत बनाते हैं।"),
   L(690,640,"Calcaneal tendon insertion","एड़ी-अस्थि पर पार्श्विका-संलग्नता","The Achilles tendon anchors firmly into the heel bone so contraction can move the foot.","अकिलीज पार्श्विका एड़ी की अस्थि में मजबूती से जुड़कर संकुचन को पैर की गति में बदलती है।"),
   L(790,530,"Ankle ligament: bone to bone","टखने की स्नायुबंधनी: अस्थि से अस्थि","Collateral ankle ligaments connect neighbouring bones and limit destabilising movement.","टखने की स्नायुबंधनियाँ पास की अस्थियों को जोड़ती हैं और अस्थिर करने वाली गति को सीमित करती हैं।"),
   L(680,475,"Smooth joint contact at the ankle","टखने की चिकनी संधि-सतह","Articular cartilage allows the aligned ankle bones to move with low friction.","संधि-उपास्थि व्यवस्थित टखने की अस्थियों को कम घर्षण से चलने देती है।")],
  "study":S("One ankle dissection view separates two connective-tissue attachments that are often confused. Coral calf fibres narrow into the pale, longitudinally striated Achilles tendon, which crosses the back of the ankle and inserts into the calcaneus: the connection is muscle to bone. Cyan ligament bands instead run from the fibula or tibia to neighbouring ankle bones, holding the joint in alignment: their connection is bone to bone. Both contain dense collagen, but their endpoints and mechanical roles differ. Tendons transmit muscle force for movement; ligaments guide and stabilise that movement.","टखने के एक ही शारीरिक दृश्य में दो अक्सर भ्रमित होने वाले संयोजी-ऊतक जोड़ अलग दिखे हैं। पिंडली के मांसल रेशे पतले होकर रंगीन रेखायुक्त अकिलीज पार्श्विका बनाते हैं, जो एड़ी की अस्थि में जुड़ती है; यह जोड़ पेशी से अस्थि का है। नीली स्नायुबंधनियाँ पास की टखने-अस्थियों को एक-दूसरे से जोड़ती हैं; यह जोड़ अस्थि से अस्थि का है। दोनों में सघन कोलेजन होता है, पर सिरे और कार्य अलग हैं। पार्श्विका पेशी का बल गति के लिए पहुँचाती है, जबकि स्नायुबंधनी संधि को स्थिर रखती है।")},
 "cardiac_muscle": {
  "labels":[
   L(700,145,"Branched cardiac muscle cell","शाखित हृदय-पेशी कोशिका","Cardiac cells are cylindrical but branch to join neighbouring cells into one functional network.","हृदय-पेशी कोशिकाएँ बेलनाकार और शाखित होकर पास की कोशिकाओं से कार्यात्मक जाल बनाती हैं।"),
   L(300,220,"Single central nucleus","एकल केंद्रीय केंद्रक","A typical cardiac muscle cell has one centrally placed nucleus, unlike peripheral skeletal-fibre nuclei.","सामान्य हृदय-पेशी कोशिका में एक केंद्रीय केंद्रक होता है, जबकि कंकाल-रेशे के केंद्रक परिधीय होते हैं।"),
   L(240,430,"Faint repeating striations","हल्की दोहराई अनुप्रस्थ धारियाँ","Actin and myosin sarcomeres produce striations, so cardiac muscle is striated but involuntary.","एक्टिन और मायोसिन सार्कोमियर धारियाँ बनाते हैं, इसलिए हृदय-पेशी धारीदार होते हुए भी अनैच्छिक है।"),
   L(500,430,"Step-like intercalated disc","सीढ़ीनुमा अंतर्वर्ती चकती","Intercalated discs bind cell ends and carry low-resistance junctions that spread excitation rapidly.","अंतर्वर्ती चकतियाँ कोशिका-सिरों को जोड़ती हैं और आवेग शीघ्र फैलाने वाले निम्न-प्रतिरोध संधन रखती हैं।"),
   L(1050,170,"End-to-end cellular junction","सिरे-से-सिरा कोशिका-संधन","Electrical coupling lets connected cells contract almost together as a functional syncytium.","विद्युत-युग्मन से जुड़ी कोशिकाएँ लगभग एक साथ संकुचित होती हैं।"),
   L(690,340,"Branch point linking neighbouring cells","पास की कोशिकाओं को जोड़ता शाखा-बिंदु","Side branches let one cardiomyocyte connect with more than one neighbour, spreading contraction through the wall.","पार्श्व शाखाएँ एक हृदय-पेशी कोशिका को एक से अधिक पड़ोसी कोशिकाओं से जोड़कर संकुचन भित्ति में फैलने देती हैं।")],
  "study":S("Cardiac muscle combines striated contractile machinery with a branching, involuntary cellular network found only in the heart. Each cell is cylindrical, usually has one central nucleus and connects end to end through stepped intercalated discs. Branches link many cells, while specialised membrane junctions in the discs resist separation and allow electrical excitation to pass quickly from cell to cell. The myocardium can therefore contract in a coordinated wave during every heartbeat. Faint cross-striations reflect sarcomeres shared with skeletal muscle, but branching, central nuclei, intercalated discs and automatic rhythmic control distinguish cardiac tissue.","हृदय-पेशी धारीदार संकुचन-तंत्र को शाखित अनैच्छिक कोशिका-जाल से जोड़ती है और केवल हृदय में पाई जाती है। प्रत्येक कोशिका बेलनाकार, सामान्यतः एकल केंद्रीय केंद्रक वाली होती है तथा सीढ़ीनुमा अंतर्वर्ती चकतियों से जुड़ती है। शाखाएँ अनेक कोशिकाओं को मिलाती हैं और चकतियों के विशिष्ट झिल्ली-संधन कोशिकाओं को मजबूती से जोड़ते हुए विद्युत-आवेग शीघ्र पहुँचाते हैं। इससे हृदय-भित्ति हर धड़कन में समन्वित तरंग की तरह संकुचित होती है। हल्की धारियाँ सार्कोमियर दिखाती हैं, पर शाखाएँ, केंद्रीय केंद्रक और चकतियाँ इसे कंकाल-पेशी से अलग करती हैं।")},
 "shoulder_ball_socket": {
  "labels":[
   L(765,335,"Rounded humeral head — the ball","गोल ऊर्ध्वबाहु-अस्थि शीर्ष — गोल भाग","The nearly spherical upper end of the humerus rotates within the shoulder socket.","ऊर्ध्वबाहु-अस्थि का लगभग गोल ऊपरी सिरा कंधे के खोखले भाग में घूमता है।"),
   L(635,335,"Shallow glenoid cavity — the socket","उथला ग्लीनॉइड खोह — कप जैसा भाग","The scapula's shallow socket permits wide mobility but offers less bony enclosure than the hip.","कंधे-अस्थि का उथला खोह अधिक गति देता है, किंतु कूल्हे की तुलना में अस्थि-आवरण कम देता है।"),
   L(695,285,"Low-friction articular cartilage","कम-घर्षण संधि-उपास्थि","Smooth cartilage covers the humeral head and glenoid contact surface.","चिकनी उपास्थि ऊर्ध्वबाहु-शीर्ष और ग्लीनॉइड स्पर्श-सतह को ढकती है।"),
   L(650,420,"Deepening glenoid labrum","खोह को गहरा करती लैब्रम-किनारी","A fibrocartilage rim slightly deepens the shallow cavity and improves joint fit.","तंतुमय उपास्थि की किनारी उथले खोह को कुछ गहरा करके संधि का मेल सुधारती है।"),
   L(850,390,"Flexible capsule and ligaments","लचीला संधि-आवरण और स्नायुबंधनियाँ","The capsule and reinforcing ligaments stabilise the joint without preventing multi-directional motion.","संधि-आवरण और स्नायुबंधनियाँ बहु-दिशा गति रोके बिना संधि को स्थिर रखते हैं।"),
   L(520,145,"Clavicle of the shoulder girdle","कंधे-पिंजर की हंसली अस्थि","The clavicle and scapula form the shoulder girdle linking the arm to the axial skeleton.","हंसली और कंधे-अस्थि कंधे-पिंजर बनाकर भुजा को अक्षीय कंकाल से जोड़ते हैं।")],
  "study":S("The shoulder is a ball-and-socket joint built for an exceptionally wide range of arm movement. The spherical head of the humerus forms the ball, while the glenoid cavity of the scapula forms a relatively shallow socket. Articular cartilage reduces friction, and a fibrocartilage labrum plus the capsule, ligaments and surrounding muscles maintain alignment during flexion, abduction and rotation. A shallow bony cup sacrifices some enclosure for mobility; this differs from the hip's deep acetabulum, which encloses the femoral head more strongly for weight-bearing stability. Both share the ball-and-socket principle, tuned to different demands.","कंधा भुजा को बहुत अधिक गति देने वाली गोल-और-खोह संधि है। ऊर्ध्वबाहु-अस्थि का गोल शीर्ष गेंद जैसा भाग है और कंधे-अस्थि का ग्लीनॉइड खोह अपेक्षाकृत उथला कप है। संधि-उपास्थि घर्षण घटाती है तथा लैब्रम, आवरण, स्नायुबंधनियाँ और पेशियाँ घुमाव के दौरान संरेखण बनाए रखती हैं। उथला कप अस्थि-आवरण घटाकर गतिशीलता बढ़ाता है; कूल्हे का गहरा एसीटाबुलम भार सहते हुए अधिक स्थिरता देता है। दोनों में गोल-और-खोह सिद्धांत एक है, पर उनकी संरचना अलग जरूरतों के अनुरूप है।")},
 "pivot_atlas_axis": {
  "labels":[
   L(875,320,"Ring-shaped atlas (first cervical vertebra)","वलयाकार एटलस — प्रथम ग्रीवा-कशेरुका","The atlas forms a bony ring that supports the skull and surrounds the dens of the axis.","एटलस अस्थि-वलय बनाकर खोपड़ी को सहारा देता है और द्वितीय कशेरुका के दंश को घेरता है।"),
   L(690,250,"Odontoid dens — the vertical pivot","दंश — ऊर्ध्वाधर धुरी-स्तंभ","The dens projects upward from the axis and acts as the post around which the atlas and skull rotate.","दंश द्वितीय कशेरुका से ऊपर उठकर वह स्तंभ बनता है जिसके चारों ओर एटलस और खोपड़ी घूमते हैं।"),
   L(620,355,"Transverse ligament holding the dens","दंश को स्थिर रखती अनुप्रस्थ स्नायुबंधनी","This strong band holds the dens against the anterior arch while preserving rotation and protecting the cord.","मजबूत पट्टी दंश को अग्र-चाप से जोड़े रखती है; घुमाव बना रहता है और तंत्रिका-रज्जु सुरक्षित रहता है।"),
   L(690,520,"Axis body below the joint","संधि के नीचे द्वितीय कशेरुका-काय","The second cervical vertebra provides the dens and transfers head loads down the vertebral column.","द्वितीय ग्रीवा-कशेरुका दंश बनाती है और सिर का भार नीचे कशेरुकदंड तक पहुँचाती है।"),
   L(690,515,"Protected vertebral canal","सुरक्षित कशेरुक-नाल","The aligned bony rings preserve a passage for the delicate spinal cord during gentle rotation.","सुसंरेखित अस्थि-वलय सौम्य घुमाव के दौरान भी कोमल सुषुम्ना-रज्जु के लिए मार्ग सुरक्षित रखते हैं।"),
   L(690,105,"Skull base turning with the atlas","एटलस के साथ घूमती खोपड़ी-पेंदी","When the atlas and attached skull turn around the dens, the head rotates left or right as in saying no.","जब एटलस और जुड़ी खोपड़ी दंश के चारों ओर घूमते हैं, तब ना कहने जैसी बाएँ-दाएँ गति होती है।")],
  "study":S("The neck pivot is shown at its actual atlanto-axial level rather than as a generic door hinge. The first cervical vertebra, the atlas, is a ring supporting the skull. The second vertebra, the axis, sends a vertical odontoid process called the dens up into that ring. A transverse ligament secures the dens against the front arch while leaving a smooth rotational bearing; the vertebral canal remains aligned behind it. Rotation of the atlas together with the skull around this post turns the head from side to side. Nodding and sideways tilting involve additional joints and are not the same movement.","ग्रीवा की धुरी-संधि को सामान्य कब्जे के बजाय उसके वास्तविक एटलस-एक्सिस स्तर पर दिखाया गया है। पहली ग्रीवा-कशेरुका एटलस खोपड़ी का सहारा देने वाला वलय है। दूसरी कशेरुका एक्सिस से ऊपर उठा दंश उस वलय में आता है। अनुप्रस्थ स्नायुबंधनी दंश को अग्र-चाप से स्थिर जोड़े रखती है और घूमने देती है; पीछे कशेरुक-नाल सुरक्षित रहती है। खोपड़ी सहित एटलस का इस स्तंभ के चारों ओर घूमना सिर को बाएँ-दाएँ मोड़ता है। आगे झुकना और कंधे की ओर झुकना अन्य संधियों की भिन्न गतियाँ हैं।")},
 "spine_ribcage": {
  "labels":[
   L(695,236,"Stacked thoracic vertebrae","क्रमित वक्षीय कशेरुकाएँ","Separate vertebrae bear load while allowing limited movement between levels.","अलग कशेरुकाएँ भार सहती हैं और स्तरों के बीच सीमित गति की अनुमति देती हैं।"),
   L(695,257,"Flexible intervertebral disc","लचीली अंतःकशेरुक चकती","Fibrocartilage discs cushion compression and allow safe bending between adjacent vertebrae.","तंतुमय उपास्थि की चकतियाँ दबाव की गद्दी बनती हैं और पास की कशेरुकाओं के बीच सुरक्षित मोड़ देती हैं।"),
   L(696,340,"Spinal cord within the vertebral canal","कशेरुक-नाल में सुषुम्ना-रज्जु","Aligned vertebral arches surround and protect the spinal cord behind the bodies.","सुसंरेखित कशेरुक-चाप काय के पीछे कोमल सुषुम्ना-रज्जु को घेरकर सुरक्षित रखते हैं।"),
   L(445,310,"Curved rib pair attached behind","पीछे कशेरुका से जुड़ी वक्र पसली","A rib articulates with the thoracic vertebral region and curves around the chest cavity.","पसली वक्षीय कशेरुका-भाग से जुड़कर वक्ष-गुहा के चारों ओर वक्र बनाती है।"),
   L(555,395,"Flexible costal cartilage","लचीली पसली-उपास्थि","Hyaline cartilage connects anterior ribs toward the sternum and permits breathing movements.","कांच-उपास्थि अग्र पसलियों को ह्रदयास्थि से जोड़ती है और श्वास-गति देती है।"),
   L(692,350,"Protective sternum in front","आगे सुरक्षात्मक ह्रदयास्थि","The breastbone anchors costal cartilages and shields the front of the chest.","वक्ष-अस्थि पसली-उपास्थियों को आधार देकर छाती के अग्र भाग की रक्षा करती है।"),
   L(525,592,"Shorter floating rib end","छोटी प्लवमान पसली का सिरा","The eleventh and twelfth rib pairs end freely in the body wall rather than joining the sternum.","ग्यारहवीं और बारहवीं पसली-जोड़ी ह्रदयास्थि से न जुड़कर शरीर-भित्ति में मुक्त समाप्त होती हैं।"),
   L(800,400,"Shielded heart and lung region","सुरक्षित हृदय और फेफड़ा-क्षेत्र","The bony-cartilaginous cage surrounds vital thoracic organs without preventing respiration.","अस्थि-उपास्थि पिंजर महत्वपूर्ण वक्षीय अंगों को घेरता है, पर श्वसन को नहीं रोकता।")],
  "study":S("The thoracic framework combines flexibility with protection. Twelve thoracic vertebral levels support the posterior rib attachments, while intervertebral fibrocartilage discs cushion loads and permit controlled trunk movement. Twelve pairs of ribs curve forward; the upper seven connect by costal cartilage to the sternum, the next three join that cartilage indirectly, and the final two remain floating anteriorly. Elastic costal cartilage lets the cage expand and recoil during breathing. Behind the rib cage, the vertebral canal protects the spinal cord; inside it, the heart and lungs receive mechanical protection while retaining the movement required for circulation and ventilation.","वक्षीय ढाँचा लचीलेपन और सुरक्षा को जोड़ता है। बारह वक्षीय कशेरुका-स्तर पीछे पसलियों का आधार हैं और अंतःकशेरुक उपास्थि-चकतियाँ भार की गद्दी तथा नियंत्रित मोड़ देती हैं। बारह पसली-जोड़ियाँ आगे मुड़ती हैं; ऊपरी सात उपास्थि द्वारा ह्रदयास्थि से, अगली तीन अप्रत्यक्ष रूप से जुड़ती हैं और अंतिम दो आगे प्लवमान रहती हैं। लचीली उपास्थि श्वास में पिंजर को फैलने देती है। पीछे कशेरुक-नाल सुषुम्ना-रज्जु को और भीतर पिंजर हृदय तथा फेफड़ों को सुरक्षित रखता है।")},
 "bone_marrow_stem_cells": {
  "labels":[
   L(155,355,"Dense compact bone wall","संघन अस्थि-भित्ति","The hard outer cortex provides mechanical strength around the marrow space.","कठोर बाहरी परत मज्जा-गुहा के चारों ओर यांत्रिक मजबूती देती है।"),
   L(240,365,"Living red bone marrow","जीवित लाल अस्थि-मज्जा","Red marrow contains blood-forming cells supported by a rich tissue microenvironment.","लाल मज्जा में समृद्ध सूक्ष्म-वातावरण के भीतर रक्त-निर्माण करने वाली कोशिकाएँ होती हैं।"),
   L(650,380,"Blood-forming stem cell","रक्त-निर्माण करने वाली स्टेम कोशिका","A haematopoietic stem cell can self-renew and produce precursors of several blood lineages.","रक्तजनन स्टेम कोशिका स्वयं की संख्या बनाए रख सकती है और कई रक्त-वंशों की पूर्ववर्ती कोशिकाएँ बना सकती है।"),
   L(705,245,"Self-renewing daughter cell","स्व-नवीनीकरण करती संतति कोशिका","Some divisions retain stem-cell capacity so blood formation can continue throughout life.","कुछ विभाजन स्टेम-क्षमता बनाए रखते हैं, जिससे जीवन भर रक्त-निर्माण जारी रह सकता है।"),
   L(1120,145,"Red blood cell lineage","लाल रक्त-कोशिका वंश","Specialised precursors lose their nuclei and become haemoglobin-rich oxygen carriers.","विशिष्ट पूर्ववर्ती कोशिकाएँ केंद्रक खोकर हीमोग्लोबिन-युक्त ऑक्सीजन-वाहक बनती हैं।"),
   L(1160,380,"White blood cell lineage","श्वेत रक्त-कोशिका वंश","Other regulated branches produce nucleated defence cells of several immune types.","अन्य नियंत्रित शाखाएँ केंद्रकयुक्त रक्षा-कोशिकाओं के विभिन्न प्रतिरक्षा प्रकार बनाती हैं।"),
   L(1160,580,"Platelet-producing lineage","प्लेटलेट बनाने वाला वंश","Marrow megakaryocytes release small anucleate platelet fragments that support clotting.","मज्जा की विशालकाय कोशिकाएँ छोटे बिना-केंद्रक प्लेटलेट-खंड मुक्त करती हैं जो थक्का बनाने में सहायता करते हैं।")],
  "study":S("Bone marrow is living tissue protected inside bone, not an inert filler. Haematopoietic stem cells within red marrow divide in two complementary ways: self-renewal preserves the stem-cell pool, while differentiation generates restricted progenitors for red cells, multiple white-cell types and platelet-producing cells. Mature red blood cells and platelets lack nuclei, whereas white blood cells retain them and serve immune defence. This is multipotent blood-lineage potency, not the whole-organism totipotency of a cultured carrot cell. Clinically collected suitable donor stem cells can rebuild blood formation after specialist transplant treatment, but suitability and risk are medical decisions.","अस्थि-मज्जा अस्थि के भीतर सुरक्षित जीवित ऊतक है, निष्क्रिय भराव नहीं। लाल मज्जा की रक्तजनन स्टेम कोशिकाएँ दो तरह से विभाजित होती हैं: स्व-नवीनीकरण से स्टेम-कोशिका भंडार बना रहता है और विभेदन से लाल कोशिकाओं, कई श्वेत-कोशिका प्रकारों तथा प्लेटलेट बनाने वाली कोशिकाओं के पूर्ववर्ती बनते हैं। परिपक्व लाल कोशिकाओं और प्लेटलेट में केंद्रक नहीं होता, जबकि श्वेत कोशिकाओं में रहता है। यह सीमित रक्त-वंश बहुक्षमता है, गाजर-कोशिका जैसी पूर्ण-पादप पूर्णक्षमता नहीं। उपयुक्त दाता कोशिकाएँ विशेषज्ञ प्रत्यारोपण के बाद रक्त-निर्माण पुनः स्थापित कर सकती हैं।")},
 "carrot_totipotency": {
  "labels":[
   L(230,185,"Carrot root vascular phloem ring","गाजर-मूल का संवहन फ्लोएम वलय","Steward's classic work used mature living cells associated with carrot phloem tissue.","स्टीवर्ड के प्रसिद्ध प्रयोग में गाजर के फ्लोएम ऊतक से जुड़ी परिपक्व जीवित कोशिकाएँ ली गईं।"),
   L(535,260,"Isolated mature plant cell","पृथक की गई परिपक्व पादप कोशिका","A differentiated cell retains the complete genetic instruction set of the plant.","विभेदित कोशिका में भी पौधे के समस्त आनुवंशिक निर्देश सुरक्षित रहते हैं।"),
   L(680,500,"Controlled nutrient medium","नियंत्रित पोषक माध्यम","Simple nutrients and appropriately regulated growth substances support cultured cells.","सरल पोषक तत्व और नियंत्रित वृद्धि-पदार्थ संवर्धित कोशिकाओं का पोषण करते हैं।"),
   L(680,430,"Dedifferentiated dividing callus","पुनः विभाजनशील अविभेदित कैलस","Mature cells regain division and form an unspecialised cell mass before organ development.","परिपक्व कोशिकाएँ फिर विभाजन-क्षमता पाकर अंग-निर्माण से पहले अविशिष्ट कोशिका-समूह बनाती हैं।"),
   L(1100,255,"Redifferentiated leafy shoot","पुनर्विभेदित पर्णीय प्ररोह","Under suitable conditions, organised meristems establish a new shoot with leaves.","उपयुक्त दशाओं में संगठित विभज्योतक पत्तियों वाला नया प्ररोह बनाते हैं।"),
   L(1100,560,"Regenerated root system","पुनर्निर्मित मूल-तंत्र","New roots complete the young plantlet and allow it to function as a whole organism.","नई जड़ें पौधे को पूर्ण बनाकर उसे एक संपूर्ण जीव की तरह कार्य करने देती हैं।")],
  "study":S("Totipotency is demonstrated as a connected developmental pathway rather than by simply placing a carrot slice in water. Mature carrot phloem-associated cells retain the plant's genome. In a suitable sterile nutrient and hormonal environment they can dedifferentiate, resume division and produce an unorganised callus. Changed culture conditions then favour redifferentiation: organised shoot and root meristems arise and generate a complete plantlet. The regenerated plant therefore originates from somatic tissue rather than a zygote. Successful regeneration still depends on viable cells, sterile technique, aeration, nutrients and appropriate growth regulation; totipotency does not mean growth under every condition.","पूर्णक्षमता गाजर का टुकड़ा पानी में रखने से नहीं, बल्कि जुड़ी हुई विकास-प्रक्रिया से दिखाई जाती है। गाजर के फ्लोएम से जुड़ी परिपक्व कोशिकाओं में पौधे का समस्त जीनोम रहता है। उपयुक्त जीवाणुरहित पोषक और वृद्धि-नियामक वातावरण में वे पुनः विभाजन कर अविभेदित कैलस बना सकती हैं। बदली संवर्धन-दशाएँ फिर पुनर्विभेदन कराकर संगठित प्ररोह और मूल विभज्योतक बनाती हैं, जिससे पूरा पादप विकसित होता है। यह पौधा युग्मक के बजाय दैहिक ऊतक से बनता है, फिर भी सफलता के लिए जीवित कोशिकाएँ, वायु, पोषण और उचित वृद्धि-नियंत्रण आवश्यक हैं।")},
 "carrot_culture_conditions": {
  "labels":[],
  "study":S("The printed condition matrix reproduces the chapter's qualitative logic without inventing missing measurements. Row 1 combines light with no air on solid nutrient medium and reports reduced fresh weight. Row 2 combines light, air and liquid nutrient medium and reports a twenty-percent fresh-weight increase. Row 3 supplies air and liquid nutrients but withholds light, again reporting reduced fresh weight. Only Row 2 supplies the successful combined treatment in this comparison. Because Rows 1 and 3 are both labelled only reduced, their relative decrease cannot be ranked from the table alone. The result shows that cellular totipotency still requires appropriate environmental and nutritional support.","मुद्रित दशा-सारणी अनुपलब्ध माप न बनाते हुए अध्याय का गुणात्मक तर्क दिखाती है। पहली पंक्ति में प्रकाश है पर वायु नहीं और ठोस पोषक माध्यम पर ताज़ा भार घटता है। दूसरी पंक्ति में प्रकाश, वायु और द्रव पोषक माध्यम से ताज़ा भार बीस प्रतिशत बढ़ता है। तीसरी पंक्ति में वायु और द्रव पोषक हैं पर प्रकाश नहीं, और भार फिर घटता है। इस तुलना में केवल दूसरी पंक्ति का संयोजन सफल है। पहली और तीसरी दोनों में केवल कमी बताई गई है, इसलिए केवल सारणी से यह नहीं बताया जा सकता कि किसमें कमी अधिक थी।")},
 "crown_gall": {
  "labels":[
   L(320,555,"Tumour-like crown gall","ग्रंथि के पास फूलाव-जैसा क्राउन गॉल","A swollen gall forms near the stem base after infection disrupts normal control of division.","संक्रमण से विभाजन-नियंत्रण बिगड़ने पर तने के आधार के निकट सूजन जैसा गॉल बनता है।"),
   L(355,355,"Rapidly dividing gall tissue","तेज़ी से विभाजित गॉल ऊतक","Transformed plant cells proliferate abnormally and enlarge the tumour-like stem swelling.","रूपांतरित पादप कोशिकाएँ असामान्य रूप से बढ़कर तने पर फूलाव बढ़ाती हैं।"),
   L(845,270,"Rod-shaped Agrobacterium","दंडाकार एग्रोबैक्टीरियम","The soil bacterium approaches a wounded plant and transfers part of its plasmid DNA.","मिट्टी का जीवाणु घाव वाले पौधे के पास पहुँचकर अपने प्लाज़्मिड का एक भाग स्थानांतरित करता है।"),
   L(870,260,"Circular tumour-inducing plasmid","वृत्तीय ट्यूमर-कारक प्लाज़्मिड","The bacterial Ti plasmid carries the transferable DNA region used in natural genetic transformation.","जीवाणु का प्लाज़्मिड वह स्थानांतरणीय डीएनए खंड रखता है जो प्राकृतिक आनुवंशिक रूपांतरण कराता है।"),
   L(990,360,"Transferred T-DNA segment","स्थानांतरित टी-डीएनए खंड","A defined T-DNA segment moves from bacterium into the plant cell through a regulated transfer process.","निश्चित डीएनए खंड नियंत्रित प्रक्रिया से जीवाणु से पादप कोशिका में पहुँचता है।"),
   L(1100,500,"Plant-cell genome receiving DNA","डीएनए ग्रहण करता पादप-केंद्रक","Transferred DNA can integrate into a plant chromosome and alter gene expression in descendant cells.","स्थानांतरित डीएनए पादप गुणसूत्र में समाहित होकर संतति कोशिकाओं की जीन-अभिव्यक्ति बदल सकता है।")],
  "study":S("Crown gall connects a visible plant disease with natural genetic engineering. After Agrobacterium infects susceptible wounded tissue, a defined T-DNA region from its tumour-inducing plasmid is transferred into plant cells and can integrate into a plant chromosome. Altered growth regulation drives uncontrolled cell division and tumour-like galls on the stem or crown. The magnified chamber separates the rod-shaped bacterium, circular plasmid, transferred DNA segment and plant nucleus so the mechanism is not mistaken for a bacterium physically becoming a plant cell. Researchers later adapted disarmed versions of this transfer system to deliver useful genes for crop improvement and phytochemical production.","क्राउन गॉल पादप-रोग को प्राकृतिक आनुवंशिक अभियांत्रिकी से जोड़ता है। एग्रोबैक्टीरियम घाव वाले संवेदनशील ऊतक के संक्रमण के बाद अपने प्लाज़्मिड का निश्चित डीएनए खंड पादप कोशिका में पहुँचाता है, जो गुणसूत्र में समाहित हो सकता है। बदला वृद्धि-नियंत्रण असामान्य विभाजन और तने या ग्रंथि पर गॉल बनाता है। आवर्धित भाग में जीवाणु, वृत्तीय प्लाज़्मिड, स्थानांतरित खंड और पादप-केंद्रक अलग दिखे हैं। वैज्ञानिकों ने बाद में इसी स्थानांतरण-व्यवस्था के अहानिकारक रूपों से उपयोगी जीन पहुँचाकर बेहतर फसलें बनाईं।")},
 "onion_root_graph": {
  "labels":[],
  "study":S("The graph separates the two experimental treatments without inventing a learner's record. Both intact Jar A and tip-cut Jar B follow the same representative rise through Day three. After the planned tip removal, Jar B remains horizontal near one-point-eight centimetres: its measured remaining length stops increasing, which does not mean the root vanished or every remaining cell died. Jar A continues rising to about five-point-seven centimetres on Day seven because its apical meristem remains intact. The blank table beneath is deliberately empty for Days one to seven so students can enter their own measurements rather than copy illustrative values as observations.","आलेख दोनों प्रयोगिक स्थितियों को अलग करता है और विद्यार्थी का अभिलेख नहीं बनाता। तीसरे दिन तक जार क और जार ख का प्रतिनिधि उत्थान लगभग एक समान है। नियोजित मूलाग्र-काट के बाद जार ख की रेखा लगभग एक दशमलव आठ सेंटीमीटर पर समक्षैतिज रहती है; शेष लंबाई नहीं बढ़ती, पर मूल गायब नहीं होती और सारी कोशिकाएँ मर नहीं जातीं। जार क का अक्षुण्ण मूलाग्र-विभज्योतक सातवें दिन लगभग पाँच दशमलव सात सेंटीमीटर तक वृद्धि कराता है। नीचे रिक्त सारणी विद्यार्थियों के स्वयं के सात-दिवसीय माप के लिए है।")},
 "surya_namaskar": {
  "labels":[],
  "study":S("The numbered plate presents one complete twelve-position Surya Namaskar cycle in order: prayer, raised arms, forward fold, low lunge, plank support, eight-limbed salute, cobra, mountain, returning lunge, forward fold, raised arms and prayer. Linked postures change joint angles while different muscles alternately stabilise, lengthen and contract; weight-bearing positions also load bones and connective tissues. The sequence is a movement guide, not a demand to force maximum flexibility. Practitioners should move within a comfortable range, learn alignment from suitable guidance and stop rather than push into pain. Balanced nutrition, everyday upright posture and regular safe activity complement yoga for tissue care.","क्रमांकित चित्र सूर्य नमस्कार के बारह जुड़े हुए आसन दिखाता है: प्रणामासन, हस्त उत्तानासन, पादहस्तासन, अश्व संचलनासन, दंडासन, अष्टांग नमस्कार, भुजंगासन, पर्वतासन, लौटता अश्व संचलनासन, पादहस्तासन, हस्त उत्तानासन और प्रणामासन। क्रम में संधि-कोण बदलते हैं और पेशियाँ स्थिरता, विस्तार तथा संकुचन करती हैं; भार-सहने वाले आसनों में अस्थि और संयोजी ऊतक भी कार्य करते हैं। यह मार्गदर्शन है, अत्यधिक लचीलेपन को जबरन पाने की शर्त नहीं। उपयुक्त मार्गदर्शन में सुविधाजनक सीमा के भीतर अभ्यास करें और दर्द को बलपूर्वक न बढ़ाएँ। संतुलित भोजन, सीधी मुद्रा और सुरक्षित नियमित गतिविधि भी ऊतक-देखभाल करती है।")},
}


def render_all(check=False):
    OUT.mkdir(parents=True, exist_ok=True)
    stale=[]
    sources={}
    for _id,key,_subject,printed in SPECS:
        svg=svg_doc(BUILDERS[key](),printed=printed)+"\n"
        assert all(line == line.rstrip() for line in svg.splitlines()), f"trailing SVG whitespace: {key}"
        sources[key]=svg
        p=OUT/f"{key}.svg"
        if check:
            if not p.is_file() or p.read_text(encoding="utf-8")!=svg:stale.append(str(p.relative_to(ROOT)))
        else:p.write_text(svg,encoding="utf-8")
    batch=json.loads(BATCH.read_text(encoding="utf-8"))
    by_key={Path(row["source"]).stem:row for row in batch["items"]}
    if set(by_key)!=set(sources):raise AssertionError("diagram batch/spec key mismatch")
    for key,row in by_key.items():
        row["sourceSha256"]=hashlib.sha256(sources[key].encode("utf-8")).hexdigest()
    batch_text=json.dumps(batch,ensure_ascii=False,indent=2)+"\n"
    if check:
        if BATCH.read_text(encoding="utf-8")!=batch_text:stale.append(str(BATCH.relative_to(ROOT)))
    else:BATCH.write_text(batch_text,encoding="utf-8")
    ann_text=json.dumps({"schema":"anvexia/tissues-diagram-annotations/v1","coordinateSpace":"native pixels on 1376x768 deterministic SVG masters","plates":ANNS},ensure_ascii=False,indent=2)+"\n"
    if check:
        if not ANNOTATIONS.is_file() or ANNOTATIONS.read_text(encoding="utf-8")!=ann_text:stale.append(str(ANNOTATIONS.relative_to(ROOT)))
    else:ANNOTATIONS.write_text(ann_text,encoding="utf-8")
    if set(ANNS)!={s[1] for s in SPECS}:raise AssertionError("diagram/spec key mismatch")
    for key,row in ANNS.items():
        for lang in ("en","hi"):
            n=len(row["study"][lang]);assert 260<=n<=900,(key,lang,n)
    if stale:raise SystemExit("FAIL diagram sources stale: "+", ".join(stale))
    print(f"{'PASS' if check else 'Authored'} {len(SPECS)} deterministic Tissues SVG masters + annotations")


if __name__=="__main__":
    render_all("--check" in sys.argv)
