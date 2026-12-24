/* ==========================================================================
   Chapter "Tissues" models for EVCUT.
   Each one follows a plate or table of the chapter: 3.4 root and shoot tips,
   3.12 stem section, 3.14–3.16 simple tissues, 3.17–3.18 xylem and phloem,
   3.23 and Table 3.2 epithelia, 3.25 blood, 3.30 skeletal muscle, 3.34 neuron.
   Part texts follow the chapter's own captions. Illustrative, not to scale.
   ========================================================================== */
EVCUT.books.tissues = (() => {
  const { sin, cos, PI, hypot, abs, sqrt, min, max, floor, round, exp, pow, atan2 } = Math, TAU = PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v));
  const step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ------------------------------ part texts ------------------------------ */
  const T = {
    /* growing tips */
    rootcap: { en: "Root cap", hi: "मूलगोप",
      d: ["A loose cover of cells over the very tip. Its outer cells wear away as the root pushes through soil and are replaced from inside.",
          "जड़ के सिरे को ढकने वाली कोशिकाओं की टोपी। मिट्टी में बढ़ते समय इसकी बाहरी कोशिकाएँ घिसती हैं और भीतर से नई बनती रहती हैं।"],
      job: ["Protects the dividing cells", "विभाजित होती कोशिकाओं की रक्षा"] },
    apical: { en: "Apical meristem", hi: "शीर्षस्थ विभज्योतक",
      d: ["Small, thin-walled cells packed without gaps. They have dense cytoplasm and generally no vacuole, and they keep dividing.",
          "छोटी, पतली भित्ति वाली और बिना रिक्त स्थान के सटी कोशिकाएँ। इनका कोशिकाद्रव्य सघन होता है, रिक्तिका प्रायः नहीं होती और ये निरंतर विभाजित होती हैं।"],
      job: ["Adds cells for growth in length", "लंबाई में वृद्धि के लिए नई कोशिकाएँ बनाना"] },
    bignuc: { en: "Large nucleus", hi: "बड़ा केंद्रक", sub: "apical",
      d: ["Each meristem cell has a large, clear nucleus that fills much of the cell.",
          "विभज्योतक की हर कोशिका में बड़ा और स्पष्ट केंद्रक होता है, जो कोशिका का बड़ा भाग घेरता है।"],
      job: ["Directs the rapid divisions", "तीव्र विभाजन का निर्देशन"] },
    divide: { en: "Dividing cells", hi: "विभाजित होती कोशिकाएँ", sub: "apical",
      d: ["Here the chromosomes are visible: some are lined up in the middle, others are being pulled apart into two sets.",
          "यहाँ गुणसूत्र दिखाई देते हैं: कुछ कोशिका के बीच पंक्ति में हैं और कुछ दो समूहों में अलग हो रहे हैं।"],
      job: ["One cell becomes two", "एक कोशिका से दो कोशिकाएँ बनना"] },
    elong: { en: "Region of elongation", hi: "दीर्घीकरण क्षेत्र",
      d: ["Older cells above the meristem stop dividing, take in water and become longer. Vacuoles appear in them.",
          "विभज्योतक से ऊपर की पुरानी कोशिकाएँ विभाजन रोककर जल लेती हैं और लंबी हो जाती हैं। इनमें रिक्तिकाएँ बनने लगती हैं।"],
      job: ["Pushes the tip forward", "सिरे को आगे बढ़ाना"] },
    strand: { en: "Young vascular strand", hi: "नवीन संवहन ऊतक",
      d: ["Cells in the centre become narrow and long. They are changing into xylem and phloem: this change is differentiation.",
          "केंद्र की कोशिकाएँ पतली और लंबी होती जाती हैं। वे जाइलम और फ्लोएम में बदल रही हैं: यही परिवर्तन विभेदन है।"],
      job: ["Will carry water and food", "आगे चलकर जल और भोजन का परिवहन"] },
    hair: { en: "Root hairs", hi: "मूलरोम",
      d: ["Slender outgrowths of epidermal cells, above the growing region. Each hair is part of a single cell.",
          "वृद्धि-क्षेत्र के ऊपर एपिडर्मिस की कोशिकाओं के पतले प्रवर्ध। हर रोम एक ही कोशिका का भाग होता है।"],
      job: ["Enlarge the surface that absorbs water", "जल सोखने वाली सतह को बढ़ाना"] },
    primord: { en: "Leaf primordia", hi: "पर्ण आद्यक",
      d: ["Small bulges on the sides of the dome. Each one is the beginning of a new leaf.",
          "गुंबद के किनारों पर छोटे उभार। हर उभार एक नई पत्ती की शुरुआत है।"],
      job: ["Grow into leaves", "पत्तियों में विकसित होना"] },
    yleaf: { en: "Young leaves", hi: "नवीन पत्तियाँ",
      d: ["Leaves formed a little earlier. They curve over the tip and cover it.",
          "कुछ पहले बनी पत्तियाँ, जो सिरे के ऊपर मुड़कर उसे ढक लेती हैं।"],
      job: ["Shelter the delicate tip", "कोमल शीर्ष की रक्षा"] },
    bud: { en: "Axillary bud", hi: "कक्षीय कलिका",
      d: ["A small dome of dividing cells left behind in the angle between a leaf and the stem.",
          "पत्ती और तने के बीच के कोण में छूटा, विभाजित होने वाली कोशिकाओं का छोटा गुंबद।"],
      job: ["Can grow into a branch", "शाखा में विकसित हो सकना"] },
    /* stem */
    cuticle: { en: "Cuticle", hi: "क्यूटिकल",
      d: ["A thin waxy, waterproof layer on the outside of the epidermis.",
          "एपिडर्मिस के बाहर मोम जैसी पतली, जलरोधी परत।"],
      job: ["Reduces loss of water", "जल की हानि घटाना"] },
    epiderm: { en: "Epidermis", hi: "एपिडर्मिस",
      d: ["A single layer of closely fitted cells that covers the stem. Fine hairs grow from it.",
          "तने को ढकने वाली, कसकर जुड़ी कोशिकाओं की एकल परत। इससे महीन रोम निकलते हैं।"],
      job: ["Protection", "सुरक्षा"] },
    collen: { en: "Collenchyma", hi: "कोलेन्काइमा",
      d: ["Living cells below the epidermis whose walls are thickened with pectin at the corners. They can stretch as the stem grows.",
          "एपिडर्मिस के नीचे की जीवित कोशिकाएँ, जिनकी भित्तियाँ कोनों पर पेक्टिन से मोटी होती हैं। तना बढ़ने पर ये खिंच सकती हैं।"],
      job: ["Flexible support: the stem bends without breaking", "लचीला सहारा: तना टूटे बिना मुड़ता है"] },
    paren: { en: "Parenchyma", hi: "पैरेन्काइमा",
      d: ["Living, thin-walled cells, loosely packed. It fills the space between the other tissues. Green ones contain chloroplasts.",
          "पतली भित्ति वाली, ढीली जुड़ी जीवित कोशिकाएँ। यह अन्य ऊतकों के बीच का स्थान भरता है। हरी कोशिकाओं में क्लोरोप्लास्ट होते हैं।"],
      job: ["Stores food; photosynthesis in green parts", "भोजन का संचय; हरे भागों में प्रकाश-संश्लेषण"] },
    scler: { en: "Sclerenchyma", hi: "स्क्लेरेन्काइमा",
      d: ["Fibres with thick walls hardened by lignin. Here they form a cap on the outer side of each vascular bundle.",
          "लिग्निन से कठोर हुई मोटी भित्ति वाले रेशे। यहाँ ये हर संवहन-पुल के बाहरी सिरे पर टोपी बनाते हैं।"],
      job: ["Strength and stiffness", "मज़बूती और कठोरता"] },
    phloem: { en: "Phloem", hi: "फ्लोएम",
      d: ["The outer part of each vascular bundle. Its sieve tubes and companion cells are living.",
          "हर संवहन-पुल का बाहरी भाग। इसकी चालनी नलिकाएँ और सहचर कोशिकाएँ जीवित होती हैं।"],
      job: ["Carries food from the leaves", "पत्तियों से भोजन ले जाना"] },
    cambium: { en: "Lateral meristem (cambium)", hi: "पार्श्व विभज्योतक (केम्बियम)",
      d: ["A thin strip of flat dividing cells between phloem and xylem. New cells form on both sides of it.",
          "फ्लोएम और जाइलम के बीच चपटी, विभाजित होने वाली कोशिकाओं की पतली पट्टी। इसके दोनों ओर नई कोशिकाएँ बनती हैं।"],
      job: ["Growth in thickness (girth)", "मोटाई में वृद्धि"] },
    xylem: { en: "Xylem", hi: "जाइलम",
      d: ["The inner part of each vascular bundle. The wide holes are vessels: hollow tubes with thick lignified walls.",
          "हर संवहन-पुल का भीतरी भाग। चौड़े छेद वाहिकाएँ हैं: मोटी, लिग्निन-युक्त भित्ति वाली खोखली नलियाँ।"],
      job: ["Carries water upward; gives support", "जल ऊपर ले जाना; सहारा देना"] },
    pith: { en: "Pith", hi: "पिथ",
      d: ["The pale centre of the stem, made of large parenchyma cells.",
          "तने का हल्के रंग का केंद्रीय भाग, जो बड़ी पैरेन्काइमा कोशिकाओं से बना होता है।"],
      job: ["Storage", "संचय"] },
    /* the three simple tissues, close up */
    thin: { en: "Thin cell wall", hi: "पतली कोशिका भित्ति",
      d: ["A thin, flexible wall made of cellulose surrounds every living parenchyma cell.",
          "हर जीवित पैरेन्काइमा कोशिका को सेलूलोज़ की पतली, लचीली भित्ति घेरती है।"],
      job: ["Lets materials pass easily", "पदार्थों को आसानी से आने-जाने देना"] },
    vac: { en: "Large vacuole", hi: "बड़ी रिक्तिका",
      d: ["A sac of cell sap that fills most of the mature cell and pushes the cytoplasm to the edge.",
          "कोशिका रस की थैली, जो परिपक्व कोशिका का अधिकांश भाग भरती है और कोशिकाद्रव्य को किनारे कर देती है।"],
      job: ["Stores sap; keeps the cell firm", "कोशिका रस का संचय; कोशिका को तना रखना"] },
    nuc: { en: "Nucleus", hi: "केंद्रक",
      d: ["It lies near the wall. A nucleus here shows that the cell is alive.",
          "यह भित्ति के पास रहता है। केंद्रक का होना बताता है कि कोशिका जीवित है।"],
      job: ["Controls the cell", "कोशिका का नियंत्रण"] },
    gap: { en: "Intercellular spaces", hi: "अंतःकोशिकीय रिक्त स्थान",
      d: ["Air spaces left at the corners because the cells are rounded. Collenchyma and sclerenchyma have almost none.",
          "कोशिकाएँ गोल होने से कोनों पर बचे वायु-रिक्त स्थान। कोलेन्काइमा और स्क्लेरेन्काइमा में ये लगभग नहीं होते।"],
      job: ["Exchange of gases", "गैसों का विनिमय"] },
    chlp: { en: "Chloroplasts", hi: "क्लोरोप्लास्ट",
      d: ["Found in the parenchyma of green parts, which is then called chlorenchyma. Storage cells do not have them.",
          "ये हरे भागों के पैरेन्काइमा में होते हैं, जिसे तब क्लोरेन्काइमा कहते हैं। संचय करने वाली कोशिकाओं में ये नहीं होते।"],
      job: ["Photosynthesis", "प्रकाश-संश्लेषण"] },
    corner: { en: "Thick corners", hi: "मोटे कोने",
      d: ["Pectin and cellulose collect where cells meet, so the wall is thick at the corners and thin elsewhere.",
          "जहाँ कोशिकाएँ मिलती हैं वहाँ पेक्टिन और सेलूलोज़ जमा होते हैं। इसलिए भित्ति कोनों पर मोटी और बाकी जगह पतली रहती है।"],
      job: ["Support that can still bend", "ऐसा सहारा जो मुड़ भी सके"] },
    living: { en: "Living cell", hi: "जीवित कोशिका",
      d: ["The cells are long and stay alive at maturity. They stretch as the young stem or leaf stalk grows.",
          "ये कोशिकाएँ लंबी होती हैं और परिपक्व होने पर भी जीवित रहती हैं। नया तना या पर्णवृंत बढ़ने पर ये खिंचती हैं।"],
      job: ["Grows with the plant", "पादप के साथ बढ़ना"] },
    lignin: { en: "Thick lignified wall", hi: "मोटी लिग्निन-युक्त भित्ति",
      d: ["Wall laid down in layers and hardened by lignin, the substance that also strengthens wood.",
          "परतों में जमी भित्ति, जिसे लिग्निन कठोर बनाता है। यही पदार्थ लकड़ी को भी मज़बूत बनाता है।"],
      job: ["Strength and rigidity", "मज़बूती और दृढ़ता"] },
    lumen: { en: "Narrow empty lumen", hi: "संकरा खाली ल्यूमेन",
      d: ["The small hollow left inside. Most of these cells are dead at maturity, so there is no nucleus or cytoplasm.",
          "भीतर बचा छोटा खोखला स्थान। परिपक्व होने पर अधिकांश कोशिकाएँ मृत होती हैं, इसलिए इनमें केंद्रक या कोशिकाद्रव्य नहीं होता।"],
      job: ["The dead wall alone gives support", "मृत कोशिका की भित्ति ही सहारा देती है"] },
    taper: { en: "Tapering fibre ends", hi: "रेशों के नुकीले सिरे",
      d: ["The long fibres are pointed and overlap one another, like the fibres of coconut husk.",
          "लंबे रेशों के सिरे नुकीले होते हैं और एक-दूसरे पर चढ़े रहते हैं, जैसे नारियल की जटा के रेशे।"],
      job: ["Resist pulling and bending", "खिंचाव और मोड़ को सहना"] },
    /* xylem and phloem */
    vessel: { en: "Vessel", hi: "वाहिका",
      d: ["A wide tube of dead cells joined end to end. The end walls are lost, so water has an open path.",
          "सिरे-से-सिरे जुड़ी मृत कोशिकाओं की चौड़ी नली। बीच की भित्तियाँ लुप्त हो जाती हैं, इसलिए जल को खुला मार्ग मिलता है।"],
      job: ["Main path of water", "जल का मुख्य मार्ग"] },
    pits: { en: "Pits and thickenings", hi: "गर्त और भित्ति के उभार", sub: "vessel",
      d: ["Raised rings of lignin line the wall and stop the tube from collapsing. The small gaps between them are pits.",
          "भित्ति पर लिग्निन के उभरे छल्ले नली को पिचकने से रोकते हैं। इनके बीच के छोटे छिद्र गर्त कहलाते हैं।"],
      job: ["Water passes sideways through pits", "गर्तों से जल बगल की कोशिकाओं में जाना"] },
    tracheid: { en: "Tracheid", hi: "ट्रैकिड",
      d: ["A long, narrow dead cell with pointed ends and pitted lignified walls.",
          "लंबी, संकरी और नुकीले सिरों वाली मृत कोशिका, जिसकी लिग्निन-युक्त भित्ति में गर्त होते हैं।"],
      job: ["Carries water; gives support", "जल का संवहन; सहारा"] },
    xpar: { en: "Xylem parenchyma", hi: "जाइलम पैरेन्काइमा",
      d: ["The living cells of xylem. Vessels, tracheids and fibres are dead at maturity.",
          "जाइलम की जीवित कोशिकाएँ। वाहिकाएँ, ट्रैकिड और रेशे परिपक्व होने पर मृत होते हैं।"],
      job: ["Stores food", "भोजन का संचय"] },
    xfib: { en: "Xylem fibres", hi: "जाइलम रेशे",
      d: ["Thin, pointed, thick-walled fibres of sclerenchyma beside the vessels.",
          "वाहिकाओं के पास स्क्लेरेन्काइमा के पतले, नुकीले और मोटी भित्ति वाले रेशे।"],
      job: ["Mechanical support", "यांत्रिक सहारा"] },
    sieve: { en: "Sieve tube", hi: "चालनी नलिका",
      d: ["A living column of long cells joined end to end. A mature sieve-tube cell has no nucleus.",
          "सिरे-से-सिरे जुड़ी लंबी जीवित कोशिकाओं की श्रृंखला। परिपक्व चालनी-नलिका कोशिका में केंद्रक नहीं होता।"],
      job: ["Carries food from source to sink", "स्रोत से सिंक तक भोजन ले जाना"] },
    plate: { en: "Sieve plate", hi: "चालनी-पट्टिका", sub: "sieve",
      d: ["The end wall between two cells of the tube, with many pores like a sieve.",
          "नलिका की दो कोशिकाओं के बीच की भित्ति, जिसमें चालनी जैसे अनेक छिद्र होते हैं।"],
      job: ["Food solution passes through the pores", "छिद्रों से भोजन का घोल आगे जाना"] },
    comp: { en: "Companion cell", hi: "सहचर कोशिका",
      d: ["A narrow living cell beside each sieve-tube cell. Its large nucleus also serves its neighbour.",
          "हर चालनी-नलिका कोशिका के पास की संकरी जीवित कोशिका। इसका बड़ा केंद्रक पड़ोसी कोशिका का भी काम सँभालता है।"],
      job: ["Loads sugar and helps the sieve tube", "शर्करा भरना और चालनी नलिका की सहायता"] },
    desmo: { en: "Plasmodesmata", hi: "प्लाज़्मोडेस्मेटा", sub: "comp",
      d: ["Fine channels through the wall that join a companion cell to its sieve tube.",
          "भित्ति के आर-पार महीन नलिकाएँ, जो सहचर कोशिका को चालनी नलिका से जोड़ती हैं।"],
      job: ["Exchange between the two cells", "दोनों कोशिकाओं के बीच आदान-प्रदान"] },
    ppar: { en: "Phloem parenchyma", hi: "फ्लोएम पैरेन्काइमा",
      d: ["Living thin-walled cells between the tubes.", "नलिकाओं के बीच पतली भित्ति वाली जीवित कोशिकाएँ।"],
      job: ["Stores food", "भोजन का संचय"] },
    pfib: { en: "Phloem fibres", hi: "फ्लोएम रेशे",
      d: ["Thick-walled fibres. They are the only dead cells of phloem.", "मोटी भित्ति वाले रेशे। फ्लोएम में केवल यही कोशिकाएँ मृत होती हैं।"],
      job: ["Mechanical support", "यांत्रिक सहारा"] },
    /* epithelia */
    tall: { en: "Columnar cells", hi: "स्तंभाकार कोशिकाएँ",
      d: ["One layer of tall, pillar-like cells joined tightly side by side. They line the small intestine.",
          "एक-दूसरे से कसकर जुड़ी, खंभे जैसी लंबी कोशिकाओं की एकल परत। यह छोटी आँत की भीतरी सतह बनाती है।"],
      job: ["Absorption of digested food", "पचे भोजन का अवशोषण"] },
    villi: { en: "Microvilli", hi: "सूक्ष्मांकुर",
      d: ["Thousands of tiny finger-like projections on the free surface of the cells.",
          "कोशिकाओं की खुली सतह पर उँगली जैसे हज़ारों सूक्ष्म उभार।"],
      job: ["Make the absorbing surface larger", "अवशोषण की सतह बढ़ाना"] },
    goblet: { en: "Goblet cell", hi: "प्यालिका कोशिका",
      d: ["A cup-shaped cell among the absorbing cells, filled with mucus.",
          "अवशोषी कोशिकाओं के बीच प्याले जैसी कोशिका, जो श्लेष्मा से भरी रहती है।"],
      job: ["Releases mucus that protects the surface", "सतह की रक्षा के लिए श्लेष्मा छोड़ना"] },
    tight: { en: "Tight junctions", hi: "सघन संधियाँ",
      d: ["Seals between neighbouring cells, close to the free surface.",
          "खुली सतह के पास पड़ोसी कोशिकाओं को आपस में सील करने वाले जोड़।"],
      job: ["Nothing leaks between the cells", "कोशिकाओं के बीच से रिसाव रोकना"] },
    enuc: { en: "Nucleus", hi: "केंद्रक",
      d: ["Every cell has one. Its shape follows the cell: long in tall cells, flat in flat cells.",
          "हर कोशिका में एक होता है। इसका आकार कोशिका जैसा होता है: लंबी कोशिका में लंबा, चपटी में चपटा।"],
      job: ["Controls the cell", "कोशिका का नियंत्रण"] },
    base: { en: "Basement membrane", hi: "आधार झिल्ली",
      d: ["A thin non-living layer on which the whole epithelium rests.",
          "पतली निर्जीव परत, जिस पर पूरी उपकला टिकी रहती है।"],
      job: ["Anchors the cells to the tissue below", "कोशिकाओं को नीचे के ऊतक से बाँधना"] },
    conn: { en: "Connective tissue below", hi: "नीचे का संयोजी ऊतक",
      d: ["Loose fibres and scattered cells under the epithelium.",
          "उपकला के नीचे ढीले रेशे और बिखरी कोशिकाएँ।"],
      job: ["Supports and nourishes the epithelium", "उपकला को सहारा और पोषण देना"] },
    capil: { en: "Blood capillary", hi: "रक्त-केशिका",
      d: ["Epithelium has no blood vessels of its own. Food and oxygen reach it from capillaries below.",
          "उपकला में अपनी रक्त-वाहिकाएँ नहीं होतीं। भोजन और ऑक्सीजन नीचे की केशिकाओं से पहुँचते हैं।"],
      job: ["Supplies the cells above", "ऊपर की कोशिकाओं को आपूर्ति"] },
    layers: { en: "Upper flat cells", hi: "ऊपर की चपटी कोशिकाएँ",
      d: ["Many layers, flatter towards the surface. Worn-out cells are lost from the top. Found in the skin, mouth and food pipe.",
          "अनेक परतें, जो सतह की ओर चपटी होती जाती हैं। घिसी कोशिकाएँ ऊपर से झड़ती हैं। ये त्वचा, मुख और ग्रासनली में होती हैं।"],
      job: ["Protect against rubbing and germs", "रगड़ और रोगाणुओं से सुरक्षा"] },
    basal: { en: "Basal cells", hi: "आधार की कोशिकाएँ",
      d: ["The lowest layer. Its cells divide and push new cells upward.",
          "सबसे नीचे की परत। इसकी कोशिकाएँ विभाजित होकर नई कोशिकाओं को ऊपर भेजती हैं।"],
      job: ["Replace the lost cells", "झड़ी कोशिकाओं की पूर्ति"] },
    squam: { en: "Thin flat cells", hi: "पतली चपटी कोशिकाएँ",
      d: ["One layer of very thin cells, as in the air sacs of the lungs and the lining of blood vessels.",
          "बहुत पतली कोशिकाओं की एकल परत, जैसी फेफड़ों के वायुकोशों और रक्त-वाहिकाओं के अस्तर में होती है।"],
      job: ["Quick exchange by diffusion", "विसरण से शीघ्र विनिमय"] },
    gland: { en: "Gland cells", hi: "ग्रंथि कोशिकाएँ",
      d: ["Cube-like cells arranged around a small hollow, as in salivary and sweat glands.",
          "छोटी गुहा के चारों ओर लगी घनाकार कोशिकाएँ, जैसी लार और स्वेद ग्रंथियों में होती हैं।"],
      job: ["Make and release useful substances", "उपयोगी पदार्थ बनाना और छोड़ना"] },
    grain: { en: "Secretory granules", hi: "स्रावी कणिकाएँ",
      d: ["Small packets of the product, waiting inside the cell to be released.",
          "उत्पाद की छोटी थैलियाँ, जो छोड़े जाने तक कोशिका के भीतर रहती हैं।"],
      job: ["Hold the secretion", "स्राव को रखना"] },
    duct: { en: "Duct", hi: "वाहिनी",
      d: ["A narrow passage from the gland to the surface, lined by small cube-like cells.",
          "ग्रंथि से सतह तक का संकरा मार्ग, जिसे छोटी घनाकार कोशिकाएँ घेरती हैं।"],
      job: ["Carries the secretion out", "स्राव को बाहर ले जाना"] },
    sense: { en: "Receptor cells", hi: "ग्राही कोशिकाएँ",
      d: ["Special cells that detect a stimulus. These are hair cells, as in the inner ear.",
          "उद्दीपन को पहचानने वाली विशेष कोशिकाएँ। ये रोम-कोशिकाएँ हैं, जैसी आंतरिक कर्ण में होती हैं।"],
      job: ["Detect sound, smell or taste", "ध्वनि, गंध या स्वाद को पहचानना"] },
    cilia: { en: "Hair-like projections", hi: "रोम जैसे प्रवर्ध",
      d: ["Fine projections on the free end of each receptor cell. They bend when they are disturbed.",
          "हर ग्राही कोशिका के खुले सिरे पर महीन प्रवर्ध, जो हलचल होने पर मुड़ते हैं।"],
      job: ["Receive the stimulus", "उद्दीपन ग्रहण करना"] },
    prop: { en: "Supporting cells", hi: "सहारा देने वाली कोशिकाएँ",
      d: ["Column-like cells that stand between the receptor cells.",
          "ग्राही कोशिकाओं के बीच खड़ी स्तंभ जैसी कोशिकाएँ।"],
      job: ["Hold the receptor cells in place", "ग्राही कोशिकाओं को स्थान पर रखना"] },
    wire: { en: "Nerve fibres", hi: "तंत्रिका तंतु",
      d: ["Fibres that touch the base of the receptor cells and lead towards the brain.",
          "ग्राही कोशिकाओं के आधार से लगे तंतु, जो मस्तिष्क की ओर जाते हैं।"],
      job: ["Carry the message to the brain", "संदेश मस्तिष्क तक ले जाना"] },
    /* blood */
    vwall: { en: "Vessel wall", hi: "वाहिका की भित्ति",
      d: ["Blood flows inside vessels. Thin flat epithelial cells line the inside.",
          "रक्त वाहिकाओं के भीतर बहता है। भीतरी सतह पर पतली, चपटी उपकला कोशिकाएँ होती हैं।"],
      job: ["Keeps the blood flowing in its path", "रक्त को अपने मार्ग में बहाना"] },
    plasma: { en: "Plasma", hi: "प्लाज़्मा",
      d: ["The liquid, non-living matrix of blood. It makes up about 55 per cent of the blood.",
          "रक्त की तरल, निर्जीव आधात्री। यह रक्त का लगभग 55 प्रतिशत भाग होता है।"],
      job: ["Carries food, wastes and hormones", "भोजन, अपशिष्ट और हार्मोन ले जाना"] },
    rbc: { en: "Red blood cells", hi: "लाल रक्त कोशिकाएँ",
      d: ["Discs that are thin in the middle, without a nucleus. They contain haemoglobin and live for about four months.",
          "बीच से पतली, केंद्रक-रहित चकतियाँ। इनमें हीमोग्लोबिन होता है और ये लगभग चार महीने जीवित रहती हैं।"],
      job: ["Carry oxygen", "ऑक्सीजन ले जाना"] },
    neut: { en: "White blood cell: neutrophil", hi: "श्वेत रक्त कोशिका: न्यूट्रोफिल",
      d: ["A cell with a nucleus of several lobes. White cells collect where there is an infection and form pus.",
          "कई पालियों वाले केंद्रक की कोशिका। संक्रमण के स्थान पर श्वेत कोशिकाएँ एकत्र होकर पूय बनाती हैं।"],
      job: ["Engulfs germs", "रोगाणुओं को निगलना"] },
    lymph: { en: "White blood cell: lymphocyte", hi: "श्वेत रक्त कोशिका: लसीकाणु",
      d: ["A smaller white cell. One round nucleus fills most of it.",
          "एक छोटी श्वेत कोशिका। एक गोल केंद्रक इसका अधिकांश भाग भरता है।"],
      job: ["Fights infection", "संक्रमण से लड़ना"] },
    platelet: { en: "Platelets", hi: "प्लेटलेट",
      d: ["Very small pieces of cells, without a nucleus.", "कोशिकाओं के बहुत छोटे टुकड़े, जिनमें केंद्रक नहीं होता।"],
      job: ["Help blood to clot at a wound", "घाव पर रक्त का थक्का जमाना"] },
    /* skeletal muscle */
    epim: { en: "Connective tissue covering", hi: "संयोजी ऊतक का आवरण",
      d: ["A smooth sheet of connective tissue around the whole muscle.",
          "पूरी पेशी के चारों ओर संयोजी ऊतक की चिकनी परत।"],
      job: ["Holds the bundles together", "बंडलों को साथ बाँधना"] },
    fasc: { en: "Bundle of fibres", hi: "रेशों का बंडल",
      d: ["Muscle fibres are grouped in bundles, each with its own thin wrapping.",
          "पेशी के रेशे बंडलों में बँधे होते हैं और हर बंडल की अपनी पतली परत होती है।"],
      job: ["Fibres of a bundle pull together", "बंडल के रेशे एक साथ खींचते हैं"] },
    fibre: { en: "Muscle fibre", hi: "पेशी रेशा",
      d: ["One long, cylindrical, unbranched cell with many nuclei.",
          "अनेक केंद्रकों वाली एक लंबी, बेलनाकार, अशाखित कोशिका।"],
      job: ["Contracts and relaxes", "संकुचन और शिथिलन"] },
    band: { en: "Light and dark bands", hi: "हल्की और गहरी पट्टियाँ", sub: "fibre",
      d: ["The bands repeat along the whole fibre. Because of them this muscle is called striated.",
          "ये पट्टियाँ पूरे रेशे पर दोहराई जाती हैं। इन्हीं के कारण इसे रेखित पेशी कहते हैं।"],
      job: ["Mark of the contracting parts", "संकुचन करने वाले भागों की पहचान"] },
    mnuc: { en: "Nuclei at the edge", hi: "किनारे पर केंद्रक",
      d: ["Each fibre has many flat nuclei, just below its outer membrane.",
          "हर रेशे में बाहरी झिल्ली के ठीक नीचे अनेक चपटे केंद्रक होते हैं।"],
      job: ["Control the long cell", "लंबी कोशिका का नियंत्रण"] },
    fibril: { en: "Myofibrils", hi: "मायोफिब्रिल",
      d: ["Thin threads that fill the fibre and lie side by side along its length.",
          "रेशे के भीतर भरे महीन तंतु, जो उसकी लंबाई में साथ-साथ रहते हैं।"],
      job: ["Shorten to produce the pull", "छोटे होकर खिंचाव पैदा करना"] },
    tendon: { en: "Tendon", hi: "कंडरा",
      d: ["Tough, cord-like connective tissue at the end of the muscle.",
          "पेशी के सिरे पर रस्सी जैसा मज़बूत संयोजी ऊतक।"],
      job: ["Joins muscle to bone and moves it", "पेशी को अस्थि से जोड़कर उसे चलाना"] },
    /* neuron */
    dend: { en: "Dendrites", hi: "डेन्ड्राइट",
      d: ["Short, branched processes around the cell body.", "कोशिका-काय के चारों ओर छोटे, शाखित प्रवर्ध।"],
      job: ["Receive signals from other neurons", "दूसरे न्यूरॉनों से संकेत ग्रहण करना"] },
    soma: { en: "Cell body", hi: "कोशिका-काय",
      d: ["The main part of the neuron, with the nucleus and most of the cytoplasm.",
          "न्यूरॉन का मुख्य भाग, जिसमें केंद्रक और अधिकांश कोशिकाद्रव्य होता है।"],
      job: ["Controls the activities of the cell", "कोशिका की क्रियाओं का नियंत्रण"] },
    nnuc: { en: "Nucleus", hi: "केंद्रक",
      d: ["A large round nucleus in the centre of the cell body. The dark spot in it is the nucleolus.",
          "कोशिका-काय के बीच बड़ा गोल केंद्रक। इसके भीतर का गहरा बिंदु केंद्रिका है।"],
      job: ["Keeps the DNA; directs the cell", "DNA को रखना; कोशिका का निर्देशन"] },
    axon: { en: "Axon", hi: "ऐक्सॉन",
      d: ["One long fibre that leaves the cell body.", "कोशिका-काय से निकलने वाला एक लंबा तंतु।"],
      job: ["Carries the message away from the cell body", "संदेश को कोशिका-काय से दूर ले जाना"] },
    myelin: { en: "Myelin sheath", hi: "माइलिन आवरण",
      d: ["Layers of fatty membrane wrapped around the axon, in separate pieces.",
          "ऐक्सॉन पर लिपटी वसायुक्त झिल्ली की परतें, जो अलग-अलग खंडों में होती हैं।"],
      job: ["Insulates; the message travels faster", "रोधन; संदेश अधिक तेज़ी से चलता है"] },
    node: { en: "Node of Ranvier", hi: "रैन्वियर की गाँठ",
      d: ["The short bare gap between two pieces of myelin.", "माइलिन के दो खंडों के बीच का छोटा खुला अंतराल।"],
      job: ["The signal jumps from gap to gap", "संकेत का एक अंतराल से दूसरे तक जाना"] },
    term: { en: "Axon terminals", hi: "ऐक्सॉन-अग्र",
      d: ["The branched end of the axon. Each branch ends in a small swelling.",
          "ऐक्सॉन का शाखित अंतिम सिरा। हर शाखा के अंत में छोटा उभार होता है।"],
      job: ["Pass the message to another neuron, muscle or gland", "संदेश को दूसरे न्यूरॉन, पेशी या ग्रंथि तक देना"] }
  };
  const part = (id, o) => Object.assign({ id }, T[id], o);

  /* -------------------------------- cells --------------------------------- */
  /* which model axis a long cell follows: (a, b) across, t along */
  const alongZ = (a, b, t) => [a, b, t], alongY = (a, b, t) => [a, t, b], alongX = (a, b, t) => [t, a, b];
  const ringed = (y, r, n, turn, s, o) => Array.from({ length: n }, (_, i) => { const a = (i + (turn || 0)) / n * TAU; return Object.assign({ x: cos(a) * r, y: sin(a) * r + y, s }, o); });
  /* give every seed the half planes towards its neighbours, shared by size;
     `hull` adds the outer boundary: it returns planes [nx, ny, distance] */
  function pack(seeds, far, hull) {
    seeds.forEach(s => {
      s.P = [];
      seeds.forEach(q => { const dx = q.x - s.x, dy = q.y - s.y, d = hypot(dx, dy); if (q !== s && d < far * (s.s + q.s)) s.P.push([dx / d, dy / d, d * s.s / (s.s + q.s)]); });
      if (hull) hull(s).forEach(h => { if (h[2] < s.s * 4) s.P.push(h); });
    });
    return seeds;
  }
  /* distance to the rounded cell edge at an angle; a low p makes a round space
     inside an angular cell, which is what thickens the corners */
  const edge = (c, w, p) => a => { const x = cos(a), y = sin(a); let k = pow(0.38 / c.s, p) * 1e-3; for (const n of c.P) { const q = (n[0] * x + n[1] * y) / max(0.008, n[2] - w); if (q > 0) k += pow(q, p); } return pow(k, -1 / p); };
  /* a long cell: that outline carried from z0 to z1 with rounded ends */
  function pod(K, c, o) {
    const nu = o.nu || 14, nv = o.nv || 7, z0 = c.z0 === undefined ? o.z0 : c.z0, z1 = c.z1 === undefined ? o.z1 : c.z1, g = o.end || 0, m = (z0 + z1) / 2, h = (z1 - z0) / 2 - g, q = o.q || 6, to = o.to || alongZ, f = edge(c, o.w || 0, o.p || 9);
    const R = Array.from({ length: nu + 1 }, (_, i) => f(i / nu * TAU));
    return K.grid(nu, nv, (u, v) => {
      const t = cos(v * PI), i = round(u * nu), k = R[i] * (o.shape ? o.shape(t) : pow(max(0, 1 - pow(abs(t), q)), 1 / q)), a = i / nu * TAU;
      return to(c.x + cos(a) * k, c.y + sin(a) * k, m + h * t);
    }, o.inside);
  }
  /* a closed ring of revolution around the y axis; prof = [[radius, y], …] */
  const lathe = (K, prof, nu) => { const n = prof.length, r = prof.concat([prof[0]]); return K.grid(nu || 48, n, (u, v) => { const p = r[round(v * n)], a = u * TAU; return [cos(a) * p[0], p[1], sin(a) * p[0]]; }); };
  /* rounded polyhedron cell from planes [nx, ny, nz, distance] about its centre */
  const facet = (P, w, p) => (x, y, z) => { let k = 1e-9; for (const n of P) { const q = (n[0] * x + n[1] * y + n[2] * z) / max(0.01, n[3] - w); if (q > 0) k += pow(q, p); } return pow(k, -1 / p); };
  const planes = (c, all, far) => all.filter(q => q !== c && hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < far).map(q => { const d = [q[0] - c[0], q[1] - c[1], q[2] - c[2]], l = hypot(d[0], d[1], d[2]); return [d[0] / l, d[1] / l, d[2] / l, l / 2]; });
  /* a branch that gets thinner along its path */
  function limb(K, pts, r0, r1, seg, rs) {
    rs = rs || 7; const g = K.tube(pts, 1, seg || 16, false, rs), p = g.attributes.position, w = rs + 1, n = p.count / w;
    for (let j = 0; j < n; j++) {
      const c = [0, 0, 0]; for (let i = 0; i < rs; i++) { c[0] += p.getX(j * w + i) / rs; c[1] += p.getY(j * w + i) / rs; c[2] += p.getZ(j * w + i) / rs; }
      const r = typeof r0 === "function" ? r0(j / (n - 1)) : lerp(r0, r1, j / (n - 1));
      for (let i = 0; i < w; i++) { const k = j * w + i; p.setXYZ(k, c[0] + (p.getX(k) - c[0]) * r, c[1] + (p.getY(k) - c[1]) * r, c[2] + (p.getZ(k) - c[2]) * r); }
    }
    return g;
  }
  const on = (l, o) => Object.assign({ plane: l, gel: l.deep }, o);
  const item = g => ({ g });

  /* walled cells: a closed outer wall and the hollow inside it */
  function walled(A, wall, room, cells, l, o) {
    const K = A.K, base = { z0: o.z0, z1: o.z1, to: o.to, nu: o.nu, nv: o.nv, q: o.q };
    A.body(wall, cells.map(c => item(pod(K, c, Object.assign({}, base, { w: o.gap || 0.003, p: o.po || 14 })))), { plane: l, color: o.wall, edge: o.edge, rim: o.rim, scale: o.scale || 14, amp: 0.2, bump: 0.02, rough: 0.55, sky: 0.1 });
    A.body(room, cells.map(c => item(pod(K, c, Object.assign({}, base, { w: (o.gap || 0.003) + (c.w || o.w), p: c.p || o.p, end: o.end || 0.04, inside: true })))), on(l, { color: o.room, edge: o.edge, rim: 0x0a1a18, back: wall, lip: 0.012, scale: 20, amp: 0.25, bump: 0.02, rough: 0.6, sky: 0.05 }));
  }
  const NUC = { color: 0x7a4bb5, edge: 0x9b72cf, rim: 0x3a2168, scale: 16, amp: 0.4, bump: 0.02, rough: 0.4 };
  const GREEN = { color: 0x4f9a2f, edge: 0x7fc255, rim: 0x1c4413, scale: 26, amp: 0.45, rough: 0.4 };

  /* 3.14 parenchyma: rounded cells that leave air spaces at their corners */
  function parenchyma(A) {
    const K = A.K, all = [];
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = 0; i < 5; i++) all.push([(i - 2) * 0.86 + (j ? 0.2 : -0.2) + (k ? 0.14 : 0) + (K.rnd() - 0.5) * 0.12, j * 0.82 + (k ? 0.1 * k : 0) + (K.rnd() - 0.5) * 0.1, k * 0.74]);
    const box = c => [[1, 0, 0, 2.28 - c[0]], [-1, 0, 0, 2.28 + c[0]], [0, 1, 0, 1.3 - c[1]], [0, -1, 0, 1.3 + c[1]], [0, 0, 1, 1.12 - c[2]], [0, 0, -1, 1.12 + c[2]]];
    const wall = A.layer({ until: 0.6, depth: 0.24 }), sap = A.layer({ from: 0.6, until: 0.86, lift: 0.02, depth: 0.16 }), core = A.layer({ from: 0.84, until: 0.97 });
    const out = [], room = [], vac = [[], []], nuc = [[], []], chl = [[], []], put = (g, c) => item(K.place(g, c[0], c[1], c[2]));
    const green = new Set([17, 18, 22, 23, 27, 28]);
    all.forEach((c, i) => {
      const P = planes(c, all, 1.35).concat(box(c)), mid = c[2] === 0, q = mid ? 0 : 1;
      out.push(put(K.radial(facet(P, 0.012, 7), 32, 16), c));
      if (c[2] < 0) return;
      room.push(put(K.radial(facet(P, 0.05, 6), 32, 16, true), c));
      const isGreen = green.has(i), v = facet(P, isGreen ? 0.2 : 0.13, 5), r = facet(P, 0.05, 6);
      vac[q].push(put(K.radial(v, 28, 14), c), put(K.radial(facet(P, isGreen ? 0.215 : 0.145, 5), 28, 14, true), c));
      const a = 0.6 + i * 2.1, x = cos(a), y = sin(a), d = r(x, y, 0) - 0.085;
      nuc[q].push(put(K.ball(0.088, 2), [c[0] + x * d, c[1] + y * d, c[2]]));
      if (i === 16) A.anchor("nuc", [c[0] + x * d, c[1] + y * d, 0.08]);
      if (isGreen) for (let n = 0; n < 26; n++) {
        const lay = n < 13 ? 0 : -0.55, b = (n % 13) / 13 * TAU + lay, s = lay ? 0.84 : 1, X = cos(b) * s, Y = sin(b) * s, D = (r(X, Y, lay) - 0.075);
        if (!lay && abs(((b - a) % TAU + TAU + PI) % TAU - PI) < 0.35) continue;
        chl[q].push(put(K.place(K.ell(0.088, 0.042, 0.07, 2, null, false, 12, 8), 0, 0, 0, b + PI / 2), [c[0] + X * D, c[1] + Y * D, c[2] + lay * D + (lay ? 0 : 0.01)]));
      }
      if (i === 17) A.anchor("chlp", [c[0], c[1] + r(0, 1, 0) - 0.075, 0.05]);
    });
    A.body("thin", out, { plane: wall, color: 0xb9d9c4, edge: 0xe4f2dc, rim: 0x3f7a68, scale: 9, amp: 0.16, bump: 0.02, rough: 0.45 });
    A.body("thin", room, on(wall, { color: 0x8dbfa9, edge: 0xe4f2dc, rim: 0x1c4a3e, lip: 0.02, scale: 26, amp: 0.24, bump: 0.02, rough: 0.5 }));
    [sap, wall].forEach((l, q) => {
      A.body("vac", vac[q], on(l, { color: 0x86bfe0, edge: 0xcdeafa, rim: 0x2f6f96, scale: 7, amp: 0.1, bump: 0.006, rough: 0.22, sky: 0.3, lip: 0.014 }));
      A.body("nuc", nuc[q], Object.assign({ plane: q ? wall : core }, NUC));
      if (chl[q].length) A.body("chlp", chl[q], Object.assign({ plane: q ? wall : A.whole }, GREEN));
    });
    A.anchor("vac", [all[21][0], all[21][1], -0.1]);
    { const c = all[15], r = facet(planes(c, all, 1.35).concat(box(c)), 0.03, 7), a = 2.5; A.anchor("thin", [c[0] + cos(a) * r(cos(a), sin(a), 0), c[1] + sin(a) * r(cos(a), sin(a), 0), 0.01], wall); }
    /* the widest air space near the middle: the point furthest from all walls */
    const mid = all.filter(c => c[2] === 0).map(c => [c, facet(planes(c, all, 1.35).concat(box(c)), 0.012, 7)]); let best = [-9];
    for (let x = -1.1; x < 0.6; x += 0.03) for (let y = -0.8; y < 0.8; y += 0.03) { const f = min(...mid.map(m => { const d = hypot(x - m[0][0], y - m[0][1]) || 1e-3; return d - m[1]((x - m[0][0]) / d, (y - m[0][1]) / d, 0); })); if (f > best[0]) best = [f, x, y]; }
    A.anchor("gap", [best[1], best[2], 0]);
  }

  /* 3.15 collenchyma: long living cells, walls thick only where cells meet */
  function collenchyma(A) {
    const K = A.K, seeds = [], a = 1.72, b = 1.38;
    for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) { const x = (i + (j & 1 ? 0.5 : 0)) * 0.43 + (K.rnd() - 0.5) * 0.07, y = j * 0.375 + (K.rnd() - 0.5) * 0.06; if (hypot(x / a, y / b) < 0.93) seeds.push({ x, y, s: 0.2 + K.rnd() * 0.035 }); }
    const hull = c => [-0.24, 0, 0.24].map(d => { const t = atan2(c.y / b, c.x / a) + d, X = cos(t) * a, Y = sin(t) * b, l = hypot(X / a / a, Y / b / b), n = [X / a / a / l, Y / b / b / l]; return [n[0], n[1], (X - c.x) * n[0] + (Y - c.y) * n[1]]; });
    pack(seeds, 1.45, hull);
    const l = A.layer({ until: 0.7, lift: 0.22, depth: 0.24 }), n = [], g = []; let grain = null;
    /* each column is two cells long, so the side cut shows cells end to end */
    const cells = []; seeds.forEach(c => { const m = -0.5 + K.rnd() * 0.36; cells.push(Object.assign({}, c, { z0: -1.14 + K.rnd() * 0.1, z1: m }), Object.assign({}, c, { z0: m + 0.004, z1: 1.12 - K.rnd() * 0.05 })); });
    walled(A, "corner", "living", cells, l, { w: 0.016, p: 3.1, po: 16, nu: 26, nv: 9, q: 12, end: 0.05, wall: 0x7cc4b4, edge: 0xc6f0df, rim: 0x2c6a60, room: 0x2f7f5c, scale: 11 });
    seeds.forEach((c, i) => {
      const f = edge(c, 0.03, 3.1), t = K.rnd() * TAU, r = f(t);
      n.push(item(K.place(K.ell(0.05, 0.05, 0.1, 2, null, false, 16, 10), c.x + cos(t) * (r - 0.05), c.y + sin(t) * (r - 0.05), 0.12)));
      for (let k = 0; k < 13; k++) { const u = t + 0.5 + K.rnd() * 5.2, z = [0.16, 0.0, -0.2, 0.55, -0.7][k % 5]; const X = c.x + cos(u) * (f(u) - 0.026), Y = c.y + sin(u) * (f(u) - 0.026); g.push(item(K.place(K.ell(0.042, 0.022, 0.05, 2, null, false, 9, 6), X, Y, z, u + PI / 2))); if (z > 0.1 && z < 0.2 && (!grain || hypot(X - 0.75, Y + 0.45) < hypot(grain[0] - 0.75, grain[1] + 0.45))) grain = [X, Y, z + 0.03]; }
      c.t = t; c.f = f;
    });
    A.body("nuc", n, Object.assign({ plane: A.whole }, NUC)); A.body("chlp", g, Object.assign({ plane: l }, GREEN));
    const at = (X, Y) => seeds.reduce((m, c) => hypot(c.x - X, c.y - Y) < hypot(m.x - X, m.y - Y) ? c : m), c = at(-0.45, 0.4), d = at(0.4, 0.05), e = at(-0.1, -0.5);
    /* the corner between three cells: where the outline of the wall is furthest */
    let far = [0]; for (let u = 0; u < TAU; u += 0.05) { const r = edge(c, 0, 14)(u); if (r > far[0]) far = [r, u]; }
    A.anchor("nuc", [d.x + cos(d.t) * (d.f(d.t) - 0.05), d.y + sin(d.t) * (d.f(d.t) - 0.05), 0.2]);
    A.anchor("corner", [c.x + cos(far[1]) * far[0], c.y + sin(far[1]) * far[0], 0.23], l); A.anchor("living", [e.x, e.y, 0.1], l); A.anchor("chlp", grain);
    A.anchorAt("side", "living", [0, 0.1, 0.3]); A.anchorAt("top", "living", [0.1, 0, 0.3]);
  }

  /* 3.16 sclerenchyma: spindle fibres, wall in layers, almost no space left */
  function sclerenchyma(A) {
    const K = A.K, main = [{ x: 0, y: 0 }].concat(ringed(0, 0.5, 6, 0.1), ringed(0, 0.96, 11, 0.3)), loose = ringed(0, 1.36, 25, 0.4), l = A.layer({ until: 0.62, lift: 0.5, depth: 0.5 });
    main.forEach((c, i) => { c.s = 0.235 + K.rnd() * 0.03; c.z0 = -2 + K.rnd() * 0.7; c.z1 = 1.55 - K.rnd() * 0.3; });
    loose.forEach(c => { c.s = 0.11 + K.rnd() * 0.04; c.z0 = -2.1 + K.rnd() * 0.5; c.z1 = -0.12 + K.rnd() * 0.5; c.x *= 1.06; c.y *= 0.95; });
    pack(main.concat(loose), 1.6, c => { const r = hypot(c.x, c.y) || 1; return [[c.x / r, c.y / r, (main.includes(c) ? 1.24 : 1.5) - r]]; });
    /* slim towards both ends; the wall layers follow the same outline */
    const shape = t => pow(max(0, 1 - pow(abs(t), 2.6)), 0.75), ring = (list, f, inside, nv) => list.map(c => item(pod(K, Object.assign({}, c, { P: c.P.map(n => [n[0], n[1], n[2] * f]) }), { p: lerp(2.4, 6, f), nu: 22, nv: nv || 16, shape, end: (1 - f) * 0.2, inside, w: 0.004 })));
    const gold = { plane: l, color: 0xb87d27, edge: 0xe3ac4c, rim: 0x5a3a0c, scale: 8, amp: 0.34, bump: 0.05, rough: 0.6, sky: 0.08 };
    A.body("lignin", ring(main, 1), gold);
    A.body("taper", ring(loose, 1), Object.assign({}, gold, { color: 0xc48a30 }));
    [[0.84, 0xb9802a], [0.68, 0xe0a845], [0.52, 0xb57a26], [0.38, 0xdca03e]].forEach((q, i, L) => {
      A.body("lignin", ring(main, q[0], true, 10), { plane: l, color: 0x7a4c12, edge: i ? L[i - 1][1] : 0xe3ac4c, amp: 0.1 });
      A.body("lignin", ring(main, q[0] - 0.012, false, 10), { plane: l, color: q[1], edge: q[1], amp: 0.1 });
    });
    A.body("lumen", ring(main, 0.17, true, 10), on(l, { color: 0x4a2408, edge: 0xdca03e, back: "lignin", rim: 0x200e02, rough: 0.8, sky: 0 }));
    A.anchor("lignin", [main[2].x + 0.02, main[2].y + 0.13, 0.51]); A.anchor("lumen", [0, 0, 0.5]); { const c = loose[12]; A.anchor("taper", [c.x * 0.99, c.y * 0.99, c.z1 - 0.06]); }
    A.anchorAt("side", "lumen", [0, 0, 0.2]); A.anchorAt("side", "lignin", [0, 0.17, -0.2]);
  }

  /* 3.12 stem section: every ring of tissue is its own set of tubes, so the
     rings can recede one after another like steps */
  function stem(A) {
    const K = A.K, N = 12, S = [], add = (k, list) => { list.forEach(c => { c.k = k; S.push(c); }); };
    add("epiderm", ringed(0, 1.68, 74, 0, 0.066)); add("collen", ringed(0, 1.555, 64, 0.3, 0.066).concat(ringed(0, 1.43, 58, 0, 0.066)));
    add("paren", ringed(0, 1.285, 38, 0, 0.1).concat(ringed(0, 1.19, 36, 0.5, 0.06)));
    for (let b = 0; b < N; b++) {
      const a = (b + 0.5) / N * TAU, row = (r, n, w, s) => Array.from({ length: n }, (_, i) => { const q = a + (n > 1 ? (i / (n - 1) - 0.5) * w / r : 0); return { x: cos(q) * r, y: sin(q) * r, s }; });
      add("scler", row(1.09, 3, 0.18, 0.045).concat(row(1.015, 4, 0.26, 0.045))); add("phloem", row(0.94, 5, 0.29, 0.035).concat(row(0.875, 5, 0.28, 0.035))); add("cambium", row(0.822, 6, 0.27, 0.024));
      add("xylem", row(0.745, 3, 0.2, 0.05).concat(row(0.645, 2, 0.12, 0.062), row(0.55, 1, 0, 0.05)));
      const g = b / N * TAU; [1.1, 0.985, 0.87, 0.755, 0.64].forEach((r, i) => add("paren", [{ x: cos(g) * r, y: sin(g) * r, s: 0.065 - i * 0.003 }]));
    }
    add("pith", ringed(0, 0.47, 17, 0.2, 0.075).concat(ringed(0, 0.31, 10, 0, 0.09), ringed(0, 0.13, 4, 0, 0.09)));
    pack(S, 1.7, c => { const r = hypot(c.x, c.y); return c.k === "epiderm" ? [[c.x / r, c.y / r, 1.742 - r]] : []; });
    /* wall, wall colour, inside colour, wall thickness, roundness, depth of the step, slider range */
    const LOOK = {
      epiderm: [0x5f9a6a, 0xb4dba4, 0x3e7a52, 0.008, 9, -0.38, 0, 0.3], collen: [0x3f8f84, 0xa9e6d4, 0x1f5f58, 0.008, 3.2, -0.28, 0.08, 0.38], paren: [0x4c8f3e, 0xa5d389, 0x2f7230, 0.007, 5, -0.18, 0.16, 0.46],
      scler: [0xb07a24, 0xeeb958, 0x4a2a08, 0.02, 4, -0.08, 0.24, 0.54], phloem: [0x3f7fb0, 0x9fd0ee, 0x1f4f7c, 0.006, 7, 0.02, 0.32, 0.62], cambium: [0x9aa83a, 0xe2ea9a, 0x6b7a22, 0.004, 9, 0.1, 0.4, 0.68],
      xylem: [0xa8432c, 0xf0997a, 0x5a1a10, 0.014, 4.6, 0.18, 0.48, 0.76], pith: [0xb9bf8c, 0xf1f1cd, 0x8d9a66, 0.007, 6, 0.27, 0.56, 0.84]
    };
    Object.keys(LOOK).forEach(k => { const o = LOOK[k], l = A.layer({ lift: o[5], from: o[6], until: o[7], depth: 0.16 }), big = k === "pith" || k === "xylem" || k === "paren"; walled(A, k, k, S.filter(c => c.k === k), l, { z0: -0.78, z1: 0.74, w: o[3], p: o[4], po: 12, nu: big ? 14 : 10, nv: 4, q: 40, end: 0.03, wall: o[0], edge: o[1], room: o[2], rim: 0x14281c, scale: 12 }); LOOK[k].l = l; });
    const skin = lathe(K, [[1.775, -0.79], [1.775, 0.75], [1.774, 0.752], [1.746, 0.752], [1.745, 0.75], [1.745, -0.79]], 120); skin.rotateX(PI / 2);
    A.body("cuticle", [item(skin)], { plane: LOOK.epiderm.l, color: 0x3f8f5a, edge: 0xd9efb0, rim: 0x79b58a, scale: 5, amp: 0.2, bump: 0.02, rough: 0.25, sky: 0.3 });
    const h = []; for (let i = 0; i < 46; i++) { const a = K.rnd() * TAU, z = -0.72 + K.rnd() * 0.3, q = 0.12 + K.rnd() * 0.1, w = (K.rnd() - 0.5) * 0.12; h.push(item(limb(K, [[cos(a) * 1.76, sin(a) * 1.76, z], [cos(a + w * 0.3) * (1.76 + q * 0.5), sin(a + w * 0.3) * (1.76 + q * 0.5), z + 0.02], [cos(a + w) * (1.76 + q), sin(a + w) * (1.76 + q), z + 0.05]], 0.011, 0.003, 6, 5))); }
    A.body("epiderm", h, { plane: A.whole, color: 0xbfe0b4, edge: 0xbfe0b4, rim: 0x3a6a3a }, false);
    const spot = (k, X, Y) => { const c = S.filter(q => q.k === k).reduce((m, q) => hypot(q.x - X, q.y - Y) < hypot(m.x - X, m.y - Y) ? q : m); A.anchor(k, [c.x, c.y, 0], LOOK[k].l); };
    A.anchor("cuticle", [-1.5, -0.92, 0], LOOK.epiderm.l); spot("epiderm", -1.62, 0.44); spot("collen", -1.1, 1.05); spot("paren", 0.1, 1.27); spot("scler", -0.27, 1.01); spot("phloem", -0.64, 0.64); spot("cambium", -0.79, 0.21); spot("xylem", -0.68, -0.18); spot("pith", -0.12, 0.1);
  }

  /* 3.4 growing tips. Cells are laid out in the plane of the section and run
     back into the body, so the cut shows cells at every position of the slider */
  const sample = (W, y0, y1, n) => { const o = []; for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n), e = 0.004, d = (W(min(y1, y + e)) - W(max(y0, y - e))) / (min(y1, y + e) - max(y0, y - e)), l = hypot(1, d); o.push([W(y), y, 1 / l, -d / l]); } return o; };
  /* nearest outline point on the same side, as one half plane */
  const border = (pts, inner) => c => { const q = c.x < 0 ? -1 : 1; let b = null, m = 9; for (const p of pts) { const d = hypot(p[0] - c.x * q, p[1] - c.y); if (d < m) { m = d; b = p; } } const n = inner ? -1 : 1; return [[b[2] * q * n, b[3] * n, max(0.012, ((b[0] - c.x * q) * b[2] + (b[1] - c.y) * b[3]) * n)]]; };
  const spin = (K, W, y0, y1, nv, inside) => K.grid(56, nv, (u, v) => { const y = lerp(y0, y1, v * v * (3 - 2 * v)), a = u * TAU; return [cos(a) * W(y), y, sin(a) * W(y)]; }, inside);
  const WALL = 0xa9c7bd;
  /* pockets of one kind of cell inside a solid body */
  function pockets(A, part_, list, l, color, o) { A.body(part_, list.map(c => item(pod(A.K, c, Object.assign({ w: 0.011, p: 9, nu: 14, nv: 5, end: 0, q: 5, inside: true }, o)))), on(l, { color, edge: WALL, rim: 0x0a1a18, lip: 0.007, scale: 22, amp: 0.22, bump: 0.01, rough: 0.6, sky: 0.04 })); }
  /* two sister sets of chromosomes: lined up in the middle, or moving apart */
  function chromosomes(K, c, r, turn, apart) { const o = []; for (let k = 0; k < 5; k++) for (const s of apart ? [-1, 1] : [0]) { const x = (k - 2) * r * 0.34, y = s * r * 0.62; o.push(item(K.place(K.tube([[x * 0.8, y + (s || 1) * r * 0.05 - s * r * 0.3, -0.01], [x, y + s * r * 0.12, 0.012], [x * 1.15, y - (s || -1) * r * 0.24, -0.006]], r * 0.105, 6, false, 5), c.x, c.y, 0.01, turn))); } return o; }
  /* older cells stand in long files; each file has its own rhythm */
  function files(K, W, n, ya, yb, h) { const o = [], q = yb > ya ? 1 : -1; for (let i = 0; i < n; i++) { let y = ya + q * 0.07 * ((i * 0.618) % 1); while (q * (yb - y) > 0.03) { let len = h(y) * (0.85 + 0.3 * K.rnd()); if (q * (yb - y) < len * 1.5) len = abs(yb - y); const m = y + q * len / 2, w = W(m) / n; o.push({ x: ((i + 0.5) / n * 2 - 1) * W(m), y: m, s: 0.2, h: len, f: i, P: [[1, 0, w], [-1, 0, w], [0, 1, len / 2], [0, -1, len / 2]] }); y += q * len; } } return o; }
  function nuclei(A, list, size, part_, every) {
    const K = A.K, a = [], b = [], ch = []; let mark = null;
    list.forEach((c, i) => {
      if (every && i % every === 3 && c.s > 0.05) { ch.push(...chromosomes(K, c, size * 1.15, K.rnd() * 3, i % (every * 2) === 3)); if (!mark || hypot(c.x, c.y - list.my) < hypot(mark.x, mark.y - list.my)) mark = c; return; }
      const r = size * (0.9 + 0.2 * K.rnd()), g = item(K.place(K.ball(r, 2), c.x + (K.rnd() - 0.5) * 0.02, c.y + (K.rnd() - 0.5) * 0.02, -0.01)); (K.rnd() < 0.5 ? a : b).push(g);
    });
    const N = { rim: 0x20305a, scale: 30, amp: 0.35, bump: 0.01, rough: 0.4 };
    if (a.length) A.body(part_, a, Object.assign({ color: 0x3aa6b4 }, N)); if (b.length) A.body(part_, b, Object.assign({ color: 0xb45aa8 }, N));
    if (ch.length) A.body("divide", ch, { color: 0xf0a8dc, edge: 0xf0a8dc, rim: 0x5a1f50, rough: 0.4 });
    return mark;
  }

  /* how deep a cell may run back before it would leave the round body */
  const reachZ = (w, c) => { const x = abs(c.x) + (c.f >= 0 ? c.P[0][2] : 0.055); return max(0.02, 0.92 * sqrt(max(0, w * w - x * x))); };

  function rootTip(A) {
    const K = A.K, y0 = -1.26, W = y => 0.86 * sqrt(1 - exp(-1.9 * max(0, y - y0))), y1 = 1.62, c0 = -1.66, capEnd = -0.32;
    const V = y => { const o = 0.95 * sqrt(1 - exp(-1.85 * max(0, y - c0))); return lerp(o, W(y) + 0.002, step(-0.85, capEnd, y)); };
    const l = A.layer({ until: 0.66, depth: 0.16 }), body = [], cap = [], back = c => reachZ(c.cap ? V(c.y) : W(c.y), c);
    for (let y = y0 + 0.07, k = 0; y < -0.24; k++) {
      const h = 0.118, w = W(y), n = max(2, round(2 * w / 0.128) - (k & 1));
      for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n * 2 - 1) * w; body.push({ x, y: y + (K.rnd() - 0.5) * h * 0.3, s: 0.062, h }); }
      y += h;
    }
    for (let y = c0 + 0.06, k = 0; y < -0.5; y += 0.125, k++) for (let x = -0.9; x < 0.92; x += 0.15) { const X = x + (k & 1 ? 0.075 : 0) + (K.rnd() - 0.5) * 0.03; if (abs(X) < V(y) - 0.03 && !(y > y0 - 0.045 && abs(X) < W(y + 0.05) + 0.035)) cap.push({ x: X, y, s: 0.075, cap: 1 }); }
    const out = sample(W, y0 + 0.002, y1, 90), hull = border(out), rim = border(sample(V, c0 + 0.002, capEnd, 70)), inn = border(out, true);
    pack(body, 1.9, c => hull(c).concat([[0, 1, -0.2 - c.y]])); body.push(...files(K, W, 13, -0.2, y1 - 0.01, y => lerp(0.15, 0.5, step(-0.25, 1.1, y)))); pack(cap, 1.7, c => rim(c).concat(c.y > y0 - 0.35 ? inn(c) : []));
    body.concat(cap).forEach(c => { c.z1 = back(c); c.z0 = -min(0.12, c.z1); });
    A.body("elong", [item(spin(K, W, y0, y1, 60))], { plane: l, color: 0x8fb3a4, edge: WALL, rim: 0x3c6a5e, scale: 13, amp: 0.3, bump: 0.05, rough: 0.55 });
    A.body("rootcap", [item(spin(K, V, c0, capEnd, 46)), item(spin(K, y => W(y) + 0.004, y0 - 0.004, capEnd, 40, true))], { plane: l, color: 0xb79a72, edge: 0xdcc6a2, rim: 0x5e4a2c, scale: 12, amp: 0.4, bump: 0.06, rough: 0.7 });
    const young = body.filter(c => !c.f && c.f !== 0), old = body.filter(c => c.f >= 0), mid = old.filter(c => c.f > 3 && c.f < 9 && c.y > 0), side = old.filter(c => !mid.includes(c)); young.my = -0.55;
    pockets(A, "apical", young, l, 0x7d6fae); pockets(A, "elong", side, l, 0x4f9184); pockets(A, "strand", mid, l, 0xc08a45); pockets(A, "rootcap", cap, l, 0x9a7a4e, { p: 6 });
    A.body("elong", side.filter(c => c.h > 0.24).map(c => item(K.place(K.ell(0.032, c.h * 0.3, 0.06, 2.6, null, false, 10, 8), c.x, c.y, -0.06))), { color: 0x9fd2e6, edge: 0xcdeafa, rim: 0x2f6f96, rough: 0.25, sky: 0.3 });
    const d = nuclei(A, young, 0.034, "bignuc", 9);
    const h = []; for (let i = 0; i < 84; i++) { const a = i * 2.39996, y = 0.62 + (i / 84) * 0.95, w = W(y) - 0.01, q = lerp(0.12, 0.5, step(0.55, 1.1, y)) * (0.8 + 0.4 * K.rnd()), u = (K.rnd() - 0.5) * 0.3; if (sin(a) > 0.12) continue; if (abs(sin(a)) < 0.5 && cos(a) > 0 && y > 0.95 && y < 1.4) A.anchor("hair", [cos(a + u * 0.3) * (w + q * 0.5), y + 0.02, sin(a + u * 0.3) * (w + q * 0.5)]); h.push(item(limb(K, [[cos(a) * w, y, sin(a) * w], [cos(a + u * 0.3) * (w + q * 0.5), y + 0.02, sin(a + u * 0.3) * (w + q * 0.5)], [cos(a + u) * (w + q), y + 0.07 * (K.rnd() - 0.3), sin(a + u) * (w + q)]], 0.02, 0.009, 9, 5))); }
    A.body("hair", h, { color: 0xcfe0d2, edge: 0xcfe0d2, rim: 0x4a7a6a, rough: 0.4 });
    const nr = (L, X, Y) => L.reduce((m, c) => hypot(c.x - X, c.y - Y) < hypot(m.x - X, m.y - Y) ? c : m); let c = nr(cap, 0.1, -1.5); A.anchor("rootcap", [c.x, c.y, 0.01]);
    c = nr(young, -0.35, -0.6); A.anchor("apical", [c.x, c.y, 0.03]); c = nr(young.filter((_, i) => i % 9 !== 3), 0.3, -0.82); A.anchor("bignuc", [c.x, c.y, 0.04]); A.anchor("divide", [d.x, d.y, 0.03]);
    c = nr(side, -0.55, 0.55); A.anchor("elong", [c.x, c.y, 0]); c = nr(mid, 0.05, 1.0); A.anchor("strand", [c.x, c.y, 0]);
  }

  /* a leaf or bump: a flattened body along a path, filled with cells */
  function blade(A, l, body, path, thick, wide, o, bag) {
    const K = A.K, curve = t => { const n = path.length - 1, i = min(n - 1, floor(t * n)), f = t * n - i, p = k => path[clamp(k, 0, n)], q = (a, b, c, d) => 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); return [0, 1].map(k => q(p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k])); };
    const frame = t => { const a = curve(max(0, t - 0.01)), b = curve(min(1, t + 0.01)), d = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [curve(t), [(b[0] - a[0]) / d, (b[1] - a[1]) / d]]; };
    const prof = t => pow(max(0, 1 - pow(t, o.tip || 3)), 0.6) * (0.75 + 0.25 * step(0, 0.2, t));
    body.push(item(K.grid(26, 34, (u, v) => { const t = v * 0.999, f = frame(t), a = u * TAU, h = thick * 0.5 * prof(t) * cos(a), z = wide * prof(t) * sin(a); return [f[0][0] - f[1][1] * h + (o.wrap || 0) * z * z, f[0][1] + f[1][0] * h, z]; })));
    const cells = [], len = path.slice(1).reduce((s, p, i) => s + hypot(p[0] - path[i][0], p[1] - path[i][1]), 0), n = o.across || 3, m = round(len / (o.size || 0.15));
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const t = clamp((j + 0.5 + (i & 1 ? 0.25 : -0.25)) / m, 0.02, 0.93), f = frame(t), w = thick * 0.5 * prof(t) - 0.008, h = ((i + 0.5) / n * 2 - 1) * w; if (w < 0.03) continue;
      const N = [-f[1][1], f[1][0]]; cells.push({ x: f[0][0] + N[0] * h, y: f[0][1] + N[1] * h, s: max(0.03, 0.55 * max(2 * w / n, len / m)), z1: max(0.02, wide * prof(t) * 0.85 * sqrt(max(0, 1 - pow((abs(h) + w / n * 0.9) / (w + 0.012), 2)))), B: [[N[0], N[1], w - h], [-N[0], -N[1], w + h]].concat(j === m - 1 ? [[f[1][0], f[1][1], len / m * 0.7]] : [], j ? [] : [[-f[1][0], -f[1][1], len / m * 0.5]]) });
    }
    pack(cells, 1.7, c => c.B); cells.forEach(c => { c.z0 = -min(0.1, c.z1); }); bag.push(...cells); return cells;
  }

  function shootTip(A) {
    const K = A.K, top = 0.82, y1 = -1.6, W = y => 0.46 * sqrt(1 - exp(-3.4 * max(0, top - y))) + 0.12 * step(0.2, -1.2, y), l = A.layer({ until: 0.66, depth: 0.16 });
    const G = { plane: l, color: 0x6fa86a, edge: WALL, rim: 0x2c5a34, scale: 13, amp: 0.3, bump: 0.05, rough: 0.55 }, cells = [];
    for (let y = top - 0.07, k = 0; y > 0.02; k++) { const h = 0.112, w = W(y), n = max(2, round(2 * w / 0.118) - (k & 1)); for (let i = 0; i < n; i++) cells.push({ x: ((i + 0.5) / n * 2 - 1) * w, y: y + (K.rnd() - 0.5) * h * 0.3, s: 0.06, h }); y -= h; }
    const pts = sample(W, y1, top - 0.002, 80); { const b = border(pts); pack(cells, 1.9, c => b(c).concat([[0, -1, c.y + 0.03]])); } cells.push(...files(K, W, 10, -0.03, y1 + 0.01, y => lerp(0.13, 0.3, step(-0.1, -1.4, y)))); cells.forEach(c => { c.z1 = reachZ(W(c.y), c); c.z0 = -min(0.12, c.z1); });
    A.body("axis", [item(spin(K, W, y1, top, 56))], G); /* no hotspot: the plain stem below the tip */
    const young = cells.filter(c => c.f === undefined), old = cells.filter(c => c.f >= 0), mid = old.filter(c => [2, 7].includes(c.f) && c.y < -0.15), rest = old.filter(c => !mid.includes(c)); young.my = 0.35;
    pockets(A, "apical", young, l, 0x7d6fae); pockets(A, "strand", mid, l, 0xc08a45); pockets(A, "axis", rest, l, 0x4f9184);
    const d = nuclei(A, young, 0.032, "bignuc", 8);
    const pr = [], pc = [], lf = [], lc = [], bd = [], bc = [];
    blade(A, l, pr, [[-0.36, 0.33], [-0.56, 0.42], [-0.66, 0.62], [-0.6, 0.84]], 0.19, 0.17, { tip: 2.6, size: 0.1 }, pc); blade(A, l, pr, [[0.36, 0.14], [0.6, 0.24], [0.74, 0.5], [0.72, 0.86], [0.6, 1.08]], 0.19, 0.22, { tip: 2.6, size: 0.1 }, pc);
    blade(A, l, lf, [[-0.42, -0.62], [-0.86, -0.46], [-1.08, 0.05], [-1.04, 0.7], [-0.72, 1.25], [-0.34, 1.56]], 0.25, 0.44, { tip: 3.4, size: 0.17, wrap: 0.35 }, lc); blade(A, l, lf, [[0.42, -1.0], [0.92, -0.86], [1.2, -0.3], [1.22, 0.45], [0.98, 1.1], [0.62, 1.52]], 0.25, 0.44, { tip: 3.4, size: 0.17, wrap: -0.35 }, lc);
    blade(A, l, bd, [[-0.44, -0.34], [-0.62, -0.22], [-0.72, 0.02]], 0.24, 0.14, { tip: 2.2, size: 0.085 }, bc); blade(A, l, bd, [[0.46, -0.72], [0.7, -0.58], [0.82, -0.3]], 0.25, 0.14, { tip: 2.2, size: 0.085 }, bc);
    A.body("yleaf", lf, Object.assign({}, G, { color: 0x4f9a48 })); pockets(A, "yleaf", lc, l, 0x3f8a3c, { w: 0.008, p: 11 });
    A.body("primord", pr, G); pockets(A, "primord", pc, l, 0x8a78b4, { w: 0.009, nu: 11 }); nuclei(A, pc, 0.024, "primord");
    A.body("bud", bd, G); pockets(A, "bud", bc, l, 0x8a78b4, { w: 0.009, nu: 11 }); nuclei(A, bc, 0.022, "bud");
    const nr = (L, X, Y) => L.reduce((m, c) => hypot(c.x - X, c.y - Y) < hypot(m.x - X, m.y - Y) ? c : m), at = (k, L, X, Y, z) => { const c = nr(L, X, Y); A.anchor(k, [c.x, c.y, z || 0.02]); };
    at("apical", young, 0, 0.6, 0.04); at("bignuc", young.filter((_, i) => i % 8 !== 3), 0.16, 0.22, 0.04); A.anchor("divide", [d.x, d.y, 0.03]); at("strand", mid, 0.3, -0.75); at("primord", pc, -0.64, 0.6); at("yleaf", lc, -1.05, 0.5); at("bud", bc, 0.78, -0.45);
  }

  /* one column of box-like living cells; returns their centres */
  function column(A, wall, room, x, z, w, d, ys, l, o) {
    const cells = ys.slice(1).map((y, i) => ({ x, y: z, s: 0.2, z0: ys[i] + 0.006, z1: y - 0.006, P: [[1, 0, w], [-1, 0, w], [0, 1, d], [0, -1, d]] }));
    walled(A, wall, room, cells, l, Object.assign({ to: alongY, nu: 24, nv: 12, q: 7, p: 5, po: 7, end: 0.035, w: 0.035, gap: 0.002 }, o)); return cells.map(c => [x, (c.z0 + c.z1) / 2, z, (c.z1 - c.z0) / 2]);
  }
  const spindle = t => pow(max(0, 1 - pow(abs(t), 3)), 0.8), round4 = r => [[1, 0, r], [-1, 0, r], [0, 1, r], [0, -1, r]];
  /* narrow dead cells with pointed ends: outside, inside, and wall thickness */
  function spindles(A, id, list, l, o) {
    const K = A.K, g = (f, inside) => list.map(c => item(pod(K, { x: c[0], y: c[1], s: 0.2, P: round4(c[2] * f) }, { p: 2.2, nu: 18, nv: o.nv || 26, z0: c[3], z1: c[4], to: alongY, shape: spindle, end: inside ? 0.06 : 0, inside })));
    A.body(id, g(1), { plane: l, color: o.color, edge: o.edge, rim: o.rim, scale: 9, amp: 0.3, bump: 0.04, rough: 0.55 });
    A.body(o.hollow || id, g(o.inner, true), on(l, { color: o.room, edge: o.edge, back: id, rim: 0x200a04, lip: 0.01, scale: 14, amp: 0.3, rough: 0.6, sky: 0.05 }));
  }

  /* 3.17 xylem: vessel, tracheids, living parenchyma and fibres side by side */
  function xylem(A) {
    const K = A.K, tube = A.layer({ until: 0.42, depth: 0.3 }), slim = A.layer({ from: 0.22, until: 0.62, depth: 0.16 }), live = A.layer({ from: 0.42, until: 0.78, depth: 0.2 }), X = -0.52, L = 1.62, J = [-0.56, 0.56];
    const put = g => K.place(g, X, 0, 0), wave = y => pow(max(0, cos(y * 21)), 3), joint = y => J.reduce((s, j) => s + exp(-pow((y - j) / 0.035, 2)), 0);
    const ri = y => 0.5 - 0.038 * wave(y) - 0.1 * min(1, joint(y)), ro = y => 0.585 + 0.014 * wave(y) + 0.02 * min(1, joint(y)), prof = [], n = 118;
    for (let i = 0; i <= n; i++) { const y = lerp(-L, L, i / n); prof.push([ro(y), y]); } for (let i = n; i >= 0; i--) { const y = lerp(-L, L, i / n); prof.push([ri(y), y]); }
    A.body("vessel", [{ g: put(lathe(K, prof, 60)) }], on(tube, { color: 0xc4643a, edge: 0xf3b98a, rim: 0x5a2010, scale: 7, amp: 0.26, bump: 0.02, rough: 0.5, lip: 0.02 }));
    const pit = []; for (let k = -5; k <= 5; k++) for (let i = 0; i < 18; i++) { const y = (k + 0.5) * TAU / 21, a = (i + (k & 1) * 0.5) / 18 * TAU; if (abs(y) > L - 0.06) continue; for (const s of [[0.499, 0.02], [0.588, 0.016]]) { const g = K.ell(0.045, 0.026, 0.012, 2, null, false, 10, 6); pit.push(item(put(K.place(g, sin(a) * s[0], y, cos(a) * s[0], 0, a)))); } }
    A.body("pits", pit, { plane: tube, color: 0x4a1a0c, edge: 0x4a1a0c, rim: 0x200802, rough: 0.9, sky: 0 }, false);
    spindles(A, "tracheid", [[0.36, 0.02, 0.215, -1.5, 1.3], [0.82, 0, 0.2, -1.15, 1.62], [0.2, -0.62, 0.2, -1.3, 1.5]], slim, { color: 0xa8503a, edge: 0xefae8e, rim: 0x4a180c, room: 0x9a4a30, inner: 0.7 });
    const tp = []; [[0.36, 0.02, 0.215, -1.5, 1.3], [0.82, 0, 0.2, -1.15, 1.62]].forEach(c => { for (let k = 0; k < 13; k++) for (const a of [PI - 0.55, PI + 0.5]) { const y = lerp(c[3] + 0.4, c[4] - 0.4, k / 12) + (a > PI ? 0.05 : 0), r = c[2] * 0.7 * spindle((y - (c[3] + c[4]) / 2) / ((c[4] - c[3]) / 2)); tp.push(item(K.place(K.ell(0.024, 0.032, 0.012, 2, null, false, 10, 6), c[0] + sin(a) * r, y, c[1] + cos(a) * r, 0, a))); } });
    A.body("tracheid", tp, { plane: slim, color: 0x3f150a, edge: 0x3f150a, rough: 0.9, sky: 0 }, false);
    const look = { wall: 0xb99a72, edge: 0xecd9b4, rim: 0x5e4a2c, room: 0xa88a5a }, ys = [-1.62, -1.08, -0.5, 0.05, 0.62, 1.14, 1.62], c = column(A, "xpar", "xpar", 1.3, 0, 0.22, 0.24, ys, live, look), b = column(A, "xpar", "xpar", -1.36, 0, 0.21, 0.24, ys.map((y, i) => i && i < 6 ? y + 0.2 : y), live, look);
    [[-1.05, -0.6], [-0.55, -0.88], [0.62, -0.6], [1.04, -0.6]].forEach((p, i) => column(A, "xpar", "xpar", p[0], p[1], 0.22, 0.22, ys.map((y, k) => k && k < 6 ? y + (i & 1 ? 0.16 : -0.1) : y), live, Object.assign({ nu: 14, nv: 8 }, look)));
    A.body("xpar", c.concat(b).map((q, i) => item(K.place(K.ball(0.075, 2), q[0] + (i & 1 ? 0.07 : -0.07), q[1] + (i % 3 - 1) * 0.3 * q[3], -0.02))), Object.assign({ plane: A.whole }, NUC));
    spindles(A, "xfib", [[1.67, 0, 0.09, -1.62, 0.9], [1.7, -0.02, 0.085, 0.1, 1.66], [1.6, -0.24, 0.09, -1.5, 1.5], [-1.7, 0, 0.09, -1.3, 1.6], [-1.68, -0.2, 0.09, -1.62, 1], [1.88, -0.1, 0.085, -1.2, 1.3]], live, { color: 0xc48a30, edge: 0xf0c468, rim: 0x5a3a0c, room: 0x4a2408, inner: 0.34, nv: 20 });
    A.anchor("vessel", [X, 0.18, -0.45]); A.anchor("pits", [X + 0.3, -0.45, -0.38]); A.anchor("tracheid", [0.36, 0.42, -0.1]); A.anchor("xpar", [1.3, 0.84, -0.05]); A.anchor("xfib", [1.67, -0.35, 0.02]);
    A.anchorAt("top", "vessel", [X, 0, -0.25]); A.anchorAt("top", "tracheid", [0.36, 0, 0.02], -1.4, 1.2); A.anchorAt("top", "xpar", [1.3, 0, 0.05]); A.anchorAt("top", "xfib", [-1.7, 0, 0], -1.2, 1.5);
  }

  /* 3.18 phloem: sieve tube with its plates, companion cells, parenchyma, fibres */
  function phloem(A) {
    const K = A.K, tube = A.layer({ until: 0.42, depth: 0.32 }), comp = A.layer({ from: 0.22, until: 0.62, depth: 0.2 }), live = A.layer({ from: 0.42, until: 0.78, depth: 0.2 }), X = -0.5, L = 1.62, J = [-1.08, 0, 1.08];
    const put = g => K.place(g, X, 0, 0), joint = y => J.reduce((s, j) => s + exp(-pow((y - j) / 0.05, 2)), 0), prof = [], n = 70;
    for (let i = 0; i <= n; i++) { const y = lerp(-L, L, i / n); prof.push([0.55 - 0.035 * min(1, joint(y)), y]); } for (let i = n; i >= 0; i--) prof.push([0.49 - 0.02 * min(1, joint(lerp(-L, L, i / n))), lerp(-L, L, i / n)]);
    A.body("sieve", [{ g: put(lathe(K, prof, 56)) }], on(tube, { color: 0x5fae9c, edge: 0xbfeedd, rim: 0x1f5a4e, scale: 8, amp: 0.3, bump: 0.03, rough: 0.45, lip: 0.02 }));
    /* a plate is a tiling of small polygons, each with its own real hole */
    const holes = [{ x: 0, y: 0 }].concat(ringed(0, 0.165, 6, 0), ringed(0, 0.335, 12, 0.25)); holes.forEach(h => { h.s = 0.085; }); pack(holes, 1.6, h => { const r = hypot(h.x, h.y); return r > 0.3 ? [[h.x / r, h.y / r, 0.485 - r]] : []; });
    const sieve = []; J.forEach(j => holes.forEach(h => { const f = edge(h, 0, 16), t = 0.018, pr = [[1, t], [1, t * 0.98], [0, t], [0, t * 0.9], [0, -t * 0.9], [0, -t], [1, -t * 0.98], [1, -t]]; sieve.push(item(put(K.grid(16, 8, (u, v) => { const a = round(u * 16) / 16 * TAU, p = pr[round(v * 8) % 8], r = p[0] ? min(f(a), 0.13) : 0.056; return [h.x + cos(a) * r, j + p[1], h.y + sin(a) * r]; })))); }));
    A.body("plate", sieve, { plane: tube, color: 0xe8d9a6, edge: 0xfff0c4, rim: 0x6a5a2a, scale: 20, amp: 0.15, rough: 0.5 });
    const look = { wall: 0x5fae9c, edge: 0xbfeedd, rim: 0x1f5a4e, room: 0x2f7f6e }, cc = column(A, "comp", "comp", 0.32, 0, 0.225, 0.25, [-1.62, -1.08, -0.02, 1.04, 1.62], comp, look);
    A.body("comp", cc.map(q => item(K.place(K.ell(0.13, q[3] < 0.4 ? 0.13 : 0.18, 0.13, 2, null, false, 26, 16), 0.32, q[1] - 0.05, -0.02))), Object.assign({ plane: A.whole }, NUC));
    A.body("comp", cc.flatMap(q => Array.from({ length: q[3] < 0.4 ? 4 : 9 }, (_, i) => { const a = i * 2.4, y = q[1] + (i / 8 - 0.5) * q[3] * 1.5; return item(K.place(K.ell(0.05, 0.026, 0.028, 2, null, false, 10, 6), 0.32 + cos(a) * 0.12, y, -0.1 + sin(a) * 0.07, a)); })), { plane: A.whole, color: 0xd9824a, edge: 0xf0b080, rim: 0x5a2a10, rough: 0.45 });
    const ds = []; cc.forEach(q => { const m = q[3] < 0.4 ? 2 : 5; for (let i = 0; i < m; i++) for (const z of [0, -0.12]) { const y = q[1] + ((i + 0.5) / m - 0.5) * q[3] * 1.5; ds.push(item(K.tube([[-0.06, y, z - 0.012], [0.06, y + 0.01, z - 0.012], [0.16, y, z - 0.012]], 0.015, 6, false, 7))); } });
    A.body("desmo", ds, { plane: A.whole, color: 0xffc94d, edge: 0xffe59a, rim: 0x6a4a08, rough: 0.35 });
    const ys = [-1.62, -0.95, -0.2, 0.5, 1.2, 1.62], pl = { wall: 0x8fae72, edge: 0xdcecb8, rim: 0x3c5a24, room: 0x5f8a48 }, pp = column(A, "ppar", "ppar", 0.92, 0, 0.32, 0.3, ys, live, pl), p2 = column(A, "ppar", "ppar", -1.4, 0, 0.29, 0.3, ys.map((y, i) => i && i < 5 ? y + 0.22 : y), live, pl);
    [[-1.0, -0.66], [-0.4, -0.86], [0.2, -0.62], [0.7, -0.64]].forEach((p, i) => column(A, "ppar", "ppar", p[0], p[1], 0.26, 0.24, ys.map((y, k) => k && k < 5 ? y + (i & 1 ? 0.2 : -0.12) : y), live, Object.assign({ nu: 14, nv: 8 }, pl)));
    A.body("ppar", pp.concat(p2).map((q, i) => item(K.place(K.ball(0.075, 2), q[0] + (i & 1 ? 0.16 : -0.16), q[1] + 0.3 * q[3], -0.02))), Object.assign({ plane: A.whole }, NUC));
    A.body("ppar", pp.concat(p2).map((q, i) => item(K.place(K.ell(0.15, q[3] * 0.62, 0.14, 3, null, false, 18, 12), q[0] + (i & 1 ? -0.05 : 0.05), q[1] - 0.02, -0.1))), { plane: A.whole, color: 0x9fcbe0, edge: 0xcdeafa, rim: 0x2f6f96, rough: 0.22, sky: 0.3 });
    spindles(A, "pfib", [[1.4, 0, 0.1, -1.62, 0.8], [1.42, -0.02, 0.1, 0.05, 1.66], [1.62, -0.06, 0.1, -1.3, 1.4], [-1.82, 0, 0.095, -1.5, 1.6], [1.5, -0.28, 0.1, -1.5, 1.5]], live, { color: 0xc48a30, edge: 0xf0c468, rim: 0x5a3a0c, room: 0x4a2408, inner: 0.32, nv: 20 });
    A.anchor("sieve", [X - 0.1, 0.55, -0.42]); A.anchor("plate", [X + 0.18, 0.03, -0.12]); A.anchor("comp", [0.32, 0.62, -0.05]); A.anchor("desmo", [0.06, 0.3, 0.02]); A.anchor("ppar", [0.92, 0.15, -0.02]); A.anchor("pfib", [1.4, -0.55, 0.02]);
    A.anchorAt("top", "sieve", [X, 0, -0.3]); A.anchorAt("top", "comp", [0.32, 0, 0.05]); A.anchorAt("top", "ppar", [0.92, 0, 0.12]); A.anchorAt("top", "pfib", [1.4, 0, 0]);
  }

  /* ------------------------------ epithelia ------------------------------- */
  const HX = 1.95, HZ = 0.84, CYTO = 0xf3c1cf, PINK = { color: 0xdf8ba6, edge: CYTO, rim: 0x7a2c46, scale: 13, amp: 0.2, bump: 0.02, rough: 0.45 };
  const slab = o => [[1, 0, HX - o.x], [-1, 0, HX + o.x], [0, 1, HZ - o.y], [0, -1, HZ + o.y]];
  const plate = (K, y0, y1, o) => pod(K, { x: 0, y: 0, s: 4, P: slab({ x: 0, y: 0 }) }, Object.assign({ z0: y0, z1: y1, to: alongY, p: 60, q: 40, nu: 80, nv: 8 }, o));
  /* seeds of a sheet of cells; one row always lies on the cut */
  function sheet(K, d, mess) { const o = [], n = round(2 * HX / d), m = floor((HZ - 0.07) / (d * 0.88)); for (let j = -m; j <= m; j++) for (let i = 0; i < n + (j & 1); i++) { const e = 2 * HX / n; o.push({ x: -HX + (i + (j & 1 ? 0 : 0.5)) * e + (K.rnd() - 0.5) * mess * d, y: j * d * 0.88 + (j ? (K.rnd() - 0.5) * mess * d : 0), s: d / 2, row: j }); } return pack(o, 1.6, slab); }
  /* wavy fibres just behind the cut face; `runs` gives the stretches at a height */
  function fibres(A, n, runs, y0, y1) {
    const K = A.K, f = [];
    for (let i = 0; i < n; i++) { const y = lerp(y0 + 0.09, y1 - 0.09, K.rnd()), w = K.rnd() * 6, z = -0.012 - 0.03 * K.rnd(), r = 0.007 + 0.006 * K.rnd(); runs(y).forEach(q => { const m = max(3, round((q[1] - q[0]) * 3)); f.push(item(K.tube(Array.from({ length: m + 1 }, (_, j) => { const x = lerp(q[0], q[1], j / m); return [x, y + 0.045 * sin(x * 3 + w) + 0.025 * sin(x * 7 + w * 2) + q[2](x), z]; }), r, m * 4, false, 5))); }); }
    A.body("conn", f, { plane: A.whole, color: 0xe7859c, edge: 0xe7859c, rim: 0x6a2f40, rough: 0.6 });
  }
  /* what every epithelium rests on: basement membrane, fibres, one capillary */
  function bed(A, l, y, cap) {
    const K = A.K, y1 = y - 0.055, y0 = -1.5, cx = cap ? cap[0] : 0.9, cy = cap ? cap[1] : (y1 + y0) / 2 - 0.1, r = [0.3, 0.17];
    const hole = (f, inside) => K.grid(30, 6, (u, v) => { const a = u * TAU, z = lerp(-HZ + 0.02, HZ - 0.02, v), e = v === 0 || v === 1 ? 0 : 1; return [cx + cos(a) * r[0] * f * e + z * 0.18, cy + sin(a) * r[1] * f * e, z]; }, inside);
    A.body("base", [item(plate(K, y1, y - 0.004))], { plane: l, color: 0x8a5bb0, edge: 0xb48ad6, rim: 0x3a2160, scale: 14, amp: 0.2, rough: 0.5 });
    A.body("conn", [item(plate(K, y0, y1 - 0.004)), item(hole(1.16, true))], { plane: l, color: 0xd99aa4, edge: 0xefc4c6, rim: 0x6a2f40, scale: 6, amp: 0.24, bump: 0.03, rough: 0.7, sky: 0.06 });
    fibres(A, 34, (yy) => { const k = yy - cy, h = abs(k) < 0.3 ? (k < 0 ? -1 : 1) * 0.22 * (1 - abs(k) / 0.34) : 0; return [[-HX + 0.03, HX - 0.03, x => clamp(h * exp(-pow((x - cx) / 0.36, 2)), y0 + 0.03 - yy, y1 - 0.03 - yy)]]; }, y0, y1);
    const n = []; for (let i = 0; i < 12; i++) { const x = -1.75 + i * 0.31 + K.rnd() * 0.1, yy = lerp(y0 + 0.12, y1 - 0.12, (i * 0.38 + 0.1) % 1); if (hypot((x - cx) / 1.5, yy - cy) < 0.32) continue; n.push(item(K.place(K.ell(0.075, 0.026, 0.03, 2, null, false, 14, 8), x, yy, 0, (K.rnd() - 0.5) * 0.7))); }
    A.body("conn", n, Object.assign({ plane: A.whole }, NUC));
    A.body("capil", [item(hole(1.12)), item(hole(0.9, true))], on(l, { color: 0xd9667a, edge: 0xf7a9b0, rim: 0x5a1020, rough: 0.4, lip: 0.02 }));
    const c = []; for (let i = 0; i < 9; i++) c.push(item(K.place(disc(K, 0.1), cx + [-0.13, 0.05, 0.17, -0.04, 0.12, -0.15, 0, 0.1, -0.1][i], cy + [0.04, -0.06, 0.05, 0.06, -0.05, -0.03, 0.05, 0.02, -0.06][i], 0.02 - i * 0.08, K.rnd() * 3, 0.6 + K.rnd(), 1 + K.rnd()))); A.body("capil", c, { plane: A.whole, color: 0xc62a2c, edge: 0xe85a50, rim: 0x4a0808, rough: 0.35 });
    A.anchor("base", [-1.55, y - 0.03, 0], l); A.anchor("conn", [cx > 0 ? -0.9 : -1.6, (y0 + y1) / 2 - 0.12, 0], l); A.anchor("capil", [cx, cy, 0.02]);
  }
  /* red-cell disc: thin in the middle, no nucleus */
  function disc(K, r) { return K.grid(22, 12, (u, v) => { const t = v * PI, q = sin(t), h = r * (0.13 + 0.34 * q * q - 0.24 * pow(q, 6)) * cos(t) * 1.5, a = u * TAU; return [cos(a) * q * r, sin(a) * q * r, h]; }); }
  /* solid cells: outside, the pocket around the nucleus, the nucleus itself.
     Nuclei on the cut stay whole until the last stretch of the slider */
  function solid(A, id, list, l, late, o) {
    const K = A.K, nu = [[], []], hole = [], [a, b, c] = o.nuc;
    A.body(id, list.map(q => item(pod(K, q, Object.assign({ w: 0.006, to: alongY, p: 9, nu: 14, nv: 8 }, o)))), Object.assign({ plane: l, lip: 0 }, PINK, o.skin));
    list.forEach(q => { if (q.y < -0.1 || HZ - q.y < c * 1.5 || HX - abs(q.x) < a * 1.2) return; const y = q.ny !== undefined ? q.ny : lerp(q.z0 === undefined ? o.z0 : q.z0, q.z1 === undefined ? o.z1 : q.z1, o.at || 0.5) + (o.wave ? o.wave(q.x, q.y) : 0), g = (f, inside) => item(K.place(K.ell(a * f, b * f, c * f, 2, null, inside, 14, 9), q.x, y, q.y)); hole.push(g(1.08, true)); nu[abs(q.y) < 0.1 ? 0 : 1].push(g(1)); });
    A.body(id, hole, Object.assign({ plane: l }, PINK, o.skin, { color: 0xa24a78 }));
    A.body("enuc", nu[0], Object.assign({ plane: late }, NUC)); if (nu[1].length) A.body("enuc", nu[1], Object.assign({ plane: l }, NUC));
  }
  const nearX = (L, x) => L.filter(c => abs(c.y) < 0.1).reduce((m, c) => abs(c.x - x) < abs(m.x - x) ? c : m);
  const rods = (K, list, y, r, len, gap, skip) => { const o = []; list.forEach(c => { if (skip && skip(c)) return; const f = edge(c, 0.02, 9); for (let x = -0.3; x < 0.3; x += gap) for (let z = -0.3; z < 0.3; z += gap * 0.9) { const d = hypot(x, z); if (d > f(atan2(z, x))) continue; const g = new THREE.CylinderGeometry(r * 0.75, r, len, 5, 1); g.translate(c.x + x, y + len / 2, c.y + z); o.push(item(g)); } }); return o; };

  /* 3.23 columnar epithelium of the intestine, with a goblet cell */
  function columnar(A) {
    const K = A.K, l = A.layer({ until: 0.62, depth: 0.3 }), late = A.layer({ from: 0.7, until: 0.95 }), Y = -0.42, T = 0.98, all = sheet(K, 0.4, 0.12), gob = nearX(all, 0.6), rest = all.filter(c => c !== gob); gob.s = 0.27; pack(all, 1.6, slab);
    bed(A, l, Y); solid(A, "tall", rest, l, late, { z0: Y, z1: T, q: 14, nuc: [0.09, 0.17, 0.09], at: 0.26 });
    /* goblet cell: a cup full of mucus above a small squeezed nucleus */
    const cup = f => t => (t > -0.35 ? 0.92 * pow(step(-0.68, -0.1, t), 0.5) * pow(max(0, 1 - pow(max(0, t), 8)), 0.25) : 0.92 * pow(step(-0.68, -0.1, t), 0.5)) * f, B = { z0: Y + 0.02, z1: T + 0.05, to: alongY, p: 5, nu: 26, nv: 26 };
    A.body("goblet", [item(pod(K, gob, Object.assign({}, B, { w: 0.006, q: 14, z1: T, nv: 8 }))), item(pod(K, gob, Object.assign({}, B, { w: 0.02, z0: lerp(B.z0, B.z1, 0.16), nv: 20, shape: t => cup(1)(0.16 + 0.84 * t), inside: true })))], { plane: l, color: 0xb06a8c, edge: 0xe7a5c4, rim: 0x5a2040, scale: 14, amp: 0.2 });
    const mu = []; for (let i = 0; i < 260; i++) { const t = -0.4 + 1.35 * K.rnd(), h = (T + 0.07 - Y) / 2, a = K.rnd() * TAU, f = edge(gob, 0.02, 5)(a) * cup(1)(t) - 0.035, q = sqrt(K.rnd()) * f; if (f < 0.01) continue; const z = gob.y + sin(a) * q; if (z > 0.02) continue; mu.push(item(K.place(K.ball(0.032 + 0.014 * K.rnd(), 1), gob.x + cos(a) * q, Y + h + h * t * 0.97, z))); }
    A.body("goblet", mu, { plane: A.whole, color: 0xf2dfc0, edge: 0xfff2da, rim: 0x7a6038, rough: 0.3, sky: 0.3 });
    A.body("enuc", [item(K.place(K.ell(0.07, 0.09, 0.07, 2, null, false, 16, 10), gob.x, Y + 0.14, gob.y))], Object.assign({ plane: late }, NUC));
    A.body("villi", rods(K, rest, T - 0.01, 0.0165, 0.13, 0.056), { plane: l, color: 0xe88ba6, edge: 0xf7c6d2, rim: 0x7a2c46, amp: 0.1, rough: 0.4 });
    const row = all.filter(c => c.row === 0).sort((a, b) => a.x - b.x), tj = [], at = []; row.slice(1).forEach((c, i) => { const x = (c.x + row[i].x) / 2; at.push(x); [0.86, 0.79].forEach((y, k) => tj.push(item(K.place(K.ell(0.022, k ? 0.013 : 0.026, 0.12, 3, null, false, 12, 8), x, y, -0.06)))); });
    A.body("tight", tj, { plane: A.whole, color: 0x3a9fb8, edge: 0x8fe0ee, rim: 0x0f4a5a, rough: 0.35 });
    const c = nearX(rest, -0.62), e = nearX(rest, 1.4); A.anchor("tall", [c.x, 0.35, 0], l); A.anchor("villi", [-1.1, T + 0.1, 0]); A.anchor("goblet", [gob.x, 0.6, 0.02]); A.anchor("tight", [at.reduce((m, x) => abs(x + 0.2) < abs(m + 0.2) ? x : m), 0.86, 0.05]); A.anchor("enuc", [e.x, Y + 0.36, 0.1]);
    A.anchorAt("top", "villi", [-0.8, 0, 0.4], T - 0.03, T + 0.14); A.anchorAt("top", "tall", [0, 0, 0.1], Y, T - 0.03); A.anchorAt("top", "goblet", [gob.x, 0, gob.y], Y + 0.3, T); A.anchorAt("top", "conn", [-0.6, 0, 0.2], -9, Y - 0.06);
  }

  /* Table 3.2: one layer of flat cells */
  function squamous(A) {
    const K = A.K, l = A.layer({ until: 0.62, depth: 0.3 }), late = A.layer({ from: 0.7, until: 0.95 }), Y = 0.32, all = sheet(K, 0.74, 0.22); bed(A, l, Y, [0.85, -0.55]);
    solid(A, "squam", all, l, late, { z0: Y, z1: Y + 0.19, q: 3, p: 12, nu: 30, nv: 10, at: 0.52, nuc: [0.15, 0.052, 0.12] });
    const c = nearX(all, -0.6), d = nearX(all, 0.6); A.anchor("squam", [c.x - 0.22, Y + 0.12, 0], l); A.anchor("enuc", [d.x, Y + 0.12, 0.08]);
  }

  /* Table 3.2: many layers, cube-like below and flat on top */
  function stratified(A) {
    const K = A.K, l = A.layer({ until: 0.62, depth: 0.3 }), late = A.layer({ from: 0.7, until: 0.95 }), Y = -0.42, low = [], top = []; let y = Y, mid = null;
    bed(A, l, Y, [0.95, -1.05]);
    [[0.34, 0.27], [0.25, 0.33], [0.22, 0.38], [0.19, 0.46], [0.15, 0.55], [0.12, 0.62], [0.1, 0.7], [0.085, 0.74]].forEach((r, i) => {
      const cells = sheet(K, r[1], 0.2), wave = (x, z) => 0.03 * sin(x * 2.1 + z + i * 0.3) * min(1, i), o = { z0: y, z1: y + r[0], q: i > 3 ? 3.4 : 7, p: 10, nu: 11, nv: 6, wave, to: (a, b, t) => [a, t + wave(a, b), b], nuc: i ? [min(0.12, r[1] * 0.24), r[0] * 0.27, 0.085] : [0.07, 0.11, 0.07], skin: { color: [0xb878b8, 0xc686b0, 0xd48fae, 0xdf98ae, 0xe6a2b2, 0xeaacb8, 0xeeb8be, 0xf0c4c4][i], edge: [0xdcb0e0, 0xe4b8da, 0xecbfd4, 0xf2c6d2, 0xf6ced4, 0xf8d6d8, 0xfadedc, 0xfce6e0][i] } };
      solid(A, i ? "layers" : "basal", cells, l, late, o); (i ? top : low).push(cells); if (i === 2) mid = y + r[0] / 2; y += r[0] + 0.004;
    });
    A.anchor("layers", [-0.3, y - 0.36, 0], l); A.anchor("basal", [nearX(low[0], 0.35).x, Y + 0.05, 0], l); A.anchor("enuc", [nearX(top[1], -0.9).x, mid, 0.08]);
  }

  /* Table 3.2: cube-like gland cells around a hollow, opening by a duct */
  function glandular(A) {
    const K = A.K, l = A.layer({ until: 0.62, depth: 0.42 }), C = -0.52, R = 0.77, r0 = 0.19, S = [], put = (g, c) => item(K.place(g, c[0], c[1], c[2]));
    const TOP = 1.12, flask = []; for (let i = 0; i <= 40; i++) { const a = -PI / 2 + i / 40 * (PI / 2 + 1.1), rr = R + 0.055; flask.push([max(0.001, cos(a) * rr), C + sin(a) * rr]); } flask.push([0.4, 0.42], [0.38, 0.6], [0.38, 1.0], [0.5, TOP - 0.004]);
    const hole = K.grid(56, flask.length + 1, (u, v) => { const i = round(v * (flask.length + 1)), p = i < flask.length ? flask[i] : i === flask.length ? [0.5, TOP + 0.02] : [0, TOP + 0.02], a = u * TAU; return [cos(a) * p[0], p[1], sin(a) * p[0]]; }, true);
    A.body("conn", [item(plate(K, -1.5, TOP))], { plane: l, color: 0xd99aa4, edge: 0xefc4c6, rim: 0x6a2f40, scale: 6, amp: 0.24, bump: 0.03, rough: 0.7 });
    A.body("base", [item(hole)], on(l, { color: 0x8a5bb0, edge: 0xefc4c6, back: "conn", rim: 0x3a2160, rough: 0.5, lip: 0 }));
    for (let i = 1; i < 9; i++) { const a = PI / 2 + i / 9 * TAU; S.push([cos(a), sin(a), 0]); }
    for (const s of [1, -1]) { for (let i = 0; i < 6; i++) { const a = PI / 2 + (i + 0.5) / 6 * TAU; S.push([cos(a) * 0.68, sin(a) * 0.68, s * 0.73]); } S.push([0, 0, s]); }
    const rc = (R + r0) / 2, seeds = S.map(d => [d[0] * rc, C + d[1] * rc, d[2] * rc]), out = [], room = [], nu = [], gr = []; let seen = null;
    /* the neck of the flask takes the place of the ninth cell */
    seeds.forEach((c, i) => {
      const d = S[i], P = seeds.concat([[0, C + rc, 0]]).filter(q => q !== c && hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < 1).map(q => { const n = [c[0] - q[0], c[1] - q[1], c[2] - q[2]], L = hypot(n[0], n[1], n[2]); return [-n[0] / L, -n[1] / L, -n[2] / L, L / 2]; }).concat([[d[0], d[1], d[2], R - 0.035 - rc], [-d[0], -d[1], -d[2], rc - r0]]);
      out.push(put(K.radial(facet(P, 0.004, 8), 30, 18), c)); if (d[2] > 0.1) return;
      room.push(put(K.radial(facet(P, 0.026, 7), 30, 18, true), c)); if (d[2] < -0.1) return;
      nu.push(put(K.ell(0.085, 0.085, 0.07, 2, null, false, 18, 12), [c[0] + d[0] * 0.17, c[1] + d[1] * 0.17, -0.03]));
      for (let k = 0; k < 34; k++) { const u = (K.rnd() - 0.62) * 0.36, v = (K.rnd() - 0.5) * (0.2 + (u + 0.24) * 0.5), z = -0.03 - 0.12 * K.rnd(); if (u > 0.05 && abs(v) < 0.14) continue; const q = [c[0] + d[0] * u - d[1] * v, c[1] + d[1] * u + d[0] * v, z]; gr.push(put(K.ball(0.026 + 0.01 * K.rnd(), 1), q)); if (i === 4 && (!seen || z > seen[2])) seen = q; }
    });
    A.body("gland", out, Object.assign({ plane: l }, PINK, { edge: 0xf6b6c8 })); A.body("gland", room, on(l, { color: 0xd8809c, edge: 0xf6b6c8, rim: 0x5a2040, lip: 0.012, scale: 24, amp: 0.25, rough: 0.55 }));
    A.body("enuc", nu, Object.assign({ plane: A.whole }, NUC)); A.body("grain", gr, { plane: A.whole, color: 0xa81f3a, edge: 0xd8506a, rim: 0x3a0612, rough: 0.35 });
    fibres(A, 46, y => { const h = y - C, w = (y > 0.35 ? 0.42 : max(0.42, sqrt(max(0, pow(R + 0.06, 2) - h * h)))) + 0.05, o = () => 0; return h < -R - 0.12 ? [[-HX + 0.03, HX - 0.03, o]] : [[-HX + 0.03, -w, o], [w, HX - 0.03, o]]; }, -1.5, TOP);
    /* duct: rings of small cells; the surface sheet joins it at the top */
    const du = [], dn = []; for (let k = 0; k < 5; k++) for (let i = 0; i < 10; i++) { const a = (i + 0.5 * (k & 1)) / 10 * TAU, c = [cos(a) * 0.255, 0.3 + k * 0.165, sin(a) * 0.255], P = [[cos(a), 0, sin(a), 0.105], [-cos(a), 0, -sin(a), 0.105], [-sin(a), 0, cos(a), 0.083], [sin(a), 0, -cos(a), 0.083], [0, 1, 0, 0.082], [0, -1, 0, 0.082]]; du.push(put(K.radial(facet(P, 0.004, 9), 16, 10), c)); if (c[2] < 0.05) dn.push(put(K.ell(0.04, 0.04, 0.04, 2, null, false, 10, 7), [c[0], c[1], min(c[2], -0.01)])); }
    A.body("duct", du, { plane: l, color: 0xc58ab8, edge: 0xecc3e2, rim: 0x5a2a55, scale: 14, amp: 0.2, rough: 0.45 });
    const all = sheet(K, 0.27, 0.14).filter(c => hypot(c.x, c.y) > 0.3); A.body("duct", all.map(q => item(pod(K, q, { z0: TOP + 0.003, z1: TOP + 0.2, w: 0.005, to: alongY, p: 9, nu: 12, nv: 7 }))), { plane: l, color: 0xc58ab8, edge: 0xecc3e2, rim: 0x5a2a55, scale: 14, amp: 0.2, rough: 0.45 });
    A.body("enuc", all.filter(c => abs(c.y) < 0.05).map(c => c.x).map(x => item(K.place(K.ball(0.05, 2), x, TOP + 0.1, 0))), Object.assign({ plane: l }, NUC));
    const g = seeds[2], e = S[2]; A.anchor("gland", [g[0] + e[0] * 0.22 - e[1] * 0.16, g[1] + e[1] * 0.22 + e[0] * 0.16, -0.05]); A.anchor("grain", [seen[0], seen[1], seen[2] + 0.03]); A.anchor("duct", [0.26, 0.62, 0]); A.anchor("enuc", [seeds[6][0] + S[6][0] * 0.17, seeds[6][1] + S[6][1] * 0.17, 0.05]); A.anchor("conn", [-1.4, 0.1, 0], l); A.anchor("base", [-R - 0.03, C - 0.1, -0.02]);
  }

  /* Table 3.2: receptor cells held between supporting cells */
  function sensory(A) {
    const K = A.K, l = A.layer({ until: 0.62, depth: 0.3 }), late = A.layer({ from: 0.7, until: 0.95 }), Y = -0.42, T = 0.86, all = sheet(K, 0.36, 0.08), rc = [-1.1, 0.05, 1.15].map(x => nearX(all, x)), more = all.filter(c => c.row === -2 && !(round(c.x * 3) % 2)), rec = rc.concat(more), rest = all.filter(c => !rec.includes(c));
    bed(A, l, Y, [-0.9, -1.1]); solid(A, "prop", rest, l, late, { z0: Y, z1: T, q: 14, nuc: [0.07, 0.13, 0.07], at: 0.36, skin: { color: 0xa98ac6, edge: 0xdccbee, rim: 0x3e2a5e } });
    /* a flask-shaped receptor in a socket of the supporting tissue */
    const flask = t => (0.52 + 0.42 * exp(-pow((t + 0.5) / 0.42, 2))) * pow(max(0, 1 - pow(abs(t), 9)), 0.3), B = { z0: -0.12, z1: T, to: alongY, p: 4, nu: 24, nv: 24, shape: flask };
    A.body("prop", rec.map(c => item(pod(K, c, { z0: Y, z1: T - 0.006, w: 0.004, to: alongY, p: 9, nu: 14, nv: 8, q: 14 }))).concat(rec.map(c => item(pod(K, c, Object.assign({}, B, { w: 0.008, inside: true }))))), { plane: l, color: 0xa98ac6, edge: 0xdccbee, rim: 0x3e2a5e, scale: 13, amp: 0.2, bump: 0.02, rough: 0.45 });
    A.body("sense", rec.map(c => item(pod(K, c, Object.assign({}, B, { w: 0.02, z1: T + 0.03 })))).concat(rc.map(c => item(K.place(K.ell(0.095, 0.14, 0.09, 2, null, true, 16, 10), c.x, 0.12, c.y)))), { plane: l, color: 0xc94a9c, edge: 0xef9fd0, rim: 0x5a1244, scale: 18, amp: 0.2, rough: 0.4 });
    A.body("enuc", rc.map(c => item(K.place(K.ell(0.088, 0.13, 0.084, 2, null, false, 18, 12), c.x, 0.12, c.y))), Object.assign({ plane: late }, NUC));
    const h = []; rec.forEach(c => { for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * 0.045 + (i > 5 ? 0.012 : 0), z = -0.045 * floor(i / 3), q = 0.27 + (i % 3) * 0.085; h.push(item(limb(K, [[c.x + x, T + 0.01, c.y + z], [c.x + x * 1.1 - 0.01, T + q * 0.55, c.y + z], [c.x + x * 1.3 - 0.07, T + q, c.y + z]], 0.0145, 0.007, 8, 6))); } });
    A.body("cilia", h, { plane: A.whole, color: 0xf0b8dc, edge: 0xf0b8dc, rim: 0x6a2a55, rough: 0.35 });
    const w = []; rc.forEach((c, i) => { for (let k = 0; k < 3; k++) { const o = (k - 1) * 0.055; w.push(item(K.tube([[c.x + o * 1.5, -0.07, 0.012], [c.x + o * 1.1, -0.3, 0.02], [c.x + o * 0.8 + 0.02, Y - 0.2, 0.022], [lerp(c.x, 0.7, 0.45) + o, -0.95 - i * 0.03, 0.022], [lerp(c.x, 1.2, 0.8) + o * 0.6, -1.28 + o * 0.5 + (i - 1) * 0.05, 0.022], [HX - 0.02, -1.36 + o * 0.5 + (i - 1) * 0.06, 0.02]], 0.017, 60, false, 7))); } });
    A.body("wire", w, { plane: A.whole, color: 0xe6b84a, edge: 0xffe19a, rim: 0x5e4208, rough: 0.4 });
    A.anchor("sense", [rc[1].x, 0.55, 0.02]); A.anchor("cilia", [rc[1].x - 0.04, T + 0.3, 0]); A.anchor("prop", [nearX(rest, 0.55).x, 0.6, 0], l); A.anchor("wire", [lerp(rc[0].x, 1.2, 0.8), -1.33, 0.04]); A.anchor("enuc", [rc[2].x, 0.12, 0.1]);
  }

  /* 3.25 blood: a vessel opened along its length */
  function blood(A) {
    const K = A.K, wall = A.layer({ until: 0.5, lift: -0.05, depth: 0.7 }), late = A.layer({ from: 0.55, until: 0.92, lift: 0.17, depth: 0.3 }), L = 1.95, R = x => 1.12 + 0.05 * sin(x * 1.7 + 0.5), pr = [];
    for (let i = 0; i <= 36; i++) { const x = lerp(-L, L, i / 36); pr.push([R(x) + 0.13, x]); } for (let i = 36; i >= 0; i--) { const x = lerp(-L, L, i / 36); pr.push([R(x) + 0.035, x]); }
    const lay = g => { g.rotateZ(-PI / 2); return g; }, inner = []; for (let i = 0; i <= 36; i++) { const x = lerp(-L, L, i / 36); inner.push([R(x) + 0.03, x]); } for (let i = 36; i >= 0; i--) { const x = lerp(-L, L, i / 36); inner.push([R(x), x]); }
    A.body("vwall", [item(lay(lathe(K, pr, 72)))], { plane: wall, color: 0xb9485a, edge: 0xe98f98, rim: 0x4a0f1c, scale: 5, amp: 0.26, bump: 0.03, rough: 0.5 });
    A.body("plasma", [item(lay(lathe(K, inner, 72)))], on(wall, { color: 0xc99a4c, edge: 0xf6dfa0, rim: 0x4a3208, scale: 6, amp: 0.2, bump: 0.02, rough: 0.35, sky: 0.12 }));
    /* flat lining cells show as low bumps with their nuclei */
    const en = []; for (let i = 0; i < 26; i++) { const x = lerp(-L + 0.15, L - 0.15, (i + 0.5) / 26), a = PI + 0.25 + ((i * 0.618) % 1) * (PI - 0.5), r = R(x) - 0.006; en.push(item(K.place(K.ell(0.1, 0.05, 0.016, 2, null, false, 14, 8), x, cos(a) * r, sin(a) * r, 0, 0, atan2(-cos(a), -sin(a)) * 1))); }
    A.body("vwall", en, { plane: wall, color: 0x8d62ad, edge: 0x8d62ad, rim: 0x2e1a4a, rough: 0.5 });
    const big = [[-0.62, 0.12, 0.17, 0.4], [0.78, -0.34, 0.17, 0.3]], used = big.map(b => b.slice()), rb = [], pl = [];
    let guard = 0; while (rb.length < 46 && guard++ < 6000) { const x = (K.rnd() * 2 - 1) * (L - 0.12), a = K.rnd() * TAU, q = sqrt(K.rnd()) * 0.88, y = cos(a) * q, z = min(x > 1.2 ? -0.05 : 0.42, sin(a) * q); if (used.some(u => hypot(u[0] - x, u[1] - y, u[2] - z) < u[3] + 0.215)) continue; used.push([x, y, z, 0.14]); rb.push({ x, y, z, g: K.place(disc(K, 0.205), x, y, z, K.rnd() * 6, (K.rnd() - 0.5) * 2.2, (K.rnd() - 0.5) * 2.2) }); }
    guard = 0; while (pl.length < 34 && guard++ < 6000) { const x = (K.rnd() * 2 - 1) * (L - 0.1), a = K.rnd() * TAU, q = sqrt(K.rnd()) * 0.92, y = cos(a) * q, z = min(x > 1.2 ? 0 : 0.4, sin(a) * q); if (used.some(u => hypot(u[0] - x, u[1] - y, u[2] - z) < u[3] + 0.09)) continue; used.push([x, y, z, 0.05]); const s = K.rnd() * 9; pl.push({ x, y, z, g: K.place(K.grid(14, 9, (u, v) => { const t = u * TAU, b = v * PI, r = 0.055 * (1 + 0.32 * sin(t * 4 + s) * sin(b) + 0.2 * cos(b * 5 + s)); return [cos(t) * sin(b) * r, sin(t) * sin(b) * r, cos(b) * r * 0.6]; }), x, y, z, s, s * 2) }); }
    A.body("rbc", rb, { plane: late, color: 0xc4201f, edge: 0xf0776a, rim: 0x5a0a08, scale: 9, amp: 0.1, bump: 0.006, rough: 0.3, sky: 0.26 });
    A.body("platelet", pl, { plane: A.whole, color: 0xf3e6c8, edge: 0xf3e6c8, rim: 0x6a5a38, rough: 0.45 });
    /* white cells: folded surface, cytoplasm, and the nucleus that tells them apart */
    const white = (id, c, r, lobes, skin) => {
      const put = g => item(K.place(g, c[0], c[1], c[2])), f = k => (x, y, z) => r * k * (1 + 0.035 * sin(x * 11 + y * 7) * sin(y * 9 - z * 8) + 0.02 * sin(z * 17 + x * 13)), blob = (s, inside) => lobes.map(b => item(K.place(K.ell(b[3] * s, b[4] * s, b[3] * s * 0.9, 2, null, inside, 22, 14), c[0] + b[0], c[1] + b[1], c[2] + b[2], b[5] || 0)));
      A.body(id, [put(K.radial(f(1), 60, 34)), put(K.radial(f(0.965), 44, 24, true))], Object.assign({ plane: late, scale: 16, amp: 0.2, bump: 0.05, rough: 0.45 }, skin[0])); A.body(id, [put(K.radial(f(0.955), 44, 24))].concat(blob(1.05, true)), Object.assign({ plane: late, scale: 26, amp: 0.3, rough: 0.5 }, skin[1])); A.body(id, blob(1), { plane: A.whole, color: 0x6a3aa0, edge: 0x8a5abf, rim: 0x2a1450, scale: 18, amp: 0.4, bump: 0.02, rough: 0.4 });
    };
    white("neut", big[0], 0.4, [[-0.17, 0.09, 0, 0.115, 0.1, 0.5], [-0.02, 0.19, -0.02, 0.09, 0.075, 0], [0.15, 0.1, 0, 0.115, 0.1, -0.6], [0.14, -0.1, -0.01, 0.1, 0.12, 0.3], [-0.1, 0.15, -0.02, 0.07, 0.05, 0.8], [0.07, 0.16, -0.02, 0.07, 0.045, -0.7], [0.16, 0, -0.02, 0.05, 0.08, 0]], [{ color: 0xb9a6dc, edge: 0xe9defa, rim: 0x4a3a78 }, { color: 0xd8c6ea, edge: 0xddc9ee, rim: 0x4a3a78 }]);
    white("lymph", big[1], 0.29, [[0.012, 0, 0, 0.22, 0.215, 0]], [{ color: 0x8fb0dc, edge: 0xd6e8fb, rim: 0x2a4a78 }, { color: 0xb8d0ee, edge: 0xbcd6f2, rim: 0x2a4a78 }]);
    const best = (L, X, Y) => L.reduce((m, c) => hypot(c.x - X, c.y - Y) - c.z * 0.5 < hypot(m.x - X, m.y - Y) - m.z * 0.5 ? c : m), r = best(rb.filter(c => c.z > -0.06 && c.z < 0.13), 0.2, 0.5), p = best(pl, 0.2, -0.4);
    A.anchor("vwall", [-1.0, -1.17, -0.02]); A.anchor("plasma", [1.35, 0.25, -0.95]); A.anchor("rbc", [r.x, r.y, r.z + 0.03]); A.anchor("neut", [-0.5, 0.3, 0.27]); A.anchor("lymph", [0.8, -0.34, 0.36]); A.anchor("platelet", [p.x, p.y, p.z + 0.05]);
  }

  /* 3.30 skeletal muscle: tendon, covering, bundles, fibres, myofibrils */
  function muscle(A) {
    const K = A.K, skin = A.layer({ until: 0.34, lift: -0.06, depth: 0.5 }), wrap = A.layer({ from: 0.28, until: 0.62, lift: 0.02, depth: 0.3 }), last = A.layer({ from: 0.6, until: 0.92, lift: 0, depth: 0.2 }), x0 = -1.5;
    const M = x => 0.2 + 0.86 * step(-1.9, -0.2, x) - 0.05 * step(0.4, 1.6, x), F = x => M(x) / 1.06, sx = 0.3, pr = [], n = 34, end = [0.2, 0.86, 0.78, 0.7, 0.8, 0.66, 0.74];
    for (let i = 0; i <= n; i++) { const x = lerp(x0 - 0.35, sx, i / n); pr.push([M(x), x]); } for (let i = n; i >= 0; i--) { const x = lerp(x0 - 0.35, sx, i / n); pr.push([M(x) - 0.05, x]); }
    const lay = g => { g.rotateZ(-PI / 2); return g; };
    A.body("epim", [item(lay(lathe(K, pr, 64)))], { plane: skin, color: 0x8fb4c4, edge: 0xdceef4, rim: 0x2f5a6c, scale: 5, amp: 0.2, bump: 0.02, rough: 0.3, sky: 0.26 });
    const cen = [[0, 0]].concat(Array.from({ length: 6 }, (_, i) => { const a = PI / 2 + i * PI / 3; return [cos(a) * 0.655, sin(a) * 0.655]; })), hex = [[0, 0]].concat(Array.from({ length: 6 }, (_, i) => { const a = i * PI / 3 + 0.26; return [cos(a) * 0.205, sin(a) * 0.205]; }));
    /* a strand that follows the belly of the muscle */
    const strand = (z, y, r, a, b, inside, seg, rs) => K.grid(rs || 12, seg || 26, (u, v) => { const n = seg || 26, j = round(v * n), x = lerp(a, b, clamp((j - 1) / (n - 2), 0, 1)), f = F(x), q = j && j < n ? r * f : 0, w = u * TAU; return [x, y * f + cos(w) * q, z * f + sin(w) * q]; }, inside);
    const red = { color: 0xc23a34, edge: 0xe57d70, rim: 0x4a0c0c, scale: 10, amp: 0.12, bump: 0.012, rough: 0.42, band: [38, 0.42] }, W = [], P = [], fr = [], fp = [], mf = [], nu = [], nu0 = [], nu1 = [], fr0 = [], fr1 = [];
    cen.forEach((c, k) => {
      const z = c[0], y = c[1], e = end[k] + (k ? 0.1 : 0.2); W.push(item(strand(z, y, 0.318, x0, e - 0.42, false, 30, 26))); P.push(item(strand(z, y, 0.3, x0 + 0.02, e - 0.4, true, 24, 22)));
      hex.forEach((h, j) => { const Z = z + h[0], Y = y + h[1], onCut = abs(Z) < 0.075, len = e + 0.62 + 0.1 * K.rnd() + (k ? 0 : 0.12), r = 0.098; if (z < -0.2 && Z < -0.7) return;
        const g = item(strand(Z, Y, r, x0 + 0.05, len, false, 40, 12)); if (k && onCut && abs(z) < 0.1) fr1.push(g); else if (!k && onCut) { fr0.push(g); fp.push(item(strand(Z, Y, r * 0.9, x0 + 0.07, len + 0.01, true, 30, 12))); for (let i = 0; i < 7; i++) { const a = i * PI / 3, q = i ? r * 0.58 : 0; mf.push(item(strand(Z + sin(a) * q, Y + cos(a) * q, r * 0.27, x0 + 0.1, len + (k === 0 && j === 0 ? 0.4 : 0.03) + 0.02 * K.rnd(), false, 26, 7))); } } else fr.push(g);
        const cut = abs(z) < 0.1 && onCut; for (let i = 0; i < 2; i++) { const x = lerp(e - 0.3, len - 0.14, (i + 0.3 + 0.4 * K.rnd()) / 2), a = cut ? 0.9 + i * 1.2 : K.rnd() * TAU, f = F(x); if (k === 4 && !j && i) A.anchor("mnuc", [x, Y * f + cos(a) * r * f, Z * f + sin(a) * r * f + 0.01]); (cut ? k ? nu1 : nu0 : nu).push(item(K.place(K.ell(0.062, 0.028, 0.016, 2, null, false, 12, 7), x, Y * f + cos(a) * r * f, Z * f + sin(a) * r * f, 0, 0, a + PI / 2))); } });
    });
    const f1 = { color: 0xd8a49a, edge: 0xf6d8cc, rim: 0x6a3a34, scale: 8, amp: 0.2, bump: 0.02, rough: 0.45 }; A.body("fasc", W, Object.assign({ plane: wrap }, f1)); A.body("fasc", P, on(wrap, Object.assign({}, f1, { color: 0xa85a50, lip: 0.014 })));
    A.body("fibre", fr, Object.assign({ plane: wrap }, red)); A.body("fibre", fr0, Object.assign({ plane: last }, red)); A.body("fibre", fr1, Object.assign({ plane: A.whole }, red)); A.body("mnuc", nu1, Object.assign({ plane: A.whole }, NUC)); A.body("fibre", fp, on(last, { color: 0x6a1814, edge: 0xe57d70, rim: 0x2a0606, lip: 0.008 }));
    A.body("fibril", mf, { plane: A.whole, color: 0xe06a58, edge: 0xf2a08e, rim: 0x5a1410, rough: 0.4, band: [60, 0.5] }); A.body("mnuc", nu, Object.assign({ plane: wrap }, NUC)); A.body("mnuc", nu0, Object.assign({ plane: last }, NUC));
    /* tendon: a cord of pale fibres that spreads over the end of the muscle */
    const td = [], tm = x => 0.13 + 0.16 * step(-1.85, -1.4, x) + 0.05 * step(-1.95, -2.2, x); td.push(item(K.grid(34, 26, (u, v) => { const x = lerp(-2.2, -1.36, clamp((v * 26 - 1) / 24, 0, 1)), q = v === 0 || v === 1 ? 0 : tm(x) * (1 + 0.05 * sin(u * TAU * 9)), a = u * TAU; return [x, cos(a) * q, sin(a) * q]; })));
    A.body("tendon", td, { plane: skin, color: 0xe9e2cf, edge: 0xf8f3e4, rim: 0x6a6450, scale: 6, amp: 0.16, bump: 0.03, rough: 0.4 }); const tf = []; for (let i = 0; i < 26; i++) { const a = K.rnd() * TAU, q = sqrt(K.rnd()) * 0.8; tf.push(item(K.tube([-2.18, -1.95, -1.7, -1.45, -1.3].map(x => [x, cos(a) * q * tm(x), min(-0.075, -abs(sin(a)) * q * tm(x))]), 0.014, 18, false, 5))); } A.body("tendon", tf, { plane: A.whole, color: 0xd6cba8, edge: 0xd6cba8, rim: 0x6a6450 });
    A.anchor("epim", [-0.45, M(-0.45) - 0.02, -0.06]); A.anchor("fasc", [-0.1, 0.36, 0.0]); A.anchor("fibre", [1.05, 0.82, 0.02]); A.anchor("band", [1.28, 0.55, 0.05]); A.anchor("fibril", [1.3, 0, 0.05]); A.anchor("tendon", [-1.85, 0, -0.03]);
  }

  /* 3.34 neuron */
  function neuron(A) {
    const K = A.K, l = A.layer({ until: 0.5, depth: 0.3 }), late = A.layer({ from: 0.55, until: 0.78, depth: 0.2 }), my = A.layer({ from: 0.7, until: 0.95, depth: 0.2 }), C = [-1.05, 0.3, 0];
    const D = [[0.02, 1, -0.12], [-0.85, 0.62, -0.05], [-1, -0.15, -0.2], [-0.62, -0.82, 0], [0.12, -1, -0.15], [0.72, 0.72, -0.2]].map(d => { const h = hypot(d[0], d[1], d[2]); return d.map(v => v / h); }), ax = [0.93, -0.36, 0];
    const R = k => (x, y, z) => { let r = 0.32; D.forEach(d => { r += 0.15 * exp(13 * (d[0] * x + d[1] * y + d[2] * z - 1)); }); r += 0.17 * exp(15 * (ax[0] * x + ax[1] * y - 1)); return r * k; }, put = g => item(K.place(g, C[0], C[1], C[2]));
    const cell = { color: 0x4f9fc0, edge: 0x9bd3e8, rim: 0x1b4a66, scale: 11, amp: 0.22, bump: 0.03, rough: 0.4 };
    A.body("soma", [put(K.radial(R(1), 110, 64)), put(K.radial(R(0.95), 90, 50, true))], Object.assign({ plane: l }, cell, { edge: 0xcff0fa })); A.body("soma", [put(K.radial(R(0.94), 90, 50)), put(K.ell(0.163, 0.158, 0.163, 2, null, true, 30, 18))], Object.assign({ plane: l }, cell, { color: 0x4f9fc0, edge: 0x7dbdd6, scale: 30, amp: 0.4 }));
    A.body("nnuc", [put(K.ell(0.155, 0.15, 0.155, 2, null, false, 32, 20)), put(K.ell(0.055, 0.055, 0.055, 2, null, true, 16, 10))], Object.assign({ plane: late }, NUC)); A.body("nnuc", [put(K.ball(0.052, 3))], { color: 0x4a1f86, edge: 0x4a1f86, rim: 0x1a0a3a, plane: A.whole });
    /* dendrites: each stem forks twice */
    const de = [], grow = (p, d, r, len, k) => { const q = [p, [0, 1, 2].map(i => p[i] + d[i] * len * 0.5 + (K.rnd() - 0.5) * 0.06), [0, 1, 2].map(i => p[i] + d[i] * len)]; de.push(item(limb(K, q, r, r * 0.52, 12, 8))); if (!k) return; const a = atan2(d[1], d[0]); (k > 1 ? [0.5, -0.45, 0.02] : [0.42, -0.5]).forEach(t => { const w = a + t + (K.rnd() - 0.5) * 0.25; grow(q[2], [cos(w), sin(w), d[2] * 0.7 + (K.rnd() - 0.5) * 0.4], r * 0.52, len * (0.62 + 0.2 * K.rnd()), k - 1); }); };
    D.forEach(d => { const r = R(0.96)(d[0], d[1], d[2]); grow([C[0] + d[0] * (r - 0.05), C[1] + d[1] * (r - 0.05), C[2] + d[2] * (r - 0.05)], d, 0.066, 0.34, 2); });
    A.body("dend", de, Object.assign({}, cell, { color: 0x5fb0c8 }));
    const path = [[-0.68, 0.16, 0], [-0.4, 0.05, 0], [0, -0.1, 0], [0.5, -0.22, 0], [1.0, -0.33, 0], [1.42, -0.46, 0]], cv = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(p[0], p[1], p[2]))), pt = t => { const v = cv.getPointAt(clamp(t, 0, 1)); return [v.x, v.y, 0]; };
    A.body("axon", [item(limb(K, path, t => 0.036 + 0.05 * exp(-t * 26), 0, 90, 12))], Object.assign({ plane: A.whole }, cell, { color: 0x6fc0d8, edge: 0xbfe8f4 }));
    /* wrapped segments: pale layers one inside the other, bare gaps between */
    const seg = [], N = 5, a0 = 0.15, a1 = 0.97, ring = (f, inside, e) => seg.map(s => { const m = 16; return item(K.grid(22, m, (u, v) => { const t = lerp(s[0] + e, s[1] - e, v), p = pt(t), q = pt(t + 0.004), d = hypot(q[0] - p[0], q[1] - p[1]) || 1, r = v === 0 || v === 1 ? 0 : 0.125 * f * pow(max(0, 1 - pow(abs(2 * v - 1), 7)), 0.4), a = u * TAU; return [p[0] - (q[1] - p[1]) / d * cos(a) * r, p[1] + (q[0] - p[0]) / d * cos(a) * r, sin(a) * r]; }, inside)); });
    for (let i = 0; i < N; i++) { const w = (a1 - a0) / N; seg.push([a0 + i * w + 0.013, a0 + (i + 1) * w - 0.013]); }
    [[1, 0xe8cf94, 0xf6e5b6], [0.84, 0xc8a45c, 0xd8b670], [0.7, 0xe8cf94, 0xf6e5b6], [0.56, 0xc8a45c, 0xd8b670]].forEach((q, i, L) => { if (i) A.body("myelin", ring(q[0] + 0.012, true, 0.001), { plane: my, color: 0x8a6a2c, edge: L[i - 1][2] }); A.body("myelin", ring(q[0], false, 0), { plane: my, color: q[1], edge: q[2], rim: 0x5e4a1c, scale: 9, amp: 0.14, bump: 0.01, rough: 0.4 }); });
    A.body("myelin", ring(0.42, true, -0.0005), on(my, { color: 0x7a5c24, edge: 0xd8b670, lip: 0.006 }));
    A.body("node", seg.slice(1).map(s => { const p = pt(s[0] - 0.026), q = pt(s[0]); return item(K.tube([p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], q], 0.044, 6, false, 14)); }), { plane: A.whole, color: 0xf0b24a, edge: 0xf0b24a, rim: 0x5e3a08, rough: 0.4 });
    const te = [], bt = [], fork = (p, a, r, len, k) => { const e = [p[0] + cos(a) * len, p[1] + sin(a) * len, p[2] + (K.rnd() - 0.5) * 0.12]; te.push(item(limb(K, [p, [(p[0] + e[0]) / 2 + (K.rnd() - 0.5) * 0.03, (p[1] + e[1]) / 2, (p[2] + e[2]) / 2], e], r, r * 0.7, 8, 7))); if (!k) { bt.push(item(K.place(K.ball(0.042, 2), e[0], e[1], e[2]))); return; } [0.42, -0.42].forEach(t => fork(e, a + t + (K.rnd() - 0.5) * 0.2, r * 0.72, len * 0.8, k - 1)); };
    [0.55, -0.12, -0.85].forEach(t => fork([1.42, -0.46, 0], t - 0.15, 0.027, 0.2, 2)); A.body("term", te, Object.assign({}, cell, { color: 0x5fb0c8 })); A.body("term", bt, { color: 0xf0b24a, edge: 0xf0b24a, rim: 0x5e3a08, rough: 0.35 });
    const g = pt(seg[2][0] - 0.013), h = pt((seg[2][0] + seg[2][1]) / 2), x = pt(0.1);
    A.anchor("soma", [C[0] - 0.24, C[1] + 0.05, 0]); A.anchor("nnuc", [C[0], C[1], 0.14]); A.anchor("dend", [C[0] - 0.62, C[1] + 0.44, 0]); A.anchor("axon", [x[0], x[1], 0.05]); A.anchor("myelin", [h[0], h[1] + 0.09, 0.03]); A.anchor("node", [g[0], g[1], 0.045]); A.anchor("term", [1.75, -0.62, 0.02]);
  }

  /* ------------------------------- registry ------------------------------- */
  /* parts are listed as "id at cut zoom", in the order of the guided tour */
  const list = s => s.split(";").map(r => { const [id, at, cut, zoom, yaw, pol] = r.trim().split(/\s+/); return part(id, Object.assign({ at: +at, cut: +cut, zoom: +zoom }, yaw ? { view: [+yaw, +pol] } : null)); });
  const EPI = { half: [2, 1.55, 0.86], fit: [2, 1.58, 1], dirs: ["front"], home: { front: [-0.4, 1.16], top: [-0.35, 0.55] } }, epi = (o) => Object.assign({}, EPI, o);
  const EPI_STEPS = [[0, "Closed block of tissue", "ऊतक का बंद खंड"], [0.1, "Cutting through the cells", "कोशिकाओं को काटते हुए"], [0.6, "Cut face: cells and nuclei", "कटी सतह: कोशिकाएँ और केंद्रक"], [0.93, "Nuclei opened", "केंद्रक खुले"]];
  const MODELS = {
    root: { label: ["Root tip", "मूल शीर्ष"], half: [1.4, 1.7, 0.96], fit: [1.75, 1.62, 1], dirs: ["front"], home: { front: [-0.3, 1.32] }, build: rootTip,
      parts: list("rootcap 0.55 0.9 0.5; apical 0.62 0.9 0.42; bignuc 0.62 0.9 0.24; divide 0.62 0.9 0.2; elong 0.6 0.9 0.46; strand 0.6 0.9 0.46; hair 0 0.9 0.5"),
      intro: ["The tip of a root. Cut it open and compare the small dividing cells below with the long cells above.", "जड़ का सिरा। इसे काटकर नीचे की छोटी, विभाजित होती कोशिकाओं की तुलना ऊपर की लंबी कोशिकाओं से करें।"],
      stages: [[0, "Closed: root surface", "बंद: जड़ की सतह"], [0.08, "Cutting towards the centre", "केंद्र की ओर काटते हुए"], [0.66, "Section through the centre", "केंद्र से होकर कटाव"]] },
    shoot: { label: ["Shoot tip", "प्ररोह शीर्ष"], half: [1.4, 1.7, 0.72], fit: [1.75, 1.6, 1], dirs: ["front"], home: { front: [-0.3, 1.32] }, build: shootTip,
      parts: list("yleaf 0.5 0.9 0.6; apical 0.62 0.9 0.4; bignuc 0.62 0.9 0.24; divide 0.62 0.9 0.2; primord 0.6 0.9 0.36; bud 0.6 0.9 0.36; strand 0.62 0.9 0.44"),
      intro: ["The tip of a shoot. Young leaves cover a small dome of dividing cells.", "प्ररोह का सिरा। नवीन पत्तियाँ विभाजित होती कोशिकाओं के छोटे गुंबद को ढकती हैं।"],
      stages: [[0, "Closed: young leaves", "बंद: नवीन पत्तियाँ"], [0.08, "Cutting towards the centre", "केंद्र की ओर काटते हुए"], [0.66, "Section through the centre", "केंद्र से होकर कटाव"]] },
    stem: { label: ["In the stem", "तने में"], half: [1.8, 1.8, 0.76], fit: [1.95, 1.72, 1.1], flush: true, dirs: ["front", "side"], home: { front: [-0.42, 1.2], side: [1, 1.15] }, build: stem,
      parts: list("cuticle 0 0.9 0.4; epiderm 0 0.9 0.34; collen 0 0.9 0.34; paren 0 0.9 0.36; scler 0 0.9 0.32; phloem 0 0.9 0.32; cambium 0 0.9 0.28; xylem 0 0.9 0.32; pith 0 0.9 0.42"),
      intro: ["A young stem cut across. Move the slider and the rings of tissue step back, outermost first.", "नए तने की आड़ी काट। स्लाइडर चलाने पर ऊतकों के घेरे बाहर से भीतर की ओर सीढ़ी की तरह पीछे हटते हैं।"],
      stages: [[0, "Flat cut face", "समतल कटी सतह"], [0.04, "Epidermis steps back", "एपिडर्मिस पीछे हटती है"], [0.2, "Cortex steps back", "वल्कुट पीछे हटता है"], [0.4, "Vascular bundles stand out", "संवहन-पुल उभरते हैं"], [0.72, "Pith stands out", "पिथ उभरता है"]] },
    paren: { label: ["Parenchyma", "पैरेन्काइमा"], half: [2.3, 1.34, 1.14], fit: [2.2, 1.5, 1.1], dirs: ["front"], build: parenchyma,
      parts: list("thin 0 0.62 0.4; gap 0.58 0.62 0.26; vac 0.58 0.88 0.4; nuc 0.62 0.98 0.24; chlp 0.58 0.88 0.32"),
      intro: ["A block of parenchyma. Cut through the rounded, living cells.", "पैरेन्काइमा का एक खंड। इसकी गोल, जीवित कोशिकाओं को काटकर देखें।"],
      stages: [[0, "Closed: cell walls", "बंद: कोशिका भित्तियाँ"], [0.08, "Cell walls opening", "कोशिका भित्तियाँ खुल रही हैं"], [0.6, "Vacuoles opening", "रिक्तिकाएँ खुल रही हैं"], [0.95, "Nuclei opened", "केंद्रक खुले"]] },
    collen: { label: ["Collenchyma", "कोलेन्काइमा"], half: [1.75, 1.42, 1.16], fit: [1.75, 1.36, 1.1], home: { front: [-0.5, 1.16], side: [1, 1.15], top: [-0.4, 0.6] }, build: collenchyma,
      parts: list("corner 0 0.8 0.22; living 0 0.8 0.28; nuc 0.7 0.8 0.24; chlp 0.7 0.8 0.24"),
      intro: ["A bundle of collenchyma. Cut it across to see the thick corners; cut it from the side to see how long the cells are.", "कोलेन्काइमा का बंडल। मोटे कोने देखने के लिए सामने से काटें और कोशिकाओं की लंबाई देखने के लिए बगल से।"],
      stages: [[0, "Closed: ends of the cells", "बंद: कोशिकाओं के सिरे"], [0.08, "Cutting across the cells", "कोशिकाओं को आड़ा काटते हुए"], [0.7, "Cut face: thick corners", "कटी सतह: मोटे कोने"]] },
    scler: { label: ["Sclerenchyma", "स्क्लेरेन्काइमा"], half: [1.65, 1.5, 1.6], fit: [1.75, 1.45, 1.1], home: { front: [-0.62, 1.14], side: [1, 1.15], top: [-0.4, 0.6] }, build: sclerenchyma,
      parts: list("lignin 0.6 0.8 0.24; lumen 0.6 0.8 0.18; taper 0 0.8 0.42 -0.9 1.05"),
      intro: ["A bundle of sclerenchyma fibres. The cut face shows how much of each cell is wall.", "स्क्लेरेन्काइमा रेशों का बंडल। कटी सतह दिखाती है कि हर कोशिका का कितना बड़ा भाग भित्ति है।"],
      stages: [[0, "Closed: pointed fibres", "बंद: नुकीले रेशे"], [0.08, "Cutting across the fibres", "रेशों को आड़ा काटते हुए"], [0.62, "Cut face: thick walls", "कटी सतह: मोटी भित्तियाँ"]] },
    xylem: { label: ["Xylem", "जाइलम"], half: [1.95, 1.64, 0.62], fit: [1.95, 1.58, 1], dirs: ["front", "top"], home: { front: [-0.35, 1.2], top: [-0.3, 0.7] }, build: xylem,
      parts: list("vessel 0.36 0.9 0.6; pits 0.36 0.9 0.26; tracheid 0.56 0.9 0.44; xpar 0.7 0.9 0.36; xfib 0.7 0.9 0.36"),
      intro: ["A piece of xylem opened along its length. The wide tube is a vessel.", "लंबाई में खोला गया जाइलम। चौड़ी नली वाहिका है।"],
      stages: [[0, "Closed: outer walls", "बंद: बाहरी भित्तियाँ"], [0.08, "Vessel opening", "वाहिका खुल रही है"], [0.42, "Tracheids opening", "ट्रैकिड खुल रहे हैं"], [0.62, "Parenchyma and fibres opening", "पैरेन्काइमा और रेशे खुल रहे हैं"], [0.78, "All parts open", "सभी भाग खुले"]] },
    phloem: { label: ["Phloem", "फ्लोएम"], half: [1.95, 1.64, 0.6], fit: [1.95, 1.58, 1], dirs: ["front", "top"], home: { front: [-0.35, 1.2], top: [-0.3, 0.7] }, build: phloem,
      parts: list("sieve 0.36 0.9 0.6; plate 0.36 0.9 0.3 -0.3 0.72; comp 0.56 0.9 0.4; desmo 0.56 0.9 0.24; ppar 0.7 0.9 0.4; pfib 0.7 0.9 0.4"),
      intro: ["A piece of phloem opened along its length. Compare the sieve tube with the companion cells beside it.", "लंबाई में खोला गया फ्लोएम। चालनी नलिका की तुलना उसके पास की सहचर कोशिकाओं से करें।"],
      stages: [[0, "Closed: outer walls", "बंद: बाहरी भित्तियाँ"], [0.08, "Sieve tube opening", "चालनी नलिका खुल रही है"], [0.42, "Companion cells opening", "सहचर कोशिकाएँ खुल रही हैं"], [0.62, "Parenchyma and fibres opening", "पैरेन्काइमा और रेशे खुल रहे हैं"], [0.78, "All parts open", "सभी भाग खुले"]] },
    tall: epi({ label: ["Columnar", "स्तंभाकार"], build: columnar, stages: EPI_STEPS, dirs: ["front", "top"],
      parts: list("tall 0 0.8 0.44; villi 0.6 0.8 0.28; tight 0.6 0.8 0.24; goblet 0.6 0.8 0.34; enuc 0.6 0.96 0.24; base 0 0.8 0.32; conn 0 0.8 0.42; capil 0.6 0.8 0.3"),
      intro: ["Columnar epithelium of the small intestine: one layer of tall cells.", "छोटी आँत की स्तंभाकार उपकला: लंबी कोशिकाओं की एकल परत।"] }),
    flat: epi({ label: ["Squamous", "शल्की"], build: squamous, stages: EPI_STEPS,
      parts: list("squam 0 0.8 0.4; enuc 0.6 0.96 0.3; base 0 0.8 0.32; conn 0 0.8 0.42; capil 0.6 0.8 0.3"),
      intro: ["Simple squamous epithelium: one layer of flat cells, thin enough for quick diffusion.", "सरल शल्की उपकला: चपटी कोशिकाओं की एकल परत, जो शीघ्र विसरण के लिए पर्याप्त पतली है।"] }),
    many: epi({ label: ["Stratified", "स्तरित"], build: stratified, stages: EPI_STEPS,
      parts: list("layers 0 0.8 0.42; basal 0 0.8 0.3; enuc 0.6 0.96 0.26; base 0 0.8 0.32; conn 0 0.8 0.42; capil 0.6 0.8 0.3"),
      intro: ["Stratified squamous epithelium: many layers that protect the surface.", "स्तरित शल्की उपकला: अनेक परतें, जो सतह की रक्षा करती हैं।"] }),
    gland: epi({ label: ["Glandular", "ग्रंथिल"], build: glandular, stages: [[0, "Closed block of tissue", "ऊतक का बंद खंड"], [0.1, "Cutting towards the gland", "ग्रंथि की ओर काटते हुए"], [0.6, "Gland and duct opened", "ग्रंथि और वाहिनी खुली"]],
      parts: list("gland 0.6 0.8 0.4; grain 0.6 0.8 0.28; duct 0.6 0.8 0.36; enuc 0.6 0.8 0.26; base 0.6 0.8 0.36; conn 0 0.8 0.5"),
      intro: ["Glandular epithelium: cube-like cells arranged as a small gland with its duct.", "ग्रंथिल उपकला: घनाकार कोशिकाएँ, जो वाहिनी वाली छोटी ग्रंथि बनाती हैं।"] }),
    sense: epi({ label: ["Sensory", "संवेदी"], build: sensory, stages: EPI_STEPS,
      parts: list("sense 0.6 0.8 0.36; cilia 0.6 0.8 0.26; prop 0 0.8 0.4; wire 0.6 0.8 0.42; enuc 0.6 0.96 0.24; base 0 0.8 0.32; conn 0 0.8 0.42; capil 0.6 0.8 0.3"),
      intro: ["Sensory epithelium: receptor cells between supporting cells, joined to nerve fibres.", "संवेदी उपकला: सहारा देने वाली कोशिकाओं के बीच ग्राही कोशिकाएँ, जो तंत्रिका तंतुओं से जुड़ी हैं।"] }),
    blood: { label: ["Blood", "रक्त"], half: [2, 1.3, 1.3], fit: [2.05, 1.3, 1], dirs: ["front"], home: { front: [-0.32, 1.28] }, build: blood,
      parts: list("vwall 0.45 0.52 0.6; plasma 0.45 0.52 0.6; rbc 0.4 0.95 0.3; neut 0.4 0.95 0.34; lymph 0.4 0.95 0.3; platelet 0.4 0.95 0.2"),
      intro: ["Blood inside a vessel. Open the wall to see plasma and the cells that float in it.", "वाहिका के भीतर रक्त। भित्ति खोलकर प्लाज़्मा और उसमें तैरती कोशिकाएँ देखें।"],
      stages: [[0, "Closed: blood vessel", "बंद: रक्त-वाहिका"], [0.08, "Vessel wall opening", "वाहिका की भित्ति खुल रही है"], [0.5, "Blood cells in plasma", "प्लाज़्मा में रक्त कोशिकाएँ"], [0.72, "Cells opening: look for a nucleus", "कोशिकाएँ खुल रही हैं: केंद्रक ढूँढें"]] },
    muscle: { label: ["Skeletal muscle", "कंकाल पेशी"], half: [2.1, 1.1, 1.08], fit: [2.05, 1.2, 1], dirs: ["front"], home: { front: [-0.3, 1.22] }, build: muscle,
      parts: list("tendon 0.1 0.6 0.46; epim 0.3 0.4 0.5; fasc 0.55 0.64 0.44; fibre 0.5 0.7 0.34; band 0.5 0.7 0.24; mnuc 0.5 0.7 0.26; fibril 0.5 0.95 0.3"),
      intro: ["A skeletal muscle. Open its covering, then the bundles, then the fibres.", "कंकाल पेशी। पहले इसका आवरण, फिर बंडल और फिर रेशे खोलें।"],
      stages: [[0, "Closed: whole muscle", "बंद: पूरी पेशी"], [0.06, "Covering opening", "आवरण खुल रहा है"], [0.32, "Bundles opening", "बंडल खुल रहे हैं"], [0.62, "Fibres opening", "रेशे खुल रहे हैं"], [0.9, "Myofibrils inside the fibres", "रेशों के भीतर मायोफिब्रिल"]] },
    neuron: { label: ["Neuron", "न्यूरॉन"], half: [2.1, 1.3, 0.5], fit: [2.05, 1.3, 1], dirs: ["front"], home: { front: [-0.25, 1.36] }, build: neuron,
      parts: list("dend 0 0.9 0.46; soma 0.46 0.52 0.4; nnuc 0.5 0.8 0.28; axon 0 0.9 0.32; myelin 0 1 0.26; node 0 0.9 0.2; term 0 0.9 0.36"),
      intro: ["A neuron. A message travels from the dendrites through the cell body and along the axon.", "न्यूरॉन। संदेश डेन्ड्राइट से कोशिका-काय होकर ऐक्सॉन के साथ आगे जाता है।"],
      stages: [[0, "Closed: whole neuron", "बंद: पूरा न्यूरॉन"], [0.08, "Cell body opening", "कोशिका-काय खुल रही है"], [0.55, "Nucleus opening", "केंद्रक खुल रहा है"], [0.76, "Myelin sheath opening", "माइलिन आवरण खुल रहा है"], [0.96, "Axon inside its sheath", "आवरण के भीतर ऐक्सॉन"]] }
  };
  /* one entry per section; the stem model shows where the tissue lies */
  const LABS = {
    meristem: { models: ["root", "shoot", "stem"], start: { stem: "cambium" }, tour: { stem: ["cambium", "xylem", "phloem"] } },
    parenchyma: { models: ["paren", "collen", "scler", "stem"], tour: { stem: ["paren", "pith", "collen", "scler"] } },
    collenchyma: { models: ["collen", "stem"], start: { stem: "collen" }, tour: { stem: ["cuticle", "epiderm", "collen", "paren"] } },
    sclerenchyma: { models: ["scler", "stem"], start: { stem: "scler" }, tour: { stem: ["scler", "phloem", "xylem"] } },
    xylem: { models: ["xylem", "stem"], start: { stem: "xylem" }, tour: { stem: ["xylem", "cambium", "phloem"] } },
    phloem: { models: ["phloem", "stem"], start: { stem: "phloem" }, tour: { stem: ["phloem", "cambium", "xylem"] } },
    epithelium: { models: ["tall", "flat", "many", "gland", "sense"] },
    blood: { models: ["blood"] },
    muscle: { models: ["muscle"] },
    nerve: { models: ["neuron"] }
  };
  return {
    mount(body, lab, lost) {
      const L = LABS[lab]; if (!L) return null;
      const models = {}; L.models.forEach(k => { models[k] = MODELS[k]; });
      return EVCUT.mount(body, { models, start: L.start, tour: L.tour, lost,
        cap: BI("Illustrative model · colours and sizes are not real", "सांकेतिक मॉडल · रंग व आकार वास्तविक नहीं") });
    },
    data: { T, MODELS, LABS }
  };
})();
