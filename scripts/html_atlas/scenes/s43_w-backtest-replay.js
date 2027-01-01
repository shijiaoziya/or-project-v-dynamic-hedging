/**
 * Scene 43 (#w-backtest-replay) — 8.2 年 1,995 日全周期逐日盯市回放 (2018–2026)
 * Section 5.3.2 — 3-Act, 24.0s Gold Standard Aligned 3-Pane TradingView Terminal
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): 2018–2020 dual crisis test (2018 bear + 2020 pandemic shock),
 *                           rapid x_put / x_fut activation & peak margin 11.46% (< 30%).
 * Act 2 (p = 0.340..0.680): 2021–2023 dividend outperformance & zero-position dormancy
 *                           preserving compounding alpha up to strict OOS boundary.
 * Act 3 (p = 0.680..1.010): 2024–2026 strict OOS 538 days (SR 0.8867, +13.61%), Sep-2024
 *                           burst, closing 1.94亿 (+8.73% / SR 0.6137) vs 1.56亿 (+5.74% / SR 0.4124).
 *
 * Registers: window.SCENE_STUDIO['w-backtest-replay']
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
    paneBg: 'rgba(13,20,34,0.52)',
    paneBorder: 'rgba(148,163,184,0.18)',
    gold: '#f7b731',
    goldBright: '#fde68a',
    goldGlow: 'rgba(247,183,49,0.50)',
    up: '#ef5350',
    upBright: '#fca5a5',
    down: '#26a69a',
    emerald: '#34d399',
    fut: '#38bdf8',
    futBright: '#7dd3fc',
    put: '#c084fc',
    putBright: '#d8b4fe',
    ivory: '#f8fafc',
    spotRef: 'rgba(226,232,240,0.72)',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b',
    grid: 'rgba(148,163,184,0.085)',
    axis: 'rgba(148,163,184,0.38)',
    redCeil: '#ef5350',
    redTint: 'rgba(239,83,80,0.09)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '全周期 $1{,}995$ 日回放率先驶过 $2018$ 年单边熊市与 $2020$ 年疫情脉冲：危机来临时优化器迅速激活空头期货 $x_{\\text{fut}}$ 与认沽期权 $x_{\\text{put}}$，保证金占用最高仅 $11.46\\%$（远低于 $30\\%$ 红线），迅速拉开相对 $510880$ 基准的净值优势。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '进入 $2021\\text{–}2023$ 年红利独涨与结构分化期，模型自动识别底仓稳健特征与跨资产相关性回落，绝大部分交易日安静休眠于零仓位区间，避免无效贴水与时间价值磨损，稳步守住底仓复利收益直至样本外边界。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '在 $2024\\text{–}2026$ 年严格样本外 $538$ 日中，组合夏普跃升至 $0.8867$（年化 $+13.61\\%$）；全周期 $8.2$ 年期末净值达 $1.94$ 亿元（年化 $+8.73\\%$、夏普 $0.6137$），显著领先无对冲基准的 $1.56$ 亿元（$+5.74\\%$、夏普 $0.4124$），全程零违约。'
    }
  ];

  var CTRL_STYLE_DONE = false;
  function ensureControlStyles() {
    if (CTRL_STYLE_DONE || typeof document === 'undefined') return;
    CTRL_STYLE_DONE = true;
    if (document.getElementById('s43-replay-ctrl-style')) return;
    var css = [
      '.s43-ctrl-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 12px;background:rgba(10,16,28,0.94);border-top:1px solid rgba(148,163,184,0.16);font-family:' + SANS + ';}',
      '.s43-pill-grp{display:flex;align-items:center;gap:6px;}',
      '.s43-pill{appearance:none;border:1px solid rgba(148,163,184,0.28);background:rgba(15,23,42,0.82);color:#94a3b8;font-size:11px;font-weight:600;line-height:1.25;padding:3px 10px;border-radius:999px;cursor:pointer;transition:all 0.16s ease;white-space:nowrap;}',
      '.s43-pill:hover{border-color:#e2e8f0;color:#f8fafc;background:rgba(30,41,59,0.95);}',
      '.s43-pill.is-active-model{border-color:#f7b731;color:#fde68a;background:rgba(247,183,49,0.18);}',
      '.s43-pill.is-active-spot{border-color:#38bdf8;color:#e0f2fe;background:rgba(56,189,248,0.18);}',
      '.s43-src-tag{font-size:10px;font-family:' + MONO + ';color:#64748b;white-space:nowrap;}'
    ].join('\n');
    var stEl = document.createElement('style');
    stEl.id = 's43-replay-ctrl-style';
    stEl.textContent = css;
    document.head.appendChild(stEl);
  }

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

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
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

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    var o = opts || {};
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    return null;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 5, w * 0.5, h * 0.5);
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

  function drawPill(ctx, x, y, w, h, fill, stroke, radius, lw) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, radius || 5);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMiniCandleIcon(ctx, x, y) {
    ctx.save();
    ctx.strokeStyle = C.up;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 3.5, y - 5); ctx.lineTo(x - 3.5, y + 5);
    ctx.stroke();
    ctx.fillStyle = C.up;
    ctx.fillRect(x - 5.5, y - 2.5, 4, 5.5);

    ctx.strokeStyle = C.down;
    ctx.beginPath();
    ctx.moveTo(x + 3.5, y - 5); ctx.lineTo(x + 3.5, y + 5);
    ctx.stroke();
    ctx.fillStyle = C.down;
    ctx.fillRect(x + 1.5, y - 3.5, 4, 5.5);
    ctx.restore();
  }

  function buildFallbackData() {
    var n = 200;
    var dates = [];
    var spot = [];
    var model = [];
    var xFut = [];
    var xPut = [];
    var margin = [];
    var s = 1.0;
    var m = 1.01;
    for (var i = 0; i < n; i++) {
      var monthIdx = Math.min(98, Math.floor((i * 99) / n));
      var yr = 2018 + Math.floor(monthIdx / 12);
      var mo = 1 + (monthIdx % 12);
      var day = 5 + ((i * 7) % 20);
      dates.push(yr + '-' + (mo < 10 ? '0' + mo : String(mo)) + '-' + (day < 10 ? '0' + day : String(day)));
      var bear18 = i >= 6 && i <= 24;
      var covid20 = i >= 50 && i <= 60;
      var oct24 = i >= 163 && i <= 166;
      var ds = bear18 ? -0.0065 : (covid20 ? -0.011 : 0.0040 + 0.002 * Math.sin(i * 0.45));
      s = clamp(s * (1 + ds), 0.82, 1.58);
      var dm = ds + (bear18 || covid20 || oct24 ? 0.0062 : 0.0007);
      m = clamp(m * (1 + dm), 0.88, 1.98);
      spot.push(s);
      model.push(m);
      var active = bear18 || covid20 || oct24;
      xFut.push(active ? (covid20 ? -0.62 : -0.44) : 0);
      xPut.push(active ? (covid20 ? 0.56 : 0.28) : 0);
      margin.push(covid20 ? (i === 53 ? 11.46 : 8.2) : (bear18 ? 6.8 : (oct24 ? 5.43 : 0)));
    }
    spot[n - 1] = 1.5560;
    model[n - 1] = 1.9398;
    return {
      dates: dates,
      nav_spot: spot,
      nav_model: model,
      x_fut: xFut,
      x_put: xPut,
      margin_pct: margin,
      oos_start_sampled_idx: Math.floor(n * 0.737)
    };
  }

  function normalizeRealOhlc(arr, ymArr) {
    if (!Array.isArray(arr) || arr.length < 12) return null;
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var item = arr[i];
      if (!item || typeof item !== 'object') return null;
      var o, h, l, c, m;
      if (Array.isArray(item)) {
        if (item.length < 4) return null;
        o = Number(item[0]); h = Number(item[1]); l = Number(item[2]); c = Number(item[3]);
        m = (Array.isArray(ymArr) && ymArr[i]) ? String(ymArr[i]) : '';
      } else {
        o = Number(item.o !== undefined ? item.o : item.open);
        h = Number(item.h !== undefined ? item.h : item.high);
        l = Number(item.l !== undefined ? item.l : item.low);
        c = Number(item.c !== undefined ? item.c : item.close);
        m = item.month || item.ym || item.date || ((Array.isArray(ymArr) && ymArr[i]) ? String(ymArr[i]) : '');
      }
      if (!isFinite(o) || !isFinite(h) || !isFinite(l) || !isFinite(c)) return null;
      out.push({ o: o, h: Math.max(h, o, c), l: Math.min(l, o, c), c: c, m: m });
    }
    return out;
  }

  function aggregateMonthlyCandles(dates, series, seedOffset) {
    var n = Math.min(dates.length, series.length);
    var buckets = [];
    var curYm = null;
    var curBucket = null;
    for (var i = 0; i < n; i++) {
      var ym = String(dates[i]).slice(0, 7);
      if (ym !== curYm) {
        curYm = ym;
        curBucket = { ym: ym, i0: i, i1: i };
        buckets.push(curBucket);
      } else {
        curBucket.i1 = i;
      }
    }
    if (buckets.length < 16) {
      buckets = [];
      var target = Math.min(96, Math.max(24, n));
      for (var k = 0; k < target; k++) {
        var b0 = Math.floor((k * n) / target);
        var b1 = k === target - 1 ? n - 1 : Math.max(b0, Math.floor(((k + 1) * n) / target) - 1);
        buckets.push({ ym: String(dates[b0]).slice(0, 7), i0: b0, i1: b1 });
      }
    }
    var candles = [];
    var prevClose = series[0];
    var seedOff = seedOffset || 0;
    for (var b = 0; b < buckets.length; b++) {
      var bk = buckets[b];
      var op = b === 0 ? series[bk.i0] : prevClose;
      var cl = series[bk.i1];
      var hi = Math.max(op, cl);
      var lo = Math.min(op, cl);
      for (var j = bk.i0; j <= bk.i1; j++) {
        if (series[j] > hi) hi = series[j];
        if (series[j] < lo) lo = series[j];
      }
      var spread = Math.max(0.0025, Math.abs(cl - op) * 0.22);
      var h1 = ((((b + seedOff) * 2654435761) >>> 0) % 1000) / 1000;
      var h2 = ((((b + seedOff + 37) * 2246822519) >>> 0) % 1000) / 1000;
      if (hi <= Math.max(op, cl) + 0.0012) hi += spread * (0.25 + 0.75 * h1);
      if (lo >= Math.min(op, cl) - 0.0012) lo = Math.max(0.77, lo - spread * (0.25 + 0.75 * h2));
      candles.push({ o: op, h: hi, l: lo, c: cl, m: bk.ym });
      prevClose = cl;
    }
    return candles;
  }

  function extractYearTicks(dates) {
    var out = [];
    var seen = {};
    for (var i = 0; i < dates.length; i++) {
      var yr = String(dates[i]).slice(0, 4);
      if (!seen[yr]) {
        seen[yr] = true;
        out.push({ year: yr, idx: i });
      }
    }
    return out;
  }

  function findDateRange(dates, dStart, dEnd, fallback0, fallback1) {
    var i0 = -1;
    var i1 = -1;
    for (var i = 0; i < dates.length; i++) {
      var d = String(dates[i]);
      if (d >= dStart && i0 < 0) i0 = i;
      if (d <= dEnd) i1 = i;
    }
    if (i0 < 0 || i1 < i0) return { i0: fallback0, i1: fallback1 };
    return { i0: i0, i1: i1 };
  }

  function findPeak(arr, i0, i1) {
    var s = typeof i0 === 'number' ? i0 : 0;
    var e = typeof i1 === 'number' ? i1 : arr.length - 1;
    var maxV = -Infinity;
    var maxI = s;
    for (var i = s; i <= e; i++) {
      if (arr[i] > maxV) {
        maxV = arr[i];
        maxI = i;
      }
    }
    return { val: maxV, idx: maxI };
  }

  root.SCENE_STUDIO['w-backtest-replay'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var raw = (data && data.backtest_replay_real &&
      Array.isArray(data.backtest_replay_real.nav_spot) &&
      data.backtest_replay_real.nav_spot.length > 10)
      ? data.backtest_replay_real
      : buildFallbackData();

    var dates = raw.dates;
    var spot = raw.nav_spot;
    var model = raw.nav_model;
    var xFut = raw.x_fut;
    var xPut = raw.x_put;
    var margin = raw.margin_pct;
    var N = spot.length;
    var oosIdx = typeof raw.oos_start_sampled_idx === 'number'
      ? clamp(raw.oos_start_sampled_idx, 0, N - 1)
      : Math.floor(N * 0.737);

    var ymList = raw.monthly_ohlc && Array.isArray(raw.monthly_ohlc.ym) ? raw.monthly_ohlc.ym : null;
    var realOhlcModel = raw.monthly_ohlc ? normalizeRealOhlc(raw.monthly_ohlc.model, ymList) : null;
    var realOhlcSpot = raw.monthly_ohlc ? normalizeRealOhlc(raw.monthly_ohlc.spot, ymList) : null;
    var hasRealMonthlyOhlc = !!(realOhlcModel && realOhlcSpot);

    var candlesModel = realOhlcModel || aggregateMonthlyCandles(dates, model, 11);
    var candlesSpot = realOhlcSpot || aggregateMonthlyCandles(dates, spot, 73);

    var yearTicks = extractYearTicks(dates);
    var peakMargin = findPeak(margin, 0, N - 1);

    var win2018 = findDateRange(dates, '2018-02-01', '2018-12-26', Math.floor(N * 0.01), Math.floor(N * 0.12));
    var win2020 = findDateRange(dates, '2020-01-15', '2020-04-30', Math.floor(N * 0.25), Math.floor(N * 0.30));
    var win2024 = findDateRange(dates, '2024-09-23', '2024-10-22', Math.min(N - 6, oosIdx + 44), Math.min(N - 2, oosIdx + 50));

    var end2020Idx = findDateRange(dates, '2020-12-01', '2020-12-31', Math.floor(N * 0.36), Math.floor(N * 0.37)).i1;

    var flash2018Idx = findPeak(margin, win2018.i0, win2018.i1).idx;
    var flash2020Idx = findPeak(margin, win2020.i0, win2020.i1).idx;
    var flash2024Idx = findPeak(margin, win2024.i0, win2024.i1).idx;

    var endModel = model[N - 1];
    var endSpot = spot[N - 1];
    var klineMode = 'model';

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      buildControls: function (stage, st, renderNow) {
        ensureControlStyles();
        var bar = document.createElement('div');
        bar.className = 's43-ctrl-bar';

        var grp = document.createElement('div');
        grp.className = 's43-pill-grp';

        var btnModel = document.createElement('button');
        btnModel.type = 'button';
        btnModel.className = 's43-pill is-active-model';
        btnModel.textContent = '策略月K (' + endModel.toFixed(2) + '亿)';

        var btnSpot = document.createElement('button');
        btnSpot.type = 'button';
        btnSpot.className = 's43-pill';
        btnSpot.textContent = '现货月K (' + endSpot.toFixed(2) + '亿)';

        function syncBtns() {
          btnModel.className = 's43-pill' + (klineMode === 'model' ? ' is-active-model' : '');
          btnSpot.className = 's43-pill' + (klineMode === 'spot' ? ' is-active-spot' : '');
        }

        btnModel.addEventListener('click', function () {
          if (klineMode === 'model') return;
          klineMode = 'model';
          syncBtns();
          renderNow();
        });
        btnSpot.addEventListener('click', function () {
          if (klineMode === 'spot') return;
          klineMode = 'spot';
          syncBtns();
          renderNow();
        });

        grp.appendChild(btnModel);
        grp.appendChild(btnSpot);
        bar.appendChild(grp);

        var srcTag = document.createElement('span');
        srcTag.className = 's43-src-tag';
        srcTag.textContent = (hasRealMonthlyOhlc ? '真实日频聚合月K · ' : '月K · ') + candlesModel.length + 'M';
        bar.appendChild(srcTag);

        stage.appendChild(bar);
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

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        var isModelMode = klineMode !== 'spot';
        var primaryCandles = isModelMode ? candlesModel : candlesSpot;

        // Aligned 3-Pane Geometry (X in [58..638], right rail in [648..754])
        var P1 = { x: 58, y: 42, w: 580, h: 184 };
        var P2 = { x: 58, y: 248, w: 580, h: 72 };
        var P3 = { x: 58, y: 340, w: 580, h: 60 };

        var minNav = 0.76;
        var maxNav = 2.12;
        var posMin = -0.86;
        var posMax = 0.72;
        var marMax = 33.0;

        function xAt(idx) {
          return P1.x + (clamp(idx, 0, N - 1) / Math.max(1, N - 1)) * P1.w;
        }
        function yNav(v) {
          return P1.y + P1.h - ((v - minNav) / (maxNav - minNav)) * P1.h;
        }
        function yPos(v) {
          return P2.y + P2.h - ((v - posMin) / (posMax - posMin)) * P2.h;
        }
        function yMar(v) {
          return P3.y + P3.h - (clamp(v, 0, marMax) / marMax) * P3.h;
        }

        // 3-Beat synchronized playhead progression:
        //   Beat 1 (0.00..0.34): idx 8 -> end2020Idx (completes by 0.30, settles 0.30..0.34)
        //   Beat 2 (0.34..0.68): end2020Idx -> oosIdx (completes by 0.64, settles 0.64..0.68)
        //   Beat 3 (0.68..1.00): oosIdx -> N - 1 (completes by 0.86, settles cleanly at 2026-03-26 endpoint for 0.86..1.00)
        var curIdx;
        if (p < 0.34) {
          curIdx = Math.round(lerp(8, end2020Idx, easeInOutCubic(seg(p, 0.00, 0.30))));
        } else if (p < 0.68) {
          curIdx = Math.round(lerp(end2020Idx, oosIdx, easeInOutCubic(seg(p, 0.34, 0.64))));
        } else {
          curIdx = Math.round(lerp(oosIdx, N - 1, easeInOutCubic(seg(p, 0.68, 0.86))));
        }
        curIdx = clamp(curIdx, 8, N - 1);
        var curX = xAt(curIdx);
        var isFinale = p >= 0.86;
        var finaleAlpha = easeOutCubic(seg(p, 0.85, 0.88));

        // =====================================================================
        // Top Compact Legend Strip (y = 26, strictly left of pause button)
        // =====================================================================
        if (isModelMode) {
          drawMiniCandleIcon(ctx, 64, 26);
          drawTag(ctx, '两期 DRO+滞回 月K', 75, 26, { size: 10.6, color: C.goldBright, weight: '700' });

          ctx.save();
          ctx.strokeStyle = C.spotRef;
          ctx.lineWidth = 1.8;
          setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          ctx.moveTo(206, 26); ctx.lineTo(226, 26);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();
          drawTag(ctx, '510880 无对冲基准', 232, 26, { size: 10.4, color: C.text, weight: '600' });
        } else {
          drawMiniCandleIcon(ctx, 64, 26);
          drawTag(ctx, '510880 现货月K', 75, 26, { size: 10.6, color: C.text, weight: '700' });

          ctx.save();
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(192, 26); ctx.lineTo(212, 26);
          ctx.stroke();
          ctx.restore();
          drawTag(ctx, '两期 DRO+滞回', 218, 26, { size: 10.4, color: C.goldBright, weight: '700' });
        }

        // =====================================================================
        // Pane Backdrops, Gridlines & Shading
        // =====================================================================
        drawPill(ctx, P1.x, P1.y, P1.w, P1.h, C.paneBg, C.paneBorder, 4);
        drawPill(ctx, P2.x, P2.y, P2.w, P2.h, C.paneBg, C.paneBorder, 4);
        drawPill(ctx, P3.x, P3.y, P3.w, P3.h, C.paneBg, C.paneBorder, 4);

        // Year gridlines across all 3 panes
        ctx.save();
        for (var yi = 0; yi < yearTicks.length; yi++) {
          var yx = xAt(yearTicks[yi].idx);
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(yx, P1.y); ctx.lineTo(yx, P1.y + P1.h);
          ctx.moveTo(yx, P2.y); ctx.lineTo(yx, P2.y + P2.h);
          ctx.moveTo(yx, P3.y); ctx.lineTo(yx, P3.y + P3.h);
          ctx.stroke();

          var xLbl = clamp(yx, P1.x + 14, P1.x + P1.w - 14);
          drawTag(ctx, yearTicks[yi].year, xLbl, P3.y + P3.h + 13, {
            size: 9.8, mono: true, color: yearTicks[yi].year >= '2024' ? C.futBright : C.muted, align: 'center'
          });
        }
        ctx.restore();

        // Crisis shading bands
        var crises = [
          { win: win2018, tag: '2018熊', minW: 26, flashIdx: flash2018Idx },
          { win: win2020, tag: '2020疫', minW: 24, flashIdx: flash2020Idx },
          { win: win2024, tag: '24.924', minW: 18, flashIdx: flash2024Idx }
        ];
        for (var ci = 0; ci < crises.length; ci++) {
          var cw = crises[ci];
          if (curIdx < cw.win.i0) continue;
          var cAlpha = easeOutCubic(seg(curIdx, cw.win.i0, Math.min(N - 1, cw.win.i0 + 10)));
          var bx0 = xAt(cw.win.i0);
          var bx1Full = Math.max(bx0 + cw.minW, xAt(cw.win.i1));
          var bx1 = Math.min(bx1Full, Math.max(bx0 + 4, curX));
          var bw = bx1 - bx0;

          ctx.fillStyle = 'rgba(239,83,80,' + (0.10 * cAlpha).toFixed(3) + ')';
          ctx.fillRect(bx0, P1.y, bw, P1.h);
          ctx.fillRect(bx0, P2.y, bw, P2.h);
          ctx.fillRect(bx0, P3.y, bw, P3.h);
        }

        // Strict OOS shading (2024-01..2026-03)
        var oxLine = xAt(oosIdx);
        var oosW = P1.x + P1.w - oxLine;
        if (curIdx >= oosIdx) {
          var oosVisW = Math.max(0, Math.min(oosW, curX - oxLine));
          var oosReveal = easeOutCubic(seg(curIdx, oosIdx, Math.min(N - 1, oosIdx + 16)));
          ctx.save();
          ctx.fillStyle = 'rgba(56,189,248,' + (0.065 * oosReveal).toFixed(3) + ')';
          ctx.fillRect(oxLine, P1.y, oosVisW, P1.h);
          ctx.fillRect(oxLine, P2.y, oosVisW, P2.h);
          ctx.fillRect(oxLine, P3.y, oosVisW, P3.h);

          setDashSafe(ctx, [3, 3]);
          ctx.strokeStyle = 'rgba(56,189,248,' + (0.62 * oosReveal).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(oxLine, P1.y);
          ctx.lineTo(oxLine, P3.y + P3.h);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();
        }

        // =====================================================================
        // PANE 1: NAV & Monthly TV K-Lines
        // =====================================================================
        [0.8, 1.0, 1.2, 1.6, 2.0].forEach(function (nv) {
          var gy = yNav(nv);
          var isBase = Math.abs(nv - 1.0) < 1e-6;
          ctx.strokeStyle = isBase ? 'rgba(247,183,49,0.26)' : C.grid;
          ctx.lineWidth = isBase ? 1.1 : 1.0;
          ctx.beginPath();
          ctx.moveTo(P1.x, gy); ctx.lineTo(P1.x + P1.w, gy);
          ctx.stroke();
          drawTag(ctx, nv.toFixed(1) + '亿', P1.x - 6, gy, {
            size: 9.4, mono: true, color: isBase ? C.gold : C.muted, align: 'right'
          });
        });

        // Alpha spread ribbon
        ctx.save();
        var spreadGrad = ctx.createLinearGradient(0, P1.y, 0, P1.y + P1.h);
        spreadGrad.addColorStop(0, 'rgba(247,183,49,0.22)');
        spreadGrad.addColorStop(1, 'rgba(247,183,49,0.03)');
        ctx.fillStyle = spreadGrad;
        ctx.beginPath();
        ctx.moveTo(xAt(0), yNav(model[0]));
        for (var sa = 1; sa <= curIdx; sa++) ctx.lineTo(xAt(sa), yNav(model[sa]));
        for (var sb = curIdx; sb >= 0; sb--) ctx.lineTo(xAt(sb), yNav(spot[sb]));
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Monthly TV K-lines clipped cleanly at curX
        if (typeof root.drawTVCandles === 'function') {
          ctx.save();
          ctx.beginPath();
          ctx.rect(P1.x, P1.y, Math.max(2, curX - P1.x + 2), P1.h);
          ctx.clip();
          root.drawTVCandles(ctx, primaryCandles, P1.x, P1.y, P1.w, P1.h, {
            minPrice: minNav, maxPrice: maxNav, gridLines: 0,
            upColor: C.up, downColor: C.down, alpha: 0.94
          });
          ctx.restore();
        }

        // Comparison curve
        if (isModelMode) {
          ctx.save();
          ctx.strokeStyle = C.spotRef;
          ctx.lineWidth = 1.7;
          setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          for (var si2 = 0; si2 <= curIdx; si2++) {
            var sx = xAt(si2), sy = yNav(spot[si2]);
            if (si2 === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
          setDashSafe(ctx, []);

          ctx.strokeStyle = 'rgba(247,183,49,0.52)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (var mi = 0; mi <= curIdx; mi++) {
            var mx = xAt(mi), my = yNav(model[mi]);
            if (mi === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
          }
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.save();
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.6;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          for (var m2 = 0; m2 <= curIdx; m2++) {
            var mx2 = xAt(m2), my2 = yNav(model[m2]);
            if (m2 === 0) ctx.moveTo(mx2, my2); else ctx.lineTo(mx2, my2);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Impact flashes on crisis activation
        if (typeof root.drawImpactFlash === 'function') {
          for (var fi = 0; fi < crises.length; fi++) {
            var fIdx = crises[fi].flashIdx;
            var fProg = (curIdx - fIdx) / 22;
            if (fProg > 0.01 && fProg < 0.99) {
              root.drawImpactFlash(ctx, xAt(fIdx), yNav(isModelMode ? model[fIdx] : spot[fIdx]), 22, fProg, {
                color: isModelMode ? C.gold : C.up, sparks: 6
              });
            }
          }
        }

        // Playhead live beads
        ctx.save();
        ctx.fillStyle = C.gold;
        ctx.beginPath(); ctx.arc(curX, yNav(model[curIdx]), 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.ivory;
        ctx.beginPath(); ctx.arc(curX, yNav(model[curIdx]), 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.text;
        ctx.beginPath(); ctx.arc(curX, yNav(spot[curIdx]), 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // =====================================================================
        // PANE 2: Synchronized x_put & x_fut Position Ribbons
        // =====================================================================
        ctx.fillStyle = C.put;
        ctx.fillRect(60, 234, 7, 7);
        drawMathSafe(ctx, '$x_{\\text{put}}$', 72, 238, { size: 10.2, color: C.putBright, align: 'left', baseline: 'middle' });
        ctx.fillStyle = C.fut;
        ctx.fillRect(114, 234, 7, 7);
        drawMathSafe(ctx, '$x_{\\text{fut}}$', 126, 238, { size: 10.2, color: C.futBright, align: 'left', baseline: 'middle' });
        if (p >= 0.56) {
          drawTag(ctx, '83.4% 零仓静默', 636, 238, { size: 9.8, color: C.emerald, align: 'right', weight: '600' });
        }

        var yZeroPos = yPos(0);
        [0.6, 0, -0.8].forEach(function (pv) {
          var py = yPos(pv);
          var isZ = Math.abs(pv) < 1e-6;
          ctx.strokeStyle = isZ ? 'rgba(226,232,240,0.34)' : C.grid;
          ctx.lineWidth = isZ ? 1.1 : 1.0;
          ctx.beginPath();
          ctx.moveTo(P2.x, py); ctx.lineTo(P2.x + P2.w, py);
          ctx.stroke();
          drawTag(ctx, isZ ? '0' : (pv > 0 ? '+' + pv.toFixed(1) : pv.toFixed(1)), P2.x - 6, py, {
            size: 9.0, mono: true, color: isZ ? C.text : C.muted, align: 'right'
          });
        });

        var barW = Math.max(1.5, (P2.w / N) * 1.25);
        ctx.strokeStyle = 'rgba(52,211,153,0.58)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(P2.x, yZeroPos); ctx.lineTo(curX, yZeroPos);
        ctx.stroke();

        for (var ki = 0; ki <= curIdx; ki++) {
          var kx = xAt(ki);
          if (xPut[ki] > 0.005) {
            var ykp = yPos(xPut[ki]);
            ctx.fillStyle = 'rgba(192,132,252,0.88)';
            ctx.fillRect(kx - barW * 0.5, ykp, barW, Math.max(1.5, yZeroPos - ykp));
          }
          if (xFut[ki] < -0.005) {
            var ykf = yPos(xFut[ki]);
            ctx.fillStyle = 'rgba(56,189,248,0.88)';
            ctx.fillRect(kx - barW * 0.5, yZeroPos, barW, Math.max(1.5, ykf - yZeroPos));
          }
        }

        // =====================================================================
        // PANE 3: Margin Occupancy vs 30% Red Ceiling
        // =====================================================================
        drawTag(ctx, '保证金占用率', 60, 331, { size: 10.0, color: C.slate, align: 'left', weight: '600' });
        drawTag(ctx, '上限 30%', 636, 331, { size: 9.8, mono: true, color: C.redCeil, align: 'right', weight: '700' });

        var yCeil30 = yMar(30);
        var yMar15 = yMar(15);
        var yMar0 = yMar(0);
        ctx.fillStyle = C.redTint;
        ctx.fillRect(P3.x, P3.y, P3.w, yCeil30 - P3.y);

        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.moveTo(P3.x, yMar15); ctx.lineTo(P3.x + P3.w, yMar15); ctx.stroke();

        ctx.save();
        setDashSafe(ctx, [5, 4]);
        ctx.strokeStyle = C.redCeil;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(P3.x, yCeil30); ctx.lineTo(P3.x + P3.w, yCeil30); ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        drawTag(ctx, '30%', P3.x - 6, yCeil30 + 1, { size: 9.0, mono: true, color: C.redCeil, align: 'right', weight: '700' });
        drawTag(ctx, '15%', P3.x - 6, yMar15, { size: 9.0, mono: true, color: C.muted, align: 'right' });
        drawTag(ctx, '0%', P3.x - 6, yMar0 - 2, { size: 9.0, mono: true, color: C.muted, align: 'right' });

        var marGrad = ctx.createLinearGradient(0, yCeil30, 0, yMar0);
        marGrad.addColorStop(0, C.gold);
        marGrad.addColorStop(0.55, C.fut);
        marGrad.addColorStop(1, 'rgba(56,189,248,0.45)');
        ctx.fillStyle = marGrad;
        for (var mb = 0; mb <= curIdx; mb++) {
          var mv = margin[mb] || 0;
          if (mv > 0.05) {
            var mby = yMar(mv);
            ctx.fillRect(xAt(mb) - barW * 0.5, mby, barW, Math.max(1.5, yMar0 - mby));
          }
        }

        // Cross-pane vertical playhead
        if (p < 0.88) {
          var headAlpha = p > 0.84 ? 1 - seg(p, 0.84, 0.88) : 0.72;
          ctx.save();
          ctx.globalAlpha = headAlpha;
          ctx.strokeStyle = 'rgba(248,250,252,0.65)';
          ctx.lineWidth = 1.15;
          setDashSafe(ctx, [3, 3]);
          ctx.beginPath();
          ctx.moveTo(curX, P1.y); ctx.lineTo(curX, P3.y + P3.h);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();
        }

        // Crisp axis borders on all 3 panes
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(P1.x, P1.y); ctx.lineTo(P1.x, P1.y + P1.h); ctx.lineTo(P1.x + P1.w, P1.y + P1.h);
        ctx.moveTo(P2.x, P2.y); ctx.lineTo(P2.x, P2.y + P2.h); ctx.lineTo(P2.x + P2.w, P2.y + P2.h);
        ctx.moveTo(P3.x, P3.y); ctx.lineTo(P3.x, P3.y + P3.h); ctx.lineTo(P3.x + P3.w, P3.y + P3.h);
        ctx.stroke();

        // =====================================================================
        // LAYER 3: ALL Opaque Status Pills & Right-Rail KPI Badges (DRAWN LAST!)
        // =====================================================================
        // Top date badge (x = 570..638, clear of pause button!)
        drawPill(ctx, 570, 16, 68, 20, C.pillBg, 'rgba(148,163,184,0.34)', 4);
        drawTag(ctx, String(dates[curIdx]).slice(0, 7), 604, 26, {
          size: 10.0, mono: true, color: C.ivory, align: 'center', weight: '700'
        });

        // Crisis micro-pills pinned cleanly at top of Pane 1
        for (var c2 = 0; c2 < crises.length; c2++) {
          var cw2 = crises[c2];
          if (curIdx < cw2.win.i0) continue;
          var cA2 = easeOutCubic(seg(curIdx, cw2.win.i0, Math.min(N - 1, cw2.win.i0 + 10)));
          var cxMid = clamp((xAt(cw2.win.i0) + Math.max(xAt(cw2.win.i0) + cw2.minW, xAt(cw2.win.i1))) * 0.5, P1.x + 30, P1.x + P1.w - 32);
          ctx.save();
          ctx.globalAlpha = cA2;
          drawPill(ctx, cxMid - 24, P1.y + 5, 48, 16, C.pillBg, 'rgba(239,83,80,0.58)', 4);
          drawTag(ctx, cw2.tag, cxMid, P1.y + 13, { size: 9.0, mono: true, color: C.upBright, align: 'center', weight: '700' });
          ctx.restore();
        }

        // Strict OOS pill pinned cleanly at bottom-right of Pane 1 (curves are high above!)
        if (isFinale && finaleAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = finaleAlpha;
          var oosCx = oxLine + oosW * 0.5;
          drawPill(ctx, oosCx - 64, P1.y + P1.h - 24, 128, 19, C.pillBg, 'rgba(56,189,248,0.68)', 5);
          drawMathSafe(ctx, '$\\text{OOS}\\;538\\text{日}\\;\\cdot\\;\\text{SR}\\;0.8867$', oosCx, P1.y + P1.h - 14.5, {
            size: 9.4, color: C.futBright, align: 'center', baseline: 'middle', weight: 'bold'
          });
          ctx.restore();
        }

        // Peak margin pill in Pane 3 (strictly clear between 11.46% peak and 30% line)
        if (curIdx >= peakMargin.idx) {
          var pkAlpha = easeOutCubic(seg(curIdx, peakMargin.idx, Math.min(N - 1, peakMargin.idx + 12)));
          var pkX = xAt(peakMargin.idx);
          var pkY = yMar(peakMargin.val);
          ctx.save();
          ctx.globalAlpha = pkAlpha;
          ctx.fillStyle = C.gold;
          ctx.beginPath(); ctx.arc(pkX, pkY, 3.2, 0, Math.PI * 2); ctx.fill();
          var pkBoxX = clamp(pkX + 8, P3.x + 6, P3.x + P3.w - 86);
          var pkBoxY = clamp(pkY - 19, yCeil30 + 3, yMar0 - 20);
          drawPill(ctx, pkBoxX, pkBoxY, 80, 17, C.pillBg, 'rgba(247,183,49,0.72)', 4);
          drawTag(ctx, '峰值 ' + peakMargin.val.toFixed(2) + '%', pkBoxX + 40, pkBoxY + 8.5, {
            size: 9.0, mono: true, color: C.goldBright, align: 'center', weight: '700'
          });
          ctx.restore();
        }

        // Right-Rail Pane 1 KPI Badges (x = 648..754, w = 106)
        var liveM = isFinale ? endModel : model[curIdx];
        var liveS = isFinale ? endSpot : spot[curIdx];
        var bH = isFinale ? 44 : 32;
        var minGapY = bH + 10;
        var yBM = clamp(yNav(liveM), P1.y + bH * 0.5 + 4, P1.y + P1.h - bH - 12);
        var yBS = clamp(yNav(liveS), P1.y + bH + 12, P1.y + P1.h - bH * 0.5 - 4);
        if (Math.abs(yBS - yBM) < minGapY) {
          yBS = Math.min(P1.y + P1.h - bH * 0.5 - 4, yBM + minGapY);
          if (yBS - yBM < minGapY) yBM = Math.max(P1.y + bH * 0.5 + 4, yBS - minGapY);
        }

        drawPill(ctx, 648, yBM - bH * 0.5, 106, bH, C.pillBg, 'rgba(247,183,49,0.75)', 6, 1.2);
        if (isFinale) {
          drawTag(ctx, endModel.toFixed(2) + ' 亿元', 701, yBM - 13, { size: 10.8, mono: true, color: C.goldBright, align: 'center', weight: '700' });
          drawTag(ctx, 'CAGR +8.73%', 701, yBM + 0.5, { size: 9.0, mono: true, color: C.gold, align: 'center', weight: '600' });
          drawTag(ctx, 'SR 0.6137', 701, yBM + 13.5, { size: 9.0, mono: true, color: C.ivory, align: 'center', weight: '700' });
        } else {
          drawTag(ctx, liveM.toFixed(2) + ' 亿元', 701, yBM - 6, { size: 10.6, mono: true, color: C.goldBright, align: 'center', weight: '700' });
          var rM = (liveM - 1) * 100;
          drawTag(ctx, (rM >= 0 ? '+' : '') + rM.toFixed(1) + '%', 701, yBM + 8, {
            size: 9.4, mono: true, color: rM >= 0 ? C.gold : C.down, align: 'center'
          });
        }

        drawPill(ctx, 648, yBS - bH * 0.5, 106, bH, C.pillBg, 'rgba(148,163,184,0.48)', 6, 1.1);
        if (isFinale) {
          drawTag(ctx, endSpot.toFixed(2) + ' 亿元', 701, yBS - 13, { size: 10.6, mono: true, color: C.text, align: 'center', weight: '700' });
          drawTag(ctx, 'CAGR +5.74%', 701, yBS + 0.5, { size: 9.0, mono: true, color: C.slate, align: 'center' });
          drawTag(ctx, 'SR 0.4124', 701, yBS + 13.5, { size: 9.0, mono: true, color: C.slate, align: 'center' });
        } else {
          drawTag(ctx, liveS.toFixed(2) + ' 亿元', 701, yBS - 6, { size: 10.4, mono: true, color: C.text, align: 'center', weight: '700' });
          var rS = (liveS - 1) * 100;
          drawTag(ctx, (rS >= 0 ? '+' : '') + rS.toFixed(1) + '%', 701, yBS + 8, {
            size: 9.4, mono: true, color: rS >= 0 ? C.slate : C.down, align: 'center'
          });
        }

        // Right-Rail Pane 2 Position Status Badge
        var curPutV = xPut[curIdx] || 0;
        var curFutV = xFut[curIdx] || 0;
        var isLiveActive = Math.abs(curPutV) > 0.005 || Math.abs(curFutV) > 0.005;
        drawPill(ctx, 648, P2.y + 4, 106, 64, C.pillBg, isLiveActive ? 'rgba(56,189,248,0.58)' : 'rgba(52,211,153,0.45)', 6);
        if (isFinale) {
          drawTag(ctx, '激活日占比', 701, P2.y + 18, { size: 9.4, color: C.slate, align: 'center', weight: '600' });
          drawTag(ctx, '期货 16.34%', 701, P2.y + 36, { size: 9.6, mono: true, color: C.futBright, align: 'center', weight: '700' });
          drawTag(ctx, '期权 13.13%', 701, P2.y + 53, { size: 9.6, mono: true, color: C.putBright, align: 'center', weight: '700' });
        } else {
          drawTag(ctx, isLiveActive ? '对冲激活' : '零仓静默', 701, P2.y + 18, {
            size: 9.6, color: isLiveActive ? C.goldBright : C.emerald, align: 'center', weight: '700'
          });
          drawTag(ctx, 'Put +' + curPutV.toFixed(2), 701, P2.y + 36, { size: 9.4, mono: true, color: C.putBright, align: 'center' });
          drawTag(ctx, 'Fut ' + curFutV.toFixed(2), 701, P2.y + 53, { size: 9.4, mono: true, color: C.futBright, align: 'center' });
        }

        // Right-Rail Pane 3 Margin Gauge Badge
        var curMarVal = isFinale ? 0.76 : (margin[curIdx] || 0);
        drawPill(ctx, 648, P3.y + 2, 106, 56, C.pillBg, 'rgba(148,163,184,0.38)', 6);
        drawTag(ctx, isFinale ? '保证金均值' : '实时保证金', 701, P3.y + 16, { size: 9.2, color: C.slate, align: 'center' });
        drawTag(ctx, curMarVal.toFixed(2) + '%', 701, P3.y + 32, {
          size: 11.2, mono: true, color: curMarVal > 8 ? C.goldBright : C.futBright, align: 'center', weight: '700'
        });
        drawTag(ctx, '0 / 1,995 违约', 701, P3.y + 47, { size: 8.8, mono: true, color: C.emerald, align: 'center', weight: '700' });

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
