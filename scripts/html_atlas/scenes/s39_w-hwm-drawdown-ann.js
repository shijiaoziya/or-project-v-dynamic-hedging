/**
 * Scene 39 Studio (#w-hwm-drawdown-ann) — 水位线与回撤
 * 2-Pane TradingView K-Line + Compact Annualization Side-Gauge
 * (zoom = 1.0, ZERO static PPT cards, full axes visible from t = 0)
 *
 * Exact Study Guide §4 & real_data_bundle.json figures:
 *   - 2018 现货 (510880):  -23.63% (Peak 2018-02-05 1.0825 -> Trough 2018-10-18 0.8267) -> 需 +30.94% 回本
 *   - 全样本对冲 (Model):  -20.31% (2018-11-29) -> 需 +25.49% 回本
 *   - 2020 对冲 (区间):    -9.28%  (2020-02-07) -> 需 +10.23% 回本
 *   - Recovery formula:    回本涨幅 = MDD / (1 - MDD)
 *   - Annualization scale: Daily return × 252 (linear) vs Daily volatility × √252 ≈ 15.87 (sqrt)
 *
 * Registers: window.SCENE_STUDIO['w-hwm-drawdown-ann']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    coral: '#fb7185',
    ivory: '#f8fafc',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.38)',
    sep: 'rgba(148,163,184,0.20)'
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
      root.drawMath(ctx, expr, x, y, opts || {});
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, opts);
    }
  }

  function drawOpaquePill(ctx, x, y, w, h, borderColor, bgColor, radius) {
    var r = Math.min(radius || 5, w * 0.5, h * 0.5);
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
    ctx.fillStyle = bgColor || 'rgba(11, 15, 25, 0.94)';
    ctx.fill();
    if (borderColor) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function buildFallbackSeries() {
    // Deterministic 525-point fallback preserving exact 2018 peak 1.0825, trough 0.8267 (-23.63%),
    // full-sample hedged MaxDD -20.31%, and 2020 hedged MaxDD -9.28%.
    var n = 525;
    var dates = [];
    var navSpot = [];
    var ddSpot = [];
    var ddModel = [];
    var startYr = 2018;
    var hwmS = 1.0;

    for (var i = 0; i < n; i++) {
      var yrFrac = startYr + (i / (n - 1)) * 8.23;
      var yr = Math.floor(yrFrac);
      var mo = Math.min(12, Math.max(1, Math.floor((yrFrac - yr) * 12) + 1));
      var dy = Math.min(28, Math.max(1, ((i * 5) % 27) + 1));
      dates.push(yr + '-' + (mo < 10 ? '0' + mo : mo) + '-' + (dy < 10 ? '0' + dy : dy));

      var v;
      if (i <= 6) {
        v = lerp(1.0000, 1.0825, i / 6);
      } else if (i <= 50) {
        var u1 = (i - 6) / 44;
        v = lerp(1.0825, 0.8267, u1) + Math.sin(u1 * Math.PI * 5) * 0.018 * (1 - u1 * 0.5);
        if (i === 50) v = 0.8267;
      } else if (i <= 128) {
        var u2 = (i - 50) / 78;
        v = lerp(0.8267, 1.005, u2) + Math.sin(u2 * Math.PI * 4) * 0.025;
      } else if (i <= 145) {
        var u3 = (i - 128) / 17;
        v = lerp(1.005, 0.833, u3);
      } else if (i <= 264) {
        var u4 = (i - 145) / 119;
        v = lerp(0.833, 1.135, u4) + Math.sin(u4 * Math.PI * 6) * 0.03;
      } else if (i <= 387) {
        var u5 = (i - 264) / 123;
        v = lerp(1.135, 1.24, u5) + Math.sin(u5 * Math.PI * 5) * 0.04;
      } else {
        var u6 = (i - 387) / (n - 1 - 387);
        v = lerp(1.24, 1.556, u6) + Math.sin(u6 * Math.PI * 4) * 0.03;
      }
      navSpot.push(v);
      if (v > hwmS) hwmS = v;
      var ds = (v / hwmS - 1) * 100;
      ddSpot.push(ds);

      var dm;
      if (i <= 59) {
        dm = ds * (20.31 / 23.63);
        if (i === 59) dm = -20.31;
      } else if (i >= 128 && i <= 185) {
        dm = Math.max(-12.94, ds * 0.56);
        if (i === 136) dm = -9.28;
      } else {
        dm = ds * 0.90;
      }
      ddModel.push(dm);
    }

    dates[6] = '2018-02-05';
    dates[50] = '2018-10-18';
    dates[59] = '2018-11-29';
    dates[136] = '2020-02-07';

    return {
      dates: dates,
      nav_spot: navSpot,
      dd_spot_pct: ddSpot,
      dd_model_pct: ddModel
    };
  }

  function resolveBacktestCandles(data) {
    var bt = (data && data.backtest_replay_real && Array.isArray(data.backtest_replay_real.nav_spot) && data.backtest_replay_real.nav_spot.length > 20)
      ? data.backtest_replay_real
      : ((root.ATLAS_DATA && root.ATLAS_DATA.backtest_replay_real && Array.isArray(root.ATLAS_DATA.backtest_replay_real.nav_spot))
        ? root.ATLAS_DATA.backtest_replay_real
        : buildFallbackSeries());

    var nav = bt.nav_spot;
    var dates = bt.dates || [];
    var ddSpotRaw = Array.isArray(bt.dd_spot_pct) ? bt.dd_spot_pct : null;
    var ddModelRaw = Array.isArray(bt.dd_model_pct) ? bt.dd_model_pct : null;
    var nRaw = nav.length;

    // Group every 7 sampled points (~1 month) into crisp TV OHLC candles.
    // With 525 sampled points and G=7, bucket 0 ends cleanly at idx 6 (2018-02-05 peak = 1.0825),
    // bucket 7 contains idx 50 (2018-10-18 trough = 0.8267, -23.63%),
    // bucket 8 contains idx 59 (2018-11-29 full-sample hedged trough = -20.31%),
    // and bucket 19 contains idx 136 (2020-02-07 within-2020 hedged trough = -9.28%).
    var G = Math.max(1, Math.round(nRaw / 75));
    var candles = [];
    var hwmSeries = [];
    var ddSpot = [];
    var ddModel = [];
    var bucketDates = [];

    var runHwm = nav[0] || 1.0;
    var runCloseHwm = nav[0] || 1.0;
    var minP = Infinity;
    var maxP = -Infinity;

    var peakBucket = 0;
    var troughSpotBucket = 0;
    var minSpotDd = 0;
    var troughModelBucket = 0;
    var minModelDd = 0;
    var trough2020Bucket = -1;
    var peakValAtTrough = 1.0825;
    var troughNavVal = 0.8267;

    var yearTicks = [];
    var wantedYears = ['2018', '2020', '2022', '2024', '2026'];
    var foundYears = {};

    for (var start = 0; start < nRaw; start += G) {
      var end = Math.min(nRaw, start + G);
      var bIdx = candles.length;
      var op = nav[start];
      var cl = nav[end - 1];
      var hi = op;
      var lo = op;
      var bMinDdS = 0;
      var bMinDdM = 0;

      // Strict close-based High-Water Mark: max(close[0..bIdx]) so HWM_t ends right on the actual peak (~1.56)
      if (bIdx === 0) {
        runCloseHwm = cl;
        peakBucket = 0;
      } else if (cl > runCloseHwm) {
        runCloseHwm = cl;
        if (start <= 20) peakBucket = bIdx;
      }

      for (var j = start; j < end; j++) {
        var v = nav[j];
        if (v > hi) hi = v;
        if (v < lo) lo = v;
        if (v > runHwm) {
          runHwm = v;
        }
        var dS = ddSpotRaw ? ddSpotRaw[j] : ((v / runHwm - 1) * 100);
        var dM = ddModelRaw ? ddModelRaw[j] : (dS * 0.86);
        if (dS < bMinDdS) bMinDdS = dS;
        if (dM < bMinDdM) bMinDdM = dM;

        if (dS < minSpotDd) {
          minSpotDd = dS;
          troughSpotBucket = bIdx;
          peakValAtTrough = runCloseHwm;
          troughNavVal = v;
        }
        if (dM < minModelDd) {
          minModelDd = dM;
          troughModelBucket = bIdx;
        }
        var dStr = dates[j] || '';
        if (dStr.indexOf('2020-02') === 0 && trough2020Bucket < 0) {
          trough2020Bucket = bIdx;
        }
        for (var yk = 0; yk < wantedYears.length; yk++) {
          var wy = wantedYears[yk];
          if (!foundYears[wy] && dStr.indexOf(wy) === 0) {
            foundYears[wy] = true;
            yearTicks.push({ year: wy, idx: bIdx });
          }
        }
      }

      // Preserve slight natural wick visibility on flat multi-week buckets
      var bodySpan = Math.abs(cl - op);
      var padWick = bodySpan < 0.004 ? 0.005 : 0;
      var cHi = hi + padWick;
      var cLo = lo - padWick;

      candles.push({ o: op, h: cHi, l: cLo, c: cl });
      hwmSeries.push(runCloseHwm);
      ddSpot.push(bMinDdS);
      ddModel.push(bMinDdM);
      bucketDates.push(dates[start] || '');

      if (cHi > maxP) maxP = cHi;
      if (cLo < minP) minP = cLo;
    }

    if (trough2020Bucket < 0) {
      trough2020Bucket = Math.min(candles.length - 1, Math.round(candles.length * 0.26));
    }
    if (!yearTicks.length) {
      yearTicks = [
        { year: '2018', idx: 0 },
        { year: '2020', idx: Math.round(candles.length * 0.25) },
        { year: '2022', idx: Math.round(candles.length * 0.50) },
        { year: '2024', idx: Math.round(candles.length * 0.74) },
        { year: '2026', idx: candles.length - 1 }
      ];
    }

    return {
      candles: candles,
      hwm: hwmSeries,
      ddSpot: ddSpot,
      ddModel: ddModel,
      dates: bucketDates,
      minPrice: Math.min(0.78, Math.floor((minP - 0.03) * 20) / 20),
      maxPrice: Math.max(1.64, Math.ceil((maxP + 0.04) * 20) / 20),
      peakBucket: peakBucket,
      troughSpotBucket: troughSpotBucket,
      troughModelBucket: troughModelBucket,
      trough2020Bucket: trough2020Bucket,
      peakValAtTrough: peakValAtTrough,
      troughNavVal: troughNavVal,
      yearTicks: yearTicks
    };
  }

  function drawCoiledSpring(ctx, x, yTop, yBot, coils, amp, color, lw) {
    if (yBot - yTop < 6) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.7;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    var lead = 6;
    var bodyTop = yTop + lead;
    var bodyBot = yBot - lead;
    var span = Math.max(4, bodyBot - bodyTop);
    var steps = coils * 10;

    ctx.beginPath();
    ctx.moveTo(x, yTop);
    ctx.lineTo(x, bodyTop);
    for (var i = 1; i <= steps; i++) {
      var u = i / steps;
      var sy = bodyTop + u * span;
      var sx = x + Math.sin(u * coils * Math.PI * 2) * amp;
      ctx.lineTo(sx, sy);
    }
    ctx.lineTo(x, bodyBot);
    ctx.lineTo(x, yBot);
    ctx.stroke();

    // Anchor cap at 0% & trough ring at bottom
    ctx.beginPath();
    ctx.moveTo(x - 5, yTop);
    ctx.lineTo(x + 5, yTop);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, yBot, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrowVertical(ctx, x, yStart, yEnd, color, lw) {
    var dir = yEnd < yStart ? -1 : 1;
    var head = 6.5;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, yStart);
    ctx.lineTo(x, yEnd - dir * 3);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, yEnd);
    ctx.lineTo(x - 4.2, yEnd - dir * head);
    ctx.lineTo(x + 4.2, yEnd - dir * head);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMiniRandomWalk(ctx, x, y, w, h, progress, alpha) {
    if (progress <= 0.02 || alpha <= 0.02) return;
    // Orthogonal zigzag representing independent variance accumulation -> sqrt(N) radius
    var pts = [
      [0.08, 0.88], [0.22, 0.88], [0.22, 0.66], [0.42, 0.66],
      [0.42, 0.78], [0.58, 0.78], [0.58, 0.44], [0.76, 0.44],
      [0.76, 0.56], [0.92, 0.56], [0.92, 0.20]
    ];
    var totalSegs = pts.length - 1;
    var segPos = progress * totalSegs;

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = 'rgba(148,163,184,0.48)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + pts[0][0] * w, y + pts[0][1] * h);
    for (var i = 1; i < pts.length; i++) {
      if (i <= segPos) {
        ctx.lineTo(x + pts[i][0] * w, y + pts[i][1] * h);
      } else {
        var frac = clamp01(segPos - (i - 1));
        if (frac > 0) {
          var px = lerp(pts[i - 1][0], pts[i][0], frac);
          var py = lerp(pts[i - 1][1], pts[i][1], frac);
          ctx.lineTo(x + px * w, y + py * h);
        }
        break;
      }
    }
    ctx.stroke();

    // Direct hypotenuse (net std dev displacement ~ sqrt(N))
    var endIdx = Math.min(pts.length - 1, Math.floor(segPos));
    var nextIdx = Math.min(pts.length - 1, endIdx + 1);
    var rem = clamp01(segPos - endIdx);
    var curX = x + lerp(pts[endIdx][0], pts[nextIdx][0], rem) * w;
    var curY = y + lerp(pts[endIdx][1], pts[nextIdx][1], rem) * h;

    ctx.strokeStyle = C.fut;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(x + pts[0][0] * w, y + pts[0][1] * h);
    ctx.lineTo(curX, curY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = C.fut;
    ctx.beginPath();
    ctx.arc(curX, curY, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-hwm-drawdown-ann'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var series = resolveBacktestCandles(data);
    var nBars = series.candles.length;
    var ddMinPct = -26.0;

    // Fixed zoom = 1.0 camera across all beats
    var keyframes = [
      { p: 0.00, cx: 360, cy: 215, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 215, zoom: 1.0 }
    ];

    var state = root.createStudioStage(el, {
      title: '水位线与回撤',
      height: 430,
      duration: 10.0,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Beat Subtitles (100% faithful to study_guide.md §4 exact metrics)
        if (p < 0.34) {
          st.setSubtitle('金色阶梯线记录 510880 历史最高水位线 $M_t = \\max_{\\tau \\le t} V_\\tau$；下方对齐刻画水下回撤 $D_t = V_t/M_t - 1$。');
        } else if (p < 0.68) {
          st.setSubtitle('回撤修复不对称（$\\text{回本涨幅}=\\frac{\\text{MDD}}{1-\\text{MDD}}$）：2018 现货 $-23.63\\%\\to$ 需 $+30.94\\%$；全样本对冲 $-20.31\\%\\to+25.49\\%$；2020 对冲 $-9.28\\%\\to+10.23\\%$。');
        } else {
          st.setSubtitle('年化缩放标尺：日收益线性叠加 $\\times 252$，而独立方差可加使日波动率仅按 $\\times\\sqrt{252}\\approx 15.87$ 缩放！');
        }

        var camApi = typeof root.applyTrackCamera === 'function' ? root.applyTrackCamera : root.applyCamera;
        var cam = typeof camApi === 'function' ? camApi(ctx, w, h, 720, 430, keyframes, p) : null;
        if (cam) cam.apply(ctx);

        // =====================================================================
        // Geometry: Left 2-Pane TV Chart + Right Compact Annualization Gauge
        // =====================================================================
        var chartX = 48;
        var chartW = 448;
        var stepX = chartW / nBars;

        var topPane = { x: chartX, y: 32, w: chartW, h: 176 };
        var botPane = { x: chartX, y: 234, w: chartW, h: 160 };

        var sepX = 512;
        var gaugeAxisX = 556;
        var gaugeRight = 704;
        var gaugeTop = 54;
        var gaugeBase = 322;
        var gaugeH = gaugeBase - gaugeTop;

        function barCenterX(idx) {
          return chartX + (idx + 0.5) * stepX;
        }
        function priceToY(val) {
          var frac = (val - series.minPrice) / Math.max(1e-9, series.maxPrice - series.minPrice);
          return topPane.y + topPane.h - frac * topPane.h;
        }
        function ddToY(pct) {
          var frac = Math.min(1, Math.max(0, pct / ddMinPct));
          return botPane.y + frac * botPane.h;
        }

        // Sequential spotlight focus: dim Right during Beats 1-2 (<=0.15), dim Left during Beat 3 (<=0.18)
        var pRightFocus = easeInOutCubic(seg(p, 0.64, 0.72));
        var leftAlpha = lerp(1.0, 0.16, pRightFocus);
        var rightAlpha = lerp(0.13, 1.0, pRightFocus);

        // =====================================================================
        // 1. LEFT 2-PANE TV CHART (Full axes visible from t=0; dimmed in Beat 3)
        // =====================================================================
        ctx.save();
        ctx.globalAlpha = leftAlpha;

        ctx.save();
        // Top pane header
        drawTag(ctx, '510880 · 复权 K 线', topPane.x, 16, {
          size: 11, color: C.text, weight: '700', align: 'left'
        });
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(topPane.x + 116, 16);
        ctx.lineTo(topPane.x + 132, 16);
        ctx.stroke();
        drawMathSafe(ctx, 'HWM_t', topPane.x + 137, 16, {
          size: 10.5, color: C.spot, weight: 'bold', align: 'left', baseline: 'middle'
        });
        drawTag(ctx, '最高水位线', topPane.x + 178, 16, {
          size: 10, color: C.title, weight: '500', align: 'left'
        });
        drawTag(ctx, '2018–2026', topPane.x + topPane.w, 16, {
          size: 10, color: C.muted, mono: true, align: 'right'
        });

        // Top pane Y-axis ticks & gridlines
        var pTicks = [0.8, 1.0, 1.2, 1.4, 1.6];
        for (var pt = 0; pt < pTicks.length; pt++) {
          var pv = pTicks[pt];
          var py = priceToY(pv);
          if (py >= topPane.y - 2 && py <= topPane.y + topPane.h + 2) {
            ctx.strokeStyle = pv === 1.0 ? 'rgba(148,163,184,0.20)' : C.grid;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(topPane.x, py);
            ctx.lineTo(topPane.x + topPane.w, py);
            ctx.stroke();
            drawTag(ctx, pv.toFixed(1), topPane.x - 6, py, {
              size: 9.5, color: pv === 1.0 ? C.text : C.muted, mono: true, align: 'right'
            });
          }
        }
        // Top pane axis spine
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(topPane.x, topPane.y);
        ctx.lineTo(topPane.x, topPane.y + topPane.h);
        ctx.lineTo(topPane.x + topPane.w, topPane.y + topPane.h);
        ctx.stroke();

        // Bottom pane header (brightened = strokes in DD_t = V_t / M_t - 1)
        drawTag(ctx, '水下回撤', botPane.x, 222, {
          size: 10.5, color: C.title, weight: '700', align: 'left'
        });
        drawMathSafe(ctx, 'DD_t = V_t / M_t - 1', botPane.x + 50, 222, {
          size: 11.5, color: '#5eead4', weight: 'bold', align: 'left', baseline: 'middle'
        });

        // Bottom pane Y-axis ticks & gridlines (0% down to -26%)
        var dTicks = [0, -10, -20, -25];
        for (var dt = 0; dt < dTicks.length; dt++) {
          var dv = dTicks[dt];
          var dy = ddToY(dv);
          ctx.strokeStyle = dv === 0 ? 'rgba(226,232,240,0.42)' : C.grid;
          ctx.lineWidth = dv === 0 ? 1.2 : 1;
          ctx.beginPath();
          ctx.moveTo(botPane.x, dy);
          ctx.lineTo(botPane.x + botPane.w, dy);
          ctx.stroke();
          drawTag(ctx, dv + '%', botPane.x - 6, dy, {
            size: 9.5, color: dv === 0 ? C.text : C.muted, mono: true, align: 'right'
          });
        }
        // Bottom pane axis spine
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(botPane.x, botPane.y);
        ctx.lineTo(botPane.x, botPane.y + botPane.h);
        ctx.lineTo(botPane.x + botPane.w, botPane.y + botPane.h);
        ctx.stroke();

        // Shared X-axis year ticks (always visible)
        for (var yi = 0; yi < series.yearTicks.length; yi++) {
          var yt = series.yearTicks[yi];
          var yx = barCenterX(yt.idx);
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(yx, botPane.y + botPane.h);
          ctx.lineTo(yx, botPane.y + botPane.h + 4);
          ctx.stroke();
          // Subtle vertical year grid across both panes
          if (yi > 0) {
            ctx.strokeStyle = 'rgba(148,163,184,0.06)';
            ctx.beginPath();
            ctx.moveTo(yx, topPane.y);
            ctx.lineTo(yx, topPane.y + topPane.h);
            ctx.moveTo(yx, botPane.y);
            ctx.lineTo(yx, botPane.y + botPane.h);
            ctx.stroke();
          }
          drawTag(ctx, yt.year, yx, botPane.y + botPane.h + 14, {
            size: 9.5,
            color: C.muted,
            mono: true,
            align: yi === 0 ? 'left' : (yi === series.yearTicks.length - 1 ? 'right' : 'center')
          });
        }

        // Hairline TV pane divider separating main 2-pane chart from right side-gauge
        ctx.strokeStyle = C.sep;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sepX, 18);
        ctx.lineTo(sepX, 398);
        ctx.stroke();
        ctx.restore();

        // =====================================================================
        // 2. TOP PANE: 510880 TV K-Lines + Glowing Gold HWM_t Ratchet
        // =====================================================================
        var pReveal = easeOutCubic(seg(p, 0.00, 0.31));
        var visCount = p < 0.32
          ? Math.max(4, Math.round(lerp(4, nBars, pReveal)))
          : nBars;
        var visCandles = series.candles.slice(0, visCount);
        var drawW = (visCount / nBars) * topPane.w;

        var pFocus = easeOutCubic(seg(p, 0.34, 0.48));
        var hlIndices = p >= 0.34 ? [series.troughSpotBucket] : null;

        // Subtle underwater curtain between HWM_t and candle close on Top Pane
        if (visCount >= 2) {
          ctx.save();
          var topFillGrad = ctx.createLinearGradient(0, topPane.y, 0, topPane.y + topPane.h);
          topFillGrad.addColorStop(0, 'rgba(247,183,49,0.06)');
          topFillGrad.addColorStop(1, 'rgba(38,166,154,0.13)');
          ctx.fillStyle = topFillGrad;
          ctx.beginPath();
          ctx.moveTo(barCenterX(0), priceToY(series.hwm[0]));
          for (var hi = 1; hi < visCount; hi++) {
            var hx = barCenterX(hi);
            // Stepped ratchet top edge
            ctx.lineTo(hx, priceToY(series.hwm[hi - 1]));
            ctx.lineTo(hx, priceToY(series.hwm[hi]));
          }
          for (var ci = visCount - 1; ci >= 0; ci--) {
            ctx.lineTo(barCenterX(ci), priceToY(series.candles[ci].c));
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Draw real 510880 TV Candlesticks
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, visCandles, topPane.x, topPane.y, drawW, topPane.h, {
            minPrice: series.minPrice,
            maxPrice: series.maxPrice,
            gridLines: 0,
            upColor: C.up,
            downColor: C.down,
            highlightIdx: hlIndices,
            highlightColor: 'rgba(38,166,154,0.14)'
          });
        }

        // Glowing Gold High-Water Mark (HWM_t) ratchet stepping monotonically across peaks
        if (visCount >= 2) {
          ctx.save();
          ctx.shadowColor = 'rgba(247,183,49,0.75)';
          ctx.shadowBlur = 9;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.1;
          ctx.lineJoin = 'miter';
          ctx.beginPath();
          ctx.moveTo(barCenterX(0), priceToY(series.hwm[0]));
          for (var rIdx = 1; rIdx < visCount; rIdx++) {
            var rx = barCenterX(rIdx);
            var yPrev = priceToY(series.hwm[rIdx - 1]);
            var yCur = priceToY(series.hwm[rIdx]);
            ctx.lineTo(rx, yPrev);
            if (yCur < yPrev - 0.2) {
              ctx.lineTo(rx, yCur);
            }
          }
          ctx.stroke();

          // Live glowing gold ratchet head dot
          var headX = barCenterX(visCount - 1);
          var headY = priceToY(series.hwm[visCount - 1]);
          ctx.fillStyle = C.spot;
          ctx.beginPath();
          ctx.arc(headX, headY, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Top Pane 2018 Peak -> Trough caliper + recovery climb arrow (Beat 2+)
        if (pFocus > 0.01) {
          var trX = barCenterX(series.troughSpotBucket);
          var yPeak = priceToY(series.peakValAtTrough);
          var yTrough = priceToY(series.troughNavVal);
          var yDropCur = lerp(yPeak, yTrough, pFocus);

          ctx.save();
          ctx.globalAlpha *= pFocus;
          // Dashed peak anchor line from 2018 peak across trough
          ctx.strokeStyle = 'rgba(247,183,49,0.55)';
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(barCenterX(series.peakBucket), yPeak);
          ctx.lineTo(trX + 36, yPeak);
          ctx.stroke();
          ctx.setLineDash([]);

          // Downward drop arrow (-23.63%)
          drawArrowVertical(ctx, trX, yPeak + 2, yDropCur, C.down, 2.0);
          // Upward recovery climb arrow (+30.94%)
          var pClimb = easeOutCubic(seg(p, 0.38, 0.50));
          if (pClimb > 0.02) {
            var yClimbCur = lerp(yTrough, yPeak, pClimb);
            drawArrowVertical(ctx, trX + 18, yTrough, yClimbCur, C.up, 2.2);
            drawTag(ctx, '高点 ' + series.peakValAtTrough.toFixed(2), trX + 24, yPeak - 11, {
              size: 9.5, color: C.spot, mono: true, align: 'left'
            });
            drawTag(ctx, '回本需 +30.94%', trX + 24, yPeak - 26, {
              size: 10, color: C.up, weight: '700', align: 'left'
            });
          }
          ctx.restore();
        }

        // =====================================================================
        // 3. BOTTOM ALIGNED PANE: Underwater Drawdown (DD_t) + Springs + Exact Metrics
        // =====================================================================
        if (visCount >= 2) {
          ctx.save();
          // Dynamic underwater shaded fill downward from 0%
          var ddGrad = ctx.createLinearGradient(0, botPane.y, 0, botPane.y + botPane.h);
          ddGrad.addColorStop(0, 'rgba(38,166,154,0.16)');
          ddGrad.addColorStop(0.65, 'rgba(38,166,154,0.34)');
          ddGrad.addColorStop(1, 'rgba(239,83,80,0.30)');
          ctx.fillStyle = ddGrad;

          ctx.beginPath();
          ctx.moveTo(barCenterX(0), ddToY(0));
          for (var di = 0; di < visCount; di++) {
            ctx.lineTo(barCenterX(di), ddToY(series.ddSpot[di]));
          }
          ctx.lineTo(barCenterX(visCount - 1), ddToY(0));
          ctx.closePath();
          ctx.fill();

          // Spot DD_t outline
          ctx.strokeStyle = C.down;
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          for (var dj = 0; dj < visCount; dj++) {
            var dx = barCenterX(dj);
            var dyy = ddToY(series.ddSpot[dj]);
            if (dj === 0) ctx.moveTo(dx, dyy);
            else ctx.lineTo(dx, dyy);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Beat 2->3: Hedged Drawdown overlay (dd_model_pct, sky-blue)
        var pHedgeLine = easeOutCubic(seg(p, 0.48, 0.64));
        if (pHedgeLine > 0.01) {
          var hCount = Math.max(2, Math.round(nBars * pHedgeLine));
          ctx.save();
          ctx.globalAlpha *= 0.92;
          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 1.65;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          for (var hk = 0; hk < hCount; hk++) {
            var hxx = barCenterX(hk);
            var hyy = ddToY(series.ddModel[hk]);
            if (hk === 0) ctx.moveTo(hxx, hyy);
            else ctx.lineTo(hxx, hyy);
          }
          ctx.stroke();
          ctx.setLineDash([]);

          // Inline legend at right of bottom pane header
          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([3, 2]);
          ctx.beginPath();
          ctx.moveTo(botPane.x + botPane.w - 86, 222);
          ctx.lineTo(botPane.x + botPane.w - 70, 222);
          ctx.stroke();
          ctx.setLineDash([]);
          drawTag(ctx, '对冲后 DD', botPane.x + botPane.w, 222, {
            size: 10, color: C.fut, weight: '600', align: 'right'
          });
          ctx.restore();
        }

        // Physical Coiled Spring + Recovery Arrow at 2018 Trough (Beat 2+)
        if (pFocus > 0.01) {
          var spX = barCenterX(series.troughSpotBucket);
          var yZeroDd = ddToY(0);
          var yMaxDd = ddToY(-23.63);
          var ySpringBot = lerp(yZeroDd + 6, yMaxDd, pFocus);

          ctx.save();
          ctx.globalAlpha *= pFocus;
          drawCoiledSpring(ctx, spX, yZeroDd, ySpringBot, 7, 5.2, C.down, 1.7);

          // Adjacent physical rebound spring arrow showing asymmetric recovery climb
          var pReb = easeOutCubic(seg(p, 0.40, 0.54));
          if (pReb > 0.02) {
            var arrX = spX + 17;
            var yArrTop = lerp(yMaxDd, yZeroDd + 4, pReb);
            drawArrowVertical(ctx, arrX, yMaxDd, yArrTop, C.up, 2.2);
            drawOpaquePill(ctx, spX - 24, yMaxDd - 3, 48, 15, 'rgba(38,166,154,0.60)', 'rgba(11,15,25,0.94)', 4);
            drawTag(ctx, '-23.63%', spX, yMaxDd + 4.5, {
              size: 9.2, color: C.down, mono: true, weight: '700', align: 'center'
            });
          }
          ctx.restore();
        }

        // Physical 2020 Drawdown Compression Piston (-17.05% -> -9.28%) + Lower-Right Formula Pill
        var pFormula = easeOutCubic(seg(p, 0.40, 0.52));
        var pCompIntro = easeOutCubic(seg(p, 0.44, 0.52));
        var pCompPress = easeInOutCubic(seg(p, 0.50, 0.66));

        // 1. Physical compression of 2020 drawdown bar from -17.05% up to -9.28%
        if (pCompIntro > 0.01) {
          var x2020 = barCenterX(series.trough2020Bucket);
          var barW20 = 10;
          var y0Dd = ddToY(0);
          var ySpot20 = ddToY(-17.05);
          var curDd20 = lerp(-17.05, -9.28, pCompPress);
          var yCur20 = ddToY(curDd20);

          ctx.save();
          ctx.globalAlpha *= pCompIntro;

          // Dashed ghost outline of original unhedged 2020 drawdown (-17.05%)
          ctx.fillStyle = 'rgba(38,166,154,0.12)';
          ctx.fillRect(x2020 - barW20 * 0.5, y0Dd, barW20, ySpot20 - y0Dd);
          ctx.strokeStyle = 'rgba(38,166,154,0.62)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([2.5, 2.5]);
          ctx.strokeRect(x2020 - barW20 * 0.5, y0Dd, barW20, ySpot20 - y0Dd);
          ctx.setLineDash([]);

          // Solid compressed 2020 hedged drawdown bar (shrinks upward from -17.05% to -9.28%)
          var compGrad = ctx.createLinearGradient(0, y0Dd, 0, yCur20);
          compGrad.addColorStop(0, 'rgba(247,183,49,0.35)');
          compGrad.addColorStop(1, 'rgba(247,183,49,0.88)');
          ctx.fillStyle = compGrad;
          ctx.fillRect(x2020 - barW20 * 0.5, y0Dd, barW20, Math.max(4, yCur20 - y0Dd));
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.3;
          ctx.strokeRect(x2020 - barW20 * 0.5, y0Dd, barW20, Math.max(4, yCur20 - y0Dd));

          // Bright horizontal piston cap at bottom of compressed bar
          ctx.fillStyle = C.ivory;
          ctx.fillRect(x2020 - barW20 * 0.5 - 2, yCur20 - 1.5, barW20 + 4, 2.5);

          // Glowing upward compression arrow inside evacuated space (-17.05% -> -9.28%)
          if (pCompPress > 0.08 && ySpot20 - yCur20 > 12) {
            drawArrowVertical(ctx, x2020, ySpot20 - 2, yCur20 + 3, C.spot, 1.9);
          }

          // Opaque dark pill for original -17.05% bottom anchor
          drawOpaquePill(ctx, x2020 - 24, ySpot20 + 4, 48, 15, 'rgba(38,166,154,0.55)', 'rgba(11,15,25,0.94)', 4);
          drawTag(ctx, '-17.05%', x2020, ySpot20 + 11.5, {
            size: 9.0, color: C.down, mono: true, weight: '700', align: 'center'
          });

          // Opaque dark micro-pill for compressed 2020 hedged -9.28% (placed cleanly in empty dark pocket)
          if (pCompPress > 0.30) {
            var pTag20 = easeOutCubic(seg(pCompPress, 0.30, 0.85));
            ctx.save();
            ctx.globalAlpha *= pTag20;
            var pill20X = 196;
            var pill20Y = 318;
            var pill20W = 58;
            var pill20H = 28;
            drawOpaquePill(ctx, pill20X, pill20Y, pill20W, pill20H, 'rgba(247,183,49,0.75)', 'rgba(11,15,25,0.95)', 5);
            drawTag(ctx, '2020 对冲', pill20X + pill20W * 0.5, pill20Y + 9, {
              size: 8.8, color: C.spot, weight: '700', align: 'center'
            });
            drawTag(ctx, curDd20.toFixed(2) + '%', pill20X + pill20W * 0.5, pill20Y + 20.5, {
              size: 9.8, color: C.ivory, mono: true, weight: '700', align: 'center'
            });
            ctx.restore();
          }

          // Clean sky-blue dot marking full-sample hedged MaxDD (-20.31%) on hedged contour
          var mTroughX = barCenterX(series.troughModelBucket);
          var mTroughY = ddToY(-20.31);
          ctx.fillStyle = C.fut;
          ctx.beginPath();
          ctx.arc(mTroughX, mTroughY, 3.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 2. Single crisp drawMath recovery formula in empty lower-right corner (opaque dark pill)
        if (pFormula > 0.01) {
          ctx.save();
          ctx.globalAlpha *= pFormula;
          var fmX = 344;
          var fmY = 347;
          var fmW = 150;
          var fmH = 39;
          drawOpaquePill(ctx, fmX, fmY, fmW, fmH, 'rgba(247,183,49,0.68)', 'rgba(11,15,25,0.96)', 6);
          drawMathSafe(ctx, '\\text{回本涨幅} = \\frac{\\text{MDD}}{1 - \\text{MDD}}', fmX + fmW * 0.5, fmY + fmH * 0.5, {
            size: 12.0, color: '#ffffff', weight: 'bold', align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // End Left 2-Pane TV Chart spotlight wrapper
        ctx.restore();

        // =====================================================================
        // 4. RIGHT COMPACT SIDE-GAUGE: Animated Annualization Scaler (×252 vs ×√252)
        //    Dimmed to <=0.15 during Beats 1-2; illuminated to 1.0 in Beat 3!
        // =====================================================================
        // Scale progression: gentle 1->21d preview in Beats 1-2, kinetic launch 21->252d in Beat 3
        var pAnnWarm = easeOutCubic(seg(p, 0.00, 0.32));
        var pAnnLaunch = easeInOutCubic(seg(p, 0.66, 0.88));
        var nDaysNow = lerp(1, 21, pAnnWarm) + lerp(0, 231, pAnnLaunch);
        var nDaysInt = Math.max(1, Math.round(nDaysNow));
        var retMult = nDaysInt;
        var volMult = Math.sqrt(nDaysInt);

        function scaleToY(val) {
          return gaugeBase - (val / 252) * gaugeH;
        }

        ctx.save();
        ctx.globalAlpha = rightAlpha;
        // Gauge header (shifted >=44px LEFT of top-right || pause icon at x=682..710)
        drawTag(ctx, '年化缩放', 524, 16, {
          size: 11, color: C.text, weight: '700', align: 'left'
        });
        drawTag(ctx, 'N=' + nDaysInt + '日', 638, 16, {
          size: 10, color: p >= 0.66 ? C.spot : C.muted, mono: true, weight: '700', align: 'right'
        });

        // Vertical axis ticks & subtle gridlines (ALWAYS visible from t = 0)
        var sTicks = [0, 50, 100, 150, 200, 252];
        for (var stIdx = 0; stIdx < sTicks.length; stIdx++) {
          var sv = sTicks[stIdx];
          var sy = scaleToY(sv);
          ctx.strokeStyle = sv === 0 ? 'rgba(226,232,240,0.40)' : (sv === 252 ? 'rgba(247,183,49,0.24)' : C.grid);
          ctx.lineWidth = sv === 0 ? 1.2 : 1;
          ctx.beginPath();
          ctx.moveTo(gaugeAxisX, sy);
          ctx.lineTo(gaugeRight, sy);
          ctx.stroke();

          drawTag(ctx, sv + '×', gaugeAxisX - 5, sy, {
            size: 9.2,
            color: sv === 252 ? C.spot : (sv === 0 ? C.text : C.muted),
            mono: true,
            align: 'right'
          });
        }

        // Gauge Y-axis spine
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(gaugeAxisX, gaugeTop);
        ctx.lineTo(gaugeAxisX, gaugeBase);
        ctx.lineTo(gaugeRight, gaugeBase);
        ctx.stroke();

        // Column 1: Linear Return Scaling (× 252)
        var col1X = 576;
        var colW = 36;
        var col1CX = col1X + colW * 0.5;
        var hRet = Math.max(2.5, (retMult / 252) * gaugeH);
        var yRetTop = gaugeBase - hRet;

        var retGrad = ctx.createLinearGradient(0, gaugeTop, 0, gaugeBase);
        retGrad.addColorStop(0, '#ef5350');
        retGrad.addColorStop(0.55, '#fb7185');
        retGrad.addColorStop(1, 'rgba(247,183,49,0.75)');
        ctx.fillStyle = retGrad;
        ctx.fillRect(col1X, yRetTop, colW, hRet);

        // Monthly stacking segments (12 × 21d = 252d) to show linear accumulation
        ctx.strokeStyle = 'rgba(11,15,25,0.42)';
        ctx.lineWidth = 1;
        for (var segM = 21; segM < retMult; segM += 21) {
          var segY = scaleToY(segM);
          ctx.beginPath();
          ctx.moveTo(col1X, segY);
          ctx.lineTo(col1X + colW, segY);
          ctx.stroke();
        }

        // Glowing top cap on Return column
        ctx.fillStyle = C.ivory;
        ctx.fillRect(col1X, yRetTop, colW, 2);

        // Live Return multiplier label (exact sync with N)
        drawTag(ctx, '×' + retMult, col1CX, Math.max(gaugeTop - 10, yRetTop - 10), {
          size: 11, color: '#fecdd3', mono: true, weight: '700', align: 'center'
        });

        // Column 2: Square-Root Volatility Scaling (× √252 ≈ 15.87)
        var col2X = 648;
        var col2CX = col2X + colW * 0.5;
        var hVol = Math.max(2.5, (volMult / 252) * gaugeH);
        var yVolTop = gaugeBase - hVol;

        // Ghost Variance column (scales linearly ×252 before taking √)
        var pGhost = easeOutCubic(seg(p, 0.68, 0.84));
        if (pGhost > 0.01) {
          ctx.save();
          ctx.globalAlpha *= pGhost;
          ctx.fillStyle = 'rgba(56,189,248,0.06)';
          ctx.fillRect(col2X, yRetTop, colW, hRet);
          ctx.strokeStyle = 'rgba(56,189,248,0.34)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3, 3]);
          ctx.strokeRect(col2X, yRetTop, colW, hRet);
          ctx.setLineDash([]);

          drawTag(ctx, '方差', col2CX, Math.max(gaugeTop - 10, yRetTop - 10), {
            size: 9.5, color: C.muted, weight: '600', align: 'center'
          });

          // Mini orthogonal random walk inside upper ghost region
          if (hRet > 90) {
            drawMiniRandomWalk(ctx, col2X + 3, yRetTop + 14, colW - 6, 46, pAnnLaunch, 0.92);
          }

          // Curved √ compression arrow collapsing 252 variance down to √252 ≈ 15.87 std dev
          var pSqrtArrow = easeOutCubic(seg(p, 0.76, 0.92));
          if (pSqrtArrow > 0.02 && hRet > 110) {
            var aStartY = yRetTop + 70;
            var aEndY = lerp(aStartY + 12, yVolTop - 22, pSqrtArrow);
            var aMidY = (aStartY + aEndY) * 0.5;
            ctx.strokeStyle = C.fut;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            if (aEndY - aStartY > 36) {
              ctx.moveTo(col2CX, aStartY);
              ctx.lineTo(col2CX, aMidY - 12);
              ctx.moveTo(col2CX, aMidY + 12);
              ctx.lineTo(col2CX, aEndY - 4);
            } else {
              ctx.moveTo(col2CX, aStartY);
              ctx.lineTo(col2CX, aEndY - 4);
            }
            ctx.stroke();

            ctx.fillStyle = C.fut;
            ctx.beginPath();
            ctx.moveTo(col2CX, aEndY);
            ctx.lineTo(col2CX - 4, aEndY - 6);
            ctx.lineTo(col2CX + 4, aEndY - 6);
            ctx.closePath();
            ctx.fill();

            drawMathSafe(ctx, '\\sqrt{\\cdot}', col2CX, aMidY, {
              size: 12.5, color: C.spot, weight: 'bold', align: 'center', baseline: 'middle'
            });
          }
          ctx.restore();
        }

        // Solid glowing sky-blue Volatility bar (honest √N height on exact 0..252 axis!)
        ctx.save();
        ctx.shadowColor = 'rgba(56,189,248,0.65)';
        ctx.shadowBlur = p >= 0.68 ? 10 : 4;
        ctx.fillStyle = C.fut;
        ctx.fillRect(col2X, yVolTop, colW, hVol);
        ctx.restore();
        ctx.fillStyle = C.ivory;
        ctx.fillRect(col2X, yVolTop, colW, 2);

        // Live Volatility multiplier readout (exact sync with √(Math.round(N)): 21日 -> ×4.6, 252日 -> ×15.87)
        drawTag(ctx, '×' + volMult.toFixed(volMult >= 10 ? 2 : 1), col2CX, yVolTop - 10, {
          size: 11, color: '#7dd3fc', mono: true, weight: '700', align: 'center'
        });

        // Column X-axis labels
        drawTag(ctx, '日收益', col1CX, gaugeBase + 13, {
          size: 10, color: '#fecdd3', weight: '700', align: 'center'
        });
        drawTag(ctx, '日波动', col2CX, gaugeBase + 13, {
          size: 10, color: '#7dd3fc', weight: '700', align: 'center'
        });

        // Integrated Bottom Math Formulas (brightened bold = strokes, no PPT box)
        var pFormulas = lerp(0.55, 1.0, easeOutCubic(seg(p, 0.66, 0.82)));
        ctx.save();
        ctx.globalAlpha *= pFormulas;
        drawMathSafe(ctx, '\\mathbb{E}[R_{\\text{ann}}] = 252\\,\\mathbb{E}[R_d]', 616, 358, {
          size: 11.2, color: '#fecdd3', weight: 'bold', align: 'center', baseline: 'middle'
        });
        drawMathSafe(ctx, '\\sigma_{\\text{ann}} = \\sqrt{252}\\,\\sigma_d \\approx 15.87\\,\\sigma_d', 616, 382, {
          size: 11.2, color: '#7dd3fc', weight: 'bold', align: 'center', baseline: 'middle'
        });
        ctx.restore();
        ctx.restore();

        if (cam) cam.reset(ctx);
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
