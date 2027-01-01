/**
 * Scene 74 (#w-pres-ch5-results-mosaic): 第 5 章核心实证三幕全幅展示（8 分钟汇报终章）
 * Presentation Mode Finale — 3-Beat Full-Canvas Showcase (height: 460, duration: 21.0s, #060910, NO title).
 *
 * Beat 1 (p = 0.00..0.34, 7.14s) — 4-in-1 Anti-Overfitting & Robustness Quadrant Mosaic:
 *   - Q1 (Top-Left):  QLIKE Asymmetric Loss (0.648 -> 0.591, -8.8%, p=0.039; OOS 0.857 -> 0.743, -13.3%)
 *   - Q2 (Top-Right): CSCV Overfitting Audit (C(8,4)=70, embargo=5, PBO=0.3571<0.50, DSR=0.6959>0.50, PSR=0.957)
 *   - Q3 (Bot-Left):  +-20% Parameter Plateau Green Heatmap (SR 0.576-0.614)
 *   - Q4 (Bot-Right): VRP Adaptive Substitution (Put 39.2%->28.0%) & 0x/1x/2x Cost Stress
 *                     (Main Model 0.632->0.596 vs Single-Period Baseline 0.166->-0.024)
 *
 * Beat 2 (p = 0.34..0.68, 7.14s) — Top "总成绩单" + Bottom Stochastic Value (VSS) Ablation Histogram:
 *   - Top:    Compact 5-Stage Glowing Pipeline Ribbon + 4 High-Contrast KPI Cards
 *             (1.94亿 vs 1.56亿, 全样本 SR 0.614 / OOS 0.887, 年化 +8.73% · MaxDD -20.31%, 8/9年跑赢或持平 · 0违约)
 *   - Bottom: Sequential 4-Bar SR Ablation Staircase (裸现货 0.412 -> 确定性均值 EV 0.412 -> 分布鲁棒 DRO 0.461
 *             -> 两期+滞回完整策略 0.614, dashed OOS 0.887 reference line) + glowing VSS = +0.63% badge
 *
 * Beat 3 (p = 0.68..1.00, 6.72s) — Full 8.2-Year Historical K-Line Overview:
 *   - Main:   68 OHLC K-lines (2018-2026) from data.backtest_replay_real.nav_spot rendered via window.drawTVCandles
 *             (#ef5350 up / #26a69a down) overlaid with luminous 两期 DRO 策略 NAV curve (1.94x vs 1.56x) and
 *             3 annotated derivative hedge windows (2018 熊市对冲, 2020 疫情对冲 -17.13%->-9.38%,
 *             2024.09.24 样本外破闸 +2.70%).
 *   - Bottom: Aligned underwater drawdown curves + real IH / 510050 Put activation ribbon.
 *
 * Registers: window.SCENE_STUDIO['w-pres-ch5-results-mosaic']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 840;
  var WORLD_H = 460;
  var DURATION = 21.0;

  var B1_END = 0.34;
  var B2_END = 0.68;

  var NUM_KLINES = 68; // Strictly within 64..72 OHLC candles covering 2018-2026

  var C = {
    bg: '#060910',
    panelBg: 'rgba(12,18,32,0.84)',
    panelBorder: 'rgba(148,163,184,0.18)',
    innerBg: 'rgba(15,23,42,0.78)',
    pillBg: 'rgba(9,14,26,0.92)',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.36)',
    hairline: 'rgba(148,163,184,0.16)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    sky: '#38bdf8',
    skyBright: '#7dd3fc',
    blue: '#60a5fa',
    blueBright: '#93c5fd',
    violet: '#a78bfa',
    violetBright: '#c4b5fd',
    purple: '#c084fc',
    gold: '#f7b731',
    goldBright: '#fde68a',
    amber: '#fb923c',
    amberBright: '#fdba74',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    up: '#ef5350',
    down: '#26a69a',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#cbd5e1',
    muted: '#94a3b8',
    dim: '#64748b'
  };

  var SUBTITLES = [
    {
      p0: 0.00,
      p1: 0.34,
      text: '为验证稳健性，预测层较单变量基线将 $\\text{QLIKE}$ 显著降低 $8.8\\%$（$p=0.039$），样本外降至 $0.743$。同时，$70$ 组组合对称交叉验证得出 $\\text{PBO}=0.3571$，$81$ 项试验得出 $\\text{DSR}=0.6959$，在鲁棒半径 $\\rho$、开仓门槛 $\\theta$ 与换手惩罚等核心参数上稳居 $\\pm 20\\%$ 参数高原；溢价压测下优化器自动减配认沽，双倍费率下主策略仍守住 $0.596$ 夏普。'
    },
    {
      p0: 0.34,
      p1: 0.68,
      text: '汇总总成绩单：红利底仓将 $1$ 亿元增值至 $1.56$ 亿元、年化 $+5.74\\%$；而完整策略在强势红利之上更进一步，增值至 $1.94$ 亿元，年化 $+8.73\\%$，全样本夏普 $0.614$（样本外 $0.887$），且 $9$ 年中有 $8$ 年跑赢或持平。左下方直方图印证了随机规划基本不等式 $\\text{WS} \\le \\text{RP} \\le \\text{EEV}$ 与 $1{,}995$ 日零违约，在 $2020$ 年危机期兑现 $+0.63\\%$ 随机解价值；右下方 $\\text{DRO}$ 有效前沿显示 $\\rho=0.05$ 位于最佳拐点，而完整策略进一步实现帕累托支配。'
    },
    {
      p0: 0.68,
      p1: 1.00,
      text: '最后看 $8.2$ 年全历史 K 线总览，系统在 $2018$ 熊市、$2020$ 疫情冲击和 $2024$ 年 $9$ 月样本外政策脉冲中精准启动期货与期权对冲，将疫情回撤由 $-17.13\\%$ 压至 $-9.38\\%$，并在该次脉冲中贡献 $+2.70\\%$ 阶段超额收益。对照全历史曲线，同期 50ETF 全收益仅 $1.16$ 亿元（年化 $+1.94\\%$、最大回撤 $-41.95\\%$），而策略在 $1.56$ 亿元强势红利底仓之上再攀 $1.94$ 亿元新高。'
    }
  ];

  // Parameter plateau knots calibrated to champion_v3_plateau.csv (SR 0.576..0.614 in +-20% neighborhood)
  var RHO_KNOTS = [
    { x: 0.032, y: 0.520 },
    { x: 0.038, y: 0.578 },
    { x: 0.044, y: 0.612 },
    { x: 0.050, y: 0.614 },
    { x: 0.056, y: 0.612 },
    { x: 0.062, y: 0.580 },
    { x: 0.068, y: 0.525 }
  ];

  var THETA_KNOTS = [
    { x: 0.09, y: 0.962 },
    { x: 0.12, y: 0.996 },
    { x: 0.15, y: 1.000 },
    { x: 0.18, y: 0.997 },
    { x: 0.21, y: 0.968 }
  ];

  // Verified VRP & 0x/1x/2x cost stress defaults (consistent with s52_w-vrp-cost-stress.js)
  var DEFAULT_STRESS = {
    vrp: [
      { delta: 0, put: 39.2, fut: 40.4 },
      { delta: 2, put: 32.7, fut: 43.1 },
      { delta: 4, put: 28.0, fut: 45.0 }
    ],
    cost: {
      nominal: [0.166, 0.057, -0.024],
      champ: [0.632, 0.614, 0.596]
    }
  };

  // Beat 2 Bottom-Left: Stochastic Programming Inequality WS <= RP <= EEV (outputs/tables/champion_v3_vss_summary.csv, 2020 crisis)
  var VSS_INEQ_BARS = [
    { key: 'WS',  sub: '事后先知', val: -0.51, col: C.cyan,    bright: C.cyanBright,    a: 0.16, b: 0.36 },
    { key: 'RP',  sub: '两期随机', val:  7.37, col: C.gold,    bright: C.goldBright,    a: 0.32, b: 0.54 },
    { key: 'EEV', sub: '均值替换', val:  7.99, col: C.crimson, bright: C.crimsonBright, a: 0.48, b: 0.70 }
  ];

  // Beat 2 Bottom-Right: Real Single-Period & Two-Period DRO Efficient Frontiers (full_sample)
  var DRO_FRONTIER_PTS = [
    { rho: 0.000, vol: 12.62, ret: 0.75, sr: 0.122, tag: '0' },
    { rho: 0.005, vol: 12.69, ret: 1.39, sr: 0.172, tag: '' },
    { rho: 0.010, vol: 12.77, ret: 1.62, sr: 0.189, tag: '' },
    { rho: 0.020, vol: 13.29, ret: 1.78, sr: 0.199, tag: '' },
    { rho: 0.030, vol: 13.76, ret: 3.35, sr: 0.308, tag: '' },
    { rho: 0.040, vol: 14.35, ret: 4.67, sr: 0.390, tag: '' },
    { rho: 0.050, vol: 14.74, ret: 5.87, sr: 0.461, tag: '0.05' },
    { rho: 0.080, vol: 16.04, ret: 6.05, sr: 0.447, tag: '0.08' }
  ];
  var TWO_PERIOD_DRO_FRONTIER_PTS = [
    { rho: 0.000, vol: 12.75, ret: 0.67, sr: 0.116, tag: '' },
    { rho: 0.005, vol: 12.77, ret: 2.00, sr: 0.219, tag: '' },
    { rho: 0.010, vol: 13.11, ret: 1.47, sr: 0.177, tag: '' },
    { rho: 0.020, vol: 13.68, ret: 2.74, sr: 0.266, tag: '' },
    { rho: 0.030, vol: 14.48, ret: 4.88, sr: 0.402, tag: '' },
    { rho: 0.040, vol: 15.06, ret: 7.91, sr: 0.581, tag: '' },
    { rho: 0.050, vol: 15.63, ret: 8.73, sr: 0.614, tag: '0.05' },
    { rho: 0.060, vol: 15.98, ret: 7.50, sr: 0.533, tag: '' },
    { rho: 0.080, vol: 16.79, ret: 5.46, sr: 0.401, tag: '0.08' }
  ];
  var NO_HEDGE_PT = { vol: 17.10, ret: 5.74, sr: 0.412, label: '裸现货' };
  var CHAMP_PT    = { vol: 15.63, ret: 8.73, sr: 0.614, label: '两期 DRO + 滞回' };

  // Beat 2 Compact 5-Stage Pipeline
  var STAGES = [
    { num: '①', name: '预测',     sub: 'Chronos-2 LoRA',   col: C.cyan,    bright: C.cyanBright },
    { num: '②', name: '情景',     sub: 'Paired FHS S=300', col: C.blue,    bright: C.blueBright },
    { num: '③', name: '两期DRO',  sub: 'Wasserstein ρ=0.05', col: C.violet, bright: C.violetBright },
    { num: '④', name: 'SOCP求解', sub: '608×616 · 毫秒级', col: C.gold,    bright: C.goldBright },
    { num: '⑤', name: '滞回执行', sub: '四阈值带 · 0.28%',  col: C.emerald, bright: C.emeraldBright }
  ];

  // ---------------------------------------------------------------------------
  // Pure Math, Easing & Canvas Drawing Utilities
  // ---------------------------------------------------------------------------
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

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

  function hexToRgba(hex, alpha) {
    var h = String(hex || '#e2e8f0').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16) || 226;
    var g = parseInt(h.slice(2, 4), 16) || 232;
    var b = parseInt(h.slice(4, 6), 16) || 240;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + clamp01(alpha).toFixed(3) + ')';
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 6, Math.max(0, w * 0.5), Math.max(0, h * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawGlassBox(ctx, x, y, w, h, opts) {
    var o = opts || {};
    var a = o.alpha === undefined ? 1 : clamp01(o.alpha);
    if (a <= 0.008) return;
    var r = o.r === undefined ? 8 : o.r;
    ctx.save();
    ctx.globalAlpha *= a;
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = o.fill || C.panelBg;
    ctx.fill();
    if (o.stroke !== false) {
      ctx.strokeStyle = o.stroke || C.panelBorder;
      ctx.lineWidth = o.lw || 1.0;
      ctx.stroke();
    }
    if (o.topAccent) {
      var grad = ctx.createLinearGradient(x + 12, y, x + w - 12, y);
      grad.addColorStop(0, hexToRgba(o.topAccent, 0));
      grad.addColorStop(0.25, hexToRgba(o.topAccent, 0.78));
      grad.addColorStop(0.75, hexToRgba(o.topAccent, 0.42));
      grad.addColorStop(1, hexToRgba(o.topAccent, 0));
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 0.8);
      ctx.lineTo(x + w - 12, y + 0.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHairline(ctx, x1, x2, y, alpha, col) {
    var a = alpha === undefined ? 1 : clamp01(alpha);
    if (a <= 0.008) return;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.strokeStyle = col || C.hairline;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  function drawM(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 11;
    var color = o.color || C.text;
    var align = o.align || 'left';
    var baseline = o.baseline || 'middle';
    var weight = o.weight || 'normal';
    var a = o.alpha === undefined ? 1 : clamp01(o.alpha);
    if (a <= 0.008) return null;

    ctx.save();
    ctx.globalAlpha *= a;
    var res = null;
    if (typeof root.drawMath === 'function') {
      res = root.drawMath(ctx, expr, x, y, {
        size: sz,
        color: color,
        align: align,
        baseline: baseline,
        weight: weight,
        mathMode: o.mathMode
      });
    } else {
      var clean = String(expr).replace(/[$\\{}]/g, '');
      ctx.font = weight + ' ' + sz + 'px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = baseline;
      ctx.fillText(clean, x, y);
      res = { width: clean.length * sz * 0.56, height: sz * 1.2 };
    }
    ctx.restore();
    return res;
  }

  function drawRotatedYLabel(ctx, expr, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    drawM(ctx, expr, 0, 0, {
      size: o.size || 8.4,
      color: o.color || C.slate,
      align: 'center',
      baseline: 'middle',
      weight: o.weight || 'normal',
      alpha: o.alpha
    });
    ctx.restore();
  }

  function interpSmooth(knots, x) {
    if (x <= knots[0].x) return knots[0].y;
    var last = knots.length - 1;
    if (x >= knots[last].x) return knots[last].y;
    for (var i = 0; i < last; i++) {
      var a = knots[i];
      var b = knots[i + 1];
      if (x >= a.x && x <= b.x) {
        var u = (x - a.x) / Math.max(1e-9, b.x - a.x);
        var s = u * u * (3 - 2 * u);
        return a.y + (b.y - a.y) * s;
      }
    }
    return knots[last].y;
  }

  function evalPlateauSR(rho, theta) {
    return Math.max(0.45, Math.min(0.614, interpSmooth(RHO_KNOTS, rho) * interpSmooth(THETA_KNOTS, theta)));
  }

  function plateauColor(sr) {
    var stops = [
      { v: 0.49,  r: 14,  g: 74,  b: 92  },
      { v: 0.55,  r: 16,  g: 128, b: 112 },
      { v: 0.576, r: 16,  g: 185, b: 129 },
      { v: 0.605, r: 52,  g: 211, b: 153 },
      { v: 0.614, r: 74,  g: 222, b: 128 }
    ];
    if (sr <= stops[0].v) return 'rgb(14,74,92)';
    for (var i = 0; i < stops.length - 1; i++) {
      var a = stops[i];
      var b = stops[i + 1];
      if (sr <= b.v) {
        var t = (sr - a.v) / Math.max(1e-6, b.v - a.v);
        return 'rgb(' +
          Math.round(lerp(a.r, b.r, t)) + ',' +
          Math.round(lerp(a.g, b.g, t)) + ',' +
          Math.round(lerp(a.b, b.b, t)) + ')';
      }
    }
    return 'rgb(74,222,128)';
  }

  // ---------------------------------------------------------------------------
  // Data Preparation: Stress Data, Plateau Grid, Full 8.2y Backtest & 68 OHLC K-Lines
  // ---------------------------------------------------------------------------
  function extractStressData(data) {
    var srcReal = (data && data.vrp_cost_stress_real) || null;
    if (!srcReal) return DEFAULT_STRESS;

    var vrpR = DEFAULT_STRESS.vrp.slice();
    if (Array.isArray(srcReal.vrp_sweep) && srcReal.vrp_sweep.length >= 3) {
      vrpR = [0, 1, 2].map(function (i) {
        var r = srcReal.vrp_sweep[i] || {};
        return {
          delta: typeof r.delta_vrp_pct === 'number' ? r.delta_vrp_pct : DEFAULT_STRESS.vrp[i].delta,
          put: typeof r.avg_put_pct === 'number' ? r.avg_put_pct : DEFAULT_STRESS.vrp[i].put,
          fut: typeof r.avg_fut_abs_pct === 'number' ? r.avg_fut_abs_pct : DEFAULT_STRESS.vrp[i].fut
        };
      });
    }

    var nomR = DEFAULT_STRESS.cost.nominal.slice();
    var chR = DEFAULT_STRESS.cost.champ.slice();
    if (Array.isArray(srcReal.cost_stress_nominal_cvar)) {
      [0, 1, 2].forEach(function (m, idx) {
        var found = srcReal.cost_stress_nominal_cvar.find(function (row) {
          return row && Math.abs(row.cost_mult - m) < 1e-6;
        });
        if (found && typeof found.sharpe === 'number') nomR[idx] = found.sharpe;
      });
    }
    if (Array.isArray(srcReal.cost_stress_2p_hyst)) {
      [0, 1, 2].forEach(function (m, idx) {
        var found = srcReal.cost_stress_2p_hyst.find(function (row) {
          return row && Math.abs(row.cost_mult - m) < 1e-6;
        });
        if (found && typeof found.sharpe === 'number') chR[idx] = found.sharpe;
      });
    }
    return {
      vrp: vrpR,
      cost: { nominal: nomR, champ: chR }
    };
  }

  function buildPlateauCells() {
    var cells = [];
    for (var ix = 0; ix < 7; ix++) {
      var rho = lerp(0.034, 0.066, ix / 6);
      for (var iy = 0; iy < 5; iy++) {
        var theta = lerp(0.20, 0.10, iy / 4);
        var sr = evalPlateauSR(rho, theta);
        cells.push({
          ix: ix,
          iy: iy,
          rho: rho,
          theta: theta,
          sr: sr,
          col: plateauColor(sr)
        });
      }
    }
    return cells;
  }

  function computeRunningDD(navArr) {
    var dd = [];
    var pk = -Infinity;
    for (var i = 0; i < navArr.length; i++) {
      var v = navArr[i];
      if (v > pk) pk = v;
      dd.push(pk > 0 ? ((v / pk) - 1) * 100 : 0);
    }
    return dd;
  }

  function findDateRange(dates, dStart, dEnd, fb0, fb1) {
    var i0 = -1;
    var i1 = -1;
    for (var i = 0; i < dates.length; i++) {
      var d = String(dates[i]);
      if (d >= dStart && i0 < 0) i0 = i;
      if (d <= dEnd) i1 = i;
    }
    if (i0 < 0 || i1 < i0) return { i0: fb0, i1: fb1 };
    return { i0: i0, i1: i1 };
  }

  function findPeakIdx(arr, i0, i1) {
    var s = Math.max(0, i0);
    var e = Math.min(arr.length - 1, i1);
    var bestV = -Infinity;
    var bestI = s;
    for (var i = s; i <= e; i++) {
      var v = Math.abs(arr[i] || 0);
      if (v > bestV) {
        bestV = v;
        bestI = i;
      }
    }
    return bestI;
  }

  function extractYearTicks(dates) {
    var out = [];
    var seen = {};
    for (var i = 0; i < dates.length; i++) {
      var yr = String(dates[i]).slice(0, 4);
      if (!seen[yr]) {
        seen[yr] = true;
        out.push({ year: yr, idx: i });
      }
    }
    return out;
  }

  // Aggregate nav_spot into K (64..72, default 68) real OHLC candles aligned 1:1 with X-axis
  function buildSpotCandles(navSpot, kCount) {
    var N = navSpot.length;
    var K = clamp(kCount || NUM_KLINES, 64, 72);
    var candles = [];
    var prevClose = navSpot[0];
    for (var b = 0; b < K; b++) {
      var sIdx = Math.floor((b * N) / K);
      var eIdx = Math.max(sIdx, Math.min(N - 1, Math.floor(((b + 1) * N) / K) - 1));
      var op = b === 0 ? navSpot[sIdx] : prevClose;
      var hi = op;
      var lo = op;
      var cl = navSpot[eIdx];
      for (var i = sIdx; i <= eIdx; i++) {
        var v = navSpot[i];
        if (v > hi) hi = v;
        if (v < lo) lo = v;
      }
      if (cl > hi) hi = cl;
      if (cl < lo) lo = cl;
      // Ensure tiny visible wick even on flat segments
      if (hi - lo < 0.004) {
        hi += 0.003;
        lo -= 0.003;
      }
      candles.push({
        o: op,
        h: hi,
        l: lo,
        c: cl,
        startIdx: sIdx,
        endIdx: eIdx
      });
      prevClose = cl;
    }
    return candles;
  }

  function buildFullBacktest(data) {
    var bt = data && data.backtest_replay_real;
    if (bt && Array.isArray(bt.nav_spot) && Array.isArray(bt.nav_model) && bt.nav_spot.length > 40) {
      var N = bt.nav_spot.length;
      var dates = Array.isArray(bt.dates) && bt.dates.length === N ? bt.dates : [];
      var navSpot = bt.nav_spot;
      var navModel = bt.nav_model;
      var nav50 = Array.isArray(bt.nav_50) && bt.nav_50.length === N ? bt.nav_50 : null;
      var ddSpot = Array.isArray(bt.dd_spot_pct) && bt.dd_spot_pct.length === N
        ? bt.dd_spot_pct : computeRunningDD(navSpot);
      var ddModel = Array.isArray(bt.dd_model_pct) && bt.dd_model_pct.length === N
        ? bt.dd_model_pct : computeRunningDD(navModel);
      var xFut = Array.isArray(bt.x_fut) && bt.x_fut.length === N ? bt.x_fut : new Array(N).fill(0);
      var xPut = Array.isArray(bt.x_put) && bt.x_put.length === N ? bt.x_put : new Array(N).fill(0);
      var margin = Array.isArray(bt.margin_pct) && bt.margin_pct.length === N ? bt.margin_pct : new Array(N).fill(0);
      var oosIdx = typeof bt.oos_start_sampled_idx === 'number'
        ? clamp(bt.oos_start_sampled_idx, 0, N - 1)
        : Math.floor(N * 0.737);

      var w2018 = findDateRange(dates, '2018-02-01', '2018-12-20', Math.floor(N * 0.015), Math.floor(N * 0.115));
      var w2020 = findDateRange(dates, '2020-01-20', '2020-04-15', Math.floor(N * 0.25), Math.floor(N * 0.295));
      var w2024 = findDateRange(dates, '2024-09-24', '2024-10-20', Math.min(N - 6, oosIdx + 44), Math.min(N - 2, oosIdx + 50));

      return {
        N: N,
        dates: dates,
        navSpot: navSpot,
        navModel: navModel,
        nav50: nav50,
        spotCandles: buildSpotCandles(navSpot, NUM_KLINES),
        ddSpot: ddSpot,
        ddModel: ddModel,
        xFut: xFut,
        xPut: xPut,
        margin: margin,
        oosIdx: oosIdx,
        yearTicks: extractYearTicks(dates),
        w2018: w2018,
        w2020: w2020,
        w2024: w2024,
        pk2018: findPeakIdx(margin, w2018.i0, w2018.i1),
        pk2020: findPeakIdx(margin, w2020.i0, w2020.i1),
        pk2024: findPeakIdx(margin, w2024.i0, w2024.i1)
      };
    }

    // Deterministic fallback matching 8.2y (2018-01..2026-03) empirical curve & hedge windows
    var NF = 272;
    var fDates = [];
    var fSpot = [];
    var fModel = [];
    var fFut = [];
    var fPut = [];
    var fMar = [];
    var wp = [
      [0.00, 1.00, 1.00],
      [0.04, 1.08, 1.08],
      [0.12, 0.86, 0.90],
      [0.18, 1.01, 1.06],
      [0.25, 1.00, 1.04],
      [0.28, 0.87, 0.99],
      [0.37, 1.06, 1.25],
      [0.45, 1.19, 1.45],
      [0.54, 1.14, 1.38],
      [0.64, 1.24, 1.50],
      [0.74, 1.22, 1.48],
      [0.82, 1.47, 1.79],
      [0.92, 1.47, 1.83],
      [1.00, 1.556, 1.9398]
    ];
    for (var i = 0; i < NF; i++) {
      var u = i / (NF - 1);
      var mIdx = Math.min(98, Math.floor(u * 99));
      var yr = 2018 + Math.floor(mIdx / 12);
      var mo = 1 + (mIdx % 12);
      fDates.push(yr + '-' + (mo < 10 ? '0' + mo : String(mo)) + '-10');
      var k = 0;
      while (k < wp.length - 2 && u > wp[k + 1][0]) k++;
      var lt = (u - wp[k][0]) / Math.max(1e-6, wp[k + 1][0] - wp[k][0]);
      var wave = 0.015 * Math.sin(u * 62.0) + 0.008 * Math.cos(u * 135.0);
      fSpot.push(lerp(wp[k][1], wp[k + 1][1], lt) + wave);
      fModel.push(lerp(wp[k][2], wp[k + 1][2], lt) + wave * 0.65);

      var b18 = i >= 8 && i <= 30;
      var b20 = i >= 68 && i <= 82;
      var b24 = i >= 222 && i <= 227;
      fFut.push(b20 ? -0.62 : (b18 ? -0.44 : (b24 ? -0.41 : 0)));
      fPut.push(b20 ? 0.56 : (b18 ? 0.29 : (b24 ? 0.17 : 0)));
      fMar.push(b20 ? 11.46 : (b18 ? 7.10 : (b24 ? 5.43 : 0)));
    }
    fSpot[NF - 1] = 1.556;
    fModel[NF - 1] = 1.9398;
    var fOos = Math.floor(NF * 0.737);
    return {
      N: NF,
      dates: fDates,
      navSpot: fSpot,
      navModel: fModel,
      spotCandles: buildSpotCandles(fSpot, NUM_KLINES),
      ddSpot: computeRunningDD(fSpot),
      ddModel: computeRunningDD(fModel),
      xFut: fFut,
      xPut: fPut,
      margin: fMar,
      oosIdx: fOos,
      yearTicks: extractYearTicks(fDates),
      w2018: { i0: 8, i1: 30 },
      w2020: { i0: 68, i1: 82 },
      w2024: { i0: 222, i1: 227 },
      pk2018: 22,
      pk2020: 73,
      pk2024: 224
    };
  }

  // Fallback OHLC candlestick renderer when window.drawTVCandles is unavailable
  function renderCandlesSafe(ctx, candles, x, y, w, h, opts) {
    if (typeof root.drawTVCandles === 'function') {
      return root.drawTVCandles(ctx, candles, x, y, w, h, opts);
    }
    if (!candles || !candles.length) return null;
    var o = opts || {};
    var upCol = o.upColor || C.up;
    var dnCol = o.downColor || C.down;
    var minP = typeof o.minPrice === 'number' ? o.minPrice : 0.78;
    var maxP = typeof o.maxPrice === 'number' ? o.maxPrice : 2.08;
    var n = candles.length;
    var stepX = w / n;
    var bodyW = Math.max(2.2, Math.min(stepX * 0.72, 12));

    function py(val) {
      return y + h - ((val - minP) / Math.max(1e-9, maxP - minP)) * h;
    }

    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    for (var i = 0; i < n; i++) {
      var c = candles[i];
      var col = c.c >= c.o ? upCol : dnCol;
      var cx = x + (i + 0.5) * stepX;
      var yHi = py(c.h);
      var yLo = py(c.l);
      var yOp = py(c.o);
      var yCl = py(c.c);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx, yHi);
      ctx.lineTo(cx, yLo);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.fillRect(cx - bodyW * 0.5, Math.min(yOp, yCl), bodyW, Math.max(1.5, Math.abs(yCl - yOp)));
    }
    ctx.restore();
    return { count: n };
  }

  // ---------------------------------------------------------------------------
  // BEAT 1 (0.00..0.34): 4-in-1 Anti-Overfitting & Robustness Quadrant Mosaic
  // ---------------------------------------------------------------------------
  function drawBeat1(ctx, p, plateauCells, stress) {
    var u = seg(p, 0.00, B1_END - 0.006);
    var enterA = easeOutCubic(seg(u, 0.00, 0.08));

    var q1T = easeOutCubic(seg(u, 0.02, 0.34));
    var q2T = easeOutCubic(seg(u, 0.12, 0.46));
    var q3T = easeOutCubic(seg(u, 0.24, 0.62));
    var q4T = easeOutCubic(seg(u, 0.36, 0.76));

    ctx.save();
    ctx.globalAlpha = enterA;

    // 4 strictly bounded quadrants on 840x460 (12px horiz gap, 10px vert gap)
    var Q1 = { x: 14,  y: 10,  w: 400, h: 215 };
    var Q2 = { x: 426, y: 10,  w: 400, h: 215 };
    var Q3 = { x: 14,  y: 235, w: 400, h: 215 };
    var Q4 = { x: 426, y: 235, w: 400, h: 215 };

    // =========================================================================
    // Q1 (Top-Left): QLIKE 非对称损失 (0.648 -> 0.591, -8.8%, p=0.039; OOS 0.857 -> 0.743)
    // =========================================================================
    drawGlassBox(ctx, Q1.x, Q1.y, Q1.w, Q1.h, {
      fill: C.panelBg, stroke: 'rgba(34,211,238,0.34)', topAccent: C.cyan, r: 9
    });
    drawGlassBox(ctx, Q1.x + 12, Q1.y + 8, 22, 18, {
      fill: 'rgba(34,211,238,0.18)', stroke: 'rgba(34,211,238,0.56)', r: 4
    });
    drawM(ctx, '01', Q1.x + 23, Q1.y + 17.2, { size: 9.2, color: C.cyanBright, align: 'center', weight: 'bold' });
    drawM(ctx, 'QLIKE 非对称损失', Q1.x + 40, Q1.y + 17.2, { size: 11.4, color: C.ivory, align: 'left', weight: 'bold' });
    drawM(ctx, 'DM $t=-2.06$ · $p=0.039$', Q1.x + Q1.w - 12, Q1.y + 17.2, { size: 8.8, color: C.cyanBright, align: 'right', weight: 'bold' });
    drawHairline(ctx, Q1.x + 12, Q1.x + Q1.w - 12, Q1.y + 32, 0.85);

    // Q1 Left sub-zone: Asymmetric QLIKE Cliff f(r) = r - ln(r) - 1 on log-r axis
    var gx = Q1.x + 28;
    var gy = Q1.y + 42;
    var gw = 154;
    var gh = 118;
    var minLogR = Math.log(0.35);
    var maxLogR = Math.log(5.5);
    var maxLoss = 4.2;

    function xR(rVal) {
      return gx + ((Math.log(rVal) - minLogR) / (maxLogR - minLogR)) * gw;
    }
    function yLoss(lVal) {
      return gy + gh - (clamp(lVal, 0, maxLoss) / maxLoss) * gh;
    }

    // Subtle cliff zone shading for r > 1 (under-forecast danger)
    var xOne = xR(1.0);
    ctx.fillStyle = 'rgba(239,83,80,0.08)';
    ctx.fillRect(xOne, gy, gx + gw - xOne, gh);

    // Axes (crisp Y-axis and X-axis)
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + gh);
    ctx.lineTo(gx + gw, gy + gh);
    ctx.stroke();

    drawRotatedYLabel(ctx, 'QLIKE 损失', Q1.x + 15, gy + gh * 0.5, {
      size: 8.2, color: C.slate
    });

    // Dashed r = 1 exact forecast guide
    setDashSafe(ctx, [3, 3]);
    ctx.strokeStyle = 'rgba(247,183,49,0.55)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(xOne, gy);
    ctx.lineTo(xOne, gy + gh);
    ctx.stroke();
    setDashSafe(ctx, []);

    // QLIKE curve animated draw
    var stepsQ = 48;
    var maxStepQ = Math.max(4, Math.round(stepsQ * q1T));
    ctx.save();
    ctx.lineWidth = 2.0;
    for (var qi = 1; qi <= maxStepQ; qi++) {
      var r0 = Math.exp(lerp(minLogR, maxLogR, (qi - 1) / stepsQ));
      var r1 = Math.exp(lerp(minLogR, maxLogR, qi / stepsQ));
      var l0 = r0 - Math.log(r0) - 1;
      var l1 = r1 - Math.log(r1) - 1;
      ctx.strokeStyle = r1 >= 1.0 ? C.crimson : C.sky;
      ctx.beginPath();
      ctx.moveTo(xR(r0), yLoss(l0));
      ctx.lineTo(xR(r1), yLoss(l1));
      ctx.stroke();
    }
    ctx.restore();

    // Animated probe sliding up under-forecast cliff
    var probeR = Math.exp(lerp(Math.log(0.50), Math.log(4.0), q1T));
    var probeL = probeR - Math.log(probeR) - 1;
    var pxQ = xR(probeR);
    var pyQ = yLoss(probeL);
    ctx.fillStyle = 'rgba(239,83,80,0.28)';
    ctx.beginPath();
    ctx.arc(pxQ, pyQ, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = probeR > 1.0 ? C.crimsonBright : C.skyBright;
    ctx.beginPath();
    ctx.arc(pxQ, pyQ, 3.0, 0, Math.PI * 2);
    ctx.fill();

    // QLIKE curve axis ticks & direct X-axis label
    var rTicks = [0.5, 1.0, 2.0, 4.0];
    for (var rt = 0; rt < rTicks.length; rt++) {
      var rv = rTicks[rt];
      drawM(ctx, rv === 1.0 ? '$r=1$' : String(rv), xR(rv), gy + gh + 9, {
        size: 7.8, color: rv === 1.0 ? C.goldBright : C.muted, align: 'center'
      });
    }
    drawM(ctx, '方差比 $r$', gx + gw * 0.5, gy + gh + 22, {
      size: 8.2, color: C.slate, align: 'center'
    });
    drawM(ctx, '高估', gx + 18, gy + 12, { size: 8.0, color: C.skyBright, align: 'center' });
    drawM(ctx, '低估悬崖 $r>1$', xOne + (gx + gw - xOne) * 0.5, gy + 12, {
      size: 8.2, color: C.crimsonBright, align: 'center', weight: 'bold'
    });

    // Q1 Right sub-zone: Full Sample (0.648 -> 0.591) & OOS (0.857 -> 0.743) bars
    var bxQ = Q1.x + 196;
    var bwQ = 192;
    var barMaxW = 104;

    // Group 1: Full Sample
    drawM(ctx, '全样本 QLIKE', bxQ, Q1.y + 48, { size: 9.0, color: C.ivory, align: 'left', weight: 'bold' });
    drawM(ctx, '$-8.8\\%$', bxQ + bwQ, Q1.y + 48, { size: 9.2, color: C.emeraldBright, align: 'right', weight: 'bold' });

    // Baseline 0.648
    drawM(ctx, '基准', bxQ, Q1.y + 68, { size: 8.2, color: C.muted, align: 'left' });
    var wB1 = (0.648 / 0.90) * barMaxW * q1T;
    roundRectPath(ctx, bxQ + 34, Q1.y + 61, Math.max(2, wB1), 13, 3);
    ctx.fillStyle = 'rgba(239,83,80,0.62)';
    ctx.fill();
    drawM(ctx, '$0.648$', bxQ + bwQ, Q1.y + 68, { size: 8.8, color: C.crimsonBright, align: 'right', weight: 'bold' });

    // LoRA 0.591
    drawM(ctx, 'LoRA', bxQ, Q1.y + 88, { size: 8.2, color: C.cyanBright, align: 'left', weight: 'bold' });
    var wL1 = (0.591 / 0.90) * barMaxW * q1T;
    roundRectPath(ctx, bxQ + 34, Q1.y + 81, Math.max(2, wL1), 13, 3);
    ctx.fillStyle = C.cyan;
    ctx.fill();
    drawM(ctx, '$0.591$', bxQ + bwQ, Q1.y + 88, { size: 8.8, color: C.cyanBright, align: 'right', weight: 'bold' });

    drawHairline(ctx, bxQ, bxQ + bwQ, Q1.y + 106, 0.75);

    // Group 2: 533d OOS
    drawM(ctx, '533日 OOS', bxQ, Q1.y + 120, { size: 9.0, color: C.ivory, align: 'left', weight: 'bold' });
    drawM(ctx, '$-13.3\\%$', bxQ + bwQ, Q1.y + 120, { size: 9.2, color: C.cyanBright, align: 'right', weight: 'bold' });

    // OOS Baseline 0.857
    drawM(ctx, '基准', bxQ, Q1.y + 140, { size: 8.2, color: C.muted, align: 'left' });
    var wB2 = (0.857 / 0.90) * barMaxW * q1T;
    roundRectPath(ctx, bxQ + 34, Q1.y + 133, Math.max(2, wB2), 13, 3);
    ctx.fillStyle = 'rgba(239,83,80,0.62)';
    ctx.fill();
    drawM(ctx, '$0.857$', bxQ + bwQ, Q1.y + 140, { size: 8.8, color: C.crimsonBright, align: 'right', weight: 'bold' });

    // OOS LoRA 0.743
    drawM(ctx, 'LoRA', bxQ, Q1.y + 160, { size: 8.2, color: C.emeraldBright, align: 'left', weight: 'bold' });
    var wL2 = (0.743 / 0.90) * barMaxW * q1T;
    roundRectPath(ctx, bxQ + 34, Q1.y + 153, Math.max(2, wL2), 13, 3);
    ctx.fillStyle = C.emerald;
    ctx.fill();
    drawM(ctx, '$0.743$', bxQ + bwQ, Q1.y + 160, { size: 8.8, color: C.emeraldBright, align: 'right', weight: 'bold' });

    drawM(ctx, 'Chronos-2 LoRA 削平低估尾部损失 · Purge 5日零泄漏', Q1.x + Q1.w * 0.5, Q1.y + 203, {
      size: 8.4, color: C.slate, align: 'center'
    });

    // =========================================================================
    // Q2 (Top-Right): CSCV 过拟合检验 (C(8,4)=70, embargo=5, PBO=0.3571, DSR=0.6959, PSR=0.957)
    // =========================================================================
    drawGlassBox(ctx, Q2.x, Q2.y, Q2.w, Q2.h, {
      fill: C.panelBg, stroke: 'rgba(167,139,250,0.34)', topAccent: C.violet, r: 9
    });
    drawGlassBox(ctx, Q2.x + 12, Q2.y + 8, 22, 18, {
      fill: 'rgba(167,139,250,0.18)', stroke: 'rgba(167,139,250,0.56)', r: 4
    });
    drawM(ctx, '02', Q2.x + 23, Q2.y + 17.2, { size: 9.2, color: C.violetBright, align: 'center', weight: 'bold' });
    drawM(ctx, 'CSCV 过拟合检验', Q2.x + 40, Q2.y + 17.2, { size: 11.4, color: C.ivory, align: 'left', weight: 'bold' });
    drawM(ctx, '$C(8,4)=70$ · embargo$=5$', Q2.x + Q2.w - 12, Q2.y + 17.2, { size: 8.8, color: C.violetBright, align: 'right', weight: 'bold' });
    drawHairline(ctx, Q2.x + 12, Q2.x + Q2.w - 12, Q2.y + 32, 0.85);

    var gCards = [
      { title: '过拟合概率 PBO', val: '$0.3571$', sub: '$< 0.50$ 通过', ratio: 0.3571, col: C.emerald, bright: C.emeraldBright },
      { title: '折减夏普 DSR',   val: '$0.6959$', sub: '$> 0.50$ 显著', ratio: 0.6959, col: C.gold,    bright: C.goldBright },
      { title: '概率夏普 PSR',   val: '$0.957$',  sub: '$95.7\\%$ 置信', ratio: 0.957,  col: C.cyan,    bright: C.cyanBright }
    ];

    var gcW = 118;
    var gcH = 102;
    var gcY = Q2.y + 42;
    for (var gi = 0; gi < gCards.length; gi++) {
      var gc = gCards[gi];
      var gcx = Q2.x + 14 + gi * (gcW + 9);
      drawGlassBox(ctx, gcx, gcY, gcW, gcH, {
        fill: C.innerBg, stroke: hexToRgba(gc.col, 0.44), r: 7, alpha: q2T
      });
      ctx.fillStyle = hexToRgba(gc.col, 0.86 * q2T);
      ctx.fillRect(gcx + 16, gcY + 1, gcW - 32, 2.2);

      drawM(ctx, gc.title, gcx + gcW * 0.5, gcY + 17, { size: 8.6, color: C.muted, align: 'center', alpha: q2T });
      drawM(ctx, gc.val, gcx + gcW * 0.5, gcY + 45, { size: 16.5, color: gc.bright, align: 'center', weight: 'bold', alpha: q2T });

      var mX = gcx + 12;
      var mW = gcW - 24;
      var mY = gcY + 67;
      var mH = 7;
      ctx.fillStyle = 'rgba(30,41,59,0.95)';
      roundRectPath(ctx, mX, mY, mW, mH, 3);
      ctx.fill();

      var fillW = mW * gc.ratio * q2T;
      if (fillW > 1) {
        ctx.fillStyle = gc.col;
        roundRectPath(ctx, mX, mY, fillW, mH, 3);
        ctx.fill();
      }
      // 0.50 threshold marker
      var thX = mX + mW * 0.50;
      ctx.strokeStyle = 'rgba(248,250,252,0.78)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(thX, mY - 2.5);
      ctx.lineTo(thX, mY + mH + 2.5);
      ctx.stroke();

      drawM(ctx, gc.sub, gcx + gcW * 0.5, gcY + 87, { size: 8.6, color: C.slate, align: 'center', alpha: q2T });
    }

    // 8-Block CSCV Combinatorial Split Visual Strip (y = 156..184)
    var blkX0 = Q2.x + 14;
    var blkY = Q2.y + 154;
    var blkTotalW = Q2.w - 28; // 372
    var blkGap = 5;
    var blkW = (blkTotalW - blkGap * 7) / 8;
    var blkH = 26;
    var isMask = [1, 0, 1, 1, 0, 0, 1, 0]; // 4 IS + 4 OOS representative split
    for (var bi = 0; bi < 8; bi++) {
      var bx = blkX0 + bi * (blkW + blkGap);
      var isIS = isMask[bi] === 1;
      var ba = clamp01(q2T * 1.4 - bi * 0.05);
      drawGlassBox(ctx, bx, blkY, blkW, blkH, {
        fill: isIS ? 'rgba(96,165,250,0.22)' : 'rgba(52,211,153,0.22)',
        stroke: isIS ? 'rgba(96,165,250,0.58)' : 'rgba(52,211,153,0.58)',
        r: 4,
        alpha: ba
      });
      drawM(ctx, (isIS ? 'IS' : 'OOS') + (bi + 1), bx + blkW * 0.5, blkY + blkH * 0.5, {
        size: 8.0, color: isIS ? C.blueBright : C.emeraldBright, align: 'center', weight: 'bold', alpha: ba
      });
      if (bi < 7 && isMask[bi] !== isMask[bi + 1]) {
        ctx.fillStyle = hexToRgba(C.gold, 0.85 * ba);
        ctx.fillRect(bx + blkW + 1.5, blkY + 3, 2, blkH - 6);
      }
    }

    drawM(ctx, '70 组对称分割全部过检 · 金色隔断表示 embargo=5 日缓冲隔离', Q2.x + Q2.w * 0.5, Q2.y + 201, {
      size: 8.4, color: C.slate, align: 'center', alpha: q2T
    });

    // =========================================================================
    // Q3 (Bottom-Left): +-20% 参数高原绿区热图 (SR 0.576-0.614)
    // =========================================================================
    drawGlassBox(ctx, Q3.x, Q3.y, Q3.w, Q3.h, {
      fill: C.panelBg, stroke: 'rgba(52,211,153,0.34)', topAccent: C.emerald, r: 9
    });
    drawGlassBox(ctx, Q3.x + 12, Q3.y + 8, 22, 18, {
      fill: 'rgba(52,211,153,0.18)', stroke: 'rgba(52,211,153,0.56)', r: 4
    });
    drawM(ctx, '03', Q3.x + 23, Q3.y + 17.2, { size: 9.2, color: C.emeraldBright, align: 'center', weight: 'bold' });
    drawM(ctx, '$\\pm 20\\%$ 参数高原绿区热图', Q3.x + 40, Q3.y + 17.2, { size: 11.4, color: C.ivory, align: 'left', weight: 'bold' });
    drawM(ctx, 'SR $0.576\\text{–}0.614$', Q3.x + Q3.w - 12, Q3.y + 17.2, { size: 9.2, color: C.emeraldBright, align: 'right', weight: 'bold' });
    drawHairline(ctx, Q3.x + 12, Q3.x + Q3.w - 12, Q3.y + 32, 0.85);

    var hmX = Q3.x + 64;
    var hmY = Q3.y + 40;
    var hmW = 322;
    var hmH = 114;
    var cols = 7;
    var rows = 5;
    var cw = hmW / cols;
    var ch = hmH / rows;

    if (q3T > 0.02) {
      ctx.save();
      for (var ci = 0; ci < plateauCells.length; ci++) {
        var cell = plateauCells[ci];
        var cRev = clamp01(q3T * 1.38 - (cell.ix + cell.iy) * 0.028);
        if (cRev <= 0.01) continue;

        var rx = hmX + cell.ix * cw + 1.4;
        var ry = hmY + cell.iy * ch + 1.4;
        var rw = cw - 2.8;
        var rh = ch - 2.8;

        ctx.globalAlpha = enterA * q3T * cRev * 0.94;
        roundRectPath(ctx, rx, ry, rw, rh, 3);
        ctx.fillStyle = cell.col;
        ctx.fill();

        var isCenter = (cell.ix === 3 && cell.iy === 2);
        drawM(ctx, cell.sr.toFixed(3), rx + rw * 0.5, ry + rh * 0.5 + 0.5, {
          size: isCenter ? 8.6 : 7.8,
          color: isCenter ? '#060910' : 'rgba(6,9,16,0.88)',
          align: 'center',
          weight: 'bold',
          alpha: cRev
        });
      }

      ctx.globalAlpha = enterA * q3T;
      roundRectPath(ctx, hmX, hmY, hmW, hmH, 5);
      ctx.strokeStyle = 'rgba(110,231,183,0.48)';
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // +-20% Core Plateau Box
      setDashSafe(ctx, [4, 3]);
      ctx.strokeStyle = C.goldBright;
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, hmX + 1 * cw + 1, hmY + 1 * ch + 1, 5 * cw - 2, 3 * ch - 2, 4);
      ctx.stroke();
      setDashSafe(ctx, []);

      // Champion Ring
      ctx.strokeStyle = C.ivory;
      ctx.lineWidth = 1.6;
      roundRectPath(ctx, hmX + 3 * cw + 1.4, hmY + 2 * ch + 1.4, cw - 2.8, ch - 2.8, 3);
      ctx.stroke();

      var yLbls = ['0.20', '0.175', '0.15*', '0.125', '0.10'];
      for (var ryI = 0; ryI < 5; ryI++) {
        drawM(ctx, yLbls[ryI], hmX - 6, hmY + (ryI + 0.5) * ch, {
          size: 8.2,
          color: ryI === 2 ? C.goldBright : C.muted,
          align: 'right',
          weight: ryI === 2 ? 'bold' : 'normal'
        });
      }

      drawRotatedYLabel(ctx, '开仓门槛 θ', Q3.x + 15, hmY + hmH * 0.5, {
        size: 8.4, color: C.slate
      });

      var xLbls = [
        { ix: 0, txt: '0.034' },
        { ix: 1, txt: '0.040' },
        { ix: 3, txt: '0.050*' },
        { ix: 5, txt: '0.060' },
        { ix: 6, txt: '0.066' }
      ];
      for (var rxI = 0; rxI < xLbls.length; rxI++) {
        var xl = xLbls[rxI];
        drawM(ctx, xl.txt, hmX + (xl.ix + 0.5) * cw, hmY + hmH + 10, {
          size: 8.2,
          color: xl.ix === 3 ? C.goldBright : C.muted,
          align: 'center',
          weight: xl.ix === 3 ? 'bold' : 'normal'
        });
      }

      drawM(ctx, '有效鲁棒半径 $\\rho$', hmX + hmW * 0.5, hmY + hmH + 23, {
        size: 8.4, color: C.slate, align: 'center'
      });

      drawM(ctx, '虚框：±20% 高原 · 格值：夏普 SR', Q3.x + Q3.w * 0.5, Q3.y + 203, {
        size: 8.4, color: C.emeraldBright, align: 'center', weight: 'bold'
      });
      ctx.restore();
    }

    // =========================================================================
    // Q4 (Bottom-Right): VRP 溢价自适应替代与双倍成本压测
    // =========================================================================
    drawGlassBox(ctx, Q4.x, Q4.y, Q4.w, Q4.h, {
      fill: C.panelBg, stroke: 'rgba(247,183,49,0.34)', topAccent: C.gold, r: 9
    });
    drawGlassBox(ctx, Q4.x + 12, Q4.y + 8, 22, 18, {
      fill: 'rgba(247,183,49,0.18)', stroke: 'rgba(247,183,49,0.56)', r: 4
    });
    drawM(ctx, '04', Q4.x + 23, Q4.y + 17.2, { size: 9.2, color: C.goldBright, align: 'center', weight: 'bold' });
    drawM(ctx, 'VRP 溢价替代与双倍成本压测', Q4.x + 40, Q4.y + 17.2, { size: 11.4, color: C.ivory, align: 'left', weight: 'bold' });
    drawM(ctx, '双压测稳健', Q4.x + Q4.w - 12, Q4.y + 17.2, { size: 8.8, color: C.goldBright, align: 'right', weight: 'bold' });
    drawHairline(ctx, Q4.x + 12, Q4.x + Q4.w - 12, Q4.y + 32, 0.85);

    // Center vertical hairline separating Left (VRP) and Right (Cost Stress)
    ctx.save();
    ctx.globalAlpha *= q4T;
    ctx.strokeStyle = C.hairline;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(Q4.x + 200, Q4.y + 38);
    ctx.lineTo(Q4.x + 200, Q4.y + 188);
    ctx.stroke();

    // --- Q4 Left Mini-Chart: VRP Adaptive Substitution (Put 39.2->28.0 vs IH 40.4->45.0) ---
    drawM(ctx, 'VRP 溢价替代（Put / IH）', Q4.x + 104, Q4.y + 42, {
      size: 8.8, color: C.slate, align: 'center', weight: 'bold'
    });
    var vx = Q4.x + 38;
    var vy = Q4.y + 62;
    var vw = 148;
    var vh = 96;
    drawM(ctx, '均仓占比', vx - 2, vy - 10, { size: 7.8, color: C.slate, align: 'left' });
    var vMin = 22;
    var vMax = 49;
    function vyAt(val) {
      return vy + vh - ((val - vMin) / (vMax - vMin)) * vh;
    }
    var vXs = [vx + 16, vx + vw * 0.5, vx + vw - 16];

    // Grid & Y ticks
    var vTicks = [25, 35, 45];
    for (var vt = 0; vt < vTicks.length; vt++) {
      var vty = vyAt(vTicks[vt]);
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(vx, vty);
      ctx.lineTo(vx + vw, vty);
      ctx.stroke();
      drawM(ctx, vTicks[vt] + '%', vx - 4, vty, { size: 7.6, color: C.muted, align: 'right' });
    }
    // Axes
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    ctx.lineTo(vx, vy + vh);
    ctx.lineTo(vx + vw, vy + vh);
    ctx.stroke();

    var vXLabels = ['0%', '+2%', '+4%'];
    for (var vxi = 0; vxi < 3; vxi++) {
      drawM(ctx, vXLabels[vxi], vXs[vxi], vy + vh + 10, { size: 8.0, color: C.muted, align: 'center' });
    }
    drawM(ctx, '溢价冲击 $\\Delta\\text{VRP}$', vx + vw * 0.5, vy + vh + 21, {
      size: 8.0, color: C.slate, align: 'center'
    });

    // Animated polylines for Put (purple) & IH (sky)
    var vrpPts = stress.vrp;
    function drawMiniLine(xs, vals, yFn, col, prog) {
      var segs = 2;
      var totalP = clamp01(prog) * segs;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(xs[0], yFn(vals[0]));
      for (var si = 0; si < segs; si++) {
        var sp = clamp01(totalP - si);
        if (sp <= 0) break;
        var nx = lerp(xs[si], xs[si + 1], sp);
        var ny = lerp(yFn(vals[si]), yFn(vals[si + 1]), sp);
        ctx.lineTo(nx, ny);
      }
      ctx.stroke();
      for (var pi = 0; pi < xs.length; pi++) {
        if (totalP + 0.05 < pi) continue;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(xs[pi], yFn(vals[pi]), 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    var putVals = [vrpPts[0].put, vrpPts[1].put, vrpPts[2].put];
    var futVals = [vrpPts[0].fut, vrpPts[1].fut, vrpPts[2].fut];
    drawMiniLine(vXs, futVals, vyAt, C.sky, q4T);
    drawMiniLine(vXs, putVals, vyAt, C.purple, q4T);

    // Strictly non-overlapping value tags (IH above, Put below)
    drawM(ctx, futVals[0].toFixed(1) + '%', vXs[0] + 2, vyAt(futVals[0]) - 11, { size: 7.8, color: C.skyBright, align: 'center', weight: 'bold' });
    drawM(ctx, futVals[2].toFixed(1) + '%', vXs[2] - 2, vyAt(futVals[2]) - 10, { size: 8.0, color: C.skyBright, align: 'center', weight: 'bold' });
    drawM(ctx, 'IH ↑', vXs[1], vyAt(futVals[1]) - 11, { size: 7.8, color: C.skyBright, align: 'center', weight: 'bold' });

    drawM(ctx, putVals[0].toFixed(1) + '%', vXs[0] + 4, vyAt(putVals[0]) + 12, { size: 7.8, color: C.violetBright, align: 'center', weight: 'bold' });
    drawM(ctx, putVals[2].toFixed(1) + '%', vXs[2] - 2, vyAt(putVals[2]) + 11, { size: 8.0, color: C.violetBright, align: 'center', weight: 'bold' });
    drawM(ctx, 'Put ↓', vXs[1], vyAt(putVals[1]) + 12, { size: 7.8, color: C.violetBright, align: 'center', weight: 'bold' });

    // --- Q4 Right Mini-Chart: 0x / 1x / 2x Cost Stress (Main 0.632->0.596 vs Baseline 0.166->-0.024) ---
    drawM(ctx, '0×/1×/2× 成本压测（SR）', Q4.x + 302, Q4.y + 42, {
      size: 8.8, color: C.slate, align: 'center', weight: 'bold'
    });
    var cxQ = Q4.x + 236;
    var cyQ = Q4.y + 62;
    var cwQ = 148;
    var chQ = 96;
    drawM(ctx, '夏普 SR', cxQ - 2, cyQ - 10, { size: 7.8, color: C.slate, align: 'left' });
    var cMin = -0.10;
    var cMax = 0.74;
    function cyAt(val) {
      return cyQ + chQ - ((val - cMin) / (cMax - cMin)) * chQ;
    }
    var cXs = [cxQ + 16, cxQ + cwQ * 0.5, cxQ + cwQ - 16];

    var cTicks = [0.0, 0.3, 0.6];
    for (var ct = 0; ct < cTicks.length; ct++) {
      var ctv = cTicks[ct];
      var cty = cyAt(ctv);
      if (ctv === 0.0) {
        setDashSafe(ctx, [3, 3]);
        ctx.strokeStyle = 'rgba(248,250,252,0.44)';
        ctx.lineWidth = 1.0;
      } else {
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 0.8;
      }
      ctx.beginPath();
      ctx.moveTo(cxQ, cty);
      ctx.lineTo(cxQ + cwQ, cty);
      ctx.stroke();
      setDashSafe(ctx, []);
      drawM(ctx, ctv.toFixed(1), cxQ - 4, cty, {
        size: 7.6, color: ctv === 0.0 ? C.ivory : C.muted, align: 'right'
      });
    }
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cxQ, cyQ);
    ctx.lineTo(cxQ, cyQ + chQ);
    ctx.lineTo(cxQ + cwQ, cyQ + chQ);
    ctx.stroke();

    var cXLabels = ['0×', '1×', '2×'];
    for (var cxi = 0; cxi < 3; cxi++) {
      drawM(ctx, cXLabels[cxi], cXs[cxi], cyQ + chQ + 10, { size: 8.0, color: C.muted, align: 'center' });
    }
    drawM(ctx, '交易费率倍数', cxQ + cwQ * 0.5, cyQ + chQ + 21, {
      size: 8.0, color: C.slate, align: 'center'
    });

    var chVals = stress.cost.champ;
    var nmVals = stress.cost.nominal;
    drawMiniLine(cXs, chVals, cyAt, C.gold, q4T);
    drawMiniLine(cXs, nmVals, cyAt, C.crimson, q4T);

    // Warning halo where single-period baseline breaches 0 at 2x
    if (q4T > 0.85) {
      ctx.strokeStyle = C.crimsonBright;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cXs[2], cyAt(nmVals[2]), 6.0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crisp non-overlapping value tags
    drawM(ctx, chVals[0].toFixed(3), cXs[0] + 2, cyAt(chVals[0]) - 10, { size: 7.8, color: C.goldBright, align: 'center', weight: 'bold' });
    drawM(ctx, chVals[2].toFixed(3), cXs[2] - 2, cyAt(chVals[2]) - 10, { size: 8.0, color: C.goldBright, align: 'center', weight: 'bold' });
    drawM(ctx, '主模型', cXs[1], cyAt(chVals[1]) + 12, { size: 7.8, color: C.goldBright, align: 'center', weight: 'bold' });

    drawM(ctx, nmVals[0].toFixed(3), cXs[0] + 2, cyAt(nmVals[0]) - 10, { size: 7.8, color: C.crimsonBright, align: 'center', weight: 'bold' });
    drawM(ctx, '单期基线', cXs[1], cyAt(nmVals[1]) - 13, { size: 7.6, color: C.crimsonBright, align: 'center' });
    drawM(ctx, nmVals[2].toFixed(3), cXs[2] - 12, cyAt(nmVals[2]) - 12, { size: 7.8, color: C.crimsonBright, align: 'center', weight: 'bold' });

    drawM(ctx, 'Put $39.2\\%\\to 28.0\\%$ 替代 · $2\\times$ 费率主模型 $0.596$ vs 基线 $-0.024$', Q4.x + Q4.w * 0.5, Q4.y + 203, {
      size: 8.3, color: C.goldBright, align: 'center', weight: 'bold'
    });
    ctx.restore();

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // BEAT 2 (0.34..0.68): Top "总成绩单" + Bottom VSS Ablation Histogram
  // ---------------------------------------------------------------------------
  function drawBeat2(ctx, p, tSec) {
    var u = seg(p, B1_END, B2_END - 0.006);
    var enterA = easeOutCubic(seg(u, 0.00, 0.08));
    var pipeT = seg(u, 0.02, 0.36);
    var kpiT = easeOutCubic(seg(u, 0.10, 0.42));
    var histEnter = easeOutCubic(seg(u, 0.14, 0.28));
    var oosT = easeOutCubic(seg(u, 0.72, 0.88));
    var vssT = easeOutCubic(seg(u, 0.76, 0.92));

    ctx.save();
    ctx.globalAlpha = enterA;

    // Ambient warm golden bloom behind top scorecard
    var topBloom = ctx.createRadialGradient(WORLD_W * 0.5, 42, 12, WORLD_W * 0.5, 42, 340);
    topBloom.addColorStop(0, 'rgba(247,183,49,0.14)');
    topBloom.addColorStop(0.55, 'rgba(52,211,153,0.05)');
    topBloom.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = topBloom;
    ctx.fillRect(0, 0, WORLD_W, 180);

    // -------------------------------------------------------------------------
    // 1. Top Compact 5-Stage Glowing Pipeline Ribbon (x = 16..824, y = 10..74)
    // -------------------------------------------------------------------------
    drawGlassBox(ctx, 16, 10, 808, 64, {
      fill: 'rgba(11,18,32,0.88)', stroke: 'rgba(247,183,49,0.32)', topAccent: C.gold, r: 9
    });

    var pillW = 136;
    var pillH = 44;
    var pillY = 20;
    var pillGap = 24;
    var startX = 28; // 28 + 5*136 + 4*24 = 804 -> centered inside 16..824!

    for (var si = 0; si < STAGES.length; si++) {
      var stg = STAGES[si];
      var px = startX + si * (pillW + pillGap);
      var lit = easeOutCubic(seg(pipeT, si * 0.16, si * 0.16 + 0.28));
      if (lit <= 0.01) continue;

      ctx.save();
      ctx.globalAlpha *= lit;

      var pulse = 0.55 + 0.25 * Math.sin(tSec * 2.4 + si * 1.1);
      drawGlassBox(ctx, px, pillY, pillW, pillH, {
        fill: 'rgba(15,23,42,0.92)',
        stroke: hexToRgba(stg.col, pulse),
        r: 7
      });

      // Stage number + name on row 1, engine/metric on row 2
      drawM(ctx, stg.num + ' ' + stg.name, px + pillW * 0.5, pillY + 14.5, {
        size: 10.6, color: stg.bright, align: 'center', weight: 'bold'
      });
      drawM(ctx, stg.sub, px + pillW * 0.5, pillY + 32.0, {
        size: 8.3, color: C.slate, align: 'center'
      });

      // Arrow to next stage
      if (si < STAGES.length - 1) {
        var ax1 = px + pillW + 3;
        var ax2 = px + pillW + pillGap - 3;
        var ay = pillY + pillH * 0.5;
        var lGrad = ctx.createLinearGradient(ax1, ay, ax2, ay);
        lGrad.addColorStop(0, stg.col);
        lGrad.addColorStop(1, STAGES[si + 1].col);
        ctx.strokeStyle = lGrad;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(ax1, ay);
        ctx.lineTo(ax2 - 4, ay);
        ctx.stroke();

        ctx.fillStyle = STAGES[si + 1].bright;
        ctx.beginPath();
        ctx.moveTo(ax2 + 1, ay);
        ctx.lineTo(ax2 - 6, ay - 3.8);
        ctx.lineTo(ax2 - 6, ay + 3.8);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // 2. 4 High-Contrast KPI Scorecard Cards (x = 16..824, y = 84..210, h = 126)
    // -------------------------------------------------------------------------
    var kpiCards = [
      {
        eyebrow: '8.2 年期末净值',
        hero: '$1.94$ 亿',
        heroSz: 22.0,
        comp: '红利底仓 $1.56$ 亿',
        foot: '绝对净增值 $+0.38$ 亿（$+24.4\\%$）',
        col: C.gold,
        bright: C.goldBright
      },
      {
        eyebrow: '全样本 / 样本外夏普',
        hero: '$0.614\\,/\\,0.887$',
        heroSz: 18.2,
        comp: '红利底仓 $0.412$',
        foot: 'OOS: 策略 $0.887$ vs 红利 $0.793$',
        col: C.emerald,
        bright: C.emeraldBright
      },
      {
        eyebrow: '年化收益与尾部回撤',
        hero: '$+8.73\\%$',
        heroSz: 22.0,
        comp: '红利底仓 $+5.74\\%$',
        foot: 'MaxDD $-20.31\\%$（红利 $-23.63\\%$）',
        col: C.cyan,
        bright: C.cyanBright
      },
      {
        eyebrow: '日历胜率与风控零违约',
        hero: '$8/9$ 年 · $0$ 违约',
        heroSz: 18.2,
        comp: '跑赢或持平基准 · 零穿仓',
        foot: '保证金 $11.46\\%<30\\%$ · 守恒 $<10^{-10}$',
        col: C.violet,
        bright: C.violetBright
      }
    ];

    var cardW = 193;
    var cardGap = 12;
    var cardY = 84;
    var cardH = 126;

    for (var ki = 0; ki < kpiCards.length; ki++) {
      var kc = kpiCards[ki];
      var ka = easeOutCubic(seg(kpiT, ki * 0.14, ki * 0.14 + 0.56));
      if (ka <= 0.01) continue;

      var kx = 16 + ki * (cardW + cardGap);
      var dy = (1 - ka) * 8;

      drawGlassBox(ctx, kx, cardY + dy, cardW, cardH, {
        fill: 'rgba(12,19,34,0.92)',
        stroke: hexToRgba(kc.col, 0.48),
        topAccent: kc.col,
        r: 9,
        alpha: ka
      });

      ctx.save();
      ctx.globalAlpha *= ka;
      var kGlow = ctx.createRadialGradient(kx + cardW * 0.5, cardY + dy + 50, 4, kx + cardW * 0.5, cardY + dy + 50, 68);
      kGlow.addColorStop(0, hexToRgba(kc.col, 0.16));
      kGlow.addColorStop(1, 'rgba(6,9,16,0)');
      ctx.fillStyle = kGlow;
      ctx.fillRect(kx + 2, cardY + dy + 2, cardW - 4, cardH - 4);
      ctx.restore();

      drawM(ctx, kc.eyebrow, kx + cardW * 0.5, cardY + dy + 18, {
        size: 9.2, color: C.muted, align: 'center', weight: 'bold', alpha: ka
      });
      drawM(ctx, kc.hero, kx + cardW * 0.5, cardY + dy + 51, {
        size: kc.heroSz, color: kc.bright, align: 'center', weight: 'bold', alpha: ka
      });
      drawM(ctx, kc.comp, kx + cardW * 0.5, cardY + dy + 82, {
        size: 9.6, color: C.ivory, align: 'center', alpha: ka
      });
      drawHairline(ctx, kx + 14, kx + cardW - 14, cardY + dy + 97, ka * 0.75, hexToRgba(kc.col, 0.30));
      drawM(ctx, kc.foot, kx + cardW * 0.5, cardY + dy + 112, {
        size: 8.4, color: C.slate, align: 'center', alpha: ka
      });
    }

    // -------------------------------------------------------------------------
    // 3. Bottom Split (y = 220..450):
    //    Left  (x = 16..412, w = 396): WS <= RP <= EEV Stochastic Inequality Histogram
    //    Right (x = 424..824, w = 400): DRO Efficient Frontier & Pareto Dominance
    // -------------------------------------------------------------------------
    drawGlassBox(ctx, 16, 220, 396, 230, {
      fill: C.panelBg, stroke: 'rgba(247,183,49,0.34)', topAccent: C.gold, r: 9, alpha: histEnter
    });
    drawGlassBox(ctx, 424, 220, 400, 230, {
      fill: C.panelBg, stroke: 'rgba(52,211,153,0.36)', topAccent: C.emerald, r: 9, alpha: histEnter
    });

    if (histEnter > 0.02) {
      ctx.save();
      ctx.globalAlpha *= histEnter;

      // === LEFT PANEL: WS <= RP <= EEV Inequality Histogram ===
      drawM(ctx, '随机规划不等式 $\\text{WS}\\le\\text{RP}\\le\\text{EEV}$', 28, 238, {
        size: 10.6, color: C.ivory, align: 'left', weight: 'bold'
      });
      drawM(ctx, '1,995日 0违约 · 2020危机', 400, 238, {
        size: 8.6, color: C.emeraldBright, align: 'right', weight: 'bold'
      });
      drawHairline(ctx, 26, 402, 252, 0.75);

      var lx = 76;
      var ly = 268;
      var lw = 312;
      var lh = 136;
      drawRotatedYLabel(ctx, '尾部损失 CVaR', 28, ly + lh * 0.5, {
        size: 8.4, color: C.slate
      });
      var vMin = -2.0;
      var vMax = 9.5;
      function yVSS(pct) {
        return ly + lh - ((pct - vMin) / (vMax - vMin)) * lh;
      }
      var yZero = yVSS(0);

      // Gridlines
      var vTicks = [-2, 0, 4, 8];
      for (var vt = 0; vt < vTicks.length; vt++) {
        var tv = vTicks[vt];
        var tyv = yVSS(tv);
        ctx.strokeStyle = tv === 0 ? C.axis : C.grid;
        ctx.lineWidth = tv === 0 ? 1.2 : 0.85;
        ctx.beginPath();
        ctx.moveTo(lx, tyv);
        ctx.lineTo(lx + lw, tyv);
        ctx.stroke();
        drawM(ctx, (tv > 0 ? '+' : '') + tv + '%', lx - 6, tyv, {
          size: 8.0, color: tv === 0 ? C.slate : C.muted, align: 'right'
        });
      }
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 4);
      ctx.lineTo(lx, ly + lh);
      ctx.stroke();

      var vSlot = lw / 3;
      var vBarW = 54;
      var barTops = [];
      for (var vi = 0; vi < VSS_INEQ_BARS.length; vi++) {
        var vb = VSS_INEQ_BARS[vi];
        var vcx = lx + (vi + 0.5) * vSlot;
        var vbx = vcx - vBarW * 0.5;
        var vp = easeOutCubic(seg(u, vb.a, vb.b));
        var curVal = vb.val * vp;
        var yVal = yVSS(curVal);
        barTops.push({ x: vcx, y: yVal, val: vb.val });

        if (vp > 0.01) {
          ctx.save();
          if (vi === 1) {
            ctx.shadowColor = 'rgba(247,183,49,0.40)';
            ctx.shadowBlur = 10;
          }
          ctx.fillStyle = hexToRgba(vb.col, vi === 1 ? 0.88 : 0.78);
          if (curVal >= 0) {
            ctx.fillRect(vbx, yVal, vBarW, Math.max(1, yZero - yVal));
          } else {
            ctx.fillRect(vbx, yZero, vBarW, Math.max(1, yVal - yZero));
          }
          ctx.strokeStyle = vb.bright;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(
            vbx,
            curVal >= 0 ? yVal : yZero,
            vBarW,
            Math.max(1, Math.abs(yZero - yVal))
          );
          ctx.restore();

          var lblY = curVal >= 0 ? yVal - 10 : yVal + 11;
          drawM(ctx, (vb.val >= 0 ? '+' : '') + (curVal).toFixed(2) + '%', vcx, lblY, {
            size: 9.2, color: vb.bright, align: 'center', weight: 'bold', alpha: clamp01(vp / 0.25)
          });
        }

        drawM(ctx, vb.key + ' · ' + vb.sub, vcx, 419, {
          size: 8.8, color: vi === 1 ? C.goldBright : C.slate, align: 'center', weight: vi === 1 ? 'bold' : 'normal'
        });
      }

      // EVPI = RP - WS & VSS = EEV - RP dimension brackets
      if (vssT > 0.02) {
        ctx.save();
        ctx.globalAlpha *= vssT;
        // <= symbols between bar slots
        drawM(ctx, '$\\le$', lx + vSlot, 419, { size: 10.5, color: C.goldBright, align: 'center', weight: 'bold' });
        drawM(ctx, '$\\le$', lx + 2 * vSlot, 419, { size: 10.5, color: C.goldBright, align: 'center', weight: 'bold' });

        // EVPI bracket (WS -> RP)
        var xWS = barTops[0].x;
        var xRP = barTops[1].x;
        var yRP = yVSS(7.37);
        var yWS = yVSS(-0.51);
        setDashSafe(ctx, [3, 2]);
        ctx.strokeStyle = C.cyanBright;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(xWS + 14, yWS);
        ctx.lineTo(xWS + 14, yRP + 18);
        ctx.lineTo(xRP - 29, yRP + 18);
        ctx.stroke();
        setDashSafe(ctx, []);
        drawGlassBox(ctx, xWS - 4, yRP + 22, 102, 18, {
          fill: C.pillBg, stroke: 'rgba(34,211,238,0.65)', r: 4
        });
        drawM(ctx, 'EVPI $7.87\\%$', xWS + 47, yRP + 31, {
          size: 8.2, color: C.cyanBright, align: 'center', weight: 'bold'
        });

        // VSS = +0.63% glowing badge (RP -> EEV)
        var xEEV = barTops[2].x;
        var yEEV = yVSS(7.99);
        ctx.strokeStyle = C.goldBright;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(xRP + 28, yRP);
        ctx.lineTo(xEEV - 28, yEEV);
        ctx.stroke();
        drawGlassBox(ctx, 212, 429, 190, 17, {
          fill: 'rgba(247,183,49,0.16)', stroke: 'rgba(247,183,49,0.78)', r: 4
        });
        drawM(ctx, 'VSS $=+0.63\\%$（全样本 $+0.16\\%$）', 307, 437.5, {
          size: 8.0, color: C.goldBright, align: 'center', weight: 'bold'
        });
        ctx.restore();
      } else {
        drawM(ctx, '期望值与分布鲁棒尾部成本分解（$\\text{CVaR}_{0.95}$ 口径）', 214, 437.5, {
          size: 8.0, color: C.muted, align: 'center'
        });
      }

      // === RIGHT PANEL: Multi-Frontier Comparison & Pareto Dominance ===
      drawM(ctx, '多模型有效前沿对比与帕累托支配', 436, 238, {
        size: 10.6, color: C.ivory, align: 'left', weight: 'bold'
      });
      drawM(ctx, '左上角帕累托最优', 812, 238, {
        size: 8.6, color: C.cyanBright, align: 'right', weight: 'bold'
      });
      drawHairline(ctx, 434, 814, 252, 0.75);

      var fx = 478;
      var fy = 266;
      var fw = 328;
      var fh = 144;
      drawRotatedYLabel(ctx, '年化净收益 (%)', 436, fy + fh * 0.5, {
        size: 8.4, color: C.slate
      });
      var volMin = 12.0;
      var volMax = 17.6;
      var retMin = -1.2;
      var retMax = 9.8;

      function xVol(v) {
        return fx + ((v - volMin) / (volMax - volMin)) * fw;
      }
      function yRet(r) {
        return fy + fh - ((r - retMin) / (retMax - retMin)) * fh;
      }

      // Frontier Gridlines
      var rTicks = [0, 3, 6, 9];
      for (var rt = 0; rt < rTicks.length; rt++) {
        var rv = rTicks[rt];
        var yr = yRet(rv);
        ctx.strokeStyle = rv === 0 ? C.axis : C.grid;
        ctx.lineWidth = rv === 0 ? 1.1 : 0.85;
        ctx.beginPath();
        ctx.moveTo(fx, yr);
        ctx.lineTo(fx + fw, yr);
        ctx.stroke();
        drawM(ctx, rv + '%', fx - 6, yr, {
          size: 8.0, color: rv === 0 ? C.slate : C.muted, align: 'right'
        });
      }
      var vAxisTicks = [12.5, 14.0, 15.5, 17.0];
      for (var vat = 0; vat < vAxisTicks.length; vat++) {
        var av = vAxisTicks[vat];
        var xa = xVol(av);
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(xa, fy);
        ctx.lineTo(xa, fy + fh);
        ctx.stroke();
        drawM(ctx, av.toFixed(1) + '%', xa, fy + fh + 11, {
          size: 8.0, color: C.muted, align: 'center'
        });
      }
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(fx, fy - 4);
      ctx.lineTo(fx, fy + fh);
      ctx.stroke();
      drawM(ctx, '年化波动率 $\\sigma$ (%)', fx + fw * 0.5, 437.5, {
        size: 8.2, color: C.slate, align: 'center'
      });

      // 3 Competing Baseline Frontiers (SAA+MV, GJR-GARCH+MV, Chronos-Bolt+CVaR)
      var baseCurves = [
        { name: 'SAA+MV', col: C.violet, pts: [[12.27, 1.39], [12.30, 2.60], [12.85, 2.86], [15.17, 2.80]], lx: 15.35, ly: 2.80 },
        { name: 'GARCH+MV', col: C.amber, pts: [[12.62, -0.62], [12.60, 0.52], [12.57, 1.05], [13.09, 2.54], [14.19, 2.85]], lx: 14.30, ly: 1.95 },
        { name: 'Bolt+CVaR', col: C.crimson, pts: [[12.77, -0.96], [12.71, -0.09], [12.69, 0.79], [12.78, 1.36], [13.34, 3.08]], lx: 12.90, ly: -0.75 }
      ];
      var baseFProg = easeOutCubic(seg(u, 0.08, 0.42));
      if (baseFProg > 0.02) {
        for (var bci = 0; bci < baseCurves.length; bci++) {
          var bc = baseCurves[bci];
          ctx.save();
          ctx.globalAlpha *= baseFProg * 0.78;
          setDashSafe(ctx, [4, 3]);
          ctx.strokeStyle = bc.col;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (var bpi = 0; bpi < bc.pts.length; bpi++) {
            var bpt = bc.pts[bpi];
            if (bpi === 0) ctx.moveTo(xVol(bpt[0]), yRet(bpt[1]));
            else ctx.lineTo(xVol(bpt[0]), yRet(bpt[1]));
          }
          ctx.stroke();
          setDashSafe(ctx, []);
          drawM(ctx, bc.name, xVol(bc.lx), yRet(bc.ly), {
            size: 7.4, color: bc.col, align: 'left', weight: 'bold'
          });
          ctx.restore();
        }
      }

      // Animate DRO frontier curve (rho = 0.00 -> 0.08)
      var fProg = easeOutCubic(seg(u, 0.16, 0.68));
      var nF = DRO_FRONTIER_PTS.length;
      if (fProg > 0.01) {
        var maxIdx = fProg * (nF - 1);
        ctx.save();
        ctx.strokeStyle = C.cyanBright;
        ctx.lineWidth = 2.4;
        ctx.shadowColor = 'rgba(34,211,238,0.45)';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        for (var fi = 0; fi < nF; fi++) {
          var pt = DRO_FRONTIER_PTS[fi];
          var pxF = xVol(pt.vol);
          var pyF = yRet(pt.ret);
          if (fi === 0) {
            ctx.moveTo(pxF, pyF);
          } else if (fi <= maxIdx) {
            ctx.lineTo(pxF, pyF);
          } else {
            var prevPt = DRO_FRONTIER_PTS[fi - 1];
            var frac = maxIdx - (fi - 1);
            if (frac > 0) {
              ctx.lineTo(xVol(lerp(prevPt.vol, pt.vol, frac)), yRet(lerp(prevPt.ret, pt.ret, frac)));
            }
            break;
          }
        }
        ctx.stroke();
        ctx.restore();

        // Plot dots on frontier
        for (var di = 0; di < nF; di++) {
          if (di > maxIdx + 0.05) break;
          var dpt = DRO_FRONTIER_PTS[di];
          var dx = xVol(dpt.vol);
          var dyF = yRet(dpt.ret);
          var isRho05 = dpt.tag === '0.05';
          ctx.beginPath();
          ctx.arc(dx, dyF, isRho05 ? 4.8 : 2.8, 0, Math.PI * 2);
          ctx.fillStyle = isRho05 ? C.emeraldBright : C.cyan;
          ctx.fill();
          if (isRho05) {
            ctx.strokeStyle = C.ivory;
            ctx.lineWidth = 1.4;
            ctx.stroke();
            drawM(ctx, '单期 $\\rho=0.05$ ($0.461$)', dx + 10, dyF + 14, {
              size: 7.8, color: C.emeraldBright, align: 'left', weight: 'bold'
            });
          } else if (dpt.tag === '0') {
            drawM(ctx, '$\\rho=0$', dx + 14, dyF + 2, {
              size: 7.8, color: C.muted, align: 'left'
            });
          }
        }
      }

      // Benchmark No_Hedge diamond & Two-Period DRO + Hysteresis Efficient Frontier (gold)
      if (oosT > 0.02) {
        ctx.save();
        ctx.globalAlpha *= oosT;

        // No Hedge diamond
        var nhX = xVol(NO_HEDGE_PT.vol);
        var nhY = yRet(NO_HEDGE_PT.ret);
        ctx.fillStyle = C.muted;
        ctx.beginPath();
        ctx.moveTo(nhX, nhY - 5);
        ctx.lineTo(nhX + 5, nhY);
        ctx.lineTo(nhX, nhY + 5);
        ctx.lineTo(nhX - 5, nhY);
        ctx.closePath();
        ctx.fill();
        drawM(ctx, '裸现货 $0.412$', nhX - 4, nhY + 13, {
          size: 8.0, color: C.slate, align: 'center'
        });

        // Two-Period DRO + Hysteresis Efficient Frontier (gold curve)
        var n2 = TWO_PERIOD_DRO_FRONTIER_PTS.length;
        var maxIdx2 = oosT * (n2 - 1);
        ctx.save();
        ctx.strokeStyle = C.goldBright;
        ctx.lineWidth = 2.6;
        ctx.shadowColor = 'rgba(247,183,49,0.55)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        for (var fi2 = 0; fi2 < n2; fi2++) {
          var pt2 = TWO_PERIOD_DRO_FRONTIER_PTS[fi2];
          var px2 = xVol(pt2.vol);
          var py2 = yRet(pt2.ret);
          if (fi2 === 0) {
            ctx.moveTo(px2, py2);
          } else if (fi2 <= maxIdx2) {
            ctx.lineTo(px2, py2);
          } else {
            var prev2 = TWO_PERIOD_DRO_FRONTIER_PTS[fi2 - 1];
            var frac2 = maxIdx2 - (fi2 - 1);
            if (frac2 > 0) {
              ctx.lineTo(xVol(lerp(prev2.vol, pt2.vol, frac2)), yRet(lerp(prev2.ret, pt2.ret, frac2)));
            }
            break;
          }
        }
        ctx.stroke();
        ctx.restore();

        for (var di2 = 0; di2 < n2; di2++) {
          if (di2 > maxIdx2 + 0.05) break;
          var dpt2 = TWO_PERIOD_DRO_FRONTIER_PTS[di2];
          var dx2 = xVol(dpt2.vol);
          var dy2 = yRet(dpt2.ret);
          var isPeak2 = dpt2.tag === '0.05';
          ctx.beginPath();
          ctx.arc(dx2, dy2, isPeak2 ? 5.5 : 2.7, 0, Math.PI * 2);
          ctx.fillStyle = isPeak2 ? C.goldBright : C.gold;
          ctx.fill();
          if (isPeak2) {
            ctx.strokeStyle = C.ivory;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            drawGlassBox(ctx, dx2 - 144, dy2 - 12, 134, 24, {
              fill: C.pillBg, stroke: 'rgba(247,183,49,0.85)', r: 5
            });
            drawM(ctx, '两期 DRO · SR $0.614$ ★', dx2 - 77, dy2, {
              size: 8.1, color: C.goldBright, align: 'center', weight: 'bold'
            });
          } else if (dpt2.tag === '0.08') {
            drawM(ctx, '$\\rho=0.08$', dx2 + 6, dy2 - 8, {
              size: 7.5, color: C.gold, align: 'left'
            });
          }
        }
        ctx.restore();
      }

      ctx.restore();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // BEAT 3 (0.68..1.00): Full 8.2-Year Historical K-Line Overview
  // ---------------------------------------------------------------------------
  function drawBeat3(ctx, p, bt) {
    var u = seg(p, B2_END, 0.98);
    var enterA = easeOutCubic(seg(u, 0.00, 0.08));
    var sweepT = easeInOutCubic(seg(u, 0.05, 0.74));
    var endCapA = easeOutCubic(seg(u, 0.68, 0.84));
    var kpiA = easeOutCubic(seg(u, 0.14, 0.34));

    ctx.save();
    ctx.globalAlpha = enterA;

    // -------------------------------------------------------------------------
    // 1. Top Header Strip: Left K-Line Overview Capsule + Right Series Legend (y = 8..46)
    // -------------------------------------------------------------------------
    drawGlassBox(ctx, 18, 8, 412, 38, {
      fill: 'rgba(10,18,34,0.90)',
      stroke: 'rgba(247,183,49,0.38)',
      topAccent: C.gold,
      r: 7
    });
    ctx.fillStyle = C.gold;
    roundRectPath(ctx, 23, 14, 3.2, 26, 2);
    ctx.fill();
    drawM(ctx, '全历史 8.2 年 K 线与衍生品对冲总览（2018–2026）', 34, 20, {
      size: 10.4, color: C.ivory, align: 'left', weight: 'bold'
    });
    drawM(ctx, '1,995 交易日 · 策略 $1.94\\times$ vs 红利 $1.56\\times$ vs 50ETF $1.16\\times$', 34, 36, {
      size: 8.6, color: C.goldBright, align: 'left'
    });

    drawGlassBox(ctx, 420, 8, 402, 38, {
      fill: 'rgba(10,18,34,0.88)',
      stroke: 'rgba(148,163,184,0.22)',
      topAccent: C.cyan,
      r: 7
    });

    // Row 1 Legend: K-Line + Two-Period DRO + 50ETF TR
    ctx.fillStyle = C.up;
    ctx.fillRect(430, 15, 4, 9);
    ctx.fillStyle = C.down;
    ctx.fillRect(436, 17, 4, 7);
    drawM(ctx, '510880 K线', 446, 20, { size: 8.4, color: C.slate, align: 'left' });

    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(526, 20);
    ctx.lineTo(542, 20);
    ctx.stroke();
    drawM(ctx, '两期 DRO ($1.94\\times$)', 548, 20, { size: 8.4, color: C.goldBright, align: 'left', weight: 'bold' });

    ctx.save();
    setDashSafe(ctx, [4, 2]);
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(676, 20);
    ctx.lineTo(692, 20);
    ctx.stroke();
    setDashSafe(ctx, []);
    ctx.restore();
    drawM(ctx, '50ETF 全收益 ($1.16\\times$)', 698, 20, { size: 8.4, color: '#93c5fd', align: 'left' });

    // Row 2 Legend: IH, Put, OOS
    ctx.fillStyle = C.cyan;
    ctx.fillRect(430, 33, 10, 6);
    drawM(ctx, 'IH 期货空头', 446, 36, { size: 8.3, color: C.cyanBright, align: 'left' });

    ctx.fillStyle = C.violet;
    ctx.fillRect(526, 33, 10, 6);
    drawM(ctx, '50ETF Put 多头', 542, 36, { size: 8.3, color: C.violetBright, align: 'left' });

    ctx.fillStyle = 'rgba(34,211,238,0.20)';
    ctx.fillRect(676, 32, 12, 8);
    ctx.strokeStyle = 'rgba(34,211,238,0.58)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(676, 32, 12, 8);
    drawM(ctx, '538日严格 OOS', 694, 36, { size: 8.3, color: C.cyanBright, align: 'left' });

    // -------------------------------------------------------------------------
    // 2. Main K-Line Chart & Aligned Drawdown / IH-Put Sub-Pane Geometry
    // -------------------------------------------------------------------------
    var cL = 62;
    var cR = 782;
    var cW = cR - cL; // 720px
    var navT = 56;
    var navH = 226;   // y = 56..282
    var ddT = 290;
    var ddH = 52;     // y = 290..342
    var posT = 348;
    var posH = 30;    // y = 348..378

    drawRotatedYLabel(ctx, '净值倍数', 15, navT + navH * 0.5, { size: 8.6, color: C.slate });
    drawRotatedYLabel(ctx, '回撤', 15, ddT + ddH * 0.5, { size: 8.4, color: C.slate });

    var minNav = 0.78;
    var maxNav = 2.08;
    var minDD = -26.0;

    var N = bt.N;
    var curIdx = Math.max(8, Math.min(N - 1, Math.round(lerp(8, N - 1, sweepT))));

    function xAt(idx) {
      return cL + (clamp(idx, 0, N - 1) / Math.max(1, N - 1)) * cW;
    }
    function yNav(v) {
      return navT + navH - ((v - minNav) / (maxNav - minNav)) * navH;
    }
    function yDD(vPct) {
      return ddT + (clamp(Math.abs(vPct), 0, Math.abs(minDD)) / Math.abs(minDD)) * ddH;
    }
    var curX = xAt(curIdx);

    // Chart backdrops
    drawGlassBox(ctx, cL, navT, cW, navH, { fill: 'rgba(11,17,30,0.68)', stroke: 'rgba(148,163,184,0.16)', r: 6 });
    drawGlassBox(ctx, cL, ddT, cW, ddH + posH + 6, { fill: 'rgba(11,17,30,0.64)', stroke: 'rgba(148,163,184,0.14)', r: 6 });

    // Vertical Year Gridlines & X-Axis Labels (y = 392)
    for (var yi = 0; yi < bt.yearTicks.length; yi++) {
      var yt = bt.yearTicks[yi];
      var yx = xAt(yt.idx);
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(yx, navT);
      ctx.lineTo(yx, navT + navH);
      ctx.moveTo(yx, ddT);
      ctx.lineTo(yx, posT + posH);
      ctx.stroke();

      var lblX = clamp(yx, cL + 14, cR - 12);
      drawM(ctx, yt.year, lblX, 392, {
        size: 9.0, color: yt.year >= '2024' ? C.cyanBright : C.muted, align: 'center'
      });
    }

    // Horizontal NAV Gridlines & Y-Axis Ticks (multiples 0.8x .. 2.0x)
    var navTicks = [0.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0];
    for (var nt = 0; nt < navTicks.length; nt++) {
      var nv = navTicks[nt];
      var gy = yNav(nv);
      var isOne = Math.abs(nv - 1.0) < 1e-6;
      ctx.strokeStyle = isOne ? 'rgba(247,183,49,0.24)' : C.grid;
      ctx.lineWidth = isOne ? 1.1 : 0.8;
      ctx.beginPath();
      ctx.moveTo(cL, gy);
      ctx.lineTo(cR, gy);
      ctx.stroke();
      drawM(ctx, nv.toFixed(1) + '×', cL - 6, gy, {
        size: 8.6, color: isOne ? C.goldBright : C.muted, align: 'right'
      });
    }

    // Drawdown Horizontal Guides & Left Axis Labels
    var ddTicks = [0, -12, -24];
    for (var dt = 0; dt < ddTicks.length; dt++) {
      var dv = ddTicks[dt];
      var dgy = yDD(dv);
      ctx.strokeStyle = dv === 0 ? 'rgba(148,163,184,0.22)' : C.grid;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cL, dgy);
      ctx.lineTo(cR, dgy);
      ctx.stroke();
      drawM(ctx, dv + '%', cL - 6, dgy + (dv === 0 ? 3 : 0), {
        size: 8.2, color: dv === -24 ? C.crimsonBright : C.dim, align: 'right'
      });
    }

    drawHairline(ctx, cL, cR, posT - 3, 0.8, 'rgba(148,163,184,0.20)');
    drawM(ctx, 'IH/Put', cL - 6, posT + posH * 0.5, {
      size: 8.3, color: C.cyanBright, align: 'right', weight: 'bold'
    });

    // -------------------------------------------------------------------------
    // 3. OOS Shading & Three Shaded Derivative Hedge Windows
    // -------------------------------------------------------------------------
    var ox = xAt(bt.oosIdx);
    if (curIdx >= bt.oosIdx) {
      var oosVisW = Math.max(0, Math.min(cR - ox, curX - ox));
      var oosA = easeOutCubic(seg(curIdx, bt.oosIdx, Math.min(N - 1, bt.oosIdx + 24)));
      ctx.fillStyle = 'rgba(34,211,238,' + (0.075 * oosA).toFixed(3) + ')';
      ctx.fillRect(ox, navT, oosVisW, navH);
      ctx.fillRect(ox, ddT, oosVisW, ddH + posH + 6);

      setDashSafe(ctx, [4, 3]);
      ctx.strokeStyle = 'rgba(34,211,238,' + (0.58 * oosA).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ox, navT);
      ctx.lineTo(ox, posT + posH);
      ctx.stroke();
      setDashSafe(ctx, []);

      drawGlassBox(ctx, 666, navT + navH - 26, 108, 20, {
        fill: 'rgba(9,16,30,0.88)',
        stroke: 'rgba(34,211,238,0.52)',
        r: 4,
        alpha: oosA
      });
      drawM(ctx, '538日严格 OOS', 720, navT + navH - 15.8, {
        size: 8.8, color: C.cyanBright, align: 'center', weight: 'bold', alpha: oosA
      });
    }

    var hedgeBands = [
      { win: bt.w2018, fill: 'rgba(251,146,60,0.12)', stroke: 'rgba(251,146,60,0.44)', minW: 24 },
      { win: bt.w2020, fill: 'rgba(52,211,153,0.13)', stroke: 'rgba(52,211,153,0.48)', minW: 22 },
      { win: bt.w2024, fill: 'rgba(34,211,238,0.16)', stroke: 'rgba(52,211,153,0.62)', minW: 12 }
    ];
    for (var hi = 0; hi < hedgeBands.length; hi++) {
      var hb = hedgeBands[hi];
      if (curIdx < hb.win.i0) continue;
      var hA = easeOutCubic(seg(curIdx, hb.win.i0, Math.min(N - 1, hb.win.i0 + 18)));
      var bx0 = xAt(hb.win.i0);
      var bx1Full = Math.max(bx0 + hb.minW, xAt(hb.win.i1));
      var bx1 = Math.min(bx1Full, Math.max(bx0 + 4, curX));
      var bw = Math.max(2, bx1 - bx0);

      ctx.save();
      ctx.globalAlpha *= hA;
      ctx.fillStyle = hb.fill;
      ctx.fillRect(bx0, navT, bw, navH);
      ctx.fillRect(bx0, ddT, bw, ddH + posH + 6);
      ctx.strokeStyle = hb.stroke;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(bx0, navT);
      ctx.lineTo(bx0, navT + navH);
      ctx.stroke();
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // 4. 68 Real Spot OHLC K-Lines via window.drawTVCandles + Project V v3.0 Curve
    // -------------------------------------------------------------------------
    var allCandles = bt.spotCandles;
    var K = allCandles.length;
    var visCandles = [];
    for (var ci = 0; ci < K; ci++) {
      if (allCandles[ci].startIdx <= curIdx) {
        visCandles.push(allCandles[ci]);
      }
    }
    if (visCandles.length > 0) {
      var visCandleW = (visCandles.length / Math.max(1, K)) * cW;
      renderCandlesSafe(ctx, visCandles, cL, navT, visCandleW, navH, {
        upColor: C.up,
        downColor: C.down,
        minPrice: minNav,
        maxPrice: maxNav,
        gridLines: 0,
        compactWhenSparse: false,
        alpha: 0.80
      });
    }

    // Subtle translucent alpha-spread ribbon between Model & Spot (keeps K-lines crisp)
    var spreadGrad = ctx.createLinearGradient(0, navT, 0, navT + navH);
    spreadGrad.addColorStop(0, 'rgba(52,211,153,0.16)');
    spreadGrad.addColorStop(0.60, 'rgba(247,183,49,0.10)');
    spreadGrad.addColorStop(1, 'rgba(247,183,49,0.01)');
    ctx.fillStyle = spreadGrad;
    ctx.beginPath();
    ctx.moveTo(xAt(0), yNav(bt.navModel[0]));
    for (var sa = 1; sa <= curIdx; sa++) ctx.lineTo(xAt(sa), yNav(bt.navModel[sa]));
    for (var sb = curIdx; sb >= 0; sb--) ctx.lineTo(xAt(sb), yNav(bt.navSpot[sb]));
    ctx.closePath();
    ctx.fill();

    // 50ETF Total-Return Broad Market Benchmark Curve (1.16x)
    if (bt.nav50 && bt.nav50.length === N) {
      ctx.save();
      setDashSafe(ctx, [5, 3]);
      ctx.strokeStyle = 'rgba(147,197,253,0.82)';
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      for (var n5 = 0; n5 <= curIdx; n5++) {
        var nx5 = xAt(n5);
        var ny5 = yNav(bt.nav50[n5]);
        if (n5 === 0) ctx.moveTo(nx5, ny5); else ctx.lineTo(nx5, ny5);
      }
      ctx.stroke();
      setDashSafe(ctx, []);
      ctx.restore();
    }

    // Luminous Strategy NAV Curve (1.94x)
    ctx.save();
    var lineGrad = ctx.createLinearGradient(cL, 0, cR, 0);
    lineGrad.addColorStop(0.00, C.gold);
    lineGrad.addColorStop(0.72, C.goldBright);
    lineGrad.addColorStop(1.00, C.emeraldBright);
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(247,183,49,0.58)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (var mi = 0; mi <= curIdx; mi++) {
      var mx = xAt(mi);
      var my = yNav(bt.navModel[mi]);
      if (mi === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
    }
    ctx.stroke();
    ctx.restore();

    // Peak Derivative Trigger Markers on Model Curve
    var peakMarkers = [
      { idx: bt.pk2018, col: C.amberBright },
      { idx: bt.pk2020, col: C.emeraldBright },
      { idx: bt.pk2024, col: C.cyanBright }
    ];
    for (var pm = 0; pm < peakMarkers.length; pm++) {
      var mk = peakMarkers[pm];
      if (curIdx < mk.idx) continue;
      var mkA = easeOutCubic(seg(curIdx, mk.idx, Math.min(N - 1, mk.idx + 12)));
      var px = xAt(mk.idx);
      var py = yNav(bt.navModel[mk.idx]);
      ctx.save();
      ctx.globalAlpha *= mkA;
      ctx.fillStyle = hexToRgba(mk.col, 0.25);
      ctx.beginPath();
      ctx.arc(px, py, 8.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mk.col;
      ctx.strokeStyle = C.bg;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Live Playhead Orb
    var headY = yNav(bt.navModel[curIdx]);
    ctx.fillStyle = 'rgba(253,230,138,0.28)';
    ctx.beginPath();
    ctx.arc(curX, headY, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.ivory;
    ctx.beginPath();
    ctx.arc(curX, headY, 3.0, 0, Math.PI * 2);
    ctx.fill();

    // -------------------------------------------------------------------------
    // 5. Three Annotated Derivative Hedge Callouts (Strictly in Open Sky, ZERO Overlap)
    // -------------------------------------------------------------------------
    if (curIdx >= bt.pk2018) {
      var a18 = easeOutCubic(seg(curIdx, bt.pk2018, Math.min(N - 1, bt.pk2018 + 20)));
      var t18x = xAt(bt.pk2018);
      var t18y = yNav(bt.navModel[bt.pk2018]);
      ctx.save();
      ctx.globalAlpha *= a18;
      ctx.strokeStyle = 'rgba(251,146,60,0.68)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(132, 102);
      ctx.lineTo(t18x, t18y - 7);
      ctx.stroke();
      drawGlassBox(ctx, 64, 64, 138, 38, {
        fill: C.pillBg, stroke: 'rgba(251,146,60,0.55)', r: 5
      });
      drawM(ctx, '2018 熊市对冲', 133, 76, { size: 9.5, color: C.amberBright, align: 'center', weight: 'bold' });
      drawM(ctx, 'IH + Put 抗跌护盘', 133, 92, { size: 8.5, color: C.slate, align: 'center' });
      ctx.restore();
    }

    if (curIdx >= bt.pk2020) {
      var a20 = easeOutCubic(seg(curIdx, bt.pk2020, Math.min(N - 1, bt.pk2020 + 20)));
      var t20x = xAt(bt.pk2020);
      var t20y = yNav(bt.navModel[bt.pk2020]);
      ctx.save();
      ctx.globalAlpha *= a20;
      ctx.strokeStyle = 'rgba(52,211,153,0.75)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(t20x, 102);
      ctx.lineTo(t20x, t20y - 7);
      ctx.stroke();
      drawGlassBox(ctx, 218, 64, 198, 38, {
        fill: C.pillBg, stroke: 'rgba(52,211,153,0.60)', r: 5
      });
      drawM(ctx, '2020 疫情对冲 · IH + Put', 317, 76, { size: 9.5, color: C.emeraldBright, align: 'center', weight: 'bold' });
      drawM(ctx, '回撤 $-17.13\\%\\to -9.38\\%$', 317, 92, { size: 9.0, color: C.goldBright, align: 'center', weight: 'bold' });
      ctx.restore();
    }

    if (curIdx >= bt.pk2024) {
      var a24 = easeOutCubic(seg(curIdx, bt.pk2024, Math.min(N - 1, bt.pk2024 + 18)));
      var t24x = xAt(bt.pk2024);
      var t24y = yNav(bt.navModel[bt.pk2024]);
      ctx.save();
      ctx.globalAlpha *= a24;
      ctx.strokeStyle = 'rgba(34,211,238,0.82)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(638, 83);
      ctx.lineTo(t24x - 5, 83);
      ctx.lineTo(t24x, t24y - 7);
      ctx.stroke();
      drawGlassBox(ctx, 432, 64, 206, 38, {
        fill: C.pillBg, stroke: 'rgba(34,211,238,0.62)', r: 5
      });
      drawM(ctx, '2024.09.24 样本外破闸', 535, 76, { size: 9.5, color: C.cyanBright, align: 'center', weight: 'bold' });
      drawM(ctx, '11日超额 $+2.70\\%$ · IH + Put', 535, 92, { size: 9.0, color: C.emeraldBright, align: 'center', weight: 'bold' });
      ctx.restore();
    }

    // Terminal Right-Rail Value Callouts (x = 788..836)
    if (endCapA > 0.02) {
      var yEndM = yNav(bt.navModel[N - 1]);
      var yEndS = yNav(bt.navSpot[N - 1]);
      drawM(ctx, '$1.94\\times$', cR + 6, yEndM, {
        size: 10.2, color: C.goldBright, align: 'left', weight: 'bold', alpha: endCapA
      });
      drawM(ctx, '$1.56\\times$', cR + 6, yEndS, {
        size: 9.4, color: C.slate, align: 'left', alpha: endCapA
      });
      drawM(ctx, '$+0.38\\times$', cR + 6, (yEndM + yEndS) * 0.5, {
        size: 8.8, color: C.emeraldBright, align: 'left', weight: 'bold', alpha: endCapA
      });
      if (bt.nav50 && bt.nav50.length === N) {
        var yEnd50 = yNav(bt.nav50[N - 1]);
        drawM(ctx, '$1.16\\times$', cR + 6, yEnd50, {
          size: 9.2, color: '#93c5fd', align: 'left', weight: 'bold', alpha: endCapA
        });
      }
    }

    // -------------------------------------------------------------------------
    // 6. Aligned Underwater Drawdown & Real IH / 510050 Put Activation Ribbon
    // -------------------------------------------------------------------------
    ctx.beginPath();
    ctx.moveTo(xAt(0), ddT);
    for (var d1 = 0; d1 <= curIdx; d1++) ctx.lineTo(xAt(d1), yDD(bt.ddSpot[d1]));
    ctx.lineTo(xAt(curIdx), ddT);
    ctx.closePath();
    ctx.fillStyle = 'rgba(239,83,80,0.22)';
    ctx.fill();

    ctx.strokeStyle = 'rgba(239,83,80,0.68)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    for (var d2 = 0; d2 <= curIdx; d2++) {
      var dx2 = xAt(d2);
      var dy2 = yDD(bt.ddSpot[d2]);
      if (d2 === 0) ctx.moveTo(dx2, dy2); else ctx.lineTo(dx2, dy2);
    }
    ctx.stroke();

    ctx.strokeStyle = C.goldBright;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    for (var d3 = 0; d3 <= curIdx; d3++) {
      var dx3 = xAt(d3);
      var dy3 = yDD(bt.ddModel[d3]);
      if (d3 === 0) ctx.moveTo(dx3, dy3); else ctx.lineTo(dx3, dy3);
    }
    ctx.stroke();

    var barStep = Math.max(1.4, cW / N);
    var posBaseY = posT + posH - 2;
    var maxBarH = posH - 5;
    for (var pi = 0; pi <= curIdx; pi++) {
      var futAbs = Math.abs(bt.xFut[pi] || 0);
      var putAbs = Math.abs(bt.xPut[pi] || 0);
      if (futAbs < 0.01 && putAbs < 0.01) continue;
      var bx = xAt(pi);
      if (futAbs >= 0.01) {
        var fh = clamp(futAbs / 0.80, 0.08, 1) * maxBarH;
        ctx.fillStyle = 'rgba(34,211,238,0.82)';
        ctx.fillRect(bx - barStep * 0.45, posBaseY - fh, Math.max(1.6, barStep * 0.9), fh);
      }
      if (putAbs >= 0.01) {
        var ph = clamp(putAbs / 0.80, 0.08, 1) * maxBarH;
        ctx.fillStyle = 'rgba(167,139,250,0.88)';
        ctx.fillRect(bx - barStep * 0.25, posBaseY - ph, Math.max(1.3, barStep * 0.55), ph);
      }
    }

    if (endCapA > 0.02) {
      drawM(ctx, '$-20.3\\%$', cR + 6, ddT + 18, { size: 8.5, color: C.goldBright, align: 'left', weight: 'bold', alpha: endCapA });
      drawM(ctx, '$-23.6\\%$', cR + 6, ddT + 36, { size: 8.3, color: C.crimsonBright, align: 'left', alpha: endCapA });
      drawM(ctx, '对冲激活', cR + 6, posT + posH * 0.5, { size: 8.2, color: C.cyanBright, align: 'left', weight: 'bold', alpha: endCapA });
    }

    // -------------------------------------------------------------------------
    // 7. Bottom KPI Strip (y = 408..448)
    // -------------------------------------------------------------------------
    if (kpiA > 0.02) {
      drawGlassBox(ctx, 18, 408, 396, 40, {
        fill: 'rgba(13,20,36,0.92)',
        stroke: 'rgba(247,183,49,0.40)',
        r: 7,
        alpha: kpiA
      });
      drawM(ctx, '8.2年全样本', 32, 420, { size: 8.8, color: C.goldBright, align: 'left', weight: 'bold', alpha: kpiA });
      drawM(ctx, '策略 $1.94\\times$ > 红利 $1.56\\times$ > 50ETF $1.16\\times$ · SR $0.614$', 32, 436, {
        size: 9.2, color: C.ivory, align: 'left', weight: 'bold', alpha: kpiA
      });
      drawM(ctx, '50ETF $+1.94\\%$ / $-41.95\\%$ · 策略 MaxDD $-20.31\\%$', 402, 420, { size: 8.2, color: '#93c5fd', align: 'right', weight: 'bold', alpha: kpiA });

      drawGlassBox(ctx, 426, 408, 396, 40, {
        fill: 'rgba(13,20,36,0.92)',
        stroke: 'rgba(52,211,153,0.44)',
        r: 7,
        alpha: kpiA
      });
      drawM(ctx, '538日严格 OOS', 440, 420, { size: 8.8, color: C.emeraldBright, align: 'left', weight: 'bold', alpha: kpiA });
      drawM(ctx, '年化 $+13.61\\%$ · SR $0.793\\to 0.887$ · $0$ 违约', 440, 436, {
        size: 9.8, color: C.ivory, align: 'left', weight: 'bold', alpha: kpiA
      });
      drawM(ctx, '守恒 $<10^{-10}$', 810, 420, { size: 8.8, color: C.cyanBright, align: 'right', weight: 'bold', alpha: kpiA });
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Main Studio Scene Registration (NO title:, height: 460, duration: 21.0)
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-pres-ch5-results-mosaic'] = function (el, data) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var bt = buildFullBacktest(data);
    var plateauCells = buildPlateauCells();
    var stress = extractStressData(data);

    function draw(ctx, w, h, tSec, p, st) {
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, w, h);

      // Sync subtitle bar strictly on 3-Beat boundaries [0, 0.34], [0.34, 0.68], [0.68, 1.00]
      if (st && typeof st.setSubtitle === 'function') {
        var subText = p < B1_END ? SUBTITLES[0].text : (p < B2_END ? SUBTITLES[1].text : SUBTITLES[2].text);
        st.setSubtitle(subText);
      }

      // Uniform 840x460 world fit
      var sc = Math.min(w / WORLD_W, h / WORLD_H);
      var ox = (w - WORLD_W * sc) * 0.5;
      var oy = (h - WORLD_H * sc) * 0.5;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(sc, sc);

      // Subtle deep-space ambient bloom
      var bgGrad = ctx.createRadialGradient(WORLD_W * 0.5, WORLD_H * 0.48, 36, WORLD_W * 0.5, WORLD_H * 0.48, 520);
      bgGrad.addColorStop(0, 'rgba(30,41,59,0.22)');
      bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      if (p < B1_END) {
        drawBeat1(ctx, p, plateauCells, stress);
      } else if (p < B2_END) {
        drawBeat2(ctx, p, tSec);
      } else {
        drawBeat3(ctx, p, bt);
      }

      ctx.restore();
    }

    return factory(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: draw
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
