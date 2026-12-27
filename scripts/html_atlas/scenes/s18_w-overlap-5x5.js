/*
 * Scene 18 (#w-overlap-5x5): 重叠窗口的假相关
 * Canvas-Only MUTE Wordless Standard + Manim Motion + TradingView K-Lines:
 *   - Top-Left: Sliding 5-day windows (t and t+1) rendered as authentic TV K-lines (drawTVCandles)
 *   - Right: 5x5 covariance matrix (grid & headers faintly visible from t=0) with 4 shared candles
 *            physically flying from the TV K-lines into off-diagonal cells (r, r+1) to light up
 *            \sigma_0^2 and \rho_1 = 4/5 = 0.80
 *   - Bottom-Left: Aligned TradingView Purge + Embargo sub-pane breaking 5-day label leakage
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    panel: 'rgba(15, 23, 42, 0.86)',
    grid: 'rgba(148, 163, 184, 0.12)',
    axis: 'rgba(148, 163, 184, 0.36)',
    gold: '#f7b731',
    cyan: '#38bdf8',
    up: '#ef5350',
    down: '#26a69a',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#64748b',
    label: '#94a3b8'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seg(t, a, b) {
    if (b <= a) return t >= b ? 1 : 0;
    return clamp01((t - a) / (b - a));
  }

  function easeOutCubic(t) {
    var u = 1 - clamp01(t);
    return 1 - u * u * u;
  }

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h);
    ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr);
    ctx.arcTo(x, y, x + rr, y, rr);
    ctx.closePath();
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 10.5) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts);
    }
    var o = opts || {};
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, {
      size: o.size || 11,
      color: o.color || C.ivory,
      weight: o.weight || '600',
      align: o.align || 'center',
      baseline: o.baseline || 'middle'
    });
    return { width: 60, height: 14 };
  }

  function fallbackGBM(n, startP, vol, seed) {
    var out = [];
    var s = seed || 1801;
    function rnd() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return (s + 0.5) / 4294967296;
    }
    var prev = startP;
    for (var i = 0; i < n; i++) {
      var u1 = Math.max(1e-6, rnd()), u2 = rnd();
      var z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      var o = prev * (1 + (rnd() - 0.5) * 0.004);
      var c = o * Math.exp(vol * z);
      var sp = Math.abs(c - o) * 0.45 + o * vol * 0.55;
      out.push({ o: o, h: Math.max(o, c) + sp, l: Math.min(o, c) - sp, c: c });
      prev = c;
    }
    return out;
  }

  function buildCandles(n, opts, seed) {
    if (typeof root.genBrownianCandles === 'function') {
      return root.genBrownianCandles(n, opts);
    }
    return fallbackGBM(n, opts.start || 2.95, opts.vol || 0.015, seed);
  }

  function priceBounds(candles) {
    var lo = Infinity, hi = -Infinity;
    for (var i = 0; i < candles.length; i++) {
      if (candles[i].l < lo) lo = candles[i].l;
      if (candles[i].h > hi) hi = candles[i].h;
    }
    var pad = (hi - lo) * 0.12 || 0.04;
    return { minP: lo - pad, maxP: hi + pad };
  }

  root.SCENE_STUDIO['w-overlap-5x5'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    // 24 tight TV K-line candles: Window t = [14..18], Window t+1 = [15..19], shared = [15,16,17,18]
    var TOP_CANDLES = buildCandles(24, {
      start: 2.92,
      targetRet: 0.035,
      vol: 0.014,
      seed: 201805,
      shocks: [{ idx: 15, ret: -0.022 }, { idx: 17, ret: 0.024 }, { idx: 18, ret: -0.018 }]
    }, 201805);
    var topBounds = priceBounds(TOP_CANDLES);
    var TOP_DATE_TICKS = [
      { idx: 2, label: '09-18' },
      { idx: 8, label: '09-26' },
      { idx: 14, label: '10-10' },
      { idx: 19, label: '10-17' }
    ];

    // 28 tight TV K-line candles for Purge + Embargo sub-pane
    // Clean train [0..12], Purge [13..16], Embargo [17..18], Clean test [19..27]
    var BOT_CANDLES = buildCandles(28, {
      start: 2.88,
      targetRet: 0.055,
      vol: 0.013,
      seed: 201828,
      shocks: [{ idx: 14, ret: -0.019 }, { idx: 21, ret: 0.021 }]
    }, 201828);
    var botBounds = priceBounds(BOT_CANDLES);

    var ww = 690;
    var wh = 435;
    var dur = 12.0;

    var SUBTITLES = [
      { p0: 0.000, p1: 0.280, text: '上一幕的 $\\mathrm{EWMA}$ 按日滚动更新，但我们的对冲策略每 $5$ 个交易日调仓一次，所以模型需要直接预测未来 $5$ 日已实现波动率 $\\text{RV}_5$。看左上角日线：相邻两天的 $5$ 日窗口只错开 $1$ 天，中间足足重叠了 $4$ 根相同的 $\\mathrm{K}$ 线。' },
      { p0: 0.280, p1: 0.520, text: '把这两个窗口展开成右侧的 $5 \\times 5$ 协方差矩阵：共享的 $4$ 根 $\\mathrm{K}$ 线依次落进次对角线的 $4$ 个格子，各自贡献一份单日收益方差 $\\sigma_0^2$，其余不重合的格子全为 $0$。' },
      { p0: 0.520, p1: 0.660, text: '哪怕每日收益完全独立，相邻两期样本的一阶自相关系数 $\\rho_1$ 也会被窗口重叠硬生生拉到 $\\rho_1 = \\frac{4\\sigma_0^2}{5\\sigma_0^2} = 0.80$——高序列相关性纯粹是共用数据的假象。' },
      { p0: 0.660, p1: 0.780, text: '训练预测模型时，我们要把历史切成训练集（用来学参数）和测试集（用来验泛化）。如果直接一刀切，看左下角红框：训练集末尾样本的 $5$ 日目标直接跨界伸进测试集，把未来数据泄给了训练。' },
      { p0: 0.780, p1: 1.010, text: '我们的做法是在切分边界左侧用 $\\text{Purge}$ 剔除所有跨界重叠样本，再在右侧留出 $\\text{Embargo}$ 隔离缓冲带，既对齐 $5$ 日持有期，又把未来信息泄漏彻底切干净。' }
    ];

    return root.createStudioStage(el, {
      height: wh,
      duration: dur,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = (typeof root.applyTrackCamera === 'function')
          ? root.applyTrackCamera(ctx, w, h, ww, wh, [
              { p: 0.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.0 },
              { p: 1.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.0 }
            ], p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // =================================================================
        // Beat timings & Strict Single-Focal-Point Dimming
        // =================================================================
        var pSlide = easeInOutCubic(seg(p, 0.04, 0.34)); // at p=0.18 -> ~0.44 (mid-slide!)
        var pDrop  = seg(p, 0.32, 0.66);                 // at p=0.55 -> ~0.68 (2 landed, 2 in mid-flight!)
        var pMatrixDone = easeOutCubic(seg(p, 0.52, 0.70));
        var pPurge = easeInOutCubic(seg(p, 0.66, 0.88)); // at p=0.90 -> 1.0 (sliced & isolated!)

        var tB1toB2 = easeInOutCubic(seg(p, 0.28, 0.34));
        var tB2toB3 = easeInOutCubic(seg(p, 0.63, 0.69));
        var alphaTop = lerp(lerp(1.0, 0.22, tB1toB2), 0.15, tB2toB3);
        var alphaMat = lerp(lerp(0.14, 1.0, tB1toB2), 0.15, tB2toB3);
        var alphaBot = lerp(0.14, 1.0, tB2toB3);

        // =================================================================
        // 1. TOP-LEFT PANE: TV K-Line Sliding 5-Day Windows (t & t+1)
        // =================================================================
        ctx.save();
        ctx.globalAlpha *= alphaTop;
        var kx = 54, ky = 30, kw = 300, kh = 160;
        var kBot = ky + kh;
        var minP = topBounds.minP, maxP = topBounds.maxP;
        var nTop = TOP_CANDLES.length; // 24 tight TV candles
        var stepX = kw / nTop;

        function topPriceY(val) {
          return kBot - ((val - minP) / (maxP - minP)) * kh;
        }

        // Y-axis ticks & grid (always visible from t=0)
        for (var gi = 0; gi <= 3; gi++) {
          var pv = minP + (maxP - minP) * (gi / 3);
          var yy = topPriceY(pv);
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(kx, yy);
          ctx.lineTo(kx + kw, yy);
          ctx.stroke();
          drawTag(ctx, pv.toFixed(2), kx - 6, yy, {
            size: 9.5, color: C.muted, align: 'right', mono: true
          });
        }

        // Axis border
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(kx, ky);
        ctx.lineTo(kx, kBot);
        ctx.lineTo(kx + kw, kBot);
        ctx.stroke();

        // Highlight 4 shared bars [15..18] once window t+1 slides
        if (pSlide > 0.15) {
          var hlAlpha = clamp01((pSlide - 0.15) / 0.85) * 0.15;
          ctx.fillStyle = 'rgba(247, 183, 49, ' + hlAlpha.toFixed(3) + ')';
          ctx.fillRect(kx + 15 * stepX, ky, 4 * stepX, kh);
        }

        // Authentic TradingView K-lines via window.drawTVCandles (24 tight bars)
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, TOP_CANDLES, kx, ky, kw, kh, {
            minPrice: minP,
            maxPrice: maxP,
            gridLines: 0,
            upColor: C.up,
            downColor: C.down
          });
        }

        // X-axis date labels (always visible from t=0)
        for (var di = 0; di < TOP_DATE_TICKS.length; di++) {
          var tk = TOP_DATE_TICKS[di];
          drawTag(ctx, tk.label, kx + (tk.idx + 0.5) * stepX, kBot + 11, {
            size: 9, color: (tk.idx >= 14 && pSlide > 0.4) ? C.gold : C.muted, mono: true
          });
        }

        // Window t bracket [14..18] (gold)
        var wtX = kx + 14 * stepX + 1;
        var wtW = 5 * stepX - 2;
        ctx.save();
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.8;
        roundRect(ctx, wtX, ky + 3, wtW, kh - 6, 5);
        ctx.stroke();
        drawMathSafe(ctx, '\\text{窗口 }t', wtX - 4, ky - 11, {
          size: 10.5, color: C.gold, align: 'right', weight: 'bold'
        });

        // Window t+1 bracket sliding from [14..18] -> [15..19] (cyan)
        var wt1Start = lerp(14, 15, pSlide);
        var wt1X = kx + wt1Start * stepX + 1;
        ctx.strokeStyle = C.cyan;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        roundRect(ctx, wt1X, ky + 9, wtW, kh - 12, 5);
        ctx.stroke();
        ctx.setLineDash([]);
        drawMathSafe(ctx, '\\text{窗口 }t+1', wt1X + wtW + 4, ky - 11, {
          size: 10.5, color: C.cyan, align: 'left', weight: 'bold'
        });
        // Motion arrow showing 1-bar slide while in motion
        if (pSlide > 0.05 && pSlide < 0.95) {
          var arrX = wt1X + wtW + 6;
          var arrY = ky + kh * 0.5;
          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(arrX - 8, arrY);
          ctx.lineTo(arrX + 6, arrY);
          ctx.moveTo(arrX + 2, arrY - 4);
          ctx.lineTo(arrX + 6, arrY);
          ctx.lineTo(arrX + 2, arrY + 4);
          ctx.stroke();
        }
        ctx.restore();
        ctx.restore(); // end TOP-LEFT PANE

        // =================================================================
        // 2. RIGHT COLUMN: 5x5 Covariance Matrix (visible from t=0)
        // =================================================================
        ctx.save();
        ctx.globalAlpha *= alphaMat;
        var gx = 436, gy = 58, cell = 44;
        var rowLabels = ['r_t', 'r_{t-1}', 'r_{t-2}', 'r_{t-3}', 'r_{t-4}'];
        var colLabels = ['r_{t+1}', 'r_t', 'r_{t-1}', 'r_{t-2}', 'r_{t-3}'];

        // Matrix title micro-tag
        drawMathSafe(ctx, '5\\times 5\\text{ 协方差}', gx + cell * 2.5, 16, {
          size: 11, color: C.label, align: 'center', weight: 'bold'
        });

        for (var i = 0; i < 5; i++) {
          drawMathSafe(ctx, rowLabels[i], gx - 9, gy + (i + 0.5) * cell, {
            size: 10.5, color: i < 4 ? C.gold : C.muted, align: 'right', mathMode: true
          });
          drawMathSafe(ctx, colLabels[i], gx + (i + 0.5) * cell, gy - 12, {
            size: 10.5, color: i >= 1 ? C.cyan : C.muted, align: 'center', mathMode: true
          });
        }

        // Draw 5x5 grid cells
        for (var r = 0; r < 5; r++) {
          for (var c = 0; c < 5; c++) {
            var cx = gx + c * cell;
            var cy = gy + r * cell;
            var isOffDiag = (c === r + 1); // 4 shared cells: (0,1),(1,2),(2,3),(3,4)

            // Individual cell arrival progress when flying candle lands (dissolves BEFORE σ_0^2 appears!)
            var cellOrder = 3 - r; // r=3 (candle 15) .. r=0 (candle 18)
            var localCellT = isOffDiag ? seg(pDrop, cellOrder * 0.14, cellOrder * 0.14 + 0.52) : 0;
            var landed = isOffDiag ? clamp01((localCellT - 0.72) / 0.20) : 0;

            ctx.save();
            ctx.fillStyle = isOffDiag
              ? 'rgba(247, 183, 49, ' + (0.06 + 0.28 * landed).toFixed(3) + ')'
              : 'rgba(148, 163, 184, 0.04)';
            ctx.fillRect(cx + 1.5, cy + 1.5, cell - 3, cell - 3);

            ctx.strokeStyle = isOffDiag && landed > 0.1
              ? 'rgba(247, 183, 49, ' + (0.28 + 0.55 * landed).toFixed(3) + ')'
              : 'rgba(148, 163, 184, 0.18)';
            ctx.lineWidth = isOffDiag && landed > 0.1 ? 1.5 : 1;
            ctx.strokeRect(cx + 1.5, cy + 1.5, cell - 3, cell - 3);

            if (isOffDiag && landed > 0.05) {
              ctx.globalAlpha *= landed;
              drawMathSafe(ctx, '\\sigma_0^2', cx + cell * 0.5, cy + cell * 0.5, {
                size: 12, color: C.gold, align: 'center', mathMode: true, weight: 'bold'
              });
            } else if (!isOffDiag && pMatrixDone > 0.05) {
              ctx.globalAlpha *= pMatrixDone * 0.65;
              drawTag(ctx, '0', cx + cell * 0.5, cy + cell * 0.5, {
                size: 10.5, color: C.muted, mono: true
              });
            }
            ctx.restore();
          }
        }

        // =================================================================
        // 3. FLYING 4 SHARED CANDLES (TV K-line -> Off-Diagonal Cells)
        // =================================================================
        if (pDrop > 0.001 && pDrop < 0.995) {
          // Shared candles are TOP_CANDLES[15..18] -> map to r = 3, 2, 1, 0 -> cell (r, r+1)
          for (var si = 0; si < 4; si++) {
            var candleIdx = 15 + si; // 15..18
            var targetR = 3 - si;   // 3..0
            var targetC = targetR + 1;
            var localT = seg(pDrop, si * 0.14, si * 0.14 + 0.52);
            if (localT <= 0.001 || localT >= 0.999) continue;

            var eT = easeInOutCubic(localT);
            var srcX = kx + (candleIdx + 0.5) * stepX;
            var cd = TOP_CANDLES[candleIdx];
            var srcY = (topPriceY(cd.h) + topPriceY(cd.l)) * 0.5;
            var srcH = Math.max(10, topPriceY(cd.l) - topPriceY(cd.h));

            var dstX = gx + (targetC + 0.5) * cell;
            var dstY = gy + (targetR + 0.5) * cell;

            // Smooth parabolic arc across the gap; dissolves into σ_0^2 BEFORE landing (at localT=0.72)
            var curX = lerp(srcX, dstX, eT);
            var arcLift = Math.sin(eT * Math.PI) * 34;
            var curY = lerp(srcY, dstY, eT) - arcLift;
            var curScale = lerp(1.0, 0.42, eT);
            var alpha = localT < 0.52 ? 0.95 : clamp01((0.72 - localT) / 0.20);
            if (alpha <= 0.01) continue;

            // Faint trajectory guide
            ctx.save();
            ctx.strokeStyle = 'rgba(247, 183, 49, ' + (0.22 * alpha).toFixed(3) + ')';
            ctx.lineWidth = 1.1;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(srcX, srcY);
            ctx.quadraticCurveTo((srcX + dstX) * 0.5, Math.min(srcY, dstY) - 34, dstX, dstY);
            ctx.stroke();
            ctx.setLineDash([]);

            // Draw mini-candle in flight
            var isUp = cd.c >= cd.o;
            var col = isUp ? C.up : C.down;
            var cw = Math.max(4, stepX * 0.5 * curScale);
            var ch = Math.max(6, srcH * curScale);
            ctx.globalAlpha *= alpha;
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(curX, curY - ch * 0.65);
            ctx.lineTo(curX, curY + ch * 0.65);
            ctx.stroke();
            ctx.fillStyle = col;
            ctx.fillRect(curX - cw * 0.5, curY - ch * 0.4, cw, ch * 0.8);
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1;
            ctx.strokeRect(curX - cw * 0.5, curY - ch * 0.4, cw, ch * 0.8);
            ctx.restore();
          }
        }

        // Formula below 5x5 matrix (no extra text tags)
        ctx.save();
        ctx.globalAlpha *= 0.25 + 0.75 * pMatrixDone;
        drawMathSafe(ctx, '\\rho_1 = \\frac{4\\sigma_0^2}{5\\sigma_0^2} = \\frac{4}{5} = 0.80', gx + cell * 2.5, 344, {
          size: 15.5, color: pMatrixDone > 0.4 ? C.gold : C.muted, align: 'center', mathMode: true, weight: 'bold'
        });
        ctx.restore();
        ctx.restore(); // end RIGHT COLUMN

        // =================================================================
        // 4. BOTTOM-LEFT PANE: Aligned TV Purge + Embargo Sub-Pane (28 tight bars)
        // =================================================================
        ctx.save();
        ctx.globalAlpha *= alphaBot;
        var px = 54, py = 244, pw = 300, ph = 148;
        var pBot = py + ph;
        var nBot = BOT_CANDLES.length; // 28
        var bStep = pw / nBot;
        var splitIdx = 17; // Clean train [0..12], Purge [13..16], Embargo [17..18], Test [19..27]
        var splitX = px + splitIdx * bStep;

        // Subtle grid lines (always visible from t=0)
        [0.25, 0.50, 0.75].forEach(function (frac) {
          var yy = py + ph * frac;
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px, yy);
          ctx.lineTo(px + pw, yy);
          ctx.stroke();
        });

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, pBot);
        ctx.lineTo(px + pw, pBot);
        ctx.stroke();

        // Render Purge (bars 13..16) & Embargo (bars 17..18) zones
        var purgeW = 4 * bStep * pPurge;
        var embargoW = 2 * bStep * pPurge;
        if (pPurge > 0.02) {
          // Purge zone (left of splitX)
          ctx.fillStyle = 'rgba(239, 83, 80, 0.20)';
          ctx.fillRect(splitX - purgeW, py, purgeW, ph);
          // Embargo zone (right of splitX)
          ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
          ctx.fillRect(splitX, py, embargoW, ph);
        }

        // Authentic TV K-lines in Purge + Embargo sub-pane:
        // Left clean train [0..12], Purge+Embargo [13..18] physically drop & dim, Test [19..27]
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, BOT_CANDLES.slice(0, 13), px, py + 12, 13 * bStep, ph - 16, {
            minPrice: botBounds.minP, maxPrice: botBounds.maxP, gridLines: 0, upColor: C.up, downColor: C.down
          });
          // Purged & Embargoed candles physically drop & fade when sliced
          ctx.save();
          ctx.globalAlpha *= lerp(1.0, 0.22, pPurge);
          ctx.translate(0, lerp(0, 14, pPurge));
          root.drawTVCandles(ctx, BOT_CANDLES.slice(13, 19), px + 13 * bStep, py + 12, 6 * bStep, ph - 16, {
            minPrice: botBounds.minP, maxPrice: botBounds.maxP, gridLines: 0, upColor: C.up, downColor: C.down
          });
          ctx.restore();
          root.drawTVCandles(ctx, BOT_CANDLES.slice(19), px + 19 * bStep, py + 12, 9 * bStep, ph - 16, {
            minPrice: botBounds.minP, maxPrice: botBounds.maxP, gridLines: 0, upColor: C.up, downColor: C.down
          });
        }

        // Physical laser slice lines at Purge boundary (bar 13) and Embargo boundary (bar 19)
        if (pPurge > 0.05) {
          ctx.save();
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(splitX - purgeW, py);
          ctx.lineTo(splitX - purgeW, pBot);
          ctx.stroke();
          ctx.strokeStyle = C.cyan;
          ctx.beginPath();
          ctx.moveTo(splitX + embargoW, py);
          ctx.lineTo(splitX + embargoW, pBot);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Overlapping 5-day label bracket from last train sample:
        // Before purge: starts at bar 16, spans 5 bars [16..20] -> crosses splitX into Test (red)!
        // After purge:  snaps left to [8..12] -> cleanly inside Train before Purge line (teal)!
        var labelStartBar = lerp(16, 8, pPurge);
        var lx = px + labelStartBar * bStep + 1;
        var lw = 5 * bStep - 2;
        var isLeaking = pPurge < 0.65;
        ctx.save();
        ctx.strokeStyle = isLeaking ? C.up : C.down;
        ctx.lineWidth = 2.0;
        roundRect(ctx, lx, py + 4, lw, ph - 8, 5);
        ctx.stroke();
        ctx.restore();

        // Split boundary dashed line
        ctx.save();
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(splitX, py);
        ctx.lineTo(splitX, pBot);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Micro-tags for Train / Purge / Embargo / Test
        drawTag(ctx, '训练集', px + 6.5 * bStep, py - 10, { size: 10, color: C.gold, weight: 'bold' });
        drawTag(ctx, '测试集', px + 23.5 * bStep, py - 10, { size: 10, color: C.cyan, weight: 'bold' });
        if (pPurge > 0.35) {
          ctx.save();
          ctx.globalAlpha *= clamp01((pPurge - 0.35) / 0.45);
          drawTag(ctx, 'Purge 剔除重叠', splitX - 6, pBot + 11, { size: 9, color: C.up, align: 'right', weight: 'bold' });
          drawTag(ctx, 'Embargo 隔离缓冲', splitX + 6, pBot + 11, { size: 9, color: C.label, align: 'left', weight: 'bold' });
          ctx.restore();
        } else {
          drawTag(ctx, '切分边界', splitX, pBot + 11, { size: 9.5, color: C.muted });
        }

        ctx.restore(); // end BOTTOM-LEFT PANE
        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
