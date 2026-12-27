/**
 * Scene 55 (#w-wasserstein-duality): Esfahani–Kuhn 强对偶与 Cauchy–Schwarz 上界证明
 * Part 2 of the split Section 3.3.1 (immediately after #38 w-wasserstein-concepts)
 * Stage: 760x420, duration: 32.0s, 10 Chinese subtitles, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.18): Bridge from #38 w-wasserstein-concepts & Epistemic Risk Recap
 *   - Recaps defined quantities (B_{\tilde{\rho}}(\hat{P}), \rho = 0.05, \delta^\top x_k),
 *     shows empirical 300-scenario distribution \hat{P} + left-tail crash TV K-line silhouette
 *     and pulsing worst-case shift Q?.
 * Act 2 (p = 0.18..0.42): Slow-Motion Optimal Transport W_1 = sum(m_i * d_i)
 *   - 5 slow-motion probability-mass transfers arc from \hat{P} into left tail Q. Transfers 1-3
 *     extend a glowing horizontal distance caliper d_i and bright plateau callout
 *     "概率质量 m_i × 距离 d_i". Right budget bar stacks 5 transport-cost layers up to rho = 0.050,
 *     locking with drawImpactFlash + cap plate; a 6th transfer rebounds off the budget barrier.
 * Act 3 (p = 0.42..0.64): Infinite-Dimensional Dilemma -> Esfahani & Kuhn Finite Duality
 *   - 6 ghost distributions Q_1..Q_infty orbit with dilemma warning ("无穷多个分布 -> 无法穷举 ✕");
 *     tweenTransform docks Act 1 histogram to upper-left (alpha -> 0.18); the exact 108px golden
 *     rho = 0.05 budget bar detaches, rotates 90 deg, and sweeps the 2D Euclidean disk
 *     ||delta||_2 <= 0.05 in (delta_fut, delta_put) as all Q_1..Q_infty collapse into points delta.
 * Act 4 (p = 0.64..0.84): Cauchy-Schwarz 3-Stop Slow-Motion Angle Proof
 *   - Disk slides center-left; cyan x_k = (-0.40, +0.30) (||x_k||_2 = 0.50) enters Quadrant II.
 *   - Red-gold delta sweeps with 3 crisp pauses synced to live orthogonal projection + loss gauge:
 *     Stop 1 (135 deg obtuse, -0.0177 helps us -> adversary rejects),
 *     Stop 2 (90 deg orthogonal, emerald right-angle square, cos 90° = 0 -> zero damage),
 *     Stop 3 (0 deg collinear, delta || x_k -> +0.0250 max damage, drawImpactFlash + shake!).
 * Act 5 (p = 0.84..1.00): Two-Step Climax Derivation & Handoff
 *   - Left retains locked collinear disk (alpha = 0.88); right presents clean 2-step derivation
 *     (delta^T x_k <= ||delta||_2 ||x_k||_2 <= rho ||x_k||_2 -> max delta^T x_k = rho ||x_k||_2)
 *     and handoff pill into #40 w-subdiff-cone-concepts (次微分集合与三维二阶锥 Q^3).
 *
 * Registers: window.SCENE_STUDIO['w-wasserstein-duality']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 760;
  var WORLD_H = 420;
  var DURATION = 32.0;

  // Pixel-invariant length shared by Act 2 budget bar, Act 3 rotating rod, and Act 3/4/5 disk radius
  var R_DISK = 108;

  var C = {
    bg: '#0b0f19',
    pillBg: 'rgba(11,15,25,0.86)',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.48)',
    blue: '#38bdf8',
    blueBright: '#7dd3fc',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    gold: '#f7b731',
    goldBright: '#fde68a',
    goldPure: '#fef08a',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    orange: '#fb923c',
    purple: '#a78bfa',
    emerald: '#34d399',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.09,
      text: '承接上幕已定义的分布球 $\\mathcal{B}_{\\tilde{\\rho}}(\\hat{P})$、$\\rho = 0.05$ 与 $\\delta^\\top x_k$：经验分布 $\\hat{P}$ 仅含 $300$ 个有限样本。'
    },
    {
      p0: 0.09, p1: 0.18,
      text: '若真实未来分布 $Q$ 比经验抽样更左偏，我们用 $1$-阶 Wasserstein 最优传输距离 $W_1(\\hat{P}, Q)$ 度量两者的最小传输代价。'
    },
    {
      p0: 0.18, p1: 0.28,
      text: '最优传输距离 $W_1(\\hat{P}, Q)$：每次概率质量传输代价 $=$ 质量 $m_i \\times$ 距离 $d_i$，右侧预算柱逐层累加。'
    },
    {
      p0: 0.28, p1: 0.36,
      text: '累计传输总代价从 $0.000$ 逐层累加至 $0.050$，五次传输恰好耗尽分布球半径预算上限 $\\rho = 0.05$。'
    },
    {
      p0: 0.36, p1: 0.42,
      text: '预算触顶 $\\rho = 0.050$ 后金色上限锁死，第 $6$ 次质量传输撞障弹回——分布球半径严格约束了最坏偏离幅度！'
    },
    {
      p0: 0.42, p1: 0.52,
      text: '原始困境：分布球内存在无穷多个候选分布 $Q_1, Q_2, \\dots, Q_\\infty$，优化器无法直接穷举无穷维概率空间。'
    },
    {
      p0: 0.52, p1: 0.64,
      text: 'Esfahani & Kuhn 强对偶定理：$\\rho = 0.05$ 预算杆旋转 $90°$ 扫出二维欧氏球，无穷分布一一归约为盘内扰动点 $\\delta$。'
    },
    {
      p0: 0.64, p1: 0.78,
      text: 'Cauchy–Schwarz 三角度慢放证明：钝角 $135°$ 呈负投影（降损），正交 $90°$（$\\cos 90° = 0$）投影为零。'
    },
    {
      p0: 0.78, p1: 0.86,
      text: '唯一最坏方向为同向 $0°$（$\\delta \\parallel x_k$）：投影取满 $+0.0250$，精确触达最坏额外损失上界！'
    },
    {
      p0: 0.86, p1: 1.01,
      text: '强对偶收官：$\\max_{\\|\\delta\\|_2 \\le \\rho} \\delta^\\top x_k = \\rho\\|x_k\\|_2$——下一幕建立次微分集合、对偶范数球与三维二阶锥 $\\mathcal{Q}^3$ 定义！'
    }
  ];

  // 7 uniform return bins at [-14%, -10%, -6%, -2%, +2%, +6%, +10%] (16 conserved probability-mass quanta = 1.0)
  var BASE_BINS = [0, 1, 2, 4, 5, 3, 1];

  // 5 layered transfers summing EXACTLY: 0.014 + 0.012 + 0.009 + 0.009 + 0.006 = 0.050 = rho!
  var MOVES = [
    {
      fromBin: 6, fromRow: 0, toBin: 0, toRow: 0,
      t0: 0.185, t1: 0.233, work: 0.014, cumAfter: 0.014,
      distLabel: '$d_1 = 24\\%$',
      workFormula: '质量 $m_1 \\times$ 距离 $d_1 = 0.014$',
      win: [0.188, 0.232],
      layerColor: '#f59e0b'
    },
    {
      fromBin: 5, fromRow: 2, toBin: 0, toRow: 1,
      t0: 0.232, t1: 0.278, work: 0.012, cumAfter: 0.026,
      distLabel: '$d_2 = 20\\%$',
      workFormula: '质量 $m_2 \\times$ 距离 $d_2 = 0.012$',
      win: [0.236, 0.277],
      layerColor: '#f7b731'
    },
    {
      fromBin: 4, fromRow: 4, toBin: 0, toRow: 2,
      t0: 0.276, t1: 0.314, work: 0.009, cumAfter: 0.035,
      distLabel: '$d_3 = 16\\%$',
      workFormula: '质量 $m_3 \\times$ 距离 $d_3 = 0.009$',
      win: [0.281, 0.314],
      layerColor: '#fbbf24'
    },
    {
      fromBin: 5, fromRow: 1, toBin: 1, toRow: 1,
      t0: 0.312, t1: 0.338, work: 0.009, cumAfter: 0.044,
      distLabel: null,
      workFormula: null,
      win: null,
      layerColor: '#fcd34d'
    },
    {
      fromBin: 3, fromRow: 3, toBin: 1, toRow: 2,
      t0: 0.334, t1: 0.356, work: 0.006, cumAfter: 0.050,
      distLabel: null,
      workFormula: null,
      win: null,
      layerColor: '#fde68a'
    }
  ];

  // 6th attempted block slamming into the locked golden barrier and bouncing back!
  var REJECTED_MOVE = {
    fromBin: 4, fromRow: 3, toBin: 1, toRow: 3,
    t0: 0.368, t1: 0.415
  };

  // 6 translucent ghost distributions orbiting the Act 3 stage (all clear of top-left dock, axis tips & pause btn)
  var GHOST_DISTS = [
    {
      label: '$Q_1$',
      orbitAng: 0.38, orbitDist: 176,
      targetU: 0.64, targetV: 0.34,
      bars: [0.35, 0.62, 0.78, 0.92, 0.54, 0.30, 0.16],
      stagger: 0.00
    },
    {
      label: '$Q_2$',
      orbitAng: 1.06, orbitDist: 164,
      targetU: 0.30, targetV: 0.72,
      bars: [0.55, 0.85, 0.72, 0.60, 0.42, 0.22, 0.10],
      stagger: 0.11
    },
    {
      label: '$Q_3$',
      orbitAng: 2.08, orbitDist: 162,
      targetU: -0.34, targetV: 0.68,
      bars: [0.64, 0.88, 0.68, 0.50, 0.34, 0.20, 0.08],
      stagger: 0.22
    },
    {
      label: '$Q_4$',
      orbitAng: 2.94, orbitDist: 174,
      targetU: -0.76, targetV: 0.18,
      bars: [0.76, 0.90, 0.62, 0.48, 0.30, 0.18, 0.08],
      stagger: 0.33
    },
    {
      label: '$Q_5$',
      orbitAng: 3.74, orbitDist: 166,
      targetU: -0.58, targetV: -0.44,
      bars: [0.68, 0.82, 0.70, 0.52, 0.35, 0.20, 0.12],
      stagger: 0.44
    },
    {
      label: '$Q_\\infty$',
      orbitAng: 5.58, orbitDist: 174,
      targetU: 0.48, targetV: -0.52,
      bars: [0.88, 0.78, 0.56, 0.40, 0.26, 0.14, 0.06],
      stagger: 0.55
    }
  ];

  // Portfolio position vector x_k = (-0.40, +0.30), ||x_k||_2 = 0.50 (exact 3-4-5 right triangle)
  var XK_FUT = -0.40;
  var XK_PUT = 0.30;
  var XK_NORM = 0.50;
  var XK_UX = XK_FUT / XK_NORM; // -0.80
  var XK_UY = XK_PUT / XK_NORM; // +0.60 (math +y up)
  var XK_ANG = Math.atan2(XK_PUT, XK_FUT); // 143.13 deg
  var RHO_VAL = 0.05;

  // ---------------------------------------------------------------------------
  // Pure Math & Canvas Helpers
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

  function plateauEnv(p, a, b, rampFrac) {
    if (p <= a || p >= b || b <= a) return 0;
    var u = (p - a) / (b - a);
    var r = rampFrac || 0.15;
    if (u < r) return easeOutCubic(u / r);
    if (u > 1 - r) return easeOutCubic((1 - u) / r);
    return 1.0;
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
      var wEst = sz * 2.6;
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
      var padX = o.padX !== undefined ? o.padX : 6;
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
    var sz = o.size || 11.5;
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= clamp01(o.alpha);
    ctx.font = (o.weight || '600') + ' ' + sz + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen, dash) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.hypot(dx, dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 9, len * 0.45);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2.2;
    ctx.lineCap = 'round';
    if (dash) setDashSafe(ctx, dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * (hl * 0.62), y2 - uy * (hl * 0.62));
    ctx.stroke();
    setDashSafe(ctx, []);

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * ux + hl * 0.44 * uy, y2 - hl * uy - hl * 0.44 * ux);
    ctx.lineTo(x2 - hl * ux - hl * 0.44 * uy, y2 - hl * uy + hl * 0.44 * ux);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawSpark(ctx, cx, cy, r, color, alpha, rot) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    for (var i = 0; i < 8; i++) {
      var a = (i * Math.PI) / 4;
      var inner = i % 2 === 0 ? r * 0.30 : r * 0.50;
      var outer = i % 2 === 0 ? r * 1.18 : r * 0.84;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.8, r * 0.22), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHorizontalCaliper(ctx, x1, x2, y, labelExpr, alpha) {
    if (alpha <= 0.01) return;
    var left = Math.min(x1, x2);
    var right = Math.max(x1, x2);
    var mid = (left + right) * 0.5;
    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';

    // Horizontal span line + left/right end ticks + inward arrow chevrons
    ctx.beginPath();
    ctx.moveTo(left, y - 6); ctx.lineTo(left, y + 6);
    ctx.moveTo(right, y - 6); ctx.lineTo(right, y + 6);
    ctx.moveTo(left, y); ctx.lineTo(right, y);
    ctx.moveTo(left + 6, y - 3.5); ctx.lineTo(left, y); ctx.lineTo(left + 6, y + 3.5);
    ctx.moveTo(right - 6, y - 3.5); ctx.lineTo(right, y); ctx.lineTo(right - 6, y + 3.5);
    ctx.stroke();

    drawMathBare(ctx, labelExpr, mid, y, {
      size: 11.4,
      color: C.goldPure,
      weight: 'bold',
      align: 'center',
      softBackdrop: true,
      backdropColor: 'rgba(11,15,25,0.92)',
      padX: 6,
      padY: 2
    });
    ctx.restore();
  }

  function buildCrashCandles() {
    if (typeof root.genBrownianCandles === 'function') {
      return root.genBrownianCandles(16, {
        start: 3.12,
        vol: 0.014,
        seed: 20260331,
        shocks: [
          { idx: 9, ret: -0.048 },
          { idx: 11, ret: -0.062 },
          { idx: 13, ret: -0.045 }
        ],
        targetRet: -0.145
      });
    }
    var pts = [3.12, 3.14, 3.11, 3.13, 3.10, 3.08, 3.09, 3.06, 3.04, 2.90, 2.86, 2.69, 2.71, 2.59, 2.62, 2.66];
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      var o = i === 0 ? 3.12 : pts[i - 1];
      var c = pts[i];
      out.push({ o: o, c: c, h: Math.max(o, c) + 0.03, l: Math.min(o, c) - 0.03 });
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  // Act 1 & Act 2 Histogram + Crash TV K-Line + Caliper Distance Ruler + Rebound
  // ---------------------------------------------------------------------------
  function drawSandHistogram(ctx, rect, p, t, alpha, crashCandles, isDocked) {
    if (alpha <= 0.01) {
      return { workSum: 0.05, usedRatio: 1, layers: [] };
    }

    var rx = rect.x;
    var ry = rect.y;
    var rw = rect.w;
    var rh = rect.h;
    var scaleRatio = clamp01(rw / 476);

    var padL = 12 * scaleRatio;
    var padR = 12 * scaleRatio;
    var histW = Math.max(40, rw - padL - padR);
    var baseY = ry + rh - 34 * scaleRatio;
    var topY = ry + 26 * scaleRatio;
    var plotH = Math.max(36, baseY - topY);

    var nBins = BASE_BINS.length;
    var slotW = histW / nBins;
    var blockW = Math.max(6, slotW - Math.max(3, 12 * scaleRatio));
    var blockH = Math.min(26 * scaleRatio, plotH / 6.5);
    var gapY = Math.max(1.5, 3.8 * scaleRatio);

    function binX(bi) {
      return rx + padL + bi * slotW + (slotW - blockW) * 0.5;
    }

    function rowY(ri) {
      return baseY - (ri + 1) * (blockH + gapY) + gapY;
    }

    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);

    // 1. Subtle crimson left-tail danger glow rising as sand lands (or pulses gently in Act 1)
    var act1RiskPulse = (!isDocked && p > 0.06 && p < 0.185)
      ? (0.55 + 0.45 * Math.sin(t * 4.5)) * plateauEnv(p, 0.06, 0.185, 0.20)
      : 0;
    var tailGlow = Math.max(act1RiskPulse * 0.65, clamp01(seg(p, 0.19, 0.355)));
    if (tailGlow > 0.01) {
      var tg = ctx.createLinearGradient(rx + padL, baseY, rx + padL, topY);
      tg.addColorStop(0, 'rgba(239,83,80,' + (0.24 * tailGlow).toFixed(3) + ')');
      tg.addColorStop(0.65, 'rgba(251,146,60,' + (0.08 * tailGlow).toFixed(3) + ')');
      tg.addColorStop(1, 'rgba(239,83,80,0)');
      ctx.fillStyle = tg;
      ctx.fillRect(rx + padL - 4, topY, slotW * 2.15, baseY - topY);
    }

    // 2. Realistic crash TV K-line silhouette softly anchored over the left crash tail
    var kAlpha = easeOutCubic(seg(p, 0.03, 0.09)) * (isDocked ? 0.34 : 0.54);
    if (kAlpha > 0.01 && typeof root.drawTVCandles === 'function' && crashCandles && crashCandles.length) {
      var kw = slotW * 2.12;
      var kh = Math.max(24, plotH * 0.34);
      var kx = rx + padL + 2;
      var ky = topY + 2;
      root.drawTVCandles(ctx, crashCandles, kx, ky, kw, kh, {
        alpha: kAlpha,
        upColor: '#ef5350',
        downColor: '#26a69a',
        gridLines: 2,
        gridColor: 'rgba(148,163,184,0.06)',
        crashBracket: (!isDocked && scaleRatio > 0.72) ? {
          startIdx: 9, endIdx: 14, color: 'rgba(239,83,80,0.82)', label: '左尾暴跌'
        } : null
      });
    }

    // 3. Act 1 Epistemic Risk Pulse: translucent ghost Q? silhouette on far-left tail!
    if (act1RiskPulse > 0.02 && !isDocked) {
      var ghostCounts = [3, 3, 2];
      ctx.save();
      ctx.globalAlpha = alpha * act1RiskPulse * 0.62;
      for (var gb = 0; gb < ghostCounts.length; gb++) {
        for (var gr = BASE_BINS[gb]; gr < ghostCounts[gb]; gr++) {
          roundRectPath(ctx, binX(gb), rowY(gr), blockW, blockH, 4);
          ctx.fillStyle = 'rgba(239,83,80,0.22)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(252,165,165,0.78)';
          ctx.lineWidth = 1.25;
          setDashSafe(ctx, [4, 3]);
          ctx.stroke();
          setDashSafe(ctx, []);
        }
      }
      // Dashed epistemic shift arc from calm peak toward left crash tail
      var arcX1 = binX(4) + blockW * 0.5;
      var arcY1 = rowY(4) - 10;
      var arcX2 = binX(0) + blockW * 0.65;
      var arcY2 = rowY(2) - 10;
      ctx.strokeStyle = C.crimsonBright;
      ctx.lineWidth = 1.8;
      setDashSafe(ctx, [5, 4]);
      ctx.beginPath();
      ctx.moveTo(arcX1, arcY1);
      ctx.quadraticCurveTo((arcX1 + arcX2) * 0.5, 62, arcX2, arcY2);
      ctx.stroke();
      setDashSafe(ctx, []);
      ctx.restore();

      var qAskA = plateauEnv(p, 0.075, 0.178, 0.18);
      if (qAskA > 0.02) {
        drawMathBare(ctx, '真实未来 $Q$ 可能更左偏？', (arcX1 + arcX2) * 0.5 + 16, 46, {
          size: 12.6,
          color: C.crimsonBright,
          weight: 'bold',
          align: 'center',
          alpha: qAskA,
          softBackdrop: true,
          padX: 8,
          padY: 3
        });
      }
    }

    // 4. Return axis baseline & clean ticks (-15% .. +10%)
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = Math.max(1.0, 1.5 * scaleRatio);
    ctx.beginPath();
    ctx.moveTo(rx + padL - 6, baseY + 1);
    ctx.lineTo(rx + padL + histW + 10, baseY + 1);
    ctx.stroke();

    if (!isDocked && scaleRatio > 0.65) {
      var tickPercs = [-15, -10, -5, 0, 5, 10];
      for (var ti = 0; ti < tickPercs.length; ti++) {
        var retVal = tickPercs[ti] / 100;
        var frac = (retVal - (-0.16)) / (0.12 - (-0.16));
        var tx = rx + padL + frac * histW;
        ctx.strokeStyle = 'rgba(148,163,184,0.38)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx, baseY + 1);
        ctx.lineTo(tx, baseY + 5.5);
        ctx.stroke();

        var tLbl = (tickPercs[ti] > 0 ? '+' : '') + tickPercs[ti] + '%';
        drawLabel(ctx, tLbl, tx, baseY + 15, {
          size: 10.2,
          mono: true,
          color: tickPercs[ti] <= -10 ? C.crimsonBright : C.slate,
          align: 'center'
        });
      }
      drawLabel(ctx, '组合收益率', rx + padL + histW + 4, baseY + 30, {
        size: 10.2, color: C.muted, align: 'right', weight: '500'
      });
    }

    // 5. Compute departed slots, layered work stack & cumulative W_1
    var introRise = easeOutCubic(seg(p, 0.00, 0.045));
    var departed = {};
    var workSum = 0;
    var layers = [];
    for (var mi = 0; mi < MOVES.length; mi++) {
      var mv = MOVES[mi];
      var u = seg(p, mv.t0, mv.t1);
      var ue = easeInOutCubic(u);
      if (u > 0.01) departed[mv.fromBin + ':' + mv.fromRow] = u;
      var wPart = mv.work * ue;
      workSum += wPart;
      if (wPart > 0.0001) {
        layers.push({ work: wPart, color: mv.layerColor, done: u >= 0.99 });
      }
    }

    var rejU = seg(p, REJECTED_MOVE.t0, REJECTED_MOVE.t1);
    var rejInFlight = (rejU > 0.01 && rejU < 0.99);

    // 6. Stationary blue P_hat sand blocks (and dashed ghost slots where lifted)
    for (var b = 0; b < nBins; b++) {
      for (var r = 0; r < BASE_BINS[b]; r++) {
        var bx = binX(b);
        var by = rowY(r);
        var key = b + ':' + r;

        if (departed[key] !== undefined) {
          ctx.save();
          ctx.strokeStyle = 'rgba(56,189,248,0.24)';
          ctx.lineWidth = 1;
          setDashSafe(ctx, [3, 2]);
          roundRectPath(ctx, bx, by, blockW, blockH, Math.max(2, 4 * scaleRatio));
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();
          continue;
        }

        if (rejInFlight && b === REJECTED_MOVE.fromBin && r === REJECTED_MOVE.fromRow) {
          ctx.save();
          ctx.strokeStyle = 'rgba(247,183,49,0.42)';
          ctx.lineWidth = 1;
          setDashSafe(ctx, [3, 2]);
          roundRectPath(ctx, bx, by, blockW, blockH, Math.max(2, 4 * scaleRatio));
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();
          continue;
        }

        var yAnim = lerp(baseY - blockH, by, introRise);
        roundRectPath(ctx, bx, yAnim, blockW, blockH, Math.max(2, 4 * scaleRatio));
        ctx.fillStyle = b <= 1 ? 'rgba(251,146,60,0.74)' : 'rgba(56,189,248,0.62)';
        ctx.fill();
        ctx.strokeStyle = b <= 1 ? 'rgba(253,186,116,0.92)' : 'rgba(125,211,252,0.82)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // 7. Arcing sand blocks (m_1..m_5) with distance caliper ruler d_i & work callout on Moves 1-3!
    for (var k = 0; k < MOVES.length; k++) {
      var m = MOVES[k];
      var mu = seg(p, m.t0, m.t1);
      if (mu <= 0.005) continue;
      var me = easeInOutCubic(mu);

      var sx = binX(m.fromBin);
      var sy = rowY(m.fromRow);
      var tx = binX(m.toBin);
      var ty = rowY(m.toRow);
      var arcPeakY = Math.min(sy, ty) - Math.min(82 * scaleRatio, plotH * 0.42) - k * 2 * scaleRatio;
      var ctrlX = (sx + tx) * 0.5;

      var inv = 1 - me;
      var cx = inv * inv * sx + 2 * inv * me * ctrlX + me * me * tx;
      var cy = inv * inv * sy + 2 * inv * me * arcPeakY + me * me * ty;

      // Dashed golden transfer arc while in flight
      if (mu > 0.02 && mu < 0.99) {
        ctx.save();
        ctx.strokeStyle = C.gold;
        ctx.globalAlpha = alpha * Math.sin(mu * Math.PI) * 0.84;
        ctx.lineWidth = Math.max(1.2, 2.0 * scaleRatio);
        setDashSafe(ctx, [5, 3]);
        ctx.beginPath();
        ctx.moveTo(sx + blockW * 0.5, sy + blockH * 0.5);
        ctx.quadraticCurveTo(ctrlX + blockW * 0.5, arcPeakY + blockH * 0.5, cx + blockW * 0.5, cy + blockH * 0.5);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();
      }

      // Moving/landed block
      var landed = mu >= 0.985;
      ctx.save();
      if (!landed) {
        ctx.shadowColor = C.gold;
        ctx.shadowBlur = 12;
      }
      roundRectPath(ctx, cx, cy, blockW, blockH, Math.max(2, 4 * scaleRatio));
      ctx.fillStyle = landed ? 'rgba(239,83,80,0.88)' : C.gold;
      ctx.fill();
      ctx.strokeStyle = landed ? C.crimsonBright : C.goldPure;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();

      // Moves 1-3: Horizontal Distance Caliper Ruler d_i + Bright Flat-Top Work Callout
      if (!isDocked && m.workFormula && m.win) {
        var fAlpha = plateauEnv(p, m.win[0], m.win[1], 0.14);
        if (fAlpha > 0.01) {
          // Caliper ruler spanning exact source -> destination bin centers (y = 66)
          drawHorizontalCaliper(ctx, sx + blockW * 0.5, tx + blockW * 0.5, 66, m.distLabel, fAlpha);

          // Crisp work formula cleanly above caliper (y = 32, alpha = 1.0 plateau)
          var fX = Math.max(210, Math.min(410, ctrlX + blockW * 0.5));
          drawMathBare(ctx, m.workFormula, fX, 32, {
            size: 13.0,
            color: C.goldPure,
            weight: 'bold',
            align: 'center',
            baseline: 'middle',
            alpha: fAlpha,
            softBackdrop: true,
            backdropColor: 'rgba(11,15,25,0.92)',
            padX: 9,
            padY: 4
          });
        }
      }
    }

    // 8. 6th attempted sand block: slams into golden barrier and BOUNCES BACK!
    if (rejInFlight && !isDocked) {
      var rsx = binX(REJECTED_MOVE.fromBin);
      var rsy = rowY(REJECTED_MOVE.fromRow);
      var wallX = binX(2) + blockW * 0.15;
      var wallY = rowY(2) - 42;

      var bouncePos;
      var hitFlash = 0;
      if (rejU < 0.44) {
        var uOut = easeOutCubic(rejU / 0.44);
        var midX = (rsx + wallX) * 0.5;
        var midY = Math.min(rsy, wallY) - 42;
        var io = 1 - uOut;
        bouncePos = {
          x: io * io * rsx + 2 * io * uOut * midX + uOut * uOut * wallX,
          y: io * io * rsy + 2 * io * uOut * midY + uOut * uOut * wallY
        };
      } else {
        var uBack = easeInOutCubic((rejU - 0.44) / 0.56);
        var retMidX = (wallX + rsx) * 0.5 + 14;
        var retMidY = Math.min(wallY, rsy) - 22;
        var ib = 1 - uBack;
        bouncePos = {
          x: ib * ib * wallX + 2 * ib * uBack * retMidX + uBack * uBack * rsx,
          y: ib * ib * wallY + 2 * ib * uBack * retMidY + uBack * uBack * rsy
        };
        hitFlash = Math.max(0, 1 - (rejU - 0.44) / 0.26);
      }

      // Glowing golden force-field barrier
      var shieldAlpha = Math.sin(clamp01(rejU) * Math.PI) * 0.92;
      ctx.save();
      ctx.globalAlpha = alpha * shieldAlpha;
      var sg = ctx.createLinearGradient(wallX - 6, wallY - 46, wallX - 6, baseY - 12);
      sg.addColorStop(0, 'rgba(247,183,49,0)');
      sg.addColorStop(0.5, 'rgba(247,183,49,0.92)');
      sg.addColorStop(1, 'rgba(247,183,49,0)');
      ctx.strokeStyle = sg;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(wallX - 6, wallY - 42);
      ctx.lineTo(wallX - 6, baseY - 14);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.shadowColor = hitFlash > 0.1 ? C.crimson : C.gold;
      ctx.shadowBlur = 10;
      roundRectPath(ctx, bouncePos.x, bouncePos.y, blockW, blockH, 4);
      ctx.fillStyle = hitFlash > 0.1 ? 'rgba(239,83,80,0.88)' : 'rgba(247,183,49,0.86)';
      ctx.fill();
      ctx.strokeStyle = C.goldPure;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();

      if (hitFlash > 0.05) {
        drawSpark(ctx, wallX - 4, wallY + blockH * 0.5, 16 * hitFlash + 6, C.goldPure, alpha * hitFlash, rejU * 9);
        drawMathBare(ctx, '预算耗尽 $\\cdot$ 弹回!', wallX + 12, wallY - 22, {
          size: 11.8,
          color: C.goldPure,
          weight: 'bold',
          align: 'center',
          alpha: hitFlash,
          softBackdrop: true
        });
      }
    }

    // 9. Clean bare distribution anchors (hidden once docked small)
    if (!isDocked && scaleRatio > 0.72) {
      drawMathBare(ctx, '经验分布 $\\hat{P}$ (300 情景)', binX(5) + blockW * 0.5, 146, {
        size: 12.0, color: C.blueBright, align: 'center', alpha: 0.94
      });
      var qLblAlpha = easeOutCubic(seg(p, 0.21, 0.26));
      if (qLblAlpha > 0.02) {
        drawMathBare(ctx, '恶化分布 $Q$', binX(0) + slotW * 0.85, rowY(3) - 18, {
          size: 12.0, color: C.crimsonBright, align: 'center', alpha: qLblAlpha, softBackdrop: true
        });
      }
    } else if (isDocked && p > 0.47) {
      drawMathBare(ctx, '$\\hat{P} \\to Q$', rx + rw * 0.5, ry + rh - 10, {
        size: 10.0, color: C.slate, align: 'center'
      });
    }

    ctx.restore();
    return { workSum: workSum, usedRatio: clamp01(workSum / RHO_VAL), layers: layers };
  }

  // ---------------------------------------------------------------------------
  // Act 3 Mini Ghost Histogram Silhouette
  // ---------------------------------------------------------------------------
  function drawMiniGhostHist(ctx, cx, cy, bars, scale, alpha, label) {
    if (alpha <= 0.015 || scale <= 0.05) return;
    var w = 48 * scale;
    var h = 26 * scale;
    var x0 = cx - w * 0.5;
    var baseY = cy + h * 0.5;
    var step = w / bars.length;

    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);

    ctx.strokeStyle = 'rgba(247,183,49,0.52)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0 - 2, baseY);
    ctx.lineTo(x0 + w + 2, baseY);
    ctx.stroke();

    for (var i = 0; i < bars.length; i++) {
      var bh = bars[i] * h;
      ctx.fillStyle = i <= 1 ? 'rgba(239,83,80,0.74)' : 'rgba(251,146,60,0.54)';
      ctx.fillRect(x0 + i * step + 1, baseY - bh, Math.max(1.5, step - 2), bh);
    }

    if (label && scale > 0.45) {
      drawMathBare(ctx, label, cx, cy - h * 0.5 - 10 * scale, {
        size: 10.5 * Math.min(1, scale + 0.15),
        color: C.goldBright,
        align: 'center'
      });
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Act 4 3-Stop Angle Schedule theta(p): 135 deg -> 90 deg (hold) -> 0 deg (lock)
  // ---------------------------------------------------------------------------
  function evalThetaDeg(p) {
    if (p <= 0.725) return 135;
    if (p <= 0.748) {
      return lerp(135, 90, easeInOutCubic(seg(p, 0.725, 0.748)));
    }
    if (p <= 0.785) {
      return 90;
    }
    if (p <= 0.818) {
      return lerp(90, 0, easeInOutCubic(seg(p, 0.785, 0.818)));
    }
    return 0;
  }

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-wasserstein-duality'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var crashCandles = buildCrashCandles();

    return factory(el, {
      title: 'Esfahani–Kuhn 强对偶与 Cauchy–Schwarz 上界证明',
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Sync subtitle bar (hidden automatically during --mute-exam)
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

        // Uniform 760x420 world fit
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        var bgVig = ctx.createRadialGradient(380, 210, 48, 380, 210, 460);
        bgVig.addColorStop(0, 'rgba(30,41,59,0.24)');
        bgVig.addColorStop(1, 'rgba(11,15,25,0)');
        ctx.fillStyle = bgVig;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // -------------------------------------------------------------------
        // Master 5-Act Timelines
        // -------------------------------------------------------------------
        var pDock = seg(p, 0.425, 0.485);
        var pHistFadeOut = 1 - easeInOutCubic(seg(p, 0.64, 0.68));
        var histAlpha = lerp(1.0, 0.18, easeInOutCubic(pDock)) * pHistFadeOut;

        var pRodFly = easeInOutCubic(seg(p, 0.49, 0.555));
        var pDiskSweep = easeOutCubic(seg(p, 0.545, 0.585));
        var pDiskSlide = easeInOutCubic(seg(p, 0.64, 0.685));

        var diskCx = lerp(392, 236, pDiskSlide);
        var diskCy = lerp(214, 224, pDiskSlide);

        // Impact flashes: Act 2 budget ceiling (0.356..0.388) & Act 4 collinear lock (0.818..0.855)
        var pCapFlash = seg(p, 0.356, 0.388);
        var pAlignFlash = seg(p, 0.818, 0.855);

        var alignShakeImp = (pAlignFlash > 0.005 && pAlignFlash < 0.72)
          ? Math.pow(1 - pAlignFlash / 0.72, 2.0) * 0.66
          : 0;
        var shake = (alignShakeImp > 0.005 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, alignShakeImp, t, { maxAmp: 2.8, freq: 44 })
          : null;

        // -------------------------------------------------------------------
        // ACT 1 & ACT 2 (Docked in Act 3): Empirical Histogram P_hat -> Q
        // -------------------------------------------------------------------
        var histFromRect = { x: 64, y: 66, w: 476, h: 294 };
        var histToRect = { x: 18, y: 18, w: 170, h: 108 };
        var histInfo = { workSum: 0.05, usedRatio: 1, layers: [] };

        if (histAlpha > 0.01) {
          var isDocked = pDock > 0.40;
          if (typeof root.tweenTransform === 'function') {
            root.tweenTransform(ctx, pDock, histFromRect, histToRect, function (c2, curRect) {
              histInfo = drawSandHistogram(c2, curRect, p, t, histAlpha, crashCandles, isDocked);
            });
          } else {
            histInfo = drawSandHistogram(ctx, histFromRect, p, t, histAlpha, crashCandles, isDocked);
          }
        }

        // -------------------------------------------------------------------
        // ACT 1 RIGHT: Seamless Recap from #38 w-wasserstein-concepts (ZERO box!)
        // -------------------------------------------------------------------
        var qPromptAlpha = plateauEnv(p, 0.005, 0.180, 0.08);
        if (qPromptAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = qPromptAlpha;
          drawLabel(ctx, '已定义 · 承接上幕核心量', 642, 152, {
            size: 11.2, color: C.slate, align: 'center', weight: '600'
          });
          drawMathBare(ctx, '分布球 $\\mathcal{B}_{\\tilde{\\rho}}(\\hat{P}),\\; \\rho = 0.05$', 642, 180, {
            size: 12.0, color: C.goldBright, align: 'center', weight: 'bold'
          });
          drawMathBare(ctx, '扰动损失 $\\delta^\\top x_k$', 642, 206, {
            size: 12.0, color: C.cyanBright, align: 'center', weight: 'bold'
          });
          var hintA = easeOutCubic(seg(p, 0.085, 0.125));
          if (hintA > 0.01) {
            drawMathBare(ctx, '$\\Rightarrow$ 最优传输 $W_1(\\hat{P}, Q)$', 642, 240, {
              size: 12.2, color: C.ivory, align: 'center', alpha: hintA, weight: 'bold'
            });
          }
          ctx.restore();
        }

        // -------------------------------------------------------------------
        // ACT 2 RIGHT: Layered Vertical Golden Budget Bar (x = 594, height = R_DISK = 108px)
        // -------------------------------------------------------------------
        var barX = 594;
        var barBotY = 314;
        var barTopY = barBotY - R_DISK; // 206
        var barMidY = (barTopY + barBotY) * 0.5; // 260

        var barEnter = easeOutCubic(seg(p, 0.175, 0.205));
        var barSlotAlpha = barEnter * (1 - easeInOutCubic(seg(p, 0.425, 0.46)));

        if (barSlotAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = barSlotAlpha;

          // Glass budget cylinder
          roundRectPath(ctx, barX - 9, barTopY, 18, R_DISK, 7);
          ctx.fillStyle = 'rgba(148,163,184,0.10)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(247,183,49,0.44)';
          ctx.lineWidth = 1.3;
          ctx.stroke();

          // Hard ceiling caliper plate at y = barTopY (rho = 0.050)
          var capSlam = easeOutCubic(seg(p, 0.354, 0.368));
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = lerp(2.0, 3.2, capSlam);
          ctx.beginPath();
          ctx.moveTo(barX - 20, barTopY);
          ctx.lineTo(barX + 20, barTopY);
          ctx.stroke();

          // Scale ticks (0.000, 0.025, 0.050)
          var tickVals = [
            { f: 0.0, txt: '0.000', col: C.muted },
            { f: 0.5, txt: '0.025', col: C.slate },
            { f: 1.0, txt: '0.050', col: C.goldBright }
          ];
          for (var vi = 0; vi < tickVals.length; vi++) {
            var tv = tickVals[vi];
            var ty = barBotY - tv.f * R_DISK;
            ctx.strokeStyle = tv.f === 1.0 ? C.gold : 'rgba(148,163,184,0.42)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(barX + 12, ty);
            ctx.lineTo(barX + 19, ty);
            ctx.stroke();
            drawLabel(ctx, tv.txt, barX + 24, ty, {
              size: 10.5, mono: true, color: tv.col, align: 'left'
            });
          }

          // Top ceiling equation & live cumulative readout
          drawMathBare(ctx, '预算上限 $\\rho = 0.05$', barX + 12, barTopY - 42, {
            size: 12.2, color: C.goldBright, align: 'center'
          });
          var curWStr = histInfo.workSum.toFixed(3);
          var atCap = histInfo.usedRatio >= 0.995;
          drawMathBare(ctx, '$W_1^{\\text{eff}} = ' + curWStr + '$', barX + 12, barTopY - 20, {
            size: 13.0, color: atCap ? C.gold : C.text, align: 'center', weight: 'bold'
          });

          // Bottom sum definition
          drawMathBare(ctx, '$\\sum m_i \\cdot d_i$', barX + 12, barBotY + 22, {
            size: 12.0, color: C.slate, align: 'center'
          });

          // Golden lock badge once budget hits 0.050
          if (p >= 0.356 && p < 0.435) {
            var lockA = easeOutCubic(seg(p, 0.356, 0.372)) * (1 - seg(p, 0.42, 0.435));
            ctx.save();
            ctx.globalAlpha = barSlotAlpha * lockA;
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.6;
            roundRectPath(ctx, barX - 44, barBotY + 38, 114, 24, 12);
            ctx.fillStyle = 'rgba(247,183,49,0.16)';
            ctx.fill();
            ctx.stroke();
            drawMathBare(ctx, '预算耗尽 $\\rho=0.05$', barX + 13, barBotY + 50, {
              size: 11.2, color: C.goldPure, align: 'center', weight: 'bold'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        if (pCapFlash > 0.005 && pCapFlash < 0.995 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, barX, barTopY, 46, pCapFlash, { color: C.gold, sparks: 12 });
        }

        // -------------------------------------------------------------------
        // ACT 3 & ACT 4/5: 2D Perturbation Plane (delta_fut, delta_put) + Golden Disk
        // -------------------------------------------------------------------
        var planeAlpha = easeOutCubic(seg(p, 0.515, 0.565));
        if (planeAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = planeAlpha * lerp(1.0, 0.88, easeInOutCubic(seg(p, 0.84, 0.88)));

          var axExt = R_DISK + 34; // 142px
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          var gStep = R_DISK * 0.5;
          for (var gi = -2; gi <= 2; gi++) {
            var gOff = gi * gStep;
            ctx.beginPath();
            ctx.moveTo(diskCx - axExt + 12, diskCy + gOff);
            ctx.lineTo(diskCx + axExt - 12, diskCy + gOff);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(diskCx + gOff, diskCy - axExt + 12);
            ctx.lineTo(diskCx + gOff, diskCy + axExt - 12);
            ctx.stroke();
          }

          drawArrow(ctx, diskCx - axExt, diskCy, diskCx + axExt, diskCy, C.axis, 1.4, 7.5);
          drawArrow(ctx, diskCx, diskCy + axExt, diskCx, diskCy - axExt, C.axis, 1.4, 7.5);

          drawMathBare(ctx, '$\\delta_{\\text{fut}}$', diskCx + axExt + 16, diskCy, {
            size: 13.0, color: C.blueBright, align: 'left'
          });
          drawMathBare(ctx, '$\\delta_{\\text{put}}$', diskCx, diskCy - axExt - 14, {
            size: 13.0, color: C.purple, align: 'center'
          });

          if (pDiskSweep > 0.01) {
            var sweepAng = pDiskSweep * Math.PI * 2;
            ctx.save();
            var diskGrad = ctx.createRadialGradient(diskCx, diskCy, 4, diskCx, diskCy, R_DISK);
            diskGrad.addColorStop(0, 'rgba(247,183,49,0.17)');
            diskGrad.addColorStop(0.78, 'rgba(247,183,49,0.09)');
            diskGrad.addColorStop(1, 'rgba(247,183,49,0.23)');

            ctx.beginPath();
            ctx.moveTo(diskCx, diskCy);
            ctx.arc(diskCx, diskCy, R_DISK, 0, sweepAng, false);
            ctx.closePath();
            ctx.fillStyle = diskGrad;
            ctx.fill();

            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.3;
            ctx.shadowColor = 'rgba(247,183,49,0.55)';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(diskCx, diskCy, R_DISK, 0, sweepAng, false);
            ctx.stroke();
            ctx.restore();

            if (pDiskSweep < 0.99) {
              var bx = diskCx + Math.cos(sweepAng) * R_DISK;
              var by = diskCy + Math.sin(sweepAng) * R_DISK;
              ctx.save();
              ctx.fillStyle = C.goldPure;
              ctx.shadowColor = C.gold;
              ctx.shadowBlur = 12;
              ctx.beginPath();
              ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }

          ctx.restore();
        }

        // -------------------------------------------------------------------
        // HERO MOTION: Layered Golden Budget Bar Detaches & Rotates 90° -> Disk Radius!
        // -------------------------------------------------------------------
        if (barEnter > 0.01 && pRodFly < 0.995) {
          var startCx = barX;
          var startCy = barMidY;
          var endCx = diskCx + R_DISK * 0.5;
          var endCy = diskCy;

          var curCx = lerp(startCx, endCx, pRodFly);
          var curCy = lerp(startCy, endCy, pRodFly) - Math.sin(pRodFly * Math.PI) * 52;
          var curAng = lerp(-Math.PI * 0.5, 0, pRodFly);
          var barThick = lerp(12.8, 3.6, pRodFly);

          if (pRodFly > 0.02) {
            ctx.save();
            ctx.strokeStyle = C.gold;
            ctx.globalAlpha = Math.sin(pRodFly * Math.PI) * 0.65;
            ctx.lineWidth = 1.7;
            setDashSafe(ctx, [5, 4]);
            ctx.beginPath();
            ctx.moveTo(startCx, startCy);
            ctx.quadraticCurveTo((startCx + endCx) * 0.5, Math.min(startCy, endCy) - 82, endCx, endCy);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
          }

          ctx.save();
          ctx.globalAlpha = barEnter;
          ctx.translate(curCx, curCy);
          ctx.rotate(curAng);
          var halfL = R_DISK * 0.5;

          if (pRodFly < 0.02) {
            // Layered shovel-by-shovel stack inside vertical budget bar!
            var accPx = 0;
            for (var li = 0; li < histInfo.layers.length; li++) {
              var lay = histInfo.layers[li];
              var segPx = (lay.work / RHO_VAL) * R_DISK;
              if (segPx < 0.8) continue;
              ctx.save();
              if (histInfo.usedRatio >= 0.99) {
                ctx.shadowColor = 'rgba(247,183,49,0.45)';
                ctx.shadowBlur = 10;
              }
              roundRectPath(ctx, -halfL + accPx, -barThick * 0.5, segPx, barThick, 2.5);
              ctx.fillStyle = lay.color;
              ctx.fill();
              // Crisp dark hairline separating each shovel layer
              if (li > 0) {
                ctx.strokeStyle = 'rgba(11,15,25,0.72)';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(-halfL + accPx, -barThick * 0.5);
                ctx.lineTo(-halfL + accPx, barThick * 0.5);
                ctx.stroke();
              }
              ctx.restore();
              accPx += segPx;
            }
          } else {
            // Detached solid golden rod rotating 90 deg with caliper end-ticks
            ctx.shadowColor = C.gold;
            ctx.shadowBlur = 14;
            roundRectPath(ctx, -halfL, -barThick * 0.5, R_DISK, barThick, barThick * 0.5);
            ctx.fillStyle = C.gold;
            ctx.fill();
            ctx.shadowBlur = 0;

            ctx.strokeStyle = C.goldPure;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-halfL, -6); ctx.lineTo(-halfL, 6);
            ctx.moveTo(halfL, -6); ctx.lineTo(halfL, 6);
            ctx.stroke();
          }
          ctx.restore();

          if (pRodFly > 0.36 && pRodFly < 0.96) {
            var rLblA = Math.sin(clamp01((pRodFly - 0.36) / 0.60) * Math.PI);
            drawMathBare(ctx, '$r = \\rho = 0.05$', curCx, curCy - 20, {
              size: 12.2, color: C.goldPure, align: 'center', alpha: rLblA, softBackdrop: true
            });
          }
        } else if (pRodFly >= 0.995) {
          // Permanently docked horizontal radius (solid in Act 3, subtle dashed reference in Acts 4-5)
          var refDim = lerp(1.0, 0.52, pDiskSlide);
          ctx.save();
          ctx.globalAlpha = refDim;
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = lerp(2.6, 1.7, pDiskSlide);
          if (pDiskSlide > 0.5) setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          ctx.moveTo(diskCx, diskCy);
          ctx.lineTo(diskCx + R_DISK, diskCy);
          ctx.stroke();
          setDashSafe(ctx, []);

          ctx.fillStyle = C.goldPure;
          ctx.beginPath();
          ctx.arc(diskCx + R_DISK, diskCy, 3.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          drawMathBare(ctx, '$r = \\rho = 0.05$', diskCx + R_DISK * 0.5 + 2, diskCy + 16, {
            size: 11.4,
            color: C.goldBright,
            align: 'center',
            alpha: lerp(0.96, 0.72, pDiskSlide),
            softBackdrop: true,
            padX: 5,
            padY: 2
          });
        }

        // -------------------------------------------------------------------
        // ACT 3: Infinite Ghost Dilemma -> Collapse into 2D Finite Duality Disk!
        // -------------------------------------------------------------------
        var act3GhostEnv = easeOutCubic(seg(p, 0.462, 0.492)) * (1 - easeInOutCubic(seg(p, 0.635, 0.665)));
        if (act3GhostEnv > 0.01) {
          for (var gi2 = 0; gi2 < GHOST_DISTS.length; gi2++) {
            var gd = GHOST_DISTS[gi2];
            var startX = diskCx + Math.cos(gd.orbitAng) * gd.orbitDist;
            var startY = diskCy - Math.sin(gd.orbitAng) * gd.orbitDist;
            var endX = diskCx + gd.targetU * R_DISK;
            var endY = diskCy - gd.targetV * R_DISK;

            // Ghost distributions hover visibly during Dilemma (0.445..0.555), then collapse (0.555..0.625)
            var cStart = 0.555 + gd.stagger * 0.062;
            var cEnd = cStart + 0.044;
            var cu = easeInOutCubic(seg(p, cStart, cEnd));

            // Glowing duality thread once disk has swept
            var threadVis = easeOutCubic(seg(p, 0.545, 0.565));
            if (threadVis > 0.01) {
              ctx.save();
              ctx.globalAlpha = act3GhostEnv * threadVis * (0.28 + 0.48 * Math.sin(cu * Math.PI));
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.25;
              setDashSafe(ctx, [3, 3]);
              ctx.beginPath();
              ctx.moveTo(startX, startY);
              ctx.lineTo(endX, endY);
              ctx.stroke();
              setDashSafe(ctx, []);
              ctx.restore();
            }

            var gx = lerp(startX, endX, cu);
            var gy = lerp(startY, endY, cu);
            var gScale = lerp(1.0, 0.14, cu);
            var gAlpha = act3GhostEnv * lerp(0.88, 0.0, clamp01((cu - 0.62) / 0.38));
            drawMiniGhostHist(ctx, gx, gy, gd.bars, gScale, gAlpha, gd.label);

            var dotAppear = easeOutCubic(seg(cu, 0.70, 1.0));
            if (dotAppear > 0.01) {
              ctx.save();
              ctx.globalAlpha = act3GhostEnv * dotAppear;
              ctx.shadowColor = C.gold;
              ctx.shadowBlur = 10;
              ctx.fillStyle = gi2 === GHOST_DISTS.length - 1 ? C.crimsonBright : C.goldPure;
              ctx.beginPath();
              ctx.arc(endX, endY, 4.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.2;
              ctx.stroke();
              ctx.restore();
            }
          }

          // Phase 3A Dilemma Banner (0.455..0.530) -> cross-fades cleanly into Phase 3B Duality Theorem (0.545..0.640)
          var dilemmaAlpha = plateauEnv(p, 0.455, 0.530, 0.16);
          if (dilemmaAlpha > 0.01) {
            drawMathBare(
              ctx,
              '原始困境：无穷多个分布 $Q_1, Q_2, \\dots, Q_\\infty \\;\\rightarrow\\;$ 无法直接穷举 ✕',
              diskCx,
              378,
              {
                size: 13.0,
                color: C.crimsonBright,
                weight: 'bold',
                align: 'center',
                alpha: dilemmaAlpha,
                softBackdrop: true,
                padX: 10,
                padY: 4
              }
            );
          }

          var dualTxtAlpha = plateauEnv(p, 0.548, 0.642, 0.14);
          if (dualTxtAlpha > 0.01) {
            drawLabel(ctx, 'Esfahani & Kuhn (2018) 有限维对偶', diskCx, 358, {
              size: 11.2, color: C.slate, align: 'center', alpha: dualTxtAlpha, weight: '600'
            });
            drawMathBare(
              ctx,
              '无穷分布球 $W_1^{\\text{eff}}(\\hat{P}, Q) \\le 0.05 \\;\\equiv\\;$ 有限维圆盘 $\\|\\delta\\|_2 \\le 0.05$',
              diskCx,
              384,
              {
                size: 13.4,
                color: C.goldPure,
                align: 'center',
                alpha: dualTxtAlpha,
                softBackdrop: true,
                padX: 10,
                padY: 4
              }
            );
          }
        }

        // -------------------------------------------------------------------
        // ACT 4 & ACT 5: Cauchy-Schwarz 3-Stop Slow-Motion Sweep + Climax Formula
        // -------------------------------------------------------------------
        var act45Alpha = easeOutCubic(seg(p, 0.66, 0.695));
        if (act45Alpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = act45Alpha;

          var diskDimAct5 = lerp(1.0, 0.88, easeInOutCubic(seg(p, 0.84, 0.88)));

          // 1. Portfolio vector x_k = (-0.40, +0.30) in Quadrant II
          var xGrow = easeOutCubic(seg(p, 0.66, 0.695));
          var xDrawLen = 148 * xGrow;
          var xEndX = diskCx + XK_UX * xDrawLen;
          var xEndY = diskCy - XK_UY * xDrawLen;

          ctx.save();
          ctx.globalAlpha *= diskDimAct5;

          ctx.save();
          ctx.strokeStyle = 'rgba(34,211,238,0.28)';
          ctx.lineWidth = 1.2;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          ctx.moveTo(diskCx - XK_UX * 86, diskCy + XK_UY * 86);
          ctx.lineTo(diskCx + XK_UX * 162, diskCy - XK_UY * 162);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();

          drawArrow(ctx, diskCx, diskCy, xEndX, xEndY, C.cyan, 3.0, 10);

          if (xGrow > 0.65) {
            var xLblA = clamp01((xGrow - 0.65) / 0.35);
            drawMathBare(ctx, '$x_k = (-0.40,\\; +0.30)$', 120, 96, {
              size: 12.2, color: C.cyanBright, align: 'center', alpha: xLblA, softBackdrop: true
            });
            drawLabel(ctx, '空期货 + 买认沽', 120, 116, {
              size: 10.2, color: C.slate, align: 'center', alpha: xLblA * 0.92
            });
          }

          // 2. Adversary vector delta sweeping 3 crisp stops: 135° -> 90° -> 0°
          var dGrow = easeOutCubic(seg(p, 0.67, 0.695));
          var thetaDeg = evalThetaDeg(p);
          var thetaRad = thetaDeg * Math.PI / 180;
          var cosT = Math.cos(thetaRad);

          var dAng = XK_ANG - thetaRad;
          var dUx = Math.cos(dAng);
          var dUy = Math.sin(dAng);
          var dLen = R_DISK * dGrow;
          var dEndX = diskCx + dUx * dLen;
          var dEndY = diskCy - dUy * dLen;

          var projLen = dLen * cosT;
          var pEndX = diskCx + XK_UX * projLen;
          var pEndY = diskCy - XK_UY * projLen;

          var isObtuse = thetaDeg > 110;
          var isPerp = Math.abs(thetaDeg - 90) < 2.0;
          var isLocked = thetaDeg < 0.8;
          var lockFlashBoost = pAlignFlash > 0.01 ? Math.sin(pAlignFlash * Math.PI) : 0;

          // 3. Angle arc or emerald right-angle square
          if (dGrow > 0.75) {
            if (isPerp) {
              var sq = 16;
              var q1x = diskCx + XK_UX * sq;
              var q1y = diskCy - XK_UY * sq;
              var q2x = q1x + dUx * sq;
              var q2y = q1y - dUy * sq;
              var q3x = diskCx + dUx * sq;
              var q3y = diskCy - dUy * sq;

              ctx.save();
              ctx.strokeStyle = C.emerald;
              ctx.fillStyle = 'rgba(52,211,153,0.20)';
              ctx.lineWidth = 2.1;
              ctx.beginPath();
              ctx.moveTo(diskCx, diskCy);
              ctx.lineTo(q1x, q1y);
              ctx.lineTo(q2x, q2y);
              ctx.lineTo(q3x, q3y);
              ctx.closePath();
              ctx.fill();
              ctx.beginPath();
              ctx.moveTo(q1x, q1y);
              ctx.lineTo(q2x, q2y);
              ctx.lineTo(q3x, q3y);
              ctx.stroke();
              ctx.restore();

              drawMathBare(ctx, '$\\theta = 90° \\;\\Rightarrow\\; \\delta^\\top x_k = 0$', diskCx, 360, {
                size: 12.6, color: C.emerald, align: 'center', softBackdrop: true, padX: 8, padY: 3
              });
            } else if (thetaDeg > 6.0) {
              var cStart = -XK_ANG;
              var cEnd = -dAng;
              ctx.save();
              ctx.strokeStyle = isObtuse ? 'rgba(148,163,184,0.80)' : 'rgba(253,230,138,0.76)';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(diskCx, diskCy, 30, cStart, cEnd, false);
              ctx.stroke();
              ctx.restore();

              var midAng = (XK_ANG + dAng) * 0.5;
              var tLblX = diskCx + Math.cos(midAng) * 48;
              var tLblY = diskCy - Math.sin(midAng) * 48;
              drawMathBare(ctx, '$\\theta=' + Math.round(thetaDeg) + '°$', tLblX, tLblY, {
                size: 10.8, color: isObtuse ? C.text : C.goldBright, align: 'center', softBackdrop: true, padX: 4, padY: 1
              });
            }
          }

          // 4. Orthogonal projection drop-line + right-angle square at foot
          var perpDist = Math.hypot(dEndX - pEndX, dEndY - pEndY);
          if (perpDist > 6 && dGrow > 0.5) {
            ctx.save();
            ctx.strokeStyle = isPerp ? 'rgba(52,211,153,0.72)' : (projLen < 0 ? 'rgba(148,163,184,0.62)' : 'rgba(247,183,49,0.68)');
            ctx.lineWidth = 1.5;
            setDashSafe(ctx, [4, 3]);
            ctx.beginPath();
            ctx.moveTo(dEndX, dEndY);
            ctx.lineTo(pEndX, pEndY);
            ctx.stroke();
            setDashSafe(ctx, []);

            if (Math.abs(projLen) > 10) {
              var fSq = 8.5;
              var nX = (dEndX - pEndX) / perpDist;
              var nY = (dEndY - pEndY) / perpDist;
              var sgn = projLen >= 0 ? -1 : 1;
              var uxC = XK_UX;
              var uyC = -XK_UY;
              var r1x = pEndX + sgn * fSq * uxC;
              var r1y = pEndY + sgn * fSq * uyC;
              var r2x = r1x + fSq * nX;
              var r2y = r1y + fSq * nY;
              var r3x = pEndX + fSq * nX;
              var r3y = pEndY + fSq * nY;
              ctx.strokeStyle = projLen < 0 ? 'rgba(148,163,184,0.75)' : 'rgba(247,183,49,0.78)';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(r1x, r1y);
              ctx.lineTo(r2x, r2y);
              ctx.lineTo(r3x, r3y);
              ctx.stroke();
            }
            ctx.restore();
          }

          // 5. Glowing projection shadow segment along x_k
          if (Math.abs(projLen) > 2.5) {
            ctx.save();
            var shadowCol = projLen >= 0 ? (isLocked ? C.goldPure : C.gold) : C.blue;
            ctx.strokeStyle = shadowCol;
            ctx.lineCap = 'round';
            ctx.lineWidth = 7.5 + 4.5 * lockFlashBoost;
            ctx.globalAlpha = act45Alpha * diskDimAct5 * (0.34 + 0.36 * lockFlashBoost);
            ctx.beginPath();
            ctx.moveTo(diskCx, diskCy);
            ctx.lineTo(pEndX, pEndY);
            ctx.stroke();

            ctx.lineWidth = 3.2;
            ctx.globalAlpha = act45Alpha * diskDimAct5 * 0.95;
            ctx.stroke();
            ctx.restore();
          } else if (isPerp) {
            ctx.save();
            ctx.fillStyle = C.emerald;
            ctx.shadowColor = C.emerald;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(diskCx, diskCy, 5.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // 6. Red-gold adversary vector delta
          var dCol = isLocked ? C.goldPure : '#fb7185';
          drawArrow(ctx, diskCx, diskCy, dEndX, dEndY, dCol, isLocked ? 3.2 : 2.7, 9.5);

          // Label for delta (locked label nudged well down-left off arrow shaft!)
          if (dGrow > 0.65) {
            var dLblX = isLocked ? (dEndX - 28) : (diskCx + dUx * (R_DISK + 18));
            var dLblY = isLocked ? (dEndY + 30) : (diskCy - dUy * (R_DISK + 18));
            drawMathBare(ctx, isLocked ? '$\\delta \\parallel x_k$' : '$\\delta$', dLblX, dLblY, {
              size: isLocked ? 12.6 : 13.0,
              color: isLocked ? C.goldPure : '#fda4af',
              align: 'center',
              softBackdrop: true,
              padX: 5,
              padY: 2
            });
          }

          if (lockFlashBoost > 0.02) {
            drawSpark(ctx, dEndX, dEndY, 15 + 10 * lockFlashBoost, C.goldPure, lockFlashBoost, p * 9);
          }
          if (pAlignFlash > 0.005 && pAlignFlash < 0.995 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, dEndX, dEndY, 50, pAlignFlash, { color: C.gold, sparks: 12 });
          }

          ctx.restore(); // end diskDimAct5

          // -----------------------------------------------------------------
          // RIGHT HALF (x = 420..726): Live Projection Gauge + 3-Stop Verdict + Act 5 Climax
          // -----------------------------------------------------------------
          var panelX = 420;
          var panelW = 304;
          var panelMidX = panelX + panelW * 0.5; // 572

          var extraLoss = RHO_VAL * XK_NORM * cosT; // [-0.0177 .. +0.0250]
          var maxLoss = RHO_VAL * XK_NORM; // 0.0250
          var gaugeAlpha = easeOutCubic(seg(p, 0.67, 0.705));

          if (gaugeAlpha > 0.01) {
            ctx.save();
            ctx.globalAlpha = act45Alpha * gaugeAlpha;

            drawMathBare(
              ctx,
              '额外最坏损失 $\\delta^\\top x_k = \\|\\delta\\|_2 \\|x_k\\|_2 \\cos\\theta$',
              panelMidX,
              64,
              { size: 12.4, color: C.text, align: 'center' }
            );

            var signStr = extraLoss > 0.0004 ? '+' : (extraLoss < -0.0004 ? '-' : '');
            var valStr = signStr + Math.abs(extraLoss).toFixed(4);
            var valCol = isPerp ? C.emerald : (isLocked ? C.goldPure : (extraLoss < 0 ? C.blueBright : C.orange));
            drawMathBare(
              ctx,
              '$= 0.05 \\times 0.50 \\times \\cos(' + Math.round(thetaDeg) + '°) = ' + valStr + '$',
              panelMidX,
              90,
              { size: 12.8, color: valCol, align: 'center', weight: 'bold' }
            );

            // Clean open horizontal gauge track (zero card frame!)
            var gTrackY = 118;
            var gTrackH = 11;
            var gLeft = panelX + 6;
            var gRight = panelX + panelW - 6; // 718
            // Zero tick sits cleanly at gLeft + 106 so -0.0177 (-100px) and +0.0250 (+186px) both fit!
            var gZeroX = gLeft + 110;
            var posSpan = gRight - gZeroX; // 182px -> +0.0250

            roundRectPath(ctx, gLeft, gTrackY - gTrackH * 0.5, gRight - gLeft, gTrackH, 5.5);
            ctx.fillStyle = 'rgba(148,163,184,0.14)';
            ctx.fill();

            var fillPx = (extraLoss / maxLoss) * posSpan;
            if (Math.abs(fillPx) > 1.0) {
              var fx = fillPx >= 0 ? gZeroX : Math.max(gLeft, gZeroX + fillPx);
              var fw = fillPx >= 0 ? Math.min(gRight - gZeroX, fillPx) : (gZeroX - fx);
              var gGrad = ctx.createLinearGradient(gZeroX, 0, gRight, 0);
              gGrad.addColorStop(0, C.orange);
              gGrad.addColorStop(0.65, C.crimson);
              gGrad.addColorStop(1, C.goldPure);
              ctx.save();
              if (isLocked) {
                ctx.shadowColor = C.gold;
                ctx.shadowBlur = 12;
              }
              roundRectPath(ctx, fx, gTrackY - gTrackH * 0.5, fw, gTrackH, 4.5);
              ctx.fillStyle = fillPx >= 0 ? gGrad : 'rgba(56,189,248,0.72)';
              ctx.fill();
              ctx.restore();
            }

            // Zero tick & right ceiling tick (+rho ||x_k||_2)
            ctx.strokeStyle = isPerp ? C.emerald : C.slate;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(gZeroX, gTrackY - 10);
            ctx.lineTo(gZeroX, gTrackY + 10);
            ctx.stroke();

            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(gRight, gTrackY - 11);
            ctx.lineTo(gRight, gTrackY + 11);
            ctx.stroke();

            drawMathBare(ctx, '$0$', gZeroX, gTrackY + 20, {
              size: 10.6, color: isPerp ? C.emerald : C.slate, align: 'center'
            });
            drawMathBare(ctx, '$+\\rho\\|x_k\\|_2 = 0.025$', gRight, gTrackY + 20, {
              size: 10.6, color: C.goldBright, align: 'right'
            });

            // Act 4 3-Stop Regime Commentary (y = 212..268, fades out before Act 5 derivation at p = 0.84)
            var act4NoteFade = 1 - easeInOutCubic(seg(p, 0.835, 0.852));
            if (act4NoteFade > 0.01) {
              var stop1A = plateauEnv(p, 0.675, 0.728, 0.14);
              var stop2A = plateauEnv(p, 0.742, 0.788, 0.14);
              var stop3A = easeOutCubic(seg(p, 0.812, 0.828)) * act4NoteFade;

              if (stop1A > 0.01) {
                drawLabel(ctx, '档 1 · 钝角 135°', panelMidX, 206, {
                  size: 12.0, color: C.blueBright, align: 'center', weight: '700', alpha: stop1A
                });
                drawMathBare(ctx, '投影落向负半轴（$-0.0177$）', panelMidX, 232, {
                  size: 12.6, color: C.text, align: 'center', alpha: stop1A
                });
                drawLabel(ctx, '反而帮我们赚钱 → 对手不会选 ✕', panelMidX, 258, {
                  size: 12.0, color: C.slate, align: 'center', weight: '600', alpha: stop1A
                });
              }

              if (stop2A > 0.01) {
                drawLabel(ctx, '档 2 · 正交 90°', panelMidX, 206, {
                  size: 12.0, color: C.emerald, align: 'center', weight: '700', alpha: stop2A
                });
                drawMathBare(ctx, '$\\cos 90° = 0 \\;\\Rightarrow\\; \\delta^\\top x_k = 0$', panelMidX, 232, {
                  size: 13.4, color: C.emerald, align: 'center', weight: 'bold', alpha: stop2A
                });
                drawLabel(ctx, '垂直方向零投影 → 毫无杀伤力', panelMidX, 258, {
                  size: 12.0, color: C.slate, align: 'center', weight: '600', alpha: stop2A
                });
              }

              if (stop3A > 0.01) {
                drawLabel(ctx, '档 3 · 同向锁定 0°', panelMidX, 206, {
                  size: 12.0, color: C.goldPure, align: 'center', weight: '700', alpha: stop3A
                });
                drawMathBare(ctx, '$\\delta \\parallel x_k \\;\\Rightarrow\\; \\cos 0° = 1$', panelMidX, 232, {
                  size: 13.4, color: C.goldPure, align: 'center', weight: 'bold', alpha: stop3A
                });
                drawLabel(ctx, '投影拉满 +0.0250 → 最坏打击！', panelMidX, 258, {
                  size: 12.0, color: C.crimsonBright, align: 'center', weight: '700', alpha: stop3A
                });
              }
            }

            ctx.restore();
          }

          // ACT 5: Two-Step Climax Derivation (p = 0.845..1.00, ZERO PPT boxes!)
          var step1Alpha = easeOutCubic(seg(p, 0.848, 0.878));
          var step2Alpha = easeOutCubic(seg(p, 0.882, 0.916));
          var handoffAlpha = easeOutCubic(seg(p, 0.922, 0.958));

          if (step1Alpha > 0.01) {
            ctx.save();
            ctx.globalAlpha = act45Alpha * step1Alpha;

            // Subtle golden hairline divider
            var divGrad = ctx.createLinearGradient(panelX + 18, 0, panelX + panelW - 18, 0);
            divGrad.addColorStop(0, 'rgba(247,183,49,0)');
            divGrad.addColorStop(0.5, 'rgba(247,183,49,0.55)');
            divGrad.addColorStop(1, 'rgba(247,183,49,0)');
            ctx.strokeStyle = divGrad;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(panelX + 18, 166);
            ctx.lineTo(panelX + panelW - 18, 166);
            ctx.stroke();

            drawLabel(ctx, 'Cauchy–Schwarz 不等式两步推导', panelMidX, 184, {
              size: 11.0, color: C.slate, align: 'center', weight: '600'
            });

            drawMathBare(
              ctx,
              '$\\delta^\\top x_k \\le \\|\\delta\\|_2 \\|x_k\\|_2 \\le \\rho \\|x_k\\|_2$',
              panelMidX,
              210,
              { size: 14.2, color: C.cyanBright, align: 'center', weight: 'bold' }
            );
            ctx.restore();
          }

          if (step2Alpha > 0.01) {
            ctx.save();
            ctx.globalAlpha = act45Alpha * step2Alpha;

            var eqHalo = ctx.createRadialGradient(panelMidX, 256, 10, panelMidX, 256, 146);
            eqHalo.addColorStop(0, 'rgba(247,183,49,0.18)');
            eqHalo.addColorStop(1, 'rgba(11,15,25,0)');
            ctx.fillStyle = eqHalo;
            ctx.fillRect(panelX - 10, 218, panelW + 20, 82);

            drawMathBare(
              ctx,
              '$\\max_{\\|\\delta\\|_2 \\le \\rho} \\delta^\\top x_k = \\rho \\|x_k\\|_2$',
              panelMidX,
              252,
              { size: 18.8, color: C.goldPure, align: 'center', weight: 'bold' }
            );

            drawMathBare(
              ctx,
              '同向取满 $\\delta^* = \\rho \\cdot \\frac{x_k}{\\|x_k\\|_2}$ 时取等',
              panelMidX,
              288,
              { size: 11.5, color: C.text, align: 'center' }
            );
            ctx.restore();
          }

          if (handoffAlpha > 0.01) {
            ctx.save();
            ctx.globalAlpha = act45Alpha * handoffAlpha;

            var pillX = panelX + 4;
            var pillY = 320;
            var pillW = panelW - 8; // 296
            var pillH = 54;

            roundRectPath(ctx, pillX, pillY, pillW, pillH, 27);
            ctx.fillStyle = 'rgba(247,183,49,0.09)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(247,183,49,0.34)';
            ctx.lineWidth = 1.1;
            ctx.stroke();

            drawMathBare(ctx, '名义 $\\text{CVaR} + \\rho \\|x_k\\|_2$', panelMidX, pillY + 18, {
              size: 12.6, color: C.ivory, align: 'center', weight: 'bold'
            });
            drawMathBare(ctx, '$\\rightarrow$ 下一幕：次微分集合与三维二阶锥 $\\mathcal{Q}^3$', panelMidX, pillY + 38, {
              size: 11.0, color: C.goldBright, align: 'center'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // Restrained golden vignette pulse on Act 2 cap lock & Act 4 collinear lock
        var vigPulse = 0;
        if (pCapFlash > 0.01 && pCapFlash < 0.99) {
          vigPulse = Math.max(vigPulse, Math.sin(pCapFlash * Math.PI) * 0.45);
        }
        if (pAlignFlash > 0.01 && pAlignFlash < 0.99) {
          vigPulse = Math.max(vigPulse, Math.sin(pAlignFlash * Math.PI) * 0.55);
        }
        if (vigPulse > 0.01 && typeof root.drawVignettePulse === 'function') {
          root.drawVignettePulse(ctx, WORLD_W, WORLD_H, vigPulse, C.gold);
        }

        if (shake && typeof shake.restore === 'function') {
          shake.restore(ctx);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
