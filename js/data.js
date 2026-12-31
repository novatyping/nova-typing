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
    return buildFromBankEx(bank, seedStr, targetWords, null).text;
  }

  /* Like buildFromBank, but sentences in `exclude` (object map) are used
     only after every other bank sentence has been used, so the four
     daily passages of one level do not repeat sentences on the same day
     unless the bank is genuinely exhausted (very long targets). */
  function buildFromBankEx(bank, seedStr, targetWords, exclude) {
    var target = Math.max(10, targetWords || 350);
    var rand = rngFor(seedStr);
    var parts = [];
    var used = {};
    var total = 0;
    var last = null;
    var guard = 0;
    while (total < target && guard++ < 100) {
      var order = shuffled(bank, rand);
      /* Fresh sentences first, excluded/already-used ones last. */
      order.sort(function (a, b) {
        var ea = (exclude && exclude[a]) || used[a] ? 1 : 0;
        var eb = (exclude && exclude[b]) || used[b] ? 1 : 0;
        return ea - eb;
      });
      for (var i = 0; i < order.length && total < target; i++) {
        if (order[i] === last) continue;
        if (used[order[i]] && total + wordCount(order[i]) <= target + 40 &&
            bank.length > parts.length + 4) {
          /* Prefer fresh sentences; reuse only near bank exhaustion. */
          var freshLeft = bank.some(function (x) { return !used[x] && !(exclude && exclude[x]); });
          if (freshLeft) continue;
        }
        parts.push(order[i]);
        used[order[i]] = true;
        total += wordCount(order[i]);
        last = order[i];
      }
    }
    return { text: parts.join(' '), used: used };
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

  /* ------------------------------------------------------------------ */
  /* Difficulty expansion (v1.8.16)                                      */
  /* Dawar found Hard daily passages did not FEEL hard: the old HARD     */
  /* bank had long abstract sentences but zero numbers, almost no       */
  /* proper nouns and commas only. These additions make each level      */
  /* truly graded: Easy = short common words, no numbers; Medium =      */
  /* normal exam prose; Hard = long complex words + longer sentences +  */
  /* commas/semicolons/quotes + proper nouns + numbers/dates/percent.   */
  /* ------------------------------------------------------------------ */

  EASY.push(
    'My mother cooks fresh food for us every morning.',
    'The cat sat near the door and looked at us.',
    'We go to school by bus on most days.',
    'A cup of hot tea feels good in winter.',
    'The boy kicked the ball and ran after it.',
    'She reads a story book before she goes to sleep.',
    'Our home is small but clean, warm and full of love.',
    'The farmer feeds his cows and goats in the evening.',
    'Birds fly over the fields in the early morning light.',
    'I write my notes in a neat and clear hand.',
    'The road to our village is narrow but very smooth now.',
    'Good sleep helps the body and mind stay fresh all day.',
    'The shop near our school sells pens, books and sweets.',
    'We wash our hands before we eat our food at home.',
    'The little girl sang a sweet song for her class.',
    'Rain fell all night and the ground became soft and wet.',
    'My father works hard and takes care of our family.',
    'The sun was hot, so we sat under a big tree.',
    'She helps her friends with their homework every single day.',
    'A true friend is a gift that we must keep safe.',
    'The train was late, but we reached home before dark.',
    'We keep our books, bags and shoes in their right place.',
    'Fresh fruits and green vegetables make us strong and healthy.',
    'The old bridge over the river is still strong and safe.'
  );

  MEDIUM.push(
    'The district administration has started a campaign to enrol every child in school and reduce the dropout rate in villages.',
    'Farmers in the region are adopting drip irrigation to save water and increase the yield of vegetables and fruits.',
    'The new hospital in the town will provide emergency care, maternity services and free medicines to poor patients.',
    'Students from government schools performed well in the board examination, securing many positions in the district merit list.',
    'The municipality has decided to repair damaged roads, clean drains and install street lights in all residential colonies.',
    'A skill training centre has been opened for rural youth, offering courses in computers, tailoring, electrical work and spoken English.',
    'The river water level rose after heavy rainfall in the hills, and officials issued an alert for low lying areas.',
    'Women self help groups in the block are producing pickles, spices and handicrafts, which are sold in city markets.',
    'The education department will provide free textbooks and uniforms to students studying in government schools this academic year.',
    'Regular health check ups in schools help detect vision, dental and nutrition problems among children at an early stage.',
    'The railway station is being modernised with new platforms, waiting halls, drinking water facilities and better lighting arrangements.',
    'Agricultural scientists advised farmers to test their soil before sowing so that fertiliser use remains balanced and economical.',
    'The public library has added a separate section for competitive examination books, newspapers and magazines for young aspirants.',
    'Clean drinking water reached the remote hamlet after a new pipeline was laid from the nearby spring source.',
    'The state government announced scholarships for meritorious students belonging to economically weaker families in rural and urban areas.',
    'Local artisans displayed woollen shawls, carpets and wooden crafts at the exhibition, attracting buyers from many other states.',
    'Traffic police conducted an awareness drive asking two wheeler riders to wear helmets and follow speed limits strictly.',
    'The cooperative bank has reduced interest rates on crop loans to support small and marginal farmers this season.',
    'A new bridge over the stream will connect twelve villages with the tehsil headquarters and reduce travel time greatly.',
    'Teachers were trained to use digital boards and online resources so that classroom learning becomes more interesting for students.',
    'The forest department planted thousands of saplings along the highway and requested citizens to protect them from grazing animals.',
    'Blood donation camps organised by youth clubs collected hundreds of units for patients admitted in the district hospital.',
    'The panchayat constructed a community hall where villagers can hold meetings, weddings and cultural programmes throughout the year.',
    'Mobile medical units visit far flung villages every week, providing treatment and medicines to elderly and poor residents.'
  );

  HARD.push(
    'According to the Economic Survey (2025-26), agricultural growth moderated to 3.5%, whereas manufacturing expanded by 6.8% and services by nearly 7.2% during the same period.',
    'The committee observed that groundwater extraction had reached 60.08% of annual replenishable resources; in Punjab, Haryana and Rajasthan, however, extraction substantially exceeded sustainable limits.',
    'Dr. B. R. Ambedkar, chairman of the Drafting Committee, reminded the Constituent Assembly that political democracy must be accompanied by social and economic democracy.',
    'The examination notification, issued on 24th December, 2026, announced 409 posts; applications were invited between 5th January and 3rd February, 2027, through the official portal.',
    '"Discipline is the bridge between goals and accomplishment," the commanding officer told the recruits, emphasising punctuality, physical fitness and uncompromising integrity in public service.',
    'Literacy increased from 64.83% in 2001 to 74.04% in 2011, yet considerable disparities persisted between states, between rural and urban populations, and between men and women.',
    'The reservoir, constructed at an estimated cost of Rs. 12,450 crore, will irrigate approximately 4.75 lakh hectares and generate 1,450 megawatts of hydroelectric power annually.',
    'Candidates securing 35 words per minute in English, equivalent to 10,500 key depressions per hour, must nevertheless ensure that errors remain within the permissible 5% limit.',
    'The Meteorological Department forecast heavy snowfall in Kupwara, Baramulla and Shopian districts, advising travellers to verify road conditions before undertaking journeys through mountainous terrain.',
    'Section 21 of the Constitution, interpreted expansively by the Supreme Court, encompasses livelihood, education, health and a pollution-free environment within the right to life.',
    'Exports of pharmaceuticals reached $27.85 billion, engineering goods $107.04 billion and petroleum products $84.16 billion during the financial year ending 31st March, 2024.',
    'The District Magistrate directed officials to complete flood-preparedness measures before 15th June, including embankment repairs, relief stocking, evacuation planning and round-the-clock control rooms.',
    'Multidimensional poverty declined from 24.85% during 2015-16 to 14.96% during 2019-21, lifting nearly 13.5 crore people above the deprivation threshold, according to NITI Aayog.',
    'Mahatma Gandhi proclaimed "Do or Die" on 8th August, 1942; within hours, British authorities arrested most Congress leaders, yet the Quit India Movement spread across the country.',
    'The university, established in 1969, offers 214 programmes across 16 faculties; admission during 2026-27 will depend upon entrance scores, subject to minimum eligibility of 50% marks.',
    'Rainfall during June-September remained 92% of the long-period average; consequently, districts including Barmer (-38%), Jaisalmer (-31%) and Bikaner (-27%) recorded substantial agricultural deficiencies.',
    'The circular (No. F.12/8/2026-Estt., dated 3rd March, 2026) clarified that applications received after 5:30 p.m. on 31st March shall not be entertained under any circumstances.',
    'Swami Vivekananda, addressing the Parliament of Religions at Chicago on 11th September, 1893, introduced India\'s philosophical heritage to an audience representing diverse faiths and civilisations.',
    'The highway, stretching 1,386 kilometres from Delhi to Mumbai, is expected to reduce travel time from approximately 24 hours to nearly 12 hours upon completion.',
    'Prof. C. V. Raman received the Nobel Prize in Physics in 1930 for investigations concerning the scattering of light, subsequently celebrated universally as the "Raman Effect."',
    'Unemployment among youth aged 15-29 years stood at 10.2% in urban areas, whereas the corresponding rural figure was comparatively lower, at approximately 7.8% nationally.',
    'The museum, founded in 1949, preserves over 2,00,000 artefacts, including 12,400 manuscripts, 8,750 sculptures and 6,300 paintings, some dating back to the sixth century B.C.',
    'Interest rates were reduced by 25 basis points; consequently, the repo rate declined from 6.50% to 6.25%, with immediate effect from 7th February, 2026.',
    'The satellite, weighing approximately 2,250 kilograms, was placed into geostationary orbit at 36,000 kilometres; officials estimated its operational mission life at 12-15 years.',
    'Groundwater depletion, subsidised electricity and water-intensive cropping patterns together illustrate how individually rational decisions can collectively produce unsustainable environmental consequences for future generations.',
    'The Border Security Force, raised on 1st December, 1965, guards more than 6,300 kilometres of international boundary across deserts, rivers, forests and snow-covered Himalayan terrain.',
    'Applicants belonging to Scheduled Castes, Scheduled Tribes and Other Backward Classes must submit certificates in the prescribed format, duly attested by a competent revenue authority.',
    'The cyclone, accompanied by wind speeds of 165-175 kilometres per hour, gusting to 195 kilometres per hour, made landfall near the coast at approximately 3:30 p.m.',
    'Rice production was estimated at 135.75 million tonnes, wheat at 112.74 million tonnes and pulses at 26.05 million tonnes during the agricultural year 2025-26.',
    'Ultimately, institutional credibility depends upon transparent procedures, reasoned decisions, time-bound grievance redressal and independent oversight functioning without fear, favour or political interference whatsoever.'
  );

  var HINDI_EASY_NEW = [
    'मेरा घर गाँव में है।',
    'हम रोज़ स्कूल जाते हैं।',
    'माँ खाना बनाती है।',
    'बच्चे मैदान में खेलते हैं।',
    'सूरज पूरब से निकलता है।',
    'पेड़ हमें छाया देते हैं।',
    'मैं रोज़ पुस्तक पढ़ता हूँ।',
    'वर्षा से खेत हरे होते हैं।',
    'हमारा विद्यालय बहुत सुंदर है।',
    'स्वच्छ जल पीना चाहिए।',
    'मित्र हमारी सहायता करते हैं।',
    'चिड़ियाँ सुबह चहचहाती हैं।',
    'पिता जी खेत में काम करते हैं।',
    'हमें बड़ों का सम्मान करना चाहिए।',
    'नदी गाँव के पास बहती है।',
    'खेल से शरीर स्वस्थ रहता है।',
    'मैं प्रतिदिन अभ्यास करता हूँ।',
    'फूल बगीचे में खिले हैं।'
  ];

  var HINDI_HARD_NEW = [
    'संविधान सभा ने 26 नवंबर, 1949 को संविधान को अंगीकृत किया था, किंतु यह 26 जनवरी, 1950 से संपूर्ण देश में प्रभावी हुआ।',
    'जनगणना के अनुसार साक्षरता दर 2001 में 64.83 प्रतिशत थी, जो 2011 में बढ़कर 74.04 प्रतिशत हो गई; फिर भी ग्रामीण और शहरी क्षेत्रों के मध्य पर्याप्त अंतर विद्यमान है।',
    'जिला प्रशासन ने निर्देश दिया है कि बाढ़ से पूर्व तटबंधों की मरम्मत, राहत सामग्री का भंडारण तथा नियंत्रण कक्षों की स्थापना 15 जून तक अनिवार्य रूप से पूर्ण कर ली जाए।',
    'सीमा सुरक्षा बल की स्थापना 1 दिसंबर, 1965 को हुई थी; वर्तमान में यह बल रेगिस्तान, नदियों, वनों और हिमाच्छादित पर्वतीय क्षेत्रों में 6,300 किलोमीटर से अधिक सीमा की रक्षा करता है।',
    'आर्थिक सर्वेक्षण (2025-26) के अनुसार कृषि वृद्धि दर 3.5 प्रतिशत रही, जबकि विनिर्माण क्षेत्र में 6.8 प्रतिशत तथा सेवा क्षेत्र में लगभग 7.2 प्रतिशत की वृद्धि दर्ज की गई।',
    'अभ्यर्थियों को अंग्रेजी टंकण में 35 शब्द प्रति मिनट की गति प्राप्त करनी होगी, अर्थात 10,500 कुंजी दबाव प्रति घंटा, तथा त्रुटियाँ अनुमेय 5 प्रतिशत सीमा के भीतर रहनी चाहिए।',
    'भूजल दोहन वार्षिक पुनर्भरण योग्य संसाधनों का 60.08 प्रतिशत तक पहुँच चुका है; पंजाब, हरियाणा और राजस्थान में यह स्तर सुरक्षित सीमा से कहीं अधिक है।',
    'महात्मा गांधी ने 8 अगस्त, 1942 को "करो या मरो" का आह्वान किया था, जिसके पश्चात भारत छोड़ो आंदोलन संपूर्ण देश में तीव्र गति से फैल गया।',
    'विश्वविद्यालय में 16 संकायों के अंतर्गत 214 पाठ्यक्रम संचालित हैं; सत्र 2026-27 में प्रवेश प्रवेश परीक्षा के प्राप्तांकों तथा न्यूनतम 50 प्रतिशत अर्हता के आधार पर होगा।',
    'मौसम विभाग ने कुपवाड़ा, बारामूला और शोपियाँ जिलों में भारी हिमपात की संभावना व्यक्त की है तथा यात्रियों को पर्वतीय मार्गों पर यात्रा से पूर्व सड़क स्थिति की जानकारी लेने की सलाह दी है।',
    'बहुआयामी निर्धनता 2015-16 में 24.85 प्रतिशत से घटकर 2019-21 में 14.96 प्रतिशत रह गई, जिससे लगभग 13.5 करोड़ लोग वंचना की सीमा से ऊपर उठ सके।',
    'परियोजना की अनुमानित लागत 12,450 करोड़ रुपये है; इसके पूर्ण होने पर लगभग 4.75 लाख हेक्टेयर भूमि सिंचित होगी तथा 1,450 मेगावाट जल विद्युत का उत्पादन होगा।',
    'अधिसूचना दिनांक 24 दिसंबर, 2026 के अनुसार कुल 409 पदों हेतु आवेदन 5 जनवरी से 3 फरवरी, 2027 तक आधिकारिक पोर्टल के माध्यम से आमंत्रित किए गए हैं।',
    'स्वामी विवेकानंद ने 11 सितंबर, 1893 को शिकागो में आयोजित धर्म संसद को संबोधित करते हुए भारत की दार्शनिक विरासत का परिचय विश्व समुदाय से कराया था।',
    'युवाओं (15-29 वर्ष) में बेरोजगारी दर शहरी क्षेत्रों में 10.2 प्रतिशत रही, जबकि ग्रामीण क्षेत्रों में यह तुलनात्मक रूप से कम, लगभग 7.8 प्रतिशत, दर्ज की गई।',
    'चक्रवात के दौरान वायु की गति 165-175 किलोमीटर प्रति घंटा रही, जो झोंकों में 195 किलोमीटर प्रति घंटा तक पहुँची; तट से टकराने का समय लगभग दोपहर 3:30 बजे था।',
    'चावल उत्पादन 135.75 मिलियन टन, गेहूँ उत्पादन 112.74 मिलियन टन तथा दलहन उत्पादन 26.05 मिलियन टन अनुमानित किया गया है, जो पिछले वर्ष की तुलना में अधिक है।',
    'अंततः संस्थागत विश्वसनीयता पारदर्शी प्रक्रियाओं, तर्कसंगत निर्णयों, समयबद्ध शिकायत निवारण तथा भय अथवा पक्षपात रहित स्वतंत्र निगरानी व्यवस्था पर निर्भर करती है।'
  ];

  /* Hindi pools graded by sentence length + vocabulary: existing bank
     sentences join the pool their length belongs to. */
  function hindiSentenceWords(s) { return wordCount(s); }
  var HINDI_EASY = HINDI_EASY_NEW.concat(HINDI_BANK.filter(function (s) { return hindiSentenceWords(s) <= 12; }));
  var HINDI_MEDIUM = HINDI_BANK.filter(function (s) { return hindiSentenceWords(s) >= 12 && hindiSentenceWords(s) <= 17; });
  var HINDI_HARD = HINDI_HARD_NEW.concat(HINDI_BANK.filter(function (s) { return hindiSentenceWords(s) >= 17; }));
  if (HINDI_MEDIUM.length < 12) HINDI_MEDIUM = HINDI_BANK.slice();


  /* More pool depth (v1.8.16): four daily passages per level must not
     repeat sentences within the day, even at JKSSB/Hindi lengths. */
  EASY.push(
    'The bus came late because of heavy rain in the town.',
    'She keeps her room neat and her books in order.',
    'We drink clean water and eat fresh food every day.',
    'The dog ran to the gate when it heard my voice.',
    'A good book can teach us many new and useful things.',
    'The boys played cricket in the ground till late evening.',
    'My sister helps me with maths and English at home.',
    'The market was full of people, fruits, sweets and toys.',
    'We should speak softly and listen to others with care.',
    'The farmer was happy to see green crops in his field.',
    'A small lamp can remove darkness from a whole room.',
    'She wore a blue dress and smiled at her friends.',
    'The river bank was quiet and the air was cool.',
    'Hard work in youth brings peace and success in old age.',
    'We take our lunch together and share food with friends.',
    'The teacher asked us to read the lesson once more.',
    'Birds build nests on trees and feed their young ones.',
    'A kind heart is more precious than gold and silver.'
  );
  MEDIUM.push(
    'The district hospital has started free dialysis services for kidney patients who earlier travelled to the city for treatment.',
    'Students prepared charts, models and presentations for the science exhibition held in the school auditorium last week.',
    'The water supply department repaired leaking pipelines in several colonies to prevent wastage of drinking water during summer.',
    'Farmers were advised to store harvested grain in dry places and protect it from moisture, insects and rodents.',
    'A career counselling session helped students understand options in defence services, banking, teaching, nursing and technical trades.',
    'The town committee decided to develop a public park with walking tracks, benches, lights and play equipment for children.',
    'Women entrepreneurs received loans under a government scheme to start boutiques, food processing units and small retail shops.',
    'The transport department increased bus services on routes connecting villages with the district headquarters and railway station.',
    'Health workers visited every household to spread awareness about vaccination, sanitation and nutrition for mothers and young children.',
    'The cooperative society supplied seeds and fertilisers to member farmers at reasonable rates before the sowing season began.',
    'Library members can now reserve books online and receive messages when the requested title becomes available for issue.',
    'The electricity department replaced damaged transformers in rural areas to ensure regular power supply during the winter months.',
    'Young players from remote villages were selected for the state level athletics meet after trials held at the stadium.',
    'The municipality launched a cleanliness drive in markets, bus stands and public places with support from local residents.',
    'Teachers attended a workshop on child psychology, inclusive education and effective methods of teaching slow learners in class.',
    'The irrigation department cleaned canals and distributaries so that water reaches tail end villages during the crop season.',
    'A blood bank was inaugurated at the sub district hospital to help accident victims and patients needing urgent transfusion.',
    'Self help groups were trained in packaging, marketing and accounting to sell their products through online platforms.'
  );
  HINDI_EASY_NEW.push(
    'हम प्रतिदिन जल्दी उठते हैं।',
    'बच्चा दूध पीता है।',
    'गाय घास खाती है।',
    'मेरा मित्र अच्छा है।',
    'हम खेल खेलते हैं।',
    'पानी जीवन है।',
    'शिक्षक पाठ पढ़ाते हैं।',
    'बगीचे में फूल हैं।',
    'रात को तारे चमकते हैं।',
    'हम सच बोलते हैं।',
    'माँ हमें प्यार करती है।',
    'विद्यार्थी मन लगाकर पढ़ते हैं।',
    'वृक्ष हवा शुद्ध करते हैं।',
    'गाँव में शांति है।',
    'हम सफाई रखते हैं।',
    'पुस्तक ज्ञान देती है।',
    'सुबह की हवा ताज़ी होती है।',
    'मेहनत सफलता की कुंजी है।',
    'हम मिलकर काम करते हैं।',
    'चंदा मामा दूर के हैं।',
    'खेत में फसल लहलहाती है।',
    'बच्चे गीत गाते हैं।',
    'हम समय पर सोते हैं।',
    'अच्छी आदतें जीवन बनाती हैं।',
    'नदी का जल ठंडा है।',
    'हम देश से प्रेम करते हैं।',
    'पक्षी आकाश में उड़ते हैं।',
    'घर में सब प्रसन्न हैं।',
    'हम रोज़ व्यायाम करते हैं।',
    'ज्ञान सबसे बड़ा धन है।'
  );
  var HINDI_MEDIUM_NEW = [
    'जिला अस्पताल में निर्धन रोगियों के लिए निःशुल्क उपचार और औषधियों की व्यवस्था की गई है।',
    'विद्यार्थियों ने विज्ञान प्रदर्शनी में अनेक मॉडल और चार्ट प्रस्तुत करके सबको प्रभावित किया।',
    'किसानों को सलाह दी गई है कि वे फसल की कटाई के बाद अनाज को सूखे स्थान पर रखें।',
    'नगर समिति ने सार्वजनिक उद्यान के विकास हेतु धनराशि स्वीकृत की है जिससे बच्चों को खेलने का स्थान मिलेगा।',
    'महिला स्वयं सहायता समूहों को ऋण उपलब्ध कराया गया ताकि वे छोटा व्यवसाय आरंभ कर सकें।',
    'परिवहन विभाग ने गाँवों को जिला मुख्यालय से जोड़ने के लिए बस सेवाओं में वृद्धि की है।',
    'स्वास्थ्य कार्यकर्ताओं ने प्रत्येक घर जाकर टीकाकरण और स्वच्छता के विषय में जानकारी दी।',
    'सहकारी समिति ने सदस्य किसानों को उचित मूल्य पर बीज और खाद उपलब्ध कराई है।',
    'पुस्तकालय के सदस्यों के लिए अब ऑनलाइन पुस्तक आरक्षित करने की सुविधा भी प्रारंभ की गई है।',
    'विद्युत विभाग ने ग्रामीण क्षेत्रों में क्षतिग्रस्त ट्रांसफार्मर बदलकर नियमित आपूर्ति सुनिश्चित की है।',
    'दूर दराज के गाँवों के युवा खिलाड़ियों का चयन राज्य स्तरीय खेल प्रतियोगिता के लिए हुआ है।',
    'नगर पालिका ने बाजारों और सार्वजनिक स्थानों पर स्वच्छता अभियान चलाया जिसमें नागरिकों ने सहयोग किया।',
    'शिक्षकों के लिए बाल मनोविज्ञान और समावेशी शिक्षा पर प्रशिक्षण कार्यशाला आयोजित की गई।',
    'सिंचाई विभाग ने नहरों की सफाई कराई ताकि अंतिम छोर के गाँवों तक पानी पहुँच सके।',
    'उप जिला अस्पताल में रक्त कोष की स्थापना से दुर्घटना पीड़ितों को समय पर सहायता मिलेगी।',
    'स्वयं सहायता समूहों को पैकेजिंग और विपणन का प्रशिक्षण दिया गया ताकि उनके उत्पाद बिक सकें।',
    'जिला प्रशासन ने प्रत्येक बच्चे का विद्यालय में नामांकन सुनिश्चित करने हेतु अभियान प्रारंभ किया है।',
    'कृषि वैज्ञानिकों ने किसानों को मिट्टी परीक्षण कराने की सलाह दी जिससे खाद का संतुलित उपयोग हो।',
    'रेलवे स्टेशन का आधुनिकीकरण किया जा रहा है जिसमें नए प्लेटफार्म और प्रतीक्षालय बनाए जाएँगे।',
    'युवा क्लबों द्वारा आयोजित रक्तदान शिविरों में सैकड़ों इकाई रक्त एकत्र किया गया।',
    'पंचायत ने सामुदायिक भवन का निर्माण कराया जहाँ ग्राम सभा और सांस्कृतिक कार्यक्रम आयोजित होते हैं।',
    'मोबाइल चिकित्सा इकाइयाँ प्रत्येक सप्ताह दूरस्थ गाँवों में जाकर वृद्धजनों का उपचार करती हैं।',
    'वन विभाग ने राजमार्ग के किनारे हजारों पौधे लगाए और नागरिकों से उनकी रक्षा का अनुरोध किया।',
    'यातायात पुलिस ने दो पहिया वाहन चालकों को हेलमेट पहनने और गति सीमा का पालन करने हेतु जागरूक किया।'
  ];
  HINDI_MEDIUM = HINDI_MEDIUM_NEW.concat(HINDI_MEDIUM);
  HINDI_HARD_NEW.push(
    'प्रशासनिक सुधारों का उद्देश्य प्रक्रियाओं को सरल बनाना, विवेकाधीन शक्तियों को सीमित करना तथा सार्वजनिक सेवाओं की समयबद्ध आपूर्ति सुनिश्चित करना है, जिससे नागरिकों का संस्थाओं पर विश्वास सुदृढ़ हो सके।',
    'जलवायु परिवर्तन कृषि, तटीय बस्तियों और जल सुरक्षा के लिए गंभीर चुनौती प्रस्तुत करता है; अतः वैज्ञानिक अनुसंधान, सामुदायिक अनुकूलन और प्राकृतिक संसाधनों के उत्तरदायित्वपूर्ण उपयोग की आवश्यकता है।',
    'वित्तीय समावेशन से परिवारों को बैंकिंग, बीमा और ऋण सुविधाएँ औपचारिक माध्यमों से प्राप्त होती हैं, जिससे अनौपचारिक साहूकारों पर निर्भरता घटती है और आर्थिक झटकों के प्रति सहनशीलता बढ़ती है।',
    'शिक्षा की प्रभावशीलता केवल नामांकन आँकड़ों से नहीं मापी जा सकती; अधिगम परिणाम, शिक्षक क्षमता, आधारभूत सुविधाएँ और विद्यार्थियों की सृजनात्मक अनुप्रयोग योग्यता भी समान रूप से महत्वपूर्ण हैं।',
    'नगरीय नियोजन में आवास, सार्वजनिक परिवहन, जल निकासी, अपशिष्ट प्रबंधन और हरित क्षेत्रों पर समन्वित ध्यान आवश्यक है, अन्यथा खंडित समाधान समस्याओं को केवल एक स्थान से दूसरे स्थान पर स्थानांतरित कर देते हैं।',
    'आपदा तैयारी, आपदा पश्चात राहत की तुलना में कहीं अधिक प्रभावी है, क्योंकि पूर्व चेतावनी प्रणालियाँ, सुदृढ़ अवसंरचना और सामुदायिक प्रशिक्षण जनहानि तथा संपत्ति क्षति को न्यूनतम कर सकते हैं।',
    'सार्वजनिक व्यय तभी सार्थक परिणाम देता है जब योजनाएँ स्पष्ट उद्देश्यों, मापनीय परिणामों, आवधिक मूल्यांकन और क्षेत्रीय स्तर पर पाई गई कमियों के सुधार तंत्र के साथ बनाई जाएँ।',
    'ऊर्जा सुरक्षा हेतु स्रोतों का विविधीकरण, पारेषण दक्षता में सुधार तथा भंडारण प्रौद्योगिकी और स्थिर नीतिगत ढाँचे के समर्थन से नवीकरणीय क्षमता का तीव्र विस्तार आवश्यक है।',
    'परीक्षा प्रणाली की विश्वसनीयता निष्पक्षता, पारदर्शिता और सुरक्षा पर निर्भर करती है; साथ ही उसे केवल स्मरण शक्ति नहीं, बल्कि समझ, विश्लेषणात्मक योग्यता और अपरिचित परिस्थितियों में अवधारणाओं के अनुप्रयोग का मूल्यांकन करना चाहिए।',
    'पोषण सुरक्षा का अर्थ केवल पर्याप्त खाद्य उत्पादन नहीं है; आहार विविधता, स्वच्छ पेयजल, स्वच्छता, मातृ शिक्षा और कुपोषण के लक्षण वाले बच्चों हेतु समय पर हस्तक्षेप भी आवश्यक है।',
    'पर्यटन विकास में स्थानीय पारिस्थितिकी और संस्कृति का सम्मान, निवासी समुदायों के मध्य लाभों का वितरण तथा अत्यधिक व्यावसायीकरण से बचाव आवश्यक है, अन्यथा वही आकर्षण क्षतिग्रस्त हो सकते हैं जिन्हें देखने पर्यटक आते हैं।',
    'कौशल विकास पहलें तभी स्थायी प्रभाव डालती हैं जब प्रशिक्षण उद्योग की आवश्यकताओं के अनुरूप हो, प्रशिक्षुता से समर्थित हो और प्रशिक्षुओं को उपयुक्त रोजगार प्राप्त करने तथा बनाए रखने में मार्गदर्शन मिले।',
    'पर्यावरण प्रभाव मूल्यांकन प्रमुख परियोजनाओं के संभावित परिणामों की जाँच करके तथा अपरिहार्य पारिस्थितिक क्षति की रोकथाम, न्यूनीकरण अथवा क्षतिपूर्ति के उपाय सुझाकर महत्वपूर्ण सुरक्षा कवच का कार्य करता है।',
    'संघ की शक्ति केंद्र और राज्यों के मध्य सहयोगात्मक संबंधों में निहित है, विशेषकर स्वास्थ्य, शिक्षा, कृषि और आपदा प्रबंधन जैसे क्षेत्रों में, जहाँ साझा उत्तरदायित्व अनिवार्य है।',
    'सड़क अवसंरचना विकास के साथ कठोर सुरक्षा अभियांत्रिकी, रखरखाव योजना और प्रवर्तन आवश्यक है, क्योंकि खराब डिज़ाइन वाले राजमार्ग गति और संपर्क बढ़ाने के बावजूद दुर्घटनाएँ बढ़ा सकते हैं।',
    'सामाजिक सुरक्षा उपाय, जैसे पेंशन, बीमा और मातृत्व लाभ, असुरक्षित परिवारों को दरिद्रता से बचाते हैं और उन्हें आर्थिक तथा सामाजिक जीवन में अधिक आत्मविश्वास से भाग लेने में सक्षम बनाते हैं।',
    'नवाचार पारिस्थितिकी तंत्र वहाँ फलता फूलता है जहाँ विश्वविद्यालय, अनुसंधान संस्थान, उद्योग और सरकार सहयोग करते हैं तथा युवा उद्यमियों को मार्गदर्शन, वित्त और नए विचारों के परीक्षण के अवसर प्राप्त होते हैं।',
    'नगरों में ठोस अपशिष्ट प्रबंधन हेतु स्रोत पर पृथक्करण, वैज्ञानिक प्रसंस्करण, अनौपचारिक श्रमिकों की भागीदारी तथा जल निकायों और खुले स्थानों में कचरा डालने की कठोर रोकथाम आवश्यक है।'
  );
  /* Rebuild Hindi pools after expansion. */
  HINDI_EASY = HINDI_EASY_NEW.concat(HINDI_BANK.filter(function (s) { return hindiSentenceWords(s) <= 12; }));
  HINDI_HARD = HINDI_HARD_NEW.concat(HINDI_BANK.filter(function (s) { return hindiSentenceWords(s) >= 17; }));


  /* Final pool depth for Hindi daily + JKSSB-length Easy (v1.8.16). */
  EASY.push(
    'The children of our village go to school together every morning.',
    'My grandfather tells us good stories in the evening after dinner.',
    'We should keep our village roads, drains and wells clean always.',
    'The shopkeeper in our market is honest and kind to everyone.',
    'She practices typing for one hour daily and her speed improves.',
    'A good student listens to the teacher and asks clear questions.',
    'The farmers of our area grow wheat, rice, maize and vegetables.',
    'We celebrate festivals together with joy, sweets and good wishes.',
    'The library of our school has many books for young readers.',
    'Clean air, clean water and green trees are gifts of nature.',
    'My friend lives near the river and we play there together.',
    'Honest work, kind words and good habits make life truly beautiful.'
  );
  HINDI_EASY_NEW.push(
    'हमारे गाँव के बच्चे रोज़ सुबह विद्यालय जाते हैं।',
    'मेरे दादा जी शाम को हमें अच्छी कहानियाँ सुनाते हैं।',
    'हमें अपने गाँव की सड़कें और नालियाँ साफ रखनी चाहिए।',
    'हमारे बाजार का दुकानदार ईमानदार और सबके प्रति दयालु है।',
    'वह प्रतिदिन एक घंटा टंकण का अभ्यास करती है।',
    'अच्छा विद्यार्थी शिक्षक की बात ध्यान से सुनता है।',
    'हमारे क्षेत्र के किसान गेहूँ, धान और सब्जियाँ उगाते हैं।',
    'हम त्योहार मिलकर खुशी और मिठास के साथ मनाते हैं।',
    'हमारे विद्यालय के पुस्तकालय में अनेक अच्छी पुस्तकें हैं।',
    'स्वच्छ हवा, स्वच्छ जल और हरे पेड़ प्रकृति के उपहार हैं।',
    'मेरा मित्र नदी के पास रहता है, हम वहाँ खेलते हैं।',
    'ईमानदार काम और मधुर वाणी जीवन को सुंदर बनाते हैं।',
    'सुबह उठकर हमें अपने माता पिता को प्रणाम करना चाहिए।',
    'खेल के मैदान में बच्चे दौड़, कूद और खेल खेलते हैं।',
    'हमारी माँ घर को साफ और सुंदर रखती है।',
    'वर्षा के बाद आकाश में सुंदर इंद्रधनुष दिखाई देता है।',
    'गाँव के तालाब में कमल के फूल खिले हुए हैं।',
    'हमें प्रतिदिन समाचार पत्र पढ़ने की आदत डालनी चाहिए।',
    'मेहनती किसान सुबह जल्दी उठकर खेतों में जाता है।',
    'हमारे देश के सैनिक सीमा पर दिन रात पहरा देते हैं।',
    'पुस्तकें हमारी सबसे अच्छी मित्र होती हैं, वे ज्ञान देती हैं।',
    'बच्चों को बचपन से अच्छे संस्कार सिखाने चाहिए।',
    'हम अपने आसपास के लोगों की सहायता करना सीखें।',
    'सूरज की पहली किरण से पूरा गाँव जाग उठता है।',
    'मेरी बहन गीत गाती है और चित्र भी बनाती है।',
    'हम विद्यालय में खेल, संगीत और पढ़ाई सब सीखते हैं।',
    'नदी के किनारे बैठकर ठंडी हवा का आनंद मिलता है।',
    'अच्छी नींद और अच्छा भोजन स्वास्थ्य के लिए जरूरी हैं।',
    'हम सब मिलकर अपने देश को आगे बढ़ाएँगे।',
    'समय का सही उपयोग ही सफलता का रहस्य है।',
    'गाँव की पाठशाला में बच्चे मन लगाकर पढ़ते हैं।',
    'हमें पानी बचाना चाहिए क्योंकि पानी ही जीवन है।',
    'पेड़ लगाने से गाँव हरा भरा और सुंदर बनता है।',
    'मित्र के साथ खेलने में बहुत आनंद आता है।',
    'हम अपने गुरुजनों का आदर और सम्मान करते हैं।',
    'सर्दियों में सुबह कोहरा छा जाता है, ठंड बढ़ जाती है।',
    'खेतों में सरसों के पीले फूल बहुत सुंदर लगते हैं।',
    'हम प्रतिदिन शाम को अपने घर के काम में हाथ बँटाते हैं।',
    'सच्चा मित्र कठिन समय में हमारा साथ कभी नहीं छोड़ता।',
    'ज्ञान और विनम्रता मनुष्य को महान बनाते हैं।'
  );
  HINDI_MEDIUM_NEW.push(
    'जिला प्रशासन ने बाढ़ प्रभावित क्षेत्रों में राहत सामग्री वितरित करने हेतु विशेष दल गठित किए हैं।',
    'विद्यार्थियों को परीक्षा के समय शांत रहने और प्रश्न पत्र ध्यानपूर्वक पढ़ने की सलाह दी गई।',
    'कृषि विभाग ने किसानों को उन्नत बीज और जैविक खाद के प्रयोग हेतु प्रशिक्षण दिया।',
    'नगर निगम ने शहर की सफाई व्यवस्था सुधारने के लिए नए वाहन और उपकरण खरीदे हैं।',
    'महिलाओं को आत्मनिर्भर बनाने हेतु सिलाई, कढ़ाई और कंप्यूटर प्रशिक्षण के केंद्र खोले गए हैं।',
    'युवाओं को रोजगार से जोड़ने के लिए जिला स्तर पर रोजगार मेले का आयोजन किया गया।',
    'स्वास्थ्य विभाग ने मौसमी बीमारियों से बचाव हेतु गाँव गाँव में जागरूकता अभियान चलाया।',
    'सहकारी बैंक ने छोटे किसानों के लिए फसल ऋण की ब्याज दरों में कमी की है।',
    'पुल निर्माण पूर्ण होने से बारह गाँवों का तहसील मुख्यालय से संपर्क सरल हो गया है।',
    'शिक्षकों को डिजिटल बोर्ड और ऑनलाइन संसाधनों के प्रयोग का प्रशिक्षण प्रदान किया गया।',
    'वन विभाग ने अवैध कटाई रोकने के लिए संवेदनशील क्षेत्रों में गश्त बढ़ा दी है।',
    'युवा क्लबों ने रक्तदान, स्वच्छता और वृक्षारोपण जैसे सामाजिक कार्यों में बढ़ चढ़कर भाग लिया।',
    'पंचायत भवन में ग्राम सभा की बैठक में विकास कार्यों की प्रगति पर चर्चा हुई।',
    'मोबाइल चिकित्सा इकाई ने दूरस्थ गाँवों में वृद्धजनों और महिलाओं का स्वास्थ्य परीक्षण किया।',
    'यातायात पुलिस ने विद्यालयों में सड़क सुरक्षा विषय पर जागरूकता कार्यक्रम आयोजित किए।',
    'किसानों को फसल बीमा योजना का लाभ लेने हेतु समय पर पंजीकरण कराने की सलाह दी गई।'
  );
  HINDI_HARD_NEW.push(
    'लोकतांत्रिक शासन व्यवस्था में निर्वाचित प्रतिनिधियों की जवाबदेही, न्यायपालिका की स्वतंत्रता और स्वतंत्र प्रेस की उपस्थिति वे संस्थागत सुरक्षा उपाय हैं जो शक्ति के केंद्रीकरण को रोकते हैं।',
    'भाषाई विविधता का संरक्षण भारत की सांस्कृतिक पहचान हेतु अनिवार्य है, क्योंकि प्रत्येक भाषा अपने भीतर साहित्य, लोककथा, ज्ञान और सामुदायिक स्मृति की विशिष्ट विरासत संजोए हुए है।',
    'औद्योगिक नीति को नवाचार, कौशल निर्माण और पर्यावरणीय उत्तरदायित्व को प्रोत्साहित करना चाहिए, साथ ही लघु उद्यमों को समय पर ऋण, तकनीकी सहायता और व्यापक बाजारों तक पहुँच सुनिश्चित करनी चाहिए।',
    'वैज्ञानिक दृष्टिकोण नागरिकों को अंधविश्वास पर प्रश्न उठाने, साक्ष्यों का वस्तुनिष्ठ मूल्यांकन करने तथा स्वास्थ्य, कृषि और पर्यावरण संबंधी निर्णयों में तर्कसंगत दृष्टिकोण अपनाने हेतु प्रेरित करता है।',
    'परिवहन क्षेत्र आर्थिक प्रतिस्पर्धात्मकता में निर्णायक भूमिका निभाता है, क्योंकि यह परिवहन लागत घटाता है, आपूर्ति श्रृंखला की विश्वसनीयता बढ़ाता है और दूरस्थ उत्पादकों को दूरवर्ती उपभोक्ताओं से जोड़ता है।',
    'शिक्षा, रोजगार और राजनीतिक प्रतिनिधित्व में लैंगिक समानता केवल सामाजिक न्याय का विषय नहीं है; यह राष्ट्र की संपूर्ण उत्पादक क्षमता के दोहन हेतु पूर्वापेक्षा भी है।',
    'जल प्रबंधन को आपूर्ति वृद्धि से आगे बढ़कर संरक्षण, पुनर्चक्रण, जलग्रहण क्षेत्रों की रक्षा तथा अभाव की अवधि में कृषि, घरेलू और औद्योगिक उपयोगकर्ताओं के मध्य न्यायसंगत वितरण पर केंद्रित होना चाहिए।',
    'विरासत संरक्षण में ऐतिहासिक प्रामाणिकता की रक्षा और समकालीन आवश्यकताओं के समायोजन के मध्य सूक्ष्म संतुलन आवश्यक है, जो प्रलेखन, कुशल शिल्पकला और जन जागरूकता से समर्थित हो।'
  );
  HINDI_EASY = HINDI_EASY_NEW.concat(HINDI_BANK.filter(function (s) { return hindiSentenceWords(s) <= 12; }));
  HINDI_MEDIUM = HINDI_MEDIUM_NEW.concat(HINDI_BANK.filter(function (s) { return hindiSentenceWords(s) >= 12 && hindiSentenceWords(s) <= 17; }));
  HINDI_HARD = HINDI_HARD_NEW.concat(HINDI_BANK.filter(function (s) { return hindiSentenceWords(s) >= 17; }));


  var BANKS = {
    easy: EASY,
    medium: MEDIUM,
    hard: HARD,
    extraTough: EXTRA_TOUGH,
    hindi: HINDI_BANK,
    hindiEasy: HINDI_EASY,
    hindiMedium: HINDI_MEDIUM,
    hindiHard: HINDI_HARD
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
    { id: 'steno-en-60-1', title: 'English Dictation 60 WPM — Beginner Set 1', speedWpm: 60, lang: 'en', topic: 'General', difficulty: 'Easy', text: buildFromBank(EASY.concat(MEDIUM), 'steno-en-60-1', 240) },
    { id: 'steno-en-80-1', title: 'English Dictation 80 WPM — Set 1', speedWpm: 80, lang: 'en', topic: 'SSC / BSF ASI Steno', difficulty: 'Medium', text: buildFromBank(MEDIUM, 'steno-en-80-1', 320) },
    { id: 'steno-en-80-2', title: 'English Dictation 80 WPM — Set 2', speedWpm: 80, lang: 'en', topic: 'General', difficulty: 'Medium', text: buildFromBank(MEDIUM, 'steno-en-80-2', 320) },
    { id: 'steno-en-100-1', title: 'English Dictation 100 WPM — Set 1', speedWpm: 100, lang: 'en', topic: 'SSC Grade C', difficulty: 'Hard', text: buildFromBank(MEDIUM.concat(HARD), 'steno-en-100-1', 400) },
    { id: 'steno-en-100-2', title: 'English Dictation 100 WPM — Set 2', speedWpm: 100, lang: 'en', topic: 'Governance & Policy', difficulty: 'Hard', text: buildFromBank(MEDIUM.concat(HARD), 'steno-en-100-2', 400) },
    { id: 'steno-en-120-1', title: 'English Dictation 120 WPM — Set 1', speedWpm: 120, lang: 'en', topic: 'Court Stenographer', difficulty: 'Extra Hard', text: buildFromBank(HARD, 'steno-en-120-1', 480) },
    { id: 'steno-en-120-2', title: 'English Dictation 120 WPM — Set 2', speedWpm: 120, lang: 'en', topic: 'Court Stenographer', difficulty: 'Extra Hard', text: buildFromBank(HARD, 'steno-en-120-2', 480) },
    { id: 'steno-hi-80-1', title: 'हिंदी श्रुतलेख 80 शब्द प्रति मिनट — सेट 1', speedWpm: 80, lang: 'hi', topic: 'Hindi Steno', difficulty: 'Medium', text: buildFromBank(HINDI_BANK, 'steno-hi-80-1', 320) },
    { id: 'steno-hi-100-1', title: 'हिंदी श्रुतलेख 100 शब्द प्रति मिनट — सेट 1', speedWpm: 100, lang: 'hi', topic: 'Hindi Steno', difficulty: 'Hard', text: buildFromBank(HINDI_BANK, 'steno-hi-100-1', 400) }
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


  /* ------------------------------------------------------------------ */
  /* Exam Updates hub (v1.8.18) — vacancies / admit cards / results.    */
  /* Dawar: Updates mein daily passages nahi (exam folders mein unique  */
  /* passages waise hi aate hain); yahan new vacancies, admit card aur  */
  /* results honge — Defence, SSC, Railway, State aur Central exams.   */
  /* Sirf VERIFIED items; koi invented date/vacancy nahi. Apply hamesha */
  /* official website par hota hai — button wahi redirect karta hai.   */
  /* Naya item add karna ho to bas is array mein ek entry daal do.      */
  /* ------------------------------------------------------------------ */

  var EXAM_UPDATES = [
    {
      id: 'jkssb-junior-assistant-2026', org: 'JKSSB', badge: '🏛️',
      title: 'JKSSB Junior Assistant Recruitment',
      category: 'state', type: 'vacancy', status: 'apply',
      posts: 409, advt: 'Advt 13 of 2026',
      applyStart: '2027-01-05', applyEnd: '2027-02-03',
      note: 'Stage I OMR (80 marks) + Stage II Type Test (20 marks). Typing: 35 WPM + 90% accuracy. Forms 5 Jan – 3 Feb 2027.',
      url: 'https://jkssb.nic.in', button: 'Apply Now', folder: 'jkssb-junior-assistant'
    },
    {
      id: 'jkssb-constable-telecom', org: 'JKSSB', badge: '📡',
      title: 'JKSSB Constable (Telecommunication) — Exam Date',
      category: 'state', type: 'admit-card', status: 'awaited',
      note: 'Exam postponed; fresh exam date awaited. New date / admit card notice official site par aayega.',
      url: 'https://jkssb.nic.in', button: 'Official Website', folder: ''
    },
    {
      id: 'bsf-hcm-result', org: 'BSF', badge: '🛡️',
      title: 'BSF Head Constable (Ministerial) — Written Result',
      category: 'defence', type: 'result', status: 'awaited',
      note: 'Written result awaited; normalisation in process. Result ke baad typing/skill-test date announce hogi — practice jaari rakho.',
      url: 'https://bsf.gov.in', button: 'Check on Official Site', folder: 'bsf-hcm'
    },
    {
      id: 'crpf-hcm-official', org: 'CRPF', badge: '🛡️',
      title: 'CRPF Head Constable (Ministerial)',
      category: 'defence', type: 'official', status: 'official',
      note: 'Latest vacancy, admit card aur result official CRPF website par check karo.',
      url: 'https://crpf.gov.in', button: 'Official Website', folder: 'crpf-hcm'
    },
    {
      id: 'cisf-hcm-official', org: 'CISF', badge: '🛡️',
      title: 'CISF Head Constable (Ministerial)',
      category: 'defence', type: 'official', status: 'official',
      note: 'Latest vacancy, admit card aur result official CISF website par check karo.',
      url: 'https://cisf.gov.in', button: 'Official Website', folder: 'cisf-hcm'
    },
    {
      id: 'itbp-hcm-official', org: 'ITBP', badge: '🏔️',
      title: 'ITBP Head Constable (Ministerial)',
      category: 'defence', type: 'official', status: 'official',
      note: 'Latest vacancy, admit card aur result official ITBP website par check karo.',
      url: 'https://itbp.gov.in', button: 'Official Website', folder: 'itbp-hcm'
    },
    {
      id: 'ssb-hcm-official', org: 'SSB', badge: '🛡️',
      title: 'SSB Head Constable (Ministerial)',
      category: 'defence', type: 'official', status: 'official',
      note: 'Latest vacancy, admit card aur result official SSB website par check karo.',
      url: 'https://ssb.gov.in', button: 'Official Website', folder: 'ssb-hcm'
    },
    {
      id: 'ssc-official', org: 'SSC', badge: '🏛️',
      title: 'SSC — CHSL / CGL Vacancies, Admit Card & Results',
      category: 'central', type: 'official', status: 'official',
      note: 'SSC ki saari latest vacancies, admit cards aur results official SSC website par milte hain.',
      url: 'https://ssc.gov.in', button: 'Official Website', folder: 'ssc-chsl'
    },
    {
      id: 'railway-rrb-official', org: 'Railway (RRB)', badge: '🚆',
      title: 'Railway RRB — Vacancies, Admit Card & Results',
      category: 'railway', type: 'official', status: 'official',
      note: 'Railway ki latest bharti, admit card aur result official RRB apply portal par check karo.',
      url: 'https://www.rrbapply.gov.in', button: 'Official Website', folder: ''
    }
  ];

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

  /* Level-appropriate signature variants: an Easy passage must not be
     made hard by its own signature sentences. */
  var SIGNATURE_VARIANTS = {
    'extra-tough': {
      medium: [
        'This is the warm-up level of the Extra Tough folder, prepared for students who are building speed with clean accuracy.',
        'Practise this matter calmly, keep your eyes on the passage, and move to the next level when your fingers feel ready.'
      ],
      hard: [
        'This level of the Extra Tough folder contains longer and more complex sentences, with figures, percentages and formal vocabulary throughout the passage.',
        'A champion typist copies such matter without losing rhythm, because every comma, capital letter and number has been placed deliberately.'
      ]
    },
    'bsf-hcm-hindi': {
      hindiEasy: [
        'यह बीएसएफ हिंदी टंकण का सरल अभ्यास है।',
        'रोज़ अभ्यास करने से गति बढ़ती है।'
      ]
    }
  };

  function examSignature(examId, levelKey) {
    var variants = SIGNATURE_VARIANTS[examId];
    if (variants && levelKey && variants[levelKey]) return variants[levelKey];
    return EXAM_SIGNATURES[examId] || [
      'This passage has been prepared specially for the ' + String(examId || 'typing') + ' examination folder of Nova Typing.',
      'Every aspirant of this examination should practise this matter daily with full concentration and honest effort.'
    ];
  }

  /* Weave the exam signature into generated matter: first sentence at the
     start, second sentence at the end, so the full text is unique to the
     exam while the body still gives realistic exam-style practice. */
  function withSignature(examId, body, levelKey) {
    var sig = examSignature(examId, levelKey);
    return sig[0] + ' ' + body + ' ' + sig[1];
  }

  /* ------------------------------------------------------------------ */
  /* Difficulty metrics + level bands (v1.8.16)                          */
  /* Every generated passage is measured and must fall inside its       */
  /* level band before it is served; otherwise the next deterministic   */
  /* seed variant is tried. This guarantees Easy < Medium < Hard <      */
  /* Extra Tough on every date, for every exam, for every student.      */
  /* ------------------------------------------------------------------ */

  function difficultyMetrics(text) {
    var t = String(text || '');
    var words = t.trim() ? t.trim().split(/\s+/) : [];
    var n = Math.max(1, words.length);
    var clean = words.map(function (w) {
      return w.replace(/[^A-Za-z\u0900-\u097F]/g, '');
    }).filter(function (w) { return w.length > 0; });
    var totalLen = 0, longWords = 0;
    clean.forEach(function (w) {
      var len = Array.from(w).length;
      totalLen += len;
      if (len >= 8) longWords++;
    });
    var sentences = t.split(/[.!?\u0964]+/).filter(function (x) { return x.trim().length > 2; });
    var punct = (t.match(/[,;:"'()\-—%]/g) || []).length;
    var caps = (t.match(/\b[A-Z][a-z]+\b/g) || []).length;
    var nums = words.filter(function (w) { return /[0-9]/.test(w); }).length;
    var m = {
      words: words.length,
      avgWordLength: clean.length ? totalLen / clean.length : 0,
      longWordPct: clean.length ? 100 * longWords / clean.length : 0,
      sentenceLength: words.length / Math.max(1, sentences.length),
      punctPer100: 100 * punct / n,
      capsPer100: 100 * caps / n,
      numbersPer100: 100 * nums / n
    };
    /* Composite difficulty: vocabulary weight dominates, then sentence
       length, punctuation density and numbers/figures. */
    m.score = m.avgWordLength * 10 + m.longWordPct * 0.5 +
      m.sentenceLength * 0.3 + m.punctPer100 * 1.2 +
      m.numbersPer100 * 1.5 + m.capsPer100 * 0.3;
    return m;
  }

  /* Bands are checked on the FINAL text (exam signature included). */
  var LEVEL_BANDS = {
    easy:       { maxAvg: 5.05, maxLong: 15, maxSent: 16, maxNum: 0,    maxScore: 74 },
    medium:     { minAvg: 5.25, maxAvg: 6.15, minLong: 17, maxLong: 34, minSent: 14.5, maxSent: 24, minScore: 74, maxScore: 100 },
    hard:       { minAvg: 6.0,  minLong: 31, minSent: 20, minPunct: 6, minNum: 0.5, minScore: 96 },
    extraTough: { minPunct: 18, minNum: 7, minScore: 112 },
    hindiEasy:  { maxSent: 13, maxNum: 0, maxScore: 62 },
    hindiMedium:{ minSent: 11.5, maxSent: 19, minScore: 52, maxScore: 78 },
    hindiHard:  { minSent: 16.5, minNum: 0.4, minScore: 70 }
  };

  function inBand(m, band) {
    if (!band) return true;
    if (band.minAvg != null && m.avgWordLength < band.minAvg) return false;
    if (band.maxAvg != null && m.avgWordLength > band.maxAvg) return false;
    if (band.minLong != null && m.longWordPct < band.minLong) return false;
    if (band.maxLong != null && m.longWordPct > band.maxLong) return false;
    if (band.minSent != null && m.sentenceLength < band.minSent) return false;
    if (band.maxSent != null && m.sentenceLength > band.maxSent) return false;
    if (band.minPunct != null && m.punctPer100 < band.minPunct) return false;
    if (band.minNum != null && m.numbersPer100 < band.minNum) return false;
    if (band.maxNum != null && m.numbersPer100 > band.maxNum) return false;
    if (band.minScore != null && m.score < band.minScore) return false;
    if (band.maxScore != null && m.score > band.maxScore) return false;
    return true;
  }

  /* Distance outside the band, for picking the closest candidate if no
     seed variant lands inside (should not happen with current banks). */
  function bandDistance(m, band) {
    if (!band) return 0;
    var d = 0;
    function gap(v, min, max, w) {
      if (min != null && v < min) d += (min - v) * w;
      if (max != null && v > max) d += (v - max) * w;
    }
    gap(m.avgWordLength, band.minAvg, band.maxAvg, 10);
    gap(m.longWordPct, band.minLong, band.maxLong, 0.5);
    gap(m.sentenceLength, band.minSent, band.maxSent, 0.3);
    gap(m.punctPer100, band.minPunct, null, 1.2);
    gap(m.numbersPer100, band.minNum, band.maxNum, 1.5);
    gap(m.score, band.minScore, band.maxScore, 1);
    return d;
  }

  /*
   * buildLevelPassage(bank, seed, targetWords, levelKey, opts)
   * opts: { exclude: {sentence:true}, wrap: function(body)->finalText }
   * Tries deterministic seed variants until the final text passes the
   * level band. Returns { text (final), body, used, metrics }.
   */
  function buildLevelPassage(bank, seed, targetWords, levelKey, opts) {
    opts = opts || {};
    var band = LEVEL_BANDS[levelKey];
    var best = null;
    for (var k = 0; k < 60; k++) {
      var built = buildFromBankEx(bank, seed + (k ? ':try' + k : ''), targetWords, opts.exclude || null);
      var finalText = opts.wrap ? opts.wrap(built.text) : built.text;
      var m = difficultyMetrics(finalText);
      var cand = { text: finalText, body: built.text, used: built.used, metrics: m };
      if (inBand(m, band)) return cand;
      var dist = bandDistance(m, band);
      if (!best || dist < best.dist) { cand.dist = dist; best = cand; }
    }
    return best;
  }

  /* Which difficulty a numbered exam-folder test is. Single source of
     truth: passageFor() builds exactly this level, and the app labels
     tests with this same function (JKSSB previously mismatched). */
  function difficultyForTest(examId, testNo) {
    var n = parseInt(testNo, 10);
    if (!isFinite(n) || n < 1) n = 1;
    if (examId === 'extra-tough') return 'Extra Tough';
    if (DEFENCE_IDS[examId] || examId === 'jkssb-junior-assistant' || examId === 'bsf-hcm-hindi') {
      return n % 3 === 0 ? 'Hard' : 'Medium';
    }
    return n % 5 === 0 ? 'Hard' : 'Medium';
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
    var levelKey = BANKS[level] ? level : 'medium';
    return buildLevelPassage(bank, 'seed:' + String(seedStr) + ':' + String(level),
      targetWords || 350, levelKey).text;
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
    var difficulty = difficultyForTest(examId, n);
    var bank, levelKey, target;
    if (exam && exam.languages.length === 1 && exam.languages[0] === 'hi') {
      /* Hindi folder: Medium/Hard are truly graded Hindi pools. */
      bank = difficulty === 'Hard' ? HINDI_HARD : HINDI_MEDIUM;
      levelKey = difficulty === 'Hard' ? 'hindiHard' : 'hindiMedium';
      target = 305;
    } else if (examId === 'extra-tough') {
      bank = EXTRA_TOUGH; levelKey = 'extraTough'; target = 365;
    } else if (exam && exam.passageWords) {
      /* JKSSB JA: 550-word passage; signature adds ~55 words on top. */
      bank = difficulty === 'Hard' ? HARD : MEDIUM;
      levelKey = difficulty === 'Hard' ? 'hard' : 'medium';
      target = exam.passageWords - 55;
    } else {
      /* Medium tests are pure MEDIUM bank, Hard tests pure HARD bank —
         previously defence "Medium" was a medium+hard mix almost as
         difficult as Hard, so the label meant little. */
      bank = difficulty === 'Hard' ? HARD : MEDIUM;
      levelKey = difficulty === 'Hard' ? 'hard' : 'medium';
      target = 360;
    }
    /* Exam signature guarantees this test's matter/PDF never matches
       another exam's test with the same number; band is checked on the
       final signed text. */
    return buildLevelPassage(bank, seed, target, levelKey, {
      wrap: function (body) { return withSignature(examId, body, levelKey); }
    }).text;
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
        { level: 'easy', target: Math.round(exam.passageWords * 0.5) },
        { level: 'medium', target: Math.round(exam.passageWords * 0.75) },
        { level: 'hard', target: exam.passageWords - 55 }
      ];
    }
    if (exam && exam.languages.length === 1 && exam.languages[0] === 'hi') {
      /* Hindi sentences are shorter; graded daily lengths around the
         300-word exam requirement. */
      levels = [
        { level: 'easy', target: 150 },
        { level: 'medium', target: 260 },
        { level: 'hard', target: 300 }
      ];
    }
    var isHindi = !!(exam && exam.languages.length === 1 && exam.languages[0] === 'hi');
    var out = {};
    levels.forEach(function (cfg) {
      /* Bank + band per level. Extra Tough folder daily is graded too:
         Easy = Medium bank, Medium = Hard bank, Hard = Extra Tough
         bank (previously all three were the same Extra Tough bank). */
      var bank, levelKey;
      if (isHindi) {
        bank = cfg.level === 'easy' ? HINDI_EASY : cfg.level === 'hard' ? HINDI_HARD : HINDI_MEDIUM;
        levelKey = cfg.level === 'easy' ? 'hindiEasy' : cfg.level === 'hard' ? 'hindiHard' : 'hindiMedium';
      } else if (examId === 'extra-tough') {
        bank = cfg.level === 'easy' ? MEDIUM : cfg.level === 'hard' ? EXTRA_TOUGH : HARD;
        levelKey = cfg.level === 'easy' ? 'medium' : cfg.level === 'hard' ? 'extraTough' : 'hard';
      } else {
        bank = BANKS[cfg.level];
        levelKey = cfg.level;
      }
      var list = [];
      var usedToday = {}; /* no sentence repeats across the 4 passages */
      for (var i = 1; i <= 4; i++) {
        var seed = 'daily:' + date + ':' + (examId || 'general') + ':' + cfg.level + ':' + i;
        var built = buildLevelPassage(bank, 'seed:' + seed + ':' + levelKey, cfg.target, levelKey, {
          exclude: usedToday,
          wrap: examId ? function (body) { return withSignature(examId, body, levelKey); } : null
        });
        Object.keys(built.used).forEach(function (sent) { usedToday[sent] = true; });
        var titles = DAILY_TITLES[cfg.level];
        var title = titles[hashSeed(seed) % titles.length];
        list.push({
          id: 'daily-' + date + '-' + (examId || 'general') + '-' + cfg.level + '-' + i,
          title: (exam ? exam.short + ' ' : '') + title + ' ' + i,
          level: cfg.level,
          examId: examId || '',
          text: built.text,
          words: wordCount(built.text),
          difficultyScore: Math.round(built.metrics.score * 10) / 10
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
    difficultyMetrics: difficultyMetrics,
    difficultyForTest: difficultyForTest,
    LEVEL_BANDS: LEVEL_BANDS,
    LESSONS: LESSONS,
    SPEED_TEXTS: SPEED_TEXTS,
    HINDI_PASSAGES: HINDI_PASSAGES,
    STENO_DICTATIONS: STENO_DICTATIONS,
    NEWS: NEWS,
    GAMES: GAMES,
    NOTICE_DEFAULT: NOTICE_DEFAULT,
    EXAM_UPDATES: EXAM_UPDATES
  };
});
