/**
 * Scene 6 (#w-sec33-06-kink-vs-parabola): 一维对比：平方惩罚必漂移，绝对值尖点锁零（次梯度）
 * Section 3.3 Unified Master Script — 3-Act, 24.0s 3Blue1Brown Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * 本幕唯一使命：光滑的谷底切线必须水平，所以任何非零 g 都会把解推离零点；
 * V 形尖点下方有一整把支撑斜率 [-0.05, 0.05]，所以只要 |g| <= 0.05，解就锁在 0。
 *
 * Act 1 (p = 0.00..0.33, 7.92s): 光滑谷底：切线水平
 *   - Opens seamlessly from Scene 5 handoff (GOLD V-shape y = 0.05|x|, vertex (330, 300),
 *     x-scale 260 px/unit, y-scale 5000 px/unit).
 *   - BLUE smooth quadratic penalty (rho/2)x^2 appears beside GOLD V-shape with horizontal
 *     tangent (slope 0) at x = 0.
 *   - ORANGE marginal tail risk g = 0.018 tilts parabola to F_2(x) = gx + (rho/2)x^2;
 *     BLUE minimum glides from 0 to x* = -g/rho = -0.36 while its tangent stays strictly flat.
 *
 * Act 2 (p = 0.33..0.66, 7.92s): 尖点：两侧都是上坡
 *   - Parabola dims to 0.25 alpha; GOLD V-shape tilts to F_1(x) = gx + rho|x| while its
 *     minimum stays locked at x* = 0; left/right slope triangles show g - rho = -0.032 and
 *     g + rho = +0.068 with uphill arrows pointing away from 0.
 *   - Sweeps g = 0.005 -> 0.018 -> 0.040 -> 0.072 with clean 3-column readout (no borders):
 *     quadratic drifts (-0.10, -0.36, -0.80, -1.44 -> -1) while kink locks at 0 until
 *     g = 0.072 > 0.05 flips the left slope to +0.022 and releases x* to boundary -1.
 *   - Returns to g = 0.018 for a breathing frame before Act 3.
 *
 * Act 3 (p = 0.66..1.00, 8.16s): 次梯度：托得住图像的支撑线
 *   - g returns to 0; a sweeping GOLD fan of supporting lines v in [-0.05, 0.05] rests
 *     beneath the kink while a REJECT-styled dashed line (slope 0.07, MUTED) pierces above.
 *   - Supporting slopes collect onto the vertical slope axis at x = 690 (length 180 px)
 *     forming GOLD interval [-0.05, 0.05] vs BLUE singleton {0}, with ORANGE g = 0.018 inside
 *     and optimality condition 0 in g + [-rho, rho] iff |g| <= rho.
 *   - Closing 0.8s handoff: GOLD interval translates from x = 690 to (300, 230), lays flat
 *     horizontally (no spin rotation), and scales from 180 px to 240 px for Scene 7.
 *
 * Registers: window.SCENE_STUDIO['w-sec33-06-kink-vs-parabola']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  // Visual Bible exact palette (strict 1-to-1 mathematical object color mapping)
  var C = {
    bg: '#060910',
    axis: 'rgba(148,163,184,0.48)',
    grid: 'rgba(148,163,184,0.08)',
    gold: '#f7b731',
    goldBright: '#fde68a',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  // Plot geometry (exact handoff coordinates from Scene 5)
  var OX = 330;
  var OY = 300;
  var SX = 260;      // 260 px per unit x
  var SY = 5000;     // 5000 px per unit function value (0.01 = 50 px)
  var RHO = 0.05;
  var X_MIN = -1.0;
  var X_MAX = 0.6;
  var PLOT_TOP = 24;
  var PLOT_BOT = 418;

  // Vertical slope axis in Act 3 (exact handoff source to Scene 7)
  var SLOPE_AX_X = 690;
  var SLOPE_AX_CY = 230;
  var SLOPE_HALF_H = 90; // +-0.05 -> +-90 px (180 px total)

  // Closing handoff target (Scene 7 opening frame)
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
    { p0: 0.00, p1: 0.12, text: '一维对比：平方惩罚 $\\frac{\\rho}{2}x^2$ 在原点光滑，切线斜率为 0；$\\rho|x|$ 在原点有一个尖点。' },
    { p0: 0.12, p1: 0.33, text: '加上很弱的尾部信号 $g = 0.018$：光滑谷底必须切线水平，最优点被推到 $-0.36$。' },
    { p0: 0.33, p1: 0.46, text: '尖点两侧斜率为 $-0.032$ 和 $+0.068$，向哪边走都是上坡，最优点留在 0。' },
    { p0: 0.46, p1: 0.66, text: '只要 $|g| \\le 0.05$ 就锁在零点；$g = 0.072$ 超过 $0.05$，才离开零点。' },
    { p0: 0.66, p1: 0.80, text: '次梯度：一条过尖点、始终不高于函数图像的支撑线的斜率。' },
    { p0: 0.80, p1: 0.92, text: '所有次梯度组成次微分 $[-0.05, 0.05]$；光滑抛物线只有一个斜率 $\\{0\\}$。' },
    { p0: 0.92, p1: 1.01, text: '最优性条件：$0 \\in g + [-\\rho, \\rho]$，即 $|g| \\le \\rho$。只有尖点才托得住零仓位。' }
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

  // Draw plot axes, faint grid, and x = -1 boundary hatch
  function drawPlotAxes(ctx, alpha, hideZeroTick) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    var leftX = mapX(X_MIN);   // 70
    var rightX = mapX(X_MAX);  // 486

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

    // Horizontal x-axis and vertical f(x)-axis
    drawArrow(ctx, leftX - 6, OY, rightX + 16, OY, C.axis, 1.3, 6.5);
    drawArrow(ctx, OX, 410, OX, 38, C.axis, 1.3, 6.5);

    drawM(ctx, '$x$', rightX + 22, OY, {
      size: 12.5, color: C.muted, align: 'left', baseline: 'middle'
    });
    drawM(ctx, '$f(x)$', OX, 27, {
      size: 12.5, color: C.muted, align: 'center', baseline: 'middle'
    });

    // Axis ticks (-1, -0.5, 0, 0.5)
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

  // Evaluate Act 2 sweep state for p in [0.450, 0.660]
  function evalAct2Sweep(p) {
    // 4 stages: 0.005 (0.455..0.495), 0.018 (0.495..0.535), 0.040 (0.535..0.575),
    // 0.072 (0.575..0.625), then smoothly back to 0.018 (0.625..0.640) + hold to 0.660.
    var g = 0.018;
    var activeRow = -1;
    var visibleRows = 0;
    var kinkX = 0;

    if (p < 0.455) {
      g = 0.018;
      activeRow = -1;
      visibleRows = 0;
    } else if (p < 0.495) {
      g = lerp(0.018, 0.005, easeInOutCubic(seg(p, 0.455, 0.468)));
      activeRow = 0;
      visibleRows = 1;
    } else if (p < 0.535) {
      g = lerp(0.005, 0.018, easeInOutCubic(seg(p, 0.495, 0.508)));
      activeRow = 1;
      visibleRows = 2;
    } else if (p < 0.575) {
      g = lerp(0.018, 0.040, easeInOutCubic(seg(p, 0.535, 0.548)));
      activeRow = 2;
      visibleRows = 3;
    } else if (p < 0.625) {
      var u3 = easeInOutCubic(seg(p, 0.575, 0.592));
      g = lerp(0.040, 0.072, u3);
      activeRow = 3;
      visibleRows = 4;
      // Kink breaks away once g exceeds 0.05
      var slideFrac = easeOutCubic(seg(p, 0.583, 0.602));
      kinkX = lerp(0, -1.0, slideFrac);
    } else {
      var uBack = easeInOutCubic(seg(p, 0.625, 0.642));
      g = lerp(0.072, 0.018, uBack);
      activeRow = 1;
      visibleRows = 4;
      kinkX = lerp(-1.0, 0, easeInOutCubic(seg(p, 0.625, 0.640)));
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

        // Global fade-out of non-handoff elements during closing 0.8s handoff (p = 0.958..0.976)
        var stageFadeOut = 1 - easeInOutCubic(seg(p, 0.958, 0.976));

        // Axes fade in right at start and remain until closing handoff
        var axesAlpha = easeOutCubic(seg(p, 0.002, 0.035)) * stageFadeOut;
        var hideZeroTick = (p >= 0.06 && p < 0.33);
        drawPlotAxes(ctx, axesAlpha, hideZeroTick);

        // =====================================================================
        // ACT 1 (p = 0.000..0.330): Smooth Valley Tangent Must Be Flat
        // =====================================================================
        if (p < 0.330) {
          var act1Hold = 1 - easeInOutCubic(seg(p, 0.312, 0.329));

          // GOLD V-shape is ALREADY at 1.0 alpha at p = 0.00 (seamless Scene 5 handoff)
          var vAlpha1 = lerp(1.0, 0.24, easeInOutCubic(seg(p, 0.105, 0.155)));

          // BLUE parabola draws in over p = 0.015..0.085
          var quadDraw1 = easeOutCubic(seg(p, 0.015, 0.085));
          var tilt1 = easeInOutCubic(seg(p, 0.130, 0.245));
          var g1 = 0.018 * tilt1;

          // Draw BLUE parabola beneath GOLD V (so V stays on top layer as specified)
          if (quadDraw1 > 0.01) {
            ctx.save();
            ctx.globalAlpha = 1.0;
            drawCurveClipped(ctx, function (x) { return fQuad(x, g1); }, C.blueBright, 2.8, quadDraw1);
            ctx.restore();
          }

          // GOLD V-shape (untilted in Act 1, on top layer)
          ctx.save();
          ctx.globalAlpha = vAlpha1;
          drawVClipped(ctx, 0, C.gold, 2.6);
          ctx.restore();

          // Curve identification labels in opening phase (fade before right-panel detail)
          var introLblA = easeOutCubic(seg(p, 0.040, 0.085)) * (1 - easeInOutCubic(seg(p, 0.125, 0.160)));
          if (introLblA > 0.01) {
            drawM(ctx, '$\\rho|x|$', 456, 134, {
              size: 14.5, color: C.goldBright, align: 'left', alpha: introLblA, halo: true
            });
            drawM(ctx, '$\\frac{\\rho}{2}x^2$', 456, 232, {
              size: 14.5, color: C.blueBright, align: 'left', alpha: introLblA, halo: true
            });
          }

          // Horizontal tangent at parabola minimum (slides with minimum from 0 to -0.36)
          var tanA1 = easeOutCubic(seg(p, 0.060, 0.100)) * act1Hold;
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

            // Numeric x* readout above x-axis once settled near -0.36
            var xTagA = easeOutCubic(seg(p, 0.215, 0.260)) * act1Hold;
            if (xTagA > 0.01) {
              drawM(ctx, '$x^* = -0.36$', pxMin1, OY - 26, {
                size: 12.2, color: C.blueBright, align: 'center', alpha: xTagA, halo: true
              });
            }

            ctx.restore();
          }

          // Right-panel Act 1: g = 0.018 indicator & formula readout (x >= 540, align:'left')
          var gIntroA = easeOutCubic(seg(p, 0.100, 0.145)) * act1Hold;
          if (gIntroA > 0.01) {
            ctx.save();
            ctx.globalAlpha = gIntroA;
            drawArrow(ctx, 540, 56, 578, 56, C.orange, 2.2, 7.5);
            drawM(ctx, '$g = 0.018$', 588, 56, {
              size: 14.5, color: C.orangeBright, align: 'left', weight: 'bold'
            });
            drawM(ctx, '边际尾部风险', 540, 79, {
              size: 11.5, color: C.muted, align: 'left'
            });
            ctx.restore();
          }

          var eq1A = easeOutCubic(seg(p, 0.105, 0.142)) * act1Hold;
          if (eq1A > 0.01) {
            drawM(ctx, '$F_2(x) = gx + \\frac{\\rho}{2}x^2$', 540, 122, {
              size: 14.4, color: C.blueBright, align: 'left', alpha: eq1A, weight: 'bold'
            });
          }

          var sol1A = easeOutCubic(seg(p, 0.185, 0.232)) * act1Hold;
          if (sol1A > 0.01) {
            drawM(ctx, '$x^* = -\\frac{g}{\\rho} = -\\frac{0.018}{0.05} = -0.36$', 540, 172, {
              size: 14.2, color: C.blueBright, align: 'left', alpha: sol1A, weight: 'bold'
            });
          }

          var note1A = easeOutCubic(seg(p, 0.250, 0.295)) * act1Hold;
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
        // ACT 2 (p = 0.330..0.660): Kink Locks Zero Until |g| > 0.05
        // =====================================================================
        if (p >= 0.330 && p < 0.660) {
          var act2In = easeOutCubic(seg(p, 0.332, 0.354));
          var act2Out = 1 - easeInOutCubic(seg(p, 0.642, 0.659));
          var act2A = act2In * act2Out;

          // Determine current g & minima (Phase 2A: 0.33..0.45 fixed g=0.018 tilt; Phase 2B: sweep)
          var tiltV2 = easeInOutCubic(seg(p, 0.340, 0.398));
          var sw = evalAct2Sweep(p);
          var gV2 = p < 0.455 ? (0.018 * tiltV2) : sw.g;
          var gQ2 = p < 0.455 ? 0.018 : sw.g;
          var kinkX2 = p < 0.455 ? 0 : sw.kinkX;
          var quadX2 = p < 0.455 ? -0.36 : sw.quadX;

          // Smoothly dim BLUE parabola from 1.0 -> 0.25 at Act 2 entry, then fade to 0 at exit
          var quadGhostA = lerp(1.0, 0.25, easeInOutCubic(seg(p, 0.330, 0.356))) * act2Out;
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
            // Subtle downward chevron if clamped parabola value sits below plot floor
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

          // Active GOLD V-shape F_1(x) = g*x + rho*|x| (smoothly rises from 0.24 -> 1.0 at entry)
          var vAlpha2 = lerp(0.24, 1.0, easeInOutCubic(seg(p, 0.330, 0.354)));
          ctx.save();
          ctx.globalAlpha = vAlpha2;
          drawVClipped(ctx, gV2, C.gold, 2.8);
          ctx.restore();

          // GOLD optimum dot (stays locked at (330, 300) for |g| <= 0.05; slides to -1 at g = 0.072)
          var kpx = mapX(kinkX2);
          var kpy = mapY(fKink(kinkX2, gV2));
          if (act2A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A;
            drawGlowDot(ctx, kpx, kpy, 5.6, C.gold, 0.50);
            ctx.restore();
          }

          // Impact flash at kink when g breaks past 0.05 (p = 0.580..0.606)
          var breakFlashP = seg(p, 0.580, 0.606);
          if (breakFlashP > 0.01 && breakFlashP < 0.99 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, OX, OY, 34, breakFlashP, { color: C.gold, sparks: 10 });
          }

          // Phase 2A (p = 0.382..0.460): Left & right slope triangles + uphill arrows
          var triA = easeOutCubic(seg(p, 0.382, 0.415)) * (1 - easeInOutCubic(seg(p, 0.448, 0.462)));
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
          var breakLblA = easeOutCubic(seg(p, 0.588, 0.604)) * (1 - easeInOutCubic(seg(p, 0.622, 0.634)));
          if (breakLblA > 0.01) {
            drawM(ctx, '$g - \\rho = +0.022 > 0$', 146, 336, {
              size: 12.2, color: C.goldBright, align: 'left', alpha: breakLblA, halo: true
            });
            drawArrow(ctx, mapX(-0.22), mapY(fKink(-0.22, 0.072)) - 12,
              mapX(-0.62), mapY(fKink(-0.62, 0.072)) - 12, C.goldBright, 1.8, 6.5);
          }

          // Top-right formula throughout Act 2
          drawM(ctx, '$F_1(x) = gx + \\rho|x|$', 544, 52, {
            size: 14.5, color: C.goldBright, align: 'left', alpha: act2A, weight: 'bold'
          });

          // Live g readout during Phase 2A (before table takes over)
          var gRead2A = easeOutCubic(seg(p, 0.345, 0.375)) * (1 - easeInOutCubic(seg(p, 0.448, 0.464)));
          if (gRead2A > 0.01) {
            drawM(ctx, '$g = 0.018 < 0.05$', 544, 84, {
              size: 13.0, color: C.orangeBright, align: 'left', alpha: gRead2A
            });
          }

          // Phase 2B (p = 0.455..0.665): 3-column aligned readout (NO table lines, NO boxes)
          var tblA = easeOutCubic(seg(p, 0.455, 0.475)) * act2Out;
          if (tblA > 0.01) {
            ctx.save();
            ctx.globalAlpha = tblA;

            // Column headers (right-aligned, generous spacing)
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
        // ACT 3 (p = 0.660..1.000): Subgradients, Slope Axis & Scene 7 Handoff
        // =====================================================================
        if (p >= 0.660) {
          var act3In = easeOutCubic(seg(p, 0.660, 0.688));
          // g smoothly drops from 0.018 back to 0 at start of Act 3
          var g3 = lerp(0.018, 0, easeInOutCubic(seg(p, 0.660, 0.685)));

          // Draw GOLD V-shape until closing handoff fade
          if (stageFadeOut > 0.01) {
            ctx.save();
            ctx.globalAlpha = stageFadeOut;
            drawVClipped(ctx, g3, C.gold, 2.7);
            ctx.restore();
          }

          // Supporting line fan through kink (OX, OY)
          var fanA = easeOutCubic(seg(p, 0.682, 0.720)) * stageFadeOut;
          if (fanA > 0.01) {
            ctx.save();
            ctx.globalAlpha = fanA;

            // Clip fan neatly inside plot box
            ctx.save();
            ctx.beginPath();
            ctx.rect(mapX(X_MIN), PLOT_TOP, mapX(X_MAX) - mapX(X_MIN), PLOT_BOT - PLOT_TOP);
            ctx.clip();

            // Subtle wedge fill between slope -0.05 and +0.05 on both sides of kink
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

            // Static faint fan rays spanning [-0.05, +0.05]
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

            // Bright animated sweeping supporting line v(p) in [-0.05, +0.05]
            var sweepPhase = seg(p, 0.685, 0.920);
            var activeSlope = 0.046 * Math.sin(sweepPhase * Math.PI * 3.4);
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(mapX(X_MIN), mapY(activeSlope * X_MIN));
            ctx.lineTo(mapX(X_MAX), mapY(activeSlope * X_MAX));
            ctx.stroke();

            ctx.restore();

            // Kink vertex dot
            drawGlowDot(ctx, OX, OY, 4.8, C.gold, 0.45);
            ctx.restore();
          }

          // Rejected non-supporting line: slope +0.07 (MUTED dashed, pierces above right branch)
          var rejA = easeOutCubic(seg(p, 0.720, 0.748)) * (1 - easeInOutCubic(seg(p, 0.782, 0.799)));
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

            // Piercing point marker above V right branch at x = 0.44
            var pierceX = mapX(0.44);
            var pierceY = mapY(0.07 * 0.44);
            drawRejectCross(ctx, pierceX, pierceY, 5.5, C.muted, 2.0);

            // Clean leader line to open space above right branch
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

          // Phase 3A definition (p = 0.680..0.799) — retires completely before slope axis enters at 0.800
          var def3A = easeOutCubic(seg(p, 0.680, 0.712)) * (1 - easeInOutCubic(seg(p, 0.782, 0.799)));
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

          // Phase 3B (p = 0.800..0.976): Vertical slope axis at x = 690
          var axis3A = easeOutCubic(seg(p, 0.800, 0.826)) * stageFadeOut;
          if (axis3A > 0.01) {
            ctx.save();
            ctx.globalAlpha = axis3A;

            // Vertical slope axis spine
            drawArrow(ctx, SLOPE_AX_X, SLOPE_AX_CY + 118, SLOPE_AX_X, SLOPE_AX_CY - 126, C.axis, 1.4, 6.5);
            drawM(ctx, '斜率 $v$', SLOPE_AX_X, SLOPE_AX_CY - 144, {
              size: 12.0, color: C.muted, align: 'center'
            });

            // Subtle collector arcs routed cleanly BELOW the subdifferential formula (zero graze)
            var collectA = easeOutCubic(seg(p, 0.804, 0.836)) * (1 - easeInOutCubic(seg(p, 0.890, 0.925)));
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

            // Ticks on slope axis (+0.05, 0, -0.05)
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

            // Freshman gloss + bright subdifferential formula cleanly above collector arc
            var subLblA = easeOutCubic(seg(p, 0.806, 0.830));
            drawM(ctx, '次微分（支撑线斜率范围）', SLOPE_AX_X - 28, 104, {
              size: 11.8, color: C.text, align: 'right', alpha: subLblA, halo: true
            });
            drawM(ctx, '$\\partial(\\rho|\\cdot|)(0) = [-0.05,\\ 0.05]$', SLOPE_AX_X - 28, 128, {
              size: 13.0, color: C.goldBright, align: 'right', alpha: subLblA, weight: 'bold', halo: true
            });

            // Parabola singleton {0} on slope axis (BLUE dot)
            var blueDotA = easeOutCubic(seg(p, 0.842, 0.872));
            if (blueDotA > 0.01) {
              ctx.save();
              ctx.globalAlpha *= blueDotA;
              drawGlowDot(ctx, SLOPE_AX_X, SLOPE_AX_CY, 4.5, C.blue, 0.50);
              drawM(ctx, '抛物线：$\\{0\\}$', SLOPE_AX_X - 16, SLOPE_AX_CY, {
                size: 12.0, color: C.blueBright, align: 'right', halo: true
              });
              ctx.restore();
            }

            // ORANGE g = 0.018 marker inside [-0.05, 0.05] (p = 0.918..0.960)
            var gMarkA = easeOutCubic(seg(p, 0.918, 0.942));
            if (gMarkA > 0.01) {
              var gyMark = SLOPE_AX_CY - (0.018 / RHO) * SLOPE_HALF_H; // 230 - 32.4 = 197.6
              ctx.save();
              ctx.globalAlpha *= gMarkA;
              drawGlowDot(ctx, SLOPE_AX_X, gyMark, 4.8, C.orange, 0.55);
              drawM(ctx, '$g = 0.018$', SLOPE_AX_X - 16, gyMark, {
                size: 12.0, color: C.orangeBright, align: 'right', weight: 'bold', halo: true
              });

              // Optimality condition formula (align:'left' as specified)
              drawM(ctx, '$0 \\in g + [-\\rho, \\rho]$ 当且仅当 $|g| \\le \\rho$', 506, 386, {
                size: 12.8, color: C.goldBright, align: 'left', weight: 'bold', halo: true
              });
              ctx.restore();
            }

            ctx.restore();
          }

          // ===================================================================
          // GOLD Subdifferential Interval & Closing 0.8s Handoff to Scene 7
          // Vertical at x=690, len=180px -> Horizontal at (300,230), len=240px
          // NO full rotation in Scene 6 (only lays flat from vertical to horizontal)
          // ===================================================================
          var barAppear = easeOutCubic(seg(p, 0.818, 0.858));
          if (barAppear > 0.01) {
            var handoffT = easeInOutCubic(seg(p, 0.964, 0.996));
            var cx = lerp(SLOPE_AX_X, HANDOFF_CX, handoffT);
            var cy = lerp(SLOPE_AX_CY, HANDOFF_CY, handoffT);
            var halfL = lerp(SLOPE_HALF_H * barAppear, HANDOFF_HALF_W, handoffT);
            // Vertical (-pi/2) smoothly lays down flat to horizontal (0)
            var angle = lerp(-Math.PI * 0.5, 0, handoffT);

            var dx = Math.cos(angle) * halfL;
            var dy = Math.sin(angle) * halfL;
            var xA = cx - dx;
            var yA = cy - dy;
            var xB = cx + dx;
            var yB = cy + dy;

            ctx.save();
            // Outer warm glow along interval
            ctx.strokeStyle = 'rgba(247,183,49,0.28)';
            ctx.lineWidth = lerp(9.5, 11.5, handoffT);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(xA, yA);
            ctx.lineTo(xB, yB);
            ctx.stroke();

            // Core GOLD interval bar
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = lerp(4.2, 5.0, handoffT);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(xA, yA);
            ctx.lineTo(xB, yB);
            ctx.stroke();

            // Closed interval endpoints [-0.05, +0.05]
            drawGlowDot(ctx, xA, yA, 4.4, C.goldBright, 0.45);
            drawGlowDot(ctx, xB, yB, 4.4, C.goldBright, 0.45);

            // Subtle midpoint marker when landed horizontally for Scene 7 pivot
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
