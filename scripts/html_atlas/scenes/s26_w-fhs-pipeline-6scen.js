/**
 * Scene 26 (#w-fhs-pipeline-6scen): 四站式连续情景生成流水线 —— #28 的英雄之旅
 *
 * 2026-12-27 Opus rewrite (coordinator mandate #827): ONE continuous single-focus journey of slice #28
 * through 4 stations. A top progress ribbon lights only the active station; every station owns the
 * full stage (no multi-panel pile-up, no bordered PPT cards).
 *   ① p 0.22–0.43  500 → 300 有放回同日封装抽样：吊臂两次抓取 #28，克隆入盘、原件留池（放回脉冲）
 *   ② p 0.28–0.56  乘今日尺 r = z·σ̂_t：2.39 个 σ 方块随 1σ 从 2.09% → 10.45% 同步膨胀，-4.99% → -24.99%
 *   ③ p 0.56–0.80  随机置换 π(s) 抽中 #333，K 线磁吸焊接到 D5 = 2.090，拼成 D0 2.794 → D10 2.463
 *   ④ p 0.80–1.00  缩放回全景：300 条 10 日路径从 D0 扇出，6 条真实代表路径高亮，交给下游 BS/CVaR
 *
 * Data-honesty decisions (定案 2026-12-27, reason: fact-audit consistency with study_guide §FHS table):
 *   - The 10-day path lives on the 510050 price axis (S50 = 2.794 = option underlying), exactly the
 *     study_guide numbers 2.794 → 2.090 → 2.463 (log returns -29.04% / +16.45% on 510050).
 *     Station ② headline numbers are 510880 (-4.99% → -24.99%); the paired 510050 bar shows -29.04%.
 *   - The bundle only carries daily OHLC for 510880. The 510050 candle SHAPES of #28/#333 are the
 *     same-day 510880 log moves scaled by r50/r880 (≈1.16 and ≈1.05); end prices are forced to the
 *     exact 510050 values. If that ratio is not in (0.5, 2) we fall back to a smooth synthetic shape.
 *   - The 300 hairlines are a deterministic pseudo-random illustration of standardized draws; only the
 *     6 highlighted paths come from the real bundle.
 *   - π(s) is a 300→300 one-to-one permutation, NOT a probability weight, so the 6 representative
 *     paths are drawn with equal width (no "π-weighted stroke width").
 *
 * Registers: window.SCENE_STUDIO['w-fhs-pipeline-6scen']
 */
(function (global) {
  'use strict';

  var C = {
    bg: '#0b0f19',
    gold: '#f7b731',
    goldFill: 'rgba(247,183,49,0.80)',
    up: '#ef5350',
    down: '#26a69a',
    sky: '#38bdf8',
    put: '#c084fc',
    ivory: '#f8fafc',
    title: '#94a3b8',
    muted: '#64748b'
  };

  var FONT_UI = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  var FONT_MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';

  // Design space: everything is laid out in a 760 x 440 box, uniformly scaled to fit the canvas.
  var DW = 760;
  var DH = 440;

  var STATIONS = [
    { p0: 0.00, p1: 0.22, label: '⓪ 双因子 σ̂ × z' },
    { p0: 0.22, p1: 0.43, label: '① 500→300 抽样' },
    { p0: 0.43, p1: 0.64, label: '② 标尺拉伸' },
    { p0: 0.64, p1: 0.80, label: '③ 随机置换' },
    { p0: 0.80, p1: 1.00, label: '④ 10日路径定价' }
  ];
  var RIBBON_X = [75, 228, 380, 533, 685];

  // Exact copy of the real bundle record (fhs_6scenarios_real, anchor 2024-10-11) so that the `{}`
  // fallback still tells the true story of #28 -> #333.
  var FALLBACK_FHS = {
    s_t_spot: 3.490205,
    s_t_50: 2.794,
    sigma_hat_spot: 0.104505,
    sigma_hat_50: 0.108055,
    scenarios: [
      { label: '情景 1 · 慢牛连阳', idx_in_pool: 112, r1_50_scaled: 0.076227, p2_r_50: 0.120424 },
      { label: '情景 2 · 缩量横盘', idx_in_pool: 286, r1_50_scaled: -0.01028, p2_r_50: 0.001795 },
      { label: '情景 3 · 风格分化', idx_in_pool: 380, r1_50_scaled: -0.111992, p2_r_50: 0.124609 },
      { label: '情景 4 · 冲高回落', idx_in_pool: 470, r1_50_scaled: 0.113842, p2_r_50: 0.00674 },
      { label: '情景 5 · 深V反转', idx_in_pool: 332, r1_50_scaled: 0.147173, p2_r_50: 0.146502 },
      {
        label: '情景 6 · 危机同步暴跌', idx_in_pool: 28, c0_spot: 2.904744,
        opens_spot: [2.906314, 2.851718, 2.843683, 2.815056, 2.819468],
        highs_spot: [2.917175, 2.868175, 2.85504, 2.829381, 2.831276],
        lows_spot: [2.829704, 2.812731, 2.791276, 2.806062, 2.752938],
        closes_spot: [2.844035, 2.824411, 2.805205, 2.817548, 2.763451],
        r5_spot: -0.049865, r5_50: -0.066951, sigma_ex_spot: 0.020855, sigma_ex_50: 0.024914,
        z_spot: -2.3911, z_50: -2.6873, dlog_iv: 0.1537,
        r1_spot_scaled: -0.249879, r1_50_scaled: -0.290373,
        scaled_ohlc_spot: [
          { open: 3.49967, high: 3.5657, low: 3.06119, close: 3.13967 },
          { open: 3.18241, high: 3.27551, low: 2.97028, close: 3.0326 },
          { open: 3.13773, high: 3.20103, low: 2.85847, close: 2.93067 },
          { open: 2.9826, high: 3.05944, low: 2.93516, close: 2.99586 },
          { open: 3.0061, high: 3.06972, low: 2.66707, close: 2.7185 }
        ],
        p2_idx_in_pool: 333, p2_label: '急跌后深V反弹',
        p2_r_spot: 0.157102, p2_r_50: 0.164456, p2_dlog_iv: -0.2015,
        p2_scaled_ohlc_spot: [
          { open: 2.70204, high: 2.81286, low: 2.56187, close: 2.59728 },
          { open: 2.63772, high: 2.70945, low: 2.09115, close: 2.12547 },
          { open: 2.12041, high: 2.35338, low: 2.08255, close: 2.29371 },
          { open: 2.33643, high: 2.71275, low: 2.25486, close: 2.67561 },
          { open: 2.59919, high: 3.30056, low: 2.50663, close: 3.18096 }
        ]
      }
    ]
  };

  // ---------------------------------------------------------------------------
  // Small helpers
  // ---------------------------------------------------------------------------
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function sstep(e0, e1, x) {
    var t = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function easeOutBack(t) {
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function num(v, d) {
    return (typeof v === 'number' && isFinite(v)) ? v : d;
  }

  function mulberry32(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function fmtPct(v) {
    return (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2) + '%';
  }

  function drawTag(ctx, text, x, y, o) {
    o = o || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= clamp(o.alpha, 0, 1);
    ctx.font = (o.weight || '600') + ' ' + (o.size || 12) + 'px ' + (o.mono ? FONT_MONO : FONT_UI);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.glow) {
      ctx.shadowColor = o.glow;
      ctx.shadowBlur = 10;
    }
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function rrectPath(ctx, x, y, w, h, r) {
    var rr = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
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

  function drawBracket(ctx, x1, x2, y, tick, up, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    var dy = up ? -tick : tick;
    ctx.beginPath();
    ctx.moveTo(x1, y + dy);
    ctx.lineTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.lineTo(x2, y + dy);
    ctx.stroke();
    ctx.restore();
  }

  function miniCandles6(trendVal, seed) {
    var rnd = mulberry32(seed >>> 0);
    var out = [];
    var cur = 0;
    var dir = trendVal >= 0 ? 1 : -1;
    var mag = clamp(Math.abs(trendVal) / 2.6, 0.28, 0.95);
    for (var i = 0; i < 6; i++) {
      var gap = (rnd() - 0.5) * 0.08 * mag;
      var o = clamp(cur + gap, -0.90, 0.90);
      var sign = (rnd() < 0.36) ? -dir : dir;
      var step = sign * mag * (0.14 + 0.20 * rnd());
      var c = clamp(o + step, -0.92, 0.92);
      var upWick = 0.06 + 0.14 * rnd();
      var dnWick = 0.06 + 0.14 * rnd();
      out.push({ o: o, c: c, h: Math.min(1.0, Math.max(o, c) + upWick), l: Math.max(-1.0, Math.min(o, c) - dnWick) });
      cur = c;
    }
    return out;
  }

  function drawMiniKLine(ctx, bars, x, y, w, h, alpha) {
    if (!bars || !bars.length) return;
    var n = bars.length;
    var stepX = w / n;
    var bodyW = Math.max(1.4, stepX * 0.64);
    var lo = 1e9, hi = -1e9;
    for (var i = 0; i < n; i++) {
      if (bars[i].l < lo) lo = bars[i].l;
      if (bars[i].h > hi) hi = bars[i].h;
    }
    var span = Math.max(0.25, hi - lo);
    lo -= span * 0.08;
    hi += span * 0.08;
    function py(v) { return y + (hi - v) / (hi - lo) * h; }

    ctx.save();
    ctx.globalAlpha *= (alpha == null ? 1 : alpha);
    for (var j = 0; j < n; j++) {
      var b = bars[j];
      var cx = x + (j + 0.5) * stepX;
      var col = b.c >= b.o ? C.up : C.down;
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(0.7, w * 0.025);
      ctx.beginPath();
      ctx.moveTo(cx, py(b.h));
      ctx.lineTo(cx, py(b.l));
      ctx.stroke();
      var yO = py(b.o);
      var yC = py(b.c);
      ctx.fillStyle = col;
      ctx.fillRect(cx - bodyW * 0.5, Math.min(yO, yC), bodyW, Math.max(1.2, Math.abs(yC - yO)));
    }
    ctx.restore();
  }

  // A sealed twin-compartment glass capsule: one historical day = (510880 6-bar K, 510050 6-bar K, ΔlnIV).
  function drawEnvelope(ctx, cx, cy, w, h, vals, o) {
    o = o || {};
    ctx.save();
    ctx.globalAlpha *= (o.alpha == null ? 1 : clamp(o.alpha, 0, 1));
    if (o.glow) {
      ctx.shadowColor = 'rgba(247,183,49,0.85)';
      ctx.shadowBlur = 16 * o.glow;
    }
    var x0 = cx - w * 0.5;
    var y0 = cy - h * 0.5;
    rrectPath(ctx, x0, y0, w, h, Math.min(6, w * 0.14));
    ctx.fillStyle = o.hero ? 'rgba(247,183,49,0.14)' : 'rgba(22,32,50,0.86)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'rgba(0,0,0,0)';
    ctx.lineWidth = o.hero ? 1.6 : 1.05;
    ctx.strokeStyle = o.hero ? C.gold : 'rgba(148,163,184,0.44)';
    ctx.stroke();

    // Side-bracket clasps binding top & bottom compartments together
    var claspCol = o.hero ? 'rgba(247,183,49,0.9)' : 'rgba(56,189,248,0.72)';
    var clH = h * 0.24;
    ctx.strokeStyle = claspCol;
    ctx.lineWidth = Math.max(1.1, w * 0.032);
    ctx.beginPath();
    ctx.moveTo(x0 + 2.5, cy - clH);
    ctx.lineTo(x0 - 1.5, cy - clH);
    ctx.lineTo(x0 - 1.5, cy + clH);
    ctx.lineTo(x0 + 2.5, cy + clH);
    ctx.moveTo(x0 + w - 2.5, cy - clH);
    ctx.lineTo(x0 + w + 1.5, cy - clH);
    ctx.lineTo(x0 + w + 1.5, cy + clH);
    ctx.lineTo(x0 + w - 2.5, cy + clH);
    ctx.stroke();

    // Right narrow strip: slim purple ΔlnIV shock bar
    var ivW = Math.max(3, w * 0.12);
    var ivX = x0 + w - ivW - w * 0.07;
    var ivTop = y0 + h * 0.11;
    var ivH = h * 0.78;
    ctx.fillStyle = 'rgba(15,23,42,0.72)';
    ctx.fillRect(ivX, ivTop, ivW, ivH);
    var ivVal = clamp((vals[2] || 0) / 2.5, -1, 1);
    var ivBarH = Math.max(2, Math.abs(ivVal) * ivH * 0.44);
    ctx.fillStyle = C.put;
    ctx.fillRect(ivX + 0.5, ivVal >= 0 ? cy - ivBarH : cy, Math.max(1.5, ivW - 1), ivBarH);

    // Thin horizontal divider separating top (510880) & bottom (510050) compartments
    var kX = x0 + w * 0.18;
    var kW = Math.max(8, ivX - kX - w * 0.06);
    ctx.strokeStyle = 'rgba(148,163,184,0.32)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x0 + w * 0.07, cy);
    ctx.lineTo(ivX - w * 0.05, cy);
    ctx.stroke();

    // Left accent dots (gold = 510880 top, cyan = 510050 bottom)
    var dotR = Math.max(1.4, w * 0.045);
    var dotX = x0 + w * 0.105;
    var topY = y0 + h * 0.08;
    var compH = h * 0.37;
    var botY = cy + h * 0.05;

    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.arc(dotX, topY + compH * 0.5, dotR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = C.sky;
    ctx.beginPath();
    ctx.arc(dotX, botY + compH * 0.5, dotR, 0, Math.PI * 2);
    ctx.fill();

    var seedBase = Math.abs(Math.round((vals[0] || 0) * 1000)) * 31 + Math.abs(Math.round((vals[1] || 0) * 1000)) * 17 + 97;
    var barsTop = o.k880 || miniCandles6(vals[0] || 0, seedBase);
    var barsBot = o.k050 || miniCandles6(vals[1] || 0, seedBase + 503);
    drawMiniKLine(ctx, barsTop, kX, topY, kW, compH, 1);
    drawMiniKLine(ctx, barsBot, kX, botY, kW, compH, 1);
    ctx.restore();
  }

  function synthLog(total, seed) {
    var rnd = mulberry32(seed);
    var out = [];
    var prev = 0;
    var mag = Math.abs(total) + 1e-4;
    for (var i = 0; i < 5; i++) {
      var c = (i === 4) ? total : total * (i + 1) / 5 + (rnd() - 0.5) * mag * 0.12;
      var o = prev + (rnd() - 0.5) * mag * 0.03;
      var pad = mag * 0.05;
      out.push({ o: o, c: c, h: Math.max(o, c) + pad * rnd(), l: Math.min(o, c) - pad * rnd() });
      prev = c;
    }
    return out;
  }

  function shortName(label) {
    var nm = String(label || '');
    var cut = nm.indexOf('·');
    nm = cut >= 0 ? nm.slice(cut + 1).trim() : nm.trim();
    if (nm.length > 4) nm = nm.slice(0, 2) + nm.slice(-2);
    return nm || '情景';
  }

  function drawRibbon(ctx, p) {
    var y = 22;
    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    var lastIdx = STATIONS.length - 1;
    ctx.moveTo(RIBBON_X[0], y);
    ctx.lineTo(RIBBON_X[lastIdx], y);
    ctx.stroke();

    var k = 0;
    for (var i = 0; i < STATIONS.length; i++) {
      if (p >= STATIONS[i].p0) k = i;
    }
    var st = STATIONS[k];
    var frac = clamp((p - st.p0) / (st.p1 - st.p0), 0, 1);
    var progX = k < lastIdx ? lerp(RIBBON_X[k], RIBBON_X[k + 1], frac) : RIBBON_X[lastIdx];
    ctx.strokeStyle = 'rgba(247,183,49,0.75)';
    ctx.beginPath();
    ctx.moveTo(RIBBON_X[0], y);
    ctx.lineTo(progX, y);
    ctx.stroke();

    for (var j = 0; j < STATIONS.length; j++) {
      var s = STATIONS[j];
      var act = sstep(s.p0 - 0.012, s.p0 + 0.012, p) * (j === lastIdx ? 1 : (1 - sstep(s.p1 - 0.012, s.p1 + 0.012, p)));
      var alpha = 0.25 + 0.75 * act;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (act > 0.5) {
        ctx.shadowColor = 'rgba(247,183,49,0.9)';
        ctx.shadowBlur = 12;
      }
      ctx.fillStyle = act > 0.5 ? C.gold : C.title;
      ctx.beginPath();
      ctx.arc(RIBBON_X[j], y, 4 + 2.5 * act, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawTag(ctx, s.label, RIBBON_X[j], y + 18, {
        size: 10.5, weight: '700', align: 'center', alpha: alpha,
        color: act > 0.5 ? C.ivory : C.title
      });
    }
    ctx.restore();
  }

  function ensureSliderStyles() {
    if (typeof document === 'undefined' || document.getElementById('s26-studio-ctrl-style')) return;
    var st = document.createElement('style');
    st.id = 's26-studio-ctrl-style';
    st.textContent = [
      '.s26-ctrl-bar{display:flex;align-items:center;gap:12px;padding:7px 14px;background:rgba(15,23,42,0.88);border-top:1px solid rgba(148,163,184,0.12);font-family:' + FONT_UI + ';font-size:12px;color:#cbd5e1;}',
      '.s26-ctrl-bar input[type=range]{-webkit-appearance:none;appearance:none;flex:1;height:3px;background:rgba(148,163,184,0.28);border-radius:2px;outline:none;cursor:pointer;}',
      '.s26-ctrl-bar input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:13px;height:13px;border-radius:50%;background:#f7b731;border:2px solid #0b0f19;box-shadow:0 0 8px rgba(247,183,49,0.7);cursor:pointer;}',
      '.s26-ctrl-val{min-width:64px;text-align:right;font-family:' + FONT_MONO + ';font-weight:700;color:#f7b731;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  global.SCENE_STUDIO = global.SCENE_STUDIO || {};

  global.SCENE_STUDIO['w-fhs-pipeline-6scen'] = function (el, data) {
    ensureSliderStyles();

    // ------------------------------------------------------------------------
    // Data
    // ------------------------------------------------------------------------
    var fhsRaw = data && data.fhs_6scenarios_real;
    var fhs = (fhsRaw && Array.isArray(fhsRaw.scenarios) && fhsRaw.scenarios.length >= 6) ? fhsRaw : FALLBACK_FHS;
    var scen = fhs.scenarios;
    var FH = FALLBACK_FHS.scenarios[5];
    var hero = null;
    for (var si = 0; si < scen.length; si++) {
      if (scen[si] && scen[si].idx_in_pool === 28) { hero = scen[si]; break; }
    }
    if (!hero) hero = FH;
    function hv(key) {
      var v = hero[key];
      return (v !== undefined && v !== null) ? v : FH[key];
    }

    var sSpot = num(fhs.s_t_spot, 3.490205);
    var s0 = num(fhs.s_t_50, 2.794);
    var baseSig = num(fhs.sigma_hat_spot, 0.104505);
    var baseSig50 = num(fhs.sigma_hat_50, 0.108055);
    var zH = num(hv('z_spot'), -2.3911);
    var z50 = num(hv('z_50'), -2.6873);
    var sigExPct = num(hv('sigma_ex_spot'), 0.020855) * 100;
    var r1_50 = num(hv('r1_50_scaled'), -0.290373);
    var r1_sp = num(hv('r1_spot_scaled'), -0.249879);
    var p2r50 = num(hv('p2_r_50'), 0.164456);
    var p2rsp = num(hv('p2_r_spot'), 0.157102);
    var heroIdx = hero.idx_in_pool || 28;
    var p2Idx = hv('p2_idx_in_pool') || 333;

    // #28 510880 5-day candles in log-return percent space relative to its own D0 (k = 1).
    var heroLog = (function () {
      var c0 = num(hv('c0_spot'), 0);
      var O = hv('opens_spot');
      var Hh = hv('highs_spot');
      var L = hv('lows_spot');
      var Cl = hv('closes_spot');
      if (c0 > 0 && O && Hh && L && Cl && Cl.length >= 5) {
        var out = [];
        for (var i = 0; i < 5; i++) {
          var o = Math.log(O[i] / c0) * 100;
          var c = Math.log(Cl[i] / c0) * 100;
          out.push({
            o: o, c: c,
            h: Math.max(Math.log(Hh[i] / c0) * 100, o, c),
            l: Math.min(Math.log(L[i] / c0) * 100, o, c)
          });
        }
        return out;
      }
      return synthLog(num(hv('r5_spot'), -0.049865) * 100, 2801);
    })();

    // 510050 candle shapes (log returns at base σ̂), see data-honesty note in the header.
    function proxyLog(ohlc, base, ratio, exactClose) {
      if (!Array.isArray(ohlc) || ohlc.length < 5 || !(base > 0) || !(ratio > 0.5 && ratio < 2)) return null;
      var out = [];
      for (var i = 0; i < 5; i++) {
        var b = ohlc[i];
        if (!b) return null;
        var o = Math.log(b.open / base) * ratio;
        var c = Math.log(b.close / base) * ratio;
        var hh = Math.log(b.high / base) * ratio;
        var ll = Math.log(b.low / base) * ratio;
        if (!isFinite(o + c + hh + ll)) return null;
        out.push({ o: o, c: c, h: Math.max(hh, o, c), l: Math.min(ll, o, c) });
      }
      var last = out[4];
      last.c = exactClose;
      last.h = Math.max(last.h, last.c);
      last.l = Math.min(last.l, last.c);
      return out;
    }
    var L1 = proxyLog(hv('scaled_ohlc_spot'), sSpot, r1_50 / r1_sp, r1_50) || synthLog(r1_50, 2802);
    var L2 = proxyLog(hv('p2_scaled_ohlc_spot'), sSpot * Math.exp(r1_sp), p2r50 / p2rsp, p2r50) || synthLog(p2r50, 2803);

    var heroVals = [zH, z50, num(hv('dlog_iv'), 0.1537) * 10];
    var p2Vals = [p2rsp / baseSig, p2r50 / baseSig50, num(hv('p2_dlog_iv'), -0.2015) * 10];
    function peerVals(id) {
      var rnd = mulberry32(id * 7919 + 13);
      return [(rnd() * 2 - 1) * 1.7, (rnd() * 2 - 1) * 1.7, (rnd() * 2 - 1) * 1.4];
    }

    // 300 illustrative standardized two-period draws (deterministic).
    var FAN = (function () {
      var rnd = mulberry32(20241011);
      function randn() {
        var u1 = Math.max(1e-9, rnd());
        var u2 = rnd();
        return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      }
      function buildBridge10(r1, r2, amp1, amp2, seed, bias1, bias2) {
        var r = mulberry32(seed);
        function rn() {
          var a = Math.max(1e-9, r());
          return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * r());
        }
        var pts = [0];
        var e1 = [], s1 = 0;
        for (var k = 0; k < 5; k++) {
          var v = rn() * amp1 + (bias1 ? bias1[k] : 0);
          e1.push(v);
          s1 += v;
        }
        var acc = 0;
        for (var k1 = 0; k1 < 5; k1++) {
          acc += (r1 / 5) + (e1[k1] - s1 / 5);
          pts.push(acc);
        }
        pts[5] = r1;
        var e2 = [], s2 = 0;
        for (var m = 0; m < 5; m++) {
          var v2 = rn() * amp2 + (bias2 ? bias2[m] : 0);
          e2.push(v2);
          s2 += v2;
        }
        acc = r1;
        for (var m1 = 0; m1 < 5; m1++) {
          acc += (r2 / 5) + (e2[m1] - s2 / 5);
          pts.push(acc);
        }
        pts[10] = r1 + r2;
        return pts;
      }
      var out = [];
      for (var i = 0; i < 300; i++) {
        var t1 = rnd() < 0.08 ? 1.7 : 1;
        var t2 = rnd() < 0.08 ? 1.7 : 1;
        var dr1 = randn() * t1 * baseSig50;
        var dr2 = randn() * t2 * baseSig50;
        out.push(buildBridge10(dr1, dr2, baseSig50 * 0.42 * t1, baseSig50 * 0.42 * t2, 20241011 + i * 37));
      }
      return out;
    })();

    // 6 real representative paths (510050 log returns at base σ̂), labeled truthfully by their actual 510050 D0->D5->D10 trajectory.
    var REP_COLORS = ['#ef5350', '#94a3b8', '#38bdf8', '#c084fc', '#2dd4bf'];
    var STAGE4_NAME_MAP = {
      112: '慢牛上行',
      286: '窄幅横盘',
      380: '先抑后扬',
      470: '冲高横盘',
      332: '强势连涨'
    };
    var REGIME_BRIDGE_CFG = {
      112: { amp: 0.018, b1: [0.01, -0.008, 0.012, -0.006, 0.01], b2: [0.008, -0.007, 0.01, -0.005, 0.01] },
      286: { amp: 0.024, b1: [0.014, -0.018, 0.016, -0.015, 0.008], b2: [-0.012, 0.016, -0.014, 0.012, -0.008] },
      380: { amp: 0.026, b1: [-0.025, -0.018, 0.022, 0.015, 0.012], b2: [0.018, -0.014, 0.020, -0.010, 0.015] },
      470: { amp: 0.024, b1: [0.022, 0.018, -0.010, 0.014, -0.012], b2: [-0.018, 0.010, -0.014, 0.008, -0.012] },
      332: { amp: 0.028, b1: [-0.030, -0.022, 0.028, 0.022, 0.018], b2: [0.020, -0.012, 0.018, 0.012, 0.014] }
    };
    function buildRepBridge(r1, r2, idx) {
      var cfg = REGIME_BRIDGE_CFG[idx] || { amp: 0.022 };
      var r = mulberry32((idx || 100) * 997 + 17);
      function rn() {
        var a = Math.max(1e-9, r());
        return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * r());
      }
      var pts = [0];
      var e1 = [], s1 = 0;
      for (var k = 0; k < 5; k++) {
        var v = rn() * cfg.amp + (cfg.b1 ? cfg.b1[k] : 0);
        e1.push(v);
        s1 += v;
      }
      var acc = 0;
      for (var k1 = 0; k1 < 5; k1++) {
        acc += (r1 / 5) + (e1[k1] - s1 / 5);
        pts.push(acc);
      }
      pts[5] = r1;
      var e2 = [], s2 = 0;
      for (var m = 0; m < 5; m++) {
        var v2 = rn() * cfg.amp + (cfg.b2 ? cfg.b2[m] : 0);
        e2.push(v2);
        s2 += v2;
      }
      acc = r1;
      for (var m1 = 0; m1 < 5; m1++) {
        acc += (r2 / 5) + (e2[m1] - s2 / 5);
        pts.push(acc);
      }
      pts[10] = r1 + r2;
      return pts;
    }
    var reps = [];
    var hasHeroRep = false;
    for (var ri = 0, ci = 0; ri < scen.length; ri++) {
      var s = scen[ri];
      if (!s || typeof s.r1_50_scaled !== 'number' || typeof s.p2_r_50 !== 'number') continue;
      var isHero = (s === hero) || (s.idx_in_pool === heroIdx);
      if (isHero) hasHeroRep = true;
      var repName = isHero ? '暴跌反抽' : (STAGE4_NAME_MAP[s.idx_in_pool] || shortName(s.label));
      reps.push({
        r1: s.r1_50_scaled, r2: s.p2_r_50, hero: isHero, name: repName,
        pts: isHero ? null : buildRepBridge(s.r1_50_scaled, s.p2_r_50, s.idx_in_pool),
        color: isHero ? C.gold : REP_COLORS[(ci++) % REP_COLORS.length]
      });
    }
    if (!hasHeroRep) reps.push({ r1: r1_50, r2: p2r50, hero: true, name: '暴跌反抽', color: C.gold });

    // ------------------------------------------------------------------------
    // Layout constants (design space 760 x 440)
    // ------------------------------------------------------------------------
    var POOL = [{ id: 1 }, { id: 2 }, { dots: true }, { id: 27 }, { id: heroIdx, hero: true }, { id: 29 }, { dots: true }, { id: 500 }];
    var TRAY = [{ s: 1 }, { s: 2 }, { s: 3 }, { dots: true }, { s: 19 }, { dots: true }, { s: 184 }, { dots: true }, { s: 300 }];
    var POOL_Y = 128;
    var TRAY_Y = 318;
    var CARD_W = 46;
    var CARD_H = 58;
    function poolX(i) { return 136 + i * 70; }
    function trayX(j) { return 116 + j * 66; }
    var HERO_PI = 4;
    var FLIGHTS = [
      { pi: HERO_PI, tj: 4, t0: 0.275, t1: 0.310, hero: true },
      { pi: 1, tj: 0, t0: 0.292, t1: 0.324 },
      { pi: 7, tj: 8, t0: 0.304, t1: 0.336 },
      { pi: 3, tj: 1, t0: 0.316, t1: 0.348 },
      { pi: 0, tj: 2, t0: 0.328, t1: 0.360 },
      { pi: HERO_PI, tj: 6, t0: 0.358, t1: 0.394, hero: true }
    ];
    var flightBySlot = {};
    for (var fi = 0; fi < FLIGHTS.length; fi++) flightBySlot[FLIGHTS[fi].tj] = FLIGHTS[fi];

    // Station ②
    var BASE2 = 112;
    var BAR_X = 400;
    var BAR_W = 44;
    var CAL_X = 360;
    var TWIN_X = 560;
    var TWIN_W = 26;

    // Station ③/④ chart (shared axes so ④ is a true zoom-out of ③)
    var XD0 = 120;
    var DAY_W = 52;
    var XD5 = XD0 + 5 * DAY_W;
    var XD10 = XD0 + 10 * DAY_W;
    var TOP3 = 74;
    var BOT3 = 376;
    var H3 = BOT3 - TOP3;

    // Station ③ shuffle deck
    var DECK_Y = 122;
    function deckX(j) { return 420 + j * 34; }
    var SWAPS = [{ a: 1, b: 3, t0: 0.650 }, { a: 0, b: 5, t0: 0.666 }, { a: 3, b: 6, t0: 0.682 }];
    var SWAP_DUR = 0.015;
    var CHOSEN_SLOT = 3;
    var chosenCard = (function () {
      var order = [0, 1, 2, 3, 4, 5, 6];
      for (var k = 0; k < SWAPS.length; k++) {
        var tmp = order[SWAPS[k].a];
        order[SWAPS[k].a] = order[SWAPS[k].b];
        order[SWAPS[k].b] = tmp;
      }
      return order[CHOSEN_SLOT];
    })();

    function deckState(p) {
      var order = [0, 1, 2, 3, 4, 5, 6];
      var active = null;
      for (var k = 0; k < SWAPS.length; k++) {
        var q = sstep(SWAPS[k].t0, SWAPS[k].t0 + SWAP_DUR, p);
        if (q >= 1) {
          var tmp = order[SWAPS[k].a];
          order[SWAPS[k].a] = order[SWAPS[k].b];
          order[SWAPS[k].b] = tmp;
        } else {
          if (q > 0) active = { a: SWAPS[k].a, b: SWAPS[k].b, q: q };
          break;
        }
      }
      var pos = {};
      for (var sl = 0; sl < 7; sl++) pos[order[sl]] = { x: deckX(sl), y: DECK_Y };
      if (active) {
        var bump = 20 * Math.sin(Math.PI * active.q);
        pos[order[active.a]] = { x: lerp(deckX(active.a), deckX(active.b), active.q), y: DECK_Y - bump };
        pos[order[active.b]] = { x: lerp(deckX(active.b), deckX(active.a), active.q), y: DECK_Y + bump };
      }
      return { pos: pos, active: active };
    }

    function tween(ctx, q, from, to, fn) {
      if (global.tweenTransform) return global.tweenTransform(ctx, q, from, to, fn);
      var e = clamp(q, 0, 1);
      var r = { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), w: lerp(from.w, to.w, e), h: lerp(from.h, to.h, e) };
      fn(ctx, r, e);
      return r;
    }

    function candles(ctx, set, x, y, w, h, o) {
      if (!global.drawTVCandles) return null;
      return global.drawTVCandles(ctx, set, x, y, w, h, o);
    }

    // Subdivide each daily OHLC into 3 intraday bars (exact daily O/H/L/C preserved) so the
    // 10-day D0 -> D5 -> D10 welded TV K-lines render with strict TV pitch (bodyW / stepX = 0.74).
    function subdivideIntraday(dailyBars) {
      var out = [];
      for (var d = 0; d < dailyBars.length; d++) {
        var b = dailyBars[d];
        var isUp = b.c >= b.o;
        var m1 = lerp(b.o, b.c, 0.34) + (isUp ? -0.10 : 0.10) * Math.abs(b.c - b.o);
        var m2 = lerp(b.o, b.c, 0.70) + (isUp ? 0.08 : -0.08) * Math.abs(b.c - b.o);
        m1 = clamp(m1, b.l, b.h);
        m2 = clamp(m2, b.l, b.h);
        var pts = [b.o, m1, m2, b.c];
        var span = Math.max(1e-4, (b.h - b.l) * 0.22);
        for (var s = 0; s < 3; s++) {
          var bo = pts[s];
          var bc = pts[s + 1];
          var bh = Math.min(b.h, Math.max(bo, bc) + span * (s === 1 ? 0.85 : 0.45));
          var bl = Math.max(b.l, Math.min(bo, bc) - span * (s === 1 ? 0.85 : 0.45));
          if (s === (isUp ? 2 : 0)) bh = b.h;
          if (s === (isUp ? 0 : 2)) bl = b.l;
          out.push({ o: bo, h: bh, l: bl, c: bc });
        }
      }
      return out;
    }

    // ------------------------------------------------------------------------
    // Slider / story bus (today's σ̂ ruler)
    // ------------------------------------------------------------------------
    var bus = global.STORY_BUS;
    var initSigma = (bus && typeof bus.get === 'function' && typeof bus.get('sigma_hat') === 'number')
      ? bus.get('sigma_hat')
      : baseSig;
    var sigmaPct = clamp(initSigma * 100, 1.0, 22.0);
    var sliderEl = null;
    var valEl = null;
    var lblEl = null;

    var SUBTITLES = [
      { p0: 0.000, p1: 0.220, text: '不过，Chronos 预测的 $\\hat{\\sigma}$ 只刻画涨跌幅度，没有给出方向与联动。因此，我们把未来情景拆为波动大小乘以走势形状：Chronos 决定幅度 $\\hat{\\sigma}$，滤波历史模拟抽取双标的联合形状 $z$；$\\hat{\\sigma}$ 缩放时，所有形状同步伸缩，相乘即得未来情景。' },
      { p0: 0.220, p1: 0.640, text: '具体来说，系统将 $500$ 日双标的标准化走势与波动率冲击同日封装，有放回抽取 $S=300$ 组并乘以今日 $\\hat{\\sigma}$，完整保留尾部联动。' },
      { p0: 0.640, p1: 1.010, text: '为了支撑两期决策，系统通过随机置换 $\\pi(s)$ 打乱样本并衔接第二期冲击，生成 $300$ 条十日联合路径，动画仅抽取 $6$ 条路径示意。在此基础上，我们分别用持有成本模型与 Black–Scholes 公式对期货和认沽期权定价，生成收益矩阵。' }
    ];

    global.createStudioStage(el, {
      height: DH,
      duration: 15.5,
      subtitles: SUBTITLES,
      buildControls: function (stage, st, renderNow) {
        var bar = document.createElement('div');
        bar.className = 's26-ctrl-bar';

        lblEl = document.createElement('span');
        lblEl.textContent = '今日波动率尺 σ̂';
        lblEl.style.color = '#94a3b8';
        lblEl.style.fontWeight = '600';

        sliderEl = document.createElement('input');
        sliderEl.type = 'range';
        sliderEl.min = '1.0';
        sliderEl.max = '22.0';
        sliderEl.step = '0.05';
        sliderEl.value = sigmaPct.toFixed(2);

        valEl = document.createElement('span');
        valEl.className = 's26-ctrl-val';
        valEl.textContent = sigmaPct.toFixed(2) + '%';

        bar.appendChild(lblEl);
        bar.appendChild(sliderEl);
        bar.appendChild(valEl);
        stage.appendChild(bar);

        sliderEl.addEventListener('input', function () {
          st.paused = true;
          st.t = st.duration * 0.610; // end of station ② (stretched ruler fully visible)
          sigmaPct = parseFloat(sliderEl.value);
          valEl.textContent = sigmaPct.toFixed(2) + '%';
          if (bus && typeof bus.emit === 'function') bus.emit('sigma_hat', sigmaPct / 100);
          renderNow();
        });

        if (bus && typeof bus.on === 'function') {
          bus.on('sigma_hat', function (val) {
            if (typeof val === 'number' && !isNaN(val)) {
              var nextPct = clamp(val * 100, 1.0, 22.0);
              if (Math.abs(nextPct - sigmaPct) > 0.01) {
                sigmaPct = nextPct;
                if (sliderEl) sliderEl.value = sigmaPct.toFixed(2);
                if (valEl) valEl.textContent = sigmaPct.toFixed(2) + '%';
                renderNow();
              }
            }
          });
        }
      },
      draw: function (ctx, w, h, t, p, st) {
        var sr = (sigmaPct / 100) / baseSig;          // today's ruler relative to bundle σ̂
        var sig50Pct = baseSig50 * 100 * sr;          // 510050 ruler today (10.81% at default)
        var P5 = s0 * Math.exp(r1_50 * sr);           // 2.090
        var P10 = P5 * Math.exp(p2r50 * sr);          // 2.463

        // ---- Station ② live quantities ----
        var stretchT = sstep(0.505, 0.575, p);
        var calPct = lerp(sigExPct, sigmaPct, stretchT);
        var kMul = calPct / sigExPct;
        var K = Math.min(9.5, 278 / Math.max(Math.abs(zH) * sigmaPct, Math.abs(z50) * sig50Pct, 1));
        var u = calPct * K;
        var rNow = zH * calPct;
        var R2 = { x: 95, y: BASE2 - 5 * K, w: 160, h: 35 * K };

        // Keep bottom slider strictly synchronized with the live canvas scale during Station ②
        if (sliderEl && valEl) {
          var inStation2 = (p >= 0.430 && p < 0.640);
          var dispPct = inStation2 ? calPct : sigmaPct;
          var dispStr = dispPct.toFixed(2);
          if (sliderEl.value !== dispStr) sliderEl.value = dispStr;
          var txtStr = dispStr + '%';
          if (valEl.textContent !== txtStr) valEl.textContent = txtStr;
          if (lblEl) {
            var nextLbl = (inStation2 && stretchT < 0.01) ? '当前标尺 σ (历史基准)' : '今日波动率尺 σ̂';
            if (lblEl.textContent !== nextLbl) lblEl.textContent = nextLbl;
          }
        }

        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var sc = Math.min(w / DW, h / DH);
        ctx.save();
        ctx.translate((w - DW * sc) * 0.5, (h - DH * sc) * 0.5);
        ctx.scale(sc, sc);

        // ======================================================================
        // STATION ⓪  5-Shot Word-Synced Spotlight Choreography (p ∈ [0.00, 0.22])
        //            + Shot 2a Packing Morph into Station ① (p ∈ [0.220, 0.268])
        // ======================================================================
        function localGenBrownianCandles(n, opts) {
          var count = Math.max(1, Math.round(n || 24));
          var o = opts || {};
          var startP = (typeof o.start === 'number' && o.start > 0) ? o.start : 10.0;
          var vol = (typeof o.vol === 'number' && o.vol > 0) ? o.vol : 0.042;
          var rnd = mulberry32((o.seed || 20260401) >>> 0);
          function randn() {
            var u1 = Math.max(1e-9, rnd());
            var u2 = rnd();
            return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
          }
          var shockMap = {};
          var shockCount = 0;
          if (Array.isArray(o.shocks)) {
            for (var s = 0; s < o.shocks.length; s++) {
              var sk = o.shocks[s];
              if (sk && typeof sk.idx === 'number' && sk.idx >= 0 && sk.idx < count) {
                shockMap[sk.idx] = Math.log(Math.max(0.05, 1 + (sk.ret || 0)));
                shockCount++;
              }
            }
          }
          var rets = [];
          var sumLog = 0;
          for (var i = 0; i < count; i++) {
            var r = (shockMap[i] !== undefined) ? shockMap[i] : (randn() * vol - 0.5 * vol * vol);
            rets.push(r);
            sumLog += r;
          }
          var hasEnd = (typeof o.end === 'number' && o.end > 0);
          if (hasEnd && count > shockCount) {
            var targetLog = Math.log(o.end / startP);
            var driftAdj = (targetLog - sumLog) / (count - shockCount);
            for (i = 0; i < count; i++) {
              if (shockMap[i] === undefined) rets[i] += driftAdj;
            }
          }
          var out = [];
          var prevClose = startP;
          for (i = 0; i < count; i++) {
            var gap = randn() * vol * 0.15;
            var openP = prevClose * Math.exp(gap);
            var closeP = (i === count - 1 && hasEnd) ? o.end : prevClose * Math.exp(rets[i]);
            var hiEx = Math.abs(randn()) * vol * 0.55 + vol * 0.12;
            var loEx = Math.abs(randn()) * vol * 0.55 + vol * 0.12;
            out.push({
              o: openP,
              h: Math.max(openP, closeP) * Math.exp(hiEx),
              l: Math.min(openP, closeP) * Math.exp(-loEx),
              c: closeP
            });
            prevClose = closeP;
          }
          return out;
        }

        function buildNormalized24(opts, extraBottomWickIdx) {
          var fn = (typeof global.genBrownianCandles === 'function') ? global.genBrownianCandles : localGenBrownianCandles;
          var raw = fn(24, opts);
          if (Array.isArray(extraBottomWickIdx)) {
            for (var ei = 0; ei < extraBottomWickIdx.length; ei++) {
              var idx = extraBottomWickIdx[ei];
              if (raw[idx]) raw[idx].l *= 0.965;
            }
          }
          var minL = Infinity;
          var maxH = -Infinity;
          for (var i = 0; i < raw.length; i++) {
            if (raw[i].l < minL) minL = raw[i].l;
            if (raw[i].h > maxH) maxH = raw[i].h;
          }
          var mid = 0.5 * (minL + maxH);
          var half = Math.max(1e-6, 0.5 * (maxH - minL));
          var norm = [];
          for (i = 0; i < raw.length; i++) {
            var b = raw[i];
            norm.push({
              o: (b.o - mid) / half * 0.92,
              h: (b.h - mid) / half * 0.92,
              l: (b.l - mid) / half * 0.92,
              c: (b.c - mid) / half * 0.92
            });
          }
          return norm;
        }

        var SHAPES_4 = [
          {
            title: '组 ① · 同步暴跌',
            env: [-2.1, -2.3, 1.4],
            k880: buildNormalized24({
              start: 10.0, end: 7.4, vol: 0.045, seed: 26011,
              shocks: [
                { idx: 1, ret: 0.025 }, { idx: 3, ret: -0.020 },
                { idx: 6, ret: -0.092 }, { idx: 8, ret: -0.082 },
                { idx: 11, ret: 0.056 }, { idx: 12, ret: 0.046 }, { idx: 13, ret: 0.032 },
                { idx: 16, ret: -0.086 }, { idx: 19, ret: -0.074 }, { idx: 22, ret: -0.064 }
              ]
            }),
            k050: buildNormalized24({
              start: 10.0, end: 7.1, vol: 0.048, seed: 26012,
              shocks: [
                { idx: 1, ret: 0.020 }, { idx: 4, ret: -0.026 },
                { idx: 6, ret: -0.102 }, { idx: 8, ret: -0.088 },
                { idx: 11, ret: 0.052 }, { idx: 12, ret: 0.044 }, { idx: 14, ret: -0.028 },
                { idx: 16, ret: -0.092 }, { idx: 19, ret: -0.080 }, { idx: 22, ret: -0.070 }
              ]
            })
          },
          {
            title: '组 ② · 同步拉升',
            env: [2.0, 2.2, -1.1],
            k880: buildNormalized24({
              start: 7.6, end: 10.2, vol: 0.042, seed: 26021,
              shocks: [
                { idx: 2, ret: -0.024 }, { idx: 4, ret: 0.030 },
                { idx: 7, ret: 0.086 }, { idx: 9, ret: 0.074 },
                { idx: 11, ret: -0.034 }, { idx: 12, ret: -0.044 }, { idx: 13, ret: -0.030 }, { idx: 14, ret: -0.024 },
                { idx: 16, ret: 0.074 }, { idx: 19, ret: 0.080 }, { idx: 22, ret: 0.066 }
              ]
            }),
            k050: buildNormalized24({
              start: 7.4, end: 10.4, vol: 0.045, seed: 26022,
              shocks: [
                { idx: 2, ret: -0.020 }, { idx: 4, ret: 0.034 },
                { idx: 7, ret: 0.092 }, { idx: 9, ret: 0.080 },
                { idx: 11, ret: -0.038 }, { idx: 12, ret: -0.048 }, { idx: 13, ret: -0.032 }, { idx: 14, ret: -0.022 },
                { idx: 16, ret: 0.080 }, { idx: 19, ret: 0.086 }, { idx: 22, ret: 0.072 }
              ]
            })
          },
          {
            title: '组 ③ · 风格分化',
            env: [0.8, -2.0, 0.9],
            k880: buildNormalized24({
              start: 8.2, end: 10.4, vol: 0.040, seed: 26031,
              shocks: [
                { idx: 4, ret: 0.052 }, { idx: 7, ret: -0.042 },
                { idx: 11, ret: 0.062 }, { idx: 15, ret: -0.046 },
                { idx: 19, ret: 0.070 }, { idx: 22, ret: 0.052 }
              ]
            }),
            k050: buildNormalized24({
              start: 10.4, end: 7.9, vol: 0.042, seed: 26032,
              shocks: [
                { idx: 3, ret: -0.052 }, { idx: 6, ret: 0.038 },
                { idx: 10, ret: -0.066 }, { idx: 14, ret: 0.042 },
                { idx: 18, ret: -0.072 }, { idx: 21, ret: -0.056 }
              ]
            })
          },
          {
            title: '组 ④ · 深V反转',
            env: [1.2, 1.4, -0.8],
            k880: buildNormalized24({
              start: 9.8, end: 10.1, vol: 0.046, seed: 26041,
              shocks: [
                { idx: 3, ret: -0.068 }, { idx: 6, ret: -0.094 }, { idx: 9, ret: -0.084 }, { idx: 11, ret: -0.048 },
                { idx: 13, ret: 0.080 }, { idx: 15, ret: 0.074 }, { idx: 17, ret: -0.036 },
                { idx: 19, ret: 0.086 }, { idx: 22, ret: 0.070 }
              ]
            }, [10, 11, 12]),
            k050: buildNormalized24({
              start: 9.8, end: 10.2, vol: 0.048, seed: 26042,
              shocks: [
                { idx: 3, ret: -0.074 }, { idx: 6, ret: -0.102 }, { idx: 9, ret: -0.088 }, { idx: 11, ret: -0.052 },
                { idx: 13, ret: 0.084 }, { idx: 15, ret: 0.078 }, { idx: 17, ret: -0.038 },
                { idx: 19, ret: 0.090 }, { idx: 22, ret: 0.076 }
              ]
            }, [10, 11, 12])
          }
        ];
        var PACK_SLOTS = [1, 3, 5, 7];
        var PACK_CAPSULE_MAP = {};
        for (var pmi = 0; pmi < PACK_SLOTS.length; pmi++) {
          PACK_CAPSULE_MAP[PACK_SLOTS[pmi]] = SHAPES_4[pmi];
        }

        function scaleShape(bars, sf) {
          var out = [];
          for (var i = 0; i < bars.length; i++) {
            var b = bars[i];
            out.push({ o: b.o * sf, h: b.h * sf, l: b.l * sf, c: b.c * sf });
          }
          return out;
        }

        // Shot 1a (p: 0.000..0.060): Empty dark stage -> glowing golden σ̂ amplitude bar + ghost lacks
        if (p < 0.062) {
          var a1a = sstep(0.002, 0.016, p) * (1 - sstep(0.050, 0.060, p));
          if (a1a > 0.01) {
            ctx.save();
            ctx.globalAlpha = a1a;

            // Center-left glowing golden σ̂ amplitude bar / vertical ±σ̂ range
            var gX = 246, gY = 232, gH = 196;
            ctx.save();
            ctx.shadowColor = 'rgba(247,183,49,0.28)';
            ctx.shadowBlur = 18;
            rrectPath(ctx, gX - 110, gY - 122, 220, 244, 14);
            ctx.fillStyle = 'rgba(247,183,49,0.08)';
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = 'rgba(247,183,49,0.75)';
            ctx.stroke();
            ctx.restore();

            // Zero line + vertical ±σ̂ bar
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(148,163,184,0.45)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(gX - 74, gY);
            ctx.lineTo(gX + 74, gY);
            ctx.stroke();
            ctx.restore();

            var barAmp = gH * 0.36 * (0.88 + 0.12 * Math.sin(p * 180));
            ctx.save();
            ctx.shadowColor = 'rgba(247,183,49,0.75)';
            ctx.shadowBlur = 14;
            rrectPath(ctx, gX - 18, gY - barAmp, 36, barAmp * 2, 7);
            ctx.fillStyle = 'rgba(247,183,49,0.85)';
            ctx.fill();
            ctx.restore();

            drawTag(ctx, '+σ̂', gX, gY - barAmp - 14, { size: 12, mono: true, weight: '800', align: 'center', color: C.gold });
            drawTag(ctx, '−σ̂', gX, gY + barAmp + 14, { size: 12, mono: true, weight: '800', align: 'center', color: C.gold });
            drawTag(ctx, '波动率 σ̂ · 只给幅度大小', gX, gY - 100, { size: 12, weight: '800', align: 'center', color: C.ivory });
            drawTag(ctx, '来自 Chronos', gX, gY + 102, { size: 10.5, weight: '700', align: 'center', color: C.gold });

            // Faint dashed ghost silhouettes on the right (p: 0.028..0.060)
            var ghostA = sstep(0.028, 0.038, p) * (1 - sstep(0.052, 0.060, p));
            if (ghostA > 0.01) {
              var pulse = 0.55 + 0.45 * Math.sin((p - 0.028) * 160);
              ctx.save();
              ctx.globalAlpha *= ghostA * pulse;
              var ghosts = [
                { x: 430, y: 140, w: 128, h: 72, lbl: '涨？' },
                { x: 576, y: 140, w: 128, h: 72, lbl: '跌？' },
                { x: 430, y: 238, w: 274, h: 86, lbl: '跨资产联动？' }
              ];
              for (var giA = 0; giA < ghosts.length; giA++) {
                var gh = ghosts[giA];
                ctx.setLineDash([5, 4]);
                ctx.strokeStyle = 'rgba(148,163,184,0.42)';
                ctx.fillStyle = 'rgba(30,41,59,0.22)';
                ctx.lineWidth = 1.2;
                rrectPath(ctx, gh.x, gh.y, gh.w, gh.h, 10);
                ctx.fill();
                ctx.stroke();
                drawTag(ctx, gh.lbl, gh.x + gh.w * 0.5, gh.y + gh.h * 0.5, {
                  size: 13.5, weight: '800', align: 'center', color: C.title
                });
              }
              ctx.restore();
            }
            ctx.restore();
          }
        }

        // Shot 1b (p: 0.060..0.097) + Shot 1c (p: 0.097..0.125): Hero Equation Slam-In & Left Morph
        if (p >= 0.060 && p < 0.130) {
          // 1b.1: 未来情景 = (0.060..0.066, fades cleanly in 1c: 0.097..0.112)
          var eqA = sstep(0.060, 0.066, p) * (1 - sstep(0.097, 0.112, p));
          if (eqA > 0.01) {
            var eqS = lerp(0.75, 1.0, easeOutBack(clamp((p - 0.060) / 0.006, 0, 1)));
            ctx.save();
            ctx.globalAlpha = eqA;
            ctx.translate(142, 215);
            ctx.scale(eqS, eqS);
            drawTag(ctx, '未来情景  =', 0, 0, {
              size: 22, weight: '800', align: 'center', color: C.ivory, glow: 'rgba(248,250,252,0.35)'
            });
            ctx.restore();
          }

          // 1b.2 -> 1c: 波动大小 (0.066..0.072) -> translates left & morphs into giant σ̂ gauge (x: 22..148, y: 78..398)
          var magIn = sstep(0.066, 0.072, p);
          if (magIn > 0.01 && p < 0.125) {
            var morphL = sstep(0.097, 0.122, p);
            var popMag = easeOutBack(clamp((p - 0.066) / 0.006, 0, 1));
            var mx = lerp(232, 22, morphL);
            var my = lerp(176, 78, morphL);
            var mw = lerp(146, 126, morphL);
            var mh = lerp(78, 320, morphL);
            ctx.save();
            ctx.globalAlpha = magIn;
            if (morphL < 0.05) {
              ctx.translate(mx + mw * 0.5, my + mh * 0.5);
              ctx.scale(popMag, popMag);
              ctx.translate(-(mx + mw * 0.5), -(my + mh * 0.5));
            }
            ctx.shadowColor = 'rgba(247,183,49,0.45)';
            ctx.shadowBlur = lerp(14, 20, morphL);
            rrectPath(ctx, mx, my, mw, mh, 12);
            ctx.fillStyle = 'rgba(247,183,49,0.12)';
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.lineWidth = lerp(1.6, 2.0, morphL);
            ctx.strokeStyle = C.gold;
            ctx.stroke();

            if (morphL < 0.65) {
              ctx.save();
              ctx.globalAlpha *= 1 - sstep(0.15, 0.65, morphL);
              drawTag(ctx, '波动大小', mx + mw * 0.5, my + mh * 0.38, {
                size: 18, weight: '800', align: 'center', color: C.gold
              });
              drawTag(ctx, '来自 Chronos', mx + mw * 0.5, my + mh * 0.72, {
                size: 10.5, weight: '700', align: 'center', color: '#fde68a'
              });
              ctx.restore();
            }
            if (morphL > 0.25) {
              ctx.save();
              ctx.globalAlpha *= sstep(0.25, 0.85, morphL);
              drawTag(ctx, 'σ̂ (来自 Chronos)', mx + mw * 0.5, my + 20, { size: 11, weight: '800', align: 'center', color: C.gold });
              drawTag(ctx, '全局振幅标尺', mx + mw * 0.5, my + 37, { size: 9.5, weight: '600', align: 'center', color: C.title });
              var gTop = my + 56, gBot = my + 248, gSpan = gBot - gTop;
              rrectPath(ctx, mx + mw * 0.5 - 13, gTop, 26, gSpan, 6);
              ctx.fillStyle = 'rgba(15,23,42,0.82)';
              ctx.fill();
              var fH = (5.8 / 10.5) * (gSpan - 4);
              rrectPath(ctx, mx + mw * 0.5 - 10, gBot - 2 - fH, 20, fH, 4);
              ctx.fillStyle = 'rgba(247,183,49,0.88)';
              ctx.fill();
              drawTag(ctx, 'σ̂ = 5.8%', mx + mw * 0.5, my + 274, { size: 13.5, mono: true, weight: '800', align: 'center', color: C.gold });
              drawTag(ctx, '×0.55 倍缩放', mx + mw * 0.5, my + 296, { size: 10.5, mono: true, weight: '700', align: 'center', color: '#fde68a' });
              ctx.restore();
            }
            ctx.restore();
          }

          // 1b.3 -> 1c: Giant × operator (0.072..0.078, x: 420 -> x: 162)
          var mulIn = sstep(0.072, 0.078, p);
          if (mulIn > 0.01 && p < 0.125) {
            var morphX = sstep(0.097, 0.122, p);
            var popMul = easeOutBack(clamp((p - 0.072) / 0.006, 0, 1));
            var xx = lerp(420, 162, morphX);
            var xy = lerp(215, 222, morphX);
            ctx.save();
            ctx.globalAlpha = mulIn;
            ctx.translate(xx, xy);
            if (morphX < 0.05) ctx.scale(popMul, popMul);
            drawTag(ctx, '×', 0, 0, {
              size: lerp(28, 22, morphX), weight: '800', align: 'center', color: C.gold, glow: 'rgba(247,183,49,0.85)'
            });
            ctx.restore();
          }

          // 1b.4 -> 1c: 走势形状 (0.077..0.085, cyan card, dims to ~0.35 in 1c while left owns attention)
          var shpIn = sstep(0.077, 0.085, p);
          if (shpIn > 0.01 && p < 0.126) {
            var dimShp = 1 - 0.65 * sstep(0.097, 0.110, p);
            var popShp = easeOutBack(clamp((p - 0.077) / 0.008, 0, 1));
            var sx0 = 467, sy0 = 176, sw0 = 156, sh0 = 78;
            ctx.save();
            ctx.globalAlpha = shpIn * dimShp;
            if (p < 0.085) {
              ctx.translate(sx0 + sw0 * 0.5, sy0 + sh0 * 0.5);
              ctx.scale(popShp, popShp);
              ctx.translate(-(sx0 + sw0 * 0.5), -(sy0 + sh0 * 0.5));
            }
            ctx.shadowColor = 'rgba(56,189,248,0.38)';
            ctx.shadowBlur = 14;
            rrectPath(ctx, sx0, sy0, sw0, sh0, 12);
            ctx.fillStyle = 'rgba(56,189,248,0.12)';
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = C.sky;
            ctx.stroke();
            drawTag(ctx, '走势形状', sx0 + sw0 * 0.5, sy0 + sh0 * 0.38, {
              size: 18, weight: '800', align: 'center', color: C.sky
            });
            drawTag(ctx, '来自 FHS', sx0 + sw0 * 0.5, sy0 + sh0 * 0.72, {
              size: 10.5, weight: '700', align: 'center', color: C.ivory
            });
            ctx.restore();
          }
        }

        // Shot 1d (p: 0.125..0.158) + Shot 1e (p: 0.158..0.220) + Shot 2a Packing (p: 0.220..0.268)
        if (p >= 0.125 && p < 0.266) {
          var shrinkU = sstep(0.220, 0.242, p);
          var packPosU = sstep(0.220, 0.258, p);
          var leftFadeOut = 1 - sstep(0.220, 0.236, p);

          // Left σ̂ gauge spotlight: 0.68 in Shot 1d -> 1.00 in Shot 1e -> fades out in Shot 2a
          var leftBright = lerp(0.68, 1.0, sstep(0.158, 0.166, p)) * leftFadeOut;

          // Shot 1e amplitude cycle (hold 0.55 in Shot 1d, then 0.15 -> 1.00 -> 0.19 -> 0.90)
          var sigmaLive = 5.8;
          var scaleFactor = 0.55;
          if (p >= 0.158 && p < 0.174) {
            var q1e = sstep(0.158, 0.174, p);
            sigmaLive = lerp(5.8, 1.6, q1e);
            scaleFactor = lerp(0.55, 0.15, q1e);
          } else if (p >= 0.174 && p < 0.196) {
            var q2e = sstep(0.174, 0.196, p);
            sigmaLive = lerp(1.6, 10.5, q2e);
            scaleFactor = lerp(0.15, 1.00, q2e);
          } else if (p >= 0.196 && p < 0.209) {
            var q3e = sstep(0.196, 0.209, p);
            sigmaLive = lerp(10.5, 2.0, q3e);
            scaleFactor = lerp(1.00, 0.19, q3e);
          } else if (p >= 0.209) {
            var q4e = sstep(0.209, 0.220, p);
            sigmaLive = lerp(2.0, 9.4, q4e);
            scaleFactor = lerp(0.19, 0.90, q4e);
          }

          if (leftBright > 0.01) {
            ctx.save();
            ctx.globalAlpha = leftBright;

            // Left Global σ̂ Multiplier Gauge (x: 22..148, y: 78..398)
            ctx.save();
            ctx.shadowColor = 'rgba(247,183,49,0.28)';
            ctx.shadowBlur = p >= 0.158 ? 18 : 10;
            rrectPath(ctx, 22, 78, 126, 320, 12);
            ctx.fillStyle = 'rgba(247,183,49,0.10)';
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = 'rgba(247,183,49,0.80)';
            ctx.stroke();

            drawTag(ctx, 'σ̂ (来自 Chronos)', 85, 98, { size: 11, weight: '800', align: 'center', color: C.gold });
            drawTag(ctx, '全局振幅标尺', 85, 115, { size: 9.5, weight: '600', align: 'center', color: C.title });

            var mX = 85, mTop = 134, mBot = 326, mH = mBot - mTop;
            rrectPath(ctx, mX - 13, mTop, 26, mH, 6);
            ctx.fillStyle = 'rgba(15,23,42,0.82)';
            ctx.fill();
            ctx.lineWidth = 1;
            ctx.strokeStyle = 'rgba(148,163,184,0.25)';
            ctx.stroke();

            var gTicks = [2, 5, 10];
            for (var gt = 0; gt < gTicks.length; gt++) {
              var gyT = mBot - (gTicks[gt] / 10.5) * mH;
              ctx.strokeStyle = 'rgba(148,163,184,0.35)';
              ctx.beginPath();
              ctx.moveTo(mX + 14, gyT);
              ctx.lineTo(mX + 20, gyT);
              ctx.stroke();
              drawTag(ctx, gTicks[gt] + '%', mX + 23, gyT, { size: 8.5, mono: true, align: 'left', color: C.muted });
            }

            var fillH = clamp(sigmaLive / 10.5, 0.04, 1) * (mH - 4);
            ctx.save();
            ctx.shadowColor = 'rgba(247,183,49,0.80)';
            ctx.shadowBlur = 14;
            rrectPath(ctx, mX - 10, mBot - 2 - fillH, 20, fillH, 4);
            ctx.fillStyle = 'rgba(247,183,49,0.90)';
            ctx.fill();
            ctx.restore();

            drawTag(ctx, 'σ̂ = ' + sigmaLive.toFixed(1) + '%', 85, 352, {
              size: 13.5, mono: true, weight: '800', align: 'center', color: C.gold
            });
            drawTag(ctx, '×' + scaleFactor.toFixed(2) + ' 倍缩放', 85, 374, {
              size: 10.5, mono: true, weight: '700', align: 'center', color: '#fde68a'
            });
            ctx.restore();

            // Glowing × operator & energy distribution arrows in Shot 1e
            var energyA = sstep(0.158, 0.168, p);
            ctx.save();
            ctx.strokeStyle = 'rgba(247,183,49,' + (0.45 + 0.45 * energyA).toFixed(3) + ')';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(148, 238);
            ctx.lineTo(164, 238);
            ctx.moveTo(164, 155);
            ctx.lineTo(164, 321);
            ctx.moveTo(164, 155);
            ctx.lineTo(175, 155);
            ctx.moveTo(164, 321);
            ctx.lineTo(175, 321);
            ctx.stroke();
            ctx.fillStyle = C.gold;
            ctx.beginPath();
            ctx.moveTo(178, 155); ctx.lineTo(172, 151); ctx.lineTo(172, 159); ctx.closePath();
            ctx.moveTo(178, 321); ctx.lineTo(172, 317); ctx.lineTo(172, 325); ctx.closePath();
            ctx.fill();
            drawTag(ctx, '×', 162, 222, {
              size: 22, weight: '800', align: 'center', color: C.ivory, glow: 'rgba(247,183,49,0.9)'
            });
            ctx.restore();
            ctx.restore();
          }

          // Right 2x2 Grid of 4 Paired K-Line Cards (x: 178..740, y: 78..398, cardW=274, cardH=154)
          var cardW = 274, cardH = 154, gapX = 14, gapY = 12;
          var stretchArrowA = sstep(0.174, 0.184, p) * (1 - sstep(0.194, 0.200, p));
          for (var gi0 = 0; gi0 < 4; gi0++) {
            var col = gi0 % 2;
            var row = Math.floor(gi0 / 2);
            var targetX = 178 + col * (cardW + gapX);
            var targetY = 78 + row * (cardH + gapY);
            var grp = SHAPES_4[gi0];

            // Staggered split from right-side 走势形状 card center (all 4 land by p=0.146)
            var stg0 = 0.125 + gi0 * 0.003;
            var splitT = sstep(stg0, stg0 + 0.012, p);
            if (splitT <= 0.01) continue;

            var srcX = lerp(467, targetX, splitT);
            var srcY = lerp(176, targetY, splitT);
            var srcW = lerp(156, cardW, splitT);
            var srcH = lerp(78, cardH, splitT);

            var dstSlot = PACK_SLOTS[gi0];
            var dstX = poolX(dstSlot) - CARD_W * 0.5;
            var dstY = POOL_Y - CARD_H * 0.5;
            var rx = lerp(srcX, dstX, packPosU);
            var ry = lerp(srcY, dstY, packPosU);
            var rw = lerp(srcW, CARD_W, shrinkU);
            var rh = lerp(srcH, CARD_H, shrinkU);

            var cardA = splitT * (1 - sstep(0.224, 0.236, p));
            if (cardA > 0.01) {
              ctx.save();
              ctx.globalAlpha *= cardA;
              ctx.translate(rx, ry);
              ctx.scale(rw / cardW, rh / cardH);

              rrectPath(ctx, 0, 0, cardW, cardH, 10);
              ctx.fillStyle = 'rgba(15,23,42,0.84)';
              ctx.fill();
              ctx.lineWidth = 1.25;
              ctx.strokeStyle = p >= 0.158 ? 'rgba(56,189,248,0.58)' : 'rgba(56,189,248,0.45)';
              ctx.stroke();

              drawTag(ctx, grp.title, 12, 15, { size: 11, weight: '800', align: 'left', color: C.ivory });
              drawTag(ctx, '形状 z', cardW - 12, 15, { size: 9.5, weight: '700', align: 'right', color: C.sky });

              var kx = 76, kw = 186;
              var strips = [
                { lbl: '510880', sub: '红利', col: C.gold, y: 28, bars: grp.k880 },
                { lbl: '510050', sub: '上证50', col: C.sky, y: 89, bars: grp.k050 }
              ];
              for (var si0 = 0; si0 < 2; si0++) {
                var sp = strips[si0];
                var sH = 54;
                var zeroY = sp.y + sH * 0.5;

                drawTag(ctx, sp.lbl, 12, zeroY - 7, { size: 9.5, mono: true, weight: '700', align: 'left', color: sp.col });
                drawTag(ctx, sp.sub, 12, zeroY + 7, { size: 9, weight: '600', align: 'left', color: C.title });

                ctx.save();
                ctx.setLineDash([3, 3]);
                ctx.strokeStyle = 'rgba(148,163,184,0.35)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(kx, zeroY);
                ctx.lineTo(kx + kw, zeroY);
                ctx.stroke();
                ctx.restore();

                // 24 realistic Brownian-bridge TradingView candles centered in [-0.92, +0.92]
                var bars24 = scaleShape(sp.bars, scaleFactor);
                candles(ctx, bars24, kx, sp.y + 2, kw, sH - 4, {
                  minPrice: -1.04, maxPrice: 1.04, gridLines: 0, compactWhenSparse: false
                });

                if (stretchArrowA > 0.01) {
                  drawTag(ctx, '↕', kx + kw + 4, zeroY, {
                    size: 11, weight: '800', align: 'left', color: C.gold, alpha: stretchArrowA
                  });
                }
              }
              ctx.restore();
            }

            // Cross-fade into twin-compartment mini-K-line glass capsule as card lands in pool
            var envA = sstep(0.224, 0.236, p) * (1 - sstep(0.254, 0.265, p));
            if (envA > 0.01) {
              drawEnvelope(ctx, rx + rw * 0.5, ry + rh * 0.5, rw, rh, grp.env, {
                hero: false, glow: 0.45 * (1 - packPosU), alpha: envA, k880: grp.k880, k050: grp.k050
              });
            }
          }
        }

        // ======================================================================
        // STATION ①  500 → 300 with-replacement paired bootstrap
        // ======================================================================
        var a1 = sstep(0.240, 0.265, p) * (1 - sstep(0.410, 0.435, p));
        if (a1 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a1;

          drawTag(ctx, '500 历史池', poolX(0) - CARD_W * 0.5, 80, { size: 12.5, weight: '700', color: C.title });
          drawTag(ctx, '双标的 K 线 + ΔlnIV 同日封装', poolX(7) + CARD_W * 0.5, 80, {
            size: 10.5, weight: '700', align: 'right', color: C.sky
          });
          drawBracket(ctx, poolX(0) - CARD_W * 0.5, poolX(7) + CARD_W * 0.5, 94, 6, false, 'rgba(148,163,184,0.45)');
          var legend = ['510880 z', '510050 z', 'ΔlnIV'];
          var legendCols = [C.gold, C.sky, C.put];
          for (var li = 0; li < 3; li++) {
            drawTag(ctx, legend[li], poolX(0) - CARD_W * 0.5 - 8, POOL_Y + (li - 1) * 14, {
              size: 9.5, mono: true, align: 'right', color: legendCols[li]
            });
          }

          // Pool cards — the original #28 never leaves the pool
          var grabGlow = Math.max(
            Math.sin(Math.PI * clamp((p - 0.264) / 0.045, 0, 1)),
            Math.sin(Math.PI * clamp((p - 0.348) / 0.045, 0, 1))
          );
          for (var pi = 0; pi < POOL.length; pi++) {
            var it = POOL[pi];
            var px = poolX(pi);
            if (it.dots) {
              drawTag(ctx, '⋯', px, POOL_Y, { size: 16, color: C.muted, align: 'center' });
              continue;
            }
            var packGrp = PACK_CAPSULE_MAP[pi];
            drawEnvelope(ctx, px, POOL_Y, CARD_W, CARD_H, it.hero ? heroVals : (packGrp ? packGrp.env : peerVals(it.id)), {
              hero: !!it.hero, glow: it.hero ? grabGlow : 0,
              k880: packGrp ? packGrp.k880 : null,
              k050: packGrp ? packGrp.k050 : null
            });
            drawTag(ctx, '#' + it.id, px, POOL_Y + 40, {
              size: it.hero ? 11 : 9.5, mono: true, align: 'center', weight: it.hero ? '700' : '500',
              color: it.hero ? C.gold : C.muted
            });
            if (it.hero) {
              drawTag(ctx, '因子 2（方向·厚尾·联动 z）', px, POOL_Y + 58, {
                size: 10, weight: '700', align: 'center', color: C.sky
              });
            }
          }

          // 放回 pulse on the original each time a clone leaves
          for (var fp = 0; fp < FLIGHTS.length; fp++) {
            var fl = FLIGHTS[fp];
            if (!fl.hero) continue;
            var q = (p - fl.t0) / 0.045;
            if (q > 0 && q < 1) {
              ctx.save();
              ctx.strokeStyle = 'rgba(247,183,49,' + (0.85 * (1 - q)).toFixed(3) + ')';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(poolX(HERO_PI), POOL_Y, 30 + 20 * q, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
              drawTag(ctx, '↺ 放回', poolX(HERO_PI) + 28, POOL_Y - 48, {
                size: 11.5, weight: '700', color: C.gold, alpha: Math.sin(Math.PI * q)
              });
            }
          }

          // Tray
          drawTag(ctx, '300 样本集', trayX(0) - CARD_W * 0.5 - 12, TRAY_Y, {
            size: 12.5, weight: '700', align: 'right', color: C.title
          });
          for (var tj = 0; tj < TRAY.length; tj++) {
            var slot = TRAY[tj];
            var tx = trayX(tj);
            if (slot.dots) {
              drawTag(ctx, '⋯', tx, TRAY_Y, { size: 16, color: C.muted, align: 'center' });
              continue;
            }
            var f = flightBySlot[tj];
            ctx.save();
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = (f && f.hero) ? 'rgba(247,183,49,0.40)' : 'rgba(148,163,184,0.24)';
            ctx.lineWidth = 1;
            ctx.strokeRect(tx - CARD_W * 0.5, TRAY_Y - CARD_H * 0.5, CARD_W, CARD_H);
            ctx.restore();
            if (!f || p < f.t1) continue;
            if (tj === 4 && p >= 0.410) continue; // the first #28 copy lifts off toward station ②
            var srcId = POOL[f.pi].id;
            var srcPack = PACK_CAPSULE_MAP[f.pi];
            drawEnvelope(ctx, tx, TRAY_Y, CARD_W, CARD_H, f.hero ? heroVals : (srcPack ? srcPack.env : peerVals(srcId)), {
              hero: !!f.hero, glow: f.hero ? 0.6 : 0,
              k880: srcPack ? srcPack.k880 : null,
              k050: srcPack ? srcPack.k050 : null
            });
            drawTag(ctx, '#' + srcId, tx, TRAY_Y + 40, {
              size: f.hero ? 11 : 9.5, mono: true, align: 'center', weight: f.hero ? '700' : '500',
              color: f.hero ? C.gold : C.muted
            });
          }

          // Clones in flight
          for (var fk = 0; fk < FLIGHTS.length; fk++) {
            var fg = FLIGHTS[fk];
            var ft = sstep(fg.t0, fg.t1, p);
            if (ft <= 0 || ft >= 1) continue;
            var sx = poolX(fg.pi);
            var sy = POOL_Y + CARD_H * 0.5 + 34;
            var dx = trayX(fg.tj);
            var dy = TRAY_Y - CARD_H * 0.5 - 6;
            var inward = fg.hero ? (fg.tj > 4 ? 40 : -40) : (fg.tj <= 2 ? 38 : (fg.tj >= 6 ? -38 : 0));
            var cx = (sx + dx) * 0.5 + inward;
            var cy = (sy + dy) * 0.5;
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = fg.hero ? 'rgba(247,183,49,0.70)' : 'rgba(56,189,248,0.30)';
            ctx.lineWidth = fg.hero ? 1.8 : 1.1;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(cx, cy, dx, dy);
            ctx.stroke();
            ctx.restore();
            var uu = 1 - ft;
            var fx = uu * uu * sx + 2 * uu * ft * cx + ft * ft * dx;
            var fy = uu * uu * sy + 2 * uu * ft * cy + ft * ft * dy;
            var fgPack = PACK_CAPSULE_MAP[fg.pi];
            var fAlpha = (fg.hero ? 1 : 0.75) * sstep(0.0, 0.16, ft);
            drawEnvelope(ctx, fx, fy, CARD_W * 0.84, CARD_H * 0.84, fg.hero ? heroVals : (fgPack ? fgPack.env : peerVals(POOL[fg.pi].id)), {
              hero: !!fg.hero, glow: fg.hero ? 1 : 0, alpha: fAlpha,
              k880: fgPack ? fgPack.k880 : null,
              k050: fgPack ? fgPack.k050 : null
            });
          }

          // Crane (two separate grabs of the same #28)
          var craneDown = 0;
          if (p >= 0.250 && p < 0.312) craneDown = sstep(0.250, 0.270, p) - sstep(0.285, 0.310, p);
          else if (p >= 0.342 && p < 0.402) craneDown = sstep(0.342, 0.356, p) - sstep(0.372, 0.398, p);
          if (craneDown > 0.01) {
            var kx = poolX(HERO_PI);
            var yTip = lerp(58, POOL_Y - CARD_H * 0.5 - 3, craneDown);
            ctx.save();
            ctx.strokeStyle = C.gold;
            ctx.shadowColor = 'rgba(247,183,49,0.9)';
            ctx.shadowBlur = 10;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(kx, 56);
            ctx.lineTo(kx, yTip);
            ctx.moveTo(kx - 9, yTip + 6);
            ctx.lineTo(kx - 4, yTip);
            ctx.lineTo(kx + 4, yTip);
            ctx.lineTo(kx + 9, yTip + 6);
            ctx.stroke();
            ctx.restore();
          }

          // Counter under the tray
          var nDrawn = Math.round(300 * sstep(0.275, 0.405, p));
          drawBracket(ctx, trayX(0) - CARD_W * 0.5, trayX(8) + CARD_W * 0.5, TRAY_Y + 54, 6, true, 'rgba(247,183,49,0.55)');
          drawTag(ctx, '已抽 ' + nDrawn + ' / 300', (trayX(0) + trayX(8)) * 0.5, TRAY_Y + 70, {
            size: 12, mono: true, weight: '700', align: 'center', color: C.gold
          });
          ctx.restore();
        }

        // Hand-off ① → ②: the first #28 copy lifts out of the tray and opens into its 5-day K-line
        var lift = sstep(0.410, 0.450, p);
        if (lift > 0 && lift < 1) {
          tween(ctx, lift, { x: trayX(4) - CARD_W * 0.5, y: TRAY_Y - CARD_H * 0.5, w: CARD_W, h: CARD_H }, R2, function (c2d, r) {
            var open = sstep(0.35, 0.85, lift);
            drawEnvelope(c2d, r.x + r.w * 0.5, r.y + r.h * 0.5, Math.min(r.w, CARD_W * 1.6), Math.min(r.h, CARD_H * 1.6), heroVals, {
              hero: true, glow: 1, alpha: 1 - open
            });
            candles(c2d, heroLog, r.x, r.y, r.w, r.h, {
              minPrice: -30, maxPrice: 5, gridLines: 0, compactWhenSparse: false, alpha: open
            });
          });
        }

        // ======================================================================
        // STATION ②  multiply by today's ruler: r = z · σ̂_t
        // ======================================================================
        var a2 = sstep(0.430, 0.450, p) * (1 - sstep(0.625, 0.645, p));
        if (a2 > 0.01) {
          var imp = (p >= 0.575 && p < 0.596) ? (1 - (p - 0.575) / 0.021) : 0;
          var shake = (imp > 0 && global.applyImpactShake) ? global.applyImpactShake(ctx, imp * 0.8, t, { maxAmp: 4 }) : null;
          ctx.save();
          ctx.globalAlpha = a2;

          // Compact top formula pill
          ctx.save();
          rrectPath(ctx, 145, 48, 470, 22, 11);
          ctx.fillStyle = 'rgba(15,23,42,0.88)';
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = 'rgba(247,183,49,0.45)';
          ctx.stroke();
          drawTag(ctx, '因子 1 (Chronos 大小 σ̂) × 因子 2 (FHS 形状 z) = 情景收益 r', 380, 59, {
            size: 10.5, weight: '700', align: 'center', color: C.ivory
          });
          ctx.restore();

          // Full vertical % gridlines (0% .. -30%) so lower canvas area is structured & balanced before inflation
          var gridPcts = [0, -5, -10, -15, -20, -25, -30];
          for (var gpi = 0; gpi < gridPcts.length; gpi++) {
            var gp = gridPcts[gpi];
            var gy2 = BASE2 + Math.abs(gp) * K;
            if (gy2 > DH - 22) continue;
            ctx.strokeStyle = gp === 0 ? 'rgba(248,250,252,0.38)' : 'rgba(148,163,184,0.10)';
            ctx.lineWidth = gp === 0 ? 1.4 : 1;
            ctx.beginPath();
            ctx.moveTo(90, gy2);
            ctx.lineTo(660, gy2);
            ctx.stroke();
            drawTag(ctx, gp === 0 ? '0%' : ('−' + Math.abs(gp) + '%'), 84, gy2, {
              size: 10, mono: true, align: 'right', color: gp === 0 ? C.title : C.muted
            });
          }

          // Pre-inflation target expansion blueprint (balances lower canvas at Beat 2, fades as live stretch fills it)
          var preGhostA = sstep(0.440, 0.465, p) * (1 - sstep(0.505, 0.550, p));
          if (preGhostA > 0.01) {
            var targetDrop880 = Math.abs(zH * sigmaPct) * K;
            var targetDrop50 = Math.abs(z50 * sig50Pct) * K;
            ctx.save();
            ctx.globalAlpha *= preGhostA;

            // Dashed golden target outline for 510880 inflated drop (-24.99%)
            ctx.setLineDash([5, 4]);
            ctx.strokeStyle = 'rgba(247,183,49,0.42)';
            ctx.fillStyle = 'rgba(247,183,49,0.04)';
            ctx.lineWidth = 1.3;
            ctx.fillRect(BAR_X - BAR_W * 0.5, BASE2, BAR_W, targetDrop880);
            ctx.strokeRect(BAR_X - BAR_W * 0.5, BASE2, BAR_W, targetDrop880);

            // Dashed golden expansion arrow from historical -4.99% down to target -24.99%
            var arrY0 = BASE2 + Math.abs(zH * sigExPct) * K + 30;
            var arrY1 = BASE2 + targetDrop880 - 10;
            if (arrY1 > arrY0 + 24) {
              ctx.setLineDash([4, 3]);
              ctx.strokeStyle = 'rgba(247,183,49,0.58)';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(BAR_X, arrY0);
              ctx.lineTo(BAR_X, arrY1);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.fillStyle = C.gold;
              ctx.beginPath();
              ctx.moveTo(BAR_X, arrY1 + 5);
              ctx.lineTo(BAR_X - 4.5, arrY1 - 3);
              ctx.lineTo(BAR_X + 4.5, arrY1 - 3);
              ctx.closePath();
              ctx.fill();
            }

            // Formula preview annotation in lower center-left
            var targetY880 = BASE2 + targetDrop880;
            drawTag(ctx, '待放缩目标 · Chronos-2 σ̂ = ' + sigmaPct.toFixed(2) + '%', BAR_X - 18, targetY880 + 18, {
              size: 11, weight: '700', align: 'center', color: 'rgba(247,183,49,0.86)'
            });
            drawTag(ctx, 'r = z₈₈₀ · σ̂ = −' + Math.abs(zH).toFixed(2) + ' × ' + sigmaPct.toFixed(2) + '% → ' + fmtPct(zH * sigmaPct), BAR_X - 18, targetY880 + 36, {
              size: 10.5, mono: true, weight: '600', align: 'center', color: C.title
            });

            // Subtle paired 510050 standby lane on right
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(56,189,248,0.34)';
            ctx.fillStyle = 'rgba(56,189,248,0.035)';
            ctx.lineWidth = 1.2;
            ctx.fillRect(TWIN_X - TWIN_W * 0.5, BASE2, TWIN_W, targetDrop50);
            ctx.strokeRect(TWIN_X - TWIN_W * 0.5, BASE2, TWIN_W, targetDrop50);
            ctx.setLineDash([]);
            drawTag(ctx, '510050', TWIN_X, BASE2 - 12, { size: 10.5, mono: true, weight: '700', align: 'center', color: 'rgba(56,189,248,0.72)' });
            drawTag(ctx, '配对映射', TWIN_X + TWIN_W * 0.5 + 10, BASE2 + targetDrop50 * 0.42, {
              size: 10.5, weight: '600', align: 'left', color: 'rgba(56,189,248,0.75)'
            });
            drawTag(ctx, 'z₅₀ = −' + Math.abs(z50).toFixed(2) + 'σ', TWIN_X + TWIN_W * 0.5 + 10, BASE2 + targetDrop50 * 0.42 + 16, {
              size: 10.5, mono: true, weight: '600', align: 'left', color: C.title
            });
            drawTag(ctx, '→ ' + fmtPct(z50 * sig50Pct), TWIN_X, BASE2 + targetDrop50 + 16, {
              size: 11, mono: true, weight: '700', align: 'center', color: 'rgba(56,189,248,0.72)'
            });
            ctx.restore();
          }

          // #28 K-line (the drop being measured)
          var kSet = [];
          for (var hk = 0; hk < heroLog.length; hk++) {
            var hc = heroLog[hk];
            kSet.push({ o: hc.o * kMul, h: hc.h * kMul, l: hc.l * kMul, c: hc.c * kMul });
          }
          if (p >= 0.450 && p < 0.618) {
            candles(ctx, subdivideIntraday(kSet), R2.x, R2.y, R2.w, R2.h, { minPrice: -30, maxPrice: 5, gridLines: 0, compactWhenSparse: false });
          }
          drawTag(ctx, '#' + heroIdx, R2.x, 76, { size: 13, mono: true, weight: '700', color: C.gold });
          drawTag(ctx, '510880', BAR_X, BASE2 - 12, { size: 10.5, mono: true, weight: '700', align: 'center', color: C.gold });

          // The drop itself: one dashed column whose height is always the real return
          var o2 = sstep(0.438, 0.455, p);
          var dropPx = Math.abs(rNow) * K;
          ctx.save();
          ctx.globalAlpha *= o2;
          ctx.fillStyle = 'rgba(239,83,80,0.08)';
          ctx.fillRect(BAR_X - BAR_W * 0.5, BASE2, BAR_W, dropPx);
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = 'rgba(239,83,80,0.85)';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(BAR_X - BAR_W * 0.5, BASE2, BAR_W, dropPx);
          // same-height link from the K-line's last close to the column bottom
          ctx.strokeStyle = 'rgba(239,83,80,0.45)';
          ctx.setLineDash([2, 4]);
          ctx.beginPath();
          ctx.moveTo(R2.x + R2.w, BASE2 + dropPx);
          ctx.lineTo(BAR_X - BAR_W * 0.5 - 4, BASE2 + dropPx);
          ctx.stroke();
          ctx.restore();
          drawTag(ctx, fmtPct(rNow), BAR_X, BASE2 + dropPx + 15, {
            size: 14, mono: true, weight: '700', align: 'center', color: C.ivory, alpha: o2
          });

          // σ blocks stacked into the drop: 1σ, 2σ, 0.39σ
          var zAbs = Math.abs(zH);
          var nFull = Math.floor(zAbs);
          var frac = zAbs - nFull;
          var nBlocks = nFull + (frac > 0.01 ? 1 : 0);
          for (var bj = 0; bj < nBlocks; bj++) {
            var t0b = 0.455 + bj * 0.016;
            var bt = sstep(t0b, t0b + 0.014, p);
            if (bt <= 0) continue;
            var partial = (bj === nFull);
            var bh = (partial ? frac : 1) * u;
            var bx = lerp(CAL_X - 10, BAR_X, 1 - Math.pow(1 - bt, 3));
            var by = BASE2 + bj * u;
            ctx.save();
            ctx.globalAlpha *= bt;
            ctx.fillStyle = C.goldFill;
            ctx.fillRect(bx - BAR_W * 0.5 + 2, by + 1, BAR_W - 4, Math.max(1, bh - 2));
            ctx.strokeStyle = '#fde68a';
            ctx.lineWidth = 1;
            ctx.strokeRect(bx - BAR_W * 0.5 + 2, by + 1, BAR_W - 4, Math.max(1, bh - 2));
            ctx.restore();
            var lab = partial ? (frac.toFixed(2) + 'σ') : ((bj + 1) + 'σ');
            if (bh >= 14) {
              drawTag(ctx, lab, bx, by + bh * 0.5, {
                size: clamp(bh * 0.30, 9.5, 14), mono: true, weight: '800', align: 'center', color: '#1f1300', alpha: bt
              });
            } else {
              drawTag(ctx, lab, bx + BAR_W * 0.5 + 6, by + bh * 0.5, {
                size: 9.5, mono: true, weight: '700', align: 'left', color: C.gold, alpha: bt
              });
            }
          }

          // z badge: anchored strictly to 510880 (bright & legible right after blocks stack)
          var zt = sstep(0.465, 0.485, p);
          drawTag(ctx, 'z₈₈₀ = ' + (zH < 0 ? '−' : '') + zAbs.toFixed(2) + 'σ', BAR_X + BAR_W * 0.5 + 12, BASE2 + zAbs * u * 0.5 - (frac * u < 14 ? 8 : 0), {
            size: 13.5, mono: true, weight: '800', color: C.gold, alpha: zt, glow: 'rgba(247,183,49,0.6)'
          });

          // The ruler: caliper spanning exactly one σ block
          var calA = sstep(0.442, 0.458, p);
          if (global.drawPhysicalRuler && calA > 0.01) {
            global.drawPhysicalRuler(ctx, CAL_X, BASE2, BASE2 + u, 4, {
              side: 'left',
              color: stretchT > 0.001 ? C.gold : '#7dd3fc',
              locked: p >= 0.575,
              alpha: calA,
              label: '1σ = ' + calPct.toFixed(2) + '%',
              labelSize: 12
            });
          }
          drawTag(ctx, stretchT > 0.001 ? 'Chronos-2 今日尺' : '历史尺', CAL_X - 8, BASE2 - 12, {
            size: 10.5, weight: '700', align: 'right', alpha: calA,
            color: stretchT > 0.001 ? C.gold : '#7dd3fc'
          });
          if (stretchT > 0.05) {
            drawTag(ctx, '×' + kMul.toFixed(1), CAL_X - (p >= 0.575 ? 32 : 16), BASE2 + u * 0.5 + 17, {
              size: 12, mono: true, weight: '800', align: 'right', color: C.gold, alpha: sstep(0.05, 0.3, stretchT)
            });
          }

          // Lock flash at the bottom of the inflated drop
          if (global.drawImpactFlash && p >= 0.575 && p <= 0.620) {
            global.drawImpactFlash(ctx, BAR_X, BASE2 + dropPx, 42, (p - 0.575) / 0.045, { color: C.gold });
          }

          // Paired 510050 bar (same day, same ruler logic)
          var tw = sstep(0.582, 0.608, p);
          if (tw > 0.001) {
            var twinPct = z50 * sig50Pct;
            var twinPx = Math.abs(twinPct) * K * tw;
            ctx.save();
            ctx.globalAlpha *= tw;
            ctx.fillStyle = 'rgba(56,189,248,0.70)';
            ctx.fillRect(TWIN_X - TWIN_W * 0.5, BASE2, TWIN_W, twinPx);
            ctx.strokeStyle = 'rgba(11,15,25,0.85)';
            ctx.lineWidth = 1.2;
            for (var tk = 1; tk * sig50Pct * K < twinPx; tk++) {
              ctx.beginPath();
              ctx.moveTo(TWIN_X - TWIN_W * 0.5, BASE2 + tk * sig50Pct * K);
              ctx.lineTo(TWIN_X + TWIN_W * 0.5, BASE2 + tk * sig50Pct * K);
              ctx.stroke();
            }
            ctx.restore();
            drawTag(ctx, '510050', TWIN_X, BASE2 - 12, { size: 10.5, mono: true, weight: '700', align: 'center', color: C.sky, alpha: tw });
            drawTag(ctx, fmtPct(twinPct), TWIN_X, BASE2 + twinPx + 15, {
              size: 13, mono: true, weight: '700', align: 'center', color: C.sky, alpha: sstep(0.6, 1, tw)
            });
            drawTag(ctx, s0.toFixed(3) + ' → ' + P5.toFixed(3), TWIN_X, BASE2 + twinPx + 32, {
              size: 10.5, mono: true, align: 'center', color: C.title, alpha: sstep(0.6, 1, tw)
            });
            drawTag(ctx, 'z₅₀ = ' + (z50 < 0 ? '−' : '') + Math.abs(z50).toFixed(2) + 'σ', TWIN_X + TWIN_W * 0.5 + 10, BASE2 + twinPx * 0.5 - 8, {
              size: 12, mono: true, weight: '700', align: 'left', color: C.sky, alpha: sstep(0.6, 1, tw)
            });
            drawTag(ctx, '× σ̂₅₀ ' + sig50Pct.toFixed(2) + '%', TWIN_X + TWIN_W * 0.5 + 10, BASE2 + twinPx * 0.5 + 10, {
              size: 10.5, mono: true, weight: '600', align: 'left', color: C.title, alpha: sstep(0.6, 1, tw)
            });
          }

          ctx.restore();
          if (shake) shake.restore(ctx);
        }

        // ======================================================================
        // STATION ③ / ④  shared 510050 price chart (④ = zoom-out of ③)
        // ======================================================================
        var a3 = sstep(0.635, 0.658, p);
        var hand = sstep(0.625, 0.658, p);

        // current price range: ③ tight around #28's path, ④ wide enough for the fan
        var c1 = [];
        var c2 = [];
        var lo3 = s0;
        var hi3 = s0;
        for (var ck = 0; ck < 5; ck++) {
          var A = L1[ck];
          var B = L2[ck];
          var k1 = { o: s0 * Math.exp(A.o * sr), h: s0 * Math.exp(A.h * sr), l: s0 * Math.exp(A.l * sr), c: s0 * Math.exp(A.c * sr) };
          var k2 = { o: P5 * Math.exp(B.o * sr), h: P5 * Math.exp(B.h * sr), l: P5 * Math.exp(B.l * sr), c: P5 * Math.exp(B.c * sr) };
          c1.push(k1);
          c2.push(k2);
          lo3 = Math.min(lo3, k1.l, k2.l);
          hi3 = Math.max(hi3, k1.h, k2.h);
        }
        var pad3 = (hi3 - lo3) * 0.07 + 0.01;
        lo3 -= pad3;
        hi3 += pad3;
        var lo4 = Math.min(lo3, s0 * Math.exp(-0.70 * sr));
        var hi4 = Math.max(hi3, s0 * Math.exp(0.38 * sr));
        var z4 = sstep(0.800, 0.860, p);
        var loP = lerp(lo3, lo4, z4);
        var hiP = lerp(hi3, hi4, z4);
        function yOf(v) {
          return TOP3 + (hiP - v) / Math.max(1e-9, hiP - loP) * H3;
        }
        function yOfC(v) {
          return clamp(yOf(v), TOP3 - 4, BOT3 + 4);
        }
        var y0 = yOf(s0);

        // Hand-off ② → ③: #28's inflated K-line slides into the left half of the 10-day timeline
        if (hand > 0 && hand < 1) {
          var pxPerPct = (yOf(P5) - y0) / Math.max(1e-6, Math.abs(zH * sigmaPct));
          var T3 = { x: XD0, y: y0 - 5 * pxPerPct, w: 5 * DAY_W, h: 35 * pxPerPct };
          var handSet = [];
          for (var hs = 0; hs < heroLog.length; hs++) {
            var hh = heroLog[hs];
            var km = sigmaPct / sigExPct;
            handSet.push({ o: hh.o * km, h: hh.h * km, l: hh.l * km, c: hh.c * km });
          }
          tween(ctx, hand, R2, T3, function (c2d, r) {
            candles(c2d, subdivideIntraday(handSet), r.x, r.y, r.w, r.h, {
              minPrice: -30, maxPrice: 5, gridLines: 0, compactWhenSparse: false, alpha: 1 - sstep(0.8, 1, hand)
            });
          });
        }

        if (a3 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a3;

          // D0 / D5 / D10 guides
          var guides = [XD0, XD5, XD10];
          var gLab = ['D0', 'D5', 'D10'];
          for (var gi = 0; gi < 3; gi++) {
            ctx.save();
            ctx.strokeStyle = gi === 1 ? 'rgba(192,132,252,0.45)' : 'rgba(148,163,184,0.22)';
            ctx.lineWidth = gi === 1 ? 1.6 : 1.1;
            if (gi === 1) ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.moveTo(guides[gi], TOP3);
            ctx.lineTo(guides[gi], BOT3);
            ctx.stroke();
            ctx.restore();
            drawTag(ctx, gLab[gi], guides[gi], BOT3 + 16, {
              size: 11.5, mono: true, weight: '700', align: 'center', color: gi === 1 ? C.put : C.title
            });
          }
          drawTag(ctx, '510050', XD0 + 6, TOP3 + 8, { size: 10.5, mono: true, weight: '700', color: C.title });

          var dimCandles = 1 - 0.8 * sstep(0.808, 0.860, p);

          // Period 1 — #28 (15 crisp intraday bars across D0..D5, bodyW/stepX = 0.74 TV standard)
          var c1Tight = subdivideIntraday(c1);
          candles(ctx, c1Tight, XD0, TOP3, 5 * DAY_W, H3, {
            minPrice: loP, maxPrice: hiP, gridLines: 0, compactWhenSparse: false,
            alpha: sstep(0.635, 0.650, p) * dimCandles
          });
          drawTag(ctx, '第1期 · #' + heroIdx, (XD0 + XD5) * 0.5, TOP3 + 8, {
            size: 11.5, weight: '700', align: 'center', color: C.gold, alpha: sstep(0.650, 0.668, p) * (1 - z4)
          });

          // π(s) shuffle deck (period-2 draws are a 300→300 permutation of the tray)
          var deckIn = sstep(0.642, 0.655, p);
          var sel = sstep(0.698, 0.715, p);
          var othersOut = 1 - sstep(0.706, 0.732, p);
          if (deckIn > 0.01 && p < 0.758) {
            var ds = deckState(p);
            if (ds.active) {
              ctx.save();
              ctx.setLineDash([3, 4]);
              ctx.strokeStyle = 'rgba(192,132,252,0.55)';
              ctx.lineWidth = 1.2;
              var xa = deckX(ds.active.a);
              var xb = deckX(ds.active.b);
              ctx.beginPath();
              ctx.moveTo(xa, DECK_Y);
              ctx.quadraticCurveTo((xa + xb) * 0.5, DECK_Y - 40, xb, DECK_Y);
              ctx.moveTo(xb, DECK_Y);
              ctx.quadraticCurveTo((xa + xb) * 0.5, DECK_Y + 40, xa, DECK_Y);
              ctx.stroke();
              ctx.restore();
            }
            drawTag(ctx, 'π(s) 随机置换', (deckX(0) + deckX(6)) * 0.5, DECK_Y - 38, {
              size: 11.5, weight: '700', align: 'center', color: C.put, alpha: deckIn * othersOut
            });
            for (var dc = 0; dc < 7; dc++) {
              var dp = ds.pos[dc];
              var isChosen = dc === chosenCard;
              if (isChosen && p >= 0.715) continue;
              var dAlpha = deckIn * (isChosen ? 1 : othersOut);
              if (dAlpha <= 0.01) continue;
              drawEnvelope(ctx, dp.x, dp.y - (isChosen ? 14 * sel : 0), 28, 38, isChosen ? p2Vals : peerVals(600 + dc), {
                hero: isChosen && sel > 0.05, glow: isChosen ? sel : 0, alpha: dAlpha
              });
            }
            if (sel > 0.01 && p < 0.715) {
              var cp = ds.pos[chosenCard];
              drawTag(ctx, '#' + p2Idx, cp.x, cp.y - 14 * sel - 30, {
                size: 12, mono: true, weight: '800', align: 'center', color: C.gold, alpha: sel
              });
            }
          }

          // Period 2 — #333 flies in, hovers, then magnetically welds onto D5 (15 crisp intraday bars, bodyW/stepX = 0.74)
          var P2R = { x: XD5, y: TOP3, w: 5 * DAY_W, h: H3 };
          var wt = clamp((p - 0.758) / 0.026, 0, 1);
          var off = 0.40 * (1 - easeOutBack(wt)) * (hiP - loP) / 1.45;
          var c2s = [];
          for (var cs = 0; cs < 5; cs++) {
            c2s.push({ o: c2[cs].o + off, h: c2[cs].h + off, l: c2[cs].l + off, c: c2[cs].c + off });
          }
          var c2sTight = subdivideIntraday(c2s);
          var flyIn = sstep(0.715, 0.758, p);
          if (flyIn > 0 && flyIn < 1) {
            var cpos = { x: deckX(CHOSEN_SLOT), y: DECK_Y - 14 };
            tween(ctx, flyIn, { x: cpos.x - 14, y: cpos.y - 19, w: 28, h: 38 }, P2R, function (c2d, r) {
              drawEnvelope(c2d, r.x + r.w * 0.5, r.y + r.h * 0.5, Math.min(r.w, 28), Math.min(r.h, 38), p2Vals, {
                hero: true, glow: 1, alpha: 1 - sstep(0, 0.4, flyIn)
              });
              candles(c2d, c2sTight, r.x, r.y, r.w, r.h, {
                minPrice: loP, maxPrice: hiP, gridLines: 0, compactWhenSparse: false, alpha: sstep(0.2, 0.8, flyIn)
              });
            });
          } else if (flyIn >= 1) {
            candles(ctx, c2sTight, P2R.x, P2R.y, P2R.w, P2R.h, {
              minPrice: loP, maxPrice: hiP, gridLines: 0, compactWhenSparse: false, alpha: dimCandles
            });
          }
          if (global.drawImpactFlash && p >= 0.778 && p <= 0.822) {
            global.drawImpactFlash(ctx, XD5, yOf(P5), 30, (p - 0.778) / 0.044, { color: C.gold });
          }
          drawTag(ctx, '第2期 · #' + p2Idx, (XD5 + XD10) * 0.5, TOP3 + 8, {
            size: 11.5, weight: '700', align: 'center', color: C.gold, alpha: sstep(0.782, 0.798, p) * (1 - z4)
          });

          // #28's continuous close path (period 1, then period 2 once welded)
          var lineA = sstep(0.650, 0.675, p);
          if (lineA > 0.01) {
            ctx.save();
            ctx.globalAlpha *= lineA * lerp(0.55, 1, z4);
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = lerp(1.6, 3.2, z4);
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(XD0, y0);
            for (var q1 = 0; q1 < 5; q1++) ctx.lineTo(XD0 + (q1 + 0.5) * DAY_W, yOf(c1[q1].c));
            ctx.lineTo(XD5, yOf(P5));
            if (wt >= 1) {
              for (var q2 = 0; q2 < 5; q2++) ctx.lineTo(XD5 + (q2 + 0.5) * DAY_W, yOf(c2[q2].c));
              ctx.lineTo(XD10, yOf(P10));
            }
            ctx.stroke();
            ctx.restore();
          }

          // Price anchors (D0 / D5 weld / D10)
          ctx.fillStyle = C.ivory;
          ctx.beginPath();
          ctx.arc(XD0, y0, 4, 0, Math.PI * 2);
          ctx.fill();
          drawTag(ctx, s0.toFixed(3), XD0 - 8, y0, { size: 11.5, mono: true, weight: '700', align: 'right', color: C.ivory });
          drawTag(ctx, P5.toFixed(3), XD5 - 6, yOf(P5) + 22, {
            size: 11.5, mono: true, weight: '700', align: 'right', color: C.put, alpha: sstep(0.650, 0.668, p)
          });
          var repT = sstep(0.875, 0.925, p);
          if (wt >= 1) {
            ctx.fillStyle = C.gold;
            ctx.beginPath();
            ctx.arc(XD10, yOf(P10), 4.5, 0, Math.PI * 2);
            ctx.fill();
            drawTag(ctx, P10.toFixed(3), XD10 + 9, yOf(P10), {
              size: 12, mono: true, weight: '800', align: 'left', color: C.gold, alpha: sstep(0.782, 0.798, p) * (1 - repT)
            });
          }

          // ---- Station ④: 300 hairlines fan out from D0 (10-day Brownian-bridge paths) ----
          var fanT = sstep(0.835, 0.895, p);
          if (fanT > 0.01) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(XD0, TOP3 - 2, XD10 - XD0 + 2, H3 + 4);
            ctx.clip();
            ctx.strokeStyle = 'rgba(165,180,252,0.10)';
            ctx.lineWidth = 0.8;
            ctx.lineJoin = 'round';
            var fanProg = fanT * 10;
            var fanFull = Math.floor(fanProg);
            var fanRem = fanProg - fanFull;
            ctx.beginPath();
            for (var fh = 0; fh < FAN.length; fh++) {
              var fpts = FAN[fh];
              ctx.moveTo(XD0, y0);
              for (var fd = 1; fd <= fanFull; fd++) {
                ctx.lineTo(XD0 + fd * DAY_W, yOfC(s0 * Math.exp(fpts[fd] * sr)));
              }
              if (fanFull < 10 && fanRem > 0.001) {
                var yPrev = yOfC(s0 * Math.exp(fpts[fanFull] * sr));
                var yNext = yOfC(s0 * Math.exp(fpts[fanFull + 1] * sr));
                ctx.lineTo(XD0 + (fanFull + fanRem) * DAY_W, lerp(yPrev, yNext, fanRem));
              }
            }
            ctx.stroke();
            ctx.restore();
          }

          // 6 real representative regimes (10-day daily Brownian-bridge paths pinned at D0, D5, D10)
          if (repT > 0.01) {
            var labs = [];
            for (var rp = 0; rp < reps.length; rp++) {
              var R = reps[rp];
              var e5 = s0 * Math.exp(R.r1 * sr);
              var e10 = e5 * Math.exp(R.r2 * sr);
              if (!R.hero && R.pts) {
                ctx.save();
                ctx.globalAlpha *= repT;
                ctx.strokeStyle = R.color;
                ctx.lineWidth = 2;
                ctx.lineJoin = 'round';
                ctx.beginPath();
                ctx.moveTo(XD0, y0);
                for (var rd = 1; rd <= 10; rd++) {
                  ctx.lineTo(XD0 + rd * DAY_W, yOfC(s0 * Math.exp(R.pts[rd] * sr)));
                }
                ctx.stroke();
                ctx.fillStyle = R.color;
                ctx.beginPath();
                ctx.arc(XD10, yOfC(e10), 3.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
              labs.push({ y: yOfC(e10), text: R.hero ? (R.name + ' ' + e10.toFixed(3)) : R.name, color: R.color, hero: R.hero });
            }
            labs.sort(function (m, n) { return m.y - n.y; });
            for (var lb = 1; lb < labs.length; lb++) {
              if (labs[lb].y < labs[lb - 1].y + 18) labs[lb].y = labs[lb - 1].y + 18;
            }
            var overflow = labs.length ? labs[labs.length - 1].y - (BOT3 - 4) : 0;
            if (overflow > 0) {
              for (var lo = 0; lo < labs.length; lo++) labs[lo].y -= overflow;
            }
            for (var lc = 0; lc < labs.length; lc++) {
              drawTag(ctx, labs[lc].text, XD10 + 10, labs[lc].y, {
                size: labs[lc].hero ? 11.5 : 10, weight: labs[lc].hero ? '800' : '600',
                color: labs[lc].color, alpha: repT
              });
            }
          }
          drawTag(ctx, '→ BS 重定价 · CVaR', XD10, TOP3 - 12, {
            size: 10.5, weight: '700', align: 'center', color: C.gold, alpha: sstep(0.935, 0.975, p)
          });

          ctx.restore();
        }

        drawRibbon(ctx, p);
        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
