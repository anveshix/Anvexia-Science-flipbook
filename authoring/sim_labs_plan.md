# Try-It Labs — chapter-wise plan (every spread reviewed)

Legend: ✅ shipped · ⬜ planned (type) · — no lab (reading/method topic; reason noted)
Types: **P** particle/physics animation · **G** interactive graph · **D** diagram stepper ·
**C** calculator/cross · **3D** three.js bench · **X** experiment flow
Workflow per chapter: implement → `python3 build.py` → `npm run qa` → commit → push → PR → merge.
Registry: `src/sims.js` `LABS` keyed by exact spread id; launcher auto-renders via `EVSIMS.has(sp.id)`.

## Class IX

| Chapter | Spread decisions |
|---|---|
| c9_exploration (6) | ✅ variables & evidence (batch25 `c9_exploration_1_4`) · ✅1_1–1_6 methodology loop (b40 explLab method ×5) · **✅6/6 FULL** |
| c9_cell (11) | ✅2_2 plant-vs-animal (D, explorer) · ✅2_4 membrane/osmosis (P) · ✅2_7 chloroplast → photosynthesis (P, alias) · ✅2_9 mitosis-vs-meiosis (D) · ✅2_11 cell division & cancer (b34 reuse bioLab division) · ✅2_3 prokaryote vs eukaryote NEW mode (b37) · ✅2_5 wall & vacuoles NEW mode (b37) · ✅2_6/2_8 organelle tour NEW mode (b37 nucleus→lysosome) · ✅2_1 discovery timeline +2_10 biomolecules (b39 cellLab discovery/biomolecules) · **✅11/11 FULL** |
| c9_tissues (11) | ✅3_5 xylem/phloem (b3) · ✅ tissue types explorer (b26) · ✅ epi/con/mus (b28) · ✅ meri/phloem/musculoskeletal (b30) · ✅ simple permanent plant (b31 `3_4` new plant kind) · ✅3_2 levels of organisation +3_11 injury/posture care (b39 tissueLab levels/care) · **✅11/11 FULL** |
| c9_motion (9) | ✅ **9/9 FULL** — walker (b2) · d–t (b2) · v–t (b2) · circular (b2) · frame of reference NEW mode (b34 `4_1`) · speed/velocity/acceleration NEW accel mode (b34 `4_3`,`4_4`,`4_5`) · kinematic equations graphical (b34 `4_8` accel area) |
| c9_mixtures (10) | ✅ **10/10 FULL** — Tyndall beam (b3) · mass% (b3) · filtration (b3) · solution/suspension/colloid NEW typeof mode (b33 `5_1`,`5_2`,`5_3`) · mass% practice (b33 `5_6`) · separating steps (b33 `5_8`,`5_9` pureLab) · Tyndall (b33 `5_10`) |
| c9_forces (9) | ✅ **9/9 FULL** — balanced-vs-unbalanced (b4) · friction (b4) · F = ma (b4) · momentum (b4) · push/pull + effects + N1 inertia NEW mode (b34 `6_1`,`6_2`,`6_6`) · balanced reuse (b34 `6_3`) · N3 action–reaction NEW mode (b34 `6_8`) |
| c9_work_energy (9) | ✅ **9/9 FULL** — W = Fs cosθ (b4) · pendulum conservation (b4) · lever/pulley MA (b4) · sign of work θ (b33 `7_2`) · pendulum energy chain (b33 `7_3`–`7_6`) · power = W/t NEW mode (b33 `7_8`) |
| c9_atom (12) | ✅8_2_2 foil · ✅8_7 shells · ✅8_8 valency · ✅8_2_3 Bohr orbits (b32) · ✅ NEW atomic-numbers mode covering8_3,8_4,8_5,8_6,8_9 (b32) · ✅8_1/8_2/8_2_1 Dalton/Thomson/historical (b38 atomLab models) · **✅12/12 FULL** |
| c9_atomic_foundations (12) | ✅9_4_1/9_4_2 bonding (b10) · ✅ formula mode REAL (b31 — fixes b28 broken chemLab("formula") fallthrough) covering `9_5`,`9_5_1`,`9_5_2`,`9_7`,`9_8` + constant proportions `9_2` · ✅ conservation `9_1` balance · ✅ how-combine `9_4` · ✅ ionic props `9_6` · ✅9_3 Dalton (b38 atomLab models) · **✅12/12 FULL** |
| c9_sound (17) | ✅ **17/17 full sweep** — wave×7 + speed×2 + echo×3 + hearing×2 (batch10 + batch27 + batch29 `10_1`,`10_1_1`,`10_2`,`10_3`,`10_4`,`10_5`,`10_6_1`,`10_6_2`,`10_6_4`,`10_7`,`10_7_2`,`10_8`) |
| c9_reproduction9 (21) | ✅11_2_1 meiosis (batch10) · ✅11_2_3 pollination (batch10) · ✅ asexual + vegetative (batch26) · ✅ plant sexual + variation reuses (batch29 `11_2_2`,`11_4`) · ✅11_2 sexual reproduction +11_2_4 pollination strategies (b35 reuse bioLab pollination) · ✅11_2_5 fertilisation & seed (b40 plantLab) · ✅11_3 animals frog cycle (b40 bioLab animals) · ✅11_5* human reproduction ×11 (b41 bioLab human/health — clinical schematic) · **✅21/21 FULL** |
| c9_diversity (8) | ✅ **8/8 FULL** — taxonomy (b10) · five kingdoms (b26) · binomial + viruses (b28) · why-classify + monera/plantae/animalia inits (b30 `12_1`,`12_3`,`12_4`,`12_5`) |
| c9_earth (9) | ✅13_2 EM spectrum (G) · ✅13_5 water cycle (D) · ✅13_6/13_8 photosynthesis & energy flow (b33 reuse lifeLab photo) · ✅13_1 interconnected system (b36 reuse envLab ecosystem) · ✅13_3/13_4 differential heating & winds (b38 earthLab wind) · ✅13_7 nitrogen cycle (b38 earthLab cycles) · ✅13_9 human impact (b38 reuse envLab ozone) · **✅9/9 FULL** |
| c9_matter (4) | ✅ **all4 shipped this batch**: particles (states), diffusion, evaporation+cooling, states compared |
| c9_pure (3) | ✅ showcase_separating_the_components_ (D steps) · rest — |
| c9_atoms (3) | ✅ showcase_the_law_of_conservation_of (C) · rest — |
| c9_disease (3) | ✅ infectious agents (batch24 `cell_health_disease_infectious_`) · ✅ means-of-spread + treatment/prevention/immunisation (b42 healthLab spread ×2) · **✅3/3 FULL** |

## Class X

| Chapter | Spread decisions |
|---|---|
| c10_reactions (9) | ✅balancing (b10) · ✅displacement (b10) · ✅redox via displacement (b32 `1_7`) · ✅corrosion/rancidity (b32 `1_9`) · ✅ **9/9 FULL** — balancing (b10) · displacement (b10) · redox (b32) · corrosion (b32) · types/evidence NEW rxntype mode (b35 `1_1`,`1_3`,`1_4`,`1_6`,`1_8` combination/decomposition/precipitation/exo-endo) |
| c10_acids (9) | ✅pH scale slider (C, on neutralisation spread) · ✅titration (C, batch14 `c10_acids_2_4`) · ✅indicators (D, on acids salts spread) · ✅2_6 pH in everyday life (b34 reuse chemLab ph) · ✅2_1/2_2 properties & H⁺/OH⁻ (b38 chemLab ions) · ✅2_7/2_8/2_9 salts & compounds (b38 chemLab compounds) · **✅9/9 FULL** |
| c10_metals (8) | ✅3_3 reactivity (b14) · ✅3_5 extraction (b22) · ✅3_4/3_6 (b29) · ✅ corrosion NEW (b31 `3_7`) · ✅ chemical props (b31 `3_2` reactivity) · ✅ alloys (b31 `3_8` masspct) · ✅3_1 physical properties metals/non-metals (b39 chemLab metals) · **✅8/8 FULL** |
| c10_carbon (16) | ✅ allotrope/homologous/micelle (b14–15) · ✅ covalent (b28) · ✅ bond order (b28) · ✅ combustion + catenation (b29) · ✅ **functional groups** alcohol/acid/ester + ethanol/ethanoic/ester/oxidation opens + hydrogenation/substitution/isomer reuses (b30) · ✅ nomenclature naming (b38 carbonLab nomenclature) · **✅16/16 FULL** |
| c10_life (9) | ✅ photosynthesis inputs/outputs (D, batch15 `c10_life_5_2`) · ✅ transpiration (batch15 `c10_life_5_7`) · ✅ digestion flow (D, batch18 `c10_life_5_4`) · ✅ respiration (batch18 `c10_life_5_5`) · ✅5_1 photo inputs /5_3 digest /5_6 resp fills (b33 reuse) · ✅5_8 circulatory +5_9 excretion (b40 lifeLab heart/excrete) · **✅9/9 FULL** |
| c10_control (8) | ✅ reflex arc animation (D, batch16 `c10_control_6_4`) · ✅ neuron structure (batch16 `c10_control_6_3`) · ✅6_1 tropic movements (D, batch18 `c10_control_6_1`) · ✅6_2 plant hormones/auxin (batch18 `c10_control_6_2`) · ✅6_5 neuron /6_7 hormones /6_8 reflex fills (b33 reuse) · ✅6_6 voluntary/involuntary/autonomic (b40 nerveLab actions) · **✅8/8 FULL** |
| c10_repro (9) | ✅ fission/budding animation (P, batch16 `c10_repro_7_2`) · ✅ pollination in plants (D, batch16 `c10_repro_7_4` reuses bioLab) · ✅7_3 vegetative propagation (batch22 `c10_repro_7_3`) · ✅7_1 variation raw material (b33 reuse bioLab) · ✅7_5/7_6/7_7 human systems + fertilisation/cycle (b41 bioLab human) · ✅7_8/7_9 health & HIV (b41 bioLab health) · **✅9/9 FULL** |
| c10_heredity (7) | ✅8_3 monohybrid Punnett (C, batch17 `c10_heredity_8_3`) · ✅8_4 dihybrid Punnett (C, batch17 `c10_heredity_8_4`) · ✅8_6 sex determination XY (D, batch17 `c10_heredity_8_6`) · ✅8_1/8_2/8_5 mono+Punnett+test cross fills (b33 reuse genLab mono) · ✅8_7 evolution evidence (b41 bioLab evolution) · **✅7/7 FULL** |
| c10_light (10) | ✅ **10/10 FULL** — mirror formula (b1) · laws of reflection (b20) · Snell (b20) · lens formula (b20) · lens power (b20) · spherical mirrors + Table9.1 NEW mirror mode (b36 `mirror_spherical…`,`mirror_concave…`) · convex rear-view NEW mode (b36 `mirror_convex…`) · glass slab lateral shift NEW mode (b36 `slab…`) · converging/diverging lenses NEW mode (b36 `lens_spherical…`) |
| c10_eye (8) | ✅ **8/8 FULL** — myopia+prism (b21) · hyper+dispersion+Tyndall (b28) · structure NEW (b31 `10_1`5-part tour) · accommodation (b31 `10_2` hyper) · twinkling (b31 `10_8` prism) |
| c10_electricity (9) | ✅ Ohm's law (spread2) · ✅11_4 resistivity ρ (C, batch19 `c10_electricity_11_4`) · ✅11_5 series (C, batch19) · ✅11_6 parallel (C, batch19) · ✅11_7 Joule heating (C, batch19) · ✅11_1 current & potential difference (b34 reuse Ohm bench) · ✅ **9/9 FULL** — power = VI & units NEW mode (b37 `11_8`) · circuit symbols + domestic safety NEW mode (b37 `11_2`,`11_9` fuse/earth/colour codes) |
| c10_magnetism (9) | ✅ **9/9 FULL** — straight-conductor (b21) · loop/solenoid (b21) · wire+solenoid fills (b33 `12_1`,`12_5`) · right-hand thumb NEW mode (b33 `12_3`,`12_6`) · DC vs AC NEW mode (b33 `12_7`,`12_9`) · magnets-in-circuits parallel reuse (b33 `12_8`) |
| c10_env (7) | ✅13_3 ten-percent law (batch22) · ✅ biological magnification (batch27 `13_4`) · ✅13_7 reduce/reuse/recycle (b34 reuse threeR) · ✅ **7/7 FULL** — ecosystem & food chains NEW mode (b35 `13_1`,`13_2`) · ozone depletion NEW mode (b35 `13_5`) · waste segregation NEW mode (b35 `13_6`) |
| c10_periodic (5) | ✅P_5 trends (b23) · ✅P_1 D\u00f6bereiner triads NEW (b32) · ✅P_3 Mendeleev + P_4 modern law trends (b32) · ✅P_2 Newlands law of octaves (b39 periodLab newlands) · **✅5/5 FULL** |
| c10_sources (4) | ✅ **4/4 FULL** — conventional (b24) · solar + wind/hydro NEW renewable mode (b32 `S_2`,`S_3`) · biomass/biogas/nuclear (b32 `S_4` threeR) |
| c10_sustainable (4) | ✅3Rs (b24 `M_4`) · ✅ manage-sustainably (b32 `M_1` threeR) · ✅ water harvesting (b32 `M_3` water cycle) · ✅M_2 forest & wildlife conservation (b39 envLab forests) · **✅4/4 FULL** |

## Progress
- Shipped: c9_matter ×4 (batch1), c10_electricity Ohm's, c10_light mirror ray = **6 labs**
- Queue (in syllabus order after batch1): c9_cell → c9_tissues → c9_motion → … (see tables)
- Every batch: build + full `npm run qa` (sims_lab asserts registry + math) must pass before push.

## 3D models (on demand)
- `src/cutaway3d.js` is the shared bench: cut slider, hotspots, guided tour, camera, and play/controls for moving models. `src/cutaway_<name>.js` are the model books, one per chapter: `EVCUT.books.<name>` with the models, their EN/HI text and one `LABS` entry per section.
- Loading: nothing 3D is stored in `index.html`. `build.py` finds every `src/cutaway_*.js` by itself and writes `assets/3d/engine.js` and `assets/3d/<name>.js`; the page keeps only their names and SHA-256 hashes. `cut3()` in `src/sims.js` adds the two script tags when "Try it" is pressed, once per visit. Over http(s) the hash is checked; the address ends in `?v=<hash>`, so an old cached file is never used with a new page. If the file does not arrive (or WebGL is missing) the flat lab opens, with a button to try again.
- Section to model, in `src/sims.js`: `cut3(book, lab, flat, swap)`. `flat` is the older canvas lab. With `swap` it is also one button away, because it is a different experiment (3.13 and 3.14 sap flow, all of c9_motion).
- c9_cell: 2_6, 2_8, 2_9, 2_10, 2_12, 2_13, 2_14, 2_15. c9_tissues: 3_2 (reuses the cell models), 3_4, 3_9, 3_10, 3_11, 3_13, 3_14, 3_15, 3_16, 3_19, 3_22. 3_1, 3_3 and 3_25 stay flat: they are about levels, sorting and care, not a structure to open. c9_motion: 4_1 to 4_9.
- Two kinds of model. A cutaway (`stages`, shells or layers) opens with the slider. A moving model (`live`) runs through time: `build` returns `tick(time 0-1, values)` and `live.read` gives the read-outs, the worked line and the note. In a moving model the slider is time, so the numbers on screen always belong to the picture.
- Size: a new chapter costs about 1-2 KB in `index.html` and one file of 40-105 KB in `assets/3d/`. The payload limit was not raised.
- To add a chapter: write `src/cutaway_<name>.js`, change its rows in `LABS` to `cut3(...)`, add the book to `BOOKS` and `WANT` in `qa/cutaway3d.js` (it checks files, wiring, text, tours, geometry and, for moving models, the chapter's own numbers). Keep the parts to what the approved plates and captions already name.
