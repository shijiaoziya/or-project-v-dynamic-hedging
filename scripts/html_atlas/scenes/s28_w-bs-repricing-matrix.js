/**
 * Scene 28 (#w-bs-repricing-matrix): 衍生品定价映射与 300x6 两期收益矩阵汇总
 * 3-Act, 24.0s Mathematical Documentary Cinema (780x440, #060910, click-to-pause)
 *
 * Act 1 (0.000..0.340): Full-stage 3 aligned 20-bar TV K-line panes (510880, 510050,
 *   and Panic Index IV) for Scenario #28 across Period 1 [t, t+5] & Period 2 [t+5, t+10].
 * Act 2 (0.340..0.680): K-lines dock left; center-right expands exact h = exp(r) - 1
 *   and Black-Scholes put repricing with S_{t+5} = 2.090 & sigma_IV = 48.10% -> +19.59%.
 * Act 3 (0.680..1.010): BS formula docks left; 300 x 6 two-period return matrix expands
 *   on the right, slotting row #28 and sweeping across scenarios #1..#300.
 *
 * Registers: window.SCENE_STUDIO['w-bs-repricing-matrix']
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
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    put: '#c084fc',
    ivory: '#f8fafc',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '以第 $28$ 号两期联合情景为例，系统同步生成 $510880$ 现货、$510050$ 标的与平值隐含波动率在第一期 $[t,t+5]$ 及第二期 $[t+5,t+10]$ 的 $20$ 日联合路径。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '将第一期标的价 $S_{t+5}=2.090$（跌幅 $-25.20\\%$）与跳升隐波 $\\sigma_{\\text{IV}}=48.10\\%$ 代入 BS 公式并执行精确指数转换 $h=\\exp(r)-1$，算得看跌期权大涨 $\\Sigma_{1,\\text{put}}=+19.59\\%$，有效对冲现货 $-22.11\\%$ 亏损。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '将全部 $300$ 条两期路径逐一映射后，最终汇总为 $300\\times 6$ 两期收益矩阵 $(h_1,\\Sigma_{1,\\text{fut}},\\Sigma_{1,\\text{put}},h_2,\\Sigma_{2,\\text{fut}},\\Sigma_{2,\\text{put}})$，直接送入第 $3$ 章两期分布鲁棒优化器。'
    }
  ];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(p, a, b) { return b <= a ? (p >= b ? 1 : 0) : clamp01((p - a) / (b - a)); }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }
  function easeInOutCubic(t) { var x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  function setDash(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr || []);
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
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 10.5) + 'px ' + (o.mono ? MONO : SANS);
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

  function buildTwoPeriodCandles(startPrice, r1Log, r2Log, seedBase, vol1, vol2, shockIdx, shockRet) {
    var midPrice = startPrice * Math.exp(r1Log);
    var endPrice = midPrice * Math.exp(r2Log);
    if (typeof root.genBrownianCandles === 'function') {
      var c1 = root.genBrownianCandles(10, {
        start: startPrice, end: midPrice, vol: vol1 || 0.022, seed: seedBase || 2801,
        shocks: shockIdx != null ? [{ idx: shockIdx, ret: shockRet }] : []
      });
      var c2 = root.genBrownianCandles(10, {
        start: c1[c1.length - 1].c, end: endPrice, vol: vol2 || 0.018, seed: (seedBase || 2801) + 77
      });
      return c1.concat(c2);
    }
    var out = [], cur = startPrice, i, step, nxt, pad;
    for (i = 0; i < 10; i++) {
      step = Math.exp(r1Log / 10) - 1;
      nxt = cur * (1 + step);
      pad = Math.abs(nxt - cur) * 0.35 + 0.010;
      out.push({ o: cur, h: Math.max(cur, nxt) + pad, l: Math.min(cur, nxt) - pad, c: nxt });
      cur = nxt;
    }
    for (i = 0; i < 10; i++) {
      step = Math.exp(r2Log / 10) - 1;
      nxt = cur * (1 + step);
      pad = Math.abs(nxt - cur) * 0.35 + 0.010;
      out.push({ o: cur, h: Math.max(cur, nxt) + pad, l: Math.min(cur, nxt) - pad, c: nxt });
      cur = nxt;
    }
    return out;
  }

  root.SCENE_STUDIO['w-bs-repricing-matrix'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var r1SpotLog = -0.249879;
    var r2SpotLog = 0.157102;
    var r1FutLog = -0.290373;
    var r2FutLog = 0.164456;
    var dlogIv = 0.1537;

    if (data && data.scenario28) {
      if (typeof data.scenario28.r1_spot_scaled === 'number') r1SpotLog = data.scenario28.r1_spot_scaled;
      if (typeof data.scenario28.p2_r_spot === 'number') r2SpotLog = data.scenario28.p2_r_spot;
      if (typeof data.scenario28.r1_50_scaled === 'number') r1FutLog = data.scenario28.r1_50_scaled;
      if (typeof data.scenario28.p2_r_50 === 'number') r2FutLog = data.scenario28.p2_r_50;
      if (typeof data.scenario28.dlog_iv === 'number') dlogIv = data.scenario28.dlog_iv;
    }

    var h1Pct = (Math.exp(r1SpotLog) - 1) * 100;   // -22.11%
    var h2Pct = (Math.exp(r2SpotLog) - 1) * 100;   // +17.01%
    var fut1Pct = (Math.exp(r1FutLog) - 1) * 100;  // -25.20%
    var fut2Pct = (Math.exp(r2FutLog) - 1) * 100;  // +17.88%
    var put1Pct = 19.59;
    var put2Pct = -12.77;

    var row28Vals = [h1Pct, fut1Pct, put1Pct, h2Pct, fut2Pct, put2Pct];
    var colSyms = ['$h_1$', '$\\Sigma_{1,\\text{fut}}$', '$\\Sigma_{1,\\text{put}}$', '$h_2$', '$\\Sigma_{2,\\text{fut}}$', '$\\Sigma_{2,\\text{put}}$'];

    var candles510880 = buildTwoPeriodCandles(3.150, r1SpotLog, r2SpotLog, 2801, 0.022, 0.018, 7, r1SpotLog * 0.25);
    var candles510050 = buildTwoPeriodCandles(2.794, r1FutLog, r2FutLog, 2809, 0.024, 0.019, 7, r1FutLog * 0.25);
    var candlesIV = buildTwoPeriodCandles(41.25, dlogIv, -0.2015, 2888, 0.018, 0.015, 7, 0.055);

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

        var dockK = easeInOutCubic(seg(p, 0.32, 0.42));
        var act2In = easeOutCubic(seg(p, 0.34, 0.42));
        var dockBS = easeInOutCubic(seg(p, 0.66, 0.76));
        var act3In = easeOutCubic(seg(p, 0.68, 0.76));

        // 1. K-Line Panes (full in Act 1, docks left in Act 2 & 3)
        var kAlpha = lerp(1.0, 0.45, dockK);
        kAlpha = lerp(kAlpha, 0.25, dockBS);
        var kx = lerp(64, 34, dockK);
        var ky = lerp(34, 46, dockK);
        var kw = lerp(652, 168, dockK);
        var kh = lerp(366, 344, dockK);
        var kRev = easeOutCubic(seg(p, 0.01, 0.24));
        var kCount = Math.max(4, Math.round(lerp(4, 20, kRev)));
        var isHero = kw > 360;

        var panes = [
          { label: '510880 现货', color: C.ivory, candles: candles510880, minP: 2.15, maxP: 3.30, tag: '$-22.11\\%$ / $+17.01\\%$', isIv: false },
          { label: '510050 标的', color: C.fut, candles: candles510050, minP: 1.95, maxP: 2.95, tag: '$-25.20\\%$ / $+17.88\\%$', isIv: false },
          { label: '平值隐波 IV', color: C.put, candles: candlesIV, minP: 36.5, maxP: 50.5, tag: '$41.25\\% \\to 48.10\\% \\to 39.32\\%$', isIv: true }
        ];

        ctx.save();
        ctx.globalAlpha *= kAlpha;
        var gap = 14;
        var paneH = (kh - gap * 2) / 3;
        for (var i = 0; i < 3; i++) {
          var pn = panes[i];
          var py = ky + i * (paneH + gap);
          var cY = py + 22;
          var cH = Math.max(24, paneH - 22);
          if (typeof root.drawTVCandles === 'function') {
            var tvRes = root.drawTVCandles(ctx, pn.candles.slice(0, kCount), kx, cY, kw * (kCount / 20), cH, {
              gridLines: isHero ? 3 : 2,
              upColor: pn.isIv ? C.put : C.up,
              downColor: pn.isIv ? '#64748b' : C.down,
              minPrice: pn.minP, maxPrice: pn.maxP,
              highlightIdx: kCount > 9 ? 9 : kCount - 1
            });
            if (pn.isIv && tvRes && typeof tvRes.priceToY === 'function' && typeof tvRes.idxToX === 'function') {
              ctx.strokeStyle = C.put;
              ctx.lineWidth = isHero ? 2.0 : 1.2;
              ctx.beginPath();
              for (var ci = 0; ci < kCount; ci++) {
                var px = tvRes.idxToX(ci);
                var pyC = tvRes.priceToY(pn.candles[ci].c);
                if (ci === 0) ctx.moveTo(px, pyC);
                else ctx.lineTo(px, pyC);
              }
              ctx.stroke();
            }
          }
          // Period 1 / Period 2 divider
          if (kCount >= 10) {
            var xMid = kx + kw * 0.5;
            ctx.strokeStyle = 'rgba(247,183,49,0.42)';
            ctx.lineWidth = 1;
            setDash(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(xMid, cY);
            ctx.lineTo(xMid, cY + cH);
            ctx.stroke();
            setDash(ctx, []);
          }
          // Opaque header tags AFTER candles
          drawPill(ctx, kx, py, 96, 18, pn.color, 1);
          drawText(ctx, pn.label, kx + 48, py + 9, { size: 8.8, color: pn.color });
          if (isHero) {
            drawPill(ctx, kx + kw - 196, py, 196, 18, pn.color, 1);
            drawMathSafe(ctx, pn.tag, kx + kw - 98, py + 9, { size: 9.2, color: pn.color, align: 'center', baseline: 'middle' });
          }
        }
        ctx.restore();

        // 2. Act 2: BS Repricing & Exact Exponential Mapping (fades out cleanly before Act 3 at p >= 0.68)
        var act2Out = 1 - easeInOutCubic(seg(p, 0.63, 0.68));
        var bsAlpha = act2In * act2Out;
        if (bsAlpha > 0.01) {
          var bsCx = lerp(486, 128, dockBS);
          var bsScale = lerp(1.0, 0.58, dockBS);

          ctx.save();
          ctx.globalAlpha *= bsAlpha;
          ctx.translate(bsCx, 215);
          ctx.scale(bsScale, bsScale);

          drawPill(ctx, -236, -158, 472, 42, 'rgba(56,189,248,0.55)', 1);
          drawMathSafe(ctx, '$h_{1,t}^{(s)}=\\exp(r_{\\text{spot},t+5}^{(s)})-1 = \\exp(-0.2499)-1 = -22.11\\%$', 0, -137, {
            size: 11.4, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, -236, -96, 472, 86, 'rgba(192,132,252,0.58)', 1);
          drawMathSafe(ctx, '$P(S,\\sigma)=K e^{-r\\tau}N(-d_2)-S N(-d_1)$', 0, -68, {
            size: 13.0, color: C.put, align: 'center', baseline: 'middle'
          });
          drawMathSafe(ctx, '$S_{t+5}=2.090\\;(-25.20\\%),\\quad \\sigma_{\\text{IV}}=48.10\\%\\;(+0.154)$', 0, -34, {
            size: 10.8, color: C.fut, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, -206, 14, 412, 48, 'rgba(247,183,49,0.65)', 1);
          drawMathSafe(ctx, '$\\Sigma_{1,\\text{put}}=\\frac{P_1-P_0}{S_0}=+19.59\\%$（对冲现货亏损）', 0, 38, {
            size: 12.0, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        // 3. Act 3: 300 x 6 Two-Period Return Matrix (expands on right)
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha *= act3In;
          var mx = 248, my = 86, mw = 492, mh = 294;
          var colW = mw / 6;

          // Column headers
          for (var ci = 0; ci < 6; ci++) {
            var cx = mx + (ci + 0.5) * colW;
            drawPill(ctx, mx + ci * colW + 2, my - 26, colW - 4, 22, ci < 3 ? 'rgba(56,189,248,0.48)' : 'rgba(192,132,252,0.48)', 1);
            drawMathSafe(ctx, colSyms[ci], cx, my - 15, { size: 9.8, color: C.ivory, align: 'center', baseline: 'middle' });
          }

          // Stylized 300-row matrix block (rows 1..27, highlighted row #28, rows 29..300)
          var rowsVis = 14;
          var rowH = mh / rowsVis;
          var scanRow = Math.floor(seg(p, 0.72, 0.96) * rowsVis);
          for (var ri = 0; ri < rowsVis; ri++) {
            var ry = my + ri * rowH;
            var is28 = (ri === 5);
            var isScan = (ri <= scanRow);
            for (var cj = 0; cj < 6; cj++) {
              var cellX = mx + cj * colW + 2;
              var cellW = colW - 4;
              var cellH = rowH - 3;
              if (cellW > 0.5 && cellH > 0.5) {
                ctx.fillStyle = is28
                  ? 'rgba(247,183,49,0.22)'
                  : (isScan ? 'rgba(56,189,248,0.10)' : 'rgba(148,163,184,0.06)');
                ctx.fillRect(cellX, ry + 1.5, cellW, cellH);
                ctx.strokeStyle = is28 ? C.gold : 'rgba(148,163,184,0.18)';
                ctx.lineWidth = is28 ? 1.4 : 0.7;
                ctx.strokeRect(cellX, ry + 1.5, cellW, cellH);
              }
              if (is28) {
                var val = row28Vals[cj];
                var txt = (val >= 0 ? '+' : '') + val.toFixed(2) + '%';
                drawText(ctx, txt, cellX + cellW * 0.5, ry + rowH * 0.5, {
                  size: 8.6, color: val >= 0 ? C.goldBright : C.up, mono: true
                });
              }
            }
          }

          // Opaque matrix summary pills AFTER grid
          drawPill(ctx, mx - 24, my + 5 * rowH + 1, 22, rowH - 3, C.gold, 1);
          drawText(ctx, '#28', mx - 13, my + 5.5 * rowH, { size: 7.8, color: C.goldBright, mono: true });

          drawPill(ctx, mx, 28, 492, 26, 'rgba(247,183,49,0.58)', 1);
          drawMathSafe(ctx, '$300\\times 6$ 两期联合收益矩阵 $[h_1,\\Sigma_{1,\\text{fut}},\\Sigma_{1,\\text{put}},h_2,\\Sigma_{2,\\text{fut}},\\Sigma_{2,\\text{put}}]$', mx + 246, 41, {
            size: 10.0, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, mx, 390, 492, 24, 'rgba(52,211,153,0.48)', 1);
          drawText(ctx, '全部 300 组两期收益向量直接送入第 3 章两期分布鲁棒优化器', mx + 246, 402, {
            size: 9.6, color: '#6ee7b7'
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
