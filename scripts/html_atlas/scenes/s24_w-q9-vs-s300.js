/**
 * Scene 24 (#w-q9-vs-s300): 九分位点 CVaR 尾部退化与 Paired FHS S=300 联合情景对比
 * 3-Act, 24.0s Mathematical Documentary Cinema (780x440, #060910, click-to-pause)
 *
 * Act 1 (0.000..0.340): S = 9 marginal quantiles (1/9 = 11.11% > 5%) collapse 95% CVaR
 *   onto a single extreme point and miss cross-asset tail co-movement.
 * Act 2 (0.340..0.680): Expanding to S = 300 Paired FHS scenarios (1/300 = 0.333%)
 *   supports the worst 5% tail with 15 scenarios (VaR_95 = 17.30%, CVaR_95 = 23.99%).
 * Act 3 (0.680..1.010): Scenario #28 pops out with synchronized 510880 (-24.99%),
 *   510050 (-29.04%) TV K-lines and +15.37% ATM IV surge.
 *
 * Registers: window.SCENE_STUDIO['w-q9-vs-s300']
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
    cyan: '#38bdf8',
    put: '#c084fc',
    crimson: '#fb7185',
    ivory: '#f8fafc',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '若直接采用 $S=9$ 个等概率分位点，单点概率质量高达 $1/9\\approx 11.11\\%>5\\%$，使 $95\\%$ CVaR 完全退化在唯一最差样本上，同时独立边际预测也无法刻画跨资产联合尾部暴跌。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '通过 Paired FHS 将情景扩展至 $S=300$ 组后，单点概率降至 $0.333\\%$，最差 $5\\%$ 尾部由 $15$ 个独立样本共同支撑，稳健刻画 $\\text{VaR}_{95}=17.30\\%$ 与 $\\text{CVaR}_{95}=23.99\\%$ 的左尾结构。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '从 $300$ 组联合情景中抽出代表性样本 $\\#28$，同一历史切片同步锁定 $510880$ 下跌 $-24.99\\%$、$510050$ 下跌 $-29.04\\%$ 与平值隐波飙升 $+15.37\\%$ 的真实联动形态。'
    }
  ];

  var FALLBACK_SCEN28_SPOT = [
    { o: 3.49967, h: 3.56570, l: 3.06119, c: 3.13967 },
    { o: 3.18241, h: 3.27551, l: 2.97028, c: 3.03260 },
    { o: 3.13773, h: 3.20103, l: 2.85847, c: 2.93067 },
    { o: 2.98260, h: 3.05944, l: 2.93516, c: 2.99586 },
    { o: 3.00610, h: 3.06972, l: 2.66707, c: 2.71850 }
  ];

  var FALLBACK_SCEN28_50 = [
    { o: 2.794, h: 2.835, l: 2.580, c: 2.615 },
    { o: 2.625, h: 2.675, l: 2.445, c: 2.480 },
    { o: 2.495, h: 2.535, l: 2.305, c: 2.340 },
    { o: 2.330, h: 2.415, l: 2.295, c: 2.375 },
    { o: 2.365, h: 2.395, l: 2.045, c: 2.090 }
  ];

  var SCEN28_IV_STEPS = [4.1, 7.6, 11.2, 12.8, 15.37];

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
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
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

  function drawTVZone(ctx, x, y, w, h, revealP, info) {
    if (revealP <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= clamp01(revealP);

    var gap = 10;
    var xAxisH = 16;
    var availH = h - gap * 2 - xAxisH;
    var pane1H = Math.round(availH * 0.36);
    var pane2H = Math.round(availH * 0.36);
    var pane3H = availH - pane1H - pane2H;
    var hdrH = 22;

    var y1 = y;
    var y2 = y1 + pane1H + gap;
    var y3 = y2 + pane2H + gap;
    var tickColW = 38;
    var chartW = Math.max(40, w - tickColW);
    var plotW = Math.min(chartW, 160);
    var plotX = x + (chartW - plotW) * 0.5;
    var stepX = plotW / 5;

    var visCount = Math.max(1, Math.min(5, Math.ceil(revealP * 5)));
    var spotVis = info.spotCandles.slice(0, visCount);
    var c50Vis = info.c50Candles.slice(0, visCount);

    // Pane 1: 510880
    var cy1 = y1 + hdrH;
    var ch1 = Math.max(28, pane1H - hdrH);
    if (typeof root.drawTVCandles === 'function') {
      root.drawTVCandles(ctx, spotVis, plotX, cy1, stepX * visCount, ch1, {
        minPrice: 2.60, maxPrice: 3.62, gridLines: 3, compactWhenSparse: false,
        upColor: C.up, downColor: C.down, highlightIdx: visCount - 1,
        highlightColor: 'rgba(247,183,49,0.14)'
      });
    }
    [3.50, 3.10, 2.70].forEach(function (pv) {
      var py = cy1 + ch1 - ((pv - 2.60) / (3.62 - 2.60)) * ch1;
      drawText(ctx, pv.toFixed(2), x + chartW + 4, py, { size: 8.5, color: C.slate, mono: true, align: 'left' });
    });

    // Pane 2: 510050
    var cy2 = y2 + hdrH;
    var ch2 = Math.max(28, pane2H - hdrH);
    if (typeof root.drawTVCandles === 'function') {
      root.drawTVCandles(ctx, c50Vis, plotX, cy2, stepX * visCount, ch2, {
        minPrice: 2.00, maxPrice: 2.86, gridLines: 3, compactWhenSparse: false,
        upColor: C.up, downColor: C.down, highlightIdx: visCount - 1,
        highlightColor: 'rgba(56,189,248,0.14)'
      });
    }
    [2.80, 2.40, 2.05].forEach(function (pv) {
      var py = cy2 + ch2 - ((pv - 2.00) / (2.86 - 2.00)) * ch2;
      drawText(ctx, pv.toFixed(2), x + chartW + 4, py, { size: 8.5, color: C.slate, mono: true, align: 'left' });
    });

    // Pane 3: ATM IV Surge (+15.37%)
    var cy3 = y3 + hdrH;
    var ch3 = Math.max(24, pane3H - hdrH);
    var ivBaseY = cy3 + ch3;
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, cy3);
    ctx.lineTo(plotX + plotW, cy3);
    ctx.moveTo(plotX, cy3 + ch3 * 0.5);
    ctx.lineTo(plotX + plotW, cy3 + ch3 * 0.5);
    ctx.stroke();

    ctx.strokeStyle = C.axis;
    ctx.beginPath();
    ctx.moveTo(plotX, ivBaseY);
    ctx.lineTo(plotX + plotW, ivBaseY);
    ctx.stroke();

    var barW = stepX * 0.54;
    for (var di = 0; di < visCount; di++) {
      var ivVal = SCEN28_IV_STEPS[di];
      var bh = (ivVal / 17.5) * ch3;
      var bx = plotX + (di + 0.5) * stepX - barW * 0.5;
      var by = ivBaseY - bh;
      if (barW > 0.5 && bh > 0.5) {
        ctx.fillStyle = di === visCount - 1 ? C.put : 'rgba(192,132,252,0.58)';
        ctx.fillRect(bx, by, barW, bh);
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, barW, bh);
      }
      drawText(ctx, 'D' + (di + 1), plotX + (di + 0.5) * stepX, ivBaseY + 10, {
        size: 8.6, color: C.slate, mono: true
      });
    }
    drawText(ctx, '+15.4%', x + chartW + 4, cy3 + 4, { size: 8.2, color: C.put, mono: true, align: 'left' });

    // --- OPAQUE PILL TAGS DRAWN AFTER CANDLES/BARS ---
    drawPill(ctx, x, y1, 60, 18, 'rgba(247,183,49,0.55)', 1);
    drawText(ctx, '510880', x + 30, y1 + 9, { size: 9.0, color: C.gold, mono: true });
    drawPill(ctx, x + chartW - 68, y1, 68, 18, 'rgba(239,83,80,0.55)', 1);
    drawMathSafe(ctx, '$-24.99\\%$', x + chartW - 34, y1 + 9, { size: 9.5, color: C.up, align: 'center', baseline: 'middle' });

    drawPill(ctx, x, y2, 60, 18, 'rgba(56,189,248,0.55)', 1);
    drawText(ctx, '510050', x + 30, y2 + 9, { size: 9.0, color: C.cyan, mono: true });
    drawPill(ctx, x + chartW - 68, y2, 68, 18, 'rgba(239,83,80,0.55)', 1);
    drawMathSafe(ctx, '$-29.04\\%$', x + chartW - 34, y2 + 9, { size: 9.5, color: C.up, align: 'center', baseline: 'middle' });

    drawPill(ctx, x, y3, 72, 18, 'rgba(192,132,252,0.55)', 1);
    drawText(ctx, '平值 IV 飙升', x + 36, y3 + 9, { size: 8.6, color: C.put });
    drawPill(ctx, x + chartW - 64, y3, 64, 18, 'rgba(192,132,252,0.55)', 1);
    drawMathSafe(ctx, '$+15.37\\%$', x + chartW - 32, y3 + 9, { size: 9.5, color: C.put, align: 'center', baseline: 'middle' });

    ctx.restore();
  }

  root.SCENE_STUDIO['w-q9-vs-s300'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var info = extractData(data);
    var losses = info.losses;

    // Sample 9 marginal quantiles from sorted 300-bar loss distribution
    var q9Indices = [16, 49, 83, 116, 149, 183, 216, 249, 283];
    var q9Losses = q9Indices.map(function (idx) { return losses[clamp(idx, 0, losses.length - 1)]; });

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

        var act2T = easeInOutCubic(seg(p, 0.34, 0.44));
        var act3T = easeInOutCubic(seg(p, 0.68, 0.78));

        // Left/Main histogram stage shrinks smoothly in Act 3 to make room for Scenario #28 TV Zone
        var gx = lerp(68, 54, act3T);
        var gw = lerp(664, 412, act3T);
        var gy = 76;
        var gh = 280;
        var baseY = gy + gh * 0.72; // y = 0% line

        var minLoss = Math.min(0, losses[0]);
        var negSpan = Math.max(6, -minLoss * 1.08);
        var yMax = 32;
        function valToY(v) {
          if (v >= 0) {
            return baseY - (v / yMax) * (baseY - gy);
          }
          return baseY + (-v / negSpan) * (gy + gh - baseY);
        }

        // Y gridlines
        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1.0;
        [0, 10, 20, 30].forEach(function (yv) {
          var yy = valToY(yv);
          ctx.beginPath();
          ctx.moveTo(gx, yy);
          ctx.lineTo(gx + gw, yy);
          ctx.stroke();
          drawText(ctx, yv + '%', gx - 8, yy, { size: 9.0, color: C.muted, align: 'right', mono: true });
        });
        ctx.restore();

        // Zero axis & Y axis
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx, gy + gh);
        ctx.moveTo(gx, baseY);
        ctx.lineTo(gx + gw, baseY);
        ctx.stroke();
        ctx.restore();

        // Act 1: S = 9 Quantile Bars (fade out smoothly as S = 300 expands)
        var q9Alpha = 1 - act2T;
        if (q9Alpha > 0.01) {
          var rev1 = easeOutCubic(seg(p, 0.03, 0.22));
          var step9 = gw / 9;
          var bw9 = step9 * 0.62;
          ctx.save();
          ctx.globalAlpha *= q9Alpha;
          for (var qi = 0; qi < 9; qi++) {
            var qv = q9Losses[qi] * rev1;
            var qy = valToY(qv);
            var qx = gx + (qi + 0.5) * step9 - bw9 * 0.5;
            var qh = Math.abs(qy - baseY);
            var qTop = Math.min(qy, baseY);
            var isWorst = (qi === 8);
            if (bw9 > 0.5 && qh > 0.5) {
              ctx.fillStyle = isWorst ? 'rgba(251,113,133,0.72)' : 'rgba(148,163,184,0.34)';
              ctx.fillRect(qx, qTop, bw9, qh);
              ctx.strokeStyle = isWorst ? C.crimson : C.slate;
              ctx.lineWidth = isWorst ? 1.8 : 1.0;
              ctx.strokeRect(qx, qTop, bw9, qh);
            }
            drawText(ctx, 'q' + (qi + 1), qx + bw9 * 0.5, gy + gh + 14, {
              size: 9.2, color: isWorst ? C.crimson : C.slate, mono: true
            });
          }
          ctx.restore();
        }

        // Act 2 & 3: S = 300 Paired FHS Bars
        if (act2T > 0.01) {
          var rev2 = easeOutCubic(seg(p, 0.36, 0.54));
          var n300 = losses.length;
          var step300 = gw / n300;
          var bw300 = Math.max(0.9, step300 * 0.84);
          var tailStart = Math.floor(n300 * 0.95); // worst 15 scenarios (5%)

          // Tail zone shading
          var tailX = gx + tailStart * step300;
          var tailW = gx + gw - tailX;
          if (tailW > 0.5 && gh > 0.5) {
            ctx.save();
            ctx.globalAlpha *= act2T;
            ctx.fillStyle = 'rgba(251,113,133,0.09)';
            ctx.fillRect(tailX, gy, tailW, gh);
            ctx.strokeStyle = 'rgba(251,113,133,0.45)';
            ctx.lineWidth = 1.1;
            setDash(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(tailX, gy);
            ctx.lineTo(tailX, gy + gh);
            ctx.stroke();
            setDash(ctx, []);
            ctx.restore();
          }

          ctx.save();
          ctx.globalAlpha *= act2T;
          for (var i = 0; i < n300; i++) {
            var lv = losses[i] * rev2;
            var ly = valToY(lv);
            var lx = gx + i * step300;
            var lh = Math.abs(ly - baseY);
            var lTop = Math.min(ly, baseY);
            var isTail = i >= tailStart;
            var isPop28 = (i === n300 - 4 && act3T > 0.05);
            if (bw300 > 0.5 && lh > 0.5) {
              ctx.fillStyle = isPop28 ? C.gold : (isTail ? C.crimson : 'rgba(56,189,248,0.48)');
              ctx.fillRect(lx, lTop, bw300, lh);
            }
          }

          // VaR_95 & CVaR_95 horizontal dashed lines
          var yVar = valToY(info.var95);
          var yCvar = valToY(info.cvar95);
          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 1.25;
          setDash(ctx, [5, 3]);
          ctx.beginPath();
          ctx.moveTo(gx, yVar);
          ctx.lineTo(gx + gw, yVar);
          ctx.stroke();

          ctx.strokeStyle = C.gold;
          ctx.beginPath();
          ctx.moveTo(gx, yCvar);
          ctx.lineTo(gx + gw, yCvar);
          ctx.stroke();
          setDash(ctx, []);

          // X ticks for S=300 (s = 1 and s = 285 drawn as pills below)
          drawText(ctx, 's = 300', gx + gw, gy + gh + 14, { size: 9.0, color: C.gold, mono: true, align: 'right' });
          ctx.restore();
        }

        // Act 3: Scenario #28 synchronized TV K-line zone on right
        if (act3T > 0.02) {
          var tvReveal = seg(p, 0.72, 0.92);
          drawTVZone(ctx, 496, 62, 248, 338, act3T * (0.35 + 0.65 * tvReveal), info);
        }

        // --- OPAQUE LABELS DRAWN LAST (ZERO OVERLAPS) ---
        if (q9Alpha > 0.15) {
          drawPill(ctx, 68, 28, 326, 28, 'rgba(251,113,133,0.52)', q9Alpha);
          drawMathSafe(ctx, '$S=9$ 分位点使单点质量 $11.11\\%>5\\%$ 并导致 CVaR 退化', 231, 42, {
            size: 10.6, color: C.crimson, align: 'center', baseline: 'middle', alpha: q9Alpha
          });
        }

        if (act2T > 0.1) {
          drawPill(ctx, gx, 28, 276, 28, 'rgba(56,189,248,0.52)', act2T);
          drawMathSafe(ctx, '$S=300$ 联合情景：单点质量 $0.333\\%$（尾部 $15$ 点支撑）', gx + 138, 42, {
            size: 10.2, color: C.cyan, align: 'center', baseline: 'middle', alpha: act2T
          });

          var yVarLbl = valToY(info.var95);
          var yCvarLbl = valToY(info.cvar95);
          drawPill(ctx, gx + 10, yVarLbl - 11, 134, 22, 'rgba(56,189,248,0.48)', act2T);
          drawMathSafe(ctx, '$\\text{VaR}_{95}=17.30\\%$', gx + 77, yVarLbl, {
            size: 10.0, color: C.cyan, align: 'center', baseline: 'middle', alpha: act2T
          });

          drawPill(ctx, gx + 10, yCvarLbl - 11, 142, 22, 'rgba(247,183,49,0.55)', act2T);
          drawMathSafe(ctx, '$\\text{CVaR}_{95}=23.99\\%$', gx + 81, yCvarLbl, {
            size: 10.0, color: C.goldBright, align: 'center', baseline: 'middle', alpha: act2T
          });

          var tailXLabel = gx + Math.floor(losses.length * 0.95) * (gw / losses.length);
          drawPill(ctx, tailXLabel - 86, yVarLbl - 28, 84, 18, 'rgba(251,113,133,0.55)', act2T);
          drawText(ctx, 's = 285 (95%)', tailXLabel - 44, yVarLbl - 19, {
            size: 8.6, color: C.crimson, mono: true, alpha: act2T
          });

          drawPill(ctx, gx, gy + gh + 5, 42, 18, 'rgba(148,163,184,0.38)', act2T);
          drawText(ctx, 's = 1', gx + 21, gy + gh + 14, {
            size: 9.0, color: C.slate, mono: true, alpha: act2T
          });
        }

        if (act3T > 0.1) {
          drawPill(ctx, 496, 28, 248, 28, 'rgba(247,183,49,0.62)', act3T);
          drawMathSafe(ctx, '情景 $\\#28$ 同日配对联动切片', 620, 42, {
            size: 10.8, color: C.goldBright, align: 'center', baseline: 'middle', alpha: act3T
          });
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
