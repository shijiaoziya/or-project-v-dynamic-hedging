/**
 * Scene 45 (#w-plateau-capacity) — ±20% 参数稳健高原、1 亿元双红线核验与容量滑点
 * Section 5.3.6 — 3-Act, 24.0s Gold Standard Quantitative Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): ±20% 2D Parameter Plateau Heatmap (rho x theta_enter) with
 *                           wandering probe verifying flat highland SR = 0.576–0.614.
 * Act 2 (p = 0.340..0.680): 1 亿元 Dual-Redline Capacity Audit:
 *                           Left: Margin Occupancy Histogram (peak 11.46% < 30%, mean 0.76%)
 *                           Right: Market ADV Participation (IH 0.76%, Put 2.86% < 10%, 0/1,995 violations).
 * Act 3 (p = 0.680..1.010): Capacity Scaling & Square-Root Market Impact Curve
 *                           (1亿: 0.28% -> 5亿: 0.43% -> 100亿: 1.36% 冲击陡升).
 *
 * Registers: window.SCENE_STUDIO['w-plateau-capacity']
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
    spot: '#f7b731',
    spotBright: '#fde68a',
    up: '#ef5350',
    upBright: '#fca5a5',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    fut: '#38bdf8',
    futBright: '#7dd3fc',
    put: '#c084fc',
    putBright: '#d8b4fe',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b',
    grid: 'rgba(148,163,184,0.085)',
    axis: 'rgba(148,163,184,0.44)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '在 $\\pm 20\\%$ 参数高原检验中，将鲁棒半径 $\\rho \\in [0.04, 0.06]$ 与滞回入场门槛 $\\theta_{\\text{enter}} \\in [0.12, 0.18]$ 联合扰动后，全样本夏普比率始终平稳维持在 $0.576\\text{–}0.614$ 的宽阔高原上，不存在孤立尖峰式过拟合。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '按 $1$ 亿元机构实盘口径核验双风控红线：全样本 $1{,}995$ 日保证金占用率均值仅 $0.76\\%$、危机峰值仅 $11.46\\%$（远低于 $30\\%$ 上限）；市场 ADV 参与率峰值仅 $2.86\\%$（期货 $0.76\\%$、期权 $2.86\\%$，远低于 $10\\%$ 红线），双红线全程零违约。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '进一步沿资金规模测算平方根市场冲击成本：$1$ 亿元与 $5$ 亿元规模下的综合摩擦成本分别仅为 $0.28\\%$ 与 $0.43\\%$，具备充裕的机构落地容量；直至扩展至 $100$ 亿元量级，冲击成本才显著抬升至 $1.36\\%$。'
    }
  ];

  // Empirical Parameter Plateau Surface (calibrated to champion_v3_plateau.csv)
  var RHO_KNOTS = [
    { x: 0.000, y: 0.1162 },
    { x: 0.010, y: 0.1750 },
    { x: 0.020, y: 0.2658 },
    { x: 0.030, y: 0.4550 },
    { x: 0.038, y: 0.5820 },
    { x: 0.042, y: 0.6128 },
    { x: 0.046, y: 0.6135 },
    { x: 0.050, y: 0.6137 },
    { x: 0.054, y: 0.6135 },
    { x: 0.058, y: 0.6129 },
    { x: 0.062, y: 0.5840 },
    { x: 0.070, y: 0.5020 },
    { x: 0.080, y: 0.4007 }
  ];

  var THETA_KNOTS = [
    { x: 0.00, y: 0.9426 },
    { x: 0.06, y: 0.9620 },
    { x: 0.10, y: 0.9800 },
    { x: 0.12, y: 0.9985 },
    { x: 0.15, y: 1.0000 },
    { x: 0.18, y: 0.9988 },
    { x: 0.21, y: 0.9760 },
    { x: 0.24, y: 0.9560 }
  ];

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

  function interpSmooth(knots, x) {
    if (x <= knots[0].x) return knots[0].y;
    var last = knots.length - 1;
    if (x >= knots[last].x) return knots[last].y;
    for (var i = 0; i < last; i++) {
      var a = knots[i], b = knots[i + 1];
      if (x >= a.x && x <= b.x) {
        var u = (x - a.x) / Math.max(1e-9, b.x - a.x);
        var s = u * u * (3 - 2 * u);
        return a.y + (b.y - a.y) * s;
      }
    }
    return knots[last].y;
  }

  function evalPlateauSR(rho, theta) {
    return Math.max(0.10, Math.min(0.6137, interpSmooth(RHO_KNOTS, rho) * interpSmooth(THETA_KNOTS, theta)));
  }

  function srToColor(sr) {
    var stops = [
      { v: 0.12,  r: 20,  g: 24,  b: 46  },
      { v: 0.26,  r: 112, g: 36,  b: 58  },
      { v: 0.42,  r: 170, g: 82,  b: 42  },
      { v: 0.52,  r: 16,  g: 118, b: 110 },
      { v: 0.576, r: 16,  g: 185, b: 129 },
      { v: 0.614, r: 74,  g: 222, b: 128 }
    ];
    if (sr <= stops[0].v) {
      return 'rgb(' + stops[0].r + ',' + stops[0].g + ',' + stops[0].b + ')';
    }
    for (var i = 0; i < stops.length - 1; i++) {
      var a = stops[i], b = stops[i + 1];
      if (sr <= b.v) {
        var t = (sr - a.v) / Math.max(1e-6, b.v - a.v);
        return 'rgb(' +
          Math.round(lerp(a.r, b.r, t)) + ',' +
          Math.round(lerp(a.g, b.g, t)) + ',' +
          Math.round(lerp(a.b, b.b, t)) + ')';
      }
    }
    var last = stops[stops.length - 1];
    return 'rgb(' + last.r + ',' + last.g + ',' + last.b + ')';
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11.5) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function dm(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    var o = opts || {};
    var plain = String(expr).replace(/[$\\{}]/g, '');
    drawTag(ctx, plain, x, y, o);
    return { width: plain.length * ((o.size || 11) * 0.58), height: (o.size || 11) * 1.2 };
  }

  function measureMathSafe(ctx, expr, opts) {
    if (typeof root.measureMath === 'function') {
      return root.measureMath(ctx, expr, opts || {});
    }
    var o = opts || {};
    var plain = String(expr).replace(/[$\\{}]/g, '');
    return { width: plain.length * ((o.size || 11) * 0.58), height: (o.size || 11) * 1.2 };
  }

  function drawOpaquePill(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 11.5;
    var padX = o.padX != null ? o.padX : 9;
    var padY = o.padY != null ? o.padY : 4.5;
    var align = o.align || 'center';
    var m = measureMathSafe(ctx, expr, { size: sz, weight: o.weight || 'bold' });
    var pw = m.width + padX * 2;
    var ph = Math.max(m.height, sz) + padY * 2;
    var bx = align === 'center' ? x - pw * 0.5 : (align === 'right' ? x - pw : x);
    var by = y - ph * 0.5;
    var r = Math.min(o.radius || 6, pw * 0.5, ph * 0.5);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bx + r, by);
    ctx.lineTo(bx + pw - r, by);
    ctx.quadraticCurveTo(bx + pw, by, bx + pw, by + r);
    ctx.lineTo(bx + pw, by + ph - r);
    ctx.quadraticCurveTo(bx + pw, by + ph, bx + pw - r, by + ph);
    ctx.lineTo(bx + r, by + ph);
    ctx.quadraticCurveTo(bx, by + ph, bx, by + ph - r);
    ctx.lineTo(bx, by + r);
    ctx.quadraticCurveTo(bx, by, bx + r, by);
    ctx.closePath();
    ctx.fillStyle = o.bg || C.pillBg;
    ctx.fill();
    ctx.strokeStyle = o.border || 'rgba(148,163,184,0.42)';
    ctx.lineWidth = o.lw || 1.25;
    ctx.stroke();
    ctx.restore();

    dm(ctx, expr, bx + pw * 0.5, y, {
      size: sz, color: o.color || C.ivory, weight: o.weight || 'bold', align: 'center', baseline: 'middle'
    });
    return { x: bx, y: by, w: pw, h: ph };
  }

  function buildMarginHistogram(data) {
    var bt = (data && data.backtest_replay_real) || {};
    var raw = Array.isArray(bt.margin_pct) && bt.margin_pct.length > 20 ? bt.margin_pct : null;
    if (!raw) {
      raw = [];
      for (var k = 0; k < 160; k++) {
        var m = 0;
        if (k === 41) m = 11.46;
        else if (k === 51) m = 11.26;
        else if (k >= 38 && k <= 46) m = 6.5 + 3.5 * Math.cos((k - 41) * 0.7);
        else if (k >= 6 && k <= 24) m = 4.2 + 2.8 * Math.sin(k * 0.6);
        else if (k >= 48 && k <= 62) m = 5.0 + 3.2 * Math.sin(k * 0.5);
        raw.push(Math.max(0, m));
      }
    }
    var n = raw.length;
    var B = 68;
    var bars = [];
    var peakBar = 0;
    var peakVal = -1;
    for (var b = 0; b < B; b++) {
      var i0 = Math.floor((b * n) / B);
      var i1 = Math.max(i0 + 1, Math.floor(((b + 1) * n) / B));
      var mx = 0;
      for (var j = i0; j < i1; j++) {
        if (raw[j] > mx) mx = raw[j];
      }
      if (mx > peakVal) {
        peakVal = mx;
        peakBar = b;
      }
      bars.push(mx);
    }
    return { bars: bars, peakBar: peakBar, peakVal: peakVal > 0 ? peakVal : 11.46 };
  }

  var LINEAR_COST_PCT = 0.16;
  var IMPACT_COEFF_PCT = 0.12;
  function evalSlippagePct(aumYi) {
    return LINEAR_COST_PCT + IMPACT_COEFF_PCT * Math.sqrt(Math.max(0.1, aumYi));
  }

  root.SCENE_STUDIO['w-plateau-capacity'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var hist = buildMarginHistogram(data);

    var NX = 56;
    var NY = 36;
    var hmGrid = [];
    for (var ix = 0; ix < NX; ix++) {
      var rho = ((ix + 0.5) / NX) * 0.08;
      for (var iy = 0; iy < NY; iy++) {
        var theta = ((iy + 0.5) / NY) * 0.24;
        hmGrid.push({ ix: ix, iy: iy, col: srToColor(evalPlateauSR(rho, theta)) });
      }
    }

    return root.createStudioStage(el, {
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

        var a1 = p < 0.35 ? (1 - easeInOutCubic(seg(p, 0.32, 0.35))) : 0;
        var a2 = (p >= 0.33 && p < 0.69)
          ? easeOutCubic(seg(p, 0.33, 0.37)) * (1 - easeInOutCubic(seg(p, 0.66, 0.69)))
          : 0;
        var a3 = p >= 0.67 ? easeOutCubic(seg(p, 0.67, 0.71)) : 0;

        // =====================================================================
        // ACT 1 (0.000..0.340): ±20% Parameter Plateau Heatmap
        // =====================================================================
        if (a1 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a1;

          var hmX = 104;
          var hmY = 60;
          var hmW = 508;
          var hmH = 298;
          var baseY1 = hmY + hmH;
          function mapRho(r) { return hmX + (r / 0.08) * hmW; }
          function mapTheta(th) { return baseY1 - (th / 0.24) * hmH; }

          drawTag(ctx, '① ±20% 核心参数稳健高原热力图', hmX, 32, {
            size: 13.0, color: C.emeraldBright, align: 'left', weight: '700'
          });

          // Heatmap cells
          var cellW = hmW / NX;
          var cellH = hmH / NY;
          var pBloom = easeOutCubic(seg(p, 0.00, 0.09));
          ctx.save();
          ctx.globalAlpha = a1 * lerp(0.55, 0.94, pBloom);
          for (var gi = 0; gi < hmGrid.length; gi++) {
            var cell = hmGrid[gi];
            ctx.fillStyle = cell.col;
            ctx.fillRect(hmX + cell.ix * cellW, baseY1 - (cell.iy + 1) * cellH, cellW + 0.7, cellH + 0.7);
          }
          ctx.restore();

          // Clipped contour ellipses
          ctx.save();
          ctx.beginPath(); ctx.rect(hmX, hmY, hmW, hmH); ctx.clip();
          var cYIn = mapTheta(0.150);
          var maxRy = Math.min(cYIn - hmY - 8, baseY1 - cYIn - 8);
          ctx.strokeStyle = 'rgba(248,250,252,0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(mapRho(0.050), cYIn, (mapRho(0.062) - mapRho(0.038)) * 0.56, maxRy * 0.78, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(248,250,252,0.22)';
          ctx.beginPath();
          ctx.ellipse(mapRho(0.050), cYIn, (mapRho(0.068) - mapRho(0.032)) * 0.56, maxRy, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Dashed golden ±20% box
          var bx1 = mapRho(0.04);
          var bx2 = mapRho(0.06);
          var by1 = mapTheta(0.18);
          var by2 = mapTheta(0.12);
          ctx.save();
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.0;
          setDashSafe(ctx, [6, 4]);
          ctx.strokeRect(bx1, by1, bx2 - bx1, by2 - by1);
          setDashSafe(ctx, []);
          ctx.restore();

          // Axes & ticks
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(hmX, hmY); ctx.lineTo(hmX, baseY1); ctx.lineTo(hmX + hmW, baseY1);
          ctx.stroke();

          [0.00, 0.06, 0.12, 0.18, 0.24].forEach(function (tv) {
            var ty = mapTheta(tv);
            ctx.strokeStyle = C.axis;
            ctx.beginPath(); ctx.moveTo(hmX - 4, ty); ctx.lineTo(hmX, ty); ctx.stroke();
            dm(ctx, '$' + tv.toFixed(2) + '$', hmX - 9, ty, {
              size: 10.5, color: (tv === 0.12 || tv === 0.18) ? C.spotBright : C.muted, align: 'right', baseline: 'middle'
            });
          });
          dm(ctx, '$\\theta_{\\text{enter}}$', hmX - 8, hmY - 14, { size: 11.5, color: C.slate, align: 'right', baseline: 'middle' });

          [0.00, 0.02, 0.04, 0.05, 0.06, 0.08].forEach(function (rv) {
            var rx = mapRho(rv);
            ctx.strokeStyle = C.axis;
            ctx.beginPath(); ctx.moveTo(rx, baseY1); ctx.lineTo(rx, baseY1 + 5); ctx.stroke();
            dm(ctx, '$' + rv.toFixed(2) + '$', rx, baseY1 + 17, {
              size: 10.5, color: rv === 0.05 ? C.spotBright : C.muted,
              weight: rv === 0.05 ? 'bold' : 'normal', align: 'center', baseline: 'middle'
            });
          });
          dm(ctx, '鲁棒球半径 $\\rho$', hmX + hmW * 0.5, baseY1 + 38, { size: 11.5, color: C.slate, align: 'center', baseline: 'middle' });

          // Right vertical colorbar (x = 644..660, y = 78..342)
          var cbX = 644;
          var cbY = 78;
          var cbW = 16;
          var cbH = 264;
          for (var cyi = 0; cyi < 60; cyi++) {
            var frac = cyi / 59;
            ctx.fillStyle = srToColor(lerp(0.12, 0.614, 1 - frac));
            ctx.fillRect(cbX, cbY + frac * cbH, cbW, cbH / 59 + 1);
          }
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.0;
          ctx.strokeRect(cbX, cbY, cbW, cbH);
          drawTag(ctx, '夏普 SR', cbX + cbW * 0.5, cbY - 14, { size: 10.0, color: C.slate, align: 'center', weight: '700' });
          [
            { v: 0.614, lbl: '0.614', col: C.emeraldBright },
            { v: 0.576, lbl: '0.576', col: C.spotBright },
            { v: 0.40,  lbl: '0.400', col: C.slate },
            { v: 0.15,  lbl: '0.150', col: C.muted }
          ].forEach(function (tk) {
            var yk = cbY + (1 - (tk.v - 0.12) / (0.614 - 0.12)) * cbH;
            dm(ctx, '$' + tk.lbl + '$', cbX + cbW + 8, yk, {
              size: 9.8, color: tk.col, align: 'left', baseline: 'middle', weight: tk.v >= 0.57 ? 'bold' : 'normal'
            });
          });

          // Wandering probe inside ±20% box
          var pWander = seg(p, 0.02, 0.30);
          function probeAt(u) {
            var ang = u * Math.PI * 2.1;
            var r = 0.050 + 0.0068 * Math.cos(ang);
            var th = 0.150 + 0.024 * Math.sin(ang * 1.35);
            return { rho: r, theta: th, sr: evalPlateauSR(r, th) };
          }
          for (var ti = 1; ti <= 24; ti++) {
            var uA = Math.max(0, pWander - (25 - ti) * 0.014);
            var uB = Math.max(0, pWander - (24 - ti) * 0.014);
            if (uB <= uA) continue;
            var ptA = probeAt(uA), ptB = probeAt(uB);
            ctx.strokeStyle = 'rgba(247,183,49,' + ((ti / 24) * 0.75).toFixed(3) + ')';
            ctx.lineWidth = lerp(1.0, 2.8, ti / 24);
            ctx.beginPath();
            ctx.moveTo(mapRho(ptA.rho), mapTheta(ptA.theta));
            ctx.lineTo(mapRho(ptB.rho), mapTheta(ptB.theta));
            ctx.stroke();
          }
          var curPt = probeAt(pWander);
          var px = mapRho(curPt.rho);
          var py = mapTheta(curPt.theta);
          ctx.fillStyle = 'rgba(247,183,49,0.30)';
          ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.spot;
          ctx.strokeStyle = C.bg;
          ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.arc(px, py, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

          // DRAWN LAST: Opaque pills strictly ABOVE the ±20% box!
          drawOpaquePill(ctx, '$\\pm 20\\%$ 高原区 · $\\text{SR} = 0.576\\text{–}0.614$（当前 $' + curPt.sr.toFixed(3) + '$）', mapRho(0.050), by1 - 28, {
            size: 11.0, color: C.emeraldBright, border: 'rgba(52,211,153,0.75)', padX: 10, padY: 4.5
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (0.340..0.680): 1 亿元 Dual-Redline Audit (Margin < 30% & ADV < 10%)
        // =====================================================================
        if (a2 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a2;

          // Left Panel: Margin Occupancy Histogram (x = 76..504, y = 74..350)
          var mX = 76;
          var mY = 74;
          var mW = 428;
          var mH = 276;
          var baseY2 = mY + mH;
          function mapMY(pct) { return baseY2 - (Math.min(pct, 32) / 32) * mH; }
          var yCeil30 = mapMY(30);

          drawTag(ctx, '② 1 亿元账户双红线核验 · 保证金占用率 (< 30%)', mX, 32, {
            size: 12.6, color: C.futBright, align: 'left', weight: '700'
          });

          [0, 10, 20, 30].forEach(function (mv) {
            var my = mapMY(mv);
            ctx.strokeStyle = mv === 30 ? 'rgba(239,83,80,0.22)' : C.grid;
            ctx.lineWidth = 1.0;
            ctx.beginPath(); ctx.moveTo(mX, my); ctx.lineTo(mX + mW, my); ctx.stroke();
            dm(ctx, '$' + mv + '\\%$', mX - 9, my, {
              size: mv === 30 ? 11.0 : 10.0, color: mv === 30 ? C.upBright : C.muted,
              weight: mv === 30 ? 'bold' : 'normal', align: 'right', baseline: 'middle'
            });
          });

          ctx.save();
          setDashSafe(ctx, [7, 4]);
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 1.9;
          ctx.beginPath(); ctx.moveTo(mX, yCeil30); ctx.lineTo(mX + mW, yCeil30); ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(mX, mY); ctx.lineTo(mX, baseY2); ctx.lineTo(mX + mW, baseY2); ctx.stroke();

          [
            { yr: '2018', f: 0.00 },
            { yr: '2020', f: 0.25 },
            { yr: '2022', f: 0.50 },
            { yr: '2024', f: 0.75 },
            { yr: '2026', f: 1.00 }
          ].forEach(function (it) {
            var yx = mX + it.f * mW;
            ctx.strokeStyle = C.axis;
            ctx.beginPath(); ctx.moveTo(yx, baseY2); ctx.lineTo(yx, baseY2 + 4); ctx.stroke();
            drawTag(ctx, it.yr, yx, baseY2 + 16, { size: 10.0, mono: true, color: it.yr === '2020' ? C.spotBright : C.muted });
          });

          var pHist = easeOutCubic(seg(p, 0.36, 0.54));
          var B = hist.bars.length;
          var stepX = mW / B;
          var barW2 = Math.max(2.6, stepX * 0.74);
          var peakX = mX + (hist.peakBar + 0.5) * stepX;
          var peakY = mapMY(hist.peakVal);
          var peakDone = false;

          for (var bi = 0; bi < B; bi++) {
            var bStart = (bi / B) * 0.58;
            var bGrow = easeOutCubic(seg(pHist, bStart, bStart + 0.42));
            if (bGrow <= 0.001) continue;
            var val = hist.bars[bi] * bGrow;
            var by = mapMY(val);
            var bh = Math.max(0, baseY2 - by);
            if (bh < 0.8) continue;
            var isPeak = bi === hist.peakBar;
            if (isPeak && bGrow > 0.78) peakDone = true;
            ctx.fillStyle = isPeak ? C.spot : 'rgba(56,189,248,0.82)';
            ctx.fillRect(mX + (bi + 0.5) * stepX - barW2 * 0.5, by, barW2, bh);
          }

          // Subtle horizontal divider separating Right ADV panel
          ctx.save();
          setDashSafe(ctx, [4, 4]);
          ctx.strokeStyle = 'rgba(148,163,184,0.18)';
          ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.moveTo(526, 62); ctx.lineTo(526, 372); ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();

          // Right Panel: 1 亿元 Market ADV Participation (< 10% Redline)
          var aX = 566;
          var aW = 178;
          var aY = 74;
          var aH = 276;
          var baseYA = aY + aH;
          function mapAdvY(pct) { return baseYA - (Math.min(pct, 11.2) / 11.2) * aH; }
          var yAdv10 = mapAdvY(10);

          drawTag(ctx, 'ADV 参与率 (< 10%)', aX + aW * 0.5, 56, {
            size: 11.0, color: C.spotBright, weight: '700'
          });

          [0, 5, 10].forEach(function (av) {
            var ay = mapAdvY(av);
            ctx.strokeStyle = av === 10 ? 'rgba(239,83,80,0.22)' : C.grid;
            ctx.lineWidth = 1.0;
            ctx.beginPath(); ctx.moveTo(aX, ay); ctx.lineTo(aX + aW, ay); ctx.stroke();
            dm(ctx, '$' + av + '\\%$', aX - 7, ay, {
              size: av === 10 ? 10.5 : 9.6, color: av === 10 ? C.upBright : C.muted,
              weight: av === 10 ? 'bold' : 'normal', align: 'right', baseline: 'middle'
            });
          });

          ctx.save();
          setDashSafe(ctx, [6, 4]);
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 1.9;
          ctx.beginPath(); ctx.moveTo(aX, yAdv10); ctx.lineTo(aX + aW, yAdv10); ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(aX, aY); ctx.lineTo(aX, baseYA); ctx.lineTo(aX + aW, baseYA); ctx.stroke();

          var pAdv = easeOutCubic(seg(p, 0.44, 0.58));
          var ihCX = aX + 48;
          var optCX = aX + 130;
          var aBarW = 42;
          var ihH = baseYA - mapAdvY(0.76 * pAdv);
          var optH = baseYA - mapAdvY(2.86 * pAdv);

          if (ihH > 0.5) {
            ctx.fillStyle = C.fut;
            ctx.fillRect(ihCX - aBarW * 0.5, baseYA - ihH, aBarW, ihH);
          }
          if (optH > 0.5) {
            ctx.fillStyle = C.spot;
            ctx.fillRect(optCX - aBarW * 0.5, baseYA - optH, aBarW, optH);
          }

          drawTag(ctx, 'IH 期货', ihCX, baseYA + 16, { size: 10.2, color: C.futBright, weight: '600' });
          drawTag(ctx, '50ETF 期权', optCX, baseYA + 16, { size: 10.2, color: C.spotBright, weight: '700' });

          // DRAWN LAST: All Act 2 opaque pills strictly in empty headroom!
          if (peakDone) {
            var pPk = easeOutCubic(seg(p, 0.44, 0.53));
            ctx.save();
            ctx.globalAlpha = a2 * pPk;
            setDashSafe(ctx, [4, 4]);
            ctx.strokeStyle = 'rgba(247,183,49,0.50)';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(mX, peakY); ctx.lineTo(mX + mW, peakY); ctx.stroke();
            setDashSafe(ctx, []);

            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(peakX, peakY - 5); ctx.lineTo(peakX, peakY - 40); ctx.stroke();
            ctx.fillStyle = C.spot;
            ctx.beginPath(); ctx.arc(peakX, peakY, 4.5, 0, Math.PI * 2); ctx.fill();

            drawOpaquePill(ctx, '峰值 $11.46\\%$（均值 $0.76\\%$）', Math.max(mX + 106, peakX), peakY - 56, {
              size: 11.2, color: C.spotBright, border: 'rgba(247,183,49,0.78)', padX: 9, padY: 4.5
            });
            ctx.restore();
          }

          if (pAdv > 0.72) {
            var advLblA = seg(pAdv, 0.72, 1.0);
            ctx.save();
            ctx.globalAlpha = a2 * advLblA;
            drawOpaquePill(ctx, '$0.76\\%$', ihCX, mapAdvY(0.76) - 20, {
              size: 10.2, color: C.futBright, border: 'rgba(56,189,248,0.68)', padX: 6, padY: 2.5
            });
            drawOpaquePill(ctx, '$2.86\\%$', optCX, mapAdvY(2.86) - 20, {
              size: 10.8, color: C.spotBright, border: 'rgba(247,183,49,0.78)', padX: 7, padY: 3
            });
            drawOpaquePill(ctx, '1 亿元双红线: 保证金 $11.46\\% < 30\\%$ · $\\text{ADV}\\;2.86\\% < 10\\%$ · $0 / 1{,}995$ 违约', 390, 402, {
              size: 10.8, color: C.emeraldBright, border: 'rgba(52,211,153,0.75)', padX: 11, padY: 4.5
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (0.680..1.010): Capacity Scaling & Square-Root Impact Curve
        // =====================================================================
        if (a3 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a3;

          var cX = 96;
          var cY = 66;
          var cW = 594;
          var cH = 294;
          var baseY3 = cY + cH;
          var logMin = Math.log10(0.75);
          var logMax = Math.log10(130);
          function mapQ(q) { return cX + ((Math.log10(q) - logMin) / (logMax - logMin)) * cW; }
          function mapCost(pct) { return baseY3 - (pct / 1.65) * (cH - 14); }

          drawTag(ctx, '③ 资金容量扩展与平方根市场冲击成本曲线', cX, 32, {
            size: 13.0, color: C.putBright, align: 'left', weight: '700'
          });

          var x1 = mapQ(1);
          var x5 = mapQ(5);
          var x30 = mapQ(30);
          var x100 = mapQ(100);

          // Low-impact & high-impact shading bands
          ctx.fillStyle = 'rgba(52,211,153,0.10)';
          ctx.fillRect(x1, cY + 6, x5 - x1, baseY3 - (cY + 6));
          ctx.fillStyle = 'rgba(239,83,80,0.09)';
          ctx.fillRect(x30, cY + 6, x100 - x30, baseY3 - (cY + 6));

          // Gridlines & Y ticks
          [0.0, 0.5, 1.0, 1.5].forEach(function (cv) {
            var cy = mapCost(cv);
            ctx.strokeStyle = cv === 0 ? C.axis : C.grid;
            ctx.lineWidth = cv === 0 ? 1.3 : 1.0;
            ctx.beginPath(); ctx.moveTo(cX, cy); ctx.lineTo(cX + cW, cy); ctx.stroke();
            dm(ctx, '$' + cv.toFixed(1) + '\\%$', cX - 10, cy, {
              size: 10.5, color: C.muted, align: 'right', baseline: 'middle'
            });
          });

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(cX, cY + 6); ctx.lineTo(cX, baseY3); ctx.lineTo(cX + cW, baseY3); ctx.stroke();

          [
            { q: 1,   lbl: '1 亿元',   col: C.emeraldBright },
            { q: 5,   lbl: '5 亿元',   col: C.spotBright },
            { q: 20,  lbl: '20 亿元',  col: C.slate },
            { q: 100, lbl: '100 亿元', col: C.upBright }
          ].forEach(function (tk) {
            var tx = mapQ(tk.q);
            ctx.strokeStyle = C.axis;
            ctx.beginPath(); ctx.moveTo(tx, baseY3); ctx.lineTo(tx, baseY3 + 5); ctx.stroke();
            drawTag(ctx, tk.lbl, tx, baseY3 + 18, { size: 10.6, color: tk.col, mono: true, weight: '600' });
          });

          // Rolling marble & progressive square-root curve
          var pRoll = easeInOutCubic(seg(p, 0.70, 0.89));
          var qCur = Math.pow(10, lerp(0, 2, pRoll));
          var steps = 90;
          var lim = Math.max(1, Math.round(steps * pRoll));

          var wedgeGrad = ctx.createLinearGradient(x1, 0, x100, 0);
          wedgeGrad.addColorStop(0, 'rgba(52,211,153,0.20)');
          wedgeGrad.addColorStop(0.38, 'rgba(247,183,49,0.20)');
          wedgeGrad.addColorStop(1, 'rgba(239,83,80,0.28)');
          ctx.fillStyle = wedgeGrad;
          ctx.beginPath();
          ctx.moveTo(x1, baseY3);
          for (var s1 = 0; s1 <= lim; s1++) {
            var q1 = Math.pow(10, (s1 / steps) * 2.0);
            ctx.lineTo(mapQ(q1), mapCost(evalSlippagePct(q1)));
          }
          ctx.lineTo(mapQ(Math.pow(10, (lim / steps) * 2.0)), baseY3);
          ctx.closePath();
          ctx.fill();

          var lineGrad = ctx.createLinearGradient(x1, 0, x100, 0);
          lineGrad.addColorStop(0, C.emerald);
          lineGrad.addColorStop(0.38, C.spot);
          lineGrad.addColorStop(1, C.up);
          ctx.strokeStyle = lineGrad;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          for (var s2 = 0; s2 <= lim; s2++) {
            var q2 = Math.pow(10, (s2 / steps) * 2.0);
            var sx2 = mapQ(q2), sy2 = mapCost(evalSlippagePct(q2));
            if (s2 === 0) ctx.moveTo(sx2, sy2); else ctx.lineTo(sx2, sy2);
          }
          ctx.stroke();

          var y1 = mapCost(evalSlippagePct(1));
          var y5 = mapCost(evalSlippagePct(5));
          var y100 = mapCost(evalSlippagePct(100));

          ctx.fillStyle = C.emerald;
          ctx.beginPath(); ctx.arc(x1, y1, 4.4, 0, Math.PI * 2); ctx.fill();
          if (pRoll >= 0.34) {
            ctx.fillStyle = C.spot;
            ctx.beginPath(); ctx.arc(x5, y5, 4.4, 0, Math.PI * 2); ctx.fill();
          }

          var mx = mapQ(qCur);
          var my = mapCost(evalSlippagePct(qCur));
          var mCol = qCur <= 5.5 ? C.emerald : (qCur <= 25 ? C.spot : C.up);
          ctx.fillStyle = qCur > 25 ? 'rgba(239,83,80,0.28)' : 'rgba(247,183,49,0.26)';
          ctx.beginPath(); ctx.arc(mx, my, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = mCol;
          ctx.strokeStyle = C.bg;
          ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.arc(mx, my, 5.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

          var flashP = seg(p, 0.88, 0.96);
          if (flashP > 0 && flashP < 1 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, x100, y100, 30, flashP, { color: C.up, sparks: 8 });
          }

          // DRAWN LAST: All 3 milestone opaque pills strictly clear of the curve!
          drawOpaquePill(ctx, '1 亿元 · $0.28\\%$', x1 + 20, y1 - 38, {
            size: 10.8, color: C.emeraldBright, border: 'rgba(52,211,153,0.72)', padX: 8, padY: 3.5
          });

          if (pRoll >= 0.34) {
            var a5 = easeOutCubic(seg(pRoll, 0.34, 0.44));
            ctx.save();
            ctx.globalAlpha = a3 * a5;
            drawOpaquePill(ctx, '5 亿元 · $0.43\\%$', x5, y5 - 40, {
              size: 10.8, color: C.spotBright, border: 'rgba(247,183,49,0.74)', padX: 8, padY: 3.5
            });
            ctx.restore();
          }

          if (pRoll >= 0.90) {
            var a100 = easeOutCubic(seg(pRoll, 0.90, 1.0));
            ctx.save();
            ctx.globalAlpha = a3 * a100;
            setDashSafe(ctx, [4, 3]);
            ctx.strokeStyle = 'rgba(239,83,80,0.68)';
            ctx.lineWidth = 1.25;
            ctx.beginPath(); ctx.moveTo(x100 - 8, y100); ctx.lineTo(x100 - 66, y100); ctx.stroke();
            setDashSafe(ctx, []);

            drawOpaquePill(ctx, '100 亿元 · $1.36\\%$（冲击陡升）', x100 - 70, y100, {
              align: 'right', size: 11.4, color: C.upBright, border: 'rgba(239,83,80,0.82)', padX: 10, padY: 5
            });
            ctx.restore();
          }

          drawOpaquePill(ctx, '平方根冲击律: $c(Q) = 0.16\\% + 0.12\\%\\sqrt{Q}$ · $1\\text{–}5$ 亿元低摩擦区间', 390, 404, {
            size: 10.6, color: C.text, border: 'rgba(148,163,184,0.45)', padX: 11, padY: 4
          });

          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
