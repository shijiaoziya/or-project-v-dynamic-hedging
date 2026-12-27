/*
 * Scene 17 (#w-ewma-ghost): 均线的幽灵跳变
 * Standard 2-Pane TradingView Layout + Live Per-Candle Weight Strip (driven by data.ewma_real):
 *   - Top Main TV Pane: 510880 TV K-Lines (drawTVCandles) with explicit Y-ticks & clear 02-03 -8.97% callout
 *   - Middle Aligned Weight Strip: Live per-candle MA20 flat 5% window vs EWMA 0.06*0.94^k decaying bars
 *   - Bottom Aligned TV Sub-Pane: 20日均线 (white) vs EWMA (λ=0.94, gold) + right-aligned dark-pill callouts
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    grid: 'rgba(148, 163, 184, 0.12)',
    axis: 'rgba(148, 163, 184, 0.35)',
    ivory: '#f8fafc',
    gold: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    muted: '#94a3b8',
    whiteDash: 'rgba(248, 250, 252, 0.62)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seg(t, a, b) {
    if (b <= a) return t >= b ? 1 : 0;
    return clamp((t - a) / (b - a), 0, 1);
  }

  function easeOutCubic(t) {
    var u = 1 - clamp(t, 0, 1);
    return 1 - u * u * u;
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

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, opts);
    } else {
      var o = opts || {};
      ctx.save();
      ctx.font = (o.weight || 'normal') + ' ' + (o.size || 11) + 'px ' + SANS;
      ctx.fillStyle = o.color || C.ivory;
      ctx.textAlign = o.align || 'left';
      ctx.textBaseline = o.baseline || 'middle';
      ctx.fillText(String(expr).replace(/[$\\{}]/g, ''), x, y);
      ctx.restore();
    }
  }

  function drawPillCallout(ctx, expr, x, y, opts) {
    var o = opts || {};
    var padX = o.padX != null ? o.padX : 7;
    var padY = o.padY != null ? o.padY : 4;
    var sz = o.size || 10.5;
    var align = o.align || 'left';
    var m = (typeof root.measureMath === 'function')
      ? root.measureMath(ctx, expr, { size: sz, weight: o.weight || 'bold' })
      : { width: String(expr).length * sz * 0.65, ascent: sz * 0.8, descent: sz * 0.2 };
    var w = m.width + padX * 2;
    var h = (m.ascent + m.descent) + padY * 2;
    var bx = align === 'left' ? x : (align === 'right' ? x - w : x - w * 0.5);
    var by = y - h * 0.5;

    ctx.save();
    roundRect(ctx, bx, by, w, h, 5);
    ctx.fillStyle = o.bg || 'rgba(11, 15, 25, 0.92)';
    ctx.fill();
    ctx.strokeStyle = o.border || 'rgba(148, 163, 184, 0.38)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    var tx = align === 'left' ? bx + padX : (align === 'right' ? bx + w - padX : bx + w * 0.5);
    drawMathSafe(ctx, expr, tx, y, {
      size: sz,
      color: o.color || C.ivory,
      weight: o.weight || 'bold',
      align: align,
      baseline: 'middle'
    });
  }

  function buildCandlesFromReturns(rets, crashIdx) {
    var candles = [];
    var prev = 2.95;
    for (var i = 0; i < rets.length; i++) {
      var r = rets[i] || 0;
      var c = prev * (1 + r / 100);
      var gap = (i === crashIdx) ? -0.022 : (((i % 3) - 1) * 0.0012);
      var o = prev * (1 + gap);
      var wick = (i === crashIdx) ? 0.012 : (0.007 + (i % 4) * 0.0025);
      var h = Math.max(o, c) + wick;
      var l = Math.min(o, c) - wick;
      candles.push({ o: o, h: h, l: l, c: c });
      prev = c;
    }
    return candles;
  }

  root.SCENE_STUDIO['w-ewma-ghost'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var ewData = (data && data.ewma_real) ? data.ewma_real : data;
    if (!ewData || !ewData.dates || !ewData.dates.length) return null;

    var dates = ewData.dates;
    var rets = ewData.ret_1d_pct || [];
    var ma20 = ewData.ma20_ann_pct || [];
    var ewma = ewData.ewma_ann_pct || [];
    var crashIdx = ewData.crash_idx != null ? ewData.crash_idx : 59;
    var ghostIdx = ewData.ghost_drop_idx != null ? ewData.ghost_drop_idx : 79;
    var n = dates.length;

    var candles = buildCandlesFromReturns(rets, crashIdx);
    var minP = 2.58;
    var maxP = 3.22;

    var ww = 760;
    var wh = 420;
    var keyframes = [
      { p: 0.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.0 },
      { p: 1.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.0 }
    ];

    var SUBTITLES = [
      { p0: 0.000, p1: 0.218, text: '怎么把近期波动实时估计出来？看这 $85$ 个交易日的三层联动图：上方是 $510880$ 的日线，中间是每日样本权重，下方同步对比白色 $20$ 日等权滚动波动率与金色指数加权移动平均 $\\mathrm{EWMA}\\;(\\lambda=0.94)$。' },
      { p0: 0.218, p1: 0.400, text: '行情走到 $2020\\text{-}02\\text{-}03$，单日暴跌 $-8.97\\%$ 砸下来，两条波动率曲线同步向上拉起，白色 $20$ 日滑动窗口也把这根暴跌柱框进了计算区间。' },
      { p0: 0.400, p1: 0.633, text: '随着窗口继续向右平移，问题暴露了：中间权重带里，$20$ 日等权对这根旧暴跌柱连续 $19$ 天死死维持 $5\\%$ 的平坦权重，把波动率读数滞后地拖在高位平台；而 $\\mathrm{EWMA}$ 每天按 $\\lambda=0.94$ 递减记忆。' },
      { p0: 0.633, p1: 0.780, text: '紧盯第 $20$ 天这一刻：这天市场本身风平浪静，但 $02\\text{-}03$ 那根暴跌柱刚好滑出白框、权重从 $5\\%$ 瞬间归零，白色曲线凭空跳水 $36.59\\% \\to 21.59\\%$——这就是滞后导致的幽灵跳变，而金色 $\\mathrm{EWMA}$ 稳稳停在 $29.05\\%$。' },
      { p0: 0.780, p1: 1.010, text: '靠指数衰减权重 $0.06 \\times 0.94^k$ 和 $11.20$ 个交易日的半衰期，$\\mathrm{EWMA}$ 既对新冲击响应灵敏，又能让旧冲击平滑淡出，彻底消除滑动窗口带来的虚假跳变。' }
    ];

    return root.createStudioStage(el, {
      height: wh,
      duration: 11.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = root.applyTrackCamera(ctx, w, h, ww, wh, keyframes, p);
        cam.apply(ctx);

        // Layout: Standard TradingView 2-Pane + Aligned Per-Candle Weight Strip
        var padL = 52;
        var padR = 166;
        var pw = ww - padL - padR;
        var stepX = pw / n;

        var kTop = 24;
        var kH = 148;
        var kBot = kTop + kH;

        var wTop = kBot + 6;
        var wH = 44;
        var wBot = wTop + wH;

        var vTop = wBot + 16;
        var vH = 148;
        var vBot = vTop + vH;
        var maxVol = 45;

        function xOf(i) { return padL + (i + 0.5) * stepX; }
        function yVol(v) { return vTop + (1 - v / maxVol) * vH; }

        // Timeline cursor
        var pInit = easeOutCubic(seg(t, 0.0, 2.4));
        var pSlide = seg(t, 4.4, 7.6);

        var curIdx;
        if (t < 2.4) curIdx = Math.round(lerp(0, crashIdx - 1, pInit));
        else if (t < 4.4) curIdx = crashIdx;
        else curIdx = Math.round(lerp(crashIdx, n - 1, pSlide));
        curIdx = clamp(curIdx, 0, n - 1);

        // -----------------------------------------------------------------
        // 1. Always-visible Grids, Y-Axes & Dates (Frame 1 ready, zoom=1.0)
        // -----------------------------------------------------------------
        // Top K-line explicit Y-ticks
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        [2.60, 2.80, 3.00, 3.20].forEach(function (pv) {
          var ky = kTop + kH - ((pv - minP) / (maxP - minP)) * kH;
          ctx.beginPath();
          ctx.moveTo(padL, ky);
          ctx.lineTo(padL + pw, ky);
          ctx.stroke();
          drawMathSafe(ctx, pv.toFixed(2), padL - 7, ky, {
            size: 9.5, color: C.muted, align: 'right', mathMode: true
          });
        });

        // Weight strip explicit Y-ticks (0%, 6%)
        [0, 0.06].forEach(function (wv) {
          var wy = wBot - (wv / 0.06) * wH;
          ctx.strokeStyle = C.grid;
          ctx.beginPath();
          ctx.moveTo(padL, wy);
          ctx.lineTo(padL + pw, wy);
          ctx.stroke();
          drawMathSafe(ctx, Math.round(wv * 100) + '\\%', padL - 7, wy, {
            size: 9, color: C.muted, align: 'right', mathMode: true
          });
        });

        // Bottom Vol sub-pane explicit Y-ticks (0%, 15%, 30%, 45%)
        [0, 15, 30, 45].forEach(function (vv) {
          var yy = yVol(vv);
          ctx.strokeStyle = C.grid;
          ctx.beginPath();
          ctx.moveTo(padL, yy);
          ctx.lineTo(padL + pw, yy);
          ctx.stroke();
          drawMathSafe(ctx, vv + '\\%', padL - 7, yy, {
            size: 10, color: C.muted, align: 'right', mathMode: true
          });
        });

        // Pane headers & dividers
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, kBot); ctx.lineTo(padL + pw, kBot);
        ctx.moveTo(padL, wBot); ctx.lineTo(padL + pw, wBot);
        ctx.stroke();

        drawMathSafe(ctx, '510880 K线', padL + 4, kTop - 11, { size: 10, color: C.muted, align: 'left' });
        drawMathSafe(ctx, '权重', padL + 4, wTop + 7, { size: 9, color: C.muted, align: 'left' });

        // X-axis date ticks (always visible)
        ctx.save();
        ctx.fillStyle = C.muted;
        ctx.font = '10px ' + MONO;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        ctx.fillText(dates[0], padL, vBot + 8);
        ctx.textAlign = 'center';
        ctx.fillText(dates[crashIdx], xOf(crashIdx), vBot + 8);
        ctx.textAlign = 'right';
        ctx.fillText(dates[n - 1], padL + pw, vBot + 8);
        ctx.restore();

        // -----------------------------------------------------------------
        // 2. Sliding 20-Day White Window across K-Line, Weight Strip & Vol Pane
        // -----------------------------------------------------------------
        var winStart = Math.max(0, curIdx - 19);
        var wx1 = padL + winStart * stepX;
        var wx2 = padL + (curIdx + 1) * stepX;
        ctx.save();
        ctx.fillStyle = 'rgba(248, 250, 252, 0.05)';
        ctx.strokeStyle = C.whiteDash;
        ctx.lineWidth = 1.2;
        ctx.fillRect(wx1, kTop, wx2 - wx1, kH);
        ctx.strokeRect(wx1, kTop, wx2 - wx1, kH);
        ctx.fillRect(wx1, vTop, wx2 - wx1, vH);
        ctx.strokeRect(wx1, vTop, wx2 - wx1, vH);
        ctx.restore();

        // -----------------------------------------------------------------
        // 3. Top Main TV K-Line Pane (510880 via drawTVCandles)
        // -----------------------------------------------------------------
        ctx.save();
        ctx.beginPath();
        ctx.rect(padL - 2, kTop - 2, (curIdx + 1) * stepX + 4, kH + 4);
        ctx.clip();
        var tvInfo = root.drawTVCandles(ctx, candles, padL, kTop, pw, kH, {
          upColor: C.up,
          downColor: C.down,
          minPrice: minP,
          maxPrice: maxP,
          gridLines: 0,
          highlightIdx: curIdx >= crashIdx ? crashIdx : undefined,
          highlightColor: 'rgba(38, 166, 154, 0.18)'
        });
        ctx.restore();

        // -----------------------------------------------------------------
        // 4. Middle Aligned Live Per-Candle Weight Bars (MA20 5% vs EWMA)
        // -----------------------------------------------------------------
        var wBarW = Math.max(stepX * 0.66, 1.8);
        var ma20CapY = wBot - (0.05 / 0.06) * wH;
        // White MA20 flat 5% window step (abruptly drops to 0 on exit!)
        ctx.save();
        ctx.fillStyle = 'rgba(248, 250, 252, 0.14)';
        ctx.fillRect(wx1, ma20CapY, wx2 - wx1, wBot - ma20CapY);
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(wx1, wBot);
        ctx.lineTo(wx1, ma20CapY);
        ctx.lineTo(wx2, ma20CapY);
        ctx.lineTo(wx2, wBot);
        ctx.stroke();

        // Gold EWMA exponentially decaying per-candle bars (0.06 * 0.94^k)
        for (var wi = 0; wi <= curIdx; wi++) {
          var kAge = curIdx - wi;
          var ewWt = 0.06 * Math.pow(0.94, kAge);
          var bh = (ewWt / 0.06) * wH;
          if (bh < 0.8) continue;
          var bx = xOf(wi) - wBarW * 0.5;
          ctx.fillStyle = kAge < 5 ? C.gold : 'rgba(247, 183, 49, 0.58)';
          ctx.fillRect(bx, wBot - bh, wBarW, bh);
        }
        ctx.restore();

        // -----------------------------------------------------------------
        // 5. Crash & Day-20 Ghost-Drop Vertical Dashed Lines
        // -----------------------------------------------------------------
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        if (curIdx >= crashIdx) {
          ctx.strokeStyle = 'rgba(38, 166, 154, 0.65)';
          ctx.beginPath();
          ctx.moveTo(xOf(crashIdx), kTop);
          ctx.lineTo(xOf(crashIdx), vBot);
          ctx.stroke();
        }
        if (curIdx >= ghostIdx) {
          ctx.strokeStyle = C.whiteDash;
          ctx.beginPath();
          ctx.moveTo(xOf(ghostIdx), kTop);
          ctx.lineTo(xOf(ghostIdx), vBot);
          ctx.stroke();
        }
        ctx.restore();

        // -----------------------------------------------------------------
        // 6. Bottom Aligned TV Sub-Pane Curves: 20日均线 (white) vs EWMA (gold)
        // -----------------------------------------------------------------
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = C.ivory;
        ctx.beginPath();
        for (var i = 0; i <= curIdx; i++) {
          if (i === 0) ctx.moveTo(xOf(i), yVol(ma20[i]));
          else ctx.lineTo(xOf(i), yVol(ma20[i]));
        }
        ctx.stroke();

        ctx.lineWidth = 2.6;
        ctx.strokeStyle = C.gold;
        ctx.beginPath();
        for (var j = 0; j <= curIdx; j++) {
          if (j === 0) ctx.moveTo(xOf(j), yVol(ewma[j]));
          else ctx.lineTo(xOf(j), yVol(ewma[j]));
        }
        ctx.stroke();
        ctx.restore();

        // Sub-pane legend (top-left of Vol sub-pane)
        ctx.fillStyle = C.ivory;
        ctx.fillRect(padL + 8, vTop + 9, 14, 2.2);
        drawMathSafe(ctx, '20日等权', padL + 26, vTop + 10, { size: 10, color: C.ivory, align: 'left' });

        ctx.fillStyle = C.gold;
        ctx.fillRect(padL + 84, vTop + 9, 14, 2.5);
        drawMathSafe(ctx, 'EWMA ($\\lambda=0.94$)', padL + 102, vTop + 10, { size: 10, color: C.gold, align: 'left' });

        // -----------------------------------------------------------------
        // 7. Crash Callout (clear of wicks!) & Day-20 Callouts (RIGHT of gx!)
        // -----------------------------------------------------------------
        if (curIdx >= crashIdx) {
          var cx = xOf(crashIdx);
          if (tvInfo && typeof tvInfo.priceToY === 'function') {
            var crashLowY = tvInfo.priceToY(candles[crashIdx].l);
            drawPillCallout(ctx, '02-03 -8.97%', cx - 8, crashLowY - 4, {
              size: 9.5,
              color: C.down,
              align: 'right',
              border: 'rgba(38, 166, 154, 0.55)'
            });
          }
        }

        if (curIdx >= ghostIdx) {
          var gx = xOf(ghostIdx);
          var yMa = yVol(ma20[ghostIdx]);
          var yEw = yVol(ewma[ghostIdx]);

          ctx.fillStyle = C.ivory;
          ctx.beginPath();
          ctx.arc(gx, yMa, 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = C.gold;
          ctx.beginPath();
          ctx.arc(gx, yEw, 4.5, 0, Math.PI * 2);
          ctx.fill();

          // Cleanly to the RIGHT of the Day-20 vertical dashed line (align: 'left' + dark pill)
          var labelX = gx + 10;
          var ewLabelY = Math.min(yEw - 4, yMa - 30);
          var maLabelY = Math.max(yMa + 16, ewLabelY + 38);

          drawPillCallout(ctx, 'EWMA 29.05%', labelX, ewLabelY, {
            size: 10.5,
            color: C.gold,
            align: 'left',
            border: 'rgba(247, 183, 49, 0.55)'
          });

          drawPillCallout(ctx, '36.59%→21.59%', labelX, maLabelY, {
            size: 10.5,
            color: C.ivory,
            align: 'left',
            border: 'rgba(248, 250, 252, 0.45)'
          });
        }

        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
