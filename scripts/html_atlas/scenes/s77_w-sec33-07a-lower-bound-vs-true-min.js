/**
 * Scene 77 (#w-sec33-07a-lower-bound-vs-true-min): 中间过渡函数 B(x) 与原碗真实最小值 J(x)
 * Section 3.4.5 — 3-Beat, 24.0s Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * 本幕核心使命：澄清“线性化下界 B(x) 只是零点判别中间过渡函数，绝非替代原目标 min B(x)”：
 *   - Act 1 (p = 0.00..0.35, 平稳市 ||g||_2 = 0.018 <= 0.05):
 *     真凸碗 J(x) >= 切线 V 形下界 B(x) >= J(0)，探针扫过 x 展示三层高度传递性，
 *     证出原碗最低点必在 x = 0（B(x) 只是中间过渡函数，未替代 min）。
 *   - Act 2 (p = 0.35..0.68, 危机市 ||g||_2 = 0.072 > 0.05):
 *     陡峭斜率将橙色虚线下界 B(x) 左侧直接掀翻至 -infty；红色警告徽章明确
 *     “绝不能 min 下界 B(x)：沿 -g 发散至 -infty”，并在 -epsilon 处高亮
 *     J(-epsilon) approx B(-epsilon) < J(0) 证伪零点。
 *   - Act 3 (p = 0.68..1.00, 真凸碗上翘并落底):
 *     青色真凸碗 J(x) 在左侧强烈上翘远离下坠的 B(x)，于有限最优点 x* approx -0.45
 *     处水平落底（祖母绿发光点 + 水平切线），总结“B(x) 只判零点，求解器始终解原碗 J(x)”。
 *
 * Registers: window.SCENE_STUDIO['w-sec33-07a-lower-bound-vs-true-min']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    grid: 'rgba(148,163,184,0.08)',
    axis: 'rgba(148,163,184,0.44)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    text: '#e2e8f0',
    muted: '#94a3b8',
    pillBg: 'rgba(8,13,24,0.96)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  // Plot geometry (strictly bounded inside x in [24, 756], y in [22, 418])
  var OX = 360;
  var Y_J0 = 250;
  var SX = 250;       // 250 px per unit x
  var SY = 7000;      // 7000 px per unit J value
  var RHO = 0.05;
  var X_MIN = -0.98;
  var X_MAX = 0.48;
  var PLOT_LEFT = 56;
  var PLOT_RIGHT = 492;
  var PLOT_TOP = 62;
  var PLOT_BOT = 398;

  var G_CALM = 0.018;
  var G_CRISIS = 0.072;
  var X_STAR = -0.453; // exact stationary point of J_crisis(x)

  var SUBTITLES = [
    {
      p0: 0.00,
      p1: 0.35,
      text: '平稳市下 $\\|g\\|_2 = 0.018 \\le 0.05$：真实凸碗 $J(x) = f_{\\text{CVaR}}(x) + 0.05|x|$ 处处位于 V 形下界 $B(x)$ 上方，而 $B(x)$ 又处处不低于 $J(0)$；由三层高度传递性 $J(x) \\ge B(x) \\ge J(0)$ 直接证出原碗最低点必在 $x = 0$——$B(x)$ 只是判别零点的中间过渡函数，并未替代 $\\min$。'
    },
    {
      p0: 0.35,
      p1: 0.68,
      text: '危机市下梯度跃升至 $\\|g\\|_2 = 0.072 > 0.05$：陡峭斜率把橙色虚线下界 $B(x)$ 在左侧直接压向 $-\\infty$，因此绝不能去 $\\min B(x)$！但在原点左侧极小步长 $-\\varepsilon$ 处，$J(-\\varepsilon) \\approx B(-\\varepsilon) < J(0)$，足以立即证伪零点。'
    },
    {
      p0: 0.68,
      p1: 1.01,
      text: '真正决定仓位的是青色真实凸碗 $J(x)$：随着左侧尾部风险曲率迅速抬升，$J(x)$ 强烈向上弯折并与下坠的 $B(x)$ 拉开巨大差距，最终在有限最优点 $x^* \\approx -0.45$ 处水平落底。记住：$B(x)$ 只判零点，求解器始终解原碗 $J(x)$。'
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
      ctx.setLineDash(arr);
    }
  }

  function mapX(x) {
    return OX + x * SX;
  }

  function mapY(valRelJ0) {
    return Y_J0 - valRelJ0 * SY;
  }

  // Strictly convex nominal CVaR(x) - CVaR(0) = g*x + 0.012*x^2 + 0.030*x^4
  function relCvar(x, g) {
    var x2 = x * x;
    return g * x + 0.012 * x2 + 0.030 * x2 * x2;
  }

  function relJ(x, g) {
    return relCvar(x, g) + RHO * Math.abs(x);
  }

  function relB(x, g) {
    return g * x + RHO * Math.abs(x);
  }

  // ---------------------------------------------------------------------------
  // Drawing Primitives
  // ---------------------------------------------------------------------------
  function drawDarkHalo(ctx, cx, cy, rx, ry, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    var rad = Math.max(20, rx, ry);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / rad, ry / rad);
    var grad = ctx.createRadialGradient(0, 0, rad * 0.15, 0, 0, rad);
    grad.addColorStop(0, 'rgba(6,9,16,' + (0.82 * a).toFixed(3) + ')');
    grad.addColorStop(0.65, 'rgba(6,9,16,' + (0.48 * a).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, glowAlpha) {
    var ga = glowAlpha === undefined ? 0.38 : glowAlpha;
    ctx.save();
    var grad = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= ga;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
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
      drawDarkHalo(ctx, hcx, hcy, mw * 0.62 + 16, mh * 0.68 + 14, 1.0);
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

  function drawRoundRectPath(ctx, x, y, w, h, r) {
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

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 8, len * 0.45);
    var hw = hl * 0.48;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.6, y2 - uy * hl * 0.6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCurveClipped(ctx, fn, g, x0, x1, color, lw, dashArr, glow) {
    var steps = 140;
    ctx.save();
    ctx.beginPath();
    ctx.rect(PLOT_LEFT - 4, PLOT_TOP, PLOT_RIGHT - PLOT_LEFT + 8, PLOT_BOT - PLOT_TOP);
    ctx.clip();

    if (glow) {
      ctx.strokeStyle = glow;
      ctx.lineWidth = lw + 5.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      setDashSafe(ctx, dashArr || []);
      ctx.beginPath();
      for (var i = 0; i <= steps; i++) {
        var x = lerp(x0, x1, i / steps);
        var px = mapX(x);
        var py = mapY(fn(x, g));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    setDashSafe(ctx, dashArr || []);
    ctx.beginPath();
    for (var j = 0; j <= steps; j++) {
      var xj = lerp(x0, x1, j / steps);
      var pxj = mapX(xj);
      var pyj = mapY(fn(xj, g));
      if (j === 0) ctx.moveTo(pxj, pyj);
      else ctx.lineTo(pxj, pyj);
    }
    ctx.stroke();
    setDashSafe(ctx, []);
    ctx.restore();
  }

  function drawAxesAndGoldRef(ctx) {
    ctx.save();

    // Subtle grid
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    var gxList = [-0.8, -0.4, 0, 0.4];
    for (var i = 0; i < gxList.length; i++) {
      var px = mapX(gxList[i]);
      ctx.beginPath();
      ctx.moveTo(px, PLOT_TOP);
      ctx.lineTo(px, PLOT_BOT);
      ctx.stroke();
    }
    var gyOffsets = [-0.02, -0.01, 0.01, 0.02];
    for (var j = 0; j < gyOffsets.length; j++) {
      var py = mapY(gyOffsets[j]);
      if (py >= PLOT_TOP && py <= PLOT_BOT) {
        ctx.beginPath();
        ctx.moveTo(PLOT_LEFT, py);
        ctx.lineTo(PLOT_RIGHT, py);
        ctx.stroke();
      }
    }

    // Vertical x = 0 axis
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(OX, PLOT_TOP + 6);
    ctx.lineTo(OX, PLOT_BOT - 4);
    ctx.stroke();

    // Horizontal gold reference line y = J(0)
    ctx.strokeStyle = 'rgba(247,183,49,0.22)';
    ctx.lineWidth = 5.0;
    ctx.beginPath();
    ctx.moveTo(PLOT_LEFT, Y_J0);
    ctx.lineTo(PLOT_RIGHT, Y_J0);
    ctx.stroke();

    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.6;
    setDashSafe(ctx, [6, 4]);
    ctx.beginPath();
    ctx.moveTo(PLOT_LEFT, Y_J0);
    ctx.lineTo(PLOT_RIGHT, Y_J0);
    ctx.stroke();
    setDashSafe(ctx, []);

    // Axis ticks & labels
    drawM(ctx, '$y = J(0)$', PLOT_RIGHT - 4, Y_J0 - 13, {
      size: 11.5, color: C.goldBright, align: 'right', halo: true
    });
    drawM(ctx, '$x = 0$', OX + 8, PLOT_BOT - 12, {
      size: 11.5, color: C.muted, align: 'left', halo: true
    });
    drawM(ctx, '做空 $x < 0$', PLOT_LEFT + 10, PLOT_BOT - 12, {
      size: 11.0, color: C.muted, align: 'left', halo: true
    });

    ctx.restore();
  }

  function drawRegimeBadge(ctx, isCrisis, gVal, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    var bx = 30;
    var by = 16;
    var bw = 216;
    var bh = 28;
    drawRoundRectPath(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = 'rgba(8,13,24,0.96)';
    ctx.fill();
    ctx.strokeStyle = isCrisis ? 'rgba(239,83,80,0.65)' : 'rgba(52,211,153,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    var dotCol = isCrisis ? C.crimson : C.emerald;
    drawGlowDot(ctx, bx + 14, by + bh * 0.5, 3.8, dotCol, 0.45);

    var label = isCrisis
      ? '危机市：$\\|g\\|_2 = ' + gVal.toFixed(3) + ' > 0.05$'
      : '平稳市：$\\|g\\|_2 = ' + gVal.toFixed(3) + ' \\le 0.05$';
    drawM(ctx, label, bx + 26, by + bh * 0.5, {
      size: 11.8,
      color: isCrisis ? C.crimsonBright : C.emeraldBright,
      align: 'left',
      weight: 'bold'
    });
    ctx.restore();
  }

  function drawLegendHud(ctx, gVal) {
    var lx = 514;
    var ly = 34;
    drawDarkHalo(ctx, 632, 74, 134, 52, 0.9);

    // Cyan solid J(x)
    ctx.save();
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + 24, ly);
    ctx.stroke();
    ctx.restore();
    drawM(ctx, '$J(x) = f_{\\text{CVaR}}(x) + 0.05|x|$', lx + 32, ly, {
      size: 11.8, color: C.cyanBright, align: 'left', halo: true
    });

    // Orange dashed B(x)
    ctx.save();
    ctx.strokeStyle = C.orange;
    ctx.lineWidth = 2.2;
    setDashSafe(ctx, [6, 4]);
    ctx.beginPath();
    ctx.moveTo(lx, ly + 26);
    ctx.lineTo(lx + 24, ly + 26);
    ctx.stroke();
    setDashSafe(ctx, []);
    ctx.restore();
    drawM(ctx, '$B(x) = J(0) + ' + gVal.toFixed(3) + 'x + 0.05|x|$', lx + 32, ly + 26, {
      size: 11.8, color: C.orangeBright, align: 'left', halo: true
    });

    // Gold dashed J(0)
    ctx.save();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.6;
    setDashSafe(ctx, [5, 3]);
    ctx.beginPath();
    ctx.moveTo(lx, ly + 52);
    ctx.lineTo(lx + 24, ly + 52);
    ctx.stroke();
    setDashSafe(ctx, []);
    ctx.restore();
    drawM(ctx, '基准线 $y = J(0)$', lx + 32, ly + 52, {
      size: 11.5, color: C.goldBright, align: 'left', halo: true
    });
  }

  // ---------------------------------------------------------------------------
  // Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec33-07a-lower-bound-vs-true-min'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    return root.createStudioStage(el, {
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

        // Subtle radial atmosphere
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        drawAxesAndGoldRef(ctx);

        // Smooth transition of g from 0.018 (Act 1) to 0.072 (Act 2..3)
        var gTrans = easeInOutCubic(seg(p, 0.350, 0.430));
        var gCur = lerp(G_CALM, G_CRISIS, gTrans);
        var isCrisis = p >= 0.385;

        // =====================================================================
        // ACT 1 (p = 0.00..0.35): Calm ||g||_2 = 0.018 <= 0.05
        // =====================================================================
        if (p < 0.350) {
          var act1Fade = 1 - easeInOutCubic(seg(p, 0.325, 0.350));
          var bowlIn = easeOutCubic(seg(p, 0.000, 0.080));
          var boundIn = easeOutCubic(seg(p, 0.055, 0.145));

          // Cyan true convex bowl J(x)
          ctx.save();
          ctx.globalAlpha = bowlIn;
          drawCurveClipped(ctx, relJ, G_CALM, X_MIN, X_MAX, C.cyan, 2.7, null, 'rgba(34,211,238,0.22)');
          ctx.restore();

          // Orange dashed V-shaped lower bound B(x)
          ctx.save();
          ctx.globalAlpha = boundIn;
          drawCurveClipped(ctx, relB, G_CALM, X_MIN, X_MAX, C.orange, 2.3, [7, 5], 'rgba(251,146,60,0.18)');
          ctx.restore();

          // Origin contact dot (0, J(0))
          drawGlowDot(ctx, OX, Y_J0, 4.8, C.goldBright, 0.55);

          // Vertical probe sweep highlighting 3-level height stack J(x) >= B(x) >= J(0)
          var probeAppear = easeOutCubic(seg(p, 0.140, 0.185)) * act1Fade;
          if (probeAppear > 0.01) {
            var sweepT = easeInOutCubic(seg(p, 0.160, 0.285));
            // Sweep from x = -0.52 -> +0.26 -> settle at -0.44
            var xProbe = sweepT < 0.45
              ? lerp(-0.52, 0.26, sweepT / 0.45)
              : lerp(0.26, -0.44, (sweepT - 0.45) / 0.55);
            var pxP = mapX(xProbe);
            var yJ = mapY(relJ(xProbe, G_CALM));
            var yB = mapY(relB(xProbe, G_CALM));

            ctx.save();
            ctx.globalAlpha *= probeAppear;

            // Vertical stack segments: J(0)->B(x) in orange, B(x)->J(x) in cyan
            ctx.strokeStyle = 'rgba(251,146,60,0.75)';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(pxP, Y_J0);
            ctx.lineTo(pxP, yB);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(34,211,238,0.85)';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(pxP, yB);
            ctx.lineTo(pxP, yJ);
            ctx.stroke();

            drawGlowDot(ctx, pxP, Y_J0, 3.6, C.goldBright, 0.35);
            drawGlowDot(ctx, pxP, yB, 4.2, C.orangeBright, 0.45);
            drawGlowDot(ctx, pxP, yJ, 4.4, C.cyanBright, 0.50);

            // Height labels cleanly placed to the left of probe when xProbe < 0, right when > 0
            var lblAlign = xProbe < 0 ? 'right' : 'left';
            var lblDx = xProbe < 0 ? -12 : 12;
            drawM(ctx, '$J(x)$', pxP + lblDx, yJ - 4, {
              size: 12.0, color: C.cyanBright, align: lblAlign, halo: true
            });
            drawM(ctx, '$B(x)$', pxP + lblDx, yB + 4, {
              size: 12.0, color: C.orangeBright, align: lblAlign, halo: true
            });
            ctx.restore();
          }

          // Right HUD Callout for Act 1
          var hud1A = easeOutCubic(seg(p, 0.170, 0.240)) * act1Fade;
          if (hud1A > 0.01) {
            ctx.save();
            ctx.globalAlpha *= hud1A;
            drawRoundRectPath(ctx, 508, 134, 246, 132, 10);
            ctx.fillStyle = C.pillBg;
            ctx.fill();
            ctx.strokeStyle = 'rgba(52,211,153,0.48)';
            ctx.lineWidth = 1.25;
            ctx.stroke();

            drawM(ctx, '$J(x) \\ge B(x) \\ge J(0)$', 631, 162, {
              size: 14.2, color: C.goldBright, align: 'center', weight: 'bold'
            });
            drawM(ctx, '传递性证出：原碗最低点必在 $x = 0$', 631, 198, {
              size: 12.0, color: C.emeraldBright, align: 'center', weight: 'bold'
            });
            drawM(ctx, '$B(x)$ 只是中间过渡函数，未替代 $\\min$', 631, 232, {
              size: 11.4, color: C.muted, align: 'center'
            });
            ctx.restore();
          }
        }

        // =====================================================================
        // ACT 2 (p = 0.35..0.68): Crisis ||g||_2 = 0.072 > 0.05 Warning
        // =====================================================================
        else if (p < 0.680) {
          var act2In = easeOutCubic(seg(p, 0.360, 0.430));
          var act2Fade = 1 - easeInOutCubic(seg(p, 0.655, 0.680));

          // Dimmed or partial true bowl near origin (full bowl emphasized in Act 3)
          ctx.save();
          ctx.globalAlpha = 0.45;
          drawCurveClipped(ctx, relJ, gCur, X_MIN, X_MAX, C.cyan, 2.2, null, null);
          ctx.restore();

          // Orange dashed B(x) tilting steeply downward on the left to -infty
          ctx.save();
          drawCurveClipped(ctx, relB, gCur, X_MIN, X_MAX, C.orange, 2.6, [7, 5], 'rgba(251,146,60,0.24)');
          ctx.restore();

          // Origin dot
          drawGlowDot(ctx, OX, Y_J0, 4.6, C.goldBright, 0.50);

          // Plunging arrow on left wing of B(x) -> -infty
          var plungeA = easeOutCubic(seg(p, 0.430, 0.500));
          if (plungeA > 0.01) {
            var xEnd = -0.94;
            var pxEnd = mapX(xEnd);
            var pyEnd = Math.min(PLOT_BOT - 6, mapY(relB(xEnd, G_CRISIS)));
            var pxPrev = mapX(-0.76);
            var pyPrev = mapY(relB(-0.76, G_CRISIS));
            ctx.save();
            ctx.globalAlpha *= plungeA;
            drawArrow(ctx, pxPrev, pyPrev, pxEnd, pyEnd, C.crimsonBright, 2.4, 9);
            drawRoundRectPath(ctx, 182, 372, 92, 24, 6);
            ctx.fillStyle = C.pillBg;
            ctx.fill();
            ctx.strokeStyle = 'rgba(239,83,80,0.62)';
            ctx.lineWidth = 1.15;
            ctx.stroke();
            drawM(ctx, '$B(x) \\to -\\infty$', 228, 384, {
              size: 12.2, color: C.crimsonBright, align: 'center', weight: 'bold'
            });
            ctx.restore();
          }

          // Tiny -epsilon step near 0 where J(-epsilon) approx B(-epsilon) < J(0)
          var epsA = easeOutCubic(seg(p, 0.500, 0.575)) * act2Fade;
          if (epsA > 0.01) {
            var xEps = -0.14;
            var pxEps = mapX(xEps);
            var pyEpsJ = mapY(relJ(xEps, G_CRISIS));
            var pyEpsB = mapY(relB(xEps, G_CRISIS));

            ctx.save();
            ctx.globalAlpha *= epsA;

            // Highlight vertical drop below J(0)
            ctx.strokeStyle = C.emerald;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(pxEps, Y_J0);
            ctx.lineTo(pxEps, pyEpsB);
            ctx.stroke();

            drawGlowDot(ctx, pxEps, pyEpsJ, 4.2, C.cyanBright, 0.45);
            drawGlowDot(ctx, pxEps, pyEpsB, 3.8, C.orangeBright, 0.40);

            drawM(ctx, '$-\\varepsilon$', pxEps, Y_J0 - 14, {
              size: 11.8, color: C.emeraldBright, align: 'center', halo: true
            });
            drawM(ctx, '$J(-\\varepsilon) \\approx B(-\\varepsilon) < J(0)$', pxEps + 10, pyEpsB + 26, {
              size: 12.0, color: C.emeraldBright, align: 'left', weight: 'bold', halo: true
            });
            ctx.restore();
          }

          // Crisp Crimson Warning Badge on Right HUD
          var warnA = easeOutCubic(seg(p, 0.455, 0.525)) * act2Fade;
          if (warnA > 0.01) {
            ctx.save();
            ctx.globalAlpha *= warnA;
            drawRoundRectPath(ctx, 508, 134, 246, 136, 10);
            ctx.fillStyle = C.pillBg;
            ctx.fill();
            ctx.strokeStyle = 'rgba(239,83,80,0.82)';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            drawM(ctx, '✕ 绝不能 $\\min$ 下界 $B(x)$', 631, 164, {
              size: 13.6, color: C.crimsonBright, align: 'center', weight: 'bold'
            });
            drawM(ctx, '沿 $-g$ 方向发散至 $-\\infty$', 631, 196, {
              size: 12.4, color: C.crimsonBright, align: 'center'
            });
            drawM(ctx, '$-\\varepsilon$ 处已证伪零点，需解原碗', 631, 234, {
              size: 11.6, color: C.text, align: 'center'
            });
            ctx.restore();
          }
        }

        // =====================================================================
        // ACT 3 (p = 0.68..1.00): True Bowl Curves Up & Bottoms Out at x* ~ -0.45
        // =====================================================================
        else {
          var bowlRise = easeOutCubic(seg(p, 0.680, 0.770));
          var starAppear = easeOutCubic(seg(p, 0.785, 0.865));
          var hud3A = easeOutCubic(seg(p, 0.830, 0.905));

          // Plunging orange dashed B(x) kept visible for stark contrast
          ctx.save();
          ctx.globalAlpha = 0.58;
          drawCurveClipped(ctx, relB, G_CRISIS, X_MIN, X_MAX, C.orange, 2.2, [7, 5], null);
          ctx.restore();

          ctx.save();
          ctx.globalAlpha = 0.92;
          drawRoundRectPath(ctx, 182, 372, 92, 24, 6);
          ctx.fillStyle = C.pillBg;
          ctx.fill();
          ctx.strokeStyle = 'rgba(251,146,60,0.55)';
          ctx.lineWidth = 1.15;
          ctx.stroke();
          drawM(ctx, '$B(x) \\to -\\infty$', 228, 384, {
            size: 11.8, color: C.orangeBright, align: 'center'
          });
          ctx.restore();

          // Full cyan true convex bowl J(x) curving sharply UP on the left
          ctx.save();
          ctx.globalAlpha = lerp(0.45, 1.0, bowlRise);
          drawCurveClipped(ctx, relJ, G_CRISIS, X_MIN, X_MAX, C.cyan, 2.9, null, 'rgba(34,211,238,0.28)');
          ctx.restore();

          // Label curving up on left wing
          if (bowlRise > 0.25) {
            var pxUp = mapX(-0.90);
            var pyUp = mapY(relJ(-0.90, G_CRISIS));
            drawM(ctx, '尾部曲率使 $J(x)$ 迅速上翘', pxUp + 12, pyUp - 10, {
              size: 12.0, color: C.cyanBright, align: 'left', alpha: bowlRise, halo: true
            });
          }

          // Origin dot
          drawGlowDot(ctx, OX, Y_J0, 4.2, C.goldBright, 0.40);

          // Finite minimum dot x* approx -0.45 (emerald glow dot + flat tangent indicator)
          if (starAppear > 0.01) {
            var pxStar = mapX(X_STAR);
            var pyStar = mapY(relJ(X_STAR, G_CRISIS));

            ctx.save();
            ctx.globalAlpha *= starAppear;

            // Vertical dashed guide to J(0)
            ctx.strokeStyle = 'rgba(52,211,153,0.45)';
            ctx.lineWidth = 1.4;
            setDashSafe(ctx, [4, 4]);
            ctx.beginPath();
            ctx.moveTo(pxStar, Y_J0);
            ctx.lineTo(pxStar, pyStar);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Flat minimum horizontal tangent indicator
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(pxStar - 34, pyStar);
            ctx.lineTo(pxStar + 34, pyStar);
            ctx.stroke();

            drawGlowDot(ctx, pxStar, pyStar, 5.4, C.emerald, 0.65);

            drawM(ctx, '$x^* \\approx -0.45$', pxStar, pyStar + 22, {
              size: 13.0, color: C.emeraldBright, align: 'center', weight: 'bold', halo: true
            });
            drawM(ctx, '有限最优解（斜率 $= 0$）', pxStar, pyStar + 42, {
              size: 11.2, color: C.muted, align: 'center', halo: true
            });
            ctx.restore();
          }

          // Clean Summary Callout on Right HUD
          if (hud3A > 0.01) {
            ctx.save();
            ctx.globalAlpha *= hud3A;
            drawRoundRectPath(ctx, 514, 134, 234, 132, 10);
            ctx.fillStyle = C.pillBg;
            ctx.fill();
            ctx.strokeStyle = 'rgba(34,211,238,0.55)';
            ctx.lineWidth = 1.3;
            ctx.stroke();

            drawM(ctx, '$B(x)$ 只判零点', 631, 166, {
              size: 13.8, color: C.orangeBright, align: 'center', weight: 'bold'
            });
            drawM(ctx, '求解器始终解原碗 $J(x)$', 631, 200, {
              size: 13.6, color: C.cyanBright, align: 'center', weight: 'bold'
            });
            drawM(ctx, '有限极小值 $x^* \\approx -0.45$', 631, 234, {
              size: 12.0, color: C.emeraldBright, align: 'center'
            });
            ctx.restore();
          }
        }

        drawRegimeBadge(ctx, isCrisis, gCur, 1.0);
        drawLegendHud(ctx, gCur);

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
