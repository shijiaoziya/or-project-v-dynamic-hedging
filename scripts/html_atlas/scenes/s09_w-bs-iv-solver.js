(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    pillBg: 'rgba(8,13,24,0.96)',
    spot: '#f7b731',      // Gold: calm IV / target highlight
    put: '#c084fc',       // Purple: BS monotonic curve P_BS(sigma)
    fut: '#38bdf8',       // Cyan: Newton tangent rays
    up: '#ef5350',        // A-share Red: up candle / panic IV spike
    down: '#26a69a',      // A-share Green: down crash candle / below target
    ivory: '#f8fafc',     // Crisp beam / active caliper
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.36)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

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

  function normPdf(x) {
    return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  }

  function normCdf(x) {
    var s = x < 0 ? -1 : 1;
    var ax = Math.abs(x) / Math.SQRT2;
    var t = 1 / (1 + 0.3275911 * ax);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax);
    return 0.5 * (1 + s * y);
  }

  function bsPutVega(S, K, tau, r, sig) {
    var safeSig = Math.max(sig, 1e-4);
    var rt = safeSig * Math.sqrt(tau);
    var d1 = (Math.log(S / K) + (r + 0.5 * safeSig * safeSig) * tau) / rt;
    var d2 = d1 - rt;
    var price = K * Math.exp(-r * tau) * normCdf(-d2) - S * normCdf(-d1);
    var vega = S * normPdf(d1) * Math.sqrt(tau);
    return { price: price, vega: vega };
  }

  function erfApprox(x) {
    var s = x < 0 ? -1 : 1;
    var ax = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * ax);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax);
    return s * y;
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, o);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    }
    ctx.restore();
  }

  function drawArrowHead(ctx, x1, y1, x2, y2, size, color, alpha) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1e-3) return;
    var ux = dx / len;
    var uy = dy / len;
    var px = -uy;
    var py = ux;
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * size + px * size * 0.45, y2 - uy * size + py * size * 0.45);
    ctx.lineTo(x2 - ux * size - px * size * 0.45, y2 - uy * size - py * size * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Subtle dark text-halo backdrop (borderless, NOT a PPT box) only where labels cross lines
  function drawHalo(ctx, x, y, w, h) {
    if (w <= 0.5 || h <= 0.5) return;
    ctx.save();
    ctx.fillStyle = C.pillBg;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  // Build realistic 28-bar TradingView K-line strip via window.genBrownianCandles
  // (22 calm pre-crisis bars + 6 sharp panic crash bars, compliant with #635 KLINE_REAL_OR_GBM & KLINE_SPACING_TIGHT)
  var TOTAL_MINI_BARS = 28;
  var CALM_MINI_BARS = 22;
  var PLUNGE_BAR_IDX = 24;

  function buildMiniCrashSeries() {
    var opts = {
      start: 3.00,
      end: 2.66,
      vol: 0.0085,
      seed: 20241011,
      shocks: [
        { idx: 22, ret: -0.021 },
        { idx: 23, ret: -0.028 },
        { idx: 24, ret: -0.081 },
        { idx: 25, ret: 0.017 },
        { idx: 26, ret: -0.024 },
        { idx: 27, ret: 0.009 }
      ]
    };
    if (typeof root.genBrownianCandles === 'function') {
      return root.genBrownianCandles(TOTAL_MINI_BARS, opts);
    }
    // Deterministic GBM fallback if math_canvas.js is not loaded
    var seed = 20241011;
    function rnd() {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function randn() {
      return Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd());
    }
    var shockMap = { 22: -0.021, 23: -0.028, 24: -0.081, 25: 0.017, 26: -0.024, 27: 0.009 };
    var out = [];
    var prev = 3.00;
    for (var i = 0; i < TOTAL_MINI_BARS; i++) {
      var r = shockMap[i] !== undefined ? Math.log(1 + shockMap[i]) : randn() * 0.0085;
      var op = prev * Math.exp(randn() * 0.0012);
      var cl = prev * Math.exp(r);
      var hi = Math.max(op, cl) * Math.exp(Math.abs(randn()) * 0.0045 + 0.001);
      var lo = Math.min(op, cl) * Math.exp(-(Math.abs(randn()) * 0.0045 + 0.001));
      out.push({ o: op, h: hi, l: lo, c: cl });
      prev = cl;
    }
    return out;
  }

  // Fallback candlestick renderer if drawTVCandles is unavailable in minimal headless mocks
  function drawMiniCandlesSafe(ctx, candles, x, y, w, h, opts) {
    if (typeof root.drawTVCandles === 'function') {
      return root.drawTVCandles(ctx, candles, x, y, w, h, opts);
    }
    var o = opts || {};
    var minP = o.minPrice || 2.52;
    var maxP = o.maxPrice || 3.10;
    var n = candles.length;
    var stepX = w / Math.max(1, n);
    var bodyW = Math.max(2.5, Math.min(stepX * 0.72, 22));
    function py(v) { return y + h - ((v - minP) / Math.max(1e-6, maxP - minP)) * h; }
    for (var i = 0; i < n; i++) {
      var c = candles[i];
      var col = c.c >= c.o ? (o.upColor || C.up) : (o.downColor || C.down);
      var cx = x + (i + 0.5) * stepX;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx, py(c.h));
      ctx.lineTo(cx, py(c.l));
      ctx.stroke();
      ctx.fillStyle = col;
      var y1 = py(c.o), y2 = py(c.c);
      ctx.fillRect(cx - bodyW * 0.5, Math.min(y1, y2), bodyW, Math.max(1.5, Math.abs(y2 - y1)));
    }
    return null;
  }

  root.SCENE_STUDIO['w-bs-iv-solver'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    // Exact textbook contract: S = K = 3.00, tau = 30/252, r = 0.02
    var S = 3.00;
    var K = 3.00;
    var TAU = 30 / 252;
    var R = 0.02;

    var SIG_CALM = 0.20;
    var P_CALM = bsPutVega(S, K, TAU, R, SIG_CALM).price; // 0.078956 -> 0.0790

    var realIv = (data && data.fhs_6scenarios_real && typeof data.fhs_6scenarios_real.iv_atm_put_t === 'number')
      ? data.fhs_6scenarios_real.iv_atm_put_t
      : 0.4125;
    var SIG_PANIC = Math.max(0.32, Math.min(0.65, realIv)); // 0.4125 (2024-10-11 real ATM put IV)
    var P_PANIC = bsPutVega(S, K, TAU, R, SIG_PANIC).price; // 0.166450 -> 0.1665

    // Smooth strictly-monotonic OTM-like curved BS display model (unimodal Vega peak at 62%):
    // Passes EXACTLY through (0, 0), (SIG_CALM = 20%, P_CALM = 0.0790), and (SIG_PANIC = 41.25%, P_PANIC = 0.1665)
    // while giving authentic convex curvature on [20%, 62%] so Newton's tangent unmistakably peels away from P_BS(sigma)!
    var CURVE_MU = 0.62;
    var CURVE_W = 0.16;
    function gaussInt(s) {
      return CURVE_W * Math.sqrt(Math.PI) * 0.5 * (erfApprox((s - CURVE_MU) / CURVE_W) - erfApprox(-CURVE_MU / CURVE_W));
    }
    function gaussPdf(s) {
      var z = (s - CURVE_MU) / CURVE_W;
      return Math.exp(-z * z);
    }
    var detCurv = SIG_CALM * gaussInt(SIG_PANIC) - SIG_PANIC * gaussInt(SIG_CALM);
    var rawC1 = Math.abs(detCurv) > 1e-9 ? (SIG_CALM * P_PANIC - SIG_PANIC * P_CALM) / detCurv : 0.384;
    var CURVE_C1 = Math.max(0.22, Math.min(0.42, rawC1));
    var CURVE_C0 = (P_CALM - CURVE_C1 * gaussInt(SIG_CALM)) / SIG_CALM;

    function curvePutVega(sig) {
      var s = Math.max(0, sig);
      return {
        price: CURVE_C0 * s + CURVE_C1 * gaussInt(s),
        vega: CURVE_C0 + CURVE_C1 * gaussPdf(s)
      };
    }

    // Precompute exact Bisection caliper steps on [1%, 100%]
    var BISECT_STEPS = [];
    (function buildBisect() {
      var a = 0.01;
      var b = 1.00;
      for (var k = 0; k < 4; k++) {
        var m = 0.5 * (a + b);
        var pm = curvePutVega(m).price;
        var high = pm > P_CALM;
        BISECT_STEPS.push({
          a: a,
          b: b,
          m: m,
          pm: pm,
          high: high,
          nextA: high ? a : m,
          nextB: high ? m : b
        });
        if (high) b = m; else a = m;
      }
    })();

    // Precompute exact Newton-Raphson tangent trajectory on curvePutVega(sigma) = P_CALM
    // Starting ON the curve at sigma_0 = 62.00% (P = 0.2991, Vega = 0.779):
    // Step 1: 62.00% -> 33.71% (tangent peels dramatically below purple curve to hit P_mkt = 0.0790)
    // Step 2: 33.71% -> 20.40% -> locks onto sigma_IV = 20.00% (unmistakable 2-step quadratic convergence!)
    var NEWTON_STEPS = [];
    (function buildNewton() {
      var sig = 0.62;
      for (var k = 0; k < 2; k++) {
        var res = curvePutVega(sig);
        var nextSig = sig - (res.price - P_CALM) / res.vega;
        var nextRes = curvePutVega(nextSig);
        NEWTON_STEPS.push({
          sig: sig,
          p: res.price,
          vega: res.vega,
          nextSig: nextSig,
          nextP: nextRes.price
        });
        sig = nextSig;
      }
    })();

    // Pre-sample monotonic curved P_BS(sigma) across sigma in [0.003, 1.00]
    var CURVE_N = 120;
    var CURVE_PTS = [];
    for (var ci = 0; ci <= CURVE_N; ci++) {
      var sv = lerp(0.003, 1.00, ci / CURVE_N);
      CURVE_PTS.push({ s: sv, p: curvePutVega(sv).price });
    }

    // Build realistic 28-bar GBM TV K-line series once + compute exact price envelope
    var MINI_SERIES = buildMiniCrashSeries();
    var miniMinP = Infinity;
    var miniMaxP = -Infinity;
    for (var mi = 0; mi < MINI_SERIES.length; mi++) {
      if (MINI_SERIES[mi].l < miniMinP) miniMinP = MINI_SERIES[mi].l;
      if (MINI_SERIES[mi].h > miniMaxP) miniMaxP = MINI_SERIES[mi].h;
    }
    var miniPad = (miniMaxP - miniMinP) * 0.10 || 0.04;
    miniMinP -= miniPad;
    miniMaxP += miniPad;

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.340,
        text: '正向定价由参数 $(S,K,\\tau,r_f,\\sigma)$ 计算期权理论价 $P_{\\text{BS}}$；反解隐含波动率则由市场报价 $P_{\\text{mkt}}$ 反推 $\\sigma_{\\text{IV}}$，因 $\\text{Vega}>0$ 保证解唯一存在。'
      },
      {
        p0: 0.340, p1: 0.680,
        text: '给定平静日市场报价 $P_{\\text{mkt}}=0.0790$，二分夹逼与牛顿切线法沿着严格单调递增曲线只需两步即可收敛到常态隐含波动率 $20.00\\%$。'
      },
      {
        p0: 0.680, p1: 1.010,
        text: '当突发暴跌引发恐慌时，期权市场报价跃升至 $0.1665$，反演出的隐含波动率随之飙升 $+21.25\\%$ 至 $41.25\\%$，精准刻画市场恐慌程度。'
      }
    ];

    var state = root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, W, H, t, p, stage) {
        // Dark slate background
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, W, H);

        if (stage && typeof stage.setSubtitle === 'function') {
          var subText = SUBTITLES[SUBTITLES.length - 1].text;
          for (var sIdx = 0; sIdx < SUBTITLES.length; sIdx++) {
            if (p >= SUBTITLES[sIdx].p0 && p < SUBTITLES[sIdx].p1) {
              subText = SUBTITLES[sIdx].text;
              break;
            }
          }
          stage.setSubtitle(subText);
        }

        var sc = Math.min(W / WORLD_W, H / WORLD_H);
        var ox = (W - WORLD_W * sc) * 0.5;
        var oy = (H - WORLD_H * sc) * 0.5;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);
        W = WORLD_W;
        H = WORLD_H;

        // =====================================================================
        // ACT 0 (p = 0.00..0.34): Crisp Forward vs Inverse Concept Definition
        // ZERO PPT boxes, ZERO top title bar, strict alpha = 0 at p >= 0.34
        // =====================================================================
        if (p < 0.34) {
          var p0 = p / 0.34;
          var act0Exit = 1 - easeOutCubic(seg(p0, 0.88, 1.00));
          if (act0Exit <= 0.005) {
            ctx.restore();
            return;
          }

          var boxW = Math.min(640, Math.max(300, W - 44));
          var xL = Math.max(22, (W - boxW) * 0.5);
          var xR = xL + boxW;

          ctx.save();
          ctx.globalAlpha = act0Exit;

          // --- Row 1: Forward BS Pricing (visible from p = 0.00, settles by 0.055) ---
          var r1In = lerp(0.65, 1.0, easeOutCubic(seg(p, 0.00, 0.03)));
          var r1Arr = lerp(0.35, 1.0, easeOutCubic(seg(p, 0.00, 0.04)));
          var y1 = 104;
          if (r1In > 0.01) {
            var a1 = act0Exit * r1In;
            drawTag(ctx, '正向定价', xL, y1 - 28, {
              size: 11, color: C.put, align: 'left', alpha: r1In
            });
            drawMathSafe(ctx, '(S,\\;K,\\;\\tau,\\;r_f,\\;\\sigma)', xL, y1, {
              size: 14.5, color: C.text, align: 'left', baseline: 'middle', alpha: r1In
            });

            var arr1Start = xL + 178;
            var arr1End = xL + 318;
            var arr1Cur = lerp(arr1Start, arr1End, r1Arr);
            ctx.save();
            ctx.globalAlpha = a1;
            ctx.strokeStyle = C.put;
            ctx.lineWidth = 2.0;
            ctx.shadowColor = 'rgba(192,132,252,0.55)';
            ctx.shadowBlur = 7;
            ctx.beginPath();
            ctx.moveTo(arr1Start, y1);
            ctx.lineTo(arr1Cur, y1);
            ctx.stroke();
            ctx.restore();
            if (arr1Cur - arr1Start > 10) {
              drawArrowHead(ctx, arr1Start, y1, arr1Cur, y1, 7.5, C.put, r1In);
            }
            drawTag(ctx, 'BS 公式', (arr1Start + arr1End) * 0.5, y1 - 15, {
              size: 11, color: C.put, align: 'center', alpha: r1Arr
            });

            var res1A = easeOutCubic(seg(p, 0.02, 0.055));
            if (res1A > 0.01) {
              drawMathSafe(ctx, 'P_{\\text{BS}}', xL + 334, y1, {
                size: 15.5, color: C.put, align: 'left', baseline: 'middle', weight: 'bold', alpha: res1A
              });
              drawTag(ctx, '已知波动率求理论价', xL + 388, y1, {
                size: 12, color: C.title, align: 'left', weight: 'normal', alpha: res1A
              });
            }
          }

          // Subtle horizontal hairline divider 1
          var div1A = easeOutCubic(seg(p, 0.035, 0.065));
          if (div1A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act0Exit * div1A * 0.16;
            ctx.strokeStyle = C.text;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(xL, 162);
            ctx.lineTo(xR, 162);
            ctx.stroke();
            ctx.restore();
          }

          // --- Row 2: Inverse IV Problem (p = 0.04..0.10) ---
          var r2In = easeOutCubic(seg(p, 0.04, 0.075));
          var r2Arr = easeOutCubic(seg(p, 0.05, 0.09));
          var y2 = 222;
          if (r2In > 0.01) {
            var a2 = act0Exit * r2In;
            drawTag(ctx, '反解隐含波动率', xL, y2 - 28, {
              size: 11, color: C.spot, align: 'left', alpha: r2In
            });
            drawMathSafe(ctx, '(S,\\;K,\\;\\tau,\\;r_f,\\;P_{\\text{mkt}})', xL, y2, {
              size: 14.5, color: C.text, align: 'left', baseline: 'middle', alpha: r2In
            });

            var arr2Start = xL + 206;
            var arr2End = xL + 318;
            var arr2Cur = lerp(arr2Start, arr2End, r2Arr);
            ctx.save();
            ctx.globalAlpha = a2;
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 2.0;
            ctx.shadowColor = 'rgba(247,183,49,0.55)';
            ctx.shadowBlur = 7;
            ctx.beginPath();
            ctx.moveTo(arr2Start, y2);
            ctx.lineTo(arr2Cur, y2);
            ctx.stroke();
            ctx.restore();
            if (arr2Cur - arr2Start > 10) {
              drawArrowHead(ctx, arr2Start, y2, arr2Cur, y2, 7.5, C.spot, r2In);
            }
            drawTag(ctx, '单调反解', (arr2Start + arr2End) * 0.5, y2 - 15, {
              size: 11, color: C.spot, align: 'center', alpha: r2Arr
            });

            var res2A = easeOutCubic(seg(p, 0.065, 0.10));
            if (res2A > 0.01) {
              drawMathSafe(ctx, '\\sigma_{\\text{IV}}', xL + 334, y2, {
                size: 15.5, color: C.spot, align: 'left', baseline: 'middle', weight: 'bold', alpha: res2A
              });
              drawTag(ctx, '由市场价反推隐含波动率', xL + 388, y2, {
                size: 12, color: C.title, align: 'left', weight: 'normal', alpha: res2A
              });
            }
          }

          // Subtle horizontal hairline divider 2
          var div2A = easeOutCubic(seg(p, 0.075, 0.105));
          if (div2A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act0Exit * div2A * 0.16;
            ctx.strokeStyle = C.text;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(xL, 280);
            ctx.lineTo(xR, 280);
            ctx.stroke();
            ctx.restore();
          }

          // --- Row 3: Monotonicity Guarantee + Mini Rising Curve (reaches alpha >= 0.98 by p = 0.11, 1.0 by 0.12) ---
          var r3In = easeOutCubic(seg(p, 0.08, 0.12));
          var y3 = 342;
          if (r3In > 0.01) {
            // Tiny open-axis rising curve glyph (no card/box!)
            var gX0 = xL + 4;
            var gW = 74;
            var gBot = y3 + 22;
            var gTop = y3 - 26;
            ctx.save();
            ctx.globalAlpha = act0Exit * r3In;
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(gX0, gTop);
            ctx.lineTo(gX0, gBot);
            ctx.lineTo(gX0 + gW, gBot);
            ctx.stroke();

            // Monotonic rising curve inside mini axes
            ctx.strokeStyle = C.put;
            ctx.lineWidth = 2.2;
            ctx.shadowColor = 'rgba(192,132,252,0.50)';
            ctx.shadowBlur = 6;
            ctx.beginPath();
            var gSteps = 24;
            var gLim = Math.max(2, Math.floor(gSteps * r3In));
            for (var gi = 0; gi <= gLim; gi++) {
              var u = gi / gSteps;
              var gxM = gX0 + u * gW;
              var gyM = gBot - (0.06 + 0.88 * Math.pow(u, 0.92)) * (gBot - gTop);
              if (gi === 0) ctx.moveTo(gxM, gyM); else ctx.lineTo(gxM, gyM);
            }
            ctx.stroke();

            // Upward slope arrow accent at midpoint
            ctx.shadowBlur = 0;
            ctx.strokeStyle = C.fut;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(gX0 + gW * 0.34, gBot - (gBot - gTop) * 0.36);
            ctx.lineTo(gX0 + gW * 0.68, gBot - (gBot - gTop) * 0.68);
            ctx.stroke();
            ctx.restore();

            drawMathSafe(ctx, '\\mathcal{V} = \\frac{\\partial P_{\\text{BS}}}{\\partial \\sigma} > 0', xL + 104, y3, {
              size: 14.5, color: C.fut, align: 'left', baseline: 'middle', weight: 'bold', alpha: r3In
            });
            drawTag(ctx, '严格单调递增', xL + 278, y3, {
              size: 12.5, color: C.text, align: 'left', alpha: r3In
            });
            drawMathSafe(ctx, '\\Rightarrow', xL + 366, y3, {
              size: 13.5, color: C.muted, align: 'left', baseline: 'middle', alpha: r3In
            });
            drawTag(ctx, '解唯一存在 ✓', xL + 392, y3, {
              size: 12.5, color: C.down, align: 'left', weight: 'bold', alpha: r3In
            });
          }

          ctx.restore();
          ctx.restore();
          return;
        }

        // =====================================================================
        // MAIN ANIMATION (remapped cleanly to p = 0.34..1.00 -> pm = 0.00..1.00)
        // =====================================================================
        var pm = seg(p, 0.34, 1.00);
        var mainIn = easeOutCubic(seg(p, 0.34, 0.37));

        ctx.save();
        ctx.globalAlpha = mainIn;

        // Fixed zoom = 1.0 coordinate frame: full axes ALWAYS visible inside [14, W-14] x [14, H-14]
        var pL = 62;
        var pR = 34;
        var pT = 38;
        var pB = 50;
        var pw = Math.max(240, W - pL - pR);
        var ph = Math.max(200, H - pT - pB);
        var xRight = pL + pw;
        var yBot = pT + ph;

        var SIG_MAX = 1.00;
        var P_MAX = 0.52;

        function mapX(sig) {
          return pL + (sig / SIG_MAX) * pw;
        }
        function mapY(pv) {
          return yBot - (pv / P_MAX) * ph;
        }

        // ---------------------------------------------------------------------
        // 1. Axes, Ticks & Subtle Grid (ALWAYS visible at t = 0, zoom = 1.0)
        // ---------------------------------------------------------------------
        var yTicks = [0.00, 0.10, 0.20, 0.30, 0.40, 0.50];
        var xTicks = [0.00, 0.20, 0.40, 0.60, 0.80, 1.00];

        ctx.save();
        for (var yi = 0; yi < yTicks.length; yi++) {
          var yv = yTicks[yi];
          var gy = mapY(yv);
          ctx.strokeStyle = yi === 0 ? C.axis : C.grid;
          ctx.lineWidth = yi === 0 ? 1.2 : 1;
          ctx.beginPath();
          ctx.moveTo(pL, gy);
          ctx.lineTo(xRight, gy);
          ctx.stroke();
          drawTag(ctx, yv.toFixed(2), pL - 8, gy, {
            size: 10, color: C.muted, align: 'right', mono: true, weight: 'normal'
          });
        }

        for (var xi = 0; xi < xTicks.length; xi++) {
          var xv = xTicks[xi];
          var gx = mapX(xv);
          if (xi > 0) {
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(gx, pT);
            ctx.lineTo(gx, yBot);
            ctx.stroke();
          }
          // X tick mark
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(gx, yBot);
          ctx.lineTo(gx, yBot + 4);
          ctx.stroke();

          drawTag(ctx, Math.round(xv * 100) + '%', gx, yBot + 15, {
            size: 10, color: C.muted, align: 'center', mono: true, weight: 'normal'
          });
        }

        // Crisp open L-axes
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(pL, pT);
        ctx.lineTo(pL, yBot);
        ctx.lineTo(xRight, yBot);
        ctx.stroke();
        ctx.restore();

        // Axis labels (minimal micro-tags + drawMath, strictly inside [14, W-14] x [14, H-14])
        drawMathSafe(ctx, 'P_{\\text{BS}}(\\sigma)', pL + 4, pT - 13, {
          size: 12, color: C.put, align: 'left', weight: 'bold'
        });
        drawTag(ctx, '价格', pL + 56, pT - 13, {
          size: 10.5, color: C.title, align: 'left', weight: 'normal'
        });
        drawMathSafe(ctx, '\\sigma', xRight + 8, yBot + 1, {
          size: 12, color: C.text, align: 'left', weight: 'bold'
        });
        drawTag(ctx, '波动率', pL + pw * 0.5, H - 22, {
          size: 10.5, color: C.muted, align: 'center', weight: 'normal'
        });

        // ---------------------------------------------------------------------
        // 2. Subtle Mini TV K-Line Strip in Upper-Left Open Space
        //    Connected visually via live signal conduit to Y-axis P_mkt target bar
        // ---------------------------------------------------------------------
        var kX = pL + Math.min(24, pw * 0.038);
        var kY = pT + 14;
        var kW = Math.min(204, pw * 0.33);
        var kH = 68;

        var panicBeat = seg(pm, 0.56, 0.78);
        var panicEase = easeInOutCubic(panicBeat);
        var crashReveal = seg(pm, 0.54, 0.72);
        var crashBars = TOTAL_MINI_BARS - CALM_MINI_BARS;
        var visCount = CALM_MINI_BARS + Math.round(crashReveal * crashBars);
        var activeCandles = MINI_SERIES.slice(0, visCount);

        var beamShoot = easeOutCubic(seg(pm, 0.12, 0.21));
        var curTargetP = lerp(P_CALM, P_PANIC, panicEase);
        var curTargetSig = lerp(SIG_CALM, SIG_PANIC, panicEase);
        var beamY = mapY(curTargetP);
        var beamColor = panicBeat > 0.05 ? C.up : C.spot;
        var beamGlow = panicBeat > 0.05 ? 'rgba(239,83,80,0.65)' : 'rgba(247,183,49,0.62)';

        // Subtle ambient glass wash + live status left accent bar (replaces awkward bare grey underline)
        ctx.save();
        ctx.fillStyle = panicBeat > 0.05 ? 'rgba(239,83,80,0.065)' : 'rgba(15,23,42,0.58)';
        ctx.fillRect(kX - 4, kY - 14, kW + 8, kH + 18);
        ctx.fillStyle = panicBeat > 0.05 ? C.up : C.spot;
        ctx.globalAlpha = panicBeat > 0.05 ? 0.88 : 0.62;
        ctx.fillRect(kX - 4, kY - 14, 2.5, kH + 18);
        ctx.restore();

        // Micro-label above K-line strip (0-4 chars)
        drawTag(ctx, '510050', kX + 3, kY - 5, {
          size: 9.5, color: C.title, align: 'left', mono: true
        });
        if (panicBeat > 0.08) {
          drawTag(ctx, '恐慌暴跌', kX + kW - 2, kY - 5, {
            size: 10, color: C.up, align: 'right', alpha: easeOutCubic(seg(pm, 0.72, 0.78))
          });
        } else {
          drawTag(ctx, '盘面平稳', kX + kW - 2, kY - 5, {
            size: 10, color: C.spot, align: 'right', weight: '600', alpha: 0.82
          });
        }

        var candleDrawW = kW * (visCount / TOTAL_MINI_BARS);
        drawMiniCandlesSafe(ctx, activeCandles, kX, kY, candleDrawW, kH, {
          minPrice: miniMinP,
          maxPrice: miniMaxP,
          gridLines: 0,
          upColor: C.up,
          downColor: C.down,
          highlightIdx: visCount > PLUNGE_BAR_IDX ? [PLUNGE_BAR_IDX] : null,
          highlightColor: 'rgba(239,83,80,0.18)',
          crashBracket: visCount > PLUNGE_BAR_IDX ? {
            startIdx: CALM_MINI_BARS,
            endIdx: visCount - 1,
            color: C.up,
            label: ''
          } : null
        });

        // Continuous live signal conduit connecting 510050 mini-pane -> Y-axis P_mkt target bar
        if (beamShoot > 0.05 && panicBeat <= 0.04) {
          var condA = easeOutCubic(seg(pm, 0.13, 0.22));
          var tapX = kX - 3;
          var tapY = kY + kH * 0.72;
          var midCtrlX = pL + 6;
          var midCtrlY = lerp(tapY, beamY, 0.52);

          ctx.save();
          ctx.globalAlpha = condA * 0.55;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(tapX, tapY);
          ctx.quadraticCurveTo(midCtrlX, midCtrlY, pL + 2, beamY - 4);
          ctx.stroke();
          ctx.restore();

          // Small glowing signal node at pane exit + tiny arrow into Y-axis emitter
          ctx.save();
          ctx.globalAlpha = condA * 0.85;
          ctx.fillStyle = C.spot;
          ctx.beginPath();
          ctx.arc(tapX, tapY, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          drawArrowHead(ctx, midCtrlX, midCtrlY, pL + 2, beamY - 3, 5.5, C.spot, condA * 0.75);
        }

        // ---------------------------------------------------------------------
        // 3. Monotonic BS Curve P_BS(sigma) — Draws smoothly in Beat 1, persists
        // ---------------------------------------------------------------------
        var curveProg = pm < 0.02 ? lerp(0.18, 0.30, pm / 0.02) : lerp(0.30, 1.0, easeOutCubic(seg(pm, 0.02, 0.16)));
        var maxIdx = Math.max(2, Math.floor(CURVE_N * curveProg));

        // Subtle purple under-curve ambient gradient fill (adds depth & eliminates empty-grid feel)
        ctx.save();
        var underGrad = ctx.createLinearGradient(0, pT + 10, 0, yBot);
        underGrad.addColorStop(0, 'rgba(192,132,252,0.13)');
        underGrad.addColorStop(0.65, 'rgba(192,132,252,0.04)');
        underGrad.addColorStop(1, 'rgba(192,132,252,0.0)');
        ctx.fillStyle = underGrad;
        ctx.beginPath();
        ctx.moveTo(mapX(CURVE_PTS[0].s), yBot);
        for (var fi = 0; fi <= maxIdx; fi++) {
          ctx.lineTo(mapX(CURVE_PTS[fi].s), mapY(CURVE_PTS[fi].p));
        }
        ctx.lineTo(mapX(CURVE_PTS[maxIdx].s), yBot);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 2.7;
        ctx.shadowColor = 'rgba(192,132,252,0.55)';
        ctx.shadowBlur = 9;
        ctx.beginPath();
        for (var i = 0; i <= maxIdx; i++) {
          var cx = mapX(CURVE_PTS[i].s);
          var cy = mapY(CURVE_PTS[i].p);
          if (i === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        }
        ctx.stroke();
        ctx.restore();

        // Curve head glow during drawing
        if (curveProg < 0.995) {
          var headPt = CURVE_PTS[maxIdx];
          ctx.save();
          ctx.fillStyle = C.ivory;
          ctx.shadowColor = C.put;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(mapX(headPt.s), mapY(headPt.p), 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Strict monotonicity micro-math near top-right of curve
        var monoAlpha = easeOutCubic(seg(pm, 0.10, 0.20));
        if (monoAlpha > 0.01) {
          var mxPos = mapX(0.76);
          var myPos = mapY(curvePutVega(0.76).price) - 24;
          drawMathSafe(ctx, '\\mathcal{V}_P = \\frac{\\partial P}{\\partial \\sigma} > 0', mxPos, myPos, {
            size: 11.5, color: C.put, align: 'center', alpha: monoAlpha
          });
        }

        // Brief forward pricing arrow pulse (sigma -> P) in early Beat 1
        if (pm >= 0.05 && pm < 0.22) {
          var fwdA = seg(pm, 0.05, 0.11) * (1 - seg(pm, 0.16, 0.22));
          if (fwdA > 0.02) {
            var sFwd = 0.55;
            var pFwd = curvePutVega(sFwd).price;
            var fx = mapX(sFwd);
            var fy = mapY(pFwd);
            ctx.save();
            ctx.globalAlpha = fwdA * 0.72;
            ctx.strokeStyle = C.put;
            ctx.lineWidth = 1.3;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(fx, yBot);
            ctx.lineTo(fx, fy);
            ctx.lineTo(pL, fy);
            ctx.stroke();
            ctx.restore();
            drawArrowHead(ctx, fx, fy + 16, fx, fy, 6, C.put, fwdA * 0.85);
            drawTag(ctx, '正向定价', fx + 32, (yBot + fy) * 0.5, {
              size: 10, color: C.put, alpha: fwdA * 0.9
            });
          }
        }

        // ---------------------------------------------------------------------
        // 4. Glowing Target Price Beam P_mkt Shooting Horizontally from Y-Axis
        // ---------------------------------------------------------------------

        // Keep faint calm reference beam during panic beat so viewer sees the upward jump!
        if (panicBeat > 0.02) {
          var calmY = mapY(P_CALM);
          var calmX = mapX(SIG_CALM);
          ctx.save();
          ctx.globalAlpha = 0.35;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(pL, calmY);
          ctx.lineTo(calmX, calmY);
          ctx.lineTo(calmX, yBot);
          ctx.stroke();
          ctx.restore();

          // Calm anchor dot retained
          ctx.save();
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = C.spot;
          ctx.beginPath();
          ctx.arc(calmX, calmY, 4.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Calm anchor label tucked cleanly above-left of calm curve intersection (never collides with X-axis 20% tick)
          drawHalo(ctx, calmX - 56, calmY - 22, 48, 16);
          drawMathSafe(ctx, '20.00\\%', calmX - 10, calmY - 13, {
            size: 10.5, color: C.spot, align: 'right', alpha: 0.88
          });
        }

        if (beamShoot > 0.01) {
          var beamEndX = lerp(pL, xRight, beamShoot);
          // Outer soft glow beam
          ctx.save();
          ctx.strokeStyle = beamColor;
          ctx.lineWidth = 4.5;
          ctx.globalAlpha = 0.20;
          ctx.beginPath();
          ctx.moveTo(pL, beamY);
          ctx.lineTo(beamEndX, beamY);
          ctx.stroke();

          // Core laser beam
          ctx.globalAlpha = 0.92;
          ctx.lineWidth = 1.7;
          ctx.shadowColor = beamGlow;
          ctx.shadowBlur = 9;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(pL, beamY);
          ctx.lineTo(beamEndX, beamY);
          ctx.stroke();
          ctx.restore();

          // Glowing Y-axis P_mkt bar highlight (0 -> curTargetP) visually receiving the 510050 signal
          ctx.save();
          ctx.strokeStyle = beamColor;
          ctx.lineWidth = 3.2;
          ctx.globalAlpha = 0.78;
          ctx.shadowColor = beamGlow;
          ctx.shadowBlur = 7;
          ctx.beginPath();
          ctx.moveTo(pL, yBot);
          ctx.lineTo(pL, beamY);
          ctx.stroke();
          ctx.restore();

          // Y-axis emitter dot
          ctx.save();
          ctx.fillStyle = beamColor;
          ctx.shadowColor = beamGlow;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(pL, beamY, 4.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = C.ivory;
          ctx.beginPath();
          ctx.arc(pL, beamY, 1.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Beam head arrowhead while shooting
          if (beamShoot < 0.96) {
            drawArrowHead(ctx, pL, beamY, beamEndX, beamY, 7, beamColor, 0.95);
          }

          // P_mkt label cleanly on the right-hand side or above left start
          var pLabelStr = 'P_{\\text{mkt}} = ' + curTargetP.toFixed(4);
          var lblX = xRight - 6;
          var lblY = beamY - 12;
          drawHalo(ctx, lblX - 102, lblY - 9, 104, 17);
          drawMathSafe(ctx, pLabelStr, lblX, lblY, {
            size: 11.5, color: beamColor, align: 'right', weight: 'bold'
          });
        }

        // ---------------------------------------------------------------------
        // 5. Beat 2 (pm = 0.22 -> 0.49): Physical Bisection Caliper [a, b]
        //    Fades out cleanly BEFORE Newton-Raphson begins at pm = 0.50
        // ---------------------------------------------------------------------
        var bisectFadeIn = easeOutCubic(seg(pm, 0.18, 0.22));
        var bisectFadeOut = pm >= 0.34 ? (1 - easeOutCubic(seg(pm, 0.34, 0.38))) : 1.0;
        var bisectAlpha = bisectFadeIn * bisectFadeOut;

        if (bisectAlpha > 0.01 && pm >= 0.18 && pm < 0.38) {
          var bProg = seg(pm, 0.19, 0.34);
          var totalSteps = BISECT_STEPS.length; // 4 crisp pinches
          var stepF = bProg * totalSteps;
          var sIdx = Math.min(totalSteps - 1, Math.floor(stepF));
          var localF = clamp01(stepF - sIdx);
          var st = BISECT_STEPS[sIdx];

          // Smooth jaw pinch during second half of each step
          var pinchT = easeInOutCubic(seg(localF, 0.48, 0.95));
          var curA = lerp(st.a, st.nextA, pinchT);
          var curB = lerp(st.b, st.nextB, pinchT);
          var xA = mapX(curA);
          var xB = mapX(curB);
          var xM = mapX(st.m);
          var yM = mapY(st.pm);
          var calTop = pT + 96; // cleanly below mini K-line strip
          var calBot = yBot;

          ctx.save();
          ctx.globalAlpha = bisectAlpha;

          // Translucent search corridor between caliper jaws [a, b]
          var calW = Math.max(1, xB - xA);
          var calH = calBot - calTop;
          if (calW > 0.5 && calH > 0.5) {
            ctx.fillStyle = 'rgba(248,250,252,0.045)';
            ctx.fillRect(xA, calTop, calW, calH);
          }

          // Top horizontal caliper slide rail connecting jaws
          var railY = calTop + 12;
          ctx.strokeStyle = 'rgba(248,250,252,0.38)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(xA, railY);
          ctx.lineTo(xB, railY);
          ctx.stroke();

          // Left jaw 'a' (physical caliper hook)
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(xA + 7, railY - 5);
          ctx.lineTo(xA, railY - 5);
          ctx.lineTo(xA, calBot);
          ctx.lineTo(xA + 7, calBot);
          ctx.stroke();

          // Right jaw 'b' (physical caliper hook)
          ctx.beginPath();
          ctx.moveTo(xB - 7, railY - 5);
          ctx.lineTo(xB, railY - 5);
          ctx.lineTo(xB, calBot);
          ctx.lineTo(xB - 7, calBot);
          ctx.stroke();

          // Jaw micro-labels 'a' and 'b' tucked cleanly above each jaw inside plot bounds
          drawMathSafe(ctx, 'a', xA + 4, railY - 13, { size: 11, color: C.ivory, align: 'left', alpha: bisectAlpha });
          drawMathSafe(ctx, 'b', xB - 4, railY - 13, { size: 11, color: C.ivory, align: 'right', alpha: bisectAlpha });

          // Active midpoint test probe (visible during active bisection beat)
          if (pm < 0.51) {
            var probeA = easeOutCubic(seg(localF, 0.04, 0.25)) * (1 - seg(localF, 0.82, 0.98));
            if (probeA > 0.02) {
              var mCol = st.high ? C.up : C.down;
              ctx.save();
              ctx.globalAlpha = bisectAlpha * probeA;
              ctx.strokeStyle = mCol;
              ctx.lineWidth = 1.3;
              ctx.setLineDash([3, 3]);
              ctx.beginPath();
              ctx.moveTo(xM, yBot);
              ctx.lineTo(xM, yM + 5);
              ctx.stroke();

              // Comparison bracket between P(m) and target beam P_mkt
              ctx.setLineDash([]);
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(xM, st.high ? yM + 5 : yM - 5);
              ctx.lineTo(xM, mapY(P_CALM));
              ctx.stroke();

              ctx.fillStyle = mCol;
              ctx.beginPath();
              ctx.arc(xM, yM, 4.5, 0, Math.PI * 2);
              ctx.fill();

              // Pinch direction arrow on rail
              if (st.high) {
                drawArrowHead(ctx, xB, railY, xM + 8, railY, 6, mCol, probeA);
              } else {
                drawArrowHead(ctx, xA, railY, xM - 8, railY, 6, mCol, probeA);
              }

              drawHalo(ctx, xM + 7, yM - 20, 42, 16);
              drawTag(ctx, (st.m * 100).toFixed(1) + '%', xM + 10, yM - 12, {
                size: 10.5, color: mCol, align: 'left', mono: true
              });
              ctx.restore();
            }

            // Micro-tag cleanly above rail & jaw labels: "二分夹逼" (4 chars)
            drawHalo(ctx, (xA + xB) * 0.5 - 28, railY - 34, 56, 15);
            drawTag(ctx, '二分夹逼', (xA + xB) * 0.5, railY - 26, {
              size: 10.5, color: C.ivory, alpha: bisectAlpha
            });
          }

          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // 6. Beat 3 (pm = 0.50 -> 0.76): True Newton-Raphson Tangent Rays
        //    Starts ON the convex curve at (sigma_0 = 62%, P = 0.2991), peels
        //    visibly away from P_BS(sigma) to hit P_mkt = 0.0790 at sigma_1 = 33.7%,
        //    climbs vertically onto curve, then Step 2 tangent locks 20.00%!
        // ---------------------------------------------------------------------
        var newtonFadeOut = pm >= 0.54 ? (1 - easeOutCubic(seg(pm, 0.54, 0.58))) : 1.0;
        if (pm >= 0.35 && newtonFadeOut > 0.01) {
          var nProg = seg(pm, 0.36, 0.50);
          var beamCalmY = mapY(P_CALM);

          ctx.save();
          ctx.globalAlpha = newtonFadeOut;

          // Clean Newton update formula in lower-right open space (zero curve overlap)
          var eqAlpha = easeOutCubic(seg(pm, 0.36, 0.40)) * newtonFadeOut;
          drawMathSafe(ctx, '\\sigma_{k+1} = \\sigma_k - \\frac{P(\\sigma_k) - P_{\\text{mkt}}}{\\mathcal{V}_P(\\sigma_k)}', xRight - 6, yBot - 22, {
            size: 12, color: C.fut, align: 'right', alpha: eqAlpha
          });

          // Step 0: (62.0%, 0.2991) -> tangent hits P_mkt at (33.7%, 0.0790) -> vertical climb to curve (33.7%, 0.1338)
          // Step 1: (33.7%, 0.1338) -> 2nd tangent hits P_mkt at (20.4%, 0.0790) -> locks onto 20.00%
          var ns0 = NEWTON_STEPS[0];
          var ns1 = NEWTON_STEPS[1];
          var x0 = mapX(ns0.sig);
          var y0 = mapY(ns0.p);
          var x1 = mapX(ns0.nextSig);
          var y1Curve = mapY(ns0.nextP);
          var x2 = mapX(ns1.nextSig);

          var tRay0 = easeOutCubic(seg(nProg, 0.00, 0.34));
          var tClimb1 = easeOutCubic(seg(nProg, 0.34, 0.52));
          var tRay1 = easeOutCubic(seg(nProg, 0.52, 0.82));
          var tLock2 = easeOutCubic(seg(nProg, 0.82, 1.00));
          var s0Done = nProg >= 0.52;
          var ray0Alpha = s0Done ? 0.78 : 1.0;

          var rx0 = lerp(x0, x1, tRay0);
          var ry0 = lerp(y0, beamCalmY, tRay0);

          // Shaded translucent Newton tangent right-triangle: (x0, y0) -> (x0, beamCalmY) -> (rx0, ry0)
          // Makes the tangent separation from the curved purple P_BS(sigma) unmistakable!
          if (tRay0 > 0.08) {
            ctx.save();
            ctx.globalAlpha = newtonFadeOut * (s0Done ? 0.11 : 0.16) * tRay0;
            ctx.fillStyle = C.fut;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x0, beamCalmY);
            ctx.lineTo(rx0, ry0);
            ctx.closePath();
            ctx.fill();

            // Crisp right-angle corner marker at (x0, beamCalmY)
            ctx.globalAlpha = newtonFadeOut * (s0Done ? 0.45 : 0.72) * tRay0;
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(x0 - 8, beamCalmY);
            ctx.lineTo(x0 - 8, beamCalmY - 8);
            ctx.lineTo(x0, beamCalmY - 8);
            ctx.stroke();
            ctx.restore();
          }

          // Vertical dashed reference from X-axis up to target beam at sigma_0 = 62%
          ctx.save();
          ctx.globalAlpha = newtonFadeOut * 0.45;
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(x0, yBot);
          ctx.lineTo(x0, beamCalmY);
          ctx.stroke();

          // Solid-dashed residual leg Delta P between (x0, y0) on curve and (x0, beamCalmY) on target beam
          ctx.globalAlpha = newtonFadeOut * (s0Done ? 0.58 : 0.90);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.7;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0, beamCalmY);
          ctx.stroke();
          ctx.restore();

          // Residual micro-math Delta P right of vertical leg
          drawMathSafe(ctx, '\\Delta P', x0 + 8, (y0 + beamCalmY) * 0.5, {
            size: 11, color: C.spot, align: 'left', weight: 'bold', alpha: newtonFadeOut * (s0Done ? 0.65 : 0.95)
          });

          // Starting anchor sigma_0 = 62% on X-axis + high-contrast bright label above-left of curve contact dot
          ctx.save();
          ctx.globalAlpha = newtonFadeOut;
          ctx.fillStyle = '#7dd3fc';
          ctx.beginPath();
          ctx.arc(x0, yBot, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          drawHalo(ctx, x0 - 78, y0 - 28, 70, 20);
          drawMathSafe(ctx, '\\sigma_0 = 62\\%', x0 - 12, y0 - 18, {
            size: 12, color: '#f0f9ff', align: 'right', weight: 'bold', alpha: newtonFadeOut
          });

          // True tangent line extension (+36px up-right beyond (x0, y0) along exact slope V_P)
          var tanDx = x0 - x1;
          var tanDy = y0 - beamCalmY;
          var tanLen = Math.max(1, Math.sqrt(tanDx * tanDx + tanDy * tanDy));
          var ux = tanDx / tanLen;
          var uy = tanDy / tanLen;
          var extLen = 36;
          var extX = x0 + ux * extLen;
          var extY = y0 + uy * extLen;

          ctx.save();
          ctx.globalAlpha = newtonFadeOut * ray0Alpha * 0.62;
          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(extX, extY);
          ctx.lineTo(x0, y0);
          ctx.stroke();
          ctx.restore();

          // Main glowing cyan Newton Step-1 tangent ray visibly peeling below P_BS(sigma) to (x1, beamCalmY)
          ctx.save();
          ctx.globalAlpha = newtonFadeOut * ray0Alpha;
          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 2.6;
          ctx.shadowColor = 'rgba(56,189,248,0.82)';
          ctx.shadowBlur = s0Done ? 6 : 11;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(rx0, ry0);
          ctx.stroke();
          ctx.restore();

          if (tRay0 > 0.12) {
            drawArrowHead(ctx, x0, y0, rx0, ry0, 8.5, C.fut, newtonFadeOut * ray0Alpha);
          }

          // Glowing tangent contact dot right ON the purple curve at (62%, 0.2991)
          ctx.save();
          ctx.globalAlpha = newtonFadeOut;
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.arc(x0, y0, 8.0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = C.fut;
          ctx.shadowColor = 'rgba(56,189,248,0.85)';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(x0, y0, 4.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = C.ivory;
          ctx.beginPath();
          ctx.arc(x0, y0, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Clean label "牛顿切线" positioned cleanly inside the open shaded right-triangle below-right of hypotenuse
          var tanLblX = lerp(x0, x1, 0.44) + 34;
          var tanLblY = lerp(y0, beamCalmY, 0.44) + 16;
          drawHalo(ctx, tanLblX - 30, tanLblY - 9, 60, 18);
          drawTag(ctx, '牛顿切线', tanLblX, tanLblY, {
            size: 11, color: '#7dd3fc', weight: 'bold', alpha: newtonFadeOut * (s0Done ? 0.82 : 1.0)
          });

          // Step-1 hit dot on target beam (x1, beamCalmY) + vertical climb UP onto curve at (x1, y1Curve)
          if (tRay0 > 0.92) {
            var hitA = easeOutCubic(seg(tRay0, 0.92, 1.0));
            ctx.save();
            ctx.globalAlpha = newtonFadeOut * hitA;
            ctx.fillStyle = C.fut;
            ctx.beginPath();
            ctx.arc(x1, beamCalmY, 3.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Crisp sigma_1 label tucked cleanly above-left of curve hit (zero overlap with sigma_IV or X-axis ticks)
            var s1Str = '\\sigma_1=' + (ns0.nextSig * 100).toFixed(1) + '\\%';
            drawHalo(ctx, x1 - 70, y1Curve - 24, 62, 16);
            drawMathSafe(ctx, s1Str, x1 - 10, y1Curve - 15, {
              size: 10.5, color: '#bae6fd', align: 'right', weight: 'bold', alpha: newtonFadeOut * hitA
            });
          }

          if (tClimb1 > 0.01) {
            var curClimbY = lerp(beamCalmY, y1Curve, tClimb1);
            ctx.save();
            ctx.globalAlpha = newtonFadeOut * 0.90;
            ctx.strokeStyle = C.fut;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(x1, beamCalmY);
            ctx.lineTo(x1, curClimbY);
            ctx.stroke();
            ctx.restore();

            if (tClimb1 > 0.75) {
              ctx.save();
              ctx.globalAlpha = newtonFadeOut;
              ctx.fillStyle = C.fut;
              ctx.shadowColor = 'rgba(56,189,248,0.75)';
              ctx.shadowBlur = 7;
              ctx.beginPath();
              ctx.arc(x1, y1Curve, 4.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }

          // Step 2 (tRay1): 2nd glowing tangent ray from (x1, y1Curve) shooting down-left to (x2, beamCalmY) -> snaps to 20.00%
          if (tRay1 > 0.01) {
            var xFinal = mapX(SIG_CALM);
            var targetX1 = lerp(x2, xFinal, tLock2);
            var rx1 = lerp(x1, targetX1, tRay1);
            var ry1 = lerp(y1Curve, beamCalmY, tRay1);

            ctx.save();
            ctx.globalAlpha = newtonFadeOut * 0.14 * tRay1;
            ctx.fillStyle = C.spot;
            ctx.beginPath();
            ctx.moveTo(x1, y1Curve);
            ctx.lineTo(x1, beamCalmY);
            ctx.lineTo(rx1, ry1);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.globalAlpha = newtonFadeOut;
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 2.4;
            ctx.shadowColor = 'rgba(247,183,49,0.75)';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.moveTo(x1, y1Curve);
            ctx.lineTo(rx1, ry1);
            ctx.stroke();
            ctx.restore();

            if (tRay1 > 0.15) {
              drawArrowHead(ctx, x1, y1Curve, rx1, ry1, 7.5, C.spot, newtonFadeOut);
            }
          }

          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // 7. Locked Solution Point & Vertical Drop to X-Axis (Beat 2 End + Beat 3 Panic Shift)
        // ---------------------------------------------------------------------
        var lockAlpha = easeOutCubic(seg(pm, 0.44, 0.52));
        if (lockAlpha > 0.01) {
          var solX = mapX(curTargetSig);
          var solY = mapY(curTargetP);
          var solCol = panicBeat > 0.05 ? C.up : C.spot;
          var solGlow = panicBeat > 0.05 ? 'rgba(239,83,80,0.68)' : 'rgba(247,183,49,0.68)';

          // Vertical drop ray from curve intersection directly onto X-axis
          ctx.save();
          ctx.globalAlpha = lockAlpha;
          ctx.strokeStyle = solCol;
          ctx.lineWidth = 2.0;
          ctx.shadowColor = solGlow;
          ctx.shadowBlur = 8;
          ctx.setLineDash([5, 3]);
          ctx.beginPath();
          ctx.moveTo(solX, solY);
          ctx.lineTo(solX, yBot);
          ctx.stroke();
          ctx.restore();

          drawArrowHead(ctx, solX, solY, solX, yBot, 7, solCol, lockAlpha);

          // Glowing concentric target lock ring at intersection (sigma_IV, P_mkt)
          var pulseR = 9 + Math.sin(t * 5.0) * 1.8;
          ctx.save();
          ctx.globalAlpha = lockAlpha * 0.35;
          ctx.strokeStyle = solCol;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(solX, solY, pulseR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.globalAlpha = lockAlpha;
          ctx.fillStyle = solCol;
          ctx.shadowColor = solGlow;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(solX, solY, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = C.ivory;
          ctx.beginPath();
          ctx.arc(solX, solY, 2.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Live sigma_IV readout anchored cleanly near intersection / X-axis
          var ivPct = (curTargetSig * 100).toFixed(2) + '\\%';
          var ivExpr = '\\sigma_{\\text{IV}} = ' + ivPct;
          var ivTagX = solX + 12;
          var ivTagY = solY + 20;
          drawHalo(ctx, ivTagX - 4, ivTagY - 10, 108, 20);
          drawMathSafe(ctx, ivExpr, ivTagX, ivTagY, {
            size: 12.5, color: solCol, align: 'left', weight: 'bold', alpha: lockAlpha
          });

          if (panicBeat <= 0.05) {
            drawTag(ctx, '2步收敛', solX + 12, solY + 38, {
              size: 10, color: C.fut, align: 'left', alpha: lockAlpha * 0.9
            });
          }
        }

        // ---------------------------------------------------------------------
        // 8. Beat 4 Physical Shock Linkage: Crash Candle -> Y-Axis P_mkt Spike -> Rightward IV Shoot
        // ---------------------------------------------------------------------
        if (panicBeat > 0.04) {
          var shockA = easeOutCubic(seg(pm, 0.56, 0.70));
          // Source point at bottom of the plunge candle in the 28-bar mini TV K-line strip
          var srcX = kX + ((PLUNGE_BAR_IDX + 0.5) / TOTAL_MINI_BARS) * kW;
          var srcY = kY + kH - 4;
          var dstX = pL + 4;
          var dstY = beamY - 2;

          // Curved red shock pulse arc from crash candle down to Y-axis target beam
          ctx.save();
          ctx.globalAlpha = shockA * 0.82;
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(srcX, srcY);
          ctx.quadraticCurveTo(pL + 22, (srcY + dstY) * 0.52, dstX, dstY);
          ctx.stroke();
          ctx.restore();

          drawArrowHead(ctx, pL + 26, (srcY + dstY) * 0.52, dstX, dstY, 6.5, C.up, shockA * 0.9);

          // Upward price-jump arrow along Y-axis from P_CALM to curTargetP
          var yCalm = mapY(P_CALM);
          if (yCalm - beamY > 14) {
            ctx.save();
            ctx.globalAlpha = shockA * 0.92;
            ctx.strokeStyle = C.up;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(pL - 2, yCalm - 4);
            ctx.lineTo(pL - 2, beamY + 4);
            ctx.stroke();
            ctx.restore();
            drawArrowHead(ctx, pL - 2, yCalm, pL - 2, beamY + 2, 6.5, C.up, shockA);
          }

          // Rightward IV-shoot arrow along X-axis from 20.00% to 41.25%
          var xCalm = mapX(SIG_CALM);
          var xCur = mapX(curTargetSig);
          if (xCur - xCalm > 16) {
            var arrowY = yBot - 12;
            ctx.save();
            ctx.globalAlpha = shockA * 0.95;
            ctx.strokeStyle = C.up;
            ctx.lineWidth = 2.4;
            ctx.shadowColor = 'rgba(239,83,80,0.55)';
            ctx.shadowBlur = 7;
            ctx.beginPath();
            ctx.moveTo(xCalm + 4, arrowY);
            ctx.lineTo(xCur - 5, arrowY);
            ctx.stroke();
            ctx.restore();
            drawArrowHead(ctx, xCalm, arrowY, xCur - 2, arrowY, 7.5, C.up, shockA);

            var dIv = ((curTargetSig - SIG_CALM) * 100).toFixed(2);
            drawHalo(ctx, (xCalm + xCur) * 0.5 - 32, arrowY - 22, 64, 16);
            drawMathSafe(ctx, '+' + dIv + '\\%', (xCalm + xCur) * 0.5, arrowY - 13, {
              size: 11, color: C.up, align: 'center', weight: 'bold', alpha: shockA
            });
          }

          // Final panic micro-tag near panic IV point
          if (panicBeat > 0.65) {
            var finA = easeOutCubic(seg(panicBeat, 0.65, 1.0));
            drawTag(ctx, '恐慌飙升', mapX(SIG_PANIC) + 12, mapY(P_PANIC) + 38, {
              size: 10.5, color: C.up, align: 'left', alpha: finA
            });
          }
        }

        ctx.restore();
        ctx.restore();
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
