/**
 * Scene 64 (#w-sec33-05-duality-collapse): 强对偶：无穷多个分布坍缩为一项 ρ‖x‖₂
 * Section 3.3.5 — 3-Act, 32.0s 3Blue1Brown Mathematical Cinema (Wave R18 Callback Squeeze + Two-Period Promotion)
 * 本幕唯一使命：不做推导，通过复用 §3.3.4（s62）与 §3.3.3（s63）原件驱动"上下界夹逼"，展示
 *   Esfahani–Kuhn 结论（sup_Q CVaR^Q = CVaR^{\hat{P}} + \rho \|x_k\|_2），并用 3-4-5 直角三角形
 *   可视化两期保守上界推广 \rho(\|x_t\|_2 + 0.80\|x_{t+1}\|_2)。
 *
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.20, 6.4 s): 内层是无穷维的
 *   - Exact 0px incoming handoff from s62 (GOLD disk (200, 230), r = 90, x_k, \delta^*, 0.025)
 *     transitions into VIOLET Wasserstein ball (200, 230), r = 120 + 14 AMBER distributions;
 *     right stage displays Minimax \sup_Q (crimson underline) + Strong Duality & §3.1 RU example.
 *
 * Act 2 (p = 0.20..0.66, 14.7 s): 复用前两幕原件的上下界夹逼
 *   - Phase 2a (0.20..0.38): Lower bound (>= 0.025) — callbacks to s62 Panel 1 (300-pt cloud)
 *     + Panel 2 (300-bar histogram) + compliance proof pushing lower-bound bar from 0 to 0.025.
 *   - Phase 2b (0.38..0.55): Upper bound (<= 0.025) — Lock 1 callback to s62 Panel 3 plateau
 *     (<= 0.05) x Lock 2 callback to s63 Cauchy-Schwarz circle (<= 0.50) pushing GOLD clamp down.
 *   - Phase 2c (0.55..0.66): Pinch contact at 0.025 (GOLD flash + shake) + VIOLET ball collapses
 *     into GOLD disk (200, 230), r = 90 locking onto \delta^*.
 *
 * Act 3A (p = 0.66..0.78, 3.8 s): Esfahani & Kuhn (2018) 单期定理与 \sup_Q 变形
 * Act 3B (p = 0.78..0.93, 4.8 s): 两期推广几何（3-4-5 直角三角形 + 展开比长条 + 保守上界链）
 * Act 3C (p = 0.93..1.00, 2.2 s): 0px 交接 s65（GOLD 3D 圆锥切片落成 y = 0.05|x|，尖点 (330, 300)）
 *
 * Registers: window.SCENE_STUDIO['w-sec33-05-duality-collapse']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 32.0;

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

  // Exact 32.0s subtitles covering [0.00, 1.01) seamlessly across Act 1, 2, 3A, 3B, 3C
  var SUBTITLES = [
    {
      p0: 0.00, p1: 0.10,
      text: '分布鲁棒问题是"极小极大"：我们选仓位，对手在球内挑最坏分布。'
    },
    {
      p0: 0.10, p1: 0.20,
      text: '内层要在无穷多个分布上取最坏。强对偶：孪生的对偶问题与原问题最优值相等。'
    },
    {
      p0: 0.20, p1: 0.38,
      text: '下界（可达到）：复用 §3.3.4 把最差 15 个情景沿 $\\delta^*$ 各移 $0.05$，合规且实测 $\\Delta\\text{CVaR} = 0.025$。'
    },
    {
      p0: 0.38, p1: 0.55,
      text: '上界（超不过）：§3.3.4 保证尾部等效位移 $\\le 0.05$，§3.3.3 保证单位位移增损 $\\le 0.50$，乘积封顶 $0.025$。'
    },
    {
      p0: 0.55, p1: 0.66,
      text: '上下界在 $0.025$ 处精确重合，无穷多个分布坍缩为 $\\rho$ 圆盘，结论不含任何近似。'
    },
    {
      p0: 0.66, p1: 0.78,
      text: 'Esfahani–Kuhn 定理：最坏 CVaR = 名义 CVaR + $\\rho\\|x_k\\|_2$，$\\sup_Q$ 消失，化为单层最小化。'
    },
    {
      p0: 0.78, p1: 0.93,
      text: '推广到两期：用三角形不等式 $\\sqrt{a^2+b^2} \\le a + b$ 并对齐折扣 $0.80$，拆成保守上界 $\\rho(\\|x_t\\|_2 + 0.80\\|x_{t+1}\\|_2)$。'
    },
    {
      p0: 0.93, p1: 1.01,
      text: '把 $\\rho\\|x\\|_2$ 沿一维切开，得到原点带尖点的 V 形图 $y = 0.05|x|$，下一幕看它为何能锁零仓位。'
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

  // Deterministic Callback Data mirroring s62 Panel 1 (300-pt cloud) & Panel 2 (300-bar hist)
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
  // Act 2 Phase 2a Callback: s62 Panel 1 (300-pt cloud) + Panel 2 (300-bar hist)
  // ---------------------------------------------------------------------------
  function drawPhase2aLowerCallbacks(ctx, alpha, moveT, axX, barTopY) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);

    // 1. Top-Left: Mini 2D 300-point cloud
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

    dm(ctx, '285 点不动，最差 15 点移 $0.05$', 136, 232, {
      size: 10.8, color: C.crimsonBright, align: 'center', baseline: 'middle'
    });

    // 2. Bottom-Left: Mini 300-bar sorted loss histogram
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

    dm(ctx, '$\\text{CVaR}_{0.95}$ 抬升 $+0.025$', 42, curCvarY - 12, {
      size: 10.5, color: C.cyanBright, align: 'left', baseline: 'middle'
    });
    dm(ctx, '排序损失直方图（15 尾柱齐升）', 136, 392, {
      size: 10.8, color: C.muted, align: 'center', baseline: 'middle'
    });

    // 3. Middle-Left Proof Strip
    var proofA = easeOutCubic(seg(moveT, 0.15, 0.80));
    if (proofA > 0.01) {
      dm(ctx, '合规检验（在分布球内）：', 256, 124, {
        size: 11.4, color: C.violetBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: proofA
      });
      dm(ctx, '$\\frac{15}{300}\\times 0.05 = 0.0025 = \\tilde{\\rho}$', 256, 152, {
        size: 12.2, color: C.violetBright, align: 'left', baseline: 'middle', alpha: proofA
      });

      drawHairline(ctx, 256, 464, 180, 0.28 * proofA);

      dm(ctx, '合法分布 $Q^*$ 实测增损：', 256, 206, {
        size: 11.4, color: C.cyanBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: proofA
      });
      dm(ctx, '$\\Delta\\text{CVaR} = 0.05 \\times 0.50 = 0.025$', 256, 234, {
        size: 12.2, color: C.cyanBright, align: 'left', baseline: 'middle', alpha: proofA
      });
    }

    // 4. Luminous Dashed CYAN Beam routed cleanly UNDER $0.025$ tick (y = 228)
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
  // Act 2 Phase 2b Callback: Lock 1 (s62 Plateau) x Lock 2 (s63 Cauchy-Schwarz)
  // ---------------------------------------------------------------------------
  function drawPhase2bUpperCallbacks(ctx, alpha, traceT, snapT, axX, plateY) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= clamp01(alpha);

    // Lock 1 Top: s62 Panel 3 Plateau Curve
    var pL = 62;
    var pR = 224;
    var pB = 192;
    var pT = 92;
    function yOfShift(val) {
      return pB - (val / 0.06) * (pB - pT);
    }
    var ceilY = yOfShift(0.05);

    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(pL, pT - 4);
    ctx.lineTo(pL, pB);
    ctx.lineTo(pR + 6, pB);
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.35;
    setDashSafe(ctx, [4, 3]);
    ctx.beginPath();
    ctx.moveTo(pL, ceilY);
    ctx.lineTo(pR, ceilY);
    ctx.stroke();
    setDashSafe(ctx, []);
    ctx.restore();

    dm(ctx, '$0.05$', pL - 6, ceilY, {
      size: 9.8, color: C.goldBright, align: 'right', baseline: 'middle'
    });
    dm(ctx, '$0$', pL - 6, pB, {
      size: 9.5, color: C.muted, align: 'right', baseline: 'middle'
    });
    dm(ctx, '封顶 $\\rho = 0.05$', pR, ceilY - 12, {
      size: 10, color: C.goldBright, align: 'right', baseline: 'middle'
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

    var segCount = mPts.length - 1;
    var prog = traceT * segCount;
    ctx.save();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 2.2;
    ctx.shadowColor = C.gold;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(mPts[0].x, mPts[0].y);
    for (var si = 0; si < segCount; si++) {
      var f = clamp01(prog - si);
      if (f <= 0) break;
      var a = mPts[si];
      var b = mPts[si + 1];
      ctx.lineTo(lerp(a.x, b.x, f), lerp(a.y, b.y, f));
    }
    ctx.stroke();
    ctx.restore();

    if (prog >= 3.0) {
      drawGlowDot(ctx, mPts[3].x, mPts[3].y, 3.6, C.goldBright, 0.72);
    }

    dm(ctx, '① 来自 §3.3.4（任意分配额度 $0.75$）', 252, 124, {
      size: 11.2, color: C.slate, align: 'left', baseline: 'middle'
    });
    dm(ctx, '尾部等效位移 $\\le \\rho = 0.05$', 252, 152, {
      size: 12.6, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold'
    });

    // Glowing × operator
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

    // Lock 2 Bottom: s63 Cauchy-Schwarz Circle
    var cCx2 = 142;
    var cCy2 = 326;
    var cR2 = 46;
    var phi0 = Math.atan2(-0.6, -0.8);

    ctx.fillStyle = 'rgba(52,211,153,0.045)';
    ctx.fillRect(62, 260, cCx2 - 62, cCy2 - 260);
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(64, cCy2);
    ctx.lineTo(220, cCy2);
    ctx.moveTo(cCx2, 260);
    ctx.lineTo(cCx2, 384);
    ctx.stroke();

    ctx.save();
    ctx.fillStyle = 'rgba(247,183,49,0.08)';
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cCx2, cCy2, cR2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    var xk2X = cCx2 + (-0.8) * 68;
    var xk2Y = cCy2 + (-0.6) * 68;
    drawArrow(ctx, cCx2, cCy2, xk2X, xk2Y, C.emerald, 2.2, 7.5, C.emerald);
    dm(ctx, '$x_k$', xk2X - 8, xk2Y - 6, {
      size: 11.2, color: C.emeraldBright, align: 'right', baseline: 'middle'
    });

    var thetaRad = lerp(1.92, 0.0, snapT);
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

    if (snapT > 0.72) {
      var lockA = easeOutCubic(seg(snapT, 0.72, 1.0));
      dm(ctx, '$\\delta^*$', delX - 10, delY + 14, {
        size: 11.2, color: C.magentaBright, align: 'right', baseline: 'middle', alpha: lockA
      });
      dm(ctx, '$\\theta = 0°$', cCx2 + cR2 + 6, cCy2 - 14, {
        size: 10.5, color: C.goldBright, align: 'left', baseline: 'middle', alpha: lockA
      });
    }

    dm(ctx, '② 来自 §3.3.3（任意扰动方向 $\\theta$）', 252, 298, {
      size: 11.2, color: C.slate, align: 'left', baseline: 'middle'
    });
    dm(ctx, '单位位移增损 $\\le \\|x_k\\|_2 = 0.50$', 252, 326, {
      size: 12.4, color: C.emeraldBright, align: 'left', baseline: 'middle', weight: 'bold'
    });

    // Luminous Dashed GOLD Connector Beam arcing cleanly ABOVE $0.025$ tick (y = 228)
    var beamT = easeOutCubic(seg(snapT, 0.25, 0.85));
    if (beamT > 0.01) {
      var mergeX = 472;
      var mergeY = 224;
      var targetX = axX - 18;
      var targetY = Math.min(210, plateY - 6);

      ctx.save();
      ctx.globalAlpha *= beamT * 0.88;
      ctx.strokeStyle = C.goldBright;
      ctx.lineWidth = 1.6;
      ctx.shadowColor = C.gold;
      ctx.shadowBlur = 9;
      setDashSafe(ctx, [5, 4]);

      ctx.beginPath();
      ctx.moveTo(430, 152);
      ctx.quadraticCurveTo(mergeX, 152, mergeX, mergeY);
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
  // Act 3B (p = 0.780..0.929): Visual Two-Period Promotion (3-4-5 Right Triangle)
  // ---------------------------------------------------------------------------
  function drawAct3BTwoPeriodPromotion(ctx, p) {
    var bIn = easeOutCubic(seg(p, 0.780, 0.798));
    var bOut = 1 - easeInOutCubic(seg(p, 0.916, 0.929));
    var bA = bIn * bOut;
    if (bA <= 0.005) return;

    var triGrow = easeOutCubic(seg(p, 0.786, 0.818));
    var unfoldT = easeInOutCubic(seg(p, 0.822, 0.860));
    var step1A = easeOutCubic(seg(p, 0.792, 0.818));
    var step2A = easeOutCubic(seg(p, 0.826, 0.856));
    var step3A = easeOutCubic(seg(p, 0.860, 0.888));
    var footA = easeOutCubic(seg(p, 0.878, 0.904));

    ctx.save();
    ctx.globalAlpha *= bA;

    // Subtle vertical divider between Left Triangle Stage and Right Algebraic Chain
    drawVertHairline(ctx, 344, 78, 386, 0.22);

    // =========================================================================
    // LEFT HALF (x = 46..332, y = 96..382): 3-4-5 Right Triangle + Comparison Bars
    // =========================================================================
    // Right-angle vertex B = (128, 248); A = (280, 248) (a = 0.40 => 152 px);
    // C = (128, 134) (b = 0.30 => 114 px); Hypotenuse AC = 190 px (0.50).
    var bx = 128;
    var by = 248;
    var ax = 280;
    var ay = 248;
    var cx = 128;
    var cy = 134;

    // Subtle shaded interior of right triangle
    if (triGrow > 0.1) {
      ctx.save();
      ctx.globalAlpha *= triGrow * 0.85;
      ctx.fillStyle = 'rgba(245,158,11,0.06)';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(lerp(bx, ax, triGrow), by);
      ctx.lineTo(bx, lerp(by, cy, triGrow));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // EMERALD horizontal leg a = ||x_t||_2 = 0.40
    var curAx = lerp(bx, ax, triGrow);
    ctx.save();
    ctx.strokeStyle = C.emerald;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.shadowColor = C.emerald;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(curAx, ay);
    ctx.stroke();
    ctx.restore();

    // CYAN vertical leg b = ||x_{t+1}||_2 = 0.30
    var curCy = lerp(by, cy, triGrow);
    ctx.save();
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.shadowColor = C.cyan;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(cx, curCy);
    ctx.stroke();
    ctx.restore();

    // Right-angle square marker at B = (128, 248)
    if (triGrow > 0.35) {
      var sqA = easeOutCubic(seg(triGrow, 0.35, 0.85));
      ctx.save();
      ctx.globalAlpha *= sqA * 0.75;
      ctx.strokeStyle = C.slate;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx + 12, by);
      ctx.lineTo(bx + 12, by - 12);
      ctx.lineTo(bx, by - 12);
      ctx.stroke();
      ctx.restore();
    }

    // Glowing AMBER hypotenuse sqrt(a^2 + b^2) = 0.50
    if (triGrow > 0.35) {
      var hypT = easeOutCubic(seg(triGrow, 0.35, 1.0));
      var hx = lerp(cx, ax, hypT);
      var hy = lerp(cy, ay, hypT);
      ctx.save();
      ctx.strokeStyle = C.amberBright;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.shadowColor = C.amber;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.restore();

      drawGlowDot(ctx, cx, cy, 3.2, C.cyanBright, 0.6);
      drawGlowDot(ctx, ax, ay, 3.2, C.emeraldBright, 0.6);
    }

    // Crisp triangle labels (strictly clear of all triangle edges & right half)
    dm(ctx, '$a = \\|x_t\\|_2 = 0.40$（当期仓位）', 204, 268, {
      size: 11.0, color: C.emeraldBright, align: 'center', baseline: 'middle', alpha: triGrow
    });
    dm(ctx, '$b = \\|x_{t+1}\\|_2$', 118, 178, {
      size: 10.8, color: C.cyanBright, align: 'right', baseline: 'middle', alpha: triGrow
    });
    dm(ctx, '$= 0.30$（次期）', 118, 198, {
      size: 10.4, color: C.cyan, align: 'right', baseline: 'middle', alpha: triGrow
    });
    if (triGrow > 0.55) {
      var hypLblA = easeOutCubic(seg(triGrow, 0.55, 1.0));
      dm(ctx, '$\\sqrt{a^2+b^2} = 0.50$', 216, 142, {
        size: 11.4, color: C.amberBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: hypLblA
      });
      dm(ctx, '4 维联合长度', 216, 162, {
        size: 10.4, color: C.amber, align: 'left', baseline: 'middle', alpha: hypLblA
      });
    }

    // Live Length-Comparison Bars below triangle (y = 302..382): sqrt(a^2+b^2) = 0.50 <= a+b = 0.70
    var barX = 48;
    var barScale = 310; // 0.50 -> 155px (ends 203), 0.70 -> 217px (ends 265)
    var wHyp = 0.50 * barScale; // 155
    var wA = 0.40 * barScale;   // 124
    var wB = 0.30 * barScale;   // 93
    var wSum = wA + wB;         // 217

    // Bar 1: AMBER hypotenuse = 0.50
    dm(ctx, '斜边 $\\sqrt{a^2+b^2} = 0.50$', barX, 304, {
      size: 10.8, color: C.amberBright, align: 'left', baseline: 'middle', alpha: triGrow
    });
    ctx.save();
    ctx.fillStyle = C.amber;
    ctx.shadowColor = C.amber;
    ctx.shadowBlur = 7;
    ctx.fillRect(barX, 315, wHyp * triGrow, 12);
    ctx.restore();

    // Bar 2: Unfolding legs a + b = 0.70 (visibly longer than 0.50!)
    if (unfoldT > 0.01) {
      var curSumW = lerp(wHyp, wSum, unfoldT);
      var aDraw = Math.min(wA, curSumW);
      var bDraw = Math.max(0, curSumW - wA);

      // Vertical dashed comparison guide at x = barX + wHyp (0.50)
      ctx.save();
      ctx.globalAlpha *= unfoldT * 0.55;
      ctx.strokeStyle = C.amberBright;
      ctx.lineWidth = 1.0;
      setDashSafe(ctx, [3, 3]);
      ctx.beginPath();
      ctx.moveTo(barX + wHyp, 314);
      ctx.lineTo(barX + wHyp, 376);
      ctx.stroke();
      setDashSafe(ctx, []);
      ctx.restore();

      dm(ctx, '两直角边之和 $a + b = 0.70$', barX, 344, {
        size: 10.8, color: C.goldBright, align: 'left', baseline: 'middle', alpha: unfoldT
      });

      // Split EMERALD (a) + VIOLET/GOLD (b) bar visibly extending beyond 0.50 guide
      ctx.save();
      ctx.globalAlpha *= unfoldT;
      ctx.fillStyle = C.emerald;
      ctx.fillRect(barX, 356, aDraw, 12);
      if (bDraw > 0.5) {
        var gLeg = ctx.createLinearGradient(barX + wA, 356, barX + wSum, 356);
        gLeg.addColorStop(0, C.violet);
        gLeg.addColorStop(1, C.gold);
        ctx.fillStyle = gLeg;
        ctx.fillRect(barX + wA, 356, bDraw, 12);
      }
      ctx.restore();

      if (unfoldT > 0.55) {
        var ineqA = easeOutCubic(seg(unfoldT, 0.55, 1.0));
        dm(ctx, '$+0.20$', barX + wSum + 8, 362, {
          size: 10.4, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: ineqA
        });
      }
    }

    // =========================================================================
    // RIGHT HALF (x = 362..754, y = 84..376): Conservative Upper-Bound Chain
    // =========================================================================
    var rx = 362;

    // Header (y = 88)
    dm(ctx, '推广到两期（5 日权 $0.25$ + 10 日权 $0.75$）', rx, 88, {
      size: 13.0, color: C.text, align: 'left', baseline: 'middle', weight: 'bold'
    });
    drawHairline(ctx, rx, 738, 112, 0.24);

    // Step 1 (y = 144): Joint exact worst case
    if (step1A > 0.01) {
      dm(ctx, '联合最坏：$\\rho[0.25\\,a + 0.75\\sqrt{a^2+b^2}] = 0.02375$', rx, 144, {
        size: 12.0, color: C.amberBright, align: 'left', baseline: 'middle', alpha: step1A
      });
    }

    // Step 2 (y = 200): Triangle inequality relaxation
    if (step2A > 0.01) {
      dm(ctx, '$\\le\\ \\rho[0.25\\,a + 0.75(a+b)] = \\rho(a + 0.75\\,b) = 0.03125$', rx, 200, {
        size: 11.8, color: C.violetBright, align: 'left', baseline: 'middle', alpha: step2A
      });
    }

    // Step 3 (y = 258): GOLD Hero Glow (0.75 -> 0.80 aligned with beta_cost2)
    if (step3A > 0.01) {
      ctx.save();
      ctx.globalAlpha *= step3A;
      var s3Bloom = ctx.createRadialGradient(rx + 150, 258, 6, rx + 150, 258, 130);
      s3Bloom.addColorStop(0, 'rgba(247,183,49,0.20)');
      s3Bloom.addColorStop(1, 'rgba(247,183,49,0)');
      ctx.fillStyle = s3Bloom;
      ctx.beginPath();
      ctx.ellipse(rx + 150, 258, 150, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      dm(ctx, '$\\le\\ \\rho(\\|x_t\\|_2 + 0.80\\,\\|x_{t+1}\\|_2) = 0.03200$', rx, 258, {
        size: 13.4, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: step3A
      });
    }

    // Bottom Gloss (y = 312) & Footer (y = 346)
    if (footA > 0.01) {
      drawHairline(ctx, rx, 738, 288, 0.22 * footA);
      dm(ctx, '保守上界：与次期换手折扣 $\\beta_{\\text{cost2}} = 0.80$ 统一', rx, 312, {
        size: 11.5, color: C.slate, align: 'left', baseline: 'middle', alpha: footA
      });
      dm(ctx, '拆成两只独立 2D 圆锥，宁可多防、绝不低估', rx, 346, {
        size: 11.8, color: C.gold, align: 'left', baseline: 'middle', weight: 'bold', alpha: footA
      });
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Act 3C (p = 0.930..1.000): Outgoing Handoff to s65 (exact 0px match: apex (330, 300))
  // ---------------------------------------------------------------------------
  function drawHandoffConeToV(ctx, p) {
    // Exact Scene 6 geometry: apex (330, 300), x scale 260 px/unit, y scale 5000 px/unit
    // x in [-1.0, 0.6] => px x in [70, 486]; y = 0.05|x| => (70, 50) -> (330, 300) -> (486, 150)
    var apexX = 330;
    var apexY = 300;
    var scaleX = 260;
    var scaleY = 5000;

    var coneIn = easeOutCubic(seg(p, 0.930, 0.950));
    var sliceT = easeInOutCubic(seg(p, 0.946, 0.970));
    var coneOut = 1 - easeInOutCubic(seg(p, 0.966, 0.988));
    var coneA = coneIn * coneOut;

    var vSolid = easeInOutCubic(seg(p, 0.954, 0.986));
    var axisA = easeOutCubic(seg(p, 0.964, 0.988));

    if (axisA > 0.01) {
      ctx.save();
      ctx.globalAlpha *= axisA;
      ctx.strokeStyle = 'rgba(148,163,184,0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(58, apexY);
      ctx.lineTo(506, apexY);
      ctx.moveTo(apexX, 338);
      ctx.lineTo(apexX, 38);
      ctx.stroke();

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

      dm(ctx, '$x$', 522, apexY, { size: 12, color: '#64748b', align: 'left', baseline: 'middle' });
      dm(ctx, '$y$', apexX, 24, { size: 12, color: '#64748b', align: 'center', baseline: 'middle' });
      dm(ctx, '$0$', apexX, apexY + 18, { size: 11.5, color: '#64748b', align: 'center', baseline: 'middle' });
      ctx.restore();
    }

    if (coneA > 0.01) {
      ctx.save();
      ctx.globalAlpha *= coneA;
      var maxR = 0.62;
      var topY = apexY - 0.05 * maxR * scaleY;
      var topRx = maxR * scaleX;
      var topRy = topRx * 0.24;

      ctx.fillStyle = 'rgba(247,183,49,0.07)';
      ctx.beginPath();
      ctx.moveTo(apexX, apexY);
      ctx.lineTo(apexX - topRx, topY);
      ctx.ellipse(apexX, topY, topRx, topRy, 0, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();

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

    if (vSolid > 0.01) {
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

        // Subtle impact shake strictly during Act 2c pinch contact (p 0.550..0.578)
        var pinchShake = 0;
        if (p >= 0.550 && p <= 0.578) {
          var sp = (p - 0.550) / 0.028;
          pinchShake = Math.sin(sp * Math.PI) * (1 - sp * 0.45);
        }
        var shakeHandle = null;
        if (pinchShake > 0.01 && typeof root.applyImpactShake === 'function') {
          shakeHandle = root.applyImpactShake(ctx, pinchShake, t, { maxAmp: 1.8, freq: 44 });
        }

        // =====================================================================
        // ACT 1 (p = 0.000..0.199, 6.4 s): Handoff from s62 -> Infinite Ball + Minimax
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
        // ACT 2 (p = 0.200..0.659, 14.7 s): Visual-Callback Lower/Upper Squeeze
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.202, 0.224));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.638, 0.658));
        var act2A = act2In * act2Out;
        if (act2A > 0.005 && p >= 0.200 && p < 0.660) {
          ctx.save();
          ctx.globalAlpha *= act2A;

          // --- Top Borderless Phase Banners (non-overlapping windows) ---
          var ban2aA = easeOutCubic(seg(p, 0.204, 0.226)) * (1 - easeInOutCubic(seg(p, 0.364, 0.376)));
          if (ban2aA > 0.01) {
            dm(ctx, '① 下界（可达到）：复用 §3.3.4 构造合法分布 $Q^*$（15 尾点沿 $\\delta^*$ 移 $0.05$）', 390, 28, {
              size: 12.8, color: C.cyanBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: ban2aA
            });
          }

          var ban2bA = easeOutCubic(seg(p, 0.384, 0.404)) * (1 - easeInOutCubic(seg(p, 0.534, 0.546)));
          if (ban2bA > 0.01) {
            dm(ctx, '② 上界（超不过）：§3.3.4 位移封顶 $\\times$ §3.3.3 最坏方向上界', 390, 28, {
              size: 12.8, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: ban2bA
            });
          }

          var ban2cA = easeOutCubic(seg(p, 0.554, 0.574));
          if (ban2cA > 0.01) {
            dm(ctx, '③ 下界 = 上界 = $0.025\\ \\Rightarrow$ 精确等号，无近似！', 390, 28, {
              size: 13.2, color: C.goldBright, align: 'center', baseline: 'middle', weight: 'bold', alpha: ban2cA
            });
          }

          // --- Right Squeeze Axis (x = 498..754, spine at axX = 556) ---
          var axX = 556;
          var yZero = 352;
          var yMid = 228;
          var yTop = 104;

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

          var pinchT = easeOutCubic(seg(p, 0.550, 0.580));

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

          // Lower-bound bar rising in sync with Phase 2a callback (p 0.228..0.348)
          var lbGrow = easeInOutCubic(seg(p, 0.228, 0.348));
          var barH = (yZero - yMid) * lbGrow;
          var barTopY = yZero - barH;
          if (lbGrow > 0.005) {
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

            var lbLblA = easeOutCubic(seg(p, 0.256, 0.312));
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
              dm(ctx, '构造 $Q^*$ 推到 $0.025$', 594, 326, {
                size: 11.4, color: C.text, align: 'left', baseline: 'middle', alpha: lbLblA
              });
            }
          }

          // Upper-bound GOLD clamp plate descending in sync with Phase 2b callback (p 0.415..0.548)
          var ubIn = easeOutCubic(seg(p, 0.390, 0.418));
          var ubPress = easeInOutCubic(seg(p, 0.415, 0.548));
          var plateY = lerp(yTop + 10, yMid, ubPress);
          if (ubIn > 0.01) {
            var plateH = 7;
            ctx.save();
            ctx.globalAlpha *= ubIn;

            ctx.strokeStyle = 'rgba(247,183,49,0.58)';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(axX, Math.max(yTop - 2, plateY - 30));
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

            var ubLblA = easeOutCubic(seg(p, 0.420, 0.472));
            if (ubLblA > 0.01) {
              ctx.save();
              ctx.globalAlpha *= ubLblA * 0.55;
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.0;
              setDashSafe(ctx, [3, 3]);
              ctx.beginPath();
              ctx.moveTo(axX + 28, plateY - 3);
              ctx.lineTo(588, 140);
              ctx.stroke();
              setDashSafe(ctx, []);
              ctx.restore();

              dm(ctx, '上界（无法超过）', 594, 128, {
                size: 12.2, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: ubLblA
              });
              dm(ctx, '$0.05 \\times 0.50 = 0.025$', 594, 152, {
                size: 11.4, color: C.gold, align: 'left', baseline: 'middle', alpha: ubLblA
              });
            }
          }

          // --- Left Callback Stage: Phase 2a / 2b / 2c ---
          var p2aA = easeOutCubic(seg(p, 0.204, 0.228)) * (1 - easeInOutCubic(seg(p, 0.364, 0.376)));
          if (p2aA > 0.01) {
            drawPhase2aLowerCallbacks(ctx, p2aA, lbGrow, axX, barTopY);
          }

          var p2bA = easeOutCubic(seg(p, 0.384, 0.406)) * (1 - easeInOutCubic(seg(p, 0.534, 0.546)));
          if (p2bA > 0.01) {
            var traceT = easeInOutCubic(seg(p, 0.392, 0.464));
            var snapT = easeInOutCubic(seg(p, 0.406, 0.496));
            drawPhase2bUpperCallbacks(ctx, p2bA, traceT, snapT, axX, plateY);
          }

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

            var flashP = seg(p, 0.550, 0.602);
            if (flashP > 0.005 && flashP < 0.995 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, axX, yMid, 44, flashP, { color: C.gold, sparks: 12 });
            }

            dm(ctx, '下界 = 上界 = $0.025$', 594, 218, {
              size: 12.2, color: C.goldBright, align: 'left', baseline: 'middle', weight: 'bold', alpha: pinchT
            });
            dm(ctx, '精确等号，无近似', 594, 242, {
              size: 11.6, color: C.gold, align: 'left', baseline: 'middle', alpha: pinchT
            });

            var collapseT = easeInOutCubic(seg(p, 0.552, 0.608));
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
        // ACT 3A (p = 0.660..0.779, 3.8 s): Single-Period Theorem + \sup_Q Morph
        // =====================================================================
        if (p >= 0.660 && p < 0.780) {
          var act3AOut = 1 - easeInOutCubic(seg(p, 0.764, 0.779));
          if (act3AOut > 0.005) {
            var heroIn = easeOutCubic(seg(p, 0.662, 0.684));
            var glideUp = easeInOutCubic(seg(p, 0.684, 0.705));
            var heroY = lerp(196, 102, glideUp);
            var heroA = heroIn * act3AOut * lerp(1.0, 0.88, glideUp);

            if (heroA > 0.01) {
              var thSz = lerp(19, 16.5, glideUp);
              var lhsExpr = '$\\sup_{Q}\\ \\text{CVaR}^{Q} = \\text{CVaR}^{\\hat{P}}\\ $';
              var rhsExpr = '$+\\ \\rho\\|x_k\\|_2$';
              var wL = measureExprWidth(ctx, lhsExpr, thSz, 'normal');
              var wR = measureExprWidth(ctx, rhsExpr, thSz, 'bold');
              var startX = 390 - (wL + wR) * 0.5;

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

              var citeA = easeOutCubic(seg(p, 0.672, 0.694)) * act3AOut * lerp(1.0, 0.86, glideUp);
              if (citeA > 0.01) {
                dm(ctx, 'Esfahani & Kuhn (2018)，线性损失 + 欧氏运输成本', 390, heroY + 34, {
                  size: 12.2, color: C.slate, align: 'center', baseline: 'middle', alpha: citeA
                });
              }
            }

            var morphStageIn = easeOutCubic(seg(p, 0.706, 0.716));
            if (morphStageIn > 0.01) {
              var mA = morphStageIn * act3AOut;
              var morphT = easeInOutCubic(seg(p, 0.716, 0.744));
              var mY = 232;
              var mSz = 19;

              drawHairline(ctx, 130, 650, 174, 0.24 * mA);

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

              var minGlide = easeInOutCubic(seg(morphT, 0.40, 0.56));
              var minX = lerp(beforeStart, afterStart, minGlide);
              dm(ctx, pMin, minX, mY, {
                size: mSz, color: C.text, align: 'left', baseline: 'middle', alpha: mA
              });

              var preFade = 1 - easeInOutCubic(seg(morphT, 0.04, 0.40));
              if (preFade > 0.01) {
                dm(ctx, pSup, beforeStart + wM, mY, {
                  size: mSz, color: C.crimsonBright, align: 'left', baseline: 'middle', alpha: mA * preFade
                });
                dm(ctx, pCvarQ, beforeStart + wM + wS, mY, {
                  size: mSz, color: C.text, align: 'left', baseline: 'middle', alpha: mA * preFade
                });
              }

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

              var postIn = easeOutCubic(seg(morphT, 0.56, 0.94));
              if (postIn > 0.01) {
                ctx.save();
                ctx.globalAlpha *= mA * postIn;
                var mGx = afterStart + wM + wCP + wG * 0.5;
                var mBloom = ctx.createRadialGradient(mGx, mY, 4, mGx, mY, 64);
                mBloom.addColorStop(0, 'rgba(247,183,49,0.24)');
                mBloom.addColorStop(1, 'rgba(247,183,49,0)');
                ctx.fillStyle = mBloom;
                ctx.beginPath();
                ctx.arc(mGx, mY, 64, 0, Math.PI * 2);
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
                dm(ctx, '单期：精确等式（$\\sup_Q$ 消失 $\\Rightarrow$ 单层最小化）', 390, mY + 38, {
                  size: 12.6, color: C.goldBright, align: 'center', baseline: 'middle', alpha: mA * postIn
                });
              }
            }
          }
        }

        // =====================================================================
        // ACT 3B (p = 0.780..0.929, 4.8 s): Visual Two-Period Promotion (3-4-5 Triangle)
        // =====================================================================
        if (p >= 0.780 && p < 0.930) {
          drawAct3BTwoPeriodPromotion(ctx, p);
        }

        // =====================================================================
        // ACT 3C (p = 0.930..1.000, 2.2 s): Outgoing Handoff to s65 (0px exact)
        // =====================================================================
        if (p >= 0.930) {
          drawHandoffConeToV(ctx, p);
        }

        if (shakeHandle && typeof shakeHandle.restore === 'function') {
          shakeHandle.restore(ctx);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
