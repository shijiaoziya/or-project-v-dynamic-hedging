/*
 * Scene 38 (#w-mtm-ledger-3day): 三日盯市台账
 * 2-Pane TradingView Terminal (zoom = 1.0, full Y-ticks & date axis from t = 0):
 *   - Top-Left Pane: 21 tight shoulder-to-shoulder 510880 TV K-lines (bodyW = 0.74 * stepX
 *     via window.drawTVCandles) smoothly morphing from docs/study_guide.md §4.1 textbook
 *     episode (window.genBrownianCandles context + exact +0.50%/-3.00%/+1.00% 3-day window)
 *     into 21 REAL 510880 OHLC candles (2024-09-20..2024-10-25 from real_data_bundle.json,
 *     spotlighting exact 2024-10-16..18 at indices 13..15).
 *   - Top-Right Open Sub-Pane: Glowing ivory 3-day equity trajectory V_0 -> V_3 (handoff to s39).
 *   - Bottom Aligned Pane: Stacked PnL waterfall bars (Spot + Fut + Put = R^gross, minus
 *     C^total roll/rebal friction = R^net) magnified from the 3-day TV spotlight window,
 *     with glowing PnL blocks physically dropping from each active K-line close directly
 *     into that day's waterfall column.
 * ZERO static bordered PPT cards. 0-4 char micro-tags + window.drawMath only.
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  // Palette strictly aligned with documentary_screenplay.md §2.1 & §2.4
  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    put: '#c084fc',
    ivory: '#f8fafc',
    whiteDash: 'rgba(255,255,255,0.85)',
    grid: 'rgba(148,163,184,0.08)',
    axis: 'rgba(148,163,184,0.34)',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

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

  function fmtRmb(v) {
    var fixed = Math.round(v * 100) / 100;
    var parts = fixed.toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }

  function fmtSignedPct(v, digits) {
    var d = digits === undefined ? 2 : digits;
    return (v >= 0 ? '+' : '') + v.toFixed(d) + '\\%';
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.glow) {
      ctx.shadowColor = o.glow;
      ctx.shadowBlur = o.glowBlur || 6;
    }
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, o);
    } else {
      ctx.font = (o.weight || 'normal') + ' ' + (o.size || 11) + 'px ' + SANS;
      ctx.fillStyle = o.color || C.text;
      ctx.textAlign = o.align || 'left';
      ctx.textBaseline = o.baseline || 'middle';
      ctx.fillText(String(expr).replace(/[$\\{}]/g, ''), x, y);
    }
    ctx.restore();
  }

  // Verified Episode 1: docs/study_guide.md §4.1 100M RMB 3-Day Textbook Ledger
  var TEXTBOOK_DAYS = [
    {
      date: '第1日',
      tag: '常态',
      spotPct: 0.5000,
      futPct: -0.1200,
      putPct: -0.0300,
      grossPct: 0.3500,
      rollBps: 0.0,
      rebalBps: 0.0,
      costBps: 0.0,
      netPct: 0.3500,
      eq: 100350000.00,
      xFut: -0.20,
      xPut: 0.10,
      posExpr: 'x=(-0.20,+0.10)',
      isRoll: false
    },
    {
      date: '第2日',
      tag: '加仓',
      spotPct: -3.0000,
      futPct: 0.7000,
      putPct: 0.2500,
      grossPct: -2.0500,
      rollBps: 0.0,
      rebalBps: 0.350,
      costBps: 0.350,
      netPct: -2.0535,
      eq: 98289312.75,
      xFut: -0.40,
      xPut: 0.20,
      posExpr: 'x=(-0.40,+0.20)',
      isRoll: false
    },
    {
      date: '第3日',
      tag: '展期',
      spotPct: 1.0000,
      futPct: -0.4400,
      putPct: -0.1600,
      grossPct: 0.4000,
      rollBps: 0.700,
      rebalBps: 0.525,
      costBps: 1.225,
      netPct: 0.38775,
      eq: 98670429.56,
      xFut: -0.30,
      xPut: 0.15,
      posExpr: '0\\to(-0.30,+0.15)',
      isRoll: true
    }
  ];

  // Verified Episode 2: Real 2024-10-16..18 OOS episode from champion_v3_daily.parquet
  // & market_panel.parquet (510880 nav_spot: 3.5021 -> 3.5507 -> 3.4929 -> 3.5166)
  var REAL_DEFAULTS = [
    {
      date: '10-16',
      fullDate: '2024-10-16',
      tag: '建仓',
      spotPct: 1.3900,
      futPct: 0.0250,
      putPct: 0.0000,
      grossPct: 1.4150,
      rollBps: 0.0,
      rebalBps: 0.624,
      costBps: 0.624,
      costRmb: 6241.48,
      netPct: 1.4087,
      eq: 101408732.07,
      xFut: -0.4145,
      xPut: 0.1662,
      marginPct: 5.43,
      isRoll: false
    },
    {
      date: '10-17',
      fullDate: '2024-10-17',
      tag: '护航',
      spotPct: -1.6300,
      futPct: 0.7091,
      putPct: 0.1388,
      grossPct: -0.7821,
      rollBps: 0.0,
      rebalBps: 0.632,
      costBps: 0.632,
      costRmb: 6407.40,
      netPct: -0.7884,
      eq: 100609201.73,
      xFut: -0.1053,
      xPut: 0.1637,
      marginPct: 1.86,
      isRoll: false
    },
    {
      date: '10-18',
      fullDate: '2024-10-18',
      tag: '静默',
      spotPct: 0.6800,
      futPct: -0.3335,
      putPct: -0.1219,
      grossPct: 0.2246,
      rollBps: 0.0,
      rebalBps: 0.0,
      costBps: 0.0,
      costRmb: 0.0,
      netPct: 0.2246,
      eq: 100835143.06,
      xFut: -0.1053,
      xPut: 0.1687,
      marginPct: 1.73,
      isRoll: false
    }
  ];

  // Verified 21-day real 510880 OHLC fallback (2024-09-20..2024-10-25, scaled to nav_spot
  // where 2024-10-15 close = 3.5021; indices 13, 14, 15 = 2024-10-16, 10-17, 10-18).
  // Dynamically overridden by real_data_bundle.json second_half_gating_real when present.
  var PRE_2_REAL = [
    { o: 3.1113, h: 3.1240, l: 3.0950, c: 3.1098 }, // 2024-09-20 (-0.05%)
    { o: 3.1110, h: 3.1560, l: 3.1020, c: 3.1471 }  // 2024-09-23 (+1.20%)
  ];
  var FALLBACK_19_REAL_NORM = [
    [0.9994, 1.0030, 0.9973, 1.0000], // 09-24
    [0.9969, 1.0208, 0.9920, 1.0148], // 09-25
    [1.0133, 1.0521, 1.0086, 1.0488], // 09-26
    [1.0493, 1.0622, 1.0432, 1.0569], // 09-27
    [1.0555, 1.1231, 1.0489, 1.1181], // 09-30
    [1.1169, 1.1241, 1.1100, 1.1176], // 10-08
    [1.1208, 1.1280, 1.0324, 1.0368], // 10-09
    [1.0417, 1.0781, 1.0379, 1.0745], // 10-10
    [1.0738, 1.0806, 1.0576, 1.0601], // 10-11
    [1.0641, 1.0934, 1.0581, 1.0885], // 10-14
    [1.0893, 1.0956, 1.0580, 1.0637], // 10-15 (T0)
    [1.0613, 1.0826, 1.0583, 1.0785], // 10-16 (D1, idx 13)
    [1.0835, 1.0904, 1.0581, 1.0610], // 10-17 (D2, idx 14)
    [1.0581, 1.0746, 1.0539, 1.0682], // 10-18 (D3, idx 15)
    [1.0619, 1.0649, 1.0559, 1.0621], // 10-21
    [1.0655, 1.0726, 1.0605, 1.0677], // 10-22
    [1.0691, 1.0746, 1.0619, 1.0678], // 10-23
    [1.0675, 1.0743, 1.0576, 1.0614], // 10-24
    [1.0670, 1.0697, 1.0540, 1.0608]  // 10-25
  ];

  var WIN_START_IDX = 13; // 3-day MtM spotlight sits at indices 13, 14, 15 in both 21-bar tapes

  function buildReal21Candles(data) {
    var kw = null;
    if (data && data.second_half_gating_real && Array.isArray(data.second_half_gating_real.episodes)) {
      var eps = data.second_half_gating_real.episodes;
      for (var i = 0; i < eps.length; i++) {
        if (eps[i] && eps[i].id === 'ep5_2024sep_breakthrough' && eps[i].kline_window) {
          kw = eps[i].kline_window;
          break;
        }
      }
    }
    var out = PRE_2_REAL.slice();
    if (kw && Array.isArray(kw.c_880) && kw.c_880.length >= 19) {
      var scale = 3.502051 / (kw.c_880[10] || 1.0637);
      for (var j = 0; j < 19; j++) {
        out.push({
          o: kw.o_880[j] * scale,
          h: kw.h_880[j] * scale,
          l: kw.l_880[j] * scale,
          c: kw.c_880[j] * scale
        });
      }
      return out;
    }
    var fbScale = 3.502051 / 1.0637;
    for (var k = 0; k < FALLBACK_19_REAL_NORM.length; k++) {
      var row = FALLBACK_19_REAL_NORM[k];
      out.push({
        o: row[0] * fbScale,
        h: row[1] * fbScale,
        l: row[2] * fbScale,
        c: row[3] * fbScale
      });
    }
    return out;
  }

  function buildTextbook21Candles() {
    var gen = typeof root.genBrownianCandles === 'function' ? root.genBrownianCandles : null;
    var pre, mid, post;
    if (gen) {
      pre = gen(13, { start: 3.22, end: 3.5000, vol: 0.015, seed: 38041 });
      mid = gen(3, {
        start: 3.5000,
        vol: 0.010,
        seed: 38049,
        shocks: [
          { idx: 0, ret: 0.0050 },
          { idx: 1, ret: -0.0300 },
          { idx: 2, ret: 0.0100 }
        ]
      });
      // Pin exact textbook closes while keeping Brownian-bridge intraday open/wicks
      mid[0].c = 3.5175;
      mid[0].h = Math.max(mid[0].h, mid[0].o, mid[0].c) + 0.004;
      mid[0].l = Math.min(mid[0].l, mid[0].o, mid[0].c);
      mid[1].o = 3.5120;
      mid[1].c = 3.4120;
      mid[1].h = Math.max(mid[1].h, mid[1].o, mid[1].c);
      mid[1].l = Math.min(mid[1].l, mid[1].o, mid[1].c) - 0.006;
      mid[2].o = 3.4160;
      mid[2].c = 3.4461;
      mid[2].h = Math.max(mid[2].h, mid[2].o, mid[2].c) + 0.004;
      mid[2].l = Math.min(mid[2].l, mid[2].o, mid[2].c);

      post = gen(5, { start: 3.4461, end: 3.4950, vol: 0.012, seed: 38042 });
      return pre.concat(mid).concat(post);
    }
    // Minimal deterministic fallback if genBrownianCandles is unavailable
    var arr = [];
    var p = 3.22;
    for (var i = 0; i < 13; i++) {
      var np = lerp(3.22, 3.50, (i + 1) / 13);
      arr.push({ o: p, h: Math.max(p, np) + 0.018, l: Math.min(p, np) - 0.015, c: np });
      p = np;
    }
    arr.push({ o: 3.5000, h: 3.5260, l: 3.4920, c: 3.5175 });
    arr.push({ o: 3.5120, h: 3.5200, l: 3.3960, c: 3.4120 });
    arr.push({ o: 3.4160, h: 3.4600, l: 3.4040, c: 3.4461 });
    p = 3.4461;
    for (var j = 0; j < 5; j++) {
      var nj = lerp(3.4461, 3.495, (j + 1) / 5);
      arr.push({ o: p, h: Math.max(p, nj) + 0.014, l: Math.min(p, nj) - 0.012, c: nj });
      p = nj;
    }
    return arr;
  }

  function mergeRealDays(data) {
    var src = (data && data.ledger_3day_real && Array.isArray(data.ledger_3day_real.days) && data.ledger_3day_real.days.length >= 3)
      ? data.ledger_3day_real.days
      : null;
    var out = [];
    for (var i = 0; i < 3; i++) {
      var base = REAL_DEFAULTS[i];
      var s = src ? src[i] : null;
      var gross = (s && typeof s.gross_ret_pct === 'number') ? s.gross_ret_pct : base.grossPct;
      var costBps = (s && typeof s.cost_bps === 'number') ? s.cost_bps : base.costBps;
      var net = (s && typeof s.net_ret_pct === 'number') ? s.net_ret_pct : base.netPct;
      var eq = (s && typeof s.end_equity_rmb === 'number') ? s.end_equity_rmb : base.eq;
      var xFut = (s && typeof s.x_fut === 'number') ? s.x_fut : base.xFut;
      var xPut = (s && typeof s.x_put === 'number') ? s.x_put : base.xPut;
      var marginPct = (s && typeof s.margin_pct === 'number') ? s.margin_pct : base.marginPct;
      var costRmb = (s && typeof s.cost_rmb === 'number') ? s.cost_rmb : base.costRmb;
      var fullDate = (s && s.date) ? String(s.date) : base.fullDate;
      var shortDate = fullDate.length >= 10 ? fullDate.slice(5) : fullDate;
      var spotPct = base.spotPct;
      var futPct = base.futPct;
      var putPct = gross - spotPct - futPct;
      out.push({
        date: shortDate,
        fullDate: fullDate,
        tag: base.tag,
        spotPct: spotPct,
        futPct: futPct,
        putPct: putPct,
        grossPct: gross,
        rollBps: 0.0,
        rebalBps: costBps,
        costBps: costBps,
        costRmb: costRmb,
        netPct: net,
        eq: eq,
        xFut: xFut,
        xPut: xPut,
        marginPct: marginPct,
        posExpr: '(' + xFut.toFixed(2) + ',+' + xPut.toFixed(2) + ')',
        isRoll: false
      });
    }
    return out;
  }

  function drawFrictionChip(ctx, x, y, w, h, alpha) {
    if (alpha <= 0.01 || h <= 0.5) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = 'rgba(38,166,154,0.28)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = C.ivory;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(x, y, w, h);
    ctx.beginPath();
    ctx.strokeStyle = C.down;
    ctx.lineWidth = 1.0;
    ctx.moveTo(x + 2, y + h - 1);
    ctx.lineTo(x + w - 2, y + 1);
    ctx.stroke();
    ctx.restore();
  }

  function drawGlowingDropBlock(ctx, x, y, w, h, color, alpha, glow) {
    if (alpha <= 0.01 || w <= 0.5 || h <= 0.5) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    if (glow) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
    }
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  root.SCENE_STUDIO['w-mtm-ledger-3day'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var realDays = mergeRealDays(data);
    var realCandles21 = buildReal21Candles(data);
    var tbCandles21 = buildTextbook21Candles();

    var ww = 720;
    var wh = 420;
    var keyframes = [
      { p: 0.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.0 },
      { p: 1.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.0 }
    ];

    var PRICE_MIN = 3.06;
    var PRICE_MAX = 3.76;
    var EQ_MIN = 97500000;
    var EQ_MAX = 102300000;
    var WF_MIN = -3.60;
    var WF_MAX = 2.65;

    return root.createStudioStage(el, {
      title: '三日盯市台账',
      height: wh,
      duration: 12.0,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Timeline choreography (ZERO blank waterfall void across entire [0..1]):
        //   0.00..0.39 : Pass 1 — Textbook 3-day ledger (D1: 0.02..0.14, D2: 0.13..0.27, D3: 0.26..0.39)
        //   0.39..0.46 : Crisp Manim Morph — 21 GBM+Textbook K-lines morph into 21 REAL 510880 OHLC candles
        //   0.46..0.88 : Pass 2 — Real 2024-10-16..18 ledger (10-16: 0.46..0.58, 10-17: 0.53..0.72, 10-18: 0.70..0.88)
        //                -> At Frame 2 (p = 0.55): morph is 100% done, 2024-10-16 waterfall is populated & locking in,
        //                   and 2024-10-17 drop beam is launching!
        //   0.88..1.00 : Hold frame
        var morphRaw = seg(p, 0.39, 0.46);
        var morph = easeInOutCubic(morphRaw);
        var isRealPass = p >= 0.46;
        var inMorph = p >= 0.39 && p < 0.46;

        var dayProg = [0, 0, 0];
        var activeDay = 0;
        var clockPhase = 0; // 0: 结算, 1: 展期, 2: 调仓

        if (!isRealPass && !inMorph) {
          dayProg[0] = seg(p, 0.02, 0.14);
          dayProg[1] = seg(p, 0.13, 0.27);
          dayProg[2] = seg(p, 0.26, 0.39);
          if (p < 0.14) activeDay = 0;
          else if (p < 0.27) activeDay = 1;
          else activeDay = 2;
        } else if (inMorph) {
          dayProg[0] = 1;
          dayProg[1] = 1;
          dayProg[2] = 1;
          activeDay = 2;
        } else {
          dayProg[0] = seg(p, 0.46, 0.58);
          dayProg[1] = seg(p, 0.53, 0.72);
          dayProg[2] = seg(p, 0.70, 0.88);
          if (p < 0.58) activeDay = 0;
          else if (p < 0.72) activeDay = 1;
          else activeDay = 2;
        }

        var actDP = dayProg[activeDay];
        if (actDP < 0.52) clockPhase = 0;
        else if (actDP < 0.72) clockPhase = 1;
        else clockPhase = 2;

        // Documentary Subtitle Updates
        if (st && typeof st.setSubtitle === 'function') {
          if (!isRealPass && !inMorph) {
            if (activeDay === 0) {
              st.setSubtitle('教材算例 第 1 日（常态）：现货 $+0.50\\%$、期/权合计 $-0.15\\%$ 得 $R^{\\text{gross}}=+0.35\\%$，零换手摩擦，净值升至 $100,350,000.00$ 元。');
            } else if (activeDay === 1) {
              st.setSubtitle('教材算例 第 2 日（暴跌加仓）：现货跌 $-3.00\\%$，期货 $+0.70\\%$ 与期权 $+0.25\\%$ 托底至 $-2.05\\%$，扣 $0.35\\text{ bps}$ 调仓费得 $98,289,312.75$ 元。');
            } else {
              st.setSubtitle('教材算例 第 3 日（$T-5$ 展期）：毛收益 $+0.40\\%$ 依次扣除 $0.70\\text{ bps}$ 展期归零与 $0.525\\text{ bps}$ 新建仓费，终值 $98,670,429.56$ 元。');
            }
          } else if (inMorph) {
            st.setSubtitle('切换至 510880 真实样本外行情（2024-09-20 至 10-25，锁定 10-16..18 三日窗）：同一套三步时钟与恒等式 $R^{\\text{net}} = R^{\\text{gross}} - C^{\\text{total}}$。');
          } else if (activeDay === 0) {
            st.setSubtitle('实盘 2024-10-16：510880 涨 $+1.39\\%$，$R^{\\text{gross}}=+1.415\\%$ 扣 $0.624\\text{ bps}$（$6,241.48$ 元），净值 $101,408,732.07$ 元。');
          } else if (activeDay === 1) {
            st.setSubtitle('实盘 2024-10-17：现货跌 $-1.63\\%$，空头期货 $+0.71\\%$ 与看跌期权 $+0.14\\%$ 对冲护航，扣 $0.632\\text{ bps}$ 后净值 $100,609,201.73$ 元。');
          } else {
            st.setSubtitle('实盘 2024-10-18：滞回带锁死零换手（$C^{\\text{total}}=0$），净收益 $+0.2246\\%$，三日终值精确结算 $100,835,143.06$ 元。');
          }
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, ww, wh, keyframes, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // -----------------------------------------------------------------
        // 2-Pane TradingView Geometry (zoom = 1.0, full axes from t = 0, 720x420 world)
        //   Top-Left K-Line Pane: 21 tight candles in 441px (stepX=21, bodyW=15.54 = 0.74*stepX)
        //   Top-Right Equity Sub-Pane: 158px open axis for V_0 -> V_3
        //   Bottom Aligned Waterfall Pane: 3 expanded daily waterfall columns (3 * 190 = 570px)
        // -----------------------------------------------------------------
        var padL = 48;
        var kPane = { x: padL, y: 38, w: 441, h: 136 };      // 48..489 (21 * 21 = 441)
        var eqPane = { x: 536, y: 38, w: 158, h: 136 };      // 536..694
        var anchorW = 76;
        var colW = 190;
        var colAreaX = padL + anchorW;                       // 124
        var colAreaW = colW * 3;                             // 570 -> right edge 694
        var botPane = { x: padL, y: 216, w: anchorW + colAreaW, h: 156 }; // 48..694

        function priceToY(val) {
          var ratio = (val - PRICE_MIN) / (PRICE_MAX - PRICE_MIN);
          return kPane.y + kPane.h - ratio * kPane.h;
        }
        function eqToY(val) {
          var ratio = (val - EQ_MIN) / (EQ_MAX - EQ_MIN);
          return eqPane.y + eqPane.h - ratio * eqPane.h;
        }
        function wfToY(pctVal) {
          var ratio = (pctVal - WF_MIN) / (WF_MAX - WF_MIN);
          return botPane.y + botPane.h - ratio * botPane.h;
        }
        function dayCenterX(d) {
          return colAreaX + (d + 0.5) * colW;
        }
        var t0X = padL + anchorW * 0.5; // 96

        // Rolling equity counter value
        var activeItems = isRealPass ? realDays : TEXTBOOK_DAYS;
        var curEq = 100000000.00;
        if (inMorph) {
          curEq = lerp(TEXTBOOK_DAYS[2].eq, 100000000.00, easeInOutCubic(morphRaw));
        } else {
          var prevEq = activeDay === 0 ? 100000000.00 : activeItems[activeDay - 1].eq;
          var eqT = easeOutCubic(seg(dayProg[activeDay], 0.55, 0.96));
          curEq = lerp(prevEq, activeItems[activeDay].eq, eqT);
        }

        // -----------------------------------------------------------------
        // 1. Flat TradingView Terminal Header Strip (ZERO PPT card borders)
        //    Right-most equity counter anchored at x = 640 (>= 42px LEFT of
        //    the top-right 28px || pause button at x = 682..710!).
        // -----------------------------------------------------------------
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, 30);
        ctx.lineTo(694, 30);
        ctx.stroke();

        drawTag(ctx, '510880', padL, 16, { size: 12.5, mono: true, color: C.ivory, align: 'left' });
        if (morph < 0.99) {
          drawTag(ctx, '教材算例', padL + 56, 16, {
            size: 11, color: C.spot, align: 'left', alpha: 1 - morph
          });
        }
        if (morph > 0.01) {
          drawTag(ctx, '2024实盘', padL + 56, 16, {
            size: 11, color: C.fut, align: 'left', alpha: morph
          });
        }

        // Minimal 3-step settlement clock pulse: 结算 → 展期 → 调仓
        var stepLabels = ['结算', '展期', '调仓'];
        var stepX0 = 224;
        for (var si = 0; si < 3; si++) {
          var sx = stepX0 + si * 54;
          var isLit = !inMorph && (clockPhase === si);
          var isPassed = !inMorph && (clockPhase > si);
          var dotCol = isLit ? (si === 0 ? C.spot : (si === 1 ? C.put : C.fut))
            : (isPassed ? C.ivory : C.muted);
          ctx.save();
          if (isLit) {
            ctx.shadowColor = dotCol;
            ctx.shadowBlur = 7;
          }
          ctx.fillStyle = dotCol;
          ctx.beginPath();
          ctx.arc(sx, 16, isLit ? 3.5 : 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          drawTag(ctx, stepLabels[si], sx + 7, 16, {
            size: 10.5,
            color: isLit ? C.ivory : (isPassed ? C.text : C.muted),
            weight: isLit ? 'bold' : 'normal',
            align: 'left'
          });
          if (si < 2) {
            drawTag(ctx, '→', sx + 36, 16, { size: 10, color: C.muted, weight: 'normal', align: 'center' });
          }
        }

        // Rolling 100M RMB Account Equity Counter (>= 42px left of || pause icon)
        drawTag(ctx, fmtRmb(curEq) + ' 元', 640, 16, {
          size: 13.0,
          mono: true,
          color: C.ivory,
          align: 'right',
          glow: 'rgba(247,183,49,0.55)',
          glowBlur: 6
        });
        ctx.restore();

        // -----------------------------------------------------------------
        // 2. Always-Visible 2-Pane Axes, Grids & Microscope Funnel
        // -----------------------------------------------------------------
        ctx.save();
        // Top-Left K-Line Y-grid & ticks (3.10..3.74)
        var priceTicks = [3.10, 3.26, 3.42, 3.58, 3.74];
        for (var pt = 0; pt < priceTicks.length; pt++) {
          var pv = priceTicks[pt];
          var py = priceToY(pv);
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(kPane.x, py);
          ctx.lineTo(kPane.x + kPane.w, py);
          ctx.stroke();
          drawTag(ctx, pv.toFixed(2), kPane.x - 6, py, {
            size: 9.5, mono: true, color: C.title, weight: 'normal', align: 'right'
          });
        }

        // Top-Right Equity Sub-Pane Y-grid & ticks (0.98亿..1.02亿)
        var eqTicks = [
          { v: 98000000, lbl: '0.98亿' },
          { v: 100000000, lbl: '1.00亿' },
          { v: 102000000, lbl: '1.02亿' }
        ];
        for (var et = 0; et < eqTicks.length; et++) {
          var ey = eqToY(eqTicks[et].v);
          var isBaseEq = eqTicks[et].v === 100000000;
          ctx.strokeStyle = isBaseEq ? 'rgba(248,250,252,0.22)' : C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(eqPane.x, ey);
          ctx.lineTo(eqPane.x + eqPane.w, ey);
          ctx.stroke();
          drawTag(ctx, eqTicks[et].lbl, eqPane.x - 5, ey, {
            size: 9.2,
            mono: true,
            color: isBaseEq ? C.ivory : C.muted,
            weight: isBaseEq ? 'bold' : 'normal',
            align: 'right'
          });
        }

        // Bottom Waterfall Pane Y-grid & ticks (-3%..+2.0%)
        var wfTicks = [2.0, 1.0, 0.0, -1.0, -2.0, -3.0];
        for (var wt = 0; wt < wfTicks.length; wt++) {
          var wv = wfTicks[wt];
          var wy = wfToY(wv);
          var isZero = Math.abs(wv) < 1e-6;
          ctx.strokeStyle = isZero ? 'rgba(248,250,252,0.34)' : C.grid;
          ctx.lineWidth = isZero ? 1.2 : 1.0;
          ctx.beginPath();
          ctx.moveTo(botPane.x, wy);
          ctx.lineTo(botPane.x + botPane.w, wy);
          ctx.stroke();
          drawTag(ctx, (wv > 0 ? '+' : '') + wv.toFixed(1) + '%', botPane.x - 6, wy, {
            size: 9.5,
            mono: true,
            color: isZero ? C.ivory : C.title,
            weight: isZero ? 'bold' : 'normal',
            align: 'right'
          });
        }

        // Vertical column dividers in Bottom Waterfall Pane
        ctx.strokeStyle = 'rgba(148,163,184,0.12)';
        ctx.setLineDash([2, 4]);
        for (var sep = 0; sep <= 3; sep++) {
          var sxLine = colAreaX + sep * colW;
          ctx.beginPath();
          ctx.moveTo(sxLine, botPane.y);
          ctx.lineTo(sxLine, botPane.y + botPane.h);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Clean L-shaped open axes for all panes (no boxed PPT cards)
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(kPane.x, kPane.y);
        ctx.lineTo(kPane.x, kPane.y + kPane.h);
        ctx.lineTo(kPane.x + kPane.w, kPane.y + kPane.h);
        ctx.moveTo(eqPane.x, eqPane.y);
        ctx.lineTo(eqPane.x, eqPane.y + eqPane.h);
        ctx.lineTo(eqPane.x + eqPane.w, eqPane.y + eqPane.h);
        ctx.moveTo(botPane.x, botPane.y);
        ctx.lineTo(botPane.x, botPane.y + botPane.h);
        ctx.lineTo(botPane.x + botPane.w, botPane.y + botPane.h);
        ctx.stroke();

        // Active day spotlight column in bottom waterfall pane
        if (!inMorph) {
          ctx.fillStyle = 'rgba(247,183,49,0.035)';
          ctx.fillRect(colAreaX + activeDay * colW, botPane.y, colW, botPane.h);
        }
        ctx.restore();

        // -----------------------------------------------------------------
        // 3. Top-Left Pane: 21 Tight Shoulder-to-Shoulder 510880 TV K-Lines
        // -----------------------------------------------------------------
        var morphed21 = [];
        for (var ci = 0; ci < 21; ci++) {
          var cA = tbCandles21[ci];
          var cB = realCandles21[ci];
          morphed21.push({
            o: lerp(cA.o, cB.o, morph),
            h: lerp(cA.h, cB.h, morph),
            l: lerp(cA.l, cB.l, morph),
            c: lerp(cA.c, cB.c, morph)
          });
        }

        // 3-Day Spotlight Window Band on the 21-candle TV chart (indices 13..15)
        var kStep = kPane.w / 21; // 22.0px
        var winLeftX = kPane.x + WIN_START_IDX * kStep;
        var winRightX = kPane.x + (WIN_START_IDX + 3) * kStep;

        ctx.save();
        // Translucent microscope funnel expanding from 3-day TV window -> 3 bottom waterfall cols
        var funnelGrad = ctx.createLinearGradient(0, kPane.y + kPane.h, 0, botPane.y);
        funnelGrad.addColorStop(0, 'rgba(247,183,49,0.12)');
        funnelGrad.addColorStop(1, 'rgba(247,183,49,0.02)');
        ctx.fillStyle = funnelGrad;
        ctx.beginPath();
        ctx.moveTo(winLeftX, kPane.y + kPane.h);
        ctx.lineTo(winRightX, kPane.y + kPane.h);
        ctx.lineTo(colAreaX + colAreaW, botPane.y);
        ctx.lineTo(colAreaX, botPane.y);
        ctx.closePath();
        ctx.fill();

        // Subtle spotlight zone behind indices 13..15
        ctx.fillStyle = 'rgba(247,183,49,0.08)';
        ctx.fillRect(winLeftX, kPane.y, winRightX - winLeftX, kPane.h);
        ctx.strokeStyle = 'rgba(247,183,49,0.45)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(winLeftX, kPane.y);
        ctx.lineTo(winLeftX, kPane.y + kPane.h);
        ctx.moveTo(winRightX, kPane.y);
        ctx.lineTo(winRightX, kPane.y + kPane.h);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Draw all 21 tight TradingView candles via window.drawTVCandles (bodyW = 0.74 * stepX)
        var tvMeta = null;
        if (typeof root.drawTVCandles === 'function') {
          tvMeta = root.drawTVCandles(ctx, morphed21, kPane.x, kPane.y, kPane.w, kPane.h, {
            minPrice: PRICE_MIN,
            maxPrice: PRICE_MAX,
            gridLines: 0,
            upColor: C.up,
            downColor: C.down,
            highlightIdx: inMorph ? [13, 14, 15] : (WIN_START_IDX + activeDay),
            highlightColor: 'rgba(247,183,49,0.18)'
          });
        }

        var kPriceToY = (tvMeta && typeof tvMeta.priceToY === 'function') ? tvMeta.priceToY : priceToY;
        var kIdxToX = (tvMeta && typeof tvMeta.idxToX === 'function')
          ? tvMeta.idxToX
          : function (idx) { return kPane.x + (idx + 0.5) * kStep; };

        // Top bracket micro-tag above indices 13..15 (0-4 chars)
        drawTag(ctx, '3日盯市', (winLeftX + winRightX) * 0.5, kPane.y + 9, {
          size: 9.5, color: C.spot, align: 'center'
        });

        // Top-Left K-line date ticks directly below kPane (y = 183)
        var kDateY = kPane.y + kPane.h + 9;
        var kTickDefs = [
          { idx: 0, tb: 'T-13', rl: '09-20', col: C.muted },
          { idx: 7, tb: 'T-6', rl: '10-08', col: C.muted },
          { idx: 14, tb: 'D1..D3', rl: '10-16..18', col: C.spot },
          { idx: 20, tb: 'T+5', rl: '10-25', col: C.muted }
        ];
        for (var kt = 0; kt < kTickDefs.length; kt++) {
          var td = kTickDefs[kt];
          var tx = kIdxToX(td.idx);
          if (morph < 0.99) {
            drawTag(ctx, td.tb, tx, kDateY, {
              size: 9.0, mono: true, color: td.col, weight: td.idx === 14 ? 'bold' : 'normal',
              align: 'center', alpha: 1 - morph
            });
          }
          if (morph > 0.01) {
            drawTag(ctx, td.rl, tx, kDateY, {
              size: 9.0, mono: true, color: td.col, weight: td.idx === 14 ? 'bold' : 'normal',
              align: 'center', alpha: morph
            });
          }
        }

        // -----------------------------------------------------------------
        // 4. Top-Right Open Sub-Pane: Glowing Ivory 3-Day Equity Curve V_0..V_3
        // -----------------------------------------------------------------
        drawTag(ctx, '净值曲线', eqPane.x + eqPane.w - 2, eqPane.y + 8, {
          size: 9.5, color: C.title, align: 'right'
        });

        function eqX(stepIdx) {
          return eqPane.x + 14 + (stepIdx / 3) * (eqPane.w - 28);
        }

        var eqNodes = [{ x: eqX(0), y: eqToY(100000000), v: 100000000, reached: 1 }];
        for (var ei = 0; ei < 3; ei++) {
          var reach = inMorph ? (1 - morph) : easeOutCubic(seg(dayProg[ei], 0.58, 0.96));
          var eqVal = isRealPass ? realDays[ei].eq : TEXTBOOK_DAYS[ei].eq;
          eqNodes.push({
            x: eqX(ei + 1),
            y: eqToY(eqVal),
            v: eqVal,
            reached: reach
          });
        }

        ctx.save();
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = 2.2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.shadowColor = C.spot;
        ctx.shadowBlur = 6;
        for (var en = 1; en < eqNodes.length; en++) {
          var rProg = eqNodes[en].reached;
          if (rProg <= 0.01) continue;
          var p0 = eqNodes[en - 1];
          var p1 = eqNodes[en];
          ctx.save();
          if (inMorph) ctx.globalAlpha *= (1 - morph);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(lerp(p0.x, p1.x, rProg), lerp(p0.y, p1.y, rProg));
          ctx.stroke();
          ctx.restore();
        }
        var lastVisibleNode = eqNodes[0];
        for (var ed = 0; ed < eqNodes.length; ed++) {
          var nd = eqNodes[ed];
          if (ed > 0 && nd.reached < 0.85) continue;
          lastVisibleNode = nd;
          ctx.save();
          if (ed > 0 && inMorph) ctx.globalAlpha *= (1 - morph);
          ctx.fillStyle = C.ivory;
          ctx.beginPath();
          ctx.arc(nd.x, nd.y, ed === 0 ? 3.0 : 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();

        // Compact value readout at active equity node (in 亿), strictly 14px ABOVE peak dot
        if (!inMorph && lastVisibleNode) {
          var yiStr = (lastVisibleNode.v / 100000000).toFixed(3) + '亿';
          var nLblY = clamp(lastVisibleNode.y - 14, eqPane.y + 6, eqPane.y + eqPane.h - 10);
          drawTag(ctx, yiStr, clamp(lastVisibleNode.x, eqPane.x + 26, eqPane.x + eqPane.w - 22), nLblY, {
            size: 9.2, mono: true, color: C.spot, align: 'center'
          });
        }

        // Top-right X-ticks (0, 1, 2, 3)
        var eqTickLblsTb = ['T0', 'D1', 'D2', 'D3'];
        var eqTickLblsRl = ['15', '16', '17', '18'];
        for (var exi = 0; exi < 4; exi++) {
          if (morph < 0.99) {
            drawTag(ctx, eqTickLblsTb[exi], eqX(exi), kDateY, {
              size: 9.0, mono: true, color: C.muted, weight: 'normal', align: 'center', alpha: 1 - morph
            });
          }
          if (morph > 0.01) {
            drawTag(ctx, eqTickLblsRl[exi], eqX(exi), kDateY, {
              size: 9.0, mono: true, color: C.muted, weight: 'normal', align: 'center', alpha: morph
            });
          }
        }

        // -----------------------------------------------------------------
        // 5. Mid Bridge Strip (y = 194..214): Legend Micro-Tags + Identity Formula
        // -----------------------------------------------------------------
        var bridgeY = 203;
        var legendItems = [
          { lbl: '现货', col: C.spot },
          { lbl: '期货', col: C.fut },
          { lbl: '期权', col: C.put },
          { lbl: '摩擦', col: C.ivory, chip: true },
          { lbl: '净收益', col: C.up, dual: true }
        ];
        var legX = padL + 2;
        for (var li = 0; li < legendItems.length; li++) {
          var lg = legendItems[li];
          ctx.save();
          if (lg.chip) {
            drawFrictionChip(ctx, legX, bridgeY - 4, 9, 8, 1);
          } else if (lg.dual) {
            ctx.fillStyle = C.up;
            ctx.fillRect(legX, bridgeY - 4, 4.5, 8);
            ctx.fillStyle = C.down;
            ctx.fillRect(legX + 4.5, bridgeY - 4, 4.5, 8);
          } else {
            ctx.fillStyle = lg.col;
            ctx.fillRect(legX, bridgeY - 4, 9, 8);
          }
          ctx.restore();
          drawTag(ctx, lg.lbl, legX + 13, bridgeY, {
            size: 9.5, color: C.title, weight: 'normal', align: 'left'
          });
          legX += lg.lbl.length * 10 + 26;
        }

        drawMathSafe(ctx, 'R^{\\text{net}} = R^{\\text{gross}} - C^{\\text{total}}', 694, bridgeY, {
          size: 11.5,
          color: C.ivory,
          weight: 'bold',
          align: 'right',
          baseline: 'middle',
          mathMode: true
        });

        // -----------------------------------------------------------------
        // 6. Bottom Aligned Pane: Stacked Waterfall Bars + Dropping PnL Blocks
        // -----------------------------------------------------------------
        var yZero = wfToY(0);

        drawTag(ctx, '瀑布核算', t0X, botPane.y + 18, {
          size: 10, color: C.title, align: 'center'
        });
        drawMathSafe(ctx, 'V_0=1.00\\text{亿}', t0X, yZero - 14, {
          size: 9.5, color: C.ivory, align: 'center', baseline: 'middle', mathMode: true
        });
        drawMathSafe(ctx, '0\\%', t0X, yZero + 12, {
          size: 9.5, color: C.muted, align: 'center', baseline: 'middle', mathMode: true
        });

        var wfAlpha = inMorph ? lerp(1.0, 0.28, easeInOutCubic(morphRaw)) : 1.0;

        if (wfAlpha > 0.02) {
          for (var d = 0; d < 3; d++) {
            var dp = dayProg[d];
            var colX = colAreaX + d * colW;
            var it = activeItems[d];

            // Day micro-badge (0-4 chars: 常态/加仓/展期 -> 建仓/护航/静默)
            // Positioned cleanly at botPane.y + 6 (16.5px+ above +1.39% bar label)
            drawTag(ctx, it.tag, colX + 10, botPane.y + 6, {
              size: 9.5,
              color: isRealPass ? C.fut : (it.isRoll ? C.put : C.title),
              align: 'left',
              alpha: wfAlpha * (dp > 0.01 ? 0.95 : 0.45)
            });

            if (dp <= 0.01) continue;

            // Source coordinates on the tight 21-candle TV chart (indices 13, 14, 15)
            var srcIdx = WIN_START_IDX + d;
            var kSrcX = kIdxToX(srcIdx);
            var kSrcY = kPriceToY(morphed21[srcIdx].c);

            // Sub-bar x-positions inside 190px column
            var xSpot = colX + 16;
            var wSpot = 26;
            var xFut = colX + 48;
            var wFut = 24;
            var xPut = colX + 78;
            var wPut = 24;
            var xCost = colX + 108;
            var wCost = 16;
            var xNet = colX + 132;
            var wNet = 28;

            var lvl0 = 0.0;
            var lvl1 = it.spotPct;
            var lvl2 = lvl1 + it.futPct;
            var lvl3 = it.grossPct;
            var lvlNet = it.netPct;

            var yL0 = wfToY(lvl0);
            var yL1 = wfToY(lvl1);
            var yL2 = wfToY(lvl2);
            var yL3 = wfToY(lvl3);
            var yNet = wfToY(lvlNet);

            var pSpotDrop = easeOutCubic(seg(dp, 0.12, 0.36));
            var pFutDrop = easeOutCubic(seg(dp, 0.28, 0.50));
            var pPutDrop = easeOutCubic(seg(dp, 0.42, 0.62));
            var pCostPeel = easeOutCubic(seg(dp, 0.58, 0.78));
            var pNetLock = easeOutCubic(seg(dp, 0.70, 0.94));

            // Glowing drop guide beam from K-line close (kSrcX, kSrcY) -> waterfall column center
            var beamAlpha = (dp > 0.10 && dp < 0.72 && !inMorph)
              ? Math.sin(clamp01((dp - 0.10) / 0.62) * Math.PI) * 0.55
              : 0;
            if (beamAlpha > 0.02) {
              var dstMidX = colX + colW * 0.36;
              ctx.save();
              ctx.globalAlpha = beamAlpha * wfAlpha;
              var grad = ctx.createLinearGradient(kSrcX, kSrcY, dstMidX, yZero);
              grad.addColorStop(0, C.spot);
              grad.addColorStop(0.55, C.fut);
              grad.addColorStop(1, 'rgba(56,189,248,0)');
              ctx.strokeStyle = grad;
              ctx.lineWidth = 1.8;
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              ctx.moveTo(kSrcX, kSrcY);
              ctx.quadraticCurveTo(kSrcX, botPane.y - 6, dstMidX, yZero);
              ctx.stroke();
              ctx.restore();
            }

            // 1) Spot PnL Block physically dropping from K-line close into [yL0..yL1]
            if (pSpotDrop > 0.01) {
              var spotTop = Math.min(yL0, yL1);
              var spotH = Math.max(2, Math.abs(yL1 - yL0));
              var curSpotX = lerp(kSrcX - wSpot * 0.5, xSpot, pSpotDrop);
              var curSpotY = lerp(kSrcY - spotH * 0.5, spotTop, pSpotDrop);
              drawGlowingDropBlock(ctx, curSpotX, curSpotY, wSpot, spotH, C.spot, wfAlpha * 0.88, pSpotDrop < 0.98);
              if (pSpotDrop > 0.85) {
                var spLblY = lvl1 >= 0 ? (spotTop - 9) : (spotTop + spotH + 9);
                spLblY = clamp(spLblY, botPane.y + 9, botPane.y + botPane.h - 8);
                drawMathSafe(ctx, (lvl1 >= 0 ? '+' : '') + lvl1.toFixed(2) + '\\%', xSpot + wSpot * 0.5, spLblY, {
                  size: 8.5, color: C.spot, align: 'center', baseline: 'middle', mathMode: true,
                  alpha: wfAlpha * seg(pSpotDrop, 0.85, 1.0)
                });
              }
            }

            // 2) Futures Hedge Block dropping & stacking from Spot tip [yL1..yL2]
            if (pFutDrop > 0.01) {
              var futTop = Math.min(yL1, yL2);
              var futH = Math.max(2.5, Math.abs(yL2 - yL1));
              var curFutX = lerp(kSrcX - wFut * 0.5, xFut, pFutDrop);
              var curFutY = lerp(kSrcY - futH * 0.5, futTop, pFutDrop);
              drawGlowingDropBlock(ctx, curFutX, curFutY, wFut, futH, C.fut, wfAlpha * 0.90, pFutDrop < 0.98);

              if (pFutDrop > 0.75) {
                ctx.save();
                ctx.globalAlpha = wfAlpha * seg(pFutDrop, 0.75, 1.0) * 0.55;
                ctx.strokeStyle = C.whiteDash;
                ctx.setLineDash([2, 2]);
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(xSpot + wSpot, yL1);
                ctx.lineTo(xFut, yL1);
                ctx.stroke();
                ctx.restore();
              }
              if (pFutDrop > 0.85 && Math.abs(it.futPct) >= 0.02) {
                var fuLblY = it.futPct >= 0 ? (futTop - 9) : (futTop + futH + 9);
                fuLblY = clamp(fuLblY, botPane.y + 9, botPane.y + botPane.h - 8);
                drawMathSafe(ctx, (it.futPct >= 0 ? '+' : '') + it.futPct.toFixed(2), xFut + wFut * 0.5, fuLblY, {
                  size: 8.5, color: C.fut, align: 'center', baseline: 'middle', mathMode: true,
                  alpha: wfAlpha * seg(pFutDrop, 0.85, 1.0)
                });
              }
            }

            // 3) Put Option Hedge Block dropping & stacking from Fut tip [yL2..yL3]
            if (pPutDrop > 0.01) {
              var hasPut = Math.abs(it.putPct) >= 0.005;
              var putTop = Math.min(yL2, yL3);
              var putH = hasPut ? Math.max(2.5, Math.abs(yL3 - yL2)) : 2;
              var curPutX = lerp(kSrcX - wPut * 0.5, xPut, pPutDrop);
              var curPutY = lerp(kSrcY - putH * 0.5, putTop, pPutDrop);
              drawGlowingDropBlock(
                ctx, curPutX, curPutY, wPut, putH,
                hasPut ? C.put : 'rgba(192,132,252,0.35)',
                wfAlpha * (hasPut ? 0.92 : 0.45),
                hasPut && pPutDrop < 0.98
              );

              if (pPutDrop > 0.75) {
                ctx.save();
                ctx.globalAlpha = wfAlpha * seg(pPutDrop, 0.75, 1.0) * 0.55;
                ctx.strokeStyle = C.whiteDash;
                ctx.setLineDash([2, 2]);
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(xFut + wFut, yL2);
                ctx.lineTo(xPut, yL2);
                ctx.stroke();
                ctx.restore();
              }
              if (pPutDrop > 0.85 && hasPut) {
                var puLblY = it.putPct >= 0 ? (putTop - 9) : (putTop + putH + 9);
                puLblY = clamp(puLblY, botPane.y + 9, botPane.y + botPane.h - 8);
                drawMathSafe(ctx, (it.putPct >= 0 ? '+' : '') + it.putPct.toFixed(2), xPut + wPut * 0.5, puLblY, {
                  size: 8.5, color: C.put, align: 'center', baseline: 'middle', mathMode: true,
                  alpha: wfAlpha * seg(pPutDrop, 0.85, 1.0)
                });
              }
            }

            // 4) Friction Deduction Chip (-C^total) peeling off from R^gross
            if (pCostPeel > 0.01) {
              ctx.save();
              ctx.globalAlpha = wfAlpha * pCostPeel * 0.65;
              ctx.strokeStyle = C.whiteDash;
              ctx.setLineDash([2, 2]);
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(xPut + wPut, yL3);
              ctx.lineTo(xNet, yL3);
              ctx.stroke();
              ctx.restore();

              if (it.costBps > 0.001) {
                var peelShift = (1 - pCostPeel) * -10;
                var totalChipH = 7;
                if (it.isRoll && it.rollBps > 0 && it.rebalBps > 0) {
                  var pChip1 = easeOutCubic(seg(dp, 0.58, 0.70));
                  var pChip2 = easeOutCubic(seg(dp, 0.68, 0.80));
                  drawFrictionChip(ctx, xCost, yL3 + peelShift, wCost, 6 * pChip1, wfAlpha * pChip1);
                  if (pChip2 > 0.01) {
                    drawFrictionChip(ctx, xCost, yL3 + 7 + (1 - pChip2) * -6, wCost, 5 * pChip2, wfAlpha * pChip2);
                  }
                  totalChipH = 12;
                } else {
                  var chipH = clamp(4 + it.costBps * 5, 5, 10);
                  drawFrictionChip(ctx, xCost, yL3 + peelShift, wCost, chipH * pCostPeel, wfAlpha * pCostPeel);
                  totalChipH = chipH;
                }
                // Always place friction bps label cleanly BELOW the friction chip (matching Day 1),
                // leaving the sky ABOVE yL3 completely clear for Put (+0.25 / +0.14) labels!
                var cLblY = clamp(yL3 + totalChipH + 10, botPane.y + 10, botPane.y + botPane.h - 8);
                drawMathSafe(ctx, '-' + it.costBps.toFixed(2) + '\\text{bp}', xCost + wCost * 0.5, cLblY, {
                  size: 8.2, color: C.ivory, align: 'center', baseline: 'middle', mathMode: true,
                  alpha: wfAlpha * pCostPeel
                });
              } else if (pCostPeel > 0.6) {
                drawMathSafe(ctx, '0', xCost + wCost * 0.5, yL3 - 8, {
                  size: 8.5, color: C.muted, align: 'center', baseline: 'middle', mathMode: true,
                  alpha: wfAlpha * seg(pCostPeel, 0.6, 1.0)
                });
              }
            }

            // 5) Final Net Return Bar R^net (solid A-share red/green + crisp ivory cap)
            if (pNetLock > 0.01) {
              var netBarCol = lvlNet >= 0 ? C.up : C.down;
              var curYNet = lerp(yZero, yNet, pNetLock);
              var netTop = Math.min(yZero, curYNet);
              var netH = Math.max(2, Math.abs(curYNet - yZero));

              ctx.save();
              ctx.globalAlpha = wfAlpha;
              ctx.fillStyle = netBarCol;
              ctx.fillRect(xNet, netTop, wNet, netH);
              ctx.fillStyle = C.ivory;
              ctx.fillRect(xNet, lvlNet >= 0 ? netTop : (netTop + netH - 2), wNet, 2);
              ctx.restore();

              if (pNetLock > 0.72) {
                var nLblY = lvlNet >= 0 ? (netTop - 10) : (netTop + netH + 11);
                nLblY = clamp(nLblY, botPane.y + 10, botPane.y + botPane.h - 9);
                drawMathSafe(ctx, fmtSignedPct(lvlNet, 2), xNet + wNet * 0.5, nLblY, {
                  size: 10,
                  color: C.ivory,
                  weight: 'bold',
                  align: 'center',
                  baseline: 'middle',
                  mathMode: true,
                  alpha: wfAlpha * seg(pNetLock, 0.72, 1.0)
                });
              }
            }
          }
        }

        // -----------------------------------------------------------------
        // 7. Bottom Date Axis & Compact Position Footer (Always Visible from t = 0)
        // -----------------------------------------------------------------
        var dateY = botPane.y + botPane.h + 13;
        var posY = botPane.y + botPane.h + 30;

        if (morph < 0.99) {
          drawMathSafe(ctx, 'T_0', t0X, dateY, {
            size: 10.5, color: C.spot, align: 'center', baseline: 'middle', mathMode: true, alpha: 1 - morph
          });
          drawMathSafe(ctx, '(-0.20,+0.10)', t0X, posY, {
            size: 8.5, color: C.muted, align: 'center', baseline: 'middle', mathMode: true, alpha: 1 - morph
          });
        }
        if (morph > 0.01) {
          drawTag(ctx, '10-15', t0X, dateY, {
            size: 10, mono: true, color: C.spot, align: 'center', alpha: morph
          });
          drawMathSafe(ctx, '(-0.41,0)', t0X, posY, {
            size: 8.5, color: C.muted, align: 'center', baseline: 'middle', mathMode: true, alpha: morph
          });
        }

        for (var xi = 0; xi < 3; xi++) {
          var cxX = dayCenterX(xi);
          var isActCol = !inMorph && (xi === activeDay);
          var tbD = TEXTBOOK_DAYS[xi];
          var rlD = realDays[xi];

          if (morph < 0.99) {
            drawTag(ctx, tbD.date, cxX, dateY, {
              size: 10.5,
              color: isActCol ? C.ivory : C.title,
              weight: isActCol ? 'bold' : 'normal',
              align: 'center',
              alpha: 1 - morph
            });
            drawMathSafe(ctx, tbD.posExpr, cxX, posY, {
              size: 9.2,
              color: tbD.isRoll ? C.put : C.fut,
              align: 'center',
              baseline: 'middle',
              mathMode: true,
              alpha: (1 - morph) * (dayProg[xi] > 0.6 || inMorph ? 0.95 : 0.35)
            });
          }
          if (morph > 0.01) {
            drawTag(ctx, rlD.fullDate, cxX, dateY, {
              size: 10,
              mono: true,
              color: isActCol ? C.ivory : C.title,
              weight: isActCol ? 'bold' : 'normal',
              align: 'center',
              alpha: morph
            });
            var posStr = rlD.posExpr + '\\;\\text{保}' + rlD.marginPct.toFixed(1) + '\\%';
            drawMathSafe(ctx, posStr, cxX, posY, {
              size: 9.0,
              color: C.fut,
              align: 'center',
              baseline: 'middle',
              mathMode: true,
              alpha: morph * (dayProg[xi] > 0.6 ? 0.95 : 0.42)
            });
          }
        }

        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
