/**
 * Scene 112 (#w-sec52-02c-dm-hac-overlap): Diebold-Mariano 检验与 5 日重叠窗口的 HAC 标准误修正
 * Section 5.2.2 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Daily loss differential series d_t = L_{A,t} - L_{B,t} comparing
 *   Chronos-2 LoRA QLIKE 0.591 vs benchmark 0.648 (d_bar = -0.057).
 * Act 2 (p = 0.34..0.68): Why naive variance understates standard error under 5-day rolling
 *   overlap (MA(4) autocorrelation lags k = 1..4) and how Newey-West Bartlett weights
 *   w_k = 1 - k/(K+1) correct Var_{HAC}(d_bar).
 * Act 3 (p = 0.68..1.01): Standard normal DM bell curve showing |DM| > 1.96 (p < 0.05)
 *   confirming real predictive gain rather than sampling noise.
 *
 * Registers: window.SCENE_STUDIO['w-sec52-02c-dm-hac-overlap']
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
    gold: '#f7b731',
    goldBright: '#fde68a',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    crimson: '#fb7185',
    crimsonBright: '#fda4af',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#64748b',
    slate: '#94a3b8',
    axis: 'rgba(148,163,184,0.46)',
    grid: 'rgba(148,163,184,0.08)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '逐日构造损失差 $d_t = L_{A,t} - L_{B,t}$：多变量 Chronos-2 LoRA 平均 QLIKE 为 $0.591$，低于基准 $0.648$，全样本均值 $\\bar{d} = -0.057$。负值越深，代表模型 A 预测误差越小。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '未来 $5$ 日滚动预测窗口使相邻两天共享 $4$ 个交易日，单日冲击连续污染 $5$ 期序列并诱发 $\\mathrm{MA}(4)$ 正自相关（$k = 1\\dots 4$）。Newey–West 引入 Bartlett 权重 $w_k = 1 - \\frac{k}{K+1}$ 放大方差约 $4\\times$，修正虚低的朴素标准误。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '经 HAC 稳健标准误修正后，检验统计量 $\\mathrm{DM} = \\bar{d}/\\sqrt{\\mathrm{Var}_{\\mathrm{HAC}}(\\bar{d})} \\sim \\mathcal{N}(0,1)$ 落入 $|\\mathrm{DM}| > 1.96$（$p < 0.05$）拒绝域，确认降损 $0.057$ 源于真实预测优势而非抽样噪声。'
    }
  ];

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function seg(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp01((p - a) / (b - a));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    var u = 1 - clamp01(t);
    return 1 - u * u * u;
  }

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
  }

  function drawPill(ctx, x, y, w, h, borderCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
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
    ctx.strokeStyle = borderCol || 'rgba(148,163,184,0.42)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var ha = haloAlpha !== undefined ? haloAlpha : 0.48;
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.4);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha = ha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth, headLen, dash) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 8, len * 0.45);
    var hw = hl * 0.46;
    var sx = x2 - ux * (hl * 0.72);
    var sy = y2 - uy * (hl * 0.72);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dash && dash.length) setDashSafe(ctx, dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    setDashSafe(ctx, []);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Deterministic MA(4)-correlated loss differential series d_t centered at -0.057
  var DT_SERIES = (function () {
    var raw = [];
    var N = 64;
    for (var i = 0; i < N + 5; i++) {
      // Deterministic pseudo-innovations
      var e = Math.sin(i * 1.73 + 0.4) * 0.14
        + Math.cos(i * 2.91 + 1.2) * 0.10
        + Math.sin(i * 0.67) * 0.08;
      raw.push(e);
    }
    var arr = [];
    var sum = 0;
    for (var j = 0; j < N; j++) {
      // 5-day moving average creates authentic MA(4) persistence
      var v = (raw[j] + raw[j + 1] + raw[j + 2] + raw[j + 3] + raw[j + 4]) / 5.0;
      arr.push(v);
      sum += v;
    }
    var mean = sum / N;
    for (var k = 0; k < N; k++) {
      arr[k] = arr[k] - mean - 0.057;
    }
    return arr;
  })();

  // Theoretical MA(4) autocorrelation lags k = 0..4 and Bartlett weights (K = 8 gives ~4x inflation;
  // we show k = 0..4 bars with triangular decay 1.00, 0.80, 0.60, 0.40, 0.20 and Bartlett w_k)
  var ACF_LAGS = [
    { k: 0, acf: 1.00, wk: 1.00 },
    { k: 1, acf: 0.80, wk: 0.89 },
    { k: 2, acf: 0.60, wk: 0.78 },
    { k: 3, acf: 0.40, wk: 0.67 },
    { k: 4, acf: 0.20, wk: 0.56 }
  ];

  function stdNormalPdf(z) {
    return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
  }

  root.SCENE_STUDIO['w-sec52-02c-dm-hac-overlap'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;
    var drawMath = root.drawMath;

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          var subText = SUBTITLES[SUBTITLES.length - 1].text;
          for (var si = 0; si < SUBTITLES.length; si++) {
            if (p >= SUBTITLES[si].p0 && p < SUBTITLES[si].p1) {
              subText = SUBTITLES[si].text;
              break;
            }
          }
          st.setSubtitle(subText);
        }

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.22)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.00..0.34): Daily Loss Differential d_t & QLIKE Mean Bars
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.055));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.305, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          // --- Left Chart: Daily d_t = L_{A,t} - L_{B,t} stem series ---
          var sX0 = 66;
          var sX1 = 498;
          var zeroY = 178;
          var scaleY = 540; // +0.16 -> -86px (y=92), -0.24 -> +130px (y=308)

          // Horizontal subtle grid lines
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var gVals = [0.10, -0.10, -0.20];
          for (var gi = 0; gi < gVals.length; gi++) {
            var gy = zeroY - gVals[gi] * scaleY;
            ctx.beginPath();
            ctx.moveTo(sX0, gy);
            ctx.lineTo(sX1, gy);
            ctx.stroke();
          }

          // Vertical axis & Zero baseline
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(sX0, 86);
          ctx.lineTo(sX0, 326);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(226,232,240,0.48)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(sX0, zeroY);
          ctx.lineTo(sX1 + 8, zeroY);
          ctx.stroke();
          drawMath(ctx, '$0$', sX0 - 14, zeroY, {
            size: 11.4, color: C.slate, align: 'center', baseline: 'middle'
          });

          // Animated d_t stems + connecting envelope
          var pSeries = easeInOutCubic(seg(p, 0.03, 0.19));
          var nShow = Math.floor(pSeries * DT_SERIES.length);
          var barStep = (sX1 - sX0 - 12) / DT_SERIES.length;

          for (var di = 0; di < nShow; di++) {
            var dv = DT_SERIES[di];
            var dx = sX0 + 8 + di * barStep;
            var dy = zeroY - dv * scaleY;
            var isNeg = dv < 0;
            ctx.fillStyle = isNeg ? 'rgba(52,211,153,0.68)' : 'rgba(251,113,133,0.68)';
            var topY = isNeg ? zeroY : dy;
            var bh = Math.max(1.5, Math.abs(dy - zeroY));
            ctx.fillRect(dx - 2.1, topY, 4.2, bh);
          }

          // Smooth polyline along tips
          if (nShow > 2) {
            ctx.strokeStyle = 'rgba(248,250,252,0.48)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (var dj = 0; dj < nShow; dj++) {
              var px = sX0 + 8 + dj * barStep;
              var py = zeroY - DT_SERIES[dj] * scaleY;
              if (dj === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }

          // Animated horizontal mean line d_bar = -0.057
          var pMean = easeOutCubic(seg(p, 0.16, 0.24));
          if (pMean > 0.01) {
            var meanY = zeroY - (-0.057) * scaleY; // ~208.8
            ctx.save();
            ctx.globalAlpha = act1A * pMean;
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.2;
            setDashSafe(ctx, [7, 4]);
            ctx.beginPath();
            ctx.moveTo(sX0, meanY);
            ctx.lineTo(lerp(sX0, sX1, pMean), meanY);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawGlowDot(ctx, lerp(sX0, sX1, pMean), meanY, 4.0, C.goldBright, 0.7);
            ctx.restore();
          }

          // Direction annotations inside left chart whitespace
          drawMath(ctx, '$d_t > 0$（基准略优）', 152, 96, {
            size: 11.0, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$d_t < 0$（Chronos-2 LoRA 更优）', 180, 324, {
            size: 11.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          // --- Right Chart: Mean QLIKE Side-by-Side Bars (0.648 vs 0.591) ---
          var rLeft = 544;
          var rRight = 738;
          var rBaseY = 326;
          var rMaxH = 212; // corresponds to QLIKE = 0.76
          var qMax = 0.76;

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(rLeft, rBaseY - rMaxH - 8);
          ctx.lineTo(rLeft, rBaseY);
          ctx.lineTo(rRight, rBaseY);
          ctx.stroke();

          var pBars1 = easeOutCubic(seg(p, 0.08, 0.21));
          var bw1 = 54;
          var bX = 564;
          var aX = 662;
          var hB = (0.648 / qMax) * rMaxH * pBars1;
          var hA = (0.591 / qMax) * rMaxH * pBars1;

          // Benchmark bar (0.648)
          if (hB > 0.5) {
            var gB = ctx.createLinearGradient(0, rBaseY - hB, 0, rBaseY);
            gB.addColorStop(0, C.crimson);
            gB.addColorStop(1, 'rgba(251,113,133,0.24)');
            ctx.fillStyle = gB;
            ctx.fillRect(bX, rBaseY - hB, bw1, hB);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(bX, rBaseY - hB, bw1, hB);
          }

          // Chronos-2 LoRA bar (0.591)
          if (hA > 0.5) {
            var gA = ctx.createLinearGradient(0, rBaseY - hA, 0, rBaseY);
            gA.addColorStop(0, C.emerald);
            gA.addColorStop(1, 'rgba(52,211,153,0.26)');
            ctx.fillStyle = gA;
            ctx.fillRect(aX, rBaseY - hA, bw1, hA);
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 1.7;
            ctx.strokeRect(aX, rBaseY - hA, bw1, hA);
          }

          var pLbl1 = easeOutCubic(seg(p, 0.17, 0.24));
          if (pLbl1 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * pLbl1;
            drawMath(ctx, '$0.648$', bX + bw1 * 0.5, rBaseY - hB - 15, {
              size: 13.4, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$0.591$', aX + bw1 * 0.5, rBaseY - hA - 15, {
              size: 13.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '基准 $L_B$', bX + bw1 * 0.5, rBaseY + 16, {
              size: 11.4, color: C.text, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, 'LoRA $L_A$', aX + bw1 * 0.5, rBaseY + 16, {
              size: 11.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });

            // Delta guide lines & downward arrow strictly inside the open gap between bars (zero crossing of 0.591)
            var yBTop = rBaseY - hB;
            var yATop = rBaseY - hA;
            var gapMidX = (bX + bw1 + aX) * 0.5;
            ctx.strokeStyle = 'rgba(247,183,49,0.68)';
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(bX + bw1, yBTop);
            ctx.lineTo(gapMidX + 8, yBTop);
            ctx.moveTo(gapMidX - 8, yATop);
            ctx.lineTo(aX, yATop);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawArrow(ctx, gapMidX, yBTop, gapMidX, yATop, C.goldBright, 1.8, 5.5, null);
            ctx.restore();
          }

          // --- OPAQUE PILLS DRAWN LAST (ZERO OVERLAPS) ---
          drawPill(ctx, 56, 28, 356, 36, 'rgba(52,211,153,0.52)', act1A);
          drawMath(ctx, '逐日损失差序列：$d_t = L_{A,t} - L_{B,t}$', 234, 46, {
            size: 12.8, color: C.ivory, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 536, 28, 210, 36, 'rgba(247,183,49,0.52)', act1A);
          drawMath(ctx, '平均 QLIKE 损失（越低越优）', 641, 46, {
            size: 11.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          if (pMean > 0.01) {
            drawPill(ctx, 320, 294, 178, 34, 'rgba(247,183,49,0.66)', act1A * pMean);
            ctx.save();
            ctx.globalAlpha = act1A * pMean;
            drawMath(ctx, '样本均值 $\\bar{d} = -0.057$', 409, 311, {
              size: 12.4, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          var pBot1 = easeOutCubic(seg(p, 0.22, 0.28));
          if (pBot1 > 0.01) {
            drawPill(ctx, 64, 374, 674, 36, 'rgba(251,146,60,0.56)', act1A * pBot1);
            ctx.save();
            ctx.globalAlpha = act1A * pBot1;
            drawMath(ctx, '核心追问：$\\bar{d} = 0.591 - 0.648 = -0.057$，是统计显著优势还是偶然抽样波动？', 401, 392, {
              size: 12.2, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.34..0.68): 5-Day Rolling Overlap MA(4) & Bartlett HAC
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.335, 0.385));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          // --- TOP HALF: 5-Day Rolling Overlap Diagram (5 staggered windows) ---
          var gridX0 = 96;
          var cellW = 38;
          var cellH = 19;
          var rowGap = 5;
          var topGridY = 50;
          var shockCol = 4; // day t+5 lies inside ALL 5 windows (rows 0..4)!

          // Day column headers (t+1 .. t+9)
          for (var dc = 0; dc < 9; dc++) {
            var cx = gridX0 + dc * cellW + cellW * 0.5;
            var isShock = (dc === shockCol);
            drawMath(ctx, '$t+' + (dc + 1) + '$', cx, topGridY - 14, {
              size: 10.6, color: isShock ? C.crimsonBright : C.slate, align: 'center', baseline: 'middle'
            });
          }

          // Vertical crimson shock pulse beam piercing day t+5 across all 5 rows
          var pShock = easeOutCubic(seg(p, 0.40, 0.47));
          if (pShock > 0.01) {
            var shX = gridX0 + shockCol * cellW;
            ctx.save();
            ctx.globalAlpha = act2A * pShock;
            ctx.fillStyle = 'rgba(251,113,133,0.22)';
            ctx.fillRect(shX - 2, topGridY - 4, cellW + 4, 5 * (cellH + rowGap) + 6);
            ctx.strokeStyle = C.crimson;
            ctx.lineWidth = 1.8;
            ctx.strokeRect(shX - 2, topGridY - 4, cellW + 4, 5 * (cellH + rowGap) + 6);
            ctx.restore();
          }

          // 5 staggered rolling 5-day windows: d_t, d_{t+1}, d_{t+2}, d_{t+3}, d_{t+4}
          var rowLabels = ['$d_t$', '$d_{t+1}$', '$d_{t+2}$', '$d_{t+3}$', '$d_{t+4}$'];
          for (var rw = 0; rw < 5; rw++) {
            var pRow = easeOutCubic(seg(p, 0.35 + rw * 0.018, 0.41 + rw * 0.018));
            if (pRow <= 0.01) continue;
            var ry = topGridY + rw * (cellH + rowGap);
            drawMath(ctx, rowLabels[rw], gridX0 - 28, ry + cellH * 0.5, {
              size: 11.4, color: C.text, align: 'center', baseline: 'middle'
            });
            for (var cIdx = 0; cIdx < 5; cIdx++) {
              var col = rw + cIdx;
              var bx = gridX0 + col * cellW + 2;
              var isHit = (col === shockCol) && pShock > 0.2;
              ctx.fillStyle = isHit ? 'rgba(251,113,133,0.72)' : 'rgba(96,165,250,0.28)';
              ctx.fillRect(bx, ry, (cellW - 4) * pRow, cellH);
              ctx.strokeStyle = isHit ? C.crimsonBright : 'rgba(147,197,253,0.58)';
              ctx.lineWidth = 1.1;
              ctx.strokeRect(bx, ry, (cellW - 4) * pRow, cellH);
            }
          }

          // Top-right overlap explanation pill: x=466..748, y=42..166
          var pOvPill = easeOutCubic(seg(p, 0.38, 0.46));
          if (pOvPill > 0.01) {
            drawPill(ctx, 466, 42, 282, 124, 'rgba(251,113,133,0.58)', act2A * pOvPill);
            ctx.save();
            ctx.globalAlpha = act2A * pOvPill;
            drawMath(ctx, '$5$ 日滚动窗口共享 $4$ 个交易日', 607, 64, {
              size: 12.6, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '单日冲击（$t+5$）连贯污染 $5$ 期 $d_t$', 607, 92, {
              size: 11.6, color: C.ivory, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '诱发 $\\mathrm{MA}(4)$ 正自相关（滞后 $k = 1\\dots 4$）', 607, 120, {
              size: 11.6, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '朴素公式 $\\hat{\\gamma}_0/T$ 严重低估标准误', 607, 146, {
              size: 11.4, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // --- BOTTOM LEFT: MA(4) Autocorrelation & Bartlett Kernel Weights ---
          var acfX0 = 58;
          var acfX1 = 386;
          var acfBaseY = 358;
          var acfMaxH = 104;

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(acfX0, acfBaseY - acfMaxH - 10);
          ctx.lineTo(acfX0, acfBaseY);
          ctx.lineTo(acfX1, acfBaseY);
          ctx.stroke();

          var pAcf = easeOutCubic(seg(p, 0.46, 0.56));
          var pBart = easeOutCubic(seg(p, 0.52, 0.61));
          var lagStep = 60;
          var lagBarW = 30;
          var bartPts = [];

          for (var li = 0; li < ACF_LAGS.length; li++) {
            var item = ACF_LAGS[li];
            var lx = acfX0 + 26 + li * lagStep;
            var lh = item.acf * acfMaxH * pAcf;
            var barCol = (li === 0) ? C.blue : C.orange;
            ctx.fillStyle = (li === 0) ? 'rgba(96,165,250,0.52)' : 'rgba(251,146,60,0.55)';
            ctx.fillRect(lx, acfBaseY - lh, lagBarW, lh);
            ctx.strokeStyle = barCol;
            ctx.lineWidth = 1.3;
            ctx.strokeRect(lx, acfBaseY - lh, lagBarW, lh);

            drawMath(ctx, '$k=' + item.k + '$', lx + lagBarW * 0.5, acfBaseY + 16, {
              size: 11.0, color: C.slate, align: 'center', baseline: 'middle'
            });
            if (pAcf > 0.6) {
              drawMath(ctx, '$' + item.acf.toFixed(2) + '$', lx + lagBarW * 0.5, acfBaseY - lh - 11, {
                size: 10.2, color: li === 0 ? C.blueBright : C.orangeBright, align: 'center', baseline: 'middle'
              });
            }

            bartPts.push({
              x: lx + lagBarW * 0.5,
              y: acfBaseY - item.wk * acfMaxH
            });
          }

          // Overlaid gold Bartlett weight ramp w_k = 1 - k/(K+1)
          if (pBart > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * pBart;
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            for (var bp = 0; bp < bartPts.length; bp++) {
              if (bp === 0) ctx.moveTo(bartPts[bp].x, bartPts[bp].y);
              else ctx.lineTo(bartPts[bp].x, bartPts[bp].y);
            }
            ctx.stroke();
            for (var bd = 1; bd < bartPts.length; bd++) {
              drawGlowDot(ctx, bartPts[bd].x, bartPts[bd].y, 3.6, C.goldBright, 0.6);
            }
            ctx.restore();
          }

          // --- BOTTOM RIGHT: HAC Variance Formula & Naive vs HAC Comparison ---
          var hBarX = 434;
          var hBarMaxW = 248;
          var pHacBars = easeOutCubic(seg(p, 0.42, 0.52));

          // Naive variance horizontal bar (1.0x)
          var yNaive = 282;
          drawMath(ctx, '朴素方差 $\\hat{\\gamma}_0 / T$', hBarX, yNaive - 13, {
            size: 11.4, color: C.crimsonBright, align: 'left', baseline: 'middle'
          });
          var wNaive = hBarMaxW * 0.25 * pHacBars;
          if (wNaive > 0.5) {
            ctx.fillStyle = 'rgba(251,113,133,0.62)';
            ctx.fillRect(hBarX, yNaive, wNaive, 18);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.4;
            ctx.strokeRect(hBarX, yNaive, wNaive, 18);
          }
          if (pHacBars > 0.6) {
            drawMath(ctx, '$1.0\\times$（低估误差）', hBarX + wNaive + 10, yNaive + 9, {
              size: 11.2, color: C.crimsonBright, align: 'left', baseline: 'middle'
            });
          }

          // HAC corrected variance horizontal bar (~4.0x)
          var yHac = 330;
          drawMath(ctx, 'Newey–West $\\mathrm{Var}_{\\mathrm{HAC}}(\\bar{d})$', hBarX, yHac - 13, {
            size: 11.4, color: C.emeraldBright, align: 'left', baseline: 'middle'
          });
          var wHac = hBarMaxW * 0.96 * pHacBars;
          if (wHac > 0.5) {
            var hacGrad = ctx.createLinearGradient(hBarX, yHac, hBarX + wHac, yHac);
            hacGrad.addColorStop(0, 'rgba(247,183,49,0.68)');
            hacGrad.addColorStop(1, 'rgba(52,211,153,0.75)');
            ctx.fillStyle = hacGrad;
            ctx.fillRect(hBarX, yHac, wHac, 18);
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(hBarX, yHac, wHac, 18);
          }
          if (pHacBars > 0.6) {
            drawMath(ctx, '$\\approx 4.0\\times$', hBarX + wHac + 8, yHac + 9, {
              size: 11.8, color: C.goldBright, align: 'left', baseline: 'middle'
            });
          }

          // --- OPAQUE PILLS DRAWN LAST (ZERO OVERLAPS) ---
          // Bottom-left header pill: x=46..396, y=194..230
          drawPill(ctx, 46, 194, 350, 36, 'rgba(251,146,60,0.55)', act2A);
          drawMath(ctx, '滞后自相关 $\\hat{\\gamma}_k/\\hat{\\gamma}_0$ 与 Bartlett 权重 $w_k = 1 - \\frac{k}{K+1}$', 221, 212, {
            size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Bottom-right HAC formula pill: x=424..748, y=194..252
          drawPill(ctx, 424, 194, 324, 58, 'rgba(52,211,153,0.58)', act2A);
          drawMath(ctx, '$\\mathrm{Var}_{\\mathrm{HAC}}(\\bar{d}) = \\frac{1}{T}\\left(\\hat{\\gamma}_0 + 2\\sum_{k=1}^{K} w_k\\hat{\\gamma}_k\\right)$', 586, 223, {
            size: 12.6, color: C.ivory, align: 'center', baseline: 'middle'
          });

          // Bottom summary pill: x=46..748, y=382..414
          var pBot2 = easeOutCubic(seg(p, 0.56, 0.63));
          if (pBot2 > 0.01) {
            drawPill(ctx, 46, 382, 702, 32, 'rgba(247,183,49,0.56)', act2A * pBot2);
            ctx.save();
            ctx.globalAlpha = act2A * pBot2;
            drawMath(ctx, '累加正自协方差后方差放大约 $4\\times$（标准误约 $2\\times$），将 $1{,}995$ 日折算为约 $400\\text{--}500$ 个独立周期', 397, 398, {
              size: 11.6, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.01): Standard Normal DM Bell Curve (|DM| > 1.96)
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          var bX0 = 64;
          var bX1 = 716;
          var bBaseY = 326;
          var bPeakH = 192;
          var zMin = -4.2;
          var zMax = 4.2;

          function zToX(z) {
            return bX0 + ((z - zMin) / (zMax - zMin)) * (bX1 - bX0);
          }
          function zToY(z) {
            return bBaseY - (stdNormalPdf(z) / stdNormalPdf(0)) * bPeakH;
          }

          var pBell = easeOutCubic(seg(p, 0.69, 0.78));
          var pTails = easeOutCubic(seg(p, 0.74, 0.82));

          // Central 95% null noise region [-1.96, +1.96]
          if (pBell > 0.01) {
            ctx.beginPath();
            ctx.moveTo(zToX(-1.96), bBaseY);
            for (var c1 = 0; c1 <= 80; c1++) {
              var zc = lerp(-1.96, 1.96, c1 / 80);
              var yc = lerp(bBaseY, zToY(zc), pBell);
              ctx.lineTo(zToX(zc), yc);
            }
            ctx.lineTo(zToX(1.96), bBaseY);
            ctx.closePath();
            var midGrad = ctx.createLinearGradient(0, bBaseY - bPeakH, 0, bBaseY);
            midGrad.addColorStop(0, 'rgba(96,165,250,0.28)');
            midGrad.addColorStop(1, 'rgba(96,165,250,0.05)');
            ctx.fillStyle = midGrad;
            ctx.fill();
          }

          // Left rejection tail z < -1.96 (emerald: Model A significantly better)
          if (pTails > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3In * pTails;
            ctx.beginPath();
            ctx.moveTo(zToX(zMin), bBaseY);
            for (var lt = 0; lt <= 40; lt++) {
              var zl = lerp(zMin, -1.96, lt / 40);
              ctx.lineTo(zToX(zl), zToY(zl));
            }
            ctx.lineTo(zToX(-1.96), bBaseY);
            ctx.closePath();
            ctx.fillStyle = 'rgba(52,211,153,0.48)';
            ctx.fill();

            // Right rejection tail z > +1.96 (crimson: Model B better)
            ctx.beginPath();
            ctx.moveTo(zToX(1.96), bBaseY);
            for (var rt = 0; rt <= 40; rt++) {
              var zr = lerp(1.96, zMax, rt / 40);
              ctx.lineTo(zToX(zr), zToY(zr));
            }
            ctx.lineTo(zToX(zMax), bBaseY);
            ctx.closePath();
            ctx.fillStyle = 'rgba(251,113,133,0.38)';
            ctx.fill();
            ctx.restore();
          }

          // Full normal bell curve stroke
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          for (var nb = 0; nb <= 140; nb++) {
            var zn = lerp(zMin, zMax, nb / 140);
            var xn = zToX(zn);
            var yn = lerp(bBaseY, zToY(zn), pBell);
            if (nb === 0) ctx.moveTo(xn, yn);
            else ctx.lineTo(xn, yn);
          }
          ctx.stroke();

          // Horizontal axis & ticks
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(bX0 - 8, bBaseY);
          ctx.lineTo(bX1 + 8, bBaseY);
          ctx.stroke();

          // Critical value dashed vertical lines at -1.96 and +1.96
          if (pTails > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3In * pTails;
            var xCritL = zToX(-1.96);
            var xCritR = zToX(1.96);
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.8;
            setDashSafe(ctx, [5, 4]);
            ctx.beginPath();
            ctx.moveTo(xCritL, 196);
            ctx.lineTo(xCritL, bBaseY + 4);
            ctx.moveTo(xCritR, 196);
            ctx.lineTo(xCritR, bBaseY + 4);
            ctx.stroke();
            setDashSafe(ctx, []);

            drawMath(ctx, '$-1.96$', xCritL, bBaseY + 18, {
              size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$0$', zToX(0), bBaseY + 18, {
              size: 12.0, color: C.slate, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$+1.96$', xCritR, bBaseY + 18, {
              size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Animated observed DM statistic sliding leftwards past -1.96 into significance zone
          var pMarker = easeInOutCubic(seg(p, 0.78, 0.88));
          if (pMarker > 0.01) {
            var zObs = lerp(0.0, -2.85, pMarker);
            var xObs = zToX(zObs);
            var yObs = zToY(zObs);

            // Vertical stem & glowing dot on the axis and curve
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(xObs, 186);
            ctx.lineTo(xObs, bBaseY);
            ctx.stroke();
            drawGlowDot(ctx, xObs, bBaseY, 5.2, C.emeraldBright, 0.8);
            drawGlowDot(ctx, xObs, yObs, 3.6, C.ivory, 0.55);

            // Arrow from 0 leftward to xObs
            if (pMarker > 0.15) {
              drawArrow(ctx, zToX(0), 210, xObs + 6, 210, C.emeraldBright, 2.0, 8, [4, 3]);
            }
          }

          // --- OPAQUE PILLS DRAWN LAST (ZERO OVERLAPS) ---
          // Top center formula pill: x=192..588, y=24..74
          drawPill(ctx, 192, 24, 396, 50, 'rgba(96,165,250,0.58)', act3In);
          drawMath(ctx, '$\\mathrm{DM} = \\frac{\\bar{d}}{\\sqrt{\\mathrm{Var}_{\\mathrm{HAC}}(\\bar{d})}} \\sim \\mathcal{N}(0, 1)$', 390, 49, {
            size: 14.0, color: C.ivory, align: 'center', baseline: 'middle'
          });

          // Center null-noise pill (inside lower belly of bell): x=306..474, y=250..290
          if (pTails > 0.01) {
            drawPill(ctx, 306, 250, 168, 40, 'rgba(96,165,250,0.45)', act3In * pTails);
            ctx.save();
            ctx.globalAlpha = act3In * pTails;
            drawMath(ctx, '原假设噪声区（$95\\%$）', 390, 270, {
              size: 11.4, color: C.blueBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Left rejection callout pill: x=28..248, y=106..168
          var pReject = easeOutCubic(seg(p, 0.83, 0.90));
          if (pReject > 0.01) {
            drawPill(ctx, 28, 106, 220, 62, 'rgba(52,211,153,0.68)', act3In * pReject);
            ctx.save();
            ctx.globalAlpha = act3In * pReject;
            drawMath(ctx, '显著拒绝 $H_0$：$|\\mathrm{DM}| > 1.96$', 138, 126, {
              size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$p < 0.05$（Chronos-2 LoRA 真实更优）', 138, 150, {
              size: 11.2, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Right tail callout pill: x=546..748, y=118..162
          if (pTails > 0.01) {
            drawPill(ctx, 546, 118, 202, 44, 'rgba(251,113,133,0.52)', act3In * pTails);
            ctx.save();
            ctx.globalAlpha = act3In * pTails;
            drawMath(ctx, '右侧 $2.5\\%$ 拒绝域：$z > +1.96$', 647, 140, {
              size: 11.2, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Bottom verdict pill: x=68..712, y=374..410
          var pVerdict = easeOutCubic(seg(p, 0.86, 0.92));
          if (pVerdict > 0.01) {
            drawPill(ctx, 68, 374, 644, 36, 'rgba(52,211,153,0.62)', act3In * pVerdict);
            ctx.save();
            ctx.globalAlpha = act3In * pVerdict;
            drawMath(ctx, '双侧 $95\\%$ 检验通过：QLIKE 由 $0.648$ 降至 $0.591$ 具备真实统计显著性', 390, 392, {
              size: 12.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
