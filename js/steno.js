/* Nova Typing — Steno AI Dictator engine (v1.8.25)
   Developer: MrHCM (DAWAR MASOOD)
   Dawar: "AI dictator chahiye jis ki voice bilkul ek insaan ki tarah
   ho, male female voice ka option bhi ho."
   Sach ye hai: browser/device ki Web Speech voices use hoti hain —
   ye engine unmein se SABSE natural (Neural/Natural/Google/Microsoft
   en-IN) voice auto-pick karta hai. Studio AI ka jhoota dawa nahi;
   Chrome par sabse achi voices milti hain. Lazy-loaded: boot halka. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NovaSteno = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Known voice-name genders (Web Speech API gender nahi deta,
     naam se pehchante hain; explicit Male/Female naam sabse pakka). */
  var FEMALE = ['female','zira','aria','jenny','sonia','neerja','heera','kalpana','veena','lekha','priya','ananya','sara','samantha','karen','moira','tessa','fiona','susan','catherine','linda','hazel','eva','lucia','joana','salli','joanna','ivy','kendra','kimberly','amy','emma','nicole','veena','aditi','raveena','swara','madhur'];
  var MALE = ['male','david','ravi','hemant','prabhat','arjun','rohit','daniel','alex','fred','george','ryan','guy','christopher','eric','brian','matthew','james','richard','mark','andrew','arthur','russell','justin','joey','kevin','geraint','rishi','kabir','aditya','shaan'];
  function genderOf(voice) {
    var n = ' ' + String((voice && voice.name) || '').toLowerCase() + ' ';
    if (/\bfemale\b/.test(n)) return 'female';
    if (/\bmale\b/.test(n)) return 'male';
    var i;
    for (i = 0; i < FEMALE.length; i++) if (n.indexOf(FEMALE[i]) >= 0) return 'female';
    for (i = 0; i < MALE.length; i++) if (n.indexOf(MALE[i]) >= 0) return 'male';
    return 'unknown';
  }

  /* Human-like score: Neural/Natural sabse upar, phir language match
     (en-IN > en-GB > en-US > en; Hindi dictation par hi-IN), phir
     Google/Microsoft quality voices. */
  function voiceScore(voice, lang) {
    var name = String((voice && voice.name) || '').toLowerCase();
    var vlang = String((voice && voice.lang) || '').toLowerCase().replace('_', '-');
    var s = 0;
    if (/natural|neural/.test(name)) s += 100;
    if (/premium|enhanced|wavenet|studio/.test(name)) s += 70;
    if (/online/.test(name)) s += 35;
    if (lang === 'hi') {
      if (vlang.indexOf('hi-in') === 0) s += 220;
      else if (vlang.indexOf('hi') === 0) s += 180;
      else if (vlang.indexOf('en-in') === 0) s += 25;
    } else {
      if (vlang.indexOf('en-in') === 0) s += 90;
      else if (vlang.indexOf('en-gb') === 0) s += 70;
      else if (vlang.indexOf('en-us') === 0) s += 60;
      else if (vlang.indexOf('en') === 0) s += 45;
      if (/india|indian/.test(name)) s += 25;
    }
    if (/google/.test(name)) s += 30;
    if (/microsoft/.test(name)) s += 25;
    if (voice && voice.default) s += 5;
    return s;
  }

  function sortVoices(voices, lang) {
    return (voices || []).slice().sort(function (a, b) {
      return voiceScore(b, lang) - voiceScore(a, lang);
    });
  }

  /* Gender preference: us gender ki best voice; na mile to overall
     best (fallback flag taake UI sach bata sake). */
  function pickVoice(voices, lang, gender) {
    var sorted = sortVoices(voices, lang);
    if (!sorted.length) return { voice: null, fallback: true };
    if (gender === 'male' || gender === 'female') {
      for (var i = 0; i < sorted.length; i++) {
        if (genderOf(sorted[i]) === gender) return { voice: sorted[i], fallback: false };
      }
      return { voice: sorted[0], fallback: true };
    }
    return { voice: sorted[0], fallback: false };
  }

  function groupVoices(voices, lang) {
    var sorted = sortVoices(voices, lang);
    return {
      female: sorted.filter(function (v) { return genderOf(v) === 'female'; }),
      male: sorted.filter(function (v) { return genderOf(v) === 'male'; }),
      other: sorted.filter(function (v) { return genderOf(v) === 'unknown'; })
    };
  }

  /* Dictation speed: ~150 WPM = rate 1.0 (typical TTS). */
  function rateForWpm(wpm, fineTune) {
    var r = (Number(wpm) || 100) / 150 * (Number(fineTune) || 1);
    return Math.max(0.4, Math.min(1.8, Math.round(r * 100) / 100));
  }

  /* Phrases: continuous = sentences; phrase mode = 5-8 word chunks
     (shorthand likhne ka time mile). Punctuation saath rehta hai. */
  function splitPhrases(text, mode) {
    var clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    var sentences = clean.match(/[^.!?।]+[.!?।]*/g) || [clean];
    sentences = sentences.map(function (s) { return s.trim(); }).filter(Boolean);
    if (mode !== 'phrase') return sentences;
    var out = [];
    sentences.forEach(function (sentence) {
      var words = sentence.split(' ');
      var i = 0;
      while (i < words.length) {
        var take = Math.min(words.length - i, words.length - i <= 9 ? words.length - i : 7);
        out.push(words.slice(i, i + take).join(' '));
        i += take;
      }
    });
    return out;
  }

  function wordsOf(text) {
    return String(text || '').trim().split(/\s+/).filter(Boolean);
  }

  /* Transcription scoring summary (detailed check Match Code se bhi
     hota hai): accuracy, correct, omissions, extra, wrong. */
  function scoreSummary(result, originalText, typedText) {
    var summary = (result && result.mistakeSummary) || [];
    function count(key) {
      for (var i = 0; i < summary.length; i++) {
        if (summary[i].type === key) return summary[i].occurrences || 0;
      }
      return 0;
    }
    var total = wordsOf(originalText).length;
    var correct = result && result.correctWords != null ? result.correctWords : 0;
    return {
      totalWords: total,
      typedWords: wordsOf(typedText).length,
      correctWords: correct,
      omissions: count('missing'),
      extra: count('extra'),
      wrong: count('incorrect'),
      accuracy: total ? Math.round(correct / total * 10000) / 100 : 0
    };
  }

  /* Exam presets (practice speeds; official notification confirm karein) */
  var PRESETS = [
    { id: 'ssc-d', name: 'SSC Stenographer Grade D', wpm: 80, transcriptionMin: 50, note: '80 WPM dictation practice' },
    { id: 'ssc-c', name: 'SSC Stenographer Grade C', wpm: 100, transcriptionMin: 40, note: '100 WPM dictation practice' },
    { id: 'bsf-asi', name: 'BSF ASI (Steno)', wpm: 80, transcriptionMin: 50, note: '80 WPM dictation practice' },
    { id: 'court', name: 'Court Stenographer', wpm: 120, transcriptionMin: 30, note: '120 WPM fast dictation practice' },
    { id: 'beginner', name: 'Beginner Practice', wpm: 60, transcriptionMin: 30, note: '60 WPM slow start' }
  ];

  /* ---------------------------------------------------------------- */
  /* Daily Steno Matter (v1.8.25, Dawar: "roz different matter")       */
  /* Date-seeded: sab students ko same day same matter, roz naya.      */
  /* Topic/difficulty/speed 14-day cycle mein rotate hote hain; text   */
  /* seed mein date hai, isliye cycle repeat par bhi matter alag —     */
  /* ek mahine mein koi repeat nahi. Text data.js ke graded banks se  */
  /* passageBySeed() se banta hai (generator app pass karta hai, taake */
  /* ye engine lazy-load rahe aur boot halka rahe).                    */
  /* ---------------------------------------------------------------- */
  var DAILY_PLAN = [
    ['Governance & Policy', 'Medium', 80, 'en', 'medium'],
    ['Court Stenographer', 'Hard', 100, 'en', 'hard'],
    ['SSC / BSF ASI Steno', 'Medium', 80, 'en', 'medium'],
    ['Economy & Banking', 'Hard', 100, 'en', 'hard'],
    ['Education', 'Easy', 60, 'en', 'easy'],
    ['Health & Environment', 'Medium', 80, 'en', 'medium'],
    ['Hindi Steno', 'Medium', 80, 'hi', 'hindiMedium'],
    ['Parliament & Constitution', 'Extra Hard', 120, 'en', 'extraTough'],
    ['Agriculture & Rural Development', 'Medium', 80, 'en', 'medium'],
    ['Science & Technology', 'Hard', 100, 'en', 'hard'],
    ['Defence & Security', 'Medium', 80, 'en', 'medium'],
    ['Social Welfare', 'Easy', 60, 'en', 'easy'],
    ['Transport & Infrastructure', 'Hard', 100, 'en', 'hard'],
    ['Hindi Steno', 'Hard', 100, 'hi', 'hindiHard']
  ];

  function isValidDateStr(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
    var p = String(s).split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    return d.getUTCFullYear() === +p[0] && d.getUTCMonth() === +p[1] - 1 && d.getUTCDate() === +p[2];
  }
  function dayNumber(dateStr) {
    var p = String(dateStr).split('-');
    return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000);
  }
  function addDays(dateStr, delta) {
    var p = String(dateStr).split('-');
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + (delta || 0)));
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }

  /* Sirf plan (bina text) — pichhle 7 din ki list ke liye halka. */
  function dailyPlan(dateStr) {
    var date = isValidDateStr(dateStr) ? dateStr : addDays('2027-01-01', 0);
    var row = DAILY_PLAN[((dayNumber(date) % DAILY_PLAN.length) + DAILY_PLAN.length) % DAILY_PLAN.length];
    return {
      date: date, topic: row[0], difficulty: row[1], speedWpm: row[2],
      lang: row[3], level: row[4], targetWords: row[2] * 4
    };
  }

  function dailyMatter(dateStr, passageBySeed) {
    var plan = dailyPlan(dateStr);
    var text = passageBySeed('steno-daily:' + plan.date + ':' + plan.topic, plan.level, plan.targetWords, plan.topic);
    return {
      id: 'steno-daily-' + plan.date,
      title: 'Daily Steno Matter — ' + plan.date,
      date: plan.date, topic: plan.topic, difficulty: plan.difficulty,
      speedWpm: plan.speedWpm, lang: plan.lang, text: text,
      words: wordsOf(text).length, daily: true
    };
  }

  /* Aaj samet pichhle `days` din ke plans, naya pehle. */
  function recentDailyPlans(dateStr, days) {
    var n = Math.max(1, Math.min(31, days || 7)), out = [];
    for (var i = 0; i < n; i++) out.push(dailyPlan(addDays(dateStr, -i)));
    return out;
  }

  /* ---------------------------------------------------------------- */
  /* Upload Your Own Matter (v1.8.25)                                  */
  /* .txt/.md file device par hi read hoti hai — server par kabhi      */
  /* upload nahi hoti. PDF/DOCX par sach message: txt save karo ya     */
  /* paste karo (heavy library nahi jodi, app halki rahe).             */
  /* ---------------------------------------------------------------- */
  var MAX_UPLOAD_BYTES = 1024 * 1024; /* 1 MB */
  var MIN_MATTER_WORDS = 20;
  var MAX_MATTER_WORDS = 3000;

  function matterFileKind(name) {
    var ext = String(name || '').toLowerCase().split('.').pop();
    if (ext === 'txt' || ext === 'text') return 'txt';
    if (ext === 'md' || ext === 'markdown') return 'md';
    if (ext === 'pdf') return 'pdf';
    if (ext === 'doc' || ext === 'docx') return 'docx';
    return 'other';
  }

  function validateMatterFile(meta) {
    meta = meta || {};
    var kind = matterFileKind(meta.name);
    if (kind === 'pdf' || kind === 'docx') {
      return { ok: false, kind: kind, error: 'PDF/DOCX file direct nahi chalegi — matter ko .txt file mein save karke upload karo, ya text copy karke neeche paste box mein daal do.' };
    }
    if (kind === 'other') {
      return { ok: false, kind: kind, error: 'Sirf .txt ya .md file chalegi. Apna matter text file mein save karke upload karo.' };
    }
    if (!meta.size) return { ok: false, kind: kind, error: 'File khaali hai — matter wali .txt/.md file choose karo.' };
    if (meta.size > MAX_UPLOAD_BYTES) {
      return { ok: false, kind: kind, error: 'File bahut badi hai (max 1 MB). Matter ka sirf dictation wala hissa alag .txt file mein rakho.' };
    }
    return { ok: true, kind: kind };
  }

  /* Markdown saaf karke bolne layak saaf text: headings, bold, links,
     list nishan hat-te hain; punctuation barkarar rehta hai. */
  function cleanMatterText(raw, kind) {
    var t = String(raw || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    if (kind === 'md') {
      t = t.replace(/```[^\n]*\n?/g, '\n')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/^\s{0,3}#{1,6}\s+/gm, '')
        .replace(/^\s*>\s?/gm, '')
        .replace(/^\s*[-*+]\s+/gm, '')
        .replace(/^\s*\d+[.)]\s+/gm, '')
        .replace(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/gm, ' ')
        .replace(/(\*\*|__)(.+?)\1/g, '$2')
        .replace(/(\*|_)(.+?)\1/g, '$2')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/~~(.+?)~~/g, '$1')
        .replace(/<[^>]+>/g, ' ');
    }
    return t.split('\n').map(function (line) { return line.trim(); })
      .filter(Boolean).join(' ')
      .replace(/\s+/g, ' ')
      .replace(/\s+([,.;:!?%।])/g, '$1')
      .trim();
  }

  function detectLang(text) {
    var dev = (String(text || '').match(/[ऀ-ॿ]/g) || []).length;
    var lat = (String(text || '').match(/[A-Za-z]/g) || []).length;
    return dev > 20 && dev > lat * 0.3 ? 'hi' : 'en';
  }

  /* File meta + raw text -> tayyar dictation matter ya saaf error. */
  function prepareUploadedMatter(meta, rawText) {
    var v = validateMatterFile(meta);
    if (!v.ok) return v;
    var text = cleanMatterText(rawText, v.kind);
    var words = wordsOf(text).length;
    if (words < MIN_MATTER_WORDS) {
      return { ok: false, kind: v.kind, error: 'Matter bahut chota hai (' + words + ' words). Dictation ke liye kam se kam ' + MIN_MATTER_WORDS + ' words chahiye.' };
    }
    if (words > MAX_MATTER_WORDS) {
      return { ok: false, kind: v.kind, error: 'Matter bahut lamba hai (' + words + ' words, max ' + MAX_MATTER_WORDS + '). Use chote hisso mein baant kar ek-ek upload karo.' };
    }
    var base = String((meta && meta.name) || 'My Matter').replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
    return {
      ok: true, kind: v.kind, text: text, words: words, lang: detectLang(text),
      title: '📤 ' + (base || 'My Own Matter'), uploaded: true
    };
  }

  /* Daily card + upload box ka HTML (lazy file mein, boot halka).
     esc app ka HTML-escape helper hai. */
  function dailyCardHtml(today, recent, esc) {
    function planLine(p) {
      return esc(p.topic) + ' · ' + esc(p.difficulty) + ' · Suggested ' + p.speedWpm + ' WPM · ' +
        (p.lang === 'hi' ? 'Hindi' : 'English') + ' · ~' + p.targetWords + ' words';
    }
    return '<div class="card card-pad daily-matter-card">' +
      '<h3 class="section-title">📅 Today\'s Steno Matter (' + esc(today.date) + ')</h3>' +
      '<p class="muted small">Roz naya matter — sab students ko aaj yahi milega. Topic, difficulty aur speed roz rotate hote hain.</p>' +
      '<p id="dailyInfo"><strong>' + planLine(today) + '</strong></p>' +
      '<div class="row row-wrap"><button class="btn btn-primary" id="dailyUse">▶️ Use Today\'s Matter</button>' +
      '<label class="label">Ya pichhli date <input type="date" class="input" id="dailyDate" value="' + esc(today.date) + '" max="' + esc(today.date) + '"></label></div>' +
      '<p class="muted small">Pichhle 7 din:</p><div class="row row-wrap" id="dailyRecent">' +
      recent.map(function (p, i) {
        return '<button class="chip' + (i === 0 ? ' active' : '') + '" data-daily-date="' + esc(p.date) + '" title="' + planLine(p) + '">' +
          (i === 0 ? 'Today' : i === 1 ? 'Yesterday' : esc(p.date.slice(5))) + ' · ' + p.speedWpm + ' WPM</button>';
      }).join('') + '</div>' +
      '<p class="muted small" id="matterInfo"></p></div>';
  }

  function uploadHtml() {
    return '<div class="field"><label class="label">📤 Upload Your Own Matter (.txt / .md)</label>' +
      '<div class="row row-wrap"><input type="file" class="input file-input" id="matterFile" accept=".txt,.md,.pdf,.docx,text/plain,text/markdown">' +
      '<button class="btn btn-ghost hidden" id="uploadClear">✕ Remove Uploaded Matter</button></div>' +
      '<p class="muted small" id="uploadStatus">Apni dictation file choose karo — file sirf tumhare device par read hogi, server par kabhi upload nahi hogi. PDF/DOCX ho to pehle .txt mein save karo ya text paste karo.</p></div>';
  }

  /* Daily/upload UI wiring (app se callbacks: $, $all, esc, toast,
     dictation, setSpeed, loadVoices; matter shared state object hai:
     {source:'set'|'daily'|'upload'|'custom', daily, uploaded}).
     Lazy file mein hai taake boot JS halka rahe. */
  function bindMatterTools(o) {
    var matter = o.matter;
    function refresh() {
      var d = o.dictation(), el = o.$('#matterInfo');
      if (el) el.textContent = '▶️ Selected matter: ' + d.title + ' · ' + wordsOf(d.text).length +
        ' words · ' + (d.lang === 'hi' ? 'Hindi' : 'English');
      o.$all('#dailyRecent .chip').forEach(function (c) {
        c.classList.toggle('active', matter.source === 'daily' && !!matter.daily &&
          c.getAttribute('data-daily-date') === matter.daily.date);
      });
    }
    function useDaily(dateStr) {
      if (!isValidDateStr(dateStr)) { o.toast('Sahi date choose karo.'); return; }
      if (dateStr > o.today) { o.toast('Future ka matter abhi nahi aaya — aaj ya pichhli date choose karo.'); return; }
      matter.daily = dailyMatter(dateStr, o.passageBySeed);
      matter.source = 'daily';
      o.$('#dailyDate').value = dateStr;
      o.$('#dailyInfo').innerHTML = '<strong>' + o.esc(matter.daily.topic) + ' · ' + o.esc(matter.daily.difficulty) +
        ' · Suggested ' + matter.daily.speedWpm + ' WPM · ' + (matter.daily.lang === 'hi' ? 'Hindi' : 'English') +
        ' · ' + matter.daily.words + ' words · ' + o.esc(dateStr) + '</strong>';
      o.setSpeed(matter.daily.speedWpm);
      o.$('#originalBox').classList.add('hidden');
      o.loadVoices(); refresh();
      o.toast('📅 ' + (dateStr === o.today ? "Today's" : dateStr) + ' steno matter ready — ' + matter.daily.speedWpm + ' WPM suggested.');
    }
    o.$('#dailyUse').addEventListener('click', function () { useDaily(o.today); });
    o.$('#dailyDate').addEventListener('change', function (e) { useDaily(e.target.value); });
    o.$all('#dailyRecent .chip').forEach(function (c) {
      c.addEventListener('click', function () { useDaily(c.getAttribute('data-daily-date')); });
    });
    o.$('#customText').addEventListener('input', function (e) {
      var v = e.target.value.trim();
      matter.source = matter.uploaded && v === matter.uploaded.text ? 'upload'
        : v ? 'custom' : (matter.daily ? 'daily' : 'set');
      refresh();
    });
    o.$('#matterFile').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var status = o.$('#uploadStatus');
      var v = validateMatterFile(file);
      if (!v.ok) { status.textContent = '⚠️ ' + v.error; o.toast(v.error); e.target.value = ''; return; }
      status.textContent = '⏳ File read ho rahi hai…';
      var read = file.text ? file.text() : new Promise(function (resolve, reject) {
        var r = new FileReader();
        r.onload = function () { resolve(r.result); };
        r.onerror = reject;
        r.readAsText(file);
      });
      read.then(function (raw) {
        var m = prepareUploadedMatter(file, raw);
        if (!m.ok) { status.textContent = '⚠️ ' + m.error; o.toast(m.error); e.target.value = ''; return; }
        matter.uploaded = m;
        matter.source = 'upload';
        o.$('#customText').value = m.text;
        o.$('#uploadClear').classList.remove('hidden');
        o.$('#originalBox').classList.add('hidden');
        status.textContent = '✅ ' + file.name + ' ready — ' + m.words + ' words · ' +
          (m.lang === 'hi' ? 'Hindi' : 'English') + ' matter. File device par hi hai, server par upload nahi hui.';
        o.loadVoices(); refresh();
        o.toast('📤 Apna matter ready hai — Play Dictation dabao.');
      }).catch(function () {
        status.textContent = '⚠️ File read nahi ho saki — dobara try karo ya text paste kar do.';
        e.target.value = '';
      });
    });
    o.$('#uploadClear').addEventListener('click', function () {
      matter.uploaded = null;
      o.$('#matterFile').value = '';
      o.$('#customText').value = '';
      this.classList.add('hidden');
      matter.source = matter.daily ? 'daily' : 'set';
      o.$('#uploadStatus').textContent = 'Uploaded matter hata diya gaya hai.';
      o.loadVoices(); refresh();
    });
    refresh();
    return { refresh: refresh, useDaily: useDaily };
  }

  return {
    genderOf: genderOf, voiceScore: voiceScore, sortVoices: sortVoices,
    pickVoice: pickVoice, groupVoices: groupVoices, rateForWpm: rateForWpm,
    splitPhrases: splitPhrases, wordsOf: wordsOf, scoreSummary: scoreSummary,
    PRESETS: PRESETS,
    DAILY_PLAN: DAILY_PLAN, isValidDateStr: isValidDateStr, addDays: addDays,
    dailyPlan: dailyPlan, dailyMatter: dailyMatter, recentDailyPlans: recentDailyPlans,
    MAX_UPLOAD_BYTES: MAX_UPLOAD_BYTES, MIN_MATTER_WORDS: MIN_MATTER_WORDS,
    MAX_MATTER_WORDS: MAX_MATTER_WORDS, matterFileKind: matterFileKind,
    validateMatterFile: validateMatterFile, cleanMatterText: cleanMatterText,
    detectLang: detectLang, prepareUploadedMatter: prepareUploadedMatter,
    dailyCardHtml: dailyCardHtml, uploadHtml: uploadHtml, bindMatterTools: bindMatterTools
  };
});
