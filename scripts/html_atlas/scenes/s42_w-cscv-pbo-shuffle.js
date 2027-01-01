/**
 * Scene 42 (#w-cscv-pbo-shuffle) — 16 块组合对称交叉验证 (CSCV-PBO) 与 Logit 分布
 * Section 5.2.3 & 5.3.6 — 3-Act, 24.0s Gold Standard Quantitative Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): 4-block toy demo Split #2 (B1,B3) -> IS vs (B2,B4) -> OOS:
 *                           Strategy B (+1.35 IS #1) collapses to -0.25 OOS (rank 1/3, r_2 = 0.25, omega_2 = -1.10 < 0).
 * Act 2 (p = 0.340..0.680): Full C(4,2) = 6 symmetric splits sweep -> settles on (B3,B4) where
 *                           Strategy A wins both IS (+0.75) & OOS (+0.75); tally locks PBO = 1/6 = 16.67%.
 * Act 3 (p = 0.680..1.010): Morphs 4 -> 16 blocks, C(16,8) = 12,870 symmetric shuffles & empirical
 *                           Logit omega_c distribution locking PBO = 0.3571 < 0.50 & DSR = 0.6959 > 0.50.
 *
 * Registers: window.SCENE_STUDIO['w-cscv-pbo-shuffle']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    pillBg: 'rgba(8,13,24,0.96)',
    grid: 'rgba(148,163,184,0.085)',
    axis: 'rgba(148,163,184,0.44)',
    gold: '#f7b731',
    goldBright: '#fde68a',
    cyan: '#38bdf8',
    cyanBright: '#7dd3fc',
    red: '#ef5350',
    redBright: '#fca5a5',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '先看 $4$ 块 $\\binom{4}{2} = 6$ 组对称切分演练：在第 $2$ 组切分 $(B_{1}, B_{3})$ 为样本内时，噪声策略 B 凭 $+1.35$ 夺冠，但转入样本外 $(B_{2}, B_{4})$ 骤降至 $-0.25$ 垫底，对应 $r_{2} = 0.25$、$\\omega_{2} = -1.10 < 0$，记为 $1$ 次过拟合。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '完整枚举全部 $6$ 组对称切分可见，其余 $5$ 组中稳健策略 A 均稳居样本外前半区（例如 $(B_{3}, B_{4})$ 样本内外均录得 $+0.75$、$\\omega_{6} = +1.10 > 0$），因此微型算例的过拟合概率为 $\\text{PBO} = 1/6 \\approx 16.67\\%$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '推广至 $16$ 个时间块的正式 CSCV 框架，共有 $C(16,8) = 12{,}870$ 种对称切分并施加边界隔离带；经验 Logit 分布测得本项目过拟合概率 $\\text{PBO} = 0.3571 < 0.50$，同时校准夏普概率 $\\text{DSR} = 0.6959 > 0.50$，双指标通过验真。'
    }
  ];

  // Exact §5.2.3 4-block strategies (only (B1,B3) overfits -> PBO = 1/6 = 16.67%)
  var STRATS = [
    { id: 'A', tag: '策略 A', color: C.emerald, sr: [0.80, 0.70, 0.90, 0.60] },
    { id: 'B', tag: '策略 B', color: C.red,     sr: [1.40, -0.20, 1.30, -0.30] },
    { id: 'C', tag: '策略 C', color: C.slate,   sr: [0.40, 0.50, 0.30, 0.45] }
  ];

  var BLOCK_META = [
    { id: 'B1', regime: '熊市', accent: '#f87171', seed: 4201, start: 3.12, targetRet: -0.17, vol: 0.022 },
    { id: 'B2', regime: '疫情', accent: '#fb923c', seed: 4202, start: 2.86, targetRet: 0.06,  vol: 0.024 },
    { id: 'B3', regime: '红利', accent: '#34d399', seed: 4203, start: 2.94, targetRet: 0.16,  vol: 0.015 },
    { id: 'B4', regime: '慢牛', accent: '#38bdf8', seed: 4204, start: 3.16, targetRet: 0.22,  vol: 0.017 }
  ];

  // Act 1 focuses cleanly on Split #2 (B1, B3) overfit case; Act 2 sweeps remaining 5 splits & settles on (B3, B4)
  var SPLIT_DEFS = [
    { splitNum: 2, is: [0, 2], oos: [1, 3], label: '(B1, B3)', pStart: 0.000, pEnd: 0.340 },
    { splitNum: 1, is: [0, 1], oos: [2, 3], label: '(B1, B2)', pStart: 0.340, pEnd: 0.388 },
    { splitNum: 3, is: [0, 3], oos: [1, 2], label: '(B1, B4)', pStart: 0.388, pEnd: 0.436 },
    { splitNum: 4, is: [1, 2], oos: [0, 3], label: '(B2, B3)', pStart: 0.436, pEnd: 0.484 },
    { splitNum: 5, is: [1, 3], oos: [0, 2], label: '(B2, B4)', pStart: 0.484, pEnd: 0.560 },
    { splitNum: 6, is: [2, 3], oos: [0, 1], label: '(B3, B4)', pStart: 0.560, pEnd: 0.680 }
  ];

  var SPLITS = SPLIT_DEFS.map(function (def) {
    var rows = STRATS.map(function (s) {
      return {
        id: s.id,
        tag: s.tag,
        color: s.color,
        isVal: (s.sr[def.is[0]] + s.sr[def.is[1]]) * 0.5,
        oosVal: (s.sr[def.oos[0]] + s.sr[def.oos[1]]) * 0.5
      };
    });
    var winIdx = 0;
    for (var i = 1; i < rows.length; i++) {
      if (rows[i].isVal > rows[winIdx].isVal) winIdx = i;
    }
    var winOOS = rows[winIdx].oosVal;
    var oosRankAsc = 1;
    for (var j = 0; j < rows.length; j++) {
      if (j !== winIdx && winOOS > rows[j].oosVal) oosRankAsc++;
    }
    var rC = oosRankAsc / (rows.length + 1);
    var omegaC = Math.log(rC / (1 - rC));
    return {
      splitNum: def.splitNum,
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
      overfit: omegaC < 0
    };
  });

  var SHUFFLE_16 = [
    [1,0,1,1,0,1,0,0,1,0,1,0,1,1,0,0],
    [0,1,1,0,1,0,1,1,0,1,0,1,0,0,1,1],
    [1,1,0,0,1,1,0,1,0,0,1,1,0,1,0,0],
    [0,0,1,1,0,1,1,0,1,1,0,0,1,0,1,0],
    [1,0,0,1,1,0,1,0,1,0,1,1,0,0,1,0],
    [0,1,0,1,0,1,0,1,1,1,0,0,1,1,0,0]
  ];

  // Calibrated Gaussian Logit density: P(omega < 0) = 0.3571 exactly
  var LOGIT_MU = 0.5310;
  var LOGIT_SIGMA = 1.45;
  function logitPdf(w) {
    var z = (w - LOGIT_MU) / LOGIT_SIGMA;
    return Math.exp(-0.5 * z * z) / (Math.sqrt(2 * Math.PI) * LOGIT_SIGMA);
  }

  var HIST_BINS = (function () {
    var bins = [];
    var nBins = 24;
    var wMin = -4.0;
    var wMax = 4.0;
    var step = (wMax - wMin) / nBins;
    for (var i = 0; i < nBins; i++) {
      var mid = wMin + (i + 0.5) * step;
      var jitter = 1 + 0.08 * Math.sin(i * 2.13 + 0.5);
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

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 5, w * 0.5, h * 0.5);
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
    roundRectPath(ctx, x, y, w, h, r || 6);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1.15;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    var o = opts || {};
    var clean = String(expr).replace(/[$\\{}]/g, '');
    drawTag(ctx, clean, x, y, o);
    return { width: clean.length * ((o.size || 11) * 0.58), height: (o.size || 11) * 1.2 };
  }

  function measureMathSafe(ctx, expr, opts) {
    if (typeof root.measureMath === 'function') {
      return root.measureMath(ctx, expr, opts || {});
    }
    var o = opts || {};
    var clean = String(expr).replace(/[$\\{}]/g, '');
    return { width: clean.length * ((o.size || 11) * 0.58), height: (o.size || 11) * 1.2 };
  }

  function drawOpaqueMathPill(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 11;
    var padX = o.padX != null ? o.padX : 9;
    var padY = o.padY != null ? o.padY : 4.5;
    var align = o.align || 'center';
    var m = measureMathSafe(ctx, expr, { size: sz, weight: o.weight || 'bold' });
    var pw = m.width + padX * 2;
    var ph = Math.max(m.height, sz) + padY * 2;
    var px = align === 'center' ? x - pw * 0.5 : (align === 'right' ? x - pw : x);
    var py = y - ph * 0.5;
    drawPill(ctx, px, py, pw, ph, o.radius || 6, o.fill || C.pillBg, o.stroke || 'rgba(148,163,184,0.42)', o.lw || 1.2);
    drawMathSafe(ctx, expr, px + pw * 0.5, y, {
      size: sz, color: o.color || C.ivory, weight: o.weight || 'bold', align: 'center', baseline: 'middle'
    });
    return { x: px, y: py, w: pw, h: ph };
  }

  function buildRealSliceCandles(navSlice, nBars) {
    var out = [];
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
        if (navSlice[k] > hi) hi = navSlice[k];
        if (navSlice[k] < lo) lo = navSlice[k];
      }
      var rng = Math.max(hi - lo, o * 0.0045);
      if (hi <= Math.max(o, c) + 1e-6) hi += rng * 0.28;
      if (lo >= Math.min(o, c) - 1e-6) lo -= rng * 0.26;
      out.push({ o: o, h: hi, l: Math.max(1e-4, lo), c: c });
    }
    return out;
  }

  function buildBlockData(data) {
    var bt = data && data.backtest_replay_real;
    var nav = (bt && Array.isArray(bt.nav_spot) && bt.nav_spot.length >= 96) ? bt.nav_spot : null;
    var nBars = 24;
    return BLOCK_META.map(function (m, idx) {
      var candles;
      if (nav) {
        var s0 = Math.floor((idx * nav.length) / 4);
        var s1 = Math.floor(((idx + 1) * nav.length) / 4);
        candles = buildRealSliceCandles(nav.slice(s0, s1), nBars);
      } else if (typeof root.genBrownianCandles === 'function') {
        candles = root.genBrownianCandles(nBars, {
          seed: m.seed, start: m.start, targetRet: m.targetRet, vol: m.vol
        });
      } else {
        candles = [];
        var cur = m.start;
        for (var q = 0; q < nBars; q++) {
          var step = (m.targetRet / nBars) + m.vol * Math.sin(q * 1.7 + m.seed) * 0.65;
          var nxt = cur * (1 + step);
          var pad = Math.abs(nxt - cur) * 0.35 + cur * 0.005;
          candles.push({ o: cur, h: Math.max(cur, nxt) + pad, l: Math.min(cur, nxt) - pad, c: nxt });
          cur = nxt;
        }
      }
      return { id: m.id, regime: m.regime, accent: m.accent, candles: candles };
    });
  }

  function drawKBlock(ctx, blockData, blkIdx, x, y, w, h, opts) {
    var o = opts || {};
    var bd = blockData[blkIdx];
    var role = o.role || 'neutral';
    var borderCol = role === 'is' ? C.gold : (role === 'oos' ? C.cyan : 'rgba(148,163,184,0.34)');
    var fillCol = role === 'is' ? 'rgba(247,183,49,0.10)' : (role === 'oos' ? 'rgba(56,189,248,0.09)' : 'rgba(15,23,42,0.72)');

    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    roundRectPath(ctx, x, y, w, h, 6);
    ctx.fillStyle = '#0c1322';
    ctx.fill();
    roundRectPath(ctx, x, y, w, h, 6);
    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = role === 'neutral' ? 1.0 : 1.5;
    ctx.stroke();

    drawTag(ctx, bd.id, x + 7, y + 10, {
      size: 10.5, weight: '700', mono: true,
      color: role === 'is' ? C.goldBright : (role === 'oos' ? C.cyanBright : C.ivory)
    });
    drawTag(ctx, bd.regime, x + 30, y + 10, {
      size: 9.5, weight: '600', color: bd.accent
    });

    if (typeof root.drawTVCandles === 'function') {
      root.drawTVCandles(ctx, bd.candles, x + 5, y + 18, w - 10, h - 22, { gridLines: 0 });
    }
    ctx.restore();
  }

  function drawGhostSlot(ctx, blockData, blkIdx, x, y, w, h, role) {
    var bd = blockData[blkIdx];
    ctx.save();
    setDashSafe(ctx, [4, 4]);
    roundRectPath(ctx, x, y, w, h, 6);
    ctx.strokeStyle = role === 'is' ? 'rgba(247,183,49,0.34)' : 'rgba(56,189,248,0.30)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    setDashSafe(ctx, []);
    drawTag(ctx, bd.id, x + w * 0.5, y + h * 0.5 - 6, {
      size: 10.5, weight: '700', mono: true, align: 'center',
      color: role === 'is' ? 'rgba(247,183,49,0.52)' : 'rgba(56,189,248,0.50)'
    });
    drawTag(ctx, role === 'is' ? 'IS' : 'OOS', x + w * 0.5, y + h * 0.5 + 8, {
      size: 9.0, weight: '700', mono: true, align: 'center',
      color: role === 'is' ? 'rgba(247,183,49,0.65)' : 'rgba(56,189,248,0.65)'
    });
    ctx.restore();
  }

  function drawOpenTray(ctx, x, y, w, h, color, titleTag, titleAlign) {
    ctx.save();
    var grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, 'rgba(15,23,42,0.06)');
    grad.addColorStop(1, color === C.gold ? 'rgba(247,183,49,0.09)' : 'rgba(56,189,248,0.09)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y + 6, w, h - 6);

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y + 12);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w, y + 12);
    ctx.stroke();

    var align = titleAlign || 'left';
    var tx = align === 'right' ? (x + w - 4) : (x + 4);
    drawTag(ctx, titleTag, tx, y - 9, { size: 11, weight: '700', color: color, align: align });
    ctx.restore();
  }

  function evalQuad(x0, y0, cx, cy, x1, y1, t) {
    var u = 1 - t;
    return {
      x: u * u * x0 + 2 * u * t * cx + t * t * x1,
      y: u * u * y0 + 2 * u * t * cy + t * t * y1
    };
  }

  function drawTokenCircle(ctx, cx, cy, radius, overfit, alpha, highlight) {
    var col = overfit ? C.red : C.emerald;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = overfit ? 'rgba(239,83,80,0.22)' : 'rgba(52,211,153,0.20)';
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = highlight ? 2.0 : 1.4;
    ctx.stroke();

    ctx.strokeStyle = col;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (overfit) {
      var d = radius * 0.38;
      ctx.moveTo(cx - d, cy - d); ctx.lineTo(cx + d, cy + d);
      ctx.moveTo(cx + d, cy - d); ctx.lineTo(cx - d, cy + d);
    } else {
      ctx.moveTo(cx - radius * 0.40, cy + radius * 0.04);
      ctx.lineTo(cx - radius * 0.10, cy + radius * 0.35);
      ctx.lineTo(cx + radius * 0.42, cy - radius * 0.32);
    }
    ctx.stroke();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-cscv-pbo-shuffle'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var blockData = buildBlockData(data);

    // Home rects for top 4 blocks (right edge 704, well clear of top-right pause icon!)
    var HOME_RECTS = [];
    for (var hi = 0; hi < 4; hi++) {
      HOME_RECTS.push({ x: 32 + hi * 172, y: 36, w: 156, h: 56 });
    }

    var IS_TRAY = { x: 32, y: 120, w: 332, h: 68 };
    var OOS_TRAY = { x: 416, y: 120, w: 332, h: 68 };
    var IS_SLOTS = [
      { x: 40,  y: 126, w: 154, h: 56 },
      { x: 202, y: 126, w: 154, h: 56 }
    ];
    var OOS_SLOTS = [
      { x: 424, y: 126, w: 154, h: 56 },
      { x: 586, y: 126, w: 154, h: 56 }
    ];

    var SOCKET_XS = [62, 134, 206, 278, 350, 422];
    var SOCKET_Y = 388;

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          var subText = SUBTITLES[SUBTITLES.length - 1].text;
          for (var si = 0; si < SUBTITLES.length; si++) {
            if (p >= SUBTITLES[si].p0 && p < SUBTITLES[si].p1) {
              subText = SUBTITLES[si].text;
              break;
            }
          }
          st.setSubtitle(subText);
        }

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        var bgGrad = ctx.createRadialGradient(390, 220, 40, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Active split in Acts 1-2 (p < 0.68)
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

        var arenaAlpha = 1 - easeInOutCubic(seg(p, 0.67, 0.72));
        var beat3Alpha = easeOutCubic(seg(p, 0.70, 0.76));
        var splitMorph = easeInOutCubic(seg(p, 0.68, 0.75));
        var flyRaw = p <= 0.005 ? 0.0 : seg(splitU, 0.0, activeSplitIdx === 0 ? 0.30 : 0.24);

        // =====================================================================
        // TOP HEADER STRIP (y = 22, kept strictly left of pause button x < 704)
        // =====================================================================
        if (splitMorph < 0.5) {
          drawTag(ctx, '4 块对称切分演练', 32, 22, { size: 11.2, color: C.slate, weight: '700' });
          drawMathSafe(ctx, '$C(4,2) = 6$', 702, 22, {
            size: 11.5, color: C.goldBright, align: 'right', baseline: 'middle', weight: 'bold'
          });
        } else {
          var liveCount = Math.round(lerp(6, 12870, easeOutCubic(seg(p, 0.73, 0.87))));
          drawTag(ctx, '16 块正式 CSCV 组合洗牌', 32, 22, { size: 11.2, color: C.cyanBright, weight: '700' });
          drawMathSafe(ctx, '$C(16,8) = ' + liveCount.toLocaleString('en-US') + '$', 702, 22, {
            size: 11.5, color: C.goldBright, align: 'right', baseline: 'middle', weight: 'bold'
          });
        }

        // =====================================================================
        // TOP 4 BLOCKS -> MORPH TO 16 MICRO-BLOCKS (y = 36..92)
        // =====================================================================
        if (splitMorph < 0.99) {
          var stripFade = 1 - seg(splitMorph, 0.40, 0.95);
          var ghostReveal = activeSplitIdx === 0 ? seg(flyRaw, 0.65, 0.95) : 1.0;
          for (var b = 0; b < 4; b++) {
            var hr = HOME_RECTS[b];
            var isIS = (curSplit.is[0] === b || curSplit.is[1] === b);
            var role = isIS ? 'is' : 'oos';
            if (arenaAlpha > 0.05 && p > 0.005) {
              if (ghostReveal > 0.02) {
                ctx.save();
                ctx.globalAlpha = stripFade * arenaAlpha * ghostReveal;
                drawGhostSlot(ctx, blockData, b, hr.x, hr.y, hr.w, hr.h, role);
                ctx.restore();
              }
            } else {
              drawKBlock(ctx, blockData, b, hr.x, hr.y, hr.w, hr.h, { role: role, alpha: stripFade });
            }
          }
        }

        if (splitMorph > 0.30) {
          var microAlpha = seg(splitMorph, 0.30, 0.80);
          var patIdx = Math.min(SHUFFLE_16.length - 1, Math.floor(seg(p, 0.72, 0.92) * 16) % SHUFFLE_16.length);
          var pat = SHUFFLE_16[patIdx];
          var mw = 39.5;
          var mgap = 4.6;
          var my = 38;
          var mh = 54;
          for (var m = 0; m < 16; m++) {
            var pIdx = Math.floor(m / 4);
            var qIdx = m % 4;
            var pr = HOME_RECTS[pIdx];
            var fromX = pr.x + qIdx * (pr.w / 4);
            var toX = 32 + m * (mw + mgap);
            var mx = lerp(fromX, toX, splitMorph);
            var mIsIS = pat[m] === 1;
            var mCol = mIsIS ? C.gold : C.cyan;
            var subC = blockData[pIdx].candles.slice(qIdx * 6, qIdx * 6 + 6);

            ctx.save();
            ctx.globalAlpha = microAlpha;
            roundRectPath(ctx, mx, my, mw, mh, 4);
            ctx.fillStyle = mIsIS ? 'rgba(247,183,49,0.12)' : 'rgba(56,189,248,0.10)';
            ctx.fill();
            ctx.strokeStyle = mCol;
            ctx.lineWidth = 1.1;
            ctx.stroke();

            drawTag(ctx, 'b' + (m + 1), mx + mw * 0.5, my + 8, {
              size: 8.2, weight: '700', mono: true, align: 'center', color: mCol
            });
            if (typeof root.drawTVCandles === 'function') {
              root.drawTVCandles(ctx, subC, mx + 3, my + 14, mw - 6, mh - 25, { gridLines: 0 });
            }
            drawTag(ctx, mIsIS ? 'IS' : 'OOS', mx + mw * 0.5, my + mh - 6, {
              size: 7.4, weight: '700', mono: true, align: 'center', color: mCol
            });
            ctx.restore();
          }
        }

        // =====================================================================
        // ACTS 1 & 2 (p < 0.72): 4-BLOCK PHYSICAL SHUFFLE + 6-SPLIT TALLY
        // =====================================================================
        if (arenaAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = arenaAlpha;

          drawOpenTray(ctx, IS_TRAY.x, IS_TRAY.y, IS_TRAY.w, IS_TRAY.h, C.gold, 'IS 样本内（2 块训练）', 'left');
          drawOpenTray(ctx, OOS_TRAY.x, OOS_TRAY.y, OOS_TRAY.w, OOS_TRAY.h, C.cyan, 'OOS 样本外（2 块检验）', 'right');

          drawTag(ctx, '→', 390, 154, { size: 16, weight: '700', align: 'center', color: C.slate });

          // Flying K-line blocks:
          // Act 1 drops blocks from top HOME_RECTS into trays; Act 2 swaps strictly inside/below tray lane
          // (y >= 126) so cards NEVER cross above static group headers or the split badge.
          var flyEase = easeInOutCubic(flyRaw);
          var prevSlotByBlk = null;
          if (activeSplitIdx >= 1) {
            var prevSp = SPLITS[activeSplitIdx - 1];
            prevSlotByBlk = {};
            prevSlotByBlk[prevSp.is[0]]  = IS_SLOTS[0];
            prevSlotByBlk[prevSp.is[1]]  = IS_SLOTS[1];
            prevSlotByBlk[prevSp.oos[0]] = OOS_SLOTS[0];
            prevSlotByBlk[prevSp.oos[1]] = OOS_SLOTS[1];
          }
          var flights = [
            { blk: curSplit.is[0],  role: 'is',  target: IS_SLOTS[0],  lift: -22 },
            { blk: curSplit.is[1],  role: 'is',  target: IS_SLOTS[1],  lift: -30 },
            { blk: curSplit.oos[0], role: 'oos', target: OOS_SLOTS[0], lift: -26 },
            { blk: curSplit.oos[1], role: 'oos', target: OOS_SLOTS[1], lift: -20 }
          ];
          for (var fi = 0; fi < flights.length; fi++) {
            var item = flights[fi];
            var fR = prevSlotByBlk ? prevSlotByBlk[item.blk] : HOME_RECTS[item.blk];
            var tR = item.target;
            var dxMove = tR.x - fR.x;
            var ctrlY = prevSlotByBlk
              ? (tR.y + tR.h * 0.5 + (Math.abs(dxMove) < 1 ? 0 : (dxMove > 0 ? 10 : 20)))
              : (Math.min(fR.y, tR.y) + item.lift);
            var pos = evalQuad(
              fR.x + fR.w * 0.5, fR.y + fR.h * 0.5,
              (fR.x + tR.x + fR.w) * 0.5, ctrlY,
              tR.x + tR.w * 0.5, tR.y + tR.h * 0.5,
              flyEase
            );
            var cw = lerp(fR.w, tR.w, flyEase);
            var ch = lerp(fR.h, tR.h, flyEase);
            if (p > 0.005) {
              drawKBlock(ctx, blockData, item.blk, pos.x - cw * 0.5, pos.y - ch * 0.5, cw, ch, { role: item.role });
            }
          }

          // Strategy A / B / C Sharpe Comparison Bars (y = 212..334)
          var barProg = p <= 0.005 ? 0.30 : easeOutCubic(seg(splitU, activeSplitIdx === 0 ? 0.22 : 0.20, activeSplitIdx === 0 ? 0.50 : 0.44));
          var isZeroX = 148;
          var oosZeroX = 486;
          var srScale = 92;
          var rowYs = [242, 276, 310];

          drawMathSafe(ctx, '$\\text{SR}_{\\text{IS}}$', isZeroX, 214, { size: 10.8, color: C.goldBright, align: 'center', baseline: 'middle' });
          drawMathSafe(ctx, '$\\text{SR}_{\\text{OOS}}$', oosZeroX, 214, { size: 10.8, color: C.cyanBright, align: 'center', baseline: 'middle' });

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(isZeroX, 226); ctx.lineTo(isZeroX, 326);
          ctx.moveTo(oosZeroX, 226); ctx.lineTo(oosZeroX, 326);
          ctx.stroke();

          ctx.save();
          setDashSafe(ctx, [3, 4]);
          ctx.strokeStyle = 'rgba(148,163,184,0.16)';
          ctx.beginPath();
          ctx.moveTo(390, 216); ctx.lineTo(390, 330);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();

          for (var r = 0; r < 3; r++) {
            var row = curSplit.rows[r];
            var ry = rowYs[r];
            var isWin = (r === curSplit.winIdx);

            if (isWin && barProg > 0.25) {
              drawPill(ctx, 32, ry - 14, 716, 28, 5,
                curSplit.overfit ? 'rgba(239,83,80,0.09)' : 'rgba(52,211,153,0.09)',
                curSplit.overfit ? 'rgba(239,83,80,0.32)' : 'rgba(52,211,153,0.30)', 1.0);
            }

            drawTag(ctx, row.tag, 38, ry, {
              size: 11.2, weight: isWin ? '700' : '600',
              color: isWin ? (curSplit.overfit ? C.redBright : C.emeraldBright) : C.slate
            });

            // IS bar
            var isLen = row.isVal * srScale * barProg;
            var isBX = isLen >= 0 ? isZeroX : isZeroX + isLen;
            var isBW = Math.max(2, Math.abs(isLen));
            ctx.fillStyle = isWin ? C.gold : 'rgba(148,163,184,0.42)';
            ctx.fillRect(isBX, ry - 7, isBW, 14);
            var isValX = isLen >= 0 ? (isZeroX + isBW + 6) : (isZeroX + isLen - 6);
            drawTag(ctx, (row.isVal >= 0 ? '+' : '') + row.isVal.toFixed(2), isValX, ry, {
              size: 10.5, mono: true, weight: isWin ? '700' : '500',
              align: isLen >= 0 ? 'left' : 'right',
              color: isWin ? C.goldBright : C.text
            });

            // OOS bar
            var oosLen = row.oosVal * srScale * barProg;
            var oosBX = oosLen >= 0 ? oosZeroX : oosZeroX + oosLen;
            var oosBW = Math.max(2, Math.abs(oosLen));
            ctx.fillStyle = isWin
              ? (curSplit.overfit ? C.red : C.emerald)
              : (row.oosVal < 0 ? 'rgba(239,83,80,0.42)' : 'rgba(148,163,184,0.42)');
            ctx.fillRect(oosBX, ry - 7, oosBW, 14);
            var oosValX = oosLen >= 0 ? (oosZeroX + oosBW + 6) : (oosZeroX + oosLen - 6);
            drawTag(ctx, (row.oosVal >= 0 ? '+' : '') + row.oosVal.toFixed(2), oosValX, ry, {
              size: 10.5, mono: true, weight: isWin ? '700' : '500',
              align: oosLen >= 0 ? 'left' : 'right',
              color: isWin ? (curSplit.overfit ? C.redBright : C.emeraldBright) : C.text
            });
          }

          // Bottom 6-Split Tally Row (y = 358..412)
          ctx.strokeStyle = 'rgba(148,163,184,0.16)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(32, 348);
          ctx.lineTo(748, 348);
          ctx.stroke();

          var completedCount = 0;
          var overfitCount = 0;
          for (var si2 = 0; si2 < 6; si2++) {
            var sp2 = SPLITS[si2];
            var sx = SOCKET_XS[si2];
            var isDone = (si2 < activeSplitIdx) || (si2 === activeSplitIdx && splitU >= 0.42);
            if (isDone) {
              completedCount++;
              if (sp2.overfit) overfitCount++;
            }

            if (isDone) {
              drawTokenCircle(ctx, sx, SOCKET_Y - 6, 12, sp2.overfit, 1.0, si2 === activeSplitIdx);
            } else {
              ctx.save();
              setDashSafe(ctx, [3, 3]);
              ctx.strokeStyle = 'rgba(148,163,184,0.28)';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.arc(sx, SOCKET_Y - 6, 11, 0, Math.PI * 2);
              ctx.stroke();
              setDashSafe(ctx, []);
              ctx.restore();
            }

            drawTag(ctx, sp2.label, sx, SOCKET_Y + 15, {
              size: 8.8, mono: true, align: 'center',
              color: si2 === activeSplitIdx ? C.ivory : C.muted,
              weight: si2 === activeSplitIdx ? '700' : '500'
            });
          }

          // DRAWN LAST: Opaque pills on split header, IS #1, OOS verdict, and bottom tally!
          drawOpaqueMathPill(ctx, '切分 ' + curSplit.splitNum + '/6 \\cdot ' + curSplit.label, 390, 106, {
            size: 10.2,
            color: curSplit.overfit ? C.redBright : C.goldBright,
            stroke: curSplit.overfit ? 'rgba(239,83,80,0.75)' : 'rgba(247,183,49,0.68)',
            padX: 8, padY: 3
          });

          if (barProg > 0.58) {
            var winRY = rowYs[curSplit.winIdx];
            drawOpaqueMathPill(ctx, '\\text{IS}\\;\\#1', 346, winRY, {
              size: 9.5, color: C.goldBright, stroke: 'rgba(247,183,49,0.70)', padX: 6, padY: 2.5
            });
            var verdictExpr = curSplit.overfit
              ? '$\\omega = -1.10 < 0$'
              : (curSplit.omegaC === 0 ? '$\\omega = 0.00$' : '$\\omega = +1.10 > 0$');
            drawOpaqueMathPill(ctx, verdictExpr, 744, winRY, {
              size: 10.0,
              align: 'right',
              color: curSplit.overfit ? C.redBright : C.emeraldBright,
              stroke: curSplit.overfit ? 'rgba(239,83,80,0.78)' : 'rgba(52,211,153,0.74)',
              padX: 8, padY: 3
            });
          }

          var tallyExpr = completedCount >= 6
            ? '4 块演练 $\\text{PBO} = 1/6 = 16.67\\%$'
            : ('已统计 $' + completedCount + '/6$ 组 · 过拟合 $' + overfitCount + '$ 次');
          drawOpaqueMathPill(ctx, tallyExpr, 748, SOCKET_Y, {
            size: 10.8,
            align: 'right',
            color: completedCount >= 6 ? C.emeraldBright : C.goldBright,
            stroke: completedCount >= 6 ? 'rgba(52,211,153,0.75)' : 'rgba(247,183,49,0.60)',
            padX: 10, padY: 5
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p >= 0.70): 16-BLOCK C(16,8) = 12,870 EMPIRICAL LOGIT HISTOGRAM
        // =====================================================================
        if (beat3Alpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = beat3Alpha;

          var hL = 68;
          var hR = 718;
          var hT = 178;
          var hB = 342;
          var hW = hR - hL;
          var hH = hB - hT;
          var maxPdf = 0.34;

          function mapWX(wv) {
            return hL + ((wv - (-4.0)) / 8.0) * hW;
          }
          function mapWY(pv) {
            return hB - (clamp01(pv / maxPdf)) * hH;
          }

          // Subtle horizontal gridlines
          [0.0, 0.10, 0.20, 0.30].forEach(function (dv) {
            var gy = mapWY(dv);
            ctx.strokeStyle = dv === 0 ? C.axis : C.grid;
            ctx.lineWidth = dv === 0 ? 1.3 : 1.0;
            ctx.beginPath();
            ctx.moveTo(hL, gy);
            ctx.lineTo(hR, gy);
            ctx.stroke();
          });

          // Histogram bars growing cleanly
          var histGrow = easeOutCubic(seg(p, 0.73, 0.88));
          var xZeroW = mapWX(0);

          for (var bi = 0; bi < HIST_BINS.length; bi++) {
            var bn = HIST_BINS[bi];
            var bx0 = mapWX(bn.x0) + 1.5;
            var bx1 = mapWX(bn.x1) - 1.5;
            var bh = (bn.h / maxPdf) * hH * histGrow;
            var by = hB - bh;
            ctx.fillStyle = bn.neg ? 'rgba(239,83,80,0.42)' : 'rgba(52,211,153,0.36)';
            ctx.fillRect(bx0, by, Math.max(2, bx1 - bx0), bh);
            ctx.strokeStyle = bn.neg ? 'rgba(239,83,80,0.78)' : 'rgba(52,211,153,0.72)';
            ctx.lineWidth = 1.0;
            ctx.strokeRect(bx0, by, Math.max(2, bx1 - bx0), bh);
          }

          // Smooth density envelope curve
          if (histGrow > 0.05) {
            ctx.save();
            ctx.strokeStyle = C.ivory;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            for (var s = 0; s <= 120; s++) {
              var wv = lerp(-4.0, 4.0, s / 120);
              var sx2 = mapWX(wv);
              var sy2 = mapWY(logitPdf(wv) * histGrow);
              if (s === 0) ctx.moveTo(sx2, sy2); else ctx.lineTo(sx2, sy2);
            }
            ctx.stroke();
            ctx.restore();
          }

          // Vertical dashed boundary at omega = 0
          ctx.save();
          setDashSafe(ctx, [5, 4]);
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(xZeroW, hT - 10);
          ctx.lineTo(xZeroW, hB);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();

          // X ticks (-4, -2, 0, +2, +4)
          [-4, -2, 0, 2, 4].forEach(function (tv) {
            var tx = mapWX(tv);
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(tx, hB);
            ctx.lineTo(tx, hB + 5);
            ctx.stroke();
            drawMathSafe(ctx, '$' + (tv > 0 ? '+' + tv : String(tv)) + '$', tx, hB + 17, {
              size: 10.5,
              color: tv === 0 ? C.goldBright : (tv < 0 ? C.redBright : C.emeraldBright),
              weight: tv === 0 ? 'bold' : 'normal',
              align: 'center',
              baseline: 'middle'
            });
          });

          // Placed cleanly in open right-tail whitespace above histogram (clear of +4 tick & right tail)
          drawOpaqueMathPill(ctx, '$\\omega_{c} = \\ln\\frac{r_{c}}{1 - r_{c}}$', 718, 268, {
            size: 10.6, color: C.slate, align: 'right',
            stroke: 'rgba(148,163,184,0.28)', padX: 7, padY: 3.5
          });

          // DRAWN LAST: Opaque pills strictly ABOVE histogram bars & BELOW X-axis!
          var pillA = easeOutCubic(seg(p, 0.84, 0.93));
          if (pillA > 0.02) {
            ctx.save();
            ctx.globalAlpha = beat3Alpha * pillA;

            drawOpaqueMathPill(ctx, '过拟合区 $\\omega < 0$ · $\\text{PBO} = 0.3571 < 0.50$', 222, 134, {
              size: 11.2, color: C.redBright, stroke: 'rgba(239,83,80,0.80)', padX: 10, padY: 5
            });

            drawOpaqueMathPill(ctx, '稳健区 $\\omega \\ge 0$ · $64.29\\%$', 562, 134, {
              size: 11.2, color: C.emeraldBright, stroke: 'rgba(52,211,153,0.78)', padX: 10, padY: 5
            });

            drawOpaqueMathPill(ctx, '$C(16,8) = 12{,}870$ 组切分 · $\\text{PBO} = 0.3571 < 0.50$ · $\\text{DSR} = 0.6959 > 0.50$', 390, 394, {
              size: 11.4, color: C.goldBright, stroke: 'rgba(247,183,49,0.78)', padX: 12, padY: 5.5
            });

            ctx.restore();
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
