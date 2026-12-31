/**
 * Scene 26 (#w-fhs-pipeline-6scen): 四站式连续情景生成流水线 —— #28 的英雄之旅
 *
 * 2026-12-27 Opus rewrite (coordinator mandate #827): ONE continuous single-focus journey of slice #28
 * through 4 stations. A top progress ribbon lights only the active station; every station owns the
 * full stage (no multi-panel pile-up, no bordered PPT cards).
 *   ① p 0.00–0.28  500 → 300 有放回同日成对抽样：吊臂两次抓取 #28，克隆入盘、原件留池（放回脉冲）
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
    { p0: 0.00, p1: 0.16, label: '⓪ 大小×形状' },
    { p0: 0.16, p1: 0.38, label: '① 因子2: 500抽300' },
    { p0: 0.38, p1: 0.62, label: '② 因子1×因子2' },
    { p0: 0.62, p1: 0.82, label: '③ 置换接第2期' },
    { p0: 0.82, p1: 1.00, label: '④ 300条10日路径' }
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

  // A sealed 3-band envelope: one historical day = (510880 z, 510050 z, ΔlnIV) bound together.
  function drawEnvelope(ctx, cx, cy, w, h, vals, o) {
    o = o || {};
    ctx.save();
    ctx.globalAlpha *= (o.alpha == null ? 1 : clamp(o.alpha, 0, 1));
    if (o.glow) {
      ctx.shadowColor = 'rgba(247,183,49,0.85)';
      ctx.shadowBlur = 16 * o.glow;
    }
    rrectPath(ctx, cx - w * 0.5, cy - h * 0.5, w, h, Math.min(5, w * 0.14));
    ctx.fillStyle = o.hero ? 'rgba(247,183,49,0.15)' : 'rgba(30,41,59,0.82)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'rgba(0,0,0,0)';
    ctx.lineWidth = o.hero ? 1.6 : 1;
    ctx.strokeStyle = o.hero ? C.gold : 'rgba(148,163,184,0.40)';
    ctx.stroke();

    // 2026-12-27: vertical micro-bars (negative z points DOWN, positive ΔlnIV points UP), same
    // envelope language as s25's closing #28 envelope.
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.40, cy);
    ctx.lineTo(cx + w * 0.40, cy);
    ctx.stroke();

    var cols = [C.gold, C.sky, C.put];
    var bw = Math.max(1.5, w * 0.16);
    for (var i = 0; i < 3; i++) {
      var bx = cx + (i - 1) * w * 0.26;
      var len = clamp((vals[i] || 0) / 3, -1, 1) * h * 0.36;
      ctx.fillStyle = cols[i];
      ctx.fillRect(bx - bw * 0.5, len >= 0 ? cy - len : cy, bw, Math.max(1, Math.abs(len)));
    }

    // Pairing clasp / lock band linking the 3 assets together
    var strapY = cy - h * 0.14;
    ctx.strokeStyle = o.hero ? 'rgba(247,183,49,0.85)' : 'rgba(56,189,248,0.72)';
    ctx.lineWidth = Math.max(1.0, h * 0.028);
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.34, strapY);
    ctx.lineTo(cx + w * 0.34, strapY);
    ctx.stroke();

    var ringR = Math.max(1.3, w * 0.055);
    for (var ri = -1; ri <= 1; ri += 2) {
      var rx = cx + ri * w * 0.13;
      ctx.fillStyle = '#0b0f19';
      ctx.beginPath();
      ctx.arc(rx, strapY, ringR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = o.hero ? C.gold : C.sky;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    if (h >= 34) {
      drawTag(ctx, '成对', cx, cy - h * 0.36, {
        size: clamp(w * 0.20, 6.5, 8.5), weight: '700', align: 'center',
        color: o.hero ? C.gold : C.sky
      });
    }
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
    var CARD_W = 38;
    var CARD_H = 50;
    function poolX(i) { return 150 + i * 66; }
    function trayX(j) { return 148 + j * 58; }
    var HERO_PI = 4;
    var FLIGHTS = [
      { pi: HERO_PI, tj: 4, t0: 0.205, t1: 0.245, hero: true },
      { pi: 1, tj: 0, t0: 0.225, t1: 0.260 },
      { pi: 7, tj: 8, t0: 0.238, t1: 0.273 },
      { pi: 3, tj: 1, t0: 0.250, t1: 0.285 },
      { pi: 0, tj: 2, t0: 0.262, t1: 0.297 },
      { pi: HERO_PI, tj: 6, t0: 0.297, t1: 0.333, hero: true }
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
    var SWAPS = [{ a: 1, b: 3, t0: 0.638 }, { a: 0, b: 5, t0: 0.656 }, { a: 3, b: 6, t0: 0.674 }];
    var SWAP_DUR = 0.016;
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
      { p0: 0.000, p1: 0.160, text: '衔接预测与优化的关键，是大小乘以形状的双因子式 $r = \\hat{\\sigma} \\cdot z$：前面 Chronos 只输出第一个因子，负责波动率大小 $\\hat{\\sigma}$；本幕滤波历史模拟抽取第二个因子，负责方向、厚尾与跨资产联动形状 $z$。' },
      { p0: 0.160, p1: 0.620, text: '具体来说，情景模块从 $500$ 日标准化残差池同日抽取两品种收益率残差与隐含波动率冲击作为第二个因子，并与预测波动率相乘，生成 $S=300$ 条联合情景，完整保留尾部相关性、基差联动与波动冲击特征。' },
      { p0: 0.620, p1: 1.010, text: '为了支撑两期决策，系统通过随机置换 $\\pi(s)$ 打乱样本并衔接第二期冲击，生成 $300$ 条十日联合路径，动画仅抽取 $6$ 条路径示意。在此基础上，我们分别用持有成本模型与 Black–Scholes 公式对期货和认沽期权定价，生成收益矩阵。' }
    ];

    global.createStudioStage(el, {
      height: DH,
      duration: 14.0,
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
          st.t = st.duration * 0.590; // end of station ② (stretched ruler fully visible)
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
        var stretchT = sstep(0.475, 0.550, p);
        var calPct = lerp(sigExPct, sigmaPct, stretchT);
        var kMul = calPct / sigExPct;
        var K = Math.min(9.5, 278 / Math.max(Math.abs(zH) * sigmaPct, Math.abs(z50) * sig50Pct, 1));
        var u = calPct * K;
        var rNow = zH * calPct;
        var R2 = { x: 95, y: BASE2 - 5 * K, w: 160, h: 35 * K };

        // Keep bottom slider strictly synchronized with the live canvas scale during Station ②
        if (sliderEl && valEl) {
          var inStation2 = (p >= 0.385 && p < 0.62);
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
        // STATION ⓪  Two-Factor Equation: σ̂ × z → 4 Paired K-Line Shapes (p ∈ [0.00, 0.16])
        //            + Seamless Packing Transition (p ∈ [0.145, 0.195])
        // ======================================================================
        var packU = sstep(0.145, 0.195, p);
        var uiFade = 1 - sstep(0.145, 0.168, p);
        var a0 = sstep(0.0, 0.015, p) * (p < 0.198 ? 1 : 0);
        if (a0 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a0;

          // Oscillate σ̂ across Station ⓪: 2.0% -> 9.8% -> 2.2% -> 8.8%
          var u0 = clamp(p / 0.155, 0, 1);
          var sigmaLive;
          if (u0 < 0.30) {
            sigmaLive = lerp(2.0, 9.8, sstep(0.0, 0.30, u0));
          } else if (u0 < 0.62) {
            sigmaLive = lerp(9.8, 2.2, sstep(0.30, 0.62, u0));
          } else {
            sigmaLive = lerp(2.2, 8.8, sstep(0.62, 1.00, u0));
          }
          var scaleFactor = sigmaLive / 10.0;

          if (uiFade > 0.01) {
            ctx.save();
            ctx.globalAlpha *= uiFade;

            // 1. Top Core Formula Banner (y ≈ 56)
            rrectPath(ctx, 118, 44, 524, 24, 12);
            ctx.fillStyle = 'rgba(15,23,42,0.90)';
            ctx.fill();
            ctx.lineWidth = 1.2;
            ctx.strokeStyle = 'rgba(247,183,49,0.55)';
            ctx.stroke();
            drawTag(ctx, '大小（来自 Chronos：σ̂） × 形状（来自 FHS：z） = 双标的未来 5 日联合情景', 380, 56, {
              size: 11.2, weight: '800', align: 'center', color: C.ivory
            });

            // 2. Left Global σ̂ Multiplier Gauge (x: 22..148, y: 84..394)
            ctx.save();
            ctx.shadowColor = 'rgba(247,183,49,0.22)';
            ctx.shadowBlur = 14;
            rrectPath(ctx, 22, 84, 124, 310, 12);
            ctx.fillStyle = 'rgba(247,183,49,0.08)';
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = 'rgba(247,183,49,0.75)';
            ctx.stroke();

            drawTag(ctx, 'σ̂ (来自 Chronos)', 84, 102, {
              size: 11, weight: '800', align: 'center', color: C.gold
            });
            drawTag(ctx, '全局振幅标尺', 84, 119, {
              size: 9.5, weight: '600', align: 'center', color: C.title
            });

            var mX = 84, mTop = 138, mBot = 326, mH = mBot - mTop;
            rrectPath(ctx, mX - 13, mTop, 26, mH, 6);
            ctx.fillStyle = 'rgba(15,23,42,0.82)';
            ctx.fill();
            ctx.lineWidth = 1;
            ctx.strokeStyle = 'rgba(148,163,184,0.25)';
            ctx.stroke();

            // Gauge ticks (2%, 5%, 10%)
            var gTicks = [2, 5, 10];
            for (var gt = 0; gt < gTicks.length; gt++) {
              var gyT = mBot - (gTicks[gt] / 10.5) * mH;
              ctx.strokeStyle = 'rgba(148,163,184,0.35)';
              ctx.beginPath();
              ctx.moveTo(mX + 14, gyT);
              ctx.lineTo(mX + 20, gyT);
              ctx.stroke();
              drawTag(ctx, gTicks[gt] + '%', mX + 23, gyT, {
                size: 8.5, mono: true, align: 'left', color: C.muted
              });
            }

            var fillH = clamp(sigmaLive / 10.5, 0.04, 1) * (mH - 4);
            ctx.save();
            ctx.shadowColor = 'rgba(247,183,49,0.75)';
            ctx.shadowBlur = 12;
            rrectPath(ctx, mX - 10, mBot - 2 - fillH, 20, fillH, 4);
            ctx.fillStyle = 'rgba(247,183,49,0.88)';
            ctx.fill();
            ctx.restore();

            drawTag(ctx, 'σ̂ = ' + sigmaLive.toFixed(1) + '%', 84, 350, {
              size: 13.5, mono: true, weight: '800', align: 'center', color: C.gold
            });
            drawTag(ctx, '×' + scaleFactor.toFixed(2) + ' 倍缩放', 84, 372, {
              size: 10.5, mono: true, weight: '700', align: 'center', color: '#fde68a'
            });
            ctx.restore();

            // Glowing × operator & rightward distribution arrows into all 4 K-line groups
            ctx.save();
            ctx.strokeStyle = 'rgba(247,183,49,0.75)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(146, 239);
            ctx.lineTo(164, 239);
            ctx.moveTo(164, 158);
            ctx.lineTo(164, 320);
            ctx.moveTo(164, 158);
            ctx.lineTo(175, 158);
            ctx.moveTo(164, 320);
            ctx.lineTo(175, 320);
            ctx.stroke();
            ctx.fillStyle = C.gold;
            ctx.beginPath();
            ctx.moveTo(178, 158); ctx.lineTo(172, 154); ctx.lineTo(172, 162); ctx.closePath();
            ctx.moveTo(178, 320); ctx.lineTo(172, 316); ctx.lineTo(172, 324); ctx.closePath();
            ctx.fill();
            drawTag(ctx, '×', 162, 218, {
              size: 22, weight: '800', align: 'center', color: C.ivory, glow: 'rgba(247,183,49,0.85)'
            });
            ctx.restore();
            ctx.restore();
          }

          // 3. Right 2x2 Grid of 4 Paired K-Line Groups (x: 178..740, y: 84..394)
          var SHAPES_4 = [
            {
              title: '组 ① · 同步暴跌',
              env: [-2.1, -2.3, 1.4],
              k880: [
                { o: 0.00, h: 0.06, l: -0.26, c: -0.22 },
                { o: -0.22, h: -0.16, l: -0.46, c: -0.42 },
                { o: -0.42, h: -0.35, l: -0.68, c: -0.62 },
                { o: -0.62, h: -0.52, l: -0.82, c: -0.76 },
                { o: -0.76, h: -0.68, l: -0.96, c: -0.90 }
              ],
              k050: [
                { o: 0.00, h: 0.05, l: -0.30, c: -0.25 },
                { o: -0.25, h: -0.18, l: -0.52, c: -0.48 },
                { o: -0.48, h: -0.40, l: -0.76, c: -0.70 },
                { o: -0.70, h: -0.60, l: -0.90, c: -0.84 },
                { o: -0.84, h: -0.76, l: -1.04, c: -0.98 }
              ]
            },
            {
              title: '组 ② · 同步拉升',
              env: [2.0, 2.2, -1.1],
              k880: [
                { o: 0.00, h: 0.24, l: -0.06, c: 0.20 },
                { o: 0.20, h: 0.44, l: 0.14, c: 0.38 },
                { o: 0.38, h: 0.64, l: 0.30, c: 0.58 },
                { o: 0.58, h: 0.80, l: 0.50, c: 0.74 },
                { o: 0.74, h: 0.94, l: 0.68, c: 0.88 }
              ],
              k050: [
                { o: 0.00, h: 0.28, l: -0.05, c: 0.24 },
                { o: 0.24, h: 0.50, l: 0.18, c: 0.45 },
                { o: 0.45, h: 0.72, l: 0.38, c: 0.66 },
                { o: 0.66, h: 0.88, l: 0.58, c: 0.82 },
                { o: 0.82, h: 1.02, l: 0.74, c: 0.96 }
              ]
            },
            {
              title: '组 ③ · 风格分化',
              env: [0.8, -2.0, 0.9],
              k880: [
                { o: 0.00, h: 0.16, l: -0.06, c: 0.12 },
                { o: 0.12, h: 0.24, l: 0.04, c: 0.18 },
                { o: 0.18, h: 0.28, l: 0.08, c: 0.22 },
                { o: 0.22, h: 0.34, l: 0.12, c: 0.28 },
                { o: 0.28, h: 0.38, l: 0.16, c: 0.32 }
              ],
              k050: [
                { o: 0.00, h: 0.05, l: -0.26, c: -0.22 },
                { o: -0.22, h: -0.14, l: -0.48, c: -0.42 },
                { o: -0.42, h: -0.34, l: -0.68, c: -0.62 },
                { o: -0.62, h: -0.54, l: -0.84, c: -0.78 },
                { o: -0.78, h: -0.70, l: -0.96, c: -0.90 }
              ]
            },
            {
              title: '组 ④ · 先跌后拉（深V）',
              env: [1.2, 1.4, -0.8],
              k880: [
                { o: 0.00, h: 0.06, l: -0.42, c: -0.36 },
                { o: -0.36, h: -0.28, l: -0.78, c: -0.72 },
                { o: -0.72, h: -0.24, l: -0.82, c: -0.32 },
                { o: -0.32, h: 0.18, l: -0.40, c: 0.12 },
                { o: 0.12, h: 0.56, l: 0.04, c: 0.48 }
              ],
              k050: [
                { o: 0.00, h: 0.05, l: -0.48, c: -0.42 },
                { o: -0.42, h: -0.34, l: -0.88, c: -0.80 },
                { o: -0.80, h: -0.28, l: -0.92, c: -0.36 },
                { o: -0.36, h: 0.22, l: -0.44, c: 0.16 },
                { o: 0.16, h: 0.64, l: 0.06, c: 0.56 }
              ]
            }
          ];

          function scaleShape(bars, sf) {
            var out = [];
            for (var i = 0; i < bars.length; i++) {
              var b = bars[i];
              out.push({ o: b.o * sf, h: b.h * sf, l: b.l * sf, c: b.c * sf });
            }
            return out;
          }

          var cardW = 274, cardH = 149, gapX = 14, gapY = 12;
          var PACK_SLOTS = [1, 3, 5, 7];
          for (var gi0 = 0; gi0 < 4; gi0++) {
            var col = gi0 % 2;
            var row = Math.floor(gi0 / 2);
            var srcX = 178 + col * (cardW + gapX);
            var srcY = 84 + row * (cardH + gapY);
            var grp = SHAPES_4[gi0];

            var dstSlot = PACK_SLOTS[gi0];
            var dstX = poolX(dstSlot) - CARD_W * 0.5;
            var dstY = POOL_Y - CARD_H * 0.5;
            var rx = lerp(srcX, dstX, packU);
            var ry = lerp(srcY, dstY, packU);
            var rw = lerp(cardW, CARD_W, packU);
            var rh = lerp(cardH, CARD_H, packU);

            var cardA = 1 - sstep(0.25, 0.72, packU);
            if (cardA > 0.01) {
              ctx.save();
              ctx.globalAlpha *= cardA;
              ctx.translate(rx, ry);
              ctx.scale(rw / cardW, rh / cardH);

              rrectPath(ctx, 0, 0, cardW, cardH, 10);
              ctx.fillStyle = 'rgba(15,23,42,0.82)';
              ctx.fill();
              ctx.lineWidth = 1.2;
              ctx.strokeStyle = 'rgba(56,189,248,0.42)';
              ctx.stroke();

              drawTag(ctx, grp.title, 12, 15, {
                size: 11, weight: '800', align: 'left', color: C.ivory
              });
              drawTag(ctx, '形状 z', cardW - 12, 15, {
                size: 9.5, weight: '700', align: 'right', color: C.sky
              });

              var kx = 76, kw = 186;
              var strips = [
                { lbl: '510880', sub: '红利', col: C.gold, y: 28, bars: grp.k880 },
                { lbl: '510050', sub: '上证50', col: C.sky, y: 87, bars: grp.k050 }
              ];
              for (var si0 = 0; si0 < 2; si0++) {
                var sp = strips[si0];
                var sH = 52;
                var zeroY = sp.y + sH * 0.5;

                drawTag(ctx, sp.lbl, 12, zeroY - 7, {
                  size: 9.5, mono: true, weight: '700', align: 'left', color: sp.col
                });
                drawTag(ctx, sp.sub, 12, zeroY + 7, {
                  size: 9, weight: '600', align: 'left', color: C.title
                });

                ctx.save();
                ctx.setLineDash([3, 3]);
                ctx.strokeStyle = 'rgba(148,163,184,0.35)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(kx, zeroY);
                ctx.lineTo(kx + kw, zeroY);
                ctx.stroke();
                ctx.restore();

                candles(ctx, scaleShape(sp.bars, scaleFactor), kx, sp.y + 2, kw, sH - 4, {
                  minPrice: -1.12, maxPrice: 1.12, gridLines: 0, compactWhenSparse: false
                });
              }
              ctx.restore();
            }

            // Cross-fade into sealed paired envelope as the card lands in the pool
            var envA = sstep(0.35, 0.85, packU) * (1 - sstep(0.92, 1.0, packU));
            if (envA > 0.01) {
              drawEnvelope(ctx, rx + rw * 0.5, ry + rh * 0.5, rw, rh, grp.env, {
                hero: false, glow: 0.45 * (1 - packU), alpha: envA
              });
            }
          }

          ctx.restore();
        }

        // ======================================================================
        // STATION ①  500 → 300 with-replacement paired bootstrap
        // ======================================================================
        var a1 = sstep(0.165, 0.192, p) * (1 - sstep(0.355, 0.385, p));
        if (a1 > 0.01) {
          ctx.save();
          ctx.globalAlpha = a1;

          drawTag(ctx, '500 历史池', poolX(0) - CARD_W * 0.5, 80, { size: 12.5, weight: '700', color: C.title });
          drawTag(ctx, '[510880 z  🔗  510050 z  🔗  ΔlnIV] 同日成对封装 (Paired)', poolX(7) + CARD_W * 0.5, 80, {
            size: 10, weight: '700', align: 'right', color: C.sky
          });
          drawBracket(ctx, poolX(0) - CARD_W * 0.5, poolX(7) + CARD_W * 0.5, 96, 6, false, 'rgba(148,163,184,0.45)');
          // colour legend for the 3 micro-bars (left → right inside every envelope)
          var legend = ['510880 z', '510050 z', 'ΔlnIV'];
          var legendCols = [C.gold, C.sky, C.put];
          for (var li = 0; li < 3; li++) {
            drawTag(ctx, legend[li], poolX(0) - CARD_W * 0.5 - 8, POOL_Y + (li - 1) * 13, {
              size: 9.5, mono: true, align: 'right', color: legendCols[li]
            });
          }

          // Pool cards — the original #28 never leaves the pool
          var grabGlow = Math.max(
            Math.sin(Math.PI * clamp((p - 0.190) / 0.05, 0, 1)),
            Math.sin(Math.PI * clamp((p - 0.285) / 0.05, 0, 1))
          );
          for (var pi = 0; pi < POOL.length; pi++) {
            var it = POOL[pi];
            var px = poolX(pi);
            if (it.dots) {
              drawTag(ctx, '⋯', px, POOL_Y, { size: 16, color: C.muted, align: 'center' });
              continue;
            }
            drawEnvelope(ctx, px, POOL_Y, CARD_W, CARD_H, it.hero ? heroVals : peerVals(it.id), {
              hero: !!it.hero, glow: it.hero ? grabGlow : 0
            });
            drawTag(ctx, '#' + it.id, px, POOL_Y + 36, {
              size: it.hero ? 11 : 9.5, mono: true, align: 'center', weight: it.hero ? '700' : '500',
              color: it.hero ? C.gold : C.muted
            });
            if (it.hero) {
              drawTag(ctx, '因子 2（方向·厚尾·联动 z）', px, POOL_Y + 54, {
                size: 10, weight: '700', align: 'center', color: C.sky
              });
            }
          }

          // 放回 pulse on the original each time a clone leaves
          for (var fp = 0; fp < FLIGHTS.length; fp++) {
            var fl = FLIGHTS[fp];
            if (!fl.hero) continue;
            var q = (p - fl.t0) / 0.05;
            if (q > 0 && q < 1) {
              ctx.save();
              ctx.strokeStyle = 'rgba(247,183,49,' + (0.85 * (1 - q)).toFixed(3) + ')';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(poolX(HERO_PI), POOL_Y, 26 + 20 * q, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
              drawTag(ctx, '↺ 放回', poolX(HERO_PI) + 24, POOL_Y - 46, {
                size: 11.5, weight: '700', color: C.gold, alpha: Math.sin(Math.PI * q)
              });
            }
          }

          // Tray
          drawTag(ctx, '300 样本集', trayX(0) - CARD_W * 0.5, TRAY_Y - 42, { size: 12.5, weight: '700', color: C.title });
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
            if (tj === 4 && p >= 0.355) continue; // the first #28 copy lifts off toward station ②
            var srcId = POOL[f.pi].id;
            drawEnvelope(ctx, tx, TRAY_Y, CARD_W, CARD_H, f.hero ? heroVals : peerVals(srcId), {
              hero: !!f.hero, glow: f.hero ? 0.6 : 0
            });
            drawTag(ctx, '#' + srcId, tx, TRAY_Y + 36, {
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
            var sy = POOL_Y + CARD_H * 0.5;
            var dx = trayX(fg.tj);
            var dy = TRAY_Y - CARD_H * 0.5;
            var cx = (sx + dx) * 0.5 + (fg.hero ? (fg.tj > 4 ? 40 : -40) : 0);
            var cy = (sy + dy) * 0.5 - 6;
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
            var fy = uu * uu * sy + 2 * uu * ft * cy + ft * ft * dy + CARD_H * 0.5 * ft;
            drawEnvelope(ctx, fx, fy, CARD_W, CARD_H, fg.hero ? heroVals : peerVals(POOL[fg.pi].id), {
              hero: !!fg.hero, glow: fg.hero ? 1 : 0, alpha: fg.hero ? 1 : 0.75
            });
          }

          // Crane (two separate grabs of the same #28)
          var craneDown = 0;
          if (p >= 0.175 && p < 0.248) craneDown = sstep(0.175, 0.198, p) - sstep(0.215, 0.245, p);
          else if (p >= 0.278 && p < 0.345) craneDown = sstep(0.278, 0.295, p) - sstep(0.312, 0.342, p);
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
          var nDrawn = Math.round(300 * sstep(0.205, 0.350, p));
          drawBracket(ctx, trayX(0) - CARD_W * 0.5, trayX(8) + CARD_W * 0.5, TRAY_Y + 50, 6, true, 'rgba(247,183,49,0.55)');
          drawTag(ctx, '已抽 ' + nDrawn + ' / 300', (trayX(0) + trayX(8)) * 0.5, TRAY_Y + 66, {
            size: 12, mono: true, weight: '700', align: 'center', color: C.gold
          });
          ctx.restore();
        }

        // Hand-off ① → ②: the first #28 copy lifts out of the tray and opens into its 5-day K-line
        var lift = sstep(0.355, 0.405, p);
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
        var a2 = sstep(0.385, 0.405, p) * (1 - sstep(0.610, 0.630, p));
        if (a2 > 0.01) {
          var imp = (p >= 0.550 && p < 0.572) ? (1 - (p - 0.550) / 0.022) : 0;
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
          var preGhostA = sstep(0.395, 0.420, p) * (1 - sstep(0.475, 0.525, p));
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
          if (p >= 0.405 && p < 0.600) {
            candles(ctx, kSet, R2.x, R2.y, R2.w, R2.h, { minPrice: -30, maxPrice: 5, gridLines: 0, compactWhenSparse: false });
          }
          drawTag(ctx, '#' + heroIdx, R2.x, 76, { size: 13, mono: true, weight: '700', color: C.gold });
          drawTag(ctx, '510880', BAR_X, BASE2 - 12, { size: 10.5, mono: true, weight: '700', align: 'center', color: C.gold });

          // The drop itself: one dashed column whose height is always the real return
          var o2 = sstep(0.392, 0.410, p);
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
            var t0b = 0.410 + bj * 0.018;
            var bt = sstep(t0b, t0b + 0.015, p);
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
          var zt = sstep(0.420, 0.440, p);
          drawTag(ctx, 'z₈₈₀ = ' + (zH < 0 ? '−' : '') + zAbs.toFixed(2) + 'σ', BAR_X + BAR_W * 0.5 + 12, BASE2 + zAbs * u * 0.5 - (frac * u < 14 ? 8 : 0), {
            size: 13.5, mono: true, weight: '800', color: C.gold, alpha: zt, glow: 'rgba(247,183,49,0.6)'
          });

          // The ruler: caliper spanning exactly one σ block
          var calA = sstep(0.398, 0.415, p);
          if (global.drawPhysicalRuler && calA > 0.01) {
            global.drawPhysicalRuler(ctx, CAL_X, BASE2, BASE2 + u, 4, {
              side: 'left',
              color: stretchT > 0.001 ? C.gold : '#7dd3fc',
              locked: p >= 0.550,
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
            drawTag(ctx, '×' + kMul.toFixed(1), CAL_X - (p >= 0.550 ? 32 : 16), BASE2 + u * 0.5 + 17, {
              size: 12, mono: true, weight: '800', align: 'right', color: C.gold, alpha: sstep(0.05, 0.3, stretchT)
            });
          }

          // Lock flash at the bottom of the inflated drop
          if (global.drawImpactFlash && p >= 0.550 && p <= 0.600) {
            global.drawImpactFlash(ctx, BAR_X, BASE2 + dropPx, 42, (p - 0.550) / 0.05, { color: C.gold });
          }

          // Paired 510050 bar (same day, same ruler logic)
          var tw = sstep(0.558, 0.585, p);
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
        var a3 = sstep(0.622, 0.645, p);
        var hand = sstep(0.610, 0.645, p);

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
        var z4 = sstep(0.820, 0.875, p);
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
            candles(c2d, handSet, r.x, r.y, r.w, r.h, {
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

          var dimCandles = 1 - 0.8 * sstep(0.828, 0.875, p);

          // Period 1 — #28 (15 crisp intraday bars across D0..D5, bodyW/stepX = 0.74 TV standard)
          var c1Tight = subdivideIntraday(c1);
          candles(ctx, c1Tight, XD0, TOP3, 5 * DAY_W, H3, {
            minPrice: loP, maxPrice: hiP, gridLines: 0, compactWhenSparse: false,
            alpha: sstep(0.622, 0.638, p) * dimCandles
          });
          drawTag(ctx, '第1期 · #' + heroIdx, (XD0 + XD5) * 0.5, TOP3 + 8, {
            size: 11.5, weight: '700', align: 'center', color: C.gold, alpha: sstep(0.638, 0.655, p) * (1 - z4)
          });

          // π(s) shuffle deck (period-2 draws are a 300→300 permutation of the tray)
          var deckIn = sstep(0.628, 0.642, p);
          var sel = sstep(0.692, 0.710, p);
          var othersOut = 1 - sstep(0.700, 0.728, p);
          if (deckIn > 0.01 && p < 0.755) {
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
              if (isChosen && p >= 0.710) continue;
              var dAlpha = deckIn * (isChosen ? 1 : othersOut);
              if (dAlpha <= 0.01) continue;
              drawEnvelope(ctx, dp.x, dp.y - (isChosen ? 14 * sel : 0), 28, 38, isChosen ? p2Vals : peerVals(600 + dc), {
                hero: isChosen && sel > 0.05, glow: isChosen ? sel : 0, alpha: dAlpha
              });
            }
            if (sel > 0.01 && p < 0.710) {
              var cp = ds.pos[chosenCard];
              drawTag(ctx, '#' + p2Idx, cp.x, cp.y - 14 * sel - 30, {
                size: 12, mono: true, weight: '800', align: 'center', color: C.gold, alpha: sel
              });
            }
          }

          // Period 2 — #333 flies in, hovers, then magnetically welds onto D5 (15 crisp intraday bars, bodyW/stepX = 0.74)
          var P2R = { x: XD5, y: TOP3, w: 5 * DAY_W, h: H3 };
          var wt = clamp((p - 0.755) / 0.028, 0, 1);
          var off = 0.40 * (1 - easeOutBack(wt)) * (hiP - loP) / 1.45;
          var c2s = [];
          for (var cs = 0; cs < 5; cs++) {
            c2s.push({ o: c2[cs].o + off, h: c2[cs].h + off, l: c2[cs].l + off, c: c2[cs].c + off });
          }
          var c2sTight = subdivideIntraday(c2s);
          var flyIn = sstep(0.710, 0.755, p);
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
          if (global.drawImpactFlash && p >= 0.778 && p <= 0.832) {
            global.drawImpactFlash(ctx, XD5, yOf(P5), 30, (p - 0.778) / 0.054, { color: C.gold });
          }
          drawTag(ctx, '第2期 · #' + p2Idx, (XD5 + XD10) * 0.5, TOP3 + 8, {
            size: 11.5, weight: '700', align: 'center', color: C.gold, alpha: sstep(0.782, 0.800, p) * (1 - z4)
          });

          // #28's continuous close path (period 1, then period 2 once welded)
          var lineA = sstep(0.638, 0.665, p);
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
            size: 11.5, mono: true, weight: '700', align: 'right', color: C.put, alpha: sstep(0.638, 0.655, p)
          });
          var repT = sstep(0.885, 0.930, p);
          if (wt >= 1) {
            ctx.fillStyle = C.gold;
            ctx.beginPath();
            ctx.arc(XD10, yOf(P10), 4.5, 0, Math.PI * 2);
            ctx.fill();
            drawTag(ctx, P10.toFixed(3), XD10 + 9, yOf(P10), {
              size: 12, mono: true, weight: '800', align: 'left', color: C.gold, alpha: sstep(0.782, 0.800, p) * (1 - repT)
            });
          }

          // ---- Station ④: 300 hairlines fan out from D0 (10-day Brownian-bridge paths) ----
          var fanT = sstep(0.848, 0.902, p);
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
            size: 10.5, weight: '700', align: 'center', color: C.gold, alpha: sstep(0.938, 0.975, p)
          });

          ctx.restore();
        }

        drawRibbon(ctx, p);
        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
