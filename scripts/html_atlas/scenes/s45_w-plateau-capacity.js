/**
 * Scene 45 (#w-plateau-capacity): 参数高原、保证金安全垫与资金容量滑点
 * Single-Focal-Point 3-Act Documentary Architecture (zoom = 1.0):
 *   Act 1 (0.00..0.34): Full-screen 2D Parameter Plateau Heatmap with wandering probe (SR 0.613 <-> 0.614)
 *   Act 2 (0.34..0.68): Full-screen Margin Occupancy Histogram peaking at 11.46% far below red 30% ceiling
 *   Act 3 (0.68..1.00): Full-screen Capacity & Square-Root Slippage Curve with rolling marble (0.28% -> 0.43% -> 1.36% 冲击陡升)
 *
 * Registers: window.SCENE_STUDIO['w-plateau-capacity'] via window.createStudioStage
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    emerald: '#34d399',
    fut: '#38bdf8',
    put: '#c084fc',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    title: '#94a3b8',
    muted: '#64748b',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.44)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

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

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 12) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function dm(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    var o = opts || {};
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    return { width: 48, height: (o.size || 12) * 1.2 };
  }

  function measureMathSafe(ctx, expr, opts) {
    if (typeof root.measureMath === 'function') {
      return root.measureMath(ctx, expr, opts || {});
    }
    var o = opts || {};
    var sz = o.size || 12;
    var plain = String(expr).replace(/[$\\{}]/g, '');
    return { width: plain.length * sz * 0.58, height: sz * 1.2 };
  }

  function drawPill(ctx, expr, x, y, opts) {
    var o = opts || {};
    var padX = o.padX != null ? o.padX : 8;
    var padY = o.padY != null ? o.padY : 4;
    var m = measureMathSafe(ctx, expr, o);
    var pw = m.width + padX * 2;
    var ph = Math.max(m.height, o.size || 12) + padY * 2;
    var align = o.align || 'center';
    var bx = align === 'left' ? x - padX : (align === 'right' ? x - pw + padX : x - pw * 0.5);
    var by = y - ph * 0.5;

    ctx.save();
    ctx.fillStyle = o.bg || 'rgba(11,15,25,0.92)';
    ctx.strokeStyle = o.border || 'rgba(148,163,184,0.34)';
    ctx.lineWidth = o.borderWidth || 1.2;
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(bx, by, pw, ph, 6);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(bx, by, pw, ph);
      ctx.strokeRect(bx, by, pw, ph);
    }
    ctx.restore();

    dm(ctx, expr, x, y, {
      size: o.size || 12,
      color: o.color || C.ivory,
      weight: o.weight || 'bold',
      align: align,
      baseline: 'middle',
      mathMode: o.mathMode
    });
  }

  // ---------------------------------------------------------------------------
  // 1. Empirical Parameter Plateau Surface (calibrated to champion_v3_plateau.csv)
  // ---------------------------------------------------------------------------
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
      { v: 0.12,  r: 22,  g: 24,  b: 48  },
      { v: 0.26,  r: 118, g: 36,  b: 58  },
      { v: 0.42,  r: 175, g: 82,  b: 42  },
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

  // ---------------------------------------------------------------------------
  // 2. Real Margin Occupancy Histogram from backtest_replay_real
  // ---------------------------------------------------------------------------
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
    var B = 76;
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

    return {
      bars: bars,
      peakBar: peakBar,
      peakVal: peakVal > 0 ? peakVal : 11.46
    };
  }

  // ---------------------------------------------------------------------------
  // 3. Capacity & Square-Root Market Impact Curve (1亿 -> 5亿 -> 100亿)
  //    Q = 1亿 -> 0.28%, Q = 5亿 -> 0.43%, Q = 100亿 -> 1.36%
  // ---------------------------------------------------------------------------
  var LINEAR_COST_PCT = 0.16;
  var IMPACT_COEFF_PCT = 0.12;

  function evalSlippagePct(aumYi) {
    return LINEAR_COST_PCT + IMPACT_COEFF_PCT * Math.sqrt(Math.max(0.1, aumYi));
  }

  // ===========================================================================
  // Main Studio Scene Registration
  // ===========================================================================
  root.SCENE_STUDIO['w-plateau-capacity'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var hist = buildMarginHistogram(data);

    // Precompute smooth 56x38 heatmap grid once
    var NX = 56, NY = 38;
    var hmGrid = [];
    for (var ix = 0; ix < NX; ix++) {
      var rho = ((ix + 0.5) / NX) * 0.08;
      for (var iy = 0; iy < NY; iy++) {
        var theta = ((iy + 0.5) / NY) * 0.24;
        hmGrid.push({ ix: ix, iy: iy, col: srToColor(evalPlateauSR(rho, theta)) });
      }
    }

    var WORLD_W = 720;
    var WORLD_H = 440;
    var keyframes = [
      { p: 0.00, cx: 360, cy: 220, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 220, zoom: 1.0 }
    ];

    var SUBTITLES = [
      {
        p0: 0.00, p1: 0.34,
        text: '策略的表现是不是依赖偶然的尖峰参数？把核心双参数 $\\rho \\times \\theta_{\\text{enter}}$ 铺成热力图，夏普稳居 $0.613\\text{–}0.614$；对全部 $8$ 个核心参数联合做 $\\pm 20\\%$ 扰动，依然稳落在 $0.576\\text{–}0.614$ 的平坦高原。'
      },
      {
        p0: 0.34, p1: 0.68,
        text: '落到 1 亿元实盘账户的资金与流动性安全垫：八年全样本保证金峰值仅 $11.46\\%$（远低于 $30\\%$ 红线），市场日均成交量 ADV 参与率峰值也只有 $2.86\\%$（远低于 $10\\%$ 上限），全程零违约。'
      },
      {
        p0: 0.68, p1: 1.01,
        text: '最后测资金规模上限：在 $1$ 到 $5$ 亿元区间滑点仅从 $0.28\\%$ 缓升到 $0.43\\%$，说明亿元级部署游刃有余；但若硬塞进百亿资金，市场冲击会沿 $\\sqrt{Q}$ 曲线陡升至 $1.36\\%$。'
      }
    ];

    return root.createStudioStage(el, {
      title: '参数高原、保证金安全垫与容量滑点',
      height: WORLD_H,
      duration: 12.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && st.setSubtitle) {
          var subText = SUBTITLES[SUBTITLES.length - 1].text;
          for (var si = 0; si < SUBTITLES.length; si++) {
            if (p >= SUBTITLES[si].p0 && p < SUBTITLES[si].p1) {
              subText = SUBTITLES[si].text;
              break;
            }
          }
          st.setSubtitle(subText);
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, keyframes, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // Act visibility envelopes (clean single-focal-point full-screen transitions)
        var a1 = p < 0.34 ? (1 - easeInOutCubic(seg(p, 0.30, 0.34))) : 0;
        var a2 = (p >= 0.32 && p < 0.68)
          ? easeOutCubic(seg(p, 0.32, 0.37)) * (1 - easeInOutCubic(seg(p, 0.64, 0.68)))
          : 0;
        var a3 = p >= 0.66 ? easeOutCubic(seg(p, 0.66, 0.71)) : 0;

        // =====================================================================
        // ACT 1 (0.00..0.34): Full-Screen 2D Parameter Plateau Heatmap
        // =====================================================================
        if (a1 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a1;

          var hmX = 112, hmY = 52, hmW = 496, hmH = 316;
          var baseY1 = hmY + hmH;
          function mapRho(r) { return hmX + (r / 0.08) * hmW; }
          function mapTheta(th) { return baseY1 - (th / 0.24) * hmH; }

          drawTag(ctx, '稳健高原', hmX, 24, { size: 14, color: C.emerald, align: 'left', weight: '700' });

          // Smooth full-screen heatmap
          var pBloom = easeOutCubic(seg(p, 0.00, 0.10));
          var cellW = hmW / NX;
          var cellH = hmH / NY;
          ctx.save();
          ctx.globalAlpha = a1 * lerp(0.55, 0.95, pBloom);
          for (var gi = 0; gi < hmGrid.length; gi++) {
            var cell = hmGrid[gi];
            ctx.fillStyle = cell.col;
            ctx.fillRect(hmX + cell.ix * cellW, baseY1 - (cell.iy + 1) * cellH, cellW + 0.7, cellH + 0.7);
          }
          ctx.restore();

          // Subtle topographic contour rings strictly clipped & fully closed inside the heatmap plot rect
          ctx.save();
          ctx.beginPath();
          ctx.rect(hmX, hmY, hmW, hmH);
          ctx.clip();
          var cYInner = mapTheta(0.150);
          var maxRy = Math.min(cYInner - hmY - 8, baseY1 - cYInner - 8);
          ctx.strokeStyle = 'rgba(248,250,252,0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(mapRho(0.050), cYInner, (mapRho(0.062) - mapRho(0.038)) * 0.56, maxRy * 0.80, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(248,250,252,0.22)';
          ctx.beginPath();
          ctx.ellipse(mapRho(0.050), cYInner, (mapRho(0.068) - mapRho(0.032)) * 0.56, maxRy, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Dashed golden ±20% box
          ctx.save();
          var bx1 = mapRho(0.04), bx2 = mapRho(0.06);
          var by1 = mapTheta(0.18), by2 = mapTheta(0.12);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.0;
          ctx.setLineDash([6, 4]);
          ctx.strokeRect(bx1, by1, bx2 - bx1, by2 - by1);
          ctx.setLineDash([]);
          dm(ctx, '$\\pm 20\\%$', bx2 + 8, by1 + 6, { size: 11, color: C.spot, weight: 'bold', align: 'left', baseline: 'middle' });
          ctx.restore();

          // Open coordinate axes & ticks (visible from t=0)
          ctx.save();
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(hmX, hmY); ctx.lineTo(hmX, baseY1); ctx.lineTo(hmX + hmW, baseY1);
          ctx.stroke();

          [0.00, 0.06, 0.12, 0.18, 0.24].forEach(function (tv) {
            var ty = mapTheta(tv);
            ctx.strokeStyle = C.axis;
            ctx.beginPath(); ctx.moveTo(hmX - 4, ty); ctx.lineTo(hmX, ty); ctx.stroke();
            dm(ctx, tv.toFixed(2), hmX - 9, ty, {
              size: 10.5, color: (tv === 0.12 || tv === 0.18) ? C.spot : C.muted, align: 'right', baseline: 'middle', mathMode: true
            });
          });
          dm(ctx, '$\\theta_{\\text{enter}}$', hmX - 8, hmY - 14, { size: 12, color: C.title, align: 'right', baseline: 'middle' });

          [0.00, 0.02, 0.04, 0.05, 0.06, 0.08].forEach(function (rv) {
            var rx = mapRho(rv);
            ctx.strokeStyle = C.axis;
            ctx.beginPath(); ctx.moveTo(rx, baseY1); ctx.lineTo(rx, baseY1 + 4); ctx.stroke();
            dm(ctx, rv.toFixed(2), rx, baseY1 + 17, {
              size: 10.5,
              color: rv === 0.05 ? C.spot : C.muted,
              weight: rv === 0.05 ? 'bold' : 'normal',
              align: 'center',
              baseline: 'middle',
              mathMode: true
            });
          });
          dm(ctx, '$\\rho$', hmX + hmW * 0.5, baseY1 + 38, { size: 13, color: C.title, align: 'center', baseline: 'middle' });
          ctx.restore();

          // Wandering dot roaming smoothly across the ±20% box (proving flat highland 0.613 <-> 0.614)
          var pWander = seg(p, 0.02, 0.30);
          function probeAt(u) {
            var ang = u * Math.PI * 2.25;
            var r = 0.050 + 0.0062 * Math.cos(ang);
            var th = 0.150 + 0.024 * Math.sin(ang * 1.35);
            return { rho: r, theta: th, sr: evalPlateauSR(r, th) };
          }

          // Glowing comet trail inside ±20% box
          ctx.save();
          var trailN = 28;
          for (var ti = 1; ti <= trailN; ti++) {
            var uA = Math.max(0, pWander - (trailN - ti + 1) * 0.016);
            var uB = Math.max(0, pWander - (trailN - ti) * 0.016);
            if (uB <= uA) continue;
            var ptA = probeAt(uA), ptB = probeAt(uB);
            ctx.strokeStyle = 'rgba(247,183,49,' + ((ti / trailN) * 0.72).toFixed(3) + ')';
            ctx.lineWidth = lerp(1.0, 3.0, ti / trailN);
            ctx.beginPath();
            ctx.moveTo(mapRho(ptA.rho), mapTheta(ptA.theta));
            ctx.lineTo(mapRho(ptB.rho), mapTheta(ptB.theta));
            ctx.stroke();
          }

          var curPt = probeAt(pWander);
          var px = mapRho(curPt.rho);
          var py = mapTheta(curPt.theta);

          // Glowing halo + golden marble dot
          ctx.fillStyle = 'rgba(247,183,49,0.28)';
          ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.spot;
          ctx.strokeStyle = '#0b0f19';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();

          // ONE single live headline readout cleanly above the ±20% box (never collides with dot)
          drawPill(ctx, '$\\text{SR } ' + curPt.sr.toFixed(3) + '$', mapRho(0.050), by1 - 24, {
            size: 13.5,
            color: C.emerald,
            border: 'rgba(52,211,153,0.65)',
            padX: 10,
            padY: 5
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (0.34..0.68): Full-Screen Margin Occupancy Histogram vs 30% Ceiling
        // =====================================================================
        if (a2 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a2;

          var mX = 92, mY = 64, mW = 556, mH = 306;
          var baseY2 = mY + mH;
          function mapMY(pct) { return baseY2 - (Math.min(pct, 30) / 30) * (mH - 12); }
          var yCeil = mapMY(30);

          drawTag(ctx, '保证金占用', mX, 24, { size: 14, color: C.fut, align: 'left', weight: '700' });

          // Horizontal gridlines + Y-axis ticks (0%, 10%, 20%, 30%)
          ctx.save();
          [0, 10, 20, 30].forEach(function (mv) {
            var my = mapMY(mv);
            ctx.strokeStyle = mv === 30 ? 'rgba(239,83,80,0.20)' : C.grid;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(mX, my); ctx.lineTo(mX + mW, my); ctx.stroke();
            dm(ctx, mv + '\\%', mX - 10, my, {
              size: mv === 30 ? 12 : 10.5,
              color: mv === 30 ? C.up : C.muted,
              weight: mv === 30 ? 'bold' : 'normal',
              align: 'right',
              baseline: 'middle',
              mathMode: true
            });
          });

          // Crisp red dashed 30% ceiling line (NO chip stack!)
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 2.0;
          ctx.setLineDash([7, 5]);
          ctx.beginPath(); ctx.moveTo(mX, yCeil); ctx.lineTo(mX + mW, yCeil); ctx.stroke();
          ctx.setLineDash([]);

          // Open axes
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(mX, mY); ctx.lineTo(mX, baseY2); ctx.lineTo(mX + mW, baseY2);
          ctx.stroke();

          // X-axis year ticks (2018..2026)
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
            drawTag(ctx, it.yr, yx, baseY2 + 17, {
              size: 10.5, color: it.yr === '2020' ? C.spot : C.muted, mono: true
            });
          });
          ctx.restore();

          // Rising Margin Histogram Bars (left-to-right wave + smooth spring rise)
          var pHist = easeOutCubic(seg(p, 0.35, 0.54));
          var B = hist.bars.length;
          var stepX = mW / B;
          var barW = Math.max(3, stepX * 0.72);
          var peakReached = false;
          var peakX = mX + (hist.peakBar + 0.5) * stepX;
          var peakY = mapMY(hist.peakVal);

          for (var bi = 0; bi < B; bi++) {
            var barStart = (bi / B) * 0.65;
            var barGrow = easeOutCubic(seg(pHist, barStart, barStart + 0.35));
            if (barGrow <= 0.001) continue;
            var val = hist.bars[bi] * barGrow;
            var bx = mX + (bi + 0.5) * stepX - barW * 0.5;
            var by = mapMY(val);
            var bh = Math.max(0, baseY2 - by);
            if (bh < 0.8) continue;

            var isPeak = bi === hist.peakBar;
            if (isPeak && barGrow > 0.75) peakReached = true;
            ctx.fillStyle = isPeak ? C.spot : 'rgba(56,189,248,0.82)';
            ctx.fillRect(bx, by, barW, bh);
          }

          // ONE single golden peak marker climbing to 11.46% far below the red 30% ceiling
          if (peakReached) {
            var pPk = easeOutCubic(seg(p, 0.44, 0.52));
            ctx.save();
            ctx.globalAlpha = a2 * pPk;

            // Subtle horizontal golden level line at 11.46% showing massive empty headroom below 30%
            ctx.strokeStyle = 'rgba(247,183,49,0.48)';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath(); ctx.moveTo(mX, peakY); ctx.lineTo(mX + mW, peakY); ctx.stroke();
            ctx.setLineDash([]);

            // Vertical stem & glowing peak dot
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(peakX, peakY - 6); ctx.lineTo(peakX, peakY - 34); ctx.stroke();

            ctx.fillStyle = 'rgba(247,183,49,0.28)';
            ctx.beginPath(); ctx.arc(peakX, peakY, 10, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = C.spot;
            ctx.strokeStyle = '#0b0f19';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(peakX, peakY, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // ONE headline number only!
            drawPill(ctx, '峰值 $11.46\\%$', peakX, peakY - 48, {
              size: 13.5,
              color: C.spot,
              border: 'rgba(247,183,49,0.70)',
              padX: 10,
              padY: 5
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (0.68..1.00): Full-Screen Capacity & Square-Root Slippage Curve
        // =====================================================================
        if (a3 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a3;

          var cX = 96, cY = 62, cW = 548, cH = 308;
          var baseY3 = cY + cH;
          var logMin = Math.log10(0.75);
          var logMax = Math.log10(125);
          function mapQ(q) { return cX + ((Math.log10(q) - logMin) / (logMax - logMin)) * cW; }
          function mapCost(pct) { return baseY3 - (pct / 1.65) * (cH - 16); }

          drawTag(ctx, '容量滑点', cX, 24, { size: 14, color: C.put, align: 'left', weight: '700' });

          // Pure color bands ONLY (ZERO 甜区 / 互换便利 / SFISF / ADV text!)
          var x1 = mapQ(1), x5 = mapQ(5), x30 = mapQ(30), x100 = mapQ(100);
          ctx.save();
          ctx.fillStyle = 'rgba(38,166,154,0.12)';
          ctx.fillRect(x1, cY + 6, x5 - x1, baseY3 - (cY + 6));
          ctx.fillStyle = 'rgba(239,83,80,0.10)';
          ctx.fillRect(x30, cY + 6, x100 - x30, baseY3 - (cY + 6));
          ctx.restore();

          // Horizontal gridlines + Y-axis ticks (0.0% .. 1.5%)
          ctx.save();
          [0.0, 0.5, 1.0, 1.5].forEach(function (cv) {
            var cy = mapCost(cv);
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(cX, cy); ctx.lineTo(cX + cW, cy); ctx.stroke();
            dm(ctx, cv.toFixed(1) + '\\%', cX - 10, cy, {
              size: 10.5, color: C.muted, align: 'right', baseline: 'middle', mathMode: true
            });
          });

          // Open axes (no orphan dashed baseline)
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cX, cY + 6); ctx.lineTo(cX, baseY3); ctx.lineTo(cX + cW, baseY3);
          ctx.stroke();

          // X-axis log ticks (1亿, 5亿, 20亿, 100亿)
          [
            { q: 1,   lbl: '1亿',   col: C.emerald },
            { q: 5,   lbl: '5亿',   col: C.spot },
            { q: 20,  lbl: '20亿',  col: C.muted },
            { q: 100, lbl: '100亿', col: C.up }
          ].forEach(function (tk) {
            var tx = mapQ(tk.q);
            ctx.strokeStyle = C.axis;
            ctx.beginPath(); ctx.moveTo(tx, baseY3); ctx.lineTo(tx, baseY3 + 4); ctx.stroke();
            drawTag(ctx, tk.lbl, tx, baseY3 + 18, { size: 11, color: tk.col, mono: true });
          });
          ctx.restore();

          // Draw curve left-to-right with glowing rolling marble: 1亿 (0.28%) -> 5亿 (0.43%) -> 100亿 (1.36%)
          var pRoll = easeInOutCubic(seg(p, 0.69, 0.87));
          var qCur = Math.pow(10, lerp(0, 2, pRoll));
          var steps = 90;
          var lim = Math.max(1, Math.round(steps * pRoll));

          // Shaded impact wedge anchored cleanly to the 0% axis (baseY3)
          var wedgeGrad = ctx.createLinearGradient(x1, 0, x100, 0);
          wedgeGrad.addColorStop(0, 'rgba(52,211,153,0.22)');
          wedgeGrad.addColorStop(0.38, 'rgba(247,183,49,0.22)');
          wedgeGrad.addColorStop(1, 'rgba(239,83,80,0.30)');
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

          // Glowing gradient curve stroke
          var lineGrad = ctx.createLinearGradient(x1, 0, x100, 0);
          lineGrad.addColorStop(0, C.emerald);
          lineGrad.addColorStop(0.38, C.spot);
          lineGrad.addColorStop(1, C.up);
          ctx.strokeStyle = lineGrad;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          for (var s2 = 0; s2 <= lim; s2++) {
            var q2 = Math.pow(10, (s2 / steps) * 2.0);
            var sx2 = mapQ(q2), sy2 = mapCost(evalSlippagePct(q2));
            if (s2 === 0) ctx.moveTo(sx2, sy2); else ctx.lineTo(sx2, sy2);
          }
          ctx.stroke();

          // Milestone anchor dots at 1亿 (0.28%) and 5亿 (0.43%) — quiet dim dots once marble moves on
          var y1 = mapCost(evalSlippagePct(1));
          var y5 = mapCost(evalSlippagePct(5));
          ctx.fillStyle = C.emerald;
          ctx.beginPath(); ctx.arc(x1, y1, 4.2, 0, Math.PI * 2); ctx.fill();
          if (pRoll >= 0.34) {
            ctx.fillStyle = C.spot;
            ctx.beginPath(); ctx.arc(x5, y5, 4.2, 0, Math.PI * 2); ctx.fill();
          }

          // Transient mid-roll waypoint tags fade out cleanly as marble reaches 100亿 climax (keeps final frame to ONE headline number!)
          var pClimax = easeOutCubic(seg(p, 0.85, 0.90));
          if (pClimax < 0.98) {
            var trailA = a3 * (1 - pClimax);
            ctx.save();
            ctx.globalAlpha = trailA;
            dm(ctx, '0.28\\%', x1, y1 - 18, { size: 10.5, color: C.emerald, weight: 'bold', align: 'center', mathMode: true });
            if (pRoll >= 0.34) {
              dm(ctx, '0.43\\%', x5, y5 - 18, { size: 10.5, color: C.spot, weight: 'bold', align: 'center', mathMode: true });
            }
            ctx.restore();
          }

          // Rolling glowing marble on the curve
          var mx = mapQ(qCur);
          var my = mapCost(evalSlippagePct(qCur));
          var mCol = qCur <= 5.5 ? C.emerald : (qCur <= 25 ? C.spot : C.up);
          ctx.save();
          ctx.fillStyle = qCur > 25 ? 'rgba(239,83,80,0.30)' : 'rgba(247,183,49,0.28)';
          ctx.beginPath(); ctx.arc(mx, my, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = mCol;
          ctx.strokeStyle = '#0b0f19';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(mx, my, 5.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();

          // Live rolling number while climbing -> transforms into ONE bold finale climax at 100亿: "1.36%" + "冲击陡升" stamp
          if (pClimax < 0.4) {
            drawPill(ctx, '$' + evalSlippagePct(qCur).toFixed(2) + '\\%$', mx, my - 26, {
              size: 12, color: mCol, border: mCol, padX: 7, padY: 3
            });
          } else {
            ctx.save();
            ctx.globalAlpha = a3 * pClimax;
            var y100 = mapCost(evalSlippagePct(100));

            // Tasteful crimson impact flash when marble hits 100亿 (1.36% 冲击陡升)
            var flashP = seg(p, 0.86, 0.96);
            if (flashP > 0 && flashP < 1 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, x100, y100, 34, flashP, { color: C.up, sparks: 8 });
            }

            // Expanding crimson shockwave ring at 100亿
            var ringR = lerp(8, 22, easeOutCubic(seg(p, 0.86, 0.96)));
            ctx.strokeStyle = 'rgba(239,83,80,' + lerp(0.75, 0.20, seg(p, 0.86, 0.98)).toFixed(2) + ')';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(x100, y100, ringR, 0, Math.PI * 2); ctx.stroke();

            // ONE bold headline number + "冲击陡升" stamp cleanly left of 100亿 dot (nudged 12px left clear of orange curve)
            drawPill(ctx, '$1.36\\%$', x100 - 84, y100 - 8, {
              size: 17,
              color: '#fca5a5',
              border: 'rgba(239,83,80,0.80)',
              borderWidth: 1.6,
              padX: 12,
              padY: 6
            });
            drawPill(ctx, '冲击陡升', x100 - 84, y100 + 28, {
              size: 13.5,
              color: C.ivory,
              bg: 'rgba(239,83,80,0.22)',
              border: 'rgba(239,83,80,0.85)',
              borderWidth: 1.6,
              padX: 10,
              padY: 4
            });
            ctx.restore();
          }

          ctx.restore();
        }

        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
