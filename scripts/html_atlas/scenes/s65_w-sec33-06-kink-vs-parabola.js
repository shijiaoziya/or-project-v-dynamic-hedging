/**
 * Scene 65 (#w-sec33-06-kink-vs-parabola): 一维对比：光滑二次惩罚与一次范数尖点（次梯度）
 * Section 3.4.1 — 3-Beat, 24.0s Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * 本幕核心使命：围绕总目标 J(x) = CVaR(x) + P(x) 对比光滑二次惩罚 P_2(x) = (rho/2)x^2 与
 * 一次范数尖点惩罚 P_1(x) = rho|x| 在空仓原点处的行为差异：
 *
 * Beat 1 (p = 0.00..0.34, 8.16s): 名义风险斜率 g = +0.018 与光滑二次惩罚漂移
 *   - 绘出名义 CVaR(x) 曲线，在空仓点 (0, CVaR(0)) 处拉出切线与斜率三角形，求得 g = +0.018，
 *     去常数 CVaR(0) 得相对目标 Delta J(x) approx gx + P(x)。
 *   - 展示光滑二次惩罚 P_2(x) = (rho/2)x^2：因 P_2'(0) = 0、原点切线必水平，叠加 +gx 后
 *     水平切线从 0 滑至 x* = -g/rho = -0.36，平静期仍误开 36% 空仓。
 *
 * Beat 2 (p = 0.34..0.68, 8.16s): 一次范数尖点 P_1(x) = rho|x| 与四档斜率对比
 *   - 抛物线退为淡色参照，金色 V 形 P_1(x) = rho|x| 叠加 +gx 成 Delta J_1(x) = gx + rho|x|；
 *     展示左斜率 g - rho = -0.032 < 0、右斜率 g + rho = +0.068 > 0，两侧皆上坡故 x* = 0。
 *   - 四档斜率扫描 g = 0.005 -> 0.018 -> 0.040 -> 0.072 -> 0.018，直观对比二次惩罚与一次范数。
 *
 * Beat 3 (p = 0.68..1.01, 7.68s): 次梯度支撑线与次微分死区 [-0.05, +0.05]
 *   - 绘出过原点的金色支撑线扇面 [-0.05, +0.05] 与穿过图像的反例斜率 +0.07；
 *   - 将全部支撑斜率收集到右侧斜率竖轴，对比二次惩罚次微分 {0} 与一次范数次微分 [-0.05, +0.05]，
 *     标出 g = 0.018 落入区间内部，总结 0 in g + [-rho, rho] 当且仅当 |g| <= rho。
 *
 * Registers: window.SCENE_STUDIO['w-sec33-06-kink-vs-parabola']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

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
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    text: '#e2e8f0',
    muted: '#94a3b8',
    pillBg: 'rgba(8,13,24,0.96)'
  };

  // Plot geometry (strictly clear of right HUD panel x >= 522)
  var OX = 324;
  var OY = 300;
  var SX = 252;      // 252 px per unit x -> x in [-1.0, 0.6] spans [72, 475.2]
  var SY = 4800;     // 4800 px per unit value (0.01 = 48 px)
  var RHO = 0.05;
  var X_MIN = -1.0;
  var X_MAX = 0.6;
  var PLOT_TOP = 26;
  var PLOT_BOT = 414;

  // Vertical slope axis in Beat 3
  var SLOPE_AX_X = 688;
  var SLOPE_AX_CY = 228;
  var SLOPE_HALF_H = 82; // +-0.05 -> +-82 px

  var SWEEP_ROWS = [
    { g: 0.005, gStr: '$0.005$', qStr: '$-0.10$', kStr: '$0$' },
    { g: 0.018, gStr: '$0.018$', qStr: '$-0.36$', kStr: '$0$' },
    { g: 0.040, gStr: '$0.040$', qStr: '$-0.80$', kStr: '$0$' },
    { g: 0.072, gStr: '$0.072$', qStr: '$-1.44 \\to -1$', kStr: '离开 $0$' }
  ];

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '在总目标 $J(x) = \\text{CVaR}(x) + P(x)$ 中，先测出空仓原点处的名义尾部风险斜率 $g = +0.018$。若加入光滑二次惩罚 $P_2(x) = \\frac{\\rho}{2}x^2$，由于它在原点导数为 $0$、切线完全水平，哪怕微弱噪声斜率 $g = 0.018$ 也会把最优仓位推离零点至 $x^* = -g/\\rho = -0.36$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '换用一次范数尖点惩罚 $P_1(x) = \\rho|x|$ 后，总目标 $J_1(x) = \\text{CVaR}(x) + \\rho|x|$ 在原点左右两侧的斜率分别为 $g - \\rho = -0.032 < 0$ 与 $g + \\rho = +0.068 > 0$，向左或向右迈步都严格上坡。四档斜率对比显示，只要 $|g| \\le \\rho = 0.05$，最优仓位就严格保持在 $x^* = 0$；只有危机期 $|g| = 0.072 > 0.05$ 时才离开原点建仓。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '从凸分析视角看，光滑抛物线 $P_2(x)$ 在原点处的次微分仅为单点 $\\{0\\}$，而 V 形尖点 $P_1(x)$ 在原点下方托着一整段支撑斜率区间 $[-0.05, +0.05]$（如斜率 $+0.07$ 会穿过图像，不是次梯度）。因此当且仅当 $|g| \\le \\rho$ 时满足 $0 \\in g + [-\\rho, \\rho]$，最优解严格停留在零点。'
    }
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
      ctx.setLineDash(arr || []);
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

  // ---------------------------------------------------------------------------
  // Drawing Primitives
  // ---------------------------------------------------------------------------
  function drawRoundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawPill(ctx, x, y, w, h, borderCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= a;
    drawRoundRect(ctx, x, y, w, h, 9);
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    ctx.strokeStyle = borderCol || 'rgba(148,163,184,0.38)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();
  }

  function drawDarkHalo(ctx, cx, cy, rx, ry, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    var rad = Math.max(20, rx, ry);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / rad, ry / rad);
    var grad = ctx.createRadialGradient(0, 0, rad * 0.15, 0, 0, rad);
    grad.addColorStop(0, 'rgba(6,9,16,' + (0.82 * a).toFixed(3) + ')');
    grad.addColorStop(0.65, 'rgba(6,9,16,' + (0.45 * a).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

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
      var mw = sz * 4.2;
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
      drawDarkHalo(ctx, hcx, hcy, mw * 0.62 + 14, mh * 0.65 + 12, 1.0);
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
    ctx.globalAlpha *= (haloAlpha === undefined ? 0.42 : haloAlpha);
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
    var s = size || 5.5;
    ctx.save();
    ctx.strokeStyle = color || C.crimsonBright;
    ctx.lineWidth = lw || 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - s, y - s);
    ctx.lineTo(x + s, y + s);
    ctx.moveTo(x + s, y - s);
    ctx.lineTo(x - s, y + s);
    ctx.stroke();
    ctx.restore();
  }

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
    var xEnd = X_MIN + (X_MAX - X_MIN) * frac;
    ctx.beginPath();
    for (var i = 0; i <= steps; i++) {
      var xi = X_MIN + (xEnd - X_MIN) * (i / steps);
      var px = mapX(xi);
      var py = mapY(fn(xi));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    if (dash) setDashSafe(ctx, []);
    ctx.restore();
  }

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

  function drawPlotAxes(ctx, hideZeroTick) {
    ctx.save();

    var leftX = mapX(X_MIN);   // 72
    var rightX = mapX(X_MAX);  // 475.2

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

    // Boundary x = -1 vertical line + hatching
    ctx.strokeStyle = 'rgba(100,116,139,0.58)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(leftX, 38);
    ctx.lineTo(leftX, 410);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(100,116,139,0.28)';
    ctx.lineWidth = 1.0;
    for (var hy = 46; hy <= 402; hy += 12) {
      ctx.beginPath();
      ctx.moveTo(leftX, hy);
      ctx.lineTo(leftX - 9, hy + 8);
      ctx.stroke();
    }
    drawM(ctx, '$x = -1$', leftX - 2, 26, {
      size: 11, color: C.muted, align: 'center', baseline: 'middle'
    });

    // Horizontal x-axis and vertical axis
    drawArrow(ctx, leftX - 6, OY, rightX + 16, OY, C.axis, 1.25, 6.2);
    drawArrow(ctx, OX, 408, OX, 38, C.axis, 1.25, 6.2);

    drawM(ctx, '$x$', rightX + 22, OY, {
      size: 12.5, color: C.muted, align: 'left', baseline: 'middle'
    });
    drawM(ctx, '$\\Delta J(x)$', OX, 26, {
      size: 12.2, color: C.muted, align: 'center', baseline: 'middle'
    });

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

  // Evaluate Beat 2 4-level sweep over p in [0.495, 0.680]
  function evalBeat2Sweep(p) {
    var g = 0.018;
    var activeRow = -1;
    var visibleRows = 0;
    var kinkX = 0;

    if (p < 0.495) {
      g = 0.018;
      activeRow = -1;
      visibleRows = 0;
    } else if (p < 0.530) {
      g = lerp(0.018, 0.005, easeInOutCubic(seg(p, 0.495, 0.510)));
      activeRow = 0;
      visibleRows = 1;
    } else if (p < 0.565) {
      g = lerp(0.005, 0.018, easeInOutCubic(seg(p, 0.530, 0.545)));
      activeRow = 1;
      visibleRows = 2;
    } else if (p < 0.600) {
      g = lerp(0.018, 0.040, easeInOutCubic(seg(p, 0.565, 0.580)));
      activeRow = 2;
      visibleRows = 3;
    } else if (p < 0.642) {
      g = lerp(0.040, 0.072, easeInOutCubic(seg(p, 0.600, 0.616)));
      activeRow = 3;
      visibleRows = 4;
      kinkX = lerp(0, -1.0, easeOutCubic(seg(p, 0.608, 0.626)));
    } else {
      g = lerp(0.072, 0.018, easeInOutCubic(seg(p, 0.642, 0.658)));
      activeRow = 1;
      visibleRows = 4;
      kinkX = lerp(-1.0, 0, easeInOutCubic(seg(p, 0.642, 0.658)));
    }

    var quadUnconstrained = -g / RHO;
    return {
      g: g,
      activeRow: activeRow,
      visibleRows: visibleRows,
      kinkX: kinkX,
      quadX: Math.max(-1.0, quadUnconstrained)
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
      draw: function (ctx, w, h, _t, p, st) {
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
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        var hideZeroTick = (p >= 0.165 && p < 0.340);
        drawPlotAxes(ctx, hideZeroTick);

        // =====================================================================
        // BEAT 1 (p = 0.000..0.340): Nominal CVaR slope g = +0.018 & Smooth P_2 Drift
        // =====================================================================
        if (p < 0.340) {
          // Phase 1A (0.000..0.155): Derive g = +0.018 from nominal CVaR(x)
          var cvarDraw = easeOutCubic(seg(p, 0.005, 0.048));
          var cvarFade = 1 - easeInOutCubic(seg(p, 0.120, 0.145));
          if (cvarDraw > 0.01 && cvarFade > 0.01) {
            ctx.save();
            ctx.globalAlpha = cvarFade;
            drawCurveClipped(ctx, cvarPlot, C.cyan, 2.6, cvarDraw);

            drawM(ctx, '$\\text{CVaR}(x)$', 102, 166, {
              size: 13.0, color: C.cyanBright, align: 'left', weight: 'bold', halo: true
            });

            var pt0A = easeOutCubic(seg(p, 0.025, 0.055));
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
              drawM(ctx, '空仓 $(0,\\ \\text{CVaR}(0))$', OX - 14, 166, {
                size: 11.6, color: C.cyanBright, align: 'right', halo: true
              });
              drawM(ctx, '做空 ($x < 0$)', 194, 342, {
                size: 11.4, color: C.cyanBright, align: 'center'
              });
              drawM(ctx, '做多 ($x > 0$)', 410, 342, {
                size: 11.4, color: C.orangeBright, align: 'center'
              });
              ctx.restore();
            }
            ctx.restore();
          }

          // Orange tangent at (0, CVaR(0)) -> slope triangle -> drops to y = gx
          var tanIn = easeOutCubic(seg(p, 0.045, 0.068));
          if (tanIn > 0.01) {
            var dropT = easeInOutCubic(seg(p, 0.118, 0.150));
            var curOff = lerp(0.022, 0.0, dropT);
            var gxCarryA = lerp(1.0, 0.36, easeInOutCubic(seg(p, 0.245, 0.295)));

            ctx.save();
            ctx.globalAlpha = tanIn * gxCarryA;
            var useDash = dropT > 0.25 ? [6, 4] : null;
            drawLinearClipped(ctx, curOff, 0.018, lerp(-0.46, -0.75, dropT), 0.60, C.orange, 2.0, useDash);
            ctx.restore();

            // Slope triangle during 0.055..0.135
            var triFade = 1 - easeInOutCubic(seg(p, 0.118, 0.136));
            var probeT = easeInOutCubic(seg(p, 0.055, 0.090));
            if (probeT > 0.01 && triFade > 0.01) {
              var xProbe = 0.50 * probeT;
              var py0 = mapY(0.022);
              var pxP = mapX(xProbe);
              var pyP = mapY(0.022 + 0.018 * xProbe);

              ctx.save();
              ctx.globalAlpha = triFade;
              setDashSafe(ctx, [4, 3]);
              ctx.strokeStyle = C.orangeBright;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(OX, py0);
              ctx.lineTo(pxP, py0);
              ctx.lineTo(pxP, pyP);
              ctx.stroke();
              setDashSafe(ctx, []);
              drawGlowDot(ctx, pxP, pyP, 4.4, C.orangeBright, 0.50);

              var triLblA = easeOutCubic(seg(p, 0.072, 0.094));
              if (triLblA > 0.01) {
                drawM(ctx, '$\\Delta x = +0.5$', 388, py0 + 18, {
                  size: 11.4, color: C.orangeBright, align: 'center', alpha: triLblA, halo: true
                });
                drawM(ctx, '$\\Delta\\text{CVaR} = +0.009$', pxP - 6, pyP - 16, {
                  size: 11.2, color: C.orangeBright, align: 'right', alpha: triLblA, halo: true
                });
                drawM(ctx, '斜率 $g = +0.018$', 404, 102, {
                  size: 12.2, color: C.orangeBright, align: 'center', alpha: triLblA, weight: 'bold', halo: true
                });
              }
              ctx.restore();
            }
          }

          // Phase 1B (0.145..0.340): Compare P_1 (faint gold ref) vs P_2 (blue parabola) drifting to -0.36
          var quadDraw = easeOutCubic(seg(p, 0.148, 0.195));
          var tilt1 = easeInOutCubic(seg(p, 0.200, 0.275));
          var g1 = 0.018 * tilt1;

          // Faint GOLD reference P_1(x) = rho|x|
          var vRefA = easeOutCubic(seg(p, 0.140, 0.175)) * 0.26;
          if (vRefA > 0.01) {
            ctx.save();
            ctx.globalAlpha = vRefA;
            drawVClipped(ctx, 0, C.gold, 2.2);
            ctx.restore();
          }

          // Ghost dashed pure P_2(x) during tilt
          if (tilt1 > 0.05) {
            ctx.save();
            ctx.globalAlpha = 0.34 * easeOutCubic(seg(p, 0.200, 0.230));
            drawCurveClipped(ctx, function (x) { return fQuad(x, 0); }, C.blue, 1.5, 1.0, [5, 4]);
            ctx.restore();
          }

          // Active BLUE parabola Delta J_2(x) = gx + (rho/2)x^2
          if (quadDraw > 0.01) {
            drawCurveClipped(ctx, function (x) { return fQuad(x, g1); }, C.blueBright, 2.8, quadDraw);
          }

          // Horizontal tangent sliding smoothly from 0 to x* = -0.36
          var tanA1 = easeOutCubic(seg(p, 0.180, 0.210));
          if (tanA1 > 0.01) {
            var xMin1 = -g1 / RHO;
            var pxMin1 = mapX(xMin1);
            var pyMin1 = mapY(fQuad(xMin1, g1));

            ctx.save();
            ctx.globalAlpha = tanA1;
            if (tilt1 > 0.05) {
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

            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 2.0;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(pxMin1 - 48, pyMin1);
            ctx.lineTo(pxMin1 + 48, pyMin1);
            ctx.stroke();

            drawGlowDot(ctx, pxMin1, pyMin1, 5.2, C.blue, 0.50);
            var hTanExpr = '水平切线（斜率 $0$）';
            var hTanW = 114;
            if (typeof root.measureMath === 'function') {
              var hTanM = root.measureMath(ctx, hTanExpr, { size: 11.4 });
              if (hTanM && isFinite(hTanM.width) && hTanM.width > 0) {
                hTanW = hTanM.width;
              }
            }
            var hPillX = pxMin1 + 10;
            var hPillY = pyMin1 + 24;
            var hPillW = hTanW + 16;
            var hPillH = 24;
            drawPill(ctx, hPillX, hPillY, hPillW, hPillH, 'rgba(96,165,250,0.48)', 1.0);
            drawM(ctx, hTanExpr, hPillX + hPillW * 0.5, hPillY + hPillH * 0.5, {
              size: 11.4, color: C.blueBright, align: 'center'
            });

            var xTagA = easeOutCubic(seg(p, 0.250, 0.285));
            if (xTagA > 0.01) {
              drawM(ctx, '$x^* = -0.36$', pxMin1, OY - 26, {
                size: 12.6, color: C.blueBright, align: 'center', alpha: xTagA, weight: 'bold', halo: true
              });
            }
            ctx.restore();
          }

          // Opaque dark HUD pill drawn LAST on right panel
          var hud1A = easeOutCubic(seg(p, 0.040, 0.085));
          if (hud1A > 0.01) {
            drawPill(ctx, 522, 42, 238, 250, 'rgba(96,165,250,0.52)', hud1A);
            drawM(ctx, '$J(x) = \\text{CVaR}(x) + P(x)$', 641, 68, {
              size: 13.0, color: C.text, align: 'center', alpha: hud1A, weight: 'bold'
            });
            drawM(ctx, '原点斜率 $g = +0.018$', 641, 98, {
              size: 12.6, color: C.orangeBright, align: 'center', alpha: hud1A, weight: 'bold'
            });

            var p2HudA = easeOutCubic(seg(p, 0.160, 0.200)) * hud1A;
            if (p2HudA > 0.01) {
              drawM(ctx, '二次惩罚：$P_2(x) = \\frac{\\rho}{2}x^2$', 641, 138, {
                size: 12.6, color: C.blueBright, align: 'center', alpha: p2HudA, weight: 'bold'
              });
              drawM(ctx, '$\\Delta J_2(x) \\approx g\\,x + \\frac{\\rho}{2}x^2$', 641, 172, {
                size: 12.6, color: C.text, align: 'center', alpha: p2HudA
              });
              var solA = easeOutCubic(seg(p, 0.235, 0.275)) * hud1A;
              drawM(ctx, '$x^* = -\\frac{g}{\\rho} = -0.36$', 641, 212, {
                size: 13.8, color: C.blueBright, align: 'center', alpha: solA, weight: 'bold'
              });
              drawM(ctx, '原点导数 $P_2\'(0)=0$，微弱噪声即漂移', 641, 256, {
                size: 11.4, color: C.muted, align: 'center', alpha: solA
              });
            }
          }
        }

        // =====================================================================
        // BEAT 2 (p = 0.340..0.680): Kink P_1(x) = rho|x| & 4-Level Sweep
        // =====================================================================
        else if (p < 0.680) {
          var tiltV2 = easeInOutCubic(seg(p, 0.348, 0.398));
          var sw = evalBeat2Sweep(p);
          var gV2 = p < 0.495 ? (0.018 * tiltV2) : sw.g;
          var gQ2 = p < 0.495 ? 0.018 : sw.g;
          var kinkX2 = p < 0.495 ? 0 : sw.kinkX;
          var quadX2 = p < 0.495 ? -0.36 : sw.quadX;

          // Dimmed BLUE parabola reference
          ctx.save();
          ctx.globalAlpha = 0.26;
          drawCurveClipped(ctx, function (x) { return fQuad(x, gQ2); }, C.blue, 2.0, 1.0);
          var qpx = mapX(quadX2);
          var qpyDraw = Math.min(PLOT_BOT - 6, mapY(fQuad(quadX2, gQ2)));
          ctx.fillStyle = C.blue;
          ctx.beginPath();
          ctx.arc(qpx, qpyDraw, 4.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Faint dashed pure P_1(x) during initial tilt
          var p1GhostA = easeOutCubic(seg(p, 0.346, 0.368)) * (1 - easeInOutCubic(seg(p, 0.480, 0.495)));
          if (p1GhostA > 0.01) {
            ctx.save();
            ctx.globalAlpha = p1GhostA * 0.32;
            drawCurveClipped(ctx, function (x) { return fKink(x, 0); }, C.gold, 1.6, 1.0, [5, 4]);
            ctx.restore();
          }

          // Active GOLD V-shape Delta J_1(x) = g*x + rho*|x|
          drawVClipped(ctx, gV2, C.gold, 2.8);

          // GOLD optimum dot
          var kpx = mapX(kinkX2);
          var kpy = mapY(fKink(kinkX2, gV2));
          drawGlowDot(ctx, kpx, kpy, 5.6, C.goldBright, 0.52);

          // Impact flash when g = 0.072 exceeds 0.05
          var breakFlashP = seg(p, 0.606, 0.628);
          if (breakFlashP > 0.01 && breakFlashP < 0.99 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, OX, OY, 34, breakFlashP, { color: C.gold, sparks: 10 });
          }

          // Left & right slope triangles during 0.405..0.495
          var triA = easeOutCubic(seg(p, 0.405, 0.425)) * (1 - easeInOutCubic(seg(p, 0.482, 0.495)));
          if (triA > 0.01) {
            ctx.save();
            ctx.globalAlpha = triA;

            var lpx1 = mapX(-0.62), lpy1 = mapY(fKink(-0.62, 0.018));
            var lpx2 = mapX(-0.32), lpy2 = mapY(fKink(-0.32, 0.018));
            setDashSafe(ctx, [3, 3]);
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(lpx1, lpy1);
            ctx.lineTo(lpx1, lpy2);
            ctx.lineTo(lpx2, lpy2);
            ctx.stroke();
            setDashSafe(ctx, []);

            drawArrow(ctx, mapX(-0.08), mapY(fKink(-0.08, 0.018)) - 14,
              mapX(-0.28), mapY(fKink(-0.28, 0.018)) - 14, C.goldBright, 1.8, 6.5);
            drawM(ctx, '$g - \\rho = -0.032 < 0$', lpx1 - 6, (lpy1 + lpy2) * 0.5 - 24, {
              size: 11.8, color: C.goldBright, align: 'left', halo: true
            });

            var rpx1 = mapX(0.18), rpy1 = mapY(fKink(0.18, 0.018));
            var rpx2 = mapX(0.44), rpy2 = mapY(fKink(0.44, 0.018));
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(rpx1, rpy1);
            ctx.lineTo(rpx2, rpy1);
            ctx.lineTo(rpx2, rpy2);
            ctx.stroke();
            setDashSafe(ctx, []);

            drawArrow(ctx, mapX(0.06), mapY(fKink(0.06, 0.018)) - 16,
              mapX(0.22), mapY(fKink(0.22, 0.018)) - 16, C.goldBright, 1.8, 6.5);
            drawM(ctx, '$g + \\rho = +0.068 > 0$', rpx2 + 6, rpy1 + 14, {
              size: 11.8, color: C.goldBright, align: 'right', halo: true
            });

            drawM(ctx, '两侧皆上坡，最优解停在 $x^* = 0$', OX, OY + 38, {
              size: 12.2, color: C.goldBright, align: 'center', halo: true
            });
            ctx.restore();
          }

          // Breakaway note at g = 0.072
          var breakLblA = easeOutCubic(seg(p, 0.614, 0.626)) * (1 - easeInOutCubic(seg(p, 0.638, 0.648)));
          if (breakLblA > 0.01) {
            drawM(ctx, '$g - \\rho = +0.022 > 0$', 146, 338, {
              size: 12.0, color: C.goldBright, align: 'left', alpha: breakLblA, halo: true
            });
            drawArrow(ctx, mapX(-0.22), mapY(fKink(-0.22, 0.072)) - 12,
              mapX(-0.62), mapY(fKink(-0.62, 0.072)) - 12, C.goldBright, 1.8, 6.5);
          }

          // Right opaque dark HUD pill drawn LAST
          drawPill(ctx, 514, 38, 248, 304, 'rgba(247,183,49,0.55)', 1.0);
          drawM(ctx, '$J_1(x) = \\text{CVaR}(x) + \\rho|x|$', 638, 64, {
            size: 12.8, color: C.goldBright, align: 'center', weight: 'bold'
          });
          drawM(ctx, '$\\Delta J_1(x) \\approx g\\,x + \\rho|x|\\ (\\rho = 0.05)$', 638, 92, {
            size: 11.8, color: C.text, align: 'center'
          });

          if (p < 0.495) {
            drawM(ctx, '平静期斜率 $g = 0.018 < 0.05$', 638, 138, {
              size: 12.4, color: C.orangeBright, align: 'center', weight: 'bold'
            });
            drawM(ctx, '左斜率 $g - \\rho = -0.032 < 0$', 638, 178, {
              size: 12.2, color: C.goldBright, align: 'center'
            });
            drawM(ctx, '右斜率 $g + \\rho = +0.068 > 0$', 638, 210, {
              size: 12.2, color: C.goldBright, align: 'center'
            });
            drawM(ctx, '左右皆上坡 $\\Rightarrow x^* = 0$', 638, 260, {
              size: 13.0, color: C.emeraldBright, align: 'center', weight: 'bold'
            });
          } else {
            var col1X = 576;
            var col2X = 674;
            var col3X = 748;
            var hdrY = 126;
            drawM(ctx, '$g$', col1X, hdrY, { size: 11.8, color: C.orangeBright, align: 'right', weight: 'bold' });
            drawM(ctx, '二次 $x^*$', col2X, hdrY, { size: 11.8, color: C.blueBright, align: 'right', weight: 'bold' });
            drawM(ctx, '尖点 $x^*$', col3X, hdrY, { size: 11.8, color: C.goldBright, align: 'right', weight: 'bold' });

            for (var ri = 0; ri < sw.visibleRows; ri++) {
              var row = SWEEP_ROWS[ri];
              var ry = 160 + ri * 34;
              var isAct = (ri === sw.activeRow);
              var rowAlpha = isAct ? 1.0 : 0.58;
              if (isAct) {
                drawGlowDot(ctx, 528, ry, 3.2, C.orange, 0.55);
              }
              drawM(ctx, row.gStr, col1X, ry, {
                size: 11.8, color: C.orangeBright, align: 'right', alpha: rowAlpha, weight: isAct ? 'bold' : 'normal'
              });
              drawM(ctx, row.qStr, col2X, ry, {
                size: 11.4, color: C.blueBright, align: 'right', alpha: rowAlpha, weight: isAct ? 'bold' : 'normal'
              });
              drawM(ctx, row.kStr, col3X, ry, {
                size: 11.8, color: C.goldBright, align: 'right', alpha: rowAlpha, weight: isAct ? 'bold' : 'normal'
              });
            }

            var isOver = (sw.g > RHO + 0.0005);
            var sumExpr = isOver
              ? '$|g| = 0.072 > 0.05 \\Rightarrow$ 离开 $0$'
              : '$|g| \\le 0.05 \\Rightarrow x^* = 0$';
            drawM(ctx, sumExpr, 638, 314, {
              size: 12.6, color: isOver ? C.orangeBright : C.emeraldBright, align: 'center', weight: 'bold'
            });
          }
        }

        // =====================================================================
        // BEAT 3 (p = 0.680..1.010): Subgradients, Slope Axis & Final Summary
        // =====================================================================
        else {
          var g3 = lerp(0.018, 0, easeInOutCubic(seg(p, 0.680, 0.710)));
          drawVClipped(ctx, g3, C.gold, 2.7);

          // Supporting line fan through kink (OX, OY)
          var fanA = easeOutCubic(seg(p, 0.700, 0.740));
          if (fanA > 0.01) {
            ctx.save();
            ctx.globalAlpha = fanA;
            ctx.save();
            ctx.beginPath();
            ctx.rect(mapX(X_MIN), PLOT_TOP, mapX(X_MAX) - mapX(X_MIN), PLOT_BOT - PLOT_TOP);
            ctx.clip();

            ctx.fillStyle = 'rgba(247,183,49,0.075)';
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

            ctx.strokeStyle = 'rgba(247,183,49,0.24)';
            ctx.lineWidth = 1.0;
            for (var fi = 0; fi < 9; fi++) {
              var sv = lerp(-0.05, 0.05, fi / 8);
              ctx.beginPath();
              ctx.moveTo(mapX(X_MIN), mapY(sv * X_MIN));
              ctx.lineTo(mapX(X_MAX), mapY(sv * X_MAX));
              ctx.stroke();
            }

            var sweepPhase = seg(p, 0.705, 0.960);
            var activeSlope = 0.046 * Math.sin(sweepPhase * Math.PI * 3.0);
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(mapX(X_MIN), mapY(activeSlope * X_MIN));
            ctx.lineTo(mapX(X_MAX), mapY(activeSlope * X_MAX));
            ctx.stroke();
            ctx.restore();

            drawGlowDot(ctx, OX, OY, 4.8, C.goldBright, 0.45);
            ctx.restore();
          }

          // Rejected non-supporting line: slope +0.07 (visible 0.735..0.818)
          var rejA = easeOutCubic(seg(p, 0.735, 0.760)) * (1 - easeInOutCubic(seg(p, 0.802, 0.818)));
          if (rejA > 0.01) {
            ctx.save();
            ctx.globalAlpha = rejA;
            ctx.save();
            ctx.beginPath();
            ctx.rect(mapX(X_MIN), PLOT_TOP, mapX(X_MAX) - mapX(X_MIN), PLOT_BOT - PLOT_TOP);
            ctx.clip();

            setDashSafe(ctx, [6, 4]);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.9;
            ctx.beginPath();
            ctx.moveTo(mapX(-0.34), mapY(0.07 * -0.34));
            ctx.lineTo(mapX(0.56), mapY(0.07 * 0.56));
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();

            var pierceX = mapX(0.44);
            var pierceY = mapY(0.07 * 0.44);
            drawRejectCross(ctx, pierceX, pierceY, 5.5, C.crimsonBright, 2.0);

            drawPill(ctx, 250, 48, 224, 30, 'rgba(239,83,80,0.62)', 1.0);
            drawM(ctx, '斜率 $+0.07$ 穿过图像，不是次梯度', 362, 63, {
              size: 11.4, color: C.crimsonBright, align: 'center', weight: 'bold'
            });
            ctx.restore();
          }

          // Early Beat 3 subgradient definition pill (0.700..0.818)
          var def3A = easeOutCubic(seg(p, 0.700, 0.735)) * (1 - easeInOutCubic(seg(p, 0.802, 0.818)));
          if (def3A > 0.01) {
            drawPill(ctx, 518, 108, 240, 126, 'rgba(247,183,49,0.52)', def3A);
            drawM(ctx, '次梯度 $v$ 支撑不等式', 638, 134, {
              size: 12.8, color: C.goldBright, align: 'center', alpha: def3A, weight: 'bold'
            });
            drawM(ctx, '$P_1(x) \\ge P_1(0) + v\\,x$', 638, 170, {
              size: 13.8, color: C.text, align: 'center', alpha: def3A
            });
            drawM(ctx, '对所有 $x$ 恒成立 $\\Rightarrow v \\in [-\\rho, \\rho]$', 638, 206, {
              size: 11.4, color: C.muted, align: 'center', alpha: def3A
            });
          }

          // Vertical slope axis (0.820..1.000, held cleanly at end of Beat 3)
          var axis3A = easeOutCubic(seg(p, 0.820, 0.855));
          if (axis3A > 0.01) {
            ctx.save();
            ctx.globalAlpha = axis3A;

            // Top header pill strictly above slope axis
            drawPill(ctx, 502, 26, 258, 62, 'rgba(247,183,49,0.55)', 1.0);
            drawM(ctx, '次微分（全部支撑斜率集合）', 631, 45, {
              size: 11.6, color: C.text, align: 'center'
            });
            drawM(ctx, '$\\partial(\\rho|\\cdot|)(0) = [-0.05,\\ +0.05]$', 631, 70, {
              size: 12.6, color: C.goldBright, align: 'center', weight: 'bold'
            });

            // Vertical slope axis at x = 688
            drawArrow(ctx, SLOPE_AX_X, SLOPE_AX_CY + 106, SLOPE_AX_X, SLOPE_AX_CY - 110, C.axis, 1.4, 6.5);
            drawM(ctx, '斜率 $v$', SLOPE_AX_X, SLOPE_AX_CY - 122, {
              size: 11.5, color: C.muted, align: 'center'
            });

            // GOLD subdifferential bar [-0.05, +0.05]
            var barGrow = easeOutCubic(seg(p, 0.835, 0.880));
            var halfL = SLOPE_HALF_H * barGrow;
            ctx.strokeStyle = 'rgba(247,183,49,0.28)';
            ctx.lineWidth = 10.0;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(SLOPE_AX_X, SLOPE_AX_CY - halfL);
            ctx.lineTo(SLOPE_AX_X, SLOPE_AX_CY + halfL);
            ctx.stroke();

            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.moveTo(SLOPE_AX_X, SLOPE_AX_CY - halfL);
            ctx.lineTo(SLOPE_AX_X, SLOPE_AX_CY + halfL);
            ctx.stroke();
            drawGlowDot(ctx, SLOPE_AX_X, SLOPE_AX_CY - halfL, 4.4, C.goldBright, 0.45);
            drawGlowDot(ctx, SLOPE_AX_X, SLOPE_AX_CY + halfL, 4.4, C.goldBright, 0.45);

            // Ticks on right of slope axis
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
                size: 11.2, color: sTicks[sti].col, align: 'left'
              });
            }

            // BLUE single point {0} for smooth parabola P_2
            var blueDotA = easeOutCubic(seg(p, 0.870, 0.900));
            if (blueDotA > 0.01) {
              ctx.save();
              ctx.globalAlpha *= blueDotA;
              drawGlowDot(ctx, SLOPE_AX_X, SLOPE_AX_CY, 4.6, C.blue, 0.55);
              drawM(ctx, '二次 $P_2$：$\\{0\\}$', SLOPE_AX_X - 16, SLOPE_AX_CY, {
                size: 12.0, color: C.blueBright, align: 'right', halo: true
              });
              ctx.restore();
            }

            // ORANGE g = 0.018 falling strictly inside [-0.05, +0.05]
            var gMarkA = easeOutCubic(seg(p, 0.905, 0.940));
            if (gMarkA > 0.01) {
              var gyMark = SLOPE_AX_CY - (0.018 / RHO) * SLOPE_HALF_H;
              ctx.save();
              ctx.globalAlpha *= gMarkA;
              drawGlowDot(ctx, SLOPE_AX_X, gyMark, 4.8, C.orange, 0.60);
              drawM(ctx, '$g = 0.018$', SLOPE_AX_X - 16, gyMark, {
                size: 12.0, color: C.orangeBright, align: 'right', weight: 'bold', halo: true
              });

              // Bottom-right opaque dark summary pill drawn LAST
              drawPill(ctx, 496, 362, 266, 48, 'rgba(52,211,153,0.62)', 1.0);
              drawM(ctx, '$0 \\in g + [-\\rho,\\ \\rho]$ 当且仅当 $|g| \\le \\rho$', 629, 386, {
                size: 12.4, color: C.emeraldBright, align: 'center', weight: 'bold'
              });
              ctx.restore();
            }

            ctx.restore();
          }
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
