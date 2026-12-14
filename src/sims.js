/* Anvexia Try-It labs — small interactive simulations mounted from a spread.
   Pilot: Class X §11.3 Ohm's law (c10_electricity_11_3); more labs register
   in LABS keyed by spread id.
   The lab renders a realistic WebGL bench (three.js, already shipped for
   mode=3d): panel meters with spring-damped needles, a resistor whose colour
   bands follow R, copper wiring and moving charges. When WebGL/THREE is
   unavailable it falls back to the original flat circuit — same math, same
   panel.
   STANDING RULE (viewer): a lab opens near-fullscreen with only a tiny edge
   margin, and every piece of descriptive text lives in a panel OUTSIDE the
   interactive area — never over it. Keep this for all future changes. */
const EVSIMS = (() => {
  /* ---------- cinematic scene kit (shared by every lab) ----------
     Quality bar = the app's realistic plates: depth, key light,
     soft vignette, material-shaded orbs and neon-glow strokes. */
  function sceneBG(c, w, h) {
    if (!c || typeof c.createLinearGradient !== "function") {
      if (c) { c.fillStyle = "#0a1826"; c.fillRect(0, 0, w, h); }
      return;
    }
    try {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#0d2138");
    g.addColorStop(0.55, "#0a1826");
    g.addColorStop(1, "#060f1a");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    /* key light from upper centre — the plate look */
    const key = c.createRadialGradient(w * 0.5, h * 0.34, 10, w * 0.5, h * 0.4, w * 0.62);
    key.addColorStop(0, "rgba(64,140,210,0.20)");
    key.addColorStop(0.55, "rgba(64,140,210,0.07)");
    key.addColorStop(1, "rgba(64,140,210,0)");
    c.fillStyle = key;
    c.fillRect(0, 0, w, h);
    /* floor bounce light */
    const flo = c.createRadialGradient(w * 0.5, h + h * 0.22, 20, w * 0.5, h + h * 0.22, h * 0.85);
    flo.addColorStop(0, "rgba(79,209,165,0.12)");
    flo.addColorStop(1, "rgba(79,209,165,0)");
    c.fillStyle = flo;
    c.fillRect(0, 0, w, h);
    /* vignette */
    const vg = c.createRadialGradient(w * 0.5, h * 0.5, h * 0.32, w * 0.5, h * 0.5, h * 0.95);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(2,6,12,0.55)");
    c.fillStyle = vg;
    c.fillRect(0, 0, w, h);
    } catch (e) {
      c.fillStyle = "#0a1826"; c.fillRect(0, 0, w, h);
    }
  }
  function shade(hex, amt) {
    const n = parseInt(String(hex).replace("#", ""), 16);
    let r = (n >> 16) & 255, g2 = (n >> 8) & 255, b = n & 255;
    if (amt >= 0) { r = r + (255 - r) * amt; g2 = g2 + (255 - g2) * amt; b = b + (255 - b) * amt; }
    else { r *= 1 + amt; g2 *= 1 + amt; b *= 1 + amt; }
    return "rgb(" + Math.round(r) + "," + Math.round(g2) + "," + Math.round(b) + ")";
  }
  /* material-shaded sphere: specular, midtone, core shadow + contact glow */
  function orb(c, x, y, r, hex, glow) {
    if (!c || typeof c.createRadialGradient !== "function") {
      if (c) { c.fillStyle = hex; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
      return;
    }
    try {
    if (glow !== false) {
      const gg = c.createRadialGradient(x, y, r * 0.6, x, y, r * 2.1);
      gg.addColorStop(0, "rgba(255,255,255,0.10)");
      gg.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = gg;
      c.beginPath(); c.arc(x, y, r * 2.1, 0, Math.PI * 2); c.fill();
    }
    const g = c.createRadialGradient(x - r * 0.38, y - r * 0.44, r * 0.08, x, y, r * 1.04);
    g.addColorStop(0, shade(hex, 0.62));
    g.addColorStop(0.42, hex);
    g.addColorStop(1, shade(hex, -0.55));
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    /* rim light */
    c.strokeStyle = "rgba(255,255,255,0.30)";
    c.lineWidth = Math.max(1, r * 0.07);
    c.beginPath(); c.arc(x, y, r * 0.97, -2.4, -0.6); c.stroke();
    } catch (e) {
      c.fillStyle = hex; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
  }
  /* neon stroke: two passes — wide soft glow + crisp core */
  function neon(c, path, hex, w) {
    if (!c || typeof c.save !== "function") return;
    try {
    c.save();
    c.strokeStyle = hex;
    c.shadowColor = hex;
    c.shadowBlur = (w || 3) * 3.2;
    c.lineWidth = (w || 3) * 1.7;
    c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); path(); c.stroke();
    c.shadowBlur = 0;
    c.lineWidth = w || 3;
    c.strokeStyle = shade(hex, 0.35);
    c.beginPath(); path(); c.stroke();
    c.restore();
    } catch (e) {
      try { c.shadowBlur = 0; c.strokeStyle = hex; c.lineWidth = w || 3;
            c.beginPath(); path(); c.stroke(); } catch (e2) {}
    }
  }
  const LABS = Object.assign(Object.create(null), {
    c10_electricity_11_3: { label: () => BI("Ohm's Law Lab", "ओम का नियम प्रयोग"), mount: ohmsLaw },
    mirrorformula_mirror_formula_magnificati: { label: () => BI("Ray Diagram Lab", "दर्पण आरेख प्रयोग"), mount: mirrorLab },
    particles_matter_is_made_of_particle: { label: () => BI("Particle Model", "कण मॉडल"), mount: b => matterLab("states", b) },
    diffusion_diffusion_and_interminglin: { label: () => BI("Diffusion Lab", "प्रसार प्रयोग"), mount: b => matterLab("diffusion", b) },
    plot_evaporation_and_cooling: { label: () => BI("Evaporation & Cooling", "वाष्पोत्सर्जन व शीतलन"), mount: b => matterLab("evaporation", b) },
    race_states_of_matter_compared: { label: () => BI("States Compared", "अवस्थाएँ तुलना"), mount: b => matterLab("compare", b) },
    /* Class IX Cell — current NCERT §§2.1–2.21 source order. These IDs were
       originally attached to an older 11-topic order; keep the semantic
       section/label/initial-state oracle in qa/sims_lab.js beside this map. */
    c9_cell_2_1: { label: () => BI("Cell: Unit of Life", "कोशिका: जीवन की इकाई"), mount: b => tissueLab("levels", b) },
    c9_cell_2_2: { label: () => BI("Discovery of the Cell", "कोशिका की खोज"), mount: b => cellLab("discovery", b) },
    c9_cell_2_3: { label: () => BI("Microscope & Magnification", "सूक्ष्मदर्शी व आवर्धन"), mount: b => cellTopicLab("microscope", b) },
    c9_cell_2_4: { label: () => BI("How Cells Appear", "कोशिकाएँ कैसी दिखती हैं"), mount: b => cellTopicLab("appearance", b, 1) },
    c9_cell_2_5: { label: () => BI("Cell Theory Timeline", "कोशिका सिद्धांत समयरेखा"), mount: b => cellLab("theory", b) },
    c9_cell_2_6: { label: () => BI("Plant vs Animal Cell", "पादप बनाम जन्तु कोशिका"), mount: b => cellLab("cell", b, { cellType: "p", organelle: "chloroplast" }) },
    c9_cell_2_7: { label: () => BI("Cell Size, Shape & Diversity", "कोशिका आकार, आकृति व विविधता"), mount: b => cellTopicLab("diversity", b, 6) },
    c9_cell_2_8: { label: () => BI("Animal Cell Structure", "जन्तु कोशिका संरचना"), mount: b => cellLab("cell", b, { cellType: "a", organelle: "membrane" }) },
    c9_cell_2_9: { label: () => BI("Plant Cell Structure", "पादप कोशिका संरचना"), mount: b => cellLab("cell", b, { cellType: "p", organelle: "wall" }) },
    c9_cell_2_10: { label: () => BI("Prokaryotic & Eukaryotic Cells", "प्रोकैरियोटिक व यूकैरियोटिक कोशिकाएँ"), mount: b => cellLab("prokaryote", b) },
    c9_cell_2_11: { label: () => BI("Plasma Membrane & Osmosis", "जीवद्रव्य झिल्ली व परासरण"), mount: b => cellLab("osmosis", b) },
    c9_cell_2_12: { label: () => BI("Cell Wall & Vacuoles", "कोशिका भित्ति व रिक्तिकाएँ"), mount: b => cellLab("wall", b) },
    c9_cell_2_13: { label: () => BI("Nucleus & Chromosomes", "केन्द्रक व गुणसूत्र"), mount: b => cellLab("organelles", b, { value: 0 }) },
    c9_cell_2_14: { label: () => BI("Mitochondria & Chloroplast", "माइटोकॉन्ड्रिया व हरितलवक"), mount: b => cellLab("cell", b, { cellType: "p", organelle: "mitochondria" }) },
    c9_cell_2_15: { label: () => BI("ER, Golgi & Lysosomes", "अंतर्द्रव्यी जालिका, गॉल्जी व लाइसोसोम"), mount: b => cellLab("organelles", b, { value: 2 }) },
    c9_cell_2_16: { label: () => BI("Cell Cycle & Division", "कोशिका चक्र व विभाजन"), mount: b => bioLab("division", b, { stage: 0 }) },
    c9_cell_2_17: { label: () => BI("Mitosis: Growth & Repair", "समसूत्री: वृद्धि व मरम्मत"), mount: b => bioLab("division", b, { kind: "mitosis", stage: 1 }) },
    c9_cell_2_18: { label: () => BI("Meiosis: Reduction Division", "अर्धसूत्री: न्यूनकरण विभाजन"), mount: b => bioLab("division", b, { kind: "meiosis", stage: 1 }) },
    c9_cell_2_19: { label: () => BI("Why Meiosis: n → 2n", "अर्धसूत्री की आवश्यकता: n → 2n"), mount: b => cellTopicLab("ploidy", b) },
    c9_cell_2_20: { label: () => BI("Biomolecules & Cell Functions", "जैव-अणु व कोशिका कार्य"), mount: b => cellLab("biomolecules", b) },
    c9_cell_2_21: { label: () => BI("Checkpoints, Division & Cancer", "जाँच-बिंदु, विभाजन व कैंसर"), mount: b => cellTopicLab("cancer", b) },
    c9_tissues_3_13: { label: () => BI("Xylem Water Transport", "जाइलम जल-परिवहन"), mount: b => transportLab(b, "x") },
    c9_motion_4_2: { label: () => BI("Distance & Displacement", "दूरी व विस्थापन"), mount: b => motionLab("walker", b) },
    c9_motion_4_6: { label: () => BI("Distance–Time Graph", "दूरी–समय आलेख"), mount: b => motionLab("dt", b) },
    c9_motion_4_7: { label: () => BI("Velocity–Time Graph", "वेग–समय आलेख"), mount: b => motionLab("vt", b) },
    c9_motion_4_9: { label: () => BI("Uniform Circular Motion", "एकसमान वृत्तीय गति"), mount: b => motionLab("circ", b) },
    c9_mixtures_5_4: { label: () => BI("Tyndall Effect", "टिंडल प्रभाव"), mount: b => mixLab("tyndall", b) },
    c9_mixtures_5_5: { label: () => BI("Mass Percentage", "द्रव्यमान प्रतिशत"), mount: b => mixLab("masspct", b) },
    c9_mixtures_5_7: { label: () => BI("Filtration", "निस्यंदन"), mount: b => mixLab("filter", b) },
    c9_forces_6_4: { label: () => BI("Balanced vs Unbalanced", "संतुलित व असंतुलित बल"), mount: b => forceLab("forces", b) },
    c9_forces_6_5: { label: () => BI("Friction", "घर्षण"), mount: b => forceLab("friction", b) },
    c9_forces_6_7: { label: () => BI("F = ma", "F = ma"), mount: b => forceLab("fma", b) },
    c9_forces_6_9: { label: () => BI("Conservation of Momentum", "संवेग संरक्षण"), mount: b => forceLab("momentum", b) },
    c9_work_energy_7_1: { label: () => BI("Work = F·s·cosθ", "कार्य = F·s·cosθ"), mount: b => workLab("work", b) },
    c9_work_energy_7_7: { label: () => BI("Energy Conservation", "ऊर्जा संरक्षण"), mount: b => workLab("pendulum", b) },
    c9_work_energy_7_9: { label: () => BI("Levers & Pulleys", "पाटा व खिंचाई"), mount: b => workLab("machine", b) },
    c9_atom_8_2_2: { label: () => BI("Gold-Foil Experiment", "स्वर्ण-पत्र प्रयोग"), mount: b => atomLab("foil", b) },
    c9_atom_8_7: { label: () => BI("Electron Shells", "इलेक्ट्रॉन कक्षाएँ"), mount: b => atomLab("shells", b) },
    c9_atom_8_8: { label: () => BI("Valency & Electron Dots", "संयोजकता व बिंदु"), mount: b => atomLab("valency", b) },
    c9_atomic_foundations_9_4_1: { label: () => BI("Covalent Sharing", "सहसंयोजक साझा"), mount: b => atomLab("covalent", b) },
    c9_atomic_foundations_9_4_2: { label: () => BI("Ionic Transfer", "आयनिक हस्तांतरण"), mount: b => atomLab("ionic", b) },
    c9_sound_10_6: { label: () => BI("Wave Characteristics", "तरंग विशेषताएँ"), mount: b => soundLab("wave", b) },
    c9_sound_10_6_3: { label: () => BI("Speed of Sound", "ध्वनि की चाल"), mount: b => soundLab("speed", b) },
    c9_sound_10_7_1: { label: () => BI("Echo & Distance", "प्रतिध्वनि व दूरी"), mount: b => soundLab("echo", b) },
    c9_reproduction9_11_2_1: { label: () => BI("Meiosis & Variation", "माइओसिस व भिन्नता"), mount: b => bioLab("variation", b) },
    c9_reproduction9_11_2_3: { label: () => BI("Self vs Cross Pollination", "स्व-बनाम आलोक परागण"), mount: b => bioLab("pollination", b) },
    c9_diversity_12_7: { label: () => BI("Taxonomic Hierarchy", "वर्गीकरण पदानुक्रम"), mount: b => earthLab("taxonomy", b) },
    c9_earth_13_2: { label: () => BI("EM Spectrum", "विद्युत-चुम्बकीय वर्णक्रम"), mount: b => earthLab("em", b) },
    c9_earth_13_5: { label: () => BI("Water Cycle", "जल चक्र"), mount: b => earthLab("water", b) },
    /* compileChapter worlds (c9_pure / c9_atoms) — ids derive from the
       catalogue title via S(type, title…), stable while titles are fixed */
    showcase_separating_the_components_: { label: () => BI("Separating Mixtures", "मिश्रण पृथक्करण"), mount: b => pureLab("separating", b) },
    showcase_the_law_of_conservation_of: { label: () => BI("Conservation of Mass", "द्रव्यमान संरक्षण"), mount: b => pureLab("balance", b) },
    /* Class X — batch13 (c10_reactions + acids indicator spread) */
    c10_reactions_1_2: { label: () => BI("Balance the Equation", "समीकरण संतुलन"), mount: b => chemLab("balance", b) },
    c10_reactions_1_5: { label: () => BI("Displacement Reaction", "उपस्थापन अभिक्रिया"), mount: b => chemLab("displace", b) },
    c10_acids_2_5: { label: () => BI("pH Scale", "pH मापांक"), mount: b => chemLab("ph", b) },
    c10_acids_2_3: { label: () => BI("Indicators", "सूचक"), mount: b => chemLab("indicator", b) },
    /* Class X — batch14: titration, metals reactivity, carbon allotropes */
    c10_acids_2_4: { label: () => BI("Acid–Base Titration", "अम्ल-क्षार उपचयन"), mount: b => chemLab("titration", b) },
    c10_metals_3_3: { label: () => BI("Reactivity Series", "क्रियाशीलता श्रृंखला"), mount: b => chemLab("reactivity", b) },
    allotrope_one_element_three_structur: { label: () => BI("Allotropes of Carbon", "कार्बन के रूपांतर"), mount: b => chemLab("allotrope", b) },
    /* Class X — batch15: carbon chain/micelle + life (photo/transpiration) */
    homologous_the_ch_ladder: { label: () => BI("Homologous CH₂ Ladder", "समसूत्री CH₂ सीढ़ी"), mount: b => carbonLab("homologous", b) },
    micelle_how_soap_lifts_oily_dirt: { label: () => BI("Micelle & Soap", "माइसेल व साबुन"), mount: b => carbonLab("micelle", b) },
    c10_life_5_2: { label: () => BI("Photosynthesis", "प्रकाश संश्लेषण"), mount: b => lifeLab("photo", b) },
    c10_life_5_7: { label: () => BI("Transpiration", "वाष्पोत्सर्जन"), mount: b => lifeLab("transpire", b) },
    /* Class X — batch16: control (reflex, neuron) + repro (fission, pollination) */
    c10_control_6_4: { label: () => BI("Reflex Arc", "प्रतिवर्ती चाप"), mount: b => nerveLab("reflex", b) },
    c10_control_6_3: { label: () => BI("Neuron Structure", "न्यूरॉन संरचना"), mount: b => nerveLab("neuron", b) },
    c10_repro_7_2: { label: () => BI("Fission & Budding", "द्विखंडन व कलीकरण"), mount: b => bioLab("fission", b) },
    c10_repro_7_4: { label: () => BI("Pollination", "परागण"), mount: b => bioLab("pollination", b) },
    /* Class X — batch17: heredity (Punnett mono/di + sex determination) */
    c10_heredity_8_3: { label: () => BI("Monohybrid Punnett", "एकसंकर पनेट"), mount: b => genLab("mono", b) },
    c10_heredity_8_4: { label: () => BI("Dihybrid Punnett", "द्विसंकर पनेट"), mount: b => genLab("di", b) },
    c10_heredity_8_6: { label: () => BI("Sex Determination", "लिंग निर्धारण"), mount: b => genLab("sexdet", b) },
    /* Class X — batch18: life digestion/respiration + control tropic/hormones */
    c10_life_5_4: { label: () => BI("Digestion Flow", "पाचन प्रवाह"), mount: b => lifeLab("digest", b) },
    c10_life_5_5: { label: () => BI("Respiration & Breathing", "श्वसन व साँस"), mount: b => lifeLab("resp", b) },
    c10_control_6_1: { label: () => BI("Tropic Movements", "प्रेरक अभिवृद्धि"), mount: b => plantLab("tropic", b) },
    c10_control_6_2: { label: () => BI("Plant Hormones", "पादप हार्मोन"), mount: b => plantLab("hormone", b) },
    /* Class X — batch19: electricity resistivity/series/parallel/Joule */
    c10_electricity_11_4: { label: () => BI("Resistivity ρ", "प्रतिरोधकता ρ"), mount: b => circuitLab("resistivity", b) },
    c10_electricity_11_5: { label: () => BI("Series Resistors", "श्रेणीक्रम प्रतिरोध"), mount: b => circuitLab("series", b) },
    c10_electricity_11_6: { label: () => BI("Parallel Resistors", "समांतर प्रतिरोध"), mount: b => circuitLab("parallel", b) },
    c10_electricity_11_7: { label: () => BI("Joule Heating", "जूल तापन"), mount: b => circuitLab("joule", b) },
    /* Class X — batch20: light laws, Snell, lens formula, lens power */
    reflection_light_travels_in_rays_laws: { label: () => BI("Laws of Reflection", "परावर्तन नियम"), mount: b => opticLab("reflect", b) },
    slab_refraction_refractive_inde: { label: () => BI("Snell's Law", "स्नेल नियम"), mount: b => opticLab("snell", b) },
    lensformula_lens_formula_magnification: { label: () => BI("Lens Formula", "लेंस सूत्र"), mount: b => opticLab("lensf", b) },
    lenspower_power_of_a_lens_dioptre_co: { label: () => BI("Lens Power", "लेंस क्षमता"), mount: b => opticLab("lensp", b) },
    /* Class X — batch21: eye (myopia, prism) + magnetism (wire, loop/solenoid) */
    c10_eye_10_3: { label: () => BI("Myopia Correction", "दूरदृष्टि सुधार"), mount: b => eyeLab("myopia", b) },
    c10_eye_10_5: { label: () => BI("Prism & Dispersion", "प्रिज़्म व वर्ण-विक्षेपण"), mount: b => eyeLab("prism", b) },
    c10_magnetism_12_2: { label: () => BI("Field Around a Wire", "तार का क्षेत्र"), mount: b => magLab("straight", b) },
    c10_magnetism_12_4: { label: () => BI("Loop & Solenoid Field", "लूप व सोलेनॉइड क्षेत्र"), mount: b => magLab("loop", b) },
    /* Class X — batch22: env10% law, metals extraction, vegetative propagation */
    c10_env_13_3: { label: () => BI("Ten Percent Law", "दशमांश नियम"), mount: b => envLab("tenpc", b) },
    c10_metals_3_5: { label: () => BI("Extraction of Metals", "धातु निष्कर्षण"), mount: b => chemLab("extract", b) },
    c10_repro_7_3: { label: () => BI("Vegetative Propagation", "कायिक प्रचार"), mount: b => bioLab("veg", b) },
    /* Class X — batch23: periodic table trends (final plan row) */
    c10_periodic_P_5: { label: () => BI("Periodic Trends", "आवर्ती रुझान"), mount: b => periodLab("trends", b) },
    /* Batch24 — zero-lab chapters + showcase gaps */
    cell_health_disease_infectious_: { label: () => BI("Infectious Agents", "संक्रामक कारक"), mount: b => healthLab("pathogen", b) },
    c10_sources_S_1: { label: () => BI("Conventional vs Non-conventional", "पारंपरिक बनाम गैर-पारंपरिक"), mount: b => srcLab("conv", b) },
    c10_sustainable_M_4: { label: () => BI("Coal, Petroleum &3Rs", "कोयला, पेट्रोलियम व3R"), mount: b => srcLab("threeR", b) },
    showcase_colloids_and_the_tyndall_e: { label: () => BI("Colloids & Tyndall", "कोलॉइड व टिंडल"), mount: b => mixLab("tyndall", b) },
    showcase_mixtures_and_solutions: { label: () => BI("Mixtures & Solutions", "मिश्रण व विलयन"), mount: b => mixLab("masspct", b) },
    molecule_atoms_molecules_and_formul: { label: () => BI("Atoms, Molecules & Formulae", "परमाणु, अणु व सूत्र"), mount: b => atomLab("valency", b) },
    showcase_ionic_compounds_and_bondin: { label: () => BI("Ionic Bonding", "आयनिक बंधन"), mount: b => atomLab("ionic", b) },
    /* Batch25 — c9_exploration: last zero-lab chapter (variables/evidence) */
    c9_exploration_1_4: { label: () => BI("Variables & Evidence", "चर व प्रमाण"), mount: b => explLab("variables", b) },
    /* Batch26 — thin-chapter fills: tissue explorer, five kingdoms, repro reuses */
    c9_tissues_3_1: { label: () => BI("From Cell to Tissue", "कोशिका से ऊतक तक"), mount: b => tissueLab("levels", b) },
    c9_diversity_12_2: { label: () => BI("Five Kingdoms", "पाँच राज्य"), mount: b => kingdomLab("five", b) },
    c9_reproduction9_11_1: { label: () => BI("Asexual Reproduction", "अलैंगिक जनन"), mount: b => bioLab("fission", b) },
    c9_reproduction9_11_1_1: { label: () => BI("Vegetative in Agriculture", "कृषि में कायिक"), mount: b => bioLab("veg", b) },
    /* Batch27 — env magnification (new) + sound/atomic reuses */
    c10_env_13_4: { label: () => BI("Biological Magnification", "जैविक वर्धन"), mount: b => envLab("magnify", b) },
    c9_sound_10_2_1: { label: () => BI("Needs a Medium", "माध्यम आवश्यक"), mount: b => soundLab("speed", b) },
    c9_sound_10_8_1: { label: () => BI("Echolocation", "प्रतिध्वनि स्थानन"), mount: b => soundLab("echo", b) },
    c9_atomic_foundations_9_5_1: { label: () => BI("Covalent Formulae", "सहसंयोजित सूत्र"), mount: b => chemLab("formula", b) },
    /* Batch28 — thin-chapter fills: bond order + hypermetropia +8 reuses */
    bondorder_single_double_and_triple_b: { label: () => BI("Single, Double, Triple", "एक, दो, तिगुना बंधन"), mount: b => carbonLab("bondorder", b) },
    c10_eye_10_4: { label: () => BI("Hypermetropia", "निकटदृष्टि दोष"), mount: b => eyeLab("hyper", b) },
    covalent_carbon_shares_it_does_not_: { label: () => BI("Carbon Shares Electrons", "कार्बन इलेक्ट्रॉन साझा"), mount: b => atomLab("covalent", b) },
    c9_tissues_3_15: { label: () => BI("Epithelial Tissue", "उपकला ऊतक"), mount: b => tissueLab("types", b, "epi") },
    c9_tissues_3_16_blood: { label: () => BI("Connective Tissue: Blood", "संयोजी ऊतक: रक्त"), mount: b => tissueLab("types", b, "con") },
    c9_tissues_3_19_skeletal_muscle: { label: () => BI("Muscular Tissue", "पेशी ऊतक"), mount: b => tissueLab("types", b, "mus") },
    c9_tissues_3_22: { label: () => BI("Nervous Tissue", "तंत्रिका ऊतक"), mount: b => tissueLab("types", b, "nerv") },
    c9_diversity_12_6: { label: () => BI("Binomial Nomenclature", "द्विपदीय नामकरण"), mount: b => earthLab("taxonomy", b) },
    c9_diversity_12_8: { label: () => BI("Viruses", "विषाणु"), mount: b => healthLab("pathogen", b) },
    c10_eye_10_6: { label: () => BI("Dispersion & Spectrum", "वर्ण-विक्षेपण व वर्णक्रम"), mount: b => eyeLab("prism", b) },
    c10_eye_10_7: { label: () => BI("Tyndall & Scattering", "टिंडल व प्रकीर्णन"), mount: b => mixLab("tyndall", b) },
    /* Batch29 — sound full sweep + combustion + metals/repro reuses */
    c9_sound_10_1: { label: () => BI("Production of Sound", "ध्वनि उत्पादन"), mount: b => soundLab("wave", b) },
    c9_sound_10_1_1: { label: () => BI("Tuning Fork", "स्वर-यंत्र"), mount: b => soundLab("wave", b) },
    c9_sound_10_2: { label: () => BI("Propagation of Sound", "ध्वनि प्रसार"), mount: b => soundLab("speed", b) },
    c9_sound_10_3: { label: () => BI("Sound Waves", "ध्वनि तरंगें"), mount: b => soundLab("wave", b) },
    c9_sound_10_4: { label: () => BI("Energy of Sound Waves", "ध्वनि तरंग ऊर्जा"), mount: b => soundLab("wave", b) },
    c9_sound_10_5: { label: () => BI("Graphical Sound Wave", "आलेखित ध्वनि तरंग"), mount: b => soundLab("wave", b) },
    c9_sound_10_6_1: { label: () => BI("Wavelength, Frequency, Period", "\u0932\u0902\u092c\u093e\u0908, \u0906\u0935\u0943\u0924\u094d\u0924\u093f, \u0915\u093e\u0932"), mount: b => soundLab("wave", b) },
    c9_sound_10_6_2: { label: () => BI("Amplitude & Intensity", "\u0906\u092f\u093e\u092e \u0935 \u0924\u0940\u0935\u094d\u0930"), mount: b => soundLab("wave", b) },
    c9_sound_10_6_4: { label: () => BI("Human Perception of Sound", "\u0927\u094d\u0935\u0928\u093f \u0905\u0928\u0941\u092d\u0935"), mount: b => soundLab("hearing", b) },
    c9_sound_10_7: { label: () => BI("Reflection of Sound", "\u0927\u094d\u0935\u0928\u093f \u092a\u094d\u0930\u0924\u093f\u092b\u0932\u0928"), mount: b => soundLab("echo", b) },
    c9_sound_10_7_2: { label: () => BI("Reverberation", "\u092a\u094d\u0930\u0924\u093f\u0927\u094d\u0935\u0928\u093f"), mount: b => soundLab("echo", b) },
    c9_sound_10_8: { label: () => BI("Ultra & Infrasonic Waves", "\u0905\u0927\u0935\u0924\u0930 \u0935 \u0905\u0927\u0935\u091a\u093e\u0930"), mount: b => soundLab("hearing", b) },
    combustion_clean_blue_flame_or_sooty_: { label: () => BI("Clean Blue or Sooty?", "\u0938\u094d\u0935\u091a\u094d\u092b \u0928\u0940\u0932\u0940 \u092f\u093e \u0927\u0941\u0901\u093e\u0908\u0902?"), mount: b => carbonLab("combustion", b) },
    catenation_why_carbon_makes_millions_: { label: () => BI("Catenation", "\u0936\u0943\u0902\u0916\u0932\u0928"), mount: b => carbonLab("homologous", b) },
    c10_metals_3_4: { label: () => BI("Ionic Compound Properties", "\u0906\u092f\u0928\u093f\u0915 \u092f\u094c\u0917\u093f\u0915"), mount: b => atomLab("ionic", b) },
    c10_metals_3_6: { label: () => BI("Refining & Electrolysis", "\u0936\u0941\u0926\u094d\u0927\u093f \u0935 \u0935\u0948\u0926\u094d\u092f\u0941\u0924\u093f-\u0905\u092a\u091a\u092f\u0928"), mount: b => chemLab("extract", b) },
    c9_reproduction9_11_4: { label: () => BI("Variation in Strategies", "\u0930\u0923\u0928\u094b\u0902 \u092e\u0947\u0902 \u092d\u093f\u0928\u094d\u0928\u0924\u093e"), mount: b => bioLab("variation", b) },
    c9_reproduction9_11_2_2: { label: () => BI("Sexual Reproduction in Plants", "\u092a\u094c\u0927\u094b\u0902 \u092e\u0947\u0902 \u0932\u0948\u0902\u0917\u093f\u0915 \u091c\u0928\u0928"), mount: b => bioLab("pollination", b) },
    /* Batch30 — functional groups + kingdom/tissue inits + carbon reuses */
    functional_a_functional_group_changes: { label: () => BI("Functional Groups", "\u0915\u094d\u0930\u093f\u092f\u093e\u0924\u094d\u092e\u0915 \u0938\u092e\u0942\u0939"), mount: b => carbonLab("functional", b) },
    ethanol_ethanol_two_reactions_to_k: { label: () => BI("Ethanol \u00b7 Alcohol Group", "\u090f\u0925\u0928\u0949\u0932 \u00b7 \u0905\u0932\u094d\u0915\u094b\u0939\u0932"), mount: b => carbonLab("functional", b, "alcohol") },
    ethanoic_weak_acid_four_tests: { label: () => BI("Ethanoic Acid \u00b7 \u2013COOH", "\u090f\u0925\u0928\u0949\u0938\u093f\u0915 \u0905\u092e\u094d\u0932 \u00b7 \u2013COOH"), mount: b => carbonLab("functional", b, "acid") },
    ester_sweet_smelling_esters_and_: { label: () => BI("Esters \u00b7 Sweet Smell", "\u090f\u0938\u094d\u091f\u0930 \u00b7 \u092e\u0940\u0925\u0940 \u0938\u0941\u0917\u0902\u0927"), mount: b => carbonLab("functional", b, "ester") },
    oxidation_ethanol_becomes_ethanoic_a: { label: () => BI("Oxidation \u2192 Ethanoic", "\u091c\u093e\u0930\u094d\u0915\u0940\u0915\u0930\u0923 \u2192 \u090f\u0925\u0928\u0949\u0938\u093f\u0915"), mount: b => carbonLab("functional", b, "acid") },
    hydrogenation_addition_across_the_double: { label: () => BI("Hydrogenation", "\u0939\u093e\u0907\u0921\u094d\u0930\u094b\u091c\u0947\u0928\u0947\u0936\u0928"), mount: b => carbonLab("bondorder", b) },
    substitution_chlorine_replaces_hydrogen: { label: () => BI("Substitution Reaction", "\u092a\u094d\u0930\u0924ि\u0938\u094d\u0925\u093e\u092a\u0928 \u0905\u092d\u093f\u0915\u094d\u0930\u093f\u092f\u093e"), mount: b => atomLab("covalent", b) },
    isomer_chains_branches_and_rings: { label: () => BI("Isomers \u00b7 Chains & Rings", "\u0938\u092e\u092f\u094b\u091c\u093c\u093e\u0924\u094d\u092e\u0915 \u00b7 \u0936\u0943\u0902\u0916\u0932\u093e\u0901"), mount: b => carbonLab("homologous", b) },
    c9_diversity_12_1: { label: () => BI("Why Classify?", "\u0935\u0930\u094d\u0917\u0940\u0915\u0930\u0923 \u0915\u094d\u092f\u094b\u0902?"), mount: b => earthLab("taxonomy", b) },
    c9_diversity_12_3: { label: () => BI("Monera, Protista, Fungi", "\u092e\u094b\u0928\u0947\u0930\u093e, \u092a\u094d\u0930\u094b\u091f\u093f\u0938\u094d\u0924\u093e, \u092b\u0902\u091c\u093e\u0907"), mount: b => kingdomLab("five", b, "monera") },
    c9_diversity_12_4: { label: () => BI("Major Plant Divisions", "\u092a\u094c\u0927\u094b\u0902 \u0915\u0940 \u092a\u094d\u0930\u092e\u0941\u0916\u094b\u0902 \u0935\u093f\u092d\u093e\u0917"), mount: b => kingdomLab("five", b, "plantae") },
    c9_diversity_12_5: { label: () => BI("Major Animal Divisions", "\u091c\u0902\u0935\u0930\u094b\u0902 \u0915\u0940 \u092a\u094d\u0930\u092e\u0941\u0916\u094b\u0902 \u0935\u093f\u092d\u093e\u0917"), mount: b => kingdomLab("five", b, "animalia") },
    c9_tissues_3_3: { label: () => BI("Levels of Organisation", "संगठन के स्तर"), mount: b => tissueLab("levels", b) },
    c9_tissues_3_4: { label: () => BI("Meristematic Tissue", "विभज्योतक ऊतक"), mount: b => tissueLab("types", b, "meri") },
    c9_tissues_3_14: { label: () => BI("Phloem · Food Transport", "फ्लोएम · भोजन परिवहन"), mount: b => transportLab(b, "p") },
    c9_tissues_3_10_collenchyma: { label: () => BI("Collenchyma: Flexible Support", "कोलेन्काइमा: लचीला आधार"), mount: b => tissueLab("types", b, "collen") },
    /* Batch31 — formula/corrosion/structure/plant + atomic/metals/eye fills */
    c9_atomic_foundations_9_1: { label: () => BI("Conservation of Mass", "\u0926\u094d\u0930\u0935\u094d\u092f\u092e\u093e\u0928 \u0938\u0902\u0930\u0915\u094d\u0937\u0923"), mount: b => pureLab("balance", b) },
    c9_atomic_foundations_9_2: { label: () => BI("Constant Proportions", "\u0938\u094d\u0925\u093f\u0930 \u0905\u0902\u0939\u093e\u0928 \u0905\u0928\u0941\u092a\u093e\u0924"), mount: b => chemLab("formula", b) },
    c9_atomic_foundations_9_4: { label: () => BI("How Atoms Combine", "\u092a\u0930\u092e\u093e\u0923\u0941 \u0915\u0948\u0938\u0947 \u091c\u0941\u0921\u0924\u0947 \u0939\u0948\u0902"), mount: b => atomLab("covalent", b) },
    c9_atomic_foundations_9_5: { label: () => BI("Writing Formulae", "\u0938\u0942\u0924\u094d\u0930 \u0932\u093f\u0916\u0928\u093e"), mount: b => chemLab("formula", b) },
    c9_atomic_foundations_9_5_2: { label: () => BI("Ionic Formulae", "\u0906\u092f\u0928\u093f\u0915 \u0938\u0942\u0924\u094d\u0930"), mount: b => chemLab("formula", b) },
    c9_atomic_foundations_9_6: { label: () => BI("Ionic vs Covalent Properties", "\u0906\u092f\u0928\u093f\u0915 \u092c\u0928\u093e\u092e \u0938\u0939\u0938\u0902\u092f\u094b\u091c\u093f\u0915 \u0917\u0941\u0923"), mount: b => atomLab("ionic", b) },
    c9_atomic_foundations_9_7: { label: () => BI("Molecular Mass", "\u090a\u0923\u0941 \u092d\u093e\u0930"), mount: b => chemLab("formula", b) },
    c9_atomic_foundations_9_8: { label: () => BI("Formula Unit Mass", "\u0938\u0942\u0924\u094d\u0930 \u0907\u0908\u0908 \u092d\u093e\u0930"), mount: b => chemLab("formula", b) },
    c9_tissues_3_9_parenchyma: { label: () => BI("Simple Permanent Plant Tissues", "सरल स्थायी पादप ऊतक"), mount: b => tissueLab("types", b, "plant") },
    c10_metals_3_2: { label: () => BI("Chemical Properties", "\u0930\u093e\u0938\u093e\u092f\u0928\u093f\u0915 \u0917\u0941\u0923"), mount: b => chemLab("reactivity", b) },
    c10_metals_3_7: { label: () => BI("Corrosion & Prevention", "\u091c\u0902\u0917 \u0935 \u0930\u094b\u0915\u0902"), mount: b => chemLab("corrosion", b) },
    c10_metals_3_8: { label: () => BI("Alloys & Their Uses", "\u092e\u093f\u0936\u094d\u0930\u0927 \u0935 \u0909\u092a\u092f\u094b\u0917"), mount: b => mixLab("masspct", b) },
    c10_eye_10_1: { label: () => BI("Structure of the Eye", "\u0928\u0947\u0924\u094d\u0930 \u0915\u0940 \u0938\u0902\u0930\u091a\u0928\u093e"), mount: b => eyeLab("structure", b) },
    c10_eye_10_2: { label: () => BI("Accommodation & Near Point", "\u0905\u0928\u0941\u0915\u0942\u0932\u0928 \u0935 \u0928\u093f\u0915\u091f \u092c\u093f\u0902\u0926\u0941"), mount: b => eyeLab("hyper", b) },
    c10_eye_10_8: { label: () => BI("Twinkling & Atmospheric Refraction", "\u091f\u093c\u093c\u0932\u0928\u093e \u0935 \u0935\u093e\u092f\u0941\u092e\u0921\u093c\u093f\u0915 \u0905\u092a\u0935\u0930\u094d\u0924\u0928"), mount: b => eyeLab("prism", b) },
    /* Batch32 — triad/renewable/numbers + periodic/sources/atom/reactions fills */
    c10_periodic_P_1: { label: () => BI("D\u00f6bereiner's Triads", "\u0921\u094b\u092c\u0947\u0930\u093e\u0907\u0928\u0930 \u0915\u093e \u0924\u094d\u0930\u093f\u0915"), mount: b => periodLab("triad", b) },
    c10_periodic_P_3: { label: () => BI("Mendeleev's Table", "\u092e\u0947\u0902\u0921\u0947\u0932\u0940\u0935 \u0938\u093e\u0930\u0923\u0940"), mount: b => periodLab("trends", b) },
    c10_periodic_P_4: { label: () => BI("Modern Periodic Law", "\u0906\u0927\u0941\u0928\u093f\u0915 \u0906\u0935\u0930\u094d\u0924\u0940 \u0928\u093f\u092f\u092e"), mount: b => periodLab("trends", b) },
    c10_sources_S_2: { label: () => BI("Solar Energy", "\u0938\u094c\u0930\u094d\u092f \u090a\u0930\u094d\u091c\u093e"), mount: b => srcLab("renewable", b, "solar") },
    c10_sources_S_3: { label: () => BI("Wind & Hydro", "\u092a\u0935\u0928 \u0935 \u091c\u0932"), mount: b => srcLab("renewable", b, "wind") },
    c10_sources_S_4: { label: () => BI("Biomass, Biogas & Nuclear", "\u091c\u0948\u0935\u093f\u0915 \u092a\u0926\u093e\u0930\u094d\u0925 \u0935 \u092a\u093e\u0930\u092e\u093e\u0923\u0941"), mount: b => srcLab("threeR", b) },
    c10_sustainable_M_1: { label: () => BI("Manage Sustainably", "\u0938\u0938\u094d\u0924\u093e\u0928\u0941\u092f\u0924\u093e \u092a\u094d\u0930\u092c\u0902\u0927\u0928"), mount: b => srcLab("threeR", b) },
    c10_sustainable_M_3: { label: () => BI("Water Harvesting", "\u091c\u0932 \u0938\u0902\u091a\u092f\u0928"), mount: b => earthLab("water", b) },
    c9_atom_8_2_3: { label: () => BI("Bohr's Orbits", "\u092c\u094b\u0930 \u0915\u0940\u092a\u0930\u093f\u092f\u093e\u0901"), mount: b => atomLab("shells", b) },
    c9_atom_8_3: { label: () => BI("What Contributes Mass", "\u092d\u093e\u0930 \u0915\u093f\u0938 \u092c\u0928\u093e\u0924\u093e \u0939\u0948"), mount: b => atomLab("numbers", b) },
    c9_atom_8_4: { label: () => BI("Symbols of Elements", "\u0924\u0924\u094d\u0935\u094b\u0902 \u0915\u0947 \u091a\u093f\u0939\u094d\u0928"), mount: b => atomLab("numbers", b) },
    c9_atom_8_5: { label: () => BI("Atomic Number", "\u092a\u0930\u092e\u093e\u0923\u0941 \u0905\u0902\u0915 \u0938\u0902\u0916\u094d\u092f"), mount: b => atomLab("numbers", b) },
    c9_atom_8_6: { label: () => BI("Mass Number", "\u0926\u094d\u0930\u0935\u094d\u092f\u092e\u093e\u0928 \u0938\u0902\u0916\u094d\u092f"), mount: b => atomLab("numbers", b) },
    c9_atom_8_9: { label: () => BI("Isotopes & Isobars", "\u0938\u092e\u093e\u0928\u0941\u092a\u093e\u0924 \u0935 \u0938\u092e\u092d\u093e\u0930\u0940\u092a\u0924"), mount: b => atomLab("numbers", b) },
    c10_reactions_1_7: { label: () => BI("Oxidation & Reduction", "\u091c\u093e\u0930\u094d\u0915\u0940\u0915\u0930\u0923 \u0935 \u0905\u092a\u091a\u092f\u0928"), mount: b => chemLab("displace", b) },
    c10_reactions_1_9: { label: () => BI("Corrosion & Rancidity", "\u091c\u0902\u0917 \u0935 \u0935\u093f\u0915\u0943\u0924\u0924\u093e"), mount: b => chemLab("corrosion", b) },
    /* Batch33 — typeof/power/thumb/acdc + mixtures/work/magnetism + fills */
    c9_mixtures_5_1: { label: () => BI("Solution vs Suspension vs Colloid", "विलयन, निलंबन व कोलॉइడ"), mount: b => mixLab("typeof", b) },
    c9_mixtures_5_2: { label: () => BI("Types of Mixtures", "मिश्रण के प्रकार"), mount: b => mixLab("typeof", b) },
    c9_mixtures_5_3: { label: () => BI("Stability & Particle Size", "स्थिरता व कण आकार"), mount: b => mixLab("typeof", b) },
    c9_mixtures_5_6: { label: () => BI("Concentration by Mass", "द्रव्यमान सांद्रता"), mount: b => mixLab("masspct", b) },
    c9_mixtures_5_8: { label: () => BI("Separating Mixtures — Steps", "मिश्रण पृथक्करण — चरण"), mount: b => pureLab("separating", b) },
    c9_mixtures_5_9: { label: () => BI("Separation Techniques", "पृथक्करण विधियाँ"), mount: b => pureLab("separating", b) },
    c9_mixtures_5_10: { label: () => BI("Tyndall Effect", "टिंडल प्रभाव"), mount: b => mixLab("tyndall", b) },
    c9_work_energy_7_2: { label: () => BI("Work at an Angle — Sign", "कोण पर कार्य — चिह्न"), mount: b => workLab("work", b) },
    c9_work_energy_7_3: { label: () => BI("Work Done by a Pendulum", "पेंडुलम द्वारा कार्य"), mount: b => workLab("pendulum", b) },
    c9_work_energy_7_4: { label: () => BI("Energy in the Swing", "झूले में ऊर्जा"), mount: b => workLab("pendulum", b) },
    c9_work_energy_7_5: { label: () => BI("Height & Speed Exchange", "ऊँचाई व गति आदान-प्रदान"), mount: b => workLab("pendulum", b) },
    c9_work_energy_7_6: { label: () => BI("Conservation in Motion", "गति में संरक्षण"), mount: b => workLab("pendulum", b) },
    c9_work_energy_7_8: { label: () => BI("Power = Work / Time", "शक्ति = कार्य / समय"), mount: b => workLab("power", b) },
    c10_magnetism_12_1: { label: () => BI("Field Around a Wire", "तार के चारों ओर क्षेत्र"), mount: b => magLab("straight", b) },
    c10_magnetism_12_3: { label: () => BI("Right-hand Thumb Rule", "दाएँ हाथ का अँगूठा नियम"), mount: b => magLab("thumb", b) },
    c10_magnetism_12_5: { label: () => BI("Solenoid Field", "सोलेनॉइड क्षेत्र"), mount: b => magLab("straight", b) },
    c10_magnetism_12_6: { label: () => BI("Field Direction by Grip", "पकड़ से क्षेत्र दिशा"), mount: b => magLab("thumb", b) },
    c10_magnetism_12_7: { label: () => BI("DC vs AC Supply", "DC व AC आपूर्ति"), mount: b => magLab("acdc", b) },
    c10_magnetism_12_8: { label: () => BI("Magnets in Circuits", "परिपथों में चुंबक"), mount: b => circuitLab("parallel", b) },
    c10_magnetism_12_9: { label: () => BI("Mains Frequency", "मुख्य आपूर्ति आवृत्ति"), mount: b => magLab("acdc", b) },
    c10_repro_7_1: { label: () => BI("Variations — the Raw Material", "विविधताएँ — कच्चा माल"), mount: b => bioLab("variation", b) },
    c10_heredity_8_1: { label: () => BI("Monohybrid Cross", "एक-लक्षण संकरण"), mount: b => genLab("mono", b) },
    c10_heredity_8_2: { label: () => BI("Punnett Square", "पनेट वर्ग"), mount: b => genLab("mono", b) },
    c10_heredity_8_5: { label: () => BI("Test Cross", "परीक्षण संकरण"), mount: b => genLab("mono", b) },
    c10_control_6_5: { label: () => BI("Neuron — the signalling cell", "तंत्रिका कोशिका — संकेतन"), mount: b => nerveLab("neuron", b) },
    c10_control_6_7: { label: () => BI("Plant Hormones", "पादप हार्मोन"), mount: b => plantLab("hormone", b) },
    c10_control_6_8: { label: () => BI("Reflex Arc", "प्रतिवर्ती चाप"), mount: b => nerveLab("reflex", b) },
    c10_life_5_1: { label: () => BI("Photosynthesis Inputs", "प्रकाश संश्लेषण इनपुट"), mount: b => lifeLab("photo", b) },
    c10_life_5_3: { label: () => BI("Digestion Journey", "पाचन यात्रा"), mount: b => lifeLab("digest", b) },
    c10_life_5_6: { label: () => BI("Respiration & Gas Exchange", "श्वसन व गैस विनिमय"), mount: b => lifeLab("resp", b) },
    c9_earth_13_6: { label: () => BI("Photosynthesis in Plants", "पादपों में प्रकाश संश्लेषण"), mount: b => lifeLab("photo", b) },
    c9_earth_13_8: { label: () => BI("Energy Flow in Plants", "पादपों में ऊर्जा प्रवाह"), mount: b => lifeLab("photo", b) },
    /* Batch34 — inertia/n3/accel/frame + forces/motion FULL + fills */
    c9_forces_6_1: { label: () => BI("Force as Push or Pull", "बल — धक्का या खिंचाव"), mount: b => forceLab("inertia", b) },
    c9_forces_6_2: { label: () => BI("Effects of Force", "बल के प्रभाव"), mount: b => forceLab("inertia", b) },
    c9_forces_6_3: { label: () => BI("Balanced Forces", "संतुलित बल"), mount: b => forceLab("forces", b) },
    c9_forces_6_6: { label: () => BI("Newton's First Law & Inertia", "न्यूटन का पहला नियम व जड़त्व"), mount: b => forceLab("inertia", b) },
    c9_forces_6_8: { label: () => BI("Newton's Third Law", "न्यूटन का तीसरा नियम"), mount: b => forceLab("n3", b) },
    c9_motion_4_1: { label: () => BI("Rest, Motion & Frame of Reference", "विश्राम, गति व संदर्भ ढाँचा"), mount: b => motionLab("frame", b) },
    c9_motion_4_3: { label: () => BI("Speed & Average Speed", "चाल व औसत चाल"), mount: b => motionLab("accel", b) },
    c9_motion_4_4: { label: () => BI("Velocity & Uniform Velocity", "वेग व एकसमान वेग"), mount: b => motionLab("accel", b) },
    c9_motion_4_5: { label: () => BI("Acceleration & Retardation", "त्वरण व मंदन"), mount: b => motionLab("accel", b) },
    c9_motion_4_8: { label: () => BI("Kinematic Equations (Graphical)", "गतिसमीकरण (आलेखीय)"), mount: b => motionLab("accel", b) },
    c10_acids_2_6: { label: () => BI("pH in Everyday Life", "दैनिक जीवन में pH"), mount: b => chemLab("ph", b) },
    c10_electricity_11_1: { label: () => BI("Current & Potential Difference", "धारा व विभव अंतर"), mount: ohmsLaw },
    c10_env_13_7: { label: () => BI("Reduce, Reuse, Recycle", "कम करें, पुनः उपयोग, पुनर्चक्रित"), mount: b => srcLab("threeR", b) },
    /* Batch35 — ecosystem/ozone/waste/rxntype + env/reactions FULL + fills */
    c10_env_13_1: { label: () => BI("Ecosystem & Its Components", "पारिस्थितिकी तंत्र व घटक"), mount: b => envLab("ecosystem", b) },
    c10_env_13_2: { label: () => BI("Food Chains, Webs & Trophic Levels", "खाद्य श्रृंखला, जाल व स्तर"), mount: b => envLab("ecosystem", b) },
    c10_env_13_5: { label: () => BI("Ozone Layer & Its Depletion", "ओज़ोन परत व उसका क्षरण"), mount: b => envLab("ozone", b) },
    c10_env_13_6: { label: () => BI("Biodegradable & Non-biodegradable Waste", "जैव-अपघटनीय व अजैव कचरा"), mount: b => envLab("waste", b) },
    c10_reactions_1_1: { label: () => BI("Chemical Changes & Evidence", "रासायनिक परिवर्तन व प्रमाण"), mount: b => chemLab("rxntype", b) },
    c10_reactions_1_3: { label: () => BI("Combination Reactions", "संयोजन अभिक्रियाएँ"), mount: b => chemLab("rxntype", b) },
    c10_reactions_1_4: { label: () => BI("Decomposition Reactions", "अपघटन अभिक्रियाएँ"), mount: b => chemLab("rxntype", b) },
    c10_reactions_1_6: { label: () => BI("Precipitation Reactions", "वर्षण अभिक्रियाएँ"), mount: b => chemLab("rxntype", b) },
    c10_reactions_1_8: { label: () => BI("Exothermic & Endothermic", "उष्माक्षेपी व एंडोथर्मिक"), mount: b => chemLab("rxntype", b) },
    c9_reproduction9_11_2: { label: () => BI("Sexual Reproduction in Plants", "पादपों में लैंगिक जनन"), mount: b => bioLab("pollination", b) },
    c9_reproduction9_11_2_4: { label: () => BI("Pollination Strategies & Success", "परागण रणनीतियाँ व सफलता"), mount: b => bioLab("pollination", b) },
    /* Batch36 — mirror/convexmirror/slab/lenses + light FULL + earth fill */
    mirror_spherical_mirrors_pole_foc: { label: () => BI("Spherical Mirrors · Pole, Focus, R = 2f", "गोलीय दर्पण · ध्रुव, फोकस, R = 2f"), mount: b => opticLab("mirror", b) },
    mirror_concave_mirror_table_9_1_o: { label: () => BI("Concave Mirror · Table 9.1 Images", "अवतल दर्पण · सारणी9.1 चित्र"), mount: b => opticLab("mirror", b) },
    mirror_convex_mirror_rear_view_an: { label: () => BI("Convex Mirror · Rear View", "उभय दर्पण · पश्च-दृश्य"), mount: b => opticLab("convexmirror", b) },
    slab_rectangular_glass_slab_lat: { label: () => BI("Glass Slab · Lateral Shift", "काँच की प्लेट · पार्श्व विस्थापन"), mount: b => opticLab("slab", b) },
    lens_spherical_lenses_convergin: { label: () => BI("Spherical Lenses · Converging & Diverging", "गोलीय लेंस · अभिसारी व अपसारी"), mount: b => opticLab("lenses", b) },
    c9_earth_13_1: { label: () => BI("Earth as an Interconnected System", "पृथ्वी — परस्पर जुड़ी प्रणाली"), mount: b => envLab("ecosystem", b) },
    /* Batch37 — electricity FULL */
    c10_electricity_11_2: { label: () => BI("Circuit Symbols & Diagrams", "परिपथ चिह्न व आरेख"), mount: b => circuitLab("symbols", b) },
    c10_electricity_11_8: { label: () => BI("Electric Power & Energy", "विद्युत शक्ति व ऊर्जा"), mount: b => circuitLab("power", b) },
    c10_electricity_11_9: { label: () => BI("Domestic Circuits & Safety", "घरेलू परिपथ व सुरक्षा"), mount: b => circuitLab("symbols", b) },
    /* Batch38 — ions/compounds/wind/cycles/nomenclature/models + FULL fills */
    c10_acids_2_1: { label: () => BI("Acids & Bases: Properties", "अम्ल व क्षार: गुण"), mount: b => chemLab("ions", b) },
    c10_acids_2_2: { label: () => BI("H⁺ and OH⁻ Ions in Water", "जल में H⁺ व OH⁻ आयन"), mount: b => chemLab("ions", b) },
    c10_acids_2_7: { label: () => BI("Common Salt & Sodium Hydroxide", "साधारण लवण व सोडियम हाइड्रोक्साइड"), mount: b => chemLab("compounds", b) },
    c10_acids_2_8: { label: () => BI("Bleaching Powder, Baking & Washing Soda", "ब्लीचिंग पाउडर, बेकिंग व वॉशिंग सोडा"), mount: b => chemLab("compounds", b) },
    c10_acids_2_9: { label: () => BI("Plaster of Paris & Water of Crystallisation", "प्लास्टर ऑफ़ पेरिस व स्फटिक जल"), mount: b => chemLab("compounds", b) },
    c9_earth_13_3: { label: () => BI("Differential Heating & Surface", "भिन्न तापन व सतह"), mount: b => earthLab("wind", b) },
    c9_earth_13_4: { label: () => BI("Winds from Differential Warming", "ताप-अंतर से पवनें"), mount: b => earthLab("wind", b) },
    c9_earth_13_7: { label: () => BI("The Nitrogen Cycle", "नाइट्रोजन चक्र"), mount: b => earthLab("cycles", b) },
    c9_earth_13_9: { label: () => BI("Human Impact on Earth's System", "पृथ्वी प्रणाली पर मानव प्रभाव"), mount: b => envLab("ozone", b) },
    nomenclature_naming_a_carbon_compound: { label: () => BI("Naming a Carbon Compound", "कार्बन यौगिक का नाम"), mount: b => carbonLab("nomenclature", b) },
    c9_atom_8_1: { label: () => BI("Rediscovering Atomic Roots", "परमाणु जड़ों की खोज"), mount: b => atomLab("models", b) },
    c9_atom_8_2: { label: () => BI("Journey Through Atomic Models", "परमाणु मॉडल यात्रा"), mount: b => atomLab("models", b) },
    c9_atom_8_2_1: { label: () => BI("Thomson's Model of an Atom", "थॉमसन का परमाणु मॉडल"), mount: b => atomLab("models", b) },
    c9_atomic_foundations_9_3: { label: () => BI("Dalton's Atomic Theory", "डाल्टन का परमाणु सिद्धांत"), mount: b => atomLab("models", b) },
    /* Batch39 — levels/care/newlands/forests/metals + FULL fills */
    c9_tissues_3_2_plant_vs_animal_tissues: { label: () => BI("Cell Wall & Flexibility", "कोशिका भित्ति और लचीलापन"), mount: b => cellLab("wall", b) },
    c9_tissues_3_11_sclerenchyma: { label: () => BI("Sclerenchyma: Mechanical Strength", "स्क्लेरेन्काइमा: यांत्रिक शक्ति"), mount: b => tissueLab("types", b, "scleren") },
    c9_tissues_3_25: { label: () => BI("Injury, Posture & Exercise", "चोट, मुद्रा व व्यायाम"), mount: b => tissueLab("care", b) },
    c10_periodic_P_2: { label: () => BI("Newlands' Law of Octaves", "न्यूलैंड्स का आवर्ती आठक नियम"), mount: b => periodLab("newlands", b) },
    c10_sustainable_M_2: { label: () => BI("Forest & Wildlife Conservation", "वन व वन्यजीव संरक्षण"), mount: b => envLab("forests", b) },
    c10_metals_3_1: { label: () => BI("Physical Properties: Metals & Non-metals", "भौतिक गुण: धातु व अधातु"), mount: b => chemLab("metals", b) },
    /* Batch40 — heart/excrete/actions/method/fertilisation/animals + FULL fills */
    c10_life_5_8: { label: () => BI("Human Circulatory System", "मानव परिसंचरण तंत्र"), mount: b => lifeLab("heart", b) },
    c10_life_5_9: { label: () => BI("Excretion in Plants & Humans", "पादप व मानव में उत्सर्जन"), mount: b => lifeLab("excrete", b) },
    c10_control_6_6: { label: () => BI("Voluntary, Involuntary & Autonomic Actions", "इच्छाकृत, अनैच्छिक व स्वायत्त क्रियाएँ"), mount: b => nerveLab("actions", b) },
    c9_exploration_1_1: { label: () => BI("Science Begins with Observation", "विज्ञान अवलोकन से शुरू"), mount: b => explLab("method", b) },
    c9_exploration_1_2: { label: () => BI("Focused Questions Guide Investigation", "केंद्रित प्रश्न जाँच चलाते"), mount: b => explLab("method", b) },
    c9_exploration_1_3: { label: () => BI("Precise Scientific Language", "सटीक वैज्ञानिक भाषा"), mount: b => explLab("method", b) },
    c9_exploration_1_5: { label: () => BI("Models Connect Unseen to Seen", "मॉडल अदृश्य को दृश्य जोड़ते"), mount: b => explLab("method", b) },
    c9_exploration_1_6: { label: () => BI("Science Links Maths, Tech & Society", "विज्ञान गणित, प्रौद्योगिकी व समाज जोड़ता"), mount: b => explLab("method", b) },
    c9_reproduction9_11_2_5: { label: () => BI("Fertilisation & Seed Formation", "निषेचन व बीज निर्माण"), mount: b => plantLab("fertilisation", b) },
    c9_reproduction9_11_3: { label: () => BI("Sexual Reproduction in Animals", "जंतुओं में लैंगिक प्रजनन"), mount: b => bioLab("animals", b) },
    /* Batch41 — human/health/evolution + final FULL fills (X-policy covered clinically) */
    c9_reproduction9_11_5: { label: () => BI("Reproduction in Human Beings", "मानवों में प्रजनन"), mount: b => bioLab("human", b) },
    c9_reproduction9_11_5_1: { label: () => BI("Reproductive Maturity (Puberty)", "प्रजनन परिपक्वता (किशोरावस्था)"), mount: b => bioLab("human", b) },
    c9_reproduction9_11_5_2: { label: () => BI("Male Reproductive System", "नर प्रजनन तंत्र"), mount: b => bioLab("human", b) },
    c9_reproduction9_11_5_3: { label: () => BI("Female Reproductive System", "मादा प्रजनन तंत्र"), mount: b => bioLab("human", b) },
    c9_reproduction9_11_5_4: { label: () => BI("How Reproductive Cells Are Made", "प्रजनन कोशिकाएँ कैसे बनती"), mount: b => bioLab("human", b) },
    c9_reproduction9_11_5_5: { label: () => BI("When a Sperm Meets an Egg", "शुक्राणु–अंडा मिलन"), mount: b => bioLab("human", b) },
    c9_reproduction9_11_5_6: { label: () => BI("When an Egg Is Not Fertilised", "अनिषेचित अंडा — मासिक धर्म"), mount: b => bioLab("human", b) },
    c9_reproduction9_11_5_7: { label: () => BI("Pregnancy and Childbirth", "गर्भावस्था व प्रसव"), mount: b => bioLab("human", b) },
    c9_reproduction9_11_5_8: { label: () => BI("Mother's Health in Pregnancy", "गर्भ में माँ का स्वास्थ्य"), mount: b => bioLab("human", b) },
    c9_reproduction9_11_5_9: { label: () => BI("What Sexual Maturity Means", "लैंगिक परिपक्वता का अर्थ"), mount: b => bioLab("human", b) },
    c9_reproduction9_11_5_10: { label: () => BI("Preventing Pregnancy & Infection", "गर्भ व संक्रमण रोकथाम"), mount: b => bioLab("health", b) },
    c10_repro_7_5: { label: () => BI("Human Male Reproductive System", "मानव नर प्रजनन तंत्र"), mount: b => bioLab("human", b) },
    c10_repro_7_6: { label: () => BI("Human Female Reproductive System", "मानव मादा प्रजनन तंत्र"), mount: b => bioLab("human", b) },
    c10_repro_7_7: { label: () => BI("Fertilisation, Embryo & Menstrual Cycle", "निषेचन, भ्रूण व मासिक चक्र"), mount: b => bioLab("human", b) },
    c10_repro_7_8: { label: () => BI("Reproductive Health & Contraception", "प्रजनन स्वास्थ्य व गर्भनिरोधन"), mount: b => bioLab("health", b) },
    c10_repro_7_9: { label: () => BI("HIV, AIDS & Women's Health", "HIV, AIDS व महिला स्वास्थ्य"), mount: b => bioLab("health", b) },
    c10_heredity_8_7: { label: () => BI("Evolution: Evidence & Formative", "विकास: प्रमाण व रचनात्मक"), mount: b => bioLab("evolution", b) },
    /* Batch42 — final2: infectious spread + treatment/prevention →288/288 */
    flow_means_of_spread_of_infecti: { label: () => BI("Means of Spread of Infection", "संक्रमण फैलने के मार्ग"), mount: b => healthLab("spread", b) },
    stack_treatment_prevention_immun: { label: () => BI("Treatment, Prevention & Immunisation", "उपचार, रोकथाम व टीकाकरण"), mount: b => healthLab("spread", b) }
  });
  let overlay = null, returnFocus = null, teardown = null;

  function close() {
    if (!overlay) return;
    const node = overlay; overlay = null;
    if (teardown) { try { teardown(); } catch (e) {} teardown = null; }
    node.remove();
    if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }

  function open(id) {
    const lab = LABS[id];
    if (!lab || typeof document === "undefined") return;
    if (overlay) close();
    returnFocus = document.activeElement;
    overlay = document.createElement("div");
    overlay.className = "simmodal";
    overlay.innerHTML =
      '<section class="simmodal-dialog" role="dialog" aria-modal="true" aria-labelledby="simModalTitle">' +
      '<div class="simmodal-head"><h2 id="simModalTitle">' + lab.label() + '</h2>' +
      '<button type="button" class="simmodal-close" aria-label="Close · बंद करें">×</button></div>' +
      '<div class="simmodal-body"></div></section>';
    document.body.appendChild(overlay);
    teardown = lab.mount(overlay.querySelector(".simmodal-body")) || null;
    overlay.querySelector(".simmodal-close").onclick = close;
    overlay.addEventListener("click", e => { if (e.target === overlay) close(); });
    overlay.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key === "Tab") {
        const f = [...overlay.querySelectorAll('button,input,[tabindex]:not([tabindex="-1"])')].filter(el => el.getClientRects().length);
        const i = f.indexOf(document.activeElement);
        if (f.length && ((e.shiftKey && i <= 0) || (!e.shiftKey && i === f.length - 1) || i < 0)) {
          e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus();
        }
      }
    });
    overlay.querySelector(".simmodal-close").focus({ preventScroll: true });
  }

  /* ----------------------------- Ohm's law lab ----------------------------- */
  function ohmsLaw(body) {
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Ohm’s law circuit · ओम का नियम परिपथ"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + BI("Move the sliders — everything follows.", "स्लाइडर खिसकाएँ — सब साथ बदलें।") + '</p>' +
      '<label class="sim-ctl"><span>' + BI("Potential difference V", "विभवांतर V") + '</span>' +
      '<input type="range" min="1" max="12" step="0.5" value="6"><output>6 V</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Resistance R", "प्रतिरोध R") + '</span>' +
      '<input type="range" min="2" max="20" step="1" value="6"><output>6 Ω</output></label>' +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>1.00 A</b><span>' + BI("Current I", "धारा I") + '</span></div>' +
      '<div class="sim-read"><b>6.0 W</b><span>' + BI("Power P", "शक्ति P") + '</span></div>' +
      '</div>' +
      '<div class="sim-eq">V = IR → 6 V = 1 A × 6 Ω</div>' +
      '<canvas class="sim-graph" role="img" aria-label="V–I graph · V–I आलेख"></canvas>' +
      '<p class="sim-cap">' + BI("Straight line, slope = R", "सीधी रेखा, ढाल = R") + '</p>' +
      '</div>';

    const host = body.querySelector(".sim-circuit");
    const cv = host.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const gcv = body.querySelector(".sim-graph"), gctx = gcv.getContext("2d");
    const ctl = [...body.querySelectorAll('input[type="range"]')];
    const sV = ctl[0], sR = ctl[1];
    const outV = sV.nextElementSibling, outR = sR.nextElementSibling;
    const reads = body.querySelectorAll(".sim-read b"), eq = body.querySelector(".sim-eq");
    const LW = 640, LH = 400, GW = 300, GH = 180;
    let V = 6, R = 6, I = 1, dash = 0, last = performance.now(), raf = 0;
    let scale = 1, gscale = 1;

    /* realistic WebGL bench when three.js + WebGL are here, flat circuit otherwise */
    let bench = null;
    try { bench = initBench(host); } catch (e) { bench = null; }
    if (bench) cv.remove();

    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!bench) {
        const bw = host.clientWidth, bh = host.clientHeight;
        if (bw > 0 && bh > 0) {
          scale = Math.min(bw / LW, bh / LH);
          cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
          cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
          ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        }
      } else bench.resize();
      const gw = gcv.parentElement.clientWidth;
      if (gw > 0) {
        gscale = Math.max(0.5, (gw - 8) / GW);
        gcv.style.width = (GW * gscale) + "px"; gcv.style.height = (GH * gscale) + "px";
        gcv.width = Math.round(GW * gscale * dpr); gcv.height = Math.round(GH * gscale * dpr);
        gctx.setTransform(gscale * dpr, 0, 0, gscale * dpr, 0, 0);
      }
      if (bench) drawGraph(); else { drawCircuit(); drawGraph(); }
    }

    /* ------------------------- flat fallback circuit ------------------------ */
    const SEG = [[80, 80, 560, 80], [560, 80, 560, 320], [560, 320, 80, 320], [80, 320, 80, 80]];
    const PERIM = SEG.reduce((n, s) => n + Math.hypot(s[2] - s[0], s[3] - s[1]), 0);
    function ptAt(d) {
      d = ((d % PERIM) + PERIM) % PERIM;
      for (const [x0, y0, x1, y1] of SEG) {
        const len = Math.hypot(x1 - x0, y1 - y0);
        if (d <= len) { const t = d / len; return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]; }
        d -= len;
      }
      return [80, 80];
    }
    function gauge(x, y, r, val, max, letter, unit, unitBelow) {
      /* glass meter: metal bezel, shaded face, specular sweep */
      ctx.save();
      try {
        ctx.beginPath(); ctx.arc(x, y, r + 3, 0, Math.PI * 2);
        ctx.fillStyle = "#22384c"; ctx.fill();
        const face = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, 2, x, y, r);
        face.addColorStop(0, "#1d405f"); face.addColorStop(0.6, "#122c44"); face.addColorStop(1, "#0b1d30");
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = face; ctx.fill();
        const spec = ctx.createLinearGradient(x - r, y - r, x + r, y + r * 0.4);
        spec.addColorStop(0, "rgba(255,255,255,.28)");
        spec.addColorStop(0.45, "rgba(255,255,255,.05)");
        spec.addColorStop(1, "rgba(255,255,255,0)");
        ctx.beginPath(); ctx.arc(x, y, r - 1, 0, Math.PI * 2);
        ctx.fillStyle = spec; ctx.fill();
      } catch (e) {
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = "#0d2135"; ctx.fill();
      }
      ctx.strokeStyle = "#eaf6ff"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.restore();
      const a = (-120 + Math.min(1, Math.max(0, val / max)) * 240) * Math.PI / 180;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin(a) * (r - 7), y - Math.cos(a) * (r - 7));
      ctx.strokeStyle = "#ff7b72"; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fillStyle = "#eaf6ff"; ctx.fill();
      ctx.font = "700 13px Arial,sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = "#9be7ff"; ctx.fillText(letter, x, y + r - 6);
      ctx.font = "700 13px Arial,sans-serif"; ctx.fillStyle = "#ffd166";
      ctx.fillText(unit, x, unitBelow ? y + r + 44 : y - r - 8);
    }
    function drawCircuit() {
      ctx.clearRect(0, 0, LW, LH);
      sceneBG(ctx, LW, LH);
      neon(ctx, () => ctx.rect(80, 80, 480, 240), "#7fd0ef", 3);
      ctx.fillStyle = "#ffd166"; ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 6;
      for (let i = 0; i < 12; i++) {
        const [x, y] = ptAt(dash + i * (PERIM / 12));
        ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;
      /* battery: crisp cell with glow rim */
      ctx.fillStyle = "#0a1826"; ctx.fillRect(72, 186, 16, 30);
      ctx.strokeStyle = "#eaf6ff"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(60, 194); ctx.lineTo(100, 194); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(71, 210); ctx.lineTo(89, 210); ctx.stroke();
      ctx.save(); ctx.shadowColor = "#9be7ff"; ctx.shadowBlur = 8;
      ctx.strokeStyle = "rgba(234,246,255,.9)"; ctx.lineWidth = 1.5;
      ctx.strokeRect(72.5, 186.5, 15, 29); ctx.restore();
      ctx.font = "700 13px Arial,sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#9be7ff";
      ctx.fillText(V + " V", 104, 174);
      gauge(320, 80, 26, I, 6, "A", I.toFixed(2) + " A");
      ctx.fillStyle = "#0a1826"; ctx.fillRect(549, 152, 22, 96);
      neon(ctx, () => {
        ctx.moveTo(560, 155);
        [[570, 165], [550, 175], [570, 185], [550, 195], [570, 205], [550, 215], [570, 225], [550, 235], [560, 245]]
          .forEach(p => ctx.lineTo(p[0], p[1]));
      }, "#eaf6ff", 2.5);
      ctx.textAlign = "right"; ctx.fillStyle = "#9be7ff";
      ctx.fillText("R = " + R + " Ω", 634, 142);
      ctx.beginPath();
      ctx.moveTo(560, 158); ctx.lineTo(452, 158); ctx.lineTo(452, 174);
      ctx.moveTo(560, 242); ctx.lineTo(452, 242); ctx.lineTo(452, 226);
      ctx.strokeStyle = "#7fd0ef"; ctx.lineWidth = 2.5; ctx.stroke();
      gauge(452, 200, 26, V, 12, "V", V + " V", true);
      ctx.textAlign = "left"; ctx.font = "700 16px Georgia,serif"; ctx.fillStyle = "#557a99";
      ctx.fillText("V = IR", 92, 364);
    }

    /* -------------------------------- V–I graph ---------------------------- */
    function drawGraph() {
      gctx.clearRect(0, 0, GW, GH);
      sceneBG(gctx, GW, GH);
      const x0 = 40, y0 = 148, pw = 246, ph = 132;
      const px = i => x0 + (i / 6) * pw, py = v => y0 - (v / 12) * ph;
      gctx.strokeStyle = "#1d3b52"; gctx.lineWidth = 1;
      for (let i = 1; i <= 6; i++) { gctx.beginPath(); gctx.moveTo(px(i), y0); gctx.lineTo(px(i), y0 - ph); gctx.stroke(); }
      for (let v = 3; v <= 12; v += 3) { gctx.beginPath(); gctx.moveTo(x0, py(v)); gctx.lineTo(x0 + pw, py(v)); gctx.stroke(); }
      gctx.strokeStyle = "#7fa4c0"; gctx.lineWidth = 1.5;
      gctx.beginPath(); gctx.moveTo(x0, y0 - ph); gctx.lineTo(x0, y0); gctx.lineTo(x0 + pw, y0); gctx.stroke();
      gctx.font = "10px Arial,sans-serif"; gctx.fillStyle = "#7fa4c0"; gctx.textAlign = "center";
      for (let i = 1; i <= 6; i++) gctx.fillText(String(i), px(i), y0 + 12);
      gctx.textAlign = "right";
      for (let v = 3; v <= 12; v += 3) gctx.fillText(String(v), x0 - 5, py(v) + 3);
      gctx.textAlign = "left"; gctx.fillText("I (A)", x0 + pw - 26, y0 + 24);
      gctx.save(); gctx.translate(13, y0 - ph + 38); gctx.rotate(-Math.PI / 2); gctx.fillText("V (V)", 0, 0); gctx.restore();
      const iEnd = Math.min(6, 12 / R);
      gctx.beginPath(); gctx.moveTo(px(0), py(0)); gctx.lineTo(px(iEnd), py(R * iEnd));
      gctx.strokeStyle = "#4fd1a5"; gctx.lineWidth = 2.5; gctx.stroke();
      gctx.setLineDash([4, 4]); gctx.strokeStyle = "rgba(255,209,102,.55)"; gctx.lineWidth = 1;
      gctx.beginPath(); gctx.moveTo(px(I), y0); gctx.lineTo(px(I), py(V)); gctx.lineTo(x0, py(V)); gctx.stroke();
      gctx.setLineDash([]);
      gctx.beginPath(); gctx.arc(px(I), py(V), 5, 0, Math.PI * 2);
      gctx.fillStyle = "#ffd166"; gctx.shadowColor = "#ffd166"; gctx.shadowBlur = 7; gctx.fill(); gctx.shadowBlur = 0;
    }

    function update() {
      V = +sV.value; R = +sR.value; I = V / R;
      outV.textContent = V + " V"; outR.textContent = R + " Ω";
      reads[0].textContent = I.toFixed(2) + " A";
      reads[1].textContent = (V * I).toFixed(1) + " W";
      eq.textContent = "V = IR → " + V + " V = " + I.toFixed(2) + " A × " + R + " Ω";
      if (bench) bench.set(V, R, I); else drawCircuit();
      drawGraph();
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (bench) bench.tick(dt, I);
      else { dash += dt * (36 + I * 44); drawCircuit(); }
      raf = requestAnimationFrame(frame);
    }
    ctl.forEach(c => c.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(host);
    fit(); update();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ctl.forEach(c => c.removeEventListener("input", update));
      if (bench) { try { bench.dispose(); } catch (e) {} }
    };
  }

  /* ========================== mirror ray lab ============================= */
  /* NCERT sign convention: light runs left → right, the mirror sits at the
     pole on the right, u is always negative, f < 0 concave / f > 0 convex.
     Three construction rays (parallel→F, through F→parallel, through C→back)
     all pass through the image; virtual parts are drawn dashed behind the
     mirror. Static scene with marching dashes so the light looks alive. */
  function mirrorLab(body) {
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Mirror ray diagram · दर्पण किरण आरेख"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + BI("Move the object, switch the mirror — the rays follow the rules.", "वस्तु खिसकाएँ, दर्पण बदलें — किरणें नियम पर चलेंगी।") + '</p>' +
      '<div class="sim-seg" role="group" aria-label="Mirror type · दर्पण प्रकार">' +
      '<button type="button" data-m="c" aria-pressed="true">' + BI("Concave", "अवतल") + '</button>' +
      '<button type="button" data-m="v" aria-pressed="false">' + BI("Convex", "उत्तल") + '</button></div>' +
      '<label class="sim-ctl"><span>' + BI("Object distance u", "वस्तु दूरी u") + '</span>' +
      '<input type="range" min="6" max="60" step="1" value="30"><output>u = −30</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Focal length f", "फोकस दूरी f") + '</span>' +
      '<input type="range" min="5" max="15" step="1" value="10"><output>f = −10</output></label>' +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>−15.0</b><span>' + BI("Image distance v", "प्रतिबिम्ब दूरी v") + '</span></div>' +
      '<div class="sim-read"><b>−0.50</b><span>' + BI("Magnification m", "आवर्धन m") + '</span></div></div>' +
      '<div class="sim-eq">1/f = 1/v + 1/u</div>' +
      '<div class="sim-nature"></div>' +
      '<p class="sim-cap">' + BI("NCERT signs: light travels left → right", "NCERT चिह्न: प्रकाश बाएँ → दाएँ") + '</p>' +
      '</div>';

    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ctl = [...body.querySelectorAll('input[type="range"]')];
    const sU = ctl[0], sF = ctl[1];
    const outU = sU.nextElementSibling, outF = sF.nextElementSibling;
    const seg = [...body.querySelectorAll(".sim-seg button")];
    const reads = body.querySelectorAll(".sim-read b");
    const eq = body.querySelector(".sim-eq"), nature = body.querySelector(".sim-nature");
    const LW = 640, LH = 400, mx = 520, cy = 196, H = 2.5;
    let conc = true, U = 30, F = 10, v = -15, m = -0.5, finV = true;
    let S = 8, dash = 0, last = performance.now(), raf = 0, scale = 1;

    const neg = x => "−" + Math.abs(x);
    const signed = (x, d) => (x < 0 ? "−" : "+") + Math.abs(x).toFixed(d);
    const fmtv = x => (x < 0 ? "−" : "+") + Math.abs(x).toFixed(1);

    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }

    function draw() {
      const f = conc ? -F : F, u = -U;
      const inv = 1 / f - 1 / u;
      finV = Math.abs(inv) > 1e-9 && Math.abs(1 / inv) <= 60;
      v = Math.abs(inv) > 1e-9 ? 1 / inv : Infinity;
      m = isFinite(v) ? -v / u : Infinity;
      const mh = finV ? m * H : null;
      const y2 = H * f / (f - u);
      const y3ok = Math.abs(2 * f - u) > 0.5;
      const y3 = y3ok ? H * 2 * f / (2 * f - u) : null;
      const vis = Math.max(U, finV ? Math.abs(v) : 0, 2 * F, 10);
      const tall = Math.max(H, finV ? Math.abs(mh) : 0, Math.abs(y2), y3ok ? Math.abs(y3) : 0);
      S = Math.min((mx - 66) / vis, (cy - 46) / (tall + 1.1));
      const X = q => mx + q * S, Y = q => cy - q * S;
      const xL = (34 - mx) / S; /* left canvas edge in units */

      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);

      /* principal axis + pole / focus / centre ticks */
      neon(c, () => { c.moveTo(24, cy); c.lineTo(LW - 16, cy); }, "#5b87a8", 1.5);
      c.fillStyle = "#9fc3dd"; c.font = "600 13px Arial,sans-serif"; c.textAlign = "center";
      const tick = (qu, lab) => {
        const px = X(qu);
        if (px < 30 || px > mx - 4) return;
        c.strokeStyle = "#9fc3dd"; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(px, cy - 7); c.lineTo(px, cy + 7); c.stroke();
        c.fillStyle = "#cfe3f5"; c.fillText(lab, px, cy + 24);
      };
      tick(0, "P"); tick(f, "F"); if (Math.abs(2 * f) < vis) tick(2 * f, "C");

      /* mirror: concave ")" hatched on the back-right, convex "(" back-left */
      const yM = Math.min(tall + 0.7, (cy - 26) / S);
      neon(c, () => {
        for (let i = -14; i <= 14; i++) {
          const yu = (i / 14) * yM;
          const xu = conc ? 2 * f + Math.sqrt(Math.max(0, 4 * f * f - yu * yu))
                          : 2 * f - Math.sqrt(Math.max(0, 4 * f * f - yu * yu));
          const px = X(xu), py = Y(yu);
          i === -14 ? c.moveTo(px, py) : c.lineTo(px, py);
        }
      }, "#d7ecff", 4);
      c.strokeStyle = "#5b7893"; c.lineWidth = 2;
      for (let i = -6; i <= 6; i++) {
        const yu = (i / 6) * yM * 0.94;
        const xu = conc ? 2 * f + Math.sqrt(Math.max(0, 4 * f * f - yu * yu))
                        : 2 * f - Math.sqrt(Math.max(0, 4 * f * f - yu * yu));
        const px = X(xu), py = Y(yu);
        c.beginPath(); c.moveTo(px, py); c.lineTo(px + (conc ? 11 : -11), py + 7); c.stroke();
      }

      /* three construction rays — incident solid, reflected solid on the real
         side, dashed where the eye only traces them behind the mirror */
      const ray = (pts, dashed) => {
        if (!pts || pts.length < 2) return;
        c.save();
        c.strokeStyle = "#8fe3ff"; c.lineWidth = 2.2;
        c.shadowColor = "#4ac6ff"; c.shadowBlur = 6;
        if (dashed) { c.setLineDash([7, 6]); c.shadowBlur = 0; c.globalAlpha = 0.9; }
        else { c.setLineDash([12, 8]); c.lineDashOffset = -dash; }
        c.beginPath();
        c.moveTo(X(pts[0][0]), Y(pts[0][1]));
        for (let i = 1; i < pts.length; i++) c.lineTo(X(pts[i][0]), Y(pts[i][1]));
        c.stroke();
        c.restore();
      };
      const inc = [[u, H], [0, H]];
      ray(inc); ray([[u, H], [0, y2]]);
      if (y3ok) ray([[u, H], [0, y3]]);
      /* R1: mirror → through F, on to the image (or the left edge) */
      if (finV && v < 0) ray([[0, H], [v, mh]]);
      else ray([[0, H], [xL, H * (1 - xL / f)]]);
      if (finV && v > 0) ray([[0, H], [v, mh]], true);
      /* R2: mirror → parallel, on to the image */
      if (finV && v < 0) ray([[0, y2], [v, mh]]);
      else ray([[0, y2], [xL, y2]]);
      if (finV && v > 0) ray([[0, y2], [v, mh]], true);
      /* R3: back along itself; dashed continuation when the image hides behind */
      if (y3ok && finV && v > 0) ray([[0, y3], [v, mh]], true);

      /* object and image arrows (image dashed when virtual) */
      c.setLineDash([]);
      const arrow = (x0, hTop, color, dashed, lab) => {
        const px = X(x0), py = Y(hTop);
        c.save();
        if (dashed) c.setLineDash([6, 5]);
        c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 3;
        c.shadowColor = color; c.shadowBlur = 9;
        c.beginPath(); c.moveTo(px, cy); c.lineTo(px, py); c.stroke();
        c.shadowBlur = 0;
        const dir = hTop >= 0 ? -1 : 1;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(px - 6, py + dir * 10);
        c.lineTo(px + 6, py + dir * 10);
        c.closePath(); c.fill();
        c.restore();
        c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(lab, px + (x0 < u / 2 ? -14 : 14), py + (hTop >= 0 ? -4 : 14));
      };
      arrow(u, H, "#ff8a5c", false, "O");
      if (finV) arrow(v, mh, "#4fd1a5", v > 0, "I");

      /* dimension brackets under the axis, textbook style */
      const dim = (x0, lab, color) => {
        const a = X(x0), b = X(0), yd = cy + 66;
        c.strokeStyle = color; c.lineWidth = 1.2;
        c.save(); c.setLineDash([4, 4]); c.globalAlpha = 0.8;
        c.beginPath(); c.moveTo(a, cy + 8); c.lineTo(a, yd); c.stroke();
        c.restore();
        c.beginPath(); c.moveTo(a, yd); c.lineTo(b, yd); c.stroke();
        [a, b].forEach(px => { c.beginPath(); c.moveTo(px, yd - 5); c.lineTo(px, yd + 5); c.stroke(); });
        c.fillStyle = color; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(lab, (a + b) / 2, yd - 9);
      };
      dim(u, "u = " + neg(U), "#ffd166");
      if (finV) dim(v, "v = " + fmtv(v), v < 0 ? "#8fe3ff" : "#4fd1a5");

      if (!finV) {
        c.fillStyle = "#ff9d8a"; c.font = "700 16px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("u = f  →  image at infinity", "u = f  →  प्रतिबिम्ब अनंत पर"), mx - 150, cy - 46);
      }
    }

    function update() {
      U = +sU.value; F = +sF.value;
      outU.textContent = "u = " + neg(U);
      outF.textContent = "f = " + (conc ? neg(F) : "+" + F);
      draw();
      const fin = finV && isFinite(v);
      reads[0].textContent = fin ? fmtv(v) : "∞";
      reads[1].textContent = fin ? signed(m, 2) : "∞";
      nature.textContent = !fin
        ? BI("At infinity", "अनंत पर")
        : v < 0 ? BI("Real, inverted", "वास्तविक, उल्टा")
                : BI("Virtual, erect", "आभासी, सीधा");
      eq.textContent = fin
        ? "1/(" + (conc ? neg(F) : "+" + F) + ") = 1/(" + reads[0].textContent + ") + 1/(" + neg(U) + ")"
        : "1/f = 1/v + 1/u → v = ∞";
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      dash += dt * 42;
      draw();
      raf = requestAnimationFrame(frame);
    }
    ctl.forEach(c => c.addEventListener("input", update));
    seg.forEach(b => b.addEventListener("click", () => {
      conc = b.dataset.m === "c";
      seg.forEach(x => x.setAttribute("aria-pressed", String(x.dataset.m === (conc ? "c" : "v"))));
      update();
    }));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    fit(); update();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ctl.forEach(c => c.removeEventListener("input", update));
      /* the toggle buttons die with the overlay DOM — nothing else to free */
    };
  }

  /* =========================== matter labs =============================== */
  /* Chapter-wise batch1 (c9_matter): one particle engine, four modes —
     states (T drives solid/liquid/gas), diffusion (random walk, % mixed),
     evaporative cooling (escape + temperature feedback), side-by-side compare. */
  function matterLab(mode, body) {
    const hint = {
      states: BI("Drag the temperature — watch the particles rearrange.", "ताप खिसकाएँ — कणों को नया ढाँचा लेते देखें।"),
      diffusion: BI("Scent spreads by random motion. Warmer = faster.", "गंध यादृच्छिक गति से फैलती है। गर्म = तेज़।"),
      evaporation: BI("Fast surface particles escape and cool the rest.", "तेज़ सतह कण छूटकर शेष को ठंडा करते हैं।"),
      compare: BI("Three states, one particle model — side by side.", "तीन अवस्थाएँ, एक कण मॉडल — साथ-साथ।")
    }[mode];
    let controls = "";
    if (mode === "states") controls =
      '<label class="sim-ctl"><span>' + BI("Temperature T", "ताप T") + '</span>' +
      '<input type="range" min="-20" max="150" step="1" value="25"><output>25 °C</output></label>';
    if (mode === "diffusion") controls =
      '<label class="sim-ctl"><span>' + BI("Temperature T", "ताप T") + '</span>' +
      '<input type="range" min="0" max="100" step="1" value="25"><output>25 °C</output></label>' +
      '<div class="sim-seg"><button type="button" data-act="reset">' + BI("Reset", "फिर से") + '</button></div>';
    if (mode === "evaporation") controls =
      '<label class="sim-ctl"><span>' + BI("Water temperature", "जल का ताप") + '</span>' +
      '<input type="range" min="10" max="90" step="1" value="45"><output>45 °C</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Wind", "हवा") + '</span>' +
      '<input type="range" min="0" max="3" step="1" value="0"><output>0</output></label>' +
      '<div class="sim-seg"><button type="button" data-act="reset">' + BI("Refill", "फिर भरें") + '</button></div>';
    const cards = mode === "compare"
      ? '<div class="sim-cards">' +
        '<div class="sim-card"><b>' + BI("Solid", "ठोस") + '</b> · ' + BI("fixed shape & volume", "निश्चित आकार व आयतन") + '</div>' +
        '<div class="sim-card"><b>' + BI("Liquid", "तरल") + '</b> · ' + BI("fixed volume, flows", "निश्चित आयतन, प्रवाह") + '</div>' +
        '<div class="sim-card"><b>' + BI("Gas", "गैस") + '</b> · ' + BI("expands to fill", "विस्तार कर भरती है") + '</div></div>'
      : "";
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Particle simulation · कण अनुकरण"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      (mode === "compare" ? cards :
        '<div class="sim-reads">' +
        '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
        '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
        '<div class="sim-eq"></div><div class="sim-nature"></div>') +
      '<p class="sim-cap">' + BI("Every gas is mostly empty space", "गैस ज़्यादातर खाली जगह है") + '</p>' +
      '</div>';

    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r => r.nextElementSibling);
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const LW = 640, LH = 400;
    const BOX = { x: 74, y: 54, w: 492, h: 300 };
    let scale = 1, raf = 0, last = performance.now(), t0 = performance.now();
    let T = mode === "evaporation" ? 45 : mode === "diffusion" ? 25 : 25;
    let wind = 0, escaped = 0, ps = [], vapor = [];

    const rnd = (a, b) => a + Math.random() * (b - a);
    function seed() {
      ps = []; vapor = []; escaped = 0; t0 = performance.now();
      if (mode === "states") {
        const cols = 12, rows = 8;
        for (let i = 0; i < cols * rows; i++) {
          ps.push({ x: BOX.x + 40 + (i % cols) * ((BOX.w - 80) / (cols - 1)),
                    y: BOX.y + 60 + Math.floor(i / cols) * ((BOX.h - 110) / (rows - 1)),
                    vx: 0, vy: 0, sx: 0, sy: 0, alive: true });
        }
        ps.forEach(p => { p.sx = p.x; p.sy = p.y; });
      } else if (mode === "diffusion") {
        for (let i = 0; i < 60; i++) ps.push({ x: rnd(BOX.x + 8, BOX.x + BOX.w / 2 - 8), y: rnd(BOX.y + 8, BOX.y + BOX.h - 8), vx: 0, vy: 0, kind: 1, alive: true });
        for (let i = 0; i < 55; i++) ps.push({ x: rnd(BOX.x + BOX.w / 2 + 8, BOX.x + BOX.w - 8), y: rnd(BOX.y + 8, BOX.y + BOX.h - 8), vx: 0, vy: 0, kind: 0, alive: true });
      } else if (mode === "evaporation") {
        for (let i = 0; i < 90; i++) ps.push({ x: rnd(BOX.x + 10, BOX.x + BOX.w - 10), y: rnd(BOX.y + BOX.h * 0.6, BOX.y + BOX.h - 8), vx: rnd(-20, 20), vy: rnd(-20, 20), alive: true });
      } else {
        /* compare: three chambers share one list via chamber index */
        for (let ch = 0; ch < 3; ch++) {
          const cx = 60 + ch * 180;
          for (let i = 0; i < 30; i++) {
            ps.push({ ch, x: cx + 24 + (i % 6) * 22, y: 90 + Math.floor(i / 6) * 34,
                      vx: 0, vy: 0, sx: cx + 24 + (i % 6) * 22, sy: 90 + Math.floor(i / 6) * 34, alive: true });
          }
        }
      }
    }

    function step(dt, now) {
      const alive = ps.filter(p => p.alive);
      if (mode === "states") {
        const st = T < 0 ? 0 : T < 100 ? 1 : 2;
        const k = st === 0 ? 34 : st === 1 ? 9 : 0;
        const damp = st === 0 ? 0.86 : 0.94;
        const jit = st === 0 ? (T + 30) * 0.9 : st === 1 ? (T + 5) * 1.6 : 0;
        if (st < 2) {
          /* slots: rigid lattice for solid, settled lower rows for liquid */
          const rowsN = st === 0 ? 8 : 5;
          alive.forEach((p, i) => {
            const col = i % 12, row = Math.floor(i / 12) % rowsN;
            const sx = BOX.x + 40 + col * ((BOX.w - 80) / 11);
            const sy = st === 0 ? BOX.y + 50 + row * ((BOX.h - 90) / 7)
                                : BOX.y + BOX.h - 40 - (4 - row) * 34;
            p.vx += (sx - p.x) * k * dt; p.vy += (sy - p.y) * k * dt;
            p.vx += rnd(-jit, jit) * dt; p.vy += rnd(-jit, jit) * dt;
            p.vx *= damp; p.vy *= damp;
            p.x += p.vx * dt; p.y += p.vy * dt;
          });
        } else {
          const spd = (T + 273) * 0.11;
          alive.forEach(p => {
            const s = Math.hypot(p.vx, p.vy) || 1;
            p.vx += (p.vx / s) * (spd - s) * 2 * dt + rnd(-30, 30) * dt;
            p.vy += (p.vy / s) * (spd - s) * 2 * dt + rnd(-30, 30) * dt;
            p.x += p.vx * dt; p.y += p.vy * dt;
            if (p.x < BOX.x + 6) { p.x = BOX.x + 6; p.vx = Math.abs(p.vx); }
            if (p.x > BOX.x + BOX.w - 6) { p.x = BOX.x + BOX.w - 6; p.vx = -Math.abs(p.vx); }
            if (p.y < BOX.y + 6) { p.y = BOX.y + 6; p.vy = Math.abs(p.vy); }
            if (p.y > BOX.y + BOX.h - 6) { p.y = BOX.y + BOX.h - 6; p.vy = -Math.abs(p.vy); }
          });
        }
      } else if (mode === "diffusion") {
        const spd = 26 + T * 0.75;
        alive.forEach(p => {
          p.vx += rnd(-spd, spd) * dt * 3; p.vy += rnd(-spd, spd) * dt * 3;
          const s = Math.hypot(p.vx, p.vy) || 1;
          if (s > spd) { p.vx *= spd / s; p.vy *= spd / s; }
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < BOX.x + 5) { p.x = BOX.x + 5; p.vx = Math.abs(p.vx); }
          if (p.x > BOX.x + BOX.w - 5) { p.x = BOX.x + BOX.w - 5; p.vx = -Math.abs(p.vx); }
          if (p.y < BOX.y + 5) { p.y = BOX.y + 5; p.vy = Math.abs(p.vy); }
          if (p.y > BOX.y + BOX.h - 5) { p.y = BOX.y + BOX.h - 5; p.vy = -Math.abs(p.vy); }
        });
      } else if (mode === "evaporation") {
        const rem = alive.length, N = 90;
        const Tnow = 25 + (T - 25) * (rem / N);
        const spdNow = 24 + (Tnow - 20) * 1.5 + wind * 8;
        const thresh = Math.max(6, (Tnow - 18) * 0.55 + 10 - wind * 3.5);
        alive.forEach(p => {
          p.vx += rnd(-spdNow, spdNow) * dt * 2.4 + wind * 14 * dt;
          p.vy += rnd(-spdNow, spdNow) * dt * 2.4;
          const s = Math.hypot(p.vx, p.vy) || 1;
          const cap = spdNow * 1.6;
          if (s > cap) { p.vx *= cap / s; p.vy *= cap / s; }
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < BOX.x + 5) { p.x = BOX.x + 5; p.vx = Math.abs(p.vx); }
          if (p.x > BOX.x + BOX.w - 5) { p.x = BOX.x + BOX.w - 5; p.vx = -Math.abs(p.vx); }
          if (p.y > BOX.y + BOX.h - 5) { p.y = BOX.y + BOX.h - 5; p.vy = -Math.abs(p.vy); }
          if (p.y < BOX.y + 4) {
            if (s > thresh && p.vy < 0) { p.alive = false; escaped++; vapor.push({ x: p.x, y: BOX.y - rnd(4, 40), life: 1.6 }); }
            else { p.y = BOX.y + 4; p.vy = Math.abs(p.vy) * 0.7; }
          }
        });
        vapor = vapor.filter(v2 => (v2.life -= dt) > 0);
        if (escaped > 0 && rem <= 2) seed(); /* auto-refill when empty */
      } else {
        /* compare: fixed behaviours per chamber —0 solid,1 liquid,2 gas */
        alive.forEach(p => {
          if (p.ch === 0) {
            p.vx += (p.sx - p.x) * 40 * dt + rnd(-24, 24) * dt;
            p.vy += (p.sy - p.y) * 40 * dt + rnd(-24, 24) * dt;
            p.vx *= 0.86; p.vy *= 0.86;
          } else if (p.ch === 1) {
            p.vx += rnd(-40, 40) * dt; p.vy += rnd(-40, 40) * dt;
            p.vy += (320 - p.y) * 2.2 * dt;
            p.vx *= 0.93; p.vy *= 0.93;
            if (p.y > 330) { p.y = 330; p.vy = -Math.abs(p.vy); }
          } else {
            const s = Math.hypot(p.vx, p.vy) || 1, tgt = 70;
            p.vx += (p.vx / s) * (tgt - s) * 2 * dt + rnd(-40, 40) * dt;
            p.vy += (p.vy / s) * (tgt - s) * 2 * dt + rnd(-40, 40) * dt;
          }
          p.x += p.vx * dt; p.y += p.vy * dt;
          const cx = 60 + p.ch * 180;
          if (p.x < cx + 6) { p.x = cx + 6; p.vx = Math.abs(p.vx); }
          if (p.x > cx + 154) { p.x = cx + 154; p.vx = -Math.abs(p.vx); }
          if (p.y < 76) { p.y = 76; p.vy = Math.abs(p.vy); }
          if (p.y > 336) { p.y = 336; p.vy = -Math.abs(p.vy); }
        });
      }
    }

    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      c.strokeStyle = "#41607c"; c.lineWidth = 2;
      if (mode === "compare") {
        for (let ch = 0; ch < 3; ch++) {
          const cx = 60 + ch * 180;
          c.save(); c.shadowColor = "rgba(91,135,168,.8)"; c.shadowBlur = 12;
          c.strokeStyle = "#5b87a8"; c.lineWidth = 2;
          c.strokeRect(cx, 70, 160, 270); c.restore();
        }
        c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        const names = [["Solid", "ठोस"], ["Liquid", "तरल"], ["Gas", "गैस"]];
        names.forEach((nm, ch) => {
          c.fillStyle = "#cfe3f5";
          c.fillText(BI(nm[0], nm[1]), 60 + ch * 180 + 80, 362);
        });
        const cols = ["#6ab8ff", "#4fd1a5", "#ffd166"];
        c.fillStyle = "#0a1826";
        ps.forEach(p => {
          c.fillStyle = cols[p.ch];
          c.beginPath(); c.arc(p.x, p.y, 5, 0, Math.PI * 2); c.fill();
        });
        return;
      }
      /* open-top vessel for evaporation, closed box otherwise */
      c.save(); c.shadowColor = "rgba(91,135,168,.85)"; c.shadowBlur = 12;
      c.beginPath();
      if (mode === "evaporation") {
        c.moveTo(BOX.x, BOX.y); c.lineTo(BOX.x, BOX.y + BOX.h);
        c.lineTo(BOX.x + BOX.w, BOX.y + BOX.h); c.lineTo(BOX.x + BOX.w, BOX.y);
      } else c.rect(BOX.x, BOX.y, BOX.w, BOX.h);
      c.stroke(); c.restore();
      if (mode === "diffusion") {
        c.save(); c.setLineDash([5, 6]); c.strokeStyle = "#2c4a63";
        c.beginPath(); c.moveTo(BOX.x + BOX.w / 2, BOX.y); c.lineTo(BOX.x + BOX.w / 2, BOX.y + BOX.h); c.stroke(); c.restore();
      }
      const st = mode === "states" ? (T < 0 ? 0 : T < 100 ? 1 : 2) : -1;
      const col = st === 0 ? "#6ab8ff" : st === 1 ? "#4fd1a5" : "#ffd166";
      c.fillStyle = mode === "diffusion" ? "" : col;
      ps.forEach(p => {
        if (!p.alive) return;
        c.fillStyle = mode === "diffusion" ? (p.kind ? "#ff8a5c" : "#3a5a75") : col;
        c.beginPath(); c.arc(p.x, p.y, mode === "states" ? 5.5 : 5, 0, Math.PI * 2); c.fill();
      });
      if (mode === "evaporation") {
        c.fillStyle = "rgba(159,195,221,.75)";
        vapor.forEach(v2 => { c.globalAlpha = Math.max(0, v2.life / 1.6) * 0.8; c.beginPath(); c.arc(v2.x, v2.y, 3, 0, Math.PI * 2); c.fill(); });
        c.globalAlpha = 1;
      }
      c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "left";
      if (mode === "states") {
        c.fillText(BI(["Solid", "Liquid", "Gas"][st], ["ठोस", "तरल", "गैस"][st]) + "  ·  " + T + " °C", BOX.x + 4, BOX.y - 12);
        c.font = "600 12px Arial,sans-serif"; c.fillStyle = "#5b7893";
        c.fillText("0 °C", BOX.x + BOX.w - 120, BOX.y - 12);
        c.fillText("100 °C", BOX.x + BOX.w - 64, BOX.y - 12);
      }
      if (mode === "diffusion") {
        const scent = ps.filter(p => p.alive && p.kind && p.x < BOX.x + BOX.w / 2).length;
        const frac = scent / 60;
        c.fillText(Math.round((1 - Math.abs(frac - 0.5) * 2) * 100) + "% " + BI("mixed", "मिश्रित"), BOX.x + 4, BOX.y - 12);
      }
      if (mode === "evaporation") {
        const rem = ps.filter(p => p.alive).length;
        const Tnow = 25 + (T - 25) * (rem / 90);
        c.fillText(escaped + " /90 " + BI("escaped", "छूटे") + "  ·  " + Tnow.toFixed(1) + " °C", BOX.x + 4, BOX.y - 12);
      }
    }

    function update() {
      if (mode === "states") {
        T = +ranges[0].value;
        outs[0].textContent = T + " °C";
        const st = T < 0 ? 0 : T < 100 ? 1 : 2;
        reads[0].textContent = BI(["Solid", "Liquid", "Gas"][st], ["ठोस", "तरल", "गैस"][st]);
        reads[1].textContent = T + " °C";
        labA.textContent = BI("State", "अवस्था");
        labB.textContent = BI("Temperature", "ताप");
        eq.textContent = BI("water: melts at 0 °C, boils at 100 °C", "जल: पिघलन0 °C,उबाल100 °C");
        chip.textContent = BI(["rigid lattice", "flows, fixed volume", "fills the container"][st],
                              ["कठोर जाली", "प्रवाह, निश्चित आयतन", "पात्र भरती है"][st]);
      } else if (mode === "diffusion") {
        T = +ranges[0].value;
        outs[0].textContent = T + " °C";
        const scent = ps.filter(p => p.alive && p.kind && p.x < BOX.x + BOX.w / 2).length;
        const frac = ps.filter(p => p.alive && p.kind).length ? scent / ps.filter(p => p.alive && p.kind).length : 0;
        reads[0].textContent = Math.round((1 - Math.abs(frac - 0.5) * 2) * 100) + "%";
        reads[1].textContent = ((performance.now() - t0) / 1000).toFixed(1) + " s";
        labA.textContent = BI("Mixed", "मिश्रण");
        labB.textContent = BI("Elapsed", "समय");
        eq.textContent = BI("random walk · rate rises with T", "यादृच्छिक चाल · दर T से बढ़ती है");
        chip.textContent = BI("diffusion never stops", "प्रसार कभी नहीं रुकता");
      } else if (mode === "evaporation") {
        T = +ranges[0].value; wind = +ranges[1].value;
        outs[0].textContent = T + " °C"; outs[1].textContent = String(wind);
        const rem = ps.filter(p => p.alive).length;
        const Tnow = 25 + (T - 25) * (rem / 90);
        reads[0].textContent = String(escaped);
        reads[1].textContent = Tnow.toFixed(1) + " °C";
        labA.textContent = BI("Escaped", "छूटे कण");
        labB.textContent = BI("Liquid now", "अब ताप");
        eq.textContent = BI("evaporation absorbs heat", "वाष्पीकरण ताप अवशोषित करता है");
        chip.textContent = BI("cooling: " + (T - Tnow >= 0.05 ? "−" + (T - Tnow).toFixed(1) : "0.0") + " °C",
                              "शीतलन: " + (T - Tnow >= 0.05 ? "−" + (T - Tnow).toFixed(1) : "0.0") + " °C");
      }
      /* compare: panel carries the three property cards — no readouts to update */
    }

    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      step(dt, now);
      draw();
      if (mode !== "states" && mode !== "compare" && Math.floor(now / 250) !== Math.floor((now - dt * 1000) / 250)) update();
      raf = requestAnimationFrame(frame);
    }
    ranges.forEach(r => r.addEventListener("input", update));
    const act = body.querySelector("[data-act]");
    if (act) act.addEventListener("click", () => { seed(); update(); });
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    seed(); fit(); update();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r => r.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Chemistry labs — batch 13 (c10_reactions + indicators):
     equation balancing, displacement reactivity, pH scale,
     acid-base indicators.
     ============================================================ */
  function chemLab(mode, body) {
    const hint = {
      balance: BI("Set the coefficients until every atom matches.",
                   "गुणांक सेट करें जब तक हर परमाणु मेल न खाए।"),
      displace: BI("The more reactive metal takes the place of the less one.",
                   "अधिक क्रियाशील धातु कम वाली की जगह लेती है।"),
      ph: BI("Slide the scale —7 is neutral, below acid, above base.",
             "मापांक सरकाएँ —7 तटस्थ, नीचे अम्ल, ऊपर क्षार।"),
      indicator: BI("One indicator, three tubes — colours tell the story.",
                    "एक सूचक, तीन नलियाँ — रंग कहानी कहते।"),
      titration: BI("Add NaOH until the pink just holds — that is the endpoint.",
                    "गुलाबी रंग टिकने तक NaOH मिलाएँ — यही बिंदु।"),
      reactivity: BI("Higher metal displaces lower from its salt.",
                     "ऊपर की धातु नीचे की को लवण से हटाती।"),
      extract: BI("Concentrate → roast → reduce → refine.",
                  "सांद्रता → उष्णन → अपचयन → शोधन।"),
      allotrope: BI("Same carbon — three very different structures.",
                    "वही कार्बन — तीन भिन्न संरचनाएँ।"),
      formula: BI("Add the atomic masses — the formula tells you the total.",
                  "परमाणु भार जोड़ें — सूत्र कुल बताता।"),
      corrosion: BI("Iron + oxygen + water → rust. Slow it down!",
                    "लोहा + ऑक्सीजन + पानी → जंग। धीरे करें!"),
      rxntype: BI("Join, split, swap partners — watch for gas, colour, heat.",
                  "जोड़ें, तोड़ें, साझेदार बदलें — गैस, रंग, ऊष्मा देखें।"),
      ions: BI("Acid donates H⁺, base donates OH⁻ — water keeps the tally.",
               "अम्ल H⁺ देता, क्षार OH⁻ — जल हिसाब रखता।"),
      compounds: BI("One salt, many sisters — each with its own recipe.",
                    "एक लवण, अनेक बहनें — हर एक की अपनी विधि।"),
      metals: BI("Shiny, bendable, wire-pulling — metals vs the rest.",
                 "चमकदार, मुड़ने योग्य, तार खिंचने योग्य — धातु व शेष।")
    }[mode];
    let controls = "";
    if (mode === "metals") controls =
      '<label class="sim-ctl"><span>' + BI("Property", "गुण") + '</span>' +
      '<input type="range" min="0" max="5" step="1" value="0"><output>Lustre</output></label>';
    if (mode === "balance") controls =
      '<label class="sim-ctl"><span>O₂ coefficient</span>' +
      '<input type="range" min="0" max="6" step="1" value="2"><output>2</output></label>' +
      '<label class="sim-ctl"><span>H₂O coefficient</span>' +
      '<input type="range" min="0" max="6" step="1" value="2"><output>2</output></label>';
    if (mode === "displace") controls =
      '<div class="sim-seg" role="group" aria-label="Mixture · मिश्रण">' +
      '<button type="button" data-ds="zn" aria-pressed="true">Zn + CuSO₄</button>' +
      '<button type="button" data-ds="cu" aria-pressed="false">Cu + ZnSO₄</button></div>';
    if (mode === "ph") controls =
      '<label class="sim-ctl"><span>' + BI("pH value", "pH मान") + '</span>' +
      '<input type="range" min="0" max="14" step="1" value="7"><output>pH 7</output></label>';
    if (mode === "indicator") controls =
      '<div class="sim-seg" role="group" aria-label="Indicator · सूचक">' +
      '<button type="button" data-ind="litmus" aria-pressed="true">' + BI("Litmus", "लिटमस") + '</button>' +
      '<button type="button" data-ind="phph" aria-pressed="false">Phenolphthalein</button>' +
      '<button type="button" data-ind="mo" aria-pressed="false">' + BI("Methyl orange", "मेथिल ऑरेंज") + '</button></div>' +
      '<div class="sim-seg" role="group" aria-label="Solution · विलयन">' +
      '<button type="button" data-sol="acid" aria-pressed="true">' + BI("Acid", "अम्ल") + '</button>' +
      '<button type="button" data-sol="neutral" aria-pressed="false">' + BI("Neutral", "तटस्थ") + '</button>' +
      '<button type="button" data-sol="base" aria-pressed="false">' + BI("Base", "क्षार") + '</button></div>';
    if (mode === "titration") controls =
      '<label class="sim-ctl"><span>' + BI("NaOH added (mL)", "NaOH डाला (mL)") + '</span>' +
      '<input type="range" min="0" max="50" step="1" value="0"><output>0 mL</output></label>';
    if (mode === "reactivity") controls =
      '<div class="sim-seg" role="group" aria-label="Metal · धातु">' +
      '<button type="button" data-rm="mg" aria-pressed="true">Mg</button>' +
      '<button type="button" data-rm="zn" aria-pressed="false">Zn</button>' +
      '<button type="button" data-rm="cu" aria-pressed="false">Cu</button></div>' +
      '<div class="sim-seg" role="group" aria-label="Solution · विलयन">' +
      '<button type="button" data-rs="feso4" aria-pressed="true">FeSO₄</button>' +
      '<button type="button" data-rs="cuso4" aria-pressed="false">CuSO₄</button>' +
      '<button type="button" data-rs="znso4" aria-pressed="false">ZnSO₄</button></div>';
    if (mode === "extract") controls =
      '<label class="sim-ctl"><span>' + BI("Extraction stage", "निष्कर्षण चरण") + '</span>' +
      '<input type="range" min="0" max="3" step="1" value="0"><output>Concentration</output></label>';
    if (mode === "formula") controls =
      '<label class="sim-ctl"><span>' + BI("Compound", "यौगिक") + '</span>' +
      '<input type="range" min="0" max="4" step="1" value="0"><output>H\u2082O</output></label>';
    if (mode === "corrosion") controls =
      '<label class="sim-ctl"><span>' + BI("Days of exposure", "उजागर दिन") + '</span>' +
      '<input type="range" min="0" max="60" step="1" value="0"><output>0</output></label>';
    if (mode === "ions") controls =
      '<label class="sim-ctl"><span>' + BI("Solution", "विलयन") + '</span>' +
      '<input type="range" min="0" max="2" step="1" value="0"><output>Acid</output></label>';
    if (mode === "compounds") controls =
      '<label class="sim-ctl"><span>' + BI("Compound", "यौगिक") + '</span>' +
      '<input type="range" min="0" max="5" step="1" value="0"><output>Common salt</output></label>';
    if (mode === "rxntype") controls =
      '<label class="sim-ctl"><span>' + BI("Reaction type", "अभिक्रिया प्रकार") + '</span>' +
      '<input type="range" min="0" max="3" step="1" value="0"><output>Combination</output></label>';
    if (mode === "allotrope") controls =
      '<div class="sim-seg" role="group" aria-label="Allotrope · रूपांतर">' +
      '<button type="button" data-al="diamond" aria-pressed="true">' + BI("Diamond", "हीरा") + '</button>' +
      '<button type="button" data-al="graphite" aria-pressed="false">' + BI("Graphite", "ग्रेफाइट") + '</button>' +
      '<button type="button" data-al="fullerene" aria-pressed="false">Fullerene</button></div>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Chemistry demo · रसायन प्रदर्शन"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div>' +
      '<p class="sim-cap">' + BI("NCERT chemistry · रसायन", "रसायन") + '</p>' +
      '</div>';
    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r => r.nextElementSibling);
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const dsSegs = [...body.querySelectorAll("[data-ds]")];
    const indSegs = [...body.querySelectorAll("[data-ind]")];
    const solSegs = [...body.querySelectorAll("[data-sol]")];
    const rmSegs = [...body.querySelectorAll("[data-rm]")];
    const rsSegs = [...body.querySelectorAll("[data-rs]")];
    const alSegs = [...body.querySelectorAll("[data-al]")];
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let dsKind = "zn", indKind = "litmus", solKind = "acid";
    let rmKind = "mg", rsKind = "feso4", alKind = "diamond";
    const SERIES = { K: 0, Na: 1, Ca: 2, Mg: 3, Al: 4, Zn: 5, Fe: 6, Pb: 7, H: 8, Cu: 9, Ag: 10, Au: 11 };
    const SOLUTION_METAL = { feso4: "Fe", cuso4: "Cu", znso4: "Zn" };
    const RM_SYM = { mg: "Mg", zn: "Zn", cu: "Cu" };

    const IND = {
      litmus: { acid: ["Red", "लाल"], neutral: ["Red", "लाल"], base: ["Blue", "नीला"],
                rule: "acid → red · base → blue" },
      phph: { acid: ["Colorless", "रहित"], neutral: ["Colorless", "रहित"], base: ["Pink", "गुलाबी"],
              rule: "acid → colourless · base → pink" },
      mo: { acid: ["Red", "लाल"], neutral: ["Yellow", "पीला"], base: ["Yellow", "पीला"],
            rule: "acid → red · base → yellow" }
    };
    const IND_HI = {
      litmus: { acid: "लाल", neutral: "लाल", base: "नीला" },
      phph: { acid: "रहित", neutral: "रहित", base: "गुलाबी" },
      mo: { acid: "लाल", neutral: "पीला", base: "पीला" }
    };
    const IND_COL = {
      litmus: { acid: "#e53935", neutral: "#e53935", base: "#1e88e5" },
      phph: { acid: "#eceff1", neutral: "#eceff1", base: "#ec407a" },
      mo: { acid: "#e53935", neutral: "#fdd835", base: "#fdd835" }
    };
    function phColor(p) {
      /* red → yellow → green → blue across0–14 */
      const stops = [[0, "#e53935"], [3, "#ef6c00"], [5, "#fdd835"], [7, "#43a047"],
                     [9, "#1e88e5"], [12, "#3949ab"], [14, "#6a1b9a"]];
      for (let i = 0; i < stops.length - 1; i++) {
        if (p >= stops[i][0] && p <= stops[i + 1][0]) {
          const t = (p - stops[i][0]) / (stops[i + 1][0] - stops[i][0]);
          const a = stops[i][1], b = stops[i + 1][1];
          const pa = [1, 3, 5].map(k => parseInt(a.slice(k, k + 2), 16));
          const pb = [1, 3, 5].map(k => parseInt(b.slice(k, k + 2), 16));
          const mix = pa.map((v2, k) => Math.round(v2 + (pb[k] - v2) * t));
          return "rgb(" + mix.join(",") + ")";
        }
      }
      return "#43a047";
    }
    function natureOf(p) {
      if (p <= 3) return ["Strong acid", "प्रबल अम्ल"];
      if (p < 7) return ["Weak acid", "मृदु अम्ल"];
      if (p === 7) return ["Neutral", "तटस्थ"];
      if (p <= 10) return ["Weak base", "मृदु क्षार"];
      return ["Strong base", "प्रबल क्षार"];
    }
    function update() {
      if (mode === "metals") {
        const PROP = ["Lustre", "Malleability", "Ductility", "Electrical conduction",
                      "Heat conduction", "Sonority"];
        const PROP_HI = ["चमक", "मुड़ने की क्षमता", "तार खिंचने की क्षमता",
                         "विद्युत चालकता", "ऊष्मा चालकता", "ध्वनि उत्सर्जन"];
        const MET = ["polished shine — e⁻ sea reflects light",
                     "beaten into sheets — foils, utensils",
                     "drawn into wires — copper cabling",
                     "free electrons carry current",
                     "spreads fast — pans, radiators",
                     "rings when struck — bells, gongs"];
        const MET_HI = ["पॉलिश चमक — e⁻ सागर प्रकाव लौटाता",
                        "चादरों में मुड़ती — विलोक, बर्तन",
                        "तारों में खिंचती — ताम्र तार",
                        "मुक्त इलेक्ट्रॉन धारा ले जाते",
                        "तेज़ फैलती — कढ़ाई, रेडिएटर",
                        "बजने पर गूँज — घंटी, ढोल"];
        const NON = ["dull (except iodine, graphite)", "brittle — powders on hammering",
                     "breaks instead of stretching", "glass/wood — insulators",
                     "poor — wooden handles stay cool", "most are soft, dull thud"];
        const NON_HI = ["फीकी (आयोडीन, ग्रेफ़ाइट छोड़कर)", "भंगुर — हथौड़े पर चूरा",
                        "खिंचने के बजाय टूटती", "काँच/लकड़ी — विद्युत रोधी",
                        "कम — लकड़ी के हैंडल ठंडे", "अधिकांश नरम, धीमी टंकार"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(PROP[k], PROP_HI[k]);
        reads[0].textContent = BI(MET[k], MET_HI[k]);
        reads[1].textContent = BI(NON[k], NON_HI[k]);
        labA.textContent = BI("Metal", "धातु");
        labB.textContent = BI("Non-metal", "अधातु");
        eq.textContent = PROP[k] + " · " + BI("metal vs non-metal", "धातु बनाम अधातु");
        chip.textContent = k === 3 ? BI("graphite conducts — an exception among non-metals",
                                       "ग्रेफ़ाइट चालक — अधातुओं में अपवाद")
          : BI("physical property test — no reaction needed",
               "भौतिक गुण परीक्षण — अभिक्रिया नहीं");
        return;
      }
      if (mode === "ions") {
        const KINDS = ["Acid", "Neutral", "Base"];
        const KINDS_HI = ["अम्ल", "तटस्थ", "क्षार"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(KINDS[k], KINDS_HI[k]);
        reads[0].textContent = k === 0 ? BI("H⁺ excess", "H⁺ अधिक")
          : k === 1 ? BI("H⁺ = OH⁻", "H⁺ = OH⁻") : BI("OH⁻ excess", "OH⁻ अधिक");
        reads[1].textContent = k === 0 ? BI("sour · turns blue litmus red",
                                            "खट्टा · नीला लिटमस लाल")
          : k === 1 ? BI("pH7 · neither", "pH7 · कोई नहीं")
                    : BI("bitter · slippery · red litmus blue",
                         "कड़वा · चिकना · लाल लिटमस नीला");
        labA.textContent = BI("Ion balance", "आयन संतुलन");
        labB.textContent = BI("Properties", "गुण");
        eq.textContent = k === 0 ? "HA + H₂O → H₃O⁺ + A⁻  (H⁺ donor)"
          : k === 1 ? "H₂O autoionises · [H⁺] = [OH⁻] =10⁻⁷ M"
                    : "BOH + H₂O → B⁺ + OH⁻  (OH⁻ donor)";
        chip.textContent = k === 1 ? BI("neutral — distilled water sits here",
                                        "तटस्थ — आसवित जल यहीं")
          : k === 0 ? BI("stomach acid · lemon · vinegar", "पेट का अम्ल · नींबू · सिरका")
                    : BI("soap solution · milk of magnesia", "साबुन घोल · मैग्नीशिया दूध");
        return;
      }
      if (mode === "compounds") {
        const NAMES = ["Common salt", "Sodium hydroxide", "Bleaching powder",
                       "Baking soda", "Washing soda", "Plaster of Paris"];
        const NAMES_HI = ["साधारण लवण", "सोडियम हाइड्रोक्साइड", "ब्लीचिंग पाउडर",
                          "बेकिंग सोडा", "वॉशिंग सोडा", "प्लास्टर ऑफ़ पेरिस"];
        const FORM = ["NaCl", "NaOH", "CaOCl₂", "NaHCO₃", "Na₂CO₃·10H₂O", "CaSO₄·½H₂O"];
        const USE = ["seasoning · preserves · NaCl electrolysis",
                     "soap · paper · oil refining",
                     "bleach · disinfectant",
                     "baking · antacid",
                     "glass · soap · cleaning",
                     "casts · molds · gypsum loss"];
        const USE_HI = ["मसाला · संरक्षण · NaCl विद्युत अपघटन",
                        "साबुन · कागज · तेल शोधन",
                        "ब्लीच · कीटाणुनाशक",
                        "भुनाई · अम्ल-नाशक",
                        "काँच · साबुन · सफ़ाई",
                        "पट्टियाँ · मूर्ति · जिप्सम क्षय"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(NAMES[k], NAMES_HI[k]);
        reads[0].textContent = FORM[k];
        reads[1].textContent = BI(USE[k], USE_HI[k]);
        labA.textContent = BI("Formula", "सूत्र");
        labB.textContent = BI("Made for", "उपयोग");
        eq.textContent = k === 0 ? "NaCl → Na⁺ + Cl⁻ · from sea + CH₄ + Cl₂ → NaOH (chlor-alkali)"
          : k === 2 ? "Ca(OH)₂ + Cl₂ → CaOCl₂ + H₂O"
          : k === 3 ? "NaCl + NH₃ + CO₂ + H₂O → NaHCO₃ + NH₄Cl (Solvay)"
          : k === 4 ? "Na₂CO₃·10H₂O — washing soda, efflorescent"
          : k === 5 ? "CaSO₄·½H₂O +1½H₂O → CaSO₄·2H₂O (gypsum) · water of crystallisation"
                    : "2Na + Cl₂ →2NaCl · electrolysis of brine → NaOH + Cl₂ + H₂";
        chip.textContent = k === 5 ? BI("crystal water unlocks on heating",
                                        "ताप पर स्फटिक जल खुलता")
          : k === 1 ? BI("chlor-alkali products: Cl₂, H₂, NaOH",
                         "क्लोर-आल्कली उत्पाद: Cl₂, H₂, NaOH")
                    : BI("everyday chemistry — same family of salts",
                         "दैनिक रसायन — लवणों का ही परिवार");
        return;
      }
      if (mode === "rxntype") {
        const NAMES = ["Combination", "Decomposition", "Precipitation", "Exothermic"];
        const NAMES_HI = ["संयोजन", "अपघटन", "वर्षण", "उष्माक्षेपी"];
        const EQS = ["2Mg + O₂ → 2MgO", "CaCO₃ → CaO + CO₂",
                     "AgNO₃ + NaCl → AgCl↓ + NaNO₃", "CH₄ + 2O₂ → CO₂ + 2H₂O"];
        const OBS = ["bright white light", "needs continuous heat", "white precipitate forms",
                     "heat and light released"];
        const OBS_HI = ["तीव्र श्वेत प्रकाश", "निरंतर ऊष्मा चाहिए", "श्वेत अवक्षेप बनता",
                        "ऊष्मा व प्रकाश निकलता"];
        const t = +ranges[0].value;
        outs[0].textContent = BI(NAMES[t], NAMES_HI[t]);
        reads[0].textContent = BI(OBS[t], OBS_HI[t]);
        reads[1].textContent = t === 3 ? BI("endo: heat absorbed",
                                            "एंडो: ऊष्मा अवशोषित")
                                       : BI("new substance formed", "नया पदार्थ बनता");
        labA.textContent = BI("Evidence (observation)", "प्रमाण (अवलोकन)");
        labB.textContent = BI("Change type", "परिवर्तन प्रकार");
        eq.textContent = EQS[t];
        chip.textContent = t === 0 ? BI("A + B → AB — one product",
                                        "A + B → AB — एक उत्पाद")
          : t === 1 ? BI("AB → A + B — needs energy input",
                         "AB → A + B — ऊर्जा चाहिए")
          : t === 2 ? BI("ions swap partners — insoluble solid drops out",
                         "आयन साझेदार बदलते — अविलेय ठोस गिरता")
                    : BI("ΔH < 0 — releases heat · opposite is endothermic",
                         "ΔH < 0 — ऊष्मा छोड़ता · विपरीत एंडोथर्मिक");
        return;
      }
      if (mode === "formula") {
        const CMP = ["H\u2082O", "CO\u2082", "C\u2086H\u2081\u2082O\u2086", "NaCl", "CaCO\u2083"];
        const MASS = [18, 44, 180, 58.5, 100];
        const IONIC = [false, false, false, true, true];
        const BRK = ["2\u00d71 + 16 = 18 u", "12 + 2\u00d716 = 44 u",
          "6\u00d712 + 12\u00d71 + 6\u00d716 = 180 u", "23 + 35.5 = 58.5 u", "40 + 12 + 3\u00d716 = 100 u"];
        const ci = +ranges[0].value;
        outs[0].textContent = CMP[ci];
        reads[0].textContent = MASS[ci] + " u";
        reads[1].textContent = IONIC[ci] ? BI("Formula unit mass", "\u0938\u0942\u0924\u094d\u0930 \u0907\u0908\u0908 \u092d\u093e\u0930") : BI("Molecular mass", "\u090a\u0923\u0941 \u092d\u093e\u0930");
        labA.textContent = BI("Mass", "\u092d\u093e\u0930");
        labB.textContent = BI("Kind", "\u092a\u094d\u0930\u0915\u093e\u0930");
        eq.textContent = CMP[ci] + " \u00b7 " + BRK[ci];
        chip.textContent = IONIC[ci]
          ? BI("ionic \u2014 simplest whole-number ratio", "\u0906\u092f\u0928\u093f\u0915 \u2014 \u0938\u092c\u0938\u0947 \u092a\u0942\u0930\u094d\u0923 \u0938\u0902\u0916\u094d\u092f \u0905\u0928\u0941\u092a\u093e\u0924")
          : BI("covalent \u2014 mass of one molecule", "\u0938\u0939\u0938\u0902\u092f\u094b\u091c\u093f\u0915 \u2014 \u090f\u0915 \u090a\u0923\u0941 \u0915\u093e \u092d\u093e\u0930");
        return;
      }
      if (mode === "corrosion") {
        const days = +ranges[0].value;
        outs[0].textContent = days;
        const rust = Math.min(100, Math.round(days * 1.7));
        reads[0].textContent = rust + "%";
        reads[1].textContent = days === 0 ? BI("Shiny iron", "\u091a\u093f\u0915\u0928\u093e \u0932\u094b\u0939\u093e")
          : rust < 40 ? BI("Spot rust", "\u0927\u092c\u094d\u092c\u093e \u091c\u0902\u0917")
          : rust < 80 ? BI("Spreading rust", "\u092b\u0948\u0932\u0924\u093e \u091c\u0902\u0917")
                      : BI("Heavily corroded", "\u092d\u093e\u0930\u0940 \u091c\u0902\u0917");
        labA.textContent = BI("Rust layer", "\u091c\u0902\u0917 \u092a\u0930\u0924");
        labB.textContent = BI("State", "\u0905\u0935\u0938\u094d\u0925\u093e");
        eq.textContent = "4 Fe + 3 O\u2082 + x H\u2082O \u2192 2 Fe\u2082O\u2083\u00b7x H\u2082O";
        chip.textContent = BI("prevent: paint \u00b7 galvanise \u00b7 oil \u00b7 stainless alloy",
                              "\u0930\u094b\u0915\u0902: \u092a\u0947\u0909\u0902\u091f \u00b7 \u091c\u093f\u0902\u0915 \u092a\u0930\u0924 \u00b7 \u0924\u0947\u0932 \u00b7 \u0938\u094d\u091f\u0947\u0928\u0932\u0947\u0938");
        return;
      }
      if (mode === "balance") {
        const o2 = +ranges[0].value, h2o = +ranges[1].value;
        outs[0].textContent = o2; outs[1].textContent = h2o;
        const hL = 4, hR = 2 * h2o;
        const oL = 2 * o2, oR = 2 + h2o;
        reads[0].textContent = hL === hR ? "H: " + hL + " = " + hR : "H: " + hL + " ≠ " + hR;
        reads[1].textContent = oL === oR ? "O: " + oL + " = " + oR : "O: " + oL + " ≠ " + oR;
        labA.textContent = BI("Hydrogen atoms", "हाइड्रोजन परमाणु");
        labB.textContent = BI("Oxygen atoms", "ऑक्सीजन परमाणु");
        const bal = hL === hR && oL === oR;
        eq.textContent = "CH₄ + " + o2 + " O₂ → CO₂ + " + h2o + " H₂O";
        chip.textContent = bal ? BI("balanced — atoms conserved both sides",
                                    "संतुलित — दोनों ओर परमाणु संरक्षित")
                               : BI("adjust coefficients until both match",
                                    "जब तक दोनों मेल न खाएँ गुणांक बदलें");
      } else if (mode === "displace") {
        const zn = dsKind === "zn";
        reads[0].textContent = zn ? BI("Yes — reaction occurs", "हाँ — अभिक्रिया होती")
                                  : BI("No reaction", "कोई अभिक्रिया नहीं");
        reads[1].textContent = zn ? "Zn > Cu" : "Cu < Zn";
        labA.textContent = BI("Displacement?", "उपस्थापन?");
        labB.textContent = BI("Reactivity order", "क्रियाशीलता क्रम");
        eq.textContent = zn ? "Zn + CuSO₄ → ZnSO₄ + Cu"
                            : "Cu + ZnSO₄ → no reaction";
        chip.textContent = zn ? BI("Zn is more reactive — it displaces Cu", "Zn अधिक क्रियाशील — Cu को हटाता")
                              : BI("Cu is less reactive than Zn — no swap", "Cu Zn से कम क्रियाशील — कोई अदला-बदली नहीं");
      } else if (mode === "ph") {
        const p = +ranges[0].value;
        outs[0].textContent = "pH " + p;
        reads[0].textContent = "pH " + p;
        reads[1].textContent = BI(natureOf(p)[0], natureOf(p)[1]);
        labA.textContent = BI("pH", "pH");
        labB.textContent = BI("Nature", "प्रकृति");
        const exp = -p;
        eq.textContent = "[H⁺] = 10^" + exp + " M";
        chip.textContent = p === 7 ? BI("neutral — pure water at25 °C", "तटस्थ —25 °C पर शुद्ध जल")
          : p < 7 ? BI("acidic — H⁺ ions exceed OH⁻", "अम्लीय — H⁺ अणु अधिक")
                  : BI("basic — OH⁻ ions exceed H⁺", "क्षारीय — OH⁻ अणु अधिक");
      } else if (mode === "indicator") {
        const ind = IND[indKind];
        const col = ind[solKind];
        reads[0].textContent = BI(col[0], IND_HI[indKind][solKind]);
        reads[1].textContent = BI(solKind === "acid" ? "Acidic" : solKind === "base" ? "Basic" : "Neutral",
                                  solKind === "acid" ? "अम्लीय" : solKind === "base" ? "क्षारीय" : "तटस्थ");
        labA.textContent = BI("Colour now", "अब रंग");
        labB.textContent = BI("Solution", "विलयन");
        eq.textContent = ind.rule;
        chip.textContent = BI(indKind === "phph" && solKind === "base"
          ? "phenolphthalein turns pink in base"
          : indKind === "litmus" && solKind === "acid"
            ? "litmus turns red in acid"
            : indKind === "mo" && solKind === "acid"
              ? "methyl orange turns red in acid"
              : "indicator colour reveals the nature",
          indKind === "phph" && solKind === "base" ? "फेनोलफ्थेलीन क्षार में गुलाबी"
          : indKind === "litmus" && solKind === "acid" ? "लिटमस अम्ल में लाल"
          : indKind === "mo" && solKind === "acid" ? "मेथिल ऑरेंज अम्ल में लाल"
          : "सूचक का रंग प्रकृति बताता");
      } else if (mode === "titration") {
        const v = +ranges[0].value;
        outs[0].textContent = v + " mL";
        let pH;
        if (v < 25) pH = 1 + (v / 25) * 5.9;
        else if (v === 25) pH = 7;
        else pH = 7 + ((v - 25) / 25) * 7;
        pH = Math.min(14, pH);
        reads[0].textContent = pH.toFixed(1);
        reads[1].textContent = pH >= 7 ? BI("Pink", "गुलाबी") : BI("Colorless", "रहित");
        labA.textContent = BI("pH of mixture", "मिश्रण का pH");
        labB.textContent = BI("Phenolphthalein", "फेनोलफ्थेलीन");
        eq.textContent = "HCl + NaOH → NaCl + H₂O";
        chip.textContent = v === 25 ? BI("endpoint — exactly neutral", "समापन बिंदु — ठीक तटस्थ")
          : pH < 7 ? BI("acid still in excess", "अम्ल अभी अधिक")
                   : pH > 7 ? BI("base in excess", "क्षार अधिक")
                            : BI("neutralised", "उपचयित");
      } else if (mode === "reactivity") {
        const m2 = RM_SYM[rmKind], sm = SOLUTION_METAL[rsKind];
        const reacts = SERIES[m2] < SERIES[sm];
        reads[0].textContent = reacts ? BI("Yes", "हाँ") : BI("No", "नहीं");
        reads[1].textContent = m2 + " " + (reacts ? ">" : "<") + " " + sm;
        labA.textContent = BI("Displaces?", "हटाता?");
        labB.textContent = BI("Reactivity order", "क्रियाशीलता क्रम");
        eq.textContent = reacts ? m2 + " + " + sm + "SO₄ → " + m2 + "SO₄ + " + sm
                                : m2 + " + " + sm + "SO₄ → no reaction";
        chip.textContent = reacts ? BI("higher in the series displaces the lower",
                                       "श्रृंखला में ऊपर वाली नीचे वाली को हटाती")
                                  : BI("lower metal cannot displace the higher",
                                       "निचली धातु ऊपर वाली को नहीं हटा सकती");
      } else if (mode === "extract") {
        const st = +ranges[0].value;
        const E = [
          [BI("Concentration", "सांद्रीकरण"), BI("Gravity separation / froth", "गुरुत्व / झाग विधि"), "ore enriched — gangue removed"],
          [BI("Roasting", "उष्मन"), BI("sulphide → oxide + SO₂", "सल्फाइड → ऑक्साइड + SO₂"), "2ZnS +3O₂ →2ZnO +2SO₂"],
          [BI("Reduction", "अपचय"), BI("oxide + C/CO → metal", "ऑक्साइड + C/CO → धातु"), "ZnO + C → Zn + CO"],
          [BI("Refining", "शोधन"), BI("electrolytic purification", "विद्युत अपचय शोधन"), "impure anode → pure cathode"]
        ][st];
        outs[0].textContent = BI(["Concentration", "Roasting", "Reduction", "Refining"][st],
                                 ["सांद्रीकरण", "उष्मन", "अपचय", "शोधन"][st]);
        reads[0].textContent = E[0];
        reads[1].textContent = E[1];
        labA.textContent = BI("Stage", "चरण");
        labB.textContent = BI("What happens", "क्या होता");
        eq.textContent = E[2];
        chip.textContent = st === 3 ? BI("anode dissolves, metal plates on cathode",
                                         "एनोड घुलता, धातु कैथोड पर जमती")
                                    : BI("step by step → pure metal", "चरण-दर-चरण → शुद्ध धातु");
      } else {
        const A = {
          diamond: [BI("tetrahedral3-D network", "चतुष्फलक3-D जाल"),
                    BI("hardest natural substance", "प्राकृतिक सबसे कठोर")],
          graphite: [BI("hexagonal layers (sliding)", "षट्कोणीय परतें (खिसकती)"),
                     BI("conducts electricity — lubricant", "विद्युत चालक — स्नेहक")],
          fullerene: [BI("C60 buckyball cage", "C60 बकीबॉल जाल"),
                      BI("football-shaped molecule", "फुटबॉल आकार अणु")]
        }[alKind];
        reads[0].textContent = A[0];
        reads[1].textContent = A[1];
        labA.textContent = BI("Structure", "संरचना");
        labB.textContent = BI("Key property", "मुख्य गुण");
        eq.textContent = BI("same carbon, different arrangement", "समान कार्बन, भिन्न व्यवस्था");
        chip.textContent = alKind === "graphite" ? BI("layers slide — soft & slippery", "परतें खिसकती — नरम व चिकनी")
          : alKind === "fullerene" ? BI("closed cage of60 carbons", "60 कार्बन का बंद जाल")
                                   : BI("every C bonded to4 others", "हर C चार से जुड़ा");
      }
    }
    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "metals") {
        const k = +ranges[0].value;
        neon(c, () => { c.moveTo(320, 60); c.lineTo(320, 360); }, "#5b87a8", 3);
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("METAL", "धातु"), 170, 84);
        c.fillText(BI("NON-METAL", "अधातु"), 470, 84);
        const VIS = [
          () => {
            c.fillStyle = "#ffd166"; c.fillRect(90, 160, 160, 60);
            c.fillStyle = "#fff"; c.fillRect(100, 170, 40, 12);
            orb(c, 470, 190, 46, "#6d4c41", false);
            orb(c, 452, 176, 12, "#4e342e", false);
          },
          () => {
            c.fillStyle = "#ffd166"; c.fillRect(90, 170, 160, 26);
            c.fillStyle = "#ffd166"; c.fillRect(90, 210, 160, 14);
            c.fillStyle = "#6d4c41";
            [[440,180],[470,200],[500,175],[455,225],[495,225],[475,250]].forEach(pt => {
              orb(c, pt[0], pt[1], 10, "#6d4c41", false);
            });
          },
          () => {
            neon(c, () => { c.moveTo(90, 200);
              c.bezierCurveTo(150, 120, 210, 280, 250, 200); }, "#ffd166", 8);
            c.fillStyle = "#6d4c41"; c.fillRect(430, 175, 70, 50);
            c.strokeStyle = "#0a1826"; c.lineWidth = 4;
            c.beginPath(); c.moveTo(455, 175); c.lineTo(470, 225); c.stroke();
          },
          () => {
            neon(c, () => { c.moveTo(90, 200); c.lineTo(250, 200); }, "#4fd1a5", 5);
            c.fillStyle = "#4fd1a5"; c.shadowColor = "#4fd1a5"; c.shadowBlur = 9;
            c.beginPath(); c.moveTo(250, 200); c.lineTo(232, 190); c.lineTo(232, 210);
            c.closePath(); c.fill();
            neon(c, () => { c.moveTo(410, 200); c.lineTo(460, 200); }, "#ef5350", 5);
            neon(c, () => { c.moveTo(530, 200); c.lineTo(500, 200); }, "#ef5350", 5);
            neon(c, () => { c.moveTo(478, 175); c.lineTo(498, 225); }, "#ef5350", 6);
            neon(c, () => { c.moveTo(498, 175); c.lineTo(478, 225); }, "#ef5350", 6);
            c.shadowBlur = 0;
          },
          () => {
            for (let n = 0; n < 3; n++) {
              neon(c, () => {
                c.moveTo(100 + n * 40, 240);
                c.quadraticCurveTo(120 + n * 40, 200, 100 + n * 40, 160);
              }, "#ff9f43", 4);
            }
            c.strokeStyle = "#5b7893"; c.lineWidth = 6;
            c.beginPath(); c.moveTo(440, 150); c.lineTo(500, 250); c.stroke();
            c.beginPath(); c.moveTo(500, 150); c.lineTo(440, 250); c.stroke();
          },
          () => {
            neon(c, () => c.arc(170, 220, 50, Math.PI, 0), "#ffd166", 6);
            c.fillStyle = "#ffd166"; c.fillRect(160, 220, 20, 26);
            c.fillStyle = "#9fc3dd"; c.font = "700 26px Arial,sans-serif";
            c.fillText("♪ ♪", 250, 150);
            c.fillStyle = "#6d4c41";
            c.fillRect(430, 200, 80, 50);
            c.fillStyle = "#5b7893"; c.font = "700 22px Arial,sans-serif";
            c.fillText("thud", 470, 170);
          }
        ];
        VIS[k]();
        const PROP = ["Lustre", "Malleability", "Ductility", "Conduction", "Heat", "Sonority"];
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(PROP[k], 320, 330);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("physical properties", "भौतिक गुण"), 320, 385);
        return;
      }
      if (mode === "ions") {
        const k = +ranges[0].value;
        /* beaker */
        neon(c, () => {
          c.moveTo(210, 90); c.lineTo(210, 330); c.lineTo(430, 330); c.lineTo(430, 90);
        }, "#9fc3dd", 4);
        c.fillStyle = k === 0 ? "rgba(229,57,53,.25)" : k === 1 ? "rgba(127,208,239,.2)" : "rgba(30,136,229,.25)";
        c.fillRect(214, 110, 212, 216);
        /* ion counts: acid6 H+ /1 OH-; neutral3/3; base1/6 */
        const HN = [6, 3, 1][k], ON = [1, 3, 6][k];
        for (let n = 0; n < HN; n++) {
          const x2 = 235 + (n % 3) * 65, y2 = 145 + Math.floor(n / 3) * 70;
          c.fillStyle = "#ffd166"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("H⁺", x2, y2);
        }
        for (let n = 0; n < ON; n++) {
          const x2 = 255 + (n % 3) * 65, y2 = 185 + Math.floor(n / 3) * 70;
          c.fillStyle = "#7fd0ef"; c.font = "700 15px Arial,sans-serif";
          c.fillText("OH⁻", x2, y2);
        }
        /* litmus strip */
        c.fillStyle = k === 0 ? "#e53935" : k === 1 ? "#9fa8da" : "#1e88e5";
        c.fillRect(470, 160, 40, 130);
        c.strokeStyle = "#eaf6ff"; c.lineWidth = 2; c.strokeRect(470, 160, 40, 130);
        c.fillStyle = "#9fc3dd"; c.font = "600 12px Arial,sans-serif";
        c.fillText("litmus", 490, 310);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(k === 0 ? "acid: H⁺ > OH⁻" : k === 1 ? "neutral: H⁺ = OH⁻" : "base: OH⁻ > H⁺", 320, 385);
        return;
      }
      if (mode === "compounds") {
        const NAMES = ["Common salt", "NaOH", "Bleaching powder", "Baking soda",
                       "Washing soda", "Plaster of Paris"];
        const FORM = ["NaCl", "NaOH", "CaOCl₂", "NaHCO₃", "Na₂CO₃·10H₂O", "CaSO₄·½H₂O"];
        const k = +ranges[0].value;
        /* formula card */
        c.fillStyle = "#ffd166"; c.font = "700 40px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(FORM[k], 320, 160);
        c.fillStyle = "#9fc3dd"; c.font = "700 20px Arial,sans-serif";
        c.fillText(NAMES[k], 320, 210);
        /* crystal-water highlight for washing soda / PoP */
        if (k === 4 || k === 5) {
          c.strokeStyle = "#4fd1a5"; c.lineWidth = 4;
          c.setLineDash([7, 5]);
          const w = k === 4 ? 250 : 230;
          c.strokeRect(320 + (k === 4 ? -10 : -4) - w / 2 + 60, 120, w, 56);
          c.setLineDash([]);
          c.fillStyle = "#4fd1a5"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("water of crystallisation", "स्फटिक जल"), 320, 100);
        }
        /* ion split visual for NaCl */
        if (k === 0) {
          c.fillStyle = "#7fd0ef"; c.font = "700 18px Arial,sans-serif";
          c.fillText("Na⁺", 230, 300); c.fillText("Cl⁻", 410, 300);
          c.strokeStyle = "#41607c"; c.lineWidth = 2;
          c.beginPath(); c.moveTo(265, 295); c.lineTo(385, 295); c.stroke();
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("common compounds of daily life", "दैनिक जीवन के सामान्य यौगिक"), 320, 385);
        return;
      }
      if (mode === "rxntype") {
        const t = +ranges[0].value;
        const EQS = ["2Mg + O₂ → 2MgO", "CaCO₃ → CaO + CO₂",
                     "AgNO₃ + NaCl → AgCl↓ + NaNO₃", "CH₄ + 2O₂ → CO₂ + 2H₂O"];
        /* equation banner */
        c.fillStyle = "#ffd166"; c.font = "700 22px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(EQS[t], 320, 90);
        /* schematic per type */
        c.lineWidth = 5;
        if (t === 0) {
          /* combination: two circles merge */
          orb(c, 230, 230, 40, "#7fd0ef");
          orb(c, 330, 230, 40, "#4fd1a5");
          neon(c, () => { c.moveTo(375, 230); c.lineTo(455, 230); }, "#ffd166", 5);
          neon(c, () => {
            c.moveTo(455, 230); c.lineTo(443, 222);
            c.moveTo(455, 230); c.lineTo(443, 238);
          }, "#ffd166", 4);
          orb(c, 510, 230, 52, "#ef5350");
          c.fillStyle = "#0a1826"; c.font = "700 13px Arial,sans-serif";
          c.fillText("AB", 510, 235);
          c.fillStyle = "#9fc3dd"; c.font = "600 13px Arial,sans-serif";
          c.fillText("A + B", 280, 310);
        } else if (t === 1) {
          /* decomposition: one splits */
          orb(c, 180, 230, 52, "#ef5350");
          c.fillStyle = "#0a1826"; c.font = "700 13px Arial,sans-serif"; c.fillText("AB", 180, 235);
          neon(c, () => { c.moveTo(250, 230); c.lineTo(330, 230); }, "#ffd166", 5);
          neon(c, () => {
            c.moveTo(330, 230); c.lineTo(318, 222);
            c.moveTo(330, 230); c.lineTo(318, 238);
          }, "#ffd166", 4);
          orb(c, 400, 190, 36, "#7fd0ef");
          orb(c, 400, 285, 36, "#4fd1a5");
          c.fillStyle = "#ffd166"; c.font = "700 14px Arial,sans-serif";
          c.fillText("heat Δ", 180, 330);
        } else if (t === 2) {
          /* precipitation: mix → solid settles */
          neon(c, () => {
            c.moveTo(220, 160); c.lineTo(220, 300); c.lineTo(420, 300); c.lineTo(420, 160);
          }, "#7fd0ef", 5);
          c.fillStyle = "rgba(127,208,239,.3)"; c.fillRect(224, 200, 192, 96);
          for (let k = 0; k < 14; k++) {
            const x2 = 235 + (k * 13) % 175;
            const y2 = 270 - ((k * 7) % 22);
            orb(c, x2, y2, 4, "#eceff1", false);
          }
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("↓ AgCl solid", 320, 330);
        } else {
          /* exothermic: system radiates heat out */
          c.fillStyle = "#7fd0ef"; c.beginPath(); c.arc(320, 240, 60, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#0a1826"; c.font = "700 13px Arial,sans-serif"; c.fillText("system", 320, 245);
          c.strokeStyle = "#ff8a5c"; c.lineWidth = 4;
          for (let k = 0; k < 8; k++) {
            const a2 = (k / 8) * Math.PI * 2 + pulse * 0.6;
            const x1 = 320 + Math.cos(a2) * 74, y1 = 240 + Math.sin(a2) * 74;
            const x2 = 320 + Math.cos(a2) * 110, y2 = 240 + Math.sin(a2) * 110;
            c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
          }
          c.fillStyle = "#ff8a5c"; c.font = "700 15px Arial,sans-serif";
          c.fillText("heat OUT (exo)", 320, 380);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("chemical reactions — types & evidence", "रासायनिक अभिक्रियाएँ — प्रकार व प्रमाण"), 320, 55);
        return;
      }
      if (mode === "formula") {
        const CMP = ["H\u2082O", "CO\u2082", "C\u2086H\u2081\u2082O\u2086", "NaCl", "CaCO\u2083"];
        const MASS = [18, 44, 180, 58.5, 100];
        const IONIC = [false, false, false, true, true];
        const ci = +ranges[0].value;
        /* big formula */
        c.fillStyle = "#eaf6ff"; c.font = "700 54px Georgia,serif"; c.textAlign = "center";
        c.fillText(CMP[ci], 320, 130);
        /* mass badge */
        const grow = 1 + Math.sin(pulse * 2.2) * 0.04;
        c.save();
        c.translate(320, 250);
        c.scale(grow, grow);
        c.fillStyle = IONIC[ci] ? "rgba(255,167,38,.9)" : "rgba(79,209,165,.9)";
        c.shadowColor = c.fillStyle;
        c.shadowBlur = 20;
        c.beginPath(); c.ellipse(0, 0, 130, 62, 0, 0, Math.PI * 2); c.fill();
        c.shadowBlur = 0;
        c.fillStyle = "#0a1826"; c.font = "700 30px Arial,sans-serif";
        c.fillText(MASS[ci] + " u", 0, 11);
        c.restore();
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
        c.fillText(IONIC[ci] ? BI("formula unit — simplest ratio", "\u0938\u0942\u0924\u094d\u0930 \u0907\u0908\u0908 \u2014 \u0938\u092c\u0938\u0947 \u0905\u0928\u0941\u092a\u093e\u0924")
                             : BI("molecular mass — one molecule", "\u090a\u0923\u0941 \u092d\u093e\u0930 \u2014 \u090f\u0915 \u090a\u0923\u0941"), 320, 350);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(IONIC[ci] ? "NaCl, CaCO\u2083 are ionic" : "H\u2082O, CO\u2082, C\u2086H\u2081\u2082O\u2086 are covalent", 320, 385);
        return;
      }
      if (mode === "corrosion") {
        const days = +ranges[0].value;
        const frac = days / 60;
        /* nail body */
        c.fillStyle = "#b0bec5"; c.fillRect(80, 175, 440, 50);
        c.beginPath(); c.moveTo(520, 175); c.lineTo(580, 200); c.lineTo(520, 225); c.closePath(); c.fill();
        c.beginPath(); c.arc(80, 200, 34, 0, Math.PI * 2); c.fill();
        /* rust creeping from head */
        const rustW = 440 * frac;
        if (rustW > 0) {
          c.fillStyle = "#bf360c";
          c.fillRect(80, 175, rustW, 50);
          c.fillStyle = "#e64a19";
          for (let k = 0; k < Math.floor(rustW / 24); k++) {
            c.beginPath();
            c.arc(92 + k * 24, 185 + (k % 3) * 14, 6, 0, Math.PI * 2);
            c.fill();
          }
        }
        /* water + O2 droplets falling on exposed part */
        for (let k = 0; k < 5; k++) {
          const dx2 = 560 - k * 30;
          const t2 = ((pulse * 0.8 + k * 0.2) % 1);
          orb(c, dx2, 90 + t2 * 70, 5, "#7fd0ef", false);
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("O\u2082 + H\u2082O", 520, 76);
        /* prevention strip */
        c.fillStyle = "#1d3b52"; c.fillRect(80, 290, 440, 64);
        c.strokeStyle = "#41607c"; c.lineWidth = 2; c.strokeRect(80, 290, 440, 64);
        c.fillStyle = "#4fd1a5"; c.font = "700 13px Arial,sans-serif";
        c.fillText(BI("prevent: paint \u00b7 galvanise (Zn) \u00b7 oil \u00b7 stainless (Cr+Ni)",
                      "\u0930\u094b\u0915\u0902: \u092a\u0947\u0909\u0902\u091f \u00b7 \u091c\u093f\u0902\u0915 \u00b7 \u0924\u0947\u0932 \u00b7 \u0938\u094d\u091f\u0947\u0928\u0932\u0947\u0938"), 300, 317);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("rust = hydrated iron(III) oxide", "\u091c\u0902\u0917 = \u091c\u0932 \u0932\u094b\u0939\u093e(III) \u0911\u0915\u094d\u0938\u093e\u0907\u0921"), 320, 385);
        return;
      }
      if (mode === "balance") {
        const o2 = +ranges[0].value, h2o = +ranges[1].value;
        const hL = 4, hR = 2 * h2o, oL = 2 * o2, oR = 2 + h2o;
        const bal = hL === hR && oL === oR;
        /* left pile (CH4 + o2 O2): C1 H4 O(2·o2) */
        function atomRow(x2, y2, counts, label) {
          const cols = { C: "#455a64", H: "#eceff1", O: "#e53935" };
          let dx2 = 0;
          ["C", "H", "O"].forEach(el => {
            for (let i = 0; i < counts[el]; i++) {
              c.fillStyle = cols[el];
              c.beginPath(); c.arc(x2 + dx2, y2 + (i % 3) * 24 + Math.floor(i / 3) * 0, 9, 0, Math.PI * 2);
              c.fill();
              dx2 += 22;
              if (dx2 > 240) { dx2 = 0; y2 += 0; }
            }
          });
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "left";
          c.fillText(label, x2, y2 - 34);
        }
        /* simpler count boxes instead of piles */
        function countBox(x2, y2, w2, title, counts, ok) {
          c.strokeStyle = ok ? "#4fd1a5" : "#ef5350"; c.lineWidth = 3;
          c.shadowColor = ok ? "#4fd1a5" : "#ef5350";
          c.shadowBlur = 10;
          c.strokeRect(x2, y2, w2, 90);
          c.shadowBlur = 0;
          c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(title, x2 + w2 / 2, y2 - 12);
          const labels = "C " + counts.C + "   H " + counts.H + "   O " + counts.O;
          c.fillStyle = ok ? "#4fd1a5" : "#ef5350"; c.font = "700 18px Arial,sans-serif";
          c.fillText(labels, x2 + w2 / 2, y2 + 54);
        }
        const leftC = { C: 1, H: 4, O: oL };
        const rightC = { C: 1, H: hR, O: oR };
        countBox(70, 140, 220, BI("Left side", "बाईं ओर"), leftC, false);
        countBox(350, 140, 220, BI("Right side", "दाईं ओर"), rightC, false);
        /* per-element match colouring */
        const matchH = hL === hR, matchO = oL === oR, matchC = true;
        c.font = "700 14px Arial,sans-serif";
        c.fillStyle = matchC ? "#4fd1a5" : "#ef5350";
        c.fillText("C " + (matchC ? "✓" : "✗"), 180, 260);
        c.fillStyle = matchH ? "#4fd1a5" : "#ef5350";
        c.fillText("H " + (matchH ? "✓" : "✗"), 250, 260);
        c.fillStyle = matchO ? "#4fd1a5" : "#ef5350";
        c.fillText("O " + (matchO ? "✓" : "✗"), 320, 260);
        /* equation */
        c.fillStyle = "#ffd166"; c.font = "700 17px Georgia,serif"; c.textAlign = "center";
        c.fillText("CH₄ + " + o2 + " O₂  →  CO₂ + " + h2o + " H₂O", 320, 80);
        c.fillStyle = bal ? "#4fd1a5" : "#ef5350"; c.font = "700 15px Arial,sans-serif";
        c.fillText(bal ? BI("✓ balanced", "✓ संतुलित") : BI("✗ not balanced", "✗ असंतुलित"), 320, 340);
      } else if (mode === "displace") {
        const zn = dsKind === "zn";
        /* reactivity series strip */
        const series = ["K", "Na", "Ca", "Mg", "Al", "Zn", "Fe", "Pb", "H", "Cu", "Ag", "Au"];
        c.fillStyle = "#1d3b52";
        c.fillRect(60, 40, 520, 46);
        c.strokeStyle = "#41607c"; c.lineWidth = 2;
        c.strokeRect(60, 40, 520, 46);
        c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        series.forEach((el, i) => {
          const x2 = 78 + i * 43;
          const hot = (zn && (el === "Zn" || el === "Cu")) || (!zn && (el === "Zn" || el === "Cu"));
          c.fillStyle = el === "Zn" ? "#4fd1a5" : el === "Cu" ? "#ff8a5c" : "#9fc3dd";
          c.fillText(el, x2, 68);
        });
        c.fillStyle = "#5b7893"; c.font = "600 11px Arial,sans-serif";
        c.fillText(BI("more reactive →", "अधिक क्रियाशील →"), 320, 104);
        /* beaker */
        neon(c, () => {
          c.moveTo(180, 150); c.lineTo(180, 350); c.lineTo(460, 350); c.lineTo(460, 150);
        }, "#5b87a8", 3);
        /* solution colour: blue CuSO4 fades when reaction */
        const blue = zn ? Math.max(0, 1 - ((pulse * 0.3) % 1.6)) : 1;
        c.fillStyle = "rgba(30,136,229," + (0.15 + blue * 0.5) + ")";
        c.fillRect(181, 190, 278, 159);
        /* metal strip */
        c.fillStyle = zn ? "#9e9e9e" : "#d4af37";
        c.fillRect(zn ? 250 : 340, 150, 26, 140);
        c.fillStyle = "#eaf6ff"; c.font = "700 12px Arial,sans-serif";
        c.fillText(zn ? "Zn" : "Cu", zn ? 263 : 353, 144);
        /* Cu deposit when reaction */
        if (zn) {
          for (let i = 0; i < 10; i++) {
            orb(c, 255 + ((i * 23) % 20), 260 + ((i * 31) % 60), 4, "#b87333", false);
          }
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(zn ? (blue > 0.5 ? BI("blue CuSO₄ still present", "नीला CuSO₄ अब भी")
                                   : BI("blue fades — Cu deposits", "नीला गायब — Cu जमा"))
                      : BI("blue stays — no reaction", "नीला बना रहता — कोई अभिक्रिया नहीं"), 320, 385);
      } else if (mode === "ph") {
        const p = +ranges[0].value;
        /* pH bar */
        const x0 = 60, w2 = 520;
        for (let i = 0; i <= 14; i++) {
          c.fillStyle = phColor(i);
          c.fillRect(x0 + (i / 15) * w2, 240, w2 / 15, 50);
        }
        c.strokeStyle = "#eaf6ff"; c.lineWidth = 2;
        c.strokeRect(x0, 240, w2, 50);
        /* marker */
        const mx2 = x0 + (p / 15) * w2 + w2 / 30;
        c.fillStyle = "#ffffff";
        c.beginPath(); c.moveTo(mx2, 228); c.lineTo(mx2 - 9, 210); c.lineTo(mx2 + 9, 210); c.closePath(); c.fill();
        c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillStyle = "#9fc3dd";
        for (let i = 0; i <= 14; i += 2) c.fillText(String(i), x0 + (i / 15) * w2 + w2 / 30, 316);
        /* beaker with pH colour */
        neon(c, () => {
          c.moveTo(250, 60); c.lineTo(250, 180); c.lineTo(390, 180); c.lineTo(390, 60);
        }, "#5b87a8", 3);
        c.fillStyle = phColor(p);
        c.globalAlpha = 0.85;
        c.fillRect(251, 90, 138, 89);
        c.globalAlpha = 1;
        c.fillStyle = "#0a1826"; c.font = "700 20px Arial,sans-serif";
        c.fillText("pH " + p, 320, 145);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("red acidic · green neutral · blue-violet basic",
                      "लाल अम्लीय · हरा तटस्थ · नीला-बैंगनी क्षारीय"), 320, 370);
      } else if (mode === "indicator") {
        const col = IND_COL[indKind][solKind];
        /* three tubes: acid / neutral / base with current indicator colours */
        const tubes = [["Acid", IND_COL[indKind].acid], ["Neutral", IND_COL[indKind].neutral], ["Base", IND_COL[indKind].base]];
        tubes.forEach((tb, i) => {
          const x2 = 140 + i * 180;
          const active = (solKind === "acid" && i === 0) || (solKind === "neutral" && i === 1) || (solKind === "base" && i === 2);
          neon(c, () => {
            c.moveTo(x2 - 34, 90); c.lineTo(x2 - 34, 300);
            c.quadraticCurveTo(x2 - 34, 330, x2, 330);
            c.quadraticCurveTo(x2 + 34, 330, x2 + 34, 300);
            c.lineTo(x2 + 34, 90);
          }, active ? "#ffd166" : "#5b87a8", active ? 4 : 2.5);
          c.fillStyle = tb[1];
          c.globalAlpha = 0.9;
          c.fillRect(x2 - 31, 160, 62, 168);
          c.globalAlpha = 1;
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI(tb[0], tb[0] === "Acid" ? "अम्ल" : tb[0] === "Base" ? "क्षार" : "तटस्थ"), x2, 76);
          /* colour name inside */
          c.fillStyle = "#0a1826"; c.font = "700 13px Arial,sans-serif";
          const nm = tb[0] === "Acid" ? IND[indKind].acid : tb[0] === "Base" ? IND[indKind].base : IND[indKind].neutral;
          c.fillText(BI(nm[0], IND_HI[indKind][tb[0].toLowerCase()]), x2, 250);
        });
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(IND[indKind].rule, 320, 385);
      } else if (mode === "titration") {
        const v = +ranges[0].value;
        let pH;
        if (v < 25) pH = 1 + (v / 25) * 5.9;
        else if (v === 25) pH = 7;
        else pH = Math.min(14, 7 + ((v - 25) / 25) * 7);
        /* burette */
        neon(c, () => { c.moveTo(150, 40); c.lineTo(150, 160); }, "#eaf6ff", 3);
        c.strokeStyle = "#eaf6ff"; c.lineWidth = 3;
        c.strokeRect(130, 40, 40, 90);
        c.fillStyle = "rgba(127,208,239,.4)";
        c.fillRect(131, 40 + (1 - v / 50) * 88, 38, Math.max(2, (v / 50) * 88));
        /* drips */
        const drips = Math.min(6, Math.ceil(v / 8));
        for (let i = 0; i < drips; i++) {
          const t2 = ((pulse * 1.2 + i * 0.17) % 1);
          orb(c, 150, 170 + t2 * 70, 4, "#7fd0ef", false);
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("NaOH", 150, 30);
        /* flask */
        neon(c, () => {
          c.moveTo(260, 200); c.lineTo(260, 240); c.lineTo(220, 330);
          c.lineTo(420, 330); c.lineTo(380, 240); c.lineTo(380, 200);
        }, "#5b87a8", 3);
        /* solution colour: colourless acidic → pink at/above7 */
        const flaskCol = pH >= 7 ? "rgba(236,64,122,.75)" : "rgba(236,64,122,.06)";
        c.fillStyle = flaskCol;
        c.beginPath();
        c.moveTo(232, 285); c.lineTo(408, 285); c.lineTo(420, 330); c.lineTo(220, 330);
        c.closePath(); c.fill();
        /* pH curve mini-graph */
        const gx0 = 460, gy0 = 320, gw = 150, gh = 220;
        c.strokeStyle = "#41607c"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(gx0, gy0); c.lineTo(gx0, gy0 - gh); c.moveTo(gx0, gy0);
        c.lineTo(gx0 + gw, gy0); c.stroke();
        neon(c, () => {
          for (let t2 = 0; t2 <= v; t2++) {
            let pp;
            if (t2 < 25) pp = 1 + (t2 / 25) * 5.9;
            else if (t2 === 25) pp = 7;
            else pp = Math.min(14, 7 + ((t2 - 25) / 25) * 7);
            const px2 = gx0 + (t2 / 50) * gw, py2 = gy0 - (pp / 14) * gh;
            if (t2 === 0) c.moveTo(px2, py2); else c.lineTo(px2, py2);
          }
        }, "#4fd1a5", 3);
        orb(c, gx0 + (v / 50) * gw, gy0 - (pH / 14) * gh, 6, "#ffd166");
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("pH curve", gx0 + gw / 2, 60);
        c.fillText(v + " mL", 150, 385);
      } else if (mode === "reactivity") {
        const m2 = RM_SYM[rmKind], sm = SOLUTION_METAL[rsKind];
        const reacts = SERIES[m2] < SERIES[sm];
        /* reactivity strip */
        const series = ["K", "Na", "Ca", "Mg", "Al", "Zn", "Fe", "Pb", "H", "Cu", "Ag", "Au"];
        c.fillStyle = "#1d3b52"; c.fillRect(40, 40, 560, 46);
        c.strokeStyle = "#41607c"; c.lineWidth = 2; c.strokeRect(40, 40, 560, 46);
        c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        series.forEach((el, i) => {
          c.fillStyle = el === m2 ? "#4fd1a5" : el === sm ? "#ff8a5c" : "#9fc3dd";
          c.fillText(el, 62 + i * 46, 68);
        });
        c.fillStyle = "#5b7893"; c.font = "600 11px Arial,sans-serif";
        c.fillText(BI("reactivity increases ←", "क्रियाशीलता बढ़ती ←"), 320, 104);
        /* beaker */
        neon(c, () => {
          c.moveTo(200, 160); c.lineTo(200, 350); c.lineTo(440, 350); c.lineTo(440, 160);
        }, "#5b87a8", 3);
        c.fillStyle = reacts ? "rgba(159,195,221,.3)" : "rgba(30,136,229,.45)";
        c.fillRect(201, 200, 238, 149);
        /* metal strip */
        c.fillStyle = reacts ? "#9e9e9e" : (m2 === "Cu" ? "#d4af37" : "#9e9e9e");
        c.fillRect(300, 160, 26, 150);
        c.fillStyle = "#eaf6ff"; c.font = "700 13px Arial,sans-serif";
        c.fillText(m2, 313, 152);
        /* deposits when reaction */
        if (reacts) {
          for (let i = 0; i < 9; i++) {
            orb(c, 305 + ((i * 21) % 18), 265 + ((i * 29) % 55), 4, sm === "Cu" ? "#b87333" : "#9e9e9e", false);
          }
        }
        c.fillStyle = reacts ? "#4fd1a5" : "#ef5350"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(reacts ? BI("✓ " + m2 + " displaces " + sm, "✓ " + m2 + " " + sm + " को हटाता")
                          : BI("✗ no reaction", "✗ कोई अभिक्रिया नहीं"), 320, 385);
      } else if (mode === "extract") {
        const st = +ranges[0].value;
        const stages = [
          [BI("Crushed ore", "कुचला अयस्क"), BI("froth / gravity", "झाग / गुरुत्व")],
          [BI("Roasting furnace", "उष्ण भट्टी"), BI("SO₂ escapes", "SO₂ निकलती")],
          [BI("Reduction furnace", "अपचय भट्ट"), BI("metal + CO", "धातु + CO")],
          [BI("Electrolytic cell", "विद्युत कोशिका"), BI("pure cathode", "शुद्ध कैथोड")]
        ][st];
        /* four-station flow line */
        neon(c, () => { c.moveTo(90, 200); c.lineTo(550, 200); }, "#5b87a8", 4);
        for (let i2 = 0; i2 < 4; i2++) {
          const x2 = 120 + i2 * 140;
          const active = i2 === st;
          if (active) { c.shadowColor = "#ffd166"; c.shadowBlur = 18; }
          c.fillStyle = active ? "#ffd166" : "#1d3b52";
          c.beginPath(); c.arc(x2, 200, active ? 44 : 34, 0, Math.PI * 2); c.fill();
          c.strokeStyle = active ? "#eaf6ff" : "#5b87a8"; c.lineWidth = active ? 4 : 2;
          c.stroke();
          c.shadowBlur = 0;
          c.fillStyle = active ? "#0a1826" : "#9fc3dd";
          c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(String(i2 + 1), x2, 206);
          c.fillStyle = active ? "#ffd166" : "#5b7893";
          c.font = "600 11px Arial,sans-serif";
          c.fillText(["Conc.", "Roast", "Reduce", "Refine"][i2], x2, 268);
        }
        /* moving pellet along flow */
        const t2 = (pulse * 0.4) % 1;
        orb(c, 120 + t2 * 420, 200, 9, "#4fd1a5");
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
        c.fillText(stages[0] + " → " + stages[1], 320, 110);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("step " + (st + 1) + " /4", 320, 385);
      } else {
        /* allotrope drawings */
        const cx2 = 300, cy2 = 210;
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
        if (alKind === "diamond") {
          /* tetrahedral lattice */
          const nodes = [[cx2, cy2 - 90], [cx2 - 90, cy2 + 40], [cx2 + 90, cy2 + 40],
                         [cx2, cy2 + 10], [cx2 - 50, cy2 - 40], [cx2 + 50, cy2 - 40],
                         [cx2 - 70, cy2 + 100], [cx2 + 70, cy2 + 100], [cx2, cy2 + 130]];
          const links = [[0, 4], [0, 5], [4, 1], [5, 2], [4, 3], [5, 3], [3, 1], [3, 2],
                         [1, 6], [2, 7], [3, 8], [6, 8], [7, 8]];
          neon(c, () => {
            links.forEach(l2 => {
              c.moveTo(nodes[l2[0]][0], nodes[l2[0]][1]);
              c.lineTo(nodes[l2[1]][0], nodes[l2[1]][1]);
            });
          }, "#b9f6ca", 2.5);
          nodes.forEach(n2 => orb(c, n2[0], n2[1], 9, "#b9f6ca", false));
          c.fillText(BI("each C bonded to4 — rigid3-D net", "हर C चार से जुड़ा — कठोर3-D जाल"), 320, 385);
        } else if (alKind === "graphite") {
          /* three sliding hexagon layers */
          for (let L = 0; L < 3; L++) {
            const oy2 = cy2 - 70 + L * 60 + Math.sin(pulse * 1.5 + L) * 6;
            const shift = Math.sin(pulse + L) * 10;
            for (let h2 = 0; h2 < 5; h2++) {
              const hx2 = cx2 - 120 + h2 * 56 + shift + (L % 2) * 28;
              neon(c, () => {
                for (let k = 0; k <= 6; k++) {
                  const a2 = (k / 6) * Math.PI * 2 + Math.PI / 6;
                  const px2 = hx2 + Math.cos(a2) * 24, py2 = oy2 + Math.sin(a2) * 14;
                  if (k === 0) c.moveTo(px2, py2); else c.lineTo(px2, py2);
                }
              }, "#90a4ae", 3);
            }
          }
          c.fillStyle = "#90a4ae";
          c.fillText(BI("layers slide — soft, conducts", "परतें खिसकती — नरम, चालक"), 320, 385);
        } else {
          /* C60 buckyball: pentagon-hint circle with nodes */
          neon(c, () => c.arc(cx2, cy2, 110, 0, Math.PI * 2), "#ce93d8", 2.5);
          for (let i = 0; i < 20; i++) {
            const a2 = (i / 20) * Math.PI * 2 + pulse * 0.3;
            const r2 = i % 2 ? 60 : 95;
            const nx2 = cx2 + Math.cos(a2) * r2, ny2 = cy2 + Math.sin(a2) * r2 * 0.9;
            orb(c, nx2, ny2, 7, "#ce93d8", false);
            c.strokeStyle = "rgba(206,147,216,.6)"; c.lineWidth = 1.5;
            const a3 = ((i + 1) / 20) * Math.PI * 2 + pulse * 0.3;
            const r3 = (i + 1) % 2 ? 60 : 95;
            c.beginPath(); c.moveTo(nx2, ny2);
            c.lineTo(cx2 + Math.cos(a3) * r3, cy2 + Math.sin(a3) * r3 * 0.9); c.stroke();
          }
          c.fillStyle = "#ce93d8";
          c.fillText("C₆₀ —60 carbons in a cage", 320, 385);
        }
      }
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      pulse += dt;
      draw();
      raf = requestAnimationFrame(frame);
    }
    ranges.forEach(r2 => r2.addEventListener("input", update));
    dsSegs.forEach(s2 => s2.addEventListener("click", () => {
      dsKind = s2.dataset.ds;
      dsSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    indSegs.forEach(s2 => s2.addEventListener("click", () => {
      indKind = s2.dataset.ind;
      indSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    solSegs.forEach(s2 => s2.addEventListener("click", () => {
      solKind = s2.dataset.sol;
      solSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    rmSegs.forEach(s2 => s2.addEventListener("click", () => {
      rmKind = s2.dataset.rm;
      rmSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    rsSegs.forEach(s2 => s2.addEventListener("click", () => {
      rsKind = s2.dataset.rs;
      rsSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    alSegs.forEach(s2 => s2.addEventListener("click", () => {
      alKind = s2.dataset.al;
      alSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Env magnification — batch 27: pesticide climbs the food chain.
     ============================================================ */
  function envLab2Magnify() { /* placeholder removed */ }

  /* ============================================================
     Tissue lab — batch 26: five tissue types explorer.
     ============================================================ */
  function tissueLab(mode, body, init) {
    const hint = mode === "levels"
      ? BI("Cell → tissue → organ → system → organism — zoom out.",
           "कोशिका → ऊतक → अंग → तंत्र → जीव — दृश्य बड़ा करें।")
      : mode === "care"
      ? BI("Posture, nutrition, exercise — tissue health is daily habits.",
           "मुद्रा, पोषण, व्यायाम — ऊतक स्वास्थ्य दैनिक आदतें।")
      : BI("Pick a tissue — where it lives and what it does.",
                   "ऊतक चुनें — कहाँ रहता व क्या करता।");
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Tissue lab · ऊतक प्रयोग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' +
      '<div class="sim-controls"></div>' +
      '<div class="sim-seg" role="group" aria-label="Tissue · ऊतक">' +
      '<button type="button" data-tt="meri" aria-pressed="true">' + BI("Meristematic", "विभज्योतक") + '</button>' +
      '<button type="button" data-tt="epi" aria-pressed="false">' + BI("Epithelial", "उपकला") + '</button>' +
      '<button type="button" data-tt="con" aria-pressed="false">' + BI("Connective", "संयोजी") + '</button>' +
      '<button type="button" data-tt="mus" aria-pressed="false">' + BI("Muscular", "पेशी") + '</button>' +
      '<button type="button" data-tt="nerv" aria-pressed="false">' + BI("Nervous", "तंत्रिका") + '</button>' +
      '<button type="button" data-tt="plant" aria-pressed="false">' + BI("Plant simple", "पादप सरल") + '</button>' +
      '<button type="button" data-tt="collen" aria-pressed="false">' + BI("Collenchyma", "कोलेन्काइमा") + '</button>' +
      '<button type="button" data-tt="scleren" aria-pressed="false">' + BI("Sclerenchyma", "स्क्लेरेन्काइमा") + '</button></div>' +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const ctlHost = body.querySelector(".sim-controls");
    if (mode === "levels") {
      ctlHost.innerHTML = '<label class="sim-ctl"><span>' + BI("Level", "स्तर") + '</span>' +
        '<input type="range" min="0" max="4" step="1" value="0"><output>Cell</output></label>';
      const sg = body.querySelector(".sim-seg"); if (sg) sg.style.display = "none";
    }
    if (mode === "care") {
      ctlHost.innerHTML = '<label class="sim-ctl"><span>' + BI("Habit", "आदत") + '</span>' +
        '<input type="range" min="0" max="3" step="1" value="0"><output>Posture</output></label>';
      const sg = body.querySelector(".sim-seg"); if (sg) sg.style.display = "none";
    }
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const ttSegs = [...body.querySelectorAll("[data-tt]")];
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let ttKind = init || "meri";
    const T = {
      meri: [BI("Growing tips — root & shoot", "वृद्धि-शीर्ष — जड़ व प्ररोह"),
             BI("Divides continuously", "निरंतर विभाजन"), BI("small cells · thin walls · virtually no vacuoles", "छोटी कोशिकाएँ · पतली भित्ति · रिक्तिका लगभग नहीं")],
      epi: [BI("Skin, gut lining, glands", "त्वचा, आँत-आस्तर, ग्रंथियाँ"),
            BI("Protection + secretion", "सुरक्षा + स्रावण"), BI("tightly packed cells cover surfaces", "कसकर जुड़ी कोशिकाएँ सतहों को ढकती हैं")],
      con: [BI("Blood, bone, cartilage, tendon", "रक्त, अस्थि, उपास्थि, कंडरा"),
            BI("Support + transport", "आधार + परिवहन"), BI("cells embedded in a non-living matrix", "निर्जीव आधात्री में स्थित कोशिकाएँ")],
      mus: [BI("Skeletal, cardiac, smooth", "कंकाल, हृदय, चिकनी"),
            BI("Contraction & movement", "संकुचन व गति"), BI("elongated cells specialised to shorten", "छोटी होने के लिए विशिष्ट लंबी कोशिकाएँ")],
      nerv: [BI("Brain, spinal cord, nerves", "मस्तिष्क, मेरुरज्जु, तंत्रिकाएँ"),
             BI("Fast signalling", "शीघ्र संकेतन"), BI("neuron: dendrite → cell body → axon", "न्यूरॉन: डेन्ड्राइट → कोशिका-काय → ऐक्सॉन")],
      plant: [BI("Parenchyma · Collenchyma · Sclerenchyma", "पैरेन्काइमा · कोलेन्काइमा · स्क्लेरेन्काइमा"),
              BI("storage · flexibility · strength", "संचय · लचीलापन · शक्ति"),
              BI("thin walls / thick corners / lignified walls", "पतली भित्ति / मोटे कोने / लिग्निन-युक्त भित्ति")],
      collen: [BI("Stem cortex · petioles · leaf veins", "तने का वल्कुट · पर्णवृंत · पर्ण-शिराएँ"),
               BI("Living flexible support", "जीवित लचीला आधार"),
               BI("pectin thickens cell corners unevenly", "पेक्टिन कोशिकाओं के कोनों को असमान रूप से मोटा करता है")],
      scleren: [BI("Stems · leaf veins · hard seed coats", "तने · पर्ण-शिराएँ · कठोर बीज-आवरण"),
                BI("Rigid mechanical strength", "कठोर यांत्रिक शक्ति"),
                BI("thick lignified walls · usually dead at maturity", "मोटी लिग्निन-युक्त भित्ति · सामान्यतः परिपक्वता पर मृत")]
    };
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "levels" || mode === "care") {
        const rg = body.querySelector('.sim-controls input');
        const k = rg ? +rg.value : 0;
        const rd = body.querySelectorAll(".sim-read b");
        const la = body.querySelector(".sim-lab-a"), lb = body.querySelector(".sim-lab-b");
        const eq2 = body.querySelector(".sim-eq"), na = body.querySelector(".sim-nature");
        const out2 = body.querySelector(".sim-controls output");
        if (mode === "levels") {
          const LVL = ["Cell", "Tissue", "Organ", "Organ system", "Organism"];
          const LVL_HI = ["कोशिका", "ऊतक", "अंग", "अंग तंत्र", "जीव"];
          const EX = ["basic structural unit", "group of similar cells",
                      "team of tissues works together", "organs cooperate (heart + vessels)",
                      "the whole living being"];
          const EX_HI = ["मूल संरचनात्मक इकाई", "समान कोशिकाओं का समूह",
                         "ऊतकों की टीम एक साथ", "अंग सहयोग (हृदय + वाहिनियाँ)",
                         "सम्पूर्ण जीवित प्राणी"];
          if (out2) out2.textContent = BI(LVL[k], LVL_HI[k]);
          rd[0].textContent = BI(LVL[k], LVL_HI[k]);
          rd[1].textContent = BI(EX[k], EX_HI[k]);
          if (la) la.textContent = BI("Level", "स्तर");
          if (lb) lb.textContent = BI("Example", "उदाहरण");
          if (eq2) eq2.textContent = k === 0
            ? BI("Cell — the starting structural unit", "कोशिका — प्रारंभिक संरचनात्मक इकाई")
            : BI(LVL[k - 1], LVL_HI[k - 1]) + " → " + BI(LVL[k], LVL_HI[k]);
          if (na) na.textContent = BI("each level adds organisation",
                                      "हर स्तर संगठन जोड़ता");
        } else {
          const HAB = ["Posture", "Nutrition", "Exercise", "Injury care"];
          const HAB_HI = ["मुद्रा", "पोषण", "व्यायाम", "चोट देखभाल"];
          const TIP = ["straight spine, screen at eye level — discs stay even",
                       "protein + vitamin C — collagen heals tissue",
                       "stretch daily — blood carries oxygen to tissues",
                       "rest, ice, support — repair before load"];
          const TIP_HI = ["सीधी रीढ़, स्क्रीन आँखों की ऊँचाई — डिस्क संतुलित",
                          "प्रोटीन + विटामिन C — कोलेजन ऊतक भरता",
                          "रोज़ खिंचाव — रक्त ऊतकों में ऑक्सीजन पहुँचाए",
                          "आराम, बर्फ़, सहारा — भार से पहले मरम्मत"];
          if (out2) out2.textContent = BI(HAB[k], HAB_HI[k]);
          rd[0].textContent = BI(HAB[k], HAB_HI[k]);
          rd[1].textContent = BI(TIP[k], TIP_HI[k]);
          if (la) la.textContent = BI("Habit", "आदत");
          if (lb) lb.textContent = BI("Tissue effect", "ऊतक प्रभाव");
          if (eq2) eq2.textContent = BI(HAB[k], HAB_HI[k]) + " → " + BI("healthy tissue", "स्वस्थ ऊतक");
          if (na) na.textContent = BI("prevention beats treatment",
                                      "रोकथाम उपचार से बेहतर");
        }
        return;
      }
      reads[0].textContent = T[ttKind][0];
      reads[1].textContent = T[ttKind][1];
      labA.textContent = BI("Location", "स्थान");
      labB.textContent = BI("Function", "कार्य");
      eq.textContent = T[ttKind][2];
      chip.textContent = ttKind === "meri" ? BI("plant regions specialised for continuous division", "निरंतर विभाजन के लिए विशिष्ट पादप-क्षेत्र")
        : ttKind === "epi" ? BI("covers surfaces in continuous sheets", "सतहों को निरंतर परतों में ढकता")
        : ttKind === "con" ? BI("the matrix determines mechanical properties", "आधात्री यांत्रिक गुण तय करता है")
        : ttKind === "mus" ? BI("three kinds — one shared property: contraction", "तीन प्रकार — एक साझा गुण: संकुचन")
        : ttKind === "plant" ? BI("compare all three simple permanent tissues", "तीनों सरल स्थायी ऊतकों की तुलना")
        : ttKind === "collen" ? BI("living cells bend and stretch as the organ grows", "जीवित कोशिकाएँ अंग बढ़ने पर मुड़ और खिंच सकती हैं")
        : ttKind === "scleren" ? BI("walls keep supporting after the cell dies", "कोशिका की मृत्यु के बाद भी भित्ति आधार देती है")
        : BI("rapid directional communication", "शीघ्र दिशात्मक संचार");
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "levels") {
        const rg = body.querySelector('.sim-controls input');
        const k = rg ? +rg.value : 0;
        const LVL = ["Cell", "Tissue", "Organ", "System", "Organism"];
        const LVL_HI = ["कोशिका", "ऊतक", "अंग", "तंत्र", "जीव"];
        const spacing = 110;
        const startX = 320 - ((5 - 1) * spacing) / 2;
        for (let n = 0; n < 5; n++) {
          const x2 = startX + n * spacing;
          if (n < 4) {
            const lc = n < k ? "#4fd1a5" : "#41607c";
            neon(c, () => { c.moveTo(x2 + 30, 200); c.lineTo(x2 + spacing - 30, 200); }, lc, 4);
          }
          orb(c, x2, 200, n === k ? 26 : 20, n === k ? "#ffd166" : (n < k ? "#4fd1a5" : "#5b7893"), n !== k);
          c.fillStyle = "#0a1826"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(String(n + 1), x2, 205);
          c.fillStyle = n === k ? "#ffd166" : "#9fc3dd";
          c.font = "700 13px Arial,'Noto Sans Devanagari Embedded',sans-serif";
          c.fillText(BI(LVL[n], LVL_HI[n]), x2, 250);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,'Noto Sans Devanagari Embedded',sans-serif";
        c.fillText(BI("levels of organisation", "संगठन के स्तर"), 320, 330);
        return;
      }
      if (mode === "care") {
        const rg = body.querySelector('.sim-controls input');
        const k = rg ? +rg.value : 0;
        neon(c, () => c.arc(320, 110, 30, 0, Math.PI * 2), "#7fd0ef", 6);
        c.beginPath();
        if (k === 0) {
          c.moveTo(320, 142); c.lineTo(320, 270);
          c.moveTo(320, 170); c.lineTo(270, 220);
          c.moveTo(320, 170); c.lineTo(370, 220);
          c.moveTo(320, 270); c.lineTo(285, 340);
          c.moveTo(320, 270); c.lineTo(355, 340);
        } else if (k === 1) {
          c.stroke();
          c.strokeStyle = "#4fd1a5"; c.lineWidth = 5;
          c.beginPath(); c.arc(320, 230, 80, 0, Math.PI * 2); c.stroke();
          c.beginPath(); c.moveTo(320, 150); c.lineTo(320, 310); c.stroke();
          c.beginPath(); c.moveTo(240, 230); c.lineTo(400, 230); c.stroke();
          c.fillStyle = "#4fd1a5"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("protein · vitamins · energy", "प्रोटीन · विटामिन · ऊर्जा"), 320, 360);
          c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
          c.fillText(BI("balanced plate", "संतुलन थाली"), 320, 385);
          return;
        } else if (k === 2) {
          c.moveTo(320, 142); c.lineTo(320, 260);
          c.moveTo(320, 165); c.lineTo(255, 130);
          c.moveTo(320, 165); c.lineTo(390, 190);
          c.moveTo(320, 260); c.lineTo(265, 345);
          c.moveTo(320, 260); c.lineTo(380, 330);
        } else {
          c.moveTo(320, 142); c.lineTo(320, 260);
          c.moveTo(320, 170); c.lineTo(275, 235);
          c.moveTo(320, 170); c.lineTo(370, 225);
          c.moveTo(320, 260); c.lineTo(290, 345);
          c.moveTo(320, 260); c.lineTo(352, 345);
        }
        c.stroke();
        if (k === 3) {
          neon(c, () => { c.moveTo(262, 215); c.lineTo(292, 250); }, "#ffd166", 7);
          neon(c, () => { c.moveTo(268, 250); c.lineTo(296, 214); }, "#ffd166", 7);
        }
        const TIPS = ["upright spine", "balanced diet", "daily stretch", "rest · ice · support"];
        const TIPS_HI = ["सीधी रीढ़", "संतुलन भोजन", "रोज़ खिंचाव", "आराम · बर्फ़ · सहारा"];
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI(TIPS[k], TIPS_HI[k]), 320, 385);
        return;
      }
      const cx2 = 320, cy2 = 200;
      c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
      if (ttKind === "meri") {
        /* small dividing cells grid */
        for (let r2 = 0; r2 < 3; r2++) for (let q = 0; q < 5; q++) {
          const x2 = 160 + q * 80, y2 = 130 + r2 * 70;
          const div = (r2 + q) % 3 === 0;
          c.strokeStyle = div ? "#ffd166" : "#4fd1a5";
          c.lineWidth = div ? 4 : 2.5;
          c.strokeRect(x2 - 30, y2 - 24, 60, 48);
          if (div) {
            c.beginPath(); c.moveTo(x2, y2 - 24); c.lineTo(x2, y2 + 24); c.stroke();
          }
          c.fillStyle = div ? "rgba(255,209,102,.3)" : "rgba(79,209,165,.2)";
          c.fillRect(x2 - 30, y2 - 24, 60, 48);
        }
        c.fillText(BI("small cells · actively dividing · thin walls", "छोटी कोशिकाएँ · सक्रिय विभाजन · पतली भित्ति"), 320, 370);
      } else if (ttKind === "epi") {
        /* tightly packed sheet */
        for (let q = 0; q < 7; q++) for (let r2 = 0; r2 < 2; r2++) {
          const x2 = 130 + q * 65, y2 = 160 + r2 * 60;
          c.fillStyle = "rgba(127,208,239,.3)";
          c.beginPath();
          c.moveTo(x2 - 28, y2 + 24);
          c.lineTo(x2 - 28, y2 - 20);
          c.quadraticCurveTo(x2, y2 - 34, x2 + 28, y2 - 20);
          c.lineTo(x2 + 28, y2 + 24);
          c.closePath(); c.fill();
          c.strokeStyle = "#7fd0ef"; c.lineWidth = 2.5; c.stroke();
          c.fillStyle = "#0a1826"; c.beginPath(); c.arc(x2, y2, 8, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = "#9fc3dd";
        c.fillText(BI("packed sheet · free surface on top", "सटी परत · ऊपर मुक्त सतह"), 320, 370);
      } else if (ttKind === "con") {
        /* cells scattered in matrix */
        c.strokeStyle = "rgba(255,209,102,.4)"; c.lineWidth = 8;
        for (let k = -1; k <= 1; k++) {
          c.beginPath();
          c.moveTo(140, 200 + k * 70);
          c.quadraticCurveTo(320, 170 + k * 70, 500, 210 + k * 70);
          c.stroke();
        }
        const cells = [[200, 170], [330, 230], [430, 160], [250, 280], [460, 270], [160, 240]];
        cells.forEach((p2, i2) => {
          c.fillStyle = "#7fd0ef";
          c.beginPath();
          c.ellipse(p2[0], p2[1], 16, 10, pulse * 0.5 + i2, 0, Math.PI * 2);
          c.fill();
        });
        c.fillStyle = "#9fc3dd";
        c.fillText(BI("cells + fibres in a matrix", "मैट्रिक्स में कोशिकाएँ + रेशे"), 320, 370);
      } else if (ttKind === "mus") {
        /* striped muscle fibres */
        for (let f2 = 0; f2 < 4; f2++) {
          const y2 = 130 + f2 * 55;
          c.save(); c.shadowColor = "rgba(239,83,80,.75)"; c.shadowBlur = 14;
          c.strokeStyle = "#ef5350"; c.lineWidth = 18;
          c.beginPath(); c.moveTo(120, y2); c.lineTo(520, y2); c.stroke(); c.restore();
          c.strokeStyle = "#0a1826"; c.lineWidth = 3;
          for (let x2 = 130; x2 < 520; x2 += 26) {
            c.beginPath(); c.moveTo(x2, y2 - 9); c.lineTo(x2, y2 + 9); c.stroke();
          }
          /* contraction wave */
          const t2 = (pulse * 1.2 + f2 * 0.2) % 1;
          c.fillStyle = "rgba(255,209,102,.7)";
          c.beginPath(); c.arc(120 + t2 * 400, y2, 8, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = "#9fc3dd";
        c.fillText(BI("striated fibres · contraction wave", "पट्टिबद्ध रेशे · संकुचन तरंग"), 320, 370);
      } else if (ttKind === "collen") {
        /* Living cells: dark reinforced corners and a visible nucleus. */
        for (let r2 = 0; r2 < 3; r2++) for (let q = 0; q < 5; q++) {
          const x2 = 150 + q * 85, y2 = 125 + r2 * 72;
          c.fillStyle = "rgba(139,195,74,.22)"; c.fillRect(x2 - 34, y2 - 27, 68, 54);
          c.strokeStyle = "#8bc34a"; c.lineWidth = 3; c.strokeRect(x2 - 34, y2 - 27, 68, 54);
          c.fillStyle = "#ffd166";
          [[-34,-27],[34,-27],[-34,27],[34,27]].forEach(pt => {
            c.beginPath(); c.arc(x2 + pt[0], y2 + pt[1], 7, 0, Math.PI * 2); c.fill();
          });
          c.fillStyle = "#173b35"; c.beginPath(); c.arc(x2, y2, 10, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = "#9fc3dd";
        c.fillText(BI("living nuclei · pectin-thickened corners", "जीवित केंद्रक · पेक्टिन से मोटे कोने"), 320, 365);
      } else if (ttKind === "scleren") {
        /* Thick lignified fibres with narrow empty lumens and no living nuclei. */
        for (let f2 = 0; f2 < 6; f2++) {
          const y2 = 105 + f2 * 42;
          c.fillStyle = "rgba(141,110,99,.65)"; c.fillRect(115, y2, 410, 24);
          c.strokeStyle = "#d7a86e"; c.lineWidth = 7; c.strokeRect(115, y2, 410, 24);
          c.fillStyle = "#0a1826"; c.fillRect(135, y2 + 8, 370, 8);
        }
        c.fillStyle = "#9fc3dd";
        c.fillText(BI("thick lignified wall · narrow empty lumen", "मोटी लिग्निन-भित्ति · संकरा खाली ल्यूमेन"), 320, 365);
      } else if (ttKind === "plant") {
        /* three plant tissue columns by wall thickness */
        const cols = [
          [BI("Parenchyma", "पैरेन्काइमा"), 3, "rgba(67,160,71,.35)"],
          [BI("Collenchyma", "कोलेन्काइमा"), 7, "rgba(139,195,74,.35)"],
          [BI("Sclerenchyma", "स्क्लेरेन्काइमा"), 12, "rgba(141,110,99,.4)"]
        ];
        cols.forEach((cl, i2) => {
          const x2 = 130 + i2 * 170;
          c.fillStyle = cl[2];
          c.fillRect(x2, 130, 130, 150);
          c.strokeStyle = "#43a047";
          c.lineWidth = cl[1];
          c.strokeRect(x2, 130, 130, 150);
          /* nucleus */
          c.fillStyle = "#0a1826";
          c.beginPath(); c.arc(x2 + 65, 205, 14, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(cl[0], x2 + 65, 310);
        });
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("wall thickness ↑ support ↑", "भित्ति मोटाई ↑ सहारा ↑"), 320, 370);
      } else {
        /* neuron */
        c.strokeStyle = "#ab47bc"; c.lineWidth = 4;
        for (let k = -2; k <= 2; k++) {
          c.beginPath();
          c.moveTo(160, 210);
          c.quadraticCurveTo(110, 210 + k * 34, 70, 210 + k * 55);
          c.stroke();
        }
        c.fillStyle = "#ab47bc";
        c.beginPath(); c.arc(190, 210, 36, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#0a1826"; c.beginPath(); c.arc(190, 210, 13, 0, Math.PI * 2); c.fill();
        /* axon with myelin + pulse */
        c.strokeStyle = "#ab47bc"; c.lineWidth = 7;
        c.beginPath(); c.moveTo(226, 210); c.lineTo(520, 210); c.stroke();
        c.fillStyle = "#7e57c2";
        for (let i2 = 0; i2 < 5; i2++) c.fillRect(250 + i2 * 56, 198, 42, 24);
        const t2 = (pulse * 1.4) % 1;
        c.fillStyle = "#ffd166";
        c.beginPath(); c.arc(226 + t2 * 294, 210, 9, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#9fc3dd";
        c.fillText(BI("signal: dendrite → soma → axon", "संकेत: दंतिका → कोशिका → अक्षीय"), 320, 370);
      }
    }
    const rgCtl = ctlHost.querySelector('input[type="range"]');
    if (rgCtl) rgCtl.addEventListener("input", update);
    ttSegs.forEach(s2 => s2.addEventListener("click", () => {
      ttKind = s2.dataset.tt;
      ttSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    ttSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2.dataset.tt === ttKind)));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }

  /* ============================================================
     Diversity lab — batch 26: five kingdoms.
     ============================================================ */
  function kingdomLab(mode, body, init) {
    const hint = BI("Five kingdoms — cell type, nutrition, example.",
                   "पाँच राज्य — कोशिका, पोषण, उदाहरण।");
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Kingdom lab · राज्य प्रयोग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' +
      '<div class="sim-seg" role="group" aria-label="Kingdom · राज्य">' +
      '<button type="button" data-kg="monera" aria-pressed="true">Monera</button>' +
      '<button type="button" data-kg="protista" aria-pressed="false">Protista</button>' +
      '<button type="button" data-kg="fungi" aria-pressed="false">Fungi</button>' +
      '<button type="button" data-kg="plantae" aria-pressed="false">Plantae</button>' +
      '<button type="button" data-kg="animalia" aria-pressed="false">Animalia</button></div>' +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const kgSegs = [...body.querySelectorAll("[data-kg]")];
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let kgKind = init || "monera";
    const K = {
      monera: [BI("Prokaryotic · no nucleus", "प्रोकैरियोटिक · केंद्रक नहीं"),
               BI("Bacteria — E. coli, cyanobacteria", "जीवाणु — E. coli, नीलहरित"), "no membrane-bound organelles"],
      protista: [BI("Eukaryotic · single cell", "यूकैरियोटिक · एककोशिकीय"),
                 BI("Amoeba, Paramecium, algae", "अमीबा, पैरामीशियम, शैवाल"), "first true eukaryotes"],
      fungi: [BI("Eukaryotic · cell wall of chitin", "यूकैरियोटिक · काइटिन भित्ति"),
              BI("Yeast, mushroom, mould", "खमीर, कुकुरमुत्ता, फफूँद"), "absorptive heterotrophs"],
      plantae: [BI("Eukaryotic · cellulose wall", "यूकैरियोटिक · सेलूलोज़ भित्ति"),
                BI("Multicellular autotrophs", "बहुकोशिकीय स्वपोषी"), "photosynthesis — chloroplasts"],
      animalia: [BI("Eukaryotic · no wall", "यूकैरियोटिक · भित्ति नहीं"),
                 BI("Multicellular heterotrophs", "बहुकोशिकीय विषमपोषी"), "ingest — move & respond"]
    };
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      reads[0].textContent = K[kgKind][0];
      reads[1].textContent = K[kgKind][1];
      labA.textContent = BI("Cell", "कोशिका");
      labB.textContent = BI("Members", "सदस्य");
      eq.textContent = K[kgKind][2];
      chip.textContent = kgKind === "monera" ? BI("only kingdom without a nucleus", "एकमात्र राज्य बिना केंद्रक")
        : kgKind === "protista" ? BI("the stepping stone to complex life", "जटिल जीवन की सोपान")
        : kgKind === "fungi" ? BI("decomposers — nature's recyclers", "अपघटक — प्रकृति के पुनर्चक्रक")
        : kgKind === "plantae" ? BI("make their own food", "स्वयं भोजन बनाते")
                                : BI("eat, move, sense", "खाते, चलते, अनुभव करते");
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      const cx2 = 320, cy2 = 195;
      c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
      if (kgKind === "monera") {
        /* scattered bacteria */
        for (let i2 = 0; i2 < 7; i2++) {
          const a2 = (i2 / 7) * Math.PI * 2 + pulse * 0.4;
          const x2 = cx2 + Math.cos(a2) * 130, y2 = cy2 + Math.sin(a2) * 90;
          c.fillStyle = "rgba(127,208,239,.7)";
          c.shadowColor = "rgba(127,208,239,.8)"; c.shadowBlur = 12;
          c.beginPath(); c.ellipse(x2, y2, 34, 16, a2, 0, Math.PI * 2); c.fill();
          c.shadowBlur = 0;
          neon(c, () => {
            c.moveTo(x2 + 30, y2);
            c.quadraticCurveTo(x2 + 50, y2 + Math.sin(pulse * 5 + i2) * 10, x2 + 66, y2);
          }, "#ffd166", 2);
        }
        c.fillText(BI("prokaryotic cells — no nucleus", "प्रोकैरियोटिक कोशिकाएँ — केंद्रक नहीं"), 320, 370);
      } else if (kgKind === "protista") {
        /* amoeba with pseudopods */
        c.fillStyle = "rgba(79,209,165,.7)";
        c.shadowColor = "rgba(79,209,165,.85)"; c.shadowBlur = 16;
        c.beginPath();
        for (let a2 = 0; a2 < Math.PI * 2; a2 += 0.3) {
          const r2 = 70 + Math.sin(a2 * 3 + pulse * 2) * 22;
          const px2 = cx2 + Math.cos(a2) * r2, py2 = cy2 + Math.sin(a2) * r2 * 0.85;
          if (a2 === 0) c.moveTo(px2, py2); else c.lineTo(px2, py2);
        }
        c.closePath(); c.fill();
        c.shadowBlur = 0;
        c.fillStyle = "#0a1826";
        c.beginPath(); c.arc(cx2 - 15, cy2 - 10, 16, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#ffd166";
        c.beginPath(); c.arc(cx2 + 30, cy2 + 18, 8, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#9fc3dd";
        c.fillText(BI("amoeba — pseudopods reach out", "अमीबा — छद्मपाद निकलते"), 320, 370);
      } else if (kgKind === "fungi") {
        /* mushroom + hyphae */
        for (let k = -3; k <= 3; k++) {
          const kk = k;
          neon(c, () => {
            c.moveTo(cx2, cy2 + 80);
            c.quadraticCurveTo(cx2 + kk * 50, cy2 + 40, cx2 + kk * 70, cy2 + 90);
          }, "#ab47bc", 3);
        }
        c.fillStyle = "#ce93d8";
        c.shadowColor = "rgba(171,71,188,.8)"; c.shadowBlur = 16;
        c.beginPath(); c.ellipse(cx2, cy2 - 20, 95, 55, 0, Math.PI, 0); c.fill();
        c.shadowBlur = 0;
        c.fillStyle = "#f3e5f5";
        c.fillRect(cx2 - 18, cy2 - 20, 36, 80);
        c.fillStyle = "#9fc3dd";
        c.fillText(BI("mushroom fruiting body + hyphae", "कुकुरमुत्ता + धागे"), 320, 370);
      } else if (kgKind === "plantae") {
        /* plant cells with chloroplasts */
        for (let r2 = 0; r2 < 2; r2++) for (let q = 0; q < 3; q++) {
          const x2 = 200 + q * 120, y2 = 155 + r2 * 90;
          c.fillStyle = "rgba(67,160,71,.3)";
          c.fillRect(x2 - 50, y2 - 36, 100, 72);
          c.save(); c.shadowColor = "rgba(67,160,71,.85)"; c.shadowBlur = 12;
          c.strokeStyle = "#43a047"; c.lineWidth = 4;
          c.strokeRect(x2 - 50, y2 - 36, 100, 72); c.restore();
          for (let g = 0; g < 3; g++) {
            c.fillStyle = "#66bb6a";
            c.beginPath();
            c.ellipse(x2 - 25 + g * 25, y2 + (g % 2 ? 12 : -12), 12, 7, pulse + g, 0, Math.PI * 2);
            c.fill();
          }
        }
        c.fillStyle = "#9fc3dd";
        c.fillText(BI("cellulose walls + chloroplasts", "सेलूलोज़ भित्ति + हरितलवक"), 320, 370);
      } else {
        /* animal cell cluster (no wall) */
        const cells = [[240, 170], [340, 150], [410, 220], [300, 250], [210, 240], [370, 300]];
        cells.forEach((p2, i2) => {
          c.fillStyle = "rgba(255,138,92,.55)";
          c.beginPath();
          const wob = Math.sin(pulse * 2 + i2) * 4;
          c.ellipse(p2[0], p2[1], 46 + wob, 36 - wob * 0.5, i2, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = "#ff8a5c"; c.lineWidth = 2.5;
          c.shadowColor = "rgba(255,138,92,.85)"; c.shadowBlur = 10;
          c.stroke();
          c.shadowBlur = 0;
          c.fillStyle = "#0a1826";
          c.beginPath(); c.arc(p2[0], p2[1], 10, 0, Math.PI * 2); c.fill();
        });
        c.fillStyle = "#9fc3dd";
        c.fillText(BI("flexible cells — no wall, no chloroplast", "लचीली कोशिकाएँ — भित्ति व हरितलवक नहीं"), 320, 370);
      }
      c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
      c.fillText(kgKind, 320, 392);
    }
    kgSegs.forEach(s2 => s2.addEventListener("click", () => {
      kgKind = s2.dataset.kg;
      kgSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    kgSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2.dataset.kg === kgKind)));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }

  /* ============================================================
     Exploration lab — batch 25: variables & evidence (last
     zero-lab chapter — methodology made tangible).
     ============================================================ */
  function explLab(mode, body) {
    const hint = mode === "method"
      ? BI("Observe, question, word it precisely, model it, measure it — science's loop.",
           "अवलोकन, प्रश्न, सटीक भाषा, मॉडल, मापन — विज्ञान का चक्र।")
      : BI("Move the one thing you change — the rest stays fixed.",
                   "जो एक चीज़ बदलते हैं उसे चलाएँ — बाकी सब स्थिर।");
    body.innerHTML = mode === "method"
      ? '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Method lab · विधि प्रयोग"></canvas></div>' +
        '<div class="sim-panel">' +
        '<p class="sim-hint">' + hint + '</p>' +
        '<label class="sim-ctl"><span>' + BI("Inquiry step", "जाँच चरण") + '</span>' +
        '<input type="range" min="0" max="4" step="1" value="0"><output>Observation</output></label>' +
        '<div class="sim-reads">' +
        '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
        '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
        '<div class="sim-eq"></div><div class="sim-nature"></div></div>'
      :
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Variables lab · चर प्रयोग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' +
      '<label class="sim-ctl"><span>' + BI("Light given (h)", "दिया गया प्रकाश (घंटे)") + '</span>' +
      '<input type="range" min="0" max="12" step="1" value="4"><output>4</output></label>' +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r2 => r2.nextElementSibling);
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "method") {
        const STEP = ["Observation", "Focused question", "Precise language",
                      "Models", "Maths & society"];
        const STEP_HI = ["अवलोकन", "केंद्रित प्रश्न", "सटीक भाषा",
                         "मॉडल", "गणित व समाज"];
        const DO = ["notice what actually happens — describe, don't judge",
                    "one answerable question beats five vague ones",
                    "define terms so two readers mean the same thing",
                    "picture the unseen — atom, cell, orbit",
                    "numbers check it; society decides use"];
        const DO_HI = ["वास्तव में जो हो रहा वह देखें — वर्णन, न्याय नहीं",
                       "एक उत्तरयोग्य प्रश्न पाँच अस्पष्ट से बेहतर",
                       "शब्द परिभाषित — दो पाठक एक ही अर्थ लें",
                       "अदृश्य का चित्र — परमाणु, कोशिका, कक्षा",
                       "संख्या जाँचती; समाज उपयोग तय करता"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(STEP[k], STEP_HI[k]);
        reads[0].textContent = BI(DO[k], DO_HI[k]);
        reads[1].textContent = k === 0 ? BI("curiosity with evidence",
                                            "प्रमाण के साथ जिज्ञासा")
          : k === 1 ? BI("testable beats unfalsifiable", "परीक्षणीय अप्रतिवर्ती से बेहतर")
          : k === 2 ? BI("shared vocabulary = shared science",
                         "साझा शब्दावली = साझा विज्ञान")
          : k === 3 ? BI("every model simplifies — know its limits",
                         "हर मॉडल सरल करता — सीमा जानें")
          : BI("science × technology × society",
               "विज्ञान × प्रौद्योगिकी × समाज");
        labA.textContent = BI("Do this", "यह करें");
        labB.textContent = BI("Why", "क्यों");
        eq.textContent = STEP[k] + " · " + BI("the loop continues", "चक्र जारी");
        chip.textContent = BI("science is a method, not a pile of facts",
                              "विज्ञान विधि है, तथ्यों का ढेर नहीं");
        return;
      }
      const x = +ranges[0].value;
      outs[0].textContent = x;
      const h = Math.min(30, x * 5);
      reads[0].textContent = BI("Light: " + x + " h", "प्रकाश: " + x + " घंटे");
      reads[1].textContent = BI("Height: " + h + " cm", "ऊँचाई: " + h + " cm");
      labA.textContent = BI("Independent (we set)", "स्वतंत्र (हम तय)");
      labB.textContent = BI("Dependent (we measure)", "आश्रित (हम मापते)");
      eq.textContent = "IV = light hours → DV = plant height (cm)";
      chip.textContent = BI("controls fixed: same pot, water, species, soil",
                            "नियंत्रण स्थिर: वही गमला, पानी, प्रजाति, मिट्टी");
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "method") {
        const k = +ranges[0].value;
        const STEP = ["Observe", "Question", "Word", "Model", "Measure"];
        /*5-node loop circle */
        for (let n = 0; n < 5; n++) {
          const a2 = -Math.PI / 2 + (n * Math.PI * 2) / 5;
          const x2 = 320 + Math.cos(a2) * 130, y2 = 220 + Math.sin(a2) * 130;
          if (n < 4) {
            const a3 = -Math.PI / 2 + ((n + 1) * Math.PI * 2) / 5;
            const x3 = 320 + Math.cos(a3) * 130, y3 = 220 + Math.sin(a3) * 130;
            neon(c, () => { c.moveTo(x2, y2); c.lineTo(x3, y3); }, n < k ? "#4fd1a5" : "#41607c", 4);
          } else {
            const a0 = -Math.PI / 2;
            const x3 = 320 + Math.cos(a0) * 130, y3 = 220 + Math.sin(a0) * 130;
            neon(c, () => { c.moveTo(x2, y2); c.lineTo(x3, y3); }, n < k ? "#4fd1a5" : "#41607c", 4);
          }
          orb(c, x2, y2, n === k ? 30 : 24, n === k ? "#ffd166" : (n < k ? "#4fd1a5" : "#41607c"), n !== k);
          c.fillStyle = n === k ? "#0a1826" : "#9fc3dd";
          c.font = "700 11px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(STEP[n], x2, y2 + 4);
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
        c.fillText(BI("inquiry loop", "जाँच चक्र"), 320, 224);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("the method repeats", "विधि दोहराती"), 320, 385);
        return;
      }
      const x = +ranges[0].value;
      const hCm = Math.min(30, x * 5);
      /* sun scales with light */
      orb(c, 110, 90, 20 + x * 2, "#ffd166");
      c.strokeStyle = "rgba(255,209,102," + (0.15 + x / 12 * 0.8) + ")";
      c.lineWidth = 3;
      for (let i2 = 0; i2 < 8; i2++) {
        const a2 = (i2 / 8) * Math.PI * 2 + pulse * 0.3;
        c.beginPath();
        c.moveTo(110 + Math.cos(a2) * (30 + x * 2), 90 + Math.sin(a2) * (30 + x * 2));
        c.lineTo(110 + Math.cos(a2) * (44 + x * 2), 90 + Math.sin(a2) * (44 + x * 2));
        c.stroke();
      }
      /* pot + plant scaled by height */
      c.fillStyle = "#8d6e63";
      c.beginPath();
      c.moveTo(180, 340); c.lineTo(300, 340); c.lineTo(288, 390); c.lineTo(192, 390);
      c.closePath(); c.fill();
      const plantH = 40 + (hCm / 30) * 180;
      neon(c, () => { c.moveTo(240, 340); c.lineTo(240, 340 - plantH); }, "#43a047", 8);
      /* leaves */
      c.fillStyle = "#66bb6a";
      c.beginPath(); c.ellipse(260, 340 - plantH + 30, 34, 14, -0.5, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(220, 340 - plantH + 55, 34, 14, 0.5, 0, Math.PI * 2); c.fill();
      /* height ruler */
      c.strokeStyle = "#41607c"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(330, 340); c.lineTo(330, 340 - plantH); c.stroke();
      c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "left";
      c.fillText(hCm + " cm", 340, 340 - plantH / 2);
      /* mini graph: DV vs IV */
      const gx0 = 430, gy0 = 340, gw = 170, gh = 220;
      c.strokeStyle = "#41607c"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(gx0, gy0); c.lineTo(gx0, gy0 - gh);
      c.moveTo(gx0, gy0); c.lineTo(gx0 + gw, gy0); c.stroke();
      neon(c, () => {
        for (let t2 = 0; t2 <= 12; t2++) {
          const hv = Math.min(30, t2 * 5);
          const px2 = gx0 + (t2 / 12) * gw, py2 = gy0 - (hv / 30) * gh;
          if (t2 === 0) c.moveTo(px2, py2); else c.lineTo(px2, py2);
        }
      }, "#4fd1a5", 3);
      const cx2 = gx0 + (x / 12) * gw, cy2 = gy0 - (hCm / 30) * gh;
      orb(c, cx2, cy2, 8, "#ffd166");
      c.fillStyle = "#9fc3dd"; c.font = "600 11px Arial,sans-serif"; c.textAlign = "center";
      c.fillText(BI("DV vs IV", "DV बनाम IV"), gx0 + gw / 2, gy0 + 24);
      c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
      c.fillText("light " + x + " h → height " + hCm + " cm", 320, 60);
    }
    ranges.forEach(r2 => r2.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Health lab — batch 24: infectious agents (zero-lab chapter).
     ============================================================ */
  function healthLab(mode, body) {
    const hint = mode === "spread"
      ? BI("How it travels, how it stops — spread, treatment, immunisation.",
           "कैसे फैलता, कैसे रुकता — प्रसार, उपचार, टीकाकरण।")
      : BI("Pick a pathogen — see what it causes and how to stop it.",
                   "रोगाणु चुनें — क्या करता है व कैसे रोकें देखें।");
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Pathogen lab · रोगाणु प्रयोग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' +
      '<div class="sim-controls"></div>' +
      '<div class="sim-seg" role="group" aria-label="Pathogen · रोगाणु">' +
      '<button type="button" data-pa="virus" aria-pressed="true">' + BI("Virus", "विषाणु") + '</button>' +
      '<button type="button" data-pa="bacteria" aria-pressed="false">' + BI("Bacteria", "जीवाणु") + '</button>' +
      '<button type="button" data-pa="fungus" aria-pressed="false">' + BI("Fungus", "कवक") + '</button></div>' +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const ctlHost = body.querySelector(".sim-controls");
    if (mode === "spread") {
      ctlHost.innerHTML = '<label class="sim-ctl"><span>' + BI("Route / step", "मार्ग / चरण") + '</span>' +
        '<input type="range" min="0" max="4" step="1" value="0"><output>Droplet & air</output></label>';
      const sg = body.querySelector(".sim-seg"); if (sg) sg.style.display = "none";
    }
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const paSegs = [...body.querySelectorAll("[data-pa]")];
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let paKind = "virus";
    const P = {
      virus: [BI("COVID-19, influenza, AIDS", "कोविड-19, इन्फ्लूएंज़ा, एड्स"),
              BI("Vaccines — no antibiotic", "टीके — एंटीबायोटिक नहीं")],
      bacteria: [BI("Typhoid, TB, cholera", "टाइफ़ाइड, क्षयरोग, हैज़ा"),
                 BI("Antibiotics attack cell walls", "एंटीबायोटिक कोशिका भित्ति प्रहार")],
      fungus: [BI("Athlete's foot, ringworm", "एथलीट फ़ुट, दाद"),
               BI("Antifungals + hygiene", "एंटीफ़ंगल + स्वच्छता")]
    };
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "spread") {
        const rg = body.querySelector('.sim-controls input');
        const k = rg ? +rg.value : 0;
        const rd = body.querySelectorAll(".sim-read b");
        const la = body.querySelector(".sim-lab-a"), lb = body.querySelector(".sim-lab-b");
        const eq2 = body.querySelector(".sim-eq"), na = body.querySelector(".sim-nature");
        const out2 = body.querySelector(".sim-controls output");
        const ROUTE = ["Droplet & airborne", "Water & food", "Vectors & contact",
                       "Treatment", "Prevention & immunisation"];
        const ROUTE_HI = ["छींक-हवाई", "जल-आहार", "वाहक-स्पर्श",
                          "उपचार", "रोकथाम व टीकाकरण"];
        const HOW = ["sneezes and coughs throw droplets — hang in the air",
                     "faeces or flies seed water and food with germs",
                     "mosquito bites, dirty hands, open wounds carry them in",
                     "finish the full medicine course — stopping early breeds resistance",
                     "vaccines train immunity · nets · washing · clean drains"];
        const HOW_HI = ["छींक-खाँसी की बूंदें — हवा में टिकतीं",
                        "मल या मक्खी जल-आहार में रोगाणु छोड़ती",
                        "मच्छर काटना, गंदे हाथ, खुले घाव भीतर लाते",
                        "दवा का पूरा कोर्स — जल्द छोड़ा तो प्रतिरोध बढ़ता",
                        "टीके प्रतिरक्षा सिखाते · जाल · धुलाई · साफ़ नाली"];
        const STOP = ["mask · distance · ventilate the room",
                      "boil water · wash hands · cook well",
                      "nets · repellents · wash wounds fast",
                      "rest, fluids, prescribed doses only",
                      "immunity via vaccine — herd protection"];
        const STOP_HI = ["मास्क · दूरी · कमरा हवादार",
                         "उबालते जल · हाथ धोएँ · अच्छा पकाएँ",
                         "जाल · रिपेलेंट · घाव जल्द धोएँ",
                         "आराम, तरल, निर्धारित खुराक ही",
                         "टीके से झुंड प्रतिरक्षा"];
        if (out2) out2.textContent = BI(ROUTE[k], ROUTE_HI[k]);
        rd[0].textContent = BI(HOW[k], HOW_HI[k]);
        rd[1].textContent = BI(STOP[k], STOP_HI[k]);
        if (la) la.textContent = BI("How it works", "कैसे");
        if (lb) lb.textContent = BI("How to stop it", "कैसे रोकें");
        if (eq2) eq2.textContent = ROUTE[k] + " · " + BI("chain of infection", "संक्रमण श्रृंखला");
        if (na) na.textContent = k <= 2 ? BI("break any link — the chain fails",
                                             "कड़ी तोड़ें — श्रृंखला टूटती")
          : k === 4 ? BI("immunisation saved millions — smallpox gone",
                         "टीकाकरण ने करोड़ों बचाए — चेचक समाप्त")
                    : BI("complete treatment protects the community",
                         "पूर्ण उपचार समुदाय बचाता");
        return;
      }
      reads[0].textContent = P[paKind][0];
      reads[1].textContent = P[paKind][1];
      labA.textContent = BI("Causes", "रोग");
      labB.textContent = BI("Fight with", "उपचार");
      eq.textContent = paKind === "virus"
        ? BI("needs a living host — replicates inside cells", "जीवित मेज़ान चाहिए — कोशिकाओं में प्रतिकृति")
        : paKind === "bacteria"
          ? BI("single-celled — some helpful (curd)", "एककोशिकीय — कुछ उपयोगी (दही)")
          : BI("spores spread easily — damp places", "बीजाणु आसानी फैलते — नम स्थान");
      chip.textContent = paKind === "virus"
        ? BI("antibiotics useless against viruses", "विषाणु पर एंटीबायोटिक बेअसर")
        : paKind === "bacteria"
          ? BI("some bacteria are friends — curd & gut", "कुछ जीवाणु मित्र — दही व आँत")
          : BI("hygiene + dryness stop fungal growth", "स्वच्छता + सुखापन कवक रोकते");
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "spread") {
        const rg = body.querySelector('.sim-controls input');
        const k = rg ? +rg.value : 0;
        c.textAlign = "center";
        if (k <= 2) {
          /* chain-of-infection ring: source → route → host, break at stop */
          const NODES = ["source", "route", "host", "stop"];
          for (let n = 0; n < 4; n++) {
            const a2 = -Math.PI / 2 + (n * Math.PI * 2) / 4;
            const x2 = 320 + Math.cos(a2) * 120, y2 = 220 + Math.sin(a2) * 120;
            neon(c, () => c.arc(x2, y2, 34, 0, Math.PI * 2),
                 n === 3 ? "#4fd1a5" : (n <= k ? "#ef5350" : "#41607c"), 4);
            c.fillStyle = n === 3 ? "#4fd1a5" : (n <= k ? "#ef5350" : "#5b7893");
            c.font = "700 11px Arial,sans-serif";
            c.fillText(BI(NODES[n], ["स्रोत", "मार्ग", "शिकार", "रोक"][n]), x2, y2 + 4);
            if (n < 3) {
              const a3 = -Math.PI / 2 + ((n + 1) * Math.PI * 2) / 4;
              const x3 = 320 + Math.cos(a3) * 120, y3 = 220 + Math.sin(a3) * 120;
              neon(c, () => {
                c.moveTo((x2 + x3) / 2, (y2 + y3) / 2);
                c.lineTo(x3 * 0.92 + 320 * 0.08, y3 * 0.92 + 220 * 0.08);
              }, "#5b87a8", 3);
            }
          }
          /* red cross on the active link */
          neon(c, () => { c.moveTo(300, 96); c.lineTo(340, 136); }, "#ef5350", 5);
          neon(c, () => { c.moveTo(340, 96); c.lineTo(300, 136); }, "#ef5350", 5);
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("break the chain", "श्रृंखला तोड़ें"), 320, 375);
        } else if (k === 3) {
          /* treatment: pill + course timeline */
          c.fillStyle = "#7fd0ef";
          c.shadowColor = "rgba(127,208,239,.85)"; c.shadowBlur = 16;
          c.beginPath(); c.ellipse(320, 170, 55, 26, -0.5, 0, Math.PI * 2); c.fill();
          c.shadowBlur = 0;
          c.fillStyle = "#0a1826"; c.font = "700 13px Arial,sans-serif";
          c.fillText("Rx", 320, 175);
          neon(c, () => { c.moveTo(140, 270); c.lineTo(500, 270); }, "#5b87a8", 4);
          for (let n = 0; n < 5; n++) {
            orb(c, 160 + n * 80, 270, 10, "#4fd1a5", false);
          }
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("full course — no early stop", "पूरा कोर्स — जल्दी न छोड़ें"), 320, 330);
        } else {
          /* immunisation: shield + herd dots */
          neon(c, () => {
            c.moveTo(320, 90);
            c.quadraticCurveTo(395, 115, 395, 180);
            c.quadraticCurveTo(395, 250, 320, 295);
            c.quadraticCurveTo(245, 250, 245, 180);
            c.quadraticCurveTo(245, 115, 320, 90);
          }, "#4fd1a5", 5);
          c.fillStyle = "#4fd1a5"; c.font = "700 34px Arial,sans-serif";
          c.fillText("✓", 320, 200);
          /* herd: vaccinated ring protects inner */
          [[180, 330], [250, 345], [320, 350], [390, 345], [460, 330]].forEach((d, di) => {
            orb(c, d[0], d[1], 9, di % 2 === 0 ? "#4fd1a5" : "#5b7893", false);
          });
          c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif";
          c.fillText(BI("herd immunity protects those who can't vaccinate",
                        "झुंड प्रतिरक्षा जो टीका नहीं ले सकते उन्हें बचाती"), 320, 385);
        }
        const ROUTE = ["Droplet", "Water & food", "Vectors", "Treatment", "Immunisation"];
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif";
        c.fillText(ROUTE[k], 320, 70);
        return;
      }
      const cx2 = 320, cy2 = 200;
      if (paKind === "virus") {
        /* spike-protein ball */
        c.fillStyle = "rgba(239,83,80,.7)";
        c.shadowColor = "rgba(239,83,80,.8)"; c.shadowBlur = 18;
        c.beginPath(); c.arc(cx2, cy2, 70, 0, Math.PI * 2); c.fill();
        c.shadowBlur = 0;
        for (let i2 = 0; i2 < 14; i2++) {
          const a2 = (i2 / 14) * Math.PI * 2 + pulse * 0.2;
          const x2 = cx2 + Math.cos(a2) * 70, y2 = cy2 + Math.sin(a2) * 70;
          neon(c, () => {
            c.moveTo(x2, y2);
            c.lineTo(cx2 + Math.cos(a2) * 96, cy2 + Math.sin(a2) * 96);
          }, "#ef5350", 4);
          orb(c, cx2 + Math.cos(a2) * 100, cy2 + Math.sin(a2) * 100, 7, "#ffd166", false);
        }
        c.fillStyle = "#0a1826"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("RNA", cx2, cy2 + 5);
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
        c.fillText(BI("virus — genetic material + protein coat", "विषाणु — आनुवंशिक सामग्री + प्रोटीन कोट"), 320, 350);
      } else if (paKind === "bacteria") {
        /* rod-shaped bacteria with flagella */
        c.fillStyle = "rgba(127,208,239,.7)";
        c.beginPath(); c.ellipse(cx2, cy2, 110, 55, -0.2, 0, Math.PI * 2); c.fill();
        neon(c, () => c.ellipse(cx2, cy2, 110, 55, -0.2, 0, Math.PI * 2), "#7fd0ef", 3);
        /* nucleus region */
        c.fillStyle = "rgba(10,24,38,.6)";
        c.beginPath(); c.ellipse(cx2 - 20, cy2, 50, 28, -0.2, 0, Math.PI * 2); c.fill();
        /* flagella */
        c.strokeStyle = "#ffd166"; c.lineWidth = 3;
        for (let k = -1; k <= 1; k++) {
          c.beginPath();
          for (let t2 = 0; t2 <= 20; t2++) {
            const px2 = cx2 + 110 + t2 * 8;
            const py2 = cy2 + k * 18 + Math.sin(t2 * 0.9 + pulse * 6) * 8;
            if (t2 === 0) c.moveTo(px2, py2); else c.lineTo(px2, py2);
          }
          c.stroke();
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("bacteria — single cell + flagellum", "जीवाणु — एक कोशिका + कशेरुकी"), 320, 350);
      } else {
        /* fungus: hyphae + spores */
        c.strokeStyle = "#ab47bc"; c.lineWidth = 4;
        for (let k = -2; k <= 2; k++) {
          c.beginPath();
          c.moveTo(cx2, cy2 + 60);
          c.quadraticCurveTo(cx2 + k * 60, cy2 - 20, cx2 + k * 80, cy2 - 90);
          c.stroke();
          /* spore heads pulsing */
          c.fillStyle = "#ce93d8";
          c.beginPath();
          c.arc(cx2 + k * 80, cy2 - 96, 10 + Math.sin(pulse * 3 + k) * 2, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = "#ab47bc";
        c.beginPath(); c.ellipse(cx2, cy2 + 70, 90, 30, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("fungus — hyphae release spores", "कवक — धागे बीजाणु छोड़ते"), 320, 350);
      }
      c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
      c.fillText(paKind, 320, 385);
    }
    paSegs.forEach(s2 => s2.addEventListener("click", () => {
      paKind = s2.dataset.pa;
      paSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    const rgS = ctlHost.querySelector('input[type="range"]');
    if (rgS) rgS.addEventListener("input", update);
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }

  /* ============================================================
     Sources/sustainability lab — batch 24: conventional vs
     non-conventional + the3Rs.
     ============================================================ */
  function srcLab(mode, body, init) {
    const hint = mode === "renewable"
      ? BI("Sun, wind, water — infinite, but each has a condition.",
           "सूर्य, पवन, जल — अनंत, पर हर की शर्त।")
      : mode === "conv"
      ? BI("Slide through the sources — conventional or not, finite or not.",
           "स्रोतों से गुज़रें — पारंपरिक या नहीं, सीमित या नहीं।")
      : BI("Reduce, reuse, recycle — the waste ladder.",
           "कम करें, दोबारा करें, पुनर्चक्रित करें — कचरा सीढ़ी।");
    let controls = "";
    if (mode === "conv") controls =
      '<label class="sim-ctl"><span>' + BI("Energy source", "ऊर्जा स्रोत") + '</span>' +
      '<input type="range" min="0" max="5" step="1" value="0"><output>Coal</output></label>';
    if (mode === "renewable") {
      const ri = ["solar", "wind", "hydro"].indexOf(init || "solar");
      controls = '<label class="sim-ctl"><span>' + BI("Source", "स्रोत") + '</span>' +
        '<input type="range" min="0" max="2" step="1" value="' + (ri < 0 ? 0 : ri) + '"><output>' +
        ["Solar", "Wind", "Hydro"][ri < 0 ? 0 : ri] + '</output></label>';
    }
    if (mode === "threeR") controls =
      '<div class="sim-seg" role="group" aria-label="R · R">' +
      '<button type="button" data-rr="reduce" aria-pressed="true">' + BI("Reduce", "कम करें") + '</button>' +
      '<button type="button" data-rr="reuse" aria-pressed="false">' + BI("Reuse", "पुन: उपयोग") + '</button>' +
      '<button type="button" data-rr="recycle" aria-pressed="false">' + BI("Recycle", "पुनर्चक्रण") + '</button></div>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Sources lab · स्रोत प्रयोग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const rrSegs = [...body.querySelectorAll("[data-rr]")];
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r2 => r2.nextElementSibling);
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let rrKind = "reduce";
    const SRC = [
      [BI("Coal", "कोयला"), BI("Conventional", "पारंपरिक"), BI("Non-renewable", "अनवर्तनीय")],
      [BI("Petroleum", "पेट्रोलियम"), BI("Conventional", "पारंपरिक"), BI("Non-renewable", "अनवर्तनीय")],
      [BI("Natural gas", "प्राकृतिक गैस"), BI("Conventional", "पारंपरिक"), BI("Non-renewable", "अनवर्तनीय")],
      [BI("Solar", "सौर"), BI("Non-conventional", "गैर-पारंपरिक"), BI("Renewable", "नवीकरणीय")],
      [BI("Wind", "पवन"), BI("Non-conventional", "गैर-पारंपरिक"), BI("Renewable", "नवीकरणीय")],
      [BI("Tidal", "ज्वारीय"), BI("Non-conventional", "गैर-पारंपरिक"), BI("Renewable", "नवीकरणीय")]
    ];
    const RR = {
      reduce: [BI("Use less at source", "स्रोत पर ही कम"),
               BI("Cloth bags, save electricity", "कपड़े के थैले, बिजली बचत")],
      reuse: [BI("Use the same thing again", "वही वस्तु दोबारा"),
              BI("Refill bottles, reuse paper", "बोतल भरें, कागज़ दोबारा")],
      recycle: [BI("Process waste into new items", "कचरे से नई वस्तु"),
                BI("Paper from rags, metal scrap", "कपड़े से कागज़, धातु कबाड़ा")]
    };
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "renewable") {
        const REN = [
          [BI("Daylight only", "केवल दिन-उजाला"), BI("Panels → electricity · cookers", "पैनल → बिजली · चूल्हे"), "photovoltaic: sunlight \u2192 e\u207b flow", "clean \u00b7 free \u00b7 storage needed"],
          [BI("Needs steady wind", "स्थिर पवन चाहिए"), BI("Turbines → grid", "टर्बाइन → ग्रिड"), "kinetic \u2192 electrical energy", "clean \u00b7 site-dependent"],
          [BI("Needs flowing water", "बहता जल चाहिए"), BI("Dams → peak power", "बांध → चरम शक्ति"), "potential \u2192 kinetic \u2192 electrical", "renewable \u00b7 peak-shaving"]
        ];
        const ri = +ranges[0].value;
        outs[0].textContent = ["Solar", "Wind", "Hydro"][ri];
        reads[0].textContent = REN[ri][0];
        reads[1].textContent = REN[ri][1];
        labA.textContent = BI("Condition", "\u0936\u0930\u094d\u0924");
        labB.textContent = BI("Use", "\u0909\u092a\u092f\u094b\u0917");
        eq.textContent = REN[ri][2];
        chip.textContent = REN[ri][3];
        return;
      }
      if (mode === "conv") {
        const idx = +ranges[0].value;
        outs[0].textContent = SRC[idx][0];
        reads[0].textContent = SRC[idx][1];
        reads[1].textContent = SRC[idx][2];
        labA.textContent = BI("Type", "प्रकार");
        labB.textContent = BI("Supply", "आपूर्ति");
        eq.textContent = SRC[idx][0] + " → " + SRC[idx][1] + " · " + SRC[idx][2];
        chip.textContent = SRC[idx][2].includes("Non-renewable")
          ? BI("formed over millions of years — will run out", "करोड़ों वर्षों में बनते — समाप्त होंगे")
          : BI("nature replaces it — use it wisely", "प्रकृति दोबारा बनाती — समझदारी से उपयोग");
      } else {
        const R = RR[rrKind];
        reads[0].textContent = R[0];
        reads[1].textContent = R[1];
        labA.textContent = BI("Meaning", "अर्थ");
        labB.textContent = BI("Example", "उदाहरण");
        eq.textContent = "Reduce → Reuse → Recycle — best first";
        chip.textContent = rrKind === "reduce" ? BI("prevention is better than cure", "रोकथाम इलाज से बेहतर")
          : rrKind === "reuse" ? BI("second life beats recycling", "दूसरा जीवन पुनर्चक्रण से बेहतर")
                               : BI("last resort — before the landfill", "अंतिम उपाय — कचरा-दान से पहले");
      }
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "renewable") {
        const ri = +ranges[0].value;
        if (ri === 0) {
          orb(c, 180, 130, 52, "#ffd166");
          for (let k = 0; k < 8; k++) {
            const a2 = (k / 8) * Math.PI * 2 + pulse * 0.4;
            neon(c, () => {
              c.moveTo(180 + Math.cos(a2) * 64, 130 + Math.sin(a2) * 64);
              c.lineTo(180 + Math.cos(a2) * 84, 130 + Math.sin(a2) * 84);
            }, "rgba(255,209,102,.8)", 4);
          }
          c.fillStyle = "#1d3b52";
          c.beginPath(); c.moveTo(330, 240); c.lineTo(540, 240); c.lineTo(510, 330); c.lineTo(360, 330); c.closePath(); c.fill();
          for (let k = 1; k < 4; k++) {
            neon(c, () => { c.moveTo(330 + k * 52, 240); c.lineTo(360 + k * 38, 330); }, "#7fd0ef", 3);
          }
          neon(c, () => { c.moveTo(345, 285); c.lineTo(525, 285); }, "#7fd0ef", 3);
          c.strokeStyle = "#ffd166"; c.lineWidth = 3;
          for (let k = 0; k < 3; k++) {
            const t2 = (pulse * 0.9 + k * 0.33) % 1;
            c.beginPath();
            c.moveTo(200 + k * 40 + t2 * 100, 160 + t2 * 60);
            c.lineTo(210 + k * 40 + t2 * 100, 172 + t2 * 60);
            c.stroke();
          }
          c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("sunlight \u2192 electricity (PV)", "\u0938\u0942\u0930\u094d\u092f \u2192 \u092c\u093f\u091c\u0932\u0940 (PV)"), 360, 80);
        } else if (ri === 1) {
          neon(c, () => { c.moveTo(320, 350); c.lineTo(320, 160); }, "#9fc3dd", 8);
          orb(c, 320, 160, 14, "#9fc3dd");
          for (let k = 0; k < 3; k++) {
            const a2 = pulse * 2 + (k / 3) * Math.PI * 2;
            neon(c, () => {
              c.moveTo(320, 160);
              c.lineTo(320 + Math.cos(a2) * 110, 160 + Math.sin(a2) * 110);
            }, "#4fd1a5", 7);
          }
          c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("wind \u2192 blades \u2192 generator", "\u092a\u0935\u0928 \u2192 \u092a\u0922\u093c\u0932 \u2192 \u091c\u0947\u0928\u0947\u0930\u0947\u091f\u0930"), 320, 392);
          c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
          c.fillText(BI("kinetic \u2192 electrical", "\u0917\u0924\u093f\u091c \u2192 \u0935\u0948\u0926\u094d\u092f\u0941\u0924\u093f\u0915"), 320, 70);
        } else {
          c.fillStyle = "#546e7a";
          c.beginPath(); c.moveTo(240, 120); c.lineTo(300, 120); c.lineTo(330, 350); c.lineTo(210, 350); c.closePath(); c.fill();
          c.fillStyle = "rgba(30,136,229,.55)";
          c.fillRect(330, 150, 250, 200);
          c.fillStyle = "rgba(30,136,229,.85)";
          for (let k = 0; k < 4; k++) {
            const t2 = (pulse * 0.7 + k * 0.25) % 1;
            c.beginPath(); c.arc(350 + t2 * 210, 180 + k * 44, 6, 0, Math.PI * 2); c.fill();
          }
          neon(c, () => { c.moveTo(300, 300); c.lineTo(430, 330); }, "#ffd166", 5);
          orb(c, 450, 335, 18, "#ffd166");
          c.fillStyle = "#0a1826"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("G", 450, 340);
          c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
          c.fillText(BI("stored water \u2192 turbine \u2192 grid", "\u0938\u0902\u0918\u093e\u091c\u0932 \u2192 \u091f\u0930\u094d\u092c\u093e\u0907\u0928 \u2192 \u0917\u094d\u0930\u093f\u0921"), 430, 70);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(["Solar \u00b7 panels & cookers", "Wind \u00b7 hydro-friendly breeze", "Hydro \u00b7 dams & watersheds"][ri], 320, 392);
        return;
      }
      if (mode === "conv") {
        const idx = +ranges[0].value;
        const renewable = SRC[idx][2].includes("Renewable");
        /* two bins: conventional | non-conventional */
        const binX = SRC[idx][1].includes("Conventional") && !SRC[idx][1].includes("Non")
          ? 150 : 490;
        /* left bin label */
        c.save(); c.shadowColor = "rgba(91,135,168,.8)"; c.shadowBlur = 12;
        c.strokeStyle = "#5b87a8"; c.lineWidth = 3;
        c.strokeRect(60, 120, 220, 200);
        c.strokeRect(360, 120, 220, 200); c.restore();
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("Conventional", "पारंपरिक"), 170, 105);
        c.fillText(BI("Non-conventional", "गैर-पारंपरिक"), 470, 105);
        /* source chip falling into correct bin */
        const t2 = (pulse * 0.7) % 1;
        const targetX = binX < 300 ? 170 : 470;
        const chipY = t2 < 0.6 ? 40 + (t2 / 0.6) * 140 : 180;
        c.fillStyle = renewable ? "#4fd1a5" : "#ff8a5c";
        c.beginPath();
        c.roundRect ? c.roundRect(targetX - 60, chipY, 120, 44, 8)
                    : c.rect(targetX - 60, chipY, 120, 44);
        c.fill();
        c.fillStyle = "#0a1826"; c.font = "700 15px Arial,sans-serif";
        c.fillText(SRC[idx][0], targetX, chipY + 28);
        /* renewable vs finite arrow */
        c.fillStyle = renewable ? "#4fd1a5" : "#ff8a5c";
        c.font = "700 13px Arial,sans-serif";
        c.fillText(renewable ? BI("∞ renewable", "∞ नवीकरणीय") : BI("finite stock", "सीमित भंडार"), 320, 370);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(SRC[idx][1] + " · " + SRC[idx][2], 320, 60);
      } else {
        /* three bins with waste flowing into the active one */
        const bins = [
          [BI("Reduce", "कम"), "#4fd1a5"],
          [BI("Reuse", "पुन:"), "#ffd166"],
          [BI("Recycle", "पुनर्चक्र"), "#7fd0ef"]
        ];
        const activeIdx = rrKind === "reduce" ? 0 : rrKind === "reuse" ? 1 : 2;
        bins.forEach((b2, i2) => {
          const x2 = 90 + i2 * 170;
          const active = i2 === activeIdx;
          c.strokeStyle = active ? b2[1] : "#41607c";
          c.lineWidth = active ? 5 : 3;
          c.strokeRect(x2, 180, 140, 150);
          c.fillStyle = active ? (b2[1] + "33") : "rgba(29,59,82,.5)";
          c.fillRect(x2, 180, 140, 150);
          c.fillStyle = active ? b2[1] : "#5b7893";
          c.font = "700 16px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(b2[0], x2 + 70, 160);
          c.font = "700 26px Arial,sans-serif";
          c.fillText(String(i2 + 1), x2 + 70, 265);
        });
        /* ladder arrows */
        c.strokeStyle = "#5b7893"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(80, 360); c.lineTo(560, 360); c.stroke();
        c.fillStyle = "#9fc3dd"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("best → last resort", "बेहतर → अंतिम उपाय"), 320, 382);
        /* falling waste item into active bin */
        const t2 = (pulse * 0.8) % 1;
        const targetX = 90 + activeIdx * 170 + 70;
        c.fillStyle = "#8d6e63";
        c.fillRect(targetX - 14, 40 + t2 * 120, 28, 24);
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
        c.fillText(BI("waste item", "कचरा"), 320, 60);
      }
    }
    rrSegs.forEach(s2 => s2.addEventListener("click", () => {
      rrKind = s2.dataset.rr;
      rrSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    ranges.forEach(r2 => r2.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Periodic lab — batch 23: modern-table trends (final plan row).
     ============================================================ */
  function periodLab(mode, body) {
    const triad = mode === "triad";
    const newlands = mode === "newlands";
    const hint = newlands
      ? BI("Alphabetical mass order — every8th element repeats the first.",
           "वर्णानुक्रम भार क्रम — हर8वां तत्व पहले जैसा दोहराता।")
      : triad
      ? BI("Döbereiner: the middle element's mass ≈ the mean of its neighbours.",
           "डोबेराइनर: बीच का भार पड़ोसियों के औसत के बराबर।")
      : BI("Slide across period3 — watch each trend flip.",
                   "तीसरे आवर्त में सरकें — हर रुझान बदलते देखें।");
    body.innerHTML = newlands
      ? '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Newlands octaves · आवर्ती आठक"></canvas></div>' +
        '<div class="sim-panel">' +
        '<p class="sim-hint">' + hint + '</p>' +
        '<label class="sim-ctl"><span>' + BI("Octave position", "आठक स्थान") + '</span>' +
        '<input type="range" min="0" max="7" step="1" value="0"><output>Li</output></label>' +
        '<div class="sim-reads">' +
        '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
        '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
        '<div class="sim-eq"></div><div class="sim-nature"></div></div>'
      : triad
      ? '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Dobereiner triads · त्रिक तत्व"></canvas></div>' +
        '<div class="sim-panel">' +
        '<p class="sim-hint">' + hint + '</p>' +
        '<label class="sim-ctl"><span>' + BI("Triad", "त्रिक") + '</span>' +
        '<input type="range" min="0" max="2" step="1" value="0"><output>Li–Na–K</output></label>' +
        '<div class="sim-reads">' +
        '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
        '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
        '<div class="sim-eq"></div><div class="sim-nature"></div></div>'
      :
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Periodic trends · आवर्ती रुझान"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' +
      '<div class="sim-seg" role="group" aria-label="Trend · रुझान">' +
      '<button type="button" data-pt="radius" aria-pressed="true">' + BI("Atomic radius", "परमात्वीय त्रिज्या") + '</button>' +
      '<button type="button" data-pt="en" aria-pressed="false">' + BI("Electronegativity", "विद्युत ऋणात्मकता") + '</button>' +
      '<button type="button" data-pt="metal" aria-pressed="false">' + BI("Metallic char.", "धातुत्व") + '</button></div>' +
      '<label class="sim-ctl"><span>' + BI("Element (period3)", "तत्व (आवर्त3)") + '</span>' +
      '<input type="range" min="0" max="7" step="1" value="0"><output>Na</output></label>' +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const ptSegs = [...body.querySelectorAll("[data-pt]")];
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r2 => r2.nextElementSibling);
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let ptKind = "radius";
    const SYM = ["Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar"];
    const RADIUS = [186, 160, 143, 118, 110, 104, 99, 98];      /* pm */
    const EN = [0.9, 1.2, 1.5, 1.8, 2.1, 2.5, 3.0, 0];          /* Pauling */
    const METAL = [100, 85, 65, 45, 30, 18, 5, 0];              /* % metallic character */
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (newlands) {
        const SYM = ["Li", "Be", "B", "C", "N", "O", "F", "Na"];
        const NAME = ["Lithium", "Beryllium", "Boron", "Carbon",
                      "Nitrogen", "Oxygen", "Fluorine", "Sodium"];
        const NAME_HI = ["लिथियम", "बेरिलियम", "बोरॉन", "कार्बन",
                         "नाइट्रोजन", "ऑक्सीजन", "फ्लोरीन", "सोडियम"];
        const MASS = [7, 9, 11, 12, 14, 16, 19, 23];
        const k = +ranges[0].value;
        outs[0].textContent = SYM[k];
        reads[0].textContent = NAME[k] + " · " + MASS[k] + " u";
        reads[1].textContent = k === 7
          ? BI("1st of next octave — like lithium", "अगली आठक का पहला — लिथियम जैसा")
          : (k % 7 === 0 ? BI("starts an octave", "आठक शुरू")
                         : BI("position " + (k + 1) + " in the octave", "आठक में स्थान " + (k + 1)));
        labA.textContent = BI("Element & mass", "तत्व व भार");
        labB.textContent = BI("Octave slot", "�ठक स्थान");
        eq.textContent = SYM[k] + " (" + MASS[k] + ") · " + BI("octave of8", "आठक");
        chip.textContent = k === 7
          ? BI("Na sits under Li — properties repeat",
               "Na, Li के नीचे — गुण दोहराते")
          : BI("Newlands — law of octaves,1866",
               "न्यूलैंड्स — आवर्ती आठक नियम,1866");
        return;
      }
      if (triad) {
        const TRIADS = [
          ["Li", "Na", "K", 7, 23, 39],
          ["Cl", "Br", "I", 35.5, 80, 127],
          ["Ca", "Sr", "Ba", 40, 88, 137]
        ];
        const OUT = ["Li\u2013Na\u2013K", "Cl\u2013Br\u2013I", "Ca\u2013Sr\u2013Ba"];
        const t = TRIADS[+ranges[0].value];
        outs[0].textContent = OUT[+ranges[0].value];
        const avg = (t[3] + t[5]) / 2;
        reads[0].textContent = t[1] + " \u00b7 " + t[4] + " u";
        reads[1].textContent = "avg (" + t[3] + " + " + t[5] + ")/2 = " + avg + " u";
        labA.textContent = BI("Middle element", "\u092e\u0927\u094d\u092f \u0924\u0924\u094d\u0935");
        labB.textContent = BI("Neighbour mean", "\u092a\u0921\u093c\u094b\u0938\u0940 \u0909\u0938\u0924");
        eq.textContent = t[1] + " \u2248 (" + t[3] + " + " + t[5] + ")/2 \u00b7 " + Math.abs(t[4] - avg) + " u off";
        chip.textContent = BI("triads hinted at then-missing elements (Sc, Ga, Se)",
                              "\u0924\u094d\u0930\u093f\u0915 \u0928\u0947 \u0905\u0928\u0941\u092a\u093e\u0924 \u0924\u0924\u094d\u0935 \u0915\u093e \u0938\u0902\u0915\u0947\u0924");
        return;
      }
      const idx = +ranges[0].value;
      outs[0].textContent = SYM[idx];
      if (ptKind === "radius") {
        reads[0].textContent = SYM[idx] + " · " + RADIUS[idx] + " pm";
        reads[1].textContent = BI("Decreases →", "घटता →");
        labA.textContent = BI("Atomic radius", "परमात्वीय त्रिज्या");
        labB.textContent = BI("Trend across period", "आवर्त में रुझान");
        eq.textContent = "Na186 → Ar98 pm · more protons pull shells in";
        chip.textContent = BI("left→right: radius shrinks", "बाएँ→दाएँ: त्रिज्या घटती");
      } else if (ptKind === "en") {
        reads[0].textContent = SYM[idx] + " · " + EN[idx].toFixed(1);
        reads[1].textContent = BI("Increases →", "बढ़ता →");
        labA.textContent = BI("Electronegativity", "विद्युत ऋणात्मकता");
        labB.textContent = BI("Trend across period", "आवर्त में रुझान");
        eq.textContent = "Na0.9 → Cl3.0 (Pauling) · Ar has no bonding use";
        chip.textContent = idx === 7 ? BI("noble gas — no electronegativity needed",
                                          "उदासीन गैस — ऋणात्मकता आवश्यक नहीं")
                                     : BI("right→smaller atom holds electrons tighter",
                                          "दाएँ→छोटा परमाणु इलेक्ट्रॉन कसकर रखता");
      } else {
        reads[0].textContent = SYM[idx] + " · " + METAL[idx] + "%";
        reads[1].textContent = METAL[idx] >= 60 ? BI("Metallic", "धातुज")
          : METAL[idx] >= 30 ? BI("Metalloid", "उपधातु") : BI("Non-metal", "अधातु");
        labA.textContent = BI("Metallic character", "धातुत्व");
        labB.textContent = BI("Classification", "वर्गीकरण");
        eq.textContent = "Na100% → Ar0% · loses electrons more easily left";
        chip.textContent = BI("left side loses electrons readily", "बायाँ ओर इलेक्ट्रॉन छोड़ना आसान");
      }
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (newlands) {
        const SYM = ["Li", "Be", "B", "C", "N", "O", "F", "Na"];
        const k = +ranges[0].value;
        for (let n = 0; n < 8; n++) {
          const col2 = n % 4, row2 = Math.floor(n / 4);
          const x2 = 160 + col2 * 107, y2 = 140 + row2 * 130;
          const hot = n === k || n === 7 && k === 0 || n === 0 && k === 7;
          c.fillStyle = hot ? "#ffd166" : "#41607c";
          if (hot) { c.shadowColor = "rgba(255,209,102,.9)"; c.shadowBlur = 16; }
          c.beginPath();
          c.roundRect ? c.roundRect(x2 - 34, y2 - 34, 68, 68, 10)
                      : c.rect(x2 - 34, y2 - 34, 68, 68);
          c.fill();
          c.shadowBlur = 0;
          c.fillStyle = n === k ? "#0a1826" : "#9fc3dd";
          c.font = "700 22px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(SYM[n], x2, y2 + 8);
        }
        neon(c, () => { c.moveTo(160, 96); c.lineTo(480, 96); }, "#4fd1a5", 3);
        c.fillStyle = "#4fd1a5"; c.font = "700 12px Arial,sans-serif";
        c.fillText(BI("every8th repeats", "हर8वां दोहराव"), 320, 84);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("Newlands' law of octaves", "न्यूलैंड्स का आवर्ती आठक नियम"), 320, 385);
        return;
      }
      if (triad) {
        const TRIADS = [
          ["Li", "Na", "K", 7, 23, 39],
          ["Cl", "Br", "I", 35.5, 80, 127],
          ["Ca", "Sr", "Ba", 40, 88, 137]
        ];
        const t = TRIADS[+ranges[0].value];
        const avg = (t[3] + t[5]) / 2;
        /* three element cards */
        const xs = [130, 320, 510];
        for (let k = 0; k < 3; k++) {
          const mid = k === 1;
          c.fillStyle = mid ? "rgba(255,209,102,.9)" : "rgba(79,209,165,.75)";
          c.shadowColor = mid ? "rgba(255,209,102,.85)" : "rgba(79,209,165,.8)";
          c.shadowBlur = 18;
          c.beginPath(); c.ellipse(xs[k], 170, 66, 66, 0, 0, Math.PI * 2); c.fill();
          c.shadowBlur = 0;
          c.fillStyle = "#0a1826"; c.font = "700 34px Georgia,serif"; c.textAlign = "center";
          c.fillText(t[k], xs[k], 182);
          c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
          c.fillText(t[3 + k] + " u", xs[k], 262);
          if (k < 2) {
            neon(c, () => { c.moveTo(xs[k] + 74, 170); c.lineTo(xs[k + 1] - 74, 170); }, "#5b87a8", 3);
          }
        }
        /* mean bracket under middle */
        neon(c, () => {
          c.moveTo(xs[0], 300); c.lineTo(xs[2], 300);
          c.moveTo(xs[0], 292); c.lineTo(xs[0], 308);
          c.moveTo(xs[2], 292); c.lineTo(xs[2], 308);
        }, "#ffd166", 3);
        c.fillStyle = "#ffd166"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("mean = " + avg + " u \u2248 " + t[4] + " u", 320, 336);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("D\u00f6bereiner's triads (1829)", "\u0921\u094b\u092c\u0947\u0930\u093e\u0907\u0928\u0930 \u0915\u093e \u0924\u094d\u0930\u093f\u0915"), 320, 385);
        return;
      }
      const idx = +ranges[0].value;
      const vals = ptKind === "radius" ? RADIUS : ptKind === "en" ? EN : METAL;
      const maxV = Math.max(...vals);
      /* bar chart across period3 */
      const bw2 = 56, gap = 14, x0 = 70;
      for (let i2 = 0; i2 < 8; i2++) {
        const h = (vals[i2] / maxV) * 220;
        const x2 = x0 + i2 * (bw2 + gap);
        const active = i2 === idx;
        c.fillStyle = active ? "#ffd166" : (ptKind === "radius" ? "#7fd0ef"
          : ptKind === "en" ? "#4fd1a5" : "#ef5350");
        c.globalAlpha = active ? 1 : 0.45;
        c.fillRect(x2, 320 - h, bw2, h);
        c.globalAlpha = 1;
        if (active) {
          c.save(); c.shadowColor = "#ffd166"; c.shadowBlur = 14;
          c.strokeStyle = "#eaf6ff"; c.lineWidth = 3;
          c.strokeRect(x2, 320 - h, bw2, h); c.restore();
          c.fillStyle = "#eaf6ff"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(String(vals[i2]), x2 + bw2 / 2, 320 - h - 12);
        }
        c.fillStyle = active ? "#ffd166" : "#9fc3dd";
        c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(SYM[i2], x2 + bw2 / 2, 348);
      }
      /* baseline */
      neon(c, () => { c.moveTo(60, 320); c.lineTo(600, 320); }, "#5b87a8", 2);
      /* trend arrow */
      c.strokeStyle = "#5b7893"; c.lineWidth = 3;
      const down = ptKind === "radius" || ptKind === "metal";
      c.beginPath();
      if (down) { c.moveTo(90, 70); c.lineTo(560, 110); }
      else { c.moveTo(90, 110); c.lineTo(560, 70); }
      c.stroke();
      c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
      c.fillText(ptKind === "radius" ? BI("radius ↓", "त्रिज्या ↓")
        : ptKind === "en" ? BI("electronegativity ↑", "ऋणात्मकता ↑")
                          : BI("metallicity ↓", "धातुत्व ↓"), 320, 50);
      c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
      c.fillText("period3: " + SYM.join(" · "), 320, 385);
    }
    ptSegs.forEach(s2 => s2.addEventListener("click", () => {
      ptKind = s2.dataset.pt;
      ptSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    ranges.forEach(r2 => r2.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Environment lab — batch 22: ten percent law.
     ============================================================ */
  function envLab(mode, body) {
    const mag = mode === "magnify";
    const hint = mode === "ecosystem"
      ? BI("Sun → producer → consumer → decomposer — one chain in a web.",
           "सूर्य → उत्पादक → उपभोक्ता → अपघटक — जाल में एक श्रृंखला।")
      : mode === "ozone"
      ? BI("CFCs eat the ozone shield — less shield, more UV.",
           "CFC ओज़ोन कवच खाते — कवच कम, UV अधिक।")
      : mode === "waste"
      ? BI("Peel or paper rots — plastic and glass do not.",
           "छिलका या कागज सड़ता — प्लास्टिक व काँच नहीं।")
      : mode === "forests"
      ? BI("Forests hold soil, water and wildlife — lose them, lose everything.",
           "वन मिट्टी, जल, वन्यजीव रखते — खोए तो सब खोएँ।")
      : mag
      ? BI("Pesticide builds ×10 up the chain — the top carries most.",
           "कीटनाशक श्रृंखला में ×10 बढ़ता है — शीर्ष पर सबसे अधिक।")
      : BI("Climb the trophic ladder — only10% of energy moves up.",
           "खाद्य-स्तर सीढ़ी चढ़ें — केवल10% ऊर्जा आगे बढ़ती।");
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Energy pyramid · ऊर्जा पिरामिड"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' +
      (mode === "ecosystem"
        ? '<label class="sim-ctl"><span>' + BI("Chain step", "श्रृंखला चरण") + '</span>' +
          '<input type="range" min="0" max="5" step="1" value="1"><output>Grass</output></label>'
        : mode === "ozone"
        ? '<label class="sim-ctl"><span>' + BI("CFC use (index)", "CFC उपयोग (सूचकांक)") + '</span>' +
          '<input type="range" min="0" max="100" step="5" value="20"><output>20</output></label>'
        : mode === "waste"
        ? '<label class="sim-ctl"><span>' + BI("Item", "वस्तु") + '</span>' +
          '<input type="range" min="0" max="4" step="1" value="0"><output>Vegetable peel</output></label>'
        : mode === "forests"
        ? '<label class="sim-ctl"><span>' + BI("Pressure", "दबाव") + '</span>' +
          '<input type="range" min="0" max="4" step="1" value="0"><output>Deforestation</output></label>'
        : '<label class="sim-ctl"><span>' + BI("Trophic level", "खाद्य स्तर") + '</span>' +
          '<input type="range" min="0" max="4" step="1" value="0"><output>Producers</output></label>') +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r2 => r2.nextElementSibling);
    const ctlLbl = body.querySelector(".sim-ctl span");
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    const LEVELS = ["Producers", "Primary consumers", "Secondary consumers", "Tertiary consumers", "Top predators"];
    const LEVELS_HI = ["उत्पादक", "प्राथमिक उपभोक्ता", "द्वितीयक उपभोक्ता", "तृतीयक उपभोक्ता", "शीर्ष शिकारी"];
    const MAGS = ["Crops (1 ppm)", "Herbivore (10 ppm)", "Carnivore (100 ppm)", "Top predator (1000 ppm)", "Apex (10000 ppm)"];
    const MAGS_HI = ["फ़सल (1 ppm)", "शाकाहारी (10 ppm)", "मांसाहारी (100 ppm)", "शीर्ष शिकारी (1000 ppm)", "अग्र (10000 ppm)"];
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "forests") {
        const PRE = ["Deforestation", "Overgrazing", "Poisoning", "Hunting", "Forest fires"];
        const PRE_HI = ["वनों की कटाई", "अति चराई", "विषाक्तीकरण", "शिकार", "वन आगजनी"];
        const EFF = ["soil erodes, floods follow", "grass cover dies, desert creeps",
                     "food chain poisoned — vultures vanish", "species slide toward extinction",
                     "habitat and carbon store burn"];
        const EFF_HI = ["मिट्टी बहती, बाढ़ आती", "घास मरती, मरुस्थल बढ़ता",
                        "खाद्य श्रृंखला विषाक्त — गिद्ध लुप्त", "प्रजातियाँ विलुप्ति की ओर",
                        "आवास व कार्बन भंडार जलते"];
        const FIX = ["afforestation + sustainably manage",
                     "regulated grazing + fodder",
                     "ban poisons (DDT lesson)",
                     "sanctuaries + strict protection",
                     "fire breaks + quick response"];
        const FIX_HI = ["वृक्षारोपण + सतत प्रबंधन", "नियमित चराई + चारा",
                        "विष निषेध (DDT पाठ)", "अभयारण्य + कड़ी सुरक्षा",
                        "अग्नि अवरोध + त्वरित प्रतिक्रिया"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(PRE[k], PRE_HI[k]);
        reads[0].textContent = BI(EFF[k], EFF_HI[k]);
        reads[1].textContent = BI(FIX[k], FIX_HI[k]);
        labA.textContent = BI("Damage", "क्षति");
        labB.textContent = BI("Conservation", "संरक्षण");
        eq.textContent = PRE[k] + " → " + EFF[k];
        chip.textContent = BI("biosphere reserves · national parks · sanctuaries",
                             "जैवमंडल रिज़र्व · राष्ट्रीय उद्यान · अभयारण्य");
        return;
      }
      if (mode === "ecosystem") {
        const CHAIN = ["Sun", "Grass", "Grasshopper", "Frog", "Snake", "Hawk"];
        const CHAIN_HI = ["सूर्य", "घास", "टिड्डी", "मेंढक", "साँप", "बाज़"];
        const ROLE = ["abiotic energy source", "producer", "primary consumer",
                      "secondary consumer", "tertiary consumer", "top predator"];
        const ROLE_HI = ["अजैव ऊर्जा स्रोत", "उत्पादक", "प्राथमिक उपभोक्ता",
                         "द्वितीयक उपभोक्ता", "तृतीयक उपभोक्ता", "शीर्ष शिकारी"];
        const step = +ranges[0].value;
        outs[0].textContent = BI(CHAIN[step], CHAIN_HI[step]);
        const energy = step === 0 ? 1000 : Number((1000 * Math.pow(0.1, step)).toPrecision(12));
        reads[0].textContent = (energy >= 1 ? energy : energy.toFixed(2)) + " J";
        reads[1].textContent = BI(ROLE[step], ROLE_HI[step]);
        labA.textContent = BI("Energy here", "यहाँ ऊर्जा");
        labB.textContent = BI("Role", "भूमिका");
        eq.textContent = CHAIN.slice(0, step + 1).join(" → ");
        chip.textContent = BI("a web = many chains crossed — decomposers close the loop",
                              "जाल = कई श्रृंखलाएँ — अपघटक चक्र बंद करते");
        if (ctlLbl) ctlLbl.textContent = BI("Chain step", "श्रृंखला चरण");
        return;
      }
      if (mode === "ozone") {
        const cfc = +ranges[0].value;
        outs[0].textContent = String(cfc);
        const shield = Math.max(5, 100 - cfc);
        reads[0].textContent = shield + "%";
        reads[1].textContent = cfc < 30 ? BI("healthy layer", "स्वस्थ परत")
          : cfc < 70 ? BI("thinning", "पतली हो रही")
                     : BI("ozone hole risk", "ओज़ोन छेद का खतरा");
        labA.textContent = BI("Ozone shield", "ओज़ोन कवच");
        labB.textContent = BI("State", "अवस्था");
        eq.textContent = "CFC + UV → Cl· · Cl + O₃ → ClO + O₂ (catalytic loss)";
        chip.textContent = BI("Montreal Protocol — CFCs phased out",
                              "मॉंट्रियल प्रोटोकॉल — CFC बंद");
        if (ctlLbl) ctlLbl.textContent = BI("CFC use (index)", "CFC उपयोग (सूचकांक)");
        return;
      }
      if (mode === "waste") {
        const ITEMS = ["Vegetable peel", "Paper", "Plastic bag", "Metal can", "Glass bottle"];
        const ITEMS_HI = ["सब्ज़ी का छिलका", "कागज", "प्लास्टिक थैली", "धातु का डिब्बा", "काँच की बोतल"];
        const BIODEG = [true, true, false, false, false];
        const ROUTE = ["compost", "recycle paper", "landfill — centuries", "scrap recycle", "glass recycle"];
        const ROUTE_HI = ["खाद", "कागज पुनर्चक्र", "कचरा स्थल — शताब्दियाँ", "कबाड़ पुनर्चक्र", "काँच पुनर्चक्र"];
        const it = +ranges[0].value;
        outs[0].textContent = BI(ITEMS[it], ITEMS_HI[it]);
        reads[0].textContent = BIODEG[it] ? BI("biodegradable", "जैव-अपघटनीय")
                                          : BI("non-biodegradable", "अजैव-अपघटनीय");
        reads[1].textContent = BI(ROUTE[it], ROUTE_HI[it]);
        labA.textContent = BI("Kind", "प्रकार");
        labB.textContent = BI("Route", "मार्ग");
        eq.textContent = BIODEG[it] ? "organic → decomposers → humus (weeks)"
                                    : "no decomposition → reduce · reuse · recycle";
        chip.textContent = BIODEG[it] ? BI("green bin — goes back to soil", "हरी टोकरी — मिट्टी में वापस")
                                     : BI("segregate at source — keep it out of soil",
                                          "स्रोत पर अलग करें — मिट्टी से दूर रखें");
        if (ctlLbl) ctlLbl.textContent = BI("Item", "वस्तु");
        return;
      }
      const lvl = +ranges[0].value;
      if (mag) {
        outs[0].textContent = BI(MAGS[lvl], MAGS_HI[lvl]);
        const conc = Math.pow(10, lvl);
        reads[0].textContent = conc.toLocaleString("en") + " ppm";
        reads[1].textContent = BI(LEVELS[lvl], LEVELS_HI[lvl]);
        labA.textContent = BI("Pesticide here", "कीटनाशक यहाँ");
        labB.textContent = BI("Level", "स्तर");
        eq.textContent = "×10 per step · " + conc.toLocaleString("en") + " ppm at level " + lvl;
        chip.textContent = BI("non-biodegradable — accumulates, never clears",
                              "अपघटनीय नहीं — जमता रहता, कभी साफ़ नहीं");
        if (ctlLbl) ctlLbl.textContent = BI("Sampled level", "नमूना स्तर");
        return;
      }
      outs[0].textContent = BI(LEVELS[lvl], LEVELS_HI[lvl]);
      const energy = Number((1000 * Math.pow(0.1, lvl)).toPrecision(12));
      reads[0].textContent = energy >= 1
        ? (Number.isInteger(energy) ? energy : energy.toFixed(2)) + " J"
        : energy.toFixed(2) + " J";
      reads[1].textContent = BI(LEVELS[lvl], LEVELS_HI[lvl]);
      labA.textContent = BI("Energy available", "उपलब्ध ऊर्जा");
      labB.textContent = BI("Level", "स्तर");
      eq.textContent = "Eₙ =1000 × (0.1)ⁿ J · level " + lvl;
      chip.textContent = BI("90% lost as heat at every step", "हर चरण में90% ऊष्मा रूप में नष्ट");
      if (ctlLbl) ctlLbl.textContent = BI("Trophic level", "खाद्य स्तर");
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "forests") {
        const k = +ranges[0].value;
        const trees = Math.max(1, 6 - k);
        neon(c, () => { c.moveTo(60, 320); c.lineTo(580, 320); }, "#5b87a8", 4);
        for (let n = 0; n < 6; n++) {
          const x2 = 110 + n * 84;
          if (n < trees) {
            c.fillStyle = "#4fd1a5";
            c.shadowColor = "rgba(79,209,165,.7)"; c.shadowBlur = 14;
            c.beginPath();
            c.moveTo(x2, 170); c.lineTo(x2 - 34, 320); c.lineTo(x2 + 34, 320);
            c.closePath(); c.fill();
            c.shadowBlur = 0;
            c.strokeStyle = "#8d6e63"; c.lineWidth = 6;
            c.beginPath(); c.moveTo(x2, 320); c.lineTo(x2, 348); c.stroke();
          } else {
            c.fillStyle = "#8d6e63";
            c.fillRect(x2 - 16, 300, 32, 22);
            c.fillStyle = "#5b7893"; c.font = "700 16px Arial,sans-serif"; c.textAlign = "center";
            c.fillText("✕", x2, 270);
          }
        }
        if (k <= 1) {
          c.fillStyle = "#ffd166";
          c.beginPath(); c.arc(540, 280, 14, 0, Math.PI * 2); c.fill();
          c.fillRect(548, 286, 26, 14);
          c.fillStyle = "#0a1826";
          c.beginPath(); c.arc(570, 282, 3, 0, Math.PI * 2); c.fill();
        }
        const PRE = ["Deforestation", "Overgrazing", "Poisoning", "Hunting", "Fires"];
        c.fillStyle = k >= 2 ? "#ef5350" : "#9fc3dd";
        c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(PRE[k], 320, 70);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("forest under pressure", "दबाव में वन"), 320, 385);
        return;
      }
      if (mode === "ecosystem") {
        const CHAIN = ["Sun", "Grass", "Grasshopper", "Frog", "Snake", "Hawk"];
        const step = +ranges[0].value;
        const cols = ["#ffd166", "#43a047", "#8bc34a", "#7fd0ef", "#ff8a5c", "#ef5350"];
        for (let k = 0; k < 6; k++) {
          const x2 = 70 + k * 100;
          const y2 = 220;
          c.globalAlpha = k === step ? 1 : 0.35;
          orb(c, x2, y2, k === step ? 34 : 26, cols[k], k !== step);
          if (k === step) {
            c.strokeStyle = "#eaf6ff"; c.lineWidth = 3;
            c.beginPath(); c.arc(x2, y2, 34, 0, Math.PI * 2); c.stroke();
          }
          c.globalAlpha = 1;
          c.fillStyle = "#9fc3dd"; c.font = (k === step ? "700 " : "600 ") + "11px Arial,sans-serif";
          c.textAlign = "center";
          c.fillText(CHAIN[k], x2, y2 + 52);
          if (k < 5) {
            neon(c, () => {
              c.moveTo(x2 + 36, y2); c.lineTo(x2 + 64, y2);
              c.moveTo(x2 + 64, y2); c.lineTo(x2 + 56, y2 - 6);
              c.moveTo(x2 + 64, y2); c.lineTo(x2 + 56, y2 + 6);
            }, "#5b87a8", 3);
          }
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("ecosystem: biotic + abiotic linked by energy",
                      "पारिस्थितिकी तंत्र: जैव + अजैव ऊर्जा से जुड़े"), 320, 60);
        c.fillText(BI("each step keeps ~10% — the rest is heat",
                      "हर चरण ~10% रखता — बाकी ऊष्मा"), 320, 340);
        return;
      }
      if (mode === "ozone") {
        const cfc = +ranges[0].value;
        const shield = Math.max(5, 100 - cfc);
        /* earth */
        c.fillStyle = "#1565c0";
        c.beginPath(); c.arc(320, 520, 240, 0, Math.PI * 2); c.fill();
        neon(c, () => c.arc(320, 520, 240, 0, Math.PI * 2), "#9fc3dd", 3);
        /* ozone band thickness ∝ shield */
        const band = 14 + (shield / 100) * 46;
        c.strokeStyle = shield > 60 ? "#4fd1a5" : shield > 30 ? "#ffd166" : "#ef5350";
        c.lineWidth = band;
        c.beginPath(); c.arc(320, 520, 250 + band / 2, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
        /* UV arrows through the band */
        const nUV = 3 + Math.round((100 - shield) / 20);
        c.strokeStyle = "#ef5350"; c.lineWidth = 3;
        for (let k = 0; k < nUV; k++) {
          const x2 = 170 + k * (300 / Math.max(1, nUV - 1));
          c.beginPath(); c.moveTo(x2, 40); c.lineTo(x2 + (k - nUV / 2) * 8, 300 - (100 - shield)); c.stroke();
          c.beginPath();
          c.moveTo(x2 + (k - nUV / 2) * 8, 300 - (100 - shield));
          c.lineTo(x2 + (k - nUV / 2) * 8 - 6, 288 - (100 - shield));
          c.moveTo(x2 + (k - nUV / 2) * 8, 300 - (100 - shield));
          c.lineTo(x2 + (k - nUV / 2) * 8 + 6, 288 - (100 - shield));
          c.stroke();
        }
        c.fillStyle = "#ef5350"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("UV →", 540, 70);
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
        c.fillText("ozone shield " + shield + "%", 320, 150);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("ozone depletion & protection", "ओज़ोन क्षरण व संरक्षण"), 320, 385);
        return;
      }
      if (mode === "waste") {
        const ITEMS = ["Vegetable peel", "Paper", "Plastic bag", "Metal can", "Glass bottle"];
        const BIODEG = [true, true, false, false, false];
        const it = +ranges[0].value;
        /* two bins */
        c.fillStyle = "#2e5e3a"; c.fillRect(110, 180, 170, 170);
        c.save(); c.shadowColor = "rgba(67,160,71,.8)"; c.shadowBlur = 12;
        c.strokeStyle = "#43a047"; c.lineWidth = 4; c.strokeRect(110, 180, 170, 170); c.restore();
        c.fillStyle = "#5e3a2e"; c.fillRect(360, 180, 170, 170);
        c.save(); c.shadowColor = "rgba(229,57,53,.8)"; c.shadowBlur = 12;
        c.strokeStyle = "#e53935"; c.lineWidth = 4; c.strokeRect(360, 180, 170, 170); c.restore();
        c.fillStyle = "#81c784"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("BIODEGRADABLE", "जैव-अपघटनीय"), 195, 165);
        c.fillStyle = "#ef9a9a";
        c.fillText(BI("NON-BIODEGRADABLE", "अजैव-अपघटनीय"), 445, 165);
        /* item flies to its bin */
        const targetX = BIODEG[it] ? 195 : 445;
        const bob = Math.sin(pulse * 3) * 8;
        orb(c, targetX, 240 + bob, 22, "#ffd166");
        c.fillStyle = "#0a1826"; c.font = "700 10px Arial,sans-serif";
        c.fillText(String(it + 1), targetX, 244 + bob);
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
        c.fillText(ITEMS[it], 320, 90);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("segregate at source", "स्रोत पर अलग करें"), 320, 385);
        return;
      }
      const lvl = +ranges[0].value;
      /* pyramid bands: producers widest at bottom */
      const cols = ["#43a047", "#8bc34a", "#ffd166", "#ff8a5c", "#ef5350"];
      for (let i2 = 0; i2 < 5; i2++) {
        const bandY = 340 - i2 * 60;
        const halfW = 240 - i2 * 44;
        const active = i2 === lvl;
        c.fillStyle = cols[i2];
        c.globalAlpha = active ? 0.95 : 0.4;
        c.beginPath();
        c.moveTo(320 - halfW, bandY);
        c.lineTo(320 + halfW, bandY);
        c.lineTo(320 + halfW - 44, bandY - 56);
        c.lineTo(320 - halfW + 44, bandY - 56);
        c.closePath();
        c.fill();
        if (active) {
          c.strokeStyle = "#eaf6ff"; c.lineWidth = 4; c.stroke();
          /* energy or pesticide number on band */
          const valTxt = mag
            ? Math.pow(10, i2).toLocaleString("en") + " ppm"
            : (i2, (1000 * Math.pow(0.1, i2)) >= 1
                ? 1000 * Math.pow(0.1, i2) + " J"
                : (1000 * Math.pow(0.1, i2)).toFixed(2) + " J");
          c.fillStyle = "#0a1826"; c.font = "700 16px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(valTxt, 320, bandY - 26);
        }
        c.globalAlpha = 1;
      }
      /* loss / magnification arrows between bands */
      c.fillStyle = mag ? "rgba(255,209,102,.9)" : "rgba(239,83,80,.8)";
      c.font = "600 11px Arial,sans-serif"; c.textAlign = "center";
      for (let i2 = 0; i2 < 4; i2++) {
        c.fillText(mag ? "×10" : "−90% heat", 540, 320 - i2 * 60);
      }
      c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
      c.fillText(mag
        ? BI("bioaccumulation — ×10 each level", "जैव-संचय — हर स्तर ×10")
        : BI("energy pyramid —10% moves up", "ऊर्जा पिरामिड —10% ऊपर जाता"), 320, 50);
      c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
      c.fillText(mag ? MAGS[lvl] : LEVELS[lvl] + " · n=" + lvl, 320, 385);
    }
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    ranges.forEach(r2 => r2.addEventListener("input", update));
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Eye labs — batch 21: myopia correction + prism dispersion.
     ============================================================ */
  function eyeLab(mode, body) {
    const hint = mode === "structure"
      ? BI("Slide through the eye — every part has one job.",
           "नेत्र में चलें — हर अंग का एक काम।")
      : mode === "myopia"
      ? BI("Set the far point — the concave lens power follows.",
           "दूर बिंदु सेट करें — अवतल लेंस क्षमता अनुसरण करती।")
      : mode === "hyper"
      ? BI("Set the near point — the convex lens power follows.",
           "निकट बिंदु सेट करें — उत्तल लेंस क्षमता अनुसरण करती।")
      : BI("Wider prism angle — bigger deviation, wider spectrum.",
           "चौड़ा प्रिज़्म कोण — अधिक विचलन, चौड़ा वर्णक्रम।");
    let controls = "";
    if (mode === "myopia") controls =
      '<label class="sim-ctl"><span>' + BI("Far point (m)", "दूर बिंदु (m)") + '</span>' +
      '<input type="range" min="1" max="5" step="1" value="2"><output>2</output></label>';
    if (mode === "structure") controls =
      '<label class="sim-ctl"><span>' + BI("Part", "अंग") + '</span>' +
      '<input type="range" min="0" max="4" step="1" value="0"><output>Cornea</output></label>';
    if (mode === "hyper") controls =
      '<label class="sim-ctl"><span>' + BI("Near point (cm)", "निकट बिंदु (सेमी)") + '</span>' +
      '<input type="range" min="40" max="100" step="5" value="50"><output>50</output></label>';
    if (mode === "prism") controls =
      '<label class="sim-ctl"><span>' + BI("Prism angle A", "प्रिज़्म कोण A") + '</span>' +
      '<input type="range" min="10" max="60" step="5" value="30"><output>30°</output></label>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Eye lab · नेत्र प्रयोग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r2 => r2.nextElementSibling);
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "myopia") {
        const fp = +ranges[0].value;
        outs[0].textContent = fp;
        const P = (-1 / fp);
        reads[0].textContent = P.toFixed(2).replace("-", "-") + " D";
        reads[1].textContent = BI("Concave lens", "अवतल लेंस");
        labA.textContent = BI("Correcting power", "सुधार क्षमता");
        labB.textContent = BI("Lens type", "लेंस प्रकार");
        eq.textContent = "P = −1/f = −1/" + fp + " m";
        chip.textContent = BI("image pulled back onto the retina", "चित्र रेटिना पर वापस खिंचता");
      } else if (mode === "hyper") {
        const np = +ranges[0].value;
        outs[0].textContent = np;
        const fcm = (np * 25) / (np - 25);
        const P = 100 / fcm;
        reads[0].textContent = "+" + P.toFixed(2) + " D";
        reads[1].textContent = BI("Convex lens", "उत्तल लेंस");
        labA.textContent = BI("Correcting power", "सुधार क्षमता");
        labB.textContent = BI("Lens type", "लेंस प्रकार");
        eq.textContent = "f = (NP×25)/(NP−25) = " + fcm.toFixed(1) + " cm → P = +" + P.toFixed(2) + " D";
        chip.textContent = BI("image pushed forward onto the retina", "चित्र रेटिना की ओर धकेला जाता");
      } else if (mode === "structure") {
        const PARTS = [
          [BI("Cornea", "कॉर्निया"), BI("bends light the most at entry", "प्रवेश पर सबसे अधिक मोड़ता")],
          [BI("Iris", "परितारिका"), BI("adjusts the pupil size", "पुतलिका का आकार बदलती")],
          [BI("Lens", "लेंस"), BI("fine focus by changing shape", "आकार बदलकर सूक्ष्म फ़ोकस")],
          [BI("Retina", "रेटिना"), BI("screen — rods and cones", "पर्दी — रॉड व कोन")],
          [BI("Ciliary muscle", "ब्रक्ष पेशी"), BI("pulls the lens for near vision", "निकट दृष्टि के लिए लेंस खींचती")]
        ];
        const pi = +ranges[0].value;
        outs[0].textContent = PARTS[pi][0];
        reads[0].textContent = PARTS[pi][0];
        reads[1].textContent = PARTS[pi][1];
        labA.textContent = BI("Part", "अंग");
        labB.textContent = BI("Job", "काम");
        eq.textContent = "cornea → iris → lens → retina · part " + (pi + 1) + "/5";
        chip.textContent = BI("light path: cornea → pupil → lens → retina",
                              "प्रकाश पथ: कॉर्निया → पुतलिका → लेंस → रेटिना");
      } else {
        const A = +ranges[0].value;
        outs[0].textContent = A + "°";
        const dev = 0.5 * A; /* n=1.5 thin prism: δ=(n−1)A */
        reads[0].textContent = "δ = " + dev.toFixed(1) + "°";
        reads[1].textContent = "n = 1.50";
        labA.textContent = BI("Minimum deviation", "न्यूनतम विचलन");
        labB.textContent = BI("Refractive index", "अपवर्तनांक");
        eq.textContent = "δ = (n −1)A =0.5 × " + A + "°";
        chip.textContent = BI("white light splits — violet bends most",
                              "श्वेत प्रकाश बँटता — बैंगनी सबसे अधिक");
      }
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "myopia") {
        const fp = +ranges[0].value;
        /* eye outline */
        neon(c, () => c.ellipse(430, 200, 130, 100, 0, 0, Math.PI * 2), "#9fc3dd", 4);
        /* retina arc (back) */
        neon(c, () => c.arc(430, 200, 95, -1.1, 1.1), "#ef5350", 6);
        /* lens */
        neon(c, () => c.ellipse(330, 200, 14, 55, 0, 0, Math.PI * 2), "#7fd0ef", 5);
        /* concave correction lens in front */
        neon(c, () => c.ellipse(240, 200, 10, 55, 0, -Math.PI / 2, Math.PI / 2), "#ffd166", 5);
        neon(c, () => c.ellipse(240, 200, 10, 55, 0, Math.PI / 2, (3 * Math.PI) / 2), "#ffd166", 5);
        /* rays: enter parallel → diverge slightly → focus on retina */
        c.shadowColor = "rgba(255,209,102,.7)"; c.shadowBlur = 8;
        c.strokeStyle = "rgba(255,209,102,.85)"; c.lineWidth = 2.5;
        for (let k = -1; k <= 1; k++) {
          c.beginPath();
          c.moveTo(60, 200 + k * 46);
          c.lineTo(240, 200 + k * 46);          /* hit concave */
          c.lineTo(330, 200 + k * 62);          /* diverged */
          c.lineTo(520, 200 + k * 4);           /* converge to retina */
          c.stroke();
        }
        c.shadowBlur = 0;
        /* focal point marker */
        const fx2 = 430 + (fp - 3) * 18;
        orb(c, Math.min(545, Math.max(430, fx2)), 200, 7, "#4fd1a5");
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("far point", "दूर बिंदु"), 430, 70);
        c.fillStyle = "#ffd166";
        c.fillText(BI("concave", "अवतल"), 240, 320);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("far point = " + fp + " m · P = " + (-1 / fp).toFixed(2) + " D", 320, 385);
      } else if (mode === "hyper") {
        const np = +ranges[0].value;
        const fcm = (np * 25) / (np - 25);
        const P = 100 / fcm;
        /* eye outline */
        neon(c, () => c.ellipse(430, 200, 130, 100, 0, 0, Math.PI * 2), "#9fc3dd", 4);
        /* retina */
        neon(c, () => c.arc(430, 200, 95, -1.1, 1.1), "#ef5350", 6);
        /* eye lens */
        neon(c, () => c.ellipse(330, 200, 14, 55, 0, 0, Math.PI * 2), "#7fd0ef", 5);
        /* convex correction lens (biconvex silhouette) */
        neon(c, () => c.ellipse(240, 200, 12, 55, 0, 0, Math.PI * 2), "#ffd166", 5);
        /* near object */
        c.fillStyle = "#43a047"; c.fillRect(50, 150, 46, 34);
        c.fillStyle = "#9fc3dd"; c.font = "700 11px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("near", "निकट"), 73, 210);
        /* rays: from near object → convex converges onto retina */
        c.shadowColor = "rgba(255,209,102,.7)"; c.shadowBlur = 8;
        c.strokeStyle = "rgba(255,209,102,.85)"; c.lineWidth = 2.5;
        for (let k = -1; k <= 1; k++) {
          c.beginPath();
          c.moveTo(96, 167 + k * 10);
          c.lineTo(240, 200 + k * 44);
          c.lineTo(330, 200 + k * 30);
          c.lineTo(520, 200 + k * 4);
          c.stroke();
        }
        c.shadowBlur = 0;
        c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif";
        c.fillText(BI("convex", "उत्तल"), 240, 320);
        c.fillStyle = "#9fc3dd";
        c.fillText(BI("near point", "निकट बिंदु"), 430, 70);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("near point = " + np + " cm · P = +" + P.toFixed(2) + " D", 320, 385);
      } else if (mode === "structure") {
        const pi = +ranges[0].value;
        neon(c, () => c.ellipse(340, 200, 170, 120, 0, 0, Math.PI * 2), "#9fc3dd", 4);
        neon(c, () => c.ellipse(170, 200, 26, 70, 0, -1.2, 1.2), pi === 0 ? "#ffd166" : "#7fd0ef", pi === 0 ? 8 : 5);
        c.strokeStyle = pi === 1 ? "#ffd166" : "#43a047";
        c.lineWidth = pi === 1 ? 8 : 5;
        c.beginPath(); c.moveTo(196, 150); c.lineTo(214, 168); c.stroke();
        c.beginPath(); c.moveTo(196, 250); c.lineTo(214, 232); c.stroke();
        c.fillStyle = pi === 1 ? "#ffd166" : "#0a1826";
        c.beginPath(); c.arc(206, 200, 10, 0, Math.PI * 2); c.fill();
        c.strokeStyle = pi === 2 ? "#ffd166" : "#7fd0ef";
        c.lineWidth = pi === 2 ? 8 : 5;
        c.beginPath(); c.ellipse(240, 200, 16, 58, 0, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = pi === 3 ? "#ffd166" : "#ef5350";
        c.lineWidth = pi === 3 ? 10 : 6;
        c.beginPath(); c.arc(340, 200, 150, -1.05, 1.05); c.stroke();
        c.strokeStyle = pi === 4 ? "#ffd166" : "#ab47bc";
        c.lineWidth = pi === 4 ? 8 : 5;
        c.beginPath(); c.moveTo(232, 140); c.quadraticCurveTo(210, 120, 196, 132); c.stroke();
        c.beginPath(); c.moveTo(232, 260); c.quadraticCurveTo(210, 280, 196, 268); c.stroke();
        c.strokeStyle = "rgba(255,209,102,.7)"; c.lineWidth = 2;
        for (let k = -1; k <= 1; k++) {
          c.beginPath();
          c.moveTo(40, 200 + k * 40);
          c.lineTo(190, 200 + k * 30);
          c.lineTo(240, 200 + k * 22);
          c.lineTo(470, 200 + k * 6);
          c.stroke();
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
        const NAMES = ["Cornea", "Iris", "Lens", "Retina", "Ciliary muscle"];
        c.fillText(NAMES[pi] + " \u00b7 " + (pi + 1) + "/5", 340, 60);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("highlighted in yellow", "\u092a\u0940\u0932\u093e \u0939\u093e\u0908\u0932\u093e\u0901\u091f"), 340, 385);
      } else {
        const A = +ranges[0].value;
        /* prism triangle grows with angle */
        const h = 60 + A * 1.6;
        const cx2 = 300, base = 300;
        c.strokeStyle = "#7fd0ef"; c.lineWidth = 4;
        c.fillStyle = "rgba(127,208,239,.18)";
        c.beginPath();
        c.moveTo(cx2, base - h);
        c.lineTo(cx2 - 90, base);
        c.lineTo(cx2 + 90, base);
        c.closePath();
        c.fill(); c.stroke();
        /* white ray in */
        c.strokeStyle = "#eaf6ff"; c.lineWidth = 4;
        c.beginPath(); c.moveTo(40, base - h * 0.6); c.lineTo(cx2 - 40, base - h * 0.45); c.stroke();
        /* dispersed fan out — spread scales with A */
        const spread = A / 60;
        const cols = ["#ef5350", "#ff8a5c", "#ffd166", "#4fd1a5", "#42a5f5", "#7e57c2"];
        cols.forEach((col, i2) => {
          const ang = (-0.1 + (i2 / (cols.length - 1)) * 0.9) * (0.4 + spread);
          c.strokeStyle = col; c.lineWidth = 3;
          c.beginPath();
          c.moveTo(cx2 + 40, base - h * 0.35);
          c.lineTo(cx2 + 40 + Math.cos(ang) * 240, base - h * 0.35 + Math.sin(ang) * 240);
          c.stroke();
        });
        /* labels */
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("A = " + A + "°", cx2, base - h - 20);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("δ = " + (0.5 * A).toFixed(1) + "° · violet bends most", 420, 385);
      }
    }
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    ranges.forEach(r2 => r2.addEventListener("input", update));
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Magnetism labs — batch 21: straight wire + loop/solenoid.
     ============================================================ */
  function magLab(mode, body) {
    const hint = mode === "thumb"
      ? BI("Grip the wire — thumb along current, fingers curl with the field.",
           "तार पकड़ें — अँगूठा धारा की ओर, उँगलियाँ क्षेत्र की ओर मुड़ें।")
      : mode === "acdc"
      ? BI("DC flows one way — AC flips direction every cycle.",
           "DC एक ओर बहती — AC हर चक्र में दिशा बदलती।")
      : mode === "straight"
      ? BI("More current — tighter, stronger concentric circles.",
           "अधिक धारा — घने व बलवत्तर वृत्त।")
      : BI("Loop or solenoid — the field inside adds up.",
           "लूप या सोलेनॉइड — भीतर का क्षेत्र जुड़ता है।");
    let controls = "";
    if (mode === "straight") controls =
      '<label class="sim-ctl"><span>' + BI("Current (A)", "धारा (A)") + '</span>' +
      '<input type="range" min="1" max="10" step="1" value="5"><output>5</output></label>';
    if (mode === "thumb") controls =
      '<label class="sim-ctl"><span>' + BI("Current", "धारा") + '</span>' +
      '<input type="range" min="0" max="1" step="1" value="1"><output>Out of page</output></label>';
    if (mode === "acdc") controls =
      '<label class="sim-ctl"><span>' + BI("Supply", "आपूर्ति") + '</span>' +
      '<input type="range" min="0" max="1" step="1" value="0"><output>DC</output></label>';
    if (mode === "loop") controls =
      '<label class="sim-ctl"><span>' + BI("Current (A)", "धारा (A)") + '</span>' +
      '<input type="range" min="1" max="10" step="1" value="5"><output>5</output></label>' +
      '<div class="sim-seg" role="group" aria-label="Shape · आकार">' +
      '<button type="button" data-mk="loop" aria-pressed="true">' + BI("Circular loop", "वृत्तीय लूप") + '</button>' +
      '<button type="button" data-mk="solenoid" aria-pressed="false">' + BI("Solenoid", "सोलेनॉइड") + '</button></div>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Magnetism lab · चुम्बकत्व प्रयोग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const mkSegs = [...body.querySelectorAll("[data-mk]")];
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r2 => r2.nextElementSibling);
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let mkKind = "loop";
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "thumb") {
        const out = +ranges[0].value === 1;
        outs[0].textContent = out ? "Out of page" : "Into page";
        reads[0].textContent = out ? BI("Anticlockwise curl", "प्रतिघडी दिशा") : BI("Clockwise curl", "दक्षिणावर्त दिशा");
        reads[1].textContent = BI("Field lines curl around", "क्षेत्र रेखाएँ चारों ओर घूमती");
        labA.textContent = BI("Curl direction", "मुड़न की दिशा");
        labB.textContent = BI("Field", "क्षेत्र");
        eq.textContent = "right-hand thumb rule: thumb = I, fingers = B";
        chip.textContent = BI("same rule for loops — fingers show B inside",
                              "लूप के लिए भी वही — उँगलियाँ भीतर B दिखाती");
        return;
      }
      if (mode === "acdc") {
        const ac = +ranges[0].value === 1;
        outs[0].textContent = ac ? "AC" : "DC";
        reads[0].textContent = ac ? BI("Reverses every cycle (50 Hz)", "हर चक्र में उलटती (50 Hz)") : BI("Steady one direction", "स्थिर एक दिशा");
        reads[1].textContent = ac ? BI("Transformers work on AC", "ट्रांसफ़ॉर्मर AC पर चलते") : BI("Cells & batteries give DC", "सेल व बैटरी DC देती");
        labA.textContent = BI("Behaviour", "व्यवहार");
        labB.textContent = BI("Used by", "उपयोग");
        eq.textContent = ac ? "V(t) = V₀ sin(2π f t) · f =50 Hz" : "V(t) = V₀ (constant)";
        chip.textContent = ac ? BI("household mains — steps voltage up/down", "घरेलू लाइन — वोल्टेज बढ़ाती/घटाती")
                              : BI("electrochemical cells — steady EMF", "रासायनिक सेल — स्थिर EMF");
        return;
      }
      const I = +ranges[0].value;
      outs[0].textContent = I;
      if (mode === "straight") {
        const B = 4 * I; /* µT at r=5 cm: μ₀I/2πr */
        reads[0].textContent = B.toFixed(0) + " µT";
        reads[1].textContent = "I = " + I + " A";
        labA.textContent = BI("B at5 cm", "B (5 cm पर)");
        labB.textContent = BI("Current", "धारा");
        eq.textContent = "B = μ₀I/2πr · r =5 cm";
        chip.textContent = BI("right-hand thumb — circles around the wire",
                              "दाएँ हाथ का अंगूठा — तार के चारों ओर वृत्त");
      } else if (mkKind === "loop") {
        const B = (4 * Math.PI * I) / (2 * 0.05) * 1e6 * 1e-7 * 10; /* simplified → µT */
        const Bt = 4 * Math.PI * 1e-7 * I / (2 * 0.05) * 1e6;       /* µT:62.8 at I=5 */
        reads[0].textContent = Bt.toFixed(1) + " µT";
        reads[1].textContent = BI("Circular loop", "वृत्तीय लूप");
        labA.textContent = BI("B at centre", "केंद्र पर B");
        labB.textContent = BI("Shape", "आकार");
        eq.textContent = "B = μ₀I/2R · R =5 cm";
        chip.textContent = BI("field through the loop — one strong face", "लूप से होकर क्षेत्र — एक बलवत्त चेहरा");
      } else {
        const Bt = 4 * Math.PI * 1e-7 * 1000 * I * 1e3; /* mT: n=1000/m →6.28 at I=5 */
        reads[0].textContent = Bt.toFixed(2) + " mT";
        reads[1].textContent = BI("Solenoid", "सोलेनॉइड");
        labA.textContent = BI("B inside", "भीतर B");
        labB.textContent = BI("Shape", "आकार");
        eq.textContent = "B = μ₀nI · n =1000 turns/m";
        chip.textContent = BI("uniform field inside — like a bar magnet", "भीतर एकसमान क्षेत्र — चुम्बक जैसा");
      }
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "thumb") {
        const out = +ranges[0].value === 1;
        /* wire cross-section */
        neon(c, () => { c.moveTo(320, 60); c.lineTo(320, 340); }, "#9fc3dd", 5);
        c.fillStyle = "#0a1826"; c.beginPath(); c.arc(320, 200, 30, 0, Math.PI * 2); c.fill();
        neon(c, () => c.arc(320, 200, 30, 0, Math.PI * 2), "#ffd166", 4.5);
        if (out) {
          /* dot = current out */
          orb(c, 320, 200, 10, "#ffd166");
          /* anticlockwise arrows — neon */
          for (let k = 0; k < 4; k++) {
            const a0 = (k / 4) * Math.PI * 2 + pulse * 0.8;
            neon(c, () => c.arc(320, 200, 90, a0, a0 + 1.1), "#4fd1a5", 4);
            const ax2 = 320 + Math.cos(a0 + 1.1) * 90, ay2 = 200 + Math.sin(a0 + 1.1) * 90;
            const ta = a0 + 1.1 + Math.PI / 2;
            neon(c, () => {
              c.moveTo(ax2, ay2);
              c.lineTo(ax2 - Math.cos(ta) * 14 + Math.sin(ta) * 8, ay2 - Math.sin(ta) * 14 - Math.cos(ta) * 8);
            }, "#4fd1a5", 4);
          }
          c.fillStyle = "#4fd1a5"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("I out of page · anticlockwise B", "I बाहर · प्रतिघडी B"), 320, 350);
        } else {
          /* cross = into page */
          neon(c, () => { c.moveTo(306, 186); c.lineTo(334, 214);
            c.moveTo(334, 186); c.lineTo(306, 214); }, "#ffd166", 4.5);
          /* clockwise arrows — neon */
          for (let k = 0; k < 4; k++) {
            const a0 = (k / 4) * Math.PI * 2 - pulse * 0.8;
            neon(c, () => c.arc(320, 200, 90, a0, a0 - 1.1), "#7fd0ef", 4);
            const ax2 = 320 + Math.cos(a0 - 1.1) * 90, ay2 = 200 + Math.sin(a0 - 1.1) * 90;
            const ta = a0 - 1.1 - Math.PI / 2;
            neon(c, () => {
              c.moveTo(ax2, ay2);
              c.lineTo(ax2 - Math.cos(ta) * 14 + Math.sin(ta) * 8, ay2 - Math.sin(ta) * 14 - Math.cos(ta) * 8);
            }, "#7fd0ef", 4);
          }
          c.fillStyle = "#7fd0ef"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("I into page · clockwise B", "I भीतर · दक्षिणावर्त B"), 320, 350);
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
        c.fillText(BI("right-hand thumb rule", "दाएँ हाथ का अँगूठा नियम"), 320, 60);
        return;
      }
      if (mode === "acdc") {
        const ac = +ranges[0].value === 1;
        /* axes */
        c.strokeStyle = "#41607c"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(80, 200); c.lineTo(580, 200); c.stroke();
        c.beginPath(); c.moveTo(100, 90); c.lineTo(100, 320); c.stroke();
        c.fillStyle = "#9fc3dd"; c.font = "600 12px Arial,sans-serif"; c.textAlign = "left";
        c.fillText("V", 84, 84); c.fillText("t", 574, 216);
        if (!ac) {
          /* steady line — neon */
          neon(c, () => { c.moveTo(100, 200); c.lineTo(580, 200); }, "#4fd1a5", 5);
          c.fillStyle = "#4fd1a5"; c.font = "700 16px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("constant V", "स्थिर V"), 340, 160);
        } else {
          /* animated sine — neon */
          neon(c, () => {
            for (let x2 = 0; x2 <= 480; x2 += 4) {
              const y2 = 200 - Math.sin((x2 / 480) * Math.PI * 6 - pulse * 4) * 90;
              if (x2 === 0) c.moveTo(100 + x2, y2); else c.lineTo(100 + x2, y2);
            }
          }, "#ffd166", 5);
          c.fillStyle = "#ffd166"; c.font = "700 16px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("flips every cycle ·50 Hz", "हर चक्र में उलटती ·50 Hz"), 340, 84);
          /* zero-cross markers */
          for (let k = 1; k < 6; k++) {
            const x2 = 100 + (k / 6) * 480;
            orb(c, x2, 200, 5, "#5b7893", false);
          }
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(ac ? BI("mains supply — transformers, motors", "घरेलू आपूर्ति — ट्रांसफ़ॉर्मर, मोटर")
                      : BI("battery supply — electronics", "बैटरी आपूर्ति — इलेक्ट्रॉनिक्स"), 340, 385);
        return;
      }
      const I = +ranges[0].value;
      if (mode === "straight") {
        const cx2 = 320, cy2 = 200;
        /* concentric circles — count & brightness scale with I */
        const rings = 3 + Math.round(I / 2);
        c.shadowColor = "rgba(127,208,239,.85)";
        c.shadowBlur = 8;
        for (let k = 1; k <= rings; k++) {
          const r2 = k * 34;
          c.strokeStyle = "rgba(127,208,239," + (0.75 - k * 0.07) + ")";
          c.lineWidth = 2.5;
          c.beginPath(); c.arc(cx2, cy2, r2, 0, Math.PI * 2); c.stroke();
          /* direction arrow on ring */
          const a2 = pulse * (1 + I / 10) + k;
          const ax2 = cx2 + Math.cos(a2) * r2, ay2 = cy2 + Math.sin(a2) * r2;
          orb(c, ax2, ay2, 5, "#4fd1a5", false);
        }
        c.shadowBlur = 0;
        /* wire (out of page = dot) */
        orb(c, cx2, cy2, 16, "#ffd166");
        c.strokeStyle = "#0a1826"; c.lineWidth = 3;
        c.beginPath(); c.arc(cx2, cy2, 8, 0, Math.PI * 2); c.stroke();
        c.fillStyle = "#0a1826"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("⊙", cx2, cy2 + 5);
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
        c.fillText(BI("current out of page", "धारा पृष्ठ से बाहर"), cx2, 60);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("I = " + I + " A · B = " + (4 * I) + " µT at5 cm", 320, 385);
      } else if (mkKind === "loop") {
        const cx2 = 320, cy2 = 200;
        /* loop seen edge-on? draw face-on circle — neon */
        neon(c, () => c.arc(cx2, cy2, 110, 0, Math.PI * 2), "#ffd166", 6);
        /* current dots around loop */
        for (let k = 0; k < 8; k++) {
          const a2 = (k / 8) * Math.PI * 2 + pulse * (0.5 + I / 10);
          orb(c, cx2 + Math.cos(a2) * 110, cy2 + Math.sin(a2) * 110, 7, "#ef5350", false);
        }
        /* field lines through centre (dots = out) */
        c.shadowColor = "rgba(79,209,165,.9)";
        c.shadowBlur = 8;
        c.strokeStyle = "rgba(79,209,165,.7)"; c.lineWidth = 2.5;
        for (let k = -2; k <= 2; k++) {
          c.beginPath();
          c.moveTo(cx2 + k * 40, cy2 - 70);
          c.lineTo(cx2 + k * 40, cy2 + 70);
          c.stroke();
        }
        c.shadowBlur = 0;
        for (let k = -2; k <= 2; k++) {
          orb(c, cx2 + k * 40, cy2 + Math.sin(pulse * 3 + k) * 12, 6, "#4fd1a5", false);
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("field lines pierce the loop", "क्षेत्र रेखाएँ लूप को भेदती"), cx2, 60);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("I = " + I + " A · B centre = " + (4 * Math.PI * I / (2 * 0.05) * 1e6 * 1e-7 * 10).toFixed(1) + " µT", 320, 385);
      } else {
        /* solenoid: coil + uniform inside field — neon */
        const turns = 9;
        for (let k = 0; k < turns; k++) {
          const x2 = 140 + k * 44;
          neon(c, () => c.ellipse(x2, 200, 20, 80, 0, -Math.PI / 2, Math.PI / 2), "#ffd166", 4.5);
        }
        /* core axis + field lines — neon */
        for (let k = -1; k <= 1; k++) {
          neon(c, () => { c.moveTo(130, 200 + k * 40); c.lineTo(530, 200 + k * 40); }, "#4fd1a5", 3);
          /* arrowheads moving right */
          const t2 = (pulse * (0.4 + I / 12) + (k + 1) * 0.3) % 1;
          const hx2 = 130 + t2 * 400;
          c.fillStyle = "#4fd1a5";
          c.beginPath();
          c.moveTo(hx2 + 10, 200 + k * 40);
          c.lineTo(hx2 - 6, 200 + k * 40 - 7);
          c.lineTo(hx2 - 6, 200 + k * 40 + 7);
          c.closePath(); c.fill();
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("uniform B inside the coil", "कॉइल के भीतर एकसमान B"), 320, 60);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("I = " + I + " A · n =1000/m · B = " + (4 * Math.PI * 1e-7 * 1000 * I * 1e3).toFixed(2) + " mT", 320, 385);
      }
    }
    mkSegs.forEach(s2 => s2.addEventListener("click", () => {
      mkKind = s2.dataset.mk;
      mkSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    ranges.forEach(r2 => r2.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Optics labs — batch 20: reflection laws, Snell, lens f & P.
     ============================================================ */
  function opticLab(mode, body) {
    const hint = mode === "mirror"
      ? BI("Object beyond, at, or inside focus — read the image off the axis.",
           "वस्तु फोकस से दूर, पर या भीतर — अक्ष से चित्र पढ़ें।")
      : mode === "convexmirror"
      ? BI("Always virtual, always smaller — and a wider view.",
           "हमेशा आभासी, हमेशा छोटा — और चौड़ा दृश्य।")
      : mode === "slab"
      ? BI("Bend in, bend out — the sideways gap is the lateral shift.",
           "अंदर मुड़ें, बाहर मुड़ें — आड़ा अंतर है पार्श्व विस्थापन।")
      : mode === "lenses"
      ? BI("Converging gathers the rays; diverging spreads them.",
           "अभिसारी किरणें जोड़ता; अपसारी फैलाता।")
      : mode === "reflect"
      ? BI("Move the incidence angle — the reflection mirrors it.",
           "आपतन कोण चलाएँ — परावर्तन उसका अनुरूप दोहराता।")
      : mode === "snell"
        ? BI("Steeper in, flatter out — n sets the bend.",
             "अधिक ढलान अंदर, कम बाहर — n मुड़ाव तय।")
        : mode === "lensf"
          ? BI("Object distance and focal length set the image.",
               "वस्तु दूरी व फोकस दूरी चित्र तय करते।")
          : BI("Dioptres =100÷ f(cm) — shorter focus, stronger lens.",
               "डायोप्टर =100 ÷ f(cm) — छोटा फोकस, तीव्र लेंस।");
    let controls = "";
    if (mode === "mirror") controls =
      '<label class="sim-ctl"><span>' + BI("Object position", "वस्तु स्थिति") + '</span>' +
      '<input type="range" min="0" max="4" step="1" value="0"><output>Beyond C</output></label>';
    if (mode === "convexmirror") controls =
      '<label class="sim-ctl"><span>' + BI("Object distance", "वस्तु दूरी") + '</span>' +
      '<input type="range" min="5" max="50" step="1" value="20"><output>20 m</output></label>';
    if (mode === "slab") controls =
      '<label class="sim-ctl"><span>' + BI("Angle of incidence i", "आपतन कोण i") + '</span>' +
      '<input type="range" min="0" max="80" step="1" value="30"><output>30°</output></label>';
    if (mode === "lenses") controls =
      '<label class="sim-ctl"><span>' + BI("Lens kind", "लेंस प्रकार") + '</span>' +
      '<input type="range" min="0" max="1" step="1" value="0"><output>Converging</output></label>' +
      '<label class="sim-ctl"><span>u (cm)</span>' +
      '<input type="range" min="10" max="50" step="1" value="30"><output>30</output></label>';
    if (mode === "reflect") controls =
      '<label class="sim-ctl"><span>' + BI("Angle of incidence", "आपतन कोण") + '</span>' +
      '<input type="range" min="0" max="80" step="5" value="30"><output>30°</output></label>';
    if (mode === "snell") controls =
      '<label class="sim-ctl"><span>' + BI("Angle of incidence i", "आपतन कोण i") + '</span>' +
      '<input type="range" min="0" max="80" step="1" value="30"><output>30°</output></label>' +
      '<div class="sim-seg" role="group" aria-label="Medium · माध्यम">' +
      '<button type="button" data-om="glass" aria-pressed="true">' + BI("Glass n=1.5", "काँच n=1.5") + '</button>' +
      '<button type="button" data-om="water" aria-pressed="false">' + BI("Water n=1.33", "जल n=1.33") + '</button></div>';
    if (mode === "lensf") controls =
      '<label class="sim-ctl"><span>u (cm)</span>' +
      '<input type="range" min="10" max="50" step="1" value="30"><output>30</output></label>' +
      '<label class="sim-ctl"><span>f (cm)</span>' +
      '<input type="range" min="5" max="20" step="1" value="10"><output>10</output></label>';
    if (mode === "lensp") controls =
      '<label class="sim-ctl"><span>f (cm)</span>' +
      '<input type="range" min="5" max="50" step="1" value="20"><output>20</output></label>' +
      '<div class="sim-seg" role="group" aria-label="Setup · व्यवस्था">' +
      '<button type="button" data-op="single" aria-pressed="true">' + BI("Single", "एकल") + '</button>' +
      '<button type="button" data-op="contact" aria-pressed="false">' + BI("+5 D in contact", "संपर्क में +5 D") + '</button></div>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Optics lab · प्रकाशिकी प्रयोग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const omSegs = [...body.querySelectorAll("[data-om]")];
    const opSegs = [...body.querySelectorAll("[data-op]")];
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r2 => r2.nextElementSibling);
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let omKind = "glass", opKind = "single";
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "mirror") {
        const CASES = [
          ["Between F and C", "real · inverted · diminished"],
          ["At C", "real · inverted · same size"],
          ["Beyond C", "real · inverted · enlarged"],
          ["At infinity", "no image formed"],
          ["Behind mirror", "virtual · erect · enlarged"]
        ];
        const ULAB = ["Beyond C", "At C", "Between C and F", "At F", "Inside F"];
        const pos = +ranges[0].value;
        outs[0].textContent = ULAB[pos];
        reads[0].textContent = CASES[pos][0];
        reads[1].textContent = CASES[pos][1];
        labA.textContent = BI("Image forms", "चित्र बनता");
        labB.textContent = BI("Nature & size", "प्रकार व आकार");
        eq.textContent = "1/v + 1/u = 1/f · f = 10 cm · u = " +
          [30, 20, 15, 10, 5][pos] + " cm";
        chip.textContent = BI("Table 9.1 — concave mirror cases",
                              "सारणी9.1 — अवतल दर्पण मामले");
        return;
      }
      if (mode === "convexmirror") {
        const d = +ranges[0].value;
        outs[0].textContent = d + " m";
        reads[0].textContent = BI("Behind mirror (virtual)", "दर्पण के पीछे (आभासी)");
        reads[1].textContent = BI("erect · diminished · wide field",
                                  "सीधा · क्षीण · चौड़ा क्षेत्र");
        labA.textContent = BI("Image", "चित्र");
        labB.textContent = BI("Nature & view", "प्रकार व दृश्य");
        eq.textContent = "convex · f > 0 behind · v always positive (virtual)";
        chip.textContent = BI("why rear-view mirrors bulge — more of the road",
                              "पश्च-दृश्य दर्पण उभरे क्यों — सड़क का अधिक भाग");
        return;
      }
      if (mode === "slab") {
        const i = +ranges[0].value;
        outs[0].textContent = i + "°";
        const n = 1.5;
        const r = Math.asin(Math.sin(i * Math.PI / 180) / n) * 180 / Math.PI;
        const t = 2;
        const d = t * Math.sin((i - r) * Math.PI / 180) / Math.cos(r * Math.PI / 180);
        reads[0].textContent = Number(r.toPrecision(3)) + "°";
        reads[1].textContent = Number((d * 10).toPrecision(3)) + " mm";
        labA.textContent = BI("Refraction angle r", "अपवर्तन कोण r");
        labB.textContent = BI("Lateral shift d", "पार्श्व विस्थापन d");
        eq.textContent = "sin i / sin r =1.5 · d = t·sin(i−r)/cos r · t =2 cm";
        chip.textContent = BI("emergent ray ∥ incident — only shifted sideways",
                              "निर्गत किरण ∕ आपतित — केवल आड़ी सरकी");
        return;
      }
      if (mode === "lenses") {
        const kind = +ranges[0].value, u = +ranges[1].value;
        outs[0].textContent = kind === 0 ? "Converging" : "Diverging";
        outs[1].textContent = String(u);
        const f = 10;
        if (kind === 0) {
          reads[0].textContent = u > 2 * f ? BI("between F and2F", "F व2F के बीच")
            : u === 2 * f ? BI("at2F", "2F पर")
            : u > f ? BI("beyond2F", "2F से आगे")
                    : BI("same side · enlarged", "उसी ओर · विस्तृत");
          reads[1].textContent = u > f ? BI("real · inverted", "वास्तव · उल्टा")
                                       : BI("virtual · erect", "आभासी · सीधा");
        } else {
          reads[0].textContent = BI("between F and object", "F व वस्तु के बीच");
          reads[1].textContent = BI("virtual · erect · diminished",
                                    "आभासी · सीधा · क्षीण");
        }
        labA.textContent = BI("Image forms", "चित्र बनता");
        labB.textContent = BI("Nature", "प्रकार");
        eq.textContent = kind === 0
          ? "1/v −1/u =1/f · f =10 cm · u = " + u + " cm"
          : "diverging f = −10 cm · always virtual";
        chip.textContent = kind === 0 ? BI("gathers parallel rays at F", "समांतर किरणें F पर जोड़ता")
                                      : BI("spreads as if from F", "F से फैलती प्रतीत");
        return;
      }
      if (mode === "reflect") {
        const i = +ranges[0].value;
        outs[0].textContent = i + "°";
        reads[0].textContent = "θi = " + i + "°";
        reads[1].textContent = "θr = " + i + "°";
        labA.textContent = BI("Angle of incidence", "आपतन कोण");
        labB.textContent = BI("Angle of reflection", "परावर्तन कोण");
        eq.textContent = "∠i = ∠r · normal ⊥ mirror";
        chip.textContent = BI("first law — angles always equal", "पहला नियम — कोण सदैव समान");
      } else if (mode === "snell") {
        const i = +ranges[0].value;
        outs[0].textContent = i + "°";
        const n = omKind === "glass" ? 1.5 : 1.33;
        const r = Math.asin(Math.sin(i * Math.PI / 180) / n) * 180 / Math.PI;
        reads[0].textContent = "r = " + r.toFixed(1) + "°";
        reads[1].textContent = "n = " + n.toFixed(2);
        labA.textContent = BI("Angle of refraction", "अपवर्तन कोण");
        labB.textContent = BI("Refractive index", "अपवर्तनांक");
        eq.textContent = "n = sin i / sin r = sin" + i + "° / sin" + r.toFixed(1) + "°";
        chip.textContent = BI("light bends toward the normal entering denser",
                              "सघन में प्रवेश पर प्रकाश अभिलंब की ओर मुड़ता");
      } else if (mode === "lensf") {
        const u = +ranges[0].value, f = +ranges[1].value;
        outs[0].textContent = u; outs[1].textContent = f;
        const invV = 1 / f - 1 / u;
        const v = invV === 0 ? Infinity : 1 / invV;
        const virtual = v < 0;
        const av = Math.abs(v);
        const m = av / u;
        reads[0].textContent = (virtual ? "v = −" : "v = ") + av.toFixed(1) + " cm";
        reads[1].textContent = "m = " + m.toFixed(2);
        labA.textContent = BI("Image distance v", "चित्र दूरी v");
        labB.textContent = BI("Magnification |m]", "आवर्धन |m]");
        eq.textContent = "1/v − 1/u = 1/f · u=" + u + ", f=" + f;
        chip.textContent = virtual ? BI("virtual, erect, enlarged", "आभासी, सीधा, बढ़ा हुआ")
                                   : u > f ? BI("real image — inverted on screen", "वास्तविक चित्र — पर्दे पर उल्टा")
                                           : BI("at focus — image at infinity", "फोकस पर — चित्र अनंत पर");
      } else {
        const f = +ranges[0].value;
        outs[0].textContent = f;
        let P = 100 / f;
        if (opKind === "contact") P += 5;
        reads[0].textContent = P.toFixed(2) + " D";
        reads[1].textContent = "f = " + f + " cm";
        labA.textContent = BI("Power", "क्षमता");
        labB.textContent = BI("Focal length", "फोकस दूरी");
        eq.textContent = opKind === "contact"
          ? "P =100/" + f + " +5 = " + P.toFixed(2) + " D (in contact)"
          : "P =100/f =100/" + f + " = " + P.toFixed(2) + " D";
        chip.textContent = P >= 10 ? BI("strong lens — bends light sharply", "तीव्र लेंस — प्रकाश तेज़ मुड़ता")
                                   : BI("weaker power, longer focus", "कम क्षमता, लंबा फोकस");
      }
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "mirror") {
        const pos = +ranges[0].value;
        const ax = 260; /* pole x */
        /* concave mirror arc — neon */
        neon(c, () => c.arc(ax + 320, 240, 320, Math.PI * 0.68, Math.PI * 1.32), "#9fc3dd", 5);
        /* principal axis */
        neon(c, () => { c.moveTo(40, 240); c.lineTo(600, 240); }, "#5b87a8", 2);
        /* marks P, F, C=2F (f=60px) */
        const Fx = ax - 60, Cx = ax - 120;
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("P", ax, 262);
        c.fillStyle = "#4fd1a5"; c.fillText("F", Fx, 262);
        c.fillStyle = "#ffd166"; c.fillText("C =2F", Cx, 262);
        [ax, Fx, Cx].forEach(x2 => {
          c.strokeStyle = "#5b7893"; c.lineWidth = 2;
          c.beginPath(); c.moveTo(x2, 234); c.lineTo(x2, 246); c.stroke();
        });
        /* object arrow at u positions (px):30→180,20→120,15→90,10→60,5→30 px from P */
        const ux = ax - [180, 120, 90, 60, 30][pos];
        const hgt = 60;
        neon(c, () => { c.moveTo(ux, 240); c.lineTo(ux, 240 - hgt); }, "#ffd166", 4);
        neon(c, () => {
          c.moveTo(ux, 240 - hgt); c.lineTo(ux - 7, 240 - hgt + 12);
          c.moveTo(ux, 240 - hgt); c.lineTo(ux + 7, 240 - hgt + 12);
        }, "#ffd166", 3);
        c.fillStyle = "#ffd166"; c.font = "700 12px Arial,sans-serif";
        c.fillText("object", ux, 240 - hgt - 10);
        /* image arrow: real → inverted between F and C-ish; virtual → upright bigger behind */
        if (pos <= 2) {
          /* real inverted images at approx table positions */
          const imgX = [Fx + 30, Cx, Cx - 60][pos];
          const imgH = [34, 60, 96][pos];
          neon(c, () => { c.moveTo(imgX, 240); c.lineTo(imgX, 240 + imgH); }, "#7fd0ef", 4);
          neon(c, () => {
            c.moveTo(imgX, 240 + imgH); c.lineTo(imgX - 7, 240 + imgH - 12);
            c.moveTo(imgX, 240 + imgH); c.lineTo(imgX + 7, 240 + imgH - 12);
          }, "#7fd0ef", 3);
          c.fillStyle = "#7fd0ef"; c.fillText("image", imgX, 240 + imgH + 18);
        } else if (pos === 4) {
          /* virtual erect enlarged behind mirror */
          const imgX = ax + 70;
          neon(c, () => { c.moveTo(imgX, 240); c.lineTo(imgX, 240 - 100); }, "#7fd0ef", 4);
          neon(c, () => {
            c.moveTo(imgX, 240 - 100); c.lineTo(imgX - 7, 240 - 88);
            c.moveTo(imgX, 240 - 100); c.lineTo(imgX + 7, 240 - 88);
          }, "#7fd0ef", 3);
          c.setLineDash([5, 4]);
          c.strokeStyle = "rgba(127,208,239,.5)"; c.lineWidth = 2;
          c.beginPath(); c.moveTo(ax, 140); c.lineTo(imgX, 140); c.lineTo(imgX, 240); c.stroke();
          c.setLineDash([]);
          c.fillStyle = "#7fd0ef"; c.fillText("virtual image", imgX, 130);
        } else {
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
          c.fillText("no image at F", Fx, 150);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("concave mirror · ray diagram", "अवतल दर्पण · किरण आरेख"), 320, 385);
        return;
      }
      if (mode === "convexmirror") {
        const d = +ranges[0].value;
        /* convex mirror bulging right — neon */
        neon(c, () => c.arc(140, 240, 200, -Math.PI * 0.42, Math.PI * 0.42), "#9fc3dd", 5);
        /* axis */
        neon(c, () => { c.moveTo(40, 240); c.lineTo(600, 240); }, "#5b87a8", 2);
        /* F and C behind (left of pole... pole at x=140+? pole ≈ x=196? place F,C left) */
        c.fillStyle = "#4fd1a5"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("F", 110, 262); c.fillText("C", 60, 262);
        /* road + wide field cone */
        c.strokeStyle = "#2c4a63"; c.lineWidth = 30;
        c.beginPath(); c.moveTo(640, 330); c.lineTo(240, 260); c.stroke();
        /* FOV cone */
        c.fillStyle = "rgba(255,209,102,.14)";
        c.beginPath();
        c.moveTo(196, 240); c.lineTo(620, 90); c.lineTo(620, 380); c.closePath(); c.fill();
        /* multiple cars visible */
        const cars = [[520, 150, "#ef5350"], [470, 300, "#7fd0ef"], [400, 210, "#4fd1a5"]];
        cars.forEach((car, k2) => {
          c.fillStyle = car[2];
          const sc = 1 - (car[0] - 380) / 500;
          c.fillRect(car[0], car[1], 44 * sc + 14, 22 * sc + 8);
        });
        /* small virtual image inside mirror */
        c.fillStyle = "rgba(127,208,239,.85)";
        c.beginPath(); c.ellipse(170, 240, 14, 9, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
        c.fillText("virtual · diminished", 170, 180);
        c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif";
        c.fillText(BI("wide field: " + d + " m road visible",
                      "चौड़ा दृश्य: " + d + " m सड़क दिखती"), 430, 70);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("convex mirror · rear view", "उभय दर्पण · पश्च-दृश्य"), 320, 385);
        return;
      }
      if (mode === "slab") {
        const i = +ranges[0].value;
        const n = 1.5;
        const r = Math.asin(Math.sin(i * Math.PI / 180) / n) * 180 / Math.PI;
        /* slab */
        const sx = 240, sy = 90, sw = 160, sh = 220;
        c.fillStyle = "rgba(127,208,239,.14)"; c.fillRect(sx, sy, sw, sh);
        c.strokeStyle = "#7fd0ef"; c.lineWidth = 3; c.strokeRect(sx, sy, sw, sh);
        /* normals */
        c.strokeStyle = "#5b7893"; c.lineWidth = 1; c.setLineDash([4, 4]);
        c.beginPath(); c.moveTo(sx, sy - 30); c.lineTo(sx, sy + sh + 30); c.stroke();
        c.beginPath(); c.moveTo(sx + sw, sy - 30); c.lineTo(sx + sw, sy + sh + 30); c.stroke();
        c.setLineDash([]);
        /* incident ray to top entry point */
        const px1 = sx, py1 = sy + 60;
        const a1 = (90 - i) * Math.PI / 180; /* from vertical */
        const L = 150;
        const ix = px1 - Math.sin(i * Math.PI / 180) * L;
        const iy = py1 - Math.cos(i * Math.PI / 180) * L;
        neon(c, () => { c.moveTo(ix, iy); c.lineTo(px1, py1); }, "#ffd166", 4);
        /* refracted inside */
        const L2 = 150;
        const rx = px1 + Math.sin(r * Math.PI / 180) * L2;
        const ry = py1 + Math.cos(r * Math.PI / 180) * L2;
        neon(c, () => { c.moveTo(px1, py1); c.lineTo(rx, ry); }, "#7fd0ef", 4);
        /* emergent parallel to incident */
        const ex = rx + Math.sin(i * Math.PI / 180) * 120;
        const ey = ry + Math.cos(i * Math.PI / 180) * 120;
        neon(c, () => { c.moveTo(rx, ry); c.lineTo(ex, ey); }, "#ffd166", 4);
        /* lateral shift bracket */
        c.strokeStyle = "#e53935"; c.lineWidth = 3;
        c.setLineDash([3, 3]);
        c.beginPath(); c.moveTo(px1, py1); c.lineTo(rx + Math.sin(i * Math.PI / 180) * (ry - py1) / Math.cos(i * Math.PI / 180) * 0, py1); c.stroke();
        c.setLineDash([]);
        /* shift indicator: distance between incident line extended and emergent start */
        const extX = rx - Math.sin(i * Math.PI / 180) * (ry - py1) / Math.cos(i * Math.PI / 180);
        c.strokeStyle = "#e53935"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(rx, ry); c.lineTo(extX, ry); c.stroke();
        c.fillStyle = "#e53935"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("d", (rx + extX) / 2, ry - 10);
        /* labels */
        c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif";
        c.fillText("i = " + i + "°", ix + 10, iy + 20);
        c.fillStyle = "#7fd0ef";
        c.fillText("r = " + Number(r.toPrecision(3)) + "°", rx - 30, ry - 12);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("glass slab · lateral shift", "काँच की प्लेट · पार्श्व विस्थापन"), 320, 385);
        return;
      }
      if (mode === "lenses") {
        const kind = +ranges[0].value, u = +ranges[1].value;
        const cx2 = 400; /* lens centre */
        /* axis */
        neon(c, () => { c.moveTo(40, 220); c.lineTo(600, 220); }, "#5b87a8", 2);
        /* F marks (f=80px) */
        const Fx1 = cx2 - 80, Fx2 = cx2 + 80;
        c.fillStyle = "#4fd1a5"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("F", Fx1, 242); c.fillText("F′", Fx2, 242);
        [Fx1, Fx2].forEach(x2 => {
          c.strokeStyle = "#5b7893"; c.lineWidth = 2;
          c.beginPath(); c.moveTo(x2, 214); c.lineTo(x2, 226); c.stroke();
        });
        /* lens shape */
        c.fillStyle = "rgba(127,208,239,.35)";
        c.strokeStyle = "#7fd0ef"; c.lineWidth = 3;
        c.beginPath();
        if (kind === 0) {
          /* biconvex */
          c.moveTo(cx2, 130);
          c.quadraticCurveTo(cx2 + 34, 220, cx2, 310);
          c.quadraticCurveTo(cx2 - 34, 220, cx2, 130);
        } else {
          /* biconcave */
          c.moveTo(cx2 - 22, 130);
          c.quadraticCurveTo(cx2, 220, cx2 - 22, 310);
          c.lineTo(cx2 + 22, 310);
          c.quadraticCurveTo(cx2, 220, cx2 + 22, 130);
          c.closePath();
        }
        c.fill(); c.stroke();
        /* object arrow at u (px = u*4, capped) */
        const ux = cx2 - Math.min(240, u * 4);
        neon(c, () => { c.moveTo(ux, 220); c.lineTo(ux, 150); }, "#ffd166", 4);
        neon(c, () => {
          c.moveTo(ux, 150); c.lineTo(ux - 7, 162);
          c.moveTo(ux, 150); c.lineTo(ux + 7, 162);
        }, "#ffd166", 3);
        c.fillStyle = "#ffd166"; c.font = "700 12px Arial,sans-serif";
        c.fillText("object", ux, 140);
        /* rays: parallel→F, through centre straight */
        c.strokeStyle = "rgba(255,209,102,.7)"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(ux, 150); c.lineTo(cx2, 150); c.stroke();
        c.beginPath(); c.moveTo(cx2, 150); c.lineTo(kind === 0 ? Fx2 - 60 : 600, kind === 0 ? 300 : 110); c.stroke();
        c.beginPath(); c.moveTo(ux, 150); c.lineTo(cx2, 220); c.stroke();
        c.beginPath(); c.moveTo(cx2, 220); c.lineTo(cx2 + (cx2 - ux), 220 + (220 - 150) * -1 * -1); c.stroke();
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(kind === 0
          ? BI("converging (biconvex) lens", "अभिसारी (उभय-उत्तल) लेंस")
          : BI("diverging (biconcave) lens", "अपसारी (उभय-अवतल) लेंस"), 320, 385);
        return;
      }
      if (mode === "reflect") {
        const i = +ranges[0].value;
        const cx2 = 320, my = 300;
        /* mirror */
        c.strokeStyle = "#90a4ae"; c.lineWidth = 6;
        c.beginPath(); c.moveTo(100, my); c.lineTo(540, my); c.stroke();
        c.strokeStyle = "#546e7a"; c.lineWidth = 3;
        for (let x2 = 110; x2 < 540; x2 += 26) {
          c.beginPath(); c.moveTo(x2, my); c.lineTo(x2 - 12, my + 16); c.stroke();
        }
        /* normal */
        c.strokeStyle = "#9fc3dd"; c.setLineDash([7, 7]); c.lineWidth = 2;
        c.beginPath(); c.moveTo(cx2, my); c.lineTo(cx2, 70); c.stroke();
        c.setLineDash([]);
        /* rays: angle from normal, length190 */
        const rad = i * Math.PI / 180;
        const L2 = 200;
        const ix2 = cx2 - Math.sin(rad) * L2, iy2 = my - Math.cos(rad) * L2;
        const rx2 = cx2 + Math.sin(rad) * L2, ry2 = my - Math.cos(rad) * L2;
        neon(c, () => { c.moveTo(ix2, iy2); c.lineTo(cx2, my); }, "#ffd166", 4);
        neon(c, () => { c.moveTo(cx2, my); c.lineTo(rx2, ry2); }, "#4fd1a5", 4);
        /* traveling pulse along incident then reflected */
        const t2 = (pulse * 0.8) % 1;
        let px2, py2;
        if (t2 < 0.5) { const u2 = t2 / 0.5; px2 = ix2 + (cx2 - ix2) * u2; py2 = iy2 + (my - iy2) * u2; }
        else { const u2 = (t2 - 0.5) / 0.5; px2 = cx2 + (rx2 - cx2) * u2; py2 = my + (ry2 - my) * u2; }
        orb(c, px2, py2, 9, t2 < 0.5 ? "#ffd166" : "#4fd1a5");
        /* angle arcs */
        c.strokeStyle = "#ffd166"; c.lineWidth = 2;
        c.beginPath(); c.arc(cx2, my, 60, -Math.PI / 2 - rad, -Math.PI / 2); c.stroke();
        c.strokeStyle = "#4fd1a5";
        c.beginPath(); c.arc(cx2, my, 60, -Math.PI / 2, -Math.PI / 2 + rad); c.stroke();
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("i = " + i + "°", cx2 - 85, my - 75);
        c.fillText("r = " + i + "°", cx2 + 85, my - 75);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("yellow: incident · green: reflected", "पीला: आपतित · हरा: परावर्तित"), 320, 385);
      } else if (mode === "snell") {
        const i = +ranges[0].value;
        const n = omKind === "glass" ? 1.5 : 1.33;
        const r = Math.asin(Math.sin(i * Math.PI / 180) / n) * 180 / Math.PI;
        const my = 210, cx2 = 320;
        /* media */
        c.fillStyle = "rgba(127,208,239,.12)"; c.fillRect(0, 0, LW, my);
        c.fillStyle = omKind === "glass" ? "rgba(144,202,249,.3)" : "rgba(30,136,229,.35)";
        c.fillRect(0, my, LW, LH - my);
        c.strokeStyle = "#eaf6ff"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(0, my); c.lineTo(LW, my); c.stroke();
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("air", "वायु"), 60, 40);
        c.fillText(omKind === "glass" ? BI("glass", "काँच") : BI("water", "जल"), 60, my + 40);
        /* normal */
        c.strokeStyle = "#9fc3dd"; c.setLineDash([7, 7]); c.lineWidth = 2;
        c.beginPath(); c.moveTo(cx2, 40); c.lineTo(cx2, 370); c.stroke();
        c.setLineDash([]);
        /* rays */
        const radI = i * Math.PI / 180, radR = r * Math.PI / 180;
        const L2 = 180;
        const ix2 = cx2 - Math.sin(radI) * L2, iy2 = my - Math.cos(radI) * L2;
        const rx2 = cx2 + Math.sin(radR) * L2, ry2 = my + Math.cos(radR) * L2;
        neon(c, () => { c.moveTo(ix2, iy2); c.lineTo(cx2, my); }, "#ffd166", 4);
        neon(c, () => { c.moveTo(cx2, my); c.lineTo(rx2, ry2); }, "#4fd1a5", 4);
        /* pulse */
        const t2 = (pulse * 0.8) % 1;
        let px2, py2;
        if (t2 < 0.5) { const u2 = t2 / 0.5; px2 = ix2 + (cx2 - ix2) * u2; py2 = iy2 + (my - iy2) * u2; }
        else { const u2 = (t2 - 0.5) / 0.5; px2 = cx2 + (rx2 - cx2) * u2; py2 = my + (ry2 - my) * u2; }
        orb(c, px2, py2, 9, t2 < 0.5 ? "#ffd166" : "#4fd1a5");
        c.fillStyle = "#eaf6ff"; c.font = "700 13px Arial,sans-serif";
        c.fillText("i = " + i + "°", cx2 - 80, my - 30);
        c.fillText("r = " + r.toFixed(1) + "°", cx2 + 80, my + 55);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("n = " + n.toFixed(2), 320, 385);
      } else if (mode === "lensf") {
        const u = +ranges[0].value, f = +ranges[1].value;
        const invV = 1 / f - 1 / u;
        const v = invV === 0 ? Infinity : 1 / invV;
        const ax = 200; /* lens centre */
        /* principal axis */
        c.strokeStyle = "#41607c"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(40, ax); c.lineTo(600, ax); c.stroke();
        /* converging lens — neon */
        neon(c, () => c.ellipse(ax, ax, 18, 90, 0, -Math.PI / 2, Math.PI / 2), "#7fd0ef", 5);
        neon(c, () => c.ellipse(ax, ax, 18, 90, 0, Math.PI / 2, (3 * Math.PI) / 2), "#7fd0ef", 5);
        /* foci */
        const px = 14; /* px per cm */
        const fx2 = f * px;
        [ax - fx2, ax + fx2].forEach(x2 => orb(c, x2, ax, 6, "#ffd166", false));
        c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("F", ax + fx2, ax + 24);
        c.fillText("F′", ax - fx2, ax + 24);
        /* object arrow at u left */
        const ox2 = ax - u * px;
        neon(c, () => { c.moveTo(ox2, ax); c.lineTo(ox2, ax - 60); }, "#4fd1a5", 4);
        c.fillStyle = "#4fd1a5"; c.shadowColor = "#4fd1a5"; c.shadowBlur = 9;
        c.beginPath(); c.moveTo(ox2, ax - 68); c.lineTo(ox2 - 8, ax - 50); c.lineTo(ox2 + 8, ax - 50);
        c.closePath(); c.fill();
        c.shadowBlur = 0;
        c.fillStyle = "#4fd1a5"; c.font = "700 13px Arial,sans-serif";
        c.fillText("O", ox2, ax + 24);
        /* image */
        if (isFinite(v)) {
          const virtual = v < 0;
          const ix2 = ax + (virtual ? -Math.abs(v) : Math.abs(v)) * px * (virtual ? 1 : 1);
          /* real image: right side (v>0 with our1/v=1/f-1/u convention when u>f) */
          const imgX = virtual ? ax + Math.abs(v) * px : ax + Math.abs(v) * px;
          const h = 60 * (Math.abs(v) / u);
          const icol = virtual ? "#ff8a5c" : "#ef5350";
          neon(c, () => { c.moveTo(imgX, ax); c.lineTo(imgX, ax + h); }, icol, 4);
          c.fillStyle = icol; c.shadowColor = icol; c.shadowBlur = 9;
          c.beginPath(); c.moveTo(imgX, ax + h + 8); c.lineTo(imgX - 8, ax + h - 10); c.lineTo(imgX + 8, ax + h - 10);
          c.closePath(); c.fill();
          c.shadowBlur = 0;
          c.font = "700 13px Arial,sans-serif";
          c.fillText(virtual ? "I (virtual)" : "I", imgX, ax + h + 34);
        }
        /* light rays: parallel→focus, through centre straight */
        c.strokeStyle = "rgba(255,209,102,.7)"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(ox2, ax - 60); c.lineTo(ax, ax - 60); c.stroke();
        c.beginPath(); c.moveTo(ax, ax - 60); c.lineTo(ax + fx2, ax); c.stroke();
        c.beginPath(); c.moveTo(ox2, ax - 60); c.lineTo(ax + (isFinite(v) && v > 0 ? Math.abs(v) * px : fx2 * 2), ax + (isFinite(v) && v > 0 ? 60 * (v / u) : 60));
        c.stroke();
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("u = " + u + " cm · f = " + f + " cm", 320, 385);
      } else {
        const f = +ranges[0].value;
        /* lens pair if contact */
        const drawLens = (x2, col) => {
          neon(c, () => c.ellipse(x2, 200, 16, 80, 0, -Math.PI / 2, Math.PI / 2), col, 5);
          neon(c, () => c.ellipse(x2, 200, 16, 80, 0, Math.PI / 2, (3 * Math.PI) / 2), col, 5);
        };
        c.strokeStyle = "#41607c"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(40, 200); c.lineTo(600, 200); c.stroke();
        drawLens(300, "#7fd0ef");
        if (opKind === "contact") drawLens(322, "#ffd166");
        /* rays converging — tighter as P grows */
        let P = 100 / f;
        if (opKind === "contact") P += 5;
        const focusPx = Math.min(260, 10000 / P / 2);
        c.strokeStyle = "rgba(255,209,102,.8)"; c.lineWidth = 2.5;
        for (let k = -2; k <= 2; k++) {
          c.beginPath();
          c.moveTo(60, 200 + k * 34);
          c.lineTo(310, 200 + k * 34);
          c.lineTo(310 + focusPx, 200);
          c.stroke();
        }
        orb(c, 310 + focusPx, 200, 8, "#ffd166");
        c.fillStyle = "#eaf6ff"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("P = " + P.toFixed(2) + " D", 320, 60);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("f = " + f + " cm" + (opKind === "contact" ? " + contact lens" : ""), 320, 385);
      }
    }
    omSegs.forEach(s2 => s2.addEventListener("click", () => {
      omKind = s2.dataset.om;
      omSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    opSegs.forEach(s2 => s2.addEventListener("click", () => {
      opKind = s2.dataset.op;
      opSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    ranges.forEach(r2 => r2.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Circuit labs — batch 19: resistivity, series, parallel, Joule.
     ============================================================ */
  function circuitLab(mode, body) {
    const hint = mode === "power"
      ? BI("Voltage times current — and the meter counts the units.",
           "वोल्टता × धारा — और मीटर यूनिट गिनता।")
      : mode === "symbols"
      ? BI("Learn the signs — then read any circuit diagram.",
           "चिह्न सीखें — फिर कोई भी परिपथ आरेख पढ़ें।")
      : mode === "resistivity"
      ? BI("Same wire, longer or another metal — R grows with ρL.",
           "वही तार, लम्बा या भिन्न धातु — R ρL के साथ बढ़ता।")
      : mode === "series"
        ? BI("Resistances add in series — one path for the current.",
             "श्रेणी में प्रतिरोध जुड़ते — धारा के लिए एक मार्ग।")
        : mode === "parallel"
          ? BI("Parallel paths share the current — equivalent drops below the smaller.",
               "समांतर मार्ग धारा बाँटते — तुल्य छोटे से भी कम।")
          : BI("Current squared times R times t — heat in the resistor.",
               "धातु वर्ग × R × t — प्रतिरोध में ऊष्मा।");
    let controls = "";
    if (mode === "power") controls =
      '<label class="sim-ctl"><span>' + BI("Voltage V", "वोल्टता V") + '</span>' +
      '<input type="range" min="2" max="240" step="1" value="230"><output>230 V</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Current I", "धारा I") + '</span>' +
      '<input type="range" min="1" max="20" step="1" value="5"><output>5 A</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Time t (h)", "समय t (घं)") + '</span>' +
      '<input type="range" min="1" max="24" step="1" value="5"><output>5 h</output></label>';
    if (mode === "symbols") controls =
      '<label class="sim-ctl"><span>' + BI("Component", "घटक") + '</span>' +
      '<input type="range" min="0" max="6" step="1" value="0"><output>Cell</output></label>';
    if (mode === "resistivity") controls =
      '<label class="sim-ctl"><span>' + BI("Length (m)", "लंबाई (m)") + '</span>' +
      '<input type="range" min="1" max="10" step="1" value="5"><output>5</output></label>' +
      '<div class="sim-seg" role="group" aria-label="Material · धातु">' +
      '<button type="button" data-rc="nichrome" aria-pressed="true">Nichrome</button>' +
      '<button type="button" data-rc="copper" aria-pressed="false">Copper</button></div>';
    if (mode === "series" || mode === "parallel") controls =
      '<label class="sim-ctl"><span>R₁ (Ω)</span>' +
      '<input type="range" min="1" max="10" step="1" value="2"><output>2</output></label>' +
      '<label class="sim-ctl"><span>R₂ (Ω)</span>' +
      '<input type="range" min="1" max="10" step="1" value="3"><output>3</output></label>';
    if (mode === "joule") controls =
      '<label class="sim-ctl"><span>' + BI("Current (A)", "धारा (A)") + '</span>' +
      '<input type="range" min="1" max="5" step="1" value="2"><output>2</output></label>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Circuit lab · परिपथ प्रयोग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const rcSegs = [...body.querySelectorAll("[data-rc]")];
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r2 => r2.nextElementSibling);
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let rcKind = "nichrome";
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "power") {
        const V = +ranges[0].value, I = +ranges[1].value, t = +ranges[2].value;
        outs[0].textContent = V + " V"; outs[1].textContent = I + " A"; outs[2].textContent = t + " h";
        const P = V * I;
        const E = P * t / 1000;
        reads[0].textContent = P >= 1000 ? Number((P / 1000).toPrecision(3)) + " kW"
                                         : P + " W";
        reads[1].textContent = Number(E.toPrecision(3)) + " kWh";
        labA.textContent = BI("Power P", "शक्ति P");
        labB.textContent = BI("Energy used", "उपयोगिता ऊर्जा");
        eq.textContent = "P = VI = " + V + " × " + I + " = " + P + " W · E = Pt = " +
          Number(E.toPrecision(3)) + " kWh";
        chip.textContent = BI("1 kWh =1 unit — that is what the bill counts",
                              "1 kWh =1 यूनिट — बिल में यही गिना जाता");
        return;
      }
      if (mode === "symbols") {
        const NAMES = ["Cell", "Switch (open)", "Bulb", "Resistor", "Ammeter", "Fuse", "Earth"];
        const NAMES_HI = ["सेल", "स्विच (खुला)", "बल्ब", "प्रतिरोधक", "ऐमीटर", "फ़्यूज़", "अर्थ"];
        const USE = ["two cells — the source", "breaks or makes the path",
                     "converts to light", "resists current — zigzag",
                     "measures amperes — in series", "thin wire melts on overload",
                     "safety path to ground"];
        const USE_HI = ["दो सेल — स्रोत", "मार्ग तोड़ता या जोड़ता",
                        "प्रकाश बनाता", "धारा रोकता — तरंगदैर्ध्य",
                        "ऐम्पियर मापता — श्रेणी में", "अधिभार पर पतला तार पिघलता",
                        "ज़मीन तक सुरक्षा मार्ग"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(NAMES[k], NAMES_HI[k]);
        reads[0].textContent = BI(USE[k], USE_HI[k]);
        reads[1].textContent = k === 5 ? BI("live wire — first to protect",
                                            "लाइव तार — पहले सुरक्षित")
          : k === 6 ? BI("three-pin: live, neutral, earth", "तीन-पिन: लाइव, न्यूट्रल, अर्थ")
                    : BI("standard circuit symbol", "मानक परिपथ चिह्न");
        labA.textContent = BI("Symbol", "चिह्न");
        labB.textContent = BI("Use / note", "उपयोग / टिप्पणी");
        eq.textContent = k === 5 ? "fuse in series · melts → circuit breaks"
          : k === 6 ? "earthing: metal body → ground — prevents shock"
          : "draw it like this in every diagram";
        chip.textContent = k >= 5 ? BI("domestic safety: fuse · earthing · colour codes",
                                       "घरेलू सुरक्षा: फ़्यूज़ · अर्थ · रंग कोड")
                                  : BI("symbols are the alphabet of diagrams",
                                      "चिह्न हैं आरेखों की वर्णमाला");
        return;
      }
      if (mode === "resistivity") {
        const L = +ranges[0].value;
        outs[0].textContent = L;
        const rho = rcKind === "nichrome" ? 100 : 1.7;         /* ×10⁻⁸ Ω·m */
        const R = (rho * 1e-8 * L) / 1e-6;                      /* A =1 mm² */
        reads[0].textContent = R.toFixed(2) + " Ω";
        reads[1].textContent = rho + " ×10⁻⁸ Ω·m";
        labA.textContent = BI("Resistance", "प्रतिरोध");
        labB.textContent = BI("Resistivity ρ", "प्रतिरोधकता ρ");
        eq.textContent = "R = ρL/A · A =1 mm²";
        chip.textContent = rcKind === "nichrome"
          ? BI("alloy — high ρ, heats well", "मिश्रधातु — उच्च ρ, अच्छा ताप")
          : BI("pure metal — low ρ, easy current", "शुद्ध धातु — निम्न आसान धारा");
      } else if (mode === "series") {
        const r1 = +ranges[0].value, r2 = +ranges[1].value;
        outs[0].textContent = r1; outs[1].textContent = r2;
        const req = r1 + r2, i = 6 / req;
        reads[0].textContent = req + " Ω";
        reads[1].textContent = i.toFixed(2) + " A";
        labA.textContent = BI("R_eq (series)", "R_eq (श्रेणी)");
        labB.textContent = BI("Current (6 V)", "धारा (6 V)");
        eq.textContent = "R_eq = R₁ + R₂ = " + r1 + " + " + r2 + " = " + req + " Ω";
        chip.textContent = BI("one path — same current through both", "एक मार्ग — दोनों से समान धारा");
      } else if (mode === "parallel") {
        const r1 = +ranges[0].value, r2 = +ranges[1].value;
        outs[0].textContent = r1; outs[1].textContent = r2;
        const req = (r1 * r2) / (r1 + r2), i = 6 / req;
        reads[0].textContent = req.toFixed(2) + " Ω";
        reads[1].textContent = i.toFixed(2) + " A";
        labA.textContent = BI("R_eq (parallel)", "R_eq (समांतर)");
        labB.textContent = BI("Total current (6 V)", "कुल धारा (6 V)");
        eq.textContent = "1/R_eq = 1/" + r1 + " + 1/" + r2 + " → " + req.toFixed(2) + " Ω";
        chip.textContent = BI("equivalent smaller than either branch", "तुल्य किसी शाखा से छोटा");
      } else {
        const i = +ranges[0].value;
        outs[0].textContent = i;
        const H = i * i * 5 * 10; /* R=5Ω, t=10s */
        reads[0].textContent = H + " J";
        reads[1].textContent = "I²Rt = " + i + "²×5×10";
        labA.textContent = BI("Heat energy", "ऊष्मा ऊर्जा");
        labB.textContent = BI("Formula", "सूत्र");
        eq.textContent = "H = I²Rt · R =5 Ω · t =10 s";
        chip.textContent = i >= 4 ? BI("high current — resistor glows hot", "उच्च धारा — प्रतिरोध गर्म")
                                  : BI("heat rises with I²", "ऊष्मा I² के साथ बढ़ती");
      }
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "power") {
        const V = +ranges[0].value, I = +ranges[1].value, t = +ranges[2].value;
        const P = V * I;
        /* bulb with brightness ∝ P (cap visual) */
        const glow = Math.min(1, P / 2400);
        c.fillStyle = "rgba(255,209,102," + (0.15 + glow * 0.6) + ")";
        c.beginPath(); c.arc(240, 200, 70 + glow * 20, 0, Math.PI * 2); c.fill();
        neon(c, () => c.arc(240, 200, 55, 0, Math.PI * 2), "#ffd166", 5);
        /* filament */
        neon(c, () => {
          c.moveTo(240, 255); c.lineTo(240, 230);
          for (let fx = 0; fx < 4; fx++) {
            c.lineTo(226 + (fx % 2) * 28, 222 - fx * 0);
          }
          c.moveTo(240, 175); c.lineTo(240, 145);
        }, "#eaf6ff", 3);
        /* big P */
        c.fillStyle = "#ffd166"; c.font = "700 44px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(P >= 1000 ? Number((P / 1000).toPrecision(3)) + " kW" : P + " W", 450, 170);
        /* energy meter */
        c.save(); c.shadowColor = "rgba(91,135,168,.8)"; c.shadowBlur = 12;
        c.strokeStyle = "#5b87a8"; c.lineWidth = 4;
        c.strokeRect(390, 220, 180, 110); c.restore();
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif";
        c.fillText(Number((P * t / 1000).toPrecision(3)) + " kWh", 480, 275);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("energy meter (units)", "ऊर्जा मीटर (यूनिट)"), 480, 305);
        c.fillText(BI("P = VI · brightness tracks power", "P = VI · चमक शक्ति के अनुसार"), 320, 385);
        return;
      }
      if (mode === "symbols") {
        const k = +ranges[0].value;
        const cx2 = 320, cy2 = 210;
        c.strokeStyle = "#9fc3dd"; c.lineWidth = 5;
        c.shadowColor = "rgba(159,195,221,.85)"; c.shadowBlur = 10;
        c.fillStyle = "#9fc3dd";
        c.textAlign = "center"; c.font = "700 16px Arial,sans-serif";
        if (k === 0) {
          /* cell: long + short line */
          c.beginPath(); c.moveTo(cx2 - 50, cy2 - 60); c.lineTo(cx2 - 50, cy2 + 60); c.stroke();
          c.lineWidth = 12;
          c.beginPath(); c.moveTo(cx2 - 20, cy2 - 30); c.lineTo(cx2 - 20, cy2 + 30); c.stroke();
          c.lineWidth = 5;
          c.beginPath(); c.moveTo(cx2 - 90, cy2); c.lineTo(cx2 - 50, cy2); c.stroke();
          c.beginPath(); c.moveTo(cx2 - 20, cy2); c.lineTo(cx2 + 40, cy2); c.stroke();
          c.fillText("+", cx2 - 66, cy2 - 40);
        } else if (k === 1) {
          /* switch open */
          c.beginPath(); c.moveTo(cx2 - 90, cy2); c.lineTo(cx2 - 30, cy2); c.stroke();
          c.beginPath(); c.arc(cx2 - 30, cy2, 6, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(cx2 + 40, cy2, 6, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.moveTo(cx2 - 26, cy2 - 4); c.lineTo(cx2 + 55, cy2 - 50); c.stroke();
          c.beginPath(); c.moveTo(cx2 + 40, cy2); c.lineTo(cx2 + 90, cy2); c.stroke();
        } else if (k === 2) {
          /* bulb: circle X */
          c.beginPath(); c.arc(cx2, cy2, 55, 0, Math.PI * 2); c.stroke();
          c.beginPath(); c.moveTo(cx2 - 39, cy2 - 39); c.lineTo(cx2 + 39, cy2 + 39); c.stroke();
          c.beginPath(); c.moveTo(cx2 + 39, cy2 - 39); c.lineTo(cx2 - 39, cy2 + 39); c.stroke();
          c.beginPath(); c.moveTo(cx2 - 90, cy2); c.lineTo(cx2 - 55, cy2); c.stroke();
          c.beginPath(); c.moveTo(cx2 + 55, cy2); c.lineTo(cx2 + 90, cy2); c.stroke();
        } else if (k === 3) {
          /* resistor: zigzag */
          c.beginPath(); c.moveTo(cx2 - 100, cy2); c.lineTo(cx2 - 70, cy2); c.stroke();
          c.beginPath(); c.moveTo(cx2 - 70, cy2);
          for (let z = 0; z < 6; z++) {
            c.lineTo(cx2 - 55 + z * 20, cy2 + (z % 2 ? -26 : 26));
          }
          c.lineTo(cx2 + 70, cy2); c.lineTo(cx2 + 100, cy2); c.stroke();
        } else if (k === 4) {
          /* ammeter: circle A */
          c.beginPath(); c.arc(cx2, cy2, 55, 0, Math.PI * 2); c.stroke();
          c.fillStyle = "#ffd166"; c.font = "700 40px Arial,sans-serif";
          c.fillText("A", cx2, cy2 + 14);
          c.fillStyle = "#9fc3dd";
          c.beginPath(); c.moveTo(cx2 - 90, cy2); c.lineTo(cx2 - 55, cy2); c.stroke();
          c.beginPath(); c.moveTo(cx2 + 55, cy2); c.lineTo(cx2 + 90, cy2); c.stroke();
        } else if (k === 5) {
          /* fuse: rectangle with line */
          c.strokeRect(cx2 - 60, cy2 - 22, 120, 44);
          c.beginPath(); c.moveTo(cx2 - 100, cy2); c.lineTo(cx2 - 60, cy2); c.stroke();
          c.beginPath(); c.moveTo(cx2 + 60, cy2); c.lineTo(cx2 + 100, cy2); c.stroke();
          c.beginPath(); c.moveTo(cx2 - 60, cy2); c.lineTo(cx2 + 60, cy2); c.stroke();
        } else {
          /* earth: three lines */
          c.beginPath(); c.moveTo(cx2 - 70, cy2 - 40); c.lineTo(cx2 + 70, cy2 - 40); c.stroke();
          c.beginPath(); c.moveTo(cx2 - 45, cy2 - 10); c.lineTo(cx2 + 45, cy2 - 10); c.stroke();
          c.beginPath(); c.moveTo(cx2 - 20, cy2 + 20); c.lineTo(cx2 + 20, cy2 + 20); c.stroke();
          c.beginPath(); c.moveTo(cx2, cy2 - 80); c.lineTo(cx2, cy2 - 40); c.stroke();
        }
        c.shadowBlur = 0;
        const LABELS = ["cell", "switch", "bulb", "resistor", "ammeter", "fuse", "earth"];
        c.fillStyle = "#ffd166"; c.font = "700 20px Arial,sans-serif";
        c.fillText(LABELS[k], cx2, 330);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(k >= 5
          ? BI("domestic safety symbols", "घरेलू सुरक्षा चिह्न")
          : BI("standard circuit symbol", "मानक परिपथ चिह्न"), 320, 385);
        return;
      }
      /* battery */
      neon(c, () => { c.moveTo(100, 300); c.lineTo(100, 200); }, "#eaf6ff", 3);
      neon(c, () => { c.moveTo(85, 240); c.lineTo(115, 240); }, "#eaf6ff", 5);
      neon(c, () => { c.moveTo(92, 255); c.lineTo(108, 255); }, "#eaf6ff", 2);
      c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
      c.fillText("6 V", 100, 285);
      if (mode === "series") {
        const r1 = +ranges[0].value, r2 = +ranges[1].value;
        neon(c, () => {
          c.moveTo(100, 200); c.lineTo(200, 200);
          c.lineTo(200, 150); c.lineTo(440, 150);
          c.lineTo(440, 200); c.lineTo(540, 200); c.lineTo(540, 300); c.lineTo(100, 300);
        }, "#5b87a8", 3);
        /* zigzag resistors in one row */
        const drawZig = (x0, val, lab) => {
          neon(c, () => {
            c.moveTo(x0, 150);
            for (let k = 0; k < 6; k++) c.lineTo(x0 + 15 + k * 20, k % 2 ? 132 : 168);
            c.lineTo(x0 + 150, 150);
          }, "#ffd166", 3);
          c.fillStyle = "#eaf6ff"; c.font = "700 14px Arial,sans-serif";
          c.fillText(lab + " = " + val + " Ω", x0 + 75, 115);
        };
        drawZig(210, r1, "R₁");
        drawZig(370 - 160, r2, "R₂");
        /* current dots moving around single loop */
        const t2 = (pulse * 0.6) % 1;
        const per = 2 * (440 + 150) + 2 * 100;
        /* simple: dots along top wire */
        for (let d = 0; d < 4; d++) {
          const u2 = (t2 + d / 4) % 1;
          const x2 = 100 + u2 * 440;
          orb(c, Math.min(540, x2), 200, 6, "#4fd1a5", false);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("single loop — one current", "एक लूप — एक धारा"), 320, 385);
      } else if (mode === "parallel") {
        const r1 = +ranges[0].value, r2 = +ranges[1].value;
        neon(c, () => {
          c.moveTo(100, 200); c.lineTo(240, 200);
          c.moveTo(240, 140); c.lineTo(520, 140);
          c.moveTo(240, 260); c.lineTo(520, 260);
          c.moveTo(240, 140); c.lineTo(240, 260);
          c.moveTo(520, 140); c.lineTo(520, 260);
          c.moveTo(520, 200); c.lineTo(540, 200); c.lineTo(540, 300); c.lineTo(100, 300);
        }, "#5b87a8", 3);
        const branch = (y2, val, lab) => {
          neon(c, () => {
            c.moveTo(300, y2);
            for (let k = 0; k < 5; k++) c.lineTo(315 + k * 20, y2 + (k % 2 ? -14 : 14));
            c.lineTo(420, y2);
          }, "#ffd166", 3);
          c.fillStyle = "#eaf6ff"; c.font = "700 13px Arial,sans-serif";
          c.fillText(lab + " = " + val + " Ω", 360, y2 + (y2 < 200 ? -24 : 38));
        };
        branch(140, r1, "R₁");
        branch(260, r2, "R₂");
        /* current splits */
        const t2 = (pulse * 0.7) % 1;
        orb(c, 240 + t2 * 280, 140, 6, "#4fd1a5", false);
        orb(c, 240 + t2 * 280, 260, 6, "#4fd1a5", false);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("two paths — current shares", "दो मार्ग — धारा बँटती"), 320, 385);
      } else if (mode === "resistivity") {
        const L = +ranges[0].value;
        const rho = rcKind === "nichrome" ? 100 : 1.7;
        /* wire whose length scales with L */
        const w = 80 + L * 44;
        c.strokeStyle = rcKind === "nichrome" ? "#90a4ae" : "#d4af37";
        c.lineWidth = 10;
        c.beginPath(); c.moveTo(320 - w / 2, 200); c.lineTo(320 + w / 2, 200); c.stroke();
        /* terminals */
        c.fillStyle = "#eaf6ff"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("L = " + L + " m", 320, 160);
        c.fillText(rho + " ×10⁻⁸ Ω·m", 320, 250);
        /* heat glow for nichrome long wires */
        const R = (rho * 1e-8 * L) / 1e-6;
        if (rcKind === "nichrome" && L >= 7) {
          c.fillStyle = "rgba(255,138,92," + (0.2 + (L - 7) * 0.2) + ")";
          c.beginPath(); c.ellipse(320, 200, w / 2 + 14, 26, 0, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif";
        c.fillText("R = " + R.toFixed(2) + " Ω", 320, 320);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(rcKind, 320, 385);
      } else {
        const i = +ranges[0].value;
        /* resistor heating with I² */
        const heat = Math.min(1, (i * i) / 25);
        c.strokeStyle = "#41607c"; c.lineWidth = 3;
        c.beginPath();
        c.moveTo(100, 200); c.lineTo(220, 200);
        c.moveTo(420, 200); c.lineTo(540, 200); c.lineTo(540, 300); c.lineTo(100, 300);
        c.stroke();
        /* glowing resistor */
        c.strokeStyle = `rgb(${Math.round(255)},${Math.round(160 - heat * 80)},${Math.round(90 - heat * 60)})`;
        c.lineWidth = 12;
        c.beginPath(); c.moveTo(220, 200);
        for (let k = 0; k < 6; k++) c.lineTo(240 + k * 30, k % 2 ? 175 : 225);
        c.lineTo(420, 200);
        c.stroke();
        /* heat rays scaled by I² */
        c.fillStyle = "rgba(255,138,92," + (0.3 + heat * 0.6) + ")";
        c.font = "700 22px Arial,sans-serif"; c.textAlign = "center";
        const rays = Math.round(heat * 6);
        for (let k = 0; k < rays; k++) {
          c.fillText("~", 250 + k * 30, 150 - Math.sin(pulse * 4 + k) * 8);
        }
        const H = i * i * 5 * 10;
        c.fillStyle = "#eaf6ff"; c.font = "700 16px Arial,sans-serif";
        c.fillText("I = " + i + " A → H = " + H + " J", 320, 300);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("heat grows with I²", "ऊष्मा I² के साथ"), 320, 385);
      }
    }
    rcSegs.forEach(s2 => s2.addEventListener("click", () => {
      rcKind = s2.dataset.rc;
      rcSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    ranges.forEach(r2 => r2.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Genetics labs — batch 17: Punnett mono/di + sex determination.
     ============================================================ */
  function genLab(mode, body) {
    const hint = mode === "mono"
      ? BI("Pick the parents — read the F2 ratio off the grid.",
          "माता-पिता चुनें — जाल से F2 अनुपात पढ़ें।")
      : mode === "di"
        ? BI("Two traits at once —9 :3 :3 :1, or a test cross1 :1 :1 :1.",
             "दो लक्षण —9 :3 :3 :1, या परीक्षण संकरण1 :1 :1 :1।")
        : BI("The father's gamete decides — watch the branches.",
             "पिता का गुणक तय करता — शाखाएँ देखें।");
    let controls = "";
    if (mode === "mono") controls =
      '<div class="sim-seg" role="group" aria-label="Cross · संकरण">' +
      '<button type="button" data-gp="self" aria-pressed="true">Tt × Tt</button>' +
      '<button type="button" data-gp="test" aria-pressed="false">TT × tt</button></div>';
    if (mode === "di") controls =
      '<div class="sim-seg" role="group" aria-label="Cross · संकरण">' +
      '<button type="button" data-gd="di" aria-pressed="true">RrYy × RrYy</button>' +
      '<button type="button" data-gd="test" aria-pressed="false">RRyy × rrYy</button></div>';
    if (mode === "sexdet") controls =
      '<div class="sim-seg" role="group" aria-label="Organism · जीव">' +
      '<button type="button" data-gs="human" aria-pressed="true">' + BI("Human", "मनुष्य") + '</button>' +
      '<button type="button" data-gs="bird" aria-pressed="false">' + BI("Bird", "पक्षी") + '</button></div>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Genetics lab · आनुवंशिकी प्रयोग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const gpSegs = [...body.querySelectorAll("[data-gp]")];
    const gdSegs = [...body.querySelectorAll("[data-gd]")];
    const gsSegs = [...body.querySelectorAll("[data-gs]")];
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let gpKind = "self", gdKind = "di", gsKind = "human";
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "mono") {
        const self = gpKind === "self";
        reads[0].textContent = self ? "3 : 1" : "4 : 0";
        reads[1].textContent = self ? BI("75% tall", "75% लम्बे") : BI("100% tall", "100% लम्बे");
        labA.textContent = BI("Phenotype ratio", "भेनोटाइप अनुपात");
        labB.textContent = BI("Dominant", "प्रभावी");
        eq.textContent = self ? "Tt × Tt → TT Tt Tt tt (1 :2 :1)"
                              : "TT × tt → all Tt (F1)";
        chip.textContent = self ? BI("segregation returns dwarf in¼ F2", "पृथक्करण F2 में¼ बौना लाता")
                                : BI("F1 all hybrid — dwarf hidden", "F1 सभी संकर — बौनापन छिपा");
      } else if (mode === "di") {
        const di = gdKind === "di";
        reads[0].textContent = di ? "9 : 3 : 3 : 1" : "1 : 1 : 1 : 1";
        reads[1].textContent = di ? BI("4 phenotypes", "4 भेनोटाइप") : BI("1 :1 :1 :1", "1 :1 :1 :1");
        labA.textContent = BI("Phenotype ratio", "भेनोटाइप अनुपात");
        labB.textContent = BI("Classes", "वर्ग");
        eq.textContent = di ? "RrYy × RrYy →9 :3 :3 :1 (independent assortment)"
                            : "RRyy × rrYy →1 :1 :1 :1 (test cross)";
        chip.textContent = di ? BI("two genes assort independently", "दो जीन स्वतंत्र रूप से बँटते")
                              : BI("test cross reveals the hidden genotype", "परीक्षण संकरण छिपा जीनप्ररूप दिखाता");
      } else {
        const human = gsKind === "human";
        reads[0].textContent = human ? "50% XX" : "50% ZZ";
        reads[1].textContent = human ? "50% XY" : "50% ZW";
        labA.textContent = human ? BI("Girls (XX)", "लड़कियाँ (XX)") : BI("Males (ZZ)", "नर (ZZ)");
        labB.textContent = human ? BI("Boys (XY)", "लड़के (XY)") : BI("Females (ZW)", "मादा (ZW)");
        eq.textContent = human ? "XX × XY → eggs X · sperm X or Y"
                               : "ZZ × ZW → eggs Z or W · sperm Z";
        chip.textContent = human ? BI("the sperm's second letter decides", "शुक्राणु का दूसरा अक्षर तय करता")
                                 : BI("birds: ZW mother decides", "पक्षी: ZW माता तय करती");
      }
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "mono") {
        const self = gpKind === "self";
        const rows = self ? ["T", "t"] : ["T", "t"];
        const cols = self ? ["T", "t"] : ["T", "t"];
        const cells = self ? [["TT", "Tt"], ["Tt", "tt"]] : [["Tt", "Tt"], ["Tt", "Tt"]];
        const gx0 = 220, gy0 = 90, cs = 90;
        c.strokeStyle = "#41607c"; c.lineWidth = 2.5;
        c.fillStyle = "#9fc3dd"; c.font = "700 16px Arial,sans-serif"; c.textAlign = "center";
        rows.forEach((r2, i) => c.fillText(r2, gx0 - 40, gy0 + cs * i + cs / 2 + 6));
        cols.forEach((cl, j) => c.fillText(cl, gx0 + cs * j + cs / 2, gy0 - 20));
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("gametes", "गुणक"), gx0 - 40, gy0 - 20);
        c.shadowColor = "rgba(127,208,239,.55)";
        c.shadowBlur = 7;
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
          const x2 = gx0 + j * cs, y2 = gy0 + i * cs;
          const g = cells[i][j];
          const dominant = g.includes("T") && (g === "TT" || g === "Tt");
          c.fillStyle = g === "TT" ? "rgba(79,209,165,.35)" : g === "Tt" ? "rgba(127,208,239,.3)" : "rgba(239,83,80,.3)";
          c.fillRect(x2 + 3, y2 + 3, cs - 6, cs - 6);
          c.strokeStyle = "#5b87a8"; c.strokeRect(x2 + 3, y2 + 3, cs - 6, cs - 6);
          c.fillStyle = "#eaf6ff"; c.font = "700 22px Arial,sans-serif";
          c.fillText(g, x2 + cs / 2, y2 + cs / 2 + 8);
        }
        c.shadowBlur = 0;
        c.fillStyle = "#9fc3dd"; c.font = "600 13px Arial,sans-serif";
        c.fillText(self ? BI("F2 from F1 selfing", "F1 स्व-संकरण से F2") : BI("pure lines cross", "शुद्ध लाइन संकरण"), 320, 310);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(self ? "Tt × Tt" : "TT × tt", 320, 385);
      } else if (mode === "di") {
        const di = gdKind === "di";
        /*4×4 grid, highlighted cycling cell */
        const heads1 = di ? ["RY", "Ry", "rY", "ry"] : ["Ry", "ry"];
        const heads2 = di ? ["RY", "Ry", "rY", "ry"] : ["RY", "rY"];
        const n = di ? 4 : 2;
        const cs = di ? 78 : 110;
        const gx0 = 320 - (n * cs) / 2, gy0 = 70;
        const combo = (a, b) => {
          const t = (a[0] + b[0]).split("").sort().join("");
          const y = (a[1] + b[1]).split("").sort().join("");
          return (t.includes("R") ? "R" : "r") + (y.includes("Y") ? "Y" : "y");
        };
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        heads1.forEach((h2, j) => c.fillText(h2, gx0 + cs * j + cs / 2, gy0 - 16));
        heads2.forEach((h2, i) => c.fillText(h2, gx0 - 34, gy0 + cs * i + cs / 2 + 5));
        const hot = Math.floor(pulse * 3) % (n * n);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const g = combo(heads1[j], heads2[i]);
          const x2 = gx0 + j * cs, y2 = gy0 + i * cs;
          const dom = g === "RRYY" ? 1 : g.includes("R") && g.includes("Y") ? 1 : 0;
          c.fillStyle = (g[0] === "R" ? (g[1] === "Y" ? "rgba(79,209,165,.32)" : "rgba(127,208,239,.28)")
                                      : (g[1] === "Y" ? "rgba(255,209,102,.28)" : "rgba(239,83,80,.28)"));
          c.fillRect(x2 + 2, y2 + 2, cs - 4, cs - 4);
          const isHot = (i * n + j) === hot;
          if (isHot) { c.shadowColor = "#ffd166"; c.shadowBlur = 14; }
          c.strokeStyle = isHot ? "#ffd166" : "#5b87a8";
          c.lineWidth = isHot ? 4 : 2;
          c.strokeRect(x2 + 2, y2 + 2, cs - 4, cs - 4);
          c.shadowBlur = 0;
          c.fillStyle = "#eaf6ff"; c.font = "700 " + (di ? 15 : 19) + "px Arial,sans-serif";
          c.fillText(g, x2 + cs / 2, y2 + cs / 2 + 5);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(di ? "RrYy × RrYy" : "RRyy × rrYy", 320, 385);
      } else {
        const human = gsKind === "human";
        /* parents + gametes + branches */
        c.fillStyle = "#eaf6ff"; c.font = "700 16px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(human ? "♀ XX" : "♀ ZW", 180, 70);
        c.fillText(human ? "♂ XY" : "♂ ZZ", 460, 70);
        /* gametes */
        const egg = human ? ["X"] : ["Z", "W"];
        const sperm = human ? ["X", "Y"] : ["Z"];
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
        egg.forEach((g2, i) => c.fillText(g2, 180, 150 + i * 40));
        sperm.forEach((g2, i) => c.fillText(g2, 460, 150 + i * 40));
        /* offspring boxes */
        const offs = human ? [["XX", "#ef5350"], ["XY", "#42a5f5"]] : [["ZZ", "#42a5f5"], ["ZW", "#ef5350"]];
        offs.forEach((o2, i) => {
          const bx2 = 230 + i * 180, by2 = 300;
          c.fillStyle = o2[1] === "#ef5350" ? "rgba(239,83,80,.3)" : "rgba(66,165,245,.3)";
          c.fillRect(bx2, by2, 120, 60);
          neon(c, () => c.rect(bx2, by2, 120, 60), o2[1], 3);
          c.fillStyle = "#eaf6ff"; c.font = "700 22px Arial,sans-serif";
          c.fillText(o2[0], bx2 + 60, by2 + 38);
          /* branch lines with pulse */
          c.strokeStyle = o2[1]; c.setLineDash([6, 5]); c.lineWidth = 2.5;
          c.beginPath();
          c.moveTo(180 + (i === 0 ? 0 : 40), 175);
          c.quadraticCurveTo(320, 230, bx2 + 60, by2);
          c.stroke();
          c.setLineDash([]);
        });
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(human ? "sperm carries X or Y" : "egg carries Z or W", 320, 385);
      }
    }
    gpSegs.forEach(s2 => s2.addEventListener("click", () => {
      gpKind = s2.dataset.gp;
      gpSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    gdSegs.forEach(s2 => s2.addEventListener("click", () => {
      gdKind = s2.dataset.gd;
      gdSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    gsSegs.forEach(s2 => s2.addEventListener("click", () => {
      gsKind = s2.dataset.gs;
      gsSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
    };
  }

  /* ============================================================
     Nerve labs — batch 16: reflex arc + neuron structure.
     ============================================================ */
  function nerveLab(mode, body) {
    const hint = mode === "actions"
      ? BI("Who decides — you, the cord, or the automatic brain?",
           "कौन तय करे — आप, रीढ़ या स्वतः मस्तिष्क?")
      : mode === "reflex"
      ? BI("A stimulus fires — signal races to the cord and back.",
          "उत्तेजना — संकेत तंत्रिका-तंतु से तंत्रिका-तंत्र तक दौड़ता।")
      : BI("Pick a part — dendrite receives, axon sends.",
          "अंग चुनें — दंतिका ग्रहण करती, अक्षीय अंत भेजती है।");
    let controls = "";
    if (mode === "actions") controls =
      '<label class="sim-ctl"><span>' + BI("Action type", "क्रिया प्रकार") + '</span>' +
      '<input type="range" min="0" max="3" step="1" value="0"><output>Voluntary</output></label>';
    if (mode === "reflex") controls =
      '<div class="sim-seg" role="group" aria-label="Stimulus · उत्तेजना">' +
      '<button type="button" data-nx="pinch" aria-pressed="true">' + BI("Pinch", "चुभन") + '</button>' +
      '<button type="button" data-nx="heat" aria-pressed="false">' + BI("Heat", "गर्मी") + '</button></div>';
    if (mode === "neuron") controls =
      '<div class="sim-seg" role="group" aria-label="Part · अंग">' +
      '<button type="button" data-np="dendrite" aria-pressed="true">' + BI("Dendrite", "दंतिका") + '</button>' +
      '<button type="button" data-np="soma" aria-pressed="false">' + BI("Soma", "कोशिका-द्रव्य") + '</button>' +
      '<button type="button" data-np="axon" aria-pressed="false">' + BI("Axon", "अक्षीय अंत") + '</button>' +
      '<button type="button" data-np="synapse" aria-pressed="false">Synapse</button></div>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Nerve lab · तंत्रिका प्रयोग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const nxSegs = [...body.querySelectorAll("[data-nx]")];
    const npSegs = [...body.querySelectorAll("[data-np]")];
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let nxKind = "pinch", npKind = "dendrite";
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "actions") {
        const KIND = ["Voluntary", "Involuntary", "Reflex", "Autonomic"];
        const KIND_HI = ["इच्छाकृत", "अनैच्छिक", "प्रतिवर्ती", "स्वायत्त"];
        const EX = ["walking, speaking, writing — cerebrum decides",
                    "heartbeat, breathing — medulla keeps time",
                    "knee-jerk, withdraw from heat — cord replies fast",
                    "digestion, glands, pulse — sympathetic & parasympathetic"];
        const EX_HI = ["चलना, बोलना, लिखना — मस्तिष्कक निर्णय",
                       "हृदयगति, श्वास — मेडुला समय रखती",
                       "घुटना-प्रतिवर्त, गर्मी से हाथ — रीढ़ तेज़ उत्तर",
                       "पाचन, ग्रंथियाँ, नाड़ी — सहानुभूति व परसहानुभूति"];
        const PART = ["cerebrum — motor cortex",
                      "brainstem (medulla)",
                      "spinal cord — short arc",
                      "hypothalamus + autonomic nerves"];
        const PART_HI = ["मस्तिष्कक — गति प्रांतस्थ",
                         "मस्तिष्ककाण्ड (मेडुला)",
                         "मेरुरज्जु — लघु प्रवाह",
                         "परिहाइपोथैलेमस + स्वायत्त तंत्रिकाएँ"];
        const rgA = body.querySelector('.sim-ctl input[type="range"]');
        const k = rgA ? +rgA.value : 0;
        const oA = body.querySelector('.sim-ctl output');
        if (oA) oA.textContent = BI(KIND[k], KIND_HI[k]);
        reads[0].textContent = BI(EX[k], EX_HI[k]);
        reads[1].textContent = BI(PART[k], PART_HI[k]);
        labA.textContent = BI("Examples", "उदाहरण");
        labB.textContent = BI("Controlled by", "नियंत्रक");
        eq.textContent = KIND[k] + " · " + PART[k];
        chip.textContent = k === 2 ? BI("fastest path — no brain round-trip",
                                        "सबसे तेज़ मार्ग — मस्तिष्क यात्रा नहीं")
          : BI("voluntary · involuntary · reflex · autonomic",
               "इच्छाकृत · अनैच्छिक · प्रतिवर्ती · स्वायत्त");
        return;
      }
      if (mode === "reflex") {
        const rec = nxKind === "pinch" ? BI("Pain receptor", "पीड़ा ग्राही")
                                       : BI("Heat receptor", "ताप ग्राही");
        reads[0].textContent = rec;
        reads[1].textContent = BI("Withdraw — no brain wait", "वापसी — मस्तिष्क प्रतीक्षा नहीं");
        labA.textContent = BI("Receptor", "ग्राही");
        labB.textContent = BI("Response", "प्रतिक्रिया");
        eq.textContent = BI("stimulus → receptor → sensory nerve → cord → motor nerve → muscle",
                            "उत्तेजना → ग्राही → इंद्रिय तंतु → तंत्र → मोटर तंतु → पेशी");
        chip.textContent = BI("fastest route — skips the brain", "सबसे तेज़ मार्ग — मस्तिष्क छोड़ता");
      } else {
        const P = {
          dendrite: [BI("Dendrite", "दंतिका"), BI("Receives signals", "संकेत ग्रहण")],
          soma: [BI("Soma (cell body)", "कोशिका-द्रव्य"), BI("Integrates — nucleus lives here", "एकीकरण — केंद्रक यहीं")],
          axon: [BI("Axon", "अक्षीय अंत"), BI("Carries impulse away", "आवेग बाहर भेजता")],
          synapse: [BI("Synapse", "सिनैप्स"), BI("Gap — chemical handoff", "अंतराल — रासायनिक हस्तांतरण")]
        }[npKind];
        reads[0].textContent = P[0];
        reads[1].textContent = P[1];
        labA.textContent = BI("Part", "अंग");
        labB.textContent = BI("Function", "कार्य");
        eq.textContent = BI("one direction: dendrite → soma → axon → synapse",
                            "एक दिशा: दंतिका → कोशिका-द्रव्य → अक्षीय → सिनैप्स");
        chip.textContent = BI("impulse travels one way", "आवेग एक ही दिशा में चलता");
      }
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "actions") {
        const rgA = body.querySelector('.sim-ctl input[type="range"]');
        const k = rgA ? +rgA.value : 0;
        /* brain + cord schematic with highlighted route */
        neon(c, () => c.arc(320, 90, 50, 0, Math.PI * 2), "#5b87a8", 4);
        neon(c, () => { c.moveTo(320, 140); c.lineTo(320, 330); }, "#5b87a8", 4);
        const ROUTES = [
          /* voluntary: cortex → cord → limb */
          () => {
            neon(c, () => { c.moveTo(300, 70); c.lineTo(320, 140); c.lineTo(320, 300);
              c.lineTo(460, 300); }, "#4fd1a5", 5);
            orb(c, 460, 300, 12, "#4fd1a5");
          },
          /* involuntary: medulla node pulsing */
          () => {
            orb(c, 320, 130, 14, "#ffd166");
            c.strokeStyle = "#ffd166"; c.lineWidth = 5;
            c.shadowColor = "#ffd166"; c.shadowBlur = 12;
            c.beginPath(); c.arc(320, 130, 26 + (pulse % 1) * 14, 0, Math.PI * 2); c.stroke();
            c.shadowBlur = 0;
            neon(c, () => { c.moveTo(320, 144); c.lineTo(320, 300); }, "#7fd0ef", 5);
          },
          /* reflex: short arc limb → cord → back */
          () => {
            neon(c, () => { c.moveTo(470, 240); c.lineTo(330, 260); }, "#ef5350", 5);
            neon(c, () => { c.moveTo(310, 260); c.lineTo(470, 300); }, "#ef5350", 5);
            c.fillStyle = "#ef5350"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
            c.fillText("in → cord → out", 470, 210);
          },
          /* autonomic: two-branch split */
          () => {
            neon(c, () => { c.moveTo(320, 140); c.lineTo(320, 220); }, "#ab47bc", 4.5);
            neon(c, () => { c.moveTo(320, 220); c.lineTo(200, 320); }, "#ab47bc", 4.5);
            neon(c, () => { c.moveTo(320, 220); c.lineTo(440, 320); }, "#ab47bc", 4.5);
            c.fillStyle = "#ab47bc"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
            c.fillText("sympathetic", 180, 350);
            c.fillText("parasympathetic", 455, 350);
          }
        ];
        ROUTES[k]();
        const KIND = ["Voluntary", "Involuntary", "Reflex", "Autonomic"];
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(KIND[k], 320, 70);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("who controls the action", "क्रिया का नियंत्रक"), 320, 385);
        return;
      }
      if (mode === "reflex") {
        /* body outline + arc path with traveling signal */
        neon(c, () => { c.moveTo(180, 60); c.lineTo(180, 340); }, "#5b87a8", 3);
        c.fillStyle = "#5b7893"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("spinal cord", "मेरुरज्जु"), 180, 40);
        /* hand at top with pinch/heat marker */
        c.strokeStyle = "#9fc3dd"; c.lineWidth = 2.5;
        c.strokeRect(420, 60, 120, 80);
        orb(c, 480, 100, 16 + Math.sin(pulse * 6) * 4, nxKind === "pinch" ? "#ef5350" : "#ff8a5c");
        c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif";
        c.fillText(nxKind === "pinch" ? BI("pinch!", "चुभन!") : BI("hot!", "गर्म!"), 480, 148);
        /* muscle at bottom */
        try {
          const mg = c.createRadialGradient(462, 306, 6, 480, 320, 64);
          mg.addColorStop(0, "#a680d8"); mg.addColorStop(0.55, "#7e57c2"); mg.addColorStop(1, "#4a3080");
          c.fillStyle = mg;
        } catch (e) { c.fillStyle = "#7e57c2"; }
        c.beginPath(); c.ellipse(480, 320, 60, 34, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "rgba(255,255,255,.30)"; c.lineWidth = 2;
        c.beginPath(); c.ellipse(480, 320, 60, 34, 0, 0, Math.PI * 2); c.stroke();
        c.fillStyle = "#eaf6ff"; c.fillText(BI("muscle", "पेशी"), 480, 325);
        /* path: hand→cord (sensory) and cord→muscle (motor) */
        neon(c, () => { c.moveTo(420, 100); c.quadraticCurveTo(300, 90, 180, 130); }, "#4fd1a5", 3);
        neon(c, () => { c.moveTo(180, 250); c.quadraticCurveTo(320, 300, 420, 320); }, "#ffd166", 3);
        /* traveling pulse: sensory leg then motor leg (loop2.4s) */
        const t2 = (pulse % 2.4) / 2.4;
        let px2, py2, col;
        if (t2 < 0.5) {
          const u2 = t2 / 0.5;
          const a2 = 1 - u2;
          px2 = a2 * a2 * 420 + 2 * a2 * u2 * 300 + u2 * u2 * 180;
          py2 = a2 * a2 * 100 + 2 * a2 * u2 * 90 + u2 * u2 * 130;
          col = "#4fd1a5";
        } else {
          const u2 = (t2 - 0.5) / 0.5;
          const a2 = 1 - u2;
          px2 = a2 * a2 * 180 + 2 * a2 * u2 * 320 + u2 * u2 * 420;
          py2 = a2 * a2 * 250 + 2 * a2 * u2 * 300 + u2 * u2 * 320;
          col = "#ffd166";
        }
        orb(c, px2, py2, 10, col);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("green: sensory · yellow: motor", "हरा: इंद्रिय · पीला: मोटर"), 320, 385);
      } else {
        /* neuron drawing with highlighted part */
        const hi = npKind;
        const col = p2 => (hi === p2 ? "#ffd166" : "#90a4ae");
        /* dendrites (left branches) */
        for (let i = -2; i <= 2; i++) {
          const di = i;
          neon(c, () => { c.moveTo(150, 210);
            c.quadraticCurveTo(90, 210 + di * 40, 40, 190 + di * 55); },
            col("dendrite"), hi === "dendrite" ? 4.5 : 2.5);
        }
        /* soma — shaded body */
        try {
          const sg = c.createRadialGradient(172, 192, 6, 190, 210, 58);
          if (hi === "soma") { sg.addColorStop(0, "#ffe9b0"); sg.addColorStop(0.5, "#ffd166"); sg.addColorStop(1, "#b8860b"); }
          else { sg.addColorStop(0, "#a8bec9"); sg.addColorStop(0.55, "#78909c"); sg.addColorStop(1, "#455a64"); }
          c.fillStyle = sg;
        } catch (e) { c.fillStyle = hi === "soma" ? "#ffd166" : "#78909c"; }
        c.beginPath(); c.ellipse(190, 210, 55, 48, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 2;
        c.beginPath(); c.ellipse(190, 210, 55, 48, 0, 0, Math.PI * 2); c.stroke();
        orb(c, 190, 210, 20, "#263238", false);
        c.fillStyle = "#b0bec5"; c.font = "700 11px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("nucleus", 190, 214);
        /* axon with myelin segments */
        neon(c, () => { c.moveTo(245, 210); c.lineTo(560, 210); }, col("axon"), hi === "axon" ? 5 : 3.5);
        c.fillStyle = hi === "axon" ? "#ffd166" : "#546e7a";
        for (let i = 0; i < 5; i++) c.fillRect(270 + i * 58, 198, 42, 24);
        /* synapse gap at right */
        for (let i = 0; i < 4; i++) {
          orb(c, 575 + (i % 2) * 18, 195 + Math.floor(i / 2) * 30 + Math.sin(pulse * 4 + i) * 4, 6,
              hi === "synapse" ? "#ffd166" : "#ef5350", false);
        }
        c.fillStyle = "#9fc3dd"; c.font = "600 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("signal flows left → right", "संकेत बाएँ → दाएँ"), 320, 330);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(npKind, 320, 385);
      }
    }
    nxSegs.forEach(s2 => s2.addEventListener("click", () => {
      nxKind = s2.dataset.nx;
      nxSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    npSegs.forEach(s2 => s2.addEventListener("click", () => {
      npKind = s2.dataset.np;
      npSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    const rgA2 = body.querySelector('.sim-ctl input[type="range"]');
    if (rgA2) rgA2.addEventListener("input", update);
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
    };
  }

  /* ============================================================
     Carbon labs — batch 15: homologous CH₂ ladder + micelle.
     ============================================================ */
  /* ============================================================
     Plant labs — batch 18: tropic movements + auxin hormones.
     ============================================================ */
  function plantLab(mode, body) {
    const hint = mode === "fertilisation"
      ? BI("Pollen tube down, gametes fuse — seed and fruit follow.",
           "पराग नली नीचे, युग्मक मिलें — बीज व फल बनते।")
      : mode === "tropic"
      ? BI("Pick a stimulus — the shoot answers directionally.",
          "उत्तेजना चुनें — कली दिशात्मक उत्तर देती है।")
      : BI("Light side vs shaded side — auxin redistributes.",
          "प्रकाश वाली छाया वाली ओर — ऑक्सिन पुनर्वितरित।");
    let controls = "";
    if (mode === "fertilisation") controls =
      '<label class="sim-ctl"><span>' + BI("Step", "चरण") + '</span>' +
      '<input type="range" min="0" max="4" step="1" value="0"><output>Pollination</output></label>';
    if (mode === "tropic") controls =
      '<div class="sim-seg" role="group" aria-label="Stimulus · उत्तेजना">' +
      '<button type="button" data-tr="light" aria-pressed="true">' + BI("Light", "प्रकाश") + '</button>' +
      '<button type="button" data-tr="gravity" aria-pressed="false">' + BI("Gravity", "गुरुत्व") + '</button>' +
      '<button type="button" data-tr="touch" aria-pressed="false">' + BI("Touch", "स्पर्श") + '</button></div>';
    if (mode === "hormone") controls =
      '<div class="sim-seg" role="group" aria-label="Light from · प्रकाश किस ओर">' +
      '<button type="button" data-hl="left" aria-pressed="true">' + BI("From left", "बाएँ से") + '</button>' +
      '<button type="button" data-hl="right" aria-pressed="false">' + BI("From right", "दाएँ से") + '</button></div>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Plant lab · पादप प्रयोग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!c) return;
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const trSegs = [...body.querySelectorAll("[data-tr]")];
    const hlSegs = [...body.querySelectorAll("[data-hl]")];
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let trKind = "light", hlKind = "left";
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "fertilisation") {
        const STG = ["Pollination", "Pollen tube", "Gametes fuse",
                     "Zygote → embryo", "Seed & fruit"];
        const STG_HI = ["परागण", "पराग नली", "युग्मक मिलन",
                        "युग्मज → भ्रूण", "बीज व फल"];
        const DO = ["pollen lands on stigma — wind, insects or self",
                    "tube grows down the style to the ovule",
                    "male nucleus + female nucleus fuse — 2n",
                    "zygote divides; endosperm feeds it",
                    "ovule → seed; ovary → fruit protects it"];
        const DO_HI = ["पराग शिशुमुख पर — हवा, कीट या स्वयं",
                       "नली शिशुमुख-मार्ग से बीजांड तक बढ़ती",
                       "नर केंद्रक + मादा केंद्रक → 2n",
                       "युग्मज विभाजित; भ्रूण-पोषक भोजन देता",
                       "बीजांड → बीज; अंडकोश → फल सुरक्षा"];
        const rgF = body.querySelector('.sim-ctl input[type="range"]');
        const k = rgF ? +rgF.value : 0;
        const oF = body.querySelector('.sim-ctl output');
        if (oF) oF.textContent = BI(STG[k], STG_HI[k]);
        reads[0].textContent = BI(DO[k], DO_HI[k]);
        reads[1].textContent = k === 0 ? BI("transfer is the bottleneck",
                                            "स्थानांतरण अवरोध है")
          : k === 2 ? BI("double fertilisation — unique to angiosperms",
                         "द्वितीयक निषेचन — अंकुरबीज विशेष")
          : k === 4 ? BI("seed = next generation packed",
                         "बीज = अगली पीढ़ी संगठित")
          : BI("sexual reproduction in flowering plants",
               "पुष्पी पादपों में लैंगिक प्रजनन");
        labA.textContent = BI("What happens", "क्या होता");
        labB.textContent = BI("Note", "टिप्पणी");
        eq.textContent = STG[k] + " · " + BI("pollen → seed", "पराग → बीज");
        chip.textContent = BI("double fertilisation → embryo + endosperm",
                              "द्वितीयक निषेचन → भ्रूण + भ्रूण-पोषक");
        return;
      }
      if (mode === "tropic") {
        const T = {
          light: [BI("Phototropism", "प्रकात्रोपिज़्म"), BI("Shoot bends toward light", "कली प्रकाश की ओर झुकती")],
          gravity: [BI("Gravitropism", "गुरुत्वोन्मुखता"), BI("Roots down, shoot up", "जड़ें नीचे, कली ऊपर")],
          touch: [BI("Thigmotropism", "स्पर्शोन्मुखता"), BI("Tendril coils around support", "बेल सहारे पर लिपटती")]
        }[trKind];
        reads[0].textContent = T[0];
        reads[1].textContent = T[1];
        labA.textContent = BI("Response type", "प्रतिक्रिया प्रकार");
        labB.textContent = BI("Direction", "दिशा");
        eq.textContent = BI("stimulus → asymmetric growth → bending", "उत्तेजना → असममित वृद्धि → झुकाव");
        chip.textContent = BI("growth side decides the bend", "वृद्धि वाला भाग झुकाव तय करता");
      } else {
        const fromLeft = hlKind === "left";
        reads[0].textContent = fromLeft ? BI("Right (shaded)", "दायाँ (छायांकित)") : BI("Left (shaded)", "बायाँ (छायांकित)");
        reads[1].textContent = fromLeft ? BI("Bends left → toward light", "बाएँ झुकता → प्रकाश की ओर")
                                        : BI("Bends right → toward light", "दाएँ झुकता → प्रकाश की ओर");
        labA.textContent = BI("Auxin accumulates", "ऑक्सिन जमा");
        labB.textContent = BI("Shoot response", "कली प्रतिक्रिया");
        eq.textContent = BI("auxin → cell elongation on shaded side", "ऑक्सिन → छाया वाली ओर कोशिका लंबाई");
        chip.textContent = BI("more elongation on shaded side = bend to light",
                              "छाया वाली ओर अधिक लंबाई = प्रकाश की ओर झुकाव");
      }
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "fertilisation") {
        const rgF = body.querySelector('.sim-ctl input[type="range"]');
        const k = rgF ? +rgF.value : 0;
        neon(c, () => { c.moveTo(320, 350); c.lineTo(320, 240); }, "#4fd1a5", 4);
        [[270, 200], [370, 200], [300, 160], [340, 160]].forEach(pt => {
          neon(c, () => c.ellipse(pt[0], pt[1], 34, 18, pt[0] < 320 ? -0.5 : 0.5, 0, Math.PI * 2), "#ab47bc", 4);
        });
        c.strokeStyle = "#9fc3dd"; c.lineWidth = 5;
        c.beginPath(); c.moveTo(320, 240); c.lineTo(320, 175); c.stroke();
        c.fillStyle = "#9fc3dd";
        c.beginPath(); c.arc(320, 172, 10, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#4fd1a5";
        c.beginPath(); c.ellipse(320, 250, 22, 16, 0, 0, Math.PI * 2); c.fill();
        if (k === 0) {
          c.fillStyle = "#ffd166";
          [[300, 150], [345, 145], [322, 138]].forEach(pt => {
            orb(c, pt[0], pt[1], 7, "#ffd166", false);
          });
          c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("pollen", 390, 140);
        } else if (k === 1) {
          neon(c, () => { c.moveTo(320, 175); c.quadraticCurveTo(338, 215, 322, 244); }, "#ffd166", 5);
          c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("tube", 380, 210);
        } else if (k === 2) {
          c.fillStyle = "#ffd166";
          c.beginPath(); c.arc(314, 250, 8, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#7fd0ef";
          c.beginPath(); c.arc(327, 250, 8, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#fff"; c.font = "700 16px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("+", 320, 288);
        } else if (k === 3) {
          c.fillStyle = "#4fd1a5";
          c.beginPath(); c.arc(312, 250, 9, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(330, 250, 9, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(321, 236, 7, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("2n →4 →8…", 390, 255);
        } else {
          c.fillStyle = "#8d6e63";
          c.beginPath(); c.ellipse(320, 250, 34, 24, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#ffd166";
          c.beginPath(); c.ellipse(320, 250, 14, 10, 0, 0, Math.PI * 2); c.fill();
          c.strokeStyle = "#ef5350"; c.lineWidth = 5;
          c.beginPath(); c.arc(320, 250, 52, 0, Math.PI * 2); c.stroke();
        }
        const STG = ["Pollination", "Pollen tube", "Fusion", "Zygote", "Seed & fruit"];
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(STG[k], 320, 70);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("pistil pathway", "वृन्तपथ"), 320, 385);
        return;
      }
      /* pot */
      c.fillStyle = "#8d6e63";
      c.beginPath();
      c.moveTo(250, 330); c.lineTo(390, 330); c.lineTo(370, 390); c.lineTo(270, 390);
      c.closePath(); c.fill();
      if (mode === "tropic") {
        const bend = trKind === "light" ? -0.5 : trKind === "touch" ? 0.7 : 0;
        const rootBend = trKind === "gravity" ? 0.4 : 0;
        /* shoot */
        neon(c, () => {
          c.moveTo(320, 330);
          c.quadraticCurveTo(320 + Math.sin(pulse) * 3, 240, 320 + bend * 130, 130);
        }, "#43a047", 10);
        /* leaves */
        c.fillStyle = "#66bb6a";
        const tipX = 320 + bend * 130;
        c.beginPath(); c.ellipse(tipX - 25, 140, 30, 14, -0.6, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(tipX + 25, 140, 30, 14, 0.6, 0, Math.PI * 2); c.fill();
        /* roots for gravity */
        neon(c, () => {
          c.moveTo(320, 340);
          c.quadraticCurveTo(300, 370, 270 + rootBend * 60, 395);
        }, "#a1887f", 5);
        neon(c, () => {
          c.moveTo(320, 340);
          c.quadraticCurveTo(345, 370, 375 + rootBend * 60, 395);
        }, "#a1887f", 5);
        /* stimulus icon */
        if (trKind === "light") {
          orb(c, 90, 90, 30, "#ffd166");
          c.strokeStyle = "rgba(255,209,102,.7)"; c.lineWidth = 3;
          for (let i2 = 0; i2 < 6; i2++) {
            const a2 = (i2 / 6) * Math.PI * 2 + pulse * 0.3;
            c.beginPath();
            c.moveTo(90 + Math.cos(a2) * 38, 90 + Math.sin(a2) * 38);
            c.lineTo(90 + Math.cos(a2) * 52, 90 + Math.sin(a2) * 52);
            c.stroke();
          }
        } else if (trKind === "gravity") {
          c.fillStyle = "#9fc3dd"; c.font = "700 20px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("↓ g", 540, 90);
        } else {
          /* touch pole */
          c.strokeStyle = "#90a4ae"; c.lineWidth = 6;
          c.beginPath(); c.moveTo(470, 120); c.lineTo(470, 330); c.stroke();
          /* coiling tendril */
          c.strokeStyle = "#81c784"; c.lineWidth = 4;
          c.beginPath();
          for (let i2 = 0; i2 <= 30; i2++) {
            const t2 = i2 / 30;
            const px2 = 360 + t2 * 100 + Math.sin(t2 * 12 + pulse * 3) * 12;
            const py2 = 300 - t2 * 120;
            if (i2 === 0) c.moveTo(px2, py2); else c.lineTo(px2, py2);
          }
          c.stroke();
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("asymmetric growth bends the shoot", "असममित वृद्धि कली को मोड़ती"), 320, 60);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(trKind, 320, 385);
      } else {
        const fromLeft = hlKind === "left";
        /* sun */
        const sunX = fromLeft ? 80 : 560;
        c.fillStyle = "#ffd166";
        c.beginPath(); c.arc(sunX, 80, 32, 0, Math.PI * 2); c.fill();
        /* shoot bends toward light (away from shaded elongation side) */
        const bend = fromLeft ? -0.55 : 0.55;
        c.strokeStyle = "#43a047"; c.lineWidth = 10; c.lineCap = "round";
        c.beginPath();
        c.moveTo(320, 330);
        c.quadraticCurveTo(320, 240, 320 + bend * 130, 130);
        c.stroke();
        /* auxin glow on shaded side (opposite of light) */
        const shadeX = fromLeft ? 1 : -1; /* right side shaded if light left */
        const gx2 = 320 + shadeX * 26;
        c.fillStyle = "rgba(255,209,102,.55)";
        c.beginPath(); c.ellipse(gx2, 240, 16, 70, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#ffd166"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("auxin", gx2, 330);
        /* elongation arrows on shaded side */
        c.strokeStyle = "#ffd166"; c.lineWidth = 3;
        for (let i2 = 0; i2 < 3; i2++) {
          const y2 = 200 + i2 * 40;
          c.beginPath();
          c.moveTo(gx2 + shadeX * 20, y2);
          c.lineTo(gx2 + shadeX * 46, y2);
          c.stroke();
        }
        const tipX = 320 + bend * 130;
        c.fillStyle = "#66bb6a";
        c.beginPath(); c.ellipse(tipX - (fromLeft ? 20 : -20), 140, 28, 13, fromLeft ? -0.6 : 0.6, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("light redistributes auxin", "प्रकाश ऑक्सिन को पुनर्वितरित करता"), 320, 50);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(fromLeft ? BI("light from left", "बाएँ से प्रकाश") : BI("light from right", "दाएँ से प्रकाश"), 320, 385);
      }
    }
    trSegs.forEach(s2 => s2.addEventListener("click", () => {
      trKind = s2.dataset.tr;
      trSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    hlSegs.forEach(s2 => s2.addEventListener("click", () => {
      hlKind = s2.dataset.hl;
      hlSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    const rgF2 = body.querySelector('.sim-ctl input[type="range"]');
    if (rgF2) rgF2.addEventListener("input", update);
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
    };
  }

  function carbonLab(mode, body, init) {
    const cHint = mode === "nomenclature"
      ? BI("Count the carbons, read the suffix — the name writes itself.",
           "कार्न गिनें, प्रत्यय पढ़ें — नाम अपने आप बनता।")
      : mode === "functional"
      ? BI("Swap the group — alcohol, acid or ester?",
           "समूह बदलें — अल्कोहल, अम्ल या एस्टर?")
      : mode === "combustion"
      ? BI("Saturated burns clean blue — unsaturated soots up yellow.",
           "संतृप्त नीली जलती — असंतृप्त पीली धुआँ।")
      : mode === "bondorder"
      ? BI("One, two or three shared pairs — shorter and stronger.",
           "एक, दो या तीन युग्म — छोटा व मज़बूत।")
      : mode === "homologous"
      ? BI("Slide n — the chain grows by one CH₂ every step.",
           "n सरकाएँ — हर चरण में श्रृंखला एक CH₂ से बढ़ती।")
      : BI("Add soap — above CMC the micelle forms and lifts grease.",
           "साबुन डालें — CMC से ऊपर माइसेल बनकर चिकन उठाता।");
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Carbon lab · कार्बन प्रयोग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + cHint + '</p><div class="sim-controls"></div>' +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const labA = body.querySelector(".sim-lab-a");
    const labB = body.querySelector(".sim-lab-b");
    const reads = body.querySelectorAll(".sim-read b");
    const eq = body.querySelector(".sim-eq");
    const chip = body.querySelector(".sim-nature");
    const controls = body.querySelector(".sim-controls");
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!labA || !labB || !eq || !chip || !controls || !c) return;
    let ranges = [], outs = [];
    if (mode === "bondorder") {
      controls.innerHTML = '<label class="sim-ctl"><span>' + BI("Bond order", "बंधन क्रम") +
        '</span><input type="range" min="1" max="3" step="1" value="1"><output>1</output></label>';
      ranges = [...controls.querySelectorAll("input")];
      outs = [...controls.querySelectorAll("output")];
    } else if (mode === "homologous") {
      controls.innerHTML = '<label class="sim-ctl"><span>' + BI("Carbon atoms (n)", "कार्बन परमाणु (n)") +
        '</span><input type="range" min="1" max="8" step="1" value="2"><output>2</output></label>';
      ranges = [...controls.querySelectorAll("input")];
      outs = [...controls.querySelectorAll("output")];
    } else if (mode === "combustion") {
      controls.innerHTML = '<label class="sim-ctl"><span>' + BI("Fuel", "इंधन") + '</span>' +
        '<input type="range" min="0" max="1" step="1" value="0"><output>CH\u2084</output></label>';
      ranges = [...controls.querySelectorAll("input")];
      outs = [...controls.querySelectorAll("output")];
    } else if (mode === "functional") {
      const fi = ["alcohol", "acid", "ester"].indexOf(init || "alcohol");
      const fg0 = ["\u2013OH", "\u2013COOH", "\u2013COO\u2013"][fi < 0 ? 0 : fi];
      controls.innerHTML = '<label class="sim-ctl"><span>' + BI("Functional group", "क्रियात्मक समूह") + '</span>' +
        '<input type="range" min="0" max="2" step="1" value="' + (fi < 0 ? 0 : fi) + '"><output>' + fg0 + '</output></label>';
      ranges = [...controls.querySelectorAll("input")];
      outs = [...controls.querySelectorAll("output")];
    } else if (mode === "nomenclature") {
      controls.innerHTML = '<label class="sim-ctl"><span>' + BI("Compound", "यौगिक") +
        '</span><input type="range" min="0" max="7" step="1" value="0"><output>Methane</output></label>';
      ranges = [...controls.querySelectorAll("input")];
      outs = [...controls.querySelectorAll("output")];
    } else {
      controls.innerHTML = '<label class="sim-ctl"><span>' + BI("Soap molecules", "साबुन अणु") +
        '</span><input type="range" min="0" max="100" step="1" value="0"><output>0</output></label>';
      ranges = [...controls.querySelectorAll("input")];
      outs = [...controls.querySelectorAll("output")];
    }
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "nomenclature") {
        const NAMES = ["Methane", "Ethane", "Propane", "Butane",
                       "Ethene", "Ethyne", "Ethanol", "Ethanoic acid"];
        const NAMES_HI = ["मीथेन", "इथेन", "प्रोपेन", "ब्यूटेन",
                          "इथीन", "इथाइन", "इथेनॉल", "इथेनोइक अम्ल"];
        const FORM = ["CH₄", "C₂H₆", "C₃H₈", "C₄H₁₀",
                      "C₂H₄", "C₂H₂", "C₂H₅OH", "CH₃COOH"];
        const RULE = ["1 C · -ane", "2 C · -ane", "3 C · -ane", "4 C · -ane",
                      "2 C · -ene (C=C)", "2 C · -yne (C≡C)", "2 C · -ol (-OH)",
                      "2 C · -oic acid (-COOH)"];
        const RULE_HI = ["1 C · ऐन", "2 C · ऐन", "3 C · ऐन", "4 C · ऐन",
                         "2 C · ईन (C=C)", "2 C · आइन (C≡C)", "2 C · ऑल (-OH)",
                         "2 C · ओइक अम्ल (-COOH)"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(NAMES[k], NAMES_HI[k]);
        reads[0].textContent = FORM[k];
        reads[1].textContent = BI(RULE[k], RULE_HI[k]);
        labA.textContent = BI("Formula", "सूत्र");
        labB.textContent = BI("Count & suffix", "गणना व प्रत्यय");
        eq.textContent = FORM[k] + " · " + BI(RULE[k], RULE_HI[k]);
        chip.textContent = k <= 3 ? BI("alkanes — single bonds, -ane ending",
                                       "एल्केन — एकल बंधन, -ane अंत")
          : k === 4 ? BI("alkene — double bond, -ene", "एल्कीन — दोहरा बंधन, -ene")
          : k === 5 ? BI("alkyne — triple bond, -yne", "एल्काइन — तिहरा बंधन, -yne")
          : k === 6 ? BI("alcohol family — -ol suffix", "अल्कोहल परिवार — -ol प्रत्यय")
                    : BI("carboxylic acid — -oic acid", "कार्बोक्सिलिक अम्ल — -oic acid");
        return;
      }
      if (mode === "bondorder") {
        const ord = +ranges[0].value;
        outs[0].textContent = ord;
        const LEN = { 1: 154, 2: 134, 3: 120 };
        const EN = { 1: 347, 2: 614, 3: 839 };
        const NAME = { 1: BI("single (C–C)", "एकल (C–C)"), 2: BI("double (C=C)", "दोहरा (C=C)"), 3: BI("triple (C≡C)", "तिगुना (C≡C)") };
        reads[0].textContent = LEN[ord] + " pm";
        reads[1].textContent = EN[ord] + " kJ/mol";
        labA.textContent = BI("Bond length", "बंधन लंबाई");
        labB.textContent = BI("Bond energy", "बंधन ऊर्जा");
        eq.textContent = NAME[ord] + " · " + (ord === 1 ? "1 σ bond" : ord === 2 ? "1 σ + 1 π" : "1 σ + 2 π");
        chip.textContent = BI("more shared pairs → shorter & stronger", "अधिक युग्म → छोटा व मज़बूत");
        return;
      }
      if (mode === "combustion") {
        const unsat = +ranges[0].value === 1;
        outs[0].textContent = unsat ? "C\u2082H\u2082" : "CH\u2084";
        reads[0].textContent = unsat ? BI("Sooty yellow", "धुँआँ पीली") : BI("Clean blue", "स्वच्छ नीली");
        reads[1].textContent = unsat ? BI("Unsaturated (triple bond)", "असंतृप्त (तिगुना बंधन)") : BI("Saturated (single bonds)", "संतृप्त (एकल बंधन)");
        labA.textContent = BI("Flame", "ज्वाला");
        labB.textContent = BI("Fuel type", "इंधन प्रकार");
        eq.textContent = unsat ? "2 C\u2082H\u2082 + 5 O\u2082 \u2192 4 CO\u2082 + 2 H\u2082O"
                               : "CH\u2084 + 2 O\u2082 \u2192 CO\u2082 + 2 H\u2082O";
        chip.textContent = unsat ? BI("incomplete mixing → glowing carbon particles (soot)", "\u0905\u092a\u0942\u0930\u094d\u0923 \u092e\u093f\u0936\u094d\u0930\u0923 \u2014 \u091a\u093f\u0915\u0928\u093e \u0915\u0923\u093e (\u0927\u0941\u0901\u093e)")
                                : BI("complete combustion — blue flame, no soot", "\u0938\u0902\u092a\u0942\u0930\u094d\u0923 \u0926\u0939\u0928 \u2014 \u0928\u0940\u0932\u0940 \u091c\u094d\u0935\u093e\u0932\u093e, \u0915\u094b\u0908 \u0927\u0941\u0901\u093e \u0928\u0939\u0940\u0902");
        return;
      }
      if (mode === "functional") {
        const kinds = ["alcohol", "acid", "ester"];
        const kind = kinds[+ranges[0].value];
        const GRP = { alcohol: "\u2013OH", acid: "\u2013COOH", ester: "\u2013COO\u2013" };
        const FML = { alcohol: "C\u2082H\u2085OH", acid: "CH\u2083COOH", ester: "CH\u2083COOC\u2082H\u2085" };
        const PROP = {
          alcohol: BI("reacts with Na \u2192 H\u2082", "Na से अभिक्रिया \u2192 H\u2082"),
          acid: BI("turns litmus red \u2192 sour", "लिटमस लाल \u2192 खट्टा"),
          ester: BI("sweet smell \u2192 perfumes, soap", "मीखी सुगंध \u2192 इत्र, साबुन")
        };
        const NAME = { alcohol: "ethanol", acid: "ethanoic acid", ester: "ethyl ethanoate" };
        outs[0].textContent = GRP[kind];
        reads[0].textContent = GRP[kind] + " \u00b7 " + FML[kind];
        reads[1].textContent = PROP[kind];
        labA.textContent = BI("Group + formula", "समूह + सूत्र");
        labB.textContent = BI("Signature property", "विशेष गुण");
        eq.textContent = NAME[kind] + " \u00b7 " + FML[kind];
        chip.textContent = BI("one group change \u2192 a whole new personality", "एक समूह बदलें \u2192 नई पहचान");
        return;
      }
      if (mode === "homologous") {
        const n = +ranges[0].value;
        outs[0].textContent = n;
        const sub = n >= 3 ? "₃" : n === 2 ? "₂" : "";
        const hN = 2 * n + 2;
        const hSub = hN === 4 ? "₄" : hN === 6 ? "₆" : hN === 8 ? "₈" : hN === 10 ? "₁₀" : hN === 12 ? "₁₂" : hN === 14 ? "₁₄" : hN === 16 ? "₁₆" : hN === 18 ? "₁₈" : "";
        const formula = "C" + (n === 1 ? "" : n === 2 ? "₂" : n === 3 ? "₃" : n === 4 ? "₄" : n === 5 ? "₅" : n === 6 ? "₆" : n === 7 ? "₇" : "₈") + "H" + hSub;
        const mass = 12 * n + hN;
        reads[0].textContent = formula;
        reads[1].textContent = mass + " u";
        labA.textContent = BI("Formula", "सूत्र");
        labB.textContent = BI("Molar mass", "मोलर द्रव्यमान");
        eq.textContent = BI("CₙH₂ₙ₊₂ — each step adds CH₂ (14 u)", "CₙH₂ₙ₊₂ — हर चरण CH₂ (14 u) जोड़ता");
        chip.textContent = n === 1 ? BI("methane — first member", "मीथेन — पहला सदस्य")
          : BI("same functional group — " + formula, "समान क्रियात्मक समूह — " + formula);
      } else {
        const soap = +ranges[0].value;
        outs[0].textContent = soap;
        const micelle = soap >= 40;
        reads[0].textContent = micelle ? BI("Yes", "हाँ") : BI("No", "नहीं");
        reads[1].textContent = micelle ? BI("Lifted away", "उठा लिया") : BI("Grease sticks", "चिकन चिपका");
        labA.textContent = BI("Micelle formed?", "माइसेल बना?");
        labB.textContent = BI("Oil removed?", "तेल हटा?");
        eq.textContent = BI("soap molecules cluster tail-in around grease", "साबुन अणु पूँछ-भीतर चिकन के चारों ओर");
        chip.textContent = micelle ? BI("micelle traps grease — washes away", "माइसेल चिकन फँसाता — धुल जाता")
                                   : BI("below CMC — no micelles", "CMC से नीचे — कोई माइसेल नहीं");
      }
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "nomenclature") {
        const CN = [1, 2, 3, 4, 2, 2, 2, 2][+ranges[0].value];
        const NAMES = ["Methane", "Ethane", "Propane", "Butane",
                       "Ethene", "Ethyne", "Ethanol", "Ethanoic acid"];
        const SUFF = ["-ane", "-ane", "-ane", "-ane", "-ene", "-yne", "-ol", "-oic acid"];
        const k = +ranges[0].value;
        const spacing = 90;
        const startX = 320 - ((CN - 1) * spacing) / 2;
        for (let n = 0; n < CN; n++) {
          const x2 = startX + n * spacing;
          if (n < CN - 1) {
            neon(c, () => { c.moveTo(x2 + 16, 200); c.lineTo(x2 + spacing - 16, 200); }, "#9fc3dd", 4);
            if (k === 4 && n === 0) {
              neon(c, () => { c.moveTo(x2 + 16, 192); c.lineTo(x2 + spacing - 16, 192); }, "#9fc3dd", 3);
            }
            if (k === 5 && n === 0) {
              neon(c, () => { c.moveTo(x2 + 16, 192); c.lineTo(x2 + spacing - 16, 192); }, "#9fc3dd", 3);
              neon(c, () => { c.moveTo(x2 + 16, 208); c.lineTo(x2 + spacing - 16, 208); }, "#9fc3dd", 3);
            }
          }
          orb(c, x2, 200, 18, "#ffd166");
          c.fillStyle = "#0a1826"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("C", x2, 206);
        }
        c.fillStyle = "#4fd1a5"; c.font = "700 34px Arial,sans-serif";
        c.fillText(SUFF[k], 320, 130);
        c.fillStyle = "#9fc3dd"; c.font = "700 18px Arial,sans-serif";
        c.fillText(NAMES[k], 320, 290);
        if (k >= 6) {
          c.fillStyle = "#7fd0ef"; c.font = "700 14px Arial,sans-serif";
          c.fillText(k === 6 ? "-OH on C" : "-COOH at chain end", 320, 330);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("IUPAC naming — count + suffix", "IUPAC नामकरण — गणना + प्रत्यय"), 320, 385);
        return;
      }
      if (mode === "bondorder") {
        const ord = +ranges[0].value;
        const LEN = { 1: 154, 2: 134, 3: 120 };
        /* two carbon nuclei */
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        const ax2 = 220, bx2 = 420, cy2 = 190;
        orb(c, ax2, cy2, 34, "#9fc3dd");
        orb(c, bx2, cy2, 34, "#9fc3dd");
        c.fillStyle = "#0a1826";
        c.fillText("C", ax2, cy2 + 6); c.fillText("C", bx2, cy2 + 6);
        /* bonds:1/2/3 parallel shared pairs */
        const offs = ord === 1 ? [0] : ord === 2 ? [-16, 16] : [-24, 0, 24];
        offs.forEach((off, idx) => {
          neon(c, () => { c.moveTo(ax2 + 36, cy2 + off); c.lineTo(bx2 - 36, cy2 + off); }, "#4fd1a5", 8);
          /* pulsing electron pair */
          const t2 = (pulse * 1.4 + idx * 0.3) % 1;
          orb(c, ax2 + 40 + t2 * (bx2 - 80 - ax2 - 40), cy2 + off, 5, "#ffd166", false);
        });
        /* length ruler */
        c.strokeStyle = "#41607c"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(ax2, cy2 + 70); c.lineTo(bx2, cy2 + 70);
        c.moveTo(ax2, cy2 + 62); c.lineTo(ax2, cy2 + 78);
        c.moveTo(bx2, cy2 + 62); c.lineTo(bx2, cy2 + 78); c.stroke();
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
        c.fillText(LEN[ord] + " pm", (ax2 + bx2) / 2, cy2 + 96);
        /* sigma/pi labels */
        c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif";
        c.fillText(ord === 1 ? "σ only" : ord === 2 ? "σ + π" : "σ + 2π", 320, 80);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(ord === 1 ? BI("single — longest, weakest", "एकल — सबसे लंबा, कमज़ोर")
          : ord === 2 ? BI("double — shorter, stronger", "दोहरा — छोटा, मज़बूत")
                      : BI("triple — shortest, strongest", "तिगुना — सबसे छोटा, मज़बूत"), 320, 385);
      } else if (mode === "combustion") {
        const unsat = +ranges[0].value === 1;
        /* burner + flame */
        c.fillStyle = "#78909c"; c.fillRect(300, 330, 40, 46);
        c.fillStyle = "#546e7a"; c.fillRect(280, 376, 80, 14);
        const fl = (pulse * 3) % 1;
        c.save();
        c.shadowColor = unsat ? "rgba(255,213,79,.85)" : "rgba(66,165,245,.85)";
        c.shadowBlur = 26;
        if (unsat) {
          /* sooty yellow flame + black particles */
          c.fillStyle = "rgba(255,213,79,.9)";
          c.beginPath();
          c.moveTo(320, 330);
          c.quadraticCurveTo(356, 280, 320, 220 - fl * 14);
          c.quadraticCurveTo(284, 280, 320, 330);
          c.fill();
          c.fillStyle = "rgba(255,241,118,.95)";
          c.beginPath();
          c.moveTo(320, 330);
          c.quadraticCurveTo(342, 296, 320, 262);
          c.quadraticCurveTo(298, 296, 320, 330);
          c.fill();
          c.fillStyle = "#263238";
          for (let k = 0; k < 8; k++) {
            const t2 = ((pulse * 0.7 + k * 0.125) % 1);
            const px2 = 320 + Math.sin(k * 2.4) * (14 + t2 * 40);
            const py2 = 250 - t2 * 150;
            c.beginPath(); c.arc(px2, py2, 4 + t2 * 4, 0, Math.PI * 2); c.fill();
          }
          c.fillStyle = "#5b7893"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("sooty yellow — carbon particles glow", "धुँआँ पीली — कार्बन कण चमकते"), 320, 70);
        } else {
          /* clean blue flame */
          c.fillStyle = "rgba(66,165,245,.9)";
          c.beginPath();
          c.moveTo(320, 330);
          c.quadraticCurveTo(352, 276, 320, 216 - fl * 10);
          c.quadraticCurveTo(288, 276, 320, 330);
          c.fill();
          c.fillStyle = "rgba(100,181,246,.95)";
          c.beginPath();
          c.moveTo(320, 330);
          c.quadraticCurveTo(340, 292, 320, 258);
          c.quadraticCurveTo(300, 292, 320, 330);
          c.fill();
          c.fillStyle = "#90caf9";
          c.beginPath();
          c.moveTo(320, 330);
          c.quadraticCurveTo(330, 308, 320, 292);
          c.quadraticCurveTo(310, 308, 320, 330);
          c.fill();
          c.fillStyle = "#5b7893"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("clean blue — complete combustion", "स्वच्छ नीली — संपूर्ण दहन"), 320, 70);
        }
        c.restore();
        /* equation plate */
        c.fillStyle = "#0a1826"; c.fillRect(120, 96, 400, 54);
        c.strokeStyle = "#41607c"; c.lineWidth = 2; c.strokeRect(120, 96, 400, 54);
        c.fillStyle = "#eaf6ff"; c.font = "700 16px Georgia,serif"; c.textAlign = "center";
        c.fillText(unsat ? "2 C\u2082H\u2082 + 5 O\u2082 \u2192 4 CO\u2082 + 2 H\u2082O"
                         : "CH\u2084 + 2 O\u2082 \u2192 CO\u2082 + 2 H\u2082O", 320, 130);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(unsat ? BI("triple bond \u2014 needs more O\u2082, mixes poorly", "\u0924\u093f\u0917\u0941\u0928\u093e \u092c\u0902\u0927\u0928 \u2014 \u0905\u0927\u093f\u0915 O\u2082, \u092e\u093f\u0936\u094d\u0930\u0923 \u0916\u0930\u093e\u093c")
                        : BI("single bonds \u2014 mixes fully with O\u2082", "\u090f\u0915\u0932 \u092c\u0902\u0927\u0928 \u2014 O\u2082 \u0938\u0947 \u092a\u0942\u0930\u094d\u0923 \u092e\u093f\u0936\u094d\u0930\u0923"), 320, 392);
      } else if (mode === "functional") {
        const kinds = ["alcohol", "acid", "ester"];
        const kind = kinds[+ranges[0].value];
        const GRP = { alcohol: "\u2013OH", acid: "\u2013COOH", ester: "\u2013COO\u2013" };
        const CHAIN = { alcohol: "CH\u2083\u2013CH\u2082\u2013OH", acid: "CH\u2083\u2013COOH", ester: "CH\u2083\u2013COO\u2013CH\u2082CH\u2083" };
        /* carbon chain plate */
        c.fillStyle = "#1d3b52"; c.fillRect(90, 90, 460, 70);
        c.strokeStyle = "#41607c"; c.lineWidth = 2; c.strokeRect(90, 90, 460, 70);
        c.fillStyle = "#eaf6ff"; c.font = "700 18px Georgia,serif"; c.textAlign = "center";
        c.fillText(CHAIN[kind], 320, 133);
        /* big group badge */
        const pulseS = 1 + Math.sin(pulse * 2.4) * 0.05;
        c.save();
        c.translate(320, 250);
        c.scale(pulseS, pulseS);
        c.fillStyle = kind === "alcohol" ? "rgba(67,160,71,.85)" : kind === "acid" ? "rgba(239,83,80,.85)" : "rgba(255,167,38,.9)";
        c.shadowColor = c.fillStyle;
        c.shadowBlur = 18;
        c.beginPath();
        if (kind === "ester") {
          c.rect(-90, -44, 180, 88);
        } else {
          c.ellipse(0, 0, 96, 48, 0, 0, Math.PI * 2);
        }
        c.fill();
        c.shadowBlur = 0;
        c.fillStyle = "#0a1826"; c.font = "700 30px Georgia,serif";
        c.fillText(GRP[kind], 0, 11);
        c.restore();
        /* property icon row */
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
        if (kind === "alcohol") {
          c.fillStyle = "#7fd0ef"; c.beginPath(); c.arc(160, 340, 20, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#0a1826"; c.font = "700 13px Arial,sans-serif"; c.fillText("Na", 160, 345);
          c.fillStyle = "#9fc3dd"; c.fillText(BI("+ Na \u2192 H\u2082 bubbles", "+ Na \u2192 H\u2082 बुद्बुद"), 340, 345);
        } else if (kind === "acid") {
          c.fillStyle = "#ef5350";
          for (let k = 0; k < 3; k++) {
            c.beginPath(); c.arc(140 + k * 26, 340, 7 - k, 0, Math.PI * 2); c.fill();
          }
          c.fillStyle = "#9fc3dd"; c.fillText(BI("litmus red \u00b7 sour taste", "लिटमस लाल \u00b7 खट्टा स्वाद"), 340, 345);
        } else {
          c.strokeStyle = "#ffd166"; c.lineWidth = 3;
          for (let k = 0; k < 3; k++) {
            c.beginPath(); c.arc(150, 340, 10 + k * 10, -0.7, 0.7); c.stroke();
          }
          c.fillStyle = "#9fc3dd"; c.fillText(BI("sweet smell \u2192 perfumes", "मीठी सुगंध \u2192 इत्र"), 340, 345);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(kind === "alcohol" ? "ethanol \u00b7 C\u2082H\u2085OH"
          : kind === "acid" ? "ethanoic acid \u00b7 CH\u2083COOH"
                            : "ethyl ethanoate \u00b7 sweet ester", 320, 392);
      } else if (mode === "homologous") {
        const n = +ranges[0].value;
        /* zigzag carbon chain */
        const seg = 60, x0 = 320 - ((n - 1) * seg) / 2;
        c.strokeStyle = "#4fd1a5"; c.lineWidth = 4; c.fillStyle = "#4fd1a5";
        const pts = [];
        for (let i = 0; i < n; i++) pts.push([x0 + i * seg, 200 + (i % 2 ? -34 : 34)]);
        neon(c, () => {
          for (let i = 1; i < pts.length; i++) {
            c.moveTo(pts[i - 1][0], pts[i - 1][1]);
            c.lineTo(pts[i][0], pts[i][1]);
          }
        }, "#4fd1a5", 4);
        pts.forEach((p2, i) => {
          orb(c, p2[0], p2[1], 16, "#4fd1a5");
          c.fillStyle = "#0a1826"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("C", p2[0], p2[1] + 5);
          c.fillStyle = "#4fd1a5";
          /* H labels */
          c.fillStyle = "#9fc3dd"; c.font = "700 11px Arial,sans-serif";
          c.fillText("H", p2[0], p2[1] - 24);
          c.fillStyle = "#4fd1a5";
        });
        c.fillStyle = "#9fc3dd"; c.font = "600 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("CH₂ repeat unit — +14 u per step", "CH₂ इकाई — हर चरण +14 u"), 320, 320);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("n = " + n, 320, 385);
      } else {
        const soap = +ranges[0].value;
        const micelle = soap >= 40;
        /* grease blob */
        c.fillStyle = "#c9a227";
        c.beginPath();
        const gx2 = 300, gy2 = 210;
        for (let a2 = 0; a2 < Math.PI * 2; a2 += 0.25) {
          const r2 = 60 + Math.sin(a2 * 3 + pulse) * 6;
          const px2 = gx2 + Math.cos(a2) * r2, py2 = gy2 + Math.sin(a2) * r2 * 0.8;
          if (a2 === 0) c.moveTo(px2, py2); else c.lineTo(px2, py2);
        }
        c.closePath(); c.fill();
        /* surfactant molecules: head outward, tail toward grease */
        const heads = micelle ? 14 : Math.round((soap / 100) * 14);
        for (let i = 0; i < heads; i++) {
          const a2 = (i / 14) * Math.PI * 2 + pulse * 0.4;
          const hx2 = gx2 + Math.cos(a2) * 78, hy2 = gy2 + Math.sin(a2) * 64;
          c.strokeStyle = "#9fc3dd"; c.lineWidth = 2;
          c.beginPath();
          c.moveTo(gx2 + Math.cos(a2) * 62, gy2 + Math.sin(a2) * 50);
          c.lineTo(hx2, hy2); c.stroke();
          orb(c, hx2, hy2, 7, "#ef5350", false);
        }
        c.fillStyle = "#9fc3dd"; c.font = "600 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(micelle
          ? BI("micelle: tails in, heads out — grease lifts", "माइसेल: पूँछ भीतर, सिरे बाहर — चिकन उठता")
          : BI("few soap molecules — grease stays", "थोड़े साबुन अणु — चिकन रहता"), 320, 330);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("soap " + soap + "%", 320, 385);
      }
    }
    ranges.forEach(r2 => r2.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Life-process labs — batch 15: photosynthesis + transpiration.
     ============================================================ */
  function lifeLab(mode, body) {
    const lHint = mode === "photo"
      ? BI("Light + CO₂ set the rate — move the sliders.",
           "प्रकाश + CO₂ दर तय करते — स्लाइडर चलाएँ।")
      : mode === "heart"
      ? BI("Blood routes in one loop — deoxygenated out, oxygenated back.",
           "रक्त एक लूप में — ऑक्सीजनरहित बाहर, ऑक्सीजनयुक्त वापस।")
      : mode === "excrete"
      ? BI("Two kingdoms, same job — toss the wastes out.",
           "दो जगत, एक कार — अपशिष्ट बाहर फेंकना।")
      : BI("Dry air and wind pull more vapour out.",
           "शुष्क व हवादार हवा अधिक वाष्प निकालती है।");
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Life process · जीवन क्रिया"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + lHint + '</p><div class="sim-controls"></div>' +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div></div>';
    const labA = body.querySelector(".sim-lab-a");
    const labB = body.querySelector(".sim-lab-b");
    const reads = body.querySelectorAll(".sim-read b");
    const eq = body.querySelector(".sim-eq");
    const chip = body.querySelector(".sim-nature");
    const controls = body.querySelector(".sim-controls");
    const cv = body.querySelector(".sim-canvas"), c = cv && cv.getContext("2d");
    if (!labA || !labB || !eq || !chip || !controls || !c) return;
    let ranges = [], outs = [], segs = [];
    if (mode === "photo") {
      controls.innerHTML =
        '<label class="sim-ctl"><span>' + BI("Light intensity", "प्रकाश तीव्रता") + '</span>' +
        '<input type="range" min="0" max="100" step="1" value="80"><output>80</output></label>' +
        '<div class="sim-seg" role="group" aria-label="CO₂ · CO₂">' +
        '<button type="button" data-co2="low" aria-pressed="false">' + BI("Low CO₂", "कम CO₂") + '</button>' +
        '<button type="button" data-co2="high" aria-pressed="true">' + BI("High CO₂", "अधिक CO₂") + '</button></div>';
      ranges = [...controls.querySelectorAll("input")];
      outs = [...controls.querySelectorAll("output")];
      segs = [...controls.querySelectorAll("[data-co2]")];
    } else if (mode === "digest") {
      controls.innerHTML = '<label class="sim-ctl"><span>' + BI("Alimentary stage", "आहारनल चरण") +
        '</span><input type="range" min="0" max="3" step="1" value="0"><output>Mouth</output></label>';
      ranges = [...controls.querySelectorAll("input")];
      outs = [...controls.querySelectorAll("output")];
    } else if (mode === "resp") {
      controls.innerHTML = '<label class="sim-ctl"><span>' + BI("Breaths per minute", "प्रति मिनट साँसें") +
        '</span><input type="range" min="12" max="30" step="1" value="12"><output>12</output></label>';
      ranges = [...controls.querySelectorAll("input")];
      outs = [...controls.querySelectorAll("output")];
    } else if (mode === "heart") {
      controls.innerHTML = '<label class="sim-ctl"><span>' + BI("Circulation stage", "परिसंचरण चरण") +
        '</span><input type="range" min="0" max="4" step="1" value="0"><output>To lungs</output></label>';
      ranges = [...controls.querySelectorAll("input")];
      outs = [...controls.querySelectorAll("output")];
    } else if (mode === "excrete") {
      controls.innerHTML = '<label class="sim-ctl"><span>' + BI("Route", "मार्ग") +
        '</span><input type="range" min="0" max="3" step="1" value="0"><output>Kidney</output></label>';
      ranges = [...controls.querySelectorAll("input")];
      outs = [...controls.querySelectorAll("output")];
    } else {
      controls.innerHTML = '<div class="sim-seg" role="group" aria-label="Condition · परिस्थिति">' +
        '<button type="button" data-wc="dry" aria-pressed="true">' + BI("Dry", "शुष्क") + '</button>' +
        '<button type="button" data-wc="humid" aria-pressed="false">' + BI("Humid", "आर्द्र") + '</button>' +
        '<button type="button" data-wc="windy" aria-pressed="false">' + BI("Windy", "हवादार") + '</button></div>';
      segs = [...controls.querySelectorAll("[data-wc]")];
    }
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let co2Kind = "high", wcKind = "dry";
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.width = Math.round(LW * scale * dpr);
        cv.height = Math.round(LH * scale * dpr);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      }
    }
    function frame(t) {
      const dt = Math.min(50, t - last); last = t;
      pulse += dt / 1000;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (mode === "heart") {
        const STG = ["To lungs (right side)", "Gas exchange in lungs",
                     "To body (left side)", "Capillary exchange", "Veins return"];
        const STG_HI = ["फेफड़ों की ओर (दायाँ)", "फेफड़ों में गैस विनिमय",
                        "शरीर की ओर (बायाँ)", "कोशिकाओं में विनिमय",
                        "शिराएँ वापस लाती"];
        const WHAT = ["deoxygenated blood enters right atrium",
                      "CO₂ out, O₂ in across thin walls",
                      "left ventricle pumps hard — thick wall",
                      "O₂ and food out, CO₂ in",
                      "low-pressure flow back to right side"];
        const WHAT_HI = ["ऑक्सीजनरहित रक्त दायें अलिंद में",
                         "बाहर CO₂, भीतर O₂ — पतली दीवारें",
                         "बायाँ निलय ज़ोर से — मोटी दीवार",
                         "कोशिकाओं में O₂ व भोजन, CO₂ बाहर",
                         "कम दबाव से दायें हिस्से तक वापसी"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(STG[k], STG_HI[k]);
        reads[0].textContent = BI(WHAT[k], WHAT_HI[k]);
        reads[1].textContent = k === 3 ? BI("single capillary bed does the trade",
                                            "एक कोशिकाजाल विनिमय करता")
          : k === 4 ? BI("valves keep one-way flow", "वाल्व एक-दिशा प्रवाह रखते")
          : BI("double circulation — two loops", "द्वितीयक परिसंचरण — दो लूप");
        labA.textContent = BI("Stage", "चरण");
        labB.textContent = BI("What happens", "क्या होता");
        eq.textContent = STG[k] + " · " + BI("heart as pump", "हृदयंप");
        chip.textContent = BI("heart4 chambers · double circulation",
                              "हृदय4 कक्ष · द्वितीयक परिसंचरण");
        return;
      }
      if (mode === "excrete") {
        const ROUTE = ["Kidney (urine)", "Lungs & skin (CO₂, sweat)",
                       "Stomata (plants — gases)", "Bark & old leaves (plants)"];
        const ROUTE_HI = ["वृक्क (मूत्र)", "फेफड़े व त्वचा (CO₂, पसीना)",
                          "रंध्र (पादप — गैसें", "छाल व पुराने पत्ते (पादप)"];
        const WASTE = ["urea + excess salts filtered from blood",
                       "carbon dioxide and water vapour leave",
                       "CO₂ out, O₂ in — gas exchange",
                       "gums, resins and abscised leaves carry wastes out"];
        const WASTE_HI = ["रक्त से यूरिया + अतिरिक्त लवण छनते",
                          "कार्बन डाइऑक्साइड व जलवाष्प निकलते",
                          "CO₂ बाहर, O₂ अंदर — गैस विनिमय",
                          "राल, गंधक व झड़ते पत्ते अपशिष्ट ले जाते"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(ROUTE[k], ROUTE_HI[k]);
        reads[0].textContent = BI(WASTE[k], WASTE_HI[k]);
        reads[1].textContent = k <= 1 ? BI("human route — kidneys are the main filter",
                                           "मानव मार्ग — वृक्क मुख्य छानक")
          : BI("plants have no kidneys — surfaces do the job",
               "पादप में वृक्क नहीं — सतहें करतीं");
        labA.textContent = BI("Route", "मार्ग");
        labB.textContent = BI("Waste out", "अपशिष्ट बाहर");
        eq.textContent = ROUTE[k] + " → " + BI("out", "बाहर");
        chip.textContent = BI("excretion = waste removal at every level",
                              "उत्सर्जन = हर स्तर पर अपशिष्ट निष्कासन");
        return;
      }
      if (mode === "photo") {
        const light = +ranges[0].value;
        outs[0].textContent = light;
        const rate = (light / 100) * (co2Kind === "high" ? 10 : 4);
        reads[0].textContent = rate.toFixed(1);
        reads[1].textContent = rate > 0 ? BI("Produced", "उत्पादित") : BI("None", "शून्य");
        labA.textContent = BI("Glucose rate (mg/min)", "ग्लूकोज़ दर (mg/min)");
        labB.textContent = BI("Oxygen", "ऑक्सीजन");
        eq.textContent = BI("6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ (light)", "6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ (प्रकाश)");
        chip.textContent = light === 0 ? BI("dark — no photosynthesis", "अँधेरा — कोई प्रकाश संश्लेषण नहीं")
          : co2Kind === "low" ? BI("CO₂ is the limiting factor", "CO₂ सीमक कारक है")
                              : BI("light + CO₂ drive the rate", "प्रकाश + CO₂ दर चलाते");
      } else if (mode === "digest") {
        const st = +ranges[0].value;
        const D = [
          [BI("Mouth", "मुख"), BI("Chewing + amylase", "चबाना + एमाइलेज"), "starch → maltose"],
          [BI("Stomach", "जठर"), BI("Acid + pepsin", "अम्ल + पेप्सिन"), "protein → peptides"],
          [BI("Small intestine", "क्षुद्रांत्र"), BI("Bile + pancreatic juice", "पित्त + अग्न्याशय रस"), "fats/proteins/glucose absorbed"],
          [BI("Large intestine", "बृहदांत्र"), BI("Water absorbed", "जल अवशोषण"), "undigested waste → rectum"]
        ][st];
        outs[0].textContent = BI(["Mouth", "Stomach", "Small intestine", "Large intestine"][st],
                                 ["मुख", "जठर", "क्षुद्रांत्र", "बृहदांत्र"][st]);
        reads[0].textContent = D[0];
        reads[1].textContent = D[1];
        labA.textContent = BI("Organ", "अंग");
        labB.textContent = BI("Action", "क्रिया");
        eq.textContent = D[2];
        chip.textContent = BI("one-way tube — peristalsis pushes food", "एक-दिशीय नली — पेरिस्टाल्सिस भोजन धकेलती");
      } else if (mode === "resp") {
        const rate = +ranges[0].value;
        const vol = (rate * 0.5).toFixed(1);
        outs[0].textContent = rate;
        reads[0].textContent = rate + " /min";
        reads[1].textContent = vol + " L/min";
        labA.textContent = BI("Breath rate", "श्वसन दर");
        labB.textContent = BI("Ventilation", "वायु विनिमय");
        eq.textContent = BI("tidal volume500 mL × rate = minute ventilation", "प्राणतंत्र500 mL × दर = मिनट वेंटिलेशन");
        chip.textContent = rate > 20 ? BI("exercise — faster, deeper breaths", "व्यायाम — तेज़, गहरी साँसें")
                                    : BI("resting rhythm", "विश्राम लय");
      } else {
        const W = { dry: ["100", BI("Fast", "तेज़"), "stomata open — dry air pulls vapour"],
                    humid: ["30", BI("Slow", "धीमा"), "humid air — little gradient"],
                    windy: ["140", BI("Fastest", "सबसे तेज़"), "wind sweeps vapour away"] }[wcKind];
        reads[0].textContent = W[0] + "%";
        reads[1].textContent = W[1];
        labA.textContent = BI("Relative rate", "सापेक्ष दर");
        labB.textContent = BI("Speed", "गति");
        eq.textContent = BI("water lost as vapour through stomata", "पत्तियों के रंध्रों से वाष्प रूप में जल हानि");
        chip.textContent = BI(W[2],
          wcKind === "dry" ? "रंध्र खुले — शुष्क हवा वाष्प खींचती"
          : wcKind === "humid" ? "आर्द्र हवा — कम अंतर" : "हवा वाष्प बहा ले जाती");
      }
    }
    function draw() {
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "heart") {
        const k = +ranges[0].value;
        /* heart body — neon */
        neon(c, () => {
          c.moveTo(320, 300);
          c.bezierCurveTo(210, 230, 230, 120, 320, 170);
          c.bezierCurveTo(410, 120, 430, 230, 320, 300);
        }, "#ef5350", 5);
        /* septum */
        neon(c, () => { c.moveTo(320, 170); c.lineTo(320, 300); }, "#ef5350", 3);
        /* flow arrow by stage — neon */
        neon(c, () => {
          if (k === 0) { c.moveTo(150, 90); c.lineTo(270, 160); }
          else if (k === 1) { c.moveTo(320, 90); c.lineTo(320, 50); }
          else if (k === 2) { c.moveTo(370, 160); c.lineTo(500, 90); }
          else if (k === 3) { c.moveTo(500, 240); c.lineTo(560, 300); }
          else { c.moveTo(560, 330); c.lineTo(430, 330); c.lineTo(390, 300); }
        }, k <= 1 ? "#7fd0ef" : "#4fd1a5", 6);
        const STG = ["right side → lungs", "lungs gas exchange",
                     "left side → body", "capillary trade", "veins return"];
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(STG[k], 320, 350);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("double circulation", "द्वितीयक परिसंचरण"), 320, 385);
        return;
      }
      if (mode === "excrete") {
        const k = +ranges[0].value;
        const ROUTE = ["Kidney", "Lungs & skin", "Stomata", "Bark & leaves"];
        const ROUTE_HI = ["वृक्क", "फेफड़े व त्वचा", "रंध्र", "छाल व पत्ते"];
        if (k === 0) {
          /* nephron-ish bean */
          neon(c, () => c.arc(280, 210, 70, -Math.PI * 0.4, Math.PI * 0.9), "#7fd0ef", 6);
          neon(c, () => c.arc(360, 210, 70, Math.PI * 0.1, Math.PI * 1.4), "#7fd0ef", 6);
          neon(c, () => {
            c.moveTo(300, 150);
            for (let t = 0; t <= 40; t++) c.lineTo(300 + Math.sin(t) * 24, 160 + t * 4);
          }, "#ffd166", 4);
          c.fillStyle = "#4fd1a5"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("filter → tubule → urine", "छानना → नलिका → मूत्र"), 320, 330);
        } else if (k === 1) {
          /* lungs + skin */
          neon(c, () => { c.moveTo(320, 120); c.lineTo(320, 260); }, "#7fd0ef", 5);
          [250, 390].forEach(x2 => {
            neon(c, () => {
              c.moveTo(320, 150);
              c.bezierCurveTo(x2, 140, x2, 260, 320, 250);
            }, "#7fd0ef", 4);
          });
          c.fillStyle = "#4fd1a5"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("CO₂ + vapour out", "CO₂ + वाष्प बाहर"), 320, 330);
        } else if (k === 2) {
          /* leaf with stomata */
          c.fillStyle = "#4fd1a5";
          c.beginPath();
          c.moveTo(320, 120);
          c.bezierCurveTo(430, 170, 430, 280, 320, 300);
          c.bezierCurveTo(210, 280, 210, 170, 320, 120);
          c.fill();
          c.strokeStyle = "#0a1826"; c.lineWidth = 3;
          c.beginPath(); c.moveTo(320, 130); c.lineTo(320, 290); c.stroke();
          c.fillStyle = "#ffd166";
          c.shadowColor = "#ffd166"; c.shadowBlur = 12;
          c.beginPath(); c.ellipse(300, 250, 14, 8, 0, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.ellipse(345, 230, 14, 8, 0, 0, Math.PI * 2); c.fill();
          c.shadowBlur = 0;
          c.fillStyle = "#0a1826"; c.font = "700 10px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("CO₂↑ O₂↓", 320, 340);
        } else {
          /* bark with resin drops */
          c.fillStyle = "#6d4c41"; c.fillRect(270, 100, 100, 240);
          c.strokeStyle = "#4e342e"; c.lineWidth = 3;
          for (let n = 0; n < 6; n++) {
            c.beginPath(); c.moveTo(275, 120 + n * 38); c.lineTo(365, 130 + n * 38); c.stroke();
          }
          orb(c, 378, 170, 10, "#ff9f43");
          orb(c, 380, 230, 13, "#ff9f43");
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("gums & resins carry waste", "राल अपशिष्ट ले जाती"), 320, 370);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI(ROUTE[k], ROUTE_HI[k]), 320, 70);
        return;
      }
      if (mode === "photo") {
        const light = +ranges[0].value;
        /* sun rays scaled by intensity */
        const sunX = 120, sunY = 90;
        orb(c, sunX, sunY, 34, "#ffd166");
        c.strokeStyle = "rgba(255,209,102," + (0.2 + (light / 100) * 0.8) + ")";
        c.lineWidth = 3;
        c.shadowColor = "rgba(255,209,102,.9)";
        c.shadowBlur = 10;
        const rays = Math.round(4 + (light / 100) * 8);
        for (let i = 0; i < rays; i++) {
          const a2 = (i / rays) * Math.PI * 2 + pulse * 0.2;
          c.beginPath();
          c.moveTo(sunX + Math.cos(a2) * 44, sunY + Math.sin(a2) * 44);
          c.lineTo(sunX + Math.cos(a2) * (58 + (light / 100) * 30), sunY + Math.sin(a2) * (58 + (light / 100) * 30));
          c.stroke();
        }
        c.shadowBlur = 0;
        /* leaf */
        c.fillStyle = "#43a047";
        c.beginPath();
        c.moveTo(260, 260);
        c.quadraticCurveTo(340, 140, 470, 210);
        c.quadraticCurveTo(380, 330, 260, 260);
        c.fill();
        c.strokeStyle = "#2e7d32"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(270, 258); c.quadraticCurveTo(370, 230, 460, 212); c.stroke();
        /* CO2 in arrows, O2 out scaled by rate */
        const rate = (light / 100) * (co2Kind === "high" ? 10 : 4);
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        for (let i = 0; i < 3; i++) {
          const t2 = (pulse * 0.5 + i * 0.33) % 1;
          c.globalAlpha = 0.4 + (rate / 10) * 0.6;
          c.fillText("CO₂", 520 - t2 * 60, 300 + i * 24 - t2 * 40);
          c.fillText("O₂", 160 + t2 * 60, 300 + i * 24 - t2 * 40);
          c.globalAlpha = 1;
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("light " + light + "% · " + co2Kind + " CO₂", 320, 385);
      } else if (mode === "transpire") {
        /* tree with vapour puffs scaled by condition */
        const rate = wcKind === "dry" ? 1 : wcKind === "humid" ? 0.3 : 1.4;
        c.fillStyle = "#6d4c41"; c.fillRect(300, 220, 34, 140);
        orb(c, 317, 180, 80, "#2e7d32", false);
        orb(c, 260, 210, 55, "#2e7d32", false);
        orb(c, 375, 210, 55, "#2e7d32", false);
        /* vapour puffs */
        const puffs = Math.round(3 + rate * 6);
        c.fillStyle = "rgba(179,227,255,.85)";
        for (let i = 0; i < puffs; i++) {
          const t2 = (pulse * (0.4 + rate * 0.4) + i / puffs) % 1;
          const px2 = 317 + Math.sin(i * 2.4) * (60 + t2 * 90);
          const py2 = 170 - t2 * 120 - (i % 3) * 18;
          c.globalAlpha = Math.max(0, 0.9 - t2 * 0.9);
          c.beginPath(); c.arc(px2, py2, 8 + t2 * 8, 0, Math.PI * 2); c.fill();
        }
        c.globalAlpha = 1;
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("vapour lost through stomata", "रंध्रों से वाष्प हानि"), 320, 385);
      } else if (mode === "digest") {
        /* alimentary tract with highlighted stage */
        const st = +ranges[0].value;
        const segCol = i2 => (i2 === st ? "#ffd166" : "#546e7a");
        /* tract: mouth → oesophagus → stomach → small intestine → large intestine — neon */
        neon(c, () => c.arc(160, 90, 26, 0, Math.PI * 2), segCol(0), st === 0 ? 8 : 5);
        neon(c, () => { c.moveTo(160, 116); c.lineTo(160, 170); }, segCol(1), st === 1 ? 8 : 5);
        neon(c, () => c.ellipse(180, 210, 55, 42, -0.3, 0, Math.PI * 2), segCol(1), st === 1 ? 8 : 5);
        neon(c, () => {                                                     /* small intestine coils */
          c.moveTo(160, 250);
          for (let i2 = 0; i2 < 5; i2++) {
            c.quadraticCurveTo(120 + (i2 % 2) * 130, 270 + i2 * 22, 190 + (i2 % 2) * 40, 285 + i2 * 20);
          }
        }, segCol(2), st === 2 ? 8 : 5);
        neon(c, () => {                                                     /* large intestine frame */
          c.moveTo(120, 330); c.lineTo(120, 300); c.lineTo(430, 300); c.lineTo(430, 345); c.lineTo(300, 345);
        }, segCol(3), st === 3 ? 8 : 5);
        /* food bolus moving through highlighted region */
        const t2 = (pulse * 0.5) % 1;
        const bolus = [[160, 90], [180, 210], [300, 300], [430, 340]][st];
        orb(c, bolus[0] + Math.sin(t2 * 6) * 8, bolus[1] + Math.cos(t2 * 6) * 6, 9, "#8d6e63");
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("one-way tube — digestion is sequential", "एक-दिशीय नली — पाचन क्रमिक"), 300, 385);
      } else {
        /* respiration: lungs + alveoli exchange scaled by rate */
        const rate = +ranges[0].value;
        const amp = 0.4 + (rate / 30) * 0.6;
        const breath = (Math.sin(pulse * (rate / 9)) + 1) / 2;
        /* trachea — neon */
        neon(c, () => { c.moveTo(320, 60); c.lineTo(320, 150); }, "#90a4ae", 8);
        /* lungs inflate with breath */
        const inflate = 1 + breath * 0.15 * amp;
        c.fillStyle = "rgba(239,83,80,.55)";
        c.shadowColor = "rgba(239,83,80,.8)";
        c.shadowBlur = 16;
        c.beginPath(); c.ellipse(240, 240, 70 * inflate, 110 * inflate, 0.2, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(400, 240, 70 * inflate, 110 * inflate, -0.2, 0, Math.PI * 2); c.fill();
        c.shadowBlur = 0;
        neon(c, () => { c.moveTo(320, 150); c.quadraticCurveTo(280, 170, 250, 190); }, "#ef5350", 3);
        neon(c, () => { c.moveTo(320, 150); c.quadraticCurveTo(360, 170, 390, 190); }, "#ef5350", 3);
        /* gas labels moving with breath */
        c.fillStyle = "#4fd1a5"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
        const inT = breath > 0.5;
        c.fillText(inT ? "O₂ →" : "← O₂", 170, 120);
        c.fillStyle = "#ff8a5c";
        c.fillText(inT ? "← CO₂" : "CO₂ →", 470, 120);
        /* alveoli dots */
        for (let i2 = 0; i2 < 8; i2++) {
          orb(c, 220 + (i2 % 4) * 16, 220 + Math.floor(i2 / 4) * 40 + breath * 6, 6, "#eaf6ff", false);
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
        c.fillText(BI("alveoli: O₂ in, CO₂ out", "अल्वियोलि: O₂ अंदर, CO₂ बाहर"), 320, 385);
      }
    }
    segs.forEach(s2 => s2.addEventListener("click", () => {
      if (mode === "photo") co2Kind = s2.dataset.co2;
      else if (mode === "digest" || mode === "resp") { /* slider only */ }
      else wcKind = s2.dataset.wc;
      segs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    ranges.forEach(r2 => r2.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Pure/atoms showcase labs — batch 12: separation steps +
     conservation-of-mass balance (compileChapter worlds).
     ============================================================ */
  function pureLab(mode, body) {
    const hint = {
      separating: BI("Step by step — each method lifts one component out.",
                     "चरण-दर-चरण — हर विधि एक घटक अलग करती है।"),
      balance: BI("Pour the reaction — the scale never tips.",
                  "अभिक्रिया डालें — तराजू कभी झुकता नहीं।")
    }[mode];
    const ctl = {
      separating: '<label class="sim-ctl"><span>' + BI("Step", "चरण") + '</span>' +
        '<input type="range" min="0" max="3" step="1" value="0"><output>Mixture</output></label>',
      balance: '<label class="sim-ctl"><span>' + BI("Reaction progress", "अभिक्रिया प्रगति") + '</span>' +
        '<input type="range" min="0" max="100" step="1" value="0"><output>0%</output></label>'
    }[mode];
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Separation & mass · पृथक्करण व द्रव्यमान"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + ctl +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div>' +
      '<p class="sim-cap">' + BI("NCERT separation & mass law · पृथक्करण व द्रव्यमान", "पृथक्करण व द्रव्यमान") + '</p>' +
      '</div>';
    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r => r.nextElementSibling);
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    const STEP_NAMES = ["Mixture", "Filtration", "Evaporation", "Condensation"];
    const STEP_NAMES_HI = ["मिश्रण", "निस्यंदन", "वाष्पीकरण", "संघनन"];
    const REMOVED = ["—", "Sand", "Salt", "Water"];
    const REMOVED_HI = ["—", "रेत", "नमक", "जल"];

    function update() {
      if (mode === "separating") {
        const s = +ranges[0].value;
        outs[0].textContent = BI(STEP_NAMES[s], STEP_NAMES_HI[s]);
        reads[0].textContent = BI(STEP_NAMES[s], STEP_NAMES_HI[s]);
        reads[1].textContent = BI(REMOVED[s], REMOVED_HI[s]);
        labA.textContent = BI("Method", "विधि");
        labB.textContent = BI("Component out", "निकला घटक");
        eq.textContent = BI("sand+salt+water → filter → evaporate → condense",
                            "रेत+नमक+जल → निस्यंद → वाष्प → संघनन");
        chip.textContent = s === 0 ? BI("one mixture, three components", "एक मिश्रण, तीन घटक")
          : s === 3 ? BI("water recovered — all three separated", "जल वापस — तीनों अलग")
                    : BI(STEP_NAMES[s] + " removes " + REMOVED[s], STEP_NAMES_HI[s] + " " + REMOVED_HI[s] + " अलग करती");
      } else {
        const p = +ranges[0].value;
        outs[0].textContent = p + "%";
        const left = 8 * (1 - p / 100), right = 8 * (p / 100);
        reads[0].textContent = left.toFixed(1) + " g";
        reads[1].textContent = right.toFixed(1) + " g";
        labA.textContent = BI("Reactants left", "शेष अभिकारक");
        labB.textContent = BI("Product formed", "बना उत्पाद");
        eq.textContent = BI("4 g Fe +4 g S →8 g FeS (total8.0 g)",
                            "4 g Fe +4 g S →8 g FeS (कुल8.0 g)");
        chip.textContent = BI("before total = after total — mass conserved",
                              "पहले कुल = बाद में कुल — द्रव्यमान संरक्षित");
      }
    }
    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "separating") {
        const s = +ranges[0].value;
        /* source beaker with mixture */
        c.strokeStyle = "#41607c"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(70, 130); c.lineTo(70, 320); c.lineTo(170, 320); c.lineTo(170, 130); c.stroke();
        c.fillStyle = "rgba(159,195,221,.35)";
        c.fillRect(71, 180, 98, 139);
        /* undissolved sand dots */
        c.fillStyle = "#c8a35a";
        for (let i = 0; i < 8; i++) c.fillRect(80 + ((i * 37) % 80), 290 - ((i * 13) % 24), 5, 5);
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("mixture", "मिश्रण"), 120, 118);
        /* apparatus per step */
        if (s === 1) {
          /* funnel + filter paper */
          neon(c, () => {
            c.moveTo(300, 120); c.lineTo(430, 120); c.lineTo(372, 220);
            c.lineTo(372, 260); c.lineTo(358, 260); c.lineTo(358, 220); c.closePath();
          }, "#eaf6ff", 3);
          c.fillStyle = "#f2ead6";
          c.beginPath(); c.moveTo(306, 126); c.lineTo(424, 126); c.lineTo(370, 214);
          c.lineTo(360, 214); c.closePath(); c.fill();
          c.fillStyle = "#c8a35a"; /* trapped sand */
          c.beginPath(); c.moveTo(340, 180); c.lineTo(390, 180); c.lineTo(370, 210); c.closePath(); c.fill();
          /* clear filtrate beaker */
          neon(c, () => {
            c.moveTo(330, 280); c.lineTo(330, 350); c.lineTo(410, 350); c.lineTo(410, 280);
          }, "#5b87a8", 3);
          c.fillStyle = "rgba(127,208,239,.4)";
          c.fillRect(331, 300, 78, 49);
          c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("sand stays on paper", "रेत कागज़ पर"), 365, 100);
        } else if (s === 2) {
          /* burner + flask evaporating */
          neon(c, () => c.arc(365, 230, 60, 0.6, Math.PI - 0.6, true), "#eaf6ff", 3);
          neon(c, () => { c.moveTo(305, 230); c.lineTo(305, 160); }, "#eaf6ff", 3);
          neon(c, () => { c.moveTo(425, 230); c.lineTo(425, 160); }, "#eaf6ff", 3);
          c.fillStyle = "rgba(255,138,90,.4)";
          c.beginPath(); c.arc(365, 245, 52, 0, Math.PI); c.fill();
          /* flame */
          const fl = 18 + Math.sin(pulse * 8) * 5;
          c.fillStyle = "#ff8a5c";
          c.shadowColor = "rgba(255,138,90,.9)"; c.shadowBlur = 18;
          c.beginPath();
          c.moveTo(365, 350); c.quadraticCurveTo(345, 320, 365, 350 - fl);
          c.quadraticCurveTo(385, 320, 365, 350); c.fill();
          c.shadowBlur = 0;
          /* steam */
          c.fillStyle = "rgba(200,214,226,.7)";
          for (let i = 0; i < 5; i++) {
            const t2 = ((pulse * 0.6 + i * 0.2) % 1);
            c.beginPath(); c.arc(365 + Math.sin(t2 * 6 + i) * 14, 150 - t2 * 70, 6, 0, Math.PI * 2); c.fill();
          }
          c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("salt stays behind", "नमक पीछे रहता"), 365, 100);
        } else if (s === 3) {
          /* condensation collector */
          neon(c, () => { c.moveTo(280, 140); c.lineTo(380, 140); c.lineTo(470, 240); }, "#eaf6ff", 3);
          neon(c, () => { c.moveTo(300, 160); c.lineTo(380, 160); c.lineTo(455, 240); }, "#eaf6ff", 3);
          /* cooling droplets */
          c.fillStyle = "rgba(127,208,239,.9)";
          for (let i = 0; i < 7; i++) {
            const t2 = ((pulse * 0.5 + i * 0.14) % 1);
            c.beginPath(); c.arc(310 + i * 20, 165 + t2 * 10, 4, 0, Math.PI * 2); c.fill();
          }
          /* collected water */
          neon(c, () => {
            c.moveTo(430, 260); c.lineTo(430, 350); c.lineTo(520, 350); c.lineTo(520, 260);
          }, "#5b87a8", 3);
          c.fillStyle = "rgba(127,208,239,.45)";
          c.fillRect(431, 290, 88, 59);
          c.fillStyle = "#7fd0ef"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("pure water", "शुद्ध जल"), 475, 246);
        } else {
          c.fillStyle = "#5b7893"; c.font = "600 13px Arial,sans-serif";
          c.fillText(BI("sand + salt + water in one beaker", "एक बेकर में रेत + नमक + जल"), 360, 220);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("each step removes one component", "हर चरण एक घटक हटाता"), 330, 385);
      } else {
        const p = +ranges[0].value;
        const left = 8 * (1 - p / 100), right = 8 * (p / 100);
        /* beam stays level — mass conserved */
        const cx2 = 320, pivotY = 210;
        c.fillStyle = "#8fb7a0";
        c.beginPath(); c.moveTo(cx2, pivotY); c.lineTo(cx2 - 30, pivotY + 70); c.lineTo(cx2 + 30, pivotY + 70);
        c.closePath(); c.fill();
        neon(c, () => { c.moveTo(140, pivotY); c.lineTo(500, pivotY); }, "#eaf6ff", 6);
        /* pans */
        function pan(px2, grams, col) {
          c.strokeStyle = "#eaf6ff"; c.lineWidth = 3;
          c.beginPath(); c.moveTo(px2, pivotY); c.lineTo(px2, pivotY + 60); c.stroke();
          c.beginPath(); c.moveTo(px2 - 70, pivotY + 60); c.lineTo(px2 + 70, pivotY + 60); c.stroke();
          const h2 = Math.max(2, (grams / 8) * 54);
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(px2 - 58, pivotY + 60);
          c.lineTo(px2 + 58, pivotY + 60);
          c.lineTo(px2 + 40, pivotY + 60 - h2);
          c.lineTo(px2 - 40, pivotY + 60 - h2);
          c.closePath(); c.fill();
          c.fillStyle = "#eaf6ff"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(grams.toFixed(1) + " g", px2, pivotY + 100);
        }
        pan(140, left, "#90a4ae"); /* reactants grey-ish */
        pan(500, right, "#ffd166"); /* FeS gold */
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
        c.fillText(BI("reactants", "अभिकारक"), 140, 140);
        c.fillText(BI("FeS product", "FeS उत्पाद"), 500, 140);
        /* reaction arrow */
        neon(c, () => { c.moveTo(240, 330); c.lineTo(400, 330); }, "#4fd1a5", 3);
        c.fillStyle = "#4fd1a5"; c.shadowColor = "#4fd1a5"; c.shadowBlur = 8;
        c.beginPath(); c.moveTo(400, 330); c.lineTo(388, 323); c.lineTo(388, 337); c.closePath(); c.fill();
        c.shadowBlur = 0;
        c.font = "700 13px Arial,sans-serif";
        c.fillText("Fe + S", 320, 318);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("beam level — total mass never changes", "तराजू समतल — कुल द्रव्यमान नहीं बदलता"), 320, 385);
      }
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      pulse += dt;
      draw();
      raf = requestAnimationFrame(frame);
    }
    ranges.forEach(r2 => r2.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Earth & diversity labs — batch 11: taxonomic hierarchy stepper,
     EM spectrum wavelength slider, water-cycle animation.
     ============================================================ */
  function earthLab(mode, body) {
    const RANKS = ["Kingdom", "Phylum", "Class", "Order", "Family", "Genus", "Species"];
    const RANKS_HI = ["जगत", "संघ", "वर्ग", "गण", "कुल", "वंश", "प्रजाति"];
    const HUMAN = ["Animalia", "Chordata", "Mammalia", "Primates", "Hominidae", "Homo", "Homo sapiens"];
    const hint = {
      taxonomy: BI("Zoom in — each step narrows the group to one species.",
                   "ज़ूम इन — हर चरण एक प्रजाति तक सँकुचित।"),
      em: BI("Slide the wavelength — gamma to radio, one family.",
             "तरंगदैर्ध्य सरकाएँ — गामा से रेडियो, एक ही परिवार।"),
      water: BI("Turn up the sun — evaporation feeds the clouds and rain.",
                "सूर्य बढ़ाएँ — वाष्पीकरण बादल और वर्षा भरता है।"),
      wind: BI("Warm air rises, cool air sinks — the belts start moving.",
               "गर्म हवा ऊपर, ठंडी नीचे — पट्टियाँ चलने लगती।"),
      cycles: BI("Bacteria fix it, plants take it, decay returns it.",
                 "जीव इसे स्थिर करते, पादप लेते, सड़न लौटाती।")
    }[mode];
    const ctl = {
      taxonomy: '<label class="sim-ctl"><span>' + BI("Rank (zoom in)", "स्तर (ज़ूम इन)") + '</span>' +
        '<input type="range" min="0" max="6" step="1" value="0"><output>Kingdom</output></label>',
      em: '<label class="sim-ctl"><span>' + BI("Wavelength position", "तरंगदैर्ध्य स्थान") + '</span>' +
        '<input type="range" min="0" max="100" step="1" value="38"><output>38</output></label>',
      water: '<label class="sim-ctl"><span>' + BI("Sun heating", "सूर्य ताप") + '</span>' +
        '<input type="range" min="0" max="100" step="1" value="40"><output>40</output></label>',
      wind: '<label class="sim-ctl"><span>' + BI("Latitude belt", "अक्षांश पट्टी") + '</span>' +
        '<input type="range" min="0" max="3" step="1" value="0"><output>Equator</output></label>',
      cycles: '<label class="sim-ctl"><span>' + BI("Cycle stage", "चक्र चरण") + '</span>' +
        '<input type="range" min="0" max="5" step="1" value="0"><output>N₂ in air</output></label>'
    }[mode];
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Earth science demo · पृथ्वी विज्ञान"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + ctl +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div>' +
      '<p class="sim-cap">' + BI("NCERT geography & diversity · भूगोल व विविधता", "भूगोल व विविधता") + '</p>' +
      '</div>';
    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r => r.nextElementSibling);
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;

    function fmtLen(m2) {
      if (m2 >= 1000) return (m2 / 1000).toFixed(1) + " km";
      if (m2 >= 1) return m2.toFixed(1) + " m";
      if (m2 >= 1e-3) return (m2 * 1e3).toFixed(1) + " mm";
      if (m2 >= 1e-6) return (m2 * 1e6).toFixed(1) + " µm";
      if (m2 >= 1e-9) return (m2 * 1e9).toFixed(1) + " nm";
      if (m2 >= 1e-12) return (m2 * 1e12).toFixed(1) + " pm";
      return m2.toExponential(1) + " m";
    }
    function fmtHz(f2) {
      if (f2 >= 1e12) return (f2 / 1e12).toFixed(1) + " THz";
      if (f2 >= 1e9) return (f2 / 1e9).toFixed(1) + " GHz";
      if (f2 >= 1e6) return (f2 / 1e6).toFixed(1) + " MHz";
      if (f2 >= 1e3) return (f2 / 1e3).toFixed(1) + " kHz";
      return f2.toFixed(1) + " Hz";
    }
    function bandOf(l2) {
      if (l2 < 1e-11) return ["Gamma", "गामा"];
      if (l2 < 1e-8) return ["X-ray", "एक्स-रे"];
      if (l2 < 4e-7) return ["Ultraviolet", "पराबैंगनी"];
      if (l2 < 7e-7) return ["Visible", "दृश्य"];
      if (l2 < 1e-3) return ["Infrared", "अवरक्त"];
      if (l2 < 1) return ["Microwave", "सूक्ष्मतरंग"];
      return ["Radio", "रेडियो"];
    }
    function update() {
      if (mode === "wind") {
        const BELTS = ["Equator (0°)", "Subtropical (30°)", "Subpolar (60°)", "Pole (90°)"];
        const PRESS = ["low — air rises", "high — air sinks", "low — air rises", "high — air sinks"];
        const WINDS = ["doldrums · calm", "trade winds → equator",
                       "westerlies → pole", "polar easterlies"];
        const WINDS_HI = ["शांत द्रोणांतरिका", "व्यापारी पवन → भूमध्य",
                          "पश्चिमोत्तरी → ध्रुव", "ध्रुवीय पूर्वी"];
        const b = +ranges[0].value;
        outs[0].textContent = BI(BELTS[b], BELTS[b]);
        reads[0].textContent = BI(PRESS[b], PRESS[b]);
        reads[1].textContent = BI(WINDS[b], WINDS_HI[b]);
        labA.textContent = BI("Pressure", "दाब");
        labB.textContent = BI("Wind belt", "पवन पट्टी");
        eq.textContent = "warm ↑ = low P · cool ↓ = high P · wind blows high → low";
        chip.textContent = BI("differential heating drives every wind",
                              "भिन्न तापन हर पवन चलाता");
        return;
      }
      if (mode === "cycles") {
        const STAGE = ["N₂ in air", "Fixation", "Ammonification", "Nitrification",
                       "Uptake", "Return"];
        const STAGE_HI = ["वायु में N₂", "नाइट्रोजन स्थिरीकरण", "अमोनिफ़िकेशन",
                          "नाइट्रिफ़िकेशन", "अवशोषण", "वापसी"];
        const WHO = ["78% of atmosphere", "Rhizobium · lightning",
                     "decomposers → NH₃", "nitrifying bacteria → NO₃⁻",
                     "roots make proteins", "denitrifiers → N₂"];
        const WHO_HI = ["वायुमंडल का78%", "राइज़ोबियम · विद्युत",
                        "अपघटक → NH₃", "नाइट्रीकारक जीव → NO₃⁻",
                        "जड़ें प्रोटीन बनाती", "नाइट्रीकारक → N₂"];
        const st = +ranges[0].value;
        outs[0].textContent = BI(STAGE[st], STAGE_HI[st]);
        reads[0].textContent = BI(WHO[st], WHO_HI[st]);
        reads[1].textContent = st === 5 ? BI("closes the loop", "चक्र बंद करता")
                                        : BI("next → " + STAGE[st + 1], "आगे → " + STAGE_HI[st + 1]);
        labA.textContent = BI("Actor", "कर्ता");
        labB.textContent = BI("Next", "आगे");
        eq.textContent = "N₂ → NH₃ → NO₃⁻ → proteins → N₂ (fixed, used, returned)";
        chip.textContent = BI("no fertiliser, no life — bacteria do the heavy lifting",
                              "खाद नहीं, जीवन नहीं — जीव भार उठाते");
        return;
      }
      if (mode === "taxonomy") {
        const r2 = +ranges[0].value;
        outs[0].textContent = BI(RANKS[r2], RANKS_HI[r2]);
        reads[0].textContent = BI(RANKS[r2], RANKS_HI[r2]);
        reads[1].textContent = HUMAN[r2];
        labA.textContent = BI("Rank", "स्तर");
        labB.textContent = BI("Human example", "मानव उदाहरण");
        eq.textContent = BI(RANKS.join(" → "), RANKS_HI.join(" → "));
        chip.textContent = r2 === 6 ? BI("binomial name — one species only", "द्विपद नाम — केवल एक प्रजाति")
          : BI("each step includes the one below", "हर चरण नीचे वाले को समाहित करता");
      } else if (mode === "em") {
        const s = +ranges[0].value;
        outs[0].textContent = s;
        const lam = Math.pow(10, -12 + s * 0.15);
        const f2 = 3e8 / lam;
        reads[0].textContent = fmtLen(lam);
        reads[1].textContent = bandOf(lam)[0];
        labA.textContent = BI("Wavelength λ", "तरंगदैर्ध्य λ");
        labB.textContent = BI("Band", "पट्टी");
        eq.textContent = BI("c = λ f → f = " + fmtHz(f2), "c = λ f → f = " + fmtHz(f2));
        chip.textContent = BI(bandOf(lam)[0] + " waves — " + fmtLen(lam),
                              bandOf(lam)[1] + " तरंगें — " + fmtLen(lam));
      } else {
        const sun = +ranges[0].value;
        outs[0].textContent = sun;
        const evap = sun * 0.5, rain = sun * 0.4;
        reads[0].textContent = evap.toFixed(1) + " mm/day";
        reads[1].textContent = rain.toFixed(1) + " mm/day";
        labA.textContent = BI("Evaporation", "वाष्पीकरण");
        labB.textContent = BI("Rainfall", "वर्षा");
        eq.textContent = BI("sun → evaporation → clouds → rain → collection",
                            "सूर्य → वाष्पीकरण → बादल → वर्षा → संचय");
        chip.textContent = sun === 0 ? BI("no sun — cycle paused", "सूर्य नहीं — चक्र रुका")
          : sun >= 80 ? BI("strong heating — heavy cycle", "तेज़ ताप — तीव्र चक्र")
                      : BI("steady flow of water", "जल की स्थिर धारा");
      }
    }
    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "wind") {
        const b = +ranges[0].value;
        /* sun + earth cross-section */
        orb(c, 70, 90, 36, "#ffd166");
        c.fillStyle = "#1565c0";
        c.beginPath(); c.arc(360, 230, 150, 0, Math.PI * 2); c.fill();
        neon(c, () => c.arc(360, 230, 150, 0, Math.PI * 2), "#9fc3dd", 3);
        /* latitude belts:0/30/60/90 → y offsets */
        const yB = [230, 155, 95, 60][b];
        const hot = b === 0 || b === 2;
        neon(c, () => { c.moveTo(220, yB); c.lineTo(500, yB); }, hot ? "#ff8a5c" : "#7fd0ef", 5);
        /* convection arrows at belt */
        if (hot) {
          neon(c, () => { c.moveTo(360, yB + 30); c.lineTo(360, yB - 30); }, "#ff8a5c", 4);
          neon(c, () => {
            c.moveTo(360, yB - 30); c.lineTo(352, yB - 18);
            c.moveTo(360, yB - 30); c.lineTo(368, yB - 18);
          }, "#ff8a5c", 4);
          c.fillStyle = "#ff8a5c"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("rises → LOW", 470, yB - 14);
        } else {
          neon(c, () => { c.moveTo(360, yB - 30); c.lineTo(360, yB + 30); }, "#7fd0ef", 4);
          neon(c, () => {
            c.moveTo(360, yB + 30); c.lineTo(352, yB + 18);
            c.moveTo(360, yB + 30); c.lineTo(368, yB + 18);
          }, "#7fd0ef", 4);
          c.fillStyle = "#7fd0ef"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("sinks → HIGH", 470, yB + 24);
        }
        /* surface wind arrow toward low */
        const wy = b === 3 ? 340 : yB + 60;
        neon(c, () => { c.moveTo(260, wy); c.lineTo(440, wy); }, "#ffd166", 4);
        neon(c, () => {
          c.moveTo(440, wy); c.lineTo(428, wy - 8);
          c.moveTo(440, wy); c.lineTo(428, wy + 8);
        }, "#ffd166", 4);
        c.fillStyle = "#ffd166"; c.font = "700 12px Arial,sans-serif";
        c.fillText("surface wind", 350, wy - 12);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("pressure belts from differential heating", "भिन्न तापन से दाब पट्टियाँ"), 320, 385);
        return;
      }
      if (mode === "cycles") {
        const st = +ranges[0].value;
        /* cycle ring */
        const cx2 = 320, cy2 = 220, R2 = 130;
        neon(c, () => c.arc(cx2, cy2, R2, 0, Math.PI * 2), "#5b87a8", 4);
        const NODES = ["N₂", "NH₃", "NO₃⁻", "plants", "animals", "N₂"];
        const NODES_HI = ["N₂", "NH₃", "NO₃⁻", "पादप", "जीव", "N₂"];
        for (let n = 0; n < 6; n++) {
          const a2 = -Math.PI / 2 + (n / 6) * Math.PI * 2;
          const x2 = cx2 + Math.cos(a2) * R2;
          const y2 = cy2 + Math.sin(a2) * R2;
          const active = n === st || (st === 5 && n === 5);
          if (active) {
            orb(c, x2, y2, 30, "#ffd166");
            c.strokeStyle = "#eaf6ff"; c.lineWidth = 3;
            c.beginPath(); c.arc(x2, y2, 30, 0, Math.PI * 2); c.stroke();
          } else {
            c.fillStyle = "#2c4a63";
            c.beginPath(); c.arc(x2, y2, 24, 0, Math.PI * 2); c.fill();
          }
          c.fillStyle = active ? "#0a1826" : "#9fc3dd";
          c.font = (active ? "700 " : "600 ") + "12px Arial,sans-serif";
          c.textAlign = "center";
          c.fillText(BI(NODES[n], NODES_HI[n]), x2, y2 + 4);
          /* direction arrow along ring */
          const a3 = a2 + Math.PI / 6;
          const ax2 = cx2 + Math.cos(a3) * R2;
          const ay2 = cy2 + Math.sin(a3) * R2;
          neon(c, () => c.arc(cx2, cy2, R2, a3 - 0.12, a3 + 0.12), "#4fd1a5", 3);
        }
        /* centre label */
        c.fillStyle = "#4fd1a5"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("nitrogen cycle", "नाइट्रोजन चक्र"), cx2, cy2 - 6);
        c.fillStyle = "#9fc3dd"; c.font = "600 12px Arial,sans-serif";
        c.fillText(["air", "fix", "soil", "grow", "eat", "return"][st], cx2, cy2 + 18);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("fixed → used → returned", "स्थिर → उपयोग → वापसी"), 320, 385);
        return;
      }
      if (mode === "taxonomy") {
        const r2 = +ranges[0].value;
        /* nested rectangles: rank0 outermost … rank6 innermost */
        for (let i = 0; i < 7; i++) {
          const w2 = 560 - i * 72, h2 = 320 - i * 40;
          const x2 = 320 - w2 / 2, y2 = 210 - h2 / 2;
          const active = i === r2;
          if (active) {
            c.fillStyle = "rgba(255,209,102,.12)"; c.fillRect(x2, y2, w2, h2);
            c.save(); c.shadowColor = "#ffd166"; c.shadowBlur = 14;
            c.strokeStyle = "#ffd166"; c.lineWidth = 4;
            c.strokeRect(x2, y2, w2, h2); c.restore();
          } else {
            c.strokeStyle = "#2c4a63"; c.lineWidth = 2;
            c.strokeRect(x2, y2, w2, h2);
          }
          if (i <= r2 + 1 && i < 7) {
            c.fillStyle = active ? "#ffd166" : "#5b7893";
            c.font = active ? "700 13px Arial,sans-serif" : "600 11px Arial,sans-serif";
            c.textAlign = "left";
            c.fillText(BI(RANKS[i], RANKS_HI[i]), x2 + 8, y2 + 16);
          }
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(HUMAN[r2], 320, 216);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("kingdom → species:7 ranks of classification", "जगत → प्रजाति: वर्गीकरण के7 स्तर"), 320, 385);
      } else if (mode === "em") {
        const s = +ranges[0].value;
        const lam = Math.pow(10, -12 + s * 0.15);
        /* spectrum bar with7 band colours */
        const bands = [["#6a1b9a", 0, 14], ["#1565c0", 14, 30], ["#7cb342", 30, 40],
                       ["#ffd166", 40, 52], ["#ef6c00", 52, 66], ["#26a69a", 66, 82], ["#c62828", 82, 100]];
        bands.forEach(b2 => {
          c.fillStyle = b2[0];
          c.fillRect(50 + b2[1] * 5.4, 250, (b2[2] - b2[1]) * 5.4, 44);
        });
        c.strokeStyle = "#eaf6ff"; c.lineWidth = 2;
        c.strokeRect(50, 250, 540, 44);
        /* marker */
        const mx2 = 50 + s * 5.4;
        c.strokeStyle = "#ffffff"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(mx2, 240); c.lineTo(mx2, 304); c.stroke();
        c.fillStyle = "#ffffff"; c.beginPath(); c.arc(mx2, 232, 7, 0, Math.PI * 2); c.fill();
        /* live wave above: cycles grow to the right (short λ left) */
        const cycles = 3 + s * 0.55;
        neon(c, () => {
          for (let x2 = 50; x2 <= 590; x2 += 3) {
            const t2 = (x2 - 50) / 540;
            const y2 = 150 - Math.sin(t2 * cycles * Math.PI * 2 + pulse * 5) * (50 - t2 * 20);
            if (x2 === 50) c.moveTo(x2, y2); else c.lineTo(x2, y2);
          }
        }, "#7fd0ef", 3);
        /* band labels */
        c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("γ", 75, 320); c.fillText("X", 140, 320); c.fillText("UV", 205, 320);
        c.fillText("VIS", 268, 320); c.fillText("IR", 345, 320); c.fillText("µW", 430, 320); c.fillText("RADIO", 545, 320);
        const f2 = 3e8 / lam;
        c.fillStyle = "#ffd166"; c.font = "700 15px Arial,sans-serif";
        c.fillText(fmtLen(lam) + " · " + fmtHz(f2), 320, 70);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("same wave, different scales — one spectrum", "वही तरंग, अलग पैमाने — एक वर्णक्रम"), 320, 385);
      } else {
        const sun = +ranges[0].value;
        /* sun */
        c.fillStyle = "#ffd166"; c.globalAlpha = 0.35 + sun / 200;
        c.beginPath(); c.arc(90, 80, 44, 0, Math.PI * 2); c.fill();
        c.globalAlpha = 1;
        c.strokeStyle = "#ffd166"; c.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
          const a2 = (i / 8) * Math.PI * 2 + pulse * 0.2;
          c.beginPath();
          c.moveTo(90 + Math.cos(a2) * 52, 80 + Math.sin(a2) * 52);
          c.lineTo(90 + Math.cos(a2) * 64, 80 + Math.sin(a2) * 64);
          c.stroke();
        }
        /* ocean */
        c.fillStyle = "rgba(21,101,192,.55)";
        c.fillRect(40, 300, 560, 80);
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "left";
        c.fillText(BI("ocean / ground water", "महासागर / भूजल"), 56, 360);
        /* evaporating droplets rising ∝ sun */
        const evapN = Math.round(sun / 8);
        c.fillStyle = "rgba(127,208,239,.9)";
        for (let i = 0; i < evapN; i++) {
          const t2 = ((pulse * (0.25 + sun / 260) + i * 0.13) % 1);
          const ex2 = 90 + ((i * 71) % 460);
          const ey2 = 300 - t2 * 200;
          c.beginPath(); c.arc(ex2, ey2, 4, 0, Math.PI * 2); c.fill();
        }
        /* cloud grows with sun */
        const cw = 60 + sun * 0.9;
        c.fillStyle = "rgba(200,214,226," + (0.4 + sun / 160) + ")";
        c.beginPath();
        c.arc(330, 130, cw * 0.35, 0, Math.PI * 2);
        c.arc(330 - cw * 0.3, 142, cw * 0.28, 0, Math.PI * 2);
        c.arc(330 + cw * 0.3, 142, cw * 0.3, 0, Math.PI * 2);
        c.fill();
        /* rain when sun >40 */
        if (sun > 40) {
          c.strokeStyle = "rgba(127,208,239,.85)"; c.lineWidth = 2;
          const drops = Math.round((sun - 40) / 6) + 1;
          for (let i = 0; i < drops; i++) {
            const t2 = ((pulse * 1.4 + i * 0.21) % 1);
            const rx2 = 330 - cw * 0.4 + ((i * 37) % Math.round(cw * 0.8));
            const ry2 = 175 + t2 * 120;
            c.beginPath(); c.moveTo(rx2, ry2); c.lineTo(rx2 - 3, ry2 + 12); c.stroke();
          }
        }
        /* cycle arrows */
        c.strokeStyle = "#4fd1a5"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(560, 280); c.quadraticCurveTo(600, 180, 540, 120); c.stroke();
        c.beginPath(); c.moveTo(160, 120); c.quadraticCurveTo(120, 200, 150, 290); c.stroke();
        c.fillStyle = "#4fd1a5"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("evaporation", "वाष्पीकरण"), 575, 210);
        c.fillText(BI("precipitation", "वर्षा"), 130, 210);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("collection → heating → clouds → rain", "संचय → ताप → बादल → वर्षा"), 330, 385);
      }
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      pulse += dt;
      draw();
      raf = requestAnimationFrame(frame);
    }
    ranges.forEach(r2 => r2.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Reproduction labs — batch 10: mitosis vs meiosis stages,
     crossing-over variation, self/cross pollination.
     ============================================================ */
  function bioLab(mode, body, options) {
    const opts = options || {};
    const initialDivision = opts.kind === "meiosis" ? "meiosis" : "mitosis";
    const initialStage = Math.max(0, Math.min(4, Number.isFinite(+opts.stage) ? +opts.stage : 1));
    const STAGES = ["Interphase", "Prophase", "Metaphase", "Anaphase", "Telophase"];
    const STAGES_HI = ["इंटरफेज़", "प्रोफेज़", "मेटाफेज़", "अनाफेज़", "टेलोफेज़"];
    const hint = {
      division: BI("One division or two — watch the chromosomes line up and split.",
                   "एक विभाजन या दो — गुणसूत्रों की कतार और विभाजन देखें।"),
      variation: BI("Crossing over shuffles genes — more crossovers, more variety.",
                    "आनुवंशिक पुनर्व्यवस्था — अधिक क्रॉसओवर, अधिक विविधता।"),
      pollination: BI("Same flower or another plant — pollen decides the offspring.",
                      "वही फूल या दूसरा पौधा — पराग ही संतान तय करता।"),
      fission: BI("One parent splits — or a bud grows and drops off.",
                  "एक माता-पिता बँटता — या कली बनकर अलग होती।"),
      veg: BI("A piece of the parent grows into a new plant.",
              "माता-पिता का टुकड़ा नया पौधा बनता।"),
      animals: BI("Frog to tadpole to frog — or fertilisation held inside.",
                  "मेंढक → टैडपोल → मेंढक — या भीतर निषेचन।"),
      human: BI("Textbook schematic of human reproduction — systems, cells, sequence.",
                "मानव प्रजनन की पाठ्यक्रम-आधारित रूपरेखा — तंत्र, कोशिकाएँ, क्रम।"),
      health: BI("Protection is a method, not a myth — know the options.",
                 "सुरक्षा विधि है, अफ़वाह नहीं — विकल्प जानें।"),
      evolution: BI("Evidence stacks up — homologues, fossils, embryos, selection.",
                    "प्रमाण जुटते — समरूप अंग, जीवाश्म, भ्रूण, चयन।")
    }[mode];
    let controls = "";
    if (mode === "animals") controls =
      '<label class="sim-ctl"><span>' + BI("Life stage", "जीवन चरण") + '</span>' +
      '<input type="range" min="0" max="4" step="1" value="0"><output>Fertilisation</output></label>';
    if (mode === "human") controls =
      '<label class="sim-ctl"><span>' + BI("Stage", "चरण") + '</span>' +
      '<input type="range" min="0" max="7" step="1" value="0"><output>Puberty</output></label>';
    if (mode === "health") controls =
      '<label class="sim-ctl"><span>' + BI("Topic", "विषय") + '</span>' +
      '<input type="range" min="0" max="3" step="1" value="0"><output>Contraception</output></label>';
    if (mode === "evolution") controls =
      '<label class="sim-ctl"><span>' + BI("Evidence", "प्रमाण") + '</span>' +
      '<input type="range" min="0" max="4" step="1" value="0"><output>Natural selection</output></label>';
    if (mode === "division") controls =
      '<div class="sim-seg" role="group" aria-label="Division type · विभाजन प्रकार">' +
      '<button type="button" data-dv="mitosis" aria-pressed="' + (initialDivision === "mitosis") + '">' + BI("Mitosis", "समसूत्री") + '</button>' +
      '<button type="button" data-dv="meiosis" aria-pressed="' + (initialDivision === "meiosis") + '">' + BI("Meiosis", "अर्धसूत्री") + '</button></div>' +
      '<label class="sim-ctl"><span>' + BI("Stage", "चरण") + '</span>' +
      '<input type="range" min="0" max="4" step="1" value="' + initialStage + '"><output>Prophase</output></label>';
    if (mode === "variation") controls =
      '<label class="sim-ctl"><span>' + BI("Crossing-over events", "क्रॉसओवर घटनाएँ") + '</span>' +
      '<input type="range" min="0" max="4" step="1" value="0"><output>0</output></label>';
    if (mode === "pollination") controls =
      '<div class="sim-seg" role="group" aria-label="Pollination type · परागण प्रकार">' +
      '<button type="button" data-po="self" aria-pressed="true">' + BI("Self", "स्व-परागण") + '</button>' +
      '<button type="button" data-po="cross" aria-pressed="false">' + BI("Cross", "आलोक-परागण") + '</button></div>';
    if (mode === "fission") controls =
      '<div class="sim-seg" role="group" aria-label="Type · प्रकार">' +
      '<button type="button" data-fi="binary" aria-pressed="true">' + BI("Binary fission", "द्विखंडन") + '</button>' +
      '<button type="button" data-fi="budding" aria-pressed="false">' + BI("Budding", "कलीकरण") + '</button></div>';
    if (mode === "veg") controls =
      '<div class="sim-seg" role="group" aria-label="Method · विधि">' +
      '<button type="button" data-vg="cutting" aria-pressed="true">' + BI("Cutting", "कलम") + '</button>' +
      '<button type="button" data-vg="layering" aria-pressed="false">' + BI("Layering", "परत)") + '</button>' +
      '<button type="button" data-vg="grafting" aria-pressed="false">' + BI("Grafting", "चढ़ाई") + '</button></div>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Reproduction demo · प्रजनन प्रदर्शन"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div>' +
      '<p class="sim-cap">' + (mode === "division"
        ? BI("Cell cycle · DNA copies before chromosomes separate", "कोशिका चक्र · गुणसूत्र अलग होने से पहले DNA की प्रतिलिपि बनती है")
        : BI("NCERT reproduction · प्रजनन", "प्रजनन")) + '</p>' +
      '</div>';
    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r => r.nextElementSibling);
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const dvSegs = [...body.querySelectorAll("[data-dv]")];
    const poSegs = [...body.querySelectorAll("[data-po]")];
    const fiSegs = [...body.querySelectorAll("[data-fi]")];
    const vgSegs = [...body.querySelectorAll("[data-vg]")];
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let divKind = initialDivision, poKind = "self", fiKind = "binary", vgKind = "cutting";

    function update() {
      if (mode === "human") {
        const STG = ["Puberty", "Male system", "Female system", "Gametes (meiosis)",
                     "Fertilisation", "Menstruation", "Pregnancy", "Birth & lactation"];
        const STG_HI = ["किशोरावस्था", "नर तंत्र", "मादा तंत्र", "युग्मक (मेयोसिस)",
                        "निषेचन", "मासिक धर्म", "गर्भावस्था", "प्रसव व स्तनपान"];
        const DO = ["hormones awaken the body — typically10–16 years",
                    "testes make sperm + testosterone; ducts store and carry",
                    "ovaries release eggs; uterus prepares a lining each cycle",
                    "meiosis halves chromosome number — n =23 in each gamete",
                    "sperm meets egg in the fallopian tube — zygote forms",
                    "no implantation → lining sheds — the monthly cycle",
                    "zygote implants; placenta feeds the growing foetus",
                    "parturition ~40 weeks; lactation feeds the newborn"];
        const DO_HI = ["हार्मोन शरीर जगाते — सामान्यतः10–16 वर्ष",
                       "वृक्क शुक्राणु + टेस्टोस्टेरोन; नलिकाएँ भंडारण-वहन",
                       "अंडाशय अंडे छोड़ते; गर्भाशय हर चक्र लाइनिंग तैयार",
                       "मेयोसिस गुणसूत्र आधे — प्रत्येक युग्मक n =23",
                       "नलिका में शुक्राणु + अंडा → युग्मज",
                       "आरोपण नहीं → परत झड़ती — मासिक चक्र",
                       "युग्मज आरोपित; प्लेसेंटा भ्रूण को पोषण",
                       "प्रसव ~40 सप्ताह; स्तनपान नवजात को आहार"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(STG[k], STG_HI[k]);
        reads[0].textContent = BI(DO[k], DO_HI[k]);
        reads[1].textContent = k <= 2 ? BI("system diagram — NCERT labels",
                                           "तंत्र आरेख — NCERT नाम")
          : k === 3 ? BI("half the chromosomes — restores n at fertilisation",
                         "आधे गुणसूत्र — निषेचन पर n बहाल")
          : k === 5 ? BI("cycle ~28 days if not pregnant",
                         "गर्भ न हो तो चक्र ~28 दिन")
          : BI("viable pregnancy needs care & check-ups",
               "सुरक्षित गर्भ के लिए देखभाल व जाँच");
        labA.textContent = BI("What happens", "क्या होता");
        labB.textContent = BI("Textbook note", "पाठ्यक्रम टिप्पणी");
        eq.textContent = STG[k] + " · " + BI("human reproduction", "मानव प्रजनन");
        chip.textContent = k === 0 ? BI("puberty — reproductive maturity begins",
                                        "किशोरावस्था — प्रजनन परिपक्वता शुरू")
          : k === 4 ? BI("fertilisation is internal in humans",
                         "मानव में निषेचन आंतरिक")
          : k === 7 ? BI("parturition + lactation complete the cycle",
                         "प्रसव + स्तनपान चक्र पूर्ण")
                    : BI("NCERT Class IX & X — reproduction",
                         "NCERT कक्षा IX व X — प्रजनन");
        return;
      }
      if (mode === "health") {
        const TOP = ["Contraception", "Preventing infection", "HIV & AIDS", "Women's health"];
        const TOP_HI = ["गर्भनिरोधक", "संक्रमण रोकथाम", "HIV व AIDS", "महिला स्वास्थ्य"];
        const FACT = ["barrier · oral pills · IUD · surgical — choose with a doctor",
                      "hygiene, safe practices, timely antibiotics clear most infections",
                      "transmitted by blood, needles, unprotected sex, mother-to-child — not by touch",
                      "anaemia, check-ups, equal nutrition — healthy mothers, healthy homes"];
        const FACT_HI = ["बैरियर · गोली · IUD · शल्य — चिकित्सक से चुनें",
                         "स्वच्छता, सुरक्षित अभ्यास, समय पर एंटीबायोटिक अधिकांश साफ़",
                         "रक्त, सुई, असुरक्षित संभोग, माँ से बच्चे तक — स्पर्श से नहीं",
                         "रक्तअल्पता, जाँच, बराबर पोषण — स्वस्थ माँ, स्वस्थ घर"];
        const CARE = ["ask, decide, be regular — no method is100% alone",
                      "treated early = cured; late = complicated",
                      "prevention + testing + destigmatised support",
                      "iron, rest, ANC visits — mother first"];
        const CARE_HI = ["पूछें, तय करें, नियमित रहें — कोई एक विधि शत-प्रतिशत नहीं",
                         "जल्द इलाज = ठीक; देर = जटिलता",
                         "रोकथाम + जाँच + बिना लांछन सहायता",
                         "आयरन, आराम, ANC भ्रमण — माँ पहले"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(TOP[k], TOP_HI[k]);
        reads[0].textContent = BI(FACT[k], FACT_HI[k]);
        reads[1].textContent = BI(CARE[k], CARE_HI[k]);
        labA.textContent = BI("Fact", "तथ्य");
        labB.textContent = BI("Action", "कार्य");
        eq.textContent = TOP[k] + " · " + BI("reproductive health", "प्रजनन स्वास्थ्य");
        chip.textContent = k === 2 ? BI("HIV attacks immunity — early ART holds it in check",
                                        "HIV प्रतिरक्षा पर आक्रमण — समय पर ART नियंत्रण")
          : BI("reproductive health = informed, unhurried choices",
               "प्रजनन स्वास्थ्य = सूचित, अविचल विकल्प");
        return;
      }
      if (mode === "evolution") {
        const EVD = ["Natural selection", "Homologous organs", "Analogous organs",
                     "Fossil record", "Embryology"];
        const EVD_HI = ["प्राकृतिक चयन", "समरूप अंग", "समानांतर अंग",
                        "जीवाश्म अभिलेख", "भ्रूण विज्ञान"];
        const OBS = ["variation that helps survival breeds more — darwin's ladder",
                     "same blueprint, different jobs — arm, flipper, wing",
                     "same job, different build — insect wing vs bird wing",
                     "older rocks hold simpler forms — the timeline of life",
                     "vertebrate embryos look alike early — shared ancestry"];
        const OBS_HI = ["जो बचाव में मदद करे वही आगे बढ़े — डार्विन की सीढ़ी",
                        "एक ही डिज़ाइन, भिन्न कार्य — भुजा, पंख, फिन",
                        "एक ही कार्य, भिन्न बनावट — कीट पंख बनाम पक्षी पंख",
                        "पुरानी चट्टानें सरल रूप — जीवन की समयरेखा",
                        "कशेरुकी भ्रूण शुरू में समान — साझा पूर्वज"];
        const CONC = ["survival of the fittest — not the strongest",
                      "common ancestor explains the pattern",
                      "convergent evolution — physics of flight",
                      "missing links still being found",
                      "development repeats ancestry"];
        const CONC_HI = ["सबसे अनुकूल का बचाव — सबसे बलवान का नहीं",
                         "साझा पूर्वज पैटर्न समझाता",
                         "अभिसरण विकास — उड़ान की भौतिकी",
                         "लुप्त कड़ियाँ अब भी मिल रहीं",
                         "विकास पूर्वजत्व दोहराता"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(EVD[k], EVD_HI[k]);
        reads[0].textContent = BI(OBS[k], OBS_HI[k]);
        reads[1].textContent = BI(CONC[k], CONC_HI[k]);
        labA.textContent = BI("Observation", "अवलोकन");
        labB.textContent = BI("Inference", "निष्कर्ष");
        eq.textContent = EVD[k] + " · " + BI("evolution evidence", "विकास प्रमाण");
        chip.textContent = k === 0 ? BI("darwin — origin of species,1859",
                                        "डार्विन — प्रजातियों की उत्पत्ति,1859")
          : BI("formative — evidence, not memorising dates",
               "प्रश्नोत्तरी — प्रमाण, तिथि रटना नहीं");
        return;
      }
      if (mode === "animals") {
        const STG = ["Fertilisation", "Zygote", "Larva (tadpole)",
                     "Metamorphosis", "Adult"];
        const STG_HI = ["निषेचन", "युग्मज", "लार्वा (टैडपोल)",
                        "रूपांतरण", "वयस्क"];
        const DO = ["frog spawns release eggs + sperm in water — external",
                    "diploid cell forms; cleavage begins",
                    "gills, tail, herbivore — lives in pond",
                    "tail reabsorbs, lungs grow, legs form",
                    "carnivore on land — the cycle repeats"];
        const DO_HI = ["मेंढक अंडे + शुक्राणु जल में — बाह्य",
                       "द्विगुणन कोशिका; विभाजन शुरू",
                       "गलफड़े, पूँछ, शाकाहारी — तालाब में",
                       "पूँछ घटती, फेफड़े-पैर बनते",
                       "स्थलभोजी वयस्क — चक्र दोहराता"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(STG[k], STG_HI[k]);
        reads[0].textContent = BI(DO[k], DO_HI[k]);
        reads[1].textContent = k === 0 ? BI("external in amphibians, internal in mammals",
                                            "उभयचर में बाह्य, स्तनधारी में आंतरिक")
          : k === 2 ? BI("larva ≠ small adult — different body plan",
                         "लार्वा = छोटा वयस्क नहीं — भिन्न शारीरिक योजना")
          : k === 3 ? BI("hormones steer the rewrite — thyroid lead",
                         "हार्मोन पुनर्लेखन चलाते — थायरॉइड अग्रणी")
          : BI("sexual reproduction keeps species varied",
               "लैंगिक प्रजनन प्रजाति में विविधता रखता");
        labA.textContent = BI("What happens", "क्या होता");
        labB.textContent = BI("Note", "टिप्पणी");
        eq.textContent = STG[k] + " · " + BI("frog cycle", "मेंढक चक्र");
        chip.textContent = k <= 1 ? BI("sexual reproduction — two parents",
                                       "लैंगिक प्रजनन — दो जनक")
          : k === 4 ? BI("adults spawn — the loop closes",
                         "वयस्क अंडे देते — चक्र बंद")
                    : BI("metamorphosis = programmed redesign",
                         "रूपांतरण = नियोजित पुनर्निर्माण");
        return;
      }
      if (mode === "division") {
        const st = +ranges[0].value, mei = divKind === "meiosis";
        const stageText = BI(STAGES[st] + (mei ? " I" : ""), STAGES_HI[st] + (mei ? " I" : ""));
        outs[0].textContent = stageText;
        reads[0].textContent = stageText;
        reads[1].textContent = mei ? BI("→ 4 haploid cells · n", "→ 4 अर्धगुणित कोशिकाएँ · n")
                                   : BI("→ 2 daughter cells · 2n", "→ 2 संतति कोशिकाएँ · 2n");
        labA.textContent = mei ? BI("Meiosis I stage", "अर्धसूत्री I चरण") : BI("Current stage", "वर्तमान चरण");
        labB.textContent = BI("Completed division", "पूर्ण विभाजन");
        eq.textContent = mei ? BI("2 consecutive divisions → 4 haploid (n) cells", "2 क्रमिक विभाजन → 4 अर्धगुणित (n) कोशिकाएँ")
                             : BI("1 division → 2 diploid (2n) daughter cells", "1 विभाजन → 2 द्विगुणित (2n) संतति कोशिकाएँ");
        chip.textContent = mei ? BI("reduction division halves the chromosome number", "न्यूनकरण विभाजन गुणसूत्र संख्या आधी करता है")
                               : BI("growth and repair — chromosome number stays unchanged", "वृद्धि व मरम्मत — गुणसूत्र संख्या अपरिवर्तित");
      } else if (mode === "variation") {
        const ev = +ranges[0].value;
        outs[0].textContent = ev;
        const pct = ev * 12.5;
        reads[0].textContent = pct.toFixed(1) + " %";
        reads[1].textContent = String(ev * 4);
        labA.textContent = BI("Recombinant gametes", "पुनर्संयोजक युग्मज");
        labB.textContent = BI("New combinations", "नए संयोजन");
        eq.textContent = BI("each crossover → more allele mixes", "हर क्रॉसओवर → अधिक अलील मिश्रण");
        chip.textContent = ev === 0 ? BI("parental types only — no variation", "केवल मातृ-पैतृक प्रकार — कोई भिन्नता नहीं")
          : ev >= 3 ? BI("high variation — new trait combinations", "उच्च भिन्नता — नए लक्षण संयोजन")
                    : BI("some variation appears", "कुछ भिन्नता दिखती");
      } else if (mode === "pollination") {
        const cross = poKind === "cross";
        reads[0].textContent = cross ? BI("Another plant", "दूसरा पौधा") : BI("Same flower", "वही फूल");
        reads[1].textContent = cross ? BI("High", "उच्च") : BI("Low", "निम्न");
        labA.textContent = BI("Pollen source", "पराग स्रोत");
        labB.textContent = BI("Offspring variation", "संतान भिन्नता");
        eq.textContent = cross ? BI("genetically different parents → varied seed",
                                    "आनुवंशिक रूप से भिन्न माता-पिता → विविध बीज")
                               : BI("same flower → similar offspring", "वही फूल → समान संतान");
        chip.textContent = cross ? BI("cross-pollination increases diversity",
                                      "आलोक-परागण विविधता बढ़ाता")
                                 : BI("self-pollination keeps traits stable",
                                      "स्व-परागण लक्षण स्थिर रखता");
      } else if (mode === "fission") {
        const budding = fiKind === "budding";
        reads[0].textContent = budding ? BI("Budding (Hydra)", "कलीकरण (हाइड्रा)")
                                       : BI("Binary fission (Amoeba)", "द्विखंडन (अमीबा)");
        reads[1].textContent = budding ? BI("Bud detaches as tiny copy", "कली छोटी प्रतिलिपि बनकर अलग")
                                       : BI("1 →2 identical cells", "1 →2 समान कोशिकाएँ");
        labA.textContent = BI("Process", "प्रक्रिया");
        labB.textContent = BI("Outcome", "परिणाम");
        eq.textContent = budding ? BI("parent grows a bud → bud drops off",
                                      "माता-पिता पर कली → कली अलग होती")
                                 : BI("nucleus divides → cell splits in two",
                                      "केंद्रक बँटता → कोशिका दो में विभाजित");
        chip.textContent = BI("asexual — one parent, clones",
                              "अलैंगिक — एक माता-पिता, क्लोन");
      } else {
        const V = {
          cutting: [BI("Cutting", "कलम"), BI("Rose, sugarcane", "गुलाब, गन्ना")],
          layering: [BI("Layering", "परत"), BI("Jasmine, strawberry", "जैस्मिन, स्ट्रॉबेरी")],
          grafting: [BI("Grafting", "चढ़ाई"), BI("Mango, lemon", "आम, नींबू")]
        }[vgKind];
        reads[0].textContent = V[0];
        reads[1].textContent = V[1];
        labA.textContent = BI("Method", "विधि");
        labB.textContent = BI("Examples", "उदाहरण");
        eq.textContent = BI("no seeds — new plant from parent parts",
                            "बीज नहीं — माता-पिता के अंगों से नया पौधा");
        chip.textContent = BI("artificial vegetative propagation", "कृत्रिम कायिक प्रचार");
      }
    }
    function drawChromosome(x2, y2, ang, col, split) {
      const c = ctx;
      c.save(); c.translate(x2, y2); c.rotate(ang);
      c.strokeStyle = col; c.lineWidth = 7; c.lineCap = "round";
      if (split) {
        c.beginPath(); c.moveTo(-14, -10); c.lineTo(-14, 10); c.stroke();
        c.beginPath(); c.moveTo(14, -10); c.lineTo(14, 10); c.stroke();
      } else {
        c.beginPath(); c.moveTo(-14, -12); c.lineTo(0, 0); c.lineTo(-14, 12); c.stroke();
        c.beginPath(); c.moveTo(14, -12); c.lineTo(0, 0); c.lineTo(14, 12); c.stroke();
      }
      c.restore();
    }
    function drawChromatid(x2, y2, dir, col, scale) {
      /* One V-shaped chromatid: its centromere leads toward the pole and its
         arms trail. dir is -1 for the left pole and +1 for the right. */
      const s = scale || 1, c = ctx;
      c.save(); c.strokeStyle = col; c.lineWidth = 6 * s; c.lineCap = "round";
      c.beginPath(); c.moveTo(x2 - dir * 13 * s, y2 - 10 * s);
      c.lineTo(x2, y2); c.lineTo(x2 - dir * 13 * s, y2 + 10 * s); c.stroke();
      c.restore();
    }
    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "human") {
        const k = +ranges[0].value;
        c.textAlign = "center";
        if (k === 0) {
          /* puberty timeline */
          neon(c, () => { c.moveTo(80, 220); c.lineTo(560, 220); }, "#5b87a8", 4);
          [["10", 120], ["12", 230], ["14", 340], ["16", 450]].forEach((t, ti) => {
            orb(c, +t[1], 220, 10, ti === 2 ? "#ffd166" : "#5b7893", false);
            c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
            c.fillText(t[0], +t[1], 195);
          });
          c.fillStyle = "#4fd1a5"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("girls10–14 · boys12–16", "बालिका10–14 · बालक12–16"), 320, 270);
          c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
          c.fillText(BI("hormones awaken the body", "हार्मोन शरीर जगाते"), 320, 330);
        } else if (k === 1 || k === 2) {
          /* schematic system diagram — labelled line art */
          c.strokeStyle = "#7fd0ef"; c.lineWidth = 4;
          if (k === 1) {
            /* male pelvis schematic: testes + ducts */
            neon(c, () => c.rect(260, 110, 120, 130), "#7fd0ef", 4);
            orb(c, 295, 285, 22, "#4fd1a5");
            orb(c, 345, 285, 22, "#4fd1a5");
            neon(c, () => { c.moveTo(295, 263); c.quadraticCurveTo(300, 230, 320, 230); }, "#ffd166", 4);
            neon(c, () => { c.moveTo(345, 263); c.quadraticCurveTo(340, 230, 320, 230); }, "#ffd166", 4);
            neon(c, () => { c.moveTo(320, 230); c.lineTo(320, 160); }, "#ffd166", 4);
            c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif";
            c.fillText(BI("testes → vas deferens → urethra", "वृक्क → वाहिनी → मूत्रमार्ग"), 320, 355);
            c.fillStyle = "#ffd166";
            c.fillText(BI("sperm + testosterone", "शुक्राणु + टेस्टोस्टेरोन"), 470, 290);
            c.strokeStyle = "#41607c"; c.lineWidth = 2;
            c.beginPath(); c.moveTo(445, 285); c.lineTo(370, 285); c.stroke();
          } else {
            /* female schematic: uterus + ovaries */
            neon(c, () => {
              c.moveTo(290, 150); c.lineTo(290, 250);
              c.quadraticCurveTo(290, 290, 320, 290);
              c.quadraticCurveTo(350, 290, 350, 250);
              c.lineTo(350, 150);
            }, "#ab47bc", 5);
            neon(c, () => { c.moveTo(290, 170); c.quadraticCurveTo(240, 175, 235, 225); }, "#ab47bc", 4);
            neon(c, () => { c.moveTo(350, 170); c.quadraticCurveTo(400, 175, 405, 225); }, "#ab47bc", 4);
            orb(c, 232, 238, 14, "#ffd166");
            orb(c, 408, 238, 14, "#ffd166");
            c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif";
            c.fillText(BI("ovaries · tubes · uterus", "अंडाशय · नलिकाएँ · गर्भाशय"), 320, 355);
            c.fillStyle = "#ffd166";
            c.fillText(BI("egg released ~day14", "अंडा ~दिन14"), 480, 238);
          }
        } else if (k === 3) {
          /* meiosis:2n → n */
          neon(c, () => c.arc(150, 210, 55, 0, Math.PI * 2), "#7fd0ef", 4);
          c.fillStyle = "#ef5350"; c.font = "700 15px Arial,sans-serif";
          c.fillText("2n", 150, 216);
          neon(c, () => { c.moveTo(215, 210); c.lineTo(300, 210); }, "#4fd1a5", 4);
          c.fillStyle = "#4fd1a5"; c.shadowColor = "#4fd1a5"; c.shadowBlur = 9;
          c.beginPath(); c.moveTo(300, 210); c.lineTo(284, 201); c.lineTo(284, 219); c.closePath(); c.fill();
          c.shadowBlur = 0;
          [390, 500].forEach(x2 => {
            neon(c, () => c.arc(x2, 210, 40, 0, Math.PI * 2), "#4fd1a5", 4);
            c.fillStyle = "#4fd1a5"; c.font = "700 15px Arial,sans-serif";
            c.fillText("n", x2, 216);
          });
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("meiosis halves the chromosomes", "मेयोसिस गुणसूत्र आधे"), 320, 320);
          c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
          c.fillText("n =23", 320, 355);
        } else if (k === 4) {
          /* fertilisation: sperm meets egg in tube */
          neon(c, () => { c.moveTo(90, 140); c.quadraticCurveTo(320, 200, 550, 140); }, "#ab47bc", 6);
          orb(c, 430, 185, 40, "#ffd166");
          c.fillStyle = "#0a1826"; c.font = "700 14px Arial,sans-serif";
          c.fillText("egg", 430, 191);
          [[330, 205, 385, 195], [320, 225, 380, 210], [340, 185, 388, 185]].forEach(sp => {
            neon(c, () => { c.moveTo(sp[0], sp[1]); c.lineTo(sp[2], sp[3]); }, "#7fd0ef", 3);
            orb(c, sp[2], sp[3], 5, "#7fd0ef", false);
          });
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("in the fallopian tube — zygote forms", "फैलोपियन नली में — युग्मज बनता"), 320, 320);
        } else if (k === 5) {
          /* menstrual cycle: lining thick → sheds */
          const phase = Math.floor((pulse * 2) % 3);
          c.strokeStyle = "#ab47bc"; c.lineWidth = 4;
          c.strokeRect(140, 140, 360, 140);
          c.fillStyle = "#ef5350";
          const hgt = phase === 0 ? 14 : phase === 1 ? 60 : 34;
          c.fillRect(142, 278 - hgt, 356, hgt);
          if (phase === 2) {
            c.fillStyle = "#ef5350";
            for (let n = 0; n < 8; n++) c.fillRect(160 + n * 42, 292, 14, 10);
          }
          const LAB = ["day1–5: lining sheds", "day6–14: lining rebuilds", "day15–28: waits for implantation"];
          const LAB_HI = ["दिन1–5: परत झड़ती", "दिन6–14: परत बनती", "दिन15–28: आरोपण की प्रतीक्षा"];
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI(LAB[phase], LAB_HI[phase]), 320, 330);
        } else if (k === 6) {
          /* pregnancy: uterus + simple foetus silhouette */
          neon(c, () => {
            c.moveTo(270, 120);
            c.quadraticCurveTo(230, 230, 300, 300);
            c.quadraticCurveTo(320, 315, 340, 300);
            c.quadraticCurveTo(410, 230, 370, 120);
          }, "#ab47bc", 5);
          c.fillStyle = "#ffd166";
          c.shadowColor = "rgba(255,209,102,.8)"; c.shadowBlur = 16;
          c.beginPath(); c.ellipse(320, 225, 46, 62, 0, 0, Math.PI * 2); c.fill();
          c.shadowBlur = 0;
          c.fillStyle = "#0a1826";
          c.beginPath(); c.arc(320, 185, 18, 0, Math.PI * 2); c.fill();
          c.strokeStyle = "#0a1826"; c.lineWidth = 4;
          c.beginPath(); c.moveTo(320, 203); c.lineTo(320, 255); c.stroke();
          c.beginPath(); c.moveTo(320, 220); c.lineTo(300, 245); c.stroke();
          c.beginPath(); c.moveTo(320, 220); c.lineTo(340, 245); c.stroke();
          c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif";
          c.fillText(BI("placenta feeds the foetus", "प्लेसेंटा भ्रूण को पोषण"), 320, 355);
        } else {
          /* birth & lactation timeline */
          neon(c, () => { c.moveTo(90, 210); c.lineTo(550, 210); }, "#5b87a8", 4);
          [["~40w", 160], ["birth", 320], ["lactation", 480]].forEach((t, ti) => {
            orb(c, +t[1], 210, 12, ti === 1 ? "#ffd166" : "#4fd1a5", false);
            c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
            c.fillText(t[0], +t[1], 180);
          });
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("parturition → colostrum → milk", "प्रवेश → घोर → क्षीर"), 320, 270);
          c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
          c.fillText(BI("mother & newborn both need care", "माँ व नवजात दोनों को देखभाल"), 320, 330);
        }
        const STG = ["Puberty", "Male", "Female", "Meiosis", "Fertilisation",
                     "Menstruation", "Pregnancy", "Birth"];
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("human reproduction — schematic", "मानव प्रजनन — रूपरेखा"), 320, 385);
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
        c.fillText(STG[k], 320, 70);
        return;
      }
      if (mode === "health") {
        const k = +ranges[0].value;
        c.textAlign = "center";
        /* shield base */
        neon(c, () => {
          c.moveTo(320, 90);
          c.quadraticCurveTo(410, 120, 410, 190);
          c.quadraticCurveTo(410, 270, 320, 320);
          c.quadraticCurveTo(230, 270, 230, 190);
          c.quadraticCurveTo(230, 120, 320, 90);
        }, "#4fd1a5", 5);
        if (k === 0) {
          /* contraception: method ticks */
          c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
          ["barrier", "pills", "IUD", "surgical"].forEach((t, ti) => {
            c.fillStyle = "#4fd1a5";
            c.fillText("✓", 280, 155 + ti * 42);
            c.fillStyle = "#9fc3dd";
            c.fillText(t, 345, 155 + ti * 42);
          });
        } else if (k === 1) {
          /* hygiene ticks */
          c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
          ["wash", "safe practice", "timely medicine", "check-up"].forEach((t, ti) => {
            c.fillStyle = "#4fd1a5";
            c.fillText("✓", 275, 155 + ti * 42);
            c.fillStyle = "#9fc3dd";
            c.fillText(t, 350, 155 + ti * 42);
          });
        } else if (k === 2) {
          /* HIV: transmission crosses, touch not */
          c.fillStyle = "#ef5350"; c.font = "700 13px Arial,sans-serif";
          ["blood", "needles", "unprotected", "mother→child"].forEach((t, ti) => {
            c.fillText("✕ " + t, 320, 150 + ti * 40);
          });
          c.fillStyle = "#4fd1a5"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("✓ touch · food · air safe", "✓ स्पर्श · भोजन · हवा सुरक्षित"), 320, 330);
        } else {
          /* women's health: iron + checkup */
          c.fillStyle = "#ffd166"; c.font = "700 30px Arial,sans-serif";
          c.fillText("Fe", 320, 180);
          c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
          c.fillText(BI("iron · ANC · rest", "आयरन · ANC · आराम"), 320, 230);
          c.fillStyle = "#4fd1a5";
          c.fillText("✓", 320, 280);
        }
        const TOP = ["Contraception", "Infection", "HIV & AIDS", "Women's health"];
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif";
        c.fillText(TOP[k], 320, 70);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("reproductive health", "प्रजनन स्वास्थ्य"), 320, 385);
        return;
      }
      if (mode === "evolution") {
        const k = +ranges[0].value;
        c.textAlign = "center";
        if (k === 0) {
          /* darwin finches beaks / selection ladder */
          const BEAK = [30, 44, 58, 72];
          BEAK.forEach((bw, bi) => {
            const bc = bi === k ? "#ffd166" : "#7fd0ef";
            neon(c, () => { c.moveTo(160 + bi * 100, 160); c.lineTo(160 + bi * 100 + bw, 210); }, bc, 4);
            neon(c, () => { c.moveTo(160 + bi * 100, 160); c.lineTo(160 + bi * 100 - bw * 0.4, 205); }, bc, 4);
            c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif";
            c.fillText(["seed", "insect", "cactus", "nut"][bi], 160 + bi * 100, 250);
          });
          c.fillStyle = "#4fd1a5"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("beaks match the food source", "चोंच आहार के अनुकूल"), 320, 310);
        } else if (k === 1 || k === 2) {
          /* homologous vs analogous limb schematic */
          const col = k === 1 ? "#7fd0ef" : "#ff9f43";
          if (k === 1) {
            /* same bones different shape */
            [[150, "human"], [320, "whale"], [490, "bat"]].forEach((limb, li) => {
              const x2 = limb[0];
              neon(c, () => { c.moveTo(x2, 130); c.lineTo(x2, 200); }, col, 5);
              neon(c, () => { c.moveTo(x2, 200); c.lineTo(x2 - 40, 260); }, col, 5);
              neon(c, () => { c.moveTo(x2, 200); c.lineTo(x2 + 40, 260); }, col, 5);
              c.fillStyle = col; c.font = "700 12px Arial,sans-serif";
              c.fillText(limb[1], x2, 300);
            });
            c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
            c.fillText(BI("same bones — different jobs", "एक ही हड्डियाँ — भिन्न कार्य"), 320, 340);
          } else {
            /* wing membranes different build */
            c.beginPath(); c.moveTo(150, 160); c.lineTo(230, 230); c.lineTo(150, 230); c.closePath(); c.stroke();
            c.beginPath(); c.moveTo(320, 160); c.quadraticCurveTo(400, 140, 420, 230);
            c.quadraticCurveTo(360, 210, 320, 230); c.closePath(); c.stroke();
            c.fillStyle = col; c.font = "700 12px Arial,sans-serif";
            c.fillText("insect", 190, 280);
            c.fillText("bird", 370, 280);
            c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
            c.fillText(BI("same job — different build", "एक ही कार्य — भिन्न बनावट"), 320, 330);
          }
        } else if (k === 3) {
          /* fossil strata */
          const LAYERS = [["recent", "#8d6e63", 40], ["older", "#6d4c41", 40], ["oldest", "#4e342e", 50]];
          let y2 = 120;
          LAYERS.forEach((L, li) => {
            c.fillStyle = L[1];
            c.fillRect(140, y2, 360, L[2]);
            c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif";
            c.fillText(L[0] + (li === 2 ? " 🐚" : li === 1 ? " 🦴" : " "), 320, y2 + 26);
            y2 += L[2];
          });
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("deeper = older = simpler", "गहरा = पुराना = सरल"), 320, 330);
        } else {
          /* embryos side by side */
          [[170, "fish"], [320, "frog"], [470, "human"]].forEach(em => {
            neon(c, () => c.ellipse(em[0], 200, 40, 58, 0.4, 0, Math.PI * 2), "#7fd0ef", 4);
            c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif";
            c.fillText(em[1], em[0], 290);
          });
          c.fillStyle = "#4fd1a5"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("early embryos nearly match", "प्रारंभिक भ्रूण लगभग समान"), 320, 335);
        }
        const EVD = ["Natural selection", "Homologous", "Analogous", "Fossils", "Embryology"];
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif";
        c.fillText(EVD[k], 320, 70);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("evolution — evidence", "विकास — प्रमाण"), 320, 385);
        return;
      }
      if (mode === "animals") {
        const k = +ranges[0].value;
        c.textAlign = "center";
        if (k === 0) {
          for (let n = 0; n < 3; n++) {
            neon(c, () => c.arc(320, 210, 60 + n * 34, 0, Math.PI * 2), "#7fd0ef", 3);
          }
          [[290, 190], [340, 220], [315, 245], [350, 175]].forEach(pt => {
            orb(c, pt[0], pt[1], 12, "#4fd1a5");
          });
          [[240, 150, 285, 185], [400, 160, 355, 195], [420, 260, 360, 235]].forEach(spn => {
            neon(c, () => { c.moveTo(spn[0], spn[1]); c.lineTo(spn[2], spn[3]); }, "#ffd166", 3);
            orb(c, spn[2], spn[3], 5, "#ffd166", false);
          });
          c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
          c.fillText(BI("eggs + sperm in water", "जल में अंडे + शुक्राणु"), 320, 340);
        } else if (k === 1) {
          const cells = [1, 2, 4, 8];
          const n2 = cells[Math.min(3, Math.floor(pulse * 4) % 4)];
          for (let n = 0; n < n2; n++) {
            const a2 = (n / n2) * Math.PI * 2;
            orb(c, 320 + Math.cos(a2) * 26, 210 + Math.sin(a2) * 26, 16, "#4fd1a5");
          }
          c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
          c.fillText(BI("cleavage:1 →2 →4 →8", "विभाजन:1 →2 →4 →8"), 320, 340);
        } else if (k === 2) {
          c.fillStyle = "#4fd1a5";
          c.beginPath(); c.ellipse(300, 210, 55, 30, 0, 0, Math.PI * 2); c.fill();
          c.beginPath();
          c.moveTo(350, 210);
          c.quadraticCurveTo(420, 170, 470, 205);
          c.quadraticCurveTo(420, 250, 350, 214);
          c.fill();
          c.fillStyle = "#0a1826";
          c.beginPath(); c.arc(280, 202, 6, 0, Math.PI * 2); c.fill();
          c.strokeStyle = "#7fd0ef"; c.lineWidth = 3;
          c.beginPath(); c.moveTo(320, 240); c.quadraticCurveTo(335, 262, 318, 278); c.stroke();
          c.beginPath(); c.moveTo(340, 238); c.quadraticCurveTo(356, 260, 340, 276); c.stroke();
          c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
          c.fillText(BI("tadpole — gills & tail", "टैडपोल — गलफड़े व पूँछ"), 320, 340);
        } else if (k === 3) {
          c.fillStyle = "#5b7893";
          c.beginPath(); c.ellipse(270, 220, 40, 22, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#4fd1a5";
          c.beginPath(); c.ellipse(400, 210, 52, 30, 0, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.ellipse(438, 190, 22, 18, 0, 0, Math.PI * 2); c.fill();
          c.strokeStyle = "#4fd1a5"; c.lineWidth = 5;
          c.beginPath(); c.moveTo(385, 235); c.lineTo(370, 275); c.stroke();
          c.beginPath(); c.moveTo(415, 235); c.lineTo(432, 275); c.stroke();
          c.strokeStyle = "#ffd166"; c.lineWidth = 5;
          c.beginPath(); c.moveTo(320, 210); c.lineTo(352, 210); c.stroke();
          c.fillStyle = "#ffd166";
          c.beginPath(); c.moveTo(352, 210); c.lineTo(338, 202); c.lineTo(338, 218); c.closePath(); c.fill();
          c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
          c.fillText(BI("tail reabsorbs · lungs grow", "पूँछ घटती · फेफड़े बढ़ते"), 320, 340);
        } else {
          c.fillStyle = "#4fd1a5";
          c.beginPath(); c.ellipse(320, 230, 80, 46, 0, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.ellipse(320, 175, 44, 30, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#fff";
          c.beginPath(); c.arc(302, 165, 10, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(338, 165, 10, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#0a1826";
          c.beginPath(); c.arc(302, 165, 4, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(338, 165, 4, 0, Math.PI * 2); c.fill();
          c.strokeStyle = "#4fd1a5"; c.lineWidth = 7;
          c.beginPath(); c.moveTo(260, 255); c.lineTo(225, 300); c.stroke();
          c.beginPath(); c.moveTo(380, 255); c.lineTo(415, 300); c.stroke();
          c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
          c.fillText(BI("adult on land", "स्थल पर वयस्क"), 320, 345);
        }
        const STG = ["Fertilisation", "Zygote", "Larva", "Metamorphosis", "Adult"];
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif";
        c.fillText(STG[k], 320, 70);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("frog life cycle", "मेंढक जीवन चक्र"), 320, 385);
        return;
      }
      if (mode === "division") {
        const st = +ranges[0].value, mei = divKind === "meiosis";
        const twoCells = st === 4;
        const centres = twoCells ? [[225, 210], [415, 210]] : [[320, 210]];
        /* Cell outline(s). Telophase I has TWO haploid cells; meiosis II, not
           Telophase I, produces the final four gametes. */
        if (twoCells) {
          centres.forEach(p2 => neon(c, () => c.arc(p2[0], p2[1], 84, 0, Math.PI * 2), "#7fd0ef", 3));
        } else {
          neon(c, () => c.ellipse(320, 210, 180, 122, 0, 0, Math.PI * 2), "#7fd0ef", 3);
        }
        const cols = ["#ff8a5c", "#7fd0ef", "#ffd166", "#4fd1a5"];
        const poles = [[140, 210], [500, 210]];
        function fibre(x1, y1, x2, y2) {
          c.save(); c.strokeStyle = "rgba(190,225,245,.48)"; c.lineWidth = 1.6;
          c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore();
        }
        c.textAlign = "center";
        if (st === 0) {
          /* Interphase: chromatin is decondensed; DNA has replicated by the
             end of S phase, before visible mitotic/meiotic chromosomes form. */
          c.fillStyle = "rgba(28,63,94,.6)";
          c.beginPath(); c.arc(320, 210, 82, 0, Math.PI * 2); c.fill();
          neon(c, () => c.arc(320, 210, 82, 0, Math.PI * 2), "#ffd166", 2.5);
          for (let i = 0; i < 5; i++) {
            const yy = 166 + i * 22;
            neon(c, () => {
              c.moveTo(268, yy); c.bezierCurveTo(292, yy - 22, 315, yy + 22, 340, yy);
              c.bezierCurveTo(355, yy - 14, 366, yy + 8, 372, yy);
            }, cols[i % 4], 2.5);
          }
        } else if (twoCells) {
          centres.forEach((sp, si) => {
            c.save(); c.strokeStyle = "rgba(255,209,102,.5)"; c.lineWidth = 1.8;
            c.setLineDash([5, 4]); c.beginPath(); c.arc(sp[0], sp[1], 58, 0, Math.PI * 2); c.stroke();
            c.restore();
            if (mei) {
              /* One duplicated chromosome from each homologous pair: n = 2. */
              const set = si === 0 ? [0, 2] : [1, 3];
              set.forEach((ci, j) => drawChromosome(sp[0] + (j ? 17 : -17), sp[1], Math.PI / 2, cols[ci], false));
            } else {
              /* Each daughter receives one chromatid from every chromosome. */
              for (let j = 0; j < 4; j++) {
                drawChromatid(sp[0] + (j % 2 ? 17 : -17), sp[1] + (j < 2 ? -19 : 19), si === 0 ? -1 : 1, cols[j], .8);
              }
            }
          });
        } else if (mei) {
          /* Two homologous pairs (2n = 4). Maternal and paternal homologues of
             each pair share a row; homologues, not sister chromatids, separate. */
          poles.forEach(p2 => orb(c, p2[0], p2[1], 6, "#9fc3dd", false));
          const rows = [165, 255];
          for (let i = 0; i < 4; i++) {
            const pair = Math.floor(i / 2), side = i % 2;
            let x2, y2 = rows[pair];
            if (st === 1) {
              x2 = 300 + (side ? 20 : -20);
              y2 += side ? 7 : -7;
            } else if (st === 2) {
              x2 = 320 + (side ? 30 : -30);
              const pole = poles[side]; fibre(pole[0], pole[1], x2, y2);
            } else {
              x2 = 320 + (side ? 92 : -92);
              const pole = poles[side]; fibre(pole[0], pole[1], x2, y2);
            }
            /* Still an X in Anaphase I: sister chromatids remain attached. */
            drawChromosome(x2, y2, 0, cols[i], false);
          }
          if (st === 1) {
            /* A small chiasma mark on each bivalent reinforces pairing. */
            rows.forEach(yy => orb(c, 300, yy, 4, "#ffffff", false));
          }
        } else {
          /* Mitosis: individual duplicated chromosomes align on the metaphase
             plate; sister chromatids separate at Anaphase. */
          poles.forEach(p2 => orb(c, p2[0], p2[1], 6, "#9fc3dd", false));
          for (let i = 0; i < 4; i++) {
            if (st === 1) {
              drawChromosome(280 + (i % 2) * 80, 160 + Math.floor(i / 2) * 100, 0, cols[i], false);
            } else if (st === 2) {
              const y2 = 125 + i * 57;
              fibre(poles[0][0], poles[0][1], 320, y2);
              fibre(poles[1][0], poles[1][1], 320, y2);
              drawChromosome(320, y2, 0, cols[i], false);
            } else {
              const y2 = 125 + i * 57;
              fibre(poles[0][0], poles[0][1], 238, y2);
              fibre(poles[1][0], poles[1][1], 402, y2);
              drawChromatid(238, y2, -1, cols[i], 1);
              drawChromatid(402, y2, 1, cols[i], 1);
            }
          }
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,'Noto Sans Devanagari Embedded',sans-serif";
        c.fillText(BI(STAGES[st] + (mei ? " I" : ""), STAGES_HI[st] + (mei ? " I" : "")), 320, 72);
        const notesEn = mei
          ? ["DNA replicates before meiosis I", "homologues pair → bivalents", "bivalents align at the equator", "homologues separate; chromatids stay joined", "2 haploid (n) cells; meiosis II → 4 cells"]
          : ["DNA replicates in S phase", "duplicated chromosomes condense", "chromosomes align at the equator", "sister chromatids move to opposite poles", "2 equivalent diploid (2n) daughter cells"];
        const notesHi = mei
          ? ["अर्धसूत्री I से पहले DNA प्रतिकृति", "समजात गुणसूत्र युग्मित → द्वियुग्मक", "द्वियुग्मक विषुवत् रेखा पर", "समजात गुणसूत्र अलग; क्रोमैटिड जुड़े", "2 अर्धगुणित (n) कोशिकाएँ; अर्धसूत्री II → 4"]
          : ["S अवस्था में DNA प्रतिकृति", "प्रतिकृत गुणसूत्र संघनित होते हैं", "गुणसूत्र विषुवत् रेखा पर", "भगिनी क्रोमैटिड विपरीत ध्रुवों को", "2 समान द्विगुणित (2n) संतति कोशिकाएँ"];
        c.fillStyle = "#5b7893"; c.font = "600 13px Arial,'Noto Sans Devanagari Embedded',sans-serif";
        c.fillText(BI(notesEn[st], notesHi[st]), 320, 380);
      } else if (mode === "variation") {
        const ev = +ranges[0].value;
        /* homologous pair */
        c.strokeStyle = "#ff8a5c"; c.lineWidth = 14; c.lineCap = "round";
        c.beginPath(); c.moveTo(250, 120); c.lineTo(250, 300); c.stroke();
        c.strokeStyle = "#7fd0ef";
        c.beginPath(); c.moveTo(330, 120); c.lineTo(330, 300); c.stroke();
        /* crossover segments: swap colour bands at event points */
        for (let i = 0; i < ev; i++) {
          const y2 = 150 + i * 36;
          c.strokeStyle = "#7fd0ef";
          c.beginPath(); c.moveTo(250, y2); c.lineTo(250, y2 + 24); c.stroke();
          c.strokeStyle = "#ff8a5c";
          c.beginPath(); c.moveTo(330, y2); c.lineTo(330, y2 + 24); c.stroke();
          /* chiasmata cross — neon */
          neon(c, () => { c.moveTo(250, y2 + 12); c.lineTo(330, y2 + 12); }, "#ffd166", 3);
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("maternal", "मातृ"), 250, 330);
        c.fillText(BI("paternal", "पैतृक"), 330, 330);
        /* gamete fan on the right */
        const pct = ev * 12.5;
        for (let g = 0; g < 4; g++) {
          const gx2 = 470 + (g % 2) * 70, gy2 = 140 + Math.floor(g / 2) * 90;
          const recombinant = g < Math.round(ev / 4 * 4) && ev > 0;
          c.fillStyle = ev > 0 && g < ev * 4 % 5 ? "#4fd1a5" : "#ffd166";
          orb(c, gx2, gy2, 26, g < Math.ceil(ev * 4 / 4) && ev > 0 ? "#4fd1a5" : "#ffd166");
          c.fillStyle = "#0a1826"; c.font = "700 13px Arial,sans-serif";
          c.fillText(g % 2 ? "AB" : "ab", gx2, gy2 + 5);
        }
        c.fillStyle = "#5b7893"; c.font = "600 13px Arial,sans-serif";
        c.fillText(BI("green = recombinant gametes", "हरा = पुनर्संयोजक युग्मज"), 505, 330);
        c.fillStyle = "#ffd166"; c.font = "700 15px Arial,sans-serif";
        c.fillText(pct.toFixed(1) + "% " + BI("recombinant", "पुनर्संयोजक"), 320, 70);
      } else if (mode === "pollination") {
        const cross = poKind === "cross";
        /* two plants */
        function plant(px2, col) {
          neon(c, () => { c.moveTo(px2, 340); c.lineTo(px2, 180); }, "#8fb7a0", 5);
          orb(c, px2, 150, 34, col);
          orb(c, px2, 150, 12, "#ffd166");
          neon(c, () => { c.moveTo(px2, 340); c.lineTo(px2 - 40, 300); }, "#8fb7a0", 4);
          neon(c, () => { c.moveTo(px2, 340); c.lineTo(px2 + 40, 306); }, "#8fb7a0", 4);
        }
        plant(160, "#c792ea");
        plant(480, "#7fd0ef");
        neon(c, () => { c.moveTo(40, 345); c.lineTo(600, 345); }, "#5b87a8", 3);
        /* pollen path */
        c.strokeStyle = "#ffd166"; c.setLineDash([6, 6]); c.lineWidth = 2.5;
        if (cross) {
          const t2 = (pulse * 0.5) % 1;
          c.beginPath(); c.moveTo(160, 150);
          c.quadraticCurveTo(320, 60, 480, 150); c.stroke();
          c.fillStyle = "#ffd166";
          const px2 = 160 + (480 - 160) * t2;
          const py2 = 150 - 4 * 90 * t2 * (1 - t2) * 0.55;
          orb(c, px2, py2, 9, "#ffd166");
          c.fillStyle = "#0a1826"; c.font = "700 10px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("e", px2, py2 + 3);
        } else {
          c.beginPath(); c.arc(160, 150, 70, -2.4, -0.6); c.stroke();
          const a2 = -2.4 + ((pulse * 0.8) % 1) * 1.8;
          c.fillStyle = "#ffd166";
          c.beginPath(); c.arc(160 + Math.cos(a2) * 70, 150 + Math.sin(a2) * 70, 9, 0, Math.PI * 2); c.fill();
        }
        c.setLineDash([]);
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("plant A", "पौधा A"), 160, 380);
        c.fillText(BI("plant B", "पौधा B"), 480, 380);
        c.fillStyle = "#5b7893"; c.font = "600 13px Arial,sans-serif";
        c.fillText(cross ? BI("pollen travels to another flower", "पराग दूसरे फूल तक जाता")
                         : BI("pollen lands on the same flower", "पराग उसी फूल पर पड़ता"), 320, 70);
      } else if (mode === "fission") {
        const budding = fiKind === "budding";
        if (!budding) {
          /* binary fission: amoeba pinching in two */
          const sep = (Math.sin(pulse * 1.6) + 1) / 2; /*0..1 */
          const gap = 20 + sep * 90;
          c.fillStyle = "rgba(127,208,239,.25)";
          c.beginPath(); c.ellipse(320 - gap / 2, 210, 90 - sep * 30, 80, 0, 0, Math.PI * 2);
          c.fill();
          neon(c, () => c.ellipse(320 - gap / 2, 210, 90 - sep * 30, 80, 0, 0, Math.PI * 2), "#7fd0ef", 4);
          c.fillStyle = "rgba(127,208,239,.25)";
          c.beginPath(); c.ellipse(320 + gap / 2, 210, 90 - sep * 30, 80, 0, 0, Math.PI * 2);
          c.fill();
          neon(c, () => c.ellipse(320 + gap / 2, 210, 90 - sep * 30, 80, 0, 0, Math.PI * 2), "#7fd0ef", 4);
          orb(c, 320 - gap / 2, 210, 14, "#ffd166");
          orb(c, 320 + gap / 2, 210, 14, "#ffd166");
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("nucleus splits first", "पहले केंद्रक बँटता"), 320, 340);
        } else {
          /* budding: hydra with bud growing */
          neon(c, () => { c.moveTo(300, 350); c.quadraticCurveTo(290, 220, 310, 140); }, "#8fb7a0", 6);
          /* tentacles */
          for (let i = -3; i <= 3; i++) {
            const ti = i;
            neon(c, () => {
              c.moveTo(310, 140);
              c.quadraticCurveTo(310 + ti * 22, 110, 310 + ti * 30, 95 + Math.abs(ti) * 8);
            }, "#8fb7a0", 4);
          }
          /* bud grows with pulse */
          const bud = 18 + ((Math.sin(pulse * 1.4) + 1) / 2) * 30;
          c.fillStyle = "rgba(143,183,160,.7)";
          c.beginPath(); c.arc(360, 220, bud, 0, Math.PI * 2); c.fill();
          c.strokeStyle = "#8fb7a0"; c.stroke();
          c.fillStyle = "#ffd166";
          c.beginPath(); c.arc(360, 220, 8, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("bud grows → detaches", "कली बढ़ती → अलग होती"), 320, 385);
        }
      } else {
        /* vegetative propagation drawings */
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.strokeStyle = "#43a047"; c.lineWidth = 6; c.lineCap = "round";
        if (vgKind === "cutting") {
          /* stem cutting in soil */
          c.beginPath(); c.moveTo(320, 120); c.lineTo(320, 300); c.stroke();
          c.strokeStyle = "#66bb6a"; c.lineWidth = 4;
          c.beginPath(); c.moveTo(320, 160); c.quadraticCurveTo(380, 140, 410, 110); c.stroke();
          c.beginPath(); c.moveTo(320, 200); c.quadraticCurveTo(260, 180, 235, 150); c.stroke();
          /* soil */
          c.fillStyle = "#6d4c41"; c.fillRect(220, 300, 200, 60);
          /* roots growing with pulse */
          c.strokeStyle = "#a1887f"; c.lineWidth = 3;
          for (let i2 = -2; i2 <= 2; i2++) {
            c.beginPath();
            c.moveTo(320, 300);
            c.quadraticCurveTo(320 + i2 * 24, 330, 320 + i2 * 40, 355);
            c.stroke();
          }
          c.fillText(BI("stem cutting roots in soil", "मिट्टी में कलम की जड़ें"), 320, 80);
        } else if (vgKind === "layering") {
          /* parent plant with bent branch pinned to soil */
          c.beginPath(); c.moveTo(200, 320); c.lineTo(200, 150); c.stroke();
          c.strokeStyle = "#66bb6a";
          c.beginPath();
          c.moveTo(200, 180);
          c.quadraticCurveTo(340, 160, 430, 300);
          c.stroke();
          /* pinned point + new roots */
          c.fillStyle = "#ffd166";
          c.beginPath(); c.arc(430, 300, 8 + Math.sin(pulse * 3) * 2, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#6d4c41"; c.fillRect(380, 310, 120, 40);
          c.strokeStyle = "#a1887f"; c.lineWidth = 3;
          for (let i2 = -1; i2 <= 1; i2++) {
            c.beginPath(); c.moveTo(430, 315);
            c.quadraticCurveTo(430 + i2 * 20, 335, 430 + i2 * 34, 352);
            c.stroke();
          }
          /* new shoot up */
          c.strokeStyle = "#43a047"; c.lineWidth = 5;
          c.beginPath(); c.moveTo(430, 300); c.lineTo(430, 200); c.stroke();
          c.fillText(BI("branch pinned to soil", "शाखा मिट्टी में दबाई"), 320, 80);
        } else {
          /* grafting: scion on stock */
          c.strokeStyle = "#8d6e63"; c.lineWidth = 10;
          c.beginPath(); c.moveTo(280, 350); c.lineTo(280, 220); c.stroke(); /* stock */
          c.strokeStyle = "#43a047"; c.lineWidth = 7;
          c.beginPath(); c.moveTo(360, 120); c.lineTo(345, 220); c.stroke(); /* scion */
          /* join point */
          c.fillStyle = "#ffd166";
          c.fillRect(275, 215, 75, 16);
          c.strokeStyle = "#ef5350"; c.lineWidth = 3;
          c.strokeRect(275, 215, 75, 16);
          /* leaves on scion */
          c.fillStyle = "#66bb6a";
          c.beginPath(); c.ellipse(370, 140, 30, 13, -0.5, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.ellipse(340, 115, 28, 12, 0.4, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("scion joined to stock", "बीजियों को बूएं से जोड़ा"), 320, 80);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(vgKind, 320, 385);
      }
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      pulse += dt;
      draw();
      raf = requestAnimationFrame(frame);
    }
    ranges.forEach(r2 => r2.addEventListener("input", update));
    dvSegs.forEach(s2 => s2.addEventListener("click", () => {
      divKind = s2.dataset.dv;
      dvSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    poSegs.forEach(s2 => s2.addEventListener("click", () => {
      poKind = s2.dataset.po;
      poSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    fiSegs.forEach(s2 => s2.addEventListener("click", () => {
      fiKind = s2.dataset.fi;
      fiSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    vgSegs.forEach(s2 => s2.addEventListener("click", () => {
      vgKind = s2.dataset.vg;
      vgSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Sound labs — batch 9 (c9_sound): wave characteristics,
     speed of sound vs temperature, echo distance-time.
     ============================================================ */
  function soundLab(mode, body) {
    const hint = {
      wave: BI("Stretch the wave — amplitude and frequency at will.",
               "तरंग खिंचें — आयाम व आवृत्ति अपनी मर्ज़ी से।"),
      speed: BI("Warmer air — faster sound.",
                "गर्म हवा — तेज़ ध्वनि।"),
      echo: BI("Double the distance — double the wait for the echo.",
               "दूरी दुगुनी — प्रतिध्वनि में दुगुनी देरी।"),
      hearing: BI("Slide the exponent — where does this frequency fall?",
                  "घातक चलाएँ — यह आवृत्ति कहाँ पड़ती है?")
    }[mode];
    const ctl = {
      wave: '<label class="sim-ctl"><span>' + BI("Frequency f", "आवृत्ति f") + '</span>' +
        '<input type="range" min="1" max="8" step="1" value="4"><output>4 Hz</output></label>' +
        '<label class="sim-ctl"><span>' + BI("Amplitude A", "आयाम A") + '</span>' +
        '<input type="range" min="1" max="8" step="1" value="4"><output>4</output></label>',
      speed: '<label class="sim-ctl"><span>' + BI("Air temperature", "वायु ताप") + '</span>' +
        '<input type="range" min="0" max="50" step="1" value="20"><output>20 °C</output></label>',
      echo: '<label class="sim-ctl"><span>' + BI("Distance to wall", "भित्ति तक दूरी") + '</span>' +
        '<input type="range" min="10" max="500" step="10" value="170"><output>170 m</output></label>',
      hearing: '<label class="sim-ctl"><span>' + BI("Frequency (10ⁿ Hz)", "आवृत्ति (10ⁿ Hz)") + '</span>' +
        '<input type="range" min="0" max="5" step="1" value="3"><output>10³ Hz</output></label>'
    }[mode];
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Sound wave · ध्वनि तरंग"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + ctl +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div>' +
      '<p class="sim-cap">' + BI("NCERT sound · ध्वनि", "ध्वनि") + '</p>' +
      '</div>';
    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r => r.nextElementSibling);
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;

    function update() {
      if (mode === "wave") {
        const f = +ranges[0].value, A = +ranges[1].value;
        outs[0].textContent = f + " Hz"; outs[1].textContent = A;
        const v = 100; /* cm/s teaching medium */
        const lam = v / f;
        reads[0].textContent = lam.toFixed(1) + " cm";
        reads[1].textContent = (1 / f).toFixed(3) + " s";
        labA.textContent = BI("Wavelength λ", "तरंगदैर्ध्य λ");
        labB.textContent = BI("Period T", "आवर्तकाल T");
        eq.textContent = BI("v = f λ → " + v + " = " + f + " × " + lam.toFixed(1) + " cm/s",
                            "v = f λ → " + v + " = " + f + " × " + lam.toFixed(1) + " cm/s");
        chip.textContent = BI("bigger A = louder · bigger f = shriller",
                              "बड़ा A = तेज़ · बड़ा f = तीखा");
      } else if (mode === "speed") {
        const T = +ranges[0].value;
        outs[0].textContent = T + " °C";
        const v = 331 + 0.6 * T;
        reads[0].textContent = v.toFixed(1) + " m/s";
        reads[1].textContent = T + " °C";
        labA.textContent = BI("Speed in air", "वायु में चाल");
        labB.textContent = BI("Temperature", "ताप");
        eq.textContent = BI("v = 331 + 0.6 T → " + v.toFixed(1) + " m/s",
                            "v =331 +0.6 T → " + v.toFixed(1) + " m/s");
        chip.textContent = T >= 35 ? BI("hot air — faster molecules, faster sound", "गर्म हवा — तेज़ अणु, तेज़ ध्वनि")
          : T <= 10 ? BI("cold air — slower sound", "ठंडी हवा — धीमी ध्वनि")
                    : BI("sound needs a medium — it travels in air", "ध्वनि को माध्यम चाहिए — हवा में चलती");
      } else if (mode === "echo") {
        const d = +ranges[0].value;
        outs[0].textContent = d + " m";
        const t = 2 * d / 340;
        reads[0].textContent = t.toFixed(2) + " s";
        reads[1].textContent = d + " m";
        labA.textContent = BI("Echo returns after", "प्रतिध्वनि लौटे");
        labB.textContent = BI("One-way distance", "एक-दिशा दूरी");
        eq.textContent = BI("time = 2d / v → 2×" + d + " /340 = " + t.toFixed(2) + " s",
                            "समय =2d / v →2×" + d + " /340 = " + t.toFixed(2) + " s");
        chip.textContent = BI("sound goes there and back —2d", "ध्वनि जाती और लौटती —2d");
      } else {
        const n = +ranges[0].value;
        const freq = Math.pow(10, n);
        outs[0].textContent = "10" + ["\u2070","\u00b9","\u00b2","\u00b3","\u2074","\u2075"][n] + " Hz";
        const band = freq < 20 ? "infrasonic" : freq > 20000 ? "ultrasonic" : "audible";
        reads[0].textContent = band.charAt(0).toUpperCase() + band.slice(1);
        reads[1].textContent = band === "infrasonic" ? BI("Elephants, whales", "\u0939\u093e\u0925\u0940, \u0935\u094d\u0939\u0947\u0932")
          : band === "ultrasonic" ? BI("Bats, dolphins, scans", "\u091a\u092e\u0917\u093e\u0926\u0921\u093c, \u0921\u0949\u0932\u094d\u092b\u093c\u093f\u0928, \u0938\u094d\u0915\u0948\u0928")
          : BI("Humans, birds", "\u092e\u0928\u0941\u0937\u094d\u092f, \u092a\u0915\u094d\u0937\u0940");
        labA.textContent = BI("Range", "\u0936\u094d\u0930\u0947\u0923\u0940");
        labB.textContent = BI("Heard by", "\u0938\u0941\u0928\u0928\u0947 \u0935\u093e\u0932\u0947");
        eq.textContent = "human window:20 \u201320,000 Hz \u00b7 f = " + freq.toLocaleString("en") + " Hz";
        chip.textContent = band === "infrasonic" ? BI("below hearing \u2014 herds rumble across km", "\u0936\u094d\u0930\u0935\u0923 \u0938\u0947 \u0928\u0940\u091a\u0947 \u2014 \u091d\u0941\u0902\u0921 \u0915\u093f\u092e\u0940 \u0924\u0915 \u0917\u0941\u0928\u0917\u0941\u0928\u093e\u0939\u091f")
          : band === "ultrasonic" ? BI("bats echolocate \u00b7 hospital ultrasound", "\u092c\u0932\u0942\u0928 \u0907\u0915\u094b\u0932\u094b\u0915\u0947\u0936\u0928 \u00b7 \u0905\u0938\u094d\u092a\u0924\u093e\u0932 \u0905\u0932\u094d\u091f\u094d\u0930\u093e\u0938\u093e\u0909\u0902\u0921")
                                  : BI("the window of human hearing", "\u092e\u093e\u0928\u0935 \u0936\u094d\u0930\u0935\u0923 \u0915\u0940 \u0916\u093f\u0921\u0915\u0940");
      }
    }
    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "wave") {
        const f = +ranges[0].value, A = +ranges[1].value;
        const mid = 210, amp = 12 + A * 14;
        /* axis */
        c.strokeStyle = "#41607c"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(40, mid); c.lineTo(600, mid); c.stroke();
        /* live sine — neon */
        const lamPx = 560 / (f * 1.5); /* f cycles across */
        neon(c, () => {
          for (let x2 = 40; x2 <= 600; x2 += 4) {
            const y2 = mid - Math.sin((x2 - 40) / lamPx * Math.PI * 2 + pulse * 4) * amp;
            if (x2 === 40) c.moveTo(x2, y2); else c.lineTo(x2, y2);
          }
        }, "#7fd0ef", 3.5);
        /* λ marker between two crests */
        const c1x = 40 + lamPx * 0.25 + pulse * 0, c2x = c1x + lamPx;
        c.strokeStyle = "#ffd166"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(c1x, 60); c.lineTo(c2x, 60); c.stroke();
        c.beginPath(); c.moveTo(c1x, 54); c.lineTo(c1x, 66); c.moveTo(c2x, 54); c.lineTo(c2x, 66); c.stroke();
        c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("λ = " + (100 / f).toFixed(1) + " cm", (c1x + c2x) / 2, 48);
        /* amplitude marker */
        neon(c, () => { c.moveTo(560, mid); c.lineTo(560, mid - amp); }, "#ff8a5c", 2.5);
        c.fillStyle = "#ff8a5c"; c.fillText("A", 574, mid - amp / 2);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(f + " Hz · " + A + " amplitude", 320, 375);
      } else if (mode === "speed") {
        const T = +ranges[0].value;
        const v = 331 + 0.6 * T;
        /* speaker */
        c.fillStyle = "#8a6d3b"; c.fillRect(70, 170, 54, 70);
        c.fillStyle = "#eaf6ff"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("SRC", 97, 250);
        /* expanding wavefronts — spacing grows with v */
        const spacing = 40 + (v - 331) * 0.9;
        for (let i = 0; i < 6; i++) {
          const x2 = 140 + ((i * spacing + pulse * v * 0.7) % 460);
          c.strokeStyle = "rgba(127,208,239," + (0.75 - (x2 - 140) / 700) + ")";
          c.lineWidth = 3;
          c.shadowColor = "rgba(127,208,239,.9)";
          c.shadowBlur = 9;
          c.beginPath(); c.arc(124, 205, x2 - 124, -0.9, 0.9); c.stroke();
          c.shadowBlur = 0;
        }
        c.fillStyle = "#ffd166"; c.font = "700 16px Arial,sans-serif";
        c.fillText(v.toFixed(1) + " m/s", 400, 90);
        c.fillStyle = "#9fc3dd"; c.font = "600 13px Arial,sans-serif";
        c.fillText("T = " + T + " °C", 400, 118);
        c.fillStyle = "#5b7893";
        c.fillText(BI("warmer → faster molecules → faster compression waves",
                      "गर्म → तेज़ अणु → तेज़ संपीड़न तरंगें"), 320, 375);
      } else if (mode === "echo") {
        const d = +ranges[0].value;
        /* person + wall */
        orb(c, 90, 250, 14, "#eaf6ff", false);
        c.fillStyle = "#eaf6ff";
        c.fillRect(83, 264, 14, 46);
        c.fillStyle = "#8fb7a0"; c.fillRect(560, 80, 40, 240);
        c.fillStyle = "#eaf6ff"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("wall", "भित्ति"), 580, 70);
        /* ground */
        c.strokeStyle = "#41607c"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(40, 312); c.lineTo(610, 312); c.stroke();
        /* distance label */
        c.strokeStyle = "#ffd166"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(110, 345); c.lineTo(555, 345); c.stroke();
        c.fillStyle = "#ffd166"; c.font = "700 14px Arial,sans-serif";
        c.fillText("d = " + d + " m", 330, 368);
        /* outbound + return pulses */
        const cyc = (pulse * 0.5) % 2;
        if (cyc < 1) {
          const x2 = 110 + cyc * 445;
          orb(c, x2, 240, 9, "#7fd0ef");
          c.fillStyle = "#7fd0ef"; c.fillText("→ " + BI("going", "जा रही"), x2, 214);
        } else {
          const x2 = 555 - (cyc - 1) * 445;
          orb(c, x2, 240, 9, "#ff8a5c");
          c.fillStyle = "#ff8a5c"; c.fillText(BI("returning", "लौट रही") + " →", x2, 214);
        }
        const t = 2 * d / 340;
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
        c.fillText(BI("echo after ", "प्रतिध्वनि ") + t.toFixed(2) + " s", 330, 120);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("v =340 m/s", 330, 146);
      } else {
        const n = +ranges[0].value;
        const freq = Math.pow(10, n);
        const x0 = 60, x1 = 580, yb = 240;
        const bandX = f2 => x0 + (Math.log10(Math.max(1, f2)) / 5) * (x1 - x0);
        c.fillStyle = "#455a64"; c.fillRect(x0, yb - 26, bandX(20) - x0, 52);
        c.fillStyle = "#43a047"; c.fillRect(bandX(20), yb - 26, bandX(20000) - bandX(20), 52);
        c.fillStyle = "#ffd166"; c.fillRect(bandX(20000), yb - 26, x1 - bandX(20000), 52);
        c.strokeStyle = "#0a1826"; c.lineWidth = 2; c.strokeRect(x0, yb - 26, x1 - x0, 52);
        c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("infrasonic", "\u0905\u0927\u0935\u091a\u093e\u0930\u0938\u094d\u0928\u093e"), (x0 + bandX(20)) / 2, yb + 46);
        c.fillText(BI("audible20\u201320k", "\u0936\u094d\u0930\u0935\u094d\u092f20\u201320k"), (bandX(20) + bandX(20000)) / 2, yb + 46);
        c.fillText(BI("ultrasonic", "\u0905\u0927\u0935\u091a\u093e\u0930"), (bandX(20000) + x1) / 2, yb + 46);
        const mx2 = Math.min(x1, Math.max(x0, bandX(freq)));
        c.fillStyle = "#eaf6ff";
        c.beginPath(); c.moveTo(mx2, yb - 40); c.lineTo(mx2 - 10, yb - 58); c.lineTo(mx2 + 10, yb - 58); c.closePath(); c.fill();
        neon(c, () => { c.moveTo(mx2, yb - 40); c.lineTo(mx2, yb + 26); }, "#eaf6ff", 3);
        c.fillStyle = "#ffd166"; c.font = "700 14px Arial,sans-serif";
        c.fillText((freq >= 1000 ? (freq / 1000) + " kHz" : freq + " Hz"), mx2, yb - 66);
        c.fillStyle = "#5b7893"; c.font = "600 11px Arial,sans-serif";
        c.fillText(BI("whales", "\u0935\u094d\u0939\u0947\u0932"), (x0 + bandX(20)) / 2, yb - 80);
        c.fillText(BI("you + birds", "\u0906\u092a + \u092a\u0915\u094d\u0937\u0940"), (bandX(20) + bandX(20000)) / 2, yb - 80);
        c.fillText(BI("bats + scans", "\u091a\u092e\u0917\u093e\u0926\u0921\u093c + \u0938\u094d\u0915\u0948\u0928"), (bandX(20000) + x1) / 2, yb - 80);
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
        c.fillText(BI("hearing range \u2014 log scale", "\u0936\u094d\u0930\u0935\u0923 \u0915\u094d\u0937\u0947\u0924\u094d\u0930 \u2014 \u0932\u0949\u0917 \u092e\u093e\u092a\u0915"), 320, 60);
      }
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      pulse += dt;
      draw();
      raf = requestAnimationFrame(frame);
    }
    ranges.forEach(r2 => r2.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Atom labs — batch 8 (c9_atom + c9_atomic_foundations):
     gold-foil, shell filling, valency dots, covalent sharing,
     ionic transfer.
     ============================================================ */
  function atomLab(mode, body) {
    const shellsOf = Z => {
      const caps = [2, 8, 8, 2], sh = [];
      let z = Z;
      for (const cap of caps) { if (z <= 0) break; sh.push(Math.min(cap, z)); z -= Math.min(cap, z); }
      return sh;
    };
    const isNoble = Z => Z === 2 || Z === 10 || Z === 18;
    const SYMBOLS = ["", "H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne",
                     "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca"];
    const hint = {
      foil: BI("Most α pass through — the atom is mostly empty space.",
               "अधिकांश α गुज़रते हैं — परमाणु ज़्यादातर खाली है।"),
      shells: BI("Fill the shells —2,8,8,2 — watch them orbit.",
                 "कक्षाएँ भरें —2,8,8,2 — परिक्रमा देखें।"),
      valency: BI("Outermost electrons decide how atoms bond.",
                  "बाह्यतम इलेक्ट्रॉन बंधन तय करते हैं।"),
      covalent: BI("Sharing pairs — single, double, triple.",
                   "साझा युग्म — एकल, दोहरी, तिहरी।"),
      ionic: BI("Metal hands its electron over — ions attract.",
                 "धातु अपना इलेक्ट्रॉन देती है — आयन आकर्षित।"),
      numbers: BI("Protons set Z, protons + neutrons set A.",
                   "प्रोटॉन Z तय, प्रोटॉन + न्यूट्रॉन A तय।"),
      models: BI("Dalton's ball, Thomson's pudding, Rutherford's nucleus, Bohr's shells.",
                 "डाल्टन की गेंद, थॉमसन की पुडिंग, रदरफ़ोर्ड का केंद्रक, बोर की कक्षाएँ।")
    }[mode];
    let controls = "";
    if (mode === "models") controls =
      '<label class="sim-ctl"><span>' + BI("Model year", "मॉडल वर्ष") + '</span>' +
      '<input type="range" min="0" max="3" step="1" value="0"><output>Dalton1808</output></label>';
    if (mode === "foil") controls =
      '<label class="sim-ctl"><span>' + BI("Foil thickness", "पत्र की मोटाई") + '</span>' +
      '<input type="range" min="0" max="5" step="1" value="0"><output>0</output></label>';
    if (mode === "numbers") controls =
      '<label class="sim-ctl"><span>' + BI("Protons (Z)", "प्रोटॉन (Z)") + '</span>' +
      '<input type="range" min="1" max="18" step="1" value="6"><output>6</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Neutrons", "न्यूट्रॉन") + '</span>' +
      '<input type="range" min="0" max="22" step="1" value="6"><output>6</output></label>';
    if (mode === "shells" || mode === "valency") controls =
      '<label class="sim-ctl"><span>' + BI("Atomic number Z", "परमाणु क्रमांक Z") + '</span>' +
      '<input type="range" min="1" max="20" step="1" value="8"><output>Z = 8</output></label>';
    if (mode === "covalent") controls =
      '<label class="sim-ctl"><span>' + BI("Shared pairs", "साझा युग्म") + '</span>' +
      '<input type="range" min="1" max="3" step="1" value="1"><output>1</output></label>';
    if (mode === "ionic") controls =
      '<div class="sim-seg" role="group" aria-label="Compound · यौगिक">' +
      '<button type="button" data-ion="nacl" aria-pressed="true">NaCl</button>' +
      '<button type="button" data-ion="mgo" aria-pressed="false">MgO</button></div>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Atomic model · परमाणु मॉडल"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div>' +
      '<p class="sim-cap">' + BI("NCERT atomic structure · परमाणु संरचना", "परमाणु संरचना") + '</p>' +
      '</div>';
    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r => r.nextElementSibling);
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const ionSegs = [...body.querySelectorAll("[data-ion]")];
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let ionKind = "nacl";
    const foilParts = [];
    for (let i = 0; i < 40; i++) foilParts.push({ y: 60 + (i * 37) % 280, t: (i * 0.17) % 1, kind: i % 7 });

    function update() {
      if (mode === "models") {
        const NAMES = ["Dalton (1808)", "Thomson (1904)", "Rutherford (1911)", "Bohr (1913)"];
        const NAMES_HI = ["डाल्टन (1808)", "थॉमसन (1904)", "रदरफ़ोर्ड (1911)", "बोर (1913)"];
        const IDEA = ["solid indestructible sphere", "plum pudding — e⁻ in soup",
                      "mostly empty · tiny nucleus", "electrons orbit in fixed shells"];
        const IDEA_HI = ["ठोस अविनाशी गेंद", "प्लम पुडिंग — सूप में e⁻",
                         "ज़्यादातर खाली · छोटा केंद्रक", "निश्चित कक्षाओं में e⁻ परिक्रमा"];
        const EXP = ["each element one atom", "cathode rays", "gold foil scattering",
                     "hydrogen spectrum lines"];
        const EXP_HI = ["प्रत्येक तत्व एक परमाणु", "कैथोड किरणें", "स्वर्ण पत्र बिखराव",
                        "हाइड्रोजन वर्णक्रम रेखाएँ"];
        const m = +ranges[0].value;
        outs[0].textContent = BI(NAMES[m], NAMES_HI[m]);
        reads[0].textContent = BI(IDEA[m], IDEA_HI[m]);
        reads[1].textContent = BI(EXP[m], EXP_HI[m]);
        labA.textContent = BI("Idea", "विचार");
        labB.textContent = BI("Evidence", "प्रमाण");
        eq.textContent = [" Dalton's theory → solid spheres",
                          " Thomson: e⁻ discovered, −1.6×10⁻¹⁹ C",
                          " Rutherford: nucleus tiny in mostly-empty atom",
                          " Bohr: quantised orbits, Eₙ = −13.6/n² eV"][m];
        chip.textContent = m === 0 ? BI("atoms of each element identical & indivisible",
                                        "एक तत्व के परमाणु समान व अविभाज्य")
          : m === 1 ? BI("positive sphere with embedded electrons",
                         "निहित इलेक्ट्रॉन वाला धनात्मक गोलार्ध")
          : m === 2 ? BI("α mostly pass — few bounce back",
                         "अधिकांश α गुज़रते — कुछ लौटते")
                    : BI("quantised orbits — stable electrons",
                         "आयतांकित कक्षाएँ — स्थिर इलेक्ट्रॉन");
        return;
      }
      if (mode === "numbers") {
        const EL = [["H","Hydrogen"],["He","Helium"],["Li","Lithium"],["Be","Beryllium"],["B","Boron"],["C","Carbon"],["N","Nitrogen"],["O","Oxygen"],["F","Fluorine"],["Ne","Neon"],["Na","Sodium"],["Mg","Magnesium"],["Al","Aluminium"],["Si","Silicon"],["P","Phosphorus"],["S","Sulfur"],["Cl","Chlorine"],["Ar","Argon"]];
        const z = +ranges[0].value, n = +ranges[1].value;
        outs[0].textContent = z; outs[1].textContent = n;
        const a = z + n;
        reads[0].textContent = EL[z - 1][0] + " \u00b7 Z = " + z;
        reads[1].textContent = "A = " + a + " (" + z + "p + " + n + "n)";
        labA.textContent = BI("Element \u00b7 atomic number", "\u0924\u0924\u094d\u0935 \u00b7 \u092a\u0930\u092e\u093e\u0923\u0941 \u0905\u0902\u0915 \u0938\u0902\u0916\u094d\u092f");
        labB.textContent = BI("Mass number", "\u0926\u094d\u0930\u0935\u094d\u092f\u092e\u093e\u0928 \u0938\u0902\u0916\u094d\u092f");
        eq.textContent = EL[z - 1][1] + " \u00b7 " + EL[z - 1][0] + " \u00b7 Z=" + z + ", A=" + a;
        chip.textContent = BI("isotopes: same Z, different A \u00b7 isobars: same A, different Z",
                              "\u0938\u092e\u093e\u0928\u0941\u092a\u093e\u0924: \u0938\u092e\u093e\u0928 Z, \u092d\u093f\u0928\u094d\u0928 A \u00b7 \u0938\u092e\u092d\u093e\u0930\u0940\u092a\u0924: \u0938\u092e\u093e\u0928 A");
        return;
      }
      if (mode === "foil") {
        const n = +ranges[0].value;
        outs[0].textContent = n;
        const passed = Math.round(100 * Math.pow(0.8, n));
        reads[0].textContent = passed + "%";
        reads[1].textContent = (100 - passed) + "%";
        labA.textContent = BI("Passed straight through", "सीधे गुज़रे");
        labB.textContent = BI("Deflected", "प्रवीण");
        eq.textContent = BI("α + gold foil → most pass, few deflect",
                            "α + स्वर्ण पत्र → अधिकांश गुज़रें, कुछ विक्षेपित");
        chip.textContent = n === 0 ? BI("empty space — nothing to hit", "खाली स्थान — टक्कर नहीं")
          : n >= 4 ? BI("rare large-angle bounce → dense nucleus", "दुर्लभ बड़ा कोण → घना नाभिक")
                   : BI("small deflections — positive nucleus", "लघु विक्षेपण → धनात्मक नाभिक");
      } else if (mode === "shells") {
        const Z = +ranges[0].value;
        outs[0].textContent = "Z = " + Z;
        const sh = shellsOf(Z);
        reads[0].textContent = sh.join(",");
        reads[1].textContent = String(sh[sh.length - 1]);
        labA.textContent = BI("Configuration", "विन्यास");
        labB.textContent = BI("Outermost shell", "बाह्यतम कक्षा");
        eq.textContent = BI(SYMBOLS[Z] + " → shells " + sh.join(" + "), SYMBOLS[Z] + " → कक्षाएँ " + sh.join(" + "));
        chip.textContent = isNoble(Z) ? BI("noble gas — full outer shell", "उत्कृष्ट गैस — पूर्ण बाह्य कक्षा")
          : sh[sh.length - 1] === 1 ? BI("reactive — gives away one electron", "अभिक्रियाशील — एक इलेक्ट्रॉन देता")
                                    : BI("wants to complete its shell", "कक्षा पूर्ण करना चाहता");
      } else if (mode === "valency") {
        const Z = +ranges[0].value;
        outs[0].textContent = "Z = " + Z;
        const sh = shellsOf(Z);
        const val = isNoble(Z) ? 0 : sh[sh.length - 1];
        const withH = val > 4 ? 8 - val : val;
        reads[0].textContent = String(val);
        reads[1].textContent = withH + " H";
        labA.textContent = BI("Valency", "संयोजकता");
        labB.textContent = BI("Bonds with H", "H से बंधन");
        eq.textContent = BI(SYMBOLS[Z] + " · dots = " + val + " · octet need = " + (val > 4 ? 8 - val : val),
                            SYMBOLS[Z] + " · बिंदु = " + val + " · ऑक्टेट आवश्यक = " + (val > 4 ? 8 - val : val));
        chip.textContent = val === 0 ? BI("noble gas — valency zero", "उत्कृष्ट गैस — संयोजकता शून्य")
          : Z <= 3 || Z === 11 || Z === 12 || Z === 13 || Z === 19 || Z === 20
            ? BI("metal — loses electrons", "धातु — इलेक्ट्रॉन त्यागती")
            : BI("non-metal — shares or gains", "अधातु — साझा या ग्रहण");
      } else if (mode === "covalent") {
        const pairs = +ranges[0].value;
        outs[0].textContent = pairs;
        const bond = ["", "single", "double", "triple"][pairs];
        reads[0].textContent = bond;
        reads[1].textContent = pairs + " pair" + (pairs > 1 ? "s" : "");
        labA.textContent = BI("Bond", "बंधन");
        labB.textContent = BI("Shared pairs", "साझा युग्म");
        eq.textContent = BI("A" + ["", "–", "=", "≡"][pairs] + "B · " + pairs + " shared electron pair" + (pairs > 1 ? "s" : ""),
                            "A" + ["", "–", "=", "≡"][pairs] + "B · " + pairs + " साझा इलेक्ट्रॉन युग्म");
        chip.textContent = BI("non-metals share to complete octets", "अधातु ऑक्टेट हेतु साझा करते");
      } else {
        const mgo = ionKind === "mgo";
        reads[0].textContent = mgo ? "2 electrons" : "1 electron";
        reads[1].textContent = mgo ? "Mg²⁺ O²⁻" : "Na⁺ Cl⁻";
        labA.textContent = BI("Transferred", "हस्तांतरित");
        labB.textContent = BI("Ions formed", "बने आयन");
        eq.textContent = mgo ? "Mg → Mg²⁺ + 2e⁻ · O + 2e⁻ → O²⁻"
                             : "Na → Na⁺ + e⁻ · Cl + e⁻ → Cl⁻";
        chip.textContent = BI("opposite charges attract — ionic bond", "विपरीत आवेश आकर्षित — आयनिक बंधन");
      }
    }
    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "models") {
        const m = +ranges[0].value;
        const cx2 = 320, cy2 = 220;
        if (m === 0) {
          orb(c, cx2, cy2, 90, "#7fd0ef");
          c.fillStyle = "#0a1826"; c.font = "700 16px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("solid sphere", cx2, cy2 + 5);
        } else if (m === 1) {
          c.fillStyle = "rgba(127,208,239,.4)";
          c.beginPath(); c.arc(cx2, cy2, 100, 0, Math.PI * 2); c.fill();
          c.strokeStyle = "#7fd0ef"; c.lineWidth = 3;
          c.beginPath(); c.arc(cx2, cy2, 100, 0, Math.PI * 2); c.stroke();
          c.fillStyle = "#ffd166";
          const pts = [[-50, -40], [40, -55], [60, 30], [-30, 55], [0, 0], [-65, 10], [20, 65]];
          pts.forEach(pt => orb(c, cx2 + pt[0], cy2 + pt[1], 9, "#ffd166", false));
          c.fillStyle = "#0a1826"; c.font = "700 14px Arial,sans-serif";
          c.fillText("e⁻ in + soup", cx2, cy2 + 4);
        } else if (m === 2) {
          c.strokeStyle = "#41607c"; c.lineWidth = 2;
          c.beginPath(); c.arc(cx2, cy2, 120, 0, Math.PI * 2); c.stroke();
          orb(c, cx2, cy2, 16, "#ef5350");
          c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("nucleus", cx2, cy2 - 30);
          c.strokeStyle = "#4fd1a5"; c.lineWidth = 3;
          c.beginPath(); c.moveTo(40, 140); c.lineTo(600, 140); c.stroke();
          c.beginPath(); c.moveTo(40, 300); c.lineTo(600, 300); c.stroke();
          c.beginPath(); c.moveTo(40, 215); c.lineTo(250, 215); c.stroke();
          c.beginPath(); c.moveTo(250, 215); c.lineTo(120, 90); c.stroke();
          c.fillStyle = "#4fd1a5"; c.font = "700 12px Arial,sans-serif";
          c.fillText("α mostly pass", 500, 130);
          c.fillStyle = "#ffd166";
          c.fillText("few bounce back", 140, 80);
        } else {
          [50, 85, 120, 150].forEach((r2, n2) => {
            const oc = n2 === 0 ? "#ffd166" : "#5b87a8";
            neon(c, () => c.arc(cx2, cy2, r2, 0, Math.PI * 2), oc, 2.5);
            const a2 = pulse * (1.6 - n2 * 0.3) + n2;
            const ex2 = cx2 + Math.cos(a2) * r2, ey2 = cy2 + Math.sin(a2) * r2;
            orb(c, ex2, ey2, 7, "#7fd0ef");
          });
          orb(c, cx2, cy2, 14, "#ef5350");
          c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("K L M N", cx2, cy2 + 175);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(["Dalton", "Thomson", "Rutherford", "Bohr"][m] +
          BI(" — evolution of the atomic model", " — परमाणु मॉडल का विकास"), 320, 385);
        return;
      }
      if (mode === "numbers") {
        const EL = [["H","Hydrogen"],["He","Helium"],["Li","Lithium"],["Be","Beryllium"],["B","Boron"],["C","Carbon"],["N","Nitrogen"],["O","Oxygen"],["F","Fluorine"],["Ne","Neon"],["Na","Sodium"],["Mg","Magnesium"],["Al","Aluminium"],["Si","Silicon"],["P","Phosphorus"],["S","Sulfur"],["Cl","Chlorine"],["Ar","Argon"]];
        const z = +ranges[0].value, n = +ranges[1].value, a = z + n;
        orb(c, 320, 210, 34, "#8d3a44", false);
        for (let k = 0; k < n; k++) {
          const ang = (k / Math.max(1, n)) * Math.PI * 2;
          orb(c, 320 + Math.cos(ang) * 34, 210 + Math.sin(ang) * 34, 10, "#9fc3dd", false);
        }
        for (let k = 0; k < z; k++) {
          const ang = (k / Math.max(1, z)) * Math.PI * 2 + 0.4;
          orb(c, 320 + Math.cos(ang) * 16, 210 + Math.sin(ang) * 16, 7, "#ffd166", false);
        }
        c.strokeStyle = "#41607c"; c.lineWidth = 2;
        const SH = [2, 8, 8, 2];
        let left = z, r = 70;
        for (let sh = 0; sh < 4 && left > 0; sh++) {
          c.beginPath(); c.arc(320, 210, r, 0, Math.PI * 2); c.stroke();
          const put = Math.min(left, SH[sh]);
          for (let k = 0; k < put; k++) {
            const ang = (k / SH[sh]) * Math.PI * 2 + sh;
            orb(c, 320 + Math.cos(ang) * r, 210 + Math.sin(ang) * r, 8, "#4fd1a5", false);
          }
          left -= put; r += 42;
        }
        c.fillStyle = "#eaf6ff"; c.font = "700 46px Georgia,serif"; c.textAlign = "center";
        c.fillText(EL[z - 1][0], 110, 150);
        c.fillStyle = "#9fc3dd"; c.font = "700 16px Arial,sans-serif";
        c.fillText("Z = " + z + " \u00b7 A = " + a, 110, 186);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(EL[z - 1][1] + " \u00b7 " + z + "p + " + n + "n", 110, 214);
        c.fillText(BI("yellow = protons \u00b7 blue = neutrons \u00b7 green = electrons",
                      "\u092a\u0940\u0932\u093e = \u092a\u094d\u0930\u094b\u091f\u0928 \u00b7 \u0928\u0940\u0932\u093e = \u0928\u094d\u092f\u0942\u091f\u094d\u0930\u0928 \u00b7 \u0939\u0930\u093e = \u0907\u0932\u0947\u0915\u094d\u091f\u094d\u0930\u093e\u0928"), 320, 385);
        return;
      }
      if (mode === "foil") {
        const n = +ranges[0].value;
        /* gun */
        c.fillStyle = "#8a6d3b"; c.fillRect(40, 170, 70, 60);
        c.fillStyle = "#eaf6ff"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("α source", 75, 248);
        /* foil */
        c.fillStyle = "rgba(255,209,102," + (0.25 + n * 0.14) + ")";
        c.fillRect(330, 40, 10 + n * 3, 320);
        c.fillStyle = "#ffd166"; c.fillText("Au foil", 345, 30);
        /* particles */
        foilParts.forEach(p2 => {
          const t2 = (p2.t + pulse * 0.45) % 1;
          const x2 = 110 + t2 * 480;
          let y2 = p2.y, deflected = false;
          if (x2 > 335 && p2.kind < n + 1 && p2.kind % 3 !== 2) {
            deflected = true;
            const push = (x2 - 335) * (0.25 + (p2.kind % 3) * 0.3);
            y2 = p2.y + (p2.y % 2 ? 1 : -1) * push;
          } else if (x2 > 335 && p2.kind % 7 === 3 && n >= 4) {
            deflected = true;
            y2 = p2.y + Math.sin(x2 * 0.1) * 40;
          }
          orb(c, x2, y2, 5, deflected ? "#ff8a5c" : "#7fd0ef", false);
        });
        c.fillStyle = "#5b7893"; c.font = "600 13px Arial,sans-serif";
        c.fillText(n === 0 ? BI("every particle passes", "हर कण गुज़रता")
                           : BI("orange = deflected α", "नारंगी = विक्षेपित α"), 470, 370);
      } else if (mode === "shells") {
        const Z = +ranges[0].value;
        const sh = shellsOf(Z), cx2 = 320, cy2 = 210;
        /* nucleus */
        orb(c, cx2, cy2, 22 + Z * 0.5, "#ff8a5c");
        c.fillStyle = "#0a1826"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(SYMBOLS[Z], cx2, cy2 + 5);
        /* shells + electrons */
        const cols = ["#7fd0ef", "#4fd1a5", "#ffd166", "#c792ea"];
        sh.forEach((cnt, si) => {
          const R = 60 + si * 48;
          neon(c, () => c.arc(cx2, cy2, R, 0, Math.PI * 2), cols[si % 4], 2);
          for (let e = 0; e < cnt; e++) {
            const ang = pulse * (1.4 - si * 0.25) + (e / cnt) * Math.PI * 2;
            const ex2 = cx2 + Math.cos(ang) * R, ey2 = cy2 + Math.sin(ang) * R;
            orb(c, ex2, ey2, 7, cols[si % 4]);
          }
          c.fillStyle = cols[si % 4]; c.font = "700 12px Arial,sans-serif";
          c.fillText(["K", "L", "M", "N"][si] + " = " + cnt, cx2 + R * 0.7, cy2 - R * 0.7);
        });
        c.fillStyle = "#5b7893"; c.font = "600 13px Arial,sans-serif";
        c.fillText(sh.join(" , "), 320, 380);
      } else if (mode === "valency") {
        const Z = +ranges[0].value;
        const sh = shellsOf(Z);
        const val = isNoble(Z) ? 0 : sh[sh.length - 1];
        const cx2 = 320, cy2 = 210;
        /* element symbol */
        c.fillStyle = "#eaf6ff"; c.font = "700 64px Georgia,serif"; c.textAlign = "center";
        c.fillText(SYMBOLS[Z], cx2, cy2 + 22);
        /* dots around */
        for (let d = 0; d < val; d++) {
          const ang = -Math.PI / 2 + (d / Math.max(1, val)) * Math.PI * 2;
          const dx2 = cx2 + Math.cos(ang) * 78, dy2 = cy2 + Math.sin(ang) * 78;
          orb(c, dx2, dy2, 9, "#ffd166");
          if (val % 2 === 1 || d % 2 === 0) {
            /* pair styling: draw second dot of each pair slightly out */
          }
        }
        c.strokeStyle = "#2c4a63"; c.setLineDash([4, 5]); c.lineWidth = 2;
        c.beginPath(); c.arc(cx2, cy2, 100, 0, Math.PI * 2); c.stroke();
        c.setLineDash([]);
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
        c.fillText(val + " " + BI("valence electron" + (val === 1 ? "" : "s"), "संयोजक इलेक्ट्रॉन"), cx2, 360);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(isNoble(Z) ? BI("stable — full shell", "स्थिर — पूर्ण कक्षा")
                              : BI("outermost shell: " + sh[sh.length - 1], "बाह्यतम कक्षा: " + sh[sh.length - 1]), cx2, 60);
      } else if (mode === "covalent") {
        const pairs = +ranges[0].value;
        const cxA = 240, cxB = 400, cy2 = 210;
        /* nuclei */
        orb(c, cxA, cy2, 40, "#7fd0ef");
        orb(c, cxB, cy2, 40, "#ff8a5c");
        c.fillStyle = "#0a1826"; c.font = "700 26px Georgia,serif"; c.textAlign = "center";
        c.fillText("A", cxA, cy2 + 9); c.fillText("B", cxB, cy2 + 9);
        /* shared pairs between */
        for (let p2 = 0; p2 < pairs; p2++) {
          const off = (p2 - (pairs - 1) / 2) * 26;
          const bob = Math.sin(pulse * 3 + p2) * 3;
          orb(c, 320 - 9, cy2 + off + bob, 8, "#ffd166", false);
          orb(c, 320 + 9, cy2 + off + bob, 8, "#eaf6ff", false);
        }
        /* bond line style */
        for (let p2 = 0; p2 < pairs; p2++) {
          const off = (p2 - (pairs - 1) / 2) * 26;
          neon(c, () => { c.moveTo(cxA + 42, cy2 + off); c.lineTo(cxB - 42, cy2 + off); }, "#ffd166", 3);
        }
        /* lone pairs */
        [[cxA - 56, cy2 - 30], [cxA - 56, cy2 + 30], [cxB + 56, cy2 - 30], [cxB + 56, cy2 + 30]].forEach(l2 => {
          orb(c, l2[0], l2[1], 6, "#9fc3dd", false);
        });
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif";
        c.fillText(["", "A–B single", "A=B double", "A≡B triple"][pairs], 320, 90);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("yellow = shared, blue = lone pairs", "पीला = साझा, नीला = एकाकी युग्म"), 320, 360);
      } else {
        const mgo = ionKind === "mgo";
        const cxA = 230, cxB = 430, cy2 = 210;
        /* ions */
        orb(c, cxA, cy2, 46, "#7fd0ef");
        orb(c, cxB, cy2, 46, "#ff8a5c");
        c.fillStyle = "#0a1826"; c.font = "700 22px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(mgo ? "Mg" : "Na", cxA, cy2 + 8);
        c.fillText(mgo ? "O" : "Cl", cxB, cy2 + 8);
        /* charge labels */
        c.fillStyle = "#0d47a1"; c.font = "700 16px Arial,sans-serif";
        c.fillText(mgo ? "2+" : "+", cxA + 34, cy2 - 34);
        c.fillStyle = "#b71c1c";
        c.fillText(mgo ? "2−" : "−", cxB + 34, cy2 - 34);
        /* transferring electron(s) — hop animation */
        const hops = mgo ? 2 : 1;
        for (let e = 0; e < hops; e++) {
          const t2 = ((pulse * 0.7 + e * 0.5) % 1);
          const ex2 = cxA + (cxB - cxA) * t2, ey2 = cy2 - 60 - Math.sin(t2 * Math.PI) * 40;
          orb(c, ex2, ey2, 8, "#ffd166");
          c.fillStyle = "#0a1826"; c.font = "700 10px Arial,sans-serif";
          c.fillText("e⁻", ex2, ey2 + 3);
        }
        /* attraction line */
        c.strokeStyle = "rgba(255,255,255,.45)"; c.setLineDash([6, 6]); c.lineWidth = 2;
        c.beginPath(); c.moveTo(cxA + 50, cy2); c.lineTo(cxB - 50, cy2); c.stroke();
        c.setLineDash([]);
        c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif";
        c.fillText(BI("electrostatic attraction", "विद्युत आकर्षण"), 330, 140);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("metal gives · non-metal takes", "धातु देती · अधातु लेता"), 330, 360);
      }
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      pulse += dt;
      draw();
      raf = requestAnimationFrame(frame);
    }
    ranges.forEach(r2 => r2.addEventListener("input", update));
    ionSegs.forEach(s2 => s2.addEventListener("click", () => {
      ionKind = s2.dataset.ion;
      ionSegs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Work & energy labs — batch 7 (c9_work_energy): W = F·s·cosθ,
     pendulum conservation, lever/pulley MA.
     ============================================================ */
  function workLab(mode, body) {
    const hint = {
      work: BI("Pull at an angle — only the along-motion component does work.",
               "कोण पर खींचें — केवल गति के अनुकौण घटक कार्य करता है।"),
      pendulum: BI("Same energy, changing form — height buys speed.",
                   "वही ऊर्जा, रूप बदलता — ऊँचाई चाल खरीदती है।"),
      machine: BI("A longer effort arm or more strands — less effort.",
                  "लंबा प्रयास-भुजा या अधिक तंतु — कम प्रयास।"),
      power: BI("Same work, less time — more power.",
                "वही कार्य, कम समय — अधिक शक्ति।")
    }[mode];
    let controls = "";
    if (mode === "work") controls =
      '<label class="sim-ctl"><span>' + BI("Force F", "बल F") + '</span>' +
      '<input type="range" min="0" max="50" step="1" value="10"><output>10 N</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Displacement s", "विस्थापन s") + '</span>' +
      '<input type="range" min="0" max="20" step="1" value="5"><output>5 m</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Angle θ", "कोण θ") + '</span>' +
      '<input type="range" min="0" max="90" step="15" value="0"><output>0°</output></label>';
    if (mode === "pendulum") controls =
      '<label class="sim-ctl"><span>' + BI("Release height", "छोड़ने की ऊँचाई") + '</span>' +
      '<input type="range" min="5" max="50" step="1" value="20"><output>20 cm</output></label>';
    if (mode === "power") controls =
      '<label class="sim-ctl"><span>' + BI("Work done", "किया कार्य") + '</span>' +
      '<input type="range" min="10" max="1000" step="10" value="500"><output>500 J</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Time taken", "लिया समय") + '</span>' +
      '<input type="range" min="1" max="50" step="1" value="10"><output>10 s</output></label>';
    if (mode === "machine") controls = '<div class="w-ctl"></div>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Work & energy · कार्य व ऊर्जा"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' +
      (mode === "machine"
        ? '<div class="sim-seg" role="group" aria-label="Machine · यंत्र">' +
          '<button type="button" data-mc="lever" aria-pressed="true">' + BI("Lever", "पाटा") + '</button>' +
          '<button type="button" data-mc="pulley" aria-pressed="false">' + BI("Pulley", "खिंचाई") + '</button></div>' + controls
        : controls) +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div>' +
      '<p class="sim-cap">' + BI("NCERT work-energy · कार्य-ऊर्जा", "कार्य-ऊर्जा") + '</p>' +
      '</div>';
    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let ranges = [];
    let machine = "lever"; /* machine mode */
    const outs = [];

    function renderCtl() {
      const box = body.querySelector(".w-ctl");
      if (!box) return;
      box.innerHTML = machine === "lever"
        ? '<label class="sim-ctl"><span>' + BI("Effort arm", "प्रयास भुजा") + '</span>' +
          '<input type="range" min="10" max="50" step="1" value="30"><output>30 cm</output></label>' +
          '<label class="sim-ctl"><span>' + BI("Load arm", "भार भुजा") + '</span>' +
          '<input type="range" min="5" max="30" step="1" value="10"><output>10 cm</output></label>'
        : '<label class="sim-ctl"><span>' + BI("Rope strands (n)", "रस्सी तंतु (n)") + '</span>' +
          '<input type="range" min="1" max="4" step="1" value="2"><output>2</output></label>';
      ranges = [...box.querySelectorAll('input[type="range"]')];
      ranges.forEach(r2 => {
        r2.addEventListener("input", update);
        outs.push ? null : null;
      });
      update();
    }
    function update() {
      if (mode === "power") {
        const W = +ranges[0].value, t = +ranges[1].value;
        outs[0] = ranges[0].nextElementSibling; outs[1] = ranges[1].nextElementSibling;
        outs[0].textContent = W + " J"; outs[1].textContent = t + " s";
        const P = W / t;
        reads[0].textContent = Number(P.toPrecision(4)) + " W";
        reads[1].textContent = P >= 75 ? BI("≥ a person climbing stairs", "एक व्यक्ति सीढ़ियाँ चढ़ने जितना")
          : P >= 60 ? BI("≈ a LED bulb", "≈ एक LED बल्ब")
                    : BI("gentle — a fan on low", "हल्का — धीमा पंखा");
        labA.textContent = BI("Power", "शक्ति");
        labB.textContent = BI("Compared to", "तुलना");
        eq.textContent = "P = W / t = " + W + " J / " + t + " s = " + Number(P.toPrecision(4)) + " W";
        chip.textContent = BI("1 watt = 1 joule every second", "1 वाट = हर सेकंड1 जूल");
        return;
      }
      if (mode === "work") {
        const F = +ranges[0].value, s = +ranges[1].value, th = +ranges[2].value;
        outs[0] = ranges[0].nextElementSibling; outs[1] = ranges[1].nextElementSibling; outs[2] = ranges[2].nextElementSibling;
        outs[0].textContent = F + " N"; outs[1].textContent = s + " m"; outs[2].textContent = th + "°";
        const rad = th * Math.PI / 180, comp = F * Math.cos(rad), W = comp * s;
        reads[0].textContent = W.toFixed(1) + " J";
        reads[1].textContent = comp.toFixed(1) + " N";
        labA.textContent = BI("Work done", "कार्य");
        labB.textContent = BI("F along motion", "गति के अनुकौण F");
        eq.textContent = BI("W = F s cosθ = " + F + "×" + s + "×cos" + th + "° = " + W.toFixed(1) + " J",
                            "W = F s cosθ = " + F + "×" + s + "×cos" + th + "° = " + W.toFixed(1) + " J");
        chip.textContent = th === 90 ? BI("θ = 90° — zero work (force ⊥ motion)", "θ =90° — शून्य कार्य (बल ⊥ गति)")
          : th > 0 ? BI("only the component along s works", "केवल s के अनुकौण घटक कार्य करता")
                   : BI("force fully along the motion", "बल पूर्णतः गति के अनुकौण");
      } else if (mode === "pendulum") {
        const hCm = +ranges[0].value;
        outs[0] = ranges[0].nextElementSibling;
        outs[0].textContent = hCm + " cm";
        const h = hCm / 100, m = 0.5, g = 9.8;
        const E = m * g * h;
        reads[0].textContent = E.toFixed(1) + " J";
        reads[1].textContent = E.toFixed(1) + " J";
        labA.textContent = BI("PE at release", "छोड़ने पर PE");
        labB.textContent = BI("KE at bottom", "नीचे KE");
        eq.textContent = BI("m g h = ½ m v² → v = " + Math.sqrt(2 * g * h).toFixed(1) + " m/s",
                            "m g h = ½ m v² → v = " + Math.sqrt(2 * g * h).toFixed(1) + " m/s");
        chip.textContent = BI("energy changes form — total stays", "ऊर्जा रूप बदलती — कुल स्थिर");
      } else {
        if (machine === "lever") {
          const ea = +ranges[0].value, la = +ranges[1].value;
          outs[0] = ranges[0].nextElementSibling; outs[1] = ranges[1].nextElementSibling;
          outs[0].textContent = ea + " cm"; outs[1].textContent = la + " cm";
          const MA = ea / la, effort = 50 / MA;
          reads[0].textContent = MA.toFixed(1) + "×";
          reads[1].textContent = effort.toFixed(1) + " N";
          labA.textContent = BI("Mechanical advantage", "यांत्रिक लाभ");
          labB.textContent = BI("Effort for50 N load", "50 N भार हेतु प्रयास");
          eq.textContent = BI("MA = effort arm ÷ load arm", "MA = प्रयास भुजा ÷ भार भुजा");
          chip.textContent = BI("longer effort arm → less effort", "लंबी प्रयास भुजा → कम प्रयास");
        } else {
          const n = +ranges[0].value;
          outs[0] = ranges[0].nextElementSibling;
          outs[0].textContent = n;
          const MA = n, effort = 50 / MA;
          reads[0].textContent = MA.toFixed(1) + "×";
          reads[1].textContent = effort.toFixed(1) + " N";
          labA.textContent = BI("Mechanical advantage", "यांत्रिक लाभ");
          labB.textContent = BI("Effort for50 N load", "50 N भार हेतु प्रयास");
          eq.textContent = BI("MA = strands supporting the load", "MA = भार वहन करते तंतु");
          chip.textContent = BI("more strands → less effort", "अधिक तंतु → कम प्रयास");
        }
      }
    }
    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "power") {
        const W = +ranges[0].value, t = +ranges[1].value;
        const P = W / t;
        /* big P */
        c.fillStyle = "#ffd166"; c.font = "700 64px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(Number(P.toPrecision(4)) + " W", 320, 130);
        /* W and t bars */
        c.fillStyle = "#4fd1a5";
        c.fillRect(110, 180, (W / 1000) * 420, 34);
        c.fillStyle = "#0a1826"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "left";
        c.fillText("W = " + W + " J", 120, 203);
        c.fillStyle = "#7fd0ef";
        c.fillRect(110, 240, (t / 50) * 420, 34);
        c.fillStyle = "#0a1826";
        c.fillText("t = " + t + " s", 120, 263);
        /* device comparison scale */
        neon(c, () => { c.moveTo(110, 330); c.lineTo(530, 330); }, "#5b87a8", 3);
        const marks = [[60, "bulb"], [75, "climb"], [750, "heater"]];
        marks.forEach((mk, i2) => {
          const x2 = 110 + Math.min(1, mk[0] / 800) * 420;
          c.fillStyle = "#9fc3dd"; c.font = "600 11px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(mk[1], x2, 352);
          orb(c, x2, 330, 5, "#9fc3dd", false);
        });
        const px2 = 110 + Math.min(1, P / 800) * 420;
        c.fillStyle = "#ffd166";
        c.beginPath(); c.moveTo(px2, 310); c.lineTo(px2 - 8, 294); c.lineTo(px2 + 8, 294); c.closePath(); c.fill();
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("P = W / t — power meter", "P = W / t — शक्ति माप"), 320, 385);
        return;
      }
      if (mode === "work") {
        const F = +ranges[0].value, s = +ranges[1].value, th = +ranges[2].value;
        const rad = th * Math.PI / 180;
        neon(c, () => { c.moveTo(40, 310); c.lineTo(600, 310); }, "#5b87a8", 3);
        const bx2 = 140 + s * 12;
        c.fillStyle = "#8a6d3b"; c.strokeStyle = "#eaf6ff"; c.lineWidth = 2.5;
        c.fillRect(bx2, 250, 90, 60); c.strokeRect(bx2, 250, 90, 60);
        /* displacement arrow */
        neon(c, () => { c.moveTo(120, 345); c.lineTo(120 + s * 12, 345); }, "#7fd0ef", 3);
        c.fillStyle = "#7fd0ef"; c.shadowColor = "#7fd0ef"; c.shadowBlur = 8;
        c.beginPath(); c.moveTo(120 + s * 12, 345);
        c.lineTo(120 + s * 12 - 12, 338); c.lineTo(120 + s * 12 - 12, 352); c.closePath(); c.fill();
        c.shadowBlur = 0;
        c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("s = " + s + " m", 120 + s * 6, 372);
        /* force arrow at angle θ from box */
        const ox = bx2 + 45, oy = 250, len = Math.max(20, F * 3.4);
        const dx = Math.cos(rad) * len, dy = -Math.sin(rad) * len;
        neon(c, () => { c.moveTo(ox, oy); c.lineTo(ox + dx, oy + dy); }, "#ff8a5c", 4);
        c.fillStyle = "#ff8a5c"; c.shadowColor = "#ff8a5c"; c.shadowBlur = 9;
        c.beginPath(); c.moveTo(ox + dx, oy + dy);
        c.lineTo(ox + dx - Math.cos(rad - 0.4) * 14, oy + dy + Math.sin(rad - 0.4) * 14);
        c.lineTo(ox + dx - Math.cos(rad + 0.4) * 14, oy + dy + Math.sin(rad + 0.4) * 14);
        c.closePath(); c.fill();
        c.shadowBlur = 0;
        c.fillText("F = " + F + " N", ox + dx + 10, oy + dy - 10);
        /* angle arc */
        if (th > 0) {
          c.strokeStyle = "#ffd166"; c.lineWidth = 2;
          c.beginPath(); c.arc(ox, oy, 40, -rad, 0); c.stroke();
          c.fillStyle = "#ffd166";
          c.fillText("θ = " + th + "°", ox + 52, oy - 16);
        }
        /* component projection */
        c.setLineDash([5, 5]); c.strokeStyle = "rgba(255,209,102,.7)"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + Math.cos(rad) * len, oy); c.stroke();
        c.setLineDash([]);
        c.fillStyle = "#5b7893"; c.font = "600 13px Arial,sans-serif";
        c.fillText(th === 90 ? BI("no work — force ⊥ motion", "कोई कार्य नहीं — बल ⊥ गति")
                             : BI("only F cosθ moves the box", "केवल F cosθ डिब्बा चलाता"), 320, 60);
      } else if (mode === "pendulum") {
        const hCm = +ranges[0].value;
        const h = hCm / 100, m = 0.5, g = 9.8, L = 1.4; /* string length, m */
        const phiMax = Math.min(1.05, Math.acos(Math.max(-1, 1 - h / L)));
        const phi = phiMax * Math.sin(pulse * Math.sqrt(g / L) * 1.6);
        const px2 = 320 + Math.sin(phi) * L * 130, py2 = 90 + Math.cos(phi) * L * 130;
        /* pivot + string — neon */
        neon(c, () => { c.moveTo(320, 80); c.lineTo(px2, py2); }, "#eaf6ff", 2.5);
        c.fillStyle = "#eaf6ff";
        c.fillRect(300, 64, 40, 16);
        /* swing arc */
        c.strokeStyle = "#2c4a63"; c.setLineDash([6, 6]); c.lineWidth = 2;
        c.beginPath(); c.arc(320, 90, L * 130, Math.PI / 2 - phiMax, Math.PI / 2 + phiMax); c.stroke();
        c.setLineDash([]);
        /* bob */
        orb(c, px2, py2, 18, "#ffd166");
        /* live heights + energy bars */
        const hNow = L * (1 - Math.cos(phi));
        const E = m * g * h, PE = m * g * hNow, KE = E - PE;
        const barX = 540, barH = 240;
        c.fillStyle = "#1d3b52"; c.fillRect(barX, 70, 34, barH);
        c.fillRect(barX + 46, 70, 34, barH);
        const peH = Math.max(0, Math.min(1, PE / (m * g * L))) * barH;
        const keH = Math.max(0, Math.min(1, KE / (m * g * L))) * barH;
        c.fillStyle = "#7fd0ef"; c.fillRect(barX, 70 + barH - peH, 34, peH);
        c.fillStyle = "#ff8a5c"; c.fillRect(barX + 46, 70 + barH - keH, 34, keH);
        c.fillStyle = "#9fc3dd"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("PE", barX + 17, 330); c.fillText("KE", barX + 63, 330);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText("total = " + E.toFixed(1) + " J", barX + 34, 356);
        c.textAlign = "left";
        c.fillText(BI("height ↔ speed", "ऊँचाई ↔ चाल"), 60, 370);
      } else {
        if (machine === "lever") {
          const ea = +ranges[0].value, la = +ranges[1].value;
          /* fulcrum */
          const fx2 = 320, fy2 = 300;
          c.fillStyle = "#8fb7a0";
          c.beginPath(); c.moveTo(fx2, fy2); c.lineTo(fx2 - 26, fy2 + 44); c.lineTo(fx2 + 26, fy2 + 44);
          c.closePath(); c.fill();
          /* beam tilted slightly (effort down) */
          const tilt = -0.12;
          const bx1 = fx2 - ea * 5, bx2 = fx2 + la * 5;
          neon(c, () => {
            c.moveTo(bx1, fy2 + Math.tan(tilt) * (bx1 - fx2));
            c.lineTo(bx2, fy2 + Math.tan(tilt) * (bx2 - fx2));
          }, "#eaf6ff", 7);
          /* effort arrow (down at effort arm end) */
          const ex2 = bx1, ey2 = fy2 + Math.tan(tilt) * (bx1 - fx2);
          neon(c, () => { c.moveTo(ex2, ey2 - 70); c.lineTo(ex2, ey2 - 12); }, "#ffd166", 4);
          c.fillStyle = "#ffd166"; c.shadowColor = "#ffd166"; c.shadowBlur = 9;
          c.beginPath(); c.moveTo(ex2, ey2); c.lineTo(ex2 - 8, ey2 - 16); c.lineTo(ex2 + 8, ey2 - 16);
          c.closePath(); c.fill();
          c.shadowBlur = 0;
          c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("effort", "प्रयास"), ex2, ey2 - 82);
          /* load block */
          const lx2 = bx2, ly2 = fy2 + Math.tan(tilt) * (bx2 - fx2);
          c.fillStyle = "#8a6d3b"; c.strokeStyle = "#eaf6ff"; c.lineWidth = 2;
          c.fillRect(lx2 - 26, ly2 - 46, 52, 46); c.strokeRect(lx2 - 26, ly2 - 46, 52, 46);
          c.fillStyle = "#eaf6ff"; c.fillText("50 N", lx2, ly2 - 18);
          /* arm labels */
          c.fillStyle = "#7fd0ef";
          c.fillText(ea + " cm", (ex2 + fx2) / 2, fy2 + 34);
          c.fillStyle = "#ff8a5c";
          c.fillText(la + " cm", (fx2 + lx2) / 2, fy2 + 34);
        } else {
          const n = +ranges[0].value;
          /* wheel — neon */
          neon(c, () => c.arc(320, 120, 54, 0, Math.PI * 2), "#eaf6ff", 4);
          orb(c, 320, 120, 8, "#8a6d3b", false);
          /* rope over wheel — neon */
          neon(c, () => { c.moveTo(250, 130); c.lineTo(250, 300); }, "#ffd166", 3);
          neon(c, () => { c.moveTo(390, 130); c.lineTo(390, 300); }, "#ffd166", 3);
          /* load block + strands */
          c.fillStyle = "#8a6d3b"; c.strokeStyle = "#eaf6ff"; c.lineWidth = 2.5;
          c.fillRect(270, 290, 100, 54); c.strokeRect(270, 290, 100, 54);
          c.fillStyle = "#eaf6ff"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
          c.fillText("50 N", 320, 322);
          for (let i = 0; i < n; i++) {
            const sx2 = 280 + (i + 0.5) * (80 / n);
            neon(c, () => { c.moveTo(sx2, 140); c.lineTo(sx2, 290); }, "#7fd0ef", 3);
          }
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
          c.fillText(n + " " + BI("strands lift the load", "तंतु भार उठाते"), 320, 70);
          c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
          c.fillText(BI("fixed + movable pulley set", "स्थिर + चल पुली युक्ति"), 320, 375);
        }
      }
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      pulse += dt;
      draw();
      raf = requestAnimationFrame(frame);
    }
    if (mode === "machine") {
      const segs2 = [...body.querySelectorAll("[data-mc]")];
      segs2.forEach(s2 => s2.addEventListener("click", () => {
        machine = s2.dataset.mc;
        segs2.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
        renderCtl();
      }));
      renderCtl();
    } else {
      ranges = [...body.querySelectorAll('input[type="range"]')];
      ranges.forEach(r2 => r2.addEventListener("input", update));
      update();
    }
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Force labs — batch 6 (c9_forces): balanced/unbalanced,
     friction, F = ma, conservation of momentum.
     ============================================================ */
  function forceLab(mode, body) {
    const hint = {
      forces: BI("Equal arrows cancel — unequal arrows move the box.",
                 "बराबर तीर रद्द — असमान तीर डिब्बा चलाते हैं।"),
      friction: BI("Friction matches the push until it can't — then the block slides.",
                   "घर्षण धक्के के बराबर रहता है जब तक न सके — फिर खिसकता है।"),
      fma: BI("Double the force, double the acceleration — halve the mass, double it again.",
              "बल दुगुना → त्वरण दुगुना; द्रव्यमान आधा → फिर दुगुना।"),
      momentum: BI("Bodies stick after the hit — total momentum stays the same.",
                   "टक्कर के बाद जुड़ जाते हैं — कुल संवेग समान रहता है।"),
      inertia: BI("At rest stays at rest, in motion stays in motion — until a force acts.",
                  "जो विश्राम में है विश्राम में, जो गति में वह गति में — जब तक बल न लगे।"),
      n3: BI("Every action has an equal and opposite reaction.",
             "हर क्रिया की बराबर व विपरीत प्रतिक्रिया।")
    }[mode];
    const ctl = {
      forces: '<label class="sim-ctl"><span>' + BI("Push ← (left)", "धक्का ← (बाएँ)") + '</span>' +
        '<input type="range" min="0" max="30" step="1" value="10"><output>10 N</output></label>' +
        '<label class="sim-ctl"><span>' + BI("Push → (right)", "धक्का → (दाएँ)") + '</span>' +
        '<input type="range" min="0" max="30" step="1" value="10"><output>10 N</output></label>',
      friction: '<label class="sim-ctl"><span>' + BI("Applied force", "आरोपित बल") + '</span>' +
        '<input type="range" min="0" max="50" step="1" value="10"><output>10 N</output></label>' +
        '<label class="sim-ctl"><span>' + BI("Roughness (μ)", "खुरदरापन (μ)") + '</span>' +
        '<input type="range" min="0" max="0.5" step="0.05" value="0.3"><output>0.30</output></label>',
      fma: '<label class="sim-ctl"><span>' + BI("Force F", "बल F") + '</span>' +
        '<input type="range" min="0" max="50" step="1" value="20"><output>20 N</output></label>' +
        '<label class="sim-ctl"><span>' + BI("Mass m", "द्रव्यमान m") + '</span>' +
        '<input type="range" min="1" max="20" step="1" value="4"><output>4 kg</output></label>',
      momentum: '<label class="sim-ctl"><span>' + BI("Mass m₁ (striker)", "द्रव्यमान m₁ (आक्रामक)") + '</span>' +
        '<input type="range" min="1" max="10" step="1" value="4"><output>4 kg</output></label>' +
        '<label class="sim-ctl"><span>' + BI("Speed u₁", "चाल u₁") + '</span>' +
        '<input type="range" min="0" max="10" step="1" value="6"><output>6 m/s</output></label>',
      inertia: '<label class="sim-ctl"><span>' + BI("Push / pull (− = pull)", "धक्का / खिंचाव (− = खिंचाव)") + '</span>' +
        '<input type="range" min="-30" max="30" step="1" value="0"><output>0 N</output></label>' +
        '<label class="sim-ctl"><span>' + BI("Friction", "घर्षण") + '</span>' +
        '<input type="range" min="0" max="10" step="1" value="0"><output>0 N</output></label>',
      n3: '<label class="sim-ctl"><span>' + BI("Push force", "प्रतिक्रिया बल") + '</span>' +
        '<input type="range" min="0" max="50" step="1" value="20"><output>20 N</output></label>'
    }[mode];
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Force demo · बल प्रदर्शन"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + ctl +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div>' +
      '<p class="sim-cap">' + BI("Newton's laws · न्यूटन के नियम", "न्यूटन के नियम") + '</p>' +
      '</div>';
    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r => r.nextElementSibling);
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let boxX = 320; /* forces mode drift */
    let colT = 0; /* momentum collision phase0→1 */
    function update() {
      if (mode === "inertia") {
        const F = +ranges[0].value, fr = +ranges[1].value;
        outs[0].textContent = F + " N"; outs[1].textContent = fr + " N";
        const net = F - fr;
        reads[0].textContent = (net > 0 ? "+" : "") + net.toFixed(1) + " N";
        reads[1].textContent = F === 0 && fr === 0
          ? BI("v unchanged — inertia holds", "v अपरिवर्तित — जड़त्व बना रहता")
          : net === 0 ? BI("balanced — uniform motion", "संतुलित — एकसमान गति")
          : net > 0 ? BI("speeding up — force has effect", "तेज़ हो रहा — बल का प्रभाव")
                    : BI("slowing down — friction wins", "धीमा — घर्षण जीतता");
        labA.textContent = BI("Net force", "शुद्ध बल");
        labB.textContent = BI("Motion state", "गति अवस्था");
        eq.textContent = "F_net = " + F + " − " + fr + " = " + net + " N";
        chip.textContent = BI("Newton's I: only a net force changes motion",
                              "न्यूटन I: केवल शुद्ध बल गति बदलता");
        return;
      }
      if (mode === "n3") {
        const F = +ranges[0].value;
        outs[0].textContent = F + " N";
        reads[0].textContent = F + " N → B";
        reads[1].textContent = F + " N ← A";
        labA.textContent = BI("Force on B (by A)", "B पर बल (A द्वारा)");
        labB.textContent = BI("Force on A (by B)", "A पर बल (B द्वारा)");
        eq.textContent = "F_AB = − F_BA  (equal magnitude, opposite direction)";
        chip.textContent = BI("you push the wall — the wall pushes back",
                              "दीवार को धक्का — दीवार वापस धक्का");
        return;
      }
      if (mode === "forces") {
        const fl = +ranges[0].value, fr = +ranges[1].value;
        outs[0].textContent = fl + " N"; outs[1].textContent = fr + " N";
        const net = fl - fr;
        reads[0].textContent = (net > 0 ? "+" : "") + net.toFixed(1) + " N";
        reads[1].textContent = net === 0 ? BI("at rest", "विश्राम")
          : net > 0 ? BI("moves right →", "दाएँ चलता है →") : BI("← moves left", "← बाएँ चलता है");
        labA.textContent = BI("Net force", "शुद्ध बल");
        labB.textContent = BI("Motion", "गति");
        eq.textContent = BI("equal forces → balanced → no change of state",
                            "समान बल → संतुलित → अवस्था में परिवर्तन नहीं");
        chip.textContent = net === 0 ? BI("balanced forces", "संतुलित बल")
                                     : BI("unbalanced forces change motion", "असंतुलित बल गति बदलते हैं");
      } else if (mode === "friction") {
        const F = +ranges[0].value, mu = +ranges[1].value;
        outs[0].textContent = F + " N"; outs[1].textContent = mu.toFixed(2);
        const fMax = mu * 100;
        const f = F <= fMax ? F : fMax;
        reads[0].textContent = f.toFixed(1) + " N";
        reads[1].textContent = F > fMax ? BI("sliding", "खिसक रहा है") : BI("static — at rest", "स्थैतिक — विश्राम");
        labA.textContent = BI("Friction force", "घर्षण बल");
        labB.textContent = BI("Block state", "खंड की अवस्था");
        eq.textContent = BI("f ≤ μN; slides when F > μN", "f ≤ μN; F > μN पर खिसकन");
        chip.textContent = F > fMax ? BI("kinetic friction caps at μN", "गतिज घर्षण μN पर सीमित")
                                    : BI("static friction matches the push", "स्थैतिक घर्षण धक्के के बराबर");
      } else if (mode === "fma") {
        const F = +ranges[0].value, m = +ranges[1].value;
        outs[0].textContent = F + " N"; outs[1].textContent = m + " kg";
        const a = F / m;
        reads[0].textContent = a.toFixed(1) + " m/s²";
        reads[1].textContent = (a * 3).toFixed(1) + " m/s";
        labA.textContent = BI("Acceleration a", "त्वरण a");
        labB.textContent = BI("Speed gain in3 s", "3 s में चाल वृद्धि");
        eq.textContent = BI("F = m a → " + F + " N = " + m + " kg × " + a.toFixed(1) + " m/s²",
                            "F = m a → " + F + " N = " + m + " kg × " + a.toFixed(1) + " m/s²");
        chip.textContent = BI("twice the force → twice the a", "बल दुगुना → a दुगुना");
      } else {
        const m1 = +ranges[0].value, u1 = +ranges[1].value;
        outs[0].textContent = m1 + " kg"; outs[1].textContent = u1 + " m/s";
        const m2 = 6, p = m1 * u1, v = p / (m1 + m2);
        reads[0].textContent = p.toFixed(1) + " kg·m/s";
        reads[1].textContent = p.toFixed(1) + " kg·m/s";
        labA.textContent = BI("Momentum before", "पहले संवेग");
        labB.textContent = BI("Momentum after", "बाद संवेग");
        eq.textContent = BI("m₁u₁ = (m₁+m₂)v → v = " + v.toFixed(1) + " m/s",
                            "m₁u₁ = (m₁+m₂)v → v = " + v.toFixed(1) + " m/s");
        chip.textContent = BI("momentum conserved — bodies move together",
                              "संवेग संरक्षित — दोनों साथ चलते हैं");
      }
    }
    function arrow(x2, y2, dx, color, label) {
      const c = ctx;
      neon(c, () => { c.moveTo(x2, y2); c.lineTo(x2 + dx, y2); }, color, 5);
      const s2 = Math.sign(dx) || 1;
      c.fillStyle = color;
      c.shadowColor = color; c.shadowBlur = 10;
      c.beginPath(); c.moveTo(x2 + dx, y2);
      c.lineTo(x2 + dx - s2 * 14, y2 - 9); c.lineTo(x2 + dx - s2 * 14, y2 + 9);
      c.closePath(); c.fill();
      c.shadowBlur = 0;
      c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
      c.fillText(label, x2 + dx / 2, y2 - 16);
    }
    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "inertia") {
        const F = +ranges[0].value, fr = +ranges[1].value;
        neon(c, () => { c.moveTo(60, 300); c.lineTo(580, 300); }, "#5b87a8", 3);
        c.fillStyle = "#8d6e63"; c.fillRect(270, 240, 100, 60);
        c.strokeStyle = "#5b7893"; c.lineWidth = 2; c.strokeRect(270, 240, 100, 60);
        if (F !== 0) {
          const dir = F > 0 ? 1 : -1;
          const len = Math.abs(F) * 3.2;
          const x0 = F > 0 ? 260 : 380;
          const x1 = x0 + dir * len;
          neon(c, () => { c.moveTo(x0, 270); c.lineTo(x1, 270); }, "#ffd166", 6);
          c.fillStyle = "#ffd166"; c.shadowColor = "#ffd166"; c.shadowBlur = 10;
          c.beginPath();
          c.moveTo(x1, 270); c.lineTo(x1 - dir * 14, 262);
          c.lineTo(x1 - dir * 14, 278); c.closePath(); c.fill();
          c.shadowBlur = 0;
          c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(Math.abs(F) + " N " + (F > 0 ? BI("push", "धक्का") : BI("pull", "खिंचाव")), x0 + dir * len / 2, 246);
        }
        if (fr > 0) {
          const dir = F >= 0 ? -1 : 1;
          const x0 = F >= 0 ? 380 : 260;
          const x1 = x0 + dir * fr * 3.2;
          neon(c, () => { c.moveTo(x0, 316); c.lineTo(x1, 316); }, "#e53935", 5);
          c.fillStyle = "#e53935"; c.shadowColor = "#e53935"; c.shadowBlur = 8;
          c.beginPath();
          c.moveTo(x1, 316); c.lineTo(x1 - dir * 12, 309);
          c.lineTo(x1 - dir * 12, 323); c.closePath(); c.fill();
          c.shadowBlur = 0;
          c.fillStyle = "#e53935"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(fr + " N " + BI("friction", "घर्षण"), (x0 + x1) / 2, 340);
        }
        const net = F - fr;
        c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(F === 0 && fr === 0
          ? BI("at rest → stays at rest (inertia)", "विश्राम → विश्राम में (जड़त्व)")
          : net === 0 ? BI("balanced forces → uniform motion", "संतुलित बल → एकसमान गति")
          : net > 0 ? BI("net force → motion changes", "शुद्ध बल → गति बदलती")
                    : BI("friction slows it", "घर्षण धीमा करता"), 320, 120);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("Newton's first law bench", "न्यूटन का पहला नियम"), 320, 385);
        return;
      }
      if (mode === "n3") {
        const F = +ranges[0].value;
        const len = 40 + F * 2.4;
        c.fillStyle = "#7fd0ef"; c.fillRect(180, 200, 90, 70);
        c.fillStyle = "#4fd1a5"; c.fillRect(370, 200, 90, 70);
        c.fillStyle = "#0a1826"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("A", 225, 242); c.fillText("B", 415, 242);
        neon(c, () => { c.moveTo(270, 170); c.lineTo(270 + len, 170); }, "#ffd166", 6);
        neon(c, () => {
          c.moveTo(270 + len, 170); c.lineTo(270 + len - 14, 162);
          c.moveTo(270 + len, 170); c.lineTo(270 + len - 14, 178);
        }, "#ffd166", 5);
        neon(c, () => { c.moveTo(370, 170); c.lineTo(370 - len, 170); }, "#ffd166", 6);
        neon(c, () => {
          c.moveTo(370 - len, 170); c.lineTo(370 - len + 14, 162);
          c.moveTo(370 - len, 170); c.lineTo(370 - len + 14, 178);
        }, "#ffd166", 5);
        c.fillStyle = "#ffd166"; c.font = "700 14px Arial,sans-serif";
        c.fillText(F + " N", 270 + len / 2, 152);
        c.fillText(F + " N", 370 - len / 2, 152);
        c.fillStyle = "#9fc3dd"; c.font = "600 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("A pushes B →", "A धक्का B →"), 320, 110);
        c.fillText(BI("← B pushes A", "← B धक्का A"), 320, 134);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("action–reaction pair (never cancels on one body)",
                      "क्रिया–प्रतिक्रिया युग्म (एक शरीर पर रद्द नहीं)"), 320, 385);
        return;
      }
      if (mode === "forces") {
        const fl = +ranges[0].value, fr = +ranges[1].value;
        /* ground */
        neon(c, () => { c.moveTo(40, 300); c.lineTo(600, 300); }, "#5b87a8", 3);
        /* box drifts with net force */
        const net = fl - fr;
        boxX += net * 0.15;
        if (boxX < 120) boxX = 120; if (boxX > 520) boxX = 520;
        c.fillStyle = "#8a6d3b"; c.strokeStyle = "#eaf6ff"; c.lineWidth = 2.5;
        c.fillRect(boxX - 45, 240, 90, 60); c.strokeRect(boxX - 45, 240, 90, 60);
        /* force arrows scaled:4 px per N */
        arrow(boxX - 55, 270, -fl * 4, "#7fd0ef", "← " + fl + " N");
        arrow(boxX + 55, 270, fr * 4, "#ff8a5c", fr + " N →");
        if (net !== 0) arrow(boxX, 200, net * 4, "#ffd166", "net " + Math.abs(net) + " N");
        c.fillStyle = "#5b7893"; c.font = "600 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(net === 0 ? BI("arrows cancel — box stays", "तीर रद्द — डिब्बा स्थिर")
                             : BI("longer arrow wins", "लंबा तीर जीतता है"), 320, 360);
      } else if (mode === "friction") {
        const F = +ranges[0].value, mu = +ranges[1].value;
        const fMax = mu * 100, sliding = F > fMax;
        const f = sliding ? fMax : F;
        neon(c, () => { c.moveTo(40, 300); c.lineTo(600, 300); }, "#5b87a8", 3);
        const bx2 = sliding ? 160 + ((pulse * 60) % 340) : 320;
        c.fillStyle = "#8a6d3b"; c.strokeStyle = "#eaf6ff"; c.lineWidth = 2.5;
        c.fillRect(bx2 - 50, 240, 100, 60); c.strokeRect(bx2 - 50, 240, 100, 60);
        arrow(bx2 + 60, 270, F * 4, "#ff8a5c", "F = " + F + " N");
        arrow(bx2 - 60, 270, -f * 4, "#7fd0ef", "f = " + f.toFixed(1) + " N");
        c.fillStyle = "#5b7893"; c.font = "600 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(sliding ? BI("sliding — friction capped at μN", "खिसक रहा — घर्षण μN पर सीमित")
                           : BI("static — friction balances the push", "स्थैतिक — घर्षण धक्के को संतुलित करता"),
                   320, 360);
      } else if (mode === "fma") {
        const F = +ranges[0].value, m = +ranges[1].value;
        const a = F / m;
        /* trolley on wheels */
        neon(c, () => { c.moveTo(40, 310); c.lineTo(600, 310); }, "#5b87a8", 3);
        const tx2 = 90 + Math.min(430, a * 45);
        c.fillStyle = "#8a6d3b"; c.strokeStyle = "#eaf6ff"; c.lineWidth = 2.5;
        c.fillRect(tx2, 240, 120, 60); c.strokeRect(tx2, 240, 120, 60);
        orb(c, tx2 + 30, 312, 12, "#eaf6ff", false);
        orb(c, tx2 + 90, 312, 12, "#eaf6ff", false);
        arrow(tx2 + 130, 270, Math.max(8, F * 3), "#ff8a5c", "F = " + F + " N");
        /* mass blocks visual: bigger square for bigger m */
        const side = 24 + m * 3;
        c.fillStyle = "#7fd0ef"; c.globalAlpha = 0.85;
        c.fillRect(560 - side, 310 - side, side, side);
        c.globalAlpha = 1;
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("m = " + m + " kg", 560 - side / 2, 310 - side - 8);
        c.fillStyle = "#ffd166"; c.font = "700 16px Arial,sans-serif";
        c.fillText("a = " + a.toFixed(1) + " m/s²", 320, 80);
        c.fillStyle = "#5b7893"; c.font = "600 13px Arial,sans-serif";
        c.fillText(BI("same F, lighter mass → bigger a", "समान F, हल्का द्रव्यमान → बड़ा a"), 320, 370);
      } else {
        const m1 = +ranges[0].value, u1 = +ranges[1].value;
        const m2 = 6, v = (m1 * u1) / (m1 + m2);
        /* phase: approach (0–1) then together */
        colT = (colT + 0.006 * (0.3 + u1 * 0.1)) % 1.6;
        const r1 = 14 + m1 * 2.4, r2 = 14 + m2 * 2.4;
        let x1, x2, joined = false;
        if (colT < 1) {
          x1 = 60 + colT * (300 - 60);
          x2 = 470;
        } else {
          joined = true;
          const vx2 = v * 18;
          const jx = 340 + (colT - 1) * vx2 * 40;
          x1 = jx; x2 = jx + r1 + r2;
        }
        neon(c, () => { c.moveTo(30, 320); c.lineTo(610, 320); }, "#5b87a8", 3);
        orb(c, x1, 260, r1, "#7fd0ef");
        orb(c, x2, 260, r2, "#ff8a5c");
        c.fillStyle = "#0a1826"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("m₁", x1, 265); c.fillText("m₂", x2, 265);
        if (!joined && u1 > 0) arrow(x1 - r1 - 10, 200, -Math.max(20, u1 * 6), "#7fd0ef", "u₁ = " + u1);
        if (joined) {
          c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif";
          c.fillText(BI("stuck together — v = " + v.toFixed(1) + " m/s", "जुड़े — v = " + v.toFixed(1) + " m/s"),
                     320, 100);
        }
        c.fillStyle = "#5b7893"; c.font = "600 13px Arial,sans-serif";
        c.fillText("m₂ =6 kg at rest", 500, 356);
      }
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      pulse += dt;
      draw();
      raf = requestAnimationFrame(frame);
    }
    ranges.forEach(r2 => r2.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Mixture labs — batch 5 (c9_mixtures): Tyndall beam, mass%,
     filtration flow.
     ============================================================ */
  function mixLab(mode, body) {
    const hint = {
      tyndall: BI("Switch solution ↔ colloid — only the colloid shows the beam.",
                  "विलयन ↔ कोलॉइड बदलें — केवल कोलॉइड में किरण दिखती है।"),
      masspct: BI("Mass of solute over total mass, times a hundred.",
                  "द्रव्य का द्रव्यमान कुल द्रव्यमान पर, गुणा सौ।"),
      filter: BI("Sand stays on the paper — clear water runs through.",
                 "रेत कागज़ पर रहती है — साफ़ जल नीचे चलता है।"),
      typeof: BI("Solution, suspension or colloid — watch the particles.",
                 "विलयन, निलंबन या कोलॉइड — कण देखें।")
    }[mode];
    let controls = "";
    if (mode === "tyndall") controls =
      '<div class="sim-seg" role="group" aria-label="Mixture type · मिश्रण प्रकार">' +
      '<button type="button" data-mix="s" aria-pressed="true">' + BI("True solution", "वास्तविक विलयन") + '</button>' +
      '<button type="button" data-mix="c" aria-pressed="false">' + BI("Colloid", "कोलॉइड") + '</button></div>' +
      '<label class="sim-ctl"><span>' + BI("Particles suspended", "निलंबित कण") + '</span>' +
      '<input type="range" min="10" max="100" step="1" value="55"><output>55</output></label>';
    if (mode === "masspct") controls =
      '<label class="sim-ctl"><span>' + BI("Solute mass", "द्रव्य द्रव्यमान") + '</span>' +
      '<input type="range" min="0" max="100" step="1" value="25"><output>25 g</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Solvent mass", "विलायक द्रव्यमान") + '</span>' +
      '<input type="range" min="0" max="200" step="1" value="75"><output>75 g</output></label>';
    if (mode === "typeof") controls =
      '<label class="sim-ctl"><span>' + BI("Mixture type", "मिश्रण प्रकार") + '</span>' +
      '<input type="range" min="0" max="2" step="1" value="0"><output>Solution</output></label>';
    if (mode === "filter") controls =
      '<label class="sim-ctl"><span>' + BI("Mixture poured", "डाला मिश्रण") + '</span>' +
      '<input type="range" min="0" max="100" step="1" value="50"><output>50 ml</output></label>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Mixture demo · मिश्रण प्रदर्शन"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div>' +
      '<p class="sim-cap">' + BI("NCERT mixture separation · मिश्रण पृथक्करण", "मिश्रण पृथक्करण") + '</p>' +
      '</div>';
    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r => r.nextElementSibling);
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const segs = [...body.querySelectorAll("[data-mix]")];
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let mixKind = "s"; /* tyndall: s = solution, c = colloid */

    function update() {
      if (mode === "typeof") {
        const KINDS = ["Solution", "Suspension", "Colloid"];
        const ki = +ranges[0].value;
        outs[0].textContent = KINDS[ki];
        reads[0].textContent = ki === 0 ? BI("Stable — never settles", "स्थिर — कभी नहीं बैठता")
          : ki === 1 ? BI("Settles on standing", "रखने पर बैठ जाता")
                     : BI("Stable — no settling", "स्थिर — बैठता नहीं");
        reads[1].textContent = ki === 0 ? BI("<1 nm · not filtered", "<1 nm · छान नहीं")
          : ki === 1 ? BI(">100 nm · visible", ">100 nm · दिखते")
                     : BI("1–100 nm · beam shows", "1–100 nm · किरण दिखती");
        labA.textContent = BI("Stability", "स्थिरता");
        labB.textContent = BI("Particle size", "कण आकार");
        eq.textContent = ki === 0 ? "solute dissolved uniformly (homogeneous)"
          : ki === 1 ? "large particles suspended (heterogeneous)"
                     : "mid-size particles dispersed (heterogeneous)";
        chip.textContent = ki === 2 ? BI("Tyndall effect: beam visible only here",
                                         "टिंडल प्रभाव: केवल यहाँ किरण दिखती")
          : ki === 1 ? BI("shake → cloudy, then settles", "हिलाएँ → दूधिया, फिर बैठता")
                     : BI("one phase — cannot be separated by filtration", "एक चरण — छान से अलग नहीं");
        return;
      }
      if (mode === "tyndall") {
        const dens = +ranges[0].value;
        outs[0].textContent = dens;
        const colloid = mixKind === "c";
        reads[0].textContent = colloid ? BI("Yes", "हाँ") : BI("No", "नहीं");
        reads[1].textContent = colloid ? BI("colloid particles", "कोलॉइड कण")
                                       : BI("molecules (too small)", "अणु (बहुत छोटे)");
        labA.textContent = BI("Beam visible inside", "भीतर किरण दिखे");
        labB.textContent = BI("Scattered by", "जो प्रकीर्णित करे");
        eq.textContent = BI("Tyndall effect — scattering by colloid-sized particles",
                            "टिंडल प्रभाव — कोलॉइड-आकार कणों से प्रकीर्णन");
        chip.textContent = colloid ? BI("colloid scatters the beam", "कोलॉइड किरण प्रकीर्णित करता है")
                                   : BI("true solution — beam passes unseen", "वास्तविक विलयन — किरण अदृश्य");
      } else if (mode === "masspct") {
        const s = +ranges[0].value, w = +ranges[1].value;
        outs[0].textContent = s + " g"; outs[1].textContent = w + " g";
        const total = s + w, pct = total ? (s / total) * 100 : 0;
        reads[0].textContent = pct.toFixed(1) + " %";
        reads[1].textContent = total + " g";
        labA.textContent = BI("Mass percent", "द्रव्यमान प्रतिशत");
        labB.textContent = BI("Total mass", "कुल द्रव्यमान");
        eq.textContent = BI("mass% = solute ÷ total × 100",
                            "द्रव्यमान% = द्रव्य ÷ कुल ×100");
        chip.textContent = total === 0 ? BI("add solute and solvent", "द्रव्य व विलायक डालें")
                                       : BI("solute + solvent = solution", "द्रव्य + विलायक = विलयन");
      } else {
        const poured = +ranges[0].value;
        outs[0].textContent = poured + " ml";
        reads[0].textContent = (poured * 0.2).toFixed(1) + " g";
        reads[1].textContent = (poured * 0.8).toFixed(1) + " ml";
        labA.textContent = BI("Residue (sand)", "अवशेष (रेत)");
        labB.textContent = BI("Filtrate (water)", "निस्यंद (जल)");
        eq.textContent = BI("filtration: insoluble solid stays on the paper",
                            "निस्यंदन: अविलेय ठोस कागज़ पर रहता है");
        chip.textContent = poured === 0 ? BI("pour the mixture", "मिश्रण डालें")
                                        : BI("sand insoluble — paper traps it", "रेत अविलेय — कागज़ रोकता है");
      }
    }
    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "typeof") {
        const ki = +ranges[0].value;
        neon(c, () => {
          c.moveTo(200, 90); c.lineTo(200, 330); c.lineTo(440, 330); c.lineTo(440, 90);
        }, "#9fc3dd", 4);
        c.fillStyle = ki === 0 ? "rgba(30,136,229,.45)" : ki === 1 ? "rgba(120,140,160,.35)" : "rgba(79,209,165,.3)";
        c.fillRect(204, 110, 232, 216);
        if (ki === 0) {
          c.fillStyle = "rgba(255,255,255,.25)"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("uniform — ions/molecules", "समान — आयन/अणु"), 320, 220);
        } else if (ki === 1) {
          for (let k = 0; k < 26; k++) {
            const x2 = 214 + (k * 37) % 212;
            const t2 = ((pulse * 0.25 + k * 0.13) % 1);
            const y2 = 120 + t2 * 190;
            orb(c, x2, y2, 5, "#8d6e63", false);
          }
          c.fillStyle = "#6d4c41"; c.fillRect(206, 314, 228, 14);
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
          c.fillText(BI("settling → sediment", "नीचे बैठता → तलछट"), 320, 76);
        } else {
          c.fillStyle = "#4fd1a5";
          for (let k = 0; k < 18; k++) {
            const x2 = 216 + (k * 53) % 208;
            const y2 = 130 + ((k * 71) % 180) + Math.sin(pulse * 1.2 + k) * 6;
            c.beginPath(); c.arc(x2, y2, 3.5, 0, Math.PI * 2); c.fill();
          }
          c.strokeStyle = "rgba(255,209,102,.85)"; c.lineWidth = 4;
          c.beginPath(); c.moveTo(60, 200); c.lineTo(430, 200); c.stroke();
          c.fillStyle = "#ffd166"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "left";
          c.fillText(BI("beam path visible", "किरण मार्ग दिखता"), 60, 184);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(["solution (homogeneous)", "suspension (settles)", "colloid (Tyndall)"][ki], 320, 385);
        return;
      }
      if (mode === "tyndall") {
        const dens = +ranges[0].value;
        const colloid = mixKind === "c";
        /* glass cell */
        c.fillStyle = "#0d2135"; c.fillRect(200, 110, 300, 180);
        c.save(); c.shadowColor = "rgba(127,208,239,.8)"; c.shadowBlur = 12;
        c.strokeStyle = "#7fd0ef"; c.lineWidth = 3;
        c.strokeRect(200, 110, 300, 180); c.restore();
        c.fillStyle = colloid ? "rgba(127,208,239,.14)" : "rgba(127,208,239,.05)";
        c.fillRect(202, 112, 296, 176);
        /* lamp */
        c.fillStyle = "#ffd166"; c.shadowColor = "rgba(255,209,102,.85)"; c.shadowBlur = 18;
        c.fillRect(70, 175, 60, 50);
        c.shadowBlur = 0;
        c.fillStyle = "#0a1826"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("LAMP", 100, 205);
        /* beam: visible before/after cell always; inside only if colloid */
        c.fillStyle = "rgba(255,244,180,.85)";
        c.fillRect(130, 192, 70, 16);
        if (colloid) {
          c.fillStyle = "rgba(255,244,180," + (0.35 + dens / 220) + ")";
          c.fillRect(200, 192, 300, 16);
          /* scattered particles glinting in the beam */
          c.fillStyle = "#fff7c2";
          for (let i = 0; i < Math.round(dens / 6); i++) {
            const px2 = 210 + ((i * 97) % 280), py2 = 120 + ((i * 61) % 160);
            const inBeam = py2 > 186 && py2 < 214;
            c.globalAlpha = inBeam ? 0.95 : 0.3;
            c.beginPath(); c.arc(px2, py2, inBeam ? 4 : 2.5, 0, Math.PI * 2); c.fill();
          }
          c.globalAlpha = 1;
        }
        c.fillStyle = "rgba(255,244,180,.85)"; c.fillRect(500, 192, 70, 16);
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif";
        c.fillText(colloid ? BI("beam path glows", "किरण पथ चमकता है") : BI("beam invisible inside", "भीतर किरण अदृश्य"),
                   350, 330);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("colloid particles ≈1–100 nm", "कोलॉइड कण ≈1–100 nm"), 350, 356);
      } else if (mode === "masspct") {
        const s = +ranges[0].value, w = +ranges[1].value;
        const total = s + w, pct = total ? (s / total) * 100 : 0;
        /* beaker */
        c.strokeStyle = "#41607c"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(220, 70); c.lineTo(220, 350); c.lineTo(420, 350); c.lineTo(420, 70); c.stroke();
        const fill = Math.min(1, total / 300);
        const level = 350 - fill * 260;
        /* colour depth grows with percent */
        c.fillStyle = "rgba(79,209,165," + (0.15 + (pct / 100) * 0.75) + ")";
        c.fillRect(221, level, 198, 350 - level - 1);
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(pct.toFixed(1) + "% " + BI("solute", "द्रव्य"), 320, level - 14);
        c.fillStyle = "#5b7893"; c.font = "600 13px Arial,sans-serif";
        c.fillText(s + " g + " + w + " g = " + total + " g", 320, 378);
        /* mass blocks */
        c.fillStyle = "#ffd166";
        c.fillRect(470, 350 - (s / 300) * 260, 60, (s / 300) * 260);
        c.fillStyle = "#7fd0ef";
        c.fillRect(545, 350 - (w / 300) * 260, 60, (w / 300) * 260);
        c.fillStyle = "#ffd166"; c.font = "700 12px Arial,sans-serif";
        c.fillText("solute", 500, 372);
        c.fillStyle = "#7fd0ef"; c.fillText("solvent", 575, 372);
      } else {
        const poured = +ranges[0].value;
        /* funnel + filter paper */
        c.strokeStyle = "#eaf6ff"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(210, 70); c.lineTo(330, 70); c.lineTo(285, 170);
        c.lineTo(285, 210); c.lineTo(255, 210); c.lineTo(255, 170); c.closePath(); c.stroke();
        c.fillStyle = "#f2ead6";
        c.beginPath(); c.moveTo(216, 76); c.lineTo(324, 76); c.lineTo(283, 164);
        c.lineTo(257, 164); c.closePath(); c.fill();
        /* residue (sand) on paper grows with poured */
        const sandH = (poured / 100) * 60;
        c.fillStyle = "#c8a35a";
        c.beginPath();
        c.moveTo(258, 164); c.lineTo(282, 164);
        c.lineTo(282 - sandH * 0.2, 164 - sandH * 0.45);
        c.lineTo(258 + sandH * 0.2, 164 - sandH * 0.45);
        c.closePath(); c.fill();
        /* drips */
        c.fillStyle = "rgba(127,208,239,.9)";
        const drops = Math.round(poured / 12);
        for (let i = 0; i < drops; i++) {
          const t2 = ((pulse * 0.9 + i * 0.31) % 1);
          c.beginPath(); c.arc(270, 220 + t2 * 80, 4, 0, Math.PI * 2); c.fill();
        }
        /* filtrate beaker */
        c.strokeStyle = "#41607c";
        c.beginPath(); c.moveTo(225, 300); c.lineTo(225, 375); c.lineTo(315, 375); c.lineTo(315, 300); c.stroke();
        const fLevel = 375 - (poured * 0.8 / 100) * 70;
        c.fillStyle = "rgba(127,208,239,.35)";
        c.fillRect(226, fLevel, 88, 374 - fLevel);
        /* labels */
        c.fillStyle = "#c8a35a"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "left";
        c.fillText(BI("residue: sand", "अवशेष: रेत"), 350, 130);
        c.fillStyle = "#7fd0ef"; c.fillText(BI("filtrate: clear water", "निस्यंद: साफ़ जल"), 350, 340);
        c.fillStyle = "#9fc3dd"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("filter paper traps insoluble sand", "निस्यंद कागज़ अविलेय रेत रोकता है"), 350, 366);
      }
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      pulse += dt;
      draw();
      raf = requestAnimationFrame(frame);
    }
    ranges.forEach(r2 => r2.addEventListener("input", update));
    segs.forEach(s2 => s2.addEventListener("click", () => {
      mixKind = s2.dataset.mix;
      segs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Motion labs — batch 4 (c9_motion): walker (distance vs
     displacement), d–t graph, v–t graph, uniform circular.
     ============================================================ */
  function motionLab(mode, body) {
    const hint = {
      walker: BI("Walk the loop — distance grows, displacement takes the shortcut.",
                 "चक्कर लगाएँ — दूरी बढ़ती है, विस्थापन सीधा रास्ता लेता है।"),
      dt: BI("Steeper line means faster — the slope IS the speed.",
             "तीखी रेखा = तेज़ — ढाल ही चाल है।"),
      vt: BI("Area under the line is the displacement.",
             "रेखा के नीचे का क्षेत्रफल = विस्थापन।"),
      circ: BI("Speed stays the same — direction keeps turning.",
               "चाल समान — दिशा बदलती रहती है।"),
      accel: BI("Slope of the v–t line IS the acceleration — its area, the distance.",
                "v–t रेखा का ढाल ही त्वरण है — उसका क्षेत्रफल, दूरी।"),
      frame: BI("Motion or rest depends on who is watching.",
                "गति या विश्राम इस बात पर निर्भर कि कौन देख रहा।")
    }[mode];
    const ctl = {
      walker: '<label class="sim-ctl"><span>' + BI("Distance walked", "चली गई दूरी") + '</span>' +
        '<input type="range" min="0" max="70" step="0.5" value="0"><output>0.0 m</output></label>',
      dt: '<label class="sim-ctl"><span>' + BI("Speed", "चाल") + '</span>' +
        '<input type="range" min="0" max="10" step="0.5" value="3"><output>3.0 m/s</output></label>',
      vt: '<label class="sim-ctl"><span>' + BI("Initial velocity u", "प्रारंभिक वेग u") + '</span>' +
        '<input type="range" min="0" max="10" step="0.5" value="0"><output>0.0 m/s</output></label>' +
        '<label class="sim-ctl"><span>' + BI("Acceleration a", "त्वरण a") + '</span>' +
        '<input type="range" min="-3" max="5" step="0.5" value="2"><output>2.0 m/s²</output></label>',
      circ: '<label class="sim-ctl"><span>' + BI("Radius r", "त्रिज्या r") + '</span>' +
        '<input type="range" min="1" max="10" step="0.5" value="3"><output>3.0 m</output></label>' +
        '<label class="sim-ctl"><span>' + BI("Speed v", "चाल v") + '</span>' +
        '<input type="range" min="1" max="10" step="0.5" value="4"><output>4.0 m/s</output></label>',
      accel: '<label class="sim-ctl"><span>' + BI("Initial speed u", "प्रारंभिक चाल u") + '</span>' +
        '<input type="range" min="0" max="20" step="1" value="4"><output>4 m/s</output></label>' +
        '<label class="sim-ctl"><span>' + BI("Final speed v", "अंतिम चाल v") + '</span>' +
        '<input type="range" min="0" max="20" step="1" value="12"><output>12 m/s</output></label>' +
        '<label class="sim-ctl"><span>' + BI("Time t", "समय t") + '</span>' +
        '<input type="range" min="1" max="10" step="1" value="4"><output>4 s</output></label>',
      frame: '<label class="sim-ctl"><span>' + BI("Train speed", "ट्रेन की चाल") + '</span>' +
        '<input type="range" min="0" max="30" step="1" value="20"><output>20 m/s</output></label>' +
        '<label class="sim-ctl"><span>' + BI("Walk inside train", "ट्रेन में चलना") + '</span>' +
        '<input type="range" min="0" max="5" step="1" value="1"><output>1 m/s</output></label>'
    }[mode];
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Motion graph · गति आलेख"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + ctl +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div>' +
      '<p class="sim-cap">' + BI("NCERT motion graphs · गति आलेख", "गति आलेख") + '</p>' +
      '</div>';
    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r => r.nextElementSibling);
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    /* walker path: A(80,320)→B(400,320)→C(400,80)→D(80,80)→A,16 px per metre */
    const PATH = [[80, 320], [400, 320], [400, 80], [80, 80], [80, 320]];
    const LEGS = [20, 15, 20, 15];

    function walkerPos(dWalk) {
      let d = dWalk;
      for (let i = 0; i < LEGS.length; i++) {
        if (d <= LEGS[i] || i === LEGS.length - 1) {
          const t2 = Math.min(1, d / LEGS[i]);
          return [PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * t2,
                  PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * t2];
        }
        d -= LEGS[i];
      }
      return PATH[0];
    }
    function update() {
      if (mode === "accel") {
        const u = +ranges[0].value, v = +ranges[1].value, t = +ranges[2].value;
        outs[0].textContent = u + " m/s"; outs[1].textContent = v + " m/s"; outs[2].textContent = t + " s";
        const a = (v - u) / t;
        const sDist = (u + v) / 2 * t;
        reads[0].textContent = Number(a.toPrecision(3)) + " m/s²";
        reads[1].textContent = Number(sDist.toPrecision(4)) + " m";
        labA.textContent = BI("Acceleration", "त्वरण");
        labB.textContent = BI("Displacement (area)", "विस्थापन (क्षेत्रफल)");
        eq.textContent = "a = (v − u)/t = (" + v + " − " + u + ")/" + t + " = " +
          Number(a.toPrecision(3)) + " m/s² · s = ½(u+v)t = " + Number(sDist.toPrecision(4)) + " m";
        chip.textContent = BI("v–t slope = a · shaded area = distance",
                              "v–t ढाल = a · छायांकित क्षेत्र = दूरी");
        return;
      }
      if (mode === "frame") {
        const vt = +ranges[0].value, vw = +ranges[1].value;
        outs[0].textContent = vt + " m/s"; outs[1].textContent = vw + " m/s";
        reads[0].textContent = (vt + vw) + " m/s";
        reads[1].textContent = vw === 0 ? BI("0 vs train — at rest", "ट्रेन के सापेक्ष 0 — विश्राम")
                                        : vw + " m/s vs train";
        labA.textContent = BI("Passenger vs platform", "यात्री बनाम प्लेटफ़ॉर्म");
        labB.textContent = BI("Passenger vs train", "यात्री बनाम ट्रेन");
        eq.textContent = "v_pt = v_train + v_walk = " + vt + " + " + vw + " = " + (vt + vw) + " m/s";
        chip.textContent = BI("rest/motion is relative — pick your frame",
                              "विश्राम/गति सापेक्ष है — अपना संदर्भ चुनें");
        return;
      }
      if (mode === "walker") {
        const dW = +ranges[0].value;
        outs[0].textContent = dW.toFixed(1) + " m";
        const [px2, py2] = walkerPos(dW);
        const disp = Math.hypot(px2 - 80, py2 - 320) / 16;
        reads[0].textContent = dW.toFixed(1) + " m";
        reads[1].textContent = disp.toFixed(1) + " m";
        labA.textContent = BI("Distance", "दूरी");
        labB.textContent = BI("Displacement", "विस्थापन");
        eq.textContent = BI("displacement ≤ distance; = 0 back at start",
                            "विस्थापन ≤ दूरी; शुरू पर लौटने पर = 0");
        chip.textContent = dW > 0 && disp < 0.05
          ? BI("loop closed — displacement zero", "चक्कर पूरा — विस्थापन शून्य")
          : BI("shortest straight line from the start", "शुरुआत से सीधी सबसे छोटी रेखा");
      } else if (mode === "dt") {
        const v = +ranges[0].value;
        outs[0].textContent = v.toFixed(1) + " m/s";
        reads[0].textContent = v.toFixed(1) + " m/s";
        reads[1].textContent = (v * 10).toFixed(1) + " m";
        labA.textContent = BI("Speed (slope)", "चाल (ढाल)");
        labB.textContent = BI("Distance at t = 10 s", "t =10 s पर दूरी");
        eq.textContent = BI("slope = Δd / Δt", "ढाल = Δd / Δt");
        chip.textContent = v === 0 ? BI("at rest — flat line", "विश्राम — समतल रेखा")
                                   : BI("steeper line = greater speed", "तीखी रेखा = अधिक चाल");
      } else if (mode === "vt") {
        const u = +ranges[0].value, a = +ranges[1].value;
        outs[0].textContent = u.toFixed(1) + " m/s";
        outs[1].textContent = a.toFixed(1) + " m/s²";
        const v5 = u + a * 5, s5 = u * 5 + 0.5 * a * 25;
        reads[0].textContent = v5.toFixed(1) + " m/s";
        reads[1].textContent = s5.toFixed(1) + " m";
        labA.textContent = BI("v at t = 5 s", "t =5 s पर v");
        labB.textContent = BI("Displacement (area)", "विस्थापन (क्षेत्रफल)");
        eq.textContent = BI("area under v–t = displacement; v = u + at",
                            "v–t का क्षेत्रफल = विस्थापन; v = u + at");
        chip.textContent = a > 0 ? BI("speeding up", "तेज़ हो रही है")
          : a < 0 ? BI("slowing down", "धीमी हो रही है")
                  : BI("uniform velocity", "एकसमान वेग");
      } else {
        const r2 = +ranges[0].value, v = +ranges[1].value;
        outs[0].textContent = r2.toFixed(1) + " m";
        outs[1].textContent = v.toFixed(1) + " m/s";
        const T = 2 * Math.PI * r2 / v, w = v / r2;
        reads[0].textContent = T.toFixed(1) + " s";
        reads[1].textContent = w.toFixed(1) + " rad/s";
        labA.textContent = BI("Time period T", "आवर्तकाल T");
        labB.textContent = BI("Angular speed ω", "कोणीय चाल ω");
        eq.textContent = BI("v = ω r · T = 2πr / v", "v = ω r · T =2πr / v");
        chip.textContent = BI("speed constant, direction changing", "चाल समान, दिशा बदलती");
      }
    }
    function axes(x0, y0, w2, h2, xLab, yLab) {
      const c = ctx;
      c.strokeStyle = "#41607c"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, y0 - h2); c.moveTo(x0, y0);
      c.lineTo(x0 + w2, y0); c.stroke();
      c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "left";
      c.fillText(xLab, x0 + w2 - 40, y0 + 26);
      c.save(); c.translate(x0 - 34, y0 - h2 + 46); c.rotate(-Math.PI / 2);
      c.fillText(yLab, 0, 0); c.restore();
    }
    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "accel") {
        const u = +ranges[0].value, v = +ranges[1].value, t = +ranges[2].value;
        const x0 = 90, y0 = 330, w2 = 470, h2 = 240;
        c.strokeStyle = "#41607c"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + w2, y0); c.stroke();
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, y0 - h2); c.stroke();
        c.fillStyle = "#9fc3dd"; c.font = "600 12px Arial,sans-serif"; c.textAlign = "left";
        c.fillText("v (m/s)", x0 + 6, y0 - h2 - 8);
        c.fillText("t (s)", x0 + w2 - 30, y0 + 22);
        const px = tt => x0 + (tt / 10) * w2;
        const py = vv => y0 - (vv / 20) * h2;
        c.fillStyle = "rgba(79,209,165,.28)";
        c.beginPath();
        c.moveTo(px(0), py(0)); c.lineTo(px(0), py(u));
        c.lineTo(px(t), py(v)); c.lineTo(px(t), py(0)); c.closePath(); c.fill();
        neon(c, () => { c.moveTo(px(0), py(u)); c.lineTo(px(t), py(v)); }, "#4fd1a5", 5);
        orb(c, px(0), py(u), 7, "#ffd166");
        orb(c, px(t), py(v), 7, "#ffd166");
        c.font = "700 13px Arial,sans-serif"; c.textAlign = "right";
        c.fillText("u=" + u, px(0) - 10, py(u) + 4);
        c.textAlign = "left";
        c.fillText("v=" + v, px(t) + 10, py(v) + 4);
        const a = (v - u) / t;
        c.strokeStyle = "#ffd166"; c.lineWidth = 2; c.setLineDash([6, 4]);
        c.beginPath(); c.moveTo(px(0), py(u)); c.lineTo(px(t), py(u)); c.stroke();
        c.beginPath(); c.moveTo(px(t), py(u)); c.lineTo(px(t), py(v)); c.stroke();
        c.setLineDash([]);
        c.fillStyle = "#ffd166"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("a = " + Number(a.toPrecision(3)) + " m/s²", (px(0) + px(t)) / 2, py(u) + 22);
        c.fillStyle = "#4fd1a5";
        c.fillText(BI("area = s (displacement)", "क्षेत्र = s (विस्थापन)"), (px(0) + px(t)) / 2, (py(0) + py(u) + py(v)) / 3);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("kinematics by graphical method", "आलेखीय गतिविज्ञान"), 320, 385);
        return;
      }
      if (mode === "frame") {
        const vt = +ranges[0].value, vw = +ranges[1].value;
        neon(c, () => { c.moveTo(40, 320); c.lineTo(600, 320); }, "#5b87a8", 3);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif"; c.textAlign = "left";
        c.fillText(BI("platform (observer P)", "प्लेटफ़ॉर्म (पर्यवेक्षक P)"), 40, 344);
        const shift = (pulse * vt * 6) % 480;
        const tx = 60 + shift;
        c.fillStyle = "#2c4a63"; c.fillRect(tx, 220, 170, 70);
        c.strokeStyle = "#9fc3dd"; c.lineWidth = 3; c.strokeRect(tx, 220, 170, 70);
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(BI("train", "ट्रेन"), tx + 85, 244);
        orb(c, tx + 50, 268, 9, "#ffd166");
        if (vw > 0) {
          const wl = vw * 12;
          neon(c, () => { c.moveTo(tx + 62, 268); c.lineTo(tx + 62 + wl, 268); }, "#ffd166", 4);
          neon(c, () => {
            c.moveTo(tx + 62 + wl, 268); c.lineTo(tx + 62 + wl - 10, 262);
            c.moveTo(tx + 62 + wl, 268); c.lineTo(tx + 62 + wl - 10, 274);
          }, "#ffd166", 3);
        }
        if (vt > 0) {
          const tl = 30 + vt * 3;
          neon(c, () => { c.moveTo(tx + 85, 200); c.lineTo(tx + 85 + tl, 200); }, "#7fd0ef", 5);
          neon(c, () => {
            c.moveTo(tx + 85 + tl, 200); c.lineTo(tx + 85 + tl - 12, 193);
            c.moveTo(tx + 85 + tl, 200); c.lineTo(tx + 85 + tl - 12, 207);
          }, "#7fd0ef", 4);
          c.fillStyle = "#7fd0ef"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "left";
          c.fillText(vt + " m/s", tx + 90, 188);
        }
        c.fillStyle = "#4fd1a5"; c.font = "700 15px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("v_passenger/platform = " + (vt + vw) + " m/s", 320, 120);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
        c.fillText(BI("frame of reference", "संदर्भ ढाँचा"), 320, 385);
        return;
      }
      if (mode === "walker") {
        const dW = +ranges[0].value;
        /* full path */
        c.strokeStyle = "#2c4a63"; c.lineWidth = 4;
        c.beginPath(); c.moveTo(PATH[0][0], PATH[0][1]);
        PATH.slice(1).forEach(p2 => c.lineTo(p2[0], p2[1]));
        c.stroke();
        /* walked portion — neon */
        let d = dW;
        const walked = [];
        walked.push([PATH[0][0], PATH[0][1]]);
        for (let i = 0; i < LEGS.length && d > 0; i++) {
          const seg = Math.min(d, LEGS[i]);
          const t2 = seg / LEGS[i];
          walked.push([PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * t2,
                       PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * t2]);
          d -= seg;
        }
        neon(c, () => {
          c.moveTo(walked[0][0], walked[0][1]);
          for (let wi = 1; wi < walked.length; wi++) c.lineTo(walked[wi][0], walked[wi][1]);
        }, "#7fd0ef", 4);
        const [px2, py2] = walkerPos(dW);
        /* displacement arrow */
        c.strokeStyle = "#ffd166"; c.fillStyle = "#ffd166"; c.lineWidth = 2.5;
        c.setLineDash([7, 6]);
        c.beginPath(); c.moveTo(80, 320); c.lineTo(px2, py2); c.stroke();
        c.setLineDash([]);
        orb(c, px2, py2, 8, "#ffd166");
        c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillStyle = "#7fd0ef"; c.fillText("A", 80, 348);
        c.fillStyle = "#ffd166"; c.fillText(BI("displacement", "विस्थापन"), (80 + px2) / 2, (320 + py2) / 2 - 10);
        c.fillStyle = "#9fc3dd"; c.textAlign = "left";
        c.fillText("20 m →", 220, 348);
        c.fillText("↑15 m", 412, 200);
        c.fillText("←20 m", 200, 68);
        c.fillText("↓15 m", 44, 200);
      } else if (mode === "dt") {
        const v = +ranges[0].value;
        const x0 = 70, y0 = 330, w2 = 520, h2 = 270;
        /* grid */
        c.strokeStyle = "#1d3b52"; c.lineWidth = 1;
        for (let i = 1; i <= 10; i++) {
          c.beginPath(); c.moveTo(x0 + (i / 10) * w2, y0); c.lineTo(x0 + (i / 10) * w2, y0 - h2); c.stroke();
        }
        for (let i = 1; i <= 5; i++) {
          c.beginPath(); c.moveTo(x0, y0 - (i / 5) * h2); c.lineTo(x0 + w2, y0 - (i / 5) * h2); c.stroke();
        }
        axes(x0, y0, w2, h2, "t (s)", "d (m)");
        c.fillStyle = "#5b7893"; c.font = "11px Arial,sans-serif";
        c.fillText("10", x0 + w2 - 6, y0 + 16);
        c.fillText("100", x0 - 26, y0 - h2 + 10);
        /* the d–t line: d = v·t (t to10 s, d scale100 m) */
        const dEnd = v * 10;
        neon(c, () => { c.moveTo(x0, y0);
          c.lineTo(x0 + w2, y0 - (dEnd / 100) * h2); }, "#4fd1a5", 3.5);
        /* slope triangle */
        if (v > 0) {
          c.strokeStyle = "#ffd166"; c.setLineDash([6, 5]); c.lineWidth = 2;
          c.beginPath();
          c.moveTo(x0 + w2 * 0.5, y0 - (v * 5 / 100) * h2);
          c.lineTo(x0 + w2, y0 - (v * 5 / 100) * h2);
          c.lineTo(x0 + w2, y0 - (v * 10 / 100) * h2);
          c.closePath(); c.stroke(); c.setLineDash([]);
          c.fillStyle = "#ffd166"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "left";
          c.fillText("slope = " + v.toFixed(1) + " m/s", x0 + w2 * 0.52, y0 - (v * 5 / 100) * h2 - 10);
        }
      } else if (mode === "vt") {
        const u = +ranges[0].value, a = +ranges[1].value;
        const x0 = 70, y0 = 250, w2 = 520, h2 = 200; /* y0 = zero line (v can go negative) */
        /* grid */
        c.strokeStyle = "#1d3b52"; c.lineWidth = 1;
        for (let i = 1; i <= 5; i++) {
          c.beginPath(); c.moveTo(x0 + (i / 5) * w2, y0 - h2); c.lineTo(x0 + (i / 5) * w2, y0 + 90); c.stroke();
        }
        axes(x0, y0 + 90, w2, h2 + 90, "t (s)", "v (m/s)");
        c.strokeStyle = "#41607c"; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + w2, y0); c.stroke();
        c.fillStyle = "#5b7893"; c.font = "11px Arial,sans-serif"; c.textAlign = "right";
        c.fillText("0", x0 - 6, y0 + 4);
        c.fillText("5 s", x0 + w2, y0 + 90 + 16);
        /* v = u + at over0..5 s, v axis −15..25 → h2 px for25 above zero */
        const vy = v2 => y0 - (v2 / 25) * h2;
        const v5 = u + a * 5;
        neon(c, () => { c.moveTo(x0, vy(u)); c.lineTo(x0 + w2, vy(v5)); }, "#4fd1a5", 3.5);
        /* area shading (trapezoid, clipped at zero line visually simple) */
        c.fillStyle = "rgba(255,209,102,.18)";
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, vy(u));
        c.lineTo(x0 + w2, vy(v5)); c.lineTo(x0 + w2, y0); c.closePath(); c.fill();
        c.fillStyle = "#ffd166"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "left";
        c.fillText(BI("area = displacement", "क्षेत्रफल = विस्थापन"), x0 + 150, y0 - 40);
      } else {
        const r2 = +ranges[0].value, v = +ranges[1].value;
        const cx2 = 320, cy2 = 210, R = 24 + r2 * 13;
        /* circle path — neon */
        neon(c, () => c.arc(cx2, cy2, R, 0, Math.PI * 2), "#456a8a", 4);
        const ang = pulse * (v / r2);
        const bx2 = cx2 + Math.cos(ang) * R, by2 = cy2 + Math.sin(ang) * R;
        /* radius */
        c.strokeStyle = "#9fc3dd"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(cx2, cy2); c.lineTo(bx2, by2); c.stroke();
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("r = " + r2.toFixed(1) + " m", (cx2 + bx2) / 2, (cy2 + by2) / 2 - 8);
        /* velocity tangent (perpendicular) */
        const tx2 = -Math.sin(ang), ty2 = Math.cos(ang);
        const ex2 = bx2 + tx2 * 56, ey2 = by2 + ty2 * 56;
        neon(c, () => { c.moveTo(bx2, by2); c.lineTo(ex2, ey2); }, "#ffd166", 3);
        c.fillStyle = "#ffd166";
        c.beginPath();
        c.moveTo(ex2, ey2);
        c.lineTo(ex2 - tx2 * 12 - Math.cos(ang) * 6, ey2 - ty2 * 12 - Math.sin(ang) * 6);
        c.lineTo(ex2 - tx2 * 12 + Math.cos(ang) * 6, ey2 - ty2 * 12 + Math.sin(ang) * 6);
        c.closePath(); c.fill();
        c.fillStyle = "#ffd166"; c.font = "700 12px Arial,sans-serif";
        c.fillText("v = " + v.toFixed(1) + " m/s", ex2 + 18, ey2);
        /* ball + centre */
        orb(c, bx2, by2, 10, "#4fd1a5");
        orb(c, cx2, cy2, 5, "#eaf6ff", false);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif"; c.textAlign = "left";
        c.fillText(BI("v always tangent to the circle", "v सदैव वृत्त की स्पर्शरेखा"), 150, 375);
      }
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      pulse += dt;
      draw();
      raf = requestAnimationFrame(frame);
    }
    ranges.forEach(r2 => r2.addEventListener("input", update));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r2 => r2.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Vascular transport (c9_tissues §3.13–3.14): xylem carries water
     upward; phloem carries food from a source to a sink in either direction.
     ============================================================ */
  function transportLab(body, initialVessel) {
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Vascular transport · संवहन ऊतक परिवहन"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + BI("Xylem lifts water; phloem moves food from source to sink in either direction. Rates are illustrative.",
                                  "जाइलम जल ऊपर ले जाता है; फ्लोएम स्रोत से सिंक तक किसी भी दिशा में भोजन पहुँचाता है। चाल के मान सांकेतिक हैं।") + '</p>' +
      '<div class="sim-seg" role="group" aria-label="Vessel type · वाहिका प्रकार">' +
      '<button type="button" data-v="x" aria-pressed="true">' + BI("Xylem", "जाइलम") + '</button>' +
      '<button type="button" data-v="p" aria-pressed="false">' + BI("Phloem", "फ्लोएम") + '</button></div>' +
      '<label class="sim-ctl"><span class="drv-lab"></span>' +
      '<input type="range" min="0" max="100" step="1" value="40"><output>40</output></label>' +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div>' +
      '<p class="sim-cap">' + BI("vascular bundles · संवहन बंडल", "संवहन बंडल") + '</p>' +
      '</div>';
    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const segs = [...body.querySelectorAll("[data-v]")];
    const range = body.querySelector('input[type="range"]');
    const out = range.nextElementSibling;
    const drvLab = body.querySelector(".drv-lab");
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let vessel = initialVessel === "p" ? "p" : "x", drive = 40;
    const parts = [];
    for (let i = 0; i < 26; i++) parts.push({ t: i / 26, lane: i % 2 });

    /* Separate illustrative scales: xylem commonly runs metres per hour or
       faster, whereas phloem translocation is typically well below 1 mm/s.
       Both models go to zero with zero driving process; neither is presented
       as a universal constant. */
    function speed() { return vessel === "x" ? drive * 0.12 : drive * 0.0005; } /* cm/s */
    function update() {
      drive = +range.value;
      out.textContent = drive;
      const up = vessel === "x";
      drvLab.textContent = up ? BI("Transpiration pull (stomata)", "वाष्पोत्सर्जन खिंचाव (रंध्र)")
                              : BI("Sugar loading at source", "स्रोत पर शर्करा भारण");
      reads[0].textContent = up ? BI("root → leaf", "जड़ → पत्ती")
                                : BI("source → sink (either direction)", "स्रोत → सिंक (कोई भी दिशा)");
      reads[1].textContent = speed().toFixed(up ? 1 : 3) + " cm/s";
      labA.textContent = BI("Direction", "दिशा");
      labB.textContent = BI("Model sap speed", "प्रतिरूप रस-चाल");
      eq.textContent = up ? BI("transpiration pull → cohesive water column",
                               "वाष्पोत्सर्जन खिंचाव → सजात जल स्तंभ")
                          : BI("pressure flow: sugars loaded, then unloaded",
                               "दाब प्रवाह: शर्करा चढ़ती, फिर उतरती");
      chip.textContent = up ? BI("xylem: dead tubes · schematic rate varies", "जाइलम: मृत नलियाँ · चाल परिस्थिति पर निर्भर")
                            : BI("phloem: living tubes · source–sink sets direction", "फ्लोएम: जीवित नलियाँ · दिशा स्रोत-सिंक तय करते हैं");
    }
    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      /* stem */
      c.fillStyle = "#15324b"; c.fillRect(270, 40, 100, 330);
      c.save(); c.shadowColor = "rgba(91,135,168,.8)"; c.shadowBlur = 12;
      c.strokeStyle = "#5b87a8"; c.lineWidth = 3;
      c.strokeRect(270, 40, 100, 330); c.restore();
      /* roots */
      [[300, 370, 250, 396], [340, 370, 400, 394], [320, 370, 322, 398]].forEach(r2 => {
        neon(c, () => { c.moveTo(r2[0], r2[1]); c.lineTo(r2[2], r2[3]); }, "#8a7a5c", 4);
      });
      /* leaf (source) */
      c.fillStyle = "#1f5138";
      c.beginPath(); c.ellipse(430, 80, 75, 42, -0.35, 0, Math.PI * 2); c.fill();
      neon(c, () => c.ellipse(430, 80, 75, 42, -0.35, 0, Math.PI * 2), "#4fd1a5", 3);
      c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.textAlign = "left";
      c.fillText(BI("leaf (source)", "पत्ती (स्रोत)"), 470, 40);
      c.fillText(BI("root (sink)", "जड़ (सिंक)"), 250, 396);
      /* two channels: xylem left (blue), phloem right (amber) */
      const xX = 288, pX = 336, w2 = 18;
      c.fillStyle = "rgba(127,208,239,.12)"; c.fillRect(xX, 50, w2, 310);
      c.fillStyle = "rgba(255,209,102,.10)"; c.fillRect(pX, 50, w2, 310);
      c.fillStyle = "#7fd0ef"; c.font = "700 12px Arial,sans-serif"; c.textAlign = "center";
      c.fillText(BI("XYLEM", "जाइलम"), xX + w2 / 2, 34);
      c.fillStyle = "#ffd166"; c.fillText(BI("PHLOEM", "फ्लोएम"), pX + w2 / 2, 34);
      /* moving contents */
      const up = vessel === "x";
      const dirY = up ? -1 : 1;
      parts.forEach(p2 => {
        const x2 = up ? xX + w2 / 2 : pX + w2 / 2;
        orb(c, x2 + (p2.lane ? 4 : -4), 60 + p2.t * 300, 4.5, up ? "#7fd0ef" : "#ffd166", false);
        if (up || (p2.t + pulse * (0.1 + drive * 0.004)) % 1 > 0) {
          /* motion streak for the active vessel */
          c.strokeStyle = up ? "rgba(127,208,239,.5)" : "rgba(255,209,102,.5)";
          c.lineWidth = 2;
          const yy = 60 + (((p2.t + pulse * (0.08 + drive * 0.005) * (up ? 1 : (p2.lane ? 1 : -1))) % 1) + 1) % 1 * 300;
          c.beginPath(); c.moveTo(x2 + (p2.lane ? 4 : -4), yy); c.lineTo(x2 + (p2.lane ? 4 : -4), yy + (up ? 10 : -10)); c.stroke();
        }
      });
      /* direction arrow overlay */
      const ac = up ? "#7fd0ef" : "#ffd166";
      c.fillStyle = ac;
      const ax = up ? xX - 16 : pX + w2 + 16;
      neon(c, () => { c.moveTo(ax, 330); c.lineTo(ax, 90); }, ac, 3);
      c.shadowColor = ac; c.shadowBlur = 9;
      c.beginPath(); c.moveTo(ax, 80); c.lineTo(ax - 7, 98); c.lineTo(ax + 7, 98); c.closePath(); c.fill();
      if (!up) {
        c.shadowBlur = 0;
        neon(c, () => { c.moveTo(ax, 90); c.lineTo(ax, 330); }, ac, 3);
        c.shadowColor = ac; c.shadowBlur = 9;
        c.beginPath(); c.moveTo(ax, 340); c.lineTo(ax - 7, 322); c.lineTo(ax + 7, 322); c.closePath(); c.fill();
      }
      c.shadowBlur = 0;
      c.textAlign = "left"; c.fillStyle = "#5b7893"; c.font = "600 12px Arial,sans-serif";
      c.fillText(up ? BI("water + minerals ↑", "जल + खनिज ↑") : BI("sucrose ⇄", "सुक्रोज़ ⇄"), 452, 360);
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      pulse += dt * (vessel === "x" ? 0.4 + drive * 0.01 : 0.12 + drive * 0.002);
      draw();
      raf = requestAnimationFrame(frame);
    }
    segs.forEach(s2 => s2.addEventListener("click", () => {
      vessel = s2.dataset.v;
      segs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      update();
    }));
    range.addEventListener("input", update);
    segs.forEach(s2 => s2.setAttribute("aria-pressed", String(s2.dataset.v === vessel)));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      range.removeEventListener("input", update);
    };
  }

  /* ============================================================
     Cell foundations added after the NCERT source-order expansion:
     §2.3 magnification, §2.4 mounts/appearance, §2.7 diversity,
     §2.19 chromosome-number restoration and §2.21 checkpoints.
     These modes replace unrelated legacy aliases, not generic labels
     wrapped around the wrong model.
     ============================================================ */
  function cellTopicLab(mode, body, initial) {
    const SAMPLES = [
      { kind: "cork", en: "Cork (Hooke)", hi: "कोर्क (हुक)",
        sizeEn: "Dead tissue · microscopic", sizeHi: "मृत ऊतक · सूक्ष्म",
        shapeEn: "Polygonal honeycomb", shapeHi: "बहुभुजीय छत्ता",
        jobEn: "empty cellulose walls remain", jobHi: "केवल खाली सेलूलोज़ भित्तियाँ शेष" },
      { kind: "onion", en: "Onion peel", hi: "प्याज़ की पपड़ी",
        sizeEn: "≈100–400 μm", sizeHi: "≈100–400 μm",
        shapeEn: "Regular rectangles", shapeHi: "नियमित आयतें",
        jobEn: "a thin protective epidermal sheet", jobHi: "पतली सुरक्षात्मक बाह्यत्वचा परत" },
      { kind: "cheek", en: "Human cheek cell", hi: "मानव गाल की कोशिका",
        sizeEn: "≈50–60 μm", sizeHi: "≈50–60 μm",
        shapeEn: "Flat, irregular oval", shapeHi: "सपाट, अनियमित अंडाकार",
        jobEn: "a flexible epithelial boundary", jobHi: "लचीली उपकला सीमा" },
      { kind: "amoeba", en: "Amoeba", hi: "अमीबा",
        sizeEn: "≈200–600 μm", sizeHi: "≈200–600 μm",
        shapeEn: "Changing, irregular", shapeHi: "बदलती, अनियमित",
        jobEn: "one cell performs every life process", jobHi: "एक कोशिका सभी जीवन-प्रक्रियाएँ करती है" },
      { kind: "muscle", en: "Muscle cell", hi: "पेशी कोशिका",
        sizeEn: "Elongated fibre", sizeHi: "लंबा तंतु",
        shapeEn: "Spindle / cylindrical", shapeHi: "तकले-आकार / बेलनाकार",
        jobEn: "long form shortens to produce movement", jobHi: "लंबी आकृति सिकुड़कर गति बनाती है" },
      { kind: "nerve", en: "Nerve cell", hi: "तंत्रिका कोशिका",
        sizeEn: "up to nearly 1 m", sizeHi: "लगभग 1 मीटर तक",
        shapeEn: "Stellate + long axon", shapeHi: "तारकीय + लंबा ऐक्सॉन",
        jobEn: "one cell carries signals over a long distance", jobHi: "एक कोशिका दूर तक संकेत पहुँचाती है" },
      { kind: "mycoplasma", en: "Mycoplasma", hi: "माइकोप्लाज़्मा",
        sizeEn: "≈0.1 μm", sizeHi: "≈0.1 μm",
        shapeEn: "Minute, variable", shapeHi: "अत्यल्प, परिवर्तनशील",
        jobEn: "among the smallest independent cells", jobHi: "सबसे छोटी स्वतंत्र कोशिकाओं में" },
      { kind: "zygote", en: "Zygote", hi: "युग्मज",
        sizeEn: "one diploid cell (2n)", sizeHi: "एक द्विगुणित कोशिका (2n)",
        shapeEn: "Spherical", shapeHi: "गोलाकार",
        jobEn: "mitosis and differentiation build the body", jobHi: "समसूत्री व विशिष्टीकरण से शरीर बनता है" }
    ];
    const isMount = mode === "appearance";
    const isDiversity = mode === "diversity";
    const maxSample = isMount ? 5 : 7;
    const sampleStart = Math.max(0, Math.min(maxSample,
      Number.isFinite(+initial) ? +initial : (isMount ? 1 : 6)));
    const hint = {
      microscope: BI("A simple microscope uses one lens; a compound microscope multiplies objective × eyepiece. Magnification enlarges — resolution separates.",
                     "साधारण सूक्ष्मदर्शी में एक लेंस होता है; संयुक्त सूक्ष्मदर्शी में अभिदृश्यक × नेत्रिका गुणा होते हैं। आवर्धन बड़ा करता है — विभेदन अलग दिखाता है।"),
      appearance: BI("Compare cork and living mounts. Choose onion or cheek, then add stain to make the nucleus stand out.",
                     "कोर्क और जीवित माउंट की तुलना करें। प्याज़ या गाल चुनें, फिर रंजक से केन्द्रक स्पष्ट करें।"),
      diversity: BI("From Mycoplasma to a nerve cell — compare scale and see how each shape suits its work.",
                    "माइकोप्लाज़्मा से तंत्रिका कोशिका तक — आकार की तुलना करें और कार्य के अनुकूल आकृति देखें।"),
      ploidy: BI("Meiosis halves 2n to n; fertilisation restores 2n. Change species and follow one generation.",
                 "अर्धसूत्री 2n को n करती है; निषेचन 2n पुनः स्थापित करता है। जाति बदलें और एक पीढ़ी का क्रम देखें।"),
      cancer: BI("Normal animal cells stop at contact. Damage the checkpoint and advance division rounds.",
                 "सामान्य जन्तु कोशिकाएँ संपर्क पर रुकती हैं। जाँच-बिंदु क्षतिग्रस्त करें और विभाजन चरण बढ़ाएँ।")
    }[mode];
    const cap = {
      microscope: BI("Compound light microscope · resolution ≈0.2 μm; electron microscopes reveal nanometre detail",
                     "संयुक्त प्रकाश सूक्ष्मदर्शी · विभेदन ≈0.2 μm; इलेक्ट्रॉन सूक्ष्मदर्शी नैनोमीटर विवरण दिखाता है"),
      appearance: BI("Temporary mount · stain increases contrast; cork retains only dead cell walls",
                     "अस्थायी माउंट · रंजक कंट्रास्ट बढ़ाता है; कोर्क में केवल मृत भित्तियाँ रहती हैं"),
      diversity: BI("Cell dimensions are schematic · all cells share a basic living organisation",
                    "कोशिका माप योजनाबद्ध हैं · सभी कोशिकाओं का मूल जीवित संगठन साझा है"),
      ploidy: BI("Representative chromosome sets · body cells 2n → gametes n → zygote 2n",
                 "प्रतिनिधि गुणसूत्र समुच्चय · देह कोशिका 2n → युग्मक n → युग्मज 2n"),
      cancer: BI("Educational checkpoint model — not a diagnosis · plant-cell growth control differs",
                 "शैक्षिक जाँच-बिंदु प्रतिरूप — निदान नहीं · पादप-कोशिका वृद्धि नियंत्रण भिन्न है")
    }[mode];
    let controls = "";
    if (mode === "microscope") controls =
      '<label class="sim-ctl"><span>' + BI("Objective lens", "अभिदृश्यक लेंस") + '</span>' +
      '<input type="range" min="0" max="3" step="1" value="2"><output>40×</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Eyepiece lens", "नेत्रिका लेंस") + '</span>' +
      '<input type="range" min="5" max="10" step="5" value="10"><output>10×</output></label>';
    if (isMount || isDiversity) {
      controls = '<label class="sim-ctl"><span>' + BI("Cell example", "कोशिका उदाहरण") + '</span>' +
        '<input type="range" min="0" max="' + maxSample + '" step="1" value="' + sampleStart + '"><output></output></label>';
      if (isMount) controls +=
        '<div class="sim-seg" role="group" aria-label="Stain · रंजक">' +
        '<button type="button" data-stain="off" aria-pressed="true">' + BI("Unstained", "बिना रंजक") + '</button>' +
        '<button type="button" data-stain="on" aria-pressed="false">' + BI("Stained", "रंजित") + '</button></div>';
    }
    if (mode === "ploidy") controls =
      '<label class="sim-ctl"><span>' + BI("Species", "जाति") + '</span>' +
      '<input type="range" min="0" max="3" step="1" value="3"><output>Human</output></label>' +
      '<label class="sim-ctl"><span>' + BI("Generation stage", "पीढ़ी चरण") + '</span>' +
      '<input type="range" min="0" max="4" step="1" value="0"><output>Body cell</output></label>';
    if (mode === "cancer") controls =
      '<div class="sim-seg" role="group" aria-label="Checkpoint · जाँच-बिंदु">' +
      '<button type="button" data-checkpoint="working" aria-pressed="true">' + BI("Checkpoint working", "जाँच-बिंदु सक्रिय") + '</button>' +
      '<button type="button" data-checkpoint="damaged" aria-pressed="false">' + BI("Checkpoint damaged", "जाँच-बिंदु क्षतिग्रस्त") + '</button></div>' +
      '<label class="sim-ctl"><span>' + BI("Division rounds", "विभाजन चरण") + '</span>' +
      '<input type="range" min="0" max="5" step="1" value="4"><output>4</output></label>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="' +
      BI("Cell topic model", "कोशिका विषय प्रतिरूप") + '"></canvas></div>' +
      '<div class="sim-panel"><p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div>' +
      '<p class="sim-cap">' + cap + '</p></div>';

    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r => r.nextElementSibling);
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const stainBtns = [...body.querySelectorAll("[data-stain]")];
    const checkpointBtns = [...body.querySelectorAll("[data-checkpoint]")];
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now(), pulse = 0;
    let stained = false, checkpoint = "working";

    function nucleus(x, y, r, strong) {
      ctx.globalAlpha = strong ? 1 : 0.2;
      orb(ctx, x, y, r, "#ffd166", false);
      ctx.globalAlpha = 1;
    }
    function chromosomePair(x, y, both) {
      ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.strokeStyle = "#ff8a5c";
      ctx.beginPath(); ctx.moveTo(x - 9, y - 16); ctx.lineTo(x + 9, y + 16); ctx.stroke();
      if (both) {
        ctx.strokeStyle = "#7fd0ef";
        ctx.beginPath(); ctx.moveTo(x + 23, y - 16); ctx.lineTo(x + 5, y + 16); ctx.stroke();
      }
    }
    function update() {
      if (mode === "microscope") {
        const objectives = [4, 10, 40, 100];
        const objective = objectives[+ranges[0].value], eyepiece = +ranges[1].value;
        const total = objective * eyepiece;
        outs[0].textContent = objective + "×";
        outs[1].textContent = eyepiece + "×";
        reads[0].textContent = total + "×";
        reads[1].textContent = "≈0.2 μm";
        labA.textContent = BI("Total magnification", "कुल आवर्धन");
        labB.textContent = BI("Best light resolution", "श्रेष्ठ प्रकाश विभेदन");
        eq.textContent = "M = " + objective + " × " + eyepiece + " = " + total + "×";
        chip.textContent = total === 400
          ? BI("10× eyepiece × 40× objective — the textbook 400× example", "10× नेत्रिका × 40× अभिदृश्यक — पाठ्यपुस्तक का 400× उदाहरण")
          : BI("More magnification cannot reveal detail below the light-resolution limit; electrons resolve much finer detail",
               "अधिक आवर्धन प्रकाश-विभेदन सीमा से छोटा विवरण नहीं दिखा सकता; इलेक्ट्रॉन अत्यंत सूक्ष्म विवरण दिखाते हैं");
        return;
      }
      if (isMount || isDiversity) {
        const k = +ranges[0].value, s = SAMPLES[k];
        const mountWithNucleus = k === 1 || k === 2;
        outs[0].textContent = BI(s.en, s.hi);
        stainBtns.forEach(b => { b.disabled = !mountWithNucleus; });
        if (isDiversity) {
          reads[0].textContent = BI(s.sizeEn, s.sizeHi);
          reads[1].textContent = BI(s.shapeEn, s.shapeHi);
          labA.textContent = BI("Size / organisation", "आकार / संगठन");
          labB.textContent = BI("Shape", "आकृति");
          eq.textContent = BI(s.en, s.hi) + " → " + BI(s.jobEn, s.jobHi);
          chip.textContent = k === 6
            ? BI("Below the light-microscope limit — electron microscopy is needed", "प्रकाश-सूक्ष्मदर्शी सीमा से छोटा — इलेक्ट्रॉन सूक्ष्मदर्शी आवश्यक")
            : k === 7 ? BI("Every multicellular body begins as one zygote", "प्रत्येक बहुकोशिकीय शरीर एक युग्मज से शुरू होता है")
            : BI("Different sizes and shapes, the same basic cell plan", "भिन्न आकार और आकृतियाँ, मूल कोशिका योजना एक");
          return;
        }
        if (k === 0) {
          reads[0].textContent = BI("Empty honeycomb walls", "खाली छत्ते-जैसी भित्तियाँ");
          reads[1].textContent = BI("Dead cork — no living contents", "मृत कोर्क — जीवित अंतःसामग्री नहीं");
          labA.textContent = BI("Visible compartments", "दिखते कक्ष");
          labB.textContent = BI("Interpretation", "व्याख्या");
          eq.textContent = BI("cork → cellulose walls only", "कोर्क → केवल सेलूलोज़ भित्तियाँ");
          chip.textContent = BI("Hooke named the compartments; he did not see living protoplasm", "हुक ने कक्षों का नाम दिया; उन्होंने जीवित जीवद्रव्य नहीं देखा");
        } else if (mountWithNucleus) {
          reads[0].textContent = BI(s.shapeEn, s.shapeHi);
          reads[1].textContent = stained ? BI("Boundary + darker nucleus", "सीमा + गहरा केन्द्रक")
                                        : BI("Transparent contents; faint nucleus", "पारदर्शी अंतःसामग्री; धुंधला केन्द्रक");
          labA.textContent = BI("Cell appearance", "कोशिका की छवि");
          labB.textContent = stained ? BI("Stained mount", "रंजित माउंट") : BI("Unstained mount", "बिना रंजक माउंट");
          eq.textContent = BI(s.en, s.hi) + " → " + BI("boundary + cytoplasm + nucleus", "सीमा + कोशिकाद्रव्य + केन्द्रक");
          chip.textContent = stained ? BI("Stain adds contrast; it does not create cell structures", "रंजक कंट्रास्ट बढ़ाता है; कोशिका संरचनाएँ बनाता नहीं")
                                    : BI("Most living cells are transparent — stain improves visibility", "अधिकांश जीवित कोशिकाएँ पारदर्शी हैं — रंजक दृश्यता बढ़ाता है");
        } else {
          reads[0].textContent = BI(s.shapeEn, s.shapeHi);
          reads[1].textContent = BI(s.sizeEn, s.sizeHi);
          labA.textContent = BI("Cell shape", "कोशिका आकृति");
          labB.textContent = BI("Scale", "माप");
          eq.textContent = BI(s.en, s.hi) + " → " + BI(s.jobEn, s.jobHi);
          chip.textContent = BI("Cells vary in shape because their work differs", "कार्य भिन्न होने से कोशिकाओं की आकृतियाँ भिन्न हैं");
        }
        return;
      }
      if (mode === "ploidy") {
        const species = [
          { en: "Fruit fly", hi: "फल-मक्खी", d: 8 },
          { en: "Onion", hi: "प्याज़", d: 16 },
          { en: "Maize", hi: "मक्का", d: 20 },
          { en: "Human", hi: "मनुष्य", d: 46 }
        ][+ranges[0].value];
        const stage = +ranges[1].value, n = species.d / 2;
        const stages = [
          BI("Body cell (2n)", "देह कोशिका (2n)"), BI("Meiosis", "अर्धसूत्री"),
          BI("Gametes (n)", "युग्मक (n)"), BI("Fertilisation", "निषेचन"), BI("Zygote (2n)", "युग्मज (2n)")
        ];
        outs[0].textContent = BI(species.en, species.hi);
        outs[1].textContent = stages[stage];
        reads[0].textContent = stage === 1 ? species.d + " → " + n
          : stage === 2 ? "n = " + n : stage === 3 ? n + " + " + n : "2n = " + species.d;
        reads[1].textContent = species.d + " → " + n + " → " + species.d;
        labA.textContent = BI("Selected stage", "चयनित चरण");
        labB.textContent = BI("Across generations", "पीढ़ियों में");
        eq.textContent = "2n = " + species.d + " → n = " + n + "; " + n + " + " + n + " → 2n = " + species.d;
        chip.textContent = stage === 2
          ? BI("Meiosis prevents chromosome number doubling every generation", "अर्धसूत्री हर पीढ़ी में गुणसूत्र संख्या दोगुनी होने से रोकती है")
          : stage >= 3 ? BI("One haploid set from each parent restores the diploid zygote", "प्रत्येक जनक से एक अर्धगुणित समुच्चय मिलकर द्विगुणित युग्मज बनाता है")
          : BI("Chromosome sets stay constant within a species across generations", "जाति में पीढ़ियों तक गुणसूत्र समुच्चय स्थिर रहते हैं");
        return;
      }
      if (mode === "cancer") {
        const round = +ranges[0].value, damaged = checkpoint === "damaged";
        const rawCount = Math.pow(2, round), count = damaged ? rawCount : Math.min(8, rawCount);
        outs[0].textContent = BI("Round ", "चरण ") + round;
        reads[0].textContent = damaged ? BI("Ignores contact signal", "संपर्क संकेत अनदेखा")
                                      : (round >= 3 ? BI("Stopped at contact", "संपर्क पर रुकी") : BI("Controlled division", "नियंत्रित विभाजन"));
        reads[1].textContent = BI(count + " cells (model)", count + " कोशिकाएँ (प्रतिरूप)");
        labA.textContent = BI("Division behaviour", "विभाजन व्यवहार");
        labB.textContent = BI("Patch population", "क्षेत्र की कोशिका-संख्या");
        eq.textContent = damaged ? BI("checkpoint damaged → division continues → abnormal mass", "जाँच-बिंदु क्षतिग्रस्त → विभाजन जारी → असामान्य पुंज")
                                 : BI("growth + space → divide; neighbour contact → stop", "वृद्धि + स्थान → विभाजन; पड़ोसी संपर्क → विराम");
        chip.textContent = !damaged ? BI("Contact inhibition maintains an orderly cell layer", "संपर्क-निरोध क्रमबद्ध कोशिका परत बनाए रखता है")
          : round < 3 ? BI("Checkpoint damage comes before visible overgrowth", "दिखने वाली अतिवृद्धि से पहले जाँच-बिंदु क्षतिग्रस्त होता है")
          : round === 5 ? BI("Uncontrolled mass; malignant cells may break away and spread", "अनियंत्रित पुंज; कैंसर कोशिकाएँ अलग होकर फैल सकती हैं")
          : BI("Uncontrolled division forms an abnormal cell mass (tumour model)", "अनियंत्रित विभाजन असामान्य कोशिका पुंज बनाता है (ट्यूमर प्रतिरूप)");
      }
    }
    function drawSample(k) {
      const c = ctx, s = SAMPLES[k];
      c.textAlign = "center";
      if (s.kind === "cork") {
        for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
          const x = 180 + col * 70 + (row % 2) * 35, y = 135 + row * 62;
          c.strokeStyle = "#b48a5a"; c.lineWidth = 5; c.beginPath();
          for (let a = 0; a < 6; a++) {
            const ang = Math.PI / 3 * a, px = x + Math.cos(ang) * 36, py = y + Math.sin(ang) * 32;
            a ? c.lineTo(px, py) : c.moveTo(px, py);
          }
          c.closePath(); c.stroke();
        }
      } else if (s.kind === "onion") {
        for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
          const x = 160 + col * 82, y = 120 + row * 62;
          c.fillStyle = "rgba(79,209,165,.08)"; c.fillRect(x, y, 80, 60);
          c.strokeStyle = "#8fb7a0"; c.lineWidth = 3; c.strokeRect(x, y, 80, 60);
          nucleus(x + 52, y + 30, 8, stained);
        }
      } else if (s.kind === "cheek") {
        [[220,150,.2],[390,140,-.25],[300,240,.4],[450,250,-.15],[170,270,-.35]].forEach(p => {
          c.fillStyle = "rgba(127,208,239,.10)"; c.strokeStyle = "#7fd0ef"; c.lineWidth = 3;
          c.beginPath(); c.ellipse(p[0], p[1], 62, 38, p[2], 0, Math.PI * 2); c.fill(); c.stroke();
          nucleus(p[0] + 5, p[1], 10, stained);
        });
      } else if (s.kind === "amoeba") {
        c.fillStyle = "rgba(127,208,239,.16)"; c.strokeStyle = "#7fd0ef"; c.lineWidth = 4;
        c.beginPath(); c.moveTo(180,220); c.bezierCurveTo(130,130,250,90,300,145);
        c.bezierCurveTo(360,85,450,135,420,200); c.bezierCurveTo(510,235,430,320,345,275);
        c.bezierCurveTo(270,340,150,300,180,220); c.fill(); c.stroke();
        orb(c, 305, 205, 25, "#ffd166");
        orb(c, 380, 220, 17, "#4fd1a5", false); orb(c, 245, 250, 13, "#4fd1a5", false);
      } else if (s.kind === "muscle") {
        for (let n = 0; n < 3; n++) {
          const y = 145 + n * 65;
          neon(c, () => { c.moveTo(110,y); c.quadraticCurveTo(320,y-38,530,y); c.quadraticCurveTo(320,y+38,110,y); }, n === 1 ? "#ff8a5c" : "#c76c85", 3);
          for (let x = 175; x < 480; x += 42) {
            c.strokeStyle = "rgba(255,255,255,.28)"; c.lineWidth = 2;
            c.beginPath(); c.moveTo(x,y-13); c.lineTo(x,y+13); c.stroke();
          }
        }
      } else if (s.kind === "nerve") {
        orb(c, 180, 205, 42, "#c792ea"); nucleus(180, 205, 12, true);
        for (let n = 0; n < 7; n++) {
          const a = n / 7 * Math.PI * 2;
          neon(c, () => { c.moveTo(180+Math.cos(a)*35,205+Math.sin(a)*35); c.lineTo(180+Math.cos(a)*92,205+Math.sin(a)*78); }, "#c792ea", 2.5);
        }
        neon(c, () => { c.moveTo(220,205); c.lineTo(545,205); }, "#ffd166", 4);
        for (let x = 260; x < 510; x += 55) orb(c, x, 205, 13, "#7fd0ef", false);
        c.strokeStyle = "#ffffff"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(405,185); c.lineTo(420,225); c.moveTo(420,185); c.lineTo(435,225); c.stroke();
      } else if (s.kind === "mycoplasma") {
        c.strokeStyle = "#41607c"; c.lineWidth = 4; c.beginPath(); c.arc(320,205,145,0,Math.PI*2); c.stroke();
        [[270,180,25],[355,155,19],[345,250,28],[255,255,17]].forEach(p => {
          c.fillStyle = "rgba(79,209,165,.25)"; c.strokeStyle = "#4fd1a5"; c.lineWidth = 3;
          c.beginPath(); c.ellipse(p[0],p[1],p[2],p[2]*.72,.4,0,Math.PI*2); c.fill(); c.stroke();
        });
      } else if (s.kind === "zygote") {
        orb(c, 155, 210, 62, "#7fd0ef"); c.fillStyle = "#0a1826"; c.font = "700 18px Arial,sans-serif"; c.fillText("2n",155,216);
        neon(c, () => { c.moveTo(230,210); c.lineTo(330,210); }, "#4fd1a5", 4);
        [[420,155],[420,265],[520,155],[520,265]].forEach((p,i) => { if (i < 2 || pulse % 2 > 1) orb(c,p[0],p[1],34,"#4fd1a5"); });
        c.fillStyle = "#9fc3dd"; c.font = "700 14px Arial,sans-serif";
        c.fillText("1 → 2 → 4", 430, 345);
      }
        c.fillStyle = "#ffd166"; c.font = "700 17px Arial,'Noto Sans Devanagari Embedded',sans-serif";
        c.fillText(BI(s.en, s.hi), 320, 68);
    }
    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH); sceneBG(c, LW, LH);
      if (mode === "microscope") {
        const objective = [4,10,40,100][+ranges[0].value], total = objective * +ranges[1].value;
        c.strokeStyle = "#41607c"; c.lineWidth = 12; c.lineCap = "round";
        c.beginPath(); c.moveTo(220,330); c.lineTo(220,150); c.quadraticCurveTo(220,95,285,95); c.stroke();
        c.fillStyle = "#29435b"; c.fillRect(140,330,180,18); c.fillRect(145,245,160,14);
        c.fillStyle = "#7fd0ef"; c.fillRect(270,65,36,80); c.fillRect(276,155,24,45);
        c.fillStyle = "#ffd166"; c.fillRect(175,236,105,5);
        orb(c, 225, 295, 25, "#ffd166");
        neon(c, () => { c.moveTo(225,275); c.lineTo(287,195); c.lineTo(287,140); }, "#ffd166", 2.5);
        c.strokeStyle = "#5b87a8"; c.lineWidth = 3; c.beginPath(); c.arc(485,200,95,0,Math.PI*2); c.stroke();
        const gap = Math.min(70, 12 + total / 16);
        orb(c, 485-gap/2, 200, 12, "#4fd1a5"); orb(c, 485+gap/2, 200, 12, "#4fd1a5");
        c.fillStyle = "#ffd166"; c.font = "700 18px Arial,sans-serif"; c.textAlign = "center"; c.fillText(total + "×",485,325);
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,sans-serif"; c.fillText(objective + "×",288,222); c.fillText(+ranges[1].value + "×",288,58);
        return;
      }
      if (isMount || isDiversity) { drawSample(+ranges[0].value); return; }
      if (mode === "ploidy") {
        const diploid = [8,16,20,46][+ranges[0].value], haploid = diploid / 2, stage = +ranges[1].value;
        const short = ["2n", BI("Meiosis", "अर्धसूत्री"), "n", "n + n", "2n"];
        c.textAlign = "center";
        c.strokeStyle = "#41607c"; c.lineWidth = 3; c.beginPath(); c.moveTo(80,85); c.lineTo(560,85); c.stroke();
        short.forEach((t,i) => {
          const x = 80 + i * 120;
          orb(c,x,85,i===stage?11:7,i===stage?"#ffd166":"#5b7893",false);
          c.fillStyle = i===stage?"#ffd166":"#9fc3dd"; c.font = "700 12px Arial,'Noto Sans Devanagari Embedded',sans-serif"; c.fillText(t,x,58);
        });
        if (stage === 0 || stage === 4) {
          neon(c, () => c.arc(320,225,88,0,Math.PI*2), "#7fd0ef", 4);
          chromosomePair(285,210,true); chromosomePair(350,250,true);
          c.fillStyle = "#ffd166"; c.font = "700 20px Arial,sans-serif"; c.fillText("2n = " + diploid,320,345);
        } else if (stage === 1) {
          neon(c, () => c.arc(150,220,65,0,Math.PI*2), "#7fd0ef", 4);
          chromosomePair(130,210,true); chromosomePair(165,235,true);
          neon(c, () => { c.moveTo(230,220); c.lineTo(315,220); }, "#4fd1a5", 4);
          [[405,170],[520,170],[405,275],[520,275]].forEach(p => {
            neon(c, () => c.arc(p[0],p[1],40,0,Math.PI*2), "#4fd1a5", 3);
            c.fillStyle = "#4fd1a5"; c.font = "700 14px Arial,sans-serif"; c.fillText("n",p[0],p[1]+5);
          });
        } else if (stage === 2) {
          [220,420].forEach((x,i) => {
            neon(c, () => c.arc(x,220,68,0,Math.PI*2), i ? "#7fd0ef" : "#ff8a5c", 4);
            chromosomePair(x-5,220,false);
            c.fillStyle = "#ffffff"; c.font = "700 16px Arial,sans-serif"; c.fillText("n = " + haploid,x,325);
          });
        } else {
          orb(c,170,220,52,"#ff8a5c"); orb(c,470,220,52,"#7fd0ef");
          neon(c, () => { c.moveTo(225,220); c.lineTo(290,220); c.moveTo(415,220); c.lineTo(350,220); }, "#4fd1a5", 4);
          c.fillStyle = "#ffd166"; c.font = "700 22px Arial,sans-serif"; c.fillText(haploid + " + " + haploid,320,230);
          c.fillStyle = "#9fc3dd"; c.font = "700 15px Arial,sans-serif"; c.fillText("→ 2n = " + diploid,320,315);
        }
        return;
      }
      if (mode === "cancer") {
        const round = +ranges[0].value, damaged = checkpoint === "damaged";
        const count = damaged ? Math.pow(2,round) : Math.min(8,Math.pow(2,round));
        c.fillStyle = "#29435b"; c.fillRect(80,305,480,18);
        for (let i = 0; i < count; i++) {
          const cols = Math.min(8,count), row = Math.floor(i/8), inRow = Math.min(8,count-row*8);
          const x = 320 - (inRow-1)*26 + (i%8)*52 + (row%2)*8;
          const y = 275 - row*45;
          const abnormal = damaged && round >= 3;
          orb(c,x,y,21,abnormal?"#d4594f":damaged?"#e0a02a":"#4fd1a5");
          nucleus(x,y,6,true);
        }
        if (damaged && round === 5) {
          c.strokeStyle = "#ff8a5c"; c.setLineDash([5,5]); c.lineWidth = 2;
          c.beginPath(); c.moveTo(430,145); c.quadraticCurveTo(520,80,555,105); c.stroke(); c.setLineDash([]);
          orb(c,558,108,16,"#d4594f");
        }
      }
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; pulse += dt;
      draw(); raf = requestAnimationFrame(frame);
    }
    ranges.forEach(r => r.addEventListener("input", update));
    stainBtns.forEach(b => b.addEventListener("click", () => {
      stained = b.dataset.stain === "on";
      stainBtns.forEach(t => t.setAttribute("aria-pressed", String(t === b)));
      update();
    }));
    checkpointBtns.forEach(b => b.addEventListener("click", () => {
      checkpoint = b.dataset.checkpoint;
      checkpointBtns.forEach(t => t.setAttribute("aria-pressed", String(t === b)));
      update();
    }));
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit(); raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r => r.removeEventListener("input", update));
    };
  }

  /* ============================================================
     Cell labs — batch 2 (c9_cell): osmosis ·
     organelle explorer. One shared cellLab(mode, body).
     ============================================================ */
  /* Photosynthesis has one canonical model in lifeLab (batch 15); the old
     unregistered Cell alias was retired when §2.6 became plant-cell structure. */
  function cellLab(mode, body, options) {
    const opts = options || {};
    const orgStart = Math.max(0, Math.min(4, Number.isFinite(+opts.value) ? +opts.value : 0));
    const hint = {
      osmosis: BI("Solute outside decides which way water crosses the membrane.",
                  "बाहरी विलेय-सांद्रता तय करती है कि जल झिल्ली से किस ओर जाएगा।"),
      cell: BI("Pick an organelle — see where it lives and what it does.",
               "अंगक चुनें — कहाँ है और क्या करता है, देखें।"),
      organelles: BI("Nucleus commands; ER and Golgi ship; lysosome cleans up.",
                     "केंद्रक चलाता; ER व Golgi भेजते; लाइसोसोम साफ़ करता।"),
      prokaryote: BI("A nucleoid or a membrane-bound nucleus separates two cell plans.",
                     "न्यूक्लियॉइड या झिल्ली-बद्ध केन्द्रक — कोशिका संगठन की दो योजनाएँ।"),
      wall: BI("Wall holds the shape; the vacuole holds the water.",
               "भित्ति आकार रखती है; रिक्तिका जल रखती है।"),
      discovery: BI("Trace the evidence from Hooke's cork cells to living cells.",
                    "हुक की कोर्क कोशिकाओं से जीवित कोशिकाओं तक प्रमाणों का क्रम देखें।"),
      theory: BI("Trace Schleiden, Schwann and Virchow — the three statements of cell theory.",
                 "श्लीडन, श्वान और विर्चो — कोशिका सिद्धांत के तीनों कथनों का क्रम देखें।"),
      biomolecules: BI("Carbs fuel, proteins build, lipids store, nucleic acids code.",
                       "कार्ब ऊर्जा, प्रोटीन निर्माण, लिपिड भंडार, न्यूक्लिक अनुक्रम।")
    }[mode];
    const cap = {
      osmosis: BI("Selectively permeable membrane · water moves by osmosis", "चयनात्मक पारगम्य झिल्ली · जल परासरण से चलता है"),
      cell: BI("Plant and animal cells · select a structure to inspect", "पादप व जन्तु कोशिकाएँ · किसी संरचना को चुनकर देखें"),
      organelles: BI("Cell organelles · structure supports specialised work", "कोशिकांग · संरचना विशिष्ट कार्यों का आधार है"),
      prokaryote: BI("Nucleoid versus membrane-bound nucleus · cell organisation", "न्यूक्लियॉइड बनाम झिल्ली-बद्ध केन्द्रक · कोशिका संगठन"),
      wall: BI("Cellulose wall and tonoplast-bound vacuole · support and turgor", "सेलूलोज़ भित्ति व रिक्तिका-झिल्ली · आधार और तनाव"),
      discovery: BI("Microscopy evidence · from dead cork walls to living cells", "सूक्ष्मदर्शी प्रमाण · मृत कोर्क भित्तियों से जीवित कोशिकाओं तक"),
      theory: BI("Cell theory · plants and animals are cellular; viruses are not cells", "कोशिका सिद्धांत · पादप व जन्तु कोशिकाओं से बने हैं; विषाणु कोशिका नहीं हैं"),
      biomolecules: BI("Biomolecules · energy, structure, catalysis and heredity", "जैव-अणु · ऊर्जा, संरचना, उत्प्रेरण और आनुवंशिकता")
    }[mode];
    let controls = "";
    if (mode === "discovery" || mode === "theory") controls =
      '<label class="sim-ctl"><span>' + BI("Year", "वर्ष") + '</span>' +
      '<input type="range" min="0" max="5" step="1" value="' + (mode === "theory" ? 3 : 0) + '"><output>1665</output></label>';
    if (mode === "biomolecules") controls =
      '<label class="sim-ctl"><span>' + BI("Molecule class", "अणु वर्ग") + '</span>' +
      '<input type="range" min="0" max="3" step="1" value="0"><output>Carbohydrates</output></label>';
    if (mode === "organelles") controls =
      '<label class="sim-ctl"><span>' + BI("Organelle", "अंगक") + '</span>' +
      '<input type="range" min="0" max="4" step="1" value="' + orgStart + '"><output>Nucleus</output></label>';
    if (mode === "prokaryote") controls =
      '<label class="sim-ctl"><span>' + BI("Cell kind", "कोशिका प्रकार") + '</span>' +
      '<input type="range" min="0" max="1" step="1" value="0"><output>Prokaryote</output></label>';
    if (mode === "wall") controls =
      '<label class="sim-ctl"><span>' + BI("Cell kind", "कोशिका प्रकार") + '</span>' +
      '<input type="range" min="0" max="1" step="1" value="0"><output>Plant</output></label>';
    if (mode === "osmosis") controls =
      '<label class="sim-ctl"><span>' + BI("Solute outside", "बाहरी विलेय") + '</span>' +
      '<input type="range" min="0" max="20" step="1" value="10"><output>10 %</output></label>' +
      '<div class="sim-seg" role="group" aria-label="Cell type · कोशिका प्रकार">' +
      '<button type="button" data-cell="a" aria-pressed="true">' + BI("Animal cell", "जन्तु कोशिका") + '</button>' +
      '<button type="button" data-cell="p" aria-pressed="false">' + BI("Plant cell", "पादप कोशिका") + '</button></div>';
    /* organelle buttons for the explorer */
    const ORG = [
      { id: "nucleus", en: "Nucleus", hi: "केंद्रक", a: 1, p: 1, x: 300, y: 150,
        fEn: "Control centre — holds the DNA", fHi: "नियंत्रण केंद्र — DNA यहीं रहता है" },
      { id: "membrane", en: "Cell membrane", hi: "कोशिका झिल्ली", a: 1, p: 1, x: 150, y: 250,
        fEn: "Gatekeeper — controls what enters and leaves", fHi: "द्वारपाल — आने-जाने पर नियंत्रण" },
      { id: "cytoplasm", en: "Cytoplasm", hi: "कोशिकाद्रव्य", a: 1, p: 1, x: 430, y: 300,
        fEn: "Jelly where most reactions happen", fHi: "जेली जहाँ अधिकांश अभिक्रियाएँ होती हैं" },
      { id: "mitochondria", en: "Mitochondria", hi: "माइटोकॉन्ड्रिया", a: 1, p: 1, x: 210, y: 300,
        fEn: "Powerhouse — releases energy from food", fHi: "ऊर्जा गृह — भोजन से ऊर्जा मुक्त करता है" },
      { id: "ribosome", en: "Ribosomes", hi: "राइबोसोम", a: 1, p: 1, x: 390, y: 200,
        fEn: "Protein factories", fHi: "प्रोटीन कारखाने" },
      { id: "vacuole", en: "Vacuole", hi: "रिक्तिका", a: 1, p: 1, x: 350, y: 260,
        fEn: "Storage sac for water and food", fHi: "जल-भोजन की भंडार थैली" },
      { id: "golgi", en: "Golgi body", hi: "गॉल्जीकाय", a: 1, p: 1, x: 250, y: 220,
        fEn: "Packs and ships proteins", fHi: "प्रोटीन पैक कर भेजता है" },
      { id: "wall", en: "Cell wall", hi: "कोशिका भित्ति", a: 0, p: 1, x: 480, y: 130,
        fEn: "Rigid outer support — plants only", fHi: "कठोर बाहरी सहारा — केवल पादप" },
      { id: "chloroplast", en: "Chloroplast", hi: "हरितलवक", a: 0, p: 1, x: 170, y: 160,
        fEn: "Traps light energy for photosynthesis", fHi: "प्रकाश ऊर्जा पकड़कर प्रकाश संश्लेषण करता है" }
    ];
    if (mode === "cell") controls =
      '<div class="sim-seg" role="group" aria-label="Cell type · कोशिका प्रकार">' +
      '<button type="button" data-cell="a" aria-pressed="true">' + BI("Animal", "जन्तु") + '</button>' +
      '<button type="button" data-cell="p" aria-pressed="false">' + BI("Plant", "पादप") + '</button></div>' +
      '<div class="sim-seg sim-orgs" role="group" aria-label="Organelles · अंगक"></div>';
    body.innerHTML =
      '<div class="sim-circuit"><canvas class="sim-canvas" role="img" aria-label="Cell simulation · कोशिका अनुकरण"></canvas></div>' +
      '<div class="sim-panel">' +
      '<p class="sim-hint">' + hint + '</p>' + controls +
      '<div class="sim-reads">' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-a"></span></div>' +
      '<div class="sim-read"><b>—</b><span class="sim-lab-b"></span></div></div>' +
      '<div class="sim-eq"></div><div class="sim-nature"></div>' +
      '<p class="sim-cap">' + cap + '</p>' +
      '</div>';

    const cv = body.querySelector(".sim-canvas"), ctx = cv.getContext("2d");
    const ranges = [...body.querySelectorAll('input[type="range"]')];
    const outs = ranges.map(r => r.nextElementSibling);
    const reads = body.querySelectorAll(".sim-read b");
    const labA = body.querySelector(".sim-lab-a"), labB = body.querySelector(".sim-lab-b");
    const eq = body.querySelector(".sim-eq"), chip = body.querySelector(".sim-nature");
    const orgBox = body.querySelector(".sim-orgs");
    const segs = [...body.querySelectorAll("[data-cell]")];
    const LW = 640, LH = 400;
    let scale = 1, raf = 0, last = performance.now();
    let ext = 10;
    let cellType = opts.cellType === "p" ? "p" : "a";
    let sel = ORG.find(o => o.id === opts.organelle && (cellType === "a" ? o.a : o.p)) || ORG[0];
    let vol = 1, pulse = 0;
    let flowDir = 0; /* -1 out, 0 balanced, +1 in */

    function stateOf(v, type) {
      if (type === "p") return v > 1.02 ? "Turgid" : v < 0.9 ? "Plasmolysed" : "Flaccid";
      return v > 1.3 ? "Swollen" : v < 0.85 ? "Shrivelled" : "Normal";
    }
    function buildOrgs() {
      if (!orgBox) return;
      orgBox.innerHTML = "";
      ORG.filter(o => (cellType === "a" ? o.a : o.p)).forEach(o => {
        const b = document.createElement("button");
        b.type = "button"; b.dataset.org = o.id;
        b.setAttribute("aria-pressed", String(o === sel));
        b.textContent = BI(o.en, o.hi);
        b.addEventListener("click", () => {
          sel = o;
          [...orgBox.children].forEach(c2 => c2.setAttribute("aria-pressed", String(c2 === b)));
          update();
        });
        orgBox.appendChild(b);
      });
      if (!ORG.some(o => o === sel && (cellType === "a" ? o.a : o.p))) {
        sel = ORG.find(o => (cellType === "a" ? o.a : o.p));
        if (orgBox.firstElementChild) orgBox.firstElementChild.setAttribute("aria-pressed", "true");
      }
    }
    function update() {
      if (mode === "discovery" || mode === "theory") {
        const WHO = ["Robert Hooke", "Antonie van Leeuwenhoek", "Robert Brown",
                     "Matthias Schleiden", "Theodor Schwann", "Rudolf Virchow"];
        const WHO_HI = ["रॉबर्ट हुक", "एंटोनी वैन ल्यूवेनहोक", "रॉबर्ट ब्राउन",
                        "मैथियास श्लीडन", "थियोडोर श्वान", "रुडोल्फ़ विर्चो"];
        const FOUND = ["box-like compartments in dead cork — named cells",
                       "living free-swimming cells in pond water",
                       "nucleus described in plant cells",
                       "all plants are made of cells",
                       "all animals are made of cells",
                       "every cell arises from a pre-existing cell"];
        const FOUND_HI = ["मृत कोर्क के बक्से-जैसे कक्ष — नाम दिया कोशिका",
                          "तालाब के जल में तैरती जीवित कोशिकाएँ",
                          "पादप कोशिकाओं में केन्द्रक का वर्णन",
                          "सभी पादप कोशिकाओं से बने हैं",
                          "सभी जन्तु कोशिकाओं से बने हैं",
                          "प्रत्येक कोशिका पूर्व-वर्ती कोशिका से बनती है"];
        const YEARS = ["1665", "1674", "1831", "1838", "1839", "1858"];
        const k = +ranges[0].value;
        outs[0].textContent = YEARS[k];
        reads[0].textContent = BI(WHO[k], WHO_HI[k]);
        reads[1].textContent = BI(FOUND[k], FOUND_HI[k]);
        labA.textContent = BI("Scientist", "वैज्ञानिक");
        labB.textContent = BI("Contribution", "योगदान");
        eq.textContent = YEARS[k] + " · " + BI(WHO[k], WHO_HI[k]);
        chip.textContent = k === 5 ? BI("cells are units of structure, function and heredity — omnis cellula-e-cellula",
                                        "कोशिका संरचना, कार्य व आनुवंशिकता की इकाई — ओम्निस सेल्युला-ए-सेल्युला")
          : (mode === "theory" && (k === 3 || k === 4)) ? BI("Schleiden + Schwann → plants and animals are cellular",
                                                            "श्लीडन + श्वान → पादप व जन्तु कोशिकाओं से बने हैं")
          : BI("observation → question → evidence", "अवलोकन → प्रश्न → प्रमाण");
        return;
      }
      if (mode === "biomolecules") {
        const CLS = ["Carbohydrates", "Proteins", "Lipids", "Nucleic acids"];
        const CLS_HI = ["कार्बोहाइड्रेट", "प्रोटीन", "लिपिड", "न्यूक्लिक अम्ल"];
        const MONO = ["monosaccharides (glucose)", "amino acids", "fatty acids + glycerol",
                      "nucleotides (A, T/U, G, C)"];
        const MONO_HI = ["मोनोसैकेराइड (ग्लूकोज़)", "अमीनो अम्ल", "वसा अम्ल + ग्लिसरॉल",
                         "न्यूक्लियोटाइड (A, T/U, G, C)"];
        const USE = ["instant energy — ATP fuel", "growth & repair — enzymes",
                     "long-term storage — membranes", "heredity — the code of life"];
        const USE_HI = ["तत्काल ऊर्जा — ATP ईंधन", "वृद्धि व मरम्मत — एंज़ाइम",
                        "दीर्घ भंडारण — झिल्लियाँ", "आनुवंशिकता — जीवन का कोड"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(CLS[k], CLS_HI[k]);
        reads[0].textContent = BI(MONO[k], MONO_HI[k]);
        reads[1].textContent = BI(USE[k], USE_HI[k]);
        labA.textContent = BI("Components / building block", "घटक / निर्माण खंड");
        labB.textContent = BI("Cell job", "कोशिका कार्य");
        eq.textContent = BI(CLS[k], CLS_HI[k]) + " → " + BI(MONO[k], MONO_HI[k]);
        chip.textContent = BI("4 classes run the whole cell",
                             "4 वर्ग पूरी कोशिका चलाते");
        return;
      }
      if (mode === "organelles") {
        const NAMES = ["Nucleus", "Chromosomes", "Endoplasmic reticulum", "Golgi apparatus", "Lysosome"];
        const NAMES_HI = ["केन्द्रक", "गुणसूत्र", "अंतर्द्रव्यी जालिका", "गॉल्जीकाय", "लाइसोसोम"];
        const FUNC = ["DNA control centre — growth & reproduction",
                      "DNA packs — carry genes",
                      "Membrane network — makes & moves proteins and lipids",
                      "Packs & labels — packages products",
                      "Recycling crew — digests waste"];
        const FUNC_HI = ["DNA नियंत्रण केंद्र — वृद्धि व जनन",
                         "DNA पैक — जीन ले जाते",
                         "झिल्ली जाल — प्रोटीन व लिपिड बनाता व भेजता है",
                         "पैक व लेबल — उत्पाद पैक करता",
                         "पुनर्चक्र दल — अपशिष्ट पचाता"];
        const WHERE = ["centre of cell", "inside nucleus", "near nucleus",
                       "near nucleus", "throughout cytoplasm"];
        const whereHI = ["कोशिका के केंद्र में", "केंद्रक के भीतर", "केंद्रक के पास",
                         "केंद्रक के पास", "कोशिकाद्रव्य में"];
        const k = +ranges[0].value;
        outs[0].textContent = BI(NAMES[k], NAMES_HI[k]);
        reads[0].textContent = BI(FUNC[k], FUNC_HI[k]);
        reads[1].textContent = BI(WHERE[k], whereHI[k]);
        labA.textContent = BI("Job", "कार्य");
        labB.textContent = BI("Where", "कहाँ");
        const ROLE = ["control", "heredity", "synthesis + transport", "packaging", "digestion"];
        const ROLE_HI = ["नियंत्रण", "आनुवंशिकता", "संश्लेषण + परिवहन", "पैकेजिंग", "पाचन"];
        eq.textContent = BI(NAMES[k], NAMES_HI[k]) + " · " + BI(ROLE[k], ROLE_HI[k]);
        chip.textContent = k === 0 ? BI("brain of the cell", "कोशिका का मस्तिष्क")
          : k === 1 ? BI("visible only when the cell divides", "केवल विभाजन पर दिखते")
          : k === 2 ? BI("rough ER has ribosomes — smooth ER makes lipids",
                         "खुरदरा ER में राइबोसोम — चिकना ER वसा बनाता")
          : k === 3 ? BI("dispatch centre of the cell", "कोशिका का प्रेषण केंद्र")
                    : BI("suicide bags — digest worn-out parts", "आत्मघाती थैले — पुराने अंग पचाते");
        return;
      }
      if (mode === "prokaryote") {
        const pro = +ranges[0].value === 0;
        outs[0].textContent = pro ? BI("Prokaryote", "प्रोकैरियोट") : BI("Eukaryote", "यूकैरियोट");
        reads[0].textContent = pro ? BI("no membrane-bound nucleus", "झिल्ली-बद्ध केंद्रक नहीं")
                                   : BI("true nucleus with membrane", "झिल्ली वाला असली केंद्र");
        reads[1].textContent = pro ? BI("bacteria · 1–10 µm · nucleoid + plasmids",
                                        "बैक्टीरिया · 1–10 µm · न्यूक्लियॉइड + प्लाज़्मिड")
                                   : BI("protists, fungi, plants, animals · organelles",
                                        "प्रोटिस्ट, कवक, पादप, जन्तु · झिल्ली-बद्ध अंगक");
        labA.textContent = BI("Nucleus", "केन्द्रक");
        labB.textContent = BI("Examples & organisation", "उदाहरण व संगठन");
        eq.textContent = pro ? BI("prokaryote = no nuclear membrane; nucleoid", "प्रोकैरियोट = केन्द्रक झिल्ली नहीं; न्यूक्लियॉइड")
                             : BI("eukaryote = membrane-bound nucleus + organelles", "यूकैरियोट = झिल्ली-बद्ध केन्द्रक + अंगक");
        chip.textContent = pro ? BI("bacteria & archaea — prokaryotic domains",
                                    "जीवाणु व आर्किया — प्रोकैरियोटिक समूह")
                               : BI("membrane-bound nucleus + specialised organelles",
                                    "झिल्ली-बद्ध केन्द्रक + विशिष्ट अंगक");
        return;
      }
      if (mode === "wall") {
        const plant = +ranges[0].value === 0;
        outs[0].textContent = plant ? BI("Plant", "पादप") : BI("Animal", "जन्तु");
        reads[0].textContent = plant ? BI("cellulose wall — rigid", "सेलूलोज़ भित्ति — कठोर")
                                     : BI("no wall — membrane only", "भित्ति नहीं — केवल झिल्ली");
        reads[1].textContent = plant ? BI("one large central vacuole", "एक बड़ी केंद्रीय रिक्तिका")
                                     : BI("small, temporary vacuoles", "छोटी, अस्थायी रिक्तिकाएँ");
        labA.textContent = BI("Cell wall", "कोशिका भित्ति");
        labB.textContent = BI("Vacuole", "रिक्तिका");
        eq.textContent = plant ? BI("wall: cellulose · vacuole: turgor pressure", "भित्ति: सेलूलोज़ · रिक्तिका: रिक्तिका-दाब")
                               : BI("flexible shape · vacuoles store food & waste", "लचीला आकार · रिक्तिकाएँ भोजन व अपशिष्ट रखती हैं");
        chip.textContent = plant ? BI("wall + turgor keep the plant upright",
                                      "भित्ति + तनाव पादप को सीधा रखते")
                                 : BI("animal cells bend and move instead",
                                      "जन्तु कोशिकाएँ मुड़ती व चलती हैं");
        return;
      }
      if (mode === "osmosis") {
        ext = +ranges[0].value;
        outs[0].textContent = ext + " %";
        const target = Math.max(0.55, Math.min(1.6, 1 + (12 - ext) * 0.05));
        vol += (target - vol) * 0.12;
        flowDir = ext < 12 ? 1 : ext > 12 ? -1 : 0;
        reads[0].textContent = flowDir > 0 ? BI("→ into cell", "→ कोशिका में")
          : flowDir < 0 ? BI("← out of cell", "← बाहर") : BI("balanced", "संतुलित");
        reads[1].textContent = Math.round(vol * 100) + "%";
        labA.textContent = BI("Water flow", "जल प्रवाह");
        labB.textContent = cellType === "p" ? BI("Vacuole volume (model)", "रिक्तिका आयतन (प्रतिरूप)")
                                             : BI("Cell volume (model)", "कोशिका आयतन (प्रतिरूप)");
        eq.textContent = BI("water → higher solute side", "जल → अधिक विलेय-सांद्रता वाली ओर");
        const st = stateOf(vol, cellType);
        chip.textContent = BI(st, { Turgid: "उभरा-युक्त", Plasmolysed: "जीवद्रव्य-संकुचित", Flaccid: "शिथिल",
          Swollen: "सूजी हुई", Shrivelled: "सिकुड़ी हुई", Normal: "सामान्य" }[st] || st);
      } else {
        reads[0].textContent = BI(sel.en, sel.hi);
        reads[1].textContent = cellType === "p" ? BI("Plant cell", "पादप कोशिका") : BI("Animal cell", "जन्तु कोशिका");
        labA.textContent = BI("Organelle", "अंगक");
        labB.textContent = BI("Cell type", "कोशिका प्रकार");
        eq.textContent = BI(sel.fEn, sel.fHi);
        chip.textContent = (cellType === "p" ? (sel.p ? BI("present in plant cell", "पादप कोशिका में")
                                                       : BI("absent", "अनुपस्थित"))
                                             : (sel.a ? BI("present in animal cell", "जन्तु कोशिका में")
                                                      : BI("absent", "अनुपस्थित")));
      }
    }
    function drawCell(cx2, cy2, w, h, plant, v) {
      const c = ctx;
      if (plant) {
        c.strokeStyle = "#8fb7a0"; c.lineWidth = 6;
        c.strokeRect(cx2 - w / 2, cy2 - h / 2, w, h);
        c.strokeStyle = "#4fd1a5"; c.lineWidth = 2.5;
        c.strokeRect(cx2 - w / 2 + 5, cy2 - h / 2 + 5, w - 10, h - 10);
      } else {
        c.strokeStyle = "#7fd0ef"; c.lineWidth = 3;
        c.beginPath(); c.ellipse(cx2, cy2, (w / 2) * Math.min(1.15, v), (h / 2) * Math.min(1.15, v), 0, 0, Math.PI * 2); c.stroke();
      }
      /* vacuole grows with volume */
      c.fillStyle = "rgba(120,190,255,.18)";
      c.beginPath();
      if (plant) c.ellipse(cx2, cy2, w * 0.3 * v, h * 0.32 * v, 0, 0, Math.PI * 2);
      else c.ellipse(cx2 + 20, cy2 + 15, w * 0.16 * v, h * 0.14 * v, 0, 0, Math.PI * 2);
      c.fill();
      /* nucleus */
      c.fillStyle = "#1c3f5e"; c.strokeStyle = "#ffd166"; c.lineWidth = 2;
      c.beginPath(); c.arc(cx2 - 30, cy2 - 40, 26, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = "#ffd166"; c.beginPath(); c.arc(cx2 - 30, cy2 - 40, 9, 0, Math.PI * 2); c.fill();
      /* mitochondria */
      c.strokeStyle = "#ff8a5c"; c.lineWidth = 3;
      [[-60, 55], [55, -60]].forEach(m2 => {
        c.beginPath(); c.ellipse(cx2 + m2[0], cy2 + m2[1], 22, 10, 0.5, 0, Math.PI * 2); c.stroke();
      });
      if (plant) {
        c.fillStyle = "#4fd1a5";
        [[-70, -55], [70, 45], [60, -50], [-75, 40]].forEach(ch2 => {
          c.beginPath(); c.ellipse(cx2 + ch2[0], cy2 + ch2[1], 13, 7, 0.6, 0, Math.PI * 2); c.fill();
        });
      }
    }
    function draw() {
      const c = ctx;
      c.clearRect(0, 0, LW, LH);
      sceneBG(c, LW, LH);
      if (mode === "discovery" || mode === "theory") {
        const WHO = ["Hooke", "Leeuwenhoek", "Brown", "Schleiden", "Schwann", "Virchow"];
        const WHO_HI = ["हुक", "ल्यूवेनहॉक", "ब्राउन", "श्लीडेन", "श्वान", "विर्चो"];
        const YEARS = ["1665", "1674", "1831", "1838", "1839", "1858"];
        const k = +ranges[0].value;
        c.strokeStyle = "#41607c"; c.lineWidth = 4;
        c.beginPath(); c.moveTo(60, 210); c.lineTo(580, 210); c.stroke();
        for (let n = 0; n < 6; n++) {
          const x2 = 60 + n * 104;
          c.fillStyle = n === k ? "#ffd166" : "#5b7893";
          c.beginPath(); c.arc(x2, 210, n === k ? 14 : 9, 0, Math.PI * 2); c.fill();
          c.fillStyle = n === k ? "#ffd166" : "#9fc3dd";
          c.font = "700 13px Arial,'Noto Sans Devanagari Embedded',sans-serif"; c.textAlign = "center";
          c.fillText(YEARS[n], x2, 180);
          c.fillStyle = "#5b7893"; c.font = "600 11px Arial,'Noto Sans Devanagari Embedded',sans-serif";
          c.fillText(BI(WHO[n], WHO_HI[n]), x2, 250);
        }
        c.strokeStyle = "#7fd0ef"; c.lineWidth = 5;
        c.beginPath(); c.moveTo(300, 120); c.lineTo(340, 60); c.stroke();
        c.beginPath(); c.arc(300, 130, 26, Math.PI, 0); c.stroke();
        c.fillStyle = "#4fd1a5";
        c.beginPath(); c.arc(300, 165, 8, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,'Noto Sans Devanagari Embedded',sans-serif";
        c.fillText(mode === "theory" ? BI("cell theory timeline", "कोशिका सिद्धांत समयरेखा")
                                     : BI("cell discovery timeline", "कोशिका की खोज समयरेखा"), 320, 330);
        return;
      }
      if (mode === "biomolecules") {
        const CLS = ["Carbs", "Proteins", "Lipids", "Nucleic acids"];
        const CLS_HI = ["कार्बोहाइड्रेट", "प्रोटीन", "लिपिड", "न्यूक्लिक अम्ल"];
        const SHAPES = ["hexagon chain", "folded chain", "bilayer", "double helix"];
        const SHAPES_HI = ["षट्कोण शृंखला", "मुड़ी शृंखला", "द्विपरत", "द्विकुंडलिनी"];
        const k = +ranges[0].value;
        c.textAlign = "center";
        if (k === 0) {
          for (let n = 0; n < 3; n++) {
            const x2 = 210 + n * 110;
            c.strokeStyle = "#ffd166"; c.lineWidth = 4;
            c.beginPath();
            for (let a = 0; a < 6; a++) {
              const a1 = (Math.PI / 3) * a - Math.PI / 6;
              const px = x2 + Math.cos(a1) * 34, py = 210 + Math.sin(a1) * 34;
              a ? c.lineTo(px, py) : c.moveTo(px, py);
            }
            c.closePath(); c.stroke();
            if (n < 2) {
              c.strokeStyle = "#9fc3dd";
              c.beginPath(); c.moveTo(x2 + 36, 210); c.lineTo(x2 + 74, 210); c.stroke();
            }
          }
        } else if (k === 1) {
          c.strokeStyle = "#7fd0ef"; c.lineWidth = 6;
          c.beginPath();
          for (let t = 0; t <= 60; t++) {
            const a2 = t / 60 * Math.PI * 4;
            const r2 = 40 + 30 * Math.sin(a2 * 3);
            const px = 320 + Math.cos(a2) * r2, py = 210 + Math.sin(a2) * r2 * 0.7;
            t ? c.lineTo(px, py) : c.moveTo(px, py);
          }
          c.stroke();
        } else if (k === 2) {
          for (let n = 0; n < 8; n++) {
            const x2 = 130 + n * 54;
            c.fillStyle = "#ffd166";
            c.beginPath(); c.arc(x2, 175, 9, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.arc(x2, 245, 9, 0, Math.PI * 2); c.fill();
            c.strokeStyle = "#9fc3dd"; c.lineWidth = 3;
            c.beginPath(); c.moveTo(x2, 184); c.lineTo(x2, 210); c.stroke();
            c.beginPath(); c.moveTo(x2, 236); c.lineTo(x2, 210); c.stroke();
          }
        } else {
          c.strokeStyle = "#4fd1a5"; c.lineWidth = 5;
          c.beginPath();
          for (let t = 0; t <= 80; t++) {
            const y2 = 100 + t * 2.8;
            const px = 320 + Math.sin(t / 80 * Math.PI * 4) * 60;
            t ? c.lineTo(px, y2) : c.moveTo(px, y2);
          }
          c.stroke();
          c.strokeStyle = "#ffd166"; c.lineWidth = 5;
          c.beginPath();
          for (let t = 0; t <= 80; t++) {
            const y2 = 100 + t * 2.8;
            const px = 320 - Math.sin(t / 80 * Math.PI * 4) * 60;
            t ? c.lineTo(px, y2) : c.moveTo(px, y2);
          }
          c.stroke();
        }
        c.fillStyle = "#9fc3dd"; c.font = "700 18px Arial,'Noto Sans Devanagari Embedded',sans-serif";
        c.fillText(BI(CLS[k], CLS_HI[k]), 320, 330);
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,'Noto Sans Devanagari Embedded',sans-serif";
        c.fillText(BI(SHAPES[k], SHAPES_HI[k]), 320, 356);
        return;
      }
      if (mode === "organelles") {
        const k = +ranges[0].value;
        /* cell outline */
        c.strokeStyle = "#41607c"; c.lineWidth = 4;
        c.beginPath(); c.ellipse(320, 220, 240, 150, 0, 0, Math.PI * 2); c.stroke();
        c.fillStyle = "rgba(79,209,165,.08)";
        c.beginPath(); c.ellipse(320, 220, 240, 150, 0, 0, Math.PI * 2); c.fill();
        c.textAlign = "center";
        const HL = "#ffd166";
        if (k === 0) {
          /* nucleus */
          c.fillStyle = "rgba(255,209,102,.25)"; c.strokeStyle = HL; c.lineWidth = 4;
          c.beginPath(); c.arc(320, 220, 70, 0, Math.PI * 2); c.fill(); c.stroke();
          c.fillStyle = "#7fd0ef"; c.beginPath(); c.arc(340, 205, 14, 0, Math.PI * 2); c.fill();
          c.fillStyle = HL; c.font = "700 14px Arial,'Noto Sans Devanagari Embedded',sans-serif";
          c.fillText(BI("nucleus · nucleolus", "केन्द्रक · केन्द्रिका"), 320, 315);
        } else if (k === 1) {
          /* chromosomes inside nucleus */
          c.strokeStyle = "rgba(159,195,221,.5)"; c.lineWidth = 3;
          c.beginPath(); c.arc(320, 220, 70, 0, Math.PI * 2); c.stroke();
          c.strokeStyle = HL; c.lineWidth = 6;
          [[295, 195], [345, 195], [295, 250], [345, 250]].forEach(pt => {
            c.beginPath(); c.moveTo(pt[0] - 14, pt[1] - 16); c.lineTo(pt[0] + 14, pt[1] + 16); c.stroke();
            c.beginPath(); c.moveTo(pt[0] + 14, pt[1] - 16); c.lineTo(pt[0] - 14, pt[1] + 16); c.stroke();
          });
          c.fillStyle = HL; c.font = "700 13px Arial,'Noto Sans Devanagari Embedded',sans-serif";
          c.fillText(BI("duplicated chromosomes · DNA + proteins", "प्रतिकृत गुणसूत्र · DNA + प्रोटीन"), 320, 130);
        } else if (k === 2) {
          /* ER folded near nucleus */
          c.strokeStyle = HL; c.lineWidth = 4;
          for (let r2 = 0; r2 < 4; r2++) {
            c.beginPath();
            c.arc(320, 220, 90 + r2 * 16, Math.PI * 0.2, Math.PI * 1.4);
            c.stroke();
          }
          c.fillStyle = "#ef5350";
          for (let d2 = 0; d2 < 10; d2++) {
            const a2 = Math.PI * 0.3 + d2 * 0.12;
            c.beginPath();
            c.arc(320 + Math.cos(a2) * 106, 220 + Math.sin(a2) * 106, 4, 0, Math.PI * 2);
            c.fill();
          }
          c.fillStyle = HL; c.font = "700 13px Arial,'Noto Sans Devanagari Embedded',sans-serif";
          c.fillText(BI("ER · dots = ribosomes", "अंतर्द्रव्यी जालिका · बिंदु = राइबोसोम"), 320, 80);
        } else if (k === 3) {
          /* Golgi stacks */
          for (let st = 0; st < 5; st++) {
            c.strokeStyle = HL; c.lineWidth = 5;
            c.beginPath();
            c.moveTo(250, 190 + st * 16);
            c.quadraticCurveTo(320, 178 + st * 16, 390, 190 + st * 16);
            c.stroke();
          }
          c.fillStyle = "#ef5350";
          [[420, 190], [435, 215], [415, 240]].forEach(v => {
            c.beginPath(); c.arc(v[0], v[1], 8, 0, Math.PI * 2); c.fill();
          });
          c.fillStyle = HL; c.font = "700 13px Arial,'Noto Sans Devanagari Embedded',sans-serif";
          c.fillText(BI("Golgi stacks → vesicles ship out", "गॉल्जी ढेर → पुटिकाएँ पदार्थ ले जाती हैं"), 320, 150);
        } else {
          /* lysosomes */
          c.fillStyle = "rgba(239,83,80,.3)"; c.strokeStyle = HL; c.lineWidth = 3;
          [[260, 190], [360, 180], [300, 260], [380, 255]].forEach(v => {
            c.beginPath(); c.arc(v[0], v[1], 26, 0, Math.PI * 2); c.fill(); c.stroke();
          });
          c.fillStyle = HL; c.font = "700 13px Arial,'Noto Sans Devanagari Embedded',sans-serif";
          c.fillText(BI("lysosomes — digestive enzymes inside", "लाइसोसोम — भीतर पाचक एंज़ाइम"), 320, 120);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,'Noto Sans Devanagari Embedded',sans-serif";
        c.fillText(BI("background = cytoplasm", "पृष्ठभूमि = कोशिकाद्रव्य"), 320, 395);
        return;
      }
      if (mode === "prokaryote") {
        const pro = +ranges[0].value === 0;
        if (pro) {
          /* bacterium */
          c.strokeStyle = "#4fd1a5"; c.lineWidth = 5;
          c.beginPath(); c.ellipse(320, 220, 180, 90, 0, 0, Math.PI * 2); c.stroke();
          c.fillStyle = "rgba(79,209,165,.12)";
          c.beginPath(); c.ellipse(320, 220, 180, 90, 0, 0, Math.PI * 2); c.fill();
          /* nucleoid (naked DNA squiggle) */
          c.strokeStyle = "#ffd166"; c.lineWidth = 3;
          c.beginPath();
          for (let x2 = 240; x2 <= 400; x2 += 8) {
            const y2 = 220 + Math.sin((x2 - 240) / 18) * 24;
            if (x2 === 240) c.moveTo(x2, y2); else c.lineTo(x2, y2);
          }
          c.stroke();
          /* ribosomes dots */
          c.fillStyle = "#ef5350";
          for (let d2 = 0; d2 < 14; d2++) {
            const x2 = 200 + (d2 * 37) % 240, y2 = 165 + (d2 * 53) % 110;
            c.beginPath(); c.arc(x2, y2, 4, 0, Math.PI * 2); c.fill();
          }
          /* plasmid */
          c.strokeStyle = "#7fd0ef"; c.lineWidth = 3;
          c.beginPath(); c.arc(430, 260, 16, 0, Math.PI * 2); c.stroke();
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,'Noto Sans Devanagari Embedded',sans-serif"; c.textAlign = "center";
          c.fillText(BI("nucleoid — no nuclear membrane", "न्यूक्लियॉइड — केन्द्रक झिल्ली नहीं"), 320, 130);
          c.fillStyle = "#7fd0ef"; c.fillText(BI("plasmid", "प्लाज़्मिड"), 430, 300);
          c.fillStyle = "#ef5350"; c.fillText(BI("ribosomes", "राइबोसोम"), 210, 320);
        } else {
          /* eukaryotic cell with compartments */
          c.strokeStyle = "#7fd0ef"; c.lineWidth = 5;
          c.beginPath(); c.ellipse(320, 220, 190, 130, 0, 0, Math.PI * 2); c.stroke();
          c.fillStyle = "rgba(127,208,239,.1)";
          c.beginPath(); c.ellipse(320, 220, 190, 130, 0, 0, Math.PI * 2); c.fill();
          /* nucleus */
          c.fillStyle = "rgba(255,209,102,.3)"; c.strokeStyle = "#ffd166"; c.lineWidth = 4;
          c.beginPath(); c.arc(300, 210, 55, 0, Math.PI * 2); c.fill(); c.stroke();
          /* mitochondria */
          c.fillStyle = "rgba(239,83,80,.5)";
          c.beginPath(); c.ellipse(400, 280, 34, 16, 0.5, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.ellipse(230, 300, 30, 14, -0.4, 0, Math.PI * 2); c.fill();
          /* ER */
          c.strokeStyle = "#4fd1a5"; c.lineWidth = 3;
          for (let r2 = 0; r2 < 3; r2++) {
            c.beginPath(); c.arc(380, 170, 24 + r2 * 9, 0.3, 2.6); c.stroke();
          }
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,'Noto Sans Devanagari Embedded',sans-serif"; c.textAlign = "center";
          c.fillText(BI("membrane-bound nucleus + organelles", "झिल्ली-बद्ध केन्द्रक + अंगक"), 320, 120);
          c.fillStyle = "#ffd166"; c.fillText(BI("nucleus", "केन्द्रक"), 300, 215);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,'Noto Sans Devanagari Embedded',sans-serif";
        c.fillText(pro ? BI("prokaryote — nucleoid, no nuclear membrane", "प्रोकैरियोट — न्यूक्लियॉइड, केन्द्रक झिल्ली नहीं")
                       : BI("eukaryote — membrane-bound nucleus + organelles", "यूकैरियोट — झिल्ली-बद्ध केन्द्रक व अंगक"), 320, 385);
        return;
      }
      if (mode === "wall") {
        const plant = +ranges[0].value === 0;
        if (plant) {
          /* rigid rectangle wall + big vacuole */
          c.strokeStyle = "#43a047"; c.lineWidth = 8;
          c.strokeRect(160, 100, 320, 240);
          c.strokeStyle = "#81c784"; c.lineWidth = 3;
          c.strokeRect(172, 112, 296, 216);
          c.fillStyle = "rgba(127,208,239,.28)";
          c.fillRect(215, 145, 210, 155);
          c.strokeStyle = "#7fd0ef"; c.lineWidth = 3; c.strokeRect(215, 145, 210, 155);
          /* nucleus squeezed to side */
          c.fillStyle = "rgba(255,209,102,.4)"; c.strokeStyle = "#ffd166"; c.lineWidth = 3;
          c.beginPath(); c.arc(195, 300, 26, 0, Math.PI * 2); c.fill(); c.stroke();
          c.fillStyle = "#43a047"; c.font = "700 13px Arial,'Noto Sans Devanagari Embedded',sans-serif"; c.textAlign = "center";
          c.fillText(BI("cellulose wall", "सेलूलोज़ भित्ति"), 320, 90);
          c.fillStyle = "#7fd0ef"; c.fillText(BI("large central vacuole", "बड़ी केंद्रीय रिक्तिका"), 320, 228);
          c.fillStyle = "#ffd166"; c.fillText(BI("nucleus", "केन्द्रक"), 195, 345);
        } else {
          /* rounded animal cell, no wall, small vacuoles */
          c.strokeStyle = "#7fd0ef"; c.lineWidth = 5;
          c.beginPath(); c.ellipse(320, 220, 175, 125, 0, 0, Math.PI * 2); c.stroke();
          c.fillStyle = "rgba(127,208,239,.1)";
          c.beginPath(); c.ellipse(320, 220, 175, 125, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = "rgba(255,209,102,.35)"; c.strokeStyle = "#ffd166"; c.lineWidth = 3;
          c.beginPath(); c.arc(280, 200, 40, 0, Math.PI * 2); c.fill(); c.stroke();
          /* small vacuoles */
          c.fillStyle = "rgba(127,208,239,.5)";
          [[400, 170, 14], [420, 250, 10], [370, 300, 12]].forEach(v => {
            c.beginPath(); c.arc(v[0], v[1], v[2], 0, Math.PI * 2); c.fill();
          });
          c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,'Noto Sans Devanagari Embedded',sans-serif"; c.textAlign = "center";
          c.fillText(BI("no wall — flexible membrane", "भित्ति नहीं — लचीली झिल्ली"), 320, 95);
          c.fillStyle = "#7fd0ef"; c.fillText(BI("small vacuoles", "छोटी रिक्तिकाएँ"), 405, 335);
          c.fillStyle = "#ffd166"; c.fillText(BI("nucleus", "केन्द्रक"), 280, 205);
        }
        c.fillStyle = "#5b7893"; c.font = "600 12px Arial,'Noto Sans Devanagari Embedded',sans-serif";
        c.fillText(plant ? BI("plant cell — wall + vacuole", "पादप कोशिका — भित्ति + रिक्तिका")
                         : BI("animal cell — no wall", "जन्तु कोशिका — भित्ति नहीं"), 320, 385);
        return;
      }
      if (mode === "osmosis") {
        /* beaker */
        c.strokeStyle = "#41607c"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(90, 60); c.lineTo(90, 350); c.lineTo(400, 350); c.lineTo(400, 60); c.stroke();
        /* solution tint by concentration */
        c.fillStyle = "rgba(255,209,102," + (0.05 + ext * 0.02) + ")";
        c.fillRect(91, 120, 308, 229);
        c.fillStyle = "#9fc3dd"; c.font = "700 13px Arial,'Noto Sans Devanagari Embedded',sans-serif"; c.textAlign = "left";
        c.fillText(ext + "% " + BI("solute outside", "विलेय बाहर"), 96, 108);
        /* the cell, scaled by volume */
        const plant = cellType === "p";
        drawCell(245, 235, plant ? 200 : 175, plant ? 170 : 150, plant, vol);
        /* water arrows */
        c.strokeStyle = "#7fd0ef"; c.fillStyle = "#7fd0ef"; c.lineWidth = 2.5;
        const dir = ext < 12 ? 1 : ext > 12 ? -1 : 0;
        for (let i = -1; i <= 1; i++) {
          const y2 = 200 + i * 55, x2 = dir >= 0 ? 120 : 430;
          const dx = dir >= 0 ? 26 : -26;
          c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 + dx, y2); c.stroke();
          c.beginPath(); c.moveTo(x2 + dx, y2); c.lineTo(x2 + dx - (dir >= 0 ? 7 : -7), y2 - 5);
          c.lineTo(x2 + dx - (dir >= 0 ? 7 : -7), y2 + 5); c.closePath(); c.fill();
        }
        if (dir === 0) { c.textAlign = "center"; c.fillText(BI("equilibrium", "संतुलन"), 245, 375); }
        c.textAlign = "left"; c.fillStyle = "#9fc3dd";
        c.fillText(BI("inside cell", "कोशिका के भीतर"), 420, 78);
        c.fillText("≈12% " + BI("solute", "विलेय"), 420, 98);
      } else {
        /* organelle explorer: draw selected cell, highlight selection */
        const plant = cellType === "p";
        if (plant) {
          c.save(); c.strokeStyle = "rgba(143,183,160,.6)"; c.lineWidth = 8;
          c.shadowColor = "#4fd1a5"; c.shadowBlur = 10;
          c.strokeRect(60, 50, 520, 300); c.shadowBlur = 0;
          neon(c, () => c.rect(70, 60, 500, 280), "#4fd1a5", 3);
          c.restore();
          c.fillStyle = "rgba(120,190,255,.14)";
          c.fillRect(200, 120, 260, 170);
        } else {
          neon(c, () => c.ellipse(320, 200, 250, 155, 0, 0, Math.PI * 2), "#7fd0ef", 3.5);
          /* Animal cells have small vacuoles, not the large central plant
             vacuole. Keep the vesicle inside the selection ring below. */
          c.fillStyle = "rgba(120,190,255,.14)"; c.strokeStyle = "rgba(127,208,239,.45)"; c.lineWidth = 1.5;
          c.beginPath(); c.ellipse(360, 250, 34, 22, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        }
        /* nucleus — shaded sphere + glowing nucleolus */
        orb(c, 300, 150, 46, "#1c3f5e");
        c.strokeStyle = "#ffd166"; c.lineWidth = 2.5;
        c.beginPath(); c.arc(300, 150, 46, 0, Math.PI * 2); c.stroke();
        orb(c, 300, 150, 15, "#ffd166");
        /* mitochondria — neon capsules */
        neon(c, () => { [[210, 300], [500, 200]].forEach(m2 => {
          c.moveTo(m2[0] + 34, m2[1]);
          c.ellipse(m2[0], m2[1], 34, 15, 0.5, 0, Math.PI * 2);
        }); }, "#ff8a5c", 3.5);
        /* golgi stacks — neon purple arcs */
        for (let i = 0; i < 4; i++) {
          const gi = i;
          neon(c, () => c.arc(250, 220, 26 + gi * 7, 0.4, 2.2), "#c792ea", 3);
        }
        /* ribosome dots — glowing granules */
        [[390, 200], [410, 225], [370, 235], [430, 190], [220, 260], [450, 300], [160, 220]].forEach(r2 => {
          orb(c, r2[0], r2[1], 5, "#ffd166");
        });
        if (plant) {
          [[170, 160], [470, 300], [450, 130], [150, 300]].forEach(ch2 => {
            orb(c, ch2[0], ch2[1], 12, "#4fd1a5");
            c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1.5;
            c.beginPath(); c.ellipse(ch2[0], ch2[1], 20, 11, 0.6, 0, Math.PI * 2); c.stroke();
          });
        }
        /* selection ring on the chosen structure; boundary points sit on the
           actual membrane/wall rather than floating inside the cytoplasm. */
        const ox = sel.id === "membrane" ? 72
          : sel.id === "wall" ? 62 : sel.id === "vacuole" ? (plant ? 330 : 360) : sel.x;
        const oy = sel.id === "membrane" ? (plant ? 240 : 200)
          : sel.id === "wall" ? 200 : sel.id === "vacuole" ? (plant ? 205 : 250) : sel.y;
        c.strokeStyle = "#ffffff"; c.lineWidth = 2.5;
        c.setLineDash([6, 5]);
        c.beginPath(); c.arc(ox, oy, 40 + Math.sin(pulse * 4) * 4, 0, Math.PI * 2); c.stroke();
        c.setLineDash([]);
        c.fillStyle = "#ffffff"; c.font = "700 14px Arial,'Noto Sans Devanagari Embedded',sans-serif"; c.textAlign = "center";
        const selectedLabel = BI(sel.en, sel.hi), labelHalf = c.measureText(selectedLabel).width / 2;
        c.fillText(selectedLabel, Math.max(labelHalf + 12, Math.min(LW - labelHalf - 12, ox)), Math.max(24, oy - 52));
        c.textAlign = "left"; c.fillStyle = "#5b7893"; c.font = "600 12px Arial,'Noto Sans Devanagari Embedded',sans-serif";
        c.fillText(BI("click a name in the panel", "पैनल में नाम पर क्लिक करें"), 16, 385);
      }
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = cv.parentElement.clientWidth, bh = cv.parentElement.clientHeight;
      if (bw > 0 && bh > 0) {
        scale = Math.min(bw / LW, bh / LH);
        cv.style.width = (LW * scale) + "px"; cv.style.height = (LH * scale) + "px";
        cv.width = Math.round(LW * scale * dpr); cv.height = Math.round(LH * scale * dpr);
        ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
        draw();
      }
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      pulse += dt;
      if (mode === "osmosis") update();
      draw();
      raf = requestAnimationFrame(frame);
    }
    ranges.forEach(r => r.addEventListener("input", update));
    segs.forEach(s2 => s2.addEventListener("click", () => {
      cellType = s2.dataset.cell;
      segs.forEach(t2 => t2.setAttribute("aria-pressed", String(t2 === s2)));
      buildOrgs(); update();
    }));
    segs.forEach(s2 => s2.setAttribute("aria-pressed", String(s2.dataset.cell === cellType)));
    buildOrgs();
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement);
    update(); fit();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      ranges.forEach(r => r.removeEventListener("input", update));
    };
  }

  /* ============================ WebGL bench ============================== */
  function initBench(host) {
    if (typeof THREE === "undefined") return null;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch (e) { return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x0a1826, 1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = renderer.domElement;
    canvas.className = "sim-stage";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "3D circuit bench · 3D परिपथ मेज़");
    canvas.style.touchAction = "none";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(38, 1.6, 0.1, 60);
    const target = new THREE.Vector3(0, 0.45, -0.2);
    let yaw = 0.28, polar = 1.02, dist = 9.8;
    function placeCam() {
      cam.position.set(
        target.x + dist * Math.sin(polar) * Math.sin(yaw),
        target.y + dist * Math.cos(polar),
        target.z + dist * Math.sin(polar) * Math.cos(yaw)
      );
      cam.lookAt(target);
    }
    placeCam();

    scene.add(new THREE.HemisphereLight(0xdfeaff, 0x18242f, 1.15));
    const key = new THREE.DirectionalLight(0xffffff, 2.7);
    key.position.set(5, 9, 4); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
    key.shadow.bias = -0.0005;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x9fc4ff, 0.65);
    fill.position.set(-6, 4, -5); scene.add(fill);

    const disposables = [];
    const mat = m => { disposables.push(m); return m; };
    const geo = g => { disposables.push(g); return g; };
    const std = (o) => mat(new THREE.MeshStandardMaterial(o));
    function mesh(g, m, x, y, z, shadow) {
      const o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      if (shadow) { o.castShadow = true; o.receiveShadow = true; }
      scene.add(o); return o;
    }

    /* bench */
    mesh(geo(new THREE.PlaneGeometry(26, 18)), std({ color: 0x16222f, roughness: 0.95 }), 0, 0, 0).rotation.x = -Math.PI / 2;

    /* battery: black can, copper caps, label ring */
    const bat = new THREE.Group();
    const bodyG = geo(new THREE.CylinderGeometry(0.5, 0.5, 2.0, 28)); bodyG.rotateX(Math.PI / 2);
    const body = new THREE.Mesh(bodyG, std({ color: 0x22262b, roughness: 0.6, metalness: 0.35 }));
    body.castShadow = true; bat.add(body);
    const capG1 = geo(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 28)); capG1.rotateX(Math.PI / 2);
    const capG2 = geo(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 24)); capG2.rotateX(Math.PI / 2);
    const nubG = geo(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 20)); nubG.rotateX(Math.PI / 2);
    const copper = std({ color: 0xb87333, roughness: 0.32, metalness: 0.9 });
    const c1 = new THREE.Mesh(capG1, copper); c1.position.z = 1.02; c1.castShadow = true; bat.add(c1);
    const c2 = new THREE.Mesh(capG2, copper); c2.position.z = -1.04; bat.add(c2);
    const nub = new THREE.Mesh(nubG, copper); nub.position.z = 1.12; nub.castShadow = true; bat.add(nub);
    const labelCv = document.createElement("canvas"); labelCv.width = 512; labelCv.height = 128;
    const lc = labelCv.getContext("2d");
    lc.fillStyle = "#e8e2d0"; lc.fillRect(0, 0, 512, 128);
    lc.fillStyle = "#1a1a1a"; lc.font = "bold 54px Arial,sans-serif"; lc.textAlign = "center";
    lc.fillText("DC SUPPLY  0–12 V", 256, 78);
    const labelTex = mat(new THREE.CanvasTexture(labelCv));
    if (THREE.SRGBColorSpace) labelTex.colorSpace = THREE.SRGBColorSpace;
    const ringG = geo(new THREE.CylinderGeometry(0.51, 0.51, 1.1, 28, 1, true)); ringG.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(ringG, std({ map: labelTex, roughness: 0.7 }));
    bat.add(ring);
    bat.position.set(-3.2, 0.5, 0); scene.add(bat);

    /* panel meter: housing, cream dial, static scale, sprung needle, glass */
    const BAND = ["#0a0a0a", "#7a4a1e", "#c62828", "#e8590c", "#f4c20d", "#2e7d32", "#1565c0", "#6a1b9a", "#9e9e9e", "#f5f5f5"];
    const GOLD = "#d4af37";
    function dialTexture(unit, max, step) {
      const c = document.createElement("canvas"); c.width = 1024; c.height = 640;
      const g = c.getContext("2d");
      g.fillStyle = "#f2ead6"; g.fillRect(0, 0, 1024, 640);
      g.strokeStyle = "#b9ad8f"; g.lineWidth = 10; g.strokeRect(5, 5, 1014, 630);
      const px = 512, py = 548, R0 = 390, a = t => (-90 - 58 + t * 116) * Math.PI / 180;
      const pt = (t, r) => [px + Math.cos(a(t)) * r, py + Math.sin(a(t)) * r];
      /* red zone at the top of the scale */
      g.strokeStyle = "#c62828"; g.lineWidth = 16;
      g.beginPath(); g.arc(px, py, R0, a(0.85), a(1)); g.stroke();
      g.strokeStyle = "#1a1a1a"; g.fillStyle = "#1a1a1a"; g.textAlign = "center";
      const majors = Math.round(max / step);
      for (let i = 0; i <= majors; i++) {
        const t = i / majors;
        const [x1, y1] = pt(t, R0), [x2, y2] = pt(t, R0 - 42);
        g.lineWidth = 7; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        const [nx, ny] = pt(t, R0 - 88);
        g.font = "bold 42px Arial,sans-serif"; g.fillText(String(i * step), nx, ny + 15);
        if (i < majors) {
          const [m1x, m1y] = pt(t + 0.5 / majors, R0), [m2x, m2y] = pt(t + 0.5 / majors, R0 - 22);
          g.lineWidth = 3; g.beginPath(); g.moveTo(m1x, m1y); g.lineTo(m2x, m2y); g.stroke();
        }
      }
      g.font = "bold 76px Georgia,serif"; g.fillText(unit, px, 452);
      g.font = "bold 30px Arial,sans-serif"; g.fillText("0–" + max + " " + unit, px, 500);
      g.font = "600 22px Arial,sans-serif"; g.fillStyle = "#6b644f"; g.fillText("ANVEXIA", px, 618);
      const t = new THREE.CanvasTexture(c);
      if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      disposables.push(t); return t;
    }
    function makeMeter(unit, max, step, x, z) {
      const grp = new THREE.Group();
      const house = new THREE.Mesh(
        geo(new THREE.BoxGeometry(1.7, 1.32, 0.56)),
        std({ color: 0x2b3947, roughness: 0.45, metalness: 0.55 })
      );
      house.position.y = 0.73; house.castShadow = true; house.receiveShadow = true; grp.add(house);
      const face = new THREE.Mesh(
        geo(new THREE.PlaneGeometry(1.5, 1.1)),
        std({ map: dialTexture(unit, max, step), roughness: 0.85 })
      );
      face.position.set(0, 0.78, 0.282); grp.add(face);
      const pivotY = 0.78 + (0.5 - 548 / 640) * 1.1;
      const needleGrp = new THREE.Group();
      needleGrp.position.set(0, pivotY, 0.30);
      const needle = new THREE.Mesh(
        geo(new THREE.BoxGeometry(0.026, 0.44, 0.01)),
        std({ color: 0xc62828, roughness: 0.5 })
      );
      needle.position.y = 0.21; needleGrp.add(needle);
      const tail = new THREE.Mesh(
        geo(new THREE.BoxGeometry(0.03, 0.09, 0.012)),
        std({ color: 0x333333, roughness: 0.6 })
      );
      tail.position.y = -0.045; needleGrp.add(tail);
      const hub = new THREE.Mesh(
        geo(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16)),
        std({ color: 0x3a3f45, metalness: 0.7, roughness: 0.35 })
      );
      hub.rotation.x = Math.PI / 2; needleGrp.add(hub);
      grp.add(needleGrp);
      const glass = new THREE.Mesh(
        geo(new THREE.PlaneGeometry(1.5, 1.1)),
        std({ color: 0xffffff, transparent: true, opacity: 0.07, roughness: 0.08, metalness: 0 })
      );
      glass.position.set(0, 0.78, 0.312); grp.add(glass);
      /* bezel screws */
      const screwG = geo(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12));
      const screwM = std({ color: 0xb9c2c9, metalness: 0.85, roughness: 0.3 });
      [[-0.76, 1.34], [0.76, 1.34], [-0.76, 0.14], [0.76, 0.14]].forEach(([sx, sy]) => {
        const s = new THREE.Mesh(screwG, screwM);
        s.rotation.x = Math.PI / 2; s.position.set(sx, sy, 0.29); grp.add(s);
      });
      /* binding posts */
      const postG = geo(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 14));
      const postM = std({ color: 0x8a939b, metalness: 0.8, roughness: 0.35 });
      [-0.5, 0.5].forEach(px2 => {
        const p = new THREE.Mesh(postG, postM);
        p.rotation.x = Math.PI / 2; p.position.set(px2, 0.14, 0.33); p.castShadow = true; grp.add(p);
      });
      grp.position.set(x, 0, z);
      scene.add(grp);
      const st = { needle: needleGrp, pos: 0, vel: 0, max };
      st.set = v => { st.target = Math.min(1, Math.max(0, v / max)); };
      st.target = st.pos;
      return st;
    }
    const amm = makeMeter("A", 6, 1, 0, 1.9);
    const volt = makeMeter("V", 12, 2, 0, -2.6);

    /* resistor with real4-band colour code */
    const res = new THREE.Group();
    const resBodyG = geo(new THREE.CylinderGeometry(0.26, 0.26, 1.5, 22)); resBodyG.rotateZ(Math.PI / 2);
    const resBody = new THREE.Mesh(resBodyG, std({ color: 0xcbb88f, roughness: 0.9 }));
    resBody.castShadow = true; res.add(resBody);
    const leadG = geo(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 10)); leadG.rotateZ(Math.PI / 2);
    const leadM = std({ color: 0xa8b0b7, metalness: 0.85, roughness: 0.35 });
    const l1 = new THREE.Mesh(leadG, leadM); l1.position.x = 1.05; l1.castShadow = true; res.add(l1);
    const l2 = new THREE.Mesh(leadG, leadM); l2.position.x = -1.05; res.add(l2);
    const bandG = geo(new THREE.CylinderGeometry(0.27, 0.27, 0.1, 22)); bandG.rotateZ(Math.PI / 2);
    const bandX = [-0.55, -0.35, -0.15, 0.5];
    const bandM = bandX.map(() => std({ color: 0x111111, roughness: 0.55 }));
    bandM.forEach((m, i) => {
      const b = new THREE.Mesh(bandG, m);
      b.position.x = bandX[i]; res.add(b);
    });
    res.position.set(0, 0.32, -1.8); scene.add(res);
    function setBands(r) {
      const d1 = r < 10 ? r : Math.floor(r / 10), d2 = r < 10 ? 0 : r % 10;
      bandM[0].color.set(BAND[d1]); bandM[1].color.set(BAND[d2]);
      bandM[2].color.set(BAND[0]); bandM[3].color.set(GOLD);
    }

    /* copper wiring: series loop + the voltmeter's parallel pair */
    function wire(pts, color, radius) {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
      const m = new THREE.Mesh(
        geo(new THREE.TubeGeometry(curve, 48, radius || 0.045, 7, false)),
        std({ color, roughness: 0.55 })
      );
      m.castShadow = true; scene.add(m); return m;
    }
    wire([[-3.2, 0.5, 1.1], [-3.2, 0.28, 1.95], [-0.5, 0.14, 2.30]], 0xb5342f);
    wire([[0.5, 0.14, 2.30], [3.25, 0.3, 1.95], [3.25, 0.3, -1.95], [1.05, 0.32, -1.8]], 0xb5342f);
    wire([[-1.05, 0.32, -1.8], [-3.25, 0.3, -1.95], [-3.2, 0.5, -1.1]], 0x1b1b1f);
    wire([[1.05, 0.32, -1.8], [0.7, 0.28, -2.05], [0.5, 0.14, -2.20]], 0xb5342f, 0.035);
    wire([[-1.05, 0.32, -1.8], [-0.7, 0.28, -2.05], [-0.5, 0.14, -2.20]], 0x1b1b1f, 0.035);

    /* charges travel the whole series loop (through the cell, inside the can) */
    const loop = new THREE.CatmullRomCurve3([
      [-3.2, 0.5, 1.1], [-3.2, 0.28, 1.95], [-0.5, 0.14, 2.30], [0.5, 0.14, 2.30],
      [3.25, 0.3, 1.95], [3.25, 0.3, -1.95], [1.05, 0.32, -1.8], [-1.05, 0.32, -1.8],
      [-3.25, 0.3, -1.95], [-3.2, 0.5, -1.1], [-3.2, 0.5, 0]
    ].map(p => new THREE.Vector3(p[0], p[1], p[2])), true, "catmullrom", 0.1);
    const chargeG = geo(new THREE.SphereGeometry(0.07, 10, 8));
    const chargeM = mat(new THREE.MeshBasicMaterial({ color: 0xffc14d }));
    const charges = [];
    for (let i = 0; i < 10; i++) {
      const s = new THREE.Mesh(chargeG, chargeM);
      scene.add(s); charges.push(s);
    }
    let travel = 0;

    /* drag to orbit, wheel to dolly — bounded so the bench stays framed */
    let drag = null;
    const onDown = e => { drag = { x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (err) {} };
    const onMove = e => {
      if (!drag) return;
      yaw = Math.max(-1.25, Math.min(1.25, yaw - (e.clientX - drag.x) * 0.006));
      polar = Math.max(0.5, Math.min(1.4, polar - (e.clientY - drag.y) * 0.005));
      drag = { x: e.clientX, y: e.clientY };
      placeCam();
    };
    const onUp = () => { drag = null; };
    const onWheel = e => {
      e.preventDefault();
      dist = Math.max(6.5, Math.min(14, dist + e.deltaY * 0.012));
      placeCam();
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    function resize() {
      const w = host.clientWidth, h = host.clientHeight;
      if (w < 2 || h < 2) return;
      renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      renderer.render(scene, cam);
    }
    resize();

    return {
      resize,
      set(v, r, i) {
        amm.set(i); volt.set(v); setBands(r);
      },
      tick(dt, i) {
        /* sprung needles: a real meter overshoots a touch, then settles */
        [amm, volt].forEach(m => {
          m.vel += ((m.target - m.pos) * 90 - m.vel * 9) * dt;
          m.pos += m.vel * dt;
          m.needle.rotation.z = (-58 + m.pos * 116) * Math.PI / 180;
        });
        travel = (travel + dt * (0.05 + i * 0.055)) % 1;
        for (let k = 0; k < charges.length; k++) {
          const p = loop.getPointAt((travel + k / charges.length) % 1);
          charges[k].position.copy(p);
        }
        renderer.render(scene, cam);
      },
      dispose() {
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerup", onUp);
        canvas.removeEventListener("pointercancel", onUp);
        canvas.removeEventListener("wheel", onWheel);
        disposables.forEach(d => { try { d.dispose(); } catch (e) {} });
        try { renderer.dispose(); } catch (e) {}
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      }
    };
  }

  return {
    has: id => !!LABS[id],
    label: id => (LABS[id] ? LABS[id].label() : ""),
    open, close
  };
})();
