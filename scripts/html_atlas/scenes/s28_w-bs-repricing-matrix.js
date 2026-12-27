/**
 * Scene 28 (#w-bs-repricing-matrix): 代入 BS 公式、恐慌指数 K 线与 300x6 两期重定价矩阵
 * 3-Act 3Blue1Brown Move/Scale Showpiece (zoom = 1.0, ZERO static PPT boxes):
 *   - Beat 1 (0.00..0.28): Full-stage 3 aligned TV K-line panes (510880, 510050, 恐慌指数 IV)
 *   - Beat 2 (0.28..0.68): tweenTransform docks K-lines left & expands HUGE center-stage BS formula
 *                          with live color-coded S_{t+5} & sigma_IV fly-in substitution + ImpactFlash
 *   - Beat 3 (0.68..1.00): tweenTransform docks BS engine left & expands 300x6 matrix, flying 6 blocks
 *                          into Row #28 + scan-beam cascade across #1..#300
 *
 * Registers: window.SCENE_STUDIO['w-bs-repricing-matrix']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    rail: 'rgba(148, 163, 184, 0.16)',
    grid: 'rgba(148, 163, 184, 0.10)',
    gold: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    put: '#c084fc',
    ivory: '#f8fafc',
    num: '#e2e8f0',
    title: '#94a3b8',
    muted: '#64748b'
  };

  var FONT_UI = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  var FONT_MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seg(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp((p - a) / (b - a), 0, 1);
  }

  function easeOutCubic(t) {
    var u = 1 - clamp(t, 0, 1);
    return 1 - u * u * u;
  }

  function easeInOutCubic(t) {
    var x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11.5) + 'px ' + (o.mono ? FONT_MONO : FONT_UI);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, opts);
    return { width: 60, height: 14 };
  }

  function evalCubicBezier(p0, p1, p2, p3, t) {
    var u = 1 - t;
    var tt = t * t;
    var uu = u * u;
    return {
      x: uu * u * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + tt * t * p3.x,
      y: uu * u * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + tt * t * p3.y
    };
  }

  function drawFlyToken(ctx, x0, y0, x1, y1, progress, color, expr) {
    if (progress <= 0.01 || progress >= 0.99) return;
    var t = easeInOutCubic(progress);
    var midX = (x0 + x1) * 0.5;
    var p0 = { x: x0, y: y0 };
    var p1 = { x: midX, y: y0 - 28 };
    var p2 = { x: midX, y: y1 - 28 };
    var p3 = { x: x1, y: y1 };
    var pt = evalCubicBezier(p0, p1, p2, p3, t);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha *= 0.42;
    ctx.beginPath();
    var steps = 18;
    for (var i = 0; i <= steps; i++) {
      var sPt = evalCubicBezier(p0, p1, p2, p3, (i / steps) * t);
      if (i === 0) ctx.moveTo(sPt.x, sPt.y);
      else ctx.lineTo(sPt.x, sPt.y);
    }
    ctx.stroke();

    ctx.globalAlpha = 0.95;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
    ctx.fill();

    if (expr) {
      drawMathSafe(ctx, expr, pt.x, pt.y - 16, {
        size: 12,
        color: color,
        weight: 'bold',
        align: 'center',
        baseline: 'middle'
      });
    }
    ctx.restore();
  }

  /**
   * Build 20-bar paired TV candles (10 bars T1 + 10 bars T2) via genBrownianCandles.
   */
  function buildTwoPeriodCandles(startPrice, r1Log, r2Log, seedBase, vol1, vol2, shockIdx, shockRet) {
    var midPrice = startPrice * Math.exp(r1Log);
    var endPrice = midPrice * Math.exp(r2Log);
    if (typeof root.genBrownianCandles === 'function') {
      var c1 = root.genBrownianCandles(10, {
        start: startPrice,
        end: midPrice,
        vol: vol1 || 0.022,
        seed: seedBase || 2801,
        shocks: shockIdx != null ? [{ idx: shockIdx, ret: shockRet }] : []
      });
      var lastC = c1[c1.length - 1].c;
      var c2 = root.genBrownianCandles(10, {
        start: lastC,
        end: endPrice,
        vol: vol2 || 0.018,
        seed: (seedBase || 2801) + 77
      });
      return c1.concat(c2);
    }
    var out = [];
    var cur = startPrice;
    var i, step, nxt, pad;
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

    var r1SpotLog = -0.249879;   // -> h1 = e^{-0.2499} - 1 = -22.11%
    var r2SpotLog = 0.157102;    // -> h2 = e^{+0.1571} - 1 = +17.01%
    var r1FutLog = -0.290373;    // -> Sigma_{1,fut} = -29.04%
    var r2FutLog = 0.164456;     // -> Sigma_{2,fut} = +17.88%
    var dlogIv = 0.1537;         // -> IV +15.37%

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
    var put1Pct = 19.59;                           // (P1 - P0) / S0 = (0.7025 - 0.1550) / 2.794
    var put2Pct = -12.77;                          // (P2 - P1) / S0 = (0.3455 - 0.7025) / 2.794

    var row28Vals = [h1Pct, fut1Pct, put1Pct, h2Pct, fut2Pct, put2Pct];
    var colSyms = ['h_1', '\\Sigma_{1,\\text{期}}', '\\Sigma_{1,\\text{权}}', 'h_2', '\\Sigma_{2,\\text{期}}', '\\Sigma_{2,\\text{权}}'];

    var candles510880 = buildTwoPeriodCandles(3.150, r1SpotLog, r2SpotLog, 2801, 0.022, 0.018, 7, r1SpotLog * 0.25);
    // 510050: S0 = 2.794 -> D5 = 2.090 -> D10 = 2.463
    var candles510050 = buildTwoPeriodCandles(2.794, r1FutLog, r2FutLog, 2809, 0.024, 0.019, 7, r1FutLog * 0.25);
    // Panic Index IV K-line: 41.25% -> 48.10% (+15.37% log) -> 39.32% (-20.15% log)
    var candlesIV = buildTwoPeriodCandles(41.25, dlogIv, -0.2015, 2888, 0.018, 0.015, 7, 0.055);

    var BASE_W = 920;
    var BASE_H = 440;

    var SUBTITLES = [
      { p0: 0.000, p1: 0.260, text: '情景生成的最后一公里，是把价格与波动率路径变成精确的损益数字。先看情景 #28 的两期三轨输入：$510880$ 现货先跌后弹，$510050$ 标的同步联动，恐慌指数 $\\text{IV}$ 在暴跌期由 $41.25\\%$ 跳升至 $48.10\\%$（$\\Delta\\ln\\text{IV} = +0.154$），反弹期回落至 $39.32\\%$。' },
      { p0: 0.260, p1: 0.655, text: '将第一期末标的价 $S_{t+5} = 2.090$ 与比例外推后的隐波 $\\sigma_{\\text{IV}} = 48.10\\%$ 代入 Black–Scholes 公式重定价：标的大跌叠加波动率飙升，推动认沽期权单期大涨 $\\Sigma_{1,\\text{权}} = +19.59\\%$，正面托住现货 $h_1 = e^{-0.2499}-1 = -22.11\\%$ 的亏损。' },
      { p0: 0.655, p1: 0.865, text: '把 #28 两期算出的 $6$ 个精确单利盈亏——现货 $h_1, h_2$、期货 $\\Sigma_{1,\\text{期}}, \\Sigma_{2,\\text{期}}$ 与期权 $\\Sigma_{1,\\text{权}}, \\Sigma_{2,\\text{权}}$——整行写入 $300 \\times 6$ 重定价矩阵的第 #28 行。' },
      { p0: 0.865, p1: 1.010, text: '对全部 $300$ 条情景并行执行同样的 Black–Scholes 重定价，就得到完整的 $300 \\times 6$ 未来两期盈亏矩阵 $(\\mathbf{h},\\, \\boldsymbol{\\Sigma})$。现在我们已经拿到未来两期 $300$ 种可能世界的盈亏账本，接下来进入第三章：怎么在这 $300$ 个平行世界里，用运筹学算出今天的最优对冲仓位。' }
    ];

    return root.createStudioStage(el, {
      height: 440,
      duration: 10.5,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, state) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var s = Math.min(w / BASE_W, h / BASE_H);
        var ox = (w - BASE_W * s) * 0.5;
        var oy = (h - BASE_H * s) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(s, s);

        // =====================================================================
        // ACT 1 -> DOCK: 3 Aligned TV K-Line Panes (510880, 510050, 恐慌指数 IV)
        // =====================================================================
        var dockK = seg(p, 0.26, 0.40);
        var dockK3 = seg(p, 0.66, 0.78);
        var kAlpha = lerp(1.0, 0.36, easeInOutCubic(dockK));
        kAlpha = lerp(kAlpha, 0.22, easeInOutCubic(dockK3));

        var kHero = { x: 86, y: 24, w: 748, h: 386 };
        var kDock = { x: 20, y: 30, w: 192, h: 256 };
        var kReveal = easeOutCubic(seg(p, 0.00, 0.22));
        var kCount = Math.max(4, Math.round(lerp(4, 20, kReveal)));

        function renderKPaneGroup(c, rect) {
          var rx = rect.x;
          var ry = rect.y;
          var rw = rect.w;
          var rh = rect.h;
          var gap = Math.max(10, rh * 0.048);
          var paneH = (rh - gap * 2) / 3;
          var isHero = rw > 360;

          var panes = [
            { label: '510880', color: C.ivory, candles: candles510880, minP: 2.15, maxP: 3.30, tag: '-22.11\\% \\to +17.01\\%', isIv: false },
            { label: '510050', color: C.fut, candles: candles510050, minP: 1.95, maxP: 2.95, tag: '-25.20\\% \\to +17.88\\%', isIv: false },
            { label: '恐慌指数 IV', color: C.put, candles: candlesIV, minP: 36.5, maxP: 50.5, tag: '41.25\\% \\to 48.10\\% \\to 39.32\\%', isIv: true }
          ];

          c.save();
          c.globalAlpha *= kAlpha;

          for (var i = 0; i < 3; i++) {
            var pn = panes[i];
            var py = ry + i * (paneH + gap);
            var topPad = isHero ? 18 : 14;
            var chartY = py + topPad;
            var chartH = Math.max(24, paneH - topPad);

            // Header micro-tag
            if (i === 0) {
              drawMathSafe(c, '\\#28', rx, py + 7, { size: isHero ? 12 : 10, color: C.gold, weight: 'bold', align: 'left', baseline: 'middle' });
              drawTag(c, pn.label, rx + (isHero ? 32 : 26), py + 7, { size: isHero ? 12 : 10, color: pn.color, weight: '700', mono: true });
            } else {
              drawTag(c, pn.label, rx, py + 7, { size: isHero ? 12 : 10, color: pn.color, weight: '700' });
            }

            if (isHero) {
              drawMathSafe(c, pn.tag, rx + rw, py + 7, { size: 11, color: pn.color, weight: 'bold', align: 'right', baseline: 'middle' });
            }

            var tvRes = null;
            if (typeof root.drawTVCandles === 'function') {
              tvRes = root.drawTVCandles(c, pn.candles.slice(0, kCount), rx, chartY, rw, chartH, {
                gridLines: isHero ? 3 : 2,
                upColor: pn.isIv ? C.put : C.up,
                downColor: pn.isIv ? '#64748b' : C.down,
                minPrice: pn.minP,
                maxPrice: pn.maxP,
                highlightIdx: kCount > 9 ? 9 : kCount - 1
              });
            }

            // Glowing purple close-ridge polyline on Panic Index IV pane
            if (pn.isIv && tvRes && typeof tvRes.priceToY === 'function' && typeof tvRes.idxToX === 'function') {
              c.save();
              c.strokeStyle = C.put;
              c.lineWidth = isHero ? 2.0 : 1.3;
              c.beginPath();
              for (var ci = 0; ci < kCount; ci++) {
                var px = tvRes.idxToX(ci);
                var pyClose = tvRes.priceToY(pn.candles[ci].c);
                if (ci === 0) c.moveTo(px, pyClose);
                else c.lineTo(px, pyClose);
              }
              c.stroke();
              c.restore();
            }

            // T1 | T2 vertical dashed split
            c.save();
            c.setLineDash([3, 3]);
            c.strokeStyle = i === 1 ? 'rgba(56,189,248,0.48)' : 'rgba(247,183,49,0.36)';
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(rx + rw * 0.5, chartY);
            c.lineTo(rx + rw * 0.5, chartY + chartH);
            c.stroke();
            c.restore();
          }

          c.restore();
        }

        var curKRect;
        if (typeof root.tweenTransform === 'function') {
          curKRect = root.tweenTransform(ctx, dockK, kHero, kDock, renderKPaneGroup);
        } else {
          curKRect = dockK > 0.5 ? kDock : kHero;
          renderKPaneGroup(ctx, curKRect);
        }

        // =====================================================================
        // ACT 2: HUGE CENTER-STAGE BLACK-SCHOLES FORMULA + LIVE SUBSTITUTION
        // =====================================================================
        var bsInT = seg(p, 0.28, 0.42);
        var bsDockT = seg(p, 0.66, 0.78);
        var bsSeed = { x: 460, y: 185, w: 110, h: 60 };
        var bsHero = { x: 238, y: 42, w: 656, h: 356 };
        var bsDock = { x: 20, y: 310, w: 196, h: 86 };

        function renderBSStage(c, rect, bsAlpha) {
          if (bsAlpha <= 0.02) return;
          var cx = rect.x + rect.w * 0.5;
          var cy = rect.y + rect.h * 0.44;
          var scaleF = clamp(rect.w / bsHero.w, 0.28, 1.0);

          c.save();
          c.globalAlpha *= bsAlpha;

          if (scaleF > 0.55) {
            // HUGE Center-Stage Black-Scholes Formula
            var mainSz = Math.round(22 * scaleF);
            var subSz = Math.round(14.5 * scaleF);

            drawMathSafe(c, 'P_{\\text{BS}} = K e^{-r_f \\tau}\\Phi(-d_2) - S_t\\Phi(-d_1)', cx, cy - 58 * scaleF, {
              size: mainSz,
              color: C.ivory,
              weight: 'bold',
              align: 'center',
              baseline: 'middle'
            });

            drawMathSafe(c, 'd_1 = \\frac{\\ln(S_t/K) + (r_f + 0.5\\sigma^2)\\tau}{\\sigma\\sqrt{\\tau}},\\; d_2 = d_1 - \\sigma\\sqrt{\\tau}', cx, cy + 8 * scaleF, {
              size: subSz,
              color: C.num,
              align: 'center',
              baseline: 'middle'
            });

            // Live parameter highlights after fly-in landing (alpha >= 0.95 by p = 0.53)
            var sLand = easeOutCubic(seg(p, 0.40, 0.48));
            var ivLand = easeOutCubic(seg(p, 0.44, 0.50));
            var outLand = easeOutCubic(seg(p, 0.46, 0.53));

            if (sLand > 0.05) {
              c.save();
              c.globalAlpha *= sLand;
              drawMathSafe(c, 'S_{t+5} = 2.090\\;(-25.20\\%)', cx - 155 * scaleF, cy + 72 * scaleF, {
                size: Math.round(13 * scaleF),
                color: C.fut,
                weight: 'bold',
                align: 'center',
                baseline: 'middle'
              });
              c.restore();
            }

            if (ivLand > 0.05) {
              c.save();
              c.globalAlpha *= ivLand;
              drawMathSafe(c, '\\sigma_{\\text{IV}} = 48.10\\%\\;(\\Delta\\ln\\text{IV}=+0.154)', cx + 155 * scaleF, cy + 72 * scaleF, {
                size: Math.round(13 * scaleF),
                color: C.put,
                weight: 'bold',
                align: 'center',
                baseline: 'middle'
              });
              c.restore();
            }

            // Paired carry/spot & BS option output row + intuition cue
            if (outLand > 0.05) {
              c.save();
              c.globalAlpha = Math.max(c.globalAlpha, 0.95) * outLand;
              var outY = cy + 122 * scaleF;
              drawMathSafe(c, 'h_1 = e^{-0.2499}-1 = -22.11\\%', cx - 205 * scaleF, outY, {
                size: Math.round(12.5 * scaleF),
                color: C.down,
                weight: 'bold',
                align: 'center',
                baseline: 'middle'
              });
              drawMathSafe(c, '\\Sigma_{1,\\text{期}} = -25.20\\%', cx, outY, {
                size: Math.round(12.5 * scaleF),
                color: C.fut,
                weight: 'bold',
                align: 'center',
                baseline: 'middle'
              });
              drawMathSafe(c, '\\Sigma_{1,\\text{权}} = +19.59\\%', cx + 205 * scaleF, outY, {
                size: Math.round(13 * scaleF),
                color: C.gold,
                weight: 'bold',
                align: 'center',
                baseline: 'middle'
              });
              drawTag(c, 'S↓ + IV↑ ⇒ 认沽大涨 +19.59%', cx, cy + 154 * scaleF, {
                size: Math.round(12.5 * scaleF),
                color: C.gold,
                weight: '700',
                align: 'center',
                baseline: 'middle'
              });
              c.restore();
            }
          } else {
            // Docked compact BS Engine badge in Act 3
            drawMathSafe(c, 'P_{\\text{BS}}(S_{t},\\,\\sigma_{\\text{IV}})', cx, cy - 8, {
              size: 13,
              color: C.gold,
              weight: 'bold',
              align: 'center',
              baseline: 'middle'
            });
            drawMathSafe(c, '\\#28 \\to +19.59\\% / -12.77\\%', cx, cy + 16, {
              size: 10.5,
              color: C.put,
              weight: 'bold',
              align: 'center',
              baseline: 'middle'
            });
          }

          c.restore();
        }

        if (p >= 0.27) {
          var bsAlpha = bsInT < 1 ? easeOutCubic(bsInT) : lerp(1.0, 0.85, easeInOutCubic(bsDockT));
          if (typeof root.tweenTransform === 'function') {
            if (p < 0.66) {
              root.tweenTransform(ctx, bsInT, bsSeed, bsHero, function (c, rect) {
                renderBSStage(c, rect, bsAlpha);
              });
            } else {
              root.tweenTransform(ctx, bsDockT, bsHero, bsDock, function (c, rect) {
                renderBSStage(c, rect, bsAlpha);
              });
            }
          } else {
            renderBSStage(ctx, p < 0.72 ? bsHero : bsDock, bsAlpha);
          }
        }

        // Live color-coded fly-in tokens (S_{t+5} from 510050, sigma_IV from IV K-line)
        // Land cleanly at parameter callout slots below d_1, d_2 (zero collision with sigma*sqrt(tau))
        var sFlyT = seg(p, 0.34, 0.45);
        var ivFlyT = seg(p, 0.38, 0.49);
        var bsCenterX = bsHero.x + bsHero.w * 0.5;
        var bsCenterY = bsHero.y + bsHero.h * 0.44;
        var sLandX = bsCenterX - 155;
        var sLandY = bsCenterY + 52;
        var ivLandX = bsCenterX + 155;
        var ivLandY = bsCenterY + 52;

        drawFlyToken(ctx, kDock.x + kDock.w * 0.52, kDock.y + kDock.h * 0.50, sLandX, sLandY, sFlyT, C.fut, 'S_{t+5}');
        drawFlyToken(ctx, kDock.x + kDock.w * 0.52, kDock.y + kDock.h * 0.85, ivLandX, ivLandY, ivFlyT, C.put, '\\sigma_{\\text{IV}}');

        // Guarded ImpactFlash when S_{t+5} and sigma_IV snap into their slots (clear of d_1, d_2)
        if (typeof root.drawImpactFlash === 'function') {
          var sFlash = seg(p, 0.44, 0.52);
          if (sFlash > 0 && sFlash < 1) {
            root.drawImpactFlash(ctx, sLandX, sLandY, 30, sFlash, { color: C.fut, sparks: 7 });
          }
          var ivFlash = seg(p, 0.48, 0.56);
          if (ivFlash > 0 && ivFlash < 1) {
            root.drawImpactFlash(ctx, ivLandX, ivLandY, 30, ivFlash, { color: C.put, sparks: 7 });
          }
        }

        // =====================================================================
        // ACT 3: EXPAND 300x6 MATRIX + FLY 6 BLOCKS INTO ROW #28 + SCAN CASCADE
        // =====================================================================
        if (p >= 0.65) {
          var matInT = seg(p, 0.66, 0.78);
          var matSeed = { x: 780, y: 185, w: 96, h: 64 };
          var matTarget = { x: 266, y: 72, w: 626, h: 312 };

          var matRect = (typeof root.tweenTransform === 'function')
            ? root.tweenTransform(ctx, matInT, matSeed, matTarget)
            : matTarget;

          var matAlpha = easeOutCubic(matInT);
          var matX = matRect.x;
          var matY = matRect.y;
          var matW = matRect.w;
          var matH = matRect.h;
          var nRows = 12;
          var sampleRow = 3;
          var colW = matW / 6;
          var rowH = matH / nRows;

          ctx.save();
          ctx.globalAlpha *= matAlpha;

          if (matW > 260) {
            drawMathSafe(ctx, 'T_1', matX + matW * 0.25, matY - 50, { size: 12, color: C.fut, weight: 'bold', align: 'center', baseline: 'middle' });
            drawMathSafe(ctx, 'T_2', matX + matW * 0.75, matY - 50, { size: 12, color: C.put, weight: 'bold', align: 'center', baseline: 'middle' });

            var zhCols = ['红利现货', '50期货', '认沽期权', '红利现货', '50期货', '认沽期权'];
            for (var ch = 0; ch < 6; ch++) {
              drawTag(ctx, zhCols[ch], matX + (ch + 0.5) * colW, matY - 31, {
                size: 10.5,
                color: ch < 3 ? C.num : C.title,
                weight: '600',
                align: 'center',
                baseline: 'middle'
              });
              drawMathSafe(ctx, colSyms[ch], matX + (ch + 0.5) * colW, matY - 12, {
                size: 11.5,
                color: ch < 3 ? C.fut : C.put,
                weight: 'bold',
                align: 'center',
                baseline: 'middle'
              });
            }

            drawMathSafe(ctx, '\\#1', matX - 8, matY + rowH * 0.5, { size: 10, color: C.muted, align: 'right', baseline: 'middle' });
            drawMathSafe(ctx, '\\#28', matX - 8, matY + (sampleRow + 0.5) * rowH, { size: 11.5, color: C.gold, weight: 'bold', align: 'right', baseline: 'middle' });
            drawMathSafe(ctx, '\\#300', matX - 8, matY + (nRows - 0.5) * rowH, { size: 10, color: C.muted, align: 'right', baseline: 'middle' });
            drawMathSafe(ctx, '300 \\times 6', matX, matY + matH + 20, { size: 12, color: C.gold, weight: 'bold', align: 'left', baseline: 'middle' });
          }

          // Grid lines
          ctx.strokeStyle = 'rgba(148,163,184,0.16)';
          ctx.lineWidth = 1;
          for (var gr = 0; gr <= nRows; gr++) {
            var gy = matY + gr * rowH;
            ctx.beginPath();
            ctx.moveTo(matX, gy);
            ctx.lineTo(matX + matW, gy);
            ctx.stroke();
          }
          for (var gc = 0; gc <= 6; gc++) {
            var gx = matX + gc * colW;
            ctx.beginPath();
            ctx.moveTo(gx, matY);
            ctx.lineTo(gx, matY + matH);
            ctx.stroke();
          }

          // Fly 6 computed blocks into Row #28 (p: 0.72..0.82)
          var fly28T = seg(p, 0.72, 0.82);
          var lock28T = easeOutCubic(seg(p, 0.79, 0.86));
          var scanT = easeInOutCubic(seg(p, 0.82, 0.98));
          var visibleOtherRows = scanT > 0.01 ? Math.floor(nRows * scanT) : -1;

          for (var cIdx = 0; cIdx < 6; cIdx++) {
            var dstX = matX + (cIdx + 0.5) * colW;
            var dstY = matY + (sampleRow + 0.5) * rowH;
            var colColor = row28Vals[cIdx] >= 0 ? C.up : C.down;
            drawFlyToken(ctx, bsDock.x + bsDock.w, bsDock.y + bsDock.h * 0.5, dstX, dstY, fly28T, colColor, null);
          }

          // Render cells
          for (var r = 0; r < nRows; r++) {
            var is28 = (r === sampleRow);
            if (!is28 && r > visibleOtherRows) continue;

            var ry = matY + r * rowH;
            var rowAlpha = is28 ? lock28T : clamp(scanT * nRows - r + 0.5, 0, 1);

            for (var cc = 0; cc < 6; cc++) {
              var val = is28 ? row28Vals[cc] : Math.sin((r + 1) * 3.7 + cc * 1.9) * 14.5;
              var intensity = clamp(Math.abs(val) / 30.0, 0.14, 0.68);
              var cellX = matX + cc * colW + 1.5;
              var cellY = ry + 1.5;
              var cellW = Math.max(1, colW - 3);
              var cellH = Math.max(1, rowH - 3);

              ctx.save();
              ctx.globalAlpha *= rowAlpha;
              ctx.fillStyle = val >= 0
                ? 'rgba(239,83,80,' + intensity.toFixed(2) + ')'
                : 'rgba(38,166,154,' + intensity.toFixed(2) + ')';
              ctx.fillRect(cellX, cellY, cellW, cellH);

              if (is28 && matW > 260) {
                ctx.strokeStyle = C.gold;
                ctx.lineWidth = 1.4;
                ctx.strokeRect(cellX, cellY, cellW, cellH);
                var txt = (val >= 0 ? '+' : '') + val.toFixed(2) + '\\%';
                drawMathSafe(ctx, txt, matX + (cc + 0.5) * colW, ry + rowH * 0.5, {
                  size: 10.5,
                  color: C.ivory,
                  weight: 'bold',
                  align: 'center',
                  baseline: 'middle'
                });
              }
              ctx.restore();
            }
          }

          // Row #28 lock highlight + ImpactFlash
          if (lock28T > 0.05) {
            ctx.save();
            ctx.globalAlpha *= lock28T;
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2;
            ctx.strokeRect(matX - 1, matY + sampleRow * rowH - 1, matW + 2, rowH + 2);
            ctx.restore();
          }

          if (typeof root.drawImpactFlash === 'function') {
            var r28Flash = seg(p, 0.80, 0.87);
            if (r28Flash > 0 && r28Flash < 1) {
              root.drawImpactFlash(ctx, matX + matW * 0.5, matY + (sampleRow + 0.5) * rowH, 46, r28Flash, { color: C.gold, sparks: 8 });
            }
          }

          // Scan-beam cascading down 300x6 matrix
          if (scanT > 0.01 && scanT < 0.98) {
            var scanY = matY + scanT * matH;
            ctx.save();
            var grad = ctx.createLinearGradient(matX, scanY - 14, matX, scanY + 4);
            grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
            grad.addColorStop(1, 'rgba(247, 183, 49, 0.42)');
            ctx.fillStyle = grad;
            ctx.fillRect(matX, Math.max(matY, scanY - 14), matW, Math.min(14, scanY - matY));
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(matX - 4, scanY);
            ctx.lineTo(matX + matW + 4, scanY);
            ctx.stroke();
            ctx.restore();
          }

          // T1 | T2 split dashed line
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(248,250,252,0.45)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(matX + matW * 0.5, matY);
          ctx.lineTo(matX + matW * 0.5, matY + matH);
          ctx.stroke();
          ctx.restore();

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
