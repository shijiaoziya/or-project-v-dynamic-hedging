/**
 * Scene 56 (#w-wasserstein-concepts): Wasserstein 分布球与核心数学量定义
 * Section 3.3 Opening Concept Foundation — 5-Act, 30.0s 3Blue1Brown OR Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.20): Empirical Distribution P_hat & Unknown True Distribution Q
 *   - 2D return space (Sigma^fut, Sigma^put) with 300 glowing cyan empirical scenario dots
 *     (equal probability mass 1/300 -> P_hat = (1/300) sum_{s=1}^{300} delta_{xi^(s)}).
 *   - Translucent amber cloud Q shifts left-down into worse joint tail, posing the metric question.
 *
 * Act 2 (p = 0.20..0.44): 1-Wasserstein Optimal Transport Distance W_1(P_hat, Q)
 *   - 3-point discrete numerical micro-example: p_1, p_2, p_3 (mass m_i = 1/3) transported along
 *     exact-scale Euclidean optimal arrows (d_1=0.0030, d_2=0.0020, d_3=0.0025) to q_1, q_2, q_3.
 *   - Animated mass packets glide along the 3 vectors with live running arithmetic:
 *     W_1(P_hat, Q) = inf_pi sum_{i,j} pi_{ij} ||xi_i - xi'_j||_2 = (1/3)(0.0030+0.0020+0.0025) = 0.0025.
 *
 * Act 3 (p = 0.44..0.64): Wasserstein Ambiguity Ball B_{tilde_rho}(P_hat) & Effective Tail Radius rho = 0.05
 *   - 3-point example collapses smoothly left into center P_hat; luminous spherical boundary
 *     B_{tilde_rho}(P_hat) = {Q : W_1(P_hat, Q) <= tilde_rho} (tilde_rho = 0.0025) expands,
 *     contrasting admissible Q_1, Q_2 inside vs rejected Q_out outside.
 *   - Visual CVaR_0.95 tail-probability strip (1 - beta = 5%) magnifies transport budget by 20x:
 *     rho = tilde_rho / (1 - beta) = 20 * 0.0025 = 0.05.
 *
 * Act 4 (p = 0.64..0.82): Position Vector x_k in R^2 & Adversarial Perturbation Vector delta in R^2
 *   - Clean 2D (fut, put) vector plane: x_k = (-0.40, +0.30)^T (||x_k||_2 = 0.50, 3-4-5 right triangle).
 *   - Adversarial perturbation vector delta = (delta_fut, delta_put)^T shifting Sigma -> Sigma - delta^T,
 *     algebraically expanding additional portfolio loss into the inner product Delta L = delta^T x_k.
 *
 * Act 5 (p = 0.82..1.00): Two Concrete 2D Numerical Comparisons & Strong Duality Bridge
 *   - On the radius-rho = 0.05 disk:
 *     (1) Orthogonal delta_bot = (+0.03, +0.04)^T (90 deg): delta_bot^T x_k = 0.0000;
 *     (2) Aligned delta* = (-0.04, +0.03)^T (0 deg): (delta*)^T x_k = +0.0250 (drawImpactFlash + shake).
 *   - Closing handoff bridge into Scene 39 (s55_w-wasserstein-duality.js).
 *
 * Registers: window.SCENE_STUDIO['w-wasserstein-concepts']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 30.0;

  var C = {
    bg: '#060910',
    pillBg: 'rgba(6,9,16,0.88)',
    grid: 'rgba(148,163,184,0.085)',
    axis: 'rgba(148,163,184,0.50)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    blue: '#38bdf8',
    blueBright: '#7dd3fc',
    amber: '#f59e0b',
    gold: '#f7b731',
    goldBright: '#fde68a',
    goldPure: '#fef08a',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    emerald: '#34d399',
    purple: '#a78bfa',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.10,
      text: '二维收益空间 $(\\Sigma^{\\text{fut}}, \\Sigma^{\\text{put}})$ 中，$300$ 个历史情景各具等概率质量 $\\frac{1}{300}$，构成经验分布 $\\hat{P} = \\frac{1}{300}\\sum_{s=1}^{300}\\delta_{\\xi^{(s)}}$。'
    },
    {
      p0: 0.10, p1: 0.20,
      text: '真实未来分布 $Q$ 往往相对有限历史样本发生尾部偏移——如何用严谨的数学指标度量分布 $\\hat{P}$ 与 $Q$ 之间的距离？'
    },
    {
      p0: 0.20, p1: 0.285,
      text: '引入 $1$-阶 Wasserstein 最优传输距离 $W_1(\\hat{P}, Q) = \\inf_{\\pi} \\sum_{i,j} \\pi_{ij}\\|\\xi_i - {\\xi\'}_j\\|_2$：以微型 $3$ 点离散分布为例，每点承载质量 $\\frac{1}{3}$。'
    },
    {
      p0: 0.285, p1: 0.44,
      text: '沿最优耦合方案 $\\pi^*$ 传输三份概率质量，逐项累加得精确距离 $W_1(\\hat{P}, Q) = \\frac{1}{3}(0.0030 + 0.0020 + 0.0025) = 0.0025$。'
    },
    {
      p0: 0.44, p1: 0.50,
      text: '以 $\\hat{P}$ 为球心、$\\tilde{\\rho} = 0.0025$ 为半径构造 Wasserstein 分布球 $\\mathcal{B}_{\\tilde{\\rho}}(\\hat{P})$：球内分布 $Q_1, Q_2$ 被纳入防御，球外 $Q_{\\text{out}}$ 被排除。'
    },
    {
      p0: 0.50, p1: 0.64,
      text: '由于 $\\text{CVaR}_{0.95}$ 仅聚焦最差 $1-\\beta = 5\\%$ 尾部情景，全分布预算集中于尾部放大 $20$ 倍，得到有效鲁棒半径 $\\rho = \\frac{\\tilde{\\rho}}{1-\\beta} = 0.05$。'
    },
    {
      p0: 0.64, p1: 0.73,
      text: '转入二维向量平面：定义持仓向量 $x_k = (-0.40, +0.30)^\\top$（做空 $40\\%$ 期货、买入 $30\\%$ 认沽），其欧氏范数为 $\\|x_k\\|_2 = 0.50$。'
    },
    {
      p0: 0.73, p1: 0.82,
      text: '设对抗偏移向量 $\\delta = (\\delta_{\\text{fut}}, \\delta_{\\text{put}})^\\top$ 使情景收益恶化为 $\\Sigma - \\delta^\\top$，组合额外损失恰好展开为内积 $\\Delta L = \\delta^\\top x_k$。'
    },
    {
      p0: 0.82, p1: 0.91,
      text: '在半径 $\\rho = 0.05$ 的偏移圆盘上对比：正交偏移 $\\delta_\\bot = (+0.03, +0.04)^\\top$（$90°$）满足 $\\delta_\\bot^\\top x_k = 0.0000$，不造成额外损失。'
    },
    {
      p0: 0.91, p1: 1.01,
      text: '同向偏移 $\\delta^* = (-0.04, +0.03)^\\top$（$0°$）触发最大额外损失 $(\\delta^*)^\\top x_k = +0.0250 = +\\rho\\|x_k\\|_2$；下一幕将对无穷维分布球严格证明强对偶上界。'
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

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 4, w * 0.5, h * 0.5);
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

  function drawMathBare(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 12.5;
    var align = o.align || 'center';
    var baseline = o.baseline || 'middle';
    var color = o.color || C.text;

    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= clamp01(o.alpha);

    if (o.softBackdrop) {
      var wEst = sz * 2.8;
      var hEst = sz * 1.32;
      if (typeof root.measureMath === 'function') {
        var m = root.measureMath(ctx, expr, { size: sz, weight: o.weight || 'normal' });
        if (m && typeof m.width === 'number' && isFinite(m.width)) {
          wEst = m.width;
          if (typeof m.height === 'number' && isFinite(m.height) && m.height > 0) {
            hEst = Math.max(hEst, m.height);
          }
        }
      }
      var padX = o.padX !== undefined ? o.padX : 5;
      var padY = o.padY !== undefined ? o.padY : 3;
      var bx = align === 'left'
        ? x - padX
        : (align === 'right' ? x - wEst - padX : x - wEst * 0.5 - padX);
      var by = baseline === 'top'
        ? y - padY
        : (baseline === 'bottom' ? y - hEst - padY : y - hEst * 0.5 - padY);
      ctx.fillStyle = o.backdropColor || C.pillBg;
      roundRectPath(ctx, bx, by, wEst + padX * 2, hEst + padY * 2, 5);
      ctx.fill();
    }

    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, {
        size: sz,
        color: color,
        align: align,
        baseline: baseline,
        weight: o.weight || 'normal'
      });
    } else {
      ctx.font = (o.weight === 'bold' ? '700 ' : '600 ') + sz + 'px ' + SANS;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = baseline;
      ctx.fillText(String(expr).replace(/[$\\{}]/g, ''), x, y);
    }
    ctx.restore();
  }

  function drawLabel(ctx, text, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 12;
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= clamp01(o.alpha);
    ctx.font = (o.weight || '600') + ' ' + sz + 'px ' + SANS;
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth, headLen, glowColor) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 8, len * 0.42);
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
    ctx.lineWidth = lineWidth || 1.8;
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

  function drawHairline(ctx, x1, x2, y, colorRgba) {
    ctx.save();
    var grad = ctx.createLinearGradient(x1, y, x2, y);
    grad.addColorStop(0, 'rgba(148,163,184,0)');
    grad.addColorStop(0.18, colorRgba || 'rgba(148,163,184,0.38)');
    grad.addColorStop(0.82, colorRgba || 'rgba(148,163,184,0.38)');
    grad.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.1);
    g.addColorStop(0, color);
    g.addColorStop(0.45, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha !== undefined ? haloAlpha : 0.42);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Deterministic 300-Scenario Cloud Generator (Act 1)
  // ---------------------------------------------------------------------------
  function buildScenarioCloud() {
    var seed = 20260331;
    function rand() {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function randn() {
      var u1 = Math.max(1e-7, rand());
      var u2 = rand();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }

    var pts = [];
    var corr = -0.68;
    var sPerp = Math.sqrt(1 - corr * corr);
    for (var i = 0; i < 300; i++) {
      var z1 = randn();
      var z2 = randn();
      // Slightly fat-tailed joint return sample (fut, put)
      var tailBoost = (i % 19 === 0) ? 1.48 : 1.0;
      var uFut = (z1 * 0.42 + 0.08) * tailBoost;
      var uPut = ((corr * z1 + sPerp * z2) * 0.40 + 0.10) * tailBoost;
      // Clamp cleanly inside normalized [-1.25, 1.25] plotting window
      uFut = Math.max(-1.18, Math.min(1.18, uFut));
      uPut = Math.max(-1.12, Math.min(1.18, uPut));
      pts.push({
        u: uFut,
        v: uPut,
        delay: (i / 300) * 0.65,
        r: 1.8 + (i % 3) * 0.42
      });
    }
    // Pin index 42 as a clear highlighted representative scenario xi^(s)
    pts[42].u = 0.56;
    pts[42].v = -0.32;
    pts[42].r = 3.2;
    return pts;
  }

  // ---------------------------------------------------------------------------
  // Act 2 Exact-Scale 3-Point Optimal Transport Geometry
  // Scale: 60000 px per unit -> 0.0030 = 180px, 0.0020 = 120px, 0.0025 = 150px
  // ---------------------------------------------------------------------------
  var OT_PAIRS = [
    {
      px: 142, py: 126,
      qx: 314, qy: 73, // dx=172, dy=-53 => 179.98px (0.0030)
      dVal: 0.0030,
      termVal: 0.00100,
      pLabel: '$p_1$',
      qLabel: '$q_1$',
      dLabel: '$d_1 = 0.0030$',
      lblX: 224, lblY: 82,
      t0: 0.208, t1: 0.238
    },
    {
      px: 158, py: 226,
      qx: 276, qy: 248, // dx=118, dy=22 => 120.03px (0.0020)
      dVal: 0.0020,
      termVal: 0.00067,
      pLabel: '$p_2$',
      qLabel: '$q_2$',
      dLabel: '$d_2 = 0.0020$',
      lblX: 218, lblY: 215,
      t0: 0.234, t1: 0.264
    },
    {
      px: 148, py: 320,
      qx: 292, qy: 362, // dx=144, dy=42 => 150.00px (0.0025)
      dVal: 0.0025,
      termVal: 0.00083,
      pLabel: '$p_3$',
      qLabel: '$q_3$',
      dLabel: '$d_3 = 0.0025$',
      lblX: 224, lblY: 322,
      t0: 0.260, t1: 0.288
    }
  ];

  // ---------------------------------------------------------------------------
  // Act 4 & 5 Exact 2D Vector Constants
  // x_k = (-0.40, +0.30)^T, ||x_k||_2 = 0.50 (exact 3-4-5 right triangle)
  // delta_bot = (+0.03, +0.04)^T (||delta_bot||_2 = 0.05, 90 deg, dot = 0.0000)
  // delta*    = (-0.04, +0.03)^T (||delta*||_2    = 0.05,  0 deg, dot = +0.0250)
  // ---------------------------------------------------------------------------
  var XK_FUT = -0.40;
  var XK_PUT = 0.30;
  var XK_NORM = 0.50;
  var RHO_EFF = 0.05;

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-wasserstein-concepts'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var cloudPts = buildScenarioCloud();

    return factory(el, {
      title: 'Wasserstein 分布球与核心数学量定义',
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Sync documentary subtitle bar (automatically hidden during mute-exam)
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

        // Uniform 780x440 full-bleed world fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle deep-space radial atmosphere
        var bgGrad = ctx.createRadialGradient(340, 220, 40, 340, 220, 470);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Impact shake only on Act 5 collinear lock (p = 0.902..0.938)
        var pAct5Flash = seg(p, 0.902, 0.942);
        var shake = null;
        if (pAct5Flash > 0.001 && pAct5Flash < 0.72 && typeof root.applyImpactShake === 'function') {
          var imp = Math.sin(clamp01(pAct5Flash / 0.72) * Math.PI) * 0.65;
          shake = root.applyImpactShake(ctx, imp, t, { maxAmp: 3.4, freq: 44 });
        }

        // ===================================================================
        // ACT 1 (p = 0.00..0.20): Empirical P_hat (300 dots) vs True Q Shift
        // ===================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.035));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.185, 0.215));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var a1Cx = 248;
          var a1Cy = 232;
          var a1SpanX = 166;
          var a1SpanY = 148;

          // Subtle coordinate grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var g1 = -2; g1 <= 2; g1++) {
            var gx1 = a1Cx + g1 * 72;
            ctx.beginPath();
            ctx.moveTo(gx1, a1Cy - a1SpanY + 12);
            ctx.lineTo(gx1, a1Cy + a1SpanY - 12);
            ctx.stroke();

            var gy1 = a1Cy + g1 * 62;
            ctx.beginPath();
            ctx.moveTo(a1Cx - a1SpanX + 12, gy1);
            ctx.lineTo(a1Cx + a1SpanX - 12, gy1);
            ctx.stroke();
          }

          // Coordinate axes (Sigma^fut, Sigma^put)
          drawArrow(ctx, a1Cx - a1SpanX, a1Cy, a1Cx + a1SpanX, a1Cy, C.axis, 1.4, 7);
          drawArrow(ctx, a1Cx, a1Cy + a1SpanY, a1Cx, a1Cy - a1SpanY, C.axis, 1.4, 7);

          drawMathBare(ctx, '$\\Sigma^{\\text{fut}}$', a1Cx + a1SpanX + 10, a1Cy, {
            size: 13.0, color: C.blueBright, align: 'left'
          });
          drawMathBare(ctx, '$\\Sigma^{\\text{put}}$', a1Cx, a1Cy - a1SpanY - 16, {
            size: 13.0, color: C.purple, align: 'center'
          });

          // 300 glowing cyan empirical scenario dots (P_hat)
          var pDotsProg = seg(p, 0.005, 0.075);
          var scaleU = 112;
          var scaleV = 104;
          for (var i = 0; i < cloudPts.length; i++) {
            var pt = cloudPts[i];
            var dotA = easeOutCubic(clamp01((pDotsProg - pt.delay * 0.72) / 0.28));
            if (dotA <= 0.01) continue;
            var px1 = a1Cx + pt.u * scaleU;
            var py1 = a1Cy - pt.v * scaleV;
            ctx.fillStyle = (i === 42) ? C.cyanBright : C.cyan;
            ctx.globalAlpha = act1A * dotA * (i === 42 ? 1.0 : 0.62);
            ctx.beginPath();
            ctx.arc(px1, py1, pt.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = act1A;

          // Highlight representative scenario xi^(s) with mass 1/300
          var pCallout = easeOutCubic(seg(p, 0.045, 0.085));
          if (pCallout > 0.01) {
            var hiX = a1Cx + cloudPts[42].u * scaleU;
            var hiY = a1Cy - cloudPts[42].v * scaleV;
            ctx.save();
            ctx.globalAlpha = act1A * pCallout;
            ctx.strokeStyle = C.cyanBright;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(hiX, hiY, 6.5, 0, Math.PI * 2);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(hiX + 6, hiY + 5);
            ctx.lineTo(hiX + 24, hiY + 26);
            ctx.stroke();

            drawMathBare(ctx, '$\\xi^{(s)}$ (质量 $\\frac{1}{300}$)', hiX + 26, hiY + 34, {
              size: 11.2, color: C.cyanBright, align: 'center', softBackdrop: true
            });
            ctx.restore();
          }

          // Empirical centroid anchor P_hat
          var pHatCx = a1Cx + 10;
          var pHatCy = a1Cy - 10;
          drawMathBare(ctx, '经验分布 $\\hat{P}$', pHatCx + 52, pHatCy - 74, {
            size: 12.2, color: C.cyanBright, align: 'center', softBackdrop: true,
            alpha: easeOutCubic(seg(p, 0.025, 0.06))
          });

          // Translucent amber shifted cloud representing unknown true future distribution Q
          var pQShift = easeInOutCubic(seg(p, 0.095, 0.165));
          if (pQShift > 0.01) {
            var qShiftX = lerp(0, -68, pQShift);
            var qShiftY = lerp(0, 56, pQShift); // left-down into worse tail
            var qCx = pHatCx + qShiftX;
            var qCy = pHatCy + qShiftY;

            ctx.save();
            ctx.globalAlpha = act1A * pQShift;

            // Soft amber probability contour cloud
            var qGrad = ctx.createRadialGradient(qCx, qCy, 6, qCx, qCy, 96);
            qGrad.addColorStop(0, 'rgba(245,158,11,0.30)');
            qGrad.addColorStop(0.55, 'rgba(239,83,80,0.16)');
            qGrad.addColorStop(1, 'rgba(245,158,11,0)');
            ctx.fillStyle = qGrad;
            ctx.beginPath();
            ctx.ellipse(qCx, qCy, 92, 74, -0.45, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(245,158,11,0.68)';
            ctx.lineWidth = 1.6;
            setDashSafe(ctx, [5, 4]);
            ctx.beginPath();
            ctx.ellipse(qCx, qCy, 84, 64, -0.45, 0, Math.PI * 2);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Shifted translucent amber scenario dots (subset of 90 for visual clarity)
            for (var qi = 0; qi < cloudPts.length; qi += 3) {
              var qpt = cloudPts[qi];
              var qx = a1Cx + qpt.u * scaleU * 0.92 + qShiftX;
              var qy = a1Cy - qpt.v * scaleV * 0.92 + qShiftY;
              ctx.fillStyle = C.amber;
              ctx.globalAlpha = act1A * pQShift * 0.42;
              ctx.beginPath();
              ctx.arc(qx, qy, 1.8, 0, Math.PI * 2);
              ctx.fill();
            }

            // Shift arrow from P_hat centroid to Q centroid
            ctx.globalAlpha = act1A * pQShift;
            drawArrow(ctx, pHatCx, pHatCy, qCx + 6, qCy - 5, C.gold, 2.2, 8, 'rgba(247,183,49,0.5)');

            drawMathBare(ctx, '未知真实分布 $Q$', qCx - 10, qCy + 82, {
              size: 12.2, color: C.goldBright, align: 'center', softBackdrop: true
            });
            ctx.restore();
          }

          // Right Annotation Column (x = 468..756, clean open typography, NO PPT boxes)
          var rX1 = 468;
          var pEq1 = easeOutCubic(seg(p, 0.02, 0.065));
          drawLabel(ctx, '经验分布（有限历史样本）', rX1, 78, {
            size: 12.2, color: C.cyanBright, align: 'left', alpha: pEq1
          });
          drawMathBare(ctx, '$\\hat{P} = \\frac{1}{300}\\sum_{s=1}^{300} \\delta_{\\xi^{(s)}}$', rX1, 118, {
            size: 14.8, color: C.ivory, align: 'left', weight: 'bold', alpha: pEq1
          });
          drawMathBare(ctx, '共 $300$ 个情景点，等概率质量 $\\frac{1}{300}$', rX1, 156, {
            size: 11.6, color: C.slate, align: 'left', alpha: pEq1
          });

          var pQText = easeOutCubic(seg(p, 0.10, 0.145));
          if (pQText > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * pQText;
            drawHairline(ctx, rX1, 750, 186, 'rgba(245,158,11,0.35)');
            drawMathBare(ctx, '未知真实未来分布 $Q$', rX1, 214, {
              size: 13.0, color: C.amber, align: 'left', weight: 'bold'
            });
            drawLabel(ctx, '实际收益分布可能向左下方尾部偏移', rX1, 244, {
              size: 11.6, color: C.slate, align: 'left'
            });
            ctx.restore();
          }

          var pQuest = easeOutCubic(seg(p, 0.135, 0.175));
          if (pQuest > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * pQuest;
            var qHalo = ctx.createRadialGradient(606, 320, 8, 606, 320, 140);
            qHalo.addColorStop(0, 'rgba(247,183,49,0.16)');
            qHalo.addColorStop(1, 'rgba(6,9,16,0)');
            ctx.fillStyle = qHalo;
            ctx.fillRect(462, 276, 294, 88);

            drawLabel(ctx, '核心数学问题', rX1, 296, {
              size: 11.5, color: C.gold, align: 'left', weight: '700'
            });
            drawMathBare(ctx, '如何度量两个概率分布 $\\hat{P}$ 与 $Q$ 的距离？', rX1, 328, {
              size: 12.8, color: C.goldPure, align: 'left', weight: 'bold'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 2 (p = 0.20..0.44): 3-Point Discrete W_1 Optimal Transport Micro-Example
        // ===================================================================
        var act2In = easeOutCubic(seg(p, 0.20, 0.232));
        var act2Collapse = easeInOutCubic(seg(p, 0.425, 0.462));
        var act2A = act2In * (1 - seg(p, 0.445, 0.468));

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          // Left faint 2D metric space backdrop (preserving continuity with Act 1)
          var gridAlpha2 = 1 - act2Collapse;
          if (gridAlpha2 > 0.02) {
            ctx.save();
            ctx.globalAlpha = act2A * gridAlpha2;
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1;
            for (var g2x = 80; g2x <= 360; g2x += 56) {
              ctx.beginPath();
              ctx.moveTo(g2x, 56);
              ctx.lineTo(g2x, 392);
              ctx.stroke();
            }
            for (var g2y = 70; g2y <= 380; g2y += 62) {
              ctx.beginPath();
              ctx.moveTo(64, g2y);
              ctx.lineTo(382, g2y);
              ctx.stroke();
            }

            drawMathBare(ctx, '离散经验分布 $\\hat{P}$ ($m_i = \\frac{1}{3}$)', 150, 38, {
              size: 11.8, color: C.cyanBright, align: 'center'
            });
            drawMathBare(ctx, '目标分布 $Q$', 304, 38, {
              size: 11.8, color: C.amber, align: 'center'
            });
            ctx.restore();
          }

          // Brief dashed suboptimal cross-couplings fading out to show inf_pi selection
          var pSubOpt = easeOutCubic(seg(p, 0.200, 0.212)) * (1 - easeOutCubic(seg(p, 0.215, 0.232)));
          if (pSubOpt > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * pSubOpt * 0.42;
            ctx.strokeStyle = C.muted;
            ctx.lineWidth = 1.1;
            setDashSafe(ctx, [4, 4]);
            ctx.beginPath();
            ctx.moveTo(OT_PAIRS[0].px, OT_PAIRS[0].py);
            ctx.lineTo(OT_PAIRS[2].qx, OT_PAIRS[2].qy);
            ctx.moveTo(OT_PAIRS[2].px, OT_PAIRS[2].py);
            ctx.lineTo(OT_PAIRS[0].qx, OT_PAIRS[0].qy);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          }

          // Smooth collapse target (Act 3 center P_hat at 210, 226)
          var colX = 210;
          var colY = 226;

          var runningW1 = 0;

          for (var oi = 0; oi < OT_PAIRS.length; oi++) {
            var pair = OT_PAIRS[oi];
            var curPx = lerp(pair.px, colX, act2Collapse);
            var curPy = lerp(pair.py, colY, act2Collapse);
            var curQx = lerp(pair.qx, colX, act2Collapse);
            var curQy = lerp(pair.qy, colY, act2Collapse);

            var moveU = easeInOutCubic(seg(p, pair.t0, pair.t1));
            runningW1 += pair.termVal * moveU;

            // Source node p_i (cyan)
            drawGlowDot(ctx, curPx, curPy, lerp(6.8, 4.5, act2Collapse), C.cyan, 0.50);
            // Target node q_i (amber hollow -> filled on arrival)
            ctx.save();
            ctx.strokeStyle = C.amber;
            ctx.lineWidth = 2.0;
            ctx.fillStyle = moveU > 0.85 ? 'rgba(245,158,11,0.85)' : 'rgba(245,158,11,0.18)';
            ctx.beginPath();
            ctx.arc(curQx, curQy, lerp(6.8, 3.8, act2Collapse), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            if (gridAlpha2 > 0.05) {
              ctx.save();
              ctx.globalAlpha = act2A * gridAlpha2;
              drawMathBare(ctx, pair.pLabel, curPx - 16, curPy, {
                size: 12.6, color: C.cyanBright, align: 'right'
              });
              drawMathBare(ctx, '$\\frac{1}{3}$', curPx - 42, curPy, {
                size: 10.6, color: C.slate, align: 'right'
              });
              drawMathBare(ctx, pair.qLabel, curQx + 14, curQy, {
                size: 12.6, color: C.amber, align: 'left'
              });

              // Optimal transport arrow growing with moveU
              if (moveU > 0.01) {
                var tipX = lerp(curPx, curQx, moveU);
                var tipY = lerp(curPy, curQy, moveU);
                drawArrow(ctx, curPx + 8, curPy + (curQy - curPy) * 0.04, tipX, tipY, C.gold, 2.2, 8.5, 'rgba(247,183,49,0.45)');

                // Animated glowing mass packet gliding along the arrow
                if (moveU < 0.99) {
                  drawGlowDot(ctx, tipX, tipY, 5.2, C.goldPure, 0.72);
                }

                // Distance label d_i above/near vector midpoint
                var lblA = easeOutCubic(seg(moveU, 0.25, 0.75));
                drawMathBare(ctx, pair.dLabel, pair.lblX, pair.lblY, {
                  size: 11.4, color: C.goldBright, align: 'center', alpha: lblA, softBackdrop: true
                });
              }
              ctx.restore();
            }
          }

          // Right Derivation & Live Arithmetic Column (x = 414..758)
          if (gridAlpha2 > 0.02) {
            ctx.save();
            ctx.globalAlpha = act2A * gridAlpha2;
            var rX2 = 416;

            drawLabel(ctx, '1-阶 Wasserstein 最优传输距离', rX2, 56, {
              size: 12.8, color: C.gold, align: 'left', weight: '700'
            });
            drawMathBare(ctx, '$W_1(\\hat{P}, Q) = \\inf_{\\pi} \\sum_{i,j} \\pi_{ij} \\|\\xi_i - {\\xi\'}_j\\|_2$', rX2, 98, {
              size: 13.0, color: C.cyanBright, align: 'left', weight: 'bold'
            });

            drawHairline(ctx, rX2, 756, 130, 'rgba(148,163,184,0.32)');

            // 3 synchronized transport terms (all locked cleanly by p <= 0.29)
            var term1A = easeOutCubic(seg(p, 0.222, 0.240));
            var term2A = easeOutCubic(seg(p, 0.248, 0.266));
            var term3A = easeOutCubic(seg(p, 0.272, 0.290));

            drawMathBare(ctx, '路径 1：$\\frac{1}{3} \\times 0.0030 = 0.00100$', rX2, 160, {
              size: 12.2, color: term1A > 0.5 ? C.ivory : C.muted, align: 'left', alpha: 0.25 + 0.75 * term1A
            });
            drawMathBare(ctx, '路径 2：$\\frac{1}{3} \\times 0.0020 = 0.00067$', rX2, 192, {
              size: 12.2, color: term2A > 0.5 ? C.ivory : C.muted, align: 'left', alpha: 0.25 + 0.75 * term2A
            });
            drawMathBare(ctx, '路径 3：$\\frac{1}{3} \\times 0.0025 = 0.00083$', rX2, 224, {
              size: 12.2, color: term3A > 0.5 ? C.ivory : C.muted, align: 'left', alpha: 0.25 + 0.75 * term3A
            });

            drawHairline(ctx, rX2, 756, 252, 'rgba(247,183,49,0.42)');

            // Live running sum bar
            var sumBarX = rX2;
            var sumBarY = 270;
            var sumBarW = 328;
            var sumRatio = clamp01(runningW1 / 0.0025);
            roundRectPath(ctx, sumBarX, sumBarY, sumBarW, 8, 4);
            ctx.fillStyle = 'rgba(148,163,184,0.16)';
            ctx.fill();
            if (sumRatio > 0.005) {
              roundRectPath(ctx, sumBarX, sumBarY, sumBarW * sumRatio, 8, 4);
              ctx.fillStyle = C.gold;
              ctx.fill();
            }

            // Gate full 3-term formula strictly on Path 3 arrival so visible addends ALWAYS match the sum
            var pSumFull = easeOutCubic(seg(p, 0.284, 0.296));
            var sumExpr = (p >= 0.288)
              ? '$W_1(\\hat{P}, Q) = \\frac{1}{3}(0.0030 + 0.0020 + 0.0025)$'
              : '$W_1(\\hat{P}, Q) = \\sum_{i=1}^{3} \\frac{1}{3}\\,d_i\\;(\\text{逐项累加中})$';
            drawMathBare(ctx, sumExpr, rX2, 306, {
              size: 12.2, color: C.text, align: 'left'
            });

            var dispW1 = (p >= 0.288) ? '0.0025' : runningW1.toFixed(4);
            if (pSumFull > 0.5) {
              var wHalo = ctx.createRadialGradient(rX2 + 86, 352, 6, rX2 + 86, 352, 108);
              wHalo.addColorStop(0, 'rgba(247,183,49,0.20)');
              wHalo.addColorStop(1, 'rgba(6,9,16,0)');
              ctx.fillStyle = wHalo;
              ctx.fillRect(rX2 - 12, 326, 220, 56);
            }
            drawMathBare(ctx, '$= ' + dispW1 + '$', rX2, 352, {
              size: 20.0, color: C.goldPure, align: 'left', weight: 'bold'
            });
            drawLabel(ctx, '精确最优传输代价', rX2 + 116, 353, {
              size: 11.6, color: C.goldBright, align: 'left', alpha: pSumFull
            });

            ctx.restore();
          }

          // Subtle flash when W_1 hits 0.0025
          var pW1Flash = seg(p, 0.288, 0.320);
          if (pW1Flash > 0.005 && pW1Flash < 0.995 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, 472, 352, 38, pW1Flash, { color: C.gold, sparks: 10 });
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 3 (p = 0.44..0.64): Wasserstein Ball B_{tilde_rho}(P_hat) & rho = 0.05
        // ===================================================================
        var act3In = easeOutCubic(seg(p, 0.442, 0.475));
        var act3Out = 1 - easeInOutCubic(seg(p, 0.625, 0.655));
        var act3A = act3In * act3Out;

        if (act3A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3A;

          var bCx = 210;
          var bCy = 226;
          var bMaxR = 112;
          var pBallExp = easeOutCubic(seg(p, 0.445, 0.470));
          var bR = bMaxR * pBallExp;

          // Top definition above ball
          drawMathBare(ctx, '$\\mathcal{B}_{\\tilde{\\rho}}(\\hat{P}) = \\{Q : W_1(\\hat{P}, Q) \\le \\tilde{\\rho}\\}$', bCx, 42, {
            size: 13.4, color: C.goldPure, align: 'center', weight: 'bold'
          });

          // Luminous distribution ball fill + golden boundary
          if (bR > 2) {
            var ballGrad = ctx.createRadialGradient(bCx, bCy, 6, bCx, bCy, bR);
            ballGrad.addColorStop(0, 'rgba(34,211,238,0.14)');
            ballGrad.addColorStop(0.68, 'rgba(247,183,49,0.09)');
            ballGrad.addColorStop(1, 'rgba(247,183,49,0.22)');
            ctx.fillStyle = ballGrad;
            ctx.beginPath();
            ctx.arc(bCx, bCy, bR, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.3;
            ctx.shadowColor = 'rgba(247,183,49,0.55)';
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(bCx, bCy, bR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            // Radius vector from P_hat to right boundary
            drawArrow(ctx, bCx + 5, bCy, bCx + bR - 2, bCy, C.goldBright, 1.8, 7.5);
            if (pBallExp > 0.55) {
              drawMathBare(ctx, '$\\tilde{\\rho} = 0.0025$', bCx + bR * 0.52, bCy - 16, {
                size: 11.4, color: C.goldBright, align: 'center', softBackdrop: true
              });
            }
          }

          // Center empirical distribution P_hat
          drawGlowDot(ctx, bCx, bCy, 5.5, C.cyan, 0.65);
          drawMathBare(ctx, '$\\hat{P}$', bCx, bCy + 20, {
            size: 13.0, color: C.cyanBright, align: 'center', weight: 'bold'
          });

          // Valid interior distributions Q_1, Q_2
          var pQIn = easeOutCubic(seg(p, 0.456, 0.478));
          if (pQIn > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * pQIn;

            // Q_1 inside (dist ~ 78px < 112px -> 0.0018 <= 0.0025)
            var q1x = bCx - 58;
            var q1y = bCy - 52;
            setDashSafe(ctx, [3, 3]);
            ctx.strokeStyle = 'rgba(52,211,153,0.55)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(bCx, bCy);
            ctx.lineTo(q1x, q1y);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawGlowDot(ctx, q1x, q1y, 4.6, C.emerald, 0.55);
            drawMathBare(ctx, '$Q_1\\;(0.0018)$ ✓', q1x - 4, q1y - 18, {
              size: 11.0, color: C.emerald, align: 'center', softBackdrop: true
            });

            // Q_2 inside (dist ~ 82px < 112px -> 0.0022 <= 0.0025)
            var q2x = bCx + 44;
            var q2y = bCy + 68;
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(bCx, bCy);
            ctx.lineTo(q2x, q2y);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawGlowDot(ctx, q2x, q2y, 4.6, C.emerald, 0.55);
            drawMathBare(ctx, '$Q_2\\;(0.0022)$ ✓', q2x + 6, q2y + 18, {
              size: 11.0, color: C.emerald, align: 'center', softBackdrop: true
            });
            ctx.restore();
          }

          // Rejected exterior distribution Q_out
          var pQOut = easeOutCubic(seg(p, 0.466, 0.486));
          if (pQOut > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * pQOut;
            var qox = bCx + 118;
            var qoy = bCy - 108; // dist = 160px > 112px (0.0036 > 0.0025)
            setDashSafe(ctx, [4, 4]);
            ctx.strokeStyle = 'rgba(239,83,80,0.68)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(bCx, bCy);
            ctx.lineTo(qox, qoy);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawGlowDot(ctx, qox, qoy, 4.8, C.crimson, 0.55);
            drawMathBare(ctx, '$Q_{\\text{out}}\\;(0.0036)$ ✕', qox - 2, qoy - 20, {
              size: 11.0, color: C.crimsonBright, align: 'center', softBackdrop: true
            });
            ctx.restore();
          }

          drawLabel(ctx, '分布空间中的 Wasserstein 球', bCx, 368, {
            size: 11.4, color: C.slate, align: 'center'
          });

          // Right Side: CVaR_0.95 Tail Magnification (1 - beta = 5% -> 20x -> rho = 0.05)
          var pTail = easeOutCubic(seg(p, 0.472, 0.494));
          if (pTail > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * pTail;
            var rX3 = 424;
            var stripW = 316;
            var stripY = 124;
            var stripH = 24;
            var bodyW = stripW * 0.95; // 300.2px
            var tailW = stripW * 0.05; // 15.8px

            drawMathBare(ctx, '$\\text{CVaR}_{0.95}$ 尾部放大机制', rX3, 62, {
              size: 13.0, color: C.crimsonBright, align: 'left', weight: 'bold'
            });
            drawMathBare(ctx, '仅聚焦最差 $1 - \\beta = 5\\%$ 尾部情景', rX3, 92, {
              size: 11.6, color: C.slate, align: 'left'
            });

            // 95% bulk bar
            roundRectPath(ctx, rX3, stripY, bodyW - 2, stripH, 4);
            ctx.fillStyle = 'rgba(148,163,184,0.16)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(148,163,184,0.34)';
            ctx.lineWidth = 1;
            ctx.stroke();
            drawMathBare(ctx, '$\\beta = 95\\%$ 常规区域', rX3 + bodyW * 0.5, stripY + 12, {
              size: 11.0, color: C.slate, align: 'center'
            });

            // 5% glowing crimson-gold tail slice
            roundRectPath(ctx, rX3 + bodyW, stripY, tailW, stripH, 3);
            ctx.fillStyle = 'rgba(239,83,80,0.78)';
            ctx.fill();
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // Magnification funnel rays from 5% slice down to effective radius formula
            ctx.strokeStyle = 'rgba(247,183,49,0.48)';
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [3, 3]);
            ctx.beginPath();
            ctx.moveTo(rX3 + bodyW, stripY + stripH + 2);
            ctx.lineTo(rX3 + 22, 186);
            ctx.moveTo(rX3 + stripW, stripY + stripH + 2);
            ctx.lineTo(rX3 + stripW - 8, 186);
            ctx.stroke();
            setDashSafe(ctx, []);

            drawMathBare(ctx, '$5\\%$', rX3 + bodyW + tailW * 0.5, stripY - 12, {
              size: 11.2, color: C.goldPure, align: 'center', weight: 'bold'
            });

            // Multiplier equation
            drawMathBare(ctx, '尾部集中放大倍数：$\\frac{1}{1-\\beta} = \\frac{1}{0.05} = 20\\times$', rX3, 210, {
              size: 12.8, color: C.cyanBright, align: 'left'
            });

            drawHairline(ctx, rX3, 752, 244, 'rgba(247,183,49,0.45)');

            // Climax Effective Robust Radius formula (fully visible by p <= 0.51)
            var pRhoClimax = easeOutCubic(seg(p, 0.488, 0.510));
            if (pRhoClimax > 0.01) {
              ctx.save();
              ctx.globalAlpha = act3A * pTail * pRhoClimax;
              var rhoMidX = rX3 + 158;
              var rhoHalo = ctx.createRadialGradient(rhoMidX, 298, 10, rhoMidX, 298, 148);
              rhoHalo.addColorStop(0, 'rgba(247,183,49,0.20)');
              rhoHalo.addColorStop(1, 'rgba(6,9,16,0)');
              ctx.fillStyle = rhoHalo;
              ctx.fillRect(rX3 - 12, 258, 344, 82);

              drawMathBare(ctx, '$\\rho \\equiv \\frac{\\tilde{\\rho}}{1-\\beta} = 20 \\times 0.0025 = 0.05$', rhoMidX, 296, {
                size: 15.8, color: C.goldPure, align: 'center', weight: 'bold'
              });
              drawLabel(ctx, '有效鲁棒半径（尾部单点欧氏偏移预算）', rhoMidX, 342, {
                size: 11.8, color: C.goldBright, align: 'center'
              });
              ctx.restore();
            }

            ctx.restore();
          }

          // Flash on rho = 0.05 lock
          var pRhoFlash = seg(p, 0.506, 0.538);
          if (pRhoFlash > 0.005 && pRhoFlash < 0.995 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, 680, 296, 36, pRhoFlash, { color: C.gold, sparks: 10 });
          }

          ctx.restore();
        }

        // ===================================================================
        // ACT 4 (p = 0.64..0.82) & ACT 5 (p = 0.82..1.00):
        // Shared Continuous 2D Vector Plane (fut, put) with x_k & Perturbation Disk
        // ===================================================================
        var act45A = easeOutCubic(seg(p, 0.642, 0.675));

        if (act45A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act45A;

          var vCx = 216;
          var vCy = 246;
          var vAxExt = 142;

          // Faint coordinate grid
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var gStep4 = 52;
          for (var g4 = -2; g4 <= 2; g4++) {
            ctx.beginPath();
            ctx.moveTo(vCx - vAxExt + 10, vCy + g4 * gStep4);
            ctx.lineTo(vCx + vAxExt - 10, vCy + g4 * gStep4);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(vCx + g4 * gStep4, vCy - vAxExt + 10);
            ctx.lineTo(vCx + g4 * gStep4, vCy + vAxExt - 10);
            ctx.stroke();
          }

          // 2D axes (fut, put)
          drawArrow(ctx, vCx - vAxExt, vCy, vCx + vAxExt, vCy, C.axis, 1.4, 7.5);
          drawArrow(ctx, vCx, vCy + vAxExt - 8, vCx, vCy - vAxExt, C.axis, 1.4, 7.5);

          drawMathBare(ctx, '$\\text{fut}$', vCx + vAxExt + 8, vCy, {
            size: 12.6, color: C.blueBright, align: 'left'
          });
          drawMathBare(ctx, '$\\text{put}$', vCx, vCy - vAxExt - 16, {
            size: 12.6, color: C.purple, align: 'center'
          });

          // Radius-rho = 0.05 perturbation disk (visual radius R_RHO = 104px, magnified for clarity)
          var R_RHO = 104;
          var pDisk4 = easeOutCubic(seg(p, 0.720, 0.760));
          if (pDisk4 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act45A * pDisk4;
            var dGrad = ctx.createRadialGradient(vCx, vCy, 4, vCx, vCy, R_RHO);
            dGrad.addColorStop(0, 'rgba(247,183,49,0.13)');
            dGrad.addColorStop(0.75, 'rgba(247,183,49,0.06)');
            dGrad.addColorStop(1, 'rgba(247,183,49,0.18)');
            ctx.fillStyle = dGrad;
            ctx.beginPath();
            ctx.arc(vCx, vCy, R_RHO, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.9;
            setDashSafe(ctx, p < 0.82 ? [5, 4] : []);
            ctx.beginPath();
            ctx.arc(vCx, vCy, R_RHO, 0, Math.PI * 2);
            ctx.stroke();
            setDashSafe(ctx, []);

            drawMathBare(ctx, '$\\|\\delta\\|_2 \\le \\rho = 0.05$', vCx, 412, {
              size: 11.4, color: C.goldBright, align: 'center'
            });
            ctx.restore();
          }

          // Position vector x_k = (-0.40, +0.30)^T (scale 270px/unit -> dx=-108, dy=-81, len=135px)
          var pXk = easeOutCubic(seg(p, 0.652, 0.695));
          var xkTipX = vCx + XK_FUT * 270 * pXk;
          var xkTipY = vCy - XK_PUT * 270 * pXk;

          // Dashed 3-4-5 right triangle legs during Act 4 (fading gently in Act 5 for clarity)
          var pLegs4 = easeOutCubic(seg(p, 0.675, 0.715)) * (1 - 0.65 * easeInOutCubic(seg(p, 0.815, 0.845)));
          if (pLegs4 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act45A * pLegs4;
            ctx.strokeStyle = 'rgba(34,211,238,0.52)';
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(xkTipX, vCy);
            ctx.lineTo(xkTipX, xkTipY);
            ctx.lineTo(vCx, xkTipY);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Right-angle corner mark at (xkTipX, vCy)
            ctx.strokeStyle = 'rgba(34,211,238,0.65)';
            ctx.beginPath();
            ctx.moveTo(xkTipX + 8, vCy);
            ctx.lineTo(xkTipX + 8, vCy - 8);
            ctx.lineTo(xkTipX, vCy - 8);
            ctx.stroke();

            if (p < 0.825) {
              drawMathBare(ctx, '$-0.40$', (vCx + xkTipX) * 0.5, vCy + 16, {
                size: 11.0, color: C.cyanBright, align: 'center'
              });
              drawMathBare(ctx, '$+0.30$', xkTipX - 8, (vCy + xkTipY) * 0.5, {
                size: 11.0, color: C.cyanBright, align: 'right'
              });
            }
            ctx.restore();
          }

          drawArrow(ctx, vCx, vCy, xkTipX, xkTipY, C.cyan, 2.8, 9.5, 'rgba(34,211,238,0.55)');
          if (pXk > 0.5) {
            drawMathBare(ctx, '$x_k = (-0.40, +0.30)^\\top$', xkTipX + 8, xkTipY - 22, {
              size: 11.8, color: C.cyanBright, align: 'center', weight: 'bold', softBackdrop: true
            });
          }

          // Act 4 Generic Perturbation Vector delta (p = 0.725..0.825)
          var pAct4Delta = easeOutCubic(seg(p, 0.725, 0.762)) * (1 - easeInOutCubic(seg(p, 0.812, 0.835)));
          if (pAct4Delta > 0.01) {
            var genAng = lerp(0.55, 1.15, easeInOutCubic(seg(p, 0.735, 0.815))); // Quadrant I
            var genLen = R_RHO * 0.86;
            var gDx = vCx + Math.cos(genAng) * genLen;
            var gDy = vCy - Math.sin(genAng) * genLen;
            ctx.save();
            ctx.globalAlpha = act45A * pAct4Delta;
            drawArrow(ctx, vCx, vCy, gDx, gDy, C.amber, 2.5, 9, 'rgba(245,158,11,0.50)');
            drawMathBare(ctx, '$\\delta = (\\delta_{\\text{fut}}, \\delta_{\\text{put}})^\\top$', gDx + 10, gDy - 12, {
              size: 11.4, color: C.goldBright, align: 'left', softBackdrop: true
            });
            ctx.restore();
          }

          // Act 4 Right Algebraic Expansion (p = 0.645..0.825)
          var act4TextA = act45A * (1 - easeInOutCubic(seg(p, 0.808, 0.832)));
          if (act4TextA > 0.01) {
            ctx.save();
            ctx.globalAlpha = act4TextA;
            var rX4 = 408;

            drawMathBare(ctx, '持仓向量 $x_k \\in \\mathbb{R}^2$', rX4, 62, {
              size: 13.2, color: C.cyanBright, align: 'left', weight: 'bold'
            });
            drawMathBare(ctx, '做空 $40\\%$ 期货，买入 $30\\%$ 认沽期权', rX4, 94, {
              size: 11.8, color: C.slate, align: 'left'
            });
            drawMathBare(ctx, '$\\|x_k\\|_2 = \\sqrt{(-0.40)^2 + 0.30^2} = 0.50$', rX4, 130, {
              size: 13.6, color: C.ivory, align: 'left', weight: 'bold'
            });

            var pPertText = easeOutCubic(seg(p, 0.720, 0.755));
            if (pPertText > 0.01) {
              ctx.save();
              ctx.globalAlpha = act4TextA * pPertText;
              drawHairline(ctx, rX4, 756, 162, 'rgba(247,183,49,0.38)');

              drawMathBare(ctx, '对抗偏移向量 $\\delta = (\\delta_{\\text{fut}}, \\delta_{\\text{put}})^\\top$', rX4, 190, {
                size: 13.0, color: C.goldBright, align: 'left', weight: 'bold'
              });
              drawMathBare(ctx, '情景收益恶化：$\\Sigma \\to \\Sigma - \\delta^\\top$', rX4, 224, {
                size: 12.8, color: C.text, align: 'left'
              });

              var pExpand = easeOutCubic(seg(p, 0.752, 0.788));
              if (pExpand > 0.01) {
                ctx.save();
                ctx.globalAlpha = act4TextA * pPertText * pExpand;
                drawMathBare(ctx, '$\\Delta L = (-\\Sigma + \\delta^\\top)x_k - (-\\Sigma x_k)$', rX4, 266, {
                  size: 12.6, color: C.text, align: 'left'
                });
                drawMathBare(ctx, '$= \\delta^\\top x_k = \\delta_{\\text{fut}}\\,x_{k,\\text{fut}} + \\delta_{\\text{put}}\\,x_{k,\\text{put}}$', rX4, 306, {
                  size: 13.2, color: C.goldPure, align: 'left', weight: 'bold'
                });
                drawLabel(ctx, '内积额外损失：偏移方向决定杀伤力', rX4, 346, {
                  size: 11.8, color: C.emerald, align: 'left'
                });
                ctx.restore();
              }
              ctx.restore();
            }

            ctx.restore();
          }

          // =================================================================
          // ACT 5 (p = 0.82..1.00): Two Concrete 2D Comparisons + Duality Bridge
          // =================================================================
          var act5A = easeOutCubic(seg(p, 0.822, 0.852));
          if (act5A > 0.01) {
            ctx.save();
            ctx.globalAlpha = act5A;

            // Case 1 Vector on Disk: Orthogonal delta_bot = (+0.03, +0.04)^T
            // Unit direction (+0.60, +0.80) -> tip = (vCx + 0.60*R_RHO, vCy - 0.80*R_RHO)
            var pOrth = easeOutCubic(seg(p, 0.828, 0.865));
            var oTipX = vCx + 0.60 * R_RHO * pOrth;
            var oTipY = vCy - 0.80 * R_RHO * pOrth;

            // Dim Case 1 slightly once Case 2 locks so Case 2 pops as climax
            var orthDim = lerp(1.0, 0.52, easeInOutCubic(seg(p, 0.895, 0.920)));
            ctx.save();
            ctx.globalAlpha = act5A * orthDim;
            drawArrow(ctx, vCx, vCy, oTipX, oTipY, C.emerald, 2.5, 9, 'rgba(52,211,153,0.45)');

            // Exact 90-degree right-angle square between x_k (-0.80, +0.60) and delta_bot (+0.60, +0.80)
            if (pOrth > 0.6) {
              var sq = 13;
              var p1x = vCx + (-0.80) * sq;
              var p1y = vCy - (0.60) * sq;
              var p2x = vCx + (0.60) * sq;
              var p2y = vCy - (0.80) * sq;
              var p3x = p1x + (0.60) * sq;
              var p3y = p1y - (0.80) * sq;
              ctx.strokeStyle = C.emerald;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(p1x, p1y);
              ctx.lineTo(p3x, p3y);
              ctx.lineTo(p2x, p2y);
              ctx.stroke();

              drawMathBare(ctx, '$90°$', vCx - 2, vCy - 28, {
                size: 10.6, color: C.emerald, align: 'center'
              });
              drawMathBare(ctx, '$\\delta_\\bot$', oTipX + 12, oTipY - 8, {
                size: 12.6, color: C.emerald, align: 'left', weight: 'bold', softBackdrop: true
              });
            }
            ctx.restore();

            // Case 2 Vector on Disk: Aligned delta* = (-0.04, +0.03)^T (collinear with x_k!)
            // Unit direction (-0.80, +0.60) -> tip = (vCx - 0.80*R_RHO, vCy - 0.60*R_RHO)
            var pAlign = easeOutCubic(seg(p, 0.878, 0.908));
            if (pAlign > 0.01) {
              var aTipX = vCx - 0.80 * R_RHO * pAlign;
              var aTipY = vCy - 0.60 * R_RHO * pAlign;
              drawArrow(ctx, vCx, vCy, aTipX, aTipY, C.crimson, 3.2, 10, 'rgba(239,83,80,0.68)');
              if (pAlign > 0.55) {
                drawMathBare(ctx, '$\\delta^* \\parallel x_k$', aTipX - 10, aTipY + 22, {
                  size: 12.0, color: C.crimsonBright, align: 'center', weight: 'bold', softBackdrop: true
                });
              }
            }

            // Impact flash at aligned boundary point (vCx - 0.80*R_RHO, vCy - 0.60*R_RHO)
            if (pAct5Flash > 0.005 && pAct5Flash < 0.995 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(
                ctx,
                vCx - 0.80 * R_RHO,
                vCy - 0.60 * R_RHO,
                42,
                pAct5Flash,
                { color: C.gold, sparks: 12 }
              );
            }

            // Right Side: Side-by-Side Sequential Numerical Comparisons (x = 402..760)
            var rX5 = 402;

            // Block 1: Orthogonal case
            drawMathBare(ctx, '对照 1：正交偏移 $\\delta_\\bot = (+0.03, +0.04)^\\top$', rX5, 58, {
              size: 12.6, color: C.emerald, align: 'left', weight: 'bold'
            });
            drawMathBare(ctx, '$\\|\\delta_\\bot\\|_2 = 0.05,\\quad \\theta = 90°$', rX5, 88, {
              size: 11.8, color: C.slate, align: 'left'
            });
            drawMathBare(ctx, '$\\delta_\\bot^\\top x_k = 0.03(-0.40) + 0.04(0.30) = 0.0000$', rX5, 122, {
              size: 12.2, color: C.emerald, align: 'left', weight: 'bold'
            });

            // Block 2: Aligned case
            var pCase2Text = easeOutCubic(seg(p, 0.875, 0.912));
            if (pCase2Text > 0.01) {
              ctx.save();
              ctx.globalAlpha = act5A * pCase2Text;
              drawHairline(ctx, rX5, 760, 154, 'rgba(247,183,49,0.45)');

              drawMathBare(ctx, '对照 2：同向偏移 $\\delta^* = (-0.04, +0.03)^\\top$', rX5, 182, {
                size: 12.6, color: C.crimsonBright, align: 'left', weight: 'bold'
              });
              drawMathBare(ctx, '$\\|\\delta^*\\|_2 = 0.05,\\quad \\theta = 0°\\;(\\delta^* \\parallel x_k)$', rX5, 212, {
                size: 11.8, color: C.slate, align: 'left'
              });

              var resHalo = ctx.createRadialGradient(rX5 + 172, 250, 8, rX5 + 172, 250, 165);
              resHalo.addColorStop(0, 'rgba(247,183,49,0.18)');
              resHalo.addColorStop(1, 'rgba(6,9,16,0)');
              ctx.fillStyle = resHalo;
              ctx.fillRect(rX5 - 8, 226, 368, 56);

              drawMathBare(ctx, '$(\\delta^*)^\\top x_k = (-0.04)(-0.40) + 0.03(0.30) = +0.0250$', rX5, 248, {
                size: 11.8, color: C.goldPure, align: 'left', weight: 'bold'
              });
              drawMathBare(ctx, '恰好等于 $+\\rho\\|x_k\\|_2 = 0.05 \\times 0.50 = +0.0250$', rX5, 282, {
                size: 11.8, color: C.goldBright, align: 'left'
              });
              ctx.restore();
            }

            // Closing Bridge Pill to Scene 39 (Strong Duality Proof)
            var pBridge = easeOutCubic(seg(p, 0.935, 0.972));
            if (pBridge > 0.01) {
              ctx.save();
              ctx.globalAlpha = act5A * pBridge;
              var pillX = 400;
              var pillY = 324;
              var pillW = 358;
              var pillH = 62;
              var pillMidX = pillX + pillW * 0.5;

              roundRectPath(ctx, pillX, pillY, pillW, pillH, 28);
              ctx.fillStyle = 'rgba(247,183,49,0.09)';
              ctx.fill();
              ctx.strokeStyle = 'rgba(247,183,49,0.36)';
              ctx.lineWidth = 1.2;
              ctx.stroke();

              drawMathBare(ctx, '下一步：如何对无穷维分布球 $\\mathcal{B}_{\\tilde{\\rho}}(\\hat{P})$', pillMidX, pillY + 20, {
                size: 11.4, color: C.ivory, align: 'center'
              });
              drawMathBare(ctx, '严格证明最坏上界 $= +\\rho\\|x_k\\|_2$？$\\rightarrow$ 见下一幕强对偶', pillMidX, pillY + 43, {
                size: 11.4, color: C.goldPure, align: 'center', weight: 'bold'
              });
              ctx.restore();
            }

            ctx.restore();
          }

          ctx.restore();
        }

        // Subtle golden vignette pulse on Act 5 collinear lock
        if (pAct5Flash > 0.01 && pAct5Flash < 0.99 && typeof root.drawVignettePulse === 'function') {
          var vigI = Math.sin(pAct5Flash * Math.PI) * 0.52;
          root.drawVignettePulse(ctx, WORLD_W, WORLD_H, vigI, C.gold);
        }

        if (shake && typeof shake.restore === 'function') {
          shake.restore(ctx);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
