/**
 * Scene 66 (#w-sec33-07-kkt-disk-gate): 二维零点门控：次微分圆盘与 KKT 条件
 * Section 3.3.7 — 3-Act, 24.0s 3Blue1Brown Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * 本幕唯一使命：二维时，次微分是半径 0.05 的圆盘；KKT 条件就是"梯度 g 的尖端在圆盘内 ⇒ x* = 0，
 * 伸出圆盘 ⇒ 建仓"。用平静期和危机期两组数字演示，最后说明换手成本只让门槛加厚到约 0.0516。
 *
 * Act 1 (p = 0.00..0.30, 7.2s): 区间转成圆盘
 *   - Opens seamlessly from Scene 6 end frame: horizontal GOLD segment centered at (300, 230),
 *     length 240 px. Rotates a full turn to sweep the radius-0.05 subdifferential disk.
 *   - Top-right 3D cone inset z = rho ||x||_2 with a tilting support plane controlled by v:
 *     stays below cone for ||v||_2 <= 0.05, cuts into cone (REJECT dashed MUTED) for ||v||_2 > 0.05.
 *
 * Act 2 (p = 0.30..0.70, 9.6s): KKT：梯度能否被圆盘抵消
 *   - Calm regime: ORANGE g = (+0.0144, -0.0108), ||g||_2 = 0.018 < 0.05; GOLD v = -g cancels it
 *     (g + v = 0), EMERALD x* stays locked at origin in mini x-plane while BLUE quadratic solution
 *     drifts to (-0.288, +0.216).
 *   - Crisis regime: g grows collinearly to (+0.0576, -0.0432), ||g||_2 = 0.072 > 0.05; rim breach
 *     fires drawImpactFlash, GOLD v* clamps on disk boundary, ORANGE dashed residual drives EMERALD
 *     x* into Q-II along -g.
 *
 * Act 3 (p = 0.70..1.00, 7.2s): 换手成本：门槛只加厚一圈
 *   - Smooth 10x data-space zoom (2400 -> 24000 px/unit) onto rim point (0.04, -0.03): shows LIME
 *     L1 turnover box [-0.00115, 0.00115] x [-0.0012, 0.0012] and Minkowski-sum boundary thickening
 *     0.05 -> 0.0516 (+0.0016).
 *   - Pulls back to reveal Period-2 discounted circle (0.80 * 0.05 = 0.04), then tilts and lifts
 *     the GOLD disk into the 3D cone cross-section (apex (390, 330), s = 300, phi = 20°) for Scene 8.
 *
 * Registers: window.SCENE_STUDIO['w-sec33-07-kkt-disk-gate']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  // Visual Bible Section 1.2 lifetime color mapping
  var C = {
    bg: '#060910',
    gold: '#f7b731',
    goldBright: '#fde68a',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    lime: '#a3e635',
    limeBright: '#d9f99d',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#64748b',
    slate: '#94a3b8',
    axis: 'rgba(148,163,184,0.44)',
    grid: 'rgba(148,163,184,0.075)'
  };

  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.12,
      text: '从一维来到二维，原点处那段支撑区间旋转一周就扫成了一块圆盘，这就是 $\\rho\\|x\\|_2$ 在原点的次微分，半径正好是 $0.05$。'
    },
    {
      p0: 0.12, p1: 0.30,
      text: '只要支撑平面的倾斜向量落在圆盘里，就能稳稳托在三维圆锥尖下方；你会发现，它和前面最坏扰动 $\\delta$ 的可行圆盘完全重合。'
    },
    {
      p0: 0.30, p1: 0.38,
      text: '按照凸优化的 KKT 最优性条件，在最优点处，风险梯度必须能被约束和尖点提供的支撑向量恰好抵消。'
    },
    {
      p0: 0.38, p1: 0.50,
      text: '平静市场里，梯度长度 $\\|g\\|_2 = 0.018$ 还不到 $0.05$，圆盘里总能找到反向向量把它完全抵消，于是最优仓位精确锁死在零。'
    },
    {
      p0: 0.50, p1: 0.64,
      text: '一到危机期，梯度冲到 $\\|g\\|_2 = 0.072$ 刺穿了 $0.05$ 边界，圆盘再也按不住了，残余梯度立刻推着最优仓位沿 $-g$ 方向同时空期货、买认沽。'
    },
    {
      p0: 0.64, p1: 0.70,
      text: '注意这两组梯度方向完全一致，差别只在长度——圆盘半径本质上就是过滤日常噪声的信号门槛。'
    },
    {
      p0: 0.70, p1: 0.86,
      text: '把镜头放大十倍看边界：再算上 $L_1$ 换手成本，锁零区域也只是向外微微加厚了约 $0.0016$，总门槛从 $0.05$ 变成约 $0.0516$。'
    },
    {
      p0: 0.86, p1: 1.01,
      text: '至于第 $2$ 期影子仓位，乘上 $0.80$ 折扣后门控半径则是 $0.04$。接下来我们把这块圆盘抬升起来，进入三维二阶锥的几何世界。'
    }
  ];

  // ---------------------------------------------------------------------------
  // Math & Easing Utilities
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
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
  }

  // Borderless radial dark halo behind floating text (Visual Bible 1.1: feather >= 16px)
  function drawDarkHalo(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(1, rx));
    var g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    g.addColorStop(0, 'rgba(6,9,16,' + (0.76 * (alpha !== undefined ? alpha : 1)).toFixed(3) + ')');
    g.addColorStop(0.65, 'rgba(6,9,16,' + (0.42 * (alpha !== undefined ? alpha : 1)).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth, headLen, dash) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 9, len * 0.48);
    var hw = hl * 0.46;
    var sx = x2 - ux * (hl * 0.72);
    var sy = y2 - uy * (hl * 0.72);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 2.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dash && dash.length) setDashSafe(ctx, dash);

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    setDashSafe(ctx, []);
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
    var rad = Math.max(2, r * 3.2);
    var g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, color);
    g.addColorStop(0.45, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha !== undefined ? haloAlpha : 0.40);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3D oblique projection (Visual Bible Section 1.3)
  function proj3D(cx, cy, s, phi, x1, x2, t) {
    var cp = Math.cos(phi);
    var sp = Math.sin(phi);
    var rx = x1 * cp - x2 * sp;
    var ry = x1 * sp + x2 * cp;
    return {
      u: cx + s * rx,
      v: cy - s * (0.92 * t - 0.30 * ry),
      depth: ry
    };
  }

  // Draw 3D GOLD cone with 24 generators + 6 latitude rings (Visual Bible Section 1.3)
  function drawGoldCone3D(ctx, cx, cy, s, phi, tMax, alpha, highlightT) {
    if (alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    // Subtle cone body silhouette fill
    var rimCenter = proj3D(cx, cy, s, phi, 0, 0, tMax);
    var rimRx = s * tMax;
    var rimRy = s * tMax * 0.30;
    ctx.fillStyle = 'rgba(247,183,49,0.07)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(rimCenter.u - rimRx, rimCenter.v);
    ctx.ellipse(rimCenter.u, rimCenter.v, rimRx, rimRy, 0, Math.PI, 0, false);
    ctx.lineTo(cx, cy);
    ctx.closePath();
    ctx.fill();

    // 24 generators
    var nGen = 24;
    for (var i = 0; i < nGen; i++) {
      var ang = (i / nGen) * Math.PI * 2;
      var gx = tMax * Math.cos(ang);
      var gy = tMax * Math.sin(ang);
      var topPt = proj3D(cx, cy, s, phi, gx, gy, tMax);
      var isFront = topPt.depth >= 0;
      ctx.strokeStyle = isFront ? 'rgba(247,183,49,0.44)' : 'rgba(247,183,49,0.18)';
      ctx.lineWidth = isFront ? 1.05 : 0.75;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(topPt.u, topPt.v);
      ctx.stroke();
    }

    // 6 latitude rings
    var nRings = 6;
    for (var k = 1; k <= nRings; k++) {
      var tk = (k / nRings) * tMax;
      var rc = proj3D(cx, cy, s, phi, 0, 0, tk);
      var rrx = s * tk;
      var rry = s * tk * 0.30;
      ctx.strokeStyle = k === nRings ? 'rgba(247,183,49,0.72)' : 'rgba(247,183,49,0.32)';
      ctx.lineWidth = k === nRings ? 1.4 : 0.9;
      ctx.beginPath();
      ctx.ellipse(rc.u, rc.v, rrx, rry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Highlighted cross-section ring (for Scene 7 -> Scene 8 handoff)
    if (typeof highlightT === 'number' && highlightT > 0 && highlightT <= tMax + 0.001) {
      var hc = proj3D(cx, cy, s, phi, 0, 0, highlightT);
      var hrx = s * highlightT;
      var hry = s * highlightT * 0.30;
      ctx.fillStyle = 'rgba(247,183,49,0.16)';
      ctx.strokeStyle = C.goldBright;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(hc.u, hc.v, hrx, hry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Apex marker
    drawGlowDot(ctx, cx, cy, 2.8, C.goldBright, 0.55);
    ctx.restore();
  }

  // Draw the Act 1 3D cone inset + supporting plane controlled by normalized slope (vx, vy)
  // where unit circle ||vNorm|| <= 1 means valid subgradient, ||vNorm|| > 1 cuts into cone.
  function drawConeSupportInset(ctx, cx, cy, s, phi, vxNorm, vyNorm, alpha) {
    if (alpha <= 0.005) return;
    var mag = Math.sqrt(vxNorm * vxNorm + vyNorm * vyNorm);
    var isRejected = mag > 1.005;

    ctx.save();
    ctx.globalAlpha *= alpha;

    // Draw supporting plane z = vxNorm * x1 + vyNorm * x2 over square [-0.72, 0.72]^2
    var half = 0.72;
    var corners = [
      [-half, -half],
      [half, -half],
      [half, half],
      [-half, half]
    ];
    var pPts = [];
    for (var i = 0; i < 4; i++) {
      var x1 = corners[i][0];
      var x2 = corners[i][1];
      var z = vxNorm * x1 + vyNorm * x2;
      pPts.push(proj3D(cx, cy, s, phi, x1, x2, z));
    }

    // Plane surface
    ctx.fillStyle = isRejected ? 'rgba(100,116,139,0.20)' : 'rgba(247,183,49,0.18)';
    ctx.strokeStyle = isRejected ? 'rgba(100,116,139,0.75)' : 'rgba(253,230,138,0.68)';
    ctx.lineWidth = 1.25;
    if (isRejected) setDashSafe(ctx, [4, 3]);
    ctx.beginPath();
    ctx.moveTo(pPts[0].u, pPts[0].v);
    for (i = 1; i < 4; i++) ctx.lineTo(pPts[i].u, pPts[i].v);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    setDashSafe(ctx, []);

    // Subtle plane diagonal gridlines through apex
    ctx.strokeStyle = isRejected ? 'rgba(100,116,139,0.36)' : 'rgba(247,183,49,0.28)';
    ctx.lineWidth = 0.8;
    var mA = proj3D(cx, cy, s, phi, -half, 0, -vxNorm * half);
    var mB = proj3D(cx, cy, s, phi, half, 0, vxNorm * half);
    var mC = proj3D(cx, cy, s, phi, 0, -half, -vyNorm * half);
    var mD = proj3D(cx, cy, s, phi, 0, half, vyNorm * half);
    ctx.beginPath();
    ctx.moveTo(mA.u, mA.v);
    ctx.lineTo(mB.u, mB.v);
    ctx.moveTo(mC.u, mC.v);
    ctx.lineTo(mD.u, mD.v);
    ctx.stroke();

    // Draw the 3D GOLD cone on top
    drawGoldCone3D(ctx, cx, cy, s, phi, 0.96, 1.0, null);

    // If rejected (||v|| > rho), draw the exact intersection rays & cut wedge in REJECT style (MUTED dashed)
    if (isRejected) {
      var ang0 = Math.atan2(vyNorm, vxNorm);
      var deltaAng = Math.acos(clamp01(1 / mag));
      var rCut = 0.86;
      var a1 = ang0 - deltaAng;
      var a2 = ang0 + deltaAng;
      var pCut1 = proj3D(cx, cy, s, phi, rCut * Math.cos(a1), rCut * Math.sin(a1), rCut);
      var pCut2 = proj3D(cx, cy, s, phi, rCut * Math.cos(a2), rCut * Math.sin(a2), rCut);

      ctx.save();
      ctx.strokeStyle = C.muted;
      ctx.lineWidth = 2.0;
      setDashSafe(ctx, [4, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(pCut1.u, pCut1.v);
      ctx.moveTo(cx, cy);
      ctx.lineTo(pCut2.u, pCut2.v);
      ctx.stroke();

      // Highlight the cut wedge arc on the cone surface
      ctx.beginPath();
      var steps = 14;
      for (var stIdx = 0; stIdx <= steps; stIdx++) {
        var aa = lerp(a1, a2, stIdx / steps);
        var pt = proj3D(cx, cy, s, phi, rCut * Math.cos(aa), rCut * Math.sin(aa), rCut);
        if (stIdx === 0) ctx.moveTo(pt.u, pt.v);
        else ctx.lineTo(pt.u, pt.v);
      }
      ctx.stroke();
      setDashSafe(ctx, []);
      ctx.restore();
    }

    ctx.restore();
  }

  // Draw the Minkowski sum boundary B_2(0, rho) + [-c1, c1] x [-c2, c2] in data coords
  function traceMinkowskiBoundary(ctx, toScreen, rho, c1, c2) {
    var segsPerQuad = 24;
    ctx.beginPath();
    var started = false;
    var quads = [
      { sx: 1, sy: 1, a0: 0, a1: Math.PI * 0.5 },
      { sx: -1, sy: 1, a0: Math.PI * 0.5, a1: Math.PI },
      { sx: -1, sy: -1, a0: Math.PI, a1: Math.PI * 1.5 },
      { sx: 1, sy: -1, a0: Math.PI * 1.5, a1: Math.PI * 2 }
    ];
    for (var q = 0; q < 4; q++) {
      var qd = quads[q];
      for (var k = 0; k <= segsPerQuad; k++) {
        var ang = lerp(qd.a0, qd.a1, k / segsPerQuad);
        var gx = qd.sx * c1 + rho * Math.cos(ang);
        var gy = qd.sy * c2 + rho * Math.sin(ang);
        var pt = toScreen(gx, gy);
        if (!started) {
          ctx.moveTo(pt.x, pt.y);
          started = true;
        } else {
          ctx.lineTo(pt.x, pt.y);
        }
      }
    }
    ctx.closePath();
  }

  // ---------------------------------------------------------------------------
  // Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec33-07-kkt-disk-gate'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var drawMath = root.drawMath;

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        // Full-bleed dark background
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

        // Uniform 780x440 fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial deep-space atmosphere
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Crisis rim-crossing: g grows 0.018 -> 0.072 across p = 0.465..0.502
        // Crosses rho = 0.05 at p = 0.486 so by p = 0.500 g clearly pierces outside rim
        var pCrisisGrow = easeInOutCubic(seg(p, 0.465, 0.502));
        var gMagNow = lerp(0.018, 0.072, pCrisisGrow);
        var pFlash = seg(p, 0.486, 0.548);
        var shakeImpulse = (p >= 0.486 && p <= 0.518)
          ? Math.sin(seg(p, 0.486, 0.518) * Math.PI) * 0.9
          : 0;
        var shakeHandle = null;
        if (shakeImpulse > 0.01 && typeof root.applyImpactShake === 'function') {
          shakeHandle = root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 1.8, freq: 44 });
        }

        // -------------------------------------------------------------------
        // Data-Space Camera Interpolation for Main g-Plane (zoom = 1.0 on canvas)
        // Base: origin (300, 230), scale 2400 px/unit (0.05 = 120 px)
        // Act 3 zoom-in: scale 2400 -> 24000, focus point (0.04, -0.03) moves
        // smoothly from (396, 302) -> (320, 230), holding crisp through p = 0.858.
        // -------------------------------------------------------------------
        var zoomIn = easeInOutCubic(seg(p, 0.700, 0.740));
        var zoomOut = easeInOutCubic(seg(p, 0.862, 0.888));
        var zoomU = zoomIn * (1 - zoomOut);

        var scale = 2400 * Math.pow(10, zoomU);
        var focusScreenX = lerp(396, 320, zoomU);
        var focusScreenY = lerp(302, 230, zoomU);
        var originX = focusScreenX - 0.04 * scale;
        var originY = focusScreenY - 0.03 * scale;

        function toScreen(gx, gy) {
          return {
            x: originX + gx * scale,
            y: originY - gy * scale
          };
        }

        // Act 3 closing 3D lift factor (p = 0.926..0.992)
        var pLift = easeInOutCubic(seg(p, 0.926, 0.992));
        var planeAlpha = 1 - easeInOutCubic(seg(p, 0.920, 0.948));

        // -------------------------------------------------------------------
        // Persistent g-Plane Coordinate Axes & Quadrant II Hint
        // -------------------------------------------------------------------
        if (planeAlpha > 0.005) {
          ctx.save();
          ctx.globalAlpha = planeAlpha;

          // Subtle Quadrant II (hedging direction -g) tint when unzoomed
          if (zoomU < 0.85) {
            var q2A = (1 - zoomU) * (p > 0.05 ? 1 : seg(p, 0.01, 0.05));
            ctx.fillStyle = 'rgba(52,211,153,' + (0.032 * q2A).toFixed(4) + ')';
            ctx.fillRect(42, 54, Math.max(0, originX - 42), Math.max(0, originY - 54));
          }

          // Coordinate axes clipped neatly to plot area
          var axLeft = lerp(42, 24, zoomU);
          var axRight = lerp(530, 756, zoomU);
          var axTop = lerp(54, 24, zoomU);
          var axBot = lerp(406, 416, zoomU);

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          if (originY >= axTop && originY <= axBot) {
            ctx.beginPath();
            ctx.moveTo(axLeft, originY);
            ctx.lineTo(axRight, originY);
            ctx.stroke();
          }
          if (originX >= axLeft && originX <= axRight) {
            ctx.beginPath();
            ctx.moveTo(originX, axTop);
            ctx.lineTo(originX, axBot);
            ctx.stroke();
          }

          // Axis labels & 0.05 ticks cleanly offset outside the golden rim when unzoomed
          var unzoomLabelA = (1 - easeOutCubic(seg(p, 0.695, 0.715))) *
            (p < 0.72 ? 1 : easeOutCubic(seg(p, 0.882, 0.896)));
          if (unzoomLabelA > 0.02 && p >= 0.025) {
            var introA = easeOutCubic(seg(p, 0.025, 0.060));
            ctx.save();
            ctx.globalAlpha = planeAlpha * unzoomLabelA * introA;
            drawMath(ctx, '$g_{\\text{fut}}$', 526, 248, { size: 12, color: C.muted, align: 'right', baseline: 'middle' });
            drawMath(ctx, '$g_{\\text{put}}$', 310, 62, { size: 12, color: C.muted, align: 'left', baseline: 'middle' });
            drawMath(ctx, '$0.05$', 430, 246, { size: 11, color: C.muted, align: 'left', baseline: 'middle' });
            drawMath(ctx, '$-0.05$', 170, 246, { size: 11, color: C.muted, align: 'right', baseline: 'middle' });
            drawMath(ctx, '$+0.05$', 310, 98, { size: 11, color: C.muted, align: 'left', baseline: 'middle' });
            drawMath(ctx, '$-0.05$', 310, 362, { size: 11, color: C.muted, align: 'left', baseline: 'middle' });
            ctx.restore();
          }

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // Persistent GOLD Subdifferential Disk (r = 0.05) + Act 1 Sweep + Act 3 Lift
        // -------------------------------------------------------------------
        var rPx = 0.05 * scale;

        if (p < 0.098) {
          // Act 1 opening: seamless handoff from Scene 6 horizontal GOLD segment
          // Center (300, 230), length 240 px, rotates 360° (0 -> 2*pi) sweeping disk
          var rotP = easeInOutCubic(seg(p, 0.014, 0.094));
          var sweepAngle = rotP * Math.PI * 2;
          var fillAngle = Math.min(Math.PI, sweepAngle);

          if (fillAngle > 0.01) {
            ctx.save();
            ctx.fillStyle = 'rgba(247,183,49,0.11)';
            // Both halves of the diameter sweep simultaneously into a full disk
            ctx.beginPath();
            ctx.moveTo(originX, originY);
            ctx.arc(originX, originY, rPx, 0, fillAngle, false);
            ctx.closePath();
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(originX, originY);
            ctx.arc(originX, originY, rPx, Math.PI, Math.PI + fillAngle, false);
            ctx.closePath();
            ctx.fill();

            // Outer rim traces out smoothly
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(originX, originY, rPx, 0, fillAngle, false);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(originX, originY, rPx, Math.PI, Math.PI + fillAngle, false);
            ctx.stroke();
            ctx.restore();
          }

          // Rotating diameter segment (fades softly as sweep completes)
          var segAlpha = 1 - easeInOutCubic(seg(p, 0.082, 0.098));
          if (segAlpha > 0.01) {
            var ca = Math.cos(sweepAngle);
            var sa = Math.sin(sweepAngle);
            var ex1 = originX - rPx * ca;
            var ey1 = originY - rPx * sa;
            var ex2 = originX + rPx * ca;
            var ey2 = originY + rPx * sa;

            ctx.save();
            ctx.globalAlpha = segAlpha;
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 3.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ex1, ey1);
            ctx.lineTo(ex2, ey2);
            ctx.stroke();
            drawGlowDot(ctx, ex1, ey1, 4.2, C.goldBright, 0.55);
            drawGlowDot(ctx, ex2, ey2, 4.2, C.goldBright, 0.55);
            drawGlowDot(ctx, originX, originY, 3.2, C.gold, 0.40);
            ctx.restore();
          }
        } else if (p < 0.926) {
          // Completed GOLD disk (in 2D or zoomed-in coordinates)
          ctx.save();
          ctx.fillStyle = 'rgba(247,183,49,0.105)';
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = lerp(2.2, 2.8, zoomU);
          ctx.beginPath();
          ctx.arc(originX, originY, rPx, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Origin dot
          if (originX > 0 && originX < WORLD_W && originY > 0 && originY < WORLD_H) {
            ctx.fillStyle = C.goldBright;
            ctx.beginPath();
            ctx.arc(originX, originY, 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else {
          // Act 3 Closing Handoff (p = 0.922..1.00):
          // GOLD disk tilts into 3D perspective ellipse and lifts to become the t = 0.50
          // horizontal cross-section of Scene 8's 3D cone (apex (390, 330), s = 300, phi = 20°)
          var conePhi = 20 * Math.PI / 180;
          var coneApexX = 390;
          var coneApexY = 330;
          var coneS = 300;
          var targetT = 0.50;
          var targetCenter = proj3D(coneApexX, coneApexY, coneS, conePhi, 0, 0, targetT); // (390, 192)
          var targetRx = coneS * targetT; // 150
          var targetRy = coneS * targetT * 0.30; // 45

          var ellCx = lerp(300, targetCenter.u, pLift);
          var ellCy = lerp(230, targetCenter.v, pLift);
          var ellRx = lerp(120, targetRx, pLift);
          var ellRy = lerp(120, targetRy, pLift);

          // Cone materializes underneath and slightly above the lifted cross-section
          var coneGrowA = easeOutCubic(seg(p, 0.936, 0.988));
          if (coneGrowA > 0.005) {
            drawGoldCone3D(ctx, coneApexX, coneApexY, coneS, conePhi, 0.65, coneGrowA, null);
          }

          // The persistent GOLD disk tilting & lifting smoothly into the highlighted cross-section
          ctx.save();
          ctx.fillStyle = 'rgba(247,183,49,' + lerp(0.11, 0.17, pLift).toFixed(3) + ')';
          ctx.strokeStyle = pLift > 0.5 ? C.goldBright : C.gold;
          ctx.lineWidth = lerp(2.2, 2.5, pLift);
          ctx.beginPath();
          ctx.ellipse(ellCx, ellCy, ellRx, ellRy, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // ===================================================================
        // ACT 1 (p = 0.00..0.30): Disk Identity & 3D Cone Supporting Plane
        // ===================================================================
        var act1FadeOut = 1 - easeInOutCubic(seg(p, 0.272, 0.294));
        if (p < 0.296 && act1FadeOut > 0.01) {
          // Formula annotation
          var pForm1 = easeOutCubic(seg(p, 0.068, 0.105)) * act1FadeOut;
          if (pForm1 > 0.01) {
            ctx.save();
            ctx.globalAlpha = pForm1;
            drawDarkHalo(ctx, 575, 214, 150, 22, pForm1);
            drawMath(ctx, '$\\partial(\\rho\\|\\cdot\\|_2)(0) = \\{v : \\|v\\|_2 \\le 0.05\\}$', 440, 214, {
              size: 14.5, color: C.goldBright, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // Continuity note referencing §3.3.3 delta disk
          var pNote1 = easeOutCubic(seg(p, 0.145, 0.178)) * act1FadeOut;
          if (pNote1 > 0.01) {
            ctx.save();
            ctx.globalAlpha = pNote1;
            drawDarkHalo(ctx, 565, 290, 140, 18, pNote1);
            drawMath(ctx, '与 §3.3.3 的 $\\delta$ 圆盘是同一个圆盘', 440, 290, {
              size: 12.2, color: C.text, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // Top-right 3D Cone Inset (560..750, 30..170) & synchronized v vector on main disk
          var pInset1 = easeOutCubic(seg(p, 0.102, 0.132)) * act1FadeOut;
          if (pInset1 > 0.01) {
            // Compute animated normalized vector vNorm = v / rho
            // 0.102..0.185: inside disk (||vNorm|| = 0.68)
            // 0.185..0.212: moves outside disk (||vNorm|| -> 1.36)
            // 0.212..0.252: holds outside (plane cuts cone in REJECT style)
            // 0.252..0.275: returns smoothly inside disk
            var vMagNorm, vAng;
            if (p < 0.185) {
              var uIn = seg(p, 0.102, 0.185);
              vMagNorm = 0.66;
              vAng = lerp(-0.55, 0.55, easeInOutCubic(uIn));
            } else if (p < 0.212) {
              var uOut = easeInOutCubic(seg(p, 0.185, 0.212));
              vMagNorm = lerp(0.66, 1.36, uOut);
              vAng = lerp(0.55, 0.62, uOut);
            } else if (p < 0.252) {
              vMagNorm = 1.36;
              vAng = 0.62 + 0.08 * Math.sin(seg(p, 0.212, 0.252) * Math.PI);
            } else {
              var uBack = easeInOutCubic(seg(p, 0.252, 0.275));
              vMagNorm = lerp(1.36, 0.62, uBack);
              vAng = lerp(0.62, 0.35, uBack);
            }

            var vxNorm = vMagNorm * Math.cos(vAng);
            var vyNorm = vMagNorm * Math.sin(vAng);
            var vRejected = vMagNorm > 1.005;

            // Draw v arrow on main 2D disk
            var vTip = toScreen(vxNorm * 0.05, vyNorm * 0.05);
            ctx.save();
            ctx.globalAlpha = pInset1;
            drawArrow(
              ctx, originX, originY, vTip.x, vTip.y,
              vRejected ? C.muted : C.goldBright,
              2.2, 8,
              vRejected ? [4, 3] : null
            );
            drawGlowDot(ctx, vTip.x, vTip.y, 4.0, vRejected ? C.muted : C.goldBright, 0.5);
            drawMath(ctx, '$v$', vTip.x + 12, vTip.y - 8, {
              size: 13, color: vRejected ? C.slate : C.goldBright, align: 'left', baseline: 'middle'
            });
            ctx.restore();

            // 3D Cone + Support Plane inset in top-right (apex (655, 132), s = 64)
            var insetPhi = (24 + 18 * seg(p, 0.102, 0.285)) * Math.PI / 180;
            drawConeSupportInset(ctx, 655, 132, 64, insetPhi, vxNorm, vyNorm, pInset1);

            ctx.save();
            ctx.globalAlpha = pInset1;
            drawMath(ctx, '$z = \\rho\\|x\\|_2$', 655, 34, {
              size: 12, color: C.goldBright, align: 'center', baseline: 'middle'
            });
            var statusExpr = vRejected
              ? '$\\|v\\|_2 > 0.05$：切入锥面（否决）'
              : '$\\|v\\|_2 \\le 0.05$：托在锥面下方';
            drawMath(ctx, statusExpr, 655, 178, {
              size: 11.2, color: vRejected ? C.slate : C.goldBright, align: 'center', baseline: 'middle'
            });
            ctx.restore();
          }
        }

        // ===================================================================
        // ACT 2 (p = 0.30..0.70): KKT Gate — Calm vs Crisis + Mini x-Plane
        // ===================================================================
        var act2In = easeOutCubic(seg(p, 0.300, 0.324));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.688, 0.704));
        var act2A = act2In * act2Out;

        if (p >= 0.298 && p <= 0.706 && act2A > 0.008) {
          ctx.save();
          ctx.globalAlpha = act2A;

          // KKT one-line definition at top-left (40, 36)
          drawDarkHalo(ctx, 188, 36, 170, 18, act2A);
          drawMath(ctx, 'KKT 条件：最优点处，梯度 + 支撑向量 = 0', 40, 36, {
            size: 13, color: C.text, align: 'left', baseline: 'middle'
          });

          // Mini x-plane in bottom-right (600..750, 270..410), scale 400 px/unit (0.1 = 40 px)
          var mx0 = 724;
          var my0 = 384;
          var mScale = 400;
          var pMini = easeOutCubic(seg(p, 0.345, 0.378));

          if (pMini > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * pMini;

            // Quadrant II feasible shading
            ctx.fillStyle = 'rgba(52,211,153,0.055)';
            ctx.fillRect(592, 274, mx0 - 592, my0 - 274);

            // Mini axes (no box!)
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(592, my0);
            ctx.lineTo(746, my0);
            ctx.moveTo(mx0, 274);
            ctx.lineTo(mx0, 402);
            ctx.stroke();

            drawMath(ctx, '最优持仓 $x^*$', 668, 256, {
              size: 12, color: C.emeraldBright, align: 'center', baseline: 'middle'
            });
            drawMath(ctx, '$x_{\\text{fut}}$', 592, 398, {
              size: 10.5, color: C.muted, align: 'left', baseline: 'middle'
            });
            drawMath(ctx, '$x_{\\text{put}}$', 732, 278, {
              size: 10.5, color: C.muted, align: 'left', baseline: 'middle'
            });

            // BLUE hollow shadow dot for smooth quadratic penalty (-0.288, +0.216) in calm period
            var pBlueA = easeOutCubic(seg(p, 0.395, 0.422)) * (1 - easeInOutCubic(seg(p, 0.464, 0.482)));
            if (pBlueA > 0.01) {
              var bx = mx0 + (-0.288) * mScale; // 608.8
              var by = my0 - (+0.216) * mScale; // 297.6
              ctx.save();
              ctx.globalAlpha = act2A * pMini * pBlueA;
              setDashSafe(ctx, [3, 3]);
              ctx.strokeStyle = 'rgba(96,165,250,0.45)';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(mx0, my0);
              ctx.lineTo(bx, by);
              ctx.stroke();
              setDashSafe(ctx, []);

              ctx.strokeStyle = C.blueBright;
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
              ctx.stroke();
              drawMath(ctx, '平方惩罚的解', bx + 4, by - 14, {
                size: 10.5, color: C.blueBright, align: 'left', baseline: 'middle'
              });
              ctx.restore();
            }

            // EMERALD optimal position dot x*
            // Locked at (0, 0) whenever ||g||_2 <= 0.05; moves along -g = (-0.8, +0.6) once ||g||_2 > 0.05
            var excessFrac = clamp01((gMagNow - 0.05) / (0.072 - 0.05));
            var xFutOpt = -0.22 * excessFrac;
            var xPutOpt = 0.165 * excessFrac;
            var ex = mx0 + xFutOpt * mScale;
            var ey = my0 - xPutOpt * mScale;

            if (excessFrac > 0.02) {
              drawArrow(ctx, mx0, my0, ex, ey, C.emerald, 2.0, 7, null);
              drawGlowDot(ctx, ex, ey, 4.8, C.emeraldBright, 0.55);
              drawMath(ctx, '$x^* \\neq 0$', ex + 10, ey + 14, {
                size: 11, color: C.emeraldBright, align: 'left', baseline: 'middle'
              });
            } else {
              drawGlowDot(ctx, mx0, my0, 4.8, C.emeraldBright, 0.55);
              drawMath(ctx, '$x^* = 0$', mx0 - 10, my0 - 14, {
                size: 11, color: C.emeraldBright, align: 'right', baseline: 'middle'
              });
            }

            ctx.restore();
          }

          // Gradient g & Support Vector v on Main Disk (p = 0.35..0.70)
          var pVecIn = easeOutCubic(seg(p, 0.350, 0.382));
          var curMag = (p < 0.465) ? (0.018 * pVecIn) : gMagNow;
          if (pVecIn > 0.01) {
            // Direction u = (+0.8, -0.6)
            var ux = 0.8;
            var uy = -0.6;
            var curGx = curMag * ux;
            var curGy = curMag * uy;
            var gTip = toScreen(curGx, curGy);

            // Clamped support vector v = -min(||g||, rho) * u
            var vAppear = easeOutCubic(seg(p, 0.372, 0.404));
            var vMag = Math.min(curMag, 0.05) * vAppear;
            var vTip = toScreen(-vMag * ux, -vMag * uy);

            // Draw GOLD support vector v (clamped at disk rim during crisis)
            if (vMag > 0.001) {
              drawArrow(ctx, originX, originY, vTip.x, vTip.y, C.goldBright, 2.5, 9, null);
              if (curMag > 0.05) {
                // Rim clamp ring at (-0.04, +0.03) -> (204, 158)
                ctx.save();
                ctx.strokeStyle = C.goldBright;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.arc(vTip.x, vTip.y, 7.5, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
                drawMath(ctx, '$v^*$', vTip.x - 12, vTip.y - 8, {
                  size: 13, color: C.goldBright, align: 'right', baseline: 'middle'
                });
              } else {
                drawMath(ctx, '$v = -g$', vTip.x - 10, vTip.y - 10, {
                  size: 12.5, color: C.goldBright, align: 'right', baseline: 'middle'
                });
              }
            }

            // Draw ORANGE gradient g
            if (curMag <= 0.0501) {
              drawArrow(ctx, originX, originY, gTip.x, gTip.y, C.orange, 2.6, 9, null);
              drawMath(ctx, '$g$', gTip.x + 10, gTip.y + 8, {
                size: 13, color: C.orangeBright, align: 'left', baseline: 'middle'
              });
            } else {
              // Inside-disk balanced portion (solid) + outside-disk unbalanced residual (dashed)
              var rimPt = toScreen(0.05 * ux, 0.05 * uy); // (396, 302)
              ctx.save();
              ctx.strokeStyle = C.orange;
              ctx.lineWidth = 2.6;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(originX, originY);
              ctx.lineTo(rimPt.x, rimPt.y);
              ctx.stroke();
              ctx.restore();

              // Residual unbalanced arrow beyond disk rim
              drawArrow(ctx, rimPt.x, rimPt.y, gTip.x, gTip.y, C.orangeBright, 2.6, 9, [5, 3]);
              drawGlowDot(ctx, rimPt.x, rimPt.y, 3.6, C.orangeBright, 0.55);

              // Faint marker for calm g = 0.018 on the same collinear ray
              var calmPt = toScreen(0.018 * ux, 0.018 * uy);
              ctx.save();
              ctx.fillStyle = C.orange;
              ctx.globalAlpha = act2A * 0.72;
              ctx.beginPath();
              ctx.arc(calmPt.x, calmPt.y, 3.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();

              drawMath(ctx, '$g$（残差 $0.022$）', gTip.x + 10, gTip.y + 6, {
                size: 12, color: C.orangeBright, align: 'left', baseline: 'middle'
              });
            }

            // Impact flash at exact rim crossing (396, 302)
            if (pFlash > 0.005 && pFlash < 0.995 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, 396, 302, 42, pFlash, {
                color: C.orange, sparks: 10
              });
            }

            // Calm equilibrium badge: circle-plus = 0 & g + v = 0 (strictly gated on curMag <= 0.048)
            var pEqCalm = easeOutCubic(seg(p, 0.402, 0.428)) * (1 - easeInOutCubic(seg(p, 0.462, 0.478)));
            if (pEqCalm > 0.01 && curMag <= 0.048) {
              ctx.save();
              ctx.globalAlpha = act2A * pEqCalm;
              drawDarkHalo(ctx, 186, 86, 80, 18, pEqCalm);
              // Geometric circle-plus emblem at (136, 86)
              ctx.strokeStyle = C.goldBright;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.arc(136, 86, 6.5, 0, Math.PI * 2);
              ctx.moveTo(132, 86);
              ctx.lineTo(140, 86);
              ctx.moveTo(136, 82);
              ctx.lineTo(136, 90);
              ctx.stroke();
              drawMath(ctx, '$g + v = 0$', 150, 86, {
                size: 13.5, color: C.goldBright, align: 'left', baseline: 'middle'
              });
              ctx.restore();
            }
          }

          // Upper-right Calm Readout: strictly gated on curMag < 0.048 (ZERO visual-text contradiction)
          var pCalmRead = (curMag < 0.048)
            ? easeOutCubic(seg(p, 0.365, 0.392)) * (1 - easeInOutCubic(seg(p, 0.464, 0.480)))
            : 0;
          if (pCalmRead > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * pCalmRead;
            drawMath(ctx, '平静期（圆盘完全抵消）', 452, 76, {
              size: 13.5, color: C.orangeBright, align: 'left', baseline: 'middle'
            });
            drawMath(ctx, '$\\|g\\|_2 = \\sqrt{0.0144^2 + 0.0108^2} = 0.018 < 0.05$', 452, 108, {
              size: 12.2, color: C.text, align: 'left', baseline: 'middle'
            });
            drawMath(ctx, '$x^* = (0,\\ 0)$（精确锁零）', 452, 140, {
              size: 13, color: C.emeraldBright, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // Upper-right Crisis Readout: strictly gated on curMag > 0.050 (only appears AFTER g pierces rim!)
          var pCrisisRead = (curMag > 0.050)
            ? easeOutCubic(clamp01((curMag - 0.050) / 0.014))
            : 0;
          if (pCrisisRead > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * pCrisisRead;
            drawMath(ctx, '危机期（突破圆盘门控）', 452, 76, {
              size: 13.5, color: C.orangeBright, align: 'left', baseline: 'middle'
            });
            drawMath(ctx, '$\\|g\\|_2 = 0.072 > 0.05$', 452, 108, {
              size: 14, color: C.ivory, align: 'left', baseline: 'middle'
            });
            drawMath(ctx, '$g + v^* \\neq 0 \\Rightarrow x^*$ 沿 $-g$ 建仓', 452, 140, {
              size: 13, color: C.emeraldBright, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          // Breathing frame collinear annotation (p = 0.642..0.695)
          var pCollin = easeOutCubic(seg(p, 0.642, 0.665));
          if (pCollin > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * pCollin;
            drawMath(ctx, '同一方向 $(0.8, -0.6)$，只是长度不同', 452, 174, {
              size: 12.2, color: C.goldBright, align: 'left', baseline: 'middle'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.70..1.00): Turnover Thickening & Period-2 Circle
        // ===================================================================
        var c1 = 0.00115;
        var c2 = 0.00120;

        // LIME Minkowski-sum thickened boundary (visible during zoom-in & pullback, fades at lift)
        var pLimeLayer = easeOutCubic(seg(p, 0.728, 0.755)) * (1 - easeInOutCubic(seg(p, 0.916, 0.934)));
        if (pLimeLayer > 0.01 && p < 0.936) {
          ctx.save();
          ctx.globalAlpha = pLimeLayer;

          // Fill thickened ring band (Minkowski outer minus GOLD inner via evenodd)
          ctx.fillStyle = 'rgba(163,230,53,' + lerp(0.11, 0.17, zoomU).toFixed(3) + ')';
          traceMinkowskiBoundary(ctx, toScreen, 0.05, c1, c2);
          ctx.moveTo(originX + rPx, originY);
          ctx.arc(originX, originY, rPx, 0, Math.PI * 2, true);
          ctx.fill('evenodd');

          // LIME outer boundary stroke
          ctx.strokeStyle = C.lime;
          ctx.lineWidth = lerp(1.5, 2.6, zoomU);
          traceMinkowskiBoundary(ctx, toScreen, 0.05, c1, c2);
          ctx.stroke();

          ctx.restore();
        }

        // Zoomed-in LIME turnover rectangle, mini disk locator, caliper gap & high-contrast labels
        // Full alpha >= 0.95 across p = 0.760..0.858 (no premature fade!)
        var pZoomDetail = easeOutCubic(seg(p, 0.735, 0.760)) * (1 - easeInOutCubic(seg(p, 0.858, 0.870)));
        if (pZoomDetail > 0.01 && p < 0.872) {
          ctx.save();
          ctx.globalAlpha = pZoomDetail;

          // Top-left floating mini disk locator (48x48px diameter, NO PPT box) + zoom reticle
          var locCx = 76;
          var locCy = 66;
          var locR = 24;
          drawDarkHalo(ctx, locCx, locCy, 42, 42, pZoomDetail);
          ctx.strokeStyle = 'rgba(148,163,184,0.34)';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(locCx - 30, locCy);
          ctx.lineTo(locCx + 30, locCy);
          ctx.moveTo(locCx, locCy - 30);
          ctx.lineTo(locCx, locCy + 30);
          ctx.stroke();

          ctx.fillStyle = 'rgba(247,183,49,0.16)';
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(locCx, locCy, locR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Bright zoom reticle on the (0.8, -0.6) rim point of the mini disk
          var retX = locCx + locR * 0.8;
          var retY = locCy + locR * 0.6;
          ctx.strokeStyle = C.limeBright;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(retX - 5, retY - 5, 10, 10);

          drawDarkHalo(ctx, 198, 66, 94, 18, pZoomDetail);
          drawMath(ctx, '圆盘边缘 $\\times 10$ 局部放大', 116, 66, {
            size: 13, color: C.ivory, align: 'left', baseline: 'middle'
          });

          // LIME L1 turnover subdifferential box centered at boundary point (0.04, -0.03)
          var boxTL = toScreen(0.04 - c1, -0.03 + c2);
          var boxBR = toScreen(0.04 + c1, -0.03 - c2);
          ctx.fillStyle = 'rgba(163,230,53,0.16)';
          ctx.strokeStyle = C.limeBright;
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [4, 3]);
          ctx.fillRect(boxTL.x, boxTL.y, boxBR.x - boxTL.x, boxBR.y - boxTL.y);
          ctx.strokeRect(boxTL.x, boxTL.y, boxBR.x - boxTL.x, boxBR.y - boxTL.y);
          setDashSafe(ctx, []);

          // Caliper arrow along (0.8, -0.6) from 0.05 to 0.05164
          var pInner = toScreen(0.04, -0.03);
          var pOuter = toScreen(0.05164 * 0.8, -0.05164 * 0.6);
          drawGlowDot(ctx, pInner.x, pInner.y, 4.0, C.goldBright, 0.55);
          drawArrow(ctx, pInner.x, pInner.y, pOuter.x, pOuter.y, C.limeBright, 2.6, 8, null);
          drawGlowDot(ctx, pOuter.x, pOuter.y, 4.0, C.limeBright, 0.55);

          // High-contrast floating labels with generous separation
          drawDarkHalo(ctx, 140, 148, 114, 18, pZoomDetail);
          drawMath(ctx, '原圆盘边界（$\\rho = 0.05$）', 48, 148, {
            size: 13.5, color: C.goldBright, align: 'left', baseline: 'middle'
          });

          drawDarkHalo(ctx, 412, 250, 48, 16, pZoomDetail);
          drawMath(ctx, '$+0.0016$', 366, 250, {
            size: 13, color: C.limeBright, align: 'left', baseline: 'middle'
          });

          drawDarkHalo(ctx, 576, 332, 178, 19, pZoomDetail);
          drawMath(ctx, '换手次微分：$[-0.00115, 0.00115] \\times [-0.0012, 0.0012]$', 750, 332, {
            size: 12.5, color: C.limeBright, align: 'right', baseline: 'middle'
          });

          drawDarkHalo(ctx, 646, 370, 116, 19, pZoomDetail);
          drawMath(ctx, '门槛 $0.05 \\to 0.0516$', 750, 370, {
            size: 15, color: C.ivory, align: 'right', baseline: 'middle'
          });

          ctx.restore();
        }

        // Period-2 Discounted Concentric Circle (r = 0.04 -> 96 px) after pullback (p = 0.882..0.928)
        var pPer2 = easeOutCubic(seg(p, 0.882, 0.896)) * (1 - easeInOutCubic(seg(p, 0.918, 0.932)));
        if (pPer2 > 0.01 && p < 0.934) {
          var rPer2 = 0.04 * scale; // 96 px
          ctx.save();
          ctx.globalAlpha = pPer2;

          ctx.strokeStyle = C.goldBright;
          ctx.lineWidth = 2.0;
          setDashSafe(ctx, [6, 4]);
          ctx.beginPath();
          ctx.arc(originX, originY, rPer2, 0, Math.PI * 2);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Subtle leader line from Period-2 label to inner dashed circle
          var lx0 = originX + rPer2 * Math.cos(-0.42);
          var ly0 = originY + rPer2 * Math.sin(-0.42);
          ctx.strokeStyle = 'rgba(253,230,138,0.55)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(lx0, ly0);
          ctx.lineTo(448, 154);
          ctx.stroke();

          drawDarkHalo(ctx, 560, 154, 116, 18, pPer2);
          drawMath(ctx, '第 2 期：$\\beta_{\\text{cost2}}\\rho = 0.04$', 456, 154, {
            size: 14, color: C.goldBright, align: 'left', baseline: 'middle'
          });

          drawDarkHalo(ctx, 578, 192, 134, 18, pPer2);
          drawMath(ctx, '第 1 期：$\\rho = 0.05$（含换手 $0.0516$）', 456, 192, {
            size: 12.2, color: C.limeBright, align: 'left', baseline: 'middle'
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
