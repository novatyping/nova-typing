/* Nova Typing — dependency-free PDF generator.
 *
 * Print layout follows the AR Typing Platform (artypingplatform.com)
 * bundle-PDF structure, with Nova Typing branding:
 *   plain black-on-white portrait A4, thin black rectangular border
 *   inset from the page edges on every page, centered serif footer
 *   below the border: "Nova Typing - <siteUrl> | Page N of Total";
 *   bundle cover page (series line, rule, bold title, subtitle, rule,
 *   centered Total/Easy/Medium/Hard/Language stats, site URL);
 *   "Passage Index" table (Sl. | Passage Title | Date | Difficulty);
 *   passage pages with a centered bold serif 3-line header
 *   ("English Passage Id <id>", passage title,
 *   "Words: n | Characters: n | Date: d | <Exam> | <Difficulty>"),
 *   small black circular logo at top-right and a rule under the header;
 *   single-paragraph serif body, left-aligned, with the cumulative
 *   character count printed at the right end of every line.
 * One passage per passage-start; a long passage continues on the next
 * page with the header repeated. No colour, banner, instructions,
 * timer or watermark. Result/report PDFs keep their detailed body in
 * the same bordered serif style.
 *
 * Latin text only (Times); Devanagari falls back to browser Print.
 */
(function (global) {
  'use strict';

  /* ---------------- page geometry (points) ---------------- */
  var PAGE_W = 595, PAGE_H = 842;            // A4 portrait
  var BORDER_X = 28, BORDER_Y = 42;          // border inset from edges
  var BORDER_W = PAGE_W - BORDER_X * 2;      // 539
  var BORDER_H = PAGE_H - 28 - BORDER_Y;     // top inset 28 -> 772
  var INNER_X = 48;                          // text left inside border
  var INNER_R = PAGE_W - 48;                 // 547, text right inside border
  var COUNT_R = INNER_R;                     // line-count column right edge
  var BODY_R = 500;                          // passage text right edge
  var BODY_W = BODY_R - INNER_X;             // 452
  var BODY_SIZE = 13.5, BODY_LEADING = 21.5; // serif ~13.5pt, ~1.6 spacing
  var HEADER_RULE_Y = 728;
  var BODY_BASE = 702;                       // first body baseline
  var BODY_MIN_BASE = 66;                    // last usable baseline
  var FOOTER_BASE = 24;                      // below the border
  var BLACK = [0, 0, 0], WHITE = [1, 1, 1];

  /* Times-Roman / Times-Bold glyph widths (units per 1000 em), ASCII 32-126. */
  var W_REG = [250,333,408,500,500,833,778,180,333,333,500,564,250,333,250,278,500,500,500,500,500,500,500,500,500,500,278,278,564,564,564,444,921,722,667,667,722,611,556,722,722,333,389,722,611,889,722,722,556,722,667,556,611,722,722,944,722,722,611,333,278,333,469,500,333,444,500,444,500,444,333,500,500,278,278,500,278,778,500,500,500,500,333,389,278,500,500,722,500,500,444,480,200,480,541];
  var W_BOLD = [250,333,555,500,500,1000,833,278,333,333,570,570,250,333,250,278,500,500,500,500,500,500,500,500,500,500,333,333,570,570,570,556,930,722,722,722,722,667,611,778,778,389,500,778,667,944,722,778,611,778,722,556,667,722,722,1000,722,722,667,333,278,333,474,500,333,500,556,444,556,444,333,500,556,278,333,556,278,833,556,500,556,556,389,389,333,556,500,722,500,556,444,394,220,394,520];

  function clean(s) {
    return String(s == null ? '' : s)
      .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...')
      /* Devanagari Times mein nahi hai: spaces bana kar page blank
         dikhane ke bajaye saaf placeholder likho (v1.8.39). */
      .replace(/[\u0900-\u097F]+/g, '[Hindi text]')
      .replace(/[^\x20-\x7E]/g, ' ');
  }
  function esc(s) {
    return clean(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  }
  function normalize(text) { return clean(text).replace(/\s+/g, ' ').trim(); }
  function wordCount(text) {
    var t = normalize(text);
    return t ? t.split(' ').length : 0;
  }

  function textWidth(text, size, bold) {
    var table = bold ? W_BOLD : W_REG, w = 0, t = clean(text);
    for (var i = 0; i < t.length; i++) {
      var c = t.charCodeAt(i);
      w += (c >= 32 && c <= 126 ? table[c - 32] : 500) / 1000 * size;
    }
    return w;
  }

  /* Shrink font (to minSize), then truncate with "..." so text fits maxW. */
  function fitText(text, size, bold, maxW, minSize) {
    var t = clean(text).trim(), s = size;
    while (s > minSize && textWidth(t, s, bold) > maxW) s -= 0.5;
    if (textWidth(t, s, bold) > maxW) {
      while (t.length > 1 && textWidth(t + '...', s, bold) > maxW) t = t.slice(0, -1);
      t = t.trim() + '...';
    }
    return { text: t, size: s };
  }

  function siteHost() {
    var cfg = global.NOVA_CONFIG || {};
    var url = cfg.siteUrl || 'https://nova-typing.vercel.app';
    return String(url).replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  }
  function todayLabel() {
    var d = new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return p(d.getDate()) + '-' + p(d.getMonth() + 1) + '-' + d.getFullYear();
  }

  /* ---------------- wrapping ---------------- */
  /* Wrap one paragraph to BODY_W at BODY_SIZE. Each line carries the
     cumulative character count (with spaces) up to its end, printed in
     the right-hand column; the last line's count is the passage total. */
  function wrapPassage(text) {
    var full = normalize(text);
    var words = full ? full.split(' ') : [];
    var lines = [], line = [], lineW = 0, offset = 0;
    var spaceW = textWidth(' ', BODY_SIZE, false);
    words.forEach(function (word) {
      var w = textWidth(word, BODY_SIZE, false);
      if (line.length && lineW + spaceW + w > BODY_W) {
        var lineText = line.join(' ');
        lines.push({ text: lineText, chars: offset + lineText.length });
        offset += lineText.length + 1; /* the space joining to next line */
        line = []; lineW = 0;
      }
      lineW += (line.length ? spaceW : 0) + w;
      line.push(word);
    });
    if (line.length) {
      var last = line.join(' ');
      lines.push({ text: last, chars: offset + last.length });
    }
    return lines;
  }

  /* Wrap arbitrary text to a width at a size (cover title, detail body). */
  function wrapTo(text, size, bold, maxW) {
    var words = normalize(text).split(' ').filter(Boolean);
    var lines = [], line = '', lineW = 0;
    var spaceW = textWidth(' ', size, bold);
    words.forEach(function (word) {
      var w = textWidth(word, size, bold);
      if (line && lineW + spaceW + w > maxW) {
        lines.push(line); line = ''; lineW = 0;
      }
      lineW += (line ? spaceW : 0) + w;
      line += (line ? ' ' : '') + word;
    });
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  }

  /* Legacy helper kept for compatibility: wrap by character count. */
  function wrap(text, maxChars) {
    var lines = [];
    String(text || '').split(/\n/).forEach(function (para) {
      if (!para.trim()) { lines.push(''); return; }
      var words = para.split(/\s+/), line = '';
      words.forEach(function (w) {
        if ((line + ' ' + w).trim().length > maxChars) { lines.push(line.trim()); line = w; }
        else line += ' ' + w;
      });
      if (line.trim()) lines.push(line.trim());
    });
    return lines;
  }

  /* Detailed body (result/report): preserve lines, wrap long ones. */
  function detailItems(body) {
    var items = [];
    String(body || '').split(/\n/).forEach(function (raw) {
      var line = clean(raw).replace(/\s+$/g, '');
      if (!line.trim()) { items.push({ blank: true, leading: 9 }); return; }
      var heading = /:\s*$/.test(line) && line.trim().length <= 60;
      var size = heading ? 13 : 12.5, leading = heading ? 22 : 19;
      wrapTo(line, size, heading, INNER_R - INNER_X).forEach(function (t) {
        items.push({ text: t, size: size, leading: leading, bold: heading });
      });
    });
    return items;
  }

  /* ---------------- drawing primitives ---------------- */
  function num(n) { return Math.round(n * 100) / 100; }
  function text(x, y, str, size, bold, col) {
    /* Tm (absolute matrix) + explicit Tr/Tz: strict/old mobile viewers
       Td-relative text kabhi blank dikhate hain (v1.8.42). */
    return 'q ' + num((col || BLACK)[0]) + ' ' + num((col || BLACK)[1]) + ' ' +
      num((col || BLACK)[2]) + ' rg\n' +
      'BT /' + (bold ? 'F2' : 'F1') + ' ' + num(size) + ' Tf 0 Tr 100 Tz ' +
      '1 0 0 1 ' + num(x) + ' ' + num(y) + ' Tm (' + esc(str) + ') Tj ET Q\n';
  }
  function centered(y, str, size, bold, maxW) {
    var f = fitText(str, size, bold, maxW || (INNER_R - INNER_X), Math.min(9, size));
    return text((PAGE_W - textWidth(f.text, f.size, bold)) / 2, y, f.text, f.size, bold);
  }
  function rule(x1, x2, y, width) {
    return '0 0 0 RG ' + num(width || 0.8) + ' w ' +
      num(x1) + ' ' + num(y) + ' m ' + num(x2) + ' ' + num(y) + ' l S\n';
  }
  function border() {
    return '0 0 0 RG 0.9 w ' + BORDER_X + ' ' + BORDER_Y + ' ' +
      BORDER_W + ' ' + BORDER_H + ' re S\n';
  }
  function footer(pageNo, total) {
    var s = 'Nova Typing - ' + siteHost() + ' | Page ' + pageNo + ' of ' + total;
    return centered(FOOTER_BASE, s, 10, false);
  }
  /* Small black circular logo, top-right inside the border. */
  function logo() {
    var cx = INNER_R - 14, cy = 782, r = 16, k = r * 0.5523;
    var s = '0 0 0 rg ' +
      num(cx + r) + ' ' + num(cy) + ' m ' +
      num(cx + r) + ' ' + num(cy + k) + ' ' + num(cx + k) + ' ' + num(cy + r) + ' ' + num(cx) + ' ' + num(cy + r) + ' c ' +
      num(cx - k) + ' ' + num(cy + r) + ' ' + num(cx - r) + ' ' + num(cy + k) + ' ' + num(cx - r) + ' ' + num(cy) + ' c ' +
      num(cx - r) + ' ' + num(cy - k) + ' ' + num(cx - k) + ' ' + num(cy - r) + ' ' + num(cx) + ' ' + num(cy - r) + ' c ' +
      num(cx + k) + ' ' + num(cy - r) + ' ' + num(cx + r) + ' ' + num(cy - k) + ' ' + num(cx + r) + ' ' + num(cy) + ' c f\n';
    s += text(cx - textWidth('N', 17, true) / 2, cy - 6, 'N', 17, true, WHITE);
    return s;
  }

  /* ---------------- page kinds ---------------- */
  function renderCover(pg) {
    var s = '';
    s += centered(688, pg.series || 'Nova Typing PDF Bundle Series', 13, false);
    s += rule(150, PAGE_W - 150, 668, 0.8);
    var titleLines = wrapTo(pg.title || 'English Typing Test', 23, true, 440).slice(0, 3);
    var y = 622;
    titleLines.forEach(function (ln) { s += centered(y, ln, 23, true); y -= 30; });
    if (pg.subtitle) { s += centered(y - 6, pg.subtitle, 14, false); y -= 34; }
    s += rule(150, PAGE_W - 150, y - 4, 0.8);
    y -= 52;
    (pg.stats || []).forEach(function (row) {
      s += centered(y, row[0] + ': ' + row[1], 14, false);
      y -= 26;
    });
    s += centered(118, siteHost(), 13, true);
    s += centered(92, 'Developer: MrHCM (DAWAR MASOOD)', 10.5, false);
    return [s];
  }

  function renderIndex(pg) {
    var rows = pg.rows || [];
    var streams = [];
    var perPage = 34, rowH = 18.5;
    for (var i = 0; i < Math.max(1, rows.length); i += perPage) {
      var s = '';
      s += centered(778, pg.title || 'Passage Index', 18, true);
      s += rule(INNER_X, INNER_R, 762, 0.9);
      var hy = 740;
      s += text(56, hy, 'Sl.', 12.5, true);
      s += text(96, hy, 'Passage Title', 12.5, true);
      s += text(386, hy, 'Date', 12.5, true);
      s += text(466, hy, 'Difficulty', 12.5, true);
      s += rule(INNER_X, INNER_R, hy - 7, 0.8);
      var y = hy - 7 - rowH;
      rows.slice(i, i + perPage).forEach(function (r) {
        s += text(56, y, String(r.sl), 12, false);
        var t = fitText(r.title || '', 12, false, 278, 10);
        s += text(96, y, t.text, t.size, false);
        s += text(386, y, r.date || '', 12, false);
        s += text(466, y, r.difficulty || '', 12, false);
        y -= rowH;
      });
      streams.push(s);
    }
    return streams;
  }

  function passageHeader(pg) {
    var lang = pg.language === 'hi' ? 'Hindi' : 'English';
    var s = logo();
    s += centered(788, lang + ' Passage Id ' + (pg.passageId != null ? pg.passageId : 1), 13, true, 420);
    s += centered(766, pg.title || 'Typing Passage', 15, true, 420);
    var meta = 'Words: ' + pg.words + ' | Characters: ' + pg.characters +
      ' | Date: ' + pg.date + ' | ' + pg.examLabel + ' | ' + pg.difficulty;
    s += centered(744, meta, 11.5, true, 470);
    s += rule(INNER_X, INNER_R, HEADER_RULE_Y, 0.9);
    return s;
  }

  function renderPassage(pg) {
    var lines = wrapPassage(pg.body);
    var perPage = Math.floor((BODY_BASE - BODY_MIN_BASE) / BODY_LEADING) + 1;
    var head = passageHeader(pg);
    var streams = [];
    for (var i = 0; i < Math.max(1, lines.length); i += perPage) {
      var s = head;
      lines.slice(i, i + perPage).forEach(function (ln, li) {
        var baseline = BODY_BASE - li * BODY_LEADING;
        s += text(INNER_X, baseline, ln.text, BODY_SIZE, false);
        var count = String(ln.chars);
        s += text(COUNT_R - textWidth(count, 11, false), baseline, count, 11, false);
      });
      streams.push(s);
    }
    return streams;
  }

  function renderDetail(pg) {
    var head = logo();
    head += centered(782, pg.title || 'Nova Typing', 16, true, 420);
    if (pg.subtitle) head += centered(758, pg.subtitle, 12, false, 440);
    head += rule(INNER_X, INNER_R, HEADER_RULE_Y, 0.9);
    var streams = [], s = head, baseline = BODY_BASE, started = false;
    detailItems(pg.body).forEach(function (it) {
      if (started) baseline -= it.leading;
      if (baseline < BODY_MIN_BASE) {
        streams.push(s); s = head; baseline = BODY_BASE;
      }
      started = true;
      if (!it.blank) s += text(INNER_X, baseline, it.text, it.size, it.bold);
    });
    streams.push(s);
    return streams;
  }

  /* Accept new fields, and map the old blue-banner fields so any older
     caller still produces a correct bordered passage page. */
  function normalizePage(pg, index) {
    pg = pg || {};
    var kind = pg.kind || 'passage';
    var body = pg.body || '';
    if (kind === 'cover' || kind === 'index') return { kind: kind, raw: pg };
    if (kind === 'detail') {
      return {
        kind: 'detail', body: body,
        title: pg.title || pg.bannerTitle || pg.passageTitle || 'Nova Typing',
        subtitle: pg.subtitle || pg.rightMeta || ''
      };
    }
    var id = pg.passageId != null ? pg.passageId
      : (pg.paraLabel ? parseInt(String(pg.paraLabel).replace(/\D/g, ''), 10) || index + 1
        : index + 1);
    return {
      kind: 'passage', body: body, passageId: id,
      title: pg.title || pg.passageTitle || 'Typing Passage',
      language: pg.language || 'en',
      words: pg.words != null ? pg.words : wordCount(body),
      characters: pg.characters != null ? pg.characters : normalize(body).length,
      date: pg.date || todayLabel(),
      examLabel: pg.examLabel || 'Nova Typing',
      difficulty: pg.difficulty || (pg.pill
        ? String(pg.pill).toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); })
        : 'Medium')
    };
  }

  function renderPage(pg) {
    if (pg.kind === 'cover') return renderCover(pg.raw);
    if (pg.kind === 'index') return renderIndex(pg.raw);
    if (pg.kind === 'detail') return renderDetail(pg);
    return renderPassage(pg);
  }

  /* Assemble rendered page streams into final PDF Blob (text-based,
     no canvas screenshot — mobile par hang/OOM nahi hota). */
  function assemblePdf(streams) {
    var objects = [];
    function addObj(content) { objects.push(content); return objects.length; }
    var total = streams.length;
    streams = streams.map(function (s, i) { return border() + s + footer(i + 1, total); });
    var contentIds = streams.map(function (stream) {
      if (stream.slice(-1) !== '\n') stream += '\n';
      return addObj('<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream');
    });
    var fontId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>');
    var fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>');
    var pagesId = objects.length + contentIds.length + 1;
    var pageIds = contentIds.map(function (cid) {
      return addObj('<< /Type /Page /Parent ' + pagesId + ' 0 R /MediaBox [0 0 ' + PAGE_W + ' ' + PAGE_H + '] ' +
        '/Contents ' + cid + ' 0 R ' +
        '/Resources << /ProcSet [/PDF /Text] /Font << /F1 ' + fontId + ' 0 R /F2 ' + fontBoldId + ' 0 R >> >> >>');
    });
    var pagesObjId = addObj('<< /Type /Pages /Kids [' +
      pageIds.map(function (i) { return i + ' 0 R'; }).join(' ') + '] /Count ' + pageIds.length + ' >>');
    var catalogId = addObj('<< /Type /Catalog /Pages ' + pagesObjId + ' 0 R >>');
    var now = new Date();
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    var stamp = 'D:' + now.getFullYear() + p2(now.getMonth() + 1) + p2(now.getDate()) +
      p2(now.getHours()) + p2(now.getMinutes()) + p2(now.getSeconds());
    var infoId = addObj('<< /Title (Nova Typing) /Creator (Nova Typing) ' +
      '/Producer (Nova Typing) /CreationDate (' + stamp + ') /ModDate (' + stamp + ') >>');
    var fileId = '<' + (stamp.replace(/\D/g, '') + '4e6f7661547970696e67').slice(0, 32) + '>';
    /* Binary marker line: kuch mobile PDF viewers iske bina file ko
       text samajh kar blank/corrupt dikhate hain (v1.8.39). Offsets
       isi string par bante hain, isliye marker pehle jodna zaroori. */
    var out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
    var offsets = [0];
    objects.forEach(function (content, idx) {
      offsets.push(out.length);
      out += (idx + 1) + ' 0 obj\n' + content + '\nendobj\n';
    });
    var xrefPos = out.length;
    out += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
    for (var i = 1; i <= objects.length; i++) {
      out += ('0000000000' + offsets[i]).slice(-10) + ' 00000 n \n';
    }
    out += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root ' + catalogId +
      ' 0 R /Info ' + infoId + ' 0 R /ID [' + fileId + fileId + '] >>\nstartxref\n' + xrefPos + '\n%%EOF\n';
    /* Latin-1 bytes: Blob string UTF-8 encode karta hai, jisse binary
       marker ke bytes badal kar xref offsets galat ho jate. */
    var bytes = new Uint8Array(out.length);
    for (var bi = 0; bi < out.length; bi++) bytes[bi] = out.charCodeAt(bi) & 0xFF;
    return new Blob([bytes], { type: 'application/pdf' });
  }

  /* pages: [{kind:'cover'|'index'|'passage'|'detail', ...}] -> Blob */
  function buildPdf(pages) {
    var streams = [];
    (pages && pages.length ? pages : [{ body: '' }]).forEach(function (pg, i) {
      renderPage(normalizePage(pg, i)).forEach(function (s) { streams.push(s); });
    });
    if (!streams.length || streams.join('').indexOf(' Tj') < 0) {
      streams = [renderDetail({ kind: 'detail', title: 'Nova Typing',
        body: 'No content was available for this PDF. Please try again.' })[0]];
    }
    return assemblePdf(streams);
  }

  function yieldToUi() {
    return new Promise(function (resolve) { setTimeout(resolve, 0); });
  }

  /* Chunked async build: har kuch pages ke baad UI ko saans milti hai,
     progress milta hai, aur 30s se zyada lage to saaf error — freeze kabhi nahi. */
  function buildPdfAsync(pages, onProgress) {
    var list = pages && pages.length ? pages : [{ body: '' }];
    var streams = [], started = Date.now();
    function step(i) {
      if (Date.now() - started > 30000) return Promise.reject(new Error('pdf timeout'));
      var chunkEnd = Math.min(list.length, i + 4);
      for (; i < chunkEnd; i++) {
        renderPage(normalizePage(list[i], i)).forEach(function (s) { streams.push(s); });
      }
      if (onProgress) { try { onProgress(Math.round(i / list.length * 100)); } catch (e) {} }
      if (i >= list.length) {
        if (!streams.length || streams.join('').indexOf(' Tj') < 0) {
          return Promise.reject(new Error('pdf empty'));
        }
        var blob = assemblePdf(streams);
        if (!blob || blob.size < 800) return Promise.reject(new Error('pdf empty'));
        return Promise.resolve(blob);
      }
      return yieldToUi().then(function () { return step(i); });
    }
    return Promise.resolve().then(function () { return step(0); });
  }

  function saveBlob(filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    /* Mobile par download shuru hone mein waqt lag sakta hai; anchor +
       URL 180s rakho (fallback link jitna) (v1.8.39). URL return karo taaki caller fallback
       "tap to open" link bhi de sake (v1.8.41). */
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 180000);
    blob._novaUrl = url;
    return blob;
  }
  /* Fallback: PDF naye tab mein kholo (iOS / in-app browser jahan
     download attribute ignore hota hai). */
  function openBlob(blob) {
    var url = blob._novaUrl || URL.createObjectURL(blob);
    var w = window.open(url, '_blank');
    if (!w) { window.location.href = url; }
    return url;
  }

  function download(filename, pages) {
    return saveBlob(filename, buildPdf(pages));
  }

  function downloadAsync(filename, pages, onProgress) {
    return buildPdfAsync(pages, onProgress).then(function (blob) {
      return saveBlob(filename, blob);
    });
  }

  function hasDevanagari(text) { return /[\u0900-\u097F]/.test(text || ''); }


  /* v1.8.56: Live Room leaderboard share image (host auto-share ready).
     Rank 1/2/3 gold/silver/bronze badges, phir saare students rank order mein. */
  function leaderboardImage(rows, meta) {
    rows = rows || []; meta = meta || {};
    var W = 1080, rowH = 92, H = 360 + Math.max(1, rows.length) * rowH + 130;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    var g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#03151f'); g.addColorStop(0.55, '#062a38'); g.addColorStop(1, '#0284c7');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.textAlign = 'center'; c.fillStyle = '#6ee7b7';
    c.font = 'bold 44px Arial,sans-serif'; c.fillText('NOVA TYPING', W / 2, 78);
    c.fillStyle = '#ffffff'; c.font = 'bold 62px Arial,sans-serif';
    c.fillText('🏆 Live Room Leaderboard', W / 2, 152);
    c.font = '36px Arial,sans-serif'; c.fillStyle = '#bae6fd';
    c.fillText(String(meta.exam || '') + '  ·  ' + String(meta.date || ''), W / 2, 208);
    c.font = '32px Arial,sans-serif';
    c.fillText('Final Rank by Net WPM & Accuracy', W / 2, 256);
    var badges = ['🥇 Rank 1 · Gold', '🥈 Rank 2 · Silver', '🥉 Rank 3 · Bronze'];
    var fills = ['rgba(245,197,66,.92)', 'rgba(203,213,225,.92)', 'rgba(217,146,84,.92)'];
    rows.forEach(function (p, i) {
      var y = 300 + i * rowH;
      c.fillStyle = i < 3 ? fills[i] : 'rgba(255,255,255,.10)';
      c.beginPath();
      if (c.roundRect) c.roundRect(56, y, W - 112, rowH - 14, 22); else c.rect(56, y, W - 112, rowH - 14);
      c.fill();
      c.textAlign = 'left'; c.fillStyle = i < 3 ? '#111827' : '#ffffff';
      c.font = 'bold 30px Arial,sans-serif';
      var label = i < 3 ? badges[i] : 'Rank ' + (i + 1);
      c.fillText(label, 88, y + 52);
      var name = String(p.name || 'Student');
      c.font = 'bold 34px Arial,sans-serif';
      while (name.length > 3 && c.measureText(name).width > 250) name = name.slice(0, -1);
      c.fillText(name, 410, y + 40);
      c.textAlign = 'right'; c.font = 'bold 36px Arial,sans-serif';
      c.fillText((+p.netWpm || 0).toFixed(2) + ' WPM', W - 88, y + 38);
      c.font = '28px Arial,sans-serif';
      c.fillText('Gross ' + (+p.grossWpm || 0).toFixed(2) + ' · ' + (+p.accuracy || 0).toFixed(1) + '% · ' +
        (p.qualified ? 'Qualified ✅' : 'Not Qualified'), W - 88, y + 70);
    });
    if (!rows.length) {
      c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '38px Arial,sans-serif';
      c.fillText('Results aa rahe hain…', W / 2, 380);
    }
    c.textAlign = 'center'; c.fillStyle = '#6ee7b7'; c.font = 'bold 34px Arial,sans-serif';
    c.fillText('Free practice: nova-typing.vercel.app', W / 2, H - 56);
    return new Promise(function (res, rej) {
      cv.toBlob(function (b) { b ? res(b) : rej(new Error('image')); }, 'image/png');
    });
  }

  global.NovaPdf = {
    leaderboardImage: leaderboardImage,
    buildPdf: buildPdf, buildPdfAsync: buildPdfAsync,
    download: download, downloadAsync: downloadAsync, saveBlob: saveBlob,
    openBlob: openBlob, wrap: wrap,
    hasDevanagari: hasDevanagari, textWidth: textWidth,
    wrapPassage: wrapPassage, todayLabel: todayLabel
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.NovaPdf;
})(typeof window !== 'undefined' ? window : globalThis);
