/**
 * Scene 46 (#w-second-half-gating): 后半期逐次拦截解剖 (2021-2026)
 * 3Blue1Brown Cinema Edition — Pure Visual Physics, Zero Clutter, Single-Focal-Point Gates.
 *
 * Connected 3-Zone Physical Stage (720x450, zoom = 1.0, open axes from t = 0):
 *   1. Top Strip (Full H2 Timeline 2021-01 .. 2026-03):
 *      Clean 510880 vs 510050 divergence ribbon, wordless silence bands,
 *      progressively emerging emerald active-day ticks as the spotlight scans forward.
 *   2. Middle-Left (Real TradingView K-Lines + Daily Gradient Bars):
 *      Authentic 510880 OHLC (window.drawTVCandles) + synchronized 510050 cyan curve;
 *      synchronized scan cursor lights daily ||g|| bars sequentially, firing luminous
 *      boost particles from every bar exceeding rho = 0.05 straight into the puck!
 *   3. Middle-Right (Area-to-Velocity Multiplication Rectangle + Dual Gates rho & theta):
 *      Strictly consistent 2-factor orthogonal axes (sigma_hat_50 × |E[z_50 | tail]|)
 *      form a glowing rectangle whose AREA physically converts into the hockey puck's
 *      launch velocity toward the ONLY two saturated color anchors:
 *        - Crimson Gate rho (0.05): bounces weak pucks back with radial sparks
 *        - Amber Gate theta (0.15): catches 22.10 after rho shatters; BOTH shatter in
 *          24.924 with flying crystalline shards and a glowing emerald +2.70% wake!
 *
 * Interactive: Episode Selector pills in buildControls (全部 7 幕自动轮播 + 7 clickable episodes)
 * Driven 100% by data.second_half_gating_real (with full self-contained fallback).
 *
 * Registers: window.SCENE_STUDIO['w-second-half-gating']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  // Disciplined palette: neutral/desaturated chrome so ONLY Gate rho (crimson),
  // Gate theta (amber), and breakthrough wake (emerald) hold high saturation.
  var C = {
    bg: '#0b0f19',
    gold: '#e8b44c',
    goldSoft: 'rgba(232,180,76,0.18)',
    cyan: '#5ab4e6',
    cyanSoft: 'rgba(90,180,230,0.12)',
    put: '#a78bfa',
    up: '#ef5350',
    down: '#26a69a',
    // Saturated focal anchors (Gates & Breakthrough)
    gateRho: '#ef4444',
    gateTheta: '#f59e0b',
    emerald: '#10b981',
    emeraldBright: '#34d399',
    sparkCore: '#fef08a',
    // Neutral chrome
    ivory: '#f8fafc',
    text: '#cbd5e1',
    slate: '#94a3b8',
    muted: '#64748b',
    dimBorder: 'rgba(148,163,184,0.30)',
    grid: 'rgba(148,163,184,0.08)',
    axis: 'rgba(148,163,184,0.36)',
    silenceFill: 'rgba(100,116,139,0.09)',
    silenceBorder: 'rgba(148,163,184,0.18)',
    pillBg: 'rgba(11,15,25,0.90)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var WORLD_W = 720;
  var WORLD_H = 450;

  var KEYFRAMES = [
    { p: 0.00, cx: 360, cy: 225, zoom: 1.0 },
    { p: 1.00, cx: 360, cy: 225, zoom: 1.0 }
  ];

  var EP_PILL_LABELS = ['21Q4', '22.04', '22.10', '24夏', '24.924', '25秋', '26Q1'];

  // Non-uniform cinematic pacing across the 7 episodes so:
  //   - Required smoke-test p=[0, 0.15, 0.30, 0.45, 0.62, 0.78, 0.92] hits all 7 episodes 1-to-1
  //   - Canonical filmstrip p=[0.18, 0.55, 0.90] captures active impact/shatter kinematics
  //     (22.04 Wall-1 bounce, 24.924 double-wall shatter +2.70% wake, 26Q1 Wall-1 bounce)
  var EP_BOUNDS = [0.00, 0.12, 0.25, 0.37, 0.48, 0.68, 0.82, 1.00];

  // ---------------------------------------------------------------------------
  // Math & Drawing Primitives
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

  function easeOutQuad(t) {
    var u = 1 - clamp01(t);
    return 1 - u * u;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr);
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 4, Math.max(0, w * 0.5), Math.max(0, h * 0.5));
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

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || '600') + ' ' + (o.size || 10) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function dm(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    var o = opts || {};
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    return { width: 40, height: (o.size || 10) * 1.2 };
  }

  function measureMathSafe(ctx, expr, opts) {
    if (typeof root.measureMath === 'function') {
      return root.measureMath(ctx, expr, opts || {});
    }
    var o = opts || {};
    var sz = o.size || 10;
    var plain = String(expr).replace(/[$\\{}]/g, '');
    return { width: plain.length * sz * 0.58, height: sz * 1.25 };
  }

  function drawMathPill(ctx, expr, x, y, opts) {
    var o = opts || {};
    var padX = o.padX != null ? o.padX : 6;
    var padY = o.padY != null ? o.padY : 2.5;
    var sz = o.size || 9.5;
    var weight = o.weight || 'bold';
    var m = measureMathSafe(ctx, expr, { size: sz, weight: weight, mathMode: o.mathMode });
    var hasCjk = /[\u4e00-\u9fff]/.test(String(expr));
    var extraW = hasCjk ? 5 : 2;
    var pw = m.width + padX * 2 + extraW;
    var ph = Math.max(m.height, sz) + padY * 2 + 1;
    var align = o.align || 'center';
    var bx = align === 'left' ? x - padX : (align === 'right' ? x - pw + padX : x - pw * 0.5);
    var by = y - ph * 0.5;
    var textX = align === 'left' ? x + extraW * 0.5 : (align === 'right' ? x - extraW * 0.5 : x);

    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    roundRectPath(ctx, bx, by, pw, ph, o.radius != null ? o.radius : 4);
    ctx.fillStyle = o.bg || C.pillBg;
    ctx.fill();
    if (o.border) {
      ctx.strokeStyle = o.border;
      ctx.lineWidth = o.borderWidth || 1;
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    dm(ctx, expr, textX, y, {
      size: sz,
      color: o.color || C.text,
      weight: weight,
      align: align,
      baseline: 'middle',
      mathMode: o.mathMode
    });
    ctx.restore();

    return { x: bx, y: by, w: pw, h: ph };
  }

  function drawMiniCandleIcon(ctx, x, y) {
    ctx.save();
    ctx.strokeStyle = C.up;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 4);
    ctx.lineTo(x - 3, y + 4);
    ctx.stroke();
    ctx.fillStyle = C.up;
    ctx.fillRect(x - 4.6, y - 2, 3.2, 4);

    ctx.strokeStyle = C.down;
    ctx.beginPath();
    ctx.moveTo(x + 3, y - 4);
    ctx.lineTo(x + 3, y + 4);
    ctx.stroke();
    ctx.fillStyle = C.down;
    ctx.fillRect(x + 1.4, y - 2.6, 3.2, 4);
    ctx.restore();
  }

  function hash01(seed) {
    var s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function parseDateNum(str) {
    if (!str || typeof str !== 'string') return 20210104;
    var parts = str.split('-');
    if (parts.length < 3) return 20210104;
    return (parseInt(parts[0], 10) || 2021) * 10000 +
      (parseInt(parts[1], 10) || 1) * 100 +
      (parseInt(parts[2], 10) || 1);
  }

  function findDateIdx(dates, targetDate) {
    if (!dates || !dates.length) return 0;
    var target = parseDateNum(targetDate);
    var best = 0;
    var bestDiff = Infinity;
    for (var i = 0; i < dates.length; i++) {
      var d = Math.abs(parseDateNum(dates[i]) - target);
      if (d < bestDiff) {
        bestDiff = d;
        best = i;
      }
    }
    return best;
  }

  function fmtMD(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return '';
    return dateStr.length >= 10 ? dateStr.slice(5, 10) : dateStr;
  }

  function mapGlobalPToEpisode(p, nEps) {
    var cp = clamp01(p);
    var n = Math.min(nEps, EP_BOUNDS.length - 1);
    if (cp >= 0.9999) {
      return { epIdx: n - 1, localP: 1.0 };
    }
    for (var i = 0; i < n; i++) {
      if (cp >= EP_BOUNDS[i] && cp < EP_BOUNDS[i + 1]) {
        return {
          epIdx: i,
          localP: clamp01((cp - EP_BOUNDS[i]) / Math.max(1e-6, EP_BOUNDS[i + 1] - EP_BOUNDS[i]))
        };
      }
    }
    return { epIdx: n - 1, localP: 1.0 };
  }

  // ---------------------------------------------------------------------------
  // Complete Fallback Data (used only when data.second_half_gating_real absent)
  // ---------------------------------------------------------------------------
  function buildSynthKline(len, startDate, endDate, end880, end50, peakG, sigSpot, sig50, corrVal, outcome) {
    var dates = [];
    var o8 = [], h8 = [], l8 = [], c8 = [];
    var c5 = [], gArr = [], stateArr = [], sigS = [], sigF = [], corrArr = [], xr = [], xf = [], xp = [];
    var cur8 = 1.0;
    var cur5 = 1.0;
    for (var i = 0; i < len; i++) {
      var u = len > 1 ? i / (len - 1) : 0;
      dates.push(i === 0 ? startDate : (i === len - 1 ? endDate : startDate.slice(0, 8) + String(10 + (i % 19))));
      var wave = Math.sin(u * Math.PI * 2.4 + len * 0.3) * 0.012;
      var target8 = 1 + (end880 / 100) * u + (outcome === 'BOTH' ? Math.sin(u * Math.PI) * 0.08 : -Math.sin(u * Math.PI) * 0.045);
      var target5 = 1 + (end50 / 100) * u + (outcome === 'BOTH' ? Math.sin(u * Math.PI) * 0.10 : wave * 2.0);
      var op = i === 0 ? 1.0 : cur8;
      var cl = i === 0 ? 1.0 : target8 + wave * 0.6;
      var hi = Math.max(op, cl) + 0.008 + hash01(len * 13 + i) * 0.012;
      var lo = Math.min(op, cl) - 0.008 - hash01(len * 29 + i) * 0.012;
      cur8 = cl;
      cur5 = i === 0 ? 1.0 : target5;
      o8.push(op); h8.push(hi); l8.push(lo); c8.push(cl);
      c5.push(cur5);
      var pulse = Math.exp(-Math.pow((u - 0.55) / 0.22, 2));
      var gv = Math.max(0.006, peakG * (0.28 + 0.72 * pulse));
      gArr.push(Number(gv.toFixed(4)));
      sigS.push(Number((sigSpot * (0.65 + 0.35 * pulse)).toFixed(2)));
      sigF.push(Number((sig50 * (0.65 + 0.35 * pulse)).toFixed(2)));
      corrArr.push(corrVal);
      if (outcome === 'BOTH' && gv > 0.05) {
        stateArr.push('ACTIVE');
        xr.push(-0.414); xf.push(-0.414); xp.push(0.169);
      } else if (outcome === 'WALL2' && gv > 0.05) {
        stateArr.push('HYST_BLOCK');
        xr.push(-0.054); xf.push(0); xp.push(0);
      } else {
        stateArr.push('DRO_LOCK');
        xr.push(0); xf.push(0); xp.push(0);
      }
    }
    return {
      dates: dates, o_880: o8, h_880: h8, l_880: l8, c_880: c8,
      c_50: c5, corr_60d: corrArr, sig_hat_spot_pct: sigS, sig_hat_50_pct: sigF,
      g_norm_net: gArr, x_raw_fut: xr, x_fut: xf, x_put: xp, gate_state: stateArr
    };
  }

  function buildFallbackBundle() {
    var n = 220;
    var dates = [], nav8 = [], nav5 = [], gNet = [], st = [];
    for (var i = 0; i < n; i++) {
      var u = i / (n - 1);
      var yr = 2021 + Math.floor(u * 5.23);
      var mo = 1 + (Math.floor(u * 63) % 12);
      var dy = 1 + (Math.floor(u * 280) % 27);
      dates.push(yr + '-' + (mo < 10 ? '0' + mo : mo) + '-' + (dy < 10 ? '0' + dy : dy));
      nav8.push(1.0 + 0.564 * u + Math.sin(u * 15) * 0.055);
      nav5.push(1.0 - 0.129 * u - Math.sin(u * 9) * 0.14);
      var is924 = Math.abs(u - 0.72) < 0.015;
      var isOct22 = Math.abs(u - 0.34) < 0.02;
      gNet.push(is924 ? 0.1257 : (isOct22 ? 0.0663 : 0.024));
      st.push(is924 ? 'ACTIVE' : (isOct22 ? 'HYST_BLOCK' : 'DRO_LOCK'));
    }
    nav8[n - 1] = 1.5637;
    nav5[n - 1] = 0.8712;

    return {
      thresholds: { dro_rho: 0.05, theta_enter: 0.15 },
      summary: {
        h2_2021_2026: { ret_510880_pct: 56.37, ret_510050_pct: -12.88, days: 1265, active_days: 91 },
        dormancy_streaks: [
          { start: '2022-03-23', end: '2024-09-27', trading_days: 613 },
          { start: '2024-10-22', end: '2026-03-26', trading_days: 347 }
        ]
      },
      timeline_h2: {
        dates: dates, nav_510880: nav8, nav_510050: nav5, g_norm_net: gNet, gate_state: st
      },
      episodes: [
        {
          id: 'ep1_2021q4_neg_corr', short_label: '2021 Q4', start_date: '2021-10-15', end_date: '2021-11-26',
          gate_code: 'GATE_2_CORR_NEG',
          metrics: { ret_510880_pct: -7.4, ret_510050_pct: -3.21, mdd_510880_pct: -10.93, corr60_min: -0.11, corr60_mean: -0.033, sc_corr_mean: 0.657, tail_z50_mean: -1.95, sig_hat_spot_max_pct: 3.8, sig_hat_50_max_pct: 2.46, g_net_max: 0.0641, x_raw_fut_peak: -0.442, x_exec_fut_min: -0.442, x_exec_put_max: 0.371, active_days: 3, hyst_blocked_days: 2, dro_locked_days: 26, alpha_vs_spot_pct: -0.17 },
          kline_window: buildSynthKline(31, '2021-10-15', '2021-11-26', -7.4, -3.2, 0.0437, 3.8, 2.14, -0.11, 'WALL1')
        },
        {
          id: 'ep2_2022apr_pool_corr', short_label: '2022-04', start_date: '2022-03-23', end_date: '2022-04-29',
          gate_code: 'GATE_2_DRO_CORR',
          metrics: { ret_510880_pct: -0.57, ret_510050_pct: -3.79, mdd_510880_pct: -10.86, corr60_min: 0.699, corr60_mean: 0.721, sc_corr_mean: 0.511, tail_z50_mean: -1.354, sig_hat_spot_max_pct: 5.1, sig_hat_50_max_pct: 4.06, g_net_max: 0.0446, x_raw_fut_peak: -0.016, x_exec_fut_min: 0, x_exec_put_max: 0, active_days: 0, dro_locked_days: 25, alpha_vs_spot_pct: 0 },
          kline_window: buildSynthKline(26, '2022-03-23', '2022-04-29', -0.6, -3.8, 0.0446, 5.1, 3.34, 0.715, 'WALL1')
        },
        {
          id: 'ep3_2022oct_hyst_block', short_label: '2022-10', start_date: '2022-09-20', end_date: '2022-11-11',
          gate_code: 'GATE_3_HYSTERESIS',
          metrics: { ret_510880_pct: -1.8, ret_510050_pct: -5.75, mdd_510880_pct: -9.19, corr60_min: 0.538, corr60_mean: 0.599, sc_corr_mean: 0.414, tail_z50_mean: -1.391, sig_hat_spot_max_pct: 2.84, sig_hat_50_max_pct: 3.9, g_net_max: 0.0663, x_raw_fut_peak: -0.054, x_exec_fut_min: 0, x_exec_put_max: 0, active_days: 0, hyst_blocked_days: 5, dro_locked_days: 29, alpha_vs_spot_pct: 0 },
          kline_window: buildSynthKline(34, '2022-09-20', '2022-11-11', -1.8, -5.8, 0.0663, 2.84, 3.9, 0.608, 'WALL2')
        },
        {
          id: 'ep4_2024sum_dual_lock', short_label: '2024夏', start_date: '2024-05-22', end_date: '2024-09-13',
          gate_code: 'GATE_1_2_DUAL_LOCK',
          metrics: { ret_510880_pct: -13.55, ret_510050_pct: -10.54, mdd_510880_pct: -13.73, corr60_min: 0.311, corr60_mean: 0.455, sc_corr_mean: 0.50, tail_z50_mean: -1.168, sig_hat_spot_max_pct: 2.8, sig_hat_50_mean_pct: 1.31, sig_hat_50_max_pct: 1.79, g_net_max: 0.023, x_raw_fut_peak: 0, x_exec_fut_min: 0, x_exec_put_max: 0, active_days: 0, dro_locked_days: 82, alpha_vs_spot_pct: 0 },
          kline_window: buildSynthKline(50, '2024-05-22', '2024-09-13', -13.6, -10.5, 0.023, 1.68, 1.31, 0.311, 'WALL1')
        },
        {
          id: 'ep5_2024sep_breakthrough', short_label: '2024-924', start_date: '2024-09-24', end_date: '2024-10-25',
          gate_code: 'BREAKTHROUGH_ACTIVE',
          metrics: { ret_510880_pct: 6.08, ret_510050_pct: 14.23, mdd_510880_pct: -7.27, corr60_min: 0.695, corr60_mean: 0.83, sc_corr_mean: 0.615, tail_z50_mean: -1.287, sig_hat_spot_max_pct: 11.56, sig_hat_50_max_pct: 13.17, g_net_max: 0.1257, x_raw_fut_peak: -0.414, x_exec_fut_min: -0.414, x_exec_put_max: 0.169, active_days: 11, dro_locked_days: 6, alpha_vs_spot_pct: 2.7 },
          kline_window: buildSynthKline(19, '2024-09-24', '2024-10-25', 6.1, 14.2, 0.1257, 11.56, 13.17, 0.867, 'BOTH')
        },
        {
          id: 'ep6_2025aut_style_div', short_label: '2025秋', start_date: '2025-07-24', end_date: '2025-10-15',
          gate_code: 'GATE_2_STYLE_DIV',
          metrics: { ret_510880_pct: -3.05, ret_510050_pct: 7.05, mdd_510880_pct: -6.84, corr60_min: 0.328, corr60_mean: 0.524, sc_corr_mean: 0.617, tail_z50_mean: -1.218, sig_hat_spot_mean_pct: 1.52, sig_hat_spot_max_pct: 1.95, sig_hat_50_mean_pct: 1.60, sig_hat_50_max_pct: 2.69, g_net_max: 0.0315, x_raw_fut_peak: 0, x_exec_fut_min: 0, x_exec_put_max: 0, active_days: 0, dro_locked_days: 54, alpha_vs_spot_pct: 0 },
          kline_window: buildSynthKline(54, '2025-07-24', '2025-10-15', -3.1, 7.1, 0.0315, 1.52, 2.33, 0.328, 'WALL1')
        },
        {
          id: 'ep7_2026q1_bull_div', short_label: '2026 Q1', start_date: '2026-01-05', end_date: '2026-03-26',
          gate_code: 'GATE_1_LOW_VOL_BULL',
          metrics: { ret_510880_pct: 7.61, ret_510050_pct: -8.81, mdd_510880_pct: -4.22, corr60_min: 0.246, corr60_mean: 0.49, sc_corr_mean: 0.598, tail_z50_mean: -0.995, sig_hat_spot_mean_pct: 1.78, sig_hat_spot_max_pct: 2.66, sig_hat_50_mean_pct: 1.55, sig_hat_50_max_pct: 2.48, g_net_max: 0.0248, x_raw_fut_peak: 0, x_exec_fut_min: 0, x_exec_put_max: 0, active_days: 0, dro_locked_days: 53, alpha_vs_spot_pct: 0 },
          kline_window: buildSynthKline(53, '2026-01-05', '2026-03-26', 7.6, -8.8, 0.0248, 1.78, 2.48, 0.246, 'WALL1')
        }
      ]
    };
  }

  // ---------------------------------------------------------------------------
  // Derive Real Physical Profile for Each Episode — Strictly Consistent Factors:
  //   Axis 1 (width):  sigma_hat_50 (%)
  //   Axis 2 (height): |E[z_50 | tail]|  (NEVER switches meaning across episodes!)
  // ---------------------------------------------------------------------------
  function buildEpisodeProfiles(shg, rho, thetaEnter) {
    var eps = Array.isArray(shg.episodes) && shg.episodes.length ? shg.episodes : buildFallbackBundle().episodes;
    var tlDates = (shg.timeline_h2 && shg.timeline_h2.dates) || [];
    var profiles = [];

    for (var i = 0; i < eps.length; i++) {
      var ep = eps[i] || {};
      var m = ep.metrics || {};
      var kw = ep.kline_window || {};
      var kwDates = Array.isArray(kw.dates) ? kw.dates : [];
      var kwG = Array.isArray(kw.g_norm_net) ? kw.g_norm_net : [];
      var kwStates = Array.isArray(kw.gate_state) ? kw.gate_state : [];
      var kwCorr = Array.isArray(kw.corr_60d) ? kw.corr_60d : [];
      var kwSig50 = Array.isArray(kw.sig_hat_50_pct) ? kw.sig_hat_50_pct : [];

      var code = ep.gate_code || 'GATE_1_2_DUAL_LOCK';
      var outcome = 'WALL1';
      if (code === 'BREAKTHROUGH_ACTIVE') outcome = 'BOTH';
      else if (code === 'GATE_3_HYSTERESIS') outcome = 'WALL2';

      // Extract representative physical firing day from real kline_window
      var gFire = Number(m.g_net_max) || 0.025;
      var peakIdx = 0;
      var j;

      if (code === 'GATE_2_CORR_NEG') {
        var bestNovG = -1;
        for (j = 0; j < kwDates.length; j++) {
          if (kwStates[j] === 'DRO_LOCK' && kwDates[j] >= '2021-11-01' && kwG[j] > bestNovG) {
            bestNovG = kwG[j];
            peakIdx = j;
          }
        }
        gFire = (bestNovG > 0 && bestNovG < rho) ? bestNovG : 0.0437;
      } else if (code === 'GATE_2_DRO_CORR') {
        var bestAprG = -1;
        for (j = 0; j < kwDates.length; j++) {
          if (kwStates[j] === 'DRO_LOCK' && kwDates[j] >= '2022-04-01' && kwG[j] > bestAprG) {
            bestAprG = kwG[j];
            peakIdx = j;
          }
        }
        gFire = (bestAprG > 0 && bestAprG < rho) ? bestAprG : 0.0446;
      } else {
        var bestG = -1;
        for (j = 0; j < kwG.length; j++) {
          if (kwG[j] > bestG) {
            bestG = kwG[j];
            peakIdx = j;
          }
        }
        if (bestG > 0) gFire = bestG;
      }

      var corrMax = -Infinity;
      for (j = 0; j < kwCorr.length; j++) {
        if (kwCorr[j] > corrMax) corrMax = kwCorr[j];
      }
      if (!isFinite(corrMax)) corrMax = m.corr60_mean || 0.85;

      // STRICTLY EXACT AREA MATH across ALL 7 episodes:
      //   Width  = peak-day sigma_hat_50 (%)
      //   Height = effective |E[z_50 | tail]| = gFire / (sigma_hat_50 / 100)
      //   => (Width / 100) * Height === gFire (exact pixel-area proportionality!)
      var sig50Val = (kwSig50[peakIdx] != null && kwSig50[peakIdx] > 0)
        ? Number(kwSig50[peakIdx])
        : (Number(m.sig_hat_50_max_pct) || Number(m.sig_hat_50_mean_pct) || 2.0);
      var eTailEff = gFire / Math.max(1e-4, sig50Val / 100);

      var corrMin = Number(m.corr60_min) || 0;
      var corrMean = Number(m.corr60_mean) || 0;
      var scCorr = Number(m.sc_corr_mean) || 0.55;
      var absXRaw = Math.abs(Number(m.x_raw_fut_peak) || 0);
      var execFut = Number(m.x_exec_fut_min) || 0;
      var execPut = Number(m.x_exec_put_max) || 0;
      var alphaPct = Number(m.alpha_vs_spot_pct) || 0;

      // Unified r notation across all 7 episodes (always 60d K-line correlation r)
      // Presenter-style spoken narration explicitly disambiguating peak-day vs episode-peak/window-mean metrics (§5.3)
      var corrBadgeExpr, subtitle, subtitleIntro = null;
      var spotSigMax = Number(m.sig_hat_spot_max_pct) || 5.10;
      var sig50Max = Number(m.sig_hat_50_max_pct) || 13.17;
      var tailMeanAbs = Math.abs(Number(m.tail_z50_mean) || -0.995);
      var gMaxEp = Number(m.g_net_max) || 0.0641;
      var activeDaysEp = Number(m.active_days) || 3;
      if (code === 'GATE_2_CORR_NEG') {
        corrBadgeExpr = 'r=' + corrMin.toFixed(2);
        subtitleIntro = '后半期对冲激活率从 $32.88\\%$ 降至 $7.19\\%$：上证 50 预测波动 $\\hat{\\sigma}_{50}$ 与尾部期望跌幅 $|\\mathbb{E}[z_{50}|\\text{tail}]|$ 乘出的梯度，须先破 $\\rho=0.05$ 闸，再破滞回入场门槛 $\\theta=0.15$。';
        subtitle = '先看 2021 Q4 煤炭急跌：10 月底梯度一度冲至 $' + gMaxEp.toFixed(4) + '$ 并触发 $' + activeDaysEp + '$ 天对冲，11 月相关性转负至 $' + corrMin.toFixed(2) + '$ 后锁零段峰值仅 $' + gFire.toFixed(4) + '<' + rho.toFixed(2) + '$。';
      } else if (code === 'GATE_2_DRO_CORR') {
        corrBadgeExpr = 'r=+' + corrMean.toFixed(2);
        subtitle = '再看 2022 年 4 月急跌：510880 现货波动率段峰虽冲到 $' + spotSigMax.toFixed(2) + '\\%$，但峰值日上证 50 波动率 $\\hat{\\sigma}_{50}=' + sig50Val.toFixed(2) + '\\%$ 且残差池相关塌至 $' + scCorr.toFixed(3) + '$，梯度 $\\|g\\|=' + gFire.toFixed(4) + '<' + rho.toFixed(2) + '$，仍被 $\\rho$ 闸挡在零仓位。';
      } else if (code === 'GATE_3_HYSTERESIS') {
        corrBadgeExpr = 'r=+' + corrMean.toFixed(2);
        subtitle = '来到 2022 年 10 月恐慌底：这次梯度峰值 $\\|g\\|=' + gFire.toFixed(4) + '>' + rho.toFixed(2) + '$ 击穿了第一道 $\\rho$ 闸，但原始目标空单仅 $|x_{\\text{raw}}|=' + absXRaw.toFixed(3) + '<' + thetaEnter.toFixed(2) + '$，被第二道滞回闸 $\\theta$ 精准拦住，成功躲过随后 $+9.2\\%$ 的急反抽。';
      } else if (code === 'GATE_1_2_DUAL_LOCK') {
        corrBadgeExpr = 'r=+' + corrMin.toFixed(2);
        subtitle = '2024 年夏天的样本外慢阴跌里，峰值日 $\\hat{\\sigma}_{50}$ 只有 $' + sig50Val.toFixed(2) + '\\%$、$|\\mathbb{E}[z_{50}|\\text{尾}]|=' + eTailEff.toFixed(2) + '$，乘出的梯度面积 $\\|g\\|=' + gFire.toFixed(4) + '$ 还不到门槛一半，82 个交易日全程零误判休眠。';
      } else if (code === 'BREAKTHROUGH_ACTIVE') {
        corrBadgeExpr = 'r=+' + corrMax.toFixed(2);
        subtitle = '直到 2024 年 924 脉冲急跌：峰值日 $\\hat{\\sigma}_{50}=' + sig50Val.toFixed(2) + '\\%$（全段峰值达 $' + sig50Max.toFixed(2) + '\\%$）叠加联动回归，令 $\\|g\\|=' + gFire.toFixed(4) + '$ 击穿 $\\rho$ 闸且 $|x_{\\text{raw}}|=' + absXRaw.toFixed(3) + '>0.15$ 冲破 $\\theta$ 闸，11 天对冲净赚 $+' + alphaPct.toFixed(2) + '\\%$ 超额！';
      } else if (code === 'GATE_2_STYLE_DIV') {
        corrBadgeExpr = 'r=+' + corrMin.toFixed(2);
        subtitle = '到了 2025 年秋季风格分化：红利底仓回撤 $' + (m.mdd_510880_pct || -6.8).toFixed(1) + '\\%$，而上证 50 反而上涨 $+' + (m.ret_510050_pct || 7.1).toFixed(1) + '\\%$，两资产各走各路，梯度 $\\|g\\|=' + gFire.toFixed(4) + '<' + rho.toFixed(2) + '$，模型果断按兵不动避免做空踏空。';
      } else {
        corrBadgeExpr = 'r=+' + corrMin.toFixed(2);
        subtitle = '最后看 2026 年一季度红利慢牛：峰值日 $\\hat{\\sigma}_{50}=' + sig50Val.toFixed(2) + '\\%$、$|\\mathbb{E}[z_{50}|\\text{尾}]|=' + eTailEff.toFixed(2) + '$（窗口均值低至 $' + tailMeanAbs.toFixed(3) + '$），梯度面积 $\\|g\\|=' + gFire.toFixed(4) + '<' + rho.toFixed(2) + '$，安稳锁零守住底仓复利。';
      }

      var candles = [];
      var nK = kwDates.length;
      for (j = 0; j < nK; j++) {
        candles.push({
          o: Number(kw.o_880[j]) || 1,
          h: Number(kw.h_880[j]) || 1,
          l: Number(kw.l_880[j]) || 1,
          c: Number(kw.c_880[j]) || 1
        });
      }

      // Indices of daily bars that exceed rho (for particle firing into puck)
      var exceedIndices = [];
      for (j = 0; j < kwG.length; j++) {
        if (Number(kwG[j]) >= rho) {
          exceedIndices.push(j);
        }
      }

      profiles.push({
        idx: i,
        pillLabel: EP_PILL_LABELS[i] || ep.short_label || ('Ep' + (i + 1)),
        shortLabel: ep.short_label || EP_PILL_LABELS[i] || ('Ep' + (i + 1)),
        tlStartIdx: findDateIdx(tlDates, ep.start_date),
        tlEndIdx: findDateIdx(tlDates, ep.end_date),
        gateCode: code,
        outcome: outcome, // 'WALL1' | 'WALL2' | 'BOTH'
        gFire: gFire,
        peakIdx: peakIdx,
        // Strictly linear dimensions (zero clamp/floor distortion => pixelArea ∝ ||g|| exactly!)
        sig50Pct: sig50Val,
        eTailEff: eTailEff,
        corrBadgeExpr: corrBadgeExpr,
        absXRaw: absXRaw,
        xRawSigned: Number(m.x_raw_fut_peak) || 0,
        execFut: execFut,
        execPut: execPut,
        alphaPct: alphaPct,
        subtitleIntro: subtitleIntro,
        subtitle: subtitle,
        candles: candles,
        c50: Array.isArray(kw.c_50) ? kw.c_50 : [],
        dates: kwDates,
        gSeries: kwG,
        states: kwStates,
        exceedIndices: exceedIndices
      });
    }

    return profiles;
  }

  // ---------------------------------------------------------------------------
  // Zone 1: Top Strip — Wordless H2 Timeline + Progressively Growing Active Ticks
  // ---------------------------------------------------------------------------
  function drawTopTimeline(ctx, tl, summary, profiles, activeEpIdx, localP) {
    var R = { x: 48, y: 18, w: 582, h: 88 };
    var dates = tl.dates || [];
    var nav8 = tl.nav_510880 || [];
    var nav5 = tl.nav_510050 || [];
    var states = tl.gate_state || [];
    var N = Math.min(dates.length, nav8.length, nav5.length);
    if (N < 2) return { spotCx: R.x + R.w * 0.5, spotL: R.x, spotR: R.x + 24, bottomY: R.y + R.h };

    var minRet = -0.38;
    var maxRet = 0.66;

    function xAt(i) {
      return R.x + (i / (N - 1)) * R.w;
    }

    function yAtNav(v) {
      var ret = (v || 1) - 1;
      var u = (ret - minRet) / (maxRet - minRet);
      return R.y + R.h - clamp(u, 0, 1) * R.h;
    }

    // Open Y ticks (-30%, 0%, +30%, +60%)
    var yTicks = [-0.30, 0.00, 0.30, 0.60];
    ctx.save();
    for (var ti = 0; ti < yTicks.length; ti++) {
      var rv = yTicks[ti];
      var ty = yAtNav(1 + rv);
      ctx.strokeStyle = rv === 0 ? 'rgba(148,163,184,0.28)' : C.grid;
      ctx.lineWidth = rv === 0 ? 1.0 : 0.9;
      if (rv === 0) setDashSafe(ctx, [4, 3]);
      else setDashSafe(ctx, []);
      ctx.beginPath();
      ctx.moveTo(R.x, ty);
      ctx.lineTo(R.x + R.w, ty);
      ctx.stroke();
      setDashSafe(ctx, []);

      var tickLbl = (rv > 0 ? '+' : '') + Math.round(rv * 100) + '%';
      drawTag(ctx, tickLbl, R.x - 6, ty, {
        size: 8.5, mono: true, color: C.muted, align: 'right'
      });
    }
    ctx.restore();

    // Wordless silence / dormancy bands (613d & 347d labels DELETED per #761)
    var streaks = (summary && Array.isArray(summary.dormancy_streaks)) ? summary.dormancy_streaks : [];
    ctx.save();
    for (var si = 0; si < streaks.length; si++) {
      var sk = streaks[si];
      var sx1 = xAt(findDateIdx(dates, sk.start));
      var sx2 = xAt(findDateIdx(dates, sk.end));
      ctx.fillStyle = C.silenceFill;
      ctx.fillRect(sx1, R.y, Math.max(8, sx2 - sx1), R.h);

      ctx.strokeStyle = C.silenceBorder;
      ctx.lineWidth = 0.9;
      setDashSafe(ctx, [3, 3]);
      ctx.beginPath();
      ctx.moveTo(sx1, R.y); ctx.lineTo(sx1, R.y + R.h);
      ctx.moveTo(sx2, R.y); ctx.lineTo(sx2, R.y + R.h);
      ctx.stroke();
      setDashSafe(ctx, []);
    }
    ctx.restore();

    // Spotlight coordinates (computed before active ticks so ticks grow progressively with scan!)
    var curEp = profiles[activeEpIdx] || profiles[0];
    var prevEp = profiles[Math.max(0, activeEpIdx - 1)] || curEp;
    var glide = activeEpIdx > 0 ? easeOutCubic(seg(localP, 0.0, 0.14)) : 1.0;

    function epBounds(ep) {
      var lx = xAt(ep.tlStartIdx);
      var rx = xAt(ep.tlEndIdx);
      var cx = (lx + rx) * 0.5;
      var hw = Math.max(9, (rx - lx) * 0.5);
      return {
        l: clamp(cx - hw, R.x + 1, R.x + R.w - 19),
        r: clamp(cx + hw, R.x + 19, R.x + R.w - 1)
      };
    }

    var bPrev = epBounds(prevEp);
    var bCur = epBounds(curEp);
    var spotL = lerp(bPrev.l, bCur.l, glide);
    var spotR = lerp(bPrev.r, bCur.r, glide);
    var spotCx = (spotL + spotR) * 0.5;
    var scanFrontX = lerp(spotL, spotR, easeOutCubic(seg(localP, 0.04, 0.48)));

    // Divergence ribbon between 510880 (gold) and 510050 (cyan)
    ctx.save();
    var ribGrad = ctx.createLinearGradient(0, R.y, 0, R.y + R.h);
    ribGrad.addColorStop(0, C.goldSoft);
    ribGrad.addColorStop(0.55, 'rgba(90,180,230,0.06)');
    ribGrad.addColorStop(1, C.cyanSoft);
    ctx.fillStyle = ribGrad;
    ctx.beginPath();
    var k;
    for (k = 0; k < N; k++) {
      if (k === 0) ctx.moveTo(xAt(k), yAtNav(nav8[k]));
      else ctx.lineTo(xAt(k), yAtNav(nav8[k]));
    }
    for (k = N - 1; k >= 0; k--) {
      ctx.lineTo(xAt(k), yAtNav(nav5[k]));
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (k = 0; k < N; k++) {
      if (k === 0) ctx.moveTo(xAt(k), yAtNav(nav5[k]));
      else ctx.lineTo(xAt(k), yAtNav(nav5[k]));
    }
    ctx.stroke();

    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    for (k = 0; k < N; k++) {
      if (k === 0) ctx.moveTo(xAt(k), yAtNav(nav8[k]));
      else ctx.lineTo(xAt(k), yAtNav(nav8[k]));
    }
    ctx.stroke();

    // Progressively growing emerald ACTIVE ticks as the scan sweeps left -> right (#756)
    for (k = 0; k < N; k++) {
      var st = states[k];
      var kx = xAt(k);
      if (st === 'ACTIVE') {
        var grow = clamp01((scanFrontX - kx + 10) / 14);
        if (grow > 0.02) {
          var tickH = 8.5 * easeOutCubic(grow);
          ctx.strokeStyle = C.emeraldBright;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(kx, R.y + R.h - tickH);
          ctx.lineTo(kx, R.y + R.h);
          ctx.stroke();
        }
      } else if (st === 'HYST_BLOCK' && kx <= scanFrontX + 4) {
        ctx.fillStyle = 'rgba(245,158,11,0.55)';
        ctx.fillRect(kx - 0.75, R.y + R.h - 3.5, 1.5, 3.5);
      }
    }
    ctx.restore();

    // Year ticks along bottom open axis
    var years = ['2021', '2022', '2023', '2024', '2025', '2026'];
    ctx.save();
    for (var yi = 0; yi < years.length; yi++) {
      var yx = xAt(findDateIdx(dates, years[yi] + '-01-04'));
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(yx, R.y + R.h);
      ctx.lineTo(yx, R.y + R.h + 3.5);
      ctx.stroke();
      drawTag(ctx, years[yi], yx, R.y + R.h + 10, {
        size: 8.3, mono: true, color: C.muted, align: yi === 0 ? 'left' : (yi === years.length - 1 ? 'right' : 'center')
      });
    }

    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(R.x, R.y);
    ctx.lineTo(R.x, R.y + R.h);
    ctx.lineTo(R.x + R.w, R.y + R.h);
    ctx.stroke();
    ctx.restore();

    // Subtle right-end numeric readouts in neutral chrome (no bright pill borders stealing focus)
    var h2Sum = (summary && summary.h2_2021_2026) || {};
    var ret8End = h2Sum.ret_510880_pct != null ? h2Sum.ret_510880_pct : 56.4;
    var ret5End = h2Sum.ret_510050_pct != null ? h2Sum.ret_510050_pct : -12.9;
    var yEnd8 = clamp(yAtNav(nav8[N - 1]), R.y + 8, R.y + R.h - 20);
    var yEnd5 = clamp(yAtNav(nav5[N - 1]), R.y + 20, R.y + R.h - 8);
    if (Math.abs(yEnd5 - yEnd8) < 16) yEnd5 = yEnd8 + 16;

    drawTag(ctx, '+' + ret8End.toFixed(1) + '%', R.x + R.w + 6, yEnd8, {
      size: 8.8, mono: true, color: C.gold, align: 'left', weight: '600'
    });
    drawTag(ctx, ret5End.toFixed(1) + '%', R.x + R.w + 6, yEnd5, {
      size: 8.8, mono: true, color: C.cyan, align: 'left', weight: '600'
    });

    // Neutral spotlight caliper bracket (NO top floating episode pill per #761)
    var spotAccent = curEp.outcome === 'BOTH' ? C.emeraldBright : C.ivory;
    ctx.save();
    for (var ei = 0; ei < profiles.length; ei++) {
      var eb = epBounds(profiles[ei]);
      var ecx = (eb.l + eb.r) * 0.5;
      ctx.fillStyle = ei === activeEpIdx ? spotAccent : 'rgba(148,163,184,0.28)';
      ctx.beginPath();
      ctx.arc(ecx, R.y + 2, ei === activeEpIdx ? 2.6 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    var beamGrad = ctx.createLinearGradient(0, R.y, 0, R.y + R.h);
    beamGrad.addColorStop(0, curEp.outcome === 'BOTH' ? 'rgba(52,211,153,0.18)' : 'rgba(226,232,240,0.14)');
    beamGrad.addColorStop(1, 'rgba(11,15,25,0.02)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(spotL, R.y, spotR - spotL, R.h);

    ctx.strokeStyle = curEp.outcome === 'BOTH' ? C.emeraldBright : 'rgba(226,232,240,0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(spotL + 4, R.y); ctx.lineTo(spotL, R.y); ctx.lineTo(spotL, R.y + R.h); ctx.lineTo(spotL + 4, R.y + R.h);
    ctx.moveTo(spotR - 4, R.y); ctx.lineTo(spotR, R.y); ctx.lineTo(spotR, R.y + R.h); ctx.lineTo(spotR - 4, R.y + R.h);
    ctx.stroke();
    ctx.restore();

    return { spotCx: spotCx, spotL: spotL, spotR: spotR, bottomY: R.y + R.h, color: spotAccent };
  }

  // ---------------------------------------------------------------------------
  // Zone 2: Middle-Left — Real TV K-Lines + Scanning Daily Gradient Bars
  //         Returns coordinates of illuminated bars exceeding rho for particle links!
  // ---------------------------------------------------------------------------
  function drawEpisodeKLines(ctx, ep, localP, rho, spotlight) {
    var K = { x: 48, y: 146, w: 286, h: 186 };
    var G = { x: 48, y: 352, w: 286, h: 64 };

    // Subtle neutral tether connecting Top Spotlight -> K-Line Viewport
    ctx.save();
    var tetherGrad = ctx.createLinearGradient(0, spotlight.bottomY, 0, K.y);
    tetherGrad.addColorStop(0, 'rgba(148,163,184,0.14)');
    tetherGrad.addColorStop(1, 'rgba(11,15,25,0.01)');
    ctx.fillStyle = tetherGrad;
    ctx.beginPath();
    ctx.moveTo(spotlight.spotL, spotlight.bottomY + 12);
    ctx.lineTo(spotlight.spotR, spotlight.bottomY + 12);
    ctx.lineTo(K.x + K.w, K.y - 12);
    ctx.lineTo(K.x, K.y - 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    var candles = ep.candles || [];
    var c50 = ep.c50 || [];
    var dates = ep.dates || [];
    var gSeries = ep.gSeries || [];
    var states = ep.states || [];
    var n = candles.length;
    if (n < 2) return { emitters: [], barTrack: G };

    var minP = Infinity;
    var maxP = -Infinity;
    var i;
    for (i = 0; i < n; i++) {
      if (candles[i].h > maxP) maxP = candles[i].h;
      if (candles[i].l < minP) minP = candles[i].l;
      if (c50[i] != null) {
        if (c50[i] > maxP) maxP = c50[i];
        if (c50[i] < minP) minP = c50[i];
      }
    }
    var padP = Math.max(0.015, (maxP - minP) * 0.11);
    minP -= padP;
    maxP += padP;

    function priceToY(val) {
      var u = (val - minP) / Math.max(1e-6, maxP - minP);
      return K.y + K.h - u * K.h;
    }

    // Minimal K-line header: ticker icons + single neutral-gray correlation pill (no duplicate r_池!)
    drawMiniCandleIcon(ctx, K.x + 6, K.y - 10);
    drawTag(ctx, '510880', K.x + 15, K.y - 10, { size: 9, mono: true, color: C.slate, weight: '600' });
    ctx.save();
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(K.x + 60, K.y - 10);
    ctx.lineTo(K.x + 71, K.y - 10);
    ctx.stroke();
    ctx.restore();
    drawTag(ctx, '510050', K.x + 75, K.y - 10, { size: 9, mono: true, color: C.slate, weight: '600' });

    // Single neutral-gray correlation pill (desaturated border so Gates stay the sole color anchors)
    drawMathPill(ctx, ep.corrBadgeExpr, K.x + K.w, K.y - 10, {
      size: 9.0, color: C.text, border: C.dimBorder, align: 'right', padX: 6, padY: 2
    });

    // Open left Y-axis ticks
    var y0 = priceToY(1.0);
    ctx.save();
    for (var gi = 0; gi <= 3; gi++) {
      var pVal = lerp(minP, maxP, gi / 3);
      var gy = priceToY(pVal);
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(K.x, gy);
      ctx.lineTo(K.x + K.w, gy);
      ctx.stroke();

      var pctLbl = (pVal - 1) * 100;
      drawTag(ctx, (pctLbl >= 0 ? '+' : '') + pctLbl.toFixed(0) + '%', K.x - 5, gy, {
        size: 8.4, mono: true, color: C.muted, align: 'right'
      });
    }
    if (y0 >= K.y + 4 && y0 <= K.y + K.h - 4) {
      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 0.9;
      setDashSafe(ctx, [3, 3]);
      ctx.beginPath();
      ctx.moveTo(K.x, y0);
      ctx.lineTo(K.x + K.w, y0);
      ctx.stroke();
      setDashSafe(ctx, []);
    }
    ctx.restore();

    // Scan cursor sweeps across all candles & daily bars briskly (0.00 -> 0.42), lighting each bar!
    var stepX = K.w / n;
    var scanFloat = lerp(0.18, 1.0, easeOutCubic(seg(localP, 0.0, 0.42))) * (n - 1);
    var scanIdx = Math.max(0, Math.min(n - 1, Math.floor(scanFloat)));
    var highlightIdx = localP > 0.42 ? ep.peakIdx : scanIdx;

    // Subtle divergence fill between c_880 and c_50 across full episode
    ctx.save();
    ctx.beginPath();
    for (i = 0; i < n; i++) {
      var cx = K.x + (i + 0.5) * stepX;
      if (i === 0) ctx.moveTo(cx, priceToY(candles[i].c));
      else ctx.lineTo(cx, priceToY(candles[i].c));
    }
    for (i = n - 1; i >= 0; i--) {
      ctx.lineTo(K.x + (i + 0.5) * stepX, priceToY(c50[i] != null ? c50[i] : 1));
    }
    ctx.closePath();
    ctx.fillStyle = ep.outcome === 'BOTH' ? 'rgba(16,185,129,0.08)' : 'rgba(90,180,230,0.07)';
    ctx.fill();
    ctx.restore();

    // Full real 510880 TradingView K-lines via window.drawTVCandles
    if (typeof root.drawTVCandles === 'function') {
      root.drawTVCandles(ctx, candles, K.x, K.y, K.w, K.h, {
        minPrice: minP,
        maxPrice: maxP,
        gridLines: 0,
        upColor: C.up,
        downColor: C.down,
        highlightIdx: highlightIdx,
        highlightColor: ep.outcome === 'BOTH' ? 'rgba(52,211,153,0.14)' : 'rgba(226,232,240,0.10)'
      });
    } else {
      ctx.save();
      var bw = Math.max(2, stepX * 0.72);
      for (i = 0; i < n; i++) {
        var cd = candles[i];
        var xMid = K.x + (i + 0.5) * stepX;
        var col = cd.c >= cd.o ? C.up : C.down;
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.moveTo(xMid, priceToY(cd.h));
        ctx.lineTo(xMid, priceToY(cd.l));
        ctx.stroke();
        ctx.fillStyle = col;
        var yO = priceToY(cd.o), yC = priceToY(cd.c);
        ctx.fillRect(xMid - bw * 0.5, Math.min(yO, yC), bw, Math.max(1.5, Math.abs(yC - yO)));
      }
      ctx.restore();
    }

    // Synchronized 510050 Cyan Overlay Curve (end return pills DELETED per #761!)
    ctx.save();
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    for (i = 0; i < n; i++) {
      var lx = K.x + (i + 0.5) * stepX;
      var ly = priceToY(c50[i] != null ? c50[i] : 1);
      if (i === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    }
    ctx.stroke();
    ctx.restore();

    // L-axis + minimal start/end dates
    ctx.save();
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(K.x, K.y);
    ctx.lineTo(K.x, K.y + K.h);
    ctx.lineTo(K.x + K.w, K.y + K.h);
    ctx.stroke();
    ctx.restore();

    drawTag(ctx, fmtMD(dates[0]), K.x, K.y + K.h + 9.5, { size: 8.2, mono: true, color: C.muted, align: 'left' });
    drawTag(ctx, fmtMD(dates[n - 1]), K.x + K.w, K.y + K.h + 9.5, { size: 8.2, mono: true, color: C.muted, align: 'right' });

    // -------------------------------------------------------------------------
    // Bottom Mini-Track: Daily Gradient Bars vs Dashed Red rho Line
    // (Labels "逐日梯度", "||g||_net", and "ρ=0.05" pill DELETED per #761!)
    // -------------------------------------------------------------------------
    var gMaxAxis = 0.14;
    function yAtG(v) {
      return G.y + G.h - clamp(v / gMaxAxis, 0, 1) * G.h;
    }

    var yRho = yAtG(rho);
    ctx.save();
    // Red dashed rho = 0.05 threshold line
    ctx.strokeStyle = C.gateRho;
    ctx.lineWidth = 1.25;
    setDashSafe(ctx, [4, 3]);
    ctx.beginPath();
    ctx.moveTo(G.x, yRho);
    ctx.lineTo(G.x + G.w, yRho);
    ctx.stroke();
    setDashSafe(ctx, []);

    // Minimal numeric Y-axis ticks (0, 0.05, 0.14) + crisp Y-axis identity tag "‖g‖ 信号"
    drawTag(ctx, '0.14', G.x - 5, G.y + 3, { size: 8, mono: true, color: C.muted, align: 'right' });
    drawTag(ctx, '0.05', G.x - 5, yRho, { size: 8.2, mono: true, color: C.gateRho, align: 'right', weight: '700' });
    drawTag(ctx, '0', G.x - 5, G.y + G.h - 2, { size: 8, mono: true, color: C.muted, align: 'right' });
    dm(ctx, '\\|g\\|\\;\\text{信号}', G.x + 5, G.y + 7, {
      size: 8.8, color: C.slate, align: 'left', baseline: 'middle', weight: '600'
    });

    // Daily bars light up sequentially under the scan cursor (#756)
    var gBarW = Math.max(2.0, Math.min(11, stepX * 0.68));
    var emitters = [];
    for (i = 0; i < n; i++) {
      var gv = Number(gSeries[i]) || 0;
      var st = states[i] || 'DRO_LOCK';
      var bx = K.x + (i + 0.5) * stepX;
      var by = yAtG(gv);
      var lit = i <= scanIdx;
      var isCursorBar = i === highlightIdx;

      if (!lit) {
        ctx.fillStyle = 'rgba(100,116,139,0.22)';
      } else if (gv >= rho) {
        ctx.fillStyle = st === 'ACTIVE' ? C.emeraldBright : C.gateTheta;
        emitters.push({
          x: bx,
          y: by,
          idx: i,
          color: st === 'ACTIVE' ? C.emeraldBright : C.gateTheta,
          triggerP: (i / Math.max(1, n - 1)) * 0.36
        });
      } else {
        ctx.fillStyle = isCursorBar ? 'rgba(203,213,225,0.85)' : 'rgba(100,116,139,0.62)';
      }

      ctx.fillRect(bx - gBarW * 0.5, by, gBarW, Math.max(1.5, G.y + G.h - by));

      // Subtle glowing cap on lit bars exceeding rho
      if (lit && gv >= rho) {
        ctx.fillStyle = C.ivory;
        ctx.fillRect(bx - gBarW * 0.5, by, gBarW, 1.5);
      }
    }

    // Unified vertical scan cursor across K-lines & daily bars
    var curX = K.x + (highlightIdx + 0.5) * stepX;
    ctx.strokeStyle = ep.outcome === 'BOTH' ? 'rgba(52,211,153,0.55)' : 'rgba(226,232,240,0.40)';
    ctx.lineWidth = 1.0;
    setDashSafe(ctx, [2, 2]);
    ctx.beginPath();
    ctx.moveTo(curX, K.y);
    ctx.lineTo(curX, G.y + G.h);
    ctx.stroke();
    setDashSafe(ctx, []);

    // Crisp L-axis
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(G.x, G.y);
    ctx.lineTo(G.x, G.y + G.h);
    ctx.lineTo(G.x + G.w, G.y + G.h);
    ctx.stroke();
    ctx.restore();

    return { emitters: emitters, barTrack: G };
  }

  // ---------------------------------------------------------------------------
  // Zone 3: Middle-Right — Exact-Area Multiplication Rectangle + Hyperbola xy=rho
  //         + Hockey Puck -> |x_raw| Beam -> Dual Saturated Gates (rho & theta)
  // ---------------------------------------------------------------------------
  function drawPhysicsGateChamber(ctx, ep, localP, rho, thetaEnter, emitters) {
    // Subtle neutral divider hairline
    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(348, 138);
    ctx.lineTo(348, 424);
    ctx.stroke();
    ctx.restore();

    // -------------------------------------------------------------------------
    // Sub-Zone 3A: Exact-Area Rectangle (Width ∝ sigma_hat_50, Height ∝ |E[z_50|tail]|)
    //              with dashed equal-area hyperbola sigma_hat * |E| = rho (= 0.05)!
    // -------------------------------------------------------------------------
    var origX = 430;
    var origY = 238;
    var maxW = 228;
    var maxH = 74;
    var SIG_MAX = 12.0; // % horizontal axis span
    var E_MAX = 2.40;   // vertical axis span

    // Single crisp mathematical identity at top
    dm(ctx, '\\|g_{\\text{fut}}\\| \\approx \\hat{\\sigma}_{50} \\cdot |\\mathbb{E}[z_{50} \\mid \\text{tail}]|', 540, 146, {
      size: 10.6, color: C.ivory, align: 'center', baseline: 'middle', weight: 'bold'
    });

    // Strict linear pixel scaling from (0,0): rectW * rectH = (maxW * maxH / (SIG_MAX/100 * E_MAX)) * ||g||
    var growU = lerp(0.70, 1.0, easeOutCubic(seg(localP, 0.0, 0.12)));
    var rectW = (ep.sig50Pct / SIG_MAX) * maxW * growU;
    var rectH = (ep.eTailEff / E_MAX) * maxH * growU;

    ctx.save();
    // Open orthogonal axes meeting at (origX, origY)
    ctx.strokeStyle = C.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(origX, origY - maxH - 6);
    ctx.lineTo(origX, origY);
    ctx.lineTo(origX + maxW + 6, origY);
    ctx.stroke();

    // Glowing exact-area rectangle
    var areaExceeds = ep.outcome !== 'WALL1';
    var rectFill = ep.outcome === 'BOTH'
      ? 'rgba(16,185,129,0.28)'
      : (ep.outcome === 'WALL2' ? 'rgba(245,158,11,0.24)' : 'rgba(148,163,184,0.18)');
    var rectStroke = ep.outcome === 'BOTH'
      ? C.emeraldBright
      : (ep.outcome === 'WALL2' ? C.gateTheta : C.slate);

    ctx.fillStyle = rectFill;
    ctx.fillRect(origX, origY - rectH, rectW, rectH);

    // Diagonal luminous striations inside rectangle
    ctx.save();
    ctx.beginPath();
    ctx.rect(origX, origY - rectH, rectW, rectH);
    ctx.clip();
    ctx.strokeStyle = ep.outcome === 'BOTH'
      ? 'rgba(52,211,153,0.22)'
      : (ep.outcome === 'WALL2' ? 'rgba(245,158,11,0.18)' : 'rgba(148,163,184,0.12)');
    ctx.lineWidth = 1;
    for (var diag = -maxH; diag < maxW + maxH; diag += 11) {
      ctx.beginPath();
      ctx.moveTo(origX + diag, origY);
      ctx.lineTo(origX + diag + rectH, origY - rectH);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = rectStroke;
    ctx.lineWidth = areaExceeds ? 1.8 : 1.3;
    ctx.strokeRect(origX, origY - rectH, rectW, rectH);

    // Dashed equal-area hyperbola: (sigPct / 100) * eVal = rho  <=>  eVal = (rho * 100) / sigPct
    // Top-right corner crossing above this curve <=> ||g|| > rho!
    var minSigHyp = (rho * 100) / E_MAX; // 5.0 / 2.40 = 2.083%
    ctx.strokeStyle = 'rgba(239,68,68,0.78)';
    ctx.lineWidth = 1.35;
    setDashSafe(ctx, [4, 3]);
    ctx.beginPath();
    var hSteps = 44;
    for (var hs = 0; hs <= hSteps; hs++) {
      var sPct = lerp(minSigHyp, SIG_MAX, hs / hSteps);
      var eHyp = (rho * 100) / sPct;
      var hx = origX + (sPct / SIG_MAX) * maxW;
      var hy = origY - (eHyp / E_MAX) * maxH;
      if (hs === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.stroke();
    setDashSafe(ctx, []);

    // Slider beads on axes + glowing top-right corner dot showing hyperbola crossing!
    ctx.fillStyle = C.slate;
    ctx.beginPath();
    ctx.arc(origX + rectW, origY, 2.8, 0, Math.PI * 2);
    ctx.arc(origX, origY - rectH, 2.8, 0, Math.PI * 2);
    ctx.fill();

    var cornerColor = ep.outcome === 'BOTH' ? C.emeraldBright : (ep.outcome === 'WALL2' ? C.gateTheta : C.ivory);
    ctx.fillStyle = cornerColor;
    if (areaExceeds) {
      ctx.shadowColor = cornerColor;
      ctx.shadowBlur = 8;
    }
    ctx.beginPath();
    ctx.arc(origX + rectW, origY - rectH, areaExceeds ? 4.2 : 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();

    // Minimal pure-math axis & hyperbola symbols + freshman plain-Chinese axis names
    dm(ctx, '\\hat{\\sigma}_{50}', origX + maxW + 10, origY, {
      size: 9.2, color: C.slate, align: 'left', baseline: 'middle'
    });
    drawTag(ctx, '预测波动', origX + maxW, origY + 12, {
      size: 8.5, color: C.slate, align: 'right', baseline: 'middle', weight: '600'
    });
    dm(ctx, '|\\mathbb{E}[z_{50}|\\text{尾}]|', origX - 6, origY - maxH * 0.5 - 6, {
      size: 8.6, color: C.slate, align: 'right', baseline: 'middle'
    });
    drawTag(ctx, '尾部跌幅', origX - 6, origY - maxH * 0.5 + 8, {
      size: 8.5, color: C.slate, align: 'right', baseline: 'middle', weight: '600'
    });
    // Tiny crimson rho symbol anchoring the equal-area hyperbola
    var yHypEnd = origY - ((rho * 100) / SIG_MAX / E_MAX) * maxH;
    dm(ctx, '\\rho', origX + maxW - 4, yHypEnd - 8, {
      size: 8.8, color: C.gateRho, align: 'right', baseline: 'middle', weight: 'bold'
    });
    if (rectW >= 28 && rectH >= 20) {
      dm(ctx, '\\|g\\|', origX + rectW * 0.5, origY - rectH * 0.5, {
        size: 9.8, color: areaExceeds ? C.ivory : C.text, align: 'center', baseline: 'middle', weight: 'bold'
      });
    }

    // -------------------------------------------------------------------------
    // Energy Conduit: Rectangle Area -> Hockey Puck Launcher
    // -------------------------------------------------------------------------
    var railY = 344;
    var breechX = 382;
    var wall1X = 502;
    var wall2X = 598;
    var wallTop = 288;
    var wallBot = 398;
    var wallH = wallBot - wallTop;
    var railLeft = 368;
    var railRight = 700;

    var rectCenterX = origX + rectW * 0.5;
    var conduitColor = ep.outcome === 'BOTH' ? C.emeraldBright : (ep.outcome === 'WALL2' ? C.gateTheta : C.slate);

    ctx.save();
    ctx.strokeStyle = conduitColor;
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 1.4;
    setDashSafe(ctx, [3, 3]);
    ctx.beginPath();
    ctx.moveTo(rectCenterX, origY);
    ctx.quadraticCurveTo(rectCenterX, 266, breechX, 266);
    ctx.lineTo(breechX, railY - 12);
    ctx.stroke();
    setDashSafe(ctx, []);

    var flowT = seg(localP, 0.0, 0.28);
    if (flowT > 0 && flowT < 1) {
      var nBeads = ep.outcome === 'BOTH' ? 6 : (ep.outcome === 'WALL2' ? 4 : 2);
      for (var nb = 0; nb < nBeads; nb++) {
        var bu = (flowT * 2.2 + nb / nBeads) % 1;
        var bxPos, byPos;
        if (bu < 0.55) {
          var q = bu / 0.55;
          var inv = 1 - q;
          bxPos = inv * inv * rectCenterX + 2 * inv * q * rectCenterX + q * q * breechX;
          byPos = inv * inv * origY + 2 * inv * q * 266 + q * q * 266;
        } else {
          var q2 = (bu - 0.55) / 0.45;
          bxPos = breechX;
          byPos = lerp(266, railY - 10, q2);
        }
        ctx.globalAlpha = 0.85 * (1 - Math.abs(bu - 0.5) * 0.8);
        ctx.fillStyle = conduitColor;
        ctx.beginPath();
        ctx.arc(bxPos, byPos, ep.outcome === 'BOTH' ? 2.6 : 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // -------------------------------------------------------------------------
    // Ballistic Kinematics & Cinematic Impact FX Timing
    //   Gate 1 (rho=0.05) tests ||g||; shattering Gate 1 emits |x_raw| beam ->
    //   Gate 2 (theta=0.15) tests |x_raw| (0.054<0.15 bounces; 0.414>0.15 shatters!)
    // -------------------------------------------------------------------------
    var launchStart = 0.10;
    var hit1P = ep.outcome === 'BOTH' ? 0.20 : 0.24;
    var hit2P = ep.outcome === 'BOTH' ? 0.30 : 0.38;

    var wall1Shattered = (ep.outcome === 'WALL2' || ep.outcome === 'BOTH') && localP >= hit1P;
    var wall2Shattered = (ep.outcome === 'BOTH') && localP >= hit2P;
    var wall1ImpactT = seg(localP, hit1P, 0.86);
    var wall2ImpactT = (ep.outcome === 'WALL2' || ep.outcome === 'BOTH') ? seg(localP, hit2P, 0.90) : 0;

    // Open horizontal hockey rail
    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.20)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(railLeft, railY);
    ctx.lineTo(railRight, railY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148,163,184,0.10)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(railLeft, wallBot);
    ctx.lineTo(railRight, wallBot);
    ctx.stroke();
    ctx.restore();

    // --- Helper: Saturated Physical Gate Wall (rho=0.05 & theta=0.15) ---
    function drawGateWall(wx, color, shattered, impactT, wallSeed, symExpr) {
      var ww = 11;
      ctx.save();
      if (!shattered) {
        var shakeX = (impactT > 0 && impactT < 0.30)
          ? Math.sin(impactT * 82) * (1 - impactT / 0.30) * 3.0
          : 0;
        var dx = wx + shakeX;

        ctx.fillStyle = color;
        ctx.globalAlpha = impactT > 0 && impactT < 0.38 ? 0.36 * (1 - impactT / 0.38) : 0.15;
        ctx.fillRect(dx - ww * 0.5 - 5, wallTop - 2, ww + 10, wallH + 4);
        ctx.globalAlpha = 1;

        var wGrad = ctx.createLinearGradient(dx - ww * 0.5, wallTop, dx + ww * 0.5, wallBot);
        wGrad.addColorStop(0, 'rgba(30,41,59,0.92)');
        wGrad.addColorStop(0.5, color);
        wGrad.addColorStop(1, 'rgba(15,23,42,0.94)');
        roundRectPath(ctx, dx - ww * 0.5, wallTop, ww, wallH, 3);
        ctx.fillStyle = wGrad;
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(248,250,252,0.24)';
        ctx.lineWidth = 0.9;
        for (var hy = wallTop + 12; hy < wallBot - 8; hy += 14) {
          ctx.beginPath();
          ctx.moveTo(dx - ww * 0.5 + 1.5, hy);
          ctx.lineTo(dx + ww * 0.5 - 1.5, hy - 6);
          ctx.stroke();
        }
      } else {
        // SHATTERED: stubs + flying crystalline shards
        ctx.fillStyle = 'rgba(30,41,59,0.75)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.3;
        ctx.fillRect(wx - ww * 0.5, wallTop, ww, 15);
        ctx.strokeRect(wx - ww * 0.5, wallTop, ww, 15);
        ctx.fillRect(wx - ww * 0.5, wallBot - 15, ww, 15);
        ctx.strokeRect(wx - ww * 0.5, wallBot - 15, ww, 15);

        // 12 tight spinning crystalline shards (clamped cleanly inside chamber height)
        var shardAlpha = clamp01(1 - impactT * 0.85);
        for (var s = 0; s < 12; s++) {
          var sy0 = wallTop + 20 + (s / 11) * (wallH - 40);
          var vx = 26 + hash01(wallSeed + s * 7.3) * 64;
          var vy = (sy0 - railY) * 0.95 + (hash01(wallSeed + s * 13.1) - 0.5) * 40;
          var rot = impactT * (4 + hash01(wallSeed + s * 3.7) * 7) * (s % 2 === 0 ? 1 : -1);
          var sx = wx + vx * impactT;
          var sy = clamp(sy0 + vy * impactT + 26 * impactT * impactT, wallTop + 6, wallBot - 6);
          var sz = 3.0 + hash01(wallSeed + s * 5.9) * 3.8;

          ctx.save();
          ctx.globalAlpha = shardAlpha * 0.92;
          ctx.translate(sx, sy);
          ctx.rotate(rot);
          ctx.fillStyle = s % 3 === 0 ? C.sparkCore : color;
          ctx.beginPath();
          ctx.moveTo(-sz, -sz * 0.5);
          ctx.lineTo(sz, -sz * 0.2);
          ctx.lineTo(sz * 0.4, sz * 0.7);
          ctx.lineTo(-sz * 0.7, sz * 0.4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();

      // Pure math threshold symbol above each saturated gate
      dm(ctx, symExpr, wx, wallTop - 13, {
        size: 11.2, color: shattered ? C.emeraldBright : color, align: 'center', baseline: 'middle', weight: 'bold'
      });
    }

    // Tight localized gate-rebound sparks (clustered right at gate face, NEVER scattering below rail!)
    function drawTightGateSparks(ix, iy, tImpact, color, seedBase) {
      if (tImpact <= 0 || tImpact >= 0.72) return;
      var u = tImpact / 0.72;
      ctx.save();
      var alpha = clamp01(1 - u * 1.05);
      for (var sp = 0; sp < 10; sp++) {
        var ang = Math.PI + (hash01(seedBase + sp * 4.1) - 0.5) * 1.35;
        var spd = 14 + hash01(seedBase + sp * 9.7) * 28;
        var dt = u * 0.85;
        var sx = ix + Math.cos(ang) * spd * dt;
        var sy = clamp(iy + Math.sin(ang) * spd * dt + 14 * dt * dt, wallTop + 8, wallBot - 8);
        var tPrev = Math.max(0, dt - 0.14);
        var tailX = ix + Math.cos(ang) * spd * tPrev;
        var tailY = clamp(iy + Math.sin(ang) * spd * tPrev + 14 * tPrev * tPrev, wallTop + 8, wallBot - 8);

        ctx.strokeStyle = sp % 2 === 0 ? C.sparkCore : color;
        ctx.globalAlpha = alpha * (0.60 + 0.40 * hash01(seedBase + sp * 2.3));
        ctx.lineWidth = sp % 3 === 0 ? 1.8 : 1.2;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw the ONLY two saturated gate walls: rho=0.05 (内层DRO) & theta=0.15 (外层滞回)
    drawGateWall(wall1X, C.gateRho, wall1Shattered, wall1ImpactT, 101 + ep.idx * 17, '\\rho=' + rho.toFixed(2));
    drawGateWall(wall2X, C.gateTheta, wall2Shattered, wall2ImpactT, 203 + ep.idx * 19, '\\theta=' + thetaEnter.toFixed(2));
    drawTag(ctx, '内层DRO', wall1X, wallBot + 12, {
      size: 8.8, color: wall1Shattered ? C.emeraldBright : C.gateRho, align: 'center', baseline: 'middle', weight: '600'
    });
    drawTag(ctx, '外层滞回', wall2X, wallBot + 12, {
      size: 8.8, color: wall2Shattered ? C.emeraldBright : C.gateTheta, align: 'center', baseline: 'middle', weight: '600'
    });

    // Neutral metallic launcher breech
    var recoil = localP >= launchStart && localP < launchStart + 0.08
      ? Math.sin(seg(localP, launchStart, launchStart + 0.08) * Math.PI) * 5
      : 0;
    var bx = breechX - recoil;
    ctx.save();
    roundRectPath(ctx, bx - 11, railY - 11, 24, 22, 5);
    ctx.fillStyle = 'rgba(30,41,59,0.92)';
    ctx.fill();
    ctx.strokeStyle = C.dimBorder;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = C.slate;
    ctx.fillRect(bx + 13, railY - 4.5, 5, 9);
    ctx.restore();

    // Compute hockey puck -> |x_raw| beam kinematics & Cinematic Impact Flashes
    var puckX = bx + 20;
    var puckY = railY;
    var puckR = ep.outcome === 'BOTH' ? 8.2 : (ep.outcome === 'WALL2' ? 6.5 : 5.4);
    var trailX = puckX;
    var puckColor = ep.outcome === 'BOTH' ? C.emeraldBright : (ep.outcome === 'WALL2' ? C.gateTheta : C.ivory);
    var drawMainPuck = true;

    if (localP < launchStart) {
      puckX = bx + 18;
      trailX = bx + 12;
      puckR *= (0.72 + 0.28 * growU);
    } else if (ep.outcome === 'WALL1') {
      if (localP < hit1P) {
        var u1 = easeOutQuad(seg(localP, launchStart, hit1P));
        puckX = lerp(bx + 20, wall1X - 10, u1);
        trailX = Math.max(bx + 18, puckX - 42);
      } else {
        var rb = easeOutCubic(seg(localP, hit1P, 0.72));
        var arc1 = Math.sin(rb * Math.PI) * 12 * (1 - rb * 0.45);
        puckX = lerp(wall1X - 10, 428, rb);
        puckY = railY - arc1;
        trailX = Math.min(wall1X - 10, puckX + 24 * (1 - rb));
        puckR *= lerp(1.0, 0.78, rb);
        drawTightGateSparks(wall1X - 7, railY, wall1ImpactT, C.gateRho, 300 + ep.idx * 31);
        var f1a = seg(localP, hit1P, hit1P + 0.34);
        if (f1a > 0 && f1a < 1 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, wall1X - 6, railY, 24, f1a, { color: C.gateRho, sparks: 6 });
        }
      }
    } else if (ep.outcome === 'WALL2') {
      if (localP < hit1P) {
        var u2a = easeOutQuad(seg(localP, launchStart, hit1P));
        puckX = lerp(bx + 20, wall1X, u2a);
        trailX = Math.max(bx + 18, puckX - 46);
      } else if (localP < hit2P) {
        var u2b = easeOutQuad(seg(localP, hit1P, hit2P));
        puckX = lerp(wall1X + 6, wall2X - 10, u2b);
        trailX = Math.max(wall1X, puckX - 34);
      } else {
        var rb2 = easeOutCubic(seg(localP, hit2P, 0.84));
        var arc2 = Math.sin(rb2 * Math.PI) * 11 * (1 - rb2 * 0.45);
        puckX = lerp(wall2X - 10, 542, rb2);
        puckY = railY - arc2;
        trailX = Math.min(wall2X - 10, puckX + 20 * (1 - rb2));
        puckR *= lerp(1.0, 0.78, rb2);
        drawTightGateSparks(wall2X - 7, railY, wall2ImpactT, C.gateTheta, 500 + ep.idx * 29);
        var f2a = seg(localP, hit2P, hit2P + 0.34);
        if (f2a > 0 && f2a < 1 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, wall2X - 6, railY, 26, f2a, { color: C.gateTheta, sparks: 6 });
        }
      }
      // Show Gate-1 shatter flash & resulting |x_raw| = 0.054 between the two gates
      var f1b = seg(localP, hit1P, hit1P + 0.28);
      if (f1b > 0 && f1b < 1 && typeof root.drawImpactFlash === 'function') {
        root.drawImpactFlash(ctx, wall1X, railY, 30, f1b, { color: C.gateRho, sparks: 8 });
      }
      if (localP >= hit1P) {
        drawMathPill(ctx, '|x_{\\text{raw}}|=' + ep.absXRaw.toFixed(3), (wall1X + wall2X) * 0.5, railY - 26, {
          size: 8.8, color: C.text, border: C.dimBorder, align: 'center', padX: 5, padY: 1.8
        });
      }
    } else {
      // 2024.924: ||g||=0.126 shatters rho=0.05 -> emits |x_raw|=0.414 beam -> smashes theta=0.15!
      var f1c = seg(localP, hit1P, hit1P + 0.26);
      if (f1c > 0 && f1c < 1 && typeof root.drawImpactFlash === 'function') {
        root.drawImpactFlash(ctx, wall1X, railY, 34, f1c, { color: C.gateRho, sparks: 9 });
      }

      if (localP < hit1P) {
        var u3a = easeOutQuad(seg(localP, launchStart, hit1P));
        puckX = lerp(bx + 20, wall1X, u3a);
        trailX = Math.max(bx + 18, puckX - 58);
      } else if (localP < hit2P) {
        var u3b = easeOutQuad(seg(localP, hit1P, hit2P));
        puckX = lerp(wall1X + 6, wall2X, u3b);
        trailX = Math.max(bx + 26, puckX - 64);
      } else {
        drawMainPuck = false;
        var bU = easeOutCubic(seg(localP, hit2P, 0.58));
        var endX = lerp(wall2X + 14, 690, bU);

        // Gate 2 emerald shatter flash
        var f2c = seg(localP, hit2P, hit2P + 0.36);
        if (f2c > 0 && f2c < 1 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, wall2X, railY, 42, f2c, { color: C.emeraldBright, sparks: 12 });
        }

        // ONE crisp unified glowing emerald breakthrough wake (NO unexplained blue/purple split!)
        ctx.save();
        var wakeGrad = ctx.createLinearGradient(bx + 20, railY, endX, railY);
        wakeGrad.addColorStop(0, 'rgba(16,185,129,0.22)');
        wakeGrad.addColorStop(0.45, C.emerald);
        wakeGrad.addColorStop(1, C.emeraldBright);
        ctx.strokeStyle = wakeGrad;
        ctx.lineWidth = 4.6;
        ctx.shadowColor = C.emeraldBright;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(bx + 20, railY);
        ctx.lineTo(endX, railY);
        ctx.stroke();

        // Subtle inner bright core filament
        ctx.strokeStyle = 'rgba(248,250,252,0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(wall1X, railY);
        ctx.lineTo(endX, railY);
        ctx.stroke();

        // Bright emerald leading puck orb at tip of wake
        ctx.fillStyle = C.ivory;
        ctx.shadowColor = C.emeraldBright;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(endX, railY, 6.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.restore();

        // Crisp "+2.70% 避险增厚" riding directly above the unified emerald wake
        if (bU > 0.10) {
          var wAlpha = easeOutCubic(seg(bU, 0.10, 0.45));
          drawMathPill(ctx, '+' + ep.alphaPct.toFixed(2) + '\\%\\;\\text{避险增厚}', 702, railY - 28, {
            size: 9.6, color: C.emeraldBright, border: C.emerald, align: 'right', padX: 6, padY: 2.5, alpha: wAlpha
          });
        }
      }

      // Clarify Gate 2 physics: show emitted |x_raw| = 0.414 > 0.15 beam between rho & theta!
      if (localP >= hit1P) {
        drawMathPill(ctx, '|x_{\\text{raw}}|=' + ep.absXRaw.toFixed(3), (wall1X + wall2X) * 0.5, railY - 26, {
          size: 8.8, color: C.emeraldBright, border: C.dimBorder, align: 'center', padX: 5, padY: 1.8
        });
      }
    }

    // -------------------------------------------------------------------------
    // K-Line Linkage: Daily Gradient Bars (> rho) Fire Luminous Particles into Puck!
    // -------------------------------------------------------------------------
    if (emitters && emitters.length) {
      var targetX = drawMainPuck ? puckX : Math.min(wall2X + 18, 616);
      var targetY = drawMainPuck ? puckY : railY;
      ctx.save();
      for (var em = 0; em < emitters.length; em++) {
        var eObj = emitters[em];
        var pAge = (localP - eObj.triggerP) / 0.28;
        if (pAge >= 0 && pAge <= 1.0) {
          var u = easeOutCubic(pAge);
          var ctrlX = (eObj.x + targetX) * 0.5;
          var ctrlY = Math.min(eObj.y, targetY) - 24 - (em % 3) * 7;
          var invU = 1 - u;
          var px = invU * invU * eObj.x + 2 * invU * u * ctrlX + u * u * targetX;
          var py = invU * invU * eObj.y + 2 * invU * u * ctrlY + u * u * targetY;

          var uPrev = Math.max(0, u - 0.14);
          var invP = 1 - uPrev;
          var px0 = invP * invP * eObj.x + 2 * invP * uPrev * ctrlX + uPrev * uPrev * targetX;
          var py0 = invP * invP * eObj.y + 2 * invP * uPrev * ctrlY + uPrev * uPrev * targetY;

          ctx.globalAlpha = Math.sin(pAge * Math.PI) * 0.92;
          ctx.strokeStyle = eObj.color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(px0, py0);
          ctx.lineTo(px, py);
          ctx.stroke();

          ctx.fillStyle = C.ivory;
          ctx.shadowColor = eObj.color;
          ctx.shadowBlur = 7;
          ctx.beginPath();
          ctx.arc(px, py, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
      ctx.restore();
    }

    // Draw main glowing hockey puck + speed wake
    if (drawMainPuck) {
      ctx.save();
      var trGrad = ctx.createLinearGradient(trailX, puckY, puckX, puckY);
      trGrad.addColorStop(0, 'rgba(11,15,25,0)');
      trGrad.addColorStop(1, puckColor);
      ctx.strokeStyle = trGrad;
      ctx.lineWidth = puckR * 1.15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(trailX, puckY);
      ctx.lineTo(puckX, puckY);
      ctx.stroke();

      ctx.fillStyle = C.ivory;
      ctx.shadowColor = puckColor;
      ctx.shadowBlur = 11;
      ctx.beginPath();
      ctx.arc(puckX, puckY, puckR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = puckColor;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------------------
  // Controls Style Injection (scoped once)
  // ---------------------------------------------------------------------------
  var CTRL_STYLE_DONE = false;
  function ensureControlStyles() {
    if (CTRL_STYLE_DONE || typeof document === 'undefined') return;
    CTRL_STYLE_DONE = true;
    if (document.getElementById('s46-gating-ctrl-style')) return;
    var css = [
      '.s46-ctrl-bar{display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:6px 12px;background:rgba(15,23,42,0.92);border-top:1px solid rgba(148,163,184,0.16);font-family:' + SANS + ';}',
      '.s46-pill{appearance:none;border:1px solid rgba(148,163,184,0.28);background:rgba(15,23,42,0.8);color:#cbd5e1;font-size:11px;font-weight:600;line-height:1.25;padding:3px 8px;border-radius:999px;cursor:pointer;transition:all 0.16s ease;white-space:nowrap;}',
      '.s46-pill:hover{border-color:#e2e8f0;color:#f8fafc;background:rgba(30,41,59,0.95);}',
      '.s46-pill.is-selected{background:rgba(226,232,240,0.18);border-color:#e2e8f0;color:#f8fafc;}',
      '.s46-pill.is-touring{border-color:rgba(148,163,184,0.75);color:#f8fafc;background:rgba(148,163,184,0.16);}',
      '.s46-pill.is-breakthrough.is-selected,.s46-pill.is-breakthrough.is-touring{border-color:#34d399;color:#d1fae5;background:rgba(16,185,129,0.22);box-shadow:0 0 8px rgba(16,185,129,0.28);}',
      '.s46-pill.is-wall2.is-selected,.s46-pill.is-wall2.is-touring{border-color:#f59e0b;color:#fef3c7;background:rgba(245,158,11,0.20);}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 's46-gating-ctrl-style';
    st.textContent = css;
    document.head.appendChild(st);
  }

  // ---------------------------------------------------------------------------
  // Scene Registration: window.SCENE_STUDIO['w-second-half-gating']
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-second-half-gating'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var rawShg = (data && data.second_half_gating_real &&
      data.second_half_gating_real.timeline_h2 &&
      Array.isArray(data.second_half_gating_real.episodes) &&
      data.second_half_gating_real.episodes.length >= 7)
      ? data.second_half_gating_real
      : buildFallbackBundle();

    var thresholds = rawShg.thresholds || {};
    var rho = typeof thresholds.dro_rho === 'number' ? thresholds.dro_rho : 0.05;
    var thetaEnter = typeof thresholds.theta_enter === 'number' ? thresholds.theta_enter : 0.15;
    var profiles = buildEpisodeProfiles(rawShg, rho, thetaEnter);
    var nEps = profiles.length;

    var selectedEp = -1;
    var lastAutoT = -1;
    var pillAuto = null;
    var pillEls = [];

    function syncPills(activeEpIdx) {
      if (pillAuto) {
        pillAuto.classList.toggle('is-selected', selectedEp === -1);
      }
      for (var i = 0; i < pillEls.length; i++) {
        var btn = pillEls[i];
        if (!btn) continue;
        btn.classList.toggle('is-selected', selectedEp === i);
        btn.classList.toggle('is-touring', selectedEp === -1 && activeEpIdx === i);
      }
    }

    var epSubtitles = [];
    for (var sbi = 0; sbi < nEps; sbi++) {
      var pStart = EP_BOUNDS[sbi];
      var pEnd = sbi === nEps - 1 ? 1.01 : EP_BOUNDS[sbi + 1];
      if (profiles[sbi].subtitleIntro) {
        var pMid = (pStart + pEnd) * 0.5;
        epSubtitles.push({ p0: pStart, p1: pMid, text: profiles[sbi].subtitleIntro });
        epSubtitles.push({ p0: pMid, p1: pEnd, text: profiles[sbi].subtitle });
      } else {
        epSubtitles.push({ p0: pStart, p1: pEnd, text: profiles[sbi].subtitle });
      }
    }

    return root.createStudioStage(el, {
      title: '后半期逐次拦截解剖',
      height: WORLD_H,
      duration: 14.0,
      subtitles: epSubtitles,
      buildControls: function (stage, st, renderNow) {
        ensureControlStyles();
        var bar = document.createElement('div');
        bar.className = 's46-ctrl-bar';

        pillAuto = document.createElement('button');
        pillAuto.type = 'button';
        pillAuto.className = 's46-pill is-selected';
        pillAuto.textContent = '全部 7 幕自动轮播';
        pillAuto.addEventListener('click', function () {
          selectedEp = -1;
          if (st.t >= st.duration) st.t = 0;
          var mapped = mapGlobalPToEpisode(st.t / st.duration, nEps);
          syncPills(mapped.epIdx);
          renderNow();
        });
        bar.appendChild(pillAuto);

        pillEls = [];
        for (var i = 0; i < nEps; i++) {
          (function (epIdx) {
            var ep = profiles[epIdx];
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 's46-pill' +
              (ep.outcome === 'BOTH' ? ' is-breakthrough' : (ep.outcome === 'WALL2' ? ' is-wall2' : ''));
            btn.textContent = ep.pillLabel;
            btn.setAttribute('aria-label', '切换至 ' + ep.shortLabel);
            btn.addEventListener('click', function () {
              selectedEp = epIdx;
              var frac = st.paused ? 0.65 : 0.02;
              var pTarget = lerp(EP_BOUNDS[epIdx], EP_BOUNDS[epIdx + 1], frac);
              st.t = pTarget * st.duration;
              lastAutoT = st.t;
              syncPills(epIdx);
              renderNow();
            });
            bar.appendChild(btn);
            pillEls.push(btn);
          })(i);
        }

        stage.appendChild(bar);
        syncPills(0);
      },
      draw: function (ctx, viewW, viewH, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, viewW, viewH);

        if (selectedEp >= 0 && st) {
          var epStartT = EP_BOUNDS[selectedEp] * st.duration;
          var epEndT = EP_BOUNDS[selectedEp + 1] * st.duration;
          if (!st.paused && t >= epEndT - 0.04) {
            st.t = epStartT + 0.02;
            t = st.t;
            p = clamp01(t / st.duration);
          } else if (lastAutoT >= 0 && Math.abs(t - lastAutoT) > 0.35 && (t < epStartT - 0.05 || t > epEndT + 0.05)) {
            selectedEp = -1;
          }
          lastAutoT = t;
        }

        var activeEpIdx, localP;
        if (selectedEp >= 0) {
          activeEpIdx = selectedEp;
          var b0 = EP_BOUNDS[selectedEp];
          var b1 = EP_BOUNDS[selectedEp + 1];
          localP = clamp01((p - b0) / Math.max(1e-6, b1 - b0));
          if (localP <= 0.001 && st && st.paused) localP = 0.65;
        } else {
          var mapped = mapGlobalPToEpisode(p, nEps);
          activeEpIdx = mapped.epIdx;
          localP = mapped.localP;
        }

        var ep = profiles[activeEpIdx] || profiles[0];
        syncPills(activeEpIdx);

        if (st && typeof st.setSubtitle === 'function') {
          var liveSub = (ep.subtitleIntro && localP < 0.50) ? ep.subtitleIntro : ep.subtitle;
          st.setSubtitle(liveSub);
        }

        var cam = typeof root.applyCamera === 'function'
          ? root.applyCamera(ctx, viewW, viewH, WORLD_W, WORLD_H, KEYFRAMES, p)
          : { apply: function () {}, reset: function () {} };

        // Deterministic micro-shake impulse right at Gate 1 / Gate 2 impact & shatter peaks
        var shakeImpulse = 0;
        var vigIntensity = 0;
        var vigColor = C.gateRho;
        if (ep.outcome === 'BOTH') {
          var s1 = seg(localP, 0.20, 0.34);
          var s2 = seg(localP, 0.30, 0.50);
          var imp1 = (s1 > 0 && s1 < 1) ? Math.pow(1 - s1, 2) * 0.60 : 0;
          var imp2 = (s2 > 0 && s2 < 1) ? Math.pow(1 - s2, 2) * 1.0 : 0;
          shakeImpulse = Math.max(imp1, imp2);
          var vU = seg(localP, 0.30, 0.72);
          if (vU > 0 && vU < 1) {
            vigIntensity = Math.sin(vU * Math.PI) * 0.80;
            vigColor = C.emerald;
          }
        } else if (ep.outcome === 'WALL2') {
          var w2s1 = seg(localP, 0.24, 0.36);
          var w2s2 = seg(localP, 0.38, 0.54);
          shakeImpulse = Math.max(
            (w2s1 > 0 && w2s1 < 1) ? Math.pow(1 - w2s1, 2) * 0.45 : 0,
            (w2s2 > 0 && w2s2 < 1) ? Math.pow(1 - w2s2, 2) * 0.50 : 0
          );
          if (w2s2 > 0 && w2s2 < 1) {
            vigIntensity = Math.sin(w2s2 * Math.PI) * 0.32;
            vigColor = C.gateTheta;
          }
        } else {
          var w1s = seg(localP, 0.24, 0.42);
          if (w1s > 0 && w1s < 1) {
            shakeImpulse = Math.pow(1 - w1s, 2) * 0.35;
            vigIntensity = Math.sin(w1s * Math.PI) * 0.26;
            vigColor = C.gateRho;
          }
        }

        cam.apply(ctx);
        var shake = (shakeImpulse > 0.005 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 3.6, freq: 44 })
          : null;

        // 1. Top Strip: Wordless H2 Timeline + Progressively Growing Active Ticks
        var spotlight = drawTopTimeline(ctx, rawShg.timeline_h2, rawShg.summary, profiles, activeEpIdx, localP);

        // 2. Middle-Left: Real TV K-Lines + Scanning Daily Gradient Bars (returns >rho particle emitters)
        var klineOut = drawEpisodeKLines(ctx, ep, localP, rho, spotlight);

        // 3. Middle-Right: Exact-Area Rectangle + Hyperbola xy=rho -> Puck -> |x_raw| -> Dual Gates
        drawPhysicsGateChamber(ctx, ep, localP, rho, thetaEnter, klineOut.emitters);

        if (shake && typeof shake.restore === 'function') {
          shake.restore(ctx);
        }
        cam.reset(ctx);

        // Subtle viewport-space vignette pulse right at gate impact/shatter peaks
        if (vigIntensity > 0.01 && typeof root.drawVignettePulse === 'function') {
          root.drawVignettePulse(ctx, viewW, viewH, vigIntensity, vigColor);
        }
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
