/**
 * Scene 36 (ID: w-kkt-hysteresis) — Duration: 26.0 s
 * Section 3.4: 经典有向施密特触发器滞回箭头环与 6 日执行轨迹
 *
 * 本幕唯一使命：用经典的施密特触发器有向箭头滞回环直观展示“入场门槛 0.15 / 加仓步长 0.03 /
 * 减仓死区 0.20 / 清仓线 0.03”非对称滞回如何把 6 日 6 次原始建议过滤为 4 次有效执行。
 *
 * Stage: 780 x 440, zoom = 1.0, dark #060910 full-bleed canvas, ZERO PPT boxes,
 * ZERO top title bar.
 *
 * Layout:
 *   - Left Main Stage (x = 34..438, y = 32..392): Classic directed Schmitt-Trigger
 *     hysteresis loop (|x_t^{raw}| vs |x_t^{exec}| in [0, 0.34]) with explicit
 *     directional arrows (->, up, diag-up, <-, down, down) and glowing state dot
 *     tracing D1(0.10,0) -> D2(0.22,0.22) -> D3(0.28,0.28) -> D4(0.20,0.28) ->
 *     D5(0.06,0.06) -> D6(0.02,0).
 *   - Right Sync Stage (x = 468..754): Top 6-day 510880 TV K-lines (drawTVCandles)
 *     + Bottom 6-day |x_t^{raw}| (dashed) vs |x_t^{exec}| (solid) trajectory.
 *
 * Registers: window.SCENE_STUDIO['w-kkt-hysteresis']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 26.0;

  var C = {
    bg: '#060910',
    gold: '#f7b731',
    goldBright: '#fde68a',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    sky: '#38bdf8',
    skyBright: '#7dd3fc',
    warn: '#fb923c',
    warnBright: '#fdba74',
    slate: '#94a3b8',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var THETA_ENTER = 0.15;
  var DELTA_INC = 0.03;
  var DELTA_DEC = 0.20;
  var THETA_EXIT = 0.03;

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.150,
      text: '即便优化器每日都给出连续的微调建议，实盘中如果逐日跟单，依然会滋生大量无效换手。因此，我们在优化输出端叠加了有向施密特触发器滞回执行层，并设定了四项非对称阈值：较高的入场门槛 $\\theta_{\\text{enter}} = 0.15$、灵敏的加仓步长 $\\delta_{\\text{inc}} = 0.03$、较宽的减仓死区 $\\delta_{\\text{dec}} = 0.20$ 以及彻底的清仓线 $\\theta_{\\text{exit}} = 0.03$，从而在过滤噪声与快速应对危机之间取得平衡。'
    },
    {
      p0: 0.150, p1: 0.550,
      text: '下面我们追踪第 $1$ 至第 $3$ 日的危机演进过程。第 $1$ 日市场仅出现轻度回调，原始建议仓位 $|x_t^{\\text{raw}}|=0.10$ 低于入场门槛 $0.15$，因此状态点沿底部轨道保持零仓休眠；到了第 $2$ 日，市场暴跌推动建议仓位跃升至 $0.22 \\ge 0.15$，立即触发入场开仓；第 $3$ 日风险继续扩散，建议仓位再增加 $0.06 \\ge \\delta_{\\text{inc}} = 0.03$，于是组合沿主对角斜轨迅速跟进加仓至 $0.28$。'
    },
    {
      p0: 0.550, p1: 0.700,
      text: '第 $4$ 日市场出现盘中震荡反抽，优化器的原始建议短暂回落至 $0.20$；此时如果没有滞回机制，组合就会被迫减仓并承担往返滑点。然而，滞回执行层计算出本次建议相对当前持仓 $0.28$ 的回撤幅度只有 $0.08$，远小于减仓死区 $\\delta_{\\text{dec}} = 0.20$，因此状态点沿顶部平台水平左移、维持锁仓，实际执行仓位稳守在 $0.28$ 不动，避免了危机中途过早撤防。'
    },
    {
      p0: 0.700, p1: 1.010,
      text: '第 $5$ 日危机实质性缓和，原始建议回落至 $0.06$，相对当前持仓 $0.28$ 的累计回撤达到 $0.22 \\ge 0.20$，从而正式触发回落减仓阶梯，将仓位降至 $0.06$；第 $6$ 日建议进一步降至 $0.02 \\le \\theta_{\\text{exit}} = 0.03$，触发清仓归零以释放保证金。由此可见，完整的滞回环把连续 $6$ 日的 $6$ 次原始建议精准过滤为 $4$ 次有效执行，同时兼顾了防抖与风险兜底。'
    }
  ];

  var BARS_PER_DAY = 4;
  var DAY_BEATS = [
    { start: 0.150, end: 0.280 }, // D1: (0.10, 0.00) 休眠锁零
    { start: 0.280, end: 0.420 }, // D2: (0.22, 0.22) 触发开仓
    { start: 0.420, end: 0.550 }, // D3: (0.28, 0.28) 快速加仓
    { start: 0.550, end: 0.700 }, // D4: (0.20, 0.28) 死区锁仓
    { start: 0.700, end: 0.850 }, // D5: (0.06, 0.06) 回落减仓
    { start: 0.850, end: 1.000 }  // D6: (0.02, 0.00) 彻底清仓
  ];

  // Exact §3.4 6-day trajectory & 510880 daily targets
  var DAYS = [
    {
      day: 'D1', raw: 0.10, exec: 0.00, locked: true, execCum: 0,
      tag: '休眠锁零', cond: '$0.10 < 0.15$', color: C.slate,
      start: 3.160, end: 3.136, vol: 0.0065, seed: 3601, rv: 0.011,
      dotOffX: 0, dotOffY: -13, dotAlign: 'center',
      path: [[0.00, 0.00], [0.10, 0.00]],
      jumpPt: null
    },
    {
      day: 'D2', raw: 0.22, exec: 0.22, locked: false, execCum: 1,
      tag: '触发开仓', cond: '$0.22 \\ge 0.15$', color: C.goldBright,
      start: 3.136, end: 3.054, vol: 0.0115, seed: 3602, rv: 0.026,
      dotOffX: -12, dotOffY: -10, dotAlign: 'right',
      path: [[0.10, 0.00], [0.15, 0.00], [0.15, 0.15], [0.22, 0.22]],
      jumpPt: [0.15, 0.15], jumpFrac: 0.56
    },
    {
      day: 'D3', raw: 0.28, exec: 0.28, locked: false, execCum: 2,
      tag: '快速加仓', cond: '$+0.06 \\ge 0.03$', color: C.crimsonBright,
      start: 3.054, end: 2.968, vol: 0.0145, seed: 3603, rv: 0.036,
      dotOffX: 11, dotOffY: -4, dotAlign: 'left',
      path: [[0.22, 0.22], [0.28, 0.28]],
      jumpPt: null
    },
    {
      day: 'D4', raw: 0.20, exec: 0.28, locked: true, execCum: 2,
      tag: '死区锁仓', cond: '$-0.08 < 0.20$', color: C.warnBright,
      start: 2.968, end: 2.998, vol: 0.0105, seed: 3604, rv: 0.022,
      dotOffX: 0, dotOffY: 16, dotAlign: 'center',
      path: [[0.28, 0.28], [0.20, 0.28]],
      jumpPt: null
    },
    {
      day: 'D5', raw: 0.06, exec: 0.06, locked: false, execCum: 3,
      tag: '回落减仓', cond: '$-0.22 \\ge 0.20$', color: C.skyBright,
      start: 2.998, end: 3.092, vol: 0.0110, seed: 3605, rv: 0.019,
      dotOffX: 12, dotOffY: 0, dotAlign: 'left',
      path: [[0.20, 0.28], [0.06, 0.28], [0.06, 0.06]],
      jumpPt: [0.06, 0.06], jumpFrac: 0.72
    },
    {
      day: 'D6', raw: 0.02, exec: 0.00, locked: false, execCum: 4,
      tag: '彻底清仓', cond: '$0.02 \\le 0.03$', color: C.emeraldBright,
      start: 3.092, end: 3.144, vol: 0.0072, seed: 3606, rv: 0.012,
      dotOffX: 16, dotOffY: -14, dotAlign: 'left',
      path: [[0.06, 0.06], [0.03, 0.06], [0.03, 0.00], [0.02, 0.00]],
      jumpPt: [0.03, 0.00], jumpFrac: 0.65
    }
  ];

  // ---------------------------------------------------------------------------
  // Pure Math, Easing & Deterministic Candle Builder
  // ---------------------------------------------------------------------------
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
      ctx.setLineDash(arr);
    }
  }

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

  function buildCandleBundle() {
    var gen = typeof root.genBrownianCandles === 'function' ? root.genBrownianCandles : fallbackGenCandles;
    var candles = [];
    var rvBars = [];
    var minP = Infinity;
    var maxP = -Infinity;
    for (var i = 0; i < DAYS.length; i++) {
      var d = DAYS[i];
      var bars = gen(BARS_PER_DAY, { start: d.start, end: d.end, vol: d.vol, seed: d.seed });
      for (var b = 0; b < bars.length; b++) {
        var bar = bars[b];
        if (bar.h > maxP) maxP = bar.h;
        if (bar.l < minP) minP = bar.l;
        candles.push(bar);
        rvBars.push(d.rv * (0.78 + 0.42 * Math.abs(Math.sin((i * 4 + b + 1) * 1.37))));
      }
    }
    var span = Math.max(0.10, maxP - minP);
    return {
      candles: candles,
      rvBars: rvBars,
      minPrice: minP - span * 0.14,
      maxPrice: maxP + span * 0.22
    };
  }

  function drawArrowHead(ctx, tipX, tipY, ang, headLen, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - headLen * Math.cos(ang - 0.46), tipY - headLen * Math.sin(ang - 0.46));
    ctx.lineTo(tipX - headLen * Math.cos(ang + 0.46), tipY - headLen * Math.sin(ang + 0.46));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawDirectedSegment(ctx, x0, y0, x1, y1, frac, color, lw, dashed, headFrac) {
    var f = clamp01(frac);
    if (f <= 0.01) return;
    var ex = lerp(x0, x1, f);
    var ey = lerp(y0, y1, f);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    if (dashed) setDashSafe(ctx, [5, 3.5]);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    setDashSafe(ctx, []);

    var ang = Math.atan2(y1 - y0, x1 - x0);
    var hf = headFrac !== undefined ? headFrac : 0.56;
    if (f >= hf) {
      var hx = lerp(x0, x1, hf);
      var hy = lerp(y0, y1, hf);
      drawArrowHead(ctx, hx, hy, ang, 7.2, color);
    }
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, brightColor, pulse) {
    var pr = r * (1 + 0.20 * (pulse || 0));
    ctx.save();
    var haloR = pr * 3.1;
    var g = ctx.createRadialGradient(x, y, pr * 0.2, x, y, haloR);
    g.addColorStop(0, brightColor || color);
    g.addColorStop(0.45, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.save();
    ctx.globalAlpha *= (0.42 + 0.25 * (pulse || 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, haloR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, pr, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, pr * 0.40, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Evaluate position along a piecewise-linear path [[x0,y0], ...] for u in [0,1]
  function evalPolyline(pts, u) {
    if (pts.length === 1) return { x: pts[0][0], y: pts[0][1] };
    var segLens = [];
    var tot = 0;
    for (var i = 1; i < pts.length; i++) {
      var dx = pts[i][0] - pts[i - 1][0];
      var dy = pts[i][1] - pts[i - 1][1];
      var l = Math.sqrt(dx * dx + dy * dy);
      segLens.push(l);
      tot += l;
    }
    if (tot < 1e-9) return { x: pts[0][0], y: pts[0][1] };
    var target = clamp01(u) * tot;
    var acc = 0;
    for (var j = 0; j < segLens.length; j++) {
      if (acc + segLens[j] >= target || j === segLens.length - 1) {
        var f = segLens[j] > 1e-9 ? clamp01((target - acc) / segLens[j]) : 1;
        return {
          x: lerp(pts[j][0], pts[j + 1][0], f),
          y: lerp(pts[j][1], pts[j + 1][1], f)
        };
      }
      acc += segLens[j];
    }
    var last = pts[pts.length - 1];
    return { x: last[0], y: last[1] };
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-kkt-hysteresis'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var bundle = buildCandleBundle();

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        // Full-bleed dark background
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Sync subtitle bar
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

        // Uniform 780 x 440 world fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial atmosphere
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Determine active day index (-1 during intro loop build p < 0.15)
        var activeIdx = -1;
        var dayLocalU = 0;
        for (var di = 0; di < DAY_BEATS.length; di++) {
          if (p >= DAY_BEATS[di].start) {
            activeIdx = di;
            dayLocalU = seg(p, DAY_BEATS[di].start, DAY_BEATS[di].end);
          }
        }
        var curDay = activeIdx >= 0 ? DAYS[activeIdx] : null;

        // =====================================================================
        // 1. LEFT MAIN STAGE (x = 34..438, y = 32..392):
        //    CLASSIC DIRECTED SCHMITT-TRIGGER HYSTERESIS LOOP
        // =====================================================================
        var LP_X0 = 72;
        var LP_X1 = 416;
        var LP_YBOT = 368;
        var LP_YTOP = 58;
        var MAX_V = 0.34;

        function lpX(v) { return LP_X0 + (v / MAX_V) * (LP_X1 - LP_X0); }
        function lpY(v) { return LP_YBOT - (v / MAX_V) * (LP_YBOT - LP_YTOP); }

        // Coordinate axes
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.44)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(LP_X0, LP_YTOP - 6);
        ctx.lineTo(LP_X0, LP_YBOT);
        ctx.lineTo(LP_X1 + 8, LP_YBOT);
        ctx.stroke();
        drawArrowHead(ctx, LP_X0, LP_YTOP - 10, -Math.PI * 0.5, 5.5, 'rgba(148,163,184,0.62)');
        drawArrowHead(ctx, LP_X1 + 12, LP_YBOT, 0, 5.5, 'rgba(148,163,184,0.62)');

        // Faint diagonal y = x (zero-hysteresis reference)
        setDashSafe(ctx, [4, 4]);
        ctx.strokeStyle = 'rgba(148,163,184,0.24)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(lpX(0), lpY(0));
        ctx.lineTo(lpX(0.32), lpY(0.32));
        ctx.stroke();
        setDashSafe(ctx, []);

        root.drawMath(ctx, '$y = x$（无滞回）', lpX(0.32) - 4, lpY(0.32) - 10, {
          size: 10.2, color: C.muted, align: 'right'
        });

        // Subtle reference tick marks on X & Y axes
        var yTicks = [0.06, 0.15, 0.28];
        for (var yt = 0; yt < yTicks.length; yt++) {
          var yv = yTicks[yt];
          var ypy = lpY(yv);
          ctx.strokeStyle = 'rgba(148,163,184,0.34)';
          ctx.beginPath();
          ctx.moveTo(LP_X0 - 4, ypy);
          ctx.lineTo(LP_X0, ypy);
          ctx.stroke();
          root.drawMath(ctx, '$' + yv.toFixed(2) + '$', LP_X0 - 8, ypy, {
            size: 10, color: C.muted, align: 'right', baseline: 'middle'
          });
        }

        // X-axis key threshold ticks: 0, 0.03 (theta_exit), 0.15 (theta_enter), 0.28
        ctx.strokeStyle = 'rgba(148,163,184,0.34)';
        ctx.beginPath();
        ctx.moveTo(lpX(0.03), LP_YBOT);
        ctx.lineTo(lpX(0.03), LP_YBOT + 5);
        ctx.moveTo(lpX(0.15), LP_YBOT);
        ctx.lineTo(lpX(0.15), LP_YBOT + 5);
        ctx.moveTo(lpX(0.28), LP_YBOT);
        ctx.lineTo(lpX(0.28), LP_YBOT + 5);
        ctx.stroke();

        root.drawMath(ctx, '$0$', LP_X0 - 8, LP_YBOT + 2, {
          size: 10, color: C.muted, align: 'right', baseline: 'middle'
        });
        root.drawMath(ctx, '$\\theta_{\\text{exit}}=0.03$', lpX(0.03), LP_YBOT + 20, {
          size: 10, color: C.emeraldBright, align: 'left'
        });
        root.drawMath(ctx, '$\\theta_{\\text{enter}}=0.15$', lpX(0.15), LP_YBOT + 20, {
          size: 10.5, color: C.goldBright, align: 'center'
        });
        root.drawMath(ctx, '$0.28$', lpX(0.28), LP_YBOT + 20, {
          size: 10, color: C.muted, align: 'center'
        });

        // Axis titles
        root.drawMath(ctx, '$|x_t^{\\text{exec}}|$', LP_X0, 34, {
          size: 12, color: C.text, align: 'center'
        });
        root.drawMath(ctx, '$|x_t^{\\text{raw}}|$', LP_X1 + 10, LP_YBOT + 40, {
          size: 12, color: C.text, align: 'right'
        });
        ctx.restore();

        // --- Progressive Build of the 6 Classic Directed Loop Branches (p = 0.00..0.145) ---
        var b1 = easeOutCubic(seg(p, 0.005, 0.035)); // Bottom dormant rail ->
        var b2 = easeOutCubic(seg(p, 0.030, 0.058)); // Strict entry vertical jump ^
        var b3 = easeOutCubic(seg(p, 0.052, 0.080)); // Fast escalation slope /
        var b4 = easeOutCubic(seg(p, 0.074, 0.105)); // Wide top lock plateau <-
        var b5 = easeOutCubic(seg(p, 0.100, 0.125)); // Slow reduction vertical drop v
        var b6 = easeOutCubic(seg(p, 0.118, 0.142)); // Clean exit to zero v

        // Subtle interior shaded hysteresis deadband polygon once loop closes
        if (b6 > 0.2) {
          ctx.save();
          ctx.globalAlpha = 0.055 * b6;
          ctx.fillStyle = C.warn;
          ctx.beginPath();
          ctx.moveTo(lpX(0.03), lpY(0.00));
          ctx.lineTo(lpX(0.15), lpY(0.00));
          ctx.lineTo(lpX(0.15), lpY(0.15));
          ctx.lineTo(lpX(0.28), lpY(0.28));
          ctx.lineTo(lpX(0.06), lpY(0.28));
          ctx.lineTo(lpX(0.06), lpY(0.06));
          ctx.lineTo(lpX(0.03), lpY(0.06));
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Branch 1: Bottom dormant rail (0,0) -> (0.15,0)
        drawDirectedSegment(ctx, lpX(0), lpY(0), lpX(0.15), lpY(0), b1, C.slate, 2.4, false, 0.62);
        if (b1 > 0.65) {
          ctx.save();
          ctx.globalAlpha = seg(b1, 0.65, 1.0);
          root.drawMath(ctx, '休眠锁零', lpX(0.088), lpY(0) - 24, {
            size: 10.2, color: C.slate, align: 'center'
          });
          ctx.restore();
        }

        // Branch 2: Vertical entry snap (0.15,0) ^ (0.15,0.15)
        drawDirectedSegment(ctx, lpX(0.15), lpY(0), lpX(0.15), lpY(0.15), b2, C.gold, 2.4, false, 0.56);
        if (b2 > 0.65) {
          ctx.save();
          ctx.globalAlpha = seg(b2, 0.65, 1.0);
          root.drawMath(ctx, '触发开仓', lpX(0.15) + 8, lpY(0.075), {
            size: 10.8, color: C.goldBright, align: 'left', baseline: 'middle'
          });
          ctx.restore();
        }

        // Branch 3: Fast escalation slope (0.15,0.15) / (0.28,0.28)
        drawDirectedSegment(ctx, lpX(0.15), lpY(0.15), lpX(0.28), lpY(0.28), b3, C.crimson, 2.4, false, 0.54);
        if (b3 > 0.65) {
          ctx.save();
          ctx.globalAlpha = seg(b3, 0.65, 1.0);
          root.drawMath(ctx, '快速加仓', lpX(0.235) + 12, lpY(0.185), {
            size: 10.8, color: C.crimsonBright, align: 'left'
          });
          root.drawMath(ctx, '$\\delta_{\\text{inc}} = 0.03$', lpX(0.235) + 12, lpY(0.185) + 16, {
            size: 10, color: C.crimsonBright, align: 'left'
          });
          ctx.restore();
        }

        // Branch 4: Wide top lock plateau (0.28,0.28) <- (0.06,0.28)
        // Solid lock span [0.28 -> 0.08] (width delta_dec = 0.20) + dashed drop trigger [0.08 -> 0.06]
        drawDirectedSegment(ctx, lpX(0.28), lpY(0.28), lpX(0.08), lpY(0.28), b4, C.warn, 2.5, false, 0.54);
        if (b4 > 0.85) {
          var extF = seg(b4, 0.85, 1.0);
          ctx.save();
          ctx.strokeStyle = C.sky;
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [3, 3]);
          ctx.beginPath();
          ctx.moveTo(lpX(0.08), lpY(0.28));
          ctx.lineTo(lerp(lpX(0.08), lpX(0.06), extF), lpY(0.28));
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();
        }
        if (b4 > 0.65) {
          ctx.save();
          ctx.globalAlpha = seg(b4, 0.65, 1.0);
          // Width caliper bracket for delta_dec = 0.20 cleanly above top rail
          var brY = lpY(0.28) - 18;
          ctx.strokeStyle = 'rgba(251,146,60,0.72)';
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(lpX(0.08), brY + 6);
          ctx.lineTo(lpX(0.08), brY);
          ctx.lineTo(lpX(0.28), brY);
          ctx.lineTo(lpX(0.28), brY + 6);
          ctx.stroke();

          root.drawMath(ctx, '死区锁仓 · $\\delta_{\\text{dec}} = 0.20$', lpX(0.18), brY - 12, {
            size: 11, color: C.warnBright, align: 'center'
          });
          ctx.restore();
        }

        // Branch 5: Slow reduction vertical drop (0.06,0.28) v (0.06,0.06)
        drawDirectedSegment(ctx, lpX(0.06), lpY(0.28), lpX(0.06), lpY(0.06), b5, C.sky, 2.4, false, 0.54);
        if (b5 > 0.65) {
          ctx.save();
          ctx.globalAlpha = seg(b5, 0.65, 1.0);
          root.drawMath(ctx, '回落减仓', lpX(0.06) + 8, lpY(0.175), {
            size: 10.6, color: C.skyBright, align: 'left', baseline: 'middle'
          });
          ctx.restore();
        }

        // Branch 6: Clean exit to zero (0.06,0.06) -> (0.03,0.06) v (0.03,0)
        if (b6 > 0.01) {
          var stepA = seg(b6, 0, 0.35);
          var dropB = seg(b6, 0.35, 1.0);
          ctx.save();
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(lpX(0.06), lpY(0.06));
          ctx.lineTo(lerp(lpX(0.06), lpX(0.03), stepA), lpY(0.06));
          ctx.stroke();
          ctx.restore();
          drawDirectedSegment(ctx, lpX(0.03), lpY(0.06), lpX(0.03), lpY(0.00), dropB, C.emerald, 2.3, false, 0.60);
          if (b6 > 0.72) {
            ctx.save();
            ctx.globalAlpha = seg(b6, 0.72, 1.0);
            root.drawMath(ctx, '彻底清仓', lpX(0.03) + 6, lpY(0.095), {
              size: 10, color: C.emeraldBright, align: 'left'
            });
            ctx.restore();
          }
        }

        // --- Live Glowing State Dot + Luminous Trail Walking D1..D6 ---
        if (activeIdx >= 0) {
          // Draw luminous walked trail across completed days + current day progress
          var moveU = easeInOutCubic(seg(dayLocalU, 0.04, 0.62));
          ctx.save();
          ctx.strokeStyle = 'rgba(248,250,252,0.52)';
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(lpX(0), lpY(0));
          for (var ti = 0; ti <= activeIdx; ti++) {
            var dPath = DAYS[ti].path;
            if (ti < activeIdx) {
              for (var pi = 1; pi < dPath.length; pi++) {
                ctx.lineTo(lpX(dPath[pi][0]), lpY(dPath[pi][1]));
              }
            } else {
              // Partial trace along current day's path
              var steps = 24;
              for (var si2 = 1; si2 <= steps; si2++) {
                var uu = (si2 / steps) * moveU;
                var ptNow = evalPolyline(dPath, uu);
                ctx.lineTo(lpX(ptNow.x), lpY(ptNow.y));
              }
            }
          }
          ctx.stroke();
          ctx.restore();

          // Stamped milestone markers D1..D6 for reached days
          for (var mi = 0; mi <= activeIdx; mi++) {
            var md = DAYS[mi];
            var reached = (mi < activeIdx) || (moveU > 0.92);
            if (!reached) continue;
            var mx = lpX(md.raw);
            var my = lpY(md.exec);
            var isCurM = (mi === activeIdx);

            ctx.save();
            ctx.fillStyle = md.color;
            ctx.beginPath();
            ctx.arc(mx, my, isCurM ? 4.8 : 3.6, 0, Math.PI * 2);
            ctx.fill();

            root.drawMath(ctx, '$' + md.day + '$', mx + md.dotOffX, my + md.dotOffY, {
              size: isCurM ? 11.2 : 10,
              color: isCurM ? md.color : C.text,
              align: md.dotAlign,
              baseline: 'middle',
              weight: isCurM ? 'bold' : 'normal'
            });
            ctx.restore();
          }

          // Live moving glowing state dot
          var curPt = evalPolyline(curDay.path, moveU);
          var dotX = lpX(curPt.x);
          var dotY = lpY(curPt.y);
          var lockPulse = curDay.locked && moveU > 0.9
            ? (0.5 + 0.5 * Math.sin(t * 9.0))
            : 0;

          drawGlowDot(ctx, dotX, dotY, 5.8, curDay.color, '#ffffff', lockPulse);

          // Pulsing lock ring on dormant/deadband days (D1, D4)
          if (curDay.locked && moveU > 0.88) {
            var ringP = (t * 1.4) % 1;
            ctx.save();
            ctx.strokeStyle = curDay.color;
            ctx.globalAlpha = (1 - ringP) * 0.72;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(dotX, dotY, 7 + ringP * 14, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Impact flash on jump/drop transition days (D2, D5, D6)
          if (curDay.jumpPt && typeof root.drawImpactFlash === 'function') {
            var jf = seg(dayLocalU, curDay.jumpFrac * 0.62, curDay.jumpFrac * 0.62 + 0.24);
            if (jf > 0.01 && jf < 0.99) {
              root.drawImpactFlash(ctx, lpX(curDay.jumpPt[0]), lpY(curDay.jumpPt[1]), 28, jf, {
                color: curDay.color, sparks: 10
              });
            }
          }
        }

        // Subtle vertical divider between Left Loop and Right Sync Panel
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(446, 36);
        ctx.lineTo(446, 412);
        ctx.stroke();

        // =====================================================================
        // 2. RIGHT-TOP STAGE (x = 474..750, y = 50..192):
        //    6-DAY 510880 AUTHENTIC TV K-LINES (drawTVCandles)
        // =====================================================================
        var K_X = 476;
        var K_Y = 54;
        var K_W = 272;
        var K_H = 134;
        var dayColW = K_W / DAYS.length;

        root.drawMath(ctx, '510880 · $6$ 日 K 线', K_X, 34, {
          size: 11.5, color: C.goldBright, align: 'left'
        });

        if (curDay) {
          var retPct = ((curDay.end - curDay.start) / curDay.start) * 100;
          var retTxt = curDay.day + ' ' + (retPct >= 0 ? '+' : '') + retPct.toFixed(1) + '%';
          root.drawMath(ctx, retTxt, K_X + K_W, 34, {
            size: 11, color: retPct >= 0 ? C.crimsonBright : C.emeraldBright, align: 'right'
          });
        }

        // Axes frame (L-shaped, NO outer card border)
        ctx.strokeStyle = 'rgba(148,163,184,0.34)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(K_X, K_Y);
        ctx.lineTo(K_X, K_Y + K_H);
        ctx.lineTo(K_X + K_W, K_Y + K_H);
        ctx.stroke();

        // Day dividers
        ctx.strokeStyle = 'rgba(148,163,184,0.10)';
        ctx.beginPath();
        for (var kc = 1; kc < DAYS.length; kc++) {
          var dcx = K_X + kc * dayColW;
          ctx.moveTo(dcx, K_Y);
          ctx.lineTo(dcx, K_Y + K_H);
        }
        ctx.stroke();

        // Render ghosted full 24-bar 60m K-lines + revealed active window
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, bundle.candles, K_X, K_Y, K_W, K_H, {
            minPrice: bundle.minPrice,
            maxPrice: bundle.maxPrice,
            gridLines: 2,
            rvBars: bundle.rvBars,
            rvColor: 'rgba(148,163,184,0.14)',
            compactWhenSparse: false,
            alpha: 0.24
          });

          if (activeIdx >= 0) {
            var visCount = (activeIdx + 1) * BARS_PER_DAY;
            var hl = [];
            for (var hb = 0; hb < BARS_PER_DAY; hb++) {
              hl.push(activeIdx * BARS_PER_DAY + hb);
            }
            root.drawTVCandles(ctx, bundle.candles.slice(0, visCount), K_X, K_Y, ((activeIdx + 1) / DAYS.length) * K_W, K_H, {
              minPrice: bundle.minPrice,
              maxPrice: bundle.maxPrice,
              gridLines: 0,
              rvBars: bundle.rvBars.slice(0, visCount),
              rvColor: 'rgba(247,183,49,0.30)',
              highlightIdx: hl,
              highlightColor: 'rgba(247,183,49,0.11)',
              compactWhenSparse: false
            });
          }
        }

        // Day ticks D1..D6 beneath K-lines
        for (var dl = 0; dl < DAYS.length; dl++) {
          root.drawMath(ctx, '$' + DAYS[dl].day + '$', K_X + (dl + 0.5) * dayColW, K_Y + K_H + 14, {
            size: 9.8,
            color: dl === activeIdx ? C.goldBright : C.muted,
            align: 'center'
          });
        }

        // =====================================================================
        // 3. RIGHT-BOTTOM STAGE (x = 476..748, y = 236..362):
        //    6-DAY |x_t^{raw}| (DASHED) VS |x_t^{exec}| (SOLID) TRAJECTORY
        // =====================================================================
        var T_X = 476;
        var T_Y = 248;
        var T_W = 272;
        var T_H = 112;

        function trX(idx) { return T_X + (idx + 0.5) * (T_W / DAYS.length); }
        function trY(v) { return T_Y + T_H - (v / 0.32) * T_H; }

        root.drawMath(ctx, '$|x_t^{\\text{raw}}|$ 虚线 vs $|x_t^{\\text{exec}}|$ 实线', T_X, 230, {
          size: 11.2, color: C.text, align: 'left'
        });

        // L-axes
        ctx.strokeStyle = 'rgba(148,163,184,0.34)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(T_X, T_Y);
        ctx.lineTo(T_X, T_Y + T_H);
        ctx.lineTo(T_X + T_W, T_Y + T_H);
        ctx.stroke();

        // Reference threshold lines (0.15 enter & 0.03 exit)
        ctx.save();
        setDashSafe(ctx, [3, 3]);
        ctx.strokeStyle = 'rgba(247,183,49,0.32)';
        ctx.beginPath();
        ctx.moveTo(T_X, trY(THETA_ENTER));
        ctx.lineTo(T_X + T_W, trY(THETA_ENTER));
        ctx.stroke();

        ctx.strokeStyle = 'rgba(52,211,153,0.28)';
        ctx.beginPath();
        ctx.moveTo(T_X, trY(THETA_EXIT));
        ctx.lineTo(T_X + T_W, trY(THETA_EXIT));
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        // Y-axis compact numeric ticks
        root.drawMath(ctx, '$0.28$', T_X - 5, trY(0.28), {
          size: 9.2, color: C.muted, align: 'right', baseline: 'middle'
        });
        root.drawMath(ctx, '$0.15$', T_X - 5, trY(0.15), {
          size: 9.2, color: C.gold, align: 'right', baseline: 'middle'
        });
        root.drawMath(ctx, '$0$', T_X - 5, trY(0), {
          size: 9.2, color: C.muted, align: 'right', baseline: 'middle'
        });

        // Faint full context dashed raw polyline
        ctx.save();
        setDashSafe(ctx, [4, 3]);
        ctx.strokeStyle = 'rgba(148,163,184,0.26)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (var rf = 0; rf < DAYS.length; rf++) {
          var rfx = trX(rf);
          var rfy = trY(DAYS[rf].raw);
          if (rf === 0) ctx.moveTo(rfx, rfy);
          else ctx.lineTo(rfx, rfy);
        }
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        // Active revealed |x_raw| (bright dashed) and |x_exec| (solid bright gold/emerald)
        if (activeIdx >= 0) {
          var revEnd = activeIdx;

          // Bright dashed raw curve up to activeIdx
          ctx.save();
          setDashSafe(ctx, [4, 3]);
          ctx.strokeStyle = C.slate;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (var r1 = 0; r1 <= revEnd; r1++) {
            var rx1 = trX(r1);
            var ry1 = trY(DAYS[r1].raw);
            if (r1 === 0) ctx.moveTo(rx1, ry1);
            else ctx.lineTo(rx1, ry1);
          }
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();

          // Bright solid executed step-line up to activeIdx
          ctx.save();
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.3;
          ctx.beginPath();
          for (var e1 = 0; e1 <= revEnd; e1++) {
            var ex1 = trX(e1);
            var ey1 = trY(DAYS[e1].exec);
            if (e1 === 0) {
              ctx.moveTo(ex1, ey1);
            } else {
              // Step hold then transition to show deadband flat holds visually
              ctx.lineTo(ex1, trY(DAYS[e1 - 1].exec));
              ctx.lineTo(ex1, ey1);
            }
          }
          ctx.stroke();
          ctx.restore();

          // Nodes for raw (hollow) and exec (solid)
          for (var n1 = 0; n1 <= revEnd; n1++) {
            var nd = DAYS[n1];
            var nx = trX(n1);
            var nRawY = trY(nd.raw);
            var nExecY = trY(nd.exec);

            // Hollow circle for raw
            ctx.save();
            ctx.fillStyle = C.bg;
            ctx.strokeStyle = C.slate;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(nx, nRawY, 3.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            // Filled circle for exec
            ctx.save();
            ctx.fillStyle = nd.color;
            ctx.beginPath();
            ctx.arc(nx, nExecY, n1 === activeIdx ? 4.4 : 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        // Bottom daily summary & cumulative execution tally
        if (curDay) {
          var actSummary = '$' + curDay.day + '$：' + curDay.tag + '（' + curDay.cond + '）';
          root.drawMath(ctx, actSummary, T_X, 386, {
            size: 11.4, color: curDay.color, align: 'left'
          });
          var tallyStr = activeIdx === DAYS.length - 1
            ? '$6$ 日建议 $6$ 次 $\\rightarrow$ 执行 $4$ 次'
            : ('累计建议 $' + (activeIdx + 1) + '$ 次 $\\rightarrow$ 执行 $' + curDay.execCum + '$ 次');
          root.drawMath(ctx, tallyStr, T_X + T_W, 412, {
            size: 11.5, color: C.goldBright, align: 'right', weight: 'bold'
          });
        } else {
          root.drawMath(ctx, '有向施密特滞回环：四阈值协同锁噪', T_X, 392, {
            size: 11.2, color: C.goldBright, align: 'left'
          });
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
