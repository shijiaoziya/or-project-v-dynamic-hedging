/**
 * Scene 67 (#w-sec33-08-epigraph-cone): 上境图（Epigraph）改写与三维二阶锥 Q³：从 LP 到 SOCP
 * Section 3.3.8 — 3-Act, 18.0s 3Blue1Brown Mathematical Cinema (Streamlined R23C)
 *
 * 本幕唯一使命：一步上境图改写把非线性根号 \rho\|x_t\|_2 变成纯线性目标 \rho t_1 加三维二阶锥约束 \mathcal{Q}^3，
 * 平面墙与圆锥墙交出凸 SOCP，内点法毫秒级求得全局最优。
 *
 * Handoff In  (from s66): 3D GOLD cone at apex (390, 330), s = 300, phi = 20°, t = 0.50 ellipse glowing.
 * Handoff Out (to   s68): SOCP standard form rising smoothly from (390, 400) to (390, 150).
 *
 * Act 1 (p = 0.00..0.38, 6.8 s): 一步上境图改写 (\min \rho\sqrt{x_1^2+x_2^2} -> \min \rho t_1 s.t. \|x_t\|_2 \le t_1, t: 0.72 -> 0.50 一次压紧锁定)
 * Act 2 (p = 0.38..0.70, 5.8 s): 三维二阶锥 \mathcal{Q}^3 与双截面 (竖切 x_2 = 0 得 V 形尖点，横切 t = 0.50 得圆盘)
 * Act 3 (p = 0.70..1.00, 5.4 s): 平面墙 ∩ 圆锥墙 = 凸 SOCP + 内点法 25 步中心路径毫秒求解 -> 交棒 s68
 *
 * Registers: window.SCENE_STUDIO['w-sec33-08-epigraph-cone']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 18.0;

  // Visual Bible Section 1.2 — Exact color-to-object mapping (no color reuse)
  var C = {
    bg: '#060910',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    ivory: '#f8fafc',
    slate: '#94a3b8',
    slateFill: 'rgba(148,163,184,0.11)',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  // 5 concise presenter-style subtitles (plain Chinese, no section numbers, seamless [0.00, 1.01))
  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.20,
      text: '根号 $\\rho\\|x_t\\|_2$ 是非线性的，只需一步上境图改写：加一个高度变量 $t_1$，目标立刻变成纯线性的 $\\rho t_1$。'
    },
    {
      p0: 0.20, p1: 0.38,
      text: '因为目标要把 $t_1$ 尽量压小，高度滑块一路往下，最终紧贴锥面锁定 $t_1^* = \\|x_t\\|_2 = 0.50$。'
    },
    {
      p0: 0.38, p1: 0.56,
      text: '不等式 $\\sqrt{x_1^2 + x_2^2} \\le t$ 围出三维实心圆锥，叫二阶锥 $\\mathcal{Q}^3$；竖切一刀就是熟悉的 V 形尖点。'
    },
    {
      p0: 0.56, p1: 0.70,
      text: '横切 $t = 0.50$ 得到一个圆盘，当前持仓 $x_t$ 恰好落在它的圆周上。'
    },
    {
      p0: 0.70, p1: 1.01,
      text: '线性平面约束与二阶锥约束交出凸可行域，这就是标准二阶锥规划（SOCP）；内点法沿中心路径毫秒级直达全局最优。'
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
    var u = clamp01(t);
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
  }

  // Soft borderless dark halo behind floating text (Visual Bible 1.1: no PPT boxes)
  function drawTextHalo(ctx, cx, cy, rx, ry, alpha) {
    var a = clamp01(alpha == null ? 1 : alpha);
    if (a <= 0.01) return;
    var r = Math.max(rx, ry, 24);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / r, ry / r);
    var grad = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
    grad.addColorStop(0, 'rgba(6,9,16,' + (0.76 * a).toFixed(3) + ')');
    grad.addColorStop(0.65, 'rgba(6,9,16,' + (0.42 * a).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1e-3) return;
    var ang = Math.atan2(dy, dx);
    var hl = Math.min(headLen || 8, len * 0.45);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - Math.cos(ang) * hl * 0.65, y2 - Math.sin(ang) * hl * 0.65);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(ang - 0.42), y2 - hl * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hl * Math.cos(ang + 0.42), y2 - hl * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Visual Bible Section 1.3 — Exact 3D Oblique Projection
  //   u = cx + s * (x1 * cos(phi) - x2 * sin(phi))
  //   v = cy - s * (0.92 * t - 0.30 * (x1 * sin(phi) + x2 * cos(phi)))
  // ---------------------------------------------------------------------------
  function project3D(x1, x2, t, cx, cy, s, phi) {
    var cp = Math.cos(phi);
    var sp = Math.sin(phi);
    var xCam = x1 * cp - x2 * sp;
    var yCam = x1 * sp + x2 * cp;
    return {
      u: cx + s * xCam,
      v: cy - s * (0.92 * t - 0.30 * yCam),
      depth: yCam
    };
  }

  // Draw the 3D GOLD cone Q^3: 24 generatrices + 6 latitude rings + subtle fill
  function drawGoldCone3D(ctx, cx, cy, s, phi, opts) {
    var o = opts || {};
    var alpha = o.alpha == null ? 1 : clamp01(o.alpha);
    if (alpha <= 0.005) return;

    var tMax = o.tMax == null ? 0.72 : o.tMax;
    var fillAlpha = o.fillAlpha == null ? 0.075 : o.fillAlpha;
    var highlightT = o.highlightT == null ? -1 : o.highlightT;
    var highlightAlpha = o.highlightAlpha == null ? 0 : clamp01(o.highlightAlpha);
    var nGen = 24;
    var nLat = 6;
    var i, k, ang, x1, x2, pt;

    ctx.save();
    ctx.globalAlpha *= alpha;

    var topCenterV = cy - s * 0.92 * tMax;
    var topRx = s * tMax;
    var topRy = s * 0.30 * tMax;

    // Translucent cone body silhouette
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - topRx, topCenterV);
    ctx.ellipse(cx, topCenterV, topRx, topRy, 0, Math.PI, 0, true);
    ctx.lineTo(cx, cy);
    ctx.closePath();
    var coneGrad = ctx.createLinearGradient(cx, topCenterV - topRy, cx, cy);
    coneGrad.addColorStop(0, 'rgba(247,183,49,' + (fillAlpha * 1.15).toFixed(3) + ')');
    coneGrad.addColorStop(0.65, 'rgba(247,183,49,' + (fillAlpha * 0.85).toFixed(3) + ')');
    coneGrad.addColorStop(1, 'rgba(247,183,49,' + (fillAlpha * 0.35).toFixed(3) + ')');
    ctx.fillStyle = coneGrad;
    ctx.fill();

    // Subtle open mouth ellipse fill
    ctx.beginPath();
    ctx.ellipse(cx, topCenterV, topRx, topRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(247,183,49,' + (fillAlpha * 0.55).toFixed(3) + ')';
    ctx.fill();

    // 24 generatrices
    for (i = 0; i < nGen; i++) {
      ang = (i / nGen) * Math.PI * 2;
      x1 = tMax * Math.cos(ang);
      x2 = tMax * Math.sin(ang);
      pt = project3D(x1, x2, tMax, cx, cy, s, phi);
      var isFront = pt.depth >= 0;
      ctx.strokeStyle = isFront ? 'rgba(247,183,49,0.28)' : 'rgba(247,183,49,0.12)';
      ctx.lineWidth = isFront ? 1.0 : 0.75;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(pt.u, pt.v);
      ctx.stroke();
    }

    // Two crisp outer silhouette edges
    ctx.strokeStyle = 'rgba(247,183,49,0.72)';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - topRx, topCenterV);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + topRx, topCenterV);
    ctx.stroke();

    // 6 latitude rings
    for (k = 1; k <= nLat; k++) {
      var tk = (k / nLat) * tMax;
      var vc = cy - s * 0.92 * tk;
      var rx = s * tk;
      var ry = s * 0.30 * tk;
      var isTop = (k === nLat);

      ctx.strokeStyle = isTop ? 'rgba(247,183,49,0.42)' : 'rgba(247,183,49,0.16)';
      ctx.lineWidth = isTop ? 1.3 : 0.85;
      ctx.beginPath();
      ctx.ellipse(cx, vc, rx, ry, 0, Math.PI, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isTop ? 'rgba(247,183,49,0.78)' : 'rgba(247,183,49,0.34)';
      ctx.lineWidth = isTop ? 1.55 : 1.0;
      ctx.beginPath();
      ctx.ellipse(cx, vc, rx, ry, 0, 0, Math.PI);
      ctx.stroke();
    }

    // Highlighted horizontal cross-section ellipse (opening handoff, lock flash, Act 2 horiz slice)
    if (highlightT > 0 && highlightAlpha > 0.01) {
      var hvc = cy - s * 0.92 * highlightT;
      var hrx = s * highlightT;
      var hry = s * 0.30 * highlightT;

      ctx.save();
      ctx.globalAlpha *= highlightAlpha;
      ctx.beginPath();
      ctx.ellipse(cx, hvc, hrx, hry, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(247,183,49,0.16)';
      ctx.fill();

      ctx.strokeStyle = 'rgba(253,230,138,0.62)';
      ctx.lineWidth = 1.9;
      setDashSafe(ctx, [4, 3]);
      ctx.beginPath();
      ctx.ellipse(cx, hvc, hrx, hry, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      setDashSafe(ctx, []);

      ctx.strokeStyle = C.goldBright;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(cx, hvc, hrx, hry, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle cone apex point
    ctx.fillStyle = C.goldBright;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Draw 3D base plane axes (x1, x2) and vertical t axis
  function drawAxes3D(ctx, cx, cy, s, phi, alpha, showLabels) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    var axisLen = 0.72;
    var pX1Neg = project3D(-axisLen, 0, 0, cx, cy, s, phi);
    var pX1Pos = project3D(axisLen, 0, 0, cx, cy, s, phi);
    var pX2Neg = project3D(0, -axisLen, 0, cx, cy, s, phi);
    var pX2Pos = project3D(0, axisLen, 0, cx, cy, s, phi);
    var pTTop = project3D(0, 0, 0.79, cx, cy, s, phi);

    // Subtle base plane diamond outline
    var c1 = project3D(-0.68, -0.68, 0, cx, cy, s, phi);
    var c2 = project3D(0.68, -0.68, 0, cx, cy, s, phi);
    var c3 = project3D(0.68, 0.68, 0, cx, cy, s, phi);
    var c4 = project3D(-0.68, 0.68, 0, cx, cy, s, phi);
    ctx.strokeStyle = 'rgba(148,163,184,0.14)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(c1.u, c1.v);
    ctx.lineTo(c2.u, c2.v);
    ctx.lineTo(c3.u, c3.v);
    ctx.lineTo(c4.u, c4.v);
    ctx.closePath();
    ctx.stroke();

    drawArrow(ctx, pX1Neg.u, pX1Neg.v, pX1Pos.u, pX1Pos.v, 'rgba(148,163,184,0.48)', 1.15, 6);
    drawArrow(ctx, pX2Neg.u, pX2Neg.v, pX2Pos.u, pX2Pos.v, 'rgba(148,163,184,0.48)', 1.15, 6);
    drawArrow(ctx, cx, cy, pTTop.u, pTTop.v, 'rgba(248,250,252,0.58)', 1.25, 7);

    if (showLabels) {
      root.drawMath(ctx, '$x_1$', pX1Pos.u + 10, pX1Pos.v + 2, {
        size: 12, color: C.muted, align: 'left', baseline: 'middle'
      });
      root.drawMath(ctx, '$x_2$', pX2Pos.u + 10, pX2Pos.v + 6, {
        size: 12, color: C.muted, align: 'left', baseline: 'middle'
      });
      root.drawMath(ctx, '$t$', pTTop.u + 12, pTTop.v + 2, {
        size: 13, color: C.ivory, align: 'left', baseline: 'middle'
      });
    }

    ctx.restore();
  }

  // Precompute the 25 interior-point central path points (strictly feasible -> P*)
  function buildCentralPath25() {
    var pts = [];
    var n = 25;
    for (var i = 0; i < n; i++) {
      var s = i / (n - 1);
      var u = Math.pow(s, 0.78);
      var x1 = -0.10 - 0.30 * u + 0.045 * Math.sin(Math.PI * s);
      var x2 = 0.14 + 0.16 * u + 0.035 * Math.sin(Math.PI * s);
      var r = Math.sqrt(x1 * x1 + x2 * x2);
      var t = r + (0.67 - 0.1720465) * Math.pow(1 - s, 1.35);
      pts.push({ x1: x1, x2: x2, t: t });
    }
    return pts;
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec33-08-epigraph-cone'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var centralPath = buildCentralPath25();

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, tSec, p, st) {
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

        // Uniform 780x440 world fit, zoom = 1.0
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial ambient glow
        var bgGrad = ctx.createRadialGradient(390, 220, 32, 390, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Slow continuous 3D azimuth rotation: starts at exact 20 deg (matches s66 exit!) -> 50 deg
        var phiDeg = lerp(20, 50, clamp01(p));
        var phi = (phiDeg * Math.PI) / 180;

        // Persistent 3D cone coordinates (0 px jump from s66 at p = 0.00!)
        var coneCx = 390;
        var coneCy = 330;
        var coneS = 300;
        var scene3DOut = 1 - easeInOutCubic(seg(p, 0.946, 0.976));

        // Subtle impact shake when t locks onto the cone surface (p = 0.245..0.285)
        var pLockFlash = seg(p, 0.245, 0.292);
        var shake = null;
        if (pLockFlash > 0.001 && pLockFlash < 0.72 && typeof root.applyImpactShake === 'function') {
          var imp = Math.sin((pLockFlash / 0.72) * Math.PI) * (1 - pLockFlash);
          shake = root.applyImpactShake(ctx, imp, tSec, { maxAmp: 1.6, freq: 44 });
        }

        // Horizontal t = 0.50 highlight:
        //   - Opening handoff from s66: full 0.95 at p = 0.00..0.032, gently dims by p = 0.075
        //   - Act 1 lock pulse: p = 0.245..0.330
        //   - Act 2 horizontal slice: p = 0.568..0.692
        var openSliceA = 0.95 * (1 - easeInOutCubic(seg(p, 0.032, 0.075)));
        var lockSliceA = Math.sin(clamp01(seg(p, 0.245, 0.340)) * Math.PI) * 0.72;
        var act2HorizSlice = easeOutCubic(seg(p, 0.568, 0.592)) * (1 - easeInOutCubic(seg(p, 0.678, 0.696)));
        var hlAlpha = Math.max(openSliceA, lockSliceA, act2HorizSlice);
        var coneFillA = lerp(0.075, 0.11, easeInOutCubic(seg(p, 0.385, 0.430)) * (1 - easeInOutCubic(seg(p, 0.520, 0.560))));

        // =====================================================================
        // BASE 3D STAGE: Axes + Act 3 Planar Walls + Persistent 3D GOLD Cone
        // =====================================================================
        if (scene3DOut > 0.005) {
          // 3D base plane axes fade in gently right after opening handoff
          var axesA = easeOutCubic(seg(p, 0.025, 0.065)) * scene3DOut;
          if (axesA > 0.005) {
            drawAxes3D(ctx, coneCx, coneCy, coneS, phi, axesA, p < 0.935);
          }

          // Act 3 SLATE planar walls intersecting the cone (p = 0.705..0.960)
          var wallsA = easeOutCubic(seg(p, 0.705, 0.745)) * scene3DOut;
          if (wallsA > 0.005) {
            ctx.save();
            ctx.globalAlpha = wallsA;

            // Wall 1: short-futures boundary x1 = 0
            var w1A = project3D(0, 0, 0, coneCx, coneCy, coneS, phi);
            var w1B = project3D(0, 0.68, 0, coneCx, coneCy, coneS, phi);
            var w1C = project3D(0, 0.68, 0.72, coneCx, coneCy, coneS, phi);
            var w1D = project3D(0, 0, 0.72, coneCx, coneCy, coneS, phi);

            ctx.beginPath();
            ctx.moveTo(w1A.u, w1A.v);
            ctx.lineTo(w1B.u, w1B.v);
            ctx.lineTo(w1C.u, w1C.v);
            ctx.lineTo(w1D.u, w1D.v);
            ctx.closePath();
            ctx.fillStyle = C.slateFill;
            ctx.fill();
            ctx.strokeStyle = 'rgba(148,163,184,0.52)';
            ctx.lineWidth = 1.25;
            ctx.stroke();

            // Wall 2: margin halfspace tangent to cone at P* = (-0.40, 0.30, 0.50)
            var w2BL = project3D(-0.40 - 0.6 * 0.46, 0.30 - 0.8 * 0.46, 0, coneCx, coneCy, coneS, phi);
            var w2BR = project3D(-0.40 + 0.6 * 0.46, 0.30 + 0.8 * 0.46, 0, coneCx, coneCy, coneS, phi);
            var w2TR = project3D(-0.40 + 0.6 * 0.46, 0.30 + 0.8 * 0.46, 0.72, coneCx, coneCy, coneS, phi);
            var w2TL = project3D(-0.40 - 0.6 * 0.46, 0.30 - 0.8 * 0.46, 0.72, coneCx, coneCy, coneS, phi);

            ctx.beginPath();
            ctx.moveTo(w2BL.u, w2BL.v);
            ctx.lineTo(w2BR.u, w2BR.v);
            ctx.lineTo(w2TR.u, w2TR.v);
            ctx.lineTo(w2TL.u, w2TL.v);
            ctx.closePath();
            ctx.fillStyle = 'rgba(148,163,184,0.13)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(148,163,184,0.62)';
            ctx.lineWidth = 1.35;
            ctx.stroke();

            // Exact hyperbola intersection seam: t = sqrt(0.25 + uw^2)
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 1.75;
            ctx.beginPath();
            for (var hi = 0; hi <= 28; hi++) {
              var uw = lerp(-0.46, 0.46, hi / 28);
              var hT = Math.sqrt(0.25 + uw * uw);
              var hPt = project3D(-0.40 + 0.6 * uw, 0.30 + 0.8 * uw, hT, coneCx, coneCy, coneS, phi);
              if (hi === 0) ctx.moveTo(hPt.u, hPt.v);
              else ctx.lineTo(hPt.u, hPt.v);
            }
            ctx.stroke();

            ctx.restore();
          }

          // Draw the 3D GOLD cone (always centered at (390, 330), s = 300)
          drawGoldCone3D(ctx, coneCx, coneCy, coneS, phi, {
            alpha: scene3DOut,
            tMax: 0.72,
            fillAlpha: coneFillA,
            highlightT: hlAlpha > 0.01 ? 0.50 : -1,
            highlightAlpha: hlAlpha
          });
        }

        // =====================================================================
        // ACT 1 (p = 0.00..0.38, 6.8 s): 一步上境图（Epigraph）改写
        // One-line transform + single smooth press from t = 0.72 -> t* = 0.50 lock
        // =====================================================================
        var act1A = easeOutCubic(seg(p, 0.036, 0.072)) * (1 - easeInOutCubic(seg(p, 0.356, 0.376)));
        if (act1A > 0.005) {
          ctx.save();
          ctx.globalAlpha = act1A;

          // Top one-line transformation cleanly above the cone rim (y = 24 / 48)
          drawTextHalo(ctx, 390, 40, 326, 26, 0.85 * act1A);

          root.drawMath(ctx, '非线性目标', 266, 24, {
            size: 11, color: C.crimsonBright, align: 'right', baseline: 'middle'
          });
          root.drawMath(ctx, '$\\min\\;\\rho\\sqrt{x_1^2 + x_2^2}$', 266, 48, {
            size: 15.5, color: C.crimsonBright, align: 'right', baseline: 'middle'
          });

          // Crisp physical arrow for one-step Epigraph rewrite
          var arrowIn = easeOutCubic(seg(p, 0.055, 0.095));
          if (arrowIn > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * arrowIn;
            root.drawMath(ctx, '一步上境图（Epigraph）', 352, 24, {
              size: 11, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawArrow(ctx, 284, 48, 420, 48, C.goldBright, 1.8, 7.5);
            ctx.restore();
          }

          var linIn = easeOutCubic(seg(p, 0.075, 0.115));
          if (linIn > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * linIn;
            root.drawMath(ctx, '纯线性目标 + 圆锥约束', 438, 24, {
              size: 11, color: C.emeraldBright, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\min\\;\\rho\\,t_1\\quad \\text{s.t.}\\quad \\|x_t\\|_2 \\le t_1$', 438, 48, {
              size: 15.5, color: C.ivory, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // Position x_t = (-0.40, +0.30) on base plane + vertical IVORY rail + single smooth descent
          var railIn = easeOutCubic(seg(p, 0.080, 0.120));
          if (railIn > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * railIn;

            var xt1 = -0.40;
            var xt2 = 0.30;
            var pOrigin = project3D(0, 0, 0, coneCx, coneCy, coneS, phi);
            var pBase = project3D(xt1, xt2, 0, coneCx, coneCy, coneS, phi);
            var pConeSurf = project3D(xt1, xt2, 0.50, coneCx, coneCy, coneS, phi);
            var pRailTop = project3D(xt1, xt2, 0.76, coneCx, coneCy, coneS, phi);
            var pStartRef = project3D(xt1, xt2, 0.72, coneCx, coneCy, coneS, phi);

            // EMERALD vector x_t on base plane
            drawArrow(ctx, pOrigin.u, pOrigin.v, pBase.u, pBase.v, C.emerald, 2.0, 7);
            ctx.fillStyle = C.emeraldBright;
            ctx.beginPath();
            ctx.arc(pBase.u, pBase.v, 4.4, 0, Math.PI * 2);
            ctx.fill();

            drawTextHalo(ctx, 128, 358, 92, 16, 0.8 * act1A * railIn);
            root.drawMath(ctx, '$x_t = (-0.40, 0.30)$', 214, 358, {
              size: 12.5, color: C.emeraldBright, align: 'right', baseline: 'middle'
            });

            // Vertical IVORY guide rail
            setDashSafe(ctx, [4, 3]);
            ctx.strokeStyle = 'rgba(248,250,252,0.45)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(pBase.u, pBase.v);
            ctx.lineTo(pRailTop.u, pRailTop.v);
            ctx.stroke();
            setDashSafe(ctx, []);

            // GOLD marker tick right on the cone surface at t = 0.50
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.9;
            ctx.beginPath();
            ctx.moveTo(pConeSurf.u - 7, pConeSurf.v);
            ctx.lineTo(pConeSurf.u + 7, pConeSurf.v);
            ctx.stroke();

            // Single smooth press from t = 0.72 straight down onto cone surface t* = 0.50
            var pressU = easeInOutCubic(seg(p, 0.155, 0.245));
            var tVal = lerp(0.72, 0.50, pressU);
            var isLocked = (p >= 0.244);
            var pSlider = project3D(xt1, xt2, tVal, coneCx, coneCy, coneS, phi);

            // Feasible vertical height segment above cone surface
            if (tVal > 0.502) {
              ctx.strokeStyle = 'rgba(248,250,252,0.55)';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(pConeSurf.u, pConeSurf.v);
              ctx.lineTo(pSlider.u, pSlider.v);
              ctx.stroke();
            }

            // Crisp downward press arrow & ghost start ring at t = 0.72
            var pressVis = easeOutCubic(seg(p, 0.160, 0.185));
            if (pressVis > 0.01) {
              var arrX = pSlider.u - 16;
              var arrY0 = pStartRef.v;
              var arrY1 = pSlider.v - 12;
              if (arrY1 - arrY0 > 10) {
                ctx.save();
                ctx.globalAlpha = act1A * railIn * pressVis * 0.92;
                setDashSafe(ctx, [2.5, 2.5]);
                ctx.strokeStyle = 'rgba(248,250,252,0.40)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(pStartRef.u, pStartRef.v, 4.4, 0, Math.PI * 2);
                ctx.stroke();
                setDashSafe(ctx, []);

                drawArrow(ctx, arrX, arrY0, arrX, arrY1, C.ivory, 1.85, 7);
                var midArrY = (arrY0 + arrY1) * 0.5;
                drawTextHalo(ctx, arrX - 38, midArrY, 34, 12, 0.78);
                root.drawMath(ctx, '$t$ 向下压紧', arrX - 8, midArrY, {
                  size: 11, color: C.ivory, align: 'right', baseline: 'middle'
                });
                ctx.restore();
              }
            }

            // Slider bead (IVORY descending -> glowing GOLD on surface lock)
            ctx.fillStyle = isLocked ? C.goldBright : C.ivory;
            ctx.beginPath();
            ctx.arc(pSlider.u, pSlider.v, 5.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = isLocked ? C.gold : 'rgba(248,250,252,0.48)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(pSlider.u, pSlider.v, 9.2, 0, Math.PI * 2);
            ctx.stroke();

            // Left-of-rail compact height label
            var tStr = isLocked ? 't^* = 0.50' : ('t = ' + tVal.toFixed(2));
            drawTextHalo(ctx, pSlider.u - 48, pSlider.v, 40, 13, 0.78);
            root.drawMath(ctx, '$' + tStr + '$', pSlider.u - 16, pSlider.v, {
              size: 12.5, color: isLocked ? C.goldBright : C.ivory, align: 'right', baseline: 'middle'
            });

            // Impact flash right on surface contact t* = 0.50
            if (pLockFlash > 0.005 && pLockFlash < 0.995 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, pConeSurf.u, pConeSurf.v, 36, pLockFlash, {
                color: C.gold, sparks: 12
              });
            }

            // Right-side clean readouts (mutually exclusive: pressing vs locked, zero overlap)
            var preLockA = easeOutCubic(seg(p, 0.105, 0.135)) * (1 - easeInOutCubic(seg(p, 0.228, 0.242)));
            var postLockA = easeOutCubic(seg(p, 0.248, 0.270));

            if (preLockA > 0.005) {
              ctx.save();
              ctx.globalAlpha = act1A * railIn * preLockA;
              drawTextHalo(ctx, 672, 198, 86, 40, 0.8);
              root.drawMath(ctx, '$t = ' + tVal.toFixed(2) + ' > 0.50$', 596, 174, {
                size: 13.5, color: C.ivory, align: 'left', baseline: 'middle'
              });
              root.drawMath(ctx, '$\\rho t = ' + (0.05 * tVal).toFixed(3) + '$', 596, 198, {
                size: 14.0, color: C.ivory, align: 'left', baseline: 'middle'
              });
              root.drawMath(ctx, '最小化 $\\rho t$ 压低高度', 596, 224, {
                size: 12, color: C.slate, align: 'left', baseline: 'middle'
              });
              ctx.restore();
            }

            if (postLockA > 0.005) {
              ctx.save();
              ctx.globalAlpha = act1A * railIn * postLockA;
              drawTextHalo(ctx, 674, 198, 88, 42, 0.8);
              root.drawMath(ctx, '$t^* = 0.50 = \\|x_t\\|_2$', 596, 174, {
                size: 13.5, color: C.goldBright, align: 'left', baseline: 'middle'
              });
              root.drawMath(ctx, '$\\rho t^* = 0.025 = \\rho\\|x_t\\|_2$', 596, 198, {
                size: 13.2, color: C.goldBright, align: 'left', baseline: 'middle'
              });
              root.drawMath(ctx, '贴紧锥面，自动取等', 596, 224, {
                size: 12, color: C.emeraldBright, align: 'left', baseline: 'middle'
              });
              ctx.restore();
            }

            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.38..0.70, 5.8 s): 三维二阶锥 Q^3 与双截面
        // =====================================================================
        var defA = easeOutCubic(seg(p, 0.382, 0.412)) * (1 - easeInOutCubic(seg(p, 0.935, 0.958)));
        var defDim = lerp(1.0, 0.55, easeInOutCubic(seg(p, 0.705, 0.740)));
        if (defA > 0.005) {
          ctx.save();
          ctx.globalAlpha = defA * defDim;
          drawTextHalo(ctx, 176, 58, 152, 32, 0.8);
          root.drawMath(ctx, '$\\mathcal{Q}^3 = \\{(x_1, x_2, t) : \\sqrt{x_1^2 + x_2^2} \\le t\\}$', 38, 44, {
            size: 14.5, color: C.goldBright, align: 'left', baseline: 'middle'
          });
          root.drawMath(ctx, '三维二阶锥（Lorentz 锥）', 38, 70, {
            size: 12.5, color: C.text, align: 'left', baseline: 'middle'
          });
          ctx.restore();
        }

        // Slice 1 (p = 0.435..0.562): Vertical cut x_2 = 0 -> GOLD V-shape kink
        var vSliceA = easeOutCubic(seg(p, 0.435, 0.462)) * (1 - easeInOutCubic(seg(p, 0.545, 0.562)));
        if (vSliceA > 0.005) {
          ctx.save();
          ctx.globalAlpha = vSliceA;

          var pVL0 = project3D(-0.72, 0, 0, coneCx, coneCy, coneS, phi);
          var pVR0 = project3D(0.72, 0, 0, coneCx, coneCy, coneS, phi);
          var pVRT = project3D(0.72, 0, 0.72, coneCx, coneCy, coneS, phi);
          var pVLT = project3D(-0.72, 0, 0.72, coneCx, coneCy, coneS, phi);
          var pApex = project3D(0, 0, 0, coneCx, coneCy, coneS, phi);

          ctx.beginPath();
          ctx.moveTo(pVL0.u, pVL0.v);
          ctx.lineTo(pVR0.u, pVR0.v);
          ctx.lineTo(pVRT.u, pVRT.v);
          ctx.lineTo(pVLT.u, pVLT.v);
          ctx.closePath();
          ctx.fillStyle = 'rgba(247,183,49,0.08)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(247,183,49,0.45)';
          ctx.lineWidth = 1.1;
          setDashSafe(ctx, [4, 3]);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Glowing GOLD V-shape t = |x_1|
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 3.0;
          ctx.lineJoin = 'miter';
          ctx.beginPath();
          ctx.moveTo(pVLT.u, pVLT.v);
          ctx.lineTo(pApex.u, pApex.v);
          ctx.lineTo(pVRT.u, pVRT.v);
          ctx.stroke();

          drawTextHalo(ctx, 666, 178, 86, 30, 0.82);
          root.drawMath(ctx, '竖切 $x_2 = 0$', 596, 166, {
            size: 13.5, color: C.goldBright, align: 'left', baseline: 'middle'
          });
          root.drawMath(ctx, 'V 形尖点 $|x_1| \\le t$', 596, 192, {
            size: 12.5, color: C.text, align: 'left', baseline: 'middle'
          });

          ctx.restore();
        }

        // Slice 2 (p = 0.568..0.696): Horizontal cut t = 0.50 -> GOLD disk + EMERALD x_t on rim
        if (act2HorizSlice > 0.005) {
          ctx.save();
          ctx.globalAlpha = act2HorizSlice;

          var h1 = project3D(-0.62, -0.62, 0.50, coneCx, coneCy, coneS, phi);
          var h2 = project3D(0.62, -0.62, 0.50, coneCx, coneCy, coneS, phi);
          var h3 = project3D(0.62, 0.62, 0.50, coneCx, coneCy, coneS, phi);
          var h4 = project3D(-0.62, 0.62, 0.50, coneCx, coneCy, coneS, phi);

          ctx.beginPath();
          ctx.moveTo(h1.u, h1.v);
          ctx.lineTo(h2.u, h2.v);
          ctx.lineTo(h3.u, h3.v);
          ctx.lineTo(h4.u, h4.v);
          ctx.closePath();
          ctx.fillStyle = 'rgba(247,183,49,0.06)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(247,183,49,0.38)';
          ctx.lineWidth = 1.0;
          setDashSafe(ctx, [4, 3]);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Drop line + EMERALD x_t sitting right on the t = 0.50 rim
          var pXtBase = project3D(-0.40, 0.30, 0, coneCx, coneCy, coneS, phi);
          var pXtRim = project3D(-0.40, 0.30, 0.50, coneCx, coneCy, coneS, phi);

          setDashSafe(ctx, [3, 3]);
          ctx.strokeStyle = 'rgba(52,211,153,0.58)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(pXtBase.u, pXtBase.v);
          ctx.lineTo(pXtRim.u, pXtRim.v);
          ctx.stroke();
          setDashSafe(ctx, []);

          ctx.fillStyle = C.emeraldBright;
          ctx.beginPath();
          ctx.arc(pXtRim.u, pXtRim.v, 5.2, 0, Math.PI * 2);
          ctx.fill();

          drawTextHalo(ctx, 672, 178, 86, 30, 0.82);
          root.drawMath(ctx, '横切 $t = 0.50$', 596, 166, {
            size: 13.5, color: C.goldBright, align: 'left', baseline: 'middle'
          });
          root.drawMath(ctx, '$x_t$ 落在半径 $0.50$ 圆周', 596, 192, {
            size: 12.2, color: C.emeraldBright, align: 'left', baseline: 'middle'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.70..1.00, 5.4 s): 平面墙 ∩ 圆锥墙 = 凸 SOCP + 内点法毫秒求解
        // =====================================================================
        var pathStageA = easeOutCubic(seg(p, 0.710, 0.742)) * (1 - easeInOutCubic(seg(p, 0.934, 0.956)));
        if (pathStageA > 0.005) {
          ctx.save();
          ctx.globalAlpha = pathStageA;

          var pathProg = seg(p, 0.735, 0.885);
          var visibleCount = Math.max(1, Math.min(25, Math.floor(pathProg * 25) + 1));

          // Central path connecting curve
          ctx.strokeStyle = 'rgba(248,250,252,0.44)';
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          for (var ci = 0; ci < visibleCount; ci++) {
            var cpPt = project3D(
              centralPath[ci].x1,
              centralPath[ci].x2,
              centralPath[ci].t,
              coneCx, coneCy, coneS, phi
            );
            if (ci === 0) ctx.moveTo(cpPt.u, cpPt.v);
            else ctx.lineTo(cpPt.u, cpPt.v);
          }
          ctx.stroke();

          // 25 IVORY interior-point central path dots -> EMERALD global optimum x*
          for (var cj = 0; cj < visibleCount; cj++) {
            var cDot = project3D(
              centralPath[cj].x1,
              centralPath[cj].x2,
              centralPath[cj].t,
              coneCx, coneCy, coneS, phi
            );
            var isFinal = (cj === 24);
            ctx.fillStyle = isFinal ? C.emeraldBright : C.ivory;
            ctx.beginPath();
            ctx.arc(cDot.u, cDot.v, isFinal ? 5.2 : 2.35, 0, Math.PI * 2);
            ctx.fill();
          }

          // Convergence impact flash at iteration 25
          var pOptFlash = seg(p, 0.880, 0.928);
          var pOptScreen = project3D(-0.40, 0.30, 0.50, coneCx, coneCy, coneS, phi);
          if (pOptFlash > 0.005 && pOptFlash < 0.995 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, pOptScreen.u, pOptScreen.v, 32, pOptFlash, {
              color: C.emerald, sparks: 10
            });
          }

          // Planar wall label on the left
          var lblWallPt = project3D(-0.62, 0.02, 0.62, coneCx, coneCy, coneS, phi);
          drawTextHalo(ctx, lblWallPt.u - 36, lblWallPt.v, 36, 14, 0.78);
          root.drawMath(ctx, '平面墙', lblWallPt.u - 10, lblWallPt.v, {
            size: 12, color: C.slate, align: 'right', baseline: 'middle'
          });

          // Right-side clean SOCP summary (strictly clear of cone wireframe)
          drawTextHalo(ctx, 666, 210, 92, 42, 0.82);
          root.drawMath(ctx, '平面墙 $\\cap$ 圆锥墙 = 凸 SOCP', 578, 184, {
            size: 12.2, color: C.goldBright, align: 'left', baseline: 'middle'
          });
          root.drawMath(ctx, '内点法迭代 ' + visibleCount + ' 次 · 毫秒级', 578, 210, {
            size: 12.8, color: C.ivory, align: 'left', baseline: 'middle'
          });

          var optDoneA = easeOutCubic(seg(p, 0.878, 0.905));
          if (optDoneA > 0.01) {
            ctx.save();
            ctx.globalAlpha = pathStageA * optDoneA;
            root.drawMath(ctx, '直达全局最优 $x^*$', 578, 236, {
              size: 12.5, color: C.emeraldBright, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // Restore impact shake before final SOCP standard-form handoff banner
        if (shake) {
          shake.restore(ctx);
        }

        // =====================================================================
        // CLOSING HANDOFF TO SCENE 9 s68 (p = 0.938..1.000)
        // Fade in at y = 400 -> smoothly rise to y = 150 (exact 0 px match for s68)
        // =====================================================================
        var socpIn = easeOutCubic(seg(p, 0.938, 0.958));
        if (socpIn > 0.005) {
          var riseT = easeInOutCubic(seg(p, 0.962, 0.990));
          var socpY = lerp(400, 150, riseT);

          ctx.save();
          ctx.globalAlpha = socpIn;
          drawTextHalo(ctx, 390, socpY, 278, 24, 0.88);
          root.drawMath(
            ctx,
            '$\\min\\ c^\\top y$ s.t. $Ay = b$，$Gy \\le h$，$\\|A_i y + b_i\\|_2 \\le c_i^\\top y + d_i$',
            390,
            socpY,
            {
              size: 14,
              color: C.text,
              align: 'center',
              baseline: 'middle'
            }
          );
          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
