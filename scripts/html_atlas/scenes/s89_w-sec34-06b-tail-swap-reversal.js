/**
 * Scene 89 (#w-sec34-06b-tail-swap-reversal): 尾部轮替逆转与坡度平缓刹车
 * Section 3.4.6b — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): x = 0 处的初始对比
 *   - 情景 A（同跌暴跌：现货 -8.0%、期货 -5.76%、认沽 +4.32%）损失 8.00%（位于最差 15 名内）。
 *   - 情景 B（基差逆风：现货 -3.0%、期货 +3.00%、认沽 -1.50%）仅损失 3.00%（在最差 15 名之外）。
 *
 * Act 2 (p = 0.34..0.68): 对冲比例 λ 从 0 增至 1，x = λ(-0.50, +0.35)^T
 *   - 情景 A 损失从 8.00% 降至 3.608%（8.0 - 2.88 - 1.512 = 3.608%）。
 *   - 情景 B 损失从 3.00% 升至 5.025%（3.0 + 1.50 + 0.525 = 5.025%）。
 *
 * Act 3 (p = 0.68..1.01): 交叉点与坡度刹车
 *   - 展示情景 B 反超情景 A 进入前 15 名尾部的交叉点，将 ||g(x)||_2 拉低至 0.05，
 *     使对冲仓位平滑刹停。
 *
 * Registers: window.SCENE_STUDIO['w-sec34-06b-tail-swap-reversal']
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
    violet: '#a78bfa',
    violetBright: '#ddd6fe',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#64748b',
    slate: '#94a3b8',
    axis: 'rgba(148,163,184,0.44)',
    grid: 'rgba(148,163,184,0.075)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '零仓位 $x = \\mathbf{0}$ 时：情景 A（现货 $-8.0\\%$、期货 $-5.76\\%$、认沽 $+4.32\\%$）损失 $8.00\\%$，位居最差 $15$ 名内；情景 B（现货 $-3.0\\%$、期货 $+3.00\\%$、认沽 $-1.50\\%$）仅损失 $3.00\\%$，在尾部之外。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '随对冲比例 $\\lambda$ 从 $0$ 增至 $1$（$x = \\lambda(-0.50, +0.35)^\\top$）：情景 A 损失降至 $8.0 - 2.88 - 1.512 = 3.608\\%$；情景 B 损失却升至 $3.0 + 1.50 + 0.525 = 5.025\\%$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '两条损失线交叉后，情景 B 反超情景 A 进入最差 $15$ 名尾部；多空相抵把梯度模长 $\\|g(x)\\|_2$ 拉低至 $0.05$，让对冲仓位平滑刹停。'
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
    var g = ctx.createRadialGradient(0, 0, rx * 0.14, 0, 0, rx);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.84 * a).toFixed(3) + ')');
    g.addColorStop(0.65, 'rgba(6,9,16,' + (0.48 * a).toFixed(3) + ')');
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

  function drawPill(ctx, cx, cy, w, h, borderColor) {
    var x = cx - w * 0.5;
    var y = cy - h * 0.5;
    var r = h * 0.5;
    ctx.save();
    ctx.fillStyle = 'rgba(8,13,24,0.96)';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-sec34-06b-tail-swap-reversal'] = function (el) {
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

        // Lambda animation: 0 in Act 1, sweeps 0 -> 1 in Act 2, holds 1 in Act 3
        var lam = easeInOutCubic(seg(p, 0.35, 0.66));
        var lossA = 8.00 - 4.392 * lam; // 8.000% -> 3.608%
        var lossB = 3.00 + 2.025 * lam; // 3.000% -> 5.025%
        var gNorm = lerp(0.072, 0.050, lam);

        // Crossing point: 8.00 - 4.392*lam = 3.00 + 2.025*lam => lam* = 5.00 / 6.417 ≈ 0.7792
        var lamCross = 5.00 / 6.417;
        var lossCross = 8.00 - 4.392 * lamCross; // ~4.578%

        // -------------------------------------------------------------------
        // LEFT PANEL: Trajectory Plot Loss(%) vs λ ∈ [0, 1]
        // Region: x in [76, 412], y in [78, 336]
        // -------------------------------------------------------------------
        var px0 = 76;
        var px1 = 412;
        var pyBase = 336;
        var pyTop = 78;
        var maxLoss = 9.2;

        function toPlot(lVal, pctVal) {
          return {
            x: lerp(px0, px1, clamp01(lVal)),
            y: lerp(pyBase, pyTop, clamp01(pctVal / maxLoss))
          };
        }

        // Subtle grid
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var gp = 2; gp <= 8; gp += 2) {
          var gy = toPlot(0, gp).y;
          ctx.beginPath();
          ctx.moveTo(px0, gy);
          ctx.lineTo(px1, gy);
          ctx.stroke();
        }

        // Axes
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px0, pyTop - 10);
        ctx.lineTo(px0, pyBase);
        ctx.lineTo(px1 + 12, pyBase);
        ctx.stroke();

        drawMath(ctx, '损失', px0 - 8, pyTop - 12, {
          size: 11.5, color: C.slate, align: 'right', baseline: 'middle'
        });
        drawMath(ctx, '$\\lambda = 0$', px0, pyBase + 18, {
          size: 11.5, color: C.slate, align: 'center', baseline: 'middle'
        });
        drawMath(ctx, '$\\lambda = 1$', px1, pyBase + 18, {
          size: 11.5, color: C.slate, align: 'center', baseline: 'middle'
        });

        // Worst-15 entry threshold line (~4.45%)
        var yTailCut = toPlot(0, 4.45).y;
        ctx.strokeStyle = 'rgba(247,183,49,0.45)';
        ctx.lineWidth = 1.4;
        setDashSafe(ctx, [5, 4]);
        ctx.beginPath();
        ctx.moveTo(px0, yTailCut);
        ctx.lineTo(px1, yTailCut);
        ctx.stroke();
        setDashSafe(ctx, []);
        drawPill(ctx, 146, yTailCut - 15, 108, 20, 'rgba(247,183,49,0.55)');
        drawMath(ctx, '最差 $15$ 名门槛', 146, yTailCut - 15, {
          size: 11, color: C.goldBright, align: 'center', baseline: 'middle'
        });

        // Curves from 0 to lam
        var pAppear = easeOutCubic(seg(p, 0.02, 0.10));
        var ptA0 = toPlot(0, 8.00);
        var ptACur = toPlot(lam, lossA);
        var ptB0 = toPlot(0, 3.00);
        var ptBCur = toPlot(lam, lossB);

        if (pAppear > 0.01) {
          // Scenario A line (crimson)
          ctx.strokeStyle = C.crimson;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(ptA0.x, ptA0.y);
          ctx.lineTo(ptACur.x, ptACur.y);
          ctx.stroke();

          // Scenario B line (violet)
          ctx.strokeStyle = C.violet;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(ptB0.x, ptB0.y);
          ctx.lineTo(ptBCur.x, ptBCur.y);
          ctx.stroke();

          // Endpoints
          drawGlowDot(ctx, ptACur.x, ptACur.y, 4.8, C.crimsonBright, 0.7);
          drawGlowDot(ctx, ptBCur.x, ptBCur.y, 4.8, C.violetBright, 0.7);

          var aAbove = ptACur.y <= ptBCur.y;
          var lblAx = Math.max(px0 + 44, Math.min(404, ptACur.x + 8));
          var lblBx = Math.max(px0 + 44, Math.min(404, ptBCur.x + 8));
          var lblAy = aAbove ? ptACur.y - 18 : ptACur.y + 18;
          var lblBy = aAbove ? ptBCur.y + 18 : ptBCur.y - 18;
          if (Math.abs(lblAy - lblBy) < 26) {
            var midLblY = (lblAy + lblBy) * 0.5;
            lblAy = aAbove ? midLblY - 13 : midLblY + 13;
            lblBy = aAbove ? midLblY + 13 : midLblY - 13;
          }

          ctx.save();
          ctx.globalAlpha = pAppear;
          drawPill(ctx, lblAx, lblAy, 86, 22, C.crimsonBright);
          drawMath(ctx, 'A: $' + lossA.toFixed(3) + '\\%$', lblAx, lblAy, {
            size: 11.8, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, lblBx, lblBy, 86, 22, C.violetBright);
          drawMath(ctx, 'B: $' + lossB.toFixed(3) + '\\%$', lblBx, lblBy, {
            size: 11.8, color: C.violetBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Crossing point highlight in Act 3
        if (lam >= lamCross) {
          var pCross = easeOutCubic(seg(p, 0.68, 0.76));
          var ptX = toPlot(lamCross, lossCross);
          ctx.save();
          ctx.globalAlpha = pCross;
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(ptX.x, ptX.y, 10 + 4 * Math.sin((p - 0.68) * Math.PI * 8), 0, Math.PI * 2);
          ctx.stroke();
          drawGlowDot(ctx, ptX.x, ptX.y, 4.6, C.goldBright, 0.8);
          drawDarkHalo(ctx, ptX.x - 16, ptX.y - 24, 58, 14, pCross);
          drawMath(ctx, '交叉反超点', ptX.x - 16, ptX.y - 24, {
            size: 12, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // -------------------------------------------------------------------
        // RIGHT TOP: Live Loss Bars for Scenario A & B
        // Region: x in [456, 736], y in [58, 236]
        // -------------------------------------------------------------------
        var rBaseY = 222;
        var rMaxH = 132;
        var barW = 72;
        var bxA = 492;
        var bxB = 616;

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(456, rBaseY);
        ctx.lineTo(736, rBaseY);
        ctx.stroke();

        var hA = (lossA / maxLoss) * rMaxH * pAppear;
        var hB = (lossB / maxLoss) * rMaxH * pAppear;

        ctx.fillStyle = 'rgba(251,113,133,0.52)';
        ctx.fillRect(bxA, rBaseY - hA, barW, hA);
        ctx.strokeStyle = C.crimsonBright;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bxA, rBaseY - hA, barW, hA);

        ctx.fillStyle = 'rgba(167,139,250,0.52)';
        ctx.fillRect(bxB, rBaseY - hB, barW, hB);
        ctx.strokeStyle = C.violetBright;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bxB, rBaseY - hB, barW, hB);

        drawMath(ctx, '$' + lossA.toFixed(2) + '\\%$', bxA + barW * 0.5, rBaseY - hA - 13, {
          size: 12.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
        });
        drawMath(ctx, '$' + lossB.toFixed(2) + '\\%$', bxB + barW * 0.5, rBaseY - hB - 13, {
          size: 12.5, color: C.violetBright, align: 'center', baseline: 'middle'
        });
        drawMath(ctx, '情景 A（同跌）', bxA + barW * 0.5, rBaseY + 16, {
          size: 11.5, color: C.text, align: 'center', baseline: 'middle'
        });
        drawMath(ctx, '情景 B（逆风）', bxB + barW * 0.5, rBaseY + 16, {
          size: 11.5, color: C.text, align: 'center', baseline: 'middle'
        });

        // -------------------------------------------------------------------
        // RIGHT BOTTOM: Slope Meter ||g(x)||_2 dropping to 0.05
        // Region: x in [456, 736], y in [268, 350]
        // -------------------------------------------------------------------
        var gLeft = 462;
        var gRight = 730;
        var gW = gRight - gLeft;
        var gTop = 294;
        var gH = 22;
        var maxG = 0.085;

        drawMath(ctx, '梯度模长 $\\|g(x)\\|_2$', gLeft, 274, {
          size: 12.8, color: C.ivory, align: 'left', baseline: 'middle'
        });
        var gCol = gNorm <= 0.0505 ? C.emeraldBright : C.orangeBright;
        drawMath(ctx, '$' + gNorm.toFixed(3) + '$', gRight, 274, {
          size: 13.5, color: gCol, align: 'right', baseline: 'middle'
        });

        ctx.fillStyle = 'rgba(148,163,184,0.10)';
        ctx.fillRect(gLeft, gTop, gW, gH);
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.lineWidth = 1;
        ctx.strokeRect(gLeft, gTop, gW, gH);

        var curW = (gNorm / maxG) * gW;
        ctx.fillStyle = gNorm <= 0.0505 ? C.emerald : C.orange;
        ctx.fillRect(gLeft, gTop + 2, curW, gH - 4);

        var xRho = gLeft + (0.050 / maxG) * gW;
        ctx.strokeStyle = C.goldBright;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(xRho, gTop - 6);
        ctx.lineTo(xRho, gTop + gH + 6);
        ctx.stroke();

        drawMath(ctx, '$\\rho = 0.050$', xRho, gTop + gH + 16, {
          size: 11.5, color: C.goldBright, align: 'center', baseline: 'middle'
        });

        // Final opaque status pill drawn AFTER all curves
        var pFinal = easeOutCubic(seg(p, 0.76, 0.85));
        if (pFinal > 0.01) {
          ctx.save();
          ctx.globalAlpha = pFinal;
          drawPill(ctx, 596, 386, 256, 30, C.emeraldBright);
          drawMath(ctx, '$\\|g(x)\\|_2 \\to 0.050$：平滑刹停', 596, 386, {
            size: 12.6, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
