/**
 * Scene 19 (#w-rv5-close2close): 5日已实现波动率 RV_5 的 Close-to-Close 口径与年化折算
 * Section 2.2.1 — 3-Act, 24.0s Textbook-Grade Animation
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): 510880 5-day TV K-lines (2022-04-25..04-29) anchored at C_0 = 2.880431,
 *   highlighting Day 1 overnight gap (-1.1567%) between Close-to-Close (-4.5311%) and Open-to-Close (-3.3744%).
 * Act 2 (p = 0.340..0.680): Unfold r_1..r_5 into proportional variance blocks r_1^2..r_5^2 (sum = 0.00282817,
 *   Day 1 accounts for 72.6%).
 * Act 3 (p = 0.680..1.010): Square root RV_5 = 5.3181% and annualization factor sqrt(252/5) -> RV_ann = 37.75%.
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
    cyan: '#38bdf8',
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
      text: '计算 $5$ 日已实现波动率 $\\text{RV}_{5}$ 时，日收益率必须采用昨日收盘到今日收盘口径；以 $510880$ 首日为例，若只算日内开盘到收盘，就会漏掉 $-1.1567\\%$ 的隔夜跳空风险。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '将这 $5$ 天的 Close-to-Close 对数收益率分别平方再求和，总和为 $0.00282817$；其中首日暴跌的平方项 $r_{1}^2$ 一项就贡献了 $72.6\\%$ 的总方差。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '对方差之和开平方根，即得 $5$ 日已实现波动率 $\\text{RV}_{5}=5.3181\\%$；再乘以年化缩放因子 $\\sqrt{252/5}$，便得到可横向比较的年化波动率 $37.75\\%$。'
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

  function resolveRv5Data(data) {
    var rvData = (data && data.rv5_real_example) ? data.rv5_real_example : data;
    if (rvData && Array.isArray(rvData.closes) && rvData.closes.length >= 5) {
      return rvData;
    }
    return {
      ticker: '510880',
      date_0: '2022-04-22',
      C_0: 2.880431,
      dates: ['2022-04-25', '2022-04-26', '2022-04-27', '2022-04-28', '2022-04-29'],
      opens: [2.847306, 2.737687, 2.701568, 2.771094, 2.815998],
      highs: [2.858000, 2.752000, 2.768000, 2.814000, 2.852000],
      lows: [2.742000, 2.705000, 2.692000, 2.762000, 2.804000],
      closes: [2.752828, 2.719243, 2.757856, 2.801430, 2.839250]
    };
  }

  root.SCENE_STUDIO['w-rv5-close2close'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var rvData = resolveRv5Data(data);
    var ticker = rvData.ticker || '510880';
    var c0 = typeof rvData.C_0 === 'number' ? rvData.C_0 : 2.880431;
    var dates = rvData.dates || [];
    var opens = rvData.opens || [];
    var highs = rvData.highs || [];
    var lows = rvData.lows || [];
    var closes = rvData.closes || [];

    var rLog = [];
    var rPct = [];
    var r2 = [];
    var sumR2 = 0;
    var prevC = c0;
    for (var i = 0; i < 5; i++) {
      var ri = Math.log(closes[i] / prevC);
      rLog.push(ri);
      rPct.push(ri * 100);
      var ri2 = ri * ri;
      r2.push(ri2);
      sumR2 += ri2;
      prevC = closes[i];
    }
    var rv5Pct = Math.sqrt(sumR2) * 100;
    var rvAnnPct = rv5Pct * Math.sqrt(252 / 5);

    var candles = [];
    for (var k = 0; k < 5; k++) {
      candles.push({ o: opens[k], h: highs[k], l: lows[k], c: closes[k] });
    }

    var allP = [c0].concat(highs).concat(lows);
    var rawMin = Math.min.apply(null, allP);
    var rawMax = Math.max.apply(null, allP);
    var pPad = (rawMax - rawMin) * 0.18 || 0.04;
    var minP = rawMin - pPad;
    var maxP = rawMax + pPad;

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

        var pK = easeOutCubic(seg(p, 0.02, 0.24));
        var pGap = easeOutCubic(seg(p, 0.10, 0.18));
        var pSq = easeInOutCubic(seg(p, 0.35, 0.60));
        var pSqrt = easeOutCubic(seg(p, 0.68, 0.80));
        var pAnn = easeOutCubic(seg(p, 0.80, 0.94));

        // -----------------------------------------------------------------
        // 1. LEFT PANE: 510880 5-Day K-Lines + C_0 Overnight Gap
        // -----------------------------------------------------------------
        var kx = 66, ky = 44, kw = 286, kh = 324;
        var stepX = kw / 6; // C_0 + 5 days
        function priceY(v) {
          return ky + kh - ((v - minP) / (maxP - minP)) * kh;
        }

        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var g = 0; g <= 4; g++) {
          var pv = lerp(minP, maxP, g / 4);
          var py = priceY(pv);
          ctx.beginPath();
          ctx.moveTo(kx, py);
          ctx.lineTo(kx + kw, py);
          ctx.stroke();
          drawTag(ctx, pv.toFixed(2), kx - 8, py, { size: 9.5, color: C.muted, align: 'right', mono: true });
        }
        ctx.strokeStyle = C.axis;
        ctx.beginPath();
        ctx.moveTo(kx, ky);
        ctx.lineTo(kx, ky + kh);
        ctx.lineTo(kx + kw, ky + kh);
        ctx.stroke();

        // C_0 anchor dot & dashed reference line
        var c0X = kx + 0.5 * stepX;
        var c0Y = priceY(c0);
        ctx.strokeStyle = 'rgba(248,250,252,0.35)';
        setDashSafe(ctx, [4, 3]);
        ctx.beginPath();
        ctx.moveTo(c0X, c0Y);
        ctx.lineTo(kx + 1.5 * stepX, c0Y);
        ctx.stroke();
        setDashSafe(ctx, []);

        ctx.fillStyle = C.gold;
        ctx.beginPath();
        ctx.arc(c0X, c0Y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        drawTag(ctx, '04-22', c0X, ky + kh + 14, { size: 9.5, color: C.gold, mono: true });

        // Draw 5 candles
        var visN = Math.max(1, Math.round(lerp(1, 5, pK)));
        var bw = 20;
        for (var ci = 0; ci < visN; ci++) {
          var cd = candles[ci];
          var cx = kx + (ci + 1.5) * stepX;
          var yHi = priceY(cd.h);
          var yLo = priceY(cd.l);
          var yOp = priceY(cd.o);
          var yCl = priceY(cd.c);
          var col = cd.c >= cd.o ? C.up : C.down;

          ctx.strokeStyle = col;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx, yHi);
          ctx.lineTo(cx, yLo);
          ctx.stroke();

          ctx.fillStyle = col;
          fillRectSafe(ctx, cx - bw * 0.5, Math.min(yOp, yCl), bw, Math.max(2, Math.abs(yCl - yOp)));

          // Close-to-close connector from prevC to cd.c
          var prevX = kx + (ci + 0.5) * stepX;
          var prevY = ci === 0 ? c0Y : priceY(closes[ci - 1]);
          ctx.strokeStyle = 'rgba(56,189,248,0.68)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(cx, yCl);
          ctx.stroke();

          var dStr = (dates[ci] || '').slice(5) || ('D' + (ci + 1));
          drawTag(ctx, dStr, cx, ky + kh + 14, { size: 9.5, color: C.muted, mono: true });
        }

        // Highlight Day 1 overnight gap (C_0 -> Open_1)
        if (pGap > 0.05) {
          var d1X = kx + 1.5 * stepX;
          var yOpen1 = priceY(opens[0]);
          ctx.fillStyle = 'rgba(239,83,80,' + (0.24 * pGap).toFixed(3) + ')';
          fillRectSafe(ctx, c0X + 4, Math.min(c0Y, yOpen1), d1X - c0X - 8, Math.abs(yOpen1 - c0Y));
        }
        ctx.restore();

        // -----------------------------------------------------------------
        // 2. RIGHT PANE: r_i^2 Proportional Bars -> RV_5 -> RV_ann
        // -----------------------------------------------------------------
        var rx = 412, rw = 328;
        var barTop = 86;
        var rowH = 30;
        var maxBarW = 196;

        ctx.save();
        for (var bi = 0; bi < 5; bi++) {
          var ry = barTop + bi * rowH;
          var share = r2[bi] / sumR2;
          var bwSq = share * maxBarW * pSq;
          var isDay1 = bi === 0;

          drawMathSafe(ctx, '$r_{' + (bi + 1) + '}^2$', rx + 14, ry + 11, {
            size: 11, color: isDay1 ? C.up : C.slate, align: 'center', baseline: 'middle'
          });

          ctx.fillStyle = 'rgba(148,163,184,0.10)';
          fillRectSafe(ctx, rx + 36, ry + 3, maxBarW, 16);

          ctx.fillStyle = isDay1 ? C.up : C.cyan;
          fillRectSafe(ctx, rx + 36, ry + 3, bwSq, 16);

          if (pSq > 0.35) {
            drawTag(ctx, (share * 100).toFixed(1) + '%', rx + 36 + maxBarW + 10, ry + 11, {
              size: 10, color: isDay1 ? '#fda4af' : C.slate, align: 'left', mono: true
            });
          }
        }
        ctx.restore();

        // -----------------------------------------------------------------
        // OPAQUE PILLS DRAWN LAST
        // -----------------------------------------------------------------
        drawPillBox(ctx, kx + 8, ky + 6, 152, 22, 'rgba(148,163,184,0.38)', 1);
        drawTag(ctx, ticker + ' 5日收盘口径', kx + 84, ky + 17, { size: 10.5, color: C.ivory });

        if (pGap > 0.1) {
          drawPillBox(ctx, kx + 10, ky + 118, 244, 44, 'rgba(239,83,80,0.78)', pGap);
          ctx.save();
          ctx.globalAlpha = pGap;
          drawMathSafe(ctx, '首日隔夜跳空 $-1.1567\\%$', kx + 132, ky + 132, {
            size: 10.8, color: '#fecdd3', align: 'center', baseline: 'middle'
          });
          drawMathSafe(ctx, 'Close-to-Close $-4.5311\\%$ vs 日内 $-3.3744\\%$', kx + 132, ky + 150, {
            size: 9.6, color: C.ivory, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        drawPillBox(ctx, rx, 40, rw, 30, 'rgba(148,163,184,0.40)', 1);
        drawMathSafe(ctx, '日收益率平方和 $\\sum_{i=1}^{5} r_{i}^2 = 0.00282817$', rx + rw * 0.5, 55, {
          size: 11.2, color: C.ivory, align: 'center', baseline: 'middle'
        });

        if (pSqrt > 0.05) {
          drawPillBox(ctx, rx, 250, rw, 54, 'rgba(247,183,49,0.62)', pSqrt);
          ctx.save();
          ctx.globalAlpha = pSqrt;
          drawMathSafe(ctx, '5 日已实现波动率 $\\text{RV}_{5} = \\sqrt{0.00282817}$', rx + rw * 0.5, 267, {
            size: 11, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          drawTag(ctx, rv5Pct.toFixed(4) + '%', rx + rw * 0.5, 289, {
            size: 15, color: C.gold, mono: true
          });
          ctx.restore();
        }

        if (pAnn > 0.05) {
          drawPillBox(ctx, rx, 320, rw, 58, 'rgba(56,189,248,0.62)', pAnn);
          ctx.save();
          ctx.globalAlpha = pAnn;
          drawMathSafe(ctx, '年化折算 $\\text{RV}_{\\text{ann}} = \\text{RV}_{5} \\times \\sqrt{252/5}$', rx + rw * 0.5, 338, {
            size: 11, color: C.cyan, align: 'center', baseline: 'middle'
          });
          drawTag(ctx, rvAnnPct.toFixed(2) + '%', rx + rw * 0.5, 362, {
            size: 16, color: C.ivory, mono: true
          });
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
