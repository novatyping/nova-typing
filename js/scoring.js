/*
 * Nova Typing — scoring engine
 * Developer credit: MrHCM (DAWAR MASOOD)
 *
 * Pure scoring: no DOM, no dependencies.
 * UMD: browser global `window.NovaScoring` and Node `module.exports`.
 *
 * Exam rules implemented (BSF / CRPF HCM style):
 *   1 word unit = 5 key depressions, including spaces and punctuation.
 *   grossWordUnits = keystrokesTyped / 5
 *   grossWpm       = grossWordUnits / durationMin
 *   kdph           = keystrokesTyped * 60 / durationMin
 *   (1750 keys in 10 min = 35 WPM gross = 10500 KDPH;
 *    1500 keys in 10 min = 30 WPM gross =  9000 KDPH.)
 *
 * Mistake weights (default):
 *   missing / extra / incorrect .................... 1 point each
 *   punctuation / capitalization / spacing /
 *   singular-plural / word order / indentation ..... 0.5 point each
 * CAPF mode (options.fullMistakesOnly, BSF/CRPF/CISF/ITBP/SSB HCM):
 *   EVERY error = 1 full mistake, no half mistakes (Dawar, 2026-12-31).
 *
 * Free allowance and penalty:
 *   allowanceBasis = aligned expected tokens reached, i.e. expected tokens
 *                    up to and including the last expected token that has a
 *                    typed counterpart (the "attempted" region). Expected
 *                    tokens after that are the unattempted tail: they are
 *                    shown as category 'missing' with unattempted:true,
 *                    points 0, and are excluded from mistakeSummary, so a
 *                    student who typed half the passage is not charged a
 *                    missing-word mistake for every remaining word.
 *   allowedPoints  = floor(allowanceBasis * freeErrorPct / 100)
 *   excessPoints   = max(0, weightedPoints - allowedPoints)
 *   wordUnitsDeducted = excessPoints * penaltyPerExcess
 *   referenceAlignedUnits = allowanceBasis - extraTokens
 *                    (aligned expected tokens reached, minus extra typed
 *                    tokens, which do not correspond to any expected unit)
 *   netWordUnits   = max(0, referenceAlignedUnits - wordUnitsDeducted)
 *   netWpm         = netWordUnits / durationMin
 *   Allowance is allocated to the earliest mistakes first: a mistake is
 *   `penalized` when any part of its points falls beyond the allowance.
 *
 * Qualification:
 *   requiredUnits  = min(total expected tokens,
 *                        ceil(requiredWpm * durationMin))
 *   completedUnits = allowanceBasis - full-mistake (1-point) expected
 *                    tokens within the attempted region
 *   qualified      = netWpm >= requiredWpm AND
 *                    completedUnits >= requiredUnits
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NovaScoring = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var WEIGHTS = {
    missing: 1,
    extra: 1,
    incorrect: 1,
    capitalization: 0.5,
    spacing: 0.5,
    punctuation: 0.5,
    wordOrder: 0.5,
    singularPlural: 0.5,
    indentation: 0.5,
    correct: 0
  };

  /* CAPF: every error is 1 full mistake. */
  function weightsFor(fullMistakesOnly) {
    if (!fullMistakesOnly) return WEIGHTS;
    var w = {};
    Object.keys(WEIGHTS).forEach(function (k) { w[k] = k === 'correct' ? 0 : 1; });
    return w;
  }

  var SUMMARY_DEFS = [
    { type: 'missing', label: 'Missing word' },
    { type: 'extra', label: 'Extra / repeated word' },
    { type: 'incorrect', label: 'Incorrect / spelling' },
    { type: 'capitalization', label: 'Capitalization' },
    { type: 'spacing', label: 'Spacing' },
    { type: 'punctuation', label: 'Punctuation' },
    { type: 'wordOrder', label: 'Word order' },
    { type: 'singularPlural', label: 'Singular / plural' },
    { type: 'indentation', label: 'Indentation' }
  ];

  var PUNCT_DEFS = [
    { mark: '.', label: 'Full stop / danda', chars: ['.', '।'] },
    { mark: ',', label: 'Comma', chars: [','] },
    { mark: '?', label: 'Question mark', chars: ['?'] },
    { mark: '!', label: 'Exclamation mark', chars: ['!'] },
    { mark: ':', label: 'Colon', chars: [':'] },
    { mark: ';', label: 'Semicolon', chars: [';'] },
    { mark: '"', label: 'Quotes', chars: ['"', "'", '“', '”', '‘', '’'] },
    { mark: '-', label: 'Hyphen', chars: ['-', '–', '—'] }
  ];

  function round2(x) {
    var r = Math.round((x + Number.EPSILON) * 100) / 100;
    return r === 0 ? 0 : r; // avoid -0
  }

  /** Split text into whitespace-separated tokens (punctuation stays attached). */
  function tokenize(text) {
    if (text == null) return [];
    return String(text).match(/\S+/g) || [];
  }

  /** Key depressions per hour for a given WPM (1 word = 5 keys). */
  function kdphFor(wpm) {
    return wpm * 300;
  }

  /** Key depressions needed to type at `wpm` for `minutes`. */
  function keysFor(wpm, minutes) {
    return wpm * 5 * minutes;
  }

  function stripPunctuation(token) {
    return token.replace(/[^\p{L}\p{N}]/gu, '');
  }

  /*
   * Classify a substituted pair (expected vs typed at the same aligned slot):
   *   exact                       -> correct
   *   equal ignoring case only    -> capitalization (0.5)
   *   equal ignoring punct. only  -> punctuation (0.5)
   *   trailing s / es difference  -> singularPlural (0.5)
   *   anything else               -> incorrect (1)
   */
  function classifyPair(expected, typed) {
    if (expected === typed) return 'correct';
    if (expected.toLowerCase() === typed.toLowerCase()) return 'capitalization';
    var eCore = stripPunctuation(expected);
    var tCore = stripPunctuation(typed);
    if (eCore !== '' && eCore === tCore) return 'punctuation';
    var eLow = eCore.toLowerCase();
    var tLow = tCore.toLowerCase();
    if (eLow !== '' && tLow !== '' && isSingularPluralPair(eLow, tLow)) {
      return 'singularPlural';
    }
    return 'incorrect';
  }

  function isSingularPluralPair(a, b) {
    // One form is the other plus a trailing "s" or "es"
    // (book/books, class/classes, box/boxes, go/goes).
    return (
      a === b + 's' || a === b + 'es' ||
      b === a + 's' || b === a + 'es'
    );
  }

  function makeEntry(expected, typed, category, expectedIndex, typedIndex, weights) {
    return {
      expected: expected,
      typed: typed,
      category: category,
      points: (weights || WEIGHTS)[category] || 0,
      penalized: false,
      unattempted: false,
      _expectedIndex: expectedIndex == null ? null : expectedIndex,
      _typedIndex: typedIndex == null ? null : typedIndex
    };
  }

  /*
   * Non-cascading alignment: edit-distance DP over tokens.
   * Operations: match/substitute (classified above), delete expected
   * (missing, 1), insert typed (extra, 1), and an adjacent swapped pair
   * (wordOrder, 0.5 + 0.5). Costs are the mistake points, so one omitted
   * word costs exactly 1 missing and the following words stay correct,
   * and one extra word costs exactly 1 extra.
   *
   * A tiny epsilon growing with the expected index is added to diagonal
   * (match/substitute) costs purely as a tie-breaker: when a typed word
   * could equally be charged against an early or a late expected word,
   * the early alignment wins, leaving the later expected words as the
   * unattempted tail instead of charging them as missing.
   */
  function alignNonCascading(expected, typed, weights) {
    weights = weights || WEIGHTS;
    var n = expected.length;
    var m = typed.length;
    var EPS = 1e-7;
    var cost = [];
    var choice = [];
    var i, j;
    for (i = 0; i <= n; i++) {
      cost.push(new Array(m + 1).fill(0));
      choice.push(new Array(m + 1).fill(null));
    }
    for (i = 1; i <= n; i++) { cost[i][0] = i; choice[i][0] = 'missing'; }
    for (j = 1; j <= m; j++) { cost[0][j] = j; choice[0][j] = 'extra'; }

    for (i = 1; i <= n; i++) {
      for (j = 1; j <= m; j++) {
        var cat = classifyPair(expected[i - 1], typed[j - 1]);
        var best = cost[i - 1][j - 1] + weights[cat] + EPS * i;
        var bestChoice = 'pair';

        // Adjacent swapped pair: expected[i-2..i-1] typed in reverse order.
        if (i >= 2 && j >= 2 &&
            expected[i - 2] === typed[j - 1] &&
            expected[i - 1] === typed[j - 2] &&
            expected[i - 2] !== expected[i - 1]) {
          var swapCost = cost[i - 2][j - 2] + weights.wordOrder * 2 + EPS * i; // 0.5+0.5, CAPF 1+1
          if (swapCost < best - 1e-9) { best = swapCost; bestChoice = 'swap'; }
        }
        var missingCost = cost[i - 1][j] + weights.missing;
        if (missingCost < best - 1e-9) { best = missingCost; bestChoice = 'missing'; }
        var extraCost = cost[i][j - 1] + weights.extra;
        if (extraCost < best - 1e-9) { best = extraCost; bestChoice = 'extra'; }

        cost[i][j] = best;
        choice[i][j] = bestChoice;
      }
    }

    // Reconstruct backwards, then reverse.
    var entries = [];
    i = n; j = m;
    while (i > 0 || j > 0) {
      var c = (i >= 0 && j >= 0) ? choice[i][j] : null;
      if (i > 0 && j > 0 && c === 'pair') {
        entries.push(makeEntry(
          expected[i - 1], typed[j - 1],
          classifyPair(expected[i - 1], typed[j - 1]), i - 1, j - 1, weights));
        i--; j--;
      } else if (i >= 2 && j >= 2 && c === 'swap') {
        entries.push(makeEntry(expected[i - 1], typed[j - 1], 'wordOrder', i - 1, j - 1, weights));
        entries.push(makeEntry(expected[i - 2], typed[j - 2], 'wordOrder', i - 2, j - 2, weights));
        i -= 2; j -= 2;
      } else if (i > 0 && (j === 0 || c === 'missing')) {
        entries.push(makeEntry(expected[i - 1], null, 'missing', i - 1, null, weights));
        i--;
      } else if (j > 0) {
        entries.push(makeEntry(null, typed[j - 1], 'extra', null, j - 1, weights));
        j--;
      } else {
        break; // unreachable, guards against an infinite loop
      }
    }
    entries.reverse();
    return entries;
  }

  /*
   * Spacing / indentation pseudo-entries (non-cascading mode only; in
   * cascading mode a double space already cascades positionally, so
   * charging spacing again would double-count).
   *
   * Spacing: each extra space between two words on the same line is one
   * spacing occurrence (0.5) — a double space is 1, a triple space is 2.
   * Leading/trailing spaces and line breaks are not spacing errors.
   *
   * Indentation (best effort): a typed line starting with 3+ spaces where
   * the original line with the same index does not is one indentation
   * occurrence (0.5).
   */
  function spacingAndIndentation(originalText, typedText, weights) {
    var pseudos = []; // {entry, insertBeforeTypedIndex}
    var matches = [];
    var re = /\S+/g;
    var match;
    while ((match = re.exec(typedText)) !== null) {
      matches.push({ text: match[0], start: match.index, end: match.index + match[0].length });
    }

    for (var k = 0; k + 1 < matches.length; k++) {
      var gap = typedText.slice(matches[k].end, matches[k + 1].start);
      if (/^ {2,}$/.test(gap)) {
        for (var s = 0; s < gap.length - 1; s++) {
          pseudos.push({
            entry: makeEntry(null, ' ', 'spacing', null, null, weights),
            insertBeforeTypedIndex: k + 1
          });
        }
      }
    }

    var typedLines = typedText.split('\n');
    var originalLines = originalText.split('\n');
    var typedIndexCursor = 0;
    for (var line = 0; line < typedLines.length; line++) {
      var lineTokens = tokenize(typedLines[line]);
      var indent = typedLines[line].match(/^( {3,})\S/);
      var originalIndent = line < originalLines.length &&
        /^ {3,}\S/.test(originalLines[line]);
      if (indent && !originalIndent) {
        pseudos.push({
          entry: makeEntry(null, indent[1], 'indentation', null, null, weights),
          insertBeforeTypedIndex: typedIndexCursor
        });
      }
      typedIndexCursor += lineTokens.length;
    }
    return pseudos;
  }

  function insertPseudos(entries, pseudos) {
    pseudos.forEach(function (pseudo) {
      var at = -1;
      for (var i = 0; i < entries.length; i++) {
        if (entries[i]._typedIndex != null &&
            entries[i]._typedIndex >= pseudo.insertBeforeTypedIndex) {
          at = i;
          break;
        }
      }
      if (at === -1) {
        // Append before the unattempted tail (or at the very end).
        at = entries.length;
        for (var t = 0; t < entries.length; t++) {
          if (entries[t].unattempted) { at = t; break; }
        }
      }
      entries.splice(at, 0, pseudo.entry);
    });
  }

  /*
   * Cascading alignment (CRPF strict): positional comparison.
   * The typed raw text is split by single space, keeping empty strings,
   * so a double space produces an empty token. Newlines/tabs are first
   * normalised to single spaces and trailing spaces are ignored (a final
   * space after the last word is not an error).
   *
   *   - Omission shifts everything after it: following words mismatch
   *     positionally and are charged incorrect.
   *   - A double space likewise cascades (empty token vs the next
   *     expected word = missing 1, then the shift continues).
   *   - Omission + double space at the same place: the empty token aligns
   *     with the omitted expected word (missing, 1 point) and following
   *     words are back in sync — exactly 1 mistake in total.
   *   - Substitution at a position = 1 mistake, classified as
   *     capitalization / punctuation / singularPlural / incorrect.
   *   - Typed tokens beyond the expected length = extra (1 each).
   *   - Expected tokens beyond the typed length = unattempted tail
   *     (points 0), as in non-cascading mode.
   * Empty typed tokens appear in `tokens` with typed:'' and category
   * 'missing' (or 'extra' beyond the passage) but are not counted as
   * typed words and do not appear in `typedTokens`.
   */
  function alignCascading(expected, typedText, weights) {
    var raw = typedText.replace(/\r\n|\r|\n|\t/g, ' ').replace(/ +$/, '');
    var typedRaw = raw === '' ? [] : raw.split(' ');
    var entries = [];
    var typedWordIndex = 0;
    var total = Math.max(expected.length, typedRaw.length);

    for (var i = 0; i < total; i++) {
      if (i < expected.length && i < typedRaw.length) {
        var t = typedRaw[i];
        if (t === '') {
          entries.push(makeEntry(expected[i], '', 'missing', i, null, weights));
        } else {
          entries.push(makeEntry(
            expected[i], t, classifyPair(expected[i], t), i, typedWordIndex++, weights));
        }
      } else if (i >= expected.length) {
        var extra = typedRaw[i];
        entries.push(makeEntry(
          null, extra, 'extra', null,
          extra === '' ? null : typedWordIndex++, weights));
      } else {
        var tail = makeEntry(expected[i], null, 'missing', i, null, weights);
        tail.unattempted = true;
        tail.points = 0;
        entries.push(tail);
      }
    }
    return { entries: entries, typedRawLength: typedRaw.length };
  }

  function countMark(token, chars) {
    var count = 0;
    for (var i = 0; i < token.length; i++) {
      if (chars.indexOf(token[i]) !== -1) count++;
    }
    return count;
  }

  /*
   * Punctuation detail (best effort): for each mark present in the aligned
   * expected region or in the typed text, compare total counts.
   *   missing  = expected marks with no typed counterpart (count shortfall)
   *   added    = typed marks beyond the expected count
   *   mismatch = totals are equal but marks sit on different aligned
   *              tokens (counted as aligned pairs where the expected token
   *              carries a mark the typed token does not)
   */
  function punctuationDetail(expected, typed, basis, entries) {
    var detail = [];
    PUNCT_DEFS.forEach(function (def) {
      var expectedCount = 0;
      var typedCount = 0;
      var i;
      for (i = 0; i < basis && i < expected.length; i++) {
        expectedCount += countMark(expected[i], def.chars);
      }
      for (i = 0; i < typed.length; i++) {
        typedCount += countMark(typed[i], def.chars);
      }
      if (expectedCount + typedCount === 0) return; // mark not present

      var mismatch = 0;
      if (expectedCount === typedCount) {
        entries.forEach(function (entry) {
          if (entry.expected != null && entry.typed) {
            var diff = countMark(entry.expected, def.chars) -
                       countMark(entry.typed, def.chars);
            if (diff > 0) mismatch += diff;
          }
        });
      }
      detail.push({
        mark: def.mark,
        label: def.label,
        missing: Math.max(0, expectedCount - typedCount),
        added: Math.max(0, typedCount - expectedCount),
        mismatch: mismatch
      });
    });
    return detail;
  }

  function analyze(originalText, typedText, options) {
    originalText = originalText == null ? '' : String(originalText);
    typedText = typedText == null ? '' : String(typedText);
    options = options || {};

    var cascading = !!options.cascading;
    var fullMistakesOnly = !!options.fullMistakesOnly; // CAPF: every error = 1
    var weights = weightsFor(fullMistakesOnly);
    // durationMin is the actual minutes used; fall back to 1 if missing
    // or invalid so speeds never divide by zero.
    var durationMin = Number(options.durationMin);
    if (!isFinite(durationMin) || durationMin <= 0) durationMin = 1;
    var requiredWpm = options.requiredWpm == null ? 35 : Number(options.requiredWpm);
    var freeErrorPct = options.freeErrorPct == null ? 5 : Number(options.freeErrorPct);
    var penaltyPerExcess = options.penaltyPerExcess == null ? 10 : Number(options.penaltyPerExcess);
    var backspaceCount = options.backspaceCount == null ? 0 : Number(options.backspaceCount);
    var requiredAccuracy = options.requiredAccuracy == null ? 0 : Number(options.requiredAccuracy);
    /* 'net-correct' (JKSSB Junior Assistant): net speed = correct words
       per minute, every wrong/missing/extra word simply does not count,
       no free allowance and no extra penalty; qualification also needs
       accuracy >= requiredAccuracy (90%). */
    var netCorrectMode = options.scoringMode === 'net-correct';
    /* 'error-limit' (SSC CHSL/CGL DEST, DSSSB, KVS): net speed counts
       correct key depressions (correct word + 1 space each) / 5 / min,
       and qualification also needs weighted error % <= errorLimitPct.
       'fixed-allowance' (UPSSSC JA): first N mistakes free, each excess
       mistake deducts penaltyPerExcess words (wrong word + 5 correct). */
    var errorLimitMode = options.scoringMode === 'error-limit';
    var fixedAllowanceMode = options.scoringMode === 'fixed-allowance';
    var errorLimitPct = options.errorLimitPct == null ? 0 : Number(options.errorLimitPct);
    var allowedMistakesFixed = options.allowedMistakes == null ? 0 : Number(options.allowedMistakes);

    var expected = tokenize(originalText);
    var typed = tokenize(typedText);

    var entries;
    var basis; // aligned expected tokens reached (attempted region size)

    if (cascading) {
      var cascaded = alignCascading(expected, typedText, weights);
      entries = cascaded.entries;
      basis = Math.min(cascaded.typedRawLength, expected.length);
    } else {
      entries = alignNonCascading(expected, typed, weights);
      var lastAligned = -1;
      entries.forEach(function (entry) {
        if (entry._expectedIndex != null && entry._typedIndex != null &&
            entry._expectedIndex > lastAligned) {
          lastAligned = entry._expectedIndex;
        }
      });
      basis = lastAligned + 1;
      // Unattempted tail: missing entries beyond the last aligned
      // expected token carry no points and are excluded from the summary.
      entries.forEach(function (entry) {
        if (entry.category === 'missing' &&
            entry._expectedIndex != null &&
            entry._expectedIndex > lastAligned) {
          entry.unattempted = true;
          entry.points = 0;
        }
      });
      insertPseudos(entries, spacingAndIndentation(originalText, typedText, weights));
    }

    // ---- Tallies -------------------------------------------------------
    var weightedPoints = 0;
    var fullMistakes = 0;
    var halfMistakes = 0;
    var correctWords = 0;
    var extraTokens = 0;
    var unattemptedWords = 0;
    var fullMistakeExpectedTokens = 0;

    entries.forEach(function (entry) {
      if (entry.unattempted) { unattemptedWords++; return; }
      weightedPoints += entry.points;
      if (entry.points === 1) fullMistakes++;
      else if (entry.points === 0.5) halfMistakes++;
      if (entry.category === 'correct') correctWords++;
      if (entry.category === 'extra') extraTokens++;
      if (entry._expectedIndex != null && entry._expectedIndex < basis &&
          entry.points === 1) {
        fullMistakeExpectedTokens++;
      }
    });

    var wordsTyped = typed.length;
    var wrongWords = Math.max(0, wordsTyped - correctWords);

    // ---- Allowance, penalty, penalized flags ---------------------------
    var allowanceBasis = basis;
    var allowedPoints = (netCorrectMode || errorLimitMode) ? 0
      : fixedAllowanceMode ? allowedMistakesFixed
      : Math.floor(allowanceBasis * freeErrorPct / 100);
    var excessPoints = Math.max(0, weightedPoints - allowedPoints);
    var wordUnitsDeducted = (netCorrectMode || errorLimitMode) ? wrongWords
      : excessPoints * penaltyPerExcess;
    var referenceAlignedUnits = allowanceBasis - extraTokens;
    /* Correct key depressions: each correct word's characters + 1 space. */
    var correctKeystrokes = 0;
    entries.forEach(function (entry) {
      if (entry.category === 'correct' && entry.typed) {
        correctKeystrokes += entry.typed.length + 1;
      }
    });
    var correctKeyUnits = correctKeystrokes / 5;
    var netWordUnits = netCorrectMode ? correctWords
      : errorLimitMode ? correctKeyUnits
      : Math.max(0, referenceAlignedUnits - wordUnitsDeducted);

    var allowanceLeft = allowedPoints;
    entries.forEach(function (entry) {
      if (entry.unattempted || entry.points === 0) {
        entry.penalized = false;
        return;
      }
      // Earliest mistakes consume the allowance first; a mistake is
      // penalized if any part of it falls beyond the allowance.
      entry.penalized = allowanceLeft < entry.points;
      allowanceLeft = Math.max(0, allowanceLeft - entry.points);
    });

    // ---- Speed ----------------------------------------------------------
    var keystrokesTyped = typedText.length;
    var totalKeystrokesGiven = originalText.length;
    var grossWordUnits = keystrokesTyped / 5;
    var grossWpm = grossWordUnits / durationMin;
    var netWpm = netWordUnits / durationMin;
    var kdph = keystrokesTyped * 60 / durationMin;

    // ---- Accuracy -------------------------------------------------------
    var accuracy = correctWords / Math.max(1, wordsTyped) * 100;
    var weightedErrorRate;
    if (allowanceBasis > 0) {
      weightedErrorRate = weightedPoints / allowanceBasis * 100;
    } else {
      weightedErrorRate = weightedPoints > 0 ? 100 : 0;
    }
    var weightedAccuracy = Math.max(0, 100 - weightedErrorRate);

    // ---- Qualification --------------------------------------------------
    var requiredUnits = Math.min(
      errorLimitMode ? Math.floor(originalText.length / 5) : expected.length,
      Math.ceil(requiredWpm * durationMin));
    var completedUnits = errorLimitMode ? Math.floor(correctKeyUnits)
      : allowanceBasis - fullMistakeExpectedTokens;
    /* Qualification is decided ONLY on post-penalty net speed:
       penalty words are subtracted first (netWordUnits above), then
       netWpm is compared with the required speed. No rounding-up:
       34.99 WPM does not qualify against a 35 WPM requirement. */
    var qualified = netWpm >= requiredWpm - 1e-9 &&
                    completedUnits >= requiredUnits &&
                    (!requiredAccuracy || accuracy >= requiredAccuracy - 1e-9) &&
                    (!errorLimitPct || weightedErrorRate <= errorLimitPct + 1e-9);

    // ---- Mistake summary (always 9 rows) --------------------------------
    var mistakeSummary = SUMMARY_DEFS.map(function (def) {
      var row = {
        type: def.type,
        label: def.label,
        occurrences: 0,
        penalized: 0,
        notPenalized: 0,
        points: 0
      };
      entries.forEach(function (entry) {
        if (entry.unattempted || entry.category !== def.type) return;
        row.occurrences++;
        row.points += entry.points;
        if (entry.penalized) row.penalized++;
        else row.notPenalized++;
      });
      return row;
    });

    // ---- Token views ------------------------------------------------------
    var tokens = entries.map(function (entry) {
      return {
        expected: entry.expected,
        typed: entry.typed,
        category: entry.category,
        points: entry.points,
        penalized: entry.penalized,
        unattempted: !!entry.unattempted
      };
    });

    var categoryByExpectedIndex = new Array(expected.length).fill('missing');
    entries.forEach(function (entry) {
      if (entry._expectedIndex != null) {
        categoryByExpectedIndex[entry._expectedIndex] = entry.category;
      }
    });
    var originalTokens = expected.map(function (text, index) {
      return { text: text, category: categoryByExpectedIndex[index] };
    });

    var typedTokens = [];
    entries.forEach(function (entry) {
      // Every real typed token, in order. Empty cascading tokens and
      // spacing/indentation pseudo-entries are not typed words.
      if (entry._typedIndex != null && entry.typed) {
        typedTokens.push({ text: entry.typed, category: entry.category });
      }
    });
    // typedTokens must cover every typed token even if alignment ever
    // dropped one; fall back to the raw token list in that case.
    if (typedTokens.length !== typed.length) {
      typedTokens = typed.map(function (text) {
        var found = null;
        entries.forEach(function (entry) {
          if (!found && entry.typed === text && entry._typedIndex != null) {
            found = entry.category;
          }
        });
        return { text: text, category: found || 'incorrect' };
      });
    }

    return {
      tokens: tokens,
      originalTokens: originalTokens,
      typedTokens: typedTokens,
      totalKeystrokesGiven: totalKeystrokesGiven,
      keystrokesTyped: keystrokesTyped,
      wordsTyped: wordsTyped,
      correctWords: correctWords,
      wrongWords: wrongWords,
      fullMistakes: fullMistakes,
      halfMistakes: halfMistakes,
      fullMistakesOnly: fullMistakesOnly,
      weightedPoints: weightedPoints,
      allowedPoints: allowedPoints,
      excessPoints: excessPoints,
      grossWordUnits: round2(grossWordUnits),
      netWordUnits: round2(netWordUnits),
      wordUnitsDeducted: round2(wordUnitsDeducted),
      penaltyWords: (netCorrectMode || errorLimitMode) ? 0 : round2(wordUnitsDeducted),
      correctKeystrokes: correctKeystrokes,
      errorLimitPct: errorLimitPct,
      grossWpm: round2(grossWpm),
      netWpm: round2(netWpm),
      kdph: round2(kdph),
      accuracy: round2(accuracy),
      weightedErrorRate: round2(weightedErrorRate),
      weightedAccuracy: round2(weightedAccuracy),
      requiredUnits: requiredUnits,
      completedUnits: completedUnits,
      qualified: qualified,
      backspaceCount: backspaceCount,
      unattemptedWords: unattemptedWords,
      mistakeSummary: mistakeSummary,
      punctuationDetail: punctuationDetail(expected, typed, basis, entries),
      scoreCalc: {
        actualWords: wordsTyped,
        charactersInScoring: keystrokesTyped,
        countedWordUnits: round2(grossWordUnits),
        weightedMistakePoints: weightedPoints,
        allowanceBasis: allowanceBasis,
        freeErrorAllowance: allowedPoints,
        excessMistakes: excessPoints,
        referenceAlignedUnits: referenceAlignedUnits,
        wordUnitsDeducted: round2(wordUnitsDeducted),
        penaltyWords: (netCorrectMode || errorLimitMode) ? 0 : round2(wordUnitsDeducted),
        correctKeystrokes: correctKeystrokes,
        errorLimitPct: errorLimitPct,
        netWordUnits: round2(netWordUnits),
        timeUsedMin: durationMin,
        accuracyDenominator: allowanceBasis,
        weightedErrorRate: round2(weightedErrorRate),
        accuracy: round2(accuracy),
        grossWpm: round2(grossWpm),
        netWpm: round2(netWpm),
        kdph: round2(kdph)
      }
    };
  }

  return {
    analyze: analyze,
    tokenize: tokenize,
    kdphFor: kdphFor,
    keysFor: keysFor
  };
});
