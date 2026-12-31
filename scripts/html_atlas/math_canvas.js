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

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};
  root.STUDIO_STAGES = root.STUDIO_STAGES || {};
  if (typeof root.SLIDE_STEP_MODE === 'undefined') {
    root.SLIDE_STEP_MODE = true;
  }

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
  var AST_CACHE_MAX = 1500;
  var MATH_AST_CACHE = new Map();
  var MATH_AST_CACHE_MAX = 1500;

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
    var key = String(src == null ? '' : src);
    var cachedAst = MATH_AST_CACHE.get(key);
    if (cachedAst) return cachedAst;

    // Pre-pass: preserve exact spaces inside \text{...} and \mathrm{...}
    // by tokenizing with a small raw-brace-aware scanner.
    var tokens = [];
    var i = 0;
    var n = key.length;
    src = key;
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

    var ast = parseSeq(false);
    if (MATH_AST_CACHE.size >= MATH_AST_CACHE_MAX) {
      var firstAstKey = MATH_AST_CACHE.keys().next().value;
      MATH_AST_CACHE.delete(firstAstKey);
    }
    MATH_AST_CACHE.set(key, ast);
    return ast;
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
      // Slight right italic/calligraphic correction when followed by upright or superscript
      var pr = kind === 'math-italic' ? sz * 0.04 : (kind === 'caligraphic' ? sz * 0.12 : 0);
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

  var LAYOUT_CACHE = new Map();
  var LAYOUT_CACHE_MAX = 2500;

  function layoutExpression(ctx, expr, opts) {
    var o = opts || {};
    var sz = o.size || 15;
    var weight = o.weight || 'normal';
    var cacheKey = sz + '|' + weight + '|' + (o.mathMode === true ? 1 : o.mathMode === false ? 0 : 'A') + '|' + String(expr == null ? '' : expr);
    var cachedBox = LAYOUT_CACHE.get(cacheKey);
    if (cachedBox) return cachedBox;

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
    var box = concatBoxes(boxes);
    if (LAYOUT_CACHE.size >= LAYOUT_CACHE_MAX) {
      var firstLayoutKey = LAYOUT_CACHE.keys().next().value;
      LAYOUT_CACHE.delete(firstLayoutKey);
    }
    LAYOUT_CACHE.set(cacheKey, box);
    return box;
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
      '.cinema-subtitle{position:relative;width:100%;box-sizing:border-box;padding:12px 20px 14px;min-height:44px;text-align:center;font-size:15px;line-height:1.58;color:#e2e8f0;background:rgba(11,15,25,0.92);border-top:1px solid rgba(255,255,255,0.06);white-space:normal;overflow-wrap:anywhere;pointer-events:auto;z-index:4;font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;}',
      '.cinema-subtitle .katex{font-size:1.02em;color:#f8fafc;}',
      '.cinema-subtitle code{background:rgba(148,163,184,0.16);color:#f8fafc;padding:1px 5px;border-radius:4px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:0.92em;}',
      '.cinema-progress{position:relative;display:flex;align-items:center;gap:4px;width:100%;box-sizing:border-box;padding:5px 12px 7px;background:rgba(11,15,25,0.95);border-top:1px solid rgba(255,255,255,0.04);cursor:pointer;z-index:6;user-select:none;touch-action:none;}',
      '.cinema-seg{flex:1;height:4px;border-radius:999px;background:rgba(148,163,184,0.22);overflow:hidden;position:relative;transition:height 0.14s ease,background 0.14s ease;}',
      '.cinema-seg:hover{height:6px;background:rgba(148,163,184,0.36);}',
      '.cinema-seg.is-active{height:5px;background:rgba(247,183,49,0.24);}',
      '.cinema-seg-fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#3b82f6,#f7b731);pointer-events:none;}',
      '.cinema-seg.is-active .cinema-seg-fill{background:linear-gradient(90deg,#f7b731,#fb923c);}',
      '.cinema-seg-count{font-size:11px;line-height:1;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#cbd5e1;opacity:0.58;margin-left:6px;flex-shrink:0;pointer-events:none;user-select:none;}',
      '.cinema-beat-btn{flex-shrink:0;height:20px;padding:0 7px;border-radius:5px;border:1px solid rgba(148,163,184,0.22);background:rgba(15,23,42,0.72);color:#cbd5e1;font-size:11px;line-height:18px;font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;cursor:pointer;opacity:0.78;transition:opacity 0.16s ease,background 0.16s ease,border-color 0.16s ease,color 0.16s ease;user-select:none;white-space:nowrap;}',
      '.cinema-beat-btn:hover{opacity:1;background:rgba(30,41,59,0.95);border-color:rgba(247,183,49,0.55);color:#f8fafc;}',
      '.cinema-beat-prev{margin-right:4px;}',
      '.cinema-beat-next{margin-left:4px;}',
      'body.presentation-mode .cinema-beat-btn{opacity:0.25;}',
      'body.presentation-mode .cinema-beat-btn:hover{opacity:1;}',
      '.cinema-ghost-btn{position:absolute;top:10px;right:10px;width:28px;height:28px;border-radius:7px;border:none;background:rgba(15,23,42,0.55);color:#e2e8f0;font-size:13px;line-height:28px;text-align:center;padding:0;cursor:pointer;opacity:0.35;transition:opacity 0.2s ease,background 0.2s ease;z-index:5;user-select:none;}',
      '.cinema-ghost-btn:hover{opacity:1;background:rgba(30,41,59,0.85);}',
      '.cinema-scene-badge,.cinema-progress .cinema-scene-badge{position:static;top:auto;left:auto;background:none;border-radius:0;font-size:10.5px;font-family:ui-monospace,Consolas,monospace;color:#94a3b8;opacity:0.72;padding:0 4px;white-space:nowrap;flex-shrink:0;pointer-events:none;line-height:1.3;user-select:none;}'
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

  function formatPlainWithCode(chunk) {
    var codeRe = /`([^`]+)`/g;
    var parts = [];
    var pos = 0;
    var cm;
    while ((cm = codeRe.exec(chunk)) !== null) {
      if (cm.index > pos) {
        parts.push(escapeHtml(chunk.slice(pos, cm.index)));
      }
      parts.push('<code>' + escapeHtml(cm[1]) + '</code>');
      pos = codeRe.lastIndex;
    }
    if (pos < chunk.length) {
      parts.push(escapeHtml(chunk.slice(pos)));
    }
    return parts.join('');
  }

  var SUB_HTML_CACHE = new Map();
  var SUB_HTML_CACHE_MAX = 500;

  function renderSubtitleHtml(textWithInlineLatex) {
    var str = String(textWithInlineLatex == null ? '' : textWithInlineLatex);
    if (!str) return '';
    var hasKatex = typeof root.katex !== 'undefined' && typeof root.katex.renderToString === 'function';
    var cacheKey = (hasKatex ? 'K:' : 'P:') + str;
    var cached = SUB_HTML_CACHE.get(cacheKey);
    if (cached !== undefined) return cached;

    var re = /\$([^$]+)\$/g;
    var out = [];
    var last = 0;
    var m;
    while ((m = re.exec(str)) !== null) {
      if (m.index > last) {
        out.push(formatPlainWithCode(str.slice(last, m.index)));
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
      out.push(formatPlainWithCode(str.slice(last)));
    }
    var html = out.join('');
    if (SUB_HTML_CACHE.size >= SUB_HTML_CACHE_MAX) {
      var firstSubKey = SUB_HTML_CACHE.keys().next().value;
      SUB_HTML_CACHE.delete(firstSubKey);
    }
    SUB_HTML_CACHE.set(cacheKey, html);
    return html;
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
    var prevText = subEl._lastSubText;
    if (prevText === text) return subEl;
    subEl._lastSubText = text;
    subEl.dataset.rawSub = text;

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

    var fallbackBeats = [
      { idx: 0, p0: 0.00, p1: 0.25, t0: 0.00 * dur, t1: 0.25 * dur, text: '' },
      { idx: 1, p0: 0.25, p1: 0.50, t0: 0.25 * dur, t1: 0.50 * dur, text: '' },
      { idx: 2, p0: 0.50, p1: 0.75, t0: 0.50 * dur, t1: 0.75 * dur, text: '' },
      { idx: 3, p0: 0.75, p1: 1.00, t0: 0.75 * dur, t1: 1.00 * dur, text: '' }
    ];

    function getActiveBeats() {
      return (state && Array.isArray(state.beats) && state.beats.length)
        ? state.beats
        : fallbackBeats;
    }

    var progEl = stage.querySelector('.cinema-progress');
    if (!progEl) {
      progEl = document.createElement('div');
      progEl.className = 'cinema-progress';
      stage.appendChild(progEl);
    }

    var prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'cinema-beat-btn cinema-beat-prev';
    prevBtn.setAttribute('aria-label', '上一动');
    prevBtn.textContent = '‹ 上一动';

    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'cinema-beat-btn cinema-beat-next';
    nextBtn.setAttribute('aria-label', '下一动');
    nextBtn.textContent = '下一动 ›';

    var countEl = document.createElement('span');
    countEl.className = 'cinema-seg-count';

    function onBeatBtnPointerDown(e) {
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    }
    function onPrevBeatClick(e) {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      if (typeof root.__onManualPresInterrupt === 'function') {
        try { root.__onManualPresInterrupt('prev'); } catch (err) {}
      }
      if (state && typeof state.prevBeat === 'function') {
        state.prevBeat();
      }
    }
    function onNextBeatClick(e) {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      if (typeof root.__onManualPresInterrupt === 'function') {
        try { root.__onManualPresInterrupt('next'); } catch (err) {}
      }
      if (state && typeof state.advanceBeat === 'function') {
        state.advanceBeat();
      }
    }
    prevBtn.addEventListener('pointerdown', onBeatBtnPointerDown);
    prevBtn.addEventListener('click', onPrevBeatClick);
    nextBtn.addEventListener('pointerdown', onBeatBtnPointerDown);
    nextBtn.addEventListener('click', onNextBeatClick);

    var badgeEl = (state && state._badgeEl) ? state._badgeEl : stage.querySelector('.cinema-scene-badge');

    var segEls = [];
    var segFills = [];
    var lastKey = '';

    // Build discrete segmented capsule progress bar (.cinema-scene-badge + .cinema-beat-prev + .cinema-seg + .cinema-seg-count + .cinema-beat-next)
    function rebuildBeats(newBeats) {
      if (Array.isArray(newBeats) && newBeats.length) {
        if (!state) fallbackBeats = newBeats;
      }
      var list = (Array.isArray(newBeats) && newBeats.length) ? newBeats : getActiveBeats();
      while (progEl.firstChild) {
        progEl.removeChild(progEl.firstChild);
      }
      segEls = [];
      segFills = [];
      lastKey = '';

      if (badgeEl) {
        progEl.appendChild(badgeEl);
      }
      progEl.appendChild(prevBtn);
      for (var si = 0; si < list.length; si++) {
        var segEl = document.createElement('div');
        segEl.className = 'cinema-seg';
        segEl.setAttribute('data-beat-idx', String(si));
        var segFill = document.createElement('div');
        segFill.className = 'cinema-seg-fill';
        segEl.appendChild(segFill);
        progEl.appendChild(segEl);
        segEls.push(segEl);
        segFills.push(segFill);
      }
      countEl.textContent = '1/' + list.length;
      countEl.style.display = list.length === 1 ? 'none' : '';
      progEl.appendChild(countEl);
      progEl.appendChild(nextBtn);
    }

    rebuildBeats(getActiveBeats());

    // Ensure DOM order inside .cinema-stage: <canvas> -> .cinema-subtitle -> .cinema-progress
    if (subEl.parentNode !== stage || subEl.nextSibling !== progEl) {
      stage.insertBefore(subEl, progEl);
    }

    function syncProgress(tVal) {
      var activeBeats = getActiveBeats();
      if (activeBeats.length !== segEls.length) {
        rebuildBeats(activeBeats);
      }
      var t = typeof tVal === 'number' ? tVal : (state ? state.t || 0 : 0);
      var clampedT = Math.max(0, Math.min(dur, t));
      var curIdx = 0;
      for (var i = 0; i < activeBeats.length; i++) {
        if (clampedT >= activeBeats[i].t0 - 1e-4) curIdx = i;
      }
      var curBeat = activeBeats[curIdx] || { t0: 0, t1: dur };
      var span = Math.max(1e-4, curBeat.t1 - curBeat.t0);
      var localPct = Math.max(0, Math.min(100, Math.round(((clampedT - curBeat.t0) / span) * 1000) / 10));
      var key = activeBeats.length + ':' + curIdx + ':' + localPct;
      if (key === lastKey) return;
      lastKey = key;

      for (var j = 0; j < segEls.length; j++) {
        var isAct = (j === curIdx);
        segEls[j].classList.toggle('is-active', isAct);
        if (j < curIdx) {
          segFills[j].style.width = '100%';
        } else if (isAct) {
          segFills[j].style.width = localPct + '%';
        } else {
          segFills[j].style.width = '0%';
        }
      }
      countEl.textContent = (curIdx + 1) + '/' + activeBeats.length;
    }

    function seekFromEvent(e) {
      var leftX = 0;
      var spanW = 0;
      if (segEls.length > 0 && typeof segEls[0].getBoundingClientRect === 'function') {
        var rFirst = segEls[0].getBoundingClientRect();
        var rLast = segEls[segEls.length - 1].getBoundingClientRect();
        leftX = rFirst.left;
        spanW = rLast.right - rFirst.left;
      }
      if (!spanW || spanW <= 0) {
        var rect = progEl.getBoundingClientRect();
        if (!rect || rect.width <= 0) return;
        leftX = rect.left;
        spanW = rect.width;
      }
      var clientX = e.touches && e.touches.length ? e.touches[0].clientX : e.clientX;
      var ratio = Math.max(0, Math.min(1, (clientX - leftX) / spanW));
      if (state) {
        if (typeof state.seekFrac === 'function') {
          state.seekFrac(ratio);
          return;
        }
        state.t = ratio * dur;
      }
      syncProgress(ratio * dur);
      if (state && typeof state.render === 'function') {
        state.render();
      }
    }

    var dragging = false;
    var downSegIdx = -1;
    var downClientX = 0;
    var didDrag = false;
    var activePointerId = null;

    function isBeatBtnTarget(target) {
      var node = target;
      while (node && node !== progEl) {
        if (node === prevBtn || node === nextBtn ||
            (node.classList && (node.classList.contains('cinema-beat-prev') || node.classList.contains('cinema-beat-next')))) {
          return true;
        }
        node = node.parentNode;
      }
      return false;
    }

    function findSegIdx(target) {
      var node = target;
      while (node && node !== progEl) {
        if (node.classList && node.classList.contains('cinema-seg')) {
          var v = parseInt(node.getAttribute('data-beat-idx'), 10);
          return isNaN(v) ? -1 : v;
        }
        node = node.parentNode;
      }
      return -1;
    }

    function onPointerDown(e) {
      if (e.button !== undefined && e.button !== 0) return;
      if (isBeatBtnTarget(e.target)) {
        if (typeof e.stopPropagation === 'function') e.stopPropagation();
        return;
      }
      if (typeof root.__onManualPresInterrupt === 'function') {
        try { root.__onManualPresInterrupt('progress'); } catch (err) {}
      }
      dragging = true;
      didDrag = false;
      downClientX = e.touches && e.touches.length ? e.touches[0].clientX : (e.clientX || 0);
      downSegIdx = findSegIdx(e.target);
      activePointerId = e.pointerId;
      if (typeof e.preventDefault === 'function') e.preventDefault();
      if (typeof e.stopPropagation === 'function') e.stopPropagation();
      if (typeof progEl.setPointerCapture === 'function' && e.pointerId !== undefined) {
        try { progEl.setPointerCapture(e.pointerId); } catch (err) {}
      }
      // Keep proportional seek compatibility when pointerdown targets .cinema-progress directly (e.g. seek_and_snap)
      if (downSegIdx < 0) {
        seekFromEvent(e);
      }
    }
    function onProgClick(e) {
      if (typeof e.stopPropagation === 'function') e.stopPropagation();
    }
    progEl.addEventListener('click', onProgClick);
    function onPointerMove(e) {
      if (!dragging) return;
      if (activePointerId !== null && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
      var cx = e.touches && e.touches.length ? e.touches[0].clientX : (e.clientX || 0);
      if (!didDrag && Math.abs(cx - downClientX) >= 4) {
        didDrag = true;
      }
      if (didDrag || downSegIdx < 0) {
        seekFromEvent(e);
      }
    }
    function onPointerUp(e) {
      if (!dragging) return;
      dragging = false;
      if (typeof progEl.releasePointerCapture === 'function' && activePointerId !== null) {
        try { progEl.releasePointerCapture(activePointerId); } catch (err) {}
      }
      if (!didDrag && downSegIdx >= 0) {
        var activeBeats = getActiveBeats();
        if (state && typeof state.goToBeat === 'function') {
          state.goToBeat(downSegIdx);
        } else if (state && activeBeats[downSegIdx]) {
          state.t = activeBeats[downSegIdx].t0;
          syncProgress(state.t);
          if (typeof state.render === 'function') state.render();
        }
      }
      downSegIdx = -1;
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
    var drivenByStudioStage = Boolean(state && state.canvas);
    if (state) syncProgress(state.t);
    function tick() {
      if (destroyed) return;
      if (stage.isConnected === false) {
        destroy();
        return;
      }
      if (state) syncProgress(state.t);
      rafId = root.requestAnimationFrame(tick);
    }
    if (!drivenByStudioStage && typeof root.requestAnimationFrame === 'function') {
      rafId = root.requestAnimationFrame(tick);
    }

    function destroy() {
      destroyed = true;
      if (rafId && typeof root.cancelAnimationFrame === 'function') {
        root.cancelAnimationFrame(rafId);
      }
      prevBtn.removeEventListener('pointerdown', onBeatBtnPointerDown);
      prevBtn.removeEventListener('click', onPrevBeatClick);
      nextBtn.removeEventListener('pointerdown', onBeatBtnPointerDown);
      nextBtn.removeEventListener('click', onNextBeatClick);
      progEl.removeEventListener('pointerdown', onPointerDown);
      progEl.removeEventListener('click', onProgClick);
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
      rebuildBeats: rebuildBeats,
      update: function (txt) {
        if (txt !== undefined) setCinemaSubtitle(subEl, txt);
        if (state) syncProgress(state.t);
      },
      destroy: destroy
    };
  }

  var LAYOUT_CACHE_CLEARED_FOR_FONTS = false;

  function waitForMathFonts(cb) {
    if (typeof cb !== 'function') return;
    function onFontsReady() {
      if (!LAYOUT_CACHE_CLEARED_FOR_FONTS) {
        LAYOUT_CACHE_CLEARED_FOR_FONTS = true;
        LAYOUT_CACHE.clear();
      }
      cb();
    }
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
      }).then(onFontsReady, onFontsReady);
    } else {
      setTimeout(onFontsReady, 50);
    }
  }

  // ---------------------------------------------------------------------------
  // 2D Pan-and-Zoom Virtual Camera
  // ---------------------------------------------------------------------------
  function easeInOutCubic(t) {
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function evalCameraKeyframes(keyframes, p, worldW, worldH) {
    var kfs = (keyframes && keyframes.length)
      ? keyframes
      : [{ p: 0, cx: worldW * 0.5, cy: worldH * 0.5, zoom: 1.0 }];
    var t = typeof p === 'number' ? Math.max(0, Math.min(1, p)) : 0;

    var rawCx, rawCy, rawZoom;
    if (t <= kfs[0].p) {
      rawCx = kfs[0].cx;
      rawCy = kfs[0].cy;
      rawZoom = kfs[0].zoom;
    } else if (t >= kfs[kfs.length - 1].p) {
      var last = kfs[kfs.length - 1];
      rawCx = last.cx;
      rawCy = last.cy;
      rawZoom = last.zoom;
    } else {
      var kfA = kfs[0];
      var kfB = kfs[kfs.length - 1];
      for (var i = 0; i < kfs.length - 1; i++) {
        if (t >= kfs[i].p && t <= kfs[i + 1].p) {
          kfA = kfs[i];
          kfB = kfs[i + 1];
          break;
        }
      }
      var u = (kfB.p > kfA.p) ? (t - kfA.p) / (kfB.p - kfA.p) : 1;
      var e = easeInOutCubic(u);
      rawCx = kfA.cx + (kfB.cx - kfA.cx) * e;
      rawCy = kfA.cy + (kfB.cy - kfA.cy) * e;
      rawZoom = kfA.zoom + (kfB.zoom - kfA.zoom) * e;
    }

    return {
      cx: typeof rawCx === 'number' ? rawCx : worldW * 0.5,
      cy: typeof rawCy === 'number' ? rawCy : worldH * 0.5,
      zoom: Math.max(1.0, typeof rawZoom === 'number' ? rawZoom : 1.0)
    };
  }

  function makeCameraTransform(ctx, viewW, viewH, cx, cy, zoom, scale, extra) {
    function resetFn(c) {
      var target = c || ctx;
      if (!target) return;
      target.restore();
    }
    var obj = {
      cx: cx,
      cy: cy,
      zoom: zoom,
      scale: scale,
      apply: function (c) {
        var target = c || ctx;
        if (!target) return;
        target.save();
        target.translate(viewW * 0.5, viewH * 0.5);
        target.scale(scale, scale);
        target.translate(-cx, -cy);
      },
      reset: resetFn,
      restore: resetFn
    };
    if (extra) {
      for (var k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k)) obj[k] = extra[k];
      }
    }
    return obj;
  }

  function applyCamera(ctx, viewW, viewH, worldW, worldH, keyframes, p) {
    var st = evalCameraKeyframes(keyframes, p, worldW, worldH);
    var zoom = st.zoom;
    var safeW = Math.max(1, viewW - 24);
    var safeH = Math.max(1, viewH - 24);
    var baseScale = Math.min(safeW / Math.max(1, worldW), safeH / Math.max(1, worldH));
    var scale = baseScale * zoom;

    var halfVisW = safeW / (2 * scale);
    var halfVisH = safeH / (2 * scale);
    var minCx = halfVisW >= worldW * 0.5 ? worldW * 0.5 : halfVisW;
    var maxCx = halfVisW >= worldW * 0.5 ? worldW * 0.5 : worldW - halfVisW;
    var minCy = halfVisH >= worldH * 0.5 ? worldH * 0.5 : halfVisH;
    var maxCy = halfVisH >= worldH * 0.5 ? worldH * 0.5 : worldH - halfVisH;

    var clampedCx = Math.max(minCx, Math.min(maxCx, st.cx));
    var clampedCy = Math.max(minCy, Math.min(maxCy, st.cy));

    var cx = clampedCx;
    var cy = clampedCy;
    if (zoom <= 1.05) {
      var blend = Math.max(0, Math.min(1, (zoom - 1.0) / 0.05));
      cx = worldW * 0.5 + (clampedCx - worldW * 0.5) * blend;
      cy = worldH * 0.5 + (clampedCy - worldH * 0.5) * blend;
    }

    return makeCameraTransform(ctx, viewW, viewH, cx, cy, zoom, scale);
  }

  function applyTrackCamera(ctx, viewW, viewH, worldW, worldH, keyframes, p) {
    var st = evalCameraKeyframes(keyframes, p, worldW, worldH);
    var zoom = st.zoom;
    var safeW = Math.max(1, viewW);
    var safeH = Math.max(1, viewH);
    var baseScale = safeH / Math.max(1, worldH);
    var scale = baseScale * zoom;

    var halfViewW = safeW / (2 * scale);
    var halfViewH = safeH / (2 * scale);

    var cx = (worldW * scale > safeW)
      ? Math.max(halfViewW, Math.min(worldW - halfViewW, st.cx))
      : worldW * 0.5;

    var clampedCy = (worldH * scale > safeH)
      ? Math.max(halfViewH, Math.min(worldH - halfViewH, st.cy))
      : worldH * 0.5;

    var cy = clampedCy;
    if (zoom <= 1.05) {
      var blend = Math.max(0, Math.min(1, (zoom - 1.0) / 0.05));
      cy = worldH * 0.5 + (clampedCy - worldH * 0.5) * blend;
    }

    return makeCameraTransform(ctx, viewW, viewH, cx, cy, zoom, scale, {
      viewRect: {
        left: cx - halfViewW,
        right: cx + halfViewW,
        top: cy - halfViewH,
        bottom: cy + halfViewH
      }
    });
  }

  function createCamera(keyframes) {
    return {
      eval: function (ctx, viewW, viewH, worldW, worldH, p) {
        return applyCamera(ctx, viewW, viewH, worldW, worldH, keyframes, p);
      }
    };
  }

  var SCENE_PACING_MAP = {
    // 1-Slide continuous scenes (slides: 1) — 54 single-idea / single-mechanism scenes
    // Ch.1 Foundations (10 scenes, 4.2..4.8s -> 44.5s)
    'w-exdiv-tr': { slides: 1, targetSec: 4.2 },
    'w-logret-add': { slides: 1, targetSec: 4.2 },
    'w-short-basis-drift': { slides: 1, targetSec: 4.6 },
    'w-cont-compound': { slides: 1, targetSec: 4.2 },
    'w-backwardation-bleed': { slides: 1, targetSec: 4.5 },
    'w-mtm-put-lab': { slides: 1, targetSec: 4.6 },
    'w-bs-iv-solver': { slides: 1, targetSec: 4.5 },
    'w-put-convexity-lab': { slides: 1, targetSec: 4.5 },
    'w-orderbook-impact': { slides: 1, targetSec: 4.6 },
    'w-t5-rollover-reset': { slides: 1, targetSec: 4.6 },

    // Ch.2 Basics (9 scenes, 4.8..5.5s -> 46.0s)
    'w-vol-cluster-causal': { slides: 1, targetSec: 5.2 },
    'w-cov-quadrants': { slides: 1, targetSec: 5.0 },
    'w-fat-tail-sim': { slides: 1, targetSec: 5.0 },
    'w-ewma-ghost': { slides: 1, targetSec: 5.2 },
    'w-overlap-5x5': { slides: 1, targetSec: 4.8 },
    'w-rv5-close2close': { slides: 1, targetSec: 5.0 },
    'w-day100-105': { slides: 1, targetSec: 5.0 },
    'w-median-jensen-clamp': { slides: 1, targetSec: 5.4 },
    'w-deep-itm-iv': { slides: 1, targetSec: 5.4 },

    // Remaining 34 single-slide scenes (6.2..7.8s)
    'w-dilemma-seesaw': { slides: 1, targetSec: 6.2 },
    'w-etf-treemap': { slides: 1, targetSec: 6.2 },
    'w-crash-rescue-waterfall': { slides: 1, targetSec: 6.8 },
    'w-engines-covariates': { slides: 1, targetSec: 12.0 },
    'w-chronos-nn': { slides: 1, targetSec: 12.0 },
    'w-chronos2-step1-input-patch': { slides: 1, targetSec: 10.0 },
    'w-chronos2-step2-token-embed': { slides: 1, targetSec: 12.0 },
    'w-chronos2-step3-dual-attn': { slides: 1, targetSec: 12.0 },
    'w-chronos2-step4-lora-pinball': { slides: 1, targetSec: 11.0 },
    'w-chronos2-step5-output-handoff': { slides: 1, targetSec: 12.0 },
    'w-walkforward-timeline-oos': { slides: 1, targetSec: 6.8 },
    'w-q9-vs-s300': { slides: 1, targetSec: 7.2 },
    'w-t5-norm-wash': { slides: 1, targetSec: 6.8 },
    'w-bs-repricing-matrix': { slides: 1, targetSec: 6.8 },
    'w-cvar-laser': { slides: 1, targetSec: 7.4 },
    'w-constraint-sculptor': { slides: 1, targetSec: 6.4 },
    'w-margin-l1-poly': { slides: 1, targetSec: 6.4 },
    'w-sec32-00-decision-horizon': { slides: 1, targetSec: 7.4 },
    'w-t6-roll-coupling': { slides: 1, targetSec: 6.8 },
    'w-vss-umbrella': { slides: 1, targetSec: 6.6 },
    'w-two-stage-receding-horizon': { slides: 1, targetSec: 7.0 },
    'w-sec33-01-empirical-cloud': { slides: 1, targetSec: 6.6 },
    'w-sec33-02-transport-plan': { slides: 1, targetSec: 7.2 },
    'w-sec33-04-cauchy-schwarz': { slides: 1, targetSec: 7.2 },
    'w-sec33-06-kink-vs-parabola': { slides: 1, targetSec: 7.6 },
    'w-sec33-07-kkt-disk-gate': { slides: 1, targetSec: 7.4 },
    'w-sec33-08-epigraph-cone': { slides: 1, targetSec: 6.6 },
    'w-master-socp-objective': { slides: 1, targetSec: 7.4 },
    'w-socp-616-blueprint': { slides: 1, targetSec: 7.8 },
    'w-qlike-cliff': { slides: 1, targetSec: 6.4 },
    'w-sec51-regimes-oos': { slides: 1, targetSec: 7.2 },
    'w-pbo-dsr-concepts': { slides: 1, targetSec: 7.2 },
    'w-cscv-pbo-shuffle': { slides: 1, targetSec: 6.8 },
    'w-backtest-replay': { slides: 1, targetSec: 7.4 },
    'w-ablation-vss-regimes': { slides: 1, targetSec: 6.8 },
    'w-plateau-capacity': { slides: 1, targetSec: 6.4 },
    'w-vrp-cost-stress': { slides: 1, targetSec: 6.4 },
    'w-two-asset-synergy-ih-if': { slides: 1, targetSec: 7.2 },
    'w-sec54-five-stage-finale': { slides: 1, targetSec: 7.6 },

    // 9 Multi-Act Centerpieces (code-verified settled act boundaries)
    'w-sec00-insurer-story-hook': { slides: [0, 0.478, 0.74], targetSec: 15.0 },
    'w-daily-1500-pipeline': { slides: [0, 0.44], targetSec: 10.0 },
    'w-fhs-pipeline-6scen': { slides: [0, 0.245, 0.555, 0.80], targetSec: 14.0 },
    'w-sec33-03-ball-tail-20x': { slides: [0, 0.202, 0.71, 0.90], targetSec: 14.0 },
    'w-sec33-05-duality-collapse': { slides: [0, 0.18, 0.366, 0.644], targetSec: 13.0 },
    'w-sec33-05b-two-period-dro': { slides: [0, 0.52], targetSec: 28.0 },
    'w-sec33-09-socp-pipeline': { slides: [0, 0.29, 0.44, 0.59, 0.886], targetSec: 18.0 },
    'w-kkt-hysteresis': { slides: [0, 0.15, 0.55, 0.70], targetSec: 13.0 },
    'w-second-half-gating': { slides: [0, 0.37, 0.68], targetSec: 14.0 },
    'w-pres-ch5-results-mosaic': { slides: [0, 0.34, 0.68], targetSec: 21.0 }
  };

  function estimateSpeakSec(text) {
    var s = String(text == null ? '' : text);
    if (!s.trim()) return 0;
    var cleaned = s
      .replace(/\$+/g, ' ')
      .replace(/\\\\/g, ' ')
      .replace(/\\[A-Za-z]+\s*\{/g, ' ')
      .replace(/\\(?:left|right|quad|qquad|displaystyle|scriptstyle|textstyle|limits|big|Big|bigg|Bigg)\b/g, ' ')
      .replace(/\\[,;:!|]/g, ' ')
      .replace(/[{}^_~`\\]/g, ' ');
    var cjkMatches = cleaned.match(/[\u4e00-\u9fff]/g);
    var alnumMatches = cleaned.match(/[A-Za-z0-9]+/g);
    var equiv = (cjkMatches ? cjkMatches.length * 1.0 : 0) + (alnumMatches ? alnumMatches.length * 1.3 : 0);
    if (equiv <= 0) return 4.0;
    return Math.max(4.0, Math.round((equiv / 5.6) * 10) / 10);
  }

  function createStudioStage(el, opts) {
    if (!el || typeof document === 'undefined') return null;
    ensureCinemaSubStyles();

    var o = opts || {};
    var baseHeightPx = (typeof o.height === 'number' && o.height > 0) ? o.height : 400;
    var heightPx = baseHeightPx;
    var duration = (typeof o.duration === 'number' && o.duration > 0) ? o.duration : 10.0;
    var drawFn = typeof o.draw === 'function' ? o.draw : function () {};

    el.innerHTML = '';

    var frame = document.createElement('div');
    frame.className = 'scene-frame';

    if (o.title) {
      var titleEl = document.createElement('div');
      titleEl.className = 'cinema-title';
      titleEl.textContent = String(o.title);
      frame.appendChild(titleEl);
    }

    var stage = document.createElement('div');
    stage.className = 'cinema-stage';
    stage.style.display = 'flex';
    stage.style.flexDirection = 'column';
    stage.style.height = 'auto';

    var canvas = document.createElement('canvas');
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = heightPx + 'px';
    canvas.style.flexShrink = '0';
    canvas.style.cursor = 'pointer';
    stage.appendChild(canvas);

    var badgeEl = document.createElement('span');
    badgeEl.className = 'cinema-scene-badge';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cinema-ghost-btn';
    btn.setAttribute('aria-label', '播放/暂停');
    btn.textContent = '⏸';
    stage.appendChild(btn);

    frame.appendChild(stage);
    el.appendChild(frame);

    var reduced = typeof root.matchMedia === 'function' &&
      root.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Always parse o.subtitles into learningSubCues (sorted by p0)
    var learningSubCues = [];
    if (Array.isArray(o.subtitles) && o.subtitles.length) {
      for (var bi = 0; bi < o.subtitles.length; bi++) {
        var sb = o.subtitles[bi];
        if (!sb) continue;
        var bp0 = (typeof sb.p0 === 'number' && isFinite(sb.p0)) ? Math.max(0, Math.min(1, sb.p0)) : 0;
        var bp1 = (typeof sb.p1 === 'number' && isFinite(sb.p1)) ? Math.max(bp0, Math.min(1, sb.p1)) : 1;
        learningSubCues.push({
          idx: learningSubCues.length,
          p0: bp0,
          p1: bp1,
          t0: bp0 * duration,
          t1: bp1 * duration,
          text: sb.text == null ? '' : String(sb.text)
        });
      }
      learningSubCues.sort(function (a, b) { return a.p0 - b.p0; });
      for (var bj = 0; bj < learningSubCues.length; bj++) {
        learningSubCues[bj].idx = bj;
      }
    }

    function findActiveSubCueFrom(cues, pVal) {
      if (!cues || !cues.length) return null;
      var active = cues[0];
      for (var ci = 0; ci < cues.length; ci++) {
        if (pVal >= cues[ci].p0 - 1e-6) {
          active = cues[ci];
        }
      }
      return active;
    }

    // Build discrete slide beats from SCENE_PACING_MAP (fallback to learningSubCues, then 4 equal slides)
    var pacingCfg = (el.id && SCENE_PACING_MAP[el.id]) ? SCENE_PACING_MAP[el.id] : null;
    var baseTargetSec = (pacingCfg && typeof pacingCfg.targetSec === 'number' && isFinite(pacingCfg.targetSec) && pacingCfg.targetSec > 0)
      ? pacingCfg.targetSec
      : 7.0;

    var learningBeats = [];
    if (pacingCfg && pacingCfg.slides === 1) {
      var firstCue = learningSubCues.length ? learningSubCues[0] : null;
      learningBeats.push({
        idx: 0,
        p0: 0,
        p1: 1,
        t0: 0,
        t1: duration,
        text: firstCue ? firstCue.text : ''
      });
    } else if (pacingCfg && Array.isArray(pacingCfg.slides) && pacingCfg.slides.length) {
      var starts = [];
      for (var si = 0; si < pacingCfg.slides.length; si++) {
        var sp = Number(pacingCfg.slides[si]);
        if (isFinite(sp)) starts.push(Math.max(0, Math.min(1, sp)));
      }
      if (!starts.length) starts = [0];
      starts.sort(function (a, b) { return a - b; });
      for (var sj = 0; sj < starts.length; sj++) {
        var sp0 = starts[sj];
        var sp1 = (sj + 1 < starts.length) ? Math.max(sp0, starts[sj + 1]) : 1.0;
        var cueAtStart = findActiveSubCueFrom(learningSubCues, sp0);
        learningBeats.push({
          idx: sj,
          p0: sp0,
          p1: sp1,
          t0: sp0 * duration,
          t1: sp1 * duration,
          text: cueAtStart ? cueAtStart.text : ''
        });
      }
    } else if (learningSubCues.length) {
      for (var sk = 0; sk < learningSubCues.length; sk++) {
        var sc = learningSubCues[sk];
        learningBeats.push({
          idx: sk,
          p0: sc.p0,
          p1: sc.p1,
          t0: sc.t0,
          t1: sc.t1,
          text: sc.text
        });
      }
    }
    if (!learningBeats.length) {
      for (var dk = 0; dk < 4; dk++) {
        var dp0 = dk * 0.25;
        var dp1 = (dk + 1) * 0.25;
        learningBeats.push({
          idx: dk,
          p0: dp0,
          p1: dp1,
          t0: dp0 * duration,
          t1: dp1 * duration,
          text: ''
        });
      }
    }

    function computeBeatsTiming(beatList) {
      var totalSpeakSec = 0;
      var count = Math.max(1, beatList.length);
      for (var bk = 0; bk < beatList.length; bk++) {
        var bt = beatList[bk];
        if (!(bt && bt._hasAudioSec && typeof bt.speakSec === 'number' && isFinite(bt.speakSec) && bt.speakSec > 0)) {
          var hasSubText = bt && typeof bt.text === 'string' && bt.text.trim().length > 0;
          bt.speakSec = hasSubText ? estimateSpeakSec(bt.text) : (baseTargetSec / count);
        }
        totalSpeakSec += bt.speakSec;
      }
      var tSec = Math.round(totalSpeakSec * 10) / 10;
      var pMul = (duration / Math.max(0.1, tSec)) / 0.48;
      return { targetSec: tSec, paceMul: pMul };
    }

    var initTiming = computeBeatsTiming(learningBeats);

    var drawSetSub = false;
    var state = {
      id: el.id || '',
      t: reduced ? duration : 0,
      duration: duration,
      paused: true,
      hasPlayed: reduced,
      canvas: canvas,
      stage: stage,
      _badgeEl: badgeEl,
      width: 720,
      height: heightPx,
      dpr: 1,
      learningSubCues: learningSubCues,
      learningBeats: learningBeats,
      subCues: learningSubCues,
      beats: learningBeats,
      targetSec: initTiming.targetSec,
      paceMul: initTiming.paceMul,
      beatIndex: 0,
      waitingForClick: false,
      _awaitingStart: false,
      _idleT: 0,
      _inView: true,
      _ambientAllowed: true,
      _presModeActive: false,
      _beatStopT: null,
      _lastSubPauseT: 0,
      _ignoreSubPause: false,
      setSubtitle: function (txt) {
        if (state._presModeActive && state.subCues && state.subCues.length > 0) {
          return null;
        }
        drawSetSub = true;
        return setCinemaSubtitle(stage, txt);
      },
      render: null
    };

    if (el.id) {
      root.STUDIO_STAGES = root.STUDIO_STAGES || {};
      root.STUDIO_STAGES[el.id] = state;
    }
    stage.__studioCtrl = state;
    el.__studioCtrl = state;

    var ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
    var rafId = 0;
    var lastTs = 0;
    var ro = null;
    var io = null;
    var subCtrl = null;

    function beatStopTime(beat) {
      if (!beat) return duration;
      if (beat.p1 >= 0.995) {
        return duration;
      }
      var margin = Math.min(0.08, duration * 0.004);
      return Math.max(beat.t0 + 0.04, Math.min(duration, beat.t1 - margin));
    }

    function finalBeatStopTime() {
      var activeBeats = state.beats;
      return (activeBeats && activeBeats.length)
        ? beatStopTime(activeBeats[activeBeats.length - 1])
        : duration;
    }

    function syncBeatIndex() {
      var activeBeats = state.beats;
      if (!activeBeats || !activeBeats.length) return;
      var cur = 0;
      for (var i = 0; i < activeBeats.length; i++) {
        if (state.t >= activeBeats[i].t0 - 1e-4) cur = i;
      }
      state.beatIndex = cur;
    }

    function updateSceneBadge() {
      if (!badgeEl) return;
      var activeBeats = state.beats;
      var totalBeats = (activeBeats && activeBeats.length) ? activeBeats.length : 1;
      var bIdx = Math.max(0, Math.min(totalBeats - 1, state.beatIndex || 0));
      if (typeof root.__getStageBadgeText === 'function') {
        badgeEl.textContent = String(root.__getStageBadgeText(state.id, bIdx, totalBeats) || '');
      } else {
        badgeEl.textContent = '第' + (bIdx + 1) + '/' + totalBeats + '动';
      }
    }
    state.updateSceneBadge = updateSceneBadge;

    function notifyBeatUpdate() {
      syncBeatIndex();
      updateSceneBadge();
      if (typeof root.__onStudioBeatUpdate === 'function') {
        try { root.__onStudioBeatUpdate(state); } catch (err) {}
      }
    }

    function isStepMode() {
      return root.SLIDE_STEP_MODE !== false;
    }

    var cachedW = 0;
    var cachedH = 0;
    var cachedDpr = 0;

    function setupHiDPI(forceResize) {
      if (!forceResize && cachedW > 0 && cachedH > 0 && cachedDpr > 0) {
        return false;
      }
      var dpr = Math.min(root.devicePixelRatio || 1, 2.0);
      var w = Math.max(stage.clientWidth || el.clientWidth || 720, 300);
      var h = heightPx;
      if (w === cachedW && h === cachedH && dpr === cachedDpr) {
        return false;
      }
      cachedW = w;
      cachedH = h;
      cachedDpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      state.width = w;
      state.height = h;
      state.dpr = dpr;
      return true;
    }

    function updateBtn() {
      if (state.t >= finalBeatStopTime() - 0.02) {
        btn.textContent = '↻';
      } else if (state.paused) {
        btn.textContent = '▶';
      } else {
        btn.textContent = '⏸';
      }
    }
    state._updateBtn = updateBtn;

    function shouldRunAmbientIdle() {
      if (reduced) return false;
      if (typeof document !== 'undefined' && document.hidden) return false;
      if (!(state.paused && state.waitingForClick && !state._awaitingStart && state._ambientAllowed)) {
        return false;
      }
      var inPresMode = typeof document !== 'undefined' && document.body && document.body.classList &&
        document.body.classList.contains('presentation-mode');
      if (inPresMode) {
        var card = (el && typeof el.closest === 'function') ? el.closest('.anim-card') : null;
        return Boolean(card && card.classList && card.classList.contains('pres-active'));
      }
      return Boolean(state._inView);
    }

    function renderNow(forceResize, skipChrome) {
      if (!ctx) return;
      setupHiDPI(forceResize === true);
      ctx.save();
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      if (ctx.setLineDash) ctx.setLineDash([]);
      ctx.fillStyle = '#060910';
      ctx.fillRect(0, 0, state.width, state.height);
      var p = Math.max(0, Math.min(1, state.t / duration));
      var drawT = (state.paused && state.waitingForClick && !state._awaitingStart) ? (state.t + state._idleT) : state.t;
      drawSetSub = false;
      drawFn(ctx, state.width, state.height, drawT, p, state);
      ctx.restore();
      if (skipChrome === true) return;
      if (!drawSetSub && state.subCues && state.subCues.length > 0) {
        var activeCue = findActiveSubCueFrom(state.subCues, p);
        if (activeCue) {
          setCinemaSubtitle(stage, activeCue.text);
        }
      }
      if (subCtrl) subCtrl.setProgress(state.t);
      updateBtn();
    }

    function onResize() {
      if (setupHiDPI(true)) {
        renderNow(false);
      }
    }

    state.render = renderNow;

    if (typeof o.buildControls === 'function') {
      o.buildControls(stage, state, renderNow);
    }

    subCtrl = attachCinemaSubAndProgress(stage, state, duration);

    function cancelLoop() {
      if (rafId && typeof root.cancelAnimationFrame === 'function') {
        root.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function cleanup() {
      cancelLoop();
      if (ro) { ro.disconnect(); ro = null; }
      if (io) { io.disconnect(); io = null; }
      if (subCtrl) { subCtrl.destroy(); }
      root.removeEventListener('resize', onResize);
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
    }

    function tick(ts) {
      rafId = 0;
      if (!document.body || !document.body.contains(canvas)) {
        cleanup();
        return;
      }
      if (!lastTs) lastTs = ts;
      var dt = Math.min((ts - lastTs) / 1000, 0.1);
      lastTs = ts;

      if (!state.paused) {
        syncBeatIndex();
        var activeBeats = state.beats;
        var curBeat = activeBeats[state.beatIndex];
        if (isStepMode() && activeBeats.length > 0 && state._beatStopT == null) {
          state._beatStopT = beatStopTime(curBeat);
        }
        var slideDurT = curBeat ? Math.max(0.05, curBeat.t1 - curBeat.t0) : duration;
        var slideSpeakSec = (curBeat && curBeat.speakSec > 0) ? curBeat.speakSec : state.targetSec;
        var speedRatio = (root.CINEMA_PACE || 0.48) / 0.48;
        var audioFrac = (state._presModeActive && typeof root.__getRehearseBeatFrac === 'function')
          ? root.__getRehearseBeatFrac(state.id, state.beatIndex)
          : null;
        if (typeof audioFrac === 'number' && isFinite(audioFrac) && curBeat) {
          var stopTarget = (state._beatStopT != null) ? state._beatStopT : beatStopTime(curBeat);
          state.t = curBeat.t0 + Math.max(0, Math.min(1, audioFrac)) * Math.max(0, stopTarget - curBeat.t0);
        } else {
          state.t += dt * (slideDurT / slideSpeakSec) * speedRatio;
        }
        state._idleT = 0;

        if (isStepMode() && activeBeats.length > 0) {
          if (state.t >= state._beatStopT) {
            state.t = Math.min(duration, state._beatStopT);
            state.paused = true;
            state.waitingForClick = true;
            state._beatStopT = null;
            state._ambientAllowed = true;
            state._idleT = 0;
          }
        }

        if (state.t >= duration) {
          state.t = duration;
          state.paused = true;
          if (isStepMode()) {
            state.waitingForClick = true;
          }
          state._beatStopT = null;
          state._ambientAllowed = true;
          state._idleT = 0;
        }

        renderNow(false, false);
        notifyBeatUpdate();
      } else if (shouldRunAmbientIdle()) {
        state._idleT += dt;
        renderNow(false, true);
      }

      if (!state.paused || shouldRunAmbientIdle()) {
        rafId = root.requestAnimationFrame(tick);
      }
    }

    function startLoop() {
      state._ambientAllowed = true;
      state._idleT = 0;
      if (rafId || state.paused) return;
      var stages = root.STUDIO_STAGES;
      if (stages) {
        var stageKeys = Object.keys(stages);
        for (var i = 0; i < stageKeys.length; i++) {
          var other = stages[stageKeys[i]];
          if (other && other !== state && !other.paused && typeof other.pauseStage === 'function') {
            other.pauseStage();
          }
        }
      }
      lastTs = 0;
      rafId = root.requestAnimationFrame(tick);
    }

    state.pauseStage = function () {
      state.paused = true;
      state._beatStopT = null;
      state._ambientAllowed = false;
      cancelLoop();
      updateBtn();
      notifyBeatUpdate();
    };

    state.seekFrac = function (f) {
      var ratio = Math.max(0, Math.min(1, Number(f) || 0));
      state.t = ratio * duration;
      state.waitingForClick = false;
      state._awaitingStart = false;
      state._idleT = 0;
      state._beatStopT = null;
      state._lastSubPauseT = state.t;
      state._ignoreSubPause = true;
      renderNow();
      state._ignoreSubPause = false;
      notifyBeatUpdate();
    };

    state.preparePausedAtStart = function (targetBeatIdx) {
      cancelLoop();
      var activeBeats = state.beats;
      var hasBeats = Array.isArray(activeBeats) && activeBeats.length > 0;
      var beatIdx = (typeof targetBeatIdx === 'number' && isFinite(targetBeatIdx))
        ? Math.max(0, Math.min(hasBeats ? activeBeats.length - 1 : 0, Math.floor(targetBeatIdx)))
        : 0;
      state.beatIndex = beatIdx;
      state.t = hasBeats ? activeBeats[beatIdx].t0 : 0;
      state.paused = true;
      state.hasPlayed = true;
      state.waitingForClick = true;
      state._awaitingStart = true;
      state._idleT = 0;
      state._beatStopT = null;
      renderNow();
      notifyBeatUpdate();
      return 'paused';
    };

    state.goToBeat = function (idx) {
      cancelLoop();
      var activeBeats = state.beats;
      if (!activeBeats || !activeBeats.length) return 'playing';
      var clamped = Math.max(0, Math.min(activeBeats.length - 1, Number(idx) || 0));
      state.beatIndex = clamped;
      state.t = activeBeats[clamped].t0;
      state.waitingForClick = false;
      state._awaitingStart = false;
      state._ambientAllowed = true;
      state._idleT = 0;
      state._beatStopT = isStepMode() ? beatStopTime(activeBeats[clamped]) : null;
      state.paused = false;
      state.hasPlayed = true;
      renderNow();
      notifyBeatUpdate();
      startLoop();
      return 'playing';
    };

    state.startFirstBeat = function () {
      return state.goToBeat(0);
    };

    state.advanceBeat = function () {
      if (state._awaitingStart === true) {
        state._awaitingStart = false;
        return state.goToBeat(state.beatIndex);
      }

      function emitDone() {
        cancelLoop();
        state.paused = true;
        state.waitingForClick = false;
        state._awaitingStart = false;
        state._beatStopT = null;
        updateBtn();
        notifyBeatUpdate();
        if (root.STORY_BUS && typeof root.STORY_BUS.emit === 'function') {
          root.STORY_BUS.emit('slide_scene_done', { id: el.id || '' });
        }
        return 'scene_done';
      }

      syncBeatIndex();
      var activeBeats = state.beats;
      var lastStopT = finalBeatStopTime();
      // Final mini-slide (whether animating or settled) -> jump straight to next animation
      if (!activeBeats || !activeBeats.length || state.beatIndex >= activeBeats.length - 1 || state.t >= lastStopT - 0.02) {
        return emitDone();
      }

      // PowerPoint behavior: every click immediately jumps to and plays the NEXT mini-slide
      var nextIdx = state.beatIndex + 1;
      return state.goToBeat(nextIdx);
    };

    state.prevBeat = function () {
      cancelLoop();
      state._awaitingStart = false;
      syncBeatIndex();
      if (state.beatIndex > 0) {
        return state.goToBeat(state.beatIndex - 1);
      }
      state.paused = true;
      state.waitingForClick = false;
      state._beatStopT = null;
      updateBtn();
      notifyBeatUpdate();
      if (root.STORY_BUS && typeof root.STORY_BUS.emit === 'function') {
        root.STORY_BUS.emit('slide_scene_prev', { id: el.id || '' });
      }
      return 'scene_start';
    };

    function findPresModeEntry(id) {
      if (!id || !root.PRES_MODE_CONFIG) return null;
      var cfg = root.PRES_MODE_CONFIG;
      if (Array.isArray(cfg)) {
        for (var i = 0; i < cfg.length; i++) {
          if (cfg[i] && cfg[i].id === id) return cfg[i];
        }
        return null;
      }
      if (typeof cfg === 'object' && cfg[id]) {
        return cfg[id];
      }
      return null;
    }

    state.applyModeConfig = function (isPres) {
      cancelLoop();
      if (isPres === true) {
        var entry = findPresModeEntry(el.id);
        if (entry && Array.isArray(entry.beats) && entry.beats.length) {
          var audioList = (root.PRES_AUDIO_MANIFEST && root.PRES_AUDIO_MANIFEST.scenes && el.id)
            ? root.PRES_AUDIO_MANIFEST.scenes[el.id]
            : null;
          var presBeats = [];
          for (var pi = 0; pi < entry.beats.length; pi++) {
            var pb = entry.beats[pi];
            if (!pb) continue;
            var bi = presBeats.length;
            var pp0 = (typeof pb.p0 === 'number' && isFinite(pb.p0)) ? Math.max(0, Math.min(1, pb.p0)) : 0;
            var pp1 = (typeof pb.p1 === 'number' && isFinite(pb.p1)) ? Math.max(pp0, Math.min(1, pb.p1)) : 1;
            var pText = pb.text == null ? '' : String(pb.text);
            var bt = {
              idx: bi,
              p0: pp0,
              p1: pp1,
              t0: pp0 * duration,
              t1: pp1 * duration,
              text: pText,
              speakSec: pText.trim() ? estimateSpeakSec(pText) : (baseTargetSec / entry.beats.length)
            };
            if (Array.isArray(audioList) && audioList[bi] && typeof audioList[bi].sec === 'number' && isFinite(audioList[bi].sec) && audioList[bi].sec > 0) {
              bt.speakSec = Math.max(3.0, audioList[bi].sec);
              bt._hasAudioSec = true;
            }
            presBeats.push(bt);
          }
          if (presBeats.length) {
            var presTiming = computeBeatsTiming(presBeats);
            state._presModeActive = true;
            state.beats = presBeats;
            state.subCues = presBeats;
            state.targetSec = presTiming.targetSec;
            state.paceMul = presTiming.paceMul;
            if (subCtrl && typeof subCtrl.rebuildBeats === 'function') {
              subCtrl.rebuildBeats(state.beats);
            }
            state.t = 0;
            state.beatIndex = 0;
            state.paused = true;
            state.waitingForClick = false;
            state._awaitingStart = false;
            state._idleT = 0;
            state._beatStopT = null;
            renderNow();
            notifyBeatUpdate();
            return true;
          }
        }
        return false;
      } else {
        var learnTiming = computeBeatsTiming(state.learningBeats);
        state._presModeActive = false;
        state.beats = state.learningBeats;
        state.subCues = state.learningSubCues;
        state.targetSec = learnTiming.targetSec;
        state.paceMul = learnTiming.paceMul;
        if (subCtrl && typeof subCtrl.rebuildBeats === 'function') {
          subCtrl.rebuildBeats(state.beats);
        }
        state.t = 0;
        state.beatIndex = 0;
        state.paused = true;
        state.waitingForClick = false;
        state._awaitingStart = false;
        state._idleT = 0;
        state._beatStopT = null;
        renderNow();
        notifyBeatUpdate();
        return true;
      }
    };

    state.resizeToFit = function (heightOverridePx) {
      var nextH = (typeof heightOverridePx === 'number' && isFinite(heightOverridePx) && heightOverridePx > 0)
        ? Math.round(heightOverridePx)
        : baseHeightPx;
      heightPx = nextH;
      canvas.style.height = heightPx + 'px';
      cachedW = 0;
      cachedH = 0;
      renderNow(true);
    };

    function togglePlayPause() {
      if (state.t >= finalBeatStopTime() - 0.02) {
        state.startFirstBeat();
      } else {
        state.paused = !state.paused;
        state.waitingForClick = false;
        state._awaitingStart = false;
        if (!state.paused) {
          syncBeatIndex();
          state._beatStopT = isStepMode() ? beatStopTime(state.beats[state.beatIndex]) : null;
        }
        updateBtn();
        notifyBeatUpdate();
        if (!state.paused) {
          startLoop();
        } else {
          cancelLoop();
        }
      }
    }

    // Learning Mode: click toggles play/pause; Presentation Mode: click advances mini-slide
    canvas.addEventListener('click', function (e) {
      if (e && e.defaultPrevented) return;
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      if (typeof root.__onManualPresInterrupt === 'function') {
        try { root.__onManualPresInterrupt('canvas'); } catch (err) {}
      }
      if (!state._presModeActive) {
        togglePlayPause();
      } else {
        state.advanceBeat();
      }
    });
    var subElClick = stage.querySelector('.cinema-subtitle');
    if (subElClick) {
      subElClick.style.cursor = 'pointer';
      subElClick.style.pointerEvents = 'auto';
      subElClick.addEventListener('click', function (e) {
        if (e && e.defaultPrevented) return;
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        if (typeof root.__onManualPresInterrupt === 'function') {
          try { root.__onManualPresInterrupt('subtitle'); } catch (err) {}
        }
        if (!state._presModeActive) {
          togglePlayPause();
        } else {
          state.advanceBeat();
        }
      });
    }

    btn.addEventListener('click', function (e) {
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      if (typeof root.__onManualPresInterrupt === 'function') {
        try { root.__onManualPresInterrupt('playbtn'); } catch (err) {}
      }
      togglePlayPause();
    });

    if (typeof root.ResizeObserver === 'function') {
      ro = new root.ResizeObserver(function () {
        onResize();
      });
      ro.observe(stage);
    }
    root.addEventListener('resize', onResize);

    function onVisibilityChange() {
      if (typeof document !== 'undefined' && document.hidden) {
        cancelLoop();
      } else if ((!state.paused || shouldRunAmbientIdle()) && !rafId) {
        lastTs = 0;
        rafId = root.requestAnimationFrame(tick);
      }
    }
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }

    if (typeof root.IntersectionObserver === 'function') {
      io = new root.IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var entry = entries[i];
          state._inView = Boolean(entry.isIntersecting);
          if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
            var inPresMode = state._presModeActive || state._awaitingStart ||
              (typeof document !== 'undefined' && document.body && document.body.classList && document.body.classList.contains('presentation-mode'));
            if (!state.hasPlayed && !inPresMode) {
              state.hasPlayed = true;
              if (!reduced) {
                state.startFirstBeat();
              }
            }
          }
          if (!entry.isIntersecting) {
            cancelLoop();
            if (!state.paused) {
              state.paused = true;
              updateBtn();
            }
          } else if (shouldRunAmbientIdle() && !rafId) {
            lastTs = 0;
            rafId = root.requestAnimationFrame(tick);
          }
        }
      }, { threshold: [0, 0.45] });
      io.observe(stage);
    }

    renderNow();
    updateSceneBadge();
    waitForMathFonts(renderNow);
    return state;
  }

  // ---------------------------------------------------------------------------
  // Manim Motion Primitives: tweenTransform, drawTVCandles, drawPhysicalRuler
  // ---------------------------------------------------------------------------
  function tweenTransform(ctx, progress, fromRect, toRect, drawFn) {
    var clamped = Math.max(0, Math.min(1, typeof progress === 'number' ? progress : 0));
    var p = easeInOutCubic(clamped);
    var curRect = {
      x: fromRect.x + (toRect.x - fromRect.x) * p,
      y: fromRect.y + (toRect.y - fromRect.y) * p,
      w: fromRect.w + (toRect.w - fromRect.w) * p,
      h: fromRect.h + (toRect.h - fromRect.h) * p
    };
    if (typeof drawFn === 'function') {
      drawFn(ctx, curRect, p);
    }
    return curRect;
  }

  function drawTVCandles(ctx, candles, x, y, w, h, opts) {
    if (!ctx || !candles || !candles.length) return null;
    var o = opts || {};
    var upColor = o.upColor || '#ef5350';
    var downColor = o.downColor || '#26a69a';
    var gridLines = o.gridLines !== undefined ? o.gridLines : 4;
    var rvBars = Array.isArray(o.rvBars) ? o.rvBars : null;
    var rvRatio = rvBars ? 0.22 : 0;
    var candleH = h * (1 - rvRatio);

    var minP = typeof o.minPrice === 'number' ? o.minPrice : Infinity;
    var maxP = typeof o.maxPrice === 'number' ? o.maxPrice : -Infinity;
    var i, c, hi, lo, op, cl;
    if (minP === Infinity || maxP === -Infinity) {
      for (i = 0; i < candles.length; i++) {
        c = candles[i];
        hi = c.h !== undefined ? c.h : c.high;
        lo = c.l !== undefined ? c.l : c.low;
        if (hi > maxP) maxP = hi;
        if (lo < minP) minP = lo;
      }
      var padP = (maxP - minP) * 0.08 || 0.05;
      minP -= padP;
      maxP += padP;
    }

    function priceToY(val) {
      var ratio = (val - minP) / Math.max(1e-9, maxP - minP);
      return y + candleH - ratio * candleH;
    }

    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;

    // Subtle horizontal grid
    if (gridLines > 0) {
      ctx.strokeStyle = o.gridColor || 'rgba(148, 163, 184, 0.10)';
      ctx.lineWidth = 1;
      for (i = 0; i <= gridLines; i++) {
        var gy = y + (candleH * i) / gridLines;
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.lineTo(x + w, gy);
        ctx.stroke();
      }
    }

    var n = candles.length;
    var rawStep = w / n;
    var packSparse = (o.compactWhenSparse !== false && n <= 12 && rawStep > 26);
    var stepX = packSparse ? Math.min(rawStep, 26) : rawStep;
    var packX = packSparse ? x + (w - stepX * n) * 0.5 : x;
    var bodyW = packSparse
      ? Math.max(2.5, Math.min(stepX * 0.72, 24))
      : Math.max(2.5, Math.min(stepX * 0.74, 22));

    function idxToX(idx) {
      return packX + (idx + 0.5) * stepX;
    }

    // Optional RV/volume strip at bottom
    if (rvBars && rvBars.length) {
      var rvMax = 0;
      for (i = 0; i < rvBars.length; i++) {
        if (rvBars[i] > rvMax) rvMax = rvBars[i];
      }
      rvMax = rvMax || 1;
      var rvBaseY = y + h;
      var rvMaxH = h * rvRatio * 0.85;
      for (i = 0; i < Math.min(n, rvBars.length); i++) {
        var bh = (rvBars[i] / rvMax) * rvMaxH;
        var bx = idxToX(i) - bodyW * 0.45;
        ctx.fillStyle = o.rvColor || 'rgba(247, 183, 49, 0.35)';
        ctx.fillRect(bx, rvBaseY - bh, bodyW * 0.9, bh);
      }
    }

    // Optional highlight index/indices
    var hlSet = null;
    if (typeof o.highlightIdx === 'number') {
      hlSet = [o.highlightIdx];
    } else if (Array.isArray(o.highlightIdx)) {
      hlSet = o.highlightIdx;
    }
    if (hlSet) {
      for (i = 0; i < hlSet.length; i++) {
        var idx = hlSet[i];
        if (idx >= 0 && idx < n) {
          ctx.fillStyle = o.highlightColor || 'rgba(247, 183, 49, 0.14)';
          ctx.fillRect(packX + idx * stepX, y, stepX, h);
        }
      }
    }

    // Candlesticks
    for (i = 0; i < n; i++) {
      c = candles[i];
      op = c.o !== undefined ? c.o : c.open;
      hi = c.h !== undefined ? c.h : c.high;
      lo = c.l !== undefined ? c.l : c.low;
      cl = c.c !== undefined ? c.c : c.close;
      var isUp = cl >= op;
      var col = isUp ? upColor : downColor;
      var cx = idxToX(i);
      var yHi = priceToY(hi);
      var yLo = priceToY(lo);
      var yOp = priceToY(op);
      var yCl = priceToY(cl);
      var bTop = Math.min(yOp, yCl);
      var bH = Math.max(1.5, Math.abs(yCl - yOp));

      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1, Math.min(1.2, bodyW * 0.14));
      ctx.beginPath();
      ctx.moveTo(cx, yHi);
      ctx.lineTo(cx, yLo);
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.fillRect(cx - bodyW * 0.5, bTop, bodyW, bH);
    }

    // Optional crash bracket
    if (o.crashBracket) {
      var cb = o.crashBracket;
      var sIdx = Math.max(0, Math.min(n - 1, cb.startIdx || 0));
      var eIdx = Math.max(sIdx, Math.min(n - 1, cb.endIdx || sIdx));
      var x1 = packX + sIdx * stepX + 2;
      var x2 = packX + (eIdx + 1) * stepX - 2;
      var by = y + 8;
      var bCol = cb.color || '#ef5350';
      ctx.strokeStyle = bCol;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x1, by + 6);
      ctx.lineTo(x1, by);
      ctx.lineTo(x2, by);
      ctx.lineTo(x2, by + 6);
      ctx.stroke();
      if (cb.label) {
        ctx.fillStyle = bCol;
        ctx.font = '600 11px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(cb.label, (x1 + x2) * 0.5, by - 2);
      }
    }

    ctx.restore();
    return { minP: minP, maxP: maxP, stepX: stepX, priceToY: priceToY, idxToX: idxToX };
  }

  function genBrownianCandles(n, opts) {
    var count = Math.max(1, Math.round(n || 20));
    var o = opts || {};
    var startPrice = (typeof o.start === 'number' && o.start > 0) ? o.start : 3.0;
    var vol = (typeof o.vol === 'number' && o.vol > 0) ? o.vol : 0.015;
    var seed = (typeof o.seed === 'number') ? (o.seed >>> 0) : 20260401;

    function mulberry32() {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    function randn() {
      var u1 = Math.max(1e-9, mulberry32());
      var u2 = mulberry32();
      return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    }

    var shockMap = {};
    var shockCount = 0;
    if (Array.isArray(o.shocks)) {
      for (var s = 0; s < o.shocks.length; s++) {
        var sk = o.shocks[s];
        if (sk && typeof sk.idx === 'number' && sk.idx >= 0 && sk.idx < count) {
          shockMap[sk.idx] = Math.log(Math.max(0.05, 1 + (sk.ret || 0)));
          shockCount++;
        }
      }
    }

    var rets = [];
    var sumLog = 0;
    for (var i = 0; i < count; i++) {
      var r = (shockMap[i] !== undefined) ? shockMap[i] : (randn() * vol - 0.5 * vol * vol);
      rets.push(r);
      sumLog += r;
    }

    var hasEnd = (typeof o.end === 'number' && o.end > 0) || (typeof o.targetRet === 'number');
    var endPrice = typeof o.end === 'number' && o.end > 0
      ? o.end
      : (typeof o.targetRet === 'number' ? startPrice * Math.max(0.05, 1 + o.targetRet) : null);

    if (hasEnd && endPrice !== null) {
      var targetLog = Math.log(endPrice / startPrice);
      var freeDays = count - shockCount;
      if (freeDays > 0) {
        var driftAdj = (targetLog - sumLog) / freeDays;
        for (i = 0; i < count; i++) {
          if (shockMap[i] === undefined) rets[i] += driftAdj;
        }
      }
    }

    var out = [];
    var prevClose = startPrice;
    for (i = 0; i < count; i++) {
      var gap = randn() * vol * 0.15;
      var openP = prevClose * Math.exp(gap);
      var closeP = (i === count - 1 && hasEnd && endPrice !== null)
        ? endPrice
        : prevClose * Math.exp(rets[i]);
      var hiEx = Math.abs(randn()) * vol * 0.55 + vol * 0.12;
      var loEx = Math.abs(randn()) * vol * 0.55 + vol * 0.12;
      var hiP = Math.max(openP, closeP) * Math.exp(hiEx);
      var loP = Math.min(openP, closeP) * Math.exp(-loEx);
      out.push({ o: openP, h: hiP, l: loP, c: closeP });
      prevClose = closeP;
    }
    return out;
  }

  function drawPhysicalRuler(ctx, x, yTop, yBot, tickCount, opts) {
    if (!ctx) return;
    var o = opts || {};
    var color = o.color || '#f7b731';
    var ticks = (typeof tickCount === 'number' && tickCount >= 1) ? Math.round(tickCount) : 5;
    var dir = o.side === 'left' ? -1 : 1;
    var jawW = o.jawWidth || 10;
    var tickW = o.tickWidth || 6;

    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = o.lineWidth || 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Vertical spine + top/bottom caliper jaws
    ctx.beginPath();
    ctx.moveTo(x + dir * jawW, yTop);
    ctx.lineTo(x, yTop);
    ctx.lineTo(x, yBot);
    ctx.lineTo(x + dir * jawW, yBot);
    ctx.stroke();

    // Graduated ticks
    var span = yBot - yTop;
    for (var i = 1; i < ticks; i++) {
      var ty = yTop + (span * i) / ticks;
      var tw = (i % 2 === 0) ? tickW : tickW * 0.65;
      ctx.beginPath();
      ctx.moveTo(x, ty);
      ctx.lineTo(x + dir * tw, ty);
      ctx.stroke();
    }

    // Optional padlock badge
    if (o.locked) {
      var lx = x + dir * (jawW + 8);
      var ly = (yTop + yBot) * 0.5;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(lx, ly, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Padlock shackle + body
      ctx.beginPath();
      ctx.arc(lx, ly - 2, 2.8, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillRect(lx - 4, ly - 1, 8, 6);
    }

    if (o.label) {
      var labelX = x + dir * (jawW + (o.locked ? 22 : 6));
      var labelY = (yTop + yBot) * 0.5;
      if (/[\\$^_{}]/.test(o.label)) {
        drawMath(ctx, o.label, labelX, labelY, {
          size: o.labelSize || 12,
          color: color,
          align: dir > 0 ? 'left' : 'right',
          baseline: 'middle'
        });
      } else {
        ctx.font = '600 ' + (o.labelSize || 12) + 'px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = dir > 0 ? 'left' : 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(o.label, labelX, labelY);
      }
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Cinematic Impact FX Engine: applyImpactShake, drawImpactFlash, drawVignettePulse
  // ---------------------------------------------------------------------------
  function hexToRgba(hex, alpha) {
    var a = Math.max(0, Math.min(1, typeof alpha === 'number' && isFinite(alpha) ? alpha : 1));
    if (typeof hex !== 'string') return 'rgba(239,68,68,' + a.toFixed(3) + ')';
    var h = hex.trim();
    if (h[0] === '#') h = h.slice(1);
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    if (h.length === 6) {
      var r = parseInt(h.slice(0, 2), 16);
      var g = parseInt(h.slice(2, 4), 16);
      var b = parseInt(h.slice(4, 6), 16);
      if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
        return 'rgba(' + r + ',' + g + ',' + b + ',' + a.toFixed(3) + ')';
      }
    }
    return 'rgba(239,68,68,' + a.toFixed(3) + ')';
  }

  function applyImpactShake(ctx, impulse, timeSec, opts) {
    var imp = Math.max(0, Math.min(1, typeof impulse === 'number' && isFinite(impulse) ? impulse : 0));
    var effImp = imp < 0.45 ? 0 : (imp - 0.45) / 0.55;
    var t = (typeof timeSec === 'number' && isFinite(timeSec)) ? timeSec : 0;
    var o = opts || {};
    var baseAmp = (typeof o.maxAmp === 'number' && isFinite(o.maxAmp)) ? Math.min(o.maxAmp, 4.5) : 4.5;
    var maxAmp = baseAmp * 0.40;
    var freq = (typeof o.freq === 'number' && isFinite(o.freq)) ? o.freq : 42;

    var dx = effImp * maxAmp * (0.70 * Math.sin(t * freq) + 0.30 * Math.cos(t * freq * 1.73 + 0.7));
    var dy = effImp * maxAmp * (0.65 * Math.cos(t * freq * 1.19 + 0.4) + 0.35 * Math.sin(t * freq * 2.11));

    if (ctx) {
      ctx.save();
      ctx.translate(dx, dy);
    }

    return {
      dx: dx,
      dy: dy,
      restore: function (c) {
        var target = c || ctx;
        if (target) target.restore();
      }
    };
  }

  function drawImpactFlash(ctx, x, y, radius, progress, opts) {
    var p = Math.max(0, Math.min(1, typeof progress === 'number' && isFinite(progress) ? progress : 0));
    if (!ctx || p <= 0 || p >= 1) return;
    var o = opts || {};
    var color = o.color || '#ef4444';
    var sparks = (typeof o.sparks === 'number' && o.sparks >= 0) ? Math.round(o.sparks) : 8;
    var rBase = Math.max(4, (typeof radius === 'number' && isFinite(radius)) ? radius : 36);

    var env = p < 0.15 ? (p / 0.15) : Math.pow(Math.max(0, 1 - (p - 0.15) / 0.85), 1.6);
    var easeOut = 1 - Math.pow(1 - p, 3);

    ctx.save();

    // Radial flash bloom
    var bloomR = rBase * (0.4 + 0.8 * p);
    var grad = ctx.createRadialGradient(x, y, 0, x, y, bloomR);
    grad.addColorStop(0, hexToRgba(color, 0.55 * env));
    grad.addColorStop(0.45, hexToRgba(color, 0.20 * env));
    grad.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, bloomR, 0, Math.PI * 2);
    ctx.fill();

    // Shockwave rings
    var r1 = rBase * (0.25 + 0.95 * easeOut);
    ctx.strokeStyle = hexToRgba(color, 0.72 * env);
    ctx.lineWidth = Math.max(0.8, 2.0 * (1 - 0.5 * p));
    ctx.beginPath();
    ctx.arc(x, y, r1, 0, Math.PI * 2);
    ctx.stroke();

    var p2 = Math.min(1, p * 1.25);
    var easeOut2 = 1 - Math.pow(1 - p2, 3);
    var r2 = rBase * (0.15 + 0.65 * easeOut2);
    ctx.strokeStyle = hexToRgba(color, 0.42 * env);
    ctx.lineWidth = Math.max(0.6, 1.4 * (1 - 0.5 * p2));
    ctx.beginPath();
    ctx.arc(x, y, r2, 0, Math.PI * 2);
    ctx.stroke();

    // Deterministic radial spark streaks
    if (sparks > 0) {
      ctx.strokeStyle = hexToRgba(color, 0.85 * env);
      ctx.lineWidth = Math.max(1, 1.6 * (1 - 0.4 * p));
      ctx.lineCap = 'round';
      for (var i = 0; i < sparks; i++) {
        var ang = (i / sparks) * Math.PI * 2 + 0.37 + 0.14 * Math.sin(i * 2.3);
        var innerR = rBase * (0.20 + 0.55 * p);
        var outerR = innerR + rBase * (0.22 + 0.18 * (1 - p)) * env;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(ang) * innerR, y + Math.sin(ang) * innerR);
        ctx.lineTo(x + Math.cos(ang) * outerR, y + Math.sin(ang) * outerR);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawVignettePulse(ctx, w, h, intensity, color) {
    var inten = Math.max(0, Math.min(1, typeof intensity === 'number' && isFinite(intensity) ? intensity : 0));
    if (!ctx || inten <= 0.001 || w <= 0 || h <= 0) return;
    var col = color || '#ef4444';
    var maxAlpha = Math.min(0.22, 0.22 * inten);
    var cx = w * 0.5;
    var cy = h * 0.5;
    var r0 = Math.min(w, h) * 0.35;
    var r1 = Math.sqrt(cx * cx + cy * cy);

    ctx.save();
    var grad = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
    grad.addColorStop(0, hexToRgba(col, 0));
    grad.addColorStop(0.65, hexToRgba(col, maxAlpha * 0.35));
    grad.addColorStop(1, hexToRgba(col, maxAlpha));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Export onto window (or global root)
  root.CINEMA_PACE = 0.48;
  root.SCENE_PACING_MAP = SCENE_PACING_MAP;
  root.estimateSpeakSec = estimateSpeakSec;
  root.applyCamera = applyCamera;
  root.applyTrackCamera = applyTrackCamera;
  root.createCamera = createCamera;
  root.Camera2D = createCamera;
  root.createStudioStage = createStudioStage;
  root.tweenTransform = tweenTransform;
  root.drawTVCandles = drawTVCandles;
  root.genBrownianCandles = genBrownianCandles;
  root.drawPhysicalRuler = drawPhysicalRuler;
  root.applyImpactShake = applyImpactShake;
  root.drawImpactFlash = drawImpactFlash;
  root.drawVignettePulse = drawVignettePulse;
  root.drawMath = drawMath;
  root.measureMath = measureMath;
  root.setCinemaSubtitle = setCinemaSubtitle;
  root.attachCinemaSubAndProgress = attachCinemaSubAndProgress;
  root.waitForMathFonts = waitForMathFonts;
})(typeof window !== 'undefined' ? window : globalThis);
