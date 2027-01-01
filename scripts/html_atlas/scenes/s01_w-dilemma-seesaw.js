/**
 * Scene 01 (#w-dilemma-seesaw): 1 亿元红利底仓的两难困境与动态对冲
 * 3-Act, 24.0s Textbook Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Beat 1 (0.00..0.34): 510880 naked spot trajectory (2018-2026), -23.63% (2018) & -17.13% (2020) drawdowns, Sharpe 0.412.
 * Beat 2 (0.34..0.68): Dynamic overlay (IH short <= 0, 50ETF put >= 0) activates only on 16.6% high-risk days, compressing 2020 DD to -9.38%.
 * Beat 3 (0.68..1.01): Full 8-year terminal comparison: 1.56亿 -> 1.94亿, Sharpe 0.412 -> 0.614.
 *
 * Registers: window.SCENE_STUDIO['w-dilemma-seesaw']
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
    spot: '#f7b731',
    hedged: '#f8fafc',
    fut: '#38bdf8',
    put: '#a78bfa',
    up: '#ef5350',
    down: '#26a69a',
    emerald: '#34d399',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.38)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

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

  function safeFillRect(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.fillRect(x, y, w, h);
    }
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 11.5) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, opts);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, opts);
    }
  }

  function drawPill(ctx, x, y, w, h, borderCol, alpha, fillCol) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01 || w <= 1 || h <= 1) return;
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
    ctx.fillStyle = fillCol || C.pillBg;
    ctx.fill();
    if (borderCol) {
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function extractYearMarkers(dates) {
    var markers = [];
    var seen = {};
    for (var i = 0; i < dates.length; i++) {
      var yr = String(dates[i]).slice(0, 4);
      if (!seen[yr]) {
        seen[yr] = true;
        markers.push({ year: yr, idx: i });
      }
    }
    return markers;
  }

  function extractActiveWindows(xFut, xPut) {
    var wins = [];
    var inWin = false;
    var start = 0;
    for (var i = 0; i < xFut.length; i++) {
      var act = Math.abs(xFut[i] || 0) + Math.abs(xPut[i] || 0) > 0.01;
      if (act && !inWin) {
        inWin = true;
        start = i;
      } else if (!act && inWin) {
        inWin = false;
        wins.push([start, i - 1]);
      }
    }
    if (inWin) wins.push([start, xFut.length - 1]);
    return wins;
  }

  function buildMonthlyCandles(dates, navSeries) {
    var candles = [];
    var i = 0;
    var n = dates.length;
    while (i < n) {
      var ym = String(dates[i]).slice(0, 7);
      var startIdx = i;
      var op = i > 0 ? navSeries[i - 1] : navSeries[i];
      var hi = Math.max(op, navSeries[i]);
      var lo = Math.min(op, navSeries[i]);
      var cl = navSeries[i];
      i++;
      while (i < n && String(dates[i]).slice(0, 7) === ym) {
        var v = navSeries[i];
        if (v > hi) hi = v;
        if (v < lo) lo = v;
        cl = v;
        i++;
      }
      candles.push({ ym: ym, startIdx: startIdx, endIdx: i - 1, o: op, h: hi, l: lo, c: cl });
    }
    return candles;
  }

  function buildCandlesFromMonthlyOhlc(dates, ymList, ohlcArr) {
    var ymRange = {};
    for (var i = 0; i < dates.length; i++) {
      var ym = String(dates[i]).slice(0, 7);
      if (!ymRange[ym]) {
        ymRange[ym] = { startIdx: i, endIdx: i };
      } else {
        ymRange[ym].endIdx = i;
      }
    }
    var nDates = Math.max(1, dates.length);
    var mLen = Math.max(1, ymList.length);
    var out = [];
    for (var k = 0; k < ymList.length; k++) {
      var key = String(ymList[k]).slice(0, 7);
      var rng = ymRange[key];
      var sIdx = rng ? rng.startIdx : Math.round((k / mLen) * (nDates - 1));
      var eIdx = rng ? rng.endIdx : sIdx;
      var bar = ohlcArr[k] || [1, 1, 1, 1];
      out.push({
        ym: key,
        startIdx: sIdx,
        endIdx: eIdx,
        o: Number(bar[0]),
        h: Number(bar[1]),
        l: Number(bar[2]),
        c: Number(bar[3])
      });
    }
    return out;
  }

  function findPeakActiveInDateRange(dates, xFut, xPut, startPrefix, endPrefix) {
    var bestIdx = -1;
    var bestVal = -1;
    for (var i = 0; i < dates.length; i++) {
      var d = String(dates[i]);
      if (d >= startPrefix && d <= endPrefix) {
        var mag = Math.abs(xFut[i] || 0) + Math.abs(xPut[i] || 0);
        if (mag > bestVal) {
          bestVal = mag;
          bestIdx = i;
        }
      }
    }
    return { idx: bestIdx, val: bestVal };
  }

  function findMinInDateRange(dates, arr, startPrefix, endPrefix) {
    var bestIdx = -1;
    var bestVal = Infinity;
    for (var i = 0; i < dates.length; i++) {
      var d = String(dates[i]);
      if (d >= startPrefix && d <= endPrefix) {
        if (arr[i] < bestVal) {
          bestVal = arr[i];
          bestIdx = i;
        }
      }
    }
    return { idx: bestIdx, val: bestVal };
  }

  root.SCENE_STUDIO['w-dilemma-seesaw'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var raw = (data && data.backtest_replay_real) ? data.backtest_replay_real : {};
    var dates = Array.isArray(raw.dates) && raw.dates.length ? raw.dates : ['2018-01-02', '2026-03-26'];
    var navSpot = Array.isArray(raw.nav_spot) && raw.nav_spot.length === dates.length ? raw.nav_spot : [1.0, 1.56];
    var navHedged = Array.isArray(raw.nav_hedged) && raw.nav_hedged.length === dates.length
      ? raw.nav_hedged
      : (Array.isArray(raw.nav_model) && raw.nav_model.length === dates.length ? raw.nav_model : [1.0, 1.94]);
    var xFut = Array.isArray(raw.x_fut) && raw.x_fut.length === dates.length ? raw.x_fut : [0, 0];
    var xPut = Array.isArray(raw.x_put) && raw.x_put.length === dates.length ? raw.x_put : [0, 0];

    var N = dates.length;
    var yearMarkers = extractYearMarkers(dates);
    var activeWindows = extractActiveWindows(xFut, xPut);

    var mo = raw.monthly_ohlc;
    var hasMonthlyOhlc = !!(mo && Array.isArray(mo.ym) && mo.ym.length &&
      Array.isArray(mo.spot) && mo.spot.length === mo.ym.length &&
      Array.isArray(mo.model) && mo.model.length === mo.ym.length);

    var spotCandles = hasMonthlyOhlc
      ? buildCandlesFromMonthlyOhlc(dates, mo.ym, mo.spot)
      : buildMonthlyCandles(dates, navSpot);

    var modelCandles = hasMonthlyOhlc
      ? buildCandlesFromMonthlyOhlc(dates, mo.ym, mo.model)
      : buildMonthlyCandles(dates, navHedged);

    var m2018 = findMinInDateRange(dates, navSpot, '2018-06', '2019-01');
    var m2020 = findMinInDateRange(dates, navSpot, '2020-02', '2020-04');
    var m2024 = findPeakActiveInDateRange(dates, xFut, xPut, '2024-09', '2024-11');
    if (m2018.idx < 0) m2018.idx = Math.floor(N * 0.12);
    if (m2020.idx < 0) m2020.idx = Math.floor(N * 0.28);
    if (m2024.idx < 0) m2024.idx = Math.floor(N * 0.82);

    var endSpotVal = spotCandles.length ? spotCandles[spotCandles.length - 1].c : navSpot[N - 1];
    var endHedgedVal = modelCandles.length ? modelCandles[modelCandles.length - 1].c : navHedged[N - 1];
    var endSpotStr = endSpotVal.toFixed(2) + '亿';
    var endHedgedStr = endHedgedVal.toFixed(2) + '亿';
    var deltaVStr = '+' + (endHedgedVal - endSpotVal).toFixed(2) + '亿';

    var KEYFRAMES = [
      { p: 0.00, cx: 390, cy: 220, zoom: 1.0 },
      { p: 1.00, cx: 390, cy: 220, zoom: 1.0 }
    ];

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.340,
        text: '由于制度锁仓无法卖出 $1$ 亿元红利底仓（$510880$），单纯裸持在 $2018$ 年熊市与 $2020$ 年疫情冲击下分别深撤 $-23.63\\%$ 与 $-17.13\\%$，全周期夏普比率仅为 $0.412$。'
      },
      {
        p0: 0.340, p1: 0.680,
        text: '引入上证 $50$ 股指期货空头（$x_{fut}\\le 0$）与 $50$ETF 认沽期权（$x_{put}\\ge 0$）后，系统仅在 $16.6\\%$ 的高风险交易日开启防御，平时静默收息，将 $2020$ 年回撤压低至 $-9.38\\%$。'
      },
      {
        p0: 0.680, p1: 1.010,
        text: '走完 $2018\\text{--}2026$ 年全部 $1{,}995$ 个交易日，动态对冲将期末净值从 $' + endSpotVal.toFixed(2) + '$ 亿元提升至 $' + endHedgedVal.toFixed(2) + '$ 亿元，夏普比率从 $0.412$ 跃升至 $0.614$。'
      }
    ];

    var state = root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, KEYFRAMES, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // Beat 1 (0.00..0.34): Naked 510880 draws across 2018..2026
        // Beat 2 (0.34..0.68): Dynamic hedge trajectory + bottom thrusters draw across 2018..2026
        // Beat 3 (0.68..1.01): Both complete + terminal comparison bracket & Sharpe jump
        var spotProg = easeInOutCubic(seg(p, 0.02, 0.31));
        var spotMaxIdx = Math.max(1, Math.min(N - 1, Math.round(spotProg * (N - 1))));

        var hedgeProg = p < 0.34 ? 0 : easeOutCubic(seg(p, 0.35, 0.66));
        var hedgeMaxIdx = p < 0.34 ? -1 : Math.max(1, Math.min(N - 1, Math.round(hedgeProg * (N - 1))));
        if (p >= 0.68) hedgeMaxIdx = N - 1;

        var finaleAlpha = easeOutCubic(seg(p, 0.70, 0.80));

        // Impact FX timing in Beat 1 (2018 & 2020 crash)
        var frac18 = m2018.idx / Math.max(1, N - 1);
        var frac20 = m2020.idx / Math.max(1, N - 1);
        var fx18 = p < 0.34 ? seg(spotProg, frac18 - 0.015, frac18 + 0.10) : 0;
        var fx20 = p < 0.34 ? seg(spotProg, frac20 - 0.015, frac20 + 0.10) : 0;
        var imp18 = (fx18 > 0 && fx18 < 1) ? Math.sin(fx18 * Math.PI) : 0;
        var imp20 = (fx20 > 0 && fx20 < 1) ? Math.sin(fx20 * Math.PI) : 0;
        var shakeImpulse = Math.max(imp18, imp20);

        var shake = null;
        if (shakeImpulse > 0.01 && typeof root.applyImpactShake === 'function') {
          shake = root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 2.6, freq: 42 });
        }

        // 2-Pane TradingView Layout strictly inside safe zone x=[24, 756], y=[22, 418]
        var TOP = { x: 64, y: 54, w: 622, h: 210 };
        var BOT = { x: 64, y: 288, w: 622, h: 108 };

        var navMin = 0.74;
        var navMax = 2.24;
        var posMin = -0.85;
        var posMax = 0.72;

        function xAt(idx) {
          if (N <= 1) return TOP.x;
          return TOP.x + (idx / (N - 1)) * TOP.w;
        }
        function yTop(val) {
          return TOP.y + TOP.h - ((val - navMin) / (navMax - navMin)) * TOP.h;
        }
        function yBot(val) {
          return BOT.y + BOT.h - ((val - posMin) / (posMax - posMin)) * BOT.h;
        }

        // 1. Year gridlines & X-axis labels
        for (var yi = 0; yi < yearMarkers.length; yi++) {
          var ym = yearMarkers[yi];
          var gx = xAt(ym.idx);
          ctx.save();
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(gx, TOP.y);
          ctx.lineTo(gx, TOP.y + TOP.h);
          ctx.moveTo(gx, BOT.y);
          ctx.lineTo(gx, BOT.y + BOT.h);
          ctx.stroke();
          ctx.restore();

          drawTag(ctx, ym.year, gx, BOT.y + BOT.h + 13, {
            size: 10, color: C.muted, align: 'center', mono: true, weight: 'normal'
          });
        }

        // 2. Top Pane Axes & Horizontal Gridlines
        var navTicks = [0.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0];
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(TOP.x, TOP.y);
        ctx.lineTo(TOP.x, TOP.y + TOP.h);
        ctx.lineTo(TOP.x + TOP.w, TOP.y + TOP.h);
        ctx.stroke();

        for (var ti = 0; ti < navTicks.length; ti++) {
          var nv = navTicks[ti];
          var gy = yTop(nv);
          var isBase = Math.abs(nv - 1.0) < 0.001;
          ctx.strokeStyle = isBase ? 'rgba(247,183,49,0.30)' : C.grid;
          ctx.lineWidth = isBase ? 1.15 : 1;
          setDashSafe(ctx, isBase ? [4, 3] : []);
          ctx.beginPath();
          ctx.moveTo(TOP.x, gy);
          ctx.lineTo(TOP.x + TOP.w, gy);
          ctx.stroke();
          setDashSafe(ctx, []);
          drawTag(ctx, nv.toFixed(1) + '亿', TOP.x - 7, gy, {
            size: 9.8, color: isBase ? C.spot : C.muted, align: 'right', mono: true, weight: isBase ? 'bold' : 'normal'
          });
        }
        ctx.restore();

        // 3. Active Hedge Window Shaded Bands (Beats 2-3)
        if (hedgeMaxIdx >= 1) {
          ctx.save();
          ctx.fillStyle = 'rgba(56,189,248,0.06)';
          for (var wi = 0; wi < activeWindows.length; wi++) {
            var ws = activeWindows[wi][0];
            var we = activeWindows[wi][1];
            if (ws > hedgeMaxIdx) break;
            var weClamped = Math.min(we, hedgeMaxIdx);
            var bx1 = xAt(ws);
            var bx2 = xAt(weClamped);
            var bw = Math.max(1.2, bx2 - bx1);
            safeFillRect(ctx, bx1, TOP.y, bw, TOP.h);
            safeFillRect(ctx, bx1, BOT.y, bw, BOT.h);
          }
          ctx.restore();
        }

        // 4. Candles & Curves
        var candleStep = TOP.w / Math.max(1, spotCandles.length);
        var candleW = Math.max(2.2, Math.min(5.2, candleStep * 0.68));

        // Naked 510880 K-lines (Beat 1) -> dims to continuous gold line when Beat 2 starts
        var spotKAlpha = p < 0.34 ? 0.92 : lerp(0.92, 0.22, easeInOutCubic(seg(p, 0.34, 0.40)));
        if (spotKAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = spotKAlpha;
          for (var ci = 0; ci < spotCandles.length; ci++) {
            var sc = spotCandles[ci];
            if (sc.startIdx > spotMaxIdx) break;
            var cx = xAt(Math.round((sc.startIdx + sc.endIdx) * 0.5));
            var col = sc.c >= sc.o ? C.up : C.down;
            ctx.strokeStyle = col;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cx, yTop(sc.h));
            ctx.lineTo(cx, yTop(sc.l));
            ctx.stroke();
            var ytO = yTop(sc.o);
            var ytC = yTop(sc.c);
            ctx.fillStyle = col;
            safeFillRect(ctx, cx - candleW * 0.5, Math.min(ytO, ytC), candleW, Math.max(1.4, Math.abs(ytC - ytO)));
          }
          ctx.restore();
        }

        // Continuous gold spot line
        ctx.save();
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = p < 0.34 ? 2.1 : 1.7;
        ctx.globalAlpha = p < 0.34 ? 0.95 : 0.78;
        ctx.beginPath();
        for (var si = 0; si <= spotMaxIdx; si += 2) {
          var sx = xAt(si);
          var sy = yTop(navSpot[si]);
          if (si === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.lineTo(xAt(spotMaxIdx), yTop(navSpot[spotMaxIdx]));
        ctx.stroke();
        ctx.restore();

        // Dynamic hedge K-lines + bright ivory curve (Beats 2-3)
        if (hedgeMaxIdx >= 1) {
          ctx.save();
          ctx.globalAlpha = 0.85;
          for (var mi = 0; mi < modelCandles.length; mi++) {
            var mc = modelCandles[mi];
            if (mc.startIdx > hedgeMaxIdx) break;
            var mcx = xAt(Math.round((mc.startIdx + mc.endIdx) * 0.5));
            var mcol = mc.c >= mc.o ? C.up : C.down;
            ctx.strokeStyle = mcol;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(mcx, yTop(mc.h));
            ctx.lineTo(mcx, yTop(mc.l));
            ctx.stroke();
            var myO = yTop(mc.o);
            var myC = yTop(mc.c);
            ctx.fillStyle = mcol;
            safeFillRect(ctx, mcx - candleW * 0.5, Math.min(myO, myC), candleW, Math.max(1.4, Math.abs(myC - myO)));
          }
          ctx.restore();

          ctx.save();
          ctx.strokeStyle = C.hedged;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (var hi = 0; hi <= hedgeMaxIdx; hi += 2) {
            var hx = xAt(hi);
            var hy = yTop(navHedged[hi]);
            if (hi === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.lineTo(xAt(hedgeMaxIdx), yTop(navHedged[hedgeMaxIdx]));
          ctx.stroke();
          ctx.restore();
        }

        // 5. Bottom Sub-Pane Axes & Zero Line
        var posTicks = [-0.8, -0.4, 0, 0.4, 0.6];
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(BOT.x, BOT.y);
        ctx.lineTo(BOT.x, BOT.y + BOT.h);
        ctx.lineTo(BOT.x + BOT.w, BOT.y + BOT.h);
        ctx.stroke();

        for (var pi = 0; pi < posTicks.length; pi++) {
          var pv = posTicks[pi];
          var py = yBot(pv);
          var isZero = Math.abs(pv) < 0.001;
          ctx.strokeStyle = isZero ? 'rgba(226,232,240,0.40)' : C.grid;
          ctx.lineWidth = isZero ? 1.2 : 1;
          ctx.beginPath();
          ctx.moveTo(BOT.x, py);
          ctx.lineTo(BOT.x + BOT.w, py);
          ctx.stroke();
          var lbl = isZero ? '0' : (pv > 0 ? '+' + pv.toFixed(1) : pv.toFixed(1));
          drawTag(ctx, lbl, BOT.x - 7, py, {
            size: 9.5, color: isZero ? C.text : C.muted, align: 'right', mono: true, weight: isZero ? 'bold' : 'normal'
          });
        }
        ctx.restore();

        // 6. Bottom Sub-Pane Real Daily Hedge Thrusters
        var yZero = yBot(0);
        var barW = Math.max(1.4, (BOT.w / N) * 1.15);
        if (hedgeMaxIdx >= 1) {
          ctx.save();
          ctx.fillStyle = 'rgba(167,139,250,0.85)';
          for (var ui = 0; ui <= hedgeMaxIdx; ui++) {
            var putV = xPut[ui] || 0;
            if (putV > 0.005) {
              var ux = xAt(ui);
              var uy = yBot(putV);
              safeFillRect(ctx, ux - barW * 0.5, uy, barW, Math.max(1, yZero - uy));
            }
          }
          ctx.fillStyle = 'rgba(56,189,248,0.88)';
          for (var fi = 0; fi <= hedgeMaxIdx; fi++) {
            var futV = xFut[fi] || 0;
            if (futV < -0.005) {
              var fx = xAt(fi);
              var fy = yBot(futV);
              safeFillRect(ctx, fx - barW * 0.5, yZero, barW, Math.max(1, fy - yZero));
            }
          }
          ctx.strokeStyle = 'rgba(38,166,154,0.75)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(xAt(0), yZero);
          ctx.lineTo(xAt(hedgeMaxIdx), yZero);
          ctx.stroke();
          ctx.restore();
        }

        // 7. Terminal Callout Bracket (Beat 3)
        if (finaleAlpha > 0.01) {
          var endX = xAt(N - 1);
          var yEndS = yTop(endSpotVal);
          var yEndH = yTop(endHedgedVal);
          ctx.save();
          ctx.globalAlpha = finaleAlpha;
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(endX + 6, yEndH);
          ctx.lineTo(endX + 12, yEndH);
          ctx.lineTo(endX + 12, yEndS);
          ctx.lineTo(endX + 6, yEndS);
          ctx.stroke();
          ctx.restore();
        }

        // 8. ALL OPAQUE PILLS & TEXT LABELS DRAWN LAST (never pierced by curves/bars/axes)
        var activeIdx = (hedgeMaxIdx >= 0 && p < 0.68) ? hedgeMaxIdx : (p >= 0.68 ? N - 1 : spotMaxIdx);
        var curDate = String(dates[activeIdx]).slice(0, 7);
        var curSpot = navSpot[activeIdx];
        var curHedged = navHedged[activeIdx];

        // Compact legend pills at top-left (no top title bar)
        drawPill(ctx, 64, 24, 174, 22, 'rgba(247,183,49,0.55)', 1);
        drawTag(ctx, '510880 裸持 · 夏普 0.412', 151, 35, { size: 10.2, color: C.spot, align: 'center' });

        drawPill(ctx, 246, 24, 184, 22, hedgeMaxIdx >= 0 ? 'rgba(56,189,248,0.65)' : 'rgba(148,163,184,0.28)', hedgeMaxIdx >= 0 ? 1 : 0.65);
        drawTag(ctx, '动态对冲 · 夏普 0.614', 338, 35, { size: 10.2, color: hedgeMaxIdx >= 0 ? C.fut : C.muted, align: 'center' });

        // Live synced date & NAV pill at top-right (clear of playback controls)
        drawPill(ctx, 514, 24, 172, 22, 'rgba(148,163,184,0.35)', 1);
        drawTag(ctx, curDate, 524, 35, { size: 10, color: C.muted, align: 'left', mono: true });
        if (hedgeMaxIdx < 0) {
          drawTag(ctx, curSpot.toFixed(2) + '亿', 676, 35, { size: 10.5, color: C.spot, align: 'right', mono: true });
        } else {
          drawTag(ctx, curHedged.toFixed(2) + '亿', 630, 35, { size: 10.5, color: C.hedged, align: 'right', mono: true });
          drawTag(ctx, '/' + curSpot.toFixed(2), 676, 35, { size: 9.5, color: C.spot, align: 'right', mono: true });
        }

        // 2018 & 2020 drawdown callout pills
        var a18 = spotMaxIdx >= m2018.idx ? easeOutCubic(seg(spotProg, frac18, frac18 + 0.08)) : 0;
        if (a18 > 0.02) {
          var x18 = xAt(m2018.idx);
          var y18 = yTop(navSpot[m2018.idx]);
          drawPill(ctx, x18 - 54, Math.min(TOP.y + TOP.h - 24, y18 + 10), 108, 20, 'rgba(239,83,80,0.75)', a18);
          drawTag(ctx, '2018 回撤 -23.63%', x18, Math.min(TOP.y + TOP.h - 14, y18 + 20), { size: 9.5, color: C.up, alpha: a18 });
        }

        var a20 = spotMaxIdx >= m2020.idx ? easeOutCubic(seg(spotProg, frac20, frac20 + 0.08)) : 0;
        if (a20 > 0.02) {
          var x20 = xAt(m2020.idx);
          var y20 = yTop(navSpot[m2020.idx]);
          var showHedged20 = hedgeMaxIdx >= m2020.idx;
          var txt20 = showHedged20 ? '2020 -17.13% → -9.38%' : '2020 回撤 -17.13%';
          var w20 = showHedged20 ? 142 : 108;
          drawPill(ctx, x20 - w20 * 0.5, y20 + 10, w20, 20, showHedged20 ? 'rgba(56,189,248,0.75)' : 'rgba(239,83,80,0.75)', a20);
          drawTag(ctx, txt20, x20, y20 + 20, { size: 9.5, color: showHedged20 ? C.fut : C.up, alpha: a20 });
        }

        // Bottom pane pill labels (drawn last over zero-line/bars)
        drawPill(ctx, 68, BOT.y + 4, 156, 18, 'rgba(148,163,184,0.30)', 0.95);
        drawTag(ctx, '衍生品仓位（IH空 / Put多）', 146, BOT.y + 13, { size: 9.5, color: C.text });

        if (hedgeMaxIdx >= 1) {
          var actCount = 0;
          for (var ai = 0; ai <= hedgeMaxIdx; ai++) {
            if (Math.abs(xFut[ai] || 0) + Math.abs(xPut[ai] || 0) > 0.01) actCount++;
          }
          var actPct = (actCount / Math.max(1, hedgeMaxIdx + 1)) * 100;
          drawPill(ctx, 560, BOT.y + 4, 122, 18, 'rgba(56,189,248,0.55)', 0.95);
          drawTag(ctx, '出手频率 ' + actPct.toFixed(1) + '%', 621, BOT.y + 13, { size: 9.5, color: C.fut, mono: true });
        }

        // Terminal Beat 3 labels
        if (finaleAlpha > 0.01) {
          var endX2 = xAt(N - 1);
          drawPill(ctx, endX2 + 16, yTop(endHedgedVal) - 11, 52, 22, 'rgba(248,250,252,0.7)', finaleAlpha);
          drawTag(ctx, endHedgedStr, endX2 + 42, yTop(endHedgedVal), { size: 10.5, color: C.hedged, mono: true, alpha: finaleAlpha });

          drawPill(ctx, endX2 + 16, yTop(endSpotVal) - 11, 52, 22, 'rgba(247,183,49,0.7)', finaleAlpha);
          drawTag(ctx, endSpotStr, endX2 + 42, yTop(endSpotVal), { size: 10.5, color: C.spot, mono: true, alpha: finaleAlpha });

          var midY = (yTop(endHedgedVal) + yTop(endSpotVal)) * 0.5;
          drawPill(ctx, endX2 + 16, midY - 10, 52, 20, 'rgba(52,211,153,0.8)', finaleAlpha);
          drawTag(ctx, deltaVStr, endX2 + 42, midY, { size: 10, color: C.emerald, mono: true, alpha: finaleAlpha });
        }

        if (shakeImpulse > 0.01 && typeof root.drawVignettePulse === 'function') {
          root.drawVignettePulse(ctx, w, h, 0.55 * shakeImpulse, '#ef5350');
        }
        if (shake && typeof shake.restore === 'function') {
          shake.restore(ctx);
        }

        cam.reset(ctx);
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
