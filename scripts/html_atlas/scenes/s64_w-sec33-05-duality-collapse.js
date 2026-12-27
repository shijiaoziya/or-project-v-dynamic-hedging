/**
 * Scene 64 (#w-sec33-05-duality-collapse): 强对偶：无穷多个分布坍缩为一项 ρ‖x‖₂
 * Section 3.3.5 (Part 1: Pure Single-Period Strong Duality) — 3-Act, 28.0s 3Blue1Brown Cinema (Wave R19)
 * 本幕唯一使命：不做推导，用实时因子乘积驱动的"上下界夹逼"锁定最坏增量 0.025，经由堆叠块→符号升级
 *   无缝过渡到单期 Esfahani–Kuhn 定理，并将 \text{CVaR}^{\hat{P}} + \rho\|x_k\|_2 0px 交接给 s69。
 *
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.20, 5.6 s): 0px 承接 s62 + VIOLET 分布球 + 极小极大 \sup_Q + 强对偶定义
 * Act 2 (p = 0.20..0.66, 12.9 s): 实时因子乘积驱动的上下界夹逼 (yOfVal 单一映射, axX = 556)
 *   - Phase 2a (0.20..0.38): 下界 barTopY = yOfVal(d_cur * 0.50) (s62 云图+直方图回调, 0.0000 -> 0.0250)
 *   - Phase 2b (0.38..0.58): 上界 plateY = yOfVal(D_ub * S_ub) 两步收紧:
 *       0.390..0.470 Lock 1 压低 D_ub: 0.070 -> 0.050 (U: 0.0490 -> 0.0350, 停顿 0.470..0.488)
 *       0.488..0.576 Lock 2 收紧 S_ub: 0.70  -> 0.50  (U: 0.0350 -> 0.0250, 精准夹逼)
 *   - Phase 2c (0.58..0.66): 0.0250 夹逼重合 + 无穷分布球坍缩入 GOLD 圆盘 (200,230) r=90
 * Act 3 (p = 0.66..1.00, 9.5 s): 无缝视觉桥 -> Esfahani–Kuhn 定理 -> 单层最小化 -> 0px 交接 s69
 *   - 0.66..0.75: GOLD 0.025 块滑行至 x=180 叠在 CYAN 名义 CVaR 上
 *   - 0.75..0.85: 0.025 -> 0.05 x 0.50 -> \rho ||x_k||_2 -> Esfahani & Kuhn (2018)
 *   - 0.85..0.94: \min \sup_Q CVaR^Q => \min [CVaR^{\hat{P}} + \rho ||x_k||_2]
 *   - 0.94..1.00: \text{CVaR}^{\hat{P}} + \rho\|x_k\|_2 滑至顶部居中 (390, 56), size 15.5, 0px 交接 s69
 *
 * Registers: window.SCENE_STUDIO['w-sec33-05-duality-collapse']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 28.0;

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
    slate: '#cbd5e1',
    muted: '#94a3b8',
    axis: 'rgba(148,163,184,0.46)',
    grid: 'rgba(148,163,184,0.10)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  // Exact 28.0s single-period subtitles covering [0.000, 1.010) seamlessly
  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.180,
      text: '分布鲁棒优化（DRO）旨在防范样本分布的估计误差，其原始形态是一个两层极小极大问题 $\\min_{x_k}\\sup_{Q \\in \\mathcal{B}_{\\tilde{\\rho}}(\\hat{P})}\\text{CVaR}^Q$。其中，外层负责寻找最优对冲仓位 $x_k$，内层则在 Wasserstein 分布球内遍历无穷多个候选分布 $Q$ 来评估最坏尾部损失；因为无穷维分布空间无法直接枚举，所以我们必须借助凸优化强对偶定理，将其转化为等价的可解形式。'
    },
    {
      p0: 0.180, p1: 0.366,
      text: '强对偶证明分为上下夹逼两步，首先从下方构造分布球内的可达下界。具体做法是保持 $285$ 个常规情景点原地静止，只将最差的 $15$ 个极端情景沿最坏方向 $\\delta^*$ 同步平移 $0.05$，由此得到一个合法的候选分布 $Q^*$；它的平均搬运成本 $\\frac{15}{300}\\times 0.05=0.0025=\\tilde{\\rho}$ 严格落在分布球边界上，且直接测得尾部风险增量 $\\Delta\\text{CVaR}$ 抬升至 $0.0250$，从而确定了最坏增量的可达下界。'
    },
    {
      p0: 0.366, p1: 0.644,
      text: '接下来，我们从上方收紧理论乘积上界 $\\Delta\\text{CVaR}\\le D_{\\text{ub}}\\cdot S_{\\text{ub}}$。根据前面推导的尾部集中封顶机制，最差 $15$ 个情景的平均位移上界 $D_{\\text{ub}}$ 从宽松估计 $0.070$ 收紧至 $0.050$；同时根据柯西–施瓦茨不等式，持仓灵敏度上界 $S_{\\text{ub}}$ 也从 $L_1$ 估计 $0.70$ 收紧至欧氏范数 $0.50$。两项相乘后，上界降至 $0.0250$ 并与下界精确重合，于是无穷维分布球无需任何近似就严格坍缩为二维圆盘。'
    },
    {
      p0: 0.644, p1: 1.010,
      text: '最后，我们将上下夹逼精确确定的最坏增量 $0.025 = 0.05 \\times 0.50 = \\rho\\|x_k\\|_2$ 叠加到名义经验尾部风险 $\\text{CVaR}^{\\hat{P}}$ 上，便得到了 Esfahani–Kuhn 精确强对偶定理。至此，原本无法求解的内层无穷维极值 $\\sup_Q$ 被彻底消去，单期分布鲁棒对冲问题严格等价于带有欧氏范数正则项的单层凸最小化问题 $\\min_{x_k}\\{\\text{CVaR}^{\\hat{P}} + \\rho\\|x_k\\|_2\\}$。'
    }
  ];

  // ---------------------------------------------------------------------------
  // Pure Math & Easing Helpers
  // ---------------------------------------------------------------------------
  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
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

  function drawVertHairline(ctx, x, y1, y2, alpha) {
    ctx.save();
    var grad = ctx.createLinearGradient(x, y1, x, y2);
    grad.addColorStop(0, 'rgba(148,163,184,0)');
    grad.addColorStop(0.16, 'rgba(148,163,184,' + (alpha !== undefined ? alpha : 0.20) + ')');
    grad.addColorStop(0.84, 'rgba(148,163,184,' + (alpha !== undefined ? alpha : 0.20) + ')');
    grad.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x, y1);
    ctx.lineTo(x, y2);
    ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Persistent Left Ball & Disk Constants (0px handoff match with s62 Act 3)
  // ---------------------------------------------------------------------------
  var DISK_CX = 200;
  var DISK_CY = 230;
  var DISK_R = 90;
  var BALL_R = 120;

  var DIR_X = -0.8;
  var DIR_Y = -0.6;
  var DELTA_TIP_X = DISK_CX + DIR_X * DISK_R;        // 128
  var DELTA_TIP_Y = DISK_CY + DIR_Y * DISK_R;        // 176
  var XK_LEN = 200 * (DISK_R / 110);                 // 163.636
  var XK_TIP_X = DISK_CX + DIR_X * XK_LEN;           // 69.09
  var XK_TIP_Y = DISK_CY + DIR_Y * XK_LEN;           // 131.82

  function buildMiniHistograms() {
    return [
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
  }

  var HISTOS = buildMiniHistograms();

  function buildCallbackCloud() {
    var seed = 20261227;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function gauss() {
      var u1 = Math.max(1e-7, rand());
      var u2 = rand();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }
    var pts = [];
    for (var i = 0; i < 300; i++) {
      var z1 = gauss();
      var z2 = gauss();
      var fut = clamp(z1, -2.3, 2.3);
      var put = clamp(-0.85 * z1 + Math.sqrt(1 - 0.85 * 0.85) * z2, -2.3, 2.3);
      pts.push({ fut: fut, put: put, x: 136 + fut * 32, y: 150 - put * 24 });
    }
    pts.sort(function (a, b) { return b.fut - a.fut; });
    for (var k = 0; k < pts.length; k++) {
      pts[k].isTail = k >= 285;
    }
    return pts;
  }

  function buildCallbackBars() {
    var heights = [];
    var tailSum = 0;
    for (var i = 0; i < 300; i++) {
      var u = i / 299;
      var h = 10 + 18 * Math.pow(u, 1.35) + (i >= 285 ? 16 * Math.pow((i - 284) / 15, 1.4) : 0);
      heights.push(h);
      if (i >= 285) tailSum += h;
    }
    return { heights: heights, tailAvg: tailSum / 15 };
  }

  var CLOUD_PTS = buildCallbackCloud();
  var BAR_DATA = buildCallbackBars();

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

  function drawGoldDiskAndVectors(ctx, diskAlpha, xkAlpha, deltaAlpha, showAxesAlpha) {
    if (showAxesAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha *= clamp01(showAxesAlpha);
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

    if (xkAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha *= clamp01(xkAlpha);
      drawArrow(ctx, DISK_CX, DISK_CY, XK_TIP_X, XK_TIP_Y, C.emerald, 2.4, 9, C.emerald);
      ctx.restore();
    }

    if (deltaAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha *= clamp01(deltaAlpha);
      drawArrow(ctx, DISK_CX, DISK_CY, DELTA_TIP_X, DELTA_TIP_Y, C.magenta, 2.5, 9, C.magenta);
      drawGlowDot(ctx, DELTA_TIP_X, DELTA_TIP_Y, 3.6, C.magentaBright, 0.65);
      ctx.restore();
    }
  }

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

    if (dashed) setDashSafe(ctx, [6, 5]);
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

  // ---------------------------------------------------------------------------
  // Act 2a Callback: s62 Panel 1 (300-pt cloud) + Panel 2 (300-bar hist)
  // Driven strictly by live dCur in [0.000, 0.050] and lbVal = dCur * 0.50
  // ---------------------------------------------------------------------------
  function drawPhase2aLowerCallbacks(ctx, alpha, moveT, dCur, lbVal, axX, barTopY) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);

    var cCx = 136;
    var cCy = 150;
    ctx.strokeStyle = 'rgba(148,163,184,0.26)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(42, cCy);
    ctx.lineTo(230, cCy);
    ctx.moveTo(cCx, 84);
    ctx.lineTo(cCx, 214);
    ctx.stroke();

    ctx.fillStyle = 'rgba(34,211,238,0.42)';
    for (var i = 0; i < 285; i++) {
      var pt = CLOUD_PTS[i];
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 1.45, 0, Math.PI * 2);
      ctx.fill();
    }

    var shiftPx = 28 * moveT;
    for (var ti = 285; ti < 300; ti++) {
      var tp = CLOUD_PTS[ti];
      var nx = tp.x + 0.8 * shiftPx;
      var ny = tp.y + 0.6 * shiftPx;

      if (shiftPx > 2.0) {
        ctx.strokeStyle = 'rgba(239,83,80,0.38)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 1.9, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(252,165,165,0.78)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(tp.x, tp.y);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        if (ti % 4 === 1 && shiftPx > 8) {
          drawArrow(ctx, tp.x, tp.y, nx, ny, C.crimsonBright, 1.2, 5.2, null);
        }
      }

      ctx.fillStyle = C.crimsonBright;
      ctx.beginPath();
      ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    dm(ctx, '285 点不动，最差 15 点移 $' + dCur.toFixed(3) + '$', 136, 232, {
      size: 10.8, color: C.crimsonBright, align: 'center', baseline: 'middle'
    });

    var hBaseY = 374;
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(38, hBaseY);
    ctx.lineTo(234, hBaseY);
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.34)';
    ctx.lineWidth = 1.0;
    setDashSafe(ctx, [3, 3]);
    ctx.beginPath();
    ctx.moveTo(180, 266);
    ctx.lineTo(180, hBaseY);
    ctx.stroke();
    setDashSafe(ctx, []);
    ctx.restore();

    var ordPitch = 136 / 285;
    ctx.fillStyle = 'rgba(34,211,238,0.40)';
    for (var oi = 0; oi < 285; oi++) {
      var bh0 = BAR_DATA.heights[oi];
      ctx.fillRect(40 + oi * ordPitch, hBaseY - bh0, 0.65, bh0);
    }

    var barLiftPx = 38 * moveT;
    for (var ri = 285; ri < 300; ri++) {
      var bx = 184 + (ri - 285) * 3.35;
      var rBase = BAR_DATA.heights[ri];
      ctx.fillStyle = 'rgba(239,83,80,0.56)';
      ctx.fillRect(bx, hBaseY - rBase, 2.7, rBase);

      if (barLiftPx > 0.4) {
        ctx.fillStyle = C.crimsonBright;
        ctx.fillRect(bx, hBaseY - rBase - barLiftPx, 2.7, barLiftPx);
      }
    }

    var baseCvarY = hBaseY - BAR_DATA.tailAvg;
    var curCvarY = baseCvarY - barLiftPx;

    if (barLiftPx > 1.0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239,83,80,0.34)';
      ctx.lineWidth = 1.0;
      setDashSafe(ctx, [3, 3]);
      ctx.beginPath();
      ctx.moveTo(40, baseCvarY);
      ctx.lineTo(234, baseCvarY);
      ctx.stroke();
      setDashSafe(ctx, []);

      ctx.fillStyle = 'rgba(34,211,238,0.14)';
      ctx.fillRect(184, curCvarY, 50, barLiftPx);
      ctx.restore();
    }

    ctx.save();
    ctx.strokeStyle = C.cyanBright;
    ctx.lineWidth = 1.8;
    setDashSafe(ctx, [4, 3]);
    ctx.beginPath();
    ctx.moveTo(40, curCvarY);
    ctx.lineTo(182, curCvarY);
    ctx.stroke();
    setDashSafe(ctx, []);
    ctx.beginPath();
    ctx.moveTo(182, curCvarY);
    ctx.lineTo(236, curCvarY);
    ctx.stroke();
    ctx.restore();

    dm(ctx, '$\\text{CVaR}_{0.95}$ 抬升 $+' + lbVal.toFixed(4) + '$', 42, curCvarY - 12, {
      size: 10.4, color: C.cyanBright, align: 'left', baseline: 'middle'
    });
    dm(ctx, '排序损失直方图（15 尾柱齐升）', 136, 392, {
      size: 10.8, color: C.muted, align: 'center', baseline: 'middle'
    });

    var proofA = easeOutCubic(seg(moveT, 0.12, 0.72));
    if (proofA > 0.01) {
      dm(ctx, '合规检验（在分布球内）：', 256, 124, {
        size: 11.4, color: C.violetBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: proofA
      });
      dm(ctx, '$\\frac{15}{300}\\times 0.05 = 0.0025 = \\tilde{\\rho}$', 256, 152, {
        size: 12.2, color: C.violetBright, align: 'left', baseline: 'middle', alpha: proofA
      });

      drawHairline(ctx, 256, 464, 180, 0.28 * proofA);

      dm(ctx, '合法分布 $Q^*$ 实测增损（$d = ' + dCur.toFixed(3) + '$）：', 256, 206, {
        size: 11.2, color: C.cyanBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: proofA
      });
      dm(ctx, '$\\Delta\\text{CVaR} = ' + dCur.toFixed(3) + ' \\times 0.50 = ' + lbVal.toFixed(4) + '$', 256, 234, {
        size: 12.0, color: C.cyanBright, align: 'left', baseline: 'middle', alpha: proofA
      });
    }

    if (moveT > 0.05) {
      var beamA = easeOutCubic(seg(moveT, 0.05, 0.35));
      var bx1 = 238;
      var by1 = curCvarY;
      var bx2 = axX - 18;
      var by2 = Math.min(340, Math.max(246, barTopY + 16));
      var cp1x = 390;
      var cp1y = by1;
      var cp2x = 472;
      var cp2y = Math.max(by2 + 16, 272);

      ctx.save();
      ctx.globalAlpha *= beamA * 0.88;
      ctx.strokeStyle = C.cyanBright;
      ctx.lineWidth = 1.8;
      ctx.shadowColor = C.cyan;
      ctx.shadowBlur = 10;
      setDashSafe(ctx, [6, 4]);
      ctx.beginPath();
      ctx.moveTo(bx1, by1);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, bx2 - 6, by2);
      ctx.stroke();
      setDashSafe(ctx, []);

      ctx.fillStyle = C.cyanBright;
      ctx.beginPath();
      ctx.moveTo(bx2 + 2, by2);
      ctx.lineTo(bx2 - 8, by2 - 4);
      ctx.lineTo(bx2 - 8, by2 + 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Act 2b Callback: Two-Stage Live Factor Tightening U(t) = D_ub(t) x S_ub(t)
  // ---------------------------------------------------------------------------
  function drawPhase2bUpperCallbacks(ctx, alpha, t2b1, t2b2, dUb, sUb, axX, plateY) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);

    var pL = 62;
    var pR = 224;
    var pB = 192;
    var pT = 92;
    function yOfShift(val) {
      return pB - (val / 0.078) * (pB - pT);
    }
    var ceilY = yOfShift(0.050);
    var curDubY = yOfShift(dUb);

    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(pL, pT - 6);
    ctx.lineTo(pL, pB);
    ctx.lineTo(pR + 6, pB);
    ctx.stroke();

    if (ceilY - curDubY > 0.8) {
      ctx.fillStyle = 'rgba(247,183,49,0.10)';
      ctx.fillRect(pL + 1, curDubY, pR - pL - 1, ceilY - curDubY);
    }

    ctx.save();
    ctx.strokeStyle = 'rgba(247,183,49,0.42)';
    ctx.lineWidth = 1.0;
    setDashSafe(ctx, [3, 3]);
    ctx.beginPath();
    ctx.moveTo(pL, ceilY);
    ctx.lineTo(pR, ceilY);
    ctx.stroke();
    setDashSafe(ctx, []);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = C.goldBright;
    ctx.lineWidth = 2.0;
    ctx.shadowColor = C.gold;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.moveTo(pL, curDubY);
    ctx.lineTo(pR, curDubY);
    ctx.stroke();
    ctx.restore();

    if (t2b1 > 0.02 && t2b1 < 0.98) {
      drawArrow(ctx, pR - 24, curDubY - 14, pR - 24, curDubY - 2, C.goldBright, 1.5, 5, null);
    }

    dm(ctx, '$0.05$', pL - 6, ceilY, {
      size: 9.8, color: C.goldBright, align: 'right', baseline: 'middle'
    });
    dm(ctx, '$0$', pL - 6, pB, {
      size: 9.5, color: C.muted, align: 'right', baseline: 'middle'
    });
    dm(ctx, '$D_{\\text{ub}} = ' + dUb.toFixed(3) + '$', pR, 82, {
      size: 10.4, color: C.goldBright, align: 'right', baseline: 'middle', weight: 'bold'
    });

    var mPts = [
      { m: 300, x: pL + 6,   y: yOfShift(0.0025) },
      { m: 60,  x: pL + 46,  y: yOfShift(0.0125) },
      { m: 30,  x: pL + 74,  y: yOfShift(0.0250) },
      { m: 15,  x: pL + 102, y: ceilY },
      { m: 5,   x: pL + 132, y: ceilY },
      { m: 1,   x: pR - 4,   y: ceilY }
    ];

    var xTickIdx = [0, 3, 5];
    for (var xi = 0; xi < xTickIdx.length; xi++) {
      var mp = mPts[xTickIdx[xi]];
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(mp.x, pB);
      ctx.lineTo(mp.x, pB + 4);
      ctx.stroke();
      dm(ctx, '$' + mp.m + '$', mp.x, pB + 13, {
        size: 9.5, color: mp.m === 15 ? C.goldBright : C.muted, align: 'center', baseline: 'middle'
      });
    }

    ctx.save();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 2.0;
    ctx.shadowColor = C.gold;
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.moveTo(mPts[0].x, mPts[0].y);
    for (var si = 1; si < mPts.length; si++) {
      ctx.lineTo(mPts[si].x, mPts[si].y);
    }
    ctx.stroke();
    ctx.restore();

    drawGlowDot(ctx, mPts[3].x, mPts[3].y, 3.4, C.goldBright, 0.72);

    dm(ctx, '① 来自 §3.3.4（收紧尾部平移上限）', 252, 120, {
      size: 11.2, color: C.slate, align: 'left', baseline: 'middle'
    });
    dm(ctx, '$D_{\\text{ub}} = ' + dUb.toFixed(3) + (t2b1 > 0.96 ? ' = \\rho$' : '\\ (\\rightarrow 0.050)$'), 252, 148, {
      size: 12.6, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold'
    });

    ctx.save();
    var xBloom = ctx.createRadialGradient(348, 224, 2, 348, 224, 26);
    xBloom.addColorStop(0, 'rgba(247,183,49,0.26)');
    xBloom.addColorStop(1, 'rgba(247,183,49,0)');
    ctx.fillStyle = xBloom;
    ctx.beginPath();
    ctx.arc(348, 224, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    dm(ctx, '$\\times$', 348, 224, {
      size: 18, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold'
    });

    var cCx2 = 142;
    var cCy2 = 326;
    var cR2 = 42;
    var rL1Max = cR2 * (0.70 / 0.50);
    var rCurSub = cR2 * (sUb / 0.50);
    var phi0 = Math.atan2(-0.6, -0.8);

    ctx.fillStyle = 'rgba(52,211,153,0.045)';
    ctx.fillRect(62, 260, cCx2 - 62, cCy2 - 260);
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(64, cCy2);
    ctx.lineTo(222, cCy2);
    ctx.moveTo(cCx2, 260);
    ctx.lineTo(cCx2, 390);
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.26)';
    ctx.lineWidth = 1.0;
    setDashSafe(ctx, [3, 4]);
    ctx.beginPath();
    ctx.arc(cCx2, cCy2, rL1Max, 0, Math.PI * 2);
    ctx.stroke();

    if (rCurSub - cR2 > 0.6) {
      ctx.strokeStyle = C.emeraldBright;
      ctx.lineWidth = 1.6;
      setDashSafe(ctx, [5, 3]);
      ctx.beginPath();
      ctx.arc(cCx2, cCy2, rCurSub, 0, Math.PI * 2);
      ctx.stroke();
    }
    setDashSafe(ctx, []);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = 'rgba(247,183,49,0.08)';
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cCx2, cCy2, cR2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    var xk2X = cCx2 + (-0.8) * 62;
    var xk2Y = cCy2 + (-0.6) * 62;
    drawArrow(ctx, cCx2, cCy2, xk2X, xk2Y, C.emerald, 2.2, 7.5, C.emerald);
    dm(ctx, '$x_k$', xk2X - 8, xk2Y - 6, {
      size: 11.0, color: C.emeraldBright, align: 'right', baseline: 'middle'
    });

    var thetaRad = lerp(1.92, 0.0, t2b2);
    var curAng = phi0 + thetaRad;
    var delX = cCx2 + Math.cos(curAng) * cR2;
    var delY = cCy2 + Math.sin(curAng) * cR2;

    var projLen = Math.cos(thetaRad) * cR2;
    var projX = cCx2 + (-0.8) * projLen;
    var projY = cCy2 + (-0.6) * projLen;
    if (Math.abs(thetaRad) > 0.06) {
      ctx.save();
      ctx.strokeStyle = 'rgba(232,121,249,0.45)';
      ctx.lineWidth = 1.0;
      setDashSafe(ctx, [3, 3]);
      ctx.beginPath();
      ctx.moveTo(delX, delY);
      ctx.lineTo(projX, projY);
      ctx.stroke();
      setDashSafe(ctx, []);
      ctx.restore();
    }

    drawArrow(ctx, cCx2, cCy2, delX, delY, C.magenta, 2.2, 7.5, C.magenta);
    drawGlowDot(ctx, delX, delY, 3.0, C.magentaBright, 0.65);

    dm(ctx, '$S_{\\text{ub}} = ' + sUb.toFixed(2) + '$', 206, 272, {
      size: 10.4, color: C.emeraldBright, align: 'left', baseline: 'middle', weight: 'bold'
    });
    if (t2b2 > 0.72) {
      var lockA = easeOutCubic(seg(t2b2, 0.72, 1.0));
      dm(ctx, '$\\delta^*$', delX - 10, delY + 14, {
        size: 11.0, color: C.magentaBright, align: 'right', baseline: 'middle', alpha: lockA
      });
      dm(ctx, '$\\theta = 0°$', cCx2 + cR2 + 6, cCy2 + 16, {
        size: 10.2, color: C.goldBright, align: 'left', baseline: 'middle', alpha: lockA
      });
    }

    dm(ctx, '② 来自 §3.3.3（粗界 $0.70 \\rightarrow$ 欧氏界 $0.50$）', 252, 298, {
      size: 11.0, color: C.slate, align: 'left', baseline: 'middle'
    });
    dm(ctx, '$S_{\\text{ub}} = ' + sUb.toFixed(2) + (t2b2 > 0.96 ? ' = \\|x_k\\|_2$' : '\\ (\\rightarrow 0.50)$'), 252, 326, {
      size: 12.4, color: C.emeraldBright, align: 'left', baseline: 'middle', weight: 'bold'
    });

    var beamT = easeOutCubic(seg(Math.max(t2b1, t2b2), 0.05, 0.45));
    if (beamT > 0.01) {
      var mergeX = 472;
      var mergeY = 224;
      var targetX = axX - 18;
      var targetY = Math.min(210, plateY - 4);

      ctx.save();
      ctx.globalAlpha *= beamT * 0.88;
      ctx.strokeStyle = C.goldBright;
      ctx.lineWidth = 1.6;
      ctx.shadowColor = C.gold;
      ctx.shadowBlur = 9;
      setDashSafe(ctx, [5, 4]);

      ctx.beginPath();
      ctx.moveTo(430, 148);
      ctx.quadraticCurveTo(mergeX, 148, mergeX, mergeY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(446, 326);
      ctx.quadraticCurveTo(mergeX, 326, mergeX, mergeY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(mergeX, mergeY);
      ctx.bezierCurveTo(486, Math.min(182, targetY - 10), 516, Math.min(186, targetY - 6), targetX - 6, targetY);
      ctx.stroke();
      setDashSafe(ctx, []);

      drawGlowDot(ctx, mergeX, mergeY, 3.0, C.goldBright, 0.65);

      ctx.fillStyle = C.goldBright;
      ctx.beginPath();
      ctx.moveTo(targetX + 2, targetY);
      ctx.lineTo(targetX - 8, targetY - 4);
      ctx.lineTo(targetX - 8, targetY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Act 3 (p = 0.660..1.000, 9.5 s): Unbroken Visual Bridge -> Theorem -> 0px Handoff to s69
  //   0.66..0.75: Pinched GOLD 0.025 block glides from axX=556 onto CYAN CVaR^{\hat{P}} at x=180
  //   0.75..0.85: 0.025 -> 0.05 x 0.50 -> \rho ||x_k||_2 -> Esfahani & Kuhn (2018)
  //   0.85..0.94: \min \sup_Q CVaR^Q => \min [CVaR^{\hat{P}} + \rho ||x_k||_2]
  //   0.94..1.00: CVaR^{\hat{P}} + \rho ||x_k||_2 glides smoothly to centered top (390, 56), size 15.5
  // ---------------------------------------------------------------------------
  function drawAct3BridgeAndHandoff(ctx, p) {
    var slideT = easeInOutCubic(seg(p, 0.660, 0.704));
    var baseIn = easeOutCubic(seg(p, 0.666, 0.696));
    var rightIn = easeOutCubic(seg(p, 0.680, 0.712));

    // Cleanly retire non-handoff elements BEFORE hero formula glides to top center (zero overlap)
    var restOut = 1 - easeInOutCubic(seg(p, 0.934, 0.952));
    var handoffT = easeInOutCubic(seg(p, 0.954, 0.986));

    // --- Left Stack Visual (x = 180): CYAN Nominal Block + Sliding/Docked GOLD Block ---
    if (restOut > 0.005) {
      ctx.save();
      ctx.globalAlpha *= restOut;

      var stackCx = 180;
      var stackW = 72;
      var baseYBot = 356;
      var baseH = 126;
      var baseYTop = baseYBot - baseH; // 230

      if (baseIn > 0.01) {
        ctx.save();
        ctx.globalAlpha *= baseIn;
        var cGrad = ctx.createLinearGradient(stackCx, baseYBot, stackCx, baseYTop);
        cGrad.addColorStop(0, 'rgba(34,211,238,0.22)');
        cGrad.addColorStop(1, 'rgba(34,211,238,0.44)');
        ctx.fillStyle = cGrad;
        ctx.fillRect(stackCx - stackW * 0.5, baseYTop, stackW, baseH);

        ctx.strokeStyle = C.cyan;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(stackCx - stackW * 0.5, baseYTop, stackW, baseH);
        ctx.restore();

        dm(ctx, '$\\text{CVaR}^{\\hat{P}}$', stackCx, baseYTop + baseH * 0.5, {
          size: 14, color: C.cyanBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: baseIn
        });
        dm(ctx, '名义风险', stackCx, baseYBot + 20, {
          size: 11.8, color: C.cyanBright, align: 'center', baseline: 'middle', alpha: baseIn
        });
      }

      var topBlockH = lerp(124, 96, slideT);
      var topBlockW = lerp(28, stackW, slideT);
      var topBlockCx = lerp(556, stackCx, slideT);
      var topBlockYBot = lerp(352, baseYTop, slideT);
      var topBlockYTop = topBlockYBot - topBlockH;

      ctx.save();
      var gGrad = ctx.createLinearGradient(topBlockCx, topBlockYBot, topBlockCx, topBlockYTop);
      gGrad.addColorStop(0, 'rgba(247,183,49,0.28)');
      gGrad.addColorStop(1, 'rgba(247,183,49,0.58)');
      ctx.fillStyle = gGrad;
      ctx.shadowColor = C.gold;
      ctx.shadowBlur = 12;
      ctx.fillRect(topBlockCx - topBlockW * 0.5, topBlockYTop, topBlockW, topBlockH);

      ctx.strokeStyle = C.goldBright;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(topBlockCx - topBlockW * 0.5, topBlockYTop, topBlockW, topBlockH);
      ctx.restore();

      if (slideT > 0.72) {
        var dockA = easeOutCubic(seg(slideT, 0.72, 1.0));
        var blkMidY = topBlockYTop + topBlockH * 0.5;
        if (p < 0.750) {
          var b1A = dockA * (1 - easeInOutCubic(seg(p, 0.740, 0.749)));
          if (b1A > 0.01) {
            dm(ctx, '$+0.025$', stackCx, blkMidY, {
              size: 13.5, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: b1A
            });
          }
        } else if (p < 0.798) {
          var b2A = easeOutCubic(seg(p, 0.752, 0.762)) * (1 - easeInOutCubic(seg(p, 0.788, 0.797)));
          if (b2A > 0.01) {
            dm(ctx, '$0.05\\times 0.50$', stackCx, blkMidY, {
              size: 11.4, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: b2A
            });
          }
        } else {
          var b3A = easeOutCubic(seg(p, 0.802, 0.814));
          if (b3A > 0.01) {
            dm(ctx, '$+\\rho\\|x_k\\|_2$', stackCx, blkMidY, {
              size: 12.6, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: b3A
            });
          }
        }

        var brX = stackCx - stackW * 0.5 - 16;
        ctx.save();
        ctx.globalAlpha *= dockA * 0.72;
        ctx.strokeStyle = C.slate;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(brX + 6, topBlockYTop);
        ctx.lineTo(brX, topBlockYTop);
        ctx.lineTo(brX, baseYBot);
        ctx.lineTo(brX + 6, baseYBot);
        ctx.stroke();
        ctx.restore();

        dm(ctx, '$\\sup_{Q}\\ \\text{CVaR}^{Q}$', brX - 8, (topBlockYTop + baseYBot) * 0.5, {
          size: 11.8, color: C.text, align: 'right', baseline: 'middle', alpha: dockA
        });
      }

      if (rightIn > 0.01) {
        drawVertHairline(ctx, 256, 86, 376, 0.22 * rightIn);
      }
      ctx.restore();
    }

    // --- Right Stage (x = 282..750) + Smooth Outgoing Handoff to s69 at (390, 56) ---
    if (rightIn > 0.01) {
      var rx = 282;
      var eqY = 178;
      var eqSz = 17.5;
      var supPrefix = '$\\sup_{Q}\\ \\text{CVaR}^{Q} =\\ $';
      var cvarPart = '$\\text{CVaR}^{\\hat{P}}\\ $';
      var goldPart = '$+\\ \\rho\\|x_k\\|_2$';

      var wPre = measureExprWidth(ctx, supPrefix, eqSz, 'normal');
      var wCvarEq = measureExprWidth(ctx, cvarPart, eqSz, 'normal');

      // Header line (retires with restOut)
      if (restOut > 0.01) {
        var hdrTxt = p < 0.800
          ? '最坏总风险 = 名义风险 + 刚锁定的最坏增量'
          : 'Esfahani–Kuhn 强对偶定理（一般符号升级）';
        var hdrCol = p < 0.800 ? C.slate : C.goldBright;
        dm(ctx, hdrTxt, rx, 112, {
          size: 13.0, color: hdrCol, align: 'left', baseline: 'middle', weight: 'bold', alpha: rightIn * restOut
        });

        // LHS "\sup_Q CVaR^Q =" retires cleanly during handoff
        dm(ctx, supPrefix, rx, eqY, {
          size: eqSz, color: C.text, align: 'left', baseline: 'middle', alpha: rightIn * restOut
        });
      }

      // 3-1 (0.66..0.75): CVaR^{\hat{P}} + 0.025
      if (p < 0.750) {
        dm(ctx, cvarPart, rx + wPre, eqY, {
          size: eqSz, color: C.text, align: 'left', baseline: 'middle', alpha: rightIn
        });
        var s1A = rightIn * (1 - easeInOutCubic(seg(p, 0.740, 0.749)));
        if (s1A > 0.01) {
          dm(ctx, '$+\\ 0.025$', rx + wPre + wCvarEq, eqY, {
            size: eqSz, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: s1A
          });
        }
      } else if (p < 0.798) {
        // 3-2a (0.75..0.798): CVaR^{\hat{P}} + 0.05 x 0.50 with color-coded tags underneath
        dm(ctx, cvarPart, rx + wPre, eqY, {
          size: eqSz, color: C.text, align: 'left', baseline: 'middle', alpha: rightIn
        });
        var s2A = easeOutCubic(seg(p, 0.752, 0.764)) * (1 - easeInOutCubic(seg(p, 0.788, 0.797)));
        if (s2A > 0.01) {
          var p05 = '$+\\ 0.05$';
          var pMul = '$\\ \\times\\ $';
          var p50 = '$0.50$';
          var w05 = measureExprWidth(ctx, p05, eqSz, 'bold');
          var wMul = measureExprWidth(ctx, pMul, eqSz, 'normal');
          var w50 = measureExprWidth(ctx, p50, eqSz, 'bold');
          var xBase = rx + wPre + wCvarEq;

          dm(ctx, p05, xBase, eqY, {
            size: eqSz, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: s2A
          });
          dm(ctx, pMul, xBase + w05, eqY, {
            size: eqSz, color: C.text, align: 'left', baseline: 'middle', alpha: s2A
          });
          dm(ctx, p50, xBase + w05 + wMul, eqY, {
            size: eqSz, color: C.emeraldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: s2A
          });

          dm(ctx, '尾部推离上限', xBase + w05 * 0.5, eqY + 34, {
            size: 10.8, color: C.goldBright, align: 'center', baseline: 'middle', alpha: s2A
          });
          dm(ctx, '持仓长度', xBase + w05 + wMul + w50 * 0.5 + 14, eqY + 34, {
            size: 10.8, color: C.emeraldBright, align: 'center', baseline: 'middle', alpha: s2A
          });
        }
      } else {
        // 3-2b (0.80..1.00): CVaR^{\hat{P}} + \rho ||x_k||_2 -> glides to (390, 56), size 15.5 for s69!
        var s3In = easeOutCubic(seg(p, 0.802, 0.816));
        var curSz = lerp(eqSz, 15.5, handoffT);
        var wCvarCur = measureExprWidth(ctx, cvarPart, curSz, 'normal');
        var wGoldCur = measureExprWidth(ctx, goldPart, curSz, 'bold');

        var targetX = 390 - (wCvarCur + wGoldCur) * 0.5;
        var curX = lerp(rx + wPre, targetX, handoffT);
        var curY = lerp(eqY, 56, handoffT);

        // Soft radial GOLD bloom behind +\rho||x_k||_2
        ctx.save();
        ctx.globalAlpha *= s3In * lerp(1.0, 0.72, handoffT);
        var gx = curX + wCvarCur + wGoldCur * 0.5;
        var gBloom = ctx.createRadialGradient(gx, curY, 4, gx, curY, 58);
        gBloom.addColorStop(0, 'rgba(247,183,49,0.24)');
        gBloom.addColorStop(1, 'rgba(247,183,49,0)');
        ctx.fillStyle = gBloom;
        ctx.beginPath();
        ctx.arc(gx, curY, 58, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Persistent Hero Handoff Formula: CVaR^{\hat{P}} (TEXT) + \rho||x_k||_2 (GOLD BRIGHT bold)
        dm(ctx, cvarPart, curX, curY, {
          size: curSz, color: C.text, align: 'left', baseline: 'middle', alpha: 1.0
        });
        dm(ctx, goldPart, curX + wCvarCur, curY, {
          size: curSz, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: s3In
        });

        // Upgrade cue & Esfahani-Kuhn caption (retire cleanly with restOut before handoff)
        if (restOut > 0.01) {
          var xBase3 = rx + wPre + wCvarEq;
          dm(ctx, '$0.05 \\rightarrow \\rho$，$0.50 \\rightarrow \\|x_k\\|_2$', xBase3, eqY - 32, {
            size: 11.2, color: C.goldBright, align: 'left', baseline: 'middle', alpha: s3In * restOut
          });
          dm(ctx, 'Esfahani & Kuhn (2018)：对任意仓位 $x_k$ 与一般传输方案均精确成立，无近似', rx, eqY + 38, {
            size: 11.0, color: C.slate, align: 'left', baseline: 'middle', alpha: s3In * restOut
          });
        }
      }

      // 3-3 (0.850..0.945): Single-Layer Minimization Morph cleanly below theorem
      var morphIn = easeOutCubic(seg(p, 0.850, 0.864));
      if (morphIn > 0.01 && restOut > 0.01) {
        var mA = morphIn * restOut;
        var mY = 304;
        var mSz = 17.0;
        var morphT = easeInOutCubic(seg(p, 0.868, 0.902));

        drawHairline(ctx, rx, 740, 256, 0.24 * mA);

        var pMin = '$\\min_{x_k}\\ $';
        var pSup = '$\\sup_{Q}\\ $';
        var pCvarQ = '$\\text{CVaR}^{Q}$';
        var pCvarP = '$[\\text{CVaR}^{\\hat{P}}\\ $';
        var pGold = '$+\\ \\rho\\|x_k\\|_2$';
        var pClose = '$]$';

        var wM = measureExprWidth(ctx, pMin, mSz, 'normal');
        var wS = measureExprWidth(ctx, pSup, mSz, 'normal');
        var wCP = measureExprWidth(ctx, pCvarP, mSz, 'normal');
        var wG = measureExprWidth(ctx, pGold, mSz, 'bold');

        dm(ctx, pMin, rx, mY, {
          size: mSz, color: C.text, align: 'left', baseline: 'middle', alpha: mA
        });

        var preFade = 1 - easeInOutCubic(seg(morphT, 0.04, 0.40));
        if (preFade > 0.01) {
          dm(ctx, pSup, rx + wM, mY, {
            size: mSz, color: C.crimsonBright, align: 'left', baseline: 'middle', alpha: mA * preFade
          });
          dm(ctx, pCvarQ, rx + wM + wS, mY, {
            size: mSz, color: C.text, align: 'left', baseline: 'middle', alpha: mA * preFade
          });
        }

        var diskPulse = Math.sin(clamp01(morphT) * Math.PI);
        if (diskPulse > 0.05) {
          var px = lerp(rx + wM + wS * 0.5, rx + wM + wCP + wG * 0.5, morphT);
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

        var postIn = easeOutCubic(seg(morphT, 0.56, 0.94));
        if (postIn > 0.01) {
          dm(ctx, pCvarP, rx + wM, mY, {
            size: mSz, color: C.text, align: 'left', baseline: 'middle', alpha: mA * postIn
          });
          dm(ctx, pGold, rx + wM + wCP, mY, {
            size: mSz, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: mA * postIn
          });
          dm(ctx, pClose, rx + wM + wCP + wG, mY, {
            size: mSz, color: C.text, align: 'left', baseline: 'middle', alpha: mA * postIn
          });
          dm(ctx, '单期：$\\sup_Q$ 彻底消失 $\\Rightarrow$ 单层凸最小化', rx, mY + 38, {
            size: 12.2, color: C.goldBright, align: 'left', baseline: 'middle', alpha: mA * postIn
          });
        }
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

        var bgGrad = ctx.createRadialGradient(390, 220, 30, 390, 220, 480);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Subtle impact shake strictly during Act 2c pinch contact (p 0.580..0.608)
        var pinchShake = 0;
        if (p >= 0.580 && p <= 0.608) {
          var sp = (p - 0.580) / 0.028;
          pinchShake = Math.sin(sp * Math.PI) * (1 - sp * 0.45);
        }
        var shakeHandle = null;
        if (pinchShake > 0.01 && typeof root.applyImpactShake === 'function') {
          shakeHandle = root.applyImpactShake(ctx, pinchShake, t, { maxAmp: 1.8, freq: 44 });
        }

        // =====================================================================
        // ACT 1 (p = 0.000..0.199, 5.6 s): Handoff from s62 -> Infinite Ball + Minimax
        // =====================================================================
        var act1Out = 1 - easeInOutCubic(seg(p, 0.180, 0.199));
        if (act1Out > 0.005 && p < 0.200) {
          ctx.save();
          ctx.globalAlpha *= act1Out;

          var dimT = easeInOutCubic(seg(p, 0.018, 0.058));
          var handoffLblOut = 1 - easeInOutCubic(seg(p, 0.018, 0.048));
          var vecFadeOut = 1 - easeInOutCubic(seg(p, 0.018, 0.054));

          drawGoldDiskAndVectors(ctx, lerp(1.0, 0.15, dimT), vecFadeOut, vecFadeOut, lerp(0.85, 0.0, dimT));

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

          var ballIn = easeOutCubic(seg(p, 0.028, 0.078));
          drawVioletBall(ctx, ballIn, false);

          if (ballIn > 0.01) {
            drawGlowDot(ctx, DISK_CX, DISK_CY, 4.4, C.cyan, 0.55 * ballIn);
            var phatA = easeOutCubic(seg(p, 0.052, 0.088));
            if (phatA > 0.01) {
              dm(ctx, '$\\hat{P}$', DISK_CX + 12, DISK_CY + 14, {
                size: 13, color: C.cyanBright, align: 'left', baseline: 'middle', alpha: phatA
              });
            }
          }

          var sphereLblA = easeOutCubic(seg(p, 0.056, 0.096));
          if (sphereLblA > 0.01) {
            dm(ctx, '$\\mathcal{B}_{\\tilde{\\rho}}(\\hat{P})$', DISK_CX, DISK_CY - BALL_R - 18, {
              size: 14, color: C.violetBright, align: 'center', baseline: 'middle', alpha: sphereLblA
            });
            dm(ctx, '$\\tilde{\\rho} = 0.0025$', DISK_CX, DISK_CY + BALL_R + 20, {
              size: 12, color: C.violet, align: 'center', baseline: 'middle', alpha: sphereLblA
            });
            dm(ctx, '球内：无穷多个候选分布 $Q$', DISK_CX, DISK_CY + BALL_R + 46, {
              size: 12, color: C.amberBright, align: 'center', baseline: 'middle', alpha: sphereLblA
            });
          }

          var histIn = easeOutCubic(seg(p, 0.040, 0.095));
          if (histIn > 0.01) {
            for (var hi = 0; hi < HISTOS.length; hi++) {
              var hItem = HISTOS[hi];
              var angOrb = hItem.ang0 + hItem.spd * t;
              var hx = DISK_CX + Math.cos(angOrb) * hItem.rOrb;
              var hy = DISK_CY + Math.sin(angOrb) * hItem.rOrb;
              drawMiniHistogram(ctx, hx, hy, hItem.bars, 0, hItem.worst, histIn * (hItem.worst ? 1.0 : 0.86));
            }
          }

          var rightIn = easeOutCubic(seg(p, 0.044, 0.090));
          if (rightIn > 0.01) {
            var eqX = 408;
            var eqY = 82;
            var eqSz = 17;
            var wMin = measureExprWidth(ctx, '$\\min_{x_k}\\ $', eqSz, 'normal');
            var wSup = measureExprWidth(ctx, '$\\sup_{Q \\in \\mathcal{B}_{\\tilde{\\rho}}(\\hat{P})}\\ $', eqSz, 'normal');

            dm(ctx, '$\\min_{x_k}\\ \\sup_{Q \\in \\mathcal{B}_{\\tilde{\\rho}}(\\hat{P})}\\ \\text{CVaR}^{Q}$', eqX, eqY, {
              size: eqSz, color: C.text, align: 'left', baseline: 'middle', alpha: rightIn
            });

            var underA = easeOutCubic(seg(p, 0.070, 0.112));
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

              ctx.shadowBlur = 0;
              ctx.strokeStyle = 'rgba(239,83,80,0.65)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(uMid, uY + 3);
              ctx.lineTo(uMid, uY + 14);
              ctx.stroke();
              ctx.restore();

              dm(ctx, '$\\sup$（取最坏）：无穷多个候选分布，无法枚举', 408, uY + 26, {
                size: 12.0, color: C.crimsonBright, align: 'left', baseline: 'middle', alpha: underA
              });
            }

            var defIn = easeOutCubic(seg(p, 0.105, 0.145));
            if (defIn > 0.01) {
              drawHairline(ctx, 408, 738, 168, 0.26 * defIn);
              dm(ctx, '强对偶：原问题与它的孪生对偶问题最优值相等', 408, 204, {
                size: 13, color: C.text, align: 'left', baseline: 'middle', weight: 'bold', alpha: defIn
              });

              var ruIn = easeOutCubic(seg(p, 0.132, 0.168));
              if (ruIn > 0.01) {
                dm(ctx, '§3.1 的 RU 公式就是一例：排序取最差 15 个 = 对 $\\eta$ 求最小', 408, 240, {
                  size: 11.4, color: C.muted, align: 'left', baseline: 'middle', alpha: ruIn
                });
              }
            }
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.200..0.659, 12.9 s): Live-Product-Driven Squeeze
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.202, 0.224));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.644, 0.659));
        var act2A = act2In * act2Out;
        if (act2A > 0.005 && p >= 0.200 && p < 0.660) {
          ctx.save();
          ctx.globalAlpha *= act2A;

          var ban2aA = easeOutCubic(seg(p, 0.204, 0.226)) * (1 - easeInOutCubic(seg(p, 0.366, 0.378)));
          if (ban2aA > 0.01) {
            dm(ctx, '① 下界（可达到）：复用 §3.3.4 构造合法分布 $Q^*$（最差 15 点沿 $\\delta^*$ 移 $0.05$）', 390, 28, {
              size: 12.8, color: C.cyanBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: ban2aA
            });
          }

          var ban2bA = easeOutCubic(seg(p, 0.384, 0.402)) * (1 - easeInOutCubic(seg(p, 0.566, 0.578)));
          if (ban2bA > 0.01) {
            dm(ctx, '② 上界（超不过）：§3.3.4 位移封顶 $\\times$ §3.3.3 最坏方向上界', 390, 28, {
              size: 12.8, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: ban2bA
            });
          }

          var ban2cA = easeOutCubic(seg(p, 0.582, 0.602));
          if (ban2cA > 0.01) {
            dm(ctx, '③ 下界 = 上界 = $0.025\\ \\Rightarrow$ 精确等号，无近似！', 390, 28, {
              size: 13.2, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: ban2cA
            });
          }

          // Single exact coordinate mapping yOfVal on Right Squeeze Axis (axX = 556)
          var axX = 556;
          var yZero = 352;
          var yMid = 228;
          var yTop = 104;
          function yOfVal(v) {
            return yZero - (v / 0.050) * (yZero - yTop);
          }

          dm(ctx, '最坏 CVaR 上升量', axX, 72, {
            size: 13, color: C.text, align: 'center', baseline: 'middle', weight: 'bold'
          });

          ctx.strokeStyle = 'rgba(148,163,184,0.48)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(axX, yZero + 4);
          ctx.lineTo(axX, yTop - 8);
          ctx.stroke();

          ctx.fillStyle = 'rgba(148,163,184,0.60)';
          ctx.beginPath();
          ctx.moveTo(axX, yTop - 13);
          ctx.lineTo(axX - 3.5, yTop - 5);
          ctx.lineTo(axX + 3.5, yTop - 5);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = 'rgba(148,163,184,0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(axX - 10, yZero);
          ctx.lineTo(axX + 26, yZero);
          ctx.stroke();

          var pinchT = easeOutCubic(seg(p, 0.580, 0.608));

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

            dm(ctx, tk.lbl, axX - 22, tk.lblY, {
              size: isPinched ? 12.8 : 11.2,
              color: isPinched ? C.goldBright : C.muted,
              align: 'right',
              baseline: 'middle',
              weight: isPinched ? 'bold' : 'normal'
            });
          }

          // Phase 2a: Lower bound strictly driven by barTopY = yOfVal(dCur * 0.50)
          var lbFrac = easeInOutCubic(seg(p, 0.220, 0.345));
          var dCur = lerp(0.000, 0.050, lbFrac);
          var lbVal = dCur * 0.50;
          var barTopY = yOfVal(lbVal);
          var barH = yZero - barTopY;
          if (barH > 0.5) {
            var barGrad = ctx.createLinearGradient(axX, yZero, axX, yMid);
            barGrad.addColorStop(0, C.cyan);
            barGrad.addColorStop(1, C.gold);
            ctx.fillStyle = barGrad;
            ctx.fillRect(axX - 14, barTopY, 28, barH);

            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(axX - 14, barTopY);
            ctx.lineTo(axX + 14, barTopY);
            ctx.stroke();

            var lbLblA = easeOutCubic(seg(p, 0.246, 0.300));
            if (lbLblA > 0.01) {
              ctx.save();
              ctx.globalAlpha *= lbLblA * 0.55;
              ctx.strokeStyle = C.cyan;
              ctx.lineWidth = 1.0;
              setDashSafe(ctx, [3, 3]);
              ctx.beginPath();
              ctx.moveTo(axX + 18, 304);
              ctx.lineTo(588, 304);
              ctx.stroke();
              setDashSafe(ctx, []);
              ctx.restore();

              dm(ctx, '下界（可达到）', 594, 304, {
                size: 12.2, color: C.cyanBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: lbLblA
              });
              dm(ctx, '构造 $Q^*$ 推到 $' + lbVal.toFixed(4) + '$', 594, 326, {
                size: 11.4, color: C.text, align: 'left', baseline: 'middle', alpha: lbLblA
              });
            }
          }

          // Phase 2b: Upper bound strictly driven by live product plateY = yOfVal(dUb * sUb)
          //   Stage 2b-1 (0.390..0.470): D_ub: 0.070 -> 0.050, S_ub = 0.70  => U: 0.0490 -> 0.0350
          //   Clear pause at 0.0350 during 0.470..0.488
          //   Stage 2b-2 (0.488..0.576): D_ub = 0.050, S_ub: 0.70 -> 0.50   => U: 0.0350 -> 0.0250
          var ubIn = easeOutCubic(seg(p, 0.380, 0.396));
          var t2b1 = easeInOutCubic(seg(p, 0.390, 0.470));
          var t2b2 = easeInOutCubic(seg(p, 0.488, 0.576));
          var dUb = lerp(0.070, 0.050, t2b1);
          var sUb = lerp(0.70, 0.50, t2b2);
          var uVal = dUb * sUb;
          var plateY = yOfVal(uVal);

          if (ubIn > 0.01) {
            var plateH = 7;
            ctx.save();
            ctx.globalAlpha *= ubIn;

            if (p < 0.580) {
              var yPause = yOfVal(0.0350);
              ctx.strokeStyle = 'rgba(247,183,49,0.34)';
              ctx.lineWidth = 1.0;
              setDashSafe(ctx, [2, 2]);
              ctx.beginPath();
              ctx.moveTo(axX - 10, yPause);
              ctx.lineTo(axX + 26, yPause);
              ctx.stroke();
              setDashSafe(ctx, []);
            }

            ctx.strokeStyle = 'rgba(247,183,49,0.58)';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(axX, Math.max(yTop - 6, plateY - 26));
            ctx.lineTo(axX, plateY - plateH);
            ctx.stroke();

            ctx.fillStyle = C.gold;
            ctx.beginPath();
            ctx.moveTo(axX, plateY - plateH);
            ctx.lineTo(axX - 4.5, plateY - plateH - 7);
            ctx.lineTo(axX + 4.5, plateY - plateH - 7);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = C.gold;
            ctx.shadowColor = C.gold;
            ctx.shadowBlur = 10;
            ctx.fillRect(axX - 14, plateY - plateH, 40, plateH);
            ctx.restore();

            var ubLblA = easeOutCubic(seg(p, 0.384, 0.408));
            if (ubLblA > 0.01) {
              ctx.save();
              ctx.globalAlpha *= ubLblA * 0.55;
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.0;
              setDashSafe(ctx, [3, 3]);
              ctx.beginPath();
              ctx.moveTo(axX + 28, plateY - 3);
              ctx.lineTo(588, 148);
              ctx.stroke();
              setDashSafe(ctx, []);
              ctx.restore();

              dm(ctx, '上界（$D_{\\text{ub}} \\times S_{\\text{ub}}$）', 594, 124, {
                size: 12.0, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: ubLblA
              });
              dm(ctx, '$' + dUb.toFixed(3) + ' \\times ' + sUb.toFixed(2) + ' = ' + uVal.toFixed(4) + '$', 594, 148, {
                size: 11.6, color: C.gold, align: 'left', baseline: 'middle', alpha: ubLblA
              });

              var stageCueOut = 1 - easeInOutCubic(seg(p, 0.568, 0.579));
              if (stageCueOut > 0.01 && p < 0.580) {
                var cueTxt = p < 0.484
                  ? '步① 压低 $D_{\\text{ub}} \\rightarrow 0.0350$'
                  : '步② 压低 $S_{\\text{ub}} \\rightarrow 0.0250$';
                var cueCol = p < 0.484 ? C.goldBright : C.emeraldBright;
                dm(ctx, cueTxt, 594, 172, {
                  size: 10.6, color: cueCol, align: 'left', baseline: 'middle', alpha: ubLblA * stageCueOut
                });
              }
            }
          }

          var p2aA = easeOutCubic(seg(p, 0.204, 0.228)) * (1 - easeInOutCubic(seg(p, 0.366, 0.378)));
          if (p2aA > 0.01) {
            drawPhase2aLowerCallbacks(ctx, p2aA, lbFrac, dCur, lbVal, axX, barTopY);
          }

          var p2bA = easeOutCubic(seg(p, 0.384, 0.402)) * (1 - easeInOutCubic(seg(p, 0.566, 0.578)));
          if (p2bA > 0.01) {
            drawPhase2bUpperCallbacks(ctx, p2bA, t2b1, t2b2, dUb, sUb, axX, plateY);
          }

          // Phase 2c (0.580..0.659): Pinch lock + infinite ball collapse into GOLD disk
          if (pinchT > 0.01) {
            ctx.save();
            ctx.globalAlpha *= pinchT * 0.85;
            ctx.strokeStyle = C.goldBright;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(axX + 28, yMid);
            ctx.lineTo(588, yMid);
            ctx.stroke();
            ctx.restore();

            var flashP = seg(p, 0.580, 0.625);
            if (flashP > 0.005 && flashP < 0.995 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, axX, yMid, 44, flashP, { color: C.gold, sparks: 12 });
            }

            dm(ctx, '下界 = 上界 = $0.025$', 594, 218, {
              size: 12.2, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: pinchT
            });
            dm(ctx, '精确等号，无近似', 594, 242, {
              size: 11.6, color: C.gold, align: 'left', baseline: 'middle', alpha: pinchT
            });

            var collapseT = easeInOutCubic(seg(p, 0.582, 0.628));
            ctx.save();
            ctx.globalAlpha *= pinchT;

            drawVioletBall(ctx, lerp(0.75, 0.24, collapseT), collapseT > 0.45);
            drawGoldDiskAndVectors(ctx, lerp(0.25, 1.0, collapseT), 0, collapseT, 0);
            drawGlowDot(ctx, DISK_CX, DISK_CY, 4.2, C.cyan, 0.55);

            for (var ci = 0; ci < HISTOS.length; ci++) {
              var cItem = HISTOS[ci];
              var angC0 = cItem.ang0 + cItem.spd * t * (1 - collapseT * 0.85);
              var rCur = lerp(cItem.rOrb, cItem.rEnd, collapseT);
              var dAng = cItem.angEnd - angC0;
              while (dAng > Math.PI) dAng -= Math.PI * 2;
              while (dAng < -Math.PI) dAng += Math.PI * 2;
              var angCur = angC0 + dAng * collapseT;
              var chx = DISK_CX + Math.cos(angCur) * rCur;
              var chy = DISK_CY + Math.sin(angCur) * rCur;
              drawMiniHistogram(ctx, chx, chy, cItem.bars, collapseT, cItem.worst, cItem.worst ? 1.0 : 0.86);
            }

            dm(ctx, '$\\hat{P}$', DISK_CX + 12, DISK_CY + 14, {
              size: 12.5, color: C.cyanBright, align: 'left', baseline: 'middle'
            });
            if (collapseT > 0.45) {
              var cLblA = easeOutCubic(seg(collapseT, 0.45, 0.95));
              dm(ctx, '$\\delta^*$', DELTA_TIP_X - 12, DELTA_TIP_Y + 14, {
                size: 13, color: C.magentaBright, align: 'right', baseline: 'middle', alpha: cLblA
              });
              dm(ctx, '$\\rho = 0.05$', DISK_CX + DISK_R + 8, DISK_CY, {
                size: 12.2, color: C.goldBright, align: 'left', baseline: 'middle', alpha: cLblA
              });
              dm(ctx, '无穷分布坍缩为 $\\rho$ 圆盘', DISK_CX, DISK_CY + BALL_R + 20, {
                size: 12.5, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: cLblA
              });
            }

            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.660..1.000, 9.5 s): Unbroken Visual Bridge -> 0px Handoff to s69
        // =====================================================================
        if (p >= 0.660) {
          drawAct3BridgeAndHandoff(ctx, p);
        }

        if (shakeHandle && typeof shakeHandle.restore === 'function') {
          shakeHandle.restore(ctx);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
