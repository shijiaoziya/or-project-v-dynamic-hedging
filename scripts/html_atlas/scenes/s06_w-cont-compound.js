/**
 * Scene 06 Studio (#w-cont-compound) — 连续复利的极限
 * Continuous geometric morphing: n = 1 -> 2 -> 4 -> 8 -> 16 -> 64 -> 252 -> ∞ (e^{0.04τ}),
 * miniature zooming caliper at τ = 1.0 highlighting the 0.000004 gap,
 * and two-arc multiplicative translation (τ_1 = 0.4年, τ_2 = 0.6年).
 *
 * Registers: window.SCENE_STUDIO['w-cont-compound']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    panel: 'rgba(15,23,42,0.88)',
    border: 'rgba(148,163,184,0.18)',
    spot: '#f7b731',
    fut: '#38bdf8',
    put: '#a78bfa',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#94a3b8',
    dim: '#64748b',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.35)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(hexA, hexB, t) {
    var u = clamp01(t);
    var a = parseInt(hexA.slice(1), 16);
    var b = parseInt(hexB.slice(1), 16);
    var r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, u));
    var g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, u));
    var bl = Math.round(lerp(a & 255, b & 255, u));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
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

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, opts);
      return;
    }
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 12) + 'px ' + SANS;
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(expr).replace(/[$\\{}]/g, ''), x, y);
    ctx.restore();
  }

  // Continuous step function at time tau in [0, 1] for integer n
  function stepVal(n, r, tau) {
    if (tau >= 1.0) return Math.pow(1 + r / n, n);
    var k = Math.min(n - 1, Math.max(0, Math.floor(tau * n)));
    return Math.pow(1 + r / n, k);
  }

  root.SCENE_STUDIO['w-cont-compound'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var keyframes = [
      { p: 0.00, cx: 360, cy: 200, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 200, zoom: 1.0 }
    ];

    var SUBTITLES = [
      { p0: 0.000, p1: 0.210, text: '假设年化无风险利率 $r = 4\\%$，本金 $1$ 元存一年。按年计息 $n=1$ 到期为 $1.040000$；把计息频率细分为半年 $n=2$ 再到季度 $n=4$，阶梯逐级抬升至 $1.040604$。' },
      { p0: 0.210, p1: 0.460, text: '继续细分到 $n=8, 16, 64$，直到对应一年约 $252$ 个交易日的日复利 $n=252$，本息和收敛到 $1.040807$，增长幅度已经越来越小。' },
      { p0: 0.460, p1: 0.660, text: '当计息次数 $n \\to \\infty$ 时，离散阶梯平滑过渡为金色连续曲线 $e^{0.04\\tau}$。在 $\\tau = 1.0$ 处放大对比：日复利 $n=252$ 与连续复利 $e^{0.04} = 1.040811$ 仅差 $0.000004$，实盘定价完全可以用连续复利近似。' },
      { p0: 0.660, p1: 0.805, text: '连续复利还有一项极佳的数学性质：把一年拆成前段 $\\tau_1 = 0.4$ 年和后段 $\\tau_2 = 0.6$ 年，两段分别对应独立复利乘子 $e^{r\\tau_1}$ 与 $e^{r\\tau_2}$。' },
      { p0: 0.805, p1: 1.010, text: '把后段蓝弧平移接在前段金弧末端，两段乘子直接合并为 $e^{r\\tau_1} \\cdot e^{r\\tau_2} = e^{r(\\tau_1+\\tau_2)}$。正因为指数可加，期货与期权在跨期定价和展期折现时才能严密衔接。' }
    ];

    return root.createStudioStage(el, {
      height: 400,
      duration: 10.5,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = root.applyTrackCamera(ctx, w, h, 720, 400, keyframes, p);
        cam.apply(ctx);

        var r = 0.04;
        var pL = 66;
        var pR = 172;
        var pT = 36;
        var pB = 56;
        var pw = 720 - pL - pR;
        var ph = 400 - pT - pB;
        var vMin = 1.000;
        var vMax = 1.045;

        function mapX(tau) {
          return pL + tau * pw;
        }

        function mapY(v) {
          return pT + ph - ((v - vMin) / (vMax - vMin)) * ph;
        }

        // ---------------------------------------------------------------------
        // Axes & Gridlines (ALWAYS visible from t = 0)
        // ---------------------------------------------------------------------
        var yTicks = [1.00, 1.01, 1.02, 1.03, 1.04, 1.045];
        ctx.save();
        for (var yi = 0; yi < yTicks.length; yi++) {
          var yv = yTicks[yi];
          var gy = mapY(yv);
          ctx.strokeStyle = yv === 1.00 ? C.axis : C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pL, gy);
          ctx.lineTo(pL + pw, gy);
          ctx.stroke();

          var yLbl = yv === 1.045 ? '1.045' : yv.toFixed(2);
          drawMathSafe(ctx, yLbl, pL - 8, gy, {
            size: 10.5,
            color: C.muted,
            align: 'right',
            baseline: 'middle'
          });
        }

        var xTicks = [0, 0.25, 0.50, 0.75, 1.0];
        for (var xi = 0; xi < xTicks.length; xi++) {
          var xv = xTicks[xi];
          var gx = mapX(xv);
          ctx.strokeStyle = xv === 0 ? C.axis : C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(gx, pT);
          ctx.lineTo(gx, pT + ph);
          ctx.stroke();

          ctx.strokeStyle = C.axis;
          ctx.beginPath();
          ctx.moveTo(gx, pT + ph);
          ctx.lineTo(gx, pT + ph + 4);
          ctx.stroke();

          drawMathSafe(ctx, xv === 0 ? '0' : (xv === 1 ? '1.0' : xv.toFixed(2)), gx, pT + ph + 15, {
            size: 10.5,
            color: C.muted,
            align: 'center',
            baseline: 'middle'
          });
        }

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(pL, pT);
        ctx.lineTo(pL, pT + ph);
        ctx.lineTo(pL + pw, pT + ph);
        ctx.stroke();
        ctx.restore();

        drawMathSafe(ctx, '\\text{本息和}', pL + 4, pT - 15, {
          size: 11,
          color: C.muted,
          align: 'left',
          baseline: 'middle'
        });
        drawMathSafe(ctx, '\\tau \\in [0, 1\\text{ 年}]', pL + pw * 0.5, pT + ph + 35, {
          size: 11,
          color: C.muted,
          align: 'center',
          baseline: 'middle'
        });

        // Faint dashed n=1 reference once subdivision starts
        if (p >= 0.06) {
          ctx.save();
          ctx.strokeStyle = 'rgba(148,163,184,0.18)';
          ctx.lineWidth = 1.0;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(mapX(0), mapY(1.0));
          ctx.lineTo(mapX(1.0), mapY(1.0));
          ctx.lineTo(mapX(1.0), mapY(1.04));
          ctx.stroke();
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // Continuous Geometric Morphing:
        // n = 1 -> 2 -> 4 -> 8 -> 16 -> 64 -> 252 -> ∞ (e^{0.04τ})
        // ---------------------------------------------------------------------
        var sweepMax = 1.0;
        var nA = 1;
        var nB = 1;
        var morphU = 0;
        var meltToExp = 0;
        var curCol = C.muted;
        var curWidth = 2.0;
        var curNLabel = 'n=1';

        if (p < 0.05) {
          sweepMax = easeOutCubic(seg(p, 0.00, 0.05));
          nA = 1; nB = 1; morphU = 0;
          curCol = C.muted;
          curNLabel = 'n=1';
        } else if (p < 0.10) {
          nA = 1; nB = 2;
          morphU = easeInOutCubic(seg(p, 0.05, 0.10));
          curCol = lerpColor(C.muted, C.put, morphU);
          curNLabel = morphU < 0.95 ? 'n=1 \\to 2' : 'n=2';
        } else if (p < 0.16) {
          nA = 2; nB = 4;
          morphU = easeInOutCubic(seg(p, 0.10, 0.16));
          curCol = C.put;
          curNLabel = morphU < 0.95 ? 'n=2 \\to 4' : 'n=4';
        } else if (p < 0.21) {
          // Settle cleanly at exact n=4 (1.040604) across p=0.18
          nA = 4; nB = 4; morphU = 1.0;
          curCol = C.put;
          curNLabel = 'n=4';
        } else if (p < 0.27) {
          nA = 4; nB = 8;
          morphU = easeInOutCubic(seg(p, 0.21, 0.27));
          curCol = lerpColor(C.put, C.fut, morphU);
          curNLabel = morphU < 0.95 ? 'n=4 \\to 8' : 'n=8';
        } else if (p < 0.32) {
          nA = 8; nB = 16;
          morphU = easeInOutCubic(seg(p, 0.27, 0.32));
          curCol = C.fut;
          curNLabel = morphU < 0.95 ? 'n=8 \\to 16' : 'n=16';
        } else if (p < 0.38) {
          nA = 16; nB = 64;
          morphU = easeInOutCubic(seg(p, 0.32, 0.38));
          curCol = lerpColor(C.fut, C.text, morphU);
          curNLabel = morphU < 0.95 ? 'n=16 \\to 64' : 'n=64';
        } else if (p < 0.46) {
          nA = 64; nB = 252;
          morphU = easeInOutCubic(seg(p, 0.38, 0.46));
          curCol = C.text;
          curWidth = 1.7;
          curNLabel = morphU < 0.95 ? 'n=64 \\to 252' : 'n=252';
        } else {
          nA = 252; nB = 252; morphU = 1.0;
          meltToExp = easeInOutCubic(seg(p, 0.46, 0.56));
          curCol = lerpColor(C.text, C.spot, meltToExp);
          curWidth = lerp(1.7, 2.8, meltToExp);
          curNLabel = meltToExp < 0.95 ? 'n=252 \\to \\infty' : 'e^{0.04\\tau}';
        }

        var curveAlpha = p < 0.68 ? 0.96 : lerp(0.96, 0.42, easeInOutCubic(seg(p, 0.68, 0.76)));

        // Sample densely along τ ∈ [0, sweepMax] so the staircase physically morphs and melts!
        ctx.save();
        ctx.globalAlpha = curveAlpha;
        ctx.strokeStyle = curCol;
        ctx.lineWidth = curWidth;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();

        var totalSamples = 504;
        var maxSample = Math.max(1, Math.floor(totalSamples * sweepMax));
        var lastY = mapY(1.0);
        for (var si = 0; si <= maxSample; si++) {
          var tauS = (si / totalSamples) * sweepMax;
          var vStepA = stepVal(nA, r, tauS);
          var vStepB = stepVal(nB, r, tauS);
          var vMorph = lerp(vStepA, vStepB, morphU);
          var vExp = Math.exp(r * tauS);
          var vFinal = meltToExp > 0 ? lerp(vMorph, vExp, meltToExp) : vMorph;
          var sx = mapX(tauS);
          var sy = mapY(vFinal);
          if (si === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
          lastY = sy;
        }
        if (sweepMax >= 0.999) {
          var endA = Math.pow(1 + r / nA, nA);
          var endB = Math.pow(1 + r / nB, nB);
          var endMorph = lerp(endA, endB, morphU);
          var endFinal = meltToExp > 0 ? lerp(endMorph, Math.exp(r), meltToExp) : endMorph;
          lastY = mapY(endFinal);
          ctx.lineTo(mapX(1.0), lastY);
        }
        ctx.stroke();

        // Subtle subdivision cut-ticks during discrete morphs (n=1..64)
        if (p >= 0.06 && p < 0.38 && morphU > 0.04 && morphU < 0.96 && nB <= 64) {
          var pulse = Math.sin(morphU * Math.PI);
          ctx.globalAlpha = 0.50 * pulse;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.1;
          var tickStride = nB === 64 ? 4 : 1;
          for (var tk = tickStride; tk < nB; tk += tickStride) {
            var tTau = tk / nB;
            var tVal = lerp(stepVal(nA, r, tTau), stepVal(nB, r, tTau), morphU);
            var tx = mapX(tTau);
            var ty = mapY(tVal);
            ctx.beginPath();
            ctx.moveTo(tx, ty - 6);
            ctx.lineTo(tx, ty + 6);
            ctx.stroke();
          }
        }
        ctx.restore();

        // Live endpoint dot & value readout during Beat 1 & early Beat 2
        if (p < 0.56) {
          var endValA = Math.pow(1 + r / nA, nA);
          var endValB = Math.pow(1 + r / nB, nB);
          var endValNow = lerp(endValA, endValB, morphU);
          if (meltToExp > 0) endValNow = lerp(endValNow, Math.exp(r), meltToExp);
          var tipX = mapX(sweepMax);
          var tipY = sweepMax >= 0.999 ? mapY(endValNow) : lastY;
          var tipVal = sweepMax >= 0.999 ? endValNow : 1.000000;
          var tipFade = p < 0.50 ? 1.0 : 1.0 - seg(p, 0.50, 0.56);

          ctx.save();
          ctx.globalAlpha = tipFade;
          ctx.fillStyle = curCol;
          ctx.beginPath();
          ctx.arc(tipX, tipY, 4.5, 0, Math.PI * 2);
          ctx.fill();
          if (sweepMax >= 0.98) {
            drawMathSafe(ctx, curNLabel + '\\;(' + tipVal.toFixed(6) + ')', tipX - 10, tipY - 14, {
              size: 11,
              color: curCol,
              align: 'right',
              baseline: 'middle'
            });
          }
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // Beat 2 (0.52..0.68): Miniature Zooming Caliper at τ = 1.0 (0.000004 gap)
        // ---------------------------------------------------------------------
        if (p >= 0.52 && p < 0.72) {
          var pZoom = easeOutCubic(seg(p, 0.52, 0.60));
          var zoomFadeOut = p < 0.66 ? 1.0 : 1.0 - seg(p, 0.66, 0.72);
          var zAlpha = pZoom * zoomFadeOut;

          var anchorX = mapX(1.0);
          var anchorY = mapY(Math.exp(r));
          var lensCx = 426;
          var lensCy = 136;
          var lensR = lerp(12, 48, pZoom);

          ctx.save();
          ctx.globalAlpha = zAlpha;

          // Target ring at τ = 1.0
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(anchorX, anchorY, 7.5, 0, Math.PI * 2);
          ctx.stroke();

          // Leader line from τ = 1.0 target to zooming lens
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(247,183,49,0.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(anchorX - 6, anchorY - 5);
          ctx.lineTo(lensCx + lensR * 0.68, lensCy - lensR * 0.58);
          ctx.stroke();
          ctx.setLineDash([]);

          // Zooming circular lens backdrop
          ctx.fillStyle = C.panel;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(lensCx, lensCy, lensR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Clipped zoomed interior showing n=252 (1.040807) vs e^{0.04} (1.040811)
          ctx.save();
          ctx.beginPath();
          ctx.arc(lensCx, lensCy, Math.max(1, lensR - 2), 0, Math.PI * 2);
          ctx.clip();

          var yTopExp = lensCy - 14;
          var yBot252 = lensCy + 14;

          // n=252 step inside lens
          ctx.strokeStyle = C.text;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(lensCx - 44, yBot252 + 4);
          ctx.lineTo(lensCx - 10, yBot252 + 4);
          ctx.lineTo(lensCx - 10, yBot252);
          ctx.lineTo(lensCx + 24, yBot252);
          ctx.stroke();

          // e^{0.04τ} gold curve inside lens
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(lensCx - 44, yTopExp + 10);
          ctx.quadraticCurveTo(lensCx - 10, yTopExp + 4, lensCx + 24, yTopExp);
          ctx.stroke();

          // Miniature caliper jaws between 1.040807 and 1.040811
          var calX = lensCx + 16;
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(calX - 5, yTopExp);
          ctx.lineTo(calX, yTopExp);
          ctx.lineTo(calX, yBot252);
          ctx.lineTo(calX - 5, yBot252);
          ctx.stroke();

          ctx.restore();

          // Crisp 0.000004 gap label beside the lens (no verbose text)
          if (pZoom > 0.45) {
            drawMathSafe(ctx, '0.000004', lensCx - lensR - 8, lensCy, {
              size: 11.5,
              color: C.spot,
              align: 'right',
              baseline: 'middle',
              weight: 'bold'
            });
          }
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // Beat 3 (0.68..1.00): Two Physical Compounding Arcs Sliding Together
        // ---------------------------------------------------------------------
        if (p >= 0.68) {
          var tau1 = 0.4;
          var tau2 = 0.6;
          var x0 = mapX(0);
          var xSplit = mapX(tau1);
          var x1 = mapX(1.0);
          var yBase = pT + ph;
          var vSplit = Math.exp(r * tau1);
          var ySplit = mapY(vSplit);

          var pSplit = easeOutCubic(seg(p, 0.68, 0.76));
          var pArc1 = easeOutCubic(seg(p, 0.70, 0.80));
          var pArc2Draw = easeOutCubic(seg(p, 0.72, 0.80));
          var pArc2Slide = easeInOutCubic(seg(p, 0.78, 0.92));
          var pEq = easeOutCubic(seg(p, 0.90, 0.98));

          // Vertical split line dropping from curve to x-axis at τ_1 = 0.4
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(xSplit, ySplit);
          ctx.lineTo(xSplit, lerp(ySplit, yBase, pSplit));
          ctx.stroke();
          ctx.setLineDash([]);

          // Bracket 1: [0, 0.4]
          var bY1 = yBase - 18;
          var b1Right = lerp(x0, xSplit - 3, pSplit);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x0 + 2, bY1 - 5);
          ctx.lineTo(x0 + 2, bY1);
          ctx.lineTo(b1Right, bY1);
          ctx.lineTo(b1Right, bY1 - 5);
          ctx.stroke();
          if (pSplit > 0.35) {
            drawMathSafe(ctx, '\\tau_1 = 0.4\\text{年}', (x0 + b1Right) * 0.5, bY1 - 12, {
              size: 10.5,
              color: C.spot,
              align: 'center',
              baseline: 'middle',
              weight: 'bold'
            });
          }

          // Bracket 2: [0.4, 1.0]
          var b2Right = lerp(xSplit + 3, x1 - 2, pSplit);
          ctx.strokeStyle = C.fut;
          ctx.beginPath();
          ctx.moveTo(xSplit + 3, bY1 - 5);
          ctx.lineTo(xSplit + 3, bY1);
          ctx.lineTo(b2Right, bY1);
          ctx.lineTo(b2Right, bY1 - 5);
          ctx.stroke();
          if (pSplit > 0.35) {
            drawMathSafe(ctx, '\\tau_2 = 0.6\\text{年}', (xSplit + 3 + b2Right) * 0.5, bY1 - 12, {
              size: 10.5,
              color: C.fut,
              align: 'center',
              baseline: 'middle',
              weight: 'bold'
            });
          }
          ctx.restore();

          // Arc 1: gold segment over [0, 0.4]
          if (pArc1 > 0.01) {
            ctx.save();
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 3.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            var a1Segs = 40;
            var a1Lim = Math.max(1, Math.floor(a1Segs * pArc1));
            for (var i1 = 0; i1 <= a1Lim; i1++) {
              var u1 = (i1 / a1Segs) * tau1 * pArc1;
              var px1 = mapX(u1);
              var py1 = mapY(Math.exp(r * u1));
              if (i1 === 0) ctx.moveTo(px1, py1);
              else ctx.lineTo(px1, py1);
            }
            ctx.stroke();

            var tip1Tau = tau1 * pArc1;
            ctx.fillStyle = C.spot;
            ctx.beginPath();
            ctx.arc(mapX(tip1Tau), mapY(Math.exp(r * tip1Tau)), 5, 0, Math.PI * 2);
            ctx.fill();

            drawMathSafe(ctx, '\\times e^{r\\tau_1}', mapX(tau1 * 0.5), mapY(Math.exp(r * tau1 * 0.5)) - 16, {
              size: 11.5,
              color: C.spot,
              align: 'center',
              baseline: 'middle',
              weight: 'bold'
            });
            ctx.restore();
          }

          // Arc 2: cyan segment forming on [0, 0.6] then physically translating onto [0.4, 1.0]
          if (pArc2Draw > 0.01) {
            var shiftTau = tau1 * pArc2Slide;
            var multBase = lerp(1.0, vSplit, pArc2Slide);

            ctx.save();
            ctx.strokeStyle = C.fut;
            ctx.lineWidth = 3.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            var a2Segs = 60;
            var a2Lim = Math.max(1, Math.floor(a2Segs * pArc2Draw));
            for (var i2 = 0; i2 <= a2Lim; i2++) {
              var u2 = (i2 / a2Segs) * tau2 * pArc2Draw;
              var px2 = mapX(shiftTau + u2);
              var py2 = mapY(multBase * Math.exp(r * u2));
              if (i2 === 0) ctx.moveTo(px2, py2);
              else ctx.lineTo(px2, py2);
            }
            ctx.stroke();

            var start2X = mapX(shiftTau);
            var start2Y = mapY(multBase);
            var end2Tau = tau2 * pArc2Draw;
            var end2X = mapX(shiftTau + end2Tau);
            var end2Y = mapY(multBase * Math.exp(r * end2Tau));

            ctx.fillStyle = C.fut;
            ctx.beginPath();
            ctx.arc(start2X, start2Y, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(end2X, end2Y, 5.2, 0, Math.PI * 2);
            ctx.fill();

            var mid2X = mapX(shiftTau + tau2 * 0.5);
            var mid2Y = mapY(multBase * Math.exp(r * tau2 * 0.5));
            drawMathSafe(ctx, '\\times e^{r\\tau_2}', mid2X, mid2Y - 16, {
              size: 11.5,
              color: C.fut,
              align: 'center',
              baseline: 'middle',
              weight: 'bold'
            });
            ctx.restore();
          }

          // Final locked multiplicative identity (borderless)
          if (pEq > 0.01) {
            var eqShiftX = (1 - pEq) * -18;
            ctx.save();
            ctx.globalAlpha = pEq;
            drawMathSafe(ctx, 'e^{r\\tau_1} \\cdot e^{r\\tau_2} = e^{r(\\tau_1+\\tau_2)}', pL + 16 + eqShiftX, pT + 22, {
              size: 13,
              color: C.ivory,
              align: 'left',
              baseline: 'middle',
              weight: 'bold'
            });
            ctx.restore();
          }
        }

        // ---------------------------------------------------------------------
        // Right Comparison Ledger (borderless, 0-4 char micro-tags + drawMath)
        // ---------------------------------------------------------------------
        var rows = [
          { tag: '\\text{年复利}', val: '1.040000', sub: 'n=1',   start: 0.02, col: C.muted },
          { tag: '\\text{季复利}', val: '1.040604', sub: 'n=4',   start: 0.16, col: C.put },
          { tag: '\\text{十六分}', val: '1.040759', sub: 'n=16',  start: 0.28, col: C.fut },
          { tag: '\\text{日复利}', val: '1.040807', sub: 'n=252', start: 0.42, col: C.text },
          { tag: '\\text{连续复利}', val: '1.040811', sub: 'e^{0.04}', start: 0.52, col: C.spot }
        ];

        for (var ri = 0; ri < rows.length; ri++) {
          var row = rows[ri];
          var rp = easeOutCubic(seg(p, row.start, row.start + 0.05));
          if (rp <= 0.01) continue;
          var ry = pT + 22 + ri * 46;
          var rxShift = (1 - rp) * 14;
          var cardX = 562 + rxShift;

          ctx.save();
          ctx.globalAlpha = rp;
          ctx.fillStyle = row.col;
          ctx.beginPath();
          ctx.arc(cardX + 3, ry - 2, 2.8, 0, Math.PI * 2);
          ctx.fill();

          drawMathSafe(ctx, row.tag, cardX + 11, ry - 2, {
            size: 10.5,
            color: row.col,
            align: 'left',
            baseline: 'middle'
          });
          drawMathSafe(ctx, row.sub, cardX + 11, ry + 13, {
            size: 9.5,
            color: C.dim,
            align: 'left',
            baseline: 'middle'
          });
          drawMathSafe(ctx, row.val, cardX + 140, ry + 5, {
            size: 11.5,
            color: row.col,
            align: 'right',
            baseline: 'middle',
            weight: 'bold'
          });
          ctx.strokeStyle = ri === 4 ? 'rgba(247,183,49,0.35)' : 'rgba(148,163,184,0.14)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cardX, ry + 23);
          ctx.lineTo(cardX + 140, ry + 23);
          ctx.stroke();
          ctx.restore();
        }

        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
