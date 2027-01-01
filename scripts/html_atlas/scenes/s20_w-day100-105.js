/**
 * Scene 20 (#w-day100-105): 第 100 日至第 105 日多步预测第 5 步无重叠日历对齐
 * Section 2.2.1 — 3-Act, 24.0s Mathematical Documentary Cinema
 * Stage: 780x440, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): Causal boundary F_100 locks known window [96..100] (k=0, 100% overlap).
 * Act 2 (p = 0.340..0.680): Step k=1..4 slides 5-day window across D100 wall; overlap drops 80%->20%.
 * Act 3 (p = 0.680..1.010): Step k=5 locks pure-future [101..105], 0% overlap, RV_{5,105} zero-leak target.
 *
 * Registers: window.SCENE_STUDIO['w-day100-105']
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
    down: '#26a69a',
    fut: '#38bdf8',
    futBright: '#7dd3fc',
    ivory: '#f8fafc',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.08)',
    axis: 'rgba(148,163,184,0.40)',
    warn: '#fb7185'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '站在第 $t=100$ 个交易日收盘时刻，已知信息集 $\\mathcal{F}_{100}$ 覆盖最近一个 $5$ 日窗口 $[96,97,98,99,100]$；此时若步长 $k=0$，窗口与历史重合 $5$ 天，重合率高达 $100\\%$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '将 $5$ 日目标窗口按步长 $k=1\\to 4$ 逐步向右推移：第 $1$ 步 $[97..101]$ 仍重合 $4$ 天（$80\\%$ 历史泄漏），至第 $4$ 步 $[100..104]$ 仍与已知第 $100$ 日重合 $1$ 天（$20\\%$ 泄漏）。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '唯有推进到第 $5$ 步（$k=5$），窗口完全落在纯未来 $[101,102,103,104,105]$，与历史 $\\mathcal{F}_{100}$ 重合 $0$ 天（$0\\%$ 泄漏），$\\text{RV}_{5,105}$ 成为无前视泄漏的唯一有效预测目标。'
    }
  ];

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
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

  function fillRectSafe(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.fillRect(x, y, w, h);
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 6, w * 0.5, h * 0.5);
    if (w <= 0.5 || h <= 0.5) return;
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
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    if (o.pill) {
      var tw = ctx.measureText(text).width;
      var pw = tw + (o.padX || 12);
      var ph = (o.size || 11) + 8;
      var px = o.align === 'left' ? x - 5 : (o.align === 'right' ? x - pw + 5 : x - pw * 0.5);
      roundRectPath(ctx, px, y - ph * 0.5, pw, ph, o.radius || 6);
      ctx.fillStyle = o.pillBg || C.pillBg;
      ctx.fill();
      if (o.pillBorder) {
        ctx.strokeStyle = o.pillBorder;
        ctx.lineWidth = o.lineWidth || 1.2;
        ctx.stroke();
      }
    }
    ctx.fillStyle = o.color || C.text;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    if (o.pill && typeof root.measureMath === 'function') {
      var met = root.measureMath(ctx, expr, o);
      var pw = met.width + 14;
      var ph = Math.max(20, (o.size || 12) + 8);
      var px = o.align === 'left' ? x - 5 : (o.align === 'right' ? x - pw + 5 : x - pw * 0.5);
      ctx.save();
      if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
      roundRectPath(ctx, px, y - ph * 0.5, pw, ph, 6);
      ctx.fillStyle = o.pillBg || C.pillBg;
      ctx.fill();
      if (o.pillBorder) {
        ctx.strokeStyle = o.pillBorder;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, o);
    } else {
      drawTag(ctx, expr.replace(/[$\\{}]/g, ''), x, y, o);
    }
  }

  var PRE_CLOSES = [2.872, 2.885, 2.868, 2.891, 2.880]; // D90..D94
  var DAYS = (typeof root.genBrownianCandles === 'function')
    ? root.genBrownianCandles(12, {
        start: 2.880,
        vol: 0.015,
        seed: 20261089,
        shocks: [{ idx: 6, ret: -0.026 }]
      })
    : [
        { o: 2.882, h: 2.946, l: 2.866, c: 2.933 },
        { o: 2.932, h: 2.976, l: 2.875, c: 2.881 },
        { o: 2.876, h: 2.912, l: 2.811, c: 2.825 },
        { o: 2.823, h: 2.894, l: 2.816, c: 2.878 },
        { o: 2.875, h: 2.880, l: 2.830, c: 2.848 },
        { o: 2.841, h: 2.862, l: 2.777, c: 2.802 },
        { o: 2.789, h: 2.816, l: 2.690, c: 2.729 },
        { o: 2.734, h: 2.765, l: 2.724, c: 2.751 },
        { o: 2.746, h: 2.816, l: 2.725, c: 2.780 },
        { o: 2.783, h: 2.887, l: 2.754, c: 2.858 },
        { o: 2.863, h: 2.878, l: 2.791, c: 2.827 },
        { o: 2.839, h: 2.972, l: 2.832, c: 2.941 }
      ];

  var PRICE_MIN = Infinity;
  var PRICE_MAX = -Infinity;
  for (var pi = 0; pi < DAYS.length; pi++) {
    if (DAYS[pi].l < PRICE_MIN) PRICE_MIN = DAYS[pi].l;
    if (DAYS[pi].h > PRICE_MAX) PRICE_MAX = DAYS[pi].h;
  }
  var pPad = (PRICE_MAX - PRICE_MIN) * 0.14 || 0.02;
  PRICE_MIN = Math.floor((PRICE_MIN - pPad) * 100) / 100;
  PRICE_MAX = Math.ceil((PRICE_MAX + pPad) * 100) / 100;

  var ALL_CLOSES = PRE_CLOSES.concat(DAYS.map(function (d) { return d.c; }));
  var LOG_RETS = [0];
  for (var ci = 1; ci < ALL_CLOSES.length; ci++) {
    LOG_RETS.push(Math.log(ALL_CLOSES[ci] / ALL_CLOSES[ci - 1]));
  }
  var RV5_PCT = [];
  var RV5_MAX = 0;
  for (var di = 0; di < DAYS.length; di++) {
    var retIdx = PRE_CLOSES.length + di;
    var sumSq = 0;
    for (var j = 0; j < 5; j++) {
      var r = LOG_RETS[retIdx - j];
      sumSq += r * r;
    }
    var rvPct = Math.sqrt(sumSq) * 100;
    RV5_PCT.push(rvPct);
    if (rvPct > RV5_MAX) RV5_MAX = rvPct;
  }
  var RV_Y_MAX = Math.ceil(RV5_MAX * 1.25 * 2) / 2;

  root.SCENE_STUDIO['w-day100-105'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var userK = null;
    var sliderEl = null;
    var valEl = null;

    function syncControlDisplay(kVal) {
      var kInt = clamp(Math.round(kVal), 0, 5);
      if (sliderEl && sliderEl.value !== String(kInt)) {
        sliderEl.value = String(kInt);
      }
      if (valEl) {
        var overlap = Math.max(0, 5 - kInt);
        var winStart = 96 + kInt;
        var winEnd = 100 + kInt;
        valEl.textContent = 'k=' + kInt + ' [' + winStart + '..' + winEnd + '] · 重合 ' + overlap + ' 天';
        valEl.style.color = kInt === 5 ? C.fut : (kInt === 0 ? C.spot : C.warn);
      }
    }

    var state = root.createStudioStage(el, {
      subtitles: SUBTITLES,
      height: WORLD_H,
      duration: DURATION,
      buildControls: function (stage, st, renderNow) {
        var bar = document.createElement('div');
        bar.style.cssText = [
          'display:flex',
          'align-items:center',
          'gap:10px',
          'padding:6px 14px',
          'background:rgba(15,23,42,0.86)',
          'border-top:1px solid rgba(148,163,184,0.16)',
          'font-family:' + MONO,
          'font-size:12px',
          'color:' + C.text
        ].join(';');

        var lbl = document.createElement('span');
        lbl.textContent = '前推步数 k (D100 → D105)';
        lbl.style.color = C.title;
        lbl.style.fontWeight = '600';

        sliderEl = document.createElement('input');
        sliderEl.type = 'range';
        sliderEl.min = '0';
        sliderEl.max = '5';
        sliderEl.step = '1';
        sliderEl.value = '0';
        sliderEl.style.cssText = 'flex:1;max-width:220px;accent-color:#38bdf8;cursor:pointer;';

        valEl = document.createElement('span');
        valEl.style.cssText = 'font-weight:700;min-width:170px;text-align:right;';

        bar.appendChild(lbl);
        bar.appendChild(sliderEl);
        bar.appendChild(valEl);
        stage.appendChild(bar);

        sliderEl.addEventListener('input', function () {
          st.paused = true;
          userK = parseInt(sliderEl.value, 10);
          if (userK === 0) st.t = 0.20 * DURATION;
          else if (userK < 5) st.t = (0.34 + ((userK - 0.5) / 4) * 0.34) * DURATION;
          else st.t = 0.86 * DURATION;
          syncControlDisplay(userK);
          renderNow();
        });

        syncControlDisplay(0);
      },
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        fillRectSafe(ctx, 0, 0, w, h);

        if (st && !st.paused && userK !== null) {
          userK = null;
        }

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // 3-beat choreography:
        // Beat 1 (0.00..0.34): k=0 locked on [96..100], reveal K-lines & RV_5
        // Beat 2 (0.34..0.68): k=1 -> 4 stepping smoothly across D100 wall
        // Beat 3 (0.68..1.01): k=4 -> 5 locking pure-future [101..105]
        var kPos;
        if (userK !== null) {
          kPos = userK;
        } else if (p < 0.34) {
          kPos = 0;
        } else if (p < 0.68) {
          var stepT = seg(p, 0.34, 0.66) * 4; // 0..4 => k=0..4
          var baseStep = Math.floor(stepT);
          var frac = stepT - baseStep;
          var glide = easeInOutCubic(seg(frac, 0.25, 0.85));
          kPos = clamp(baseStep + glide, 0, 4);
        } else {
          kPos = 4 + easeInOutCubic(seg(p, 0.69, 0.80));
        }

        var kInt = clamp(Math.round(kPos), 0, 5);
        syncControlDisplay(kInt);

        var overlap = Math.max(0, 5 - kInt);
        var overlapPct = overlap * 20;

        // Safe zone: x in [24, 756], y in [22, 418]
        var padL = 62;
        var padR = 30;
        var padT = 62;
        var padB = 42;
        var gapH = 38;

        var nDays = DAYS.length; // 12 (D95..D106)
        var pw = 396; // 33px per candle -> clean shoulder-to-shoulder TV spacing
        var stepX = pw / nDays;

        var totalH = WORLD_H - padT - padB - gapH; // 298
        var topH = Math.round(totalH * 0.58); // 173
        var botH = totalH - topH; // 125

        var topPane = { x: padL, y: padT, w: pw, h: topH };
        var botPane = { x: padL, y: padT + topH + gapH, w: pw, h: botH };

        function xDayLeft(d) { return padL + (d - 95) * stepX; }
        function xDayCenter(d) { return padL + (d - 95 + 0.5) * stepX; }

        var wallX = xDayLeft(101);
        var introReveal = easeOutCubic(seg(p, 0.00, 0.14));

        // 1. Background Regions: History vs Future
        ctx.save();
        ctx.fillStyle = 'rgba(247, 183, 49, 0.035)';
        fillRectSafe(ctx, padL, topPane.y, wallX - padL, topPane.h);
        fillRectSafe(ctx, padL, botPane.y, wallX - padL, botPane.h);

        ctx.fillStyle = 'rgba(56, 189, 248, 0.04)';
        fillRectSafe(ctx, wallX, topPane.y, padL + pw - wallX, topPane.h);
        fillRectSafe(ctx, wallX, botPane.y, padL + pw - wallX, botPane.h);
        ctx.restore();

        // 2. Top Pane Axes & Y-Ticks
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(topPane.x, topPane.y);
        ctx.lineTo(topPane.x, topPane.y + topPane.h);
        ctx.lineTo(topPane.x + topPane.w, topPane.y + topPane.h);
        ctx.stroke();

        for (var pt = 0; pt <= 3; pt++) {
          var pv = PRICE_MIN + (PRICE_MAX - PRICE_MIN) * (pt / 3);
          var py = topPane.y + topPane.h - (pt / 3) * topPane.h;
          if (pt > 0) {
            ctx.strokeStyle = C.grid;
            ctx.beginPath();
            ctx.moveTo(topPane.x, py);
            ctx.lineTo(topPane.x + topPane.w, py);
            ctx.stroke();
          }
          drawTag(ctx, pv.toFixed(2), topPane.x - 8, py, {
            size: 9.5, color: C.muted, align: 'right', mono: true, weight: '600'
          });
        }
        ctx.restore();

        // 3. Causal F_100 [96..100] Reference Band & Overlapping Day Highlights
        var f100X = xDayLeft(96);
        var f100W = 5 * stepX;

        ctx.save();
        ctx.globalAlpha = introReveal;
        ctx.strokeStyle = 'rgba(247, 183, 49, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        roundRectPath(ctx, f100X + 1, topPane.y + 3, f100W - 2, topPane.h - 6, 5);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        var winStartDay = 96 + kInt;
        var winEndDay = 100 + kInt;
        for (var d = winStartDay; d <= winEndDay; d++) {
          var dx = xDayLeft(d);
          var isHistOverlap = d <= 100;
          ctx.fillStyle = isHistOverlap
            ? (kInt === 0 ? 'rgba(247, 183, 49, 0.14)' : 'rgba(251, 113, 133, 0.20)')
            : 'rgba(56, 189, 248, 0.16)';
          fillRectSafe(ctx, dx + 0.5, topPane.y + 1, stepX - 1, topPane.h - 2);
          fillRectSafe(ctx, dx + 0.5, botPane.y + 1, stepX - 1, botPane.h - 2);
        }

        // 4. TradingView K-Lines in Top Pane
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, DAYS.slice(0, 6), topPane.x, topPane.y, 6 * stepX, topPane.h, {
            minPrice: PRICE_MIN,
            maxPrice: PRICE_MAX,
            gridLines: 0,
            upColor: C.up,
            downColor: C.down,
            compactWhenSparse: false,
            alpha: introReveal
          });
          root.drawTVCandles(ctx, DAYS.slice(6), wallX, topPane.y, 6 * stepX, topPane.h, {
            minPrice: PRICE_MIN,
            maxPrice: PRICE_MAX,
            gridLines: 0,
            upColor: C.up,
            downColor: C.down,
            compactWhenSparse: false,
            alpha: introReveal * (kInt === 5 ? 0.94 : 0.65)
          });
        }

        // 5. Aligned RV_5 Sub-Pane (Bottom)
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(botPane.x, botPane.y);
        ctx.lineTo(botPane.x, botPane.y + botPane.h);
        ctx.lineTo(botPane.x + botPane.w, botPane.y + botPane.h);
        ctx.stroke();

        var rvTicks = [0, RV_Y_MAX * 0.5, RV_Y_MAX];
        for (var rt = 0; rt < rvTicks.length; rt++) {
          var rvVal = rvTicks[rt];
          var ry = botPane.y + botPane.h - (rvVal / RV_Y_MAX) * botPane.h;
          if (rvVal > 0) {
            ctx.strokeStyle = C.grid;
            ctx.beginPath();
            ctx.moveTo(botPane.x, ry);
            ctx.lineTo(botPane.x + botPane.w, ry);
            ctx.stroke();
          }
          drawTag(ctx, rvVal.toFixed(1) + '%', botPane.x - 8, ry, {
            size: 9.5, color: C.muted, align: 'right', mono: true, weight: '600'
          });
        }
        ctx.restore();

        var barW = Math.max(10, stepX * 0.64);
        for (var bi = 0; bi < nDays; bi++) {
          var bDay = 95 + bi;
          var rvPct = RV5_PCT[bi];
          var bH = (rvPct / RV_Y_MAX) * (botPane.h - 8) * introReveal;
          var bx = xDayCenter(bDay) - barW * 0.5;
          var by = botPane.y + botPane.h - bH;

          var isTargetBar = bDay === winEndDay;
          var inWin = bDay >= winStartDay && bDay <= winEndDay;
          var isHistBar = bDay <= 100;

          if (bH > 0.5) {
            ctx.save();
            if (isTargetBar) {
              ctx.fillStyle = kInt === 5 ? C.fut : (kInt === 0 ? C.spot : C.warn);
              ctx.shadowColor = ctx.fillStyle;
              ctx.shadowBlur = 9;
            } else if (inWin) {
              ctx.fillStyle = isHistBar
                ? (kInt === 0 ? 'rgba(247, 183, 49, 0.55)' : 'rgba(251, 113, 133, 0.58)')
                : 'rgba(56, 189, 248, 0.52)';
            } else {
              ctx.fillStyle = isHistBar ? 'rgba(148, 163, 184, 0.28)' : 'rgba(56, 189, 248, 0.20)';
            }
            roundRectPath(ctx, bx, by, barW, bH, 2.5);
            ctx.fill();
            ctx.restore();
          }
        }

        // 6. Sliding 5-Day Window Frame
        var slideX = xDayLeft(96 + kPos);
        var slideW = 5 * stepX;
        var slideColor = kInt === 5 ? C.fut : (kInt === 0 ? C.spot : C.warn);

        ctx.save();
        if (kInt === 5) {
          ctx.shadowColor = C.fut;
          ctx.shadowBlur = 14;
        }
        ctx.strokeStyle = slideColor;
        ctx.lineWidth = kInt === 5 ? 2.4 : 2.0;
        roundRectPath(ctx, slideX + 0.5, topPane.y - 2, slideW - 1, topPane.h + 4, 6);
        ctx.stroke();
        roundRectPath(ctx, slideX + 0.5, botPane.y - 2, slideW - 1, botPane.h + 4, 6);
        ctx.stroke();
        ctx.restore();

        // 7. Causal Wall Dashed Line
        ctx.save();
        ctx.shadowColor = C.fut;
        ctx.shadowBlur = 10;
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 2.0;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(wallX, topPane.y - 6);
        ctx.lineTo(wallX, botPane.y + botPane.h + 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // 8. Right-Side Physical 5-Slot Overlap & Leakage Gauge
        var gaugeX = padL + pw + 34;
        var gaugeW = WORLD_W - gaugeX - padR; // ~258px within 750
        var gaugeY = topPane.y + 8;
        var gaugeH = botPane.y + botPane.h - gaugeY - 4;

        ctx.save();
        ctx.strokeStyle = slideColor;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(slideX + slideW, topPane.y + topPane.h * 0.5);
        ctx.lineTo(gaugeX - 8, gaugeY + gaugeH * 0.35);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        var slotGap = 9;
        var slotH = 20;
        var slotStartY = gaugeY + 38;
        var barLeft = gaugeX + 46;
        var barAvailW = Math.max(60, gaugeW - 52);

        for (var si = 0; si < 5; si++) {
          var sDay = winStartDay + si;
          var sy = slotStartY + si * (slotH + slotGap);
          var sIsHist = sDay <= 100;
          var sCol = sIsHist ? (kInt === 0 ? C.spot : C.warn) : C.fut;

          drawTag(ctx, 'D' + sDay, gaugeX + 4, sy + slotH * 0.5, {
            size: 11, color: sCol, align: 'left', mono: true
          });
          ctx.save();
          roundRectPath(ctx, barLeft, sy + 4, barAvailW, slotH - 8, 5);
          ctx.fillStyle = 'rgba(148,163,184,0.10)';
          ctx.fill();
          roundRectPath(ctx, barLeft, sy + 4, barAvailW, slotH - 8, 5);
          ctx.fillStyle = sIsHist
            ? (kInt === 0 ? 'rgba(247,183,49,0.78)' : 'rgba(251,113,133,0.82)')
            : 'rgba(56,189,248,0.84)';
          ctx.fill();
          ctx.restore();
        }

        // Bottom Leakage Ratio Bar
        var meterY = slotStartY + 5 * (slotH + slotGap) + 26;
        var meterH = 16;
        var leakFrac = overlap <= 0.001 ? 0 : clamp01(1 - kPos / 5);

        drawTag(ctx, '历史重叠率', gaugeX, meterY - 12, {
          size: 10.5, color: C.title, align: 'left'
        });
        drawTag(ctx, overlapPct + '%', gaugeX + gaugeW, meterY - 12, {
          size: 11.5, color: kInt === 5 ? C.fut : C.warn, align: 'right', mono: true
        });

        ctx.save();
        roundRectPath(ctx, gaugeX, meterY, gaugeW, meterH, 5);
        ctx.fillStyle = 'rgba(148,163,184,0.12)';
        ctx.fill();
        ctx.strokeStyle = overlap <= 0.001 ? 'rgba(56,189,248,0.45)' : C.axis;
        ctx.lineWidth = 1;
        ctx.stroke();

        if (overlap > 0.001 && leakFrac > 0.001) {
          var fillW = (gaugeW - 2) * leakFrac;
          if (fillW > 0.5) {
            roundRectPath(ctx, gaugeX + 1, meterY + 1, fillW, meterH - 2, Math.min(4, fillW * 0.5));
            ctx.fillStyle = kInt === 0 ? C.spot : C.warn;
            ctx.fill();
          }
        }
        ctx.restore();

        // 9. Shared Bottom X-Axis Ticks D95..D106
        ctx.save();
        for (var xi = 0; xi < nDays; xi++) {
          var xd = 95 + xi;
          var tx = xDayCenter(xd);
          var isOverlapDay = kInt >= 1 && kInt <= 4 && xd >= winStartDay && xd <= 100;
          var isPureFutureTarget = kInt === 5 && xd >= 101 && xd <= 105;
          var isWallDay = xd === 100;

          ctx.strokeStyle = isWallDay ? C.fut : (isOverlapDay ? C.warn : C.axis);
          ctx.lineWidth = isWallDay ? 1.5 : 1.0;
          ctx.beginPath();
          ctx.moveTo(tx, botPane.y + botPane.h);
          ctx.lineTo(tx, botPane.y + botPane.h + 5);
          ctx.stroke();

          var xCol = isOverlapDay ? C.warn : (isPureFutureTarget ? C.fut : (isWallDay ? C.ivory : C.muted));
          if (xd === 95 || xd === 97 || xd === 100 || xd === 102 || xd === 105) {
            drawTag(ctx, 'D' + xd, tx, botPane.y + botPane.h + 16, {
              size: 9.8,
              color: xCol,
              mono: true,
              weight: (isWallDay || isOverlapDay || isPureFutureTarget) ? 'bold' : '600'
            });
          }
        }
        ctx.restore();

        // ===================================================================
        // 10. OPAQUE PILLS & TEXT LABELS DRAWN LAST (Safe Zone y in [22, 418])
        // ===================================================================
        drawTag(ctx, '510880 K线', topPane.x + 2, 34, {
          size: 11, color: C.title, align: 'left', pill: true, pillBorder: 'rgba(148,163,184,0.28)'
        });

        drawTag(ctx, '← D100 | 未来 →', wallX, 34, {
          size: 10.5,
          color: C.ivory,
          align: 'center',
          pill: true,
          pillBg: C.pillBg,
          pillBorder: C.fut
        });

        drawTag(ctx, 'k = ' + kInt + ' / 5', WORLD_W - padR, 34, {
          size: 11,
          color: slideColor,
          align: 'right',
          mono: true,
          pill: true,
          pillBg: C.pillBg,
          pillBorder: slideColor
        });

        var f100PillX = Math.min(f100X + f100W * 0.5, wallX - 58);
        drawMathSafe(ctx, '\\mathcal{F}_{100}\\,[96..100]', f100PillX, topPane.y - 11, {
          size: 10,
          color: C.spot,
          align: 'center',
          baseline: 'middle',
          pill: true,
          pillBg: C.pillBg,
          pillBorder: 'rgba(247,183,49,0.55)'
        });

        drawMathSafe(ctx, '\\text{RV}_{5}\\,(\\%)', botPane.x + 2, botPane.y - 17, {
          size: 10.5, color: C.title, align: 'left', baseline: 'middle',
          pill: true, pillBg: C.pillBg, pillBorder: 'rgba(148,163,184,0.24)'
        });

        var gapMidY = topPane.y + topPane.h + gapH * 0.5 - 1;
        var winCenterX = clamp(slideX + slideW * 0.5, padL + 145, padL + pw - 62);
        if (kInt === 0) {
          drawMathSafe(ctx, '\\text{已知}\\,[96..100]', winCenterX, gapMidY, {
            size: 10.5, color: C.spot, align: 'center', baseline: 'middle',
            pill: true, pillBg: C.pillBg, pillBorder: C.spot
          });
        } else if (kInt < 5) {
          var ovRange = overlap === 1 ? 'D100' : ('D' + winStartDay + '..D100');
          drawTag(ctx, '重叠 ' + ovRange + ' (' + overlap + '天)', winCenterX, gapMidY, {
            size: 10.5, color: C.warn, align: 'center', mono: true,
            pill: true, pillBg: C.pillBg, pillBorder: C.warn
          });
        } else {
          drawMathSafe(ctx, '\\text{RV}_{5,105}\\,(0\\%\\text{ 泄漏})', winCenterX, gapMidY, {
            size: 10.5, color: C.fut, align: 'center', baseline: 'middle',
            pill: true, pillBg: C.pillBg, pillBorder: C.fut
          });
        }

        var statusSummary = kInt === 5
          ? '窗口 5 日 · 纯未来'
          : (kInt === 0 ? '窗口 5 日 · 纯历史' : '窗口 5 日 · 重合 ' + overlap + '/5');
        drawTag(ctx, statusSummary, gaugeX + gaugeW * 0.5, gaugeY + 12, {
          size: 10.8, color: slideColor, align: 'center',
          pill: true, pillBg: C.pillBg, pillBorder: slideColor
        });

        ctx.restore();
      }
    });

    if (state) {
      var customBeats = SUBTITLES.map(function (s, idx) {
        return {
          idx: idx,
          p0: s.p0,
          p1: s.p1,
          t0: s.p0 * DURATION,
          t1: s.p1 * DURATION,
          text: s.text
        };
      });
      state.duration = DURATION;
      state.learningSubCues = customBeats;
      state.learningBeats = customBeats;
      state.subCues = customBeats;
      state.beats = customBeats;
      if (typeof state.setPresentationMode === 'function') {
        state.setPresentationMode(false);
      }
    }

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
