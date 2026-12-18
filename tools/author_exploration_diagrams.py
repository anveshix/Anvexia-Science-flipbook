#!/usr/bin/env python3
"""Author deterministic Chapter 1 scientific SVG masters (no embedded labels)."""
from __future__ import annotations

import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "authoring/exploration_diagrams"


def eclipse_svg() -> str:
    """Total-solar-eclipse tangent geometry, schematic sizes/compressed distances.

    Same-side solar/lunar limb tangents bound the converging umbra; opposite-side
    tangents bound the diverging penumbra. Only the illuminated Earth hemisphere
    receives the shadow overlay. Coordinates are deliberately not distance/scale
    claims; external bilingual callouts carry that limitation.
    """
    width, height, axis = 1376, 768, 384
    sx, sr = 110.0, 50.0
    mx, mr = 760.0, 24.0
    ex, er = 1110.0, 70.0
    d = mx - sx
    apex_x = mx + d * mr / (sr - mr)
    far_x = ex + er + 34
    up_at_far = mr - (far_x - mx) * (sr - mr) / d
    pen_at_far = mr + (far_x - mx) * (sr + mr) / d
    rng = random.Random(101)
    stars = []
    for _ in range(210):
        x, y = rng.uniform(8, width - 8), rng.uniform(8, height - 8)
        r = rng.choice((0.45, 0.6, 0.8, 1.05, 1.3))
        op = rng.uniform(0.16, 0.64)
        stars.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="#b9e9ff" opacity="{op:.2f}"/>')
    granules = []
    for _ in range(145):
        a = rng.uniform(0, math.tau)
        rr = sr * math.sqrt(rng.random()) * 0.94
        x, y = sx + rr * math.cos(a), axis + rr * math.sin(a)
        granules.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rng.uniform(0.7,2.1):.1f}" fill="#fff4a8" opacity="{rng.uniform(.12,.42):.2f}"/>')
    craters = []
    for x, y, r in ((754, 377, 5), (766, 392, 4), (765, 373, 3), (752, 394, 2.8), (770, 383, 2.2)):
        craters.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#768699" opacity=".52" stroke="#d5e0e8" stroke-width=".7"/>')
    clouds = []
    for x, y, rx, ry, rot in ((1080,355,24,7,-18),(1125,347,25,8,14),(1137,389,22,7,-12),(1084,414,25,8,16),(1114,431,20,6,-8),(1067,384,15,5,20)):
        clouds.append(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" transform="rotate({rot} {x} {y})" fill="#e8fbff" opacity=".42"/>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1376" height="768" viewBox="0 0 1376 768">
<defs>
  <radialGradient id="bg" cx="55%" cy="48%" r="74%"><stop offset="0" stop-color="#102c45"/><stop offset=".58" stop-color="#071727"/><stop offset="1" stop-color="#020812"/></radialGradient>
  <radialGradient id="sun" cx="38%" cy="35%" r="68%"><stop offset="0" stop-color="#fffbd0"/><stop offset=".48" stop-color="#ffd45e"/><stop offset=".84" stop-color="#ff8b2c"/><stop offset="1" stop-color="#d94b16"/></radialGradient>
  <radialGradient id="sunGlow"><stop offset=".42" stop-color="#ffc04d" stop-opacity=".36"/><stop offset=".7" stop-color="#ff8d36" stop-opacity=".11"/><stop offset="1" stop-color="#ff7a24" stop-opacity="0"/></radialGradient>
  <radialGradient id="moon" cx="30%" cy="32%" r="76%"><stop offset="0" stop-color="#eef5f7"/><stop offset=".56" stop-color="#aab8c4"/><stop offset=".88" stop-color="#5a6979"/><stop offset="1" stop-color="#263443"/></radialGradient>
  <radialGradient id="earthDay" cx="22%" cy="42%" r="86%"><stop offset="0" stop-color="#8ff4f1"/><stop offset=".36" stop-color="#258fc0"/><stop offset=".72" stop-color="#145485"/><stop offset="1" stop-color="#071a35"/></radialGradient>
  <linearGradient id="earthNight" x1="0" x2="1"><stop offset="0" stop-color="#071a31" stop-opacity=".18"/><stop offset=".36" stop-color="#041022" stop-opacity=".86"/><stop offset="1" stop-color="#010611"/></linearGradient>
  <linearGradient id="penumbra" x1="0" x2="1"><stop offset="0" stop-color="#70c9ed" stop-opacity=".20"/><stop offset="1" stop-color="#4386b3" stop-opacity=".07"/></linearGradient>
  <linearGradient id="umbra" x1="0" x2="1"><stop offset="0" stop-color="#01050d" stop-opacity=".92"/><stop offset="1" stop-color="#07182b" stop-opacity=".72"/></linearGradient>
  <filter id="glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.3"/></filter>
  <clipPath id="sunClip"><circle cx="{sx}" cy="{axis}" r="{sr}"/></clipPath>
  <clipPath id="earthClip"><circle cx="{ex}" cy="{axis}" r="{er}"/></clipPath>
  <clipPath id="dayClip"><rect x="{ex-er}" y="{axis-er}" width="{er}" height="{2*er}"/></clipPath>
</defs>
<rect width="1376" height="768" fill="url(#bg)"/>
{''.join(stars)}
<path d="M36 {axis} H1340" stroke="#7acde5" stroke-width="1" stroke-dasharray="4 10" opacity=".28"/>
<g stroke="#9bd9e9" stroke-width="2" opacity=".5"><path d="M425 376l10 16m-1-16l10 16"/><path d="M918 376l10 16m-1-16l10 16"/></g>
<!-- Opposite-limb tangents: divergent penumbra. -->
<path d="M{mx} {axis-mr} L{far_x} {axis-pen_at_far:.3f} L{far_x} {axis+pen_at_far:.3f} L{mx} {axis+mr} Z" fill="url(#penumbra)"/>
<g fill="none" stroke="#ffd988" stroke-width="1.35" opacity=".68">
  <path d="M{sx} {axis+sr} L{mx} {axis-mr} L{far_x} {axis-pen_at_far:.3f}"/>
  <path d="M{sx} {axis-sr} L{mx} {axis+mr} L{far_x} {axis+pen_at_far:.3f}"/>
</g>
<!-- Same-limb tangents: convergent umbra and its apex. -->
<path d="M{mx} {axis-mr} L{apex_x:.3f} {axis} L{mx} {axis+mr} Z" fill="url(#umbra)"/>
<g fill="none" stroke="#7de8f2" stroke-width="1.55" opacity=".82">
  <path d="M{sx} {axis-sr} L{mx} {axis-mr} L{apex_x:.3f} {axis}"/>
  <path d="M{sx} {axis+sr} L{mx} {axis+mr} L{apex_x:.3f} {axis}"/>
</g>
<circle cx="{apex_x:.3f}" cy="{axis}" r="3.2" fill="#9bf6ff" filter="url(#glow)"/>
<!-- Sun. -->
<circle cx="{sx}" cy="{axis}" r="128" fill="url(#sunGlow)"/>
<circle cx="{sx}" cy="{axis}" r="{sr+5}" fill="none" stroke="#ffaf45" stroke-width="3" opacity=".38" filter="url(#soft)"/>
<circle cx="{sx}" cy="{axis}" r="{sr}" fill="url(#sun)" stroke="#ffe89a" stroke-width="1.5"/>
<g clip-path="url(#sunClip)">{''.join(granules)}</g>
<!-- Moon at totality alignment. -->
<circle cx="{mx}" cy="{axis}" r="{mr+8}" fill="none" stroke="#b9e8ff" stroke-width="1" opacity=".16"/>
<circle cx="{mx}" cy="{axis}" r="{mr}" fill="url(#moon)" stroke="#e2f5ff" stroke-width="1.2"/>
{''.join(craters)}
<!-- Earth: illuminated left hemisphere, night right hemisphere. -->
<circle cx="{ex}" cy="{axis}" r="{er+6}" fill="none" stroke="#5ed8f2" stroke-width="2" opacity=".18"/>
<circle cx="{ex}" cy="{axis}" r="{er}" fill="url(#earthDay)"/>
<g clip-path="url(#earthClip)">
  <path d="M1062 344l18-13 22 5 8 15-12 9-4 18-17 8-13-14-12-8z M1120 326l23 4 17 15-9 13-20-3-15-12z M1128 397l20-11 18 9-3 21-17 22-15-10-8-18z M1072 408l17 2 9 15-14 17-17-8z" fill="#71c68b" opacity=".82" stroke="#b8efaf" stroke-width=".7"/>
  {''.join(clouds)}
  <rect x="{ex}" y="{axis-er}" width="{er}" height="{2*er}" fill="url(#earthNight)"/>
  <g clip-path="url(#dayClip)">
    <path d="M{mx} {axis-mr} L{far_x} {axis-pen_at_far:.3f} L{far_x} {axis+pen_at_far:.3f} L{mx} {axis+mr} Z" fill="#020b18" opacity=".34"/>
    <path d="M{mx} {axis-mr} L{apex_x:.3f} {axis} L{mx} {axis+mr} Z" fill="#00030a" opacity=".88"/>
  </g>
</g>
<path d="M{ex} {axis-er} A{er} {er} 0 0 1 {ex} {axis+er}" fill="none" stroke="#79d9ef" stroke-width="1" opacity=".34"/>
<circle cx="{ex}" cy="{axis}" r="{er}" fill="none" stroke="#8de7f5" stroke-width="1.5"/>
<circle cx="1051" cy="{axis}" r="4.2" fill="#d8ffff" stroke="#36d9ef" stroke-width="2" filter="url(#glow)"/>
<path d="M1007 505 Q1110 551 1213 505" fill="none" stroke="#6cc6df" stroke-width="1" stroke-dasharray="3 7" opacity=".26"/>
</svg>'''


def main() -> None:
    import sys
    target = OUT / "solar_eclipse_shadows.svg"
    encoded = eclipse_svg()
    if "--check" in sys.argv[1:]:
        assert target.is_file() and target.read_text(encoding="utf-8") == encoded, (
            "Exploration SVG drift; run tools/author_exploration_diagrams.py")
        print("PASS 1 deterministic Exploration SVG master · tangent-exact schematic · no embedded text")
        return
    OUT.mkdir(parents=True, exist_ok=True)
    target.write_text(encoded, encoding="utf-8")
    print(f"Authored {target.relative_to(ROOT)} · tangent-exact schematic · no embedded text")


if __name__ == "__main__":
    main()
