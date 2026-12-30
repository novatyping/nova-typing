/*
 * Nova Typing — scoring engine tests
 * Developer credit: MrHCM (DAWAR MASOOD)
 * Plain Node + assert, no framework:  node tests/scoring.test.js
 */
'use strict';

var assert = require('assert');
var NovaScoring = require('../js/scoring.js');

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

function summaryRow(result, type) {
  var row = result.mistakeSummary.filter(function (r) { return r.type === type; })[0];
  assert.ok(row, 'mistakeSummary row missing: ' + type);
  return row;
}

function words(n, prefix) {
  var out = [];
  for (var i = 1; i <= n; i++) out.push((prefix || 'word') + i);
  return out;
}

// ---------------------------------------------------------------- helpers
test('helpers: tokenize / kdphFor / keysFor', function () {
  assert.deepStrictEqual(NovaScoring.tokenize('  Hello,  world today. '),
    ['Hello,', 'world', 'today.']);
  assert.deepStrictEqual(NovaScoring.tokenize(''), []);
  assert.strictEqual(NovaScoring.kdphFor(35), 10500);
  assert.strictEqual(NovaScoring.kdphFor(30), 9000);
  assert.strictEqual(NovaScoring.keysFor(35, 10), 1750);
  assert.strictEqual(NovaScoring.keysFor(30, 10), 1500);
});

// ------------------------------------------------------------- perfect run
test('perfect typing: 0 mistakes and qualified', function () {
  var text = 'The quick brown fox jumps.';
  var r = NovaScoring.analyze(text, text, { durationMin: 1, requiredWpm: 5 });
  assert.strictEqual(r.weightedPoints, 0);
  assert.strictEqual(r.fullMistakes, 0);
  assert.strictEqual(r.halfMistakes, 0);
  assert.strictEqual(r.correctWords, 5);
  assert.strictEqual(r.wrongWords, 0);
  assert.strictEqual(r.accuracy, 100);
  assert.strictEqual(r.weightedAccuracy, 100);
  assert.strictEqual(r.unattemptedWords, 0);
  assert.strictEqual(r.qualified, true);
  assert.ok(r.tokens.every(function (t) { return t.category === 'correct'; }));
});

// ------------------------------------------------------------ BSF formula
test('BSF formula: 1750 keys in 10 min = 35 WPM gross, 10500 KDPH', function () {
  var text = 'abcd '.repeat(350); // exactly 1750 keystrokes, 350 words
  assert.strictEqual(text.length, 1750);
  var r = NovaScoring.analyze(text, text, { durationMin: 10, requiredWpm: 35 });
  assert.strictEqual(r.keystrokesTyped, 1750);
  assert.strictEqual(r.totalKeystrokesGiven, 1750);
  assert.strictEqual(r.grossWordUnits, 350);
  assert.strictEqual(r.grossWpm, 35);
  assert.strictEqual(r.kdph, 10500);
  assert.strictEqual(r.netWpm, 35);
  assert.strictEqual(r.requiredUnits, 350);
  assert.strictEqual(r.completedUnits, 350);
  assert.strictEqual(r.qualified, true);
});

test('BSF formula: 1500 keys in 10 min = 30 WPM gross, 9000 KDPH', function () {
  var text = 'abcd '.repeat(300); // exactly 1500 keystrokes, 300 words
  assert.strictEqual(text.length, 1500);
  var r = NovaScoring.analyze(text, text, { durationMin: 10, requiredWpm: 30 });
  assert.strictEqual(r.keystrokesTyped, 1500);
  assert.strictEqual(r.grossWordUnits, 300);
  assert.strictEqual(r.grossWpm, 30);
  assert.strictEqual(r.kdph, 9000);
  assert.strictEqual(r.netWpm, 30);
  assert.strictEqual(r.qualified, true);
});

// ---------------------------------------------- allowance + penalty deduction
test('5% allowance + penalty: 20 words, 2 spelling errors', function () {
  var expected = words(20);
  var typed = expected.slice();
  typed[2] = 'wrod3';   // spelling error 1
  typed[7] = 'wrod8';   // spelling error 2
  var r = NovaScoring.analyze(expected.join(' '), typed.join(' '),
    { durationMin: 1, requiredWpm: 35, freeErrorPct: 5, penaltyPerExcess: 10 });
  assert.strictEqual(r.weightedPoints, 2);
  assert.strictEqual(r.scoreCalc.allowanceBasis, 20);
  assert.strictEqual(r.allowedPoints, 1);          // floor(20 * 5%)
  assert.strictEqual(r.excessPoints, 1);           // 2 - 1
  assert.strictEqual(r.wordUnitsDeducted, 10);     // 1 excess * 10
  assert.strictEqual(r.scoreCalc.referenceAlignedUnits, 20);
  assert.strictEqual(r.netWordUnits, 10);          // 20 - 10
  assert.strictEqual(r.netWpm, 10);
  // Allowance goes to the earliest mistake first.
  var incorrect = summaryRow(r, 'incorrect');
  assert.strictEqual(incorrect.occurrences, 2);
  assert.strictEqual(incorrect.notPenalized, 1);
  assert.strictEqual(incorrect.penalized, 1);
  assert.strictEqual(incorrect.points, 2);
  assert.strictEqual(r.completedUnits, 18);        // 20 - 2 full mistakes
  assert.strictEqual(r.qualified, false);
});

// ------------------------------------------- non-cascading alignment basics
test('non-cascading omission: exactly 1 missing, rest correct', function () {
  var r = NovaScoring.analyze('one two three four five', 'one three four five',
    { durationMin: 1 });
  assert.strictEqual(r.weightedPoints, 1);
  assert.strictEqual(summaryRow(r, 'missing').occurrences, 1);
  assert.strictEqual(r.correctWords, 4);
  assert.strictEqual(r.unattemptedWords, 0);
  assert.deepStrictEqual(
    r.originalTokens.map(function (t) { return t.category; }),
    ['correct', 'missing', 'correct', 'correct', 'correct']);
});

test('non-cascading extra word: exactly 1 extra', function () {
  var r = NovaScoring.analyze('one two three four', 'one two extra three four',
    { durationMin: 1 });
  assert.strictEqual(r.weightedPoints, 1);
  assert.strictEqual(summaryRow(r, 'extra').occurrences, 1);
  assert.strictEqual(r.correctWords, 4);
  assert.strictEqual(r.wordsTyped, 5);
  assert.strictEqual(r.wrongWords, 1);
  // referenceAlignedUnits = basis (4) - extra tokens (1)
  assert.strictEqual(r.scoreCalc.referenceAlignedUnits, 3);
});

test('spelling error = 1 full point', function () {
  var r = NovaScoring.analyze('the government office', 'the goverment office',
    { durationMin: 1 });
  assert.strictEqual(r.weightedPoints, 1);
  assert.strictEqual(r.fullMistakes, 1);
  assert.strictEqual(r.halfMistakes, 0);
  assert.strictEqual(summaryRow(r, 'incorrect').occurrences, 1);
});

test('punctuation error = 0.5 point', function () {
  var r = NovaScoring.analyze('Hello, world today', 'Hello world today',
    { durationMin: 1 });
  assert.strictEqual(r.weightedPoints, 0.5);
  assert.strictEqual(r.halfMistakes, 1);
  assert.strictEqual(r.fullMistakes, 0);
  assert.strictEqual(summaryRow(r, 'punctuation').occurrences, 1);
  assert.strictEqual(r.correctWords, 2);
});

test('capitalization error = 0.5 point', function () {
  var r = NovaScoring.analyze('India is great', 'india is great',
    { durationMin: 1 });
  assert.strictEqual(r.weightedPoints, 0.5);
  assert.strictEqual(r.halfMistakes, 1);
  assert.strictEqual(summaryRow(r, 'capitalization').occurrences, 1);
  assert.strictEqual(r.correctWords, 2);
});

test('singular/plural error = 0.5 point', function () {
  var r = NovaScoring.analyze('the books are here', 'the book are here',
    { durationMin: 1 });
  assert.strictEqual(r.weightedPoints, 0.5);
  assert.strictEqual(summaryRow(r, 'singularPlural').occurrences, 1);
});

test('adjacent swapped pair = wordOrder 0.5 + 0.5', function () {
  var r = NovaScoring.analyze('one two three four', 'one three two four',
    { durationMin: 1 });
  assert.strictEqual(summaryRow(r, 'wordOrder').occurrences, 2);
  assert.strictEqual(summaryRow(r, 'wordOrder').points, 1);
  assert.strictEqual(r.weightedPoints, 1);
  assert.strictEqual(r.correctWords, 2);
});

test('double space (non-cascading) = 1 spacing occurrence, 0.5', function () {
  var r = NovaScoring.analyze('one two three', 'one  two three',
    { durationMin: 1 });
  assert.strictEqual(summaryRow(r, 'spacing').occurrences, 1);
  assert.strictEqual(r.weightedPoints, 0.5);
  assert.strictEqual(r.correctWords, 3);
});

test('extra indentation = 0.5', function () {
  var r = NovaScoring.analyze('one two\nthree four', 'one two\n   three four',
    { durationMin: 1 });
  assert.strictEqual(summaryRow(r, 'indentation').occurrences, 1);
  assert.strictEqual(r.weightedPoints, 0.5);
  assert.strictEqual(r.correctWords, 4);
});

// ------------------------------------------------------- cascading (CRPF)
test('cascading omission cascades into multiple incorrect', function () {
  var r = NovaScoring.analyze('one two three four five six',
    'one three four five six', { durationMin: 1, cascading: true });
  // Positional: three!=two, four!=three, five!=four, six!=five, last unattempted.
  assert.strictEqual(summaryRow(r, 'incorrect').occurrences, 4);
  assert.strictEqual(r.weightedPoints, 4);
  assert.strictEqual(r.correctWords, 1);
  assert.strictEqual(r.unattemptedWords, 1);
});

test('cascading double space cascades', function () {
  var r = NovaScoring.analyze('one two three four', 'one  two three four',
    { durationMin: 1, cascading: true });
  // Raw tokens: one, "", two, three, four ->
  // "" vs two = missing, two vs three + three vs four = incorrect, four = extra.
  assert.strictEqual(summaryRow(r, 'missing').occurrences, 1);
  assert.strictEqual(summaryRow(r, 'incorrect').occurrences, 2);
  assert.strictEqual(summaryRow(r, 'extra').occurrences, 1);
  assert.strictEqual(r.weightedPoints, 4);
  assert.strictEqual(r.correctWords, 1);
});

test('cascading omission + double space at same place = exactly 1 point', function () {
  var r = NovaScoring.analyze('one two three four', 'one  three four',
    { durationMin: 1, cascading: true });
  // Empty token aligns with omitted "two" (missing 1); rest back in sync.
  assert.strictEqual(r.weightedPoints, 1);
  assert.strictEqual(summaryRow(r, 'missing').occurrences, 1);
  assert.strictEqual(r.correctWords, 3);
  assert.strictEqual(r.unattemptedWords, 0);
});

test('cascading substitution = exactly 1 mistake', function () {
  var r = NovaScoring.analyze('one two three', 'one too three',
    { durationMin: 1, cascading: true });
  assert.strictEqual(r.weightedPoints, 1);
  assert.strictEqual(summaryRow(r, 'incorrect').occurrences, 1);
  assert.strictEqual(r.correctWords, 2);
});

test('cascading capitalization / punctuation stay half mistakes', function () {
  var cap = NovaScoring.analyze('India is great', 'india is great',
    { durationMin: 1, cascading: true });
  assert.strictEqual(cap.weightedPoints, 0.5);
  assert.strictEqual(summaryRow(cap, 'capitalization').occurrences, 1);
  var punct = NovaScoring.analyze('Hello, world', 'Hello world',
    { durationMin: 1, cascading: true });
  assert.strictEqual(punct.weightedPoints, 0.5);
  assert.strictEqual(summaryRow(punct, 'punctuation').occurrences, 1);
});

// ------------------------------------------------------- summary integrity
test('mistakeSummary: 9 rows always, points sum = weightedPoints', function () {
  var r = NovaScoring.analyze(
    'India has many books, pens and files today.',
    'india has many book pens extra and files today',
    { durationMin: 1 });
  assert.strictEqual(r.mistakeSummary.length, 9);
  assert.deepStrictEqual(
    r.mistakeSummary.map(function (row) { return row.type; }),
    ['missing', 'extra', 'incorrect', 'capitalization', 'spacing',
     'punctuation', 'wordOrder', 'singularPlural', 'indentation']);
  var sum = r.mistakeSummary.reduce(function (acc, row) { return acc + row.points; }, 0);
  assert.strictEqual(sum, r.weightedPoints);
  r.mistakeSummary.forEach(function (row) {
    assert.strictEqual(row.penalized + row.notPenalized, row.occurrences);
    assert.ok(typeof row.label === 'string' && row.label.length > 0);
  });
  // Spot-check the classifications in this mixed example.
  assert.strictEqual(summaryRow(r, 'capitalization').occurrences, 1); // India/india
  assert.strictEqual(summaryRow(r, 'singularPlural').occurrences, 1); // books/book
  assert.strictEqual(summaryRow(r, 'punctuation').occurrences, 1);    // today. (books, -> book counts once as singular/plural)
  assert.strictEqual(summaryRow(r, 'extra').occurrences, 1);          // extra
});

// -------------------------------------------------------- unattempted tail
test('unattempted tail: points 0, excluded from summary', function () {
  var expected = words(10).join(' ');
  var typed = words(4).join(' ');
  var r = NovaScoring.analyze(expected, typed, { durationMin: 1 });
  assert.strictEqual(r.weightedPoints, 0);
  assert.strictEqual(r.unattemptedWords, 6);
  assert.strictEqual(summaryRow(r, 'missing').occurrences, 0);
  assert.strictEqual(r.scoreCalc.allowanceBasis, 4);
  assert.strictEqual(r.completedUnits, 4);
  var tail = r.tokens.filter(function (t) { return t.unattempted; });
  assert.strictEqual(tail.length, 6);
  assert.ok(tail.every(function (t) {
    return t.category === 'missing' && t.points === 0 && t.penalized === false;
  }));
  assert.deepStrictEqual(
    r.originalTokens.slice(4).map(function (t) { return t.category; }),
    ['missing', 'missing', 'missing', 'missing', 'missing', 'missing']);
  assert.strictEqual(r.accuracy, 100);
});

test('empty typed text: everything unattempted, no mistakes', function () {
  var r = NovaScoring.analyze('one two three', '', { durationMin: 1 });
  assert.strictEqual(r.weightedPoints, 0);
  assert.strictEqual(r.wordsTyped, 0);
  assert.strictEqual(r.unattemptedWords, 3);
  assert.strictEqual(r.grossWpm, 0);
  assert.strictEqual(r.kdph, 0);
  assert.strictEqual(r.qualified, false);
});

// ------------------------------------------------------------ qualification
test('qualified false when units incomplete despite high net speed', function () {
  // 40 words attempted in 1 min with a 100% free allowance, so net speed
  // stays 40 WPM (>= 35), but 10 full mistakes leave completedUnits = 30,
  // below requiredUnits = 35.
  var expected = words(40);
  var typed = expected.slice();
  for (var i = 0; i < 10; i++) typed[i * 4] = 'wrong' + i;
  var r = NovaScoring.analyze(expected.join(' '), typed.join(' '),
    { durationMin: 1, requiredWpm: 35, freeErrorPct: 100, penaltyPerExcess: 10 });
  assert.strictEqual(r.netWpm, 40);
  assert.ok(r.netWpm >= 35);
  assert.strictEqual(r.requiredUnits, 35);
  assert.strictEqual(r.completedUnits, 30);
  assert.strictEqual(r.qualified, false);
});

test('qualified false when net speed below required', function () {
  var text = words(20).join(' ');
  var r = NovaScoring.analyze(text, text, { durationMin: 1, requiredWpm: 35 });
  assert.strictEqual(r.netWpm, 20);
  assert.strictEqual(r.requiredUnits, 20); // capped at total expected tokens
  assert.strictEqual(r.completedUnits, 20);
  assert.strictEqual(r.qualified, false);
});

// ------------------------------------------------------- punctuation detail
test('punctuationDetail: missing / added / mismatch', function () {
  var missing = NovaScoring.analyze('Hello, world. Ready?', 'Hello world Ready',
    { durationMin: 1 });
  var byMark = {};
  missing.punctuationDetail.forEach(function (d) { byMark[d.mark] = d; });
  assert.strictEqual(byMark[','].missing, 1);
  assert.strictEqual(byMark['.'].missing, 1);
  assert.strictEqual(byMark['?'].missing, 1);
  assert.strictEqual(byMark[','].added, 0);

  var added = NovaScoring.analyze('Hello world', 'Hello, world.',
    { durationMin: 1 });
  var addedByMark = {};
  added.punctuationDetail.forEach(function (d) { addedByMark[d.mark] = d; });
  assert.strictEqual(addedByMark[','].added, 1);
  assert.strictEqual(addedByMark['.'].added, 1);

  var moved = NovaScoring.analyze('Hello, world today', 'Hello world, today',
    { durationMin: 1 });
  var comma = moved.punctuationDetail.filter(function (d) { return d.mark === ','; })[0];
  assert.strictEqual(comma.missing, 0);
  assert.strictEqual(comma.added, 0);
  assert.strictEqual(comma.mismatch, 1);
});

// ------------------------------------------------------------- misc fields
test('scoreCalc mirrors top-level fields; backspaceCount passes through', function () {
  var r = NovaScoring.analyze('one two three four', 'one two three four',
    { durationMin: 2, requiredWpm: 2, backspaceCount: 7 });
  assert.strictEqual(r.backspaceCount, 7);
  assert.strictEqual(r.scoreCalc.actualWords, r.wordsTyped);
  assert.strictEqual(r.scoreCalc.charactersInScoring, r.keystrokesTyped);
  assert.strictEqual(r.scoreCalc.countedWordUnits, r.grossWordUnits);
  assert.strictEqual(r.scoreCalc.weightedMistakePoints, r.weightedPoints);
  assert.strictEqual(r.scoreCalc.freeErrorAllowance, r.allowedPoints);
  assert.strictEqual(r.scoreCalc.excessMistakes, r.excessPoints);
  assert.strictEqual(r.scoreCalc.netWordUnits, r.netWordUnits);
  assert.strictEqual(r.scoreCalc.timeUsedMin, 2);
  assert.strictEqual(r.scoreCalc.accuracyDenominator, 4);
  assert.strictEqual(r.scoreCalc.grossWpm, r.grossWpm);
  assert.strictEqual(r.scoreCalc.netWpm, r.netWpm);
  assert.strictEqual(r.scoreCalc.kdph, r.kdph);
  assert.strictEqual(r.typedTokens.length, 4);
  assert.strictEqual(r.originalTokens.length, 4);
});

test('weighted accuracy uses attempted-region denominator', function () {
  // 10 words attempted, 1 weighted point -> 10% weighted error rate.
  var expected = words(10);
  var typed = expected.slice();
  typed[0] = 'wrong';
  var r = NovaScoring.analyze(expected.join(' '), typed.join(' '),
    { durationMin: 1 });
  assert.strictEqual(r.weightedPoints, 1);
  assert.strictEqual(r.weightedErrorRate, 10);
  assert.strictEqual(r.weightedAccuracy, 90);
  assert.strictEqual(r.accuracy, 90); // 9 correct of 10 typed
});

console.log('');
console.log(passed + ' passed, ' + failed + ' failed');
if (failed > 0) process.exit(1);
