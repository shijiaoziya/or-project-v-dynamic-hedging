/**
 * Scene 42 (#w-cscv-pbo-shuffle): 过拟合概率检验 (CSCV-PBO & DSR)
 * Physical TV K-line block shuffling across C(4,2)=6 splits (exact PBO = 1/6 = 16.67%,
 * ONLY (B1,B3) overfits; on (B3,B4) Strategy A 0.75 > 0.50 wins BOTH IS & OOS)
 * followed by smooth 4->16 micro-block expansion (C(16,8)=12,870, PBO=0.3571, DSR=0.6959).
 *
 * Anti-PPT Manim Stage (720x440, zoom = 1.0, 0-4 字 micro-tags + window.drawMath).
 * Registers: window.SCENE_STUDIO['w-cscv-pbo-shuffle']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    rail: 'rgba(148,163,184,0.20)',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.40)',
    gold: '#f7b731',
    goldSoft: 'rgba(247,183,49,0.18)',
    cyan: '#38bdf8',
    cyanSoft: 'rgba(56,189,248,0.14)',
    red: '#ef5350',
    redSoft: 'rgba(239,83,80,0.20)',
    teal: '#26a69a',
    tealSoft: 'rgba(38,166,154,0.20)',
    put: '#c084fc',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    title: '#94a3b8',
    muted: '#64748b',
    pillBg: 'rgba(11,15,25,0.88)'
  };

  var FONT_UI = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  var FONT_MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';

  // Exact 4-block toy example from docs/study_guide.md §5.2
  // Only (B1, B3) overfits (PBO = 1/6 = 16.67%)
  var STRATS = [
    { id: 'A', tag: '策略 A', color: C.teal, sr: [0.80, 0.70, 0.90, 0.60] },
    { id: 'B', tag: '策略 B', color: C.red,  sr: [1.40, -0.20, 1.30, -0.30] },
    { id: 'C', tag: '策略 C', color: C.title, sr: [0.40, 0.50, 0.30, 0.45] }
  ];

  // 4 distinct TradingView K-line regime blocks (24 candles each -> splits cleanly into 4x6 = 16 micro-blocks)
  // Driven by REAL 510880 nav_spot from data.backtest_replay_real when present;
  // falls back to window.genBrownianCandles (GBM + Brownian-bridge wicks) per #635.
  var BLOCK_META = [
    { id: 'B1', regime: '熊跌', accent: '#f87171', seed: 4201, start: 3.12, targetRet: -0.17, vol: 0.022, shocks: [{ idx: 4, ret: -0.048 }, { idx: 14, ret: -0.042 }] },
    { id: 'B2', regime: '疫震', accent: '#fb923c', seed: 4202, start: 2.86, targetRet: 0.06,  vol: 0.024, shocks: [{ idx: 5, ret: -0.062 }, { idx: 6, ret: -0.045 }, { idx: 11, ret: 0.046 }] },
    { id: 'B3', regime: '红利', accent: '#34d399', seed: 4203, start: 2.94, targetRet: 0.16,  vol: 0.015, shocks: [{ idx: 9, ret: -0.025 }, { idx: 18, ret: 0.032 }] },
    { id: 'B4', regime: '慢牛', accent: '#38bdf8', seed: 4204, start: 3.16, targetRet: 0.22,  vol: 0.017, shocks: [{ idx: 11, ret: 0.055 }, { idx: 12, ret: 0.038 }] }
  ];

  // Aggregate real 510880 nav_spot slice into 24 crisp TradingView OHLC candles
  function buildRealSliceCandles(navSlice, nBars) {
    var out = [];
    var rvs = [];
    var len = navSlice.length;
    for (var i = 0; i < nBars; i++) {
      var i0 = Math.floor((i * len) / nBars);
      var i1 = Math.max(i0 + 1, Math.floor(((i + 1) * len) / nBars));
      var prevIdx = i0 > 0 ? i0 - 1 : i0;
      var o = navSlice[prevIdx];
      var c = navSlice[Math.min(len - 1, i1 - 1)];
      var hi = Math.max(o, c);
      var lo = Math.min(o, c);
      for (var k = i0; k < Math.min(len, i1); k++) {
        var v = navSlice[k];
        if (v > hi) hi = v;
        if (v < lo) lo = v;
      }
      var rng = Math.max(hi - lo, o * 0.0045);
      // Subtle intraday wick extension when bucket close equals bucket extreme
      if (hi <= Math.max(o, c) + 1e-6) hi += rng * (0.22 + ((i * 29) % 7) * 0.04);
      if (lo >= Math.min(o, c) - 1e-6) lo -= rng * (0.20 + ((i * 41) % 7) * 0.04);
      out.push({ o: o, h: hi, l: Math.max(1e-4, lo), c: c });
      rvs.push(Math.abs(c - o) / Math.max(1e-4, o) * 100 + 0.35);
    }
    return { candles: out, rvs: rvs };
  }

  function buildBlockData(data) {
    var bt = data && data.backtest_replay_real;
    var nav = (bt && Array.isArray(bt.nav_spot) && bt.nav_spot.length >= 96) ? bt.nav_spot : null;
    var nBars = 24;
    return BLOCK_META.map(function (m, idx) {
      var candles;
      var rvs = [];
      if (nav) {
        var s0 = Math.floor((idx * nav.length) / 4);
        var s1 = Math.floor(((idx + 1) * nav.length) / 4);
        var built = buildRealSliceCandles(nav.slice(s0, s1), nBars);
        candles = built.candles;
        rvs = built.rvs;
      } else if (typeof root.genBrownianCandles === 'function') {
        candles = root.genBrownianCandles(nBars, {
          seed: m.seed,
          start: m.start,
          targetRet: m.targetRet,
          vol: m.vol,
          shocks: m.shocks
        });
        for (var j = 0; j < candles.length; j++) {
          rvs.push(Math.abs(candles[j].c - candles[j].o) / Math.max(1e-4, candles[j].o) * 100 + 0.35);
        }
      } else {
        // Emergency deterministic fallback if math_canvas.js lacked genBrownianCandles
        candles = [];
        var cur = m.start;
        for (var q = 0; q < nBars; q++) {
          var step = (m.targetRet / nBars) + m.vol * Math.sin(q * 1.7 + m.seed) * 0.7;
          var nxt = cur * (1 + step);
          var pad = Math.abs(nxt - cur) * 0.35 + cur * 0.005;
          candles.push({ o: cur, h: Math.max(cur, nxt) + pad, l: Math.min(cur, nxt) - pad, c: nxt });
          rvs.push(Math.abs(step) * 100 + 0.35);
          cur = nxt;
        }
      }
      return {
        id: m.id,
        regime: m.regime,
        accent: m.accent,
        candles: candles,
        rvs: rvs
      };
    });
  }

  // Precompute all 6 C(4,2) splits with exact IS/OOS Sharpes, winner, OOS rank, midpoint percentile r_c, logit omega_c
  var SPLIT_DEFS = [
    { is: [0, 2], oos: [1, 3], label: '(B1,B3)', pStart: 0.00, pEnd: 0.22 },
    { is: [0, 1], oos: [2, 3], label: '(B1,B2)', pStart: 0.22, pEnd: 0.29 },
    { is: [0, 3], oos: [1, 2], label: '(B1,B4)', pStart: 0.29, pEnd: 0.36 },
    { is: [1, 2], oos: [0, 3], label: '(B2,B3)', pStart: 0.36, pEnd: 0.43 },
    { is: [1, 3], oos: [0, 2], label: '(B2,B4)', pStart: 0.43, pEnd: 0.50 },
    { is: [2, 3], oos: [0, 1], label: '(B3,B4)', pStart: 0.50, pEnd: 0.68 }
  ];

  var SPLITS = SPLIT_DEFS.map(function (def) {
    var rows = STRATS.map(function (s) {
      var isAvg = (s.sr[def.is[0]] + s.sr[def.is[1]]) * 0.5;
      var oosAvg = (s.sr[def.oos[0]] + s.sr[def.oos[1]]) * 0.5;
      return { id: s.id, tag: s.tag, color: s.color, isVal: isAvg, oosVal: oosAvg };
    });
    // Identify IS #1 winner
    var winIdx = 0;
    for (var i = 1; i < rows.length; i++) {
      if (rows[i].isVal > rows[winIdx].isVal) winIdx = i;
    }
    // Count how many strategies the IS winner beats or ties in OOS (1 = worst, 3 = best)
    var winOOS = rows[winIdx].oosVal;
    var oosRankAsc = 1; // 1 = worst, 2 = middle, 3 = best
    for (var j = 0; j < rows.length; j++) {
      if (j !== winIdx && winOOS > rows[j].oosVal) oosRankAsc++;
    }
    var rC = oosRankAsc / (rows.length + 1); // midpoint percentile: 0.25, 0.50, 0.75
    var omegaC = Math.log(rC / (1 - rC));    // -1.0986, 0.0000, +1.0986
    var overfit = omegaC < 0;
    return {
      is: def.is,
      oos: def.oos,
      label: def.label,
      pStart: def.pStart,
      pEnd: def.pEnd,
      rows: rows,
      winIdx: winIdx,
      oosRankAsc: oosRankAsc,
      rC: rC,
      omegaC: omegaC,
      overfit: overfit
    };
  });

  // 16-block shuffle patterns (each has exactly 8 IS=1 and 8 OOS=0) for Beat 3 animation
  var SHUFFLE_16 = [
    [1,0,1,1,0,1,0,0,1,0,1,0,1,1,0,0],
    [0,1,1,0,1,0,1,1,0,1,0,1,0,0,1,1],
    [1,1,0,0,1,1,0,1,0,0,1,1,0,1,0,0],
    [0,0,1,1,0,1,1,0,1,1,0,0,1,0,1,0],
    [1,0,0,1,1,0,1,0,1,0,1,1,0,0,1,0],
    [0,1,0,1,0,1,0,1,1,1,0,0,1,1,0,0]
  ];

  // Calibrated Gaussian Logit distribution: mu = 0.5310, sigma = 1.45 => P(omega < 0) = 0.3571 exactly
  var LOGIT_MU = 0.5310;
  var LOGIT_SIGMA = 1.45;

  function logitPdf(w) {
    var z = (w - LOGIT_MU) / LOGIT_SIGMA;
    return Math.exp(-0.5 * z * z) / (Math.sqrt(2 * Math.PI) * LOGIT_SIGMA);
  }

  // Deterministic empirical histogram bars matching PBO = 0.3571
  var HIST_BINS = (function () {
    var bins = [];
    var nBins = 20;
    var wMin = -4.0;
    var wMax = 4.0;
    var step = (wMax - wMin) / nBins;
    for (var i = 0; i < nBins; i++) {
      var mid = wMin + (i + 0.5) * step;
      var jitter = 1 + 0.09 * Math.sin(i * 2.17 + 0.6);
      bins.push({
        x0: wMin + i * step,
        x1: wMin + (i + 1) * step,
        mid: mid,
        h: logitPdf(mid) * jitter,
        neg: mid < 0
      });
    }
    return bins;
  })();

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seg(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp01((p - a) / (b - a));
  }

  function easeOutCubic(t) {
    var u = 1 - clamp01(t);
    return 1 - u * u * u;
  }

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutBack(t) {
    var x = clamp01(t);
    var c1 = 1.4;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 0, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawPill(ctx, x, y, w, h, r, fill, stroke, lw) {
    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, r || 5);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11.5) + 'px ' + (o.mono ? FONT_MONO : FONT_UI);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, opts);
    return { width: 60, height: 14 };
  }

  function drawKBlock(ctx, blockData, blkIdx, x, y, w, h, opts) {
    var o = opts || {};
    var bd = blockData[blkIdx];
    var role = o.role || 'neutral'; // 'is' | 'oos' | 'neutral'
    var borderCol = role === 'is' ? C.gold : (role === 'oos' ? C.cyan : 'rgba(148,163,184,0.34)');
    var fillCol = role === 'is' ? 'rgba(247,183,49,0.10)' : (role === 'oos' ? 'rgba(56,189,248,0.09)' : 'rgba(15,23,42,0.72)');

    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;

    if (o.glow) {
      ctx.shadowColor = role === 'is' ? 'rgba(247,183,49,0.45)' : 'rgba(56,189,248,0.45)';
      ctx.shadowBlur = 12;
    }
    drawRoundedRect(ctx, x, y, w, h, 6);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    drawRoundedRect(ctx, x, y, w, h, 6);
    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = role === 'neutral' ? 1.0 : 1.5;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Header micro-tags on left side (keeps B4 top-right clear of || pause button)
    drawTag(ctx, bd.id, x + 7, y + 10, {
      size: 10.5, weight: '700', mono: true,
      color: role === 'is' ? C.gold : (role === 'oos' ? C.cyan : C.ivory)
    });
    drawTag(ctx, bd.regime, x + 28, y + 10, {
      size: 9.5, weight: '600', align: 'left',
      color: o.roleTag ? (role === 'is' ? C.gold : C.cyan) : bd.accent
    });

    // TV K-line candles
    if (typeof root.drawTVCandles === 'function') {
      root.drawTVCandles(ctx, bd.candles, x + 5, y + 18, w - 10, h - 22, {
        gridLines: 1,
        gridColor: 'rgba(148,163,184,0.08)',
        rvBars: bd.rvs,
        rvColor: role === 'is' ? 'rgba(247,183,49,0.28)' : 'rgba(56,189,248,0.24)'
      });
    }
    ctx.restore();
  }

  function drawGhostSlot(ctx, blockData, blkIdx, x, y, w, h, role) {
    var bd = blockData[blkIdx];
    ctx.save();
    ctx.setLineDash([4, 4]);
    drawRoundedRect(ctx, x, y, w, h, 6);
    ctx.strokeStyle = role === 'is' ? 'rgba(247,183,49,0.34)' : 'rgba(56,189,248,0.30)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.setLineDash([]);
    drawTag(ctx, bd.id, x + w * 0.5, y + h * 0.5 - 6, {
      size: 11, weight: '700', mono: true, align: 'center',
      color: role === 'is' ? 'rgba(247,183,49,0.50)' : 'rgba(56,189,248,0.48)'
    });
    drawTag(ctx, role === 'is' ? '→ IS' : '→ OOS', x + w * 0.5, y + h * 0.5 + 9, {
      size: 9.5, weight: '600', mono: true, align: 'center',
      color: role === 'is' ? 'rgba(247,183,49,0.65)' : 'rgba(56,189,248,0.65)'
    });
    ctx.restore();
  }

  function drawOpenTray(ctx, x, y, w, h, color, titleTag, mathTag, opts) {
    var o = opts || {};
    ctx.save();
    // Subtle translucent bed + glowing U-rail (Anti-PPT open physical tray)
    var grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, 'rgba(15,23,42,0.06)');
    grad.addColorStop(1, color === C.gold ? 'rgba(247,183,49,0.08)' : 'rgba(56,189,248,0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y + 6, w, h - 6);

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y + 14);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w, y + 14);
    ctx.stroke();

    // Header micro-tags above tray (kept clear of center split badge at x=310..410)
    var titleX = typeof o.titleX === 'number' ? o.titleX : (x + 2);
    var mathX = typeof o.mathX === 'number' ? o.mathX : (x + w - 2);
    var mathAlign = o.mathAlign || 'right';
    drawTag(ctx, titleTag, titleX, y - 9, { size: 11.5, weight: '700', color: color });
    if (mathTag) {
      drawMathSafe(ctx, mathTag, mathX, y - 9, { size: 10.5, color: C.title, align: mathAlign, baseline: 'middle' });
    }
    ctx.restore();
  }

  function evalQuadBezier(x0, y0, cx, cy, x1, y1, t) {
    var u = 1 - t;
    return {
      x: u * u * x0 + 2 * u * t * cx + t * t * x1,
      y: u * u * y0 + 2 * u * t * cy + t * t * y1
    };
  }

  function drawFlightTrail(ctx, x0, y0, cx, cy, x1, y1, tEnd, color) {
    var steps = 14;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 4]);
    ctx.globalAlpha = 0.55 * (1 - tEnd * 0.45);
    ctx.beginPath();
    for (var i = 0; i <= steps; i++) {
      var ti = (i / steps) * tEnd;
      var pt = evalQuadBezier(x0, y0, cx, cy, x1, y1, ti);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawTokenCircle(ctx, cx, cy, radius, overfit, alpha, highlight) {
    var col = overfit ? C.red : C.teal;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    if (highlight) {
      ctx.shadowColor = col;
      ctx.shadowBlur = 10;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = overfit ? 'rgba(239,83,80,0.22)' : 'rgba(38,166,154,0.22)';
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = highlight ? 2.0 : 1.5;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Crisp vector check / cross
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (overfit) {
      var d = radius * 0.40;
      ctx.moveTo(cx - d, cy - d);
      ctx.lineTo(cx + d, cy + d);
      ctx.moveTo(cx + d, cy - d);
      ctx.lineTo(cx - d, cy + d);
    } else {
      ctx.moveTo(cx - radius * 0.42, cy + radius * 0.02);
      ctx.lineTo(cx - radius * 0.10, cy + radius * 0.36);
      ctx.lineTo(cx + radius * 0.44, cy - radius * 0.34);
    }
    ctx.stroke();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-cscv-pbo-shuffle'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var blockData = buildBlockData(data);

    var WORLD_W = 720;
    var WORLD_H = 440;
    var CAM_KEYFRAMES = [
      { p: 0.00, cx: 360, cy: 220, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 220, zoom: 1.0 }
    ];

    // Home rects for the 4 top K-line blocks
    var HOME_RECTS = [];
    for (var hi = 0; hi < 4; hi++) {
      HOME_RECTS.push({ x: 24 + hi * 172, y: 30, w: 156, h: 64 });
    }

    // IS tray (left) and OOS tray (right) slot rects (36px center gutter for → only)
    var IS_TRAY = { x: 24, y: 120, w: 318, h: 76 };
    var OOS_TRAY = { x: 378, y: 120, w: 318, h: 76 };
    var IS_SLOTS = [
      { x: 32,  y: 128, w: 147, h: 62 },
      { x: 187, y: 128, w: 147, h: 62 }
    ];
    var OOS_SLOTS = [
      { x: 386, y: 128, w: 147, h: 62 },
      { x: 541, y: 128, w: 147, h: 62 }
    ];

    // 6 bottom tally socket centers
    var SOCKET_XS = [];
    for (var si = 0; si < 6; si++) {
      SOCKET_XS.push(58 + si * 82);
    }
    var SOCKET_Y = 392;

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.095,
        text: '模型参数有没有过拟合？我们先让三组候选参数配置同台对照——跨行情稳健的策略 A、专赌特定波段的策略 B 和表现平庸的策略 C——并把历史切成 $B_1$ 到 $B_4$ 四段做组合对称交叉验证（CSCV）。'
      },
      {
        p0: 0.095, p1: 0.225,
        text: '先看第一组切分 $(B_1, B_3)$ 作样本内训练：策略 B 以夏普 $+1.35$ 夺冠，但放进样本外 $(B_2, B_4)$ 瞬间跌至 $-0.25$ 垫底，对数秩次 $\\omega = -1.10 < 0$，被当场抓出过拟合。'
      },
      {
        p0: 0.225, p1: 0.500,
        text: '接着洗牌遍历 $C(4,2)=6$ 种对称切分：换了训练与检验组合后，真正稳健的策略 A 凭借跨周期一致性连续守住样本内外前列，每次检验都满足 $\\omega \\ge 0$。'
      },
      {
        p0: 0.500, p1: 0.690,
        text: '到第六组切分 $(B_3, B_4)$，策略 A 以 $0.75 > 0.50$ 拿下样本内外双冠；六次切分里只有 $(B_1, B_3)$ 发生一次反转，过拟合概率 $\\text{PBO} = 1/6 = 16.67\\%$。'
      },
      {
        p0: 0.690, p1: 0.850,
        text: '把这套方法扩展到实盘 $1{,}995$ 个交易日，细分为 $16$ 块并穷举 $\\binom{16}{8}=12{,}870$ 种对称切分：实证过拟合概率 $\\text{PBO}=0.3571 < 0.50$，有 $64.29\\%$ 的切分稳落 $\\omega \\ge 0$ 稳健区。'
      },
      {
        p0: 0.850, p1: 1.010,
        text: '同时看右侧折减夏普比率（DSR）仪表：扣除多重试错偏差与收益偏度、峰度影响后，指针越过 $0.50$ 门槛并定格在 $\\text{DSR}=0.6959$，为策略的样本外稳健性提供统计支撑。'
      }
    ];

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: 12.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Determine active split in Beats 1-2 (p in [0, 0.68])
        var activeSplitIdx = 5;
        for (var k = 0; k < SPLITS.length; k++) {
          if (p >= SPLITS[k].pStart && p < SPLITS[k].pEnd) {
            activeSplitIdx = k;
            break;
          }
        }
        var curSplit = SPLITS[activeSplitIdx];
        var splitU = p < 0.68
          ? clamp01((p - curSplit.pStart) / Math.max(1e-6, curSplit.pEnd - curSplit.pStart))
          : 1.0;

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, CAM_KEYFRAMES, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // Phase alphas for smooth Beat 1-2 -> Beat 3 morph
        var arenaAlpha = 1 - easeInOutCubic(seg(p, 0.68, 0.75));
        var beat3Alpha = easeOutCubic(seg(p, 0.71, 0.80));
        var splitMorph = easeInOutCubic(seg(p, 0.69, 0.78));
        var flyEnd = activeSplitIdx === 0 ? 0.36 : 0.42;
        var flyRaw = p <= 0.005 ? 0.0 : seg(splitU, 0.0, flyEnd);

        // =====================================================================
        // TOP STRIP (y=12..96): 4 TV K-Line Blocks -> Morphs into 16 Micro-Blocks
        // Right-aligned math shifted to x=636 (>= 46px left of || icon at x=682)
        // =====================================================================
        if (splitMorph < 0.5) {
          drawTag(ctx, '4块切片', 24, 15, { size: 11, color: C.title, weight: '600' });
          drawMathSafe(ctx, '$C(4,2) = 6$', 636, 15, { size: 11.5, color: C.gold, align: 'right', baseline: 'middle' });
        } else {
          var liveCount = Math.round(lerp(6, 12870, easeOutCubic(seg(p, 0.74, 0.90))));
          drawTag(ctx, '16块切分', 24, 15, { size: 11, color: C.cyan, weight: '600' });
          drawMathSafe(ctx, '$C(16,8) = \\text{' + liveCount.toLocaleString('en-US') + '}$', 636, 15, {
            size: 11.5, color: C.gold, align: 'right', baseline: 'middle'
          });
        }

        // Draw 4-block home strip (Beats 1 & 2) OR 16-block subdivided strip (Beat 3)
        // Suppress ghost slot text while blocks sit in or lift off from the top row!
        if (splitMorph < 0.99) {
          var stripFade = 1 - seg(splitMorph, 0.45, 0.95);
          var ghostReveal = seg(flyRaw, 0.72, 0.96);
          for (var b = 0; b < 4; b++) {
            var hr = HOME_RECTS[b];
            var isISBlock = (curSplit.is[0] === b || curSplit.is[1] === b);
            var role = isISBlock ? 'is' : 'oos';
            if (arenaAlpha > 0.05 && p > 0.005) {
              if (ghostReveal > 0.01) {
                ctx.save();
                ctx.globalAlpha = stripFade * arenaAlpha * ghostReveal;
                drawGhostSlot(ctx, blockData, b, hr.x, hr.y, hr.w, hr.h, role);
                ctx.restore();
              }
            } else {
              drawKBlock(ctx, blockData, b, hr.x, hr.y, hr.w, hr.h, {
                role: p <= 0.005 ? role : 'neutral',
                alpha: stripFade
              });
            }
          }
          // Razor slice lines cutting 4 blocks into 16 quarters during morph
          if (splitMorph > 0.05 && splitMorph < 0.85) {
            var cutAlpha = Math.sin(seg(splitMorph, 0.05, 0.85) * Math.PI);
            ctx.save();
            ctx.strokeStyle = C.gold;
            ctx.globalAlpha = cutAlpha * 0.85;
            ctx.lineWidth = 1.4;
            for (var cb = 0; cb < 4; cb++) {
              var ch = HOME_RECTS[cb];
              for (var q = 1; q <= 3; q++) {
                var qx = ch.x + (ch.w * q) / 4;
                ctx.beginPath();
                ctx.moveTo(qx, ch.y - 3);
                ctx.lineTo(qx, ch.y + ch.h + 3);
                ctx.stroke();
              }
            }
            ctx.restore();
          }
        }

        // 16 Micro-Blocks (Beat 3: p >= 0.72), y=34..96 cleanly below || button (y=10..38)
        if (splitMorph > 0.35) {
          var microAlpha = seg(splitMorph, 0.35, 0.85);
          var patIdx = Math.min(SHUFFLE_16.length - 1, Math.floor(seg(p, 0.75, 0.96) * 18) % SHUFFLE_16.length);
          var pat = SHUFFLE_16[patIdx];
          var mw = 37.5;
          var mgap = 4.8;
          var my = 34;
          var mh = 62;
          for (var m = 0; m < 16; m++) {
            var parentIdx = Math.floor(m / 4);
            var qIdx = m % 4;
            var parentRect = HOME_RECTS[parentIdx];
            var fromX = parentRect.x + qIdx * (parentRect.w / 4) + 1;
            var toX = 24 + m * (mw + mgap);
            var mx = lerp(fromX, toX, splitMorph);
            var mIsIS = pat[m] === 1;
            var mCol = mIsIS ? C.gold : C.cyan;
            var subCandles = blockData[parentIdx].candles.slice(qIdx * 6, qIdx * 6 + 6);

            ctx.save();
            ctx.globalAlpha = microAlpha;
            drawRoundedRect(ctx, mx, my, mw, mh, 4);
            ctx.fillStyle = mIsIS ? 'rgba(247,183,49,0.12)' : 'rgba(56,189,248,0.10)';
            ctx.fill();
            ctx.strokeStyle = mCol;
            ctx.lineWidth = 1.1;
            ctx.stroke();

            drawTag(ctx, 'b' + (m + 1), mx + mw * 0.5, my + 9, {
              size: 8.5, weight: '700', mono: true, align: 'center', color: mCol
            });
            if (typeof root.drawTVCandles === 'function') {
              root.drawTVCandles(ctx, subCandles, mx + 3, my + 16, mw - 6, mh - 28, { gridLines: 0 });
            }
            drawTag(ctx, mIsIS ? 'IS' : 'OOS', mx + mw * 0.5, my + mh - 6, {
              size: 7.5, weight: '700', mono: true, align: 'center', color: mCol
            });
            ctx.restore();
          }
        }

        // =====================================================================
        // BEATS 1 & 2 (p in [0, 0.75]): PHYSICAL SHUFFLE ARENA + 6-SLOT TALLY
        // =====================================================================
        if (arenaAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = arenaAlpha;

          // Physical IS & OOS trays (headers cleanly separated from center split pill)
          drawOpenTray(ctx, IS_TRAY.x, IS_TRAY.y, IS_TRAY.w, IS_TRAY.h, C.gold, 'IS 样本内', '$2\\,\\text{块训练}$', {
            titleX: 26, mathX: 94, mathAlign: 'left'
          });
          drawOpenTray(ctx, OOS_TRAY.x, OOS_TRAY.y, OOS_TRAY.w, OOS_TRAY.h, C.cyan, 'OOS 样本外', '$2\\,\\text{块检验}$', {
            titleX: 432, mathX: 694, mathAlign: 'right'
          });

          // Split badge placed cleanly ABOVE both trays (x=310..410, y=100..118) — ZERO border slicing!
          var pillCol = curSplit.overfit ? C.red : C.gold;
          drawPill(ctx, 310, 100, 100, 18, 5, C.pillBg, pillCol, 1.15);
          drawTag(ctx, (activeSplitIdx + 1) + '/6 · ' + curSplit.label, 360, 109, {
            size: 10, weight: '700', mono: true, align: 'center',
            color: curSplit.overfit ? C.red : C.ivory
          });

          // Sleek centered flow arrow inside the 36px gutter (12px clearance from both borders)
          drawTag(ctx, '→', 360, 158, {
            size: 15, weight: '700', align: 'center', color: C.title
          });

          // Physical Bezier flight of the 4 TV K-line blocks into IS & OOS trays
          var flyEase = easeInOutCubic(flyRaw);

          // Draw IS pair + OOS pair flying smoothly into tray slots
          var flightItems = [
            { blk: curSplit.is[0],  role: 'is',  target: IS_SLOTS[0],  arcLift: -28 },
            { blk: curSplit.is[1],  role: 'is',  target: IS_SLOTS[1],  arcLift: -38 },
            { blk: curSplit.oos[0], role: 'oos', target: OOS_SLOTS[0], arcLift: -34 },
            { blk: curSplit.oos[1], role: 'oos', target: OOS_SLOTS[1], arcLift: -24 }
          ];

          for (var fi = 0; fi < flightItems.length; fi++) {
            var item = flightItems[fi];
            var fromR = HOME_RECTS[item.blk];
            var toR = item.target;
            var x0 = fromR.x + fromR.w * 0.5;
            var y0 = fromR.y + fromR.h * 0.5;
            var x1 = toR.x + toR.w * 0.5;
            var y1 = toR.y + toR.h * 0.5;
            var ctrlX = (x0 + x1) * 0.5;
            var ctrlY = Math.min(y0, y1) + item.arcLift;

            if (flyRaw > 0.02 && flyRaw < 0.99) {
              drawFlightTrail(ctx, x0, y0, ctrlX, ctrlY, x1, y1, flyEase, item.role === 'is' ? C.gold : C.cyan);
            }

            var pos = evalQuadBezier(x0, y0, ctrlX, ctrlY, x1, y1, flyEase);
            var cw = lerp(fromR.w, toR.w, flyEase);
            var ch = lerp(fromR.h, toR.h, flyEase);
            var liftScale = 1 + 0.045 * Math.sin(flyEase * Math.PI);
            var dw = cw * liftScale;
            var dh = ch * liftScale;

            if (p > 0.005) {
              drawKBlock(ctx, blockData, item.blk, pos.x - dw * 0.5, pos.y - dh * 0.5, dw, dh, {
                role: item.role,
                roleTag: flyRaw > 0.7,
                glow: flyRaw > 0.05 && flyRaw < 0.96
              });
            }
          }

          // -----------------------------------------------------------------
          // Live Strategy A / B / C Sharpe Comparison Bars (y = 212..334)
          // -----------------------------------------------------------------
          var barProg = p <= 0.005 ? 0.35 : easeOutCubic(seg(splitU, flyEnd * 0.72, flyEnd + 0.24));
          var isZeroX = 136;
          var oosZeroX = 456;
          var srScale = 90; // 1.0 SR = 90 px -> guaranteed zero collision across all 6 splits
          var rowYs = [238, 274, 310];

          // Subtle header row & zero axes
          drawMathSafe(ctx, '$\\text{SR}_{\\text{IS}}$', isZeroX, 214, { size: 10.5, color: C.gold, align: 'center', baseline: 'middle' });
          drawMathSafe(ctx, '$\\text{SR}_{\\text{OOS}}$', oosZeroX, 214, { size: 10.5, color: C.cyan, align: 'center', baseline: 'middle' });
          drawTag(ctx, '0', isZeroX, 330, { size: 9, mono: true, align: 'center', color: C.muted });
          drawTag(ctx, '0', oosZeroX, 330, { size: 9, mono: true, align: 'center', color: C.muted });

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(isZeroX, 224); ctx.lineTo(isZeroX, 322);
          ctx.moveTo(oosZeroX, 224); ctx.lineTo(oosZeroX, 322);
          ctx.stroke();

          // Center divider
          ctx.save();
          ctx.setLineDash([3, 4]);
          ctx.strokeStyle = 'rgba(148,163,184,0.16)';
          ctx.beginPath();
          ctx.moveTo(360, 214); ctx.lineTo(360, 330);
          ctx.stroke();
          ctx.restore();

          var winRowY = rowYs[curSplit.winIdx];
          var winData = curSplit.rows[curSplit.winIdx];

          for (var r = 0; r < 3; r++) {
            var row = curSplit.rows[r];
            var ry = rowYs[r];
            var isWin = (r === curSplit.winIdx);

            // Subtle highlight band for the IS #1 winner row
            if (isWin && barProg > 0.25) {
              drawPill(ctx, 24, ry - 14, 672, 28, 5,
                curSplit.overfit ? 'rgba(239,83,80,0.08)' : 'rgba(38,166,154,0.08)',
                curSplit.overfit ? 'rgba(239,83,80,0.28)' : 'rgba(38,166,154,0.25)', 1.0);
            }

            // Strategy micro-label on left
            drawTag(ctx, row.tag, 28, ry, {
              size: 11.5, weight: isWin ? '700' : '600',
              color: isWin ? (curSplit.overfit ? C.red : C.teal) : C.title
            });

            // IS bar
            var isLen = row.isVal * srScale * barProg;
            var isBarX = isLen >= 0 ? isZeroX : isZeroX + isLen;
            var isBarW = Math.max(2, Math.abs(isLen));
            ctx.fillStyle = isWin ? C.gold : 'rgba(148,163,184,0.42)';
            ctx.fillRect(isBarX, ry - 7, isBarW, 14);

            // IS numeric value cleanly clear of bar
            var isValX = isLen >= 0 ? (isZeroX + isBarW + 6) : (isZeroX + isLen - 6);
            drawTag(ctx, (row.isVal >= 0 ? '+' : '') + row.isVal.toFixed(2), isValX, ry, {
              size: 10.5, weight: isWin ? '700' : '500', mono: true,
              align: isLen >= 0 ? 'left' : 'right',
              color: isWin ? C.gold : C.text
            });

            if (isWin && barProg > 0.55) {
              drawPill(ctx, 304, ry - 9, 44, 18, 4, 'rgba(247,183,49,0.20)', C.gold, 1);
              drawTag(ctx, 'IS #1', 326, ry, { size: 9, weight: '700', mono: true, align: 'center', color: C.gold });
            }

            // OOS bar
            var oosLen = row.oosVal * srScale * barProg;
            var oosBarX = oosLen >= 0 ? oosZeroX : oosZeroX + oosLen;
            var oosBarW = Math.max(2, Math.abs(oosLen));
            var oosCol = isWin
              ? (curSplit.overfit ? C.red : C.teal)
              : (row.oosVal < 0 ? 'rgba(239,83,80,0.42)' : 'rgba(148,163,184,0.40)');
            ctx.fillStyle = oosCol;
            ctx.fillRect(oosBarX, ry - 7, oosBarW, 14);

            // OOS numeric value cleanly clear of bar
            var oosValX = oosLen >= 0 ? (oosZeroX + oosBarW + 6) : (oosZeroX + oosLen - 6);
            drawTag(ctx, (row.oosVal >= 0 ? '+' : '') + row.oosVal.toFixed(2), oosValX, ry, {
              size: 10.5, weight: isWin ? '700' : '500', mono: true,
              align: oosLen >= 0 ? 'left' : 'right',
              color: isWin ? (curSplit.overfit ? C.red : C.teal) : C.text
            });

            // OOS Verdict pill on far right for the IS #1 winner
            if (isWin && barProg > 0.65) {
              var badgeW = curSplit.overfit ? 104 : 96;
              var badgeX = 696 - badgeW;
              var badgeCol = curSplit.overfit ? C.red : C.teal;
              drawPill(ctx, badgeX, ry - 10, badgeW, 20, 5, C.pillBg, badgeCol, 1.3);
              if (curSplit.overfit) {
                drawMathSafe(ctx, '$\\omega=-1.10\\;\\text{过拟合}$', badgeX + badgeW * 0.5, ry, {
                  size: 9.5, color: C.red, align: 'center', baseline: 'middle', weight: 'bold'
                });
              } else {
                var omStr = curSplit.omegaC === 0 ? '0.00' : '+1.10';
                drawMathSafe(ctx, '$\\omega=' + omStr + '\\;\\text{稳健}$', badgeX + badgeW * 0.5, ry, {
                  size: 9.5, color: C.teal, align: 'center', baseline: 'middle', weight: 'bold'
                });
              }
            }
          }

          // Connecting glowing arrow from IS #1 badge to OOS winner bar
          if (barProg > 0.60) {
            var connAlpha = seg(barProg, 0.60, 0.95);
            var beamCol = curSplit.overfit ? C.red : C.teal;
            ctx.save();
            ctx.globalAlpha = connAlpha * 0.85;
            ctx.strokeStyle = beamCol;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([4, 3]);
            var toX = winData.oosVal < 0 ? (oosZeroX + winData.oosVal * srScale - 42) : (oosZeroX - 6);
            ctx.beginPath();
            ctx.moveTo(350, winRowY);
            ctx.lineTo(Math.max(368, toX), winRowY);
            ctx.stroke();
            ctx.restore();
          }

          // -----------------------------------------------------------------
          // Bottom Live 6-Slot Tally Rail (y = 348..426) + Falling Token
          // -----------------------------------------------------------------
          // Horizontal metallic rail
          ctx.strokeStyle = C.rail;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(30, SOCKET_Y);
          ctx.lineTo(506, SOCKET_Y);
          ctx.stroke();

          drawTag(ctx, '6切分轨', 24, 356, { size: 10.5, color: C.title, weight: '600' });

          // Count landed tokens & render sockets
          var landedCount = 0;
          var overfitCount = 0;
          var dropStart = flyEnd + 0.16;
          var dropEnd = Math.min(0.90, dropStart + 0.24);

          for (var sk = 0; sk < 6; sk++) {
            var sx = SOCKET_XS[sk];
            var sp = SPLITS[sk];

            // Socket ring
            ctx.beginPath();
            ctx.arc(sx, SOCKET_Y, 15, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(15,23,42,0.85)';
            ctx.fill();
            ctx.strokeStyle = sk === activeSplitIdx ? (sp.overfit ? C.red : C.gold) : 'rgba(148,163,184,0.28)';
            ctx.lineWidth = sk === activeSplitIdx ? 1.5 : 1.0;
            ctx.stroke();

            // Micro split label under socket
            drawTag(ctx, sp.label, sx, SOCKET_Y + 25, {
              size: 9.5, mono: true, align: 'center',
              weight: sp.overfit ? '700' : '500',
              color: (sk <= activeSplitIdx && sp.overfit) ? C.red : (sk === activeSplitIdx ? C.ivory : C.muted)
            });

            if (sk < activeSplitIdx) {
              // Already landed token
              landedCount++;
              if (sp.overfit) overfitCount++;
              drawTokenCircle(ctx, sx, SOCKET_Y, 13, sp.overfit, 1.0, sp.overfit);
            } else if (sk === activeSplitIdx && p > 0.005) {
              // Current split token dropping from OOS result into socket
              var dropU = seg(splitU, dropStart, dropEnd);
              if (dropU > 0 && dropU < 1) {
                var eDrop = easeInOutCubic(dropU);
                var startX = 605;
                var startY = winRowY;
                var ctrlX2 = (startX + sx) * 0.5;
                var ctrlY2 = Math.min(startY, SOCKET_Y) - 24;
                var tPos = evalQuadBezier(startX, startY, ctrlX2, ctrlY2, sx, SOCKET_Y, eDrop);
                drawFlightTrail(ctx, startX, startY, ctrlX2, ctrlY2, sx, SOCKET_Y, eDrop, sp.overfit ? C.red : C.teal);
                drawTokenCircle(ctx, tPos.x, tPos.y, 13, sp.overfit, 1.0, true);
              } else if (dropU >= 1) {
                landedCount++;
                if (sp.overfit) overfitCount++;
                var impactU = seg(splitU, dropEnd, Math.min(1, dropEnd + 0.14));
                if (impactU > 0 && impactU < 1) {
                  ctx.save();
                  ctx.beginPath();
                  ctx.arc(sx, SOCKET_Y, 13 + impactU * 14, 0, Math.PI * 2);
                  ctx.strokeStyle = sp.overfit ? C.red : C.teal;
                  ctx.globalAlpha = 1 - impactU;
                  ctx.lineWidth = 1.6;
                  ctx.stroke();
                  ctx.restore();
                }
                drawTokenCircle(ctx, sx, SOCKET_Y, 13, sp.overfit, 1.0, true);
              }
            }
          }

          // Special micro-tag above Slot 0 once (B1,B3) lands
          if (landedCount >= 1) {
            drawTag(ctx, '过拟合', SOCKET_XS[0], SOCKET_Y - 23, {
              size: 9.5, weight: '700', align: 'center', color: C.red
            });
          }

          // Live PBO readout on bottom-right (x = 524..696)
          var denom = Math.max(1, landedCount);
          var pctVal = landedCount > 0 ? ((overfitCount / denom) * 100).toFixed(2) : '0.00';
          var pboColor = landedCount === 6 ? C.teal : (overfitCount > 0 && denom <= 2 ? C.red : C.gold);
          drawPill(ctx, 524, 362, 172, 54, 7, 'rgba(15,23,42,0.72)', pboColor, 1.3);
          if (landedCount === 6) {
            drawMathSafe(ctx, '$\\text{PBO} = \\frac{1}{6} = 16.67\\%$', 610, 381, {
              size: 12.5, color: C.teal, align: 'center', baseline: 'middle', weight: 'bold'
            });
            drawMathSafe(ctx, '$\\text{仅}\\,(B_1,B_3)$', 610, 405, {
              size: 10, color: C.red, align: 'center', baseline: 'middle', weight: 'bold'
            });
          } else {
            drawMathSafe(ctx, '$\\text{PBO} = ' + overfitCount + '/' + (landedCount || 6) + '$', 610, 381, {
              size: 13.5, color: pboColor, align: 'center', baseline: 'middle', weight: 'bold'
            });
            drawTag(ctx, landedCount > 0 ? (pctVal + '%') : '待检验', 610, 403, {
              size: 10, mono: true, weight: '600', align: 'center', color: C.title
            });
          }

          ctx.restore();
        }

        // =====================================================================
        // BEAT 3 (p in [0.71, 1.00]): LOGIT DISTRIBUTION (PBO=0.3571) + DSR=0.6959
        // =====================================================================
        if (beat3Alpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = beat3Alpha;

          var curveGrow = easeOutCubic(seg(p, 0.74, 0.90));
          var dsrProg = easeOutBack(seg(p, 0.78, 0.93));

          // Particle stream raining from 16 micro-blocks into the Logit distribution
          var streamAlpha = Math.sin(seg(p, 0.74, 0.96) * Math.PI);
          if (streamAlpha > 0.05) {
            ctx.save();
            for (var pt = 0; pt < 16; pt++) {
              var px0 = 24 + pt * 42.3 + 18.7;
              var py0 = 94;
              var phase = (p * 14 + pt * 0.37) % 1;
              var pty = lerp(py0, 146, phase);
              var ptx = lerp(px0, 270 + (pt - 7.5) * 18, phase * 0.65);
              ctx.globalAlpha = streamAlpha * (1 - phase) * 0.75;
              ctx.fillStyle = (pt % 3 === 0) ? C.red : C.teal;
              ctx.beginPath();
              ctx.arc(ptx, pty, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // --- Left Main Plot: Empirical Logit Distribution (x = 54..496, y = 148..396) ---
          var gL = 54, gR = 496, gT = 148, gB = 396;
          var gW = gR - gL, gH = gB - gT;
          var wMin = -4.0, wMax = 4.0, yMax = 0.36;

          function mapWX(val) { return gL + ((val - wMin) / (wMax - wMin)) * gW; }
          function mapWY(val) { return gB - (val / yMax) * gH; }
          var zeroX = mapWX(0);

          // Formula header cleanly above plot
          drawMathSafe(ctx, '$\\omega_c = \\ln\\frac{r_c}{1-r_c}$', gL, 122, {
            size: 12.5, color: C.ivory, align: 'left', baseline: 'middle'
          });
          drawMathSafe(ctx, '$T=\\text{1,995日} \\;\\cdot\\; \\text{12,870次}$', gR, 122, {
            size: 10.5, color: C.title, align: 'right', baseline: 'middle'
          });

          // Horizontal grid & Y-axis ticks (always crisp)
          var yTicks = [0.0, 0.1, 0.2, 0.3];
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var yi = 0; yi < yTicks.length; yi++) {
            var yv = yTicks[yi];
            var yy = mapWY(yv);
            ctx.beginPath();
            ctx.moveTo(gL, yy); ctx.lineTo(gR, yy);
            ctx.stroke();
            drawTag(ctx, yv.toFixed(1), gL - 8, yy, {
              size: 9.5, mono: true, align: 'right', color: C.muted
            });
          }

          // Axes
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(gL, gT); ctx.lineTo(gL, gB); ctx.lineTo(gR, gB);
          ctx.stroke();

          // X-axis ticks (-4, -2, 0, +2, +4)
          var xTicks = [-4, -2, 0, 2, 4];
          for (var xi = 0; xi < xTicks.length; xi++) {
            var xv = xTicks[xi];
            var xx = mapWX(xv);
            ctx.strokeStyle = C.axis;
            ctx.beginPath();
            ctx.moveTo(xx, gB); ctx.lineTo(xx, gB + 4);
            ctx.stroke();
            drawTag(ctx, (xv > 0 ? '+' : '') + xv, xx, gB + 14, {
              size: 9.5, mono: true, align: 'center',
              color: xv === 0 ? C.ivory : C.muted,
              weight: xv === 0 ? '700' : '500'
            });
          }

          // Empirical Histogram Bars rising under curve
          for (var bi = 0; bi < HIST_BINS.length; bi++) {
            var bin = HIST_BINS[bi];
            var bx0 = mapWX(bin.x0) + 1.5;
            var bx1 = mapWX(bin.x1) - 1.5;
            var bh = (bin.h / yMax) * gH * curveGrow;
            ctx.fillStyle = bin.neg ? 'rgba(239,83,80,0.28)' : 'rgba(38,166,154,0.24)';
            ctx.fillRect(bx0, gB - bh, Math.max(2, bx1 - bx0), bh);
          }

          // Shaded PDF area: left of 0 (red PBO = 0.3571) & right of 0 (teal 0.6429)
          var nPts = 120;
          ctx.beginPath();
          ctx.moveTo(mapWX(wMin), gB);
          for (var pLIdx = 0; pLIdx <= nPts; pLIdx++) {
            var wl = lerp(wMin, 0, pLIdx / nPts);
            ctx.lineTo(mapWX(wl), mapWY(logitPdf(wl) * curveGrow));
          }
          ctx.lineTo(zeroX, gB);
          ctx.closePath();
          ctx.fillStyle = 'rgba(239,83,80,0.22)';
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(zeroX, gB);
          for (var pRIdx = 0; pRIdx <= nPts; pRIdx++) {
            var wr = lerp(0, wMax, pRIdx / nPts);
            ctx.lineTo(mapWX(wr), mapWY(logitPdf(wr) * curveGrow));
          }
          ctx.lineTo(mapWX(wMax), gB);
          ctx.closePath();
          ctx.fillStyle = 'rgba(38,166,154,0.22)';
          ctx.fill();

          // Smooth glowing density curve stroke
          ctx.beginPath();
          for (var cIdx = 0; cIdx <= nPts * 2; cIdx++) {
            var wc = lerp(wMin, wMax, cIdx / (nPts * 2));
            var px = mapWX(wc);
            var py = mapWY(logitPdf(wc) * curveGrow);
            if (cIdx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 2.0;
          ctx.stroke();

          // Vertical dashed threshold line at omega = 0
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(zeroX, gT);
          ctx.lineTo(zeroX, gB);
          ctx.stroke();
          ctx.restore();
          drawMathSafe(ctx, '$\\omega=0$', zeroX, gT - 9, {
            size: 9.5, color: C.ivory, align: 'center', baseline: 'middle', weight: 'bold'
          });

          // Clean wordless callouts in open sky with leader lines (ZERO bottom text capsules!)
          if (curveGrow > 0.45) {
            var lblA = seg(curveGrow, 0.45, 0.90);
            ctx.save();
            ctx.globalAlpha *= lblA;

            // Leader line: left callout -> red PBO shaded zone
            ctx.strokeStyle = C.red;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(192, 206);
            ctx.lineTo(222, 286);
            ctx.stroke();
            ctx.fillStyle = C.red;
            ctx.beginPath(); ctx.arc(222, 286, 2.8, 0, Math.PI * 2); ctx.fill();

            // Left callout (open sky, x=60..210, y=160..204)
            drawPill(ctx, 60, 160, 152, 44, 6, C.pillBg, C.red, 1.3);
            drawMathSafe(ctx, '$\\text{PBO} = 0.3571$', 136, 174, { size: 12, color: C.ivory, align: 'center', baseline: 'middle', weight: 'bold' });
            drawMathSafe(ctx, '$< 0.50\\;\\text{✓}$', 136, 193, { size: 10.5, color: C.teal, align: 'center', baseline: 'middle', weight: 'bold' });

            // Leader line: right callout -> teal robust shaded zone
            ctx.strokeStyle = C.teal;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(392, 206);
            ctx.lineTo(364, 286);
            ctx.stroke();
            ctx.fillStyle = C.teal;
            ctx.beginPath(); ctx.arc(364, 286, 2.8, 0, Math.PI * 2); ctx.fill();

            // Right callout (open sky, x=366..494, y=160..204)
            drawPill(ctx, 366, 160, 128, 44, 6, C.pillBg, C.teal, 1.3);
            drawTag(ctx, '稳健区', 430, 173, { size: 9.5, align: 'center', color: C.teal, weight: '700' });
            drawMathSafe(ctx, '$64.29\\%$', 430, 192, { size: 12, color: C.ivory, align: 'center', baseline: 'middle', weight: 'bold' });

            ctx.restore();
          }

          // --- Right Connected Gauge: DSR = 0.6959 > 0.50 (expanded, wordless, zero bottom capsules) ---
          var gcx = 608;
          var gcy = 286;
          var gRad = 78;
          var aStart = Math.PI * 0.78;
          var aEnd = Math.PI * 2.22;
          var aSpan = aEnd - aStart;
          var aHalf = aStart + aSpan * 0.50;
          var dsrTarget = 0.6959;
          var dsrVal = clamp01(dsrTarget * Math.min(1.04, dsrProg));
          var aNeedle = aStart + aSpan * Math.min(1, dsrVal);

          drawTag(ctx, '折减夏普', gcx, 122, { size: 11, color: C.title, align: 'center', weight: '600' });

          // Track arc: left half (0..0.50 muted red) + right half (0.50..1.00 teal)
          ctx.lineCap = 'round';
          ctx.lineWidth = 11;
          ctx.strokeStyle = 'rgba(239,83,80,0.28)';
          ctx.beginPath();
          ctx.arc(gcx, gcy, gRad, aStart, aHalf);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(38,166,154,0.28)';
          ctx.beginPath();
          ctx.arc(gcx, gcy, gRad, aHalf, aEnd);
          ctx.stroke();

          // Active glowing fill arc up to needle
          ctx.strokeStyle = dsrVal >= 0.5 ? C.teal : C.red;
          ctx.lineWidth = 11;
          ctx.beginPath();
          ctx.arc(gcx, gcy, gRad, aStart, aNeedle);
          ctx.stroke();

          // 0.50 threshold tick mark on top of dial
          var thX1 = gcx + Math.cos(aHalf) * (gRad - 12);
          var thY1 = gcy + Math.sin(aHalf) * (gRad - 12);
          var thX2 = gcx + Math.cos(aHalf) * (gRad + 11);
          var thY2 = gcy + Math.sin(aHalf) * (gRad + 11);
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(thX1, thY1); ctx.lineTo(thX2, thY2);
          ctx.stroke();
          drawTag(ctx, '0.50', gcx, gcy - gRad - 18, {
            size: 10, mono: true, align: 'center', color: C.ivory, weight: '700'
          });
          drawTag(ctx, '0', gcx - gRad + 4, gcy + gRad * 0.72, {
            size: 9.5, mono: true, align: 'center', color: C.muted
          });
          drawTag(ctx, '1', gcx + gRad - 4, gcy + gRad * 0.72, {
            size: 9.5, mono: true, align: 'center', color: C.muted
          });

          // Glowing Needle
          var nx = gcx + Math.cos(aNeedle) * (gRad - 18);
          var ny = gcy + Math.sin(aNeedle) * (gRad - 18);
          ctx.save();
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.8;
          ctx.shadowColor = 'rgba(247,183,49,0.65)';
          ctx.shadowBlur = 9;
          ctx.beginPath();
          ctx.moveTo(gcx, gcy);
          ctx.lineTo(nx, ny);
          ctx.stroke();
          ctx.restore();

          ctx.beginPath();
          ctx.arc(gcx, gcy, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = C.gold;
          ctx.fill();

          // DSR Digital Readout inside dial lower well
          drawMathSafe(ctx, '$\\text{DSR}$', gcx, gcy + 28, {
            size: 11.5, color: C.title, align: 'center', baseline: 'middle'
          });
          drawTag(ctx, Math.min(dsrTarget, dsrVal).toFixed(4), gcx, gcy + 50, {
            size: 20, mono: true, weight: '700', align: 'center', color: C.teal
          });
          drawMathSafe(ctx, '$> 0.50\\;\\text{✓}$', gcx, gcy + 72, {
            size: 11, color: C.teal, align: 'center', baseline: 'middle', weight: 'bold'
          });

          ctx.restore();
        }

        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
