/**
 * Scene 63 (#w-sec33-04-cauchy-schwarz): 最坏扰动方向：单点扰动 δ 绕圆一周与 Cauchy–Schwarz 上界
 * Section 3.3.3 — 3-Act, 24.0s 3Blue1Brown OR Cinema (Scheme B: precedes §3.3.4 Wasserstein ball)
 *
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 * Handoff In  (from s61): GOLD circle at (250, 225), r = 110 px, labeled d = 0.05.
 * Handoff Out (to   s62): VIOLET Wasserstein ball at (240, 220), r = 120 px, CYAN P_hat center, radius labeled rho_tilde = 0.0025.
 *
 * Act 1 (p = 0.00..0.34): 额外损失 = 内积 (x_k = (-0.40, +0.30), 3-4-5 triangle, ΔL = +δ^T x_k)
 * Act 2 (p = 0.34..0.68): 绕圆旋转三次停顿 (θ = 180° → 90° → 0°, projection shadow + vertical gauge)
 * Act 3 (p = 0.68..1.00): 柯西–施瓦茨上界 (0.025 cos θ curve, d||x_k||_2 bound, handoff to §3.3.4 s62)
 *
 * Registers: window.SCENE_STUDIO['w-sec33-04-cauchy-schwarz']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  // Strict Section 1.2 Visual Bible Lifetime Color Mapping
  var C = {
    bg: '#060910',
    pillBg: 'rgba(8,13,24,0.96)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    magenta: '#e879f9',
    magentaBright: '#f5d0fe',
    text: '#e2e8f0',
    muted: '#64748b',
    axis: 'rgba(148,163,184,0.44)',
    grid: 'rgba(148,163,184,0.10)',
    q2Fill: 'rgba(52,211,153,0.04)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '设单点衍生品收益扰动向量为 $\\delta=(\\delta_{\\text{fut}},\\delta_{\\text{put}})^\\top$，最大欧氏步长为 $d=0.05$。将受扰动收益 $\\Sigma-\\delta^\\top$ 代入组合损失公式，额外损失恰好等于内积 $\\Delta L=\\delta^\\top x_k$；对持仓 $x_k=(-0.40,+0.30)^\\top$，其欧氏范数为 $\\|x_k\\|_2=0.50$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '令扰动向量 $\\delta$ 沿半径 $d=0.05$ 的圆周旋转：反向 $\\theta=180°$ 时额外损失为 $-0.025$（反而获利）；正交 $\\theta=90°$ 时盈亏抵消为 $0$；仅当 $\\delta^*$ 与 $x_k$ 完全同向（$\\theta=0°$）时，期货空头与认沽多头同步承压，损失跃升至最大值 $+0.025$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '由柯西–施瓦茨不等式 $\\delta^\\top x_k=\\|\\delta\\|_2\\|x_k\\|_2\\cos\\theta\\le d\\|x_k\\|_2=0.025$，最坏扰动方向具有唯一封闭解 $\\delta^*=d\\,\\frac{x_k}{\\|x_k\\|_2}=(-0.04,+0.03)^\\top$；下一节将把单点步长放回半径 $\\tilde{\\rho}=0.0025$ 的分布球中解释 $20$ 倍尾部放大。'
    }
  ];

  // Exact numerical constants (Section 3 Numbers Table)
  var XK_FUT = -0.40;
  var XK_PUT = 0.30;
  var XK_NORM = 0.50;
  var STEP_D = 0.05;
  var MAX_DOT = 0.025; // STEP_D * XK_NORM
  var U_FUT = -0.80;   // XK_FUT / XK_NORM
  var U_PUT = 0.60;    // XK_PUT / XK_NORM
  var PHI0 = Math.atan2(U_PUT, U_FUT); // 143.1301 deg in math coords (+y up)

  // ---------------------------------------------------------------------------
  // Pure Math & Easing Helpers
  // ---------------------------------------------------------------------------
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
    var u = clamp01(t);
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
  }

  // Opaque dark pill behind text drawn AFTER curves & circle rims
  function drawSoftHalo(ctx, x, y, rx, ry, alpha) {
    if (alpha <= 0.01) return;
    var w = Math.max(rx * 1.7, 26);
    var h = Math.max(ry * 1.7, 18);
    var px = x - w * 0.5;
    var py = y - h * 0.5;
    var rad = Math.min(6, w * 0.5, h * 0.5);
    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);
    ctx.fillStyle = C.pillBg;
    ctx.beginPath();
    ctx.moveTo(px + rad, py);
    ctx.lineTo(px + w - rad, py);
    ctx.quadraticCurveTo(px + w, py, px + w, py + rad);
    ctx.lineTo(px + w, py + h - rad);
    ctx.quadraticCurveTo(px + w, py + h, px + w - rad, py + h);
    ctx.lineTo(px + rad, py + h);
    ctx.quadraticCurveTo(px, py + h, px, py + h - rad);
    ctx.lineTo(px, py + rad);
    ctx.quadraticCurveTo(px, py, px + rad, py);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawArrow(ctx, x0, y0, x1, y1, color, lw, headLen) {
    var dx = x1 - x0;
    var dy = y1 - y0;
    var len = Math.hypot(dx, dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 9, len * 0.45);
    var hw = hl * 0.48;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 - ux * hl * 0.72, y1 - uy * hl * 0.72);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - ux * hl - uy * hw, y1 - uy * hl + ux * hw);
    ctx.lineTo(x1 - ux * hl + uy * hw, y1 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGlowingDot(ctx, x, y, r, color, glowAlpha) {
    ctx.save();
    var ga = glowAlpha !== undefined ? glowAlpha : 0.42;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= ga;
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

  // Compute angle theta (degrees, 180 -> 90 -> 0) with three pauses synced to Act 2 (0.34..0.68)
  function computeThetaDeg(p) {
    if (p < 0.415) return 180.0;
    if (p < 0.472) {
      return lerp(180.0, 90.0, easeInOutCubic(seg(p, 0.415, 0.472)));
    }
    if (p < 0.525) return 90.0;
    if (p < 0.585) {
      return lerp(90.0, 0.0, easeInOutCubic(seg(p, 0.525, 0.585)));
    }
    return 0.0;
  }

  function mixRgb(r0, g0, b0, r1, g1, b1, t, a) {
    var u = clamp01(t);
    var r = Math.round(lerp(r0, r1, u));
    var g = Math.round(lerp(g0, g1, u));
    var b = Math.round(lerp(b0, b1, u));
    if (a !== undefined) {
      return 'rgba(' + r + ',' + g + ',' + b + ',' + clamp01(a).toFixed(3) + ')';
    }
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function formatSigned3(val) {
    if (Math.abs(val) < 0.0005) return '0.000';
    return (val > 0 ? '+' : '-') + Math.abs(val).toFixed(3);
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec33-04-cauchy-schwarz'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Sync documentary subtitle bar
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

        // Uniform 780x440 full-bleed fit (canvas zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle deep-space radial atmosphere
        var bgGrad = ctx.createRadialGradient(390, 220, 34, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Subtle impact shake at Pause 3 lock (p = 0.585..0.625, amplitude <= 2 px)
        var shakeHandle = null;
        if (p >= 0.585 && p <= 0.625 && typeof root.applyImpactShake === 'function') {
          var sProg = seg(p, 0.585, 0.625);
          var sImp = Math.sin(sProg * Math.PI) * (1 - 0.5 * sProg);
          shakeHandle = root.applyImpactShake(ctx, sImp, t, { maxAmp: 1.8, freq: 44 });
        }

        // -------------------------------------------------------------------
        // Persistent Geometry Coordinates & Outgoing Handoff to s62 (p = 0.92..1.00)
        // Morphs GOLD d=0.05 circle (250, 225, r=110) -> VIOLET ball (240, 220, r=120)
        // -------------------------------------------------------------------
        var handoffU = easeInOutCubic(seg(p, 0.925, 0.980));
        var vecFadeOut = 1 - easeInOutCubic(seg(p, 0.920, 0.948));
        var ballInA = easeOutCubic(seg(p, 0.954, 0.982));

        var cx = lerp(250, 240, handoffU);
        var cy = lerp(225, 220, handoffU);
        var diskR = lerp(110, 120, handoffU);
        var sRatio = diskR / 110;
        var scaleX = 400;

        // Endpoints of x_k = (-0.40, +0.30) in canvas coords (+y down)
        var xkGrow = easeOutCubic(seg(p, 0.015, 0.115));
        var xkFullX = cx + XK_FUT * scaleX;
        var xkFullY = cy - XK_PUT * scaleX;
        var xkTipX = lerp(cx, xkFullX, xkGrow);
        var xkTipY = lerp(cy, xkFullY, xkGrow);

        // Delta state (active from Act 2 p >= 0.340 until handoff fade-out)
        var deltaAlpha = easeOutCubic(seg(p, 0.340, 0.365)) * vecFadeOut;
        var thetaDeg = computeThetaDeg(p);
        var thetaRad = thetaDeg * Math.PI / 180;
        var alphaMath = PHI0 - thetaRad; // math angle (+y up): -36.87 -> +53.13 -> +143.13
        var cosT = Math.cos(thetaRad);
        var dotVal = MAX_DOT * cosT;

        var dTipX = cx + diskR * Math.cos(alphaMath);
        var dTipY = cy - diskR * Math.sin(alphaMath);

        // Projection of delta onto the line of x_k (in delta pixel scale)
        var projLen = diskR * cosT;
        var projX = cx + projLen * U_FUT;
        var projY = cy - projLen * U_PUT;

        // Right-panel Act fade envelopes (strict zero overlap, synced to 0.34 / 0.68)
        var act1RightA = easeOutCubic(seg(p, 0.035, 0.065)) * (1 - easeInOutCubic(seg(p, 0.320, 0.342)));
        var act2RightA = easeOutCubic(seg(p, 0.344, 0.368)) * (1 - easeInOutCubic(seg(p, 0.662, 0.682)));
        var act3RightA = easeOutCubic(seg(p, 0.686, 0.712)) * (1 - easeInOutCubic(seg(p, 0.916, 0.938)));

        // -------------------------------------------------------------------
        // 1. x-Plane Axes + Feasible Q2 Subtle Tint (fade out cleanly before s62 ball)
        // -------------------------------------------------------------------
        var axesA = easeOutCubic(seg(p, 0.00, 0.045)) * (1 - easeInOutCubic(seg(p, 0.920, 0.946)));
        var axisLeft = cx - 204;
        var axisRight = cx + 176;
        var axisTop = cy - 181;
        var axisBot = cy + 166;

        if (axesA > 0.01) {
          ctx.save();
          ctx.globalAlpha = axesA;

          // Feasible Quadrant II (x_fut <= 0, x_put >= 0) subtle EMERALD wash
          ctx.fillStyle = C.q2Fill;
          ctx.fillRect(axisLeft, axisTop, cx - axisLeft, cy - axisTop);

          // Subtle coordinate axes
          drawArrow(ctx, axisLeft, cy, axisRight, cy, C.axis, 1.25, 7);
          drawArrow(ctx, cx, axisBot, cx, axisTop, C.axis, 1.25, 7);

          // Axis labels
          root.drawMath(ctx, '$x_{\\text{fut}}$', axisRight - 2, cy + 18, {
            size: 12, color: C.muted, align: 'right', baseline: 'middle'
          });
          root.drawMath(ctx, '$x_{\\text{put}}$', cx + 10, axisTop + 4, {
            size: 12, color: C.muted, align: 'left', baseline: 'middle'
          });

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 2. Persistent Circle: GOLD d = 0.05 (250,225,r=110) -> VIOLET ball (240,220,r=120)
        // -------------------------------------------------------------------
        ctx.save();
        var diskGrad = ctx.createRadialGradient(cx, cy, lerp(4, 6, handoffU), cx, cy, diskR);
        diskGrad.addColorStop(0, mixRgb(247, 183, 49, 167, 139, 250, handoffU, lerp(0.11, 0.10, handoffU)));
        diskGrad.addColorStop(0.75, mixRgb(247, 183, 49, 167, 139, 250, handoffU, 0.055));
        diskGrad.addColorStop(1, mixRgb(247, 183, 49, 167, 139, 250, handoffU, lerp(0.02, 0.14, handoffU)));
        ctx.fillStyle = diskGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, diskR, 0, Math.PI * 2);
        ctx.fill();

        // Outer ring morphs cleanly GOLD (#f7b731) -> VIOLET (#a78bfa)
        ctx.strokeStyle = handoffU <= 0.001
          ? C.gold
          : (handoffU >= 0.999 ? C.violet : mixRgb(247, 183, 49, 167, 139, 250, handoffU));
        ctx.lineWidth = lerp(1.9, 2.0, handoffU);
        ctx.beginPath();
        ctx.arc(cx, cy, diskR, 0, Math.PI * 2);
        ctx.stroke();

        // Dashed GOLD radius indicator & d = 0.05 label (fades out cleanly during handoff)
        if (vecFadeOut > 0.01) {
          ctx.save();
          ctx.globalAlpha = vecFadeOut;
          var rRadAng = 0.75 * Math.PI; // canvas +135 deg = bottom-left
          var rEndX = cx + diskR * Math.cos(rRadAng);
          var rEndY = cy + diskR * Math.sin(rRadAng);
          setDashSafe(ctx, [4, 4]);
          ctx.strokeStyle = 'rgba(247,183,49,0.58)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(rEndX, rEndY);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Radius label d = 0.05 (matches s61 closing handoff at p = 0.00)
          var stepLblX = cx - 0.76 * diskR;
          var stepLblY = cy + 0.88 * diskR;
          drawSoftHalo(ctx, stepLblX - 28, stepLblY, 36, 14, 0.8 * vecFadeOut);
          root.drawMath(ctx, '$d = 0.05$', stepLblX, stepLblY, {
            size: 13.5, color: C.goldBright, align: 'right', baseline: 'middle'
          });
          ctx.restore();
        }
        ctx.restore();

        // -------------------------------------------------------------------
        // 3. Act 1: 3-4-5 Right Triangle & Position Explanation (p = 0.04..0.34)
        // -------------------------------------------------------------------
        var triIn = easeOutCubic(seg(p, 0.045, 0.110));
        var triOut = 1 - easeInOutCubic(seg(p, 0.320, 0.342));
        var triA = triIn * triOut;

        if (triA > 0.01) {
          ctx.save();
          ctx.globalAlpha = triA;

          setDashSafe(ctx, [4, 4]);
          ctx.strokeStyle = 'rgba(52,211,153,0.55)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(xkFullX, cy);
          ctx.lineTo(xkFullX, xkFullY);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Small right-angle corner mark at (xkFullX, cy)
          ctx.strokeStyle = 'rgba(52,211,153,0.65)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(xkFullX + 9, cy);
          ctx.lineTo(xkFullX + 9, cy - 9);
          ctx.lineTo(xkFullX, cy - 9);
          ctx.stroke();

          // Leg labels 0.40 and 0.30
          drawSoftHalo(ctx, (cx + xkFullX) * 0.5, cy + 18, 22, 11, triA);
          root.drawMath(ctx, '$0.40$', (cx + xkFullX) * 0.5, cy + 18, {
            size: 12, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });
          drawSoftHalo(ctx, xkFullX - 18, (cy + xkFullY) * 0.5, 22, 11, triA);
          root.drawMath(ctx, '$0.30$', xkFullX - 10, (cy + xkFullY) * 0.5, {
            size: 12, color: C.emeraldBright, align: 'right', baseline: 'middle'
          });

          // Hypotenuse norm label cleanly above x_k tip
          root.drawMath(ctx, '$\\|x_k\\|_2 = 0.50$', xkFullX, xkFullY - 16, {
            size: 12.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
          });

          // Position description at top-left (strictly clear of x_put at x=260, y=48)
          root.drawMath(ctx, '$x_k$：空 40% 期货，买 30% 认沽', 28, 36, {
            size: 12.5, color: C.emeraldBright, align: 'left', baseline: 'middle'
          });

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 4. Act 2 & 3: Projection Line, Angle Arc, and Right-Angle Mark
        // -------------------------------------------------------------------
        if (deltaAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = deltaAlpha;

          // Subtle guide line along the full x_k axis (both positive and negative directions)
          var guideFade = 1 - handoffU;
          if (guideFade > 0.02) {
            ctx.save();
            ctx.globalAlpha = deltaAlpha * guideFade * 0.34;
            setDashSafe(ctx, [3, 4]);
            ctx.strokeStyle = C.emerald;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(cx - diskR * 1.12 * U_FUT, cy + diskR * 1.12 * U_PUT);
            ctx.lineTo(xkFullX, xkFullY);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          }

          // Projection shadow of delta onto x_k line (visible when |cosT| > 0.02)
          var projVis = (1 - handoffU) * clamp01((Math.abs(cosT) - 0.01) / 0.06);
          if (projVis > 0.01 && thetaDeg > 1.5) {
            // Dashed perpendicular drop line from delta tip to projection foot
            ctx.save();
            ctx.globalAlpha = deltaAlpha * (1 - handoffU) * 0.55;
            setDashSafe(ctx, [3, 3]);
            ctx.strokeStyle = C.magentaBright;
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.moveTo(dTipX, dTipY);
            ctx.lineTo(projX, projY);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();

            // Translucent MAGENTA shadow bar along x_k line
            ctx.save();
            ctx.globalAlpha = deltaAlpha * projVis * 0.52;
            ctx.strokeStyle = C.magenta;
            ctx.lineWidth = 5.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(projX, projY);
            ctx.stroke();
            ctx.restore();
          }

          // Angle arc theta between x_k and delta (canvas angle = -mathAngle)
          if (thetaDeg > 10 && guideFade > 0.02) {
            var aX = -PHI0;            // canvas angle of x_k (-143.13 deg)
            var aD = aX + thetaRad;    // canvas angle of delta
            var arcR = 30 * sRatio;
            var arcA = deltaAlpha * guideFade * clamp01((thetaDeg - 10) / 16);

            ctx.save();
            ctx.globalAlpha = arcA;
            ctx.strokeStyle = 'rgba(232,121,249,0.72)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cx, cy, arcR, aX, aD, false);
            ctx.stroke();

            // Place theta symbol on bisector when arc is wide enough (and not near 90° right-angle box)
            var midAng = aX + thetaRad * 0.5;
            var lblR = (Math.abs(thetaDeg - 90) < 12) ? 44 * sRatio : 43 * sRatio;
            var tLblX = cx + lblR * Math.cos(midAng);
            var tLblY = cy + lblR * Math.sin(midAng);
            drawSoftHalo(ctx, tLblX, tLblY, 12, 11, arcA);
            root.drawMath(ctx, '$\\theta$', tLblX, tLblY, {
              size: 12.5, color: C.magentaBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }

          // Right-angle small square at Pause 2 (theta ≈ 90°)
          var orthoProx = clamp01(1 - Math.abs(thetaDeg - 90) / 5.0);
          if (orthoProx > 0.01 && guideFade > 0.02) {
            var sq = 13 * sRatio;
            // Unit vectors in canvas coords: x_k = (U_FUT, -U_PUT), delta_bot = (+0.60, -0.80)
            var ux1 = U_FUT, uy1 = -U_PUT;
            var ux2 = Math.cos(alphaMath), uy2 = -Math.sin(alphaMath);
            ctx.save();
            ctx.globalAlpha = deltaAlpha * orthoProx * guideFade;
            ctx.strokeStyle = C.magentaBright;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(cx + ux1 * sq, cy + uy1 * sq);
            ctx.lineTo(cx + (ux1 + ux2) * sq, cy + (uy1 + uy2) * sq);
            ctx.lineTo(cx + ux2 * sq, cy + uy2 * sq);
            ctx.stroke();
            ctx.restore();
          }

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 5. EMERALD Position Vector x_k (drawn above guides, below delta*)
        // -------------------------------------------------------------------
        if (xkGrow > 0.01 && vecFadeOut > 0.01) {
          ctx.save();
          ctx.globalAlpha = vecFadeOut;
          drawArrow(ctx, cx, cy, xkTipX, xkTipY, C.emerald, 2.7, 10);
          drawGlowingDot(ctx, xkTipX, xkTipY, 3.6, C.emeraldBright, 0.35);

          // Compact x_k label in Act 2 & Act 3 (strictly after Act 1 triangle fades)
          var compactXkA = easeOutCubic(seg(p, 0.342, 0.365)) * vecFadeOut;
          if (compactXkA > 0.01) {
            ctx.globalAlpha = compactXkA;
            var xkLblX = Math.max(54, xkTipX);
            var xkLblY = xkTipY - 16;
            drawSoftHalo(ctx, xkLblX, xkLblY, 32, 12, compactXkA);
            root.drawMath(ctx, '$x_k\\ (0.50)$', xkLblX, xkLblY, {
              size: 12.5, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
          }
          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 6. MAGENTA Perturbation Vector δ (drawn on top so δ* shines clearly)
        // -------------------------------------------------------------------
        if (deltaAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = deltaAlpha;

          var isLocked = (thetaDeg < 1.0);
          var dColor = isLocked ? C.magentaBright : C.magenta;
          drawArrow(ctx, cx, cy, dTipX, dTipY, dColor, isLocked ? 3.1 : 2.6, 10);
          drawGlowingDot(ctx, dTipX, dTipY, isLocked ? 4.4 : 3.6, isLocked ? C.goldBright : C.magentaBright, isLocked ? 0.65 : 0.40);

          // Smart label placement: radial outward normally, smoothly shifting clear of BOTH
          // the green x_k shaft (26 px perpendicular) AND the gold circle rim (18 px outside)
          var radUx = Math.cos(alphaMath);
          var radUy = -Math.sin(alphaMath);
          var perpBlend = easeInOutCubic(clamp01((32 - thetaDeg) / 28));
          var offX = lerp(radUx * 20, 4 * sRatio, perpBlend);
          var offY = lerp(radUy * 20, -30 * sRatio, perpBlend);
          var dLblX = dTipX + offX;
          var dLblY = dTipY + offY;

          var dSym = '$\\delta$';
          if (Math.abs(thetaDeg - 90) < 4) dSym = '$\\delta_\\bot$';
          else if (thetaDeg < 4) dSym = '$\\delta^*$';

          drawSoftHalo(ctx, dLblX, dLblY, 16, 12, deltaAlpha);
          root.drawMath(ctx, dSym, dLblX, dLblY, {
            size: 14,
            color: isLocked ? C.goldBright : C.magentaBright,
            align: 'center',
            baseline: 'middle'
          });

          ctx.restore();
        }

        // Origin crisp pivot dot (fades out before CYAN P_hat center appears)
        var pivotA = 1 - easeInOutCubic(seg(p, 0.940, 0.958));
        if (pivotA > 0.01) {
          ctx.save();
          ctx.globalAlpha = pivotA;
          drawGlowingDot(ctx, cx, cy, 3.0, C.text, 0.25);
          ctx.restore();
        }

        // Impact flash when δ locks onto δ* (Pause 3, p = 0.585..0.635)
        if (p >= 0.585 && p <= 0.635 && typeof root.drawImpactFlash === 'function') {
          var flashP = seg(p, 0.585, 0.635);
          root.drawImpactFlash(ctx, dTipX, dTipY, 44, flashP, {
            color: C.gold,
            sparks: 12
          });
        }

        // Dual-scale note (Visual Bible Section 1.3), bottom-left, clear of all formulas
        var scaleNoteA = easeOutCubic(seg(p, 0.09, 0.14)) * (1 - easeInOutCubic(seg(p, 0.916, 0.938)));
        if (scaleNoteA > 0.01) {
          ctx.save();
          ctx.globalAlpha = scaleNoteA;
          root.drawMath(ctx, '两向量各用其刻度，决定内积的是夹角', 28, 412, {
            size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
          });
          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 7. ACT 1 RIGHT ZONE (p = 0.04..0.31): Three-step Inner Product Derivation
        // -------------------------------------------------------------------
        if (act1RightA > 0.01) {
          ctx.save();
          var rx = 472;

          // Step 1: L = -(h + Σ x_k)
          var s1A = easeOutCubic(seg(p, 0.045, 0.078)) * act1RightA;
          if (s1A > 0.01) {
            ctx.globalAlpha = s1A;
            root.drawMath(ctx, '名义组合损失', rx, 112, {
              size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '$L = -(h + \\Sigma\\, x_k)$', rx, 138, {
              size: 17, color: C.text, align: 'left', baseline: 'middle'
            });
          }

          // Step 2: Σ → Σ - δ^T  =>  ΔL = +δ^T x_k (explicit sign bridge)
          var s2A = easeOutCubic(seg(p, 0.082, 0.114)) * act1RightA;
          if (s2A > 0.01) {
            ctx.globalAlpha = s2A;
            root.drawMath(ctx, '扣掉扰动（负负得正）', rx, 184, {
              size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            var m2a = root.drawMath(ctx, '$\\Sigma$ → $\\Sigma - $', rx, 210, {
              size: 16.5, color: C.text, align: 'left', baseline: 'middle'
            });
            var m2b = root.drawMath(ctx, '$\\delta^\\top$', rx + m2a.width + 2, 210, {
              size: 16.5, color: C.magentaBright, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\Rightarrow \\Delta L = +\\delta^\\top x_k$', rx + m2a.width + m2b.width + 8, 210, {
              size: 15.5, color: C.text, align: 'left', baseline: 'middle'
            });
          }

          // Step 3: ΔL = +δ^T x_k (dual-color MAGENTA δ^T + EMERALD x_k)
          var s3A = easeOutCubic(seg(p, 0.116, 0.146)) * act1RightA;
          if (s3A > 0.01) {
            ctx.globalAlpha = s3A;
            root.drawMath(ctx, '额外损失恰好是内积', rx, 260, {
              size: 11.5, color: C.goldBright, align: 'left', baseline: 'middle'
            });
            var m3a = root.drawMath(ctx, '$\\Delta L = +$', rx, 290, {
              size: 19, color: C.text, align: 'left', baseline: 'middle'
            });
            var m3b = root.drawMath(ctx, '$\\delta^\\top$', rx + m3a.width + 3, 290, {
              size: 19, color: C.magentaBright, align: 'left', baseline: 'middle'
            });
            var m3c = root.drawMath(ctx, '$x_k$', rx + m3a.width + 3 + m3b.width + 4, 290, {
              size: 19, color: C.emeraldBright, align: 'left', baseline: 'middle'
            });

            // Clean accent underline (no box)
            var totalW = m3a.width + 3 + m3b.width + 4 + m3c.width;
            ctx.strokeStyle = 'rgba(247,183,49,0.58)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(rx, 308);
            ctx.lineTo(rx + totalW, 308);
            ctx.stroke();
          }

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 8. ACT 2 RIGHT ZONE (p = 0.316..0.700): Vertical Gauge + 3 Pauses
        // -------------------------------------------------------------------
        if (act2RightA > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2RightA;

          // Vertical Gauge at x = 720, y in [120, 330]
          var gX = 720;
          var gTop = 120;
          var gBot = 330;
          var gMid = (gTop + gBot) * 0.5; // 225
          var gHalf = (gBot - gTop) * 0.5; // 105
          var gValY = gMid - (dotVal / MAX_DOT) * gHalf;

          // Gauge header
          root.drawMath(ctx, '$\\delta^\\top x_k$', gX, 94, {
            size: 13.5, color: C.text, align: 'center', baseline: 'middle'
          });

          // Track background
          ctx.fillStyle = 'rgba(148,163,184,0.14)';
          ctx.fillRect(gX - 5, gTop, 10, gBot - gTop);

          // Active bar fill from zero line to current value
          var atPeak = (thetaDeg < 1.5);
          var barCol = atPeak
            ? C.gold
            : (dotVal >= 0 ? C.magenta : 'rgba(232,121,249,0.48)');
          ctx.fillStyle = barCol;
          var barTopY = Math.min(gMid, gValY);
          var barH = Math.abs(gValY - gMid);
          if (barH > 0.5) {
            ctx.fillRect(gX - 5, barTopY, 10, barH);
          }

          // Gauge tick lines & labels (right-aligned at gX - 16 = 704)
          ctx.strokeStyle = 'rgba(247,183,49,0.65)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(gX - 10, gTop);
          ctx.lineTo(gX + 10, gTop);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(148,163,184,0.55)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(gX - 10, gMid);
          ctx.lineTo(gX + 10, gMid);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(gX - 10, gBot);
          ctx.lineTo(gX + 10, gBot);
          ctx.stroke();

          root.drawMath(ctx, '$+0.025$', gX - 14, gTop, {
            size: 11.5, color: C.goldBright, align: 'right', baseline: 'middle'
          });
          root.drawMath(ctx, '$0$', gX - 14, gMid, {
            size: 11.5, color: C.muted, align: 'right', baseline: 'middle'
          });
          root.drawMath(ctx, '$-0.025$', gX - 14, gBot, {
            size: 11.5, color: C.muted, align: 'right', baseline: 'middle'
          });

          // Live needle dot on gauge
          drawGlowingDot(ctx, gX, gValY, 4.5, atPeak ? C.goldBright : C.magentaBright, 0.55);

          // Mid-right live readout column (x = 446, cleanly separated from gauge ticks >= 660)
          var colX = 446;
          var thetaStr = Math.round(thetaDeg) + '°';
          root.drawMath(ctx, '$\\theta = ' + thetaStr + '$', colX, 122, {
            size: 15, color: atPeak ? C.goldBright : C.magentaBright, align: 'left', baseline: 'middle'
          });
          root.drawMath(ctx, '$\\delta^\\top x_k = 0.025\\cos\\theta$', colX, 154, {
            size: 14.5, color: C.text, align: 'left', baseline: 'middle'
          });
          root.drawMath(ctx, '$= ' + formatSigned3(dotVal) + '$', colX, 190, {
            size: 21,
            color: atPeak ? C.goldBright : (Math.abs(dotVal) < 0.0005 ? C.text : C.magentaBright),
            align: 'left',
            baseline: 'middle'
          });

          // Three mutually exclusive pause annotations (strict zero overlap, synced to Act 2)
          var p1NoteA = easeOutCubic(seg(p, 0.352, 0.370)) * (1 - easeInOutCubic(seg(p, 0.415, 0.435)));
          if (p1NoteA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2RightA * p1NoteA;
            root.drawMath(ctx, '$\\delta = (+0.04,\\ -0.03)$', colX, 248, {
              size: 13.5, color: C.magentaBright, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '期货跌 4%，认沽涨 3%', colX, 276, {
              size: 12.5, color: C.text, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '反而有利（$-0.025$）', colX, 300, {
              size: 12.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          var p2NoteA = easeOutCubic(seg(p, 0.468, 0.484)) * (1 - easeInOutCubic(seg(p, 0.525, 0.542)));
          if (p2NoteA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2RightA * p2NoteA;
            root.drawMath(ctx, '$\\delta_\\bot = (+0.03,\\ +0.04)$', colX, 248, {
              size: 13.5, color: C.magentaBright, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '空头赚 0.012，认沽亏 0.012', colX, 276, {
              size: 12.5, color: C.text, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '正交抵消（$0$）', colX, 300, {
              size: 12.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          var p3NoteA = easeOutCubic(seg(p, 0.583, 0.598));
          if (p3NoteA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2RightA * p3NoteA;
            root.drawMath(ctx, '$\\delta^* = (-0.04,\\ +0.03)$', colX, 248, {
              size: 13.5, color: C.goldBright, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '期货涨 4%，空头亏 0.016', colX, 276, {
              size: 12.5, color: C.text, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '认沽跌 3%，亏 0.009', colX, 300, {
              size: 12.5, color: C.text, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '同向最大：$+0.025$', colX, 326, {
              size: 13, color: C.goldBright, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 9. ACT 3 RIGHT & BOTTOM ZONE (p = 0.706..0.968): Cosine Curve + Summary
        // -------------------------------------------------------------------
        if (act3RightA > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3RightA;

          // Cosine curve mini-plot: x in [486, 742], y in [78, 210]
          var cLeft = 486;
          var cRight = 742;
          var cW = cRight - cLeft; // 256 px
          var cMidY = 144;
          var cAmp = 52;           // +0.025 -> y = 92, -0.025 -> y = 196

          // Plot header
          root.drawMath(ctx, '$\\delta^\\top x_k = 0.025\\cos\\theta$', cRight, 58, {
            size: 13, color: C.magentaBright, align: 'right', baseline: 'middle'
          });

          // Horizontal zero axis & vertical axis
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(cLeft, cMidY);
          ctx.lineTo(cRight + 6, cMidY);
          ctx.moveTo(cLeft, cMidY - cAmp - 12);
          ctx.lineTo(cLeft, cMidY + cAmp + 10);
          ctx.stroke();

          // GOLD dashed ceiling line at +0.025
          setDashSafe(ctx, [4, 4]);
          ctx.strokeStyle = 'rgba(247,183,49,0.58)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cLeft, cMidY - cAmp);
          ctx.lineTo(cRight, cMidY - cAmp);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Y-axis tick labels (right-aligned at cLeft - 8 = 478)
          root.drawMath(ctx, '$+0.025$', cLeft - 8, cMidY - cAmp, {
            size: 10.5, color: C.goldBright, align: 'right', baseline: 'middle'
          });
          root.drawMath(ctx, '$0$', cLeft - 8, cMidY, {
            size: 10.5, color: C.muted, align: 'right', baseline: 'middle'
          });
          root.drawMath(ctx, '$-0.025$', cLeft - 8, cMidY + cAmp, {
            size: 10.5, color: C.muted, align: 'right', baseline: 'middle'
          });

          // X-axis tick labels below trough (y = 216)
          var degs = [0, 90, 180, 270, 360];
          for (var di = 0; di < degs.length; di++) {
            var tx = cLeft + (degs[di] / 360) * cW;
            ctx.strokeStyle = 'rgba(148,163,184,0.35)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(tx, cMidY - 3);
            ctx.lineTo(tx, cMidY + 3);
            ctx.stroke();
            root.drawMath(ctx, '$' + degs[di] + '°$', tx, 216, {
              size: 10.5,
              color: degs[di] === 0 ? C.goldBright : C.muted,
              align: di === degs.length - 1 ? 'right' : 'center',
              baseline: 'middle'
            });
          }

          // Progressive cosine curve 0.025 cos(theta) for theta in [0, 360]
          var sweep = easeOutCubic(seg(p, 0.688, 0.760));
          var nPts = 120;
          var maxIdx = Math.max(1, Math.round(nPts * sweep));
          ctx.strokeStyle = C.magenta;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (var k = 0; k <= maxIdx; k++) {
            var frac = k / nPts;
            var px = cLeft + frac * cW;
            var py = cMidY - cAmp * Math.cos(frac * Math.PI * 2);
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // Reference dots at 90° and 180° once drawn past them
          if (sweep >= 0.25) {
            drawGlowingDot(ctx, cLeft + 0.25 * cW, cMidY, 3.0, C.muted, 0.25);
          }
          if (sweep >= 0.50) {
            drawGlowingDot(ctx, cLeft + 0.50 * cW, cMidY + cAmp, 3.0, C.magentaBright, 0.30);
          }

          // Glowing GOLD peak at θ = 0°
          var peakGlow = easeOutCubic(seg(p, 0.695, 0.740));
          if (peakGlow > 0.01) {
            var pulse = 0.55 + 0.22 * Math.sin(t * 4.5);
            drawGlowingDot(ctx, cLeft, cMidY - cAmp, 4.6, C.goldBright, pulse * peakGlow);
            root.drawMath(ctx, '$\\theta = 0°$ 最大', cLeft + 12, cMidY - cAmp - 14, {
              size: 11.5, color: C.goldBright, align: 'left', baseline: 'middle'
            });
          }

          // Main Cauchy-Schwarz inequality & optimal perturbation formula
          var sumA = easeOutCubic(seg(p, 0.740, 0.780)) * act3RightA;
          if (sumA > 0.01) {
            ctx.save();
            ctx.globalAlpha = sumA;

            // Opaque dark pill behind bottom-right formulas
            drawSoftHalo(ctx, 538, 349, 250, 48, sumA);

            root.drawMath(
              ctx,
              '$\\delta^\\top x_k = \\|\\delta\\|_2\\|x_k\\|_2\\cos\\theta \\le d\\|x_k\\|_2 = 0.05 \\times 0.50 = 0.025$',
              538,
              326,
              { size: 13.8, color: C.goldBright, align: 'center', baseline: 'middle' }
            );

            var sub2A = easeOutCubic(seg(p, 0.778, 0.812)) * sumA;
            if (sub2A > 0.01) {
              ctx.globalAlpha = sub2A;
              root.drawMath(
                ctx,
                '$\\delta^* = d\\,\\frac{x_k}{\\|x_k\\|_2} = (-0.04,\\,0.03)$',
                538,
                372,
                { size: 14.5, color: C.text, align: 'center', baseline: 'middle' }
              );
            }

            ctx.restore();
          }

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 10. Handoff to §3.3.4 s62 (p = 0.954..1.00): VIOLET Ball (240, 220, r=120)
        // Pixel-for-pixel match with s62_w-sec33-03-ball-tail-20x.js Act 1 opening
        // -------------------------------------------------------------------
        if (ballInA > 0.01) {
          ctx.save();
          ctx.globalAlpha = ballInA;

          // Horizontal VIOLET radius line from (cx, cy) to (cx + diskR, cy)
          ctx.strokeStyle = C.violetBright;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + diskR, cy);
          ctx.stroke();

          // End tick at rim
          ctx.beginPath();
          ctx.moveTo(cx + diskR, cy - 4);
          ctx.lineTo(cx + diskR, cy + 4);
          ctx.stroke();

          // Radius label rho_tilde = 0.0025 at (300, 206) when settled
          drawSoftHalo(ctx, cx + diskR * 0.5, cy - 16, 46, 14, 0.65 * ballInA);
          root.drawMath(ctx, '$\\tilde{\\rho} = 0.0025$', cx + diskR * 0.5, cy - 14, {
            size: 13, color: C.violetBright, align: 'center', baseline: 'middle'
          });

          // Center CYAN point P_hat at (240, 220)
          drawGlowingDot(ctx, cx, cy, 6.5, C.cyan, 0.45);
          root.drawMath(ctx, '$\\hat{P}$', cx - 14, cy - 12, {
            size: 15, color: C.cyanBright, align: 'right', baseline: 'middle'
          });

          ctx.restore();
        }

        if (shakeHandle) {
          shakeHandle.restore(ctx);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
