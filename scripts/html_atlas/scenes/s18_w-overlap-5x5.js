/**
 * Scene 18 (#w-overlap-5x5): 5日重叠窗口的 MA(4) 伪自相关与 Purge/Embargo 防泄漏隔离带
 * Section 2.1.4 — 3-Act, 24.0s Textbook-Grade Animation
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): Top-left 24-day TV K-lines; Window t [14..18] & t+1 [15..19] share 4 days.
 * Act 2 (p = 0.340..0.680): Right 5x5 covariance grid lights up 4 diagonal sigma_0^2 cells (rho_1 = 4/5 = 0.80).
 * Act 3 (p = 0.680..1.010): Bottom aligned TV K-lines split Train | Purge (5d) + Embargo (1d) | Test.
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
    cyan: '#38bdf8',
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
      text: '观察连续滚动的 $5$ 日收益窗口，第 $t$ 期窗口与顺延一天的第 $t+1$ 期窗口之间，整整共享了中间连续 $4$ 个完全相同的交易日。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '展开 $5\\times 5$ 交叉协方差网格可以发现，即使每日涨跌彼此独立，这 $4$ 个重叠日也会点亮 $4$ 个 $\\sigma_{0}^2$ 项（其余 $21$ 项为零），人为造出 $\\rho_{1}=4/5=0.80$ 的伪自相关。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '若直接在相邻样本间切分训练与测试集，重叠标签会把未来信息带入训练；因此必须在交界处剔除 $5$ 天重叠样本（$\\text{Purge}$）并加设 $1$ 天隔离带（$\\text{Embargo}$）。'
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

  function easeOutCubic(t) {
    var u = 1 - clamp01(t);
    return 1 - u * u * u;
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

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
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

  function fallbackGBM(n, startP, vol, seed) {
    var out = [];
    var s = seed || 1801;
    function rnd() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return (s + 0.5) / 4294967296;
    }
    var prev = startP;
    for (var i = 0; i < n; i++) {
      var u1 = Math.max(1e-6, rnd()), u2 = rnd();
      var z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      var o = prev * (1 + (rnd() - 0.5) * 0.004);
      var c = o * Math.exp(vol * z);
      var sp = Math.abs(c - o) * 0.45 + o * vol * 0.55;
      out.push({ o: o, h: Math.max(o, c) + sp, l: Math.min(o, c) - sp, c: c });
      prev = c;
    }
    return out;
  }

  function buildCandles(n, opts, seed) {
    if (typeof root.genBrownianCandles === 'function') {
      return root.genBrownianCandles(n, opts);
    }
    return fallbackGBM(n, opts.start || 2.95, opts.vol || 0.015, seed);
  }

  function priceBounds(candles) {
    var lo = Infinity, hi = -Infinity;
    for (var i = 0; i < candles.length; i++) {
      if (candles[i].l < lo) lo = candles[i].l;
      if (candles[i].h > hi) hi = candles[i].h;
    }
    var pad = (hi - lo) * 0.14 || 0.04;
    return { minP: lo - pad, maxP: hi + pad };
  }

  function drawCandlesFallback(ctx, candles, x, y, w, h, bounds) {
    var step = w / candles.length;
    var bw = Math.max(2, step * 0.62);
    for (var i = 0; i < candles.length; i++) {
      var cd = candles[i];
      var cx = x + (i + 0.5) * step;
      var yHi = y + h - ((cd.h - bounds.minP) / (bounds.maxP - bounds.minP)) * h;
      var yLo = y + h - ((cd.l - bounds.minP) / (bounds.maxP - bounds.minP)) * h;
      var yOp = y + h - ((cd.o - bounds.minP) / (bounds.maxP - bounds.minP)) * h;
      var yCl = y + h - ((cd.c - bounds.minP) / (bounds.maxP - bounds.minP)) * h;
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

  root.SCENE_STUDIO['w-overlap-5x5'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var TOP_CANDLES = buildCandles(24, {
      start: 2.92,
      targetRet: 0.035,
      vol: 0.014,
      seed: 201805,
      shocks: [{ idx: 15, ret: -0.022 }, { idx: 17, ret: 0.024 }, { idx: 18, ret: -0.018 }]
    }, 201805);
    var topBounds = priceBounds(TOP_CANDLES);

    var BOT_CANDLES = buildCandles(28, {
      start: 2.88,
      targetRet: 0.055,
      vol: 0.013,
      seed: 201828,
      shocks: [{ idx: 14, ret: -0.019 }, { idx: 21, ret: 0.021 }]
    }, 201828);
    var botBounds = priceBounds(BOT_CANDLES);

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

        // 3-Act timelines
        var pSlide = easeInOutCubic(seg(p, 0.05, 0.28));
        var pMat = easeOutCubic(seg(p, 0.35, 0.62));
        var pPurge = easeInOutCubic(seg(p, 0.69, 0.90));

        // -----------------------------------------------------------------
        // 1. TOP-LEFT PANE: Sliding 5-Day Windows (t & t+1)
        // -----------------------------------------------------------------
        var kx = 54, ky = 34, kw = 344, kh = 158;
        var stepX = kw / TOP_CANDLES.length;

        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var gi = 0; gi <= 3; gi++) {
          var gy = ky + (kh * gi) / 3;
          ctx.beginPath();
          ctx.moveTo(kx, gy);
          ctx.lineTo(kx + kw, gy);
          ctx.stroke();
          var pv = lerp(topBounds.maxP, topBounds.minP, gi / 3);
          drawTag(ctx, pv.toFixed(2), kx - 6, gy, { size: 9, color: C.muted, align: 'right', mono: true });
        }
        ctx.strokeStyle = C.axis;
        ctx.beginPath();
        ctx.moveTo(kx, ky);
        ctx.lineTo(kx, ky + kh);
        ctx.lineTo(kx + kw, ky + kh);
        ctx.stroke();

        // Highlight 4 shared days [15..18]
        if (pSlide > 0.1) {
          ctx.fillStyle = 'rgba(247,183,49,' + (0.18 * pSlide).toFixed(3) + ')';
          fillRectSafe(ctx, kx + 15 * stepX, ky, 4 * stepX, kh);
        }

        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, TOP_CANDLES, kx, ky, kw, kh, {
            minP: topBounds.minP, maxP: topBounds.maxP, upColor: C.up, downColor: C.down
          });
        } else {
          drawCandlesFallback(ctx, TOP_CANDLES, kx, ky, kw, kh, topBounds);
        }

        // Window t bracket [14..18]
        var w1X = kx + 14 * stepX;
        var w1W = 5 * stepX;
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 2;
        strokeRectSafe(ctx, w1X, ky + 6, w1W, kh - 14);

        // Window t+1 bracket slides from 14 to 15
        var w2Start = lerp(14, 15, pSlide);
        var w2X = kx + w2Start * stepX;
        ctx.strokeStyle = C.cyan;
        ctx.lineWidth = 2;
        setDashSafe(ctx, [4, 3]);
        strokeRectSafe(ctx, w2X, ky + 14, w1W, kh - 20);
        setDashSafe(ctx, []);
        ctx.restore();

        // -----------------------------------------------------------------
        // 2. RIGHT PANE: 5x5 Covariance Matrix (x: 454..734, y: 56..336)
        // -----------------------------------------------------------------
        var mx = 468, my = 64, cell = 48;
        var colLabels = ['r_{t-1}', 'r_{t-2}', 'r_{t-3}', 'r_{t-4}', 'r_{t-5}'];
        var rowLabels = ['r_{t}', 'r_{t-1}', 'r_{t-2}', 'r_{t-3}', 'r_{t-4}'];

        ctx.save();
        for (var c = 0; c < 5; c++) {
          drawMathSafe(ctx, '$' + colLabels[c] + '$', mx + (c + 0.5) * cell, my - 14, {
            size: 10.5, color: c < 4 ? C.goldBright : C.muted, align: 'center', baseline: 'middle'
          });
        }
        for (var r = 0; r < 5; r++) {
          drawMathSafe(ctx, '$' + rowLabels[r] + '$', mx - 20, my + (r + 0.5) * cell, {
            size: 10.5, color: r > 0 ? C.cyan : C.muted, align: 'center', baseline: 'middle'
          });
        }

        for (var ri = 0; ri < 5; ri++) {
          for (var ci = 0; ci < 5; ci++) {
            var cx = mx + ci * cell;
            var cy = my + ri * cell;
            // Overlap pairs: row r_{t-1}..r_{t-4} (ri=1..4) with col r_{t-1}..r_{t-4} (ci=0..3) where ri - 1 === ci
            var isDiagOverlap = (ri >= 1 && ci === ri - 1);
            var cellProg = isDiagOverlap ? clamp01((pMat - (ci * 0.16)) / 0.32) : 0;

            if (isDiagOverlap && cellProg > 0.01) {
              ctx.fillStyle = 'rgba(247,183,49,' + (0.28 * cellProg).toFixed(3) + ')';
              fillRectSafe(ctx, cx + 2, cy + 2, cell - 4, cell - 4);
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.6;
              strokeRectSafe(ctx, cx + 2, cy + 2, cell - 4, cell - 4);
              drawMathSafe(ctx, '$\\sigma_{0}^2$', cx + cell * 0.5, cy + cell * 0.5, {
                size: 12, color: C.goldBright, align: 'center', baseline: 'middle'
              });
            } else {
              ctx.fillStyle = 'rgba(15,23,42,0.55)';
              fillRectSafe(ctx, cx + 2, cy + 2, cell - 4, cell - 4);
              ctx.strokeStyle = 'rgba(148,163,184,0.22)';
              ctx.lineWidth = 1;
              strokeRectSafe(ctx, cx + 2, cy + 2, cell - 4, cell - 4);
              if (pMat > 0.25) {
                drawTag(ctx, '0', cx + cell * 0.5, cy + cell * 0.5, {
                  size: 10.5, color: 'rgba(100,116,139,0.75)', mono: true
                });
              }
            }
          }
        }
        ctx.restore();

        // -----------------------------------------------------------------
        // 3. BOTTOM-LEFT PANE: Purge (5d) + Embargo (1d) Isolation Buffer
        // -----------------------------------------------------------------
        var bx = 54, by = 228, bw = 344, bh = 152;
        var bStep = bw / BOT_CANDLES.length;

        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx, by + bh);
        ctx.lineTo(bx + bw, by + bh);
        ctx.stroke();

        // Train [0..12], Purge [13..17], Embargo [18], Test [19..27]
        if (pPurge > 0.01) {
          ctx.fillStyle = 'rgba(38,166,154,' + (0.12 * pPurge).toFixed(3) + ')';
          fillRectSafe(ctx, bx, by, 13 * bStep, bh);

          ctx.fillStyle = 'rgba(239,83,80,' + (0.20 * pPurge).toFixed(3) + ')';
          fillRectSafe(ctx, bx + 13 * bStep, by, 5 * bStep, bh);

          ctx.fillStyle = 'rgba(247,183,49,' + (0.22 * pPurge).toFixed(3) + ')';
          fillRectSafe(ctx, bx + 18 * bStep, by, 1 * bStep, bh);

          ctx.fillStyle = 'rgba(56,189,248,' + (0.12 * pPurge).toFixed(3) + ')';
          fillRectSafe(ctx, bx + 19 * bStep, by, 9 * bStep, bh);
        }

        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, BOT_CANDLES, bx, by, bw, bh, {
            minP: botBounds.minP, maxP: botBounds.maxP, upColor: C.up, downColor: C.down
          });
        } else {
          drawCandlesFallback(ctx, BOT_CANDLES, bx, by, bw, bh, botBounds);
        }

        if (pPurge > 0.1) {
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          ctx.moveTo(bx + 13 * bStep, by);
          ctx.lineTo(bx + 13 * bStep, by + bh);
          ctx.moveTo(bx + 19 * bStep, by);
          ctx.lineTo(bx + 19 * bStep, by + bh);
          ctx.stroke();
          setDashSafe(ctx, []);
        }
        ctx.restore();

        // -----------------------------------------------------------------
        // OPAQUE PILLS DRAWN LAST
        // -----------------------------------------------------------------
        drawPillBox(ctx, kx + 8, ky + 6, 174, 22, 'rgba(247,183,49,0.52)', 1);
        drawMathSafe(ctx, '窗口 $t$ 与 $t+1$ 重叠 $4$ 天', kx + 95, ky + 17, {
          size: 10.5, color: C.goldBright, align: 'center', baseline: 'middle'
        });

        drawPillBox(ctx, mx - 12, 318, 264, 32, 'rgba(247,183,49,0.62)', Math.max(0.35, pMat));
        drawMathSafe(ctx, '$\\rho_{1} = \\frac{4\\sigma_{0}^2}{5\\sigma_{0}^2} = 0.80\\;(\\text{MA}(4))$', mx + 120, 334, {
          size: 12, color: C.goldBright, align: 'center', baseline: 'middle'
        });

        drawPillBox(ctx, mx - 12, 362, 264, 30, 'rgba(148,163,184,0.42)', 1);
        drawTag(ctx, '25 项中 4 项同日重叠，21 项为零', mx + 120, 377, { size: 10.5, color: C.ivory });

        if (pPurge > 0.1) {
          var bPillY = by - 14;
          drawPillBox(ctx, bx + 4, bPillY, 64, 22, 'rgba(38,166,154,0.58)', pPurge);
          ctx.save();
          ctx.globalAlpha = pPurge;
          drawTag(ctx, '训练集', bx + 36, bPillY + 11, { size: 10, color: '#6ee7b7' });
          ctx.restore();

          var purgePillX = bx + 8.8 * bStep;
          drawPillBox(ctx, purgePillX, bPillY, 114, 22, 'rgba(239,83,80,0.72)', pPurge);
          ctx.save();
          ctx.globalAlpha = pPurge;
          drawTag(ctx, 'Purge 5d + Embargo 1d', purgePillX + 57, bPillY + 11, { size: 9.2, color: '#fecdd3' });
          ctx.restore();

          var testPillX = bx + 20.5 * bStep;
          drawPillBox(ctx, testPillX, bPillY, 76, 22, 'rgba(56,189,248,0.68)', pPurge);
          ctx.save();
          ctx.globalAlpha = pPurge;
          drawTag(ctx, '样本外测试', testPillX + 38, bPillY + 11, { size: 10, color: C.cyan });
          ctx.restore();
        }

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
