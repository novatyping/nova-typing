/*
 * Nova Typing — live room code logic tests
 * Developer credit: MrHCM (DAWAR MASOOD)
 * Plain Node + assert, no framework:  node tests/room-code.test.js
 *
 * Covers the v1.8.1 "wrong code" fix: guests type/paste the room code in
 * many shapes, and every shape must resolve to the canonical code that
 * the host inserted into Supabase (NOVA-123456, older rooms NOVA-1234).
 */
'use strict';

var assert = require('assert');
var room = require('../js/store.js');
var normalizeRoomCode = room.normalizeRoomCode;
var makeRoomCode = room.makeRoomCode;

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

test('canonical code passes through', function () {
  assert.strictEqual(normalizeRoomCode('NOVA-123456'), 'NOVA-123456');
  assert.strictEqual(normalizeRoomCode('NOVA-1234'), 'NOVA-1234'); // older rooms
});

test('lowercase / spaces / missing dash', function () {
  assert.strictEqual(normalizeRoomCode('nova-123456'), 'NOVA-123456');
  assert.strictEqual(normalizeRoomCode('  NOVA 123456  '), 'NOVA-123456');
  assert.strictEqual(normalizeRoomCode('nova123456'), 'NOVA-123456');
  assert.strictEqual(normalizeRoomCode('NOVA_123456'), 'NOVA-123456');
});

test('digits only', function () {
  assert.strictEqual(normalizeRoomCode('123456'), 'NOVA-123456');
  assert.strictEqual(normalizeRoomCode('1234'), 'NOVA-1234');
});

test('share link and invite text', function () {
  assert.strictEqual(
    normalizeRoomCode('https://nova-typing.vercel.app/#/live/NOVA-123456'),
    'NOVA-123456');
  assert.strictEqual(
    normalizeRoomCode('Join my Nova Typing Live Room! Code: NOVA-123456 — https://nova-typing.vercel.app/#/live/NOVA-123456'),
    'NOVA-123456');
  assert.strictEqual(normalizeRoomCode('#/live/nova-654321'), 'NOVA-654321');
});

test('invalid input returns empty (no database query with junk)', function () {
  assert.strictEqual(normalizeRoomCode(''), '');
  assert.strictEqual(normalizeRoomCode(null), '');
  assert.strictEqual(normalizeRoomCode(undefined), '');
  assert.strictEqual(normalizeRoomCode('hello'), '');
  assert.strictEqual(normalizeRoomCode('NOVA-'), '');
  assert.strictEqual(normalizeRoomCode('123'), ''); // too short
  assert.strictEqual(normalizeRoomCode('1234567'), ''); // too long
  assert.strictEqual(normalizeRoomCode('NOVA-1234567'), ''); // 7 digits after NOVA
});

test('generated codes are canonical and round-trip', function () {
  for (var i = 0; i < 500; i++) {
    var code = makeRoomCode();
    assert.ok(/^NOVA-\d{6}$/.test(code), 'bad generated code: ' + code);
    assert.strictEqual(normalizeRoomCode(code), code);
    assert.strictEqual(normalizeRoomCode(code.toLowerCase()), code);
    assert.strictEqual(normalizeRoomCode(code.slice(5)), code); // digits only
  }
});

console.log('');
console.log(passed + ' passed, ' + failed + ' failed');
if (failed) process.exit(1);
