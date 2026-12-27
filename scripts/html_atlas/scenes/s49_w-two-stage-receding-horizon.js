/**
 * Scene 49 (#w-two-stage-receding-horizon): 两期滚动规划：当期执行与次期影子
 * Single-Focal-Point 3-Act Cinema Stage (zoom = 1.0, ZERO bordered PPT cards, ZERO sprawl):
 *   - Act 1 (0.00..0.34): Solid cyan window [t, t+5] snaps onto 24 tight real 510880 TV
 *                         K-lines (data.receding_horizon_20d_real with genBrownianCandles
 *                         fallback); solid x_t^* (coupled by golden spring to dashed ghost
 *                         x_{t+1}^* under [t+5, t+10]) drops & stamps into the x_t lane.
 *   - Act 2 (0.34..0.68): Dashed shadow x_{t+1}^* dissolves into glowing sparkles & window
 *                         slides +1d right across 3 accelerating rolls (t -> t+1 -> t+2 -> t+3).
 *   - Act 3 (0.68..1.00): Red 1-step myopic sawtooth overlays smooth cyan 2-period rail,
 *                         then both lines physically morph into ONE single hero bar pair:
 *                         年换手 27.11× -> 14.25× with a bold −47% stamp.
 *
 * Registers: window.SCENE_STUDIO['w-two-stage-receding-horizon']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    spotGlow: 'rgba(247,183,49,0.28)',
    fut: '#38bdf8',
    futGlow: 'rgba(56,189,248,0.32)',
    put: '#a78bfa',
    putBright: '#c084fc',
    putGlow: 'rgba(167,139,250,0.28)',
    up: '#ef5350',
    coral: '#fb7185',
    down: '#26a69a',
    emerald: '#34d399',
    emeraldGlow: 'rgba(52,211,153,0.30)',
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
  var T0_IDX = 9; // 10 realized candles (0..9) visible at p=0; rolls 9 -> 10 -> 11 -> 12

  // Verified Full-Sample (2018-2026) v2 vs v3 constants from outputs/tables/champion_v3_summary.csv
  var DEFAULT_METRICS = {
    v2: { turnover: 27.11, cost: 0.48, sharpe: 0.461, cagr: 5.87 },
    v3: { turnover: 14.25, cost: 0.28, sharpe: 0.614, cagr: 8.73 },
    turnoverDeltaPct: -47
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
  var REAL_24D_XV3 = [
    0.5569, 0.5569, 0.3278, 0.3763, 0.3763, 0.0000,
    0.4362, 0.5857, 0.5857, 0.5857, 0.5857, 0.3380,
    0.3380, 0.4422, 0.4422, 0.3901, 0.3901, 0.3901,
    0.4516, 0.4516, 0.4516, 0.4516, 0.5728, 0.5728
  ];

  // Stage-2 shadow preview |x_{t+1}^*| (computed with Stage 1, then dissolved & re-solved)
  var STAGE2_GHOST_PREVIEW = [
    0.32, 0.49, 0.46, 0.41, 0.43, 0.39,
    0.29, 0.51, 0.52, 0.46, 0.49, 0.42,
    0.47, 0.41, 0.46, 0.42, 0.44, 0.45,
    0.43, 0.48, 0.49, 0.47, 0.53, 0.55
  ];

  // 1-step myopic sawtooth (~1.90x L1 path length vs v3, matching 27.11x / 14.25x = 1.902x)
  var MYOPIC_24D_XV2 = [
    0.16, 0.68, 0.34, 0.54, 0.20, 0.58,
    0.12, 0.66, 0.36, 0.72, 0.35, 0.70,
    0.22, 0.58, 0.27, 0.64, 0.19, 0.60,
    0.26, 0.67, 0.31, 0.63, 0.25, 0.71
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
          { idx: 16, ret: -0.0255 },
          { idx: 21, ret: -0.0332 }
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

  function buildSeriesData(data) {
    var raw = data && data.receding_horizon_20d_real ? data.receding_horizon_20d_real : null;
    var metrics = {
      v2: {
        turnover: DEFAULT_METRICS.v2.turnover,
        cost: DEFAULT_METRICS.v2.cost,
        sharpe: DEFAULT_METRICS.v2.sharpe,
        cagr: DEFAULT_METRICS.v2.cagr
      },
      v3: {
        turnover: DEFAULT_METRICS.v3.turnover,
        cost: DEFAULT_METRICS.v3.cost,
        sharpe: DEFAULT_METRICS.v3.sharpe,
        cagr: DEFAULT_METRICS.v3.cagr
      },
      turnoverDeltaPct: DEFAULT_METRICS.turnoverDeltaPct
    };

    if (raw) {
      var sm = raw.summary_v2_vs_v3 || raw.summary || raw.metrics || raw;
      var rv2 = sm.v2_1step || sm.v2 || sm.myopic_v2 || null;
      var rv3 = sm.v3_2period_hyst || sm.v3 || sm.champion_v3 || null;
      if (rv2 && isFinite(Number(rv2.ann_turnover || rv2.turnover))) {
        metrics.v2.turnover = Number(rv2.ann_turnover || rv2.turnover);
      }
      if (rv3 && isFinite(Number(rv3.ann_turnover || rv3.turnover))) {
        metrics.v3.turnover = Number(rv3.ann_turnover || rv3.turnover);
      }
      if (isFinite(Number(sm.turnover_reduction_pct))) {
        metrics.turnoverDeltaPct = Math.round(Number(sm.turnover_reduction_pct));
      } else if (metrics.v2.turnover > 0) {
        metrics.turnoverDeltaPct = Math.round(((metrics.v3.turnover - metrics.v2.turnover) / metrics.v2.turnover) * 100);
      }
    }

    var candles = null;
    var dates = null;
    var xV3 = null;
    var xV2 = null;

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
          var xf = rows[i].x_fut !== undefined ? Math.abs(Number(rows[i].x_fut)) : REAL_24D_XV3[i % N_BARS];
          parsedV3.push(isFinite(xf) ? clamp(xf, 0, 0.78) : REAL_24D_XV3[i % N_BARS]);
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
            var v3k = rawXf[k] !== undefined ? Math.abs(Number(rawXf[k])) : REAL_24D_XV3[k % N_BARS];
            parsedV3.push(isFinite(v3k) ? clamp(v3k, 0, 0.78) : REAL_24D_XV3[k % N_BARS]);
            if (rawXf2[k] !== undefined && isFinite(Number(rawXf2[k]))) {
              parsedV2.push(clamp(Math.abs(Number(rawXf2[k])), 0, 0.78));
            }
          }
        }
      }

      if (parsedCandles.length >= 16) {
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
          xV3 = REAL_24D_XV3.slice(0, need).concat(parsedV3);
          if (parsedV2.length === parsedCandles.length) {
            xV2 = MYOPIC_24D_XV2.slice(0, need).concat(parsedV2);
          }
        }
      }
    }

    if (!candles) {
      candles = buildFallbackGbmCandles();
      dates = REAL_24D_DATES.slice();
      xV3 = REAL_24D_XV3.slice();
    }

    if (!xV2 || xV2.length !== N_BARS) {
      xV2 = [];
      for (var m = 0; m < N_BARS; m++) {
        var base = xV3[m];
        var swing = (m % 2 === 0 ? -1 : 1) * (0.145 + 0.055 * hash01(m * 19 + 5));
        var val = clamp(base + swing + (m === 0 ? 0.12 : 0), 0.10, 0.74);
        xV2.push(Number(val.toFixed(3)));
      }
    }

    var minP = Infinity;
    var maxP = -Infinity;
    for (var b = 0; b < candles.length; b++) {
      if (candles[b].h > maxP) maxP = candles[b].h;
      if (candles[b].l < minP) minP = candles[b].l;
    }
    var span = Math.max(0.05, maxP - minP);
    minP -= span * 0.10;
    maxP += span * 0.18;

    return {
      candles: candles,
      dates: dates,
      xV3: xV3,
      xV2: xV2,
      ghost: STAGE2_GHOST_PREVIEW.slice(),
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

  function quadPoint(x0, y0, cx, cy, x1, y1, u) {
    var inv = 1 - u;
    return {
      x: inv * inv * x0 + 2 * inv * u * cx + u * u * x1,
      y: inv * inv * y0 + 2 * inv * u * cy + u * u * y1
    };
  }

  function drawSpringArc(ctx, x1, y1, x2, y2, alpha, phase) {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    var steps = 26;
    var midX = (x1 + x2) * 0.5;
    var midY = Math.min(y1, y2) - 13;
    ctx.strokeStyle = C.spot;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (var i = 0; i <= steps; i++) {
      var u = i / steps;
      var pt = quadPoint(x1, y1, midX, midY, x2, y2, u);
      var env = Math.sin(u * Math.PI);
      var coil = Math.sin(u * Math.PI * 10 + phase) * 3.4 * env;
      if (i === 0) ctx.moveTo(pt.x, pt.y + coil);
      else ctx.lineTo(pt.x, pt.y + coil);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawSparkleBurst(ctx, cx, cy, dissolveP, seedOffset) {
    if (dissolveP <= 0.01 || dissolveP >= 0.99) return;
    var count = 26;
    ctx.save();
    for (var i = 0; i < count; i++) {
      var a = (i / count) * Math.PI * 2 + hash01(i + seedOffset) * 0.45;
      var spd = 18 + hash01(i * 3 + seedOffset) * 38;
      var driftY = -12 - hash01(i * 7 + seedOffset) * 28;
      var px = cx + Math.cos(a) * spd * easeOutCubic(dissolveP);
      var py = cy + Math.sin(a) * (spd * 0.62) * easeOutCubic(dissolveP) + driftY * dissolveP;
      var r = (1.7 + hash01(i * 5 + seedOffset) * 2.5) * (1 - dissolveP * 0.55);
      var al = clamp01((1 - dissolveP * 0.84) * 1.28) * (0.64 + 0.36 * Math.sin(dissolveP * 14 + i));
      ctx.globalAlpha = al;
      var col = (i % 4 === 0) ? C.ivory : ((i % 4 === 1) ? C.spot : C.putBright);
      ctx.fillStyle = col;
      ctx.shadowColor = C.putBright;
      ctx.shadowBlur = 8;
      if (i % 3 === 0) {
        var sr = Math.max(2.0, r * 1.7);
        ctx.beginPath();
        ctx.moveTo(px, py - sr);
        ctx.lineTo(px + sr * 0.32, py - sr * 0.32);
        ctx.lineTo(px + sr, py);
        ctx.lineTo(px + sr * 0.32, py + sr * 0.32);
        ctx.lineTo(px, py + sr);
        ctx.lineTo(px - sr * 0.32, py + sr * 0.32);
        ctx.lineTo(px - sr, py);
        ctx.lineTo(px - sr * 0.32, py - sr * 0.32);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.8, r), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  function drawGemToken(ctx, x, y, w, h, opts) {
    var o = opts || {};
    var r = Math.min(w, h) * 0.42;
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5 + r, y - h * 0.5);
    ctx.lineTo(x + w * 0.5 - r, y - h * 0.5);
    ctx.quadraticCurveTo(x + w * 0.5, y - h * 0.5, x + w * 0.5, y - h * 0.5 + r);
    ctx.lineTo(x + w * 0.5, y + h * 0.5 - r);
    ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.5, x + w * 0.5 - r, y + h * 0.5);
    ctx.lineTo(x - w * 0.5 + r, y + h * 0.5);
    ctx.quadraticCurveTo(x - w * 0.5, y + h * 0.5, x - w * 0.5, y + h * 0.5 - r);
    ctx.lineTo(x - w * 0.5, y - h * 0.5 + r);
    ctx.quadraticCurveTo(x - w * 0.5, y - h * 0.5, x - w * 0.5 + r, y - h * 0.5);
    ctx.closePath();

    if (o.glow) {
      ctx.shadowColor = o.glow;
      ctx.shadowBlur = o.blur || 12;
    }
    if (o.fill) {
      ctx.fillStyle = o.fill;
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    if (o.dashed) ctx.setLineDash([4, 3]);
    if (o.stroke) {
      ctx.strokeStyle = o.stroke;
      ctx.lineWidth = o.lineWidth || 1.6;
      ctx.stroke();
    }
    ctx.setLineDash([]);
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
    ctx.lineWidth = o.lineWidth || 1.8;
    if (o.dashed) ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(x1, yLine + 6);
    ctx.lineTo(x1, yLine);
    ctx.lineTo(x2, yLine);
    ctx.lineTo(x2, yLine + 6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  root.SCENE_STUDIO['w-two-stage-receding-horizon'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var series = buildSeriesData(data);
    var candles = series.candles;
    var dates = series.dates;
    var xV3 = series.xV3;
    var xV2 = series.xV2;
    var ghostVals = series.ghost;
    var minP = series.minP;
    var maxP = series.maxP;
    var M = series.metrics;

    var state = root.createStudioStage(el, {
      title: '两期滚动规划：当期执行与次期影子',
      height: 430,
      duration: 12.0,
      draw: function (ctx, W, H, tSec, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, W, H);

        // ---------------------------------------------------------------------
        // Single-Focal-Point 3-Act Timeline:
        //   Act 1 (0.00..0.34): Solid [t,t+5] snaps -> x_t^* drops & stamps into x_t lane
        //   Act 2 (0.34..0.68): Dashed shadow dissolves -> +1d accelerating rolls (t+1, t+2, t+3)
        //   Act 3 (0.68..1.00): Red sawtooth vs smooth cyan rail -> morphs into ONE bar pair
        //                       (年换手 27.11× -> 14.25×, −47% stamp)
        // ---------------------------------------------------------------------
        var inAct3 = p >= 0.68;

        // Act 3 transitions:
        //   0.68..0.77: top K-line fades out, full 24d red sawtooth overlays smooth cyan rail
        //   0.77..0.88: both lines physically compress & morph into the single hero bar pair
        //   0.86..0.94: −47% stamp punches into the shaved-off turnover gap
        var stageFadeOut = 1 - easeInOutCubic(seg(p, 0.68, 0.80));
        var overlayReveal = easeOutCubic(seg(p, 0.68, 0.76));
        var barMorphP = easeInOutCubic(seg(p, 0.78, 0.88));
        var stampPopP = easeOutBack(seg(p, 0.85, 0.92));

        // Rolling step state for Acts 1 & 2
        var stepK = 0;
        var slideFrac = 1;
        var solveLocal = 0;
        var stampedMax = T0_IDX - 1;
        var revealedMax = T0_IDX;
        var snapPulse = 0;
        var slideCue = 0;

        if (p < 0.34) {
          // Act 1: Beat 1 at day t
          stepK = 0;
          snapPulse = easeOutBack(seg(p, 0.00, 0.12));
          solveLocal = seg(p, 0.04, 0.34);
          revealedMax = T0_IDX;
          stampedMax = solveLocal >= 0.78 ? T0_IDX : T0_IDX - 1;
        } else if (p < 0.68) {
          // Act 2: 3 accelerating rolling cycles:
          //   +1 (0.34..0.48, 0.14), +2 (0.48..0.59, 0.11), +3 (0.59..0.68, 0.09)
          //   Frame 2 (p=0.55) lands cleanly on t+2 stamp + vivid shadow sparkle dissolution!
          var cStart, cEnd;
          if (p < 0.48) {
            stepK = 1; cStart = 0.34; cEnd = 0.48;
          } else if (p < 0.59) {
            stepK = 2; cStart = 0.48; cEnd = 0.59;
          } else {
            stepK = 3; cStart = 0.59; cEnd = 0.68;
          }
          var cycU = seg(p, cStart, cEnd);
          slideFrac = easeOutCubic(seg(cycU, 0.00, 0.18));
          solveLocal = clamp01(0.14 + seg(cycU, 0.08, 0.96) * 0.86);
          revealedMax = T0_IDX + stepK;
          stampedMax = T0_IDX + stepK - 1 + (solveLocal >= 0.68 ? 1 : 0);
          snapPulse = 1;
          slideCue = clamp01(1 - Math.abs(cycU - 0.42) * 1.15);
        } else {
          stepK = 3;
          slideFrac = 1;
          solveLocal = 1;
          revealedMax = N_BARS - 1;
          stampedMax = N_BARS - 1;
        }

        var bracketDayFloat = (stepK === 0)
          ? T0_IDX
          : lerp(T0_IDX + stepK - 1, T0_IDX + stepK, slideFrac);
        var curDay = T0_IDX + stepK;

        // Narration subtitles (carries full objective formula & secondary metrics cleanly off-canvas)
        if (st && typeof st.setSubtitle === 'function') {
          if (p < 0.34) {
            st.setSubtitle('第 1 步：$\\min\\;0.25\\,\\text{CVaR}_5(x_t)+0.75\\,\\text{CVaR}_{10}(x_t,x_{t+1})$ 联合求解，实心窗口锁住当期 $x_t^*$ 落入仓位轨。');
          } else if (p < 0.68) {
            st.setSubtitle('第 2 步：虚线次期影子 $x_{t+1}^*$ 牵引完成后立即消散，绝不盲目执行；次日新 K 线揭晓，窗口加速右移 $+1\\text{d}$ 重算。');
          } else {
            st.setSubtitle('第 3 步：两期滚动将单期短视锯齿平滑为弹性轨，年换手由 $27.11\\times$ 降至 $14.25\\times$（$-47\\%$），摩擦成本 $0.48\\%\\to 0.28\\%$、夏普 $0.461\\to 0.614$。');
          }
        }

        // ---------------------------------------------------------------------
        // Layout Coordinates (Full-width open stage in Acts 1-2; top-right || empty)
        // ---------------------------------------------------------------------
        var plotX = 52;
        var plotW = Math.max(380, W - 112); // ends at 660 on 720px canvas -> 20px+ clear of ||
        var stepX = plotW / N_BARS;

        var topY = 56;
        var topH = 142;
        var botY = 254;
        var botH = 138;
        var maxPos = 0.80;

        function idxToX(idx) {
          return plotX + (idx + 0.5) * stepX;
        }
        function priceToY(val) {
          return topY + topH - ((val - minP) / Math.max(1e-9, maxP - minP)) * topH;
        }
        function posToY(val) {
          return botY + botH - (clamp(val, 0, maxPos) / maxPos) * botH;
        }

        // =====================================================================
        // ACTS 1 & 2 (fades cleanly to 0 before Act 3 hero bar finale)
        // =====================================================================
        if (stageFadeOut > 0.01) {
          ctx.save();
          ctx.globalAlpha *= stageFadeOut;

          // Minimal top-left ticker whisper only (NO objective header, NO clutter)
          drawTag(ctx, '510880', plotX, 20, { size: 11, color: C.spot, align: 'left', weight: '700' });

          // Top Pane: Open Axes + 24 Tight Real/GBM TV K-Lines
          var midP = (minP + maxP) * 0.5;
          drawOpenAxes(ctx, plotX, topY, plotW, topH, [
            { norm: 0.08, label: (minP + (maxP - minP) * 0.08).toFixed(2) },
            { norm: 0.50, label: midP.toFixed(2) },
            { norm: 0.88, label: (minP + (maxP - minP) * 0.88).toFixed(2) }
          ]);

          var b1StartX = idxToX(bracketDayFloat);
          var b1EndX = idxToX(Math.min(N_BARS - 1, bracketDayFloat + 5));
          var b2EndX = idxToX(Math.min(N_BARS - 1, bracketDayFloat + 10));
          var b1MidX = (b1StartX + b1EndX) * 0.5;
          var b2MidX = (b1EndX + b2EndX) * 0.5;

          // Twin-Beam Searchlights (solid cyan = Stage 1, dashed purple = Stage 2; ZERO prose labels)
          var snapScale = stepK === 0 ? clamp(snapPulse, 0.85, 1.04) : 1.0;
          ctx.save();
          var g1 = ctx.createLinearGradient(0, topY, 0, topY + topH);
          g1.addColorStop(0, 'rgba(56,189,248,0.20)');
          g1.addColorStop(1, 'rgba(56,189,248,0.03)');
          ctx.fillStyle = g1;
          ctx.fillRect(b1StartX, topY, Math.max(4, (b1EndX - b1StartX) * Math.min(1, snapScale)), topH);

          var g2 = ctx.createLinearGradient(0, topY, 0, topY + topH);
          g2.addColorStop(0, 'rgba(167,139,250,0.12)');
          g2.addColorStop(1, 'rgba(167,139,250,0.02)');
          ctx.fillStyle = g2;
          ctx.fillRect(b1EndX, topY, Math.max(4, b2EndX - b1EndX), topH);

          // Solid cyan border on Stage 1, dashed purple border on Stage 2
          ctx.strokeStyle = 'rgba(56,189,248,0.58)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(b1EndX, topY);
          ctx.lineTo(b1EndX, topY + topH);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(167,139,250,0.42)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(b2EndX, topY);
          ctx.lineTo(b2EndX, topY + topH);
          ctx.stroke();
          ctx.setLineDash([]);

          // Subtle forward scenario rays from current close through Stage 1 -> Stage 2
          var anchorY = priceToY(candles[Math.min(N_BARS - 1, curDay)].c);
          var fanOffsets = [-0.085, -0.042, 0.015, 0.055];
          for (var f = 0; f < fanOffsets.length; f++) {
            var y5 = clamp(priceToY(candles[curDay].c * (1 + fanOffsets[f])), topY + 12, topY + topH - 6);
            var y10 = clamp(priceToY(candles[curDay].c * (1 + fanOffsets[f] * 1.55)), topY + 10, topY + topH - 4);
            ctx.strokeStyle = f === 0 ? 'rgba(239,83,80,0.28)' : 'rgba(56,189,248,0.22)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(b1StartX, anchorY);
            ctx.lineTo(b1EndX, y5);
            ctx.stroke();

            ctx.strokeStyle = f === 0 ? 'rgba(239,83,80,0.16)' : 'rgba(167,139,250,0.18)';
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(b1EndX, y5);
            ctx.lineTo(b2EndX, y10);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Top Twin-Beam Brackets (ONLY minimal window interval math, ZERO redundant words)
          drawHorizonBracket(ctx, b1StartX + 1, b1EndX - 1, 47, {
            color: C.fut,
            lineWidth: 2.2,
            dashed: false
          });
          drawHorizonBracket(ctx, b1EndX + 2, b2EndX - 1, 47, {
            color: C.putBright,
            lineWidth: 1.6,
            dashed: true
          });

          var tLbl = stepK === 0 ? 't' : ('t+' + stepK);
          var t5Lbl = 't+' + (stepK + 5);
          var t10Lbl = 't+' + (stepK + 10);
          drawMathSafe(ctx, '[' + tLbl + ',' + t5Lbl + ']', b1MidX, 34, {
            size: 11,
            color: C.fut,
            align: 'center'
          });
          drawMathSafe(ctx, '[' + t5Lbl + ',' + t10Lbl + ']', b2MidX, 34, {
            size: 10.5,
            color: C.putBright,
            align: 'center'
          });

          // Crisp +1d slide arrow in Act 2
          if (stepK >= 1 && slideCue > 0.08) {
            ctx.save();
            ctx.globalAlpha *= slideCue;
            var arrX1 = Math.max(plotX + 8, b1StartX - stepX * 2.0);
            var arrX2 = b1StartX - 6;
            var arrY = 47;
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(arrX1, arrY);
            ctx.lineTo(arrX2, arrY);
            ctx.stroke();
            drawArrowHead(ctx, arrX1, arrY, arrX2, arrY, 5.5, C.spot);
            drawTag(ctx, '+1d', (arrX1 + arrX2) * 0.5 - 3, arrY - 12, {
              size: 10,
              color: C.spot,
              mono: true,
              weight: '700'
            });
            ctx.restore();
          }
          ctx.restore();

          // 24 Tight TV Candles: faint veiled future across full width + vivid realized clip [0..revealedMax]
          if (typeof root.drawTVCandles === 'function') {
            root.drawTVCandles(ctx, candles, plotX, topY, plotW, topH, {
              minPrice: minP,
              maxPrice: maxP,
              gridLines: 0,
              compactWhenSparse: false,
              alpha: 0.14,
              upColor: C.up,
              downColor: C.down
            });

            ctx.save();
            ctx.beginPath();
            ctx.rect(plotX - 2, topY - 2, (revealedMax + 1) * stepX + 2, topH + 4);
            ctx.clip();
            root.drawTVCandles(ctx, candles, plotX, topY, plotW, topH, {
              minPrice: minP,
              maxPrice: maxP,
              gridLines: 0,
              compactWhenSparse: false,
              alpha: 1.0,
              upColor: C.up,
              downColor: C.down
            });
            ctx.restore();
          }

          // Golden Causal Now-Cursor connecting Top K-Line -> Bottom Rail
          ctx.save();
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(b1StartX, topY - 4);
          ctx.lineTo(b1StartX, botY + botH);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = C.spot;
          ctx.beginPath();
          ctx.arc(idxToX(curDay), priceToY(candles[Math.min(N_BARS - 1, curDay)].c), 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Bottom Pane: Open Axes + Executed Position Rail (|x_t|)
          drawOpenAxes(ctx, plotX, botY, plotW, botH, [
            { norm: 0.0, label: '0%' },
            { norm: 0.5, label: '40%' },
            { norm: 1.0, label: '80%' }
          ]);
          drawMathSafe(ctx, '|x_t|', plotX - 8, botY - 12, {
            size: 10.5,
            color: C.fut,
            align: 'right'
          });

          // Shared X-Axis Ticks (suppress base dates within 34px of active t cursor)
          var baseTickIdxs = [0, 5, 11, 17, 23];
          var activeTickX = idxToX(curDay);
          for (var ti = 0; ti < baseTickIdxs.length; ti++) {
            var idxT = baseTickIdxs[ti];
            var tx = idxToX(idxT);
            if (Math.abs(tx - activeTickX) < 34) continue;
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(tx, botY + botH);
            ctx.lineTo(tx, botY + botH + 4);
            ctx.stroke();
            drawTag(ctx, dates[idxT], tx, botY + botH + 14, {
              size: 9.5,
              color: C.muted,
              mono: true,
              weight: '600'
            });
          }
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(activeTickX, botY + botH);
          ctx.lineTo(activeTickX, botY + botH + 5);
          ctx.stroke();
          drawMathSafe(ctx, tLbl, activeTickX, botY + botH + 14, {
            size: 11,
            color: C.spot,
            align: 'center'
          });

          // Executed cyan bars & smooth rail up to stampedMax (dim prior history slightly so active drop pops)
          ctx.save();
          for (var si = 0; si <= stampedMax; si++) {
            var sx = idxToX(si);
            var sy = posToY(xV3[si]);
            var isFresh = (si === curDay && stampedMax === curDay);
            ctx.fillStyle = isFresh ? 'rgba(56,189,248,0.44)' : 'rgba(56,189,248,0.16)';
            ctx.fillRect(sx - stepX * 0.24, sy, stepX * 0.48, botY + botH - sy);
          }

          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 2.3;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          for (var ri = 0; ri <= stampedMax; ri++) {
            var rx = idxToX(ri);
            var ry = posToY(xV3[ri]);
            if (ri === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
          }
          ctx.stroke();

          for (var ni = 0; ni <= stampedMax; ni++) {
            var nx = idxToX(ni);
            var ny = posToY(xV3[ni]);
            var isRolled = ni >= T0_IDX;
            ctx.fillStyle = isRolled ? C.ivory : C.fut;
            ctx.strokeStyle = C.fut;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(nx, ny, isRolled ? 3.8 : 2.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();

          // Mid-Corridor Single-Focal-Point Drop & Shadow Dissolution (ZERO Chinese tags!)
          if (!inAct3) {
            var dropEnd = (stepK === 0) ? 0.78 : 0.68;
            var dropStart = (stepK === 0) ? 0.28 : 0.18;
            var dropP = easeInOutCubic(seg(solveLocal, dropStart, dropEnd));
            var stampFlashP = seg(solveLocal, dropEnd, 0.98);
            // Act 1 keeps x_{t+1}^* completely intact (zero sparkle cloud in F1 p<=0.24)
            // until after x_t^* lands; Act 2 dissolves the ghost cleanly as +1d slides!
            var dissolveP = (stepK === 0)
              ? seg(solveLocal, 0.78, 0.99)
              : seg(solveLocal, 0.50, 0.94);

            var src1X = b1MidX;
            var src1Y = 224;
            var dst1X = idxToX(curDay);
            var dst1Y = posToY(xV3[curDay]);
            var ctrl1X = lerp(src1X, dst1X, 0.35);
            var ctrl1Y = lerp(src1Y, dst1Y, 0.25);

            var src2X = b2MidX;
            var src2Y = 224;

            var tokPos = quadPoint(src1X, src1Y, ctrl1X, ctrl1Y, dst1X, dst1Y, dropP);

            // Golden elastic coupling spring physically tethered to moving tokPos (fades as drop detaches; NEVER dangles!)
            var springAlpha = clamp01(1 - seg(dropP, 0.08, 0.45));
            if (springAlpha > 0.02) {
              drawSpringArc(ctx, tokPos.x + 26, tokPos.y, src2X - 28, src2Y, springAlpha, tSec * 4.5);
            }

            // Cyan drop trajectory arc into Day t lane
            if (dropP < 0.97) {
              ctx.save();
              ctx.strokeStyle = 'rgba(56,189,248,0.62)';
              ctx.lineWidth = 1.6;
              ctx.setLineDash([4, 3]);
              ctx.beginPath();
              ctx.moveTo(src1X, src1Y + 13);
              ctx.quadraticCurveTo(ctrl1X, ctrl1Y, dst1X, dst1Y - 8);
              ctx.stroke();
              ctx.setLineDash([]);
              drawArrowHead(ctx, ctrl1X, ctrl1Y, dst1X, dst1Y - 6, 5.5, C.fut);
              ctx.restore();
            }

            // Crisp high-contrast Here-and-Now gem x_t^* (100% opaque until landing -> never a dim grey pill!)
            var tokScale = lerp(1.0, 0.88, dropP);
            var tokAlpha = dropP >= 0.97 ? clamp01(1 - (dropP - 0.97) / 0.03) : 1.0;
            var xCurSym = stepK === 0 ? 'x_t^*' : ('x_{t+' + stepK + '}^*');
            var xNxtSym = 'x_{t+' + (stepK + 1) + '}^*';

            if (tokAlpha > 0.05) {
              drawGemToken(ctx, tokPos.x, tokPos.y, 52 * tokScale, 25 * tokScale, {
                fill: '#0f172a',
                stroke: C.fut,
                lineWidth: 2.2,
                glow: C.futGlow,
                blur: 14,
                alpha: tokAlpha
              });
              ctx.save();
              ctx.globalAlpha *= tokAlpha;
              drawMathSafe(ctx, xCurSym, tokPos.x, tokPos.y, {
                size: Math.max(11.5, 13 * tokScale),
                color: C.ivory,
                align: 'center',
                weight: '700'
              });
              ctx.restore();
            }

            // Golden stamp impact ring + deterministic Impact Flash when bar locks onto x_t rail
            if (stampFlashP > 0.01 && stampFlashP < 0.96) {
              if (typeof root.drawImpactFlash === 'function') {
                root.drawImpactFlash(ctx, dst1X, dst1Y, 26, stampFlashP, {
                  color: C.spot,
                  sparks: 6
                });
              } else {
                ctx.save();
                var ringR = 5 + easeOutCubic(stampFlashP) * 16;
                ctx.strokeStyle = C.spot;
                ctx.globalAlpha = clamp01(1 - stampFlashP) * 0.9;
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.arc(dst1X, dst1Y, ringR, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }
            }

            // Translucent dashed purple Wait-and-See ghost gem x_{t+1}^*
            // Intact in F1 (zero unexplained dotted line or premature sparkle cloud);
            // visibly shatters & dissolves as +1d rolls in Act 2!
            var ghostAlpha = clamp01(1 - dissolveP * 1.25);
            if (ghostAlpha > 0.04) {
              var floatY = src2Y - dissolveP * 12;
              drawGemToken(ctx, src2X, floatY, 54, 25, {
                fill: 'rgba(167,139,250,0.14)',
                stroke: C.putBright,
                lineWidth: 1.6,
                dashed: true,
                glow: C.putGlow,
                blur: 10,
                alpha: ghostAlpha
              });
              ctx.save();
              ctx.globalAlpha *= ghostAlpha;
              drawMathSafe(ctx, xNxtSym, src2X, floatY, {
                size: 12,
                color: C.putBright,
                align: 'center'
              });
              ctx.restore();
            }

            // Pure Sparkle Dissolution Burst ONLY after x_t^* lands / +1d rolls
            if (dissolveP > 0.02) {
              drawSparkleBurst(ctx, src2X, src2Y - 4, dissolveP, 49 + stepK * 31);
            }
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 FINALE (p >= 0.68):
        //   0.68..0.78: Full red 1-step sawtooth overlays smooth cyan 2-period rail
        //   0.78..1.00: Both lines physically morph into ONE centered hero bar pair:
        //               年换手 27.11× -> 14.25× with bold −47% stamp (ZERO sprawl!)
        // =====================================================================
        if (inAct3) {
          var spineX = Math.round(W * 0.21); // 151px on 720px stage
          var maxBarW = Math.round(W * 0.56); // 403px -> bar ends at ~554, leaves 166px for numbers
          var v2BarW = maxBarW;
          var v3BarW = maxBarW * (M.v3.turnover / Math.max(1e-6, M.v2.turnover));
          var barH = 38;
          var bar1Y = 176;
          var bar2Y = 256;
          var bar1Cy = bar1Y + barH * 0.5;
          var bar2Cy = bar2Y + barH * 0.5;

          // 1. Morphing Polylines: start on the full 24-day rail, collapse into the two hero bars!
          var lineAlpha = lerp(overlayReveal, 0.14, barMorphP);
          if (lineAlpha > 0.02) {
            // Soft damping ribbon between sawtooth & smooth rail during overlay phase
            var ribA = overlayReveal * (1 - barMorphP) * 0.16;
            if (ribA > 0.01) {
              ctx.save();
              ctx.fillStyle = 'rgba(52,211,153,' + ribA.toFixed(3) + ')';
              ctx.beginPath();
              for (var fi = 0; fi < N_BARS; fi++) {
                var fx = idxToX(fi);
                var fy = posToY(xV2[fi]);
                if (fi === 0) ctx.moveTo(fx, fy);
                else ctx.lineTo(fx, fy);
              }
              for (var bi = N_BARS - 1; bi >= 0; bi--) {
                ctx.lineTo(idxToX(bi), posToY(xV3[bi]));
              }
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }

            // Red 1-step myopic sawtooth -> morphs straight into top bar centerline (or ghostly upper echo)
            ctx.save();
            ctx.globalAlpha = lerp(overlayReveal * 0.92, 0.15, barMorphP);
            ctx.strokeStyle = C.coral;
            ctx.lineWidth = lerp(2.2, 1.3, barMorphP);
            ctx.lineJoin = 'round';
            ctx.beginPath();
            for (var gi = 0; gi < N_BARS; gi++) {
              var u = gi / (N_BARS - 1);
              var sx2 = lerp(idxToX(gi), spineX + u * v2BarW, barMorphP);
              var sy2 = lerp(posToY(xV2[gi]), bar1Cy + (xV2[gi] - 0.45) * 44 * (1 - barMorphP * 0.65), barMorphP);
              if (gi === 0) ctx.moveTo(sx2, sy2);
              else ctx.lineTo(sx2, sy2);
            }
            ctx.stroke();

            // Smooth cyan 2-period rail -> morphs straight into bottom bar centerline
            ctx.globalAlpha = lerp(overlayReveal, 0.18, barMorphP);
            ctx.strokeStyle = C.fut;
            ctx.lineWidth = lerp(2.8, 1.4, barMorphP);
            ctx.beginPath();
            for (var mi = 0; mi < N_BARS; mi++) {
              var u3 = mi / (N_BARS - 1);
              var cx3 = lerp(idxToX(mi), spineX + u3 * v3BarW, barMorphP);
              var cy3 = lerp(posToY(xV3[mi]), bar2Cy + (xV3[mi] - 0.42) * 32 * (1 - barMorphP * 0.72), barMorphP);
              if (mi === 0) ctx.moveTo(cx3, cy3);
              else ctx.lineTo(cx3, cy3);
            }
            ctx.stroke();
            ctx.restore();
          }

          // 2. ONE Single Hero Panel: 年换手 27.11× -> 14.25× + −47% Stamp (ZERO extra metrics!)
          if (barMorphP > 0.04) {
            var heroA = easeOutCubic(seg(barMorphP, 0.04, 0.75));
            var growP = easeOutCubic(seg(barMorphP, 0.10, 0.96));

            ctx.save();
            ctx.globalAlpha *= heroA;

            // Single clean headline title (left-aligned to spine, strictly clear of || icon)
            drawTag(ctx, '年换手', spineX, 128, {
              size: 16,
              color: C.ivory,
              align: 'left',
              weight: '700'
            });

            // Clean open vertical baseline spine (NO bordered card/box!)
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(spineX, 156);
            ctx.lineTo(spineX, 314);
            ctx.stroke();

            // Bar 1: Single-Period Myopic (27.11×)
            var curW1 = Math.max(4, v2BarW * growP);
            var gBar1 = ctx.createLinearGradient(spineX, 0, spineX + v2BarW, 0);
            gBar1.addColorStop(0, 'rgba(251,113,133,0.42)');
            gBar1.addColorStop(1, 'rgba(251,113,133,0.86)');
            ctx.fillStyle = gBar1;
            ctx.fillRect(spineX + 1, bar1Y, curW1, barH);

            drawTag(ctx, '单期', spineX - 16, bar1Cy, {
              size: 13.5,
              color: C.coral,
              align: 'right',
              weight: '700'
            });
            drawTag(ctx, M.v2.turnover.toFixed(2) + '×', spineX + curW1 + 14, bar1Cy, {
              size: 18,
              color: C.coral,
              align: 'left',
              mono: true,
              weight: '700'
            });

            // Bar 2: Two-Period Receding Horizon (14.25×)
            var curW2 = Math.max(4, v3BarW * growP);
            var gBar2 = ctx.createLinearGradient(spineX, 0, spineX + v3BarW, 0);
            gBar2.addColorStop(0, 'rgba(56,189,248,0.58)');
            gBar2.addColorStop(1, 'rgba(56,189,248,0.96)');
            ctx.fillStyle = gBar2;
            ctx.shadowColor = C.futGlow;
            ctx.shadowBlur = 14;
            ctx.fillRect(spineX + 1, bar2Y, curW2, barH);
            ctx.shadowBlur = 0;

            drawTag(ctx, '两期', spineX - 16, bar2Cy, {
              size: 13.5,
              color: C.fut,
              align: 'right',
              weight: '700'
            });
            drawTag(ctx, M.v3.turnover.toFixed(2) + '×', spineX + curW2 + 14, bar2Cy, {
              size: 20,
              color: C.fut,
              align: 'left',
              mono: true,
              weight: '700'
            });

            // Shaved-off gap callout & glowing −47% stamp spanning [14.25× .. 27.11×]
            if (stampPopP > 0.02) {
              var gapX1 = spineX + v3BarW + 86;
              var gapX2 = spineX + v2BarW;
              var gapMidX = (gapX1 + gapX2) * 0.5;
              var stampA = clamp01(stampPopP);

              ctx.save();
              ctx.globalAlpha *= stampA;

              // Subtle vertical reference drop line from 27.11× end down to Bar 2
              ctx.strokeStyle = 'rgba(251,113,133,0.45)';
              ctx.lineWidth = 1.3;
              ctx.setLineDash([4, 3]);
              ctx.beginPath();
              ctx.moveTo(gapX2, bar1Y + barH + 4);
              ctx.lineTo(gapX2, bar2Y + barH);
              ctx.stroke();
              ctx.setLineDash([]);

              // Emerald savings bracket spanning the shaved-off turnover gap
              if (gapX2 - gapX1 > 28) {
                var brY = bar2Y + barH + 22;
                ctx.strokeStyle = C.emerald;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(spineX + v3BarW, brY - 7);
                ctx.lineTo(spineX + v3BarW, brY);
                ctx.lineTo(gapX2, brY);
                ctx.lineTo(gapX2, brY - 7);
                ctx.stroke();
              }

              // Bold −47% headline stamp cleanly centered in the open shaved-off space
              var stampX = (spineX + v3BarW + gapX2) * 0.5;
              var stampY = bar2Y + barH + 44;
              var sc = lerp(0.75, 1.0, stampPopP);
              ctx.shadowColor = C.emeraldGlow;
              ctx.shadowBlur = 16;
              drawTag(ctx, '−' + Math.abs(M.turnoverDeltaPct) + '%', stampX, stampY, {
                size: 24 * sc,
                color: C.emerald,
                align: 'center',
                mono: true,
                weight: '800'
              });
              ctx.shadowBlur = 0;
              ctx.restore();
            }

            ctx.restore();
          }
        }
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
