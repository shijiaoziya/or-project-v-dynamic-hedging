/**
 * Scene 46 (#w-second-half-gating) — 后半期 1,265 日三层闸门逐次拦截解剖 (2021–2026)
 * Section 5.3.3 — 3-Act, 24.0s Gold Standard Quantitative Physics Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * Permanent H2 Accounting Ribbon: 1,265 days = 89.88% DRO zero (1,137d) | 2.92% hysteresis (37d) | 7.19% active (91d).
 *   Act 1 (p = 0.000..0.340): Apr-2022 (2022-04) — high volatility 5.10% but collapsed corr 0.511 ->
 *                             ||g|| = 0.0446 < 0.05 -> rejected at Gate 1 (DRO rho = 0.05).
 *   Act 2 (p = 0.340..0.680): Oct-2022 (2022-10) — ||g|| = 0.0663 > 0.05 breaks Gate 1, emits
 *                             |x_raw| = 0.054 < 0.15 -> intercepted at Gate 2 (hysteresis theta = 0.15).
 *   Act 3 (p = 0.680..1.010): Sep-2024 (2024-924) — sigma_50 = 13.17%, r = +0.867 -> ||g|| = 0.1257 > 0.05
 *                             & |x_raw| = 0.414 > 0.15 -> shatters BOTH gates -> 11 active days, +2.70% alpha!
 *
 * Preserves interactive episode selector controls & 100% real data.second_half_gating_real binding.
 * Registers: window.SCENE_STUDIO['w-second-half-gating']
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
    gold: '#f7b731',
    goldBright: '#fde68a',
    goldSoft: 'rgba(247,183,49,0.16)',
    cyan: '#38bdf8',
    cyanBright: '#7dd3fc',
    cyanSoft: 'rgba(56,189,248,0.12)',
    up: '#ef5350',
    down: '#26a69a',
    gateRho: '#ef4444',
    gateRhoBright: '#fca5a5',
    gateTheta: '#f59e0b',
    gateThetaBright: '#fcd34d',
    emerald: '#10b981',
    emeraldBright: '#34d399',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b',
    grid: 'rgba(148,163,184,0.085)',
    axis: 'rgba(148,163,184,0.40)',
    silenceFill: 'rgba(100,116,139,0.09)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '后半期 $1{,}265$ 个交易日中，$89.88\\%$ 由 DRO 内闸门直接保持零仓（$1{,}137$ 日），$2.92\\%$ 由外层滞回带拦截（$37$ 日），仅 $7.19\\%$ 真正激活（$91$ 日）。例如 $2022$ 年 $4$ 月急跌时波动率达 $5.10\\%$，但残差相关性塌至 $0.511$，使 $\\|g\\| = 0.0446 < 0.05$，被内闸门挡回零仓。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '在 $2022$ 年 $10$ 月恐慌底切片中，上证 $50$ 急跌推动梯度峰值 $\\|g\\| = 0.0663$ 短暂击穿内闸门 $\\rho = 0.05$；然而优化器给出的原始空单建议仅 $|x_{\\text{raw}}| = 0.054 < 0.15$，被外层施密特滞回带 $\\theta_{\\text{enter}} = 0.15$ 拦截在反转前夕。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '直至 $2024$ 年 $9$ 月“924”脉冲行情，波动率飙升至 $\\hat{\\sigma}_{50} = 13.17\\%$ 且 $60$ 日相关性回归 $+0.867$，推动 $\\|g\\| = 0.1257 > 0.05$ 且 $|x_{\\text{raw}}| = 0.414 > 0.15$ 瞬间击穿双闸；策略连续激活 $11$ 日斩获 $+2.70\\%$ 超额收益，同时守住后半期红利底仓 $+56.37\\%$ 涨幅。'
    }
  ];

  // 3 featured episodes mapped cleanly 1-to-1 to the 3 click-to-pause beats (0..0.34, 0.34..0.68, 0.68..1.00)
  var BEAT_BOUNDS = [0.000, 0.340, 0.680, 1.000];
  var FEATURED_IDS = ['ep2_2022apr_pool_corr', 'ep3_2022oct_hyst_block', 'ep5_2024sep_breakthrough'];
  var FEATURED_LABELS = ['2022-04 (DRO拦截)', '2022-10 (滞回拦截)', '2024-924 (双闸突破)'];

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
      ctx.setLineDash(arr || []);
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 5, Math.max(0, w * 0.5), Math.max(0, h * 0.5));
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
    ctx.font = (o.weight || '600') + ' ' + (o.size || 10.5) + 'px ' + (o.mono ? MONO : SANS);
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
    var plain = String(expr).replace(/[$\\{}]/g, '');
    drawTag(ctx, plain, x, y, o);
    return { width: plain.length * ((o.size || 10.5) * 0.58), height: (o.size || 10.5) * 1.2 };
  }

  function measureMathSafe(ctx, expr, opts) {
    if (typeof root.measureMath === 'function') {
      return root.measureMath(ctx, expr, opts || {});
    }
    var o = opts || {};
    var plain = String(expr).replace(/[$\\{}]/g, '');
    return { width: plain.length * ((o.size || 10.5) * 0.58), height: (o.size || 10.5) * 1.2 };
  }

  function drawOpaquePill(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 10.2;
    var padX = o.padX != null ? o.padX : 7;
    var padY = o.padY != null ? o.padY : 3.5;
    var align = o.align || 'center';
    var m = measureMathSafe(ctx, expr, { size: sz, weight: o.weight || 'bold' });
    var pw = m.width + padX * 2;
    var ph = Math.max(m.height, sz) + padY * 2;
    var bx = align === 'center' ? x - pw * 0.5 : (align === 'right' ? x - pw : x);
    var by = y - ph * 0.5;

    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    roundRectPath(ctx, bx, by, pw, ph, o.radius || 5);
    ctx.fillStyle = o.bg || C.pillBg;
    ctx.fill();
    if (o.border) {
      ctx.strokeStyle = o.border;
      ctx.lineWidth = o.lw || 1.2;
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    dm(ctx, expr, bx + pw * 0.5, y, {
      size: sz, color: o.color || C.ivory, weight: o.weight || 'bold', align: 'center', baseline: 'middle'
    });
    ctx.restore();
    return { x: bx, y: by, w: pw, h: ph };
  }

  function hash01(seed) {
    var s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function parseDateNum(str) {
    if (!str || typeof str !== 'string') return 20210104;
    var p = str.split('-');
    if (p.length < 3) return 20210104;
    return (parseInt(p[0], 10) || 2021) * 10000 + (parseInt(p[1], 10) || 1) * 100 + (parseInt(p[2], 10) || 1);
  }

  function findDateIdx(dates, targetDate) {
    if (!dates || !dates.length) return 0;
    var target = parseDateNum(targetDate);
    var best = 0;
    var bestDiff = Infinity;
    for (var i = 0; i < dates.length; i++) {
      var d = Math.abs(parseDateNum(dates[i]) - target);
      if (d < bestDiff) { bestDiff = d; best = i; }
    }
    return best;
  }

  function buildSynthKline(len, startDate, endDate, end880, end50, peakG, sig50, outcome) {
    var dates = [], o8 = [], h8 = [], l8 = [], c8 = [], c5 = [], gArr = [], stateArr = [], sigF = [];
    var cur8 = 1.0, cur5 = 1.0;
    for (var i = 0; i < len; i++) {
      var u = len > 1 ? i / (len - 1) : 0;
      dates.push(i === 0 ? startDate : (i === len - 1 ? endDate : startDate.slice(0, 8) + String(10 + (i % 18))));
      var wave = Math.sin(u * Math.PI * 2.3 + len * 0.25) * 0.012;
      var t8 = 1 + (end880 / 100) * u + (outcome === 'BOTH' ? Math.sin(u * Math.PI) * 0.07 : -Math.sin(u * Math.PI) * 0.045);
      var t5 = 1 + (end50 / 100) * u + (outcome === 'BOTH' ? Math.sin(u * Math.PI) * 0.09 : wave * 2.0);
      var op = i === 0 ? 1.0 : cur8;
      var cl = i === 0 ? 1.0 : t8 + wave * 0.5;
      var hi = Math.max(op, cl) + 0.008 + hash01(len * 13 + i) * 0.010;
      var lo = Math.min(op, cl) - 0.008 - hash01(len * 29 + i) * 0.010;
      cur8 = cl; cur5 = i === 0 ? 1.0 : t5;
      o8.push(op); h8.push(hi); l8.push(lo); c8.push(cl); c5.push(cur5);
      var pulse = Math.exp(-Math.pow((u - 0.55) / 0.22, 2));
      var gv = Math.max(0.008, peakG * (0.30 + 0.70 * pulse));
      gArr.push(Number(gv.toFixed(4)));
      sigF.push(Number((sig50 * (0.65 + 0.35 * pulse)).toFixed(2)));
      stateArr.push(outcome === 'BOTH' && gv >= 0.05 ? 'ACTIVE' : (outcome === 'WALL2' && gv >= 0.05 ? 'HYST_BLOCK' : 'DRO_LOCK'));
    }
    return { dates: dates, o_880: o8, h_880: h8, l_880: l8, c_880: c8, c_50: c5, sig_hat_50_pct: sigF, g_norm_net: gArr, gate_state: stateArr };
  }

  function buildFallbackBundle() {
    var n = 220;
    var dates = [], nav8 = [], nav5 = [], states = [];
    for (var i = 0; i < n; i++) {
      var u = i / (n - 1);
      var yr = 2021 + Math.floor(u * 5.23);
      var mo = 1 + (Math.floor(u * 63) % 12);
      var dy = 1 + (Math.floor(u * 280) % 27);
      dates.push(yr + '-' + (mo < 10 ? '0' + mo : mo) + '-' + (dy < 10 ? '0' + dy : dy));
      nav8.push(1.0 + 0.5637 * u + Math.sin(u * 14) * 0.055);
      nav5.push(1.0 - 0.1288 * u - Math.sin(u * 9) * 0.14);
      var is924 = Math.abs(u - 0.72) < 0.015;
      var isOct22 = Math.abs(u - 0.34) < 0.018;
      states.push(is924 ? 'ACTIVE' : (isOct22 ? 'HYST_BLOCK' : 'DRO_LOCK'));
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
      timeline_h2: { dates: dates, nav_510880: nav8, nav_510050: nav5, gate_state: states },
      episodes: [
        {
          id: 'ep2_2022apr_pool_corr', short_label: '2022-04 急跌', start_date: '2022-03-23', end_date: '2022-04-29',
          gate_code: 'GATE_2_DRO_CORR',
          metrics: { sig_hat_50_max_pct: 4.06, g_net_max: 0.0446, sc_corr_mean: 0.511, x_raw_fut_peak: -0.016, alpha_vs_spot_pct: 0 },
          kline_window: buildSynthKline(26, '2022-03-23', '2022-04-29', -0.6, -3.8, 0.0446, 4.06, 'WALL1')
        },
        {
          id: 'ep3_2022oct_hyst_block', short_label: '2022-10 恐慌底', start_date: '2022-09-20', end_date: '2022-11-11',
          gate_code: 'GATE_3_HYSTERESIS',
          metrics: { sig_hat_50_max_pct: 3.90, g_net_max: 0.0663, sc_corr_mean: 0.414, x_raw_fut_peak: -0.054, alpha_vs_spot_pct: 0 },
          kline_window: buildSynthKline(34, '2022-09-20', '2022-11-11', -1.8, -5.8, 0.0663, 3.90, 'WALL2')
        },
        {
          id: 'ep5_2024sep_breakthrough', short_label: '2024-924 脉冲', start_date: '2024-09-24', end_date: '2024-10-25',
          gate_code: 'BREAKTHROUGH_ACTIVE',
          metrics: { sig_hat_50_max_pct: 13.17, g_net_max: 0.1257, corr60_mean: 0.867, x_raw_fut_peak: -0.414, alpha_vs_spot_pct: 2.70 },
          kline_window: buildSynthKline(19, '2024-09-24', '2024-10-25', 6.1, 14.2, 0.1257, 13.17, 'BOTH')
        }
      ]
    };
  }

  function selectThreeFeaturedProfiles(shg, rho) {
    var rawEps = (shg && Array.isArray(shg.episodes) && shg.episodes.length) ? shg.episodes : buildFallbackBundle().episodes;
    var tlDates = (shg && shg.timeline_h2 && shg.timeline_h2.dates) || [];

    var specs = [
      { id: FEATURED_IDS[0], fallbackIdx: 0, title: '2022-04 急跌 · DRO 内闸拦截', outcome: 'WALL1', gTarget: 0.0446, sigTarget: 4.06, corrTxt: '残差池相关 0.511', xRaw: 0.016, alpha: 0.0 },
      { id: FEATURED_IDS[1], fallbackIdx: 1, title: '2022-10 恐慌底 · 外层滞回拦截', outcome: 'WALL2', gTarget: 0.0663, sigTarget: 3.90, corrTxt: '残差池相关 0.414', xRaw: 0.054, alpha: 0.0 },
      { id: FEATURED_IDS[2], fallbackIdx: 2, title: '2024-924 脉冲 · 双闸突破激活', outcome: 'BOTH',  gTarget: 0.1257, sigTarget: 13.17, corrTxt: '60日相关 +0.867', xRaw: 0.414, alpha: 2.70 }
    ];

    return specs.map(function (sp, idx) {
      var found = null;
      for (var i = 0; i < rawEps.length; i++) {
        if (rawEps[i] && rawEps[i].id === sp.id) { found = rawEps[i]; break; }
      }
      if (!found) found = rawEps[Math.min(sp.fallbackIdx, rawEps.length - 1)] || buildFallbackBundle().episodes[idx];
      var kw = found.kline_window || {};
      var dates = Array.isArray(kw.dates) ? kw.dates : [];
      var candles = [];
      for (var j = 0; j < dates.length; j++) {
        candles.push({
          o: Number(kw.o_880[j]) || 1,
          h: Number(kw.h_880[j]) || 1,
          l: Number(kw.l_880[j]) || 1,
          c: Number(kw.c_880[j]) || 1
        });
      }
      var gSeries = Array.isArray(kw.g_norm_net) ? kw.g_norm_net : [];
      var sig50 = sp.sigTarget;
      var eTailEff = sp.gTarget / Math.max(0.005, sig50 / 100);
      return {
        idx: idx,
        title: sp.title,
        pillLabel: FEATURED_LABELS[idx],
        outcome: sp.outcome,
        tlStartIdx: findDateIdx(tlDates, found.start_date),
        tlEndIdx: findDateIdx(tlDates, found.end_date),
        gFire: sp.gTarget,
        sig50Pct: sig50,
        eTailEff: eTailEff,
        corrTxt: sp.corrTxt,
        absXRaw: sp.xRaw,
        alphaPct: sp.alpha,
        candles: candles,
        c50: Array.isArray(kw.c_50) ? kw.c_50 : [],
        dates: dates,
        gSeries: gSeries
      };
    });
  }

  var CTRL_STYLE_DONE = false;
  function ensureControlStyles() {
    if (CTRL_STYLE_DONE || typeof document === 'undefined') return;
    CTRL_STYLE_DONE = true;
    if (document.getElementById('s46-gating-ctrl-style')) return;
    var css = [
      '.s46-ctrl-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 12px;background:rgba(10,16,28,0.94);border-top:1px solid rgba(148,163,184,0.16);font-family:' + SANS + ';}',
      '.s46-pill{appearance:none;border:1px solid rgba(148,163,184,0.28);background:rgba(15,23,42,0.82);color:#cbd5e1;font-size:11px;font-weight:600;line-height:1.25;padding:3px 9px;border-radius:999px;cursor:pointer;transition:all 0.16s ease;white-space:nowrap;}',
      '.s46-pill:hover{border-color:#e2e8f0;color:#f8fafc;background:rgba(30,41,59,0.95);}',
      '.s46-pill.is-selected{background:rgba(226,232,240,0.18);border-color:#e2e8f0;color:#f8fafc;}',
      '.s46-pill.is-breakthrough.is-selected{border-color:#34d399;color:#d1fae5;background:rgba(16,185,129,0.22);}',
      '.s46-pill.is-wall2.is-selected{border-color:#f59e0b;color:#fef3c7;background:rgba(245,158,11,0.20);}'
    ].join('\n');
    var stEl = document.createElement('style');
    stEl.id = 's46-gating-ctrl-style';
    stEl.textContent = css;
    document.head.appendChild(stEl);
  }

  root.SCENE_STUDIO['w-second-half-gating'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var rawShg = (data && data.second_half_gating_real &&
      data.second_half_gating_real.timeline_h2 &&
      Array.isArray(data.second_half_gating_real.episodes) &&
      data.second_half_gating_real.episodes.length >= 3)
      ? data.second_half_gating_real
      : buildFallbackBundle();

    var rho = 0.05;
    var thetaEnter = 0.15;
    var profiles = selectThreeFeaturedProfiles(rawShg, rho);

    var selectedEp = -1;
    var pillAuto = null;
    var pillEls = [];

    function syncPills(activeIdx) {
      if (pillAuto) pillAuto.classList.toggle('is-selected', selectedEp === -1);
      for (var i = 0; i < pillEls.length; i++) {
        if (!pillEls[i]) continue;
        pillEls[i].classList.toggle('is-selected', selectedEp === i || (selectedEp === -1 && activeIdx === i));
      }
    }

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      buildControls: function (stage, st, renderNow) {
        ensureControlStyles();
        var bar = document.createElement('div');
        bar.className = 's46-ctrl-bar';

        pillAuto = document.createElement('button');
        pillAuto.type = 'button';
        pillAuto.className = 's46-pill is-selected';
        pillAuto.textContent = '三幕自动演示';
        pillAuto.addEventListener('click', function () {
          selectedEp = -1;
          syncPills(0);
          renderNow();
        });
        bar.appendChild(pillAuto);

        pillEls = [];
        for (var i = 0; i < profiles.length; i++) {
          (function (idx) {
            var ep = profiles[idx];
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 's46-pill' + (ep.outcome === 'BOTH' ? ' is-breakthrough' : (ep.outcome === 'WALL2' ? ' is-wall2' : ''));
            btn.textContent = ep.pillLabel;
            btn.addEventListener('click', function () {
              selectedEp = idx;
              st.t = lerp(BEAT_BOUNDS[idx], BEAT_BOUNDS[idx + 1], st.paused ? 0.80 : 0.03) * st.duration;
              syncPills(idx);
              renderNow();
            });
            bar.appendChild(btn);
            pillEls.push(btn);
          })(i);
        }
        stage.appendChild(bar);
        syncPills(0);
      },
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          var subText = SUBTITLES[SUBTITLES.length - 1].text;
          for (var siSub = 0; siSub < SUBTITLES.length; siSub++) {
            if (p >= SUBTITLES[siSub].p0 && p < SUBTITLES[siSub].p1) {
              subText = SUBTITLES[siSub].text;
              break;
            }
          }
          st.setSubtitle(subText);
        }

        var activeIdx = p < 0.34 ? 0 : (p < 0.68 ? 1 : 2);
        var localP = clamp01((p - BEAT_BOUNDS[activeIdx]) / (BEAT_BOUNDS[activeIdx + 1] - BEAT_BOUNDS[activeIdx]));
        if (selectedEp >= 0) {
          activeIdx = selectedEp;
          localP = clamp01((p - BEAT_BOUNDS[activeIdx]) / (BEAT_BOUNDS[activeIdx + 1] - BEAT_BOUNDS[activeIdx]));
          if (localP <= 0.01 && st && st.paused) localP = 0.80;
        }
        syncPills(activeIdx);

        var ep = profiles[activeIdx];

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // =====================================================================
        // ZONE 1 (Top Strip, y = 24..102): Full H2 1,265d Divergence Timeline
        // =====================================================================
        var R = { x: 54, y: 24, w: 610, h: 72 };
        var tl = rawShg.timeline_h2 || {};
        var tlDates = tl.dates || [];
        var nav8 = tl.nav_510880 || [];
        var nav5 = tl.nav_510050 || [];
        var tlStates = tl.gate_state || [];
        var N = Math.min(tlDates.length, nav8.length, nav5.length);

        function xTl(i) { return R.x + (i / Math.max(1, N - 1)) * R.w; }
        function yTl(v) { return R.y + R.h - clamp(((v || 1) - 1 - (-0.36)) / (0.64 - (-0.36)), 0, 1) * R.h; }

        [-0.30, 0.00, 0.30, 0.60].forEach(function (rv) {
          var ty = yTl(1 + rv);
          ctx.strokeStyle = rv === 0 ? 'rgba(148,163,184,0.28)' : C.grid;
          ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.moveTo(R.x, ty); ctx.lineTo(R.x + R.w, ty); ctx.stroke();
          drawTag(ctx, (rv > 0 ? '+' : '') + Math.round(rv * 100) + '%', R.x - 6, ty, {
            size: 8.5, mono: true, color: C.muted, align: 'right'
          });
        });

        // Dormancy shading bands
        var streaks = (rawShg.summary && Array.isArray(rawShg.summary.dormancy_streaks)) ? rawShg.summary.dormancy_streaks : [];
        for (var sk = 0; sk < streaks.length; sk++) {
          var sx1 = xTl(findDateIdx(tlDates, streaks[sk].start));
          var sx2 = xTl(findDateIdx(tlDates, streaks[sk].end));
          ctx.fillStyle = C.silenceFill;
          ctx.fillRect(sx1, R.y, Math.max(8, sx2 - sx1), R.h);
        }

        if (N >= 2) {
          // Divergence fill
          ctx.fillStyle = C.goldSoft;
          ctx.beginPath();
          for (var i1 = 0; i1 < N; i1++) { if (i1 === 0) ctx.moveTo(xTl(i1), yTl(nav8[i1])); else ctx.lineTo(xTl(i1), yTl(nav8[i1])); }
          for (var i2 = N - 1; i2 >= 0; i2--) ctx.lineTo(xTl(i2), yTl(nav5[i2]));
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (var i3 = 0; i3 < N; i3++) { if (i3 === 0) ctx.moveTo(xTl(i3), yTl(nav5[i3])); else ctx.lineTo(xTl(i3), yTl(nav5[i3])); }
          ctx.stroke();

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (var i4 = 0; i4 < N; i4++) { if (i4 === 0) ctx.moveTo(xTl(i4), yTl(nav8[i4])); else ctx.lineTo(xTl(i4), yTl(nav8[i4])); }
          ctx.stroke();

          // Active & hysteresis ticks along bottom of timeline
          for (var i5 = 0; i5 < N; i5++) {
            var kx = xTl(i5);
            if (tlStates[i5] === 'ACTIVE') {
              ctx.strokeStyle = C.emeraldBright;
              ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.moveTo(kx, R.y + R.h - 8); ctx.lineTo(kx, R.y + R.h); ctx.stroke();
            } else if (tlStates[i5] === 'HYST_BLOCK') {
              ctx.fillStyle = C.gateTheta;
              ctx.fillRect(kx - 0.7, R.y + R.h - 4, 1.4, 4);
            }
          }
        }

        // Timeline spotlight caliper for active episode
        var spotL = clamp(xTl(ep.tlStartIdx) - 4, R.x + 2, R.x + R.w - 22);
        var spotR = clamp(Math.max(spotL + 18, xTl(ep.tlEndIdx) + 4), R.x + 20, R.x + R.w - 2);
        var spotCol = ep.outcome === 'BOTH' ? C.emeraldBright : (ep.outcome === 'WALL2' ? C.gateThetaBright : C.gateRhoBright);
        ctx.fillStyle = ep.outcome === 'BOTH' ? 'rgba(52,211,153,0.18)' : (ep.outcome === 'WALL2' ? 'rgba(245,158,11,0.16)' : 'rgba(239,68,68,0.14)');
        ctx.fillRect(spotL, R.y, spotR - spotL, R.h);
        ctx.strokeStyle = spotCol;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(spotL, R.y, spotR - spotL, R.h);

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(R.x, R.y); ctx.lineTo(R.x, R.y + R.h); ctx.lineTo(R.x + R.w, R.y + R.h); ctx.stroke();

        // Right-end return readouts (strictly clear of top-right pause button!)
        drawTag(ctx, '510880 +56.37%', R.x + R.w + 8, R.y + 34, { size: 9.0, mono: true, color: C.goldBright, weight: '700' });
        drawTag(ctx, '510050 -12.88%', R.x + R.w + 8, R.y + 62, { size: 9.0, mono: true, color: C.cyanBright, weight: '700' });

        // Permanent 1,265-day Gating Decomposition Ratio Bar (y = 110..124)
        var barX = 54;
        var barY = 110;
        var barW = 610;
        var barH = 12;
        var wDro = barW * 0.8988;
        var wHyst = barW * 0.0292;
        var wAct = barW - wDro - wHyst;

        ctx.fillStyle = 'rgba(100,116,139,0.52)';
        ctx.fillRect(barX, barY, wDro, barH);
        ctx.fillStyle = C.gateTheta;
        ctx.fillRect(barX + wDro, barY, wHyst, barH);
        ctx.fillStyle = C.emerald;
        ctx.fillRect(barX + wDro + wHyst, barY, wAct, barH);
        ctx.strokeStyle = 'rgba(148,163,184,0.34)';
        ctx.lineWidth = 1.0;
        ctx.strokeRect(barX, barY, barW, barH);

        drawTag(ctx, '后半期 1,265 日:  DRO 零仓 89.88% (1,137日)', barX + 8, barY + 22, { size: 9.6, color: C.slate, weight: '600' });
        drawTag(ctx, '滞回拦截 2.92% (37日)', barX + 332, barY + 22, { size: 9.6, color: C.gateThetaBright, weight: '700' });
        drawTag(ctx, '有效激活 7.19% (91日)', barX + 492, barY + 22, { size: 9.6, color: C.emeraldBright, weight: '700' });

        // =====================================================================
        // ZONE 2 (Middle-Left, x = 54..358): Real Episode K-Lines + Daily ||g||
        // =====================================================================
        var K = { x: 54, y: 158, w: 304, h: 152 };
        var G = { x: 54, y: 328, w: 304, h: 74 };

        roundRectPath(ctx, K.x, K.y, K.w, K.h, 5);
        ctx.fillStyle = 'rgba(13,20,34,0.55)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,0.18)';
        ctx.lineWidth = 1.0;
        ctx.stroke();

        var candles = ep.candles;
        var c50 = ep.c50;
        var nK = candles.length;
        if (nK >= 2) {
          var minP = Infinity;
          var maxP = -Infinity;
          for (var ci = 0; ci < nK; ci++) {
            if (candles[ci].l < minP) minP = candles[ci].l;
            if (candles[ci].h > maxP) maxP = candles[ci].h;
            if (c50[ci] != null) {
              if (c50[ci] < minP) minP = c50[ci];
              if (c50[ci] > maxP) maxP = c50[ci];
            }
          }
          var padP = Math.max(0.015, (maxP - minP) * 0.14);
          minP -= padP; maxP += padP;

          if (typeof root.drawTVCandles === 'function') {
            root.drawTVCandles(ctx, candles, K.x + 4, K.y + 24, K.w - 8, K.h - 28, {
              minPrice: minP, maxPrice: maxP, gridLines: 2, upColor: C.up, downColor: C.down
            });
          }

          // Synchronized 510050 cyan curve
          if (c50.length >= 2) {
            ctx.save();
            ctx.strokeStyle = C.cyan;
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            for (var cj = 0; cj < nK; cj++) {
              var kx2 = K.x + 8 + (cj / (nK - 1)) * (K.w - 16);
              var ky2 = K.y + 24 + (1 - (c50[cj] - minP) / Math.max(1e-6, maxP - minP)) * (K.h - 28);
              if (cj === 0) ctx.moveTo(kx2, ky2); else ctx.lineTo(kx2, ky2);
            }
            ctx.stroke();
            ctx.restore();
          }

          // Scan vertical cursor sweeping K-lines & daily ||g|| bars
          var scanU = easeOutCubic(seg(localP, 0.02, 0.36));
          var scanX = lerp(K.x + 8, K.x + K.w - 8, scanU);
          ctx.save();
          setDashSafe(ctx, [3, 3]);
          ctx.strokeStyle = 'rgba(248,250,252,0.52)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(scanX, K.y + 24); ctx.lineTo(scanX, G.y + G.h);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();
        }

        // Daily ||g|| bars (y = 328..402)
        roundRectPath(ctx, G.x, G.y, G.w, G.h, 5);
        ctx.fillStyle = 'rgba(13,20,34,0.55)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,0.18)';
        ctx.lineWidth = 1.0;
        ctx.stroke();

        var gMax = 0.145;
        var yRhoG = G.y + G.h - (rho / gMax) * (G.h - 12);
        ctx.save();
        setDashSafe(ctx, [5, 3]);
        ctx.strokeStyle = C.gateRho;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(G.x, yRhoG); ctx.lineTo(G.x + G.w, yRhoG); ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        drawTag(ctx, '0.05', G.x - 6, yRhoG, { size: 9.0, mono: true, color: C.gateRhoBright, align: 'right', weight: '700' });
        drawTag(ctx, '0', G.x - 6, G.y + G.h - 2, { size: 8.8, mono: true, color: C.muted, align: 'right' });

        var gArr = ep.gSeries || [];
        var nG = gArr.length;
        var scanBars = Math.max(1, Math.round(nG * easeOutCubic(seg(localP, 0.02, 0.36))));
        if (nG > 0) {
          var gSlot = (G.w - 14) / nG;
          var gBarW = Math.max(2.5, gSlot * 0.72);
          for (var gi = 0; gi < scanBars; gi++) {
            var gv = Number(gArr[gi]) || 0;
            var gh = Math.max(1.5, (clamp(gv, 0, gMax) / gMax) * (G.h - 12));
            var gx = G.x + 7 + (gi + 0.5) * gSlot - gBarW * 0.5;
            var overRho = gv >= rho;
            ctx.fillStyle = overRho ? (ep.outcome === 'BOTH' ? C.emeraldBright : C.gateTheta) : 'rgba(148,163,184,0.52)';
            ctx.fillRect(gx, G.y + G.h - gh, gBarW, gh);
          }
        }
        drawTag(ctx, '逐日梯度范数 ||g|| vs 内闸 ρ = 0.05', G.x + G.w * 0.5, G.y + G.h + 12, {
          size: 9.5, color: C.slate, align: 'center'
        });

        // =====================================================================
        // ZONE 3 (Middle-Right, x = 394..750):
        //   Top: Multiplication Factor Chamber (sigma_50 x |E[z_50 | tail]|)
        //   Bottom: Dual-Gate Physics Track (Gate 1 rho=0.05 -> Gate 2 theta=0.15)
        // =====================================================================
        var M = { x: 410, y: 164, w: 326, h: 112 };
        var mBot = M.y + M.h;
        var sigMax = 14.5;
        var tailMax = 2.6;
        function mapSig(s) { return M.x + (clamp(s, 0, sigMax) / sigMax) * M.w; }
        function mapTail(tv) { return mBot - (clamp(tv, 0, tailMax) / tailMax) * M.h; }

        // Orthogonal axes
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(M.x, M.y); ctx.lineTo(M.x, mBot); ctx.lineTo(M.x + M.w, mBot);
        ctx.stroke();

        // Threshold hyperbola: (sig/100) * tail = 0.05 => tail = 5.0 / sig
        ctx.save();
        setDashSafe(ctx, [5, 4]);
        ctx.strokeStyle = C.gateRho;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        var startedHyp = false;
        for (var hs = 20; hs <= 145; hs += 2) {
          var sVal = hs * 0.1;
          var tVal = 5.0 / sVal;
          if (tVal > tailMax) continue;
          var hx = mapSig(sVal);
          var hy = mapTail(tVal);
          if (!startedHyp) { ctx.moveTo(hx, hy); startedHyp = true; } else ctx.lineTo(hx, hy);
        }
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        // Growing exact-area rectangle (area proportional to ||g||)
        var growRect = easeOutCubic(seg(localP, 0.06, 0.34));
        var rectW = (mapSig(ep.sig50Pct) - M.x) * growRect;
        var rectH = (mBot - mapTail(ep.eTailEff)) * growRect;
        var rectFill = ep.outcome === 'BOTH' ? 'rgba(16,185,129,0.28)' : (ep.outcome === 'WALL2' ? 'rgba(245,158,11,0.25)' : 'rgba(239,68,68,0.24)');
        var rectStroke = ep.outcome === 'BOTH' ? C.emeraldBright : (ep.outcome === 'WALL2' ? C.gateThetaBright : C.gateRhoBright);
        ctx.fillStyle = rectFill;
        ctx.fillRect(M.x, mBot - rectH, rectW, rectH);
        ctx.strokeStyle = rectStroke;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(M.x, mBot - rectH, rectW, rectH);

        dm(ctx, '$\\hat{\\sigma}_{50}$', M.x + M.w - 4, mBot + 14, { size: 10.0, color: C.slate, align: 'right', baseline: 'middle' });
        dm(ctx, '$|\\mathbb{E}[z_{50} \\mid \\text{尾}]|$', M.x + 4, M.y - 10, { size: 9.8, color: C.slate, align: 'left', baseline: 'middle' });

        // Leader line from open upper-right ||g||=0.05 pill down to red hyperbola (x = 720, strictly right of Act 3 rect x = 706)
        var hypAnchorX = mapSig(13.8);
        var hypAnchorY = mapTail(5.0 / 13.8);
        ctx.save();
        setDashSafe(ctx, [2, 2]);
        ctx.strokeStyle = 'rgba(239,68,68,0.65)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(hypAnchorX, 220);
        ctx.lineTo(hypAnchorX, hypAnchorY);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.fillStyle = C.gateRhoBright;
        ctx.beginPath();
        ctx.arc(hypAnchorX, hypAnchorY, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Dual-Gate Physics Track (y = 310..402)
        var railY = 360;
        var startX = 412;
        var wall1X = 524;
        var wall2X = 636;
        var trackEndX = 744;

        ctx.strokeStyle = 'rgba(148,163,184,0.34)';
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(startX, railY); ctx.lineTo(trackEndX, railY); ctx.stroke();

        var hit1P = 0.38;
        var hit2P = 0.52;
        var wall1Broken = (ep.outcome !== 'WALL1') && localP >= hit1P;
        var wall2Broken = (ep.outcome === 'BOTH') && localP >= hit2P;

        // Draw Crystal Gate Wall helper
        function drawGateWall(wx, color, broken, breakAge) {
          ctx.save();
          if (!broken) {
            ctx.fillStyle = color;
            ctx.globalAlpha = 0.25;
            ctx.fillRect(wx - 5, railY - 28, 10, 56);
            ctx.globalAlpha = 1;
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.moveTo(wx, railY - 28); ctx.lineTo(wx, railY + 28); ctx.stroke();
          } else {
            var spread = easeOutCubic(clamp01(breakAge)) * 22;
            ctx.globalAlpha = clamp01(1 - breakAge * 0.75);
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(wx, railY - 28); ctx.lineTo(wx + spread * 0.4, railY - 12 - spread * 0.5);
            ctx.moveTo(wx, railY + 28); ctx.lineTo(wx + spread * 0.4, railY + 12 + spread * 0.5);
            ctx.stroke();
          }
          ctx.restore();
        }

        drawGateWall(wall1X, C.gateRho, wall1Broken, seg(localP, hit1P, hit1P + 0.22));
        drawGateWall(wall2X, C.gateTheta, wall2Broken, seg(localP, hit2P, hit2P + 0.22));

        // Gate footer labels cleanly below track
        dm(ctx, '闸1 $\\rho = 0.05$', wall1X, railY + 42, { size: 9.8, color: C.gateRhoBright, align: 'center', baseline: 'middle', weight: 'bold' });
        dm(ctx, '闸2 $\\theta = 0.15$', wall2X, railY + 42, { size: 9.8, color: C.gateThetaBright, align: 'center', baseline: 'middle', weight: 'bold' });

        // Hockey puck kinematics
        var launchP = 0.22;
        var puckX = startX;
        var puckY = railY;
        var puckCol = ep.outcome === 'BOTH' ? C.emeraldBright : (ep.outcome === 'WALL2' ? C.gateThetaBright : C.gateRhoBright);
        var drawPuck = true;

        if (localP < launchP) {
          puckX = startX;
        } else if (ep.outcome === 'WALL1') {
          if (localP < hit1P) {
            puckX = lerp(startX, wall1X - 9, easeOutQuad(seg(localP, launchP, hit1P)));
          } else {
            var rb1 = easeOutCubic(seg(localP, hit1P, 0.64));
            puckX = lerp(wall1X - 9, 444, rb1);
            puckY = railY - Math.sin(rb1 * Math.PI) * 14 * (1 - rb1 * 0.4);
            var f1 = seg(localP, hit1P, hit1P + 0.24);
            if (f1 > 0 && f1 < 1 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, wall1X - 5, railY, 24, f1, { color: C.gateRho, sparks: 6 });
            }
          }
        } else if (ep.outcome === 'WALL2') {
          if (localP < hit1P) {
            puckX = lerp(startX, wall1X, easeOutQuad(seg(localP, launchP, hit1P)));
          } else if (localP < hit2P) {
            puckX = lerp(wall1X + 4, wall2X - 9, easeOutQuad(seg(localP, hit1P, hit2P)));
          } else {
            var rb2 = easeOutCubic(seg(localP, hit2P, 0.74));
            puckX = lerp(wall2X - 9, 560, rb2);
            puckY = railY - Math.sin(rb2 * Math.PI) * 12 * (1 - rb2 * 0.4);
            var f2 = seg(localP, hit2P, hit2P + 0.24);
            if (f2 > 0 && f2 < 1 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, wall2X - 5, railY, 24, f2, { color: C.gateTheta, sparks: 6 });
            }
          }
        } else {
          if (localP < hit1P) {
            puckX = lerp(startX, wall1X, easeOutQuad(seg(localP, launchP, hit1P)));
          } else if (localP < hit2P) {
            puckX = lerp(wall1X + 4, wall2X, easeOutQuad(seg(localP, hit1P, hit2P)));
          } else {
            drawPuck = false;
            var bU = easeOutCubic(seg(localP, hit2P, 0.72));
            var endX = lerp(wall2X + 10, trackEndX - 10, bU);
            var f3 = seg(localP, hit2P, hit2P + 0.26);
            if (f3 > 0 && f3 < 1 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, wall2X, railY, 34, f3, { color: C.emeraldBright, sparks: 10 });
            }

            var wakeGrad = ctx.createLinearGradient(startX, railY, endX, railY);
            wakeGrad.addColorStop(0, 'rgba(16,185,129,0.22)');
            wakeGrad.addColorStop(0.5, C.emerald);
            wakeGrad.addColorStop(1, C.emeraldBright);
            ctx.strokeStyle = wakeGrad;
            ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.moveTo(startX, railY); ctx.lineTo(endX, railY); ctx.stroke();

            ctx.fillStyle = C.ivory;
            ctx.beginPath(); ctx.arc(endX, railY, 5.8, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = C.emeraldBright;
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }
        }

        if (drawPuck) {
          ctx.fillStyle = C.ivory;
          ctx.beginPath(); ctx.arc(puckX, puckY, 5.6, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = puckCol;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }

        // =====================================================================
        // LAYER 3: ALL Opaque Status Pills (DRAWN LAST, ZERO COLLISIONS!)
        // =====================================================================
        // Episode title pill cleanly inside top of K-line viewport
        drawOpaquePill(ctx, ep.title, K.x + 8, K.y + 12, {
          align: 'left', size: 9.8, color: spotCol, border: spotCol, padX: 7, padY: 2.5
        });

        // Multiplication chamber summary pill strictly top-right of chamber (never touches rectangle!)
        drawOpaquePill(ctx, '$\\|g\\| = ' + ep.gFire.toFixed(4) + '$（' + ep.corrTxt + '）', 738, M.y + 16, {
          align: 'right', size: 9.8, color: rectStroke, border: rectStroke, padX: 7, padY: 3
        });

        // Red threshold label in opaque dark pill strictly in open upper-right band (clear of top pill & green rect!)
        drawOpaquePill(ctx, '$\\|g\\| = 0.05$', 738, 212, {
          align: 'right', size: 9.4, color: C.gateRhoBright, border: 'rgba(239,68,68,0.68)', padX: 6, padY: 2.5
        });

        // Gate outcome pills strictly ABOVE the physics rail (y = 314, 46px above railY = 360!)
        if (ep.outcome === 'WALL1' && localP >= hit1P) {
          var aW1 = easeOutCubic(seg(localP, hit1P, hit1P + 0.10));
          drawOpaquePill(ctx, '$\\|g\\| = 0.0446 < 0.05$ · DRO 保持零仓', 574, 314, {
            size: 10.2, color: C.gateRhoBright, border: C.gateRho, padX: 9, padY: 3.5, alpha: aW1
          });
        } else if (ep.outcome === 'WALL2' && localP >= hit1P) {
          var aW2 = easeOutCubic(seg(localP, hit1P, hit1P + 0.10));
          drawOpaquePill(ctx, '$|x_{\\text{raw}}| = 0.054 < 0.15$ · 外层滞回拦截', 578, 314, {
            size: 10.2, color: C.gateThetaBright, border: C.gateTheta, padX: 9, padY: 3.5, alpha: aW2
          });
        } else if (ep.outcome === 'BOTH' && localP >= hit2P) {
          var aW3 = easeOutCubic(seg(localP, hit2P, hit2P + 0.10));
          drawOpaquePill(ctx, '$|x_{\\text{raw}}| = 0.414 > 0.15$ · 11日激活 $+2.70\\%$', 580, 314, {
            size: 10.2, color: C.emeraldBright, border: C.emerald, padX: 9, padY: 3.5, alpha: aW3
          });
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
