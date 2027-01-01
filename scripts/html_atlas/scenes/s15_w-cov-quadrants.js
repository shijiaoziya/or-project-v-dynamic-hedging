/**
 * Scene 15 (#w-cov-quadrants): 协方差四象限几何直觉与动态相关性演变
 * Section 2.1.1 — 3-Act, 24.0s Textbook-Grade Animation
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): Crisis co-crash regime (Q1/Q3 positive area dominates, rho = +0.76, Cov > 0).
 * Act 2 (p = 0.340..0.680): Calm uncorrelated regime (Q1..Q4 areas cancel out, rho ~ 0.00, Cov ~ 0).
 * Act 3 (p = 0.680..1.010): Style-divergence regime (Q2/Q4 negative area dominates, rho = -0.85, Cov < 0).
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
    gold: '#f7b731',
    goldBright: '#fde68a',
    up: '#ef5350',
    down: '#26a69a',
    ivory: '#f8fafc',
    muted: '#64748b',
    slate: '#94a3b8',
    text: '#e2e8f0',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.42)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '把 $510880$ 与 $510050$ 的偏离量画进四象限，每个点与原点围出的矩形面积就是协方差贡献；危机同跌期散点落在第一、三象限，正面积占优（$\\rho=+0.76$）。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '进入风平浪静期后，两只基金各自随机波动，散点均匀分布在四个象限，正负矩形面积相互抵消，相关系数回落到 $\\rho\\approx 0$ 附近。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '到了风格分化期，两个标的此消彼长，散点集中到第二、四象限，负面积占据主导（$\\rho=-0.85$）；跨品种对冲必须动态跟踪这种时变协方差。'
    }
  ];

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

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function fillRectSafe(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.fillRect(x, y, w, h);
    }
  }

  function strokeRectSafe(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.strokeRect(x, y, w, h);
    }
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts);
    }
    var o = opts || {};
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    return { width: 60, height: 14 };
  }

  function drawPillBox(ctx, x, y, w, h, borderCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01 || w <= 0.5 || h <= 0.5) return;
    var r = Math.min(7, w * 0.5, h * 0.5);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    ctx.strokeStyle = borderCol || 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function fallbackGenBrownianCandles(n, opts) {
    var o = opts || {};
    var seed = (o.seed || 1501) >>> 0;
    function rand() {
      seed += 0x6D2B79F5;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function randn() {
      var u1 = Math.max(1e-9, rand());
      var u2 = rand();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }
    var s0 = o.start || 3.0;
    var s1 = o.end || s0;
    var vol = o.vol || 0.015;
    var logPath = [0];
    for (var i = 1; i <= n; i++) {
      logPath.push(logPath[i - 1] + vol * randn());
    }
    var targetLog = Math.log(s1 / s0);
    var driftAdj = targetLog - logPath[n];
    var out = [];
    for (var k = 0; k < n; k++) {
      var cPrev = s0 * Math.exp(logPath[k] + driftAdj * (k / n));
      var cNext = s0 * Math.exp(logPath[k + 1] + driftAdj * ((k + 1) / n));
      var open = cPrev * (1 + 0.12 * vol * randn());
      var close = cNext;
      var hi = Math.max(open, close) * (1 + Math.abs(0.42 * vol * randn()));
      var lo = Math.min(open, close) * (1 - Math.abs(0.42 * vol * randn()));
      out.push({ o: open, h: hi, l: lo, c: close });
    }
    return out;
  }

  function makeGbmSeries(n, opts) {
    if (typeof root.genBrownianCandles === 'function') {
      return root.genBrownianCandles(n, opts);
    }
    return fallbackGenBrownianCandles(n, opts);
  }

  function lerpCandles(a, b, t) {
    var out = [];
    for (var i = 0; i < a.length; i++) {
      out.push({
        o: lerp(a[i].o, b[i].o, t),
        h: lerp(a[i].h, b[i].h, t),
        l: lerp(a[i].l, b[i].l, t),
        c: lerp(a[i].c, b[i].c, t)
      });
    }
    return out;
  }

  function drawMiniCandles(ctx, candles, x, y, w, h) {
    if (typeof root.drawTVCandles === 'function') {
      root.drawTVCandles(ctx, candles, x, y, w, h, {
        upColor: C.up,
        downColor: C.down,
        gridLines: 2
      });
      return;
    }
    var lo = Infinity, hi = -Infinity;
    for (var i = 0; i < candles.length; i++) {
      if (candles[i].l < lo) lo = candles[i].l;
      if (candles[i].h > hi) hi = candles[i].h;
    }
    var pad = (hi - lo) * 0.1 || 0.02;
    lo -= pad;
    hi += pad;
    var step = w / candles.length;
    var bw = Math.max(2, step * 0.62);
    for (var k = 0; k < candles.length; k++) {
      var cd = candles[k];
      var cx = x + (k + 0.5) * step;
      var yHi = y + ((hi - cd.h) / (hi - lo)) * h;
      var yLo = y + ((hi - cd.l) / (hi - lo)) * h;
      var yOp = y + ((hi - cd.o) / (hi - lo)) * h;
      var yCl = y + ((hi - cd.c) / (hi - lo)) * h;
      var col = cd.c >= cd.o ? C.up : C.down;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, yHi);
      ctx.lineTo(cx, yLo);
      ctx.stroke();
      ctx.fillStyle = col;
      fillRectSafe(ctx, cx - bw * 0.5, Math.min(yOp, yCl), bw, Math.max(1.5, Math.abs(yCl - yOp)));
    }
  }

  root.SCENE_STUDIO['w-cov-quadrants'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var C880_B1 = makeGbmSeries(24, { start: 3.08, end: 2.82, vol: 0.015, seed: 1501 });
    var C050_B1 = makeGbmSeries(24, { start: 2.75, end: 2.48, vol: 0.016, seed: 1511 });
    var C880_B2 = makeGbmSeries(24, { start: 2.96, end: 2.98, vol: 0.014, seed: 1502 });
    var C050_B2 = makeGbmSeries(24, { start: 2.60, end: 2.58, vol: 0.014, seed: 1512 });
    var C880_B3 = makeGbmSeries(24, { start: 3.08, end: 2.81, vol: 0.015, seed: 1503 });
    var C050_B3 = makeGbmSeries(24, { start: 2.48, end: 2.74, vol: 0.016, seed: 1513 });

    var fhsData = data && data.fhs_6scenarios_real;
    var ptsPos = (fhsData && Array.isArray(fhsData.scenarios) && fhsData.scenarios.length >= 6)
      ? fhsData.scenarios.slice(0, 6).map(function (s) {
          return { x: s.r5_spot * 100, y: s.r5_50 * 100 };
        })
      : [
          { x: 2.04, y: 1.67 },
          { x: -0.09, y: -0.16 },
          { x: 2.61, y: -1.71 },
          { x: -0.05, y: 1.47 },
          { x: -0.95, y: 2.73 },
          { x: -4.99, y: -6.70 }
        ];

    var mx = 0, my = 0;
    for (var k = 0; k < ptsPos.length; k++) {
      mx += ptsPos[k].x;
      my += ptsPos[k].y;
    }
    mx /= ptsPos.length;
    my /= ptsPos.length;

    var ptsZero = [
      { x: 2.4, y: 2.3 },
      { x: -2.4, y: 2.3 },
      { x: 2.4, y: -2.3 },
      { x: -2.4, y: -2.3 },
      { x: 1.1, y: -1.1 },
      { x: -1.1, y: -1.1 }
    ];

    var ptsNeg = [
      { x: -3.8, y: 3.9 },
      { x: -2.0, y: 2.2 },
      { x: 2.5, y: -2.6 },
      { x: 3.9, y: -4.0 },
      { x: -1.1, y: 1.3 },
      { x: 1.4, y: -1.5 }
    ];

    var state = root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        fillRectSafe(ctx, 0, 0, w, h);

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

        // Morphs aligned to 3 beats: [0.00..0.34], [0.34..0.68], [0.68..1.01]
        var pB2 = easeInOutCubic(seg(p, 0.34, 0.44));
        var pB3 = easeInOutCubic(seg(p, 0.68, 0.78));

        // Left: Synchronized K-lines + Correlation Meter (x: 28..236)
        var tvX = 32;
        var tvW = 200;
        var tv1Y = 38;
        var tv2Y = 166;
        var tvH = 104;

        var c880 = lerpCandles(lerpCandles(C880_B1, C880_B2, pB2), C880_B3, pB3);
        var c050 = lerpCandles(lerpCandles(C050_B1, C050_B2, pB2), C050_B3, pB3);

        drawMiniCandles(ctx, c880, tvX, tv1Y + 20, tvW, tvH - 22);
        drawMiniCandles(ctx, c050, tvX, tv2Y + 20, tvW, tvH - 22);

        // Correlation Gauge Bar below K-lines (y: 294..376)
        var gaugeX = tvX + 8;
        var gaugeW = tvW - 16;
        var gaugeY = 336;
        var rhoVal = lerp(lerp(0.76, 0.0, pB2), -0.85, pB3);

        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(gaugeX, gaugeY);
        ctx.lineTo(gaugeX + gaugeW, gaugeY);
        ctx.stroke();

        var midGX = gaugeX + gaugeW * 0.5;
        ctx.strokeStyle = C.slate;
        ctx.beginPath();
        ctx.moveTo(midGX, gaugeY - 7);
        ctx.lineTo(midGX, gaugeY + 7);
        ctx.stroke();

        var rhoX = midGX + rhoVal * (gaugeW * 0.5);
        var fillX = Math.min(midGX, rhoX);
        var fillW = Math.abs(rhoX - midGX);
        ctx.fillStyle = rhoVal >= 0 ? 'rgba(239,83,80,0.68)' : 'rgba(38,166,154,0.68)';
        fillRectSafe(ctx, fillX, gaugeY - 5, fillW, 10);

        ctx.fillStyle = C.gold;
        ctx.beginPath();
        ctx.arc(rhoX, gaugeY, 5.5, 0, Math.PI * 2);
        ctx.fill();

        drawTag(ctx, '-1.0', gaugeX, gaugeY + 18, { size: 9.5, color: C.down, mono: true });
        drawTag(ctx, '0', midGX, gaugeY + 18, { size: 9.5, color: C.muted, mono: true });
        drawTag(ctx, '+1.0', gaugeX + gaugeW, gaugeY + 18, { size: 9.5, color: C.up, mono: true });
        ctx.restore();

        // Right: 4-Quadrant Covariance Area Plot (x: 280..744, y: 36..402)
        var qL = 290;
        var qR = 738;
        var qT = 36;
        var qB = 398;
        var qCx = (qL + qR) * 0.5;
        var qCy = (qT + qB) * 0.5;
        var scX = (qR - qL) * 0.45 / 6.0;
        var scY = (qB - qT) * 0.45 / 6.0;

        // Subtle quadrant tinting
        ctx.save();
        ctx.fillStyle = 'rgba(239,83,80,0.04)';
        fillRectSafe(ctx, qCx, qT, qR - qCx, qCy - qT);
        fillRectSafe(ctx, qL, qCy, qCx - qL, qB - qCy);
        ctx.fillStyle = 'rgba(38,166,154,0.04)';
        fillRectSafe(ctx, qL, qT, qCx - qL, qCy - qT);
        fillRectSafe(ctx, qCx, qCy, qR - qCx, qB - qCy);

        // Gridlines
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var gv = -4; gv <= 4; gv += 2) {
          if (gv === 0) continue;
          var gx = qCx + gv * scX;
          var gy = qCy - gv * scY;
          ctx.beginPath();
          ctx.moveTo(gx, qT);
          ctx.lineTo(gx, qB);
          ctx.moveTo(qL, gy);
          ctx.lineTo(qR, gy);
          ctx.stroke();
        }

        // Main Quadrant Axes
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(qL, qCy);
        ctx.lineTo(qR, qCy);
        ctx.moveTo(qCx, qT);
        ctx.lineTo(qCx, qB);
        ctx.stroke();

        // Corner Quadrant Labels
        drawTag(ctx, 'Q1 (+,+)', qR - 36, qT + 16, { size: 10, color: 'rgba(239,83,80,0.75)', mono: true });
        drawTag(ctx, 'Q3 (-,-)', qL + 36, qB - 14, { size: 10, color: 'rgba(239,83,80,0.75)', mono: true });
        drawTag(ctx, 'Q2 (-,+)', qL + 36, qT + 16, { size: 10, color: 'rgba(38,166,154,0.75)', mono: true });
        drawTag(ctx, 'Q4 (+,-)', qR - 36, qB - 14, { size: 10, color: 'rgba(38,166,154,0.75)', mono: true });
        ctx.restore();

        // Signed Covariance Rectangles & Scatter Dots
        var activePts = [];
        for (var i = 0; i < ptsPos.length; i++) {
          var dx1 = ptsPos[i].x - mx;
          var dy1 = ptsPos[i].y - my;
          var dx2 = ptsZero[i].x;
          var dy2 = ptsZero[i].y;
          var dx3 = ptsNeg[i].x;
          var dy3 = ptsNeg[i].y;
          var dx = lerp(lerp(dx1, dx2, pB2), dx3, pB3);
          var dy = lerp(lerp(dy1, dy2, pB2), dy3, pB3);
          activePts.push({ dx: dx, dy: dy });
        }

        for (var j = 0; j < activePts.length; j++) {
          var pt = activePts[j];
          var px = qCx + pt.dx * scX;
          var py = qCy - pt.dy * scY;
          var prod = pt.dx * pt.dy;
          var isPos = prod >= 0;
          var colRect = isPos ? 'rgba(239,83,80,0.22)' : 'rgba(38,166,154,0.22)';
          var colStroke = isPos ? 'rgba(239,83,80,0.68)' : 'rgba(38,166,154,0.68)';

          var rx = Math.min(qCx, px);
          var ry = Math.min(qCy, py);
          var rw = Math.abs(px - qCx);
          var rh = Math.abs(py - qCy);

          ctx.save();
          ctx.fillStyle = colRect;
          fillRectSafe(ctx, rx, ry, rw, rh);
          ctx.strokeStyle = colStroke;
          ctx.lineWidth = 1.1;
          strokeRectSafe(ctx, rx, ry, rw, rh);

          ctx.fillStyle = isPos ? C.up : C.down;
          ctx.beginPath();
          ctx.arc(px, py, 4.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        }

        // -----------------------------------------------------------------
        // OPAQUE PILLS DRAWN LAST
        // -----------------------------------------------------------------
        drawPillBox(ctx, tvX, tv1Y - 4, 86, 22, 'rgba(148,163,184,0.38)', 1);
        drawTag(ctx, '510880 (X)', tvX + 43, tv1Y + 7, { size: 10.2, color: C.ivory, mono: true });

        drawPillBox(ctx, tvX, tv2Y - 4, 86, 22, 'rgba(148,163,184,0.38)', 1);
        drawTag(ctx, '510050 (Y)', tvX + 43, tv2Y + 7, { size: 10.2, color: C.ivory, mono: true });

        var regimeBorder = pB3 > 0.5 ? 'rgba(38,166,154,0.62)' : (pB2 > 0.5 ? 'rgba(148,163,184,0.52)' : 'rgba(239,83,80,0.62)');
        drawPillBox(ctx, tvX, 294, tvW, 28, regimeBorder, 1);
        var rhoExpr = '$\\rho_{X,Y} = ' + (rhoVal >= 0 ? '+' : '') + rhoVal.toFixed(2) + '$';
        drawMathSafe(ctx, rhoExpr, tvX + tvW * 0.5, 308, {
          size: 11.5,
          color: rhoVal > 0.2 ? '#fda4af' : (rhoVal < -0.2 ? '#6ee7b7' : C.ivory),
          align: 'center',
          baseline: 'middle'
        });

        var statusLabel = pB3 > 0.5
          ? '风格分化期，负面积主导 $\\mathrm{Cov}(X,Y) < 0$'
          : (pB2 > 0.5
              ? '风平浪静期，正负抵消 $\\mathrm{Cov}(X,Y) \\approx 0$'
              : '危机同跌期，正面积主导 $\\mathrm{Cov}(X,Y) > 0$');
        drawPillBox(ctx, qCx - 148, 384, 296, 28, regimeBorder, 1);
        drawMathSafe(ctx, statusLabel, qCx, 398, {
          size: 11.2,
          color: C.ivory,
          align: 'center',
          baseline: 'middle'
        });

        ctx.restore();
      }
    });

    if (state) {
      var customBeats = SUBTITLES.map(function (s, idx) {
        return {
          idx: idx,
          p0: s.p0,
          p1: s.p1,
          t0: s.p0 * DURATION,
          t1: s.p1 * DURATION,
          text: s.text
        };
      });
      state.duration = DURATION;
      state.learningSubCues = customBeats;
      state.learningBeats = customBeats;
      state.subCues = customBeats;
      state.beats = customBeats;
      if (typeof state.setPresentationMode === 'function') {
        state.setPresentationMode(false);
      }
    }

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
