/**
 * Scene 61 (ID: w-sec33-02-transport-plan) — Duration: 24.0 s
 * Section 3.3.2: Wasserstein-1 距离：3 点运输问题手算 W_1 = 0.0025
 *
 * 本幕唯一使命：把 W_1 看成“运输问题的最小成本”，并逐项手算出 0.0025。
 *
 * Stage: 780 x 440, zoom = 1.0, dark #060910 full-bleed canvas, ZERO PPT boxes,
 * ZERO top title bar.
 *
 * 3-Act Structure:
 *   - Act 1 (p = 0.00..0.30, 7.2 s): 什么叫运输方案 — 3 个 CYAN 经验点与 3 个 AMBER
 *     候选点各带 1/3 概率，右侧 3x3 耦合矩阵展示行和、列和守恒。
 *   - Act 2 (p = 0.30..0.66, 8.6 s): 方案不同，成本不同 — 交叉方案 (0.0161，REJECT 样式
 *     淡出 + 呼吸帧) 对比一一对应方案 (勾股定理 0.0030 / 0.0020 / 0.0025 与右侧三段
 *     堆叠 VIOLET 成本柱)。
 *   - Act 3 (p = 0.66..1.00, 8.2 s): 取最便宜的方案 = W_1 — 逐项同步手算 0.0025，
 *     6 种配对横向条形对比取 min，一般线性规划定义，末段平滑过渡为以 (250, 225)
 *     为圆心、半径 110 px 的 GOLD 单点扰动圆 (d = 0.05)，无缝交接 §3.3.3 (s63)。
 *
 * Registers: window.SCENE_STUDIO['w-sec33-02-transport-plan']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  // Visual Bible Section 1.2 — Lifelong Color Semantics
  var C = {
    bg: '#060910',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    amber: '#f59e0b',
    amberBright: '#fcd34d',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    gold: '#f7b731',
    goldBright: '#fde68a',
    slate: '#94a3b8',
    text: '#e2e8f0',
    muted: '#64748b'
  };

  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.12,
      text: '先看左边的 $3$ 个经验样本点，它们各自带着 $\\frac{1}{3}$ 的概率质量；另一个候选分布 $Q$ 的 $3$ 个点也一样，每点各占 $\\frac{1}{3}$。'
    },
    {
      p0: 0.12, p1: 0.30,
      text: '要把经验分布搬成候选分布，就得写出一张运输方案 $\\pi_{ij}$，记录从 $\\xi_i$ 运多少概率到 $\\xi\'_j$，而且每一行的运出量与每一列的接收量都必须守恒。'
    },
    {
      p0: 0.30, p1: 0.48,
      text: '如果采用交叉运输，虽然同样满足质量守恒，但绕了远路，总搬运成本高达 $0.0161$。'
    },
    {
      p0: 0.48, p1: 0.66,
      text: '换成就近一一对应，由勾股定理算出三段路程分别只有 $0.0030$、$0.0020$ 和 $0.0025$，一下子短了不少。'
    },
    {
      p0: 0.66, p1: 0.80,
      text: '把每份概率质量乘以对应距离再相加，得到 $\\frac{1}{3}(0.0030 + 0.0020 + 0.0025) = 0.0025$。'
    },
    {
      p0: 0.80, p1: 0.92,
      text: '在全部 $6$ 种合法配对里挑出最便宜的这一个，就是 1-阶 Wasserstein 距离 $W_1$，本质上正好对应运筹学里经典的运输问题。'
    },
    {
      p0: 0.92, p1: 1.01,
      text: '换句话说，这个距离意味着平均每份概率移动了 $0.25$ 个百分点。接下来我们放大单个情景点，看看沿不同方向移动步长 $d$ 会带来多少额外损失。'
    }
  ];

  // ---------------------------------------------------------------------------
  // Exact Coordinate Geometry (xi-plane origin (260, 220), 9000 px / unit)
  // ---------------------------------------------------------------------------
  var OX = 260;
  var OY = 220;
  var SCALE = 9000;

  function toPxX(v) { return OX + v * SCALE; }
  function toPxY(v) { return OY - v * SCALE; }

  // Empirical points P_hat (CYAN) — exact handoff positions from Scene 1
  var XI = [
    { x: toPxX(-0.0200), y: toPxY(0.0100), label: '$\\xi_1$' },   // (80, 130)
    { x: toPxX(0.0000),  y: toPxY(0.0000), label: '$\\xi_2$' },   // (260, 220)
    { x: toPxX(0.0200),  y: toPxY(-0.0100), label: '$\\xi_3$' }   // (440, 310)
  ];

  // Candidate points Q (AMBER) — exact displacements 27 px / 18 px / 22.5 px
  var XIP = [
    { x: toPxX(-0.0176), y: toPxY(0.0082), label: '$\\xi\'_1$' },  // (101.6, 146.2)
    { x: toPxX(0.0016),  y: toPxY(-0.0012), label: '$\\xi\'_2$' }, // (274.4, 230.8)
    { x: toPxX(0.0220),  y: toPxY(-0.0115), label: '$\\xi\'_3$' }  // (458.0, 323.5)
  ];

  // Pythagorean callouts for 1-to-1 matching
  var PAIR_META = [
    {
      dist: 0.0030,
      segH: 40.0, // (1/3) * 0.0030 * 40000
      formula: '$\\sqrt{0.0024^2 + 0.0018^2} = 0.0030$',
      lx: 36, ly: 76, align: 'left',
      leadToX: 108, leadToY: 86
    },
    {
      dist: 0.0020,
      segH: 80.0 / 3, // (1/3) * 0.0020 * 40000 = 26.6667
      formula: '$\\sqrt{0.0016^2 + 0.0012^2} = 0.0020$',
      lx: 280, ly: 174, align: 'left',
      leadToX: 292, leadToY: 184
    },
    {
      dist: 0.0025,
      segH: 100.0 / 3, // (1/3) * 0.0025 * 40000 = 33.3333
      formula: '$\\sqrt{0.0020^2 + 0.0015^2} = 0.0025$',
      lx: 468, ly: 274, align: 'right',
      leadToX: 446, leadToY: 284
    }
  ];

  // All 6 permutation matching costs (verified exact Euclidean means, Section 3)
  var PERM_BARS = [
    { tag: '$1\\to 1\',\\,2\\to 2\',\\,3\\to 3\'$', val: 0.0025, str: '0.0025', isMin: true },
    { tag: '$1\\to 2\',\\,2\\to 1\',\\,3\\to 3\'$', val: 0.0154, str: '0.0154', isMin: false },
    { tag: '$1\\to 1\',\\,2\\to 3\',\\,3\\to 2\'$', val: 0.0161, str: '0.0161', isMin: false },
    { tag: '$1\\to 3\',\\,2\\to 1\',\\,3\\to 2\'$', val: 0.0290, str: '0.0290', isMin: false },
    { tag: '$1\\to 2\',\\,2\\to 3\',\\,3\\to 1\'$', val: 0.0303, str: '0.0303', isMin: false },
    { tag: '$1\\to 3\',\\,2\\to 2\',\\,3\\to 1\'$', val: 0.0303, str: '0.0303', isMin: false }
  ];

  // Matrix geometry (thin gridlines only, NO outer border box)
  var GRID_X = 520;
  var GRID_Y = 110;
  var CELL = 56;

  // Vertical cost bar geometry (40000 px / unit -> 0.0025 = 100 px)
  var BAR_X = 740;
  var BAR_BASE_Y = 380;
  var BAR_H = 100;
  var BAR_W = 14;

  // Closing handoff circle target (exact 0px match to §3.3.3 s63 opening)
  var BALL_CX = 250;
  var BALL_CY = 225;
  var BALL_R = 110;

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

  function quadPt(x0, y0, cx, cy, x1, y1, u) {
    var inv = 1 - u;
    return {
      x: inv * inv * x0 + 2 * inv * u * cx + u * u * x1,
      y: inv * inv * y0 + 2 * inv * u * cy + u * u * y1
    };
  }

  function quadTan(x0, y0, cx, cy, x1, y1, u) {
    return {
      dx: 2 * (1 - u) * (cx - x0) + 2 * u * (x1 - cx),
      dy: 2 * (1 - u) * (cy - y0) + 2 * u * (y1 - cy)
    };
  }

  // Borderless feathered radial dark halo (Visual Bible 1.1: allowed under text)
  function drawSoftHalo(ctx, x, y, r, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    var g = ctx.createRadialGradient(x, y, Math.max(2, r * 0.15), x, y, Math.max(18, r));
    g.addColorStop(0, 'rgba(6,9,16,' + (0.75 * alpha).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(18, r), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGlowPoint(ctx, x, y, r, fillHex, brightHex, alpha, pulse) {
    if (alpha <= 0.01) return;
    var pr = r * (1 + 0.18 * (pulse || 0));
    ctx.save();
    ctx.globalAlpha *= alpha;

    var haloR = pr * 2.8;
    var g = ctx.createRadialGradient(x, y, pr * 0.25, x, y, haloR);
    g.addColorStop(0, brightHex);
    g.addColorStop(0.45, fillHex);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.save();
    ctx.globalAlpha *= (0.34 + 0.24 * (pulse || 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, haloR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = fillHex;
    ctx.beginPath();
    ctx.arc(x, y, pr, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = brightHex;
    ctx.beginPath();
    ctx.arc(x - pr * 0.24, y - pr * 0.24, pr * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawArrowHead(ctx, tipX, tipY, ang, headLen, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - headLen * Math.cos(ang - 0.44), tipY - headLen * Math.sin(ang - 0.44));
    ctx.lineTo(tipX - headLen * Math.cos(ang + 0.44), tipY - headLen * Math.sin(ang + 0.44));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawStraightArrow(ctx, x0, y0, x1, y1, frac, color, lw, headLen, padEnd) {
    var f = clamp01(frac);
    if (f <= 0.01) return;
    var dx = x1 - x0;
    var dy = y1 - y0;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1e-3) return;
    var ux = dx / len;
    var uy = dy / len;
    var sx = x0 + ux * (padEnd || 0);
    var sy = y0 + uy * (padEnd || 0);
    var ex = x0 + ux * Math.max(padEnd || 0, (len - (padEnd || 0)) * f);
    var ey = y0 + uy * Math.max(padEnd || 0, (len - (padEnd || 0)) * f);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    if (f > 0.25) {
      drawArrowHead(ctx, ex, ey, Math.atan2(dy, dx), headLen || 6.5, color);
    }
    ctx.restore();
  }

  function drawQuadArc(ctx, x0, y0, cx, cy, x1, y1, frac, color, lw, dashed, headLen) {
    var f = clamp01(frac);
    if (f <= 0.01) return;
    var steps = 32;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    if (dashed) setDashSafe(ctx, [5, 4]);
    ctx.beginPath();
    for (var i = 0; i <= steps; i++) {
      var u = (i / steps) * f;
      var pt = quadPt(x0, y0, cx, cy, x1, y1, u);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    setDashSafe(ctx, []);
    if (f > 0.35 && headLen > 0) {
      var endPt = quadPt(x0, y0, cx, cy, x1, y1, f);
      var tan = quadTan(x0, y0, cx, cy, x1, y1, f);
      drawArrowHead(ctx, endPt.x, endPt.y, Math.atan2(tan.dy, tan.dx), headLen, color);
    }
    ctx.restore();
  }

  function drawThinCross(ctx, x, y, r, color, lw) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r, y - r);
    ctx.lineTo(x + r, y + r);
    ctx.moveTo(x + r, y - r);
    ctx.lineTo(x - r, y + r);
    ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-sec33-02-transport-plan'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        // Full-bleed dark canvas background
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

        // Uniform 780 x 440 world fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial atmosphere (Visual Bible 1.1)
        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // ---------------------------------------------------------------------
        // Timeline Envelopes (clean non-overlapping Act handoffs)
        // ---------------------------------------------------------------------
        var handoffT = easeInOutCubic(seg(p, 0.94, 0.985));
        var sceneFadeOut = 1 - easeOutCubic(seg(p, 0.935, 0.955));
        var ballReveal = easeOutCubic(seg(p, 0.962, 0.994));

        // Act 1 envelopes (matrix header & conservation sums legible by p = 0.15)
        var massTagIn = easeOutCubic(seg(p, 0.015, 0.055));
        var amberIn = easeOutCubic(seg(p, 0.03, 0.085));
        var gridIn = easeOutCubic(seg(p, 0.08, 0.135));
        var gridTitleIn = easeOutCubic(seg(p, 0.095, 0.14));
        var gridSumsIn = easeOutCubic(seg(p, 0.105, 0.15));

        // Fade per-point 1/3 badges cleanly right before Act 2b triangles enter (0.56..0.585)
        var pointMassAlpha = massTagIn * (1 - easeOutCubic(seg(p, 0.56, 0.585))) * sceneFadeOut;
        var amberMassAlpha = amberIn * (1 - easeOutCubic(seg(p, 0.56, 0.585))) * sceneFadeOut;

        // Matrix overall lifecycle: full in Act 1 & 2, dimmed in Act 3a (0.675..0.77), gone before 3b (0.78)
        var matrixExit = 1 - easeOutCubic(seg(p, 0.765, 0.782));
        var matrixDim3a = lerp(1.0, 0.55, easeOutCubic(seg(p, 0.675, 0.70)));
        var matrixAlpha = gridIn * matrixExit * matrixDim3a;
        var colSumExit = 1 - easeOutCubic(seg(p, 0.66, 0.678));

        // Act 2a: Crossing plan held at full brightness (alpha >= 0.96) through p = 0.56,
        // then cleanly fades to 0 over 0.56..0.585 before Act 2b optimal plan enters.
        var crossIn = easeOutCubic(seg(p, 0.30, 0.335));
        var crossExit = 1 - easeOutCubic(seg(p, 0.562, 0.585));
        var crossArcAlpha = crossIn * crossExit;
        var crossCostIn = easeOutCubic(seg(p, 0.37, 0.405));
        var crossRejectProg = easeOutCubic(seg(p, 0.42, 0.455));
        var crossCostAlpha = crossCostIn * crossExit;

        // Act 2b: 1-to-1 optimal plan (0.585..0.675), stays active through Act 3c until handoff (0.94)
        var pairProg = [
          easeOutCubic(seg(p, 0.585, 0.615)),
          easeOutCubic(seg(p, 0.615, 0.645)),
          easeOutCubic(seg(p, 0.645, 0.675))
        ];
        var optMatrixIn = [
          easeOutCubic(seg(p, 0.59, 0.615)),
          easeOutCubic(seg(p, 0.62, 0.645)),
          easeOutCubic(seg(p, 0.65, 0.675))
        ];
        var offDiagIn = easeOutCubic(seg(p, 0.645, 0.675));

        // Act 3a: Synchronized hand-calculation formula (0.675..0.78), stays crisp in 3b, gone before 3c (0.86)
        var eq3aEnter = easeOutCubic(seg(p, 0.675, 0.695));
        var eq3aDim = lerp(1.0, 0.88, easeOutCubic(seg(p, 0.78, 0.80)));
        var eq3aExit = 1 - easeOutCubic(seg(p, 0.848, 0.865));
        var eq3aAlpha = eq3aEnter * eq3aDim * eq3aExit;

        // Term sync pulses (Act 3a)
        var term1In = easeOutCubic(seg(p, 0.682, 0.708));
        var term2In = easeOutCubic(seg(p, 0.708, 0.734));
        var term3In = easeOutCubic(seg(p, 0.734, 0.76));
        var eqResIn = easeOutCubic(seg(p, 0.76, 0.778));
        var termPulse = [
          Math.sin(seg(p, 0.682, 0.712) * Math.PI),
          Math.sin(seg(p, 0.708, 0.738) * Math.PI),
          Math.sin(seg(p, 0.734, 0.764) * Math.PI)
        ];

        // Act 3b: 6 horizontal matching cost bars (0.78..0.86)
        var barsIn = easeOutCubic(seg(p, 0.782, 0.808));
        var barsExit = 1 - easeOutCubic(seg(p, 0.848, 0.865));
        var barsAlpha = barsIn * barsExit;

        // Act 3c: General LP definition (0.86..0.94)
        var defIn = easeOutCubic(seg(p, 0.865, 0.892));
        var defAlpha = defIn * sceneFadeOut;

        // Keep Pythagorean callouts clearly legible in Act 3b/3c, exit at 0.94
        var pythDim = lerp(1.0, 0.72, easeOutCubic(seg(p, 0.78, 0.81)));

        // =====================================================================
        // 1. LEFT HALF: xi-PLANE AXES (fades out at handoff 0.935..0.955)
        // =====================================================================
        if (sceneFadeOut > 0.01) {
          ctx.save();
          ctx.globalAlpha = sceneFadeOut;

          // Subtle coordinate axes through (260, 220)
          ctx.strokeStyle = 'rgba(148,163,184,0.22)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(34, OY);
          ctx.lineTo(466, OY);
          ctx.moveTo(OX, 404);
          ctx.lineTo(OX, 34);
          ctx.stroke();

          drawArrowHead(ctx, 468, OY, 0, 5.5, 'rgba(148,163,184,0.34)');
          drawArrowHead(ctx, OX, 32, -Math.PI * 0.5, 5.5, 'rgba(148,163,184,0.34)');

          // Subtle ticks at +-0.01, +-0.02
          ctx.strokeStyle = 'rgba(148,163,184,0.20)';
          ctx.beginPath();
          var xTicks = [-0.02, -0.01, 0.01, 0.02];
          for (var ti = 0; ti < xTicks.length; ti++) {
            var tx = toPxX(xTicks[ti]);
            ctx.moveTo(tx, OY - 3);
            ctx.lineTo(tx, OY + 3);
          }
          var yTicks = [-0.01, 0.01];
          for (var tj = 0; tj < yTicks.length; tj++) {
            var ty = toPxY(yTicks[tj]);
            ctx.moveTo(OX - 3, ty);
            ctx.lineTo(OX + 3, ty);
          }
          ctx.stroke();

          // Axis labels
          root.drawMath(ctx, '$\\Sigma_{\\text{fut}}$', 464, OY - 10, {
            size: 11, color: C.muted, align: 'right'
          });
          root.drawMath(ctx, '$\\Sigma_{\\text{put}}$', OX + 10, 40, {
            size: 11, color: C.muted, align: 'left'
          });
          ctx.restore();
        }

        // =====================================================================
        // 2. ACT 2a: CROSSING TRANSPORT PLAN ARCS (1->1', 2->3', 3->2')
        // =====================================================================
        if (crossArcAlpha > 0.01) {
          var isRejected = p >= 0.425;
          var arcColor = isRejected ? C.slate : C.violet;
          var arcDashed = isRejected;

          var cArc1 = easeOutCubic(seg(p, 0.30, 0.335));
          var cArc2 = easeOutCubic(seg(p, 0.315, 0.365));
          var cArc3 = easeOutCubic(seg(p, 0.34, 0.39));

          ctx.save();
          ctx.globalAlpha = crossArcAlpha;

          // Arc 1: 1 -> 1' (short curve)
          drawQuadArc(ctx, XI[0].x, XI[0].y, 95, 130, XIP[0].x, XIP[0].y, cArc1, arcColor, 2.2, arcDashed, 6.2);
          // Arc 2: 2 -> 3' (long upper-right sweep)
          drawQuadArc(ctx, XI[1].x, XI[1].y, 386, 204, XIP[2].x, XIP[2].y, cArc2, arcColor, 2.4, arcDashed, 7.2);
          // Arc 3: 3 -> 2' (long lower-left sweep)
          drawQuadArc(ctx, XI[2].x, XI[2].y, 318, 344, XIP[1].x, XIP[1].y, cArc3, arcColor, 2.4, arcDashed, 7.2);

          // Traveling VIOLET mass packets along the 3 crossing arcs (before rejection)
          if (p < 0.435) {
            var pktA = 1 - easeOutCubic(seg(p, 0.415, 0.435));
            var u1 = easeInOutCubic(seg(p, 0.305, 0.365));
            var u2 = easeInOutCubic(seg(p, 0.325, 0.395));
            var u3 = easeInOutCubic(seg(p, 0.35, 0.415));

            if (u1 > 0.01 && u1 < 0.99) {
              var p1 = quadPt(XI[0].x, XI[0].y, 95, 130, XIP[0].x, XIP[0].y, u1);
              drawGlowPoint(ctx, p1.x, p1.y, 4.5, C.violet, C.violetBright, pktA, 0.5);
            }
            if (u2 > 0.01 && u2 < 0.99) {
              var p2 = quadPt(XI[1].x, XI[1].y, 386, 204, XIP[2].x, XIP[2].y, u2);
              drawGlowPoint(ctx, p2.x, p2.y, 4.5, C.violet, C.violetBright, pktA, 0.5);
            }
            if (u3 > 0.01 && u3 < 0.99) {
              var p3 = quadPt(XI[2].x, XI[2].y, 318, 344, XIP[1].x, XIP[1].y, u3);
              drawGlowPoint(ctx, p3.x, p3.y, 4.5, C.violet, C.violetBright, pktA, 0.5);
            }
          }

          // Arc length labels held crisp throughout Act 2a plateau (fade out with crossArcAlpha at 0.56..0.585)
          if (cArc2 > 0.6) {
            root.drawMath(ctx, '$0.0248$', 378, 240, {
              size: 11.8, color: isRejected ? C.slate : C.violetBright, align: 'center'
            });
          }
          if (cArc3 > 0.6) {
            root.drawMath(ctx, '$0.0204$', 334, 336, {
              size: 11.8, color: isRejected ? C.slate : C.violetBright, align: 'center'
            });
          }

          ctx.restore();
        }

        // =====================================================================
        // 3. ACT 2b & ACT 3: 1-TO-1 OPTIMAL ARROWS + RIGHT-ANGLE TRIANGLES
        // =====================================================================
        if (p >= 0.58 && sceneFadeOut > 0.01) {
          for (var k = 0; k < 3; k++) {
            var pk = pairProg[k];
            if (pk <= 0.01) continue;
            var src = XI[k];
            var dst = XIP[k];
            var meta = PAIR_META[k];
            var pulseK = termPulse[k];

            ctx.save();
            ctx.globalAlpha = sceneFadeOut * pk;

            // Right-angle triangle (dashed horizontal + vertical legs at corner (dst.x, src.y))
            var triA = easeOutCubic(seg(pk, 0.15, 0.85)) * pythDim;
            if (triA > 0.01) {
              ctx.save();
              ctx.globalAlpha *= (0.72 + 0.28 * pulseK) * triA;
              ctx.strokeStyle = C.violet;
              ctx.lineWidth = 1.15;
              setDashSafe(ctx, [3, 2.5]);
              ctx.beginPath();
              ctx.moveTo(src.x, src.y);
              ctx.lineTo(dst.x, src.y);
              ctx.lineTo(dst.x, dst.y);
              ctx.stroke();
              setDashSafe(ctx, []);

              // Tiny right-angle corner square at (dst.x, src.y)
              var sq = 4.5;
              ctx.strokeStyle = 'rgba(196,181,253,0.75)';
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.moveTo(dst.x - sq, src.y);
              ctx.lineTo(dst.x - sq, src.y + sq);
              ctx.lineTo(dst.x, src.y + sq);
              ctx.stroke();
              ctx.restore();
            }

            // Short VIOLET transport arrow
            var arrowColor = pulseK > 0.08 ? C.violetBright : C.violet;
            var arrowLw = 2.1 + 1.3 * pulseK;
            drawStraightArrow(ctx, src.x, src.y, dst.x, dst.y, pk, arrowColor, arrowLw, 6.2, 6.5);

            // Subtle traveling pulse packet during Act 3a synchronization
            if (pulseK > 0.05) {
              var uSync = seg(p, 0.682 + k * 0.026, 0.708 + k * 0.026);
              var spx = lerp(src.x, dst.x, uSync);
              var spy = lerp(src.y, dst.y, uSync);
              drawGlowPoint(ctx, spx, spy, 3.8, C.violet, C.violetBright, pulseK, 0.8);
            }

            // Pythagorean distance formula + delicate leader line
            var lblIn = easeOutCubic(seg(pk, 0.35, 1.0));
            if (lblIn > 0.01) {
              ctx.save();
              ctx.globalAlpha = sceneFadeOut * lblIn * Math.max(pythDim, 0.55 + 0.45 * pulseK);

              ctx.strokeStyle = pulseK > 0.08
                ? 'rgba(196,181,253,0.72)'
                : 'rgba(167,139,250,0.34)';
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.moveTo(dst.x, src.y - 3);
              ctx.lineTo(meta.leadToX, meta.leadToY);
              ctx.stroke();

              root.drawMath(ctx, meta.formula, meta.lx, meta.ly, {
                size: 11.2,
                color: pulseK > 0.08 ? C.violetBright : C.text,
                align: meta.align
              });
              ctx.restore();
            }

            ctx.restore();
          }
        }

        // =====================================================================
        // 4. POINTS: 3 CYAN EMPIRICAL POINTS (merge -> P_hat at (240, 220))
        //    & 3 AMBER CANDIDATE POINTS
        // =====================================================================
        // AMBER points (fade in Act 1, fade out before handoff)
        if (amberIn > 0.01 && sceneFadeOut > 0.01) {
          var amberLblPos = [
            { lx: 98,  ly: 168, mx: 108, my: 168 },
            { lx: 274, ly: 254, mx: 284, my: 254 },
            { lx: 452, ly: 348, mx: 462, my: 348 }
          ];
          for (var j = 0; j < 3; j++) {
            var qj = XIP[j];
            var ap = amberLblPos[j];
            var aAlpha = amberIn * sceneFadeOut;
            drawGlowPoint(ctx, qj.x, qj.y, 7 * lerp(0.55, 1.0, amberIn), C.amber, C.amberBright, aAlpha, termPulse[j] * 0.6);

            ctx.save();
            ctx.globalAlpha = aAlpha;
            root.drawMath(ctx, qj.label, ap.lx, ap.ly, {
              size: 12.8, color: C.amberBright, align: 'right'
            });
            ctx.restore();

            if (amberMassAlpha > 0.01) {
              ctx.save();
              ctx.globalAlpha = amberMassAlpha;
              root.drawMath(ctx, '$\\frac{1}{3}$', ap.mx, ap.my, {
                size: 10.5, color: C.amber, align: 'left'
              });
              ctx.restore();
            }
          }
        }

        // CYAN points (exact opening at (80,130), (260,220), (440,310), radius 7; converge gently into (250,225) & fade)
        var cyanLblPos = [
          { lx: 68,  ly: 122, mx: 68,  my: 146 },
          { lx: 248, ly: 212, mx: 248, my: 238 },
          { lx: 428, ly: 304, mx: 428, my: 330 }
        ];
        if (handoffT < 0.96) {
          for (var i = 0; i < 3; i++) {
            var pi = XI[i];
            var cp = cyanLblPos[i];
            var cx = lerp(pi.x, BALL_CX, handoffT);
            var cy = lerp(pi.y, BALL_CY, handoffT);
            var ptR = lerp(7.0, 4.2, handoffT);
            var cA = 1 - easeOutCubic(seg(handoffT, 0.25, 0.96));
            drawGlowPoint(ctx, cx, cy, ptR, C.cyan, C.cyanBright, cA, termPulse[i] * 0.6);

            if (sceneFadeOut > 0.01) {
              ctx.save();
              ctx.globalAlpha = sceneFadeOut;
              root.drawMath(ctx, pi.label, cp.lx, cp.ly, {
                size: 12.8, color: C.cyanBright, align: 'right'
              });
              ctx.restore();
            }

            if (pointMassAlpha > 0.01) {
              ctx.save();
              ctx.globalAlpha = pointMassAlpha;
              root.drawMath(ctx, '$\\frac{1}{3}$', cp.mx, cp.my, {
                size: 10.5, color: C.cyan, align: 'right'
              });
              ctx.restore();
            }
          }
        }

        // =====================================================================
        // 5. RIGHT HALF — ACT 1 & ACT 2: 3x3 COUPLING MATRIX (NO OUTER BOX!)
        // =====================================================================
        if (matrixAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = matrixAlpha;

          // Definition above grid
          if (gridTitleIn > 0.01) {
            ctx.save();
            ctx.globalAlpha *= gridTitleIn;
            root.drawMath(ctx, '$\\pi_{ij}$ = 从 $\\xi_i$ 运到 $\\xi\'_j$ 的概率质量', 488, 48, {
              size: 12.5, color: C.text, align: 'left'
            });
            ctx.restore();
          }

          // Column headers (AMBER xi'_j)
          for (var c = 0; c < 3; c++) {
            var colCx = GRID_X + c * CELL + CELL * 0.5;
            root.drawMath(ctx, XIP[c].label, colCx, GRID_Y - 16, {
              size: 13, color: C.amberBright, align: 'center'
            });
          }

          // Row headers (CYAN xi_i)
          for (var r = 0; r < 3; r++) {
            var rowCy = GRID_Y + r * CELL + CELL * 0.5;
            root.drawMath(ctx, XI[r].label, GRID_X - 10, rowCy, {
              size: 13, color: C.cyanBright, align: 'right', baseline: 'middle'
            });
          }

          // Interior thin gridlines ONLY (zero outer rectangle border!)
          ctx.strokeStyle = 'rgba(148,163,184,0.28)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          for (var g = 1; g <= 2; g++) {
            // Vertical interior divider
            ctx.moveTo(GRID_X + g * CELL, GRID_Y + 2);
            ctx.lineTo(GRID_X + g * CELL, GRID_Y + 3 * CELL - 2);
            // Horizontal interior divider
            ctx.moveTo(GRID_X + 2, GRID_Y + g * CELL);
            ctx.lineTo(GRID_X + 3 * CELL - 2, GRID_Y + g * CELL);
          }
          ctx.stroke();

          // Row sums (= 1/3) and column sums (= 1/3)
          if (gridSumsIn > 0.01) {
            ctx.save();
            ctx.globalAlpha *= gridSumsIn;
            root.drawMath(ctx, '行和', GRID_X + 3 * CELL + 20, GRID_Y - 16, {
              size: 10.5, color: C.muted, align: 'center'
            });
            for (var rs = 0; rs < 3; rs++) {
              root.drawMath(ctx, '$=\\frac{1}{3}$', GRID_X + 3 * CELL + 6, GRID_Y + rs * CELL + CELL * 0.5, {
                size: 11.2, color: C.muted, align: 'left', baseline: 'middle'
              });
            }
            if (colSumExit > 0.01) {
              ctx.save();
              ctx.globalAlpha *= colSumExit;
              root.drawMath(ctx, '列和', GRID_X - 10, GRID_Y + 3 * CELL + 18, {
                size: 10.5, color: C.muted, align: 'right', baseline: 'middle'
              });
              for (var cs = 0; cs < 3; cs++) {
                root.drawMath(ctx, '$=\\frac{1}{3}$', GRID_X + cs * CELL + CELL * 0.5, GRID_Y + 3 * CELL + 18, {
                  size: 11.2, color: C.muted, align: 'center', baseline: 'middle'
                });
              }
              ctx.restore();
            }
            ctx.restore();
          }

          // Act 2a Matrix entries for Crossing Plan: (0,0), (1,2), (2,1) — full brightness through p = 0.56
          if (p >= 0.30 && p < 0.588) {
            var crossCells = [
              { r: 0, c: 0, prog: easeOutCubic(seg(p, 0.31, 0.34)) },
              { r: 1, c: 2, prog: easeOutCubic(seg(p, 0.33, 0.365)) },
              { r: 2, c: 1, prog: easeOutCubic(seg(p, 0.355, 0.39)) }
            ];
            var cCellAlpha = crossExit;
            var cIsRej = p >= 0.425;
            for (var cc = 0; cc < crossCells.length; cc++) {
              var item = crossCells[cc];
              if (item.prog <= 0.01) continue;
              var ccx = GRID_X + item.c * CELL + CELL * 0.5;
              var ccy = GRID_Y + item.r * CELL + CELL * 0.5;

              ctx.save();
              ctx.globalAlpha *= item.prog * cCellAlpha;
              ctx.fillStyle = cIsRej ? 'rgba(148,163,184,0.16)' : 'rgba(167,139,250,0.20)';
              ctx.fillRect(GRID_X + item.c * CELL + 4, GRID_Y + item.r * CELL + 4, CELL - 8, CELL - 8);
              root.drawMath(ctx, '$\\frac{1}{3}$', ccx, ccy, {
                size: 14, color: cIsRej ? C.slate : C.violetBright, align: 'center', baseline: 'middle'
              });
              ctx.restore();
            }
          }

          // Act 2b Matrix entries for 1-to-1 Optimal Plan: diagonal (0,0), (1,1), (2,2) + off-diag 0
          if (p >= 0.585) {
            for (var mr = 0; mr < 3; mr++) {
              for (var mc = 0; mc < 3; mc++) {
                var mcx = GRID_X + mc * CELL + CELL * 0.5;
                var mcy = GRID_Y + mr * CELL + CELL * 0.5;
                if (mr === mc) {
                  var dProg = optMatrixIn[mr];
                  if (dProg <= 0.01) continue;
                  var dPulse = termPulse[mr];
                  ctx.save();
                  ctx.globalAlpha *= dProg;
                  ctx.fillStyle = 'rgba(167,139,250,' + (0.16 + 0.18 * dPulse).toFixed(3) + ')';
                  ctx.fillRect(GRID_X + mc * CELL + 4, GRID_Y + mr * CELL + 4, CELL - 8, CELL - 8);
                  root.drawMath(ctx, '$\\frac{1}{3}$', mcx, mcy, {
                    size: 14, color: C.violetBright, align: 'center', baseline: 'middle'
                  });
                  ctx.restore();
                } else if (offDiagIn > 0.01) {
                  ctx.save();
                  ctx.globalAlpha *= offDiagIn * 0.45;
                  root.drawMath(ctx, '$0$', mcx, mcy, {
                    size: 12, color: C.muted, align: 'center', baseline: 'middle'
                  });
                  ctx.restore();
                }
              }
            }
          }

          ctx.restore();
        }

        // =====================================================================
        // 6. ACT 2a CROSSING COST READOUT (REJECT style: crisp SLATE + strikethrough + x)
        // =====================================================================
        if (crossCostAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = crossCostAlpha;
          root.drawMath(ctx, '交叉方案成本（路程偏长，否决）', 488, 332, {
            size: 11.8, color: C.slate, align: 'left'
          });
          var cMetrics = root.drawMath(ctx, '$\\frac{1}{3}(0.0030 + 0.0248 + 0.0204) = 0.0161$', 488, 362, {
            size: 12.2, color: C.slate, align: 'left'
          });
          if (crossRejectProg > 0.01) {
            var lineW = (cMetrics && cMetrics.width ? cMetrics.width : 240) * crossRejectProg;
            ctx.strokeStyle = 'rgba(148,163,184,0.88)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(486, 358);
            ctx.lineTo(486 + lineW, 358);
            ctx.stroke();

            if (crossRejectProg > 0.7) {
              var xMarkA = seg(crossRejectProg, 0.7, 1.0);
              ctx.save();
              ctx.globalAlpha *= xMarkA;
              drawThinCross(ctx, Math.min(754, 488 + (cMetrics ? cMetrics.width : 240) + 12), 358, 5.2, C.slate, 1.7);
              ctx.restore();
            }
          }
          ctx.restore();
        }

        // =====================================================================
        // 7. ACT 3a: SYNCHRONIZED HAND-CALCULATION FORMULA
        //    W_1(P_hat, Q) = 1/3 * 0.0030 + 1/3 * 0.0020 + 1/3 * 0.0025 = 0.0025
        // =====================================================================
        if (eq3aAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = eq3aAlpha;

          var eqX = 486;
          var eqY1 = 326;
          var eqY2 = 368;

          // Line 1: W_1(P_hat, Q) = [term1] [+ term2]
          var mPre = root.drawMath(ctx, '$W_1(\\hat{P}, Q) =$', eqX, eqY1, {
            size: 13.5, color: C.text, align: 'left'
          });
          var curX = eqX + (mPre ? mPre.width : 78) + 4;

          if (term1In > 0.01) {
            ctx.save();
            ctx.globalAlpha *= term1In;
            var mT1 = root.drawMath(ctx, '$\\frac{1}{3}\\times 0.0030$', curX, eqY1, {
              size: 13.5, color: termPulse[0] > 0.08 ? C.violetBright : C.text, align: 'left'
            });
            curX += (mT1 ? mT1.width : 66) + 3;
            ctx.restore();
          }

          if (term2In > 0.01) {
            ctx.save();
            ctx.globalAlpha *= term2In;
            root.drawMath(ctx, '$+\\,\\frac{1}{3}\\times 0.0020$', curX, eqY1, {
              size: 13.5, color: termPulse[1] > 0.08 ? C.violetBright : C.text, align: 'left'
            });
            ctx.restore();
          }

          // Line 2: [+ 1/3 * 0.0025] [= 0.0025]
          var curX2 = eqX + 48;
          if (term3In > 0.01) {
            ctx.save();
            ctx.globalAlpha *= term3In;
            var mT3 = root.drawMath(ctx, '$+\\,\\frac{1}{3}\\times 0.0025$', curX2, eqY2, {
              size: 13.5, color: termPulse[2] > 0.08 ? C.violetBright : C.text, align: 'left'
            });
            curX2 += (mT3 ? mT3.width : 78) + 4;
            ctx.restore();
          }

          if (eqResIn > 0.01) {
            ctx.save();
            ctx.globalAlpha *= eqResIn;
            var mEq = root.drawMath(ctx, '$=$', curX2, eqY2, {
              size: 14, color: C.text, align: 'left'
            });
            var resX = curX2 + (mEq ? mEq.width : 12) + 4;
            root.drawMath(ctx, '$0.0025$', resX, eqY2, {
              size: 15.5, color: C.violetBright, align: 'left', weight: 'bold'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // 8. ACT 3b: 6 HORIZONTAL BARS FOR ALL 6 PERMUTATION MATCHINGS
        // =====================================================================
        if (barsAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = barsAlpha;

          root.drawMath(ctx, '6 种配对方案成本', 486, 44, {
            size: 12.5, color: C.text, align: 'left'
          });
          root.drawMath(ctx, '记号 $i\\to j\'$ 表示 $\\xi_i \\to \\xi\'_j$', 486, 66, {
            size: 10.6, color: C.slate, align: 'left'
          });

          var barStartX = 592;
          var maxBarW = 84;
          var maxVal = 0.0303;
          var minGlow = 0.5 + 0.5 * Math.sin((p - 0.78) * 55);

          for (var b = 0; b < PERM_BARS.length; b++) {
            var itemB = PERM_BARS[b];
            var rowY = 94 + b * 31;
            var rowIn = easeOutCubic(seg(p, 0.784 + b * 0.005, 0.804 + b * 0.005));
            var bw = Math.max(8, (itemB.val / maxVal) * maxBarW) * rowIn;

            // Explicit permutation mapping tag on left
            root.drawMath(ctx, itemB.tag, barStartX - 7, rowY, {
              size: 9.8,
              color: itemB.isMin ? C.violetBright : C.slate,
              align: 'right',
              baseline: 'middle'
            });

            // Horizontal bar (flat rectangle, zero border card)
            if (itemB.isMin) {
              ctx.save();
              ctx.shadowColor = 'rgba(167,139,250,0.75)';
              ctx.shadowBlur = 8 + 7 * minGlow;
              ctx.fillStyle = C.violetBright;
              ctx.fillRect(barStartX, rowY - 5, bw, 10);
              ctx.restore();
            } else {
              ctx.fillStyle = 'rgba(100,116,139,0.48)';
              ctx.fillRect(barStartX, rowY - 4.5, bw, 9);
            }

            // Numeric label to right of bar
            if (rowIn > 0.35) {
              var lblStr = itemB.isMin ? ('$' + itemB.str + '$  $\\min$') : ('$' + itemB.str + '$');
              root.drawMath(ctx, lblStr, barStartX + bw + 6, rowY, {
                size: itemB.isMin ? 11.8 : 10.8,
                color: itemB.isMin ? C.violetBright : C.slate,
                align: 'left',
                baseline: 'middle',
                weight: itemB.isMin ? 'bold' : 'normal'
              });
            }
          }

          ctx.restore();
        }

        // =====================================================================
        // 9. ACT 3c: GENERAL LINEAR PROGRAMMING DEFINITION OF W_1
        // =====================================================================
        if (defAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = defAlpha;

          root.drawMath(
            ctx,
            '$W_1(\\hat{P}, Q) = \\min_{\\pi \\ge 0} \\sum_{i,j} \\pi_{ij} \\|\\xi_i - \\xi\'_j\\|_2$',
            488, 152,
            { size: 13.8, color: C.text, align: 'left' }
          );

          root.drawMath(
            ctx,
            '行和 $= \\frac{1}{S}$，列和 $= q_j$',
            488, 206,
            { size: 12.8, color: C.muted, align: 'left' }
          );

          root.drawMath(
            ctx,
            '运输问题（线性规划）',
            488, 238,
            { size: 13.0, color: C.violetBright, align: 'left' }
          );

          ctx.restore();
        }

        // =====================================================================
        // 10. RIGHT-EDGE STACKED VIOLET COST BAR -> DETACH & FLY HANDOFF
        // =====================================================================
        var barVisible = p >= 0.585;
        if (barVisible) {
          var s1 = pairProg[0];
          var s2 = pairProg[1];
          var s3 = pairProg[2];

          if (handoffT <= 0.001) {
            // Standing stacked cost bar at (740, 380), height 100 px (40000 px / unit)
            var h1 = PAIR_META[0].segH * s1;
            var h2 = PAIR_META[1].segH * s2;
            var h3 = PAIR_META[2].segH * s3;
            var totH = h1 + h2 + h3;

            // Subtle baseline tick
            ctx.save();
            ctx.strokeStyle = 'rgba(148,163,184,0.38)';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(BAR_X - 11, BAR_BASE_Y);
            ctx.lineTo(BAR_X + 11, BAR_BASE_Y);
            ctx.stroke();

            // Segment 1 (bottom, 40.0 px)
            if (h1 > 0.5) {
              ctx.fillStyle = termPulse[0] > 0.08 ? C.violetBright : 'rgba(167,139,250,0.82)';
              ctx.fillRect(BAR_X - BAR_W * 0.5, BAR_BASE_Y - h1, BAR_W, h1);
            }
            // Segment 2 (middle, 26.67 px)
            if (h2 > 0.5) {
              ctx.fillStyle = termPulse[1] > 0.08 ? C.violetBright : 'rgba(167,139,250,0.92)';
              ctx.fillRect(BAR_X - BAR_W * 0.5, BAR_BASE_Y - h1 - h2, BAR_W, h2);
            }
            // Segment 3 (top, 33.33 px)
            if (h3 > 0.5) {
              ctx.fillStyle = termPulse[2] > 0.08 ? C.violetBright : C.violetBright;
              ctx.fillRect(BAR_X - BAR_W * 0.5, BAR_BASE_Y - h1 - h2 - h3, BAR_W, h3);
            }

            // Crisp dark dividers between the 3 stacked segments
            ctx.strokeStyle = C.bg;
            ctx.lineWidth = 1.2;
            if (h2 > 0.5) {
              ctx.beginPath();
              ctx.moveTo(BAR_X - BAR_W * 0.5, BAR_BASE_Y - h1);
              ctx.lineTo(BAR_X + BAR_W * 0.5, BAR_BASE_Y - h1);
              ctx.stroke();
            }
            if (h3 > 0.5) {
              ctx.beginPath();
              ctx.moveTo(BAR_X - BAR_W * 0.5, BAR_BASE_Y - h1 - h2);
              ctx.lineTo(BAR_X + BAR_W * 0.5, BAR_BASE_Y - h1 - h2);
              ctx.stroke();
            }

            // Bar caption & top total value
            if (s1 > 0.3) {
              root.drawMath(ctx, '成本', BAR_X, BAR_BASE_Y + 16, {
                size: 10.5, color: C.muted, align: 'center'
              });
            }
            if (s3 > 0.7) {
              var topA = seg(s3, 0.7, 1.0);
              ctx.save();
              ctx.globalAlpha = topA;
              root.drawMath(ctx, '$0.0025$', BAR_X, BAR_BASE_Y - totH - 10, {
                size: 11.2, color: C.violetBright, align: 'center'
              });
              ctx.restore();
            }

            // Impact flash on cost bar completion (Act 3a final = 0.0025)
            var flashP = seg(p, 0.76, 0.795);
            if (flashP > 0.01 && flashP < 0.99 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, BAR_X, BAR_BASE_Y - BAR_H, 28, flashP, {
                color: C.violet, sparks: 8
              });
            }

            ctx.restore();
          } else {
            // Handoff morph (0.94..1.00) — Scheme B §3.3.2 -> §3.3.3 (s63):
            // VIOLET cost bar fades cleanly while a single-point GOLD perturbation
            // circle centered at (250, 225) with radius 110 px + dashed Q3 radius +
            // "$d = 0.05$" sweeps into exact 0px alignment with s63 opening frame!
            var barFade = 1 - easeOutCubic(seg(p, 0.94, 0.962));
            if (barFade > 0.01) {
              ctx.save();
              ctx.globalAlpha = barFade;
              ctx.fillStyle = C.violetBright;
              ctx.fillRect(BAR_X - BAR_W * 0.5, BAR_BASE_Y - BAR_H, BAR_W, BAR_H);
              ctx.restore();
            }

            // GOLD single-point perturbation disk centered at (250, 225), r = 110 px
            var diskAppear = easeOutCubic(seg(p, 0.945, 0.988));
            if (diskAppear > 0.01) {
              ctx.save();
              var sweep = Math.PI * 2 * diskAppear;

              // Subtle interior radial glow (exact match to s63 opening)
              var diskGrad = ctx.createRadialGradient(BALL_CX, BALL_CY, 4, BALL_CX, BALL_CY, BALL_R);
              diskGrad.addColorStop(0, 'rgba(247,183,49,' + (0.11 * diskAppear).toFixed(3) + ')');
              diskGrad.addColorStop(0.75, 'rgba(247,183,49,' + (0.055 * diskAppear).toFixed(3) + ')');
              diskGrad.addColorStop(1, 'rgba(247,183,49,' + (0.02 * diskAppear).toFixed(3) + ')');
              ctx.fillStyle = diskGrad;
              ctx.beginPath();
              ctx.arc(BALL_CX, BALL_CY, BALL_R, 0, Math.PI * 2);
              ctx.fill();

              // Outer GOLD ring
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.9;
              ctx.beginPath();
              ctx.arc(BALL_CX, BALL_CY, BALL_R, 0, sweep);
              ctx.stroke();

              // Dashed Q3 radius indicator at +135 deg (exact match to s63 opening)
              var rRadAng = 0.75 * Math.PI;
              var rGrow = easeOutCubic(seg(p, 0.952, 0.985));
              var rEndX = BALL_CX + BALL_R * rGrow * Math.cos(rRadAng);
              var rEndY = BALL_CY + BALL_R * rGrow * Math.sin(rRadAng);
              setDashSafe(ctx, [4, 4]);
              ctx.strokeStyle = 'rgba(247,183,49,' + (0.58 * diskAppear).toFixed(3) + ')';
              ctx.lineWidth = 1.25;
              ctx.beginPath();
              ctx.moveTo(BALL_CX, BALL_CY);
              ctx.lineTo(rEndX, rEndY);
              ctx.stroke();
              setDashSafe(ctx, []);

              // Center origin dot
              ctx.fillStyle = C.goldBright;
              ctx.beginPath();
              ctx.arc(BALL_CX, BALL_CY, 2.8, 0, Math.PI * 2);
              ctx.fill();

              // Radius label d = 0.05 at exact s63 coordinates (cx - 0.76*R, cy + 0.88*R)
              if (ballReveal > 0.25) {
                var lblH = easeOutCubic(seg(ballReveal, 0.25, 1.0));
                var dLblX = BALL_CX - 0.76 * BALL_R;
                var dLblY = BALL_CY + 0.88 * BALL_R;
                ctx.save();
                ctx.globalAlpha = lblH;
                drawSoftHalo(ctx, dLblX - 24, dLblY, 28, lblH * 0.75);
                root.drawMath(ctx, '$d = 0.05$', dLblX, dLblY, {
                  size: 13.5, color: C.goldBright, align: 'right', baseline: 'middle'
                });
                ctx.restore();
              }

              ctx.restore();
            }
          }
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
