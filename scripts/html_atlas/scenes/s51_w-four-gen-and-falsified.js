/**
 * Scene 51 Studio (#w-four-gen-and-falsified) — 四代凸优化演进与两条证伪路线
 * SINGLE-FOCAL-POINT ANTI-SPRAWL + K-LINE REALISM IRON LAW + ZERO BORDERED CARDS
 * (zoom = 1.0, full axes from t = 0, <= 2 headline numbers per beat, 1 lit focal point):
 *
 *   - Act 1 (0.00..0.34, peak p = 0.18): Full-screen 4-Gen Pareto Frontier (MaxDD vs SR).
 *       * MV / SemiVar / CVaR dots ignite sequentially in the bottom-left red glow;
 *       * Cyan DRO frontier draws smoothly rho = 0 -> 0.05 (silent amber hook-back at 0.08);
 *       * Golden star soars upward to headline `两期+滞回 0.614`;
 *       * Docks via window.tweenTransform into a subtle 14% dimmed thumbnail (opacity 0.15).
 *   - Act 2 (0.36..0.66, peak p = 0.55): Full-screen Falsification ① (领口 Collar · 924 暴涨).
 *       * 23 authentic tight TradingView 510880 OHLC candles (window.drawTVCandles) pierce
 *         the purple sell-call ceiling bar;
 *       * Ceiling bends, sparks, and throws a crimson recoil arc carrying `-23.18%` down
 *         into the single collapsed PnL bar;
 *       * Crimson `✕ 过拟合` stamp slams down with `PBO 0.67 > 0.50` -> clean screen wipe.
 *   - Act 3 (0.69..1.00, peak p = 0.90 & 0.98): Full-screen Falsification ② (股债耦合 -> 70/30 分离).
 *       * Clean slate (ZERO mini-recap panels!): one full-screen bar slams hard into red `w_min`
 *         wall with sparks, then a cyan cleaver splits it cleanly into `70% 红利` + `30% 国债 511260`;
 *       * Sequential single-metric climax (NEVER side-by-side!):
 *           1) `OOS SR = 1.008` rises past golden `1.0` benchmark (peak at p = 0.86..0.92);
 *           2) Cross-fades cleanly into `MaxDD = -13.83%` compressing upward from ghost spot DD (p = 0.93..1.00).
 *
 * Registers: window.SCENE_STUDIO['w-four-gen-and-falsified']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 720;
  var WORLD_H = 430;

  var C = {
    bg: '#0b0f19',
    gold: '#f7b731',
    goldCore: '#fef08a',
    cyan: '#38bdf8',
    put: '#c084fc',
    emerald: '#34d399',
    red: '#ef4444',
    up: '#ef5350',
    down: '#26a69a',
    amber: '#fb923c',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.34)',
    pillBg: 'rgba(11,15,25,0.90)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  var KEYFRAMES = [
    { p: 0.00, cx: WORLD_W * 0.5, cy: WORLD_H * 0.5, zoom: 1.0 },
    { p: 1.00, cx: WORLD_W * 0.5, cy: WORLD_H * 0.5, zoom: 1.0 }
  ];

  // ---------------------------------------------------------------------------
  // Verified Fallback Constants (m5_strategy_summary.csv, champion_dro_frontier.csv,
  // champion_v3_summary.csv, final_report.md §8.4 & market_panel.parquet)
  // ---------------------------------------------------------------------------
  var DEFAULT_FOUR_GEN = {
    spotRef: { sr: 0.412, mdd: -23.63 },
    legacy: [
      { id: 'MV', label: 'MV', sr: 0.114, mdd: -39.41, col: '#94a3b8' },
      { id: 'SemiVar', label: 'SemiVar', sr: 0.088, mdd: -38.04, col: '#fb923c' },
      { id: 'CVaR', label: 'CVaR', sr: 0.057, mdd: -40.37, col: '#ef4444' }
    ],
    droFrontier: [
      { rho: 0.000, sr: 0.122, mdd: -37.33 },
      { rho: 0.005, sr: 0.172, mdd: -35.96 },
      { rho: 0.010, sr: 0.189, mdd: -34.77 },
      { rho: 0.020, sr: 0.199, mdd: -32.60 },
      { rho: 0.030, sr: 0.308, mdd: -29.11 },
      { rho: 0.040, sr: 0.390, mdd: -23.87 },
      { rho: 0.050, sr: 0.461, mdd: -19.41 },
      { rho: 0.080, sr: 0.447, mdd: -26.73 }
    ],
    champion: { sr: 0.614, mdd: -20.31 }
  };

  var DEFAULT_COLLAR = {
    spotRetPct: 16.91,
    shortCallPct: -23.18,
    netRetPct: -7.79,
    pbo: 0.67,
    pboThreshold: 0.50,
    callStrikePrice: 3.27,
    surgeStartIdx: 14,
    surgePeakIdx: 19
  };

  var DEFAULT_DECOUPLE = {
    wMinPct: 24,
    equitySleevePct: 70,
    bondSleevePct: 30,
    bondCode: '511260',
    spotOosSr: 0.793,
    hedgedOosSr: 0.887,
    splitOosSr: 1.008,
    spotMdd: -23.63,
    hedgedMdd: -20.31,
    splitMdd: -13.83
  };

  // Authentic 24-day 510880 OHLC fallback (2024-09-02..2024-10-14, market_panel.parquet)
  var REAL_924_ROWS = [
    ['09-02', 3.2280, 3.2700, 3.2150, 3.2542],
    ['09-03', 3.2564, 3.2711, 3.2081, 3.2220],
    ['09-04', 3.2182, 3.2391, 3.2053, 3.2262],
    ['09-05', 3.2285, 3.2414, 3.2156, 3.2285],
    ['09-06', 3.2298, 3.2431, 3.1799, 3.1975],
    ['09-09', 3.1938, 3.2235, 3.1192, 3.1441],
    ['09-10', 3.1469, 3.1623, 3.1343, 3.1497],
    ['09-11', 3.1502, 3.1892, 3.0545, 3.0773],
    ['09-12', 3.0740, 3.1020, 3.0617, 3.0896],
    ['09-13', 3.0929, 3.1052, 3.0665, 3.0788],
    ['09-18', 3.0784, 3.1434, 3.0564, 3.1191],
    ['09-19', 3.1163, 3.1287, 3.0989, 3.1113],
    ['09-20', 3.1149, 3.1274, 3.0973, 3.1098],
    ['09-23', 3.1085, 3.1693, 3.0920, 3.1471],
    ['09-24', 3.2902, 3.3020, 3.2833, 3.2922],
    ['09-25', 3.2820, 3.3606, 3.2658, 3.3409],
    ['09-26', 3.3360, 3.4637, 3.3205, 3.4528],
    ['09-27', 3.4545, 3.4969, 3.4344, 3.4795],
    ['09-30', 3.4749, 3.6974, 3.4532, 3.6810],
    ['10-08', 3.6770, 3.7007, 3.6543, 3.6793],
    ['10-09', 3.6899, 3.7136, 3.3988, 3.4133],
    ['10-10', 3.4295, 3.5493, 3.4169, 3.5374],
    ['10-11', 3.5351, 3.5575, 3.4818, 3.4900],
    ['10-14', 3.5032, 3.5997, 3.4834, 3.5835]
  ];

  // ---------------------------------------------------------------------------
  // Math & Drawing Utilities
  // ---------------------------------------------------------------------------
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(p, a, b) { return b <= a ? (p >= b ? 1 : 0) : clamp01((p - a) / (b - a)); }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }
  function easeInOutCubic(t) { var x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeOutBack(t) { var x = clamp01(t); var c1 = 1.45; var c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  function numOr(v, fb) { return (typeof v === 'number' && isFinite(v)) ? v : fb; }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + SANS;
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    if (typeof root.drawMath === 'function') {
      ctx.save();
      if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
      var m = root.drawMath(ctx, expr, x, y, o);
      ctx.restore();
      return m;
    }
    var plain = String(expr).replace(/[$\\{}]/g, '');
    drawTag(ctx, plain, x, y, o);
    return { width: plain.length * (o.size || 10) * 0.55, height: (o.size || 10) };
  }

  function drawPillPath(ctx, x, y, w, h, r) {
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

  function drawMathPill(ctx, expr, cx, cy, opts) {
    var o = opts || {};
    var sz = o.size || 10.5;
    var padX = o.padX !== undefined ? o.padX : 6;
    var padY = o.padY !== undefined ? o.padY : 3;
    var m = (typeof root.measureMath === 'function')
      ? root.measureMath(ctx, expr, { size: sz, weight: o.weight || 'bold' })
      : { width: String(expr).length * sz * 0.55, height: sz };
    var pw = m.width + padX * 2;
    var ph = Math.max(16, m.height + padY * 2);
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    drawPillPath(ctx, cx - pw * 0.5, cy - ph * 0.5, pw, ph, o.radius || 5);
    ctx.fillStyle = o.bg || C.pillBg;
    ctx.fill();
    if (o.border) {
      ctx.strokeStyle = o.border;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    drawMathSafe(ctx, expr, cx, cy, {
      size: sz,
      color: o.color || C.text,
      align: 'center',
      baseline: 'middle',
      weight: o.weight || 'bold'
    });
    ctx.restore();
    return { w: pw, h: ph };
  }

  function drawArrowHead(ctx, x, y, angle, size, color) {
    var s = size || 6.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-s, -s * 0.55);
    ctx.lineTo(-s * 0.72, 0);
    ctx.lineTo(-s, s * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawStar(ctx, cx, cy, outerR, innerR, pts, fill, stroke) {
    var n = pts || 5;
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var r = (i % 2 === 0) ? outerR : innerR;
      var a = -Math.PI * 0.5 + (i * Math.PI) / n;
      var px = cx + Math.cos(a) * r;
      var py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.restore();
  }

  function drawSparks(ctx, cx, cy, count, radius, seedPhase, color, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (var i = 0; i < count; i++) {
      var ang = (i / count) * Math.PI * 2 + seedPhase;
      var r0 = radius * (0.35 + 0.15 * Math.sin(i * 3.1));
      var r1 = radius * (0.85 + 0.30 * Math.cos(i * 2.3));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Real Data Adapter (reads data.four_gen_and_falsified_real + verified fallbacks)
  // ---------------------------------------------------------------------------
  function normalizeCandles(raw) {
    if (!raw) return null;
    if (!Array.isArray(raw) && typeof raw === 'object' && Array.isArray(raw.o) && Array.isArray(raw.c)) {
      var len = Math.min(raw.o.length, raw.h.length, raw.l.length, raw.c.length);
      if (len < 16) return null;
      var colOut = [];
      for (var ci = 0; ci < len; ci++) {
        var co = Number(raw.o[ci]), ch = Number(raw.h[ci]), cl = Number(raw.l[ci]), cc = Number(raw.c[ci]);
        if (!isFinite(co) || !isFinite(ch) || !isFinite(cl) || !isFinite(cc) || co <= 0 || cc <= 0) return null;
        var dt = (Array.isArray(raw.dates) && raw.dates[ci]) ? String(raw.dates[ci]).slice(-5) : '';
        colOut.push({ d: dt, o: co, h: Math.max(ch, co, cc), l: Math.min(cl, co, cc), c: cc });
      }
      return colOut;
    }
    if (!Array.isArray(raw) || raw.length < 16) return null;
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var it = raw[i];
      var o, h, l, c, d;
      if (Array.isArray(it) && it.length >= 5) {
        d = String(it[0]);
        o = Number(it[1]); h = Number(it[2]); l = Number(it[3]); c = Number(it[4]);
      } else if (it && typeof it === 'object') {
        d = String(it.date || it.d || '').slice(-5);
        o = Number(it.o !== undefined ? it.o : it.open);
        h = Number(it.h !== undefined ? it.h : it.high);
        l = Number(it.l !== undefined ? it.l : it.low);
        c = Number(it.c !== undefined ? it.c : it.close);
      } else {
        return null;
      }
      if (!isFinite(o) || !isFinite(h) || !isFinite(l) || !isFinite(c) || o <= 0 || c <= 0) return null;
      out.push({ d: d, o: o, h: Math.max(h, o, c), l: Math.min(l, o, c), c: c });
    }
    return out;
  }

  function resolveModel(data) {
    var raw = (data && data.four_gen_and_falsified_real) || {};

    var fg = {
      spotRef: { sr: DEFAULT_FOUR_GEN.spotRef.sr, mdd: DEFAULT_FOUR_GEN.spotRef.mdd },
      legacy: DEFAULT_FOUR_GEN.legacy.map(function (x) { return { id: x.id, label: x.label, sr: x.sr, mdd: x.mdd, col: x.col }; }),
      droFrontier: DEFAULT_FOUR_GEN.droFrontier.map(function (x) { return { rho: x.rho, sr: x.sr, mdd: x.mdd }; }),
      champion: { sr: DEFAULT_FOUR_GEN.champion.sr, mdd: DEFAULT_FOUR_GEN.champion.mdd }
    };

    var droSrc = raw.dro_frontier;
    if (Array.isArray(droSrc) && droSrc.length >= 3) {
      var parsedDro = [];
      for (var i = 0; i < droSrc.length; i++) {
        var row = droSrc[i];
        var rhoVal = numOr(row.rho !== undefined ? row.rho : row.dro_rho, NaN);
        var srVal = numOr(row.sr !== undefined ? row.sr : row.sharpe, NaN);
        var mddRaw = numOr(row.max_dd_pct !== undefined ? row.max_dd_pct : (row.mdd_pct !== undefined ? row.mdd_pct : row.mdd), NaN);
        if (isFinite(rhoVal) && isFinite(srVal) && isFinite(mddRaw)) {
          var mddPct = Math.abs(mddRaw) <= 1.0 ? mddRaw * 100 : mddRaw;
          parsedDro.push({ rho: rhoVal, sr: srVal, mdd: mddPct > 0 ? -mddPct : mddPct });
        }
      }
      if (parsedDro.length >= 3) fg.droFrontier = parsedDro;
    }

    var fgArr = Array.isArray(raw.four_gen) ? raw.four_gen : null;
    if (fgArr) {
      for (var j = 0; j < fgArr.length; j++) {
        var lr = fgArr[j];
        var nm = String(lr.id || '');
        var lsr = numOr(lr.sharpe, NaN);
        var lmdd = numOr(lr.max_dd_pct, NaN);
        if (isFinite(lmdd)) {
          if (Math.abs(lmdd) <= 1.0) lmdd *= 100;
          if (lmdd > 0) lmdd = -lmdd;
        }
        if (nm === 'NoHedge') {
          if (isFinite(lsr)) fg.spotRef.sr = lsr;
          if (isFinite(lmdd)) fg.spotRef.mdd = lmdd;
        } else if (nm === 'TwoP_Hyst') {
          if (isFinite(lsr)) fg.champion.sr = lsr;
          if (isFinite(lmdd)) fg.champion.mdd = lmdd;
        } else {
          for (var k = 0; k < fg.legacy.length; k++) {
            if (nm === fg.legacy[k].id) {
              if (isFinite(lsr)) fg.legacy[k].sr = lsr;
              if (isFinite(lmdd)) fg.legacy[k].mdd = lmdd;
            }
          }
        }
      }
    }

    var colRaw = raw.collar_924_falsified || raw.collar_924 || {};
    var collar = {
      spotRetPct: numOr(colRaw.spot_ret_pct, DEFAULT_COLLAR.spotRetPct),
      shortCallPct: numOr(colRaw.short_call_squeeze_pct !== undefined ? colRaw.short_call_squeeze_pct : colRaw.short_call_pct, DEFAULT_COLLAR.shortCallPct),
      netRetPct: numOr(colRaw.net_ret_pct, DEFAULT_COLLAR.netRetPct),
      pbo: numOr(colRaw.pbo, DEFAULT_COLLAR.pbo),
      pboThreshold: numOr(colRaw.pbo_threshold, DEFAULT_COLLAR.pboThreshold),
      surgeStartIdx: numOr(colRaw.surge_start_idx !== undefined ? colRaw.surge_start_idx + 1 : undefined, DEFAULT_COLLAR.surgeStartIdx),
      surgePeakIdx: numOr(colRaw.surge_end_idx, DEFAULT_COLLAR.surgePeakIdx)
    };

    var candles924 = normalizeCandles(colRaw) || normalizeCandles(REAL_924_ROWS);
    if (!candles924 && typeof root.genBrownianCandles === 'function') {
      candles924 = root.genBrownianCandles(14, { start: 3.24, end: 3.1471, vol: 0.011, seed: 20240902 })
        .concat(root.genBrownianCandles(6, { start: 3.1471, end: 3.6793, vol: 0.018, seed: 20240924 }))
        .concat(root.genBrownianCandles(4, { start: 3.6793, end: 3.5835, vol: 0.022, seed: 20241009 }));
    }

    var minP = Infinity;
    var maxP = -Infinity;
    for (var ci2 = 0; ci2 < candles924.length; ci2++) {
      if (candles924[ci2].l < minP) minP = candles924[ci2].l;
      if (candles924[ci2].h > maxP) maxP = candles924[ci2].h;
    }
    var padP = (maxP - minP) * 0.10;
    collar.minP = minP - padP;
    collar.maxP = maxP + padP * 1.15;
    collar.candles = candles924;
    collar.surgeStartIdx = clamp(collar.surgeStartIdx, 10, candles924.length - 4);
    collar.surgePeakIdx = clamp(collar.surgePeakIdx, collar.surgeStartIdx + 2, candles924.length - 1);

    var preHigh = 0;
    for (var pi = 0; pi < collar.surgeStartIdx; pi++) {
      if (candles924[pi].h > preHigh) preHigh = candles924[pi].h;
    }
    collar.callStrikePrice = preHigh > 0 ? Math.min(preHigh + 0.01, (preHigh + maxP) * 0.48) : 3.27;

    var sbRaw = raw.stock_bond_falsified || raw.stock_bond || {};
    var sb = {
      wMinPct: DEFAULT_DECOUPLE.wMinPct,
      equitySleevePct: numOr(sbRaw.separation_equity_pct, DEFAULT_DECOUPLE.equitySleevePct),
      bondSleevePct: numOr(sbRaw.separation_bond_pct, DEFAULT_DECOUPLE.bondSleevePct),
      bondCode: String(sbRaw.bond_etf || DEFAULT_DECOUPLE.bondCode),
      spotOosSr: DEFAULT_DECOUPLE.spotOosSr,
      hedgedOosSr: DEFAULT_DECOUPLE.hedgedOosSr,
      splitOosSr: numOr(sbRaw.separation_oos_sharpe, DEFAULT_DECOUPLE.splitOosSr),
      spotMdd: fg.spotRef.mdd,
      hedgedMdd: fg.champion.mdd,
      splitMdd: numOr(sbRaw.separation_max_dd_pct, DEFAULT_DECOUPLE.splitMdd)
    };
    if (Math.abs(sb.splitMdd) <= 1.0) sb.splitMdd *= 100;
    if (sb.splitMdd > 0) sb.splitMdd = -sb.splitMdd;

    return { fourGen: fg, collar: collar, stockBond: sb };
  }

  // ---------------------------------------------------------------------------
  // ACT 1: Full-Screen 4-Gen Frontier -> Docks as <=15% Dimmed Thumbnail
  // (Deleted: ρ=0.08 text, +0.153, 0.461/-19.4%, 高摩擦磨损区, long MaxDD caption)
  // ---------------------------------------------------------------------------
  function drawAct1Frontier(ctx, rect, p, dockFrac, fg, masterAlpha) {
    if (masterAlpha <= 0.01) return;

    var x0 = rect.x;
    var y0 = rect.y;
    var rw = rect.w;
    var rh = rect.h;
    var isThumb = dockFrac > 0.35;
    var fullAlpha = clamp01(1 - dockFrac * 2.4);

    var mddMin = -44;
    var mddMax = -12;
    var srMin = 0.0;
    var srMax = 0.68;

    function mapX(mdd) { return x0 + ((mdd - mddMin) / (mddMax - mddMin)) * rw; }
    function mapY(sr) { return y0 + rh - ((sr - srMin) / (srMax - srMin)) * rh; }

    ctx.save();
    ctx.globalAlpha *= masterAlpha;

    // Subtle open radial glows (swamp bottom-left, gold peak top-right — ZERO text!)
    if (!isThumb) {
      var swX = mapX(-38.5);
      var swY = mapY(0.09);
      var swG = ctx.createRadialGradient(swX, swY, 2, swX, swY, Math.min(rw, rh) * 0.30);
      swG.addColorStop(0, 'rgba(239,68,68,0.16)');
      swG.addColorStop(1, 'rgba(239,68,68,0.0)');
      ctx.fillStyle = swG;
      ctx.beginPath();
      ctx.arc(swX, swY, Math.min(rw, rh) * 0.30, 0, Math.PI * 2);
      ctx.fill();

      var pkX0 = mapX(fg.champion.mdd);
      var pkY0 = mapY(fg.champion.sr);
      var pkG = ctx.createRadialGradient(pkX0, pkY0, 2, pkX0, pkY0, Math.min(rw, rh) * 0.28);
      pkG.addColorStop(0, 'rgba(247,183,49,0.16)');
      pkG.addColorStop(1, 'rgba(247,183,49,0.0)');
      ctx.fillStyle = pkG;
      ctx.beginPath();
      ctx.arc(pkX0, pkY0, Math.min(rw, rh) * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Minimal open axes + ticks (full axes from t = 0)
    if (fullAlpha > 0.05) {
      var yTicks = [0.0, 0.2, 0.4, 0.6];
      var xTicks = [-40, -30, -20];
      ctx.save();
      ctx.globalAlpha *= fullAlpha;
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      for (var yi = 0; yi < yTicks.length; yi++) {
        var gy = mapY(yTicks[yi]);
        ctx.beginPath();
        ctx.moveTo(x0, gy);
        ctx.lineTo(x0 + rw, gy);
        ctx.stroke();
        drawTag(ctx, yTicks[yi].toFixed(1), x0 - 7, gy, { size: 9.5, color: C.muted, align: 'right', weight: '500' });
      }
      for (var xi = 0; xi < xTicks.length; xi++) {
        var gx = mapX(xTicks[xi]);
        ctx.beginPath();
        ctx.moveTo(gx, y0);
        ctx.lineTo(gx, y0 + rh);
        ctx.stroke();
        drawTag(ctx, xTicks[xi] + '%', gx, y0 + rh + 13, { size: 9.5, color: C.muted, align: 'center', weight: '500' });
      }
      drawMathSafe(ctx, '\\mathrm{SR}', x0 - 8, y0 - 4, { size: 10.5, color: C.slate, align: 'right', baseline: 'bottom' });
      drawMathSafe(ctx, '\\mathrm{MaxDD}', x0 + rw, y0 + rh + 14, { size: 10.0, color: C.slate, align: 'right', baseline: 'middle' });
      ctx.restore();
    }

    ctx.strokeStyle = C.axis;
    ctx.lineWidth = isThumb ? 1.0 : 1.3;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0, y0 + rh);
    ctx.lineTo(x0 + rw, y0 + rh);
    ctx.stroke();

    // Subtle Spot reference crosshair (unlabelled silent anchor)
    var sx = mapX(fg.spotRef.mdd);
    var sy = mapY(fg.spotRef.sr);
    if (!isThumb) {
      ctx.save();
      ctx.globalAlpha *= fullAlpha * 0.30;
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0, sy);
      ctx.lineTo(x0 + rw, sy);
      ctx.stroke();
      ctx.restore();
    }

    // 3 Legacy dots lighting up in sequence (CVaR -> SemiVar -> MV)
    var legOrder = [2, 1, 0]; // CVaR, SemiVar, MV
    for (var li = 0; li < legOrder.length; li++) {
      var lg = fg.legacy[legOrder[li]];
      var t0 = li * 0.022;
      var rev = easeOutCubic(seg(p, t0, t0 + 0.03));
      var lx = mapX(lg.mdd);
      var ly = mapY(lg.sr);
      var isLit = (p >= t0 && p < t0 + 0.045);
      ctx.save();
      ctx.globalAlpha *= Math.max(0.28, rev * (p > 0.14 ? 0.45 : 1.0));
      ctx.fillStyle = lg.col;
      ctx.beginPath();
      ctx.arc(lx, ly, isThumb ? 2.2 : (isLit ? 6.2 : 4.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Tiny clean name tags (NO duplicate numbers!)
      if (fullAlpha > 0.05 && rev > 0.5) {
        var offX = lg.id === 'CVaR' ? -24 : (lg.id === 'SemiVar' ? 32 : -22);
        var offY = lg.id === 'CVaR' ? 12 : (lg.id === 'SemiVar' ? 14 : -14);
        drawTag(ctx, lg.label, lx + offX, ly + offY, {
          size: 9.5,
          color: lg.col,
          alpha: fullAlpha * (p > 0.14 ? 0.55 : 0.92),
          weight: '600'
        });
      }
    }

    // Cyan DRO frontier sweeping smoothly rho = 0 -> 0.05 (+ silent amber hook-back to 0.08)
    var droPts = fg.droFrontier;
    var nDro = droPts.length;
    var peakIdx = nDro - 2;
    for (var fi = 0; fi < nDro; fi++) {
      if (Math.abs(droPts[fi].rho - 0.05) < 0.004) peakIdx = fi;
    }

    var dCoords = [];
    for (var di = 0; di < nDro; di++) {
      dCoords.push({ x: mapX(droPts[di].mdd), y: mapY(droPts[di].sr) });
    }

    var pArcUp = easeInOutCubic(seg(p, 0.04, 0.13));

    if (pArcUp > 0.005) {
      var upPos = pArcUp * peakIdx;
      var lastFull = Math.floor(upPos);
      var frac = upPos - lastFull;

      ctx.save();
      ctx.strokeStyle = C.cyan;
      ctx.lineWidth = isThumb ? 1.8 : 3.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(56,189,248,0.55)';
      ctx.shadowBlur = isThumb ? 2 : 10;
      ctx.beginPath();
      ctx.moveTo(dCoords[0].x, dCoords[0].y);
      for (var ui = 1; ui <= Math.min(lastFull, peakIdx); ui++) {
        ctx.lineTo(dCoords[ui].x, dCoords[ui].y);
      }
      if (lastFull < peakIdx && frac > 0.001) {
        ctx.lineTo(
          lerp(dCoords[lastFull].x, dCoords[lastFull + 1].x, frac),
          lerp(dCoords[lastFull].y, dCoords[lastFull + 1].y, frac)
        );
      }
      ctx.stroke();
      ctx.restore();

      // Peak rho = 0.05 dot (lit #1)
      if (pArcUp > 0.90) {
        var pkPt = dCoords[peakIdx];
        ctx.save();
        ctx.fillStyle = C.cyan;
        ctx.beginPath();
        ctx.arc(pkPt.x, pkPt.y, isThumb ? 2.6 : 6.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = isThumb ? 0.8 : 1.5;
        ctx.stroke();
        ctx.restore();

        if (fullAlpha > 0.05) {
          drawMathSafe(ctx, '\\mathrm{DRO}\\ \\rho=0.05', pkPt.x + 14, pkPt.y + 1, {
            size: 10.5, color: C.cyan, align: 'left', baseline: 'middle', weight: 'bold', alpha: fullAlpha * 0.92
          });
        }
      }
    }

    // Golden Star Leap -> Single Hero Headline: 两期+滞回 0.614
    var pLeap = easeOutCubic(seg(p, 0.13, 0.21));
    if (pLeap > 0.01) {
      var fromPk = dCoords[peakIdx];
      var chX = mapX(fg.champion.mdd);
      var chY = mapY(fg.champion.sr);
      var lCtrlX = Math.min(fromPk.x, chX) - (isThumb ? 8 : 28);
      var lCtrlY = (fromPk.y + chY) * 0.5;
      var lSteps = 16;
      var lEnd = Math.max(1, Math.round(lSteps * pLeap));

      ctx.save();
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = isThumb ? 1.8 : 3.4;
      ctx.shadowColor = 'rgba(247,183,49,0.70)';
      ctx.shadowBlur = isThumb ? 2 : 12;
      ctx.beginPath();
      var lx2 = fromPk.x, ly2 = fromPk.y, plx = lx2, ply = ly2;
      ctx.moveTo(lx2, ly2);
      for (var qi = 1; qi <= lEnd; qi++) {
        var u = (qi / lSteps) * pLeap;
        plx = lx2; ply = ly2;
        lx2 = (1 - u) * (1 - u) * fromPk.x + 2 * (1 - u) * u * lCtrlX + u * u * chX;
        ly2 = (1 - u) * (1 - u) * fromPk.y + 2 * (1 - u) * u * lCtrlY + u * u * chY;
        ctx.lineTo(lx2, ly2);
      }
      ctx.stroke();
      if (!isThumb) {
        drawArrowHead(ctx, lx2, ly2, Math.atan2(ly2 - ply, lx2 - plx), 7.5, C.gold);
      }
      ctx.restore();

      if (pLeap > 0.62) {
        var starA = clamp01((pLeap - 0.62) / 0.38);
        ctx.save();
        ctx.globalAlpha *= starA;
        drawStar(ctx, chX, chY, isThumb ? 4.0 : 9.5, isThumb ? 1.8 : 4.4, 5, C.goldCore, C.gold);
        ctx.restore();

        if (fullAlpha > 0.05) {
          drawMathPill(ctx, '\\text{两期+滞回}\\ ' + fg.champion.sr.toFixed(3), chX + 76, chY, {
            size: 13.0, color: C.goldCore, border: 'rgba(247,183,49,0.75)', padX: 9, padY: 4, alpha: fullAlpha * starA
          });
        }
      }
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // ACT 2: Full-Screen Falsification ① — 领口 Collar 924 暴涨
  // Tight real 23-bar TV K-lines pierce purple Call ceiling -> crimson -23.18%
  // recoil throws down into collapsed bar + ✕过拟合 PBO 0.67 > 0.50 -> clean wipe!
  // ---------------------------------------------------------------------------
  function drawAct2Collar924(ctx, p, collar) {
    var appear = easeOutCubic(seg(p, 0.36, 0.42));
    var wipeOut = 1 - easeInOutCubic(seg(p, 0.64, 0.69));
    var alpha = appear * wipeOut;
    if (alpha <= 0.01) return;

    var pReveal = easeOutCubic(seg(p, 0.38, 0.47));
    var pSnap = easeOutCubic(seg(p, 0.44, 0.52));
    var pDrop = easeOutCubic(seg(p, 0.47, 0.54));
    var pStamp = easeOutBack(seg(p, 0.50, 0.56));

    // Full-screen open layout (leaving top-left 115x75 clear for dimmed Act 1 thumb, top-right clear for ||)
    var kx = 148;
    var ky = 40;
    var kw = 516;
    var kh = 166;

    var allCandles = collar.candles;
    var totalN = allCandles.length;
    var visibleN = Math.max(13, Math.min(totalN, Math.round(13 + (totalN - 13) * pReveal)));
    var stepX = kw / totalN;
    var visW = stepX * visibleN;

    ctx.save();
    ctx.globalAlpha *= alpha;

    // 1. Tight Real 924 TV K-lines (window.drawTVCandles, compactWhenSparse: false)
    var kInfo = null;
    if (typeof root.drawTVCandles === 'function') {
      kInfo = root.drawTVCandles(ctx, allCandles.slice(0, visibleN), kx, ky, visW, kh, {
        minPrice: collar.minP,
        maxPrice: collar.maxP,
        gridLines: 3,
        compactWhenSparse: false,
        highlightIdx: pSnap > 0.1 ? [14, 15, 16, 17, 18, 19] : null,
        highlightColor: 'rgba(239,68,68,0.10)'
      });
    }

    function priceToY(val) {
      if (kInfo && typeof kInfo.priceToY === 'function') return kInfo.priceToY(val);
      return ky + kh - ((val - collar.minP) / Math.max(1e-6, collar.maxP - collar.minP)) * kh;
    }
    function idxToX(idx) { return kx + (idx + 0.5) * stepX; }

    // Minimal clean open axes & 3 date ticks
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(kx, ky + kh);
    ctx.lineTo(kx + kw, ky + kh);
    ctx.stroke();

    var breakIdx = collar.surgeStartIdx;
    var lastIdx = totalN - 1;
    drawTag(ctx, allCandles[0].d || '09-02', idxToX(0), ky + kh + 11, { size: 9, color: C.muted });
    drawTag(ctx, allCandles[breakIdx].d || '09-24', idxToX(breakIdx), ky + kh + 11, { size: 9.5, color: C.up, weight: '700' });
    drawTag(ctx, allCandles[lastIdx].d || '10-11', idxToX(lastIdx), ky + kh + 11, { size: 9, color: C.muted });

    // 2. Purple Sell-Call Ceiling Bar -> physically bends & snaps on 924 surge
    var strikeY = priceToY(collar.callStrikePrice);
    var breakX = idxToX(breakIdx);
    var endX = kx + kw;

    ctx.save();
    ctx.strokeStyle = C.put;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(kx, strikeY);
    ctx.lineTo(breakX, strikeY);
    ctx.stroke();
    ctx.setLineDash([]);

    var snapLift = pSnap * 30;
    var snapDrop = pSnap * 14;
    ctx.strokeStyle = pSnap > 0.2 ? C.red : C.put;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(breakX + 2, strikeY - snapLift * 0.45);
    ctx.quadraticCurveTo((breakX + endX) * 0.5, strikeY - snapLift, endX - 6, strikeY + snapDrop);
    ctx.stroke();

    if (pSnap > 0.08) {
      drawSparks(ctx, breakX, strikeY - snapLift * 0.2, 9, 15 * pSnap, p * 4, C.amber, clamp01(pSnap * 1.4));
    }
    // Cinematic impact flash burst right on the 924 short-call ceiling fracture
    var flashProg = seg(p, 0.44, 0.52);
    if (flashProg > 0.01 && flashProg < 0.99 && typeof root.drawImpactFlash === 'function') {
      root.drawImpactFlash(ctx, breakX, strikeY - snapLift * 0.25, 48, flashProg, {
        color: C.red,
        sparks: 10
      });
    }
    ctx.restore();

    drawTag(ctx, '卖Call上限', kx + 54, strikeY - 14, { size: 10.5, color: C.put, weight: '700' });

    // 3. Bottom Open Impact Arena: ONE Net Loss Bar (`-7.79%` below bar!) + Crimson `-23.18%` Recoil Arc + PBO Stamp
    var byTop = ky + kh + 30;
    var byBot = WORLD_H - 36;
    var bH = byBot - byTop;

    var pctMin = -15;
    var pctMax = 20;
    function mapPctY(pct) { return byBot - ((pct - pctMin) / (pctMax - pctMin)) * bH; }
    var yZero = mapPctY(0);

    // Subtle open horizontal zero baseline
    var barZoneL = 152;
    var barZoneR = 456;
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(barZoneL, yZero);
    ctx.lineTo(barZoneR, yZero);
    ctx.stroke();
    drawTag(ctx, '0%', barZoneL - 12, yZero, { size: 9.5, color: C.slate, align: 'right' });

    // Single Spot Ghost Bar (gold, dimmed as recoil crushes it) -> Collapsed Net Bar (`-7.79%`)
    var barW = 58;
    var xSpot = 228;
    var xColl = 356;
    var ySpotTop = mapPctY(collar.spotRetPct);

    ctx.save();
    ctx.globalAlpha *= lerp(0.85, 0.28, pDrop);
    ctx.fillStyle = C.gold;
    ctx.fillRect(xSpot - barW * 0.5, ySpotTop, barW, yZero - ySpotTop);
    ctx.restore();
    drawTag(ctx, '现货', xSpot, byBot + 16, { size: 10, color: C.gold, alpha: 0.72 });

    // Collapsed Collar Net Bar: exact height = -7.79% below 0%, labeled `-7.79%` cleanly BELOW the bar!
    var curTop = lerp(ySpotTop, yZero, pDrop);
    var curBot = lerp(yZero, mapPctY(collar.netRetPct), pDrop);
    var gBar = ctx.createLinearGradient(0, yZero, 0, curBot);
    gBar.addColorStop(0, C.put);
    gBar.addColorStop(1, C.red);
    ctx.fillStyle = gBar;
    ctx.fillRect(xColl - barW * 0.5, curTop, barW, Math.max(4, curBot - curTop));

    if (pDrop > 0.55) {
      drawMathSafe(ctx, collar.netRetPct.toFixed(2) + '\\%', xColl, curBot + 13, {
        size: 12.0, color: '#fecaca', align: 'center', baseline: 'middle', weight: 'bold', alpha: clamp01((pDrop - 0.55) / 0.45)
      });
    }
    drawTag(ctx, '领口净损', xColl, byBot + 16, { size: 10.5, color: '#fca5a5', weight: '700' });

    // Glowing Crimson Recoil Arc throwing `-23.18%` short-call squeeze down into the bar (labeled ON the arc!)
    if (pSnap > 0.12) {
      var aStartX = idxToX(breakIdx + 3.8);
      var aStartY = strikeY - 6;
      var aEndX = xColl + 8;
      var aEndY = curTop - 5;
      var cAX = (aStartX + aEndX) * 0.5 + 82;
      var cAY = ky + kh + 24;
      var curAX = lerp(aStartX, aEndX, pSnap);
      var curAY = lerp(aStartY, aEndY, pSnap);

      ctx.save();
      ctx.strokeStyle = C.red;
      ctx.lineWidth = 3.0;
      ctx.shadowColor = 'rgba(239,68,68,0.65)';
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.moveTo(aStartX, aStartY);
      ctx.quadraticCurveTo(cAX, cAY, curAX, curAY);
      ctx.stroke();
      drawArrowHead(ctx, curAX, curAY, Math.atan2(curAY - cAY, curAX - cAX), 8.5, C.red);
      ctx.restore();

      // Label `-23.18%` cleanly beside the crimson recoil arc midpoint (generous clearance from 09-24 & stamp!)
      if (pSnap > 0.55) {
        var midArcX = 0.25 * aStartX + 0.5 * cAX + 0.25 * aEndX;
        var midArcY = 0.25 * aStartY + 0.5 * cAY + 0.25 * aEndY;
        drawMathPill(ctx, '\\text{卖Call}\\ ' + collar.shortCallPct.toFixed(2) + '\\%', midArcX + 44, midArcY + 14, {
          size: 11.2, color: '#fecaca', border: 'rgba(239,68,68,0.80)', padX: 7, padY: 3, alpha: clamp01((pSnap - 0.55) / 0.45)
        });
      }
    }

    // HEADLINE #2: Crimson `✕ 过拟合` stamp + `PBO 0.67 > 0.50` (right side, spacious & clear)
    if (pStamp > 0.05) {
      var stX = 568;
      var stY = byTop + bH * 0.46;
      var sc = 0.65 + 0.35 * pStamp;
      ctx.save();
      ctx.translate(stX, stY - 12);
      ctx.rotate(-0.10);
      ctx.scale(sc, sc);
      drawPillPath(ctx, -60, -18, 120, 36, 6);
      ctx.fillStyle = 'rgba(127,29,29,0.90)';
      ctx.fill();
      ctx.strokeStyle = C.red;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      drawTag(ctx, '✕ 过拟合', 0, 0, { size: 15.0, color: '#fecaca', weight: '800' });
      ctx.restore();

      drawMathSafe(ctx, '\\mathrm{PBO}\\ ' + collar.pbo.toFixed(2) + '\\ >\\ 0.50', stX, stY + 34, {
        size: 13.0, color: '#fca5a5', align: 'center', baseline: 'middle', weight: 'bold', alpha: clamp01(pStamp)
      });
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // ACT 3: Full-Screen Falsification ② — 股债耦合撞墙 -> 单条 70/30 劈裂
  //        -> Sequential Climax: ONE panel `OOS SR 1.008`, THEN `MaxDD -13.83%`!
  // (ZERO mini-recap panels! ZERO 联合CVaR腔体/100%贴底/关注点分离 text tiers!)
  // ---------------------------------------------------------------------------
  function drawAct3Decouple(ctx, p, sb) {
    var appear = easeOutCubic(seg(p, 0.69, 0.73));
    if (appear <= 0.01) return;

    var pSlam = easeInOutCubic(seg(p, 0.70, 0.77));
    var pSplit = easeOutCubic(seg(p, 0.77, 0.84));
    var pLiftBar = easeInOutCubic(seg(p, 0.82, 0.87));

    // Sequential metric windows (NEVER simultaneous!):
    // Metric A (OOS SR 1.008): active p = 0.83..0.93 (100% lit at Frame 3 p = 0.90!)
    // Metric B (MaxDD -13.83%): active p = 0.93..1.00 (100% lit at finale p = 0.98!)
    var srIn = easeOutCubic(seg(p, 0.83, 0.89));
    var srOut = 1 - easeInOutCubic(seg(p, 0.925, 0.955));
    var srAlpha = srIn * srOut;

    var ddIn = easeOutCubic(seg(p, 0.935, 0.98));

    ctx.save();
    ctx.globalAlpha *= appear;

    // -----------------------------------------------------------------------
    // 1. Single Full-Screen Bar: Slams into w_min -> Cleaves cleanly 70 / 30
    //    Then elevates cleanly to the top strip while the single headline metric plays
    // -----------------------------------------------------------------------
    var barX = 100;
    var barW = 520;
    var barY = lerp(186, 46, pLiftBar);
    var barH = lerp(46, 30, pLiftBar);
    var wMinFrac = clamp(sb.wMinPct / 100, 0.20, 0.30);
    var wallX = barX + barW * wMinFrac;

    if (pSplit < 0.02) {
      // Phase 3A: Unified bar slamming hard left into red w_min wall
      drawPillPath(ctx, barX, barY, barW, barH, 7);
      ctx.fillStyle = 'rgba(30,41,59,0.78)';
      ctx.fill();

      var sliderFrac = lerp(0.70, wMinFrac, pSlam);
      var sliderX = barX + barW * sliderFrac;

      drawPillPath(ctx, barX, barY, Math.max(10, sliderX - barX), barH, 7);
      ctx.fillStyle = 'rgba(247,183,49,0.58)';
      ctx.fill();

      ctx.fillStyle = 'rgba(52,211,153,0.34)';
      ctx.fillRect(sliderX, barY + 2, barX + barW - sliderX - 3, barH - 4);

      // Red metallic w_min bumper wall + sliding carriage
      ctx.fillStyle = C.red;
      ctx.fillRect(wallX - 4, barY - 7, 7, barH + 14);
      ctx.fillStyle = C.ivory;
      ctx.fillRect(sliderX - 3.5, barY - 4, 7, barH + 8);

      drawMathSafe(ctx, 'w_{\\min}', wallX, barY + barH + 20, {
        size: 13.0, color: '#fca5a5', align: 'center', baseline: 'middle', weight: 'bold'
      });

      // Pushing pressure chevrons
      var pushX = lerp(barX + barW - 24, sliderX + 34, pSlam);
      ctx.save();
      ctx.strokeStyle = C.red;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      for (var ci = 0; ci < 3; ci++) {
        var cxp = pushX + ci * 14;
        if (cxp < barX + barW - 10) {
          ctx.beginPath();
          ctx.moveTo(cxp + 7, barY + 12);
          ctx.lineTo(cxp, barY + barH * 0.5);
          ctx.lineTo(cxp + 7, barY + barH - 12);
          ctx.stroke();
        }
      }
      ctx.restore();

      if (pSlam > 0.85) {
        drawSparks(ctx, wallX, barY + barH * 0.5, 9, 16 * clamp01((pSlam - 0.85) / 0.15), p * 5, C.red, 0.95);
      }
      var wallFlash = seg(p, 0.75, 0.79);
      if (wallFlash > 0.01 && wallFlash < 0.99 && typeof root.drawImpactFlash === 'function') {
        root.drawImpactFlash(ctx, wallX, barY + barH * 0.5, 36, wallFlash, { color: C.red, sparks: 8 });
      }
    } else {
      // Phase 3B..3D: Clean 70% / 30% Cleaved Bar (bright, high-contrast crisp chips!)
      var gap = 14 * pSplit;
      var splitX = barX + barW * 0.70;
      var leftW = (splitX - barX) - gap * 0.5;
      var rightX = splitX + gap * 0.5;
      var rightW = (barX + barW) - rightX;
      var barAlpha = lerp(1.0, 0.95, pLiftBar);

      ctx.save();
      ctx.globalAlpha *= barAlpha;

      // Left 70% sleeve (high-contrast bright text on rich dark-gold-cyan fill)
      drawPillPath(ctx, barX, barY, leftW, barH, 6);
      var lg70 = ctx.createLinearGradient(barX, barY, barX + leftW, barY);
      lg70.addColorStop(0, 'rgba(247,183,49,0.28)');
      lg70.addColorStop(1, 'rgba(56,189,248,0.34)');
      ctx.fillStyle = lg70;
      ctx.fill();
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      drawMathSafe(ctx, '70\\%\\ \\text{对冲红利}', barX + leftW * 0.5, barY + barH * 0.5, {
        size: lerp(13.5, 12.2, pLiftBar), color: '#ffffff', align: 'center', baseline: 'middle', weight: 'bold'
      });

      // Right 30% sleeve (high-contrast bright emerald text & rim)
      drawPillPath(ctx, rightX, barY, rightW, barH, 6);
      ctx.fillStyle = 'rgba(16,185,129,0.32)';
      ctx.fill();
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      drawMathSafe(ctx, '30\\%\\ \\text{国债}\\ ' + sb.bondCode, rightX + rightW * 0.5, barY + barH * 0.5, {
        size: lerp(12.5, 11.4, pLiftBar), color: '#ecfdf5', align: 'center', baseline: 'middle', weight: 'bold'
      });

      // Glowing vertical cleaver line while splitting
      if (pLiftBar < 0.7) {
        ctx.save();
        ctx.globalAlpha *= (1 - pLiftBar / 0.7);
        ctx.strokeStyle = C.cyan;
        ctx.lineWidth = 2.4;
        ctx.shadowColor = 'rgba(56,189,248,0.75)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(splitX, barY - 18);
        ctx.lineTo(splitX, barY + barH + 18);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // 2. SINGLE LIT FOCAL METRIC #1 (p = 0.83..0.95, 100% peak at p = 0.90):
    //    ONE full-screen panel + ONE headline number: `OOS SR 1.008`
    // -----------------------------------------------------------------------
    if (srAlpha > 0.01) {
      var axL = 136;
      var axR = 584;
      var axTop = 128;
      var axBot = 368;
      var axH = axBot - axTop;
      var srMax = 1.15;
      function mapSrY(v) { return axBot - (v / srMax) * axH; }

      ctx.save();
      ctx.globalAlpha *= srAlpha;

      // Minimal open axes + golden 1.0 milestone line
      var yOne = mapSrY(1.0);
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = 'rgba(247,183,49,0.70)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(axL, yOne);
      ctx.lineTo(axR, yOne);
      ctx.stroke();
      ctx.restore();
      drawTag(ctx, '1.0', axL - 10, yOne, { size: 10.5, color: C.gold, align: 'right', weight: '700' });

      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(axL, axTop);
      ctx.lineTo(axL, axBot);
      ctx.lineTo(axR, axBot);
      ctx.stroke();

      // 2 dimmed ghost reference bars (opacity 0.15, NO extra numbers!)
      var bw = 72;
      var x1 = 224;
      var x2 = 356;
      var x3 = 488;

      ctx.save();
      ctx.globalAlpha *= 0.15;
      ctx.fillStyle = C.gold;
      ctx.fillRect(x1 - bw * 0.5, mapSrY(sb.spotOosSr), bw, axBot - mapSrY(sb.spotOosSr));
      ctx.fillStyle = C.cyan;
      ctx.fillRect(x2 - bw * 0.5, mapSrY(sb.hedgedOosSr), bw, axBot - mapSrY(sb.hedgedOosSr));
      ctx.restore();

      drawTag(ctx, '现货', x1, axBot + 16, { size: 10.5, color: C.muted, alpha: 0.55 });
      drawTag(ctx, '纯对冲', x2, axBot + 16, { size: 10.5, color: C.muted, alpha: 0.55 });

      // HERO BAR: 70/30 punching past 1.00 -> ONE headline number `OOS SR 1.008`
      var curSr = sb.splitOosSr * srIn;
      var yHero = mapSrY(curSr);
      ctx.save();
      ctx.shadowColor = 'rgba(52,211,153,0.65)';
      ctx.shadowBlur = 18;
      var hGrad = ctx.createLinearGradient(0, yHero, 0, axBot);
      hGrad.addColorStop(0, '#6ee7b7');
      hGrad.addColorStop(1, '#059669');
      ctx.fillStyle = hGrad;
      ctx.fillRect(x3 - bw * 0.5, yHero, bw, axBot - yHero);
      ctx.restore();

      drawTag(ctx, '70/30 分离', x3, axBot + 16, { size: 11.5, color: C.emerald, weight: '700' });

      if (srIn > 0.55) {
        drawMathPill(ctx, '\\mathrm{OOS}\\,\\mathrm{SR}\\ ' + sb.splitOosSr.toFixed(3), x3, yHero - 22, {
          size: 16.0, color: '#d1fae5', border: 'rgba(52,211,153,0.85)', padX: 11, padY: 5, alpha: clamp01((srIn - 0.55) / 0.45)
        });
      }
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // 3. SINGLE LIT FOCAL METRIC #2 (p = 0.935..1.00, sequential finale!):
    //    ONE full-screen panel + ONE headline number: `MaxDD -13.83%`
    // -----------------------------------------------------------------------
    if (ddIn > 0.01) {
      var dL = 136;
      var dR = 584;
      var dTop = 128;
      var dBot = 368;
      var dH = dBot - dTop;
      var ddMaxAbs = 28;
      function mapDdY(negPct) { return dTop + (Math.abs(negPct) / ddMaxAbs) * dH; }

      ctx.save();
      ctx.globalAlpha *= ddIn;

      // Open top-zero baseline
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(dL, dTop);
      ctx.lineTo(dR, dTop);
      ctx.moveTo(dL, dTop);
      ctx.lineTo(dL, dBot);
      ctx.stroke();
      drawTag(ctx, '0%', dL - 10, dTop, { size: 10.5, color: C.slate, align: 'right' });

      var dbw = 88;
      var dxSpot = 264;
      var dxHero = 456;
      var ySpotDd = mapDdY(sb.spotMdd);
      var ySplitDd = mapDdY(lerp(sb.spotMdd, sb.splitMdd, ddIn));

      // Ghost spot drawdown bar (opacity 0.15, NO extra number!)
      ctx.save();
      ctx.globalAlpha *= 0.15;
      ctx.fillStyle = C.red;
      ctx.fillRect(dxSpot - dbw * 0.5, dTop, dbw, ySpotDd - dTop);
      ctx.restore();
      drawTag(ctx, '现货回撤', dxSpot, dTop - 14, { size: 10.5, color: C.muted, alpha: 0.6 });

      // HERO BAR: 70/30 drawdown compressing upward to -13.83%
      ctx.save();
      ctx.shadowColor = 'rgba(52,211,153,0.60)';
      ctx.shadowBlur = 16;
      ctx.fillStyle = C.emerald;
      ctx.fillRect(dxHero - dbw * 0.5, dTop, dbw, Math.max(8, ySplitDd - dTop));
      ctx.restore();
      drawTag(ctx, '70/30 回撤', dxHero, dTop - 14, { size: 11.5, color: C.emerald, weight: '700' });

      // Upward compression arrow from spot DD depth -> 70/30 DD depth
      ctx.save();
      ctx.strokeStyle = C.emerald;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(dxSpot + dbw * 0.5, ySpotDd);
      ctx.lineTo(dxHero, ySpotDd);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(dxHero, ySpotDd);
      ctx.lineTo(dxHero, ySplitDd + 36);
      ctx.stroke();
      drawArrowHead(ctx, dxHero, ySplitDd + 36, -Math.PI * 0.5, 7.5, C.emerald);
      ctx.restore();

      // ONE headline number: `MaxDD -13.83%`
      drawMathPill(ctx, '\\mathrm{MaxDD}\\ ' + sb.splitMdd.toFixed(2) + '\\%', dxHero, ySplitDd + 16, {
        size: 16.0, color: '#d1fae5', border: 'rgba(52,211,153,0.85)', padX: 11, padY: 5
      });

      ctx.restore();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-four-gen-and-falsified'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var model = resolveModel(data);

    var PARETO_FULL = { x: 64, y: 42, w: 590, h: 334 };
    var PARETO_THUMB = { x: 24, y: 20, w: 100, h: 64 }; // <= 14% width subtle top-left thumbnail during Act 2

    function evalTween(ctx, prog, fromR, toR, fn) {
      if (typeof root.tweenTransform === 'function') {
        return root.tweenTransform(ctx, prog, fromR, toR, fn);
      }
      var e = easeInOutCubic(prog);
      var r = {
        x: lerp(fromR.x, toR.x, e),
        y: lerp(fromR.y, toR.y, e),
        w: lerp(fromR.w, toR.w, e),
        h: lerp(fromR.h, toR.h, e)
      };
      if (typeof fn === 'function') fn(ctx, r, e);
      return r;
    }

    return root.createStudioStage(el, {
      title: '四代凸优化演进与两条证伪路线',
      height: WORLD_H,
      duration: 13.0,
      draw: function (ctx, viewW, viewH, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, viewW, viewH);

        if (st && typeof st.setSubtitle === 'function') {
          if (p < 0.35) {
            st.setSubtitle('四代演进：MV/SemiVar/CVaR 深陷高摩擦区；$\\mathrm{DRO}(\\rho=0.05)$ 跃升，两期+滞回达 $\\mathrm{SR}=0.614$。');
          } else if (p < 0.68) {
            st.setSubtitle('证伪① 领口 Collar：924 暴涨击穿卖 Call，右尾轧空 $-23.18\\%$，且 $\\mathrm{PBO}=0.67>0.50$ 淘汰。');
          } else if (p < 0.93) {
            st.setSubtitle('证伪② 股债分离：联合 CVaR 撞死在 $w_{\\min}$；拆分 $70\\%$ 对冲红利 $+30\\%$ 国债解锁 $\\mathrm{OOS}\\,\\mathrm{SR}=1.008$。');
          } else {
            st.setSubtitle('70/30 关注点分离同时将 8.2 年最大回撤压低至 $\\mathrm{MaxDD}=-13.83\\%$。');
          }
        }

        // Cinematic micro-shake on 924 short-call ceiling snap (p = 0.44..0.51) & w_min wall slam (p = 0.75..0.79)
        var snapImp = Math.sin(seg(p, 0.44, 0.51) * Math.PI);
        var slamImp = Math.sin(seg(p, 0.75, 0.79) * Math.PI) * 0.65;
        var shakeImp = Math.max(snapImp, slamImp);
        var shake = (shakeImp > 0.01 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 3.6, freq: 44 })
          : null;

        var cam = typeof root.applyCamera === 'function'
          ? root.applyCamera(ctx, viewW, viewH, WORLD_W, WORLD_H, KEYFRAMES, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // Act 1: Full-screen -> shrinks to <=14% dimmed thumbnail (opacity 0.15) -> cleanly wiped before Act 3!
        var pDock1 = seg(p, 0.30, 0.38);
        var act1Wipe = 1 - easeInOutCubic(seg(p, 0.63, 0.68));
        if (act1Wipe > 0.01) {
          var act1Opacity = lerp(1.0, 0.15, easeInOutCubic(pDock1)) * act1Wipe;
          evalTween(ctx, pDock1, PARETO_FULL, PARETO_THUMB, function (c, rect, dp) {
            drawAct1Frontier(c, rect, p, dp, model.fourGen, act1Opacity);
          });
        }

        // Act 2: Full-screen 924 Collar Snap -> clean wipe before Act 3
        if (p >= 0.36 && p < 0.70) {
          drawAct2Collar924(ctx, p, model.collar);
        }

        // Act 3: Clean full-screen 70/30 split -> sequential OOS SR 1.008 then MaxDD -13.83%
        if (p >= 0.69) {
          drawAct3Decouple(ctx, p, model.stockBond);
        }

        cam.reset(ctx);
        if (shake && typeof shake.restore === 'function') {
          shake.restore(ctx);
        }

        // Crimson edge-vignette pulse right on the 924 short-call snap
        if (snapImp > 0.01 && typeof root.drawVignettePulse === 'function') {
          root.drawVignettePulse(ctx, viewW, viewH, snapImp * 0.85, C.red);
        }
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
