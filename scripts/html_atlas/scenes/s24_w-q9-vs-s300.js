/*
 * Scene 24 (#w-q9-vs-s300): 九分位压缩 vs S=300 联合情景
 * Canvas-Only MUTE Wordless Standard + Manim Motion + Paired TV K-lines
 *
 * Registers: window.SCENE_STUDIO['w-q9-vs-s300']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    panel: 'rgba(11, 15, 25, 0.94)',
    grid: 'rgba(148, 163, 184, 0.12)',
    axis: 'rgba(148, 163, 184, 0.36)',
    gold: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    cyan: '#38bdf8',
    put: '#c084fc',
    ivory: '#f8fafc',
    muted: '#94a3b8',
    dim: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var FALLBACK_SCEN28_SPOT = [
    { o: 3.49967, h: 3.56570, l: 3.06119, c: 3.13967 },
    { o: 3.18241, h: 3.27551, l: 2.97028, c: 3.03260 },
    { o: 3.13773, h: 3.20103, l: 2.85847, c: 2.93067 },
    { o: 2.98260, h: 3.05944, l: 2.93516, c: 2.99586 },
    { o: 3.00610, h: 3.06972, l: 2.66707, c: 2.71850 }
  ];

  // 510050 paired 5-day crash (-29.04% log-return -> 2.7940 -> ~2.090, with Day-4 dead-cat bounce)
  var FALLBACK_SCEN28_50 = [
    { o: 2.794, h: 2.835, l: 2.580, c: 2.615 },
    { o: 2.625, h: 2.675, l: 2.445, c: 2.480 },
    { o: 2.495, h: 2.535, l: 2.305, c: 2.340 },
    { o: 2.330, h: 2.415, l: 2.295, c: 2.375 },
    { o: 2.365, h: 2.395, l: 2.045, c: 2.090 }
  ];

  // Aligned 5-day IV spike (+15.37% cumulative log-IV jump)
  var SCEN28_IV_STEPS = [4.1, 7.6, 11.2, 12.8, 15.37];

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

  function roundRectPath(ctx, x, y, w, h, r) {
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
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, opts);
    } else {
      var o = opts || {};
      drawTag(ctx, String(expr).replace(/[$\\{}]|\\text/g, ''), x, y, o);
    }
  }

  function drawPillText(ctx, text, x, y, opts) {
    var o = opts || {};
    var padX = o.padX != null ? o.padX : 7;
    var padY = o.padY != null ? o.padY : 3.5;
    var sz = o.size || 10.5;
    var align = o.align || 'left';
    var font = (o.weight || 'bold') + ' ' + sz + 'px ' + (o.mono ? MONO : SANS);
    ctx.save();
    ctx.font = font;
    var tw = ctx.measureText(text).width;
    var w = tw + padX * 2;
    var h = sz + padY * 2 + 2;
    var bx = align === 'left' ? x : (align === 'right' ? x - w : x - w * 0.5);
    var by = y - h * 0.5;

    roundRectPath(ctx, bx, by, w, h, 5);
    ctx.fillStyle = o.bg || C.panel;
    ctx.fill();
    ctx.strokeStyle = o.border || 'rgba(148, 163, 184, 0.34)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + w * 0.5, y);
    ctx.restore();
  }

  function drawPillMath(ctx, expr, x, y, opts) {
    var o = opts || {};
    var padX = o.padX != null ? o.padX : 7;
    var padY = o.padY != null ? o.padY : 3.5;
    var sz = o.size || 10.5;
    var align = o.align || 'left';
    var m = (typeof root.measureMath === 'function')
      ? root.measureMath(ctx, expr, { size: sz, weight: o.weight || 'bold' })
      : { width: String(expr).replace(/[$\\{}]|\\text/g, '').length * sz * 0.62, ascent: sz * 0.78, descent: sz * 0.22 };
    var w = m.width + padX * 2;
    var h = (m.ascent + m.descent) + padY * 2;
    var bx = align === 'left' ? x : (align === 'right' ? x - w : x - w * 0.5);
    var by = y - h * 0.5;

    ctx.save();
    roundRectPath(ctx, bx, by, w, h, 5);
    ctx.fillStyle = o.bg || C.panel;
    ctx.fill();
    ctx.strokeStyle = o.border || 'rgba(148, 163, 184, 0.34)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    drawMathSafe(ctx, expr, bx + w * 0.5, y, {
      size: sz,
      color: o.color || C.ivory,
      align: 'center',
      baseline: 'middle',
      weight: o.weight || 'bold'
    });
  }

  function extractData(data) {
    var cvarObj = (data && data.cvar_300_real) ? data.cvar_300_real
      : (data && data.sorted_losses_pct ? data : null);

    var losses = (cvarObj && Array.isArray(cvarObj.sorted_losses_pct) && cvarObj.sorted_losses_pct.length)
      ? cvarObj.sorted_losses_pct.slice().sort(function (a, b) { return a - b; })
      : null;

    if (!losses) {
      losses = [];
      for (var i = 0; i < 300; i++) {
        var frac = i / 299;
        losses.push(-3.5 + Math.pow(frac, 2.25) * 33.0);
      }
    }

    var var95 = (cvarObj && typeof cvarObj.var_95_pct === 'number') ? cvarObj.var_95_pct : 17.30;
    var cvar95 = (cvarObj && typeof cvarObj.cvar_95_pct === 'number') ? cvarObj.cvar_95_pct : 23.99;

    var spotCandles = FALLBACK_SCEN28_SPOT;
    var scens = data && data.fhs_6scenarios_real && data.fhs_6scenarios_real.scenarios;
    if (Array.isArray(scens)) {
      for (var s = 0; s < scens.length; s++) {
        if (scens[s] && scens[s].idx_in_pool === 28 && Array.isArray(scens[s].scaled_ohlc_spot) && scens[s].scaled_ohlc_spot.length === 5) {
          spotCandles = scens[s].scaled_ohlc_spot.map(function (c) {
            return { o: c.open, h: c.high, l: c.low, c: c.close };
          });
          break;
        }
      }
    }

    return {
      losses: losses,
      var95: var95,
      cvar95: cvar95,
      spotCandles: spotCandles,
      c50Candles: FALLBACK_SCEN28_50
    };
  }

  function drawTVZone(ctx, cardX, cardY, cardW, cardH, revealP, info) {
    ctx.save();
    ctx.globalAlpha *= clamp(revealP, 0, 1);

    // Padded golden card frame strictly enclosing pills, candles, IV pane, D1..D5 ticks, and right Y-ticks
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 6);
    ctx.fillStyle = 'rgba(11, 15, 25, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(247, 183, 49, 0.58)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    var padL = 8;
    var padR = 7;
    var padT = 7;
    var padB = 6;
    var x = cardX + padL;
    var y = cardY + padT;
    var w = Math.max(80, cardW - padL - padR);
    var h = Math.max(120, cardH - padT - padB);

    var gap = 8;
    var xAxisH = 16;
    var availH = h - gap * 2 - xAxisH;
    var pane1H = Math.round(availH * 0.37);
    var pane2H = Math.round(availH * 0.37);
    var pane3H = availH - pane1H - pane2H;
    var hdrH = 21; // dedicated header band above candles/bars so pills NEVER overlap D1 candle

    var y1 = y;
    var y2 = y1 + pane1H + gap;
    var y3 = y2 + pane2H + gap;
    var tickColW = 39; // strictly inside card right border for "3.50", "2.80", "+0.15"
    var chartW = Math.max(40, w - tickColW);

    // Lock 5-day candle pitch so bodyW/stepX ≈ 0.72 and every candle aligns 1:1 with D1..D5
    var plotW = Math.min(chartW, 155);
    var plotX = x + (chartW - plotW) * 0.5;
    var stepX = plotW / 5;

    var visCount = Math.max(1, Math.min(5, Math.ceil(revealP * 5)));
    var spotVis = info.spotCandles.slice(0, visCount);
    var c50Vis = info.c50Candles.slice(0, visCount);

    // Pane 1: 510880 (-24.99%) TV K-lines
    var cy1 = y1 + hdrH;
    var ch1 = Math.max(30, pane1H - hdrH);
    drawPillText(ctx, '510880', x + 2, y1 + 9.5, { size: 10, color: C.gold, mono: true, padX: 5, padY: 2 });
    drawPillMath(ctx, '$-24.99\\%$', x + chartW - 2, y1 + 9.5, {
      size: 10.5, color: C.up, align: 'right', padX: 5, padY: 2
    });
    if (typeof root.drawTVCandles === 'function') {
      root.drawTVCandles(ctx, spotVis, plotX, cy1, stepX * visCount, ch1, {
        minPrice: 2.60,
        maxPrice: 3.62,
        gridLines: 3,
        compactWhenSparse: false,
        upColor: C.up,
        downColor: C.down,
        highlightIdx: visCount - 1,
        highlightColor: 'rgba(247, 183, 49, 0.14)'
      });
    }
    // Right Y-ticks for 510880 (strictly inside golden card border)
    [3.50, 3.10, 2.70].forEach(function (pv) {
      var py = cy1 + ch1 - ((pv - 2.60) / (3.62 - 2.60)) * ch1;
      drawTag(ctx, pv.toFixed(2), x + chartW + 5, py, { size: 8.8, color: C.muted, mono: true, align: 'left' });
    });

    // Subtle pane separator
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y2 - gap * 0.5);
    ctx.lineTo(x + w, y2 - gap * 0.5);
    ctx.stroke();

    // Pane 2: 510050 (-29.04%) TV K-lines
    var cy2 = y2 + hdrH;
    var ch2 = Math.max(30, pane2H - hdrH);
    drawPillText(ctx, '510050', x + 2, y2 + 9.5, { size: 10, color: C.cyan, mono: true, padX: 5, padY: 2 });
    drawPillMath(ctx, '$-29.04\\%$', x + chartW - 2, y2 + 9.5, {
      size: 10.5, color: C.up, align: 'right', padX: 5, padY: 2
    });
    if (typeof root.drawTVCandles === 'function') {
      root.drawTVCandles(ctx, c50Vis, plotX, cy2, stepX * visCount, ch2, {
        minPrice: 2.00,
        maxPrice: 2.86,
        gridLines: 3,
        compactWhenSparse: false,
        upColor: C.up,
        downColor: C.down,
        highlightIdx: visCount - 1,
        highlightColor: 'rgba(56, 189, 248, 0.12)'
      });
    }
    [2.80, 2.40, 2.05].forEach(function (pv) {
      var py = cy2 + ch2 - ((pv - 2.00) / (2.86 - 2.00)) * ch2;
      drawTag(ctx, pv.toFixed(2), x + chartW + 5, py, { size: 8.8, color: C.muted, mono: true, align: 'left' });
    });

    // Subtle pane separator
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.beginPath();
    ctx.moveTo(x, y3 - gap * 0.5);
    ctx.lineTo(x + w, y3 - gap * 0.5);
    ctx.stroke();

    // Pane 3: Aligned TV IV (+15.37%) Sub-pane
    drawPillText(ctx, 'IV', x + 2, y3 + 9.5, { size: 10, color: C.put, mono: true, padX: 5, padY: 2 });
    drawPillMath(ctx, '$\\Delta\\ln\\text{IV}=+0.154$', x + chartW - 2, y3 + 9.5, {
      size: 10, color: C.put, align: 'right', padX: 5, padY: 2
    });

    var ivBaseY = y3 + pane3H;
    var ivTopY = y3 + hdrH + 2;
    var ivMax = 18;
    ctx.strokeStyle = C.grid;
    ctx.beginPath();
    ctx.moveTo(plotX, ivBaseY);
    ctx.lineTo(plotX + plotW, ivBaseY);
    ctx.moveTo(plotX, ivTopY);
    ctx.lineTo(plotX + plotW, ivTopY);
    ctx.stroke();

    drawTag(ctx, '+0.15', x + chartW + 5, ivTopY + 2, { size: 8.5, color: C.muted, mono: true, align: 'left' });
    drawTag(ctx, '0', x + chartW + 5, ivBaseY - 2, { size: 8.5, color: C.muted, mono: true, align: 'left' });

    var barW = Math.max(8, stepX * 0.48);
    var prevPt = null;
    for (var i = 0; i < visCount; i++) {
      var val = SCEN28_IV_STEPS[i];
      var bh = (val / ivMax) * Math.max(12, ivBaseY - ivTopY);
      var bx = plotX + (i + 0.5) * stepX - barW * 0.5;
      var by = ivBaseY - bh;

      ctx.fillStyle = i === visCount - 1 ? 'rgba(192, 132, 252, 0.72)' : 'rgba(192, 132, 252, 0.40)';
      roundRectPath(ctx, bx, by, barW, bh, 2);
      ctx.fill();

      var pt = { x: plotX + (i + 0.5) * stepX, y: by };
      if (prevPt) {
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(prevPt.x, prevPt.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      }
      ctx.fillStyle = C.put;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
      prevPt = pt;
    }

    // Shared 5-day X-axis ticks (D1..D5) strictly inside golden card bottom
    for (var d = 0; d < 5; d++) {
      drawTag(ctx, 'D' + (d + 1), plotX + (d + 0.5) * stepX, ivBaseY + 10, {
        size: 8.8, color: C.muted, align: 'center', mono: true
      });
    }

    // Subtle guarded impact flash on Day-5 (visCount === 5)
    if (visCount === 5 && revealP > 0.80 && typeof root.drawImpactFlash === 'function') {
      var flashT = seg(revealP, 0.80, 1.00);
      var flashX = plotX + 4.5 * stepX;
      var flashY = cy1 + ch1 * 0.72;
      ctx.save();
      root.drawImpactFlash(ctx, flashX, flashY, flashT, {
        color: C.gold,
        radius: 24,
        sparks: 6
      });
      ctx.restore();
    }

    ctx.restore();
  }

  function drawAct0(ctx, W, H, pAct0, st) {
    var fadeOut = 1 - seg(pAct0, 0.875, 1.0); // strict alpha = 0 at p >= 0.24
    if (fadeOut <= 0.001) return;

    var pBars = easeOutCubic(seg(pAct0, 0.00, 0.28));
    var pVar = easeOutCubic(seg(pAct0, 0.26, 0.56));
    var pCvar = easeOutCubic(seg(pAct0, 0.30, 0.56));

    ctx.save();
    ctx.globalAlpha *= fadeOut;

    var pL = 56;
    var pR = 36;
    var pT = 56;
    var pB = 64;
    var pw = W - pL - pR;
    var ph = H - pT - pB;
    var baseY = pT + ph;

    // Open axes
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(pL, pT);
    ctx.lineTo(pL, baseY);
    ctx.lineTo(pL + pw, baseY);
    ctx.stroke();

    // Subtle horizontal gridlines
    for (var g = 1; g <= 3; g++) {
      var gy = baseY - (g / 3.2) * ph;
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pL, gy);
      ctx.lineTo(pL + pw, gy);
      ctx.stroke();
    }

    drawTag(ctx, '情景频数', pL + 8, pT + 8, { size: 10.5, color: C.muted, align: 'left' });
    drawTag(ctx, '亏损程度 →', pL + pw - 4, baseY + 16, { size: 10.5, color: C.muted, align: 'right' });
    drawMathSafe(ctx, '$0\\%$', pL + pw * 0.22, baseY + 16, { size: 10, color: C.muted, align: 'center', baseline: 'middle' });

    // 28-bin skewed loss distribution histogram (left 95% vs worst 5% right tail)
    var nBins = 28;
    var cutBin = 22; // rightmost 6 bins (~5% tail area)
    var slotW = pw / nBins;
    var barW = slotW - 3;
    var maxH = ph * 0.78;
    var tailNumSum = 0;
    var tailDenSum = 0;

    for (var i = 0; i < nBins; i++) {
      var u = (i - 8.5) / 4.8;
      // Right-skewed loss density
      var pdf = Math.exp(-0.5 * u * u) + (i > 15 ? 0.16 * Math.exp(-0.18 * Math.pow(i - 20, 2)) : 0);
      var bh = Math.max(4, pdf * maxH * pBars);
      var bx = pL + i * slotW + 1.5;
      var by = baseY - bh;
      var isTail = i >= cutBin;

      if (isTail) {
        tailNumSum += (i + 0.5) * pdf;
        tailDenSum += pdf;
      }

      ctx.fillStyle = isTail
        ? (pVar > 0.1 ? 'rgba(239, 83, 80, 0.82)' : 'rgba(148, 163, 184, 0.45)')
        : (i < 8 ? 'rgba(38, 166, 154, 0.46)' : 'rgba(148, 163, 184, 0.42)');
      roundRectPath(ctx, bx, by, barW, bh, 3);
      ctx.fill();
    }

    var xVar = pL + cutBin * slotW;
    var cvarBin = tailDenSum > 0 ? (tailNumSum / tailDenSum) : (cutBin + 2.5);
    var xCvar = pL + cvarBin * slotW;

    // Vertical VaR_95 cut line + 95% vs 5% region callouts
    if (pVar > 0.01) {
      ctx.save();
      ctx.globalAlpha *= pVar;

      // Shaded 5% tail zone
      ctx.fillStyle = 'rgba(239, 83, 80, 0.10)';
      ctx.fillRect(xVar, pT + 14, pL + pw - xVar, ph - 14);

      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = C.cyan;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(xVar, pT + 18);
      ctx.lineTo(xVar, baseY);
      ctx.stroke();
      ctx.setLineDash([]);

      drawPillMath(ctx, '$\\text{VaR}_{95}$', xVar - 8, pT + 24, {
        size: 11, color: C.cyan, align: 'right', border: 'rgba(56, 189, 248, 0.5)'
      });
      drawTag(ctx, '第 95% 临界亏损线', xVar - 8, pT + 46, {
        size: 10, color: C.cyan, align: 'right'
      });

      // 95% safe zone & 5% tail labels in clear non-overlapping lanes
      drawTag(ctx, '95% 情景 ≤ VaR', pL + (xVar - pL) * 0.42, baseY + 34, {
        size: 10, color: C.muted, align: 'center'
      });
      drawTag(ctx, '最坏 5% 尾部', xVar + (pL + pw - xVar) * 0.5, baseY + 34, {
        size: 10, color: C.up, align: 'center'
      });

      ctx.restore();
    }

    // Center-of-mass arrow for CVaR_95 strictly to the right of VaR_95
    if (pCvar > 0.01) {
      ctx.save();
      ctx.globalAlpha *= pCvar;

      var arrowTopY = pT + 64;
      var arrowBotY = baseY - 26;
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(xCvar, arrowTopY);
      ctx.lineTo(xCvar, arrowBotY);
      ctx.stroke();

      // Arrowhead pointing to tail center of mass
      ctx.fillStyle = C.gold;
      ctx.beginPath();
      ctx.moveTo(xCvar, arrowBotY + 7);
      ctx.lineTo(xCvar - 5, arrowBotY - 2);
      ctx.lineTo(xCvar + 5, arrowBotY - 2);
      ctx.closePath();
      ctx.fill();

      // Fulcrum dot at base
      ctx.beginPath();
      ctx.arc(xCvar, baseY, 4.5, 0, Math.PI * 2);
      ctx.fill();

      drawPillMath(ctx, '$\\text{CVaR}_{95} \\ge \\text{VaR}_{95}$', W - 18, pT + 24, {
        size: 11, color: C.gold, align: 'right', border: 'rgba(247, 183, 49, 0.55)'
      });
      drawTag(ctx, '最坏 5% 平均亏损', W - 18, pT + 46, {
        size: 10, color: C.gold, align: 'right'
      });

      ctx.restore();
    }

    ctx.restore();
  }

  root.SCENE_STUDIO['w-q9-vs-s300'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var info = extractData(data);
    var losses = info.losses;

    var SUBTITLES = [
      { p0: 0.000, p1: 0.210, text: '先明确衡量尾部风险的两个指标：$\\text{VaR}_{95}$ 是第 $95\\%$ 临界亏损线，而 $\\text{CVaR}_{95}$ 是最坏 $5\\%$ 极端情景的平均亏损，严格满足 $\\text{CVaR}_{95} \\ge \\text{VaR}_{95}$。' },
      { p0: 0.210, p1: 0.420, text: '如果仅将边际分布压缩为 $9$ 个分位数，最差一档即占 $1/9 = 11.11\\%$，颗粒过粗无法切分 $5\\%$ 尾部，也完全丧失了跨资产同日暴跌的联合相关性。' },
      { p0: 0.420, p1: 0.725, text: '因此我们将情景库展开为 $S = 300$ 条联合历史路径：最差 $15$ 条恰好占 $15/300 = 5\\%$，精准刻画 $\\text{VaR}_{95} = 17.30\\%$ 与 $\\text{CVaR}_{95} = 23.99\\%$。' },
      { p0: 0.725, p1: 0.880, text: '聚焦尾部情景 #28：红利 ETF（$510880$）暴跌 $-24.99\\%$，同期 $510050$ 联动下挫 $-29.04\\%$，期权隐含波动率同步跳升 $\\Delta\\ln\\text{IV} = +0.154$。' },
      { p0: 0.880, p1: 1.010, text: '这里说明一个关键细节：#28 的 $-24.99\\%$ 是历史标准化残差按 $2024\\text{-}10\\text{-}11$ 高波动状态（$10.45\\%$）放缩后的结果；其当年原始跌幅为 $-4.99\\%$，后续将拆解如何由 $-4.99\\%$ 精确还原。' }
    ];

    return root.createStudioStage(el, {
      height: 410,
      duration: 15.0,
      subtitles: SUBTITLES,
      draw: function (ctx, W, H, t, p, st) {
        // Background
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, W, H);

        // Act 0 (p = 0.00..0.24, strict alpha = 0 at p >= 0.24)
        if (p < 0.24) {
          drawAct0(ctx, W, H, seg(p, 0.00, 0.24), st);
          return;
        }

        // Main animation remapped cleanly to p = 0.24..1.00
        var pm = seg(p, 0.24, 1.00);
        var pBeat1 = easeOutCubic(seg(pm, 0.00, 0.14));
        var pExpand = easeInOutCubic(seg(pm, 0.26, 0.39));
        var pTailAnnot = easeOutCubic(seg(pm, 0.32, 0.40));
        var pBeat3 = easeInOutCubic(seg(pm, 0.61, 0.72));
        var pTVReveal = easeOutCubic(seg(pm, 0.66, 0.90));

        // zoom = 1.0: full axes & Y-ticks visible from t=0
        var pL = 52;
        var tvW = Math.min(286, Math.max(226, W * 0.37));
        var pR = lerp(24, tvW + 26, pBeat3);
        var pT = 34;
        var pB = 46;
        var pw = Math.max(200, W - pL - pR);
        var ph = H - pT - pB;

        // Unclipped dynamic Y-axis covering BOTH gains and losses (+60% to -40% for real data)
        var minLoss = Math.min.apply(null, losses);
        var maxLoss = Math.max.apply(null, losses);
        var yMaxGain = Math.ceil(Math.max(15, -minLoss) / 10) * 10;
        var yMaxLoss = Math.ceil(Math.max(30, maxLoss) / 10) * 10;
        function mapLossY(lossPct) {
          return pT + ((lossPct + yMaxGain) / (yMaxGain + yMaxLoss)) * ph;
        }
        var yZero = mapLossY(0);

        // Grid & Y-axis (always visible from t=0)
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pL, pT);
        ctx.lineTo(pL, pT + ph);
        ctx.moveTo(pL, yZero);
        ctx.lineTo(pL + pw, yZero);
        ctx.stroke();

        var yTicks = [];
        for (var gTick = yMaxGain; gTick >= 20; gTick -= 20) {
          yTicks.push(-gTick);
        }
        yTicks.push(0);
        for (var lTick = 20; lTick <= yMaxLoss; lTick += 20) {
          yTicks.push(lTick);
        }
        yTicks.forEach(function (lv) {
          var yy = mapLossY(lv);
          ctx.strokeStyle = lv === 0 ? C.axis : C.grid;
          ctx.lineWidth = lv === 0 ? 1.2 : 1;
          ctx.beginPath();
          ctx.moveTo(pL, yy);
          ctx.lineTo(pL + pw, yy);
          ctx.stroke();
          var lbl = lv === 0 ? '$0\\%$' : (lv < 0 ? ('$+' + (-lv) + '\\%$') : ('$-' + lv + '\\%$'));
          drawMathSafe(ctx, lbl, pL - 8, yy, { size: 10, color: C.muted, align: 'right', baseline: 'middle' });
        });
        drawTag(ctx, '盈亏 (%)', pL, pT - 16, { size: 10, color: C.muted, align: 'left', baseline: 'middle' });
        ctx.restore();

        // Beat 1: 9 discrete quantile bars (q90..q10) derived from real deciles of losses
        var beat1Fade = 1 - seg(pm, 0.24, 0.36);
        if (beat1Fade > 0.01) {
          ctx.save();
          ctx.globalAlpha = pBeat1 * beat1Fade;
          var qLosses = [];
          for (var qi = 1; qi <= 9; qi++) {
            var qIdx = Math.min(losses.length - 1, Math.floor((qi * 0.10) * (losses.length - 1)));
            qLosses.push(losses[qIdx]);
          }
          var qLabels = ['q_{90}', 'q_{80}', 'q_{70}', 'q_{60}', 'q_{50}', 'q_{40}', 'q_{30}', 'q_{20}', 'q_{10}'];
          var slotW = pw / 9;
          var bw = slotW - 10;

          var tailX = pL + 8 * slotW;
          ctx.fillStyle = 'rgba(239, 83, 80, 0.12)';
          ctx.fillRect(tailX, pT, slotW, ph);
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(tailX, pT);
          ctx.lineTo(tailX, pT + ph);
          ctx.stroke();
          ctx.setLineDash([]);

          for (var b = 0; b < 9; b++) {
            var bx = pL + b * slotW + 5;
            var barLoss = qLosses[b] * pBeat1;
            var bY = mapLossY(barLoss);
            ctx.fillStyle = b === 8 ? C.up : (barLoss < 0 ? C.down : 'rgba(148, 163, 184, 0.48)');
            if (barLoss >= 0) {
              roundRectPath(ctx, bx, yZero, bw, Math.max(2, bY - yZero), 4);
            } else {
              roundRectPath(ctx, bx, bY, bw, Math.max(2, yZero - bY), 4);
            }
            ctx.fill();

            drawMathSafe(ctx, '$' + qLabels[b] + '$', bx + bw * 0.5, pT + ph + 16, {
              size: 10, color: b === 8 ? C.up : C.muted, align: 'center', baseline: 'middle'
            });
          }

          drawPillMath(ctx, '$1/9 = 11.11\\%$', tailX - 10, pT + 18, {
            size: 10.5, color: C.up, align: 'right', border: 'rgba(239, 83, 80, 0.45)'
          });
          ctx.restore();
        }

        // Beat 2 & 3: S=300 sorted scenario bars (unclipped authentic heights)
        var n = losses.length;
        var tailStart = n - 15;
        var scen28Idx = n - 6;
        var bestDist28 = Infinity;
        for (var si = 0; si < n; si++) {
          var dist28 = Math.abs(losses[si] - 24.99);
          if (dist28 < bestDist28) {
            bestDist28 = dist28;
            scen28Idx = si;
          }
        }

        if (pExpand > 0.01) {
          var barW = Math.max(1.2, pw / n);

          for (var k = 0; k < n; k++) {
            var lv = losses[k];
            var isTail = k >= tailStart;
            var is28 = k === scen28Idx;
            var barAlpha = pExpand;
            if (pBeat3 > 0.05 && !is28) {
              barAlpha *= lerp(1, isTail ? 0.18 : 0.15, pBeat3);
            }

            ctx.save();
            ctx.globalAlpha = barAlpha;
            ctx.fillStyle = (is28 && pBeat3 > 0.10) ? C.gold : (isTail ? C.up : (lv > 0 ? 'rgba(148, 163, 184, 0.46)' : C.down));
            var xBar = pL + (k / n) * pw;
            var yVal = mapLossY(lv * pExpand);
            var wBar = (is28 && pBeat3 > 0.10) ? Math.max(3.5, barW * 2.6) : barW;
            if (lv >= 0) {
              ctx.fillRect(xBar, yZero, wBar, Math.max(1, yVal - yZero));
            } else {
              ctx.fillRect(xBar, yVal, wBar, Math.max(1, yZero - yVal));
            }
            ctx.restore();
          }

          // VaR_95, CVaR_95, and 15/300 = 5% anchored cleanly to the LEFT of VaR_95 cut line
          if (pTailAnnot > 0.01) {
            var vx = pL + (tailStart / n) * pw;
            var yVar = mapLossY(info.var95);
            var yCvar = mapLossY(info.cvar95);

            ctx.save();
            ctx.globalAlpha = pTailAnnot * lerp(1, 0.92, pBeat3);

            // Shaded worst 15 bars zone
            ctx.fillStyle = 'rgba(239, 83, 80, 0.10)';
            ctx.fillRect(vx, pT, pL + pw - vx, ph);

            // Vertical 5% cut line (VaR_95 boundary)
            ctx.setLineDash([5, 4]);
            ctx.strokeStyle = C.cyan;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(vx, pT);
            ctx.lineTo(vx, pT + ph);
            ctx.stroke();

            // Horizontal VaR_95 line
            ctx.strokeStyle = C.cyan;
            ctx.beginPath();
            ctx.moveTo(pL, yVar);
            ctx.lineTo(pL + pw, yVar);
            ctx.stroke();
            ctx.setLineDash([]);

            // Horizontal CVaR_95 line across worst 15 bars
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(vx, yCvar);
            ctx.lineTo(pL + pw, yCvar);
            ctx.stroke();

            // Opaque #060910 pill callouts anchored cleanly to the LEFT of vx
            drawPillMath(ctx, '$15/300 = 5\\%$', vx - 10, pT + 18, {
              size: 10.5, color: C.up, align: 'right', bg: '#060910', border: 'rgba(239, 83, 80, 0.55)'
            });
            drawPillMath(ctx, '$\\text{VaR}_{95}\\text{ 亏损 }17.30\\%$', vx - 10, yVar - 12, {
              size: 10.5, color: C.cyan, align: 'right', bg: '#060910', border: 'rgba(56, 189, 248, 0.55)'
            });
            drawPillMath(ctx, '$\\text{CVaR}_{95}\\text{ 平均亏损 }23.99\\%$', vx - 10, yCvar + 13, {
              size: 10.5, color: C.gold, align: 'right', bg: '#060910', border: 'rgba(247, 183, 49, 0.55)'
            });
            ctx.restore();
          }

          // X-axis label for S=300 (appears cleanly after Beat 1 q90..q10 labels fade out)
          var s300LblAlpha = easeOutCubic(seg(pm, 0.38, 0.50));
          if (s300LblAlpha > 0.01) {
            ctx.save();
            ctx.globalAlpha = s300LblAlpha;
            drawMathSafe(ctx, '$S = 300$', pL + pw * 0.5, pT + ph + 16, {
              size: 10.5, color: C.muted, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
        }

        // Beat 3: Scenario #28 emerges from tail bar into padded golden card with paired TV K-lines + IV sub-pane
        if (pBeat3 > 0.01) {
          var s28X = pL + (scen28Idx / n) * pw + 2;
          var s28Y = mapLossY(losses[scen28Idx]);
          var cardX = pL + pw + 18;
          var cardY = Math.max(12, pT - 14);
          var cardW = Math.max(120, W - cardX - 8);
          var cardH = Math.min(H - cardY - 10, ph + 32);

          // Physical zoom beam / tweenTransform emerging from #28 tail bar into exact card bounds
          if (typeof root.tweenTransform === 'function' && pBeat3 < 0.95) {
            var fromRect = { x: s28X - 2, y: yZero, w: 6, h: Math.max(8, s28Y - yZero) };
            var toRect = { x: cardX, y: cardY, w: cardW, h: cardH };
            root.tweenTransform(ctx, pBeat3, fromRect, toRect, function (c2, r) {
              c2.save();
              c2.globalAlpha = (1 - pBeat3) * 0.55;
              c2.strokeStyle = C.gold;
              c2.lineWidth = 1.4;
              roundRectPath(c2, r.x, r.y, r.w, r.h, 6);
              c2.stroke();
              c2.restore();
            });
          }

          ctx.save();
          ctx.globalAlpha = pBeat3;

          // Connector lines from #28 tail bar to padded golden card
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(s28X, yZero + 6);
          ctx.lineTo(cardX - 2, cardY + 14);
          ctx.moveTo(s28X, s28Y);
          ctx.lineTo(cardX - 2, cardY + cardH - 14);
          ctx.stroke();
          ctx.setLineDash([]);

          drawPillText(ctx, '#28', s28X, s28Y + 14, {
            size: 9.5, color: C.gold, align: 'center', mono: true, padX: 4, padY: 1.5,
            border: 'rgba(247, 183, 49, 0.5)'
          });

          if (cardW >= 120 && pTVReveal > 0.01) {
            drawTVZone(ctx, cardX, cardY, cardW, cardH, pTVReveal, info);
          }
          ctx.restore();
        }
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
