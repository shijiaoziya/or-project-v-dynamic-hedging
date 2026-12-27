/**
 * Scene 63 (#w-sec33-04-cauchy-schwarz): 最坏扰动方向：δ 绕圆一周与 Cauchy–Schwarz 上界
 * Section 3.3.4 — 3-Act, 22.0s 3Blue1Brown OR Cinema
 *
 * 本幕唯一使命：额外损失等于内积 δ^T x_k；在半径 0.05 的圆上转动 δ，与 x_k 同向时伤害最大，等于 ρ||x_k||_2 = 0.025。
 *
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 * Handoff In  (from s62): GOLD disk at (250, 225), r = 110 px, labeled ρ = 0.05.
 * Handoff Out (to   s64): GOLD disk at (200, 230), r = 90 px, with locked δ*, x_k, and GOLD readout 0.025.
 *
 * Act 1 (p = 0.00..0.30, 6.6 s): 额外损失 = 内积 (x_k = (-0.40, +0.30), 3-4-5 triangle, ΔL = δ^T x_k)
 * Act 2 (p = 0.30..0.70, 8.8 s): 转一圈，三次停顿 (θ = 180° -> 90° -> 0°, projection shadow + vertical gauge)
 * Act 3 (p = 0.70..1.00, 6.6 s): 结论一行 (0.025 cos θ curve, Cauchy-Schwarz bound, 0.8s handoff to Scene 5)
 *
 * Registers: window.SCENE_STUDIO['w-sec33-04-cauchy-schwarz']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 22.0;

  // Strict Section 1.2 Visual Bible Lifetime Color Mapping
  var C = {
    bg: '#060910',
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
      p0: 0.00, p1: 0.14,
      text: '持仓 $x_k = (-0.40, +0.30)$：做空 40% 期货、买入 30% 认沽，长度 $0.50$。'
    },
    {
      p0: 0.14, p1: 0.30,
      text: '把衍生品收益扣掉一个扰动 $\\delta$，额外损失恰好是内积 $\\delta^\\top x_k$。'
    },
    {
      p0: 0.30, p1: 0.44,
      text: '让 $\\delta$ 在半径 $0.05$ 的圆上转动：方向相反时反而帮了我们（$-0.025$）。'
    },
    {
      p0: 0.44, p1: 0.56,
      text: '垂直时，期货端的盈利和认沽端的亏损恰好抵消，额外损失为 $0$。'
    },
    {
      p0: 0.56, p1: 0.70,
      text: '与持仓同向时伤害最大：$0.016 + 0.009 = 0.025$。'
    },
    {
      p0: 0.70, p1: 0.86,
      text: '长度都一样，差别只在夹角：$\\delta^\\top x_k = 0.025\\cos\\theta$。'
    },
    {
      p0: 0.86, p1: 1.01,
      text: 'Cauchy–Schwarz：最坏扰动与持仓同向、取满半径，最大额外损失 $= \\rho\\|x_k\\|_2 = 0.025$。'
    }
  ];

  // Exact numerical constants (Section 3 Numbers Table)
  var XK_FUT = -0.40;
  var XK_PUT = 0.30;
  var XK_NORM = 0.50;
  var RHO = 0.05;
  var MAX_DOT = 0.025; // RHO * XK_NORM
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

  // Borderless dark radial halo behind text when crossing faint geometry
  function drawSoftHalo(ctx, x, y, rx, ry, alpha) {
    if (alpha <= 0.01) return;
    var r = Math.max(rx, ry, 18);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx / r, ry / r);
    var g = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.74 * alpha).toFixed(3) + ')');
    g.addColorStop(0.55, 'rgba(6,9,16,' + (0.42 * alpha).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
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

  // Compute angle theta (degrees, 180 -> 90 -> 0) with three >= 0.8s pauses in Act 2
  function computeThetaDeg(p) {
    if (p < 0.382) return 180.0;
    if (p < 0.448) {
      return lerp(180.0, 90.0, easeInOutCubic(seg(p, 0.382, 0.448)));
    }
    if (p < 0.504) return 90.0;
    if (p < 0.576) {
      return lerp(90.0, 0.0, easeInOutCubic(seg(p, 0.504, 0.576)));
    }
    return 0.0;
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

        // Subtle impact shake at Pause 3 lock (p = 0.576..0.614, amplitude <= 2 px)
        var shakeHandle = null;
        if (p >= 0.576 && p <= 0.614 && typeof root.applyImpactShake === 'function') {
          var sProg = seg(p, 0.576, 0.614);
          var sImp = Math.sin(sProg * Math.PI) * (1 - 0.5 * sProg);
          shakeHandle = root.applyImpactShake(ctx, sImp, t, { maxAmp: 1.8, freq: 44 });
        }

        // -------------------------------------------------------------------
        // Persistent Geometry Coordinates & Final 0.8s Handoff (p = 0.948..0.984)
        // -------------------------------------------------------------------
        var handoffU = easeInOutCubic(seg(p, 0.948, 0.984));
        var cx = lerp(250, 200, handoffU);
        var cy = lerp(225, 230, handoffU);
        var diskR = lerp(110, 90, handoffU);
        var sRatio = diskR / 110;
        var scaleDelta = 2200 * sRatio;
        var scaleX = 400 * sRatio;

        // Endpoints of x_k = (-0.40, +0.30) in canvas coords (+y down)
        var xkGrow = easeOutCubic(seg(p, 0.015, 0.115));
        var xkFullX = cx + XK_FUT * scaleX;
        var xkFullY = cy - XK_PUT * scaleX;
        var xkTipX = lerp(cx, xkFullX, xkGrow);
        var xkTipY = lerp(cy, xkFullY, xkGrow);

        // Delta state (active from Act 2 p >= 0.305 through end)
        var deltaAlpha = easeOutCubic(seg(p, 0.305, 0.335));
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

        // Right-panel Act fade envelopes (strict zero overlap between Acts)
        var act1RightA = easeOutCubic(seg(p, 0.035, 0.065)) * (1 - easeInOutCubic(seg(p, 0.292, 0.312)));
        var act2RightA = easeOutCubic(seg(p, 0.316, 0.342)) * (1 - easeInOutCubic(seg(p, 0.680, 0.700)));
        var act3RightA = easeOutCubic(seg(p, 0.706, 0.732)) * (1 - easeInOutCubic(seg(p, 0.940, 0.958)));
        var handoffReadoutA = easeOutCubic(seg(p, 0.962, 0.982));

        // -------------------------------------------------------------------
        // 1. x-Plane Axes + Feasible Q2 Subtle Tint (fade gently on handoff)
        // -------------------------------------------------------------------
        var axesA = easeOutCubic(seg(p, 0.00, 0.045)) * lerp(1.0, 0.38, handoffU);
        var axisLeft = cx - 204 * sRatio;
        var axisRight = cx + 176 * sRatio;
        var axisTop = cy - 181 * sRatio;
        var axisBot = cy + 166 * sRatio;

        if (axesA > 0.01) {
          ctx.save();
          ctx.globalAlpha = axesA;

          // Feasible Quadrant II (x_fut <= 0, x_put >= 0) subtle EMERALD wash
          ctx.fillStyle = C.q2Fill;
          ctx.fillRect(axisLeft, axisTop, cx - axisLeft, cy - axisTop);

          // Subtle coordinate axes
          drawArrow(ctx, axisLeft, cy, axisRight, cy, C.axis, 1.25, 7);
          drawArrow(ctx, cx, axisBot, cx, axisTop, C.axis, 1.25, 7);

          // Axis labels (fade out before handoff so Scene 5 opens ultra-clean)
          var axisLblA = 1 - easeInOutCubic(seg(p, 0.942, 0.962));
          if (axisLblA > 0.01) {
            ctx.globalAlpha = axesA * axisLblA;
            root.drawMath(ctx, '$x_{\\text{fut}}$', axisRight - 2, cy + 18, {
              size: 12, color: C.muted, align: 'right', baseline: 'middle'
            });
            root.drawMath(ctx, '$x_{\\text{put}}$', cx + 10, axisTop + 4, {
              size: 12, color: C.muted, align: 'left', baseline: 'middle'
            });
          }

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // 2. Persistent GOLD Disk (radius 0.05 -> 110 px at p=0 -> 90 px at p=1)
        // -------------------------------------------------------------------
        ctx.save();
        var diskGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, diskR);
        diskGrad.addColorStop(0, 'rgba(247,183,49,0.11)');
        diskGrad.addColorStop(0.75, 'rgba(247,183,49,0.055)');
        diskGrad.addColorStop(1, 'rgba(247,183,49,0.02)');
        ctx.fillStyle = diskGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, diskR, 0, Math.PI * 2);
        ctx.fill();

        // Outer ring
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(cx, cy, diskR, 0, Math.PI * 2);
        ctx.stroke();

        // Dashed radius indicator in Q3 (bottom-left, always clear of x_k and delta)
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

        // Radius label ρ = 0.05 (persistent from p = 0.00 through handoff)
        var rhoLblX = cx - 0.76 * diskR;
        var rhoLblY = cy + 0.88 * diskR;
        drawSoftHalo(ctx, rhoLblX - 28, rhoLblY, 36, 14, 0.8);
        root.drawMath(ctx, '$\\rho = 0.05$', rhoLblX, rhoLblY, {
          size: 13.5, color: C.goldBright, align: 'right', baseline: 'middle'
        });
        ctx.restore();

        // -------------------------------------------------------------------
        // 3. Act 1: 3-4-5 Right Triangle & Position Explanation (p = 0.04..0.30)
        // -------------------------------------------------------------------
        var triIn = easeOutCubic(seg(p, 0.045, 0.110));
        var triOut = 1 - easeInOutCubic(seg(p, 0.285, 0.312));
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
        if (xkGrow > 0.01) {
          ctx.save();
          drawArrow(ctx, cx, cy, xkTipX, xkTipY, C.emerald, 2.7, 10);
          drawGlowingDot(ctx, xkTipX, xkTipY, 3.6, C.emeraldBright, 0.35);

          // Compact x_k label in Act 2, Act 3 & Handoff (strictly after Act 1 triangle fades)
          var compactXkA = easeOutCubic(seg(p, 0.312, 0.335));
          if (compactXkA > 0.01) {
            ctx.globalAlpha = compactXkA;
            var xkLblX = Math.max(54, xkTipX);
            var xkLblY = xkTipY - 16;
            var xkLblText = handoffU > 0.5 ? '$x_k$' : '$x_k\\ (0.50)$';
            drawSoftHalo(ctx, xkLblX, xkLblY, 32, 12, compactXkA);
            root.drawMath(ctx, xkLblText, xkLblX, xkLblY, {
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

        // Origin crisp pivot dot
        drawGlowingDot(ctx, cx, cy, 3.0, C.text, 0.25);

        // Impact flash when δ locks onto δ* (Pause 3, p = 0.576..0.626)
        if (p >= 0.576 && p <= 0.626 && typeof root.drawImpactFlash === 'function') {
          var flashP = seg(p, 0.576, 0.626);
          root.drawImpactFlash(ctx, dTipX, dTipY, 44, flashP, {
            color: C.gold,
            sparks: 12
          });
        }

        // Dual-scale note (Visual Bible Section 1.3), bottom-left, clear of all formulas
        var scaleNoteA = easeOutCubic(seg(p, 0.09, 0.14)) * (1 - easeInOutCubic(seg(p, 0.940, 0.962)));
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

          // Step 2: Σ -> Σ - δ^T  =>  ΔL = +δ^T x_k (explicit sign bridge for freshmen)
          var s2A = easeOutCubic(seg(p, 0.082, 0.114)) * act1RightA;
          if (s2A > 0.01) {
            ctx.globalAlpha = s2A;
            root.drawMath(ctx, '扣掉扰动（负负得正）', rx, 184, {
              size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            var m2a = root.drawMath(ctx, '$\\Sigma \\to \\Sigma - $', rx, 210, {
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

          // Three mutually exclusive pause annotations (strict zero overlap)
          var p1NoteA = easeOutCubic(seg(p, 0.330, 0.348)) * (1 - easeInOutCubic(seg(p, 0.382, 0.402)));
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

          var p2NoteA = easeOutCubic(seg(p, 0.444, 0.460)) * (1 - easeInOutCubic(seg(p, 0.504, 0.522)));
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

          var p3NoteA = easeOutCubic(seg(p, 0.574, 0.590));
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
          var sweep = easeOutCubic(seg(p, 0.708, 0.775));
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
          var peakGlow = easeOutCubic(seg(p, 0.715, 0.755));
          if (peakGlow > 0.01) {
            var pulse = 0.55 + 0.22 * Math.sin(t * 4.5);
            drawGlowingDot(ctx, cLeft, cMidY - cAmp, 4.6, C.goldBright, pulse * peakGlow);
            root.drawMath(ctx, '$\\theta = 0°$ 最大', cLeft + 12, cMidY - cAmp - 14, {
              size: 11.5, color: C.goldBright, align: 'left', baseline: 'middle'
            });
          }

          // Main Cauchy-Schwarz inequality & optimal perturbation formula (full alpha >= 0.98 by p = 0.80)
          var sumA = easeOutCubic(seg(p, 0.755, 0.795)) * act3RightA;
          if (sumA > 0.01) {
            ctx.save();
            ctx.globalAlpha = sumA;

            // Subtle dark radial halo behind bottom-right formulas
            drawSoftHalo(ctx, 540, 348, 220, 48, sumA);

            root.drawMath(
              ctx,
              '$\\delta^\\top x_k = \\|\\delta\\|_2\\|x_k\\|_2\\cos\\theta \\le \\rho\\|x_k\\|_2 = 0.05 \\times 0.50 = 0.025$',
              538,
              326,
              { size: 13.8, color: C.goldBright, align: 'center', baseline: 'middle' }
            );

            var sub2A = easeOutCubic(seg(p, 0.792, 0.822)) * sumA;
            if (sub2A > 0.01) {
              ctx.globalAlpha = sub2A;
              root.drawMath(
                ctx,
                '$\\delta^* = \\rho\\,\\frac{x_k}{\\|x_k\\|_2} = (-0.04,\\ 0.03)$',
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
        // 10. Handoff Persistent GOLD Readout (p = 0.958..1.00, matches Scene 5 opening)
        // -------------------------------------------------------------------
        if (handoffReadoutA > 0.01) {
          ctx.save();
          ctx.globalAlpha = handoffReadoutA;
          var hReadX = cx + diskR + 18;
          var hReadY = cy;
          drawSoftHalo(ctx, hReadX + 68, hReadY, 82, 18, handoffReadoutA);
          root.drawMath(ctx, '$\\delta^{*\\top} x_k = \\rho\\|x_k\\|_2 = 0.025$', hReadX, hReadY, {
            size: 14.5, color: C.goldBright, align: 'left', baseline: 'middle'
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
