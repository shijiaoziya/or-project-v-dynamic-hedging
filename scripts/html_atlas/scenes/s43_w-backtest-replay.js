/**
 * Scene 43 (#w-backtest-replay): 八年全周期回放 (2018-2026)
 * Aligned 3-Pane TradingView Terminal (zoom = 1.0, 720x440):
 *   Pane 1 (Top Main): Real Monthly TradingView K-lines of OUR HEDGED STRATEGY
 *                      (data.backtest_replay_real.monthly_ohlc.model, 1.00亿 -> 1.94亿,
 *                      +8.73% CAGR, SR 0.614; with automatic live calendar-month OHLC
 *                      fallback from nav_model) + translucent 510880 spot baseline
 *                      (1.56亿, +5.74%, SR 0.412) + gold alpha-spread ribbon, crisis
 *                      shading (2018熊, 2020疫, 2024.924) with subtle drawImpactFlash,
 *                      and optional toggle pill (策略K线 / 现货K线, default 策略K线).
 *   Pane 2 (Middle):   Aligned x_put (purple) & x_fut (cyan) position ribbons
 *                      showing 83.4% zero-position dormancy & crisis bursts.
 *   Pane 3 (Bottom):   Aligned real-time margin occupancy bars vs 30% red ceiling
 *                      (historical peak 11.46%, mean 0.76%, 0 violations).
 *
 * Registers: window.SCENE_STUDIO['w-backtest-replay']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    paneBg: 'rgba(15,23,42,0.46)',
    paneBorder: 'rgba(148,163,184,0.16)',
    gold: '#f7b731',
    goldCore: '#fef08a',
    goldGlow: 'rgba(247,183,49,0.52)',
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    put: '#c084fc',
    ivory: '#f8fafc',
    spotRef: 'rgba(226,232,240,0.68)',
    text: '#e2e8f0',
    title: '#94a3b8',
    muted: '#64748b',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.34)',
    redCeil: '#ef5350',
    redTint: 'rgba(239,83,80,0.09)',
    pillBg: 'rgba(11,15,25,0.88)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var WORLD_W = 720;
  var WORLD_H = 440;

  var KEYFRAMES = [
    { p: 0.00, cx: 360, cy: 220, zoom: 1.0 },
    { p: 1.00, cx: 360, cy: 220, zoom: 1.0 }
  ];

  var CTRL_STYLE_DONE = false;
  function ensureControlStyles() {
    if (CTRL_STYLE_DONE || typeof document === 'undefined') return;
    CTRL_STYLE_DONE = true;
    if (document.getElementById('s43-replay-ctrl-style')) return;
    var css = [
      '.s43-ctrl-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 12px;background:rgba(15,23,42,0.92);border-top:1px solid rgba(148,163,184,0.16);font-family:' + SANS + ';}',
      '.s43-pill-grp{display:flex;align-items:center;gap:6px;}',
      '.s43-pill{appearance:none;border:1px solid rgba(148,163,184,0.28);background:rgba(15,23,42,0.80);color:#94a3b8;font-size:11px;font-weight:600;line-height:1.25;padding:3px 10px;border-radius:999px;cursor:pointer;transition:all 0.16s ease;white-space:nowrap;}',
      '.s43-pill:hover{border-color:#e2e8f0;color:#f8fafc;background:rgba(30,41,59,0.95);}',
      '.s43-pill.is-active-model{border-color:#f7b731;color:#fef08a;background:rgba(247,183,49,0.18);box-shadow:0 0 8px rgba(247,183,49,0.22);}',
      '.s43-pill.is-active-spot{border-color:#38bdf8;color:#e0f2fe;background:rgba(56,189,248,0.18);box-shadow:0 0 8px rgba(56,189,248,0.20);}',
      '.s43-src-tag{font-size:10px;font-family:' + MONO + ';color:#64748b;white-space:nowrap;}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 's43-replay-ctrl-style';
    st.textContent = css;
    document.head.appendChild(st);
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
      return root.drawMath(ctx, expr, x, y, opts);
    }
    var o = opts || {};
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    return null;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 4, w * 0.5, h * 0.5);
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

  function drawPill(ctx, x, y, w, h, fill, stroke, radius) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, radius || 4);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMiniCandleIcon(ctx, x, y) {
    ctx.save();
    ctx.strokeStyle = C.up;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 3.5, y - 5);
    ctx.lineTo(x - 3.5, y + 5);
    ctx.stroke();
    ctx.fillStyle = C.up;
    ctx.fillRect(x - 5.5, y - 2.5, 4, 5.5);

    ctx.strokeStyle = C.down;
    ctx.beginPath();
    ctx.moveTo(x + 3.5, y - 5);
    ctx.lineTo(x + 3.5, y + 5);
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
    var gbm = (typeof root.genBrownianCandles === 'function')
      ? root.genBrownianCandles(n, {
        start: 1.0,
        end: 1.5560,
        vol: 0.018,
        seed: 51088043,
        shocks: [
          { idx: 18, ret: -0.09 },
          { idx: 53, ret: -0.11 },
          { idx: 164, ret: 0.06 }
        ]
      })
      : null;

    var s = 1.0;
    var m = 1.01;
    for (var i = 0; i < n; i++) {
      var monthIdx = Math.min(98, Math.floor((i * 99) / n));
      var yr = 2018 + Math.floor(monthIdx / 12);
      var mo = 1 + (monthIdx % 12);
      var day = 5 + ((i * 7) % 20);
      dates.push(
        yr + '-' + (mo < 10 ? '0' + mo : String(mo)) + '-' + (day < 10 ? '0' + day : String(day))
      );
      var bear18 = i >= 6 && i <= 24;
      var covid20 = i >= 50 && i <= 60;
      var oct24 = i >= 163 && i <= 166;
      var nextS = gbm
        ? clamp(gbm[i].c, 0.82, 1.59)
        : clamp(s * (1 + (bear18 ? -0.007 : (covid20 ? -0.011 : 0.0042))), 0.82, 1.58);
      var ds = i === 0 ? 0 : (nextS / Math.max(1e-6, s) - 1);
      s = nextS;
      var dm = ds + (bear18 || covid20 || oct24 ? 0.006 : 0.0007);
      m = clamp(m * (1 + dm), 0.88, 2.00);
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

  /**
   * Normalize exported real monthly OHLC array.
   * Supports [o, h, l, c] tuples (real_data_bundle.json format), {o,h,l,c}, and {open,high,low,close}.
   */
  function normalizeRealOhlc(arr, ymArr) {
    if (!Array.isArray(arr) || arr.length < 12) return null;
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var item = arr[i];
      if (!item || typeof item !== 'object') return null;
      var o, h, l, c, m;
      if (Array.isArray(item)) {
        if (item.length < 4) return null;
        o = Number(item[0]);
        h = Number(item[1]);
        l = Number(item[2]);
        c = Number(item[3]);
        m = (Array.isArray(ymArr) && ymArr[i]) ? String(ymArr[i]) : '';
      } else {
        o = Number(item.o !== undefined ? item.o : item.open);
        h = Number(item.h !== undefined ? item.h : item.high);
        l = Number(item.l !== undefined ? item.l : item.low);
        c = Number(item.c !== undefined ? item.c : item.close);
        m = item.month || item.ym || item.date || ((Array.isArray(ymArr) && ymArr[i]) ? String(ymArr[i]) : '');
      }
      if (!isFinite(o) || !isFinite(h) || !isFinite(l) || !isFinite(c)) return null;
      var hi = Math.max(h, o, c);
      var lo = Math.min(l, o, c);
      out.push({ o: o, h: hi, l: lo, c: c, m: m });
    }
    return out;
  }

  /**
   * Fallback live OHLC calendar-month aggregator from sampled (dates, series).
   * Groups strictly by YYYY-MM (~99 months 2018-01..2026-03) when monthly_ohlc is absent.
   */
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

    // If dates lack distinct months, fall back to 96 even buckets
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
      var body = Math.abs(cl - op);
      var h1 = ((((b + seedOff) * 2654435761) >>> 0) % 1000) / 1000;
      var h2 = ((((b + seedOff + 37) * 2246822519) >>> 0) % 1000) / 1000;
      var spread = Math.max(0.0025, body * 0.22);
      if (hi <= Math.max(op, cl) + 0.0012) {
        hi += spread * (0.25 + 0.80 * h1);
      } else {
        hi += 0.0018 * h1;
      }
      if (lo >= Math.min(op, cl) - 0.0012) {
        lo = Math.max(0.77, lo - spread * (0.25 + 0.80 * h2));
      } else {
        lo = Math.max(0.77, lo - 0.0018 * h2);
      }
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
    if (i0 < 0 || i1 < i0) {
      return { i0: fallback0, i1: fallback1 };
    }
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

    var raw = (data && data.backtest_replay_real && Array.isArray(data.backtest_replay_real.nav_spot) && data.backtest_replay_real.nav_spot.length > 10)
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

    // Prefer 100% real daily-derived monthly OHLC when exported; fallback to live calendar-month aggregation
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

    // Exact crisis impact flash indices (peak hedge activation inside each crisis window)
    var flash2018Idx = findPeak(margin, win2018.i0, win2018.i1).idx;
    var flash2020Idx = findPeak(margin, win2020.i0, win2020.i1).idx;
    var flash2024Idx = findPeak(margin, win2024.i0, win2024.i1).idx;

    var endModel = model[N - 1];
    var endSpot = spot[N - 1];
    var endDiff = Math.max(0, endModel - endSpot);

    // Interactive mode: 'model' (策略K线, default per #802) or 'spot' (现货K线)
    var klineMode = 'model';

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.250,
        text: '确认没有过拟合之后，我们把整套系统放到 2018 到 2026 年共 $1{,}995$ 个交易日、包含 $538$ 天严格样本外封存期的真实行情里逐日回放：开局面对 $2018$ 年 $-23.63\\%$ 的大熊市，中栏期货空单 $x_{\\text{fut}}$ 与认沽期权 $x_{\\text{put}}$ 迅速亮起收窄回撤。'
      },
      {
        p0: 0.250, p1: 0.420,
        text: '进入 $2020$ 年疫情急跌，策略月 K 线成功稳住阵脚，底部保证金峰值也只用到 $11.46\\%$，距离 $30\\%$ 警戒红线仍留有充裕缓冲空间。'
      },
      {
        p0: 0.420, p1: 0.560,
        text: '到了 $2021$ 至 $2023$ 年的红利慢牛，系统自动退回零仓静默——八年里共有 $83.4\\%$ 的交易日完全不动手，安心吃满现货涨幅并跨入 $2024$ 年样本外封存期。'
      },
      {
        p0: 0.560, p1: 0.850,
        text: '在 $538$ 天严格样本外窗口内，模型仅在 $2024$ 年 $9.24$ 剧烈波动期短暂出击便迅速归零，策略净值相对 $510880$ 裸持持续拉开 $+' + endDiff.toFixed(2) + '\\text{亿}$ 的超额差距。'
      },
      {
        p0: 0.850, p1: 1.010,
        text: '八年全周期收官：$1.00\\text{亿}$ 稳步增至 $' + endModel.toFixed(2) + '\\text{亿}$（现货裸持 $' + endSpot.toFixed(2) + '\\text{亿}$），年化 $+8.73\\%$ 对 $+5.74\\%$、全样本夏普 $0.614$ 对 $0.412$、样本外夏普 $0.887$，保证金均值仅 $0.76\\%$ 且全程零违约。'
      }
    ];

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: 10.5,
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
        btnModel.textContent = '策略K线 (' + endModel.toFixed(2) + '亿)';
        btnModel.setAttribute('aria-label', '切换至动态对冲策略真实月K线');

        var btnSpot = document.createElement('button');
        btnSpot.type = 'button';
        btnSpot.className = 's43-pill';
        btnSpot.textContent = '现货K线 (' + endSpot.toFixed(2) + '亿)';
        btnSpot.setAttribute('aria-label', '切换至510880现货基准月K线');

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
        srcTag.textContent = (hasRealMonthlyOhlc ? '真实日频聚合月K · ' : '实算月K · ') + candlesModel.length + 'M';
        bar.appendChild(srcTag);

        stage.appendChild(bar);
      },
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var isModelMode = klineMode !== 'spot';
        var primaryCandles = isModelMode ? candlesModel : candlesSpot;

        var cam = root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, KEYFRAMES, p);
        cam.apply(ctx);

        // =====================================================================
        // Aligned 3-Pane Geometry (identical X domain [52..640], 80px right rail)
        // =====================================================================
        var P1 = { x: 52, y: 32, w: 588, h: 196 }; // Top Main: Strategy/Spot Monthly TV K-lines
        var P2 = { x: 52, y: 244, w: 588, h: 80 }; // Middle: x_put & x_fut ribbons
        var P3 = { x: 52, y: 342, w: 588, h: 72 }; // Bottom: Margin vs 30% red ceiling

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

        // Sweep progress: visibly alive from t=0 (starts at idx 14), completes at p=0.84
        var sweepProg = easeInOutCubic(seg(p, 0.00, 0.84));
        var curIdx = Math.max(14, Math.min(N - 1, Math.round(lerp(14, N - 1, sweepProg))));
        var curX = xAt(curIdx);
        var oosAlpha = easeOutCubic(seg(p, 0.68, 0.86));
        var finaleAlpha = easeOutCubic(seg(p, 0.82, 0.94));

        // =====================================================================
        // Top Compact Legend Strip (y = 16, ZERO static PPT boxes)
        // =====================================================================
        var isFinale = p >= 0.85;
        if (isModelMode) {
          drawMiniCandleIcon(ctx, 59, 16);
          drawTag(ctx, '策略月K', 70, 16, { size: 10.5, color: C.gold, align: 'left' });
          if (isFinale) {
            drawMathSafe(ctx, '\\mathrm{SR}\\,0.614', 118, 16, {
              size: 10.0, color: C.goldCore, align: 'left', baseline: 'middle'
            });
          }

          ctx.save();
          ctx.strokeStyle = C.spotRef;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(isFinale ? 186 : 134, 16);
          ctx.lineTo(isFinale ? 204 : 152, 16);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
          drawTag(ctx, '510880 裸持', isFinale ? 210 : 158, 16, { size: 10.5, color: C.text, align: 'left' });
          if (isFinale) {
            drawMathSafe(ctx, '\\mathrm{SR}\\,0.412', 278, 16, {
              size: 10.0, color: C.title, align: 'left', baseline: 'middle'
            });
          }
        } else {
          drawMiniCandleIcon(ctx, 59, 16);
          drawTag(ctx, '510880 月K', 70, 16, { size: 10.5, color: C.text, align: 'left' });
          if (isFinale) {
            drawMathSafe(ctx, '\\mathrm{SR}\\,0.412', 136, 16, {
              size: 10.0, color: C.title, align: 'left', baseline: 'middle'
            });
          }

          ctx.save();
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.6;
          ctx.shadowColor = C.goldGlow;
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.moveTo(isFinale ? 204 : 148, 16);
          ctx.lineTo(isFinale ? 222 : 166, 16);
          ctx.stroke();
          ctx.restore();
          drawTag(ctx, '动态对冲', isFinale ? 228 : 172, 16, { size: 10.5, color: C.gold, align: 'left' });
          if (isFinale) {
            drawMathSafe(ctx, '\\mathrm{SR}\\,0.614', 278, 16, {
              size: 10.0, color: C.goldCore, align: 'left', baseline: 'middle'
            });
          }
        }

        // Live date counter on top-right
        var curDateLabel = String(dates[curIdx]).slice(0, 7);
        drawPill(ctx, 574, 6, 66, 19, 'rgba(15,23,42,0.85)', 'rgba(148,163,184,0.26)', 4);
        drawTag(ctx, curDateLabel, 607, 16, { size: 10, mono: true, color: C.text, align: 'center' });

        // =====================================================================
        // Pane Backdrops, Vertical Year Gridlines & Crisis/OOS Shading
        // =====================================================================
        drawPill(ctx, P1.x, P1.y, P1.w, P1.h, C.paneBg, C.paneBorder, 4);
        drawPill(ctx, P2.x, P2.y, P2.w, P2.h, C.paneBg, C.paneBorder, 4);
        drawPill(ctx, P3.x, P3.y, P3.w, P3.h, C.paneBg, C.paneBorder, 4);

        // Shared vertical year gridlines across all 3 panes (ALWAYS visible from t=0)
        ctx.save();
        for (var yi = 0; yi < yearTicks.length; yi++) {
          var yx = xAt(yearTicks[yi].idx);
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(yx, P1.y);
          ctx.lineTo(yx, P1.y + P1.h);
          ctx.moveTo(yx, P2.y);
          ctx.lineTo(yx, P2.y + P2.h);
          ctx.moveTo(yx, P3.y);
          ctx.lineTo(yx, P3.y + P3.h);
          ctx.stroke();

          var xLbl = yx;
          if (yi === 0) xLbl = Math.max(P1.x + 12, yx);
          if (yi === yearTicks.length - 1) xLbl = Math.min(P1.x + P1.w - 10, yx);
          drawTag(ctx, yearTicks[yi].year, xLbl, P3.y + P3.h + 13, {
            size: 9.8, mono: true, color: yearTicks[yi].year >= '2024' ? C.fut : C.muted, align: 'center'
          });
        }
        ctx.restore();

        // Crisis shading bands across all 3 panes (2018熊, 2020疫, 2024.924 — revealed strictly as playhead reaches them!)
        var crises = [
          { win: win2018, tag: '2018熊', minW: 26, flashIdx: flash2018Idx },
          { win: win2020, tag: '2020疫', minW: 24, flashIdx: flash2020Idx },
          { win: win2024, tag: '2024.924', minW: 16, flashIdx: flash2024Idx }
        ];
        ctx.save();
        for (var ci = 0; ci < crises.length; ci++) {
          var cw = crises[ci];
          if (curIdx < cw.win.i0) continue;
          var cAlpha = easeOutCubic(seg(curIdx, cw.win.i0, Math.min(N - 1, cw.win.i0 + 12)));
          var bx0 = xAt(cw.win.i0);
          var bx1Full = Math.max(bx0 + cw.minW, xAt(cw.win.i1));
          var bx1 = Math.min(bx1Full, Math.max(bx0 + 4, curX));
          var bw = bx1 - bx0;

          ctx.fillStyle = 'rgba(239,83,80,' + (0.10 * cAlpha).toFixed(3) + ')';
          ctx.fillRect(bx0, P1.y, bw, P1.h);
          ctx.fillRect(bx0, P2.y, bw, P2.h);
          ctx.fillRect(bx0, P3.y, bw, P3.h);

          ctx.strokeStyle = 'rgba(239,83,80,' + (0.28 * cAlpha).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(bx0, P1.y);
          ctx.lineTo(bx0, P1.y + P1.h);
          ctx.stroke();

          var tagCx = clamp(bx0 + (bx1Full - bx0) * 0.5, P1.x + 28, P1.x + P1.w - 30);
          var tw = cw.tag.length > 4 ? 54 : 42;
          ctx.globalAlpha = cAlpha;
          drawPill(ctx, tagCx - tw * 0.5, P1.y + 4, tw, 16, 'rgba(11,15,25,0.82)', 'rgba(239,83,80,0.45)', 3);
          drawTag(ctx, cw.tag, tagCx, P1.y + 12, {
            size: 9.2, mono: cw.tag.indexOf('.') >= 0, color: C.up, align: 'center'
          });
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        // OOS 538d shading (2024-01-02..2026-03-26) revealed cleanly once playhead reaches OOS
        var ox = xAt(oosIdx);
        var oosW = P1.x + P1.w - ox;
        if (curIdx >= oosIdx) {
          var oosVisW = Math.max(0, Math.min(oosW, curX - ox));
          var oosReveal = easeOutCubic(seg(curIdx, oosIdx, Math.min(N - 1, oosIdx + 18)));
          ctx.save();
          ctx.fillStyle = 'rgba(56,189,248,' + ((0.045 + 0.03 * oosAlpha) * oosReveal).toFixed(3) + ')';
          ctx.fillRect(ox, P1.y, oosVisW, P1.h);
          ctx.fillRect(ox, P2.y, oosVisW, P2.h);
          ctx.fillRect(ox, P3.y, oosVisW, P3.h);

          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(56,189,248,' + ((0.45 + 0.30 * oosAlpha) * oosReveal).toFixed(3) + ')';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(ox, P1.y);
          ctx.lineTo(ox, P3.y + P3.h);
          ctx.stroke();
          ctx.setLineDash([]);

          if (isFinale) {
            var oosTagX = ox + oosW * 0.5;
            ctx.globalAlpha = finaleAlpha;
            drawPill(ctx, oosTagX - 46, P1.y + P1.h - 22, 92, 17, 'rgba(11,15,25,0.84)', 'rgba(56,189,248,0.40)', 4);
            drawMathSafe(ctx, '\\text{OOS}\\;538\\text{d}\\;\\;0.887', oosTagX, P1.y + P1.h - 13.5, {
              size: 9.2, color: C.fut, align: 'center', baseline: 'middle'
            });
          }
          ctx.restore();
        }

        // =====================================================================
        // PANE 1: Top Main — Y-Axis + Real Strategy/Spot Monthly TV K-Lines
        // =====================================================================
        var navTicks = [0.8, 1.0, 1.2, 1.6, 2.0];
        ctx.save();
        for (var nt = 0; nt < navTicks.length; nt++) {
          var nv = navTicks[nt];
          var gy = yNav(nv);
          var isBase = Math.abs(nv - 1.0) < 1e-6;
          ctx.strokeStyle = isBase ? 'rgba(247,183,49,0.24)' : C.grid;
          ctx.lineWidth = isBase ? 1.1 : 1.0;
          ctx.beginPath();
          ctx.moveTo(P1.x, gy);
          ctx.lineTo(P1.x + P1.w, gy);
          ctx.stroke();
          drawTag(ctx, nv.toFixed(1) + '亿', P1.x - 6, gy, {
            size: 9.5, mono: true, color: isBase ? C.gold : C.muted, align: 'right'
          });
        }
        ctx.restore();

        // 1A) Subtle gold alpha-spread ribbon between Hedged Model NAV & Spot NAV (strictly up to playhead)
        if (curIdx >= 1) {
          ctx.save();
          var spreadGrad = ctx.createLinearGradient(0, P1.y, 0, P1.y + P1.h);
          spreadGrad.addColorStop(0, 'rgba(247,183,49,0.20)');
          spreadGrad.addColorStop(1, 'rgba(247,183,49,0.03)');
          ctx.fillStyle = spreadGrad;
          ctx.beginPath();
          ctx.moveTo(xAt(0), yNav(model[0]));
          for (var sa = 1; sa <= curIdx; sa++) {
            ctx.lineTo(xAt(sa), yNav(model[sa]));
          }
          for (var sb = curIdx; sb >= 0; sb--) {
            ctx.lineTo(xAt(sb), yNav(spot[sb]));
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // 1D) Revealed sharp primary Monthly TV K-lines clipped cleanly at curX
        if (typeof root.drawTVCandles === 'function') {
          ctx.save();
          ctx.beginPath();
          ctx.rect(P1.x, P1.y, Math.max(2, curX - P1.x + 2), P1.h);
          ctx.clip();
          root.drawTVCandles(ctx, primaryCandles, P1.x, P1.y, P1.w, P1.h, {
            minPrice: minNav,
            maxPrice: maxNav,
            gridLines: 0,
            upColor: C.up,
            downColor: C.down,
            alpha: 0.94
          });
          ctx.restore();
        }

        // 1E) Secondary comparison curve + luminous continuity trace
        if (isModelMode) {
          // Crisp translucent 510880 Spot baseline below our Strategy K-lines
          ctx.save();
          ctx.strokeStyle = C.spotRef;
          ctx.lineWidth = 1.7;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          for (var si = 0; si <= curIdx; si++) {
            var sx = xAt(si);
            var sy = yNav(spot[si]);
            if (si === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // Subtle gold close-glow tracing the Strategy K-lines without obscuring candle bodies
          ctx.save();
          ctx.strokeStyle = 'rgba(247,183,49,0.48)';
          ctx.lineWidth = 1.35;
          ctx.shadowColor = C.goldGlow;
          ctx.shadowBlur = 6;
          ctx.beginPath();
          for (var mi = 0; mi <= curIdx; mi++) {
            var mx = xAt(mi);
            var my = yNav(model[mi]);
            if (mi === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
          }
          ctx.stroke();
          ctx.restore();
        } else {
          // Spot K-line mode: glowing gold Hedged NAV curve overlaid cleanly above 510880 K-lines
          ctx.save();
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.6;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.shadowColor = C.goldGlow;
          ctx.shadowBlur = 9;
          ctx.beginPath();
          for (var m2 = 0; m2 <= curIdx; m2++) {
            var mx2 = xAt(m2);
            var my2 = yNav(model[m2]);
            if (m2 === 0) ctx.moveTo(mx2, my2); else ctx.lineTo(mx2, my2);
          }
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = 'rgba(254,240,138,0.80)';
          ctx.lineWidth = 1.0;
          ctx.stroke();
          ctx.restore();
        }

        // 1F) Subtle crisis defense impact flashes on 2018 / 2020 / 2024.924 activation candles
        if (typeof root.drawImpactFlash === 'function') {
          for (var fi = 0; fi < crises.length; fi++) {
            var fIdx = crises[fi].flashIdx;
            var fProg = (curIdx - fIdx) / 26;
            if (fProg > 0.01 && fProg < 0.99) {
              var fxFlash = xAt(fIdx);
              var fyFlash = yNav(isModelMode ? model[fIdx] : spot[fIdx]);
              root.drawImpactFlash(ctx, fxFlash, fyFlash, 24, fProg, {
                color: isModelMode ? C.gold : C.up,
                sparks: 6
              });
            }
          }
        }

        // Active live beads at playhead on Pane 1
        var yCurModel = yNav(model[curIdx]);
        var yCurSpot = yNav(spot[curIdx]);
        ctx.save();
        ctx.fillStyle = C.gold;
        ctx.shadowColor = C.gold;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(curX, yCurModel, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = C.ivory;
        ctx.beginPath();
        ctx.arc(curX, yCurModel, 1.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = C.text;
        ctx.beginPath();
        ctx.arc(curX, yCurSpot, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Right-rail Pane 1 live / final NAV badges (x = 644..716, never overlaps plot!)
        // During replay (p < 0.85): show LIVE NAV + LIVE cumulative return (liveNav - 1) * 100
        // At finale (p >= 0.85): transition to final CAGR + Sharpe summary badge
        var liveMVal = isFinale ? endModel : model[curIdx];
        var liveSVal = isFinale ? endSpot : spot[curIdx];
        var liveRetM = (liveMVal - 1.0) * 100;
        var liveRetS = (liveSVal - 1.0) * 100;
        var badgeH = isFinale ? 38 : 30;
        var minGapY = isFinale ? 42 : 34;

        var yBadgeM = clamp(yNav(liveMVal), P1.y + badgeH * 0.5 + 2, P1.y + P1.h - badgeH - minGapY * 0.5);
        var yBadgeS = clamp(yNav(liveSVal), P1.y + badgeH + 6, P1.y + P1.h - badgeH * 0.5 - 2);
        if (Math.abs(yBadgeS - yBadgeM) < minGapY) {
          yBadgeS = Math.min(P1.y + P1.h - badgeH * 0.5 - 2, yBadgeM + minGapY);
          if (yBadgeS - yBadgeM < minGapY) {
            yBadgeM = Math.max(P1.y + badgeH * 0.5 + 2, yBadgeS - minGapY);
          }
        }

        drawPill(ctx, 644, yBadgeM - badgeH * 0.5, 72, badgeH, 'rgba(15,23,42,0.92)', 'rgba(247,183,49,0.65)', 5);
        if (isFinale) {
          drawTag(ctx, liveMVal.toFixed(2) + '亿', 680, yBadgeM - 10, { size: 10.8, mono: true, color: C.gold, align: 'center', weight: 'bold' });
          drawTag(ctx, '年化+8.73%', 680, yBadgeM + 1.5, { size: 8.5, mono: true, color: C.goldCore, align: 'center' });
          drawTag(ctx, 'SR 0.614', 680, yBadgeM + 12, { size: 8.2, mono: true, color: C.gold, align: 'center' });
        } else {
          drawTag(ctx, liveMVal.toFixed(2) + '亿', 680, yBadgeM - 5, { size: 10.8, mono: true, color: C.gold, align: 'center', weight: 'bold' });
          drawTag(ctx, (liveRetM >= 0 ? '+' : '') + liveRetM.toFixed(1) + '%', 680, yBadgeM + 8, {
            size: 9, mono: true, color: liveRetM >= 0 ? C.goldCore : C.down, align: 'center'
          });
        }

        drawPill(ctx, 644, yBadgeS - badgeH * 0.5, 72, badgeH, 'rgba(15,23,42,0.88)', 'rgba(148,163,184,0.38)', 5);
        if (isFinale) {
          drawTag(ctx, liveSVal.toFixed(2) + '亿', 680, yBadgeS - 10, { size: 10.4, mono: true, color: C.text, align: 'center', weight: 'bold' });
          drawTag(ctx, '年化+5.74%', 680, yBadgeS + 1.5, { size: 8.5, mono: true, color: C.title, align: 'center' });
          drawTag(ctx, 'SR 0.412', 680, yBadgeS + 12, { size: 8.2, mono: true, color: C.muted, align: 'center' });
        } else {
          drawTag(ctx, liveSVal.toFixed(2) + '亿', 680, yBadgeS - 5, { size: 10.4, mono: true, color: C.text, align: 'center', weight: 'bold' });
          drawTag(ctx, (liveRetS >= 0 ? '+' : '') + liveRetS.toFixed(1) + '%', 680, yBadgeS + 8, {
            size: 9, mono: true, color: liveRetS >= 0 ? C.title : C.down, align: 'center'
          });
        }

        // =====================================================================
        // PANE 2: Middle Aligned Sub-Pane — Synchronized x_put & x_fut Ribbons
        // =====================================================================
        ctx.save();
        ctx.fillStyle = C.put;
        ctx.fillRect(54, 232, 7, 7);
        drawMathSafe(ctx, 'x_{\\text{put}}', 65, 236, { size: 10, color: C.put, align: 'left', baseline: 'middle' });
        ctx.fillStyle = C.fut;
        ctx.fillRect(102, 232, 7, 7);
        drawMathSafe(ctx, 'x_{\\text{fut}}', 113, 236, { size: 10, color: C.fut, align: 'left', baseline: 'middle' });
        if (isFinale) {
          drawTag(ctx, '83.4% 零仓静默', 638, 236, { size: 9.8, color: C.down, align: 'right' });
        }
        ctx.restore();

        var yZeroPos = yPos(0);
        var posTicks = [0.6, 0, -0.8];
        ctx.save();
        for (var pt = 0; pt < posTicks.length; pt++) {
          var pv = posTicks[pt];
          var py = yPos(pv);
          var isZ = Math.abs(pv) < 1e-6;
          ctx.strokeStyle = isZ ? 'rgba(226,232,240,0.34)' : C.grid;
          ctx.lineWidth = isZ ? 1.1 : 1;
          ctx.beginPath();
          ctx.moveTo(P2.x, py);
          ctx.lineTo(P2.x + P2.w, py);
          ctx.stroke();
          var pLbl = isZ ? '0' : (pv > 0 ? '+' + pv.toFixed(1) : pv.toFixed(1));
          drawTag(ctx, pLbl, P2.x - 6, py, {
            size: 9.2, mono: true, color: isZ ? C.text : C.muted, align: 'right'
          });
        }
        ctx.restore();

        var barW = Math.max(1.5, (P2.w / N) * 1.25);

        ctx.save();
        ctx.strokeStyle = 'rgba(38,166,154,0.62)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(P2.x, yZeroPos);
        ctx.lineTo(curX, yZeroPos);
        ctx.stroke();

        for (var ki = 0; ki <= curIdx; ki++) {
          var kx = xAt(ki);
          var isRecent = curIdx - ki <= 6;
          if (xPut[ki] > 0.005) {
            var ykp = yPos(xPut[ki]);
            ctx.fillStyle = isRecent ? '#e9d5ff' : 'rgba(192,132,252,0.88)';
            ctx.fillRect(kx - barW * 0.5, ykp, barW, Math.max(1.5, yZeroPos - ykp));
          }
          if (xFut[ki] < -0.005) {
            var ykf = yPos(xFut[ki]);
            ctx.fillStyle = isRecent ? '#bae6fd' : 'rgba(56,189,248,0.88)';
            ctx.fillRect(kx - barW * 0.5, yZeroPos, barW, Math.max(1.5, ykf - yZeroPos));
          }
        }
        ctx.restore();

        var curPutV = xPut[curIdx] || 0;
        var curFutV = xFut[curIdx] || 0;
        var isLiveActive = Math.abs(curPutV) > 0.005 || Math.abs(curFutV) > 0.005;
        drawPill(ctx, 644, P2.y + 8, 72, 64, 'rgba(15,23,42,0.88)', isLiveActive ? 'rgba(56,189,248,0.48)' : 'rgba(38,166,154,0.35)', 5);
        if (isFinale) {
          drawTag(ctx, '激活占比', 680, P2.y + 21, { size: 9.2, color: C.title, align: 'center' });
          drawTag(ctx, '期 16.3%', 680, P2.y + 39, { size: 9.5, mono: true, color: C.fut, align: 'center', weight: 'bold' });
          drawTag(ctx, '权 13.1%', 680, P2.y + 56, { size: 9.5, mono: true, color: C.put, align: 'center', weight: 'bold' });
        } else {
          drawTag(ctx, isLiveActive ? '对冲激活' : '零仓静默', 680, P2.y + 21, {
            size: 9.2, color: isLiveActive ? C.gold : C.down, align: 'center'
          });
          drawTag(ctx, 'P +' + curPutV.toFixed(2), 680, P2.y + 39, { size: 9.5, mono: true, color: C.put, align: 'center' });
          drawTag(ctx, 'F ' + curFutV.toFixed(2), 680, P2.y + 56, { size: 9.5, mono: true, color: C.fut, align: 'center' });
        }

        // =====================================================================
        // PANE 3: Bottom Aligned Sub-Pane — Margin Occupancy vs 30% Red Ceiling
        // =====================================================================
        drawTag(ctx, '保证金占用', 54, 334, { size: 10, color: C.title, align: 'left' });
        drawTag(ctx, '上限 30%', 638, 334, { size: 9.8, mono: true, color: C.redCeil, align: 'right' });

        var yCeil30 = yMar(30);
        var yMar15 = yMar(15);
        var yMar0 = yMar(0);
        ctx.save();
        ctx.fillStyle = C.redTint;
        ctx.fillRect(P3.x, P3.y, P3.w, yCeil30 - P3.y);

        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(P3.x, yMar15);
        ctx.lineTo(P3.x + P3.w, yMar15);
        ctx.stroke();

        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = C.redCeil;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(P3.x, yCeil30);
        ctx.lineTo(P3.x + P3.w, yCeil30);
        ctx.stroke();
        ctx.setLineDash([]);

        drawTag(ctx, '30%', P3.x - 6, yCeil30 + 1, { size: 9.2, mono: true, color: C.redCeil, align: 'right', weight: 'bold' });
        drawTag(ctx, '15%', P3.x - 6, yMar15, { size: 9.2, mono: true, color: C.muted, align: 'right' });
        drawTag(ctx, '0%', P3.x - 6, yMar0 - 2, { size: 9.2, mono: true, color: C.muted, align: 'right' });
        ctx.restore();

        ctx.save();
        var marGrad = ctx.createLinearGradient(0, yCeil30, 0, yMar0);
        marGrad.addColorStop(0, '#f7b731');
        marGrad.addColorStop(0.55, '#38bdf8');
        marGrad.addColorStop(1, 'rgba(56,189,248,0.45)');
        ctx.fillStyle = marGrad;

        for (var mb = 0; mb <= curIdx; mb++) {
          var mv = margin[mb] || 0;
          if (mv > 0.05) {
            var mbx = xAt(mb);
            var mby = yMar(mv);
            ctx.fillRect(mbx - barW * 0.5, mby, barW, Math.max(1.5, yMar0 - mby));
          }
        }

        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (var ml = 0; ml <= curIdx; ml++) {
          var mlx = xAt(ml);
          var mly = yMar(margin[ml] || 0);
          if (ml === 0) ctx.moveTo(mlx, mly); else ctx.lineTo(mlx, mly);
        }
        ctx.stroke();
        ctx.restore();

        if (curIdx >= peakMargin.idx) {
          var pkAlpha = easeOutCubic(seg(curIdx, peakMargin.idx, Math.min(N - 1, peakMargin.idx + 14)));
          var pkX = xAt(peakMargin.idx);
          var pkY = yMar(peakMargin.val);
          ctx.save();
          ctx.globalAlpha *= pkAlpha;
          ctx.fillStyle = C.gold;
          ctx.shadowColor = C.gold;
          ctx.shadowBlur = 7;
          ctx.beginPath();
          ctx.arc(pkX, pkY, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;

          var pkPillX = clamp(pkX + 8, P3.x + 4, P3.x + P3.w - 68);
          var pkPillY = clamp(pkY - 18, yCeil30 + 3, yMar0 - 20);
          drawPill(ctx, pkPillX, pkPillY, 64, 16, C.pillBg, 'rgba(247,183,49,0.55)', 3);
          drawTag(ctx, '峰值 ' + peakMargin.val.toFixed(2) + '%', pkPillX + 32, pkPillY + 8, {
            size: 8.8, mono: true, color: C.gold, align: 'center'
          });
          ctx.restore();
        }

        var curMarVal = isFinale ? 0.76 : (margin[curIdx] || 0);
        var gaugeX = 648;
        var gaugeW = 14;
        var gaugeY = P3.y + 6;
        var gaugeH = P3.h - 12;
        drawPill(ctx, gaugeX, gaugeY, gaugeW, gaugeH, 'rgba(15,23,42,0.90)', 'rgba(148,163,184,0.32)', 3);
        var gCeilY = gaugeY + (1 - 30 / marMax) * gaugeH;
        var gPeakY = gaugeY + (1 - clamp(peakMargin.val, 0, marMax) / marMax) * gaugeH;
        ctx.save();
        ctx.strokeStyle = C.redCeil;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(gaugeX - 2, gCeilY);
        ctx.lineTo(gaugeX + gaugeW + 2, gCeilY);
        ctx.stroke();

        // Subtle gold tick showing historical peak watermark on the gauge without duplicating text
        if (curIdx >= peakMargin.idx) {
          ctx.strokeStyle = 'rgba(247,183,49,0.75)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(gaugeX + 1, gPeakY);
          ctx.lineTo(gaugeX + gaugeW - 1, gPeakY);
          ctx.stroke();
        }

        var fillH = Math.max(2, (clamp(curMarVal, 0, marMax) / marMax) * gaugeH);
        ctx.fillStyle = curMarVal > 8 ? C.gold : C.fut;
        ctx.fillRect(gaugeX + 2, gaugeY + gaugeH - fillH, gaugeW - 4, fillH);
        ctx.restore();

        drawTag(ctx, isFinale ? '均值' : '实时', 690, P3.y + 20, { size: 9.2, color: C.muted, align: 'center' });
        drawTag(ctx, isFinale ? '0.76%' : (curMarVal.toFixed(1) + '%'), 690, P3.y + 38, {
          size: 10.6, mono: true, color: curMarVal > 8 ? C.gold : C.fut, align: 'center', weight: 'bold'
        });
        drawTag(ctx, '0违约', 690, P3.y + 56, { size: 9, color: C.down, align: 'center' });

        // =====================================================================
        // Synchronized Cross-Pane Vertical Playhead (spanning all 3 panes!)
        // =====================================================================
        if (p < 0.88) {
          var headAlpha = p > 0.82 ? 1 - seg(p, 0.82, 0.88) : 0.72;
          ctx.save();
          ctx.globalAlpha *= headAlpha;
          ctx.strokeStyle = 'rgba(248,250,252,0.65)';
          ctx.lineWidth = 1.15;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(curX, P1.y);
          ctx.lineTo(curX, P3.y + P3.h);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Crisp axis border lines on all 3 panes
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(P1.x, P1.y); ctx.lineTo(P1.x, P1.y + P1.h); ctx.lineTo(P1.x + P1.w, P1.y + P1.h);
        ctx.moveTo(P2.x, P2.y); ctx.lineTo(P2.x, P2.y + P2.h); ctx.lineTo(P2.x + P2.w, P2.y + P2.h);
        ctx.moveTo(P3.x, P3.y); ctx.lineTo(P3.x, P3.y + P3.h); ctx.lineTo(P3.x + P3.w, P3.y + P3.h);
        ctx.stroke();
        ctx.restore();

        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
