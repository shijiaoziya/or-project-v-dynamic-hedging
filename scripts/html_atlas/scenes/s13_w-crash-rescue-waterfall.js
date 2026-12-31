/**
 * Scene 13 Studio (#w-crash-rescue-waterfall) — 暴跌中的救援
 * Connected TV K-Line Crisis Plunge + Physical Counterweight Waterfall (zoom = 1.0, ZERO PPT cards):
 *   - Top Strip: Authentic 2020-02-03 crisis TV K-lines for 510880 (红利) & 510050 (上证50)
 *                plunging together (-8.58% & -7.01%, IV surging 15.1% -> 38.0%) via window.drawTVCandles.
 *   - Conduit Channel: Physical downward conduits connecting 510880 plunge to Spot-Loss block,
 *                      and 510050 plunge to Futures Short counter-block + Convex Put boost rocket.
 *   - Bottom Connected Waterfall:
 *       Beat 1 (0.00..0.30): Heavy Spot-Loss block plunges downward to -4.50% (-450万).
 *       Beat 2 (0.30..0.72): Futures Short counter-block hoists +2.00% (-0.40 × -5%) linearly upward,
 *                            then Convex Put boost rocket ignites +0.70% (+0.20 × +3.5%) upward.
 *       Beat 3 (0.72..1.00): Net Portfolio bar settles at -1.80% (-180万) with physical caliper ruler
 *                            measuring the +2.70% (+270万 / 少亏 60%) rescued abyss.
 *
 * Registers: window.SCENE_STUDIO['w-crash-rescue-waterfall']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    ref50: '#7dd3fc',
    fut: '#38bdf8',
    put: '#c084fc',
    up: '#ef5350',
    down: '#26a69a',
    ivory: '#f8fafc',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.36)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  // Authentic 31-day COVID crisis window (2019-12-26 .. 2020-02-17) from market_panel.parquet
  // Normalized cumulative returns (%) from 2019-12-26 close; index 20 = 2020-02-03 plunge
  // (510880: -8.58%, 510050: -7.01%, ATM Put IV surging 15.1% -> 38.0%).
  var CRISIS_DATES = [
    '12-26', '12-27', '12-30', '12-31', '01-02', '01-03', '01-06', '01-07',
    '01-08', '01-09', '01-10', '01-13', '01-14', '01-15', '01-16', '01-17',
    '01-20', '01-21', '01-22', '01-23', '02-03', '02-04', '02-05', '02-06',
    '02-07', '02-10', '02-11', '02-12', '02-13', '02-14', '02-17'
  ];
  var CRASH_IDX = 20;

  var REAL_CLOSE_510880 = [
    0.00, -0.12, 0.96, 1.43, 2.54, 2.45, 2.30, 2.98,
    2.14, 3.11, 2.64, 3.19, 3.22, 2.69, 2.37, 2.40,
    2.44, 0.47, 0.61, -2.12, -10.52, -8.93, -7.92, -7.21,
    -7.31, -5.89, -5.50, -5.17, -5.76, -5.14, -3.33
  ];

  var REAL_CLOSE_510050 = [
    0.00, 0.20, 1.70, 1.70, 2.59, 2.20, 1.46, 2.03,
    0.83, 1.83, 1.83, 2.56, 2.23, 1.50, 1.00, 1.33,
    1.73, -0.03, 0.13, -2.69, -9.51, -7.29, -6.69, -5.29,
    -5.39, -5.46, -4.49, -3.96, -4.62, -3.99, -2.16
  ];

  function buildRealTVCandles(closes, seedInit, crashIdx) {
    var s = seedInit >>> 0;
    function rand() {
      s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    var out = [];
    for (var i = 0; i < closes.length; i++) {
      var prev = i === 0 ? closes[0] - 0.58 : closes[i - 1];
      var cl = closes[i];
      var chg = cl - prev;
      var absChg = Math.abs(chg);
      var gap = i === crashIdx
        ? chg * 0.28 // authentic 2020-02-03 Lunar New Year gap-down open
        : (rand() - 0.5) * Math.max(0.18, absChg * 0.22);
      var op = prev + gap;
      // Preserve true daily close-to-close sign on candles with clear moves
      if (Math.abs(cl - op) < 0.08 && absChg > 0.12) {
        op = prev;
      }
      var topBody = Math.max(op, cl);
      var botBody = Math.min(op, cl);
      var wickBase = Math.max(0.24, absChg * 0.38);
      var upperWick = i === crashIdx ? 0.18 : (0.15 + rand() * 0.85) * wickBase;
      var lowerWick = i === crashIdx ? 0.65 : (0.15 + rand() * 0.85) * wickBase;
      out.push({
        o: Number(op.toFixed(2)),
        h: Number((topBody + upperWick).toFixed(2)),
        l: Number((botBody - lowerWick).toFixed(2)),
        c: Number(cl.toFixed(2))
      });
    }
    return out;
  }

  var CANDLES_510880 = buildRealTVCandles(REAL_CLOSE_510880, 51088020, CRASH_IDX);
  var CANDLES_510050 = buildRealTVCandles(REAL_CLOSE_510050, 51005020, CRASH_IDX);

  var DEFAULT_SYNC = {
    h_spot_pct: -4.5,
    sigma_fut_pct: -5.0,
    sigma_put_pct: 3.5,
    x_fut: -0.4,
    x_put: 0.2,
    fut_contrib_pct: 2.0,
    put_contrib_pct: 0.7,
    deriv_total_pct: 2.7,
    portfolio_net_pct: -1.8,
    loss_reduction_pct: 60.0
  };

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

  function easeInCubic(t) {
    var x = clamp01(t);
    return x * x * x;
  }

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutBack(t) {
    var x = clamp01(t);
    var c1 = 1.35;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.max(0, Math.min(r || 4, w * 0.5, h * 0.5));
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
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    if (typeof root.drawMath === 'function') {
      var merged = {
        size: o.size,
        color: o.color,
        align: o.align,
        weight: o.weight,
        baseline: o.baseline || 'middle',
        mathMode: o.mathMode
      };
      root.drawMath(ctx, expr, x, y, merged);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    }
  }

  function applyCamSafe(ctx, w, h, worldW, worldH, keyframes, p) {
    if (typeof root.applyTrackCamera === 'function') {
      return root.applyTrackCamera(ctx, w, h, worldW, worldH, keyframes, p);
    }
    if (typeof root.applyCamera === 'function') {
      return root.applyCamera(ctx, w, h, worldW, worldH, keyframes, p);
    }
    var scale = Math.min((w - 16) / worldW, (h - 16) / worldH);
    return {
      apply: function (c) {
        c.save();
        c.translate(w * 0.5, h * 0.5);
        c.scale(scale, scale);
        c.translate(-worldW * 0.5, -worldH * 0.5);
      },
      reset: function (c) { c.restore(); }
    };
  }

  function drawOpenKAxes(ctx, x, y, w, h, minP, maxP, nTotal) {
    var ticks = [4, 0, -5, -10];
    ctx.save();
    for (var i = 0; i < ticks.length; i++) {
      var val = ticks[i];
      var ratio = (val - minP) / (maxP - minP);
      var gy = y + h - ratio * h;
      ctx.strokeStyle = val === 0 ? C.axis : C.grid;
      ctx.lineWidth = val === 0 ? 1.1 : 1;
      if (val === 0) ctx.setLineDash([4, 3]);
      else ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
      drawTag(ctx, (val > 0 ? '+' : '') + val + '%', x - 6, gy, {
        size: 9.5,
        color: val === 0 ? C.title : C.muted,
        align: 'right',
        mono: true,
        weight: '500'
      });
    }
    ctx.setLineDash([]);

    // Left vertical spine + bottom spine
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();

    // Key date ticks: 12-26 (0), 02-03 (20), 02-17 (30)
    var stepX = w / nTotal;
    var keyIdxs = [0, CRASH_IDX, nTotal - 1];
    for (var k = 0; k < keyIdxs.length; k++) {
      var idx = keyIdxs[k];
      var tx = x + (idx + 0.5) * stepX;
      var isCrash = idx === CRASH_IDX;
      ctx.strokeStyle = isCrash ? C.spot : C.axis;
      ctx.beginPath();
      ctx.moveTo(tx, y + h);
      ctx.lineTo(tx, y + h + 3.5);
      ctx.stroke();
      drawTag(ctx, CRISIS_DATES[idx], tx, y + h + 11.5, {
        size: 9.5,
        color: isCrash ? C.spot : C.muted,
        mono: true,
        weight: isCrash ? '700' : '500'
      });
    }
    ctx.restore();
  }

  function drawPutRocket(ctx, cx, yTop, yBot, w, progress, timeSec) {
    var bodyH = Math.max(4, yBot - yTop);
    var halfW = w * 0.5;
    var noseH = Math.min(14, bodyH * 0.42);

    ctx.save();

    // Thruster exhaust flame below launch floor (strongest during active ascent, gentle sustain after)
    var thrustIntensity = progress < 0.95 ? 0.95 : 0.45 + 0.15 * Math.sin(timeSec * 8);
    var flameLen = (14 + 16 * thrustIntensity) * (0.85 + 0.15 * Math.sin(timeSec * 22));
    var fGrad = ctx.createLinearGradient(cx, yBot, cx, yBot + flameLen);
    fGrad.addColorStop(0, 'rgba(247,183,49,0.95)');
    fGrad.addColorStop(0.45, 'rgba(192,132,252,0.75)');
    fGrad.addColorStop(1, 'rgba(192,132,252,0.0)');

    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(cx - halfW * 0.42, yBot);
    ctx.quadraticCurveTo(cx - halfW * 0.18, yBot + flameLen * 0.65, cx, yBot + flameLen);
    ctx.quadraticCurveTo(cx + halfW * 0.18, yBot + flameLen * 0.65, cx + halfW * 0.42, yBot);
    ctx.closePath();
    ctx.fill();

    // Curved convex acceleration arc flanking the rocket (Gamma > 0 visual cue)
    ctx.strokeStyle = 'rgba(192,132,252,0.48)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - halfW - 6, yBot + 6);
    ctx.quadraticCurveTo(cx - halfW - 3, (yTop + yBot) * 0.5, cx - halfW + 4, yTop);
    ctx.moveTo(cx + halfW + 6, yBot + 6);
    ctx.quadraticCurveTo(cx + halfW + 3, (yTop + yBot) * 0.5, cx + halfW - 4, yTop);
    ctx.stroke();

    // Rocket fins at base
    if (bodyH > 12) {
      ctx.fillStyle = 'rgba(192,132,252,0.55)';
      ctx.beginPath();
      ctx.moveTo(cx - halfW, yBot - 10);
      ctx.lineTo(cx - halfW - 7, yBot);
      ctx.lineTo(cx - halfW, yBot);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx + halfW, yBot - 10);
      ctx.lineTo(cx + halfW + 7, yBot);
      ctx.lineTo(cx + halfW, yBot);
      ctx.closePath();
      ctx.fill();
    }

    // Rocket hull (tapered aerodynamic boost capsule reaching exact yTop)
    var rGrad = ctx.createLinearGradient(cx, yTop, cx, yBot);
    rGrad.addColorStop(0, '#d8b4fe');
    rGrad.addColorStop(0.45, '#c084fc');
    rGrad.addColorStop(1, '#7e22ce');

    ctx.fillStyle = rGrad;
    ctx.beginPath();
    ctx.moveTo(cx, yTop);
    ctx.quadraticCurveTo(cx + halfW * 0.85, yTop + noseH * 0.55, cx + halfW, yTop + noseH);
    ctx.lineTo(cx + halfW, yBot);
    ctx.lineTo(cx - halfW, yBot);
    ctx.lineTo(cx - halfW, yTop + noseH);
    ctx.quadraticCurveTo(cx - halfW * 0.85, yTop + noseH * 0.55, cx, yTop);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(248,250,252,0.75)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Upward chevron inside rocket body
    if (bodyH >= 18) {
      var my = yTop + bodyH * 0.58;
      ctx.strokeStyle = '#0b0f19';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 8, my + 3);
      ctx.lineTo(cx, my - 4);
      ctx.lineTo(cx + 8, my + 3);
      ctx.stroke();
    }

    ctx.restore();
  }

  root.SCENE_STUDIO['w-crash-rescue-waterfall'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var raw = (data && data.crash_rescue_sync)
      ? data.crash_rescue_sync
      : (data && typeof data.h_spot_pct === 'number' ? data : DEFAULT_SYNC);

    var d = {
      h_spot_pct: typeof raw.h_spot_pct === 'number' ? raw.h_spot_pct : DEFAULT_SYNC.h_spot_pct,
      sigma_fut_pct: typeof raw.sigma_fut_pct === 'number' ? raw.sigma_fut_pct : DEFAULT_SYNC.sigma_fut_pct,
      sigma_put_pct: typeof raw.sigma_put_pct === 'number' ? raw.sigma_put_pct : DEFAULT_SYNC.sigma_put_pct,
      x_fut: typeof raw.x_fut === 'number' ? raw.x_fut : DEFAULT_SYNC.x_fut,
      x_put: typeof raw.x_put === 'number' ? raw.x_put : DEFAULT_SYNC.x_put,
      fut_contrib_pct: typeof raw.fut_contrib_pct === 'number' ? raw.fut_contrib_pct : DEFAULT_SYNC.fut_contrib_pct,
      put_contrib_pct: typeof raw.put_contrib_pct === 'number' ? raw.put_contrib_pct : DEFAULT_SYNC.put_contrib_pct,
      deriv_total_pct: typeof raw.deriv_total_pct === 'number' ? raw.deriv_total_pct : DEFAULT_SYNC.deriv_total_pct,
      portfolio_net_pct: typeof raw.portfolio_net_pct === 'number' ? raw.portfolio_net_pct : DEFAULT_SYNC.portfolio_net_pct,
      loss_reduction_pct: typeof raw.loss_reduction_pct === 'number' ? raw.loss_reduction_pct : DEFAULT_SYNC.loss_reduction_pct
    };

    var worldW = 740;
    var worldH = 430;
    var keyframes = [
      { p: 0.00, cx: worldW * 0.5, cy: worldH * 0.5, zoom: 1.0 },
      { p: 1.00, cx: worldW * 0.5, cy: worldH * 0.5, zoom: 1.0 }
    ];

    var SUBTITLES = [
      { p0: 0.000, p1: 0.500, text: '单期组合损益记为 $W_1 = h_1 + \\Sigma_1 x_t$：其中 $h_1$ 是红利底仓的现货收益，$\\Sigma_1$ 是期货与期权的单位收益，$x_t$ 是对冲仓位。$2020$ 年 $2$ 月 $3$ 日市场暴跌、隐含波动率跳至 $38\\%$，算例底仓 $h_1$ 裸亏 $-4.5\\%$；' },
      { p0: 0.500, p1: 1.010, text: '此时衍生品项 $\\Sigma_1 x_t$ 启动救援：期货空头线性托举 $+2.0\\%$，认沽多头借凸性推进 $+0.7\\%$，最终将组合净损 $W_1$ 收窄至 $-1.8\\%$、少亏 $60\\%$。' }
    ];

    return root.createStudioStage(el, {
      height: 430,
      duration: 14.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = applyCamSafe(ctx, w, h, worldW, worldH, keyframes, p);
        cam.apply(ctx);

        // Background dim during Phase 0 formula intro (p: 0.00..0.26)
        var bgVis = 0.18 + 0.82 * easeOutCubic(seg(p, 0.25, 0.34));

        // Peak 1 FX envelope: 2020-02-03 crisis plunge (-8.58%) micro-shake + crimson vignette
        var pCrashFx = seg(p, 0.38, 0.49);
        var crashImpulse = (pCrashFx > 0 && pCrashFx < 1)
          ? Math.sin(pCrashFx * Math.PI) * Math.pow(1 - pCrashFx, 0.65)
          : 0;
        var shakeCtrl = (crashImpulse > 0.001 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, crashImpulse, t, { maxAmp: 3.6, freq: 44 })
          : null;

        // =====================================================================
        // TOP STRIP: Authentic 2020-02-03 Crisis 510880 & 510050 TV K-Lines
        // =====================================================================
        ctx.save();
        ctx.globalAlpha = bgVis;

        var kY = 26;
        var kH = 98;
        var kW = 284;
        var kLeftX = 58;
        var kRightX = 418;
        var minP = -12.0;
        var maxP = 4.5;
        var nTotal = CANDLES_510880.length;
        var stepX = kW / nTotal;

        // Visible candle count starts with 16 calm pre-crisis real days -> 2020-02-03 plunge -> full 31 days
        var nVis;
        if (p < 0.46) {
          nVis = Math.max(16, Math.min(CRASH_IDX + 1, 16 + Math.round(easeOutCubic(seg(p, 0.28, 0.44)) * (CRASH_IDX + 1 - 16))));
        } else {
          nVis = Math.max(CRASH_IDX + 1, Math.min(nTotal, CRASH_IDX + 1 + Math.round(easeOutCubic(seg(p, 0.48, 0.68)) * (nTotal - 1 - CRASH_IDX))));
        }

        // Open axes visible from t = 0
        drawOpenKAxes(ctx, kLeftX, kY, kW, kH, minP, maxP, nTotal);
        drawOpenKAxes(ctx, kRightX, kY, kW, kH, minP, maxP, nTotal);

        // Minimal headers (0-4 字 + code)
        drawMathSafe(ctx, '510880', kLeftX, 13, { size: 11.5, color: C.spot, align: 'left', weight: '700' });
        drawTag(ctx, '红利现货', kLeftX + 52, 13, { size: 10.5, color: C.title, align: 'left' });

        drawMathSafe(ctx, '510050', kRightX, 13, { size: 11.5, color: C.ref50, align: 'left', weight: '700' });
        drawTag(ctx, '对冲标的', kRightX + 52, 13, { size: 10.5, color: C.title, align: 'left' });

        var crashReached = nVis > CRASH_IDX;
        var crashGlow = crashReached ? easeOutCubic(seg(p, 0.36, 0.48)) : 0;

        if (crashGlow > 0.02) {
          ctx.save();
          ctx.globalAlpha = bgVis * crashGlow;
          drawMathSafe(ctx, '-8.58\\%', kLeftX + kW, 13, { size: 11, color: C.down, align: 'right', weight: '700' });
          drawMathSafe(ctx, '-7.01\\%', kRightX + kW - 20, 13, { size: 11, color: C.down, align: 'right', weight: '700' });
          ctx.restore();
        }

        // Render authentic 31-day tight TradingView K-lines via window.drawTVCandles
        if (typeof root.drawTVCandles === 'function') {
          var visW = (nVis / nTotal) * kW;
          var meta880 = root.drawTVCandles(ctx, CANDLES_510880.slice(0, nVis), kLeftX, kY, visW, kH, {
            minPrice: minP,
            maxPrice: maxP,
            gridLines: 0,
            compactWhenSparse: false,
            upColor: C.up,
            downColor: C.down,
            highlightIdx: crashReached ? CRASH_IDX : -1,
            highlightColor: 'rgba(38,166,154,0.20)'
          });
          root.drawTVCandles(ctx, CANDLES_510050.slice(0, nVis), kRightX, kY, visW, kH, {
            minPrice: minP,
            maxPrice: maxP,
            gridLines: 0,
            compactWhenSparse: false,
            upColor: C.up,
            downColor: C.down,
            highlightIdx: crashReached ? CRASH_IDX : -1,
            highlightColor: 'rgba(56,189,248,0.18)'
          });
          if (pCrashFx > 0 && pCrashFx < 1 && typeof root.drawImpactFlash === 'function') {
            var crashFlashX = kLeftX + (CRASH_IDX + 0.5) * stepX;
            var crashFlashY = meta880 && typeof meta880.priceToY === 'function'
              ? meta880.priceToY(CANDLES_510880[CRASH_IDX].c)
              : kY + kH * 0.85;
            root.drawImpactFlash(ctx, crashFlashX, crashFlashY, 26, pCrashFx, {
              color: C.up,
              sparks: 7
            });
          }
        }

        // Sync link between both crisis plunges ("同跌")
        if (crashGlow > 0.05) {
          var midYCrash = kY + kH * 0.44;
          ctx.save();
          ctx.globalAlpha = bgVis * crashGlow * 0.92;
          ctx.strokeStyle = 'rgba(247,183,49,0.55)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(kLeftX + kW + 4, midYCrash);
          ctx.lineTo(kRightX - 38, midYCrash);
          ctx.stroke();
          ctx.setLineDash([]);
          drawTag(ctx, '同跌', (kLeftX + kW + kRightX - 34) * 0.5, midYCrash - 10, {
            size: 10, color: C.spot, weight: '700'
          });
          // Subtle IV spike micro-tag right-aligned in upper-right clear zone of 510050 pane (clear of || icon)
          drawMathSafe(ctx, '\\text{IV }15\\%\\to 38\\%', kRightX + kW - 22, kY + 10, {
            size: 9.5, color: C.put, align: 'right'
          });
          ctx.restore();
        }

        // =====================================================================
        // BOTTOM CONNECTED WATERFALL: Axes & Geometry (visible from t = 0)
        // =====================================================================
        var wfLeft = 58;
        var wfRight = 702;
        var zeroY = 198;
        var botY = 382; // corresponds to -5.0%
        var maxNegPct = 5.0;
        function pctToY(pctVal) {
          return zeroY + (-pctVal / maxNegPct) * (botY - zeroY);
        }

        var bw = 80;
        var cxs = [142, 296, 450, 604];
        var colLabels = ['现货裸跌 (h₁)', '期货空头', '凸性认沽', '组合净损 (W₁)'];
        var colColors = [C.down, C.fut, C.put, C.ivory];

        // Full Y-axis grid & ticks (0% .. -5%) visible from t = 0
        ctx.save();
        for (var yv = 0; yv >= -5; yv -= 1) {
          var gy = pctToY(yv);
          ctx.strokeStyle = yv === 0 ? 'rgba(248,250,252,0.48)' : C.grid;
          ctx.lineWidth = yv === 0 ? 1.5 : 1;
          ctx.beginPath();
          ctx.moveTo(wfLeft, gy);
          ctx.lineTo(wfRight, gy);
          ctx.stroke();
          drawTag(ctx, yv + '%', wfLeft - 7, gy, {
            size: 10,
            color: yv === 0 ? C.text : C.muted,
            align: 'right',
            mono: true,
            weight: yv === 0 ? '700' : '500'
          });
        }
        // Left vertical spine
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(wfLeft, zeroY);
        ctx.lineTo(wfLeft, botY);
        ctx.stroke();

        // Bottom X-axis labels visible from t = 0
        for (var ci = 0; ci < 4; ci++) {
          drawTag(ctx, colLabels[ci], cxs[ci], 406, {
            size: 11,
            color: colColors[ci],
            weight: '700'
          });
        }
        ctx.restore();

        // Clean horizontal separator decoupling historical 2020-02-03 strip from stylized waterfall
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.24)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(wfLeft, 154);
        ctx.lineTo(wfRight, 154);
        ctx.stroke();

        // Crisp subtitle badge: 标准暴跌算例 (-4.50%)
        var badgeX = wfLeft;
        var badgeY = 164;
        var badgeW = 148;
        var badgeH = 20;
        roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 4);
        ctx.fillStyle = 'rgba(15,23,42,0.90)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(247,183,49,0.48)';
        ctx.lineWidth = 1;
        ctx.stroke();
        drawTag(ctx, '标准暴跌算例 (' + d.h_spot_pct.toFixed(2) + '%)', badgeX + badgeW * 0.5, badgeY + badgeH * 0.5 + 0.5, {
          size: 10.5, color: C.spot, weight: '700'
        });
        ctx.restore();

        ctx.restore(); // end bgVis dim

        // =====================================================================
        // PHASE 0 (0.00..0.28) + GLIDE & DOCK (0.24..0.32):
        // Centered Giant Color-Coded Formula Intro -> Top-Center Banner
        // =====================================================================
        var emerald = '#34d399';
        var heroCardAlpha = 1 - easeOutCubic(seg(p, 0.24, 0.30));
        var tagsFadeOut = 1 - easeOutCubic(seg(p, 0.23, 0.28));
        var glideT = easeInOutCubic(seg(p, 0.24, 0.32));

        // 1. Dark glass hero backing card (x: 110..630, y: 125..268)
        if (heroCardAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = heroCardAlpha;
          roundRectPath(ctx, 110, 125, 520, 143, 12);
          ctx.fillStyle = 'rgba(15,23,42,0.92)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(148,163,184,0.30)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        }

        // 2. Term reveal envelopes & docked waterfall highlights
        var revW1 = easeOutCubic(seg(p, 0.00, 0.06));
        var revH1 = easeOutCubic(seg(p, 0.05, 0.11));
        var revSig = easeOutCubic(seg(p, 0.10, 0.17));
        var revXt = easeOutCubic(seg(p, 0.16, 0.24));

        // Active waterfall highlights in docked formula
        var hlH1 = (p >= 0.30 && p <= 0.50) ? Math.sin(seg(p, 0.30, 0.50) * Math.PI) : 0;
        var hlSigXt = (p >= 0.50 && p <= 0.84) ? Math.sin(seg(p, 0.50, 0.84) * Math.PI) : 0;
        var hlW1 = (p >= 0.84 && p <= 1.00) ? Math.sin(seg(p, 0.84, 1.00) * Math.PI) : 0;

        // Hero spotlight pulses during Phase 0
        var spotW1 = (p >= 0.00 && p <= 0.07) ? Math.sin(seg(p, 0.00, 0.07) * Math.PI) : 0;
        var spotH1 = (p >= 0.05 && p <= 0.12) ? Math.sin(seg(p, 0.05, 0.12) * Math.PI) : 0;
        var spotSig = (p >= 0.10 && p <= 0.18) ? Math.sin(seg(p, 0.10, 0.18) * Math.PI) : 0;
        var spotXt = (p >= 0.16 && p <= 0.25) ? Math.sin(seg(p, 0.16, 0.25) * Math.PI) : 0;

        // Docked glow pills behind active terms (when docked / gliding)
        if (glideT > 0.6) {
          var dockPillAlpha = clamp01((glideT - 0.6) / 0.4);
          if (hlH1 > 0.05) {
            ctx.save();
            ctx.globalAlpha = dockPillAlpha * hlH1 * 0.45;
            roundRectPath(ctx, 383, 162, 28, 24, 5);
            ctx.fillStyle = 'rgba(247,183,49,0.28)';
            ctx.fill();
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.restore();
          }
          if (hlSigXt > 0.05) {
            ctx.save();
            ctx.globalAlpha = dockPillAlpha * hlSigXt * 0.45;
            roundRectPath(ctx, 431, 162, 50, 24, 5);
            ctx.fillStyle = 'rgba(56,189,248,0.24)';
            ctx.fill();
            ctx.strokeStyle = C.fut;
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.restore();
          }
          if (hlW1 > 0.05) {
            ctx.save();
            ctx.globalAlpha = dockPillAlpha * hlW1 * 0.50;
            roundRectPath(ctx, 333, 162, 32, 24, 5);
            ctx.fillStyle = 'rgba(248,250,252,0.22)';
            ctx.fill();
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.restore();
          }
        }

        // Term definitions: hero (x0, y=195, size=27) -> docked (x1, y=174, size=14.5)
        var terms = [
          { expr: 'W_1', x0: 232, x1: 349, color: C.ivory, rev: revW1, glow: Math.max(spotW1, hlW1), tag: '组合总损益', tagColor: C.ivory },
          { expr: '=', x0: 274, x1: 373, color: C.title, rev: revH1, glow: 0, tag: null },
          { expr: 'h_1', x0: 318, x1: 397, color: C.spot, rev: revH1, glow: Math.max(spotH1, hlH1), tag: '底仓现货收益', tagColor: C.spot },
          { expr: '+', x0: 364, x1: 421, color: C.title, rev: revSig, glow: 0, tag: null },
          { expr: '\\Sigma_1', x0: 416, x1: 446, color: C.fut, rev: revSig, glow: Math.max(spotSig, hlSigXt), tag: '期货与期权收益', tagColor: C.fut },
          { expr: 'x_t', x0: 496, x1: 468, color: emerald, rev: revXt, glow: Math.max(spotXt, hlSigXt), tag: '对冲仓位', tagColor: emerald }
        ];

        var formulaY = lerp(195, 174, glideT);
        var baseSize = lerp(27, 14.5, glideT);

        for (var ti = 0; ti < terms.length; ti++) {
          var tm = terms[ti];
          if (tm.rev <= 0.01) continue;
          var tx = lerp(tm.x0, tm.x1, glideT);
          var ty = formulaY + (1 - tm.rev) * 8;
          var tSize = baseSize * (1 + tm.glow * 0.08);

          ctx.save();
          ctx.globalAlpha = tm.rev;
          if (tm.glow > 0.05) {
            ctx.shadowColor = tm.color;
            ctx.shadowBlur = 10 * tm.glow;
          }
          drawMathSafe(ctx, tm.expr, tx, ty, {
            size: tSize,
            color: tm.color,
            align: 'center',
            weight: '700'
          });
          ctx.restore();

          // Under-tag during Phase 0
          if (tm.tag && tagsFadeOut > 0.01) {
            ctx.save();
            ctx.globalAlpha = tm.rev * tagsFadeOut;
            drawTag(ctx, tm.tag, tm.x0, 238, {
              size: 10.5,
              color: tm.tagColor,
              weight: '700'
            });
            ctx.restore();
          }
        }

        // =====================================================================
        // WATERFALL BEAT TIMING (Remapped cleanly into [0.34, 0.96])
        // =====================================================================
        var pSpotDrop = easeOutCubic(seg(p, 0.34, 0.48));
        var pFutLift = easeOutCubic(seg(p, 0.51, 0.67));
        var pPutLaunch = easeOutBack(seg(p, 0.67, 0.83));
        var pPutRaw = clamp01(seg(p, 0.67, 0.83));
        var pNetSettle = easeOutCubic(seg(p, 0.84, 0.96));

        // =====================================================================
        // COLUMN 1: Heavy Spot-Loss Block plunging downward (h = -4.50%)
        // =====================================================================
        var ySpotFull = pctToY(d.h_spot_pct);
        if (pSpotDrop > 0.01) {
          // Gravity drop feel
          var curSpotPct = d.h_spot_pct * pSpotDrop;
          var ySpotCur = pctToY(curSpotPct);
          var spotH = ySpotCur - zeroY;
          var sx = cxs[0] - bw * 0.5;

          ctx.save();
          // Heavy weighted block gradient
          var sGrad = ctx.createLinearGradient(sx, zeroY, sx, ySpotCur);
          sGrad.addColorStop(0, 'rgba(38,166,154,0.42)');
          sGrad.addColorStop(0.75, 'rgba(38,166,154,0.88)');
          sGrad.addColorStop(1, '#1e8e83');
          roundRectPath(ctx, sx, zeroY, bw, spotH, 4);
          ctx.fillStyle = sGrad;
          ctx.fill();

          // Gold bottom weight rim (denoting 510880 heavy spot anchor)
          ctx.strokeStyle = 'rgba(247,183,49,0.75)';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // Subtle heavy weight groove stripes near bottom
          if (spotH > 32) {
            ctx.strokeStyle = 'rgba(11,15,25,0.35)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(sx + 10, ySpotCur - 9);
            ctx.lineTo(sx + bw - 10, ySpotCur - 9);
            ctx.moveTo(sx + 16, ySpotCur - 14);
            ctx.lineTo(sx + bw - 16, ySpotCur - 14);
            ctx.stroke();
          }

          // Impact floor shock ripple when landing at -4.50%
          if (p >= 0.46 && p <= 0.53) {
            var imp = seg(p, 0.46, 0.53);
            ctx.strokeStyle = 'rgba(38,166,154,' + ((1 - imp) * 0.75).toFixed(3) + ')';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(sx - 18 * imp, ySpotFull + 2);
            ctx.lineTo(sx + bw + 18 * imp, ySpotFull + 2);
            ctx.stroke();
          }

          // Value labels inside block (once tall enough)
          if (spotH > 46) {
            var midS = zeroY + spotH * 0.44;
            drawMathSafe(ctx, curSpotPct.toFixed(2) + '\\%', cxs[0], midS, {
              size: 13, color: C.ivory, align: 'center', weight: '700'
            });
            drawTag(ctx, Math.round(curSpotPct * 100) + '万', cxs[0], midS + 18, {
              size: 10.5, color: C.spot, mono: true, weight: '700'
            });
          }
          ctx.restore();
        }

        // =====================================================================
        // COLUMN 2: Futures Short Counter-Block hoisting upward (+2.00%)
        // =====================================================================
        var futEndPct = d.h_spot_pct + d.fut_contrib_pct; // -2.50%
        var yFutEnd = pctToY(futEndPct);

        if (pFutLift > 0.01) {
          // Dashed bridge from bottom of Spot-Loss (-4.50%) to Column 2 base
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = 'rgba(248,250,252,0.34)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cxs[0] + bw * 0.5, ySpotFull);
          ctx.lineTo(cxs[1] - bw * 0.5, ySpotFull);
          ctx.stroke();
          ctx.setLineDash([]);

          var curFutPct = d.fut_contrib_pct * pFutLift;
          var yFutTop = pctToY(d.h_spot_pct + curFutPct);
          var futH = Math.max(2, ySpotFull - yFutTop);
          var fx = cxs[1] - bw * 0.5;

          // Linear counterweight block
          var fGrad = ctx.createLinearGradient(fx, yFutTop, fx, ySpotFull);
          fGrad.addColorStop(0, '#38bdf8');
          fGrad.addColorStop(1, 'rgba(56,189,248,0.52)');
          roundRectPath(ctx, fx, yFutTop, bw, futH, 4);
          ctx.fillStyle = fGrad;
          ctx.fill();
          ctx.strokeStyle = 'rgba(186,230,253,0.85)';
          ctx.lineWidth = 1.3;
          ctx.stroke();

          // Linear lift chevrons along side (mechanical counterweight hoist)
          ctx.strokeStyle = 'rgba(56,189,248,0.72)';
          ctx.lineWidth = 1.5;
          var chevX = fx - 9;
          var nChev = Math.min(3, Math.floor(futH / 18));
          for (var ch = 0; ch < nChev; ch++) {
            var cyC = ySpotFull - 12 - ch * 18;
            ctx.beginPath();
            ctx.moveTo(chevX - 3.5, cyC + 3);
            ctx.lineTo(chevX, cyC - 2);
            ctx.lineTo(chevX + 3.5, cyC + 3);
            ctx.stroke();
          }

          // Inside block value
          if (futH > 32) {
            var midF = yFutTop + futH * 0.45;
            drawMathSafe(ctx, '+' + curFutPct.toFixed(2) + '\\%', cxs[1], midF, {
              size: 12.5, color: '#0b0f19', align: 'center', weight: '700'
            });
            if (futH > 52) {
              drawTag(ctx, '+' + Math.round(curFutPct * 100) + '万', cxs[1], midF + 17, {
                size: 10, color: '#0b0f19', mono: true, weight: '700'
              });
            }
          }

          // Above-block micro-tag & linear multiplication math (well below zeroY=198)
          if (pFutLift > 0.35) {
            var aF = clamp01((pFutLift - 0.35) / 0.4);
            ctx.globalAlpha = aF;
            drawMathSafe(ctx, '-0.40\\times(-5\\%)', cxs[1], yFutEnd - 15, {
              size: 10.5, color: C.fut, align: 'center'
            });
            drawTag(ctx, '线性托举', cxs[1], yFutEnd - 33, {
              size: 10, color: C.ref50, weight: '600'
            });
            drawMathSafe(ctx, 'x_{\\text{fut}} \\in [-1, 0]', cxs[1], yFutEnd - 50, {
              size: 9.5, color: '#7dd3fc', align: 'center'
            });
          }
          ctx.restore();
        }

        // =====================================================================
        // COLUMN 3: Convex Put Boost Rocket launching upward (+0.70%)
        // =====================================================================
        var putEndPct = futEndPct + d.put_contrib_pct; // -1.80%
        var yPutEnd = pctToY(putEndPct);

        if (pPutRaw > 0.01) {
          ctx.save();
          // Dashed launchpad bridge from Column 2 top (-2.50%) to Column 3 launch base
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = 'rgba(248,250,252,0.34)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cxs[1] + bw * 0.5, yFutEnd);
          ctx.lineTo(cxs[2] - bw * 0.5, yFutEnd);
          ctx.stroke();
          ctx.setLineDash([]);

          // Launchpad horizontal bar under Column 3
          ctx.strokeStyle = 'rgba(192,132,252,0.70)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cxs[2] - bw * 0.48, yFutEnd);
          ctx.lineTo(cxs[2] + bw * 0.48, yFutEnd);
          ctx.stroke();

          var curPutPct = d.put_contrib_pct * clamp01(pPutLaunch);
          // Allow slight energetic nose overshoot during launch, settling precisely at yPutEnd
          var curPutTopY = pctToY(futEndPct + d.put_contrib_pct * pPutLaunch);
          curPutTopY = Math.max(yPutEnd - 3, curPutTopY);

          drawPutRocket(ctx, cxs[2], curPutTopY, yFutEnd, bw * 0.72, pPutRaw, t);

          // Peak 2 FX: Purple flash ignition burst right at Put rocket launch base
          var pPutIgnite = seg(p, 0.67, 0.80);
          if (pPutIgnite > 0 && pPutIgnite < 1 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, cxs[2], yFutEnd, 32, pPutIgnite, {
              color: C.put,
              sparks: 8
            });
          }

          // Labels cleanly positioned above rocket nose (y=249, 231, 215 — all below zeroY=198!)
          if (pPutRaw > 0.20) {
            var aP = clamp01((pPutRaw - 0.20) / 0.32);
            ctx.globalAlpha = aP;
            drawMathSafe(ctx, '+' + curPutPct.toFixed(2) + '\\%', cxs[2] + 2, yPutEnd - 15, {
              size: 12, color: C.put, align: 'right', weight: '700'
            });
            drawTag(ctx, '+' + Math.round(curPutPct * 100) + '万', cxs[2] + 7, yPutEnd - 15, {
              size: 10.5, color: C.spot, align: 'left', mono: true, weight: '700'
            });
            drawMathSafe(ctx, '+0.20\\times 3.5\\%', cxs[2], yPutEnd - 33, {
              size: 10, color: C.text, align: 'center'
            });
            drawTag(ctx, '凸性推进', cxs[2], yPutEnd - 49, {
              size: 10, color: C.put, weight: '700'
            });
            drawMathSafe(ctx, 'x_{\\text{put}} \\in [0, 1]', cxs[2], yFutEnd + 18, {
              size: 9.5, color: '#d8b4fe', align: 'center'
            });
          }
          ctx.restore();
        }

        // =====================================================================
        // COLUMN 4: Net Portfolio Bar (-1.80%) + Rescued Abyss Caliper (+2.70%)
        // =====================================================================
        var yNetFull = pctToY(d.portfolio_net_pct);

        if (pNetSettle > 0.01) {
          ctx.save();
          // Bridge from Put Rocket nose (-1.80%) to Net Portfolio bottom
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = 'rgba(247,183,49,0.55)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(cxs[2] + bw * 0.36, yPutEnd);
          ctx.lineTo(cxs[3] - bw * 0.5, yPutEnd);
          ctx.stroke();
          ctx.setLineDash([]);

          var nx = cxs[3] - bw * 0.5;
          var curNetPct = d.portfolio_net_pct * pNetSettle;
          var yNetCur = pctToY(curNetPct);
          var netH = yNetCur - zeroY;

          // Ghost dashed abyss showing avoided crash depth (-1.80% .. -4.50%)
          var abyssH = ySpotFull - yNetFull;
          ctx.save();
          ctx.globalAlpha = pNetSettle;
          ctx.fillStyle = 'rgba(247,183,49,0.07)';
          ctx.fillRect(nx, yNetFull, bw, abyssH);
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = 'rgba(247,183,49,0.58)';
          ctx.lineWidth = 1.3;
          ctx.strokeRect(nx, yNetFull, bw, abyssH);
          ctx.setLineDash([]);

          // Upward lift ghost arrow inside rescued abyss
          var midAbyssY = (yNetFull + ySpotFull) * 0.5;
          drawTag(ctx, '少亏 ' + Math.round(d.loss_reduction_pct) + '%', cxs[3], midAbyssY - 9, {
            size: 12, color: C.spot, weight: '700'
          });
          drawTag(ctx, '+' + Math.round(d.deriv_total_pct * 100) + '万', cxs[3], midAbyssY + 10, {
            size: 11, color: C.ivory, mono: true, weight: '700'
          });
          ctx.restore();

          // Crisp Ivory Net Portfolio Bar (0% -> -1.80%)
          roundRectPath(ctx, nx, zeroY, bw, netH, 4);
          ctx.fillStyle = C.ivory;
          ctx.fill();
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.8;
          ctx.stroke();

          if (netH > 38) {
            var midN = zeroY + netH * 0.44;
            drawMathSafe(ctx, curNetPct.toFixed(2) + '\\%', cxs[3], midN, {
              size: 12.5, color: '#0b0f19', align: 'center', weight: '700'
            });
            drawTag(ctx, Math.round(curNetPct * 100) + '万', cxs[3], midN + 17, {
              size: 10.5, color: '#0b0f19', mono: true, weight: '700'
            });
          }

          // Physical Caliper Ruler measuring the +2.70% vertical rescue lift
          if (typeof root.drawPhysicalRuler === 'function' && pNetSettle > 0.35) {
            var rAlpha = clamp01((pNetSettle - 0.35) / 0.45);
            root.drawPhysicalRuler(ctx, nx + bw + 10, yNetFull, ySpotFull, 5, {
              side: 'right',
              color: C.spot,
              alpha: rAlpha,
              jawWidth: 8,
              tickWidth: 5,
              label: '+' + d.deriv_total_pct.toFixed(2) + '\\%',
              labelSize: 11
            });
          }

          ctx.restore();
        }

        if (shakeCtrl) shakeCtrl.restore(ctx);
        cam.reset(ctx);

        // Full-viewport crimson edge vignette pulse on 2020-02-03 crash impact
        if (crashImpulse > 0.001 && typeof root.drawVignettePulse === 'function') {
          root.drawVignettePulse(ctx, w, h, crashImpulse * 0.85, C.up);
        }
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
