/**
 * Scene 86 (#w-sec34-01c-subgrad-fan-test): 次梯度扇面测试：[-0.05, +0.05] vs {0}
 * Section 3.4.1c — 3-Act, 24.0s Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Passing Tangent Line Test
 *   - Drawing V-curve 0.05|x| and testing line y = 0.03x staying underneath 0.05|x| everywhere (PASS).
 *
 * Act 2 (p = 0.34..0.68): Failing Steep Slopes
 *   - Testing y = +0.07x piercing above 0.05|x| at x = +1 (0.07 > 0.05, FAIL)
 *     and y = -0.07x piercing at x = -1 (FAIL).
 *
 * Act 3 (p = 0.68..1.01): Full Static-Friction Fan vs Single Horizontal Tangent
 *   - Sweeping all passing slopes to shade the full static-friction fan [-0.05, +0.05]
 *     vs single horizontal tangent {0} of 0.025 x^2.
 *
 * Registers: window.SCENE_STUDIO['w-sec34-01c-subgrad-fan-test']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    grid: 'rgba(148,163,184,0.075)',
    axis: 'rgba(148,163,184,0.44)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    crimson: '#fb7185',
    crimsonBright: '#fda4af',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#94a3b8',
    badgeBg: 'rgba(8,13,24,0.96)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '次梯度几何检验：过原点的直线必须处处压在 $V$ 线 $0.05|x|$ 下方。测试斜率 $s = 0.03$ 时，直线 $y = 0.03x$ 处处低于 $0.05|x|$，检验通过（PASS）。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '若斜率过大，例如 $y = +0.07x$ 在 $x = +1$ 处刺穿至 $0.07 > 0.05$（FAIL），而 $y = -0.07x$ 在 $x = -1$ 处刺穿至 $0.07 > 0.05$（FAIL），均失去资格。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '扫过所有合格斜率，得到完整的静摩擦扇面 $[-0.05, +0.05]$；相比之下，光滑二次曲线 $0.025x^2$ 在原点仅有一条水平切线 $\\{0\\}$。'
    }
  ];

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function seg(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp01((p - a) / (b - a));
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }
  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr || []);
  }

  function drawDarkHalo(ctx, x, y, rx, ry, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(1, rx));
    var g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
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
    var ha = haloAlpha !== undefined ? haloAlpha : 0.45;
    ctx.save();
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.4);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= ha;
    ctx.fillStyle = g;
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

  function drawM(ctx, drawMath, expr, x, y, opts) {
    if (typeof drawMath !== 'function') return;
    var o = opts || {};
    var a = o.alpha === undefined ? 1 : clamp01(o.alpha);
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= a;
    if (o.halo) {
      drawDarkHalo(ctx, x, y, o.haloRx || 88, o.haloRy || 17, 1);
    }
    drawMath(ctx, expr, x, y, {
      size: o.size || 13,
      color: o.color || C.text,
      align: o.align || 'center',
      baseline: o.baseline || 'middle',
      weight: o.weight || 'normal'
    });
    ctx.restore();
  }

  function drawStatusBadge(ctx, drawMath, x, y, w, h, text, dotCol, borderCol, textCol, alpha, usePlainText) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    drawRoundRect(ctx, x, y, w, h, 8);
    ctx.fillStyle = C.badgeBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawGlowDot(ctx, x + 14, y + h * 0.5, 3.6, dotCol, 0.5);
    if (usePlainText) {
      ctx.font = 'bold 12px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = textCol;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + 26, y + h * 0.5);
    } else {
      drawM(ctx, drawMath, text, x + 26, y + h * 0.5, {
        size: 12.0, color: textCol, align: 'left', weight: 'bold'
      });
    }
    ctx.restore();
  }

  root.SCENE_STUDIO['w-sec34-01c-subgrad-fan-test'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;
    var drawMath = root.drawMath;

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

        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // In Act 3, main plot shifts slightly left to make room for 0.025x^2 comparison on right
        var shiftL = p >= 0.68 ? easeInOutCubic(seg(p, 0.68, 0.74)) : 0;
        var centerX = lerp(390, 265, shiftL);
        var centerY = 238;
        var sx = lerp(195, 145, shiftL);
        var sy = lerp(1700, 1450, shiftL);
        var xDom = 1.32;

        function mapX(x) { return centerX + x * sx; }
        function mapY(y) { return centerY - y * sy; }

        // Grid & Axes for main plot
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        var gxList = [-1, 1];
        for (var gi = 0; gi < gxList.length; gi++) {
          var gx = mapX(gxList[gi]);
          ctx.beginPath();
          ctx.moveTo(gx, 66);
          ctx.lineTo(gx, 364);
          ctx.stroke();
        }
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(mapX(-xDom), centerY);
        ctx.lineTo(mapX(xDom), centerY);
        ctx.moveTo(centerX, 62);
        ctx.lineTo(centerX, 366);
        ctx.stroke();

        // Shade static-friction fan [-0.05, +0.05] in Act 3
        if (p >= 0.68) {
          var sweepT = easeInOutCubic(seg(p, 0.70, 0.86));
          var maxSlope = 0.05 * sweepT;
          ctx.save();
          ctx.fillStyle = 'rgba(52,211,153,0.18)';
          ctx.beginPath();
          ctx.moveTo(centerX, centerY);
          ctx.lineTo(mapX(xDom), mapY(maxSlope * xDom));
          ctx.lineTo(mapX(xDom), mapY(-maxSlope * xDom));
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(centerX, centerY);
          ctx.lineTo(mapX(-xDom), mapY(-maxSlope * (-xDom)));
          ctx.lineTo(mapX(-xDom), mapY(maxSlope * (-xDom)));
          ctx.closePath();
          ctx.fill();

          // Sweeping active test ray
          var rayS = lerp(-0.05, 0.05, (Math.sin(sweepT * Math.PI * 3) + 1) * 0.5);
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(mapX(-xDom), mapY(rayS * (-xDom)));
          ctx.lineTo(mapX(xDom), mapY(rayS * xDom));
          ctx.stroke();
          ctx.restore();
        }

        // Draw V-curve y = 0.05|x|
        ctx.strokeStyle = C.cyanBright;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(mapX(-xDom), mapY(0.05 * xDom));
        ctx.lineTo(centerX, centerY);
        ctx.lineTo(mapX(xDom), mapY(0.05 * xDom));
        ctx.stroke();
        drawGlowDot(ctx, centerX, centerY, 4.5, C.goldBright, 0.6);

        drawM(ctx, drawMath, '$0.05|x|$', mapX(1.05), mapY(0.05 * 1.05) - 16, {
          size: 13.0, color: C.cyanBright, halo: true, haloRx: 46
        });
        drawM(ctx, drawMath, '$x=-1$', mapX(-1), centerY + 18, { size: 11.4, color: C.muted, halo: true, haloRx: 28 });
        drawM(ctx, drawMath, '$x=+1$', mapX(1), centerY + 18, { size: 11.4, color: C.muted, halo: true, haloRx: 28 });

        // ACT 1: Test line y = 0.03x (PASS)
        if (p < 0.34) {
          var line1A = easeOutCubic(seg(p, 0.06, 0.16));
          ctx.save();
          ctx.globalAlpha = line1A;
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(mapX(-xDom), mapY(0.03 * (-xDom)));
          ctx.lineTo(mapX(xDom), mapY(0.03 * xDom));
          ctx.stroke();

          drawM(ctx, drawMath, '$y = 0.03x \\le 0.05|x|$', mapX(0.92), mapY(0.03 * 0.92) + 20, {
            size: 13.0, color: C.emeraldBright, halo: true, haloRx: 88
          });
          drawStatusBadge(
            ctx, drawMath, 240, 376, 300, 30,
            '斜率 0.03 处处在 V 线下方 (PASS)',
            C.emerald, 'rgba(52,211,153,0.68)', C.emeraldBright,
            easeOutCubic(seg(p, 0.14, 0.24))
          );
          ctx.restore();
        }

        // ACT 2: Test y = +0.07x (FAIL at x=+1) & y = -0.07x (FAIL at x=-1)
        if (p >= 0.34 && p < 0.68) {
          var isSecond = p >= 0.51;
          var sTest = isSecond ? -0.07 : 0.07;
          var pierceX = isSecond ? -1.0 : 1.0;

          ctx.save();
          ctx.strokeStyle = C.crimsonBright;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(mapX(-xDom), mapY(sTest * (-xDom)));
          ctx.lineTo(mapX(xDom), mapY(sTest * xDom));
          ctx.stroke();

          var pxP = mapX(pierceX);
          var pyV = mapY(0.05);
          var pyL = mapY(0.07);

          // Highlight vertical pierce above 0.05|x|
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(pxP, pyV);
          ctx.lineTo(pxP, pyL);
          ctx.stroke();

          drawGlowDot(ctx, pxP, pyL, 5.2, C.crimsonBright, 0.75);
          drawM(ctx, drawMath, '$0.07 > 0.05$', pxP + (isSecond ? -14 : 14), pyL - 16, {
            size: 13.0, color: C.crimsonBright, align: isSecond ? 'right' : 'left', halo: true, haloRx: 64
          });
          if (isSecond) {
            ctx.save();
            drawRoundRect(ctx, pxP + 10, pyL - 9, 86, 24, 6);
            ctx.fillStyle = C.badgeBg;
            ctx.fill();
            ctx.strokeStyle = 'rgba(251,146,60,0.55)';
            ctx.lineWidth = 1.1;
            ctx.stroke();
            drawM(ctx, drawMath, '$y = -0.07x$', pxP + 53, pyL + 3, {
              size: 12.4, color: C.orangeBright, align: 'center'
            });
            ctx.restore();
          } else {
            drawM(ctx, drawMath, '$y = +0.07x$', pxP + 14, pyL + 14, {
              size: 12.6, color: C.orangeBright, align: 'left', halo: true, haloRx: 56
            });
          }

          drawStatusBadge(
            ctx, drawMath, 224, 376, 332, 30,
            isSecond ? 'y = -0.07x 在 x = -1 处刺穿上方 (FAIL)' : 'y = +0.07x 在 x = +1 处刺穿上方 (FAIL)',
            C.crimson, 'rgba(251,113,133,0.68)', C.crimsonBright,
            1.0
          );
          ctx.restore();
        }

        // ACT 3: Right inset comparing 0.025x^2 single tangent {0}
        if (p >= 0.68) {
          var rightA = easeOutCubic(seg(p, 0.72, 0.82));
          ctx.save();
          ctx.globalAlpha = rightA;

          // Divider
          ctx.strokeStyle = 'rgba(148,163,184,0.18)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(476, 52);
          ctx.lineTo(476, 360);
          ctx.stroke();

          var rCx = 616;
          var rCy = 266;
          var rSx = 98;
          var rSy = 1450;

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(498, rCy);
          ctx.lineTo(734, rCy);
          ctx.moveTo(rCx, 90);
          ctx.lineTo(rCx, 334);
          ctx.stroke();

          // Parabola 0.025 x^2
          ctx.strokeStyle = C.orangeBright;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (var k = 0; k <= 80; k++) {
            var xk = lerp(-1.15, 1.15, k / 80);
            var yk = 0.025 * xk * xk;
            var pxk = rCx + xk * rSx;
            var pyk = rCy - yk * rSy;
            if (k === 0) ctx.moveTo(pxk, pyk);
            else ctx.lineTo(pxk, pyk);
          }
          ctx.stroke();

          // Single horizontal tangent y = 0
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(rCx - 96, rCy);
          ctx.lineTo(rCx + 96, rCy);
          ctx.stroke();
          drawGlowDot(ctx, rCx, rCy, 4.5, C.goldBright, 0.6);

          drawM(ctx, drawMath, '静摩擦扇面：$[-0.05, +0.05]$', 265, 44, {
            size: 13.6, color: C.emeraldBright, halo: true, haloRx: 132
          });
          drawM(ctx, drawMath, '光滑二次 $0.025x^2$：唯一水平切线 $\\{0\\}$', 616, 44, {
            size: 12.6, color: C.orangeBright, halo: true, haloRx: 136
          });
          drawM(ctx, drawMath, '$s = 0$', rCx + 68, rCy - 14, {
            size: 12.2, color: C.goldBright, halo: true, haloRx: 34
          });

          drawStatusBadge(
            ctx, drawMath, 184, 376, 412, 30,
            'V形次梯度扇面 [-0.05, +0.05] vs 光滑单点切线 {0}',
            C.gold, 'rgba(247,183,49,0.72)', C.goldBright,
            easeOutCubic(seg(p, 0.80, 0.88)), true
          );
          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
