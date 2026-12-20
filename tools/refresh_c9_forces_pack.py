#!/usr/bin/env python3
"""Rebuild the bilingual Class IX Chapter 6 catalogue and assessment from syllabus spreads."""
from __future__ import annotations
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
syllabus = (ROOT / 'authoring/syllabus_ix.txt').read_text(encoding='utf-8').splitlines()
rows = {r.split('|',1)[0][3:]: r.split('|') for r in syllabus if r.startswith('@T 6.')}
pack_path = ROOT / 'authoring/packs/c9_forces.json'
pack = json.loads(pack_path.read_text(encoding='utf-8'))
pack['sections'] = [
    {'id': sec, 'title_en': fields[1], 'title_hi': fields[2], 'spread': i, 'color': '#5d8ad6'}
    for i,(sec,fields) in enumerate(sorted(rows.items(), key=lambda x: tuple(map(int,x[0].split('.')))))
]
# Six focused interactive blocks remain compact and data-only; titles follow the new lesson sequence.
block_titles = [
    ('Force: push, pull, and change','बल: धक्का, खिंचाव और परिवर्तन','Diagram: a force can act as a push or pull and can change motion or shape.','आरेख: बल धक्का या खिंचाव हो सकता है और गति या आकार बदल सकता है।'),
    ('How force changes motion','बल गति कैसे बदलता है','Diagram: compare a force, an object and the resulting motion or direction change.','आरेख: बल, वस्तु और गति या दिशा में आए परिवर्तन की तुलना करें।'),
    ('Balanced forces','संतुलित बल','Diagram: equal opposing forces have zero vector sum on the chosen object.','आरेख: चुनी वस्तु पर बराबर विपरीत बलों का सदिश योग शून्य है।'),
    ('Unbalanced force and acceleration','असंतुलित बल और त्वरण','Diagram: a non-zero net force produces acceleration in its direction.','आरेख: शून्येतर नेट बल अपनी दिशा में त्वरण देता है।'),
    ('Friction: grip and resistance','घर्षण: पकड़ और विरोध','Diagram: friction can oppose sliding or provide grip, depending on the interaction.','आरेख: अंतःक्रिया के अनुसार घर्षण फिसलन का विरोध या पकड़ दे सकता है।'),
    ('Newton’s first law and inertia','न्यूटन का प्रथम नियम और जड़त्व','Diagram: with zero net force, rest or uniform straight-line motion persists.','आरेख: शून्य नेट बल पर विराम या एकसमान सरल रेखीय गति बनी रहती है।'),
]
for block,(en,hi,caption_en,caption_hi) in zip(pack.get('3d_blocks',[]),block_titles):
    block['title_en']=en; block['title_hi']=hi
    block['spec']['title_en']=en; block['spec']['title_hi']=hi
    block['spec']['captions']={'en':caption_en,'hi':caption_hi}
# MCQs are authored against all 13 spread concepts, with a single unambiguous best answer.
Q = [
('A spring balance directly measures which quantity?','स्प्रिंग तुला सीधे कौन-सी राशि मापती है?',
 ['Force','Mass','Speed','Distance'],['बल','द्रव्यमान','चाल','दूरी'],0,
 'Its calibrated spring responds to force; report the reading in newtons.','अंशांकित स्प्रिंग बल के प्रति प्रतिक्रिया करती है; पाठ न्यूटन में बताइए।'),
('A force on a moving object can change its direction while its speed is momentarily unchanged. What has changed?','गतिमान वस्तु पर बल उसकी चाल तत्काल समान रखते हुए दिशा बदल सकता है। क्या बदला है?',
 ['Velocity','Mass','Time','Inertia'],['वेग','द्रव्यमान','समय','जड़त्व'],0,
 'Velocity includes direction, so turning changes velocity.','वेग में दिशा शामिल है, इसलिए मुड़ने से वेग बदलता है।'),
('A book rests on a level table. Which statement about its vertical forces is correct?','पुस्तक समतल मेज पर विराम में है। ऊर्ध्वाधर बलों के बारे में कौन-सा कथन सही है?',
 ['The upward normal force balances its weight.','There are no forces on it.','Its weight is greater than the normal force.','The forces form a third-law pair on the book.'],
 ['ऊपरमुखी अभिलंब बल उसके भार को संतुलित करता है।','उस पर कोई बल नहीं लगता।','उसका भार अभिलंब बल से अधिक है।','ये पुस्तक पर लगने वाला तृतीय-नियम युग्म है।'],0,
 'At rest on a level table, the vertical net force is zero; weight and normal act on the same book.','समतल मेज पर विराम में ऊर्ध्वाधर नेट बल शून्य है; भार और अभिलंब एक ही पुस्तक पर लगते हैं।'),
('Two collinear forces on a block are 10 N right and 6 N left. What is their resultant?','एक ब्लॉक पर एक ही रेखा में 10 N दाईं ओर और 6 N बाईं ओर के बल हैं। परिणामी क्या है?',
 ['4 N right','16 N right','4 N left','Zero'],['4 N दाईं ओर','16 N दाईं ओर','4 N बाईं ओर','शून्य'],0,
 'Opposing collinear forces subtract; the larger force sets the direction.','विपरीत समरेखीय बल घटते हैं; बड़ा बल दिशा तय करता है।'),
('A box remains at rest while a small horizontal push is applied. Which force can adjust to balance the push?','छोटा क्षैतिज धक्का देने पर बॉक्स विराम में रहता है। धक्के को संतुलित करने के लिए कौन-सा बल समायोजित हो सकता है?',
 ['Static friction','Kinetic friction','Weight','Air drag'],['स्थैतिक घर्षण','गतिज घर्षण','भार','वायु ड्रैग'],0,
 'Static friction can vary up to a limiting value while surfaces do not slide.','सतहें न फिसलें तो स्थैतिक घर्षण सीमित मान तक बदल सकता है।'),
('Which statement about static friction is scientifically careful?','स्थैतिक घर्षण के बारे में कौन-सा कथन वैज्ञानिक रूप से सावधान है?',
 ['It adjusts up to a maximum and is not always greater than sliding friction.','It always has its maximum value.','It acts only after surfaces begin sliding.','It always points opposite the object’s motion.'],
 ['यह अधिकतम तक समायोजित होता है और हमेशा फिसलन घर्षण से बड़ा नहीं।','यह हमेशा अधिकतम मान का होता है।','यह सतहें फिसलने के बाद ही लगता है।','यह हमेशा वस्तु की गति के विपरीत लगता है।'],0,
 'Static friction opposes impending relative slip and adjusts to the conditions.','स्थैतिक घर्षण सापेक्ष फिसलन की प्रवृत्ति का विरोध करता है और दशाओं के अनुसार समायोजित होता है।'),
('A bus starts suddenly and a standing passenger leans backward relative to it. Which idea best explains the initial tendency?','बस अचानक चलती है और खड़ा यात्री उसके सापेक्ष पीछे झुकता है। शुरुआती प्रवृत्ति का सबसे अच्छा कारण क्या है?',
 ['Inertia','A backward gravitational force','A force called inertia','A decrease in the passenger’s mass'],
 ['जड़त्व','पीछे की ओर गुरुत्व बल','जड़त्व नाम का बल','यात्री के द्रव्यमान में कमी'],0,
 'The passenger’s body tends to retain its earlier state; inertia is not a separate force.','यात्री का शरीर पिछली अवस्था बनाए रखने की प्रवृत्ति रखता है; जड़त्व अलग बल नहीं है।'),
('A 2 kg cart has a net force of 6 N to the east. What is its acceleration?','2 kg की ट्रॉली पर पूर्व दिशा में 6 N नेट बल है। उसका त्वरण कितना है?',
 ['3 m/s² east','12 m/s² east','3 m/s² west','0.33 m/s² east'],['3 m/s² पूर्व','12 m/s² पूर्व','3 m/s² पश्चिम','0.33 m/s² पूर्व'],0,
 'For constant mass, a = F_net/m = 6/2 = 3 m/s² in the net-force direction.','नियत द्रव्यमान के लिए a = F_net/m = 6/2 = 3 m/s², नेट बल की दिशा में।'),
('A 2 kg cart changes velocity from 1 m/s to 5 m/s in 2 s. Its average net force along the track is:','2 kg ट्रॉली का वेग 2 s में 1 m/s से 5 m/s होता है। रेल के अनुदिश औसत नेट बल है:',
 ['4 N','2 N','8 N','12 N'],['4 N','2 N','8 N','12 N'],0,
 'Average acceleration is (5−1)/2 = 2 m/s², so F_net = ma = 4 N.','औसत त्वरण (5−1)/2 = 2 m/s² है, इसलिए F_net = ma = 4 N।'),
('Which is the SI unit of momentum?','संवेग का SI मात्रक कौन-सा है?',
 ['kg m/s','N/m','kg m/s²','N s²'],['kg m/s','N/m','kg m/s²','N s²'],0,
 'Momentum p = mv, so its unit is kg multiplied by m/s.','संवेग p = mv है, इसलिए इसका मात्रक kg गुणा m/s है।'),
('A foot pushes the ground backward while walking. What does the ground exert on the foot?','चलते समय पैर जमीन को पीछे धकेलता है। जमीन पैर पर कौन-सा बल लगाती है?',
 ['A forward friction force','A backward force on the same ground','No force','A force equal to the person’s weight horizontally'],
 ['आगेमुखी घर्षण बल','उसी जमीन पर पीछे की ओर बल','कोई बल नहीं','व्यक्ति के भार के बराबर क्षैतिज बल'],0,
 'The ground’s forward friction on the foot is part of the interaction that enables grip.','पैर पर जमीन का आगेमुखी घर्षण पकड़ देकर चलने में मदद करता है।'),
('Why do Newton’s third-law forces not cancel on one object’s force diagram?','न्यूटन के तृतीय-नियम के बल एक वस्तु के बल-आरेख में निरस्त क्यों नहीं होते?',
 ['They act on different objects.','They point in the same direction.','They occur at different times.','Their magnitudes are unequal.'],
 ['वे अलग-अलग वस्तुओं पर लगते हैं।','वे एक ही दिशा में होते हैं।','वे अलग-अलग समय पर लगते हैं।','उनके परिमाण असमान होते हैं।'],0,
 'An interaction pair is equal and opposite but each member acts on a different body.','अंतःक्रिया युग्म बराबर और विपरीत है, पर उसका प्रत्येक बल अलग पिंड पर लगता है।'),
('A 0.20 kg ball changes velocity from +10 m/s to −5 m/s. What is its momentum change?','0.20 kg गेंद का वेग +10 m/s से −5 m/s होता है। संवेग-परिवर्तन क्या है?',
 ['−3 kg m/s','+3 kg m/s','−1 kg m/s','+15 kg m/s'],['−3 kg m/s','+3 kg m/s','−1 kg m/s','+15 kg m/s'],0,
 'Δp = m(v−u) = 0.20(−5−10) = −3 kg m/s.','Δp = m(v−u) = 0.20(−5−10) = −3 kg m/s।'),
('For an isolated two-cart system, what remains constant during their interaction?','विलगित दो-ट्रॉली निकाय में अंतःक्रिया के दौरान क्या नियत रहता है?',
 ['Total momentum of the system','Each cart’s momentum','Each cart’s speed','The force on each cart'],
 ['निकाय का कुल संवेग','प्रत्येक ट्रॉली का संवेग','प्रत्येक ट्रॉली की चाल','हर ट्रॉली पर बल'],0,
 'Internal interactions can redistribute momentum while total system momentum is conserved.','आंतरिक अंतःक्रियाएँ संवेग बाँट सकती हैं, जबकि निकाय का कुल संवेग संरक्षित रहता है।'),
('A 1 kg cart at +2 m/s joins a 1 kg cart at rest. If they stick and external impulse is negligible, their shared velocity is:','+2 m/s से चलती 1 kg ट्रॉली विराम की 1 kg ट्रॉली से जुड़ती है। चिपकने और बाहरी आवेग नगण्य होने पर साझा वेग है:',
 ['+1 m/s','+2 m/s','−1 m/s','0 m/s'],['+1 m/s','+2 m/s','−1 m/s','0 m/s'],0,
 'Initial momentum is 2 kg m/s; dividing by the combined 2 kg gives +1 m/s.','आरंभिक संवेग 2 kg m/s है; संयुक्त 2 kg से भाग देने पर +1 m/s मिलता है।'),
('In the same ideal momentum change, increasing the time interval changes average force how?','समान आदर्श संवेग-परिवर्तन में समयांतराल बढ़ाने पर औसत बल कैसे बदलता है?',
 ['It decreases','It increases','It stays equal to mass','It becomes the momentum'],['यह घटता है','यह बढ़ता है','यह द्रव्यमान के बराबर रहता है','यह संवेग बन जाता है'],0,
 'F_avg = Δp/Δt; for the same Δp, a longer time means a smaller average force.','F_avg = Δp/Δt; समान Δp पर अधिक समय से औसत बल कम होता है।'),
('Which is the fairest way to compare how far a cart travels on two surfaces?','दो सतहों पर ट्रॉली की यात्रा-दूरी तुलना करने का निष्पक्ष तरीका कौन-सा है?',
 ['Use the same cart, release method and track level; repeat trials.','Change cart mass and push as well as the surface.','Use one trial per surface and estimate by eye.','Start each cart at a different speed.'],
 ['वही ट्रॉली, छोड़ने की विधि और समतल रेल रखें; परीक्षण दोहराएँ।','सतह के साथ द्रव्यमान और धक्का भी बदलें।','हर सतह पर एक परीक्षण कर आँख से अनुमान लगाएँ।','हर ट्रॉली अलग चाल से शुरू करें।'],0,
 'Control other conditions and repeat to distinguish a surface effect from random variation.','अन्य दशाएँ नियंत्रित करें और सतह-प्रभाव को यादृच्छिक भिन्नता से अलग करने हेतु दोहराएँ।'),
('Under the same net force, which cart has the smaller acceleration?','समान नेट बल पर किस ट्रॉली का त्वरण कम होगा?',
 ['The cart with greater mass','The cart with smaller mass','Both must have zero acceleration','Mass does not affect acceleration'],
 ['अधिक द्रव्यमान वाली ट्रॉली','कम द्रव्यमान वाली ट्रॉली','दोनों का त्वरण शून्य होगा','द्रव्यमान त्वरण को प्रभावित नहीं करता'],0,
 'From a = F_net/m, a larger mass has less acceleration for the same net force.','a = F_net/m से समान नेट बल पर अधिक द्रव्यमान का त्वरण कम होगा।'),
('A 10 N force acts east and a 10 N force acts north on the same object. What is the resultant magnitude?','एक वस्तु पर 10 N पूर्व और 10 N उत्तर बल लगता है। परिणामी परिमाण क्या है?',
 ['About 14.1 N','20 N','0 N','10 N'],['लगभग 14.1 N','20 N','0 N','10 N'],0,
 'Perpendicular vectors combine by the right-triangle rule: √(10²+10²) ≈ 14.1 N.','लंबवत सदिश समकोण त्रिभुज नियम से जुड़ते हैं: √(10²+10²) ≈ 14.1 N।'),
('Which statement best describes a rocket in a momentum-conservation model?','संवेग-संरक्षण मॉडल में रॉकेट का सबसे अच्छा वर्णन कौन-सा है?',
 ['It gains momentum as expelled gas carries momentum in the opposite direction.','It moves because inertia is a forward force.','Its momentum is conserved separately from its propellant.','It needs no interaction to accelerate.'],
 ['निकली गैस विपरीत दिशा में संवेग ले जाती है और रॉकेट संवेग पाता है।','जड़त्व आगेमुखी बल होने से वह चलता है।','प्रणोदक से अलग उसका संवेग संरक्षित रहता है।','त्वरण के लिए उसे अंतःक्रिया नहीं चाहिए।'],0,
 'Include the rocket and expelled propellant in the system; their momenta exchange.','निकाय में रॉकेट और निकला प्रणोदक दोनों लें; उनके संवेग का विनिमय होता है।'),
]
Q.extend(json.loads((ROOT / 'authoring/c9_forces_review_questions.json').read_text(encoding='utf-8')))
pack['quiz'] = []
answer_rotation = [0, 2, 1, 3]
for i,(qe,qh,oe,oh,ans,we,wh) in enumerate(Q):
    assert len(oe)==len(oh)==4 and 0<=ans<4
    shift = answer_rotation[i % len(answer_rotation)]
    oe = oe[shift:] + oe[:shift]
    oh = oh[shift:] + oh[:shift]
    ans = (ans - shift) % 4
    pack['quiz'].append({'id':f'q_{i}','q_en':qe,'q_hi':qh,'options_en':oe,'options_hi':oh,'a':ans,'why_en':we,'why_hi':wh})
for cap in pack.get('bilingual_captions', {}).values():
    if 'static friction is larger than sliding friction' in cap.get('definition_en', ''):
        cap['definition_en'] = 'Static friction adjusts up to a limiting value and prevents relative slip; sliding friction acts during sliding, and their relative sizes depend on the materials and conditions.'
        cap['definition_hi'] = 'स्थैतिक घर्षण फिसलन रोकने के लिए सीमित मान तक समायोजित होता है; फिसलन में गतिज घर्षण लगता है और दोनों का आपसी परिमाण पदार्थ व दशाओं पर निर्भर करता है।'
pack['source_reference'] = {
    'title':'NCERT Exploration Grade 9, Chapter 6: How Forces Affect Motion',
    'pages':'94–115',
    'source_file':'iesc106.pdf',
    'drive_file_id':'1vIVQI4p7JBHFyTV53SkpCOAqEoKyJ5qz',
    'authority_note':'All three same-name Drive downloads were 7,413,450 bytes and byte-identical by SHA-256 29b329c7508ffa12ef5114ebe0c9f5602414981aacb7075de37a7869c12351b9; the latest-modified copy is ID 1vIVQI4p7JBHFyTV53SkpCOAqEoKyJ5qz.',
    'coverage':'All 22 PDF pages for printed pages 94–115 were extracted and reviewed; see docs/CHAPTER6_SOURCE_COVERAGE.md for the source-topic map. §§6.1–6.9 cover core source topics, §§6.10–6.13 are marked extensions, and §§6.14–6.22 add detailed source-aligned activities and applications.',
}
pack['generated_by'] = 'Curated bilingual revision · syllabus_ix.txt + NCERT Exploration IX Ch 6 source reference · authoring/coverage.json'
pack_path.write_text(json.dumps(pack,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
print(f"Updated c9_forces: {len(pack['sections'])} sections, {len(pack['quiz'])} bilingual MCQs, {len(pack.get('3d_blocks',[]))} model blocks")
