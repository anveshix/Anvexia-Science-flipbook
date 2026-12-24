/* ==========================================================================
   Chapter "Describing Motion Around Us" models for EVCUT (live models).
   Scenes follow the chapter plates: train and platform with a lamp post,
   winding path between two flags, three runners and a stopwatch, swimmer,
   falling ball, toy car under a graph, glass board with the split area, marble
   in a ring, ball on a string. Numbers are the chapter's own worked values.
   Distances are to scale inside each scene; people and vehicles are drawn
   larger than that scale so they can be seen.
   ========================================================================== */
EVCUT.books.motion = (() => {
  const TAU = Math.PI * 2, HALF = Math.PI / 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const fix = (v, d) => { const s = v.toFixed(d === undefined ? 1 : d).replace(/^-(0(\.0+)?)$/, "$1"); return s.replace("-", "\u2212"); };
  const trim = v => fix(Math.round(v * 100) / 100, 2).replace(/\.?0+$/, "");
  const signed = (v, d) => (v > 0.0499 ? "+" : "") + fix(v, d);
  const CYAN = 0x35c4ee, PINK = 0xef5fb8, GOLD = 0xffc53d, VIOLET = 0x9a7bff, LIME = 0x8fd14f;

  /* ------------------------------ part texts ------------------------------ */
  const T = {
    /* 4.1 train and platform */
    lamp: { en: "Reference point (lamp post)", hi: "संदर्भ बिंदु (बत्ती का खंभा)",
      d: ["Position is told from here: how far, and on which side. To the right is positive, to the left is negative.",
          "स्थिति यहीं से बताई जाती है: कितनी दूर और किस ओर। दाईं ओर धनात्मक, बाईं ओर ऋणात्मक।"],
      job: ["Gives position a starting mark", "स्थिति मापने का आरंभ-चिह्न"] },
    observer: { en: "Observer on the platform", hi: "प्लेटफ़ॉर्म पर खड़ा प्रेक्षक",
      d: ["For this observer the lamp post stays where it is, while the passenger's position keeps changing. So the passenger is in motion.",
          "इस प्रेक्षक के लिए खंभा अपनी जगह है, पर यात्री की स्थिति बदलती रहती है। इसलिए यात्री गति में है।"],
      job: ["Watches from the platform", "प्लेटफ़ॉर्म से देखना"] },
    coach: { en: "Train", hi: "रेलगाड़ी",
      d: ["The seats, the walls and the seated people move together. Slide \"Open the coach\" to see inside.",
          "सीटें, दीवारें और बैठे लोग साथ-साथ चलते हैं। भीतर देखने के लिए \"डिब्बा खोलें\" खिसकाएँ।"],
      job: ["A second place to watch from", "देखने का दूसरा स्थान"] },
    passenger: { en: "Passenger", hi: "यात्री",
      d: ["Sitting still, the passenger is at rest with respect to the train but in motion with respect to the platform. Let the passenger walk and both answers change.",
          "बैठा हुआ यात्री रेलगाड़ी के सापेक्ष विराम में है पर प्लेटफ़ॉर्म के सापेक्ष गति में। यात्री को चलाएँ तो दोनों उत्तर बदलते हैं।"],
      job: ["The object whose motion we describe", "जिसकी गति बताई जा रही है"] },
    fellow: { en: "Fellow passenger", hi: "सहयात्री",
      d: ["Watching from the seat opposite, this person sees the seated passenger always at the same distance: at rest. Outside, the platform seems to move back.",
          "सामने की सीट से देखने पर बैठा यात्री हमेशा उतनी ही दूरी पर दिखता है: विराम में। बाहर प्लेटफ़ॉर्म पीछे जाता लगता है।"],
      job: ["Watches from inside the train", "रेलगाड़ी के भीतर से देखना"] },
    speeds: { en: "Velocity arrow", hi: "वेग का तीर",
      d: ["Shows the direction and size of the velocity seen by the chosen observer. Change who is watching and the arrow changes, though nothing else did.",
          "चुने हुए प्रेक्षक को दिखने वाले वेग की दिशा और परिमाण दिखाता है। देखने वाला बदलते ही तीर बदल जाता है।"],
      job: ["Compares the two views", "दोनों दृष्टियों की तुलना"] },
    /* 4.2 path */
    startflag: { en: "Start flag", hi: "प्रारंभ ध्वजा",
      d: ["The walk begins here. Displacement is always measured from this point, whatever route is taken.",
          "चलना यहाँ से शुरू होता है। रास्ता कोई भी हो, विस्थापन इसी बिंदु से मापा जाता है।"],
      job: ["Starting position", "प्रारंभिक स्थिति"] },
    route: { en: "Winding path (distance)", hi: "घुमावदार पथ (दूरी)",
      d: ["The pink trace is the path actually walked. Its whole length is the distance. It has no direction and it never becomes shorter.",
          "गुलाबी रेखा वह पथ है जिस पर सचमुच चला गया। इसकी पूरी लंबाई दूरी है। दूरी की दिशा नहीं होती और यह कभी घटती नहीं।"],
      job: ["Total path length: a scalar", "कुल पथ-लंबाई: अदिश"] },
    straight: { en: "Straight arrow (displacement)", hi: "सरल तीर (विस्थापन)",
      d: ["The blue arrow goes straight from the start to the walker. Its length and direction together are the displacement. It is never longer than the path.",
          "नीला तीर प्रारंभ से व्यक्ति तक सीधा जाता है। इसकी लंबाई और दिशा मिलकर विस्थापन हैं। यह पथ से लंबा कभी नहीं होता।"],
      job: ["Change of position: a vector", "स्थिति में परिवर्तन: सदिश"] },
    walker: { en: "Walker", hi: "चलने वाला",
      d: ["Move the slider and compare the two numbers. Around a bend the distance grows quickly while the displacement may even shrink.",
          "स्लाइडर खिसकाकर दोनों संख्याओं की तुलना करें। मोड़ पर दूरी बढ़ती जाती है जबकि विस्थापन घट भी सकता है।"],
      job: ["Present position", "वर्तमान स्थिति"] },
    endflag: { en: "Finish flag", hi: "अंतिम ध्वजा",
      d: ["One way, the displacement ends here. Choose \"Go and come back\": the distance doubles, but back at the start the displacement is zero.",
          "एक ओर जाने पर विस्थापन यहाँ समाप्त होता है। \"जाकर लौटना\" चुनें: दूरी दोगुनी होती है, पर प्रारंभ पर लौटकर विस्थापन शून्य है।"],
      job: ["Final position of a one-way walk", "एक ओर चलने की अंतिम स्थिति"] },
    /* 4.3 runners */
    watch: { en: "Stopwatch", hi: "स्टॉपवॉच",
      d: ["Gives the time interval. Average speed needs only this total time and the total distance, not what happened in between.",
          "समयांतराल बताती है। औसत चाल के लिए केवल यह कुल समय और कुल दूरी चाहिए, बीच में क्या हुआ यह नहीं।"],
      job: ["Measures total time", "कुल समय मापना"] },
    lead: { en: "Leading runner", hi: "अग्रणी धावक",
      d: ["Covers 5 m in every second. Equal distances in equal times along a straight line: uniform motion.",
          "हर सेकंड 5 m तय करता है। सरल रेखा में समान समय में समान दूरी: एकसमान गति।"],
      job: ["Uniform motion, 5 m/s", "एकसमान गति, 5 m/s"] },
    mid: { en: "Middle runner", hi: "मध्य धावक",
      d: ["Starts fast and tires: 5.5 m, 4.5 m, 3.5 m, then 2.5 m. Unequal distances in equal times: non-uniform motion. The average is still 16 m ÷ 4 s.",
          "तेज़ शुरू कर थकता है: 5.5 m, 4.5 m, 3.5 m, फिर 2.5 m। समान समय में असमान दूरी: असमान गति। औसत फिर भी 16 m ÷ 4 s है।"],
      job: ["Slowing down, average 4 m/s", "धीमा होना, औसत 4 m/s"] },
    trail: { en: "Trailing runner", hi: "पिछड़ा धावक",
      d: ["Starts slowly and speeds up: 1.5 m, 2.5 m, 3.5 m, then 4.5 m. At the end this runner is quick, yet the average over 4 s is only 3 m/s.",
          "धीरे शुरू कर तेज़ होता है: 1.5 m, 2.5 m, 3.5 m, फिर 4.5 m। अंत में तेज़ है, फिर भी 4 s का औसत केवल 3 m/s है।"],
      job: ["Speeding up, average 3 m/s", "तेज़ होना, औसत 3 m/s"] },
    gaps: { en: "One-second marks", hi: "एक-एक सेकंड के निशान",
      d: ["A disc is left at each second. Equal gaps mean uniform motion. Shrinking or growing gaps mean the speed is changing.",
          "हर सेकंड पर एक चकती छूटती है। समान अंतर यानी एकसमान गति। घटते या बढ़ते अंतर यानी चाल बदल रही है।"],
      job: ["Show distance in equal times", "समान समय में दूरी दिखाना"] },
    /* 4.4 swimmer */
    forward: { en: "Forward velocity", hi: "अग्र वेग",
      d: ["On the way out the swimmer moves along the chosen positive direction, so the velocity is positive.",
          "जाते समय तैराक चुनी हुई धनात्मक दिशा में चलता है, इसलिए वेग धनात्मक है।"],
      job: ["Speed with a direction", "दिशा सहित चाल"] },
    swimmer: { en: "Swimmer (Sarang)", hi: "तैराक (सारंग)",
      d: ["Swims to the far wall and back: 50 m in 50 s at the chapter's pace. The speed stays the same; the velocity changes when he turns.",
          "दूसरी दीवार तक जाकर लौटता है: अध्याय की चाल से 50 s में 50 m। चाल वही रहती है; मुड़ते ही वेग बदल जाता है।"],
      job: ["Average speed 1 m/s, average velocity 0", "औसत चाल 1 m/s, औसत वेग 0"] },
    backward: { en: "Return direction", hi: "प्रत्यावर्ती दिशा",
      d: ["After the turn the arrow points the other way. Same speed, opposite direction: the velocity is now negative.",
          "मुड़ने के बाद तीर उल्टी ओर है। चाल वही, दिशा विपरीत: वेग अब ऋणात्मक है।"],
      job: ["Shows that velocity has changed", "वेग बदलना दिखाना"] },
    lane: { en: "Lane rope", hi: "लेन रस्सी",
      d: ["Keeps the swimmer on one straight line, so a plus or minus sign is enough to give the direction.",
          "तैराक को एक सरल रेखा पर रखती है, इसलिए दिशा बताने को धन या ऋण चिह्न काफ़ी है।"],
      job: ["Marks the straight line", "सरल रेखा दिखाना"] },
    shift: { en: "Displacement arrow", hi: "विस्थापन का तीर",
      d: ["Measured from the starting wall. It grows to 25 m, then shrinks to zero on the way back. Zero displacement makes the average velocity zero.",
          "प्रारंभ वाली दीवार से मापा जाता है। 25 m तक बढ़ता है, फिर लौटते हुए शून्य हो जाता है। शून्य विस्थापन से औसत वेग शून्य होता है।"],
      job: ["Average velocity = displacement ÷ time", "औसत वेग = विस्थापन ÷ समय"] },
    /* 4.5 falling ball */
    drop: { en: "Ball at start", hi: "प्रारंभिक गेंद",
      d: ["Let go from rest, so the velocity is zero at this instant. The acceleration is not zero.",
          "विराम से छोड़ी गई, इसलिए इस क्षण वेग शून्य है। त्वरण शून्य नहीं है।"],
      job: ["Initial velocity u = 0", "प्रारंभिक वेग u = 0"] },
    rising: { en: "Speed rising", hi: "चाल बढ़ती हुई",
      d: ["Ghost balls show the position after 1, 2 and 3 seconds. The gaps grow because the ball is faster in each new second.",
          "धुंधली गेंदें 1, 2 और 3 सेकंड बाद की स्थिति दिखाती हैं। अंतर बढ़ते हैं क्योंकि हर नए सेकंड में गेंद और तेज़ है।"],
      job: ["Velocity gains 9.8 m/s every second", "वेग हर सेकंड 9.8 m/s बढ़ता है"] },
    longest: { en: "Longest arrow", hi: "सबसे लंबा तीर",
      d: ["Velocity after 3 s: 29.4 m/s. The three arrows grow by equal steps, which is what uniform acceleration means.",
          "3 s बाद का वेग: 29.4 m/s। तीनों तीर समान क़दमों से बढ़ते हैं; यही एकसमान त्वरण का अर्थ है।"],
      job: ["Largest velocity shown", "दिखाया गया सबसे बड़ा वेग"] },
    pull: { en: "Downward acceleration", hi: "अधोमुख त्वरण",
      d: ["Always 9.8 m/s² downward in the ideal model, at the top and near the ground alike. If up is taken as positive, it is written −9.8 m/s².",
          "आदर्श मॉडल में हमेशा नीचे की ओर 9.8 m/s², ऊपर भी और ज़मीन के पास भी। ऊपर को धनात्मक लें तो −9.8 m/s² लिखेंगे।"],
      job: ["Stays constant through the fall", "पूरे गिरने में स्थिर"] },
    /* 4.5 bus */
    bus: { en: "Bus", hi: "बस",
      d: ["Speeding up: 36 to 54 km/h, that is 10 to 15 m/s, in 10 s. Braking: 15 m/s to rest in 5 s. Choose either one above.",
          "तेज़ होना: 10 s में 36 से 54 km/h, यानी 10 से 15 m/s। ब्रेक: 5 s में 15 m/s से विराम। ऊपर से कोई एक चुनें।"],
      job: ["The chapter's worked example", "अध्याय का हल किया उदाहरण"] },
    busv: { en: "Velocity arrow", hi: "वेग का तीर",
      d: ["Points the way the bus moves. It grows while speeding up and shrinks to nothing while braking.",
          "बस की गति की दिशा में है। तेज़ होते समय बढ़ता है और ब्रेक लगाने पर घटकर समाप्त हो जाता है।"],
      job: ["Changes from u to v", "u से v तक बदलता है"] },
    busa: { en: "Acceleration arrow", hi: "त्वरण का तीर",
      d: ["Along the velocity when the bus speeds up, opposite to it when the bus slows down. The minus sign tells direction, not \"slow\". The arrow shows direction only.",
          "बस तेज़ हो तो वेग की ओर, धीमी हो तो उसके विपरीत। ऋण चिह्न दिशा बताता है, \"धीमा\" नहीं। यह तीर केवल दिशा दिखाता है।"],
      job: ["(v − u) ÷ time taken", "(v − u) ÷ लगा समय"] },
    busgap: { en: "Position marks", hi: "स्थिति के निशान",
      d: ["One disc after each equal time: 2 s while speeding up, 1 s while braking. Growing gaps show speeding up; shrinking gaps show slowing down.",
          "हर समान समय बाद एक चकती: तेज़ होते समय 2 s, ब्रेक में 1 s। बढ़ते अंतर तेज़ होना, घटते अंतर धीमा होना दिखाते हैं।"],
      job: ["Equal times, unequal distances", "समान समय, असमान दूरी"] },
    /* 4.6 and 4.7 graphs */
    posaxis: { en: "Position axis", hi: "स्थिति अक्ष",
      d: ["Height on the graph is the car's position on the track below, in metres.",
          "आलेख पर ऊँचाई नीचे पटरी पर कार की स्थिति है, मीटर में।"],
      job: ["Tells where the car is", "कार कहाँ है, यह बताना"] },
    velaxis: { en: "Velocity axis", hi: "वेग अक्ष",
      d: ["Height on this graph is the car's velocity, not its position. A high flat line means fast and steady.",
          "इस आलेख पर ऊँचाई कार का वेग है, स्थिति नहीं। ऊँची क्षैतिज रेखा यानी तेज़ और स्थिर वेग।"],
      job: ["Tells how fast the car is", "कार कितनी तेज़ है, यह बताना"] },
    timeaxis: { en: "Time axis", hi: "समय अक्ष",
      d: ["Time runs to the right in equal steps of 2 s. The graph is not a picture of the road.",
          "समय दाईं ओर 2 s के समान चरणों में बढ़ता है। आलेख सड़क का चित्र नहीं है।"],
      job: ["Tells when", "कब, यह बताना"] },
    line: { en: "Straight line", hi: "सीधी रेखा",
      d: ["Equal distance in every second: uniform motion. A steeper line means a greater speed, and a flat line means the car is at rest.",
          "हर सेकंड समान दूरी: एकसमान गति। अधिक खड़ी रेखा यानी अधिक चाल, और क्षैतिज रेखा यानी कार विराम में है।"],
      job: ["Constant slope = constant speed", "समान ढाल = समान चाल"] },
    curve: { en: "Curved line", hi: "मुड़ी रेखा",
      d: ["The line bends upward because each second adds more distance than the one before. The car is speeding up.",
          "रेखा ऊपर मुड़ती है क्योंकि हर सेकंड पिछले से अधिक दूरी जुड़ती है। कार तेज़ हो रही है।"],
      job: ["Changing slope = changing speed", "बदलती ढाल = बदलती चाल"] },
    slope: { en: "Slope triangle", hi: "ढाल का त्रिभुज",
      d: ["The flat side is a time interval; the upright side is the change of position in it. Their ratio is the speed over that interval.",
          "लेटी भुजा समयांतराल है; खड़ी भुजा उसमें स्थिति का परिवर्तन। इनका अनुपात उस अंतराल की चाल है।"],
      job: ["Slope = change in x ÷ change in t", "ढाल = x में परिवर्तन ÷ t में परिवर्तन"] },
    car: { en: "Toy car", hi: "खिलौना कार",
      d: ["The same motion on a real track. Pause anywhere and compare the car's place with the bright dot on the graph.",
          "वही गति असली पटरी पर। कहीं भी रोककर कार की जगह और आलेख के चमकते बिंदु की तुलना करें।"],
      job: ["Shows the motion itself", "असली गति दिखाना"] },
    vline: { en: "Velocity line", hi: "वेग रेखा",
      d: ["Rising: velocity increases. Horizontal: uniform velocity. Falling towards zero: the car slows down.",
          "चढ़ती: वेग बढ़ता है। क्षैतिज: एकसमान वेग। शून्य की ओर गिरती: कार धीमी होती है।"],
      job: ["Shape tells the kind of motion", "आकार से गति का प्रकार"] },
    gradient: { en: "Slope triangle", hi: "ढाल का त्रिभुज",
      d: ["The upright side is the change of velocity, the flat side is the time taken. Their ratio is the acceleration.",
          "खड़ी भुजा वेग में परिवर्तन है, लेटी भुजा लगा समय। इनका अनुपात त्वरण है।"],
      job: ["Slope = acceleration", "ढाल = त्वरण"] },
    area: { en: "Area under the line", hi: "रेखा के नीचे का क्षेत्रफल",
      d: ["The shaded area grows with time, and it always equals the distance the car has moved along the track. In one direction this is the displacement.",
          "छायांकित क्षेत्रफल समय के साथ बढ़ता है और हमेशा पटरी पर कार की तय दूरी के बराबर है। एक ही दिशा में यही विस्थापन है।"],
      job: ["Area = displacement", "क्षेत्रफल = विस्थापन"] },
    /* 4.8 equations */
    sloped: { en: "Velocity line: first equation", hi: "वेग रेखा: पहला समीकरण",
      d: ["The line starts at u and changes by a every second. After time t it has changed by at, so v = u + at.",
          "रेखा u से शुरू होकर हर सेकंड a से बदलती है। t समय बाद परिवर्तन at है, इसलिए v = u + at।"],
      job: ["Slope = acceleration a", "ढाल = त्वरण a"] },
    rect: { en: "Rectangle", hi: "आयत",
      d: ["Height u, width t. This is the displacement if the velocity had stayed at u the whole time.",
          "ऊँचाई u, चौड़ाई t। यदि वेग पूरे समय u ही रहता तो विस्थापन इतना होता।"],
      job: ["Area = ut", "क्षेत्रफल = ut"] },
    tri: { en: "Triangle", hi: "त्रिभुज",
      d: ["Height at, width t. This is the extra displacement because the velocity changes. While braking it is taken away from the rectangle.",
          "ऊँचाई at, चौड़ाई t। वेग बदलने से हुआ अतिरिक्त विस्थापन यही है। ब्रेक में यह आयत से घटता है।"],
      job: ["Area = ½at²", "क्षेत्रफल = ½at²"] },
    total: { en: "Car: second equation", hi: "कार: दूसरा समीकरण",
      d: ["Rectangle and triangle together give the displacement, and the car stands exactly there on the ruler: s = ut + ½at².",
          "आयत और त्रिभुज मिलकर विस्थापन देते हैं, और पैमाने पर कार ठीक वहीं खड़ी है: s = ut + ½at²।"],
      job: ["Shows the displacement s", "विस्थापन s दिखाना"] },
    third: { en: "Final velocity: third equation", hi: "अंतिम वेग: तीसरा समीकरण",
      d: ["Put t = (v − u)/a into the area and time disappears: v² = u² + 2as. Useful when the time is not known. All three need a constant acceleration.",
          "क्षेत्रफल में t = (v − u)/a रखें तो समय हट जाता है: v² = u² + 2as। समय न पता हो तब उपयोगी। तीनों के लिए त्वरण स्थिर होना चाहिए।"],
      job: ["Links v and s without time", "समय के बिना v और s का संबंध"] },
    /* 4.9 marble in a ring */
    ring: { en: "Ring of adhesive tape", hi: "चिपकने वाले टेप का वलय",
      d: ["Its inner wall keeps turning the marble. Choose \"Lift the ring\" to take the wall away while the marble is moving.",
          "इसकी भीतरी दीवार गोली को लगातार मोड़ती है। \"वलय उठाएँ\" चुनकर चलती गोली के चारों ओर से दीवार हटाएँ।"],
      job: ["Keeps the marble on the circle", "गोली को वृत्त पर रखना"] },
    marble: { en: "Marble", hi: "काँच की गोली",
      d: ["Its speed stays the same all the way round, but its velocity does not, because the direction keeps changing. So the motion is accelerated.",
          "पूरे चक्कर में चाल समान रहती है, पर वेग नहीं, क्योंकि दिशा बदलती रहती है। इसलिए गति त्वरित है।"],
      job: ["Uniform circular motion", "एकसमान वृत्तीय गति"] },
    tangent: { en: "Velocity along the tangent", hi: "स्पर्शरेखा की दिशा में वेग",
      d: ["At every point the velocity touches the circle and points ahead. When the ring is lifted, the marble goes straight along this arrow.",
          "हर बिंदु पर वेग वृत्त को छूता हुआ आगे की ओर है। वलय उठाते ही गोली इसी तीर की दिशा में सीधी जाती है।"],
      job: ["Direction at this instant", "इस क्षण की दिशा"] },
    arc: { en: "Arc (distance)", hi: "चाप (दूरी)",
      d: ["The curved trace is the distance travelled. One full round is the circumference, 2πR.",
          "मुड़ी हुई रेखा तय की गई दूरी है। एक पूरा चक्कर परिधि के बराबर है, 2πR।"],
      job: ["Path length along the circle", "वृत्त पर पथ-लंबाई"] },
    chord: { en: "Chord (displacement)", hi: "जीवा (विस्थापन)",
      d: ["The straight line from the start to the marble. It is longest after half a round and zero after a full one.",
          "प्रारंभ से गोली तक की सीधी रेखा। आधे चक्कर पर सबसे लंबी, पूरे चक्कर पर शून्य।"],
      job: ["Straight change of position", "स्थिति में सीधा परिवर्तन"] },
    /* 4.9 ball on a string */
    stand: { en: "Stand", hi: "स्टैंड",
      d: ["The centre of the circle. The ball stays at the same distance, the radius, from it.",
          "वृत्त का केंद्र। गेंद इससे हमेशा समान दूरी, यानी त्रिज्या पर रहती है।"],
      job: ["Fixes the centre", "केंद्र स्थिर रखना"] },
    string: { en: "String (radius)", hi: "डोरी (त्रिज्या)",
      d: ["Its length is the radius R. A longer string gives a longer round, 2πR, so at the same speed one round takes more time.",
          "इसकी लंबाई त्रिज्या R है। लंबी डोरी से चक्कर 2πR भी लंबा होता है, इसलिए उसी चाल से एक चक्कर में अधिक समय लगता है।"],
      job: ["Sets the size of the circle", "वृत्त का आकार तय करना"] },
    ball: { en: "Ball", hi: "गेंद",
      d: ["Goes round at constant speed. The real path need not be a perfect circle; uniform circular motion is an idealised model.",
          "स्थिर चाल से घूमती है। वास्तविक पथ पूर्ण वृत्त न भी हो; एकसमान वृत्तीय गति एक आदर्श मॉडल है।"],
      job: ["The moving object", "गतिमान वस्तु"] },
    circle: { en: "Circular path", hi: "वृत्तीय पथ",
      d: ["One revolution covers 2πR and ends where it began: displacement and average velocity for the round are zero.",
          "एक चक्कर में 2πR दूरी तय होती है और अंत वहीं जहाँ से शुरू: पूरे चक्कर का विस्थापन और औसत वेग शून्य हैं।"],
      job: ["Average speed = 2πR ÷ T", "औसत चाल = 2πR ÷ T"] },
    vtan: { en: "Velocity arrow", hi: "वेग का तीर",
      d: ["Always along the tangent. Its length does not change, only its direction.",
          "हमेशा स्पर्शरेखा की दिशा में। इसकी लंबाई नहीं बदलती, केवल दिशा बदलती है।"],
      job: ["Constant speed, changing direction", "स्थिर चाल, बदलती दिशा"] },
    inward: { en: "Acceleration arrow", hi: "त्वरण का तीर",
      d: ["The velocity keeps turning towards the centre, so the acceleration points along the string to the stand. The arrow shows direction only.",
          "वेग लगातार केंद्र की ओर मुड़ता है, इसलिए त्वरण डोरी के अनुदिश स्टैंड की ओर है। यह तीर केवल दिशा दिखाता है।"],
      job: ["Shows that circular motion is accelerated", "वृत्तीय गति का त्वरित होना दिखाना"] }
  };
  const P = (id, o) => Object.assign({ id, at: 0 }, T[id], o);

  /* ----------------------------- shared shapes ---------------------------- */
  const sk = (color, o) => Object.assign({ color, edge: color, rim: 0x1c2630, rough: 0.55, amp: 0.05, bump: 0.004, sky: 0.12 }, o);
  function shapes(A) {
    const K = A.K;
    /* box with rounded edges, centred at (x,y,z) */
    function box(w, h, d, r, x, y, z) {
      if (!r) return K.place(new THREE.BoxGeometry(w, h, d), x, y, z);
      const s = 3, n = 2 * s + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, q = g.attributes.normal;
      const side = (c, half) => { const k = Math.round((c + 0.5) * n); return k <= s ? [r - half, k / s - 1] : [half - r, (k - s - 1) / s]; };
      for (let i = 0; i < p.count; i++) {
        const X = side(p.getX(i), w / 2), Y = side(p.getY(i), h / 2), Z = side(p.getZ(i), d / 2), l = Math.hypot(X[1], Y[1], Z[1]);
        p.setXYZ(i, X[0] + X[1] / l * r, Y[0] + Y[1] / l * r, Z[0] + Z[1] / l * r); q.setXYZ(i, X[1] / l, Y[1] / l, Z[1] / l);
      }
      return K.place(g, x, y, z);
    }
    const cyl = (a, b, h, x, y, z, rz, rx, n) => K.place(new THREE.CylinderGeometry(a, b, h, n || 20), x, y, z, rz || 0, 0, rx || 0);
    const items = (...g) => g.map(x => ({ g: x }));
    const put = (part, list, o, rig, cast) => A.body(part, list.map(x => x.g ? x : { g: x }), o, cast, rig);
    /* smooth limb hanging down from its joint */
    const limb = (a, b, len) => K.grid(14, 16, (u, v) => {
      const L = len + a + b, y = v * L, t = clamp((y - a) / len, 0, 1), r0 = lerp(a, b, t);
      const r = y < a ? Math.sqrt(Math.max(0, a * a - (a - y) * (a - y))) : y > len + a ? Math.sqrt(Math.max(0, b * b - Math.pow(y - len - a, 2))) : r0;
      return [Math.cos(u * TAU) * r, a - y, Math.sin(u * TAU) * r];
    });
    /* an arrow that can be re-aimed every frame: set(tail, vector) */
    function arrow(part, color, r, rig) {
      const g = A.rig(rig), a = A.rig(g), b = A.rig(g), o = sk(color, { glow: 0.5, rough: 0.35, rim: color }), X = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3();
      put(part, [cyl(r, r, 1, 0.5, 0, 0, HALF)], o, a);
      put(part, [K.place(new THREE.ConeGeometry(r * 2.9, 1, 22), 0.5, 0, 0, -HALF)], o, b);
      return {
        g, tip: b,
        set(x, y, z, dx, dy, dz) {
          const L = Math.hypot(dx, dy, dz); g.visible = L > 0.02; if (!g.visible) return;
          const h = Math.min(r * 7, L * 0.6), s = Math.min(1, h / (r * 7) + 0.25);
          g.position.set(x, y, z); g.quaternion.setFromUnitVectors(X, v.set(dx / L, dy / L, dz / L));
          a.scale.set(Math.max(0.001, L - h * 0.95), s, s); b.position.set(L - h, 0, 0); b.scale.set(h, s, s);
        }
      };
    }
    /* thin bar between two points in one plane; used for lines that change */
    function bar(part, color, r, rig, o) {
      const g = A.rig(rig), X = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3();
      put(part, [cyl(r, r, 1, 0.5, 0, 0, HALF, 0, 10)], sk(color, Object.assign({ glow: 0.45, rim: color }, o)), g, false);
      return (x, y, z, X2, Y2, Z2) => { const L = Math.hypot(X2 - x, Y2 - y, Z2 - z); g.visible = L > 0.004; if (L > 0.004) { g.position.set(x, y, z); g.quaternion.setFromUnitVectors(X, v.set((X2 - x) / L, (Y2 - y) / L, (Z2 - z) / L)); g.scale.set(L, 1, 1); } };
    }
    /* a glowing trace that is uncovered along its length */
    function trace(part, color, pts, r, rig, seg) {
      const n = seg || 220, rs = 8, m = put(part, [K.tube(pts, r, n, false, rs)], sk(color, { glow: 0.6, rim: color }), rig, false), all = m.geometry.index.count;
      m.reveal = f => { const k = Math.round(clamp(f, 0, 1) * n); m.geometry.setDrawRange(0, Math.min(all, k * rs * 6)); m.visible = k > 0; };
      return m;
    }
    /* ---- people ---- faces +z; o: {h, shirt, legs, skin, hair, shoe, bare} */
    function person(part, o, rig) {
      const root = A.rig(rig), P0 = A.rig(root), k = o.h / 1.72, hips = A.rig(P0); P0.scale.set(k, k, k);
      const S = sk(o.skin || 0xb97a53, { rough: 0.6 }), C = sk(o.shirt, { rough: 0.75, amp: 0.1, scale: 20 }), L = sk(o.legs, { rough: 0.8, amp: 0.1, scale: 20 }), H = sk(o.hair || 0x1d1512, { rough: 0.7, amp: 0.3, scale: 40 }), F = sk(o.shoe || 0x2b2f36);
      const torso = A.rig(hips), top = o.bare ? S : C;
      put(part, [K.ell(0.158, 0.13, 0.112, 2.6)], L, hips);
      put(part, [K.grid(26, 20, (u, v) => {
        const y = v * 0.56 - 0.05, t = v, w = lerp(0.145, 0.195, clamp(t * 1.5, 0, 1)) * (t > 0.82 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.82) / 0.18, 2) * 0.97)) : 1) * (t < 0.06 ? Math.sqrt(Math.max(0.04, t / 0.06)) : 1);
        const d = lerp(0.1, 0.122, Math.sin(t * 2.6)) * (t > 0.82 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.82) / 0.18, 2) * 0.97)) : 1) * (t < 0.06 ? Math.sqrt(Math.max(0.04, t / 0.06)) : 1);
        const c = Math.cos(u * TAU), s = Math.sin(u * TAU), q = Math.pow(Math.pow(Math.abs(c), 2.6) + Math.pow(Math.abs(s), 2.6), -1 / 2.6);
        return [w * c * q, y, d * s * q];
      })], top, torso);
      const head = A.rig(torso); head.position.set(0, 0.5, 0.01);
      put(part, [cyl(0.05, 0.058, 0.13, 0, 0.03, 0), K.place(K.ell(0.083, 0.115, 0.098, 2.15), 0, 0.185, 0.012), K.place(K.ell(0.014, 0.022, 0.018, 2, null, false, 10, 8), 0, 0.175, 0.112),
        K.place(K.ell(0.012, 0.026, 0.02, 2, null, false, 10, 8), 0.084, 0.18, 0.005), K.place(K.ell(0.012, 0.026, 0.02, 2, null, false, 10, 8), -0.084, 0.18, 0.005)], S, head);
      put(part, [K.place(K.ell(0.092, 0.1, 0.105, 2.2, p => { const y0 = p[2] > 0.045 ? 0.05 : -0.045, soft = (a, b) => a > b ? b + (a - b) * 0.06 : a; return [p[0], -soft(-p[1], -y0), soft(p[2], 0.094)]; }), 0, 0.212, -0.002)], o.cap ? sk(o.cap) : H, head);
      const eye = [0.032, -0.032].map(x => K.place(K.ball(0.0105, 1), x, 0.198, 0.103)); put(part, eye, sk(0x15100e, { rough: 0.25 }), head);
      const J = { hips, torso, head, sh: [], el: [], th: [], kn: [], root };
      [1, -1].forEach(s => {
        const a = A.rig(torso), e = A.rig(a); a.position.set(0.205 * s, 0.415, 0); e.position.set(0, -0.285, 0); a.rotation.z = 0.07 * s;
        put(part, [limb(0.055, 0.042, 0.27)], o.bare ? S : sk(o.shirt, { rough: 0.75, amp: 0.1, scale: 20 }), a);
        put(part, [limb(0.041, 0.031, 0.235), K.place(K.ell(0.03, 0.055, 0.022, 2.4, null, false, 12, 10), 0, -0.3, 0)], S, e);
        const t = A.rig(hips), n = A.rig(t); t.position.set(0.082 * s, -0.03, 0); n.position.set(0, -0.42, 0);
        put(part, [limb(0.088, 0.06, 0.4)], L, t);
        put(part, [limb(0.058, 0.04, 0.4)], o.shorts || o.bare ? S : L, n);
        put(part, [K.place(K.ell(0.045, 0.038, 0.125, 3), 0, -0.44, 0.05)], o.bare ? S : F, n);
        J.sh.push(a); J.el.push(e); J.th.push(t); J.kn.push(n);
      });
      /* legs: forward swing f, knee bend b; the lower foot stands on the ground */
      const legs = L2 => { let y = 0; L2.forEach(([f, b], i) => { J.th[i].rotation.x = -f; J.kn[i].rotation.x = b; y = Math.max(y, 0.42 * Math.cos(f) + 0.45 * Math.cos(f - b)); }); hips.position.y = y + 0.055; };
      const arms = L2 => L2.forEach(([f, b], i) => { J.sh[i].rotation.x = -f; J.el[i].rotation.x = -b; });
      return {
        root, J,
        stand() { legs([[0.02, 0.02], [-0.03, 0]]); arms([[0.05, 0.15], [0, 0.18]]); torso.rotation.x = 0; },
        sit() { legs([[1.5, 1.5], [1.5, 1.45]]); hips.position.y = 0.52; arms([[0.65, 0.75], [0.6, 0.8]]); torso.rotation.x = -0.04; },
        walk(p) { const s = Math.sin(p), c = Math.cos(p); legs([[0.42 * s, 0.08 + 0.55 * Math.max(0, c)], [-0.42 * s, 0.08 + 0.55 * Math.max(0, -c)]]); arms([[-0.38 * s, 0.3], [0.38 * s, 0.3]]); torso.rotation.x = 0.04; },
        run(p) {
          const leg = q => [0.24 + 0.72 * Math.sin(q), 0.22 + 1.45 * Math.pow(Math.max(0, Math.cos(q + 0.45)), 1.3)], arm = q => [0.05 - 0.72 * Math.sin(q), 1.45];
          legs([leg(p), leg(p + Math.PI)]); hips.position.y += 0.035 * Math.abs(Math.cos(p)); arms([arm(p), arm(p + Math.PI)]); torso.rotation.x = 0.2; torso.rotation.y = 0.16 * Math.sin(p); head.rotation.x = -0.14;
        },
        /* front crawl, lying along +x once the caller has turned the root */
        swim(p) {
          hips.position.y = 0.86; const kick = Math.sin(p * 3) * 0.2;
          J.th[0].rotation.x = -kick; J.th[1].rotation.x = kick; J.kn[0].rotation.x = 0.16 + 0.12 * Math.max(0, kick); J.kn[1].rotation.x = 0.16 + 0.12 * Math.max(0, -kick);
          [0, Math.PI].forEach((d, i) => { const f = Math.PI - ((p + d) % TAU + TAU) % TAU; J.sh[i].rotation.x = -f; J.el[i].rotation.x = -(f < 0 ? 0.9 * Math.sin(-f) : 0.35); });
          torso.rotation.y = 0.28 * Math.sin(p); head.rotation.x = -0.35;
        }
      };
    }
    const wheel = (r, w) => { const t = cyl(r, r, w, 0, 0, 0, 0, HALF, 26); return t; };
    /* ruler numbers lying on the ground (flat) or standing up */
    const label = (s, h, x, y, z, rig, o) => { const m = A.text(s, Object.assign({ h, color: "#eaf4fb" }, o), rig); m.position.set(x, y, z); if (o && o.flat) m.rotation.x = -HALF; return m; };
    return { K, box, cyl, items, put, limb, arrow, bar, trace, person, wheel, label };
  }
  const M = {};

  /* ----------------------- 4.1 train and platform ------------------------- */
  M.train = {
    label: ["Train and platform", "रेलगाड़ी और प्लेटफ़ॉर्म"], half: [2.6, 1.1, 1.2], fit: [2.15, 1.05, 1], home: { front: [-0.3, 1.18] },
    intro: ["The same passenger, seen by two people. Change who is watching and see what changes.",
            "एक ही यात्री, दो देखने वाले। देखने वाला बदलिए और देखिए क्या बदलता है।"],
    parts: [P("lamp", { set: { see: "p" }, cut: 0 }), P("observer", { set: { see: "p" }, cut: 1, zoom: 0.72 }), P("passenger", { cut: 0.45, set: { see: "p" } }), P("speeds", { cut: 0.6, zoom: 0.8 }), P("coach", { set: { see: "t" }, cut: 0.7, zoom: 0.9 }), P("fellow", { set: { see: "t" }, cut: 1 })],
    build(A) {
      const { box, cyl, put, arrow, person, label } = shapes(A), m = 0.34, G = A.rig(), R = A.rig(), zt = -0.42;
      /* ground: track, platform with metre marks, lamp post, observer */
      put("", [box(17, 0.07, 1.05, 0, 0, -0.62, zt)], sk(0x6d655c, { amp: 0.6, scale: 26, bump: 0.05, rough: 0.95 }), G);
      const tie = []; for (let i = -29; i <= 29; i++) tie.push(box(0.1, 0.035, 0.74, 0, i * 0.29, -0.575, zt)); put("", tie, sk(0x4d4038, { amp: 0.3, scale: 14, rough: 0.9 }), G);
      put("", [box(17, 0.045, 0.03, 0, 0, -0.535, zt - 0.22), box(17, 0.045, 0.03, 0, 0, -0.535, zt + 0.22)], sk(0xa9b4bb, { rough: 0.25 }), G);
      put("", [box(17, 0.3, 0.92, 0.02, 0, -0.55, 0.62)], sk(0x8d979d, { amp: 0.22, scale: 12, rough: 0.85 }), G);
      put("", [box(17, 0.006, 0.06, 0, 0, -0.398, 0.24)], sk(0xf0c33c, { rough: 0.7 }), G, false);
      const tick = []; for (let i = -22; i <= 22; i++) tick.push(box(0.014, 0.006, i % 5 ? 0.09 : 0.17, 0, i * m, -0.398, i % 5 ? 0.96 : 0.92)); put("", tick, sk(0xffffff), G, false);
      for (let i = -15; i <= 15; i += 5) label(i ? signed(i, 0) + " m" : "0", 0.13, i * m, -0.396, 0.76, G, { flat: true });
      put("lamp", [cyl(0.05, 0.065, 0.08, 0, -0.36, 0.42), cyl(0.018, 0.026, 1.28, 0, 0.26, 0.42), cyl(0.012, 0.012, 0.2, 0.09, 0.89, 0.42, HALF)], sk(0x33424d, { rough: 0.4 }), G);
      put("lamp", [A.K.place(A.K.ell(0.085, 0.045, 0.06, 2.4), 0.2, 0.87, 0.42)], sk(0xffe9a8, { glow: 0.9 }), G, false);
      const O = person("observer", { h: 0.6, shirt: 0x2f9e7d, legs: 0x35425c }, G); O.root.position.set(0.32, -0.4, 0.6); O.stand();
      /* coach: closed panels; the near half is sliced away by a plane */
      const cutZ = A.layer({}), skinC = (c, o) => sk(c, Object.assign({ plane: cutZ, edge: 0xe8eef2, rough: 0.35 }, o)), w = 2.1, h0 = -0.44, zf = zt - 0.36, zn = zt + 0.36;
      const shell = [box(w, 0.07, 0.74, 0.02, 0, h0, zt)];
      [zf, zn].forEach(z => { shell.push(box(w, 0.3, 0.035, 0.012, 0, h0 + 0.16, z), box(w, 0.13, 0.035, 0.012, 0, h0 + 0.79, z)); for (let i = 0; i <= 5; i++) shell.push(box(i % 5 ? 0.09 : 0.16, 0.42, 0.035, 0.012, -w / 2 + 0.08 + i * (w - 0.16) / 5, h0 + 0.51, z)); });
      shell.push(box(0.04, 0.9, 0.74, 0.012, -w / 2 + 0.02, h0 + 0.42, zt), box(0.04, 0.9, 0.74, 0.012, w / 2 - 0.02, h0 + 0.42, zt));
      put("coach", shell, skinC(0x2d6db5), R);
      put("coach", [box(w + 0.01, 0.045, 0.045, 0.01, 0, h0 + 0.3, zf), box(w + 0.01, 0.045, 0.045, 0.01, 0, h0 + 0.3, zn)], skinC(0xf3ead2), R);
      put("coach", [A.K.grid(20, 30, (u, v) => { const a = u * TAU, c = Math.cos(a), s = Math.sin(a); return [(v - 0.5) * (w + 0.04), h0 + 0.85 + (s > 0 ? 0.13 * s : 0.02 * s), zt + 0.39 * c]; })], skinC(0xc9d2d8, { edge: 0x9fabb3 }), R);
      put("coach", [A.K.ell(0.42, 0.47, 0.37, 3.4, p => [w / 2 + Math.max(0, p[0]) * (1 - 0.35 * Math.max(0, p[1])), h0 + 0.42 + p[1], zt + p[2]])], skinC(0x2d6db5), R);
      put("coach", [A.K.ell(0.36, 0.13, 0.34, 3, p => [w / 2 + 0.045 + Math.max(0, p[0]), h0 + 0.62 + p[1], zt + p[2]])], sk(0x13212e, { plane: cutZ, rough: 0.12, sky: 0.4, edge: 0x13212e }), R, false);
      const glass = []; [zf, zn].forEach(z => { for (let i = 0; i < 5; i++) glass.push(box(0.33, 0.42, 0.008, 0, -w / 2 + 0.274 + i * 0.388, h0 + 0.51, z)); });
      put("coach", glass, sk(0xa9d8ee, { plane: cutZ, alpha: 0.24, clear: true, rough: 0.1, sky: 0.3 }), R, false).renderOrder = 3;
      const seat = [], frame = [], dirs = [[-0.36, 1], [0.36, -1]];
      dirs.forEach(([x, d]) => { seat.push(box(0.25, 0.06, 0.3, 0.02, x, h0 + 0.2, zt - 0.17), box(0.06, 0.36, 0.3, 0.02, x - 0.14 * d, h0 + 0.36, zt - 0.17)); frame.push(box(0.05, 0.14, 0.24, 0, x, h0 + 0.1, zt - 0.17)); });
      put("coach", seat, sk(0x8a3b3b, { rough: 0.8, amp: 0.15 }), R); put("coach", frame, sk(0x53606a), R);
      const W = []; [-0.72, -0.5, 0.5, 0.72].forEach(x => [zt - 0.22, zt + 0.22].forEach(z => { const g = A.rig(R); g.position.set(x, -0.45, z); put("coach", [cyl(0.075, 0.075, 0.035, 0, 0, 0, 0, HALF, 22), cyl(0.088, 0.088, 0.01, 0, 0, z > zt ? -0.02 : 0.02, 0, HALF, 22)], sk(0x59646c, { rough: 0.3 }), g); put("coach", [box(0.012, 0.13, 0.04, 0, 0, 0, 0), box(0.13, 0.012, 0.04, 0, 0, 0, 0)], sk(0x2c353b), g, false); W.push(g); }));
      put("coach", [box(0.5, 0.05, 0.5, 0.01, -0.61, -0.485, zt), box(0.5, 0.05, 0.5, 0.01, 0.61, -0.485, zt)], sk(0x2f383f), R);
      const Q = person("fellow", { h: 0.58, shirt: 0x7c5cc4, legs: 0x394150, hair: 0x3a2417 }, R); Q.root.position.set(0.33, h0 + 0.035, zt - 0.17); Q.root.rotation.y = -HALF; Q.sit();
      const B = person("passenger", { h: 0.6, shirt: 0xf2b632, legs: 0x2d4a73 }, R);
      const va = arrow("speeds", CYAN, 0.021), vg = arrow("speeds", PINK, 0.021), vp = arrow("speeds", GOLD, 0.019);
      A.anchor("lamp", [0.2, 0.98, 0.42], G); A.anchor("observer", [0.32, 0.3, 0.6], G); A.anchor("coach", [-0.85, h0 + 0.62, zt + 0.02], R); A.anchor("fellow", [0.36, h0 + 0.72, zt - 0.1], R);
      A.anchor("passenger", [0, 0.78, 0.02], B.root); A.anchor("speeds", [0.6, 0.06, 0], va.tip); A.anchor("speeds", [0, 0.1, 0]);
      const X0 = -4.5;
      return (c, V) => {
        const t = c * 3, X = X0 + V.v * t, tr = V.see === "t", x = X * m, w0 = V.w ? (V.w > 0 ? -1.5 : 1.5) * Math.abs(V.w) + V.w * t : -1.06;
        R.position.x = tr ? 0 : x; G.position.x = tr ? -x : 0;
        const z = lerp(zn + 0.1, zt - 0.02, V.open / 100); cutZ.value = cutZ.clip.constant = z; cutZ.clip.normal.set(0, 0, -1);
        W.forEach(g => { g.rotation.z = -V.v * t * m / 0.075; });
        B.root.position.set(w0 * m, h0 + 0.035, V.w ? zt + 0.12 : zt - 0.17); B.root.rotation.y = V.w < 0 ? -HALF : HALF;
        if (V.w) B.walk(V.w * t * 4.2); else B.sit();
        const e = tr ? 0 : V.v, px = R.position.x + w0 * m;
        va.set(R.position.x - 0.4, 0.72, zt, e * 0.3, 0, 0); vg.set(G.position.x + 0.32 + (Math.abs(G.position.x + 0.32) > 1.7 ? -G.position.x - 0.32 : 0), 0.42, 0.6, tr ? -V.v * 0.3 : 0, 0, 0);
        vp.set(px, h0 + 0.6 + (V.w ? 0.1 : -0.02), zt + 0.12, (e + V.w) * 0.3, 0, 0);
      };
    },
    live: {
      en: "Time", hi: "समय", dur: 7, still: 0.6,
      now: c => fix(c * 3) + " s",
      pick: [{ id: "see", en: "Who is watching?", hi: "कौन देख रहा है?", value: "p", opts: [["p", "From platform", "प्लेटफ़ॉर्म से"], ["t", "From train", "रेलगाड़ी से"]] }],
      ctl: [{ id: "v", en: "Train's speed", hi: "रेलगाड़ी की चाल", min: 0, max: 3, step: 0.5, value: 2, show: v => fix(v) + " m/s" },
            { id: "w", en: "Passenger walks in the train", hi: "यात्री गाड़ी में चलता है", min: -1, max: 1, step: 0.5, value: 0, show: v => signed(v) + " m/s" },
            { id: "open", en: "Open the coach", hi: "डिब्बा खोलें", min: 0, max: 100, step: 1, value: 100, show: v => v + " %" }],
      read(c, V) {
        const tr = V.see === "t", p = V.v + V.w, t = c * 3, w0 = V.w ? (V.w > 0 ? -1.5 : 1.5) * Math.abs(V.w) + V.w * t : -1.06, s = tr ? V.w : p;
        return {
          reads: [[signed(p) + " m/s", "Seen from platform", "प्लेटफ़ॉर्म से"], [signed(V.w) + " m/s", "Seen from train", "रेलगाड़ी से"], [signed(-4.5 + V.v * t + w0) + " m", "From the lamp post", "खंभे से स्थिति"]],
          eq: [fix(V.v) + (V.w < 0 ? " − " : " + ") + fix(Math.abs(V.w)) + " = " + fix(p) + " m/s"],
          note: tr ? (V.w ? ["Seen from the train: the passenger is in motion", "रेलगाड़ी से: यात्री गति में है"] : V.v ? ["Seen from the train: the passenger is at rest and the platform moves back", "रेलगाड़ी से: यात्री विराम में है और प्लेटफ़ॉर्म पीछे जाता है"] : ["Everything is at rest", "सब कुछ विराम में है"])
            : s ? ["Seen from the platform: the passenger is in motion", "प्लेटफ़ॉर्म से: यात्री गति में है"] : V.v ? ["Walking back as fast as the train goes forward: at rest for the platform", "गाड़ी जितनी तेज़ी से पीछे चलना: प्लेटफ़ॉर्म के लिए विराम"] : ["Everything is at rest", "सब कुछ विराम में है"]
        };
      }
    }
  };

  /* -------------------- 4.2 distance and displacement --------------------- */
  const WAY = [[-1.75, 0.72], [-1.5, -0.2], [-1.0, -0.85], [-0.45, -0.55], [-0.3, 0.2], [-0.05, 0.86], [0.55, 1.02], [0.98, 0.62], [0.78, 0.02], [0.42, -0.48], [0.72, -1.02], [1.3, -1.0], [1.78, -0.62]];
  let wayLine = null;
  function way() {
    if (wayLine) return wayLine;
    const c = new THREE.CatmullRomCurve3(WAY.map(p => new THREE.Vector3(p[0], 0, p[1]))), n = 400, pts = [], len = [0];
    for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n); pts.push([p.x, p.z]); if (i) len.push(len[i - 1] + Math.hypot(p.x - pts[i - 1][0], p.z - pts[i - 1][1])); }
    const L = len[n], at = s => { let i = 1; while (i < n && len[i] < s) i++; const k = clamp((s - len[i - 1]) / (len[i] - len[i - 1]), 0, 1), a = pts[i - 1], b = pts[i]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), b[0] - a[0], b[1] - a[1]]; };
    return (wayLine = { L, at });
  }
  M.path = {
    label: ["Winding path", "घुमावदार पथ"], half: [2.3, 0.8, 1.5], fit: [2.05, 1.0, 1], home: { front: [-0.12, 0.78] },
    intro: ["A walk along a winding path. The pink trace is the distance, the blue arrow is the displacement.",
            "घुमावदार पथ पर चलना। गुलाबी रेखा दूरी है, नीला तीर विस्थापन।"],
    parts: [P("startflag", { cut: 0 }), P("walker", { cut: 0.35, zoom: 0.8 }), P("route", { cut: 0.62, zoom: 0.95 }), P("straight", { cut: 0.8, zoom: 0.95 }), P("endflag", { cut: 1 })],
    build(A) {
      const { K, box, cyl, put, arrow, trace, person } = shapes(A), W = way(), y0 = -0.35;
      put("", [box(4.4, 0.16, 2.9, 0.05, 0, y0 - 0.08, 0)], sk(0x5f8f49, { amp: 0.5, scale: 9, bump: 0.05, rough: 0.95 }));
      /* road ribbon a little above the grass */
      put("", [K.grid(160, 2, (u, v) => { const p = W.at(W.L * u), l = Math.hypot(p[2], p[3]) || 1, d = (v - 0.5) * 0.21; return [p[0] - p[3] / l * d, y0 + 0.006, p[1] + p[2] / l * d]; }, false)], sk(0xcdb58c, { amp: 0.35, scale: 24, rough: 0.95, edge: 0xcdb58c }), null, false);
      const pond = K.ell(0.34, 0.02, 0.22, 2.2); put("", [K.place(pond, -1.22, y0 + 0.002, 0.95)], sk(0x4fa6c9, { rough: 0.1, sky: 0.5, amp: 0.1 }), null, false);
      const trunk = [], leaf = [], spots = [[-1.95, -0.7], [-1.55, -1.15], [-0.75, 0.75], [-0.62, -1.2], [0.15, -1.1], [0.2, 0.38], [1.45, 0.85], [1.85, 0.4], [1.3, 0.2], [-1.05, 0.05], [1.9, 1.1]];
      spots.forEach(([x, z], i) => { const s = 0.85 + 0.35 * ((i * 0.37) % 1); trunk.push(cyl(0.018 * s, 0.028 * s, 0.2 * s, x, y0 + 0.1 * s, z)); [[0, 0.27, 0, 0.13], [0.08, 0.2, 0.03, 0.09], [-0.07, 0.21, -0.04, 0.095]].forEach(b => leaf.push(K.place(K.ball(b[3] * s, 2), x + b[0] * s, y0 + b[1] * s, z + b[2] * s))); });
      put("", trunk, sk(0x6e4b31, { rough: 0.9 })); put("", leaf, sk(0x3f7a3a, { amp: 0.6, scale: 22, bump: 0.08, rough: 0.9 }));
      const wall = [], roof = []; [[-0.62, 0.2, 0.3], [1.36, -0.36, -0.4]].forEach(([x, z, r]) => { wall.push(K.place(box(0.26, 0.16, 0.2, 0.01, 0, 0.08, 0), x, y0, z, 0, r)); roof.push(K.place(new THREE.ConeGeometry(0.21, 0.13, 4), x, y0 + 0.22, z, 0, r + Math.PI / 4)); });
      put("", wall, sk(0xe9dcc2, { rough: 0.9 })); put("", roof, sk(0xb4533a, { rough: 0.8, amp: 0.25, scale: 20 }));
      const flag = (id, p, color) => {
        put(id, [cyl(0.014, 0.014, 0.62, p[0], y0 + 0.31, p[1]), K.place(K.ball(0.024, 2), p[0], y0 + 0.63, p[1]), cyl(0.07, 0.08, 0.02, p[0], y0 + 0.012, p[1])], sk(0xe8eef2));
        put(id, [K.grid(18, 8, (u, v) => [p[0] + 0.014 + u * 0.3, y0 + 0.4 + v * 0.19, p[1] + 0.03 * Math.sin(u * 7) * u], false)], sk(color, { rough: 0.7, edge: color }));
        A.anchor(id, [p[0], y0 + 0.74, p[1]]);
      };
      flag("startflag", WAY[0], 0x2fae66); flag("endflag", WAY[WAY.length - 1], 0xe5484d);
      const pt = (f, d) => { const p = W.at(W.L * f), l = Math.hypot(p[2], p[3]) || 1; return [p[0] - p[3] / l * d, y0 + 0.035, p[1] + p[2] / l * d]; }, go = [], back = [];
      for (let i = 0; i <= 90; i++) { go.push(pt(i / 90, 0.035)); back.push(pt(1 - i / 90, -0.045)); }
      const t1 = trace("route", PINK, go, 0.02, null, 300), t2 = trace("route", 0xff9a5c, back, 0.02, null, 300);
      const D = arrow("straight", CYAN, 0.024), P1 = person("walker", { h: 0.44, shirt: 0x3d7bd9, legs: 0x2c3444, cap: 0xf2b632 });
      A.anchor("route", [WAY[2][0] - 0.02, y0 + 0.08, WAY[2][1]]); A.anchor("walker", [0, 0.56, 0], P1.root); A.anchor("straight", [-0.35, 0.05, 0], D.g);
      const mid = A.rig(); A.anchor("straight", [0, 0, 0], mid);
      return (c, V) => {
        const two = V.way === "2", s = c * (two ? 2 : 1), out = s <= 1, f = out ? s : 2 - s, p = W.at(W.L * f), d = out ? 1 : -1;
        t1.reveal(s); t2.reveal(s - 1);
        P1.root.position.set(p[0], y0 + 0.01, p[1]); P1.root.rotation.y = Math.atan2(p[2] * d, p[3] * d); P1.walk(s * W.L / 0.075);
        D.set(WAY[0][0], y0 + 0.13, WAY[0][1], p[0] - WAY[0][0], 0, p[1] - WAY[0][1]);
      };
    },
    live: {
      en: "Walk along the path", hi: "पथ पर चलें", dur: 9, still: 0.62,
      now: (c, V) => fix(c * way().L * 10 * (V.way === "2" ? 2 : 1), 0) + " m",
      pick: [{ id: "way", en: "Choose the walk", hi: "रास्ता चुनें", value: "1", opts: [["1", "Go one way", "एक ओर जाना"], ["2", "Go and come back", "जाकर लौटना"]] }],
      read(c, V) {
        const W = way(), two = V.way === "2", s = c * (two ? 2 : 1), p = W.at(W.L * (s <= 1 ? s : 2 - s)), dist = Math.round(s * W.L * 10), disp = Math.round(Math.hypot(p[0] - WAY[0][0], p[1] - WAY[0][1]) * 10);
        return {
          reads: [[dist + " m", "Distance", "दूरी"], [disp + " m", "Displacement (size)", "विस्थापन (परिमाण)"]],
          eq: [disp + " m " + (disp < dist ? "<" : "=") + " " + dist + " m"],
          note: two && c > 0.99 ? ["Back at the start: displacement is zero, distance is not", "प्रारंभ पर वापस: विस्थापन शून्य, दूरी नहीं"] : ["Displacement is never more than the distance", "विस्थापन दूरी से अधिक कभी नहीं"]
        };
      }
    }
  };

  /* --------------------------- 4.3 three runners -------------------------- */
  const RUN = [t => 5 * t, t => 6 * t - 0.5 * t * t, t => t + 0.5 * t * t], WHO = ["lead", "mid", "trail"];
  M.race = {
    label: ["Three runners", "तीन धावक"], half: [2.6, 1, 1.2], fit: [2.35, 1.0, 1], home: { front: [-0.24, 0.98] },
    intro: ["Three runners start together and run for 4 seconds. Look at the gaps between the one-second marks.",
            "तीन धावक साथ शुरू कर 4 सेकंड दौड़ते हैं। एक-एक सेकंड के निशानों के बीच का अंतर देखिए।"],
    parts: [P("watch", { cut: 0, zoom: 0.8 }), P("lead", { cut: 0.75 }), P("gaps", { cut: 1, zoom: 0.95 }), P("mid", { cut: 1 }), P("trail", { cut: 1 })],
    build(A) {
      const { K, box, cyl, put, person, label } = shapes(A), y0 = -0.62, x0 = -2.2, m = 0.225, Z = [0.56, 0.02, -0.52], col = [0xf2b632, 0x35b5d8, 0xe569b4];
      put("", [box(5.2, 0.12, 1.8, 0.03, 0, y0 - 0.06, 0.02)], sk(0xa9482f, { amp: 0.35, scale: 34, bump: 0.03, rough: 0.95 }));
      put("", [box(5.6, 0.05, 2.5, 0.02, 0, y0 - 0.13, -0.05)], sk(0x4f7d42, { amp: 0.5, scale: 12, rough: 0.95 }));
      const paint = [0.84, 0.29, -0.25, -0.8].map(z => box(5.1, 0.004, 0.025, 0, 0, y0 + 0.003, z)); for (let i = 0; i <= 20; i += 5) paint.push(box(0.025, 0.004, 1.62, 0, x0 + i * m, y0 + 0.004, 0.02)); put("", paint, sk(0xf6f1e8, { rough: 0.9 }), null, false);
      for (let i = 0; i <= 20; i += 5) label(i + " m", 0.13, x0 + i * m, y0 - 0.095, 1.03, null, { flat: true });
      const R = Z.map((z, i) => { const p = person(WHO[i], { h: 0.62, shirt: col[i], legs: 0x26324a, shorts: true, skin: [0xb97a53, 0x9b623f, 0xc68b63][i] }); p.root.rotation.y = HALF; p.root.position.set(x0, y0, z); A.anchor(WHO[i], [0, 0.8, 0], p.root); return p; });
      const marks = Z.map((z, i) => [1, 2, 3, 4].map(t => { const g = A.rig(); g.position.set(x0 + RUN[i](t) * m, y0 + 0.012, z); put("gaps", [cyl(0.06, 0.066, 0.02, 0, 0, 0)], sk(col[i], { glow: 0.55, rim: col[i] }), g, false); label(t + " s", 0.095, 0, 0.004, 0.13, g, { flat: true }); return g; }));
      A.anchor("gaps", [0, 0.05, 0], marks[2][3]); A.anchor("gaps", [x0 + 0.4, y0 + 0.05, 0.7]);
      /* stopwatch on a post behind the track; one turn of the hand is 10 s */
      const S = A.rig(); S.position.set(0.55, 0.28, -1.0);
      put("watch", [cyl(0.03, 0.04, 0.62, 0, -0.66, -0.03), cyl(0.44, 0.44, 0.1, 0, 0, 0, 0, HALF, 48), cyl(0.05, 0.05, 0.1, 0, 0.48, 0), cyl(0.075, 0.075, 0.06, 0, 0.54, 0), K.place(cyl(0.035, 0.035, 0.09, 0, 0, 0), 0.32, 0.36, 0, -0.75)], sk(0xb9c4cc, { rough: 0.22, sky: 0.4 }), S);
      put("watch", [cyl(0.395, 0.395, 0.02, 0, 0, 0.045, 0, HALF, 48)], sk(0xf7f8f4, { rough: 0.6 }), S, false);
      const tk = []; for (let i = 0; i < 50; i++) { const a = i / 50 * TAU, l = i % 5 ? 0.025 : 0.055; tk.push(K.place(box(0.008, l, 0.004, 0), Math.sin(a) * (0.375 - l / 2), Math.cos(a) * (0.375 - l / 2), 0.058, -a)); } put("watch", tk, sk(0x1d2a36), S, false);
      for (let i = 0; i < 10; i += 2) label(String(i), 0.12, Math.sin(i / 10 * TAU) * 0.265, Math.cos(i / 10 * TAU) * 0.265, 0.062, S, { color: "#1d2a36" });
      const hand = A.rig(S); hand.position.z = 0.07; put("watch", [box(0.016, 0.38, 0.006, 0, 0, 0.13, 0), cyl(0.026, 0.026, 0.02, 0, 0, 0, 0, HALF)], sk(0xe23b3b), hand, false);
      A.anchor("watch", [0.3, 0.3, 0.08], S);
      return c => {
        const t = c * 4; hand.rotation.z = -t / 10 * TAU;
        R.forEach((p, i) => { const s = RUN[i](t); p.root.position.x = x0 + s * m; if (t < 0.02) p.run(0.4 + i); else p.run(0.4 + i + s * 2.1); marks[i].forEach((g, k) => { g.visible = t >= k + 0.999; }); });
      };
    },
    live: {
      en: "Time", hi: "समय", dur: 8, still: 1,
      now: c => fix(c * 4) + " s",
      read(c, V, sel) {
        const t = c * 4, i = Math.max(0, WHO.indexOf(sel)), s = RUN.map(f => f(t)), N = [["Leading", "अग्रणी"], ["Middle", "मध्य"], ["Trailing", "पिछड़ा"]], avg = x => t < 0.05 ? "\u2014" : fix(x / t) + " m/s";
        return {
          reads: s.map((x, k) => [avg(x), N[k][0] + ": " + fix(x) + " m", N[k][1] + ": " + fix(x) + " m"]),
          eq: t < 0.05 ? ["\u2014"] : [fix(s[i]) + " m ÷ " + fix(t) + " s = " + fix(s[i] / t) + " m/s"],
          note: ["Average speed = total distance ÷ total time (" + N[i][0].toLowerCase() + " runner)", "औसत चाल = कुल दूरी ÷ कुल समय (" + N[i][1] + " धावक)"]
        };
      }
    }
  };

  /* ----------------------------- 4.4 swimmer ------------------------------ */
  M.pool = {
    label: ["Swimmer", "तैराक"], half: [2.6, 1, 1.3], fit: [2.35, 0.95, 1], home: { front: [-0.2, 1.08] },
    intro: ["A 25 m pool, cut open on the near side. The swimmer goes to the far wall and comes back.",
            "25 m का तरणताल, सामने से कटा हुआ। तैराक दूसरी दीवार तक जाकर लौटता है।"],
    parts: [P("lane", { cut: 0, zoom: 0.8 }), P("swimmer", { cut: 0.2 }), P("forward", { cut: 0.35, zoom: 0.8 }), P("backward", { cut: 0.7, zoom: 0.8 }), P("shift", { cut: 1, zoom: 0.95 })],
    build(A) {
      const { K, box, cyl, put, arrow, person, label } = shapes(A), y0 = 0.1, x0 = -1.95, m = 0.156;
      put("", [box(4.9, 0.1, 1.75, 0.01, 0, y0 - 0.85, -0.05), box(0.12, 0.86, 1.75, 0.01, -2.39, y0 - 0.42, -0.05), box(0.12, 0.86, 1.75, 0.01, 2.39, y0 - 0.42, -0.05), box(4.9, 0.86, 0.12, 0.01, 0, y0 - 0.42, -0.87)], sk(0xbfe3ea, { amp: 0.08, rough: 0.4, edge: 0x8ba6af }));
      const tile = []; for (let i = -11; i <= 11; i++) tile.push(box(0.008, 0.003, 1.7, 0, i * 0.2, y0 - 0.797, -0.05), box(0.008, 0.78, 0.003, 0, i * 0.2, y0 - 0.42, -0.807)); for (let i = -4; i <= 4; i++) tile.push(box(4.7, 0.003, 0.008, 0, 0, y0 - 0.797, i * 0.19)); for (let i = 1; i < 4; i++) tile.push(box(4.7, 0.008, 0.003, 0, 0, y0 - i * 0.2, -0.807));
      put("", tile, sk(0x6fb2c2), null, false); put("", [box(4.0, 0.004, 0.09, 0, 0, y0 - 0.795, 0), box(0.09, 0.004, 0.3, 0, -2.0, y0 - 0.795, 0), box(0.09, 0.004, 0.3, 0, 2.0, y0 - 0.795, 0)], sk(0x1c3f73), null, false);
      put("", [box(5.1, 0.08, 0.5, 0.02, 0, y0 + 0.03, -1.12)], sk(0xc9c1b2, { amp: 0.2, scale: 20, rough: 0.9 }));
      put("", [box(0.26, 0.16, 0.3, 0.02, -2.36, y0 + 0.08, 0)], sk(0xe8edf0));
      /* water: a see-through block with a rippled top */
      const top = (x, z) => 0.012 * Math.sin(x * 7 + z * 3) + 0.009 * Math.sin(z * 11 - x * 4);
      const water = put("", [K.grid(90, 30, (u, v) => { const x = lerp(-2.32, 2.32, u), z = lerp(-0.8, 0.8, v); return [x, y0 - 0.05 + top(x, z), z]; }, false)], sk(0x59c6e6, { alpha: 0.5, clear: true, rough: 0.08, sky: 0.55, edge: 0x59c6e6 }), null, false);
      put("", [K.grid(90, 1, (u, v) => { const x = lerp(-2.32, 2.32, u); return [x, lerp(y0 - 0.8, y0 - 0.05 + top(x, 0.8), v), 0.8]; }, false)], sk(0x2f9cc4, { alpha: 0.3, clear: true, rough: 0.1, edge: 0x2f9cc4 }), null, false).renderOrder = 4; water.renderOrder = 3;
      const red = [], white = []; [-0.42, 0.42].forEach(z => { for (let i = 0; i < 44; i++) (Math.floor(i / 3) % 2 ? red : white).push(cyl(0.028, 0.028, 0.092, -2.24 + i * 0.104, y0 - 0.035, z, HALF, 0, 10)); });
      put("lane", red, sk(0xe2453f, { rough: 0.35 })); put("lane", white, sk(0xf4f4f0, { rough: 0.35 }));
      for (let i = 0; i <= 25; i += 5) { put("", [box(0.02, 0.006, 0.12, 0, x0 + i * m, y0 + 0.073, -0.95)], sk(0x22303c), null, false); label(i + " m", 0.13, x0 + i * m, y0 + 0.076, -1.2, null, { flat: true, color: "#1c2a36" }); }
      const S = A.rig(), B = person("swimmer", { h: 0.8, shirt: 0, legs: 0x1f3f8f, bare: true, cap: 0xf2b632 }, S); B.root.rotation.set(HALF, 0, -HALF); B.root.position.set(-0.4, -0.02, 0);
      const foam = put("", [[0.42, 0.02, 0.09], [0.36, 0, -0.1], [-0.42, 0.02, 0.05], [-0.47, 0.01, -0.05], [-0.38, 0.03, 0]].map(p => K.place(K.ball(0.035, 1), p[0], p[1], p[2])), sk(0xffffff, { alpha: 0.75, rough: 0.9 }), S, false); foam.renderOrder = 4;
      const f = arrow("forward", CYAN, 0.028), b = arrow("backward", PINK, 0.028), d = arrow("shift", GOLD, 0.026);
      const L = A.rig(); A.anchor("lane", [1.55, y0 + 0.02, 0.42], L); A.anchor("swimmer", [0.12, 0.16, 0], S); A.anchor("forward", [0.35, 0.09, 0], f.g); A.anchor("backward", [0.35, 0.09, 0], b.g); A.anchor("shift", [x0, y0 + 0.17, -0.93]);
      return (c, V) => {
        const s = c * 50, out = s <= 25, x = x0 + (out ? s : 50 - s) * m, turn = clamp((s - 24.4) / 1.2, 0, 1);
        S.position.set(x, y0 - 0.03, 0); S.rotation.y = turn * Math.PI; B.swim(s * 0.62 * TAU);
        f.set(x - 0.35, y0 + 0.52, 0, out ? 0.7 * V.v ** 0.5 : 0, 0, 0); b.set(x + 0.35, y0 + 0.52, 0, out ? 0 : -0.7 * V.v ** 0.5, 0, 0); d.set(x0, y0 + 0.1, -0.93, x - x0, 0, 0);
      };
    },
    live: {
      en: "Time", hi: "समय", dur: 11, still: 0.3,
      now: (c, V) => fix(c * 50 / V.v, 0) + " s",
      ctl: [{ id: "v", en: "Swimming speed", hi: "तैरने की चाल", min: 0.5, max: 2, step: 0.5, value: 1, show: v => fix(v) + " m/s" }],
      read(c, V) {
        const s = c * 50, t = s / V.v, D = s <= 25 ? s : 50 - s, ok = t > 0.5;
        return {
          reads: [[fix(s, 0) + " m", "Distance", "दूरी"], [signed(D, 0) + " m", "Displacement", "विस्थापन"], [ok ? fix(s / t, 1) + " m/s" : "\u2014", "Average speed", "औसत चाल"], [ok ? signed(D / t, 2) + " m/s" : "\u2014", "Average velocity", "औसत वेग"]],
          eq: ok ? [fix(D, 0) + " m ÷ " + fix(t, 0) + " s = " + fix(D / t, 2) + " m/s"] : ["\u2014"],
          note: c > 0.995 ? ["Back at the start: average velocity is zero", "प्रारंभ पर वापस: औसत वेग शून्य"] : s <= 25 ? ["Going out: velocity is positive", "जाते समय: वेग धनात्मक"] : ["Coming back: velocity is negative, the average velocity falls", "लौटते समय: वेग ऋणात्मक, औसत वेग घटता है"]
        };
      }
    }
  };

  /* --------------------------- 4.5 falling ball --------------------------- */
  M.fall = {
    label: ["Falling ball", "गिरती गेंद"], half: [1.6, 1.35, 1], fit: [1.35, 1.34, 1], home: { front: [-0.35, 1.34] },
    intro: ["A ball is let go from a height of 44.1 m and falls for 3 seconds. Air is ignored.",
            "गेंद 44.1 m की ऊँचाई से छोड़ी जाती है और 3 सेकंड गिरती है। वायु का प्रभाव छोड़ दिया गया है।"],
    parts: [P("drop", { cut: 0 }), P("rising", { cut: 0.68, zoom: 0.75 }), P("longest", { cut: 1, zoom: 0.8 }), P("pull", { cut: 0.6, zoom: 0.75 })],
    build(A) {
      const { K, box, cyl, put, arrow, label } = shapes(A), top = 1.12, m = 2.24 / 44.1, bx = 0.12, Y = t => top - 4.9 * t * t * m;
      put("", [box(3.0, 0.1, 1.6, 0.03, 0, top - 45.9 * m - 0.05, 0)], sk(0x7f8b86, { amp: 0.35, scale: 14, rough: 0.95 }));
      /* building: 14 floors with windows, and a small deck at the top */
      put("", [box(0.86, 2.36, 0.7, 0.015, -0.78, -0.04, -0.28), box(0.94, 0.06, 0.78, 0.01, -0.78, 1.15, -0.28), box(0.62, 0.035, 0.26, 0.008, -0.18, 1.155, -0.02)], sk(0xc98d68, { amp: 0.25, scale: 22, rough: 0.9 }));
      const win = [], sill = []; for (let f = 0; f < 13; f++) for (let k = 0; k < 4; k++) { win.push(box(0.11, 0.1, 0.012, 0, -1.09 + k * 0.205, 1.0 - f * 0.166, 0.075)); sill.push(box(0.13, 0.012, 0.03, 0, -1.09 + k * 0.205, 0.944 - f * 0.166, 0.08)); }
      put("", win, sk(0x27425a, { rough: 0.12, sky: 0.45 }), null, false); put("", sill, sk(0xefe3d2), null, false);
      put("", [cyl(0.008, 0.008, 0.16, -0.4, 1.25, 0.1), cyl(0.008, 0.008, 0.16, 0.1, 1.25, 0.1), cyl(0.008, 0.008, 0.5, -0.15, 1.32, 0.1, HALF)], sk(0xdfe6ea));
      /* metre scale beside the fall */
      const tick = [box(0.02, 45 * m, 0.02, 0, 0.92, top - 22.5 * m, 0)]; for (let d = 0; d <= 45; d += 5) tick.push(box(d % 10 ? 0.06 : 0.12, 0.012, 0.02, 0, 0.92 + (d % 10 ? 0.03 : 0.06), top - d * m, 0)); put("", tick, sk(0xdce7ee), null, false);
      for (let d = 0; d <= 40; d += 10) label(d + " m", 0.12, 1.2, top - d * m, 0);
      const r = 0.085, S = sk(0xe0483e, { rough: 0.25, sky: 0.3 }), G = [0, 1, 2, 3].map(t => { const g = A.rig(), a = t ? arrow(t === 3 ? "longest" : "rising", CYAN, 0.02, g) : null; put(t ? t === 3 ? "longest" : "rising" : "drop", [K.ball(r, 3)], t ? sk(0xf08a80, { alpha: 0.5, rough: 0.3 }) : sk(0xf08a80, { alpha: 0.55, rough: 0.3 }), g, false); g.position.set(bx, Y(t), 0); if (a) { a.set(0.17, 9.8 * t * 0.0275, 0, 0, -9.8 * t * 0.0275, 0); label(t + " s", 0.12, -0.2, 0, 0.06, g); } return g; });
      const B = A.rig(), now = arrow("rising", GOLD, 0.02, B), g = arrow("pull", PINK, 0.022, B); put("rising", [K.ball(r, 3)], S, B); label("a", 0.13, 0.5, -0.02, 0.02, B, { color: "#ff9bd6" });
      A.anchor("drop", [bx - 0.14, top + 0.02, 0.05]); A.anchor("rising", [0.27, 0.12, 0.02], G[2]); A.anchor("rising", [0, 0, 0.1], B); A.anchor("longest", [0.27, 0.35, 0.02], G[3]); A.anchor("pull", [0.4, 0.27, 0.02], B);
      return c => { const t = c * 3, v = 9.8 * t * 0.0275; G.forEach((x, i) => { x.visible = !i || t > i - 0.001; }); B.position.set(bx, Y(t), 0); const near = G.some((x, i) => i && Math.abs(t - i) < 0.001); now.set(0.17, v, 0, 0, near ? 0 : -v, 0); g.set(0.4, 0.24, 0, 0, -0.48, 0); };
    },
    live: {
      en: "Time", hi: "समय", dur: 6, still: 2 / 3,
      now: c => fix(c * 3) + " s",
      read(c) {
        const t = c * 3, v = 9.8 * t;
        return {
          reads: [[fix(v) + " m/s", "Velocity (down)", "वेग (नीचे)"], [fix(4.9 * t * t) + " m", "Distance fallen", "गिरी दूरी"], ["9.8 m/s²", "Acceleration (down)", "त्वरण (नीचे)"]],
          eq: ["v = 9.8 × " + fix(t) + " = " + fix(v) + " m/s"],
          note: ["Every second the velocity gains another 9.8 m/s", "हर सेकंड वेग में 9.8 m/s और जुड़ता है"]
        };
      }
    }
  };

  /* -------------------------------- 4.5 bus ------------------------------- */
  const BUS = { up: { u: 10, a: 0.5, T: 10, m: 0.029, step: 2, tick: 25 }, stop: { u: 15, a: -3, T: 5, m: 0.095, step: 1, tick: 10 } };
  M.bus = {
    label: ["Bus", "बस"], half: [2.6, 0.9, 1], fit: [2.4, 0.85, 1], home: { front: [-0.22, 1.14] },
    intro: ["The chapter's bus on a straight road. Forward, to the right, is positive.",
            "सीधी सड़क पर अध्याय वाली बस। आगे, यानी दाईं ओर, धनात्मक है।"],
    parts: [P("bus", { cut: 0, set: { go: "up" }, zoom: 0.75 }), P("busv", { cut: 0.6, zoom: 0.75 }), P("busgap", { cut: 1, zoom: 0.95 }), P("busa", { cut: 0.55, set: { go: "stop" }, zoom: 0.75 })],
    build(A) {
      const { K, box, cyl, put, arrow, label } = shapes(A), y0 = -0.5, x0 = -1.85;
      put("", [box(5.2, 0.1, 1.9, 0.03, 0, y0 - 0.07, 0)], sk(0x5b8a49, { amp: 0.5, scale: 10, rough: 0.95 }));
      put("", [box(5.2, 0.03, 0.95, 0.008, 0, y0 - 0.01, 0.08)], sk(0x3a4046, { amp: 0.4, scale: 40, rough: 0.95 }));
      const dash = []; for (let i = -8; i <= 8; i++) dash.push(box(0.16, 0.004, 0.025, 0, i * 0.3, y0 + 0.007, 0.08)); dash.push(box(5.2, 0.004, 0.02, 0, 0, y0 + 0.007, 0.51), box(5.2, 0.004, 0.02, 0, 0, y0 + 0.007, -0.35)); put("", dash, sk(0xf3efe2), null, false);
      const trunk = [], leaf = []; [-2.2, -1.3, -0.35, 0.7, 1.5, 2.25].forEach((x, i) => { const s = 1 + 0.25 * ((i * 0.6) % 1); trunk.push(cyl(0.02, 0.03, 0.26 * s, x, y0 + 0.1 * s, -0.68)); leaf.push(K.place(K.ball(0.15 * s, 2), x, y0 + 0.34 * s, -0.68), K.place(K.ball(0.1 * s, 2), x + 0.11, y0 + 0.26 * s, -0.66)); });
      put("", trunk, sk(0x6e4b31, { rough: 0.9 })); put("", leaf, sk(0x3f7a3a, { amp: 0.6, scale: 18, bump: 0.08, rough: 0.9 }));
      /* one set of distance marks and position discs for each case */
      const sets = {};
      Object.keys(BUS).forEach(k => {
        const Q = BUS[k], g = A.rig(), end = Q.u * Q.T + Q.a * Q.T * Q.T / 2, tk = [], ds = []; sets[k] = { g, ds };
        for (let d = 0; d <= end + 0.1; d += Q.tick) { tk.push(box(0.016, 0.005, 0.16, 0, x0 + d * Q.m, y0 + 0.008, 0.6)); label(d + " m", 0.13, x0 + d * Q.m, y0 + 0.01, 0.76, g, { flat: true }); }
        put("", tk, sk(0xffffff), g, false);
        for (let t = Q.step; t <= Q.T; t += Q.step) { const r = A.rig(g); r.position.set(x0 + (Q.u * t + Q.a * t * t / 2) * Q.m, y0 + 0.018, 0.4); put("busgap", [cyl(0.045, 0.05, 0.02, 0, 0, 0)], sk(GOLD, { glow: 0.55, rim: GOLD }), r, false); r.userData.t = t; ds.push(r); }
        A.anchor("busgap", [0, 0.05, 0], ds[1]);
      });
      /* bus: its front bumper is the point that is measured */
      const B = A.rig(), zc = 0.08, bx = -0.52, by = y0 + 0.31;
      put("bus", [box(1.04, 0.42, 0.36, 0.05, bx, by, zc)], sk(0xe04c36, { rough: 0.3, sky: 0.25 }), B);
      put("bus", [box(1.0, 0.03, 0.34, 0.012, bx, by + 0.215, zc), box(1.045, 0.045, 0.365, 0.02, bx, by - 0.08, zc)], sk(0xf5efe0, { rough: 0.4 }), B);
      const win = [-1, 1].map(s => Array.from({ length: 6 }, (_, i) => box(0.125, 0.135, 0.01, 0.004, bx - 0.4 + i * 0.148, by + 0.07, zc + s * 0.18))).flat(); win.push(box(0.01, 0.2, 0.3, 0.004, 0, by + 0.06, zc), box(0.01, 0.12, 0.26, 0.004, bx * 2, by + 0.08, zc));
      put("bus", win, sk(0x16293a, { rough: 0.08, sky: 0.5 }), B, false);
      put("bus", [box(0.01, 0.045, 0.22, 0.004, 0.003, by + 0.185, zc)], sk(0xffc94d, { glow: 0.7 }), B, false);
      put("bus", [box(0.012, 0.045, 0.06, 0.004, 0.002, by - 0.13, zc - 0.12), box(0.012, 0.045, 0.06, 0.004, 0.002, by - 0.13, zc + 0.12)], sk(0xfff3c4, { glow: 0.8 }), B, false);
      const stop = put("bus", [box(0.014, 0.06, 0.07, 0.004, bx * 2 - 0.004, by - 0.11, zc - 0.12), box(0.014, 0.06, 0.07, 0.004, bx * 2 - 0.004, by - 0.11, zc + 0.12), box(0.014, 0.022, 0.2, 0.004, bx * 2 - 0.004, by + 0.17, zc)], sk(0xc81e1e, { glow: 0.1 }), B, false);
      const W = []; [-0.22, -0.8].forEach(x => [-1, 1].forEach(s => { const w = A.rig(B); w.position.set(x, y0 + 0.09, zc + s * 0.165); put("bus", [cyl(0.088, 0.088, 0.06, 0, 0, 0, 0, HALF, 28)], sk(0x15181b, { rough: 0.9 }), w); put("bus", [cyl(0.05, 0.05, 0.066, 0, 0, 0, 0, HALF, 20)], sk(0xc3ccd2, { rough: 0.25 }), w, false); put("bus", Array.from({ length: 5 }, (_, i) => cyl(0.009, 0.009, 0.07, Math.cos(i * TAU / 5) * 0.03, Math.sin(i * TAU / 5) * 0.03, 0, 0, HALF, 8)), sk(0x39424a), w, false); W.push(w); }));
      const v = arrow("busv", CYAN, 0.026), a = arrow("busa", PINK, 0.026); const lv = label("v", 0.14, 0, 0, 0, null, { color: "#8fe0fa" }), la = label("a", 0.14, 0, 0, 0, null, { color: "#ff9bd6" });
      A.anchor("bus", [bx + 0.05, by + 0.02, zc + 0.19], B); A.anchor("busv", [0.3, 0.09, 0], v.g); A.anchor("busa", [0.3, 0.09, 0], a.g);
      return (c, V) => {
        const Q = BUS[V.go], t = c * Q.T, s = Q.u * t + Q.a * t * t / 2, x = x0 + s * Q.m, u = Q.u + Q.a * t;
        Object.keys(sets).forEach(k => { sets[k].g.visible = k === V.go; sets[k].ds.forEach(d => { d.visible = t >= d.userData.t - 0.001; }); });
        B.position.x = x; W.forEach(w => { w.rotation.z = -s * Q.m / 0.088; }); stop.material.emissiveIntensity = Q.a < 0 ? 1.6 : 0.1;
        v.set(x - 0.75, by + 0.36, zc, u * 0.055, 0, 0); a.set(x - 0.5 - Math.sign(Q.a) * 0.22, by + 0.58, zc, c > 0.999 && Q.a < 0 ? 0 : Math.sign(Q.a) * 0.44, 0, 0);
        lv.position.set(x - 0.84, by + 0.36, zc); la.position.set(x - 0.84, by + 0.58, zc); la.visible = a.g.visible; lv.visible = v.g.visible;
      };
    },
    live: {
      en: "Time", hi: "समय", dur: 7, still: 0.6,
      now: (c, V) => fix(c * BUS[V.go].T) + " s",
      pick: [{ id: "go", en: "What does the bus do?", hi: "बस क्या करती है?", value: "up", opts: [["up", "Speeds up", "तेज़ होती है"], ["stop", "Brakes", "ब्रेक लगाती है"]] }],
      read(c, V) {
        const Q = BUS[V.go], t = c * Q.T, v = Q.u + Q.a * t, s = Q.u * t + Q.a * t * t / 2, end = Q.u + Q.a * Q.T;
        return {
          reads: [[fix(v) + " m/s", "Velocity = " + fix(v * 3.6, 0) + " km/h", "वेग = " + fix(v * 3.6, 0) + " km/h"], [signed(Q.a) + " m/s²", "Acceleration", "त्वरण"], [fix(s) + " m", "Distance", "दूरी"]],
          eq: ["a = (" + end + " − " + Q.u + ") ÷ " + Q.T + " = " + signed(Q.a) + " m/s²"],
          note: Q.a > 0 ? ["Acceleration along the velocity: speed increases", "त्वरण वेग की ओर: चाल बढ़ती है"] : ["Acceleration opposite to the velocity: speed decreases", "त्वरण वेग के विपरीत: चाल घटती है"]
        };
      }
    }
  };

  /* ------------------ 4.6 and 4.7: toy car under a graph ------------------ */
  /* small red car with a pointer over it; drive(s) puts it s metres from x0 */
  function toyCar(A, H, part, y0, z, x0, m) {
    const { box, cyl, put, K } = H, C = A.rig(), W = [], red = sk(0xe6524a, { rough: 0.3, sky: 0.25 });
    put(part, [box(0.44, 0.11, 0.24, 0.03, 0, y0 + 0.13, z), box(0.4, 0.05, 0.2, 0.02, 0, y0 + 0.08, z), box(0.19, 0.02, 0.17, 0.008, -0.02, y0 + 0.297, z)], red, C);
    put(part, [box(0.23, 0.12, 0.2, 0.035, -0.02, y0 + 0.23, z)], sk(0x9fd8ee, { rough: 0.1, sky: 0.4 }), C);
    put(part, [box(0.012, 0.035, 0.05, 0.004, 0.22, y0 + 0.14, z - 0.07), box(0.012, 0.035, 0.05, 0.004, 0.22, y0 + 0.14, z + 0.07)], sk(0xfff0b8, { glow: 0.8 }), C, false);
    [-0.13, 0.13].forEach(x => [z - 0.11, z + 0.11].forEach(q => { const w = A.rig(C); w.position.set(x, y0 + 0.062, q); put(part, [cyl(0.062, 0.062, 0.045, 0, 0, 0, 0, HALF, 24)], sk(0x24282c, { rough: 0.9 }), w); put(part, [box(0.07, 0.016, 0.05, 0, 0, 0, 0), box(0.016, 0.07, 0.05, 0, 0, 0, 0)], sk(0xc9d1d7), w, false); W.push(w); }));
    put(part, [K.place(new THREE.ConeGeometry(0.05, 0.1, 4), 0, y0 + 0.4, z, 0, 0, Math.PI)], sk(GOLD, { glow: 0.7 }), C, false);
    A.anchor(part, [0, y0 + 0.24, z + 0.13], C);
    return s => { C.position.x = x0 + s * m; W.forEach(w => { w.rotation.z = -s * m / 0.062; }); };
  }
  /* graph board, axes and numbers; returns plotting helpers */
  function board(A, H, o) {
    const { box, cyl, put, label } = H, gx = -1.75, gy = -0.5, gw = 3.5, gh = 1.56, z = -0.3;
    const X = t => gx + t / 10 * gw, Y = v => gy + v / o.max * gh;
    put("", [box(4.5, 2.36, 0.07, 0.03, 0.02, 0.25, z - 0.1)], sk(0x0f2233, { rough: 0.3, amp: 0.02, sky: 0.08, edge: 0x35566e }));
    put("", [box(4.62, 0.05, 0.1, 0.02, 0.02, 1.44, z - 0.1), box(4.62, 0.05, 0.1, 0.02, 0.02, -0.94, z - 0.1), box(0.05, 2.42, 0.1, 0.02, -2.28, 0.25, z - 0.1), box(0.05, 2.42, 0.1, 0.02, 2.32, 0.25, z - 0.1)], sk(0x8fa3b0, { rough: 0.3 }));
    const grid = []; for (let t = 0; t <= 10; t++) grid.push(box(0.006, gh, 0.004, 0, X(t), gy + gh / 2, z - 0.06)); for (let v = 0; v <= o.max; v += o.step / 2) grid.push(box(gw, 0.006, 0.004, 0, gx + gw / 2, Y(v), z - 0.06)); put("", grid, sk(0x2f536b), null, false);
    const ax = sk(0xeaf4fb, { glow: 0.25 });
    put("timeaxis", [cyl(0.014, 0.014, gw + 0.22, gx + gw / 2 + 0.11, gy, z, HALF, 0, 12), H.K.place(new THREE.ConeGeometry(0.04, 0.12, 16), gx + gw + 0.26, gy, z, -HALF)], ax, null, false);
    put(o.axis, [cyl(0.014, 0.014, gh + 0.14, gx, gy + gh / 2 + 0.07, z, 0, 0, 12), H.K.place(new THREE.ConeGeometry(0.04, 0.12, 16), gx, gy + gh + 0.18, z)], ax, null, false);
    for (let t = 2; t <= 10; t += 2) label(String(t), 0.14, X(t), gy - 0.13, z); for (let v = o.step; v <= o.max; v += o.step) label(String(v), 0.14, gx - 0.19, Y(v), z);
    label("0", 0.14, gx - 0.13, gy - 0.12, z); label("t (s)", 0.16, gx + gw + 0.1, gy - 0.31, z, null, { color: "#ffdf8f" }); label(o.name, 0.16, gx + 0.34, gy + gh + 0.17, z, null, { color: "#ffdf8f" });
    A.anchor("timeaxis", [X(6.4), gy, z + 0.03]); A.anchor(o.axis, [gx, Y(o.max * 0.88), z + 0.03]);
    /* track with the toy car */
    const y0 = -1.18, x0 = -2.0, m = 4 / o.len;
    put("", [box(4.7, 0.09, 0.62, 0.02, 0, y0 - 0.045, 0.42)], sk(0x7d8894, { amp: 0.15, scale: 16, rough: 0.7 }));
    const tk = []; for (let i = 0; i <= 4; i++) { tk.push(box(0.022, 0.005, 0.62, 0, x0 + i, y0 + 0.003, 0.42)); label(trim(o.len / 4 * i) + " m", 0.13, x0 + i, y0 - 0.045, 0.745); } put("", tk, sk(0xf2f5f7), null, false);
    const drive = toyCar(A, H, "car", y0, 0.42, x0, m);
    const dot = A.rig(); put("", [H.K.ball(0.052, 3)], sk(GOLD, { glow: 0.8, rim: GOLD }), dot, false);
    return { X, Y, z, dot, drive, gx, gy };
  }
  const XT = { rest: () => 10, steady: (t, v) => v * t, faster: (t, v) => v * t * t / 10 };
  M.xt = {
    label: ["Position–time graph", "स्थिति–समय आलेख"], half: [2.4, 1.45, 1], fit: [2.3, 1.32, 1], home: { front: [-0.1, 1.36], top: [-0.1, 0.85] },
    intro: ["The car moves on the track and the graph is drawn at the same moment. Choose a motion and compare the lines.",
            "कार पटरी पर चलती है और उसी क्षण आलेख बनता है। गति चुनें और रेखाओं की तुलना करें।"],
    parts: [P("car", { cut: 0.3 }), P("timeaxis", { cut: 0.4 }), P("posaxis", { cut: 0.5 }), P("line", { cut: 0.6, set: { go: "steady" } }), P("slope", { cut: 0.8, set: { go: "steady" } }), P("curve", { cut: 0.9, set: { go: "faster" } })],
    build(A) {
      const H = shapes(A), { K, put, bar, label } = H, G = board(A, H, { max: 40, step: 10, len: 40, axis: "posaxis", name: "x (m)" });
      const names = { rest: "line", steady: "line", faster: "curve" }, L = {}, mark = {}; let was = "";
      Object.keys(XT).forEach(k => { const col = k === "faster" ? PINK : k === "steady" ? CYAN : LIME; L[k] = ["", ""].map((_, i) => put(names[k], [K.ball(0.01, 1)], sk(col, i ? { alpha: 0.28, clear: true } : { glow: 0.65, rim: col }), null, false)); mark[k] = A.rig(); });
      const dt = bar("slope", GOLD, 0.012), dx = bar("slope", GOLD, 0.012), drop = bar("", 0x9fb6c5, 0.006), side = bar("", 0x9fb6c5, 0.006), l1 = label("Δt", 0.13, 0, 0, 0, null, { color: "#ffd98a" }), l2 = label("Δx", 0.13, 0, 0, 0, null, { color: "#ffd98a" });
      const S = A.rig(); A.anchor("slope", [0.12, -0.1, 0.02], S); A.anchor("line", [0, 0.06, 0.02], mark.steady); A.anchor("curve", [0, 0.06, 0.02], mark.faster); A.anchor("line", [0, 0.06, 0.02], mark.rest);
      return (c, V) => {
        const t = c * 10, f = q => XT[V.go](q, V.v), key = String(V.v), n = 120;
        if (key !== was) { was = key; Object.keys(XT).forEach(k => { const pts = []; for (let i = 0; i <= 40; i++) pts.push([G.X(i / 4), G.Y(XT[k](i / 4, V.v)), G.z]); L[k].forEach((m, i) => A.reshape(m, [{ g: K.tube(pts, i ? 0.012 : 0.022, n, false, 8) }])); }); }
        Object.keys(XT).forEach(k => { const on = k === V.go, d = Math.round(c * n); L[k][0].visible = on && d > 0; L[k][0].geometry.setDrawRange(0, d * 48); L[k][1].visible = on || (k !== "rest" && V.go !== "rest"); mark[k].visible = on; mark[k].position.set(G.X(t * 0.55), G.Y(f(t * 0.55)), G.z); });
        const x = f(t), a = Math.max(0, t - 2), y1 = G.Y(f(a)), show = t > 0.4;
        G.dot.position.set(G.X(t), G.Y(x), G.z + 0.01); drop(G.X(t), G.gy, G.z - 0.01, G.X(t), G.Y(x), G.z - 0.01); side(G.gx, G.Y(x), G.z - 0.01, G.X(t), G.Y(x), G.z - 0.01);
        if (show) { dt(G.X(a), y1, G.z + 0.03, G.X(t), y1, G.z + 0.03); dx(G.X(t), y1, G.z + 0.03, G.X(t), G.Y(x), G.z + 0.03); } else { dt(0, 0, 0, 0, 0, 0); dx(0, 0, 0, 0, 0, 0); }
        l1.visible = show; l2.visible = show && x - f(a) > 1; l1.position.set((G.X(a) + G.X(t)) / 2, y1 - 0.1, G.z + 0.04); l2.position.set(G.X(t) + 0.15, (y1 + G.Y(x)) / 2, G.z + 0.04);
        S.visible = show; S.position.set(G.X(t), y1, G.z); G.drive(x);
      };
    },
    live: {
      en: "Time", hi: "समय", dur: 8, still: 0.8,
      now: c => fix(c * 10) + " s",
      pick: [{ id: "go", en: "How does the car move?", hi: "कार कैसे चलती है?", value: "steady", opts: [["rest", "At rest", "विराम"], ["steady", "Steady", "एकसमान"], ["faster", "Speeds up", "तेज़ होती"]] }],
      ctl: [{ id: "v", en: "Average speed over 10 s", hi: "10 s की औसत चाल", min: 1, max: 4, step: 0.5, value: 4, show: (v, V) => V.go === "rest" ? "0 m/s" : fix(v) + " m/s", off: V => V.go === "rest" }],
      read(c, V) {
        const t = c * 10, f = q => XT[V.go](q, V.v), a = Math.max(0, t - 2), d = f(t) - f(a), q = t - a;
        return {
          reads: [[fix(f(t)) + " m", "Position x", "स्थिति x"], [q > 0.3 ? fix(d / q) + " m/s" : "\u2014", "Slope = speed (last 2 s)", "ढाल = चाल (पिछले 2 s)"]],
          eq: q > 0.3 ? ["Δx ÷ Δt = " + fix(d) + " ÷ " + fix(q) + " = " + fix(d / q) + " m/s"] : ["Δx ÷ Δt"],
          note: V.go === "rest" ? ["Flat line: position does not change, the car is at rest", "क्षैतिज रेखा: स्थिति नहीं बदलती, कार विराम में है"] : V.go === "steady" ? ["Straight line: the slope is the same everywhere", "सीधी रेखा: ढाल हर जगह समान"] : ["Curved line: the slope keeps growing", "मुड़ी रेखा: ढाल बढ़ती जाती है"]
        };
      }
    }
  };
  M.vt = {
    label: ["Velocity–time graph", "वेग–समय आलेख"], half: [2.4, 1.45, 1], fit: [2.3, 1.32, 1], home: { front: [-0.1, 1.36], top: [-0.1, 0.85] },
    intro: ["The shaded area under the line always equals the distance the car has moved on the track.",
            "रेखा के नीचे का छायांकित क्षेत्रफल हमेशा पटरी पर कार की तय दूरी के बराबर है।"],
    parts: [P("velaxis", { cut: 0.3 }), P("timeaxis", { cut: 0.4 }), P("vline", { cut: 0.6 }), P("gradient", { cut: 0.8, set: { go: "up", u: 5, v: 10 } }), P("area", { cut: 1, set: { go: "up", u: 5, v: 10 }, zoom: 0.8 }), P("car", { cut: 1 })],
    build(A) {
      const H = shapes(A), { K, put, bar, label } = H, G = board(A, H, { max: 12, step: 4, len: 100, axis: "velaxis", name: "v (m/s)" });
      const line = bar("vline", CYAN, 0.022), faint = bar("vline", 0x3f8ba6, 0.01, null, { glow: 0.2 }), dt = bar("gradient", GOLD, 0.012), dv = bar("gradient", GOLD, 0.012), drop = bar("", 0x9fb6c5, 0.006);
      const l1 = label("Δt", 0.13, 0, 0, 0, null, { color: "#ffd98a" }), l2 = label("Δv", 0.13, 0, 0, 0, null, { color: "#ffd98a" });
      const slab = (x1, h0, h1) => { const g = new THREE.BufferGeometry(), a = G.gx + 0.015, b = Math.max(a + 0.002, x1), y = G.gy + 0.015, p = [], q = [], z0 = G.z - 0.045, z1 = G.z - 0.012; const quad = (A1, B1, C1, D1, n) => { [A1, B1, C1, A1, C1, D1].forEach(k => { p.push(...k); q.push(...n); }); }; const h = Math.max(y + 0.002, h0), k = Math.max(y + 0.002, h1); quad([a, y, z1], [b, y, z1], [b, k, z1], [a, h, z1], [0, 0, 1]); quad([a, h, z1], [b, k, z1], [b, k, z0], [a, h, z0], [0, 1, 0]); quad([b, y, z1], [b, y, z0], [b, k, z0], [b, k, z1], [1, 0, 0]); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(q, 3)); return g; };
      const area = put("area", [slab(0, 0.2, 0.2)], sk(VIOLET, { alpha: 0.72, glow: 0.25, edge: VIOLET, amp: 0 }), null, false);
      const S = A.rig(), R = A.rig(), N = A.rig(); A.anchor("gradient", [0.02, 0, 0.03], S); A.anchor("area", [0, 0, 0.03], R); A.anchor("vline", [0, 0.06, 0.03], N);
      return (c, V) => {
        const t = c * 10, v = V.u + (V.v - V.u) * c, y0 = G.Y(V.u), y = G.Y(v), x = G.X(t), z = G.z + 0.03, rise = Math.abs(v - V.u) > 0.4;
        faint(G.gx, y0, G.z, G.X(10), G.Y(V.v), G.z); line(G.gx, y0, G.z, x, y, G.z); G.dot.position.set(x, y, G.z + 0.01); drop(x, G.gy, G.z, x, y, G.z);
        A.reshape(area, [{ g: slab(x, y0, y) }]); area.visible = t > 0.05;
        dt(G.gx, y0, z, rise ? x : G.gx, y0, z); dv(x, y0, z, x, rise ? y : y0, z); l1.visible = l2.visible = rise && t > 1.5; l1.position.set((G.gx + x) / 2, y0 + (v > V.u ? -0.1 : 0.11), z + 0.02); l2.position.set(x + 0.15, (y0 + y) / 2, z + 0.02);
        S.visible = rise; S.position.set(lerp(G.gx, x, 0.8), y0, G.z); R.visible = t > 0.8; R.position.set(lerp(G.gx, x, 0.5), G.gy + (Math.min(y0, y) - G.gy) * 0.45 + 0.05, G.z); N.position.set(G.X(t * 0.35), G.Y(V.u + (V.v - V.u) * c * 0.35), G.z);
        G.drive((V.u + v) / 2 * t);
      };
    },
    live: {
      en: "Time", hi: "समय", dur: 8, still: 1,
      now: c => fix(c * 10) + " s",
      pick: [{ id: "go", en: "Shape of the line", hi: "रेखा का आकार", value: "up", opts: [["up", "Rising", "चढ़ती", { u: 5, v: 10 }], ["flat", "Flat", "क्षैतिज", { u: 10, v: 10 }], ["down", "Falling", "गिरती", { u: 10, v: 0 }]] }],
      ctl: [{ id: "u", en: "Velocity at the start, u", hi: "आरंभ में वेग u", min: 0, max: 10, step: 1, value: 5, show: v => v + " m/s", free: V => { V.go = V.v > V.u ? "up" : V.v < V.u ? "down" : "flat"; } },
            { id: "v", en: "Velocity after 10 s, v", hi: "10 s बाद वेग v", min: 0, max: 10, step: 1, value: 10, show: v => v + " m/s", free: V => { V.go = V.v > V.u ? "up" : V.v < V.u ? "down" : "flat"; } }],
      read(c, V) {
        const t = c * 10, a = (V.v - V.u) / 10, v = V.u + a * t, s = (V.u + v) / 2 * t;
        return {
          reads: [[fix(v) + " m/s", "Velocity now", "अभी वेग"], [signed(a, 1) + " m/s²", "Slope = acceleration", "ढाल = त्वरण"], [fix(s) + " m", "Area = displacement", "क्षेत्रफल = विस्थापन"]],
          eq: ["½ × (" + V.u + " + " + fix(v) + ") × " + fix(t) + " = " + fix(s) + " m"],
          note: a > 0 ? ["Rising line: velocity increases", "चढ़ती रेखा: वेग बढ़ता है"] : a < 0 ? ["Line falling towards zero: the car slows down", "शून्य की ओर गिरती रेखा: कार धीमी होती है"] : ["Horizontal line: uniform velocity, zero acceleration", "क्षैतिज रेखा: एकसमान वेग, त्वरण शून्य"]
        };
      }
    }
  };

  /* ---------------- 4.8 the three equations from one graph ---------------- */
  /* convex outline pushed out to a slab */
  function prism(pts, z0, z1) {
    const p = [], q = [], g = new THREE.BufferGeometry(), tri = (a, b, c, n) => { p.push(...a, ...b, ...c); q.push(...n, ...n, ...n); };
    for (let i = 1; i < pts.length - 1; i++) { const [a, b, c] = [pts[0], pts[i], pts[i + 1]]; tri([...a, z1], [...b, z1], [...c, z1], [0, 0, 1]); tri([...a, z0], [...c, z0], [...b, z0], [0, 0, -1]); }
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, n = [dy / l, -dx / l, 0]; if (l > 1e-6) { tri([...a, z0], [...b, z0], [...b, z1], n); tri([...a, z0], [...b, z1], [...a, z1], n); } });
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(q, 3)); return g;
  }
  const solve = V => { const t = V.a < 0 ? Math.min(V.t, -V.u / V.a) : V.t, v = V.u + V.a * t; return { t, v, s: (V.u + v) / 2 * t, r: V.u * t, k: V.a * t * t / 2 }; };
  M.eq = {
    label: ["Area on a glass board", "काँच के पट पर क्षेत्रफल"], half: [2.2, 1.35, 1], fit: [2.05, 1.3, 1], home: { front: [-0.2, 1.3], top: [-0.2, 0.85] },
    intro: ["Velocity–time graph of one motion, cut into a rectangle and a triangle. Slide to pull the two pieces apart.",
            "एक गति का वेग–समय आलेख, आयत और त्रिभुज में कटा हुआ। दोनों टुकड़े अलग करने के लिए स्लाइडर खिसकाएँ।"],
    parts: [P("sloped", { cut: 0, zoom: 0.85 }), P("rect", { cut: 0.75, zoom: 0.8 }), P("tri", { cut: 1, set: { go: "up", u: 5, a: 0.5, t: 10 }, zoom: 0.8 }), P("total", { cut: 0 }), P("third", { cut: 0, zoom: 0.7 })],
    build(A) {
      const H = shapes(A), { box, cyl, put, bar, label, K } = H, T = A.rig(), gx = -1.55, gy = -0.52, gw = 3.1, gh = 1.34, X = t => gx + t / 10 * gw;
      T.rotation.x = -0.16; T.position.y = 0.06;
      put("", [box(4.05, 2.24, 0.06, 0.03, 0, 0.18, -0.12)], sk(0x9fd4e8, { alpha: 0.2, clear: true, rough: 0.08, sky: 0.35, edge: 0xcfeefa }), T, false).renderOrder = 2;
      const rim = 0x7fb9cf; put("", [box(4.1, 0.035, 0.08, 0.015, 0, 1.3, -0.12), box(4.1, 0.035, 0.08, 0.015, 0, -0.94, -0.12), box(0.035, 2.27, 0.08, 0.015, -2.04, 0.18, -0.12), box(0.035, 2.27, 0.08, 0.015, 2.04, 0.18, -0.12)], sk(rim, { rough: 0.2, sky: 0.3 }), T);
      const grid = []; for (let i = 0; i <= 10; i++) grid.push(box(0.006, gh, 0.004, 0, X(i), gy + gh / 2, -0.085)); for (let i = 0; i <= 5; i++) grid.push(box(gw, 0.006, 0.004, 0, gx + gw / 2, gy + i * gh / 5, -0.085)); put("", grid, sk(0x54849b), T, false);
      put("", [cyl(0.013, 0.013, gw + 0.2, gx + gw / 2 + 0.1, gy, -0.06, HALF, 0, 12), cyl(0.013, 0.013, gh + 0.16, gx, gy + gh / 2 + 0.08, -0.06, 0, 0, 12), K.place(new THREE.ConeGeometry(0.038, 0.11, 16), gx + gw + 0.24, gy, -0.06, -HALF), K.place(new THREE.ConeGeometry(0.038, 0.11, 16), gx, gy + gh + 0.2, -0.06)], sk(0xeaf4fb, { glow: 0.25 }), T, false);
      for (let t = 2; t <= 10; t += 2) label(String(t), 0.13, X(t), gy - 0.12, -0.05, T); label("t (s)", 0.15, gx + gw + 0.13, gy - 0.29, -0.05, T, { color: "#ffdf8f" }); label("v (m/s)", 0.15, gx + 0.32, gy + gh + 0.17, -0.05, T, { color: "#ffdf8f" });
      const vn = [1, 2, 3, 4, 5].map(i => label("0", 0.13, gx - 0.18, gy + i * gh / 5, -0.05, T));
      const RR = A.rig(T), TR = A.rig(T), rect = put("rect", [prism([[0, 0], [1, 0], [1, 1]], 0, 0.1)], sk(VIOLET, { rough: 0.35, amp: 0.02, glow: 0.12 }), RR), tri = put("tri", [prism([[0, 0], [1, 0], [1, 1]], 0, 0.1)], sk(0x2fb6d6, { rough: 0.35, amp: 0.02, glow: 0.12 }), TR);
      const lr = label("ut", 0.2, 0, 0, 0.07, RR), lt = label("½at²", 0.17, 0, 0, 0.07, TR), lu = label("u", 0.17, 0, 0, 0.1, T, { color: "#ffd98a" }), lv = label("v", 0.17, 0, 0, 0.1, T, { color: "#ffd98a" }), la = label("at", 0.15, 0, 0, 0.1, T, { color: "#ffd98a" });
      const line = bar("sloped", PINK, 0.024, T), rise = bar("sloped", GOLD, 0.012, T), base = bar("sloped", GOLD, 0.009, T), dot = A.rig(T), d0 = A.rig(T); put("third", [K.ball(0.055, 3)], sk(GOLD, { glow: 0.8, rim: GOLD }), dot, false); put("sloped", [K.ball(0.045, 3)], sk(GOLD, { glow: 0.8, rim: GOLD }), d0, false);
      const N = A.rig(T); A.anchor("sloped", [0, 0.05, 0.05], N); A.anchor("third", [0.02, 0.02, 0.05], dot); const cr = A.rig(RR), ct = A.rig(TR); A.anchor("rect", [0, 0, 0.12], cr); A.anchor("tri", [0, 0, 0.12], ct);
      /* ruler in front of the board */
      const y0 = -1.16; put("", [box(3.9, 0.09, 0.46, 0.02, 0, y0 - 0.045, 0.42)], sk(0xd6b06d, { amp: 0.3, scale: 8, rough: 0.8 })); const tk = []; for (let i = 0; i <= 20; i++) tk.push(box(0.01, 0.005, i % 5 ? 0.09 : 0.2, 0, gx + i * gw / 20, y0 + 0.003, i % 5 ? 0.6 : 0.545)); put("", tk, sk(0x33271a), null, false);
      const sn = [0, 1, 2, 3, 4].map(i => label("0", 0.12, gx + i * gw / 4, y0 - 0.045, 0.665)); let S = 0, far = 100; const drive = toyCar(A, H, "total", y0, 0.36, gx, 1), track = bar("total", CYAN, 0.014);
      let was = "";
      return (c, V) => {
        const Q = solve(V), top = [10, 20, 30, 40, 50].find(x => x >= Math.max(V.u, Q.v)) || 60, Y = v => gy + v / top * gh, x = X(Q.t), key = [V.u, V.a, V.t].join();
        if (key !== was) {
          was = key; vn.forEach((l, i) => l.write(String(top / 5 * (i + 1)))); far = [20, 40, 100, 200, 400].find(q => q >= Q.s) || 600; sn.forEach((l, i) => l.write(i ? trim(far / 4 * i) + " m" : "0"));
          const up = V.a > 0, low = up ? [[gx, gy], [x, gy], [x, Y(V.u)], [gx, Y(V.u)]] : [[gx, gy], [x, gy], [x, Math.max(gy + 0.001, Y(Q.v))], [gx, Y(V.u)]], hi = up ? [[gx, Y(V.u)], [x, Y(V.u)], [x, Y(Q.v)]] : [[gx, Y(V.u)], [x, Y(Q.v)], [x, Y(V.u)]];
          A.reshape(rect, [{ g: prism(low, -0.04, 0.05) }]); tri.visible = Math.abs(V.a) > 0; if (tri.visible) A.reshape(tri, [{ g: prism(hi, -0.04, 0.05) }]);
          const mx = low.reduce((n, p) => n + p[0], 0) / 4, my = low.reduce((n, p) => n + p[1], 0) / 4, hx = hi.reduce((n, p) => n + p[0], 0) / 3, hy = hi.reduce((n, p) => n + p[1], 0) / 3;
          lr.write(V.a < 0 ? "s" : "ut"); lr.position.set(mx - (up || !V.a ? 0 : 0.1) + 0.12, my, 0.06); lt.position.set(hx + 0.02, hy, 0.06); cr.position.set(mx - (up ? 0.3 : 0.28), my - (up ? 0 : 0.06), 0); ct.position.set(hx + (up ? 0.36 : -0.34), hy + (up ? 0.05 : 0.05), 0); lt.visible = tri.visible && Math.abs(Y(Q.v) - Y(V.u)) > 0.42 && x - gx > 0.8; lr.visible = x - gx > 0.45 && Y(V.u) - gy > 0.3;
        }
        const e = c * c * (3 - 2 * c), k = V.a > 0 ? 1 : 0, mx = 0.05 * e, my = 0.24 * e, mz = 0.26 * e; TR.position.set(mx, my, mz);
        line(gx + mx * k, Y(V.u) + my * k, 0.07 + mz * k, x + mx * k, Y(Q.v) + my * k, 0.07 + mz * k); const w = 1 - clamp(e * 4, 0, 1); rise(x + 0.03, Y(V.u), 0.07, x + 0.03, w ? Y(Q.v) : Y(V.u), 0.07); base(gx, Y(V.u), 0.07, w ? x : gx, Y(V.u), 0.07);
        la.visible = w > 0 && Math.abs(Y(Q.v) - Y(V.u)) > 0.15; la.position.set(x + 0.16, (Y(V.u) + Y(Q.v)) / 2, 0.08); lu.position.set(gx - 0.36, Y(V.u), 0); lv.position.set(x + 0.13 + mx * k, Y(Q.v) + 0.09 + my * k, 0.12 + mz * k); d0.position.set(gx, Y(V.u), 0.07); dot.position.set(x + mx * k, Y(Q.v) + my * k, 0.07 + mz * k);
        N.position.set(lerp(gx, x, 0.4) + mx * k, lerp(Y(V.u), Y(Q.v), 0.4) + my * k, 0.06 + mz * k); drive(Q.s * gw / far); track(gx, y0 + 0.02, 0.2, gx + Q.s * gw / far, y0 + 0.02, 0.2);
      };
    },
    live: {
      en: "Pull the area apart", hi: "क्षेत्रफल अलग करें", dur: 4, still: 1,
      now: c => Math.round(c * 100) + " %",
      pick: [{ id: "go", en: "Choose a motion", hi: "गति चुनें", value: "up", opts: [["up", "Speeds up", "तेज़ होती", { u: 5, a: 0.5, t: 10 }], ["stop", "Brakes", "ब्रेक", { u: 15, a: -4, t: 10 }]] }],
      ctl: [{ id: "u", en: "Initial velocity u", hi: "प्रारंभिक वेग u", min: 5, max: 30, step: 5, value: 5, show: v => v + " m/s" },
            { id: "a", en: "Acceleration a", hi: "त्वरण a", min: -4, max: 2, step: 0.5, value: 0.5, show: v => signed(v) + " m/s²", free: V => { V.go = V.a < 0 ? "stop" : V.a > 0 ? "up" : ""; } },
            { id: "t", en: "Time t", hi: "समय t", min: 1, max: 10, step: 1, value: 10, show: (v, V) => { const q = solve(V).t; return trim(Math.min(q, v)) + " s"; } }],
      read(c, V) {
        /* sums are written exactly, so that they add up */
        const Q = solve(V), n = x => fix(x), e = x => String(+x.toFixed(3));
        return {
          reads: [[n(Q.v) + " m/s", "Final velocity v", "अंतिम वेग v"], [n(Q.r) + " m", "Rectangle ut", "आयत ut"], [signed(Q.k) + " m", "Triangle ½at²", "त्रिभुज ½at²"], [n(Q.s) + " m", "Displacement s", "विस्थापन s"]],
          eq: ["v = " + V.u + (V.a < 0 ? " − " : " + ") + trim(Math.abs(V.a)) + " × " + e(Q.t) + " = " + e(Q.v), "s = " + e(Q.r) + (Q.k < 0 ? " − " : " + ") + e(Math.abs(Q.k)) + " = " + e(Q.s) + " m", "v² = " + V.u * V.u + (V.a < 0 ? " − " : " + ") + "2 × " + trim(Math.abs(V.a)) + " × " + e(Q.s) + " = " + e(Q.v * Q.v)],
          note: V.a < 0 && Q.t < V.t ? ["Stopped after " + trim(Q.t) + " s: the triangle is taken away", trim(Q.t) + " s में रुकी: त्रिभुज घटाया जाता है"] : ["True only while the acceleration is constant", "केवल स्थिर त्वरण में सही"]
        };
      }
    }
  };

  /* ------------------------- 4.9 marble in a ring ------------------------- */
  const ROUND = TAU * 10; /* cm: the marble's circle has R = 10 cm */
  const trip = V => V.do === "lift" ? ROUND * V.at / 100 + 14 : ROUND;
  M.ring = {
    label: ["Marble in a ring", "वलय में गोली"], half: [1.9, 0.9, 1.9], fit: [1.75, 1.12, 1], home: { front: [-0.35, 0.8] },
    intro: ["Activity 4.5: a marble runs along the inside of a tape ring on a flat table. Then the ring is lifted.",
            "क्रियाकलाप 4.5: समतल मेज़ पर टेप के वलय के भीतर काँच की गोली दौड़ती है। फिर वलय उठाया जाता है।"],
    parts: [P("ring", { cut: 0, set: { do: "keep" }, zoom: 0.9 }), P("marble", { cut: 0.15, set: { do: "keep" } }), P("arc", { cut: 0.45, set: { do: "keep" }, zoom: 0.9 }), P("chord", { cut: 0.5, set: { do: "keep" }, zoom: 0.9 }), P("tangent", { cut: 1, set: { do: "lift" }, zoom: 0.95 })],
    build(A) {
      const { K, box, cyl, put, arrow, trace, bar } = shapes(A), R = 0.86, m = R / 10, y0 = -0.3, at = a => [R * Math.cos(a), -R * Math.sin(a)];
      put("", [box(3.5, 0.1, 3.3, 0.03, 0, y0 - 0.05, 0)], sk(0x8a5f3c, { amp: 0.5, scale: 5, band: [16, 0.16], rough: 0.6, bump: 0.02 }));
      put("", [K.grid(120, 1, (u, v) => { const a = u * TAU, r = R - 0.006 + v * 0.012; return [Math.cos(a) * r, y0 + 0.004, Math.sin(a) * r]; }, false)], sk(0xf3e4c8, { amp: 0 }), null, false);
      const G = A.rig(); put("ring", [K.grid(140, 24, (u, v) => { const a = u * TAU, b = v * TAU, c = Math.cos(b), s = Math.sin(b), q = Math.pow(Math.pow(Math.abs(c), 6) + Math.pow(Math.abs(s), 6), -1 / 6), r = 1.0 + 0.045 * c * q; return [Math.cos(a) * r, y0 + 0.08 + 0.078 * s * q, Math.sin(a) * r]; })], sk(0xe2bd74, { rough: 0.4, sky: 0.25, amp: 0.12, scale: 6 }), G);
      const B = A.rig(), roll = A.rig(B); put("marble", [K.ball(0.085, 4)], sk(0x2fa9c6, { rough: 0.05, sky: 0.7, amp: 1.2, scale: 11, band: [38, 0.55], rim: 0x9fe8ff }), roll);
      const pts = []; for (let i = 0; i <= 120; i++) { const p = at(i / 120 * TAU); pts.push([p[0], y0 + 0.022, p[1]]); }
      const t1 = trace("arc", PINK, pts, 0.018, null, 240), t2 = bar("tangent", PINK, 0.018), v = arrow("tangent", GOLD, 0.024), d = arrow("chord", CYAN, 0.02);
      put("", [cyl(0.05, 0.05, 0.012, R, y0 + 0.008, 0)], sk(LIME, { glow: 0.6 }), null, false);
      const Q = A.rig(); A.anchor("ring", [-0.71, y0 + 0.17, 0.71], G); A.anchor("marble", [0, 0.09, 0], B); A.anchor("tangent", [0, 0.09, 0], v.tip); A.anchor("chord", [0.42, 0.05, 0], d.g); A.anchor("arc", [0, 0.03, 0], Q);
      return (c, V) => {
        const s = c * trip(V), lift = V.do === "lift", s0 = lift ? ROUND * V.at / 100 : ROUND, on = Math.min(s, s0), a = on / 10, p = at(a), dx = -Math.sin(a), dz = -Math.cos(a), k = s - on, x = p[0] + dx * k * m, z = p[1] + dz * k * m;
        B.position.set(x, y0 + 0.087, z); roll.rotation.set(-s * 0.5, a, 0, "YXZ"); t1.reveal(on / ROUND); t2(p[0], y0 + 0.022, p[1], x, y0 + 0.022, z);
        const h = clamp(k / 4, 0, 1); G.position.y = 0.72 * h * h * (3 - 2 * h);
        v.set(x, y0 + 0.1, z, dx * 0.55, 0, dz * 0.55); d.set(R, y0 + 0.05, 0, x - R, 0, z); Q.visible = a > 0.4; const q = at(a / 2); Q.position.set(q[0], y0, q[1]);
      };
    },
    live: {
      en: "Move the marble", hi: "गोली चलाएँ", dur: V => trip(V) / V.v * 2, still: 0.4,
      now: (c, V) => fix(c * trip(V) / V.v) + " s",
      pick: [{ id: "do", en: "What happens to the ring?", hi: "वलय का क्या होगा?", value: "keep", opts: [["keep", "Leave it", "रहने दें"], ["lift", "Lift the ring", "वलय उठाएँ"]] }],
      ctl: [{ id: "at", en: "Lift it after this much of a round", hi: "इतने चक्कर बाद उठाएँ", min: 10, max: 100, step: 5, value: 60, show: v => v + " %", off: V => V.do !== "lift" },
            { id: "v", en: "Speed of the marble", hi: "गोली की चाल", min: 10, max: 30, step: 5, value: 15, show: v => v + " cm/s" }],
      read(c, V) {
        const s = c * trip(V), s0 = V.do === "lift" ? ROUND * V.at / 100 : ROUND, on = Math.min(s, s0), a = on / 10, k = s - on, x = 10 * Math.cos(a) - Math.sin(a) * k - 10, z = -10 * Math.sin(a) - Math.cos(a) * k;
        return {
          reads: [[V.v + " cm/s", "Speed (constant)", "चाल (स्थिर)"], [fix(s) + " cm", "Distance", "दूरी"], [fix(Math.hypot(x, z)) + " cm", "Displacement (size)", "विस्थापन (परिमाण)"]],
          eq: ["2πR = 2 × 3.14 × 10 = " + fix(2 * 3.14 * 10) + " cm"],
          note: k > 0 ? ["No wall to turn it: straight along the tangent", "मोड़ने वाली दीवार नहीं: स्पर्शरेखा पर सीधी"] : c > 0.995 ? ["One full round: displacement is zero", "एक पूरा चक्कर: विस्थापन शून्य"] : ["Same speed, but the direction keeps changing", "चाल वही, पर दिशा बदलती रहती है"]
        };
      }
    }
  };

  /* ------------------------- 4.9 ball on a string ------------------------- */
  M.whirl = {
    label: ["Ball on a string", "डोरी से बँधी गेंद"], half: [2.2, 0.9, 2.1], fit: [2.05, 1.08, 1], home: { front: [-0.3, 0.98] },
    intro: ["A ball whirled around a stand at constant speed. Change the string or the speed and watch the time for one round.",
            "स्टैंड के चारों ओर स्थिर चाल से घूमती गेंद। डोरी या चाल बदलें और एक चक्कर का समय देखें।"],
    parts: [P("stand", { zoom: 0.8 }), P("string", { cut: 0.12, zoom: 0.8 }), P("ball", { cut: 0.3 }), P("circle", { cut: 0.45, zoom: 1 }), P("vtan", { cut: 0.6, zoom: 0.8 }), P("inward", { cut: 0.75, zoom: 0.8 })],
    build(A) {
      const { K, box, cyl, put, arrow, bar } = shapes(A), y = 0.2, m = 1.2;
      put("", [box(3.0, 0.12, 2.0, 0.03, 0, -0.76, 0)], sk(0x7a4e2e, { amp: 0.6, scale: 5, band: [14, 0.2], rough: 0.7, bump: 0.03 }));
      put("stand", [0, 1, 2].map(i => K.place(box(0.42, 0.05, 0.1, 0.02, 0.2, -0.675, 0), 0, 0, 0, 0, i * TAU / 3 + 0.4)).concat(cyl(0.085, 0.12, 0.1, 0, -0.63, 0)), sk(0x3a4248, { rough: 0.45 }));
      put("stand", [cyl(0.03, 0.034, 0.74, 0, -0.22, 0), cyl(0.055, 0.055, 0.05, 0, -0.5, 0), cyl(0.05, 0.05, 0.07, 0, y, 0), K.place(K.ball(0.045, 3), 0, y + 0.07, 0)], sk(0xc99a3f, { rough: 0.2, sky: 0.4 }));
      const loop = put("circle", [K.ball(0.01, 1)], sk(0xf2f6f8, { glow: 0.45 }), null, false), cord = bar("string", 0xf0e6cf, 0.009, null, { glow: 0.2 }), B = A.rig();
      put("ball", [K.ball(0.13, 4)], sk(0xc9242b, { rough: 0.12, sky: 0.45 }), B); put("ball", [K.place(new THREE.TorusGeometry(0.02, 0.007, 8, 16), 0, 0, 0)], sk(0xb7c0c6, { rough: 0.2 }), B);
      const v = arrow("vtan", GOLD, 0.026), a = arrow("inward", 0x5f8bff, 0.026), S = A.rig();
      A.anchor("stand", [0.05, -0.55, 0.08]); A.anchor("string", [0, 0.05, 0], S); A.anchor("ball", [0, 0.16, 0], B); A.anchor("vtan", [0, 0.09, 0], v.tip); A.anchor("inward", [0, 0.1, 0], a.tip); const E = A.rig(); A.anchor("circle", [0, 0.03, 0], E);
      let was = 0;
      return (c, V) => {
        const R = V.r * m, q = c * TAU, x = R * Math.cos(q), z = -R * Math.sin(q);
        if (was !== R) { was = R; const pts = []; for (let i = 0; i < 64; i++) pts.push([R * Math.cos(i / 64 * TAU), y, R * Math.sin(i / 64 * TAU)]); A.reshape(loop, [{ g: K.tube(pts, 0.008, 160, true, 6) }]); E.position.set(-R * 0.71, y, R * 0.71); }
        B.position.set(x, y, z); cord(0, y, 0, x, y, z); S.position.set(x * 0.4, y, z * 0.4);
        v.set(x, y, z, -Math.sin(q) * V.v * 0.28, 0, -Math.cos(q) * V.v * 0.28); a.set(x, y + 0.001, z, -x / R * 0.56, 0, -z / R * 0.56);
      };
    },
    live: {
      en: "One round", hi: "एक चक्कर", dur: V => TAU * V.r / V.v, loop: true, still: 0.58,
      now: (c, V) => fix(c * TAU * V.r / V.v) + " s",
      ctl: [{ id: "r", en: "Length of the string R", hi: "डोरी की लंबाई R", min: 0.5, max: 1.5, step: 0.25, value: 1, show: v => trim(v) + " m" },
            { id: "v", en: "Speed of the ball v", hi: "गेंद की चाल v", min: 1, max: 5, step: 0.5, value: 2, show: v => fix(v) + " m/s" }],
      read(c, V) {
        const L = TAU * V.r;
        return {
          reads: [[fix(L / V.v) + " s", "Time for one round T", "एक चक्कर का समय T"], [fix(V.v) + " m/s", "Average speed 2πR/T", "औसत चाल 2πR/T"], [fix(2 * V.r * Math.abs(Math.sin(c * Math.PI))) + " m", "Displacement (size)", "विस्थापन (परिमाण)"]],
          eq: ["T = 2 × 3.14 × " + trim(V.r) + " ÷ " + fix(V.v) + " = " + fix(L / V.v) + " s"],
          note: ["Constant speed, changing direction: accelerated motion", "स्थिर चाल, बदलती दिशा: त्वरित गति"]
        };
      }
    }
  };

  /* one entry per chapter section */
  const LABS = {
    frame: { models: ["train"] }, walk: { models: ["path"] }, race: { models: ["race"] }, swim: { models: ["pool"] }, accel: { models: ["bus", "fall"] },
    xt: { models: ["xt"] }, vt: { models: ["vt"] }, eqs: { models: ["eq"] }, circle: { models: ["ring", "whirl"] }
  };
  return {
    mount(body, lab, lost) {
      const L = LABS[lab]; if (!L) return null;
      const models = {}; L.models.forEach(k => { models[k] = M[k]; });
      return EVCUT.mount(body, { models, lost,
        cap: BI("Distances and times are to scale · people, balls and vehicles are not", "दूरी और समय पैमाने पर हैं · लोग, गेंद और वाहन नहीं") });
    },
    data: { T, MODELS: M, LABS }
  };
})();
