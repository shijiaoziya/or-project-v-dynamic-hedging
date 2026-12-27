/**
 * Scene 64 (#w-sec33-05-duality-collapse): 强对偶：无穷多个分布坍缩为一项 ρ‖x‖₂
 * Section 3.3.5 — 3-Act, 22.0s 3Blue1Brown Mathematical Cinema
 * 本幕唯一使命：不做推导，用"上下界夹逼"的画面直接展示 Esfahani–Kuhn 的结论：
 *   sup_Q CVaR^Q = CVaR^{\hat{P}} + \rho \|x_k\|_2，于是极小极大问题变成了单层最小化问题。
 *
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.30, 6.6 s): 内层是无穷维的
 *   - 0.00..0.08: Exact handoff from Scene 4 (GOLD disk center (200, 230), r = 90,
 *     locked MAGENTA \delta^*, EMERALD x_k, GOLD reading 0.025) dims to alpha 0.15.
 *   - 0.04..0.30: Concentric VIOLET Wasserstein ball (r = 120) fades in around \hat{P}
 *     with 14 orbiting AMBER mini-histograms; right stage displays min-sup problem with
 *     CRIMSON glow under \sup and one-line strong duality definition + RU example.
 *
 * Act 2 (p = 0.30..0.70, 8.8 s): 上下夹逼
 *   - Vertical axis of worst-case CVaR increase: CYAN->GOLD lower-bound column rises
 *     to 0.025 (15 tail scenarios shifted by 0.05 along \delta^*); GOLD upper-bound
 *     plate presses down to 0.025 (<= 0.05 tail shift x <= ||x_k||_2 = 0.50).
 *   - Contact at 0.025 triggers GOLD impact flash ("下界 = 上界 => 等号，无近似");
 *     meanwhile all 14 AMBER histograms collapse into the GOLD disk (r = 90) with
 *     worst-case point locking at \delta^*.
 *
 * Act 3 (p = 0.70..1.00, 6.6 s): sup 消失，变成一项惩罚
 *   - Esfahani & Kuhn (2018) theorem hero reveal; \sup_Q morphs into GOLD +\rho||x_k||_2
 *     for single-period exact equality, then expands to two-period conservative upper
 *     bound +\rho(||x_t||_2 + 0.80||x_{t+1}||_2).
 *   - 0.92..1.00: Outgoing handoff to Scene 6 — GOLD 3D cone sliced along a line,
 *     settling into exact 2D V-curve y = 0.05|x| with apex at (330, 300)
 *     (x scale 260 px/unit, y scale 5000 px/unit).
 *
 * Registers: window.SCENE_STUDIO['w-sec33-05-duality-collapse']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 22.0;

  // Visual Bible §1.2 strict color-to-math mapping (never reused across objects)
  var C = {
    bg: '#060910',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    amber: '#f59e0b',
    amberBright: '#fcd34d',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    gold: '#f7b731',
    goldBright: '#fde68a',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    magenta: '#e879f9',
    magentaBright: '#f5d0fe',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  // Exact Master Script subtitles covering [0, 1.01) seamlessly
  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.16,
      text: '分布鲁棒问题是"极小极大"：我们选仓位，对手在球内挑最坏分布。'
    },
    {
      p0: 0.16, p1: 0.30,
      text: '内层要在无穷多个分布上取最坏。强对偶：孪生的对偶问题与原问题最优值相等。'
    },
    {
      p0: 0.30, p1: 0.44,
      text: '下界：把最差 15 个情景沿 $\\delta^*$ 各推 $0.05$，CVaR 恰好上升 $\\rho\\|x_k\\|_2$。'
    },
    {
      p0: 0.44, p1: 0.58,
      text: '上界：尾部平移不超过 $0.05$，每单位平移的伤害不超过 $\\|x_k\\|_2$。'
    },
    {
      p0: 0.58, p1: 0.70,
      text: '上下界重合，无穷多个分布坍缩成一个圆盘，结论不含任何近似。'
    },
    {
      p0: 0.70, p1: 0.84,
      text: 'Esfahani–Kuhn 定理：最坏 CVaR = 名义 CVaR + $\\rho\\|x_k\\|_2$。'
    },
    {
      p0: 0.84, p1: 1.01,
      text: '$\\sup_Q$ 消失，换成一项"鲁棒保险费"；逐期套用并折扣后，两期取保守上界 $\\rho(\\|x_t\\|_2 + 0.80\\|x_{t+1}\\|_2)$。'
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
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr);
    }
  }

  // Borderless feathered radial dark halo (Visual Bible §1.1, feather >= 16px)
  function drawSoftHalo(ctx, cx, cy, rx, ry, maxAlpha) {
    var r = Math.max(rx || 32, ry || 18, 22);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale((rx || r) / r, (ry || r) / r);
    var g = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r);
    g.addColorStop(0, 'rgba(6,9,16,' + (maxAlpha !== undefined ? maxAlpha : 0.75) + ')');
    g.addColorStop(0.65, 'rgba(6,9,16,' + ((maxAlpha !== undefined ? maxAlpha : 0.75) * 0.55) + ')');
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function measureExprWidth(ctx, expr, sz, weight) {
    if (typeof root.measureMath === 'function') {
      var m = root.measureMath(ctx, expr, { size: sz, weight: weight || 'normal' });
      if (m && typeof m.width === 'number' && isFinite(m.width) && m.width > 0) {
        return m.width;
      }
    }
    return String(expr).replace(/[$\\{}]/g, '').length * sz * 0.62;
  }

  // Wrapper guaranteeing explicit align on every drawMath call
  function dm(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 13;
    var align = o.align || 'center';
    var baseline = o.baseline || 'middle';
    var color = o.color || C.text;
    var weight = o.weight || 'normal';

    ctx.save();
    if (typeof o.alpha === 'number') {
      ctx.globalAlpha *= clamp01(o.alpha);
    }
    if (o.halo) {
      var w = measureExprWidth(ctx, expr, sz, weight);
      var hx = align === 'left' ? x + w * 0.5 : (align === 'right' ? x - w * 0.5 : x);
      drawSoftHalo(ctx, hx, y, w * 0.55 + 18, sz * 0.85 + 16, o.haloAlpha || 0.75);
    }
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, {
        size: sz,
        color: color,
        align: align,
        baseline: baseline,
        weight: weight
      });
    } else {
      ctx.font = (weight === 'bold' ? '700 ' : '500 ') + sz + 'px ' + SANS;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = baseline;
      ctx.fillText(String(expr).replace(/[$\\{}]/g, ''), x, y);
    }
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth, headLen, glowColor) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 9, len * 0.42);
    var hw = hl * 0.44;
    var sx = x2 - ux * hl * 0.72;
    var sy = y2 - uy * hl * 0.72;

    ctx.save();
    if (glowColor) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 10;
    }
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 2.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(sx, sy);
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
    var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
    g.addColorStop(0, color);
    g.addColorStop(0.42, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha !== undefined ? haloAlpha : 0.45);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw a subtle borderless horizontal hairline
  function drawHairline(ctx, x1, x2, y, alpha) {
    ctx.save();
    var grad = ctx.createLinearGradient(x1, y, x2, y);
    grad.addColorStop(0, 'rgba(148,163,184,0)');
    grad.addColorStop(0.16, 'rgba(148,163,184,' + (alpha !== undefined ? alpha : 0.28) + ')');
    grad.addColorStop(0.84, 'rgba(148,163,184,' + (alpha !== undefined ? alpha : 0.28) + ')');
    grad.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Deterministic 14 AMBER Mini Histograms orbiting inside VIOLET ball
  // Index 0 is the worst-case candidate Q^* collapsing onto \delta^* rim point
  // ---------------------------------------------------------------------------
  var DISK_CX = 200;
  var DISK_CY = 230;
  var DISK_R = 90;
  var BALL_R = 120;

  // Direction of x_k = (-0.40, +0.30) and \delta^* = (-0.04, +0.03) in canvas coords (y down)
  var DIR_X = -0.8;
  var DIR_Y = -0.6;
  var DELTA_TIP_X = DISK_CX + DIR_X * DISK_R;        // 128
  var DELTA_TIP_Y = DISK_CY + DIR_Y * DISK_R;        // 176
  var XK_LEN = 200 * (DISK_R / 110);                 // 163.636 (matches Scene 4 shrink 110->90)
  var XK_TIP_X = DISK_CX + DIR_X * XK_LEN;           // 69.09
  var XK_TIP_Y = DISK_CY + DIR_Y * XK_LEN;           // 131.82

  function buildMiniHistograms() {
    var list = [];
    // Deterministic 14 orbiters: 5 inner ring, 9 outer ring
    var specs = [
      // #0: worst-case Q* -> lands precisely at \delta^* on the GOLD rim (angle atan2(-0.6, -0.8))
      { rOrb: 102, ang0: -2.4981, spd: 0.14, rEnd: DISK_R, angEnd: Math.atan2(DIR_Y, DIR_X), bars: [0.35, 0.55, 0.85, 1.00, 0.65], worst: true },
      { rOrb: 60,  ang0: 0.35,    spd: 0.19, rEnd: 34,     angEnd: 0.55,    bars: [0.40, 0.90, 0.70, 0.45, 0.30], worst: false },
      { rOrb: 64,  ang0: 1.62,    spd: -0.15, rEnd: 46,    angEnd: 1.50,    bars: [0.30, 0.60, 0.95, 0.60, 0.25], worst: false },
      { rOrb: 56,  ang0: 2.88,    spd: 0.17, rEnd: 38,     angEnd: 2.75,    bars: [0.75, 0.95, 0.55, 0.35, 0.25], worst: false },
      { rOrb: 62,  ang0: -1.35,   spd: -0.18, rEnd: 48,    angEnd: -1.42,   bars: [0.25, 0.50, 0.75, 0.95, 0.50], worst: false },
      { rOrb: 52,  ang0: -0.45,   spd: 0.21, rEnd: 28,     angEnd: -0.40,   bars: [0.55, 0.80, 1.00, 0.70, 0.40], worst: false },
      { rOrb: 96,  ang0: -0.08,   spd: 0.13, rEnd: 66,     angEnd: -0.12,   bars: [0.30, 0.70, 0.90, 0.60, 0.35], worst: false },
      { rOrb: 100, ang0: 0.78,    spd: -0.12, rEnd: 74,    angEnd: 0.82,    bars: [0.45, 0.85, 0.75, 0.50, 0.30], worst: false },
      { rOrb: 94,  ang0: 1.38,    spd: 0.14, rEnd: 62,     angEnd: 1.28,    bars: [0.25, 0.45, 0.80, 0.95, 0.70], worst: false },
      { rOrb: 102, ang0: 2.15,    spd: -0.13, rEnd: 78,    angEnd: 2.18,    bars: [0.65, 0.95, 0.80, 0.40, 0.25], worst: false },
      { rOrb: 95,  ang0: 2.95,    spd: 0.11, rEnd: 68,     angEnd: 3.00,    bars: [0.35, 0.65, 0.95, 0.75, 0.45], worst: false },
      { rOrb: 101, ang0: -1.90,   spd: -0.14, rEnd: 72,    angEnd: -1.96,   bars: [0.50, 0.75, 0.90, 0.85, 0.40], worst: false },
      { rOrb: 96,  ang0: -1.05,   spd: 0.15, rEnd: 64,     angEnd: -1.00,   bars: [0.25, 0.60, 0.85, 0.95, 0.55], worst: false },
      { rOrb: 98,  ang0: -0.52,   spd: -0.12, rEnd: 76,    angEnd: -0.62,   bars: [0.40, 0.75, 1.00, 0.65, 0.30], worst: false }
    ];
    for (var i = 0; i < specs.length; i++) {
      list.push(specs[i]);
    }
    return list;
  }

  var HISTOS = buildMiniHistograms();

  // Draw one 18x10 px AMBER mini histogram that smoothly morphs into a point as collapseT -> 1
  function drawMiniHistogram(ctx, cx, cy, bars, collapseT, isWorst, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);

    var histA = 1 - easeInOutCubic(seg(collapseT, 0.10, 0.75));
    var dotA = easeOutCubic(seg(collapseT, 0.35, 0.85));

    if (histA > 0.02) {
      var scale = lerp(1.0, 0.25, easeInOutCubic(collapseT));
      var w = 18 * scale;
      var h = 10 * scale;
      var x0 = cx - w * 0.5;
      var yBase = cy + h * 0.5;
      var gap = 1.0 * scale;
      var barW = (w - gap * 4) / 5;

      ctx.save();
      ctx.globalAlpha *= histA;
      // Thin baseline
      ctx.strokeStyle = isWorst ? C.amberBright : 'rgba(245,158,11,0.55)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x0, yBase);
      ctx.lineTo(x0 + w, yBase);
      ctx.stroke();

      ctx.fillStyle = isWorst ? C.amberBright : C.amber;
      for (var bi = 0; bi < 5; bi++) {
        var bh = Math.max(1.2, bars[bi] * h);
        ctx.fillRect(x0 + bi * (barW + gap), yBase - bh, barW, bh);
      }
      ctx.restore();
    }

    if (dotA > 0.02) {
      var dotR = isWorst ? 4.2 : 2.5;
      var dotCol = isWorst ? C.magentaBright : C.amber;
      ctx.save();
      ctx.globalAlpha *= dotA;
      drawGlowDot(ctx, cx, cy, dotR, dotCol, isWorst ? 0.65 : 0.32);
      ctx.restore();
    }

    ctx.restore();
  }

  // Draw the persistent GOLD disk + optional x_k & \delta^* arrows at (DISK_CX, DISK_CY)
  function drawGoldDiskAndVectors(ctx, diskAlpha, xkAlpha, deltaAlpha, showAxesAlpha) {
    // Faint x-plane axes & Quadrant II tint (matching Scene 4)
    if (showAxesAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha *= clamp01(showAxesAlpha);
      // Quadrant II (x_fut <= 0, x_put >= 0) faint EMERALD wash
      ctx.fillStyle = 'rgba(52,211,153,0.04)';
      ctx.fillRect(40, 74, DISK_CX - 40, DISK_CY - 74);

      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(42, DISK_CY);
      ctx.lineTo(324, DISK_CY);
      ctx.moveTo(DISK_CX, 78);
      ctx.lineTo(DISK_CX, 342);
      ctx.stroke();
      ctx.restore();
    }

    // GOLD disk (r = 90)
    if (diskAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha *= clamp01(diskAlpha);
      var grad = ctx.createRadialGradient(DISK_CX, DISK_CY, 4, DISK_CX, DISK_CY, DISK_R);
      grad.addColorStop(0, 'rgba(247,183,49,0.05)');
      grad.addColorStop(0.75, 'rgba(247,183,49,0.12)');
      grad.addColorStop(1, 'rgba(247,183,49,0.22)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(DISK_CX, DISK_CY, DISK_R, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.0;
      ctx.shadowColor = C.gold;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(DISK_CX, DISK_CY, DISK_R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // EMERALD x_k vector
    if (xkAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha *= clamp01(xkAlpha);
      drawArrow(ctx, DISK_CX, DISK_CY, XK_TIP_X, XK_TIP_Y, C.emerald, 2.4, 9, C.emerald);
      ctx.restore();
    }

    // MAGENTA \delta^* vector
    if (deltaAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha *= clamp01(deltaAlpha);
      drawArrow(ctx, DISK_CX, DISK_CY, DELTA_TIP_X, DELTA_TIP_Y, C.magenta, 2.5, 9, C.magenta);
      drawGlowDot(ctx, DELTA_TIP_X, DELTA_TIP_Y, 3.6, C.magentaBright, 0.65);
      ctx.restore();
    }
  }

  // Draw the VIOLET Wasserstein sphere B_{\tilde{\rho}}(\hat{P}) at (DISK_CX, DISK_CY), r = 120
  function drawVioletBall(ctx, alpha, dashed) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);

    var g = ctx.createRadialGradient(DISK_CX, DISK_CY, DISK_R * 0.6, DISK_CX, DISK_CY, BALL_R);
    g.addColorStop(0, 'rgba(167,139,250,0.02)');
    g.addColorStop(0.75, 'rgba(167,139,250,0.08)');
    g.addColorStop(1, 'rgba(167,139,250,0.16)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(DISK_CX, DISK_CY, BALL_R, 0, Math.PI * 2);
    ctx.fill();

    if (dashed) {
      setDashSafe(ctx, [6, 5]);
    }
    ctx.strokeStyle = C.violet;
    ctx.lineWidth = dashed ? 1.4 : 2.0;
    ctx.shadowColor = C.violet;
    ctx.shadowBlur = dashed ? 4 : 10;
    ctx.beginPath();
    ctx.arc(DISK_CX, DISK_CY, BALL_R, 0, Math.PI * 2);
    ctx.stroke();
    setDashSafe(ctx, []);
    ctx.restore();
  }

  // Draw 3D GOLD cone + slicing plane transitioning into exact Scene 6 V-curve y = 0.05|x|
  function drawHandoffConeToV(ctx, p) {
    // Exact Scene 6 geometry: apex (330, 300), x scale 260 px/unit, y scale 5000 px/unit
    // x in [-1.0, 0.6] => px x in [70, 486]; y = 0.05|x| => (70, 50) -> (330, 300) -> (486, 150)
    var apexX = 330;
    var apexY = 300;
    var scaleX = 260;
    var scaleY = 5000;

    var coneIn = easeOutCubic(seg(p, 0.916, 0.942));
    var sliceT = easeInOutCubic(seg(p, 0.936, 0.964));
    var coneOut = 1 - easeInOutCubic(seg(p, 0.958, 0.984));
    var coneA = coneIn * coneOut;

    var vSolid = easeInOutCubic(seg(p, 0.946, 0.982));
    var axisA = easeOutCubic(seg(p, 0.956, 0.985));

    // 1. Subtle 2D axes for Scene 6 V-plot
    if (axisA > 0.01) {
      ctx.save();
      ctx.globalAlpha *= axisA;
      ctx.strokeStyle = 'rgba(148,163,184,0.42)';
      ctx.lineWidth = 1.2;
      // x-axis from x = 58 to x = 506
      ctx.beginPath();
      ctx.moveTo(58, apexY);
      ctx.lineTo(506, apexY);
      // y-axis from y = 338 up to y = 38
      ctx.moveTo(apexX, 338);
      ctx.lineTo(apexX, 38);
      ctx.stroke();

      // Axis arrowheads
      ctx.fillStyle = 'rgba(148,163,184,0.55)';
      ctx.beginPath();
      ctx.moveTo(510, apexY);
      ctx.lineTo(502, apexY - 3.5);
      ctx.lineTo(502, apexY + 3.5);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(apexX, 34);
      ctx.lineTo(apexX - 3.5, 42);
      ctx.lineTo(apexX + 3.5, 42);
      ctx.closePath();
      ctx.fill();

      dm(ctx, '$x$', 522, apexY, { size: 12, color: C.muted, align: 'left', baseline: 'middle' });
      dm(ctx, '$y$', apexX, 24, { size: 12, color: C.muted, align: 'center', baseline: 'middle' });
      dm(ctx, '$0$', apexX, apexY + 18, { size: 11.5, color: C.muted, align: 'center', baseline: 'middle' });
      ctx.restore();
    }

    // 2. 3D GOLD cone wireframe (24 generatrices + 6 latitude ellipses, aligned so x_2=0 matches V-curve)
    if (coneA > 0.01) {
      ctx.save();
      ctx.globalAlpha *= coneA;
      var maxR = 0.62; // radius in x units (fits cleanly in vertical safe zone)
      var topY = apexY - 0.05 * maxR * scaleY; // 300 - 155 = 145
      var topRx = maxR * scaleX;               // 161.2
      var topRy = topRx * 0.24;                // oblique tilt matching §1.3

      // Soft translucent cone body fill
      ctx.fillStyle = 'rgba(247,183,49,0.07)';
      ctx.beginPath();
      ctx.moveTo(apexX, apexY);
      ctx.lineTo(apexX - topRx, topY);
      ctx.ellipse(apexX, topY, topRx, topRy, 0, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();

      // 24 generatrices
      ctx.strokeStyle = 'rgba(247,183,49,0.28)';
      ctx.lineWidth = 0.9;
      for (var gi = 0; gi < 24; gi++) {
        var ang = (gi / 24) * Math.PI * 2;
        var gx = apexX + Math.cos(ang) * topRx;
        var gy = topY + Math.sin(ang) * topRy;
        ctx.beginPath();
        ctx.moveTo(apexX, apexY);
        ctx.lineTo(gx, gy);
        ctx.stroke();
      }

      // 6 latitude rings
      for (var li = 1; li <= 6; li++) {
        var frac = li / 6;
        var ly = apexY - frac * (apexY - topY);
        var lrx = frac * topRx;
        var lry = frac * topRy;
        ctx.strokeStyle = li === 6 ? 'rgba(247,183,49,0.68)' : 'rgba(247,183,49,0.26)';
        ctx.lineWidth = li === 6 ? 1.4 : 0.9;
        ctx.beginPath();
        ctx.ellipse(apexX, ly, lrx, lry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Slicing plane line passing through apex along x_2 = 0
      if (sliceT > 0.01) {
        var cutSpan = lerp(20, topRx + 26, sliceT);
        ctx.save();
        ctx.globalAlpha *= sliceT;
        ctx.strokeStyle = C.goldBright;
        ctx.lineWidth = 1.6;
        setDashSafe(ctx, [6, 4]);
        ctx.beginPath();
        ctx.moveTo(apexX - cutSpan, apexY);
        ctx.lineTo(apexX + cutSpan, apexY);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();
      }

      ctx.restore();
    }

    // 3. Exact 2D GOLD V-curve y = 0.05|x| on x in [-1.0, 0.6] -> (70, 50) to (330, 300) to (486, 150)
    if (vSolid > 0.01) {
      // Extend left ray from -0.62 to -1.0 as cone settles into exact Scene 6 domain
      var leftXUnit = lerp(-0.62, -1.0, vSolid);
      var rightXUnit = lerp(0.62, 0.60, vSolid);
      var lx = apexX + leftXUnit * scaleX;
      var ly = apexY - 0.05 * Math.abs(leftXUnit) * scaleY;
      var rx = apexX + rightXUnit * scaleX;
      var ry = apexY - 0.05 * Math.abs(rightXUnit) * scaleY;

      ctx.save();
      ctx.globalAlpha *= vSolid;
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = C.gold;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(apexX, apexY);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      ctx.restore();

      drawGlowDot(ctx, apexX, apexY, 4.0, C.goldBright, 0.72 * vSolid);

      if (vSolid > 0.45) {
        var lblA = easeOutCubic(seg(vSolid, 0.45, 0.95));
        dm(ctx, '$y = 0.05\\,|x|$', 164, 96, {
          size: 15, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: lblA
        });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec33-05-duality-collapse'] = function (el) {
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

        // Sync documentary subtitle bar seamlessly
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

        // Uniform 780x440 world fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle deep-space radial atmosphere (Visual Bible §1.1)
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 480);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Subtle impact shake strictly during Act 2 lower=upper pinch contact (p 0.580..0.612)
        var pinchShake = 0;
        if (p >= 0.580 && p <= 0.614) {
          var sp = (p - 0.580) / 0.034;
          pinchShake = Math.sin(sp * Math.PI) * (1 - sp * 0.45);
        }
        var shakeHandle = null;
        if (pinchShake > 0.01 && typeof root.applyImpactShake === 'function') {
          shakeHandle = root.applyImpactShake(ctx, pinchShake, t, { maxAmp: 1.8, freq: 44 });
        }

        // =====================================================================
        // PERSISTENT LEFT STAGE (Acts 1 & 2, p = 0.000..0.698):
        //   GOLD disk (200, 230) r=90 <-> VIOLET ball (200, 230) r=120 + 14 AMBER histos
        // =====================================================================
        var leftStageOut = 1 - easeInOutCubic(seg(p, 0.672, 0.698));
        if (leftStageOut > 0.005 && p < 0.700) {
          ctx.save();
          ctx.globalAlpha *= leftStageOut;

          // 1. GOLD disk & Scene 4 handoff vectors
          var dimT = easeInOutCubic(seg(p, 0.025, 0.080));
          var collapseT = easeInOutCubic(seg(p, 0.520, 0.635));
          var handoffLblOut = 1 - easeInOutCubic(seg(p, 0.025, 0.068));

          // Disk alpha: 1.0 -> 0.15 during p 0.025..0.080, then 0.15 -> 1.0 during collapse!
          var diskA = lerp(1.0, 0.15, dimT);
          if (collapseT > 0) {
            diskA = lerp(0.15, 1.0, collapseT);
          }
          // Hide incoming x_k and \delta^* cleanly after handoff (p 0.025..0.075) so no stray
          // unlabeled arrows pierce the VIOLET distribution sphere; \delta^* returns on collapse!
          var vecFadeOut = 1 - easeInOutCubic(seg(p, 0.025, 0.075));
          var xkA = vecFadeOut;
          var deltaA = Math.max(vecFadeOut, collapseT);
          var axesA = lerp(0.85, 0.0, dimT);

          drawGoldDiskAndVectors(ctx, diskA, xkA, deltaA, axesA);

          // Incoming handoff labels from Scene 4 (fade out cleanly by p = 0.068)
          if (handoffLblOut > 0.01) {
            dm(ctx, '$x_k$', XK_TIP_X - 4, XK_TIP_Y - 14, {
              size: 13.5, color: C.emeraldBright, align: 'center', baseline: 'middle', alpha: handoffLblOut
            });
            dm(ctx, '$\\delta^*$', DELTA_TIP_X - 12, DELTA_TIP_Y + 14, {
              size: 13.5, color: C.magentaBright, align: 'right', baseline: 'middle', alpha: handoffLblOut
            });
            dm(ctx, '$\\rho = 0.05$', DISK_CX + DISK_R + 8, DISK_CY, {
              size: 12.5, color: C.goldBright, align: 'left', baseline: 'middle', alpha: handoffLblOut
            });
            dm(ctx, '$0.025$', DISK_CX, DISK_CY + DISK_R + 22, {
              size: 15, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: handoffLblOut
            });
          }

          // 2. VIOLET distribution sphere (r = 120, fades in p 0.04..0.11, recedes on collapse)
          var ballIn = easeOutCubic(seg(p, 0.040, 0.115));
          var ballA = ballIn * lerp(1.0, 0.22, collapseT);
          drawVioletBall(ctx, ballA, collapseT > 0.55);

          // Center CYAN dot \hat{P}
          if (ballIn > 0.01) {
            drawGlowDot(ctx, DISK_CX, DISK_CY, 4.4, C.cyan, 0.55 * ballIn);
            var phatA = easeOutCubic(seg(p, 0.075, 0.130));
            if (phatA > 0.01) {
              dm(ctx, '$\\hat{P}$', DISK_CX + 12, DISK_CY + 14, {
                size: 13, color: C.cyanBright, align: 'left', baseline: 'middle', alpha: phatA
              });
            }
          }

          // Sphere header & footer labels (appear strictly AFTER handoff labels vanish at 0.068)
          var sphereLblIn = easeOutCubic(seg(p, 0.082, 0.145));
          var sphereLblOut = 1 - easeInOutCubic(seg(p, 0.500, 0.550));
          var sphereLblA = sphereLblIn * sphereLblOut;
          if (sphereLblA > 0.01) {
            dm(ctx, '$\\mathcal{B}_{\\tilde{\\rho}}(\\hat{P})$', DISK_CX, DISK_CY - BALL_R - 18, {
              size: 14, color: C.violetBright, align: 'center', baseline: 'middle', alpha: sphereLblA
            });
            dm(ctx, '$\\tilde{\\rho} = 0.0025$', DISK_CX, DISK_CY + BALL_R + 20, {
              size: 12, color: C.violet, align: 'center', baseline: 'middle', alpha: sphereLblA
            });
          }

          // Act 1 extra cue under sphere (fades before Act 2)
          var infCueA = easeOutCubic(seg(p, 0.110, 0.165)) * (1 - easeInOutCubic(seg(p, 0.268, 0.296)));
          if (infCueA > 0.01) {
            dm(ctx, '球内：无穷多个候选分布 $Q$', DISK_CX, DISK_CY + BALL_R + 46, {
              size: 12, color: C.amberBright, align: 'center', baseline: 'middle', alpha: infCueA
            });
          }

          // 3. 14 AMBER mini histograms orbiting & collapsing into GOLD disk
          var histIn = easeOutCubic(seg(p, 0.060, 0.145));
          if (histIn > 0.01) {
            var orbitTime = t;
            for (var hi = 0; hi < HISTOS.length; hi++) {
              var hItem = HISTOS[hi];
              var angOrb = hItem.ang0 + hItem.spd * orbitTime * (1 - collapseT * 0.85);
              // Interpolate polar coordinates cleanly from orbit to target inside GOLD disk
              var rCur = lerp(hItem.rOrb, hItem.rEnd, collapseT);
              // Shortest angular interpolation toward target angle
              var dAng = hItem.angEnd - angOrb;
              while (dAng > Math.PI) dAng -= Math.PI * 2;
              while (dAng < -Math.PI) dAng += Math.PI * 2;
              var angCur = angOrb + dAng * collapseT;

              var hx = DISK_CX + Math.cos(angCur) * rCur;
              var hy = DISK_CY + Math.sin(angCur) * rCur;
              drawMiniHistogram(ctx, hx, hy, hItem.bars, collapseT, hItem.worst, histIn * (hItem.worst ? 1.0 : 0.86));
            }
          }

          // Post-collapse labels (appear strictly AFTER sphereLblOut finishes at 0.550)
          var collapsedLblA = easeOutCubic(seg(p, 0.585, 0.635));
          if (collapsedLblA > 0.01) {
            dm(ctx, '$\\delta^*$', DELTA_TIP_X - 12, DELTA_TIP_Y + 14, {
              size: 13.5, color: C.magentaBright, align: 'right', baseline: 'middle', alpha: collapsedLblA
            });
            dm(ctx, '$\\rho = 0.05$', DISK_CX + DISK_R + 8, DISK_CY, {
              size: 12.5, color: C.goldBright, align: 'left', baseline: 'middle', alpha: collapsedLblA
            });
            dm(ctx, '无穷分布坍缩为 $\\rho$ 圆盘', DISK_CX, DISK_CY + BALL_R + 20, {
              size: 12.5, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: collapsedLblA
            });
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 1 RIGHT STAGE (p = 0.060..0.298): Minimax problem & Strong Duality
        // =====================================================================
        var act1RightIn = easeOutCubic(seg(p, 0.065, 0.130));
        var act1RightOut = 1 - easeInOutCubic(seg(p, 0.270, 0.298));
        var act1RightA = act1RightIn * act1RightOut;
        if (act1RightA > 0.005 && p < 0.300) {
          ctx.save();
          ctx.globalAlpha *= act1RightA;

          var eqX = 408;
          var eqY = 82;
          var eqSz = 17;

          // Measure exact segments so the CRIMSON glowing underline sits squarely beneath \sup
          var sMin = '$\\min_{x_k}\\ $';
          var sSup = '$\\sup_{Q \\in \\mathcal{B}_{\\tilde{\\rho}}(\\hat{P})}\\ $';
          var wMin = measureExprWidth(ctx, sMin, eqSz, 'normal');
          var wSup = measureExprWidth(ctx, sSup, eqSz, 'normal');

          dm(ctx, '$\\min_{x_k}\\ \\sup_{Q \\in \\mathcal{B}_{\\tilde{\\rho}}(\\hat{P})}\\ \\text{CVaR}^{Q}$', eqX, eqY, {
            size: eqSz, color: C.text, align: 'left', baseline: 'middle'
          });

          // CRIMSON glowing underline under \sup_{Q in B}
          var underA = easeOutCubic(seg(p, 0.100, 0.160));
          if (underA > 0.01) {
            var uX1 = eqX + wMin - 2;
            var uX2 = eqX + wMin + wSup - 6;
            var uY = eqY + 21;
            var uMid = (uX1 + uX2) * 0.5;

            ctx.save();
            ctx.globalAlpha *= underA;
            ctx.strokeStyle = C.crimson;
            ctx.lineWidth = 2.4;
            ctx.shadowColor = C.crimson;
            ctx.shadowBlur = 12;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(uX1, uY);
            ctx.lineTo(lerp(uX1, uX2, underA), uY);
            ctx.stroke();

            // Short vertical stem to annotation
            ctx.shadowBlur = 0;
            ctx.strokeStyle = 'rgba(239,83,80,0.65)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(uMid, uY + 3);
            ctx.lineTo(uMid, uY + 14);
            ctx.stroke();
            ctx.restore();

            dm(ctx, '$\\sup$（取最坏）：无穷多个分布 $\\rightarrow$ 无法枚举', 408, uY + 26, {
              size: 12.2, color: C.crimsonBright, align: 'left', baseline: 'middle', alpha: underA
            });
          }

          // Strong Duality one-line definition + §3.1 RU analogy (p 0.15..0.30)
          var defIn = easeOutCubic(seg(p, 0.150, 0.205));
          if (defIn > 0.01) {
            drawHairline(ctx, 408, 738, 168, 0.26 * defIn);

            dm(ctx, '强对偶：原问题与它的孪生对偶问题最优值相等', 408, 204, {
              size: 13, color: C.text, align: 'left', baseline: 'middle', weight: 'bold', alpha: defIn
            });

            var ruIn = easeOutCubic(seg(p, 0.195, 0.245));
            if (ruIn > 0.01) {
              dm(ctx, '§3.1 的 RU 公式就是一例：排序取最差 15 个 = 对 $\\eta$ 求最小', 408, 240, {
                size: 11.4, color: '#94a3b8', align: 'left', baseline: 'middle', alpha: ruIn
              });
            }
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 RIGHT STAGE (p = 0.300..0.698): Vertical Squeeze (Lower = Upper = 0.025)
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.300, 0.340));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.672, 0.698));
        var act2A = act2In * act2Out;
        if (act2A > 0.005 && p >= 0.300 && p < 0.700) {
          ctx.save();
          ctx.globalAlpha *= act2A;

          var axX = 496;
          var yZero = 355;   // val = 0.000
          var yMid = 230;    // val = 0.025 (exact match to 125 px = 0.025 * 5000)
          var yTop = 105;    // val = 0.050

          // Vertical axis title
          dm(ctx, '最坏 CVaR 上升量', axX, 72, {
            size: 13.5, color: C.text, align: 'center', baseline: 'middle', weight: 'bold'
          });

          // Axis spine & tick marks
          ctx.strokeStyle = 'rgba(148,163,184,0.48)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(axX, yZero + 4);
          ctx.lineTo(axX, yTop - 8);
          ctx.stroke();

          // Upward arrowhead
          ctx.fillStyle = 'rgba(148,163,184,0.60)';
          ctx.beginPath();
          ctx.moveTo(axX, yTop - 13);
          ctx.lineTo(axX - 3.5, yTop - 5);
          ctx.lineTo(axX + 3.5, yTop - 5);
          ctx.closePath();
          ctx.fill();

          // Horizontal base tick (left side stops cleanly at axX - 10 so it never touches '0')
          ctx.strokeStyle = 'rgba(148,163,184,0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(axX - 10, yZero);
          ctx.lineTo(axX + 28, yZero);
          ctx.stroke();

          var pinchT = easeOutCubic(seg(p, 0.580, 0.620));

          // Ticks & left numeric labels ('0' lifted 4px clear of baseline)
          var ticks = [
            { y: yZero, lblY: yZero - 4, lbl: '$0$', highlight: false },
            { y: yMid,  lblY: yMid,      lbl: '$0.025$', highlight: true },
            { y: yTop,  lblY: yTop,      lbl: '$0.050$', highlight: false }
          ];
          for (var ti = 0; ti < ticks.length; ti++) {
            var tk = ticks[ti];
            var isPinched = tk.highlight && pinchT > 0.05;
            ctx.strokeStyle = isPinched ? C.gold : 'rgba(148,163,184,0.45)';
            ctx.lineWidth = isPinched ? 1.8 : 1.0;
            ctx.beginPath();
            ctx.moveTo(axX - 8, tk.y);
            ctx.lineTo(axX + 4, tk.y);
            ctx.stroke();

            dm(ctx, tk.lbl, axX - 18, tk.lblY, {
              size: isPinched ? 13 : 11.5,
              color: isPinched ? C.goldBright : '#94a3b8',
              align: 'right',
              baseline: 'middle',
              weight: isPinched ? 'bold' : 'normal'
            });
          }

          // 1. Lower bound (achievable): CYAN -> GOLD gradient bar rising 0 -> 0.025 (p 0.31..0.44)
          var lbGrow = easeInOutCubic(seg(p, 0.315, 0.435));
          if (lbGrow > 0.005) {
            var barW = 34;
            var barH = (yZero - yMid) * lbGrow;
            var barTopY = yZero - barH;

            var barGrad = ctx.createLinearGradient(axX, yZero, axX, yMid);
            barGrad.addColorStop(0, C.cyan);
            barGrad.addColorStop(1, C.gold);
            ctx.fillStyle = barGrad;
            ctx.fillRect(axX - barW * 0.5, barTopY, barW, barH);

            // Crisp top cap highlight
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(axX - barW * 0.5, barTopY);
            ctx.lineTo(axX + barW * 0.5, barTopY);
            ctx.stroke();

            // Lower-bound right annotation
            var lbLblA = easeOutCubic(seg(p, 0.340, 0.400));
            if (lbLblA > 0.01) {
              // Leader dashed line from bar middle to label
              ctx.save();
              ctx.globalAlpha *= lbLblA * 0.55;
              ctx.strokeStyle = C.cyan;
              ctx.lineWidth = 1.0;
              setDashSafe(ctx, [3, 3]);
              ctx.beginPath();
              ctx.moveTo(axX + barW * 0.5 + 4, 304);
              ctx.lineTo(534, 304);
              ctx.stroke();
              setDashSafe(ctx, []);
              ctx.restore();

              dm(ctx, '下界（可以达到）', 540, 304, {
                size: 12.5, color: C.cyanBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: lbLblA
              });
              dm(ctx, '15 个尾部情景沿 $\\delta^*$ 各移 $0.05$', 540, 326, {
                size: 11.4, color: C.text, align: 'left', baseline: 'middle', alpha: lbLblA
              });
            }
          }

          // 2. Upper bound (cannot exceed): GOLD horizontal press plate lowering to 0.025 (p 0.44..0.58)
          var ubIn = easeOutCubic(seg(p, 0.440, 0.475));
          var ubPress = easeInOutCubic(seg(p, 0.460, 0.580));
          if (ubIn > 0.01) {
            var plateY = lerp(yTop + 10, yMid, ubPress);
            var plateW = 64;
            var plateH = 7;

            ctx.save();
            ctx.globalAlpha *= ubIn;

            // Downward press stem above plate
            ctx.strokeStyle = 'rgba(247,183,49,0.55)';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(axX, Math.max(yTop - 2, plateY - 30));
            ctx.lineTo(axX, plateY - plateH);
            ctx.stroke();

            // Downward arrow tip on stem
            ctx.fillStyle = C.gold;
            ctx.beginPath();
            ctx.moveTo(axX, plateY - plateH);
            ctx.lineTo(axX - 4.5, plateY - plateH - 7);
            ctx.lineTo(axX + 4.5, plateY - plateH - 7);
            ctx.closePath();
            ctx.fill();

            // GOLD horizontal plate (bottom edge aligns cleanly with plateY)
            ctx.fillStyle = C.gold;
            ctx.shadowColor = C.gold;
            ctx.shadowBlur = 10;
            ctx.fillRect(axX - plateW * 0.5, plateY - plateH, plateW, plateH);
            ctx.restore();

            // Upper-bound right annotation (two-factor breakdown)
            var ubLblA = easeOutCubic(seg(p, 0.465, 0.520));
            if (ubLblA > 0.01) {
              // Dashed leader line to plate
              ctx.save();
              ctx.globalAlpha *= ubLblA * 0.55;
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.0;
              setDashSafe(ctx, [3, 3]);
              ctx.beginPath();
              ctx.moveTo(axX + plateW * 0.5 + 2, plateY - 3);
              ctx.lineTo(536, 150);
              ctx.stroke();
              setDashSafe(ctx, []);
              ctx.restore();

              dm(ctx, '上界（无法超过）', 540, 128, {
                size: 12.5, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: ubLblA
              });
              dm(ctx, '$\\le 0.05$（尾部平移上限）', 540, 150, {
                size: 11.4, color: C.gold, align: 'left', baseline: 'middle', alpha: ubLblA
              });
              dm(ctx, '$\\times\\ \\|x_k\\|_2 = 0.50$（Cauchy–Schwarz）', 540, 172, {
                size: 11.4, color: C.emeraldBright, align: 'left', baseline: 'middle', alpha: ubLblA
              });
            }
          }

          // 3. Exact pinch contact at 0.025 (p 0.580..0.672)
          if (pinchT > 0.01) {
            // Horizontal GOLD guide at yMid
            ctx.save();
            ctx.globalAlpha *= pinchT * 0.85;
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(axX + 34, yMid);
            ctx.lineTo(534, yMid);
            ctx.stroke();
            ctx.restore();

            // GOLD impact flash on contact
            var flashP = seg(p, 0.580, 0.642);
            if (flashP > 0.005 && flashP < 0.995 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, axX, yMid, 44, flashP, { color: C.gold, sparks: 12 });
            }

            dm(ctx, '下界 = 上界 $\\Rightarrow$ 等号，无近似', 540, 220, {
              size: 12.6, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: pinchT
            });
            dm(ctx, '精确锁定：$\\rho\\|x_k\\|_2 = 0.025$', 540, 244, {
              size: 12, color: C.gold, align: 'left', baseline: 'middle', alpha: pinchT
            });
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.700..1.000): sup disappears -> +\rho||x_k||_2 -> V-curve handoff
        // =====================================================================
        if (p >= 0.700) {
          var act3EqOut = 1 - easeInOutCubic(seg(p, 0.908, 0.934));

          // 3A. Esfahani & Kuhn (2018) Hero Theorem (p 0.70..0.93)
          if (act3EqOut > 0.005) {
            var heroIn = easeOutCubic(seg(p, 0.702, 0.735));
            var glideUp = easeInOutCubic(seg(p, 0.736, 0.764));
            var heroY = lerp(192, 92, glideUp);
            var heroA = heroIn * act3EqOut * lerp(1.0, 0.88, glideUp);

            if (heroA > 0.01) {
              var thSz = lerp(19, 16.5, glideUp);
              var lhsExpr = '$\\sup_{Q}\\ \\text{CVaR}^{Q} = \\text{CVaR}^{\\hat{P}}\\ $';
              var rhsExpr = '$+\\ \\rho\\|x_k\\|_2$';
              var wL = measureExprWidth(ctx, lhsExpr, thSz, 'normal');
              var wR = measureExprWidth(ctx, rhsExpr, thSz, 'bold');
              var startX = 390 - (wL + wR) * 0.5;

              // Soft radial GOLD bloom behind the GOLD penalty term (no box)
              ctx.save();
              ctx.globalAlpha *= heroA;
              var gx = startX + wL + wR * 0.5;
              var gBloom = ctx.createRadialGradient(gx, heroY, 4, gx, heroY, 68);
              gBloom.addColorStop(0, 'rgba(247,183,49,0.22)');
              gBloom.addColorStop(1, 'rgba(247,183,49,0)');
              ctx.fillStyle = gBloom;
              ctx.beginPath();
              ctx.arc(gx, heroY, 68, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();

              dm(ctx, lhsExpr, startX, heroY, {
                size: thSz, color: C.text, align: 'left', baseline: 'middle', alpha: heroA
              });
              dm(ctx, rhsExpr, startX + wL, heroY, {
                size: thSz, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: heroA
              });

              var citeA = easeOutCubic(seg(p, 0.718, 0.748)) * act3EqOut * lerp(1.0, 0.86, glideUp);
              if (citeA > 0.01) {
                dm(ctx, 'Esfahani & Kuhn (2018)，线性损失 + 欧氏运输成本', 390, heroY + 34, {
                  size: 12.2, color: '#cbd5e1', align: 'center', baseline: 'middle', alpha: citeA
                });
              }
            }

            // 3B. Morph animation: \min \sup_Q CVaR^Q ==> \min [CVaR^{\hat{P}} + \rho||x_k||_2]
            // Fully collapsed and locked bright (>= 0.96) by p = 0.805!
            var morphStageIn = easeOutCubic(seg(p, 0.765, 0.778));
            if (morphStageIn > 0.01) {
              var mA = morphStageIn * act3EqOut;
              var morphT = easeInOutCubic(seg(p, 0.778, 0.806));
              var mY = 212;
              var mSz = 18.5;

              drawHairline(ctx, 130, 650, 158, 0.24 * mA);

              // Measure both states cleanly for smooth horizontal morph
              var pMin = '$\\min_{x_k}\\ $';
              var pSup = '$\\sup_{Q \\in \\mathcal{B}_{\\tilde{\\rho}}(\\hat{P})}\\ $';
              var pCvarQ = '$\\text{CVaR}^{Q}$';
              var pCvarP = '$[\\text{CVaR}^{\\hat{P}}\\ $';
              var pGold = '$+\\ \\rho\\|x_k\\|_2$';
              var pClose = '$]$';

              var wM = measureExprWidth(ctx, pMin, mSz, 'normal');
              var wS = measureExprWidth(ctx, pSup, mSz, 'normal');
              var wCQ = measureExprWidth(ctx, pCvarQ, mSz, 'normal');
              var wCP = measureExprWidth(ctx, pCvarP, mSz, 'normal');
              var wG = measureExprWidth(ctx, pGold, mSz, 'bold');
              var wCl = measureExprWidth(ctx, pClose, mSz, 'normal');

              var beforeStart = 390 - (wM + wS + wCQ) * 0.5;
              var afterStart = 390 - (wM + wCP + wG + wCl) * 0.5;

              // \min_{x_k} stays cleanly left of pre-morph terms, then glides during empty midpoint
              var minGlide = easeInOutCubic(seg(morphT, 0.40, 0.56));
              var minX = lerp(beforeStart, afterStart, minGlide);
              dm(ctx, pMin, minX, mY, {
                size: mSz, color: C.text, align: 'left', baseline: 'middle', alpha: mA
              });

              // Phase 1 (morphT 0.00..0.40): CRIMSON \sup_Q & CVaR^Q dissolve cleanly into GOLD disk pulse
              var preFade = 1 - easeInOutCubic(seg(morphT, 0.04, 0.40));
              if (preFade > 0.01) {
                dm(ctx, pSup, beforeStart + wM, mY, {
                  size: mSz, color: C.crimsonBright, align: 'left', baseline: 'middle', alpha: mA * preFade
                });
                dm(ctx, pCvarQ, beforeStart + wM + wS, mY, {
                  size: mSz, color: C.text, align: 'left', baseline: 'middle', alpha: mA * preFade
                });
              }

              // Mini GOLD disk pulse bridges Phase 1 -> Phase 2 cleanly at midpoint
              var diskPulse = Math.sin(clamp01(morphT) * Math.PI);
              if (diskPulse > 0.05) {
                var px = lerp(beforeStart + wM + wS * 0.5, afterStart + wM + wCP + wG * 0.5, morphT);
                ctx.save();
                ctx.globalAlpha *= mA * diskPulse * 0.88;
                ctx.strokeStyle = C.gold;
                ctx.fillStyle = 'rgba(247,183,49,0.22)';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(px, mY, 9 + 7 * diskPulse, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
              }

              // Phase 2 (morphT 0.56..1.00): [CVaR^{\hat{P}} + \rho||x_k||_2] locks bright (alpha >= 0.96)
              var postIn = easeOutCubic(seg(morphT, 0.56, 0.94));
              if (postIn > 0.01) {
                // Soft radial GOLD bloom behind +\rho||x_k||_2
                ctx.save();
                ctx.globalAlpha *= mA * postIn;
                var mGx = afterStart + wM + wCP + wG * 0.5;
                var mBloom = ctx.createRadialGradient(mGx, mY, 4, mGx, mY, 62);
                mBloom.addColorStop(0, 'rgba(247,183,49,0.24)');
                mBloom.addColorStop(1, 'rgba(247,183,49,0)');
                ctx.fillStyle = mBloom;
                ctx.beginPath();
                ctx.arc(mGx, mY, 62, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();

                dm(ctx, pCvarP, afterStart + wM, mY, {
                  size: mSz, color: C.text, align: 'left', baseline: 'middle', alpha: mA * postIn
                });
                dm(ctx, pGold, afterStart + wM + wCP, mY, {
                  size: mSz, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: mA * postIn
                });
                dm(ctx, pClose, afterStart + wM + wCP + wG, mY, {
                  size: mSz, color: C.text, align: 'left', baseline: 'middle', alpha: mA * postIn
                });
                dm(ctx, '单期：定理等式（$\\sup_Q$ 消失 $\\Rightarrow$ 单层最小化）', 390, mY + 34, {
                  size: 12.2, color: C.goldBright, align: 'center', baseline: 'middle', alpha: mA * postIn
                });
              }
            }

            // 3C. Two-period discounted expansion (p 0.822..0.934)
            var twoIn = easeOutCubic(seg(p, 0.822, 0.850));
            if (twoIn > 0.01) {
              var twoA = twoIn * act3EqOut;
              // Crisp downward GOLD arrow from single-period to two-period
              ctx.save();
              ctx.globalAlpha *= twoA;
              drawArrow(ctx, 390, 268, 390, 296, C.gold, 1.8, 7, null);
              ctx.restore();

              dm(ctx, '$+\\ \\rho\\left(\\|x_t\\|_2 + 0.80\\,\\|x_{t+1}\\|_2\\right)$', 390, 318, {
                size: 16.5, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: twoA
              });
              dm(ctx, '逐期套用 + 折扣：保守上界', 390, 350, {
                size: 11.8, color: '#cbd5e1', align: 'center', baseline: 'middle', alpha: twoA
              });
            }
          }

          // 3D. Outgoing Handoff to Scene 6 (p 0.916..1.000): 3D GOLD cone sliced into 2D V-curve y = 0.05|x|
          if (p >= 0.916) {
            drawHandoffConeToV(ctx, p);
          }
        }

        if (shakeHandle && typeof shakeHandle.restore === 'function') {
          shakeHandle.restore(ctx);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
