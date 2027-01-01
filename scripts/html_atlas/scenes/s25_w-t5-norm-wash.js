/**
 * Scene 25 (#w-t5-norm-wash): t-5 事前标尺归一化与防稀释机制
 * 3-Act, 24.0s Mathematical Documentary Cinema (780x440, #060910, click-to-pause)
 *
 * Act 1 (0.000..0.340): On a 30-day K-line (D71..D95 calm + D96..D100 -10.0% crash),
 *   extract two physical rulers sharing the price scale: locked pre-event gold ruler
 *   sigma_{t-5} = 2.0% vs post-crash inflated red ruler sigma_t = 8.0%.
 * Act 2 (0.340..0.680): Measure r / sigma by stacking unit blocks against the fixed -10.0% drop:
 *   bloated 8.0% red ruler fits only 1.25 blocks (diluting the tail), whereas locked 2.0% gold
 *   ruler stacks 5 full blocks (z = -5.0 sigma) without lookahead leakage.
 * Act 3 (0.680..1.010): Real scenario #28 (510880 2022-10-24..28, r_5 = -4.99%) divided by its
 *   pre-event 2.09% gold ruler stacks 2.39 blocks (z = -2.39), packs into a 3-band same-day
 *   slice (z_{spot}, z_{50}, Delta ln IV) and drops into slot #28 of the 500-day pool.
 *
 * Registers: window.SCENE_STUDIO['w-t5-norm-wash']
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
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.42)',
    gold: '#f7b731',
    goldBright: '#fde68a',
    red: '#ef5350',
    teal: '#26a69a',
    cyan: '#38bdf8',
    purple: '#c084fc',
    muted: '#64748b',
    slate: '#94a3b8',
    ivory: '#f8fafc'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '设第 $96\\text{--}100$ 日突发 $-10.0\\%$ 暴跌。站在第 $95$ 日收盘（事件发生前），因果 EWMA 事前标尺锁定为 $\\sigma_{t-5}=2.0\\%$（金尺）；若等到第 $100$ 日事后再量，标尺已被推高至 $\\sigma_t=8.0\\%$（红尺）。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '将同一根 $-10.0\\%$ 跌幅柱按 $r/\\sigma$ 逐块切分，事后红尺仅能装下 $1.25$ 块（将 $-5\\sigma$ 黑天鹅稀释为普通波动），而事前金尺整整叠出 $5$ 块，精确保留 $z=-5.0\\sigma$ 极端尾部冲击。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '代入真实历史情景 $\\#28$（$510880$ 跌 $-4.99\\%$），事前金尺 $\\sigma_{\\text{ex-ante}}=2.09\\%$ 叠出 $z=-2.39\\sigma$，与同日 $510050$ 残差 $-2.69$ 及隐波冲击 $+0.154$ 共同封装入 $500$ 日池第 $28$ 号槽位。'
    }
  ];

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(p, a, b) { return b <= a ? (p >= b ? 1 : 0) : clamp01((p - a) / (b - a)); }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }
  function easeInOutCubic(t) { var x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  function setDash(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr || []);
  }

  function rgba(hex, a) {
    var h = hex.replace('#', '');
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + clamp01(a).toFixed(3) + ')';
  }

  function drawPill(ctx, x, y, w, h, borderCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01 || w <= 0.5 || h <= 0.5) return;
    var r = Math.min(8, w * 0.5, h * 0.5);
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
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    ctx.strokeStyle = borderCol || 'rgba(148,163,184,0.38)';
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.restore();
  }

  function drawText(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, o);
    }
    drawText(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    return null;
  }

  function drawUnitBlock(ctx, x, y, w, h, color, label, alpha, labelSize) {
    if (w <= 0.5 || h <= 0.5 || alpha <= 0.01) return;
    var r = Math.min(3, w * 0.4, h * 0.4);
    ctx.save();
    ctx.globalAlpha *= alpha;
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
    ctx.fillStyle = rgba(color, 0.24);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (label && h >= 14) {
      drawText(ctx, label, x + w * 0.5, y + h * 0.5, { size: labelSize || 12, color: color, mono: true });
    }
    ctx.restore();
  }

  function drawPadlock(ctx, x, y, color, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = C.pillBg;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y - 2, 2.7, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(x - 3.6, y - 1, 7.2, 5.4);
    ctx.restore();
  }

  function drawCaliper(ctx, x, yTop, yBot, color, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x + 9, yTop);
    ctx.lineTo(x, yTop);
    ctx.lineTo(x, yBot);
    ctx.lineTo(x + 9, yBot);
    ctx.stroke();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-t5-norm-wash'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var S28 = {
      id: 28,
      r5: -0.049865, sigma: 0.020855, z: -2.3911, z50: -2.6873, dlogIV: 0.1537,
      c0: 2.904744,
      ohlc: [
        { o: 2.906314, h: 2.917175, l: 2.829704, c: 2.844035 },
        { o: 2.851718, h: 2.868175, l: 2.812731, c: 2.824411 },
        { o: 2.843683, h: 2.855040, l: 2.791276, c: 2.805205 },
        { o: 2.815056, h: 2.829381, l: 2.806062, c: 2.817548 },
        { o: 2.819468, h: 2.831276, l: 2.752938, c: 2.763451 }
      ]
    };
    var fhs = data && data.fhs_6scenarios_real;
    if (fhs && Array.isArray(fhs.scenarios)) {
      for (var si = 0; si < fhs.scenarios.length; si++) {
        var sc = fhs.scenarios[si];
        if (sc && sc.idx_in_pool === 28) {
          if (typeof sc.r5_spot === 'number') S28.r5 = sc.r5_spot;
          if (typeof sc.sigma_ex_spot === 'number') S28.sigma = sc.sigma_ex_spot;
          if (typeof sc.z_spot === 'number') S28.z = sc.z_spot;
          if (typeof sc.z_50 === 'number') S28.z50 = sc.z_50;
          if (typeof sc.dlog_iv === 'number') S28.dlogIV = sc.dlog_iv;
          if (typeof sc.c0_spot === 'number') S28.c0 = sc.c0_spot;
          if (Array.isArray(sc.closes_spot) && sc.closes_spot.length === 5 &&
              Array.isArray(sc.opens_spot) && Array.isArray(sc.highs_spot) && Array.isArray(sc.lows_spot)) {
            S28.ohlc = [];
            for (var k = 0; k < 5; k++) {
              S28.ohlc.push({ o: sc.opens_spot[k], h: sc.highs_spot[k], l: sc.lows_spot[k], c: sc.closes_spot[k] });
            }
          }
          break;
        }
      }
    }

    var zAbs = Math.abs(S28.z);
    var zFull = Math.floor(zAbs);
    var zFrac = zAbs - zFull;
    var s28min = Infinity, s28max = -Infinity;
    for (var q = 0; q < S28.ohlc.length; q++) {
      if (S28.ohlc[q].l < s28min) s28min = S28.ohlc[q].l;
      if (S28.ohlc[q].h > s28max) s28max = S28.ohlc[q].h;
    }
    s28max = Math.max(s28max, S28.c0);
    var s28pad = (s28max - s28min) * 0.12;
    s28min -= s28pad;
    s28max += s28pad;

    // Beat 1 candles: D71..D95 calm + D96..D100 -10% crash
    var calm = typeof root.genBrownianCandles === 'function'
      ? root.genBrownianCandles(25, { start: 100.0, end: 100.0, vol: 0.0045, seed: 25095 })
      : (function () {
          var a = [];
          for (var i = 0; i < 25; i++) {
            var o = 100 + 0.6 * Math.sin(i * 1.3), c = 100 + 0.6 * Math.sin(i * 1.3 + 0.9);
            if (i === 24) c = 100;
            a.push({ o: o, h: Math.max(o, c) + 0.4, l: Math.min(o, c) - 0.4, c: c });
          }
          return a;
        })();
    var crash = typeof root.genBrownianCandles === 'function'
      ? root.genBrownianCandles(5, { start: calm[calm.length - 1].c, end: 90.0, vol: 0.008, seed: 25100 })
      : [
          { o: 100.0, h: 100.2, l: 97.7, c: 98.0 },
          { o: 98.0, h: 98.3, l: 95.6, c: 95.9 },
          { o: 95.9, h: 96.2, l: 93.4, c: 93.8 },
          { o: 93.8, h: 94.1, l: 91.5, c: 91.9 },
          { o: 91.9, h: 92.2, l: 89.7, c: 90.0 }
        ];
    var allC = calm.concat(crash);
    var NC = allC.length;

    var stage = root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, tSec, p, st) {
        if (st) st.duration = DURATION;
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        var act1Out = 1 - easeInOutCubic(seg(p, 0.32, 0.38));
        var act2In = easeOutCubic(seg(p, 0.33, 0.40)) * (1 - easeInOutCubic(seg(p, 0.66, 0.72)));
        var act3In = easeOutCubic(seg(p, 0.67, 0.74));

        // =====================================================================
        // ACT 1 (0.000..0.340): K-line & Two Physical Rulers (2.0% vs 8.0%)
        // =====================================================================
        if (act1Out > 0.01) {
          ctx.save();
          ctx.globalAlpha *= act1Out;
          var ch = { x: 56, y: 68, w: 430, h: 300 };
          var minP = 87.5, maxP = 102.5;
          function py1(v) { return ch.y + ch.h - ((v - minP) / (maxP - minP)) * ch.h; }
          var pxPerPct = py1(99) - py1(100);

          // Price grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          [100, 95, 90].forEach(function (pv) {
            var yy = py1(pv);
            ctx.beginPath();
            ctx.moveTo(ch.x, yy);
            ctx.lineTo(ch.x + ch.w, yy);
            ctx.stroke();
            drawText(ctx, pv.toFixed(0), ch.x - 8, yy, { size: 9.0, color: C.muted, align: 'right', mono: true });
          });

          // Axes
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(ch.x, ch.y);
          ctx.lineTo(ch.x, ch.y + ch.h);
          ctx.lineTo(ch.x + ch.w, ch.y + ch.h);
          ctx.stroke();

          var rev1 = easeOutCubic(seg(p, 0.02, 0.24));
          var visC = Math.max(4, Math.round(rev1 * NC));
          if (typeof root.drawTVCandles === 'function') {
            root.drawTVCandles(ctx, allC.slice(0, visC), ch.x, ch.y, (ch.w / NC) * visC, ch.h, {
              minPrice: minP, maxPrice: maxP, gridLines: 0, compactWhenSparse: false,
              upColor: C.red, downColor: C.teal
            });
          }

          // Vertical divider at D95 (t-5)
          var xT5 = ch.x + (24.5 / NC) * ch.w;
          ctx.strokeStyle = 'rgba(247,183,49,0.55)';
          ctx.lineWidth = 1.2;
          setDash(ctx, [4, 3]);
          ctx.beginPath();
          ctx.moveTo(xT5, ch.y);
          ctx.lineTo(xT5, ch.y + ch.h);
          ctx.stroke();
          setDash(ctx, []);
          drawText(ctx, 'D95 (t-5)', xT5, ch.y + ch.h + 13, { size: 9.0, color: C.goldBright, mono: true });
          drawText(ctx, 'D100 (t)', ch.x + ch.w - 18, ch.y + ch.h + 13, { size: 9.0, color: C.red, mono: true });

          // Two physical rulers on right (x=530 & x=636) sharing the same pxPerPct
          var goldP = easeOutCubic(seg(p, 0.12, 0.22));
          var redP = easeOutCubic(seg(p, 0.20, 0.30));
          var rTop = py1(101);
          var goldH = 2.0 * pxPerPct;
          var redH = 8.0 * pxPerPct;

          if (goldP > 0.02) {
            drawUnitBlock(ctx, 524, rTop, 36, goldH, C.gold, '2.0%', goldP, 10.5);
            drawCaliper(ctx, 514, rTop, rTop + goldH, C.gold, goldP);
            drawPadlock(ctx, 542, rTop - 16, C.gold, goldP);
          }

          if (redP > 0.02) {
            var curRedH = lerp(goldH, redH, redP);
            drawUnitBlock(ctx, 640, rTop, 36, curRedH, C.red, '8.0%', redP, 11.0);
            drawCaliper(ctx, 630, rTop, rTop + curRedH, C.red, redP);
          }

          // Opaque labels AFTER K-lines & rulers
          drawPill(ctx, 56, 28, 224, 24, 'rgba(247,183,49,0.52)', 1);
          drawMathSafe(ctx, '暴跌 $-10.0\\%$ 前后标尺对比', 168, 40, { size: 10.4, color: C.goldBright, align: 'center', baseline: 'middle' });

          if (goldP > 0.15) {
            drawPill(ctx, 496, rTop + goldH + 14, 96, 24, 'rgba(247,183,49,0.55)', goldP);
            drawMathSafe(ctx, '$\\sigma_{t-5}=2.0\\%$', 544, rTop + goldH + 26, { size: 10.0, color: C.goldBright, align: 'center', baseline: 'middle' });
          }
          if (redP > 0.15) {
            drawPill(ctx, 610, rTop + redH + 14, 96, 24, 'rgba(239,83,80,0.55)', redP);
            drawMathSafe(ctx, '$\\sigma_{t}=8.0\\%$', 658, rTop + redH + 26, { size: 10.0, color: C.red, align: 'center', baseline: 'middle' });
          }
          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (0.340..0.680): Stacking Blocks (r / sigma)
        // =====================================================================
        if (act2In > 0.01) {
          ctx.save();
          ctx.globalAlpha *= act2In;
          var uPx = 24;
          var y0 = 96;
          var dropH = 10 * uPx; // 240px for -10.0%

          // Center fixed -10.0% drop column
          var bx = 373, bw = 34;
          if (bw > 0.5 && dropH > 0.5) {
            ctx.fillStyle = 'rgba(239,83,80,0.16)';
            ctx.fillRect(bx, y0, bw, dropH);
            ctx.strokeStyle = 'rgba(239,83,80,0.65)';
            ctx.lineWidth = 1.4;
            ctx.strokeRect(bx, y0, bw, dropH);
          }

          // Top & bottom dashed reference lines
          ctx.strokeStyle = 'rgba(148,163,184,0.28)';
          ctx.lineWidth = 1;
          setDash(ctx, [4, 3]);
          ctx.beginPath();
          ctx.moveTo(150, y0);
          ctx.lineTo(630, y0);
          ctx.moveTo(150, y0 + dropH);
          ctx.lineTo(630, y0 + dropH);
          ctx.stroke();
          setDash(ctx, []);

          // Left: Bloated 8.0% Red Ruler (fits only 1.25 blocks)
          var redStackP = easeOutCubic(seg(p, 0.37, 0.48));
          var redUnitH = 8 * uPx;
          if (redStackP > 0.01) {
            var b1P = clamp01(redStackP * 1.4);
            drawUnitBlock(ctx, 210, y0, 48, redUnitH * b1P, C.red, '1', b1P, 13);
            var b2P = clamp01((redStackP - 0.5) * 2.0);
            if (b2P > 0.01) {
              drawUnitBlock(ctx, 210, y0 + redUnitH, 48, 2 * uPx * b2P, C.red, '0.25', b2P, 10.5);
            }
          }

          // Right: Locked 2.0% Gold Ruler (stacks 5 full blocks -> -5.0 sigma)
          var goldStackP = easeOutCubic(seg(p, 0.47, 0.62));
          var goldUnitH = 2 * uPx;
          for (var gi = 0; gi < 5; gi++) {
            var gp = clamp01((goldStackP - gi * 0.16) / 0.22);
            if (gp > 0.01) {
              drawUnitBlock(ctx, 522, y0 + gi * goldUnitH, 48, goldUnitH * gp, C.gold, String(gi + 1), gp, 12);
            }
          }

          // Opaque labels AFTER blocks
          drawPill(ctx, 320, 42, 140, 26, 'rgba(239,83,80,0.55)', 1);
          drawMathSafe(ctx, '$r_{100}^{(5)}=-10.0\\%$', 390, 55, { size: 11.0, color: C.ivory, align: 'center', baseline: 'middle' });

          drawPill(ctx, 144, 358, 180, 32, 'rgba(239,83,80,0.55)', 0.98);
          drawMathSafe(ctx, '事后红尺：$-1.25\\sigma$（稀释）', 234, 374, { size: 10.4, color: C.red, align: 'center', baseline: 'middle' });

          drawPill(ctx, 456, 358, 180, 32, 'rgba(247,183,49,0.62)', 0.98);
          drawMathSafe(ctx, '事前金尺：$-5.00\\sigma$（保真）', 546, 374, { size: 10.4, color: C.goldBright, align: 'center', baseline: 'middle' });

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (0.680..1.010): Real Scenario #28 -> 3-Band Slice -> 500 Pool
        // =====================================================================
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha *= act3In;

          var kRect = { x: 58, y: 74, w: 204, h: 196 };
          function py28(v) { return kRect.y + kRect.h - ((v - s28min) / (s28max - s28min)) * kRect.h; }

          if (typeof root.drawTVCandles === 'function') {
            root.drawTVCandles(ctx, S28.ohlc, kRect.x, kRect.y, kRect.w, kRect.h, {
              minPrice: s28min, maxPrice: s28max, gridLines: 3, compactWhenSparse: false,
              upColor: C.red, downColor: C.teal
            });
          }

          var top28 = py28(S28.c0);
          var bot28 = py28(S28.ohlc[4].c);
          var span28 = Math.max(20, bot28 - top28);
          var unit28 = span28 / zAbs;

          // Fixed r5 drop bar & gold ruler blocks
          var bx28 = 278, bw28 = 22;
          if (bw28 > 0.5 && span28 > 0.5) {
            ctx.fillStyle = 'rgba(239,83,80,0.22)';
            ctx.fillRect(bx28, top28, bw28, span28);
            ctx.strokeStyle = C.red;
            ctx.lineWidth = 1.3;
            ctx.strokeRect(bx28, top28, bw28, span28);
          }

          var stack28P = easeOutCubic(seg(p, 0.71, 0.84));
          for (var si28 = 0; si28 < zFull; si28++) {
            var sp28 = clamp01((stack28P - si28 * 0.25) / 0.35);
            drawUnitBlock(ctx, 314, top28 + si28 * unit28, 34, unit28 * sp28, C.gold, String(si28 + 1), sp28, 11);
          }
          var fracP = clamp01((stack28P - 0.55) / 0.35);
          if (fracP > 0.01) {
            drawUnitBlock(ctx, 314, top28 + zFull * unit28, 34, zFrac * unit28 * fracP, C.gold, '0.39', fracP, 9.5);
          }

          // 3-band same-day vector envelope sliding into slot #28 of 500-day pool
          var envP = easeInOutCubic(seg(p, 0.80, 0.94));
          var envX = 514;
          var envY = lerp(110, 224, envP);
          var envW = 148, envH = 82;
          if (envP > 0.01) {
            drawPill(ctx, envX, envY, envW, envH, C.gold, envP);
            drawText(ctx, '情景 #28 同日切片', envX + envW * 0.5, envY + 14, { size: 9.5, color: C.goldBright });
            drawMathSafe(ctx, '$z_{\\text{spot}}=-2.39$', envX + envW * 0.5, envY + 32, { size: 9.8, color: C.gold, align: 'center', baseline: 'middle' });
            drawMathSafe(ctx, '$z_{50}=-2.69$', envX + envW * 0.5, envY + 50, { size: 9.8, color: C.cyan, align: 'center', baseline: 'middle' });
            drawMathSafe(ctx, '$\\Delta\\ln\\text{IV}=+0.154$', envX + envW * 0.5, envY + 68, { size: 9.8, color: C.purple, align: 'center', baseline: 'middle' });
          }

          // 500-day historical pool ribbon at bottom
          var poolIds = [1, 2, 3, '...', 26, 27, 28, '...', 500];
          var sx = 396;
          var sy = 342;
          for (var pi = 0; pi < poolIds.length; pi++) {
            var idVal = poolIds[pi];
            if (idVal === '...') {
              drawText(ctx, '...', sx + 10, sy + 16, { size: 11, color: C.muted, mono: true });
              sx += 22;
            } else {
              var is28 = (idVal === 28);
              drawPill(ctx, sx, sy, 32, 32, is28 ? C.gold : 'rgba(148,163,184,0.32)', is28 ? 1.0 : 0.78);
              drawText(ctx, '#' + idVal, sx + 16, sy + 16, {
                size: 8.6, color: is28 ? C.goldBright : C.slate, mono: true
              });
              sx += 38;
            }
          }

          // Opaque labels AFTER geometry
          drawPill(ctx, 58, 28, 288, 26, 'rgba(247,183,49,0.55)', 1);
          drawMathSafe(ctx, '真实情景 $\\#28$ · $r_5=-4.99\\% \\div 2.09\\% = -2.39\\sigma$', 202, 41, {
            size: 10.0, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 456, 28, 264, 26, 'rgba(56,189,248,0.48)', 1);
          drawText(ctx, '同日三元组封装并存入 500 日标准化池', 588, 41, {
            size: 9.8, color: C.cyan
          });

          ctx.restore();
        }

        ctx.restore();
      }
    });

    if (stage) {
      stage.duration = DURATION;
      var threeBeats = SUBTITLES.map(function (sb, idx) {
        return {
          idx: idx,
          p0: sb.p0,
          p1: sb.p1,
          t0: sb.p0 * DURATION,
          t1: Math.min(1.0, sb.p1) * DURATION,
          text: sb.text
        };
      });
      stage.learningBeats = threeBeats;
      stage.beats = threeBeats;
      stage.learningSubCues = threeBeats;
      stage.subCues = threeBeats;
    }

    return stage;
  };
})(typeof window !== 'undefined' ? window : globalThis);
