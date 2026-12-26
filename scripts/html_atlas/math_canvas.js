/*
 * math_canvas.js — 100% offline, zero-dependency, 60fps HiDPI HTML5 Canvas
 * Math Typesetter & Documentary Subtitle / Progress Helper for Project V.
 *
 * Exposes:
 *   window.drawMath(ctx, expr, x, y, opts)
 *   window.measureMath(ctx, expr, opts)
 *   window.setCinemaSubtitle(stageOrEl, textWithInlineLatex)
 *   window.attachCinemaSubAndProgress(stage, state, duration)
 *   window.waitForMathFonts(cb)
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------------------
  // Symbol & Font Tables
  // ---------------------------------------------------------------------------
  var LOWER_GREEK = {
    alpha: '\u03b1', beta: '\u03b2', gamma: '\u03b3', delta: '\u03b4',
    epsilon: '\u03f5', varepsilon: '\u03b5', zeta: '\u03b6', eta: '\u03b7',
    theta: '\u03b8', vartheta: '\u03d1', iota: '\u03b9', kappa: '\u03ba',
    lambda: '\u03bb', mu: '\u03bc', nu: '\u03bd', xi: '\u03be',
    pi: '\u03c0', varpi: '\u03d6', rho: '\u03c1', varrho: '\u03f1',
    sigma: '\u03c3', varsigma: '\u03c2', tau: '\u03c4', upsilon: '\u03c5',
    phi: '\u03d5', varphi: '\u03c6', chi: '\u03c7', psi: '\u03c8',
    omega: '\u03c9'
  };

  var UPPER_GREEK = {
    Gamma: '\u0393', Delta: '\u0394', Theta: '\u0398', Lambda: '\u039b',
    Xi: '\u039e', Pi: '\u03a0', Sigma: '\u03a3', Upsilon: '\u03a5',
    Phi: '\u03a6', Psi: '\u03a8', Omega: '\u03a9'
  };

  var RELATIONS_AND_OPS = {
    le: '\u2264', leq: '\u2264', ge: '\u2265', geq: '\u2265',
    neq: '\u2260', ne: '\u2260', approx: '\u2248', equiv: '\u2261',
    sim: '\u223c', simeq: '\u2243',
    to: '\u2192', rightarrow: '\u2192', leftarrow: '\u2190',
    leftrightarrow: '\u2194', Rightarrow: '\u21d2', implies: '\u21d2',
    times: '\u00d7', div: '\u00f7', cdot: '\u00b7', pm: '\u00b1', mp: '\u2213',
    in: '\u2208', notin: '\u2209', subset: '\u2282', subseteq: '\u2286',
    cup: '\u222a', cap: '\u2229', mid: '|', propto: '\u221d', odot: '\u2299',
    ll: '\u226a', gg: '\u226b', parallel: '\u2225', downarrow: '\u2193'
  };

  var MISC_SYMBOLS = {
    infty: '\u221e', top: '\u22a4', bot: '\u22a5', partial: '\u2202',
    forall: '\u2200', exists: '\u2203', nabla: '\u2207',
    ldots: '\u2026', dots: '\u2026', cdots: '\u22ef',
    '|': '\u2016', '{': '{', '}': '}', '%': '%', '&': '&', '_': '_'
  };

  var LARGE_OPS = {
    sum: '\u2211',
    prod: '\u220f',
    int: '\u222b'
  };

  var UPRIGHT_FUNCS = {
    ln: 1, exp: 1, max: 1, min: 1, log: 1,
    sin: 1, cos: 1, tan: 1, arg: 1, sup: 1, inf: 1,
    lim: 1, det: 1, Pr: 1, Var: 1, Cov: 1
  };

  var ACCENT_CMDS = {
    hat: 1, bar: 1, tilde: 1, vec: 1
  };

  var SPACE_CMDS = {
    ',': 0.16,
    ';': 0.25,
    ':': 0.22,
    '!': -0.12,
    quad: 0.9,
    qquad: 1.8
  };

  function isCJK(ch) {
    var code = ch.charCodeAt(0);
    return (
      (code >= 0x4e00 && code <= 0x9fff) ||
      (code >= 0x3400 && code <= 0x4dbf) ||
      (code >= 0x3000 && code <= 0x303f) ||
      (code >= 0xff00 && code <= 0xffef)
    );
  }

  function isAsciiLetter(ch) {
    var c = ch.charCodeAt(0);
    return (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
  }

  function isDigit(ch) {
    var c = ch.charCodeAt(0);
    return c >= 48 && c <= 57;
  }

  function buildFont(kind, sz, weight) {
    var w = '';
    if (weight && weight !== 'normal' && weight !== '400' && weight !== 400) {
      w = String(weight) + ' ';
    }
    var s = sz.toFixed(2) + 'px ';
    if (kind === 'math-italic') {
      return w + 'italic ' + s + 'KaTeX_Math, Georgia, serif';
    }
    if (kind === 'caligraphic') {
      return w + s + 'KaTeX_Caligraphic, KaTeX_Math, serif';
    }
    if (kind === 'ams') {
      return w + s + 'KaTeX_AMS, KaTeX_Main, serif';
    }
    if (kind === 'cjk') {
      return w + s + '"PingFang SC", "Microsoft YaHei", sans-serif';
    }
    // 'main' (upright math, digits, operators, \text)
    return w + s + 'KaTeX_Main, "Microsoft YaHei", sans-serif';
  }

  // ---------------------------------------------------------------------------
  // Tokenizer & Recursive AST Parser
  // ---------------------------------------------------------------------------
  var AST_CACHE = new Map();
  var AST_CACHE_MAX = 600;

  function tokenizeMath(src) {
    var tokens = [];
    var i = 0;
    var n = src.length;
    while (i < n) {
      var ch = src[i];
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
        i++;
        continue;
      }
      if (ch === '\\') {
        i++;
        if (i >= n) break;
        var next = src[i];
        if (isAsciiLetter(next)) {
          var start = i;
          while (i < n && isAsciiLetter(src[i])) i++;
          tokens.push({ type: 'cmd', val: src.slice(start, i) });
        } else {
          i++;
          tokens.push({ type: 'cmd', val: next });
        }
        continue;
      }
      if (ch === '{' || ch === '}' || ch === '^' || ch === '_') {
        tokens.push({ type: ch, val: ch });
        i++;
        continue;
      }
      if (isCJK(ch)) {
        var cStart = i;
        while (i < n && isCJK(src[i])) i++;
        tokens.push({ type: 'cjk', val: src.slice(cStart, i) });
        continue;
      }
      if (isDigit(ch)) {
        var dStart = i;
        while (i < n && (isDigit(src[i]) || (src[i] === '.' && i + 1 < n && isDigit(src[i + 1])))) {
          i++;
        }
        tokens.push({ type: 'num', val: src.slice(dStart, i) });
        continue;
      }
      if (isAsciiLetter(ch)) {
        tokens.push({ type: 'ident', val: ch });
        i++;
        continue;
      }
      tokens.push({ type: 'punct', val: ch });
      i++;
    }
    return tokens;
  }

  function extractRawBraceText(src, startIdx) {
    // Utility if needed; we actually parse \text{...} from raw string or token stream.
    return { text: '', nextIdx: startIdx };
  }

  function parseMathAST(src) {
    // Pre-pass: preserve exact spaces inside \text{...} and \mathrm{...}
    // by tokenizing with a small raw-brace-aware scanner.
    var tokens = [];
    var i = 0;
    var n = src.length;
    while (i < n) {
      var ch = src[i];
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
        i++;
        continue;
      }
      if (ch === '\\') {
        i++;
        if (i >= n) break;
        var next = src[i];
        if (isAsciiLetter(next)) {
          var start = i;
          while (i < n && isAsciiLetter(src[i])) i++;
          var cmd = src.slice(start, i);
          if (cmd === 'text' || cmd === 'mathrm') {
            while (i < n && (src[i] === ' ' || src[i] === '\t')) i++;
            if (i < n && src[i] === '{') {
              i++;
              var depth = 1;
              var tStart = i;
              while (i < n && depth > 0) {
                if (src[i] === '{') depth++;
                else if (src[i] === '}') depth--;
                if (depth > 0) i++;
              }
              var rawText = src.slice(tStart, i);
              if (i < n && src[i] === '}') i++;
              tokens.push({ type: 'textcmd', cmd: cmd, val: rawText });
              continue;
            }
          }
          tokens.push({ type: 'cmd', val: cmd });
        } else {
          i++;
          tokens.push({ type: 'cmd', val: next });
        }
        continue;
      }
      if (ch === '{' || ch === '}' || ch === '^' || ch === '_') {
        tokens.push({ type: ch, val: ch });
        i++;
        continue;
      }
      if (isCJK(ch)) {
        var cStart = i;
        while (i < n && isCJK(src[i])) i++;
        tokens.push({ type: 'cjk', val: src.slice(cStart, i) });
        continue;
      }
      if (isDigit(ch)) {
        var dStart = i;
        while (i < n && (isDigit(src[i]) || (src[i] === '.' && i + 1 < n && isDigit(src[i + 1])))) {
          i++;
        }
        tokens.push({ type: 'num', val: src.slice(dStart, i) });
        continue;
      }
      if (isAsciiLetter(ch)) {
        tokens.push({ type: 'ident', val: ch });
        i++;
        continue;
      }
      tokens.push({ type: 'punct', val: ch });
      i++;
    }

    var pos = 0;

    function peek() {
      return pos < tokens.length ? tokens[pos] : null;
    }

    function consume() {
      return tokens[pos++];
    }

    function parseGroupOrAtom() {
      var t = peek();
      if (!t) return { type: 'empty' };
      if (t.type === '{') {
        consume();
        var inner = parseSeq(true);
        if (peek() && peek().type === '}') consume();
        return inner;
      }
      return parseAtomBase();
    }

    function parseAtomBase() {
      var t = peek();
      if (!t) return { type: 'empty' };
      if (t.type === '{') {
        return parseGroupOrAtom();
      }
      if (t.type === '}') {
        return { type: 'empty' };
      }
      consume();

      if (t.type === 'textcmd') {
        return { type: 'text', val: t.val };
      }
      if (t.type === 'ident') {
        return { type: 'ident', val: t.val };
      }
      if (t.type === 'num') {
        return { type: 'num', val: t.val };
      }
      if (t.type === 'cjk') {
        return { type: 'cjk', val: t.val };
      }
      if (t.type === 'punct') {
        return { type: 'punct', val: t.val };
      }
      if (t.type === 'cmd') {
        var c = t.val;
        if (c === 'left' || c === 'right') {
          var delim = peek();
          if (delim && (delim.type === 'punct' || delim.type === 'cmd')) {
            consume();
            var dv = delim.val === '.' ? '' : (MISC_SYMBOLS[delim.val] || delim.val);
            return { type: 'punct', val: dv, isDelim: true };
          }
          return { type: 'empty' };
        }
        if (c === 'frac') {
          var num = parseGroupOrAtom();
          var den = parseGroupOrAtom();
          return { type: 'frac', num: num, den: den };
        }
        if (c === 'sqrt') {
          // Optional [n] root index
          var rootIdx = null;
          if (peek() && peek().type === 'punct' && peek().val === '[') {
            consume();
            var idxItems = [];
            while (peek() && !(peek().type === 'punct' && peek().val === ']')) {
              idxItems.push(parseAtom());
            }
            if (peek() && peek().type === 'punct' && peek().val === ']') consume();
            rootIdx = { type: 'seq', items: idxItems };
          }
          var body = parseGroupOrAtom();
          return { type: 'sqrt', body: body, rootIdx: rootIdx };
        }
        if (ACCENT_CMDS[c]) {
          var accBody = parseGroupOrAtom();
          return { type: 'accent', kind: c, body: accBody };
        }
        if (c === 'mathcal' || c === 'mathbb') {
          var styledBody = parseGroupOrAtom();
          return { type: 'style', style: c, body: styledBody };
        }
        if (LARGE_OPS[c]) {
          return { type: 'largeop', op: c, ch: LARGE_OPS[c] };
        }
        if (UPRIGHT_FUNCS[c]) {
          return { type: 'func', val: c };
        }
        if (SPACE_CMDS[c] !== undefined) {
          return { type: 'space', em: SPACE_CMDS[c] };
        }
        if (LOWER_GREEK[c]) {
          return { type: 'greek-lower', val: LOWER_GREEK[c] };
        }
        if (UPPER_GREEK[c]) {
          return { type: 'greek-upper', val: UPPER_GREEK[c] };
        }
        if (RELATIONS_AND_OPS[c]) {
          return { type: 'relop', val: RELATIONS_AND_OPS[c], cmd: c };
        }
        if (MISC_SYMBOLS[c]) {
          return { type: 'sym', val: MISC_SYMBOLS[c] };
        }
        // Fallback unknown command: render upright text
        return { type: 'sym', val: c };
      }
      return { type: 'empty' };
    }

    function parseAtom() {
      var base = parseAtomBase();
      var sub = null;
      var sup = null;
      while (peek() && (peek().type === '_' || peek().type === '^')) {
        var op = consume();
        var arg = parseGroupOrAtom();
        if (op.type === '_') sub = arg;
        else sup = arg;
      }
      if (sub || sup) {
        return { type: 'subsup', base: base, sub: sub, sup: sup };
      }
      return base;
    }

    function parseSeq(stopOnCloseBrace) {
      var items = [];
      while (pos < tokens.length) {
        var t = peek();
        if (stopOnCloseBrace && t.type === '}') break;
        if (t.type === '}') {
          consume();
          continue;
        }
        items.push(parseAtom());
      }
      if (items.length === 1) return items[0];
      return { type: 'seq', items: items };
    }

    return parseSeq(false);
  }

  function parseMixedExpr(expr, mathModeOpt) {
    var str = String(expr == null ? '' : expr);
    var key = (mathModeOpt === true ? '1:' : mathModeOpt === false ? '0:' : 'A:') + str;
    var cached = AST_CACHE.get(key);
    if (cached) return cached;

    var segments = [];
    if (mathModeOpt === true) {
      segments.push({ kind: 'math', ast: parseMathAST(str) });
    } else if (str.indexOf('$') !== -1) {
      // Split on $...$ (also handles $$...$$ gracefully)
      var re = /\$\$([^$]+)\$\$|\$([^$]+)\$/g;
      var last = 0;
      var m;
      while ((m = re.exec(str)) !== null) {
        if (m.index > last) {
          segments.push({ kind: 'text', val: str.slice(last, m.index) });
        }
        segments.push({ kind: 'math', ast: parseMathAST(m[1] != null ? m[1] : m[2]) });
        last = re.lastIndex;
      }
      if (last < str.length) {
        segments.push({ kind: 'text', val: str.slice(last) });
      }
    } else if (mathModeOpt === undefined && /[\\^_{}]/.test(str)) {
      segments.push({ kind: 'math', ast: parseMathAST(str) });
    } else {
      segments.push({ kind: 'text', val: str });
    }

    if (AST_CACHE.size >= AST_CACHE_MAX) {
      var firstKey = AST_CACHE.keys().next().value;
      AST_CACHE.delete(firstKey);
    }
    AST_CACHE.set(key, segments);
    return segments;
  }

  // ---------------------------------------------------------------------------
  // Layout Box Engine
  // ---------------------------------------------------------------------------
  function measureTextMetrics(ctx, font, text, sz, fallbackAscRatio, fallbackDescRatio) {
    ctx.font = font;
    var m = ctx.measureText(text);
    var w = m.width;
    var asc = (typeof m.actualBoundingBoxAscent === 'number' && m.actualBoundingBoxAscent > 0)
      ? m.actualBoundingBoxAscent
      : sz * (fallbackAscRatio || 0.72);
    var desc = (typeof m.actualBoundingBoxDescent === 'number' && m.actualBoundingBoxDescent >= 0)
      ? m.actualBoundingBoxDescent
      : sz * (fallbackDescRatio || 0.18);
    if (text.trim() === '') {
      asc = sz * 0.65;
      desc = sz * 0.15;
    }
    return { width: w, ascent: asc, descent: desc };
  }

  function makeTextBox(ctx, font, text, sz, padLeft, padRight, styleOverride) {
    var m = measureTextMetrics(ctx, font, text, sz);
    var pl = padLeft || 0;
    var pr = padRight || 0;
    return {
      width: pl + m.width + pr,
      ascent: m.ascent,
      descent: m.descent,
      isItalic: styleOverride === 'italic',
      draw: function (c, x, y, color) {
        c.font = font;
        c.fillStyle = color;
        c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
        c.fillText(text, x + pl, y);
      }
    };
  }

  function makePlainTextSegmentBox(ctx, text, sz, weight) {
    // Split plain text into CJK runs and ASCII runs for crisp font pairing
    var runs = [];
    var i = 0;
    var n = text.length;
    while (i < n) {
      var cjk = isCJK(text[i]);
      var start = i;
      while (i < n && isCJK(text[i]) === cjk) i++;
      var sub = text.slice(start, i);
      var font = buildFont(cjk ? 'cjk' : 'main', sz, weight);
      runs.push(makeTextBox(ctx, font, sub, sz, 0, 0));
    }
    return concatBoxes(runs);
  }

  function concatBoxes(boxes) {
    var totalW = 0;
    var maxAsc = 0;
    var maxDesc = 0;
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      totalW += b.width;
      if (b.ascent > maxAsc) maxAsc = b.ascent;
      if (b.descent > maxDesc) maxDesc = b.descent;
    }
    return {
      width: totalW,
      ascent: maxAsc,
      descent: maxDesc,
      draw: function (c, x, y, color) {
        var cx = x;
        for (var j = 0; j < boxes.length; j++) {
          boxes[j].draw(c, cx, y, color);
          cx += boxes[j].width;
        }
      }
    };
  }

  var BINARY_PUNCT = { '=': 1, '+': 1, '-': 1, '<': 1, '>': 1 };

  function layoutMathNode(ctx, node, sz, weight, fontStyle, prevNode, nextNode) {
    if (!node || node.type === 'empty') {
      return { width: 0, ascent: 0, descent: 0, draw: function () {} };
    }

    if (node.type === 'seq') {
      var boxes = [];
      for (var i = 0; i < node.items.length; i++) {
        var cur = node.items[i];
        var prev = i > 0 ? node.items[i - 1] : null;
        var next = i + 1 < node.items.length ? node.items[i + 1] : null;
        boxes.push(layoutMathNode(ctx, cur, sz, weight, fontStyle, prev, next));
      }
      return concatBoxes(boxes);
    }

    if (node.type === 'style') {
      return layoutMathNode(ctx, node.body, sz, weight, node.style, prevNode, nextNode);
    }

    if (node.type === 'space') {
      return { width: node.em * sz, ascent: 0, descent: 0, draw: function () {} };
    }

    if (node.type === 'text') {
      return makePlainTextSegmentBox(ctx, node.val, sz, weight);
    }

    if (node.type === 'cjk') {
      return makeTextBox(ctx, buildFont('cjk', sz, weight), node.val, sz);
    }

    if (node.type === 'ident') {
      var kind = fontStyle === 'mathcal' ? 'caligraphic'
        : fontStyle === 'mathbb' ? 'ams'
        : 'math-italic';
      // Slight right italic correction when followed by upright or another char
      var pr = kind === 'math-italic' ? sz * 0.04 : 0;
      return makeTextBox(ctx, buildFont(kind, sz, weight), node.val, sz, 0, pr, kind === 'math-italic' ? 'italic' : null);
    }

    if (node.type === 'num') {
      var numKind = fontStyle === 'mathbb' ? 'ams' : 'main';
      return makeTextBox(ctx, buildFont(numKind, sz, weight), node.val, sz);
    }

    if (node.type === 'greek-lower') {
      return makeTextBox(ctx, buildFont('math-italic', sz, weight), node.val, sz, 0, sz * 0.03, 'italic');
    }

    if (node.type === 'greek-upper' || node.type === 'sym') {
      return makeTextBox(ctx, buildFont('main', sz, weight), node.val, sz);
    }

    if (node.type === 'func') {
      var padR = (nextNode && nextNode.type !== 'punct' && nextNode.type !== 'empty') ? sz * 0.14 : 0;
      return makeTextBox(ctx, buildFont('main', sz, weight), node.val, sz, 0, padR);
    }

    if (node.type === 'relop') {
      var pad = sz * 0.20;
      return makeTextBox(ctx, buildFont('main', sz, weight), node.val, sz, pad, pad);
    }

    if (node.type === 'punct') {
      var v = node.val;
      if (v === '') return { width: 0, ascent: 0, descent: 0, draw: function () {} };
      if (BINARY_PUNCT[v]) {
        // Unary +/- at start or after open delimiter / relop / another binary punct
        var isUnary = !prevNode ||
          prevNode.type === 'relop' ||
          (prevNode.type === 'punct' && (BINARY_PUNCT[prevNode.val] || prevNode.val === '(' || prevNode.val === '[' || prevNode.val === ',' || prevNode.val === '{' || prevNode.val === '|'));
        var p = isUnary ? 0 : sz * 0.18;
        return makeTextBox(ctx, buildFont('main', sz, weight), v === '-' ? '\u2212' : v, sz, p, isUnary ? 0 : p);
      }
      if (v === ',' || v === ';' || v === ':') {
        return makeTextBox(ctx, buildFont('main', sz, weight), v, sz, 0, sz * 0.16);
      }
      if (v === '|') {
        return makeTextBox(ctx, buildFont('main', sz, weight), v, sz, sz * 0.06, sz * 0.06);
      }
      return makeTextBox(ctx, buildFont('main', sz, weight), v, sz);
    }

    if (node.type === 'largeop') {
      var opSz = sz * 1.35;
      var opFont = buildFont('main', opSz, weight);
      var opM = measureTextMetrics(ctx, opFont, node.ch, opSz, 0.85, 0.25);
      // Center vertically on math axis (~0.28 * sz above baseline)
      var opMid = (opM.ascent - opM.descent) / 2;
      var shiftDown = opMid - sz * 0.28;
      var asc = Math.max(0, opM.ascent - shiftDown);
      var desc = Math.max(0, opM.descent + shiftDown);
      return {
        width: opM.width + sz * 0.12,
        ascent: asc,
        descent: desc,
        isLargeOp: true,
        opName: node.op,
        draw: function (c, x, y, color) {
          c.font = opFont;
          c.fillStyle = color;
          c.textAlign = 'left';
          c.textBaseline = 'alphabetic';
          c.fillText(node.ch, x + sz * 0.06, y + shiftDown);
        }
      };
    }

    if (node.type === 'frac') {
      var innerSz = Math.max(7.5, sz * 0.82);
      var numBox = layoutMathNode(ctx, node.num, innerSz, weight, fontStyle, null, null);
      var denBox = layoutMathNode(ctx, node.den, innerSz, weight, fontStyle, null, null);
      var innerW = Math.max(numBox.width, denBox.width);
      var hPad = sz * 0.14;
      var totalW = innerW + hPad * 2;
      var axisOffset = sz * 0.28; // height of vinculum above baseline
      var gap = sz * 0.18;
      var lineThick = Math.max(1, sz * 0.065);

      var numYOffset = -(axisOffset + gap + numBox.descent);
      var denYOffset = -(axisOffset - gap - denBox.ascent);

      var fracAsc = axisOffset + gap + numBox.descent + numBox.ascent;
      var fracDesc = Math.max(0, denYOffset + denBox.descent);

      return {
        width: totalW,
        ascent: fracAsc,
        descent: fracDesc,
        draw: function (c, x, y, color) {
          var numX = x + (totalW - numBox.width) / 2;
          var denX = x + (totalW - denBox.width) / 2;
          numBox.draw(c, numX, y + numYOffset, color);
          denBox.draw(c, denX, y + denYOffset, color);
          c.beginPath();
          c.strokeStyle = color;
          c.lineWidth = lineThick;
          c.lineCap = 'butt';
          var barY = y - axisOffset;
          c.moveTo(x + hPad * 0.4, barY);
          c.lineTo(x + totalW - hPad * 0.4, barY);
          c.stroke();
        }
      };
    }

    if (node.type === 'sqrt') {
      var bodyBox = layoutMathNode(ctx, node.body, sz, weight, fontStyle, null, null);
      var lineW = Math.max(1.1, sz * 0.068);
      var hookW = Math.max(7, sz * 0.54);
      var topPad = Math.max(2.5, sz * 0.16);
      var tailPad = sz * 0.12;
      var bodyPadL = sz * 0.05;

      var topOffset = bodyBox.ascent + topPad;
      var botOffset = Math.max(bodyBox.descent, sz * 0.16);

      var rootBox = null;
      var rootExtraL = 0;
      if (node.rootIdx) {
        var rSz = Math.max(7, sz * 0.58);
        rootBox = layoutMathNode(ctx, node.rootIdx, rSz, weight, fontStyle, null, null);
        rootExtraL = Math.max(0, rootBox.width - hookW * 0.35);
      }

      var totalW = rootExtraL + hookW + bodyPadL + bodyBox.width + tailPad;
      return {
        width: totalW,
        ascent: topOffset + lineW,
        descent: botOffset + lineW * 0.5,
        draw: function (c, x, y, color) {
          var hx = x + rootExtraL;
          var topY = y - topOffset;
          var botY = y + botOffset;

          if (rootBox) {
            rootBox.draw(c, x, y - sz * 0.42, color);
          }

          c.beginPath();
          c.strokeStyle = color;
          c.lineWidth = lineW;
          c.lineCap = 'round';
          c.lineJoin = 'round';
          c.moveTo(hx + hookW * 0.06, y - sz * 0.16);
          c.lineTo(hx + hookW * 0.28, y - sz * 0.22);
          c.lineTo(hx + hookW * 0.55, botY);
          c.lineTo(hx + hookW, topY);
          c.lineTo(x + totalW - tailPad * 0.25, topY);
          c.stroke();

          bodyBox.draw(c, hx + hookW + bodyPadL, y, color);
        }
      };
    }

    if (node.type === 'accent') {
      var accBodyBox = layoutMathNode(ctx, node.body, sz, weight, fontStyle, null, null);
      var accLineW = Math.max(1.05, sz * 0.065);
      var accGap = Math.max(1.6, sz * 0.10);
      var accH = Math.max(2.6, sz * 0.18);
      var accW = Math.max(sz * 0.36, Math.min(accBodyBox.width * 0.72, accBodyBox.width + sz * 0.08));
      var slantShift = accBodyBox.isItalic ? sz * 0.06 : 0;
      var baseTop = accBodyBox.ascent + accGap;
      var kind = node.kind;

      return {
        width: accBodyBox.width,
        ascent: baseTop + accH + accLineW,
        descent: accBodyBox.descent,
        isItalic: accBodyBox.isItalic,
        draw: function (c, x, y, color) {
          accBodyBox.draw(c, x, y, color);
          var cx = x + accBodyBox.width / 2 + slantShift;
          var y0 = y - baseTop;
          c.beginPath();
          c.strokeStyle = color;
          c.lineWidth = accLineW;
          c.lineCap = 'round';
          c.lineJoin = 'round';

          if (kind === 'hat') {
            c.moveTo(cx - accW * 0.5, y0);
            c.lineTo(cx, y0 - accH);
            c.lineTo(cx + accW * 0.5, y0);
            c.stroke();
          } else if (kind === 'bar') {
            var barY = y0 - accH * 0.35;
            c.moveTo(cx - accW * 0.5, barY);
            c.lineTo(cx + accW * 0.5, barY);
            c.stroke();
          } else if (kind === 'tilde') {
            var ty = y0 - accH * 0.35;
            var hw = accW * 0.52;
            var amp = accH * 0.55;
            c.moveTo(cx - hw, ty + amp * 0.25);
            c.bezierCurveTo(
              cx - hw * 0.45, ty - amp,
              cx - hw * 0.05, ty - amp,
              cx, ty
            );
            c.bezierCurveTo(
              cx + hw * 0.05, ty + amp,
              cx + hw * 0.45, ty + amp,
              cx + hw, ty - amp * 0.25
            );
            c.stroke();
          } else if (kind === 'vec') {
            var vy = y0 - accH * 0.38;
            var xL = cx - accW * 0.52;
            var xR = cx + accW * 0.52;
            var head = Math.max(2.2, sz * 0.14);
            c.moveTo(xL, vy);
            c.lineTo(xR, vy);
            c.moveTo(xR - head, vy - head * 0.65);
            c.lineTo(xR, vy);
            c.lineTo(xR - head, vy + head * 0.65);
            c.stroke();
          }
        }
      };
    }

    if (node.type === 'subsup') {
      var stemBox = layoutMathNode(ctx, node.base, sz, weight, fontStyle, prevNode, null);
      var subSz = Math.max(7.5, sz * 0.68);
      var subBox = node.sub ? layoutMathNode(ctx, node.sub, subSz, weight, fontStyle, null, null) : null;
      var supBox = node.sup ? layoutMathNode(ctx, node.sup, subSz, weight, fontStyle, null, null) : null;

      // Display-style centered limits for \sum and \prod
      if (stemBox.isLargeOp && (stemBox.opName === 'sum' || stemBox.opName === 'prod')) {
        var limGap = sz * 0.10;
        var colW = Math.max(
          stemBox.width,
          subBox ? subBox.width : 0,
          supBox ? supBox.width : 0
        );
        var supOffset = supBox ? (stemBox.ascent + limGap + supBox.descent) : 0;
        var subOffset = subBox ? (stemBox.descent + limGap + subBox.ascent) : 0;
        var totAsc = supBox ? (supOffset + supBox.ascent) : stemBox.ascent;
        var totDesc = subBox ? (subOffset + subBox.descent) : stemBox.descent;
        return {
          width: colW + sz * 0.10,
          ascent: totAsc,
          descent: totDesc,
          draw: function (c, x, y, color) {
            stemBox.draw(c, x + (colW - stemBox.width) / 2, y, color);
            if (supBox) {
              supBox.draw(c, x + (colW - supBox.width) / 2, y - supOffset, color);
            }
            if (subBox) {
              subBox.draw(c, x + (colW - subBox.width) / 2, y + subOffset, color);
            }
          }
        };
      }

      // Standard right-attached sub/sup on the same stem
      var gapX = sz * 0.03;
      var supUp = 0;
      var subDown = 0;
      if (supBox) {
        supUp = Math.max(stemBox.ascent * 0.56, sz * 0.36) + supBox.descent * 0.30;
      }
      if (subBox) {
        subDown = Math.max(stemBox.descent * 0.45, sz * 0.22) + subBox.ascent * 0.22;
      }
      // Prevent vertical collision when both sub and sup exist
      if (supBox && subBox) {
        var supBottom = -supUp + supBox.descent;
        var subTop = subDown - subBox.ascent;
        var minClear = sz * 0.10;
        if (subTop - supBottom < minClear) {
          var extra = (minClear - (subTop - supBottom)) / 2;
          supUp += extra;
          subDown += extra;
        }
      }

      var rightW = Math.max(subBox ? subBox.width : 0, supBox ? supBox.width : 0);
      var totalAsc = Math.max(stemBox.ascent, supBox ? (supUp + supBox.ascent) : 0);
      var totalDesc = Math.max(stemBox.descent, subBox ? (subDown + subBox.descent) : 0);

      return {
        width: stemBox.width + gapX + rightW + sz * 0.04,
        ascent: totalAsc,
        descent: totalDesc,
        draw: function (c, x, y, color) {
          stemBox.draw(c, x, y, color);
          var sx = x + stemBox.width + gapX;
          if (supBox) supBox.draw(c, sx, y - supUp, color);
          if (subBox) subBox.draw(c, sx, y + subDown, color);
        }
      };
    }

    return { width: 0, ascent: 0, descent: 0, draw: function () {} };
  }

  function layoutExpression(ctx, expr, opts) {
    var o = opts || {};
    var sz = o.size || 15;
    var weight = o.weight || 'normal';
    var segments = parseMixedExpr(expr, o.mathMode);
    var boxes = [];
    for (var i = 0; i < segments.length; i++) {
      var seg = segments[i];
      if (seg.kind === 'text') {
        boxes.push(makePlainTextSegmentBox(ctx, seg.val, sz, weight));
      } else {
        boxes.push(layoutMathNode(ctx, seg.ast, sz, weight, null, null, null));
      }
    }
    return concatBoxes(boxes);
  }

  // ---------------------------------------------------------------------------
  // Public Canvas API: measureMath & drawMath
  // ---------------------------------------------------------------------------
  function measureMath(ctx, expr, opts) {
    ctx.save();
    var box = layoutExpression(ctx, expr, opts);
    ctx.restore();
    return {
      width: box.width,
      height: box.ascent + box.descent,
      ascent: box.ascent,
      descent: box.descent
    };
  }

  function drawMath(ctx, expr, x, y, opts) {
    var o = opts || {};
    var color = o.color || ctx.fillStyle || '#e2e8f0';
    var align = o.align || 'left';
    var baseline = o.baseline || 'alphabetic';

    ctx.save();
    var box = layoutExpression(ctx, expr, o);

    var drawX = x;
    if (align === 'center') drawX = x - box.width / 2;
    else if (align === 'right') drawX = x - box.width;

    var drawY = y;
    if (baseline === 'middle') {
      drawY = y + (box.ascent - box.descent) / 2;
    } else if (baseline === 'top') {
      drawY = y + box.ascent;
    } else if (baseline === 'bottom') {
      drawY = y - box.descent;
    }

    box.draw(ctx, drawX, drawY, color);
    ctx.restore();

    return {
      width: box.width,
      height: box.ascent + box.descent,
      ascent: box.ascent,
      descent: box.descent
    };
  }

  // ---------------------------------------------------------------------------
  // Documentary Subtitle & Seekable Progress Bar Helpers
  // ---------------------------------------------------------------------------
  var SUB_STYLE_INJECTED = false;
  function ensureCinemaSubStyles() {
    if (SUB_STYLE_INJECTED || typeof document === 'undefined') return;
    SUB_STYLE_INJECTED = true;
    if (document.getElementById('math-canvas-cinema-style')) return;
    var css = [
      '.cinema-subtitle{position:relative;width:100%;box-sizing:border-box;padding:10px 16px;min-height:38px;text-align:center;font-size:13.5px;line-height:1.45;color:#e2e8f0;background:rgba(11,15,25,0.92);border-top:1px solid rgba(255,255,255,0.06);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;z-index:4;font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;}',
      '.cinema-subtitle .katex{font-size:1.02em;color:#f8fafc;}',
      '.cinema-progress{position:absolute;left:0;right:0;bottom:0;height:10px;cursor:pointer;z-index:6;user-select:none;touch-action:none;}',
      '.cinema-progress-track{position:absolute;left:0;right:0;bottom:0;height:2px;background:rgba(148,163,184,0.22);transition:height 0.12s ease;}',
      '.cinema-progress:hover .cinema-progress-track{height:4px;}',
      '.cinema-progress-fill{height:100%;width:0%;background:linear-gradient(90deg,#f7b731,#fb923c);border-radius:0 1px 1px 0;}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'math-canvas-cinema-style';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderSubtitleHtml(textWithInlineLatex) {
    var str = String(textWithInlineLatex == null ? '' : textWithInlineLatex);
    if (!str) return '';
    var hasKatex = typeof root.katex !== 'undefined' && typeof root.katex.renderToString === 'function';
    var re = /\$([^$]+)\$/g;
    var out = [];
    var last = 0;
    var m;
    while ((m = re.exec(str)) !== null) {
      if (m.index > last) {
        out.push(escapeHtml(str.slice(last, m.index)));
      }
      var latex = m[1];
      if (hasKatex) {
        try {
          out.push(root.katex.renderToString(latex, { throwOnError: false, displayMode: false }));
        } catch (e) {
          out.push(escapeHtml(latex));
        }
      } else {
        out.push(escapeHtml(latex));
      }
      last = re.lastIndex;
    }
    if (last < str.length) {
      out.push(escapeHtml(str.slice(last)));
    }
    return out.join('');
  }

  function resolveStage(stageOrEl) {
    if (!stageOrEl) return null;
    if (typeof stageOrEl === 'string') {
      return typeof document !== 'undefined' ? document.querySelector(stageOrEl) : null;
    }
    return stageOrEl;
  }

  function normalizeStageFlex(stage) {
    if (!stage || !stage.style) return;
    var sh = stage.style.height;
    var c = stage.querySelector ? stage.querySelector('canvas') : null;
    if (sh && /^\d+(\.\d+)?px$/i.test(sh)) {
      if (c && !c.style.height) {
        c.style.height = sh;
      }
      stage.style.height = 'auto';
    }
    if (c) {
      c.style.flexShrink = '0';
    }
    stage.style.display = 'flex';
    stage.style.flexDirection = 'column';
  }

  function setCinemaSubtitle(stageOrEl, textWithInlineLatex) {
    var el = resolveStage(stageOrEl);
    if (!el || typeof document === 'undefined') return null;
    ensureCinemaSubStyles();

    var isStage = !(el.classList && el.classList.contains('cinema-subtitle'));
    if (isStage) {
      normalizeStageFlex(el);
    }

    var subEl = isStage ? el.querySelector('.cinema-subtitle') : el;

    if (!subEl) {
      subEl = document.createElement('div');
      subEl.className = 'cinema-subtitle';
      var existingProg = el.querySelector('.cinema-progress');
      if (existingProg) {
        el.insertBefore(subEl, existingProg);
      } else {
        el.appendChild(subEl);
      }
    }

    var text = textWithInlineLatex == null ? '' : String(textWithInlineLatex);
    if (subEl._lastSubText === text) return subEl;
    subEl._lastSubText = text;

    if (!text) {
      subEl.style.display = 'none';
      subEl.innerHTML = '';
    } else {
      subEl.style.display = '';
      subEl.innerHTML = renderSubtitleHtml(text);
    }
    return subEl;
  }

  function attachCinemaSubAndProgress(stageOrEl, state, duration) {
    var stage = resolveStage(stageOrEl);
    if (!stage || typeof document === 'undefined') return null;
    ensureCinemaSubStyles();
    normalizeStageFlex(stage);

    var dur = (typeof duration === 'number' && duration > 0) ? duration : 1;

    var subEl = stage.querySelector('.cinema-subtitle');
    if (!subEl) {
      subEl = document.createElement('div');
      subEl.className = 'cinema-subtitle';
      stage.appendChild(subEl);
    }

    var progEl = stage.querySelector('.cinema-progress');
    if (!progEl) {
      progEl = document.createElement('div');
      progEl.className = 'cinema-progress';
      var track = document.createElement('div');
      track.className = 'cinema-progress-track';
      var fill = document.createElement('div');
      fill.className = 'cinema-progress-fill';
      track.appendChild(fill);
      progEl.appendChild(track);
      stage.appendChild(progEl);
    }

    // Ensure DOM order inside .cinema-stage: <canvas> -> .cinema-subtitle -> .cinema-progress
    if (subEl.parentNode !== stage || subEl.nextSibling !== progEl) {
      stage.insertBefore(subEl, progEl);
    }

    var fillEl = progEl.querySelector('.cinema-progress-fill');
    var lastPct = -1;

    function syncProgress(tVal) {
      var t = typeof tVal === 'number' ? tVal : (state ? state.t || 0 : 0);
      var ratio = Math.max(0, Math.min(1, t / dur));
      var pct = Math.round(ratio * 2000) / 20; // 0.05% precision
      if (pct !== lastPct) {
        lastPct = pct;
        fillEl.style.width = pct + '%';
      }
    }

    function seekFromEvent(e) {
      var rect = progEl.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      var clientX = e.touches && e.touches.length ? e.touches[0].clientX : e.clientX;
      var ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      if (state) {
        state.t = ratio * dur;
      }
      syncProgress(ratio * dur);
    }

    var dragging = false;
    var activePointerId = null;
    function onPointerDown(e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true;
      activePointerId = e.pointerId;
      if (typeof e.preventDefault === 'function') e.preventDefault();
      if (typeof progEl.setPointerCapture === 'function' && e.pointerId !== undefined) {
        try { progEl.setPointerCapture(e.pointerId); } catch (err) {}
      }
      seekFromEvent(e);
    }
    function onPointerMove(e) {
      if (!dragging) return;
      if (activePointerId !== null && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
      seekFromEvent(e);
    }
    function onPointerUp(e) {
      if (!dragging) return;
      dragging = false;
      if (typeof progEl.releasePointerCapture === 'function' && activePointerId !== null) {
        try { progEl.releasePointerCapture(activePointerId); } catch (err) {}
      }
      activePointerId = null;
    }

    progEl.addEventListener('pointerdown', onPointerDown);
    progEl.addEventListener('pointermove', onPointerMove);
    progEl.addEventListener('pointerup', onPointerUp);
    progEl.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    var destroyed = false;
    var rafId = 0;
    function tick() {
      if (destroyed) return;
      if (stage.isConnected === false) {
        destroy();
        return;
      }
      if (state) syncProgress(state.t);
      rafId = root.requestAnimationFrame(tick);
    }
    if (typeof root.requestAnimationFrame === 'function') {
      rafId = root.requestAnimationFrame(tick);
    }

    function destroy() {
      destroyed = true;
      if (rafId && typeof root.cancelAnimationFrame === 'function') {
        root.cancelAnimationFrame(rafId);
      }
      progEl.removeEventListener('pointerdown', onPointerDown);
      progEl.removeEventListener('pointermove', onPointerMove);
      progEl.removeEventListener('pointerup', onPointerUp);
      progEl.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    }

    return {
      subtitleEl: subEl,
      progressEl: progEl,
      setSubtitle: function (txt) {
        return setCinemaSubtitle(subEl, txt);
      },
      setProgress: syncProgress,
      update: function (txt) {
        if (txt !== undefined) setCinemaSubtitle(subEl, txt);
        if (state) syncProgress(state.t);
      },
      destroy: destroy
    };
  }

  function waitForMathFonts(cb) {
    if (typeof cb !== 'function') return;
    if (typeof document !== 'undefined' && document.fonts) {
      var loads = [];
      if (typeof document.fonts.load === 'function') {
        var specs = [
          '16px KaTeX_Main',
          'italic 16px KaTeX_Math',
          '16px KaTeX_Caligraphic',
          '16px KaTeX_AMS'
        ];
        for (var i = 0; i < specs.length; i++) {
          try {
            loads.push(document.fonts.load(specs[i]));
          } catch (e) {}
        }
      }
      Promise.all(loads).then(function () {
        return document.fonts.ready;
      }).then(function () {
        cb();
      }, function () {
        cb();
      });
    } else {
      setTimeout(cb, 50);
    }
  }

  // Export onto window (or global root)
  root.CINEMA_PACE = 0.48;
  root.drawMath = drawMath;
  root.measureMath = measureMath;
  root.setCinemaSubtitle = setCinemaSubtitle;
  root.attachCinemaSubAndProgress = attachCinemaSubAndProgress;
  root.waitForMathFonts = waitForMathFonts;
})(typeof window !== 'undefined' ? window : globalThis);
