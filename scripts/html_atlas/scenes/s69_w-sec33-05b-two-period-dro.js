/**
 * Scene 12 (#w-sec33-05b-two-period-dro): 两期联合范数、三角不等式拆耦与原点尖点平移保护
 * Pure Continuous Morph & Translation Cinema (2 Beats, 28.0s, 780x440, #060910, minimal text)
 *
 * Beat 1 (p = 0.000..0.520): Continuous 2D -> 3D Orthogonal Direct Sum + Vector Translation + 3-Line Decoupling
 *   - 0.000..0.140: Two 2D planes side-by-side (emerald R^2_t with x_t, a=0.40; cyan R^2_{t+1} with x_{t+1}, b=0.30).
 *   - 0.140..0.290: Continuous 3D perspective morph: origins & basis vectors smoothly rotate/slide into shared
 *     origin O=(182,274) with 90-deg orthogonal sheets (R^2_t horizontal ⊥ R^2_{t+1} vertical).
 *   - 0.290..0.410: Continuous vector translation: a glowing copy of b translates horizontally from O to Pa
 *     to form the 2-segment polyline O->Pa->Pab (a+b=0.70), while the amber 4D resultant O->Pab (0.50) spans across.
 *   - 0.410..0.520: Keeping the 3D diagram live on the left, 3 concise math lines build on the right -> 0.80 lock.
 *
 * Beat 2 (p = 0.520..1.000): Continuous Curve Morphing vs Rigid Vertical Translation (Minimal Text)
 *   - 0.530..0.590: Left & right both start at the exact same sharp V-cone (b = 0.00, y = 0.05|x_t|).
 *   - 0.590..0.760: Continuous b sweep (0.00 -> 0.30):
 *       Left coupled 0.05*sqrt(x_t^2+b^2) continuously rounds into a smooth flat-bottom hyperbola;
 *       Right decoupled 0.05*(|x_t|+0.80*b) rigidly translates straight upward, keeping its sharp V-kink!
 *   - 0.760..0.910: Continuous noise tilt (+0.018*x_t): left dot rolls to x_t*=-0.12; right dot locks at x_t*=0.
 *   - 0.920..1.000: Outgoing 0px handoff into s65 (S65_OX=330, S65_OY=300, S65_SX=260, S65_SY=5000).
 *
 * Registers: window.SCENE_STUDIO['w-sec33-05b-two-period-dro']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 28.0;

  var C = {
    bg: '#060910',
    axis: 'rgba(148,163,184,0.48)',
    grid: 'rgba(148,163,184,0.08)',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    amber: '#f59e0b',
    amberBright: '#fcd34d',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    gold: '#f7b731',
    goldBright: '#fde68a',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    text: '#e2e8f0',
    slate: '#cbd5e1',
    muted: '#94a3b8'
  };

  var RHO = 0.05;
  var B_TARGET = 0.30;
  var G_NOISE = 0.018;

  // Outgoing handoff target (exact match with s65_w-sec33-06-kink-vs-parabola.js opening frame)
  var S65_OX = 330;
  var S65_OY = 300;
  var S65_SX = 260;
  var S65_SY = 5000;

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.520,
      text: '推广到两期联合决策时，当期仓位 $x_t$ 与次期仓位 $x_{t+1}$ 分别位于两个正交的二维子空间，共同构成四维仓位向量。按四维欧氏距离求和定义，联合范数为两段长度平方和开根号 $\\sqrt{a^2+b^2}$，在正交截面内直连斜边短于折线之和 $a+b$。因此，我们用三角不等式拆解耦合根号项，并将次期权重保守上调至 $0.80$，得到两期分离的鲁棒惩罚。'
    },
    {
      p0: 0.520, p1: 1.010,
      text: '这样拆耦的核心在于保住零仓门控。当次期范数 $b$ 从零连续抬升时，未拆耦的四维联合范数会把原本尖锐的 V 字底部撑圆为光滑双曲线，原点切线变平、偏导为零，微小噪声斜率就会把最优点推离零点；而拆耦后的惩罚项只是将 V 字折线整体向上平移，完整保留原点尖点，稳稳守住锁零门控。'
    }
  ];

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(p, a, b) { return b <= a ? (p >= b ? 1 : 0) : clamp01((p - a) / (b - a)); }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }
  function easeInOutCubic(t) { var x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr);
  }

  function drawDarkHalo(ctx, cx, cy, rx, ry, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01) return;
    var rad = Math.max(18, rx, ry);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / rad, ry / rad);
    var grad = ctx.createRadialGradient(0, 0, rad * 0.15, 0, 0, rad);
    grad.addColorStop(0, 'rgba(6,9,16,' + (0.78 * a).toFixed(3) + ')');
    grad.addColorStop(0.65, 'rgba(6,9,16,' + (0.42 * a).toFixed(3) + ')');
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
        size: sz, color: o.color || C.text, align: align, baseline: baseline, weight: weight
      });
    }
    ctx.restore();
    return res;
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen, glowColor) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 7.5, len * 0.44);
    var hw = hl * 0.45;

    ctx.save();
    if (glowColor) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 10;
    }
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
    var hr = r * 3.0;
    var grad = ctx.createRadialGradient(x, y, 0, x, y, hr);
    grad.addColorStop(0, color);
    grad.addColorStop(0.38, color);
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha === undefined ? 0.42 : haloAlpha);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 0, 0, 0);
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

  function drawHairline(ctx, x1, x2, y, alpha) {
    ctx.save();
    var grad = ctx.createLinearGradient(x1, y, x2, y);
    grad.addColorStop(0, 'rgba(148,163,184,0)');
    grad.addColorStop(0.16, 'rgba(148,163,184,' + (alpha !== undefined ? alpha : 0.26) + ')');
    grad.addColorStop(0.84, 'rgba(148,163,184,' + (alpha !== undefined ? alpha : 0.26) + ')');
    grad.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  function drawSheet(ctx, ox, oy, ux, uy, vx, vy, uMin, uMax, vMin, vMax, fillCol, borderCol, gridCol) {
    function pt(u, v) { return [ox + u * ux + v * vx, oy + u * uy + v * vy]; }
    var p00 = pt(uMin, vMin), p10 = pt(uMax, vMin), p11 = pt(uMax, vMax), p01 = pt(uMin, vMax);
    ctx.save();
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo(p00[0], p00[1]);
    ctx.lineTo(p10[0], p10[1]);
    ctx.lineTo(p11[0], p11[1]);
    ctx.lineTo(p01[0], p01[1]);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = gridCol;
    ctx.lineWidth = 0.85;
    var k, a, b;
    for (k = 1; k <= 3; k++) {
      var u = lerp(uMin, uMax, k / 4);
      a = pt(u, vMin); b = pt(u, vMax);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      var v = lerp(vMin, vMax, k / 4);
      a = pt(uMin, v); b = pt(uMax, v);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }

    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(p00[0], p00[1]);
    ctx.lineTo(p10[0], p10[1]);
    ctx.lineTo(p11[0], p11[1]);
    ctx.lineTo(p01[0], p01[1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  function drawRightAngleMark(ctx, cx, cy, u1x, u1y, u2x, u2y, sz, color) {
    ctx.save();
    ctx.strokeStyle = color || C.axis;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + u1x * sz, cy + u1y * sz);
    ctx.lineTo(cx + (u1x + u2x) * sz, cy + (u1y + u2y) * sz);
    ctx.lineTo(cx + u2x * sz, cy + u2y * sz);
    ctx.stroke();
    ctx.restore();
  }

  function fCoupled(x, bVal, g) {
    return g * x + RHO * Math.sqrt(x * x + bVal * bVal);
  }

  function xMinCoupled(bVal, g) {
    if (bVal <= 1e-6) return 0;
    var r = g / RHO;
    return -bVal * r / Math.sqrt(1 - r * r);
  }

  function fDecoupled(x, bVal, g) {
    return g * x + RHO * (Math.abs(x) + 0.80 * bVal);
  }

  root.SCENE_STUDIO['w-sec33-05b-two-period-dro'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, tSec, p, st) {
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

        // =====================================================================
        // BEAT 1 (p = 0.000..0.520): Continuous 2D -> 3D Morph + Vector Translation
        // =====================================================================
        if (p < 0.535) {
          var b1Out = 1 - easeInOutCubic(seg(p, 0.505, 0.535));
          ctx.save();
          ctx.globalAlpha *= b1Out;

          var lenA = 148;
          var lenB = 112;
          var depthX = -52;
          var depthY = 32;

          // Continuous morph progress from side-by-side 2D planes (m=0) to 3D orthogonal sum (m=1)
          var m = easeInOutCubic(seg(p, 0.140, 0.290));
          var grow = easeOutCubic(seg(p, 0.015, 0.110));
          var tr = easeInOutCubic(seg(p, 0.295, 0.410));

          // Sheet 1 (Emerald R^2_t): (200, 232) -> O=(176, 278)
          var o1x = lerp(200, 176, m);
          var o1y = lerp(232, 278, m);
          var u1x = lerp(110, lenA, m);
          var u1y = 0;
          var v1x = lerp(0, depthX, m);
          var v1y = lerp(-96, depthY, m);

          // Sheet 2 (Cyan R^2_{t+1}): (560, 232) -> O=(176, 278)
          var o2x = lerp(560, 176, m);
          var o2y = lerp(232, 278, m);
          var u2x = lerp(92, 0, m);
          var u2y = lerp(0, -lenB, m);
          var v2x = lerp(0, depthX, m);
          var v2y = lerp(-86, depthY, m);

          drawSheet(ctx, o1x, o1y, u1x, u1y, v1x, v1y, -0.35, 1.25, -0.75, 0.85,
            'rgba(52,211,153,0.07)', 'rgba(52,211,153,0.42)', 'rgba(52,211,153,0.13)');
          drawSheet(ctx, o2x, o2y, u2x, u2y, v2x, v2y, -0.30, 1.32, -0.75, 0.85,
            'rgba(34,211,238,0.08)', 'rgba(34,211,238,0.45)', 'rgba(34,211,238,0.13)');

          // Subspace labels follow their sheets smoothly
          drawM(ctx, '$\\mathbb{R}^2_t$', o1x + u1x * 0.95 + v1x * 0.68, o1y + v1y * 0.68 + 18, {
            size: 12.2, color: C.emeraldBright, align: 'center', weight: 'bold'
          });
          drawM(ctx, '$\\mathbb{R}^2_{t+1}$', o2x + u2x * 1.15 + v2x * 0.72 - 8, o2y + u2y * 1.15 + v2y * 0.72, {
            size: 12.2, color: C.cyanBright, align: 'right', weight: 'bold'
          });

          // Vector a inside sheet 1 (morphs smoothly from 2D (-0.32, +0.24) to horizontal (lenA, 0))
          var aTipX = o1x + grow * lerp(-84, lenA, m);
          var aTipY = o1y + grow * lerp(-64, 0, m);
          drawArrow(ctx, o1x, o1y, aTipX, aTipY, C.emerald, 2.8, 8.5, C.emerald);
          drawM(ctx, '$x_t \\;(a=0.40)$', (o1x + aTipX) * 0.5, aTipY + (m > 0.5 ? 18 : -16), {
            size: 11.2, color: C.emeraldBright, align: 'center', weight: 'bold', halo: true
          });

          // Vector b inside sheet 2 (morphs smoothly from 2D (-0.24, +0.18) to vertical (0, -lenB))
          var bTipX = o2x + grow * lerp(-68, 0, m);
          var bTipY = o2y + grow * lerp(-52, -lenB, m);
          drawArrow(ctx, o2x, o2y, bTipX, bTipY, C.cyan, 2.8, 8.5, C.cyan);
          drawM(ctx, '$x_{t+1} \\;(b=0.30)$', lerp((o2x + bTipX) * 0.5, o2x - 14, m), lerp(bTipY - 16, o2y - lenB * 0.52, m), {
            size: 11.2, color: C.cyanBright, align: m > 0.5 ? 'right' : 'center', weight: 'bold', halo: true
          });

          // Right-angle lock & intersection crease appear once sheets meet (m > 0.75)
          var orthoA = easeOutCubic(seg(m, 0.75, 1.0));
          if (orthoA > 0.02) {
            ctx.save();
            ctx.globalAlpha *= orthoA;
            drawRightAngleMark(ctx, 176, 278, 1, 0, 0, -1, 13, C.goldBright);
            ctx.strokeStyle = 'rgba(247,183,49,0.50)';
            ctx.lineWidth = 1.3;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(176 - depthX * 0.75, 278 - depthY * 0.75);
            ctx.lineTo(176 + depthX * 0.85, 278 + depthY * 0.85);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawM(ctx, '$\\mathbb{R}^2_t \\bot \\mathbb{R}^2_{t+1}$', 148, 360, {
              size: 11.8, color: C.goldBright, align: 'center', weight: 'bold'
            });
            ctx.restore();
          }

          // Continuous Vector Translation of b from O=(176,278) -> Pa=(176+lenA, 278) + Amber 4D Resultant
          if (tr > 0.01) {
            var Ox = 176, Oy = 278;
            var PaX = Ox + lenA, PaY = Oy;
            var PabX = PaX, PabY = Oy - lenB;
            var shiftX = lerp(Ox, PaX, tr);

            // Translating glowing cyan copy of b
            drawArrow(ctx, shiftX, Oy, shiftX, Oy - lenB, C.cyanBright, 2.5, 8.0, C.cyan);

            // 4D resultant hypotenuse O -> Pab stretches across
            var resT = easeOutCubic(seg(p, 0.340, 0.425));
            if (resT > 0.01) {
              var rx = lerp(Ox, PabX, resT);
              var ry = lerp(Oy, PabY, resT);
              ctx.fillStyle = 'rgba(245,158,11,' + (0.09 * resT).toFixed(3) + ')';
              ctx.beginPath();
              ctx.moveTo(Ox, Oy);
              ctx.lineTo(PaX, PaY);
              ctx.lineTo(rx, ry);
              ctx.closePath();
              ctx.fill();

              drawArrow(ctx, Ox, Oy, rx, ry, C.amberBright, 3.0, 9.0, C.amber);
              drawGlowDot(ctx, rx, ry, 4.0, C.amberBright, 0.72);
              if (resT > 0.65) {
                drawM(ctx, '$\\sqrt{a^2+b^2}=0.50$', Ox + lenA * 0.48, Oy - lenB * 0.62, {
                  size: 11.2, color: C.amberBright, align: 'center', weight: 'bold', halo: true
                });
              }
            }

            // Ambient pulse racing along polyline O->Pa->Pab (0.70)
            var pulseProg = seg(p, 0.405, 0.520);
            if (pulseProg > 0.01) {
              var uPoly = ((tSec * 0.55) % 1.0);
              var fracA = lenA / (lenA + lenB);
              var pxDot = uPoly <= fracA ? lerp(Ox, PaX, uPoly / fracA) : PaX;
              var pyDot = uPoly <= fracA ? Oy : lerp(Oy, PabY, (uPoly - fracA) / (1 - fracA));
              drawGlowDot(ctx, pxDot, pyDot, 4.2, C.goldBright, 0.75);
            }
          }

          // Right-hand 3 concise pure-math lines (appear alongside 3D diagram, NO fade-out)
          var eq1A = easeOutCubic(seg(p, 0.375, 0.420));
          var eq2A = easeOutCubic(seg(p, 0.420, 0.460));
          var eq3A = easeOutCubic(seg(p, 0.460, 0.500));
          var gx = 398;

          if (eq1A > 0.01) {
            drawM(ctx, '$\\|(x_t, x_{t+1})\\|_2 = \\sqrt{a^2 + b^2} \\le a + b$', gx, 134, {
              size: 14.0, color: C.amberBright, align: 'left', weight: 'bold', alpha: eq1A
            });
            drawM(ctx, '$0.50 \\le 0.70$', gx + 28, 164, {
              size: 12.0, color: C.muted, align: 'left', alpha: eq1A
            });
          }
          if (eq2A > 0.01) {
            drawHairline(ctx, gx, 740, 192, 0.22 * eq2A);
            drawM(ctx, '$0.25\\,a + 0.75\\sqrt{a^2 + b^2} \\le 1.00\\,a + 0.75\\,b$', gx, 224, {
              size: 13.8, color: C.violetBright, align: 'left', weight: 'bold', alpha: eq2A
            });
          }
          if (eq3A > 0.01) {
            drawM(ctx, '$\\le \\|x_t\\|_2 + 0.80\\,\\|x_{t+1}\\|_2$', gx + 88, 282, {
              size: 15.0, color: C.goldBright, align: 'left', weight: 'bold', alpha: eq3A
            });
            drawM(ctx, '$0.02375 \\le 0.03125 \\le 0.03200$', gx + 48, 324, {
              size: 12.4, color: C.gold, align: 'left', alpha: eq3A
            });
            var f3 = seg(p, 0.468, 0.502);
            if (f3 > 0.01 && f3 < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, gx + 178, 282, 34, f3, { color: C.gold, sparks: 10 });
            }
          }

          ctx.restore();
        }

        // =====================================================================
        // BEAT 2 (p = 0.520..1.000): Continuous Curve Morph vs Rigid V Translation
        // =====================================================================
        if (p >= 0.518) {
          var b2In = easeOutCubic(seg(p, 0.520, 0.548));
          var uiOut = 1 - easeInOutCubic(seg(p, 0.914, 0.938));
          var b2UI = b2In * uiOut;

          // Continuous parameter sweep b: 0.00 -> 0.30, then drop back for s65 handoff
          var bSweep = easeInOutCubic(seg(p, 0.590, 0.760));
          var bDrop = 1 - easeInOutCubic(seg(p, 0.924, 0.966));
          var bCur = B_TARGET * bSweep * bDrop;

          // Continuous noise tilt g: 0 -> 0.018, then drop back for s65 handoff
          var gSweep = easeInOutCubic(seg(p, 0.775, 0.865));
          var gDrop = 1 - easeInOutCubic(seg(p, 0.920, 0.948));
          var gCur = G_NOISE * gSweep * gDrop;

          // Live parameter pill at top (pure numbers, minimal text)
          if (b2UI > 0.01) {
            drawM(ctx, '$b = \\|x_{t+1}\\|_2 = ' + bCur.toFixed(2) + '$', 390, 32, {
              size: 14.5, color: bCur > 0.01 ? C.goldBright : C.slate, align: 'center', weight: 'bold', alpha: b2UI
            });
          }

          // LEFT PLOT: Coupled 0.05 * sqrt(x_t^2 + bCur^2) — morphs from sharp V to rounded bowl
          if (b2UI > 0.01) {
            var oxL = 200, oyL = 326, sxL = 230, syL = 4800;
            var xMinL = -0.60, xMaxL = 0.60, topL = 92, botL = 342;

            ctx.save();
            ctx.globalAlpha *= b2UI;

            drawM(ctx, '$\\rho\\sqrt{x_t^2 + b^2}$', oxL, 68, {
              size: 14.0, color: C.blueBright, align: 'center', weight: 'bold'
            });

            drawArrow(ctx, oxL + xMinL * sxL - 6, oyL, oxL + xMaxL * sxL + 14, oyL, C.axis, 1.2, 6);
            drawArrow(ctx, oxL, oyL + 8, oxL, topL + 4, C.axis, 1.2, 6);
            drawM(ctx, '$x_t$', oxL + xMaxL * sxL + 18, oyL, { size: 11.4, color: C.muted, align: 'left' });
            drawM(ctx, '$0$', oxL, oyL + 14, { size: 10.6, color: C.muted, align: 'center' });

            ctx.save();
            ctx.beginPath();
            ctx.rect(oxL + xMinL * sxL, topL, (xMaxL - xMinL) * sxL, botL - topL);
            ctx.clip();

            // Dashed ghost of original sharp V (b=0) once bCur > 0.01
            if (bCur > 0.005) {
              setDashSafe(ctx, [4, 4]);
              ctx.strokeStyle = 'rgba(148,163,184,0.34)';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(oxL + xMinL * sxL, oyL - RHO * Math.abs(xMinL) * syL);
              ctx.lineTo(oxL, oyL);
              ctx.lineTo(oxL + xMaxL * sxL, oyL - RHO * Math.abs(xMaxL) * syL);
              ctx.stroke();
              setDashSafe(ctx, []);
            }

            // Live continuous morphing curve
            ctx.strokeStyle = C.blueBright;
            ctx.lineWidth = 2.7;
            ctx.lineCap = 'round';
            ctx.beginPath();
            for (var li = 0; li <= 96; li++) {
              var lx = lerp(xMinL, xMaxL, li / 96);
              var lpx = oxL + lx * sxL;
              var lpy = oyL - fCoupled(lx, bCur, gCur) * syL;
              if (li === 0) ctx.moveTo(lpx, lpy);
              else ctx.lineTo(lpx, lpy);
            }
            ctx.stroke();
            ctx.restore();

            var xmL = xMinCoupled(bCur, gCur);
            var ymL = fCoupled(xmL, bCur, gCur);
            var pmxL = oxL + xmL * sxL;
            var pmyL = oyL - ymL * syL;

            // Horizontal flat tangent appears smoothly once bowl rounds
            if (bCur > 0.05) {
              var tanA = clamp01((bCur - 0.05) / 0.15);
              ctx.save();
              ctx.globalAlpha *= tanA;
              ctx.strokeStyle = C.blueBright;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(pmxL - 42, pmyL);
              ctx.lineTo(pmxL + 42, pmyL);
              ctx.stroke();
              ctx.restore();
            }

            if (Math.abs(xmL) > 0.01) {
              setDashSafe(ctx, [3, 3]);
              ctx.strokeStyle = 'rgba(251,146,60,0.75)';
              ctx.lineWidth = 1.3;
              ctx.beginPath();
              ctx.moveTo(pmxL, oyL);
              ctx.lineTo(pmxL, pmyL);
              ctx.stroke();
              setDashSafe(ctx, []);
              if (oxL - pmxL > 8) {
                drawArrow(ctx, oxL - 3, oyL - 8, pmxL + 3, oyL - 8, C.orange, 1.6, 5.5);
              }
              drawM(ctx, '$x_t^* = ' + xmL.toFixed(2) + '$', oxL, 368, {
                size: 12.6, color: C.orangeBright, align: 'center', weight: 'bold'
              });
            }

            drawGlowDot(ctx, pmxL, pmyL, 5.2, C.blueBright, 0.55);
            ctx.restore();
          }

          // RIGHT PLOT: Rigid Vertical V Translation -> Outgoing 0px Handoff into s65
          var handT = easeInOutCubic(seg(p, 0.926, 0.990));
          var curOx = lerp(576, S65_OX, handT);
          var curOy = lerp(326, S65_OY, handT);
          var curSx = lerp(230, S65_SX, handT);
          var curSy = lerp(4800, S65_SY, handT);
          var curXMin = lerp(-0.60, -1.00, handT);
          var curXMax = 0.60;
          var clipTop = lerp(92, 24, handT);
          var clipBot = lerp(342, 418, handT);

          ctx.save();
          ctx.globalAlpha = b2In;

          var axLeft = curOx + curXMin * curSx - 6;
          var axRight = curOx + curXMax * curSx + 16;
          var axTop = lerp(96, 38, handT);
          var axBot = lerp(334, 410, handT);
          drawArrow(ctx, axLeft, curOy, axRight, curOy, C.axis, 1.25, 6.2);
          drawArrow(ctx, curOx, axBot, curOx, axTop, C.axis, 1.25, 6.2);

          if (b2UI > 0.01) {
            drawM(ctx, '$x_t$', axRight + 5, curOy, { size: 11.4, color: C.muted, align: 'left', alpha: b2UI });
            drawM(ctx, '$0$', curOx, curOy + 14, { size: 10.6, color: C.muted, align: 'center', alpha: b2UI });
            drawM(ctx, '$\\rho(|x_t| + 0.80\\,b)$', 576, 68, {
              size: 14.0, color: C.goldBright, align: 'center', weight: 'bold', alpha: b2UI
            });
          }

          ctx.save();
          ctx.beginPath();
          ctx.rect(curOx + curXMin * curSx - 2, clipTop, (curXMax - curXMin) * curSx + 4, clipBot - clipTop);
          ctx.clip();

          // Dashed ghost of b=0 V-cone + upward rigid translation arrows
          if (b2UI > 0.01 && bCur > 0.005) {
            ctx.save();
            ctx.globalAlpha *= b2UI;
            setDashSafe(ctx, [4, 4]);
            ctx.strokeStyle = 'rgba(148,163,184,0.34)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(curOx + curXMin * curSx, curOy - RHO * Math.abs(curXMin) * curSy);
            ctx.lineTo(curOx, curOy);
            ctx.lineTo(curOx + curXMax * curSx, curOy - RHO * Math.abs(curXMax) * curSy);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Upward rigid-translation arrows visually showing pure vertical lift
            var liftPx = RHO * 0.80 * bCur * curSy;
            if (liftPx > 10) {
              var arrXs = [-0.30, 0.30];
              for (var ai = 0; ai < arrXs.length; ai++) {
                var ax = curOx + arrXs[ai] * curSx;
                var y0 = curOy - RHO * Math.abs(arrXs[ai]) * curSy;
                var y1 = curOy - fDecoupled(arrXs[ai], bCur, gCur) * curSy;
                if (y0 - y1 > 8) {
                  drawArrow(ctx, ax, y0 - 2, ax, y1 + 3, 'rgba(247,183,49,0.72)', 1.5, 5.5);
                }
              }
            }
            ctx.restore();
          }

          // Live rigidly translated V curve
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = lerp(2.8, 2.6, handT);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'miter';
          ctx.beginPath();
          ctx.moveTo(curOx + curXMin * curSx, curOy - fDecoupled(curXMin, bCur, gCur) * curSy);
          ctx.lineTo(curOx, curOy - fDecoupled(0, bCur, gCur) * curSy);
          ctx.lineTo(curOx + curXMax * curSx, curOy - fDecoupled(curXMax, bCur, gCur) * curSy);
          ctx.stroke();
          ctx.restore();

          if (b2UI > 0.01) {
            var kinkPy = curOy - fDecoupled(0, bCur, gCur) * curSy;
            ctx.save();
            ctx.globalAlpha *= b2UI;
            drawGlowDot(ctx, curOx, kinkPy, 5.2, C.goldBright, 0.55);

            if (gSweep > 0.25) {
              drawM(ctx, '$x_t^* = 0$', 576, 368, {
                size: 12.6, color: C.goldBright, align: 'center', weight: 'bold', alpha: easeOutCubic(seg(gSweep, 0.25, 0.70))
              });
            }
            ctx.restore();
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
