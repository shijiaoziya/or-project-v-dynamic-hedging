/**
 * Scene 33 (#w-t6-roll-coupling): T-6 短视的双倍费 vs 两期前瞻展期耦合
 * 3-Act Single-Focal-Point 3Blue1Brown Animation (zoom = 1.0, ZERO clutter)
 *
 * Unified Calendar: T-8 .. T-6 (今天) .. T-5 (强制换月日 r=1) .. T-4 .. T-2
 * Top Strip: 28 tight 60-min bars (4 A-share hours/day × 7 days) matching real
 *            510050 daily OHLC around Oct-2022 option expiry (with GBM fallback).
 * Act 1 (0.00..0.34): 短视单期陷阱 — 买旧约 1.15 + 换月重买 1.15 = 2.30 bps ✕
 * Act 2 (0.34..0.66): 跨期耦合开关方程 — x_2 = (1-r)⊙x_1 + u^+ - u^- (r=0 -> r=1)
 * Act 3 (0.66..1.00): 两期前瞻破局 — 跳过旧约，一步买新约 1.15 bps，立省 50% ✓
 *
 * Registers: window.SCENE_STUDIO['w-t6-roll-coupling']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    spotGlow: 'rgba(247,183,49,0.30)',
    up: '#ef5350',
    upDeep: '#dc2626',
    upSoft: '#fca5a5',
    down: '#26a69a',
    downGlow: 'rgba(38,166,154,0.28)',
    fut: '#38bdf8',
    ivory: '#f8fafc',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.36)',
    pill: 'rgba(11,15,25,0.94)'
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

  function easeOutBack(t) {
    var x = clamp01(t);
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function quadPoint(x0, y0, cx, cy, x1, y1, u) {
    var inv = 1 - u;
    return {
      x: inv * inv * x0 + 2 * inv * u * cx + u * u * x1,
      y: inv * inv * y0 + 2 * inv * u * cy + u * u * y1
    };
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.pill) {
      var m = ctx.measureText(text);
      var pw = m.width + 10;
      var ph = (o.size || 11) + 6;
      var px = o.align === 'left' ? x - 5 : (o.align === 'right' ? x - pw + 5 : x - pw * 0.5);
      ctx.fillStyle = o.pillBg || C.pill;
      ctx.beginPath();
      ctx.roundRect(px, y - ph * 0.5, pw, ph, 4);
      ctx.fill();
    }
    ctx.fillStyle = o.color || C.text;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    var drawOpts = {
      size: o.size || 12,
      color: o.color || C.text,
      align: o.align || 'center',
      baseline: o.baseline || 'middle',
      weight: o.weight || 'normal'
    };
    if (o.pill) {
      var mw = 60;
      if (typeof root.measureMath === 'function') {
        var met = root.measureMath(ctx, expr, drawOpts);
        mw = met && typeof met.width === 'number' ? met.width : 60;
      } else {
        ctx.save();
        ctx.font = drawOpts.size + 'px ' + MONO;
        mw = ctx.measureText(String(expr).replace(/[$\\{}]/g, '')).width;
        ctx.restore();
      }
      var pw = mw + 12;
      var ph = Math.max(18, drawOpts.size + 8);
      var px = drawOpts.align === 'left' ? x - 5 : (drawOpts.align === 'right' ? x - pw + 5 : x - pw * 0.5);
      ctx.save();
      ctx.fillStyle = o.pillBg || C.pill;
      ctx.beginPath();
      ctx.roundRect(px, y - ph * 0.5, pw, ph, 4);
      ctx.fill();
      ctx.restore();
    }
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, drawOpts);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, {
        size: drawOpts.size,
        color: drawOpts.color,
        align: drawOpts.align,
        baseline: drawOpts.baseline,
        mono: true
      });
    }
  }

  function drawArrowHead(ctx, x1, y1, x2, y2, size, color) {
    var ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(ang - 0.42), y2 - size * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - size * Math.cos(ang + 0.42), y2 - size * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawOpenAxes(ctx, x, y, w, h, yTicks, xTicks) {
    ctx.save();
    ctx.lineWidth = 1;
    for (var i = 0; i < yTicks.length; i++) {
      var yt = yTicks[i];
      var py = y + (1 - yt.norm) * h;
      ctx.strokeStyle = yt.dashed ? (yt.lineColor || 'rgba(148,163,184,0.24)') : (yt.norm === 0 ? C.axis : C.grid);
      if (yt.dashed) ctx.setLineDash([4, 3]);
      else ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.stroke();
      ctx.setLineDash([]);
      if (yt.label) {
        drawTag(ctx, yt.label, x - 6, py, {
          size: 10,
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

    if (xTicks && xTicks.length) {
      for (var j = 0; j < xTicks.length; j++) {
        var xt = xTicks[j];
        var px = x + xt.norm * w;
        ctx.strokeStyle = xt.highlight ? C.spot : C.axis;
        ctx.beginPath();
        ctx.moveTo(px, y + h);
        ctx.lineTo(px, y + h + 4);
        ctx.stroke();
        drawTag(ctx, xt.label, px, y + h + 13, {
          size: 10,
          color: xt.color || (xt.highlight ? C.spot : C.title),
          mono: xt.mono !== false,
          weight: xt.highlight ? 'bold' : '600'
        });
      }
    }
    ctx.restore();
  }

  function drawFeeCoin(ctx, cx, cy, label, fill, stroke, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);
    ctx.font = 'bold 10px ' + MONO;
    var tw = ctx.measureText(label).width;
    var pillW = Math.max(72, tw + 16);
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(cx - pillW * 0.5, cy - 11, pillW, 22, 11);
    ctx.fill();
    ctx.stroke();
    drawTag(ctx, label, cx, cy, {
      size: 10,
      color: C.ivory,
      mono: true,
      weight: 'bold'
    });
    ctx.restore();
  }

  function safeTween(ctx, progress, fromRect, toRect, fn) {
    if (typeof root.tweenTransform === 'function') {
      return root.tweenTransform(ctx, progress, fromRect, toRect, fn);
    }
    var p = easeInOutCubic(clamp01(progress));
    var r = {
      x: lerp(fromRect.x, toRect.x, p),
      y: lerp(fromRect.y, toRect.y, p),
      w: lerp(fromRect.w, toRect.w, p),
      h: lerp(fromRect.h, toRect.h, p)
    };
    if (typeof fn === 'function') fn(ctx, r, p);
    return r;
  }

  function safeImpactFlash(ctx, x, y, radius, progress, opts) {
    if (progress <= 0 || progress >= 1) return;
    if (typeof root.drawImpactFlash === 'function') {
      root.drawImpactFlash(ctx, x, y, radius, progress, opts);
    }
  }

  // Subdivide 7 real daily 510050 OHLC bars (T-8..T-2 = Oct 14..Oct 24 2022 before Oct-26 expiry)
  // into 4 authentic A-share 60-min bars/day = 28 tight shoulder-to-shoulder candles
  // that preserve exact daily Open/High/Low/Close AND align 1-to-1 with T-8..T-2!
  function buildUnifiedT8ToT2Candles(data) {
    var daily = [];
    var eps = data && data.second_half_gating_real && data.second_half_gating_real.episodes;
    if (Array.isArray(eps)) {
      var ep = null;
      for (var i = 0; i < eps.length; i++) {
        if (eps[i] && eps[i].id === 'ep3_2022oct_hyst_block') {
          ep = eps[i];
          break;
        }
      }
      if (!ep && eps.length > 2) ep = eps[2];
      var kw = ep && ep.kline_window;
      // idx 13..19 in ep3_2022oct_hyst_block are exact T-8..T-2:
      // 13=10/14(T-8), 14=10/17(T-7), 15=10/18(T-6 -1.05%), 16=10/19(T-5 -2.00%),
      // 17=10/20(T-4 -0.41%), 18=10/21(T-3 -0.87%), 19=10/24(T-2 -4.20%)
      if (kw && Array.isArray(kw.o_50) && kw.o_50.length >= 20) {
        for (var d = 13; d <= 19; d++) {
          daily.push({
            o: kw.o_50[d],
            h: kw.h_50[d],
            l: kw.l_50[d],
            c: kw.c_50[d]
          });
        }
      }
    }

    if (daily.length === 7) {
      // Deterministic Brownian-bridge 4-hour subdivision matching exact daily O/H/L/C
      var hourly = [];
      var patterns = [
        [0.0, 0.45, 0.85, 0.60, 1.0],
        [0.0, 0.30, 0.72, 0.90, 1.0],
        [0.0, 0.22, 0.65, 0.88, 1.0],
        [0.0, 0.35, 0.78, 0.55, 1.0],
        [0.0, 0.50, 0.28, 0.80, 1.0],
        [0.0, 0.40, 0.70, 0.85, 1.0],
        [0.0, 0.28, 0.62, 0.92, 1.0]
      ];
      for (var di = 0; di < 7; di++) {
        var day = daily[di];
        var pat = patterns[di];
        var isUp = day.c >= day.o;
        var pts = [
          day.o,
          lerp(day.o, day.c, pat[1]) + (isUp ? -0.002 : 0.0025),
          lerp(day.o, day.c, pat[2]) + (isUp ? 0.003 : -0.003),
          lerp(day.o, day.c, pat[3]) + (isUp ? -0.0015 : 0.0015),
          day.c
        ];
        // Clamp interior points within [l, h] and anchor high/low on hour 1 & hour 2
        for (var k = 0; k < 4; k++) {
          var bo = Math.max(day.l, Math.min(day.h, pts[k]));
          var bc = Math.max(day.l, Math.min(day.h, pts[k + 1]));
          var span = Math.max(0.002, (day.h - day.l) * 0.28);
          var bh = Math.min(day.h, Math.max(bo, bc) + span * (k === 1 ? 0.9 : 0.45));
          var bl = Math.max(day.l, Math.min(bo, bc) - span * (k === 2 ? 0.9 : 0.45));
          if (k === (isUp ? 2 : 1)) bh = day.h;
          if (k === (isUp ? 1 : 2)) bl = day.l;
          hourly.push({ o: bo, h: bh, l: bl, c: bc });
        }
      }
      return hourly;
    }

    // Fallback: 28 tight GBM candles via window.genBrownianCandles
    if (typeof root.genBrownianCandles === 'function') {
      return root.genBrownianCandles(28, {
        start: 0.972,
        end: 0.902,
        vol: 0.008,
        seed: 20221019,
        shocks: [
          { idx: 10, ret: -0.009 },
          { idx: 13, ret: -0.014 },
          { idx: 14, ret: -0.008 },
          { idx: 25, ret: -0.022 }
        ]
      });
    }

    var fb = [];
    var px = 0.972;
    var s = 20221019;
    for (var f = 0; f < 28; f++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      var r = ((s / 4294967296) - 0.52) * 0.014;
      var op = px;
      var cl = px * (1 + r);
      fb.push({ o: op, h: Math.max(op, cl) * 1.004, l: Math.min(op, cl) * 0.996, c: cl });
      px = cl;
    }
    return fb;
  }

  var DAYS = ['T-8', 'T-7', 'T-6', 'T-5', 'T-4', 'T-3', 'T-2'];

  root.SCENE_STUDIO['w-t6-roll-coupling'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var CANDLES = buildUnifiedT8ToT2Candles(data); // 28 tight 60-min bars aligned 1:1 to T-8..T-2!
    var pMinRaw = Infinity;
    var pMaxRaw = -Infinity;
    for (var ci = 0; ci < CANDLES.length; ci++) {
      if (CANDLES[ci].l < pMinRaw) pMinRaw = CANDLES[ci].l;
      if (CANDLES[ci].h > pMaxRaw) pMaxRaw = CANDLES[ci].h;
    }
    var minP = Math.floor((pMinRaw - 0.008) * 50) / 50;
    var maxP = Math.ceil((pMaxRaw + 0.008) * 50) / 50;
    if (maxP <= minP) { minP = 0.88; maxP = 0.99; }

    var W = 720;
    var H = 440;
    var keyframes = [
      { p: 0.00, cx: 360, cy: 220, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 220, zoom: 1.0 }
    ];

    var SUBTITLES = [
      { p0: 0.000, p1: 0.160, text: '先考察短视单期模型的局限：当前处于 $T\\text{-}6$，即强制展期前一日。单期模型仅优化当期风险，按 $0.25\\times$ 名义仓位（即底仓的 $25\\%$）买入旧合约，先支付 $1.15\\text{ bps}$ 交易成本（$1\\text{ bps} = 0.01\\%$）。' },
      { p0: 0.160, p1: 0.340, text: '次日即迎来 $T\\text{-}5$ 强制展期日（$r = 1$）：旧合约被迫清零并重新买入新合约，再次支付 $1.15\\text{ bps}$，连续两日额外付出双倍摩擦成本 $2.30\\text{ bps}$。' },
      { p0: 0.340, p1: 0.510, text: '如何将展期规则嵌入优化模型？核心在于跨期耦合方程 $x_{t+1} = (1 - r) \\odot x_t + u_{t+1}^+ - u_{t+1}^-$。常规非展期日 $r = 0$，$(1 - 0) \\cdot x_t = x_t$，当期持仓无缝延续至下一期，无展期成本。' },
      { p0: 0.510, p1: 0.660, text: '当到达 $T\\text{-}5$ 强制展期日时，指标切换为 $r = 1$，$(1 - 1) \\cdot x_t = 0$，当期旧仓 $x_t$ 即被切断归零，下一期 $x_{t+1}$ 必须通过 $u_{t+1}^+, u_{t+1}^-$ 重新支付成本建仓。' },
      { p0: 0.660, p1: 0.840, text: '引入两期前瞻优化后，模型为覆盖两期的 $10$ 日联合风险赋予 $w_{10\\text{d}} = 0.75$ 的串联权重，将两期交易成本纳入统一目标函数统筹权衡，从而在 $T\\text{-}6$ 自动跳过旧合约（$x_t = 0$）。' },
      { p0: 0.840, p1: 1.010, text: '待至 $T\\text{-}5$ 强制展期日，策略按 $0.25\\times$ 名义仓位一步建仓 $25\\%$ 新合约：右侧对比清晰显示，累计摩擦成本由 $2.30\\text{ bps}$ 降至 $1.15\\text{ bps}$，直接节省 $50\\%$。' }
    ];

    var state = root.createStudioStage(el, {
      height: H,
      duration: 12.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, W, H, keyframes, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // Guarded micro-shake impulses at T-5 gate slam (Act 1 p~0.19) and r=1 snap shut (Act 2 p~0.54)
        var shakeImp1 = p >= 0.17 && p <= 0.25 ? Math.sin(seg(p, 0.17, 0.25) * Math.PI) * 0.65 : 0;
        var shakeImp2 = p >= 0.52 && p <= 0.59 ? Math.sin(seg(p, 0.52, 0.59) * Math.PI) * 0.55 : 0;
        var shakeImp = Math.max(shakeImp1, shakeImp2);
        var shakeHandle = (shakeImp > 0.01 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 3.2, freq: 38 })
          : null;

        // =====================================================================
        // UNIFIED T-8..T-2 GEOMETRY (7 days × 60px = 420px; 4 tight 60-min bars/day)
        // =====================================================================
        var tlX = 56;
        var tlW = 420;
        var dayW = tlW / 7; // 60px per day

        function dayCenterX(di) {
          return tlX + (di + 0.5) * dayW;
        }
        function dayEdgeX(di) {
          return tlX + di * dayW;
        }

        var xT6 = dayCenterX(2);      // 206 (今天 T-6)
        var xGate = dayEdgeX(3);      // 236 (T-6 / T-5 强制换月墙!)
        var xT5 = dayCenterX(3);      // 266 (明天强制换月日 T-5)
        var xT4 = dayCenterX(4);      // 326 (T-4)

        var dayTicks = [];
        for (var di = 0; di < 7; di++) {
          dayTicks.push({
            norm: (di + 0.5) / 7,
            label: DAYS[di],
            highlight: di === 3,
            color: di === 2 ? C.ivory : (di === 3 ? C.spot : C.muted)
          });
        }

        // Act visibility weights (strict single focal point!)
        var act1DockP = seg(p, 0.34, 0.42);      // Act 1 docks & dims when Act 2 enters
        var act2EnterP = seg(p, 0.35, 0.43);     // Act 2 equation zooms to center
        var act2DockP = seg(p, 0.66, 0.74);      // Act 2 docks neatly above Act 3
        var act3EnterP = seg(p, 0.68, 0.76);     // Act 3 spotlight enters

        var alphaTopK = p < 0.34
          ? 0.95
          : (p < 0.66
            ? lerp(0.95, 0.20, easeInOutCubic(seg(p, 0.34, 0.42)))
            : lerp(0.20, 0.92, easeInOutCubic(seg(p, 0.66, 0.74))));

        // =====================================================================
        // UNIFIED TOP STRIP: Compact Real 510050 TV K-Line (T-8..T-2)
        // =====================================================================
        var kY = 26;
        var kH = 68;

        ctx.save();
        ctx.globalAlpha = alphaTopK;
        drawTag(ctx, '510050 真实K线', tlX, 13, { size: 10.5, color: C.title, align: 'left' });
        drawTag(ctx, '今天', xT6, 13, {
          size: 10.5,
          color: p >= 0.66 ? C.down : C.upSoft,
          align: 'center'
        });
        drawTag(ctx, '强制换月 r=1', xT5 + 14, 13, {
          size: 10.5,
          color: C.spot,
          align: 'center'
        });

        // Subtle T-5 rollover day tint + crisp T-5 boundary line at xGate (236) strictly inside K-line band
        ctx.fillStyle = 'rgba(247,183,49,0.12)';
        ctx.fillRect(xGate, kY, dayW, kH);
        ctx.strokeStyle = 'rgba(247,183,49,0.55)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 2]);
        ctx.beginPath();
        ctx.moveTo(xGate, kY);
        ctx.lineTo(xGate, kY + kH);
        ctx.stroke();
        ctx.setLineDash([]);

        drawOpenAxes(ctx, tlX, kY, tlW, kH, [
          { norm: 0.0, label: minP.toFixed(2) },
          { norm: 0.5, label: ((minP + maxP) * 0.5).toFixed(2) },
          { norm: 1.0, label: maxP.toFixed(2) }
        ], dayTicks);

        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, CANDLES, tlX, kY, tlW, kH, {
            minPrice: minP,
            maxPrice: maxP,
            gridLines: 0,
            highlightIdx: [12, 13, 14, 15],
            highlightColor: 'rgba(247,183,49,0.10)'
          });
        }

        // Top-only live timeline cursor (strictly inside kY..kY+kH, NEVER crosses T-5 tick or text!)
        var topDayPos;
        if (p < 0.34) {
          topDayPos = lerp(1.75, 3.85, easeInOutCubic(seg(p, 0.00, 0.32)));
        } else if (p < 0.66) {
          topDayPos = 3.0;
        } else {
          topDayPos = lerp(2.0, 4.35, easeInOutCubic(seg(p, 0.68, 0.94)));
        }
        var curTopX = tlX + (topDayPos + 0.5) * dayW;
        var curCol = p >= 0.66 ? C.spot : C.up;
        ctx.strokeStyle = curCol;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(curTopX, kY);
        ctx.lineTo(curTopX, kY + kH);
        ctx.stroke();
        ctx.fillStyle = curCol;
        ctx.beginPath();
        ctx.moveTo(curTopX, kY - 3);
        ctx.lineTo(curTopX + 4, kY + 2);
        ctx.lineTo(curTopX - 4, kY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Top-right compact status badge (stage indicator, zero clutter)
        ctx.save();
        var actLabel = p < 0.34 ? '阶段 1 · 短视陷阱' : (p < 0.66 ? '阶段 2 · 开关方程' : '阶段 3 · 前瞻破局');
        var actColor = p < 0.34 ? C.up : (p < 0.66 ? C.ivory : C.spot);
        drawTag(ctx, actLabel, 612, 58, {
          size: 12,
          color: actColor,
          align: 'center',
          pill: true
        });
        ctx.restore();

        // =====================================================================
        // RIGHT FEE AXIS GEOMETRY (Shared cleanly between Act 1 and Act 3)
        // =====================================================================
        var fmX = 536;
        var fmY = 172;
        var fmW = 154;
        var fmH = 202;
        var maxBps = 2.60;
        var colW = 42;
        var myoX = fmX + fmW * 0.28; // 579
        var twoX = fmX + fmW * 0.74; // 650

        function bpsToY(val) {
          return fmY + fmH - (val / maxBps) * fmH;
        }

        // =====================================================================
        // ACT 1 (p = 0.00..0.34): 短视单期陷阱 — 买旧约 1.15 + 换月重买 1.15 = 2.30 bps ✕
        // Uses tweenTransform to smoothly dock & dim <= 0.16 during Act 2!
        // =====================================================================
        if (p < 0.66) {
          var a1FullRect = { x: tlX, y: 172, w: tlW, h: 202 };
          var a1DockRect = { x: tlX, y: 184, w: tlW, h: 170 };
          var a1Alpha = p < 0.34 ? 1.0 : lerp(1.0, 0.06, easeInOutCubic(act1DockP));

          safeTween(ctx, act1DockP, a1FullRect, a1DockRect, function (c, rect) {
            c.save();
            c.globalAlpha = a1Alpha;

            var trY = rect.y;
            var trH = rect.h;
            var trBase = trY + trH;
            var barW = 36;
            // Exact Y-axis alignment: 25% tick sits at norm = 0.76 so 25% bars hit the EXACT 25% line!
            var norm25 = 0.76;
            var fullBarH = trH * norm25;

            drawTag(c, '短视单期（只看今天）', rect.x, trY - 18, {
              size: 11.5, color: C.up, align: 'left'
            });

            drawOpenAxes(c, rect.x, trY, rect.w, trH, [
              { norm: 0.0, label: '0%' },
              { norm: norm25 * 0.5, label: '12.5%' },
              { norm: norm25, label: '25%' }
            ], dayTicks);

            // Beat 1a: T-6 bar rises to 25% 旧合约
            var pOpen = easeOutCubic(seg(p, 0.02, 0.13));
            var pGateSlam = easeOutCubic(seg(p, 0.16, 0.22));
            var pCollapse = easeInOutCubic(seg(p, 0.20, 0.28));
            var pRebuy = easeOutCubic(seg(p, 0.22, 0.31));

            // T-6 old contract bar (rises, then collapses to 0 when T-5 r=1 gate slams!)
            var oldH = fullBarH * pOpen * (1 - pCollapse * 0.94);
            if (pOpen > 0.01) {
              // Dashed ghost showing the wiped-out 25% bar during collapse
              if (pCollapse > 0.05) {
                c.save();
                c.setLineDash([4, 3]);
                c.strokeStyle = 'rgba(239,83,80,0.45)';
                c.lineWidth = 1.2;
                c.strokeRect(xT6 - barW * 0.5, trBase - fullBarH, barW, fullBarH);
                c.setLineDash([]);
                c.restore();
              }
              if (oldH > 1.5) {
                c.fillStyle = 'rgba(239,83,80,0.34)';
                c.strokeStyle = C.up;
                c.lineWidth = 1.6;
                c.fillRect(xT6 - barW * 0.5, trBase - oldH, barW, oldH);
                c.strokeRect(xT6 - barW * 0.5, trBase - oldH, barW, oldH);
              }
              if (pCollapse < 0.45) {
                drawTag(c, '25% 旧约', xT6, trBase - fullBarH - 13, {
                  size: 10.5, color: C.upSoft, align: 'center', pill: true
                });
              } else {
                drawTag(c, '旧约清零', xT6, trBase - fullBarH - 13, {
                  size: 10.5, color: C.upSoft, align: 'center', pill: true
                });
                // Crisp downward collapse arrow inside ghost bar
                c.strokeStyle = C.up;
                c.lineWidth = 1.8;
                c.beginPath();
                c.moveTo(xT6, trBase - fullBarH + 14);
                c.lineTo(xT6, trBase - 14);
                c.stroke();
                drawArrowHead(c, xT6, trBase - fullBarH + 14, xT6, trBase - 12, 6, C.up);
              }
            }

            // Amber T-5 Forced Roll Gate (r = 1) slamming down at xGate (236)
            if (pGateSlam > 0.01) {
              var gateTop = trY + 12;
              var gateCurY = lerp(gateTop, trBase, pGateSlam);
              c.save();
              c.strokeStyle = C.spot;
              c.lineWidth = 3.2;
              c.beginPath();
              c.moveTo(xGate, gateTop);
              c.lineTo(xGate, gateCurY);
              c.stroke();

              // Gate cap tag strictly ABOVE gate line
              drawTag(c, 'r=1 强制换月', xGate + 4, trY - 2, {
                size: 10, color: C.spot, align: 'center', pill: true
              });
              c.restore();

              // Impact flash when gate hits baseline
              var flash1P = seg(p, 0.17, 0.28);
              if (flash1P > 0 && flash1P < 1 && a1Alpha > 0.5) {
                safeImpactFlash(c, xGate, trBase - fullBarH * 0.5, 42, flash1P, { color: '#f7b731', sparks: 8 });
              }
            }

            // Forced re-buy 25% 新合约 at T-5 & T-4
            if (pRebuy > 0.01) {
              var newH = fullBarH * pRebuy;
              c.fillStyle = 'rgba(239,83,80,0.44)';
              c.strokeStyle = C.upSoft;
              c.lineWidth = 1.6;
              c.fillRect(xT5 - barW * 0.5, trBase - newH, barW, newH);
              c.strokeRect(xT5 - barW * 0.5, trBase - newH, barW, newH);

              var t4H = fullBarH * easeOutCubic(seg(p, 0.25, 0.33));
              if (t4H > 1.5) {
                c.fillStyle = 'rgba(239,83,80,0.22)';
                c.strokeStyle = 'rgba(239,83,80,0.75)';
                c.fillRect(xT4 - barW * 0.5, trBase - t4H, barW, t4H);
                c.strokeRect(xT4 - barW * 0.5, trBase - t4H, barW, t4H);
              }
              if (pRebuy > 0.45) {
                drawTag(c, '25% 新约', xT5 + 30, trBase - fullBarH - 13, {
                  size: 10.5, color: C.upSoft, align: 'center', pill: true
                });
              }
            }

            // Flying Coin 1: -1.15 bps (买旧约) from T-6 -> Right Fee Counter
            var coin1Fly = seg(p, 0.08, 0.17);
            if (coin1Fly > 0 && coin1Fly < 0.98 && a1Alpha > 0.5) {
              var c1Pt = quadPoint(xT6, trBase - fullBarH * 0.6, 390, trY + 18, myoX, bpsToY(0.65), easeInOutCubic(coin1Fly));
              drawFeeCoin(c, c1Pt.x, c1Pt.y, '-1.15 买旧', 'rgba(239,83,80,0.88)', C.upSoft, Math.sin(coin1Fly * Math.PI) * 1.4);
            }

            // Flying Coin 2: -1.15 bps (换月重买) from T-5 -> Right Fee Counter
            var coin2Fly = seg(p, 0.22, 0.30);
            if (coin2Fly > 0 && coin2Fly < 0.98 && a1Alpha > 0.5) {
              var c2Pt = quadPoint(xT5, trBase - fullBarH * 0.6, 428, trY + 14, myoX, bpsToY(1.85), easeInOutCubic(coin2Fly));
              drawFeeCoin(c, c2Pt.x, c2Pt.y, '-1.15 重买', 'rgba(220,38,38,0.92)', C.upSoft, Math.sin(coin2Fly * Math.PI) * 1.4);
            }

            // Right Fee Counter during Act 1 (cleanly dims with Act 1 in Act 2)
            drawTag(c, '累计手续费 (bps)', fmX + fmW * 0.5, fmY - 18, {
              size: 11, color: C.title, align: 'center'
            });
            drawOpenAxes(c, fmX, fmY, fmW, fmH, [
              { norm: 0.0, label: '0.00' },
              { norm: 1.15 / maxBps, label: '1.15', dashed: true, color: C.muted, lineColor: 'rgba(148,163,184,0.25)' },
              { norm: 2.30 / maxBps, label: '2.30', dashed: true, color: C.up, lineColor: 'rgba(239,83,80,0.34)' }
            ], [
              { norm: 0.28, label: '短视', color: C.up, mono: false },
              { norm: 0.74, label: '两期', color: C.muted, mono: false }
            ]);

            var fee1 = 1.15 * easeOutCubic(seg(p, 0.11, 0.18));
            var fee2 = 1.15 * easeOutCubic(seg(p, 0.25, 0.32));
            var feeTot = fee1 + fee2;
            if (fee1 > 0.01) {
              var y1 = bpsToY(fee1);
              c.fillStyle = 'rgba(239,83,80,0.58)';
              c.strokeStyle = C.up;
              c.lineWidth = 1.5;
              c.fillRect(myoX - colW * 0.5, y1, colW, (fmY + fmH) - y1);
              c.strokeRect(myoX - colW * 0.5, y1, colW, (fmY + fmH) - y1);
            }
            if (fee2 > 0.01) {
              var y2 = bpsToY(feeTot);
              var yMid = bpsToY(fee1);
              c.fillStyle = 'rgba(220,38,38,0.88)';
              c.strokeStyle = C.upSoft;
              c.lineWidth = 1.5;
              c.fillRect(myoX - colW * 0.5, y2, colW, yMid - y2);
              c.strokeRect(myoX - colW * 0.5, y2, colW, yMid - y2);
              if (fee2 > 0.8) {
                drawTag(c, '+1.15', myoX, (y2 + yMid) * 0.5, { size: 10, color: C.ivory, mono: true });
              }
            }
            if (feeTot > 0.1) {
              var badgeTxt = fee2 > 0.6 ? '2.30 ✕' : feeTot.toFixed(2);
              drawTag(c, badgeTxt, myoX, bpsToY(feeTot) - 13, {
                size: 11, color: C.upSoft, mono: true, weight: 'bold', pill: true
              });
            }
            // Impact flash on double-fee landing
            var feeFlashP = seg(p, 0.27, 0.34);
            if (feeFlashP > 0 && feeFlashP < 1 && a1Alpha > 0.5) {
              safeImpactFlash(c, myoX, bpsToY(2.30), 34, feeFlashP, { color: '#ef5350', sparks: 8 });
            }

            c.restore();
          });
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.66): HUGE Center-Stage Coupling Switch Equation!
        // Smoothly docks above Act 3 (alpha = 0.25) via window.tweenTransform!
        // =====================================================================
        if (p >= 0.34) {
          var eqCenterRect = { x: 110, y: 174, w: 500, h: 48 };
          var eqDockRect = { x: 190, y: 120, w: 340, h: 24 };
          var eqDockT = act2DockP;
          var eqEnterA = easeOutCubic(act2EnterP);

          safeTween(ctx, eqDockT, eqCenterRect, eqDockRect, function (c, rect, dockEase) {
            var cx = rect.x + rect.w * 0.5;
            var cy = rect.y + rect.h * 0.5;
            var fontSize = lerp(18.5, 11.0, dockEase);
            var eqAlpha = eqEnterA * lerp(1.0, 0.25, dockEase);

            c.save();
            c.globalAlpha = eqAlpha;
            drawMathSafe(c, '$x_{t+1} = (1 - r) \\odot x_t + u_{t+1}^+ - u_{t+1}^-$', cx, cy, {
              size: fontSize,
              color: dockEase > 0.5 ? C.title : C.ivory,
              align: 'center',
              pill: true
            });
            c.restore();
          });

          // Center-stage physical switch diagram (visible ONLY during Act 2!)
          var swAlpha = eqEnterA * (1 - easeInOutCubic(seg(p, 0.65, 0.72)));
          if (swAlpha > 0.01) {
            ctx.save();
            ctx.globalAlpha = swAlpha;

            // Term micro-annotations cleanly BELOW the formula (y = 232)
            var flipP = easeInOutCubic(seg(p, 0.50, 0.55)); // 0 -> r=0 (平时), 1 -> r=1 (换月)
            var isRoll = flipP > 0.5;

            drawTag(ctx, '第2期仓位', 198, 232, { size: 10.5, color: C.title });
            drawTag(ctx, '换月开关', 298, 232, { size: 10.5, color: isRoll ? C.spot : C.down });
            drawTag(ctx, '当期旧仓', 382, 232, { size: 10.5, color: C.fut });
            drawTag(ctx, '新增买卖', 484, 232, { size: 10.5, color: C.upSoft });

            // Physical Toggle Switch Pill (r = 0 平时  <-->  r = 1 换月) at y = 272
            var swX = 360;
            var swY = 272;
            var swW = 192;
            var swH = 26;
            ctx.fillStyle = 'rgba(30,41,59,0.90)';
            ctx.strokeStyle = isRoll ? C.spot : C.down;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(swX - swW * 0.5, swY - swH * 0.5, swW, swH, 13);
            ctx.fill();
            ctx.stroke();

            // Sliding glowing thumb
            var thumbX = lerp(swX - 46, swX + 46, flipP);
            ctx.fillStyle = isRoll ? 'rgba(247,183,49,0.28)' : 'rgba(38,166,154,0.30)';
            ctx.strokeStyle = isRoll ? C.spot : C.down;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(thumbX - 46, swY - 11, 92, 22, 11);
            ctx.fill();
            ctx.stroke();

            drawTag(ctx, 'r=0 平时', swX - 46, swY, {
              size: 11, color: !isRoll ? C.down : C.muted, weight: 'bold'
            });
            drawTag(ctx, 'r=1 换月', swX + 46, swY, {
              size: 11, color: isRoll ? C.spot : C.muted, weight: 'bold'
            });

            // Physical Signal Conduit: Left (x_1 = 25%) ---> Gate (x=360) ---> Right (x_2)
            var pipeY = 330;
            var leftX = 144;
            var rightX = 576;

            // Left source block (x_1 = 25%)
            ctx.fillStyle = 'rgba(56,189,248,0.18)';
            ctx.strokeStyle = C.fut;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(leftX - 56, pipeY - 22, 112, 44, 8);
            ctx.fill();
            ctx.stroke();
            drawMathSafe(ctx, '$x_t = 25\\%$', leftX, pipeY - 6, { size: 12.5, color: C.ivory, align: 'center' });
            drawTag(ctx, '当期旧仓', leftX, pipeY + 12, { size: 10, color: C.fut });

            // Left conduit pipe (leftX+56 .. 340)
            ctx.strokeStyle = isRoll ? C.spot : C.down;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(leftX + 56, pipeY);
            ctx.lineTo(340, pipeY);
            ctx.stroke();

            // Flowing beads on incoming left pipe
            for (var lb = 0; lb < 3; lb++) {
              var lu = (p * 3.8 + lb / 3) % 1.0;
              var lbx = lerp(leftX + 62, 336, lu);
              ctx.fillStyle = C.ivory;
              ctx.beginPath();
              ctx.arc(lbx, pipeY, 3.2, 0, Math.PI * 2);
              ctx.fill();
            }

            // CENTER PHYSICAL GATE VALVE at (360, pipeY)
            // When r=0: open horizontal emerald bridge; when r=1: slammed vertical amber wall!
            var gateClose = flipP;
            if (gateClose < 0.5) {
              // Open emerald bridge across 340..380
              ctx.strokeStyle = C.down;
              ctx.lineWidth = 4.0;
              ctx.beginPath();
              ctx.moveTo(340, pipeY);
              ctx.lineTo(380, pipeY);
              ctx.stroke();

              // Outgoing emerald conduit (380 .. rightX-64)
              ctx.strokeStyle = C.down;
              ctx.lineWidth = 3.2;
              ctx.beginPath();
              ctx.moveTo(380, pipeY);
              ctx.lineTo(rightX - 64, pipeY);
              ctx.stroke();
              drawArrowHead(ctx, 380, pipeY, rightX - 60, pipeY, 8, C.down);

              // Flowing emerald beads straight into Day 2!
              for (var rb = 0; rb < 3; rb++) {
                var ru = (p * 3.8 + rb / 3) % 1.0;
                var rbx = lerp(384, rightX - 70, ru);
                ctx.fillStyle = C.down;
                ctx.beginPath();
                ctx.arc(rbx, pipeY, 3.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = C.ivory;
                ctx.lineWidth = 1.0;
                ctx.stroke();
              }

              // Right receiver: Seamless inheritance!
              ctx.fillStyle = 'rgba(38,166,154,0.20)';
              ctx.strokeStyle = C.down;
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.roundRect(rightX - 58, pipeY - 22, 120, 44, 8);
              ctx.fill();
              ctx.stroke();
              drawTag(ctx, '旧仓无缝继承', rightX + 2, pipeY - 6, { size: 11.5, color: C.ivory });
              drawTag(ctx, '换月费 0 bps', rightX + 2, pipeY + 12, { size: 10, color: C.down });
            } else {
              // Slammed vertical amber shutter severing the flow!
              var shutH = lerp(6, 54, seg(flipP, 0.5, 1.0));
              ctx.fillStyle = 'rgba(247,183,49,0.32)';
              ctx.strokeStyle = C.spot;
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.roundRect(352, pipeY - shutH * 0.5, 16, shutH, 4);
              ctx.fill();
              ctx.stroke();

              // Severed dashed dead conduit on right (zero inheritance)
              ctx.setLineDash([4, 4]);
              ctx.strokeStyle = 'rgba(239,83,80,0.45)';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(374, pipeY);
              ctx.lineTo(rightX - 62, pipeY);
              ctx.stroke();
              ctx.setLineDash([]);

              // Red X mark on severed conduit
              var mx = 442;
              ctx.strokeStyle = C.up;
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(mx - 7, pipeY - 7);
              ctx.lineTo(mx + 7, pipeY + 7);
              ctx.moveTo(mx + 7, pipeY - 7);
              ctx.lineTo(mx - 7, pipeY + 7);
              ctx.stroke();

              // Right receiver: Wiped to 0 -> must pay u^+ again!
              ctx.fillStyle = 'rgba(239,83,80,0.18)';
              ctx.strokeStyle = C.up;
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.roundRect(rightX - 58, pipeY - 22, 120, 44, 8);
              ctx.fill();
              ctx.stroke();
              drawTag(ctx, '旧仓强制归零', rightX + 2, pipeY - 6, { size: 11.5, color: C.upSoft });
              drawTag(ctx, '重买再付 1.15', rightX + 2, pipeY + 12, { size: 10, color: C.up });

              // Snap-shut impact flash right on the gate!
              var snapFlashP = seg(p, 0.52, 0.62);
              if (snapFlashP > 0 && snapFlashP < 1) {
                safeImpactFlash(ctx, 360, pipeY, 46, snapFlashP, { color: '#f7b731', sparks: 10 });
              }
            }

            // Live algebraic evaluation right below gate (y = 388)
            var evalExpr = isRoll
              ? '$(1 - 1) \\cdot x_t = 0 \\;\\Rightarrow\\; \\text{当期旧仓归零}$'
              : '$(1 - 0) \\cdot x_t = x_t \\;\\Rightarrow\\; \\text{旧仓无缝延续}$';
            drawMathSafe(ctx, evalExpr, 360, 388, {
              size: 13.5,
              color: isRoll ? C.spot : C.down,
              align: 'center',
              pill: true
            });

            ctx.restore();
          }
        }

        // =====================================================================
        // ACT 3 (p = 0.66..1.00): 两期前瞻破局 — 跳过旧约，一步买新约，立省 50% ✓
        // =====================================================================
        if (p >= 0.66) {
          var a3Alpha = easeOutCubic(act3EnterP);
          var pVault = easeInOutCubic(seg(p, 0.70, 0.82));
          var pNewBar = easeOutBack(seg(p, 0.76, 0.86));
          var pDuel = easeOutCubic(seg(p, 0.815, 0.905));
          var pSave = easeOutCubic(seg(p, 0.86, 0.95));

          ctx.save();
          ctx.globalAlpha = a3Alpha;

          var trY3 = 172;
          var trH3 = 202;
          var trBase3 = trY3 + trH3;
          // Exact Y-axis alignment matching Act 1: 25% tick at norm = 0.76 so 25% bars hit the EXACT 25% line!
          var norm25_3 = 0.76;
          var fullBarH3 = trH3 * norm25_3;

          // Clean Act 3 header + horizon weight formula
          drawTag(ctx, '两期前瞻', tlX, trY3 - 18, { size: 11.5, color: C.spot, align: 'left' });
          drawMathSafe(ctx, '$w_{5\\text{d}}=0.25,\\;w_{10\\text{d}}=0.75$', 276, trY3 - 18, {
            size: 11, color: C.spot, align: 'center'
          });

          drawOpenAxes(ctx, tlX, trY3, tlW, trH3, [
            { norm: 0.0, label: '0%' },
            { norm: norm25_3 * 0.5, label: '12.5%' },
            { norm: norm25_3, label: '25%' }
          ], dayTicks);

          // Visible T-5 amber wall (r=1) pinned at the EXACT SAME xGate (236) as Act 1!
          // Wall dashed line is physically broken around the opaque #0b0f19 pill so ZERO pixels slice '1'!
          var wallTop3 = trBase3 - fullBarH3 * 0.78;
          var wallLblY = wallTop3 + 32;
          ctx.save();
          ctx.strokeStyle = 'rgba(247,183,49,0.82)';
          ctx.lineWidth = 2.6;
          ctx.setLineDash([5, 3]);
          ctx.beginPath();
          ctx.moveTo(xGate, wallTop3);
          ctx.lineTo(xGate, wallLblY - 12);
          ctx.moveTo(xGate, wallLblY + 12);
          ctx.lineTo(xGate, trBase3);
          ctx.stroke();
          ctx.setLineDash([]);
          drawTag(ctx, 'r=1 墙', xGate, wallLblY, {
            size: 9.5, color: C.spot, align: 'center', pill: true, pillBg: '#0b0f19'
          });
          ctx.restore();

          // T-6 skipped hollow ghost bar (x_1 = 0 · 跳过旧约), exact height = 25% tick line
          var xGhost = xT6 - 6; // 200 (186..214, clears r=1 墙 pill at 215..257!)
          var barWGhost = 28;
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = C.down;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(xGhost - barWGhost * 0.5, trBase3 - fullBarH3, barWGhost, fullBarH3);
          ctx.setLineDash([]);
          drawMathSafe(ctx, '$x_t=0$', xGhost - 8, trBase3 - 44, {
            size: 10.5, color: C.down, align: 'center', pill: true
          });
          drawTag(ctx, '跳过旧约', xGhost - 8, trBase3 - 22, {
            size: 10, color: C.down, align: 'center', pill: true
          });
          ctx.restore();

          // Glowing Golden Vaulting Arc jumping OVER the T-5 r=1 wall (xGate=236) into 25% 新合约!
          var xNew1 = xGate + 42; // 278 (262..294, clears r=1 墙 pill at 215..257!)
          var xNew2 = xT4;        // 326 (310..342, exact T-4 center)
          var barWGold = 32;
          var arcX0 = xGhost;
          var arcY0 = trBase3 - 66;
          var arcCX = xGate;
          var arcCY = trY3 + 4;
          var arcX1 = xNew1;
          var arcY1 = trBase3 - fullBarH3;

          if (pVault > 0.01) {
            ctx.save();
            ctx.strokeStyle = C.spotGlow;
            ctx.lineWidth = 9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            var aSteps = 36;
            var aMax = Math.max(1, Math.floor(aSteps * pVault));
            for (var as = 0; as <= aMax; as++) {
              var au = as / aSteps;
              var apt = quadPoint(arcX0, arcY0, arcCX, arcCY, arcX1, arcY1, au);
              if (as === 0) ctx.moveTo(apt.x, apt.y);
              else ctx.lineTo(apt.x, apt.y);
            }
            ctx.stroke();

            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 2.8;
            ctx.stroke();

            // Leading arrowhead
            if (pVault > 0.15) {
              var uT = aMax / aSteps;
              var uP = Math.max(0, uT - 0.06);
              var pP = quadPoint(arcX0, arcY0, arcCX, arcCY, arcX1, arcY1, uP);
              var pT = quadPoint(arcX0, arcY0, arcCX, arcCY, arcX1, arcY1, uT);
              drawArrowHead(ctx, pP.x, pP.y, pT.x, pT.y, 7.5, C.spot);
            }

            // Golden weight beads streaming across arc into Period 2
            for (var gb = 0; gb < 4; gb++) {
              var gu = ((p * 2.6 + gb * 0.25) % 1.0) * pVault;
              var gpt = quadPoint(arcX0, arcY0, arcCX, arcCY, arcX1, arcY1, gu);
              ctx.fillStyle = C.ivory;
              ctx.beginPath();
              ctx.arc(gpt.x, gpt.y, 3.0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = C.spot;
              ctx.lineWidth = 1.4;
              ctx.stroke();
            }
            ctx.restore();
          }

          // Period 2 golden bars: 25% 新合约 reaching EXACT 25% Y-axis line & seamless T-4 carry
          if (pNewBar > 0.01) {
            var hGold = Math.min(fullBarH3, fullBarH3 * pNewBar);
            ctx.fillStyle = 'rgba(247,183,49,0.36)';
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.8;
            ctx.fillRect(xNew1 - barWGold * 0.5, trBase3 - hGold, barWGold, hGold);
            ctx.strokeRect(xNew1 - barWGold * 0.5, trBase3 - hGold, barWGold, hGold);

            var hCarry = fullBarH3 * easeOutCubic(seg(p, 0.82, 0.90));
            if (hCarry > 1.5) {
              ctx.fillStyle = 'rgba(247,183,49,0.20)';
              ctx.strokeStyle = 'rgba(247,183,49,0.78)';
              ctx.fillRect(xNew2 - barWGold * 0.5, trBase3 - hCarry, barWGold, hCarry);
              ctx.strokeRect(xNew2 - barWGold * 0.5, trBase3 - hCarry, barWGold, hCarry);
            }
            if (pNewBar > 0.5) {
              drawTag(ctx, '一步买新约 25%', (xNew1 + xNew2) * 0.5, trBase3 - fullBarH3 - 15, {
                size: 10.5, color: C.spot, align: 'center', pill: true
              });
            }
          }

          // Single golden Fee Coin (-1.15 bps) arcs high over and settles cleanly BEFORE Lookahead column rises (ZERO collision with bar top!)
          var gCoinFly = seg(p, 0.74, 0.815);
          if (gCoinFly > 0 && gCoinFly < 0.98) {
            var gcPt = quadPoint(xNew1, trBase3 - fullBarH3 * 0.65, 455, trY3 - 6, twoX, bpsToY(1.55), easeInOutCubic(gCoinFly));
            drawFeeCoin(ctx, gcPt.x, gcPt.y, '-1.15 仅1次', 'rgba(247,183,49,0.92)', C.ivory, Math.sin(gCoinFly * Math.PI) * 1.35);
          }

          // ===================================================================
          // FINAL SIDE-BY-SIDE 2-BAR FEE DUEL (短视 2.30 vs 两期前瞻 1.15 + 省 50% ✓)
          // ===================================================================
          drawTag(ctx, '手续费对决 (bps)', fmX + fmW * 0.5, fmY - 18, {
            size: 11, color: C.title, align: 'center'
          });
          drawOpenAxes(ctx, fmX, fmY, fmW, fmH, [
            { norm: 0.0, label: '0.00' },
            { norm: 1.15 / maxBps, label: '1.15', dashed: true, color: C.spot, lineColor: 'rgba(247,183,49,0.34)' },
            { norm: 2.30 / maxBps, label: '2.30', dashed: true, color: C.up, lineColor: 'rgba(239,83,80,0.30)' }
          ], [
            { norm: 0.28, label: '短视', color: 'rgba(239,83,80,0.75)', mono: false },
            { norm: 0.74, label: '两期前瞻', color: C.spot, mono: false }
          ]);

          // Left column: Crimson 短视 2.30 bps (recessed slightly so gold + emerald own focus)
          var y230 = bpsToY(2.30);
          ctx.save();
          ctx.globalAlpha *= 0.52;
          ctx.fillStyle = 'rgba(220,38,38,0.78)';
          ctx.strokeStyle = C.upSoft;
          ctx.lineWidth = 1.4;
          ctx.fillRect(myoX - colW * 0.5, y230, colW, (fmY + fmH) - y230);
          ctx.strokeRect(myoX - colW * 0.5, y230, colW, (fmY + fmH) - y230);
          drawTag(ctx, '2.30', myoX, y230 - 12, { size: 10.5, color: C.upSoft, mono: true, pill: true });
          ctx.restore();

          // Right column: Bright Golden 两期前瞻 1.15 bps
          var goldVal = 1.15 * pDuel;
          if (goldVal > 0.01) {
            var yGold = bpsToY(goldVal);
            ctx.fillStyle = 'rgba(247,183,49,0.58)';
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.8;
            ctx.fillRect(twoX - colW * 0.5, yGold, colW, (fmY + fmH) - yGold);
            ctx.strokeRect(twoX - colW * 0.5, yGold, colW, (fmY + fmH) - yGold);
            drawTag(ctx, goldVal.toFixed(2), twoX, yGold - 12, {
              size: 11, color: C.spot, mono: true, weight: 'bold', pill: true
            });
          }

          // Emerald Compression Bracket (省 50% ✓) + celebratory drawImpactFlash lock!
          if (pSave > 0.01) {
            var yLo = bpsToY(1.15);
            var yArrowEnd = lerp(y230 + 6, yLo - 26, pSave);
            ctx.save();
            ctx.globalAlpha *= pSave;
            ctx.fillStyle = 'rgba(38,166,154,0.14)';
            ctx.fillRect(twoX - colW * 0.5, y230, colW, yLo - y230);
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = C.down;
            ctx.lineWidth = 1.3;
            ctx.strokeRect(twoX - colW * 0.5, y230, colW, yLo - y230);
            ctx.setLineDash([]);

            ctx.strokeStyle = C.down;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(twoX, y230 + 6);
            ctx.lineTo(twoX, yArrowEnd);
            ctx.stroke();
            drawArrowHead(ctx, twoX, y230 + 6, twoX, yArrowEnd + 2, 6.5, C.down);

            drawTag(ctx, '省 50% ✓', twoX, (y230 + yLo - 18) * 0.5, {
              size: 11, color: C.down, weight: 'bold', pill: true
            });
            ctx.restore();

            var saveFlashP = seg(p, 0.86, 0.96);
            if (saveFlashP > 0 && saveFlashP < 1) {
              safeImpactFlash(ctx, twoX, (y230 + yLo - 18) * 0.5, 36, saveFlashP, { color: '#26a69a', sparks: 8 });
            }
          }

          ctx.restore();
        }

        if (shakeHandle && typeof shakeHandle.restore === 'function') {
          shakeHandle.restore(ctx);
        }
        cam.reset(ctx);
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
