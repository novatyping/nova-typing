/*
 * Nova Typing — owner-managed social link logic tests
 * Developer credit: MrHCM (DAWAR MASOOD)
 * Plain Node + assert, no framework:  node tests/social-links.test.js
 *
 * Covers v1.8.3: owner types YouTube/Telegram/WhatsApp in many shapes
 * (@handle, bare name, plain phone number, full link) and every shape
 * must normalize to that platform's own https link — never another
 * site, never javascript:. Empty = Coming soon.
 */
'use strict';

var assert = require('assert');
var social = require('../js/store.js');
var normalize = social.normalizeSocialLink;

var passed = 0;
var failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('PASS  ' + name);
  } catch (err) {
    failed++;
    console.log('FAIL  ' + name);
    console.log('      ' + String(err && err.message).split('\n').join('\n      '));
  }
}

test('youtube: handle shapes', function () {
  assert.strictEqual(normalize('youtube', '@upcominghcm'), 'https://youtube.com/@upcominghcm');
  assert.strictEqual(normalize('youtube', 'upcominghcm'), 'https://youtube.com/@upcominghcm');
  assert.strictEqual(normalize('youtube', '  @upcominghcm  '), 'https://youtube.com/@upcominghcm');
});

test('youtube: full links stay youtube', function () {
  assert.strictEqual(normalize('youtube', 'https://youtube.com/@upcominghcm'), 'https://youtube.com/@upcominghcm');
  assert.strictEqual(normalize('youtube', 'https://www.youtube.com/@upcominghcm'), 'https://youtube.com/@upcominghcm');
  assert.strictEqual(normalize('youtube', 'youtube.com/@upcominghcm'), 'https://youtube.com/@upcominghcm');
  assert.strictEqual(normalize('youtube', 'https://youtu.be/abc123'), 'https://youtu.be/abc123');
});

test('telegram: name shapes', function () {
  assert.strictEqual(normalize('telegram', '@novatypingtelegramchannel'), 'https://t.me/novatypingtelegramchannel');
  assert.strictEqual(normalize('telegram', 'novatypingtelegramchannel'), 'https://t.me/novatypingtelegramchannel');
  assert.strictEqual(normalize('telegram', 'https://t.me/novatypingtelegramchannel'), 'https://t.me/novatypingtelegramchannel');
  assert.strictEqual(normalize('telegram', 't.me/novatypingtelegramchannel'), 'https://t.me/novatypingtelegramchannel');
});

test('whatsapp: plain numbers become wa.me', function () {
  assert.strictEqual(normalize('whatsapp', '919876543210'), 'https://wa.me/919876543210');
  assert.strictEqual(normalize('whatsapp', '+91 98765 43210'), 'https://wa.me/919876543210');
  assert.strictEqual(normalize('whatsapp', '9876543210'), 'https://wa.me/919876543210'); // 10-digit Indian mobile
  assert.strictEqual(normalize('whatsapp', '09876543210'), 'https://wa.me/919876543210');
  assert.strictEqual(normalize('whatsapp', 'https://wa.me/919876543210'), 'https://wa.me/919876543210');
  assert.strictEqual(normalize('whatsapp', 'wa.me/919876543210'), 'https://wa.me/919876543210');
});

test('empty means Coming soon', function () {
  assert.strictEqual(normalize('youtube', ''), '');
  assert.strictEqual(normalize('telegram', '   '), '');
  assert.strictEqual(normalize('whatsapp', null), '');
});

test('wrong platform / unsafe input is rejected', function () {
  assert.throws(function () { normalize('youtube', 'https://t.me/novatypingtelegramchannel'); });
  assert.throws(function () { normalize('telegram', 'https://youtube.com/@upcominghcm'); });
  assert.throws(function () { normalize('whatsapp', 'https://youtube.com/@upcominghcm'); });
  assert.throws(function () { normalize('youtube', 'javascript:alert(1)'); });
  assert.throws(function () { normalize('whatsapp', 'hello'); });
  assert.throws(function () { normalize('whatsapp', '123'); });
});

test('defaults: youtube + telegram set, whatsapp coming soon', function () {
  var d = social.defaultSocialLinks();
  assert.strictEqual(d.youtube, 'https://youtube.com/@upcominghcm');
  assert.strictEqual(d.telegram, 'https://t.me/novatypingtelegramchannel');
  assert.strictEqual(d.whatsapp, '');
});

console.log('');
console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
