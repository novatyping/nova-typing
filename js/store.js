/* Nova Typing — data layer.
   Works fully offline/local (localStorage) out of the box.
   When Supabase URL + anon key are added in js/config.js, login, profile,
   attempts, notices and live rooms use Supabase Auth + Postgres + Realtime,
   so a student can log in from anywhere. See supabase/schema.sql + README. */
(function (global) {
  'use strict';
  var CFG = global.NOVA_CONFIG || {};
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('nova_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('nova_' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem('nova_' + k); } catch (e) {} }
  };

  function hash(str) { // simple non-crypto hash for local-only PIN/password storage
    var h = 5381; str = String(str);
    for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
    return 'h' + h.toString(36);
  }
  function uid() { return 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function validatePassword(password) {
    password = String(password || '');
    if (password.length < 8) return 'Password must be at least 8 characters.';
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return 'Password must contain at least one letter and one number.';
    return '';
  }
  /* Local-mode recovery code: shown once to the student at signup, only its
     hash is stored. Used by the forgot-password fallback on this device
     until Supabase email reset is connected. One-time: a successful reset
     issues a fresh code. */
  function makeRecoveryCode() {
    var alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no look-alike 0/O/1/I/L
    var bytes = new Uint8Array(12);
    if (global.crypto && global.crypto.getRandomValues) global.crypto.getRandomValues(bytes);
    else for (var i = 0; i < 12; i++) bytes[i] = Math.floor(Math.random() * 256);
    var out = '';
    for (var j = 0; j < 12; j++) { if (j && j % 4 === 0) out += '-'; out += alphabet[bytes[j] % alphabet.length]; }
    return out;
  }
  function normalizeCode(code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

  /* ---------- live room codes ----------
     Canonical form: NOVA-123456 (older rooms: NOVA-1234).
     Guests type/paste the code in many shapes — lowercase, no dash, only
     digits, the full invite text, or the share link (#/live/NOVA-123456).
     normalizeRoomCode accepts all of them and returns '' when there is no
     usable code, so join never queries the database with a mangled code. */
  function normalizeRoomCode(input) {
    var s = String(input || '').trim().toUpperCase();
    if (!s) return '';
    var m = s.match(/NOVA[-\s_]?(\d{4,6})(?!\d)/);
    if (m) return 'NOVA-' + m[1];
    if (/^\d{4,6}$/.test(s)) return 'NOVA-' + s;
    var runs = s.match(/\d+/g) || [];
    var groups = runs.filter(function (g) { return g.length >= 4 && g.length <= 6; });
    if (groups.length === 1 && runs.length === 1) return 'NOVA-' + groups[0];
    return '';
  }
  function makeRoomCode() {
    return 'NOVA-' + Math.floor(100000 + Math.random() * 900000);
  }
  /* Stable per-device id so a student is one participant row per room,
     even after refresh/rejoin. */
  function clientId() {
    var id = LS.get('client_id', '');
    if (!id) { id = uid(); LS.set('client_id', id); }
    return id;
  }
  function roomError(kind, message) {
    var e = new Error(message); e.kind = kind; return e;
  }
  function recoveryHash(email, code) { return hash(String(email).toLowerCase() + ':' + normalizeCode(code)); }
  function todayStr(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  var supa = null, supaReady = null;
  function supabaseConfigured() { return !!(CFG.supabaseUrl && CFG.supabaseAnonKey); }
  function loadSupabase() {
    if (!supabaseConfigured()) return Promise.resolve(null);
    if (supaReady) return supaReady;
    supaReady = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
      s.onload = function () {
        // detectSessionInUrl off: the app itself handles the password-reset
        // redirect link (tokens arrive in the URL hash, which is also our
        // router), then routes to the set-new-password screen.
        try { supa = global.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { detectSessionInUrl: false } }); } catch (e) { supa = null; }
        resolve(supa);
      };
      s.onerror = function () { supaReady = null; resolve(null); }; // allow retry after a transient CDN/network failure
      document.head.appendChild(s);
    });
    return supaReady;
  }

  /* ---------- session / profile ---------- */
  function currentUser() {
    var u = LS.get('session', null); // {id,name,email,guest,avatar}
    // Login-first (30 Dec 2026): an old guest session no longer opens the
    // app. Guest attempts stay stored and are claimed by the first real
    // account that logs in on this device, so no history is lost.
    return (u && !u.guest && u.id && u.id !== 'guest') ? u : null;
  }
  function claimGuestAttempts(userId) {
    var all = LS.get('attempts', []), changed = false;
    all.forEach(function (a) { if (a.userId === 'guest') { a.userId = userId; changed = true; } });
    if (changed) LS.set('attempts', all);
  }
  function setSession(u) { if (u) LS.set('session', u); else LS.del('session'); }

  function localUsers() { return LS.get('users', {}); }
  function saveLocalUsers(u) { LS.set('users', u); }

  function ownerEmail() { return String(CFG.ownerEmail || '').trim().toLowerCase(); }
  function isOwner(u) {
    u = u || currentUser();
    return !!(u && ownerEmail() && String(u.email || '').trim().toLowerCase() === ownerEmail());
  }

  /* ---------- social links (owner-managed) ----------
     Defaults come from js/config.js. The owner account can replace all
     three links from Profile; they are stored in Supabase site_settings
     (key/value) so every student fetches the latest links on load.
     Until the updated schema.sql has been run (site_settings table
     missing), saving falls back to this device's localStorage and the
     UI says so clearly. Empty value = "Coming soon" for that button. */
  var SOCIAL_KEYS = { youtube: 'social_youtube', telegram: 'social_telegram', whatsapp: 'social_whatsapp' };
  function socialError(label, hint) {
    return new Error(label + ' link sahi nahi hai. ' + hint);
  }
  function parseSocialUrl(s) {
    var v = String(s || '').trim();
    if (/^www\./i.test(v)) v = 'https://' + v;
    if (!/^https?:\/\//i.test(v)) return null;
    try { return new URL(v); } catch (e) { return null; }
  }
  /* Normalize one owner-entered social value to a safe https URL.
     Accepts full links plus the short forms students/owner actually type:
     YouTube @handle, Telegram @name, WhatsApp plain phone number.
     Returns '' for empty (Coming soon); throws with a clear message for
     anything that is not that platform's link (no javascript:/other
     sites can ever reach an href). */
  function normalizeSocialLink(kind, input) {
    var s = String(input == null ? '' : input).trim();
    if (!s) return '';
    if (kind === 'youtube') {
      var handle = s.replace(/^@/, '');
      if (/^[\w][\w.-]{2,29}$/.test(handle) && s.indexOf('/') < 0 && s.indexOf('.com') < 0) {
        return 'https://youtube.com/@' + handle;
      }
      var yu = parseSocialUrl(s.replace(/^(youtube\.com|youtu\.be)\//i, 'https://$1/'));
      if (yu && /^(www\.|m\.)?youtube\.com$/i.test(yu.hostname) && yu.pathname.length > 1) {
        return 'https://youtube.com' + yu.pathname + yu.search;
      }
      if (yu && /^youtu\.be$/i.test(yu.hostname) && yu.pathname.length > 1) {
        return 'https://youtu.be' + yu.pathname + yu.search;
      }
      throw socialError('YouTube', 'Example: @upcominghcm ya https://youtube.com/@upcominghcm');
    }
    if (kind === 'telegram') {
      var name = s.replace(/^@/, '');
      if (/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(name) && s.indexOf('/') < 0) {
        return 'https://t.me/' + name;
      }
      var tu = parseSocialUrl(s.replace(/^(t\.me|telegram\.me)\//i, 'https://$1/'));
      if (tu && /^(t\.me|telegram\.me)$/i.test(tu.hostname) && tu.pathname.length > 1) {
        return 'https://t.me' + tu.pathname + tu.search;
      }
      throw socialError('Telegram', 'Example: @novatypingtelegramchannel ya https://t.me/novatypingtelegramchannel');
    }
    if (kind === 'whatsapp') {
      var wu = parseSocialUrl(s.replace(/^(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|whatsapp\.com)\//i, 'https://$1/'));
      if (wu && /^wa\.me$/i.test(wu.hostname)) {
        var waDigits = wu.pathname.replace(/\D/g, '');
        if (waDigits.length >= 7 && waDigits.length <= 15) return 'https://wa.me/' + waDigits + wu.search;
        throw socialError('WhatsApp', 'wa.me link mein country code ke saath number hona chahiye.');
      }
      if (wu && /^(api\.whatsapp\.com|chat\.whatsapp\.com|whatsapp\.com)$/i.test(wu.hostname) && wu.pathname.length > 1) {
        return 'https://' + wu.hostname.toLowerCase() + wu.pathname + wu.search;
      }
      if (/^\+?[\d\s()-]+$/.test(s)) {
        var digits = s.replace(/\D/g, '');
        if (digits.length === 10 && /^[6-9]/.test(digits)) digits = '91' + digits; // Indian mobile without country code
        else if (digits.length === 11 && digits.charAt(0) === '0') digits = '91' + digits.slice(1);
        if (digits.length >= 7 && digits.length <= 15) return 'https://wa.me/' + digits;
      }
      throw socialError('WhatsApp', 'Example: 919876543210, +91 98765 43210 ya https://wa.me/919876543210');
    }
    throw new Error('Unknown social link: ' + kind);
  }
  function normalizeSocialLinks(input) {
    input = input || {};
    return {
      youtube: normalizeSocialLink('youtube', input.youtube),
      telegram: normalizeSocialLink('telegram', input.telegram),
      whatsapp: normalizeSocialLink('whatsapp', input.whatsapp)
    };
  }
  function defaultSocialLinks() {
    var out = { youtube: 'https://youtube.com/@upcominghcm', telegram: 'https://t.me/novatypingtelegramchannel', whatsapp: '' };
    ['youtube', 'telegram', 'whatsapp'].forEach(function (k) {
      if (!String(CFG[k] || '').trim()) return; // empty config = keep built-in default / Coming soon
      try { out[k] = normalizeSocialLink(k, CFG[k]); } catch (e) { /* keep built-in default */ }
    });
    return out;
  }
  function mergeSocialLinks(base, patch) {
    var out = { youtube: base.youtube, telegram: base.telegram, whatsapp: base.whatsapp };
    if (patch) ['youtube', 'telegram', 'whatsapp'].forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(patch, k)) {
        try { out[k] = normalizeSocialLink(k, patch[k]); } catch (e) { /* ignore a bad stored value */ }
      }
    });
    return out;
  }


  /* Parse a Supabase password-recovery redirect in every shape it can
     arrive in. Our redirectTo already contains the app route
     (#/reset-password), so Supabase appends its tokens after a SECOND
     '#':  .../#/reset-password#access_token=...&type=recovery
     A plain URLSearchParams(location.hash) misses those tokens and the
     router then bounces the student to Login (reported 2026-12-30).
     Also handles plain #access_token=..., ?code=... and error links. */
  function parseRecoveryParams(hash, search) {
    var out = {};
    var candidates = [];
    function add(str) { if (str) candidates.push(String(str)); }
    add(String(search || '').replace(/^\?/, ''));
    var h = String(hash || '').replace(/^#/, '');
    h.split('#').forEach(function (seg) {
      add(seg);
      if (seg.indexOf('?') >= 0) add(seg.split('?').pop());
    });
    var m = h.match(/(access_token|refresh_token|type|code|error|error_code|error_description)=[\s\S]*$/);
    if (m) add(m[0]);
    candidates.forEach(function (c) {
      try {
        new URLSearchParams(c).forEach(function (v, k) {
          if (['access_token','refresh_token','type','code','error','error_code','error_description'].indexOf(k) >= 0 && !out[k]) out[k] = v;
        });
      } catch (e) {}
    });
    return out;
  }

  /* Test-detail retention (v1.8.27, Dawar): full analysis detail sirf
     aaj ke din ke liye local rehti hai; kal hote hi auto-delete, taaki
     phone space na bhare. Permanent summary (attempts) + graph bane
     rehte hain. Cap: max 30 details / ~1.2MB, newest pehle. */
  var DETAIL_MAX_COUNT = 30, DETAIL_MAX_BYTES = 1200000;
  function pruneDetailMap(map, today, maxCount, maxBytes) {
    var list = Object.keys(map || {}).map(function (k) { return map[k]; })
      .filter(function (d) { return d && d.id && d.day === today; })
      .sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    var out = {}, bytes = 2;
    for (var i = 0; i < list.length && i < (maxCount || DETAIL_MAX_COUNT); i++) {
      var n = JSON.stringify(list[i]).length + list[i].id.length + 4;
      if (i > 0 && bytes + n > (maxBytes || DETAIL_MAX_BYTES)) break;
      out[list[i].id] = list[i]; bytes += n;
    }
    return out;
  }

  var Store = {
    LS: LS, hash: hash, uid: uid, todayStr: todayStr,
    ownerEmail: ownerEmail,
    isOwner: isOwner,
    supabaseConfigured: supabaseConfigured,
    loadSupabase: loadSupabase,
    supa: function () { return supa; },
    currentUser: currentUser,

    guestLogin: function () {
      // Removed by developer decision: all features open after login only.
      return Promise.reject(new Error('Please create your free account or log in to use Nova Typing.'));
    },
    hasLocalAccounts: function () { return Object.keys(localUsers()).length > 0; },
    logout: function () {
      setSession(null);
      return loadSupabase().then(function (sb) { if (sb) return sb.auth.signOut(); });
    },

    validatePassword: validatePassword,

    signUp: function (name, email, password) {
      email = String(email || '').trim().toLowerCase();
      var pwErr = validatePassword(password);
      if (pwErr) return Promise.reject(new Error(pwErr));
      return loadSupabase().then(function (sb) {
        if (supabaseConfigured() && !sb) throw new Error('Cloud login could not load. Check your internet connection and try again.');
        if (sb) {
          return sb.auth.signUp({ email: email, password: password, options: { data: { name: name } } }).then(function (r) {
            if (r.error) throw new Error(r.error.message);
            var id = r.data.user && r.data.user.id;
            // Confirm-email is OFF on the live project, so signup returns an
            // instant session. Only open the app when that session exists;
            // a user record without a session still needs email confirmation.
            if (id && r.data.session) return sb.from('profiles').upsert({ id: id, name: name, email: email }).then(function () {
              var u = { id: id, name: name, email: email, guest: false, avatar: '' };
              claimGuestAttempts(id); setSession(u); Store.recordLogin(); return u;
            });
            throw new Error('Check your email to confirm your account, then log in.');
          });
        }
        var users = localUsers();
        if (users[email]) throw new Error('Account already exists. Please log in.');
        var code = makeRecoveryCode();
        var u = { id: uid(), name: name, email: email, pass: hash(password), avatar: '', createdAt: Date.now(), recoveryHash: recoveryHash(email, code) };
        users[email] = u; saveLocalUsers(users);
        var sess = { id: u.id, name: u.name, email: u.email, guest: false, avatar: '' };
        claimGuestAttempts(u.id); setSession(sess);
        sess.recoveryCode = code; // shown once by the UI, never stored in session
        return sess;
      });
    },

    signIn: function (email, password) {
      email = String(email || '').trim().toLowerCase();
      return loadSupabase().then(function (sb) {
        if (supabaseConfigured() && !sb) throw new Error('Cloud login could not load. Check your internet connection and try again.');
        if (sb) {
          return sb.auth.signInWithPassword({ email: email, password: password }).then(function (r) {
            if (r.error) throw new Error(r.error.message);
            var user = r.data.user;
            return sb.from('profiles').select('*').eq('id', user.id).single().then(function (p) {
              var prof = p.data || {};
              var u = { id: user.id, name: prof.name || (user.user_metadata && user.user_metadata.name) || email.split('@')[0], email: email, guest: false, avatar: prof.avatar || '' };
              claimGuestAttempts(user.id); setSession(u); Store.recordLogin(); return u;
            });
          });
        }
        var users = localUsers();
        var u = users[email];
        if (!u || u.pass !== hash(password)) throw new Error('Wrong email or password.');
        var sess = { id: u.id, name: u.name, email: u.email, guest: false, avatar: u.avatar || '' };
        claimGuestAttempts(u.id); setSession(sess); return sess;
      });
    },

    /* ---------- forgot password ----------
       Cloud mode (Supabase keys in js/config.js): student enters registered
       email -> Supabase sends a reset link -> link opens this site at
       #/reset-password -> student sets a new password -> back to login.
       Local mode (no keys yet): email cannot be sent from a static site, so
       the clearly-labelled fallback is the one-time recovery code shown at
       signup. Responses never reveal whether an email is registered. */
    requestPasswordReset: function (email) {
      email = String(email || '').trim().toLowerCase();
      if (!supabaseConfigured()) return Promise.resolve({ mode: 'local' });
      var redirectTo = global.location.origin + global.location.pathname + '#/reset-password';
      return loadSupabase().then(function (sb) {
        if (!sb) throw new Error('Password reset could not load. Check your internet connection and try again.');
        // Generic outcome either way: never confirm/deny the account exists.
        return sb.auth.resetPasswordForEmail(email, { redirectTo: redirectTo })
          .then(function () { return { mode: 'email' }; })
          .catch(function () { return { mode: 'email' }; });
      });
    },

    resetPasswordWithRecoveryCode: function (email, code, newPassword) {
      email = String(email || '').trim().toLowerCase();
      var pwErr = validatePassword(newPassword);
      if (pwErr) return Promise.reject(new Error(pwErr));
      if (supabaseConfigured()) return Promise.reject(new Error('Use the password reset link sent to your email.'));
      var attempts = LS.get('resetAttempts', {});
      var rec = attempts[email] || { count: 0, until: 0 };
      if (rec.until > Date.now()) return Promise.reject(new Error('Too many wrong attempts. Please wait 15 minutes and try again.'));
      var users = localUsers();
      var u = users[email];
      if (!u || !u.recoveryHash || u.recoveryHash !== recoveryHash(email, code)) {
        rec.count += 1;
        if (rec.count >= 5) { rec.count = 0; rec.until = Date.now() + 15 * 60 * 1000; }
        attempts[email] = rec; LS.set('resetAttempts', attempts);
        return Promise.reject(new Error('Email or recovery code is incorrect.'));
      }
      delete attempts[email]; LS.set('resetAttempts', attempts);
      u.pass = hash(newPassword);
      var fresh = makeRecoveryCode(); // old code is one-time; issue a new one
      u.recoveryHash = recoveryHash(email, fresh);
      users[email] = u; saveLocalUsers(users);
      setSession(null);
      return Promise.resolve({ recoveryCode: fresh });
    },

    hasRecoveryCode: function () {
      var sess = currentUser(); if (!sess) return false;
      var u = localUsers()[sess.email];
      return !!(u && u.recoveryHash);
    },
    regenerateRecoveryCode: function () {
      var sess = currentUser();
      if (!sess) return Promise.reject(new Error('Please log in first.'));
      if (supabaseConfigured()) return Promise.reject(new Error('Password reset works through your email link.'));
      var users = localUsers();
      if (!users[sess.email]) return Promise.reject(new Error('Account not found on this device.'));
      var code = makeRecoveryCode();
      users[sess.email].recoveryHash = recoveryHash(sess.email, code);
      saveLocalUsers(users);
      return Promise.resolve({ recoveryCode: code });
    },

    /* Email reset link landing: Supabase redirects back with tokens in the
       URL hash (#access_token=...&type=recovery) or a PKCE ?code= param.
       Establish the recovery session, clean the URL, route to the
       set-new-password screen. Resolves true if a recovery link was found. */
    _recoverySession: false,
    hasRecoverySession: function () { return Store._recoverySession; },
    handleRecoveryRedirect: function () {
      var rp = parseRecoveryParams(global.location.hash, global.location.search);
      var isRecovery = rp.type === 'recovery';
      var accessToken = rp.access_token, refreshToken = rp.refresh_token;
      var code = rp.code;
      if (!isRecovery && !accessToken && !code && !rp.error && !rp.error_code) return Promise.resolve(false);
      if (!supabaseConfigured()) {
        history.replaceState(null, '', global.location.pathname + '#/reset-password');
        return Promise.resolve(true); // screen explains the link cannot work yet
      }
      return loadSupabase().then(function (sb) {
        var done = function (ok) {
          Store._recoverySession = !!ok;
          history.replaceState(null, '', global.location.pathname + '#/reset-password');
          return true;
        };
        if (!sb) return done(false);
        if (rp.error || rp.error_code) return done(false);
        if (accessToken && refreshToken) {
          return sb.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
            .then(function (r) { return done(!r.error); }).catch(function () { return done(false); });
        }
        if (code) {
          return sb.auth.exchangeCodeForSession(code)
            .then(function (r) { return done(!r.error); }).catch(function () { return done(false); });
        }
        return done(false);
      });
    },
    updatePasswordFromRecovery: function (newPassword) {
      var pwErr = validatePassword(newPassword);
      if (pwErr) return Promise.reject(new Error(pwErr));
      return loadSupabase().then(function (sb) {
        if (!sb || !Store._recoverySession) throw new Error('This reset link is invalid or expired. Please request a new link.');
        return sb.auth.updateUser({ password: newPassword }).then(function (r) {
          if (r.error) throw new Error('This reset link is invalid or expired. Please request a new link.');
          Store._recoverySession = false;
          setSession(null);
          return sb.auth.signOut().then(function () { return true; }).catch(function () { return true; });
        });
      });
    },

    /* ---------- owner Site Traffic (v1.8.9) ----------
       presence heartbeat = live students; login_events = login count.
       Only the owner account can read these (RLS in schema.sql). */
    recordLogin: function () {
      var sess = currentUser(); if (!sess) return;
      loadSupabase().then(function (sb) {
        if (!sb) return;
        sb.from('login_events').insert({ user_id: sess.id, email: sess.email }).then(function () {});
        Store.heartbeat();
      }).catch(function () {});
    },
    heartbeat: function () {
      var sess = currentUser(); if (!sess) return;
      loadSupabase().then(function (sb) {
        if (!sb) return;
        sb.from('presence').upsert({
          user_id: sess.id, name: sess.name || '', email: sess.email || '',
          page: String(global.location.hash || ''), last_seen: new Date().toISOString()
        }).then(function () {});
      }).catch(function () {});
    },
    ownerStats: function () {
      return loadSupabase().then(function (sb) {
        if (!sb) throw new Error('Cloud could not load.');
        var today = new Date(); today.setHours(0, 0, 0, 0);
        var todayIso = today.toISOString();
        var liveSince = new Date(Date.now() - 150000).toISOString();
        function count(table, col, since) {
          var q = sb.from(table).select('*', { count: 'exact', head: true });
          if (since) q = q.gte(col, since);
          return q.then(function (r) { return r.error ? null : (r.count || 0); });
        }
        return Promise.all([
          count('profiles'),
          count('profiles', 'created_at', todayIso),
          count('login_events'),
          count('login_events', 'created_at', todayIso),
          count('attempts'),
          count('attempts', 'created_at', todayIso),
          sb.from('presence').select('name,email,page,last_seen')
            .gte('last_seen', liveSince).order('last_seen', { ascending: false })
            .then(function (r) { return r.error ? null : (r.data || []); }),
          sb.from('profiles').select('name,email,created_at')
            .order('created_at', { ascending: false }).limit(200)
            .then(function (r) { return r.error ? [] : (r.data || []); }),
          sb.from('login_events').select('created_at')
            .gte('created_at', new Date(Date.now() - 7 * 86400000).toISOString())
            .then(function (r) { return r.error ? [] : (r.data || []); }),
          sb.from('attempts').select('created_at')
            .gte('created_at', new Date(Date.now() - 7 * 86400000).toISOString())
            .then(function (r) { return r.error ? [] : (r.data || []); }),
          sb.from('presence').select('name,email,page,last_seen')
            .order('last_seen', { ascending: false }).limit(50)
            .then(function (r) { return r.error ? [] : (r.data || []); })
        ]).then(function (v) {
          return {
            totalUsers: v[0], newToday: v[1],
            totalLogins: v[2], loginsToday: v[3],
            totalTests: v[4], testsToday: v[5],
            live: v[6], recentUsers: v[7],
            weekLogins: v[8], weekTests: v[9], presenceAll: v[10],
            needsSchema: v[2] === null || v[6] === null
          };
        });
      });
    },

    updateProfile: function (patch) {
      var sess = currentUser(); if (!sess || sess.guest) return Promise.resolve(sess);
      Object.assign(sess, patch); setSession(sess);
      return loadSupabase().then(function (sb) {
        if (sb) return sb.from('profiles').upsert({ id: sess.id, name: sess.name, email: sess.email, avatar: sess.avatar || '' }).then(function () { return sess; });
        var users = localUsers();
        if (users[sess.email]) { users[sess.email].name = sess.name; users[sess.email].avatar = sess.avatar || ''; saveLocalUsers(users); }
        return sess;
      });
    },

    /* ---------- attempts / history (never wiped on update) ---------- */
    attempts: function () { return LS.get('attempts', []); },
    saveAttempt: function (attempt) {
      var all = Store.attempts();
      all.push(attempt);
      LS.set('attempts', all.slice(-500));
      Store.touchStreak();
      var sess = currentUser();
      if (sess && !sess.guest) {
        loadSupabase().then(function (sb) {
          if (sb) sb.from('attempts').insert({
            user_id: sess.id, exam_id: attempt.examId, test_label: attempt.testLabel,
            net_wpm: attempt.netWpm, gross_wpm: attempt.grossWpm, accuracy: attempt.accuracy,
            kdph: attempt.kdph, qualified: attempt.qualified, mistakes: attempt.weightedPoints
          }).then(function () {});
        });
      }
      return attempt;
    },
    myAttempts: function () {
      var sess = currentUser();
      var all = Store.attempts();
      if (!sess) return [];
      return all.filter(function (a) { return a.userId === sess.id; });
    },


    /* ---------- aaj-ki test detail (analysis) ---------- */
    pruneTestDetails: function () {
      var map = LS.get('testDetails', {});
      var pruned = pruneDetailMap(map, todayStr());
      if (JSON.stringify(pruned) !== JSON.stringify(map)) LS.set('testDetails', pruned);
      return pruned;
    },
    saveTestDetail: function (detail) {
      if (!detail || !detail.id) return false;
      detail.day = detail.day || todayStr(new Date(detail.at || Date.now()));
      var map = Store.pruneTestDetails();
      map[detail.id] = detail;
      map = pruneDetailMap(map, todayStr());
      if (LS.set('testDetails', map)) return true;
      /* Quota full: purani details aadhi karo, phir sirf nayi — kabhi crash nahi. */
      var ids = Object.keys(map).sort(function (a, b) { return (map[b].at || 0) - (map[a].at || 0); });
      var half = {}; ids.slice(0, Math.max(1, Math.ceil(ids.length / 2))).forEach(function (id) { half[id] = map[id]; });
      if (LS.set('testDetails', half)) return true;
      var only = {}; only[detail.id] = detail;
      return LS.set('testDetails', only);
    },
    getTestDetail: function (id) {
      var d = Store.pruneTestDetails()[id];
      var sess = currentUser();
      return (d && sess && d.userId === sess.id) ? d : null;
    },
    hasTestDetail: function (id) { return !!Store.getTestDetail(id); },

    /* ---------- streak / coach / target ---------- */
    streak: function () { return LS.get('streak', { count: 0, lastDay: '' }); },
    touchStreak: function () {
      var s = Store.streak(), today = todayStr();
      if (s.lastDay === today) return s;
      var y = new Date(); y.setDate(y.getDate() - 1);
      s.count = (s.lastDay === todayStr(y)) ? s.count + 1 : 1;
      s.lastDay = today; LS.set('streak', s); return s;
    },
    coachDone: function () { return LS.get('coach_' + todayStr(), []); },
    setCoachDone: function (arr) { LS.set('coach_' + todayStr(), arr); },
    chasingTarget: function () {
      var mine = Store.myAttempts().filter(function (a) { return a.netWpm > 0; });
      if (!mine.length) return { wpm: 36, accuracy: 90 };
      var recent = mine.slice(-5);
      var avgW = recent.reduce(function (s, a) { return s + a.netWpm; }, 0) / recent.length;
      var avgA = recent.reduce(function (s, a) { return s + a.accuracy; }, 0) / recent.length;
      return { wpm: Math.round(avgW + 2), accuracy: Math.min(99, Math.round(avgA + 1)) };
    },

    /* ---------- notices: owner-only control, students read current ----------
       Owner = CFG.ownerEmail (dawershah229@gmail.com). The website only shows
       Notice Control in that account's Profile, and Supabase RLS
       (supabase/schema.sql) independently allows insert/update/delete only
       for that email, so no other student can change the notice. */
    notice: function () { return LS.get('notice', null); },
    fetchNotice: function () {
      return loadSupabase().then(function (sb) {
        if (!sb) return Store.notice();
        return sb.from('notices').select('*').order('created_at', { ascending: false }).limit(1).then(function (r) {
          if (r.error) return Store.notice();
          if (r.data && r.data[0]) {
            var n = { id: r.data[0].id, title: r.data[0].title, body: r.data[0].body, date: r.data[0].created_at };
            LS.set('notice', n); return n;
          }
          LS.del('notice'); // owner deleted it: do not resurrect a stale local copy
          return null;
        }).catch(function () { return Store.notice(); });
      });
    },
    /* Post a new current notice (no id) or edit the current one (with id). */
    saveNotice: function (n) {
      if (!isOwner()) return Promise.reject(new Error('Only the owner account can control the Notice Board.'));
      var title = String((n && n.title) || '').trim(), body = String((n && n.body) || '').trim();
      if (!title) return Promise.reject(new Error('Write a notice title.'));
      return loadSupabase().then(function (sb) {
        if (!sb) {
          var local = { id: (n && n.id) || null, title: title, body: body, date: new Date().toISOString() };
          LS.set('notice', local); return local;
        }
        var q = (n && n.id)
          ? sb.from('notices').update({ title: title, body: body }).eq('id', n.id).select().single()
          : sb.from('notices').insert({ title: title, body: body }).select().single();
        return q.then(function (r) {
          if (r.error) throw new Error(r.error.message || 'Notice could not be saved.');
          var saved = { id: r.data.id, title: r.data.title, body: r.data.body, date: r.data.created_at };
          LS.set('notice', saved); return saved;
        });
      });
    },
    /* Delete the current notice. All notice rows are cleared so an older
       notice does not resurface as "current" after deletion. */
    deleteNotice: function () {
      if (!isOwner()) return Promise.reject(new Error('Only the owner account can control the Notice Board.'));
      return loadSupabase().then(function (sb) {
        if (!sb) { LS.del('notice'); return true; }
        return sb.from('notices').delete().gte('id', 0).then(function (r) {
          if (r.error) throw new Error(r.error.message || 'Notice could not be deleted.');
          LS.del('notice'); return true;
        });
      });
    },
    setNotice: function (n) { return Store.saveNotice(n); },

    /* ---------- social links: owner manages, students open ----------
       Same owner rule as Notice Board: only CFG.ownerEmail sees the
       Social Links manager in Profile, and site_settings RLS in
       supabase/schema.sql independently allows writes only for that
       email. Students fetch the latest links on load; each button
       opens its own app/site (YouTube / Telegram / WhatsApp). */
    normalizeSocialLink: normalizeSocialLink,
    socialLinks: function () {
      return mergeSocialLinks(defaultSocialLinks(), LS.get('socialLinks', null));
    },
    fetchSocialLinks: function () {
      var fallback = Store.socialLinks();
      return loadSupabase().then(function (sb) {
        if (!sb) return fallback;
        return sb.from('site_settings').select('key,value')
          .in('key', [SOCIAL_KEYS.youtube, SOCIAL_KEYS.telegram, SOCIAL_KEYS.whatsapp])
          .then(function (r) {
            if (r.error || !r.data || !r.data.length) return fallback; // table not run yet / nothing saved
            var patch = {};
            r.data.forEach(function (row) {
              ['youtube', 'telegram', 'whatsapp'].forEach(function (k) {
                if (row.key === SOCIAL_KEYS[k]) patch[k] = row.value;
              });
            });
            var links = mergeSocialLinks(fallback, patch);
            LS.set('socialLinks', links);
            return links;
          }).catch(function () { return fallback; });
      }).catch(function () { return fallback; });
    },
    /* Resolves {links, cloud, warning}. cloud=false means the links are
       saved only on this device (schema.sql re-run still needed) — the
       UI must show that note, never claim students got them. */
    saveSocialLinks: function (input) {
      if (!isOwner()) return Promise.reject(new Error('Only the owner account can manage social links.'));
      var links;
      try { links = normalizeSocialLinks(input); }
      catch (e) { return Promise.reject(e); }
      LS.set('socialLinks', links);
      if (!supabaseConfigured()) {
        return Promise.resolve({ links: links, cloud: false,
          warning: 'Saved on this device only — Supabase connected nahi hai, students ko default links dikhenge.' });
      }
      return loadSupabase().then(function (sb) {
        if (!sb) return { links: links, cloud: false,
          warning: 'Saved on this device only — cloud connect nahi ho saka. Internet check karke dobara Save karein.' };
        var now = new Date().toISOString();
        var rows = ['youtube', 'telegram', 'whatsapp'].map(function (k) {
          return { key: SOCIAL_KEYS[k], value: links[k], updated_at: now };
        });
        return sb.from('site_settings').upsert(rows, { onConflict: 'key' }).then(function (r) {
          if (r.error) return { links: links, cloud: false,
            warning: 'Saved on this device only — students tak bhejne ke liye Supabase SQL Editor mein updated schema.sql ek baar Run karein, phir yahan dobara Save karein.' };
          return { links: links, cloud: true, warning: '' };
        }).catch(function () {
          return { links: links, cloud: false,
            warning: 'Saved on this device only — cloud save fail ho gaya. Internet check karke dobara Save karein.' };
        });
      });
    },
    maintenance: function () { return LS.get('maintenance', { on: false, message: '' }); },
    setMaintenance: function (m) { LS.set('maintenance', m); },
    devPinSet: function () { return !!LS.get('devpin', null); },
    setDevPin: function (pin) { LS.set('devpin', hash(pin)); },
    checkDevPin: function (pin) { return LS.get('devpin', null) === hash(pin); },
    analytics: function () {
      var users = localUsers();
      var attempts = Store.attempts();
      var today = todayStr();
      var todayAttempts = attempts.filter(function (a) { return todayStr(new Date(a.at)) === today; });
      var activeToday = {};
      todayAttempts.forEach(function (a) { activeToday[a.userId] = 1; });
      return Promise.resolve({
        registeredUsers: Object.keys(users).length,
        totalAttempts: attempts.length,
        attemptsToday: todayAttempts.length,
        activeToday: Object.keys(activeToday).length,
        supabase: supabaseConfigured()
      }).then(function (local) {
        return loadSupabase().then(function (sb) {
          if (!sb) return local;
          return Promise.all([
            sb.from('profiles').select('id', { count: 'exact', head: true }),
            sb.from('attempts').select('id', { count: 'exact', head: true })
          ]).then(function (rs) {
            local.registeredUsers = (rs[0] && rs[0].count) || local.registeredUsers;
            local.totalAttempts = (rs[1] && rs[1].count) || local.totalAttempts;
            return local;
          }).catch(function () { return local; });
        });
      });
    },

    /* ---------- live rooms ----------
       Cloud mode (Supabase configured): the room row in public.rooms is the
       source of truth — host inserts it, guests on any device read it by
       code, participants/results live in public.room_participants, and the
       waiting room polls the row so host start / matter / instructions sync
       even if a realtime broadcast is missed. Broadcast (channel
       room-<CODE>) is only the instant layer for chat/start/results.
       IMPORTANT (v1.8.1 bug fix): createRoom/joinRoom now THROW typed
       errors instead of failing silently. Before, a failed insert was
       swallowed by the caller and the host saw a waiting room + code for a
       room that never reached the database, so every guest got
       "Room not found / wrong code".
       Demo mode is only when Supabase is not configured at all (returns
       null); when configured but unreachable, an 'offline' error is thrown
       so the UI can say so clearly instead of faking a room. */
    normalizeRoomCode: normalizeRoomCode,
    makeRoomCode: makeRoomCode,
    clientId: clientId,

    createRoom: function (row) {
      return loadSupabase().then(function (sb) {
        if (!sb) {
          if (supabaseConfigured()) throw roomError('offline',
            'Room server se connect nahi ho raha. Internet check karke dobara try karo.');
          return null; // demo mode: caller runs a this-device-only room
        }
        function attempt(payload, degraded) {
          return sb.from('rooms').insert(payload).select().single().then(function (r) {
            if (!r.error) return { row: r.data, degraded: !!degraded };
            var err = r.error, msg = String(err.message || '');
            if (err.code === '23505' || /duplicate key/i.test(msg)) {
              throw roomError('duplicate', 'Room code pehle se use ho raha hai.');
            }
            /* Older database without the v1.8.1 columns (schema.sql not
               re-run yet): retry with only the original columns so the
               room still reaches the database and guests can join. */
            if (!degraded && (err.code === '42703' || err.code === 'PGRST204' ||
                /column .* does not exist|Could not find the .* column/i.test(msg))) {
              return attempt({
                code: row.code, host_name: row.host_name, exam_id: row.exam_id,
                duration_min: row.duration_min, passage: row.passage
              }, true);
            }
            if (err.code === '42501' || /permission denied|row-level security/i.test(msg)) {
              throw roomError('permission',
                'Room create karne ki permission nahi mili. Developer ko Supabase mein updated schema.sql dobara Run karna hoga.');
            }
            throw roomError('server', 'Room create nahi ho saka: ' + msg);
          });
        }
        return attempt(row, false).then(function (res) {
          Store.cleanupOldRooms();
          return res;
        });
      });
    },

    /* Read one room by any shape of code. Resolves row or null (not found).
       Throws typed errors for invalid code / offline / permission. */
    fetchRoom: function (input) {
      var code = normalizeRoomCode(input);
      if (!code) return Promise.reject(roomError('invalid-code',
        'Sahi room code likho, jaise NOVA-123456.'));
      return loadSupabase().then(function (sb) {
        if (!sb) {
          if (supabaseConfigured()) throw roomError('offline',
            'Room server se connect nahi ho raha. Internet check karke dobara try karo.');
          return null; // demo mode
        }
        return sb.from('rooms').select('*').eq('code', code).maybeSingle().then(function (r) {
          if (r.error) {
            var msg = String(r.error.message || '');
            if (r.error.code === '42501' || /permission denied|row-level security/i.test(msg)) {
              throw roomError('permission',
                'Room padhne ki permission nahi mili. Developer ko Supabase mein updated schema.sql dobara Run karna hoga.');
            }
            throw roomError('server', 'Room check nahi ho saka: ' + msg);
          }
          return r.data || null;
        });
      });
    },
    joinRoom: function (input) {
      return Store.fetchRoom(input).then(function (row) {
        if (row === null && supabaseConfigured()) {
          throw roomError('not-found',
            'Ye room nahi mila. Code dobara check karo, ya host se naya invite link mango — ho sakta hai room khatam ho gaya ho.');
        }
        return row; // null only in demo mode
      });
    },

    /* Best-effort room state sync (status/start/instructions/passage).
       Never throws: broadcast + polling carry the same state. */
    updateRoom: function (code, patch) {
      if (!supa) return Promise.resolve(false);
      function attempt(p) {
        return supa.from('rooms').update(p).eq('code', code).then(function (r) {
          if (!r.error) return true;
          var base = {};
          ['passage', 'duration_min', 'host_name', 'exam_id'].forEach(function (k) {
            if (p[k] != null) base[k] = p[k];
          });
          if (Object.keys(base).length && Object.keys(base).length < Object.keys(p).length) {
            return attempt(base);
          }
          return false;
        }).catch(function () { return false; });
      }
      return attempt(patch);
    },

    upsertParticipant: function (code, p) {
      if (!supa) return Promise.resolve(false);
      return supa.from('room_participants').upsert({
        code: code, client_id: p.clientId, name: p.name, is_host: !!p.isHost
      }, { onConflict: 'code,client_id' }).then(function (r) {
        return !r.error;
      }).catch(function () { return false; });
    },
    fetchParticipants: function (code) {
      if (!supa) return Promise.resolve([]);
      return supa.from('room_participants').select('*').eq('code', code)
        .order('joined_at', { ascending: true }).then(function (r) {
          return r.error ? [] : (r.data || []);
        }).catch(function () { return []; });
    },
    saveRoomResult: function (code, p, result) {
      if (!supa) return Promise.resolve(false);
      var patch = {
        name: p.name, is_host: !!p.isHost,
        net_wpm: result.netWpm, gross_wpm: result.grossWpm,
        accuracy: result.accuracy, qualified: !!result.qualified,
        finished_at: new Date().toISOString()
      };
      return supa.from('room_participants').update(patch)
        .eq('code', code).eq('client_id', p.clientId).select().then(function (r) {
          if (!r.error && r.data && r.data.length) return true;
          return supa.from('room_participants').upsert(
            Object.assign({ code: code, client_id: p.clientId }, patch),
            { onConflict: 'code,client_id' }).then(function (r2) { return !r2.error; });
        }).catch(function () { return false; });
    },
    /* Rooms are one-race only; clear day-old rooms so codes stay fresh.
       RLS only allows deleting old rooms. Best effort, never throws. */
    cleanupOldRooms: function () {
      if (!supa) return;
      var cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      supa.from('rooms').delete().lt('created_at', cutoff).then(function () {}).catch(function () {});
    },

    roomChannel: function (code, onMessage) {
      if (!supa) return null;
      var ch = supa.channel('room-' + code, { config: { broadcast: { self: true } } });
      var subscribed = false, queue = [], closed = false;
      ch.on('broadcast', { event: 'msg' }, function (p) { onMessage(p.payload || {}); });
      ch.subscribe(function (status) {
        if (status === 'SUBSCRIBED') {
          subscribed = true;
          queue.splice(0).forEach(function (payload) {
            ch.send({ type: 'broadcast', event: 'msg', payload: payload });
          });
        }
      });
      return {
        send: function (payload) {
          if (closed) return;
          /* Sends before SUBSCRIBED used to be lost (e.g. the guest's
             "join" announce); queue them until the channel is ready. */
          if (!subscribed) { queue.push(payload); return; }
          ch.send({ type: 'broadcast', event: 'msg', payload: payload });
        },
        close: function () { closed = true; queue = []; supa.removeChannel(ch); }
      };
    }
  };

  global.NovaStore = Store;
  /* Node export for logic tests (tests/room-code.test.js). */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      normalizeRoomCode: normalizeRoomCode,
      makeRoomCode: makeRoomCode,
      normalizeSocialLink: normalizeSocialLink,
      normalizeSocialLinks: normalizeSocialLinks,
      defaultSocialLinks: defaultSocialLinks,
      parseRecoveryParams: parseRecoveryParams,
      pruneDetailMap: pruneDetailMap,
      DETAIL_MAX_COUNT: DETAIL_MAX_COUNT,
      DETAIL_MAX_BYTES: DETAIL_MAX_BYTES
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
