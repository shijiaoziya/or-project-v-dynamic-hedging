(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    panel: 'rgba(15,23,42,0.72)',
    spot: '#f7b731',
    hedged: '#f8fafc',
    fut: '#38bdf8',
    put: '#a78bfa',
    up: '#ef5350',
    down: '#26a69a',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.35)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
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

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 12) + 'px ' + (o.mono ? MONO : SANS);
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
      drawTag(ctx, expr.replace(/[$\\{}]/g, ''), x, y, opts);
    }
  }

  function drawPill(ctx, x, y, w, h, fill, stroke, radius) {
    var r = radius || 5;
    ctx.save();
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
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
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
    if (inWin) {
      wins.push([start, xFut.length - 1]);
    }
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
      candles.push({
        ym: ym,
        startIdx: startIdx,
        endIdx: i - 1,
        o: op,
        h: hi,
        l: lo,
        c: cl
      });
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

    // Key historical stress markers directly from the real series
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
    var deltaVStr = '+' + (endHedgedVal - endSpotVal).toFixed(2);

    var keyframes = [
      { p: 0.00, cx: 360, cy: 215, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 215, zoom: 1.0 }
    ];

    var SUBTITLES = [
      { p0: 0.000, p1: 0.200, text: '先看八年实盘回测的起点：如果把 $1$ 亿元裸持 $510880$ 放着不管，$2018$ 年要硬吃 $-23.63\\%$ 的大跌，$2020$ 年疫情冲击再摔 $-17.13\\%$。' },
      { p0: 0.200, p1: 0.380, text: '熬满八年到 $2026$ 年初，裸持净值能涨到 $' + endSpotVal.toFixed(2) + '\\text{亿}$，但夏普比率 $\\mathrm{SR}$——也就是每承受一单位波动换来的超额收益——只有 $0.412$，回撤实在太煎熬。' },
      { p0: 0.380, p1: 0.580, text: '现在把动态对冲打开，看下方仓位子图：我们约定 $x_{\\text{fut}} \\le 0$ 表示做空股指期货、向下伸出蓝柱，$x_{\\text{put}} \\ge 0$ 表示买入认沽期权、向上伸出紫柱。' },
      { p0: 0.580, p1: 0.800, text: '这套系统平时很克制：八年里有 $83.4\\%$ 的交易日完全零对冲休眠，只在 $16.6\\%$ 的高风险窗口精准出手，就把 $2020$ 年最大回撤从 $-17.13\\%$ 压到了 $-9.38\\%$。' },
      { p0: 0.800, p1: 1.010, text: '八年跑完，$1$ 亿元稳步增长到 $' + endHedgedVal.toFixed(2) + '\\text{亿}$，比裸持多赚了 $' + deltaVStr + '\\text{亿}$，夏普比率从 $0.412$ 跃升至 $0.614$——收益与安全第一次不再冲突。' }
    ];

    var state = root.createStudioStage(el, {
      height: 430,
      duration: 11.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Beat progress: Beat 1 (0.02..0.34) finishes 2026-03; Beat 2 (0.36..0.76) easeOutCubic keeps F1(0.18)->F2(0.55)->F3(0.90) strictly monotonic
        var spotProg = easeInOutCubic(seg(p, 0.02, 0.34));
        var spotMaxIdx = Math.max(1, Math.min(N - 1, Math.round(spotProg * (N - 1))));

        var hedgeProg = p < 0.36 ? 0 : easeOutCubic(seg(p, 0.36, 0.76));
        var hedgeMaxIdx = p < 0.36 ? -1 : Math.max(1, Math.min(N - 1, Math.round(hedgeProg * (N - 1))));

        var finaleAlpha = easeOutCubic(seg(p, 0.80, 0.90));

        // Impact FX timing in Beat 1 (2018 & 2020 crash candles)
        var frac18 = m2018.idx / Math.max(1, N - 1);
        var frac20 = m2020.idx / Math.max(1, N - 1);
        var fx18 = p < 0.38 ? seg(spotProg, frac18 - 0.015, frac18 + 0.11) : 0;
        var fx20 = p < 0.38 ? seg(spotProg, frac20 - 0.015, frac20 + 0.11) : 0;
        var imp18 = (fx18 > 0 && fx18 < 1) ? Math.sin(fx18 * Math.PI) : 0;
        var imp20 = (fx20 > 0 && fx20 < 1) ? Math.sin(fx20 * Math.PI) : 0;
        var shakeImpulse = Math.max(imp18, imp20);

        var shake = null;
        if (shakeImpulse > 0.01 && typeof root.applyImpactShake === 'function') {
          shake = root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 3.0, freq: 44 });
        }

        var cam = root.applyTrackCamera(ctx, w, h, 720, 430, keyframes, p);
        cam.apply(ctx);

        // 2-Pane TradingView Layout (66% Top NAV + K-lines, 34% Bottom Hedge Thruster Sub-Pane)
        var TOP = { x: 54, y: 40, w: 604, h: 222 };
        var BOT = { x: 54, y: 286, w: 604, h: 114 };

        var navMin = 0.76;
        var navMax = 2.26; // Leaves clean top lane (y=40..72) above all curves & candles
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

        // ---------------------------------------------------------------------
        // Top Header Legend (ALWAYS visible; Beat 1 = 510880 裸持 K线, Beats 2-3 = 动态对冲 K线)
        // ---------------------------------------------------------------------
        if (p < 0.38) {
          ctx.save();
          ctx.fillStyle = C.up;
          ctx.fillRect(54, 14, 5, 11);
          ctx.fillStyle = C.down;
          ctx.fillRect(61, 16, 5, 9);
          drawTag(ctx, '510880 裸持 K线', 71, 20, { size: 10.5, color: C.spot, align: 'left' });
          drawTag(ctx, '夏普 0.412', 162, 20, { size: 10, color: C.title, align: 'left', mono: true });
          ctx.restore();

          ctx.save();
          ctx.globalAlpha = 0.48;
          ctx.strokeStyle = C.hedged;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(228, 20);
          ctx.lineTo(242, 20);
          ctx.stroke();
          drawTag(ctx, '动态对冲', 248, 20, { size: 10.5, color: C.hedged, align: 'left' });
          drawTag(ctx, '夏普 0.614', 298, 20, { size: 10, color: C.fut, align: 'left', mono: true });
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = 0.72;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(54, 20);
          ctx.lineTo(68, 20);
          ctx.stroke();
          drawTag(ctx, '510880 裸持', 73, 20, { size: 10.5, color: C.spot, align: 'left' });
          drawTag(ctx, '夏普 0.412', 142, 20, { size: 10, color: C.title, align: 'left', mono: true });
          ctx.restore();

          ctx.save();
          ctx.fillStyle = C.up;
          ctx.fillRect(210, 14, 5, 11);
          ctx.fillStyle = C.down;
          ctx.fillRect(217, 16, 5, 9);
          drawTag(ctx, '动态对冲 K线', 227, 20, { size: 10.5, color: C.hedged, align: 'left' });
          drawTag(ctx, '夏普 0.614', 300, 20, { size: 10, color: C.fut, align: 'left', mono: true });
          ctx.restore();
        }

        // Live synced readout shifted cleanly left of top-right || button
        var activeIdx = (hedgeMaxIdx >= 0 && p < 0.80) ? hedgeMaxIdx : (p >= 0.80 ? N - 1 : spotMaxIdx);
        var curDate = String(dates[activeIdx]).slice(0, 7);
        var curSpot = navSpot[activeIdx];
        var curHedged = navHedged[activeIdx];

        drawPill(ctx, 474, 8, 164, 24, 'rgba(15,23,42,0.90)', 'rgba(148,163,184,0.28)', 5);
        drawTag(ctx, curDate, 482, 20, { size: 10, color: C.muted, align: 'left', mono: true });
        if (hedgeMaxIdx < 0) {
          drawTag(ctx, curSpot.toFixed(2) + '亿', 630, 20, { size: 10.5, color: C.spot, align: 'right', mono: true });
        } else {
          drawTag(ctx, curHedged.toFixed(2) + '亿', 586, 20, { size: 10.5, color: C.hedged, align: 'right', mono: true });
          drawTag(ctx, '/' + curSpot.toFixed(2), 630, 20, { size: 9.5, color: C.spot, align: 'right', mono: true });
        }

        // ---------------------------------------------------------------------
        // Shared Vertical Year Gridlines & X-Axis Labels (ALWAYS visible)
        // ---------------------------------------------------------------------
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

        // ---------------------------------------------------------------------
        // Top Pane Axes & Horizontal Gridlines (ALWAYS visible)
        // ---------------------------------------------------------------------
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
          var tv = navTicks[ti];
          var ty = yTop(tv);
          var isBase = Math.abs(tv - 1.0) < 0.01;
          ctx.strokeStyle = isBase ? 'rgba(247,183,49,0.28)' : C.grid;
          ctx.lineWidth = isBase ? 1.1 : 1;
          if (isBase) ctx.setLineDash([4, 4]);
          else ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(TOP.x, ty);
          ctx.lineTo(TOP.x + TOP.w, ty);
          ctx.stroke();
          drawTag(ctx, tv.toFixed(1) + '亿', TOP.x - 6, ty, {
            size: 9.5, color: isBase ? C.spot : C.muted, align: 'right', mono: true, weight: isBase ? 'bold' : 'normal'
          });
        }
        ctx.setLineDash([]);
        ctx.restore();

        // ---------------------------------------------------------------------
        // Active Hedge Windows Shading (EVERY real window across 2018..2026)
        // ---------------------------------------------------------------------
        if (hedgeMaxIdx >= 0) {
          for (var wi = 0; wi < activeWindows.length; wi++) {
            var wStart = activeWindows[wi][0];
            var wEnd = activeWindows[wi][1];
            if (wStart > hedgeMaxIdx) break;
            var visEnd = Math.min(wEnd, hedgeMaxIdx);
            var wx1 = xAt(wStart);
            var wx2 = Math.max(wx1 + 2.2, xAt(visEnd));

            ctx.save();
            var winGrad = ctx.createLinearGradient(0, TOP.y, 0, TOP.y + TOP.h);
            winGrad.addColorStop(0, 'rgba(56,189,248,0.11)');
            winGrad.addColorStop(1, 'rgba(167,139,250,0.07)');
            ctx.fillStyle = winGrad;
            ctx.fillRect(wx1, TOP.y, wx2 - wx1, TOP.h);

            ctx.fillStyle = 'rgba(56,189,248,0.10)';
            ctx.fillRect(wx1, BOT.y, wx2 - wx1, BOT.h);
            ctx.restore();
          }
        }

        // ---------------------------------------------------------------------
        // Shield Gap Fill (between nav_hedged and nav_spot)
        // ---------------------------------------------------------------------
        if (hedgeMaxIdx >= 1) {
          ctx.save();
          var gapGrad = ctx.createLinearGradient(0, TOP.y, 0, TOP.y + TOP.h);
          gapGrad.addColorStop(0, 'rgba(56,189,248,0.18)');
          gapGrad.addColorStop(1, 'rgba(167,139,250,0.05)');
          ctx.fillStyle = gapGrad;
          ctx.beginPath();
          ctx.moveTo(xAt(0), yTop(navHedged[0]));
          for (var gi = 1; gi <= hedgeMaxIdx; gi++) {
            ctx.lineTo(xAt(gi), yTop(navHedged[gi]));
          }
          for (var gj = hedgeMaxIdx; gj >= 0; gj--) {
            ctx.lineTo(xAt(gj), yTop(navSpot[gj]));
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // Top Pane: Beat 1 = Full 510880 TV K-Lines; Beat 2-3 = Dim Gold Reference + Hedged Strategy TV K-Lines
        // ---------------------------------------------------------------------
        if (p < 0.38) {
          var visSpotCandles = [];
          for (var sci = 0; sci < spotCandles.length; sci++) {
            if (spotCandles[sci].startIdx <= spotMaxIdx) {
              visSpotCandles.push(spotCandles[sci]);
            }
          }
          if (visSpotCandles.length > 0 && typeof root.drawTVCandles === 'function') {
            var spotCandleW = (visSpotCandles.length / Math.max(1, spotCandles.length)) * TOP.w;
            root.drawTVCandles(ctx, visSpotCandles, TOP.x, TOP.y, spotCandleW, TOP.h, {
              minPrice: navMin,
              maxPrice: navMax,
              gridLines: 0,
              alpha: 0.92
            });
          }
        }

        // 510880 gold reference trace (bright in Beat 1, dimmed alpha=0.28 and clipped to hedgeMaxIdx in Beat 2-3)
        var refMaxIdx = (p < 0.36 || hedgeMaxIdx < 0) ? spotMaxIdx : hedgeMaxIdx;
        ctx.save();
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = p < 0.38 ? 1.5 : 1.4;
        ctx.globalAlpha = p < 0.38 ? 0.85 : 0.28;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(xAt(0), yTop(navSpot[0]));
        for (var si = 1; si <= refMaxIdx; si++) {
          ctx.lineTo(xAt(si), yTop(navSpot[si]));
        }
        ctx.stroke();

        if (p < 0.38) {
          var scx = xAt(spotMaxIdx);
          var scy = yTop(navSpot[spotMaxIdx]);
          ctx.globalAlpha = 1.0;
          ctx.fillStyle = C.spot;
          ctx.beginPath();
          ctx.arc(scx, scy, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Beat 2-3: OUR HEDGED STRATEGY'S OWN REAL TRADINGVIEW K-LINES + glowing close trace
        if (hedgeMaxIdx >= 1) {
          var visModelCandles = [];
          for (var mci = 0; mci < modelCandles.length; mci++) {
            if (modelCandles[mci].startIdx <= hedgeMaxIdx) {
              visModelCandles.push(modelCandles[mci]);
            }
          }
          if (visModelCandles.length > 0 && typeof root.drawTVCandles === 'function') {
            var modelCandleW = (visModelCandles.length / Math.max(1, modelCandles.length)) * TOP.w;
            root.drawTVCandles(ctx, visModelCandles, TOP.x, TOP.y, modelCandleW, TOP.h, {
              minPrice: navMin,
              maxPrice: navMax,
              gridLines: 0,
              alpha: 0.94
            });
          }

          // Physical thruster lift beam when active hedge is firing at replay cursor
          var curAct = Math.abs(xFut[hedgeMaxIdx] || 0) + Math.abs(xPut[hedgeMaxIdx] || 0) > 0.01;
          var hcx = xAt(hedgeMaxIdx);
          var hcy = yTop(navHedged[hedgeMaxIdx]);

          if (p < 0.80 && curAct) {
            ctx.save();
            var beamGrad = ctx.createLinearGradient(0, BOT.y, 0, hcy);
            beamGrad.addColorStop(0, 'rgba(56,189,248,0.65)');
            beamGrad.addColorStop(1, 'rgba(248,250,252,0.85)');
            ctx.strokeStyle = beamGrad;
            ctx.lineWidth = 2.0;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(hcx, BOT.y);
            ctx.lineTo(hcx, hcy);
            ctx.stroke();
            ctx.restore();
          }

          ctx.save();
          ctx.strokeStyle = C.hedged;
          ctx.lineWidth = 1.8;
          ctx.globalAlpha = 0.88;
          ctx.lineJoin = 'round';
          ctx.shadowColor = 'rgba(247,183,49,0.40)';
          ctx.shadowBlur = 5;
          ctx.beginPath();
          ctx.moveTo(xAt(0), yTop(navHedged[0]));
          for (var hi = 1; hi <= hedgeMaxIdx; hi++) {
            ctx.lineTo(xAt(hi), yTop(navHedged[hi]));
          }
          ctx.stroke();

          if (p < 0.80) {
            ctx.shadowBlur = 0;
            ctx.globalAlpha = 1.0;
            ctx.fillStyle = C.hedged;
            ctx.beginPath();
            ctx.arc(hcx, hcy, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = curAct ? C.fut : C.spot;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(hcx, hcy, curAct ? 8.5 : 6.8, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // Historical Crisis Callouts: Sleek Dots + Minimalist Tags (NO bulky pills)
        // ---------------------------------------------------------------------
        if (spotMaxIdx >= m2018.idx) {
          var a18 = easeOutCubic(seg(spotMaxIdx, m2018.idx, m2018.idx + 18));
          var x18 = xAt(m2018.idx);
          var y18 = yTop(navSpot[m2018.idx]);
          ctx.save();
          ctx.globalAlpha = a18;
          ctx.strokeStyle = 'rgba(239,83,80,0.45)';
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(x18, 66);
          ctx.lineTo(x18, y18 - 5);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = C.up;
          ctx.beginPath();
          ctx.arc(x18, y18, 3.2, 0, Math.PI * 2);
          ctx.fill();
          drawTag(ctx, '2018熊', x18, 49, { size: 9.5, color: C.up });
          drawTag(ctx, '-23.63%', x18, 60, { size: 9, color: C.up, mono: true });
          ctx.restore();

          if (fx18 > 0 && fx18 < 1 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, x18, y18, 28, fx18, { color: '#ef5350', sparks: 7 });
          }
        }

        if (spotMaxIdx >= m2020.idx) {
          var a20 = easeOutCubic(seg(spotMaxIdx, m2020.idx, m2020.idx + 18));
          var x20 = xAt(m2020.idx);
          var y20 = yTop(navSpot[m2020.idx]);
          var isHedged20 = hedgeMaxIdx >= m2020.idx;
          var col20 = isHedged20 ? C.fut : C.up;
          ctx.save();
          ctx.globalAlpha = a20;
          ctx.strokeStyle = isHedged20 ? 'rgba(56,189,248,0.50)' : 'rgba(239,83,80,0.45)';
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(x20, 66);
          ctx.lineTo(x20, y20 - 5);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = col20;
          ctx.beginPath();
          ctx.arc(x20, y20, 3.2, 0, Math.PI * 2);
          ctx.fill();
          drawTag(ctx, '2020疫', x20, 49, { size: 9.5, color: col20 });
          drawTag(ctx, isHedged20 ? '-17.13→-9.38%' : '-17.13%', x20, 60, { size: 9, color: col20, mono: true });
          ctx.restore();

          if (fx20 > 0 && fx20 < 1 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, x20, y20, 28, fx20, { color: '#ef5350', sparks: 7 });
          }
        }

        if (hedgeMaxIdx >= m2024.idx) {
          var a24 = easeOutCubic(seg(hedgeMaxIdx, m2024.idx, m2024.idx + 18));
          var x24 = xAt(m2024.idx);
          var y24 = yTop(navHedged[m2024.idx]);
          ctx.save();
          ctx.globalAlpha = a24;
          ctx.strokeStyle = 'rgba(167,139,250,0.55)';
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(x24, 62);
          ctx.lineTo(x24, y24 - 5);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = C.put;
          ctx.beginPath();
          ctx.arc(x24, y24, 3.2, 0, Math.PI * 2);
          ctx.fill();
          drawTag(ctx, '2024.924', x24, 51, { size: 9.5, color: C.put, mono: true });
          ctx.restore();
        }

        // Beat 3 Finale: Clean right-margin aligned 1.94亿 / 1.53亿 + single ΔV math badge (no duplicate SR)
        if (finaleAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = finaleAlpha;
          var endX = xAt(N - 1);
          var yEndH = yTop(navHedged[N - 1]);
          var yEndS = yTop(navSpot[N - 1]);

          ctx.fillStyle = C.hedged;
          ctx.beginPath();
          ctx.arc(endX, yEndH, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = C.spot;
          ctx.beginPath();
          ctx.arc(endX, yEndS, 3.5, 0, Math.PI * 2);
          ctx.fill();

          drawPill(ctx, endX + 5, yEndH - 9, 48, 18, 'rgba(11,15,25,0.90)', 'rgba(248,250,252,0.35)', 4);
          drawTag(ctx, endHedgedStr, endX + 50, yEndH, { size: 10.5, color: C.hedged, align: 'right', mono: true });

          drawPill(ctx, endX + 5, yEndS - 9, 48, 18, 'rgba(11,15,25,0.90)', 'rgba(247,183,49,0.35)', 4);
          drawTag(ctx, endSpotStr, endX + 50, yEndS, { size: 10.5, color: C.spot, align: 'right', mono: true });

          drawPill(ctx, 326, 44, 112, 24, 'rgba(15,23,42,0.88)', 'rgba(56,189,248,0.35)', 5);
          drawMathSafe(ctx, '\\Delta V = ' + deltaVStr + '\\text{亿}', 382, 56, {
            size: 11, color: C.fut, align: 'center'
          });
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // Bottom Sub-Pane Header Strip (ALWAYS visible; synced 0.0% -> 16.6% bar)
        // ---------------------------------------------------------------------
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(TOP.x, 272);
        ctx.lineTo(TOP.x + TOP.w, 272);
        ctx.stroke();
        ctx.restore();

        drawTag(ctx, '对冲仓位', 56, 279, { size: 10.5, color: C.title, align: 'left' });

        ctx.save();
        ctx.fillStyle = C.fut;
        ctx.fillRect(112, 275, 8, 8);
        drawMathSafe(ctx, 'x_{\\text{fut}}', 124, 279, { size: 10.5, color: C.fut, align: 'left' });
        drawTag(ctx, '期货', 151, 279, { size: 10, color: C.fut, align: 'left' });

        ctx.fillStyle = C.put;
        ctx.fillRect(184, 275, 8, 8);
        drawMathSafe(ctx, 'x_{\\text{put}}', 196, 279, { size: 10.5, color: C.put, align: 'left' });
        drawTag(ctx, '期权', 223, 279, { size: 10, color: C.put, align: 'left' });
        ctx.restore();

        var barProg = hedgeMaxIdx >= 0 ? (hedgeMaxIdx / Math.max(1, N - 1)) : 0;
        var actPct = 16.6 * barProg;
        drawPill(ctx, 540, 274, 68, 10, 'rgba(30,41,59,0.9)', 'rgba(148,163,184,0.25)', 3);
        ctx.save();
        if (actPct > 0.05) {
          ctx.fillStyle = C.fut;
          ctx.fillRect(541, 275, Math.max(2, 66 * (actPct / 100)), 8);
        }
        ctx.restore();
        drawTag(ctx, actPct.toFixed(1) + '% 触发', 656, 279, {
          size: 9.5, color: hedgeMaxIdx >= 0 ? C.fut : C.muted, align: 'right', mono: true
        });

        // ---------------------------------------------------------------------
        // Bottom Sub-Pane Axes & Zero Line (ALWAYS visible)
        // ---------------------------------------------------------------------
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
          drawTag(ctx, lbl, BOT.x - 6, py, {
            size: 9.5, color: isZero ? C.text : C.muted, align: 'right', mono: true, weight: isZero ? 'bold' : 'normal'
          });
        }
        ctx.restore();

        // ---------------------------------------------------------------------
        // Bottom Sub-Pane Real Daily Hedge Thrusters (Zero Future Spoilers: strictly <= hedgeMaxIdx)
        // ---------------------------------------------------------------------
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
              ctx.fillRect(ux - barW * 0.5, uy, barW, Math.max(1, yZero - uy));
            }
          }
          ctx.restore();

          ctx.save();
          ctx.fillStyle = 'rgba(56,189,248,0.88)';
          for (var fi = 0; fi <= hedgeMaxIdx; fi++) {
            var futV = xFut[fi] || 0;
            if (futV < -0.005) {
              var fx = xAt(fi);
              var fy = yBot(futV);
              ctx.fillRect(fx - barW * 0.5, yZero, barW, Math.max(1, fy - yZero));
            }
          }
          ctx.restore();

          ctx.save();
          ctx.strokeStyle = 'rgba(38,166,154,0.70)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(xAt(0), yZero);
          ctx.lineTo(xAt(hedgeMaxIdx), yZero);
          ctx.stroke();
          ctx.restore();
        }

        if (shakeImpulse > 0.01 && typeof root.drawVignettePulse === 'function') {
          root.drawVignettePulse(ctx, w, h, 0.65 * shakeImpulse, '#ef5350');
        }
        if (shake && typeof shake.restore === 'function') {
          shake.restore(ctx);
        }
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : this);
