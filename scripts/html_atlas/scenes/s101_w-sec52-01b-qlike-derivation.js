/**
 * Scene 101 (#w-sec52-01b-qlike-derivation): QLIKE 推导与 4.3 倍非对称悬崖
 * Section 5.2.1b — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): f(r) = r - ln(r) - 1, f'(r) = 1 - 1/r = 0 at r* = 1, f''(r) = 1/r^2 > 0
 * Act 2 (p = 0.34..0.68): +50% overestimate (r = 0.6667, loss 0.0721) vs -50% underestimate (r = 2.00, loss 0.3069, 4.3x)
 * Act 3 (p = 0.68..1.01): Crisis miss -75% (r = 4.00, loss 1.6137, 22.4x)
 *
 * Registers: window.SCENE_STUDIO['w-sec52-01b-qlike-derivation']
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
    axis: 'rgba(148,163,184,0.48)',
    grid: 'rgba(148,163,184,0.08)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '令方差比 $r = \\sigma^{2}/\\hat{\\sigma}^{2} > 0$，QLIKE 损失函数 $f(r) = r - \\ln r - 1$ 满足 $f\'(r) = 1 - 1/r = 0$ 于唯一全局极小点 $r^{*} = 1$，且二阶导 $f\'\'(r) = 1/r^{2} > 0$ 严格凸。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '高估方差 $+50\\%$（$r = 0.6667$）仅产生 $0.0721$ 损失；而同样幅度低估方差 $-50\\%$（$r = 2.00$）损失跃升至 $0.3069$，惩罚陡增 $4.3\\times$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '若在危机期低估方差 $-75\\%$（$r = 4.00$），损失骤升至 $1.6137$（$+50\\%$ 误差的 $22.4\\times$），这正是 QLIKE 严厉守卫尾部对冲的数理根源。'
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

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
  }

  function drawPill(ctx, x, y, w, h, fill, stroke, radius) {
    var r = radius || 6;
    ctx.save();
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
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var ha = haloAlpha !== undefined ? haloAlpha : 0.48;
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.5);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha = ha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 8, len * 0.45);
    var hw = hl * 0.45;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.7, y2 - uy * hl * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function qlike(r) {
    return r - Math.log(r) - 1;
  }

  root.SCENE_STUDIO['w-sec52-01b-qlike-derivation'] = function (el) {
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

        // Subtle radial background glow
        var bgGrad = ctx.createRadialGradient(340, 230, 30, 340, 230, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.22)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Left plot region (transitions from wide in Act 1 to left-split in Act 2-3)
        var splitT = easeOutCubic(seg(p, 0.32, 0.40));
        var plotX0 = lerp(88, 64, splitT);
        var plotX1 = lerp(700, 456, splitT);
        var plotY0 = 54;
        var plotY1 = 374;

        var rMin = 0.22;
        var rMax = 4.35;
        var fMax = 1.85;

        function toX(r) {
          return plotX0 + ((r - rMin) / (rMax - rMin)) * (plotX1 - plotX0);
        }
        function toY(fv) {
          return plotY1 - (fv / fMax) * (plotY1 - plotY0);
        }

        // Grid lines
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        var yTicks = [0.5, 1.0, 1.5];
        for (var yi = 0; yi < yTicks.length; yi++) {
          var gy = toY(yTicks[yi]);
          ctx.beginPath();
          ctx.moveTo(plotX0, gy);
          ctx.lineTo(plotX1, gy);
          ctx.stroke();
        }
        var xTicks = [1, 2, 3, 4];
        for (var xi = 0; xi < xTicks.length; xi++) {
          var gx = toX(xTicks[xi]);
          ctx.beginPath();
          ctx.moveTo(gx, plotY0);
          ctx.lineTo(gx, plotY1);
          ctx.stroke();
        }

        // Axes
        drawArrow(ctx, plotX0 - 10, plotY1, plotX1 + 14, plotY1, C.axis, 1.5, 7);
        drawArrow(ctx, plotX0, plotY1 + 10, plotX0, plotY0 - 14, C.axis, 1.5, 7);

        // Axis ticks
        for (var xti = 0; xti < xTicks.length; xti++) {
          var tx = toX(xTicks[xti]);
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(tx, plotY1 - 3);
          ctx.lineTo(tx, plotY1 + 4);
          ctx.stroke();
          drawMath(ctx, '$' + xTicks[xti] + '$', tx, plotY1 + 17, {
            size: 11.5, color: C.slate, align: 'center', baseline: 'middle'
          });
        }
        for (var yti = 0; yti < yTicks.length; yti++) {
          var ty = toY(yTicks[yti]);
          drawMath(ctx, '$' + yTicks[yti].toFixed(1) + '$', plotX0 - 22, ty, {
            size: 11, color: C.slate, align: 'center', baseline: 'middle'
          });
        }
        drawMath(ctx, '$r = \\sigma^{2}/\\hat{\\sigma}^{2}$', plotX1 - 36, plotY1 + 32, {
          size: 12, color: C.text, align: 'center', baseline: 'middle'
        });
        drawMath(ctx, '$f(r)$', plotX0 - 24, plotY0 - 12, {
          size: 12.5, color: C.text, align: 'center', baseline: 'middle'
        });

        // Trace QLIKE curve f(r) = r - ln(r) - 1
        var curveDraw = easeOutCubic(seg(p, 0.02, 0.16));
        var nSteps = 160;
        var maxStep = Math.floor(nSteps * curveDraw);

        if (maxStep >= 2) {
          ctx.save();
          // Glow pass
          ctx.strokeStyle = 'rgba(96,165,250,0.28)';
          ctx.lineWidth = 6.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (var i = 0; i <= maxStep; i++) {
            var rVal = rMin + (i / nSteps) * (rMax - rMin);
            var px = toX(rVal);
            var py = toY(qlike(rVal));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // Crisp core curve
          var cGrad = ctx.createLinearGradient(plotX0, 0, plotX1, 0);
          cGrad.addColorStop(0.0, C.blueBright);
          cGrad.addColorStop(0.22, C.emeraldBright);
          cGrad.addColorStop(0.50, C.orangeBright);
          cGrad.addColorStop(1.0, C.crimsonBright);
          ctx.strokeStyle = cGrad;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (var j = 0; j <= maxStep; j++) {
            var rVal2 = rMin + (j / nSteps) * (rMax - rMin);
            var px2 = toX(rVal2);
            var py2 = toY(qlike(rVal2));
            if (j === 0) ctx.moveTo(px2, py2);
            else ctx.lineTo(px2, py2);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Act 1: Minimum r* = 1 marker & tangent
        var minA = easeOutCubic(seg(p, 0.10, 0.20));
        var xMinPt = toX(1.0);
        var yMinPt = toY(0.0);
        if (minA > 0.01) {
          ctx.save();
          ctx.globalAlpha = minA;
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 1.6;
          setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          ctx.moveTo(xMinPt - 36, yMinPt);
          ctx.lineTo(xMinPt + 36, yMinPt);
          ctx.stroke();
          setDashSafe(ctx, []);
          drawGlowDot(ctx, xMinPt, yMinPt, 4.8, C.emeraldBright, 0.7);
          ctx.restore();
        }

        // Act 2: +50% overestimate (r = 0.6667) vs -50% underestimate (r = 2.00)
        var act2A = easeOutCubic(seg(p, 0.35, 0.44));
        var rOver = 2.0 / 3.0;
        var fOver = qlike(rOver); // 0.0721
        var rUnder = 2.0;
        var fUnder = qlike(rUnder); // 0.3069

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;
          var xOver = toX(rOver);
          var yOver = toY(fOver);
          var xUnder = toX(rUnder);
          var yUnder = toY(fUnder);

          setDashSafe(ctx, [3, 3]);
          ctx.strokeStyle = 'rgba(96,165,250,0.65)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(xOver, plotY1);
          ctx.lineTo(xOver, yOver);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(251,146,60,0.75)';
          ctx.beginPath();
          ctx.moveTo(xUnder, plotY1);
          ctx.lineTo(xUnder, yUnder);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawGlowDot(ctx, xOver, yOver, 4.4, C.blueBright, 0.65);
          drawGlowDot(ctx, xUnder, yUnder, 4.8, C.orangeBright, 0.70);
          ctx.restore();
        }

        // Act 3: Crisis miss -75% (r = 4.00, f = 1.6137)
        var act3A = easeOutCubic(seg(p, 0.69, 0.78));
        var rCrisis = 4.0;
        var fCrisis = qlike(rCrisis); // 1.6137

        if (act3A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3A;
          var xCr = toX(rCrisis);
          var yCr = toY(fCrisis);

          setDashSafe(ctx, [4, 3]);
          ctx.strokeStyle = 'rgba(251,113,133,0.75)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(xCr, plotY1);
          ctx.lineTo(xCr, yCr);
          ctx.moveTo(plotX0, yCr);
          ctx.lineTo(xCr, yCr);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawGlowDot(ctx, xCr, yCr, 5.4, C.crimsonBright, 0.80);
          ctx.restore();
        }

        // Right Panel: Side-by-side loss comparison bars (Act 2 & Act 3)
        if (splitT > 0.05) {
          ctx.save();
          ctx.globalAlpha = splitT;
          var barBaseY = 342;
          var barMaxH = 232;
          var barScale = 1.75;
          var barW = 48;

          // Bar baseline
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(492, barBaseY);
          ctx.lineTo(736, barBaseY);
          ctx.stroke();

          var showCrisisBar = easeOutCubic(seg(p, 0.71, 0.82));
          var barX1 = lerp(532, 506, showCrisisBar);
          var barX2 = lerp(632, 586, showCrisisBar);
          var barX3 = 666;

          var grow1 = easeOutCubic(seg(p, 0.38, 0.48));
          var grow2 = easeOutCubic(seg(p, 0.44, 0.56));

          var h1 = Math.max(4, (fOver / barScale) * barMaxH * grow1);
          var h2 = Math.max(4, (fUnder / barScale) * barMaxH * grow2);

          // +50% bar
          ctx.fillStyle = 'rgba(96,165,250,0.45)';
          ctx.fillRect(barX1, barBaseY - h1, barW, h1);
          ctx.strokeStyle = C.blueBright;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(barX1, barBaseY - h1, barW, h1);

          // -50% bar
          var g2 = ctx.createLinearGradient(0, barBaseY - h2, 0, barBaseY);
          g2.addColorStop(0, C.orange);
          g2.addColorStop(1, 'rgba(251,146,60,0.30)');
          ctx.fillStyle = g2;
          ctx.fillRect(barX2, barBaseY - h2, barW, h2);
          ctx.strokeStyle = C.orangeBright;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(barX2, barBaseY - h2, barW, h2);

          if (showCrisisBar > 0.01) {
            var h3 = Math.max(4, (fCrisis / barScale) * barMaxH * showCrisisBar);
            var g3 = ctx.createLinearGradient(0, barBaseY - h3, 0, barBaseY);
            g3.addColorStop(0, C.crimson);
            g3.addColorStop(1, 'rgba(251,113,133,0.28)');
            ctx.fillStyle = g3;
            ctx.fillRect(barX3, barBaseY - h3, barW, h3);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.8;
            ctx.strokeRect(barX3, barBaseY - h3, barW, h3);
          }

          // Bar bottom labels
          drawMath(ctx, '$+50\\%$', barX1 + barW * 0.5, barBaseY + 18, {
            size: 11.5, color: C.blueBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$r=0.67$', barX1 + barW * 0.5, barBaseY + 34, {
            size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
          });

          drawMath(ctx, '$-50\\%$', barX2 + barW * 0.5, barBaseY + 18, {
            size: 11.5, color: C.orangeBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$r=2.00$', barX2 + barW * 0.5, barBaseY + 34, {
            size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
          });

          if (showCrisisBar > 0.15) {
            ctx.save();
            ctx.globalAlpha = splitT * showCrisisBar;
            drawMath(ctx, '$-75\\%$', barX3 + barW * 0.5, barBaseY + 18, {
              size: 11.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$r=4.00$', barX3 + barW * 0.5, barBaseY + 34, {
              size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Bar value labels (drawn above bars)
          if (grow1 > 0.4) {
            drawMath(ctx, '$0.0721$', barX1 + barW * 0.5, barBaseY - h1 - 14, {
              size: 11.5, color: C.blueBright, align: 'center', baseline: 'middle'
            });
          }
          if (grow2 > 0.4) {
            drawMath(ctx, '$0.3069$', barX2 + barW * 0.5, barBaseY - h2 - 14, {
              size: 11.5, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
          }
          if (showCrisisBar > 0.5) {
            var h3Cur = (fCrisis / barScale) * barMaxH * showCrisisBar;
            drawMath(ctx, '$1.6137$', barX3 + barW * 0.5, barBaseY - h3Cur - 14, {
              size: 12, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
          }

          ctx.restore();
        }

        // ===================================================================
        // ALL PILLS & BADGES DRAWN AFTER CURVES WITH OPAQUE DARK FILL
        // ===================================================================
        // Act 1 Formula & Convexity Pill
        var fPillA = easeOutCubic(seg(p, 0.05, 0.14)) * (1 - easeOutCubic(seg(p, 0.31, 0.36)));
        if (fPillA > 0.01) {
          ctx.save();
          ctx.globalAlpha = fPillA;
          drawPill(ctx, 186, 26, 272, 54, C.pillBg, 'rgba(96,165,250,0.45)', 7);
          drawMath(ctx, '$f(r) = r - \\ln r - 1$', 322, 43, {
            size: 14.5, color: C.ivory, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '$f\'(1) = 0, \\quad f\'\'(r) = 1/r^{2} > 0$', 322, 65, {
            size: 12.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Minimum r*=1 badge
        if (minA > 0.01) {
          ctx.save();
          ctx.globalAlpha = minA;
          var minBX = Math.max(28, xMinPt - 58);
          var minBY = 318;
          drawPill(ctx, minBX, minBY, 116, 28, C.pillBg, 'rgba(52,211,153,0.55)', 5);
          drawMath(ctx, '$r^{*} = 1, f = 0$', minBX + 58, minBY + 14, {
            size: 12, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Act 2 Left Curve Formula Pill + Right 4.3x Cliff Badge
        var a2Pill = easeOutCubic(seg(p, 0.37, 0.45));
        if (a2Pill > 0.01) {
          ctx.save();
          ctx.globalAlpha = a2Pill;
          drawPill(ctx, 110, 26, 250, 32, C.pillBg, 'rgba(96,165,250,0.45)', 6);
          drawMath(ctx, '$f(r) = r - \\ln r - 1$', 235, 42, {
            size: 13.5, color: C.ivory, align: 'center', baseline: 'middle'
          });

          var cliffA = easeOutCubic(seg(p, 0.50, 0.60)) * (1 - easeOutCubic(seg(p, 0.69, 0.74)));
          if (cliffA > 0.01) {
            ctx.save();
            ctx.globalAlpha = cliffA;
            drawPill(ctx, 514, 34, 198, 44, C.pillBg, 'rgba(251,146,60,0.68)', 7);
            drawMath(ctx, '低估 $-50\\%$ 惩罚达 $4.3\\times$', 613, 56, {
              size: 13.5, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
          ctx.restore();
        }

        // Act 3 Crisis 22.4x Badge
        var a3Pill = easeOutCubic(seg(p, 0.76, 0.85));
        if (a3Pill > 0.01) {
          ctx.save();
          ctx.globalAlpha = a3Pill;
          drawPill(ctx, 490, 26, 246, 48, C.pillBg, 'rgba(251,113,133,0.75)', 7);
          drawMath(ctx, '危机低估 $-75\\%$ 惩罚 $22.4\\times$', 613, 42, {
            size: 13.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
          });
          drawMath(ctx, '强力守卫左尾对冲精度', 613, 62, {
            size: 11.5, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
