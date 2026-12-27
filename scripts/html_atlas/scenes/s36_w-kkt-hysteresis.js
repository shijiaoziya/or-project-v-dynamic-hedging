/**
 * Scene 36 (#w-kkt-hysteresis): 外层非对称滞回执行带与 6 日执行轨迹
 * 2-Pane TradingView Studio Stage (zoom = 1.0):
 *   Top Pane    : Authentic 6-day 510880 TV K-lines (D1..D3 selloff -> D4..D6 rebound)
 *   Bottom Pane : Animated asymmetric hysteresis execution band
 *                 (入场阈值 15% / 加仓步长 +3% / 减仓步长 -20% / 清仓阈值 3%)
 *                 with physical bracket gauge measuring |x_raw - x_prev|
 *                 and locking/snapping the executed position bar.
 *
 * Exact §3.4 D1..D6 table (docs/study_guide.md):
 *   D1: x_prev= 0.00, x_raw=-0.10 -> x_exec= 0.00 (休眠锁零, 0.10 < 0.15)
 *   D2: x_prev= 0.00, x_raw=-0.22 -> x_exec=-0.22 (严进开仓, 0.22 >= 0.15)
 *   D3: x_prev=-0.22, x_raw=-0.28 -> x_exec=-0.28 (快加增援, +0.06 >= 0.03)
 *   D4: x_prev=-0.28, x_raw=-0.20 -> x_exec=-0.28 (死区锁仓, -0.08 < 0.20)
 *   D5: x_prev=-0.28, x_raw=-0.06 -> x_exec=-0.06 (慢减触发, -0.22 >= 0.20)
 *   D6: x_prev=-0.06, x_raw=-0.02 -> x_exec= 0.00 (净退清仓, 0.02 <= 0.03)
 *
 * Registers: window.SCENE_STUDIO['w-kkt-hysteresis']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    panel: '#0f1626',
    spot: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    warn: '#fb923c',
    ivory: '#f8fafc',
    muted: '#64748b',
    slate: '#94a3b8',
    text: '#e2e8f0',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.38)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var THETA_ENTER = 0.15;
  var DELTA_INC = 0.03;
  var DELTA_DEC = 0.20;
  var THETA_EXIT = 0.03;
  var EPS = 1e-6;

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
    var c1 = 1.45;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 5, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '700') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.pill) {
      var tw = ctx.measureText(text).width;
      var pw = tw + (o.padX || 12);
      var ph = (o.size || 11) + 7;
      var px = o.align === 'left' ? x - 5 : (o.align === 'right' ? x - pw + 5 : x - pw * 0.5);
      roundRectPath(ctx, px, y - ph * 0.5, pw, ph, o.radius || 5);
      ctx.fillStyle = o.pillBg || 'rgba(11,15,25,0.92)';
      ctx.fill();
      if (o.pillBorder) {
        ctx.strokeStyle = o.pillBorder;
        ctx.lineWidth = o.lineWidth || 1.2;
        ctx.stroke();
      }
    }
    ctx.fillStyle = o.color || C.text;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    if (o.pill && typeof root.measureMath === 'function') {
      var met = root.measureMath(ctx, expr, o);
      var pw = met.width + 10;
      var ph = Math.max(17, (o.size || 11) + 6);
      var px = o.align === 'left' ? x - 4 : (o.align === 'right' ? x - pw + 4 : x - pw * 0.5);
      ctx.save();
      roundRectPath(ctx, px, y - ph * 0.5, pw, ph, 4);
      ctx.fillStyle = o.pillBg || 'rgba(11,15,25,0.92)';
      ctx.fill();
      if (o.pillBorder) {
        ctx.strokeStyle = o.pillBorder;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.restore();
    }
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, o);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    }
  }

  // Exact 6-branch asymmetric hysteresis transition from docs/study_guide.md §3.4
  function stepHysteresis(xPrev, xRaw) {
    var aPrev = Math.abs(xPrev);
    var aRaw = Math.abs(xRaw);
    if (aPrev < EPS) {
      if (aRaw >= THETA_ENTER) {
        return { xExec: xRaw, locked: false, kind: 'enter', tag: '严进开仓', color: C.spot };
      }
      return { xExec: 0.0, locked: true, kind: 'dormant', tag: '休眠锁零', color: C.slate };
    }
    if (aRaw >= aPrev) {
      if (aRaw - aPrev >= DELTA_INC - 1e-12) {
        return { xExec: xRaw, locked: false, kind: 'inc', tag: '快加增援', color: C.up };
      }
      return { xExec: xPrev, locked: true, kind: 'hold', tag: '死区锁仓', color: C.warn };
    }
    if (aRaw <= THETA_EXIT + 1e-12) {
      return { xExec: 0.0, locked: false, kind: 'exit', tag: '净退清仓', color: C.down };
    }
    if (aPrev - aRaw >= DELTA_DEC - 1e-12) {
      return { xExec: xRaw, locked: false, kind: 'dec', tag: '慢减触发', color: C.fut };
    }
    return { xExec: xPrev, locked: true, kind: 'hold', tag: '死区锁仓', color: C.warn };
  }

  // Authentic 6-day 510880 (红利 ETF) daily targets paired with exact §3.4 raw signals:
  // Each A-share trading day (4 hours) renders 4 tight 60m GBM candles via
  // window.genBrownianCandles (24 shoulder-to-shoulder TV candles across D1..D6).
  // Non-uniform beat windows across 24s:
  // Act 0 (0.00..0.18): 4-threshold asymmetric hysteresis rail definition
  // Days 1..6 (0.18..1.00): 6-day TV K-line + dynamic caliper execution trajectory
  var ACT0_END = 0.18;
  var BARS_PER_DAY = 4;
  var DAY_BEATS = [
    { start: 0.180, end: 0.300 }, // D1: 休眠锁零 (0.10 < 0.15)
    { start: 0.300, end: 0.420 }, // D2: 严进开仓 (0.22 >= 0.15)
    { start: 0.420, end: 0.540 }, // D3: 快加增援 (+0.06 >= +0.03)
    { start: 0.540, end: 0.675 }, // D4: 死区锁仓 (0.08 < 0.20)
    { start: 0.675, end: 0.840 }, // D5: 慢减触发 (0.22 >= 0.20 breakout!)
    { start: 0.840, end: 1.000 }  // D6: 净退清仓 (0.02 <= 0.03) + hold
  ];
  var RAW_DAYS = [
    {
      day: 'D1',
      start: 3.160, end: 3.136, vol: 0.0065, seed: 3601, rv: 0.011,
      xRaw: -0.10,
      calExpr: '$0.10 < 0.15$',
      sub: '$D1$ 空仓状态：原始建议 $|x_1^{\\text{raw}}|=0.10 < \\theta_{\\text{enter}}(0.15)$，未达入场阈值，过滤微调维持 $x_1^{\\text{exec}}=0.00$。'
    },
    {
      day: 'D2',
      start: 3.136, end: 3.054, vol: 0.0115, seed: 3602, rv: 0.026,
      xRaw: -0.22,
      calExpr: '$0.22 \\ge 0.15$',
      sub: '$D2$ 下行加速：$|x_2^{\\text{raw}}|=0.22 \\ge \\theta_{\\text{enter}}(0.15)$，突破入场阈值，果断执行开仓 $x_2^{\\text{exec}}=-0.22$。'
    },
    {
      day: 'D3',
      start: 3.054, end: 2.968, vol: 0.0145, seed: 3603, rv: 0.036,
      xRaw: -0.28,
      calExpr: '$+0.06 \\ge +0.03$',
      sub: '$D3$ 风险加深：较昨日持仓 $0.22$ 拟增 $+0.06 \\ge \\delta_{\\text{inc}}(+0.03)$，达到加仓步长，增援至 $x_3^{\\text{exec}}=-0.28$。'
    },
    {
      day: 'D4',
      start: 2.968, end: 2.998, vol: 0.0105, seed: 3604, rv: 0.022,
      xRaw: -0.20,
      calExpr: '$0.08 < 0.20$',
      sub: '$D4$ 震荡反弹：较昨日持仓 $0.28$ 拟减 $0.08 < \\delta_{\\text{dec}}(0.20)$，落入滞回死区维持 $x_4^{\\text{exec}}=-0.28$（过滤第 $2$ 次无效微调）。'
    },
    {
      day: 'D5',
      start: 2.998, end: 3.092, vol: 0.0110, seed: 3605, rv: 0.019,
      xRaw: -0.06,
      calExpr: '$0.22 \\ge 0.20$',
      sub: '$D5$ 风险缓和：拟减 $0.28-0.06=0.22 \\ge \\delta_{\\text{dec}}(0.20)$ 且 $0.06>\\theta_{\\text{exit}}(0.03)$，突破减仓步长降至 $x_5^{\\text{exec}}=-0.06$。'
    },
    {
      day: 'D6',
      start: 3.092, end: 3.144, vol: 0.0072, seed: 3606, rv: 0.012,
      xRaw: -0.02,
      calExpr: '$0.02 \\le 0.03$',
      sub: '$D6$ 危机解除：$|x_6^{\\text{raw}}|=0.02 \\le \\theta_{\\text{exit}}(0.03)$，触及清仓阈值归零 $x_6^{\\text{exec}}=0.00$——$6$ 日原始建议 $6$ 次，滞回执行仅 $4$ 次。'
    }
  ];

  // Fallback deterministic GBM candle generator if genBrownianCandles is unavailable
  function fallbackGenCandles(n, opts) {
    var seed = (opts.seed || 3601) >>> 0;
    function rnd() {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function randn() {
      return Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd());
    }
    var vol = opts.vol || 0.01;
    var rets = [];
    var sum = 0;
    for (var i = 0; i < n; i++) {
      var r = randn() * vol;
      rets.push(r);
      sum += r;
    }
    var adj = (Math.log(opts.end / opts.start) - sum) / n;
    var out = [];
    var prev = opts.start;
    for (var j = 0; j < n; j++) {
      var o = prev * Math.exp(randn() * vol * 0.15);
      var c = (j === n - 1) ? opts.end : prev * Math.exp(rets[j] + adj);
      var h = Math.max(o, c) * Math.exp(Math.abs(randn()) * vol * 0.5 + vol * 0.12);
      var l = Math.min(o, c) * Math.exp(-(Math.abs(randn()) * vol * 0.5 + vol * 0.12));
      out.push({ o: o, h: h, l: l, c: c });
      prev = c;
    }
    return out;
  }

  // Precompute exact state trajectory + 24 tight 60m GBM candles via genBrownianCandles
  function buildTrajectory() {
    var gen = typeof root.genBrownianCandles === 'function' ? root.genBrownianCandles : fallbackGenCandles;
    var seq = [];
    var allCandles = [];
    var allRv = [];
    var minP = Infinity;
    var maxP = -Infinity;
    var prev = 0.0;

    for (var i = 0; i < RAW_DAYS.length; i++) {
      var d = RAW_DAYS[i];
      var dayBars = gen(BARS_PER_DAY, {
        start: d.start,
        end: d.end,
        vol: d.vol,
        seed: d.seed
      });
      for (var b = 0; b < dayBars.length; b++) {
        var bar = dayBars[b];
        if (bar.h > maxP) maxP = bar.h;
        if (bar.l < minP) minP = bar.l;
        allCandles.push(bar);
        // Subtle intraday RV modulation synchronized to day volatility
        allRv.push(d.rv * (0.78 + 0.42 * Math.abs(Math.sin((i * 4 + b + 1) * 1.37))));
      }

      var res = stepHysteresis(prev, d.xRaw);
      var aPrev = Math.abs(prev);
      var bandLo = aPrev < EPS ? 0.0 : Math.max(THETA_EXIT, aPrev - DELTA_DEC);
      var bandHi = aPrev < EPS ? THETA_ENTER : Math.min(0.34, aPrev + DELTA_INC);
      seq.push({
        idx: i,
        day: d.day,
        o: d.start,
        c: d.end,
        rv: d.rv,
        retPct: ((d.end - d.start) / d.start) * 100,
        xPrev: prev,
        xRaw: d.xRaw,
        xExec: res.xExec,
        locked: res.locked,
        kind: res.kind,
        tag: res.tag,
        color: res.color,
        calExpr: d.calExpr,
        sub: d.sub,
        bandLo: bandLo,
        bandHi: bandHi
      });
      prev = res.xExec;
    }

    var span = Math.max(0.10, maxP - minP);
    return {
      days: seq,
      candles: allCandles,
      rvBars: allRv,
      minPrice: minP - span * 0.12,
      maxPrice: maxP + span * 0.28
    };
  }

  function fmtPos(v) {
    if (Math.abs(v) < 1e-6) return '0.00';
    return v.toFixed(2);
  }

  function fmtAbs(v) {
    var a = Math.abs(v);
    if (a < 1e-6) return '0.00';
    return a.toFixed(2);
  }

  function drawRegimeBracket(ctx, x1, x2, y, color, label) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x1, y + 5);
    ctx.lineTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.lineTo(x2, y + 5);
    ctx.stroke();
    drawTag(ctx, label, (x1 + x2) * 0.5, y - 8, {
      size: 10.5, color: color, align: 'center', weight: '700'
    });
    ctx.restore();
  }

  root.SCENE_STUDIO['w-kkt-hysteresis'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var TRAJ = buildTrajectory();
    var DAYS = TRAJ.days;
    var N = DAYS.length;
    var CANDLES = TRAJ.candles;
    var RV_BARS = TRAJ.rvBars;
    var PRICE_MIN = TRAJ.minPrice;
    var PRICE_MAX = TRAJ.maxPrice;
    var POS_MAX = 0.34;

    var WORLD_W = 720;
    var WORLD_H = 440;
    var KEYFRAMES = [
      { p: 0.00, cx: 360, cy: 220, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 220, zoom: 1.0 }
    ];

    var userDay = null;
    var sliderEl = null;
    var valEl = null;

    function syncControlDisplay(dayIdx) {
      var idx = clamp(dayIdx, 0, N - 1);
      var d = DAYS[idx];
      if (sliderEl && sliderEl.value !== String(idx + 1)) {
        sliderEl.value = String(idx + 1);
      }
      if (valEl) {
        valEl.textContent = d.day + ' · ' + fmtPos(d.xRaw) + ' → ' + fmtPos(d.xExec) + ' · ' + d.tag;
        valEl.style.color = d.color;
      }
    }

    var state = root.createStudioStage(el, {
      title: '外层非对称滞回带与 6 日执行轨迹',
      height: WORLD_H,
      duration: 24.0,
      buildControls: function (stage, st, renderNow) {
        var bar = document.createElement('div');
        bar.style.cssText = [
          'display:flex',
          'align-items:center',
          'gap:10px',
          'padding:6px 14px',
          'background:rgba(15,23,42,0.88)',
          'border-top:1px solid rgba(148,163,184,0.16)',
          'font-family:' + MONO,
          'font-size:12px',
          'color:' + C.text
        ].join(';');

        var lbl = document.createElement('span');
        lbl.textContent = '滞回演练日 (D1 → D6)';
        lbl.style.color = C.slate;
        lbl.style.fontWeight = '600';
        lbl.style.fontFamily = SANS;

        sliderEl = document.createElement('input');
        sliderEl.type = 'range';
        sliderEl.min = '1';
        sliderEl.max = String(N);
        sliderEl.step = '1';
        sliderEl.value = '1';
        sliderEl.setAttribute('aria-label', '演练交易日 D1 至 D6');
        sliderEl.style.cssText = 'flex:1;max-width:210px;accent-color:#f7b731;cursor:pointer;';

        valEl = document.createElement('span');
        valEl.style.cssText = 'font-weight:700;min-width:210px;text-align:right;';

        bar.appendChild(lbl);
        bar.appendChild(sliderEl);
        bar.appendChild(valEl);
        stage.appendChild(bar);

        sliderEl.addEventListener('input', function () {
          st.paused = true;
          userDay = clamp(parseInt(sliderEl.value, 10) - 1, 0, N - 1);
          var bt = DAY_BEATS[userDay];
          st.t = lerp(bt.start, bt.end, 0.86) * st.duration;
          syncControlDisplay(userDay);
          renderNow();
        });

        syncControlDisplay(0);
      },
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Release manual day override whenever auto-play is running
        if (st && !st.paused && userDay !== null) {
          userDay = null;
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, KEYFRAMES, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // =====================================================================
        // ACT 0 (p = 0.00..0.18): 4-Threshold Asymmetric Hysteresis Rail Definition
        // Fades cleanly to alpha = 0 at p >= 0.18 (ZERO ghosting into Days 1..6!)
        // =====================================================================
        if (userDay === null && p < ACT0_END) {
          var p0 = seg(p, 0.00, 0.105);
          var act0Alpha = 1 - easeInOutCubic(seg(p, ACT0_END * 0.86, ACT0_END));

          if (st && typeof st.setSubtitle === 'function') {
            if (p0 < 0.40) {
              st.setSubtitle('先定义两道绝对门槛：首次开仓须达入场阈值 $\\theta_{\\text{enter}}=15\\%$，回落至清仓阈值 $\\theta_{\\text{exit}}=3\\%$ 则彻底归零。');
            } else {
              st.setSubtitle('持仓后启用非对称相对步长：上行加仓 $\\delta_{\\text{inc}}=+3\\%$ 敏感跟进，下行减仓 $\\delta_{\\text{dec}}=-20\\%$ 宽死区锁仓防频繁换手。');
            }
          }
          syncControlDisplay(0);

          ctx.save();
          ctx.globalAlpha = act0Alpha;

          var rL = 82;
          var rR = 642;
          var rW = rR - rL; // 560px covering [0%, 30%]
          function mapRailX(pct) {
            return rL + (clamp(pct, 0, 30) / 30) * rW;
          }

          // Top compact quantitative header (no PPT box)
          drawTag(ctx, '外层非对称滞回带 · 四道门控参数定义', 360, 26, {
            size: 13.5, color: C.ivory, align: 'center', weight: '700'
          });
          drawMathSafe(ctx, '仓位幅度 $|x_t| \\in [0\\%, 30\\%]$', 360, 45, {
            size: 11, color: C.slate, align: 'center', baseline: 'middle'
          });

          // -------------------------------------------------------------------
          // TRACK A (y = 136): Absolute Thresholds θ_enter = 15% & θ_exit = 3%
          // -------------------------------------------------------------------
          var yA = 136;
          var aEnter = Math.max(0.85, easeOutCubic(seg(p0, 0.00, 0.18)));
          var aExit = easeOutCubic(seg(p0, 0.14, 0.36));

          drawTag(ctx, '绝对门槛', rL - 10, yA, { size: 10.5, color: C.slate, align: 'right', weight: '700' });

          // Horizontal [0%, 30%] rail A
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(rL, yA);
          ctx.lineTo(rR, yA);
          ctx.stroke();

          var ticksA = [0, 3, 15, 30];
          for (var ta = 0; ta < ticksA.length; ta++) {
            var tx = mapRailX(ticksA[ta]);
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(tx, yA - 5);
            ctx.lineTo(tx, yA + 5);
            ctx.stroke();
            drawTag(ctx, ticksA[ta] + '%', tx, yA + 26, {
              size: 10, color: C.muted, align: 'center', mono: true, weight: '600'
            });
          }

          // 1. θ_enter = 15%
          if (aEnter > 0.01) {
            ctx.save();
            ctx.globalAlpha = act0Alpha * aEnter;
            var x15 = mapRailX(15);
            // Dormant zone [0%, 15%]
            ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
            ctx.fillRect(rL, yA - 12, x15 - rL, 24);
            // Active entry region [15%, 30%]
            ctx.fillStyle = 'rgba(239, 83, 80, 0.12)';
            ctx.fillRect(x15, yA - 12, rR - x15, 24);

            ctx.strokeStyle = C.up;
            ctx.lineWidth = 2.0;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(x15, yA - 22);
            ctx.lineTo(x15, yA + 14);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = C.up;
            ctx.beginPath();
            ctx.arc(x15, yA, 4.5, 0, Math.PI * 2);
            ctx.fill();

            drawMathSafe(ctx, '$\\theta_{\\text{enter}} = 15\\%$', x15, yA - 48, {
              size: 12, color: C.up, align: 'center', baseline: 'middle'
            });
            drawTag(ctx, '首次开仓门槛', x15, yA - 31, {
              size: 10.5, color: C.text, align: 'center', weight: '600'
            });
            drawMathSafe(ctx, '$|x^{\\text{raw}}| < 15\\% \\Rightarrow$ 保持空仓', (rL + x15) * 0.5 + 26, yA + 44, {
              size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
            });
            drawMathSafe(ctx, '$|x^{\\text{raw}}| \\ge 15\\% \\Rightarrow$ 触发开仓', (x15 + rR) * 0.5, yA + 44, {
              size: 10.5, color: C.up, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // 2. θ_exit = 3%
          if (aExit > 0.01) {
            ctx.save();
            ctx.globalAlpha = act0Alpha * aExit;
            var x3 = mapRailX(3);
            ctx.fillStyle = 'rgba(38, 166, 154, 0.26)';
            ctx.fillRect(rL, yA - 12, x3 - rL, 24);

            ctx.strokeStyle = C.down;
            ctx.lineWidth = 2.0;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(x3, yA - 22);
            ctx.lineTo(x3, yA + 14);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = C.down;
            ctx.beginPath();
            ctx.arc(x3, yA, 4.5, 0, Math.PI * 2);
            ctx.fill();

            drawMathSafe(ctx, '$\\theta_{\\text{exit}} = 3\\%$', x3, yA - 48, {
              size: 12, color: C.down, align: 'center', baseline: 'middle'
            });
            drawTag(ctx, '清仓退场门槛', x3, yA - 31, {
              size: 10.5, color: C.text, align: 'center', weight: '600'
            });
            drawMathSafe(ctx, '$\\le 3\\% \\Rightarrow$ 彻底归零', rL, yA + 62, {
              size: 10.5, color: C.down, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // -------------------------------------------------------------------
          // TRACK B (y = 304): Relative Step Sizes δ_inc = +3% & δ_dec = -20%
          // All 4 thresholds cleanly visible by p = 0.095..0.10!
          // -------------------------------------------------------------------
          var yB = 304;
          var aInc = easeOutCubic(seg(p0, 0.34, 0.58));
          var aDec = easeOutCubic(seg(p0, 0.54, 0.80));

          if (aInc > 0.01) {
            ctx.save();
            ctx.globalAlpha = act0Alpha * aInc;

            drawTag(ctx, '相对步长', rL - 10, yB, { size: 10.5, color: C.slate, align: 'right', weight: '700' });

            // Horizontal [0%, 30%] rail B
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(rL, yB);
            ctx.lineTo(rR, yB);
            ctx.stroke();

            var ticksB = [0, 5, 25, 28, 30];
            for (var tb = 0; tb < ticksB.length; tb++) {
              var tbx = mapRailX(ticksB[tb]);
              ctx.strokeStyle = C.axis;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(tbx, yB - 5);
              ctx.lineTo(tbx, yB + 5);
              ctx.stroke();
              drawTag(ctx, ticksB[tb] + '%', tbx, yB + 26, {
                size: 10, color: C.muted, align: 'center', mono: true, weight: '600'
              });
            }

            // Reference held position |x_{t-1}| = 25%
            var xHold = mapRailX(25);
            var xInc = mapRailX(28);
            ctx.strokeStyle = C.fut;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(xHold, yB - 22);
            ctx.lineTo(xHold, yB + 14);
            ctx.stroke();
            ctx.fillStyle = C.ivory;
            ctx.beginPath();
            ctx.arc(xHold, yB, 5.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            drawMathSafe(ctx, '持仓 $|x_{t-1}|$', xHold - 8, yB - 34, {
              size: 10.5, color: C.fut, align: 'right', baseline: 'middle'
            });

            // 3. δ_inc = +3% narrow band [25%, 28%]
            ctx.fillStyle = 'rgba(239, 83, 80, 0.24)';
            ctx.fillRect(xHold, yB - 12, xInc - xHold, 24);
            ctx.strokeStyle = C.up;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(xHold, yB - 16);
            ctx.lineTo(xHold, yB - 22);
            ctx.lineTo(xInc, yB - 22);
            ctx.lineTo(xInc, yB - 16);
            ctx.stroke();

            drawMathSafe(ctx, '$\\delta_{\\text{inc}} = +3\\%$', (xHold + xInc) * 0.5 + 14, yB - 52, {
              size: 12, color: C.up, align: 'center', baseline: 'middle'
            });
            drawTag(ctx, '加仓触发步长', (xHold + xInc) * 0.5 + 14, yB - 35, {
              size: 10.5, color: C.text, align: 'center', weight: '600'
            });
            drawTag(ctx, '风险上行敏感跟进', rR + 18, yB + 46, {
              size: 10.5, color: C.up, align: 'right', weight: '600'
            });
            ctx.restore();
          }

          // 4. δ_dec = -20% wide tolerance band [5%, 25%]
          if (aDec > 0.01) {
            ctx.save();
            ctx.globalAlpha = act0Alpha * aDec;
            var xHold2 = mapRailX(25);
            var xDec = mapRailX(5);

            ctx.fillStyle = 'rgba(251, 146, 60, 0.16)';
            ctx.fillRect(xDec, yB - 12, xHold2 - xDec, 24);
            ctx.strokeStyle = C.warn;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(xDec, yB - 16);
            ctx.lineTo(xDec, yB - 22);
            ctx.lineTo(xHold2, yB - 22);
            ctx.lineTo(xHold2, yB - 16);
            ctx.stroke();

            var xDecMid = (xDec + xHold2) * 0.5;
            drawMathSafe(ctx, '$\\delta_{\\text{dec}} = -20\\%$', xDecMid, yB - 52, {
              size: 12, color: C.warn, align: 'center', baseline: 'middle'
            });
            drawTag(ctx, '减仓滞回容忍带', xDecMid, yB - 35, {
              size: 10.5, color: C.text, align: 'center', weight: '600'
            });
            drawTag(ctx, '小幅回撤死区锁仓 · 防频繁换手', xDecMid, yB + 46, {
              size: 10.5, color: C.warn, align: 'center', weight: '600'
            });

            // Concise bridge footer
            drawMathSafe(ctx, '四道门控协同：$\\theta_{\\text{enter}}=15\\%,\\;\\delta_{\\text{inc}}=+3\\%,\\;\\delta_{\\text{dec}}=-20\\%,\\;\\theta_{\\text{exit}}=3\\%$  →  进入 6 日轨迹', 360, 410, {
              size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
          cam.reset(ctx);
          return;
        }

        // Determine active day index (0..5) and intra-day sub-progress localP in [0, 1]
        var activeIdx = N - 1;
        var localP = 1.0;
        if (userDay !== null) {
          activeIdx = userDay;
          localP = 1.0;
        } else {
          for (var bi = 0; bi < N; bi++) {
            var bWin = DAY_BEATS[bi];
            if (p < bWin.end || bi === N - 1) {
              activeIdx = bi;
              var spanB = Math.max(1e-6, bWin.end - bWin.start);
              localP = bi === N - 1
                ? clamp01((p - bWin.start) / (spanB * 0.72))
                : clamp01((p - bWin.start) / spanB);
              break;
            }
          }
        }

        var cur = DAYS[activeIdx];
        syncControlDisplay(activeIdx);

        if (st && typeof st.setSubtitle === 'function') {
          st.setSubtitle(cur.sub);
        }

        // ---------------------------------------------------------------------
        // Shared Aligned 2-Pane TradingView Geometry (zoom = 1.0)
        // ---------------------------------------------------------------------
        var chartX = 60;
        var chartW = 552; // right edge = 612; right rail 618..714 holds threshold tags
        var stepX = chartW / N;

        var topPane = { x: chartX, y: 34, w: chartW, h: 132 };
        var botPane = { x: chartX, y: 204, w: chartW, h: 196 };

        function dayCenterX(i) {
          return chartX + (i + 0.5) * stepX;
        }
        function mapPosY(absVal) {
          return botPane.y + botPane.h - (clamp(absVal, 0, POS_MAX) / POS_MAX) * botPane.h;
        }

        // Vertical crosshair column highlighting active day across BOTH panes
        ctx.save();
        ctx.fillStyle = 'rgba(247, 183, 49, 0.065)';
        ctx.fillRect(chartX + activeIdx * stepX, topPane.y, stepX, (botPane.y + botPane.h) - topPane.y);
        ctx.strokeStyle = 'rgba(247, 183, 49, 0.24)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(dayCenterX(activeIdx), topPane.y);
        ctx.lineTo(dayCenterX(activeIdx), botPane.y + botPane.h);
        ctx.stroke();
        ctx.restore();

        // =====================================================================
        // TOP PANE: Authentic 6-Day 510880 60m TV K-Lines (24 tight GBM bars)
        // =====================================================================
        drawTag(ctx, '510880', topPane.x + 2, 16, { size: 11.5, color: C.spot, align: 'left', mono: true });
        drawTag(ctx, '60m', topPane.x + 54, 16, { size: 10.5, color: C.slate, align: 'left', mono: true, weight: '600' });

        // Regime brackets above K-lines (0-4 char micro-tags)
        drawRegimeBracket(ctx, chartX + 8, chartX + 3 * stepX - 8, 25, C.down, '急跌触发');
        drawRegimeBracket(ctx, chartX + 3 * stepX + 8, chartX + 6 * stepX - 8, 25, C.up, '反弹退防');

        // Subtle vertical day-boundary hairlines aligning D1..D6 across panes
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
        ctx.lineWidth = 1;
        for (var div = 1; div < N; div++) {
          var divX = chartX + div * stepX;
          ctx.beginPath();
          ctx.moveTo(divX, topPane.y);
          ctx.lineTo(divX, topPane.y + topPane.h);
          ctx.stroke();
        }
        ctx.restore();

        // Top pane axes & Y ticks (ALWAYS visible)
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(topPane.x, topPane.y);
        ctx.lineTo(topPane.x, topPane.y + topPane.h);
        ctx.lineTo(topPane.x + topPane.w, topPane.y + topPane.h);
        ctx.stroke();
        ctx.restore();

        var priceTicks = [2.95, 3.05, 3.15];
        for (var pt = 0; pt < priceTicks.length; pt++) {
          var pv = priceTicks[pt];
          var py = topPane.y + topPane.h * (1 - 0.22) * (1 - (pv - PRICE_MIN) / (PRICE_MAX - PRICE_MIN));
          drawTag(ctx, pv.toFixed(2), topPane.x - 7, py, {
            size: 10, color: C.muted, align: 'right', mono: true, weight: '600'
          });
        }

        // Ghosted full 24-bar context K-lines, overlaid by revealed days 0..activeIdx at full contrast
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, CANDLES, topPane.x, topPane.y, topPane.w, topPane.h, {
            minPrice: PRICE_MIN,
            maxPrice: PRICE_MAX,
            gridLines: 3,
            rvBars: RV_BARS,
            rvColor: 'rgba(148, 163, 184, 0.16)',
            compactWhenSparse: false,
            alpha: 0.24
          });

          var visBars = (activeIdx + 1) * BARS_PER_DAY;
          var hlIndices = [];
          for (var hb = 0; hb < BARS_PER_DAY; hb++) {
            hlIndices.push(activeIdx * BARS_PER_DAY + hb);
          }
          root.drawTVCandles(ctx, CANDLES.slice(0, visBars), topPane.x, topPane.y, ((activeIdx + 1) / N) * topPane.w, topPane.h, {
            minPrice: PRICE_MIN,
            maxPrice: PRICE_MAX,
            gridLines: 0,
            rvBars: RV_BARS.slice(0, visBars),
            rvColor: 'rgba(247, 183, 49, 0.34)',
            highlightIdx: hlIndices,
            highlightColor: 'rgba(247, 183, 49, 0.09)',
            compactWhenSparse: false
          });
        }

        // Crisp 1-day return micro-tag on active K-line
        var retSign = cur.retPct >= 0 ? '+' : '';
        var retCol = cur.retPct >= 0 ? C.up : C.down;
        drawTag(ctx, retSign + cur.retPct.toFixed(1) + '%', dayCenterX(activeIdx), topPane.y + 12, {
          size: 10, color: retCol, align: 'center', mono: true,
          pill: true, pillBg: 'rgba(11,15,25,0.88)', pillBorder: retCol, padX: 7, lineWidth: 1
        });

        // Right-rail price note
        drawTag(ctx, '现价', topPane.x + topPane.w + 10, topPane.y + 16, {
          size: 10, color: C.muted, align: 'left', weight: '600'
        });
        drawTag(ctx, cur.c.toFixed(3), topPane.x + topPane.w + 10, topPane.y + 33, {
          size: 12, color: retCol, align: 'left', mono: true, weight: '700'
        });

        // =====================================================================
        // BRIDGE STRIP (y = 172..198): Active Day Action Pill (0-4 字)
        // Left-margin Y-axis title ('滞回带' + '|x_t|') stays strictly left of x=54
        // so it NEVER collides with D1's '休眠锁零' pill (x=78..134) in Frame 1!
        // =====================================================================
        drawTag(ctx, '滞回带', botPane.x - 6, 185, { size: 10.5, color: C.slate, align: 'right', weight: '700' });
        drawMathSafe(ctx, '$|x_t|$', botPane.x - 6, 201, { size: 11, color: C.fut, align: 'right', baseline: 'middle' });

        // Action tag pill linked vertically between active K-line and caliper
        var pTagPop = easeOutCubic(seg(localP, 0.08, 0.32));
        ctx.save();
        ctx.globalAlpha = lerp(0.55, 1.0, pTagPop);
        drawTag(ctx, cur.tag, dayCenterX(activeIdx), 185, {
          size: 11, color: cur.color, align: 'center', weight: '700',
          pill: true, pillBg: 'rgba(15, 23, 42, 0.96)', pillBorder: cur.color, padX: 11, lineWidth: 1.3
        });
        ctx.restore();

        // =====================================================================
        // BOTTOM ALIGNED PANE: Thermostat Hysteresis Band + Physical Caliper
        // =====================================================================
        // Gridlines & always-visible axes
        ctx.save();
        var posTicks = [0.00, 0.10, 0.20, 0.30];
        for (var k = 0; k < posTicks.length; k++) {
          var tv = posTicks[k];
          var ty = mapPosY(tv);
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(botPane.x, ty);
          ctx.lineTo(botPane.x + botPane.w, ty);
          ctx.stroke();

          var lblTxt = tv.toFixed(2);
          drawTag(ctx, lblTxt, botPane.x - 7, ty, {
            size: 10, color: C.muted, align: 'right', mono: true, weight: '600'
          });
        }

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(botPane.x, botPane.y);
        ctx.lineTo(botPane.x, botPane.y + botPane.h);
        ctx.lineTo(botPane.x + botPane.w, botPane.y + botPane.h);
        ctx.stroke();
        ctx.restore();

        // Global static threshold dashed lines ONLY for the 2 absolute thresholds:
        // 入场阈值 θ_enter = 15% & 清仓阈值 θ_exit = 3%
        var yEnter = mapPosY(THETA_ENTER);
        var yExit = mapPosY(THETA_EXIT);

        ctx.save();
        // Subtle flat-zone shading below θ_exit
        ctx.fillStyle = 'rgba(38, 166, 154, 0.065)';
        ctx.fillRect(botPane.x, yExit, botPane.w, botPane.y + botPane.h - yExit);

        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(239, 83, 80, 0.78)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(botPane.x, yEnter);
        ctx.lineTo(botPane.x + botPane.w, yEnter);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(38, 166, 154, 0.80)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(botPane.x, yExit);
        ctx.lineTo(botPane.x + botPane.w, yExit);
        ctx.stroke();
        ctx.restore();

        // Right-rail: (1) Clean formal rebalance-count comparison (top)
        //             (2) ONLY the 2 absolute threshold lines aligned to Y-axis (middle/bottom)
        // Relative step sizes (δ_inc = +3%, δ_dec = -20%) NEVER appear as Y-axis rail ticks!
        var railX = botPane.x + botPane.w + 8;

        // Live rebalance-count comparison contrasting raw optimizer signals vs hysteresis execution.
        // Explicitly count filtered micro-adjustments (D1, D4) and executed moves (D2, D3, D5, D6)
        // so execMoves + savedMoves === rawMoves at every instant.
        var rawMoves = activeIdx + 1;
        var execMoves = 0;
        var savedMoves = 0;
        for (var ci = 0; ci <= activeIdx; ci++) {
          if (DAYS[ci].locked) {
            savedMoves++;
          } else {
            execMoves++;
          }
        }

        ctx.save();
        // Subtle vertical accent bar (no PPT card box!)
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(railX, botPane.y + 4);
        ctx.lineTo(railX, botPane.y + 72);
        ctx.stroke();
        ctx.restore();

        drawTag(ctx, '调仓次数统计', railX + 6, botPane.y + 11, {
          size: 10, color: C.spot, align: 'left', weight: '700'
        });
        drawTag(ctx, '原始建议 ' + rawMoves + '次', railX + 6, botPane.y + 30, {
          size: 10, color: C.slate, align: 'left', weight: '600'
        });
        drawTag(ctx, '滞回执行 ' + execMoves + '次', railX + 6, botPane.y + 48, {
          size: 10.5, color: C.fut, align: 'left', weight: '700'
        });
        if (savedMoves > 0) {
          drawTag(ctx, '过滤微调 ' + savedMoves + '次 ✓', railX + 6, botPane.y + 66, {
            size: 9.5, color: C.down, align: 'left', weight: '700'
          });
        }

        // Only the 2 absolute Y-axis thresholds aligned directly to their dashed lines
        drawTag(ctx, '入场阈值 15%', railX + 2, yEnter - 6, { size: 10, color: C.up, align: 'left', weight: '700' });
        drawMathSafe(ctx, '$\\theta_{\\text{enter}}=15\\%$', railX + 2, yEnter + 9, { size: 9.5, color: C.muted, align: 'left', baseline: 'middle' });

        drawTag(ctx, '清仓阈值 3%', railX + 2, yExit - 6, { size: 10, color: C.down, align: 'left', weight: '700' });
        drawMathSafe(ctx, '$\\theta_{\\text{exit}}=3\\%$', railX + 2, yExit + 9, { size: 9.5, color: C.muted, align: 'left', baseline: 'middle' });

        // ---------------------------------------------------------------------
        // Smooth Animated Asymmetric Hysteresis Band around Active Day's x_prev
        // + Dynamic Relative Step Brackets (加仓步长 δ_inc=+3% / 减仓步长 δ_dec=-20%)
        // ---------------------------------------------------------------------
        var prevDayObj = activeIdx > 0 ? DAYS[activeIdx - 1] : cur;
        var pBandGlide = easeInOutCubic(seg(localP, 0.00, 0.22));
        var bandLoVal = lerp(prevDayObj.bandLo, cur.bandLo, pBandGlide);
        var bandHiVal = lerp(prevDayObj.bandHi, cur.bandHi, pBandGlide);
        var yBandTop = mapPosY(bandHiVal);
        var yBandBot = mapPosY(bandLoVal);
        var colX0 = chartX + activeIdx * stepX + 4;
        var colW = stepX - 8;

        ctx.save();
        var bandFill = cur.locked ? 'rgba(251, 146, 60, 0.14)' : 'rgba(56, 189, 248, 0.11)';
        var bandStroke = cur.locked ? 'rgba(251, 146, 60, 0.58)' : 'rgba(56, 189, 248, 0.50)';
        ctx.fillStyle = bandFill;
        ctx.fillRect(colX0, yBandTop, colW, Math.max(2, yBandBot - yBandTop));

        // Top & bottom thermostat jaw walls on active day column
        ctx.strokeStyle = Math.abs(cur.xPrev) > EPS ? 'rgba(239, 83, 80, 0.75)' : bandStroke;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(colX0, yBandTop);
        ctx.lineTo(colX0 + colW, yBandTop);
        ctx.stroke();

        ctx.strokeStyle = Math.abs(cur.xPrev) > EPS ? 'rgba(251, 146, 60, 0.80)' : bandStroke;
        ctx.beginPath();
        ctx.moveTo(colX0, yBandBot);
        ctx.lineTo(colX0 + colW, yBandBot);
        ctx.stroke();

        // When holding (|x_prev| > 0), mark yesterday's hold shelf + dynamic relative brackets
        // hugging the active held bar (D3, D4, D5)
        if (Math.abs(cur.xPrev) > EPS) {
          var yPrevShelf = mapPosY(Math.abs(cur.xPrev));
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.52)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(colX0, yPrevShelf);
          ctx.lineTo(colX0 + colW, yPrevShelf);
          ctx.stroke();
          ctx.setLineDash([]);

          // Dynamic relative step brackets on D3, D4, D5 (visually attached to yesterday's bar!)
          if (activeIdx >= 2 && activeIdx <= 4) {
            var brkX = colX0 + colW;
            // Upper narrow "+3%" bracket wall
            ctx.strokeStyle = C.up;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(brkX - 4, yBandTop);
            ctx.lineTo(brkX + 2, yBandTop);
            ctx.lineTo(brkX + 2, yPrevShelf);
            ctx.lineTo(brkX - 4, yPrevShelf);
            ctx.stroke();

            if (activeIdx === 3 || activeIdx === 4) {
              var brkLblX = activeIdx === 4 ? (brkX + 12) : (brkX + 6);
              drawMathSafe(ctx, '$\\delta_{\\text{inc}}=+3\\%$', brkLblX, Math.max(botPane.y + 10, (yBandTop + yPrevShelf) * 0.5 - 3), {
                size: 9.5, color: C.up, align: 'left', baseline: 'middle'
              });

              // Wide lower "-20%" slow-reduce deadband wall hugging down from yesterday's hold
              ctx.strokeStyle = C.warn;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(brkX - 4, yPrevShelf);
              ctx.lineTo(brkX + 2, yPrevShelf);
              ctx.lineTo(brkX + 2, yBandBot);
              ctx.lineTo(brkX - 4, yBandBot);
              ctx.stroke();

              var decTagExpr = activeIdx === 4 ? '破 $\\delta_{\\text{dec}}=-20\\%$' : '减仓 $\\delta_{\\text{dec}}=-20\\%$';
              var decTagCol = activeIdx === 4 ? C.fut : C.warn;
              drawMathSafe(ctx, decTagExpr, brkLblX, yBandBot - 8, {
                size: 9.5, color: decTagCol, align: 'left', baseline: 'middle',
                pill: true, pillBg: 'rgba(11,15,25,0.88)'
              });
            }
          }
        }
        ctx.restore();

        // ---------------------------------------------------------------------
        // Executed Position Bars & Snap Physics (D1..activeIdx)
        // ---------------------------------------------------------------------
        var barW = 28;
        var pSnap = seg(localP, 0.28, 0.68);
        var snapEase = cur.locked ? 0 : easeOutBack(pSnap);
        var curDisplayExec = cur.locked
          ? Math.abs(cur.xPrev)
          : clamp(lerp(Math.abs(cur.xPrev), Math.abs(cur.xExec), snapEase), 0, POS_MAX);

        // Lock-shake recoil on D1 / D4 to visually emphasize static hold
        var lockRecoil = 0;
        if (cur.locked && localP > 0.26 && localP < 0.62) {
          var shakeT = seg(localP, 0.26, 0.62);
          lockRecoil = Math.sin(shakeT * Math.PI * 3) * (1 - shakeT) * 2.2;
        }

        // Draw executed bars for days 0..activeIdx
        for (var i = 0; i <= activeIdx; i++) {
          var di = DAYS[i];
          var cx = dayCenterX(i);
          var isCur = (i === activeIdx);
          var dispAbs = isCur ? curDisplayExec : Math.abs(di.xExec);
          var yBarTop = mapPosY(dispAbs) + (isCur ? lockRecoil : 0);
          var yZero = botPane.y + botPane.h;
          var bh = Math.max(0, yZero - yBarTop);

          if (bh > 1) {
            ctx.save();
            var barAlpha = isCur ? 0.90 : 0.48;
            ctx.fillStyle = isCur
              ? (di.kind === 'dec' ? 'rgba(56, 189, 248, 0.34)' : 'rgba(56, 189, 248, 0.28)')
              : 'rgba(56, 189, 248, 0.16)';
            roundRectPath(ctx, cx - barW * 0.5, yBarTop, barW, bh, 4);
            ctx.fill();

            ctx.strokeStyle = isCur ? C.fut : 'rgba(56, 189, 248, 0.58)';
            ctx.lineWidth = isCur ? 2.0 : 1.2;
            ctx.globalAlpha = barAlpha;
            ctx.stroke();

            // Bright top cap
            ctx.fillStyle = isCur ? C.ivory : C.fut;
            ctx.fillRect(cx - barW * 0.5 + 2, yBarTop, barW - 4, 2.5);
            ctx.restore();
          } else {
            // Flat 0.00 baseline pill tick
            ctx.save();
            ctx.strokeStyle = isCur ? di.color : C.muted;
            ctx.lineWidth = isCur ? 2.6 : 1.6;
            ctx.beginPath();
            ctx.moveTo(cx - barW * 0.5, yZero - 1);
            ctx.lineTo(cx + barW * 0.5, yZero - 1);
            ctx.stroke();
            ctx.restore();
          }

          // For D5 slow-decrease step-down, draw a ghost outline of previous -0.28 height
          // so the downward release from -0.28 -> -0.06 is visually unmistakable!
          if (isCur && di.kind === 'dec' && pSnap > 0.05) {
            var yOldTop = mapPosY(Math.abs(di.xPrev));
            ctx.save();
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(cx - barW * 0.5, yOldTop, barW, Math.max(0, yBarTop - yOldTop));
            ctx.restore();
          }

          // For D6 net-exit clear, draw faint ghost of -0.06 clearing to 0.00
          if (isCur && di.kind === 'exit' && pSnap > 0.05) {
            var yOldExit = mapPosY(Math.abs(di.xPrev));
            ctx.save();
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = 'rgba(38, 166, 154, 0.45)';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(cx - barW * 0.5, yOldExit, barW, Math.max(0, yZero - yOldExit));
            ctx.restore();
          }
        }

        // ---------------------------------------------------------------------
        // Polyline Overlay: Raw Signal x_raw (dashed grey) + Executed Staircase (cyan)
        // ---------------------------------------------------------------------
        // 1. Raw signal dashed polyline across revealed days
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.52)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        for (var r = 0; r <= activeIdx; r++) {
          var rx = dayCenterX(r);
          var ry = mapPosY(Math.abs(DAYS[r].xRaw));
          if (r === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
        ctx.restore();

        // 2. Executed staircase polyline across revealed days
        ctx.save();
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 2.4;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (var s = 0; s <= activeIdx; s++) {
          var sx = dayCenterX(s);
          var sVal = (s === activeIdx) ? curDisplayExec : Math.abs(DAYS[s].xExec);
          var sy = mapPosY(sVal);
          if (s === 0) {
            ctx.moveTo(sx, sy);
          } else {
            var prevSy = mapPosY(Math.abs(DAYS[s - 1].xExec));
            ctx.lineTo(sx, prevSy);
            ctx.lineTo(sx, sy);
          }
        }
        ctx.stroke();
        ctx.restore();

        // 3. Markers & compact numeric readouts for each revealed day
        for (var m = 0; m <= activeIdx; m++) {
          var dm = DAYS[m];
          var mx = dayCenterX(m);
          var isAct = (m === activeIdx);
          var rawY = mapPosY(Math.abs(dm.xRaw));
          var execAbs = isAct ? curDisplayExec : Math.abs(dm.xExec);
          var execY = mapPosY(execAbs);

          // Hollow ring for x_raw
          ctx.save();
          ctx.fillStyle = C.bg;
          ctx.strokeStyle = isAct ? C.spot : C.slate;
          ctx.lineWidth = isAct ? 2.0 : 1.5;
          ctx.beginPath();
          ctx.arc(mx, rawY, isAct ? 4.8 : 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Solid cyan dot for x_exec
          ctx.save();
          ctx.fillStyle = isAct ? C.ivory : C.fut;
          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(mx, execY, isAct ? 4.5 : 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Non-negative |x_t| label placed clear of vertical step lines, ghost boxes & dots
          var labelX = mx;
          var labelY = execY - 12;
          var labelAlign = 'center';
          var usePill = false;

          if (m === 1) {
            // D2 rises through 0.15 -> 0.22: pin '0.22' cleanly above the 0.22 target circle
            // so it never rides inside the 0.15 entry shockwave ring mid-rise
            labelY = Math.min(execY, rawY) - 13;
            usePill = true;
          } else if (m === 4) {
            // D5 drops vertically down x=mx from 0.28 -> 0.06: always place cleanly to the RIGHT
            // of the D5 dot/vertical step line so the incoming dashed gray line never slices '0'
            labelX = mx + 10;
            labelAlign = 'left';
            labelY = execY - 13;
            usePill = true;
          } else if (m === 5) {
            // D6 drops from 0.06 -> 0.00: lift cleanly above the 0.06 ghost box, 0.03 line & D6 dot
            labelY = mapPosY(Math.abs(dm.xPrev)) - 13;
            usePill = true;
          } else if (Math.abs(dm.xExec) < EPS) {
            labelY = botPane.y + botPane.h - 12;
            if (Math.abs(labelY - rawY) < 11) {
              labelY = Math.min(execY, rawY) - 12;
            }
          } else if (Math.abs(labelY - rawY) < 11) {
            labelY = Math.min(execY, rawY) - 12;
          }

          drawTag(ctx, fmtAbs(dm.xExec), labelX, labelY, {
            size: isAct ? 10.5 : 9.5,
            color: isAct ? C.ivory : C.fut,
            align: labelAlign,
            mono: true,
            weight: '700',
            pill: usePill,
            pillBg: 'rgba(11,15,25,0.90)',
            padX: 6
          });
        }

        // ---------------------------------------------------------------------
        // Physical Caliper Jaws (window.drawPhysicalRuler) on Active Day
        // ---------------------------------------------------------------------
        var rawCal = easeOutCubic(seg(localP, 0.00, 0.28));
        var pCal = (activeIdx === 0 && userDay === null) ? Math.max(0.75, rawCal) : Math.max(0.28, rawCal);
        if (pCal > 0.02 && typeof root.drawPhysicalRuler === 'function') {
          var aPrevVal = Math.abs(cur.xPrev);
          var aRawVal = Math.abs(cur.xRaw);

          // Caliper spans from reference anchor (x_prev, or 0 for flat/exit) to x_raw
          var anchorVal = (cur.kind === 'exit') ? 0.0 : aPrevVal;
          var targetVal = lerp(anchorVal, aRawVal, pCal);

          var yA = mapPosY(anchorVal);
          var yB = mapPosY(targetVal);
          var yTopCal = Math.min(yA, yB);
          var yBotCal = Math.max(yA, yB);
          // Ensure minimum visual span for tiny D6 exit gap (0.00..0.02)
          if (cur.kind === 'exit') {
            yTopCal = mapPosY(Math.max(0.03, targetVal));
            yBotCal = mapPosY(0.0);
          } else if (yBotCal - yTopCal < 14) {
            var mid = (yTopCal + yBotCal) * 0.5;
            yTopCal = mid - 7;
            yBotCal = mid + 7;
          }

          var calSide = (activeIdx === N - 1) ? 'left' : 'right';
          var calX = activeIdx === 4
            ? (colX0 + colW)
            : (dayCenterX(activeIdx) + (calSide === 'right' ? 19 : -19));
          var calColor = cur.locked ? C.warn : cur.color;
          var showLockedBadge = cur.locked && (localP >= 0.24 || activeIdx === 0);

          root.drawPhysicalRuler(ctx, calX, yTopCal, yBotCal, 4, {
            side: calSide,
            color: calColor,
            jawWidth: 8,
            tickWidth: 5,
            lineWidth: 1.8,
            locked: showLockedBadge,
            alpha: clamp01(pCal * 1.4)
          });

          // Crisp math pill for caliper inequality (never collides with adjacent bars or right rail)
          var calLblX = calX + (calSide === 'right' ? (showLockedBadge ? 30 : 14) : -14);
          var calLblY = clamp((yTopCal + yBotCal) * 0.5, botPane.y + 16, botPane.y + botPane.h - 14);
          var calLblAlign = calSide === 'right' ? 'left' : 'right';
          if (activeIdx === 2) {
            // D3: place fast-add pill cleanly in open right space with explicit 加仓步长 δ_inc=+3% above
            calLblY = (yTopCal + yBotCal) * 0.5;
            drawMathSafe(ctx, '加仓 $\\delta_{\\text{inc}}=+3\\%$', calLblX, calLblY - 18, {
              size: 9.5, color: C.up, align: 'left', baseline: 'middle'
            });
          } else if (activeIdx === 4) {
            // D5: place slow-reduce breakout pill cleanly right of the caliper spine at colX0+colW
            calLblX = calX + 12;
            calLblY = (yTopCal + yBotCal) * 0.5 - 8;
          } else if (activeIdx === N - 1) {
            // D6: lift 0.02 <= 0.03 generously above D6's 0.00 label, wide clear of D5 bar
            calLblX = dayCenterX(activeIdx) - 2;
            calLblY = mapPosY(Math.abs(cur.xPrev)) - 48;
            calLblAlign = 'center';
            ctx.save();
            ctx.strokeStyle = 'rgba(38, 166, 154, 0.55)';
            ctx.lineWidth = 1.1;
            ctx.setLineDash([2, 2]);
            ctx.beginPath();
            ctx.moveTo(calX, yTopCal);
            ctx.lineTo(calX, calLblY + 10);
            ctx.stroke();
            ctx.restore();
          }
          drawMathSafe(ctx, cur.calExpr, calLblX, calLblY, {
            size: 10.5,
            color: calColor,
            align: calLblAlign,
            baseline: 'middle',
            pill: true,
            pillBg: 'rgba(11,15,25,0.92)',
            pillBorder: calColor
          });
        }

        // Guarded cinematic impact flash on physical threshold breakouts (D2 entry, D5 slow-reduce, D6 exit)
        if (typeof root.drawImpactFlash === 'function' && localP > 0.28 && localP < 0.80) {
          var flashP = seg(localP, 0.28, 0.80);
          if (activeIdx === 4) {
            // D5 slow-reduce breakout smashing through the 0.08 lower jaw wall!
            root.drawImpactFlash(ctx, dayCenterX(4), mapPosY(0.08), 38, flashP, {
              color: C.fut,
              sparks: 10
            });
          } else if (activeIdx === 1) {
            // D2 breaching 入场红线 15%
            root.drawImpactFlash(ctx, dayCenterX(1), yEnter, 30, flashP, {
              color: C.spot,
              sparks: 8
            });
          } else if (activeIdx === 5) {
            // D6 crossing 清仓绿线 3% to zero
            root.drawImpactFlash(ctx, dayCenterX(5), yExit, 28, flashP, {
              color: C.down,
              sparks: 8
            });
          }
        }

        // ---------------------------------------------------------------------
        // Shared X-Axis Day Ticks (D1..D6) + Minimalist Legend
        // ---------------------------------------------------------------------
        for (var dx = 0; dx < N; dx++) {
          var isDayCur = (dx === activeIdx);
          drawTag(ctx, DAYS[dx].day, dayCenterX(dx), botPane.y + botPane.h + 16, {
            size: isDayCur ? 11.5 : 10.5,
            color: isDayCur ? C.spot : (dx < activeIdx ? C.text : C.muted),
            align: 'center',
            mono: true,
            weight: isDayCur ? '700' : '600'
          });
        }

        // Compact bottom-right legend (0-4 char micro-tags, no PPT boxes)
        var legY = botPane.y + botPane.h + 16;
        ctx.save();
        ctx.strokeStyle = C.slate;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(railX + 4, legY, 3.2, 0, Math.PI * 2);
        ctx.stroke();
        drawTag(ctx, '原始', railX + 12, legY, { size: 9.5, color: C.slate, align: 'left', weight: '600' });

        ctx.fillStyle = C.fut;
        ctx.beginPath();
        ctx.arc(railX + 48, legY, 3.4, 0, Math.PI * 2);
        ctx.fill();
        drawTag(ctx, '执行', railX + 56, legY, { size: 9.5, color: C.fut, align: 'left', weight: '600' });
        ctx.restore();

        cam.reset(ctx);
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
