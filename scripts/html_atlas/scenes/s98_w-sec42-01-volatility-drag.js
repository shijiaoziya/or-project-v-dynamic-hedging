/**
 * Scene 98 (#w-sec42-01-volatility-drag): 波动率拖累与回撤修复悬崖
 * Section 4.2.1 — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 算术均值 0% vs 几何复利 -25%
 *   - 净值从 1.00 出发，先 +50% 升至 1.50，再 -50% 跌至 0.75。
 *   - 算术和 +50% + (-50%) = 0%，但几何净值永久损失 -25%。
 *
 * Act 2 (p = 0.34..0.68): 二阶波动率拖累曲线 g ≈ μ - 0.5 σ²
 *   - 固定算术收益 μ = 10%，对比 σ = 15%（g = 8.875%）与 σ = 30%（g = 5.500%）。
 *   - 波动率翻倍，拖累项 0.5 σ² 放大四倍（1.125% -> 4.500%）。
 *
 * Act 3 (p = 0.68..1.01): 回撤修复悬崖 r = d / (1 - d)
 *   - 柱状对比 -10% -> +11.11%、-20% -> +25.00%、-30% -> +42.86%、-50% -> +100.00%。
 *
 * Registers: window.SCENE_STUDIO['w-sec42-01-volatility-drag']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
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
    axis: 'rgba(148,163,184,0.44)',
    grid: 'rgba(148,163,184,0.075)',
    pillBg: 'rgba(8,13,24,0.96)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '先涨 $+50\\%$ 再跌 $-50\\%$，算术平均收益看似为 $0\\%$；但净值从 $1.00$ 升至 $1.50$ 后再腰斩，几何终值只剩 $0.75$，形成 $-25\\%$ 的永久复利损耗。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '由二阶泰勒展开 $g \\approx \\mu - \\frac{1}{2}\\sigma^{2}$：在相同算术收益 $\\mu = 10\\%$ 下，$\\sigma = 15\\%$ 时复合增速为 $8.875\\%$，而 $\\sigma = 30\\%$ 时降至 $5.500\\%$——波动率翻倍，拖累放大四倍。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '回撤与回本呈现非对称悬崖 $r = \\frac{d}{1-d}$：亏损 $10\\%$ 需涨 $+11.11\\%$，亏 $20\\%$ 需 $+25.00\\%$，亏 $30\\%$ 需 $+42.86\\%$，而亏 $50\\%$ 则必须翻倍 $+100.00\\%$ 才能回本。'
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

  function drawDarkHalo(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(1, rx));
    var a = alpha !== undefined ? alpha : 1;
    var g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.82 * a).toFixed(3) + ')');
    g.addColorStop(0.65, 'rgba(6,9,16,' + (0.45 * a).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var ha = haloAlpha !== undefined ? haloAlpha : 0.45;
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
    var hl = Math.min(headLen || 9, len * 0.48);
    var hw = hl * 0.46;
    var sx = x2 - ux * (hl * 0.72);
    var sy = y2 - uy * (hl * 0.72);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 2.0;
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

  function drawPill(ctx, cx, cy, w, h, borderColor, drawMathFn, text, textOpts) {
    var x = cx - w * 0.5;
    var y = cy - h * 0.5;
    var r = Math.min(10, h * 0.5);
    ctx.save();
    ctx.fillStyle = C.pillBg;
    ctx.strokeStyle = borderColor || 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1.4;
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
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (drawMathFn && text) {
      drawMathFn(ctx, text, cx, cy, textOpts || { size: 13, color: C.ivory, align: 'center', baseline: 'middle' });
    }
  }

  root.SCENE_STUDIO['w-sec42-01-volatility-drag'] = function (el) {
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

        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // ===================================================================
        // ACT 1 (p = 0.00..0.34): +50% then -50% -> 1.00 -> 1.50 -> 0.75
        // ===================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.05));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.30, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var x0 = 130, x1 = 365, x2 = 600;
          var yBottom = 355;
          var yTop = 88;
          // Map NAV in [0.50, 1.65] -> [yBottom, yTop]
          function navY(v) {
            return yBottom - ((v - 0.50) / (1.65 - 0.50)) * (yBottom - yTop);
          }

          var yNav050 = navY(0.50);
          var yNav075 = navY(0.75);
          var yNav100 = navY(1.00);
          var yNav150 = navY(1.50);

          // Horizontal grid lines
          var gridVals = [0.50, 0.75, 1.00, 1.25, 1.50];
          for (var gi = 0; gi < gridVals.length; gi++) {
            var gy = navY(gridVals[gi]);
            ctx.strokeStyle = gridVals[gi] === 1.00 ? 'rgba(247,183,49,0.38)' : C.grid;
            ctx.lineWidth = gridVals[gi] === 1.00 ? 1.4 : 1;
            if (gridVals[gi] === 1.00) setDashSafe(ctx, [6, 4]);
            ctx.beginPath();
            ctx.moveTo(95, gy);
            ctx.lineTo(665, gy);
            ctx.stroke();
            setDashSafe(ctx, []);

            ctx.fillStyle = gridVals[gi] === 1.00 ? C.goldBright : C.muted;
            ctx.font = '12px monospace';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(gridVals[gi].toFixed(2), 86, gy);
          }

          // Axes
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(95, yTop - 10);
          ctx.lineTo(95, yNav050);
          ctx.lineTo(665, yNav050);
          ctx.stroke();

          // Step ticks
          var stepLabels = [
            { x: x0, label: '初始 t=0' },
            { x: x1, label: '第 1 期 (+50%)' },
            { x: x2, label: '第 2 期 (-50%)' }
          ];
          ctx.fillStyle = C.slate;
          ctx.font = '12.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          for (var si1 = 0; si1 < stepLabels.length; si1++) {
            ctx.fillText(stepLabels[si1].label, stepLabels[si1].x, yNav050 + 12);
          }

          // Leg 1: 1.00 -> 1.50
          var leg1P = easeOutCubic(seg(p, 0.04, 0.13));
          var lx1 = lerp(x0, x1, leg1P);
          var ly1 = lerp(yNav100, yNav150, leg1P);

          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(x0, yNav100);
          ctx.lineTo(lx1, ly1);
          ctx.stroke();

          // Leg 2: 1.50 -> 0.75
          var leg2P = easeOutCubic(seg(p, 0.14, 0.23));
          if (leg2P > 0.005) {
            var lx2 = lerp(x1, x2, leg2P);
            var ly2 = lerp(yNav150, yNav075, leg2P);
            ctx.strokeStyle = C.crimson;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(x1, yNav150);
            ctx.lineTo(lx2, ly2);
            ctx.stroke();
          }

          // Permanent loss gap at x2
          var gapP = easeOutCubic(seg(p, 0.23, 0.29));
          if (gapP > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * gapP;
            ctx.fillStyle = 'rgba(251,113,133,0.12)';
            ctx.fillRect(x2 - 14, yNav100, 28, yNav075 - yNav100);
            drawArrow(ctx, x2 + 26, yNav100 + 2, x2 + 26, yNav075 - 2, C.crimsonBright, 2.0, 7, null);
            drawArrow(ctx, x2 + 26, yNav075 - 2, x2 + 26, yNav100 + 2, C.crimsonBright, 2.0, 7, null);
            ctx.restore();
          }

          // Dots on top of curves
          drawGlowDot(ctx, x0, yNav100, 4.5, C.goldBright, 0.5);
          if (leg1P > 0.98) drawGlowDot(ctx, x1, yNav150, 5.0, C.emeraldBright, 0.6);
          if (leg2P > 0.98) drawGlowDot(ctx, x2, yNav075, 5.0, C.crimsonBright, 0.65);

          // Opaque badges AFTER curves
          if (leg1P > 0.5) {
            drawPill(ctx, 225, 108, 152, 28, C.emerald, drawMath, '$1.00 \\times 1.50 = 1.50$', {
              size: 13, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
          }
          if (leg2P > 0.5) {
            drawPill(ctx, 548, 136, 158, 28, C.crimson, drawMath, '$1.50 \\times 0.50 = 0.75$', {
              size: 13, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
          }
          if (gapP > 0.1) {
            ctx.save();
            ctx.globalAlpha = act1A * gapP;
            drawPill(ctx, 646, 270, 168, 30, C.crimsonBright, drawMath, '永久净值损耗：$-25\\%$', {
              size: 13, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawPill(ctx, 390, 48, 390, 30, C.gold, drawMath, '算术和 $+50\\% - 50\\% = 0\\%$ ｜ 几何复利 $0.75$（$-25\\%$）', {
              size: 13, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.34..0.68): g ≈ μ - 0.5 σ² at μ = 10% (15% vs 30%)
        // ===================================================================
        var act2In = easeOutCubic(seg(p, 0.335, 0.385));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var axL = 108, axR = 690, axB = 365, axT = 72;
          function sigX(sig) {
            return axL + (sig / 0.42) * (axR - axL);
          }
          function gY(gVal) {
            return axB - (gVal / 0.12) * (axB - axT);
          }

          // Grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var gTick = 0.02; gTick <= 0.12; gTick += 0.02) {
            var ygt = gY(gTick);
            ctx.beginPath();
            ctx.moveTo(axL, ygt);
            ctx.lineTo(axR, ygt);
            ctx.stroke();
            ctx.fillStyle = C.muted;
            ctx.font = '11.5px monospace';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText((gTick * 100).toFixed(0) + '%', axL - 8, ygt);
          }

          var sigTicks = [0, 0.10, 0.15, 0.20, 0.30, 0.40];
          for (var stIdx = 0; stIdx < sigTicks.length; stIdx++) {
            var sVal = sigTicks[stIdx];
            var xs = sigX(sVal);
            ctx.strokeStyle = C.grid;
            ctx.beginPath();
            ctx.moveTo(xs, axT);
            ctx.lineTo(xs, axB);
            ctx.stroke();
            ctx.fillStyle = (sVal === 0.15 || sVal === 0.30) ? C.ivory : C.muted;
            ctx.font = '11.5px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText((sVal * 100).toFixed(0) + '%', xs, axB + 10);
          }

          // Axes
          drawArrow(ctx, axL, axB, axR + 14, axB, C.axis, 1.5, 7, null);
          drawArrow(ctx, axL, axB, axL, axT - 10, C.axis, 1.5, 7, null);

          drawDarkHalo(ctx, axR + 18, axB + 22, 46, 14, act2A);
          drawMath(ctx, '波动率 $\\sigma$', axR + 18, axB + 22, { size: 12.5, color: C.slate, align: 'center', baseline: 'middle' });
          drawDarkHalo(ctx, axL, axT - 24, 62, 14, act2A);
          drawMath(ctx, '几何增速 $g$', axL, axT - 24, { size: 12.5, color: C.slate, align: 'center', baseline: 'middle' });

          // Reference line μ = 10%
          var yMu = gY(0.10);
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [6, 4]);
          ctx.beginPath();
          ctx.moveTo(axL, yMu);
          ctx.lineTo(axR, yMu);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Parabola g = 0.10 - 0.5 σ²
          var curveP = easeOutCubic(seg(p, 0.36, 0.48));
          var maxSigDraw = 0.40 * curveP;
          var steps = 64;
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          for (var ci = 0; ci <= steps; ci++) {
            var sv = (ci / steps) * maxSigDraw;
            var gv = 0.10 - 0.5 * sv * sv;
            var px = sigX(sv);
            var py = gY(gv);
            if (ci === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // Comparison point 1: σ = 15%, g = 8.875%
          var p15 = easeOutCubic(seg(p, 0.46, 0.54));
          if (p15 > 0.01) {
            var x15 = sigX(0.15);
            var y15 = gY(0.08875);
            ctx.save();
            ctx.globalAlpha = act2A * p15;
            drawArrow(ctx, x15, yMu + 2, x15, y15 - 2, C.emeraldBright, 2.0, 6, null);
            drawGlowDot(ctx, x15, y15, 5.0, C.emeraldBright, 0.65);
            ctx.restore();
          }

          // Comparison point 2: σ = 30%, g = 5.500%
          var p30 = easeOutCubic(seg(p, 0.52, 0.60));
          if (p30 > 0.01) {
            var x30 = sigX(0.30);
            var y30 = gY(0.055);
            ctx.save();
            ctx.globalAlpha = act2A * p30;
            drawArrow(ctx, x30, yMu + 2, x30, y30 - 2, C.crimsonBright, 2.2, 7, null);
            drawGlowDot(ctx, x30, y30, 5.2, C.crimsonBright, 0.7);
            ctx.restore();
          }

          // Opaque pills AFTER curves
          drawPill(ctx, 350, 44, 248, 32, C.gold, drawMath, '$g \\approx \\mu - 0.5\\sigma^{2}$ （$\\mu = 10\\%$）', {
            size: 13.5, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          if (p15 > 0.25) {
            ctx.save();
            ctx.globalAlpha = act2A * p15;
            drawPill(ctx, 316, 206, 208, 30, C.emerald, drawMath, '$\\sigma = 15\\% \\rightarrow g = 8.875\\%$', {
              size: 12.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
          if (p30 > 0.25) {
            ctx.save();
            ctx.globalAlpha = act2A * p30;
            drawPill(ctx, 540, 286, 214, 30, C.crimson, drawMath, '$\\sigma = 30\\% \\rightarrow g = 5.500\\%$', {
              size: 12.8, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawPill(ctx, 558, 152, 204, 28, C.orange, drawMath, '拖累放大 $4\\times$（$1.125\\% \\rightarrow 4.500\\%$）', {
              size: 12.2, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.01): Recovery Cliff d/(1-d) Bars
        // ===================================================================
        var act3In = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          var barBaseY = 362;
          var barLeft = 110;
          var barMaxH = 240; // corresponds to +100.00%
          var cliffItems = [
            { dd: '-10%', rec: 11.11, recStr: '+11.11%', col: C.blue, colB: C.blueBright },
            { dd: '-20%', rec: 25.00, recStr: '+25.00%', col: C.gold, colB: C.goldBright },
            { dd: '-30%', rec: 42.86, recStr: '+42.86%', col: C.orange, colB: C.orangeBright },
            { dd: '-50%', rec: 100.00, recStr: '+100.00%', col: C.crimson, colB: C.crimsonBright }
          ];

          // Grid lines
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var pctTicks = [25, 50, 75, 100];
          for (var ptIdx = 0; ptIdx < pctTicks.length; ptIdx++) {
            var py3 = barBaseY - (pctTicks[ptIdx] / 100) * barMaxH;
            ctx.beginPath();
            ctx.moveTo(barLeft, py3);
            ctx.lineTo(680, py3);
            ctx.stroke();
            ctx.fillStyle = C.muted;
            ctx.font = '11.5px monospace';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText('+' + pctTicks[ptIdx] + '%', barLeft - 10, py3);
          }

          // Axes
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(barLeft, barBaseY - barMaxH - 18);
          ctx.lineTo(barLeft, barBaseY);
          ctx.lineTo(680, barBaseY);
          ctx.stroke();

          var barW = 76;
          var barCenters = [];
          var barTops = [];

          for (var bi = 0; bi < cliffItems.length; bi++) {
            var item = cliffItems[bi];
            var grow = easeOutCubic(seg(p, 0.71 + bi * 0.04, 0.79 + bi * 0.04));
            var bh = (item.rec / 100) * barMaxH * grow;
            var bx = 158 + bi * 134;
            var by = barBaseY - bh;
            barCenters.push(bx + barW * 0.5);
            barTops.push(by);

            var grad = ctx.createLinearGradient(0, by, 0, barBaseY);
            grad.addColorStop(0, item.col);
            grad.addColorStop(1, 'rgba(15,23,42,0.45)');
            ctx.fillStyle = grad;
            ctx.fillRect(bx, by, barW, bh);
            ctx.strokeStyle = item.colB;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(bx, by, barW, bh);

            ctx.fillStyle = C.text;
            ctx.font = '13px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText('回撤 ' + item.dd, bx + barW * 0.5, barBaseY + 12);
          }

          // Convex cliff curve connecting tops
          var curveCliffP = easeOutCubic(seg(p, 0.84, 0.92));
          if (curveCliffP > 0.05) {
            ctx.save();
            ctx.globalAlpha = act3In * curveCliffP;
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.0;
            setDashSafe(ctx, [5, 4]);
            ctx.beginPath();
            for (var ci3 = 0; ci3 < barCenters.length; ci3++) {
              if (ci3 === 0) ctx.moveTo(barCenters[ci3], barTops[ci3]);
              else ctx.lineTo(barCenters[ci3], barTops[ci3]);
            }
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          }

          // Opaque pills AFTER bars
          var pillOffsets = [37, 40, 71, 22];
          for (var bi2 = 0; bi2 < cliffItems.length; bi2++) {
            var lblP = easeOutCubic(seg(p, 0.77 + bi2 * 0.04, 0.83 + bi2 * 0.04));
            if (lblP > 0.05) {
              ctx.save();
              ctx.globalAlpha = act3In * lblP;
              drawPill(ctx, barCenters[bi2], barTops[bi2] - pillOffsets[bi2], 90, 24, cliffItems[bi2].colB, drawMath, '$' + cliffItems[bi2].recStr + '$', {
                size: 12.8, color: cliffItems[bi2].colB, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }
          }

          drawPill(ctx, 275, 56, 260, 32, C.gold, drawMath, '回本所需涨幅：$r = d / (1 - d)$', {
            size: 14, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
