/**
 * Scene 109 (#w-sec37-02b-two-scen-bl-calc): 双情景 Birge-Louveaux 解析算例
 * Section 3.7.2 — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Exact algebraic example from docs/study_guide.md §3.7.2:
 *   - s=1 Crash (50%): h_1=-10%, Sigma_1=-12% -> J_1(x) = 0.10 + 0.12x - 0.02x = 0.10 + 0.10x
 *   - s=2 Rebound (50%): h_2=+8%, Sigma_2=+10% -> J_2(x) = -0.08 - 0.10x - 0.02x = -0.08 - 0.12x
 *   - Mean scenario EV: h_bar=-1%, Sigma_bar=-1% -> x_{EV}* = 0 -> EEV = J(0) = 10.00%
 *   - Stochastic RP: min_{x in [-1,0]} max(0.10+0.10x, -0.08-0.12x) -> x_{RP}* = -9/11 ≈ -0.8182, RP = 0.20/11 ≈ 1.82%
 *   - Wait-and-See WS: s=1 uses x_1*=-1 (0.00%), s=2 uses x_2*=0 (-8.00%) -> WS = max(0%, -8%) = 0.00%
 *   - Staircase: WS (0.00%) <= RP (1.82%) <= EEV (10.00%), VSS = 8.18%, EVPI = 1.82%
 *
 * Registers: window.SCENE_STUDIO['w-sec37-02b-two-scen-bl-calc']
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
      text: '等概率双情景（暴跌 $-10\\%$ vs 反弹 $+8\\%$）：算术均值抹平尾部，均值解被鲁棒门槛挡在 $x_{EV}^* = 0$，代回真实分布承受高达 $\\mathrm{EEV} = 10.00\\%$ 的尾部风险。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '随机规划直接极小化分段凸函数 $J(x) = \\max(0.10+0.10x,\\,-0.08-0.12x)$：两条直线在 $x_{RP}^* = -9/11 \\approx -0.8182$ 相交，风险骤降至 $\\mathrm{RP} = 1.82\\%$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '完全信息事前定制仓位得到理论下界 $\\mathrm{WS} = 0.00\\%$，严格闭合阶梯 $\\mathrm{WS}(0.00\\%) \\le \\mathrm{RP}(1.82\\%) \\le \\mathrm{EEV}(10.00\\%)$，其中 $\\mathrm{VSS} = 8.18\\%$、$\\mathrm{EVPI} = 1.82\\%$。'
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

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var ha = haloAlpha !== undefined ? haloAlpha : 0.5;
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

  function drawPill(ctx, cx, cy, w, h, stroke, radius, tint) {
    var x = cx - w * 0.5;
    var y = cy - h * 0.5;
    var r = radius || 7;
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
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.35;
      ctx.stroke();
    }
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
    var hw = hl * 0.45;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 1.6;
    if (dash && dash.length) setDashSafe(ctx, dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.72, y2 - uy * hl * 0.72);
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

  root.SCENE_STUDIO['w-sec37-02b-two-scen-bl-calc'] = function (el) {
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
        // ACT 1 (p = 0.00..0.34): Two Scenarios & Mean-Value Failure EEV = 10.00%
        // ===================================================================
        var act1A = easeOutCubic(seg(p, 0.00, 0.05)) * (1 - easeInOutCubic(seg(p, 0.30, 0.345)));
        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          drawPill(ctx, 390, 48, 486, 32, C.gold, 8);
          drawMath(ctx, '双情景解析设定（$\\beta=0.50,\\;\\rho=0.02,\\;x \\in [-1,0]$）', 390, 48, {
            size: 12.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Scenario 1 (Crash) & Scenario 2 (Rebound)
          var s1A = easeOutCubic(seg(p, 0.03, 0.11));
          ctx.save();
          ctx.globalAlpha = act1A * s1A;
          drawPill(ctx, 198, 138, 306, 98, C.crimson, 9, 'rgba(251,113,133,0.07)');
          drawMath(ctx, '情景 1：暴跌（$50\\%$ 概率）', 198, 108, { size: 12.2, color: C.crimsonBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '现货 $h_1 = -10\\%$，期货 $\\Sigma_1 = -12\\%$', 198, 138, { size: 11.4, color: C.text, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$J_1(x) = 0.10 + 0.10x$', 198, 168, { size: 13.4, color: C.ivory, align: 'center', baseline: 'middle' });

          drawPill(ctx, 582, 138, 306, 98, C.blueBright, 9, 'rgba(96,165,250,0.07)');
          drawMath(ctx, '情景 2：反弹（$50\\%$ 概率）', 582, 108, { size: 12.2, color: C.blueBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '现货 $h_2 = +8\\%$，期货 $\\Sigma_2 = +10\\%$', 582, 138, { size: 11.4, color: C.text, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$J_2(x) = -0.08 - 0.12x$', 582, 168, { size: 13.4, color: C.ivory, align: 'center', baseline: 'middle' });
          ctx.restore();

          // Converging arrows into Mean-Value Collapse -> EEV = 10.00%
          var evA = easeOutCubic(seg(p, 0.14, 0.24));
          if (evA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * evA;
            drawArrow(ctx, 240, 190, 340, 232, C.orange, 1.8, 7, [4, 3]);
            drawArrow(ctx, 540, 190, 440, 232, C.orange, 1.8, 7, [4, 3]);

            drawPill(ctx, 390, 266, 520, 68, C.orange, 9, 'rgba(251,146,60,0.07)');
            drawMath(ctx, '算术均值压平尾部：$\\bar{h} = -1\\%,\\;\\bar{\\Sigma} = -1\\%$', 390, 250, {
              size: 12.2, color: C.orangeBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '均值优化 $\\min (0.01 - 0.01x) \\implies x_{EV}^* = 0$（空仓不设防）', 390, 280, {
              size: 12.4, color: C.ivory, align: 'center', baseline: 'middle'
            });

            drawArrow(ctx, 390, 304, 390, 342, C.crimsonBright, 2.2, 8, null);

            drawPill(ctx, 390, 374, 540, 50, C.crimsonBright, 9, 'rgba(251,113,133,0.10)');
            drawMath(ctx, '代回真实双情景：$\\mathrm{EEV} = J(0) = \\max(10\\%, -8\\%) = 10.00\\%$', 390, 374, {
              size: 13.6, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.34..0.68): Recourse Problem Intersection x_{RP}* = -9/11, RP = 1.82%
        // ===================================================================
        var act2A = easeOutCubic(seg(p, 0.335, 0.38)) * (1 - easeInOutCubic(seg(p, 0.645, 0.685)));
        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          // Left Coordinate Plane: x in [-1.05, 0.05], J in [-0.09, 0.115]
          var gX0 = 76;
          var gX1 = 468;
          var gY0 = 352;
          var gY1 = 84;

          function toX2(xv) {
            return gX0 + ((xv - (-1.05)) / 1.15) * (gX1 - gX0);
          }
          function toY2(yv) {
            return gY0 - ((yv - (-0.09)) / 0.21) * (gY0 - gY1);
          }

          // Grid lines
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var yG2 = [-0.08, 0.00, 0.04, 0.10];
          for (var gi2 = 0; gi2 < yG2.length; gi2++) {
            var gy2 = toY2(yG2[gi2]);
            ctx.beginPath();
            ctx.moveTo(gX0, gy2);
            ctx.lineTo(gX1, gy2);
            ctx.stroke();
            drawMath(ctx, '$' + (yG2[gi2] * 100).toFixed(0) + '\\%$', 46, gy2, {
              size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
            });
          }

          var yZero2 = toY2(0);
          var xZero2 = toX2(0);
          var xNeg1 = toX2(-1);

          // Axes
          drawArrow(ctx, gX0 - 6, yZero2, gX1 + 12, yZero2, C.axis, 1.5, 7, null);
          drawArrow(ctx, xZero2, gY0 + 8, xZero2, gY1 - 12, C.axis, 1.5, 7, null);
          drawMath(ctx, '$x$', gX1 + 16, yZero2, { size: 12, color: C.slate, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$J(x)$', xZero2 + 22, gY1 - 4, { size: 12, color: C.ivory, align: 'center', baseline: 'middle' });

          // Feasible region [-1, 0] vertical boundary at x = -1
          ctx.strokeStyle = 'rgba(148,163,184,0.38)';
          ctx.lineWidth = 1.2;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          ctx.moveTo(xNeg1, gY1);
          ctx.lineTo(xNeg1, gY0);
          ctx.stroke();
          setDashSafe(ctx, []);
          drawMath(ctx, '$-1$', xNeg1, yZero2 + 16, { size: 11, color: C.slate, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$0$', xZero2 + 10, yZero2 + 14, { size: 11, color: C.slate, align: 'center', baseline: 'middle' });

          // Branch 1: J_1(x) = 0.10 + 0.10x (crimson)
          var pLines = easeOutCubic(seg(p, 0.36, 0.46));
          ctx.strokeStyle = 'rgba(251,113,133,0.55)';
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          ctx.moveTo(toX2(-1), toY2(0.00));
          ctx.lineTo(lerp(toX2(-1), toX2(0), pLines), lerp(toY2(0.00), toY2(0.10), pLines));
          ctx.stroke();

          // Branch 2: J_2(x) = -0.08 - 0.12x (blue)
          ctx.strokeStyle = 'rgba(96,165,250,0.55)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(toX2(-1), toY2(0.04));
          ctx.lineTo(lerp(toX2(-1), toX2(0), pLines), lerp(toY2(0.04), toY2(-0.08), pLines));
          ctx.stroke();
          setDashSafe(ctx, []);

          // Upper envelope max(J_1, J_2) glowing V-curve
          var xRP = -9 / 11; // -0.81818
          var yRP = 0.20 / 11; // 0.01818
          var pEnv = easeOutCubic(seg(p, 0.44, 0.56));
          if (pEnv > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * pEnv;
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 3.4;
            ctx.beginPath();
            ctx.moveTo(toX2(-1), toY2(0.04));
            ctx.lineTo(toX2(xRP), toY2(yRP));
            ctx.lineTo(toX2(0), toY2(0.10));
            ctx.stroke();

            // Intersection marker & drop line
            var pxRP = toX2(xRP);
            var pyRP = toY2(yRP);
            ctx.strokeStyle = C.emerald;
            ctx.lineWidth = 1.5;
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(pxRP, pyRP);
            ctx.lineTo(pxRP, yZero2);
            ctx.stroke();
            setDashSafe(ctx, []);

            drawGlowDot(ctx, pxRP, pyRP, 5.6, C.emeraldBright, 0.8);
            drawGlowDot(ctx, toX2(0), toY2(0.10), 4.6, C.crimsonBright, 0.65);

            // Drop arrow from EEV (10%) to RP (1.82%)
            drawArrow(ctx, toX2(0) - 18, toY2(0.095), toX2(xRP) + 14, toY2(yRP) - 6, C.emeraldBright, 2.2, 8, null);
            ctx.restore();
          }

          // Opaque dark pills drawn last (zero overlap)
          drawPill(ctx, 272, 46, 384, 30, C.gold, 8);
          drawMath(ctx, '随机规划：$\\min_{x\\in[-1,0]} \\max(0.10+0.10x,\\;-0.08-0.12x)$', 272, 46, {
            size: 11.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          drawPill(ctx, 368, 128, 124, 24, C.crimsonBright, 6);
          drawMath(ctx, '$\\mathrm{EEV} = 10.00\\%$', 368, 128, { size: 11.2, color: C.crimsonBright, align: 'center', baseline: 'middle' });

          drawPill(ctx, 200, 178, 148, 24, C.emeraldBright, 6);
          drawMath(ctx, '$x_{RP}^* = -\\frac{9}{11} \\approx -0.8182$', 200, 178, { size: 11.2, color: C.emeraldBright, align: 'center', baseline: 'middle' });

          drawPill(ctx, 294, 326, 146, 24, C.blueBright, 6);
          drawMath(ctx, '$J_2(x) = -0.08 - 0.12x$', 294, 326, { size: 10.6, color: C.blueBright, align: 'center', baseline: 'middle' });

          // Right algebraic derivation column (x: 500..750)
          drawPill(ctx, 624, 130, 238, 108, C.gold, 9);
          drawMath(ctx, '两支交点求解', 624, 96, { size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$0.10 + 0.10x = -0.08 - 0.12x$', 624, 126, { size: 11.4, color: C.ivory, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$0.22x = -0.18 \\implies x_{RP}^* = -\\frac{9}{11}$', 624, 158, { size: 11.6, color: C.emeraldBright, align: 'center', baseline: 'middle' });

          drawPill(ctx, 624, 286, 238, 126, C.emeraldBright, 9, 'rgba(52,211,153,0.08)');
          drawMath(ctx, '左斜率 $-0.12 < 0$，右斜率 $+0.10 > 0$', 624, 244, { size: 10.8, color: C.slate, align: 'center', baseline: 'middle' });
          drawMath(ctx, '交点即全局唯一最优点', 624, 272, { size: 12, color: C.emeraldBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$\\mathrm{RP} = \\frac{0.20}{11} \\approx 1.82\\%$', 624, 304, { size: 14.5, color: C.ivory, align: 'center', baseline: 'middle' });
          drawMath(ctx, '较 $\\mathrm{EEV}=10\\%$ 锐降 $8.18\\%$', 624, 332, { size: 11.4, color: C.goldBright, align: 'center', baseline: 'middle' });

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.68..1.01): WS = 0.00% & Birge-Louveaux Staircase + VSS/EVPI
        // ===================================================================
        var act3A = easeOutCubic(seg(p, 0.675, 0.725));
        if (act3A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3A;

          // Left: 3-Step Staircase Bar Chart WS (0.00%) <= RP (1.82%) <= EEV (10.00%)
          var sX0 = 64;
          var sX1 = 446;
          var sBaseY = 338;
          var sMaxH = 220; // 11%

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var sGrid = [2, 5, 10];
          for (var sgi = 0; sgi < sGrid.length; sgi++) {
            var sgy = sBaseY - (sGrid[sgi] / 11) * sMaxH;
            ctx.beginPath();
            ctx.moveTo(sX0, sgy);
            ctx.lineTo(sX1, sgy);
            ctx.stroke();
            drawMath(ctx, '$' + sGrid[sgi] + '\\%$', 40, sgy, {
              size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
            });
          }

          drawArrow(ctx, sX0 - 6, sBaseY, sX1 + 12, sBaseY, C.axis, 1.5, 7, null);
          drawArrow(ctx, sX0, sBaseY + 8, sX0, sBaseY - sMaxH - 18, C.axis, 1.5, 7, null);

          var bGrow = easeOutCubic(seg(p, 0.70, 0.84));
          var bw3 = 72;

          // WS = 0.00% (base marker)
          var wsX = 104;
          ctx.fillStyle = C.blueBright;
          ctx.fillRect(wsX, sBaseY - 4, bw3, 4);
          drawGlowDot(ctx, wsX + bw3 * 0.5, sBaseY - 2, 4.6, C.blueBright, 0.7);

          // RP = 1.82%
          var rpX = 224;
          var rpH = (1.82 / 11) * sMaxH * bGrow;
          var gRP = ctx.createLinearGradient(0, sBaseY - rpH, 0, sBaseY);
          gRP.addColorStop(0, C.emerald);
          gRP.addColorStop(1, 'rgba(52,211,153,0.34)');
          ctx.fillStyle = gRP;
          ctx.fillRect(rpX, sBaseY - rpH, bw3, Math.max(3, rpH));
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.8;
          ctx.strokeRect(rpX, sBaseY - rpH, bw3, Math.max(3, rpH));

          // EEV = 10.00%
          var eevX = 344;
          var eevH = (10.00 / 11) * sMaxH * bGrow;
          var gEEV = ctx.createLinearGradient(0, sBaseY - eevH, 0, sBaseY);
          gEEV.addColorStop(0, C.crimson);
          gEEV.addColorStop(1, 'rgba(251,113,133,0.30)');
          ctx.fillStyle = gEEV;
          ctx.fillRect(eevX, sBaseY - eevH, bw3, Math.max(3, eevH));
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 1.8;
          ctx.strokeRect(eevX, sBaseY - eevH, bw3, Math.max(3, eevH));

          // VSS & EVPI vertical gap arrows
          var gapA = easeOutCubic(seg(p, 0.80, 0.90));
          if (gapA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * gapA;
            var yRP3 = sBaseY - (1.82 / 11) * sMaxH;
            var yEEV3 = sBaseY - (10.00 / 11) * sMaxH;

            // Dashed horizontal levels
            ctx.strokeStyle = 'rgba(52,211,153,0.5)';
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(wsX + bw3, yRP3);
            ctx.lineTo(eevX, yRP3);
            ctx.stroke();
            setDashSafe(ctx, []);

            // EVPI arrow between WS (0) and RP (1.82%)
            drawArrow(ctx, wsX + bw3 + 22, sBaseY - 2, wsX + bw3 + 22, yRP3 + 2, C.blueBright, 2.0, 6, null);
            drawPill(ctx, 180, yRP3 - 26, 98, 24, C.blueBright, 6);
            drawMath(ctx, '$\\mathrm{EVPI}=1.82\\%$', 180, yRP3 - 26, { size: 10.6, color: C.blueBright, align: 'center', baseline: 'middle' });

            // VSS arrow between RP (1.82%) and EEV (10.00%) — positioned right near EEV bar left edge, pill cleanly left
            var vssArrowX = eevX - 14;
            ctx.strokeStyle = 'rgba(247,183,49,0.45)';
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(vssArrowX, yEEV3);
            ctx.lineTo(eevX, yEEV3);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawArrow(ctx, vssArrowX, yRP3 - 2, vssArrowX, yEEV3 + 2, C.goldBright, 2.4, 8, null);
            drawArrow(ctx, vssArrowX, yEEV3 + 2, vssArrowX, yRP3 - 2, C.goldBright, 2.4, 8, null);
            drawPill(ctx, 266, (yRP3 + yEEV3) * 0.5, 104, 26, C.goldBright, 6);
            drawMath(ctx, '$\\mathrm{VSS}=8.18\\%$', 266, (yRP3 + yEEV3) * 0.5, { size: 11.4, color: C.goldBright, align: 'center', baseline: 'middle' });
            ctx.restore();
          }

          // Bar value & axis labels
          drawMath(ctx, '$0.00\\%$', wsX + bw3 * 0.5, sBaseY - 22, { size: 12, color: C.blueBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$1.82\\%$', rpX + bw3 * 0.5, sBaseY - rpH - 14, { size: 12, color: C.emeraldBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$10.00\\%$', eevX + bw3 * 0.5, sBaseY - eevH - 14, { size: 12, color: C.crimsonBright, align: 'center', baseline: 'middle' });

          drawMath(ctx, 'WS', wsX + bw3 * 0.5, sBaseY + 18, { size: 12, color: C.blueBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, 'RP', rpX + bw3 * 0.5, sBaseY + 18, { size: 12, color: C.emeraldBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, 'EEV', eevX + bw3 * 0.5, sBaseY + 18, { size: 12, color: C.crimsonBright, align: 'center', baseline: 'middle' });

          // Top left staircase badge
          drawPill(ctx, 256, 52, 366, 32, C.goldBright, 8);
          drawMath(ctx, '$\\mathrm{WS}(0.00\\%) \\le \\mathrm{RP}(1.82\\%) \\le \\mathrm{EEV}(10.00\\%)$', 256, 52, {
            size: 12.8, color: C.goldBright, align: 'center', baseline: 'middle'
          });

          // Right summary cards: WS derivation + VSS / EVPI exact accounting
          drawPill(ctx, 610, 134, 256, 114, C.blueBright, 9, 'rgba(96,165,250,0.07)');
          drawMath(ctx, '完全信息 Wait-and-See (WS)', 610, 98, { size: 12.2, color: C.blueBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '暴跌已知 → $x_1^*=-1 \\implies 0.00\\%$', 610, 126, { size: 11.2, color: C.text, align: 'center', baseline: 'middle' });
          drawMath(ctx, '反弹已知 → $x_2^*=0 \\implies -8.00\\%$', 610, 152, { size: 11.2, color: C.text, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$\\mathrm{WS} = \\max(0\\%, -8\\%) = 0.00\\%$', 610, 176, { size: 12.2, color: C.ivory, align: 'center', baseline: 'middle' });

          drawPill(ctx, 610, 294, 256, 124, C.goldBright, 9, 'rgba(247,183,49,0.07)');
          drawMath(ctx, 'Birge-Louveaux 价值分解', 610, 252, { size: 12.4, color: C.goldBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$\\mathrm{VSS} = \\mathrm{EEV} - \\mathrm{RP} = 8.18\\%$', 610, 284, { size: 13.2, color: C.emeraldBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '$\\mathrm{EVPI} = \\mathrm{RP} - \\mathrm{WS} = 1.82\\%$', 610, 314, { size: 13.2, color: C.blueBright, align: 'center', baseline: 'middle' });
          drawMath(ctx, '随机分布建模消除 $81.8\\%$ 尾险', 610, 342, { size: 11.2, color: C.text, align: 'center', baseline: 'middle' });

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
