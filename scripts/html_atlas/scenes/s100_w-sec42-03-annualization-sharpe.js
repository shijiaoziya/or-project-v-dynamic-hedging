/**
 * Scene 100 (#w-sec42-03-annualization-sharpe): 年化尺度 (252 vs √252) 与夏普/CVaR 解剖
 * Section 4.2.3 — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): 年化尺度分离：252 vs √252 ≈ 15.8745
 *   - 均值按交易日数线性叠加 (×252)，而独立日方差按 252 σ² 累加，标准差仅按 √252 ≈ 15.8745 缩放。
 *
 * Act 2 (p = 0.34..0.68): (σ_ann, return) 平面夏普斜率对比
 *   - 无对冲策略斜率 SR = 0.4124 vs 完整策略斜率 SR = 0.6137。
 *
 * Act 3 (p = 0.68..1.01): 排序日损尾部解剖
 *   - 突出最差 5% 尾部交易日：VaR_95 = -1.47%，CVaR_95 = -2.26%。
 *
 * Registers: window.SCENE_STUDIO['w-sec42-03-annualization-sharpe']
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
      text: '日均收益随交易日线性叠加（$\\times 252$）；而独立日方差按 $252\\sigma_{d}^{2}$ 累加，开方后年化波动率仅按 $\\sqrt{252} \\approx 15.8745$ 缩放。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '在 $(\\sigma_{\\mathrm{ann}}, R_{\\mathrm{ann}})$ 平面上，夏普比率即从原点出发的射线斜率：无对冲组合斜率为 $0.4124$，完整对冲策略抬升至 $0.6137$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '将日收益率从最差到最好排序：最差 $5\\%$ 门槛处为 $\\mathrm{VaR}_{95} = -1.47\\%$，而最差 $5\\%$ 尾部的条件均值则为 $\\mathrm{CVaR}_{95} = -2.26\\%$。'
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

  // Sorted daily returns (20 quantile bins, worst on left, #1..#4 = worst 5% tail)
  // Average of worst 4 (~5% tail) = -2.26%; cutoff at #4/#5 = -1.47%
  var SORTED_RETURNS = [
    -0.0295, -0.0242, -0.0205, -0.0162,
    -0.0132, -0.0108, -0.0086, -0.0065,
    -0.0048, -0.0032, -0.0018, -0.0005,
    0.0008, 0.0021, 0.0035, 0.0052,
    0.0071, 0.0094, 0.0122, 0.0158
  ];

  root.SCENE_STUDIO['w-sec42-03-annualization-sharpe'] = function (el) {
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
        // ACT 1 (p = 0.00..0.34): Annualization Scaling N=252 vs sqrt(252)
        // ===================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.05));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.30, 0.345));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var axL = 105, axR = 665, axB = 355, axT = 78;
          function nX(n) {
            return axL + (n / 252) * (axR - axL);
          }
          function scaleY(v) {
            return axB - (v / 260) * (axB - axT);
          }

          // Grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var yMarks = [50, 100, 150, 200, 252];
          for (var yi = 0; yi < yMarks.length; yi++) {
            var gy = scaleY(yMarks[yi]);
            ctx.beginPath();
            ctx.moveTo(axL, gy);
            ctx.lineTo(axR, gy);
            ctx.stroke();
            ctx.fillStyle = C.muted;
            ctx.font = '11.5px monospace';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(yMarks[yi] + '×', axL - 8, gy);
          }

          // Axes
          drawArrow(ctx, axL, axB, axR + 14, axB, C.axis, 1.5, 7, null);
          drawArrow(ctx, axL, axB, axL, axT - 10, C.axis, 1.5, 7, null);

          ctx.fillStyle = C.slate;
          ctx.font = '12px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText('0', axL, axB + 10);
          ctx.fillText('126 日', nX(126), axB + 10);
          ctx.fillText('252 交易日', nX(252), axB + 10);

          // Linear curve: N (for mean return)
          var drawP = easeOutCubic(seg(p, 0.05, 0.22));
          var nMax = 252 * drawP;
          var steps1 = 60;

          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          for (var c1 = 0; c1 <= steps1; c1++) {
            var nv = (c1 / steps1) * nMax;
            var px1 = nX(nv);
            var py1 = scaleY(nv);
            if (c1 === 0) ctx.moveTo(px1, py1);
            else ctx.lineTo(px1, py1);
          }
          ctx.stroke();

          // Sqrt curve: sqrt(N) (for std dev)
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          for (var c2 = 0; c2 <= steps1; c2++) {
            var nv2 = (c2 / steps1) * nMax;
            var px2 = nX(nv2);
            var py2 = scaleY(Math.sqrt(nv2));
            if (c2 === 0) ctx.moveTo(px2, py2);
            else ctx.lineTo(px2, py2);
          }
          ctx.stroke();

          var endN = nMax;
          drawGlowDot(ctx, nX(endN), scaleY(endN), 4.8, C.emeraldBright, 0.65);
          drawGlowDot(ctx, nX(endN), scaleY(Math.sqrt(endN)), 4.8, C.goldBright, 0.65);

          // Opaque pills AFTER curves
          var lblA = easeOutCubic(seg(p, 0.16, 0.26));
          if (lblA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * lblA;
            drawPill(ctx, 470, 95, 250, 30, C.emerald, drawMath, '年化均值：$R_{\\mathrm{ann}} = 252 \\cdot \\mu_{d}$', {
              size: 13, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawPill(ctx, 480, 290, 296, 32, C.gold, drawMath, '年化波动：$\\sigma_{\\mathrm{ann}} = \\sqrt{252}\\,\\sigma_{d} \\approx 15.8745\\,\\sigma_{d}$', {
              size: 12.6, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawPill(ctx, 240, 128, 224, 28, C.blueBright, drawMath, '独立方差相加：$\\mathrm{Var} = 252\\,\\sigma_{d}^{2}$', {
              size: 12.5, color: C.blueBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.34..0.68): Sharpe Slope Comparison (0.4124 vs 0.6137)
        // ===================================================================
        var act2In = easeOutCubic(seg(p, 0.335, 0.385));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.645, 0.685));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var ox2 = 120, oy2 = 358, axW = 550, axH = 280;
          // x: σ_ann in [0, 0.25], y: excess return in [0, 0.14]
          function sig2X(s) {
            return ox2 + (s / 0.25) * axW;
          }
          function ret2Y(r) {
            return oy2 - (r / 0.14) * axH;
          }

          // Grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var rTick = 0.04; rTick <= 0.12; rTick += 0.04) {
            var yr = ret2Y(rTick);
            ctx.beginPath();
            ctx.moveTo(ox2, yr);
            ctx.lineTo(ox2 + axW, yr);
            ctx.stroke();
            ctx.fillStyle = C.muted;
            ctx.font = '11.5px monospace';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText((rTick * 100).toFixed(0) + '%', ox2 - 10, yr);
          }
          for (var sTick = 0.05; sTick <= 0.20; sTick += 0.05) {
            var xs2 = sig2X(sTick);
            ctx.beginPath();
            ctx.moveTo(xs2, oy2);
            ctx.lineTo(xs2, oy2 - axH);
            ctx.stroke();
            ctx.fillStyle = C.muted;
            ctx.font = '11.5px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText((sTick * 100).toFixed(0) + '%', xs2, oy2 + 10);
          }

          // Axes
          drawArrow(ctx, ox2, oy2, ox2 + axW + 16, oy2, C.axis, 1.5, 7, null);
          drawArrow(ctx, ox2, oy2, ox2, oy2 - axH - 12, C.axis, 1.5, 7, null);

          drawDarkHalo(ctx, ox2 + axW + 14, oy2 + 24, 56, 14, act2A);
          drawMath(ctx, '年化波动 $\\sigma_{\\mathrm{ann}}$', ox2 + axW + 14, oy2 + 24, {
            size: 12.2, color: C.slate, align: 'center', baseline: 'middle'
          });
          drawDarkHalo(ctx, ox2 + 64, oy2 - axH - 22, 82, 14, act2A);
          drawMath(ctx, '超额收益 $R_{\\mathrm{ann}} - R_{f}$', ox2 + 64, oy2 - axH - 22, {
            size: 12.2, color: C.slate, align: 'center', baseline: 'middle'
          });

          // Unhedged ray: slope 0.4124, e.g. at σ=0.20 -> R=0.08248
          var pRay1 = easeOutCubic(seg(p, 0.37, 0.49));
          var uSig = 0.20, uRet = 0.20 * 0.4124;
          var uxEnd = lerp(ox2, sig2X(uSig), pRay1);
          var uyEnd = lerp(oy2, ret2Y(uRet), pRay1);
          ctx.strokeStyle = C.crimson;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.moveTo(ox2, oy2);
          ctx.lineTo(uxEnd, uyEnd);
          ctx.stroke();

          // Full strategy ray: slope 0.6137, e.g. at σ=0.165 -> R=0.10126
          var pRay2 = easeOutCubic(seg(p, 0.45, 0.57));
          var fSig = 0.165, fRet = 0.165 * 0.6137;
          var fxEnd = lerp(ox2, sig2X(fSig), pRay2);
          var fyEnd = lerp(oy2, ret2Y(fRet), pRay2);
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(ox2, oy2);
          ctx.lineTo(fxEnd, fyEnd);
          ctx.stroke();

          drawGlowDot(ctx, ox2, oy2, 4.0, C.ivory, 0.5);
          if (pRay1 > 0.95) drawGlowDot(ctx, sig2X(uSig), ret2Y(uRet), 5.0, C.crimsonBright, 0.65);
          if (pRay2 > 0.95) drawGlowDot(ctx, sig2X(fSig), ret2Y(fRet), 5.2, C.emeraldBright, 0.7);

          // Opaque pills AFTER rays
          var pLbl2 = easeOutCubic(seg(p, 0.52, 0.61));
          if (pLbl2 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * pLbl2;
            drawPill(ctx, 565, 250, 212, 30, C.crimson, drawMath, '无对冲：$\\mathrm{SR} = 0.4124$', {
              size: 13, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawPill(ctx, 455, 108, 224, 30, C.emerald, drawMath, '完整策略：$\\mathrm{SR} = 0.6137$', {
              size: 13, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.01): Sorted Daily Tail (VaR_95 = -1.47%, CVaR_95 = -2.26%)
        // ===================================================================
        var act3In = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3In > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3In;

          var chartL3 = 96, chartR3 = 710;
          var zeroY = 185;
          var yScale3 = 5200; // -0.03 -> +156 px down
          var barW3 = 22;
          var gap3 = 7.5;

          // Zero baseline
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(chartL3 - 10, zeroY);
          ctx.lineTo(chartR3, zeroY);
          ctx.stroke();

          ctx.fillStyle = C.slate;
          ctx.font = '11.5px monospace';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText('0%', chartL3 - 14, zeroY);
          ctx.fillText('-1.5%', chartL3 - 14, zeroY + 0.015 * yScale3);
          ctx.fillText('-3.0%', chartL3 - 14, zeroY + 0.030 * yScale3);

          // Draw 20 sorted bars
          for (var bi3 = 0; bi3 < SORTED_RETURNS.length; bi3++) {
            var grow3 = easeOutCubic(seg(p, 0.70 + bi3 * 0.004, 0.78 + bi3 * 0.004));
            var rv = SORTED_RETURNS[bi3];
            var bh3 = Math.abs(rv) * yScale3 * grow3;
            var bx3 = chartL3 + bi3 * (barW3 + gap3);
            var isTail = bi3 < 4; // worst 5% tail

            if (rv < 0) {
              if (isTail) {
                var tg = ctx.createLinearGradient(0, zeroY, 0, zeroY + bh3);
                tg.addColorStop(0, 'rgba(251,113,133,0.45)');
                tg.addColorStop(1, C.crimson);
                ctx.fillStyle = tg;
                ctx.fillRect(bx3, zeroY, barW3, bh3);
                ctx.strokeStyle = C.crimsonBright;
                ctx.lineWidth = 1.2;
                ctx.strokeRect(bx3, zeroY, barW3, bh3);
              } else {
                ctx.fillStyle = 'rgba(100,116,139,0.42)';
                ctx.fillRect(bx3, zeroY, barW3, bh3);
                ctx.strokeStyle = 'rgba(148,163,184,0.45)';
                ctx.lineWidth = 0.8;
                ctx.strokeRect(bx3, zeroY, barW3, bh3);
              }
            } else {
              ctx.fillStyle = 'rgba(52,211,153,0.45)';
              ctx.fillRect(bx3, zeroY - bh3, barW3, bh3);
              ctx.strokeStyle = C.emeraldBright;
              ctx.lineWidth = 0.8;
              ctx.strokeRect(bx3, zeroY - bh3, barW3, bh3);
            }
          }

          // VaR_95 vertical cutoff at #4/#5
          var cutoffX = chartL3 + 4 * (barW3 + gap3) - gap3 * 0.5;
          var varY = zeroY + 0.0147 * yScale3;
          var cvarY = zeroY + 0.0226 * yScale3;

          var pMarkers = easeOutCubic(seg(p, 0.80, 0.90));
          if (pMarkers > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3In * pMarkers;

            // VaR_95 cutoff line
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.0;
            setDashSafe(ctx, [6, 4]);
            ctx.beginPath();
            ctx.moveTo(cutoffX, 78);
            ctx.lineTo(cutoffX, 375);
            ctx.stroke();

            // VaR_95 horizontal reference
            ctx.beginPath();
            ctx.moveTo(chartL3 - 8, varY);
            ctx.lineTo(cutoffX + 20, varY);
            ctx.stroke();

            // CVaR_95 average line across worst 5%
            ctx.strokeStyle = C.orangeBright;
            ctx.lineWidth = 2.4;
            setDashSafe(ctx, []);
            ctx.beginPath();
            ctx.moveTo(chartL3 - 8, cvarY);
            ctx.lineTo(cutoffX, cvarY);
            ctx.stroke();

            ctx.restore();
          }

          // Opaque pills AFTER bars and lines
          var pPills3 = easeOutCubic(seg(p, 0.84, 0.93));
          if (pPills3 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3In * pPills3;

            drawPill(ctx, 160, 56, 176, 28, C.crimsonBright, drawMath, '最差 $5\\%$ 尾部交易日', {
              size: 13, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawPill(ctx, 345, 255, 198, 28, C.gold, drawMath, '$\\mathrm{VaR}_{95} = -1.47\\%$', {
              size: 13, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawPill(ctx, 345, 315, 212, 30, C.orangeBright, drawMath, '$\\mathrm{CVaR}_{95} = -2.26\\%$', {
              size: 13.5, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
            drawPill(ctx, 565, 340, 210, 28, C.slate, drawMath, '尾部均值比门槛深 $0.79\\%$', {
              size: 12.2, color: C.text, align: 'center', baseline: 'middle'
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
