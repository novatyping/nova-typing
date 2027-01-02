  (function () {
  'use strict';
  var D = window.NovaData, S = window.NovaScoring, Store = window.NovaStore;
  var pdfLoading = null, pdfBusy = false;
  function ensurePdf() {
    if (window.NovaPdf) return Promise.resolve(window.NovaPdf);
    if (!pdfLoading) pdfLoading = new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      var ver = (window.NOVA_CONFIG && window.NOVA_CONFIG.version) || '';
      sc.src = 'js/pdf.js' + (ver ? '?v=' + ver : ''); sc.async = true;
      var timer = setTimeout(function () {
        pdfLoading = null; reject(new Error('pdf load timeout'));
      }, 15000);
      sc.onload = function () {
        clearTimeout(timer);
        if (window.NovaPdf) resolve(window.NovaPdf);
        else { pdfLoading = null; reject(new Error('pdf load failed')); }
      };
      sc.onerror = function () {
        clearTimeout(timer); pdfLoading = null; reject(new Error('pdf load failed'));
      };
      document.head.appendChild(sc);
    });
    return pdfLoading;
  }
  function preloadPdf() { ensurePdf().catch(function () {}); }
  function pdfFallbackLink(name, blob, btn) {
    try {
      var old = document.getElementById('pdfFallbackLink');
      if (old) old.remove();
      var a = document.createElement('a');
      a.id = 'pdfFallbackLink'; a.href = blob._novaUrl || URL.createObjectURL(blob);
      a.download = name; a.target = '_blank'; a.rel = 'noopener';
      a.className = 'btn btn-primary';
      a.textContent = '⬇️ Tap here to open / save PDF';
      a.style.cssText = 'display:block;margin:12px auto;max-width:420px;text-align:center';
      if (btn && btn.parentNode) btn.parentNode.insertBefore(a, btn.nextSibling);
      else document.body.appendChild(a);
      setTimeout(function () { if (a.isConnected) a.remove(); }, 180000);
      return a;
    } catch (e) { return null; }
  }
  function downloadPdf(name, pages, btn) {
    if (pdfBusy) { toast('PDF ban raha hai — ek second rukiye…'); return Promise.reject(new Error('pdf busy')); }
    if (window.NovaPdf && pages && pages.length <= 3) {
      try {
        var blob = window.NovaPdf.buildPdf(pages);
        if (!blob || blob.size < 800) throw new Error('pdf empty');
        window.NovaPdf.saveBlob(name, blob);
        pdfFallbackLink(name, blob, btn);
        toast('✅ PDF downloaded — na aaye to neeche wale button par tap karein.');
        return Promise.resolve(blob);
      } catch (err) {
        toast('⚠️ PDF nahi ban saka — dobara tap karein.');
        return Promise.reject(err);
      }
    }
    pdfBusy = true;
    var oldHtml = btn ? btn.innerHTML : null;
    if (btn) { btn.disabled = true; btn.classList.add('pdf-preparing'); btn.innerHTML = '⏳ Preparing PDF…'; }
    function restore() {
      pdfBusy = false;
      if (btn && btn.isConnected) {
        btn.disabled = false; btn.classList.remove('pdf-preparing');
        if (oldHtml != null) btn.innerHTML = oldHtml;
      }
    }
    return ensurePdf().then(function (Pdf) {
      return Pdf.downloadAsync(name, pages, function (pct) {
        if (btn && btn.isConnected) btn.innerHTML = '⏳ Preparing PDF… ' + pct + '%';
      });
    }).then(function (blob) {
      restore(); pdfFallbackLink(name, blob, btn);
      toast('✅ PDF downloaded — na aaye to "Tap here" button dabayein.');
      return blob;
    }).catch(function (err) {
      restore();
      if (!err || err.message !== 'pdf busy') toast('⚠️ PDF nahi ban saka — internet check karke dobara tap karein.');
      throw err;
    });
  }
  function downloadResultImage(filename,title,subtitle,lines){
    var cv=document.createElement('canvas');cv.width=1240;
    var c=cv.getContext('2d');
    function wrap(text,font,maxW){
      c.font=font;var words=String(text==null?'':text).split(/\s+/).filter(Boolean),out=[],line='';
      if(!words.length)return[''];
      words.forEach(function(w){
        while(c.measureText(w).width>maxW&&w.length>1){
          var cut=w.length-1;while(cut>1&&c.measureText(w.slice(0,cut)).width>maxW)cut--;
          if(line){out.push(line);line='';}out.push(w.slice(0,cut));w=w.slice(cut);
        }
        var next=line?line+' '+w:w;
        if(c.measureText(next).width<=maxW)line=next;else{out.push(line);line=w;}
      });
      if(line)out.push(line);return out;
    }
    var titleLines=wrap(title,'bold 52px Georgia,serif',1040);
    var subLines=wrap(subtitle||'','38px Georgia,serif',1040);
    var body=[];
    (lines||[]).forEach(function(ln){body=body.concat(wrap(ln,'38px Georgia,serif',1040));});
    var y=150,titleH=titleLines.length*62,subH=subLines.length*50;
    cv.height=Math.max(1000,y+titleH+subH+40+body.length*54+150);
    c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,1240,cv.height);
    c.strokeStyle='#111';c.lineWidth=3;c.strokeRect(48,48,1144,cv.height-96);
    c.fillStyle='#111';c.textAlign='center';c.font='bold 52px Georgia,serif';
    titleLines.forEach(function(ln){c.fillText(ln,620,y);y+=62;});
    c.font='38px Georgia,serif';
    subLines.forEach(function(ln){c.fillText(ln,620,y+8);y+=50;});
    y+=18;c.beginPath();c.moveTo(100,y);c.lineTo(1140,y);c.stroke();y+=72;
    c.textAlign='left';c.font='38px Georgia,serif';
    body.forEach(function(ln){c.fillText(ln,100,y);y+=54;});
    c.textAlign='center';c.font='34px Georgia,serif';
    c.fillText('Nova Typing - nova-typing.vercel.app',620,cv.height-80);
    return new Promise(function(res,rej){cv.toBlob(function(b){
      if(!b)return rej(new Error('image'));
      var u=URL.createObjectURL(b),a=document.createElement('a');
      a.href=u;a.download=filename;document.body.appendChild(a);a.click();
      setTimeout(function(){a.remove();URL.revokeObjectURL(u);},60000);res(b);
    },'image/png');});
  }
  function hasDevanagari(text) { return /[\u0900-\u097F]/.test(text || ''); }
  var Fest = window.NovaFestival || null;
  var todayFestival = null;
  var CFG = window.NOVA_CONFIG || {};
  var app = document.getElementById('app');
  var backBtn = document.getElementById('backBtn');
  var timers = [];
  var lastResult = null, lastTestConfig = null;
  var devUnlocked = sessionStorage.getItem('nova_dev') === '1';
  var activeRoomCleanup = null;
  var soundOn = Store.LS.get('testAudio', Store.LS.get('sound', true));
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clearTimers() { timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); timers = []; }
  function every(ms, fn) { var t = setInterval(fn, ms); timers.push(t); return t; }
  function after(ms, fn) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function fmtTime(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  var scrollTick=false,scrollTimer=null;
  window.addEventListener('scroll',function(){
    if(!scrollTick){scrollTick=true;requestAnimationFrame(function(){scrollTick=false;
      document.body.classList.add('is-scrolling');
      clearTimeout(scrollTimer);scrollTimer=setTimeout(function(){document.body.classList.remove('is-scrolling');},140);});}
  },{passive:true});
  function toast(msg) {
    var w = document.getElementById('toastWrap');
    var el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
    w.appendChild(el); setTimeout(function () { el.remove(); }, 3400);
  }
  function user() { return Store.currentUser(); }
  function userName() { var u = user(); return u ? u.name : 'Aspirant'; }
  function isLoggedIn() { return !!user(); }
  function isOwner() { return !!(Store.isOwner && Store.isOwner(user())); }
  function greeting(date) {
    var h = (date || new Date()).getHours();
    if (h >= 5 && h < 12) return 'Good Morning';
    if (h >= 12 && h < 17) return 'Good Afternoon';
    if (h >= 17 && h < 21) return 'Good Evening';
    return 'Good Night';
  }
  var SOCIAL_DEFS = [
    { key: 'youtube', label: 'YouTube', sub: 'Watch lectures',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4" fill="#ff0000"/><path d="M10 8.8v6.4L15.5 12z" fill="#fff"/></svg>' },
    { key: 'telegram', label: 'Telegram', sub: 'Join channel',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#229ed9"/><path d="M17.8 6.6 6.4 11.1c-.8.3-.8 1.4.1 1.7l2.9.9 1.1 3.4c.2.7 1.1.9 1.7.3l1.6-1.6 3 2.2c.6.5 1.6.1 1.7-.7l1.2-9.4c.1-.9-.8-1.6-1.9-1.3zM9.7 13.4l7-4.4c.2-.1.4.2.2.3l-6 5.4-.2 2.1-1-3.4z" fill="#fff"/></svg>' },
    { key: 'whatsapp', label: 'WhatsApp', sub: 'Chat with us',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#25d366"/><path d="M12 5.2A6.7 6.7 0 0 0 6.1 15L5 18.8l3.9-1A6.8 6.8 0 1 0 12 5.2zm3.4 9.5c-.1.4-.8.8-1.2.8-.3 0-.7.2-2.3-.5-2-.8-3.2-2.8-3.3-2.9-.1-.1-.8-1.1-.8-2s.5-1.4.7-1.6c.2-.2.4-.2.6-.2h.4c.1 0 .3 0 .5.4l.7 1.7c.1.2.1.3 0 .5l-.3.5-.3.4c-.1.1-.2.3-.1.5.1.2.6 1 1.3 1.6.9.8 1.6 1 1.9 1.1.2.1.4.1.5-.1l.7-.9c.2-.2.3-.2.6-.1l1.6.8c.3.1.5.2.5.3 0 .1 0 .5-.1.8z" fill="#fff"/></svg>' }
  ];
  var socialLinks = Store.socialLinks ? Store.socialLinks()
    : { youtube: CFG.youtube || '', telegram: CFG.telegram || '', whatsapp: CFG.whatsapp || '' };
  function socialBtnHtml(def) {
    var url = socialLinks[def.key] || '';
    var inner = '<span class="social-icon">' + def.icon + '</span>' +
      '<span class="social-text"><strong>' + def.label + '</strong><small>' +
      (url ? def.sub : 'Coming soon') + '</small></span>';
    if (!url) {
      return '<span class="social-btn social-' + def.key + ' social-soon" role="img" ' +
        'aria-label="' + def.label + ' coming soon" title="' + def.label + ' coming soon">' + inner + '</span>';
    }
    return '<a class="social-btn social-' + def.key + '" href="' + esc(url) + '" target="_blank" rel="noopener" ' +
      'aria-label="Open Nova Typing on ' + def.label + '" title="Open ' + def.label + '">' + inner + '</a>';
  }
  function socialRowHtml() {
    return SOCIAL_DEFS.map(socialBtnHtml).join('');
  }
  function renderSocialLinks() {
    $all('[data-social-row]').forEach(function (row) { row.innerHTML = socialRowHtml(); });
  }
  function refreshSocialLinks() {
    if (!Store.fetchSocialLinks) { renderSocialLinks(); return Promise.resolve(socialLinks); }
    return Store.fetchSocialLinks().then(function (links) {
      if (links) socialLinks = links;
      renderSocialLinks();
      return socialLinks;
    }).catch(function () { renderSocialLinks(); return socialLinks; });
  }
  function copyShareLink(text) {
    function done() { toast('Link copied — share it with friends.'); }
    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); }
      catch (e) { toast('Copy this link: ' + (CFG.siteUrl || 'https://nova-typing.vercel.app')); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallbackCopy);
    } else fallbackCopy();
  }
  function shareApp() {
    var url = CFG.siteUrl || 'https://nova-typing.vercel.app';
    var text = 'Nova Typing — free typing practice for BSF HCM, CRPF HCM, SSC and other exams. Practice here:';
    if (navigator.share) {
      navigator.share({ title: 'Nova Typing', text: text, url: url }).catch(function (err) {
        if (!err || err.name !== 'AbortError') copyShareLink(text + ' ' + url);
      });
    } else copyShareLink(text + ' ' + url);
  }
  function landscapeBtnHtml() {
    return '<button type="button" class="btn btn-ghost btn-sm landscape-btn" data-landscape>📱 Landscape Layout</button>' +
      '<span class="rotate-hint" data-rotate-hint>↻ Phone sideways ghumao — wide layout ready hai.</span>';
  }
  function exitLandscape() {
    document.body.classList.remove('nova-landscape');
    $all('[data-landscape]').forEach(function (b) { b.textContent = '📱 Landscape Layout'; });
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        var xp = document.exitFullscreen();
        if (xp && xp.catch) xp.catch(function () {});
      }
    } catch (e) {}
  }
  function bindLandscape() {
    $all('[data-landscape]').forEach(function (btn) {
      if (btn._landscapeBound) return; btn._landscapeBound = true;
      btn.addEventListener('click', function () {
        if (document.body.classList.contains('nova-landscape')) { exitLandscape(); return; }
        document.body.classList.add('nova-landscape');
        btn.textContent = '✕ Exit Landscape';
        toast('Landscape layout ON — phone sideways ghumao. Exit ke liye wahi button dabao.');
        var input = $('.typing-input, .game-input, #gameInput');
        if (input) setTimeout(function () { input.focus({ preventScroll: true }); }, 150);
      });
    });
  }
  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement) {
      document.body.classList.remove('nova-landscape');
      $all('[data-landscape]').forEach(function (b) { b.textContent = '📱 Landscape Layout'; });
    }
  });
  function emblemHtml(exam, size) {
    var e = exam.emblem || {};
    return '<span class="emblem" style="--c1:' + esc(e.color1 || '#059669') + ';--c2:' + esc(e.color2 || '#0284c7') + (size ? ';width:' + size + 'px;height:' + size + 'px' : '') + '">' +
      '<span class="emblem-initials">' + esc(e.initials || exam.short) + '</span></span>';
  }
  function rulesFor(exam, lang) {
    return {
      durationMin: exam.durationMin || 10,
      requiredWpm: (lang === 'hi' ? exam.requiredWpmHi : exam.requiredWpmEn) || 35,
      cascading: !!exam.cascading,
      backspaceDefault: exam.backspace || 'off',
      backspace: effectiveBackspace(exam.backspace || 'off'),
      freeErrorPct: exam.freeErrorPct != null ? exam.freeErrorPct : 5,
      penaltyPerExcess: exam.penaltyPerExcess != null ? exam.penaltyPerExcess : 10,
      requiredAccuracy: exam.requiredAccuracy || 0,
      scoringMode: exam.scoringMode || '',
      errorLimitPct: exam.errorLimitPct || 0,
      allowedMistakes: exam.allowedMistakes || 0,
      fullMistakesOnly: !!exam.fullMistakesOnly,
      passageWords: exam.passageWords || 0,
      meritMarks: exam.meritMarks || 0,
      speedLabel: exam.speedLabel || '',
      note: exam.note || ''
    };
  }
  function analyzeOpts(r, mins, extra) {
    var o = { cascading: r.cascading, durationMin: mins, requiredWpm: r.requiredWpm,
      freeErrorPct: r.freeErrorPct, penaltyPerExcess: r.penaltyPerExcess,
      requiredAccuracy: r.requiredAccuracy, scoringMode: r.scoringMode,
      errorLimitPct: r.errorLimitPct || 0, allowedMistakes: r.allowedMistakes || 0,
      fullMistakesOnly: !!r.fullMistakesOnly };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  function practiceRules(exam, lang, text) {
    var r = rulesFor(exam, lang);
    var units = r.scoringMode === 'net-correct' ? text.trim().split(/\s+/).length
      : text.length / 5;
    var fit = Math.floor(units / r.requiredWpm);
    if (fit >= 1 && fit < r.durationMin) r.durationMin = fit;
    return r;
  }
  function pdfDate(iso) {
    if (!iso) { var d = new Date(), pp = function (n) { return (n < 10 ? '0' : '') + n; }; return pp(d.getDate()) + '-' + pp(d.getMonth() + 1) + '-' + d.getFullYear(); }
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    return m ? m[3] + '-' + m[2] + '-' + m[1] : iso;
  }
  function examDifficulty(exam, testNo) {
    return D.difficultyForTest(exam.id, testNo);
  }
  var EXAM_CODES = { 'bsf-hcm': 'BSF', 'crpf-hcm': 'CRPF', 'jkssb-junior-assistant': 'JKSSB',
    'cisf-hcm': 'CISF', 'itbp-hcm': 'ITBP', 'ssb-hcm': 'SSB', 'delhi-police-hcm': 'DELHI',
    'ssc-cgl': 'SSC-CGL', 'ssc-chsl': 'SSC-CHSL', 'dsssb': 'DSSSB',
    'upsssc-junior-assistant': 'UPSSSC', 'kvs-nvs': 'KVS-NVS',
    'haryana-high-court': 'HARYANA-HC', 'bsf-hcm-hindi': 'BSF-HI', 'extra-tough': 'XT' };
  function examCode(exam) { return EXAM_CODES[exam && exam.id] || String((exam && exam.short) || 'NOVA').replace(/[^A-Za-z0-9]+/g, '-').toUpperCase(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function testMatterId(exam, n) { return examCode(exam) + '-T' + pad2(n); }
  function dailyMatterId(exam, date, level, idx) {
    return examCode(exam) + '-' + String(date).replace(/-/g, '') + '-' + level.charAt(0).toUpperCase() + (idx + 1);
  }
  function matterRow(badge, no, title, meta, id, actions) {
    return '<div class="test-row matter-row"><span class="test-num test-badge"><small>' + esc(badge) +
      '</small><strong>' + esc(no) + '</strong></span>' +
      '<div class="matter-main"><div class="matter-title">' + esc(title) + '</div>' +
      '<div class="matter-meta"><span class="matter-id">ID: ' + esc(id) + '</span><span>' + esc(meta) + '</span></div></div>' +
      '<div class="row-actions">' + (actions || '') + '</div></div>';
  }
  function examPdfMeta(exam, testNo, lang) {
    var n = testNo || 1;
    return {
      kind: 'passage',
      passageId: n,
      title: exam.short + ' ' + (lang === 'hi' ? 'Hindi' : 'English') + ' Typing Test - TEST ' + n + ' [' + testMatterId(exam, n) + ']',
      language: lang === 'hi' ? 'hi' : 'en',
      date: pdfDate(),
      examLabel: exam.id === 'bsf-hcm' || exam.id === 'bsf-hcm-hindi' ? 'BSF & All' : exam.short,
      difficulty: examDifficulty(exam, n)
    };
  }
  function bundlePages(coverTitle, subtitle, language, items) {
    var counts = { Easy: 0, Medium: 0, Hard: 0, 'Extra Tough': 0 };
    items.forEach(function (it) { if (counts[it.difficulty] != null) counts[it.difficulty]++; });
    var pages = [{
      kind: 'cover', title: coverTitle, subtitle: subtitle,
      stats: [
        ['Total Passages', items.length],
        ['Easy', counts.Easy], ['Medium', counts.Medium], ['Hard', counts.Hard]
      ].concat(counts['Extra Tough'] ? [['Extra Tough', counts['Extra Tough']]] : [])
       .concat([['Language', language]])
    }, {
      kind: 'index',
      rows: items.map(function (it, i) {
        return { sl: i + 1, title: it.title, date: it.date, difficulty: it.difficulty };
      })
    }];
    return pages.concat(items);
  }
  function downloadPassagePdf(title, subtitle, text, opts, btn) {
    opts = opts || {};
    if (hasDevanagari(text)) { toast('Hindi passage: use Print for correct font.'); printPassage(title, text, opts); return; }
    var page = { kind: 'passage', title: opts.title || title, body: text };
    ['passageId', 'language', 'date', 'examLabel', 'difficulty', 'words', 'characters'].forEach(function (k) {
      if (opts[k] != null) page[k] = opts[k];
    });
    downloadPdf(title.replace(/[^\w\- ]/g, '').replace(/\s+/g, '-') + '.pdf', [page], btn)
      .catch(function (err) {
        if (err && err.message !== 'pdf busy') {
          toast('Print window khul raha hai — wahan se Save as PDF kar lein.');
          printPassage(title, text, opts);
        }
      });
  }
  function printPassage(title, text, opts) {
    opts = opts || {};
    var w = window.open('', '_blank');
    if (!w) { toast('Allow pop-ups to print.'); return; }
    var words = String(text || '').trim().split(/\s+/).filter(Boolean);
    var chars = words.join(' ').length;
    var host = String(CFG.siteUrl || 'https://nova-typing.vercel.app').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    var lang = opts.language === 'hi' ? 'Hindi' : 'English';
    var lines = [], line = [], offset = 0;
    words.forEach(function (word) {
      if (line.length && line.join(' ').length + 1 + word.length > 82) {
        var lt = line.join(' ');
        lines.push({ text: lt, chars: offset + lt.length });
        offset += lt.length + 1; line = [];
      }
      line.push(word);
    });
    if (line.length) { var last = line.join(' '); lines.push({ text: last, chars: offset + last.length }); }
    var bodyHtml = lines.map(function (ln) {
      return '<div class="line"><span>' + esc(ln.text) + '</span><span class="count">' + ln.chars + '</span></div>';
    }).join('');
    w.document.write('<html><head><title>' + esc(title) + '</title><style>' +
      '@page{size:A4 portrait;margin:10mm}' +
      'body{font-family:"Times New Roman",Times,serif;color:#000;margin:0}' +
      '.sheet{border:.9pt solid #000;padding:8mm 7mm 10mm;min-height:245mm;position:relative}' +
      '.logo{position:absolute;top:6mm;right:7mm;width:11mm;height:11mm;border-radius:50%;background:#000;color:#fff;' +
      'font-weight:700;font-size:15pt;text-align:center;line-height:11mm}' +
      'h1,h2,.meta{text-align:center;margin:0}' +
      'h1{font-size:13pt}h2{font-size:15pt;margin-top:2mm}.meta{font-size:11.5pt;font-weight:700;margin-top:2mm}' +
      '.rule{border-bottom:.9pt solid #000;margin:4mm 0 6mm}' +
      '.line{display:flex;justify-content:space-between;gap:8mm;font-size:13.5pt;line-height:1.6}' +
      '.count{font-size:11pt}' +
      '.footer{text-align:center;font-size:10pt;margin-top:4mm}' +
      '</style></head><body><div class="sheet"><div class="logo">N</div>' +
      '<h1>' + lang + ' Passage Id ' + (opts.passageId || 1) + '</h1>' +
      '<h2>' + esc(opts.title || title) + '</h2>' +
      '<div class="meta">Words: ' + words.length + ' | Characters: ' + chars +
      ' | Date: ' + esc(opts.date || pdfDate()) + ' | ' + esc(opts.examLabel || 'Nova Typing') +
      ' | ' + esc(opts.difficulty || 'Medium') + '</div>' +
      '<div class="rule"></div>' + bodyHtml + '</div>' +
      '<div class="footer">Nova Typing - ' + esc(host) + ' | Page 1 of 1</div>' +
      '</body></html>');
    w.document.close(); w.focus(); w.print();
  }
  var routes = {};
  function route(name, fn) { routes[name] = fn; }
  var recoveryHandling = false;
  function navigate() {
    if (!recoveryHandling && /(access_token|error_code)=/.test(location.hash)) {
      recoveryHandling = true;
      Store.handleRecoveryRedirect().then(function () {
        recoveryHandling = false; navigate();
      }).catch(function () { recoveryHandling = false; navigate(); });
      return;
    }
    clearTimers();
    stopTestAudio();
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (activeRoomCleanup) { try { activeRoomCleanup(); } catch (e) {} activeRoomCleanup = null; }
    exitLandscape();
    document.body.classList.remove('typing-immersive');
    var hash = location.hash.replace(/^#\/?/, '') || 'home';
    var parts = hash.split('/').map(function (part) {
      try { return decodeURIComponent(part); } catch (e) { return part; }
    });
    var name = parts[0] || 'home';
    var publicAuth = ['login', 'forgot-password', 'reset-password'];
    if (!isLoggedIn() && publicAuth.indexOf(name) < 0) {
      try { sessionStorage.setItem('nova_pending_route', hash); } catch (e) {}
      if (location.hash !== '#/login') history.replaceState(null, '', '#/login');
      backBtn.classList.add('hidden');
      document.getElementById('noticeBar').classList.add('hidden');
      document.body.classList.add('auth-locked');
      renderAuth();
      window.scrollTo(0, 0);
      return;
    }
    if (!isLoggedIn() && publicAuth.indexOf(name) >= 0) {
      backBtn.classList.add('hidden');
      document.getElementById('noticeBar').classList.add('hidden');
      document.body.classList.add('auth-locked');
      (routes[name] || renderAuth).apply(null, parts.slice(1));
      window.scrollTo(0, 0);
      return;
    }
    if (isLoggedIn() && (name === 'login' || name === 'forgot-password')) {
      history.replaceState(null, '', '#/home');
      hash = 'home'; parts = ['home']; name = 'home';
    }
    document.body.classList.remove('auth-locked');
    var maint = Store.maintenance();
    if (maint.on && !devUnlocked && name !== 'developer') {
      backBtn.classList.add('hidden');
      app.innerHTML = '<section class="page center"><div class="card card-pad"><div style="font-size:52px">🛠️</div>' +
        '<h1 class="page-title">Under Maintenance</h1><p class="page-sub">' + esc(maint.message || 'Nova Typing is being updated. Please check back soon.') + '</p></div></section>';
      return;
    }
    backBtn.classList.toggle('hidden', name === 'home' || publicAuth.indexOf(name) >= 0);
    var fn = routes[name] || routes.home;
    fn.apply(null, parts.slice(1));
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', navigate);
  backBtn.addEventListener('click', function () {
    if (history.length > 1) history.back(); else location.hash = '#/home';
  });
  var themeBtn = document.getElementById('themeBtn');
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    themeBtn.textContent = t === 'light' ? '☀️' : '🌙';
    Store.LS.set('theme', t);
  }
  applyTheme(Store.LS.get('theme', 'dark'));
  themeBtn.addEventListener('click', function () {
    applyTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  });
  var soundBtn = document.getElementById('soundBtn');
  var shareAppBtn = document.getElementById('shareAppBtn');
  if (shareAppBtn) shareAppBtn.addEventListener('click', shareApp);
  document.getElementById('brandVersion').textContent = 'v' + (CFG.version || '1.0.0');
  var audioCtx = null;
  function ensureAudioCtx() {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
    return audioCtx;
  }
  var testAudioEl = null;
  var testAudioFailed = false;
  function testAudioBtnHtml() {
    return '<button type="button" class="chip test-audio-btn' + (soundOn ? ' active' : '') +
      '" data-test-audio aria-pressed="' + (soundOn ? 'true' : 'false') +
      '" aria-label="Background Sound: ' + (soundOn ? 'ON' : 'OFF') +
      '" title="Background Sound — owner ki 10-minute typing audio test ke saath chalegi">' +
      (soundOn ? '🔊 Sound ON' : '🔇 Sound OFF') + '</button>';
  }
  function applySound() {
    soundBtn.textContent = soundOn ? '🔊' : '🔇';
    soundBtn.title = 'Test audio ' + (soundOn ? 'ON' : 'OFF') + ' — 10-minute typing sound during the test';
    Store.LS.set('testAudio', soundOn);
    Store.LS.set('sound', soundOn);
    $all('[data-test-audio]').forEach(function (b) {
      b.textContent = soundOn ? '🔊 Sound ON' : '🔇 Sound OFF';
      b.setAttribute('aria-label', 'Background Sound: ' + (soundOn ? 'ON' : 'OFF'));
      b.classList.toggle('active', !!soundOn);
      b.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    });
  }
  function setSound(on, preview) {
    soundOn = !!on;
    applySound();
    if (!soundOn) stopTestAudio(false);
    else if (preview || document.getElementById('typingInput')) startTestAudio();
    toast('Test audio ' + (soundOn ? 'ON — 10-minute typing sound will play during the test' : 'OFF'));
  }
  function bindTestAudio(preview) {
    $all('[data-test-audio]').forEach(function (btn) {
      if (btn._testAudioBound) return; btn._testAudioBound = true;
      btn.addEventListener('click', function () { setSound(!soundOn, preview !== false); });
    });
  }
  function liveSoundRowHtml() {
    return '<div class="row row-wrap center" style="margin:8px 0">' + testAudioBtnHtml() +
      '<span class="muted small">Your sound choice — only for you. Background + key sound ON/OFF, choice yaad rahegi.</span></div>';
  }
  applySound();
  soundBtn.addEventListener('click', function () { setSound(!soundOn, false); });
  function startTestAudio() {
    if (!soundOn) return;
    try {
      if (!testAudioEl) {
        testAudioEl = new Audio(CFG.testAudio || 'audio/test-audio.mp3');
        testAudioEl.loop = true;
        testAudioEl.preload = 'auto';
        testAudioEl.volume = 0.9;
        testAudioEl.addEventListener('error', function () {
          if (!testAudioFailed) { testAudioFailed = true; toast('Test audio file load nahi ho saki — internet check karein.'); }
        });
      }
      if (testAudioEl.paused) {
        var pr = testAudioEl.play();
        if (pr && pr.catch) pr.catch(function () {});
      }
    } catch (e) {}
  }
  function stopTestAudio(reset) {
    if (!testAudioEl) return;
    try {
      testAudioEl.pause();
      if (reset !== false) testAudioEl.currentTime = 0;
    } catch (e) {}
  }
  var lastKeyClickAt = 0;
  function keyClick() {
    if (!soundOn) return;
    var nowMs = Date.now();
    if (nowMs - lastKeyClickAt < 35) return;
    lastKeyClickAt = nowMs;
    try {
      var ctx = ensureAudioCtx();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.value = 1400 + Math.random() * 500;
      g.gain.setValueAtTime(0.015, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.04);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.045);
    } catch (e) {}
  }
  var lastNewsKey = '';
  function showNewsBanner(n) {
    if (!n || !n.title || !isLoggedIn()) return;
    var key = n.title + '|' + (n.body || '');
    if (key === lastNewsKey) return;
    lastNewsKey = key;
    var bar = document.getElementById('noticeBar');
    bar.classList.remove('news-settled');
    bar.innerHTML = '<span class="news-track"><strong>' + esc(n.title) + '</strong> — ' +
      esc(n.body || '') + ' <a href="#/notice">Read</a></span>';
    bar.classList.remove('hidden');
    var track = bar.querySelector('.news-track');
    if (track) {
      var secs = Math.max(10, Math.min(20, Math.round(key.length / 9)));
      track.style.animationDuration = secs + 's';
      track.addEventListener('animationend', function () {
        bar.classList.add('news-settled');
      });
    }
  }
  if (isLoggedIn()) {
    showNewsBanner(Store.notice() || D.NOTICE_DEFAULT);
    Store.fetchNotice().then(function (n) {
      showNewsBanner(n || D.NOTICE_DEFAULT);
    }).catch(function () {});
  }
  route('home', function () {
    var u = user();
    var tiles = [
      ['folders', '🎯', 'EXAMS', 'BSF · CRPF · JKSSB · SSC · Extra Tough'],
      ['updates', '📢', 'Exam Updates', 'Vacancies · Admit Card · Results'],
      ['live', '🏁', 'Live Room', 'Join or create a race'],
      ['steno', '🎧', 'Steno Studio', 'AI Dictator · Male/Female voice'],
      ['match', '✅', 'Match Code', 'Check your typing'],
      ['speed', '⚡', 'Speed Lab', '15s – 120s tests'],
      ['lessons', '🎓', 'Lessons', 'Beginner to pro'],
      ['games', '💥', 'Nova Word Blaster', 'Falling-word typing game'],
      ['hindi', 'अ', 'Hindi Typing', 'Mangal · 30 WPM'],
      ['selftest', '✍️', 'Self Test', 'Paste your matter'],
      ['notice', '📢', 'Notice Board', 'Current notice'],
      ['profile', '👤', 'My Profile', 'Progress · results · streak'],
      ['about', 'ℹ️', 'About Nova', 'Features & developer'],
      ['more', '🧰', 'More Tools', 'All features grouped']
    ];
    app.innerHTML =
      '<section class="page">' +
      '<div class="hero home-hero"><h1 class="hero-title">' + greeting() + ', ' + esc(userName().toUpperCase()) + '! 👋</h1>' +
      '<p class="hero-sub">Tap an icon — its page will open. Free for every aspirant.</p>' +
      '<div class="row row-wrap center">' +
      '<a class="profile-pill" href="#/profile">' + (u && u.avatar ? '<img class="avatar" src="' + esc(u.avatar) + '" alt="">' : '<span class="avatar">' + esc(userName().charAt(0).toUpperCase()) + '</span>') +
      esc(u ? u.name : 'Login / Profile') + ' · My Profile →</a></div></div>' +
      ((Fest && todayFestival) ? Fest.bannerHtml(todayFestival) : '') +
      '<div id="homeNotice"></div>' +
      '<h2 class="section-title">All Features — everything is here, nothing removed ✅</h2><div class="grid-tiles">' +
      tiles.map(function (t) {
        return '<a class="tile" href="#/' + t[0] + '"><span class="tile-icon">' + t[1] + '</span><span class="tile-name">' + t[2] + '</span><span class="tile-sub">' + t[3] + '</span></a>';
      }).join('') + '</div></section>';
    Store.fetchNotice().then(function (n) {
      var el = $('#homeNotice');
      if (el && n && n.title) {
        el.innerHTML = '<div class="card card-pad home-notice"><h3 class="section-title">📢 Notice Board</h3>' +
          '<strong>' + esc(n.title) + '</strong><p>' + esc(n.body || '') + '</p>' +
          '<a href="#/notice">Read notice →</a></div>';
      }
    }).catch(function () {});
  });
  function coachHtml() {
    var coach = Store.coachDone();
    var target = Store.chasingTarget();
    return '<div class="coach-card card card-pad"><div class="row"><div><h2 class="section-title">📅 My Daily Practice Coach</h2>' +
      '<p class="muted">' + new Date().toDateString() + ' · ' + coach.length + '/3 steps done today · 🎯 chasing ' + target.wpm + ' WPM · ' + target.accuracy + '%</p></div>' +
      '<span class="spacer"></span><a class="btn btn-primary" href="#/daily">Practice today</a></div>' +
      '<div class="progress-track"><div class="progress-fill" style="width:' + (coach.length / 3 * 100) + '%"></div></div>' +
      coachStep(1, coach, 'Warm-up — Speed Lab or a short drill', '1–3 minutes to wake up the fingers before the main set', '#/speed', 'Start Warm-up') +
      coachStep(2, coach, 'Main exam set — one full 10-minute test', 'BSF HCM pattern, Page-to-Screen, backspace OFF by default — you can turn it ON', '#/folder/bsf-hcm', 'Start Main Test') +
      coachStep(3, coach, 'Review — read your detailed result', 'See mistake types and fix your weakest words', '#/analytics', 'Review Result') +
      '</div>';
  }
  function coachStep(n, done, title, sub, href, btn) {
    var isDone = done.indexOf(n) >= 0;
    return '<div class="coach-step' + (isDone ? ' done' : '') + '"><span class="badge ' + (isDone ? 'badge-green' : 'badge-blue') + '">' + (isDone ? '✓' : n) + '</span>' +
      '<div><strong>' + esc(title) + '</strong><div class="muted small">' + esc(sub) + '</div></div><span class="spacer"></span>' +
      '<a class="btn btn-sm ' + (isDone ? 'btn-ghost' : 'btn-primary') + '" href="' + href + '">' + btn + '</a></div>';
  }
  function statCard(label, value) {
    return '<div class="stat-card"><div class="stat-label">' + esc(label) + '</div><div class="stat-value">' + esc(value) + '</div></div>';
  }
  function markCoach(n) {
    var done = Store.coachDone();
    if (done.indexOf(n) < 0) { done.push(n); Store.setCoachDone(done); }
  }
  route('more', function () {
    var tools = [
      ['folders', '🎯', 'EXAMS', 'BSF · CRPF · JKSSB · SSC · Extra Tough'],
      ['steno', '🎧', 'Steno Studio', 'AI Dictator · Male/Female voice'],
      ['match', '✅', 'Match Code', 'Check your typing'],
      ['speed', '⚡', 'Speed Lab', '15s – 120s tests'],
      ['lessons', '🎓', 'Lessons', 'Beginner to pro'],
      ['games', '💥', 'Nova Word Blaster', 'Falling-word typing game'],
      ['hindi', 'अ', 'Hindi Typing', 'Mangal · 30 WPM'],
      ['selftest', '✍️', 'Self Test', 'Paste your matter'],
      ['profile', '👤', 'My Profile', 'Progress · results · streak'],
      ['updates', '📢', 'Exam Updates', 'Vacancies · Admit Card · Results'],
      ['notice', '📌', 'Notice Board', 'Current notice'],
      ['about', 'ℹ️', 'About Nova', 'Features & developer']
    ];
    app.innerHTML = '<section class="page"><h1 class="page-title">🧰 More Tools</h1>' +
      '<p class="page-sub">All extra features in one place — nothing removed, just neatly grouped.</p>' +
      '<div class="grid-tiles">' + tools.map(function (t) {
        return '<a class="tile" href="#/' + t[0] + '"><span class="tile-icon">' + t[1] + '</span><span class="tile-name">' + t[2] + '</span><span class="tile-sub">' + t[3] + '</span></a>';
      }).join('') + '</div>' +
      '<div class="formula-banner card card-pad center"><strong>BSF HCM Formula:</strong> 1 word = 5 key depressions · English 35 WPM = 10,500 KDPH (1,750 keys / 10 min) · Hindi 30 WPM = 9,000 KDPH · 5% mistakes free, then −10 words per excess mistake · Every error = 1 full mistake (no half mistakes)</div>' +
      '</section>';
  });
  route('folders', function () {
    app.innerHTML = '<section class="page"><h1 class="page-title">🎯 EXAMS</h1>' +
      '<p class="page-sub">Choose your exam — every exam has numbered tests and daily passages. All tests are free and unlocked — no subscription.</p>' +
      '<div class="folder-grid">' + D.EXAMS.map(function (ex) {
        return '<a class="folder-card" href="#/folder/' + ex.id + '">' + emblemHtml(ex, 64) +
          '<span class="folder-name">' + esc(ex.name) + '</span>' +
          '<span class="badge badge-blue">' + esc(ex.short) + '</span>' +
          '<span class="folder-meta">' + ex.testCount + ' tests · ' + ex.durationMin + ' min · ' + (ex.speedLabel || ex.requiredWpmEn + ' WPM') + '</span>' +
          '<span class="badge badge-green lock-free">FREE</span></a>';
      }).join('') + '</div></section>';
  });
  function validDateStr(v) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))) return false;
    var q = String(v).split('-'), d = new Date(Date.UTC(+q[0], +q[1] - 1, +q[2]));
    return d.getUTCFullYear() === +q[0] && d.getUTCMonth() === +q[1] - 1 && d.getUTCDate() === +q[2];
  }
  route('folder', function (examId) {
    var exam = D.getExam(examId);
    if (!exam) { location.hash = '#/folders'; return; }
    var lang = exam.languages.indexOf('hi') >= 0 && exam.languages.length === 1 ? 'hi' : 'en';
    var r = rulesFor(exam, lang);
    var shownTests = exam.testCount;
    var testFilter = 'all';
    var dailyDate = Store.todayStr();
    var dailyLevel = 'medium';
    app.innerHTML = '<section class="page"><div class="row">' + emblemHtml(exam, 72) +
      '<div><h1 class="page-title">' + esc(exam.name) + '</h1><p class="page-sub">' + esc(exam.tagline || '') + '</p></div></div>' +
      rulesPanel(exam, lang) +
      '<div class="card card-pad folder-section"><h2 class="section-title">🗓️ Daily Passages — ' + esc(exam.short) + '</h2>' +
      '<p class="muted small">Choose any date and level. This exam\'s daily matter is different from every other exam, and changes every date.</p>' +
      '<div class="row row-wrap"><label class="label">Date <input type="date" class="input" id="folderDailyDate" value="' + dailyDate + '" max="' + Store.todayStr() + '"></label>' +
      '<div class="row row-wrap" id="folderDailyLevels">' +
      ['easy', 'medium', 'hard'].map(function (lv) {
        return '<button type="button" class="chip' + (lv === dailyLevel ? ' active' : '') + '" data-flevel="' + lv + '">' +
          lv.charAt(0).toUpperCase() + lv.slice(1) + '</button>';
      }).join('') + '</div></div>' +
      '<div class="test-list" id="folderDailyList"></div></div>' +
      '<div class="folder-section"><h2 class="section-title">📚 Pre-existing Tests — ' + esc(exam.name) + '</h2>' +
      '<div class="row row-wrap"><button class="btn btn-primary" id="printAllBtn">🖨️ Print / Download All ' + exam.testCount + ' Tests (PDF)</button>' +
      '<span class="muted small">Har test ka topic alag hai — news, story, science, sports sab milega.</span></div>' +
      '<div class="row row-wrap" id="folderTestFilters" style="margin:12px 0 6px" role="group" aria-label="Filter pre-existing tests by difficulty">' +
      '<strong>Filter:</strong>' +
      [['all', 'All'], ['medium', 'Medium'], ['hard', 'Hard']].map(function (f) {
        return '<button type="button" class="chip' + (f[0] === testFilter ? ' active' : '') +
          '" data-tfilter="' + f[0] + '" aria-pressed="' + (f[0] === testFilter) + '">' + f[1] + '</button>';
      }).join('') +
      '<span class="muted small" id="folderTestFilterInfo"></span></div>' +
      '<div class="test-list" id="folderTestList"></div>' +
      '<div class="row center" style="margin-top:14px"><button class="btn btn-ghost" id="loadMoreTests">⬇️ Load More Tests (unlimited, free)</button></div></div>' +
      '</section>';
    function dailyList() { return D.dailyPassages(dailyDate, exam.id)[dailyLevel]; }
    function renderDaily() {
      var list = dailyList();
      $('#folderDailyList').innerHTML = list.map(function (p, idx) {
        return matterRow('DAILY', idx + 1, p.title,
          dailyDate + ' · ' + dailyLevel.charAt(0).toUpperCase() + dailyLevel.slice(1) + ' · ' + p.words + ' words',
          dailyMatterId(exam, dailyDate, dailyLevel, idx),
          '<button class="btn btn-sm btn-ghost" data-fdaily-pdf="' + idx + '">PDF</button>' +
          '<button class="btn btn-sm btn-primary" data-fdaily-start="' + idx + '">Start</button>');
      }).join('');
      $all('[data-fdaily-pdf]').forEach(function (b) {
        b.addEventListener('click', function () {
          var idx = +b.getAttribute('data-fdaily-pdf'), p = list[idx];
          downloadPassagePdf(exam.name + ' Daily ' + dailyDate + ' ' + p.title, 'Nova Typing · ' + dailyDate, p.text, {
            passageId: idx + 1, title: p.title + ' - ' + pdfDate(dailyDate) + ' [' + dailyMatterId(exam, dailyDate, dailyLevel, idx) + ']',
            date: pdfDate(dailyDate), examLabel: exam.short,
            difficulty: dailyLevel.charAt(0).toUpperCase() + dailyLevel.slice(1)
          }, b);
        });
      });
      $all('[data-fdaily-start]').forEach(function (b) {
        b.addEventListener('click', function () {
          var p = list[+b.getAttribute('data-fdaily-start')];
          setupTest({ title: exam.short + ' Daily ' + p.title + ' (' + dailyDate + ')', exam: exam, text: p.text, lang: lang, coachStep: 2, rules: practiceRules(exam, lang, p.text),
            pdfMeta: { passageId: +b.getAttribute('data-fdaily-start') + 1, title: p.title + ' - ' + pdfDate(dailyDate) + ' [' + dailyMatterId(exam, dailyDate, dailyLevel, +b.getAttribute('data-fdaily-start')) + ']',
              date: pdfDate(dailyDate), examLabel: exam.short, language: lang,
              difficulty: dailyLevel.charAt(0).toUpperCase() + dailyLevel.slice(1) } });
        });
      });
    }
    renderDaily();
    $('#folderDailyDate').addEventListener('change', function (e) {
      if (!validDateStr(e.target.value) || e.target.value > Store.todayStr()) {
        toast('Future ka matter abhi nahi aaya — aaj ya pichhli date choose karo.');
        e.target.value = dailyDate; return;
      }
      dailyDate = e.target.value; renderDaily();
    });
    $all('[data-flevel]').forEach(function (b) {
      b.addEventListener('click', function () {
        dailyLevel = b.getAttribute('data-flevel');
        $all('[data-flevel]').forEach(function (x) { x.classList.toggle('active', x === b); });
        renderDaily();
      });
    });
    function testRow(i) {
      var topic = D.testTopic(exam.id, i);
      return matterRow('TEST', i, topic.genre + ': ' + topic.title,
        exam.durationMin + ' min · ' + (r.speedLabel || r.requiredWpm + ' WPM') + ' · ' + examDifficulty(exam, i),
        testMatterId(exam, i),
        '<button class="btn btn-sm btn-ghost" data-pdf="' + i + '">PDF</button>' +
        '<a class="btn btn-sm btn-primary" href="#/test/' + exam.id + '/' + i + '">Take Test</a>');
    }
    function testMatchesFilter(i) {
      if (testFilter === 'all') return true;
      var level = examDifficulty(exam, i);
      return testFilter === 'hard' ? (level === 'Hard' || level === 'Extra Tough') : level === 'Medium';
    }
    var lastShown = 0;
    function renderTests() {
      var rows = '', shown = 0;
      for (var i = 1; i <= shownTests; i++) {
        if (!testMatchesFilter(i)) continue;
        rows += testRow(i); shown++;
      }
      $('#folderTestList').innerHTML = rows ||
        '<p class="muted">Is filter mein koi test nahi hai.</p>';
      lastShown = shown;
      $('#folderTestFilterInfo').textContent = 'Showing ' + shown + ' of ' + shownTests +
        ' tests in original order — TEST numbers and Matter IDs unchanged.';
      $all('[data-pdf]').forEach(function (b) {
        b.addEventListener('click', function () {
          var n = +b.getAttribute('data-pdf');
          downloadPassagePdf(exam.name + ' TEST-' + n, 'Nova Typing · ' + exam.durationMin + ' minutes · Required ' + r.requiredWpm + ' WPM', D.passageFor(exam.id, n), examPdfMeta(exam, n, lang), b);
        });
      });
    }
    renderTests();
    $all('[data-tfilter]').forEach(function (b) {
      b.addEventListener('click', function () {
        testFilter = b.getAttribute('data-tfilter');
        $all('[data-tfilter]').forEach(function (x) {
          var on = x === b;
          x.classList.toggle('active', on);
          x.setAttribute('aria-pressed', on);
        });
        renderTests();
      });
    });
    $('#loadMoreTests').addEventListener('click', function () {
      shownTests += 50;
      renderTests();
      toast(testFilter === 'all'
        ? 'TEST-1 to TEST-' + shownTests + ' shown — all free and unlocked.'
        : 'Showing ' + lastShown + ' ' + (testFilter === 'hard' ? 'Hard' : 'Medium') +
          ' tests up to TEST-' + shownTests + ' — all free and unlocked.');
    });
    $('#printAllBtn').addEventListener('click', function (e) {
      var btn = e.currentTarget;
      if (btn.disabled) return;
      var oldHtml = btn.innerHTML;
      btn.disabled = true; btn.classList.add('pdf-preparing');
      btn.innerHTML = '⏳ Preparing PDF…';
      var items = [], i = 1;
      (function chunk() {
        var end = Math.min(exam.testCount, i + 9);
        for (; i <= end; i++) {
          var meta = examPdfMeta(exam, i, lang);
          meta.body = D.passageFor(exam.id, i);
          items.push(meta);
        }
        btn.innerHTML = '⏳ Preparing PDF… ' + Math.round(items.length / exam.testCount * 50) + '%';
        if (i <= exam.testCount) { setTimeout(chunk, 0); return; }
        btn.disabled = false; btn.classList.remove('pdf-preparing'); btn.innerHTML = oldHtml;
        if (hasDevanagari(items[0].body)) { toast('Hindi exam: print one test at a time for correct font.'); return; }
        var pages = bundlePages(
          (exam.id === 'bsf-hcm' ? 'BSF & All Forces HCM' : exam.short) + ' ' +
            (lang === 'hi' ? 'Hindi' : 'English') + ' Typing Test',
          'PDF Bundle Series - ' + pdfDate(), lang === 'hi' ? 'Hindi' : 'English', items);
        downloadPdf(exam.name.replace(/\s+/g, '-') + '-All-Tests.pdf', pages, btn).catch(function () {});
      })();
    });
  });
  function rulesPanel(exam, lang, override) {
    var r = override || rulesFor(exam, lang);
    function row(k, v, locked) {
      return '<div class="rule-row"><span>' + esc(k) + '</span><strong>' + esc(v) + (locked ? ' <span class="rule-locked" title="Locked by exam pattern">🔒</span>' : '') + '</strong></div>';
    }
    var modeRows;
    if (r.scoringMode === 'net-correct') {
      modeRows = row('Formula', 'Net speed = correct words / minutes') +
        (r.requiredAccuracy ? row('Accuracy required', r.requiredAccuracy + '% minimum', true) : '') +
        (r.errorLimitPct ? row('Mistake limit', 'Not more than ' + r.errorLimitPct + '% mistakes', true) : '') +
        row('Free mistakes', 'None - every wrong, missing or extra word does not count') +
        (r.meritMarks ? row('Merit weight', exam.id === 'jkssb-junior-assistant'
          ? 'Type test = ' + r.meritMarks + ' of 100 marks (written 80 + typing ' + r.meritMarks + ')'
          : 'Typing test = ' + r.meritMarks + ' merit marks (speed slab)') : '');
    } else if (r.scoringMode === 'error-limit') {
      modeRows = row('Formula', 'Net speed = correct key depressions / 5 / minutes') +
        row('Error limit', 'Weighted errors up to ' + r.errorLimitPct + '% (full = 1, half = 0.5)', true) +
        row('Free mistakes', 'None - wrong words do not count towards speed');
    } else if (r.scoringMode === 'fixed-allowance') {
      modeRows = row('Formula', '5 key depressions = 1 word') +
        row('Free mistakes', 'First ' + r.allowedMistakes + ' mistakes free, then -' + r.penaltyPerExcess + ' words per excess mistake (wrong word + 5 correct)');
    } else {
      modeRows = row('Formula', '5 key depressions = 1 word') +
        (r.fullMistakesOnly ? row('Mistake counting', 'Every error = 1 full mistake (no half mistakes)', true) : '') +
        row('Free mistakes', r.freeErrorPct + '% free, then -' + r.penaltyPerExcess + ' words per excess mistake');
    }
    return '<div class="card card-pad rules-panel"><h3 class="section-title">Exam Rules</h3>' +
      row('Duration', r.durationMin + ' minutes') +
      row('Required speed', (r.speedLabel || r.requiredWpm + ' WPM') + ' (' + (lang === 'hi' ? 'Hindi' : 'English') + ')') +
      row('Minimum keystrokes', Math.round(S.keysFor(r.requiredWpm, r.durationMin)).toLocaleString('en-IN') + ' keys (' + S.kdphFor(r.requiredWpm).toLocaleString('en-IN') + ' KDPH)') +
      (r.passageWords ? row('Passage', 'About ' + r.passageWords + ' words (English)') : '') +
      modeRows +
      row('Cascading (strict)', r.cascading ? 'ON' : 'OFF', true) +
      row('Backspace', backspaceLabel(r.backspace) +
        (r.backspace !== (r.backspaceDefault || r.backspace)
          ? ' (your practice choice; exam default: ' + backspaceLabel(r.backspaceDefault) + ')'
          : ' (exam default — you can change it below)')) +
      (r.note ? '<p class="muted small">' + esc(r.note) + '</p>' : '') +
      '<p class="muted small">Backspace ON/OFF is your practice choice; it does not change the official exam rule. Practice pattern - always confirm the final rules from your official notification / admit card.</p>' +
      '</div>';
  }
  route('daily', function (dateStr, examId) {
    var today = Store.todayStr();
    if (dateStr && (!validDateStr(dateStr) || dateStr > today)) {
      toast('Future ka matter abhi nahi aaya — aaj ka daily matter khul raha hai.');
      history.replaceState(null, '', '#/daily/' + today + (examId ? '/' + examId : ''));
      dateStr = today;
    }
    var date = dateStr || today;
    var dailyExam = D.getExam(examId) || D.getExam('bsf-hcm');
    var data = D.dailyPassages(date, dailyExam.id);
    var downloaded = Store.LS.get('downloaded', {});
    function levelBlock(level, list) {
      return '<h3 class="section-title">' + level.charAt(0).toUpperCase() + level.slice(1) + '</h3><div class="test-list">' +
        list.map(function (p, idx) {
          var key = date + '_' + level + '_' + idx;
          return matterRow('DAILY', idx + 1, p.title,
            date + ' · ' + level.charAt(0).toUpperCase() + level.slice(1) + ' · ' + p.words + ' words' + (downloaded[key] ? ' · ✓ downloaded' : ''),
            dailyMatterId(dailyExam, date, level, idx),
            '<button class="btn btn-sm btn-ghost" data-dl="' + level + ':' + idx + '">PDF</button>' +
            '<button class="btn btn-sm btn-primary" data-start="' + level + ':' + idx + '">Start</button>');
        }).join('') + '</div>' +
        '<button class="btn btn-ghost" data-dlall="' + level + '">Download All 4 ' + level + ' in One PDF</button>';
    }
    app.innerHTML = '<section class="page"><h1 class="page-title">🗓️ Daily Passages</h1>' +
      '<p class="page-sub">Choose a date and exam first — daily matter is different for every exam and every date. Then pick Easy, Medium or Hard.</p>' +
      '<div class="card card-pad"><div class="row row-wrap">' +
      '<button class="chip' + (date === today ? ' active' : '') + '" id="dToday">Today</button>' +
      '<button class="chip" id="dYest">Yesterday</button>' +
      '<input type="date" class="input" id="dPick" value="' + date + '" max="' + today + '">' +
      '<label class="label">Exam rules <select class="select" id="dExam">' +
      D.EXAMS.map(function (e) {
        return '<option value="' + e.id + '"' + (e.id === dailyExam.id ? ' selected' : '') + '>' + esc(e.name) + '</option>';
      }).join('') + '</select></label></div></div>' +
      levelBlock('easy', data.easy) + levelBlock('medium', data.medium) + levelBlock('hard', data.hard) +
      '<h2 class="section-title">📰 Daily News — ' + date + ' (BSF HCM Typing Matter)</h2><div class="test-list">' +
      D.dailyNews(date).map(function (n, i) {
        return matterRow('NEWS', i + 1, n.title,
          date + ' · BSF HCM matter · ' + n.body.trim().split(/\s+/).length + ' words',
          'NEWS-' + date.replace(/-/g, '') + '-' + (i + 1),
          '<button class="btn btn-sm btn-ghost" data-news-pdf="' + i + '">PDF</button>' +
          '<button class="btn btn-sm btn-primary" data-news-start="' + i + '">Start</button>');
      }).join('') + '</div></section>';
    function goDate(d) { location.hash = '#/daily/' + d + '/' + dailyExam.id; }
    $('#dExam').addEventListener('change', function (e) { location.hash = '#/daily/' + date + '/' + e.target.value; });
    $('#dToday').addEventListener('click', function () { goDate(today); });
    $('#dYest').addEventListener('click', function () { var y = new Date(); y.setDate(y.getDate() - 1); goDate(Store.todayStr(y)); });
    $('#dPick').addEventListener('change', function (e) { if (e.target.value) goDate(e.target.value); });
    function passageOf(spec) { var p = spec.split(':'); return data[p[0]][+p[1]]; }
    $all('[data-dl]').forEach(function (b) { b.addEventListener('click', function () {
      var spec = b.getAttribute('data-dl').split(':');
      var p = passageOf(b.getAttribute('data-dl'));
      downloadPassagePdf('Daily Passage ' + date + ' ' + p.title, 'Nova Typing · ' + date, p.text, {
        passageId: +spec[1] + 1, title: p.title + ' - ' + pdfDate(date) + ' [' + dailyMatterId(dailyExam, date, spec[0], +spec[1]) + ']',
        date: pdfDate(date), examLabel: dailyExam.short,
        difficulty: spec[0].charAt(0).toUpperCase() + spec[0].slice(1)
      }, b);
      downloaded[date + '_' + b.getAttribute('data-dl').replace(':', '_')] = 1; Store.LS.set('downloaded', downloaded);
    }); });
    $all('[data-dlall]').forEach(function (b) { b.addEventListener('click', function () {
      var level = b.getAttribute('data-dlall');
      var diff = level.charAt(0).toUpperCase() + level.slice(1);
      downloadPdf('Daily-' + date + '-' + level + '.pdf', bundlePages(
        dailyExam.short + ' Daily ' + diff + ' English Typing Test',
        'PDF Bundle Series - ' + pdfDate(date), 'English',
        data[level].map(function (p, idx) {
          return { kind: 'passage', passageId: idx + 1, title: p.title + ' - ' + pdfDate(date) + ' [' + dailyMatterId(dailyExam, date, level, idx) + ']',
            body: p.text, date: pdfDate(date), examLabel: dailyExam.short, difficulty: diff };
        })), b);
    }); });
    $all('[data-start]').forEach(function (b) { b.addEventListener('click', function () {
      var spec = b.getAttribute('data-start').split(':');
      var p = passageOf(b.getAttribute('data-start'));
      var exam = D.getExam($('#dExam').value);
      var dlang = exam.languages.length === 1 ? exam.languages[0] : 'en';
      setupTest({ title: 'Daily ' + p.title + ' (' + date + ')', exam: exam, text: p.text, lang: dlang, coachStep: 2, rules: practiceRules(exam, dlang, p.text),
        pdfMeta: { passageId: +spec[1] + 1, title: p.title + ' - ' + pdfDate(date) + ' [' + dailyMatterId(exam, date, spec[0], +spec[1]) + ']',
          date: pdfDate(date), examLabel: exam.short, language: dlang,
          difficulty: spec[0].charAt(0).toUpperCase() + spec[0].slice(1) } });
    }); });
    $all('[data-news-pdf]').forEach(function (b) { b.addEventListener('click', function () {
      var ni = +b.getAttribute('data-news-pdf');
      var n = D.dailyNews(date)[ni];
      downloadPassagePdf(n.title, 'Nova Typing Daily News', n.body, {
        passageId: ni + 1, title: n.title + ' - ' + pdfDate(date) + ' [NEWS-' + date.replace(/-/g, '') + '-' + (ni + 1) + ']',
        date: pdfDate(date), examLabel: 'Daily News', difficulty: 'Medium'
      }, b);
    }); });
    $all('[data-news-start]').forEach(function (b) { b.addEventListener('click', function () {
      var n = D.dailyNews(date)[+b.getAttribute('data-news-start')];
      var ni2 = +b.getAttribute('data-news-start');
      setupTest({ title: n.title, exam: D.getExam('bsf-hcm'), text: n.body, lang: 'en', coachStep: 2, rules: practiceRules(D.getExam('bsf-hcm'), 'en', n.body),
        pdfMeta: { passageId: ni2 + 1, title: n.title + ' - ' + pdfDate(date) + ' [NEWS-' + date.replace(/-/g, '') + '-' + (ni2 + 1) + ']',
          date: pdfDate(date), examLabel: 'Daily News', language: 'en', difficulty: 'Medium' } });
    }); });
  });
  route('test', function (examId, testNo) {
    var exam = D.getExam(examId);
    if (!exam) { location.hash = '#/folders'; return; }
    var lang = exam.languages.length === 1 ? exam.languages[0] : 'en';
    setupTest({
      title: exam.name + ' — TEST-' + testNo, exam: exam,
      text: D.passageFor(exam.id, +testNo), lang: lang, coachStep: 2,
      restart: function () { setupTest(this); }
    });
  });
  function highlightOn() { return Store.LS.get('wordHighlight', true) !== false; }
  function highlightBtnHtml() {
    var on = highlightOn();
    return '<button class="chip highlight-toggle" id="highlightToggle" aria-pressed="' + on + '" aria-label="Highlight Word: ' + (on ? 'ON' : 'OFF') + '" title="Highlight Word — show or hide word highlighting while typing">🖍 Highlight ' + (on ? 'ON' : 'OFF') + '</button>';
  }
  function bindHighlightToggle(onChange) {
    var btn = $('#highlightToggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var on = !highlightOn();
      Store.LS.set('wordHighlight', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = '🖍 Highlight ' + (on ? 'ON' : 'OFF');
      btn.setAttribute('aria-label', 'Highlight Word: ' + (on ? 'ON' : 'OFF'));
      if (onChange) onChange(on);
    });
  }
  function autoScrollOn() { return Store.LS.get('autoScroll', true) !== false; }
  function autoScrollBtnHtml() {
    var on = autoScrollOn();
    return '<button class="chip autoscroll-toggle" id="autoScrollToggle" aria-pressed="' + on + '" aria-label="Auto Scroll: ' + (on ? 'ON' : 'OFF') + '" title="Auto Scroll — passage auto-scrolls to keep the current word visible (Screen-to-Screen)">↕ Scroll ' + (on ? 'ON' : 'OFF') + '</button>';
  }
  function bindAutoScrollToggle(onChange) {
    var btn = $('#autoScrollToggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var on = !autoScrollOn();
      Store.LS.set('autoScroll', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = '↕ Scroll ' + (on ? 'ON' : 'OFF');
      btn.setAttribute('aria-label', 'Auto Scroll: ' + (on ? 'ON' : 'OFF'));
      if (onChange) onChange(on);
    });
  }
  function hideTextOn() { return Store.LS.get('hideTypedText', false) === true; }
  function hideTextBtnHtml() {
    var on = hideTextOn();
    return '<button class="chip hidetext-toggle" id="hideTextToggle" aria-pressed="' + on + '" aria-label="Hide Text: ' + (on ? 'ON' : 'OFF') + '" title="Hide Text — typed words hide ho jayenge, passage/matter waisa hi dikhega">🙈 Hide Text ' + (on ? 'ON' : 'OFF') + '</button>';
  }
  function bindHideTextToggle(onChange) {
    var btn = $('#hideTextToggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var on = !hideTextOn();
      Store.LS.set('hideTypedText', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = '🙈 Hide Text ' + (on ? 'ON' : 'OFF');
      btn.setAttribute('aria-label', 'Hide Text: ' + (on ? 'ON' : 'OFF'));
      if (onChange) onChange(on);
    });
  }
  function s2sOn() { return Store.LS.get('s2sLayout', true) !== false; }
  function s2sBtnHtml() {
    var on = s2sOn();
    return '<button class="chip s2s-toggle" id="s2sToggle" aria-pressed="' + on + '" title="Screen-to-Screen: passage above, typing below">⇕ S2S ' + (on ? 'ON' : 'OFF') + '</button>';
  }
  function bindS2sToggle(onChange) {
    var btn = $('#s2sToggle'); if (!btn) return;
    btn.addEventListener('click', function () {
      var on = !s2sOn(); Store.LS.set('s2sLayout', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = '⇕ S2S ' + (on ? 'ON' : 'OFF');
      if (onChange) onChange(on);
    });
  }
  function isTouchDevice() {
    return !!((window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      navigator.maxTouchPoints > 0);
  }
  function virtualKbOn() { return Store.LS.get('virtualKeyboard', false) === true; }
  function typingInputMode() { return (isTouchDevice() && !virtualKbOn()) ? 'none' : 'text'; }
  function keyboardBtnHtml() {
    if (!isTouchDevice()) return '';
    var on = virtualKbOn();
    return '<button class="chip keyboard-toggle" id="keyboardToggle" aria-pressed="' + on +
      '" aria-label="On-screen keyboard: ' + (on ? 'ON' : 'OFF') +
      '" title="On-screen keyboard ON/OFF. OFF = external OTG/Bluetooth keyboard ke liye, mobile keyboard nahi khulega">⌨ Keyboard ' +
      (on ? 'ON' : 'OFF') + '</button>';
  }
  function bindKeyboardToggle(input, focusInput) {
    var btn = $('#keyboardToggle');
    if (!btn || !input) return;
    btn.addEventListener('click', function () {
      var on = !virtualKbOn();
      Store.LS.set('virtualKeyboard', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = '⌨ Keyboard ' + (on ? 'ON' : 'OFF');
      btn.setAttribute('aria-label', 'On-screen keyboard: ' + (on ? 'ON' : 'OFF'));
      input.setAttribute('inputmode', on ? 'text' : 'none');
      input.blur();
      setTimeout(function () { if (focusInput) focusInput(); }, 50);
      toast(on ? 'On-screen keyboard ON' : 'On-screen keyboard OFF — external keyboard se type karo');
    });
  }
  function typingFontPx() {
    var v = +Store.LS.get('typingFontPx', 20);
    return (v >= 16 && v <= 30) ? v : 20;
  }
  function fontBtnsHtml() {
    return '<span class="font-tools"><button class="chip font-btn" id="fontMinus" aria-label="Decrease font size">A-</button>' +
      '<span class="font-px" id="fontPx">' + typingFontPx() + 'px</span>' +
      '<button class="chip font-btn" id="fontPlus" aria-label="Increase font size">A+</button></span>';
  }
  function bindFontBtns(onChange) {
    function step(d) {
      var v = Math.max(16, Math.min(30, typingFontPx() + d));
      Store.LS.set('typingFontPx', v);
      var lbl = $('#fontPx'); if (lbl) lbl.textContent = v + 'px';
      if (onChange) onChange(v);
    }
    var m = $('#fontMinus'), pl = $('#fontPlus');
    if (m) m.addEventListener('click', function () { step(-2); });
    if (pl) pl.addEventListener('click', function () { step(2); });
  }
  function backspaceLabel(v) {
    return v === 'off' ? 'OFF' : v === 'current' ? 'Current word only' : 'ON';
  }
  function backspaceChoice() {
    var c = Store.LS.get('backspaceChoice', null);
    return (c === 'on' || c === 'off') ? c : null;
  }
  function effectiveBackspace(defaultMode) {
    return backspaceChoice() || defaultMode || 'off';
  }
  function backspaceBtnHtml(defaultMode, locked, currentMode) {
    var eff = locked ? (currentMode || defaultMode || 'off')
      : (currentMode || effectiveBackspace(defaultMode));
    var on = eff !== 'off';
    return '<button class="chip backspace-toggle" id="backspaceToggle" aria-pressed="' + on + '"' +
      (locked ? ' disabled' : '') +
      ' title="' + (locked
        ? 'Backspace is set by the room host for everyone in this race'
        : 'Turn backspace ON or OFF for your practice. Exam default: ' + backspaceLabel(defaultMode)) +
      '" aria-label="Backspace: ' + backspaceLabel(eff) + '">⌫ Backspace ' + (eff === 'current' ? 'Current' : on ? 'ON' : 'OFF') +
      (locked ? ' 🔒' : '') + '</button>';
  }
  function bindBackspaceToggle(defaultMode, currentMode, onChange) {
    var btn = $('#backspaceToggle');
    if (!btn || btn.disabled) return;
    var eff = currentMode || effectiveBackspace(defaultMode);
    btn.addEventListener('click', function () {
      eff = eff === 'off' ? 'on' : 'off';
      Store.LS.set('backspaceChoice', eff);
      btn.setAttribute('aria-pressed', String(eff !== 'off'));
      btn.textContent = '⌫ Backspace ' + (eff === 'on' ? 'ON' : 'OFF');
      btn.setAttribute('aria-label', 'Backspace: ' + backspaceLabel(eff));
      if (onChange) onChange(eff);
    });
  }
  function setupTest(cfg) {
    clearTimers();
    backBtn.classList.remove('hidden');
    var exam = cfg.exam, lang = cfg.lang || 'en';
    var r = Object.assign(rulesFor(exam, lang), cfg.rules || {});
    r.backspaceDefault = (cfg.rules && cfg.rules.backspaceDefault) ||
      (cfg.rules && cfg.rules.backspaceExplicit && cfg.rules.backspace) ||
      exam.backspace || 'off';
    r.backspace = (cfg.rules && cfg.rules.backspaceExplicit)
      ? r.backspaceDefault : effectiveBackspace(r.backspaceDefault);
    var mode = Store.LS.get('typingMode', 'screen');
    app.innerHTML = '<section class="page"><h1 class="page-title">' + esc(cfg.title) + '</h1>' +
      rulesPanel(exam, lang, r) +
      '<div class="card card-pad"><h3 class="section-title">Typing Mode</h3>' +
      '<div class="row row-wrap">' +
      '<button class="chip' + (mode === 'screen' ? ' active' : '') + '" id="modeScreen">🖥️ Screen-to-Screen</button>' +
      '<button class="chip' + (mode === 'page' ? ' active' : '') + '" id="modePage">📄 Page-to-Screen (print first)</button></div>' +
      '<p class="muted small">Page-to-Screen is like the real BSF/CRPF exam: print the passage, keep the paper beside the keyboard, type without seeing the passage on screen.</p>' +
      '<div class="row row-wrap">' + landscapeBtnHtml() + testAudioBtnHtml() + highlightBtnHtml() + autoScrollBtnHtml() +
      backspaceBtnHtml(r.backspaceDefault, false, r.backspace) + hideTextBtnHtml() + s2sBtnHtml() + fontBtnsHtml() + '</div>' +
      '<p class="muted small">⇕ <strong>S2S (Screen-to-Screen)</strong> — the passage stays above and your typing below, just like the exam. Use A-/A+ to change font size.</p>' +
      '<p class="muted small" id="backspaceNote">⌫ <strong>Backspace</strong> — exam default is ' +
      backspaceLabel(r.backspaceDefault) + '; ON/OFF is your practice choice (candidate par depend karega) and is remembered. ' +
      'Your choice does not change the official exam rule — confirm it from your notification / admit card.</p>' +
      '<p class="muted small">🔊 <strong>Test Audio</strong> — 10-minute typing sound plays along with the full test, like candidates typing around you. Keep it ON for real-exam pressure, or turn it OFF. Your choice is remembered.</p>' +
      '<div class="row row-wrap">' +
      '<button class="btn btn-ghost" id="setupPdf">⬇️ Download Passage PDF</button>' +
      '<button class="btn btn-ghost" id="setupPrint">🖨️ Print Passage</button>' +
      '<span class="spacer"></span>' +
      '<button class="btn btn-primary" id="setupStart">▶️ Start Test (' + r.durationMin + ' min)</button></div>' +
      '<p class="kbd-hint" id="setupHint">Timer starts on your first keystroke. ' +
      (r.backspace === 'off' ? 'Backspace is OFF for this test (your choice / exam default).'
        : r.backspace === 'current' ? 'Backspace works in current word only (exam default).'
        : 'Backspace is ON for this test — full correction allowed.') + '</p>' +
      '</div></section>';
    function setMode(m) { mode = m; Store.LS.set('typingMode', m); setupTest(cfg); }
    $('#modeScreen').addEventListener('click', function () { setMode('screen'); });
    $('#modePage').addEventListener('click', function () { setMode('page'); });
    var testNoMatch = /TEST-(\d+)/.exec(cfg.title || '');
    var setupMeta = examPdfMeta(exam, testNoMatch ? +testNoMatch[1] : 1, lang);
    if (cfg.pdfMeta) Object.assign(setupMeta, cfg.pdfMeta);
    else if (!testNoMatch) { setupMeta.title = cfg.title; setupMeta.difficulty = 'Custom'; }
    $('#setupPdf').addEventListener('click', function (e) { downloadPassagePdf(cfg.title, 'Nova Typing · Required ' + r.requiredWpm + ' WPM', cfg.text, setupMeta, e.currentTarget); });
    $('#setupPrint').addEventListener('click', function () { printPassage(cfg.title, cfg.text, setupMeta); });
    $('#setupStart').addEventListener('click', function () {
      runTest(cfg, r, mode, { onQuit: function () { setupTest(cfg); } });
    });
    bindLandscape();
    bindTestAudio();
    bindHighlightToggle();
    bindAutoScrollToggle();
    bindS2sToggle();
    bindFontBtns();
    bindHideTextToggle(function (on) {
      toast(on ? 'Hide Text ON — typed words hidden, passage visible' : 'Hide Text OFF');
    });
    bindBackspaceToggle(r.backspaceDefault, r.backspace, function (eff) {
      r.backspace = eff;
      r.backspaceExplicit = false;
      if (cfg.rules) { cfg.rules.backspace = eff; cfg.rules.backspaceExplicit = false; }
      var hint = $('#setupHint');
      if (hint) hint.textContent = 'Timer starts on your first keystroke. Backspace is ' +
        eff.toUpperCase() + ' for this test (your practice choice; exam default: ' +
        backspaceLabel(r.backspaceDefault) + ').';
      toast('Backspace ' + eff.toUpperCase() + ' — your choice is remembered.');
    });
    window.scrollTo(0, 0);
  }
  function runTest(cfg, r, mode, opts) {
    opts = opts || {};
    clearTimers();
    backBtn.classList.add('hidden');
    document.body.classList.add('typing-immersive');
    r.backspaceDefault = r.backspaceDefault || r.backspace || 'off';
    if (!opts.backspaceLocked && !r.backspaceExplicit) {
      r.backspace = effectiveBackspace(r.backspaceDefault);
    }
    var expected = cfg.text.trim().split(/\s+/);
    var totalSec = Math.round(r.durationMin * 60);
    var startAt = opts.fixedStartAt || null, finished = false, backspaceCount = 0;
    var s2s = mode === 'screen' && s2sOn();
    app.innerHTML = '<section class="typing-wrap typing-immersive-wrap' + (highlightOn() ? '' : ' highlight-off') + (hideTextOn() ? ' hide-typed' : '') +
      (mode === 'screen' ? ' s2s-stage' : '') + (s2s ? ' s2s-on' : ' s2s-off') +
      '" style="--typing-font:' + typingFontPx() + 'px" id="typingWrap" data-landscape-target>' +
      '<div class="typing-topbar">' +
      '<span class="typing-title" title="' + esc(cfg.title) + '">' + esc(cfg.title) + '</span>' +
      '<span class="typing-timer" id="typingTimer" aria-label="Time remaining">' + fmtTime(totalSec) + '</span>' +
      '<span class="typing-toggles">' + testAudioBtnHtml() + highlightBtnHtml() + autoScrollBtnHtml() + hideTextBtnHtml() +
      backspaceBtnHtml(r.backspaceDefault, !!opts.backspaceLocked, r.backspace) + '</span>' +
      '<span class="typing-tools">' + (mode === 'screen' ? s2sBtnHtml() : '') + keyboardBtnHtml() + fontBtnsHtml() + '</span>' +
      '</div>' +
      (opts.race ? '<div class="race-progress" aria-hidden="true"><div class="race-progress-fill" id="raceProgressFill"></div></div><div id="raceOpponents" class="muted small" style="padding:2px 10px;min-height:18px"></div>' : '') +
      '<div class="typing-stage' + (mode === 'screen' ? ' s2s-stage' : '') + '">' +
      (mode === 'page'
        ? '<div class="typed-box" id="typedBox" title="Click here and start typing">' +
          '<span class="page-mode-note">📄 Page-to-Screen — type from your printed page</span></div>'
        : '<div class="s2s-pane s2s-top"><div class="s2s-label">📖 Passage</div>' +
          '<div class="passage-box" id="passageBox" title="Click here and start typing">' +
          expected.map(function (w, i) { return '<span class="word' + (i === 0 ? ' current' : '') + '" data-i="' + i + '">' + esc(w) + '</span>'; }).join(' ') +
          '</div></div><div class="s2s-divider"></div>' +
          '<div class="s2s-pane s2s-bottom"><div class="s2s-label">⌨️ Type Here</div>' +
          '<div class="typed-box s2s-typed" id="typedBox" title="Click here and start typing"></div></div>') +
      '</div>' +
      '<textarea class="typing-input" id="typingInput" inputmode="' + typingInputMode() + '" enterkeyhint="go" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Typing area"></textarea>' +
      '<div class="typing-actions">' +
      '<button class="btn btn-ghost typing-quit" id="quitBtn">✕ Quit Test</button>' +
      '<button class="btn btn-primary typing-submit" id="submitBtn">Submit Test</button>' +
      '</div></section>';
    bindTestAudio();
    bindHighlightToggle(function (on) {
      var wrap = $('#typingWrap');
      if (wrap) wrap.classList.toggle('highlight-off', !on);
      if (typeof resetRenderState === 'function') resetRenderState();
      render();
      focusInput();
    });
    bindAutoScrollToggle(function (on) {
      if (on) { if (typeof resetRenderState === 'function') resetRenderState(); render(); }
      focusInput();
    });
    bindHideTextToggle(function (on) {
      var wrap = $('#typingWrap');
      if (wrap) wrap.classList.toggle('hide-typed', on);
      toast(on ? 'Hide Text ON — typed words hidden, passage visible' : 'Hide Text OFF');
      focusInput();
    });
    bindBackspaceToggle(r.backspaceDefault, r.backspace, function (eff) {
      r.backspace = eff;
      r.backspaceExplicit = false;
      focusInput();
    });
    bindS2sToggle(function (on) {
      var wrap = $('#typingWrap');
      if (wrap) { wrap.classList.toggle('s2s-on', on); wrap.classList.toggle('s2s-off', !on); }
      syncTopCaret(); /* S2S ON: upar caret element remove */
      resetRenderState(); render(); focusInput();
    });
    bindFontBtns(function (px) {
      var wrap = $('#typingWrap');
      if (wrap) wrap.style.setProperty('--typing-font', px + 'px');
      resetRenderState(); render(); focusInput();
    });
    startTestAudio();
    var input = $('#typingInput'), box = $('#passageBox');
    var wordEls = box ? $all('.word', box) : [];
    function focusInput() { input.focus({ preventScroll: true }); }
    if (box) box.addEventListener('click', focusInput);
    var typedBoxEl = $('#typedBox');
    if (typedBoxEl) typedBoxEl.addEventListener('click', focusInput);
    document.addEventListener('keydown', focusOnce);
    function focusOnce() { if (document.body.contains(input)) focusInput(); }
    focusInput();
    bindKeyboardToggle(input, focusInput);
    var vvBase = 0;
    function onVisualViewport() {
      var vv = window.visualViewport, wrap = $('#typingWrap');
      if (!vv || !wrap) return;
      if (vv.height > vvBase) vvBase = vv.height;
      var kb = (vvBase - vv.height > 120) || (vv.height < window.innerHeight - 120);
      wrap.style.height = vv.height + 'px';
      wrap.style.maxHeight = vv.height + 'px';
      wrap.style.transform = vv.offsetTop ? 'translateY(' + vv.offsetTop + 'px)' : '';
      wrap.classList.toggle('keyboard-open', kb);
      if (window.scrollY) window.scrollTo(0, 0);
      lastScrollLine = -1; queueRender();
    }
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onVisualViewport);
      window.visualViewport.addEventListener('scroll', onVisualViewport);
      onVisualViewport();
    }
    input.addEventListener('paste', function (e) { e.preventDefault(); toast('Paste is not allowed in a typing test.'); });
    input.addEventListener('drop', function (e) { e.preventDefault(); toast('Drop is not allowed in a typing test.'); });
    function deleteBlocked(backward) {
      if (r.backspace === 'off') return true;
      if (r.backspace === 'current') {
        return backward ? (input.value.endsWith(' ') || input.value === '') : true;
      }
      return false;
    }
    input.addEventListener('beforeinput', function (e) {
      var t = e.inputType || '';
      if (t === 'insertFromPaste' || t === 'insertFromDrop') { e.preventDefault(); return; }
      if (/^delete/.test(t) && deleteBlocked(/Backward|ByCut/.test(t))) { e.preventDefault(); return; }
      if (r.backspace !== 'on' && input.selectionStart != null &&
          input.selectionEnd > input.selectionStart && /^insert/.test(t)) e.preventDefault();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Backspace') {
        if (r.backspace === 'off' ||
            (r.backspace === 'current' && (input.value.endsWith(' ') || input.value === ''))) {
          e.preventDefault(); return;
        }
        if (input.value.length) backspaceCount++;
      }
      if ((e.key === 'Delete' && r.backspace !== 'on') ||
          ((e.ctrlKey || e.metaKey) && /^[xX]$/.test(e.key || '') && r.backspace !== 'on')) {
        e.preventDefault(); return;
      }
      if (e.key && e.key.length === 1) keyClick();
    });
    function elapsedMin() { return startAt ? (Date.now() - startAt) / 60000 : 0; }
    var caretEl = null, prevCurrent = -1, prevStates = [], lastScrollLine = -1, currentWordIdx = 0;
    var raceFill = $('#raceProgressFill'), timerEl = $('#typingTimer');
    var pageTextNode = null, pagePlaceholder = null;
    if (typedBoxEl) {
      pagePlaceholder = document.createElement('span');
      pagePlaceholder.className = 'typed-placeholder';
      pagePlaceholder.textContent = 'Start typing…';
      pageTextNode = document.createTextNode('');
      var bottomCaret = document.createElement('span');
      bottomCaret.className = mode === 'screen' ? 'typing-caret typing-caret-bottom' : 'typing-caret';
      bottomCaret.setAttribute('aria-hidden', 'true');
      typedBoxEl.appendChild(pageTextNode);
      typedBoxEl.appendChild(bottomCaret);
      typedBoxEl.appendChild(pagePlaceholder);
    }
    function syncTopCaret() {
      if (mode !== 'screen' || !box || s2sOn()) {
        if (caretEl && caretEl.parentNode) caretEl.parentNode.removeChild(caretEl);
        caretEl = null;
        return;
      }
      if (!caretEl) {
        caretEl = document.createElement('span');
        caretEl.className = 'typing-caret'; caretEl.setAttribute('aria-hidden', 'true');
      }
      var cur = wordEls[currentWordIdx] || wordEls[0];
      if (cur && caretEl.previousSibling !== cur) box.insertBefore(caretEl, cur.nextSibling);
    }
    syncTopCaret();
    function syncTypedPane(typed) {
      if (!typedBoxEl || !pageTextNode) return;
      var prev = pageTextNode.data;
      if (typed === prev) return;
      if (typed.indexOf(prev) === 0) pageTextNode.appendData(typed.slice(prev.length));
      else if (prev.indexOf(typed) === 0) pageTextNode.deleteData(typed.length, prev.length - typed.length);
      else pageTextNode.data = typed; /* resync: duplicate nahi */
      if (pagePlaceholder) pagePlaceholder.style.display = typed ? 'none' : '';
      typedBoxEl.scrollTop = typedBoxEl.scrollHeight;
    }
    function wordState(i, current, typedWords) {
      if (i < current) return typedWords[i] === expected[i] ? 'correct' : 'wrong';
      if (i === current) return 'current';
      return '';
    }
    function render() {
      var typed = input.value;
      if (mode === 'screen' && box) {
        var typedWords = typed.trim() ? typed.trim().split(/\s+/) : [''];
        if (typed.trim() && /\s$/.test(typed)) typedWords.push('');
        var current = Math.min(typedWords.length - 1, wordEls.length - 1);
        currentWordIdx = current;
        var lo = Math.min(prevCurrent < 0 ? 0 : prevCurrent, current);
        var hi = Math.max(prevCurrent, current);
        if (prevCurrent < 0) { lo = 0; hi = current; }
        for (var i = lo; i <= hi && i < wordEls.length; i++) {
          var st = wordState(i, typedWords.length - 1, typedWords);
          if (prevStates[i] !== st) {
            prevStates[i] = st;
            wordEls[i].className = 'word' + (st ? ' ' + st : '');
          }
        }
        if (current !== prevCurrent) {
          var cur = wordEls[current];
          syncTopCaret(); /* single: RIGHT side; S2S: upar koi caret nahi */
          if (cur && autoScrollOn()) {
            var line = cur.offsetTop;
            if (line !== lastScrollLine) {
              lastScrollLine = line;
              var target = Math.max(0, line - box.clientHeight / 3);
              if (Math.abs(box.scrollTop - target) > 4) box.scrollTop = target;
            }
          }
          prevCurrent = current;
        }
        syncTypedPane(typed); /* S2S neeche wala hissa */
      } else if (typedBoxEl) {
        syncTypedPane(typed); /* S2S neeche wala hissa */
      }
      if (raceFill) {
        var doneWords = typed.trim() ? typed.trim().split(/\s+/).length : 0;
        var pctW = Math.min(100, Math.round(doneWords / Math.max(1, expected.length) * 100));
        if (raceFill._pct !== pctW) { raceFill._pct = pctW; raceFill.style.width = pctW + '%'; }
      }
    }
    function resetRenderState() { prevCurrent = -1; prevStates = []; lastScrollLine = -1; }
    function onViewportChange() {
      vvBase = 0;
      lastScrollLine = -1;
      queueRender();
    }
    window.addEventListener('orientationchange', onViewportChange);
    window.addEventListener('resize', onViewportChange);
    var renderQueued = false;
    function queueRender() {
      if (renderQueued) return; renderQueued = true;
      requestAnimationFrame(function () { renderQueued = false; render(); });
    }
    input.addEventListener('input', function () {
      if (!startAt && input.value.length) { startAt = Date.now(); startTestAudio(); }
      if (opts.onProgress) opts.onProgress(input.value);
      queueRender();
    });
    var lastTimerText = '';
    every(500, function () {
      if (finished || !startAt) return;
      var remain = totalSec - (Date.now() - startAt) / 1000;
      if (timerEl) {
        var txt = fmtTime(remain);
        if (txt !== lastTimerText) {
          lastTimerText = txt; timerEl.textContent = txt;
          timerEl.classList.toggle('timer-warn', remain <= 30);
        }
      }
      if (remain <= 0) finish(true);
    });
    function leaveTyping() {
      document.removeEventListener('keydown', focusOnce);
      window.removeEventListener('orientationchange', onViewportChange);
      window.removeEventListener('resize', onViewportChange);
      var vv = window.visualViewport;
      if (vv) { vv.removeEventListener('resize', onVisualViewport); vv.removeEventListener('scroll', onVisualViewport); }
      exitLandscape();
      clearTimers();
      stopTestAudio();
      document.body.classList.remove('typing-immersive');
      backBtn.classList.remove('hidden');
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          var xp = document.exitFullscreen();
          if (xp && xp.catch) xp.catch(function () {});
        }
      } catch (e) {}
    }
    $('#quitBtn').addEventListener('click', function () {
      if (!confirm('Quit this test? Your typing will not be saved.')) { focusInput(); return; }
      if (finished) return; finished = true;
      leaveTyping();
      if (opts.onQuit) opts.onQuit();
      else setupTest(cfg);
    });
    $('#submitBtn').addEventListener('click', function () {
      if (!input.value.trim()) { toast('Type something first, then submit.'); return; }
      finish(false);
    });
    function finish(timeUp) {
      if (finished) return; finished = true;
      leaveTyping();
      var mins = timeUp ? r.durationMin : Math.max(elapsedMin(), 1 / 60);
      var result = S.analyze(cfg.text, input.value, analyzeOpts(r, mins, { backspaceCount: backspaceCount }));
      var attempt = {
        id: Store.uid(), userId: user().id, at: Date.now(),
        examId: cfg.exam.id, testLabel: cfg.title, durationMin: +mins.toFixed(2),
        netWpm: result.netWpm, grossWpm: result.grossWpm,
        accuracy: result.actualAccuracy != null ? result.actualAccuracy : result.accuracy,
        examAcc: result.examAccuracy,
        kdph: result.kdph, qualified: result.qualified, weightedPoints: result.weightedPoints
      };
      var settings = { backspace: r.backspace, backspaceDefault: r.backspaceDefault,
        highlight: highlightOn(), sound: !!soundOn, scroll: autoScrollOn(),
        s2s: mode === 'screen' && s2sOn(), mode: mode, fontPx: typingFontPx() };
      lastResult = { result: result, cfg: cfg, rules: r, attempt: attempt, typed: input.value,
        timeTakenSec: Math.round(mins * 60), settings: settings };
      if (!opts.noSave && input.value.trim()) {
        Store.saveAttempt(attempt);
        try { Store.saveTestDetail({ id: attempt.id, userId: attempt.userId, at: attempt.at,
          day: Store.todayStr(new Date(attempt.at)), examId: cfg.exam.id,
          examName: cfg.exam.name, title: cfg.title, lang: cfg.lang || 'en',
          text: String(cfg.text || '').slice(0, 30000), typed: String(input.value || '').slice(0, 30000),
          rules: r, settings: settings, mins: mins, backspaceCount: backspaceCount }); } catch (e) {}
      }
      if (cfg.coachStep && input.value.trim()) markCoach(cfg.coachStep);
      lastTestConfig = cfg;
      if (opts.onDone) opts.onDone(lastResult);
      else renderResult(lastResult);
    }
    render();
  }
  /* ================= RESULT */
  function tokClass(cat) {
    return { correct: 'tok-correct', incorrect: 'tok-incorrect', extra: 'tok-extra', missing: 'tok-missing',
      punctuation: 'tok-punct', capitalization: 'tok-punct', singularPlural: 'tok-punct',
      spacing: 'tok-punct', wordOrder: 'tok-punct', indentation: 'tok-punct' }[cat] || '';
  }
  function renderResult(data) {
    clearTimers();
    backBtn.classList.remove('hidden');
    var res = data.result, cfg = data.cfg, r = data.rules;
    var sc = res.scoreCalc || {};
    var pct = res.requiredUnits ? Math.min(100, Math.round(res.completedUnits / res.requiredUnits * 100)) : 100;
    var resultId = 'NV-' + String((data.attempt && data.attempt.id) || '').slice(-6).toUpperCase();
    var examName = (cfg.exam && cfg.exam.name) || cfg.title;
    var testDate = new Date((data.attempt && data.attempt.at) || Date.now()).toLocaleDateString('en-IN');
    var penaltyWords = res.penaltyWords != null ? res.penaltyWords : (res.wordUnitsDeducted || 0);
    var netCorrect = r.scoringMode === 'net-correct';
    var errLimit = r.scoringMode === 'error-limit';
    var fixedAllow = r.scoringMode === 'fixed-allowance';
    var timeTakenSec = data.timeTakenSec != null ? data.timeTakenSec : Math.round((sc.timeUsedMin || r.durationMin || 0) * 60);
    var requiredLabel = r.speedLabel || (r.requiredWpm + ' WPM');
    var actualAccuracy = res.actualAccuracy != null ? res.actualAccuracy
      : (res.weightedAccuracy != null ? res.weightedAccuracy
        : Math.max(0, 100 - (res.weightedErrorRate || 0)));
    if (res.weightedPoints > 0 && actualAccuracy >= 100) actualAccuracy = 99.99;
    var examAccuracy = res.examAccuracy != null ? res.examAccuracy : actualAccuracy;
    var accuracyRebate = !!res.accuracyRebate;
    var displayAccuracy = actualAccuracy;
    var accView = 'actual';
    try { if (localStorage.getItem('nova_accuracy_view') === 'exam') accView = 'exam'; } catch (e) {}
    function accCaption(view) {
      if (view === 'exam') return accuracyRebate
        ? 'Exam Accuracy (after rebate) · 100 − (excess mistakes ÷ words reached × 100)' +
          (res.excessPoints > 0 ? '' : ' · mistakes permissible ke andar, isliye 100%')
        : 'Exam Accuracy · is exam mein rebate nahi, actual accuracy hi count hoti hai';
      return 'Actual Accuracy · 100 − (mistakes ÷ words reached × 100)';
    }
    function num(x) { return (+x).toLocaleString('en-IN'); }
    function pts(x) { return (+x) % 1 === 0 ? String(+x) : (+x).toFixed(1); }
    function summaryCount(type) {
      var row = (res.mistakeSummary || []).filter(function (m) { return m.type === type; })[0];
      return row ? row.occurrences : 0;
    }
    function mistakeCaption() {
      return r.fullMistakesOnly
        ? 'Every error = 1 full mistake'
        : 'Full ' + res.fullMistakes + ' × 1 + Half ' + res.halfMistakes + ' × 0.5';
    }
    function compareHtml(tokens, isOriginal) {
      return tokens.map(function (t, idx) {
        var unattempted = t.unattempted ||
          (isOriginal && t.category === 'missing' && sc.allowanceBasis != null && idx >= sc.allowanceBasis);
        var cls = unattempted ? 'tok-unattempted' : tokClass(t.category);
        var tip = unattempted ? 'unattempted' : t.category +
          (t.points ? ' · ' + t.points + ' mistake point' + (t.points > 1 ? 's' : '') : '') +
          (t.expected && !isOriginal ? ' · Expected: ' + t.expected : '');
        return '<span class="' + cls + '" title="' + esc(tip) + '">' + esc(t.text) + '</span>';
      }).join(' ');
    }
    function detailCard(title, bodyHtml) {
      return '<details class="card result-detail"><summary>' + esc(title) +
        '</summary><div class="detail-body">' + bodyHtml + '</div></details>';
    }
    function statCard(label, value, unit, caption) {
      return '<div class="rstat"><span class="rstat-label">' + esc(label) + '</span>' +
        '<span class="rstat-value">' + esc(value) + (unit ? ' <small>' + esc(unit) + '</small>' : '') + '</span>' +
        '<span class="rstat-caption">' + esc(caption) + '</span></div>';
    }
    function calcRow(label, value, caption, cls) {
      return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td><span class="calc-label">' + esc(label) + '</span>' +
        (caption ? '<span class="calc-caption">' + esc(caption) + '</span>' : '') +
        '</td><td class="calc-value">' + esc(value) + '</td></tr>';
    }
    var rows = '';
    rows += calcRow('Words Typed', num(res.wordsTyped),
      netCorrect ? '' : res.correctWords + ' correct · ' + res.wrongWords + ' wrong');
    rows += calcRow('Keystrokes Typed', num(res.keystrokesTyped), '');
    rows += calcRow('Gross Word Units', pts(res.grossWordUnits), 'Keystrokes ÷ 5');
    if (netCorrect) {
      rows += calcRow('Correct Words', num(res.correctWords), '');
      rows += calcRow('Wrong Words Typed', num(res.wrongWords), '');
      if (summaryCount('missing') > 0) rows += calcRow('Missing Words', num(summaryCount('missing')), '');
      rows += calcRow('Total Mistakes', pts(res.weightedPoints) + ' points', mistakeCaption());
      if (r.requiredAccuracy) {
        rows += calcRow('Qualifying Accuracy',
          (res.qualifyingAccuracy != null ? res.qualifyingAccuracy : actualAccuracy).toFixed(2) + '%',
          'Actual accuracy (missing/extra words count) · required ' + r.requiredAccuracy + '%');
      }
      if (r.errorLimitPct) {
        rows += calcRow('Error %', res.weightedErrorRate.toFixed(2) + '%',
          'Mistake points ÷ words reached × 100 · limit ' + r.errorLimitPct + '%',
          res.weightedErrorRate > r.errorLimitPct ? 'calc-bad' : '');
      }
      if (cfg.exam && cfg.exam.id === 'delhi-police-hcm') {
        var base = cfg.lang === 'hi' ? 25 : 30, nw = res.netWpm;
        var band = nw < base ? 0 : nw < base + 1 ? 10 : nw <= base + 5 ? 12
          : nw <= base + 10 ? 15 : nw <= base + 15 ? 18 : nw <= base + 20 ? 21 : 25;
        rows += calcRow('Merit Marks (Typing)', band + ' / 25',
          'Delhi Police marks slab · below ' + base + ' WPM is disqualified');
      }
      rows += calcRow('Net Words', pts(res.netWordUnits), 'Only correct words count');
    } else if (errLimit) {
      rows += calcRow('Correct Keystrokes', num(res.correctKeystrokes), 'Correct words + 1 space each');
      rows += calcRow('Total Mistakes', pts(res.weightedPoints) + ' points', mistakeCaption());
      rows += calcRow('Error %', res.weightedErrorRate.toFixed(2) + '%',
        'Mistake points ÷ words reached × 100',
        res.weightedErrorRate > r.errorLimitPct ? 'calc-bad' : '');
      rows += calcRow('Error Limit', r.errorLimitPct + '%', 'Weighted errors must stay within this');
      rows += calcRow('Net Word Units', pts(res.netWordUnits), 'Correct keystrokes ÷ 5');
    } else {
      rows += calcRow('Words Reached', num(sc.allowanceBasis), 'Passage words attempted');
      if (summaryCount('extra') > 0) rows += calcRow('Extra Words', num(summaryCount('extra')), 'Typed words not in the passage');
      rows += calcRow('Total Mistakes', pts(res.weightedPoints) + ' points', mistakeCaption());
      rows += calcRow('Permissible Mistakes', pts(res.allowedPoints),
        fixedAllow ? 'First ' + r.allowedMistakes + ' mistakes are free'
          : r.freeErrorPct + '% of ' + num(sc.allowanceBasis) + ' words reached — free, no penalty');
      rows += calcRow('Beyond Permissible', pts(res.excessPoints),
        'Total mistakes − permissible (0 if within limit)');
      rows += calcRow('Penalty Words Deducted', '−' + pts(penaltyWords),
        'Beyond permissible × ' + r.penaltyPerExcess + ' words' +
          (penaltyWords === 0 ? ' — within permissible, no deduction' : ''),
        penaltyWords > 0 ? 'calc-bad' : '');
      rows += calcRow('Net Word Units', pts(res.netWordUnits),
        'Gross word units − penalty words');
    }
    rows += calcRow('Actual Accuracy', actualAccuracy.toFixed(2) + '%',
      '100 − (mistakes ' + pts(res.weightedPoints) + ' ÷ words reached ' + num(sc.allowanceBasis) + ' × 100)');
    rows += calcRow('Exam Accuracy (after rebate)', examAccuracy.toFixed(2) + '%',
      accuracyRebate
        ? '100 − (excess mistakes ' + pts(res.excessPoints) + ' ÷ words reached ' + num(sc.allowanceBasis) + ' × 100)' +
          (res.excessPoints > 0 ? '' : ' · permissible ke andar = 100%')
        : 'Is exam mein rebate nahi — actual accuracy hi exam accuracy hai');
    rows += calcRow('Time Taken', fmtTime(timeTakenSec), r.durationMin + ' minute test');
    rows += calcRow('Net Speed', res.netWpm.toFixed(2) + ' WPM',
      netCorrect ? 'Correct words ÷ minutes'
        : errLimit ? 'Correct keystrokes ÷ 5 ÷ minutes' : 'Net word units ÷ minutes');
    rows += calcRow('KDPH', num(Math.round(res.kdph)), 'Key depressions per hour');
    rows += calcRow('Required Speed', requiredLabel, '');
    rows += calcRow('Verdict', res.qualified ? '✓ QUALIFIED' : '✗ NOT QUALIFIED', '',
      res.qualified ? 'calc-verdict-ok' : 'calc-verdict-bad');
    var calcNote = netCorrect
      ? (cfg.exam && cfg.exam.id === 'jkssb-junior-assistant'
          ? 'Every wrong, missing or extra word simply does not count — no free allowance, no extra penalty. In the real selection the type test carries ' + (r.meritMarks || 20) + ' of 100 merit marks, in proportion to net speed.'
          : 'Every wrong, missing or extra word simply does not count towards net speed — no free allowance, no extra penalty.')
      : errLimit
      ? 'Net speed counts only correct key depressions, and weighted errors must stay within the error limit.'
      : fixedAllow
      ? 'Mistakes within the permissible limit are free — net speed then equals gross speed. Only excess mistakes deduct penalty words from gross word units.'
      : (r.fullMistakesOnly ? 'Every error = 1 full mistake (no half mistakes). ' : '') +
        'Mistakes within the permissible limit are free — net speed then equals gross speed. Only excess mistakes deduct penalty words from gross word units.';
    var breakdownRows = (res.mistakeSummary || []).filter(function (m) { return m.occurrences > 0; });
    var breakdownHtml = breakdownRows.length
      ? '<div class="table-wrap result-table-wrap"><table class="result-table">' +
        '<thead><tr><th>Mistake type</th><th>Count</th><th>Points</th></tr></thead><tbody>' +
        breakdownRows.map(function (m) {
          return '<tr><td>' + esc(m.label) + '</td><td>' + m.occurrences + '</td><td>' + pts(m.points) + '</td></tr>';
        }).join('') +
        '<tr class="result-table-total"><td>Total</td><td>' +
        breakdownRows.reduce(function (s, m) { return s + m.occurrences; }, 0) +
        '</td><td>' + pts(res.weightedPoints) + '</td></tr>' +
        '</tbody></table></div>'
      : '<p class="result-perfect">🎉 No mistakes — perfect typing!</p>';
    app.innerHTML = '<section class="page result-page">' +
      (data.analysis ? '<p class="muted small"><a href="#/profile">← Back to Profile</a> · ' +
        '📊 Test Analysis — ye full detail sirf aaj raat 12 baje tak hai; uske baad sirf ' +
        'average net, gross aur accuracy regular rahenge.</p>' : '') +
      '<div class="result-hero ' + (res.qualified ? 'qualified' : 'not-qualified') + '">' +
      '<span class="badge result-hero-badge">' + (res.qualified ? '✓ QUALIFIED' : '✗ NOT QUALIFIED') + '</span>' +
      '<p class="result-hero-net">' + res.netWpm.toFixed(2) + '<small>Net WPM</small></p>' +
      '<p class="result-hero-sub">Required ' + esc(requiredLabel) + ' · ' + esc(examName) + ' · ' + esc(testDate) + '</p>' +
      '<div class="progress-track result-hero-progress"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
      '<p class="result-hero-progress-label">Passage progress: ' + res.completedUnits + ' of ' +
      res.requiredUnits + ' required word units (' + pct + '%)</p></div>' +
      '<div class="acc-switch" role="group" aria-label="Accuracy view">' +
      '<button type="button" class="acc-switch-btn" data-acc-view="actual">Actual Accuracy</button>' +
      '<button type="button" class="acc-switch-btn" data-acc-view="exam">Exam Accuracy (after rebate)</button>' +
      '</div>' +
      '<div class="result-stats">' +
      statCard('Net WPM', res.netWpm.toFixed(2), '',
        netCorrect ? 'Correct words ÷ minutes'
          : errLimit ? 'Correct keys ÷ 5 ÷ minutes' : 'Net word units ÷ minutes') +
      statCard('Gross WPM', res.grossWpm.toFixed(2), '', 'Keystrokes ÷ 5 ÷ minutes') +
      '<div class="rstat"><span class="rstat-label" id="accLabel">Actual Accuracy</span>' +
      '<span class="rstat-value"><span id="accValue">' + displayAccuracy.toFixed(2) + '</span> <small>%</small></span>' +
      '<span class="rstat-caption" id="accCaption"></span></div>' +
      statCard('Total Mistakes', pts(res.weightedPoints), 'points', mistakeCaption()) +
      '</div>' +
      '<div class="card card-pad result-card"><h3 class="result-card-title">Score Calculation</h3>' +
      '<div class="table-wrap result-table-wrap"><table class="result-table calc-table"><tbody>' +
      rows + '</tbody></table></div>' +
      '<p class="muted small result-note">' + esc(calcNote) + '</p></div>' +
      '<div class="card card-pad result-card"><h3 class="result-card-title">Error Breakdown</h3>' +
      breakdownHtml + '</div>' +
      detailCard('Detailed Comparison',
        '<div class="legend">' +
        '<span class="legend-item"><span class="swatch tok-correct"></span>Correct</span>' +
        '<span class="legend-item"><span class="swatch tok-incorrect"></span>Incorrect / spelling</span>' +
        '<span class="legend-item"><span class="swatch tok-extra"></span>Extra</span>' +
        '<span class="legend-item"><span class="swatch tok-missing"></span>Missing</span>' +
        '<span class="legend-item"><span class="swatch tok-punct"></span>' +
        (r.fullMistakesOnly ? 'Punctuation / capital / spacing (1 full mistake)'
          : 'Half mistake (punctuation / capital / spacing)') + '</span>' +
        '<span class="legend-item"><span class="swatch tok-unattempted"></span>Unattempted</span></div>' +
        '<h4>Original Passage</h4><div class="compare-panel"><p class="compare-text">' + compareHtml(res.originalTokens, true) + '</p></div>' +
        '<h4>Your Typed Text</h4><div class="compare-panel"><p class="compare-text">' + compareHtml(res.typedTokens, false) + '</p></div>') +
      (res.punctuationDetail && res.punctuationDetail.length ?
        detailCard('Punctuation Detail',
          '<div class="table-wrap result-table-wrap"><table class="result-table">' +
          '<thead><tr><th>Mark</th><th>Missing</th><th>Added</th><th>Position / order mismatch</th></tr></thead><tbody>' +
          res.punctuationDetail.map(function (p) {
            return '<tr><td>' + esc(p.label || p.mark) + '</td><td>' + p.missing + '</td><td>' + p.added + '</td><td>' + p.mismatch + '</td></tr>';
          }).join('') + '</tbody></table></div>') : '') +
      (function () {
        var seen = {}, mw = [];
        (res.typedTokens || []).forEach(function (t) {
          if (t.category && t.category !== 'correct' && !t.unattempted && (t.expected || t.text)) {
            var k = (t.expected || '—') + '|' + (t.text || '—') + '|' + t.category;
            if (!seen[k]) { seen[k] = 1; mw.push(t); }
          }
        });
        return mw.length ? detailCard('Mistake Words (' + mw.length + ')',
          '<div class="table-wrap result-table-wrap"><table class="result-table">' +
          '<thead><tr><th>Expected</th><th>You typed</th><th>Type</th><th>Points</th></tr></thead><tbody>' +
          mw.slice(0, 100).map(function (t) {
            return '<tr><td>' + esc(t.expected || '—') + '</td><td>' + esc(t.text || '—') +
              '</td><td>' + esc(t.category) + '</td><td>' + pts(t.points || 0) + '</td></tr>';
          }).join('') + '</tbody></table></div>') : '';
      })() +
      detailCard('Test Details',
        '<div class="table-wrap result-table-wrap"><table class="result-table calc-table"><tbody>' +
        calcRow('Passage', cfg.title, '') +
        calcRow('Result ID', resultId, '') +
        calcRow('Test Duration', r.durationMin + ' minutes', '') +
        calcRow('Backspace', backspaceLabel(r.backspace || 'off'),
          (r.backspaceDefault && r.backspace !== r.backspaceDefault
            ? 'Your practice choice · exam default: ' + backspaceLabel(r.backspaceDefault)
            : 'Exam default')) +
        calcRow('Backspace Count', num(res.backspaceCount || 0), '') +
        calcRow('Unattempted Words', num(res.unattemptedWords || 0), '') +
        (data.settings ? calcRow('Settings Used',
          'Highlight ' + (data.settings.highlight ? 'ON' : 'OFF') + ' · Sound ' +
          (data.settings.sound ? 'ON' : 'OFF') + ' · Scroll ' + (data.settings.scroll ? 'ON' : 'OFF') +
          ' · ' + (data.settings.mode === 'page' ? 'Page-to-Screen' : data.settings.s2s ? 'S2S (upar matter, neeche typing)' : 'Single screen') +
          ' · Font ' + data.settings.fontPx + 'px', '') : '') +
        calcRow('Date & Time', new Date((data.attempt && data.attempt.at) || Date.now()).toLocaleString('en-IN'), '') +
        '</tbody></table></div>') +
      '<div class="row row-wrap center result-actions">' +
      '<button class="btn btn-primary" id="againBtn">↺ ' +
      (cfg.exam && cfg.exam.durationMin ? 'Take Test Again' : 'Practise This Passage Again') + '</button>' +
      '<a class="btn btn-ghost" href="#/folders">Back to Practice</a>' +
      '<button class="btn btn-ghost" id="resultPdfBtn">⬇️ Result PDF</button>' +
      '<button class="btn btn-ghost" id="resultImgBtn">🖼️ Result Image</button>' +
      '<button class="btn btn-ghost" id="shareBtn">📤 Share Result</button>' +
      '<a class="btn btn-ghost" href="#/analytics">View Analytics</a>' +
      '<button class="btn btn-ghost" id="rankBtn">🏆 Check My Rank</button>' +
      '</div><p class="center muted" id="rankOut"></p></section>';
    $('#againBtn').addEventListener('click', function () {
      var againCfg = Object.assign({}, cfg);
      if (!(cfg.exam && cfg.exam.durationMin) || cfg.rules) {
        againCfg.rules = Object.assign({}, data.rules, { backspaceExplicit: true });
      }
      setupTest(againCfg);
    });
    function setAccView(view) {
      accView = view === 'exam' ? 'exam' : 'actual';
      try { localStorage.setItem('nova_accuracy_view', accView); } catch (e) {}
      var v = $('#accValue'), c = $('#accCaption'), l = $('#accLabel');
      if (v) v.textContent = (accView === 'exam' ? examAccuracy : actualAccuracy).toFixed(2);
      if (c) c.textContent = accCaption(accView);
      if (l) l.textContent = accView === 'exam' ? 'Exam Accuracy' : 'Actual Accuracy';
      (typeof document !== 'undefined' && document.querySelectorAll ? Array.prototype.slice.call(document.querySelectorAll('[data-acc-view]')) : []).forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-acc-view') === accView);
        b.setAttribute('aria-pressed', b.getAttribute('data-acc-view') === accView ? 'true' : 'false');
      });
    }
    (typeof document !== 'undefined' && document.querySelectorAll ? Array.prototype.slice.call(document.querySelectorAll('[data-acc-view]')) : []).forEach(function (b) {
      b.addEventListener('click', function () { setAccView(b.getAttribute('data-acc-view')); });
    });
    setAccView(accView);
    $('#rankBtn').addEventListener('click', function () {
      var mine = Store.myAttempts().slice().sort(function (a, b) { return b.netWpm - a.netWpm; });
      var rank = data.attempt ? mine.findIndex(function (a) { return a.id === data.attempt.id; }) + 1 : 0;
      if (!rank) {
        $('#rankOut').textContent = 'Your rank: — (ye result saved tests mein nahi hai) · Net ' + res.netWpm.toFixed(2) + ' WPM';
        return;
      }
      var top = Math.max(1, Math.round(rank / mine.length * 100));
      $('#rankOut').textContent = 'Your rank among your ' + mine.length + ' tests: #' + rank + ' · Top ' + top + '% · Net ' + res.netWpm.toFixed(2) + ' WPM';
    });
    function resultLines() {
      return [
        'Status: ' + (res.qualified ? 'QUALIFIED' : 'NOT QUALIFIED'),
        'Gross Speed: ' + Math.round(res.grossWpm) + ' WPM   Net Speed: ' + res.netWpm.toFixed(2) + ' WPM   Required: ' + requiredLabel,
        'Actual Accuracy: ' + actualAccuracy.toFixed(2) + '%   Exam Accuracy (after rebate): ' + examAccuracy.toFixed(2) + '%   KDPH: ' + Math.round(res.kdph) +
        '   Backspace: ' + backspaceLabel(r.backspace || 'off') + ' (count ' + (res.backspaceCount || 0) + ')',
        'Words Typed: ' + res.wordsTyped + '   Correct: ' + res.correctWords + '   Wrong: ' + res.wrongWords,
        'Full Mistakes: ' + res.fullMistakes + (r.fullMistakesOnly ? '   (Every error = 1 full mistake, no half mistakes)' : '   Half Mistakes: ' + res.halfMistakes) + '   Total Points: ' + res.weightedPoints,
        'Permissible: ' + res.allowedPoints + '   Beyond Permissible: ' + res.excessPoints + '   Penalty Words: -' + penaltyWords,
        '', 'Error Breakdown:'
      ].concat(breakdownRows.map(function (m) { return '- ' + m.label + ': ' + m.occurrences + ' (' + m.points + ' points)'; }))
        .concat(['', 'Original Passage:', cfg.text, '', 'Your Typed Text:', data.typed]);
    }
    $('#resultPdfBtn').addEventListener('click', function (e) {
      var lines = resultLines();
      downloadPdf('Nova-Typing-Result-' + resultId + '.pdf',
        [{ kind: 'detail', title: 'Typing Test Result - ' + cfg.title,
           subtitle: (res.qualified ? 'QUALIFIED' : 'NOT QUALIFIED') + ' | ' + resultId + ' | ' + testDate,
           body: lines.join('\n') }], e.currentTarget);
    });
    $('#resultImgBtn').addEventListener('click', function () {
      downloadResultImage('Nova-Typing-Result-' + resultId + '.png','Typing Test Result',
        (res.qualified ? 'QUALIFIED' : 'NOT QUALIFIED') + ' | ' + resultId,resultLines().slice(0, 8 + breakdownRows.length))
        .then(function(){toast('✅ Result image downloaded.');})
        .catch(function(){toast('⚠️ Image nahi ban saki — PDF try karein.');});
    });
    if (typeof preloadPdf === 'function') preloadPdf(); /* result PDF gesture */
    $('#shareBtn').addEventListener('click', function () {
      var text = 'Nova Typing Result: Net ' + res.netWpm.toFixed(2) + ' WPM, Actual Accuracy ' + actualAccuracy.toFixed(2) + '%, Exam Accuracy ' + examAccuracy.toFixed(2) + '% in ' + cfg.title + '. Practice free: ' + location.origin + location.pathname;
      function copyResult() {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text)
            .then(function () { toast('Result copied — share it anywhere.'); })
            .catch(function () { toast(text); });
        } else toast(text);
      }
      if (navigator.share) navigator.share({ title: 'Nova Typing Result', text: text })
        .catch(function (err) { if (!err || err.name !== 'AbortError') copyResult(); });
      else copyResult();
    });
    window.scrollTo(0, 0);
  }
  /* ================= LOGIN FIRST */
  route('login', function () { renderAuth(); });
  route('forgot-password', function () { renderForgot(); });
  route('reset-password', function () { renderResetPassword(); });
  route('profile', function () { renderProfile(user()); });
  function authHero(sub) {
    return '<div class="auth-hero card">' +
      '<div class="auth-logo" aria-hidden="true">⌨️</div>' +
      '<p class="auth-greeting">' + greeting() + '! 👋</p>' +
      '<h1 class="auth-title">Nova <span class="grad">Typing</span></h1>' +
      '<p class="auth-tagline">Type Faster. Qualify Sooner.</p>' +
      '<p class="auth-sub">' + sub + '</p></div>';
  }
  function authNoticeHtml() {
    var msg = null;
    try { msg = sessionStorage.getItem('nova_auth_notice'); sessionStorage.removeItem('nova_auth_notice'); } catch (e) {}
    return msg ? '<p class="auth-success" role="status">✅ ' + esc(msg) + '</p>' : '';
  }
  function goLoginWithNotice(msg) {
    try { sessionStorage.setItem('nova_auth_notice', msg); } catch (e) {}
    if (location.hash === '#/login') navigate(); else location.hash = '#/login';
  }
  function renderRecoveryCode(code, nextHash, title) {
    app.innerHTML = '<section class="page auth-page">' +
      authHero('Save your recovery code. If you ever forget your password, this code lets you set a new one.') +
      '<div class="card card-pad auth-card center"><h2 class="section-title">🔑 ' + esc(title || 'Your Recovery Code') + '</h2>' +
      '<p class="muted">Write it down or take a screenshot and keep it safe. It is shown only once, ' +
      'and anyone with this code can reset your password, so do not share it.</p>' +
      '<p class="recovery-code" id="recoveryCodeText">' + esc(code) + '</p>' +
      '<div class="row row-wrap center"><button class="btn btn-ghost" id="copyCodeBtn" type="button">📋 Copy Code</button>' +
      '<button class="btn btn-primary" id="codeSavedBtn" type="button">I Saved It — Continue</button></div>' +
      '<p class="auth-dev">Developer: <strong>' + esc(CFG.developer || 'MrHCM (DAWAR MASOOD)') + '</strong></p>' +
      '</div></section>';
    $('#copyCodeBtn').addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code)
          .then(function () { toast('Recovery code copied.'); })
          .catch(function () { toast('Please write the code down carefully.'); });
      } else toast('Please write the code down carefully.');
    });
    $('#codeSavedBtn').addEventListener('click', function () {
      var dest = nextHash || '#/home';
      if (location.hash === dest) navigate(); else location.hash = dest;
    });
  }
  function renderAuth() {
    var hasAccounts = Store.hasLocalAccounts();
    app.innerHTML = '<section class="page auth-page">' +
      '<div class="auth-hero card">' +
      '<div class="auth-logo" aria-hidden="true">⌨️</div>' +
      '<p class="auth-greeting">' + greeting() + '! 👋</p>' +
      '<h1 class="auth-title">Nova <span class="grad">Typing</span></h1>' +
      '<p class="auth-tagline">Type Faster. Qualify Sooner.</p>' +
      '<p class="auth-sub">Login to open all features. Your account keeps your profile, streak, ' +
      'results and detailed mistake analysis safe — this is the full professional tool, not a demo.</p>' +
      '<div class="auth-trust">' +
      '<span class="trust-pill">🆓 Free forever</span>' +
      '<span class="trust-pill">🎯 100% accurate scoring</span>' +
      '<span class="trust-pill">📏 Exact BSF / CRPF rules</span>' +
      '<span class="trust-pill">📊 Detailed result</span>' +
      '<span class="trust-pill">🎯 EXAMS + Daily passages</span>' +
      '<span class="trust-pill">🏁 Live Room</span>' +
      '</div></div>' +
      '<div class="card card-pad auth-card">' + authNoticeHtml() + '<div class="tabs">' +
      '<button class="tab" id="tabLogin" type="button">Login</button>' +
      '<button class="tab" id="tabSignup" type="button">Create Free Account</button></div>' +
      '<form id="authForm">' +
      '<div class="field hidden" id="nameField"><label class="label" for="authName">Full name</label>' +
      '<input class="input" id="authName" autocomplete="name" placeholder="Your name"></div>' +
      '<div class="field"><label class="label" for="authEmail">Email</label>' +
      '<input class="input" id="authEmail" type="email" autocomplete="email" required placeholder="you@example.com"></div>' +
      '<div class="field"><label class="label" for="authPass">Password</label>' +
      '<input class="input" id="authPass" type="password" autocomplete="current-password" required placeholder="Password">' +
      '<p class="muted small hidden" id="passHint">At least 8 characters, with a letter and a number.</p>' +
      '<p class="auth-forgot-row" id="forgotRow"><a class="auth-link" href="#/forgot-password">Forgot password?</a></p></div>' +
      '<button class="btn btn-primary btn-block" type="submit" id="authSubmit">Login</button></form>' +
      '<p class="muted small center">No subscription. No locked tests. Every feature is free after login.</p>' +
      '<p class="muted small center">' + (Store.supabaseConfigured()
        ? 'Accounts are stored securely in the cloud — log in from any phone or computer.'
        : 'Your account is saved safely on this device. Cloud login activates when the developer connects Supabase.') + '</p>' +
      '<p class="auth-dev">Developer: <strong>' + esc(CFG.developer || 'MrHCM (DAWAR MASOOD)') + '</strong></p>' +
      '</div></section>';
    var mode = (hasAccounts || Store.supabaseConfigured()) ? 'login' : 'signup';
    function setMode(m) {
      mode = m;
      $('#tabLogin').classList.toggle('active', m === 'login');
      $('#tabSignup').classList.toggle('active', m === 'signup');
      $('#nameField').classList.toggle('hidden', m === 'login');
      $('#forgotRow').classList.toggle('hidden', m !== 'login');
      $('#passHint').classList.toggle('hidden', m === 'login');
      $('#authSubmit').textContent = m === 'login' ? 'Login & Open Nova Typing' : 'Create Free Account & Start';
      $('#authPass').setAttribute('autocomplete', m === 'login' ? 'current-password' : 'new-password');
    }
    setMode(mode);
    $('#tabLogin').addEventListener('click', function () { setMode('login'); });
    $('#tabSignup').addEventListener('click', function () { setMode('signup'); });
    $('#authForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var email = $('#authEmail').value, pass = $('#authPass').value, name = $('#authName').value.trim();
      var btn = $('#authSubmit'); btn.disabled = true;
      var p = mode === 'signup'
        ? (name ? Store.signUp(name, email, pass) : Promise.reject(new Error('Please enter your name.')))
        : Store.signIn(email, pass);
      p.then(function (usr) {
        var pending = null;
        try { pending = sessionStorage.getItem('nova_pending_route'); sessionStorage.removeItem('nova_pending_route'); } catch (err) {}
        var dest = '#/' + (pending && pending !== 'login' ? pending : 'home');
        if (usr.recoveryCode) {
          toast('Account created. Save your recovery code.');
          renderRecoveryCode(usr.recoveryCode, dest);
          return;
        }
        attemptsSyncState.loading = false; attemptsSyncState.error = ''; attemptsSyncState.lastSyncAt = 0;
        if (Store.heartbeat) Store.heartbeat();
        if (Store.retryPendingAttempts) Store.retryPendingAttempts();
        toast('Welcome, ' + usr.name + '! All features are open.');
        location.hash = dest;
        if (location.hash === '#/login') navigate();
      }).catch(function (err) {
        btn.disabled = false;
        toast(err.message || 'Something went wrong.');
      });
    });
  }
  function renderForgot() {
    var cloud = Store.supabaseConfigured();
    app.innerHTML = '<section class="page auth-page">' +
      authHero(cloud
        ? 'Forgot your password? Enter your registered email and we will send you a link to set a new password.'
        : 'Forgot your password? Set a new password with the recovery code you saved when you created your account.') +
      '<div class="card card-pad auth-card"><h2 class="section-title">🔑 Forgot Password</h2>' +
      (cloud
        ? '<form id="forgotForm"><div class="field"><label class="label" for="forgotEmail">Registered email</label>' +
          '<input class="input" id="forgotEmail" type="email" autocomplete="email" required placeholder="you@example.com"></div>' +
          '<button class="btn btn-primary btn-block" type="submit" id="forgotSubmit">Send Password Reset Link</button></form>'
        : '<p class="auth-note">📧 Email reset will activate when cloud login (Supabase) is connected by the developer. ' +
          'Until then, accounts on this device reset with their recovery code.</p>' +
          '<form id="forgotForm"><div class="field"><label class="label" for="forgotEmail">Registered email</label>' +
          '<input class="input" id="forgotEmail" type="email" autocomplete="email" required placeholder="you@example.com"></div>' +
          '<div class="field"><label class="label" for="forgotCode">Recovery code</label>' +
          '<input class="input" id="forgotCode" autocomplete="one-time-code" required placeholder="XXXX-XXXX-XXXX"></div>' +
          '<div class="field"><label class="label" for="forgotNewPass">New password</label>' +
          '<input class="input" id="forgotNewPass" type="password" autocomplete="new-password" required placeholder="New password">' +
          '<p class="muted small">At least 8 characters, with a letter and a number.</p></div>' +
          '<div class="field"><label class="label" for="forgotConfirm">Confirm new password</label>' +
          '<input class="input" id="forgotConfirm" type="password" autocomplete="new-password" required placeholder="Confirm new password"></div>' +
          '<button class="btn btn-primary btn-block" type="submit" id="forgotSubmit">Set New Password</button></form>' +
          '<p class="muted small center">Lost your recovery code too? If you are still logged in on this device, ' +
          'open your Profile to create a new code. Otherwise create a new free account.</p>') +
      '<p class="center"><a class="auth-link" href="#/login">← Back to Login</a></p>' +
      '<p class="auth-dev">Developer: <strong>' + esc(CFG.developer || 'MrHCM (DAWAR MASOOD)') + '</strong></p>' +
      '</div></section>';
    $('#forgotForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var email = $('#forgotEmail').value;
      var btn = $('#forgotSubmit'); btn.disabled = true;
      if (cloud) {
        Store.requestPasswordReset(email).then(function () {
          app.innerHTML = '<section class="page auth-page">' +
            authHero('Check your email to set a new password.') +
            '<div class="card card-pad auth-card center"><div style="font-size:52px">📧</div>' +
            '<h2 class="section-title">Reset Link Sent</h2>' +
            '<p class="muted">If an account exists for that email, a password reset link has been sent. ' +
            'Open the email, tap the link, and set your new password. Please also check Spam/Promotions. ' +
            'The link expires after some time — if it stops working, request a new one.</p>' +
            '<a class="btn btn-primary btn-block" href="#/login">Back to Login</a>' +
            '<p class="auth-dev">Developer: <strong>' + esc(CFG.developer || 'MrHCM (DAWAR MASOOD)') + '</strong></p>' +
            '</div></section>';
        }).catch(function () { btn.disabled = false; toast('Something went wrong. Please try again.'); });
        return;
      }
      var code = $('#forgotCode').value, pass = $('#forgotNewPass').value, confirm = $('#forgotConfirm').value;
      if (pass !== confirm) { btn.disabled = false; toast('New passwords do not match.'); return; }
      Store.resetPasswordWithRecoveryCode(email, code, pass).then(function (r) {
        toast('Password changed. Save your new recovery code.');
        renderRecoveryCode(r.recoveryCode, '#/login', 'Your New Recovery Code');
        try { sessionStorage.setItem('nova_auth_notice', 'Password changed successfully. Log in with your new password.'); } catch (err) {}
      }).catch(function (err) {
        btn.disabled = false;
        toast(err.message || 'Something went wrong.');
      });
    });
  }
  function renderResetPassword() {
    var ready = Store.hasRecoverySession();
    app.innerHTML = '<section class="page auth-page">' +
      authHero(ready ? 'Set a new password for your Nova Typing account.' : 'This password reset link is invalid or expired.') +
      '<div class="card card-pad auth-card"><h2 class="section-title">🔑 Set New Password</h2>' +
      (ready
        ? '<form id="resetForm"><div class="field"><label class="label" for="resetNewPass">New password</label>' +
          '<input class="input" id="resetNewPass" type="password" autocomplete="new-password" required placeholder="New password">' +
          '<p class="muted small">At least 8 characters, with a letter and a number.</p></div>' +
          '<div class="field"><label class="label" for="resetConfirm">Confirm new password</label>' +
          '<input class="input" id="resetConfirm" type="password" autocomplete="new-password" required placeholder="Confirm new password"></div>' +
          '<button class="btn btn-primary btn-block" type="submit" id="resetSubmit">Set New Password</button></form>'
        : '<p class="muted">Please request a fresh reset link from the Forgot Password page. ' +
          'Reset links work only once and expire after some time.</p>' +
          '<a class="btn btn-primary btn-block" href="#/forgot-password">Request New Reset Link</a>') +
      '<p class="center"><a class="auth-link" href="#/login">← Back to Login</a></p>' +
      '<p class="auth-dev">Developer: <strong>' + esc(CFG.developer || 'MrHCM (DAWAR MASOOD)') + '</strong></p>' +
      '</div></section>';
    var form = $('#resetForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var pass = $('#resetNewPass').value, confirm = $('#resetConfirm').value;
      if (pass !== confirm) { toast('New passwords do not match.'); return; }
      var btn = $('#resetSubmit'); btn.disabled = true;
      Store.updatePasswordFromRecovery(pass).then(function () {
        goLoginWithNotice('Password changed successfully. Log in with your new password.');
      }).catch(function (err) {
        btn.disabled = false;
        toast(err.message || 'Something went wrong.');
      });
    });
  }
  function badgesFor(mine) {
    var best = mine.length ? Math.max.apply(null, mine.map(function (a) { return a.netWpm; })) : 0;
    var streak = Store.streak().count;
    var defs = [
      ['🌱 First Test', mine.length >= 1], ['🔥 3-Day Streak', streak >= 3], ['🔥 7-Day Streak', streak >= 7],
      ['⚡ 35 WPM Club', best >= 35], ['🚀 45 WPM Club', best >= 45], ['👑 55 WPM Club', best >= 55],
      ['🎯 10 Tests', mine.length >= 10], ['🏆 50 Tests', mine.length >= 50],
      ['✅ Qualified Once', mine.some(function (a) { return a.qualified; })]
    ];
    return defs.map(function (b) {
      return '<span class="badge ' + (b[1] ? 'badge-green' : 'badge-blue') + '" style="opacity:' + (b[1] ? 1 : 0.45) + '">' + b[0] + '</span>';
    }).join(' ');
  }
  function graphSvg(values, label) {
    if (!values.length) return '<p class="muted">No tests yet — your speed graph will appear here.</p>';
    var w = 640, h = 180, pad = 30;
    var max = Math.max.apply(null, values.concat([40])) * 1.15;
    var pts = values.map(function (v, i) {
      var x = pad + (values.length === 1 ? (w - 2 * pad) / 2 : i * (w - 2 * pad) / (values.length - 1));
      var y = h - pad - (v / max) * (h - 2 * pad);
      return [x, y, v];
    });
    var line = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    return '<div class="graph-wrap"><svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" role="img" aria-label="' + esc(label) + '">' +
      '<polyline points="' + line + '" fill="none" stroke="#0d9488" stroke-width="3" stroke-linejoin="round"/>' +
      pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="#0284c7"><title>' + p[2] + ' WPM</title></circle>'; }).join('') +
      '<text x="' + pad + '" y="16" fill="currentColor" font-size="12">' + esc(label) + ' (max ' + Math.round(max) + ')</text></svg></div>';
  }
  function recentTestRow(a) {
    var hasDetail = Store.hasTestDetail(a.id);
    return '<a class="test-row recent-test-row" href="#/analysis/' + esc(a.id) + '">' +
      '<div><strong>' + esc(a.testLabel) + '</strong><div class="muted small">' +
      new Date(a.at).toLocaleString('en-IN') + '</div>' +
      '<div class="muted small">' + (hasDetail
        ? '🔍 Detail available today — tap karke full analysis dekho'
        : 'Summary only (detail is device par save nahi hui)') + '</div></div>' +
      '<span class="spacer"></span>' +
      '<span class="badge ' + (a.qualified ? 'badge-green' : 'badge-red') + '">' +
      (a.qualified ? 'Qualified' : 'Not Qualified') + '</span>' +
      '<span class="muted small">Net ' + (+a.netWpm).toFixed(1) + ' · Gross ' + Math.round(a.grossWpm) +
      ' · Actual Acc ' + (+a.accuracy).toFixed(1) + '%' +
      (a.examAcc != null ? ' · Exam Acc ' + (+a.examAcc).toFixed(1) + '%' : '') +
      ' · Mistakes ' + a.weightedPoints + '</span></a>';
  }
  function averagesHtml(mine) {
    var todayAvg = Store.attemptAverages(Store.todaysAttempts(mine));
    var allAvg = Store.attemptAverages(mine);
    function fmt(v, unit) { return v == null ? '—' : v.toFixed(1) + unit; }
    return '<div class="card card-pad"><h3 class="section-title">📊 Average Net · Gross · Accuracy</h3>' +
      '<p class="muted small">Today (' + todayAvg.count + ' tests)</p><div class="stat-grid">' +
      statCard('Avg Net Speed (Today)', fmt(todayAvg.net, ' WPM')) +
      statCard('Avg Gross Speed (Today)', fmt(todayAvg.gross, ' WPM')) +
      statCard('Avg Accuracy (Today)', fmt(todayAvg.accuracy, '%')) + '</div>' +
      '<p class="muted small">Overall — daily + past tests (' + allAvg.count + ' tests)</p><div class="stat-grid">' +
      statCard('Avg Net Speed (Overall)', fmt(allAvg.net, ' WPM')) +
      statCard('Avg Gross Speed (Overall)', fmt(allAvg.gross, ' WPM')) +
      statCard('Avg Accuracy (Overall)', fmt(allAvg.accuracy, '%')) + '</div></div>';
  }
  function todaysAnalysisHtml(mine) {
    var today = Store.todaysAttempts(mine).slice().reverse();
    return '<h2 class="section-title">🕘 Today\'s Test Analysis (' + today.length + ')</h2>' +
      '<p class="muted small">Aaj ke tests ka analysis raat 12 baje tak — tap karo, ' +
      'full analysis khulega (mistakes, passage vs typed, calculation, PDF). Uske baad ' +
      'sirf average net, gross aur accuracy regular rahenge.</p>' +
      (today.length ? '<div class="test-list">' + today.map(recentTestRow).join('') + '</div>'
        : '<div class="empty-state card card-pad center">Aaj abhi koi test nahi diya. ' +
          '<a href="#/folders">Start your first test today →</a></div>');
  }
  route('analysis', function (id) {
    Store.pruneTestDetails();
    var attempt = Store.myAttempts().filter(function (a) { return a.id === id; })[0];
    if (!attempt) { location.hash = '#/profile'; return; }
    if (Store.todayStr(new Date(attempt.at)) !== Store.todayStr()) {
      app.innerHTML = '<section class="page"><p class="muted small"><a href="#/profile">← Back to Profile</a></p>' +
        '<h1 class="page-title">📊 Test Analysis</h1><div class="card card-pad">' +
        '<p class="muted">Ye test aaj ka nahi hai. Analysis sirf usi din raat 12 baje tak ' +
        'milta hai — uske baad sirf average net, gross aur accuracy regular rehte hain.</p>' +
        '<div class="row row-wrap"><a class="btn btn-primary" href="#/folders">Practice Again</a>' +
        '<a class="btn btn-ghost" href="#/analytics">📊 My Results &amp; Analytics</a></div></div>' +
        averagesHtml(Store.myAttempts()) + '</section>';
      window.scrollTo(0, 0); return;
    }
    var d = Store.getTestDetail(id);
    if (!d) {
      app.innerHTML = '<section class="page"><p class="muted small"><a href="#/profile">← Back to Profile</a></p>' +
        '<h1 class="page-title">📊 Test Analysis</h1><div class="card card-pad">' +
        '<h3 class="section-title">' + esc(attempt.testLabel) + '</h3>' +
        '<p class="muted small">' + new Date(attempt.at).toLocaleString('en-IN') + '</p>' +
        '<div class="stat-grid">' + statCard('Net WPM', (+attempt.netWpm).toFixed(2)) +
        statCard('Gross WPM', Math.round(attempt.grossWpm)) +
        statCard('Actual Accuracy', (+attempt.accuracy).toFixed(1) + '%') +
        (attempt.examAcc != null ? statCard('Exam Accuracy', (+attempt.examAcc).toFixed(1) + '%') : '') +
        statCard('Mistakes', attempt.weightedPoints + ' points') + '</div>' +
        '<p><span class="badge ' + (attempt.qualified ? 'badge-green' : 'badge-red') + '">' +
        (attempt.qualified ? '✓ Qualified' : '✗ Not Qualified') + '</span></p>' +
        '<p class="muted">Is test ki full detail (passage, typed text, mistake words) is device par ' +
        'save nahi hai (test doosre device par diya gaya hoga). Aaj raat 12 baje tak ye summary ' +
        'milegi; uske baad sirf average net, gross aur accuracy regular rahenge.</p>' +
        '<div class="row row-wrap"><a class="btn btn-primary" href="#/folders">Practice Again</a>' +
        '<a class="btn btn-ghost" href="#/analytics">📊 My Results &amp; Analytics</a></div></div></section>';
      window.scrollTo(0, 0); return;
    }
    var exam = D.getExam(d.examId) || { id: d.examId, name: d.examName || d.title };
    var result = S.analyze(d.text, d.typed,
      analyzeOpts(d.rules, d.mins, { backspaceCount: d.backspaceCount || 0 }));
    renderResult({ result: result, analysis: true, settings: d.settings,
      cfg: { title: d.title, exam: exam, text: d.text, lang: d.lang },
      rules: d.rules, attempt: attempt, typed: d.typed,
      timeTakenSec: Math.round(d.mins * 60) });
  });
  var attemptsSyncState = { loading: false, error: '', lastSyncAt: 0 };
  function syncAttemptsThen(rerender, force) {
    if (attemptsSyncState.loading) return;
    if (!force && attemptsSyncState.lastSyncAt && Date.now() - attemptsSyncState.lastSyncAt < 30000) return;
    attemptsSyncState.loading = true;
    Store.fetchMyAttempts().then(function () {
      attemptsSyncState.loading = false;
      attemptsSyncState.lastSyncAt = Date.now();
      if (attemptsSyncState.error) { attemptsSyncState.error = ''; rerender(); }
      else rerender();
    }).catch(function (e) {
      attemptsSyncState.loading = false;
      attemptsSyncState.error = e.message || 'Results could not load.';
      if (/session/i.test(attemptsSyncState.error)) {
        Store.LS.del('session');
        attemptsSyncState.lastSyncAt = 0;
      }
      rerender();
    });
  }
  function attemptsSyncHtml() {
    if (attemptsSyncState.error) return '<div class="empty-state card card-pad center">⚠️ ' +
      esc(attemptsSyncState.error) + ' <button class="btn btn-ghost" id="attemptsRetry">🔄 Retry</button>' +
      (/session/i.test(attemptsSyncState.error) ? ' <a class="btn btn-primary" href="#/login">Log in again</a>' : '') + '</div>';
    if (attemptsSyncState.loading) return '<p class="muted small center">Loading your results…</p>';
    return '';
  }
  function bindAttemptsRetry(rerender) {
    var b = $('#attemptsRetry');
    if (b) b.addEventListener('click', function () {
      attemptsSyncState.error = ''; syncAttemptsThen(rerender, true); rerender();
    });
  }
  function renderProfile(u) {
    if (!u) { renderAuth(); return; }
    Store.pruneTestDetails();
    var mine = Store.myAttempts();
    var best = mine.length ? Math.max.apply(null, mine.map(function (a) { return a.netWpm; })) : 0;
    var avgAcc = mine.length ? mine.reduce(function (s, a) { return s + a.accuracy; }, 0) / mine.length : 0;
    var today = Store.todayStr();
    var todayAttempts = mine.filter(function (a) { return Store.todayStr(new Date(a.at)) === today; });
    var practiceMin = Math.round(todayAttempts.reduce(function (s, a) { return s + (a.durationMin || 0); }, 0));
    var bestToday = todayAttempts.length ? Math.max.apply(null, todayAttempts.map(function (a) { return a.netWpm; })) : null;
    app.innerHTML = '<section class="page"><div class="card card-pad center">' +
      (u.avatar ? '<img class="avatar" style="width:84px;height:84px" src="' + esc(u.avatar) + '" alt="">'
        : '<span class="avatar" style="width:84px;height:84px;font-size:36px">' + esc(u.name.charAt(0).toUpperCase()) + '</span>') +
      '<h1 class="page-title">' + esc(u.name) + '</h1><p class="page-sub">' + esc(u.email) + (isOwner() ? ' <span class="badge badge-amber">👑 Owner</span>' : '') + '</p>' +
      '<div class="row row-wrap center"><span class="streak-pill">🔥 ' + Store.streak().count + '-day streak</span>' +
      '<span class="badge badge-blue">' + mine.length + ' tests</span>' +
      '<span class="badge badge-green">Best ' + best.toFixed(1) + ' WPM</span>' +
      '<span class="badge badge-amber">Avg accuracy ' + avgAcc.toFixed(1) + '%</span></div>' +
      '<p>' + badgesFor(mine) + '</p>' +
      '<div class="row row-wrap center"><label class="btn btn-ghost">📷 Change Photo<input type="file" id="avatarInput" accept="image/*" class="hidden"></label>' +
      '<button class="btn btn-ghost" id="editNameBtn">✏️ Edit Name</button>' +
      (Store.supabaseConfigured() ? '' : '<button class="btn btn-ghost" id="recoveryCodeBtn">🔑 ' + (Store.hasRecoveryCode() ? 'New Recovery Code' : 'Create Recovery Code') + '</button>') +
      '<button class="btn btn-danger" id="logoutBtn">Logout</button></div></div>' +
      '<h2 class="section-title">📈 My Typing Progress</h2>' +
      '<div class="stat-grid">' +
      statCard('Tests today', todayAttempts.length) +
      statCard('Practice time', practiceMin + ' min') +
      statCard('Best net today', bestToday != null ? bestToday + ' WPM' : '—') +
      statCard('Current streak', Store.streak().count + ' days') +
      '</div>' +
      coachHtml() +
      attemptsSyncHtml() + todaysAnalysisHtml(mine) + averagesHtml(mine) +
      '<div class="card card-pad"><h3 class="section-title">Net Speed Trend (last 20 tests)</h3>' +
      graphSvg(mine.slice(-20).map(function (a) { return a.netWpm; }), 'Net WPM') +
      '<div class="row row-wrap center"><a class="btn btn-primary" href="#/analytics">📊 My Results &amp; Analytics</a></div></div>' +
      (isOwner()
        ? '<div class="card card-pad owner-traffic"><h2 class="section-title">📊 Site Traffic (Owner Only)</h2>' +
          '<div id="ownerTraffic" class="muted small">Loading traffic…</div>' +
          '<div class="row row-wrap"><button class="btn btn-ghost" id="ownerTrafficRefresh">🔄 Refresh</button></div></div>'
        : '') +
      (isOwner()
        ? '<div class="card card-pad owner-notice"><h2 class="section-title">📢 Notice Control (Owner Only)</h2>' +
          '<p class="muted small">Only your account (' + esc(u.email) + ') can post, edit or delete the notice. Every student sees only the current notice on Home and the Notice Board.</p>' +
          '<div id="ownerCurrentNotice" class="muted small">Loading current notice…</div>' +
          '<div class="field"><label class="label">Notice title</label><input class="input" id="ownerNoticeTitle" placeholder="Notice title"></div>' +
          '<div class="field"><label class="label">Notice message</label><textarea class="textarea" id="ownerNoticeBody" rows="3" placeholder="Notice message for all students…"></textarea></div>' +
          '<div class="row row-wrap"><button class="btn btn-primary" id="ownerPostNotice">📢 Post New Notice</button>' +
          '<button class="btn btn-ghost" id="ownerEditNotice">✏️ Save Edit (current)</button>' +
          '<button class="btn btn-danger" id="ownerDeleteNotice">🗑️ Delete Current Notice</button></div>'
        : '') +
      (isOwner()
        ? '<div class="card card-pad owner-social"><h2 class="section-title">🔗 Social Links (Owner Only)</h2>' +
          '<p class="muted small">Only your account (' + esc(u.email) + ') can handle these three links. ' +
          'Student jis button par tap karega wahi app khulegi — YouTube, Telegram ya WhatsApp. ' +
          'Koi field khaali chhodo to woh button “Coming soon” dikhayega.</p>' +
          '<div class="field"><label class="label">▶️ YouTube URL ya @handle</label>' +
          '<input class="input" id="ownerSocialYoutube" inputmode="url" autocomplete="off" placeholder="@upcominghcm ya https://youtube.com/@upcominghcm" value="' + esc(socialLinks.youtube || '') + '"></div>' +
          '<div class="field"><label class="label">✈️ Telegram URL ya @channel</label>' +
          '<input class="input" id="ownerSocialTelegram" inputmode="url" autocomplete="off" placeholder="@novatypingtelegramchannel ya https://t.me/novatypingtelegramchannel" value="' + esc(socialLinks.telegram || '') + '"></div>' +
          '<div class="field"><label class="label">💬 WhatsApp number ya wa.me link</label>' +
          '<input class="input" id="ownerSocialWhatsapp" inputmode="tel" autocomplete="off" placeholder="919876543210 ya https://wa.me/919876543210" value="' + esc(socialLinks.whatsapp || '') + '">' +
          '<p class="muted small">Sirf 10-digit mobile number likho to country code 91 khud lag jayega. Khaali = WhatsApp Coming soon.</p></div>' +
          '<div class="row row-wrap"><button class="btn btn-primary" id="ownerSaveSocial">💾 Save Social Links</button></div>' +
          '<p class="muted small" id="ownerSocialStatus" role="status"></p>' +
          '<h3 class="section-title">Preview — students ko aisa dikhega</h3>' +
          '<div class="social-row" data-social-row></div></div>'
        : '') +
      '</section>';
    renderSocialLinks();
    function ownerEditing() {
      var a = document.activeElement;
      return !!(a && /^(ownerNoticeTitle|ownerNoticeBody|ownerSocial)/.test(a.id || '')) ||
        $all('#ownerNoticeTitle,#ownerNoticeBody,#ownerSocialYoutube,#ownerSocialTelegram,#ownerSocialWhatsapp')
          .some(function (el) { return el.dataset && el.dataset.dirty === '1'; });
    }
    $all('#ownerNoticeTitle,#ownerNoticeBody,#ownerSocialYoutube,#ownerSocialTelegram,#ownerSocialWhatsapp')
      .forEach(function (el) {
        el.addEventListener('input', function () { el.dataset.dirty = '1'; });
      });
    bindAttemptsRetry(function () { if (location.hash.indexOf('profile') >= 0) renderProfile(user()); });
    if (!attemptsSyncState.loading && !attemptsSyncState.error) {
      syncAttemptsThen(function () {
        if (location.hash.indexOf('profile') >= 0 && !ownerEditing()) renderProfile(user());
      });
    }
    $('#logoutBtn').addEventListener('click', function () {
      attemptsSyncState.loading = false; attemptsSyncState.error = ''; attemptsSyncState.lastSyncAt = 0;
      Store.logout().then(function () { toast('Logged out. See you soon!'); location.hash = '#/login'; });
    });
    var rcBtn = $('#recoveryCodeBtn');
    if (rcBtn) rcBtn.addEventListener('click', function () {
      if (!confirm('Create a new recovery code? Your old code will stop working.')) return;
      Store.regenerateRecoveryCode().then(function (r) {
        renderRecoveryCode(r.recoveryCode, '#/profile');
      }).catch(function (err) { toast(err.message || 'Something went wrong.'); });
    });
    $('#editNameBtn').addEventListener('click', function () {
      var name = prompt('Your name', u.name);
      if (name && name.trim()) Store.updateProfile({ name: name.trim() }).then(function () { navigate(); });
    });
    $('#avatarInput').addEventListener('change', function (e) {
      var file = e.target.files[0]; if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var c = document.createElement('canvas'); c.width = c.height = 160;
          var ctx = c.getContext('2d');
          var s = Math.min(img.width, img.height);
          ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
          Store.updateProfile({ avatar: c.toDataURL('image/jpeg', 0.8) }).then(function () { navigate(); toast('Profile photo updated.'); });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
    if (isOwner()) {
      function loadTraffic() {
        var el = $('#ownerTraffic'); if (!el) return;
        el.textContent = 'Loading traffic…';
        Store.ownerStats().then(function (st) {
          if (!$('#ownerTraffic')) return;
          function num(v) { return v == null ? '—' : v; }
          var liveHtml = st.live == null ? '<p class="muted small">Live count ke liye schema update chahiye (Muse ko bolo).</p>'
            : st.live.length
              ? '<p><strong>🟢 Live now: ' + st.live.length + '</strong></p>' +
                st.live.map(function (x) {
                  return '<div class="rule-row"><span>' + esc(x.name || x.email) + '</span><strong>' +
                    esc(String(x.page || '').replace('#/', '') || 'home') + '</strong></div>';
                }).join('')
              : '<p><strong>🟢 Live now: 0</strong></p>';
          el.innerHTML =
            '<div class="info-grid">' +
            '<div class="info-item"><span>Total Students</span><strong>' + num(st.totalUsers) + '</strong></div>' +
            '<div class="info-item"><span>New Today</span><strong>' + num(st.newToday) + '</strong></div>' +
            '<div class="info-item"><span>Total Logins</span><strong>' + num(st.totalLogins) + '</strong></div>' +
            '<div class="info-item"><span>Logins Today</span><strong>' + num(st.loginsToday) + '</strong></div>' +
            '<div class="info-item"><span>Tests Given</span><strong>' + num(st.totalTests) + '</strong></div>' +
            '<div class="info-item"><span>Tests Today</span><strong>' + num(st.testsToday) + '</strong></div>' +
            '</div>' + liveHtml +
            (function () {
              function dayKey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
              var days = [];
              for (var i = 6; i >= 0; i--) {
                var d = new Date(); d.setDate(d.getDate() - i);
                days.push({ key: dayKey(d), label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), logins: 0, signups: 0, tests: 0 });
              }
              var byKey = {}; days.forEach(function (x) { byKey[x.key] = x; });
              (st.weekLogins || []).forEach(function (x) { var k = dayKey(new Date(x.created_at)); if (byKey[k]) byKey[k].logins++; });
              (st.weekTests || []).forEach(function (x) { var k = dayKey(new Date(x.created_at)); if (byKey[k]) byKey[k].tests++; });
              (st.recentUsers || []).forEach(function (x) { var k = dayKey(new Date(x.created_at)); if (byKey[k]) byKey[k].signups++; });
              var maxV = Math.max(1, Math.max.apply(null, days.map(function (x) { return x.logins + x.tests; })));
              var daily = '<h3 class="section-title" style="margin-top:12px">📅 Daily Traffic (7 days)</h3>' +
                days.map(function (x) {
                  var pct = Math.round((x.logins + x.tests) / maxV * 100);
                  return '<div class="rule-row"><span>' + x.label + '</span><strong>' +
                    x.logins + ' logins · ' + x.signups + ' new · ' + x.tests + ' tests</strong></div>' +
                    '<div class="progress-track" style="margin:2px 0 8px"><div class="progress-fill" style="width:' + pct + '%"></div></div>';
                }).join('');
              var seen = {};
              (st.presenceAll || []).forEach(function (x) { seen[String(x.email || '').toLowerCase()] = x; });
              var students = (st.recentUsers && st.recentUsers.length)
                ? '<h3 class="section-title" style="margin-top:12px">👥 All Students (' + st.recentUsers.length + ')</h3>' +
                  st.recentUsers.map(function (x) {
                    var pr = seen[String(x.email || '').toLowerCase()];
                    var when = pr ? new Date(pr.last_seen).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—';
                    var isLive = pr && (Date.now() - new Date(pr.last_seen).getTime() < 150000);
                    return '<div class="rule-row"><span>' + (isLive ? '🟢 ' : '') + esc(x.name || 'Student') +
                      '<br><span class="muted small">' + esc(x.email) + '</span></span>' +
                      '<strong class="small">Joined ' + new Date(x.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) +
                      '<br>Last seen ' + when + '</strong></div>';
                  }).join('')
                : '';
              return daily + students;
            })() +
            (st.needsSchema ? '<p class="muted small">⚠️ Login/live counting abhi setup ho raha hai — thodi der mein khud theek ho jayega.</p>' : '');
        }).catch(function () {
          var e2 = $('#ownerTraffic'); if (e2) e2.textContent = 'Traffic load nahi hua. Refresh dabao.';
        });
      }
      loadTraffic();
      if (window.__novaTrafficTimer) clearInterval(window.__novaTrafficTimer);
      window.__novaTrafficTimer = every(30000, function () {
        if (!$('#ownerTraffic')) { clearInterval(window.__novaTrafficTimer); return; }
        loadTraffic();
      });
      $('#ownerTrafficRefresh').addEventListener('click', loadTraffic);
      var currentNotice = null;
      function showCurrent(n) {
        currentNotice = n;
        var el = $('#ownerCurrentNotice'); if (!el) return;
        if (n && n.title) {
          el.innerHTML = '<strong>Current notice:</strong> ' + esc(n.title) + ' — ' + esc(n.body || '');
          var nt = $('#ownerNoticeTitle'), nb = $('#ownerNoticeBody');
          if (nt && !nt.value && document.activeElement !== nt) nt.value = n.title;
          if (nb && !nb.value && document.activeElement !== nb) nb.value = n.body || '';
        } else {
          el.textContent = 'No current notice. Post a new notice below.';
        }
      }
      Store.fetchNotice().then(showCurrent).catch(function () { showCurrent(Store.notice()); });
      function saveNotice(withId) {
        var title = $('#ownerNoticeTitle').value.trim(), body = $('#ownerNoticeBody').value.trim();
        if (!title) { toast('Write a notice title.'); return; }
        if (withId && !(currentNotice && currentNotice.id)) { toast('No current notice to edit — post a new notice first.'); return; }
        Store.saveNotice({ id: withId ? currentNotice.id : null, title: title, body: body }).then(function (n) {
          showCurrent(n);
          ['ownerNoticeTitle','ownerNoticeBody'].forEach(function (id) { var el = document.getElementById(id); if (el) el.dataset.dirty = ''; });
          toast(withId ? 'Notice updated — all students will see it.' : 'Notice posted — all students will see it.');
        }).catch(function (err) { toast(err.message || 'Notice could not be saved.'); });
      }
      $('#ownerPostNotice').addEventListener('click', function () { saveNotice(false); });
      $('#ownerEditNotice').addEventListener('click', function () { saveNotice(true); });
      $('#ownerDeleteNotice').addEventListener('click', function () {
        if (!confirm('Delete the current notice for all students?')) return;
        Store.deleteNotice().then(function () {
          showCurrent(null);
          $('#ownerNoticeTitle').value = ''; $('#ownerNoticeBody').value = '';
          toast('Current notice deleted.');
        }).catch(function (err) { toast(err.message || 'Notice could not be deleted.'); });
      });
      var socialFields = {
        youtube: $('#ownerSocialYoutube'),
        telegram: $('#ownerSocialTelegram'),
        whatsapp: $('#ownerSocialWhatsapp')
      };
      var socialInitial = {
        youtube: socialFields.youtube.value,
        telegram: socialFields.telegram.value,
        whatsapp: socialFields.whatsapp.value
      };
      function fillSocialFields(links, force) {
        ['youtube', 'telegram', 'whatsapp'].forEach(function (k) {
          if (!socialFields[k]) return;
          if (force || socialFields[k].value === socialInitial[k]) {
            socialFields[k].value = links[k] || '';
            socialInitial[k] = socialFields[k].value;
          }
        });
      }
      refreshSocialLinks().then(function (links) { fillSocialFields(links, false); });
      $('#ownerSaveSocial').addEventListener('click', function () {
        var btn = $('#ownerSaveSocial'), status = $('#ownerSocialStatus');
        btn.disabled = true;
        Store.saveSocialLinks({
          youtube: socialFields.youtube.value,
          telegram: socialFields.telegram.value,
          whatsapp: socialFields.whatsapp.value
        }).then(function (r) {
          socialLinks = r.links;
          fillSocialFields(r.links, true);
          ['youtube','telegram','whatsapp'].forEach(function (k) { if (socialFields[k]) socialFields[k].dataset.dirty = ''; });
          renderSocialLinks();
          if (r.cloud) {
            status.textContent = '✅ Saved — ab har student ko yehi links milenge.';
            toast('Social links saved — all students will see them.');
          } else {
            status.textContent = '⚠️ ' + r.warning;
            toast('Social links saved on this device only.');
          }
        }).catch(function (err) {
          status.textContent = '⚠️ ' + (err.message || 'Social links could not be saved.');
          toast(err.message || 'Social links could not be saved.');
        }).then(function () { btn.disabled = false; });
      });
    }
  }
  function routeAnalytics() {
    markCoach(3);
    Store.pruneTestDetails();
    var mine = Store.myAttempts().slice().reverse();
    var last20 = Store.myAttempts().slice(-20);
    var best = mine.length ? Math.max.apply(null, mine.map(function (a) { return a.netWpm; })) : 0;
    var avgNet = mine.length ? mine.reduce(function (s, a) { return s + a.netWpm; }, 0) / mine.length : 0;
    var avgAcc = mine.length ? mine.reduce(function (s, a) { return s + a.accuracy; }, 0) / mine.length : 0;
    var weekAgo = Date.now() - 7 * 864e5;
    var thisWeek = mine.filter(function (a) { return a.at > weekAgo; }).length;
    var byExam = {};
    mine.forEach(function (a) { (byExam[a.examId] = byExam[a.examId] || []).push(a.netWpm); });
    app.innerHTML = '<section class="page"><h1 class="page-title">📊 My Results &amp; Analytics</h1>' +
      '<div class="stat-grid">' + statCard('Total Tests', mine.length) + statCard('Avg Net Speed', avgNet.toFixed(1) + ' WPM') +
      statCard('Best Net Speed', best.toFixed(1) + ' WPM') + statCard('Avg Accuracy', avgAcc.toFixed(1) + '%') +
      statCard('Tests This Week', thisWeek) + statCard('Current Streak', Store.streak().count + ' days') + '</div>' +
      '<div class="card card-pad"><h3 class="section-title">Net Speed Trend (last 20 tests)</h3>' +
      graphSvg(last20.map(function (a) { return a.netWpm; }), 'Net WPM') + '</div>' +
      '<div class="card card-pad"><h3 class="section-title">Performance by Exam</h3>' +
      (Object.keys(byExam).length ? Object.keys(byExam).map(function (id) {
        var arr = byExam[id], avg = arr.reduce(function (s, v) { return s + v; }, 0) / arr.length;
        var ex = D.getExam(id);
        return '<div class="rule-row"><span>' + esc(ex ? ex.name : id) + ' (' + arr.length + ' tests)</span><strong>' + avg.toFixed(1) + ' WPM avg</strong></div>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + Math.min(100, avg / 60 * 100) + '%"></div></div>';
      }).join('') : '<p class="muted">No tests yet.</p>') + '</div>' +
      attemptsSyncHtml() + todaysAnalysisHtml(mine) + averagesHtml(mine) +
      '</section>';
    bindAttemptsRetry(function () { if (location.hash.indexOf('analytics') >= 0) routeAnalytics(); });
    if (!attemptsSyncState.loading && !attemptsSyncState.error) {
      syncAttemptsThen(function () { if (location.hash.indexOf('analytics') >= 0) routeAnalytics(); });
    }
  }
  route('analytics', routeAnalytics);
  function roomShareLink(code) {
    return location.origin + location.pathname + '#/live/' + code;
  }
  function rowToRoom(row) {
    return {
      code: row.code, host: row.host_name, examId: row.exam_id,
      durationMin: row.duration_min, passage: row.passage,
      title: String(row.title || '').replace(/ \[auto-share\]$/, ''),
      autoShare: true, rebatePct: row.rebate_pct,
      cascading: row.cascading, backspace: row.backspace || '',
      pageMode: row.page_mode, targetWpm: row.target_wpm,
      targetAccuracy: row.target_accuracy,
      status: row.status || 'waiting', instructions: row.instructions || '',
      startAt: row.start_at ? Date.parse(row.start_at) : 0,
      hostClientId: row.host_client_id || ''
    };
  }
  route('live', function (codeParam) {
    var presetCode = Store.normalizeRoomCode(codeParam || '');
    app.innerHTML = '<section class="page"><h1 class="page-title">🏁 Live Room</h1>' +
      '<p class="page-sub">Race with friends. Choose one option below. ' +
      (Store.supabaseConfigured() ? 'Live rooms run in real time.' : 'Demo mode on this device — real multi-device rooms activate when the developer connects Supabase.') + '</p>' +
      liveSoundRowHtml() +
      '<div class="live-choice">' +
      '<button type="button" class="live-choice-btn active" id="liveJoinTab"><span class="tile-icon">🚪</span><strong>Join Room</strong><span class="muted small">Enter a room code</span></button>' +
      '<button type="button" class="live-choice-btn" id="liveCreateTab"><span class="tile-icon">🏁</span><strong>Create Room</strong><span class="muted small">Set matter &amp; rules</span></button>' +
      '</div>' +
      '<div class="card card-pad" id="joinRoomPanel"><h3 class="section-title">🚪 Join Room</h3>' +
      '<div class="field"><label class="label">Your name</label><input class="input" id="joinName" value="' + esc(userName()) + '"></div>' +
      '<div class="field"><label class="label">Room code</label><input class="input" id="joinCode" placeholder="e.g. NOVA-123456" value="' + esc(presetCode) + '" style="text-transform:uppercase"></div>' +
      '<button class="btn btn-primary btn-block" id="joinRoomBtn">Join Room</button>' +
      '<p class="muted small hidden" id="joinRoomError" role="alert"></p></div>' +
      '<div class="card card-pad hidden" id="createRoomPanel"><h3 class="section-title">🏁 Create Room</h3>' +
      '<div class="field"><label class="label">Your name</label><input class="input" id="roomName" value="' + esc(userName()) + '"></div>' +
      '<div class="field"><label class="label">Exam pattern</label><select class="select" id="roomExam">' +
      D.EXAMS.filter(function (e) { return e.languages.indexOf('en') >= 0; }).map(function (e) {
        return '<option value="' + e.id + '">' + esc(e.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label class="label">Competition matter — choose one</label><select class="select" id="roomMatterSrc">' +
      '<option value="custom">✍️ My Own Matter — write / paste it yourself</option>' +
      '<option value="daily-easy">🗓️ Today\'s Daily Passage — Easy</option>' +
      '<option value="daily-medium" selected>🗓️ Today\'s Daily Passage — Medium</option>' +
      '<option value="daily-hard">🗓️ Today\'s Daily Passage — Hard</option>' +
      '<option value="library">📚 Passage Library (auto matter)</option></select></div>' +
      '<div class="field hidden" id="roomOwnMatter"><label class="label">Matter title</label><input class="input" id="roomTitle" value="Room Competition Matter">' +
      '<label class="label" style="margin-top:12px">Your own passage</label>' +
      '<textarea class="textarea" id="roomPassage" rows="5" placeholder="Paste typing matter for room mates…"></textarea></div>' +
      '<h3 class="section-title">⚙️ Competition Rules — set by the creator</h3>' +
      '<div class="row row-wrap" id="roomPresets">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-preset="bsf">BSF Style</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-preset="crpf">CRPF Strict</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-preset="super">Super Strict</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-preset="friendly">Friendly</button></div>' +
      '<div class="field"><label class="label">Duration</label><select class="select" id="roomDur">' +
      '<option value="1">1 minute</option><option value="2">2 minutes</option><option value="3">3 minutes</option><option value="5">5 minutes</option><option value="10" selected>10 minutes (exam)</option><option value="15">15 minutes</option></select></div>' +
      '<div class="field"><label class="label">Mistake rebate % (free mistakes)</label><select class="select" id="roomRebate">' +
      '<option value="0">0% · Fully Strict</option><option value="3">3% · Tough</option><option value="5" selected>5% · Exam</option><option value="10">10% · Friendly</option></select></div>' +
      '<div class="field"><label class="label">Cascading (CRPF strict counting)</label><select class="select" id="roomCascading">' +
      '<option value="off" selected>OFF — Normal counting (BSF style)</option><option value="on">ON — Cascading Strict (CRPF style)</option></select></div>' +
      '<div class="field"><label class="label">Backspace (host sets for everyone in the room)</label><select class="select" id="roomBackspace">' +
      '<option value="off" selected>OFF — Disabled</option><option value="current">Current word only</option><option value="on">ON — Allowed</option></select></div>' +
      '<div class="field"><label class="label">Typing mode</label><select class="select" id="roomPageMode">' +
      '<option value="page" selected>📄 Page-to-Screen (print matter, type from page)</option><option value="screen">🖥️ Screen-to-Screen (passage on screen)</option></select></div>' +
      '<div class="field"><label class="label">Qualifying target (net WPM)</label><input class="input" id="roomTargetWpm" type="number" min="5" max="120" value="35"></div>' +
      '<div class="field"><label class="label">Qualifying accuracy % (0 = speed only)</label><input class="input" id="roomTargetAcc" type="number" min="0" max="100" value="0"></div>' +
      '<button class="btn btn-primary btn-block" id="createRoomBtn">Create Room</button>' +
      '<div class="hidden" id="createRoomError" role="alert"><p class="muted small" id="createRoomErrorText"></p>' +
      '<div class="row row-wrap"><button type="button" class="btn btn-ghost btn-sm" id="createRetryBtn">🔄 Try Again</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="createDemoBtn">Create demo room on this phone only</button></div>' +
      '<p class="muted small">Demo room sirf is phone par chalega — dost doosre phone se join nahi kar sakenge.</p></div></div></section>';
    function showLivePanel(create) {
      $('#joinRoomPanel').classList.toggle('hidden', create);
      $('#createRoomPanel').classList.toggle('hidden', !create);
      $('#liveJoinTab').classList.toggle('active', !create);
      $('#liveCreateTab').classList.toggle('active', create);
    }
    $('#liveJoinTab').addEventListener('click', function () { showLivePanel(false); });
    $('#liveCreateTab').addEventListener('click', function () { showLivePanel(true); });
    function syncOwnMatter() {
      $('#roomOwnMatter').classList.toggle('hidden', $('#roomMatterSrc').value !== 'custom');
    }
    $('#roomMatterSrc').addEventListener('change', syncOwnMatter);
    syncOwnMatter();
    var PRESETS = {
      bsf: { dur: '10', rebate: '5', cascading: 'off', backspace: 'off', page: 'page', wpm: 35, acc: 0 },
      crpf: { dur: '10', rebate: '5', cascading: 'on', backspace: 'off', page: 'page', wpm: 35, acc: 0 },
      super: { dur: '10', rebate: '3', cascading: 'on', backspace: 'off', page: 'page', wpm: 40, acc: 95 },
      friendly: { dur: '5', rebate: '10', cascading: 'off', backspace: 'on', page: 'screen', wpm: 25, acc: 0 }
    };
    $all('#roomPresets [data-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var pr = PRESETS[b.getAttribute('data-preset')]; if (!pr) return;
        $('#roomDur').value = pr.dur; $('#roomRebate').value = pr.rebate;
        $('#roomCascading').value = pr.cascading; $('#roomBackspace').value = pr.backspace;
        $('#roomPageMode').value = pr.page; $('#roomTargetWpm').value = pr.wpm; $('#roomTargetAcc').value = pr.acc;
        toast('Preset applied: ' + b.textContent);
      });
    });
    var pendingDemoRoom = null;
    $('#createDemoBtn').addEventListener('click', function () {
      if (pendingDemoRoom) waitingRoom(pendingDemoRoom, true, pendingDemoRoom.host, true);
    });
    $('#createRetryBtn').addEventListener('click', function () { $('#createRoomBtn').click(); });
    $('#createRoomBtn').addEventListener('click', function () {
      var exam = D.getExam($('#roomExam').value);
      var code = Store.makeRoomCode();
      var src = $('#roomMatterSrc').value;
      var passage = $('#roomPassage').value.trim();
      var title = $('#roomTitle').value.trim() || 'Room Competition Matter';
      if (src === 'custom' && passage.split(/\s+/).filter(Boolean).length < 20) {
        toast('Apna matter kam se kam 20 words ka likho, ya Daily/Library matter choose karo.'); return;
      }
      if (src.indexOf('daily-') === 0) {
        var lvl = src.slice(6);
        var daily = D.dailyPassages(Store.todayStr(), exam.id)[lvl][0];
        passage = daily.text; title = exam.short + ' Daily ' + lvl + ' — ' + daily.title;
      } else if (src === 'library' || !passage) {
        passage = D.passageBySeed(code + ':' + exam.id, exam.id === 'extra-tough' ? 'extraTough' : 'medium', 380);
        title = exam.short + ' Library Matter';
      }
      var room = { code: code, host: $('#roomName').value.trim() || userName(), examId: exam.id,
        durationMin: +$('#roomDur').value, passage: passage, title: title,
        rebatePct: +$('#roomRebate').value, cascading: $('#roomCascading').value === 'on',
        backspace: $('#roomBackspace').value, pageMode: $('#roomPageMode').value === 'page',
        targetWpm: Math.max(5, +$('#roomTargetWpm').value || 35),
        targetAccuracy: Math.max(0, +$('#roomTargetAcc').value || 0),
        autoShare: true,
        status: 'waiting', instructions: '', startAt: 0, createdAt: Date.now() };
      var btn = $('#createRoomBtn');
      btn.disabled = true; btn.textContent = 'Creating room…';
      $('#createRoomError').classList.add('hidden');
      function roomRow() {
        return {
          code: room.code, host_name: room.host, exam_id: exam.id,
          duration_min: room.durationMin, passage: room.passage,
          title: room.title + ' [auto-share]',
          rebate_pct: room.rebatePct, cascading: room.cascading,
          backspace: room.backspace, page_mode: room.pageMode,
          target_wpm: room.targetWpm, target_accuracy: room.targetAccuracy,
          status: 'waiting', host_client_id: Store.clientId()
        };
      }
      function attempt(triesLeft) {
        Store.createRoom(roomRow()).then(function (res) {
          btn.disabled = false; btn.textContent = 'Create Room';
          if (!res) { waitingRoom(room, true, room.host, true); return; }
          room.degraded = res.degraded;
          waitingRoom(room, true, room.host, false);
        }).catch(function (e) {
          if (e && e.kind === 'duplicate' && triesLeft > 0) {
            room.code = Store.makeRoomCode();
            attempt(triesLeft - 1);
            return;
          }
          btn.disabled = false; btn.textContent = 'Create Room';
          pendingDemoRoom = room;
          $('#createRoomErrorText').textContent = '⚠️ ' + (e && e.message ? e.message : 'Room create nahi ho saka.');
          $('#createRoomError').classList.remove('hidden');
          toast(e && e.message ? e.message : 'Room create nahi ho saka.');
        });
      }
      attempt(8);
    });
    function doJoin() {
      var raw = $('#joinCode').value;
      var code = Store.normalizeRoomCode(raw);
      var errBox = $('#joinRoomError');
      errBox.classList.add('hidden');
      if (!code) {
        errBox.textContent = '⚠️ Sahi room code likho, jaise NOVA-123456 — ya host ke bheje hue link se kholo.';
        errBox.classList.remove('hidden');
        return;
      }
      $('#joinCode').value = code;
      var btn = $('#joinRoomBtn');
      btn.disabled = true; btn.textContent = 'Joining…';
      var myName = $('#joinName').value.trim() || userName();
      Store.joinRoom(code).then(function (row) {
        if (row && Store.supabaseConfigured()) {
          return Store.fetchParticipants(code).then(function (rows) {
            var mineRow = (rows || []).filter(function (x) { return x.client_id === Store.clientId(); })[0];
            if (mineRow && mineRow.name === '__NOVA_EJECTED__') {
              throw new Error('Host ne aap ko is room se eject kar diya hai. Is room mein dobara join nahi ho sakta.');
            }
            var already = !!mineRow;
            if (!already && (rows || []).length >= 100) {
              throw new Error('Ye room full hai (100 students). Host se naya room banane ko kaho.');
            }
            return row;
          });
        }
        return row;
      }).then(function (row) {
        btn.disabled = false; btn.textContent = 'Join Room';
        if (row) {
          waitingRoom(rowToRoom(row), false, myName, false);
        } else {
          waitingRoom({ code: code, host: 'Host', examId: 'bsf-hcm', durationMin: 2,
            passage: D.passageBySeed(code, 'medium', 380), title: 'Demo Room' }, false, myName, true);
        }
      }).catch(function (e) {
        btn.disabled = false; btn.textContent = 'Join Room';
        errBox.textContent = '⚠️ ' + (e && e.message ? e.message : 'Room join nahi ho saka.');
        errBox.classList.remove('hidden');
        toast(e && e.message ? e.message : 'Room join nahi ho saka.');
      });
    }
    $('#joinRoomBtn').addEventListener('click', doJoin);
    $('#joinCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') doJoin(); });
    bindTestAudio(false);
    if (presetCode) doJoin();
    else if (codeParam) toast('Invite link ka code samajh nahi aaya — code haath se likh do.');
  });
  function waitingRoom(room, isHost, myName, demo) {
    clearTimers();
    if (activeRoomCleanup) { try { activeRoomCleanup(); } catch (e) {} activeRoomCleanup = null; }
    var exam = D.getExam(room.examId) || D.getExam('bsf-hcm');
    var me = myName || userName();
    var myClientId = Store.clientId();
    if (!isHost && room.hostClientId && room.hostClientId === myClientId) isHost = true;
    var cloud = !demo && Store.supabaseConfigured();
    var participants = [{ name: room.host, host: true, clientId: isHost ? myClientId : '' }];
    if (!isHost) participants.push({ name: me, host: false, clientId: myClientId });
    var bots = demo ? ['Aamir', 'Priya', 'Rahul', 'Sana'].slice(0, 2 + Math.floor(Math.random() * 3)) : [];
    bots.forEach(function (b) { participants.push({ name: b, bot: true }); });
    var channel = null, pendingMsgs = [];
    function roomSend(msg) { if (channel) channel.send(msg); else if (cloud) pendingMsgs.push(msg); }
    var raceStarted = false, countdownTarget = 0, countdownTimer = null;
    var chatHistory = [];
    var results = []; var progressMap = {}; var lastProgressSent = 0;
    var ejectedIds = {}; var iAmEjected = false; var ejectPoll = null;
    function ejectBtnHtml(p) {
      if (!isHost || p.host || (p.clientId && p.clientId === myClientId)) return '';
      return '<button type="button" class="eject-btn" title="Eject ' + esc(p.name) + '" aria-label="Eject ' + esc(p.name) +
        '" data-eject-name="' + esc(p.name) + '" data-eject-id="' + esc(p.clientId || '') + '">✕</button>';
    }
    function removeParticipant(clientId, name) {
      participants = participants.filter(function (p) {
        return clientId ? p.clientId !== clientId : p.name !== name; });
      results = results.filter(function (r) {
        return clientId ? r.clientId !== clientId : r.name !== name; });
      if (clientId) delete progressMap[clientId];
      renderParticipants();
      if (window.__novaBoardRefresh) window.__novaBoardRefresh();
    }
    function handleEjected() {
      if (isHost || iAmEjected) return;
      iAmEjected = true;
      clearTimers();
      if (ejectPoll) { clearInterval(ejectPoll); ejectPoll = null; }
      if (channel) { try { channel.close(); } catch (e) {} channel = null; }
      app.innerHTML = '<section class="page"><div class="card card-pad center">' +
        '<div style="font-size:44px">🚫</div><h1 class="page-title">Aap ko room se eject kar diya gaya hai</h1>' +
        '<p class="muted">Host ne aap ko is Live Room (' + esc(room.code) + ') se bahar kar diya hai. ' +
        'Is room mein dobara join nahi ho sakta. Agar galti se hua hai to host se naya room banane ko kahen.</p>' +
        '<a class="btn btn-primary" href="#/live">Back to Live Room</a> <a class="btn btn-ghost" href="#/home">Home</a>' +
        '</div></section>';
    }
    function ejectStudent(name, clientId) {
      if (!isHost || (clientId && clientId === myClientId)) return;
      if (!window.confirm(name + ' ko is room se eject kar dein? Woh dobara is room mein join nahi kar sakega.')) return;
      if (clientId) ejectedIds[clientId] = true;
      roomSend({ type: 'eject', from: me, clientId: myClientId, targetClientId: clientId || '', targetName: name });
      if (cloud && clientId) Store.loadSupabase().then(function () { return Store.ejectParticipant(room.code, clientId); });
      removeParticipant(clientId, name);
      addChat('Nova', '🚫 ' + name + ' ko host ne room se eject kar diya hai.', false);
      toast('🚫 ' + name + ' eject ho gaya.');
    }
    function bindEjectButtons(scope) {
      $all('.eject-btn', scope || document).forEach(function (b) {
        b.addEventListener('click', function () {
          ejectStudent(b.getAttribute('data-eject-name'), b.getAttribute('data-eject-id'));
        });
      });
    }
    var CHAT_EMOJIS = ['😀','😂','❤️','👍','🔥','🏆','🎉','👏','💪','😎','🙏','⏱️'];
    function emojiBarHtml() {
      return '<div class="emoji-bar">' + (CHAT_EMOJIS || []).map(function (e) {
        return '<button type="button" class="emoji-btn" data-emoji="' + e + '" aria-label="emoji">' + e + '</button>'; }).join('') + '</div>';
    }
    app.innerHTML = '<section class="page"><h1 class="page-title">🏁 Live Room</h1>' +
      liveSoundRowHtml() +
      '<div class="card card-pad center"><p class="muted">Share this code with your friends</p>' +
      '<div class="room-code">' + esc(room.code) + '</div>' +
      '<div class="row row-wrap center"><button class="btn btn-ghost" id="copyCode">📋 Copy Invite Link</button>' +
      '<a class="btn btn-ghost" target="_blank" rel="noopener" href="https://wa.me/?text=' +
      encodeURIComponent('Join my Nova Typing Live Room! Code: ' + room.code + ' — ' + roomShareLink(room.code)) + '">💬 WhatsApp Invite</a></div>' +
      (demo ? '<p class="muted small">⚠️ Demo room — sirf is phone par hai. Dost doosre phone se join nahi kar sakenge.</p>' : '') +
      (room.degraded ? '<p class="muted small">Note: room ban gaya hai aur dost join kar sakte hain, lekin rules sync ke liye developer ko Supabase mein updated schema.sql Run karna hai.</p>' : '') +
      '<p class="muted small">' + esc(room.title || exam.name) + ' · ' + room.durationMin + ' minutes · Qualify: ' +
      (room.targetWpm || exam.requiredWpmEn) + ' net WPM' + (room.targetAccuracy ? ' + ' + room.targetAccuracy + '% accuracy' : '') +
      ' · Rebate ' + (room.rebatePct != null ? room.rebatePct : 5) + '% · Cascading ' + ((room.cascading != null ? room.cascading : exam.cascading) ? 'ON' : 'OFF') +
      ' · Backspace ' + backspaceLabel(room.backspace || exam.backspace) +
      ' (host sets backspace for everyone in this room) · ' +
      (room.pageMode ? 'Page-to-Screen' : 'Screen-to-Screen') + '</p></div>' +
      '<div class="card card-pad"><h3 class="section-title">Participants (<span id="pCount">' + participants.length + '</span>)</h3><div id="pList"></div></div>' +
      '<div class="card card-pad"><h3 class="section-title">💬 Waiting Room Chat</h3><div class="chat-box" id="chatBox"></div>' +
      '<div class="row"><input class="input" id="chatInput" placeholder="Type a message…"><button class="btn btn-primary" id="chatSend">Send</button></div>' + emojiBarHtml() + '</div>' +
      '<div class="card card-pad"><h3 class="section-title">Instructions</h3><p class="muted" id="instrText">' +
      esc(room.instructions || ('Wait for instructions from the host. Rules: ' + exam.name + ' pattern, backspace ' +
      (room.backspace || exam.backspace) + ', cascading ' + ((room.cascading != null ? room.cascading : exam.cascading) ? 'ON' : 'OFF') +
      ', ' + (room.rebatePct != null ? room.rebatePct : 5) + '% mistakes free.')) + '</p>' +
      (isHost ? '<button class="btn btn-primary btn-block" id="instrSendAll">📋 Send All Set Instructions to Students</button>' +
        '<div class="row"><input class="input" id="instrInput" placeholder="Write instructions for room mates…"><button class="btn btn-ghost" id="instrSend">Send Instructions</button></div>' +
        '<div class="field"><label class="label">✏️ Edit matter before start (creator)</label>' +
        '<textarea class="textarea" id="editMatter" rows="4">' + esc(room.passage) + '</textarea>' +
        '<button class="btn btn-ghost btn-block" id="editMatterBtn">Update Matter for All Mates</button></div>' : '') +
      '<div class="countdown-big center" id="countdown"></div>' +
      (isHost || demo
        ? '<button class="btn btn-primary btn-block" id="startRaceBtn">▶️ Start Race (1-minute countdown)</button>'
        : '<button class="btn btn-primary btn-block" id="startRaceBtn" disabled>⏳ Waiting for host to start…</button>' +
          '<button class="btn btn-ghost btn-block" id="startAnywayBtn">Start my race anyway</button>') +
      '<button class="btn btn-ghost btn-block" id="downloadRoomPdf">⬇️ Download Passage PDF (print before race)</button></div></section>';
    function renderParticipants() {
      if (!$('#pCount') || !$('#pList')) return;
      $('#pCount').textContent = participants.length;
      $('#pList').innerHTML = participants.map(function (p) {
        return '<div class="participant-row"><span class="avatar">' + esc(p.name.charAt(0).toUpperCase()) + '</span> ' + esc(p.name) +
          (p.host ? ' <span class="badge badge-amber">HOST</span>' : '') + (p.bot ? ' <span class="badge badge-blue">demo</span>' : '') +
          '<span class="spacer"></span>' + ejectBtnHtml(p) + '</div>';
      }).join('');
      bindEjectButtons($('#pList'));
    }
    renderParticipants();
    bindTestAudio(false);
    function bindEmojiBar() {
      $all('.emoji-btn').forEach(function (b) { b.addEventListener('click', function () {
        var inp = $('#chatInput'); if (!inp) return;
        inp.value += b.getAttribute('data-emoji'); inp.focus();
      }); });
    }
    function chatHtml(m) {
      if (m.card) return '<div class="chat-instructions"><strong>📋 Test Instructions — set by ' + esc(m.name) + '</strong>' +
        m.text.split('\n').map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('') + '</div>';
      return '<div class="chat-msg' + (m.mine ? ' me' : '') + '"><strong>' + esc(m.name) + ':</strong> ' + esc(m.text) + '</div>';
    }
    function addChat(name, text, mine, card) {
      var m = { name: name, text: text, mine: !!mine, card: !!card };
      chatHistory.push(m);
      var box = $('#chatBox'); if (!box) return;
      box.insertAdjacentHTML('beforeend', chatHtml(m));
      requestAnimationFrame(function () { box.scrollTop = box.scrollHeight; });
    }
    function structuredInstructions() {
      return ['Exam pattern: ' + exam.name, 'Matter: ' + (room.title || exam.name),
        'Duration: ' + room.durationMin + ' minutes',
        'Qualify: ' + (room.targetWpm || exam.requiredWpmEn) + ' net WPM' + (room.targetAccuracy ? ' + ' + room.targetAccuracy + '% accuracy' : ''),
        'Mistake rebate: ' + (room.rebatePct != null ? room.rebatePct : 5) + '% free',
        'Cascading: ' + ((room.cascading != null ? room.cascading : exam.cascading) ? 'ON (strict)' : 'OFF (normal)'),
        'Backspace: ' + backspaceLabel(room.backspace || exam.backspace) + ' (creator set for everyone)',
        'Typing mode: ' + (room.pageMode ? 'Page-to-Screen' : 'Screen-to-Screen (S2S)'),
        'Highlight / Scroll: candidate apni marzi se ON/OFF kar sakta hai',
        'Race starts on GO — best of luck!'].join('\n');
    }
    addChat('Nova', 'Welcome to room ' + room.code + '! Race starts when the host begins the countdown.', false);
    bots.forEach(function (b, i) { after(1200 + i * 1600, function () { addChat(b, ['Assalamu alaikum, ready!', 'Best of luck everyone!', 'Let us race!'][i % 3], false); }); });
    function mergeParticipants(rows) {
      (rows || []).forEach(function (r) {
        if (r.name === '__NOVA_EJECTED__') {
          if (r.client_id === myClientId) { handleEjected(); return; }
          if (!ejectedIds[r.client_id]) {
            ejectedIds[r.client_id] = true;
            removeParticipant(r.client_id, '');
          }
          return;
        }
        var found = participants.some(function (p) {
          return (r.client_id && p.clientId === r.client_id) ||
            (!p.clientId && p.name === r.name && !!p.host === !!r.is_host);
        });
        if (!found) participants.push({ name: r.name, host: !!r.is_host, clientId: r.client_id || '' });
        if (r.finished_at && r.net_wpm != null) {
          collectResult({ clientId: r.client_id, name: r.name, netWpm: +r.net_wpm,
            grossWpm: +r.gross_wpm, accuracy: +r.accuracy, qualified: !!r.qualified });
        }
      });
      renderParticipants();
    }
    function applyRoomState(row) {
      if (!row || raceStarted) return;
      var fresh = rowToRoom(row);
      if (!isHost && fresh.passage && fresh.passage !== room.passage) {
        room.passage = fresh.passage;
        addChat('Nova', '🔔 Host ne matter update kar diya hai — naya matter hi race mein aayega.', false);
      }
      if (fresh.instructions && fresh.instructions !== room.instructions) {
        room.instructions = fresh.instructions;
        var el = $('#instrText'); if (el) el.textContent = fresh.instructions;
        if (!isHost) addChat(room.host, fresh.instructions, false, true);
      }
      if (!isHost && fresh.status === 'racing' && fresh.startAt) beginCountdown(fresh.startAt);
    }
    if (cloud) {
      Store.loadSupabase().then(function () {
        channel = Store.roomChannel(room.code, function (msg) {
          if (msg.type === 'chat' && msg.clientId !== myClientId) addChat(msg.from, msg.text, false);
          if (msg.type === 'join' && msg.clientId !== myClientId) {
            mergeParticipants([{ client_id: msg.clientId, name: msg.from, is_host: !!msg.isHost }]);
            addChat('Nova', msg.from + ' room mein aa gaya hai.', false);
          }
          if (msg.type === 'instructions' && msg.clientId !== myClientId) {
            room.instructions = msg.text;
            var el = $('#instrText'); if (el) el.textContent = msg.text;
            addChat(msg.from || room.host, msg.text, false, true);
          }
          if (msg.type === 'matter' && !isHost && msg.passage) {
            room.passage = msg.passage;
            addChat(msg.from || room.host, '🔔 Matter updated — please download/print the new matter before the start.', false);
          }
          if (msg.type === 'eject') {
            if (msg.targetClientId && msg.targetClientId === myClientId) { handleEjected(); return; }
            if (msg.targetClientId) ejectedIds[msg.targetClientId] = true;
            removeParticipant(msg.targetClientId, msg.targetName);
            addChat('Nova', '🚫 ' + (msg.targetName || 'Ek student') + ' ko host ne room se eject kar diya hai.', false);
          }
          if (msg.type === 'start' && !isHost) beginCountdown(msg.at);
          if (msg.type === 'result') { collectResult(msg); if (window.__novaBoardRefresh) window.__novaBoardRefresh(); }
          if (msg.type === 'progress' && msg.clientId !== myClientId) {
            if (progressMap[msg.clientId] && progressMap[msg.clientId].pct === msg.pct) return;
            progressMap[msg.clientId] = { name: msg.from, pct: msg.pct };
            renderRaceOpponents();
          }
        });
        activeRoomCleanup = function () {
          if (channel) channel.close(); channel = null;
          if (ejectPoll) { clearInterval(ejectPoll); ejectPoll = null; }
        };
        pendingMsgs.splice(0).forEach(function (m) { if (channel) channel.send(m); });
        if (channel) channel.send({ type: 'join', from: me, clientId: myClientId, isHost: isHost });
        Store.upsertParticipant(room.code, { clientId: myClientId, name: me, isHost: isHost })
          .then(function () { return Store.fetchParticipants(room.code); })
          .then(mergeParticipants);
        ejectPoll = setInterval(function () {
          Store.fetchParticipants(room.code).then(mergeParticipants).catch(function () {});
        }, 4000);
        every(4000, function () {
          if (raceStarted) return;
          Store.fetchParticipants(room.code).then(mergeParticipants);
          Store.fetchRoom(room.code).then(applyRoomState).catch(function () {});
        });
        if (!isHost && room.status === 'racing' && room.startAt) beginCountdown(room.startAt);
      });
    }
    $('#copyCode').addEventListener('click', function () {
      var text = 'Join my Nova Typing Live Room! Code: ' + room.code + ' — ' + roomShareLink(room.code);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
          .then(function () { toast('Invite link copied.'); })
          .catch(function () { toast(text); });
      } else toast(text);
    });
    function sendChat() {
      var v = $('#chatInput').value.trim(); if (!v) return;
      $('#chatInput').value = '';
      addChat(me, v, true);
      roomSend({ type: 'chat', from: me, clientId: myClientId, text: v });
    }
    $('#chatSend').addEventListener('click', sendChat); bindEmojiBar();
    $('#chatInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') sendChat(); });
    function sendInstructions() {
      var v = $('#instrInput').value.trim() || structuredInstructions();
      $('#instrInput').value = '';
      room.instructions = v;
      $('#instrText').textContent = v;
      addChat(room.host, v, true, true);
      roomSend({ type: 'instructions', from: room.host, clientId: myClientId, text: v });
      if (cloud) Store.loadSupabase().then(function () { return Store.updateRoom(room.code, { instructions: v }); })
        .then(function (ok) { toast(ok ? '📋 Instructions sent to all students.' : '⚠️ Instructions chat mein bhej di hain, save nahi ho sakin — dobara bhejo.'); })
        .catch(function () { toast('⚠️ Instructions save nahi ho sakin — dobara bhejo.'); });
      else toast('📋 Instructions sent.');
    }
    var instrSend = $('#instrSend');
    if (instrSend) instrSend.addEventListener('click', sendInstructions);
    var instrSendAll = $('#instrSendAll');
    if (instrSendAll) instrSendAll.addEventListener('click', function () { $('#instrInput').value = ''; sendInstructions(); });
    var instrInput = $('#instrInput');
    if (instrInput) instrInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') sendInstructions(); });
    var editBtn = $('#editMatterBtn');
    if (editBtn) editBtn.addEventListener('click', function () {
      var v = $('#editMatter').value.trim();
      if (v.split(/\s+/).filter(Boolean).length < 20) { toast('Matter kam se kam 20 words ka hona chahiye.'); return; }
      room.passage = v;
      addChat(room.host, '🔔 Matter updated — please download/print the new matter before the start.', true);
      roomSend({ type: 'matter', from: room.host, passage: v });
      if (cloud) Store.loadSupabase().then(function () { Store.updateRoom(room.code, { passage: v }); });
      toast('Matter updated for all mates.');
    });
    $('#downloadRoomPdf').addEventListener('click', function (e) {
      downloadPassagePdf('Live Room ' + room.code + ' Passage', exam.name + ' · ' + room.durationMin + ' minutes', room.passage, {
        passageId: 1, title: 'Live Room ' + room.code + ' Passage [LIVE-' + room.code + ']',
        date: pdfDate(), examLabel: exam.short, language: 'en', difficulty: 'Live Room'
      }, e.currentTarget);
    });
    function renderRaceOpponents() {
      var strip = $('#raceOpponents'); if (!strip) return;
      var keys = Object.keys(progressMap);
      if (!keys.length) {
        strip.innerHTML = isHost ? participants.filter(function (p) { return !p.host; }).map(function (p) {
          return '<span class="race-opp">' + esc(p.name) + ejectBtnHtml(p) + '</span>'; }).join(' ') : '';
      } else {
        strip.innerHTML = keys.map(function (k) {
          return '<span class="race-opp">' + esc(progressMap[k].name) + ' ' + progressMap[k].pct + '%' +
            ejectBtnHtml({ name: progressMap[k].name, clientId: k }) + '</span>'; }).join('  ·  ');
      }
      bindEjectButtons(strip);
    }
    function collectResult(msg) {
      var key = msg.clientId || msg.name;
      if (!results.some(function (x) { return (x.clientId || x.name) === key; })) results.push(msg);
    }
    function beginCountdown(startAt) {
      if (raceStarted) return;
      countdownTarget = startAt;
      var btn = $('#startRaceBtn');
      if (btn) { btn.disabled = true; btn.textContent = 'Race starting…'; }
      var anyway = $('#startAnywayBtn');
      if (anyway) anyway.classList.add('hidden');
      if (countdownTimer) return;
      countdownTimer = every(250, function () {
        var remain = Math.ceil((countdownTarget - Date.now()) / 1000);
        var cd = $('#countdown');
        if (cd) cd.textContent = remain > 0 ? '⏱️ Starting in ' + fmtTime(remain) : '🏁 GO!';
        if (remain <= 0) startRace();
      });
    }
    function hostStart(at) {
      room.status = 'racing'; room.startAt = at;
      roomSend({ type: 'start', at: at });
      if (cloud) Store.loadSupabase().then(function () { Store.updateRoom(room.code, { status: 'racing', start_at: new Date(at).toISOString() }); });
      beginCountdown(at);
    }
    var startBtn = $('#startRaceBtn');
    if (startBtn && (isHost || demo)) startBtn.addEventListener('click', function () {
      hostStart(Date.now() + 60000);
      var cd = $('#countdown');
      var skip = document.createElement('button');
      skip.className = 'btn btn-ghost'; skip.textContent = 'Start now (skip countdown)';
      skip.addEventListener('click', function () { hostStart(Date.now() + 1500); skip.remove(); });
      cd.after(skip);
    });
    var anywayBtn = $('#startAnywayBtn');
    if (anywayBtn) anywayBtn.addEventListener('click', function () { beginCountdown(Date.now() + 1500); });
    function chatCtx() {
      return { history: chatHistory, me: me, chatHtml: chatHtml, addChat: addChat, emojiBarHtml: emojiBarHtml, bindEmojiBar: bindEmojiBar,
        isHost: isHost, autoShare: room.autoShare !== false,
        ejectBtnHtml: ejectBtnHtml, bindEjectButtons: bindEjectButtons,
        send: function (v) { addChat(me, v, true); roomSend({ type: 'chat', from: me, clientId: myClientId, text: v }); } };
    }
    function startRace() {
      if (raceStarted) return;
      raceStarted = true;
      clearTimers();
      var r = rulesFor(exam, 'en');
      var elapsedSec = countdownTarget ? Math.max(0, (Date.now() - countdownTarget) / 1000) : 0;
      var remainSec = room.durationMin * 60 - elapsedSec;
      if (cloud && remainSec <= 5) {
        toast('Race ka time khatam ho gaya hai — results dekh lo.');
        Store.fetchParticipants(room.code).then(function (rows) {
          (rows || []).forEach(function (row) {
            if (row.finished_at && row.net_wpm != null) collectResult({ clientId: row.client_id, name: row.name,
              netWpm: +row.net_wpm, grossWpm: +row.gross_wpm, accuracy: +row.accuracy, qualified: !!row.qualified });
          });
          renderLeaderboard(room, exam, results, lastResult || { result: { netWpm: 0, grossWpm: 0, accuracy: 0, qualified: false }, cfg: { exam: exam, title: room.title }, rules: r, attempt: {}, typed: '' }, cloud, collectResult, participants, myClientId, chatCtx());
        });
        return;
      }
      r.durationMin = Math.max(remainSec, 30) / 60;
      if (room.rebatePct != null) r.freeErrorPct = room.rebatePct;
      if (room.cascading != null) r.cascading = !!room.cascading;
      if (room.backspace) r.backspace = room.backspace;
      if (room.targetWpm) r.requiredWpm = room.targetWpm;
      r.backspaceDefault = exam.backspace || 'off';
      runTest({ title: 'Live Room ' + room.code + ' — ' + (room.title || exam.name), exam: exam, text: room.passage, lang: 'en' }, r, room.pageMode ? 'page' : 'screen', {
        race: true, backspaceLocked: true, fixedStartAt: Date.now(),
        onProgress: function (typed) {
          var now = Date.now();
          if (!channel || now - lastProgressSent < 2000) return;
          lastProgressSent = now;
          var words = typed.trim() ? typed.trim().split(/\s+/).length : 0;
          var total = Math.max(1, room.passage.trim().split(/\s+/).length);
          channel.send({ type: 'progress', from: me, clientId: myClientId,
            pct: Math.min(100, Math.round(words / total * 100)) });
        },
        onQuit: function () { location.hash = '#/live'; },
        onDone: function (data) {
          var mine = { clientId: myClientId, name: me, netWpm: data.result.netWpm, grossWpm: data.result.grossWpm, accuracy: data.result.accuracy,
            qualified: data.result.qualified && (!room.targetAccuracy || data.result.accuracy >= room.targetAccuracy) };
          collectResult(mine);
          roomSend(Object.assign({ type: 'result' }, mine));
          if (cloud) Store.saveRoomResult(room.code, { clientId: myClientId, name: me, isHost: isHost }, mine);
          bots.forEach(function (b) {
            var bw = 28 + Math.random() * 26;
            collectResult({ name: b, netWpm: +bw.toFixed(2), grossWpm: +(bw + 2 + Math.random() * 3).toFixed(2), accuracy: +(88 + Math.random() * 11).toFixed(2), qualified: bw >= exam.requiredWpmEn });
          });
          renderLeaderboard(room, exam, results, data, cloud, collectResult, participants, myClientId, chatCtx());
        }
      });
      renderRaceOpponents();
    }
  }
  function renderLeaderboard(room, exam, results, myData, cloud, collectResult, allStudents, myClientId, chat) {
    clearTimers();
    var medals = ['🥇', '🥈', '🥉'];
    var rankBadges = ['🥇 Rank 1 · Gold', '🥈 Rank 2 · Silver', '🥉 Rank 3 · Bronze'];
    var pendingStudents = (allStudents || []).map(function (x) {
      return { name: x.name, clientId: x.clientId || '' };
    });
    function sortedResults() {
      return results.slice().sort(function (a, b) {
        return (+b.netWpm || 0) - (+a.netWpm || 0) || (+b.accuracy || 0) - (+a.accuracy || 0);
      });
    }
    app.innerHTML = '<section class="page"><h1 class="page-title center">🏆 Live Room Results</h1>' +
      '<p class="page-sub center">' + esc(room.code) + ' · ' + esc(exam.name) + ' · Final rank by Net WPM and accuracy</p>' +
      liveSoundRowHtml() +
      '<div id="leaderboardBody"></div>' +
      ((chat && (chat.isHost || isOwner())) ?
        '<div class="card card-pad center" id="shareBoardCard"><h3 class="section-title">📢 Share Leaderboard</h3>' +
        '<p class="muted small" id="shareBoardStatus">' +
        (chat.autoShare ? 'Timer zero hote hi final leaderboard Telegram channel par automatic post ho jayega — kuch dabane ki zaroorat nahi.'
          : '') + '</p>' +
        '<div class="row row-wrap center"><button class="btn btn-primary" id="shareBoardBtn">📤 Share Leaderboard</button>' +
        '<button class="btn btn-ghost" id="copyBoardBtn">📋 Copy Text</button>' +
        '<button class="btn btn-ghost" id="dlBoardBtn">🖼️ Download Image</button></div></div>' : '') +
      (cloud ? '<p class="muted small center" id="leaderboardNote">Doston ke results aate hi yahan khud update ho jayenge.</p>' : '') +
      '<div class="row row-wrap center"><button class="btn btn-primary" id="myDetailBtn">My Detailed Result</button>' +
      '<button class="btn btn-ghost" id="roomPdfBtn">⬇️ Full Result PDF</button>' +
      '<a class="btn btn-ghost" href="#/live">Back to Live Room</a><a class="btn btn-ghost" href="#/home">Home</a></div>' +
      (chat ? '<div class="card card-pad"><h3 class="section-title">💬 Live Room Chat — results ke baad bhi jaari</h3>' +
        '<div class="chat-box" id="chatBox">' + chat.history.map(chat.chatHtml).join('') + '</div>' +
        '<div class="row"><input class="input" id="chatInput" placeholder="Type a message…"><button class="btn btn-primary" id="chatSend">Send</button></div>' + chat.emojiBarHtml() + '</div>' : '') +
      '</section>';
    bindTestAudio(false);
    if (chat) {
      var cbox = $('#chatBox'); if (cbox) cbox.scrollTop = cbox.scrollHeight;
      var sendResultChat = function () {
        var v = $('#chatInput').value.trim(); if (!v) return;
        $('#chatInput').value = ''; chat.send(v);
      };
      $('#chatSend').addEventListener('click', sendResultChat); chat.bindEmojiBar();
      $('#chatInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') sendResultChat(); });
      chat.addChat('Nova', '🏆 Results aa gaye hain — chat yahin se jaari hai, badhai do sab ko!', false);
    }
    var shareBlob = null, shareText = '', shareSig = '', finalToasted = false;
    function boardText(sorted, pendingCount) {
      var lines = ['🏆 Nova Typing Live Room Leaderboard', exam.name + ' · ' + new Date().toLocaleDateString('en-IN'), ''];
      sorted.forEach(function (p, i) {
        lines.push((medals[i] || ('#' + (i + 1))) + ' Rank ' + (i + 1) + ' — ' + p.name + ' · Net ' +
          (+p.netWpm || 0).toFixed(2) + ' WPM · Gross ' + (+p.grossWpm || 0).toFixed(2) + ' · ' +
          (+p.accuracy || 0).toFixed(1) + '% · ' + (p.qualified ? 'Qualified ✅' : 'Not Qualified'));
      });
      if (pendingCount) lines.push('', '⏳ ' + pendingCount + ' student(s) ka result pending hai.');
      lines.push('', '👉 Free practice: ' + (CFG.siteUrl || 'https://nova-typing.vercel.app'),
        '📢 Join us: https://t.me/novatypingtelegramchannel');
      return lines.join('\n');
    }
    function refreshShareReady(sorted, pendingCount) {
      var btn = $('#shareBoardBtn'); if (!btn) return;
      shareText = boardText(sorted, pendingCount);
      var sig = shareText;
      var status = $('#shareBoardStatus');
      if (status) status.textContent = !sorted.length ? 'Results aate hi leaderboard share-ready ho jayega.'
        : pendingCount ? ('Leaderboard ready hai (' + sorted.length + ' results) — ' + pendingCount + ' pending, final hote hi auto-update hoga.' +
            ' Timer zero par final Telegram par automatic post hoga.')
        : ('✅ Final leaderboard ready hai — Rank 1, 2, 3 ke saath poora board.' +
            ' Telegram channel par automatic post ho jayega.');
      btn.textContent = pendingCount ? '📤 Share Leaderboard (' + sorted.length + ' results)' : '📤 Share Final Leaderboard';
      if (!pendingCount && sorted.length && !finalToasted) {
        finalToasted = true;
        toast('🏆 Final leaderboard ready — Telegram par automatic post ho jayega.');
      }
      if (sig === shareSig || !sorted.length) return;
      shareSig = sig; shareBlob = null;
      ensurePdf().then(function (Pdf) {
        return Pdf.leaderboardImage(sorted, { exam: exam.name, date: new Date().toLocaleDateString('en-IN') });
      }).then(function (b) { if (shareSig === sig) shareBlob = b; }).catch(function () {});
    }
    function copyBoardText() {
      function done() { toast('Leaderboard text copied — group mein paste kar do.'); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareText).then(done).catch(function () { copyShareLink(shareText); });
      } else copyShareLink(shareText);
    }
    function downloadBoardImage() {
      if (!shareBlob) { toast('Image ban rahi hai — ek second baad dobara dabao.'); return; }
      var u = URL.createObjectURL(shareBlob), a = document.createElement('a');
      a.href = u; a.download = 'Nova-Live-Room-' + room.code + '-Leaderboard.png';
      document.body.appendChild(a); a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 60000);
      toast('🖼️ Leaderboard image downloaded.');
    }
    var shareBoardBtn = $('#shareBoardBtn');
    if (shareBoardBtn) {
      preloadPdf();
      shareBoardBtn.addEventListener('click', function () {
        var file = shareBlob ? new File([shareBlob], 'Nova-Live-Room-' + room.code + '-Leaderboard.png', { type: 'image/png' }) : null;
        if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ title: 'Nova Typing Live Room Leaderboard', text: shareText, files: [file] })
            .catch(function (err) { if (!err || err.name !== 'AbortError') { downloadBoardImage(); copyBoardText(); } });
        } else if (navigator.share) {
          navigator.share({ title: 'Nova Typing Live Room Leaderboard', text: shareText })
            .catch(function (err) { if (!err || err.name !== 'AbortError') copyBoardText(); });
        } else { downloadBoardImage(); copyBoardText(); }
      });
      $('#copyBoardBtn').addEventListener('click', copyBoardText);
      $('#dlBoardBtn').addEventListener('click', downloadBoardImage);
    }
    function renderBoard() {
      var sorted = sortedResults();
      var body = $('#leaderboardBody'); if (!body) return;
      var doneNames = {}, doneIds = {};
      sorted.forEach(function (p) {
        doneNames[p.name] = true;
        if (p.clientId) doneIds[p.clientId] = true;
      });
      var pending = pendingStudents.filter(function (x) {
        return x.clientId ? !doneIds[x.clientId] : !doneNames[x.name];
      }).map(function (x) { return x.name; });
      body.innerHTML = '<div class="podium">' + sorted.slice(0, 3).map(function (p, i) {
        return '<div class="podium-place p' + (i + 1) + '"><div style="font-size:34px">' + medals[i] + '</div>' +
          '<span class="rank-badge rb' + (i + 1) + '">' + rankBadges[i] + '</span>' +
          '<strong>' + esc(p.name) + (p.clientId && p.clientId === myClientId ? ' (You)' : '') + '</strong><div>' + (+p.netWpm || 0).toFixed(2) + ' WPM</div><div class="muted small">' + (+p.accuracy || 0).toFixed(1) + '% accuracy</div></div>';
      }).join('') + '</div>' +
      '<div class="card card-pad"><h3 class="section-title">🏆 All Students — Final Rank</h3>' + sorted.map(function (p, i) {
        return '<div class="leader-row' + (p.clientId && p.clientId === myClientId ? ' leader-me' : '') + '">' +
          (i < 3 ? '<span class="rank-badge rb' + (i + 1) + '">' + rankBadges[i] + '</span>' : '<span>#' + (i + 1) + '</span>') +
          '<strong>' + esc(p.name) + (p.clientId && p.clientId === myClientId ? ' (You)' : '') + '</strong><span class="spacer"></span>' +
          '<span>Net ' + (+p.netWpm || 0).toFixed(2) + ' · Gross ' + (+p.grossWpm || 0).toFixed(2) + ' WPM · ' + (+p.accuracy || 0).toFixed(1) + '%</span>' +
          '<span class="badge ' + (p.qualified ? 'badge-green' : 'badge-red') + '">' + (p.qualified ? 'Qualified' : 'Not Qualified') + '</span>' +
          (chat && chat.ejectBtnHtml ? chat.ejectBtnHtml({ name: p.name, clientId: p.clientId || '' }) : '') + '</div>';
      }).join('') +
      (pending.length ? '<p class="muted small">⏳ Still typing / result pending: ' + pending.map(esc).join(', ') + '</p>' : '') +
      '</div>';
      if (chat && chat.bindEjectButtons) chat.bindEjectButtons(body);
      refreshShareReady(sorted, pending.length);
    }
    renderBoard();
    window.__novaBoardRefresh = renderBoard;
    if (cloud && collectResult) {
      var polls = 0;
      every(5000, function () {
        if (++polls > 240) { clearTimers(); return; }
        Store.fetchParticipants(room.code).then(function (rows) {
          pendingStudents = (rows || []).filter(function (r) { return r.name !== '__NOVA_EJECTED__'; })
            .map(function (r) { return { name: r.name, clientId: r.client_id || '' }; });
          var before = results.length;
          (rows || []).forEach(function (r) {
            if (r.finished_at && r.net_wpm != null) {
              collectResult({ clientId: r.client_id, name: r.name, netWpm: +r.net_wpm,
                grossWpm: +r.gross_wpm, accuracy: +r.accuracy, qualified: !!r.qualified });
            }
          });
          renderBoard();
        });
      });
    }
    $('#myDetailBtn').addEventListener('click', function () { renderResult(myData); });
    $('#roomPdfBtn').addEventListener('click', function (e) {
      var sorted = sortedResults();
      downloadPdf('Live-Room-' + room.code + '-Results.pdf', [{
        kind: 'detail', title: 'Live Room Full Results - ' + exam.name,
        subtitle: room.code + ' | ' + new Date().toLocaleDateString('en-IN'),
        body: sorted.map(function (p, i) {
          return (i + 1) + '. ' + p.name + ' — Net ' + (+p.netWpm || 0).toFixed(2) + ' WPM, Gross ' + (+p.grossWpm || 0).toFixed(2) + ' WPM, Accuracy ' + (+p.accuracy || 0).toFixed(2) + '%, ' + (p.qualified ? 'Qualified' : 'Not Qualified');
        }).join('\n')
      }], e.currentTarget);
    });
  }
  var stenoLoading = null;
  function ensureSteno() {
    if (window.NovaSteno) return Promise.resolve(window.NovaSteno);
    if (!stenoLoading) stenoLoading = new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      var ver = (window.NOVA_CONFIG && window.NOVA_CONFIG.version) || '';
      sc.src = 'js/steno.js' + (ver ? '?v=' + ver : ''); sc.async = true;
      var timer = setTimeout(function () { stenoLoading = null; reject(new Error('steno load timeout')); }, 15000);
      sc.onload = function () {
        clearTimeout(timer);
        if (window.NovaSteno) resolve(window.NovaSteno);
        else { stenoLoading = null; reject(new Error('steno load failed')); }
      };
      sc.onerror = function () { clearTimeout(timer); stenoLoading = null; reject(new Error('steno load failed')); };
      document.head.appendChild(sc);
    });
    return stenoLoading;
  }
  route('steno', function () {
    app.innerHTML = '<section class="page"><h1 class="page-title">🎧 Steno Studio — AI Dictator</h1>' +
      '<p class="page-sub">Loading dictator…</p></section>';
    ensureSteno().then(function (ST) { renderSteno(ST); }).catch(function () {
      app.innerHTML = '<section class="page"><h1 class="page-title">🎧 Steno Studio</h1>' +
        '<div class="card card-pad"><p>Dictator load nahi ho saka — internet check karke dobara try karein.</p>' +
        '<button class="btn btn-primary" onclick="location.reload()">↻ Dobara Try Karo</button></div></section>';
    });
    function renderSteno(ST) {
      var prefs = Store.LS.get('stenoPrefs', {});
      var speed = prefs.speed || 100;
      var gender = prefs.gender || 'female';
      var mode = prefs.mode || 'continuous';
      var pitch = prefs.pitch || 1;
      var fine = prefs.fine || 1;
      var pauseSec = prefs.pauseSec != null ? prefs.pauseSec : 1.2;
      var voices = [];
      var phrases = [], phraseIdx = 0, playing = false, paused = false;
      var dictStartedAt = 0, transcribeTimer = null, transcribeLeft = 0;
      var history = Store.LS.get('stenoHistory', []);
      var matter = { source: 'set', daily: null, uploaded: null };
      var todayStr = Store.todayStr();
      function savePrefs() {
        Store.LS.set('stenoPrefs', { speed: speed, gender: gender, mode: mode, pitch: pitch, fine: fine, pauseSec: pauseSec, voiceName: selectedVoiceName() });
      }
      function dictation() {
        var custom = ($('#customText') && $('#customText').value.trim()) || '';
        if (matter.source === 'daily' && matter.daily) return matter.daily;
        if (matter.source === 'upload' && matter.uploaded) {
          return { id: 'upload', title: matter.uploaded.title, lang: ST.detectLang(custom || matter.uploaded.text), text: custom || matter.uploaded.text, speedWpm: speed };
        }
        if (custom) return { id: 'custom', title: 'My Own Dictation', lang: ST.detectLang(custom), text: custom, speedWpm: speed };
        return D.STENO_DICTATIONS[+($('#dictSel').value || 0)];
      }
      function selectedVoiceName() {
        var sel = $('#voiceSel');
        return sel && sel.value ? sel.value : '';
      }
      function currentVoice() {
        var d = dictation();
        var name = selectedVoiceName();
        var byName = voices.filter(function (v) { return v.name === name; })[0];
        if (byName) return byName;
        return ST.pickVoice(voices, d.lang, gender).voice;
      }
      function voiceOptionsHtml() {
        var d = dictation();
        var groups = ST.groupVoices(voices, d.lang);
        function opts(list) {
          return list.map(function (v) {
            return '<option value="' + esc(v.name) + '">' + esc(v.name) + ' (' + esc(v.lang) + ')' +
              (/natural|neural/i.test(v.name) ? ' ⭐ Natural' : '') + '</option>';
          }).join('');
        }
        if (!voices.length) return '<option value="">No voice found on this device</option>';
        return (groups.female.length ? '<optgroup label="👩 Female voices">' + opts(groups.female) + '</optgroup>' : '') +
          (groups.male.length ? '<optgroup label="👨 Male voices">' + opts(groups.male) + '</optgroup>' : '') +
          (groups.other.length ? '<optgroup label="🎙️ Other voices">' + opts(groups.other) + '</optgroup>' : '');
      }
      function loadVoices() {
        voices = window.speechSynthesis ? speechSynthesis.getVoices() : [];
        var sel = $('#voiceSel');
        if (!sel) return;
        sel.innerHTML = voiceOptionsHtml();
        var d = dictation();
        var saved = prefs.voiceName;
        var pick = ST.pickVoice(voices, d.lang, gender);
        var chosen = voices.filter(function (v) { return v.name === saved; })[0] || pick.voice;
        if (chosen) sel.value = chosen.name;
        var note = $('#voiceNote');
        if (note) {
          note.textContent = !voices.length
            ? 'Is device par speech voice nahi mili. Chrome browser mein sabse achi natural voices milti hain.'
            : (pick.fallback && gender !== 'auto'
              ? 'Is device par ' + gender + ' voice nahi mili — best available voice chuni gayi hai. Chrome mein zyada natural voices milti hain.'
              : 'Best natural voice auto-selected hai. Voice quality device/browser par depend karti hai — Chrome par sabse insaan-jaisi voices milti hain.');
        }
      }
      function historyHtml() {
        if (!history.length) return '<p class="muted small">Abhi koi steno result save nahi hai. Pehli dictation ke baad yahan history dikhegi.</p>';
        return history.slice(0, 8).map(function (h, hi) {
          var hd = new Date(h.at);
          return matterRow('TEST', hi + 1, h.title,
            hd.toLocaleDateString('en-IN') + ' · ' + h.wpm + ' WPM · Accuracy ' + h.accuracy + '% · Omissions ' + h.omissions,
            'STENO-' + hd.getFullYear() + pad2(hd.getMonth() + 1) + pad2(hd.getDate()) + '-' + (hi + 1), '');
        }).join('');
      }
      app.innerHTML = '<section class="page"><h1 class="page-title">🎧 Steno Studio — AI Dictator</h1>' +
        '<p class="page-sub">Insaan-jaisi natural voice mein dictation suno, shorthand likho, phir transcription type karke accuracy check karo.</p>' +
        ST.dailyCardHtml(ST.dailyPlan(todayStr), ST.recentDailyPlans(todayStr, 7), esc) +
        '<div class="card card-pad"><h3 class="section-title">🏆 Exam Presets</h3><div class="row row-wrap" id="presetChips">' +
        ST.PRESETS.map(function (p) {
          return '<button class="chip" data-preset="' + p.id + '" title="' + esc(p.note) + '">' + esc(p.name) + ' · ' + p.wpm + ' WPM</button>';
        }).join('') + '</div><p class="muted small">Preset practice speed set karta hai — official speed apni notification se confirm karein.</p></div>' +
        '<div class="card card-pad">' +
        '<div class="field"><label class="label">Dictation (topic · difficulty)</label><select class="select" id="dictSel">' +
        D.STENO_DICTATIONS.map(function (d, i) {
          return '<option value="' + i + '">' + esc(d.title) + ' · ' + esc(d.topic || '') + ' · ' + esc(d.difficulty || '') + ' · ' + (d.lang === 'hi' ? 'Hindi' : 'English') + '</option>';
        }).join('') + '</select></div>' +
        '<div class="field"><label class="label">Ya apna matter paste karo (optional)</label>' +
        '<textarea class="textarea" id="customText" rows="3" placeholder="Apni dictation ka text yahan paste karo — khaali chhoda to upar wali dictation chalegi…"></textarea></div>' +
        ST.uploadHtml() +
        '<div class="field"><label class="label">Dictation Speed</label><div class="row row-wrap" id="speedChips">' +
        [60, 80, 100, 120].map(function (s) {
          return '<button class="chip' + (s === speed ? ' active' : '') + '" data-speed="' + s + '">' + s + ' WPM</button>';
        }).join('') +
        '<label class="label">Custom <input type="range" id="speedRange" min="40" max="160" step="5" value="' + speed + '"> <strong id="speedVal">' + speed + ' WPM</strong></label></div></div>' +
        '<div class="field"><label class="label">Voice — Male / Female</label><div class="row row-wrap" id="genderChips">' +
        [['female', '👩 Female'], ['male', '👨 Male'], ['auto', '🎙️ Best Auto']].map(function (g) {
          return '<button class="chip' + (g[0] === gender ? ' active' : '') + '" data-gender="' + g[0] + '">' + g[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="row"><select class="select" id="voiceSel"></select>' +
        '<button class="btn btn-ghost" id="voicePreview">▶️ Preview</button></div>' +
        '<p class="muted small" id="voiceNote"></p>' +
        '<div class="row row-wrap">' +
        '<label class="label">Pitch <input type="range" id="pitchRange" min="0.8" max="1.2" step="0.05" value="' + pitch + '"> <span id="pitchVal">' + pitch + '</span></label>' +
        '<label class="label">Voice speed fine-tune <input type="range" id="fineRange" min="0.85" max="1.15" step="0.01" value="' + fine + '"> <span id="fineVal">' + fine + 'x</span></label></div></div>' +
        '<div class="field"><label class="label">Dictation Mode</label><div class="row row-wrap" id="modeChips">' +
        [['continuous', '▶️ Continuous'], ['phrase', '⏸️ Phrase-by-Phrase']].map(function (m) {
          return '<button class="chip' + (m[0] === mode ? ' active' : '') + '" data-mode="' + m[0] + '">' + m[1] + '</button>';
        }).join('') +
        '<label class="label">Phrase pause <input type="range" id="pauseRange" min="0" max="4" step="0.2" value="' + pauseSec + '"> <span id="pauseVal">' + pauseSec + 's</span></label></div></div>' +
        '<div class="row row-wrap"><button class="btn btn-primary" id="playBtn">▶️ Play Dictation</button>' +
        '<button class="btn btn-ghost" id="pauseBtn">⏸️ Pause</button>' +
        '<button class="btn btn-ghost" id="repeatBtn">🔁 Repeat Last Phrase</button>' +
        '<button class="btn btn-ghost" id="stopBtn">⏹️ Stop</button></div>' +
        '<div class="progress-track" style="margin-top:12px"><div class="progress-fill" id="dictProgress" style="width:0%"></div></div>' +
        '<p class="muted" id="dictStatus">Ready. Play dabane par 3-second countdown beep ke baad dictation shuru hogi.</p></div>' +
        '<div class="card card-pad"><h3 class="section-title">✍️ Transcription</h3>' +
        '<div class="row row-wrap"><label class="label">Transcription time ' +
        '<select class="select" id="transcribeMins">' +
        [10, 20, 30, 40, 50].map(function (m) { return '<option value="' + m + '"' + (m === 50 ? ' selected' : '') + '>' + m + ' minutes</option>'; }).join('') +
        '</select></label><button class="btn btn-ghost" id="transcribeStart">⏱️ Start Transcription Timer</button>' +
        '<strong id="transcribeClock"></strong><span class="muted small" id="transcriptWords">0 words</span></div>' +
        '<textarea class="textarea" id="transcript" rows="8" placeholder="Type the full transcription here with proper formatting, paragraphs and punctuation…"></textarea>' +
        '<div class="row row-wrap"><button class="btn btn-primary" id="checkTranscript">✅ Check Accuracy</button>' +
        '<button class="btn btn-ghost" id="detailResult">📊 Detailed Result (Match Code)</button>' +
        '<button class="btn btn-ghost" id="showOriginal">Show Original</button></div>' +
        '<div id="stenoScore"></div>' +
        '<div id="originalBox" class="compare-panel hidden"><p class="compare-text"></p></div></div>' +
        '<div class="card card-pad"><h3 class="section-title">🗂️ My Steno History</h3><div id="stenoHistory">' + historyHtml() + '</div></div>' +
        '</section>';
      loadVoices();
      if (window.speechSynthesis) speechSynthesis.onvoiceschanged = loadVoices;
      var matterTools = ST.bindMatterTools({
        $: $, $all: $all, esc: esc, toast: toast, today: todayStr, matter: matter,
        passageBySeed: D.passageBySeed, dictation: dictation, setSpeed: setSpeed, loadVoices: loadVoices
      });
      function setSpeed(s) {
        speed = Math.max(40, Math.min(160, +s || 100));
        $('#speedRange').value = speed;
        $('#speedVal').textContent = speed + ' WPM';
        $all('#speedChips .chip').forEach(function (c) {
          c.classList.toggle('active', +c.getAttribute('data-speed') === speed);
        });
        savePrefs();
      }
      $all('#speedChips .chip').forEach(function (c) {
        c.addEventListener('click', function () { setSpeed(c.getAttribute('data-speed')); });
      });
      $('#speedRange').addEventListener('input', function (e) { setSpeed(e.target.value); });
      $all('#presetChips .chip').forEach(function (c) {
        c.addEventListener('click', function () {
          var p = ST.PRESETS.filter(function (x) { return x.id === c.getAttribute('data-preset'); })[0];
          if (!p) return;
          $all('#presetChips .chip').forEach(function (x) { x.classList.remove('active'); });
          c.classList.add('active');
          setSpeed(p.wpm);
          $('#transcribeMins').value = String(p.transcriptionMin);
          toast(p.name + ' preset: ' + p.wpm + ' WPM, transcription ' + p.transcriptionMin + ' min.');
        });
      });
      $all('#genderChips .chip').forEach(function (c) {
        c.addEventListener('click', function () {
          gender = c.getAttribute('data-gender');
          $all('#genderChips .chip').forEach(function (x) { x.classList.toggle('active', x === c); });
          prefs.voiceName = '';
          loadVoices(); savePrefs();
        });
      });
      $('#voiceSel').addEventListener('change', savePrefs);
      $('#dictSel').addEventListener('change', function () {
        matter.source = 'set';
        var d = dictation();
        setSpeed(d.speedWpm || speed);
        loadVoices(); matterTools.refresh();
        $('#originalBox').classList.add('hidden');
      });
      $('#pitchRange').addEventListener('input', function (e) {
        pitch = +e.target.value; $('#pitchVal').textContent = pitch; savePrefs();
      });
      $('#fineRange').addEventListener('input', function (e) {
        fine = +e.target.value; $('#fineVal').textContent = fine + 'x'; savePrefs();
      });
      $all('#modeChips .chip').forEach(function (c) {
        c.addEventListener('click', function () {
          mode = c.getAttribute('data-mode');
          $all('#modeChips .chip').forEach(function (x) { x.classList.toggle('active', x === c); });
          savePrefs();
        });
      });
      $('#pauseRange').addEventListener('input', function (e) {
        pauseSec = +e.target.value; $('#pauseVal').textContent = pauseSec + 's'; savePrefs();
      });
      function beep(freq, ms) {
        try {
          var Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          var ctx = beep._ctx || (beep._ctx = new Ctx());
          var o = ctx.createOscillator(), g = ctx.createGain();
          o.frequency.value = freq; o.connect(g); g.connect(ctx.destination);
          g.gain.value = 0.12; o.start();
          setTimeout(function () { try { o.stop(); } catch (e) {} }, ms || 160);
        } catch (e) {}
      }
      function setStatus(t) { var el = $('#dictStatus'); if (el) el.textContent = t; }
      function setProgress() {
        var el = $('#dictProgress');
        if (el) el.style.width = (phrases.length ? Math.round(phraseIdx / phrases.length * 100) : 0) + '%';
      }
      function speakPhrase(text, onDone) {
        var d = dictation();
        var u = new SpeechSynthesisUtterance(text);
        var v = currentVoice();
        if (v) u.voice = v;
        u.lang = d.lang === 'hi' ? 'hi-IN' : 'en-IN';
        u.rate = ST.rateForWpm(speed, fine);
        u.pitch = pitch;
        u.onend = onDone;
        u.onerror = onDone;
        speechSynthesis.speak(u);
      }
      function speakNext() {
        if (!playing || paused) return;
        if (phraseIdx >= phrases.length) {
          playing = false; setProgress();
          beep(880, 220);
          setStatus('✅ Dictation complete. Ab shorthand se transcription type karo.');
          return;
        }
        setProgress();
        setStatus('🎧 Playing at ' + speed + ' WPM — phrase ' + (phraseIdx + 1) + ' / ' + phrases.length);
        speakPhrase(phrases[phraseIdx], function () {
          if (!playing || paused) return;
          phraseIdx++;
          setProgress();
          var wait = mode === 'phrase' ? pauseSec * 1000 : 250;
          if (phraseIdx < phrases.length && wait > 0) after(wait, speakNext);
          else speakNext();
        });
      }
      function startDictation() {
        if (!window.speechSynthesis) { toast('Speech is not supported on this device. Chrome try karein.'); return; }
        speechSynthesis.cancel();
        var d = dictation();
        phrases = ST.splitPhrases(d.text, mode);
        phraseIdx = 0; playing = true; paused = false;
        dictStartedAt = Date.now();
        var count = 3;
        setStatus('⏳ Dictation ' + count + ' second mein shuru hogi… shorthand ready rakho.');
        beep(660, 140);
        var tick = function () {
          count--;
          if (!playing) return;
          if (count > 0) { setStatus('⏳ Dictation ' + count + ' second mein shuru hogi…'); beep(660, 140); after(1000, tick); }
          else { beep(990, 220); speakNext(); }
        };
        after(1000, tick);
      }
      $('#playBtn').addEventListener('click', startDictation);
      $('#pauseBtn').addEventListener('click', function () {
        if (!window.speechSynthesis) return;
        if (paused) {
          paused = false; playing = true;
          setStatus('▶️ Resumed — phrase ' + (phraseIdx + 1) + ' / ' + phrases.length);
          speakNext();
        } else if (playing) {
          paused = true;
          speechSynthesis.cancel();
          setStatus('⏸️ Paused at phrase ' + (phraseIdx + 1) + ' / ' + phrases.length + '. Pause dabakar resume karo.');
        }
      });
      $('#repeatBtn').addEventListener('click', function () {
        if (!window.speechSynthesis || !phrases.length) { toast('Pehle dictation play karo.'); return; }
        speechSynthesis.cancel();
        var idx = Math.max(0, Math.min(phraseIdx, phrases.length - 1));
        var wasPlaying = playing && !paused;
        playing = false;
        setStatus('🔁 Repeating phrase ' + (idx + 1) + '…');
        speakPhrase(phrases[idx], function () {
          if (wasPlaying) { playing = true; speakNext(); }
          else setStatus('🔁 Repeat complete.');
        });
      });
      $('#stopBtn').addEventListener('click', function () {
        playing = false; paused = false;
        if (window.speechSynthesis) speechSynthesis.cancel();
        setStatus('⏹️ Stopped.');
      });
      $('#voicePreview').addEventListener('click', function () {
        if (!window.speechSynthesis) { toast('Speech is not supported on this device.'); return; }
        speechSynthesis.cancel();
        var d = dictation();
        var sample = d.lang === 'hi'
          ? 'नमस्ते। यह नोवा टाइपिंग की आशुलिपि श्रुतलेख है। कृपया ध्यान से लिखिए।'
          : 'Good morning. This is Nova Typing steno dictation. Please write carefully and keep your outlines clear.';
        var u = new SpeechSynthesisUtterance(sample);
        var v = currentVoice();
        if (v) u.voice = v;
        u.lang = d.lang === 'hi' ? 'hi-IN' : 'en-IN';
        u.rate = ST.rateForWpm(speed, fine); u.pitch = pitch;
        speechSynthesis.speak(u);
      });
      $('#transcript').addEventListener('input', function (e) {
        $('#transcriptWords').textContent = ST.wordsOf(e.target.value).length + ' words';
      });
      $('#transcribeStart').addEventListener('click', function () {
        if (transcribeTimer) { clearInterval(transcribeTimer); transcribeTimer = null; }
        transcribeLeft = (+$('#transcribeMins').value || 50) * 60;
        $('#transcribeClock').textContent = '⏱️ ' + fmtTime(transcribeLeft);
        $('#transcript').focus();
        transcribeTimer = every(1000, function () {
          transcribeLeft--;
          var el = $('#transcribeClock');
          if (!el) { clearInterval(transcribeTimer); transcribeTimer = null; return; }
          el.textContent = '⏱️ ' + fmtTime(Math.max(0, transcribeLeft));
          if (transcribeLeft <= 0) {
            clearInterval(transcribeTimer); transcribeTimer = null;
            beep(880, 300);
            toast('⏱️ Transcription time khatam — ab accuracy check karo.');
            checkAccuracy();
          }
        });
      });
      function analyzeTranscript() {
        var typed = $('#transcript').value.trim();
        if (!typed) { toast('Type your transcription first.'); return null; }
        var d = dictation();
        var words = ST.wordsOf(d.text).length;
        var result = S.analyze(d.text, typed, { durationMin: words / speed, requiredWpm: speed, freeErrorPct: 5, penaltyPerExcess: 10 });
        return { d: d, typed: typed, words: words, result: result, summary: ST.scoreSummary(result, d.text, typed) };
      }
      function checkAccuracy() {
        var a = analyzeTranscript();
        if (!a) return;
        var s = a.summary;
        $('#stenoScore').innerHTML = '<div class="card card-pad" style="margin-top:12px">' +
          '<h3 class="section-title">📊 Transcription Score</h3>' +
          '<div class="row row-wrap">' +
          statCard('Accuracy', s.accuracy + '%') +
          statCard('Correct Words', s.correctWords + ' / ' + s.totalWords) +
          statCard('Omissions', s.omissions) +
          statCard('Extra Words', s.extra) +
          statCard('Wrong Words', s.wrong) +
          statCard('Dictation Speed', speed + ' WPM') +
          '</div><p class="muted small">Original dekhne ke liye Show Original dabao. Poori mistake detail ke liye Detailed Result.</p></div>';
        history.unshift({ at: Date.now(), title: a.d.title, wpm: speed, accuracy: s.accuracy, omissions: s.omissions });
        history = history.slice(0, 50);
        Store.LS.set('stenoHistory', history);
        $('#stenoHistory').innerHTML = historyHtml();
      }
      $('#checkTranscript').addEventListener('click', checkAccuracy);
      $('#detailResult').addEventListener('click', function () {
        if (window.speechSynthesis) speechSynthesis.cancel();
        var a = analyzeTranscript();
        if (!a) return;
        renderResult({
          result: a.result,
          cfg: { title: 'Steno Transcription — ' + a.d.title, exam: { id: 'steno', name: 'Steno Studio' }, text: a.d.text },
          rules: { durationMin: +(a.words / speed).toFixed(1), requiredWpm: speed, penaltyPerExcess: 10 },
          attempt: { id: Store.uid(), at: Date.now() }, typed: a.typed, timeTakenSec: Math.round(a.words / speed * 60)
        });
      });
      $('#showOriginal').addEventListener('click', function () {
        var box = $('#originalBox');
        box.classList.toggle('hidden');
        box.querySelector('p').textContent = dictation().text;
      });
    }
  });
  route('match', function () {
    app.innerHTML = '<section class="page"><h1 class="page-title">✅ Match Code Checker</h1>' +
      '<p class="page-sub">Paste the original passage and your typed text. Get word-by-word checking with full/half mistakes.</p>' +
      '<div class="card card-pad"><div class="field"><label class="label">Original passage</label>' +
      '<textarea class="textarea" id="mcOriginal" rows="6" placeholder="Paste original passage…"></textarea></div>' +
      '<div class="field"><label class="label">Your typed text</label>' +
      '<textarea class="textarea" id="mcTyped" rows="6" placeholder="Paste your typed text…"></textarea></div>' +
      '<div class="row row-wrap"><label class="toggle"><input type="checkbox" id="mcCascading"> CRPF cascading (strict, every error = 1 full mistake)</label>' +
      '<label class="label">Minutes taken <input class="input" id="mcMins" type="number" value="10" min="1" style="width:90px"></label>' +
      '<button class="btn btn-primary" id="mcCheck">Check Now</button></div></div></section>';
    $('#mcCheck').addEventListener('click', function () {
      var orig = $('#mcOriginal').value.trim(), typed = $('#mcTyped').value.trim();
      if (!orig || !typed) { toast('Paste both original and typed text.'); return; }
      var mins = Math.max(1, +$('#mcMins').value || 10);
      var crpf = $('#mcCascading').checked;
      var result = S.analyze(orig, typed, { cascading: crpf, fullMistakesOnly: crpf,
        durationMin: mins, requiredWpm: 35, freeErrorPct: 5, penaltyPerExcess: 10 });
      renderResult({
        result: result, cfg: { title: 'Match Code Check', exam: { id: 'match', name: 'Match Code' }, text: orig },
        rules: { durationMin: mins, requiredWpm: 35, penaltyPerExcess: 10, freeErrorPct: 5,
          cascading: crpf, fullMistakesOnly: crpf, backspace: 'on' },
        attempt: { id: Store.uid(), at: Date.now() }, typed: typed, timeTakenSec: mins * 60
      });
    });
  });
  route('speed', function () {
    var weak = Store.LS.get('weakKeys', {});
    var keys = 'abcdefghijklmnopqrstuvwxyz'.split('');
    var maxWeak = Math.max(1, Math.max.apply(null, keys.map(function (k) { return weak[k] || 0; })));
    app.innerHTML = '<section class="page"><h1 class="page-title">⚡ Speed Lab</h1>' +
      '<p class="page-sub">Quick tests to wake up your fingers and push your speed.</p>' +
      '<div class="card card-pad"><h3 class="section-title">Quick Test</h3><div class="row row-wrap">' +
      [15, 30, 60, 120].map(function (s) { return '<button class="btn btn-primary" data-quick="' + s + '">' + s + ' seconds</button>'; }).join('') +
      '</div></div>' +
      '<div class="card card-pad"><h3 class="section-title">🔥 Weak-Key Heatmap</h3>' +
      '<p class="muted small">Darker keys = more mistakes in your tests. Practise these keys in Lessons.</p>' +
      '<div class="heatmap">' + keys.map(function (k) {
        var intensity = Math.round((weak[k] || 0) / maxWeak * 100);
        return '<span class="heat-key" style="background:rgba(2,132,199,' + (0.08 + intensity / 130) + ')" title="' + k + ': ' + (weak[k] || 0) + ' mistakes">' + k + '</span>';
      }).join('') + '</div></div></section>';
    $all('[data-quick]').forEach(function (b) {
      b.addEventListener('click', function () {
        var sec = +b.getAttribute('data-quick');
        var text = D.SPEED_TEXTS[Math.floor(Math.random() * D.SPEED_TEXTS.length)].text;
        while (text.split(/\s+/).length < sec * 2) text += ' ' + D.SPEED_TEXTS[Math.floor(Math.random() * D.SPEED_TEXTS.length)].text;
        markCoach(1);
        runTest({ title: 'Speed Lab — ' + sec + 's', exam: { id: 'speed-lab', name: 'Speed Lab' }, text: text, lang: 'en' },
          { durationMin: sec / 60, requiredWpm: 35, cascading: false, backspace: 'on', freeErrorPct: 5, penaltyPerExcess: 10 }, 'screen',
          { onQuit: function () { location.hash = '#/speed'; } });
      });
    });
  });
  route('lessons', function () {
    app.innerHTML = '<section class="page"><h1 class="page-title">🎓 Typing Lessons</h1>' +
      '<p class="page-sub">Beginner lessons and drills. Accuracy first, speed will follow.</p>' +
      D.LESSONS.map(function (lesson, li) {
        return '<div class="card card-pad"><h3 class="section-title">' + esc(lesson.title) + '</h3><p class="muted">' + esc(lesson.description) + '</p>' +
          '<div class="row row-wrap">' + lesson.drills.map(function (drill, di) {
            return '<button class="btn btn-ghost" data-drill="' + li + ':' + di + '">' + esc(drill.title) + '</button>';
          }).join('') + '</div></div>';
      }).join('') +
      '<div class="card card-pad"><h3 class="section-title">❌ My Error Words</h3><p class="muted">Words you typed wrong in recent tests — practise them here.</p>' +
      '<button class="btn btn-primary" id="errorWordsBtn">Practise My Error Words</button></div></section>';
    $all('[data-drill]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-drill').split(':');
        var drill = D.LESSONS[+p[0]].drills[+p[1]];
        runTest({ title: 'Lesson — ' + drill.title, exam: { id: 'lessons', name: 'Lessons' }, text: drill.text, lang: 'en' },
          { durationMin: 2, requiredWpm: 20, cascading: false, backspace: 'on', freeErrorPct: 100, penaltyPerExcess: 0 }, 'screen',
          { onQuit: function () { location.hash = '#/lessons'; } });
      });
    });
    $('#errorWordsBtn').addEventListener('click', function () {
      var words = Store.LS.get('errorWords', []);
      if (!words.length) { toast('No error words yet — give a test first.'); return; }
      var text = words.concat(words).join(' ');
      runTest({ title: 'My Error Words Practice', exam: { id: 'lessons', name: 'Lessons' }, text: text, lang: 'en' },
        { durationMin: 2, requiredWpm: 25, cascading: false, backspace: 'on', freeErrorPct: 100, penaltyPerExcess: 0 }, 'screen',
        { onQuit: function () { location.hash = '#/lessons'; } });
    });
  });
  route('games', function () {
    var DIFFS = {
      easy:   { label: 'Easy',   spawnMs: 2100, speed: 34, lives: 5, maxLen: 6,  minLen: 3 },
      normal: { label: 'Normal', spawnMs: 1600, speed: 48, lives: 4, maxLen: 8,  minLen: 4 },
      hard:   { label: 'Hard',   spawnMs: 1200, speed: 66, lives: 3, maxLen: 11, minLen: 5 }
    };
    var LONG_WORDS = ['extraordinary', 'discipline', 'championship', 'determination', 'headquarters',
      'constitution', 'administration', 'qualification', 'responsibility', 'congratulations',
      'headconstable', 'ministerial', 'perseverance', 'unforgettable', 'thunderstorm'];
    var pool = ((D.GAMES && D.GAMES.wordRainWords) || []).concat(LONG_WORDS);
    var diffKey = Store.LS.get('blasterDiff', 'normal');
    if (!DIFFS[diffKey]) diffKey = 'normal';
    app.innerHTML = '<section class="page" data-landscape-target><div class="row row-wrap">' +
      '<h1 class="page-title">💥 Nova Word Blaster</h1><span class="spacer"></span>' + landscapeBtnHtml() + '</div>' +
      '<p class="page-sub">Words are falling! Type a word correctly to blast it before it lands. ' +
      '⭐ <strong>gold</strong> = bonus points · ❤️ <strong>life</strong> = extra life · ❄️ <strong>freeze</strong> = freeze time · 👑 <strong>BOSS</strong> words need 2 hits.</p>' +
      '<div class="row row-wrap" id="blasterDiffs">' +
      Object.keys(DIFFS).map(function (k) {
        return '<button type="button" class="chip' + (k === diffKey ? ' active' : '') + '" data-diff="' + k + '">' + DIFFS[k].label + '</button>';
      }).join('') +
      '<span class="spacer"></span><span class="badge badge-blue">Best: <span id="blasterBest">' + (Store.LS.get('blasterBest', 0)) + '</span></span></div>' +
      '<div class="game-hud">' +
      '<span>🏆 Score <strong id="gScore">0</strong></span>' +
      '<span>❤️ Lives <strong id="gLives">-</strong></span>' +
      '<span>🎚️ Level <strong id="gLevel">1</strong></span>' +
      '<span>🔥 Combo <strong id="gCombo">x1</strong></span>' +
      '<span>💥 Blasted <strong id="gBlasted">0</strong></span></div>' +
      '<div class="game-arena" id="gameArena">' +
      '<div class="game-overlay" id="gameOverlay"><div class="game-overlay-title">💥 Nova Word Blaster</div>' +
      '<p>Type falling words to blast them. Do not let them land!</p>' +
      '<button class="btn btn-primary" id="gameStart">▶️ Start Game</button></div></div>' +
      '<input class="input center game-input" id="gameInput" placeholder="Type the falling word…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Type the falling word">' +
      '<div class="row center"><button class="btn btn-ghost hidden" id="gameRestart">↺ Restart</button></div></section>';
    bindLandscape();
    var arena = $('#gameArena'), input = $('#gameInput'), overlay = $('#gameOverlay');
    var words = [];
    var playing = false, score = 0, lives = 0, level = 1, combo = 0, blasted = 0;
    var freezeUntil = 0, lastFrame = 0, spawnTimer = null, rafId = null, sinceBoss = 0;
    function tone(freq, dur, type, vol) {
      if (!soundOn) return;
      try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = type || 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(vol || 0.05, audioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + (dur || 0.12));
        o.connect(g); g.connect(audioCtx.destination);
        o.start(); o.stop(audioCtx.currentTime + (dur || 0.12) + 0.02);
      } catch (e) {}
    }
    function hud() {
      $('#gScore').textContent = score;
      $('#gLives').textContent = Math.max(0, lives);
      $('#gLevel').textContent = level;
      $('#gCombo').textContent = 'x' + (1 + Math.floor(combo / 5));
      $('#gBlasted').textContent = blasted;
    }
    function pickWord() {
      var d = DIFFS[diffKey];
      var cands = pool.filter(function (w) { return w.length >= d.minLen && w.length <= d.maxLen + Math.min(3, level - 1); });
      if (!cands.length) cands = pool;
      return cands[Math.floor(Math.random() * cands.length)];
    }
    function spawn() {
      if (!playing) return;
      sinceBoss++;
      var kind = 'normal', text = pickWord(), hp = 1;
      var roll = Math.random();
      if (sinceBoss >= 12) { kind = 'boss'; text = LONG_WORDS[Math.floor(Math.random() * LONG_WORDS.length)]; hp = 2; sinceBoss = 0; }
      else if (roll < 0.05) { kind = 'gold'; text = 'gold'; }
      else if (roll < 0.09) { kind = 'life'; text = 'life'; }
      else if (roll < 0.13) { kind = 'freeze'; text = 'freeze'; }
      if (words.some(function (w) { return w.text === text; })) return;
      var el = document.createElement('div');
      el.className = 'falling-word kind-' + kind;
      el.innerHTML = (kind === 'boss' ? '👑 ' : kind === 'gold' ? '⭐ ' : kind === 'life' ? '❤️ ' : kind === 'freeze' ? '❄️ ' : '') +
        '<span class="fw-text">' + esc(text) + '</span>' + (kind === 'boss' ? ' <span class="fw-hp">🛡️🛡️</span>' : '');
      arena.appendChild(el);
      var maxX = Math.max(0, arena.clientWidth - el.offsetWidth - 8);
      var w = {
        text: text, el: el, kind: kind, hp: hp,
        x: 4 + Math.random() * maxX, y: -44,
        speed: DIFFS[diffKey].speed * (0.85 + Math.random() * 0.4) * (1 + (level - 1) * 0.12) * (kind === 'boss' ? 0.55 : 1)
      };
      el.style.left = w.x + 'px'; el.style.top = w.y + 'px';
      words.push(w);
    }
    function particles(w) {
      var cx = w.x + w.el.offsetWidth / 2, cy = w.y + w.el.offsetHeight / 2;
      var colors = w.kind === 'gold' ? ['#fbbf24', '#f59e0b', '#fff7ed']
        : w.kind === 'freeze' ? ['#22d3ee', '#a5f3fc', '#ffffff']
        : w.kind === 'life' ? ['#f87171', '#fda4af', '#ffffff']
        : ['#34d399', '#38bdf8', '#22d3ee', '#ffffff'];
      for (var i = 0; i < 16; i++) {
        var p = document.createElement('span');
        p.className = 'game-particle';
        p.style.left = cx + 'px'; p.style.top = cy + 'px';
        p.style.background = colors[i % colors.length];
        arena.appendChild(p);
        var ang = Math.random() * Math.PI * 2, dist = 34 + Math.random() * 66;
        if (p.animate) {
          p.animate([
            { transform: 'translate(0,0) scale(1)', opacity: 1 },
            { transform: 'translate(' + Math.cos(ang) * dist + 'px,' + Math.sin(ang) * dist + 'px) scale(0.2)', opacity: 0 }
          ], { duration: 520 + Math.random() * 260, easing: 'cubic-bezier(.17,.84,.44,1)' })
            .onfinish = (function (el) { return function () { el.remove(); }; })(p);
        } else { setTimeout((function (el) { return function () { el.remove(); }; })(p), 600); }
      }
    }
    function removeWord(w) {
      w.el.remove();
      words = words.filter(function (x) { return x !== w; });
    }
    function blast(w) {
      particles(w);
      if (w.kind === 'boss' && w.hp > 1) {
        w.hp--; w.el.classList.add('boss-cracked');
        var hpEl = w.el.querySelector('.fw-hp'); if (hpEl) hpEl.textContent = '🛡️';
        tone(220, 0.16, 'sawtooth', 0.06);
        toast('👑 Boss shield cracked — type it once more!');
        return;
      }
      var mult = 1 + Math.floor(combo / 5);
      var pts = w.kind === 'boss' ? 100 : w.kind === 'gold' ? 50 : w.text.length * 10;
      score += pts * mult;
      combo++; blasted++;
      if (w.kind === 'life') { lives = Math.min(9, lives + 1); toast('❤️ Extra life!'); tone(880, 0.18, 'sine', 0.06); }
      else if (w.kind === 'freeze') { freezeUntil = Date.now() + 4000; arena.classList.add('frozen'); toast('❄️ Frozen for 4 seconds!'); tone(1320, 0.22, 'sine', 0.05); }
      else if (w.kind === 'gold') { toast('⭐ Gold! +' + (pts * mult) + ' points'); tone(1046, 0.16, 'triangle', 0.07); }
      else if (w.kind === 'boss') { toast('👑 BOSS BLASTED! +' + (pts * mult) + ' points'); tone(523, 0.3, 'triangle', 0.08); }
      else tone(660 + Math.min(440, combo * 22), 0.1, 'triangle', 0.05);
      removeWord(w);
      var newLevel = 1 + Math.floor(blasted / 10);
      if (newLevel > level) {
        level = newLevel;
        toast('🎚️ Level ' + level + ' — faster now!');
        tone(784, 0.2, 'triangle', 0.07);
        restartSpawner();
      }
      hud();
    }
    function land(w) {
      removeWord(w);
      lives -= (w.kind === 'boss' ? 2 : 1);
      combo = 0;
      arena.classList.remove('arena-hit'); void arena.offsetWidth; arena.classList.add('arena-hit');
      tone(160, 0.25, 'sawtooth', 0.06);
      hud();
      if (lives <= 0) gameOver();
    }
    function frame(ts) {
      if (!playing || !arena.isConnected) { playing = false; return; }
      var dt = Math.min(0.05, lastFrame ? (ts - lastFrame) / 1000 : 0.016);
      lastFrame = ts;
      var frozen = Date.now() < freezeUntil;
      if (!frozen) arena.classList.remove('frozen');
      var floor = arena.clientHeight - 46;
      words.slice().forEach(function (w) {
        if (!frozen) w.y += w.speed * dt;
        w.el.style.top = w.y + 'px';
        if (w.y >= floor) land(w);
      });
      if (playing) rafId = requestAnimationFrame(frame);
    }
    function restartSpawner() {
      if (spawnTimer) clearInterval(spawnTimer);
      var ms = Math.max(650, DIFFS[diffKey].spawnMs - (level - 1) * 130);
      spawnTimer = every(ms, spawn);
    }
    function startGame() {
      clearTimers();
      words.slice().forEach(removeWord);
      score = 0; combo = 0; blasted = 0; level = 1; sinceBoss = 0;
      lives = DIFFS[diffKey].lives; freezeUntil = 0; playing = true; lastFrame = 0;
      overlay.classList.add('hidden');
      $('#gameRestart').classList.remove('hidden');
      input.value = ''; hud();
      spawn(); spawn();
      restartSpawner();
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(frame);
      input.focus({ preventScroll: true });
    }
    function gameOver() {
      playing = false;
      clearTimers();
      if (rafId) cancelAnimationFrame(rafId);
      var best = Store.LS.get('blasterBest', 0);
      if (score > best) { best = score; Store.LS.set('blasterBest', best); }
      $('#blasterBest').textContent = best;
      overlay.innerHTML = '<div class="game-overlay-title">🏁 Game Over!</div>' +
        '<p>Score <strong>' + score + '</strong> · Level ' + level + ' · Blasted ' + blasted + ' words · Best ' + best + '</p>' +
        '<button class="btn btn-primary" id="gameAgain">▶️ Play Again</button>';
      overlay.classList.remove('hidden');
      $('#gameAgain').addEventListener('click', startGame);
      tone(392, 0.35, 'triangle', 0.07);
    }
    $all('[data-diff]').forEach(function (b) {
      b.addEventListener('click', function () {
        diffKey = b.getAttribute('data-diff');
        Store.LS.set('blasterDiff', diffKey);
        $all('[data-diff]').forEach(function (x) { x.classList.toggle('active', x === b); });
        if (playing) startGame();
      });
    });
    $('#gameStart').addEventListener('click', startGame);
    $('#gameRestart').addEventListener('click', startGame);
    arena.addEventListener('click', function () { input.focus({ preventScroll: true }); });
    input.addEventListener('input', function () {
      if (!playing) return;
      var v = input.value.trim().toLowerCase();
      keyClick();
      words.forEach(function (w) {
        var match = v && w.text.indexOf(v) === 0;
        w.el.classList.toggle('targeted', !!match);
        var t = w.el.querySelector('.fw-text');
        if (t) t.innerHTML = match
          ? '<span class="fw-done">' + esc(w.text.slice(0, v.length)) + '</span>' + esc(w.text.slice(v.length))
          : esc(w.text);
      });
      if (!v) return;
      var hits = words.filter(function (w) { return w.text === v; })
        .sort(function (a, b) { return b.y - a.y; });
      if (hits.length) { input.value = ''; blast(hits[0]); }
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!playing) { startGame(); return; }
        var v = input.value.trim().toLowerCase();
        if (!v) return;
        var hits = words.filter(function (w) { return w.text === v; });
        if (hits.length) blast(hits[0]);
        else { combo = 0; hud(); tone(196, 0.14, 'square', 0.04); }
        input.value = '';
      }
    });
    hud();
  });
  route('hindi', function () {
    app.innerHTML = '<section class="page"><h1 class="page-title">अ Hindi Typing</h1>' +
      '<p class="page-sub">Hindi typing practice (Mangal / Inscript layout on your keyboard). Required speed 30 WPM = 9,000 KDPH.</p>' +
      '<div class="test-list">' + D.HINDI_PASSAGES.map(function (p, i) {
        return matterRow('TEST', i + 1, p.title,
          'Hindi · 30 WPM · ' + p.text.trim().split(/\s+/).length + ' words',
          'BSF-HI-T' + pad2(i + 1),
          '<button class="btn btn-sm btn-ghost" data-hi-print="' + i + '">Print</button>' +
          '<button class="btn btn-sm btn-primary" data-hi-start="' + i + '">Start</button>');
      }).join('') + '</div>' +
      '<div class="card card-pad"><h3 class="section-title">Keyboard Help</h3><p class="muted">Use Hindi (Mangal) Inscript keyboard layout on Windows, or Hindi keyboard on Android. ' +
      'Kruti Dev / Remington GAIL practice: type in your layout and check with Match Code.</p></div></section>';
    $all('[data-hi-start]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = D.HINDI_PASSAGES[+b.getAttribute('data-hi-start')];
        var exam = D.getExam('bsf-hcm-hindi') || D.getExam('bsf-hcm');
        setupTest({ title: 'Hindi - ' + p.title, exam: exam, text: p.text, lang: 'hi', coachStep: 2, rules: practiceRules(exam, 'hi', p.text),
          pdfMeta: { passageId: +b.getAttribute('data-hi-start') + 1,
            title: p.title + ' [BSF-HI-T' + pad2(+b.getAttribute('data-hi-start') + 1) + ']',
            date: pdfDate(), examLabel: 'BSF & All', language: 'hi', difficulty: 'Medium' } });
      });
    });
    $all('[data-hi-print]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = D.HINDI_PASSAGES[+b.getAttribute('data-hi-print')];
        printPassage('Hindi — ' + p.title, p.text, {
          passageId: +b.getAttribute('data-hi-print') + 1, title: p.title + ' [BSF-HI-T' + pad2(+b.getAttribute('data-hi-print') + 1) + ']',
          language: 'hi', date: pdfDate(), examLabel: 'BSF & All', difficulty: 'Medium'
        });
      });
    });
  });
  route('selftest', function () {
    app.innerHTML = '<section class="page"><h1 class="page-title">✍️ Self Test</h1>' +
      '<p class="page-sub">Paste your own typing matter and choose the rules.</p>' +
      '<div class="card card-pad">' +
      '<div class="field"><label class="label">Rule template</label><select class="select" id="stTemplate">' +
      '<option value="custom">Custom rules</option>' +
      D.EXAMS.map(function (e) { return '<option value="' + e.id + '">' + esc(e.name) + ' rules</option>'; }).join('') + '</select></div>' +
      '<div class="row row-wrap">' +
      '<label class="label">Duration (min) <input class="input" id="stDur" type="number" value="10" min="1" style="width:90px"></label>' +
      '<label class="label">Required WPM <input class="input" id="stWpm" type="number" value="35" min="1" style="width:90px"></label>' +
      '<label class="label">Free errors % <input class="input" id="stFree" type="number" value="5" min="0" style="width:90px"></label>' +
      '<label class="label">Penalty / excess <input class="input" id="stPenalty" type="number" value="10" min="0" style="width:90px"></label></div>' +
      '<div class="row row-wrap"><label class="toggle"><input type="checkbox" id="stCascading"> Cascading (CRPF strict)</label>' +
      '<label class="label">Backspace <select class="select" id="stBackspace"><option value="off">OFF</option><option value="current">Current word</option><option value="on">ON</option></select></label></div>' +
      '<div class="field"><label class="label">Your passage</label><textarea class="textarea" id="stText" rows="8" placeholder="Paste typing matter here…"></textarea></div>' +
      '<button class="btn btn-primary btn-block" id="stStart">Start Self Typing Test</button></div></section>';
    $('#stTemplate').addEventListener('change', function (e) {
      var exam = D.getExam(e.target.value);
      if (!exam) return;
      $('#stDur').value = exam.durationMin; $('#stWpm').value = exam.requiredWpmEn;
      $('#stFree').value = exam.freeErrorPct; $('#stPenalty').value = exam.penaltyPerExcess;
      $('#stCascading').checked = !!exam.cascading; $('#stBackspace').value = exam.backspace;
    });
    $('#stStart').addEventListener('click', function () {
      var text = $('#stText').value.trim();
      if (text.split(/\s+/).length < 10) { toast('Paste a passage of at least 10 words.'); return; }
      var exam = D.getExam($('#stTemplate').value) || { id: 'self-test', name: 'Self Test' };
      setupTest({
        title: 'Self Test — ' + exam.name, exam: exam, text: text, lang: 'en',
        rules: { durationMin: +$('#stDur').value || 10, requiredWpm: +$('#stWpm').value || 35,
          freeErrorPct: +$('#stFree').value, penaltyPerExcess: +$('#stPenalty').value,
          cascading: $('#stCascading').checked, backspace: $('#stBackspace').value,
          backspaceExplicit: true }
      });
    });
  });
  /* EXAM UPDATES HUB */
  function updateDaysLeft(dateStr, todayStr) {
    if (!dateStr) return null;
    var end = new Date(dateStr + 'T00:00:00');
    var today = todayStr ? new Date(todayStr + 'T00:00:00') : new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((end - today) / 86400000);
  }
  function updateStatusPill(u, todayStr) {
    var left = updateDaysLeft(u.applyEnd, todayStr);
    var opensIn = updateDaysLeft(u.applyStart, todayStr);
    if (u.status === 'apply' && left !== null && left < 0) return ['badge-red', '⛔ Closed'];
    if (u.status === 'apply' && opensIn !== null && opensIn > 0) return ['badge-amber', '🗓️ Forms Opening Soon'];
    if (u.status === 'apply') return ['badge-green', '🟢 Apply Now'];
    if (u.status === 'admit') return ['badge-blue', '🎫 Admit Card'];
    if (u.status === 'result') return ['badge-green', '🏆 Result Out'];
    if (u.status === 'awaited') return ['badge-amber', '⏳ Awaited'];
    return ['badge-blue', '🌐 Official Site'];
  }
  function fmtUpdateDate(dateStr) {
    if (!dateStr) return '';
    var p = dateStr.split('-');
    var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return (+p[2]) + ' ' + months[+p[1] - 1] + ' ' + p[0];
  }
  function updateCardHtml(u, todayStr) {
    var left = updateDaysLeft(u.applyEnd, todayStr);
    var opensIn = updateDaysLeft(u.applyStart, todayStr);
    var expired = u.status === 'apply' && left !== null && left < 0;
    var pill = updateStatusPill(u, todayStr);
    var dates = '';
    if (u.applyStart || u.applyEnd) {
      dates = '<p class="update-dates">📅 Forms: <strong>' + fmtUpdateDate(u.applyStart) + ' – ' + fmtUpdateDate(u.applyEnd) + '</strong>' +
        (expired ? ' · <span class="update-closed">Last date over</span>'
          : opensIn !== null && opensIn > 0 ? ' · <span class="update-count">Forms open in ' + opensIn + ' day' + (opensIn === 1 ? '' : 's') + '</span>'
          : left === 0 ? ' · <span class="update-count">Last date today!</span>'
          : left !== null ? ' · <span class="update-count">' + left + ' day' + (left === 1 ? '' : 's') + ' left</span>' : '') + '</p>';
    }
    return '<article class="card card-pad update-card' + (expired ? ' update-expired' : '') + '">' +
      '<div class="row row-wrap"><span class="update-badge">' + esc(u.badge || '📢') + '</span>' +
      '<span class="badge badge-blue">' + esc(u.org) + '</span>' +
      (u.posts ? '<span class="badge badge-green">' + u.posts + ' Posts</span>' : '') +
      (u.advt ? '<span class="badge badge-amber">' + esc(u.advt) + '</span>' : '') +
      '<span class="spacer"></span><span class="badge ' + pill[0] + '">' + pill[1] + '</span></div>' +
      '<h3 class="update-title">' + esc(u.title) + '</h3>' +
      (u.note ? '<p class="muted">' + esc(u.note) + '</p>' : '') + dates +
      '<div class="row row-wrap update-actions">' +
      '<a class="btn btn-primary" href="' + esc(u.url) + '" target="_blank" rel="noopener noreferrer">' +
      esc(u.status === 'apply' && opensIn !== null && opensIn > 0
        ? 'Forms open ' + fmtUpdateDate(u.applyStart) + ' — Official Notice'
        : (u.button || 'Official Website')) + ' ↗</a>' +
      (u.folder ? '<a class="btn btn-ghost" href="#/folder/' + esc(u.folder) + '">⌨️ Practice Typing</a>' : '') +
      '</div></article>';
  }
  route('updates', function () {
    var cat = 'all', type = 'all', query = '';
    var cats = [['all', 'All'], ['defence', '🛡️ Defence'], ['ssc', '🏛️ SSC'], ['railway', '🚆 Railway'], ['state', '📍 State'], ['central', '🇮🇳 Central']];
    var types = [['all', 'All'], ['vacancy', '🟢 Vacancy'], ['admit-card', '🎫 Admit Card'], ['result', '🏆 Result']];
    function matches(u) {
      if (cat !== 'all') {
        if (cat === 'ssc') { if (u.org !== 'SSC') return false; }
        else if (u.category !== cat) return false;
      }
      if (type !== 'all' && u.type !== type) return false;
      if (query && (u.org + ' ' + u.title).toLowerCase().indexOf(query) < 0) return false;
      return true;
    }
    function render() {
      var today = Store.todayStr();
      var items = (D.EXAM_UPDATES || []).filter(matches);
      var live = items.filter(function (u) { return !(u.status === 'apply' && updateDaysLeft(u.applyEnd, today) < 0); });
      var closed = items.filter(function (u) { return u.status === 'apply' && updateDaysLeft(u.applyEnd, today) < 0; });
      var list = $('#updatesList');
      if (!list) return;
      list.innerHTML = (live.length || closed.length)
        ? live.map(function (u) { return updateCardHtml(u, today); }).join('') +
          (closed.length ? '<h2 class="section-title">⛔ Closed / Expired</h2>' + closed.map(function (u) { return updateCardHtml(u, today); }).join('') : '')
        : '<div class="card card-pad"><p class="muted">Is filter mein abhi koi update nahi hai. Doosra filter try karo.</p></div>';
    }
    app.innerHTML = '<section class="page"><h1 class="page-title">📢 Exam Updates</h1>' +
      '<p class="page-sub">New vacancies, admit cards aur results — Defence, SSC, Railway, State aur Central exams. Roz yahan check karo konsi new posts nikli, kis ka admit card ya result aaya.</p>' +
      '<div id="updatesNotice"></div>' +
      '<div class="field"><input class="input" id="updatesSearch" type="search" placeholder="🔍 Search exam — BSF, JKSSB, SSC, Railway…"></div>' +
      '<div class="row row-wrap updates-chips" id="updatesCats">' +
      cats.map(function (c) { return '<button type="button" class="chip' + (c[0] === cat ? ' active' : '') + '" data-ucat="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      '<div class="row row-wrap updates-chips" id="updatesTypes">' +
      types.map(function (t) { return '<button type="button" class="chip' + (t[0] === type ? ' active' : '') + '" data-utype="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div id="updatesList" class="updates-list"></div>' +
      '<div class="card card-pad"><p class="muted small">⚠️ Always confirm dates on the official website before applying. Nova Typing sirf info deta hai — apply, admit card aur result hamesha official site par hota hai.</p></div>' +
      '</section>';
    render();
    $all('[data-ucat]').forEach(function (b) {
      b.addEventListener('click', function () {
        cat = b.getAttribute('data-ucat');
        $all('[data-ucat]').forEach(function (x) { x.classList.toggle('active', x === b); });
        render();
      });
    });
    $all('[data-utype]').forEach(function (b) {
      b.addEventListener('click', function () {
        type = b.getAttribute('data-utype');
        $all('[data-utype]').forEach(function (x) { x.classList.toggle('active', x === b); });
        render();
      });
    });
    $('#updatesSearch').addEventListener('input', function (e) {
      query = e.target.value.trim().toLowerCase(); render();
    });
    function showNotice(n) {
      var el = $('#updatesNotice');
      if (el && n && n.title) {
        el.innerHTML = '<div class="card card-pad home-notice"><h3 class="section-title">📌 Notice Board</h3>' +
          '<strong>' + esc(n.title) + '</strong><p>' + esc(n.body || '') + '</p></div>';
      }
    }
    showNotice(Store.notice());
    Store.fetchNotice().then(function (n) { if (location.hash.indexOf('updates') >= 0) showNotice(n); }).catch(function () {});
  });
  route('notice', function () {
    function render(n) {
      app.innerHTML = '<section class="page"><h1 class="page-title">📢 Notice Board</h1>' +
        '<div class="card card-pad">' + (n && n.title
          ? '<h3 class="section-title">' + esc(n.title) + '</h3><p>' + esc(n.body || '') + '</p><p class="muted small">' + esc(n.date || '') + '</p>'
          : '<p class="muted">No current notice.</p>') +
        (isOwner() ? '<p><a class="btn btn-primary" href="#/profile">📢 Open Notice Control (Owner)</a></p>' : '') +
        '</div>' +
        '<div class="card card-pad"><h3 class="section-title">📢 Exam Updates</h3>' +
        '<p class="muted">New vacancies, admit cards aur results — Defence, SSC, Railway, State aur Central exams.</p>' +
        '<a class="btn btn-primary" href="#/updates">Open Exam Updates →</a></div></section>';
    }
    render(Store.notice() || D.NOTICE_DEFAULT);
    Store.fetchNotice().then(function (n) { if (location.hash.indexOf('notice') >= 0) render(n || D.NOTICE_DEFAULT); }).catch(function () {});
  });
  route('developer', function () {
    if (Store.ownerEmail && Store.ownerEmail() && !isOwner()) {
      app.innerHTML = '<section class="page"><h1 class="page-title">🔐 Developer Area</h1>' +
        '<div class="card card-pad"><p class="muted">Developer Area sirf owner account ke liye hai.</p>' +
        '<a class="btn btn-primary" href="#/profile">Open My Profile</a></div></section>';
      return;
    }
    if (!devUnlocked) {
      var pinSet = Store.devPinSet();
      app.innerHTML = '<section class="page"><h1 class="page-title">🔐 Developer Area</h1>' +
        '<div class="card card-pad"><p class="muted">' + (pinSet ? 'Enter your developer PIN.' : 'First time: create your developer PIN. Only you should know it.') + '</p>' +
        '<div class="field"><label class="label">PIN</label><input class="input" id="devPin" type="password" inputmode="numeric" placeholder="••••"></div>' +
        '<button class="btn btn-primary btn-block" id="devUnlock">' + (pinSet ? 'Unlock' : 'Create PIN & Unlock') + '</button></div></section>';
      $('#devUnlock').addEventListener('click', function () {
        var pin = $('#devPin').value.trim();
        if (pin.length < 4) { toast('PIN must be at least 4 digits.'); return; }
        if (!pinSet) Store.setDevPin(pin);
        else if (!Store.checkDevPin(pin)) { toast('Wrong PIN.'); return; }
        devUnlocked = true; sessionStorage.setItem('nova_dev', '1');
        navigate();
      });
      return;
    }
    var maint = Store.maintenance();
    app.innerHTML = '<section class="page"><h1 class="page-title">🔐 Developer Area</h1>' +
      '<p class="page-sub">Developer: ' + esc(CFG.developer) + ' · Version ' + esc(CFG.version) + ' · ' +
      (Store.supabaseConfigured() ? 'Supabase connected (cloud login/rooms).' : 'Local mode — add Supabase keys in js/config.js for cloud login, notices for all users, and real live rooms.') + '</p>' +
      '<div class="stat-grid" id="devStats"><div class="stat-card"><div class="stat-label">Loading…</div></div></div>' +
      '<div class="card card-pad"><h3 class="section-title">📢 Notice Board</h3>' +
      '<p class="muted">Notice aur YouTube/Telegram/WhatsApp links sirf owner account se control hote hain — apni Profile mein <strong>Notice Control</strong> aur <strong>Social Links</strong> se handle karein. Students ko sirf current notice aur wahi links dikhte hain.</p>' +
      '<a class="btn btn-primary" href="#/profile">Open My Profile</a></div>' +
      '<div class="card card-pad"><h3 class="section-title">🛠️ Maintenance Mode</h3>' +
      '<label class="toggle"><input type="checkbox" id="maintOn" ' + (maint.on ? 'checked' : '') + '> Maintenance ON (this device only — students do NOT see this until server maintenance schema is added)</label>' +
      '<div class="field"><label class="label">Message (this device only for now)</label><input class="input" id="maintMsg" value="' + esc(maint.message || '') + '" placeholder="Under maintenance, back in 1 hour…"></div>' +
      '<button class="btn btn-primary" id="saveMaint">Save Maintenance Setting</button></div>' +
      '<button class="btn btn-ghost" id="devLock">🔒 Lock Developer Area</button></section>';
    Store.analytics().then(function (a) {
      $('#devStats').innerHTML = statCard('Registered Users', a.registeredUsers) + statCard('Total Attempts', a.totalAttempts) +
        statCard('Attempts Today', a.attemptsToday) + statCard('Active Today', a.activeToday);
    });
    $('#saveMaint').addEventListener('click', function () {
      Store.setMaintenance({ on: $('#maintOn').checked, message: $('#maintMsg').value.trim() });
      toast('Maintenance setting saved on this device only — students will not see it yet.');
    });
    $('#devLock').addEventListener('click', function () {
      devUnlocked = false; sessionStorage.removeItem('nova_dev'); navigate();
    });
  });
  route('about', function () {
    app.innerHTML = '<section class="page"><h1 class="page-title">About Nova Typing</h1>' +
      '<div class="card card-pad"><p><strong>Nova Typing — Type Faster. Qualify Sooner.</strong></p>' +
      '<p>Nova Typing is a free typing practice website for aspirants of BSF HCM, CRPF HCM, CISF, ITBP, SSB, Delhi Police, SSC CGL/CHSL, DSSSB and other typing exams. ' +
      'Many students cannot pay for premium typing websites, so Nova Typing is free for everyone — no subscription, no locked tests.</p>' +
      '<p><strong>Features:</strong> EXAMS with numbered tests, daily passages (Easy/Medium/Hard), page-to-screen print PDFs, live typing rooms, ' +
      'steno dictation with natural voice, Match Code detailed result with 9 mistake types, Speed Lab, lessons, Hindi typing and self test.</p>' +
      '<p><strong>BSF HCM formula:</strong> 1 word = 5 key depressions including spaces. English 35 WPM = 10,500 KDPH (1,750 keys in 10 minutes). ' +
      'Hindi 30 WPM = 9,000 KDPH (1,500 keys). Every error = 1 full mistake (no half mistakes). Mistakes up to 5% are free; each excess mistake deducts 10 words.</p>' +
      '<p><strong>Install:</strong> open this website in Chrome and tap “Add to Home screen” / “Install app”.</p>' +
      '<p>Developer: <strong>' + esc(CFG.developer) + '</strong></p>' +
      '<h3 class="section-title">Join Nova Typing</h3>' +
      '<div class="social-row social-row-left" data-social-row></div>' +
      '<div class="row row-wrap"><button class="btn btn-ghost" id="shareSite">📤 Share Nova Typing</button></div></div></section>';
    renderSocialLinks();
    $('#shareSite').addEventListener('click', shareApp);
  });
  var origSave = Store.saveAttempt;
  Store.saveAttempt = function (attempt) {
    try {
      if (lastResult && lastResult.result) {
        var res = lastResult.result;
        var errWords = Store.LS.get('errorWords', []);
        res.tokens.forEach(function (t) {
          if (t.expected && t.category !== 'correct' && !t.unattempted) errWords.push(t.expected.replace(/[^\w'-]/g, ''));
        });
        Store.LS.set('errorWords', Array.from(new Set(errWords.filter(Boolean))).slice(-60));
        var weak = Store.LS.get('weakKeys', {});
        res.tokens.forEach(function (t) {
          if (t.expected && t.typed && t.category === 'incorrect') {
            t.expected.toLowerCase().split('').forEach(function (ch, i) {
              if (t.typed.toLowerCase()[i] !== ch && /[a-z]/.test(ch)) weak[ch] = (weak[ch] || 0) + 1;
            });
          }
        });
        Store.LS.set('weakKeys', weak);
      }
    } catch (e) {}
    return origSave(attempt);
  };
  function whenIdle(fn) {
    if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 2500 });
    else setTimeout(fn, 600);
  }
  whenIdle(function () {
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      var hadController = !!navigator.serviceWorker.controller;
      var swVer = (window.NOVA_CONFIG && window.NOVA_CONFIG.version) || '';
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadController) return;
        try {
          if (sessionStorage.getItem('novaSwReloaded') === swVer) return;
          sessionStorage.setItem('novaSwReloaded', swVer);
        } catch (e) {}
        location.reload();
      });
      navigator.serviceWorker.register('sw.js')
        .then(function (reg) {
          if (!reg || !reg.update) return;
          reg.update();
        })
        .catch(function () {});
    }
    refreshSocialLinks();
  });
  if (Fest) { try { todayFestival = Fest.init(); } catch (e) {} }
  try { Store.pruneTestDetails(); } catch (e) {}
  renderSocialLinks();
  if (isLoggedIn()) {
    Store.heartbeat();
    if (Store.retryPendingAttempts) Store.retryPendingAttempts();
  }
  setInterval(function () { if (isLoggedIn() && !document.hidden) Store.heartbeat(); }, 120000); /* traffic: 2-min heartbeat */
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && isLoggedIn()) Store.heartbeat();
  });
  Store.handleRecoveryRedirect().then(function () {
    navigate();
    if (window.hideNovaSplash) window.hideNovaSplash();
  }).catch(function () {
    navigate();
    if (window.hideNovaSplash) window.hideNovaSplash();
  });
  })();
