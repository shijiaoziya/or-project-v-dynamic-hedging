/**
 * Scene 54 (#w-walkforward-timeline-oos): 9 折滚动微调与 538 日零泄漏样本外
 * 3-Act, 24.0s Mathematical Documentary Cinema (780x440, #060910, click-to-pause)
 *
 * Act 1 (0.000..0.340): Full 8-year timeline (2018-01-02 .. 2026-03-26, 1,995 trading days)
 *   with 84 aggregated 510880 TV K-lines and the 2024-01-02 Strict OOS wall dividing
 *   1,457d In-Sample from 538d Strict OOS.
 * Act 2 (0.340..0.680): 9 cascading expanding-window LoRA (r=8) training ribbons (Fold 1..9)
 *   step chronologically across 2018..2023, separated by crimson Purge(5d)+Embargo(1d) walls
 *   and 252-day rolling inference context.
 * Act 3 (0.680..1.010): At 2024-01-02 a padlock freezes LoRA weights for the 538-day Strict
 *   OOS holdout, streaming synchronized dual-asset 510880 + 510050 causal 5-day RV_5 forecasts
 *   and annualized RV_ann = RV_5 * sqrt(252/5) gauge.
 *
 * Registers: window.SCENE_STUDIO['w-walkforward-timeline-oos']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;
  var ANN_FACTOR = Math.sqrt(252 / 5);

  var C = {
    bg: '#060910',
    pillBg: 'rgba(8,13,24,0.96)',
    gold: '#f7b731',
    goldBright: '#fde68a',
    cyan: '#38bdf8',
    cyanBright: '#bae6fd',
    crimson: '#f43f5e',
    crimsonBright: '#fda4af',
    up: '#ef5350',
    down: '#26a69a',
    emerald: '#34d399',
    ivory: '#f8fafc',
    slate: '#94a3b8',
    muted: '#64748b',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.40)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '完整时间轴横跨 $2018\\text{-}01\\text{-}02$ 至 $2026\\text{-}03\\text{-}26$ 共 $1{,}995$ 个交易日，以 $2024\\text{-}01\\text{-}02$ 为界严格切分为 $1{,}457$ 日样本内训练区与 $538$ 日样本外留出集。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '样本内采用 $9$ 折扩展窗口滚动微调 LoRA（$r=8$），每折训练集与验证条带之间强制插入 $5$ 日 Purge 与 $1$ 日 Embargo 隔离墙，并以 $252$ 日滚动上下文对齐年度周期。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '跨越 $2024\\text{-}01\\text{-}02$ 后 LoRA 权重彻底锁定，每日 $14:57$ 截取最近 $252$ 日窗口输出 $510880$ 与 $510050$ 因果 $5$ 日波动率 $\\text{RV}_5$ 及年化标尺 $\\text{RV}_{\\text{ann}}$。'
    }
  ];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(p, a, b) { return b <= a ? (p >= b ? 1 : 0) : clamp01((p - a) / (b - a)); }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }
  function hash01(seed) { var s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123; return s - Math.floor(s); }

  function setDash(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr || []);
  }

  function drawPill(ctx, x, y, w, h, borderCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01 || w <= 0.5 || h <= 0.5) return;
    var r = Math.min(8, w * 0.5, h * 0.5);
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
    ctx.strokeStyle = borderCol || 'rgba(148,163,184,0.38)';
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.restore();
  }

  function drawText(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 10.0) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, o);
    }
    drawText(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    return null;
  }

  function drawPadlock(ctx, cx, cy, color, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, cy - 4, 5.2, Math.PI, 0, false);
    ctx.lineTo(cx + 5.2, cy);
    ctx.moveTo(cx - 5.2, cy - 4);
    ctx.lineTo(cx - 5.2, cy);
    ctx.stroke();

    ctx.fillStyle = C.pillBg;
    ctx.fillRect(cx - 7.5, cy, 15, 11);
    ctx.strokeRect(cx - 7.5, cy, 15, 11);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy + 5.2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function buildFallbackSeries() {
    var n = 200;
    var dates = [];
    var spot = [];
    var gbm = (typeof root.genBrownianCandles === 'function')
      ? root.genBrownianCandles(n, {
        start: 1.00, end: 1.556, vol: 0.017, seed: 51088054,
        shocks: [{ idx: 18, ret: -0.095 }, { idx: 53, ret: -0.108 }, { idx: 162, ret: 0.072 }, { idx: 165, ret: -0.054 }]
      })
      : null;
    var cur = 1.0;
    for (var i = 0; i < n; i++) {
      var yrFrac = 2018 + (i / (n - 1)) * 8.23;
      var yr = Math.min(2026, Math.floor(yrFrac));
      var mo = 1 + Math.min(11, Math.floor((yrFrac - yr) * 12));
      dates.push(yr + '-' + (mo < 10 ? '0' + mo : String(mo)) + '-02');
      cur = gbm ? clamp(gbm[i].c, 0.80, 1.62) : clamp(cur * Math.exp(0.002 + 0.012 * Math.sin(i * 0.4)), 0.80, 1.62);
      spot.push(cur);
    }
    spot[n - 1] = 1.556;
    var oosIdx = Math.floor(n * 0.738);
    dates[oosIdx] = '2024-01-02';
    return { dates: dates, nav_spot: spot, oos_start_sampled_idx: oosIdx };
  }

  function aggregateSpotCandles(spot, targetCount) {
    var n = spot.length;
    var count = Math.max(28, Math.min(targetCount || 84, n));
    var candles = [];
    var prevClose = spot[0];
    for (var k = 0; k < count; k++) {
      var i0 = Math.floor((k * n) / count);
      var i1 = Math.max(i0, Math.floor(((k + 1) * n) / count) - 1);
      if (k === count - 1) i1 = n - 1;
      var op = k === 0 ? spot[0] : prevClose;
      var cl = spot[i1];
      var hi = Math.max(op, cl), lo = Math.min(op, cl);
      for (var j = i0; j <= i1; j++) {
        if (spot[j] > hi) hi = spot[j];
        if (spot[j] < lo) lo = spot[j];
      }
      var spread = Math.max(0.003, Math.abs(cl - op) * 0.24);
      hi += spread * (0.28 + 0.82 * hash01(k * 7.3 + 11.1));
      lo = Math.max(0.76, lo - spread * (0.28 + 0.82 * hash01(k * 13.7 + 29.3)));
      candles.push({ o: op, h: hi, l: lo, c: cl });
      prevClose = cl;
    }
    return candles;
  }

  function buildOosDualForecasts(spot, oosIdx) {
    var n = spot.length;
    var stepDays = 1995 / Math.max(1, n - 1);
    var rets = [0];
    for (var i = 1; i < n; i++) {
      rets.push(Math.log(Math.max(1e-6, spot[i]) / Math.max(1e-6, spot[i - 1])));
    }
    var oosLen = Math.max(16, n - oosIdx);
    var rv5_880 = [], rv5_50 = [];
    var s880 = 2.05, s50 = 2.38;
    for (var k = 0; k < oosLen; k++) {
      var idx = Math.min(n - 1, oosIdx + k);
      var sumSq = 0, cnt = 0;
      for (var j = Math.max(1, idx - 3); j <= idx; j++) { sumSq += rets[j] * rets[j]; cnt++; }
      var rawRv5 = Math.sqrt((sumSq / Math.max(1, cnt)) * (5 / stepDays)) * 100;
      s880 = 0.68 * s880 + 0.32 * clamp(rawRv5, 1.05, 6.40);
      s50 = 0.66 * s50 + 0.34 * clamp(rawRv5 * (1.14 + 0.10 * Math.sin(k * 0.24 + 0.6)) + 0.22, 1.25, 7.10);
      rv5_880.push(s880);
      rv5_50.push(s50);
    }
    return { rv5_880: rv5_880, rv5_50: rv5_50 };
  }

  root.SCENE_STUDIO['w-walkforward-timeline-oos'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var raw = (data && data.backtest_replay_real && Array.isArray(data.backtest_replay_real.nav_spot) && data.backtest_replay_real.nav_spot.length > 20)
      ? data.backtest_replay_real
      : buildFallbackSeries();

    var spot = raw.nav_spot;
    var oosIdx = typeof raw.oos_start_sampled_idx === 'number' ? raw.oos_start_sampled_idx : Math.floor(spot.length * 0.738);
    var candles = aggregateSpotCandles(spot, 84);
    var oosFrac = oosIdx / Math.max(1, spot.length - 1);
    var dual = buildOosDualForecasts(spot, oosIdx);

    var stage = root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, tSec, p, st) {
        if (st) st.duration = DURATION;
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        var tlX = 56, tlW = 684;
        var oosX = tlX + oosFrac * tlW;
        var isW = oosX - tlX;
        var oosW = tlX + tlW - oosX;

        // Top Band: 510880 Aggregated TV K-lines (2018..2026)
        var kY = 66, kH = 110;
        var kRev = easeOutCubic(seg(p, 0.02, 0.25));
        var kCnt = Math.max(4, Math.round(kRev * candles.length));
        if (oosW > 0.5 && kH > 0.5) {
          ctx.fillStyle = 'rgba(56,189,248,0.06)';
          ctx.fillRect(oosX, kY, oosW, kH);
        }
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, candles.slice(0, kCnt), tlX, kY, tlW * (kCnt / candles.length), kH, {
            minPrice: 0.78, maxPrice: 1.66, gridLines: 3, compactWhenSparse: false,
            upColor: C.up, downColor: C.down
          });
        }

        // Year ticks along K-line bottom
        var years = ['2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026'];
        for (var yi = 0; yi < years.length; yi++) {
          var yx = tlX + (yi / 8.23) * tlW;
          drawText(ctx, years[yi], yx, kY + kH + 11, {
            size: 8.6, color: yi >= 6 ? C.cyanBright : C.muted, mono: true
          });
        }

        // Strict OOS Wall at 2024-01-02
        var wallP = easeOutCubic(seg(p, 0.14, 0.26));
        if (wallP > 0.02) {
          ctx.save();
          ctx.globalAlpha *= wallP;
          ctx.strokeStyle = C.crimson;
          ctx.lineWidth = 2.2;
          setDash(ctx, [5, 3]);
          ctx.beginPath();
          ctx.moveTo(oosX, kY - 4);
          ctx.lineTo(oosX, 396);
          ctx.stroke();
          setDash(ctx, []);
          ctx.restore();
        }

        // Act 2: 9-Fold Expanding-Window LoRA (r=8) + Purge(5d)/Embargo(1d)
        var act2In = easeOutCubic(seg(p, 0.33, 0.42));
        if (act2In > 0.01) {
          ctx.save();
          ctx.globalAlpha *= act2In;
          var fTop = 204, fStep = 21, fH = 14;
          for (var fi = 0; fi < 9; fi++) {
            var fp = easeOutCubic(seg(p, 0.35 + fi * 0.028, 0.41 + fi * 0.028));
            if (fp <= 0.01) continue;
            var fy = fTop + fi * fStep;
            var trainFrac = (2.8 + fi * 0.52) / 7.5;
            var trainW = Math.min(isW - 36, isW * trainFrac) * fp;
            var purgeW = 8;
            var valW = Math.max(12, (isW - trainW - purgeW) * 0.48);

            if (trainW > 0.5 && fH > 0.5) {
              ctx.fillStyle = 'rgba(247,183,49,0.28)';
              ctx.fillRect(tlX, fy, trainW, fH);
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.0;
              ctx.strokeRect(tlX, fy, trainW, fH);
            }
            if (purgeW > 0.5 && fH > 0.5 && fp > 0.5) {
              ctx.fillStyle = 'rgba(244,63,94,0.65)';
              ctx.fillRect(tlX + trainW + 1, fy, purgeW - 2, fH);
            }
            if (valW > 0.5 && fH > 0.5 && fp > 0.7) {
              ctx.fillStyle = 'rgba(56,189,248,0.28)';
              ctx.fillRect(tlX + trainW + purgeW, fy, valW, fH);
              ctx.strokeStyle = C.cyan;
              ctx.lineWidth = 1.0;
              ctx.strokeRect(tlX + trainW + purgeW, fy, valW, fH);
            }
            drawText(ctx, 'F' + (fi + 1), tlX - 14, fy + fH * 0.5, { size: 8.4, color: C.goldBright, mono: true });
          }
          ctx.restore();
        }

        // Act 3: Padlock Freeze + 538d Dual-Asset Causal RV_5 & RV_ann Stream
        var act3In = easeOutCubic(seg(p, 0.67, 0.76));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha *= act3In;
          drawPadlock(ctx, oosX, 206, C.emerald, act3In);

          var gx = oosX + 10, gy = 236, gw = tlX + tlW - gx, gh = 112;
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx, gy + gh);
          ctx.lineTo(gx + gw, gy + gh);
          ctx.stroke();

          var streamP = easeOutCubic(seg(p, 0.72, 0.94));
          var nS = dual.rv5_880.length;
          var cntS = Math.max(2, Math.round(streamP * nS));

          function sXY(idx, rv) {
            return {
              x: gx + (idx / Math.max(1, nS - 1)) * gw,
              y: gy + gh - clamp01((rv - 0.8) / 6.6) * gh
            };
          }

          // 510050 RV5 (cyan)
          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (var i50 = 0; i50 < cntS; i50++) {
            var p50 = sXY(i50, dual.rv5_50[i50]);
            if (i50 === 0) ctx.moveTo(p50.x, p50.y);
            else ctx.lineTo(p50.x, p50.y);
          }
          ctx.stroke();

          // 510880 RV5 (gold)
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          for (var i88 = 0; i88 < cntS; i88++) {
            var p88 = sXY(i88, dual.rv5_880[i88]);
            if (i88 === 0) ctx.moveTo(p88.x, p88.y);
            else ctx.lineTo(p88.x, p88.y);
          }
          ctx.stroke();

          var cur880 = dual.rv5_880[cntS - 1];
          var curAnn = cur880 * ANN_FACTOR;
          drawPill(ctx, gx, 362, gw, 34, 'rgba(52,211,153,0.58)', 1);
          drawMathSafe(ctx, '$\\text{RV}_5=' + cur880.toFixed(2) + '\\% \\implies \\text{RV}_{\\text{ann}}=' + curAnn.toFixed(1) + '\\%$', gx + gw * 0.5, 379, {
            size: 9.2, color: C.emerald, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // --- OPAQUE PILLS DRAWN LAST (ZERO OVERLAPS) ---
        drawPill(ctx, tlX, 26, 250, 24, 'rgba(247,183,49,0.52)', 1);
        drawMathSafe(ctx, '样本内 $1{,}457$ 日 ($2018\\text{--}2023$)', tlX + 125, 38, {
          size: 10.0, color: C.goldBright, align: 'center', baseline: 'middle'
        });

        drawPill(ctx, oosX + 8, 26, oosW - 8, 24, 'rgba(56,189,248,0.55)', 1);
        drawMathSafe(ctx, '严格 OOS $538$ 日', oosX + 4 + oosW * 0.5, 38, {
          size: 9.8, color: C.cyanBright, align: 'center', baseline: 'middle'
        });

        if (act2In > 0.15) {
          drawPill(ctx, tlX, 394, 340, 22, 'rgba(244,63,94,0.52)', act2In);
          drawText(ctx, '9 折扩展微调 · Purge(5d)+Embargo(1d) · 252 日窗', tlX + 170, 405, {
            size: 9.0, color: C.crimsonBright, alpha: act2In
          });
        }

        ctx.restore();
      }
    });

    if (stage) {
      stage.duration = DURATION;
      var threeBeats = SUBTITLES.map(function (sb, idx) {
        return {
          idx: idx,
          p0: sb.p0,
          p1: sb.p1,
          t0: sb.p0 * DURATION,
          t1: Math.min(1.0, sb.p1) * DURATION,
          text: sb.text
        };
      });
      stage.learningBeats = threeBeats;
      stage.beats = threeBeats;
      stage.learningSubCues = threeBeats;
      stage.subCues = threeBeats;
    }

    return stage;
  };
})(typeof window !== 'undefined' ? window : globalThis);
