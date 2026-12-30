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
    set: function (k, v) { try { localStorage.setItem('nova_' + k, JSON.stringify(v)); } catch (e) {} },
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
              claimGuestAttempts(id); setSession(u); return u;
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
              claimGuestAttempts(user.id); setSession(u); return u;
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
      var hash = String(global.location.hash || '').replace(/^#/, '');
      var search = String(global.location.search || '').replace(/^\?/, '');
      var hp = new URLSearchParams(hash), sp = new URLSearchParams(search);
      var isRecovery = hp.get('type') === 'recovery' || sp.get('type') === 'recovery';
      var accessToken = hp.get('access_token'), refreshToken = hp.get('refresh_token');
      var code = sp.get('code');
      if (!isRecovery && !accessToken && !code) return Promise.resolve(false);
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

    /* ---------- live rooms (Supabase realtime when configured) ---------- */
    createRoom: function (room) {
      return loadSupabase().then(function (sb) {
        if (sb) return sb.from('rooms').insert(room).select().single().then(function (r) {
          if (r.error) throw new Error(r.error.message);
          return r.data;
        });
        return null; // caller runs local demo mode
      });
    },
    joinRoom: function (code) {
      return loadSupabase().then(function (sb) {
        if (sb) return sb.from('rooms').select('*').eq('code', code).single().then(function (r) {
          if (r.error || !r.data) throw new Error('Room not found. Check the code.');
          return r.data;
        });
        return null;
      });
    },
    roomChannel: function (code, onMessage) {
      if (!supa) return null;
      var ch = supa.channel('room-' + code, { config: { broadcast: { self: true } } });
      ch.on('broadcast', { event: 'msg' }, function (p) { onMessage(p.payload); }).subscribe();
      return {
        send: function (payload) { ch.send({ type: 'broadcast', event: 'msg', payload: payload }); },
        close: function () { supa.removeChannel(ch); }
      };
    }
  };

  global.NovaStore = Store;
})(window);
