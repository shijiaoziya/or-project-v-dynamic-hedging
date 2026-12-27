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
    ivory: '#f8fafc',
    muted: '#64748b',
    pillSlate: '#94a3b8',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.38)'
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

  function hexToRgba(hex, alpha) {
    var h = hex.replace('#', '');
    var r = parseInt(h.slice(0, 2), 16);
    var g = parseInt(h.slice(2, 4), 16);
    var b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha.toFixed(3) + ')';
  }

  function lerpColor(hexA, hexB, t) {
    var u = clamp01(t);
    var a = hexA.replace('#', '');
    var b = hexB.replace('#', '');
    var r = Math.round(lerp(parseInt(a.slice(0, 2), 16), parseInt(b.slice(0, 2), 16), u));
    var g = Math.round(lerp(parseInt(a.slice(2, 4), 16), parseInt(b.slice(2, 4), 16), u));
    var bl = Math.round(lerp(parseInt(a.slice(4, 6), 16), parseInt(b.slice(4, 6), 16), u));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 12) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, opts);
    } else {
      drawTag(ctx, expr.replace(/[$\\{}]/g, ''), x, y, opts);
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 6, w * 0.5, h * 0.5);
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

  function drawPill(ctx, text, cx, cy, opts) {
    var o = opts || {};
    var fontSize = o.size || 11;
    var padX = o.padX || 8;
    var h = o.height || 20;
    ctx.save();
    ctx.font = (o.weight || '700') + ' ' + fontSize + 'px ' + (o.mono ? MONO : SANS);
    var tw = ctx.measureText(text).width;
    var w = tw + padX * 2;
    var x = cx - w * 0.5;
    var y = cy - h * 0.5;
    roundRectPath(ctx, x, y, w, h, o.radius || 6);
    ctx.fillStyle = o.bg || 'rgba(15, 23, 42, 0.94)';
    ctx.fill();
    ctx.strokeStyle = o.border || C.pillSlate;
    ctx.lineWidth = o.lineWidth || 1.2;
    ctx.stroke();
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
    return { x: x, y: y, w: w, h: h };
  }

  function resolveEwmaData(data) {
    var src = null;
    if (data && Array.isArray(data.dates) && Array.isArray(data.ret_1d_pct)) {
      src = data;
    } else if (data && data.ewma_real && Array.isArray(data.ewma_real.dates)) {
      src = data.ewma_real;
    } else if (root.ATLAS_DATA && root.ATLAS_DATA.ewma_real) {
      src = root.ATLAS_DATA.ewma_real;
    }

    if (!src) {
      // Minimal deterministic fallback if bundle is absent in standalone harness
      var fbDates = [];
      var fbRets = [];
      for (var k = 0; k < 85; k++) {
        fbDates.push('D' + (k + 1));
        fbRets.push(k === 59 ? -8.9735 : (k >= 57 && k <= 62 ? (k % 2 === 0 ? 1.8 : -2.6) : Math.sin(k * 1.7) * 0.9));
      }
      src = { ticker: '510880', crash_date: '2020-02-03', crash_idx: 59, dates: fbDates, ret_1d_pct: fbRets };
    }

    var dates = src.dates;
    var rets = src.ret_1d_pct;
    var crashIdx = typeof src.crash_idx === 'number' ? src.crash_idx : 59;
    var crashDate = src.crash_date || (dates[crashIdx] || '2020-02-03');

    // Reconstruct 85-day 510880 normalized price candles from daily returns
    var candles = [];
    var price = 100.0;
    var minP = price;
    var maxP = price;
    for (var i = 0; i < rets.length; i++) {
      var r = rets[i];
      var op = price;
      var cl = op * (1 + r / 100);
      var body = Math.abs(cl - op);
      var wick = Math.max(0.18, body * 0.28);
      var hi = Math.max(op, cl) + wick * (0.45 + 0.25 * Math.abs(Math.sin(i * 1.3)));
      var lo = Math.min(op, cl) - wick * (0.45 + 0.25 * Math.abs(Math.cos(i * 1.7)));
      candles.push({ o: op, h: hi, l: lo, c: cl, r: r, date: dates[i] });
      if (hi > maxP) maxP = hi;
      if (lo < minP) minP = lo;
      price = cl;
    }
    var padP = (maxP - minP) * 0.08 || 1.0;

    return {
      ticker: src.ticker || '510880',
      dates: dates,
      rets: rets,
      candles: candles,
      crashIdx: crashIdx,
      crashDate: crashDate,
      minPrice: minP - padP,
      maxPrice: maxP + padP
    };
  }

  root.SCENE_STUDIO['w-vol-cluster-causal'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var ewma = resolveEwmaData(data);
    var nDays = ewma.rets.length;
    var crashIdx = ewma.crashIdx;

    // Fixed zoom = 1.0 camera across all beats
    var keyframes = [
      { p: 0.00, cx: 360, cy: 210, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 210, zoom: 1.0 }
    ];

    var dateTicks = [
      { idx: 0, label: '19-11' },
      { idx: 21, label: '19-12' },
      { idx: 43, label: '20-01' },
      { idx: crashIdx, label: '20-02-03' },
      { idx: Math.min(nDays - 1, 79), label: '20-03' }
    ];

    var SUBTITLES = [
      { p0: 0.000, p1: 0.220, text: '从这里正式进入第二章的风险与波动率建模。先看 $510880$ 这 $85$ 个交易日的真实走势和日收益 $r_t$：红涨绿跌来回切换，方向几乎像白噪声，很难靠它稳定预测明天涨跌。' },
      { p0: 0.220, p1: 0.350, text: '盯住 $2020\\text{-}02\\text{-}03$ 这一根 $-8.97\\%$ 的单日急跌。既然收益的正负方向难以捉摸，我们就换个维度——不再赌涨跌方向，转而看波动幅度的大小。' },
      { p0: 0.350, p1: 0.680, text: '把所有负收益柱向上翻折成绝对波动 $|r_t|$，规律立刻清晰了：平静期矮柱连成一片，暴跌前后高柱密集扎堆——这就是金融时间序列典型的波动率扎堆，说明波动幅度比方向好预测得多。' },
      { p0: 0.680, p1: 0.820, text: '但预测波动率必须守住一条铁律：严格的因果边界 $\\mathcal{F}_t$。站在 $2020\\text{-}02\\text{-}03$ 收盘这一刻，右侧未来行情全部被迷雾封锁，建模和回测绝不允许偷看哪怕一天的未来收益。' },
      { p0: 0.820, p1: 1.010, text: '即便只用截止今日的历史信息 $\\mathcal{F}_t$，当天的极端冲击也会立刻把条件波动率预期 $\\mathbb{E}[\\sigma_{t+1} \\mid \\mathcal{F}_t]$ 从 $2.5\\%$ 的常态基准拉升到 $5.5\\%$，提醒对冲系统在余震扩散前提前加仓防守。' }
    ];

    var state = root.createStudioStage(el, {
      height: 420,
      duration: 10.5,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = root.applyTrackCamera(ctx, w, h, 720, 420, keyframes, p);
        cam.apply(ctx);

        // Peak crimson impact on 2020-02-03 (-8.97%) shock bar right before F_t aftershocks ripple
        var impactProg = seg(p, 0.72, 0.84);
        var shakeImp = (impactProg > 0 && impactProg < 1)
          ? Math.sin(impactProg * Math.PI) * (1 - 0.35 * impactProg)
          : 0;
        var shake = (typeof root.applyImpactShake === 'function' && shakeImp > 0.01)
          ? root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 3.5 })
          : null;

        // Aligned 2-Pane TradingView Geometry
        var chartX = 56;
        var chartW = 638;
        var stepX = chartW / nDays;
        var barW = Math.max(2.4, Math.min(8, stepX * 0.64));
        var wallX = chartX + (crashIdx + 1) * stepX;

        var topPane = { x: chartX, y: 38, w: chartW, h: 144 };
        var botPane = { x: chartX, y: 208, w: chartW, h: 172 };

        // ---------------------------------------------------------------------
        // Top Pane: Real 85-day 510880 TV K-Lines + Always-visible Axes
        // ---------------------------------------------------------------------
        drawTag(ctx, ewma.ticker + ' · 日线 K', topPane.x + 2, topPane.y - 14, {
          size: 11, color: C.title, align: 'left'
        });

        // Subtle panel frame & axes (ALWAYS visible)
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(topPane.x, topPane.y);
        ctx.lineTo(topPane.x, topPane.y + topPane.h);
        ctx.lineTo(topPane.x + topPane.w, topPane.y + topPane.h);
        ctx.stroke();

        // Top Y-axis price ticks
        var pTicks = 3;
        for (var pt = 0; pt <= pTicks; pt++) {
          var pFrac = pt / pTicks;
          var pVal = lerp(ewma.minPrice, ewma.maxPrice, pFrac);
          var py = topPane.y + topPane.h - pFrac * topPane.h;
          drawTag(ctx, pVal.toFixed(0), topPane.x - 6, py, {
            size: 10, color: C.muted, align: 'right', mono: true
          });
        }
        ctx.restore();

        // Progressive reveal of K-lines in Beat 1 (0..0.22), full thereafter
        var revealCount = p < 0.24
          ? Math.max(1, Math.round(lerp(8, nDays, easeOutCubic(seg(p, 0.00, 0.22)))))
          : nDays;
        var visCandles = ewma.candles.slice(0, revealCount);
        var showClusterHl = p >= 0.48;

        // Draw candles aligned to full 85-day width
        var candleDrawW = (revealCount / nDays) * topPane.w;
        var tvMeta = null;
        if (typeof root.drawTVCandles === 'function') {
          tvMeta = root.drawTVCandles(ctx, visCandles, topPane.x, topPane.y, candleDrawW, topPane.h, {
            minPrice: ewma.minPrice,
            maxPrice: ewma.maxPrice,
            gridLines: 3,
            highlightIdx: showClusterHl ? [crashIdx - 1, crashIdx, crashIdx + 1, crashIdx + 2] : crashIdx,
            highlightColor: showClusterHl ? 'rgba(247, 183, 49, 0.16)' : 'rgba(38, 166, 154, 0.14)'
          });
        }

        // Crisp -8.97% tag beside the 2020-02-03 crash candle (zero collision with F_t badge)
        if (revealCount > crashIdx + 1 && p >= 0.22 && tvMeta && typeof tvMeta.priceToY === 'function') {
          var cc = ewma.candles[crashIdx];
          var crashMidY = tvMeta.priceToY((cc.o + cc.c) * 0.5);
          var crashLeftX = topPane.x + crashIdx * stepX - 6;
          ctx.save();
          ctx.globalAlpha = easeOutCubic(seg(p, 0.22, 0.28));
          drawTag(ctx, '-8.97%', crashLeftX, crashMidY, {
            size: 10.5, color: C.down, align: 'right', mono: true
          });
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // Bottom Aligned TV Sub-Pane: r_t -> |r_t| flip -> Causal Barrier + Cones
        // ---------------------------------------------------------------------
        var pFlip = easeInOutCubic(seg(p, 0.35, 0.52));
        var pScale = easeInOutCubic(seg(p, 0.38, 0.54));

        // In Beat 1: +4.2% above zero, -10.0% below zero (total 14.2% span)
        // In Beat 2 & 3: 0% at bottom, +10.0% at top (total 10.0% span)
        var yZeroBeat1 = botPane.y + botPane.h * (4.2 / 14.2);
        var yZeroBeat2 = botPane.y + botPane.h;
        var yZero = lerp(yZeroBeat1, yZeroBeat2, pScale);

        var pxPerPct1 = botPane.h / 14.2;
        var pxPerPct2 = botPane.h / 10.0;
        var pxPerPct = lerp(pxPerPct1, pxPerPct2, pScale);

        // Sub-pane header (0-4 char tags + drawMath)
        if (pFlip < 0.5) {
          drawTag(ctx, '日收益', topPane.x + 2, botPane.y - 12, {
            size: 11, color: C.title, align: 'left'
          });
          drawMathSafe(ctx, 'r_t', topPane.x + 42, botPane.y - 12, {
            size: 12, color: C.text, align: 'left', baseline: 'middle'
          });
        } else {
          drawTag(ctx, '绝对波动', topPane.x + 2, botPane.y - 12, {
            size: 11, color: C.title, align: 'left'
          });
          drawMathSafe(ctx, '|r_t|', topPane.x + 54, botPane.y - 12, {
            size: 12, color: C.spot, align: 'left', baseline: 'middle'
          });
        }

        // Bottom Y-axis & gridlines (ALWAYS visible)
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(botPane.x, botPane.y);
        ctx.lineTo(botPane.x, botPane.y + botPane.h);
        ctx.lineTo(botPane.x + botPane.w, botPane.y + botPane.h);
        ctx.stroke();

        // Zero baseline
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(botPane.x, yZero);
        ctx.lineTo(botPane.x + botPane.w, yZero);
        ctx.stroke();

        // Dynamic Y-axis percentage ticks
        var pctTicks = pScale < 0.5 ? [4, 0, -5, -10] : [10, 5, 0];
        for (var ti = 0; ti < pctTicks.length; ti++) {
          var pv = pctTicks[ti];
          var ty = yZero - pv * pxPerPct;
          if (ty >= botPane.y - 2 && ty <= botPane.y + botPane.h + 2) {
            if (pv !== 0) {
              ctx.strokeStyle = C.grid;
              ctx.beginPath();
              ctx.moveTo(botPane.x, ty);
              ctx.lineTo(botPane.x + botPane.w, ty);
              ctx.stroke();
            }
            drawTag(ctx, (pv > 0 ? '+' : '') + pv + '%', botPane.x - 6, ty, {
              size: 10, color: pv === 0 ? C.text : C.muted, align: 'right', mono: true
            });
          }
        }
        ctx.restore();

        // Draw Bottom Bars (Beat 1: pop in; Beat 2: physical flip upward; Beat 3: right side fogged)
        var barReveal = p < 0.25
          ? easeOutCubic(seg(p, 0.02, 0.24)) * nDays
          : nDays;
        var pFog = easeInOutCubic(seg(p, 0.72, 0.82));

        for (var i = 0; i < nDays; i++) {
          if (i > barReveal) break;
          var pop = i > barReveal - 1 ? clamp01(barReveal - i) : 1;
          var r = ewma.rets[i];
          var absR = Math.abs(r);
          var barH = absR * pxPerPct * pop;
          var bx = botPane.x + (i + 0.5) * stepX - barW * 0.5;

          // Physical flip: negative bars rotate/fold over yZero from downward to upward
          var signedDir = r >= 0 ? 1 : lerp(-1, 1, pFlip);
          var barTop, drawH;
          if (signedDir >= 0) {
            drawH = Math.max(1.2, barH * signedDir);
            barTop = yZero - drawH;
          } else {
            drawH = Math.max(1.2, barH * (-signedDir));
            barTop = yZero;
          }

          // Color transition: Red/Green -> crisp white/amber (high-vol cluster >= 2.5%)
          var baseCol = r >= 0 ? C.up : C.down;
          var flipTargetCol = absR >= 2.5 ? C.spot : C.ivory;
          var col = pFlip > 0 ? lerpColor(baseCol, flipTargetCol, pFlip) : baseCol;

          // In Beat 3, bars to the right of wallX dim into fog
          var barAlpha = (i > crashIdx && pFog > 0) ? lerp(1.0, 0.22, pFog) : 1.0;

          ctx.save();
          ctx.globalAlpha = barAlpha * (0.35 + 0.65 * pop);
          ctx.fillStyle = col;
          ctx.fillRect(bx, barTop, barW, drawH);
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // Beat 3 (0.68..1.00): Causal Barrier F_t + Right Fog + 5.5% vs 2.5% Cones
        // ---------------------------------------------------------------------
        if (p >= 0.68) {
          var pWall = easeOutCubic(seg(p, 0.68, 0.76));
          var pCone = easeInOutCubic(seg(p, 0.76, 0.90));
          var pLabels = easeOutCubic(seg(p, 0.82, 0.92));

          var rightX = botPane.x + botPane.w;
          var rightW = rightX - wallX;

          // 1. Right-side fog (covers Top & Bottom panes to the right of wallX)
          if (pFog > 0.01) {
            ctx.save();
            ctx.globalAlpha = pFog;
            var fogGradTop = ctx.createLinearGradient(wallX, 0, rightX, 0);
            fogGradTop.addColorStop(0, 'rgba(11, 15, 25, 0.72)');
            fogGradTop.addColorStop(1, 'rgba(11, 15, 25, 0.84)');
            ctx.fillStyle = fogGradTop;
            ctx.fillRect(wallX, topPane.y, rightW, topPane.h);
            ctx.fillRect(wallX, botPane.y, rightW, botPane.h);
            ctx.restore();
          }

          // 2. Conditional (5.5%) Wide Cone vs Unconditional (2.5%) Band in Bottom Pane
          if (pCone > 0.01) {
            var coneW = rightW * pCone;
            var coneEndX = wallX + coneW;
            var y25 = yZero - 2.5 * pxPerPct;
            var y55 = yZero - 5.5 * pxPerPct;

            ctx.save();
            // Bright wide Conditional Volatility Cone (5.5%)
            var coneGrad = ctx.createLinearGradient(wallX, yZero, coneEndX, y55);
            coneGrad.addColorStop(0, 'rgba(247, 183, 49, 0.34)');
            coneGrad.addColorStop(1, 'rgba(247, 183, 49, 0.14)');
            ctx.fillStyle = coneGrad;
            ctx.beginPath();
            ctx.moveTo(wallX, yZero);
            ctx.lineTo(wallX, y25);
            ctx.quadraticCurveTo(wallX + coneW * 0.35, y55, coneEndX, y55);
            ctx.lineTo(coneEndX, yZero);
            ctx.closePath();
            ctx.fill();

            // Crisp bright upper edge for 5.5%
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(wallX, y25);
            ctx.quadraticCurveTo(wallX + coneW * 0.35, y55, coneEndX, y55);
            ctx.stroke();

            // Normal / Unconditional Band (2.5%)
            ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
            ctx.fillRect(wallX, y25, coneW, yZero - y25);

            ctx.strokeStyle = C.pillSlate;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.moveTo(wallX, y25);
            ctx.lineTo(coneEndX, y25);
            ctx.stroke();
            ctx.setLineDash([]);

            // Decaying golden aftershock ripples propagating rightward from 20-02-03 shock bar
            var pRipple = seg(p, 0.78, 1.00);
            if (pRipple > 0.01) {
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(wallX, yZero);
              ctx.lineTo(wallX, y25);
              ctx.quadraticCurveTo(wallX + coneW * 0.35, y55, coneEndX, y55);
              ctx.lineTo(coneEndX, yZero);
              ctx.closePath();
              ctx.clip();

              // Decaying golden aftershock wave curve inside the 5.5% cone
              ctx.strokeStyle = 'rgba(247, 183, 49, 0.78)';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              var nPts = 44;
              for (var ri = 0; ri <= nPts; ri++) {
                var u = ri / nPts;
                var rx = wallX + u * coneW;
                var env = 5.5 * Math.exp(-1.8 * u);
                var wave = Math.abs(Math.sin(u * 14.0 - pRipple * 10.0));
                var ry = yZero - (0.35 * env + 0.65 * env * wave) * pxPerPct;
                if (ri === 0) ctx.moveTo(rx, ry);
                else ctx.lineTo(rx, ry);
              }
              ctx.stroke();

              // Expanding shockwave arcs radiating from the 20-02-03 shock bar
              for (var wIdx = 0; wIdx < 3; wIdx++) {
                var phase = (pRipple * 2.2 + wIdx * 0.33) % 1.0;
                var radX = phase * rightW * 0.92;
                var radAlpha = (1 - phase) * 0.55;
                ctx.strokeStyle = hexToRgba('#f7b731', radAlpha);
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(wallX, yZero - 4.5 * pxPerPct, Math.max(4, radX), -0.45, 0.55);
                ctx.stroke();
              }
              ctx.restore();
            }
            ctx.restore();
          }

          // 3. Crisp legible pills placed in bar-free zones (NO overlap with grey bars!)
          if (pLabels > 0.01) {
            ctx.save();
            ctx.globalAlpha = pLabels;
            // Place pills around idx 66..75 where all dimmed grey bars are <= 1.89%
            var pillX = wallX + rightW * 0.50;
            var y55Line = yZero - 5.5 * pxPerPct;
            var y25Line = yZero - 2.5 * pxPerPct;

            // Conditional Volatility 5.5% pill (above 5.5% line — 100% clear of all bars)
            drawPill(ctx, '条件波动率 5.5%', pillX, y55Line - 15, {
              size: 11,
              color: C.spot,
              border: C.spot,
              bg: 'rgba(11, 15, 25, 0.94)'
            });

            // Normal 2.5% bright #94a3b8 pill (in 2.6%..4.0% band — clear of <=1.89% bars & 5.5% pill)
            drawPill(ctx, '常态 2.5%', pillX, y25Line - 13, {
              size: 11,
              color: C.ivory,
              border: C.pillSlate,
              bg: 'rgba(30, 41, 59, 0.95)'
            });

            // Math expectation tag in clear top-right sky of Bottom Pane
            drawMathSafe(ctx, '\\mathbb{E}[\\sigma_{t+1} \\mid \\mathcal{F}_t]', wallX + rightW * 0.50, botPane.y + 18, {
              size: 13,
              color: C.fut,
              align: 'center',
              baseline: 'middle'
            });
            ctx.restore();
          }

          // 4. Glowing vertical Current-Time Barrier (今天 t | 未来不可见, with \mathcal{F}_t)
          var wallTopY = topPane.y - 4;
          var wallBotY = lerp(wallTopY, botPane.y + botPane.h, pWall);

          ctx.save();
          ctx.shadowColor = C.fut;
          ctx.shadowBlur = 12;
          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(wallX, wallTopY);
          ctx.lineTo(wallX, wallBotY);
          ctx.stroke();
          ctx.restore();

          // Barrier header badge: freshman-friendly \mathcal{F}_t · 今日截止(未来不可见) pill in clear top lane
          ctx.save();
          ctx.globalAlpha = pWall;
          var badgeW = 156;
          var badgeX = Math.min(wallX, rightX - badgeW * 0.5 - 6);
          roundRectPath(ctx, badgeX - badgeW * 0.5, 6, badgeW, 22, 6);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
          ctx.fill();
          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 1.2;
          ctx.stroke();

          drawMathSafe(ctx, '\\mathcal{F}_t', badgeX - badgeW * 0.5 + 10, 17, {
            size: 12.5, color: C.fut, align: 'left', baseline: 'middle'
          });
          drawTag(ctx, '· 今日截止(未来不可见)', badgeX + 12, 17, {
            size: 10.5, color: C.ivory, align: 'center', baseline: 'middle'
          });
          ctx.restore();

          // Crimson crash impact flash right on the 2020-02-03 -8.97% shock bar
          if (typeof root.drawImpactFlash === 'function' && impactProg > 0 && impactProg < 1) {
            var shockBarX = botPane.x + (crashIdx + 0.5) * stepX;
            var shockBarTopY = yZero - Math.abs(ewma.rets[crashIdx]) * pxPerPct;
            root.drawImpactFlash(ctx, shockBarX, shockBarTopY, 44, impactProg, {
              color: '#ef4444',
              sparks: 8
            });
          }
        }

        // ---------------------------------------------------------------------
        // Shared Bottom Date Ticks & Axes (ALWAYS visible!)
        // ---------------------------------------------------------------------
        ctx.save();
        for (var di = 0; di < dateTicks.length; di++) {
          var tick = dateTicks[di];
          var idx = tick.idx;
          var tx = botPane.x + (idx + 0.5) * stepX;
          var isCrash = idx === crashIdx;
          ctx.strokeStyle = isCrash ? C.spot : C.axis;
          ctx.lineWidth = isCrash ? 1.4 : 1.0;
          ctx.beginPath();
          ctx.moveTo(tx, botPane.y + botPane.h);
          ctx.lineTo(tx, botPane.y + botPane.h + 5);
          ctx.stroke();

          drawTag(ctx, tick.label, tx, botPane.y + botPane.h + 15, {
            size: 9.5,
            color: isCrash ? C.spot : C.muted,
            mono: true,
            align: idx === 0 ? 'left' : 'center'
          });
        }
        ctx.restore();

        if (shake) shake.restore(ctx);
        if (typeof root.drawVignettePulse === 'function' && shakeImp > 0.01) {
          root.drawVignettePulse(ctx, w, h, shakeImp * 0.70, '#ef4444');
        }
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
