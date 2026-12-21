# CBSE 2026-27 Science · complete topic & subtopic coverage ledger

**Copyright / Developer : Paras Pranav · Science Review : Mrs. Deep Shikha — TGT Bio** · EduVerse offline 3D textbook

| | |
|---|---|
| Session | 2026-27 (Class IX NCERT *Exploration*, April 2026 edition) |
| Class IX | 13 chapters — including Chapter 1 *Exploration: Entering the World of Secondary Science*, which is introductory and not in the 80-mark unit table |
| Class X | 13 assessed chapters · subject code 086 · 80 marks theory + 20 internal |
| Student chapters | 26 (all live, one 3D spread per topic/subtopic) |
| Reference packs | 3 (formative-only / outside syllabus, clearly labelled, Tools shelf only) |
| Generated packs | 27 |
| Generated spreads | 350 authored + 26 curated (Ch4 Carbon 16 + Ch9 Light 10) |
| Topic status | assessed 324 · formative-only 18 · archive 8 |
| Compiler | `python3 tools/build_chapters.py` → `src/chapters_generated.js` |
| Validator | `node qa/syllabus_smoke.js` asserts one section per topic, bilingual parity, model + challenge reachability |

## Source reconciliation (why this list is not the old 15-chapter list)

- Class IX 2026-27 uses the new NCERT **Exploration** textbook: 13 chapters including an introductory Chapter 1. The older *Science: Textbook for Class IX* sequence (Matter in Our Surroundings, Gravitation, Why Do We Fall Ill, Improvement in Food Resources, …) is **not** the current assessed sequence; those catalogue rows are retained in the Tools shelf as legacy, never as student chapters.
- Class X 2026-27 has 13 chapters. Ch 8 is **Heredity** (Evolution retained for formative assessment only), Ch 9 **Light – Reflection and Refraction**, Ch 10 **The Human Eye and the Colourful World**.
- CBSE does **not** publish a separate 'deleted syllabus' list for 2026-27. The Note for Teachers names Periodic Classification of Elements, Evolution, and Electric Motor / Electromagnetic Induction / Electric Generator as topics **not assessed in the year-end examination** but still used for class work and portfolio. They are built here with status `formative`, never dropped silently.
- Mirror/lens formula derivations, the logarithmic definition of pH, the sunrise/sunset colour explanation and NCERT boxed information are excluded from board assessment; the corresponding spreads are labelled `formative` where they occur.
- Sources of Energy and Sustainable Management of Natural Resources are outside the 2026-27 syllabus. They are retained as `archive` reference packs in the Tools shelf so nothing is skipped without a label.
- Secondary sources consulted: CBSE curriculum 2026-27 coverage, NCERT *Exploration* Grade 9 chapter list, NCERT Science X chapter PDFs (`jesc104.pdf`, `jesc109.pdf`, `jesc110.pdf`), myCBSEguide new-book topic table, Extramarks 2026-27 syllabus, Shiksha 2027 syllabus, LearnCBSE / SuperTutor notes on the Note for Teachers. Where secondary sources conflicted (12 vs 13 IX chapters, 'deleted' vs 'formative'), the more inclusive reading was used and the status recorded here.

## Chapter-by-chapter ledger

### IX · Exploration: Entering the World of Secondary Science (`c9_exploration`) — 6 spreads · STUDENT

*अन्वेषण: माध्यमिक विज्ञान की दुनिया में प्रवेश* · NCERT Exploration IX · Ch 1 · official iesc101.pdf · figure grammar `flow` · formula `Observe → Question → Test → Evidence → Share`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 1.1 | How science knows: observe, measure and question | विज्ञान कैसे जानता है: प्रेक्षण, मापन और प्रश्न | assessed |
| 1.2 | Models simplify reality with a purpose | प्रतिरूप उद्देश्य सहित वास्तविकता को सरल बनाते हैं | assessed |
| 1.3 | Scientific language: terms, symbols, equations and SI | वैज्ञानिक भाषा: पद, प्रतीक, समीकरण और SI | assessed |
| 1.4 | Laws, theories, principles and testable predictions | नियम, व्याख्यात्मक सिद्धांत, मार्गदर्शक सिद्धांत और भविष्यवाणियाँ | assessed |
| 1.5 | Check mechanisms and estimate orders of magnitude | क्रिया-विधि जाँचें और परिमाण-कोटि का अनुमान लगाएँ | assessed |
| 1.6 | Science is interdisciplinary, collaborative and self-correcting | विज्ञान अंतर्विषयक, सहयोगी और स्व-सुधारशील है | assessed |

### IX · Cell: The Building Block of Life (`c9_cell`) — 21 spreads · STUDENT

*कोशिका: जीवन की निर्माण इकाई* · NCERT Exploration IX · Ch 2 · pp 8-27 · figure grammar `cell` · formula `Cell → Tissue → Organ → System`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 2.1 | What is a cell | कोशिका क्या है | assessed |
| 2.2 | Discovery of the cell | कोशिका की खोज | assessed |
| 2.3 | Invention of the microscope | सूक्ष्मदर्शी का आविष्कार | assessed |
| 2.4 | How cells appear | कोशिकाएँ कैसे दिखती हैं | assessed |
| 2.5 | The cell theory | कोशिका सिद्धांत | assessed |
| 2.6 | Plant cell and animal cell | पादप कोशिका और जन्तु कोशिका | assessed |
| 2.7 | Characteristics of cells | कोशिकाओं के लक्षण | assessed |
| 2.8 | Structure of an animal cell | जन्तु कोशिका की संरचना | assessed |
| 2.9 | Structure of a plant cell | पादप कोशिका की संरचना | assessed |
| 2.10 | Prokaryotic and eukaryotic cells | प्रोकैरियोटी और यूकैरियोटी कोशिका | assessed |
| 2.11 | Plasma membrane and permeability | जीवद्रव्य झिल्ली और पारगम्यता | assessed |
| 2.12 | Cell wall and vacuoles | कोशिका भित्ति और रिक्तिका | assessed |
| 2.13 | Nucleus and chromosomes | केन्द्रक और गुणसूत्र | assessed |
| 2.14 | Mitochondria and chloroplast | माइटोकॉन्ड्रिया और हरितलवक | assessed |
| 2.15 | Endoplasmic reticulum, Golgi and lysosomes | अंतर्द्रव्यी जालिका, गॉल्जी और लाइसोसोम | assessed |
| 2.16 | Cell division | कोशिका विभाजन | assessed |
| 2.17 | Mitosis (mitotic cell division) | समसूत्री (माइटोटिक कोशिका विभाजन) | assessed |
| 2.18 | Meiosis (meiotic cell division) | अर्धसूत्री (माइयोटिक कोशिका विभाजन) | assessed |
| 2.19 | Need of meiosis | अर्धसूत्री विभाजन की आवश्यकता | assessed |
| 2.20 | Biomolecules and cell functions | जैव-अणु और कोशिका कार्य | assessed |
| 2.21 | Recent advances, cell division and cancer | नई खोजें, विभाजन और कैंसर | assessed |

### IX · Tissues in Action (`c9_tissues`) — 58 spreads · STUDENT

*ऊतक: क्रिया में* · NCERT Exploration IX · Ch 3 · pp 28-47 · figure grammar `layers` · formula `Cell → Tissue → Organ → Organ system → Organism`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 3.1 | What a tissue is | ऊतक क्या है | assessed |
| 3.2 | Why plant and animal tissues differ | पादप और जन्तु ऊतक भिन्न क्यों हैं | assessed |
| 3.3 | Levels of organisation in organisms | जीवों में संगठन के स्तर | assessed |
| 3.4 | Meristematic tissues | विभज्योतक ऊतक | assessed |
| 3.5 | Activity 3.1: Testing where onion roots grow | गतिविधि 3.1: प्याज की जड़ें कहाँ से बढ़ती हैं | assessed |
| 3.6 | Meet a Scientist: B. G. L. Swamy | वैज्ञानिक से मिलिए: बी. जी. एल. स्वामी | assessed |
| 3.7 | Reading the onion-root table and graph | प्याज-मूल की तालिका और आलेख पढ़ना | assessed |
| 3.8 | Apical meristems in a sapling | पौधे में शीर्षस्थ विभज्योतक | assessed |
| 3.9 | Lateral meristem: growth in girth | पार्श्व विभज्योतक: मोटाई में वृद्धि | assessed |
| 3.10 | Intercalary meristem: regrowth after cutting | अंतर्वेशी विभज्योतक: कटने के बाद पुनर्वृद्धि | assessed |
| 3.11 | From meristem to permanent tissue: differentiation | विभज्योतक से स्थायी ऊतक: विभेदन | assessed |
| 3.12 | Permanent tissues in a sunflower stem | सूरजमुखी के तने में स्थायी ऊतक | assessed |
| 3.13 | Epidermis: the protective tissue | एपिडर्मिस: सुरक्षात्मक ऊतक | assessed |
| 3.14 | Parenchyma | पैरेन्काइमा | assessed |
| 3.15 | Collenchyma | कोलेन्काइमा | assessed |
| 3.16 | Sclerenchyma | स्क्लेरेन्काइमा | assessed |
| 3.17 | Xylem: water transport | जाइलम: जल परिवहन | assessed |
| 3.18 | Phloem: food transport | फ्लोएम: भोजन परिवहन | assessed |
| 3.19 | Three tissue systems in plants | पादपों में तीन ऊतक-तंत्र | assessed |
| 3.20 | Ready to Go Beyond: cork cambium and bark | आगे की ओर: कॉर्क केम्बियम और छाल | assessed |
| 3.21 | Meet the Scientists: Guha Mukherjee and Maheshwari | वैज्ञानिकों से मिलिए: गुहा मुखर्जी और महेश्वरी | assessed |
| 3.22 | Animal tissues: four specialised roles | जन्तु ऊतक: चार विशिष्ट भूमिकाएँ | assessed |
| 3.23 | Epithelial tissue | उपकला ऊतक | assessed |
| 3.24 | Table 3.2: Matching epithelial structure to function | तालिका 3.2: उपकला संरचना और कार्य का मिलान | assessed |
| 3.25 | Connective tissue: blood | संयोजी ऊतक: रक्त | assessed |
| 3.26 | Activity 3.2: Blood in everyday experiences | गतिविधि 3.2: दैनिक अनुभवों में रक्त | assessed |
| 3.27 | Connective tissue: bone and cartilage | संयोजी ऊतक: अस्थि और उपास्थि | assessed |
| 3.28 | Connective tissue: tendon and ligament | संयोजी ऊतक: कंडरा और स्नायुबंध | assessed |
| 3.29 | Activity 3.3: Feeling connective tissues at work | गतिविधि 3.3: कार्यरत संयोजी ऊतकों का अनुभव | assessed |
| 3.30 | Muscular tissue: skeletal | पेशी ऊतक: कंकाल | assessed |
| 3.31 | Muscular tissue: smooth | पेशी ऊतक: चिकनी | assessed |
| 3.32 | Muscular tissue: cardiac | पेशी ऊतक: हृदय | assessed |
| 3.33 | Fig. 3.13: Comparing the three muscle tissues | चित्र 3.13: तीनों पेशी ऊतकों की तुलना | assessed |
| 3.34 | Nervous tissue | तंत्रिका ऊतक | assessed |
| 3.35 | The musculoskeletal system | कंकाल-पेशी तंत्र | assessed |
| 3.36 | Activity 3.4: Estimating bone and muscle mass | गतिविधि 3.4: अस्थि और पेशी द्रव्यमान का आकलन | assessed |
| 3.37 | Activity 3.5: Mapping movements across body parts | गतिविधि 3.5: शरीर-भागों की गतियों का मानचित्रण | assessed |
| 3.38 | Ball-and-socket joint: freedom in many directions | गोल-खल्ली संधि: अनेक दिशाओं में गति | assessed |
| 3.39 | Hinge joint: bending in one main plane | कब्जा संधि: मुख्यतः एक तल में मोड़ | assessed |
| 3.40 | Pivot joint: turning the head from side to side | धुरा संधि: सिर को दाएँ-बाएँ घुमाना | assessed |
| 3.41 | Fixed joints: a protective case for the brain | अचल संधियाँ: मस्तिष्क की सुरक्षात्मक पेटी | assessed |
| 3.42 | Pause and Ponder: Joint movements in Indian dance | विचार कीजिए: भारतीय नृत्य में संधि-गतियाँ | assessed |
| 3.43 | Ready to Go Beyond: Bone-marrow stem cells | आगे की ओर: अस्थि-मज्जा की स्टेम कोशिकाएँ | assessed |
| 3.44 | Skeletal system: spine, cartilage discs and rib cage | कंकाल तंत्र: रीढ़, उपास्थि-चक्रिकाएँ और वक्ष-पिंजर | assessed |
| 3.45 | Surya Namaskar, posture and tissue care | सूर्य नमस्कार, मुद्रा और ऊतक-देखभाल | assessed |
| 3.46 | Totipotency: one cell makes a whole plant | पूर्णक्षमता: एक कोशिका से पूरा पौधा | assessed |
| 3.47 | Table 3.6: Testing light, air and nutrient medium | तालिका 3.6: प्रकाश, वायु और पोषक माध्यम की जाँच | assessed |
| 3.48 | Crown gall disease and its use | क्राउन गैल रोग और उसका उपयोग | assessed |
| 3.49 | At a Glance: How tissues work together | एक नज़र में: ऊतक कैसे मिलकर कार्य करते हैं | assessed |
| 3.50 | Revise, Reflect, Refine: Questions 1–3 | दोहराएँ, चिंतन करें, सुधारें: प्रश्न 1–3 | assessed |
| 3.51 | Exercises 4–5: Two jumps and the hinge joint | अभ्यास 4–5: दो प्रकार की छलाँग और कब्जा संधि | assessed |
| 3.52 | Exercise 6: Assertion–Reason across four tissues | अभ्यास 6: चार ऊतकों पर अभिकथन–कारण | assessed |
| 3.53 | Exercise 7: Teak age, trunk diameter and annual rings | अभ्यास 7: सागौन की आयु, तने का व्यास और वार्षिक वलय | assessed |
| 3.54 | Exercise 8: What elephant debarking damages | अभ्यास 8: हाथी द्वारा छाल उतारने से क्षति | assessed |
| 3.55 | Exercises 9–11: Flexibility, nodes and complex tissues | अभ्यास 9–11: लचीलापन, पर्व और जटिल ऊतक | assessed |
| 3.56 | Exercises 12–15: Challenging over-simple statements | अभ्यास 12–15: अत्यंत सरल कथनों की जाँच | assessed |
| 3.57 | The Journey Beyond: Tendons, activity and gardening | आगे की यात्रा: कंडरा, गतिविधि और बागवानी | assessed |
| 3.58 | The Journey Beyond: Leaves, tribal dance and the next quest | आगे की यात्रा: पत्तियाँ, जनजातीय नृत्य और अगली खोज | assessed |

### IX · Describing Motion Around Us (`c9_motion`) — 25 spreads · STUDENT

*हमारे चारों ओर गति का वर्णन* · NCERT Exploration IX · Ch 4 · pp 48-71 · figure grammar `graph` · formula `v = u + at   ·   s = ut + ½at²`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 4.1 | Rest, motion and frame of reference | विराम, गति और सन्दर्भ फ़्रेम | assessed |
| 4.2 | Distance and displacement | दूरी और विस्थापन | assessed |
| 4.3 | Speed and average speed | चाल और औसत चाल | assessed |
| 4.4 | Velocity and uniform velocity | वेग और एकसमान वेग | assessed |
| 4.5 | Acceleration and retardation | त्वरण और मंदन | assessed |
| 4.6 | Position-time graphs | स्थिति-समय आलेख | assessed |
| 4.7 | Velocity-time graphs | वेग-समय आलेख | assessed |
| 4.8 | Kinematic equations by graphical method | आलेखी विधि से गति के समीकरण | assessed |
| 4.9 | Uniform circular motion | एकसमान वृत्तीय गति | assessed |
| 4.10 | Position on a signed line: origin, direction and time intervals | चिह्नित सरल रेखा पर स्थिति: मूलबिंदु, दिशा और समयांतराल | assessed |
| 4.11 | Activity 4.1: Trace a straight-line out-and-back path | क्रियाकलाप 4.1: सरल रेखा में आगे-पीछे का पथ दर्ज करें | assessed |
| 4.12 | Example 4.1: Two postmen meet in fifteen days | उदाहरण 4.1: दो डाकिये पंद्रह दिन में मिलते हैं | assessed |
| 4.13 | Average velocity: signed trips and the instant reading | औसत वेग: चिह्नित यात्रा और क्षणिक पाठ | assessed |
| 4.14 | Acceleration in examples: a bus, a test and free fall | उदाहरणों में त्वरण: बस, परीक्षण और मुक्त पतन | assessed |
| 4.15 | Activity 4.3: Plot position–time data with a chosen scale | क्रियाकलाप 4.3: चुने पैमाने से स्थिति–समय आँकड़े अंकित करें | assessed |
| 4.16 | Reading position–time graphs: slope, rest and comparison | स्थिति–समय आलेख पढ़ना: ढाल, विराम और तुलना | assessed |
| 4.17 | Velocity–time graph shapes: steady, speeding up and slowing down | वेग–समय आलेख के रूप: स्थिर, तेज़ और धीमी गति | assessed |
| 4.18 | Velocity–time skills: gradient and signed area | वेग–समय कौशल: ढाल और चिह्नित क्षेत्रफल | assessed |
| 4.19 | Derive the three kinematic equations from one graph | एक आलेख से गति के तीन समीकरण निकालें | assessed |
| 4.20 | Exercises 1–5: journeys, direction change and braking | अभ्यास 1–5: यात्राएँ, दिशा-परिवर्तन और ब्रेक लगना | assessed |
| 4.21 | Exercises 6–10: graph evidence and stopping distance | अभ्यास 6–10: आलेख-प्रमाण और रुकने की दूरी | assessed |
| 4.22 | Exercises 11–16: reference frames, graph areas and a clock hand | अभ्यास 11–16: संदर्भ-फ़्रेम, आलेख-क्षेत्रफल और घड़ी की सुई | assessed |
| 4.23 | Motion in a plane: circular arc, chord and one revolution | समतल में गति: वृत्तीय चाप, जीवा और एक चक्कर | assessed |
| 4.24 | Activity 4.5: Tangent velocity and acceleration in a circle | क्रियाकलाप 4.5: वृत्त में स्पर्शरेखीय वेग और त्वरण | assessed |
| 4.25 | The Journey Beyond: rotation, sensors and graph scales | आगे की यात्रा: घूर्णन, संवेदी यंत्र और आलेख-पैमाने | assessed |

### IX · Exploring Mixtures and their Separation (`c9_mixtures`) — 24 spreads · STUDENT

*मिश्रणों की खोज और पृथक्करण* · NCERT Exploration IX · Ch 5 · pp 72-93 (Drive source: iesc105.pdf); Anvexia bilingual extension §§5.11-5.24 · figure grammar `layers` · formula `mass % = (solute / solution) × 100`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 5.1 | Homogeneous and heterogeneous mixtures | समांगी और विषमांगी मिश्रण | assessed |
| 5.2 | Solutions and their components | विलयन और उसके घटक | assessed |
| 5.3 | Suspensions | निलंबन | assessed |
| 5.4 | Colloids and Tyndall effect | कोलॉइड और टिण्डल प्रभाव | assessed |
| 5.5 | Mass by mass percentage | द्रव्यमान-द्रव्यमान प्रतिशत | assessed |
| 5.6 | Mass by volume and volume by volume | द्रव्यमान-आयतन और आयतन-आयतन | assessed |
| 5.7 | Filtration, evaporation and sedimentation | छानना, वाष्पन और अवसादन | assessed |
| 5.8 | Crystallisation and distillation | क्रिस्टलीकरण और आसवन | assessed |
| 5.9 | Chromatography and sublimation | वर्णलेखन और ऊर्ध्वपातन | assessed |
| 5.10 | Centrifugation and coagulation | अपकेन्द्रण और स्कंदन | assessed |
| 5.11 | Choose a separation method from the property | गुण के आधार पर पृथक्करण-विधि चुनें | formative |
| 5.12 | Solubility and saturated solutions | विलेयता और संतृप्त विलयन | formative |
| 5.13 | Concentration calculations across units | विभिन्न इकाइयों में सांद्रता की गणना | formative |
| 5.14 | Parts per million and careful dilution | प्रति दस लाख भाग और सावधान तनुकरण | formative |
| 5.15 | Handpicking, sieving and winnowing | हाथ से चुनना, चालना और फटकना | formative |
| 5.16 | Magnetic separation | चुंबकीय पृथक्करण | formative |
| 5.17 | Separating funnel for immiscible liquids | अमिश्रणीय द्रवों के लिए पृथक्कारी कीप | formative |
| 5.18 | Evaporation and crystallisation compared | वाष्पन और क्रिस्टलीकरण की तुलना | formative |
| 5.19 | Simple and fractional distillation | सरल और प्रभाजी आसवन | formative |
| 5.20 | Plan a multi-step separation | बहु-चरणीय पृथक्करण की योजना | formative |
| 5.21 | Concentration in health and laboratory contexts | स्वास्थ्य और प्रयोगशाला में सांद्रता | assessed |
| 5.22 | Read a solubility curve | विलेयता-वक्र पढ़ना | assessed |
| 5.23 | From plant juice to crystals | पौधों के रस से क्रिस्टल तक | assessed |
| 5.24 | Chromatography reveals mixture components | वर्णलेखन मिश्रण के घटक दिखाता है | assessed |

### IX · How Forces Affect Motion (`c9_forces`) — 23 spreads · STUDENT

*बल गति को कैसे बदलते हैं* · NCERT Exploration IX · Ch 6 · pp 94-115 (Drive source: iesc106.pdf; latest copy modified 2026-12-12) · figure grammar `field` · formula `F = ma   ·   p = mv`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 6.1 | Force as a push or a pull | धक्का या खिंचाव के रूप में बल | assessed |
| 6.2 | Effects of force | बल के प्रभाव | assessed |
| 6.3 | Balanced forces | संतुलित बल | assessed |
| 6.4 | Unbalanced forces and net force | असंतुलित बल और परिणामी बल | assessed |
| 6.5 | Friction: useful and opposing | घर्षण: उपयोगी और विरोधी | assessed |
| 6.6 | Newton's first law and inertia | न्यूटन का प्रथम नियम और जड़त्व | assessed |
| 6.7 | Newton's second law, force and momentum | न्यूटन का दूसरा नियम, बल और संवेग | assessed |
| 6.8 | Newton's third law: paired interactions | न्यूटन का तृतीय नियम: युग्मित अंतःक्रियाएँ | assessed |
| 6.9 | Conservation of momentum | संवेग संरक्षण | assessed |
| 6.10 | Mass measures inertia | द्रव्यमान जड़त्व का माप है | assessed |
| 6.11 | Friction in motion: grip, rolling and drag | गति में घर्षण: पकड़, लोटन और ड्रैग | assessed |
| 6.12 | Impulse: the same momentum change over time | आवेग: समान संवेग-परिवर्तन और समय | assessed |
| 6.13 | Work a one-dimensional momentum collision | एक-आयामी संवेग-टक्कर हल करें | assessed |
| 6.14 | Measuring force: direction, unit and spring balance | बल का मापन: दिशा, मात्रक और स्प्रिंग तुला | assessed |
| 6.15 | Investigating friction: compare surfaces fairly | घर्षण की जाँच: सतहों की निष्पक्ष तुलना | assessed |
| 6.16 | From Galileo to Newton: what zero net force means | गैलीलियो से न्यूटन तक: शून्य परिणामी बल का अर्थ | assessed |
| 6.17 | Testing Newton’s second law with a cart and hanging load | ट्रॉली और लटके भार से न्यूटन के दूसरे नियम की जाँच | assessed |
| 6.18 | Weight, mass and the meaning of one newton | भार, द्रव्यमान और एक न्यूटन का अर्थ | assessed |
| 6.19 | Applying F = ma: blocks, graphs and signed direction | F = ma का प्रयोग: ब्लॉक, आलेख और दिशा-चिह्न | assessed |
| 6.20 | Changing momentum safely: catching, cushions and impact time | संवेग सुरक्षित ढंग से बदलना: कैच, कुशन और प्रभाव-अवधि | assessed |
| 6.21 | Testing action and reaction: balances, balloon and rocket | क्रिया-प्रतिक्रिया की जाँच: तुला, गुब्बारा और रॉकेट | assessed |
| 6.22 | Forces on a system: internal and external | निकाय पर बल: आंतरिक और बाह्य | assessed |
| 6.23 | Chapter review: evidence, laws and problem-solving checks | अध्याय पुनरावलोकन: प्रमाण, नियम और प्रश्न-जाँच | assessed |

### IX · Work, Energy, and Simple Machines (`c9_work_energy`) — 9 spreads · STUDENT

*कार्य, ऊर्जा और सरल मशीनें* · NCERT Exploration IX · Ch 7 · pp 116-139 · Google Drive source iesc107.pdf · SHA-256 90171eb6b71ddb64de9fc33bbd813dc483a7a284d0a063134edb14ea3567bf38 · figure grammar `machine` · formula `W = Fs   ·   P = W/t   ·   ΔE = W`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 7.1 | Work done by a constant force | स्थिर बल द्वारा किया गया कार्य | assessed |
| 7.2 | Positive, negative and zero work | धनात्मक, ऋणात्मक और शून्य कार्य | assessed |
| 7.3 | The work-energy theorem | कार्य-ऊर्जा प्रमेय | assessed |
| 7.4 | Forms of energy | ऊर्जा के रूप | assessed |
| 7.5 | Kinetic energy | गतिज ऊर्जा | assessed |
| 7.6 | Potential energy | स्थितिज ऊर्जा | assessed |
| 7.7 | Conservation of mechanical energy | यांत्रिक ऊर्जा का संरक्षण | assessed |
| 7.8 | Power and its unit | शक्ति और उसका मात्रक | assessed |
| 7.9 | Simple machines: pulley, inclined plane and lever | सरल मशीनें: घिरनी, आनत तल और उत्तोलक | assessed |

### IX · Journey Inside the Atom (`c9_atom`) — 12 spreads · STUDENT

*परमाणु के भीतर की यात्रा* · NCERT Exploration IX · Ch 8 · pp 140-161 · Google Drive iesc108.pdf · Drive ID 1jta5FPGhDmDsqdRAzpzLvfdSTZY2wM7o · figure grammar `molecule` · formula `Z = protons   ·   A = protons + neutrons`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 8.1 | Rediscovering the roots of atomic theory | परमाणु सिद्धांत की जड़ें फिर से खोजना | assessed |
| 8.2 | A short historical journey through atomic models | परमाणु प्रतिरूपों की संक्षिप्त ऐतिहासिक यात्रा | assessed |
| 8.2.1 | Thomson's model of an atom | थॉमसन का परमाणु प्रतिरूप | assessed |
| 8.2.2 | Testing Thomson's model: the gold foil experiment | थॉमसन के प्रतिरूप की जाँच: स्वर्ण पत्र प्रयोग | assessed |
| 8.2.3 | Bohr's model of the atom | बोहर का परमाणु प्रतिरूप | assessed |
| 8.3 | What components contribute to the mass of an atom? | परमाणु के द्रव्यमान में कौन-से घटक योगदान करते हैं? | assessed |
| 8.4 | Symbols of elements | तत्वों के प्रतीक | assessed |
| 8.5 | Atomic number | परमाणु क्रमांक | assessed |
| 8.6 | Mass number | द्रव्यमान संख्या | assessed |
| 8.7 | How are electrons distributed in different energy levels? | इलेक्ट्रॉन भिन्न ऊर्जा स्तरों में कैसे वितरित होते हैं? | assessed |
| 8.8 | Combining capacity of an atom: valency | परमाणु की संयोजन क्षमता: संयोजकता | assessed |
| 8.9 | A deeper look into atomic structure: isotopes and isobars | परमाणु संरचना की गहरी झलक: समस्थानिक और समभारिक | assessed |

### IX · Atomic Foundations of Matter (`c9_atomic_foundations`) — 12 spreads · STUDENT

*द्रव्य के परमाणविक आधार* · NCERT Exploration IX · Ch 9 · pp 162-183 · figure grammar `molecule` · formula `Mass conserved   ·   Fixed proportions`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 9.1 | Law of Conservation of Mass | द्रव्यमान संरक्षण का नियम | assessed |
| 9.2 | Law of Constant Proportions | निश्चित अनुपात का नियम | assessed |
| 9.3 | Dalton's Atomic Theory | डाल्टन का परमाणु सिद्धांत | assessed |
| 9.4 | How Atoms Combine | परमाणु कैसे मिलते हैं | assessed |
| 9.4.1 | Bonding by sharing of electrons: covalent bond | इलेक्ट्रॉन साझाकरण से बंध: सहसंयोजक आबंध | assessed |
| 9.4.2 | Bonding by electron transfer: ionic bond | इलेक्ट्रॉन स्थानांतरण से बंध: आयनिक आबंध | assessed |
| 9.5 | Writing chemical formulae | रासायनिक सूत्र लिखना | assessed |
| 9.5.1 | Writing chemical formulae of covalent compounds | सहसंयोजक यौगिकों के रासायनिक सूत्र लिखना | assessed |
| 9.5.2 | Writing chemical formulae of ionic compounds | आयनिक यौगिकों के रासायनिक सूत्र लिखना | assessed |
| 9.6 | Properties of the ionic and the covalent compounds | आयनिक और सहसंयोजक यौगिकों के गुण | assessed |
| 9.7 | Molecular mass of covalent compounds | सहसंयोजक यौगिकों का अणु द्रव्यमान | assessed |
| 9.8 | Formula unit mass of ionic compounds | आयनिक यौगिकों का सूत्र इकाई द्रव्यमान | assessed |

### IX · Sound Waves: Characteristics and Applications (`c9_sound`) — 17 spreads · STUDENT

*ध्वनि तरंगें: लक्षण और उपयोग* · NCERT Exploration IX · Ch 10 · pp 184-207 · figure grammar `wave` · formula `v = fλ   ·   T = 1/f`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 10.1 | Production of Sound | ध्वनि का उत्पादन | assessed |
| 10.1.1 | Tuning fork | स्वरित्र-द्विभुज | assessed |
| 10.2 | Propagation of Sound | ध्वनि का संचरण | assessed |
| 10.2.1 | Sound needs a medium to propagate | ध्वनि के संचरण के लिए माध्यम आवश्यक | assessed |
| 10.3 | Sound Waves | ध्वनि तरंगें | assessed |
| 10.4 | Energy of Sound Waves | ध्वनि तरंगों की ऊर्जा | assessed |
| 10.5 | Graphical Representation of a Sound Wave | ध्वनि तरंग का आलेखीय निरूपण | assessed |
| 10.6 | Characteristics of a Sound Wave | ध्वनि तरंग के लक्षण | assessed |
| 10.6.1 | Wavelength, frequency and time period | तरंगदैर्घ्य, आवृत्ति और आवर्तकाल | assessed |
| 10.6.2 | Amplitude and intensity of the sound waves | ध्वनि तरंगों का आयाम और तीव्रता | assessed |
| 10.6.3 | Speed of Sound | ध्वनि की चाल | assessed |
| 10.6.4 | Human perception of sound | ध्वनि की मानवीय अनुभूति | assessed |
| 10.7 | Reflection of Sound | ध्वनि का परावर्तन | assessed |
| 10.7.1 | Echo | प्रतिध्वनि | assessed |
| 10.7.2 | Reverberation | अनुरणन | assessed |
| 10.8 | Ultrasonic and Infrasonic Waves, and their Applications | पराश्रव्य और अवश्रव्य तरंगें तथा उनके उपयोग | assessed |
| 10.8.1 | Echolocation | प्रतिध्वनि-स्थिति | assessed |

### IX · Reproduction: How Life Continues (`c9_reproduction9`) — 21 spreads · STUDENT

*जनन: जीवन कैसे आगे बढ़ता है* · NCERT Exploration IX · Ch 11 · pp 208-227 · figure grammar `cycle` · formula `Gametes → Fertilisation → Embryo → Offspring`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 11.1 | Asexual Reproduction | अलैंगिक जनन | assessed |
| 11.1.1 | Vegetative propagation in agriculture | कृषि में वानस्पतिक प्रवर्धन | assessed |
| 11.2 | Sexual Reproduction | लैंगिक जनन | assessed |
| 11.2.1 | Meiosis and variation | अर्धसूत्री विभाजन और विभिन्नता | assessed |
| 11.2.2 | Sexual reproduction in flowering plants | पुष्पी पादपों में लैंगिक जनन | assessed |
| 11.2.3 | Self-pollination and cross-pollination | स्वपरागण और परपरागण | assessed |
| 11.2.4 | Pollination strategies and success | परागण की रणनीतियाँ और सफलता | assessed |
| 11.2.5 | Fertilisation and seed formation | निषेचन और बीज निर्माण | assessed |
| 11.3 | Sexual reproduction in animals | जन्तुओं में लैंगिक जनन | assessed |
| 11.4 | Variation in animal strategies | जन्तु रणनीतियों में विभिन्नता | assessed |
| 11.5 | Reproduction in human beings | मनुष्य में जनन | assessed |
| 11.5.1 | Reproductive maturity | जनन परिपक्वता | assessed |
| 11.5.2 | Male reproductive system | नर जनन तंत्र | assessed |
| 11.5.3 | Female reproductive system | मादा जनन तंत्र | assessed |
| 11.5.4 | How reproductive cells are made | जनन कोशिकाएँ कैसे बनती हैं | assessed |
| 11.5.5 | When a sperm meets an egg | जब शुक्राणु अंड से मिलता है | assessed |
| 11.5.6 | When an egg is not fertilised | जब अंड निषेचित नहीं होता | assessed |
| 11.5.7 | Pregnancy and childbirth | गर्भावस्था और प्रसव | assessed |
| 11.5.8 | Mother's health during pregnancy | गर्भावस्था में माँ का स्वास्थ्य | assessed |
| 11.5.9 | What sexual maturity means | यौन परिपक्वता का अर्थ | assessed |
| 11.5.10 | Preventing unwanted pregnancy and infection | अनचाही गर्भावस्था और संक्रमण से बचाव | assessed |

### IX · Patterns in Life: Diversity and Classification (`c9_diversity`) — 8 spreads · STUDENT

*जीवन के प्रतिरूप: विविधता और वर्गीकरण* · NCERT Exploration IX · Ch 12 · pp 228-251 · figure grammar `tree` · formula `Kingdom → Phylum → Class → Order → Family → Genus → Species`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 12.1 | Why classification is needed | वर्गीकरण क्यों आवश्यक है | assessed |
| 12.2 | Five kingdoms and their features | पाँच जगत और उनके लक्षण | assessed |
| 12.3 | Monera, Protista and Fungi | मोनेरा, प्रोटिस्टा और फंजाई | assessed |
| 12.4 | Major divisions of plants | पादपों के प्रमुख विभाग | assessed |
| 12.5 | Major divisions of animals | प्राणियों के प्रमुख विभाग | assessed |
| 12.6 | Binomial nomenclature | द्विनाम पद्धति | assessed |
| 12.7 | Hierarchy of taxonomic ranks | वर्गीकरण श्रेणियों का पदानुक्रम | assessed |
| 12.8 | Acellular entities: viruses | अकोशिकीय सत्ताएँ: विषाणु | assessed |

### IX · Earth as a System: Energy, Matter, and Life (`c9_earth`) — 9 spreads · STUDENT

*पृथ्वी एक तंत्र: ऊर्जा, द्रव्य और जीवन* · NCERT Exploration IX · Ch 13 · pp 252-270 · figure grammar `cycle` · formula `Input → Storage → Cycling → Output`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 13.1 | Earth as an interconnected system | पृथ्वी एक परस्पर जुड़ा तंत्र | assessed |
| 13.2 | Solar radiation and the electromagnetic spectrum | सौर विकिरण और विद्युतचुम्बकीय वर्णक्रम | assessed |
| 13.3 | Interaction with the surface and differential heating | सतह से अंतःक्रिया और असमान तापन | assessed |
| 13.4 | Winds from differential warming | असमान तापन से पवनें | assessed |
| 13.5 | The water cycle | जल चक्र | assessed |
| 13.6 | The carbon cycle | कार्बन चक्र | assessed |
| 13.7 | The nitrogen cycle | नाइट्रोजन चक्र | assessed |
| 13.8 | The oxygen cycle | ऑक्सीजन चक्र | assessed |
| 13.9 | Human impact on Earth's system | पृथ्वी तंत्र पर मानव प्रभाव | assessed |

### X · Chemical Reactions and Equations (`c10_reactions`) — 9 spreads · STUDENT

*रासायनिक अभिक्रियाएँ एवं समीकरण* · CBSE 2026-27 · Unit I · Ch 1 · figure grammar `flow` · formula `Atoms in = Atoms out`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 1.1 | Chemical changes and their evidence | रासायनिक परिवर्तन और उसके संकेत | assessed |
| 1.2 | Writing and balancing equations | समीकरण लिखना और संतुलित करना | assessed |
| 1.3 | Combination reactions | संयोजन अभिक्रियाएँ | assessed |
| 1.4 | Decomposition reactions | विघटन अभिक्रियाएँ | assessed |
| 1.5 | Displacement and double displacement | विस्थापन और द्वि-विस्थापन | assessed |
| 1.6 | Precipitation reactions | अवक्षेप अभिक्रियाएँ | assessed |
| 1.7 | Oxidation and reduction | ऑक्सीकरण और अपचयन | assessed |
| 1.8 | Exothermic and endothermic reactions | ऊष्माक्षेपी और ऊष्माशोषी अभिक्रियाएँ | assessed |
| 1.9 | Corrosion and rancidity | संक्षारण और विकृतगंधता | assessed |

### X · Acids, Bases and Salts (`c10_acids`) — 9 spreads · STUDENT

*अम्ल, क्षार एवं लवण* · CBSE 2026-27 · Unit I · Ch 2 · figure grammar `layers` · formula `pH < 7 acid   ·   pH = 7 neutral   ·   pH > 7 base`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 2.1 | Acids and bases: properties | अम्ल और क्षार के गुण | assessed |
| 2.2 | H+ and OH- ions in water | जल में H+ और OH- आयन | assessed |
| 2.3 | Indicators and their colours | सूचक और उनके रंग | assessed |
| 2.4 | Neutralisation and salt formation | उदासीनीकरण और लवण निर्माण | assessed |
| 2.5 | The pH scale and its importance | pH पैमाना और उसका महत्व | assessed |
| 2.6 | pH in everyday life | दैनिक जीवन में पीएच | assessed |
| 2.7 | Common salt and sodium hydroxide | साधारण नमक और सोडियम हाइड्रॉक्साइड | assessed |
| 2.8 | Bleaching powder, baking soda and washing soda | विरंजक चूर्ण, खाने का सोडा और धोने का सोडा | assessed |
| 2.9 | Plaster of Paris and water of crystallisation | प्लास्टर ऑफ़ पेरिस और क्रिस्टलन जल | assessed |

### X · Metals and Non-metals (`c10_metals`) — 8 spreads · STUDENT

*धातु एवं अधातु* · CBSE 2026-27 · Unit I · Ch 3 · figure grammar `layers` · formula `K > Na > Ca > Mg > Al > Zn > Fe > Cu > Ag > Au`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 3.1 | Physical properties of metals and non-metals | धातु और अधातु के भौतिक गुण | assessed |
| 3.2 | Chemical properties: oxygen, water and acids | रासायनिक गुण: ऑक्सीजन, जल और अम्ल | assessed |
| 3.3 | Amphoteric oxides and the reactivity series | उभयधर्मी ऑक्साइड और क्रियाशीलता श्रेणी | assessed |
| 3.4 | Ionic compounds and their properties | आयनिक यौगिक और उनके गुण | assessed |
| 3.5 | Occurrence and extraction of metals | धातुओं की प्राप्ति और निष्कर्षण | assessed |
| 3.6 | Refining and electrolytic purification | शोधन और वैद्युत परिष्करण | assessed |
| 3.7 | Corrosion and its prevention | संक्षारण और उसकी रोकथाम | assessed |
| 3.8 | Alloys and their uses | मिश्रधातुएँ और उनके उपयोग | assessed |

### X · Life Processes (`c10_life`) — 9 spreads · STUDENT

*जीवन प्रक्रम* · CBSE 2026-27 · Unit II · Ch 5 · figure grammar `flow` · formula `Nutrition → Respiration → Transport → Excretion`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 5.1 | Nutrition and autotrophic mode | पोषण और स्वपोषी पद्धति | assessed |
| 5.2 | Photosynthesis and chlorophyll | प्रकाश-संश्लेषण और क्लोरोफ़िल | assessed |
| 5.3 | Heterotrophic nutrition | विषमपोषी पोषण | assessed |
| 5.4 | Digestion in humans | मानव में पाचन | assessed |
| 5.5 | Aerobic and anaerobic respiration | वायवीय और अवायवीय श्वसन | assessed |
| 5.6 | Human respiratory system | मानव श्वसन तंत्र | assessed |
| 5.7 | Transport in plants | पादपों में परिवहन | assessed |
| 5.8 | Human circulatory system | मानव परिसंचरण तंत्र | assessed |
| 5.9 | Excretion in plants and humans | पादपों और मानव में उत्सर्जन | assessed |

### X · Control and Coordination (`c10_control`) — 8 spreads · STUDENT

*नियंत्रण एवं समन्वय* · CBSE 2026-27 · Unit II · Ch 6 · figure grammar `tree` · formula `Stimulus → Receptor → Neuron → Effector → Response`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 6.1 | Tropic movements in plants | पादपों में अनुवर्ती गतियाँ | assessed |
| 6.2 | Plant hormones | पादप हॉर्मोन | assessed |
| 6.3 | Nervous system and neuron | तंत्रिका तंत्र और न्यूरॉन | assessed |
| 6.4 | Reflex action and reflex arc | प्रतिवर्त क्रिया और प्रतिवर्त चाप | assessed |
| 6.5 | Human brain and its parts | मानव मस्तिष्क और उसके भाग | assessed |
| 6.6 | Voluntary, involuntary and autonomic actions | ऐच्छिक, अनैच्छिक और स्वायत्त क्रियाएँ | assessed |
| 6.7 | Endocrine glands and animal hormones | अंतःस्रावी ग्रंथियाँ और जन्तु हॉर्मोन | assessed |
| 6.8 | Feedback control and coordination | पुनर्निवेश नियंत्रण और समन्वय | assessed |

### X · How do Organisms Reproduce? (`c10_repro`) — 9 spreads · STUDENT

*जीव जनन कैसे करते हैं* · CBSE 2026-27 · Unit II · Ch 7 · figure grammar `cycle` · formula `Gametes → Fertilisation → Zygote → Embryo → Offspring`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 7.1 | Variation and the need for reproduction | विभिन्नता और जनन की आवश्यकता | assessed |
| 7.2 | Asexual reproduction: fission, budding, regeneration | अलैंगिक जनन: विखंडन, मुकुलन, पुनर्जनन | assessed |
| 7.3 | Vegetative propagation and tissue culture | वानस्पतिक प्रवर्धन और ऊतक संवर्धन | assessed |
| 7.4 | Sexual reproduction in flowering plants | पुष्पी पादपों में लैंगिक जनन | assessed |
| 7.5 | Human male reproductive system | मानव नर जनन तंत्र | assessed |
| 7.6 | Human female reproductive system | मानव मादा जनन तंत्र | assessed |
| 7.7 | Fertilisation, embryo and menstrual cycle | निषेचन, भ्रूण और मासिक चक्र | assessed |
| 7.8 | Reproductive health and contraception | जनन स्वास्थ्य और गर्भनिरोध | assessed |
| 7.9 | HIV, AIDS and women's health | HIV, AIDS और महिला स्वास्थ्य | assessed |

### X · Heredity (`c10_heredity`) — 7 spreads · STUDENT

*आनुवंशिकी* · CBSE 2026-27 · Unit II · Ch 8 · figure grammar `tree` · formula `Monohybrid F2 = 3 : 1   ·   Dihybrid F2 = 9 : 3 : 3 : 1`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 8.1 | Inheritance and variation | आनुवंशिकता और विभिन्नता | assessed |
| 8.2 | Mendel and his pea experiments | मेंडेल और मटर के प्रयोग | assessed |
| 8.3 | Monohybrid cross and law of segregation | एकसंकर संकरण और पृथक्करण का नियम | assessed |
| 8.4 | Dihybrid cross and independent assortment | द्विसंकर संकरण और स्वतंत्र अपव्यूहन | assessed |
| 8.5 | Dominant and recessive traits | प्रभावी और अप्रभावी लक्षण | assessed |
| 8.6 | Sex determination | लिंग निर्धारण | assessed |
| 8.7 | Evolution: formative only, not board-assessed | विकास: केवल सृजनात्मक मूल्यांकन, बोर्ड परीक्षा में नहीं | formative |

### X · The Human Eye and the Colourful World (`c10_eye`) — 8 spreads · STUDENT

*मानव नेत्र तथा रंगीन संसार* · CBSE 2026-27 · Unit III · Ch 10 · figure grammar `rays` · formula `P = 1/f   ·   f in metres, P in dioptres`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 10.1 | Structure of the human eye | मानव नेत्र की संरचना | assessed |
| 10.2 | Accommodation and near point | समंजन और निकट बिंदु | assessed |
| 10.3 | Myopia and its correction | निकटदृष्टि और उसका सुधार | assessed |
| 10.4 | Hypermetropia and presbyopia | दूरदृष्टि और जरादूरदृष्टि | assessed |
| 10.5 | Refraction through a prism | प्रिज़्म से अपवर्तन | assessed |
| 10.6 | Dispersion and spectrum | विक्षेपण और वर्णक्रम | assessed |
| 10.7 | Scattering and the Tyndall effect | प्रकीर्णन और टिण्डल प्रभाव | assessed |
| 10.8 | Twinkling, planets and atmospheric refraction | टिमटिमाहट, ग्रह और वायुमंडलीय अपवर्तन | formative |

### X · Electricity (`c10_electricity`) — 9 spreads · STUDENT

*विद्युत* · CBSE 2026-27 · Unit IV · Ch 11 · figure grammar `circuit` · formula `V = IR   ·   P = VI   ·   H = I²Rt`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 11.1 | Electric current and potential difference | विद्युत धारा और विभवांतर | assessed |
| 11.2 | Circuit symbols and diagrams | परिपथ प्रतीक और आरेख | assessed |
| 11.3 | Ohm's law and its graph | ओम का नियम और उसका आलेख | assessed |
| 11.4 | Resistance and resistivity | प्रतिरोध और प्रतिरोधकता | assessed |
| 11.5 | Series combination of resistors | प्रतिरोधकों का श्रेणीक्रम संयोजन | assessed |
| 11.6 | Parallel combination of resistors | प्रतिरोधकों का समान्तर संयोजन | assessed |
| 11.7 | Heating effect and Joule's law | ऊष्मीय प्रभाव और जूल का नियम | assessed |
| 11.8 | Electric power and energy | विद्युत शक्ति और ऊर्जा | assessed |
| 11.9 | Domestic circuits and safety | घरेलू परिपथ और सुरक्षा | assessed |

### X · Magnetic Effects of Electric Current (`c10_magnetism`) — 9 spreads · STUDENT

*विद्युत धारा के चुम्बकीय प्रभाव* · CBSE 2026-27 · Unit IV · Ch 12 · figure grammar `field` · formula `B ∝ I / r   ·   right-hand thumb rule`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 12.1 | Magnetic field and field lines | चुम्बकीय क्षेत्र और क्षेत्र रेखाएँ | assessed |
| 12.2 | Field due to a straight current-carrying conductor | सीधे धारावाही चालक का क्षेत्र | assessed |
| 12.3 | Right-hand thumb rule | दाहिने हाथ के अँगूठे का नियम | assessed |
| 12.4 | Field due to a circular loop and solenoid | वृत्ताकार कुंडली और सोलेनॉइड का क्षेत्र | assessed |
| 12.5 | Force on a current-carrying conductor | धारावाही चालक पर बल | assessed |
| 12.6 | Fleming's left-hand rule | फ़्लेमिंग का बायाँ-हाथ नियम | assessed |
| 12.7 | Direct and alternating current | दिष्ट और प्रत्यावर्ती धारा | assessed |
| 12.8 | Domestic wiring, earthing and fuse | घरेलू तार-व्यवस्था, अर्थिंग और फ़्यूज़ | assessed |
| 12.9 | Electric motor, induction and generator: formative only | विद्युत मोटर, प्रेरण और जनित्र: केवल सृजनात्मक | formative |

### X · Our Environment (`c10_env`) — 7 spreads · STUDENT

*हमारा पर्यावरण* · CBSE 2026-27 · Unit V · Ch 13 · figure grammar `cycle` · formula `Producers → Primary → Secondary → Tertiary   ·   10% law`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| 13.1 | Ecosystem and its components | पारिस्थितिक तंत्र और उसके घटक | assessed |
| 13.2 | Food chains, webs and trophic levels | आहार श्रृंखला, जाल और पोषी स्तर | assessed |
| 13.3 | Ten percent law and energy flow | दस प्रतिशत नियम और ऊर्जा प्रवाह | assessed |
| 13.4 | Biological magnification | जैव-आवर्धन | assessed |
| 13.5 | Ozone layer and its depletion | ओज़ोन परत और उसका क्षरण | assessed |
| 13.6 | Waste: biodegradable and non-biodegradable | अपशिष्ट: जैव-अपघटनीय और अनपघटनीय | assessed |
| 13.7 | Reduce, reuse, recycle and our role | कम करें, पुनः उपयोग, पुनर्चक्रण और हमारी भूमिका | assessed |

### X · Periodic Classification of Elements (formative only) (`c10_periodic`) — 5 spreads · REFERENCE

*तत्वों का आवर्त वर्गीकरण (केवल सृजनात्मक)* · CBSE 2026-27 · formative only · not board-assessed · figure grammar `table` · formula `Atomic radius ↓ across a period   ·   valency repeats`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| P.1 | Döbereiner's triads | डोबेराइनर के त्रिक | formative |
| P.2 | Newlands' law of octaves | न्यूलैंड का अष्टक नियम | formative |
| P.3 | Mendeleev's periodic table | मेंडेलीफ़ की आवर्त सारणी | formative |
| P.4 | The modern periodic law | आधुनिक आवर्त नियम | formative |
| P.5 | Trends in the modern table | आधुनिक सारणी में प्रवृत्तियाँ | formative |

### X · Sources of Energy (outside 2026-27 syllabus) (`c10_sources`) — 4 spreads · REFERENCE

*ऊर्जा के स्रोत (2026-27 पाठ्यक्रम के बाहर)* · Legacy NCERT X · reference only · figure grammar `cycle` · formula `Conventional ↔ Non-conventional   ·   renewable ↔ non-renewable`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| S.1 | Conventional and non-conventional sources | परंपरागत और अपरंपरागत स्रोत | archive |
| S.2 | Solar energy, panels and cookers | सौर ऊर्जा, पैनल और चूल्हा | archive |
| S.3 | Wind, hydro and tidal energy | पवन, जल और ज्वारीय ऊर्जा | archive |
| S.4 | Biomass, biogas and nuclear energy | जैवभार, बायोगैस और नाभिकीय ऊर्जा | archive |

### X · Sustainable Management of Natural Resources (outside 2026-27) (`c10_sustainable`) — 4 spreads · REFERENCE

*प्राकृतिक संसाधनों का सतत प्रबंधन (पाठ्यक्रम बाहर)* · Legacy NCERT X · reference only · figure grammar `cycle` · formula `Conserve → Reuse → Replenish → Participate`

| § | Topic / subtopic (EN) | हिंदी | status |
|---|---|---|---|
| M.1 | Why manage resources sustainably | सतत प्रबंधन क्यों | archive |
| M.2 | Forest and wildlife conservation | वन और वन्यजीव संरक्षण | archive |
| M.3 | Water harvesting and watershed management | जल संचयन और जलग्रहण प्रबंधन | archive |
| M.4 | Coal, petroleum and the 3Rs | कोयला, पेट्रोलियम और तीन R | archive |

## Curated deep chapters (already hand-built, preserved)

| Chapter | Spreads |
|---|---|
| Class X Ch 4 Carbon and its Compounds (`c10_carbon`) | 16 spreads, 16 carbon 3D blocks, 20-item bilingual quiz, 5 monoliths |
| Class X Ch 9 Light – Reflection and Refraction (`c10_light`) | 10 spreads, 7 optics 3D blocks, 12-item bilingual quiz, precision ray SVG |

## Credit

**Copyright / Developer : Paras Pranav · Science Review : Mrs. Deep Shikha — TGT Bio** — application code, curriculum compiler, visual engine and documentation.
NCERT textbook content, chapter titles and syllabus belong to NCERT / CBSE. EduVerse is an independent, unofficial visual study aid; see `CREDITS.md` and `THIRD_PARTY.md`.
