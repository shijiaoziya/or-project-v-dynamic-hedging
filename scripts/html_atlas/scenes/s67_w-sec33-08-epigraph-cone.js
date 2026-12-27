/**
 * Scene 67 (#w-sec33-08-epigraph-cone): 上镜图提升与三维二阶锥 Q³：从 LP 到 SOCP
 * Section 3.3.8 — 3-Act, 24.0s 3Blue1Brown Mathematical Cinema
 *
 * 本幕唯一使命：LP 由线性目标和平面墙组成；\sqrt{x_1^2 + x_2^2} 两样都不是。
 * 加一个高度变量 t 并把它往下压，t 就会贴在锥面上（t^* = \|x\|）；
 * 锥面就是 SOCP 新增的那种圆形墙，问题仍是凸的，内点法毫秒级求出全局最优。
 *
 * Act 1 (p = 0.00..0.33, 7.9 s): LP 认识什么，不认识什么
 *   - 0.00..0.033: 承接 §3.3.7 结束帧（三维 GOLD 圆锥，尖点 (390, 330)，t = 0.50 截面椭圆高亮）
 *   - 0.033..0.16: 左侧 SLATE 保证金五边形 + 平行线性目标等高线平移至最优顶点 x^*
 *   - 0.16..0.33: 右侧 \rho\sqrt{x_1^2 + x_2^2} 与两条 CRIMSON 求解器障碍标签，GOLD 锥面在右侧淡入
 *
 * Act 2 (p = 0.33..0.66, 7.9 s): 上镜图：把 t 往下压
 *   - 0.33..0.40: LP 淡出，锥面移至中央 (390, 330)；底面放 EMERALD 点 x_t = (-0.40, 0.30) 与竖直 IVORY 导轨
 *   - 0.40..0.62: 滑块依次停于 t = 0.70（\rho t = 0.035）、t = 0.50（贴面闪光 \rho t = 0.025）、
 *                 t = 0.45（REJECT 样式变灰打 × 并弹回 0.50）
 *   - 0.62..0.66: 上镜图等价式 \min \rho t s.t. \|x\|_2 \le t => t^* = \|x^*\|_2
 *
 * Act 3 (p = 0.66..1.00, 8.2 s): 二阶锥与 SOCP
 *   - 0.66..0.76: 定义 \mathcal{Q}^3 = \{(x_1, x_2, t) : \sqrt{x_1^2 + x_2^2} \le t\}（Lorentz 锥）
 *   - 0.76..0.84: 竖切 x_2 = 0 得 GOLD V 形（= §3.3.6 尖点），横切 t = 0.50 得 GOLD 圆（x_t 在圆周上）
 *   - 0.84..0.94: SLATE 平面墙与 GOLD 锥面共同围出可行域，25 点 IVORY 中心路径弯向最优点
 *   - 0.94..1.00: 底部 y = 400 淡入 SOCP 标准型并平滑上移至 y = 150，交接 §3.3.9
 *
 * Registers: window.SCENE_STUDIO['w-sec33-08-epigraph-cone']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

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
    slateFill: 'rgba(148,163,184,0.10)',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.16,
      text: '线性规划只认识线性目标和平面墙，最优解落在多面体的顶点上。'
    },
    {
      p0: 0.16, p1: 0.33,
      text: '而 $\\rho\\sqrt{x_1^2 + x_2^2}$ 既不是线性函数，又在原点不可导，最优解偏偏常停在那里。'
    },
    {
      p0: 0.33, p1: 0.46,
      text: '上镜图提升：加一个高度变量 $t$，要求 $\\|x_t\\|_2 \\le t$，目标改成线性的 $\\rho t$。'
    },
    {
      p0: 0.46, p1: 0.62,
      text: '把 $t$ 往下压：$0.70$ 可行但偏贵，$0.45$ 不可行，最终贴在锥面上 $t^* = 0.50 = \\|x_t\\|_2$。'
    },
    {
      p0: 0.62, p1: 0.76,
      text: '约束 $\\|x\\|_2 \\le t$ 围出的三维实心圆锥，叫二阶锥 $\\mathcal{Q}^3$。'
    },
    {
      p0: 0.76, p1: 0.86,
      text: '竖切是 §3.3.6 的 V 形尖点，横切是圆盘：持仓恰好落在 $t = 0.50$ 的圆周上。'
    },
    {
      p0: 0.86, p1: 1.01,
      text: 'SOCP = 线性目标 + 平面墙 + 圆锥墙，仍然是凸的；内点法沿中心路径毫秒级求出全局最优。'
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

  function easeOutBack(t) {
    var u = clamp01(t) - 1;
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * u * u * u + c1 * u * u;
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
    var hl = headLen || 8;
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
    var fillAlpha = o.fillAlpha == null ? 0.07 : o.fillAlpha;
    var highlightT = o.highlightT == null ? -1 : o.highlightT;
    var highlightAlpha = o.highlightAlpha == null ? 0 : clamp01(o.highlightAlpha);
    var apexPulse = o.apexPulse == null ? 0 : clamp01(o.apexPulse);
    var nGen = 24;
    var nLat = 6;
    var nSeg = 72;
    var i, k, ang, x1, x2, pt;

    ctx.save();
    ctx.globalAlpha *= alpha;

    // Translucent cone body silhouette (two side boundaries + top rim)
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

    // Subtle open mouth ellipse fill
    ctx.beginPath();
    ctx.ellipse(cx, topCenterV, topRx, topRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(247,183,49,' + (fillAlpha * 0.55).toFixed(3) + ')';
    ctx.fill();

    // 24 generatrices (back lines softer, front lines crisper)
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

    // 6 latitude rings (back arc subtle, front arc brighter)
    for (k = 1; k <= nLat; k++) {
      var tk = (k / nLat) * tMax;
      var vc = cy - s * 0.92 * tk;
      var rx = s * tk;
      var ry = s * 0.30 * tk;
      var isTop = (k === nLat);

      // Back half (upper half of ellipse)
      ctx.strokeStyle = isTop ? 'rgba(247,183,49,0.42)' : 'rgba(247,183,49,0.16)';
      ctx.lineWidth = isTop ? 1.3 : 0.85;
      ctx.beginPath();
      ctx.ellipse(cx, vc, rx, ry, 0, Math.PI, Math.PI * 2);
      ctx.stroke();

      // Front half (lower half of ellipse)
      ctx.strokeStyle = isTop ? 'rgba(247,183,49,0.78)' : 'rgba(247,183,49,0.34)';
      ctx.lineWidth = isTop ? 1.55 : 1.0;
      ctx.beginPath();
      ctx.ellipse(cx, vc, rx, ry, 0, 0, Math.PI);
      ctx.stroke();
    }

    // Optional highlighted horizontal cross-section ellipse (handoff from Scene 7 & Act 2/3)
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

      // Back arc
      ctx.strokeStyle = 'rgba(253,230,138,0.62)';
      ctx.lineWidth = 1.9;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.ellipse(cx, hvc, hrx, hry, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Front arc glowing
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

    // Optional CRIMSON non-differentiable apex highlight ring (Act 1)
    if (apexPulse > 0.01) {
      var rRing = 8 + 4 * Math.sin(apexPulse * Math.PI * 3);
      ctx.save();
      ctx.strokeStyle = C.crimson;
      ctx.lineWidth = 1.8;
      ctx.globalAlpha *= 0.85 * apexPulse;
      ctx.beginPath();
      ctx.arc(cx, cy, rRing, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Keep unused nSeg silent-safe for exact polygon reference if needed
    void nSeg;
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

    // x1 and x2 axes
    drawArrow(ctx, pX1Neg.u, pX1Neg.v, pX1Pos.u, pX1Pos.v, 'rgba(148,163,184,0.48)', 1.15, 6);
    drawArrow(ctx, pX2Neg.u, pX2Neg.v, pX2Pos.u, pX2Pos.v, 'rgba(148,163,184,0.48)', 1.15, 6);

    // Vertical t axis (IVORY)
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

    // Margin pentagon vertices in Act 1 left stage [60..330, 80..360]
    var LP_VERTS = [
      { x: 290, y: 320 }, // V0: origin
      { x: 112, y: 320 }, // V1: short futures limit
      { x: 112, y: 214 }, // V2: leverage corner
      { x: 182, y: 134 }, // V3: optimal LP vertex x*
      { x: 290, y: 172 }  // V4: put budget limit
    ];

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

        // Subtle radial ambient glow (Visual Bible 1.1)
        var bgGrad = ctx.createRadialGradient(390, 220, 32, 390, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Slow continuous 3D azimuth rotation: 20 deg -> 50 deg across scene
        var phiDeg = lerp(20, 50, clamp01(p));
        var phi = (phiDeg * Math.PI) / 180;

        // Subtle impact shake when t = 0.50 locks onto the cone surface
        var pContactFlash = seg(p, 0.488, 0.525);
        var shake = null;
        if (pContactFlash > 0.001 && pContactFlash < 0.72 && typeof root.applyImpactShake === 'function') {
          var imp = Math.sin((pContactFlash / 0.72) * Math.PI) * (1 - pContactFlash);
          shake = root.applyImpactShake(ctx, imp, tSec, { maxAmp: 1.8, freq: 44 });
        }

        // =====================================================================
        // OPENING HANDOFF FROM SCENE 7 (p = 0.000..0.062)
        // Exact match: 3D GOLD cone at apex (390, 330), s = 300, t = 0.50 slice glowing
        // =====================================================================
        if (p < 0.068) {
          var openConeA = 1 - easeInOutCubic(seg(p, 0.032, 0.064));
          if (openConeA > 0.005) {
            drawGoldCone3D(ctx, 390, 330, 300, phi, {
              alpha: openConeA,
              tMax: 0.72,
              fillAlpha: 0.075,
              highlightT: 0.50,
              highlightAlpha: 0.95
            });
          }
        }

        // =====================================================================
        // ACT 1 (p = 0.00..0.33, 7.9 s): LP 认识什么，不认识什么
        // =====================================================================
        var act1Out = 1 - easeInOutCubic(seg(p, 0.330, 0.372));
        if (p >= 0.030 && p < 0.374 && act1Out > 0.005) {
          var lpIn = easeOutCubic(seg(p, 0.034, 0.070));
          // Single-focus dimming: left LP dims when right cone barrier enters at p = 0.16
          var lpFocus = lerp(1.0, 0.24, easeInOutCubic(seg(p, 0.160, 0.205)));
          var lpAlpha = lpIn * lpFocus * act1Out;

          if (lpAlpha > 0.005) {
            ctx.save();
            ctx.globalAlpha = lpAlpha;

            // Left-stage 2D axes (Quadrant II feasible region)
            drawArrow(ctx, 306, 320, 74, 320, 'rgba(148,163,184,0.45)', 1.15, 6);
            drawArrow(ctx, 290, 342, 290, 96, 'rgba(148,163,184,0.45)', 1.15, 6);
            root.drawMath(ctx, '$x_1$', 76, 338, {
              size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '$x_2$', 304, 104, {
              size: 11.5, color: C.muted, align: 'left', baseline: 'middle'
            });

            // SLATE margin pentagon (feasible polytope)
            ctx.beginPath();
            ctx.moveTo(LP_VERTS[0].x, LP_VERTS[0].y);
            for (var vi = 1; vi < LP_VERTS.length; vi++) {
              ctx.lineTo(LP_VERTS[vi].x, LP_VERTS[vi].y);
            }
            ctx.closePath();
            ctx.fillStyle = C.slateFill;
            ctx.fill();
            ctx.strokeStyle = C.slate;
            ctx.lineWidth = 1.85;
            ctx.stroke();

            // Corner dots for pentagon vertices
            for (var vj = 0; vj < LP_VERTS.length; vj++) {
              ctx.fillStyle = (vj === 3) ? C.emerald : C.slate;
              ctx.beginPath();
              ctx.arc(LP_VERTS[vj].x, LP_VERTS[vj].y, vj === 3 ? 3.5 : 2.6, 0, Math.PI * 2);
              ctx.fill();
            }

            // Parallel linear objective contours sweeping toward optimal vertex V3 (182, 134)
            // Normal direction d = (-0.62, -0.78), tangent tau = (0.78, -0.62)
            var dNx = -0.62;
            var dNy = -0.78;
            var tTx = 0.78;
            var tTy = -0.62;
            var v3Proj = (LP_VERTS[3].x - 290) * dNx + (LP_VERTS[3].y - 320) * dNy;
            var sweepFrac = easeInOutCubic(seg(p, 0.068, 0.132));

            // 4 static faint parallel contour guides
            var guideFracs = [0.24, 0.48, 0.72, 0.96];
            ctx.save();
            ctx.strokeStyle = 'rgba(148,163,184,0.24)';
            ctx.lineWidth = 1.0;
            ctx.setLineDash([4, 4]);
            for (var gi = 0; gi < guideFracs.length; gi++) {
              var gVal = guideFracs[gi] * v3Proj;
              var gx0 = 290 + gVal * dNx;
              var gy0 = 320 + gVal * dNy;
              ctx.beginPath();
              ctx.moveTo(gx0 - tTx * 96, gy0 - tTy * 96);
              ctx.lineTo(gx0 + tTx * 96, gy0 + tTy * 96);
              ctx.stroke();
            }
            ctx.setLineDash([]);
            ctx.restore();

            // Active sweeping linear objective contour line
            var curProj = lerp(0.18 * v3Proj, v3Proj, sweepFrac);
            var ax0 = 290 + curProj * dNx;
            var ay0 = 320 + curProj * dNy;
            ctx.strokeStyle = C.text;
            ctx.lineWidth = 1.9;
            ctx.beginPath();
            ctx.moveTo(ax0 - tTx * 94, ay0 - tTy * 94);
            ctx.lineTo(ax0 + tTx * 94, ay0 + tTy * 94);
            ctx.stroke();

            // Small direction arrow perpendicular to contour showing improvement direction
            var arLen = 20;
            drawArrow(
              ctx,
              ax0 + tTx * 40,
              ay0 + tTy * 40,
              ax0 + tTx * 40 + dNx * arLen,
              ay0 + tTy * 40 + dNy * arLen,
              C.slate,
              1.35,
              5.5
            );

            // Optimal vertex glow & flash upon arrival
            var vHit = easeOutCubic(seg(p, 0.126, 0.148));
            if (vHit > 0.01) {
              ctx.fillStyle = C.emeraldBright;
              ctx.beginPath();
              ctx.arc(LP_VERTS[3].x, LP_VERTS[3].y, 5.2 * vHit, 0, Math.PI * 2);
              ctx.fill();

              root.drawMath(ctx, '$x^*$', LP_VERTS[3].x - 14, LP_VERTS[3].y - 16, {
                size: 14, color: C.emeraldBright, align: 'center', baseline: 'middle'
              });
            }

            var lpFlashP = seg(p, 0.128, 0.162);
            if (lpFlashP > 0.005 && lpFlashP < 0.995 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, LP_VERTS[3].x, LP_VERTS[3].y, 28, lpFlashP, {
                color: C.emerald, sparks: 8
              });
            }

            // Act 1 Left exact statement at (60, 60)
            drawTextHalo(ctx, 185, 60, 145, 22, 0.85);
            root.drawMath(ctx, 'LP：线性目标 + 平面墙；最优解在顶点', 60, 60, {
              size: 13.5, color: C.text, align: 'left', baseline: 'middle'
            });

            ctx.restore();
          }

          // Act 1 Right side (p = 0.15..0.33): \rho\sqrt{x_1^2 + x_2^2} & CRIMSON barriers
          var rIn = easeOutCubic(seg(p, 0.150, 0.175));
          var rAlpha = rIn * act1Out;
          if (rAlpha > 0.005) {
            ctx.save();
            ctx.globalAlpha = rAlpha;

            drawTextHalo(ctx, 560, 86, 92, 24, 0.85);
            root.drawMath(ctx, '$\\rho\\sqrt{x_1^2 + x_2^2}$', 560, 86, {
              size: 18, color: C.goldBright, align: 'center', baseline: 'middle'
            });

            var b0In = easeOutCubic(seg(p, 0.156, 0.178));
            if (b0In > 0.01) {
              ctx.save();
              ctx.globalAlpha *= b0In;
              root.drawMath(ctx, '非线性 + 原点尖点 $\\rightarrow$ LP 装不下', 560, 120, {
                size: 13, color: C.crimsonBright, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }

            var b1In = easeOutCubic(seg(p, 0.178, 0.212));
            if (b1In > 0.01) {
              ctx.save();
              ctx.globalAlpha *= b1In;
              root.drawMath(ctx, '不是线性函数', 560, 146, {
                size: 12.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }

            var b2In = easeOutCubic(seg(p, 0.212, 0.248));
            if (b2In > 0.01) {
              ctx.save();
              ctx.globalAlpha *= b2In;
              root.drawMath(ctx, '原点不可导，而最优解常停在原点', 560, 170, {
                size: 12.5, color: C.crimsonBright, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }

            ctx.restore();
          }
        }

        // =====================================================================
        // MAIN 3D GOLD CONE (Right in Act 1 -> Moves to Center (390, 330) in Act 2 & Act 3)
        // =====================================================================
        var coneEnterAct1 = easeOutCubic(seg(p, 0.160, 0.195));
        var coneToCenter = easeInOutCubic(seg(p, 0.332, 0.394));
        var scene3DOut = 1 - easeInOutCubic(seg(p, 0.960, 0.988));

        var coneCx = lerp(560, 390, coneToCenter);
        var coneCy = lerp(378, 330, coneToCenter);
        var coneS = lerp(156, 300, coneToCenter);
        var coneAlpha = coneEnterAct1 * scene3DOut;

        // Horizontal t = 0.50 slice glow in Act 2 contact and Act 3 Slice 2
        var act2HitRing = Math.sin(clamp01(seg(p, 0.488, 0.542)) * Math.PI) * 0.72;
        var act3HorizSlice = easeInOutCubic(seg(p, 0.802, 0.818)) * (1 - easeInOutCubic(seg(p, 0.836, 0.846)));
        var coneFillA = lerp(0.07, 0.115, easeInOutCubic(seg(p, 0.665, 0.705)) * (1 - easeInOutCubic(seg(p, 0.755, 0.785))));

        if (p >= 0.158 && coneAlpha > 0.005) {
          // Draw 3D base plane axes once cone moves to center
          var axesA = easeOutCubic(seg(p, 0.355, 0.398)) * scene3DOut;
          if (axesA > 0.005) {
            drawAxes3D(ctx, coneCx, coneCy, coneS, phi, axesA, p < 0.945);
          }

          // Act 3 SLATE planar walls BEHIND / INTERSECTING cone (0.845..0.960)
          var wallsA = easeOutCubic(seg(p, 0.846, 0.876)) * scene3DOut;
          if (wallsA > 0.005) {
            ctx.save();
            ctx.globalAlpha = wallsA;

            // Wall 1: x1 = 0, x2 in [0, 0.68], t in [0, 0.72] (short-futures wall x1 <= 0)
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
            ctx.fillStyle = 'rgba(148,163,184,0.11)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(148,163,184,0.52)';
            ctx.lineWidth = 1.25;
            ctx.stroke();

            // Wall 2: margin halfspace wall -0.8*x1 + 0.6*x2 = 0.50 (tangent to cone at P* = (-0.40, 0.30, 0.50))
            // Parameterized by uw in [-0.46, +0.46], t in [0, 0.72]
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

          // Draw the GOLD cone itself
          drawGoldCone3D(ctx, coneCx, coneCy, coneS, phi, {
            alpha: coneAlpha,
            tMax: 0.72,
            fillAlpha: coneFillA,
            highlightT: (act2HitRing > 0.01 || act3HorizSlice > 0.01) ? 0.50 : -1,
            highlightAlpha: Math.max(act2HitRing, act3HorizSlice),
            apexPulse: (p > 0.240 && p < 0.340) ? easeOutCubic(seg(p, 0.240, 0.285)) * act1Out : 0
          });
        }

        // =====================================================================
        // ACT 2 (p = 0.33..0.66, 7.9 s): 上镜图：把 t 往下压
        // =====================================================================
        var act2SliderA = easeOutCubic(seg(p, 0.376, 0.405)) * (1 - easeInOutCubic(seg(p, 0.654, 0.676)));
        if (act2SliderA > 0.005) {
          ctx.save();
          ctx.globalAlpha = act2SliderA;

          var xt1 = -0.40;
          var xt2 = 0.30;
          var pOrigin = project3D(0, 0, 0, coneCx, coneCy, coneS, phi);
          var pBase = project3D(xt1, xt2, 0, coneCx, coneCy, coneS, phi);
          var pConeSurf = project3D(xt1, xt2, 0.50, coneCx, coneCy, coneS, phi);
          var pRailTop = project3D(xt1, xt2, 0.76, coneCx, coneCy, coneS, phi);

          // EMERALD vector x_t on the base plane
          drawArrow(ctx, pOrigin.u, pOrigin.v, pBase.u, pBase.v, C.emerald, 2.0, 7);
          ctx.fillStyle = C.emeraldBright;
          ctx.beginPath();
          ctx.arc(pBase.u, pBase.v, 4.4, 0, Math.PI * 2);
          ctx.fill();

          // x_t base label placed cleanly to the left, away from x_2 axis
          drawTextHalo(ctx, 134, 358, 86, 16, 0.8);
          root.drawMath(ctx, '$x_t = (-0.40, 0.30)$', 214, 358, {
            size: 12.5, color: C.emeraldBright, align: 'right', baseline: 'middle'
          });

          // Vertical IVORY guide rail from x_t upward
          ctx.save();
          ctx.strokeStyle = 'rgba(248,250,252,0.45)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(pBase.u, pBase.v);
          ctx.lineTo(pRailTop.u, pRailTop.v);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // Small GOLD marker tick on the rail right at cone surface height t = 0.50
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(pConeSurf.u - 7, pConeSurf.v);
          ctx.lineTo(pConeSurf.u + 7, pConeSurf.v);
          ctx.stroke();

          // Compute slider height tVal across the 3 exact stops:
          //   Stop 1 (0.400..0.465): t = 0.70 (hold ~1.2 s)
          //   Move   (0.465..0.490): 0.70 -> 0.50
          //   Stop 2 (0.490..0.540): t = 0.50 (hold 1.2 s)
          //   Move   (0.540..0.556): 0.50 -> 0.45 (attempt to pierce)
          //   Stop 3 (0.556..0.598): t = 0.45 (REJECT style, hold ~1.0 s)
          //   Bounce (0.598..0.618): 0.45 -> 0.50 (elastic bounce back)
          //   Hold   (0.618..0.660): t = 0.50
          var tVal = 0.70;
          var isReject = false;
          var isPressing = false;
          var isContact = false;

          if (p < 0.465) {
            tVal = lerp(0.74, 0.70, easeOutCubic(seg(p, 0.390, 0.415)));
          } else if (p < 0.490) {
            tVal = lerp(0.70, 0.50, easeInOutCubic(seg(p, 0.465, 0.490)));
            isPressing = true;
          } else if (p < 0.540) {
            tVal = 0.50;
            isContact = true;
          } else if (p < 0.556) {
            tVal = lerp(0.50, 0.45, easeInOutCubic(seg(p, 0.540, 0.556)));
            isReject = (tVal < 0.492);
          } else if (p < 0.598) {
            tVal = 0.45;
            isReject = true;
          } else if (p < 0.618) {
            tVal = lerp(0.45, 0.50, easeOutBack(seg(p, 0.598, 0.618)));
            isContact = (tVal >= 0.495);
          } else {
            tVal = 0.50;
            isContact = true;
          }

          var pSlider = project3D(xt1, xt2, tVal, coneCx, coneCy, coneS, phi);

          // Highlight vertical segment above cone surface when feasible
          if (!isReject && tVal > 0.501) {
            ctx.strokeStyle = 'rgba(248,250,252,0.55)';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(pConeSurf.u, pConeSurf.v);
            ctx.lineTo(pSlider.u, pSlider.v);
            ctx.stroke();
          }

          // Crisp downward press-down arrow along the t rail (shows t being pushed from 0.70 onto cone)
          var pressArrowA = (isPressing ? 1.0 : (isContact && p >= 0.460 && p <= 0.545 ? 0.92 : 0));
          if (pressArrowA > 0.01) {
            var pHighRef = project3D(xt1, xt2, 0.70, coneCx, coneCy, coneS, phi);
            var arrX = pSlider.u - 16;
            var arrY0 = pHighRef.v;
            var arrY1 = pSlider.v - 13;
            if (arrY1 - arrY0 > 12) {
              ctx.save();
              ctx.globalAlpha *= pressArrowA;
              // Faint ghost ring at t = 0.70 showing starting height
              ctx.strokeStyle = 'rgba(248,250,252,0.38)';
              ctx.lineWidth = 1.2;
              ctx.setLineDash([2.5, 2.5]);
              ctx.beginPath();
              ctx.arc(pHighRef.u, pHighRef.v, 4.5, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);

              drawArrow(ctx, arrX, arrY0, arrX, arrY1, C.ivory, 1.85, 7);
              var midArrY = (arrY0 + arrY1) * 0.5;
              drawTextHalo(ctx, arrX - 38, midArrY, 34, 12, 0.78);
              root.drawMath(ctx, '$t$ 向下压紧', arrX - 8, midArrY, {
                size: 11, color: C.ivory, align: 'right', baseline: 'middle'
              });
              ctx.restore();
            }
          }

          // Draw slider bead (IVORY normally, GOLD-rimmed on contact, REJECT MUTED + thin x when 0.45)
          if (isReject) {
            ctx.save();
            ctx.strokeStyle = C.muted;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([3, 2]);
            ctx.beginPath();
            ctx.arc(pSlider.u, pSlider.v, 8.5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Thin MUTED x mark (REJECT style — never CRIMSON!)
            ctx.strokeStyle = C.muted;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(pSlider.u - 4.2, pSlider.v - 4.2);
            ctx.lineTo(pSlider.u + 4.2, pSlider.v + 4.2);
            ctx.moveTo(pSlider.u + 4.2, pSlider.v - 4.2);
            ctx.lineTo(pSlider.u - 4.2, pSlider.v + 4.2);
            ctx.stroke();
            ctx.restore();
          } else {
            ctx.fillStyle = isContact ? C.goldBright : C.ivory;
            ctx.beginPath();
            ctx.arc(pSlider.u, pSlider.v, 5.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = isContact ? C.gold : 'rgba(248,250,252,0.45)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(pSlider.u, pSlider.v, 9.2, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Left-of-rail compact height label
          var tDisp = isReject ? '0.45' : (Math.abs(tVal - 0.50) < 0.008 ? '0.50' : tVal.toFixed(2));
          var tCol = isReject ? C.muted : (isContact ? C.goldBright : C.ivory);
          drawTextHalo(ctx, pSlider.u - 44, pSlider.v, 36, 13, 0.78);
          root.drawMath(ctx, '$t = ' + tDisp + '$', pSlider.u - 16, pSlider.v, {
            size: 12.5, color: tCol, align: 'right', baseline: 'middle'
          });

          // Contact flash when slider locks onto t = 0.50
          if (pContactFlash > 0.005 && pContactFlash < 0.995 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, pConeSurf.u, pConeSurf.v, 34, pContactFlash, {
              color: C.gold, sparks: 10
            });
          }

          // Right-side clean non-overlapping readouts (one stop at a time, alpha = 0 for retired stops)
          var stop1A = easeOutCubic(seg(p, 0.405, 0.422)) * (1 - easeInOutCubic(seg(p, 0.462, 0.474)));
          var stop2A = easeOutCubic(seg(p, 0.486, 0.502)) * (1 - easeInOutCubic(seg(p, 0.538, 0.548)));
          var stop3A = easeOutCubic(seg(p, 0.554, 0.566)) * (1 - easeInOutCubic(seg(p, 0.598, 0.610)));
          var stop4A = easeOutCubic(seg(p, 0.612, 0.626)) * (1 - easeInOutCubic(seg(p, 0.654, 0.670)));

          if (stop1A > 0.005) {
            ctx.save();
            ctx.globalAlpha *= stop1A;
            drawTextHalo(ctx, 672, 194, 86, 38, 0.8);
            root.drawMath(ctx, '$t = 0.70 > 0.50$', 595, 174, {
              size: 13.5, color: C.ivory, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\rho t = 0.035$', 595, 198, {
              size: 14.5, color: C.ivory, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '可行，但目标偏贵', 595, 222, {
              size: 12, color: C.slate, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          if (stop2A > 0.005 || stop4A > 0.005) {
            ctx.save();
            ctx.globalAlpha *= Math.max(stop2A, stop4A);
            drawTextHalo(ctx, 675, 196, 88, 40, 0.8);
            root.drawMath(ctx, '$t = 0.50 = \\|x_t\\|_2$', 595, 174, {
              size: 13.5, color: C.goldBright, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '$\\rho t = 0.025 = \\rho\\|x_t\\|_2$', 595, 198, {
              size: 13.2, color: C.goldBright, align: 'left', baseline: 'middle'
            });
            root.drawMath(ctx, '紧贴锥面，最优高度', 595, 222, {
              size: 12, color: C.emeraldBright, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          if (stop3A > 0.005) {
            ctx.save();
            ctx.globalAlpha *= stop3A;
            drawTextHalo(ctx, 668, 190, 86, 30, 0.8);
            var mRej = root.drawMath(ctx, '$0.45 < 0.50$：不可行', 595, 190, {
              size: 13.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            // Subtle REJECT strikethrough across the infeasible height value
            ctx.strokeStyle = C.muted;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(595, 190);
            ctx.lineTo(595 + Math.min(34, mRej.width * 0.25), 190);
            ctx.stroke();
            ctx.restore();
          }

          ctx.restore();
        }

        // Act 2 closing epigraph formula (p = 0.618..0.665, retired cleanly before Act 3)
        var epiFormA = easeOutCubic(seg(p, 0.618, 0.634)) * (1 - easeInOutCubic(seg(p, 0.654, 0.665)));
        if (epiFormA > 0.005) {
          ctx.save();
          ctx.globalAlpha = epiFormA;
          drawTextHalo(ctx, 390, 44, 215, 22, 0.85);
          root.drawMath(ctx, '$\\min\\ \\rho t$ s.t. $\\|x\\|_2 \\le t$ $\\Rightarrow$ $t^* = \\|x^*\\|_2$', 390, 44, {
            size: 15.5, color: C.text, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.66..1.00, 8.2 s): 二阶锥与 SOCP
        // =====================================================================

        // 0.66..0.76 (persists softly until 0.94): Lorentz cone definition at top-left
        var defA = easeOutCubic(seg(p, 0.668, 0.692)) * (1 - easeInOutCubic(seg(p, 0.935, 0.958)));
        var defDim = lerp(1.0, 0.45, easeInOutCubic(seg(p, 0.846, 0.875)));
        if (defA > 0.005) {
          ctx.save();
          ctx.globalAlpha = defA * defDim;
          drawTextHalo(ctx, 175, 58, 152, 32, 0.8);
          root.drawMath(ctx, '$\\mathcal{Q}^3 = \\{(x_1, x_2, t) : \\sqrt{x_1^2 + x_2^2} \\le t\\}$', 40, 46, {
            size: 14.5, color: C.goldBright, align: 'left', baseline: 'middle'
          });
          root.drawMath(ctx, '二阶锥（Lorentz 锥）', 40, 72, {
            size: 12.5, color: C.text, align: 'left', baseline: 'middle'
          });
          ctx.restore();
        }

        // 0.76..0.80: Vertical cross-section x_2 = 0 -> GOLD V shape (= Scene 6 kink)
        var vSliceA = easeOutCubic(seg(p, 0.758, 0.774)) * (1 - easeInOutCubic(seg(p, 0.790, 0.800)));
        if (vSliceA > 0.005) {
          ctx.save();
          ctx.globalAlpha = vSliceA;

          var pVL0 = project3D(-0.72, 0, 0, coneCx, coneCy, coneS, phi);
          var pVR0 = project3D(0.72, 0, 0, coneCx, coneCy, coneS, phi);
          var pVRT = project3D(0.72, 0, 0.72, coneCx, coneCy, coneS, phi);
          var pVLT = project3D(-0.72, 0, 0.72, coneCx, coneCy, coneS, phi);
          var pApex = project3D(0, 0, 0, coneCx, coneCy, coneS, phi);

          // Vertical plane x_2 = 0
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
          ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Glowing V-shape t = |x_1|
          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 3.0;
          ctx.lineJoin = 'miter';
          ctx.beginPath();
          ctx.moveTo(pVLT.u, pVLT.v);
          ctx.lineTo(pApex.u, pApex.v);
          ctx.lineTo(pVRT.u, pVRT.v);
          ctx.stroke();

          // Right-side callout
          drawTextHalo(ctx, 662, 178, 84, 28, 0.82);
          root.drawMath(ctx, '竖切 $x_2 = 0$', 595, 166, {
            size: 13.5, color: C.goldBright, align: 'left', baseline: 'middle'
          });
          root.drawMath(ctx, '= §3.3.6 的尖点', 595, 190, {
            size: 12.5, color: C.text, align: 'left', baseline: 'middle'
          });

          ctx.restore();
        }

        // 0.80..0.85: Horizontal cross-section t = 0.50 -> GOLD disk + EMERALD x_t on rim
        if (act3HorizSlice > 0.005) {
          ctx.save();
          ctx.globalAlpha = act3HorizSlice;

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
          ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Drop line + EMERALD point x_t sitting right on the t = 0.50 circle rim
          var pXtBase = project3D(-0.40, 0.30, 0, coneCx, coneCy, coneS, phi);
          var pXtRim = project3D(-0.40, 0.30, 0.50, coneCx, coneCy, coneS, phi);

          ctx.strokeStyle = 'rgba(52,211,153,0.55)';
          ctx.lineWidth = 1.3;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(pXtBase.u, pXtBase.v);
          ctx.lineTo(pXtRim.u, pXtRim.v);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = C.emeraldBright;
          ctx.beginPath();
          ctx.arc(pXtRim.u, pXtRim.v, 5.2, 0, Math.PI * 2);
          ctx.fill();

          drawTextHalo(ctx, 668, 178, 86, 28, 0.82);
          root.drawMath(ctx, '横切 $t = 0.50$', 595, 166, {
            size: 13.5, color: C.goldBright, align: 'left', baseline: 'middle'
          });
          root.drawMath(ctx, '$x_t$ 落在圆周上', 595, 190, {
            size: 12.5, color: C.emeraldBright, align: 'left', baseline: 'middle'
          });

          ctx.restore();
        }

        // 0.845..0.960: Interior-Point Central Path (25 IVORY dots -> EMERALD optimal x*)
        var pathStageA = easeOutCubic(seg(p, 0.848, 0.870)) * scene3DOut;
        if (pathStageA > 0.005) {
          ctx.save();
          ctx.globalAlpha = pathStageA;

          var pathProg = seg(p, 0.858, 0.926);
          var visibleCount = Math.max(1, Math.min(25, Math.floor(pathProg * 25) + 1));

          // Subtle connecting polyline along central path
          ctx.strokeStyle = 'rgba(248,250,252,0.42)';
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

          // Draw 25 individual IVORY central path dots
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

          // Impact flash when iteration 25 reaches EMERALD optimal solution x*
          var pOptFlash = seg(p, 0.922, 0.956);
          var pOptScreen = project3D(-0.40, 0.30, 0.50, coneCx, coneCy, coneS, phi);
          if (pOptFlash > 0.005 && pOptFlash < 0.995 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, pOptScreen.u, pOptScreen.v, 30, pOptFlash, {
              color: C.emerald, sparks: 10
            });
          }

          // Clean labels for planar walls, cone wall, and iteration counter (zero overlap)
          var lblWallPt = project3D(-0.62, 0.02, 0.62, coneCx, coneCy, coneS, phi);
          drawTextHalo(ctx, lblWallPt.u - 36, lblWallPt.v, 36, 14, 0.78);
          root.drawMath(ctx, '平面墙', lblWallPt.u - 10, lblWallPt.v, {
            size: 12, color: C.slate, align: 'right', baseline: 'middle'
          });

          drawTextHalo(ctx, 648, 212, 86, 36, 0.82);
          root.drawMath(ctx, '圆锥墙 + 平面墙', 580, 196, {
            size: 12.5, color: C.goldBright, align: 'left', baseline: 'middle'
          });
          root.drawMath(ctx, '迭代 ' + visibleCount + ' 次 · 毫秒级', 580, 222, {
            size: 13.5, color: C.ivory, align: 'left', baseline: 'middle'
          });

          ctx.restore();
        }

        // Restore impact shake before final SOCP standard-form handoff banner
        if (shake) {
          shake.restore(ctx);
        }

        // =====================================================================
        // CLOSING HANDOFF TO SCENE 9 (p = 0.938..1.000)
        // Fade in at y = 400 -> smoothly rise to y = 150 (exact match for Scene 9)
        // =====================================================================
        var socpIn = easeOutCubic(seg(p, 0.938, 0.958));
        if (socpIn > 0.005) {
          var riseT = easeInOutCubic(seg(p, 0.962, 0.992));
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
