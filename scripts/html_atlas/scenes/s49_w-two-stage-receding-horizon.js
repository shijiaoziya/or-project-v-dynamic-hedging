/**
 * Scene 49 (#w-two-stage-receding-horizon): 两期滚动规划：当期执行与次期影子
 * Strict 3-Act Single-Focal-Point Cinema Overhaul (zoom = 1.0, ZERO bordered PPT cards, ZERO top title bar):
 *   - Act 1 (0.00..0.34): Single-Period Myopic Sawtooth Generation — narrow red 5-day window [t, t+5]
 *                         marches across 24 real 510880 TV K-lines (02-21..03-25); each real down
 *                         candle triggers panic spike (跌→猛加 + subtle shake/flash), each rebound
 *                         candle triggers panic slash (涨→急砍), visibly drawing MYOPIC_24D_XV2
 *                         point-by-point while the red turnover odometer ticks up to 27.11×.
 *   - Act 2 (0.34..0.72): Two-Stage Receding Horizon Damping — Act 1's red sawtooth dims in-place
 *                         (alpha ~0.26) on the EXACT same axes; top expands to twin 10-day windows
 *                         (solid cyan [t, t+5] + dashed purple [t+5, t+10]). On each rolling +1d
 *                         step, a glowing golden zigzag damping spring links cyan x_t^* to the calm
 *                         purple shadow anchor x_{t+1}^*, physically holding x_t^* back from the red
 *                         myopic impulse arrow; then x_t^* stamps onto the smooth cyan rail while
 *                         purple x_{t+1}^* dissolves into faint lavender sparkles.
 *   - Act 3 (0.72..1.00): Dual-Track Dock & Payoff — window.tweenTransform smoothly docks the full
 *                         dual-track overlay (TV K-line + red sawtooth vs smooth cyan rail, alpha>=0.85)
 *                         into the upper half while open-axis v2 vs v3 bars unfold below:
 *                         27.11× (年化摩擦 0.48%) vs 14.25× (年化摩擦 0.28%（省 42%）) + 换手 −47% ✓ flash.
 *
 * Registers: window.SCENE_STUDIO['w-two-stage-receding-horizon']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    spotGlow: 'rgba(247,183,49,0.30)',
    fut: '#38bdf8',
    futGlow: 'rgba(56,189,248,0.34)',
    put: '#a78bfa',
    putBright: '#c084fc',
    putGlow: 'rgba(167,139,250,0.30)',
    up: '#ef5350',
    coral: '#fb7185',
    coralGlow: 'rgba(251,113,133,0.34)',
    down: '#26a69a',
    emerald: '#34d399',
    emeraldGlow: 'rgba(52,211,153,0.32)',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b',
    grid: 'rgba(148,163,184,0.08)',
    axis: 'rgba(148,163,184,0.34)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var N_BARS = 24;

  // Verified Full-Sample (2018-2026) v2 vs v3 friction constants from outputs/tables/champion_v3_summary.csv
  var DEFAULT_METRICS = {
    v2: { turnover: 27.11, cost: 0.48 },
    v3: { turnover: 14.25, cost: 0.28 },
    turnoverDeltaPct: -47,
    costSavePct: 42
  };

  // Authentic 24 trading days (2020-02-21 .. 2020-03-25) from market_panel.parquet + champion_v3_daily.parquet
  var REAL_24D_DATES = [
    '02-21', '02-24', '02-25', '02-26', '02-27', '02-28',
    '03-02', '03-03', '03-04', '03-05', '03-06', '03-09',
    '03-10', '03-11', '03-12', '03-13', '03-16', '03-17',
    '03-18', '03-19', '03-20', '03-23', '03-24', '03-25'
  ];

  var REAL_24D_CLOSES = [
    2.4282, 2.4108, 2.3815, 2.3888, 2.3868, 2.3157,
    2.3947, 2.3977, 2.4210, 2.4429, 2.4145, 2.3531,
    2.3894, 2.3702, 2.3380, 2.2959, 2.2381, 2.2258,
    2.1902, 2.1573, 2.1796, 2.1084, 2.1567, 2.2093
  ];

  // Exact |x_fut| executed by Champion_v3 (2-period lookahead + hysteresis) on 2020-02-21..03-25
  var TWOSTAGE_24D_XV3 = [
    0.5569, 0.5569, 0.3278, 0.3763, 0.3763, 0.0000,
    0.4362, 0.5857, 0.5857, 0.5857, 0.5857, 0.3380,
    0.3380, 0.4422, 0.4422, 0.3901, 0.3901, 0.3901,
    0.4516, 0.4516, 0.4516, 0.4516, 0.5728, 0.5728
  ];

  // Candle-synchronized 1-step myopic sawtooth (panics HIGH on real DN crash bars: 02-28, 03-09, 03-13, 03-16, 03-18, 03-23;
  // slashes LOW on real UP rebound bars: 03-02, 03-04, 03-10, 03-20, 03-24, 03-25)
  var MYOPIC_24D_XV2 = [
    0.26, 0.54, 0.64, 0.24, 0.36, 0.72,
    0.14, 0.48, 0.20, 0.16, 0.56, 0.71,
    0.17, 0.52, 0.34, 0.68, 0.72, 0.28,
    0.66, 0.58, 0.19, 0.74, 0.21, 0.16
  ];

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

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
    var c1 = 1.55;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function hash01(seed) {
    var s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function buildCandlesFromCloses(closes) {
    var out = [];
    for (var i = 0; i < closes.length; i++) {
      var c = Number(closes[i]);
      var prev = i > 0 ? Number(closes[i - 1]) : c * 0.996;
      var gap = (hash01(i * 11 + 3) - 0.48) * 0.0055 * prev;
      var o = prev + gap;
      var top = Math.max(o, c);
      var bot = Math.min(o, c);
      var body = Math.abs(c - o);
      var hiWick = (0.0025 + hash01(i * 17 + 7) * 0.0085) * c + body * 0.22;
      var loWick = (0.0025 + hash01(i * 23 + 13) * 0.0095) * c + body * 0.26;
      out.push({ o: o, h: top + hiWick, l: Math.max(0.05, bot - loWick), c: c });
    }
    return out;
  }

  function buildFallbackGbmCandles() {
    if (typeof root.genBrownianCandles === 'function') {
      return root.genBrownianCandles(N_BARS, {
        start: 2.428,
        end: 2.209,
        vol: 0.0145,
        seed: 492020,
        shocks: [
          { idx: 5, ret: -0.0302 },
          { idx: 6, ret: 0.0336 },
          { idx: 11, ret: -0.0258 },
          { idx: 12, ret: 0.0154 },
          { idx: 16, ret: -0.0255 },
          { idx: 20, ret: 0.0103 },
          { idx: 21, ret: -0.0332 },
          { idx: 22, ret: 0.0229 }
        ]
      });
    }
    return buildCandlesFromCloses(REAL_24D_CLOSES);
  }

  function shortDate(str) {
    if (!str) return '';
    var s = String(str);
    if (s.length >= 10 && s[4] === '-') return s.slice(5, 10);
    return s.slice(0, 5);
  }

  function normalizeCandle(obj, prevClose) {
    if (!obj || typeof obj !== 'object') return null;
    var c = obj.c !== undefined ? Number(obj.c) : (obj.close !== undefined ? Number(obj.close) : Number(obj.nav_spot));
    if (!isFinite(c) || c <= 0) return null;
    var o = obj.o !== undefined ? Number(obj.o) : (obj.open !== undefined ? Number(obj.open) : prevClose);
    if (!isFinite(o) || o <= 0) o = prevClose;
    var hi = obj.h !== undefined ? Number(obj.h) : (obj.high !== undefined ? Number(obj.high) : Math.max(o, c) * 1.006);
    var lo = obj.l !== undefined ? Number(obj.l) : (obj.low !== undefined ? Number(obj.low) : Math.min(o, c) * 0.994);
    hi = Math.max(hi, o, c);
    lo = Math.min(lo, o, c);
    return { o: o, h: hi, l: lo, c: c };
  }

  function buildMyopicFromCandles(candles) {
    var out = [];
    for (var i = 0; i < candles.length; i++) {
      var prevC = i > 0 ? candles[i - 1].c : candles[0].o;
      var ret = (candles[i].c - prevC) / Math.max(1e-6, prevC);
      var prevX = i > 0 ? out[i - 1] : 0.26;
      var val;
      if (ret <= -0.015) {
        // Real down shock -> myopic 1-step panics HIGH
        val = clamp(0.66 + Math.min(0.08, Math.abs(ret) * 2.2), 0.66, 0.74);
      } else if (ret >= 0.008) {
        // Real rebound -> myopic 1-step slams brakes LOW
        val = clamp(0.22 - Math.min(0.09, ret * 2.4), 0.13, 0.22);
      } else if (ret < -0.004) {
        val = prevX > 0.50 ? 0.34 : 0.56;
      } else {
        val = prevX < 0.32 ? 0.48 : 0.24;
      }
      out.push(Number(val.toFixed(3)));
    }
    return out;
  }

  function buildShadowAnchorSeries(xV3) {
    // Stage-2 shadow anchor x_{t+1}^* reflects the calm forward-5d expectation (smoothed lookahead mean)
    var out = [];
    for (var i = 0; i < xV3.length; i++) {
      var sum = 0;
      var cnt = 0;
      for (var k = 1; k <= 5; k++) {
        var idx = Math.min(xV3.length - 1, i + k);
        sum += xV3[idx];
        cnt++;
      }
      var avg = sum / Math.max(1, cnt);
      // Anchor stays calmly near forward mean (slightly damped toward 0.44)
      var anchor = clamp(lerp(avg, 0.44, 0.28), 0.26, 0.56);
      out.push(Number(anchor.toFixed(3)));
    }
    return out;
  }

  function buildCumTurnover(arr, targetTotal) {
    var raw = [0];
    for (var i = 1; i < arr.length; i++) {
      raw.push(raw[i - 1] + Math.abs(arr[i] - arr[i - 1]));
    }
    var total = Math.max(1e-6, raw[raw.length - 1]);
    var scaled = [];
    for (var j = 0; j < raw.length; j++) {
      scaled.push((raw[j] / total) * targetTotal);
    }
    return scaled;
  }

  function buildSeriesData(data) {
    var raw = data && data.receding_horizon_20d_real ? data.receding_horizon_20d_real : null;
    var metrics = {
      v2: {
        turnover: DEFAULT_METRICS.v2.turnover,
        cost: DEFAULT_METRICS.v2.cost
      },
      v3: {
        turnover: DEFAULT_METRICS.v3.turnover,
        cost: DEFAULT_METRICS.v3.cost
      },
      turnoverDeltaPct: DEFAULT_METRICS.turnoverDeltaPct,
      costSavePct: DEFAULT_METRICS.costSavePct
    };

    if (raw) {
      var sm = raw.summary_v2_vs_v3 || raw.summary || raw.metrics || raw;
      var rv2 = sm.v2_1step || sm.v2 || sm.myopic_v2 || null;
      var rv3 = sm.v3_2period_hyst || sm.v3 || sm.champion_v3 || null;
      if (rv2) {
        if (isFinite(Number(rv2.ann_turnover || rv2.turnover))) metrics.v2.turnover = Number(rv2.ann_turnover || rv2.turnover);
        if (isFinite(Number(rv2.ann_cost_drag_pct || rv2.ann_cost_pct || rv2.cost_pct || rv2.cost))) {
          var c2 = Number(rv2.ann_cost_drag_pct || rv2.ann_cost_pct || rv2.cost_pct || rv2.cost);
          metrics.v2.cost = c2 < 0.05 ? c2 * 100 : c2;
        }
      }
      if (rv3) {
        if (isFinite(Number(rv3.ann_turnover || rv3.turnover))) metrics.v3.turnover = Number(rv3.ann_turnover || rv3.turnover);
        if (isFinite(Number(rv3.ann_cost_drag_pct || rv3.ann_cost_pct || rv3.cost_pct || rv3.cost))) {
          var c3 = Number(rv3.ann_cost_drag_pct || rv3.ann_cost_pct || rv3.cost_pct || rv3.cost);
          metrics.v3.cost = c3 < 0.05 ? c3 * 100 : c3;
        }
      }
      if (isFinite(Number(sm.turnover_reduction_pct))) {
        metrics.turnoverDeltaPct = Math.round(Number(sm.turnover_reduction_pct));
      } else if (metrics.v2.turnover > 0) {
        metrics.turnoverDeltaPct = Math.round(((metrics.v3.turnover - metrics.v2.turnover) / metrics.v2.turnover) * 100);
      }
      if (isFinite(Number(sm.cost_reduction_pct))) {
        metrics.costSavePct = Math.round(Math.abs(Number(sm.cost_reduction_pct)));
      } else if (metrics.v2.cost > 0) {
        metrics.costSavePct = Math.round(((metrics.v2.cost - metrics.v3.cost) / metrics.v2.cost) * 100);
      }
    }

    var candles = null;
    var dates = null;
    var xV3 = null;
    var xV2 = null;
    var usedRealBundle = false;

    if (raw) {
      var parsedCandles = [];
      var parsedDates = [];
      var parsedV3 = [];
      var parsedV2 = [];
      var rows = Array.isArray(raw.days) ? raw.days : (Array.isArray(raw.series) ? raw.series : (Array.isArray(raw.records) ? raw.records : null));

      if (rows && rows.length >= 16) {
        var prevC = Number(rows[0].c || rows[0].close || rows[0].nav_spot || 2.41);
        for (var i = 0; i < rows.length; i++) {
          var nc = normalizeCandle(rows[i], prevC);
          if (!nc) continue;
          parsedCandles.push(nc);
          prevC = nc.c;
          parsedDates.push(shortDate(rows[i].date || rows[i].d || REAL_24D_DATES[i % N_BARS]));
          var xf = rows[i].x_fut !== undefined ? Math.abs(Number(rows[i].x_fut)) : TWOSTAGE_24D_XV3[i % N_BARS];
          parsedV3.push(isFinite(xf) ? clamp(xf, 0, 0.78) : TWOSTAGE_24D_XV3[i % N_BARS]);
          if (rows[i].x_fut_v2 !== undefined && isFinite(Number(rows[i].x_fut_v2))) {
            parsedV2.push(clamp(Math.abs(Number(rows[i].x_fut_v2)), 0, 0.78));
          }
        }
      } else {
        var hasParallelOHLC = Array.isArray(raw.o) && Array.isArray(raw.h) && Array.isArray(raw.l) && Array.isArray(raw.c) && raw.c.length >= 16;
        var rawOHLC = Array.isArray(raw.candles) ? raw.candles : (Array.isArray(raw.ohlc) ? raw.ohlc : null);
        var rawCloses = Array.isArray(raw.nav_spot) ? raw.nav_spot : (Array.isArray(raw.closes) ? raw.closes : (Array.isArray(raw.close) ? raw.close : null));
        if (hasParallelOHLC) {
          for (var pIdx = 0; pIdx < raw.c.length; pIdx++) {
            var po = Number(raw.o[pIdx]), ph = Number(raw.h[pIdx]), pl = Number(raw.l[pIdx]), pc = Number(raw.c[pIdx]);
            if (!isFinite(pc) || pc <= 0) continue;
            parsedCandles.push({
              o: isFinite(po) ? po : pc,
              h: Math.max(isFinite(ph) ? ph : pc, po, pc),
              l: Math.min(isFinite(pl) ? pl : pc, po, pc),
              c: pc
            });
          }
        } else if (rawOHLC && rawOHLC.length >= 16) {
          var pC2 = Number(rawOHLC[0].c || rawOHLC[0].close || 2.41);
          for (var j = 0; j < rawOHLC.length; j++) {
            var nc2 = normalizeCandle(rawOHLC[j], pC2);
            if (!nc2) continue;
            parsedCandles.push(nc2);
            pC2 = nc2.c;
          }
        } else if (rawCloses && rawCloses.length >= 16) {
          parsedCandles = buildCandlesFromCloses(rawCloses);
        }
        if (parsedCandles.length >= 16) {
          var rawDates = Array.isArray(raw.dates) ? raw.dates : [];
          var rawXf = Array.isArray(raw.x_fut) ? raw.x_fut : [];
          var rawXf2 = Array.isArray(raw.x_fut_v2) ? raw.x_fut_v2 : [];
          for (var k = 0; k < parsedCandles.length; k++) {
            parsedDates.push(shortDate(rawDates[k] || REAL_24D_DATES[k % N_BARS]));
            var v3k = rawXf[k] !== undefined ? Math.abs(Number(rawXf[k])) : TWOSTAGE_24D_XV3[k % N_BARS];
            parsedV3.push(isFinite(v3k) ? clamp(v3k, 0, 0.78) : TWOSTAGE_24D_XV3[k % N_BARS]);
            if (rawXf2[k] !== undefined && isFinite(Number(rawXf2[k]))) {
              parsedV2.push(clamp(Math.abs(Number(rawXf2[k])), 0, 0.78));
            }
          }
        }
      }

      if (parsedCandles.length >= 16) {
        usedRealBundle = true;
        if (parsedCandles.length >= N_BARS) {
          candles = parsedCandles.slice(0, N_BARS);
          dates = parsedDates.slice(0, N_BARS);
          xV3 = parsedV3.slice(0, N_BARS);
          if (parsedV2.length >= N_BARS) xV2 = parsedV2.slice(0, N_BARS);
        } else {
          var need = N_BARS - parsedCandles.length;
          var preCandles = buildCandlesFromCloses(REAL_24D_CLOSES.slice(0, need));
          candles = preCandles.concat(parsedCandles);
          dates = REAL_24D_DATES.slice(0, need).concat(parsedDates);
          xV3 = TWOSTAGE_24D_XV3.slice(0, need).concat(parsedV3);
          if (parsedV2.length === parsedCandles.length) {
            xV2 = MYOPIC_24D_XV2.slice(0, need).concat(parsedV2);
          }
        }
      }
    }

    if (!candles) {
      candles = buildFallbackGbmCandles();
      dates = REAL_24D_DATES.slice();
      xV3 = TWOSTAGE_24D_XV3.slice();
    }

    if (!xV2 || xV2.length !== N_BARS) {
      xV2 = usedRealBundle ? MYOPIC_24D_XV2.slice() : buildMyopicFromCandles(candles);
    }

    var rets = [];
    for (var rIdx = 0; rIdx < candles.length; rIdx++) {
      var prevClose = rIdx > 0 ? candles[rIdx - 1].c : candles[0].o;
      rets.push((candles[rIdx].c - prevClose) / Math.max(1e-6, prevClose));
    }

    var shadowAnchors = buildShadowAnchorSeries(xV3);
    var cumV2 = buildCumTurnover(xV2, metrics.v2.turnover);
    var cumV3 = buildCumTurnover(xV3, metrics.v3.turnover);

    var minP = Infinity;
    var maxP = -Infinity;
    for (var b = 0; b < candles.length; b++) {
      if (candles[b].h > maxP) maxP = candles[b].h;
      if (candles[b].l < minP) minP = candles[b].l;
    }
    var span = Math.max(0.05, maxP - minP);
    minP -= span * 0.10;
    maxP += span * 0.22;

    return {
      candles: candles,
      dates: dates,
      rets: rets,
      xV3: xV3,
      xV2: xV2,
      shadowAnchors: shadowAnchors,
      cumV2: cumV2,
      cumV3: cumV3,
      minP: minP,
      maxP: maxP,
      metrics: metrics
    };
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '700') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, {
        size: o.size || 12,
        color: o.color || C.text,
        align: o.align || 'center',
        baseline: o.baseline || 'middle',
        weight: o.weight || 'normal'
      });
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    }
  }

  function drawArrowHead(ctx, x1, y1, x2, y2, size, color) {
    var ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(ang - 0.44), y2 - size * Math.sin(ang - 0.44));
    ctx.lineTo(x2 - size * Math.cos(ang + 0.44), y2 - size * Math.sin(ang + 0.44));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Crisp glowing physical zigzag damping spring between (x1, y1) and (x2, y2)
  function drawZigzagSpring(ctx, x1, y1, x2, y2, opts) {
    var o = opts || {};
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 10) return;
    var ux = dx / len;
    var uy = dy / len;
    var nx = -uy;
    var ny = ux;
    var coils = o.coils || 7;
    var amp = o.amp || 5.5;
    var lead = Math.min(10, len * 0.14);

    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.strokeStyle = o.color || C.spot;
    ctx.lineWidth = o.lineWidth || 2.0;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (o.glow) {
      ctx.shadowColor = o.glow;
      ctx.shadowBlur = 10;
    }
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + ux * lead, y1 + uy * lead);
    var bodyLen = Math.max(4, len - lead * 2);
    for (var i = 0; i < coils; i++) {
      var tMid = (i + 0.5) / coils;
      var side = (i % 2 === 0) ? 1 : -1;
      var px = x1 + ux * (lead + tMid * bodyLen) + nx * side * amp;
      var py = y1 + uy * (lead + tMid * bodyLen) + ny * side * amp;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x2 - ux * lead, y2 - uy * lead);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  function drawSparkleDissolve(ctx, cx, cy, dissolveP, seedOffset) {
    if (dissolveP <= 0.01 || dissolveP >= 0.99) return;
    var count = 14;
    ctx.save();
    for (var i = 0; i < count; i++) {
      var a = (i / count) * Math.PI * 2 + hash01(i + seedOffset) * 0.5;
      var spd = 10 + hash01(i * 3 + seedOffset) * 24;
      var driftY = -8 - hash01(i * 7 + seedOffset) * 20;
      var px = cx + Math.cos(a) * spd * easeOutCubic(dissolveP);
      var py = cy + Math.sin(a) * (spd * 0.65) * easeOutCubic(dissolveP) + driftY * dissolveP;
      var r = (1.4 + hash01(i * 5 + seedOffset) * 1.8) * (1 - dissolveP * 0.55);
      var al = clamp01((1 - dissolveP * 0.85) * 1.15);
      ctx.globalAlpha = al;
      ctx.fillStyle = (i % 3 === 0) ? C.ivory : C.putBright;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0.6, r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawOpenAxes(ctx, x, y, w, h, yTicks) {
    ctx.save();
    ctx.lineWidth = 1;
    for (var i = 0; i < yTicks.length; i++) {
      var yt = yTicks[i];
      var py = y + (1 - yt.norm) * h;
      ctx.strokeStyle = yt.norm === 0 ? C.axis : C.grid;
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.stroke();
      if (yt.label) {
        drawTag(ctx, yt.label, x - 6, py, {
          size: 9.5,
          color: yt.color || C.muted,
          align: 'right',
          mono: true,
          weight: '600'
        });
      }
    }
    ctx.strokeStyle = C.axis;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + h);
    ctx.stroke();
    ctx.restore();
  }

  function drawHorizonBracket(ctx, x1, x2, yLine, opts) {
    var o = opts || {};
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.strokeStyle = o.color || C.fut;
    ctx.lineWidth = o.lineWidth || 1.9;
    if (o.dashed) ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(x1, yLine + 5);
    ctx.lineTo(x1, yLine);
    ctx.lineTo(x2, yLine);
    ctx.lineTo(x2, yLine + 5);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawMiniOdometer(ctx, x, yBot, hMax, val, maxVal, opts) {
    var o = opts || {};
    var barW = o.barW || 16;
    var fillH = Math.max(2, (clamp(val, 0, maxVal) / maxVal) * hMax);
    var yTop = yBot - fillH;

    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    // Open subtle vertical track spine (NO bordered card)
    ctx.strokeStyle = 'rgba(148,163,184,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, yBot - hMax);
    ctx.lineTo(x, yBot);
    ctx.stroke();

    // Glowing liquid odometer bar
    var grad = ctx.createLinearGradient(0, yTop, 0, yBot);
    grad.addColorStop(0, o.colorTop || C.coral);
    grad.addColorStop(1, o.colorBot || 'rgba(251,113,133,0.28)');
    ctx.fillStyle = grad;
    if (o.glow) {
      ctx.shadowColor = o.glow;
      ctx.shadowBlur = 10;
    }
    ctx.fillRect(x - barW * 0.5, yTop, barW, fillH);
    ctx.shadowBlur = 0;

    // Live numeric readout above bar
    drawTag(ctx, val.toFixed(1) + '×', x, Math.max(yBot - hMax - 12, yTop - 10), {
      size: o.numSize || 10.5,
      color: o.colorTop || C.coral,
      mono: true,
      weight: '700'
    });
    if (o.label) {
      drawTag(ctx, o.label, x, yBot + 14, {
        size: 9.5,
        color: o.labelColor || C.muted,
        weight: '700'
      });
    }
    ctx.restore();
  }

  // Non-linear time-warp helper for Act 2 so the rolling horizon lingers cleanly at
  // the dramatic damping turning points (idx 11: 03-09 crash & idx 16: 03-16 crash)
  function evalAct2Cursor(u) {
    // u=0.00 -> 0, u=0.35 (p=0.473) -> 11.0 (03-09), u=0.46 (p=0.515) -> 12.2,
    // u=0.76 (p=0.629) -> 15.8, u=0.86 (p=0.667) -> 17.2 (keeps [t+5,t+10] visible at p=0.65!), u=1.00 -> 23.0
    if (u <= 0.34) return lerp(0, 10.8, easeInOutCubic(u / 0.34));
    if (u <= 0.48) return lerp(10.8, 12.2, (u - 0.34) / 0.14);
    if (u <= 0.76) return lerp(12.2, 15.8, (u - 0.48) / 0.28);
    if (u <= 0.86) return lerp(15.8, 17.2, (u - 0.76) / 0.10);
    return lerp(17.2, 23.0, (u - 0.86) / 0.14);
  }

  root.SCENE_STUDIO['w-two-stage-receding-horizon'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var series = buildSeriesData(data);
    var candles = series.candles;
    var dates = series.dates;
    var rets = series.rets;
    var xV3 = series.xV3;
    var xV2 = series.xV2;
    var shadowAnchors = series.shadowAnchors;
    var cumV2 = series.cumV2;
    var cumV3 = series.cumV3;
    var minP = series.minP;
    var maxP = series.maxP;
    var M = series.metrics;

    var SUBTITLES = [
      { p0: 0.000, p1: 0.170, text: '把时间拉长到 2020 年 2 月到 3 月的 $24$ 个真实交易日，先看单期短视模型：窄红窗 $[t, t+5]$ 只盯着眼前五天，一遇大阴线就恐慌猛加空仓。' },
      { p0: 0.170, p1: 0.340, text: '第二天只要出现阳线反抽，它又立刻急砍仓位——追涨杀跌一路扯出剧烈震荡的红色锯齿，全年换手率被推高到 $27.11\\times$。' },
      { p0: 0.340, p1: 0.530, text: '换成两期滚动规划后，视野拉宽到十天：当期蓝窗 $[t, t+5]$ 加上次期紫窗 $[t+5, t+10]$。紫色的次期影子规划 $x_{t+1}^*$ 提前把后五天的风险和返程调仓成本算进来，像金色阻尼弹簧一样拉住当期仓位 $x_t^*$。' },
      { p0: 0.530, p1: 0.720, text: '每天收盘只落地执行当期最优解 $x_t^*$，次期影子 $x_{t+1}^*$ 完成牵引任务后就消散不下单，明天窗口整体右移一天重新求解，轨迹立刻变成平滑的青色曲线。' },
      { p0: 0.720, p1: 0.880, text: '实证结果非常直接：两期滚动把年换手率从 $27.11\\times$ 压降到 $14.25\\times$，降幅达到 $47\\%$；年化交易摩擦成本同步从 $0.48\\%$ 降到 $0.28\\%$，省下 $42\\%$。' },
      { p0: 0.880, p1: 1.010, text: '到这里，两期规划的框架已经搭完整了。但这 $300$ 条历史情景只是有限样本，万一真实世界比这 $300$ 个样本更极端怎么办？这就是分布鲁棒优化要解决的问题。' }
    ];

    var state = root.createStudioStage(el, {
      height: 430,
      duration: 12.0,
      subtitles: SUBTITLES,
      draw: function (ctx, W, H, tSec, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, W, H);

        // ---------------------------------------------------------------------
        // 3-Act Single-Focal-Point Timeline:
        //   Act 1 (0.00..0.34): Narrow red 5d window [t,t+5] marches 0->23, drawing
        //                       real-time red sawtooth (跌→猛加 / 涨→急砍) + red odometer
        //   Act 2 (0.34..0.72): Red sawtooth dims in-place (alpha=0.26); twin 10d window
        //                       [t,t+5]+[t+5,t+10] rolls +1d with golden zigzag damping spring
        //                       linking cyan x_t^* to purple shadow x_{t+1}^* -> smooth cyan rail
        //   Act 3 (0.72..1.00): tweenTransform docks full dual-track chart (K-line + both rails)
        //                       to upper half while v2 vs v3 bars + 换手 −47% ✓ unfold below
        // ---------------------------------------------------------------------
        var act = p < 0.34 ? 1 : (p < 0.72 ? 2 : 3);
        var act1U = seg(p, 0.00, 0.34);
        var act2U = seg(p, 0.34, 0.72);
        var dockP = easeInOutCubic(seg(p, 0.72, 0.82));
        var barGrowP = easeOutCubic(seg(p, 0.78, 0.90));
        var stampFlashP = seg(p, 0.88, 0.98);
        var stampPopP = easeOutBack(seg(p, 0.87, 0.94));

        // Active cursor day in Acts 1 & 2
        var dayFloat = 23;
        if (act === 1) {
          // Slight linger around 02-28 (idx 5) & 03-02 (idx 6) so p=0.15 catches dramatic spike!
          if (act1U <= 0.38) dayFloat = lerp(0, 5.4, act1U / 0.38);
          else if (act1U <= 0.56) dayFloat = lerp(5.4, 7.6, (act1U - 0.38) / 0.18);
          else dayFloat = lerp(7.6, 23.0, (act1U - 0.56) / 0.44);
        } else if (act === 2) {
          dayFloat = evalAct2Cursor(act2U);
        }
        var curIdx = clamp(Math.floor(dayFloat + 0.0001), 0, N_BARS - 1);
        var fracDay = clamp01(dayFloat - curIdx);

        // Subtle deterministic micro-shake ONLY at peak Act 1 panic spikes (02-28 / 03-09 / 03-23)
        var shockImpulse = 0;
        if (act === 1 && curIdx >= 1) {
          var jumpSize = Math.abs(xV2[curIdx] - xV2[curIdx - 1]);
          if (jumpSize >= 0.34 && fracDay < 0.55) {
            shockImpulse = clamp01((0.55 - fracDay) / 0.55) * 0.65;
          }
        }
        var shakeHandle = (shockImpulse > 0.02 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shockImpulse, tSec, { maxAmp: 2.6, freq: 38 })
          : null;

        // ---------------------------------------------------------------------
        // Smooth Geometry via window.tweenTransform (Acts 1-2 Full -> Act 3 Upper Dock)
        // Strictly clears top-right || ghost button zone [W-56..W, 0..46]
        // ---------------------------------------------------------------------
        var fromTop = { x: 48, y: 46, w: Math.max(360, W - 156), h: 126 }; // w=564 (ends at 612, 70px clear of ||)
        var toTop = { x: 48, y: 16, w: Math.max(360, W - 120), h: 62 };    // w=600 (ends at 648, 34px clear of ||)
        var topRect = (typeof root.tweenTransform === 'function')
          ? root.tweenTransform(ctx, dockP, fromTop, toTop)
          : {
              x: lerp(fromTop.x, toTop.x, dockP),
              y: lerp(fromTop.y, toTop.y, dockP),
              w: lerp(fromTop.w, toTop.w, dockP),
              h: lerp(fromTop.h, toTop.h, dockP)
            };

        var fromBot = { x: 48, y: 212, w: fromTop.w, h: 180 };
        var toBot = { x: 48, y: 104, w: toTop.w, h: 128 };
        var botRect = (typeof root.tweenTransform === 'function')
          ? root.tweenTransform(ctx, dockP, fromBot, toBot)
          : {
              x: lerp(fromBot.x, toBot.x, dockP),
              y: lerp(fromBot.y, toBot.y, dockP),
              w: lerp(fromBot.w, toBot.w, dockP),
              h: lerp(fromBot.h, toBot.h, dockP)
            };

        var plotX = topRect.x;
        var plotW = topRect.w;
        var stepX = plotW / N_BARS;
        var maxPos = 0.80;

        function idxToX(idx) {
          return plotX + (idx + 0.5) * stepX;
        }
        function priceToY(val) {
          return topRect.y + topRect.h - ((val - minP) / Math.max(1e-9, maxP - minP)) * topRect.h;
        }
        function posToY(val) {
          return botRect.y + botRect.h - (clamp(val, 0, maxPos) / maxPos) * botRect.h;
        }

        // =====================================================================
        // TOP PANE: 24 Tight Real 510880 TV K-Lines + Sliding Horizon Window(s)
        // =====================================================================
        var midP = (minP + maxP) * 0.5;
        drawOpenAxes(ctx, topRect.x, topRect.y, topRect.w, topRect.h, dockP > 0.5 ? [
          { norm: 0.10, label: (minP + (maxP - minP) * 0.10).toFixed(2) },
          { norm: 0.90, label: (minP + (maxP - minP) * 0.90).toFixed(2) }
        ] : [
          { norm: 0.08, label: (minP + (maxP - minP) * 0.08).toFixed(2) },
          { norm: 0.50, label: midP.toFixed(2) },
          { norm: 0.88, label: (minP + (maxP - minP) * 0.88).toFixed(2) }
        ]);

        // Minimal ticker whisper tucked inside top-left axis corner (ZERO persistent top title bar!)
        if (dockP < 0.85) {
          ctx.save();
          ctx.globalAlpha = 1 - dockP / 0.85;
          drawTag(ctx, '510880', topRect.x + 4, topRect.y - 14, {
            size: 10.5,
            color: C.spot,
            align: 'left',
            weight: '700'
          });
          ctx.restore();
        }

        // Active Sliding Window Highlights on Top Pane (Act 1: narrow red 5d; Act 2: twin 10d)
        var winFade = 1 - easeOutCubic(seg(p, 0.72, 0.79));
        var curX = idxToX(dayFloat);
        if (winFade > 0.02) {
          ctx.save();
          ctx.globalAlpha *= winFade;

          if (act === 1) {
            // Narrow Red 5-Day Myopic Window [t, t+5]
            var rEndIdx = Math.min(N_BARS - 0.5, dayFloat + 4.5);
            var rStartX = Math.max(plotX, curX - stepX * 0.45);
            var rEndX = plotX + (rEndIdx + 0.5) * stepX;
            var rW = Math.max(stepX, rEndX - rStartX);

            var gRed = ctx.createLinearGradient(0, topRect.y, 0, topRect.y + topRect.h);
            gRed.addColorStop(0, 'rgba(251,113,133,0.22)');
            gRed.addColorStop(1, 'rgba(251,113,133,0.03)');
            ctx.fillStyle = gRed;
            ctx.fillRect(rStartX, topRect.y, rW, topRect.h);

            // Highlight current day candle column sharply
            ctx.fillStyle = rets[curIdx] < 0 ? 'rgba(38,166,154,0.20)' : 'rgba(239,83,80,0.20)';
            ctx.fillRect(idxToX(curIdx) - stepX * 0.5, topRect.y, stepX, topRect.h);

            ctx.strokeStyle = 'rgba(251,113,133,0.65)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(rStartX, topRect.y);
            ctx.lineTo(rStartX, topRect.y + topRect.h);
            ctx.moveTo(rStartX + rW, topRect.y);
            ctx.lineTo(rStartX + rW, topRect.y + topRect.h);
            ctx.stroke();

            drawHorizonBracket(ctx, rStartX, rStartX + rW, topRect.y - 8, {
              color: C.coral,
              lineWidth: 2.0,
              dashed: false
            });
            var lblX1 = clamp(rStartX + rW * 0.5, plotX + 46, plotX + plotW - 36);
            drawMathSafe(ctx, '[t,t+5]', lblX1, topRect.y - 20, {
              size: 10.5,
              color: C.coral,
              align: 'center'
            });
          } else {
            // Twin-Beam 10-Day Receding Horizon: Solid Cyan [t, t+5] + Dashed Purple [t+5, t+10]
            var b1StartX = curX;
            var b1EndIdx = Math.min(N_BARS - 0.5, dayFloat + 5);
            var b2EndIdx = Math.min(N_BARS - 0.5, dayFloat + 10);
            var b1EndX = plotX + (b1EndIdx + 0.5) * stepX;
            var b2EndX = plotX + (b2EndIdx + 0.5) * stepX;

            if (b1EndX > b1StartX + 4) {
              var gCyan = ctx.createLinearGradient(0, topRect.y, 0, topRect.y + topRect.h);
              gCyan.addColorStop(0, 'rgba(56,189,248,0.20)');
              gCyan.addColorStop(1, 'rgba(56,189,248,0.03)');
              ctx.fillStyle = gCyan;
              ctx.fillRect(b1StartX, topRect.y, b1EndX - b1StartX, topRect.h);

              ctx.strokeStyle = 'rgba(56,189,248,0.62)';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(b1EndX, topRect.y);
              ctx.lineTo(b1EndX, topRect.y + topRect.h);
              ctx.stroke();

              drawHorizonBracket(ctx, b1StartX + 1, b1EndX - 1, topRect.y - 8, {
                color: C.fut,
                lineWidth: 2.1,
                dashed: false
              });
              if (b1EndX - b1StartX >= 44) {
                drawMathSafe(ctx, '[t,t+5]', (b1StartX + b1EndX) * 0.5, topRect.y - 20, {
                  size: 10.5,
                  color: C.fut,
                  align: 'center'
                });
              }
              if (b1EndX - b1StartX >= 50) {
                drawTag(ctx, '当期落地', (b1StartX + b1EndX) * 0.5, topRect.y + 10, {
                  size: 9.5,
                  color: C.fut,
                  align: 'center',
                  weight: '700'
                });
              }
            }

            if (b2EndX > b1EndX + 8) {
              var gPurp = ctx.createLinearGradient(0, topRect.y, 0, topRect.y + topRect.h);
              gPurp.addColorStop(0, 'rgba(167,139,250,0.16)');
              gPurp.addColorStop(1, 'rgba(167,139,250,0.02)');
              ctx.fillStyle = gPurp;
              ctx.fillRect(b1EndX, topRect.y, b2EndX - b1EndX, topRect.h);

              ctx.strokeStyle = 'rgba(167,139,250,0.50)';
              ctx.lineWidth = 1.3;
              ctx.setLineDash([4, 3]);
              ctx.beginPath();
              ctx.moveTo(b2EndX, topRect.y);
              ctx.lineTo(b2EndX, topRect.y + topRect.h);
              ctx.stroke();
              ctx.setLineDash([]);

              drawHorizonBracket(ctx, b1EndX + 2, b2EndX - 1, topRect.y - 8, {
                color: C.putBright,
                lineWidth: 1.7,
                dashed: true
              });
              if (b2EndX - b1EndX >= 52) {
                drawMathSafe(ctx, '[t+5,t+10]', (b1EndX + b2EndX) * 0.5, topRect.y - 20, {
                  size: 10,
                  color: C.putBright,
                  align: 'center'
                });
              }
              if (b2EndX - b1EndX >= 64) {
                drawTag(ctx, '预判·次日重算', (b1EndX + b2EndX) * 0.5, topRect.y + 10, {
                  size: 9.2,
                  color: C.putBright,
                  align: 'center',
                  weight: '700'
                });
              }
            }

            // Crisp +1d forward slide arrow cleanly left of [t,t+5]
            if (curIdx >= 2 && curIdx <= 21) {
              var aX2 = b1StartX - 5;
              var aX1 = Math.max(plotX + 6, b1StartX - stepX * 1.7);
              if (aX2 - aX1 >= 14) {
                ctx.strokeStyle = C.spot;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(aX1, topRect.y - 8);
                ctx.lineTo(aX2, topRect.y - 8);
                ctx.stroke();
                drawArrowHead(ctx, aX1, topRect.y - 8, aX2, topRect.y - 8, 5, C.spot);
                drawTag(ctx, '+1d', (aX1 + aX2) * 0.5 - 2, topRect.y - 20, {
                  size: 9.5,
                  color: C.spot,
                  mono: true,
                  weight: '700'
                });
              }
            }
          }

          ctx.restore();
        }

        // Draw ALL 24 tight TV candles (full continuous tape; veiled ahead of cursor in Acts 1-2, 100% crisp in Act 3)
        if (typeof root.drawTVCandles === 'function') {
          var revealCount = (act === 3) ? N_BARS : (curIdx + 1);
          root.drawTVCandles(ctx, candles, topRect.x, topRect.y, topRect.w, topRect.h, {
            minPrice: minP,
            maxPrice: maxP,
            gridLines: 0,
            compactWhenSparse: false,
            alpha: (act === 3) ? 0.92 : 0.18,
            upColor: C.up,
            downColor: C.down
          });

          if (act < 3 && revealCount < N_BARS) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(topRect.x - 2, topRect.y - 2, revealCount * stepX + 2, topRect.h + 4);
            ctx.clip();
            root.drawTVCandles(ctx, candles, topRect.x, topRect.y, topRect.w, topRect.h, {
              minPrice: minP,
              maxPrice: maxP,
              gridLines: 0,
              compactWhenSparse: false,
              alpha: 1.0,
              upColor: C.up,
              downColor: C.down
            });
            ctx.restore();
          } else if (act < 3 && revealCount >= N_BARS) {
            root.drawTVCandles(ctx, candles, topRect.x, topRect.y, topRect.w, topRect.h, {
              minPrice: minP,
              maxPrice: maxP,
              gridLines: 0,
              compactWhenSparse: false,
              alpha: 1.0,
              upColor: C.up,
              downColor: C.down
            });
          }
        }

        // Vertical Causal Tether from Current Candle straight down into Bottom Position Rail
        if (winFade > 0.02) {
          var liveCandleX = idxToX(curIdx);
          var liveCandleY = priceToY(candles[curIdx].c);
          ctx.save();
          ctx.globalAlpha *= winFade;
          ctx.strokeStyle = act === 1 ? 'rgba(251,113,133,0.65)' : 'rgba(247,183,49,0.72)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(liveCandleX, liveCandleY);
          ctx.lineTo(liveCandleX, botRect.y + botRect.h);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = act === 1 ? C.coral : C.spot;
          ctx.beginPath();
          ctx.arc(liveCandleX, liveCandleY, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // =====================================================================
        // BOTTOM PANE (Acts 1-2) -> DOCKED DUAL-TRACK OVERLAY (Act 3)
        // =====================================================================
        drawOpenAxes(ctx, botRect.x, botRect.y, botRect.w, botRect.h, [
          { norm: 0.0, label: '0%' },
          { norm: 0.5, label: '40%' },
          { norm: 1.0, label: '80%' }
        ]);
        drawMathSafe(ctx, '|x_t|', botRect.x - 8, botRect.y - 10, {
          size: 10.5,
          color: act === 1 ? C.coral : C.fut,
          align: 'right'
        });

        // Shared X-Axis Date Ticks along bottom of position pane
        var baseTicks = [0, 5, 11, 16, 23];
        var actTickX = idxToX(curIdx);
        for (var ti = 0; ti < baseTicks.length; ti++) {
          var tIdx = baseTicks[ti];
          var tx = idxToX(tIdx);
          if (act < 3 && Math.abs(tx - actTickX) < 30) continue;
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(tx, botRect.y + botRect.h);
          ctx.lineTo(tx, botRect.y + botRect.h + 4);
          ctx.stroke();
          drawTag(ctx, dates[tIdx], tx, botRect.y + botRect.h + 13, {
            size: 9.2,
            color: C.muted,
            mono: true,
            weight: '600'
          });
        }
        if (act < 3) {
          ctx.strokeStyle = act === 1 ? C.coral : C.spot;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(actTickX, botRect.y + botRect.h);
          ctx.lineTo(actTickX, botRect.y + botRect.h + 5);
          ctx.stroke();
          drawTag(ctx, dates[curIdx], actTickX, botRect.y + botRect.h + 13, {
            size: 9.5,
            color: act === 1 ? C.coral : C.spot,
            mono: true,
            weight: '700'
          });
        }

        // ---------------------------------------------------------------------
        // ACT 1: Real-Time Red Sawtooth Generation + Vertical Cost Spikes + Red Odometer
        // (ZERO cyan line, ZERO Act 3 bars!)
        // ---------------------------------------------------------------------
        if (act === 1) {
          var v2HeadX = curIdx < N_BARS - 1 ? lerp(idxToX(curIdx), idxToX(curIdx + 1), fracDay) : idxToX(N_BARS - 1);
          var v2HeadVal = curIdx < N_BARS - 1 ? lerp(xV2[curIdx], xV2[curIdx + 1], easeOutCubic(fracDay)) : xV2[N_BARS - 1];
          var v2HeadY = posToY(v2HeadVal);

          // Subtle vertical red friction-spike bars at each sharp whipsaw reversal
          ctx.save();
          for (var vi = 1; vi <= curIdx; vi++) {
            var delta = Math.abs(xV2[vi] - xV2[vi - 1]);
            if (delta >= 0.24) {
              var vx = idxToX(vi);
              var yA = posToY(xV2[vi - 1]);
              var yB = posToY(xV2[vi]);
              ctx.strokeStyle = 'rgba(251,113,133,0.38)';
              ctx.lineWidth = 4.5;
              ctx.beginPath();
              ctx.moveTo(vx, yA);
              ctx.lineTo(vx, yB);
              ctx.stroke();
            }
          }

          // Vivid red sawtooth polyline up to current animated head
          ctx.strokeStyle = C.coral;
          ctx.lineWidth = 2.5;
          ctx.lineJoin = 'miter';
          ctx.shadowColor = C.coralGlow;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          for (var mi = 0; mi <= curIdx; mi++) {
            var mx = idxToX(mi);
            var my = posToY(xV2[mi]);
            if (mi === 0) ctx.moveTo(mx, my);
            else ctx.lineTo(mx, my);
          }
          if (curIdx < N_BARS - 1) ctx.lineTo(v2HeadX, v2HeadY);
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Nodes along red sawtooth
          for (var ni = 0; ni <= curIdx; ni++) {
            ctx.fillStyle = ni === curIdx ? C.ivory : C.coral;
            ctx.beginPath();
            ctx.arc(idxToX(ni), posToY(xV2[ni]), ni === curIdx ? 4.2 : 2.6, 0, Math.PI * 2);
            ctx.fill();
          }

          // Live panic spike/slash micro-callouts synced 1:1 with real candle direction!
          var curStepDelta = curIdx > 0 ? (xV2[curIdx] - xV2[curIdx - 1]) : 0;
          var curPtX = idxToX(curIdx);
          var curPtY = posToY(xV2[curIdx]);
          if (curIdx >= 6) {
            // Keep the textbook 02-28 crash peak subtly labeled once passed
            drawTag(ctx, '跌→猛加', idxToX(5), Math.max(botRect.y + 12, posToY(xV2[5]) - 15), {
              size: 9.5,
              color: curIdx === 6 ? C.coral : 'rgba(251,113,133,0.72)',
              weight: '700'
            });
          }
          if (curIdx >= 7) {
            // Always keep the 03-02 rebound trough tag visible cleanly below the trough (zero sawtooth collision!)
            drawTag(ctx, '涨→猛砍', idxToX(6), Math.min(botRect.y + botRect.h - 11, posToY(xV2[6]) + 17), {
              size: 9.5,
              color: 'rgba(247,183,49,0.82)',
              align: 'center',
              weight: '700'
            });
          }
          if (curStepDelta >= 0.24 && rets[curIdx] < 0) {
            if (typeof root.drawImpactFlash === 'function' && fracDay < 0.72) {
              root.drawImpactFlash(ctx, curPtX, curPtY, 24, fracDay / 0.72, { color: C.coral, sparks: 6 });
            }
            // If next bar rises even higher (e.g. 03-06 -> 03-09), lift & shift cleanly left-above so zero line/dot collision!
            var nextRises = (curIdx < N_BARS - 1 && xV2[curIdx + 1] > xV2[curIdx] + 0.04);
            var peakLblX = nextRises ? Math.max(plotX + 42, curPtX - 8) : clamp(curPtX, plotX + 34, plotX + plotW - 34);
            var peakLblY = Math.max(botRect.y + 12, (nextRises ? Math.min(curPtY, v2HeadY) - 18 : curPtY - 18));
            drawTag(ctx, '跌→猛加', peakLblX, peakLblY, {
              size: 10.5,
              color: C.coral,
              align: nextRises ? 'right' : 'center',
              weight: '700'
            });
          } else if (curStepDelta <= -0.24 && rets[curIdx] > 0) {
            if (typeof root.drawImpactFlash === 'function' && fracDay < 0.72) {
              root.drawImpactFlash(ctx, curPtX, curPtY, 22, fracDay / 0.72, { color: C.spot, sparks: 5 });
            }
            var slashRight = curPtX + 24 < plotX + plotW - 44;
            drawTag(ctx, '涨→猛砍', slashRight ? curPtX + 20 : curPtX - 20, clamp(curPtY + 2, botRect.y + 16, botRect.y + botRect.h - 14), {
              size: 10.5,
              color: C.spot,
              align: slashRight ? 'left' : 'right',
              weight: '700'
            });
          }

          // Synchronized Red Mini Turnover Odometer on Right (x = 666)
          var liveTurnV2 = curIdx < N_BARS - 1 ? lerp(cumV2[curIdx], cumV2[curIdx + 1], fracDay) : M.v2.turnover;
          drawMiniOdometer(ctx, Math.min(W - 44, plotX + plotW + 52), botRect.y + botRect.h, 148, liveTurnV2, 30.0, {
            barW: 20,
            colorTop: C.coral,
            colorBot: 'rgba(251,113,133,0.22)',
            glow: C.coralGlow,
            label: '单期换手',
            labelColor: C.coral
          });
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // ACT 2: Red Sawtooth Ghost (alpha=0.26) + Golden Shadow Damping Spring -> Smooth Cyan Rail
        // ---------------------------------------------------------------------
        if (act === 2) {
          // 1. Preserve Act 1's ENTIRE red sawtooth dimmed in-place as 1:1 background ghost!
          ctx.save();
          ctx.strokeStyle = 'rgba(251,113,133,0.26)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.lineJoin = 'round';
          ctx.beginPath();
          for (var gi = 0; gi < N_BARS; gi++) {
            var gx = idxToX(gi);
            var gy = posToY(xV2[gi]);
            if (gi === 0) ctx.moveTo(gx, gy);
            else ctx.lineTo(gx, gy);
          }
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // 2. Soft emerald damping fill between red ghost & stamped cyan smooth rail up to curIdx
          if (curIdx >= 1) {
            ctx.save();
            ctx.fillStyle = 'rgba(52,211,153,0.12)';
            ctx.beginPath();
            for (var fi = 0; fi <= curIdx; fi++) {
              if (fi === 0) ctx.moveTo(idxToX(fi), posToY(xV2[fi]));
              else ctx.lineTo(idxToX(fi), posToY(xV2[fi]));
            }
            for (var bi = curIdx; bi >= 0; bi--) {
              ctx.lineTo(idxToX(bi), posToY(xV3[bi]));
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // 3. Smooth Cyan 2-Period Executed Rail up to curIdx
          ctx.save();
          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 2.8;
          ctx.lineJoin = 'round';
          ctx.shadowColor = C.futGlow;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          for (var ci = 0; ci <= curIdx; ci++) {
            var cx = idxToX(ci);
            var cy = posToY(xV3[ci]);
            if (ci === 0) ctx.moveTo(cx, cy);
            else ctx.lineTo(cx, cy);
          }
          ctx.stroke();
          ctx.shadowBlur = 0;

          for (var cni = 0; cni <= curIdx; cni++) {
            ctx.fillStyle = cni === curIdx ? C.ivory : C.fut;
            ctx.strokeStyle = C.fut;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(idxToX(cni), posToY(xV3[cni]), cni === curIdx ? 4.8 : 2.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();

          // 4. CORE PHYSICAL MECHANISM: Red Myopic Impulse Arrow vs Purple Shadow Anchor + Golden Zigzag Spring!
          var curNodeX = idxToX(curIdx);
          var curNodeY = posToY(xV3[curIdx]);
          var myopicY = posToY(xV2[curIdx]);
          var anchorIdx = Math.min(N_BARS - 1, curIdx + 5);
          var anchorX = (anchorIdx > curIdx + 1) ? idxToX(anchorIdx) : Math.min(plotX + plotW - 18, curNodeX + 68);
          var anchorY = posToY(shadowAnchors[curIdx]);

          // (a) Red dashed impulse arrow showing where 1-step myopic WANTED to yank x_t
          var impulseGap = myopicY - curNodeY;
          if (Math.abs(impulseGap) >= 18) {
            ctx.save();
            ctx.strokeStyle = 'rgba(251,113,133,0.85)';
            ctx.lineWidth = 1.8;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(curNodeX, curNodeY + (impulseGap > 0 ? 7 : -7));
            ctx.lineTo(curNodeX, myopicY - (impulseGap > 0 ? 6 : -6));
            ctx.stroke();
            ctx.setLineDash([]);
            drawArrowHead(ctx, curNodeX, curNodeY, curNodeX, myopicY, 6, C.coral);

            // Hollow red ring at rejected myopic extreme
            ctx.strokeStyle = C.coral;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(curNodeX, myopicY, 4.2, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // (b) Stage-2 Purple Shadow Anchor x_{t+1}^* + Golden Zigzag Damping Spring (executes Stage 1, dissolves Stage 2!)
          var dissolveP = seg(fracDay, 0.72, 0.99);
          var anchorAlpha = clamp01(1 - dissolveP * 1.15);

          if (anchorAlpha > 0.05 && curIdx <= N_BARS - 2) {
            // Glowing golden zigzag damping spring physically restraining cyan x_t^* toward purple anchor x_{t+1}^*
            drawZigzagSpring(ctx, curNodeX + 6, curNodeY, anchorX - 10, anchorY, {
              coils: 7,
              amp: 5.5,
              color: C.spot,
              glow: C.spotGlow,
              lineWidth: 2.1,
              alpha: anchorAlpha
            });

            // Translucent dashed purple shadow anchor ring x_{t+1}^*
            ctx.save();
            ctx.globalAlpha *= anchorAlpha;
            ctx.fillStyle = 'rgba(167,139,250,0.18)';
            ctx.strokeStyle = C.putBright;
            ctx.lineWidth = 1.8;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(anchorX, anchorY, 8.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.setLineDash([]);

            drawMathSafe(ctx, 'x_{t+1}^*', anchorX, anchorY - 17, {
              size: 11,
              color: C.putBright,
              align: 'center'
            });
            ctx.restore();
          }

          // Crisp math label for current locked cyan decision x_t^* (strictly placed away from impulse arrow)
          var lblOffY = impulseGap < -18 ? 16 : -16;
          drawMathSafe(ctx, 'x_t^*', curNodeX - 14, clamp(curNodeY + lblOffY, botRect.y + 12, botRect.y + botRect.h - 12), {
            size: 11.5,
            color: C.fut,
            align: 'right'
          });

          // Stage-1 stamp glow + Stage-2 lavender sparkle dissolution before +1d slide
          if (dissolveP > 0.02 && curIdx <= N_BARS - 2) {
            drawSparkleDissolve(ctx, anchorX, anchorY, dissolveP, 49 + curIdx * 17);
            if (typeof root.drawImpactFlash === 'function' && dissolveP < 0.65) {
              root.drawImpactFlash(ctx, curNodeX, curNodeY, 18, dissolveP / 0.65, { color: C.fut, sparks: 5 });
            }
          }

          // Dual Side-by-Side Mini Odometers on Right: dimmed red 27.11× vs slow-climbing cyan -> 14.25×
          var odoX1 = Math.min(W - 64, plotX + plotW + 34);
          var odoX2 = Math.min(W - 26, plotX + plotW + 72);
          var liveTurnV3 = curIdx < N_BARS - 1 ? lerp(cumV3[curIdx], cumV3[curIdx + 1], fracDay) : M.v3.turnover;
          drawMiniOdometer(ctx, odoX1, botRect.y + botRect.h, 148, M.v2.turnover, 30.0, {
            barW: 15,
            alpha: 0.36,
            colorTop: C.coral,
            colorBot: 'rgba(251,113,133,0.18)',
            numSize: 9.5,
            label: '单期',
            labelColor: C.muted
          });
          drawMiniOdometer(ctx, odoX2, botRect.y + botRect.h, 148, liveTurnV3, 30.0, {
            barW: 17,
            colorTop: C.fut,
            colorBot: 'rgba(56,189,248,0.22)',
            glow: C.futGlow,
            numSize: 10.5,
            label: '两期',
            labelColor: C.fut
          });
        }

        // ---------------------------------------------------------------------
        // ACT 3: Full Dual-Track Overlay Docked Above (NEVER ERASED!) + Open v2/v3 Bars Below
        // ---------------------------------------------------------------------
        if (act === 3) {
          // 1. Damping fill between red sawtooth & smooth cyan rail across all 24 days
          ctx.save();
          ctx.fillStyle = 'rgba(52,211,153,0.14)';
          ctx.beginPath();
          for (var afi = 0; afi < N_BARS; afi++) {
            if (afi === 0) ctx.moveTo(idxToX(afi), posToY(xV2[afi]));
            else ctx.lineTo(idxToX(afi), posToY(xV2[afi]));
          }
          for (var abi = N_BARS - 1; abi >= 0; abi--) {
            ctx.lineTo(idxToX(abi), posToY(xV3[abi]));
          }
          ctx.closePath();
          ctx.fill();

          // Red 1-step myopic sawtooth (clearly legible >= 0.78 alpha)
          ctx.strokeStyle = 'rgba(251,113,133,0.78)';
          ctx.lineWidth = 1.7;
          ctx.setLineDash([4, 3]);
          ctx.lineJoin = 'round';
          ctx.beginPath();
          for (var ari = 0; ari < N_BARS; ari++) {
            if (ari === 0) ctx.moveTo(idxToX(ari), posToY(xV2[ari]));
            else ctx.lineTo(idxToX(ari), posToY(xV2[ari]));
          }
          ctx.stroke();
          ctx.setLineDash([]);

          // Smooth cyan 2-period rail (100% crisp foreground)
          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 2.6;
          ctx.shadowColor = C.futGlow;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          for (var aci = 0; aci < N_BARS; aci++) {
            if (aci === 0) ctx.moveTo(idxToX(aci), posToY(xV3[aci]));
            else ctx.lineTo(idxToX(aci), posToY(xV3[aci]));
          }
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Minimal inline curve identifiers tucked cleanly at top of docked rail
          drawTag(ctx, '单期锯齿', botRect.x + 8, botRect.y + 10, {
            size: 9.5,
            color: C.coral,
            align: 'left',
            weight: '700'
          });
          drawTag(ctx, '两期平滑', botRect.x + 70, botRect.y + 10, {
            size: 9.5,
            color: C.fut,
            align: 'left',
            weight: '700'
          });
          ctx.restore();

          // 2. Lower Half Open-Axis Payoff Bars (ZERO PPT bordered boxes!)
          if (barGrowP > 0.02) {
            var panelA = easeOutCubic(seg(p, 0.76, 0.84));
            var spineX = Math.round(W * 0.195); // 140px on 720px canvas
            var maxBarW = Math.round(W * 0.455); // 328px -> ends at 468px
            var v2W = maxBarW * barGrowP;
            var v3Ratio = M.v3.turnover / Math.max(1e-6, M.v2.turnover);
            var v3W = maxBarW * v3Ratio * barGrowP;
            var barH = 26;
            var bar1Y = 278;
            var bar2Y = 324;
            var bar1Cy = bar1Y + barH * 0.5;
            var bar2Cy = bar2Y + barH * 0.5;
            var metaColX = spineX + maxBarW + 76; // 544px -> right-hand metric column ends ~688 < 712

            ctx.save();
            ctx.globalAlpha *= panelA;

            // Open vertical baseline spine
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(spineX, bar1Y - 6);
            ctx.lineTo(spineX, bar2Y + barH + 8);
            ctx.stroke();

            // Row 1: Single-Period Myopic (v2)
            var g1 = ctx.createLinearGradient(spineX, 0, spineX + maxBarW, 0);
            g1.addColorStop(0, 'rgba(251,113,133,0.40)');
            g1.addColorStop(1, 'rgba(251,113,133,0.88)');
            ctx.fillStyle = g1;
            ctx.fillRect(spineX + 1, bar1Y, Math.max(3, v2W), barH);

            drawTag(ctx, '单期短视 (v2)', spineX - 12, bar1Cy, {
              size: 11.5,
              color: C.coral,
              align: 'right',
              weight: '700'
            });
            drawTag(ctx, M.v2.turnover.toFixed(2) + '×', spineX + v2W + 10, bar1Cy, {
              size: 14,
              color: C.coral,
              align: 'left',
              mono: true,
              weight: '700'
            });
            drawTag(ctx, '年化摩擦 ' + M.v2.cost.toFixed(2) + '%', metaColX, bar1Cy, {
              size: 10.5,
              color: C.slate,
              align: 'left',
              mono: true,
              weight: '600'
            });

            // Row 2: Two-Period Receding Horizon (v3)
            var g2 = ctx.createLinearGradient(spineX, 0, spineX + maxBarW * v3Ratio, 0);
            g2.addColorStop(0, 'rgba(56,189,248,0.55)');
            g2.addColorStop(1, 'rgba(56,189,248,0.96)');
            ctx.fillStyle = g2;
            ctx.shadowColor = C.futGlow;
            ctx.shadowBlur = 12;
            ctx.fillRect(spineX + 1, bar2Y, Math.max(3, v3W), barH);
            ctx.shadowBlur = 0;

            drawTag(ctx, '两期滚动 (v3)', spineX - 12, bar2Cy, {
              size: 11.5,
              color: C.fut,
              align: 'right',
              weight: '700'
            });
            drawTag(ctx, M.v3.turnover.toFixed(2) + '×', spineX + v3W + 10, bar2Cy, {
              size: 14.5,
              color: C.fut,
              align: 'left',
              mono: true,
              weight: '700'
            });
            drawTag(ctx, '年化摩擦 ' + M.v3.cost.toFixed(2) + '%（省 ' + M.costSavePct + '%）', metaColX, bar2Cy, {
              size: 10.5,
              color: C.ivory,
              align: 'left',
              mono: true,
              weight: '700'
            });

            // Emerald Shaved-Off Turnover Bracket + 换手 −47% ✓ Stamp + drawImpactFlash
            if (stampPopP > 0.02) {
              var brX1 = spineX + maxBarW * v3Ratio;
              var brX2 = spineX + maxBarW;
              var brY = bar2Y + barH + 18;
              var stampX = (brX1 + brX2) * 0.5;
              var stampY = brY + 22;

              ctx.save();
              ctx.globalAlpha *= clamp01(stampPopP);

              // Dashed drop line from 27.11× end straight down to emerald bracket
              ctx.strokeStyle = 'rgba(251,113,133,0.48)';
              ctx.lineWidth = 1.2;
              ctx.setLineDash([4, 3]);
              ctx.beginPath();
              ctx.moveTo(brX2, bar1Y + barH + 3);
              ctx.lineTo(brX2, brY - 2);
              ctx.stroke();
              ctx.setLineDash([]);

              // Crisp emerald savings bracket spanning [14.25× .. 27.11×]
              ctx.strokeStyle = C.emerald;
              ctx.lineWidth = 1.9;
              ctx.beginPath();
              ctx.moveTo(brX1, brY - 7);
              ctx.lineTo(brX1, brY);
              ctx.lineTo(brX2, brY);
              ctx.lineTo(brX2, brY - 7);
              ctx.stroke();

              // Deterministic emerald impact flash on lock-in
              if (stampFlashP > 0.01 && stampFlashP < 0.96 && typeof root.drawImpactFlash === 'function') {
                root.drawImpactFlash(ctx, stampX, stampY, 34, stampFlashP, {
                  color: C.emerald,
                  sparks: 8
                });
              }

              var sc = lerp(0.80, 1.0, stampPopP);
              ctx.shadowColor = C.emeraldGlow;
              ctx.shadowBlur = 14;
              drawTag(ctx, '换手 −' + Math.abs(M.turnoverDeltaPct) + '% ✓', stampX, stampY, {
                size: 16.5 * sc,
                color: C.emerald,
                align: 'center',
                weight: '800'
              });
              ctx.shadowBlur = 0;
              ctx.restore();
            }

            ctx.restore();
          }
        }

        if (shakeHandle && typeof shakeHandle.restore === 'function') {
          shakeHandle.restore(ctx);
        }
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
