/**
 * Scene 85 (#w-sec34-01b-micro-zoom-origin): 原点微观放大：二次滑落 vs V 形拦截
 * Section 3.4.1b — 3-Act, 24.0s Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.34): Microscopic Zoom [-0.02, +0.02]
 *   - Calm regime g = 0.018, rho = 0.05; linear risk change at x = -0.01 is -0.00018.
 *
 * Act 2 (p = 0.34..0.68): Quadratic Penalty Slips Left
 *   - Quadratic penalty 0.025 x^2 charges only +0.0000025 (72x smaller than 0.00018),
 *     so J_quad(-0.01) < J_quad(0) slips left immediately toward -0.36.
 *
 * Act 3 (p = 0.68..1.01): V-Kink Penalty Lifts Both Sides Uphill
 *   - V-kink penalty 0.05|x| charges +0.00050 > 0.00018, lifting both x = -0.01 (+0.00032)
 *     and x = +0.01 (+0.00068) strictly uphill above J(0).
 *
 * Registers: window.SCENE_STUDIO['w-sec34-01b-micro-zoom-origin']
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
      text: '将原点放大至微观窗口 $[-0.02, +0.02]$：平静期 $g = 0.018,\\, \\rho = 0.05$，左移一步到 $x = -0.01$ 时，线性风险变化为 $-0.00018$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '二次惩罚 $0.025 x^2$ 在 $x = -0.01$ 处仅收取 $+0.0000025$（比 $0.00018$ 小 $72$ 倍），于是 $J_{\\text{quad}}(-0.01) < J_{\\text{quad}}(0)$，小球立刻向左滑向 $-0.36$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '换用 V 形尖角惩罚 $0.05|x|$ 后，惩罚陡增至 $+0.00050 > 0.00018$：不仅 $x = -0.01$ 被抬升至 $+0.00032$，连 $x = +0.01$ 也被抬至 $+0.00068$，两侧全线上坡！'
    }
  ];

  // Plot geometry: x in [-0.022, +0.022], y in [-0.00045, +0.0010]
  var OX = 390;
  var Y0 = 264;
  var SX = 13600;   // 0.01 -> 136 px, 0.02 -> 272 px (inside [118, 662])
  var SY = 220000;  // 0.0005 -> 110 px, 0.00018 -> 39.6 px
  var X_MIN = -0.0215;
  var X_MAX = 0.0215;

  function mapX(x) { return OX + x * SX; }
  function mapY(v) { return Y0 - v * SY; }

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

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 9, len * 0.48);
    var hw = hl * 0.46;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.65, y2 - uy * hl * 0.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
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

  function drawStatusBadge(ctx, drawMath, x, y, w, h, text, dotCol, borderCol, textCol, alpha) {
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
    drawM(ctx, drawMath, text, x + 26, y + h * 0.5, {
      size: 12.0, color: textCol, align: 'left', weight: 'bold'
    });
    ctx.restore();
  }

  root.SCENE_STUDIO['w-sec34-01b-micro-zoom-origin'] = function (el) {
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

        // Grid & Axes
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        var gxTicks = [-0.02, -0.01, 0.01, 0.02];
        for (var gi = 0; gi < gxTicks.length; gi++) {
          var gx = mapX(gxTicks[gi]);
          ctx.beginPath();
          ctx.moveTo(gx, 46);
          ctx.lineTo(gx, 366);
          ctx.stroke();
        }
        var gyTicks = [-0.0002, 0.0002, 0.0004, 0.0006, 0.0008];
        for (var gj = 0; gj < gyTicks.length; gj++) {
          var gy = mapY(gyTicks[gj]);
          ctx.beginPath();
          ctx.moveTo(74, gy);
          ctx.lineTo(706, gy);
          ctx.stroke();
        }

        // Gold baseline y = J(0)
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.6;
        setDashSafe(ctx, [6, 4]);
        ctx.beginPath();
        ctx.moveTo(74, Y0);
        ctx.lineTo(706, Y0);
        ctx.stroke();
        setDashSafe(ctx, []);

        // Vertical x = 0 axis
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(OX, 46);
        ctx.lineTo(OX, 366);
        ctx.stroke();

        // Tick labels
        drawM(ctx, drawMath, '$-0.02$', mapX(-0.02), Y0 + 16, { size: 11.4, color: C.muted, halo: true, haloRx: 28 });
        drawM(ctx, drawMath, '$-0.01$', mapX(-0.01), Y0 + 16, { size: 11.4, color: C.muted, halo: true, haloRx: 28 });
        drawM(ctx, drawMath, '$0$', OX + 10, Y0 + 16, { size: 11.4, color: C.goldBright, halo: true, haloRx: 16 });
        drawM(ctx, drawMath, '$+0.01$', mapX(0.01), Y0 + 16, { size: 11.4, color: C.muted, halo: true, haloRx: 28 });
        drawM(ctx, drawMath, '$+0.02$', mapX(0.02), Y0 + 16, { size: 11.4, color: C.muted, halo: true, haloRx: 28 });
        drawM(ctx, drawMath, '$J(0)$', 714, Y0, { size: 12.0, color: C.goldBright, align: 'left', halo: true, haloRx: 32 });

        // Linear Risk Change: 0.018 * x
        var linA = easeOutCubic(seg(p, 0.02, 0.12));
        ctx.save();
        ctx.globalAlpha = linA * (p < 0.68 ? 1.0 : 0.45);
        ctx.strokeStyle = C.cyan;
        ctx.lineWidth = 2.0;
        setDashSafe(ctx, [6, 4]);
        ctx.beginPath();
        ctx.moveTo(mapX(X_MIN), mapY(0.018 * X_MIN));
        ctx.lineTo(mapX(X_MAX), mapY(0.018 * X_MAX));
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        var xNeg = mapX(-0.01);
        var yLinNeg = mapY(-0.00018);

        // ACT 1: Highlight linear risk drop at x = -0.01
        if (p < 0.34) {
          var pDrop = easeOutCubic(seg(p, 0.10, 0.22));
          ctx.save();
          ctx.globalAlpha = pDrop;
          ctx.strokeStyle = C.cyanBright;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(xNeg, Y0);
          ctx.lineTo(xNeg, yLinNeg);
          ctx.stroke();
          drawGlowDot(ctx, xNeg, yLinNeg, 4.5, C.cyanBright, 0.6);
          drawM(ctx, drawMath, '线性风险变化：$-0.00018$', xNeg - 16, yLinNeg + 24, {
            size: 12.6, color: C.cyanBright, align: 'right', halo: true, haloRx: 105
          });
          drawM(ctx, drawMath, '微观放大 $[-0.02, +0.02]$（$g=0.018,\\,\\rho=0.05$）', 390, 42, {
            size: 13.5, color: C.ivory, halo: true, haloRx: 175
          });
          ctx.restore();
        }

        // ACT 2: Quadratic Penalty J_quad(x) = 0.018 x + 0.025 x^2
        if (p >= 0.34) {
          var quadIn = easeOutCubic(seg(p, 0.34, 0.42));
          var quadDim = p < 0.68 ? 1.0 : 0.40;
          ctx.save();
          ctx.globalAlpha = quadIn * quadDim;
          ctx.strokeStyle = C.orangeBright;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          var steps = 100;
          for (var i = 0; i <= steps; i++) {
            var xv = lerp(X_MIN, X_MAX, i / steps);
            var yv = 0.018 * xv + 0.025 * xv * xv;
            var px = mapX(xv);
            var py = mapY(yv);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();

          if (p < 0.68) {
            var slipT = easeInOutCubic(seg(p, 0.44, 0.62));
            var ballX = lerp(0, -0.020, slipT);
            var ballY = 0.018 * ballX + 0.025 * ballX * ballX;
            drawGlowDot(ctx, mapX(ballX), mapY(ballY), 5.6, C.crimsonBright, 0.75);

            var yQuadNeg = mapY(-0.00018 + 0.0000025);
            drawGlowDot(ctx, xNeg, yQuadNeg, 4.2, C.orangeBright, 0.55);

            drawArrow(ctx, mapX(-0.014), mapY(-0.00024), mapX(-0.0205), mapY(-0.00034), C.crimsonBright, 2.2, 8);
            drawM(ctx, drawMath, '滑向 $x^* = -0.36$', mapX(-0.015), mapY(-0.00037), {
              size: 12.6, color: C.crimsonBright, halo: true, haloRx: 78
            });
            drawM(ctx, drawMath, '$0.025x^2 = +0.0000025$（小 $72$ 倍）', 520, 120, {
              size: 13.0, color: C.orangeBright, halo: true, haloRx: 132
            });

            drawStatusBadge(
              ctx, drawMath, 210, 376, 360, 30,
              '二次惩罚失效：J_{quad}(-0.01) < J_{quad}(0) 向左滑落',
              C.crimson, 'rgba(251,113,133,0.68)', C.crimsonBright,
              easeOutCubic(seg(p, 0.46, 0.56))
            );
          }
        }

        // ACT 3: V-Kink Penalty J_V(x) = 0.018 x + 0.05 |x|
        if (p >= 0.68) {
          var vIn = easeOutCubic(seg(p, 0.68, 0.77));
          ctx.save();
          ctx.globalAlpha = vIn;

          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.moveTo(mapX(X_MIN), mapY(0.018 * X_MIN + 0.05 * Math.abs(X_MIN)));
          ctx.lineTo(OX, Y0);
          ctx.lineTo(mapX(X_MAX), mapY(0.018 * X_MAX + 0.05 * Math.abs(X_MAX)));
          ctx.stroke();

          var yVNeg = mapY(0.00032);
          var yVPos = mapY(0.00068);
          var xPos = mapX(0.01);

          // Vertical lift segments from J(0)
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(xNeg, Y0);
          ctx.lineTo(xNeg, yVNeg);
          ctx.moveTo(xPos, Y0);
          ctx.lineTo(xPos, yVPos);
          ctx.stroke();

          drawGlowDot(ctx, xNeg, yVNeg, 4.6, C.emeraldBright, 0.6);
          drawGlowDot(ctx, xPos, yVPos, 4.6, C.emeraldBright, 0.6);
          drawGlowDot(ctx, OX, Y0, 5.4, C.goldBright, 0.75);

          drawM(ctx, drawMath, '$+0.00032 > 0$', xNeg - 12, yVNeg - 16, {
            size: 12.6, color: C.emeraldBright, align: 'right', halo: true, haloRx: 68
          });
          drawM(ctx, drawMath, '$+0.00068 > 0$', xPos + 12, yVPos - 14, {
            size: 12.6, color: C.emeraldBright, align: 'left', halo: true, haloRx: 68
          });
          drawM(ctx, drawMath, '$0.05|x| = +0.00050 > 0.00018$', 390, 48, {
            size: 13.6, color: C.goldBright, halo: true, haloRx: 148
          });

          drawStatusBadge(
            ctx, drawMath, 224, 376, 332, 30,
            'V 形尖角抬升两侧：x = 0 成为严格极小值',
            C.emerald, 'rgba(52,211,153,0.68)', C.emeraldBright,
            easeOutCubic(seg(p, 0.78, 0.87))
          );

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
