/* ==========================================================================
   Chapter "Cell" models for EVCUT: plant cell, animal cell, bacterium.
   Look and labels follow the chapter plates (2.6 plant/animal, 2.9 plant,
   2.7 mitochondrion/chloroplast, 2.8 ER–Golgi–lysosome, 2.3 prokaryote).
   Part texts follow the chapter's own captions. Illustrative, not to scale.
   ========================================================================== */
EVCUT.books.cell = (() => {
  const TAU = Math.PI * 2;
  const wob = (x, y, z) => (Math.sin(x * 2.3 + y * 1.7 + 0.6) + Math.sin(y * 3.1 - z * 2.2 + 1.9) + Math.sin(z * 2.7 + x * 1.3 + 4.1)) / 3;

  /* ------------------------------ part texts ------------------------------ */
  const T = {
    wall: { en: "Cell wall", hi: "कोशिका भित्ति",
      d: ["The outermost layer of a plant cell, made of cellulose. It is non-living and freely permeable, and its rigidity gives the cell a fixed shape.",
          "पादप कोशिका की सबसे बाहरी परत, सेलूलोज़ से बनी। यह निर्जीव और सर्वपारगम्य है; इसकी दृढ़ता कोशिका को निश्चित आकार देती है।"],
      job: ["Support; resists the water pressure inside", "सहारा; भीतरी जल-दाब को सहना"] },
    plasmo: { en: "Plasmodesmata", hi: "प्लाज़्मोडेस्मेटा",
      d: ["Fine channels that pass through the cell wall and join the cytoplasm of neighbouring plant cells.",
          "कोशिका भित्ति के आर-पार जाने वाली महीन नलिकाएँ, जो पड़ोसी पादप कोशिकाओं के कोशिकाद्रव्य को जोड़ती हैं।"],
      job: ["Exchange between neighbouring cells", "पड़ोसी कोशिकाओं के बीच आदान-प्रदान"] },
    membrane: { en: "Cell membrane", hi: "कोशिका झिल्ली",
      d: ["A thin living boundary of lipids and proteins, about 7–10 nm thick. It is selectively permeable: some substances pass, others do not.",
          "लिपिड और प्रोटीन की पतली जीवित सीमा, लगभग 7–10 nm मोटी। यह चयनात्मक पारगम्य है: कुछ पदार्थ पार होते हैं, कुछ नहीं।"],
      job: ["Controls what enters and leaves the cell", "कोशिका में आने-जाने वाले पदार्थों पर नियंत्रण"] },
    cytoplasm: { en: "Cytoplasm", hi: "कोशिकाद्रव्य",
      d: ["The jelly-like material between the membrane and the nucleus. All the organelles lie in it.",
          "झिल्ली और केंद्रक के बीच का जेली-जैसा पदार्थ। सभी कोशिकांग इसी में स्थित रहते हैं।"],
      job: ["Holds the organelles; many reactions happen here", "कोशिकांगों को थामना; अनेक अभिक्रियाएँ यहीं होती हैं"] },
    vacuole: { en: "Central vacuole", hi: "केंद्रीय रिक्तिका",
      d: ["One large sac filled with cell sap. Its own membrane is called the tonoplast. A mature plant cell usually has a single big vacuole.",
          "कोशिका रस से भरी एक बड़ी थैली। इसकी अपनी झिल्ली टोनोप्लास्ट कहलाती है। परिपक्व पादप कोशिका में सामान्यतः एक ही बड़ी रिक्तिका होती है।"],
      job: ["Stores water and solutes; keeps the cell firm", "जल और विलेय का भंडार; कोशिका को तना हुआ रखना"] },
    vacuoleA: { en: "Small vacuoles", hi: "छोटी रिक्तिकाएँ",
      d: ["Animal cells have small, temporary vacuoles instead of one large central vacuole.",
          "जन्तु कोशिका में एक बड़ी केंद्रीय रिक्तिका के स्थान पर छोटी, अस्थायी रिक्तिकाएँ होती हैं।"],
      job: ["Hold food or waste for a short time", "भोजन या अपशिष्ट को थोड़े समय रखना"] },
    nucleus: { en: "Nucleus", hi: "केंद्रक",
      d: ["The control centre of the cell, described by Robert Brown in 1831. A porous double membrane, the nuclear envelope, surrounds it.",
          "कोशिका का नियंत्रण-केंद्र, जिसका वर्णन रॉबर्ट ब्राउन ने 1831 में किया। इसे छिद्रयुक्त दोहरी झिल्ली, केंद्रक आवरण, घेरती है।"],
      job: ["Directs cell activities; keeps the DNA", "कोशिकीय क्रियाओं का निर्देशन; DNA को रखना"] },
    pore: { en: "Nuclear pores", hi: "केंद्रक छिद्र", sub: "nucleus",
      d: ["Openings in the double nuclear membrane. Materials move between the nucleus and the cytoplasm through them.",
          "केंद्रक की दोहरी झिल्ली में बने छिद्र। इन्हीं से केंद्रक और कोशिकाद्रव्य के बीच पदार्थ आते-जाते हैं।"],
      job: ["Regulated exchange with the cytoplasm", "कोशिकाद्रव्य से नियंत्रित आदान-प्रदान"] },
    chromatin: { en: "Chromatin", hi: "क्रोमैटिन",
      d: ["Thread-like DNA and protein inside the nucleus. Before the cell divides it condenses into visible chromosomes.",
          "केंद्रक के भीतर DNA और प्रोटीन के महीन धागे। कोशिका विभाजन से पहले यह संघनित होकर दृश्य गुणसूत्र बनाता है।"],
      job: ["Carries hereditary information in genes", "जीनों में आनुवंशिक सूचना रखना"] },
    nucleolus: { en: "Nucleolus", hi: "केंद्रिका",
      d: ["A dense round body inside the nucleus, with no membrane of its own.",
          "केंद्रक के भीतर एक सघन गोल पिंड, जिसकी अपनी झिल्ली नहीं होती।"],
      job: ["Makes the subunits of ribosomes", "राइबोसोम की उपइकाइयाँ बनाना"] },
    rer: { en: "Rough ER", hi: "खुरदरी अंतर्द्रव्यी जालिका",
      d: ["Folded membrane sheets continuous with the outer nuclear membrane. Ribosomes on the surface make it look rough.",
          "मुड़ी हुई झिल्ली-परतें, जो केंद्रक की बाहरी झिल्ली से जुड़ी रहती हैं। सतह पर लगे राइबोसोम इसे खुरदरा बनाते हैं।"],
      job: ["Makes and transports proteins", "प्रोटीन बनाना और पहुँचाना"] },
    ser: { en: "Smooth ER", hi: "चिकनी अंतर्द्रव्यी जालिका",
      d: ["A network of membrane tubes without ribosomes, joined to the rough ER.",
          "राइबोसोम-रहित झिल्ली-नलिकाओं का जाल, जो खुरदरी जालिका से जुड़ा रहता है।"],
      job: ["Makes fats (lipids) and some hormones", "वसा (लिपिड) और कुछ हार्मोन बनाना"] },
    ribosome: { en: "Ribosomes", hi: "राइबोसोम",
      d: ["Tiny granules found free in the cytoplasm and attached to the rough ER. They have no membrane.",
          "सूक्ष्म कण, जो कोशिकाद्रव्य में स्वतंत्र और खुरदरी जालिका पर लगे मिलते हैं। इनकी झिल्ली नहीं होती।"],
      job: ["Join amino acids to make proteins", "अमीनो अम्ल जोड़कर प्रोटीन बनाना"] },
    vesicle: { en: "Transport vesicles", hi: "परिवहन थैलियाँ",
      d: ["Small membrane bags that bud from the ER and carry its products to the Golgi apparatus.",
          "झिल्ली की छोटी थैलियाँ, जो ER से अलग होकर उसके उत्पाद गॉल्जीकाय तक ले जाती हैं।"],
      job: ["Carry cargo between organelles", "कोशिकांगों के बीच सामग्री ले जाना"] },
    golgi: { en: "Golgi apparatus", hi: "गॉल्जीकाय",
      d: ["A stack of flattened membrane sacs called cisternae. It receives products from the ER and sends them on in vesicles.",
          "चपटी झिल्ली-थैलियों (सिस्टर्नी) का ढेर। यह ER से उत्पाद लेकर उन्हें थैलियों में आगे भेजता है।"],
      job: ["Modifies, sorts and packs products", "उत्पादों को बदलना, छाँटना और पैक करना"] },
    lysosome: { en: "Lysosomes", hi: "लाइसोसोम",
      d: ["Membrane-bound sacs of digestive enzymes. They break down worn-out organelles and foreign material.",
          "पाचक एंजाइमों से भरी झिल्ली-बद्ध थैलियाँ। ये जीर्ण कोशिकांगों और बाहरी पदार्थ को पचाती हैं।"],
      job: ["Digest waste inside the cell", "कोशिका के अपशिष्ट का पाचन"] },
    mito: { en: "Mitochondria", hi: "माइटोकॉन्ड्रिया",
      d: ["Organelles with two membranes. The outer one is smooth; the inner one is deeply folded. Both plant and animal cells have them.",
          "दो झिल्लियों वाले कोशिकांग। बाहरी झिल्ली चिकनी और भीतरी झिल्ली गहराई तक मुड़ी होती है। ये पादप और जन्तु दोनों कोशिकाओं में होते हैं।"],
      job: ["Release energy from food as ATP", "भोजन से ऊर्जा ATP के रूप में मुक्त करना"] },
    cristae: { en: "Cristae", hi: "क्रिस्टी", sub: "mito",
      d: ["Folds of the inner mitochondrial membrane. The folds increase the surface on which ATP is made.",
          "माइटोकॉन्ड्रिया की भीतरी झिल्ली की तहें। तहों से वह सतह बढ़ती है जिस पर ATP बनता है।"],
      job: ["More surface for respiration", "श्वसन के लिए अधिक सतह"] },
    chloro: { en: "Chloroplasts", hi: "हरितलवक",
      d: ["Green plastids with a double membrane. Their chlorophyll absorbs light. Animal cells do not have them.",
          "दोहरी झिल्ली वाले हरे प्लास्टिड। इनका क्लोरोफिल प्रकाश अवशोषित करता है। जन्तु कोशिका में ये नहीं होते।"],
      job: ["Photosynthesis: make sugar using light", "प्रकाश-संश्लेषण: प्रकाश से शर्करा बनाना"] },
    grana: { en: "Grana (thylakoid stacks)", hi: "ग्रेना (थाइलेकॉइड के ढेर)", sub: "chloro",
      d: ["Coin-like stacks of thylakoid discs inside the chloroplast. Chlorophyll sits in their membranes.",
          "हरितलवक के भीतर सिक्कों जैसे रखे थाइलेकॉइड चक्रों के ढेर। क्लोरोफिल इन्हीं की झिल्लियों में रहता है।"],
      job: ["Capture light energy", "प्रकाश-ऊर्जा ग्रहण करना"] },
    stroma: { en: "Stroma", hi: "स्ट्रोमा", sub: "chloro",
      d: ["The fluid around the grana. It contains the chloroplast's own DNA and ribosomes.",
          "ग्रेना के चारों ओर का तरल। इसमें हरितलवक के अपने DNA और राइबोसोम होते हैं।"],
      job: ["Sugar is made here", "शर्करा यहीं बनती है"] },
    capsule: { en: "Capsule", hi: "कैप्सूल",
      d: ["A slimy outer coat found on many bacteria, outside the cell wall.",
          "अनेक जीवाणुओं में कोशिका भित्ति के बाहर पाया जाने वाला चिपचिपा आवरण।"],
      job: ["Protection", "सुरक्षा"] },
    bwall: { en: "Cell wall", hi: "कोशिका भित्ति",
      d: ["Bacteria also have a cell wall, but it is not made of cellulose like a plant's.",
          "जीवाणुओं में भी कोशिका भित्ति होती है, पर यह पादप भित्ति की तरह सेलूलोज़ की नहीं होती।"],
      job: ["Shape and support", "आकार और सहारा"] },
    nucleoid: { en: "Nucleoid", hi: "न्यूक्लिऑइड",
      d: ["The region where the bacterial DNA lies. No nuclear membrane surrounds it: this is the mark of a prokaryotic cell.",
          "वह क्षेत्र जहाँ जीवाणु का DNA रहता है। इसे कोई केंद्रक झिल्ली नहीं घेरती: यही प्रोकैरियोटिक कोशिका की पहचान है।"],
      job: ["Holds the genetic material", "आनुवंशिक पदार्थ रखना"] },
    plasmid: { en: "Plasmids", hi: "प्लाज़्मिड",
      d: ["Small extra rings of DNA, separate from the nucleoid.",
          "न्यूक्लिऑइड से अलग DNA के छोटे अतिरिक्त छल्ले।"],
      job: ["Carry a few extra genes", "कुछ अतिरिक्त जीन रखना"] },
    flagellum: { en: "Flagellum", hi: "कशाभिका",
      d: ["A long whip-like thread that many bacteria turn to swim.",
          "लंबा, चाबुक-जैसा तंतु, जिसे घुमाकर अनेक जीवाणु तैरते हैं।"],
      job: ["Movement", "गति"] }
  };
  /* order = the numbers on the model and in the list; at = slider value where
     the part comes into view; cut = slider value used when it is chosen */
  const part = (id, o) => Object.assign({ id }, T[o && o.text || id], o);

  /* ------------------------------ organelles ------------------------------ */
  const PAL = {
    mito: { color: 0xe8662f, edge: 0xf6c79b, rim: 0x5a2a16 }, crista: { color: 0xf08a4c, edge: 0xffdcb4, rim: 0x5a2a16 }, matrix: { color: 0xb23a18, edge: 0xf2b083, rim: 0x2a0c06 },
    chloro: { color: 0x5cae30, edge: 0xc4e58d, rim: 0x2c5a1c }, stroma: { color: 0x3c8226, edge: 0x9cc861, rim: 0x12300c }, grana: { color: 0x86dc38, edge: 0xb9ea6c, rim: 0x2c5a1c },
    nuc: { color: 0xaa78d6, edge: 0xdcc2ee, rim: 0x4a2f6a }, plasm: { color: 0xd3aef0, edge: 0xc9a4e2, rim: 0x2e1a46 }, chrom: { color: 0x6a3aa8, edge: 0x5b2f8e, rim: 0x3a2460 }, nucleolus: { color: 0x5a1f9c, edge: 0x7a3cc0, rim: 0x5c38a0 },
    rer: { color: 0x4a62d0, edge: 0xb9c8f6, rim: 0x2a3a78 }, ser: { color: 0x58a6e4, edge: 0xcbe8fb, rim: 0x2a4a68 }, golgi: { color: 0xe85f8a, edge: 0xffc4d3, rim: 0x5c2236 },
    ribo: { color: 0xf0a648, edge: 0xf0a648, rim: 0x50340e }, vesicle: { color: 0xe88aa6, edge: 0xffd3df, rim: 0x5c2236 }, lyso: { color: 0xb277cc, edge: 0xe6c8f2, rim: 0x4c2a60 }
  };

  /* mitochondria: smooth outer coat, inner coat, and one folded crista ribbon */
  function mitochondria(A, list) {
    const K = A.K, U = A.U, coat = [], inner = [], fold = [];
    list.forEach((m, q) => {
      const s = m[3] || 1, rx = 0.36 * s, ry = 0.185 * s, rz = 0.17 * s, bend = (m[4] === undefined ? 0.5 : m[4]) / s, c = [m[0], m[1], m[5] || 0];
      const w = p => [p[0], p[1] + bend * p[0] * p[0] - bend * 0.03 * s * s, p[2]];
      const put = g => K.place(g, c[0], c[1], c[2], m[2]);
      A.hole(c[0], c[1], rx, ry, m[2], bend);
      const a = put(K.ell(rx, ry, rz, 2.7, w)), e = K.extent(a, c);
      coat.push({ g: a, c, e }, { g: put(K.ell(rx * 0.93, ry * 0.87, rz * 0.87, 2.7, w, true)), c, e });
      inner.push({ g: put(K.ell(rx * 0.9, ry * 0.82, rz * 0.82, 2.7, w)), c, e }, { g: put(K.ell(rx * 0.85, ry * 0.72, rz * 0.74, 2.7, w, true)), c, e });
      const n = 5.5, amp = x => ry * 0.7 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / (rx * 0.86), 2.7)), 0.45);
      const path = t => { const x = (t * 2 - 1) * rx * 0.79, k = Math.sin(t * n * TAU + q), y = amp(x) * Math.sign(k) * Math.pow(Math.abs(k), 0.42) * 0.97; const xx = x + Math.cos(t * n * TAU + q) * 0.004; const p = w([xx, y, 0]); return [p[0], p[1]]; };
      const r = put(K.ribbon(path, { n: 150, w: 0.0125 * s, top: 0.02 * s, bot: -rz * 0.62, lip: 0.3 }));
      fold.push({ g: r, c, e, });
    });
    A.body("mito", coat, Object.assign({ open: U.org, gel: U.gel, scale: 11, bump: 0.02, rough: 0.42 }, PAL.mito));
    A.body("mito", inner, Object.assign({ open: U.org, scale: 26, amp: 0.3, bump: 0.02 }, PAL.matrix));
    A.body("cristae", fold.map(f => ({ g: f.g, c: f.c, e: f.e.map(v => v * 4) })), Object.assign({ open: U.org, rough: 0.4, amp: 0.1 }, PAL.crista));
    const h = list[0]; A.anchor("mito", [h[0] - Math.cos(h[2]) * 0.3, h[1] - Math.sin(h[2]) * 0.3, 0.08]); A.anchor("cristae", [h[0], h[1], 0.03]);
  }

  /* chloroplasts: double envelope, stroma, and stacks of thylakoid discs */
  function chloroplasts(A, list) {
    const K = A.K, U = A.U, coat = [], bed = [], gr = [], disc = r => new THREE.CylinderGeometry(r, r, 0.02, 18, 1);
    list.forEach((m, q) => {
      const s = m[3] || 1, rx = 0.46 * s, ry = 0.235 * s, rz = 0.2 * s, c = [m[0], m[1], 0], bend = 0.22;
      const w = p => [p[0], p[1] + bend * p[0] * p[0] - 0.012, p[2]];
      const put = g => K.place(g, c[0], c[1], c[2], m[2]);
      A.hole(c[0], c[1], rx, ry, m[2], bend);
      const a = put(K.ell(rx, ry, rz, 2.3, w)), e = K.extent(a, c);
      coat.push({ g: a, c, e }, { g: put(K.ell(rx * 0.94, ry * 0.89, rz * 0.9, 2.3, w, true)), c, e });
      bed.push({ g: put(K.ell(rx * 0.915, ry * 0.85, rz * 0.86, 2.3, w)), c, e }, { g: put(K.ell(rx * 0.87, ry * 0.77, rz * 0.6, 2.3, w, true)), c, e });
      const n = 5;
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1) * 2 - 1) * rx * 0.62, lim = ry * 0.7 * Math.sqrt(1 - Math.pow(x / (rx * 0.92), 2)), r = 0.052 * s, k = Math.max(3, Math.floor(lim * 2 / 0.03)), y0 = bend * x * x - 0.012 + (i % 2 ? 0.012 : -0.012);
        for (let j = 0; j < k; j++) { const g = disc(r * (0.94 + 0.08 * ((i + j) % 2))); gr.push({ g: put(K.place(g, x, y0 + (j - (k - 1) / 2) * 0.03, -0.03 * s)), t: 0.12 + 0.25 * (j % 2) }); }
        if (i) for (let j = 0; j < 2; j++) { const xp = ((i - 0.5) / (n - 1) * 2 - 1) * rx * 0.62, g = new THREE.BoxGeometry(rx * 0.36, 0.009, 0.05 * s); gr.push({ g: put(K.place(g, xp, y0 + (j ? 0.045 : -0.05) * s, -0.035 * s, (i % 2 ? 0.12 : -0.12))), t: 0.05 }); }
      }
    });
    A.body("chloro", coat, Object.assign({ open: U.org, gel: U.gel, scale: 12, rough: 0.4 }, PAL.chloro));
    A.body("stroma", bed, Object.assign({ open: U.org, scale: 34, amp: 0.4, bump: 0.02 }, PAL.stroma));
    A.body("grana", gr, Object.assign({ rough: 0.35, amp: 0.12, scale: 20 }, PAL.grana));
    const h = list[0], C = Math.cos(h[2]), S = Math.sin(h[2]);
    A.anchor("chloro", [h[0] - C * 0.4, h[1] - S * 0.4, 0.1]); A.anchor("grana", [h[0] + C * 0.02, h[1] + S * 0.02, 0.05]); A.anchor("stroma", [h[0] + C * 0.14 - S * 0.02, h[1] + S * 0.14 + C * 0.02, 0.01]);
  }

  /* nucleus: two membranes with pores, chromatin threads, nucleolus */
  function nucleus(A, c, R) {
    const K = A.K, U = A.U, put = g => K.place(g, c[0], c[1], c[2]), e = [R, R, R], sh = (r, inw) => ({ g: put(K.ell(r, r * 0.97, r, 2.05, null, inw, 44, 24)), c, e });
    A.hole(c[0], c[1], R, R * 0.97, 0);
    A.body("nucleus", [sh(R), sh(R * 0.95, true)], Object.assign({ open: U.nuc, gel: U.gel, scale: 13, amp: 0.2, rough: 0.45 }, PAL.nuc));
    A.body("nucleus", [sh(R * 0.925), sh(R * 0.88, true)], Object.assign({ open: U.nuc, gel: U.none, scale: 17, amp: 0.34, bump: 0.03 }, PAL.plasm));
    const pores = [], N = 74;
    for (let i = 0; i < N; i++) {
      const z = 1 - (i + 0.5) * 2 / N, a = i * 2.39996, r = Math.sqrt(1 - z * z), d = [r * Math.cos(a), r * Math.sin(a) * 0.97, z], g = new THREE.TorusGeometry(R * 0.04, R * 0.016, 5, 10);
      const o = new THREE.Group(); o.position.set(d[0] * R, d[1] * R, d[2] * R); o.lookAt(d[0] * 3, d[1] * 3, d[2] * 3); o.updateMatrix(); g.applyMatrix4(o.matrix); pores.push({ g: put(g), c, e });
    }
    A.body("pore", pores, { color: 0x5f3b8c, edge: 0x5f3b8c, rim: 0x3a2460, open: U.nuc, gel: U.gel });
    const th = [];
    for (let i = 0; i < 26; i++) {
      const pts = []; let a = K.rnd() * TAU, b = 0.25 + K.rnd() * 1.2, r = R * (0.62 + K.rnd() * 0.24);
      for (let j = 0; j < 9; j++) { a += (K.rnd() - 0.4) * 0.9; b = Math.min(1.45, Math.max(0.1, b + (K.rnd() - 0.5) * 0.7)); const q = Math.sin(b) * r; pts.push([Math.cos(a) * q, Math.sin(a) * q, -Math.cos(b) * r * 0.98]); }
      th.push({ g: put(K.tube(pts, R * (0.016 + 0.012 * K.rnd()), 44, false, 5)), c, e });
    }
    A.body("chromatin", th, Object.assign({ open: U.nuc, amp: 0.1 }, PAL.chrom));
    const nc = [R * 0.12, -R * 0.06, -R * 0.12], nr = R * 0.33;
    A.body("nucleolus", [{ g: put(K.place(K.ell(nr, nr * 0.95, nr, 2, p => { const k = 1 + 0.05 * wob(p[0] * 30, p[1] * 30, p[2] * 30); return [p[0] * k, p[1] * k, p[2] * k]; }), nc[0], nc[1], nc[2])) }], Object.assign({ scale: 24, amp: 0.35, bump: 0.01, rough: 0.4 }, PAL.nucleolus));
    A.anchor("nucleus", [c[0] - R * 0.62, c[1] + R * 0.72, c[2] + R * 0.25]); A.anchor("pore", [c[0] + R * 0.66, c[1] + R * 0.66, c[2] + R * 0.3]);
    A.anchor("nucleolus", [c[0] + nc[0], c[1] + nc[1], c[2] + nc[2] + nr]); A.anchor("chromatin", [c[0] - R * 0.5, c[1] - R * 0.34, c[2] - R * 0.3]);
  }

  /* endoplasmic reticulum: wavy sacs around the nucleus, tubes further out */
  function er(A, c, R, span, tubes, layers) {
    const K = A.K, U = A.U, sacs = [], dots = [], tub = [];
    for (let k = 0; k < layers; k++) {
      const r = R + 0.075 + k * 0.082, cuts = k % 2 ? [[0, 0.46], [0.5, 1]] : [[0, 0.3], [0.335, 0.72], [0.755, 1]];
      const a0 = span[0] + k * 0.07, a1 = span[1] - k * 0.05;
      cuts.forEach((q, i) => {
        const path = t => { const a = a0 + (a1 - a0) * (q[0] + (q[1] - q[0]) * t), rr = r + 0.02 * Math.sin(a * 11 + k * 1.9) + 0.012 * Math.sin(a * 23 + i); return [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr]; };
        const top = 0.2 - k * 0.022;
        sacs.push({ g: K.ribbon(path, { n: 64, w: 0.024, top, bot: -0.34 }) });
        const L = Math.round((a1 - a0) * (q[1] - q[0]) * r / 0.05);
        for (let j = 0; j < L; j++) { const p = path((j + 0.3 + 0.4 * K.rnd()) / L), g = K.ball(0.014, 0), side = j % 2 ? 1 : -1; dots.push({ g: K.place(g, p[0] + side * 0.02 * Math.cos(j), p[1] + side * 0.022, top - 0.012 - 0.03 * K.rnd()) }); }
      });
    }
    tubes.forEach(t => {
      const n = 72, w = Math.round((t[1] - t[0]) * t[2] / 0.2), pts = [];
      for (let i = 0; i <= n; i++) { const u = i / n, q = u * w * TAU, a = t[0] + (t[1] - t[0]) * u - 0.055 * Math.sin(q * 2) / t[2], r = t[2] + 0.078 * Math.sin(q); pts.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, t[3] + 0.02 * Math.sin(i * 0.7)]); }
      tub.push({ g: K.tube(pts, 0.032, 170, false, 7) });
      [0, n].forEach(i => tub.push({ g: K.place(K.ball(0.032, 2), pts[i][0], pts[i][1], pts[i][2]) }));
    });
    A.body("rer", sacs, Object.assign({ gel: U.gel, scale: 10, rough: 0.45 }, PAL.rer));
    A.body("ser", tub, Object.assign({ gel: U.gel, scale: 10, rough: 0.35 }, PAL.ser));
    const am = (span[0] + span[1]) / 2, r2 = R + 0.075 + 2 * 0.082; A.anchor("rer", [c[0] + Math.cos(am) * r2, c[1] + Math.sin(am) * r2, 0.2]);
    const t = tubes[0], at = (t[0] + t[1]) / 2; A.anchor("ser", [c[0] + Math.cos(at) * t[2], c[1] + Math.sin(at) * t[2], 0.12]);
    return dots;
  }

  /* Golgi: curved cisternae with swollen rims, plus the vesicles around it */
  function golgi(A, x, y, rot, s, from) {
    const K = A.K, U = A.U, sacs = [], ves = [], n = 6;
    for (let k = 0; k < n; k++) {
      const L = (0.46 - Math.abs(k - 2.3) * 0.035) * s, y0 = (k - (n - 1) / 2) * 0.088 * s, path = t => { const u = t * 2 - 1; return [u * L, y0 - 0.2 * s * u * u + 0.012 * Math.sin(u * 7 + k)]; };
      sacs.push({ g: K.place(K.ribbon(path, { n: 60, w: 0.026 * s, top: 0.2 - 0.012 * k, bot: -0.22, end: 14 }), x, y, 0, rot) });
      [0, 1].forEach(t => { const p = path(t); sacs.push({ g: K.place(K.place(K.ell(0.042 * s, 0.042 * s, 0.17, 2.4, null, false, 12, 8), p[0], p[1], 0), x, y, 0, rot), t: 0.12 }); });
    }
    const C = Math.cos(rot), S = Math.sin(rot), at = (a, b) => [x + (a * C - b * S) * s, y + (a * S + b * C) * s];
    [[-0.62, -0.05, 0.05], [0.6, 0.08, 0.055], [0.58, -0.22, 0.04], [-0.5, -0.36, 0.04], [0.2, -0.43, 0.05], [-0.18, -0.42, 0.036], [0.42, -0.42, 0.045]].forEach(v => { const p = at(v[0], v[1]); ves.push({ g: K.place(K.ball(v[2], 2), p[0], p[1], 0.03) }); });
    from.forEach(p => ves.push({ g: K.place(K.ball(0.042, 2), p[0], p[1], 0.05) }));
    A.body("golgi", sacs, Object.assign({ gel: U.gel, scale: 9, rough: 0.35 }, PAL.golgi));
    A.body("vesicle", ves, Object.assign({ gel: U.gel, rough: 0.25 }, PAL.vesicle));
    const p = at(0.02, 0.0); A.anchor("golgi", [p[0], p[1], 0.2]); A.anchor("vesicle", [from[0][0], from[0][1], 0.09]);
  }

  /* free ribosomes scattered on the cytoplasm, kept off the big organelles */
  function ribosomes(A, dots, n, box, clear, near) {
    const K = A.K; let first = null, best = 9;
    for (let i = 0, k = 0; i < n && k < 4000; k++) {
      const x = (K.rnd() * 2 - 1) * box[0], y = (K.rnd() * 2 - 1) * box[1];
      if (Math.pow(Math.abs(x / box[0]), box[2]) + Math.pow(Math.abs(y / box[1]), box[2]) > 0.95 || !A.free(x, y, 0.045) || clear.some(c => Math.pow((x - c[0]) / c[2], 2) + Math.pow((y - c[1]) / c[3], 2) < 1)) continue;
      const z = 0.006; dots.push({ g: K.place(K.ball(0.015 + 0.008 * K.rnd(), 0), x, y, z) }); i++;
      const d = Math.hypot(x - near[0], y - near[1]); if (d < best) { best = d; first = [x, y, z + 0.02]; }
    }
    A.body("ribosome", dots, Object.assign({ gel: A.U.none, rough: 0.4 }, PAL.ribo), false);
    return first;
  }

  /* ------------------------------ plant cell ------------------------------ */
  const PLANT = { a: 2.02, b: 1.68, c: 0.95 };
  function plantCell(A) {
    const K = A.K, U = A.U, P = PLANT;
    /* rounded box with raised corners where neighbouring walls meet */
    const box = (a, b, c, n, k) => (x, y, z) => {
      let f = 1;
      if (k) { const p = Math.atan2(Math.abs(y), Math.abs(x)), q = Math.atan2(b, a); f = 1 + k * Math.exp(-Math.pow((p - q) / 0.075, 2)); }
      f *= 1 + 0.012 * wob(x * 2.2, y * 2.2, 0.4);
      return Math.pow(Math.pow(Math.abs(x) / (a * f), n) + Math.pow(Math.abs(y) / (b * f), n) + Math.pow(Math.abs(z) / c, n), -1 / n);
    };
    const wo = box(P.a, P.b, P.c, 6.5, 0.2), wi = box(P.a - 0.15, P.b - 0.15, P.c - 0.12, 5, 0.03);
    const mo = box(P.a - 0.165, P.b - 0.165, P.c - 0.135, 5, 0.03), mi = box(P.a - 0.205, P.b - 0.205, P.c - 0.175, 5, 0.03);
    A.shell("wall", wo, wi, { lift: 0, from: 0, nu: 168, nv: 34, stripes: [0, 0.25, 0.9, 0.3, 0.95, 0.25, 0.8, 0.5],
      skin: { color: 0x6f9a3d, edge: 0xcfdc9a, rim: 0x33491a, scale: 7, amp: 0.42, bump: 0.05, rough: 0.8 }, cap: { color: 0x93b154, edge: 0xdbe6ac, scale: 16, amp: 0.14, bump: 0.012, rough: 0.8 } });
    A.shell("membrane", mo, mi, { lift: 0.05, from: 0.14, stripes: [0, 1, 1, 0],
      skin: { color: 0x7db4d8, edge: 0xc6e6f6, rim: 0x3c6480, scale: 10, amp: 0.16, rough: 0.35 }, cap: { color: 0x5f9cc8, edge: 0xe4f5ff, amp: 0.06, rough: 0.4 } });
    A.shell("cytoplasm", mi, null, { lift: -0.03, from: 0.22, stripes: [0.25, 0, 0, 0, 0, 0, 0, 0, 0],
      cap: { color: 0xa3bb8c, edge: 0xd0dcb0, scale: 30, amp: 0.2, bump: 0.012, rough: 0.55 } });
    /* plasmodesmata on the outer faces */
    const tubes = [];
    const pin = (p, n) => { const o = new THREE.Group(); o.position.set(p[0], p[1], p[2]); o.lookAt(p[0] + n[0], p[1] + n[1], p[2] + n[2]); o.updateMatrix(); const g = new THREE.CylinderGeometry(0.03, 0.036, 0.13, 14, 1, true); g.rotateX(Math.PI / 2); g.applyMatrix4(o.matrix); tubes.push({ g }); const h = new THREE.TorusGeometry(0.03, 0.009, 6, 14); h.translate(0, 0, 0.065); h.applyMatrix4(o.matrix); tubes.push({ g: h, t: 0.7 }); };
    const face = (d, n) => { const l = Math.hypot(d[0], d[1], d[2]), r = wo(d[0] / l, d[1] / l, d[2] / l) / l; pin([d[0] * r, d[1] * r, d[2] * r], n); return [d[0] * r, d[1] * r, d[2] * r]; };
    let left = null;
    [[-0.5, -0.1], [-0.68, -0.24], [0.45, -0.3], [0.62, -0.08], [0.1, -0.45]].forEach((q, i) => { const p = face([-P.a, q[0] * P.b, q[1] * P.c], [-1, 0, 0]); if (!i) left = p; face([P.a, q[0] * P.b, q[1] * P.c], [1, 0, 0]); });
    [-0.55, -0.42, 0.3, 0.46].forEach((q, i) => { face([q * P.a, -P.b, (i % 2 ? -0.3 : -0.12) * P.c], [0, -1, 0]); face([q * P.a, P.b, (i % 2 ? -0.3 : -0.12) * P.c], [0, 1, 0]); face([q * P.a, (i % 2 ? 0.4 : -0.35) * P.b, P.c], [0, 0, 1]); });
    A.body("plasmo", tubes, { color: 0xb08a35, edge: 0x4a3510, rim: 0x5a4212, plane: A.shellPlane("wall"), rough: 0.5 }, false);
    A.anchor("plasmo", [left[0] - 0.05, left[1], left[2]]);

    const nc = [1.02, 0.62, -0.06], R = 0.46;
    /* central vacuole: glossy sac with its own membrane */
    const vc = [-0.55, 0.0, -0.05], vw = p => { const t = p[1]; return [p[0] * (1 - 0.1 * t) + 0.16 * Math.sin(-t * 1.7), p[1], p[2]]; }, vput = g => K.place(g, vc[0], vc[1], vc[2], 0.16);
    const va = vput(K.ell(0.84, 0.92, 0.56, 2.5, vw, false, 60, 36)), ve = K.extent(va, vc);
    A.body("vacuole", [{ g: va, c: vc, e: ve }, { g: vput(K.ell(0.8, 0.88, 0.52, 2.5, vw, true, 60, 36)), c: vc, e: ve }], { color: 0xb4e0f2, edge: 0xe2f5fc, rim: 0x5f9ab4, open: U.vac, gel: U.gel, scale: 3.2, amp: 0.3, bump: 0.05, rough: 0.26, sky: 0.55 });
    A.hole(vc[0], vc[1], 0.8, 0.88, 0.16);
    A.body("vacuole", [{ g: vput(K.ell(0.79, 0.87, 0.2, 2.5, vw, false, 40, 16)) }], { color: 0xb4e6fb, edge: 0xb4e6fb, rim: 0x5f9ab4, scale: 4, amp: 0.24, bump: 0.05, rough: 0.12, sky: 0.7 }, false);
    A.anchor("vacuole", [vc[0] + 0.05, vc[1] + 0.1, 0.5]);
    nucleus(A, nc, R);
    const dots = er(A, nc, R, [Math.PI * 0.86, Math.PI * 1.86], [[Math.PI * 1.12, Math.PI * 1.72, R + 0.6, 0.05], [Math.PI * 1.2, Math.PI * 1.66, R + 0.73, 0.02]], 6);
    golgi(A, 1.12, -0.84, 0.32, 0.84, [[0.44, -0.6], [0.7, -0.44]]);
    mitochondria(A, [[0.36, -1.17, 0.12, 0.84], [-1.25, -1.13, -0.15, 0.7], [1.5, -0.22, 1.35, 0.62], [0.15, 1.2, -0.1, 0.66]]);
    chloroplasts(A, [[-0.62, 1.18, 0.05, 0.98], [-1.5, -0.42, 1.78, 0.95], [-0.42, -1.18, 0.02, 0.92], [-1.48, 0.72, 1.35, 0.72]]);
    const rb = ribosomes(A, dots, 150, [P.a - 0.3, P.b - 0.3, 5], [[vc[0], vc[1], 0.95, 1.0], [nc[0], nc[1], R + 0.62, R + 0.62], [1.12, -0.84, 0.52, 0.42]], [0.35, 1.0]);
    A.anchor("ribosome", rb); A.anchor("cytoplasm", [-1.36, 1.2, 0]);
  }

  /* ------------------------------ animal cell ----------------------------- */
  const ANIMAL = { a: 1.98, b: 1.68, c: 1.12 };
  function animalCell(A) {
    const K = A.K, U = A.U, P = ANIMAL;
    const blob = o => (x, y, z) => { const r = Math.pow(Math.pow(Math.abs(x) / P.a, 2.3) + Math.pow(Math.abs(y) / P.b, 2.3) + Math.pow(Math.abs(z) / P.c, 2.3), -1 / 2.3); return r * (1 + 0.05 * wob(x * 2.4, y * 2.4, z * 1.6) + 0.018 * wob(x * 6 + 1, y * 6, z * 5)) - o; };
    const mo = blob(0), mi = blob(0.085);
    A.shell("membrane", mo, mi, { lift: 0.04, from: 0, nu: 120, nv: 56, stripes: [0.1, 0.1, 1, 1, 0.1, 0.1],
      skin: { color: 0xaab2d8, edge: 0xdfe4f6, rim: 0x6f7cb0, scale: 5, amp: 0.2, bump: 0.05, rough: 0.3, sky: 0.4 }, cap: { color: 0x7f8cc4, edge: 0xeef1ff, amp: 0.08, rough: 0.4 } });
    A.shell("cytoplasm", mi, null, { lift: -0.03, from: 0.14, stripes: [0.3, 0, 0, 0, 0, 0, 0, 0, 0],
      cap: { color: 0xb3a6c6, edge: 0xd4cce2, scale: 30, amp: 0.2, bump: 0.012, rough: 0.5 } });
    /* membrane proteins: small knobs in the outer face */
    const kn = [];
    for (let i = 0; i < 130; i++) { const z = 1 - (i + 0.5) * 2 / 130, a = i * 2.39996, r = Math.sqrt(1 - z * z), d = [r * Math.cos(a), r * Math.sin(a), z], q = mo(d[0], d[1], d[2]); kn.push({ g: K.place(K.ball(0.03 + 0.012 * (i % 3), 2), d[0] * q, d[1] * q, d[2] * q) }); }
    A.body("membrane", kn, { color: 0xc98bb8, edge: 0xe8c4dc, rim: 0x6a3f62, plane: A.shellPlane("membrane"), rough: 0.4 }, false);
    A.anchor("membrane", [0, 0, P.c]);

    const nc = [-0.22, 0.24, -0.06], R = 0.56;
    nucleus(A, nc, R);
    const dots = er(A, nc, R, [Math.PI * 1.02, Math.PI * 2.02], [[Math.PI * 0.34, Math.PI * 0.94, R + 0.2, 0.05], [Math.PI * 0.4, Math.PI * 0.88, R + 0.36, 0.02]], 5);
    golgi(A, 0.96, -0.62, 0.42, 0.92, [[0.52, -0.34], [0.72, -0.14]]);
    mitochondria(A, [[1.2, 0.36, 1.25, 0.95], [0.62, 1.12, -0.42, 0.9], [-1.32, 0.62, 0.9, 0.86], [-1.12, -0.82, -0.72, 0.95], [0.1, -1.2, 0.12, 0.8]]);
    const coat = [], core = [], ly = [[1.5, -0.02, 0.12], [-1.55, -0.16, 0.14], [-0.5, -1.22, 0.11], [1.02, 0.92, 0.1]];
    ly.forEach(l => {
      A.hole(l[0], l[1], l[2], l[2], 0);
      const c = [l[0], l[1], 0.02], s = K.place(K.ball(l[2], 4), c[0], c[1], c[2]), e = [l[2], l[2], l[2]];
      coat.push({ g: s, c, e }, { g: K.place(K.ell(l[2] * 0.86, l[2] * 0.86, l[2] * 0.86, 2, null, true), c[0], c[1], c[2]), c, e });
      for (let i = 0; i < 9; i++) { const a = K.rnd() * TAU, r = l[2] * 0.55 * Math.sqrt(K.rnd()); core.push({ g: K.place(K.ball(l[2] * (0.14 + 0.12 * K.rnd()), 1), c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] - l[2] * 0.4) }); }
    });
    A.body("lysosome", coat, Object.assign({ open: U.org, gel: U.gel, scale: 16, rough: 0.3 }, PAL.lyso));
    A.body("lysosome", core, { color: 0x7a3a9c, edge: 0x7a3a9c, rim: 0x4a2466 });
    A.anchor("lysosome", [ly[0][0], ly[0][1], 0.08]);
    const vs = [[-1.28, 0.02, 0.12], [-0.78, 1.12, 0.13], [0.62, -1.22, 0.1]];
    A.body("vacuoleA", vs.map(v => ({ g: K.place(K.ell(v[2], v[2] * 0.9, v[2], 2.1), v[0], v[1], 0.02) })), { color: 0xb8dcea, edge: 0xe2f5fc, rim: 0x5f9ab4, gel: U.gel, rough: 0.26, sky: 0.55, scale: 9 });
    A.anchor("vacuoleA", [vs[1][0], vs[1][1], 0.13]);
    const rb = ribosomes(A, dots, 170, [P.a - 0.25, P.b - 0.22, 2.3], [[nc[0], nc[1], R + 0.46, R + 0.46], [0.96, -0.62, 0.52, 0.42]].concat(ly.concat(vs).map(l => [l[0], l[1], l[2] + 0.04, l[2] + 0.04])), [0.2, -0.86]);
    A.anchor("ribosome", rb); A.anchor("cytoplasm", [-0.72, -0.98, 0]);
  }

  /* ------------------------------- bacterium ------------------------------ */
  const BACT = { a: 1.9, b: 0.95, c: 0.95 };
  function bacterium(A) {
    const K = A.K, U = A.U, P = BACT;
    /* a rod: distance to a segment along x is constant */
    const rod = r => (x, y, z) => { const L = P.a - P.b, s = Math.hypot(y, z), ax = Math.abs(x); const t = s > 1e-6 ? r / s : 1e9; if (ax * t <= L) return t; const b = ax * L, q = b * b - (L * L - r * r); return b + Math.sqrt(Math.max(0, q)); };
    const bump = (f, k) => (x, y, z) => f(x, y, z) * (1 + k * wob(x * 7, y * 7, z * 7));
    const co = bump(rod(0.95), 0.012), ci = rod(0.83), wo = rod(0.822), wi = rod(0.735), mo = rod(0.728), mi = rod(0.685);
    A.shell("capsule", co, ci, { lift: 0, from: 0, nu: 110, nv: 44, stripes: [0.1, 0, 0.35], skin: { color: 0x2f9a83, edge: 0x7fd2bc, rim: 0x1f6a5a, scale: 12, amp: 0.3, bump: 0.05, rough: 0.35 }, cap: { color: 0x3aa88e, edge: 0x9fe4d0, scale: 18, amp: 0.2, rough: 0.5 } });
    A.shell("bwall", wo, wi, { lift: 0.03, from: 0.12, stripes: [0.8, 0, 0, 0.8], skin: { color: 0xc08a35, edge: 0xf0cd86, rim: 0x5e4014, scale: 12, amp: 0.3, bump: 0.04, rough: 0.6 }, cap: { color: 0xcf9c48, edge: 0xf6dca4, scale: 24, amp: 0.2, rough: 0.6 } });
    A.shell("membrane", mo, mi, { lift: 0.06, from: 0.22, stripes: [0, 1, 1, 0], skin: { color: 0x7db4d8, edge: 0xc6e6f6, rim: 0x3c6480, rough: 0.35 }, cap: { color: 0x5f9cc8, edge: 0xe4f5ff, amp: 0.06 } });
    A.shell("cytoplasm", mi, null, { lift: -0.03, from: 0.3, stripes: [0.3, 0, 0, 0, 0, 0, 0, 0, 0], cap: { color: 0x3f9699, edge: 0x7cc0be, scale: 28, amp: 0.24, bump: 0.014, rough: 0.5 } });
    const hair = [];
    for (let i = 0; i < 90; i++) { const z = 1 - (i + 0.5) * 2 / 90, a = i * 2.39996, r = Math.sqrt(1 - z * z), d = [z, r * Math.cos(a), r * Math.sin(a)]; if (d[2] > 0.9) continue; const q = co(d[0], d[1], d[2]), L = 0.2 + 0.12 * K.rnd(), o = [d[0] * q, d[1] * q, d[2] * q], n = [Math.abs(o[0]) > 0.95 ? (o[0] - Math.sign(o[0]) * 0.95) : 0, o[1], o[2]], l = Math.hypot(n[0], n[1], n[2]) || 1, w = (K.rnd() - 0.5) * 0.12; hair.push({ g: K.tube([o, [o[0] + n[0] / l * L * 0.5 + w, o[1] + n[1] / l * L * 0.5, o[2] + n[2] / l * L * 0.5], [o[0] + n[0] / l * L - w, o[1] + n[1] / l * L + w, o[2] + n[2] / l * L]], 0.011, 10, false, 5) }); }
    A.body("capsule", hair, { color: 0x86c46a, edge: 0x86c46a, rim: 0x2f5a24, plane: A.shellPlane("capsule") }, false);
    const f = []; for (let i = 0; i <= 14; i++) f.push([1.72 + i * 0.115, -0.1 - 0.02 * i + 0.17 * Math.sin(i * 0.95) * Math.min(1, i / 4), -0.1]);
    A.body("flagellum", [{ g: K.tube(f, 0.038, 130, false, 9) }, { g: K.place(K.ball(0.085, 3), 1.8, -0.1, -0.1) }], { color: 0xc0892e, edge: 0xc0892e, rim: 0x5e4014, scale: 16, bump: 0.02 });
    const dna = [];
    for (let k = 0; k < 5; k++) { const pts = [], n = 60, w = k * 1.26; for (let i = 0; i < n; i++) { const t = i / n * TAU, x = 0.66 * Math.sin(t + w) + 0.07 * Math.sin(7 * t + w), h = 0.27 * Math.sqrt(1 - Math.pow(x / 0.84, 2)); pts.push([x - 0.12, h * (0.7 * Math.sin((5 + k % 3) * t + w * 2) + 0.3 * Math.cos(11 * t + w)), 0.06 + 0.1 * Math.cos((6 + k % 2) * t + w)]); } dna.push({ g: K.tube(pts, 0.015, 300, true, 5) }); }
    A.body("nucleoid", dna, { color: 0xe39a34, edge: 0xffd58a, rim: 0x6a4410, gel: U.gel, rough: 0.35 });
    const ring = (x, y, r) => { const pts = []; for (let i = 0; i < 24; i++) { const t = i / 24 * TAU; pts.push([x + Math.cos(t) * r, y + Math.sin(t) * r * 0.75 + 0.008 * Math.sin(t * 6), 0.03 + 0.01 * Math.sin(t * 5)]); } return { g: K.tube(pts, 0.014, 90, true, 6) }; };
    A.body("plasmid", [ring(1.0, 0.26, 0.13), ring(-1.18, -0.2, 0.14), ring(0.92, -0.32, 0.1)], { color: 0xf2c56a, edge: 0xffe2a4, rim: 0x6a4410, gel: U.gel });
    const rb = ribosomes(A, [], 230, [1.6, 0.66, 3.2], [[-0.12, 0, 0.8, 0.32], [1.0, 0.26, 0.17, 0.14], [-1.18, -0.2, 0.18, 0.15], [0.92, -0.32, 0.14, 0.11]], [0.9, 0]);
    A.anchor("ribosome", rb); A.anchor("nucleoid", [-0.12, 0.1, 0.18]); A.anchor("plasmid", [1.0, 0.36, 0.05]); A.anchor("cytoplasm", [-0.9, 0.42, 0]); A.anchor("flagellum", [2.5, -0.15, -0.06]);
  }

  /* ------------------------------- registry ------------------------------- */
  const PARTS = {
    p: [part("wall", { rim: 0.375, at: 0, cut: 0.62, zoom: 0.7 }), part("plasmo", { at: 0, cut: 0.62, out: [-1, 0, 0], zoom: 0.5, view: [-1.05, 1.35] }), part("membrane", { rim: 0.47, at: 0.13, cut: 0.32, zoom: 0.8 }), part("cytoplasm", { rim: 0, at: 0.3, cut: 0.5, zoom: 0.8 }),
      part("vacuole", { at: 0.45, cut: 1, zoom: 0.72 }), part("nucleus", { at: 0.5, cut: 0.92, zoom: 0.5 }), part("pore", { at: 0.5, cut: 0.7, zoom: 0.34 }), part("chromatin", { at: 0.86, cut: 0.92, zoom: 0.38 }), part("nucleolus", { at: 0.86, cut: 0.92, zoom: 0.36 }),
      part("rer", { at: 0.55, cut: 0.9, zoom: 0.46 }), part("ser", { at: 0.55, cut: 0.9, zoom: 0.46 }), part("ribosome", { at: 0.6, cut: 0.9, zoom: 0.36 }), part("vesicle", { at: 0.6, cut: 0.9, zoom: 0.4 }), part("golgi", { at: 0.55, cut: 0.9, zoom: 0.44 }),
      part("mito", { at: 0.55, cut: 0.9, zoom: 0.4 }), part("cristae", { at: 0.76, cut: 0.9, zoom: 0.32 }), part("chloro", { at: 0.55, cut: 0.9, zoom: 0.42 }), part("grana", { at: 0.76, cut: 0.9, zoom: 0.33 }), part("stroma", { at: 0.76, cut: 0.9, zoom: 0.33 })],
    a: [part("membrane", { rim: 0.6, at: 0, cut: 0.4, zoom: 0.8 }), part("cytoplasm", { rim: 0, at: 0.16, cut: 0.5, zoom: 0.8 }), part("nucleus", { at: 0.5, cut: 0.92, zoom: 0.5 }), part("pore", { at: 0.5, cut: 0.7, zoom: 0.36 }), part("chromatin", { at: 0.86, cut: 0.92, zoom: 0.4 }), part("nucleolus", { at: 0.86, cut: 0.92, zoom: 0.38 }),
      part("rer", { at: 0.55, cut: 0.9, zoom: 0.46 }), part("ser", { at: 0.55, cut: 0.9, zoom: 0.46 }), part("ribosome", { at: 0.6, cut: 0.9, zoom: 0.36 }), part("vesicle", { at: 0.6, cut: 0.9, zoom: 0.4 }), part("golgi", { at: 0.55, cut: 0.9, zoom: 0.46 }), part("lysosome", { at: 0.6, cut: 0.9, zoom: 0.4 }),
      part("mito", { at: 0.55, cut: 0.9, zoom: 0.42 }), part("cristae", { at: 0.76, cut: 0.9, zoom: 0.32 }), part("vacuoleA", { at: 0.6, cut: 0.9, zoom: 0.42 })],
    b: [part("capsule", { rim: 0.6, at: 0, cut: 0.4, zoom: 0.8 }), part("bwall", { rim: 0.42, at: 0.13, cut: 0.62, zoom: 0.7 }), part("membrane", { rim: 0.3, at: 0.24, cut: 0.62, zoom: 0.7 }), part("cytoplasm", { rim: 0, at: 0.34, cut: 0.62, zoom: 0.7 }),
      part("nucleoid", { at: 0.55, cut: 0.9, zoom: 0.55 }), part("plasmid", { at: 0.6, cut: 0.9, zoom: 0.42 }), part("ribosome", { at: 0.6, cut: 0.9, zoom: 0.4 }), part("flagellum", { at: 0, cut: 0.62, out: [0, -0.2, 1], zoom: 0.7 })]
  };
  const MODELS = {
    p: { label: ["Plant", "पादप"], half: [PLANT.a, PLANT.b, PLANT.c], parts: PARTS.p, build: plantCell,
      intro: ["A plant cell. Move the slider to open the wall, then the membrane, then the organelles.", "पादप कोशिका। स्लाइडर से पहले भित्ति, फिर झिल्ली, फिर कोशिकांग खोलें।"],
      stages: [[0, "Closed: cell wall", "बंद: कोशिका भित्ति"], [0.1, "Wall opened", "भित्ति खुली"], [0.24, "Membrane opened", "झिल्ली खुली"], [0.34, "Cytoplasm receding", "कोशिकाद्रव्य हट रहा है"], [0.66, "Organelles opening", "कोशिकांग खुल रहे हैं"], [0.82, "Nucleus opened", "केंद्रक खुला"], [0.95, "Vacuole opened", "रिक्तिका खुली"]] },
    a: { label: ["Animal", "जन्तु"], half: [ANIMAL.a, ANIMAL.b, ANIMAL.c], parts: PARTS.a, build: animalCell,
      intro: ["An animal cell. It has no cell wall, so the flexible membrane is its only outer boundary.", "जन्तु कोशिका। इसमें भित्ति नहीं होती; लचीली झिल्ली ही इसकी एकमात्र बाहरी सीमा है।"],
      stages: [[0, "Closed: cell membrane", "बंद: कोशिका झिल्ली"], [0.1, "Membrane opened", "झिल्ली खुली"], [0.24, "Cytoplasm receding", "कोशिकाद्रव्य हट रहा है"], [0.66, "Organelles opening", "कोशिकांग खुल रहे हैं"], [0.82, "Nucleus opened", "केंद्रक खुला"]] },
    b: { label: ["Bacterium", "जीवाणु"], half: [BACT.a * 1.32, BACT.b * 1.3, BACT.c], parts: PARTS.b, build: bacterium,
      intro: ["A bacterium, a prokaryotic cell. Open it and look for a nucleus: there is none.", "जीवाणु, एक प्रोकैरियोटिक कोशिका। इसे खोलकर केंद्रक ढूँढें: वह नहीं मिलेगा।"],
      stages: [[0, "Closed: capsule", "बंद: कैप्सूल"], [0.1, "Capsule opened", "कैप्सूल खुला"], [0.24, "Wall opened", "भित्ति खुली"], [0.34, "Membrane opened", "झिल्ली खुली"], [0.6, "Nucleoid exposed", "न्यूक्लिऑइड दिख रहा है"]] }
  };
  /* one entry per chapter section: which cells, where to start, what to tour */
  const inner = ["nucleus", "pore", "chromatin", "nucleolus"], ship = ["rer", "ribosome", "ser", "vesicle", "golgi", "lysosome"];
  const LABS = {
    cells: { models: ["p", "a"] },
    animal: { models: ["a", "p"], start: "membrane" },
    plant: { models: ["p", "a"], start: "wall" },
    prokaryote: { models: ["b", "a", "p"] },
    wall: { models: ["p", "a"], start: "vacuole", tour: { p: ["wall", "plasmo", "membrane", "cytoplasm", "vacuole"], a: ["membrane", "cytoplasm", "vacuoleA"] } },
    nucleus: { models: ["a", "p"], start: "nucleus", near: true, tour: { a: inner, p: inner } },
    energy: { models: ["p", "a"], start: "mito", near: true, tour: { p: ["mito", "cristae", "chloro", "grana", "stroma"], a: ["mito", "cristae"] } },
    /* Tissues 3.2: rigid walled cell against flexible wall-free cell */
    firm: { models: ["p", "a"], start: "wall", tour: { p: ["wall", "membrane", "vacuole", "chloro"], a: ["membrane", "cytoplasm", "nucleus", "mito"] } },
    ship: { models: ["a", "p"], start: "rer", near: true, tour: { a: ship, p: ship } }
  };
  return {
    mount(body, lab, lost) {
      const L = LABS[lab]; if (!L) return null;
      const models = {}; L.models.forEach(k => { models[k] = MODELS[k]; });
      return EVCUT.mount(body, { models, start: L.start, near: L.near, tour: L.tour, lost,
        cap: BI("Illustrative model · colours and sizes are not real", "सांकेतिक मॉडल · रंग व आकार वास्तविक नहीं") });
    },
    data: { T, MODELS, LABS }
  };
})();
