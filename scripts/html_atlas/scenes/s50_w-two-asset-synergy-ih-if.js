/**
 * Scene 50 (#w-two-asset-synergy-ih-if): 跨品种期货选型与共线性实证（IH vs IF vs IH+IF）
 * Section 5.3.4 — 3-Act, 24.0s 3Blue1Brown Quantitative Documentary Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): 60 日滚动相关性对比 — 510880 vs IH (0.669) vs IF (0.594) + 三窗口一致性
 * Act 2 (p = 0.340..0.680): 27 个月累计期货贴水拖累 — IH (-0.16%/月, -4.43%) vs IF (-0.32%/月, -8.77%, 2.0x)
 * Act 3 (p = 0.680..1.010): IH/IF 共线性 (r = 0.950) -> 58.9x 换手飙升 + 严格 OOS 夏普 (0.133 vs 0.119 vs 0.083)
 *
 * Reads data.two_asset_ih_if_real with verified empirical fallbacks from
 * market_panel.parquet, champion_v3_daily.parquet, and outputs/tables/m6d_ih_vs_if_comparison.csv.
 *
 * Registers: window.SCENE_STUDIO['w-two-asset-synergy-ih-if']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    pillBg: 'rgba(8,13,24,0.96)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    orange: '#fb923c',
    orangeBright: '#fdba74',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    gold: '#f7b731',
    goldBright: '#fde68a',
    violet: '#a78bfa',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b',
    axis: 'rgba(148,163,184,0.44)',
    grid: 'rgba(148,163,184,0.08)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '在 $538$ 日严格样本外对冲工具选型中，上证 50 期货（IH）大盘金融与央企权重更贴合红利底仓，$60$ 日滚动相关性均值达 $0.669$，显著高于沪深 300 期货（IF）的 $0.594$，且在三个历史窗口一致胜出。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '在 $27$ 个严格样本外月份中，IH 期货空头月均贴水拖累仅为 $-0.16\\%/\\text{月}$（累计 $-4.43\\%$），只有 IF 期货月均 $-0.32\\%/\\text{月}$（累计 $-8.77\\%$）的一半，单用 IH 即可节省约一半贴水摩擦。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '若将高度共线（$r=0.950$）的 IH 与 IF 同时放入优化器，权重对倒会使年换手率飙升至 $58.9\\times$，将样本外夏普拉低至 $0.083$；单用 IH 期货搭配平值认沽期权取得最高夏普 $0.133$，分工最稳健。'
    }
  ];

  // ---------------------------------------------------------------------------
  // Verified Empirical Series (market_panel.parquet, strict OOS 2024-01..2026-03)
  // ---------------------------------------------------------------------------
  var OOS_IH_CORR = [
    0.325, 0.281, 0.489, 0.461, 0.536, 0.463, 0.364, 0.411, 0.463, 0.451, 0.486, 0.435,
    0.867, 0.864, 0.868, 0.883, 0.790, 0.742, 0.614, 0.530, 0.777, 0.817, 0.850, 0.909,
    0.578, 0.608, 0.447, 0.450, 0.338, 0.235, 0.281, 0.327, 0.427, 0.599, 0.547, 0.489
  ];
  var OOS_IF_CORR = [
    0.300, 0.317, 0.485, 0.420, 0.461, 0.350, 0.252, 0.277, 0.385, 0.368, 0.413, 0.357,
    0.806, 0.805, 0.804, 0.824, 0.694, 0.635, 0.518, 0.452, 0.780, 0.827, 0.853, 0.886,
    0.382, 0.539, 0.382, 0.339, 0.196, 0.052, 0.117, 0.140, 0.308, 0.527, 0.454, 0.410
  ];

  var OOS_IH_MONTHLY = [
    0.068, -0.146, -0.179, -0.332, -1.093, -0.649, -0.145, -0.121, 0.028,
    0.139, 0.169, 0.077, 0.066, 0.078, 0.030, -0.383, -1.070, -0.539,
    -0.064, 0.016, -0.011, -0.018, -0.109, -0.108, 0.100, -0.052, -0.182
  ];
  var OOS_IF_MONTHLY = [
    0.012, -0.392, -0.289, -0.332, -0.774, -0.518, -0.253, -0.154, -0.168,
    0.054, 0.110, -0.015, -0.006, -0.143, -0.214, -0.657, -1.196, -0.725,
    -0.314, -0.325, -0.296, -0.240, -0.428, -0.396, -0.057, -0.428, -0.622
  ];
  var OOS_IH_CUM = [
    0.07, -0.08, -0.26, -0.59, -1.68, -2.33, -2.48, -2.60, -2.57,
    -2.43, -2.26, -2.18, -2.12, -2.04, -2.01, -2.39, -3.46, -4.00,
    -4.07, -4.05, -4.06, -4.08, -4.19, -4.30, -4.20, -4.25, -4.43
  ];
  var OOS_IF_CUM = [
    0.01, -0.38, -0.67, -1.00, -1.78, -2.29, -2.55, -2.70, -2.87,
    -2.81, -2.70, -2.72, -2.72, -2.87, -3.08, -3.74, -4.93, -5.66,
    -5.97, -6.30, -6.60, -6.83, -7.26, -7.66, -7.72, -8.14, -8.77
  ];

  var COLLIN_PTS = [
    [-1.40, -1.49], [0.61, 0.22], [0.30, 1.12], [-0.41, -0.54], [-0.62, -1.07], [1.21, 1.57],
    [0.26, 0.04], [-0.72, -0.28], [-0.26, -0.63], [0.99, 1.15], [-0.20, -0.45], [0.51, 0.11],
    [0.15, 0.12], [0.53, 0.34], [-1.63, -1.20], [0.55, 0.79], [-0.38, -0.30], [-0.65, -0.27],
    [0.82, 1.30], [0.82, 0.73], [0.07, 0.25], [-0.23, 0.10], [0.39, 0.58], [-0.62, -0.69],
    [0.32, 0.37], [0.40, 0.96], [0.22, 0.30], [-0.71, -0.57], [-0.21, 0.06], [-1.58, -1.97],
    [-0.62, -0.89], [0.45, 0.22], [-0.78, -0.65], [0.50, 0.54], [-0.15, 0.15], [-0.87, -0.68],
    [0.10, 0.37], [-0.91, -1.16]
  ];

  // ---------------------------------------------------------------------------
  // Pure Math, Easing & Drawing Primitives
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
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
  }

  function numOr(v, fb) {
    return (typeof v === 'number' && isFinite(v)) ? v : fb;
  }

  function drawPill(ctx, x, y, w, h, stroke, radius, alpha) {
    var r = Math.min(radius || 6, w * 0.5, h * 0.5);
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= clamp01(alpha);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= clamp01(o.alpha);
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11.5) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function dm(ctx, expr, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= clamp01(o.alpha);
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, {
        size: o.size || 12,
        color: o.color || C.text,
        align: o.align || 'center',
        baseline: o.baseline || 'middle',
        weight: o.weight || 'normal'
      });
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    }
    ctx.restore();
  }

  function drawHairlineH(ctx, x1, x2, y, alpha) {
    ctx.save();
    var a = alpha == null ? 0.24 : alpha;
    var g = ctx.createLinearGradient(x1, y, x2, y);
    g.addColorStop(0, 'rgba(148,163,184,0)');
    g.addColorStop(0.12, 'rgba(148,163,184,' + a.toFixed(3) + ')');
    g.addColorStop(0.88, 'rgba(148,163,184,' + a.toFixed(3) + ')');
    g.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  function drawHairlineV(ctx, x, y1, y2, alpha) {
    ctx.save();
    var a = alpha == null ? 0.22 : alpha;
    var g = ctx.createLinearGradient(x, y1, x, y2);
    g.addColorStop(0, 'rgba(148,163,184,0)');
    g.addColorStop(0.12, 'rgba(148,163,184,' + a.toFixed(3) + ')');
    g.addColorStop(0.88, 'rgba(148,163,184,' + a.toFixed(3) + ')');
    g.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x, y1);
    ctx.lineTo(x, y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawArrowHead(ctx, x, y, ang, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size, -size * 0.44);
    ctx.lineTo(-size * 0.72, 0);
    ctx.lineTo(-size, size * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var rad = Math.max(2, r * 3.0);
    var g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, color);
    g.addColorStop(0.42, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha == null ? 0.42 : haloAlpha);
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

  function traceSeries(ctx, arr, maxIdxF, xFn, yFn, strokeStyle, lineWidth, glowColor) {
    if (maxIdxF <= 0.01) return null;
    var n = arr.length;
    var hi = Math.min(n - 1, maxIdxF);
    var lastInt = Math.floor(hi);
    var frac = hi - lastInt;

    function buildPath() {
      ctx.beginPath();
      for (var i = 0; i <= lastInt; i++) {
        var px = xFn(i);
        var py = yFn(arr[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      var endX = xFn(lastInt);
      var endY = yFn(arr[lastInt]);
      if (frac > 0.001 && lastInt < n - 1) {
        endX = lerp(xFn(lastInt), xFn(lastInt + 1), frac);
        endY = lerp(yFn(arr[lastInt]), yFn(arr[lastInt + 1]), frac);
        ctx.lineTo(endX, endY);
      }
      return { x: endX, y: endY };
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (glowColor) {
      buildPath();
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = lineWidth + 5.0;
      ctx.stroke();
    }
    var tip = buildPath();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.restore();
    return tip;
  }

  // ---------------------------------------------------------------------------
  // Real-Data Adapter (data.two_asset_ih_if_real + verified fallbacks)
  // ---------------------------------------------------------------------------
  function normalizeData(data) {
    var raw = (data && data.two_asset_ih_if_real) || {};
    var stats = raw.ih_vs_if_stats || {};
    var full = stats.full_2018_2026 || {};
    var h2 = stats.h2_2021_2026 || {};
    var oos = stats.strict_oos_2024_2026 || {};
    var reg = raw.regimes || {};

    var out = {
      corr: {
        oosIH: numOr(oos.corr_ih, 0.669),
        oosIF: numOr(oos.corr_if, 0.594),
        h2IH: numOr(h2.corr_ih, 0.565),
        h2IF: numOr(h2.corr_if, 0.538),
        fullIH: numOr(full.corr_ih, 0.704),
        fullIF: numOr(full.corr_if, 0.697)
      },
      carry: {
        oosIH: -Math.abs(numOr(oos.carry_ih_pct, 0.163)),
        oosIF: -Math.abs(numOr(oos.carry_if_pct, 0.321)),
        fullIH: -Math.abs(numOr(full.carry_ih_pct, 0.175)),
        fullIF: -Math.abs(numOr(full.carry_if_pct, 0.288))
      },
      regimes: {
        dormantPct: numOr(reg.dormant && reg.dormant.pct, 83.41),
        ihOnlyPct: numOr(reg.ih_only && reg.ih_only.pct, 3.46),
        jointPct: numOr(reg.ih_and_put && reg.ih_and_put.pct, 12.88)
      },
      strategies: [
        {
          key: 'IH + Put', label: 'IH + 平值沽', shortLabel: 'IH+平值沽',
          oosSharpe: 0.1329, oosTurnover: 46.0, oosCostDrag: 0.79, oosMaxDD: -21.60,
          color: C.cyan, bright: C.cyanBright
        },
        {
          key: 'IF + Put', label: 'IF + 平值沽', shortLabel: 'IF+平值沽',
          oosSharpe: 0.1186, oosTurnover: 52.4, oosCostDrag: 0.94, oosMaxDD: -20.97,
          color: C.orange, bright: C.orangeBright
        },
        {
          key: 'IH + IF + Put', label: 'IH + IF + 沽', shortLabel: 'IH+IF+沽',
          oosSharpe: 0.0831, oosTurnover: 58.9, oosCostDrag: 0.94, oosMaxDD: -21.45,
          color: C.crimson, bright: C.crimsonBright
        }
      ]
    };

    var m6d = raw.m6d_comparison;
    if (Array.isArray(m6d) && m6d.length >= 3) {
      for (var i = 0; i < 3; i++) {
        var row = m6d[i];
        if (!row || typeof row !== 'object') continue;
        out.strategies[i].oosSharpe = numOr(row.oos_sharpe, out.strategies[i].oosSharpe);
        out.strategies[i].oosTurnover = numOr(row.oos_turnover, out.strategies[i].oosTurnover);
        out.strategies[i].oosCostDrag = numOr(row.oos_cost_drag_pct, out.strategies[i].oosCostDrag);
        out.strategies[i].oosMaxDD = numOr(row.oos_max_dd_pct, out.strategies[i].oosMaxDD);
      }
    }

    return out;
  }

  // ---------------------------------------------------------------------------
  // Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-two-asset-synergy-ih-if'] = function (el, data) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var D = normalizeData(data);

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

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        var bgGrad = ctx.createRadialGradient(390, 220, 32, 390, 220, 480);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.22)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // =====================================================================
        // ACT 1 (p = 0.000..0.340): 60 日滚动相关性对比 (510880 vs IH vs IF)
        // =====================================================================
        var act1A = easeOutCubic(seg(p, 0.000, 0.030)) * (1 - easeInOutCubic(seg(p, 0.318, 0.340)));
        if (act1A > 0.005 && p < 0.342) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var pL = 66, pR = 524, pT = 72, pB = 364;
          var nPts = OOS_IH_CORR.length;
          function xCorr(idx) { return pL + (idx / (nPts - 1)) * (pR - pL); }
          function yCorr(val) { return pB - clamp01(val) * (pB - pT); }

          drawTag(ctx, '① 60 日滚动相关性：510880 红利底仓 vs 股指期货', 36, 32, {
            size: 13, color: C.goldBright, weight: '700'
          });

          // Horizontal grid & axes
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var gVal = 0.2; gVal <= 1.01; gVal += 0.2) {
            var gy = yCorr(gVal);
            ctx.beginPath();
            ctx.moveTo(pL, gy);
            ctx.lineTo(pR, gy);
            ctx.stroke();
          }
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(pL, pT - 8);
          ctx.lineTo(pL, pB);
          ctx.lineTo(pR + 8, pB);
          ctx.stroke();
          drawArrowHead(ctx, pL, pT - 8, -Math.PI * 0.5, 6, C.axis);

          [0.0, 0.2, 0.4, 0.6, 0.8, 1.0].forEach(function (v) {
            drawTag(ctx, v.toFixed(1), pL - 9, yCorr(v), {
              size: 10, color: C.slate, align: 'right', mono: true
            });
          });
          dm(ctx, '$\\rho_{60\\text{d}}$', pL - 10, pT - 18, {
            size: 11.2, color: C.slate, align: 'right'
          });

          var xLabels1 = [
            { idx: 0, lbl: '2024.01' },
            { idx: 12, lbl: '2024.09' },
            { idx: 24, lbl: '2025.05' },
            { idx: 35, lbl: '2026.03' }
          ];
          xLabels1.forEach(function (tk) {
            var tx = xCorr(tk.idx);
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(tx, pB);
            ctx.lineTo(tx, pB + 4);
            ctx.stroke();
            drawTag(ctx, tk.lbl, tx, pB + 16, {
              size: 10, color: C.slate, align: 'center', mono: true
            });
          });
          drawTag(ctx, '严格样本外 538 个交易日', pR, pB + 36, {
            size: 10.5, color: C.muted, align: 'right'
          });

          // 924 pulse guide line
          var pTrace1 = easeInOutCubic(seg(p, 0.025, 0.180));
          var maxIdx1 = pTrace1 * (nPts - 1);
          if (maxIdx1 >= 12) {
            var a924 = easeOutCubic(seg(maxIdx1, 12, 14.5));
            var x924 = xCorr(12);
            ctx.save();
            ctx.globalAlpha = act1A * a924 * 0.60;
            setDashSafe(ctx, [3, 4]);
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x924, pT + 14);
            ctx.lineTo(x924, pB);
            ctx.stroke();
            setDashSafe(ctx, []);
            ctx.restore();
            drawPill(ctx, x924 - 30, pT - 10, 60, 18, 'rgba(247,183,49,0.55)', 5, a924);
            drawTag(ctx, '924 脉冲', x924, pT - 1, {
              size: 9.6, color: C.goldBright, align: 'center', weight: '700', alpha: a924
            });
          }

          // Emerald shaded advantage ribbon wherever IH > IF
          if (maxIdx1 > 1) {
            var hiInt = Math.floor(maxIdx1);
            ctx.save();
            ctx.fillStyle = 'rgba(52,211,153,0.13)';
            ctx.beginPath();
            for (var ri = 0; ri <= hiInt; ri++) {
              var rx = xCorr(ri);
              var ry = yCorr(Math.max(OOS_IH_CORR[ri], OOS_IF_CORR[ri]));
              if (ri === 0) ctx.moveTo(rx, ry);
              else ctx.lineTo(rx, ry);
            }
            for (var rj = hiInt; rj >= 0; rj--) {
              ctx.lineTo(xCorr(rj), yCorr(OOS_IF_CORR[rj]));
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Trace IF (ORANGE) then IH (CYAN)
          var tipIF1 = traceSeries(ctx, OOS_IF_CORR, maxIdx1, xCorr, yCorr, C.orange, 2.0, 'rgba(251,146,60,0.18)');
          var tipIH1 = traceSeries(ctx, OOS_IH_CORR, maxIdx1, xCorr, yCorr, C.cyan, 2.6, 'rgba(34,211,238,0.22)');
          if (tipIF1) drawGlowDot(ctx, tipIF1.x, tipIF1.y, 3.2, C.orangeBright, 0.45);
          if (tipIH1) drawGlowDot(ctx, tipIH1.x, tipIH1.y, 3.8, C.cyanBright, 0.55);

          // Horizontal OOS mean reference lines (p = 0.175..0.240)
          var pMean1 = easeOutCubic(seg(p, 0.175, 0.240));
          if (pMean1 > 0.01) {
            var yMeanIH = yCorr(D.corr.oosIH);
            var yMeanIF = yCorr(D.corr.oosIF);
            var endMeanX = lerp(pL, pR, pMean1);

            ctx.save();
            ctx.globalAlpha = act1A * pMean1;
            setDashSafe(ctx, [5, 4]);
            ctx.strokeStyle = C.cyanBright;
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(pL, yMeanIH); ctx.lineTo(endMeanX, yMeanIH); ctx.stroke();

            ctx.strokeStyle = C.orangeBright;
            ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.moveTo(pL, yMeanIF); ctx.lineTo(endMeanX, yMeanIF); ctx.stroke();
            setDashSafe(ctx, []);

            if (pMean1 > 0.7) {
              var aBr = seg(pMean1, 0.7, 1.0);
              ctx.globalAlpha = act1A * aBr;
              var bx = pR + 10;
              ctx.strokeStyle = C.emeraldBright;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(bx - 3, yMeanIH); ctx.lineTo(bx + 3, yMeanIH);
              ctx.moveTo(bx, yMeanIH); ctx.lineTo(bx, yMeanIF);
              ctx.moveTo(bx - 3, yMeanIF); ctx.lineTo(bx + 3, yMeanIF);
              ctx.stroke();
            }
            ctx.restore();
          }

          // Opaque legend pill drawn AFTER curves/reference lines (clear upper-left zone)
          drawPill(ctx, 78, 78, 146, 46, 'rgba(148,163,184,0.28)', 6);
          ctx.save();
          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(88, 92); ctx.lineTo(108, 92); ctx.stroke();
          drawTag(ctx, 'IH (上证 50 期货)', 114, 92, { size: 10.6, color: C.cyanBright, weight: '700' });
          ctx.strokeStyle = C.orange;
          ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.moveTo(88, 111); ctx.lineTo(108, 111); ctx.stroke();
          drawTag(ctx, 'IF (沪深 300 期货)', 114, 111, { size: 10.6, color: C.orangeBright, weight: '600' });
          ctx.restore();

          // Vertical separator & Right Summary Rail (x = 568..748)
          drawHairlineV(ctx, 554, 56, 394, 0.24);

          var pRail1 = easeOutCubic(seg(p, 0.140, 0.230));
          if (pRail1 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1A * pRail1;

            drawTag(ctx, '严格样本外均值 (2024–2026)', 572, 74, {
              size: 10.6, color: C.slate, weight: '600'
            });

            drawTag(ctx, 'IH (上证 50)', 572, 108, { size: 11.8, color: C.cyanBright, weight: '700' });
            dm(ctx, '$' + D.corr.oosIH.toFixed(3) + '$', 748, 108, {
              size: 17.5, color: C.cyanBright, align: 'right', weight: 'bold'
            });

            drawTag(ctx, 'IF (沪深 300)', 572, 144, { size: 11.8, color: C.orangeBright, weight: '600' });
            dm(ctx, '$' + D.corr.oosIF.toFixed(3) + '$', 748, 144, {
              size: 17.5, color: C.orangeBright, align: 'right', weight: 'bold'
            });

            var corrGap = D.corr.oosIH - D.corr.oosIF;
            drawPill(ctx, 570, 168, 178, 30, 'rgba(52,211,153,0.45)', 6);
            drawTag(ctx, 'IH 领先幅度', 580, 183, { size: 11.0, color: C.emeraldBright, weight: '700' });
            dm(ctx, '$+' + corrGap.toFixed(3) + '$', 740, 183, {
              size: 14.5, color: C.emeraldBright, align: 'right', weight: 'bold'
            });
            drawTag(ctx, '大盘金融/央企权重更贴合红利', 572, 212, {
              size: 9.8, color: C.muted
            });

            drawHairlineH(ctx, 572, 748, 232, 0.22);

            var pWin = easeOutCubic(seg(p, 0.220, 0.285));
            if (pWin > 0.01) {
              ctx.globalAlpha = act1A * pRail1 * pWin;
              drawTag(ctx, '三窗口相关性一致胜出', 572, 250, {
                size: 10.6, color: C.slate, weight: '600'
              });

              var winRows = [
                { lbl: '全样本 18–26', ih: D.corr.fullIH, iff: D.corr.fullIF, hi: false },
                { lbl: '后半期 21–26', ih: D.corr.h2IH, iff: D.corr.h2IF, hi: false },
                { lbl: '严格 OOS 24–26', ih: D.corr.oosIH, iff: D.corr.oosIF, hi: true }
              ];
              for (var wi = 0; wi < winRows.length; wi++) {
                var wr = winRows[wi];
                var wy = 282 + wi * 40;
                drawTag(ctx, wr.lbl, 572, wy - 10, {
                  size: 10.0, color: wr.hi ? C.goldBright : C.slate, weight: wr.hi ? '700' : '600'
                });
                drawTag(ctx, wr.ih.toFixed(3) + ' vs ' + wr.iff.toFixed(3), 748, wy - 10, {
                  size: 10.0, color: wr.hi ? C.cyanBright : C.text, align: 'right', mono: true, weight: wr.hi ? '700' : '600'
                });

                var bWMax = 174;
                ctx.fillStyle = wr.hi ? C.cyan : 'rgba(34,211,238,0.68)';
                ctx.fillRect(572, wy + 2, bWMax * wr.ih * pWin, 5);
                ctx.fillStyle = wr.hi ? C.orange : 'rgba(251,146,60,0.58)';
                ctx.fillRect(572, wy + 10, bWMax * wr.iff * pWin, 4.5);
              }
            }
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.340..0.680): 期货月度贴水拖累 (-0.16%/月 vs -0.32%/月, 2.0×)
        // =====================================================================
        var act2A = easeOutCubic(seg(p, 0.342, 0.372)) * (1 - easeInOutCubic(seg(p, 0.658, 0.680)));
        if (act2A > 0.005 && p >= 0.340 && p < 0.682) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var cL = 66, cR = 446, cT = 72, cB = 364;
          var nM = OOS_IH_CUM.length;
          function xMon(idx) { return cL + (idx / (nM - 1)) * (cR - cL); }
          function yDrag(pct) { return cT + ((1.0 - pct) / 11.0) * (cB - cT); }
          var yZero2 = yDrag(0);

          drawTag(ctx, '② 期货空头贴水拖累：27 个月累计成本与月均对比', 36, 32, {
            size: 13, color: C.goldBright, weight: '700'
          });

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          [0, -2, -4, -6, -8, -10].forEach(function (v) {
            var gy = yDrag(v);
            ctx.beginPath();
            ctx.moveTo(cL, gy);
            ctx.lineTo(cR, gy);
            ctx.stroke();
          });

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(cL, cT - 6);
          ctx.lineTo(cL, cB + 4);
          ctx.moveTo(cL, yZero2);
          ctx.lineTo(cR + 6, yZero2);
          ctx.stroke();

          [0, -2, -4, -6, -8, -10].forEach(function (v) {
            drawTag(ctx, v + '%', cL - 9, yDrag(v), {
              size: 10, color: v === 0 ? C.ivory : C.slate, align: 'right', mono: true
            });
          });
          drawTag(ctx, '累计贴水', cL - 6, cT - 16, { size: 10.4, color: C.slate, align: 'right' });

          var mTicks = [
            { idx: 0, lbl: '2024.01' },
            { idx: 8, lbl: '2024.09' },
            { idx: 16, lbl: '2025.05' },
            { idx: 26, lbl: '2026.03' }
          ];
          mTicks.forEach(function (tk) {
            var tx = xMon(tk.idx);
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(tx, cB);
            ctx.lineTo(tx, cB + 4);
            ctx.stroke();
            drawTag(ctx, tk.lbl, tx, cB + 16, {
              size: 10, color: C.slate, align: 'center', mono: true
            });
          });
          drawTag(ctx, '27 个严格样本外月份 (2024.01–2026.03)', cR, cB + 36, {
            size: 10.2, color: C.muted, align: 'right'
          });

          var pTrace2 = easeInOutCubic(seg(p, 0.368, 0.525));
          var maxM = pTrace2 * (nM - 1);
          var hiM = Math.floor(maxM);

          // Monthly bar ticks near zero baseline
          for (var mi = 0; mi <= hiM; mi++) {
            var mx = xMon(mi);
            var hIH = Math.abs(OOS_IH_MONTHLY[mi]) * 18;
            var hIF = Math.abs(OOS_IF_MONTHLY[mi]) * 18;
            ctx.fillStyle = 'rgba(34,211,238,0.22)';
            ctx.fillRect(mx - 3, OOS_IH_MONTHLY[mi] < 0 ? yZero2 : yZero2 - hIH, 2.8, hIH);
            ctx.fillStyle = 'rgba(251,146,60,0.24)';
            ctx.fillRect(mx + 0.5, OOS_IF_MONTHLY[mi] < 0 ? yZero2 : yZero2 - hIF, 2.8, hIF);
          }

          // Crimson carry-loss gap ribbon
          if (hiM >= 1) {
            ctx.save();
            ctx.fillStyle = 'rgba(239,83,80,0.16)';
            ctx.beginPath();
            for (var ci = 0; ci <= hiM; ci++) {
              var cx = xMon(ci);
              var cy = yDrag(OOS_IH_CUM[ci]);
              if (ci === 0) ctx.moveTo(cx, cy);
              else ctx.lineTo(cx, cy);
            }
            for (var cj = hiM; cj >= 0; cj--) {
              ctx.lineTo(xMon(cj), yDrag(OOS_IF_CUM[cj]));
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          var tipIF2 = traceSeries(ctx, OOS_IF_CUM, maxM, xMon, yDrag, C.orange, 2.5, 'rgba(251,146,60,0.22)');
          var tipIH2 = traceSeries(ctx, OOS_IH_CUM, maxM, xMon, yDrag, C.cyan, 2.7, 'rgba(34,211,238,0.24)');
          if (tipIF2) drawGlowDot(ctx, tipIF2.x, tipIF2.y, 3.6, C.orangeBright, 0.5);
          if (tipIH2) drawGlowDot(ctx, tipIH2.x, tipIH2.y, 3.8, C.cyanBright, 0.55);

          // Endpoint callouts & gap pill drawn AFTER curves (x = 456..546, clear of hairline at 558)
          var pEnd2 = easeOutCubic(seg(p, 0.505, 0.555));
          if (pEnd2 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * pEnd2;
            var yEndIH = yDrag(OOS_IH_CUM[nM - 1]);
            var yEndIF = yDrag(OOS_IF_CUM[nM - 1]);

            var gx2 = 502;
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(gx2, yEndIH + 14);
            ctx.lineTo(gx2, yEndIF - 14);
            ctx.stroke();
            drawArrowHead(ctx, gx2, yEndIF - 14, Math.PI * 0.5, 5, C.crimsonBright);

            drawPill(ctx, 456, yEndIH - 11, 90, 22, 'rgba(34,211,238,0.55)', 5);
            drawTag(ctx, 'IH -4.43%', 501, yEndIH, {
              size: 10.6, color: C.cyanBright, align: 'center', weight: '700', mono: true
            });

            drawPill(ctx, 456, yEndIF - 11, 90, 22, 'rgba(251,146,60,0.55)', 5);
            drawTag(ctx, 'IF -8.77%', 501, yEndIF, {
              size: 10.6, color: C.orangeBright, align: 'center', weight: '700', mono: true
            });

            var yMidGap = (yEndIH + yEndIF) * 0.5;
            drawPill(ctx, 460, yMidGap - 10, 84, 20, 'rgba(239,83,80,0.65)', 5);
            drawTag(ctx, '多亏 4.34%', 502, yMidGap, {
              size: 9.8, color: C.crimsonBright, align: 'center', weight: '700'
            });
            ctx.restore();
          }

          // Vertical separator & Right Monthly Mean Bar Comparison (x = 566..748)
          drawHairlineV(ctx, 558, 56, 394, 0.24);

          var pBars2 = easeOutCubic(seg(p, 0.455, 0.580));
          if (pBars2 > 0.01) {
            ctx.save();
            ctx.globalAlpha = act2A * easeOutCubic(seg(p, 0.420, 0.470));

            drawTag(ctx, '月均贴水拖累 (严格 OOS)', 658, 74, {
              size: 11.2, color: C.slate, align: 'center', weight: '600'
            });

            var zY = 114;
            var pxPerPct2 = 570;
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(584, zY);
            ctx.lineTo(744, zY);
            ctx.stroke();
            drawTag(ctx, '0%', 578, zY, { size: 9.8, color: C.muted, align: 'right', mono: true });

            var ihDragAbs = Math.abs(D.carry.oosIH);
            var ifDragAbs = Math.abs(D.carry.oosIF);
            var hBarIH = ihDragAbs * pxPerPct2 * pBars2;
            var hBarIF = ifDragAbs * pxPerPct2 * pBars2;
            var bw2 = 46;
            var xBarIH = 618;
            var xBarIF = 702;

            var gIH = ctx.createLinearGradient(0, zY, 0, zY + Math.max(4, hBarIH));
            gIH.addColorStop(0, 'rgba(34,211,238,0.88)');
            gIH.addColorStop(1, 'rgba(34,211,238,0.28)');
            ctx.fillStyle = gIH;
            ctx.fillRect(xBarIH - bw2 * 0.5, zY, bw2, hBarIH);
            ctx.strokeStyle = C.cyanBright;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(xBarIH - bw2 * 0.5, zY, bw2, hBarIH);

            var gIF = ctx.createLinearGradient(0, zY, 0, zY + Math.max(4, hBarIF));
            gIF.addColorStop(0, 'rgba(251,146,60,0.85)');
            gIF.addColorStop(1, 'rgba(239,83,80,0.78)');
            ctx.fillStyle = gIF;
            ctx.fillRect(xBarIF - bw2 * 0.5, zY, bw2, hBarIF);
            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(xBarIF - bw2 * 0.5, zY, bw2, hBarIF);

            drawTag(ctx, 'IH', xBarIH, zY - 14, { size: 12.5, color: C.cyanBright, align: 'center', weight: '800', mono: true });
            drawTag(ctx, 'IF', xBarIF, zY - 14, { size: 12.5, color: C.orangeBright, align: 'center', weight: '800', mono: true });

            if (pBars2 > 0.45) {
              var aNum2 = seg(pBars2, 0.45, 0.90);
              ctx.save();
              ctx.globalAlpha = act2A * aNum2;
              dm(ctx, '$-' + ihDragAbs.toFixed(2) + '\\%/\\text{月}$', xBarIH, zY + hBarIH + 18, {
                size: 11.4, color: C.cyanBright, align: 'center', weight: 'bold'
              });
              dm(ctx, '$-' + ifDragAbs.toFixed(2) + '\\%/\\text{月}$', xBarIF, zY + hBarIF + 18, {
                size: 11.4, color: C.crimsonBright, align: 'center', weight: 'bold'
              });
              ctx.restore();
            }

            var pRatio = easeOutCubic(seg(p, 0.560, 0.625));
            if (pRatio > 0.01) {
              var yBotIH = zY + ihDragAbs * pxPerPct2;
              ctx.save();
              ctx.globalAlpha = act2A * pRatio;
              setDashSafe(ctx, [3, 3]);
              ctx.strokeStyle = 'rgba(103,232,249,0.55)';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(xBarIH + bw2 * 0.5, yBotIH);
              ctx.lineTo(xBarIF - bw2 * 0.5, yBotIH);
              ctx.stroke();
              setDashSafe(ctx, []);

              drawPill(ctx, xBarIH - 42, yBotIH + 42, 84, 26, 'rgba(239,83,80,0.65)', 6);
              dm(ctx, '$2.0\\times$ 拖累', xBarIH, yBotIH + 55, {
                size: 12.6, color: C.crimsonBright, align: 'center', weight: 'bold'
              });

              drawHairlineH(ctx, 574, 748, 340, 0.22);
              drawTag(ctx, '全样本月均：IH -0.18% vs IF -0.29%', 660, 360, {
                size: 10.0, color: C.slate, align: 'center'
              });
              drawPill(ctx, 572, 376, 176, 28, 'rgba(52,211,153,0.45)', 6);
              drawTag(ctx, '单用 IH 节省约一半贴水摩擦', 660, 390, {
                size: 10.8, color: C.emeraldBright, align: 'center', weight: '700'
              });
              ctx.restore();
            }

            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.680..1.010): 共线性换手飙升 (58.9×) + 单期基准 OOS 实证
        // =====================================================================
        var act3A = easeOutCubic(seg(p, 0.682, 0.715));
        if (act3A > 0.005 && p >= 0.680) {
          ctx.save();
          ctx.globalAlpha = act3A;

          drawTag(ctx, '③ 双期货共线性对倒（58.9× 换手）与严格样本外实证定案', 36, 32, {
            size: 13, color: C.goldBright, weight: '700'
          });

          // Left Top: IH vs IF Collinearity Scatter
          var sCx = 136, sCy = 148, sHalf = 54;
          var sMaxRet = 2.2;
          function sxRet(r) { return sCx + (clamp(r, -sMaxRet, sMaxRet) / sMaxRet) * sHalf; }
          function syRet(r) { return sCy - (clamp(r, -sMaxRet, sMaxRet) / sMaxRet) * sHalf; }

          drawTag(ctx, 'IH vs IF 日收益散点 (OOS)', 44, 60, {
            size: 10.8, color: C.slate, weight: '600'
          });

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(sCx - sHalf, sCy); ctx.lineTo(sCx + sHalf, sCy);
          ctx.moveTo(sCx, sCy - sHalf); ctx.lineTo(sCx, sCy + sHalf);
          ctx.stroke();

          setDashSafe(ctx, [4, 3]);
          ctx.strokeStyle = 'rgba(239,83,80,0.58)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(sxRet(-2.0), syRet(-2.0));
          ctx.lineTo(sxRet(2.0), syRet(2.0));
          ctx.stroke();
          setDashSafe(ctx, []);

          drawTag(ctx, 'IH', sCx + sHalf + 6, sCy, { size: 9.8, color: C.cyanBright, mono: true, weight: '700' });
          drawTag(ctx, 'IF', sCx, sCy - sHalf - 11, { size: 9.8, color: C.orangeBright, align: 'center', mono: true, weight: '700' });

          var pScat = easeOutCubic(seg(p, 0.695, 0.770));
          var nShow = Math.round(COLLIN_PTS.length * pScat);
          for (var si3 = 0; si3 < nShow; si3++) {
            var pt3 = COLLIN_PTS[si3];
            ctx.fillStyle = 'rgba(252,165,165,0.82)';
            ctx.beginPath();
            ctx.arc(sxRet(pt3[0]), syRet(pt3[1]), 2.5, 0, Math.PI * 2);
            ctx.fill();
          }

          var pColTxt = easeOutCubic(seg(p, 0.720, 0.775));
          if (pColTxt > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * pColTxt;
            drawTag(ctx, 'IH 与 IF 日相关系数', 226, 86, { size: 10.5, color: C.slate });
            dm(ctx, '$r = 0.950$', 226, 114, {
              size: 18.5, color: C.crimsonBright, align: 'left', weight: 'bold'
            });
            drawTag(ctx, '高度共线 → 权重互相替代', 226, 144, {
              size: 10.6, color: C.crimsonBright, weight: '700'
            });
            drawTag(ctx, '双期货均仓拆裂对倒：', 226, 168, { size: 10.0, color: C.muted });
            drawTag(ctx, 'IH -26.2%  |  IF -16.3%', 226, 188, {
              size: 10.4, color: C.text, mono: true, weight: '600'
            });
            ctx.restore();
          }

          drawHairlineH(ctx, 42, 372, 218, 0.24);

          // Left Bottom: Annual Turnover Surge
          var pTurn = easeOutCubic(seg(p, 0.745, 0.840));
          if (pTurn > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * easeOutCubic(seg(p, 0.725, 0.760));
            drawTag(ctx, '严格样本外年换手率（单期基准）', 42, 238, {
              size: 11, color: C.slate, weight: '600'
            });

            var barX0 = 128;
            var barMaxW = 160;
            var maxTurn = 64.0;
            for (var ti = 0; ti < 3; ti++) {
              var stItem = D.strategies[ti];
              var ty = 272 + ti * 36;
              var delayT = ti * 0.14;
              var uT = easeOutCubic(clamp01((pTurn - delayT) / (1 - delayT)));
              var bwT = (stItem.oosTurnover / maxTurn) * barMaxW * uT;

              drawTag(ctx, stItem.shortLabel, barX0 - 10, ty, {
                size: 10.8, color: stItem.bright, align: 'right', weight: ti === 2 ? '800' : '600'
              });

              var gTurn = ctx.createLinearGradient(barX0, 0, barX0 + Math.max(4, bwT), 0);
              if (ti === 0) {
                gTurn.addColorStop(0, 'rgba(34,211,238,0.45)');
                gTurn.addColorStop(1, 'rgba(34,211,238,0.92)');
              } else if (ti === 1) {
                gTurn.addColorStop(0, 'rgba(251,146,60,0.40)');
                gTurn.addColorStop(1, 'rgba(251,146,60,0.88)');
              } else {
                gTurn.addColorStop(0, 'rgba(239,83,80,0.50)');
                gTurn.addColorStop(1, 'rgba(239,83,80,0.96)');
              }
              ctx.fillStyle = gTurn;
              ctx.fillRect(barX0, ty - 9, bwT, 18);

              if (ti === 2 && uT > 0.7) {
                ctx.strokeStyle = C.crimsonBright;
                ctx.lineWidth = 1.5;
                ctx.strokeRect(barX0, ty - 9, bwT, 18);
              }

              if (uT > 0.35) {
                var valTurn = (stItem.oosTurnover * uT).toFixed(1) + '×';
                drawTag(ctx, valTurn, barX0 + bwT + 8, ty, {
                  size: ti === 2 ? 12.2 : 10.8,
                  color: ti === 2 ? C.crimsonBright : stItem.bright,
                  weight: ti === 2 ? '800' : '700',
                  mono: true
                });
              }
            }

            var pSurge = easeOutCubic(seg(p, 0.820, 0.870));
            if (pSurge > 0.01) {
              ctx.save();
              ctx.globalAlpha = act3A * pSurge;
              drawTag(ctx, '比单用 IH 暴增 +28%', 366, 372, {
                size: 10.2, color: C.crimsonBright, align: 'right', weight: '700'
              });
              ctx.restore();
            }
            ctx.restore();
          }

          drawHairlineV(ctx, 386, 56, 382, 0.24);

          // Right Column: OOS Sharpe Bars + Aligned Metrics
          drawTag(ctx, '单期名义 CVaR 基准（严格样本外 538 日）', 408, 60, {
            size: 11, color: C.slate, weight: '600'
          });

          var rL = 446, rR = 744, rT = 96, rB = 246;
          var colXs = [500, 594, 688];
          var barW3 = 50;
          function ySR(sr) { return rB - (clamp(sr, 0, 0.16) / 0.16) * (rB - rT); }

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          [0.05, 0.10, 0.15].forEach(function (sv) {
            var gy = ySR(sv);
            ctx.beginPath(); ctx.moveTo(rL, gy); ctx.lineTo(rR, gy); ctx.stroke();
          });
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(rL, rT - 6);
          ctx.lineTo(rL, rB);
          ctx.lineTo(rR + 4, rB);
          ctx.stroke();

          [0.00, 0.05, 0.10, 0.15].forEach(function (sv) {
            drawTag(ctx, sv.toFixed(2), rL - 8, ySR(sv), {
              size: 9.8, color: C.slate, align: 'right', mono: true
            });
          });
          drawTag(ctx, 'OOS 夏普', rL - 4, rT - 15, { size: 10, color: C.slate, align: 'right' });

          var pSR = [
            easeOutCubic(seg(p, 0.760, 0.820)),
            easeOutCubic(seg(p, 0.800, 0.860)),
            easeOutCubic(seg(p, 0.840, 0.900))
          ];

          for (var bi = 0; bi < 3; bi++) {
            var sObj = D.strategies[bi];
            var uSR = pSR[bi];
            var cx3 = colXs[bi];
            var curSR = sObj.oosSharpe * uSR;
            var topY = ySR(curSR);
            var bh3 = Math.max(0, rB - topY);

            if (bh3 > 1) {
              var gSR = ctx.createLinearGradient(0, topY, 0, rB);
              if (bi === 0) {
                gSR.addColorStop(0, 'rgba(34,211,238,0.94)');
                gSR.addColorStop(1, 'rgba(52,211,153,0.34)');
              } else if (bi === 1) {
                gSR.addColorStop(0, 'rgba(251,146,60,0.88)');
                gSR.addColorStop(1, 'rgba(251,146,60,0.22)');
              } else {
                gSR.addColorStop(0, 'rgba(239,83,80,0.88)');
                gSR.addColorStop(1, 'rgba(239,83,80,0.22)');
              }
              ctx.fillStyle = gSR;
              ctx.fillRect(cx3 - barW3 * 0.5, topY, barW3, bh3);

              ctx.strokeStyle = bi === 0 ? C.emeraldBright : sObj.bright;
              ctx.lineWidth = bi === 0 ? 2.4 : 1.8;
              ctx.beginPath();
              ctx.moveTo(cx3 - barW3 * 0.5, topY);
              ctx.lineTo(cx3 + barW3 * 0.5, topY);
              ctx.stroke();
            }

            drawTag(ctx, sObj.shortLabel, cx3, rB + 16, {
              size: 10.6, color: sObj.bright, align: 'center', weight: bi === 0 ? '800' : '600'
            });
          }

          // Dashed reference line & degradation arrow BEFORE value pills
          var pDrop = easeOutCubic(seg(p, 0.885, 0.935));
          if (pDrop > 0.01) {
            var yWin = ySR(D.strategies[0].oosSharpe);
            var yLose = ySR(D.strategies[2].oosSharpe);
            ctx.save();
            ctx.globalAlpha = act3A * pDrop;
            setDashSafe(ctx, [4, 3]);
            ctx.strokeStyle = 'rgba(103,232,249,0.52)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(colXs[0] + barW3 * 0.5 + 4, yWin);
            ctx.lineTo(colXs[2] + 4, yWin);
            ctx.stroke();
            setDashSafe(ctx, []);

            ctx.strokeStyle = C.crimsonBright;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(colXs[2], yWin + 2);
            ctx.lineTo(colXs[2], yLose - 28);
            ctx.stroke();
            drawArrowHead(ctx, colXs[2], yLose - 28, Math.PI * 0.5, 5.5, C.crimsonBright);
            ctx.restore();
          }

          // Draw value pills AFTER bars & dashed lines so nothing crosses them
          for (var bi2 = 0; bi2 < 3; bi2++) {
            var sObj2 = D.strategies[bi2];
            var uSR2 = pSR[bi2];
            if (uSR2 <= 0.4) continue;
            var lblAlpha = seg(uSR2, 0.4, 0.9);
            var cx3b = colXs[bi2];
            var topY2 = ySR(sObj2.oosSharpe * uSR2);
            if (bi2 === 1) {
              drawPill(ctx, cx3b - 24, topY2 + 12, 48, 20, 'rgba(251,146,60,0.55)', 5, lblAlpha);
              dm(ctx, '$' + sObj2.oosSharpe.toFixed(3) + '$', cx3b, topY2 + 22, {
                size: 11.4, color: C.orangeBright, align: 'center', weight: 'bold', alpha: lblAlpha
              });
            } else {
              drawPill(ctx, cx3b - 25, topY2 - 25, 50, 20, bi2 === 0 ? 'rgba(34,211,238,0.60)' : 'rgba(239,83,80,0.60)', 5, lblAlpha);
              dm(ctx, '$' + sObj2.oosSharpe.toFixed(3) + '$', cx3b, topY2 - 15, {
                size: 11.8, color: bi2 === 0 ? C.cyanBright : sObj2.bright, align: 'center', weight: 'bold', alpha: lblAlpha
              });
            }
          }

          if (pDrop > 0.01) {
            var yWin2 = ySR(D.strategies[0].oosSharpe);
            var dropPct = ((D.strategies[2].oosSharpe / D.strategies[0].oosSharpe - 1) * 100).toFixed(1);
            drawPill(ctx, colXs[2] - 44, yWin2 - 26, 88, 20, 'rgba(239,83,80,0.70)', 5, pDrop);
            drawTag(ctx, '夏普 ' + dropPct + '%', colXs[2], yWin2 - 16, {
              size: 10.4, color: C.crimsonBright, align: 'center', weight: '800', mono: true, alpha: pDrop
            });
          }

          // Aligned OOS MaxDD & Cost Drag Rows
          var pTbl = easeOutCubic(seg(p, 0.855, 0.920));
          if (pTbl > 0.01) {
            ctx.save();
            ctx.globalAlpha = act3A * pTbl;
            drawHairlineH(ctx, 408, 748, 280, 0.22);

            drawTag(ctx, 'OOS 回撤', 408, 302, { size: 10.4, color: C.slate, weight: '600' });
            drawTag(ctx, '年化成本', 408, 330, { size: 10.4, color: C.slate, weight: '600' });
            drawTag(ctx, '执行结论', 408, 358, { size: 10.4, color: C.slate, weight: '600' });

            var verdicts = ['最优胜出', '贴水高 2×', '共线退化'];
            for (var vi = 0; vi < 3; vi++) {
              var sv = D.strategies[vi];
              var vx = colXs[vi];
              drawTag(ctx, sv.oosMaxDD.toFixed(2) + '%', vx, 302, {
                size: 10.8, color: C.text, align: 'center', mono: true, weight: '600'
              });
              drawTag(ctx, sv.oosCostDrag.toFixed(2) + '%', vx, 330, {
                size: 10.8, color: vi === 0 ? C.emeraldBright : C.orangeBright, align: 'center', mono: true, weight: vi === 0 ? '700' : '600'
              });
              drawTag(ctx, verdicts[vi], vx, 358, {
                size: 10.4, color: vi === 0 ? C.emeraldBright : (vi === 1 ? C.orangeBright : C.crimsonBright),
                align: 'center', weight: '700'
              });
            }
            ctx.restore();
          }

          // Bottom Full-Width Synthesis Pill (strictly inside y <= 418)
          var pEnd3 = easeOutCubic(seg(p, 0.910, 0.965));
          if (pEnd3 > 0.01) {
            var dStr = D.regimes.dormantPct.toFixed(1) + '%';
            var iStr = D.regimes.ihOnlyPct.toFixed(1) + '%';
            var jStr = D.regimes.jointPct.toFixed(1) + '%';
            drawPill(ctx, 42, 386, 696, 28, 'rgba(52,211,153,0.50)', 7, pEnd3);
            drawTag(
              ctx,
              '最终定案：单工具 IH 期货 + 平值认沽分工最优（全样本休眠 ' + dStr + ' · 仅 IH ' + iStr + ' · 联合保护 ' + jStr + '）',
              390,
              400,
              { size: 11.2, color: C.emeraldBright, align: 'center', weight: '700', alpha: pEnd3 }
            );
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
