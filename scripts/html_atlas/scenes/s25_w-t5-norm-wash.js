/**
 * s25_w-t5-norm-wash.js — 事前标尺防稀释 (HTML #28)
 *
 * 2026-12-27 claude-cinema-critic 重写 (#826)：用户反馈看不懂 (1) 标尺量的是什么，
 * (2) "几个 σ" 是怎么数出来的 (r ÷ σ)，(3) 和 500 历史池抽样的关系；旧版第 4 幕有 4 个并列面板。
 * 本版原则：每幕只有一个焦点，不在场的元素降到 alpha ≤ 0.15，不画带边框的 PPT 卡片，用动作代替解释文字。
 *   Beat 1 (0.00–0.24)：在同一张 K 线上取两把尺——暴跌前的平静带凝成金尺 σ_{t−5}=2.0%（上锁），
 *                       暴跌后红尺 σ_t 胀到 8.0%。两把尺与 K 线共用价格刻度（物理上诚实）。
 *   Beat 2 (0.24–0.58)：−10.0% 的跌幅柱高度固定不变；红尺只装得下 1.25 块（被稀释），
 *                       金尺一块块叠出 1,2,3,4,5 → −5.0σ。
 *   Beat 3 (0.58–1.00)：真实情景 #28（510880 2022-10-24..28，ln 收益 −4.99%）用事前锁定的 2.09% 金尺
 *                       叠出 2.39 块 → z=−2.39σ；封装成三带信封（510880 z / 510050 z / ΔlnIV），
 *                       滑入 500 历史池的 #28 槽位，磁铁衔接后续抽样。
 * 数据：data.fhs_6scenarios_real.scenarios[idx_in_pool=28]（r5_spot=-0.049865, sigma_ex_spot=0.020855,
 *       z_spot=-2.3911, z_50=-2.6873, dlog_iv=0.1537）；缺数据时回退到同值常量。
 * Beat 1/2 的 2.0% / 8.0% / −10.0% 是教学用示意数字（−10/8=−1.25，−10/2=−5）。
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    gold: '#f7b731',
    red: '#ef5350',
    teal: '#26a69a',
    cyan: '#38bdf8',
    purple: '#a78bfa',
    muted: '#64748b',
    text: '#e2e8f0'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp01((p - a) / (b - a));
  }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }
  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
  function easeOutBack(t) {
    var x = clamp01(t);
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }
  function rgba(hex, a) {
    var h = hex.replace('#', '');
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + clamp01(a).toFixed(3) + ')';
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 12) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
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
      drawTag(ctx, expr.replace(/\\sigma/g, 'σ').replace(/[$\\{}]/g, ''), x, y, o);
    }
    ctx.restore();
  }

  function tween(ctx, prog, from, to, fn) {
    if (typeof root.tweenTransform === 'function') return root.tweenTransform(ctx, prog, from, to, fn);
    var e = easeInOutCubic(prog);
    var r = { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), w: lerp(from.w, to.w, e), h: lerp(from.h, to.h, e) };
    if (fn) fn(ctx, r, e);
    return r;
  }

  function flash(ctx, x, y, r, prog, color, sparks) {
    if (typeof root.drawImpactFlash === 'function' && prog > 0 && prog < 1) {
      root.drawImpactFlash(ctx, x, y, r, prog, { color: color, sparks: sparks || 8 });
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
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

  // 一块"标尺单元"：半透明实心块 + 卡尺端线 + 中心编号
  function drawUnitBlock(ctx, x, y, w, h, color, label, alpha, labelSize) {
    if (h <= 0.5 || alpha <= 0.001) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = rgba(color, 0.22);
    roundRect(ctx, x, y, w, h, 3);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    roundRect(ctx, x, y, w, h, 3);
    ctx.stroke();
    if (label && h >= 14) {
      drawTag(ctx, label, x + w / 2, y + h / 2, { size: labelSize || 13, color: color, mono: true });
    }
    ctx.restore();
  }

  function drawPadlock(ctx, x, y, color, alpha) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = 'rgba(15,23,42,0.9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y - 2, 2.7, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(x - 3.8, y - 1, 7.6, 5.6);
    ctx.restore();
  }

  // 竖直卡尺（无文字）
  function drawCaliper(ctx, x, yTop, yBot, color, alpha, ticks) {
    if (typeof root.drawPhysicalRuler === 'function') {
      root.drawPhysicalRuler(ctx, x, yTop, yBot, ticks || 1, { color: color, jawWidth: 9, alpha: alpha, lineWidth: 2.2 });
      return;
    }
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x + 9, yTop); ctx.lineTo(x, yTop); ctx.lineTo(x, yBot); ctx.lineTo(x + 9, yBot);
    ctx.stroke();
    ctx.restore();
  }

  // 与 math_canvas.drawTVCandles 相同的坐标映射（n > 12、带 rvBars 时）
  function chartGeom(rect, n, minP, maxP, hasRV) {
    var candleH = rect.h * (1 - (hasRV ? 0.22 : 0));
    var step = rect.w / n;
    return {
      step: step,
      bodyW: Math.max(2.5, Math.min(step * 0.74, 22)),
      py: function (v) { return rect.y + candleH - (v - minP) / (maxP - minP) * candleH; },
      ix: function (i) { return rect.x + (i + 0.5) * step; },
      rvBase: rect.y + rect.h,
      rvMaxH: rect.h * 0.22 * 0.85
    };
  }

  root.SCENE_STUDIO['w-t5-norm-wash'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    // ---------------- 真实情景 #28 ----------------
    var S28 = {
      id: 28,
      r5: -0.049865, sigma: 0.020855, z: -2.3911, z50: -2.6873, dlogIV: 0.1537,
      c0: 2.904744,
      ohlc: [
        { o: 2.906314, h: 2.917175, l: 2.829704, c: 2.844035 },
        { o: 2.851718, h: 2.868175, l: 2.812731, c: 2.824411 },
        { o: 2.843683, h: 2.85504, l: 2.791276, c: 2.805205 },
        { o: 2.815056, h: 2.829381, l: 2.806062, c: 2.817548 },
        { o: 2.819468, h: 2.831276, l: 2.752938, c: 2.763451 }
      ]
    };
    var fhs = data && data.fhs_6scenarios_real;
    if (fhs && Array.isArray(fhs.scenarios)) {
      for (var si = 0; si < fhs.scenarios.length; si++) {
        var sc = fhs.scenarios[si];
        if (sc && sc.idx_in_pool === 28) {
          if (typeof sc.r5_spot === 'number') S28.r5 = sc.r5_spot;
          if (typeof sc.sigma_ex_spot === 'number') S28.sigma = sc.sigma_ex_spot;
          if (typeof sc.z_spot === 'number') S28.z = sc.z_spot;
          if (typeof sc.z_50 === 'number') S28.z50 = sc.z_50;
          if (typeof sc.dlog_iv === 'number') S28.dlogIV = sc.dlog_iv;
          if (typeof sc.c0_spot === 'number') S28.c0 = sc.c0_spot;
          if (Array.isArray(sc.closes_spot) && sc.closes_spot.length === 5 &&
              Array.isArray(sc.opens_spot) && Array.isArray(sc.highs_spot) && Array.isArray(sc.lows_spot)) {
            S28.ohlc = [];
            for (var k = 0; k < 5; k++) {
              S28.ohlc.push({ o: sc.opens_spot[k], h: sc.highs_spot[k], l: sc.lows_spot[k], c: sc.closes_spot[k] });
            }
          }
          break;
        }
      }
    }
    var zAbs = Math.abs(S28.z);
    var zFull = Math.floor(zAbs);          // 2 块整尺
    var zFrac = zAbs - zFull;              // 0.39 块
    var s28min = Infinity, s28max = -Infinity;
    for (var q = 0; q < S28.ohlc.length; q++) {
      if (S28.ohlc[q].l < s28min) s28min = S28.ohlc[q].l;
      if (S28.ohlc[q].h > s28max) s28max = S28.ohlc[q].h;
    }
    s28max = Math.max(s28max, S28.c0);
    var s28pad = (s28max - s28min) * 0.10;
    s28min -= s28pad; s28max += s28pad;

    // ---------------- Beat 1 示意 K 线：D71..D95 平静 (σ=2.0%) + D96..D100 暴跌 −10.0% ----------------
    var calm = typeof root.genBrownianCandles === 'function'
      ? root.genBrownianCandles(25, { start: 100.0, end: 100.0, vol: 0.0045, seed: 25095 })
      : (function () {
          var a = [];
          for (var i = 0; i < 25; i++) {
            var o = 100 + 0.6 * Math.sin(i * 1.3), c = 100 + 0.6 * Math.sin(i * 1.3 + 0.9);
            if (i === 24) c = 100;
            a.push({ o: o, h: Math.max(o, c) + 0.4, l: Math.min(o, c) - 0.4, c: c });
          }
          return a;
        })();
    var crash = typeof root.genBrownianCandles === 'function'
      ? root.genBrownianCandles(5, { start: calm[calm.length - 1].c, end: 90.0, vol: 0.008, seed: 25100 })
      : [
          { o: 100.0, h: 100.2, l: 97.7, c: 98.0 },
          { o: 98.0, h: 98.3, l: 95.6, c: 95.9 },
          { o: 95.9, h: 96.2, l: 93.4, c: 93.8 },
          { o: 93.8, h: 94.1, l: 91.5, c: 91.9 },
          { o: 91.9, h: 92.2, l: 89.7, c: 90.0 }
        ];
    var allC = calm.concat(crash);
    var NC = allC.length;          // 30
    var iT5 = 24;                  // D95 = t−5
    var iT = NC - 1;               // D100 = t
    var rv = [];
    for (var ri = 0; ri < 25; ri++) rv.push(1.85 + 0.25 * Math.sin(ri * 1.7));
    rv[iT5] = 2.0;
    rv.push(3.4, 4.9, 6.2, 7.2, 8.0);
    var rvMax = 8.0;

    var CH = { x: 60, y: 60, w: 440, h: 300 };
    var MINP = 87.5, MAXP = 102.5;
    var G1 = chartGeom(CH, NC, MINP, MAXP, true);
    var PX_PER_PCT_1 = G1.py(99) - G1.py(100); // 价格 100 时 1% = 1 个价格单位

    // Beat 1 中两把尺的落点（右侧留白区）
    var GOLD1 = { x: 560, top: G1.py(101), bot: G1.py(101) + 2.0 * PX_PER_PCT_1 };
    var RED1 = { x: 650, top: G1.py(101) };
    var CRASH1 = { x: G1.ix(25) - G1.step * 0.5, w: G1.step * 5, top: G1.py(100), bot: G1.py(90) };

    // Beat 2 舞台（24 px / 1%）
    var U2 = 24;
    var Y0 = 96, YB = Y0 + 10 * U2;     // −10.0% 跌幅柱固定高度 240px
    var BAR2 = { x: 345, w: 34 };
    var REDC = { x: 250, w: 40 };
    var GOLDC = { x: 434, w: 40 };

    // Beat 3：#28 舞台
    var K28 = { x: 110, y: 110, w: 200, h: 200 };
    function py28(v) { return K28.y + K28.h - (v - s28min) / (s28max - s28min) * K28.h; }
    var top28 = py28(S28.c0);
    var bot28 = py28(S28.ohlc[4].c);
    var span28 = bot28 - top28;
    var unit28 = span28 / zAbs;         // 一块金尺 = 2.09% 的像素高度（使 块数 = z 严格成立）
    var BAR28 = { x: 322, w: 20 };
    var COL28 = { x: 356, w: 30 };
    var ENV = { x: 560, y: 212, w: 64, h: 72 };

    // 500 历史池丝带
    // 2026-12-27 (#866)：#28 槽位放在信封正下方（x≈560），信封竖直落槽，不再横穿仍然亮着的 #28 测量区
    var POOL_IDS = [1, 2, 3, null, 26, 27, 28, null, 500];
    var SLOT_W = 22, SLOT_H = 30, SLOT_GAP = 10, ELL_W = 26, SLOT_Y = 338;
    var poolX = [];
    (function () {
      var total = 0, i;
      for (i = 0; i < POOL_IDS.length; i++) total += (POOL_IDS[i] === null ? ELL_W : SLOT_W + SLOT_GAP);
      var off28 = 0;
      for (i = 0; i < POOL_IDS.indexOf(28); i++) off28 += (POOL_IDS[i] === null ? ELL_W : SLOT_W + SLOT_GAP);
      off28 += (SLOT_W + SLOT_GAP) / 2;
      var x = Math.min(ENV.x - off28, 712 - total);
      for (i = 0; i < POOL_IDS.length; i++) {
        if (POOL_IDS[i] === null) { poolX.push(x + ELL_W / 2); x += ELL_W; }
        else { poolX.push(x + (SLOT_W + SLOT_GAP) / 2); x += SLOT_W + SLOT_GAP; }
      }
    })();
    var slot28X = poolX[POOL_IDS.indexOf(28)];

    // 信封：三带 (510880 z / 510050 z / ΔlnIV)
    function drawEnvelope(ctx, cx, cy, w, h, alpha, showLabels, glow) {
      if (alpha <= 0.001) return;
      ctx.save();
      ctx.globalAlpha *= alpha;
      if (glow > 0) {
        ctx.shadowColor = rgba(C.gold, 0.8 * glow);
        ctx.shadowBlur = 16 * glow;
      }
      ctx.fillStyle = rgba(C.gold, 0.10);
      roundRect(ctx, cx - w / 2, cy - h / 2, w, h, Math.min(6, w * 0.15));
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = rgba(C.gold, 0.75);
      ctx.lineWidth = Math.max(0.8, w / 40);
      roundRect(ctx, cx - w / 2, cy - h / 2, w, h, Math.min(6, w * 0.15));
      ctx.stroke();
      // 封口 V 形
      ctx.beginPath();
      ctx.moveTo(cx - w / 2 + 2, cy - h / 2 + 2);
      ctx.lineTo(cx, cy - h / 2 + h * 0.20);
      ctx.lineTo(cx + w / 2 - 2, cy - h / 2 + 2);
      ctx.stroke();
      // 三根带：基线在信封 60% 高度
      var base = cy - h / 2 + h * 0.58;
      var unit = h * 0.12;               // 1σ 的高度
      var bw = Math.max(2, w * 0.16);
      var bars = [
        { dx: -w * 0.30, v: -Math.abs(S28.z), col: C.gold, lab: '880' },
        { dx: 0, v: -Math.abs(S28.z50), col: C.cyan, lab: '050' },
        { dx: w * 0.30, v: S28.dlogIV * 10, col: C.purple, lab: 'IV' }
      ];
      ctx.strokeStyle = rgba(C.text, 0.25);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.42, base);
      ctx.lineTo(cx + w * 0.42, base);
      ctx.stroke();
      for (var i = 0; i < bars.length; i++) {
        var b = bars[i];
        var bh = b.v * unit;
        ctx.fillStyle = b.col;
        ctx.fillRect(cx + b.dx - bw / 2, bh < 0 ? base : base - bh, bw, Math.abs(bh));
        if (showLabels > 0.01) {
          drawTag(ctx, b.lab, cx + b.dx, cy + h / 2 + 9, { size: 8, color: b.col, mono: true, alpha: showLabels, weight: '600' });
        }
      }
      ctx.restore();
    }

    function drawPoolSlot(ctx, cx, id, alpha, filledAlpha) {
      var x = cx - SLOT_W / 2, y = SLOT_Y;
      ctx.save();
      ctx.globalAlpha *= alpha;
      if (id === 28 && filledAlpha < 0.99) {
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = rgba(C.gold, 0.55);
        ctx.lineWidth = 1.2;
        roundRect(ctx, x, y, SLOT_W, SLOT_H, 4);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (id !== 28 || filledAlpha > 0.01) {
        var a = id === 28 ? filledAlpha : 0.42;
        ctx.globalAlpha *= a;
        ctx.fillStyle = 'rgba(56,189,248,0.10)';
        roundRect(ctx, x, y, SLOT_W, SLOT_H, 4);
        ctx.fill();
        ctx.strokeStyle = id === 28 ? C.gold : 'rgba(148,163,184,0.55)';
        ctx.lineWidth = 1;
        roundRect(ctx, x, y, SLOT_W, SLOT_H, 4);
        ctx.stroke();
        var base = y + SLOT_H * 0.55;
        var hs = id === 28
          ? [-Math.abs(S28.z), -Math.abs(S28.z50), S28.dlogIV * 10]
          : [Math.sin(id * 1.7) * 1.6, Math.sin(id * 2.3 + 1) * 1.6, Math.cos(id * 0.9) * 1.2];
        var cols = [C.gold, C.cyan, C.purple];
        for (var i = 0; i < 3; i++) {
          var bh = hs[i] * 3.2;
          ctx.fillStyle = cols[i];
          ctx.fillRect(x + 4 + i * 5.5, bh < 0 ? base : base - bh, 3, Math.abs(bh));
        }
      }
      ctx.restore();
    }

    var keyframes = [
      { p: 0.00, cx: 360, cy: 210, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 210, zoom: 1.0 }
    ];

    var SUBTITLES = [
      { p0: 0.000, p1: 0.240, text: '不同年份的市场波动水平差异显著，入池前必须先用波动率做标准化：如果在暴跌前锁定事前波动率 $\\hat{\\sigma}_{t-5} = 2.0\\%$，它反映的是冲击前的常态基准；若事后再测，暴跌本身会将事后波动率 $\\sigma_t$ 推高至 $8.0\\%$。' },
      { p0: 0.240, p1: 0.415, text: '面对同样的 $-10.0\\%$ 急跌，若采用事后被推高的 $8.0\\%$ 标准化，仅得到 $-1.25\\sigma$——一场真正的尾部冲击因此被事后波动率严重稀释。' },
      { p0: 0.415, p1: 0.580, text: '改用暴跌前锁定的事前标尺 $\\hat{\\sigma}_{t-5} = 2.0\\%$，同一个 $-10.0\\%$ 恰好叠出 $5$ 块，即 $-10.0\\% \\div 2.0\\% = -5.0\\sigma$，极端黑天鹅的量级得以完整保留。' },
      { p0: 0.580, p1: 0.770, text: '回到情景 #28（$2022\\text{-}10\\text{-}24$ 至 $28$）：其原始 $5$ 日对数跌幅为 $-4.99\\%$，除以事前标尺 $2.09\\%$ 得到 $z = -2.39\\sigma$；再乘以 $2024\\text{-}10\\text{-}11$ 当日 $10.45\\%$ 的高波动尺度，恰好对应 $-24.99\\%$ 的放大冲击。' },
      { p0: 0.770, p1: 1.010, text: '我们将 #28 当日同步发生的三个分量封装为三维标准化向量 $(z_\\tau^{\\text{spot}},\\, z_\\tau^{50},\\, \\Delta\\ln\\text{IV}_\\tau)$，存入 $500$ 日历史残差池，供后续按当下波动率抽样重构。' }
    ];

    var state = root.createStudioStage(el, {
      height: 420,
      duration: 12.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = root.applyTrackCamera(ctx, w, h, 720, 420, keyframes, p);
        cam.apply(ctx);

        // ================================================================
        // BEAT 1 — 同一张图上的两把尺
        // ================================================================
        var pImpact = seg(p, 0.145, 0.205);
        var shake = null;
        if (typeof root.applyImpactShake === 'function' && pImpact > 0 && pImpact < 1) {
          shake = root.applyImpactShake(ctx, (1 - pImpact) * 0.85, t, { maxAmp: 4 });
        }

        // 图表本体：0.24–0.31 缩到左上角并降到 0.15；0.58–0.62 完全淡出
        var pDock1 = easeInOutCubic(seg(p, 0.24, 0.31));
        var chartAlpha = easeOutCubic(seg(p, 0, 0.04)) * lerp(1, 0.15, pDock1) * (1 - seg(p, 0.58, 0.62));
        if (chartAlpha > 0.003) {
          var s1 = lerp(1, 0.3, pDock1);
          var tx1 = lerp(0, 18 - CH.x * 0.3, pDock1);
          var ty1 = lerp(0, 14 - CH.y * 0.3, pDock1);
          ctx.save();
          ctx.translate(tx1, ty1);
          ctx.scale(s1, s1);
          ctx.globalAlpha *= chartAlpha;

          var nShow = 25 + Math.round(5 * easeOutCubic(seg(p, 0.11, 0.15)));
          var hl = [];
          for (var hi = 0; hi < 25; hi++) hl.push(hi);

          // Full-width subtle horizontal gridlines across CH so the 5-day shock slot is structured even before p=0.11
          var candleH1 = CH.h * (1 - 0.22);
          ctx.save();
          ctx.strokeStyle = 'rgba(148,163,184,0.10)';
          ctx.lineWidth = 1;
          for (var gi = 0; gi <= 3; gi++) {
            var gy1 = CH.y + (candleH1 * gi) / 3;
            ctx.beginPath();
            ctx.moveTo(CH.x, gy1);
            ctx.lineTo(CH.x + CH.w, gy1);
            ctx.stroke();
          }
          // Subtle dashed vertical split at t-5 separating calm window from upcoming 5-day shock slot
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = rgba(C.gold, 0.42);
          ctx.beginPath();
          ctx.moveTo(G1.ix(iT5) + G1.step * 0.5, CH.y);
          ctx.lineTo(G1.ix(iT5) + G1.step * 0.5, CH.y + CH.h);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          root.drawTVCandles(ctx, allC.slice(0, nShow), CH.x, CH.y, CH.w * nShow / NC, CH.h, {
            rvBars: rv,
            rvColor: 'rgba(148,163,184,0.35)',
            highlightIdx: hl,
            highlightColor: 'rgba(56,189,248,0.045)',
            minPrice: MINP,
            maxPrice: MAXP,
            gridLines: 0,
            crashBracket: nShow >= NC ? { startIdx: 25, endIdx: NC - 1, label: '-10.0%', color: C.red } : null
          });

          // RV_5 柱：D95 金、D100 红（尺子从这里"量"出来）
          var goldGlow = seg(p, 0.015, 0.045) * (1 - 0.35 * seg(p, 0.12, 0.16));
          var rvBar = function (i, col, a) {
            var bh = rv[i] / rvMax * G1.rvMaxH;
            ctx.save();
            ctx.globalAlpha *= a;
            ctx.shadowColor = col;
            ctx.shadowBlur = 8;
            ctx.fillStyle = col;
            ctx.fillRect(G1.ix(i) - G1.bodyW * 0.45, G1.rvBase - bh, G1.bodyW * 0.9, bh);
            ctx.restore();
          };
          if (goldGlow > 0) rvBar(iT5, C.gold, goldGlow);
          if (nShow >= NC) rvBar(iT, C.red, seg(p, 0.16, 0.19));

          // 时间刻度：t-5 自 Beat 1 起即高对比度点亮，避免低透明度发灰
          drawMathSafe(ctx, 't-5', G1.ix(iT5), CH.y + CH.h + 15, {
            size: 13, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle',
            alpha: Math.max(0.95, seg(p, 0.00, 0.02))
          });
          drawMathSafe(ctx, 't', G1.ix(iT), CH.y + CH.h + 15, {
            size: 13, color: C.red, weight: 'bold', align: 'center', baseline: 'middle',
            alpha: seg(p, 0.14, 0.17)
          });
          ctx.restore();
        }

        // 平静带 ±1σ（青色）→ 向右侧双标尺区延伸投影并凝成金尺
        var pBand = easeOutCubic(seg(p, 0.005, 0.03));
        var pMorph = easeInOutCubic(seg(p, 0.035, 0.075));
        if (pBand > 0 && pMorph < 1) {
          var bx0 = lerp(CH.x, GOLD1.x - 2, pMorph);
          var bx1 = lerp(G1.ix(iT5) + G1.step * 0.5, GOLD1.x + 2, pMorph);
          ctx.save();
          ctx.globalAlpha *= pBand * (1 - pMorph * 0.55);
          ctx.fillStyle = rgba(C.cyan, lerp(0.10, 0.32, pMorph));
          ctx.fillRect(bx0, GOLD1.top, bx1 - bx0, GOLD1.bot - GOLD1.top);
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = rgba(C.cyan, 0.7);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(bx0, GOLD1.top); ctx.lineTo(bx1, GOLD1.top);
          ctx.moveTo(bx0, GOLD1.bot); ctx.lineTo(bx1, GOLD1.bot);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Beat 1 右侧标尺对比基线（避免右侧 ~42% 留白黑空）
        var pFly = easeInOutCubic(seg(p, 0.24, 0.31));
        var rZoneA = easeOutCubic(seg(p, 0.00, 0.03)) * (1 - pFly) * (1 - seg(p, 0.24, 0.28));
        if (rZoneA > 0.005) {
          ctx.save();
          ctx.globalAlpha *= rZoneA;
          // Subtle horizontal projection from calm band to right ruler bay
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(247,183,49,0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(G1.ix(iT5) + G1.step * 0.5, GOLD1.top);
          ctx.lineTo(GOLD1.x - 6, GOLD1.top);
          ctx.moveTo(G1.ix(iT5) + G1.step * 0.5, GOLD1.bot);
          ctx.lineTo(GOLD1.x - 6, GOLD1.bot);
          ctx.stroke();
          ctx.setLineDash([]);

          drawTag(ctx, '标尺对比', (GOLD1.x + RED1.x) * 0.5 + 4, CH.y - 16, {
            size: 11.5, color: '#94a3b8', weight: 'bold'
          });
          drawTag(ctx, '事前锁定', GOLD1.x + 6, GOLD1.bot + 18, {
            size: 10.5, color: C.gold, weight: '600'
          });
          // Standby dashed post-shock ruler slot before crash hits (p < 0.155)
          var standbyA = 1 - seg(p, 0.15, 0.17);
          if (standbyA > 0.01) {
            ctx.save();
            ctx.globalAlpha *= standbyA;
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(239,83,80,0.42)';
            ctx.lineWidth = 1.4;
            ctx.strokeRect(RED1.x - 5, RED1.top, 10, 8.0 * PX_PER_PCT_1);
            ctx.setLineDash([]);
            drawMathSafe(ctx, '\\sigma_t', RED1.x + 4, RED1.top - 14, {
              size: 12.5, color: 'rgba(239,83,80,0.75)', align: 'center', baseline: 'middle', weight: 'bold'
            });
            drawTag(ctx, '冲击后待测', RED1.x + 4, RED1.top + 8.0 * PX_PER_PCT_1 + 16, {
              size: 10, color: '#94a3b8', weight: '600'
            });
            ctx.restore();
          }
          ctx.restore();
        }

        // 金尺（Beat 1 自 p=0.02 起即呈现于右侧 → Beat 2 金列第 1 块）
        var goldA = seg(p, 0.015, 0.04) * (1 - seg(p, 0.29, 0.32));
        if (goldA > 0.003) {
          var gx = lerp(GOLD1.x, GOLDC.x, pFly);
          var gTop = lerp(GOLD1.top, Y0, pFly);
          var gBot = lerp(GOLD1.bot, Y0 + 2.0 * U2, pFly);
          drawCaliper(ctx, gx, gTop, gBot, C.gold, goldA);
          var lockA = seg(p, 0.035, 0.06);
          // 飞行中挂锁移到金列右侧（与 Beat 2 的挂锁位置衔接），不压住第 1 块编号
          drawPadlock(ctx, gx + lerp(22, GOLDC.w + 16, pFly), lerp((gTop + gBot) / 2, Y0 + 1.0 * U2, pFly), C.gold, goldA * lockA);
          drawMathSafe(ctx, '\\sigma_{t-5}=2.0\\%', gx + 4, gTop - 14, {
            size: 13, color: C.gold, align: 'center', baseline: 'middle', weight: 'bold', alpha: goldA * (1 - pFly)
          });
          flash(ctx, gx + 22, (gTop + gBot) / 2, 26, seg(p, 0.06, 0.11), C.gold, 6);
        }

        // 暴跌冲击
        if (pImpact > 0 && pImpact < 1) {
          flash(ctx, G1.ix(iT), G1.py(90), 46, pImpact, C.red, 10);
        }

        // 红尺：暴跌后从 2.0% 胀到 8.0%（虚线残影 = 原 2.0%）
        var pInfl = easeOutBack(seg(p, 0.16, 0.22));
        var redA = seg(p, 0.155, 0.17) * (1 - seg(p, 0.29, 0.32));
        if (redA > 0.003) {
          var sigNow = lerp(2.0, 8.0, clamp01(pInfl));
          var rx = lerp(RED1.x, REDC.x, pFly);
          var rTop = lerp(RED1.top, Y0, pFly);
          var rLen = lerp(lerp(2.0, 8.0, pInfl) * PX_PER_PCT_1, 8.0 * U2, pFly);
          if (pFly < 0.5) {
            ctx.save();
            ctx.globalAlpha *= redA * (1 - pFly * 2) * 0.6;
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.2;
            ctx.strokeRect(rx - 4, rTop, 8, 2.0 * PX_PER_PCT_1);
            ctx.setLineDash([]);
            ctx.restore();
          }
          drawCaliper(ctx, rx, rTop, rTop + rLen, C.red, redA);
          drawMathSafe(ctx, '\\sigma_t=' + sigNow.toFixed(1) + '\\%', rx + 4, rTop - 14, {
            size: 13, color: C.red, align: 'center', baseline: 'middle', weight: 'bold', alpha: redA * (1 - pFly)
          });
        }

        if (shake) shake.restore(ctx);

        // ================================================================
        // BEAT 2 — 同一个 −10.0%，两把尺各数几块
        // ================================================================
        var b2Alpha = seg(p, 0.25, 0.30);
        if (b2Alpha > 0.003) {
          var pDock2 = easeInOutCubic(seg(p, 0.58, 0.63));
          var s2 = lerp(1, 0.30, pDock2);
          var tx2 = lerp(0, 548 - 225 * 0.30, pDock2);
          var ty2 = lerp(0, 16 - 62 * 0.30, pDock2);
          ctx.save();
          ctx.translate(tx2, ty2);
          ctx.scale(s2, s2);
          ctx.globalAlpha *= lerp(1, 0.15, pDock2);

          // 跌幅柱：从 Beat 1 的暴跌区间变形而来，此后高度永远固定
          var pBarMorph = easeInOutCubic(seg(p, 0.24, 0.31));
          var bxL = lerp(CRASH1.x, BAR2.x, pBarMorph);
          var bW = lerp(CRASH1.w, BAR2.w, pBarMorph);
          var bTop = lerp(CRASH1.top, Y0, pBarMorph);
          var bBot = lerp(CRASH1.bot, YB, pBarMorph);
          ctx.save();
          ctx.globalAlpha *= b2Alpha;
          ctx.fillStyle = rgba(C.teal, 0.30);
          ctx.fillRect(bxL, bTop, bW, bBot - bTop);
          ctx.strokeStyle = C.teal;
          ctx.lineWidth = 2;
          ctx.strokeRect(bxL, bTop, bW, bBot - bTop);
          ctx.restore();
          drawTag(ctx, '-10.0%', bxL + bW / 2, bTop - 14, { size: 14, color: C.teal, mono: true, alpha: b2Alpha * seg(p, 0.29, 0.32) });

          // 等高参考线：两侧共用同一个顶和底
          var guideA = seg(p, 0.30, 0.33);
          if (guideA > 0) {
            ctx.save();
            ctx.globalAlpha *= guideA * 0.5;
            ctx.setLineDash([5, 4]);
            ctx.strokeStyle = 'rgba(226,232,240,0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(REDC.x - 18, Y0); ctx.lineTo(GOLDC.x + GOLDC.w + 18, Y0);
            ctx.moveTo(REDC.x - 18, YB); ctx.lineTo(GOLDC.x + GOLDC.w + 18, YB);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          // ---- 左：事后红尺 8.0%，每块 192px ----
          var redBlockA = seg(p, 0.29, 0.32);
          drawUnitBlock(ctx, REDC.x, Y0, REDC.w, 8.0 * U2, C.red, '1', redBlockA, 16);
          var pRed2 = easeOutCubic(seg(p, 0.32, 0.37));
          if (pRed2 > 0) {
            var r2Top = lerp(Y0 - 40, Y0 + 8.0 * U2, pRed2);
            ctx.save();
            ctx.beginPath();
            ctx.rect(REDC.x - 30, 0, REDC.w + 60, YB);
            ctx.clip();
            drawUnitBlock(ctx, REDC.x, r2Top, REDC.w, 8.0 * U2, C.red, null, pRed2);
            ctx.restore();
            // 溢出部分：虚线残影，说明第 2 块只用到 1/4
            if (pRed2 > 0.95) {
              var ovA = seg(p, 0.37, 0.39);
              ctx.save();
              ctx.globalAlpha *= ovA * 0.45;
              ctx.setLineDash([3, 3]);
              ctx.strokeStyle = C.red;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(REDC.x, YB); ctx.lineTo(REDC.x, YB + 26);
              ctx.moveTo(REDC.x + REDC.w, YB); ctx.lineTo(REDC.x + REDC.w, YB + 26);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();
              drawTag(ctx, '0.25', REDC.x - 8, YB - 1.0 * U2, { size: 12, color: C.red, mono: true, align: 'right', alpha: ovA });
              flash(ctx, REDC.x + REDC.w / 2, YB, 22, seg(p, 0.37, 0.41), C.red, 6);
            }
          }
          var redVerdict = seg(p, 0.38, 0.41);
          drawMathSafe(ctx, '-1.25\\sigma', REDC.x + REDC.w / 2 - 14, YB + 38, { size: 16, color: C.red, align: 'center', baseline: 'middle', weight: 'bold', alpha: redVerdict });
          drawTag(ctx, '✕ 稀释', REDC.x + REDC.w / 2 + 38, YB + 38, { size: 12, color: C.red, alpha: redVerdict, align: 'left' });

          // ---- 右：事前金尺 2.0%，每块 48px，逐块落下 1..5 ----
          var goldBlocks = 0;
          for (var gb = 0; gb < 5; gb++) {
            var tA = gb === 0 ? 0.29 : 0.41 + (gb - 1) * 0.026;
            var tB = gb === 0 ? 0.32 : tA + 0.022;
            var pg = easeOutCubic(seg(p, tA, tB));
            if (pg <= 0) continue;
            var yT = Y0 + gb * 2.0 * U2;
            var yDrop = gb === 0 ? yT : lerp(yT - 36, yT, pg);
            drawUnitBlock(ctx, GOLDC.x, yDrop, GOLDC.w, 2.0 * U2, C.gold, String(gb + 1), gb === 0 ? pg : Math.min(1, pg * 1.4), 15);
            if (gb > 0) flash(ctx, GOLDC.x + GOLDC.w / 2, yT + 2.0 * U2, 18, seg(p, tB - 0.004, tB + 0.03), C.gold, 6);
            if (pg > 0.6) goldBlocks = gb + 1;
          }
          if (goldBlocks > 0 && p < 0.58) {
            drawPadlock(ctx, GOLDC.x + GOLDC.w + 16, Y0 + 1.0 * U2, C.gold, seg(p, 0.30, 0.33));
          }
          var goldVerdict = seg(p, 0.53, 0.56);
          drawMathSafe(ctx, '-5.0\\sigma', GOLDC.x + GOLDC.w / 2 - 14, YB + 38, { size: 16, color: C.gold, align: 'center', baseline: 'middle', weight: 'bold', alpha: goldVerdict });
          drawTag(ctx, '✓ 保留黑天鹅', GOLDC.x + GOLDC.w / 2 + 34, YB + 38, { size: 12, color: C.gold, alpha: goldVerdict, align: 'left' });
          ctx.restore();
        }

        // ================================================================
        // BEAT 3 — 真实情景 #28：叠出 2.39 块 → 封装 → 放回 500 池
        // ================================================================
        if (p >= 0.60) {
          // #866：封装的是“克隆”，原测量（K 线 + 1,2,0.39 金块 + −4.99% / 2.09%）始终保持亮度 ≥ 0.85
          var pSeal = easeInOutCubic(seg(p, 0.77, 0.82));
          var measA = seg(p, 0.60, 0.63) * lerp(1, 0.88, pSeal);

          // #28 真实 5 日 K 线（逐根出现）
          var n28 = Math.max(1, Math.round(5 * easeOutCubic(seg(p, 0.61, 0.66))));
          var labA = 1;
          ctx.save();
          ctx.globalAlpha *= measA;
          drawTag(ctx, '#28', K28.x + K28.w / 2, K28.y - 22, { size: 14, color: C.text, mono: true, alpha: labA });
          root.drawTVCandles(ctx, S28.ohlc.slice(0, n28), K28.x, K28.y, K28.w * n28 / 5, K28.h, {
            minPrice: s28min, maxPrice: s28max, gridLines: 0, compactWhenSparse: false
          });
          // 起点水平虚线（c0）
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(226,232,240,0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(K28.x - 8, top28); ctx.lineTo(COL28.x + COL28.w + 6, top28);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = C.text;
          ctx.beginPath();
          ctx.arc(K28.x - 8, top28, 3, 0, Math.PI * 2);
          ctx.fill();

          // 跌幅柱 −4.99%
          var pSpan = easeOutCubic(seg(p, 0.65, 0.68));
          if (pSpan > 0) {
            ctx.fillStyle = rgba(C.teal, 0.30);
            ctx.fillRect(BAR28.x, top28, BAR28.w, span28 * pSpan);
            ctx.strokeStyle = C.teal;
            ctx.lineWidth = 2;
            ctx.strokeRect(BAR28.x, top28, BAR28.w, span28 * pSpan);
            drawTag(ctx, (S28.r5 * 100).toFixed(2) + '%', BAR28.x + BAR28.w / 2, bot28 + 16, { size: 12.5, color: C.teal, mono: true, alpha: seg(p, 0.67, 0.69) * labA });
          }

          // 事前锁定的 2.09% 金尺：先亮出一把，再逐块叠
          var rulerA = seg(p, 0.66, 0.68);
          if (rulerA > 0) {
            drawPadlock(ctx, COL28.x + COL28.w + 18, top28 + unit28 / 2, C.gold, rulerA);
            drawTag(ctx, (S28.sigma * 100).toFixed(2) + '%', COL28.x + COL28.w + 32, top28 + unit28 / 2, { size: 12.5, color: C.gold, mono: true, align: 'left', alpha: rulerA * labA });
          }
          for (var b = 0; b < zFull + 1; b++) {
            var isFrac = b === zFull;
            var bh28 = isFrac ? unit28 * zFrac : unit28;
            var tb0 = 0.68 + b * 0.02;
            var pb = easeOutCubic(seg(p, tb0, tb0 + 0.018));
            if (pb <= 0) continue;
            var yb = top28 + b * unit28;
            var lab = isFrac ? zFrac.toFixed(2) : String(b + 1);
            if (isFrac) {
              drawUnitBlock(ctx, COL28.x, yb, COL28.w, bh28 * pb, C.gold, null, 1);
              drawTag(ctx, lab, COL28.x + COL28.w + 8, yb + bh28 / 2, { size: 10.5, color: C.gold, mono: true, align: 'left', alpha: seg(p, tb0 + 0.01, tb0 + 0.02) * labA });
            } else {
              drawUnitBlock(ctx, COL28.x, lerp(yb - 26, yb, pb), COL28.w, bh28, C.gold, lab, Math.min(1, pb * 1.4), 14);
            }
            flash(ctx, COL28.x + COL28.w / 2, yb + bh28, 16, seg(p, tb0 + 0.016, tb0 + 0.045), C.gold, 6);
          }
          ctx.restore();

          // z 标签：单实例丝滑迁移（0.74–0.78 居于测量旁；0.78–0.81 移至信封正上方；0.83–0.89 随信封落槽，绝不重复叠字）
          var zA = seg(p, 0.74, 0.76);
          if (zA > 0) {
            var zx0 = 452, zy0 = top28 + span28 / 2;
            var pStamp = easeInOutCubic(seg(p, 0.78, 0.81));
            var pFlyEnv = easeInOutCubic(seg(p, 0.83, 0.89));
            var ex = lerp(ENV.x, slot28X, pFlyEnv);
            var ey = lerp(ENV.y, SLOT_Y + SLOT_H / 2, pFlyEnv) - Math.sin(Math.PI * pFlyEnv) * 18;
            var envScale = lerp(1, SLOT_W / ENV.w, pFlyEnv);
            var zx = pStamp < 1 ? lerp(zx0, ENV.x, pStamp) : ex;
            var zy = pStamp < 1 ? lerp(zy0, ENV.y - ENV.h / 2 - 15, pStamp) : (ey - ENV.h * envScale / 2 - lerp(15, 10, pFlyEnv));
            var zSize = lerp(lerp(18, 13.5, pStamp), 10, pFlyEnv);
            drawMathSafe(ctx, 'z=' + S28.z.toFixed(2) + '\\sigma', zx, zy, {
              size: zSize, color: C.gold, align: 'center', baseline: 'middle', weight: 'bold',
              alpha: zA * (1 - seg(p, 0.872, 0.888))
            });
          }

          // 500 历史池丝带
          var poolA = seg(p, 0.74, 0.80);
          if (poolA > 0) {
            var filled = seg(p, 0.88, 0.89);
            for (var pi = 0; pi < POOL_IDS.length; pi++) {
              var id = POOL_IDS[pi];
              if (id === null) {
                drawTag(ctx, '···', poolX[pi], SLOT_Y + SLOT_H / 2, { size: 12, color: C.muted, alpha: poolA });
              } else {
                drawPoolSlot(ctx, poolX[pi], id, poolA, id === 28 ? filled : 1);
              }
            }
            var labIds = [1, 28, 500];
            for (var li = 0; li < labIds.length; li++) {
              var lx = poolX[POOL_IDS.indexOf(labIds[li])];
              var is28 = labIds[li] === 28;
              drawTag(ctx, '#' + labIds[li], lx, SLOT_Y + SLOT_H + 11, {
                size: 10, color: is28 ? C.gold : C.muted, mono: true, alpha: poolA * (is28 ? lerp(0.6, 1, filled) : 0.8)
              });
            }
            // 底部括号：500
            var brL = poolX[0] - SLOT_W / 2, brR = poolX[POOL_IDS.length - 1] + SLOT_W / 2, brY = SLOT_Y + SLOT_H + 22;
            ctx.save();
            ctx.globalAlpha *= poolA * 0.7;
            ctx.strokeStyle = C.cyan;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(brL, brY - 4); ctx.lineTo(brL, brY); ctx.lineTo(brR, brY); ctx.lineTo(brR, brY - 4);
            ctx.stroke();
            ctx.restore();
            drawTag(ctx, '500', (brL + brR) / 2, brY + 10, { size: 11, color: C.cyan, mono: true, alpha: poolA });
          }

          // 信封：0.77–0.82 在右侧成形（三带升起），0.83–0.89 竖直落入正下方的 #28 槽位
          var envA = seg(p, 0.77, 0.80);
          if (envA > 0 && p < 0.895) {
            var pF = seg(p, 0.83, 0.89); // tweenTransform 内部自带 easeInOutCubic，这里传原始进度
            tween(ctx, pF,
              { x: ENV.x, y: ENV.y, w: ENV.w, h: ENV.h },
              { x: slot28X, y: SLOT_Y + SLOT_H / 2, w: SLOT_W, h: SLOT_H },
              function (c, r, e) {
                var arcY = r.y - Math.sin(Math.PI * e) * 18;
                // 从 #28 测量区吸入的金色粒子
                var suck = seg(p, 0.77, 0.83);
                if (suck > 0 && suck < 1) {
                  for (var k = 0; k < 9; k++) {
                    var ph = clamp01(suck * 1.4 - k * 0.05);
                    if (ph <= 0 || ph >= 1) continue;
                    var sx = lerp(K28.x + 20 + (k % 5) * 40, r.x, easeInOutCubic(ph));
                    var sy = lerp(top28 + 10 + (k % 3) * 50, arcY, easeInOutCubic(ph));
                    c.fillStyle = rgba(C.gold, 0.85 * (1 - ph));
                    c.beginPath();
                    c.arc(sx, sy, 2.4, 0, Math.PI * 2);
                    c.fill();
                  }
                }
                drawEnvelope(c, r.x, arcY, r.w * lerp(0.6, 1, easeOutBack(envA)), r.h * lerp(0.6, 1, easeOutBack(envA)),
                  envA, (1 - seg(e, 0, 0.25)) * seg(p, 0.79, 0.81), lerp(1, 0.5, e));
              });
            flash(ctx, ENV.x, ENV.y - ENV.h / 2 - 10, 30, seg(p, 0.815, 0.87), C.gold, 8);
          }
          // 落槽闪光
          flash(ctx, slot28X, SLOT_Y + SLOT_H / 2, 28, seg(p, 0.885, 0.94), C.gold, 8);

          // 磁铁衔接：后续从池中抽取 #28
          var magA = seg(p, 0.89, 0.92);
          if (magA > 0) {
            var bob = Math.sin(t * 5.2) * 3;
            var mx = slot28X, my = SLOT_Y - 34 + bob;
            ctx.save();
            ctx.globalAlpha *= magA;
            ctx.lineWidth = 4;
            ctx.lineCap = 'butt';
            ctx.strokeStyle = 'rgba(226,232,240,0.85)';
            ctx.beginPath();
            ctx.arc(mx, my - 4, 7, Math.PI, 0, false);
            ctx.stroke();
            ctx.strokeStyle = C.red;
            ctx.beginPath();
            ctx.moveTo(mx - 7, my - 4); ctx.lineTo(mx - 7, my + 3);
            ctx.stroke();
            ctx.strokeStyle = C.cyan;
            ctx.beginPath();
            ctx.moveTo(mx + 7, my - 4); ctx.lineTo(mx + 7, my + 3);
            ctx.stroke();
            for (var fa = 0; fa < 3; fa++) {
              var ph2 = (t * 1.6 + fa / 3) % 1;
              ctx.strokeStyle = rgba(C.gold, 0.55 * (1 - ph2));
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.arc(mx, my + 6 + ph2 * 16, 5 + ph2 * 9, 0.15 * Math.PI, 0.85 * Math.PI);
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        cam.reset(ctx);
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
