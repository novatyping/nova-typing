/*
 * Nova Typing — data module (pure data + deterministic passage generation)
 * No DOM, no dependencies. Works in the browser as window.NovaData and
 * in Node via require(). All passage text is original, written for
 * typing practice in the style of Indian government exam passages.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.NovaData = api;
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Seeded RNG: FNV-1a hash of the seed string -> mulberry32            */
  /* ------------------------------------------------------------------ */

  function hashSeed(str) {
    var h = 0x811c9dc5;
    var s = String(str);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rngFor(seedStr) {
    return mulberry32(hashSeed(seedStr));
  }

  function wordCount(text) {
    var t = String(text).trim();
    return t ? t.split(/\s+/).length : 0;
  }

  /* Shuffle a copy of `arr` with the seeded RNG (Fisher-Yates). */
  function shuffled(arr, rand) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  /*
   * Build a passage from a sentence bank: shuffle deterministically,
   * then take sentences until the target word count is reached.
   * If the bank runs out, reshuffle with the continuing RNG stream
   * (still deterministic) and keep going, avoiding an immediate repeat
   * of the previous sentence.
   */
  function buildFromBank(bank, seedStr, targetWords) {
    var target = Math.max(10, targetWords || 350);
    var rand = rngFor(seedStr);
    var parts = [];
    var total = 0;
    var last = null;
    while (total < target) {
      var order = shuffled(bank, rand);
      for (var i = 0; i < order.length && total < target; i++) {
        if (order[i] === last) continue;
        parts.push(order[i]);
        total += wordCount(order[i]);
        last = order[i];
      }
    }
    return parts.join(' ');
  }

  /* ------------------------------------------------------------------ */
  /* Exams                                                               */
  /* emblem badges are original emblem-style designs, not official logos */
  /* ------------------------------------------------------------------ */

  var EXAMS = [
    {
      id: 'bsf-hcm', name: 'BSF Head Constable (Ministerial)', short: 'BSF HCM',
      tagline: 'Border Security Force typing test — 35 WPM English / 30 WPM Hindi in 10 minutes.',
      durationMin: 10, requiredWpmEn: 35, requiredWpmHi: 30,
      cascading: false, backspace: 'off', freeErrorPct: 5, penaltyPerExcess: 10,
      fullMistakesOnly: true,
      languages: ['en', 'hi'], testCount: 50,
      emblem: { initials: 'BSF', color1: '#b45309', color2: '#78350f', icon: '🛡️' }
    },
    {
      id: 'crpf-hcm', name: 'CRPF Head Constable (Ministerial)', short: 'CRPF HCM',
      tagline: 'Central Reserve Police Force typing test with cascading passage.',
      durationMin: 10, requiredWpmEn: 35, requiredWpmHi: 30,
      cascading: true, backspace: 'off', freeErrorPct: 5, penaltyPerExcess: 10,
      fullMistakesOnly: true,
      languages: ['en', 'hi'], testCount: 50,
      emblem: { initials: 'CRPF', color1: '#991b1b', color2: '#450a0a', icon: '⚔️' }
    },
    {
      id: 'jkssb-junior-assistant', name: 'JKSSB Junior Assistant', short: 'JKSSB JA',
      tagline: 'J&K Services Selection Board Junior Assistant type test — 35 WPM with 90% accuracy; typing carries 20 of 100 merit marks.',
      durationMin: 10, requiredWpmEn: 35, requiredWpmHi: 35, requiredAccuracy: 90,
      cascading: false, backspace: 'current', freeErrorPct: 0, penaltyPerExcess: 1,
      scoringMode: 'net-correct', passageWords: 550, meritMarks: 20,
      languages: ['en'], testCount: 50,
      emblem: { initials: 'JKSSB', color1: '#065f46', color2: '#022c22', icon: '🏔️' }
    },
    {
      id: 'cisf-hcm', name: 'CISF Head Constable (Ministerial)', short: 'CISF HCM',
      tagline: 'Central Industrial Security Force typing practice, exam pattern.',
      durationMin: 10, requiredWpmEn: 35, requiredWpmHi: 30,
      cascading: false, backspace: 'off', freeErrorPct: 5, penaltyPerExcess: 10,
      fullMistakesOnly: true,
      languages: ['en', 'hi'], testCount: 50,
      emblem: { initials: 'CISF', color1: '#1d4ed8', color2: '#172554', icon: '🏭' }
    },
    {
      id: 'itbp-hcm', name: 'ITBP Head Constable (Ministerial)', short: 'ITBP HCM',
      tagline: 'Indo-Tibetan Border Police typing test — steady speed, clean accuracy.',
      durationMin: 10, requiredWpmEn: 35, requiredWpmHi: 30,
      cascading: false, backspace: 'off', freeErrorPct: 5, penaltyPerExcess: 10,
      fullMistakesOnly: true,
      languages: ['en', 'hi'], testCount: 50,
      emblem: { initials: 'ITBP', color1: '#0f766e', color2: '#042f2e', icon: '🏔️' }
    },
    {
      id: 'ssb-hcm', name: 'SSB Head Constable (Ministerial)', short: 'SSB HCM',
      tagline: 'Sashastra Seema Bal typing practice with numbered free tests.',
      durationMin: 10, requiredWpmEn: 35, requiredWpmHi: 30,
      cascading: false, backspace: 'off', freeErrorPct: 5, penaltyPerExcess: 10,
      fullMistakesOnly: true,
      languages: ['en', 'hi'], testCount: 50,
      emblem: { initials: 'SSB', color1: '#15803d', color2: '#052e16', icon: '🌲' }
    },
    {
      id: 'delhi-police-hcm', name: 'Delhi Police Head Constable (Ministerial)', short: 'Delhi Police HCM',
      tagline: 'Delhi Police ministerial typing — 30 WPM English / 25 WPM Hindi, typing carries 25 merit marks.',
      durationMin: 10, requiredWpmEn: 30, requiredWpmHi: 25,
      cascading: false, backspace: 'off', freeErrorPct: 0, penaltyPerExcess: 1,
      scoringMode: 'net-correct', meritMarks: 25,
      note: 'Printed passage (min. 400 words English / 350 Hindi). Speed = (words typed - mistakes) / 10. Marks: 30 WPM = 10, 31-35 = 12, 36-40 = 15, 41-45 = 18, 46-50 = 21, above 50 = 25 (Hindi bands 5 WPM lower). Below 30/25 WPM is disqualified. Notice does not state a backspace rule; Nova keeps it OFF for strict practice.',
      languages: ['en', 'hi'], testCount: 50,
      emblem: { initials: 'DP', color1: '#7c3aed', color2: '#2e1065', icon: '🚔' }
    },
    {
      id: 'ssc-cgl', name: 'SSC CGL Data Entry Speed Test', short: 'SSC CGL',
      tagline: 'SSC CGL Data Entry Speed Test (DEST) — about 2,000 key depressions in 15 minutes (8,000 KDPH).',
      durationMin: 15, requiredWpmEn: 26.66, requiredWpmHi: 26.66,
      cascading: false, backspace: 'on', freeErrorPct: 0, penaltyPerExcess: 1,
      scoringMode: 'error-limit', errorLimitPct: 20, speedLabel: '8,000 KDPH (~26.7 WPM)',
      note: 'DEST is qualifying, English only. Error limit: UR 20%, OBC/EWS 25%, others 30%; Tax Assistant and similar higher-standard posts had a stricter cut-off (UR 5%, reserved 7%, PwBD 10% in CGL 2025) — train for 5% if that is your post. Backspace is allowed; correct within the time.',
      languages: ['en'], testCount: 50,
      emblem: { initials: 'CGL', color1: '#0369a1', color2: '#082f49', icon: '🏛️' }
    },
    {
      id: 'ssc-chsl', name: 'SSC CHSL Typing Test', short: 'SSC CHSL',
      tagline: 'SSC CHSL LDC/JSA typing — 35 WPM English / 30 WPM Hindi in 10 minutes.',
      durationMin: 10, requiredWpmEn: 35, requiredWpmHi: 30,
      cascading: false, backspace: 'on', freeErrorPct: 0, penaltyPerExcess: 1,
      scoringMode: 'error-limit', errorLimitPct: 7,
      note: 'LDC/JSA pattern. SSC fixes the error cut-off with the result (CHSL 2025: UR 7%, other categories 10%); Nova checks the stricter 7%. Backspace and arrow keys are allowed. DEO posts are different: 15-minute data-entry test at 8,000 KDPH (15,000 KDPH for a few named departments) — not this folder pattern.',
      languages: ['en', 'hi'], testCount: 50,
      emblem: { initials: 'CHSL', color1: '#0e7490', color2: '#083344', icon: '📋' }
    },
    {
      id: 'dsssb', name: 'DSSSB Typing Test', short: 'DSSSB',
      tagline: 'Delhi Subordinate Services Selection Board typing practice.',
      durationMin: 10, requiredWpmEn: 35, requiredWpmHi: 30,
      cascading: false, backspace: 'on', freeErrorPct: 0, penaltyPerExcess: 1,
      scoringMode: 'error-limit', errorLimitPct: 5,
      note: 'LDC/Junior Assistant pattern (Post Code 802/23): 35 WPM English / 30 WPM Hindi, 10 minutes, screen-to-screen, backspace allowed. Error rules are not printed in every DSSSB paper; the July 2026 skill-test instructions report errors up to 5%, so Nova checks 5% — confirm from your post-code notice.',
      languages: ['en', 'hi'], testCount: 50,
      emblem: { initials: 'DSSSB', color1: '#be185d', color2: '#500724', icon: '🏙️' }
    },
    {
      id: 'upsssc-junior-assistant', name: 'UPSSSC Junior Assistant Typing', short: 'UPSSSC JA',
      tagline: 'UPSSSC Junior Assistant typing — English 30 WPM and Hindi 25 WPM, 5 minutes each, both compulsory.',
      durationMin: 5, requiredWpmEn: 30, requiredWpmHi: 25,
      cascading: false, backspace: 'current', freeErrorPct: 0, penaltyPerExcess: 6,
      scoringMode: 'fixed-allowance', allowedMistakes: 5,
      note: 'Both languages are compulsory and qualifying: English 30 WPM and Hindi 25 WPM (Mangal Inscript or Kruti Dev 010), 5 minutes each. First 5 mistakes are free; every mistake beyond that removes the wrong word plus 5 correct words. Real test allows backspace in current + previous word; Nova allows current word only, so practice is stricter.',
      languages: ['en', 'hi'], testCount: 50,
      emblem: { initials: 'UP', color1: '#c2410c', color2: '#431407', icon: '📜' }
    },
    {
      id: 'kvs-nvs', name: 'KVS & NVS Typing Test', short: 'KVS & NVS',
      tagline: 'Kendriya and Navodaya Vidyalaya office typing practice.',
      durationMin: 10, requiredWpmEn: 35, requiredWpmHi: 30,
      cascading: false, backspace: 'on', freeErrorPct: 0, penaltyPerExcess: 1,
      scoringMode: 'error-limit', errorLimitPct: 7,
      note: 'KVS JSA standard: net 35 WPM English / 30 WPM Hindi, 10 minutes. NVS JSA in the 2025 CBSE notification table was lower (30/25 WPM) and a later corrigendum raised the qualification to 35/30 — check your call letter. The notification does not print a mistake limit; Nova checks errors up to 7% as practice guidance.',
      languages: ['en', 'hi'], testCount: 50,
      emblem: { initials: 'KVS', color1: '#a16207', color2: '#422006', icon: '🎓' }
    },
    {
      id: 'haryana-high-court', name: 'Haryana High Court Clerk Typing', short: 'Haryana HC',
      tagline: 'Punjab & Haryana High Court / SSSC Clerk typing — English 30 WPM in 10 minutes.',
      durationMin: 10, requiredWpmEn: 30, requiredWpmHi: 30,
      cascading: false, backspace: 'on', freeErrorPct: 0, penaltyPerExcess: 1,
      scoringMode: 'net-correct', errorLimitPct: 10,
      note: 'English only. Speed = (words typed - mistakes) / 10 and must reach 30 WPM; more than 10% mistakes disqualifies (older High Court notices; latest SSSC notices state the 30 WPM formula without printing a mistake limit). A separate spreadsheet test is also part of the Computer Proficiency Test.',
      languages: ['en'], testCount: 50,
      emblem: { initials: 'HC', color1: '#334155', color2: '#020617', icon: '⚖️' }
    },
    {
      id: 'bsf-hcm-hindi', name: 'BSF HCM Hindi Typing', short: 'BSF HCM Hindi',
      tagline: 'Hindi typing practice for BSF Head Constable Ministerial, 30 WPM.',
      durationMin: 10, requiredWpmEn: 35, requiredWpmHi: 30,
      cascading: false, backspace: 'off', freeErrorPct: 5, penaltyPerExcess: 10,
      fullMistakesOnly: true,
      languages: ['hi'], testCount: 50,
      emblem: { initials: 'हिं', color1: '#b91c1c', color2: '#7f1d1d', icon: '🇮🇳' }
    },
    {
      id: 'extra-tough', name: 'Extra Tough Challenge', short: 'Extra Tough',
      tagline: 'Practice challenge (not an official exam) — dense punctuation, numbers and long formal sentences for toppers.',
      durationMin: 10, requiredWpmEn: 35, requiredWpmHi: 30,
      cascading: false, backspace: 'off', freeErrorPct: 5, penaltyPerExcess: 10,
      languages: ['en'], testCount: 30,
      emblem: { initials: 'XT', color1: '#dc2626', color2: '#111827', icon: '🔥' }
    }
  ];

  function getExam(id) {
    for (var i = 0; i < EXAMS.length; i++) {
      if (EXAMS[i].id === id) return EXAMS[i];
    }
    return null;
  }

  /* ------------------------------------------------------------------ */
  /* Sentence banks (original, exam-style)                               */
  /* ------------------------------------------------------------------ */

  var EASY = [
    'India is a large country with many states and many languages.',
    'Good habits help a student learn fast and stay calm in exams.',
    'The sun rises in the east and sets in the west every day.',
    'Clean water is very important for the health of every family.',
    'A good teacher guides students with patience and kind words.',
    'Trees give us shade, fresh air, fruits and a green home.',
    'Hard work and honest practice always bring good results in life.',
    'The river flows through green fields and small quiet villages.',
    'Reading books daily improves our words, thoughts and general knowledge.',
    'Farmers work in the fields from early morning till late evening.',
    'A healthy body needs good food, clean water and daily exercise.',
    'Our school has a big ground, a library and bright classrooms.',
    'Time is precious, so we should use every hour with care.',
    'The train reached the station on time and passengers got down.',
    'Children love to play games with their friends in the park.',
    'Honesty is a great quality and it earns trust from everyone.',
    'The village road is now wide, smooth and safe for travel.',
    'We should keep our surroundings clean and throw waste in bins.',
    'Music makes the mind fresh and brings joy to every heart.',
    'A small seed grows into a big tree with sun and rain.',
    'The postman brings letters and parcels to our homes every day.',
    'Good friends help each other in times of need and trouble.',
    'The market opens early and people buy fresh fruits and vegetables.',
    'Learning a new skill needs practice, patience and strong will power.',
    'The moon shines brightly in the clear sky at night time.',
    'Our national flag has three colours and a blue wheel.',
    'Students should revise their lessons every day before going to sleep.',
    'A library is a quiet place full of useful and interesting books.',
    'The doctor advised the patient to rest and drink more water.',
    'Rain brings relief to farmers and fills ponds, wells and rivers.',
    'We must respect our elders and listen to their wise advice.',
    'The bus stopped near the school gate and students got in.',
    'Simple food, early sleep and morning walks keep us fit always.',
    'The farmer sows seeds in the field at the right season.',
    'Every citizen should follow traffic rules for safety on roads.',
    'A kind word can make a sad person smile once again.',
    'The children sang songs and danced happily on the school stage.',
    'Waste paper, plastic and glass should not be thrown in rivers.',
    'The old man told stories of his youth to his grandchildren.',
    'Practice makes typing fast, smooth and free from silly mistakes.',
    'The garden is full of roses, marigolds and sweet smelling flowers.',
    'We learn good manners at home, in school and in society.',
    'The horse runs fast and the cart moves slowly behind it.',
    'A good leader listens to people and works for their welfare.',
    'The winter morning was cold and fog covered the whole village.',
    'Students took part in sports, debates, quizzes and cultural programmes.',
    'The shopkeeper gave correct change and thanked the customer with a smile.',
    'We should save money regularly for our future needs and dreams.',
    'The bird built its nest on the branch of a tall tree.',
    'Clean habits at home keep diseases away from the whole family.',
    'The teacher wrote the lesson on the board in neat handwriting.',
    'Mountains, rivers, forests and plains make our country rich and beautiful.',
    'A true friend stands with us in both joy and sorrow.',
    'The workers finished the bridge before the start of the rains.',
    'We drink milk, eat fruits and take rest to stay strong.',
    'The library card helps students borrow books for home reading daily.',
    'Morning exercise keeps the mind active and the body full of energy.',
    'The village fair had stalls, swings, sweets and many happy children.',
    'We should plant more trees near roads, schools and public places.',
    'Success comes to those who work hard and never give up.'
  ];

  var MEDIUM = [
    'India is a land of great diversity where people of many religions, languages and cultures live together in harmony.',
    'Education is the strongest tool for building a bright future, and every child deserves equal opportunity to learn and grow.',
    'The government has launched several schemes to improve roads, schools, hospitals and drinking water facilities in rural areas.',
    'Regular physical exercise not only keeps the body fit but also improves concentration, memory and overall mental health.',
    'Agriculture remains the backbone of the Indian economy, providing livelihood to a large section of the rural population.',
    'A democratic system gives every citizen the right to vote and choose representatives who will work for public welfare.',
    'Clean and green surroundings are essential for healthy living, and citizens must take responsibility for keeping their locality clean.',
    'The Indian railway network connects distant cities and villages, making travel affordable and convenient for millions of passengers daily.',
    'Science and technology have changed the way we communicate, learn, travel and receive medical treatment in modern times.',
    'A good library in every school can develop reading habits among students and widen their knowledge beyond textbooks.',
    'Water conservation is the need of the hour because groundwater levels are falling rapidly in many parts of the country.',
    'The freedom struggle of India was led by great leaders who sacrificed their comforts for the independence of the nation.',
    'Small industries create employment in towns and villages and reduce the pressure of migration towards big metropolitan cities.',
    'Sports teach discipline, teamwork and patience, and they help young people build character along with physical strength and confidence.',
    'Digital services have made banking, bill payment and government work easier for people living even in remote villages.',
    'The constitution of India guarantees fundamental rights to all citizens and lays down duties that everyone should respect.',
    'Planting trees along roads and river banks helps control soil erosion, purify the air and provide shelter to birds.',
    'A balanced diet containing grains, pulses, vegetables, fruits and milk is necessary for the proper growth of children.',
    'Tourism promotes cultural exchange and creates jobs for local people in hotels, transport, handicrafts and guide services across states.',
    'Public transport reduces traffic congestion and air pollution, so cities should invest in buses, metro trains and cycle tracks.',
    'Honest and efficient administration is necessary for the success of any development programme meant for the common people.',
    'The monsoon rains are vital for Indian agriculture because a large part of farming still depends on seasonal rainfall.',
    'Women play an important role in every field today, from education and medicine to administration, sports and space research.',
    'Skill development programmes help young people learn trades and techniques that improve their chances of getting suitable employment.',
    'Historical monuments remind us of our rich heritage, and it is our duty to protect them for future generations.',
    'Renewable sources of energy like solar and wind power can reduce dependence on coal and protect the environment.',
    'A healthy society needs good hospitals, trained doctors, affordable medicines and awareness about cleanliness and preventive health care.',
    'The panchayat system strengthens democracy at the village level by involving local people in decisions about development works.',
    'Reading newspapers daily keeps students aware of national and international events and improves their language and general knowledge.',
    'Forests provide timber, medicines and habitat for wildlife, and their destruction can disturb the balance of nature badly.',
    'India has made remarkable progress in space research, launching satellites for communication, weather forecasting and navigation services.',
    'Cooperative societies help farmers get fair prices for their produce and protect them from exploitation by middlemen in markets.',
    'The right to education ensures free and compulsory schooling for children, which is a major step towards social equality.',
    'Yoga is an ancient practice of India that improves flexibility, reduces stress and promotes harmony between body and mind.',
    'Road safety depends on disciplined driving, proper signals, good roads and strict enforcement of traffic rules by authorities.',
    'Micro and small enterprises contribute significantly to exports and provide employment to skilled and unskilled workers in large numbers.',
    'The census provides valuable data about population, literacy and housing, which helps the government plan welfare schemes effectively.',
    'Rivers are the lifeline of agriculture and industry, yet pollution has made many of them unfit for drinking purposes.',
    'A teacher is not merely a provider of information but a guide who shapes the character and future of students.',
    'Information technology has created new opportunities for youth and transformed India into a major centre for software services.',
    'Disaster management requires timely warning, trained rescue teams and community awareness to reduce loss of life and property.',
    'The Indian economy is growing steadily, but inclusive growth is necessary so that benefits reach every section of society.',
    'Cultural festivals celebrated across India reflect unity in diversity and strengthen social bonds among people of different communities.',
    'Proper waste management through segregation and recycling can keep cities clean and convert waste into useful resources.',
    'A strong judiciary protects the rights of citizens and ensures that laws are applied fairly without fear or favour.',
    'Irrigation projects like dams and canals have helped farmers grow crops even in areas receiving very little rainfall.',
    'Mobile phones and the internet have connected villages with the world and opened new avenues for education and business.',
    'The armed forces guard our borders in difficult conditions and also help citizens during floods, earthquakes and other calamities.',
    'Financial literacy helps families save wisely, avoid unnecessary debt and plan for education, health and old age security.',
    'Traditional crafts and handloom products showcase the skill of Indian artisans and deserve support in national and global markets.',
    'Urbanisation brings opportunities but also creates challenges like housing shortage, traffic jams and pressure on water and sanitation.',
    'A disciplined student plans study time, revises regularly and takes proper rest, which leads to better performance in examinations.',
    'Wildlife sanctuaries and national parks protect endangered species and maintain ecological balance in forests, wetlands and grasslands of India.',
    'The postal system still serves remote areas where private courier services do not reach, connecting people across the country.',
    'Good governance requires transparency, accountability and prompt response to public grievances at every level of administration in the country.',
    'Air pollution in big cities harms the lungs of children and elders, making clean transport and green cover essential.',
    'Indian farmers are adopting modern techniques like drip irrigation and soil testing to increase yield with less water.',
    'Libraries, museums and cultural centres preserve knowledge and art, inspiring young minds to learn from the past and innovate.',
    'Self reliance in defence production strengthens national security and creates employment in research, manufacturing and allied industries across India.',
    'Every citizen should respect national symbols, protect public property and contribute towards the progress and unity of the country.'
  ];

  var HARD = [
    'The successful implementation of any welfare programme depends not merely upon adequate financial allocation but also upon transparent administration, timely monitoring and active participation of the intended beneficiaries at the grassroots level.',
    'Constitutional provisions relating to fundamental rights and directive principles together embody the vision of a just, equitable and democratic society in which individual liberty and collective welfare are carefully balanced.',
    'Sustainable development requires that economic growth be pursued without compromising the capacity of future generations to meet their own needs, particularly in relation to water, forests, soil and clean air.',
    'The transformation of rural India is being driven by improved connectivity, digital services, better educational facilities and expanding opportunities for non agricultural employment among educated young people in villages and small towns.',
    'Administrative reforms aimed at simplifying procedures, reducing discretionary powers and ensuring time bound delivery of public services can substantially improve citizens trust in government institutions at every level.',
    'Climate change poses a serious challenge to agriculture, coastal settlements and water security, necessitating coordinated action involving scientific research, community adaptation and responsible use of natural resources by all sections.',
    'A robust public health system must combine preventive care, early diagnosis, affordable treatment and health education, with particular attention to maternal health, child nutrition and control of communicable diseases.',
    'The preservation of linguistic diversity is essential to the cultural identity of India, since every language carries within it a distinctive heritage of literature, folklore, knowledge and community memory.',
    'Judicial independence, legislative accountability and a free press together constitute the institutional safeguards that protect democratic values and prevent the concentration of power in any single authority.',
    'Industrial policy must encourage innovation, skill formation and environmental responsibility while ensuring that small enterprises receive timely credit, technological support and access to wider domestic and international markets.',
    'Urban planning in rapidly expanding cities demands integrated attention to housing, public transport, drainage, waste management and green spaces, rather than piecemeal solutions that merely shift problems elsewhere.',
    'The effectiveness of education is measured not only by enrolment figures but also by learning outcomes, teacher competence, availability of infrastructure and the ability of students to apply knowledge creatively.',
    'Financial inclusion enables households to access banking, insurance and credit facilities through formal channels, thereby reducing dependence upon informal lenders and improving resilience against unforeseen economic shocks and emergencies.',
    'Biodiversity conservation is indispensable for ecological stability, as forests, wetlands and grasslands regulate climate, recharge groundwater, prevent soil erosion and sustain innumerable species of plants and animals.',
    'Decentralised governance through panchayats and municipalities can make development more responsive to local priorities, provided elected representatives receive adequate funds, functional autonomy and professional administrative support from higher authorities.',
    'Scientific temper, as envisaged by the constitution, encourages citizens to question superstition, evaluate evidence objectively and adopt rational approaches towards health, agriculture, environment and everyday decision making.',
    'The logistics sector plays a crucial role in economic competitiveness by reducing transportation costs, improving supply chain reliability and connecting producers in remote regions with consumers in distant markets.',
    'Gender equality in education, employment and political representation is not only a matter of social justice but also a prerequisite for harnessing the full productive potential of the nation.',
    'Water management must move beyond supply augmentation towards conservation, recycling, protection of catchment areas and equitable distribution among agricultural, domestic and industrial users during periods of scarcity.',
    'Heritage conservation requires a delicate balance between preserving historical authenticity and accommodating contemporary needs, supported by documentation, skilled craftsmanship and public awareness about the value of cultural assets.',
    'The digital economy has generated new forms of employment and entrepreneurship, although concerns regarding data privacy, cyber security and unequal access to technology require thoughtful regulatory attention.',
    'Disaster preparedness is considerably more effective than post disaster relief, because early warning systems, resilient infrastructure and community training can prevent loss of life and minimise damage to property.',
    'Agricultural research must focus upon climate resilient seeds, efficient irrigation, soil health and post harvest management so that farm incomes rise without placing unsustainable pressure upon natural resources.',
    'Public expenditure yields meaningful results only when schemes are designed with clear objectives, measurable outcomes, periodic evaluation and mechanisms for correcting deficiencies identified during implementation at the field level.',
    'The cooperative movement has demonstrated that collective organisation can empower small producers by improving bargaining strength, ensuring fair prices and facilitating access to credit, storage and marketing facilities.',
    'Energy security for a growing economy requires diversification of sources, improvement in transmission efficiency and rapid expansion of renewable capacity supported by storage technology and stable policy frameworks.',
    'Migration from rural to urban areas reflects both the attraction of better opportunities and the limitations of local employment, calling for balanced regional development and portable social security benefits.',
    'A credible system of examinations must ensure fairness, transparency and security while assessing not merely memorisation but comprehension, analytical ability and the capacity to apply concepts to unfamiliar situations.',
    'Nutrition security involves more than adequate food production; it also requires dietary diversity, clean drinking water, sanitation, maternal education and timely intervention for children showing signs of undernourishment.',
    'The judiciary, through interpretation of constitutional provisions, has expanded the understanding of rights relating to livelihood, education, environment and personal liberty in a changing social and economic context.',
    'Tourism development should respect local ecology and culture, distribute benefits among resident communities and avoid excessive commercialisation that could damage the very attractions visitors come to experience and appreciate.',
    'Skill development initiatives achieve lasting impact when training is aligned with industry requirements, supported by apprenticeships and accompanied by guidance that helps trainees secure and retain suitable employment.',
    'Environmental impact assessment serves as an important safeguard by examining the likely consequences of major projects and suggesting measures to prevent, mitigate or compensate for unavoidable ecological damage.',
    'The strength of a federation lies in cooperative relations between the union and the states, particularly in areas such as health, education, agriculture and disaster management requiring shared responsibility.',
    'Libraries and archives preserve the intellectual record of society and provide citizens with access to knowledge irrespective of income, location or formal educational background and social status.',
    'Road infrastructure development must be accompanied by rigorous safety engineering, maintenance planning and enforcement, since poorly designed highways can increase accidents despite improving speed and regional connectivity.',
    'Social security measures such as pensions, insurance and maternity benefits protect vulnerable households against destitution and enable them to participate more confidently in economic and social life.',
    'Innovation ecosystems flourish where universities, research institutions, industry and government collaborate, and where young entrepreneurs can obtain mentorship, finance and opportunities to test new ideas.',
    'The management of solid waste in Indian cities requires segregation at source, scientific processing, involvement of informal workers and strict prevention of dumping in water bodies and open spaces.',
    'Electoral participation by informed citizens is the foundation of representative democracy, and voter education must therefore emphasise ethical voting, awareness of rights and resistance to inducements.',
    'Forest rights and livelihood concerns of tribal communities must be addressed with sensitivity, recognising their traditional knowledge and their role as custodians of some of the richest ecosystems.',
    'Affordable housing policy should prioritise secure tenure, basic services and proximity to employment, because peripheral resettlement without transport and livelihood access often reproduces poverty in new locations.',
    'The quality of public discourse improves when claims are supported by evidence, opposing views are heard respectfully and institutions encourage reasoned debate rather than polarisation and personalised criticism.',
    'Groundwater depletion in intensively cultivated regions illustrates the consequences of subsidised energy, water intensive cropping patterns and weak regulation of extraction by individual users acting without collective restraint.',
    'Cultural diplomacy through literature, cinema, music and educational exchange can deepen mutual understanding between nations and create goodwill that complements formal political and economic engagement over time.',
    'Regulatory institutions must balance the promotion of competition and innovation with protection of consumer interests, financial stability and the prevention of monopolistic practices harmful to the wider economy.',
    'Inclusive education requires schools to accommodate children with disabilities through accessible infrastructure, trained teachers, assistive technology and an environment free from stigma, discrimination and unnecessary segregation.',
    'The informal economy provides livelihood to a vast number of workers, yet absence of written contracts and social protection leaves many exposed to income insecurity and occupational hazards.',
    'River rejuvenation programmes must address untreated sewage, industrial effluents, encroachment upon floodplains and reduced environmental flows, rather than concentrating solely upon beautification of selected urban stretches.',
    'Public procurement, when conducted transparently through competitive processes, can obtain value for money, encourage domestic manufacturing and reduce opportunities for corruption in the award of government contracts.',
    'Historical understanding enables citizens to appreciate the struggles through which rights were secured, institutions were built and a diverse people were united within a common constitutional framework.',
    'Mental health services deserve integration within primary health care, accompanied by efforts to reduce stigma and train community workers to identify distress and refer individuals for timely support.',
    'The demographic dividend will materialise only if young people receive quality education, relevant skills and productive employment, failing which a large youthful population may become a source of frustration.',
    'Cyber security has become integral to national security and economic stability, requiring protection of critical infrastructure, awareness among users and rapid response capabilities against increasingly sophisticated digital threats.',
    'Municipal finances need strengthening through rational user charges, efficient property tax collection and predictable transfers, so that urban local bodies can maintain services without excessive dependence upon borrowing.',
    'Scientific research in agriculture, medicine and materials can address developmental challenges, provided institutions enjoy academic freedom, adequate funding and mechanisms for translating discoveries into affordable public benefit.',
    'The dignity of labour must be recognised across occupations, with fair wages, safe working conditions and social respect extended equally to manual, technical, professional and care related work.',
    'Balanced regional development reduces distress migration, relieves pressure upon metropolitan infrastructure and ensures that citizens need not abandon their homes in search of basic education and employment.',
    'Accountability in administration is strengthened when decisions are recorded, reasons are communicated, grievances receive time bound responses and independent oversight mechanisms function without fear or favour.',
    'Ultimately, national progress should be judged by improvements in the quality of life of ordinary citizens, including health, education, security, opportunity and the freedom to pursue a meaningful life.'
  ];

  var EXTRA_TOUGH = [
    'On 15th August, 1947, India became independent; however, the Constitution (adopted on 26th November, 1949) came into force on 26th January, 1950.',
    'The committee reported that literacy had risen to 74.04% (Census, 2011), compared with only 64.83% in 2001 — an increase of nearly 9.21 percentage points.',
    'According to the survey, 68.5% of households owned a mobile phone; 42% had internet access, while merely 18.75% possessed a computer or laptop at home.',
    'The project, estimated at Rs. 12,450 crore, will be completed in three phases: Phase I (2026-27), Phase II (2027-29) and Phase III (2029-31).',
    '"Education is the manifestation of perfection already in man," said Swami Vivekananda (1863-1902); the statement is frequently quoted in examinations and public lectures.',
    'The train, scheduled to depart at 06:45 hrs. from Platform No. 9, was delayed by 2 hours 35 minutes owing to dense fog (visibility: below 50 metres).',
    'Exports grew by 14.6% in April-June, whereas imports rose by 9.8%; consequently, the trade deficit narrowed to $18.72 billion from $22.05 billion last year.',
    'Candidates must secure at least 35 w.p.m. in English (10,500 key depressions per hour) or 30 w.p.m. in Hindi (9,000 k.d.p.h.) to qualify.',
    'The reservoir, with a capacity of 1,240 million cubic metres, was filled to 87.5% of its level; authorities released 45,000 cusecs of water downstream.',
    'Dr. A.P.J. Abdul Kalam (1931-2015), former President of India, urged students: "Dream, dream, dream; dreams transform into thoughts, and thoughts result in action."',
    'The circular (No. F.12/8/2025-Estt., dated 03.03.2025) states that applications received after 5:30 p.m. on 31.03.2025 shall not be entertained under any circumstances.',
    'Rainfall during June-September was 92% of the long-period average; districts such as Barmer (-38%), Jaisalmer (-31%) and Bikaner (-27%) recorded substantial deficiencies.',
    'The examination will consist of 100 questions (25 each from English, Mathematics, Reasoning and General Knowledge), carrying 1 mark each, with negative marking of 0.25.',
    'India\'s population, estimated at 1.43 billion in 2023, surpassed that of China; nearly 65% of Indians are below 35 years of age.',
    'The budget allocated Rs. 2.11 lakh crore for education, Rs. 89,155 crore for health and Rs. 1.62 lakh crore for rural development (2025-26).',
    'At 8,848.86 metres, Mount Everest is the world\'s highest peak; Kangchenjunga (8,586 m), located partly in Sikkim, ranks third among the world\'s tallest mountains.',
    'The meeting, chaired by the District Magistrate, began at 11:00 a.m.; agenda items included: (i) flood preparedness, (ii) drinking water, (iii) road repairs and (iv) school infrastructure.',
    'Interest rates were reduced by 25 basis points (0.25%); thus, the repo rate declined from 6.50% to 6.25% with immediate effect from 07.02.2025.',
    'The satellite, weighing 2,250 kg., was placed in a 36,000 km. geostationary orbit; its expected mission life is approximately 12-15 years, officials confirmed.',
    '"Swaraj is my birthright and I shall have it," declared Bal Gangadhar Tilak (1856-1920), a statement that electrified the freedom movement across India.',
    'Approximately 58% of India\'s workforce is engaged in agriculture and allied activities, although the sector contributes only about 18-20% to the national G.D.P.',
    'The candidate scored 86 marks out of 100 (English: 13/20; Computer: 20/20; Reasoning: 18/20), yet normalisation may alter the final merit position considerably.',
    'Applications are invited for 1,274 posts (UR: 542; OBC: 338; SC: 196; ST: 98; EWS: 100) in various departments of the organisation.',
    'The highway, stretching 1,386 km. from Delhi to Mumbai, will reduce travel time from 24 hours to nearly 12 hours, i.e., by approximately 50%.',
    'Between 2000 and 2020, forest cover increased by 15,045 sq. km.; nevertheless, experts caution that quality (dense forest: 3.04%) matters more than mere quantity.',
    'The vaccine, administered in two doses (0.5 ml. each) at an interval of 28 days, demonstrated 78.6% efficacy against symptomatic infection during clinical trials.',
    'Prof. C.V. Raman (1888-1970) received the Nobel Prize in Physics in 1930 for his work on the scattering of light, popularly known as the "Raman Effect."',
    'The office memorandum clarified that casual leave (8 days), earned leave (30 days) and half-pay leave (20 days) would be credited as per existing rules.',
    'Solar capacity expanded from 2.63 GW in 2014 to over 85 GW in 2024; India now ranks among the world\'s top five solar power producers.',
    'The river, originating at an altitude of 3,892 metres, flows 2,525 km. through five states before joining the sea near the Bay of Bengal.',
    'According to NITI Aayog, multidimensional poverty declined from 24.85% (2015-16) to 14.96% (2019-21), lifting nearly 13.5 crore people out of poverty.',
    'The flight (AI-864) departed at 21:40 hrs., arrived 55 minutes late at 00:35 hrs., and passengers were provided refreshments worth Rs. 350 each.',
    'Candidates belonging to SC/ST/OBC categories must submit certificates in the prescribed format (Annexure-II), duly signed by a competent authority not below the rank of Tehsildar.',
    'The dam, measuring 1.2 km. in length and 88.5 metres in height, irrigates 4.75 lakh hectares and generates 1,450 MW of hydroelectric power annually.',
    '"Do or Die," Mahatma Gandhi proclaimed on 8th August, 1942, launching the Quit India Movement; within hours, most Congress leaders were arrested by the British.',
    'Unemployment among youth (15-29 years) stood at 10.2% in urban areas, whereas the corresponding figure for rural areas was comparatively lower at 7.8%.',
    'The museum, established in 1949, houses over 2,00,000 artefacts, including manuscripts (12,400), sculptures (8,750), paintings (6,300) and coins dating back to 600 B.C.',
    'Section 21(1) of the Act provides that every child aged 6-14 years shall have the right to free and compulsory education in a neighbourhood school.',
    'The company\'s revenue increased to Rs. 48,372 crore (up 11.4% year-on-year), while net profit declined by 6.2% to Rs. 3,918 crore during the quarter.',
    'At a speed of 35 w.p.m., a candidate types roughly 1,750 words in 50 minutes; accuracy, however, determines whether errors exceed the permissible 5% limit.',
    'The cyclone, with wind speeds of 165-175 km./hour (gusting to 195 km./hour), made landfall near the coast at approximately 3:30 p.m. on 26th May.',
    'India won 7 medals at the Tokyo Olympics (2020): 1 gold, 2 silver and 4 bronze — its best-ever performance at that time.',
    'The treaty, signed on 2nd July, 1972 at Shimla, committed both nations to resolving differences peacefully; nevertheless, relations remained strained during subsequent decades.',
    'Groundwater extraction reached 239.16 billion cubic metres, representing 60.08% of annual replenishable resources; Punjab (163.76%), Haryana (134.91%) and Rajasthan (151.07%) exceeded safe limits.',
    'The notice read: "All employees (including contractual staff) must report by 09:15 a.m. sharp; latecomers will be marked absent (half-day) without prior intimation."',
    'Temperatures soared to 47.6 degrees Celsius in Sri Ganganagar, 46.9 degrees in Churu and 45.8 degrees in Delhi, exceeding normal levels by 4-6 degrees.',
    'The university offers 214 programmes across 16 faculties; admissions (2025-26) will be based upon CUET scores, subject to minimum eligibility of 50% marks.',
    'Dr. B.R. Ambedkar (1891-1956), chairman of the Drafting Committee, presented the Constitution to the Constituent Assembly; it contains 395 articles, 22 parts and 12 schedules.',
    'Rice production was estimated at 135.75 million tonnes, wheat at 112.74 million tonnes and pulses at 26.05 million tonnes during the agricultural year 2023-24.',
    'The bridge, costing Rs. 3,200 crore, spans 5.75 km. across the river; its 32 piers (each 4.5 metres in diameter) withstand floods of exceptional intensity.',
    'According to Article 370\'s history, special provisions applied to Jammu and Kashmir until 5th August, 2019, when Parliament approved significant constitutional changes through resolutions.',
    'The survey covered 1,52,384 households in 28 states and 8 Union Territories; margin of error was plus/minus 2.1% at a 95% confidence level.',
    'Speed limits were revised: cars (80 km./hour), buses (65 km./hour), trucks (60 km./hour) and two-wheelers (50 km./hour) within municipal limits, effective 01.04.2025.',
    '"Arise, awake and stop not till the goal is reached," exhorted Swami Vivekananda, whose Chicago address (11th September, 1893) introduced Hindu philosophy to the West.',
    'The fund, launched with a corpus of Rs. 10,000 crore, will support 10,000 start-ups over five years; 42% of beneficiaries, notably, are women entrepreneurs.',
    'Between 1951 and 2011, urban population rose from 17.29% to 31.16%; projections suggest it may approach 40% by 2036, intensifying infrastructure pressures considerably.',
    'The examination centre (Govt. Boys Hr. Sec. School, Jawahar Nagar) reported candidates at 11:00 a.m.; gates closed at 12:40 p.m., twenty minutes before commencement.',
    'Exports of pharmaceuticals reached $27.85 billion, engineering goods $107.04 billion and petroleum products $84.16 billion during the financial year ending 31st March, 2024.',
    'The committee recommended: (a) digitisation of records (within 6 months), (b) training of 4,500 officials, (c) monthly audits and (d) grievance disposal within 21 working days.',
    'With 28 states, 8 Union Territories, 22 scheduled languages and over 19,500 dialects, India exemplifies unity in diversity — a phrase aptly describing its civilisational character.'
  ];

  var HINDI_BANK = [
    'भारत एक विशाल देश है जहाँ अनेक भाषाएँ धर्म और संस्कृतियाँ एक साथ मिलकर रहती हैं।',
    'शिक्षा मनुष्य के जीवन को उज्ज्वल बनाती है और उसे सही दिशा में आगे बढ़ने की शक्ति देती है।',
    'किसान हमारे देश की रीढ़ है क्योंकि वह खेतों में परिश्रम करके सबके लिए अन्न उत्पन्न करता है।',
    'स्वच्छ जल और शुद्ध वायु प्रत्येक नागरिक के स्वास्थ्य के लिए अत्यंत आवश्यक हैं।',
    'विद्यार्थी को नियमित रूप से अध्ययन करना चाहिए तथा समय का सदुपयोग करना सीखना चाहिए।',
    'पेड़ पौधे पर्यावरण को संतुलित रखते हैं और वर्षा लाने में भी महत्वपूर्ण भूमिका निभाते हैं।',
    'हमारा संविधान सभी नागरिकों को समान अधिकार देता है तथा कर्तव्यों का पालन करने की प्रेरणा देता है।',
    'गाँवों में सड़क बिजली और पानी की सुविधा पहुँचने से लोगों का जीवन सरल हो गया है।',
    'खेल कूद से शरीर स्वस्थ रहता है और मन में अनुशासन तथा आत्मविश्वास की भावना बढ़ती है।',
    'पुस्तकालय ज्ञान का भंडार है जहाँ विद्यार्थी विभिन्न विषयों की पुस्तकें पढ़कर अपना ज्ञान बढ़ाते हैं।',
    'सरकार ने गरीब परिवारों के कल्याण के लिए अनेक योजनाएँ आरंभ की हैं जिनका लाभ लाखों लोगों को मिल रहा है।',
    'नदियाँ कृषि और उद्योग के लिए जीवन रेखा हैं इसलिए उन्हें प्रदूषण से बचाना हमारा कर्तव्य है।',
    'महिला शिक्षा समाज की प्रगति के लिए आवश्यक है क्योंकि शिक्षित माता पूरे परिवार को शिक्षित बनाती है।',
    'विज्ञान और तकनीक ने मानव जीवन को सरल बनाया है किंतु इनका उपयोग विवेकपूर्वक करना चाहिए।',
    'रेल यात्रा भारत में परिवहन का सबसे सस्ता और सुविधाजनक साधन मानी जाती है।',
    'स्वतंत्रता संग्राम में अनेक वीरों ने अपने प्राणों का बलिदान देकर देश को आज़ादी दिलाई थी।',
    'स्वास्थ्य के लिए संतुलित आहार नियमित व्यायाम और पर्याप्त नींद अत्यंत आवश्यक हैं।',
    'डिजिटल सेवाओं के कारण बैंक और सरकारी कार्य अब घर बैठे आसानी से हो जाते हैं।',
    'पंचायत व्यवस्था गाँव के विकास में स्थानीय लोगों की भागीदारी सुनिश्चित करती है।',
    'हमें अपने आसपास स्वच्छता बनाए रखनी चाहिए और कचरा निर्धारित स्थान पर ही डालना चाहिए।',
    'युवा शक्ति किसी भी राष्ट्र की सबसे बड़ी पूंजी होती है यदि उसे सही मार्गदर्शन मिले।',
    'कुटीर उद्योग गाँवों और कस्बों में रोजगार के अवसर उत्पन्न करते हैं तथा पलायन को रोकते हैं।',
    'जल संरक्षण आज की सबसे बड़ी आवश्यकता है क्योंकि भूजल स्तर निरंतर घटता जा रहा है।',
    'भारतीय संस्कृति में अतिथि को देवता के समान सम्मान देने की प्राचीन परंपरा रही है।',
    'सड़क सुरक्षा के लिए यातायात नियमों का पालन करना प्रत्येक चालक का दायित्व है।',
    'सौर ऊर्जा पर्यावरण के अनुकूल है और इससे बिजली की समस्या का स्थायी समाधान संभव है।',
    'अच्छा शिक्षक केवल ज्ञान नहीं देता बल्कि विद्यार्थियों के चरित्र का निर्माण भी करता है।',
    'हमारे सैनिक कठिन परिस्थितियों में सीमा की रक्षा करते हैं तथा आपदा के समय नागरिकों की सहायता करते हैं।',
    'बचत की आदत परिवार को भविष्य की कठिनाइयों से सुरक्षा प्रदान करती है।',
    'ऐतिहासिक स्मारक हमारी समृद्ध विरासत की पहचान हैं और उनकी रक्षा करना हम सबका कर्तव्य है।',
    'मोबाइल और इंटरनेट ने दूर दराज के गाँवों को भी पूरे विश्व से जोड़ दिया है।',
    'योग भारत की प्राचीन विद्या है जो शरीर और मन दोनों को स्वस्थ रखती है।',
    'महिलाएँ आज शिक्षा चिकित्सा प्रशासन खेल और विज्ञान हर क्षेत्र में आगे बढ़ रही हैं।',
    'कौशल विकास कार्यक्रम युवाओं को रोजगार प्राप्त करने में सहायता प्रदान करते हैं।',
    'वर्षा ऋतु में खेत हरे भरे हो जाते हैं और किसानों के चेहरे पर प्रसन्नता छा जाती है।',
    'न्यायपालिका नागरिकों के अधिकारों की रक्षा करती है और कानून का समान पालन सुनिश्चित करती है।',
    'हमें राष्ट्रीय संपत्ति की रक्षा करनी चाहिए तथा देश की एकता बनाए रखनी चाहिए।',
    'अस्पतालों में स्वच्छता और समय पर उपचार रोगियों के लिए अत्यंत महत्वपूर्ण है।',
    'छोटे उद्योग निर्यात बढ़ाने और रोजगार देने में महत्वपूर्ण योगदान देते हैं।',
    'समाचार पत्र पढ़ने से विद्यार्थियों का सामान्य ज्ञान और भाषा कौशल दोनों बढ़ते हैं।',
    'वन्य जीवों की रक्षा के लिए अभयारण्यों और राष्ट्रीय उद्यानों की स्थापना की गई है।',
    'ईमानदारी और परिश्रम से किया गया कार्य अंततः सफलता अवश्य दिलाता है।',
    'बच्चों को बचपन से ही अच्छे संस्कार और नैतिक मूल्यों की शिक्षा देनी चाहिए।',
    'नगरों में बढ़ती जनसंख्या के कारण आवास यातायात और जल की समस्याएँ बढ़ रही हैं।',
    'सहकारी समितियाँ किसानों को उचित मूल्य दिलाने में सहायता करती हैं।',
    'हमें अपने माता पिता और गुरुजनों का सम्मान करना चाहिए क्योंकि वे हमारे मार्गदर्शक हैं।',
    'पर्यटन से स्थानीय लोगों को रोजगार मिलता है और सांस्कृतिक आदान प्रदान भी बढ़ता है।',
    'नियमित अभ्यास से टंकण गति बढ़ती है और त्रुटियों में निरंतर कमी आती है।'
  ];

  var BANKS = {
    easy: EASY,
    medium: MEDIUM,
    hard: HARD,
    extraTough: EXTRA_TOUGH,
    hindi: HINDI_BANK
  };

  /* ------------------------------------------------------------------ */
  /* Lessons                                                             */
  /* ------------------------------------------------------------------ */

  var LESSONS = [
    {
      id: 'home-row-1', title: 'Home Row Basics', description: 'Place fingers on A S D F and J K L ; and type without looking down.',
      drills: [
        { title: 'Left hand home keys', text: 'asdf asdf asdf fdsa fdsa asdf asdf fdsa asdf fdsa asdf asdf fdsa fdsa asdf' },
        { title: 'Right hand home keys', text: 'jkl; jkl; jkl; ;lkj ;lkj jkl; jkl; ;lkj jkl; ;lkj jkl; jkl; ;lkj ;lkj jkl;' },
        { title: 'Both hands together', text: 'asdf jkl; asdf jkl; fdsa ;lkj asdf jkl; fdsa ;lkj asdf jkl; fdsa ;lkj asdf jkl;' },
        { title: 'Home row words', text: 'ask dad fall sad lad flask salad glass class ask dad fall sad lad flask salad' }
      ]
    },
    {
      id: 'home-row-2', title: 'Home Row Words', description: 'Build real words using only home-row letters, with G and H in the middle.',
      drills: [
        { title: 'Adding G and H', text: 'fgf jhj fgf jhj gag hah gag hah fgf jhj gag hah fgf jhj gag hah fgf jhj' },
        { title: 'Short words', text: 'has had gas sag lag flag glad shall flash dash hall gall has had gas sag lag' },
        { title: 'Word pairs', text: 'glad flag hall dash shall flash salad flask glass class glad flag hall dash shall' },
        { title: 'Simple lines', text: 'a glad lad has a flag; a sad dad shall dash; all lads shall flash a glad flag' }
      ]
    },
    {
      id: 'top-row', title: 'Top Row Keys', description: 'Reach up to Q W E R T and Y U I O P, then return to the home row.',
      drills: [
        { title: 'Left top row', text: 'qwer qwer rewq rewq qwer rewq qwer qwer rewq rewq qwer rewq qwer rewq qwer rewq' },
        { title: 'Right top row', text: 'yuiop yuiop poiuy poiuy yuiop poiuy yuiop poiuy yuiop poiuy yuiop poiuy yuiop' },
        { title: 'Top row words', text: 'type writer quiet power your report poetry tower upper type writer quiet power your' },
        { title: 'Mixed practice', text: 'we type your report quite powerfully; our quiet writer typed poetry; power your typewriter' }
      ]
    },
    {
      id: 'bottom-row', title: 'Bottom Row Keys', description: 'Reach down to Z X C V B and N M , . / without moving your wrists.',
      drills: [
        { title: 'Left bottom row', text: 'zxcv zxcv vcxz vcxz zxcv vcxz zxcv vcxz zxcv zxcv vcxz vcxz zxcv vcxz zxcv' },
        { title: 'Right bottom row', text: 'bnm, bnm, ,mnb ,mnb bnm, ,mnb bnm, ,mnb bnm, bnm, ,mnb ,mnb bnm, ,mnb bnm,' },
        { title: 'Bottom row words', text: 'van cab box zinc cave name man banana convex van cab box zinc cave name man' },
        { title: 'Mixed practice', text: 'a brave man can move a van; zinc boxes came by cab; name every cave and valley' }
      ]
    },
    {
      id: 'all-letters', title: 'All Letters Together', description: 'Combine every row into smooth words and short everyday sentences.',
      drills: [
        { title: 'Common words', text: 'the of and to in is you that it he was for on are as with his they this have' },
        { title: 'Exam words', text: 'exam typing speed accuracy practice result candidate selection merit paper centre report admit card' },
        { title: 'Short sentences', text: 'practice every day and your speed will grow. type with care and never look at the keys.' },
        { title: 'Longer lines', text: 'a good typist keeps fingers on the home row, sits straight, and types with calm and steady rhythm' }
      ]
    },
    {
      id: 'numbers-punctuation', title: 'Numbers and Punctuation', description: 'Master the number row and common punctuation used in exam passages.',
      drills: [
        { title: 'Number row', text: '12345 67890 12345 67890 09876 54321 13579 24680 12345 67890 09876 54321 13579 24680' },
        { title: 'Dates and figures', text: 'on 15 august 1947 india became free; in 1950 the constitution came into force on 26 january' },
        { title: 'Punctuation drill', text: 'wait, listen; read carefully: "type slowly, type surely." is it ready? yes, it is ready now!' },
        { title: 'Mixed figures', text: '35 words per minute, 10 minutes, 5 percent errors, 100 marks, 50 tests and 1 goal' }
      ]
    },
    {
      id: 'capital-letters', title: 'Capital Letters', description: 'Use the opposite Shift key for capitals in names, places and sentence starts.',
      drills: [
        { title: 'Names and places', text: 'India Delhi Mumbai Kolkata Chennai Bengaluru Hyderabad Pune Jaipur Lucknow Patna Bhopal Indore Surat Nagpur' },
        { title: 'Sentence starts', text: 'The sun rises early. Birds sing sweetly. Students reach school on time. Teachers guide them with care.' },
        { title: 'Titles and offices', text: 'Head Constable, District Magistrate, Chief Minister, Prime Minister, President of India, Governor, Superintendent of Police' },
        { title: 'Mixed capitals', text: 'BSF and CRPF guard our borders; SSC conducts exams for CGL and CHSL posts across India.' }
      ]
    },
    {
      id: 'speed-accuracy', title: 'Speed with Accuracy', description: 'Exam-style lines to build rhythm: accuracy first, speed will follow.',
      drills: [
        { title: 'Steady rhythm', text: 'slow and steady typing with full accuracy is better than fast typing full of errors and corrections' },
        { title: 'Exam mindset', text: 'read a few words ahead, keep your eyes on the passage, and let your fingers follow the rhythm' },
        { title: 'Daily discipline', text: 'thirty minutes of honest practice every single day can change your result within a few short weeks' },
        { title: 'Final drill', text: 'believe in your preparation, stay calm in the examination hall, and type each word with complete confidence' }
      ]
    }
  ];

  /* ------------------------------------------------------------------ */
  /* Short speed texts (60-90 words)                                     */
  /* ------------------------------------------------------------------ */

  var SPEED_TEXTS = [
    {
      id: 'speed-morning', title: 'A Morning Walk',
      text: 'A morning walk is a simple habit with great benefits. Fresh air fills the lungs, the mind becomes calm, and the body feels light and active. People of all ages can walk in a park, on a village road, or around their own locality. Regular walking controls weight, improves sleep, and keeps the heart strong. Start with fifteen minutes daily and increase slowly. Carry water, wear comfortable shoes, and enjoy the peaceful start of your day.'
    },
    {
      id: 'speed-library', title: 'The School Library',
      text: 'A school library is a treasure house of knowledge. Rows of books on science, history, geography, stories and poems wait silently for young readers. Students visit the library to read, borrow books, and prepare notes for their lessons. A good librarian guides them towards useful and interesting titles. Reading in a quiet library builds concentration and vocabulary. Every school should protect library hours, because books read in childhood often shape the dreams and character of a whole lifetime.'
    },
    {
      id: 'speed-farmer', title: 'The Hardworking Farmer',
      text: 'The farmer wakes before sunrise and walks to his fields with hope in his heart. He prepares the soil, sows seeds at the right season, and watches the sky for rain. Through heat, cold and long waiting, he protects his crop from pests and animals. When golden grain finally fills his storehouse, his tired face glows with quiet satisfaction. Every meal on our plate carries the story of a farmer and his endless patience and labour.'
    },
    {
      id: 'speed-internet', title: 'Internet in Villages',
      text: 'The internet has reached villages that once waited weeks for a single letter. Students now watch lessons on mobile phones, farmers check market prices before selling crops, and families speak face to face with relatives working far away. Government services, banking and railway booking are available without long journeys to the city. Used wisely, this small screen in every pocket can bring education, income and opportunity to the most remote corner of our country.'
    },
    {
      id: 'speed-typing', title: 'Why Practice Typing',
      text: 'Typing is no longer only an office skill; it is a gateway to government jobs for lakhs of young aspirants. Every day of honest practice adds speed, rhythm and confidence to your fingers. Begin slowly with full accuracy, sit with a straight back, and keep your eyes on the passage instead of the keyboard. Small daily improvements, repeated patiently for a few weeks, can transform a nervous beginner into a calm and successful candidate.'
    },
    {
      id: 'speed-river', title: 'Our Rivers',
      text: 'Rivers have nourished Indian civilisation for thousands of years. They water our fields, fill our wells, carry boats, and support forests and wildlife along their banks. Great cities grew beside rivers because people understood their value. Today, plastic, sewage and factory waste threaten these lifelines. Protecting a river is not only the duty of governments; every citizen who avoids polluting its banks helps preserve water for children yet unborn.'
    },
    {
      id: 'speed-sports', title: 'Value of Sports',
      text: 'Sports teach lessons that no classroom can fully provide. A player learns discipline from daily training, patience from defeat, and humility from victory. Team games show the value of trust, coordination and shared responsibility. Regular play also keeps the body fit and the mind fresh for studies. Schools should give sports the same respect as books, because a healthy and confident student usually performs better in every field of life.'
    },
    {
      id: 'speed-trees', title: 'Plant a Tree',
      text: 'Planting a tree is one of the easiest gifts we can give to the future. A small sapling, watered and protected for a few years, grows into shade for travellers, homes for birds, and clean air for everyone nearby. Trees hold the soil during heavy rain and cool the surroundings in summer. If every student plants one tree each year and cares for it sincerely, our towns and villages will become greener within a generation.'
    }
  ];

  /* ------------------------------------------------------------------ */
  /* Hindi passages (Devanagari, 120-200 words each)                     */
  /* Assembled deterministically from the Hindi sentence bank so word    */
  /* counts stay in range; titles are fixed.                             */
  /* ------------------------------------------------------------------ */

  var HINDI_PASSAGE_TITLES = [
    'भारत की एकता', 'शिक्षा का महत्व', 'किसान और कृषि', 'पर्यावरण संरक्षण',
    'युवा शक्ति', 'स्वास्थ्य और स्वच्छता', 'डिजिटल भारत', 'हमारे वीर सैनिक'
  ];

  var HINDI_PASSAGES = HINDI_PASSAGE_TITLES.map(function (title, i) {
    return {
      id: 'hindi-' + (i + 1),
      title: title,
      text: buildFromBank(HINDI_BANK, 'hindi-passage-' + (i + 1), 150)
    };
  });

  /* ------------------------------------------------------------------ */
  /* Steno dictations                                                    */
  /* ------------------------------------------------------------------ */

  var STENO_DICTATIONS = [
    { id: 'steno-en-80-1', title: 'English Dictation 80 WPM — Set 1', speedWpm: 80, lang: 'en', text: buildFromBank(MEDIUM, 'steno-en-80-1', 320) },
    { id: 'steno-en-80-2', title: 'English Dictation 80 WPM — Set 2', speedWpm: 80, lang: 'en', text: buildFromBank(MEDIUM, 'steno-en-80-2', 320) },
    { id: 'steno-en-100-1', title: 'English Dictation 100 WPM — Set 1', speedWpm: 100, lang: 'en', text: buildFromBank(MEDIUM.concat(HARD), 'steno-en-100-1', 400) },
    { id: 'steno-en-100-2', title: 'English Dictation 100 WPM — Set 2', speedWpm: 100, lang: 'en', text: buildFromBank(MEDIUM.concat(HARD), 'steno-en-100-2', 400) },
    { id: 'steno-en-120-1', title: 'English Dictation 120 WPM — Set 1', speedWpm: 120, lang: 'en', text: buildFromBank(HARD, 'steno-en-120-1', 480) },
    { id: 'steno-en-120-2', title: 'English Dictation 120 WPM — Set 2', speedWpm: 120, lang: 'en', text: buildFromBank(HARD, 'steno-en-120-2', 480) },
    { id: 'steno-hi-80-1', title: 'हिंदी श्रुतलेख 80 शब्द प्रति मिनट — सेट 1', speedWpm: 80, lang: 'hi', text: buildFromBank(HINDI_BANK, 'steno-hi-80-1', 320) },
    { id: 'steno-hi-100-1', title: 'हिंदी श्रुतलेख 100 शब्द प्रति मिनट — सेट 1', speedWpm: 100, lang: 'hi', text: buildFromBank(HINDI_BANK, 'steno-hi-100-1', 400) }
  ];

  /* ------------------------------------------------------------------ */
  /* Daily-news style typing matter (BSF HCM oriented, original)         */
  /* ------------------------------------------------------------------ */

  var NEWS = [
    {
      id: 'news-1', title: 'Border Forces Strengthen Winter Preparedness',
      body: 'Security forces deployed along the northern and western borders have strengthened winter preparedness measures, officials said on Monday. Additional supplies of warm clothing, fuel and medicines have been stocked at forward posts, while patrol parties have been equipped with improved communication devices. Senior officers reviewed road connectivity and medical evacuation arrangements during a visit to border areas. The forces stated that surveillance has been intensified through modern sensors and regular night patrolling. Local villagers were also briefed about emergency contact numbers, and medical camps were organised in remote settlements as part of community outreach programmes.'
    },
    {
      id: 'news-2', title: 'Recruitment Drive Draws Thousands of Aspirants',
      body: 'Thousands of young aspirants from across the country have applied for ministerial posts in central armed police forces, reflecting growing interest in government service. Candidates are preparing for written examinations, physical tests and typing skill assessments. Coaching centres in small towns report increased enrolment, while many students depend upon free online material and mobile applications for practice. Officials advised applicants to rely only upon official notifications for dates and eligibility conditions, and warned against fraudulent agents promising selection in exchange for money. Transparent, computer based processes, they said, ensure merit based recruitment for every deserving candidate.'
    },
    {
      id: 'news-3', title: 'New Roads Improve Connectivity in Border Villages',
      body: 'Construction of new roads and bridges in border districts has improved connectivity for villages that earlier remained cut off during winter months. Residents can now reach hospitals, schools and markets with far greater ease. Transport of agricultural produce has become cheaper, and children no longer miss classes for weeks because of blocked routes. Engineers stated that bridges have been designed to withstand heavy snowfall and flash floods. Local representatives welcomed the development and requested improved mobile network coverage, so that students in remote valleys can access online education without interruption.'
    },
    {
      id: 'news-4', title: 'Youth Urged to Build Digital Skills',
      body: 'Experts at a career guidance programme urged young people to build digital skills along with traditional education. Typing, computer operation, data entry and basic accounting were described as essential abilities for office posts in government departments. Speakers noted that many aspirants clear written examinations but lose selection during skill tests due to insufficient practice. Students were advised to practise daily, maintain accuracy before chasing speed, and attempt mock tests under examination conditions. Free learning resources, they added, have made quality preparation possible even for candidates from economically weaker families.'
    },
    {
      id: 'news-5', title: 'Medical Camps Held in Remote Areas',
      body: 'Free medical camps were organised in remote border villages this week, providing check ups, medicines and health advice to hundreds of residents. Doctors examined patients suffering from seasonal illness, joint pain and eye problems, while children received nutritional guidance. Women were counselled about maternal health and the importance of institutional delivery. Officials said such camps strengthen trust between security forces and local communities. Villagers expressed gratitude and requested that specialist doctors visit at regular intervals, since the nearest district hospital requires a long and difficult journey through mountainous terrain.'
    },
    {
      id: 'news-6', title: 'Sports Meet Promotes Fitness Among Youth',
      body: 'A district level sports meet concluded with enthusiastic participation from schools and youth clubs of surrounding villages. Events included athletics, volleyball, kabaddi and tug of war, drawing large crowds despite cold weather. Winners received medals and certificates from senior officers, who encouraged students to balance studies with physical fitness. Coaches observed that regular sports improve discipline and confidence, qualities essential for uniformed services. The organisers announced that a new playground with basic facilities would be developed near the school, so that talented rural players receive proper training throughout the year.'
    },
    {
      id: 'news-7', title: 'Weather Advisory Issued for Hill Districts',
      body: 'The meteorological department has issued a weather advisory for hill districts, forecasting snowfall and a sharp fall in temperature during the coming days. Travellers have been advised to check road conditions before beginning their journey and to carry warm clothing, food and essential medicines. District administration stated that snow clearance machines have been stationed at vulnerable points and control rooms will function round the clock. Farmers were advised to protect livestock and stored fodder, while students appearing in examinations were asked to leave early and keep official helpline numbers saved in their mobile phones.'
    }
  ];


  /*
   * dailyNews(dateStr) -> [3 items]
   * Date-seeded rotation of the news-matter pool: every student sees the
   * same 3 news passages on a date, and the selection changes daily
   * automatically — no manual upload needed after deploy.
   */
  function dailyNews(dateStr) {
    var rand = rngFor('daily-news:' + String(dateStr || ''));
    var pool = NEWS.slice();
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    return pool.slice(0, 3);
  }

  /* ------------------------------------------------------------------ */
  /* Games + notice                                                      */
  /* ------------------------------------------------------------------ */

  var GAMES = {
    wordRainWords: [
      'typing', 'speed', 'accuracy', 'practice', 'keyboard', 'finger', 'rhythm', 'focus',
      'exam', 'result', 'merit', 'candidate', 'selection', 'border', 'soldier', 'discipline',
      'india', 'village', 'school', 'teacher', 'student', 'library', 'river', 'mountain',
      'garden', 'morning', 'evening', 'journey', 'courage', 'honesty', 'patience', 'success',
      'future', 'dream', 'effort', 'talent', 'wisdom', 'health', 'energy', 'computer',
      'internet', 'mobile', 'office', 'letter', 'report', 'notice', 'record', 'training',
      'uniform', 'parade', 'duty', 'honour', 'service', 'nation', 'flag', 'victory',
      'challenge', 'champion', 'passage', 'perfect'
    ],
    fallingLetters: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  };

  var NOTICE_DEFAULT = {
    title: 'BSF HCM Result Update',
    body: 'Written result awaited; normalisation is in process. Typing/skill-test date will be announced after the result — keep practising daily. Official updates only on bsf.gov.in.',
    date: '2026-12-30'
  };


  /* ------------------------------------------------------------------ */
  /* Exam signature matter (v1.8.0)                                      */
  /* Every exam folder carries its own signature sentences, woven into   */
  /* every pre-existing test and every daily passage of that exam, so    */
  /* the matter (and therefore the PDF) of one exam can never match      */
  /* another exam's, even when the shared sentence bank overlaps.        */
  /* ------------------------------------------------------------------ */

  var EXAM_SIGNATURES = {
    'bsf-hcm': [
      'The Border Security Force guards the international border in snow, desert, river and forest, and its ministerial staff keep every record ready for the nation.',
      'A BSF Head Constable Ministerial must type border reports, duty rosters and leave applications with complete accuracy and without delay.'
    ],
    'crpf-hcm': [
      'The Central Reserve Police Force is deployed across the country for internal security, elections and disaster relief whenever the nation calls.',
      'A CRPF Head Constable Ministerial prepares deployment orders, movement details and company records where one missing word can change the whole meaning.'
    ],
    'jkssb-junior-assistant': [
      'The Jammu and Kashmir Services Selection Board recruits Junior Assistants for government departments across the Union Territory, from Jammu to Kashmir and every district in between.',
      'A JKSSB Junior Assistant prepares official files, noting, drafts and departmental records, and the type test carries twenty marks in the final merit list.'
    ],
    'cisf-hcm': [
      'The Central Industrial Security Force protects airports, metro stations, power plants and other vital installations of the country.',
      'A CISF Head Constable Ministerial maintains duty charts, gate passes and security registers for thousands of personnel every single day.'
    ],
    'itbp-hcm': [
      'The Indo Tibetan Border Police guards the high Himalayan frontier where soldiers serve in extreme cold, thin air and difficult mountain terrain.',
      'An ITBP Head Constable Ministerial types high altitude post reports, ration indents and medical evacuation records with steady and careful hands.'
    ],
    'ssb-hcm': [
      'The Sashastra Seema Bal guards the open borders with Nepal and Bhutan and works closely with the people living in border villages.',
      'An SSB Head Constable Ministerial prepares border village surveys, civic action reports and battalion correspondence in neat and correct language.'
    ],
    'delhi-police-hcm': [
      'Delhi Police serves the national capital, handling law and order, traffic, women safety and the daily problems of millions of citizens.',
      'A Delhi Police Head Constable Ministerial types daily diary entries, court files and district orders where speed and accuracy both matter equally.'
    ],
    'ssc-cgl': [
      'The Staff Selection Commission conducts the Combined Graduate Level examination for posts in ministries, departments and offices across India.',
      'An SSC CGL candidate appearing for the data entry speed test must copy official matter exactly as printed, letter by letter and number by number.'
    ],
    'ssc-chsl': [
      'The SSC Combined Higher Secondary Level examination recruits lower division clerks, data entry operators and postal assistants for government offices.',
      'An SSC CHSL typing candidate should practise formal letters, notices and office paragraphs until the fingers move without looking at the keyboard.'
    ],
    'dsssb': [
      'The Delhi Subordinate Services Selection Board recruits staff for the Government of Delhi, its schools, hospitals and municipal bodies.',
      'A DSSSB typing candidate prepares for office work in the capital, where files move quickly and every noting must be clear and correct.'
    ],
    'upsssc-junior-assistant': [
      'The Uttar Pradesh Subordinate Services Selection Commission recruits junior assistants for departments and offices across the largest state of India.',
      'A UPSSSC Junior Assistant types government orders, beneficiary lists and district reports for crores of citizens in a fair and transparent manner.'
    ],
    'kvs-nvs': [
      'Kendriya Vidyalayas and Navodaya Vidyalayas provide quality school education to children of transferable employees and talented rural students.',
      'A KVS and NVS office assistant prepares admission lists, examination schedules and service records for teachers and students throughout the academic year.'
    ],
    'haryana-high-court': [
      'The Punjab and Haryana High Court at Chandigarh hears cases from two states and the union territory, upholding justice for every citizen.',
      'A Haryana High Court clerk types case files, cause lists and court orders where a single wrong name or date can create serious confusion.'
    ],
    'bsf-hcm-hindi': [
      'सीमा सुरक्षा बल देश की अंतरराष्ट्रीय सीमा की रक्षा बर्फ, रेगिस्तान, नदी और जंगल हर क्षेत्र में पूरी निष्ठा से करता है।',
      'बीएसएफ मुख्य आरक्षी लिपिक को सीमा रिपोर्ट, ड्यूटी सूची और छुट्टी के आवेदन पूरी शुद्धता के साथ समय पर तैयार करने होते हैं।'
    ],
    'extra-tough': [
      'Extra Tough matter, dated 30-12-2026, contains figures like 10,500 KDPH, percentages such as 5%, and references numbered 1,750, 9,000 and 35 WPM.',
      'Only a champion typist can copy this dense passage, with its semicolons; brackets (round and square); and quotations, without losing rhythm or accuracy.'
    ]
  };

  function examSignature(examId) {
    return EXAM_SIGNATURES[examId] || [
      'This passage has been prepared specially for the ' + String(examId || 'typing') + ' examination folder of Nova Typing.',
      'Every aspirant of this examination should practise this matter daily with full concentration and honest effort.'
    ];
  }

  /* Weave the exam signature into generated matter: first sentence at the
     start, second sentence at the end, so the full text is unique to the
     exam while the body still gives realistic exam-style practice. */
  function withSignature(examId, body) {
    var sig = examSignature(examId);
    return sig[0] + ' ' + body + ' ' + sig[1];
  }

  /* ------------------------------------------------------------------ */
  /* Passage generation (public)                                         */
  /* ------------------------------------------------------------------ */

  /*
   * passageBySeed(seedStr, level, targetWords) -> string
   * Deterministic generated passage. level: 'easy' | 'medium' | 'hard' |
   * 'extraTough' (also accepts 'hindi'). Unknown levels fall back to
   * 'medium'. The result reaches at least targetWords (default 350) and
   * overshoots by less than one sentence.
   */
  function passageBySeed(seedStr, level, targetWords) {
    var bank = BANKS[level] || MEDIUM;
    return buildFromBank(bank, 'seed:' + String(seedStr) + ':' + String(level), targetWords || 350);
  }

  var DEFENCE_IDS = {
    'bsf-hcm': true, 'crpf-hcm': true, 'cisf-hcm': true, 'itbp-hcm': true,
    'ssb-hcm': true, 'delhi-police-hcm': true
  };

  /*
   * passageFor(examId, testNo) -> string
   * Deterministic numbered-test passage: the same exam + test number
   * always yields exactly the same text, for every user.
   * English passages are ~330-420 words; the Hindi exam returns a
   * Devanagari passage of ~280-340 words. Extra Tough uses the dense
   * punctuation/number bank; defence exams mix medium and hard matter.
   */
  function passageFor(examId, testNo) {
    var exam = getExam(examId);
    var n = parseInt(testNo, 10);
    if (!isFinite(n) || n < 1) n = 1;
    var seed = 'exam:' + String(examId) + ':test:' + n;
    var body;
    if (exam && exam.languages.length === 1 && exam.languages[0] === 'hi') {
      body = buildFromBank(HINDI_BANK, seed, 305);
    } else if (examId === 'extra-tough') {
      body = buildFromBank(EXTRA_TOUGH, seed, 365);
    } else if (exam && exam.passageWords) {
      /* JKSSB JA: 550-word passage; signature adds ~55 words on top of body. */
      body = buildFromBank(n % 3 === 0 ? HARD : MEDIUM.concat(HARD), seed, exam.passageWords - 55);
    } else if (DEFENCE_IDS[examId]) {
      /* Medium/hard mix; later tests lean harder. */
      var bank = (n % 3 === 0) ? HARD : MEDIUM.concat(HARD);
      body = buildFromBank(bank, seed, 360);
    } else {
      /* SSC / DSSSB / courts / universities: standard prose, hard every 5th. */
      body = buildFromBank(n % 5 === 0 ? HARD : MEDIUM, seed, 360);
    }
    /* Exam signature guarantees this test's matter/PDF never matches
       another exam's test with the same number. */
    return withSignature(examId, body);
  }

  var DAILY_TITLES = {
    easy: ['Morning Reading', 'Simple Living', 'Our Village', 'Good Habits', 'Nature Around Us', 'School Days'],
    medium: ['India Today', 'Education and Society', 'Science and Progress', 'Environment Matters', 'Economy and People', 'Culture and Heritage'],
    hard: ['Governance and Policy', 'Development Challenges', 'Constitutional Values', 'Sustainable Future', 'Administration and Reform', 'Society in Transition']
  };

  /*
   * dailyPassages(dateStr) -> { easy: [4], medium: [4], hard: [4] }
   * dateStr is 'YYYY-MM-DD'. Deterministic by date, so every user sees
   * the same daily passages. Each item: {id, title, level, text, words}.
   */
  /*
   * dailyPassages(dateStr, examId?) -> { easy: [4], medium: [4], hard: [4] }
   * With an examId, the seed AND the exam signature both change, so the
   * daily matter differs for every exam and for every date. Without an
   * examId it returns the general daily set (backward compatible).
   */
  function dailyPassages(dateStr, examId) {
    var date = String(dateStr || '');
    var exam = examId ? getExam(examId) : null;
    var levels = [
      { level: 'easy', target: 200 },
      { level: 'medium', target: 300 },
      { level: 'hard', target: 350 }
    ];
    if (exam && exam.passageWords) {
      levels = [
        { level: 'easy', target: Math.round(exam.passageWords * 0.6) },
        { level: 'medium', target: Math.round(exam.passageWords * 0.8) },
        { level: 'hard', target: exam.passageWords - 55 }
      ];
    }
    var out = {};
    levels.forEach(function (cfg) {
      var list = [];
      for (var i = 1; i <= 4; i++) {
        var seed = 'daily:' + date + ':' + (examId || 'general') + ':' + cfg.level + ':' + i;
        var body;
        if (exam && exam.languages.length === 1 && exam.languages[0] === 'hi') {
          body = buildFromBank(HINDI_BANK, 'seed:' + seed + ':hindi', cfg.target);
        } else if (examId === 'extra-tough') {
          body = buildFromBank(EXTRA_TOUGH, 'seed:' + seed + ':extraTough', cfg.target);
        } else {
          body = passageBySeed(seed, cfg.level, cfg.target);
        }
        var text = examId ? withSignature(examId, body) : body;
        var titles = DAILY_TITLES[cfg.level];
        var title = titles[hashSeed(seed) % titles.length];
        list.push({
          id: 'daily-' + date + '-' + (examId || 'general') + '-' + cfg.level + '-' + i,
          title: (exam ? exam.short + ' ' : '') + title + ' ' + i,
          level: cfg.level,
          examId: examId || '',
          text: text,
          words: wordCount(text)
        });
      }
      out[cfg.level] = list;
    });
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Exports (exact contract)                                            */
  /* ------------------------------------------------------------------ */

  return {
    EXAMS: EXAMS,
    getExam: getExam,
    passageFor: passageFor,
    dailyPassages: dailyPassages,
    examDailyPassages: dailyPassages,
    examSignature: examSignature,
    dailyNews: dailyNews,
    passageBySeed: passageBySeed,
    LESSONS: LESSONS,
    SPEED_TEXTS: SPEED_TEXTS,
    HINDI_PASSAGES: HINDI_PASSAGES,
    STENO_DICTATIONS: STENO_DICTATIONS,
    NEWS: NEWS,
    GAMES: GAMES,
    NOTICE_DEFAULT: NOTICE_DEFAULT
  };
});
