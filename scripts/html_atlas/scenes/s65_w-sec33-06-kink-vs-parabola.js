/**
 * Scene 6 (#w-sec33-06-kink-vs-parabola): 一维对比：平方惩罚必漂移，绝对值尖点锁零（次梯度）
 * Section 3.3 Unified Master Script (Wave R22b) — 4-Act, 30.0s 3Blue1Brown Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * 本幕唯一使命：先用名义 CVaR(x) 在空仓处的切线斜率视觉引出边际尾部风险 g = +0.018，
 * 再展示光滑谷底切线必水平（任何非零 g 都会推离零点），而 V 形尖点下方有一整把支撑斜率
 * [-0.05, 0.05]，所以只要 |g| <= 0.05，解就锁在 0。
 *
 * Opening 0px Handoff (p = 0.000..0.025):
 *   - Opens seamlessly from s69 (GOLD V-shape y = 0.05|x|, vertex (330, 300), SX = 260, SY = 5000,
 *     x in [-1.0, 0.6], lw = 2.6, #f7b731) with axes through (330, 300); GOLD V dims softly to 0.16
 *     during p = 0.020..0.055.
 *
 * Act 0 (p = 0.025..0.240, 6.45s): 视觉引出边际尾部风险 g = d CVaR / dx |_{x=0} = +0.018
 *   - Draws smooth convex nominal CVaR(x) = 0.022 + 0.018x + 0.018x^2 above the origin, highlights
 *     empty position (0, CVaR(0)) at (330, 190), and marks 做空 (x<0) / 做多 (x>0).
 *   - Draws ORANGE tangent at (330, 190), glides probe to x = +0.50 (460, 145) pulling out right slope
 *     triangle (dx = +0.5, dCVaR = +0.009, slope g = +0.018) and left downward shorting arrow.
 *   - Right panel shows CVaR(x) approx CVaR(0) + g x and g = d CVaR/dx|_{x=0} = +0.018; tangent then
 *     translates vertically down onto (330, 300) as dashed y = g x = 0.018 x while GOLD V brightens to 1.0.
 *
 * Act 1 (p = 0.240..0.480, 7.20s): 光滑谷底：切线水平
 *   - BLUE parabola (rho/2)x^2 appears beside GOLD V; dashed orange y = g x blends into
 *     F_2(x) = g x + (rho/2)x^2 while the flat horizontal tangent glides from 0 to x* = -0.36.
 *
 * Act 2 (p = 0.480..0.740, 7.80s): 尖点：两侧都是上坡
 *   - Parabola dims to 0.25 alpha; GOLD V tilts to F_1(x) = g x + rho|x| locked at x* = 0 with left/right
 *     slope triangles (-0.032 / +0.068) and 4-level sweep g = 0.005 -> 0.018 -> 0.040 -> 0.072 -> 0.018.
 *
 * Act 3 (p = 0.740..1.000, 7.80s): 次梯度：托得住图像的支撑线 + s66 0px 交接
 *   - Sweeping GOLD supporting-line fan [-0.05, 0.05] vs REJECT dashed slope 0.07; collects onto vertical
 *     slope axis at x = 690 vs BLUE {0} + ORANGE g = 0.018; p = 0.968..0.996 lays GOLD bar flat horizontally
 *     at (300, 230), length 240 px, lw = 5.0 for exact 0px handoff to s66.
 *
 * Registers: window.SCENE_STUDIO['w-sec33-06-kink-vs-parabola']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 30.0;

  // Visual Bible exact palette (strict 1-to-1 mathematical object color mapping)
  var C = {
    bg: '#060910',
    axis: 'rgba(148,163,184,0.48)',
    grid: 'rgba(148,163,184,0.08)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    gold: '#f7b731',
    goldBright: '#fde68a',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  // Plot geometry (exact handoff coordinates from s69)
  var OX = 330;
  var OY = 300;
  var SX = 260;      // 260 px per unit x
  var SY = 5000;     // 5000 px per unit function value (0.01 = 50 px)
  var RHO = 0.05;
  var X_MIN = -1.0;
  var X_MAX = 0.6;
  var PLOT_TOP = 24;
  var PLOT_BOT = 418;

  // Vertical slope axis in Act 3 (exact handoff source to s66)
  var SLOPE_AX_X = 690;
  var SLOPE_AX_CY = 230;
  var SLOPE_HALF_H = 90; // +-0.05 -> +-90 px (180 px total)

  // Closing handoff target (s66 opening frame)
  var HANDOFF_CX = 300;
  var HANDOFF_CY = 230;
  var HANDOFF_HALF_W = 120; // 240 px total horizontal segment

  var SWEEP_ROWS = [
    { g: 0.005, gStr: '$0.005$', qStr: '$-0.10$', kStr: '$0$', kLeft: false },
    { g: 0.018, gStr: '$0.018$', qStr: '$-0.36$', kStr: '$0$', kLeft: false },
    { g: 0.040, gStr: '$0.040$', qStr: '$-0.80$', kStr: '$0$', kLeft: false },
    { g: 0.072, gStr: '$0.072$', qStr: '$-1.44 \\to -1$', kStr: '离开 $0$', kLeft: true }
  ];

  var SUBTITLES = [
    { p0: 0.000, p1: 0.095, text: '我们先看看边际尾部风险 $g$ 是怎么来的：在空仓 $x=0$ 附近，做空会让名义 $\\text{CVaR}(x)$ 下降，做多则会让它上升。' },
    { p0: 0.095, p1: 0.175, text: '沿着 $x=0$ 画出切线，横向每走 $\\Delta x = +0.5$，风险就抬升 $\\Delta\\text{CVaR} = +0.009$，算出来的切线斜率就是 $g = +0.018$。' },
    { p0: 0.175, p1: 0.245, text: '把不影响最优位置的常数 $\\text{CVaR}(0)$ 减掉后，整个优化目标就可以写成线性倾斜项加上惩罚项：$F(x) = g\\,x + P(x)$。' },
    { p0: 0.245, p1: 0.320, text: '现在把两种惩罚摆在一起对比：蓝色的平方惩罚 $\\frac{\\rho}{2}x^2$ 在原点圆滑平缓，而金色的绝对值惩罚 $\\rho|x|$ 在原点带着锐利尖点。' },
    { p0: 0.320, p1: 0.480, text: '往平方惩罚上叠加倾斜项 $+g\\,x$，因为光滑谷底的切线必须水平，哪怕极小的斜率也会把最优点推离零点，漂移到 $-0.36$。' },
    { p0: 0.480, p1: 0.585, text: '换成带尖点的 $\\rho|x|$ 叠加同样的 $+g\\,x$，原点左右两侧的坡度变成了 $-0.032$ 和 $+0.068$，往哪边走都是上坡，解被牢牢锁死在 $0$。' },
    { p0: 0.585, p1: 0.740, text: '来回扫一遍不同的风险斜率：只要 $|g| \\le 0.05$，尖点始终守住零仓位；直到 $g = 0.072$ 越过 $0.05$ 门槛，仓位才真正启动。' },
    { p0: 0.740, p1: 0.850, text: '几何上怎么刻画这种锁零力量？任何一条穿过尖点、且始终托在图像下方的支撑直线，它的斜率就叫作一个次梯度。' },
    { p0: 0.850, p1: 0.935, text: '把所有合法的支撑斜率收集起来，尖点拥有一整段次微分 $[-0.05, 0.05]$，而光滑抛物线在原点却只有一个孤零零的斜率 $\\{0\\}$。' },
    { p0: 0.935, p1: 1.010, text: '只要风险斜率落进这段区间，也就是满足 $0 \\in g + [-\\rho, \\rho]$ 即 $|g| \\le \\rho$，零仓位就是最优解——只有带尖点的惩罚才托得住空仓。' }
  ];

  // ---------------------------------------------------------------------------
  // Pure Math & Easing Helpers
  // ---------------------------------------------------------------------------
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

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr);
    }
  }

  function mapX(x) {
    return OX + x * SX;
  }

  function mapY(val) {
    return OY - val * SY;
  }

  function cvarPlot(x) {
    return 0.022 + 0.018 * x + 0.018 * x * x;
  }

  function fQuad(x, g) {
    return g * x + 0.5 * RHO * x * x;
  }

  function fKink(x, g) {
    return g * x + RHO * Math.abs(x);
  }

  // Borderless radial dark halo behind text over lines (Visual Bible compliant)
  function drawDarkHalo(ctx, cx, cy, rx, ry, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    var rad = Math.max(20, rx, ry);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / rad, ry / rad);
    var grad = ctx.createRadialGradient(0, 0, rad * 0.15, 0, 0, rad);
    grad.addColorStop(0, 'rgba(6,9,16,' + (0.76 * a).toFixed(3) + ')');
    grad.addColorStop(0.65, 'rgba(6,9,16,' + (0.42 * a).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Single centralized drawMath wrapper ensuring explicit align on every call
  function drawM(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 13;
    var color = o.color || C.text;
    var align = o.align || 'left';
    var baseline = o.baseline || 'middle';
    var weight = o.weight || 'normal';
    var a = o.alpha === undefined ? 1 : clamp01(o.alpha);
    if (a <= 0.01) return null;

    ctx.save();
    ctx.globalAlpha *= a;

    if (o.halo) {
      var mw = sz * 4.0;
      var mh = sz * 1.4;
      if (typeof root.measureMath === 'function') {
        var m = root.measureMath(ctx, expr, { size: sz, weight: weight });
        if (m && isFinite(m.width) && m.width > 0) {
          mw = m.width;
          mh = Math.max(mh, m.height || mh);
        }
      }
      var hcx = align === 'left' ? x + mw * 0.5 : (align === 'right' ? x - mw * 0.5 : x);
      var hcy = baseline === 'top' ? y + mh * 0.5 : (baseline === 'bottom' ? y - mh * 0.5 : y);
      drawDarkHalo(ctx, hcx, hcy, mw * 0.62 + 16, mh * 0.65 + 16, 1.0);
    }

    var res = null;
    if (typeof root.drawMath === 'function') {
      res = root.drawMath(ctx, expr, x, y, {
        size: sz,
        color: color,
        align: align,
        baseline: baseline,
        weight: weight
      });
    }
    ctx.restore();
    return res;
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 7.5, len * 0.44);
    var hw = hl * 0.45;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.72, y2 - uy * hl * 0.72);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var hr = r * 3.1;
    var grad = ctx.createRadialGradient(x, y, 0, x, y, hr);
    grad.addColorStop(0, color);
    grad.addColorStop(0.38, color);
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha === undefined ? 0.40 : haloAlpha);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRejectCross(ctx, x, y, size, color, lw) {
    var s = size || 5;
    ctx.save();
    ctx.strokeStyle = color || C.muted;
    ctx.lineWidth = lw || 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - s, y - s);
    ctx.lineTo(x + s, y + s);
    ctx.moveTo(x + s, y - s);
    ctx.lineTo(x - s, y + s);
    ctx.stroke();
    ctx.restore();
  }

  // Draw clipped function curve inside [X_MIN, X_MAX] x [PLOT_TOP, PLOT_BOT]
  function drawCurveClipped(ctx, fn, color, lw, drawFrac, dash) {
    var frac = clamp01(drawFrac === undefined ? 1 : drawFrac);
    if (frac <= 0.005) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(mapX(X_MIN) - 2, PLOT_TOP, mapX(X_MAX) - mapX(X_MIN) + 4, PLOT_BOT - PLOT_TOP);
    ctx.clip();

    if (dash) setDashSafe(ctx, dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    var steps = 120;
    var xStart = X_MIN;
    var xEnd = X_MIN + (X_MAX - X_MIN) * frac;
    ctx.beginPath();
    for (var i = 0; i <= steps; i++) {
      var xi = xStart + (xEnd - xStart) * (i / steps);
      var px = mapX(xi);
      var py = mapY(fn(xi));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    if (dash) setDashSafe(ctx, []);
    ctx.restore();
  }

  // Draw exact 2-segment V-shape clipped cleanly so the kink at (OX, OY) is razor-sharp
  function drawVClipped(ctx, g, color, lw) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(mapX(X_MIN) - 2, PLOT_TOP, mapX(X_MAX) - mapX(X_MIN) + 4, PLOT_BOT - PLOT_TOP);
    ctx.clip();

    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(mapX(X_MIN), mapY(fKink(X_MIN, g)));
    ctx.lineTo(OX, OY);
    ctx.lineTo(mapX(X_MAX), mapY(fKink(X_MAX, g)));
    ctx.stroke();
    ctx.restore();
  }

  // Draw clipped line segment y = offset + slope * x across [xA, xB]
  function drawLinearClipped(ctx, offset, slope, xA, xB, color, lw, dash) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(mapX(X_MIN) - 2, PLOT_TOP, mapX(X_MAX) - mapX(X_MIN) + 4, PLOT_BOT - PLOT_TOP);
    ctx.clip();

    if (dash) setDashSafe(ctx, dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mapX(xA), mapY(offset + slope * xA));
    ctx.lineTo(mapX(xB), mapY(offset + slope * xB));
    ctx.stroke();
    if (dash) setDashSafe(ctx, []);
    ctx.restore();
  }

  // Draw plot axes, faint grid, and x = -1 boundary hatch
  // At p = 0.000, axes match s69's outgoing axes at (330, 300); labels/grid fade in after 0.012
  function drawPlotAxes(ctx, axesAlpha, detailAlpha, hideZeroTick) {
    if (axesAlpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= axesAlpha;

    var leftX = mapX(X_MIN);   // 70
    var rightX = mapX(X_MAX);  // 486

    // Horizontal x-axis and vertical f(x)-axis (present from p = 0.000 to match s69 handoff)
    drawArrow(ctx, leftX - 6, OY, rightX + 16, OY, C.axis, 1.25, 6.2);
    drawArrow(ctx, OX, 410, OX, 38, C.axis, 1.25, 6.2);

    var detA = clamp01(detailAlpha);
    if (detA > 0.01) {
      ctx.save();
      ctx.globalAlpha *= detA;

      // Faint reference grid
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      var yLevels = [0.04, 0.02, -0.02];
      for (var yi = 0; yi < yLevels.length; yi++) {
        var gy = mapY(yLevels[yi]);
        ctx.beginPath();
        ctx.moveTo(leftX, gy);
        ctx.lineTo(rightX, gy);
        ctx.stroke();
      }

      // Boundary x = -1 vertical line + diagonal hatching on infeasible left side
      ctx.strokeStyle = 'rgba(100,116,139,0.58)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(leftX, 38);
      ctx.lineTo(leftX, 412);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(100,116,139,0.28)';
      ctx.lineWidth = 1.0;
      for (var hy = 46; hy <= 406; hy += 12) {
        ctx.beginPath();
        ctx.moveTo(leftX, hy);
        ctx.lineTo(leftX - 9, hy + 8);
        ctx.stroke();
      }
      drawM(ctx, '$x = -1$', leftX - 4, 28, {
        size: 11, color: C.muted, align: 'center', baseline: 'middle'
      });

      drawM(ctx, '$x$', rightX + 22, OY, {
        size: 12.5, color: C.muted, align: 'left', baseline: 'middle'
      });
      drawM(ctx, '$f(x)$', OX, 27, {
        size: 12.5, color: C.muted, align: 'center', baseline: 'middle'
      });

      // Axis ticks (-0.5, 0, 0.5)
      var ticks = [
        { v: -0.5, lbl: '$-0.5$' },
        { v: 0, lbl: '$0$' },
        { v: 0.5, lbl: '$0.5$' }
      ];
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.1;
      for (var ti = 0; ti < ticks.length; ti++) {
        var tx = mapX(ticks[ti].v);
        ctx.beginPath();
        ctx.moveTo(tx, OY - 3);
        ctx.lineTo(tx, OY + 3);
        ctx.stroke();
        if (ticks[ti].v === 0 && hideZeroTick) continue;
        drawM(ctx, ticks[ti].lbl, ticks[ti].v === 0 ? tx + 10 : tx, OY + 14, {
          size: 10.5, color: C.muted, align: 'center', baseline: 'middle'
        });
      }

      ctx.restore();
    }

    ctx.restore();
  }

  // Evaluate Act 2 sweep state for p in [0.580, 0.740]
  function evalAct2Sweep(p) {
    // 4 stages: 0.005 (0.580..0.610), 0.018 (0.610..0.642), 0.040 (0.642..0.674),
    // 0.072 (0.674..0.712), then smoothly back to 0.018 (0.712..0.726) + hold to 0.740.
    var g = 0.018;
    var activeRow = -1;
    var visibleRows = 0;
    var kinkX = 0;

    if (p < 0.580) {
      g = 0.018;
      activeRow = -1;
      visibleRows = 0;
    } else if (p < 0.610) {
      g = lerp(0.018, 0.005, easeInOutCubic(seg(p, 0.580, 0.592)));
      activeRow = 0;
      visibleRows = 1;
    } else if (p < 0.642) {
      g = lerp(0.005, 0.018, easeInOutCubic(seg(p, 0.610, 0.622)));
      activeRow = 1;
      visibleRows = 2;
    } else if (p < 0.674) {
      g = lerp(0.018, 0.040, easeInOutCubic(seg(p, 0.642, 0.654)));
      activeRow = 2;
      visibleRows = 3;
    } else if (p < 0.712) {
      var u3 = easeInOutCubic(seg(p, 0.674, 0.688));
      g = lerp(0.040, 0.072, u3);
      activeRow = 3;
      visibleRows = 4;
      // Kink breaks away once g exceeds 0.05
      var slideFrac = easeOutCubic(seg(p, 0.680, 0.696));
      kinkX = lerp(0, -1.0, slideFrac);
    } else {
      var uBack = easeInOutCubic(seg(p, 0.712, 0.726));
      g = lerp(0.072, 0.018, uBack);
      activeRow = 1;
      visibleRows = 4;
      kinkX = lerp(-1.0, 0, easeInOutCubic(seg(p, 0.712, 0.725)));
    }

    var quadUnconstrained = -g / RHO;
    var quadClamped = Math.max(-1.0, quadUnconstrained);
    return {
      g: g,
      activeRow: activeRow,
      visibleRows: visibleRows,
      kinkX: kinkX,
      quadX: quadClamped,
      quadUnconstrained: quadUnconstrained
    };
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec33-06-kink-vs-parabola'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        // Full-bleed dark background
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Sync subtitle bar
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

        // Uniform 780x440 fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial atmosphere gradient (Visual Bible)
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Global fade-out of non-handoff elements during closing 0.8s handoff (p = 0.960..0.976)
        var stageFadeOut = 1 - easeInOutCubic(seg(p, 0.960, 0.976));

        // Axes match s69 outgoing frame at p = 0.000; grid & labels appear over 0.015..0.040
        var axesDetailA = easeOutCubic(seg(p, 0.015, 0.040));
        var hideZeroTick = (p >= 0.285 && p < 0.480);
        drawPlotAxes(ctx, stageFadeOut, axesDetailA, hideZeroTick);

        // =====================================================================
        // ACT 0 (p = 0.000..0.240): Opening 0px s69 Handoff + Derive g = +0.018
        // =====================================================================
        if (p < 0.240) {
          // GOLD V opens at 1.0 (0px s69 handoff), dims to 0.16 in 0.020..0.055,
          // then brightens back to 1.0 in 0.184..0.214 in sync with tangent drop
          var vDim0 = lerp(1.0, 0.16, easeInOutCubic(seg(p, 0.020, 0.055)));
          var vRise0 = lerp(vDim0, 1.0, easeInOutCubic(seg(p, 0.184, 0.214)));
          ctx.save();
          ctx.globalAlpha = vRise0;
          drawVClipped(ctx, 0, C.gold, 2.6);
          ctx.restore();

          // Phase 0A (0.035..0.198): Smooth convex nominal CVaR(x) curve & x=0 point
          var cvarDraw0 = easeOutCubic(seg(p, 0.035, 0.088));
          var cvarFade0 = 1 - easeInOutCubic(seg(p, 0.182, 0.198));
          if (cvarDraw0 > 0.01 && cvarFade0 > 0.01) {
            ctx.save();
            ctx.globalAlpha = cvarFade0;

            drawCurveClipped(ctx, cvarPlot, C.cyan, 2.6, cvarDraw0);

            // Curve label cleanly above left-upper branch
            var cLblA = easeOutCubic(seg(p, 0.055, 0.088));
            drawM(ctx, '$\\text{CVaR}(x)$', 104, 168, {
              size: 13.0, color: C.cyanBright, align: 'left', alpha: cLblA, weight: 'bold', halo: true
            });

            // Highlight empty-position point (0, CVaR(0)) = (330, 190)
            var pt0A = easeOutCubic(seg(p, 0.055, 0.090));
            if (pt0A > 0.01) {
              ctx.save();
              ctx.globalAlpha *= pt0A;
              setDashSafe(ctx, [3, 3]);
              ctx.strokeStyle = 'rgba(103,232,249,0.38)';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(OX, OY);
              ctx.lineTo(OX, mapY(cvarPlot(0)));
              ctx.stroke();
              setDashSafe(ctx, []);

              drawGlowDot(ctx, OX, mapY(cvarPlot(0)), 5.0, C.cyanBright, 0.55);
              drawM(ctx, '空仓 $(0,\\ \\text{CVaR}(0))$', OX - 14, 164, {
                size: 11.8, color: C.cyanBright, align: 'right', halo: true
              });

              // Compact direction hints below x-axis
              drawM(ctx, '做空 ($x < 0$)', 195, 340, {
                size: 11.4, color: C.cyanBright, align: 'center'
              });
              drawM(ctx, '做多 ($x > 0$)', 418, 340, {
                size: 11.4, color: C.orangeBright, align: 'center'
              });
              ctx.restore();
            }

            ctx.restore();
          }

          // Phase 0B (0.085..0.240): Orange tangent at (330, 190) -> slope triangle -> drop to origin
          var tanIn0 = easeOutCubic(seg(p, 0.085, 0.108));
          if (tanIn0 > 0.01) {
            // Finish vertical drop by p = 0.214 so tangent is cleanly settled at origin by p = 0.215
            var dropT0 = easeInOutCubic(seg(p, 0.184, 0.214));
            var curOffset0 = lerp(0.022, 0.0, dropT0);
            // Keep left tangent tail clean of left-lower label during slope phase, extend when dropped
            var tanXMin0 = lerp(-0.46, -0.75, dropT0);

            ctx.save();
            ctx.globalAlpha = tanIn0;

            // Tangent becomes dashed as it drops to the origin as y = gx = 0.018x
            var useDash = dropT0 > 0.25 ? [6, 4] : null;
            drawLinearClipped(ctx, curOffset0, 0.018, tanXMin0, 0.60, C.orange, 2.2, useDash);

            // Origin marker rides down with the tangent from (330, 190) to (330, 300)
            if (dropT0 > 0.02) {
              drawGlowDot(ctx, OX, mapY(curOffset0), 4.0, C.orangeBright, 0.45);
              // Vertical downward drop arrow showing subtraction of constant CVaR(0)
              var dropEndY = lerp(192, 282, dropT0);
              if (dropEndY - 192 > 8) {
                drawArrow(ctx, OX + 12, 192, OX + 12, dropEndY, C.cyanBright, 1.8, 6.5);
              }
              var dropLblA = easeOutCubic(seg(p, 0.198, 0.210));
              if (dropLblA > 0.01) {
                drawM(ctx, '去常数 $\\text{CVaR}(0)$', OX, 174, {
                  size: 11.8, color: C.cyanBright, align: 'center', alpha: dropLblA, weight: 'bold', halo: true
                });
              }
            }
            if (dropT0 > 0.65) {
              var gxTagA = easeOutCubic(clamp01((dropT0 - 0.65) / 0.35));
              // Cleanly below the dashed orange line (y=269..246), well clear of GOLD V (y<=213) and x=0.5 tick (y=314)
              drawM(ctx, '$y = g\\,x = 0.018\\,x$', 422, 284, {
                size: 12.0, color: C.orangeBright, align: 'left', alpha: gxTagA, weight: 'bold', halo: true
              });
            }

            ctx.restore();

            // Probe + orange right slope triangle (0.095..0.198)
            var tri0Fade = 1 - easeInOutCubic(seg(p, 0.182, 0.198));
            var probeT0 = easeInOutCubic(seg(p, 0.092, 0.128));
            if (probeT0 > 0.01 && tri0Fade > 0.01) {
              var xProbe = 0.50 * probeT0;
              var px0 = OX;
              var py0 = mapY(0.022); // 190
              var pxP = mapX(xProbe);
              var pyP = mapY(0.022 + 0.018 * xProbe); // 190 -> 145

              ctx.save();
              ctx.globalAlpha = tri0Fade;

              // Right-angle triangle legs
              setDashSafe(ctx, [4, 3]);
              ctx.strokeStyle = C.orangeBright;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(px0, py0);
              ctx.lineTo(pxP, py0);
              ctx.lineTo(pxP, pyP);
              ctx.stroke();
              setDashSafe(ctx, []);

              // Moving probe dot along tangent
              drawGlowDot(ctx, pxP, pyP, 4.6, C.orangeBright, 0.50);

              // Triangle numeric callouts (cleanly clear of right panel x >= 540)
              var triLblA = easeOutCubic(seg(p, 0.108, 0.128));
              if (triLblA > 0.01) {
                drawM(ctx, '$\\Delta x = +0.5$', 395, 208, {
                  size: 11.8, color: C.orangeBright, align: 'center', alpha: triLblA, halo: true
                });
                drawM(ctx, '$\\Delta\\text{CVaR}$', 468, 159, {
                  size: 11.2, color: C.orangeBright, align: 'left', alpha: triLblA, halo: true
                });
                drawM(ctx, '$= +0.009$', 468, 176, {
                  size: 11.2, color: C.orangeBright, align: 'left', alpha: triLblA, halo: true
                });
                drawM(ctx, '斜率 $g = \\frac{+0.009}{+0.5} = +0.018$', 418, 92, {
                  size: 12.4, color: C.orangeBright, align: 'center', alpha: triLblA, weight: 'bold', halo: true
                });
              }

              // Short left downward arrow showing shorting lowers CVaR, label cleanly in open space away from tangent
              var shortArrA = easeOutCubic(seg(p, 0.106, 0.124));
              if (shortArrA > 0.01) {
                var sxL = mapX(-0.45);
                ctx.save();
                ctx.globalAlpha *= shortArrA;
                drawArrow(ctx, sxL, 190, sxL, 212, C.cyanBright, 2.0, 6.5);
                drawM(ctx, '做空 $\\Rightarrow$ CVaR 降', 182, 266, {
                  size: 11.8, color: C.cyanBright, align: 'center', weight: 'bold', halo: true
                });
                ctx.restore();
              }

              ctx.restore();
            }
          }
        }

        // Phase 0C right-panel derivation block (stays alpha = 1.00 across 0.165..0.268,
        // fades cleanly 0.268..0.296 strictly before Act 1 right-panel enters at 0.310)
        if (p >= 0.148 && p < 0.296) {
          var rp0In = easeOutCubic(seg(p, 0.148, 0.165));
          var rp0Out = 1 - easeInOutCubic(seg(p, 0.268, 0.295));
          var rp0A = rp0In * rp0Out;
          if (rp0A > 0.01) {
            drawM(ctx, '$\\text{CVaR}(x) \\approx \\text{CVaR}(0) + g\\,x$', 542, 66, {
              size: 12.8, color: C.text, align: 'left', alpha: rp0A
            });
            drawM(ctx, '$g = \\left.\\frac{\\mathrm{d}\\,\\text{CVaR}}{\\mathrm{d}x}\\right|_{x=0} = +0.018$', 542, 122, {
              size: 13.0, color: C.orangeBright, align: 'left', alpha: rp0A, weight: 'bold'
            });
            drawM(ctx, '边际尾部风险', 542, 154, {
              size: 11.4, color: C.muted, align: 'left', alpha: rp0A
            });
            var fIntroA = easeOutCubic(seg(p, 0.172, 0.192)) * rp0Out;
            if (fIntroA > 0.01) {
              drawM(ctx, '去常数 $\\text{CVaR}(0)$：', 542, 196, {
                size: 11.8, color: C.cyanBright, align: 'left', alpha: fIntroA
              });
              drawM(ctx, '$\\Rightarrow F(x) = g\\,x + P(x)$', 542, 222, {
                size: 13.2, color: C.goldBright, align: 'left', alpha: fIntroA, weight: 'bold'
              });
            }
          }
        }

        // Smooth fade-out tail for drop arrow & label right after Act 0 ends (0.240..0.258)
        if (p >= 0.240 && p < 0.258) {
          var dropTailA = 1 - easeInOutCubic(seg(p, 0.240, 0.258));
          if (dropTailA > 0.01) {
            ctx.save();
            ctx.globalAlpha = dropTailA;
            drawArrow(ctx, OX + 12, 192, OX + 12, 282, C.cyanBright, 1.8, 6.5);
            drawM(ctx, '去常数 $\\text{CVaR}(0)$', OX, 174, {
              size: 11.8, color: C.cyanBright, align: 'center', weight: 'bold', halo: true
            });
            ctx.restore();
          }
        }

        // =====================================================================
        // ACT 1 (p = 0.240..0.480): Smooth Valley Tangent Must Be Flat
        // =====================================================================
        if (p >= 0.240 && p < 0.480) {
          var act1Hold = 1 - easeInOutCubic(seg(p, 0.464, 0.479));

          // GOLD V dims smoothly 1.0 -> 0.24 while parabola takes focus
          var vAlpha1 = lerp(1.0, 0.24, easeInOutCubic(seg(p, 0.312, 0.352)));

          // BLUE parabola draws in over p = 0.246..0.296
          var quadDraw1 = easeOutCubic(seg(p, 0.246, 0.296));
          var tilt1 = easeInOutCubic(seg(p, 0.320, 0.382));
          var g1 = 0.018 * tilt1;

          // Carry over dashed orange y = gx from Act 0 (stays visible during superposition, dims softly after)
          var gxCarryA = lerp(0.82, 0.34, easeInOutCubic(seg(p, 0.375, 0.425))) * act1Hold;
          if (gxCarryA > 0.01) {
            ctx.save();
            ctx.globalAlpha = gxCarryA;
            drawLinearClipped(ctx, 0, 0.018, -0.75, 0.60, C.orange, 1.8, [6, 4]);
            ctx.restore();
          }

          // Faint dashed BLUE ghost of pure P_2(x) = (rho/2)x^2 during tilt superposition
          var p2GhostA = easeOutCubic(seg(p, 0.318, 0.336)) * act1Hold;
          if (p2GhostA > 0.01) {
            ctx.save();
            ctx.globalAlpha = p2GhostA * 0.36;
            drawCurveClipped(ctx, function (x) { return fQuad(x, 0); }, C.blue, 1.6, 1.0, [5, 4]);
            ctx.restore();
          }

          // Draw BLUE parabola beneath GOLD V (so V stays on top layer)
          if (quadDraw1 > 0.01) {
            ctx.save();
            ctx.globalAlpha = 1.0;
            drawCurveClipped(ctx, function (x) { return fQuad(x, g1); }, C.blueBright, 2.8, quadDraw1);
            ctx.restore();
          }

          // Two vertical ORANGE superposition arrows (+gx) at x = -0.55 (down) and x = +0.35 (up)
          var sup1A = easeOutCubic(seg(p, 0.326, 0.352)) * (1 - easeInOutCubic(seg(p, 0.438, 0.464))) * act1Hold;
          if (sup1A > 0.01 && tilt1 > 0.08) {
            ctx.save();
            ctx.globalAlpha = sup1A;
            var sxL1 = mapX(-0.55);
            var syL1a = mapY(fQuad(-0.55, 0));
            var syL1b = mapY(fQuad(-0.55, g1));
            if (Math.abs(syL1b - syL1a) > 6) {
              drawArrow(ctx, sxL1, syL1a, sxL1, syL1b, C.orangeBright, 1.8, 6.2);
              drawM(ctx, '$+gx$', sxL1 - 8, (syL1a + syL1b) * 0.5, {
                size: 11.4, color: C.orangeBright, align: 'right', weight: 'bold', halo: true
              });
            }
            var sxR1 = mapX(0.35);
            var syR1a = mapY(fQuad(0.35, 0));
            var syR1b = mapY(fQuad(0.35, g1));
            if (Math.abs(syR1b - syR1a) > 6) {
              drawArrow(ctx, sxR1, syR1a, sxR1, syR1b, C.orangeBright, 1.8, 6.2);
              drawM(ctx, '$+gx$', sxR1 + 8, (syR1a + syR1b) * 0.5, {
                size: 11.4, color: C.orangeBright, align: 'left', weight: 'bold', halo: true
              });
            }
            ctx.restore();
          }

          // GOLD V-shape (untilted in Act 1, on top layer)
          ctx.save();
          ctx.globalAlpha = vAlpha1;
          drawVClipped(ctx, 0, C.gold, 2.6);
          ctx.restore();

          // Pure penalty curve labels P_1(x), P_2(x) in opening phase (fade before right-panel detail)
          var introLblA = easeOutCubic(seg(p, 0.256, 0.286)) * (1 - easeInOutCubic(seg(p, 0.308, 0.324)));
          if (introLblA > 0.01) {
            drawM(ctx, '$P_1(x) = \\rho|x|$', 446, 134, {
              size: 13.6, color: C.goldBright, align: 'left', alpha: introLblA, halo: true
            });
            drawM(ctx, '$P_2(x) = \\frac{\\rho}{2}x^2$', 446, 232, {
              size: 13.6, color: C.blueBright, align: 'left', alpha: introLblA, halo: true
            });
          }

          // Horizontal tangent at parabola minimum (slides with minimum from 0 to -0.36)
          var tanA1 = easeOutCubic(seg(p, 0.280, 0.312)) * act1Hold;
          if (tanA1 > 0.01) {
            var xMin1 = -g1 / RHO;
            var yMinVal1 = fQuad(xMin1, g1);
            var pxMin1 = mapX(xMin1);
            var pyMin1 = mapY(yMinVal1);

            ctx.save();
            ctx.globalAlpha = tanA1;

            // Vertical projection dashed guide + x-displacement arrow once sliding
            if (tilt1 > 0.04) {
              setDashSafe(ctx, [3, 3]);
              ctx.strokeStyle = 'rgba(96,165,250,0.55)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(pxMin1, OY);
              ctx.lineTo(pxMin1, pyMin1);
              ctx.stroke();
              setDashSafe(ctx, []);

              if (OX - pxMin1 > 10) {
                drawArrow(ctx, OX - 4, OY - 8, pxMin1 + 4, OY - 8, C.orange, 1.5, 6);
              }
            }

            // Strictly horizontal tangent segment centered at minimum
            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 1.9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(pxMin1 - 52, pyMin1);
            ctx.lineTo(pxMin1 + 52, pyMin1);
            ctx.stroke();

            // Minimum dot
            drawGlowDot(ctx, pxMin1, pyMin1, 5.2, C.blue, 0.45);

            // Tangent slope label neatly below the tangent line
            drawM(ctx, '斜率 $0$', pxMin1, pyMin1 + 22, {
              size: 12.2, color: C.blueBright, align: 'center', halo: true
            });

            // Numeric x* readout above x-axis once settled near -0.36 (full alpha = 1.0 by p = 0.380)
            var xTagA = easeOutCubic(seg(p, 0.352, 0.376)) * act1Hold;
            if (xTagA > 0.01) {
              drawM(ctx, '$x^* = -0.36$', pxMin1, OY - 26, {
                size: 12.4, color: C.blueBright, align: 'center', alpha: xTagA, weight: 'bold', halo: true
              });
            }

            ctx.restore();
          }

          // Right-panel Act 1: total objective composition & formula readout (x >= 540, align:'left')
          var gIntroA = easeOutCubic(seg(p, 0.310, 0.342)) * act1Hold;
          if (gIntroA > 0.01) {
            ctx.save();
            ctx.globalAlpha = gIntroA;
            drawArrow(ctx, 540, 54, 578, 54, C.orange, 2.2, 7.5);
            drawM(ctx, '$g = 0.018$', 588, 54, {
              size: 14.2, color: C.orangeBright, align: 'left', weight: 'bold'
            });
            drawM(ctx, '总目标 $=$ 风险斜率 $+$ 平方惩罚', 540, 82, {
              size: 11.6, color: C.text, align: 'left'
            });
            ctx.restore();
          }

          var eq1A = easeOutCubic(seg(p, 0.315, 0.348)) * act1Hold;
          if (eq1A > 0.01) {
            drawM(ctx, '$F_2(x) = g\\,x + \\frac{\\rho}{2}x^2$', 540, 122, {
              size: 14.4, color: C.blueBright, align: 'left', alpha: eq1A, weight: 'bold'
            });
          }

          var sol1A = easeOutCubic(seg(p, 0.340, 0.365)) * act1Hold;
          if (sol1A > 0.01) {
            drawM(ctx, '$x^* = -\\frac{g}{\\rho} = -\\frac{0.018}{0.05} = -0.36$', 540, 172, {
              size: 14.2, color: C.blueBright, align: 'left', alpha: sol1A, weight: 'bold'
            });
          }

          var note1A = easeOutCubic(seg(p, 0.412, 0.445)) * act1Hold;
          if (note1A > 0.01) {
            drawM(ctx, '光滑谷底切线必水平', 540, 224, {
              size: 12.5, color: C.text, align: 'left', alpha: note1A
            });
            drawM(ctx, '任何非零 $g$ 都会把解推离 $0$', 540, 248, {
              size: 12.0, color: C.muted, align: 'left', alpha: note1A
            });
          }
        }

        // =====================================================================
        // ACT 2 (p = 0.480..0.740): Kink Locks Zero Until |g| > 0.05
        // =====================================================================
        if (p >= 0.480 && p < 0.740) {
          var act2In = easeOutCubic(seg(p, 0.482, 0.502));
          var act2Out = 1 - easeInOutCubic(seg(p, 0.724, 0.739));
          var act2A = act2In * act2Out;

          // Phase 2A: 0.480..0.580 fixed g=0.018 tilt; Phase 2B: 0.580..0.740 sweep
          var tiltV2 = easeInOutCubic(seg(p, 0.488, 0.526));
          var sw = evalAct2Sweep(p);
          var gV2 = p < 0.580 ? (0.018 * tiltV2) : sw.g;
          var gQ2 = p < 0.580 ? 0.018 : sw.g;
          var kinkX2 = p < 0.580 ? 0 : sw.kinkX;
          var quadX2 = p < 0.580 ? -0.36 : sw.quadX;

          // Smoothly dim BLUE parabola from 1.0 -> 0.25 at Act 2 entry, then fade to 0 at exit
          var quadGhostA = lerp(1.0, 0.25, easeInOutCubic(seg(p, 0.480, 0.502))) * act2Out;
          if (quadGhostA > 0.01) {
            ctx.save();
            ctx.globalAlpha = quadGhostA;
            drawCurveClipped(ctx, function (x) { return fQuad(x, gQ2); }, C.blue, 2.0, 1.0);
            var qpx = mapX(quadX2);
            var qpyRaw = mapY(fQuad(quadX2, gQ2));
            var qpyDraw = Math.min(PLOT_BOT - 6, qpyRaw);
            ctx.fillStyle = C.blue;
            ctx.beginPath();
            ctx.arc(qpx, qpyDraw, 4.2, 0, Math.PI * 2);
            ctx.fill();
            if (qpyRaw > PLOT_BOT - 4) {
              ctx.strokeStyle = C.blueBright;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(qpx - 4, qpyDraw + 5);
              ctx.lineTo(qpx, qpyDraw + 9);
              ctx.lineTo(qpx + 4, qpyDraw + 5);
              ctx.stroke();
            }
            ctx.restore();
          }

          // Faint dashed GOLD ghost of pure P_1(x) = rho|x| + vertical +gx arrows during initial tilt (0.486..0.550)
          var p1SupA = easeOutCubic(seg(p, 0.486, 0.500)) * (1 - easeInOutCubic(seg(p, 0.540, 0.550)));
          if (p1SupA > 0.01) {
            ctx.save();
            ctx.globalAlpha = p1SupA * 0.36;
            drawCurveClipped(ctx, function (x) { return fKink(x, 0); }, C.gold, 1.6, 1.0, [5, 4]);
            ctx.restore();
          }

          // Active GOLD V-shape F_1(x) = g*x + rho*|x| (smoothly rises from 0.24 -> 1.0 at entry)
          var vAlpha2 = lerp(0.24, 1.0, easeInOutCubic(seg(p, 0.480, 0.502)));
          ctx.save();
          ctx.globalAlpha = vAlpha2;
          drawVClipped(ctx, gV2, C.gold, 2.8);
          ctx.restore();

          // Two short vertical ORANGE superposition arrows (+gx) at x = -0.55 & x = +0.35 before slope triangles enter
          if (p1SupA > 0.01 && tiltV2 > 0.10) {
            ctx.save();
            ctx.globalAlpha = p1SupA;
            var sxL2 = mapX(-0.55);
            var syL2a = mapY(fKink(-0.55, 0));
            var syL2b = mapY(fKink(-0.55, gV2));
            if (Math.abs(syL2b - syL2a) > 6) {
              drawArrow(ctx, sxL2, syL2a, sxL2, syL2b, C.orangeBright, 1.8, 6.2);
              drawM(ctx, '$+gx$', sxL2 - 8, (syL2a + syL2b) * 0.5, {
                size: 11.4, color: C.orangeBright, align: 'right', weight: 'bold', halo: true
              });
            }
            var sxR2 = mapX(0.35);
            var syR2a = mapY(fKink(0.35, 0));
            var syR2b = mapY(fKink(0.35, gV2));
            if (Math.abs(syR2b - syR2a) > 6) {
              drawArrow(ctx, sxR2, syR2a, sxR2, syR2b, C.orangeBright, 1.8, 6.2);
              drawM(ctx, '$+gx$', sxR2 + 8, (syR2a + syR2b) * 0.5, {
                size: 11.4, color: C.orangeBright, align: 'left', weight: 'bold', halo: true
              });
            }
            ctx.restore();
          }

          // GOLD optimum dot (stays locked at (330, 300) for |g| <= 0.05; slides to -1 at g = 0.072)
          var kpx = mapX(kinkX2);
          var kpy = mapY(fKink(kinkX2, gV2));
          if (act2A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A;
            drawGlowDot(ctx, kpx, kpy, 5.6, C.gold, 0.50);
            ctx.restore();
          }

          // Impact flash at kink when g breaks past 0.05 (p = 0.678..0.698)
          var breakFlashP = seg(p, 0.678, 0.698);
          if (breakFlashP > 0.01 && breakFlashP < 0.99 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, OX, OY, 34, breakFlashP, { color: C.gold, sparks: 10 });
          }

          // Phase 2A (p = 0.551..0.584): Left & right slope triangles + uphill arrows (strictly after +gx arrows exit)
          var triA = easeOutCubic(seg(p, 0.551, 0.562)) * (1 - easeInOutCubic(seg(p, 0.574, 0.584)));
          if (triA > 0.01) {
            ctx.save();
            ctx.globalAlpha = triA;

            // Left slope triangle: x in [-0.62, -0.32], slope = -0.032
            var lx1 = -0.62;
            var lx2 = -0.32;
            var lpx1 = mapX(lx1);
            var lpy1 = mapY(fKink(lx1, 0.018));
            var lpx2 = mapX(lx2);
            var lpy2 = mapY(fKink(lx2, 0.018));

            setDashSafe(ctx, [3, 3]);
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(lpx1, lpy1);
            ctx.lineTo(lpx1, lpy2);
            ctx.lineTo(lpx2, lpy2);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Uphill arrow along left branch (away from 0, going up-left)
            drawArrow(ctx, mapX(-0.08), mapY(fKink(-0.08, 0.018)) - 14,
              mapX(-0.28), mapY(fKink(-0.28, 0.018)) - 14, C.goldBright, 1.8, 6.5);

            drawM(ctx, '$g - \\rho = -0.032$', lpx1 - 8, (lpy1 + lpy2) * 0.5 - 24, {
              size: 12.2, color: C.goldBright, align: 'left', halo: true
            });

            // Right slope triangle: x in [0.18, 0.44], slope = +0.068
            var rx1 = 0.18;
            var rx2 = 0.44;
            var rpx1 = mapX(rx1);
            var rpy1 = mapY(fKink(rx1, 0.018));
            var rpx2 = mapX(rx2);
            var rpy2 = mapY(fKink(rx2, 0.018));

            setDashSafe(ctx, [3, 3]);
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(rpx1, rpy1);
            ctx.lineTo(rpx2, rpy1);
            ctx.lineTo(rpx2, rpy2);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Uphill arrow along right branch (away from 0, going up-right)
            drawArrow(ctx, mapX(0.06), mapY(fKink(0.06, 0.018)) - 16,
              mapX(0.22), mapY(fKink(0.22, 0.018)) - 16, C.goldBright, 1.8, 6.5);

            drawM(ctx, '$g + \\rho = +0.068$', rpx2 + 8, rpy1 + 14, {
              size: 12.2, color: C.goldBright, align: 'right', halo: true
            });

            // Lock note below vertex
            drawM(ctx, '两侧皆上坡，$x^* = 0$ 锁死', OX, OY + 38, {
              size: 12.2, color: C.goldBright, align: 'center', halo: true
            });

            ctx.restore();
          }

          // Left-branch positive slope callout when g = 0.072 pushes GOLD dot to -1
          var breakLblA = easeOutCubic(seg(p, 0.684, 0.698)) * (1 - easeInOutCubic(seg(p, 0.708, 0.718)));
          if (breakLblA > 0.01) {
            drawM(ctx, '$g - \\rho = +0.022 > 0$', 146, 336, {
              size: 12.2, color: C.goldBright, align: 'left', alpha: breakLblA, halo: true
            });
            drawArrow(ctx, mapX(-0.22), mapY(fKink(-0.22, 0.072)) - 12,
              mapX(-0.62), mapY(fKink(-0.62, 0.072)) - 12, C.goldBright, 1.8, 6.5);
          }

          // Top-right formula throughout Act 2
          drawM(ctx, '总目标 $F_1(x) = g\\,x + \\rho|x|$', 540, 52, {
            size: 13.4, color: C.goldBright, align: 'left', alpha: act2A, weight: 'bold'
          });

          // Live g readout during Phase 2A (before table takes over)
          var gRead2A = easeOutCubic(seg(p, 0.492, 0.516)) * (1 - easeInOutCubic(seg(p, 0.572, 0.584)));
          if (gRead2A > 0.01) {
            drawM(ctx, '$g = 0.018 < 0.05$', 544, 84, {
              size: 13.0, color: C.orangeBright, align: 'left', alpha: gRead2A
            });
          }

          // Phase 2B (p = 0.580..0.739): 3-column aligned readout (NO table lines, NO boxes)
          var tblA = easeOutCubic(seg(p, 0.580, 0.598)) * act2Out;
          if (tblA > 0.01) {
            ctx.save();
            ctx.globalAlpha = tblA;

            var col1X = 592;
            var col2X = 684;
            var col3X = 754;
            var hdrY = 104;
            drawM(ctx, '$g$', col1X, hdrY, { size: 12.0, color: C.orangeBright, align: 'right', weight: 'bold' });
            drawM(ctx, '平方 $x^*$', col2X, hdrY, { size: 12.0, color: C.blueBright, align: 'right', weight: 'bold' });
            drawM(ctx, '尖点 $x^*$', col3X, hdrY, { size: 12.0, color: C.goldBright, align: 'right', weight: 'bold' });

            for (var ri = 0; ri < sw.visibleRows; ri++) {
              var row = SWEEP_ROWS[ri];
              var ry = 144 + ri * 36;
              var isAct = (ri === sw.activeRow);
              var rowAlpha = isAct ? 1.0 : 0.56;

              if (isAct) {
                drawGlowDot(ctx, 540, ry, 3.2, C.orange, 0.55);
              }
              drawM(ctx, row.gStr, col1X, ry, {
                size: 12.0, color: C.orangeBright, align: 'right', alpha: rowAlpha, weight: isAct ? 'bold' : 'normal'
              });
              drawM(ctx, row.qStr, col2X, ry, {
                size: 11.8, color: C.blueBright, align: 'right', alpha: rowAlpha, weight: isAct ? 'bold' : 'normal'
              });
              drawM(ctx, row.kStr, col3X, ry, {
                size: 12.0, color: C.goldBright, align: 'right', alpha: rowAlpha, weight: isAct ? 'bold' : 'normal'
              });
            }

            // Threshold summary line below table
            var isOver = (sw.g > RHO + 0.0005);
            var sumExpr = isOver
              ? '$|g| = 0.072 > 0.05 \\Rightarrow$ 离开 $0$'
              : '$|g| \\le 0.05 \\Rightarrow x^* = 0$';
            drawM(ctx, sumExpr, 754, 306, {
              size: 12.6, color: C.goldBright, align: 'right', weight: 'bold'
            });

            ctx.restore();
          }
        }

        // =====================================================================
        // ACT 3 (p = 0.740..1.000): Subgradients, Slope Axis & s66 0px Handoff
        // =====================================================================
        if (p >= 0.740) {
          // g smoothly drops from 0.018 back to 0 at start of Act 3
          var g3 = lerp(0.018, 0, easeInOutCubic(seg(p, 0.740, 0.760)));

          // Draw GOLD V-shape until closing handoff fade
          if (stageFadeOut > 0.01) {
            ctx.save();
            ctx.globalAlpha = stageFadeOut;
            drawVClipped(ctx, g3, C.gold, 2.7);
            ctx.restore();
          }

          // Supporting line fan through kink (OX, OY)
          var fanA = easeOutCubic(seg(p, 0.758, 0.788)) * stageFadeOut;
          if (fanA > 0.01) {
            ctx.save();
            ctx.globalAlpha = fanA;

            ctx.save();
            ctx.beginPath();
            ctx.rect(mapX(X_MIN), PLOT_TOP, mapX(X_MAX) - mapX(X_MIN), PLOT_BOT - PLOT_TOP);
            ctx.clip();

            ctx.fillStyle = 'rgba(247,183,49,0.065)';
            ctx.beginPath();
            ctx.moveTo(OX, OY);
            ctx.lineTo(mapX(X_MAX), mapY(0.05 * X_MAX));
            ctx.lineTo(mapX(X_MAX), mapY(-0.05 * X_MAX));
            ctx.closePath();
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(OX, OY);
            ctx.lineTo(mapX(X_MIN), mapY(-0.05 * X_MIN));
            ctx.lineTo(mapX(X_MIN), mapY(0.05 * X_MIN));
            ctx.closePath();
            ctx.fill();

            var nRays = 9;
            ctx.strokeStyle = 'rgba(247,183,49,0.22)';
            ctx.lineWidth = 1.0;
            for (var fi = 0; fi < nRays; fi++) {
              var sv = lerp(-0.05, 0.05, fi / (nRays - 1));
              ctx.beginPath();
              ctx.moveTo(mapX(X_MIN), mapY(sv * X_MIN));
              ctx.lineTo(mapX(X_MAX), mapY(sv * X_MAX));
              ctx.stroke();
            }

            var sweepPhase = seg(p, 0.760, 0.945);
            var activeSlope = 0.046 * Math.sin(sweepPhase * Math.PI * 3.4);
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(mapX(X_MIN), mapY(activeSlope * X_MIN));
            ctx.lineTo(mapX(X_MAX), mapY(activeSlope * X_MAX));
            ctx.stroke();

            ctx.restore();

            drawGlowDot(ctx, OX, OY, 4.8, C.gold, 0.45);
            ctx.restore();
          }

          // Rejected non-supporting line: slope +0.07 (MUTED dashed, pierces above right branch)
          var rejA = easeOutCubic(seg(p, 0.788, 0.810)) * (1 - easeInOutCubic(seg(p, 0.834, 0.847)));
          if (rejA > 0.01) {
            ctx.save();
            ctx.globalAlpha = rejA;

            ctx.save();
            ctx.beginPath();
            ctx.rect(mapX(X_MIN), PLOT_TOP, mapX(X_MAX) - mapX(X_MIN), PLOT_BOT - PLOT_TOP);
            ctx.clip();

            setDashSafe(ctx, [6, 4]);
            ctx.strokeStyle = C.muted;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(mapX(-0.34), mapY(0.07 * -0.34));
            ctx.lineTo(mapX(0.56), mapY(0.07 * 0.56));
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();

            var pierceX = mapX(0.44);
            var pierceY = mapY(0.07 * 0.44);
            drawRejectCross(ctx, pierceX, pierceY, 5.5, C.muted, 2.0);

            ctx.strokeStyle = 'rgba(100,116,139,0.55)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(pierceX, pierceY - 8);
            ctx.lineTo(pierceX - 18, 90);
            ctx.stroke();

            drawM(ctx, '$0.07$：穿过图像，不是次梯度', 352, 74, {
              size: 11.8, color: C.muted, align: 'left', halo: true
            });

            ctx.restore();
          }

          // Phase 3A definition (p = 0.756..0.847) — retires completely before slope axis enters at 0.848
          var def3A = easeOutCubic(seg(p, 0.756, 0.782)) * (1 - easeInOutCubic(seg(p, 0.834, 0.847)));
          if (def3A > 0.01) {
            drawM(ctx, '次梯度 $v$：', 540, 118, {
              size: 13.5, color: C.goldBright, align: 'left', alpha: def3A, weight: 'bold'
            });
            drawM(ctx, '$f(x) \\ge f(0) + v\\,x$', 540, 146, {
              size: 14.0, color: C.text, align: 'left', alpha: def3A
            });
            drawM(ctx, '对所有 $x$ 成立', 540, 172, {
              size: 12.2, color: C.muted, align: 'left', alpha: def3A
            });
          }

          // Phase 3B (p = 0.848..0.976): Vertical slope axis at x = 690
          var axis3A = easeOutCubic(seg(p, 0.848, 0.868)) * stageFadeOut;
          if (axis3A > 0.01) {
            ctx.save();
            ctx.globalAlpha = axis3A;

            drawArrow(ctx, SLOPE_AX_X, SLOPE_AX_CY + 118, SLOPE_AX_X, SLOPE_AX_CY - 126, C.axis, 1.4, 6.5);
            drawM(ctx, '斜率 $v$', SLOPE_AX_X, SLOPE_AX_CY - 144, {
              size: 12.0, color: C.muted, align: 'center'
            });

            var collectA = easeOutCubic(seg(p, 0.850, 0.875)) * (1 - easeInOutCubic(seg(p, 0.916, 0.942)));
            if (collectA > 0.01) {
              ctx.save();
              ctx.globalAlpha *= collectA * 0.34;
              setDashSafe(ctx, [3, 4]);
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(mapX(0.55), mapY(0.05 * 0.55));
              ctx.quadraticCurveTo(585, 176, SLOPE_AX_X - 10, SLOPE_AX_CY - SLOPE_HALF_H + 2);
              ctx.moveTo(mapX(0.42), mapY(-0.05 * 0.42));
              ctx.quadraticCurveTo(568, 366, SLOPE_AX_X - 10, SLOPE_AX_CY + SLOPE_HALF_H);
              ctx.stroke();
              setDashSafe(ctx, []);
              ctx.restore();
            }

            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.2;
            var sTicks = [
              { y: SLOPE_AX_CY - SLOPE_HALF_H, lbl: '$+0.05$', col: C.goldBright },
              { y: SLOPE_AX_CY, lbl: '$0$', col: C.muted },
              { y: SLOPE_AX_CY + SLOPE_HALF_H, lbl: '$-0.05$', col: C.goldBright }
            ];
            for (var sti = 0; sti < sTicks.length; sti++) {
              ctx.beginPath();
              ctx.moveTo(SLOPE_AX_X - 4, sTicks[sti].y);
              ctx.lineTo(SLOPE_AX_X + 4, sTicks[sti].y);
              ctx.stroke();
              drawM(ctx, sTicks[sti].lbl, SLOPE_AX_X + 10, sTicks[sti].y, {
                size: 11.4, color: sTicks[sti].col, align: 'left'
              });
            }

            var subLblA = easeOutCubic(seg(p, 0.852, 0.872));
            drawM(ctx, '次微分（支撑线斜率范围）', SLOPE_AX_X - 28, 104, {
              size: 11.8, color: C.text, align: 'right', alpha: subLblA, halo: true
            });
            drawM(ctx, '$\\partial(\\rho|\\cdot|)(0) = [-0.05,\\ 0.05]$', SLOPE_AX_X - 28, 128, {
              size: 13.0, color: C.goldBright, align: 'right', alpha: subLblA, weight: 'bold', halo: true
            });

            var blueDotA = easeOutCubic(seg(p, 0.880, 0.904));
            if (blueDotA > 0.01) {
              ctx.save();
              ctx.globalAlpha *= blueDotA;
              drawGlowDot(ctx, SLOPE_AX_X, SLOPE_AX_CY, 4.5, C.blue, 0.50);
              drawM(ctx, '抛物线：$\\{0\\}$', SLOPE_AX_X - 16, SLOPE_AX_CY, {
                size: 12.0, color: C.blueBright, align: 'right', halo: true
              });
              ctx.restore();
            }

            var gMarkA = easeOutCubic(seg(p, 0.932, 0.950));
            if (gMarkA > 0.01) {
              var gyMark = SLOPE_AX_CY - (0.018 / RHO) * SLOPE_HALF_H;
              ctx.save();
              ctx.globalAlpha *= gMarkA;
              drawGlowDot(ctx, SLOPE_AX_X, gyMark, 4.8, C.orange, 0.55);
              drawM(ctx, '$g = 0.018$', SLOPE_AX_X - 16, gyMark, {
                size: 12.0, color: C.orangeBright, align: 'right', weight: 'bold', halo: true
              });

              drawM(ctx, '$0 \\in g + [-\\rho, \\rho]$ 当且仅当 $|g| \\le \\rho$', 506, 386, {
                size: 12.8, color: C.goldBright, align: 'left', weight: 'bold', halo: true
              });
              ctx.restore();
            }

            ctx.restore();
          }

          // ===================================================================
          // GOLD Subdifferential Interval & Closing 0px Handoff to s66
          // Vertical at x=690, len=180px -> Horizontal at (300,230), len=240px, lw=5.0
          // NO full rotation in Scene 6 (only lays flat from vertical to horizontal)
          // ===================================================================
          var barAppear = easeOutCubic(seg(p, 0.858, 0.888));
          if (barAppear > 0.01) {
            var handoffT = easeInOutCubic(seg(p, 0.968, 0.996));
            var cx = lerp(SLOPE_AX_X, HANDOFF_CX, handoffT);
            var cy = lerp(SLOPE_AX_CY, HANDOFF_CY, handoffT);
            var halfL = lerp(SLOPE_HALF_H * barAppear, HANDOFF_HALF_W, handoffT);
            var angle = lerp(-Math.PI * 0.5, 0, handoffT);

            var dx = Math.cos(angle) * halfL;
            var dy = Math.sin(angle) * halfL;
            var xA = cx - dx;
            var yA = cy - dy;
            var xB = cx + dx;
            var yB = cy + dy;

            ctx.save();
            ctx.strokeStyle = 'rgba(247,183,49,0.28)';
            ctx.lineWidth = lerp(9.5, 11.5, handoffT);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(xA, yA);
            ctx.lineTo(xB, yB);
            ctx.stroke();

            ctx.strokeStyle = C.gold;
            ctx.lineWidth = lerp(4.2, 5.0, handoffT);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(xA, yA);
            ctx.lineTo(xB, yB);
            ctx.stroke();

            drawGlowDot(ctx, xA, yA, 4.4, C.goldBright, 0.45);
            drawGlowDot(ctx, xB, yB, 4.4, C.goldBright, 0.45);

            if (handoffT > 0.5) {
              var midA = clamp01((handoffT - 0.5) * 2);
              ctx.globalAlpha = midA;
              ctx.fillStyle = C.goldBright;
              ctx.beginPath();
              ctx.arc(cx, cy, 3.0, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.restore();
          }
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
