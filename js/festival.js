/*
 * Nova Typing — festival / holiday greeting + theme system (v1.8.19, loading-screen greeting v1.8.21)
 * Developer: MrHCM (DAWAR MASOOD)
 *
 * Dawar ka idea: app open karte hi agar aaj New Year hai to
 * "Happy New Year 2027" with fireworks; 26 January Republic Day par
 * pura app tri-colour theme mein aur "Happy Republic Day"; isi tarah
 * har holiday par greeting + usi festival ke colours — site bilkul
 * new ideas par kaam karti lage.
 *
 * Pure logic (calendar, greeting, once-per-day) works in Node via
 * require() for tests; DOM parts (overlay, canvas, theme) only run
 * in the browser. No dependencies.
 *
 * Preview kisi bhi din (Dawar testing ke liye):
 *   https://nova-typing.vercel.app/?festival=republic-day
 *   https://nova-typing.vercel.app/?festival=new-year
 *   https://nova-typing.vercel.app/?festival=diwali   (etc, ids below)
 *   https://nova-typing.vercel.app/?festival=off      (band karne ke liye)
 * Preview mein greeting har load par dikhta hai (seen-flag ignore).
 * Normal students par iska koi asar nahi.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.NovaFestival = api;
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Festival definitions                                                */
  /* effect: fireworks | confetti | petals | snow | glow (diya/stars)   */
  /* colors: [primary, secondary, accent] — theme + particles dono ke   */
  /* liye. Wording neutral/inclusive hai, sirf greeting, koi preaching  */
  /* nahi.                                                               */
  /* ------------------------------------------------------------------ */
  var FESTIVALS = [
    { id: 'new-year', name: 'New Year', emoji: '🎆', effect: 'fireworks',
      greeting: 'Happy New Year {year}',
      message: 'Naya saal, nayi speed! May {year} bring you selection and success. Keep typing, keep shining. ✨',
      colors: ['#f59e0b', '#a855f7', '#ec4899'] },
    { id: 'makar-sankranti', name: 'Makar Sankranti', emoji: '🪁', effect: 'confetti',
      greeting: 'Happy Makar Sankranti',
      message: 'Patang ki tarah uncha udo — may your speed and success keep rising!',
      colors: ['#f97316', '#eab308', '#06b6d4'] },
    { id: 'republic-day', name: 'Republic Day', emoji: '🇮🇳', effect: 'fireworks',
      greeting: 'Happy Republic Day',
      message: '26 January — Jai Hind! Proud to be Indian. Aaj ki practice desh ke naam. 🇮🇳',
      colors: ['#f97316', '#ffffff', '#16a34a'] },
    { id: 'maha-shivratri', name: 'Maha Shivratri', emoji: '🕉️', effect: 'glow',
      greeting: 'Happy Maha Shivratri',
      message: 'Wishing you peace, focus and strength on Maha Shivratri.',
      colors: ['#6366f1', '#a855f7', '#f59e0b'] },
    { id: 'eid-fitr', name: 'Eid-ul-Fitr', emoji: '🌙', effect: 'glow',
      greeting: 'Eid Mubarak',
      message: 'Chaand Mubarak! Wishing you and your family joy, peace and success. 🌙',
      colors: ['#059669', '#f59e0b', '#34d399'] },
    { id: 'holi', name: 'Holi', emoji: '🎨', effect: 'confetti',
      greeting: 'Happy Holi',
      message: 'Rangon ka tyohar mubarak! May your life — and your typing speed — be full of colour. 🎨',
      colors: ['#ec4899', '#f59e0b', '#22c55e'] },
    { id: 'good-friday', name: 'Good Friday', emoji: '🕊️', effect: 'petals',
      greeting: 'Blessed Good Friday',
      message: 'Wishing you peace and blessings on Good Friday.',
      colors: ['#64748b', '#a78bfa', '#e2e8f0'] },
    { id: 'ram-navami', name: 'Ram Navami', emoji: '🏹', effect: 'petals',
      greeting: 'Happy Ram Navami',
      message: 'Wishing you strength, patience and success on Ram Navami.',
      colors: ['#f97316', '#f59e0b', '#dc2626'] },
    { id: 'ambedkar-jayanti', name: 'Ambedkar Jayanti', emoji: '📘', effect: 'confetti',
      greeting: 'Happy Ambedkar Jayanti',
      message: '“Educate, Agitate, Organize.” — Dr. B. R. Ambedkar. Padho, badho, selection lo!',
      colors: ['#2563eb', '#38bdf8', '#f59e0b'] },
    { id: 'mahavir-jayanti', name: 'Mahavir Jayanti', emoji: '🕊️', effect: 'petals',
      greeting: 'Happy Mahavir Jayanti',
      message: 'Wishing you peace and non-violence on Mahavir Jayanti.',
      colors: ['#f59e0b', '#f97316', '#ffffff'] },
    { id: 'labour-day', name: 'Labour Day', emoji: '🛠️', effect: 'confetti',
      greeting: 'Happy Labour Day',
      message: 'Mehnat karne walon ko salaam! Your hard work will pay off.',
      colors: ['#dc2626', '#f97316', '#f59e0b'] },
    { id: 'buddha-purnima', name: 'Buddha Purnima', emoji: '🪷', effect: 'petals',
      greeting: 'Happy Buddha Purnima',
      message: 'Wishing you calm focus — the secret of fast, accurate typing.',
      colors: ['#f59e0b', '#ec4899', '#a78bfa'] },
    { id: 'eid-adha', name: 'Eid-ul-Adha', emoji: '🌙', effect: 'glow',
      greeting: 'Eid Mubarak',
      message: 'Bakrid Mubarak! Wishing you and your family blessings and success. 🌙',
      colors: ['#059669', '#f59e0b', '#34d399'] },
    { id: 'independence-day', name: 'Independence Day', emoji: '🇮🇳', effect: 'fireworks',
      greeting: 'Happy Independence Day',
      message: '15 August — Jai Hind! Freedom, pride and hard work. Aaj ki practice desh ke naam. 🇮🇳',
      colors: ['#f97316', '#ffffff', '#16a34a'] },
    { id: 'milad-un-nabi', name: 'Milad-un-Nabi', emoji: '🌙', effect: 'glow',
      greeting: 'Milad-un-Nabi Mubarak',
      message: 'Wishing you peace and blessings on Milad-un-Nabi. 🌙',
      colors: ['#059669', '#f59e0b', '#34d399'] },
    { id: 'raksha-bandhan', name: 'Raksha Bandhan', emoji: '🧵', effect: 'petals',
      greeting: 'Happy Raksha Bandhan',
      message: 'Bhai-behen ke pyaar ka tyohar mubarak! Wishing your family happiness.',
      colors: ['#ec4899', '#f59e0b', '#a855f7'] },
    { id: 'janmashtami', name: 'Janmashtami', emoji: '🦚', effect: 'petals',
      greeting: 'Happy Janmashtami',
      message: 'Wishing you joy and success on Janmashtami. 🦚',
      colors: ['#2563eb', '#f59e0b', '#06b6d4'] },
    { id: 'teachers-day', name: "Teachers' Day", emoji: '🎓', effect: 'confetti',
      greeting: "Happy Teachers' Day",
      message: 'Teachers ko salaam! Seekhne ka safar hi selection ka raasta hai.',
      colors: ['#7c3aed', '#06b6d4', '#f59e0b'] },
    { id: 'ganesh-chaturthi', name: 'Ganesh Chaturthi', emoji: '🐘', effect: 'petals',
      greeting: 'Happy Ganesh Chaturthi',
      message: 'Ganpati Bappa Morya! May every obstacle in your path be removed.',
      colors: ['#f97316', '#dc2626', '#f59e0b'] },
    { id: 'onam', name: 'Onam', emoji: '🌼', effect: 'petals',
      greeting: 'Happy Onam',
      message: 'Wishing you prosperity and happiness on Onam. 🌼',
      colors: ['#eab308', '#22c55e', '#f97316'] },
    { id: 'gandhi-jayanti', name: 'Gandhi Jayanti', emoji: '🇮🇳', effect: 'petals',
      greeting: 'Happy Gandhi Jayanti',
      message: '2 October — Satya aur ahimsa ka din. Jai Hind! 🇮🇳',
      colors: ['#f97316', '#ffffff', '#16a34a'] },
    { id: 'dussehra', name: 'Dussehra', emoji: '🏹', effect: 'fireworks',
      greeting: 'Happy Dussehra',
      message: 'Burai par achhai ki jeet mubarak! May you conquer every exam. 🏹',
      colors: ['#f97316', '#dc2626', '#f59e0b'] },
    { id: 'diwali', name: 'Diwali', emoji: '🪔', effect: 'fireworks',
      greeting: 'Happy Diwali',
      message: 'Deepavali ki shubhkamnayein! May your life — and your result — shine bright. 🪔',
      colors: ['#f59e0b', '#a855f7', '#ec4899'] },
    { id: 'chhath', name: 'Chhath Puja', emoji: '🌅', effect: 'glow',
      greeting: 'Happy Chhath Puja',
      message: 'Wishing you and your family blessings on Chhath Puja. 🌅',
      colors: ['#f97316', '#eab308', '#06b6d4'] },
    { id: 'childrens-day', name: "Children's Day", emoji: '🎈', effect: 'confetti',
      greeting: "Happy Children's Day",
      message: 'Har student ke andar ka bachcha zinda rahe — curiosity hi speed hai! 🎈',
      colors: ['#06b6d4', '#ec4899', '#eab308'] },
    { id: 'guru-nanak', name: 'Guru Nanak Jayanti', emoji: '🪯', effect: 'glow',
      greeting: 'Happy Guru Nanak Jayanti',
      message: 'Gurpurab diyan lakh lakh vadhaiyan! Wishing you peace and prosperity.',
      colors: ['#f97316', '#f59e0b', '#ffffff'] },
    { id: 'christmas', name: 'Christmas', emoji: '🎄', effect: 'snow',
      greeting: 'Merry Christmas',
      message: 'Merry Christmas! Wishing you joy, warmth and a bright new year ahead. 🎄',
      colors: ['#dc2626', '#16a34a', '#f59e0b'] }
  ];

  /* Fixed-date holidays: har saal wahi date (month 1-12, day). */
  var FIXED = {
    '01-01': 'new-year',
    '01-14': 'makar-sankranti',
    '01-26': 'republic-day',
    '04-14': 'ambedkar-jayanti',
    '05-01': 'labour-day',
    '08-15': 'independence-day',
    '09-05': 'teachers-day',
    '10-02': 'gandhi-jayanti',
    '11-14': 'childrens-day',
    '12-25': 'christmas'
  };

  /* Movable festivals: lunar calendar se date har saal badalti hai.
     2027 dates Govt of India (DoPT) 2027 holiday list + panchang se
     verified hain (Eid chaand par depend — ek din aage/peeche ho
     sakti hai). 2028 dates best-known estimates hain, official list
     aane par yahan update kar dein. Naya saal add karna ho to bas ek
     aur year block daal dein — format 'YYYY-MM-DD': 'festival-id'. */
  var MOVABLE = {
    /* ---- 2027 (verified, DoPT list) ---- */
    '2027-03-06': 'maha-shivratri',
    '2027-03-10': 'eid-fitr',        /* chaand par depend, ±1 din */
    '2027-03-23': 'holi',
    '2027-03-26': 'good-friday',
    '2027-04-15': 'ram-navami',
    '2027-04-19': 'mahavir-jayanti',
    '2027-05-17': 'eid-adha',        /* chaand par depend, ±1 din */
    '2027-05-20': 'buddha-purnima',
    '2027-08-15': 'milad-un-nabi',   /* Independence Day se takraav — fixed jeetega */
    '2027-08-17': 'raksha-bandhan',
    '2027-08-25': 'janmashtami',
    '2027-09-04': 'ganesh-chaturthi',
    '2027-09-12': 'onam',
    '2027-10-09': 'dussehra',
    '2027-10-29': 'diwali',
    '2027-11-04': 'chhath',
    '2027-11-14': 'guru-nanak',      /* Children's Day se takraav — movable jeetega (neeche dekho) */
    /* ---- 2028 (estimates — official list par confirm karein) ---- */
    '2028-02-23': 'maha-shivratri',
    '2028-02-27': 'eid-fitr',
    '2028-03-11': 'holi',
    '2028-04-03': 'ram-navami',
    '2028-04-07': 'mahavir-jayanti',
    '2028-04-14': 'good-friday',
    '2028-05-06': 'eid-adha',
    '2028-05-08': 'buddha-purnima',
    '2028-08-04': 'milad-un-nabi',
    '2028-08-05': 'raksha-bandhan',
    '2028-08-13': 'janmashtami',
    '2028-08-23': 'ganesh-chaturthi',
    '2028-09-27': 'dussehra',
    '2028-10-17': 'diwali',
    '2028-10-23': 'chhath',
    '2028-11-02': 'guru-nanak'
  };

  /* Takraav (same day 2 festivals) par kaun jeetega: national fixed
     days (Republic/Independence/Gandhi) sabse upar, phir movable
     festival, phir baaki fixed. */
  var NATIONAL = { 'republic-day': 1, 'independence-day': 1, 'gandhi-jayanti': 1, 'new-year': 1 };

  var BY_ID = {};
  FESTIVALS.forEach(function (f) { BY_ID[f.id] = f; });

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function festivalById(id) { return BY_ID[id] || null; }

  /* Aaj ka festival (student ke local date par), ya null. */
  function festivalForDate(date) {
    date = date || new Date();
    var movable = MOVABLE[dateKey(date)] || null;
    var fixed = FIXED[pad(date.getMonth() + 1) + '-' + pad(date.getDate())] || null;
    var id = null;
    if (fixed && NATIONAL[fixed]) id = fixed;
    else if (movable) id = movable;
    else id = fixed;
    return id ? BY_ID[id] : null;
  }

  function fillYear(text, date) {
    return String(text || '').replace(/\{year\}/g, String((date || new Date()).getFullYear()));
  }
  function greetingFor(festival, date) {
    return festival ? fillYear(festival.greeting, date) : '';
  }
  function messageFor(festival, date) {
    return festival ? fillYear(festival.message, date) : '';
  }

  /* Greeting overlay din mein sirf ek baar: seen flag isi key par. */
  function seenKey(festival, date) {
    return 'nova_festival_seen_' + festival.id + '_' + dateKey(date || new Date());
  }
  function shouldShowGreeting(festival, date, seenValue, isPreview) {
    if (!festival) return false;
    if (isPreview) return true;      /* Dawar preview: har load par */
    return !seenValue;               /* pehle dekh liya to dobara nahi */
  }

  /* Loading screen greeting (v1.8.21): khaas din par greeting app
     khulte hi loading screen mein aata hai (Happy New Year 🎊 +
     fireworks peeche). Loading mein dikh gaya = seen, isliye uske
     baad alag overlay dobara NAHI aata (double greeting nahi).
     Splash kisi wajah se pehle hi band ho gaya ho to purana overlay
     fallback hai (din mein ek baar). Preview loading mein bhi dikhta
     hai aur seen-flag nahi lagata. */
  function loadingGreeting(festival, date) {
    if (!festival) return null;
    return { emoji: festival.emoji,
      greeting: greetingFor(festival, date) + ' ' + festival.emoji,
      message: messageFor(festival, date), effect: festival.effect,
      colors: festival.colors.slice() };
  }
  function greetingPlacement(festival, splashPresent, seenValue, isPreview) {
    if (!festival) return null;
    if (splashPresent) return 'loading';   /* greeting loading mein hi */
    return shouldShowGreeting(festival, null, seenValue, isPreview) ? 'overlay' : null;
  }

  /* ?festival=<id|off> preview hook (query string se). */
  function previewFromSearch(search) {
    var m = /[?&]festival=([a-z0-9-]+)/i.exec(String(search || ''));
    if (!m) return null;
    var id = m[1].toLowerCase();
    if (id === 'off' || id === 'none') return 'off';
    return BY_ID[id] ? id : null;
  }

  /* ------------------------------------------------------------------ */
  /* Browser-only: theme + greeting overlay + particle canvas            */
  /* ------------------------------------------------------------------ */
  var isBrowser = typeof document !== 'undefined';

  function applyTheme(festival) {
    if (!isBrowser) return;
    var rootEl = document.documentElement;
    if (!festival) {
      rootEl.removeAttribute('data-festival');
      rootEl.style.removeProperty('--fest-1');
      rootEl.style.removeProperty('--fest-2');
      rootEl.style.removeProperty('--fest-3');
      return;
    }
    rootEl.setAttribute('data-festival', festival.id);
    rootEl.style.setProperty('--fest-1', festival.colors[0]);
    rootEl.style.setProperty('--fest-2', festival.colors[1]);
    rootEl.style.setProperty('--fest-3', festival.colors[2]);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;')
      .replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* Home par chhota banner — overlay dekhne ke baad bhi pura din
     theme + greeting yaad rahe. */
  function bannerHtml(festival, date) {
    if (!festival) return '';
    return '<div class="festival-banner" role="status">' +
      '<span class="festival-banner-emoji" aria-hidden="true">' + festival.emoji + '</span>' +
      '<span class="festival-banner-text"><strong>' + esc(greetingFor(festival, date)) + '!</strong> ' +
      esc(messageFor(festival, date)) + '</span></div>';
  }

  /* Halka particle canvas: fireworks / confetti / petals / snow / glow.
     ~4 second chalta hai, phir khud band — battery-light.
     prefers-reduced-motion par canvas bilkul nahi banta. */
  function startParticles(canvas, festival) {
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return function () {};
    var W = canvas.width = window.innerWidth;
    var H = canvas.height = window.innerHeight;
    var colors = festival.colors;
    var parts = [], rockets = [], raf = 0, stopped = false;
    var start = Date.now(), DURATION = 4200;
    function rand(a, b) { return a + Math.random() * (b - a); }
    function pick() { return colors[Math.floor(Math.random() * colors.length)]; }

    function burst(x, y) {
      var n = 34, base = pick(); /* perf: kam particles, same maza */
      for (var i = 0; i < n; i++) {
        var ang = (Math.PI * 2 * i) / n + rand(-0.06, 0.06);
        var sp = rand(1.6, 5.2);
        parts.push({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
          life: 1, decay: rand(0.008, 0.016), size: rand(1.6, 3.2),
          color: Math.random() < 0.7 ? base : pick(), grav: 0.045, shape: 'dot' });
      }
    }
    function spawnFalling(shape) {
      parts.push({ x: rand(0, W), y: rand(-30, -6), vx: rand(-0.7, 0.7),
        vy: rand(1.1, 2.6), life: 1, decay: 0.0016, size: rand(4, 9),
        color: pick(), grav: 0.004, shape: shape, rot: rand(0, 6.28), vr: rand(-0.08, 0.08) });
    }
    function spawnGlow() {
      parts.push({ x: rand(0, W), y: H + 8, vx: rand(-0.35, 0.35),
        vy: rand(-1.7, -0.8), life: 1, decay: rand(0.004, 0.009),
        size: rand(2, 4.6), color: pick(), grav: -0.002, shape: 'glow' });
    }

    var lastLaunch = 0, lastSpawn = 0;
    function frame() {
      if (stopped || (canvas.isConnected === false)) return; /* splash band = canvas band */
      var now = Date.now(), elapsed = now - start;
      ctx.clearRect(0, 0, W, H);
      if (elapsed < DURATION) {
        if (festival.effect === 'fireworks' && now - lastLaunch > 480) {
          lastLaunch = now;
          rockets.push({ x: rand(W * 0.14, W * 0.86), y: H + 6,
            vy: rand(-11.5, -9), targetY: rand(H * 0.16, H * 0.46), color: pick() });
        } else if (festival.effect !== 'fireworks' && now - lastSpawn > 46) {
          lastSpawn = now;
          for (var s = 0; s < 3; s++) {
            if (festival.effect === 'glow') spawnGlow();
            else spawnFalling(festival.effect === 'snow' ? 'snow'
              : festival.effect === 'petals' ? 'petal' : 'confetti');
          }
        }
      }
      rockets = rockets.filter(function (r) {
        r.y += r.vy; r.vy += 0.16;
        ctx.globalAlpha = 1; ctx.fillStyle = r.color;
        ctx.beginPath(); ctx.arc(r.x, r.y, 2.6, 0, 6.29); ctx.fill();
        if (r.y <= r.targetY || r.vy >= -1.5) { burst(r.x, r.y); return false; }
        return true;
      });
      parts = parts.filter(function (p) {
        p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.life -= p.decay;
        if (p.rot != null) p.rot += p.vr;
        if (p.life <= 0 || p.y > H + 24 || p.y < -40) return false;
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;
        if (p.shape === 'confetti') {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore();
        } else if (p.shape === 'petal') {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.beginPath(); ctx.ellipse(0, 0, p.size / 2, p.size / 3.4, 0, 0, 6.29);
          ctx.fill(); ctx.restore();
        } else {
          /* shadowBlur har particle par GPU-heavy hai — glow ke liye
             bada halka circle hi kaafi hai (perf v1.8.20). */
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (p.shape === 'snow' ? 0.55 : p.shape === 'glow' ? 1.7 : 1), 0, 6.29);
          ctx.fill();
        }
        return true;
      });
      ctx.globalAlpha = 1;
      if (elapsed < DURATION + 1600 && (parts.length || rockets.length || elapsed < DURATION)) {
        raf = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, W, H);
      }
    }
    raf = requestAnimationFrame(frame);
    return function stop() {
      stopped = true;
      if (raf) cancelAnimationFrame(raf);
      try { ctx.clearRect(0, 0, W, H); } catch (e) {}
    };
  }

  /* Full-screen greeting overlay: tap / button / auto (5s) se band.
     Login kabhi block nahi hota — zyada se zyada kuch second. */
  function showGreeting(festival, date, onClose) {
    if (!isBrowser || !festival) return null;
    var old = document.getElementById('festivalOverlay');
    if (old) old.remove();
    var reduced = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var dateText = (date || new Date()).toLocaleDateString('en-IN',
      { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    var el = document.createElement('div');
    el.id = 'festivalOverlay';
    el.className = 'festival-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', greetingFor(festival, date));
    el.innerHTML =
      (reduced ? '' : '<canvas class="festival-canvas" aria-hidden="true"></canvas>') +
      '<div class="festival-card">' +
        '<div class="festival-emoji" aria-hidden="true">' + festival.emoji + '</div>' +
        '<h2 class="festival-greeting">' + esc(greetingFor(festival, date)) + '!</h2>' +
        '<p class="festival-date">' + esc(dateText) + '</p>' +
        '<p class="festival-message">' + esc(messageFor(festival, date)) + '</p>' +
        '<button type="button" class="btn btn-primary festival-enter" id="festivalEnter">Start Typing →</button>' +
        '<p class="festival-brand">Nova Typing · Free for every aspirant</p>' +
      '</div>';
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('festival-show'); });

    var stopParticles = function () {};
    var canvas = el.querySelector('.festival-canvas');
    if (canvas && !reduced) {
      try { stopParticles = startParticles(canvas, festival); } catch (e) {}
    }
    var closed = false;
    function close() {
      if (closed) return; closed = true;
      stopParticles();
      el.classList.remove('festival-show');
      setTimeout(function () { el.remove(); }, reduced ? 0 : 380);
      if (onClose) onClose();
    }
    el.addEventListener('click', close);
    var btn = el.querySelector('#festivalEnter');
    if (btn) { btn.focus(); }
    setTimeout(close, 5600); /* auto-dismiss: student kabhi atke nahi */
    return close;
  }

  /* Festival greeting loading screen ke andar: greeting + message +
     festival rang + peeche particles (fireworks/diya glow/etc.).
     Splash abhi screen par ho tabhi true; warna false (overlay
     fallback init sambhalta hai). */
  function showInSplash(festival, date) {
    if (!isBrowser || !festival) return false;
    var splash = document.getElementById('novaSplash');
    if (!splash || splash.classList.contains('splash-hide')) return false;
    var info = loadingGreeting(festival, date);
    /* v1.8.31 (Dawar): festival/New Year pehla view 5-6 second —
       splash ko 5.5s tak rakho (tap-skip 1s baad phir bhi chalega,
       reduced-motion par splash khud chhota rakhta hai). Preview
       ?festival=new-year bhi yahin se aata hai, wahi duration. */
    try {
      if (window.NovaSplash && window.NovaSplash.extendFestival) {
        window.NovaSplash.extendFestival(5500);
      }
    } catch (e) {}
    splash.classList.add('festival');
    splash.setAttribute('data-festival', festival.id);
    splash.style.setProperty('--fest-1', festival.colors[0]);
    splash.style.setProperty('--fest-2', festival.colors[1]);
    splash.style.setProperty('--fest-3', festival.colors[2]);
    var g = document.getElementById('splashGreeting');
    if (g) g.textContent = info.greeting + ' 🎊';
    var sub = document.getElementById('splashSub');
    if (sub) sub.textContent = info.message;
    var reduced = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && !splash.querySelector('.splash-canvas')) {
      var canvas = document.createElement('canvas');
      canvas.className = 'splash-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      splash.insertBefore(canvas, splash.firstChild);
      try { startParticles(canvas, festival); } catch (e) {}
    }
    return true;
  }

  /* App open par ek baar chalao: theme lagao + (agar aaj festival hai
     aur pehle nahi dekha) greeting overlay dikhao.
     opts: { date, search, storage } — tests/preview ke liye. */
  function init(opts) {
    opts = opts || {};
    var date = opts.date || new Date();
    var search = opts.search != null ? opts.search
      : (isBrowser ? window.location.search : '');
    var preview = previewFromSearch(search);
    if (!preview && isBrowser) {
      try { preview = previewFromSearch('?festival=' +
        (window.localStorage.getItem('nova_festival_preview') || '')); } catch (e) {}
    }
    if (preview === 'off') { applyTheme(null); return null; }
    var festival = preview ? BY_ID[preview] : festivalForDate(date);
    if (!festival) { applyTheme(null); return null; }
    applyTheme(festival);
    if (isBrowser) {
      var seen = null;
      try { seen = window.localStorage.getItem(seenKey(festival, date)); } catch (e) {}
      var splash = document.getElementById('novaSplash');
      var splashPresent = !!(splash && !splash.classList.contains('splash-hide'));
      var placement = greetingPlacement(festival, splashPresent, seen, !!preview);
      if (placement === 'loading' && showInSplash(festival, date)) {
        /* Loading mein greeting dikh gaya = seen; overlay dobara nahi. */
        if (!preview) {
          try { window.localStorage.setItem(seenKey(festival, date), '1'); } catch (e) {}
        }
      } else if (placement === 'overlay' || placement === 'loading') {
        /* Splash pehle band ho gaya (slow JS) — purana overlay, ek baar. */
        if (shouldShowGreeting(festival, date, seen, !!preview)) {
          setTimeout(function () {
            showGreeting(festival, date, function () {
              if (!preview) {
                try { window.localStorage.setItem(seenKey(festival, date), '1'); } catch (e) {}
              }
            });
          }, 350);
        }
      }
    }
    return festival;
  }

  return {
    FESTIVALS: FESTIVALS,
    FIXED: FIXED,
    MOVABLE: MOVABLE,
    festivalForDate: festivalForDate,
    festivalById: festivalById,
    greetingFor: greetingFor,
    messageFor: messageFor,
    seenKey: seenKey,
    shouldShowGreeting: shouldShowGreeting,
    previewFromSearch: previewFromSearch,
    applyTheme: applyTheme,
    bannerHtml: bannerHtml,
    loadingGreeting: loadingGreeting,
    greetingPlacement: greetingPlacement,
    showInSplash: showInSplash,
    showGreeting: showGreeting,
    init: init
  };
});
