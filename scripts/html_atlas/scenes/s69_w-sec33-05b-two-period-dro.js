/**
 * Scene 12 (#w-sec33-05b-two-period-dro): 两期联合范数与连续不等式拆耦变换
 * Pure Continuous Morph & Inequality Chain Cinema (2 Beats, 28.0s, 780x440, #060910)
 *
 * Beat 1 (p = 0.000..0.520): Continuous 2D -> 3D Orthogonal Direct Sum + Vector Translation + Triangle Inequality
 *   - 0.000..0.140: Two 2D planes side-by-side (emerald R^2_t with x_t, a=0.40; cyan R^2_{t+1} with x_{t+1}, b=0.30).
 *   - 0.140..0.290: Continuous 3D perspective morph: origins & basis vectors smoothly rotate/slide into shared
 *     origin O=(176,278) with 90-deg orthogonal sheets (R^2_t horizontal ⊥ R^2_{t+1} vertical).
 *   - 0.290..0.410: Continuous vector translation: a glowing copy of b translates horizontally from O to Pa
 *     to form the 2-segment polyline O->Pa->Pab (a+b=0.70), while the amber 4D resultant O->Pab (0.50) spans across.
 *   - 0.400..0.520: Right side displays the geometric triangle inequality ||(x_t,x_{t+1})||_2 = sqrt(a^2+b^2) <= a+b.
 *
 * Beat 2 (p = 0.520..1.000): Pure Continuous Chained Inequality Transformation
 *   - Line 0 (y=76):  sup_{Q in B(P_hat)} [0.25 CVaR_5d^Q + 0.75 CVaR_10d^Q]
 *   - Line 1 (y=138): ① <= 名义目标 + rho [0.25 a + 0.75 sqrt(a^2+b^2)]
 *   - Line 2 (y=202): ② <= 名义目标 + rho [0.25 a + 0.75 (a+b)]         (arrow morphing sqrt -> (a+b))
 *   - Line 3 (y=260): =  名义目标 + rho (1.00 a + 0.75 b)                (combining 0.25a + 0.75a -> 1.00a)
 *   - Line 4 (y=324): ③ <= 名义目标 + rho (||x_t||_2 + 0.80||x_{t+1}||_2) (arrow lifting 0.75 -> 0.80 + gold flash)
 *   - Numeric check (y=392): 0.02375 <= 0.03125 <= 0.03200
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
    text: '#e2e8f0',
    slate: '#cbd5e1',
    muted: '#94a3b8'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.520,
      text: '推广到两期联合决策时，当期仓位 $x_t$ 与次期仓位 $x_{t+1}$ 分别位于两个正交的二维子空间，共同构成四维仓位向量。按四维欧氏距离求和定义，两期联合范数等于两段长度的平方和开根号 $\\sqrt{a^2+b^2}$；在正交截面内，直连斜边一定短于两段直角折线之和 $a+b$，由此确立了拆解两期耦合的几何三角不等式。'
    },
    {
      p0: 0.520, p1: 1.010,
      text: '接下来，我们对两期加权目标作连续不等式变换：先对 $5$ 日二维项与 $10$ 日四维项分别应用强对偶，得到含耦合根号的上界；随后利用三角不等式将根号项放大为 $a+b$，合并同类项后化为 $a+0.75b$；最后将次期系数从 $0.75$ 保守上调至 $0.80$ 并还原两期范数，便得到完全分离的分布鲁棒目标，且严格保持保守上界。'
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

  function measureExprW(ctx, expr, size, weight) {
    if (typeof root.measureMath === 'function') {
      var m = root.measureMath(ctx, expr, { size: size || 13, weight: weight || 'normal' });
      if (m && isFinite(m.width)) return m.width;
    }
    return String(expr || '').length * (size || 13) * 0.55;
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
        if (p < 0.522) {
          var b1Out = 1 - easeInOutCubic(seg(p, 0.502, 0.522));
          ctx.save();
          ctx.globalAlpha *= b1Out;

          var lenA = 148;
          var lenB = 112;
          var depthX = -52;
          var depthY = 32;

          var m = easeInOutCubic(seg(p, 0.140, 0.290));
          var grow = easeOutCubic(seg(p, 0.015, 0.110));
          var tr = easeInOutCubic(seg(p, 0.295, 0.410));

          var o1x = lerp(200, 176, m);
          var o1y = lerp(232, 278, m);
          var u1x = lerp(110, lenA, m);
          var u1y = 0;
          var v1x = lerp(0, depthX, m);
          var v1y = lerp(-96, depthY, m);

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

          drawM(ctx, '$\\mathbb{R}^2_t$', o1x + u1x * 0.95 + v1x * 0.68, o1y + v1y * 0.68 + 18, {
            size: 12.2, color: C.emeraldBright, align: 'center', weight: 'bold'
          });
          drawM(ctx, '$\\mathbb{R}^2_{t+1}$', o2x + u2x * 1.15 + v2x * 0.72 - 8, o2y + u2y * 1.15 + v2y * 0.72, {
            size: 12.2, color: C.cyanBright, align: 'right', weight: 'bold'
          });

          var aTipX = o1x + grow * lerp(-84, lenA, m);
          var aTipY = o1y + grow * lerp(-64, 0, m);
          drawArrow(ctx, o1x, o1y, aTipX, aTipY, C.emerald, 2.8, 8.5, C.emerald);
          drawM(ctx, '$x_t \\;(a=0.40)$', (o1x + aTipX) * 0.5, aTipY + (m > 0.5 ? 18 : -16), {
            size: 11.2, color: C.emeraldBright, align: 'center', weight: 'bold', halo: true
          });

          var bTipX = o2x + grow * lerp(-68, 0, m);
          var bTipY = o2y + grow * lerp(-52, -lenB, m);
          drawArrow(ctx, o2x, o2y, bTipX, bTipY, C.cyan, 2.8, 8.5, C.cyan);
          drawM(ctx, '$x_{t+1} \\;(b=0.30)$', lerp((o2x + bTipX) * 0.5, o2x - 14, m), lerp(bTipY - 16, o2y - lenB * 0.52, m), {
            size: 11.2, color: C.cyanBright, align: m > 0.5 ? 'right' : 'center', weight: 'bold', halo: true
          });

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

          if (tr > 0.01) {
            var Ox = 176, Oy = 278;
            var PaX = Ox + lenA, PaY = Oy;
            var PabX = PaX, PabY = Oy - lenB;
            var shiftX = lerp(Ox, PaX, tr);

            drawArrow(ctx, shiftX, Oy, shiftX, Oy - lenB, C.cyanBright, 2.5, 8.0, C.cyan);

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

            var pulseProg = seg(p, 0.405, 0.520);
            if (pulseProg > 0.01) {
              var uPoly = ((tSec * 0.55) % 1.0);
              var fracA = lenA / (lenA + lenB);
              var pxDot = uPoly <= fracA ? lerp(Ox, PaX, uPoly / fracA) : PaX;
              var pyDot = uPoly <= fracA ? Oy : lerp(Oy, PabY, (uPoly - fracA) / (1 - fracA));
              drawGlowDot(ctx, pxDot, pyDot, 4.2, C.goldBright, 0.75);
            }
          }

          // Right side: concise geometric triangle inequality conclusion only
          var geo1A = easeOutCubic(seg(p, 0.380, 0.435));
          var geo2A = easeOutCubic(seg(p, 0.435, 0.485));
          var gx = 408;

          if (geo1A > 0.01) {
            drawM(ctx, '$\\|(x_t, x_{t+1})\\|_2 = \\sqrt{a^2 + b^2}$', gx, 178, {
              size: 15.2, color: C.amberBright, align: 'left', weight: 'bold', alpha: geo1A
            });
          }
          if (geo2A > 0.01) {
            drawHairline(ctx, gx, 730, 214, 0.22 * geo2A);
            drawM(ctx, '$\\sqrt{a^2 + b^2} \\le a + b$', gx, 250, {
              size: 16.5, color: C.goldBright, align: 'left', weight: 'bold', alpha: geo2A
            });
            drawM(ctx, '$0.50 \\le 0.70$', gx + 36, 286, {
              size: 13.0, color: C.slate, align: 'left', alpha: geo2A
            });
          }

          ctx.restore();
        }

        // =====================================================================
        // BEAT 2 (p = 0.520..1.000): Pure Continuous Inequality Chain Transformation
        // =====================================================================
        if (p >= 0.520) {
          var b2In = easeOutCubic(seg(p, 0.520, 0.550));
          ctx.save();
          ctx.globalAlpha *= b2In;

          drawM(ctx, '两期最坏目标的连续不等式变换推导', 390, 28, {
            size: 13.4, color: C.slate, align: 'center', weight: 'bold'
          });

          var xOp = 72;
          var xEq = 102;
          var xNote = 532;
          var szEq = 14.6;

          // Line 0 (y = 76)
          var l0A = easeOutCubic(seg(p, 0.525, 0.575));
          if (l0A > 0.01) {
            drawM(ctx, '$\\sup_{Q \\in \\mathcal{B}_{\\tilde{\\rho}}(\\hat{P})}\\,[\\,0.25\\,\\text{CVaR}_{5\\text{d}}^{Q} + 0.75\\,\\text{CVaR}_{10\\text{d}}^{Q}\\,]$', xEq, 76, {
              size: 15.0, color: C.text, align: 'left', alpha: l0A
            });
          }

          // Line 1 (y = 138): ① <= 名义目标 + \rho [0.25 a + 0.75 sqrt(a^2+b^2)]
          var l1A = easeOutCubic(seg(p, 0.585, 0.645));
          var l1SqrtX = xEq;
          var l1SqrtW = 60;
          if (l1A > 0.01) {
            drawM(ctx, '①', xOp, 123, { size: 9.6, color: C.amberBright, align: 'center', alpha: l1A });
            drawM(ctx, '$\\le$', xOp, 138, { size: szEq, color: C.amberBright, align: 'center', weight: 'bold', alpha: l1A });

            var s1Pre = '名义目标 $+\\ \\rho\\,[\\,0.25\\,a + 0.75\\,$';
            var s1Mid = '$\\sqrt{a^2 + b^2}$';
            var s1End = '$\\,]$';
            var w1Pre = measureExprW(ctx, s1Pre, szEq, 'normal');
            var w1Mid = measureExprW(ctx, s1Mid, szEq, 'bold');
            l1SqrtX = xEq + w1Pre;
            l1SqrtW = w1Mid;

            drawM(ctx, s1Pre, xEq, 138, { size: szEq, color: C.text, align: 'left', alpha: l1A });
            drawM(ctx, s1Mid, l1SqrtX, 138, { size: szEq, color: C.amberBright, align: 'left', weight: 'bold', alpha: l1A });
            drawM(ctx, s1End, l1SqrtX + w1Mid, 138, { size: szEq, color: C.text, align: 'left', alpha: l1A });

            drawM(ctx, '5 日 (2D) 与 10 日 (4D) 分别取强对偶', xNote, 138, {
              size: 11.2, color: C.muted, align: 'left', alpha: l1A
            });
          }

          // Line 2 (y = 202): ② <= 名义目标 + \rho [0.25 a + 0.75 (a+b)]
          var l2A = easeOutCubic(seg(p, 0.665, 0.725));
          if (l2A > 0.01) {
            drawM(ctx, '②', xOp, 187, { size: 9.6, color: C.violetBright, align: 'center', alpha: l2A });
            drawM(ctx, '$\\le$', xOp, 202, { size: szEq, color: C.violetBright, align: 'center', weight: 'bold', alpha: l2A });

            var s2Pre = '名义目标 $+\\ \\rho\\,[\\,0.25\\,a + 0.75\\,$';
            var s2Mid = '$(a + b)$';
            var s2End = '$\\,]$';
            var w2Pre = measureExprW(ctx, s2Pre, szEq, 'normal');
            var w2Mid = measureExprW(ctx, s2Mid, szEq, 'bold');
            var l2MidX = xEq + w2Pre;

            var arr2T = easeOutCubic(seg(p, 0.665, 0.735));
            ctx.save();
            ctx.globalAlpha *= l2A * 0.90;
            drawArrow(ctx, l1SqrtX + l1SqrtW * 0.5, 153, lerp(l1SqrtX + l1SqrtW * 0.5, l2MidX + w2Mid * 0.5, arr2T), lerp(153, 188, arr2T), C.violetBright, 1.6, 6.0, null);
            ctx.restore();

            drawM(ctx, s2Pre, xEq, 202, { size: szEq, color: C.text, align: 'left', alpha: l2A });
            drawM(ctx, s2Mid, l2MidX, 202, { size: szEq, color: C.violetBright, align: 'left', weight: 'bold', alpha: l2A });
            drawM(ctx, s2End, l2MidX + w2Mid, 202, { size: szEq, color: C.text, align: 'left', alpha: l2A });

            drawM(ctx, '三角不等式 $\\sqrt{a^2+b^2} \\le a + b$', xNote, 202, {
              size: 11.2, color: C.violetBright, align: 'left', alpha: l2A
            });
          }

          // Line 3 (y = 260): = 名义目标 + \rho (1.00 a + 0.75 b)
          var l3A = easeOutCubic(seg(p, 0.755, 0.815));
          var l3075X = xEq + 200;
          var l3075W = 30;
          if (l3A > 0.01) {
            drawM(ctx, '$=$', xOp, 260, { size: szEq, color: C.slate, align: 'center', weight: 'bold', alpha: l3A });

            var s3Pre = '名义目标 $+\\ \\rho\\,(\\,1.00\\,a +\\ $';
            var s3Mid = '$0.75$';
            var s3End = '$\\,b\\,)$';
            var w3Pre = measureExprW(ctx, s3Pre, szEq, 'normal');
            var w3Mid = measureExprW(ctx, s3Mid, szEq, 'bold');
            l3075X = xEq + w3Pre;
            l3075W = w3Mid;

            drawM(ctx, s3Pre, xEq, 260, { size: szEq, color: C.text, align: 'left', alpha: l3A });
            drawM(ctx, s3Mid, l3075X, 260, { size: szEq, color: C.cyanBright, align: 'left', weight: 'bold', alpha: l3A });
            drawM(ctx, s3End, l3075X + w3Mid, 260, { size: szEq, color: C.text, align: 'left', alpha: l3A });

            drawM(ctx, '合并同类项：$0.25\\,a + 0.75\\,a = 1.00\\,a$', xNote, 260, {
              size: 11.2, color: C.cyanBright, align: 'left', alpha: l3A
            });
          }

          // Line 4 (y = 324): ③ <= 名义目标 + \rho (||x_t||_2 + 0.80 ||x_{t+1}||_2)
          var l4A = easeOutCubic(seg(p, 0.840, 0.905));
          if (l4A > 0.01) {
            drawM(ctx, '③', xOp, 309, { size: 9.6, color: C.goldBright, align: 'center', alpha: l4A });
            drawM(ctx, '$\\le$', xOp, 324, { size: szEq + 0.6, color: C.goldBright, align: 'center', weight: 'bold', alpha: l4A });

            var s4Pre = '名义目标 $+\\ \\rho\\,(\\,\\|x_t\\|_2 +\\ $';
            var s4Mid = '$0.80$';
            var s4End = '$\\,\\|x_{t+1}\\|_2\\,)$';
            var w4Pre = measureExprW(ctx, s4Pre, szEq + 0.4, 'normal');
            var w4Mid = measureExprW(ctx, s4Mid, szEq + 0.4, 'bold');
            var w4End = measureExprW(ctx, s4End, szEq + 0.4, 'bold');
            var l4080X = xEq + w4Pre;

            var arr4T = easeOutCubic(seg(p, 0.840, 0.910));
            ctx.save();
            ctx.globalAlpha *= l4A * 0.90;
            drawArrow(ctx, l3075X + l3075W * 0.5, 274, lerp(l3075X + l3075W * 0.5, l4080X + w4Mid * 0.5, arr4T), lerp(274, 309, arr4T), C.goldBright, 1.6, 6.0, null);
            ctx.restore();

            ctx.save();
            ctx.globalAlpha *= l4A;
            var gCx = xEq + 168 + (w4Pre + w4Mid + w4End - 168) * 0.5;
            var bloom = ctx.createRadialGradient(gCx, 324, 6, gCx, 324, 118);
            bloom.addColorStop(0, 'rgba(247,183,49,0.22)');
            bloom.addColorStop(1, 'rgba(247,183,49,0)');
            ctx.fillStyle = bloom;
            ctx.beginPath();
            ctx.ellipse(gCx, 324, 130, 26, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            drawM(ctx, s4Pre, xEq, 324, { size: szEq + 0.4, color: C.goldBright, align: 'left', weight: 'bold', alpha: l4A });
            drawM(ctx, s4Mid, l4080X, 324, { size: szEq + 0.4, color: C.goldBright, align: 'left', weight: 'bold', alpha: l4A });
            drawM(ctx, s4End, l4080X + w4Mid, 324, { size: szEq + 0.4, color: C.goldBright, align: 'left', weight: 'bold', alpha: l4A });

            drawM(ctx, '$0.75 \\rightarrow 0.80$ 保守上调，还原两期范数', xNote, 324, {
              size: 11.2, color: C.goldBright, align: 'left', weight: 'bold', alpha: l4A
            });

            var lockFlash = seg(p, 0.880, 0.925);
            if (lockFlash > 0.01 && lockFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, l4080X + w4Mid * 0.5, 324, 34, lockFlash, { color: C.gold, sparks: 10 });
            }
          }

          // Numeric check (y = 392)
          var numA = easeOutCubic(seg(p, 0.910, 0.960));
          if (numA > 0.01) {
            drawHairline(ctx, 76, 704, 366, 0.22 * numA);
            drawM(ctx, '代入 $a=0.40,\\; b=0.30,\\; \\rho=0.05$：$\\;0.02375 \\;\\le\\; 0.03125 \\;\\le\\; 0.03200$（严格保守上界）', 390, 392, {
              size: 12.2, color: C.goldBright, align: 'center', weight: 'bold', alpha: numA
            });
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
