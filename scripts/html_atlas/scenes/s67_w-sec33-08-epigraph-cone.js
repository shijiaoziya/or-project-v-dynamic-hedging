/**
 * Scene 67 (#w-sec33-08-epigraph-cone): epigraph 改写与三维二阶锥 Q³：从 LP 到 SOCP
 * Section 3.5.2 — 3-Beat, 24.0s Mathematical Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * 本幕核心使命：一步 epigraph 改写把非线性根号 rho||x_t||_2 变成纯线性目标 rho t_1 加三维二阶锥约束 Q^3，
 * 展示垂直与水平双截面几何，并呈现平面墙与圆锥墙相交构成凸 SOCP、内点法沿光滑中心路径毫秒求解。
 *
 * Beat 1 (p = 0.00..0.34, 8.16s): 一步 epigraph 改写与高度上界压紧
 *   - min rho sqrt(x_1^2 + x_2^2) -> min rho t_1 s.t. ||x_t||_2 <= t_1
 *   - 示例仓位 x_t = (-0.40, +0.30)^T，高度变量 t 从 0.72 向下压紧贴合锥面边界 t* = 0.50
 * Beat 2 (p = 0.34..0.68, 8.16s): 三维标准二阶锥 Q^3 与双截面几何
 *   - 竖切 x_2 = 0 得 V 形尖点 |x_1| <= t（呼应 §3.4.1）；
 *   - 横切 t = 0.50 得半径 0.50 实心圆盘，x_t 停在圆周边界
 * Beat 3 (p = 0.68..1.01, 7.68s): 平面墙 ∩ 圆锥墙 = 凸 SOCP 与内点法中心路径
 *   - 线性平面墙与三维二阶锥交出凸可行域，25 步原对偶内点法沿光滑中心路径直达全局最优 x*，
 *     底部汇总标准 SOCP 形式。
 *
 * Registers: window.SCENE_STUDIO['w-sec33-08-epigraph-cone']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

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
    muted: '#94a3b8',
    pillBg: 'rgba(8,13,24,0.96)'
  };

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '欧氏范数项 $\\rho\\|x_t\\|_2 = \\rho\\sqrt{x_1^2 + x_2^2}$ 含非线性平方根且在原点不可导，无法直接输入线性规划求解器。通过 epigraph 改写引入高度上界变量 $t_1$，目标化为纯线性 $\\rho t_1$ 并附加约束 $\\|x_t\\|_2 \\le t_1$；在极小化驱动下，高度变量沿虚线导轨向下压紧，自动贴合锥面边界 $t_1^* = 0.50 = \\|x_t\\|_2$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '约束 $\\sqrt{x_1^2 + x_2^2} \\le t$ 在三维空间围出闭凸的三维标准二阶锥（Lorentz 锥 $\\mathcal{Q}^3$）。沿 $x_2 = 0$ 竖直剖切，截面退化为一维 V 形尖点 $|x_1| \\le t$；沿 $t = 0.50$ 水平横切，截面是半径 $0.50$ 的实心圆盘，示例仓位 $x_t = (-0.40, 0.30)^\\top$ 恰好停在圆周边界上。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '所有线性等式与不等式平面墙（如保证金与仓位上限）与三维二阶锥相交，由凸集交集定理仍构成凸可行域，即标准二阶锥规划（SOCP）。现代原对偶内点法利用对数障碍函数沿锥内光滑中心路径迭代约 $25$ 步，即可在毫秒级内直达全局最优解 $x^*$。'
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
    var a = clamp01(alpha == null ? 1 : alpha);
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= a;
    drawRoundRect(ctx, x, y, w, h, 9);
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    ctx.strokeStyle = borderCol || 'rgba(148,163,184,0.40)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();
  }

  function drawTextHalo(ctx, cx, cy, rx, ry, alpha) {
    var a = clamp01(alpha == null ? 1 : alpha);
    if (a <= 0.01) return;
    var r = Math.max(rx, ry, 24);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / r, ry / r);
    var grad = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
    grad.addColorStop(0, 'rgba(6,9,16,' + (0.80 * a).toFixed(3) + ')');
    grad.addColorStop(0.65, 'rgba(6,9,16,' + (0.44 * a).toFixed(3) + ')');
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
  // 3D Oblique Projection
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

    ctx.beginPath();
    ctx.ellipse(cx, topCenterV, topRx, topRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(247,183,49,' + (fillAlpha * 0.55).toFixed(3) + ')';
    ctx.fill();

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

    ctx.strokeStyle = 'rgba(247,183,49,0.72)';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - topRx, topCenterV);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + topRx, topCenterV);
    ctx.stroke();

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

    ctx.fillStyle = C.goldBright;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawAxes3D(ctx, cx, cy, s, phi, alpha, showLabels) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    var axisLen = 0.70;
    var pX1Neg = project3D(-axisLen, 0, 0, cx, cy, s, phi);
    var pX1Pos = project3D(axisLen, 0, 0, cx, cy, s, phi);
    var pX2Neg = project3D(0, -axisLen, 0, cx, cy, s, phi);
    var pX2Pos = project3D(0, axisLen, 0, cx, cy, s, phi);
    var pTTop = project3D(0, 0, 0.77, cx, cy, s, phi);

    var c1 = project3D(-0.66, -0.66, 0, cx, cy, s, phi);
    var c2 = project3D(0.66, -0.66, 0, cx, cy, s, phi);
    var c3 = project3D(0.66, 0.66, 0, cx, cy, s, phi);
    var c4 = project3D(-0.66, 0.66, 0, cx, cy, s, phi);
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
      root.drawMath(ctx, '$t$', pTTop.u + 10, pTTop.v + 2, {
        size: 13, color: C.ivory, align: 'left', baseline: 'middle'
      });
    }

    ctx.restore();
  }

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

        var bgGrad = ctx.createRadialGradient(390, 220, 32, 390, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Slow continuous 3D azimuth rotation
        var phiDeg = lerp(20, 50, clamp01(p));
        var phi = (phiDeg * Math.PI) / 180;

        // Centered 3D cone geometry leaving clean margins for top/right/bottom opaque pills
        var coneCx = 376;
        var coneCy = 314;
        var coneS = 266;

        // Impact shake when t locks onto cone surface in Beat 1 (p = 0.220..0.268)
        var pLockFlash = seg(p, 0.220, 0.268);
        var shake = null;
        if (pLockFlash > 0.001 && pLockFlash < 0.72 && typeof root.applyImpactShake === 'function') {
          var imp = Math.sin((pLockFlash / 0.72) * Math.PI) * (1 - pLockFlash);
          shake = root.applyImpactShake(ctx, imp, tSec, { maxAmp: 1.5, freq: 44 });
        }

        var lockSliceA = Math.sin(clamp01(seg(p, 0.220, 0.320)) * Math.PI) * 0.72;
        var beat2HorizSlice = easeOutCubic(seg(p, 0.515, 0.548)) * (1 - easeInOutCubic(seg(p, 0.662, 0.680)));
        var hlAlpha = Math.max(lockSliceA, beat2HorizSlice);
        var coneFillA = lerp(0.075, 0.11, easeInOutCubic(seg(p, 0.350, 0.395)) * (1 - easeInOutCubic(seg(p, 0.495, 0.525))));

        // =====================================================================
        // BASE 3D STAGE: Axes + Beat 3 Planar Walls + Persistent 3D GOLD Cone
        // =====================================================================
        drawAxes3D(ctx, coneCx, coneCy, coneS, phi, 1.0, true);

        // Beat 3 SLATE planar walls intersecting the cone (p = 0.680..1.000)
        var wallsA = easeOutCubic(seg(p, 0.682, 0.725));
        if (wallsA > 0.005) {
          ctx.save();
          ctx.globalAlpha = wallsA;

          // Wall 1: short-futures boundary x1 = 0
          var w1A = project3D(0, 0, 0, coneCx, coneCy, coneS, phi);
          var w1B = project3D(0, 0.66, 0, coneCx, coneCy, coneS, phi);
          var w1C = project3D(0, 0.66, 0.72, coneCx, coneCy, coneS, phi);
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
          var w2BL = project3D(-0.40 - 0.6 * 0.44, 0.30 - 0.8 * 0.44, 0, coneCx, coneCy, coneS, phi);
          var w2BR = project3D(-0.40 + 0.6 * 0.44, 0.30 + 0.8 * 0.44, 0, coneCx, coneCy, coneS, phi);
          var w2TR = project3D(-0.40 + 0.6 * 0.44, 0.30 + 0.8 * 0.44, 0.72, coneCx, coneCy, coneS, phi);
          var w2TL = project3D(-0.40 - 0.6 * 0.44, 0.30 - 0.8 * 0.44, 0.72, coneCx, coneCy, coneS, phi);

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

          // Hyperbola intersection seam
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 1.75;
          ctx.beginPath();
          for (var hi = 0; hi <= 28; hi++) {
            var uw = lerp(-0.44, 0.44, hi / 28);
            var hT = Math.sqrt(0.25 + uw * uw);
            var hPt = project3D(-0.40 + 0.6 * uw, 0.30 + 0.8 * uw, hT, coneCx, coneCy, coneS, phi);
            if (hi === 0) ctx.moveTo(hPt.u, hPt.v);
            else ctx.lineTo(hPt.u, hPt.v);
          }
          ctx.stroke();
          ctx.restore();
        }

        drawGoldCone3D(ctx, coneCx, coneCy, coneS, phi, {
          alpha: 1.0,
          tMax: 0.72,
          fillAlpha: coneFillA,
          highlightT: hlAlpha > 0.01 ? 0.50 : -1,
          highlightAlpha: hlAlpha
        });

        // =====================================================================
        // BEAT 1 (p = 0.000..0.340): One-Step Epigraph Rewrite & Height Press
        // =====================================================================
        if (p < 0.340) {
          var beat1Fade = 1 - easeInOutCubic(seg(p, 0.324, 0.340));
          var railIn = easeOutCubic(seg(p, 0.045, 0.088)) * beat1Fade;

          if (railIn > 0.01) {
            ctx.save();
            ctx.globalAlpha = railIn;

            var xt1 = -0.40;
            var xt2 = 0.30;
            var pOrigin = project3D(0, 0, 0, coneCx, coneCy, coneS, phi);
            var pBase = project3D(xt1, xt2, 0, coneCx, coneCy, coneS, phi);
            var pConeSurf = project3D(xt1, xt2, 0.50, coneCx, coneCy, coneS, phi);
            var pRailTop = project3D(xt1, xt2, 0.75, coneCx, coneCy, coneS, phi);
            var pStartRef = project3D(xt1, xt2, 0.72, coneCx, coneCy, coneS, phi);

            drawArrow(ctx, pOrigin.u, pOrigin.v, pBase.u, pBase.v, C.emerald, 2.0, 7);
            ctx.fillStyle = C.emeraldBright;
            ctx.beginPath();
            ctx.arc(pBase.u, pBase.v, 4.4, 0, Math.PI * 2);
            ctx.fill();

            setDashSafe(ctx, [4, 3]);
            ctx.strokeStyle = 'rgba(248,250,252,0.45)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(pBase.u, pBase.v);
            ctx.lineTo(pRailTop.u, pRailTop.v);
            ctx.stroke();
            setDashSafe(ctx, []);

            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.9;
            ctx.beginPath();
            ctx.moveTo(pConeSurf.u - 7, pConeSurf.v);
            ctx.lineTo(pConeSurf.u + 7, pConeSurf.v);
            ctx.stroke();

            var pressU = easeInOutCubic(seg(p, 0.110, 0.220));
            var tVal = lerp(0.72, 0.50, pressU);
            var isLocked = (p >= 0.219);
            var pSlider = project3D(xt1, xt2, tVal, coneCx, coneCy, coneS, phi);

            if (tVal > 0.502) {
              ctx.strokeStyle = 'rgba(248,250,252,0.55)';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(pConeSurf.u, pConeSurf.v);
              ctx.lineTo(pSlider.u, pSlider.v);
              ctx.stroke();
            }

            var pressVis = easeOutCubic(seg(p, 0.115, 0.145));
            if (pressVis > 0.01) {
              var arrX = pSlider.u - 16;
              var arrY0 = pStartRef.v;
              var arrY1 = pSlider.v - 12;
              if (arrY1 - arrY0 > 10) {
                ctx.save();
                ctx.globalAlpha *= pressVis * 0.92;
                setDashSafe(ctx, [2.5, 2.5]);
                ctx.strokeStyle = 'rgba(248,250,252,0.40)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(pStartRef.u, pStartRef.v, 4.4, 0, Math.PI * 2);
                ctx.stroke();
                setDashSafe(ctx, []);

                drawArrow(ctx, arrX, arrY0, arrX, arrY1, C.ivory, 1.85, 7);
                var midArrY = (arrY0 + arrY1) * 0.5;
                drawTextHalo(ctx, arrX - 42, midArrY, 38, 12, 0.80);
                root.drawMath(ctx, '$t_1$ 向下压紧', arrX - 8, midArrY, {
                  size: 11, color: C.ivory, align: 'right', baseline: 'middle'
                });
                ctx.restore();
              }
            }

            ctx.fillStyle = isLocked ? C.goldBright : C.ivory;
            ctx.beginPath();
            ctx.arc(pSlider.u, pSlider.v, 5.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = isLocked ? C.gold : 'rgba(248,250,252,0.48)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(pSlider.u, pSlider.v, 9.2, 0, Math.PI * 2);
            ctx.stroke();

            var tStr = isLocked ? 't_1^* = 0.50' : ('t_1 = ' + tVal.toFixed(2));
            drawTextHalo(ctx, pSlider.u - 52, pSlider.v, 44, 13, 0.82);
            root.drawMath(ctx, '$' + tStr + '$', pSlider.u - 16, pSlider.v, {
              size: 12.2, color: isLocked ? C.goldBright : C.ivory, align: 'right', baseline: 'middle'
            });

            if (pLockFlash > 0.005 && pLockFlash < 0.995 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, pConeSurf.u, pConeSurf.v, 34, pLockFlash, {
                color: C.gold, sparks: 12
              });
            }

            // Opaque dark pills drawn LAST in Beat 1
            drawPill(ctx, 22, 342, 184, 30, 'rgba(52,211,153,0.52)', 1.0);
            root.drawMath(ctx, '$x_t = (-0.40,\\ +0.30)^\\top$', 114, 357, {
              size: 12.0, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });

            // Right readout pill (pressing vs locked)
            var postLockA = easeOutCubic(seg(p, 0.220, 0.252));
            if (postLockA < 0.99) {
              var preA = 1 - postLockA;
              drawPill(ctx, 558, 154, 202, 102, 'rgba(248,250,252,0.38)', preA);
              ctx.save();
              ctx.globalAlpha *= preA;
              root.drawMath(ctx, '$t_1 = ' + tVal.toFixed(2) + ' > 0.50$', 659, 178, {
                size: 13.0, color: C.ivory, align: 'center', baseline: 'middle'
              });
              root.drawMath(ctx, '$\\rho t_1 = ' + (0.05 * tVal).toFixed(3) + '$', 659, 206, {
                size: 13.6, color: C.ivory, align: 'center', baseline: 'middle'
              });
              root.drawMath(ctx, '最小化 $\\rho t_1$ 压低高度', 659, 234, {
                size: 11.6, color: C.slate, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }
            if (postLockA > 0.01) {
              drawPill(ctx, 558, 154, 202, 102, 'rgba(247,183,49,0.62)', postLockA);
              ctx.save();
              ctx.globalAlpha *= postLockA;
              root.drawMath(ctx, '$t_1^* = 0.50 = \\|x_t\\|_2$', 659, 178, {
                size: 13.0, color: C.goldBright, align: 'center', baseline: 'middle'
              });
              root.drawMath(ctx, '$\\rho t_1^* = 0.025 = \\rho\\|x_t\\|_2$', 659, 206, {
                size: 12.6, color: C.goldBright, align: 'center', baseline: 'middle'
              });
              root.drawMath(ctx, '贴合锥面边界，自动取等', 659, 234, {
                size: 11.6, color: C.emeraldBright, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }

            ctx.restore();
          }

          // Top formula transformation opaque pill drawn LAST
          var topIn = easeOutCubic(seg(p, 0.008, 0.048)) * beat1Fade;
          if (topIn > 0.01) {
            drawPill(ctx, 42, 12, 696, 54, 'rgba(247,183,49,0.48)', topIn);
            ctx.save();
            ctx.globalAlpha = topIn;
            root.drawMath(ctx, '非线性目标', 164, 26, {
              size: 10.8, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\min\\;\\rho\\sqrt{x_1^2 + x_2^2}$', 164, 48, {
              size: 14.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
            });

            root.drawMath(ctx, '一步 epigraph 改写', 346, 26, {
              size: 10.8, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            drawArrow(ctx, 276, 48, 416, 48, C.goldBright, 1.8, 7.5);

            root.drawMath(ctx, '纯线性目标 + 二阶锥约束', 574, 26, {
              size: 10.8, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\min\\;\\rho\\,t_1\\quad \\text{s.t.}\\quad \\|x_t\\|_2 \\le t_1$', 574, 48, {
              size: 14.5, color: C.ivory, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
        }

        // =====================================================================
        // BEAT 2 (p = 0.340..0.680): 3D Lorentz Cone Q^3 & Dual Cross-Sections
        // =====================================================================
        else if (p < 0.680) {
          var beat2Fade = 1 - easeInOutCubic(seg(p, 0.662, 0.680));

          // Slice 1 (0.370..0.515): Vertical cut x_2 = 0 -> GOLD V-shape kink
          var vSliceA = easeOutCubic(seg(p, 0.370, 0.405)) * (1 - easeInOutCubic(seg(p, 0.498, 0.515)));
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

            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 3.0;
            ctx.lineJoin = 'miter';
            ctx.beginPath();
            ctx.moveTo(pVLT.u, pVLT.v);
            ctx.lineTo(pApex.u, pApex.v);
            ctx.lineTo(pVRT.u, pVRT.v);
            ctx.stroke();

            // Opaque right callout pill drawn LAST
            drawPill(ctx, 560, 158, 200, 86, 'rgba(247,183,49,0.58)', 1.0);
            root.drawMath(ctx, '竖直剖切：$x_2 = 0$', 660, 182, {
              size: 13.0, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, 'V 形尖点 $|x_1| \\le t$', 660, 210, {
              size: 12.4, color: C.text, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '退化为 §3.4.1 一维结构', 660, 232, {
              size: 11.0, color: C.muted, align: 'center', baseline: 'middle'
            });

            ctx.restore();
          }

          // Slice 2 (0.515..0.680): Horizontal cut t = 0.50 -> GOLD disk + EMERALD x_t on rim
          if (beat2HorizSlice > 0.005) {
            ctx.save();
            ctx.globalAlpha = beat2HorizSlice;

            var h1 = project3D(-0.60, -0.60, 0.50, coneCx, coneCy, coneS, phi);
            var h2 = project3D(0.60, -0.60, 0.50, coneCx, coneCy, coneS, phi);
            var h3 = project3D(0.60, 0.60, 0.50, coneCx, coneCy, coneS, phi);
            var h4 = project3D(-0.60, 0.60, 0.50, coneCx, coneCy, coneS, phi);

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

            // Opaque right callout pill drawn LAST
            drawPill(ctx, 558, 158, 202, 86, 'rgba(52,211,153,0.58)', 1.0);
            root.drawMath(ctx, '水平横切：$t = 0.50$', 659, 182, {
              size: 13.0, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '半径 $0.50$ 实心圆盘', 659, 208, {
              size: 12.2, color: C.text, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '$x_t$ 恰好停在圆周边界', 659, 232, {
              size: 11.4, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });

            ctx.restore();
          }

          // Top-left Q^3 definition opaque dark pill drawn LAST
          var defA = easeOutCubic(seg(p, 0.342, 0.375)) * beat2Fade;
          if (defA > 0.01) {
            drawPill(ctx, 20, 14, 344, 58, 'rgba(247,183,49,0.50)', defA);
            ctx.save();
            ctx.globalAlpha = defA;
            root.drawMath(ctx, '$\\mathcal{Q}^3 = \\{(x_1, x_2, t) : \\sqrt{x_1^2 + x_2^2} \\le t\\}$', 192, 34, {
              size: 13.6, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '三维标准二阶锥（Lorentz 闭凸锥）', 192, 56, {
              size: 11.6, color: C.text, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
        }

        // =====================================================================
        // BEAT 3 (p = 0.680..1.010): Planar Walls ∩ Q^3 = Convex SOCP + IPM Path
        // =====================================================================
        else {
          var pathStageA = easeOutCubic(seg(p, 0.688, 0.725));
          if (pathStageA > 0.005) {
            ctx.save();
            ctx.globalAlpha = pathStageA;

            var pathProg = seg(p, 0.720, 0.875);
            var visibleCount = Math.max(1, Math.min(25, Math.floor(pathProg * 25) + 1));

            ctx.strokeStyle = 'rgba(248,250,252,0.48)';
            ctx.lineWidth = 1.4;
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

            var pOptFlash = seg(p, 0.870, 0.920);
            var pOptScreen = project3D(-0.40, 0.30, 0.50, coneCx, coneCy, coneS, phi);
            if (pOptFlash > 0.005 && pOptFlash < 0.995 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, pOptScreen.u, pOptScreen.v, 32, pOptFlash, {
                color: C.emerald, sparks: 10
              });
            }

            // Planar wall label on the left
            var lblWallPt = project3D(-0.60, 0.02, 0.62, coneCx, coneCy, coneS, phi);
            drawPill(ctx, lblWallPt.u - 98, lblWallPt.v - 14, 86, 28, 'rgba(148,163,184,0.52)', 1.0);
            root.drawMath(ctx, '线性平面墙', lblWallPt.u - 55, lblWallPt.v, {
              size: 11.6, color: C.slate, align: 'center', baseline: 'middle'
            });

            // Top-left compact Q^3 reminder pill
            drawPill(ctx, 20, 14, 244, 34, 'rgba(247,183,49,0.45)', 0.92);
            root.drawMath(ctx, '凸集交集：平面墙 $\\cap\\ \\mathcal{Q}^3$', 142, 31, {
              size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
            });

            // Right-side opaque dark SOCP summary pill drawn LAST
            drawPill(ctx, 548, 148, 214, 112, 'rgba(52,211,153,0.55)', 1.0);
            root.drawMath(ctx, '标准凸二阶锥规划（SOCP）', 655, 174, {
              size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            root.drawMath(ctx, '内点法中心路径：' + visibleCount + ' / 25 步', 655, 204, {
              size: 12.4, color: C.ivory, align: 'center', baseline: 'middle'
            });
            var optDoneA = easeOutCubic(seg(p, 0.868, 0.902));
            if (optDoneA > 0.01) {
              ctx.save();
              ctx.globalAlpha = pathStageA * optDoneA;
              root.drawMath(ctx, '毫秒级直达全局最优 $x^*$', 655, 234, {
                size: 12.2, color: C.emeraldBright, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }

            // Bottom opaque dark SOCP standard-form pill drawn LAST
            var socpIn = easeOutCubic(seg(p, 0.860, 0.915));
            if (socpIn > 0.01) {
              drawPill(ctx, 54, 392, 672, 36, 'rgba(247,183,49,0.58)', socpIn);
              ctx.save();
              ctx.globalAlpha = socpIn;
              root.drawMath(
                ctx,
                'SOCP 标准型：$\\min\\ c^\\top y$  s.t.  $Ay = b$，$Gy \\le h$，$\\|A_i y + b_i\\|_2 \\le c_i^\\top y + d_i$',
                390,
                410,
                {
                  size: 12.8,
                  color: C.text,
                  align: 'center',
                  baseline: 'middle'
                }
              );
              ctx.restore();
            }

            ctx.restore();
          }
        }

        if (shake) {
          shake.restore(ctx);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
