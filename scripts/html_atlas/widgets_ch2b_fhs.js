/**
 * widgets_ch2b_fhs.js
 * 4 interactive HTML5 Canvas animations for Ch 2B (RV5, Sliding Window, Chronos Attention, Paired FHS Lab).
 * Exposes window.initWidgetsCh2bFhs(data).
 */
(function () {
  'use strict';

  var COLORS = {
    up: '#ef5350',
    down: '#26a69a',
    gold: '#f7b731',
    blue: '#2962ff',
    bg: '#0d1321',
    panel: '#131c2e',
    border: '#23314d',
    grid: 'rgba(148, 163, 184, 0.12)',
    text: '#e2e8f0',
    muted: '#94a3b8',
    purple: '#a855f7'
  };

  var FONT_SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  var FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  var FALLBACK_RV5 = {
    ticker: '510880',
    date_0: '2022-04-22',
    C_0: 2.880431,
    dates: ['2022-04-25', '2022-04-26', '2022-04-27', '2022-04-28', '2022-04-29'],
    opens: [2.847306, 2.737687, 2.701568, 2.771094, 2.815998],
    highs: [2.860119, 2.754661, 2.773024, 2.817679, 2.853162],
    lows: [2.734108, 2.696129, 2.6886, 2.759455, 2.805297],
    closes: [2.752828, 2.719243, 2.757856, 2.80143, 2.83925],
    r_i: [-0.045311, -0.012275, 0.0141, 0.015676, 0.01341],
    r_i_pct: [-4.5311, -1.2275, 1.41, 1.5676, 1.341],
    r_i2: [0.00205311, 0.00015068, 0.00019881, 0.00024575, 0.00017982],
    sum_r2: 0.00282817,
    rv5: 0.053181,
    rv5_pct: 5.3181,
    rv_ann: 0.377544,
    rv_ann_pct: 37.75
  };

  function injectStyles() {
    if (document.getElementById('w2b-styles')) return;
    var style = document.createElement('style');
    style.id = 'w2b-styles';
    style.textContent = [
      '.w2b-card{background:#0d1321;border:1px solid #23314d;border-radius:12px;padding:14px 16px;margin:16px 0;color:#e2e8f0;font-family:' + FONT_SANS + ';box-shadow:0 8px 24px rgba(0,0,0,0.28);}',
      '.w2b-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;}',
      '.w2b-title{font-size:15px;font-weight:700;color:#f8fafc;display:flex;align-items:center;gap:8px;}',
      '.w2b-badge{font-size:11px;padding:2px 8px;border-radius:999px;background:rgba(41,98,255,0.18);color:#93c5fd;border:1px solid rgba(41,98,255,0.4);font-weight:600;}',
      '.w2b-controls{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px;}',
      '.w2b-btn{background:#182338;color:#e2e8f0;border:1px solid #2b3d5f;border-radius:7px;padding:5px 11px;font-size:12px;font-weight:600;cursor:pointer;transition:all 0.15s ease;font-family:inherit;}',
      '.w2b-btn:hover{background:#22314d;border-color:#3b5380;}',
      '.w2b-btn.active{background:#2962ff;border-color:#2962ff;color:#fff;}',
      '.w2b-btn.warn.active{background:#ef5350;border-color:#ef5350;color:#fff;}',
      '.w2b-btn.gold{background:rgba(247,183,49,0.14);border-color:rgba(247,183,49,0.45);color:#f7b731;}',
      '.w2b-btn.gold:hover{background:rgba(247,183,49,0.25);}',
      '.w2b-seg{display:inline-flex;background:#131c2e;border:1px solid #23314d;border-radius:8px;padding:2px;gap:2px;}',
      '.w2b-seg button{border:none;background:transparent;color:#94a3b8;padding:4px 10px;font-size:12px;font-weight:600;border-radius:6px;cursor:pointer;font-family:inherit;transition:all 0.15s;}',
      '.w2b-seg button.active{background:#2962ff;color:#fff;}',
      '.w2b-seg button.active-warn{background:#ef5350;color:#fff;}',
      '.w2b-seg button.active-ok{background:#26a69a;color:#fff;}',
      '.w2b-canvas-wrap{position:relative;width:100%;border-radius:8px;overflow:hidden;background:#090e1a;border:1px solid #1e293b;}',
      '.w2b-canvas-wrap canvas{display:block;width:100%;}',
      '.w2b-slider-row{display:flex;align-items:center;gap:10px;font-size:12px;color:#cbd5e1;}',
      '.w2b-slider-row input[type=range]{accent-color:#f7b731;cursor:pointer;}',
      '.w2b-foot{margin-top:8px;font-size:12px;color:#94a3b8;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function setupHiDPICanvas(canvas, cssHeight) {
    var parent = canvas.parentElement;
    var w = Math.max(320, parent ? parent.clientWidth : 760);
    var dpr = window.devicePixelRatio || 1;
    canvas.style.height = cssHeight + 'px';
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: cssHeight };
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawBadge(ctx, text, x, y, bg, fg, border) {
    ctx.save();
    ctx.font = '600 11px ' + FONT_SANS;
    var tw = ctx.measureText(text).width;
    var bw = tw + 14;
    var bh = 20;
    roundRect(ctx, x, y, bw, bh, 5);
    ctx.fillStyle = bg;
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + bw / 2, y + bh / 2 + 0.5);
    ctx.restore();
    return bw;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  }

  // =========================================================================
  // 1. #w-rv5-close2close : Real 510880 Close-to-Close vs Open-to-Close K-Line
  // =========================================================================
  function mountRv5Close2Close(el, data) {
    if (!el) return;
    var rv = (data && data.rv5_real_example && data.rv5_real_example.closes) ? data.rv5_real_example : FALLBACK_RV5;

    var openToCloseR = rv.opens.map(function (o, i) {
      return Math.log(rv.closes[i] / o);
    });
    var openToCloseR2 = openToCloseR.map(function (r) { return r * r; });
    var openToCloseSum = openToCloseR2.reduce(function (a, b) { return a + b; }, 0);
    var openToCloseRv5 = Math.sqrt(openToCloseSum);

    var state = {
      step: 1, // 0..6 (0=Day0, 1..5=Day1..5, 6=RV5 summary)
      playing: true,
      mode: 'correct', // 'correct' | 'wrong'
      animStart: performance.now(),
      lastAutoTick: performance.now()
    };

    el.innerHTML = [
      '<div class="w2b-card">',
      '  <div class="w2b-head">',
      '    <div class="w2b-title">实盘 K 线解剖：RV₅ 为什么必须用「昨收 → 今收」？ <span class="w2b-badge">510880 · ' + rv.date_0 + ' ~ ' + rv.dates[4] + '</span></div>',
      '    <div class="w2b-seg" id="w2b-rv5-mode">',
      '      <button data-mode="correct" class="active-ok">✓ 正确：昨收 C_{i-1} → 今收 C_i</button>',
      '      <button data-mode="wrong">✗ 常见误区：今开 Open_i → 今收 C_i</button>',
      '    </div>',
      '  </div>',
      '  <div class="w2b-controls">',
      '    <button class="w2b-btn gold" id="w2b-rv5-play">暂停</button>',
      '    <button class="w2b-btn" id="w2b-rv5-prev">上一步</button>',
      '    <button class="w2b-btn" id="w2b-rv5-next">下一步</button>',
      '    <div class="w2b-seg" id="w2b-rv5-steps">',
      '      <button data-step="0">Day 0</button>',
      '      <button data-step="1" class="active">Day 1</button>',
      '      <button data-step="2">Day 2</button>',
      '      <button data-step="3">Day 3</button>',
      '      <button data-step="4">Day 4</button>',
      '      <button data-step="5">Day 5</button>',
      '      <button data-step="6">RV₅ 汇总</button>',
      '    </div>',
      '  </div>',
      '  <div class="w2b-canvas-wrap"><canvas id="w2b-rv5-canvas"></canvas></div>',
      '  <div class="w2b-foot">',
      '    <span>红柱=当日阳线(今收≥今开)，绿柱=当日阴线(今收&lt;今开)；虚线锚定「昨收 C_{i-1}」以完整捕获隔夜跳空缺口。</span>',
      '    <span style="color:#f7b731;font-family:' + FONT_MONO + '">RV₅ = √(Σrᵢ²) = ' + rv.rv5_pct.toFixed(4) + '% (年化 ' + rv.rv_ann_pct.toFixed(2) + '%)</span>',
      '  </div>',
      '</div>'
    ].join('');

    var canvas = el.querySelector('#w2b-rv5-canvas');
    var playBtn = el.querySelector('#w2b-rv5-play');
    var stepBtns = el.querySelectorAll('#w2b-rv5-steps button');
    var modeBtns = el.querySelectorAll('#w2b-rv5-mode button');

    function setStep(s) {
      state.step = clamp(s, 0, 6);
      state.animStart = performance.now();
      state.lastAutoTick = performance.now();
      for (var i = 0; i < stepBtns.length; i++) {
        stepBtns[i].classList.toggle('active', Number(stepBtns[i].dataset.step) === state.step);
      }
    }

    function setMode(m) {
      state.mode = m;
      state.animStart = performance.now();
      for (var i = 0; i < modeBtns.length; i++) {
        var bm = modeBtns[i].dataset.mode;
        modeBtns[i].className = (bm === m) ? (m === 'correct' ? 'active-ok' : 'active-warn') : '';
      }
    }

    playBtn.addEventListener('click', function () {
      state.playing = !state.playing;
      playBtn.textContent = state.playing ? '暂停' : '播放';
      state.lastAutoTick = performance.now();
    });
    el.querySelector('#w2b-rv5-prev').addEventListener('click', function () {
      state.playing = false;
      playBtn.textContent = '播放';
      setStep((state.step + 6) % 7);
    });
    el.querySelector('#w2b-rv5-next').addEventListener('click', function () {
      state.playing = false;
      playBtn.textContent = '播放';
      setStep((state.step + 1) % 7);
    });
    for (var i = 0; i < stepBtns.length; i++) {
      stepBtns[i].addEventListener('click', function () {
        state.playing = false;
        playBtn.textContent = '播放';
        setStep(Number(this.dataset.step));
      });
    }
    for (var j = 0; j < modeBtns.length; j++) {
      modeBtns[j].addEventListener('click', function () {
        setMode(this.dataset.mode);
      });
    }

    function render(now) {
      if (state.playing && now - state.lastAutoTick > 2400) {
        setStep((state.step + 1) % 7);
      }
      var prog = easeOutCubic((now - state.animStart) / 550);
      var dim = setupHiDPICanvas(canvas, 370);
      var ctx = dim.ctx, W = dim.w, H = dim.h;

      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, W, H);

      var splitX = Math.round(W * 0.63);
      // Left: K-line panel
      var padL = 56, padR = 20, padT = 36, padB = 46;
      var chartW = splitX - padL - padR;
      var chartH = H - padT - padB;

      var allPrices = [rv.C_0].concat(rv.highs, rv.lows);
      var pMin = Math.min.apply(null, allPrices) - 0.02;
      var pMax = Math.max.apply(null, allPrices) + 0.02;
      function yOf(p) {
        return padT + ((pMax - p) / (pMax - pMin)) * chartH;
      }

      // Grid lines
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;
      for (var g = 0; g <= 4; g++) {
        var gp = pMin + (pMax - pMin) * (g / 4);
        var gy = yOf(gp);
        ctx.beginPath();
        ctx.moveTo(padL, gy);
        ctx.lineTo(splitX - padR, gy);
        ctx.stroke();
        ctx.fillStyle = COLORS.muted;
        ctx.font = '11px ' + FONT_MONO;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(gp.toFixed(3), padL - 6, gy);
      }

      // X positions for Day 0 .. Day 5 (6 slots)
      var slotW = chartW / 6;
      function xOf(idx) {
        return padL + slotW * (idx + 0.5);
      }

      // Draw Day 0 Close Anchor
      var x0 = xOf(0), y0 = yOf(rv.C_0);
      ctx.fillStyle = COLORS.blue;
      ctx.beginPath();
      ctx.arc(x0, y0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#93c5fd';
      ctx.font = '600 11px ' + FONT_MONO;
      ctx.textAlign = 'center';
      ctx.fillText('C₀=' + rv.C_0.toFixed(4), x0, y0 - 14);
      ctx.fillStyle = COLORS.muted;
      ctx.font = '11px ' + FONT_SANS;
      ctx.fillText('Day 0', x0, H - 24);
      ctx.font = '10px ' + FONT_MONO;
      ctx.fillText(rv.date_0.slice(5), x0, H - 10);

      // Draw candles Day 1..5
      var candleW = Math.min(28, slotW * 0.42);
      for (var d = 0; d < 5; d++) {
        var dayIdx = d + 1;
        var cx = xOf(dayIdx);
        var visible = state.step >= dayIdx;
        var alpha = visible ? (state.step === dayIdx ? prog : 1) : 0.14;

        ctx.save();
        ctx.globalAlpha = alpha;
        var o = rv.opens[d], h = rv.highs[d], l = rv.lows[d], c = rv.closes[d];
        var isUp = c >= o;
        var col = isUp ? COLORS.up : COLORS.down;

        // Wick
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, yOf(h));
        ctx.lineTo(cx, yOf(l));
        ctx.stroke();

        // Body
        var yOpen = yOf(o), yClose = yOf(c);
        var topY = Math.min(yOpen, yClose);
        var bodyH = Math.max(3, Math.abs(yClose - yOpen));
        ctx.fillStyle = col;
        roundRect(ctx, cx - candleW / 2, topY, candleW, bodyH, 2);
        ctx.fill();

        // Highlight active step reference lines & brackets
        if (state.step === dayIdx) {
          var prevClose = (d === 0) ? rv.C_0 : rv.closes[d - 1];
          var prevX = xOf(dayIdx - 1);
          var refVal = state.mode === 'correct' ? prevClose : o;
          var refY = yOf(refVal);
          var curY = yOf(c);

          // Glowing horizontal dashed reference line
          ctx.save();
          ctx.globalAlpha = 0.95 * prog;
          ctx.strokeStyle = state.mode === 'correct' ? COLORS.gold : COLORS.purple;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(state.mode === 'correct' ? prevX : cx - candleW * 0.9, refY);
          ctx.lineTo(cx + candleW * 1.15, refY);
          ctx.stroke();
          ctx.setLineDash([]);

          // Label for reference line
          ctx.fillStyle = state.mode === 'correct' ? COLORS.gold : '#d8b4fe';
          ctx.font = '700 11px ' + FONT_SANS;
          ctx.textAlign = 'left';
          ctx.fillText(
            state.mode === 'correct' ? ('昨收 ' + prevClose.toFixed(4)) : ('今开 ' + o.toFixed(4)),
            state.mode === 'correct' ? prevX + 4 : cx - candleW * 0.9,
            refY - 8
          );

          // Vertical bracket C_{i-1} -> C_i (or Open_i -> C_i)
          var bx = cx + candleW * 0.88;
          var rVal = state.mode === 'correct' ? rv.r_i[d] : openToCloseR[d];
          var brkCol = rVal >= 0 ? COLORS.up : COLORS.down;
          ctx.strokeStyle = brkCol;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(bx - 5, refY);
          ctx.lineTo(bx, refY);
          ctx.lineTo(bx, curY);
          ctx.lineTo(bx - 5, curY);
          ctx.stroke();

          // Overnight gap indicator in correct mode
          if (state.mode === 'correct' && Math.abs(o - prevClose) > 0.005) {
            ctx.fillStyle = 'rgba(247, 183, 49, 0.22)';
            var gapTop = Math.min(yOf(prevClose), yOf(o));
            var gapH = Math.abs(yOf(prevClose) - yOf(o));
            ctx.fillRect(cx - candleW * 0.75, gapTop, candleW * 0.32, Math.max(2, gapH));
          }

          var tagText = (rVal >= 0 ? '+' : '') + (rVal * 100).toFixed(2) + '%';
          drawBadge(ctx, tagText, bx + 5, (refY + curY) / 2 - 10, 'rgba(15,23,42,0.92)', brkCol, brkCol);
          ctx.restore();
        }
        ctx.restore();

        // X axis label
        ctx.fillStyle = visible ? COLORS.text : COLORS.muted;
        ctx.font = (state.step === dayIdx ? '700 ' : '') + '11px ' + FONT_SANS;
        ctx.textAlign = 'center';
        ctx.fillText('Day ' + dayIdx, cx, H - 24);
        ctx.font = '10px ' + FONT_MONO;
        ctx.fillText(rv.dates[d].slice(5), cx, H - 10);
      }

      // Top-left status banner inside K-line
      var bannerText = '';
      if (state.step === 0) {
        bannerText = '起点 Day 0 (' + rv.date_0 + ')：锚定昨日收盘价 C₀ = ' + rv.C_0.toFixed(4);
      } else if (state.step <= 5) {
        var idx = state.step - 1;
        var gapPct = ((rv.opens[idx] - (idx === 0 ? rv.C_0 : rv.closes[idx - 1])) / (idx === 0 ? rv.C_0 : rv.closes[idx - 1]) * 100);
        if (state.mode === 'correct') {
          bannerText = 'Day ' + state.step + ' (' + rv.dates[idx] + ')：隔夜跳空 ' + (gapPct >= 0 ? '+' : '') + gapPct.toFixed(2) + '% · 对数收益 r' + state.step + ' = ' + (rv.r_i_pct[idx] >= 0 ? '+' : '') + rv.r_i_pct[idx].toFixed(4) + '%';
        } else {
          bannerText = 'Day ' + state.step + ' 误区：若用今开→今收 = ' + (openToCloseR[idx] * 100 >= 0 ? '+' : '') + (openToCloseR[idx] * 100).toFixed(2) + '%，漏掉隔夜跳空 ' + (gapPct >= 0 ? '+' : '') + gapPct.toFixed(2) + '%！';
        }
      } else {
        bannerText = '5 日能量累计完毕：Σrᵢ² = ' + rv.sum_r2.toFixed(6) + ' → RV₅ = ' + rv.rv5_pct.toFixed(4) + '%';
      }
      drawBadge(ctx, bannerText, padL, 8, state.mode === 'wrong' && state.step >= 1 && state.step <= 5 ? 'rgba(239,83,80,0.2)' : 'rgba(19,28,46,0.92)', state.mode === 'wrong' && state.step >= 1 && state.step <= 5 ? '#fca5a5' : COLORS.gold, COLORS.border);

      // Divider
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(splitX, 10);
      ctx.lineTo(splitX, H - 10);
      ctx.stroke();

      // Right: r_i^2 Energy Stack & RV5 Morph
      var rx = splitX + 16;
      var rw = W - rx - 16;
      ctx.fillStyle = COLORS.text;
      ctx.font = '700 13px ' + FONT_SANS;
      ctx.textAlign = 'left';
      ctx.fillText('平方能量累计盒 Σ rᵢ²', rx, 22);

      var bucketX = rx;
      var bucketW = Math.min(92, rw * 0.36);
      var bucketY = 44;
      var bucketH = H - 132;
      roundRect(ctx, bucketX, bucketY, bucketW, bucketH, 6);
      ctx.fillStyle = '#090e1a';
      ctx.fill();
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      var activeR2 = state.mode === 'correct' ? rv.r_i2 : openToCloseR2;
      var maxScale = rv.sum_r2 * 1.12;
      var cumY = bucketY + bucketH - 2;
      var cumSum = 0;

      for (var k = 0; k < 5; k++) {
        if (state.step < k + 1) continue;
        var val = activeR2[k];
        cumSum += val;
        var bh = Math.max(4, (val / maxScale) * (bucketH - 8));
        var isActive = (state.step === k + 1);
        var dropOffset = isActive ? (1 - prog) * -42 : 0;
        var blockY = cumY - bh + dropOffset;

        ctx.fillStyle = (rv.r_i[k] >= 0 ? COLORS.up : COLORS.down);
        if (state.mode === 'wrong') ctx.fillStyle = COLORS.purple;
        roundRect(ctx, bucketX + 4, blockY, bucketW - 8, bh - 1, 3);
        ctx.fill();

        // Legend row on right of bucket
        var ly = bucketY + 12 + k * 28;
        var lx = bucketX + bucketW + 12;
        ctx.fillStyle = isActive ? COLORS.gold : COLORS.text;
        ctx.font = (isActive ? '700 ' : '') + '11px ' + FONT_MONO;
        ctx.textAlign = 'left';
        ctx.fillText('r' + (k + 1) + '² = ' + val.toFixed(6), lx, ly);
        ctx.fillStyle = COLORS.muted;
        ctx.font = '10px ' + FONT_SANS;
        var pctLabel = state.mode === 'correct' ? rv.r_i_pct[k].toFixed(2) + '%' : (openToCloseR[k] * 100).toFixed(2) + '%';
        ctx.fillText('(r' + (k + 1) + '=' + pctLabel + ')', lx, ly + 13);

        cumY -= bh;
      }

      // Bottom RV5 Summary Card
      var cardY = H - 78;
      roundRect(ctx, rx, cardY, rw, 66, 8);
      ctx.fillStyle = state.step === 6 ? 'rgba(247,183,49,0.12)' : '#131c2e';
      ctx.fill();
      ctx.strokeStyle = state.step === 6 ? COLORS.gold : COLORS.border;
      ctx.lineWidth = state.step === 6 ? 1.5 : 1;
      ctx.stroke();

      var curRv5 = Math.sqrt(cumSum) * 100;
      var curAnn = curRv5 * Math.sqrt(252 / 5);
      ctx.fillStyle = COLORS.muted;
      ctx.font = '11px ' + FONT_SANS;
      ctx.textAlign = 'left';
      ctx.fillText(state.mode === 'correct' ? '当前累计 Σrᵢ² = ' + cumSum.toFixed(6) : '误区累计 Σr_open² = ' + cumSum.toFixed(6) + ' (真实 0.002828)', rx + 10, cardY + 18);
      ctx.fillStyle = state.mode === 'correct' ? COLORS.gold : '#f87171';
      ctx.font = '700 14px ' + FONT_MONO;
      ctx.fillText('RV₅ = ' + curRv5.toFixed(4) + '%   年化 = ' + curAnn.toFixed(2) + '%', rx + 10, cardY + 44);
      if (state.mode === 'wrong' && state.step >= 5) {
        ctx.fillStyle = '#fca5a5';
        ctx.font = '11px ' + FONT_SANS;
        ctx.fillText('低估偏差: ' + (openToCloseRv5 * 100 - rv.rv5_pct).toFixed(2) + '%', rx + rw - 118, cardY + 18);
      }

      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
  }

  // =========================================================================
  // 2. #w-day100-105 : Sliding Window Overlap & Causal Wall Animation
  // =========================================================================
  function mountDay100105(el) {
    if (!el) return;

    var state = {
      step: 1, // 0..5
      targetX: 1,
      currentX: 1,
      playing: true,
      lastTick: performance.now()
    };

    el.innerHTML = [
      '<div class="w2b-card">',
      '  <div class="w2b-head">',
      '    <div class="w2b-title">第 100 日 → 第 105 日滑动窗口对齐演练 <span class="w2b-badge">因果墙防泄漏</span></div>',
      '    <div class="w2b-slider-row">',
      '      <button class="w2b-btn gold" id="w2b-d105-play">暂停</button>',
      '      <span>步数 Step: <strong id="w2b-d105-stepval" style="color:#f7b731">1</strong></span>',
      '      <input type="range" id="w2b-d105-slider" min="0" max="5" step="1" value="1" />',
      '    </div>',
      '  </div>',
      '  <div class="w2b-controls" id="w2b-d105-pills">',
      '    <button class="w2b-btn" data-s="0">Step 0 (τ=100)</button>',
      '    <button class="w2b-btn warn active" data-s="1">Step 1 (τ=101)</button>',
      '    <button class="w2b-btn warn" data-s="2">Step 2 (τ=102)</button>',
      '    <button class="w2b-btn warn" data-s="3">Step 3 (τ=103)</button>',
      '    <button class="w2b-btn warn" data-s="4">Step 4 (τ=104)</button>',
      '    <button class="w2b-btn" data-s="5">Step 5 (τ=105 ✓)</button>',
      '  </div>',
      '  <div class="w2b-canvas-wrap"><canvas id="w2b-d105-canvas"></canvas></div>',
      '  <div class="w2b-foot">',
      '    <span>因果墙左侧 (96..100) 为第 100 日收盘时已发生的历史；只有向右滑满 5 步到达 τ=105，目标窗口 [101..105] 才实现 0 天重合。</span>',
      '  </div>',
      '</div>'
    ].join('');

    var canvas = el.querySelector('#w2b-d105-canvas');
    var slider = el.querySelector('#w2b-d105-slider');
    var stepLabel = el.querySelector('#w2b-d105-stepval');
    var playBtn = el.querySelector('#w2b-d105-play');
    var pills = el.querySelectorAll('#w2b-d105-pills button');

    function setStep(s) {
      state.step = clamp(s, 0, 5);
      state.targetX = state.step;
      state.lastTick = performance.now();
      slider.value = String(state.step);
      stepLabel.textContent = String(state.step);
      for (var i = 0; i < pills.length; i++) {
        var bs = Number(pills[i].dataset.s);
        pills[i].classList.toggle('active', bs === state.step);
        if (bs === 5 && state.step === 5) {
          pills[i].style.background = COLORS.down;
          pills[i].style.borderColor = COLORS.down;
        } else {
          pills[i].style.background = '';
          pills[i].style.borderColor = '';
        }
      }
    }

    playBtn.addEventListener('click', function () {
      state.playing = !state.playing;
      playBtn.textContent = state.playing ? '暂停' : '播放';
      state.lastTick = performance.now();
    });
    slider.addEventListener('input', function () {
      state.playing = false;
      playBtn.textContent = '播放';
      setStep(Number(this.value));
    });
    for (var i = 0; i < pills.length; i++) {
      pills[i].addEventListener('click', function () {
        state.playing = false;
        playBtn.textContent = '播放';
        setStep(Number(this.dataset.s));
      });
    }

    function render(now) {
      if (state.playing && now - state.lastTick > 1600) {
        setStep((state.step + 1) % 6);
      }
      state.currentX += (state.targetX - state.currentX) * 0.16;
      if (Math.abs(state.targetX - state.currentX) < 0.002) state.currentX = state.targetX;

      var dim = setupHiDPICanvas(canvas, 250);
      var ctx = dim.ctx, W = dim.w, H = dim.h;
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, W, H);

      var padL = 120, padR = 24;
      var totalW = W - padL - padR;
      var cellW = totalW / 10;
      var boxW = cellW - 8;
      var boxH = 42;
      var row1Y = 46;
      var row2Y = 122;
      var wallX = padL + cellW * 5 - 2;

      // Left row headers
      ctx.fillStyle = '#93c5fd';
      ctx.font = '700 12px ' + FONT_SANS;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('已知历史窗口', padL - 12, row1Y + boxH / 2 - 7);
      ctx.fillStyle = COLORS.muted;
      ctx.font = '11px ' + FONT_MONO;
      ctx.fillText('t=100 [96..100]', padL - 12, row1Y + boxH / 2 + 9);

      ctx.fillStyle = state.step === 5 ? '#5eead4' : (state.step === 0 ? '#93c5fd' : '#fca5a5');
      ctx.font = '700 12px ' + FONT_SANS;
      ctx.fillText('预测目标窗口', padL - 12, row2Y + boxH / 2 - 7);
      ctx.fillStyle = COLORS.muted;
      ctx.font = '11px ' + FONT_MONO;
      var wStart = 96 + state.step, wEnd = 100 + state.step;
      ctx.fillText('τ=' + wEnd + ' [' + wStart + '..' + wEnd + ']', padL - 12, row2Y + boxH / 2 + 9);

      // Background grid for days 96..105
      for (var d = 0; d < 10; d++) {
        var dayNum = 96 + d;
        var cx = padL + d * cellW + 4;

        // Top row fixed [96..100]
        if (d < 5) {
          roundRect(ctx, cx, row1Y, boxW, boxH, 7);
          ctx.fillStyle = 'rgba(41,98,255,0.22)';
          ctx.fill();
          ctx.strokeStyle = COLORS.blue;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '700 14px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.fillText(String(dayNum), cx + boxW / 2, row1Y + boxH / 2);
        } else {
          roundRect(ctx, cx, row1Y, boxW, boxH, 7);
          ctx.fillStyle = 'rgba(148,163,184,0.05)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(148,163,184,0.16)';
          ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#475569';
          ctx.font = '12px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.fillText(String(dayNum), cx + boxW / 2, row1Y + boxH / 2);
        }

        // Day number footer
        ctx.fillStyle = d < 5 ? '#94a3b8' : '#5eead4';
        ctx.font = '11px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.fillText('Day ' + dayNum, cx + boxW / 2, 22);
      }

      // Sliding window frame
      var slideLeft = padL + state.currentX * cellW;
      var slideW = cellW * 5;
      var isClean = state.step === 5;
      var pulse = 0.55 + 0.45 * Math.sin(now * 0.008);

      roundRect(ctx, slideLeft - 2, row2Y - 5, slideW + 4, boxH + 10, 10);
      ctx.fillStyle = isClean ? 'rgba(38,166,154,0.12)' : (state.step === 0 ? 'rgba(41,98,255,0.1)' : 'rgba(239,83,80,0.08)');
      ctx.fill();
      ctx.strokeStyle = isClean ? COLORS.down : (state.step === 0 ? COLORS.blue : COLORS.gold);
      ctx.lineWidth = 2;
      ctx.stroke();

      // 5 sliding cells
      for (var k = 0; k < 5; k++) {
        var cellPos = state.currentX + k;
        var sx = padL + cellPos * cellW + 4;
        var labelDay = 96 + state.step + k;
        var isOverlap = (state.step >= 1 && state.step <= 4 && labelDay <= 100);

        roundRect(ctx, sx, row2Y, boxW, boxH, 7);
        if (isClean) {
          ctx.fillStyle = 'rgba(38,166,154,0.34)';
          ctx.strokeStyle = COLORS.down;
        } else if (isOverlap) {
          ctx.fillStyle = 'rgba(239,83,80,' + (0.28 + 0.25 * pulse).toFixed(2) + ')';
          ctx.strokeStyle = COLORS.up;
        } else if (state.step === 0) {
          ctx.fillStyle = 'rgba(41,98,255,0.25)';
          ctx.strokeStyle = COLORS.blue;
        } else {
          ctx.fillStyle = 'rgba(38,166,154,0.18)';
          ctx.strokeStyle = 'rgba(38,166,154,0.6)';
        }
        ctx.fill();
        ctx.lineWidth = isOverlap || isClean ? 2 : 1.5;
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.font = '700 14px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.fillText(String(labelDay), sx + boxW / 2, row2Y + boxH / 2);
      }

      // Red Causal Wall after Day 100
      ctx.save();
      ctx.strokeStyle = COLORS.up;
      ctx.lineWidth = 3;
      ctx.shadowColor = COLORS.up;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(wallX, 14);
      ctx.lineTo(wallX, row2Y + boxH + 16);
      ctx.stroke();
      ctx.restore();
      drawBadge(ctx, '因果墙 t=100 | 未来', wallX - 66, row2Y + boxH + 18, 'rgba(239,83,80,0.22)', '#fca5a5', COLORS.up);

      // Leakage status bar at bottom
      var overlapDays = state.step === 0 ? 5 : Math.max(0, 5 - state.step);
      var leakPct = overlapDays * 20;
      var statusY = H - 36;
      var statusText = '';
      var statusCol = COLORS.down;
      if (state.step === 0) {
        statusText = 'Step 0 (τ=100)：基准已知历史窗口 [96..100] —— 尚未向未来推进';
        statusCol = '#93c5fd';
      } else if (state.step < 5) {
        var overlapList = [];
        for (var od = 96 + state.step; od <= 100; od++) overlapList.push(od);
        statusText = 'Step ' + state.step + ' (τ=' + (100 + state.step) + ')：重合 [' + overlapList.join(', ') + '] → ' + overlapDays + '天重合 / ' + leakPct + '% 泄漏！';
        statusCol = COLORS.up;
      } else {
        statusText = 'Step 5 (τ=105)：[101, 102, 103, 104, 105] → 0天重合 ✓ 纯未来无泄漏！';
        statusCol = COLORS.down;
      }

      roundRect(ctx, padL, statusY, totalW, 26, 6);
      ctx.fillStyle = state.step === 5 ? 'rgba(38,166,154,0.18)' : (state.step === 0 ? 'rgba(41,98,255,0.14)' : 'rgba(239,83,80,0.16)');
      ctx.fill();
      ctx.strokeStyle = statusCol;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = statusCol;
      ctx.font = '700 12px ' + FONT_SANS;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(statusText, padL + totalW / 2, statusY + 13);

      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
  }

  // =========================================================================
  // 3. #w-chronos-attention : 252d Real Volatility + Self-Attention Arcs + 9-Quantile Fan
  // =========================================================================
  function mountChronosAttention(el, data) {
    if (!el) return;
    var cData = (data && data.chronos_252d_real && data.chronos_252d_real.rv_5d_pct) ? data.chronos_252d_real : null;
    if (!cData) {
      el.innerHTML = '<div class="w2b-card">缺少 chronos_252d_real 数据</div>';
      return;
    }

    var series = cData.rv_5d_pct;
    var dates = cData.dates;
    var q = cData.quantiles_pct;
    var n = series.length; // 252

    // Find prominent historical peaks across 252 days
    var peaks = [];
    for (var i = 5; i < n - 8; i++) {
      var isLocalMax = true;
      for (var j = -5; j <= 5; j++) {
        if (series[i + j] > series[i]) { isLocalMax = false; break; }
      }
      if (isLocalMax && series[i] >= 2.2) {
        peaks.push({ idx: i, val: series[i], date: dates[i] });
      }
    }
    // Keep top 5 peaks sorted by val desc, then by idx asc
    peaks.sort(function (a, b) { return b.val - a.val; });
    peaks = peaks.slice(0, 5).sort(function (a, b) { return a.idx - b.idx; });
    var totalPeakVal = peaks.reduce(function (acc, p) { return acc + p.val; }, 0) || 1;
    peaks.forEach(function (p) { p.weight = p.val / totalPeakVal; });

    var state = {
      hoverIdx: -1,
      selectedPeakIdx: peaks.length ? peaks[peaks.length - 1].idx : n - 10,
      playing: true
    };

    el.innerHTML = [
      '<div class="w2b-card">',
      '  <div class="w2b-head">',
      '    <div class="w2b-title">Chronos 252 日历史波动记忆与 9 分位预测扇形 <span class="w2b-badge">510880 · 截至 ' + cData.end_date + '</span></div>',
      '    <div class="w2b-controls" style="margin:0">',
      '      <button class="w2b-btn gold" id="w2b-chr-play">暂停脉冲</button>',
      '      <span style="font-size:12px;color:#94a3b8;">悬停或点击历史波动峰，查看自注意力权重弧</span>',
      '    </div>',
      '  </div>',
      '  <div class="w2b-canvas-wrap"><canvas id="w2b-chr-canvas"></canvas></div>',
      '  <div class="w2b-foot">',
      '    <span>左：252 个交易日真实 RV₅(%) 与 Transformer 跨期自注意力弧；右：t+5 日 9 分位预测扇 (q₀.₁=' + q.q10.toFixed(2) + '% ~ q₀.₉=' + q.q90.toFixed(2) + '%)，金环标出中位数 q₀.₅=' + q.q50.toFixed(2) + '%。</span>',
      '  </div>',
      '</div>'
    ].join('');

    var canvas = el.querySelector('#w2b-chr-canvas');
    var playBtn = el.querySelector('#w2b-chr-play');
    playBtn.addEventListener('click', function () {
      state.playing = !state.playing;
      playBtn.textContent = state.playing ? '暂停脉冲' : '恢复脉冲';
    });

    var layoutCache = { padL: 48, splitX: 500, n: n };

    function updatePointer(clientX) {
      var rect = canvas.getBoundingClientRect();
      var mx = clientX - rect.left;
      if (mx >= layoutCache.padL && mx <= layoutCache.splitX) {
        var frac = (mx - layoutCache.padL) / Math.max(1, layoutCache.splitX - layoutCache.padL);
        state.hoverIdx = clamp(Math.round(frac * (n - 1)), 0, n - 1);
      } else {
        state.hoverIdx = -1;
      }
    }
    canvas.addEventListener('mousemove', function (e) { updatePointer(e.clientX); });
    canvas.addEventListener('mouseleave', function () { state.hoverIdx = -1; });
    canvas.addEventListener('click', function (e) {
      updatePointer(e.clientX);
      if (state.hoverIdx >= 0) state.selectedPeakIdx = state.hoverIdx;
    });

    function render(now) {
      var dim = setupHiDPICanvas(canvas, 340);
      var ctx = dim.ctx, W = dim.w, H = dim.h;
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, W, H);

      var padL = 48, padR = 72, padT = 32, padB = 34;
      var splitX = Math.round(W * 0.72);
      layoutCache.padL = padL;
      layoutCache.splitX = splitX;

      var yMax = Math.max(q.q90 + 1.5, 20);
      var yMin = 0;
      function yOf(v) {
        return padT + ((yMax - v) / (yMax - yMin)) * (H - padT - padB);
      }
      function xOf(idx) {
        return padL + (idx / (n - 1)) * (splitX - padL);
      }

      // Y-axis grid
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;
      [0, 5, 10, 15, 20].forEach(function (yv) {
        var gy = yOf(yv);
        ctx.beginPath();
        ctx.moveTo(padL, gy);
        ctx.lineTo(W - padR + 8, gy);
        ctx.stroke();
        ctx.fillStyle = COLORS.muted;
        ctx.font = '11px ' + FONT_MONO;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(yv + '%', padL - 6, gy);
      });

      // Historical 252d area + line
      ctx.beginPath();
      for (var i = 0; i < n; i++) {
        var px = xOf(i), py = yOf(series[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.lineTo(xOf(n - 1), yOf(0));
      ctx.lineTo(xOf(0), yOf(0));
      ctx.closePath();
      var grad = ctx.createLinearGradient(0, padT, 0, H - padB);
      grad.addColorStop(0, 'rgba(41, 98, 255, 0.32)');
      grad.addColorStop(1, 'rgba(41, 98, 255, 0.02)');
      ctx.fillStyle = grad;
      ctx.fill();

      // Attention Arcs from peaks (and hovered/selected point) to today t (n-1)
      var endX = xOf(n - 1), endY = yOf(cData.end_rv5_pct);
      var focusIdx = state.hoverIdx >= 0 ? state.hoverIdx : state.selectedPeakIdx;

      peaks.forEach(function (p, pkIdx) {
        var sx = xOf(p.idx), sy = yOf(p.val);
        var isFocus = Math.abs(p.idx - focusIdx) <= 4;
        var arcH = Math.max(40, (endX - sx) * 0.32 + pkIdx * 10);
        var cp1x = lerp(sx, endX, 0.33), cp1y = Math.max(18, Math.min(sy, endY) - arcH);
        var cp2x = lerp(sx, endX, 0.68), cp2y = Math.max(18, Math.min(sy, endY) - arcH * 0.9);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
        ctx.strokeStyle = isFocus ? COLORS.gold : 'rgba(247, 183, 49, 0.36)';
        ctx.lineWidth = isFocus ? 2.8 : (1 + p.weight * 3);
        if (isFocus) {
          ctx.shadowColor = COLORS.gold;
          ctx.shadowBlur = 10;
        }
        ctx.stroke();

        // Flowing pulse particle along Bezier
        if (state.playing) {
          var t = ((now * 0.00055 + pkIdx * 0.21) % 1);
          var mt = 1 - t;
          var bx = mt * mt * mt * sx + 3 * mt * mt * t * cp1x + 3 * mt * t * t * cp2x + t * t * t * endX;
          var by = mt * mt * mt * sy + 3 * mt * mt * t * cp1y + 3 * mt * t * t * cp2y + t * t * t * endY;
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(bx, by, isFocus ? 3.5 : 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Peak node
        ctx.fillStyle = isFocus ? COLORS.gold : COLORS.up;
        ctx.beginPath();
        ctx.arc(sx, sy, isFocus ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Custom hovered/clicked point arc if not near a preset peak
      if (focusIdx >= 0 && focusIdx < n - 1) {
        var fx = xOf(focusIdx), fy = yOf(series[focusIdx]);
        ctx.fillStyle = COLORS.gold;
        ctx.beginPath();
        ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        var weightPct = clamp((series[focusIdx] / 10.129) * 28 + 4, 4, 38);
        drawBadge(
          ctx,
          dates[focusIdx] + ' · RV₅=' + series[focusIdx].toFixed(2) + '% · 注意力 ' + weightPct.toFixed(1) + '%',
          clamp(fx - 90, padL, splitX - 240),
          10,
          'rgba(19,28,46,0.94)',
          COLORS.gold,
          COLORS.gold
        );
      }

      // Today vertical divider
      ctx.strokeStyle = 'rgba(247, 183, 49, 0.5)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(splitX, padT);
      ctx.lineTo(splitX, H - padB);
      ctx.stroke();
      ctx.setLineDash([]);

      // Right: 9-quantile fan (t -> t+5)
      var fanEndX = W - padR;
      var qPairs = [
        ['q10', 'q90', 'rgba(239, 83, 80, 0.14)'],
        ['q20', 'q80', 'rgba(239, 83, 80, 0.18)'],
        ['q30', 'q70', 'rgba(247, 183, 49, 0.22)'],
        ['q40', 'q60', 'rgba(247, 183, 49, 0.30)']
      ];
      qPairs.forEach(function (pair) {
        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(fanEndX, yOf(q[pair[1]]));
        ctx.lineTo(fanEndX, yOf(q[pair[0]]));
        ctx.closePath();
        ctx.fillStyle = pair[2];
        ctx.fill();
      });

      var qKeys = ['q10', 'q20', 'q30', 'q40', 'q50', 'q60', 'q70', 'q80', 'q90'];
      qKeys.forEach(function (qk, idx) {
        var qy = yOf(q[qk]);
        var isMed = qk === 'q50';
        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(fanEndX, qy);
        ctx.strokeStyle = isMed ? COLORS.gold : 'rgba(248, 250, 252, 0.32)';
        ctx.lineWidth = isMed ? 2.6 : 1;
        ctx.stroke();

        if (isMed || idx === 0 || idx === 8 || idx === 2 || idx === 6) {
          ctx.fillStyle = isMed ? COLORS.gold : COLORS.muted;
          ctx.font = (isMed ? '700 ' : '') + '10px ' + FONT_MONO;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(qk.replace('q', 'q0.') + ' ' + q[qk].toFixed(2) + '%', fanEndX + 6, qy);
        }
      });

      // Gold ring on (t+5, q_0.5)
      var medY = yOf(q.q50);
      var ringPulse = 7 + 2.5 * Math.sin(now * 0.006);
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fanEndX, medY, ringPulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = COLORS.gold;
      ctx.beginPath();
      ctx.arc(fanEndX, medY, 4, 0, Math.PI * 2);
      ctx.fill();

      // X axis dates
      ctx.fillStyle = COLORS.muted;
      ctx.font = '11px ' + FONT_MONO;
      ctx.textAlign = 'left';
      ctx.fillText(dates[0], padL, H - 12);
      ctx.textAlign = 'center';
      ctx.fillText(dates[Math.floor(n / 2)], xOf(Math.floor(n / 2)), H - 12);
      ctx.fillStyle = COLORS.gold;
      ctx.fillText('t (' + cData.end_date + ')', splitX, H - 12);
      ctx.fillText('t+5 预测扇', fanEndX, H - 12);

      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
  }

  // =========================================================================
  // 4. #w-fhs-kline-lab : Paired FHS Lab (3 Tabs: Resampling / Stretch+Relay / Deep-ITM)
  // =========================================================================
  function mountFhsKlineLab(el) {
    if (!el) return;

    var state = {
      tab: 'A', // 'A' | 'B' | 'C'
      // Tab A: 500 -> 300 vertical no-crossing resampling
      resampleStart: performance.now(),
      slots: [
        { id: '#089', etf: '+1.12%', fut: '+0.98%', opt: '-18.4%' },
        { id: '#142', etf: '-2.84%', fut: '-3.10%', opt: '+46.2%' },
        { id: '#142', etf: '-2.84%', fut: '-3.10%', opt: '+46.2%' },
        { id: '#415', etf: '+0.45%', fut: '+0.52%', opt: '-7.1%' }
      ],
      // Tab B: sigma_hat slider + period 2 relay
      sigmaHat: 3.0,
      relay: 'crash', // 'drift' | 'crash' | 'v_rebound' | 'flat'
      // Tab C: multiplicative vs overwrite
      itmMode: 'mult', // 'mult' | 'overwrite'
      itmAnimStart: performance.now()
    };

    var POOL_CANDIDATES = [
      { id: '#037', etf: '-0.64%', fut: '-0.71%', opt: '+9.5%' },
      { id: '#089', etf: '+1.12%', fut: '+0.98%', opt: '-18.4%' },
      { id: '#142', etf: '-2.84%', fut: '-3.10%', opt: '+46.2%' },
      { id: '#277', etf: '+1.95%', fut: '+2.04%', opt: '-27.8%' },
      { id: '#318', etf: '-1.42%', fut: '-1.35%', opt: '+21.0%' },
      { id: '#415', etf: '+0.45%', fut: '+0.52%', opt: '-7.1%' }
    ];

    // 6 normalized 5-day candle templates (standardized daily returns for sigma_base = 2.0%)
    var PATH_TEMPLATES = [
      { name: '情景 1 (温和震荡)', z: [0.3, -0.4, 0.5, -0.2, 0.4] },
      { name: '情景 2 (单边急跌)', z: [-0.8, -1.2, -0.6, -0.9, -0.5] },
      { name: '情景 3 (探底回升)', z: [-1.1, -0.7, 0.4, 0.9, 0.8] },
      { name: '情景 4 (冲高回落)', z: [0.9, 0.7, -0.5, -0.8, -0.4] },
      { name: '情景 5 (跳空暴跌)', z: [-1.4, -0.5, 0.2, -0.7, -0.6] },
      { name: '情景 6 (强势反弹)', z: [0.6, 0.8, 0.5, 1.0, 0.7] }
    ];
    var RELAY_TEMPLATES = {
      drift: { label: '阴跌延续', z: [-0.3, -0.25, -0.35, -0.2, -0.3] },
      crash: { label: '加速崩盘', z: [-0.9, -1.1, -1.3, -0.7, -0.8] },
      v_rebound: { label: '深V反弹', z: [-0.6, 0.8, 1.1, 0.9, 0.7] },
      flat: { label: '高位横盘', z: [0.1, -0.1, 0.15, -0.12, 0.08] }
    };

    el.innerHTML = [
      '<div class="w2b-card">',
      '  <div class="w2b-head">',
      '    <div class="w2b-title">配对历史模拟 (Paired FHS) 交互实验室 <span class="w2b-badge">无交叉 · 反归一化 · 深度实值外推</span></div>',
      '    <div class="w2b-seg" id="w2b-fhs-tabs">',
      '      <button data-tab="A" class="active">Tab A: 500→300 无交叉重抽样</button>',
      '      <button data-tab="B">Tab B: K线拉伸 + 两期10日接力</button>',
      '      <button data-tab="C">Tab C: 深度实值乘性外推</button>',
      '    </div>',
      '  </div>',
      '  <div class="w2b-controls" id="w2b-fhs-subcontrols"></div>',
      '  <div class="w2b-canvas-wrap"><canvas id="w2b-fhs-canvas"></canvas></div>',
      '  <div class="w2b-foot" id="w2b-fhs-foot"></div>',
      '</div>'
    ].join('');

    var canvas = el.querySelector('#w2b-fhs-canvas');
    var subCtrl = el.querySelector('#w2b-fhs-subcontrols');
    var footEl = el.querySelector('#w2b-fhs-foot');
    var tabBtns = el.querySelectorAll('#w2b-fhs-tabs button');

    function renderSubControls() {
      if (state.tab === 'A') {
        subCtrl.innerHTML = '<button class="w2b-btn gold" id="w2b-fhs-redraw">重抽一次 (500 → 300 垂直落位)</button><span style="font-size:12px;color:#94a3b8;">有放回抽样允许同一历史日（如 #142）连续落入多个槽位，但绝不拆散 (ETF, 期货, 期权) 整行关联！</span>';
        footEl.innerHTML = '<span>垂直落位动画确保跨资产相关性、期权隐含波动率微笑与期货基差 100% 原生保留。</span>';
        el.querySelector('#w2b-fhs-redraw').addEventListener('click', function () {
          // Always pick 4 slots with one doubled item (default #142 doubled at least half the time, or any picked item doubled)
          var dupIdx = Math.floor(Math.random() * POOL_CANDIDATES.length);
          if (Math.random() < 0.65) dupIdx = 2; // #142
          var dup = POOL_CANDIDATES[dupIdx];
          var others = POOL_CANDIDATES.filter(function (_, i) { return i !== dupIdx; });
          var p1 = others[Math.floor(Math.random() * others.length)];
          var p2 = others[(others.indexOf(p1) + 2) % others.length];
          state.slots = [p1, dup, dup, p2];
          state.resampleStart = performance.now();
        });
      } else if (state.tab === 'B') {
        subCtrl.innerHTML = [
          '<div class="w2b-slider-row">',
          '  <span>目标波动率 σ̂_Chronos: <strong id="w2b-fhs-sigval" style="color:#f7b731">' + state.sigmaHat.toFixed(1) + '%</strong></span>',
          '  <input type="range" id="w2b-fhs-sig" min="1.0" max="6.0" step="0.1" value="' + state.sigmaHat + '" />',
          '</div>',
          '<div class="w2b-seg" id="w2b-fhs-relay">',
          '  <button data-r="drift"' + (state.relay === 'drift' ? ' class="active"' : '') + '>阴跌延续</button>',
          '  <button data-r="crash"' + (state.relay === 'crash' ? ' class="active-warn"' : '') + '>加速崩盘</button>',
          '  <button data-r="v_rebound"' + (state.relay === 'v_rebound' ? ' class="active-ok"' : '') + '>深V反弹</button>',
          '  <button data-r="flat"' + (state.relay === 'flat' ? ' class="active"' : '') + '>高位横盘</button>',
          '</div>'
        ].join('');
        footEl.innerHTML = '<span>拖动 σ̂_Chronos 滑块实时观察 6 条 5 日 K 线纵向拉伸；虚框右侧为第 2 期 [t+6..t+10] 接力走势。</span>';
        el.querySelector('#w2b-fhs-sig').addEventListener('input', function () {
          state.sigmaHat = Number(this.value);
          el.querySelector('#w2b-fhs-sigval').textContent = state.sigmaHat.toFixed(1) + '%';
        });
        var rBtns = el.querySelectorAll('#w2b-fhs-relay button');
        for (var i = 0; i < rBtns.length; i++) {
          rBtns[i].addEventListener('click', function () {
            state.relay = this.dataset.r;
            renderSubControls();
          });
        }
      } else {
        subCtrl.innerHTML = [
          '<div class="w2b-seg" id="w2b-fhs-itm">',
          '  <button data-m="mult"' + (state.itmMode === 'mult' ? ' class="active-ok"' : '') + '>✓ 乘性比例外推：141% × 1.10 = 155.1%</button>',
          '  <button data-m="overwrite"' + (state.itmMode === 'overwrite' ? ' class="active-warn"' : '') + '>✗ 错误覆盖：96.8% 断崖失真</button>',
          '</div>'
        ].join('');
        footEl.innerHTML = '<span>深度实值期权隐含波动率本身高于平值；必须采用乘性比例缩放 (× σ̂/σ_atm)，直接覆盖会导致 96.8% 断崖套利失真。</span>';
        var mBtns = el.querySelectorAll('#w2b-fhs-itm button');
        for (var j = 0; j < mBtns.length; j++) {
          mBtns[j].addEventListener('click', function () {
            state.itmMode = this.dataset.m;
            state.itmAnimStart = performance.now();
            renderSubControls();
          });
        }
      }
    }

    for (var t = 0; t < tabBtns.length; t++) {
      tabBtns[t].addEventListener('click', function () {
        state.tab = this.dataset.tab;
        for (var k = 0; k < tabBtns.length; k++) {
          tabBtns[k].classList.toggle('active', tabBtns[k].dataset.tab === state.tab);
        }
        state.resampleStart = performance.now();
        state.itmAnimStart = performance.now();
        renderSubControls();
      });
    }
    renderSubControls();

    function drawTabA(ctx, W, H, now) {
      var prog = easeOutCubic((now - state.resampleStart) / 700);
      ctx.fillStyle = COLORS.text;
      ctx.font = '700 13px ' + FONT_SANS;
      ctx.textAlign = 'left';
      ctx.fillText('历史标准残差池 (N = 500 交易日 · 整行捆绑)', 20, 24);

      var poolY = 42, poolH = 82;
      var colW = (W - 40) / 6;
      POOL_CANDIDATES.forEach(function (c, i) {
        var cx = 20 + i * colW + 4;
        var cw = colW - 8;
        var isPicked = state.slots.some(function (s) { return s.id === c.id; });
        roundRect(ctx, cx, poolY, cw, poolH, 7);
        ctx.fillStyle = isPicked ? 'rgba(247,183,49,0.14)' : '#131c2e';
        ctx.fill();
        ctx.strokeStyle = isPicked ? COLORS.gold : COLORS.border;
        ctx.lineWidth = isPicked ? 1.8 : 1;
        ctx.stroke();

        ctx.fillStyle = isPicked ? COLORS.gold : COLORS.muted;
        ctx.font = '700 12px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.fillText(c.id, cx + cw / 2, poolY + 18);
        ctx.fillStyle = COLORS.text;
        ctx.font = '10px ' + FONT_MONO;
        ctx.fillText('ETF ' + c.etf, cx + cw / 2, poolY + 38);
        ctx.fillText('FUT ' + c.fut, cx + cw / 2, poolY + 53);
        ctx.fillText('OPT ' + c.opt, cx + cw / 2, poolY + 68);
      });

      // Vertical non-crossing drop rails into 4 target slots (representing 300 scenarios)
      var slotY = 206, slotH = 98;
      var slotW = (W - 60) / 4;
      ctx.fillStyle = '#93c5fd';
      ctx.font = '700 13px ' + FONT_SANS;
      ctx.textAlign = 'left';
      ctx.fillText('目标情境槽位 (展示 4 / 300 槽位 · 严格垂直无交叉落位)', 20, 186);

      state.slots.forEach(function (s, idx) {
        var sx = 24 + idx * (slotW + 4);
        // Find source pool index for vertical guide
        var srcIdx = POOL_CANDIDATES.findIndex(function (p) { return p.id === s.id; });
        var srcX = 20 + srcIdx * colW + colW / 2;
        var dstX = sx + slotW / 2;

        // Vertical / smooth non-crossing rail
        ctx.strokeStyle = s.id === '#142' ? 'rgba(247,183,49,0.55)' : 'rgba(96,165,250,0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(dstX, poolY + poolH + 4);
        ctx.lineTo(dstX, slotY - 4);
        ctx.stroke();
        ctx.setLineDash([]);

        // Falling card
        var startY = poolY + 12;
        var curY = lerp(startY, slotY, prog);
        roundRect(ctx, sx, curY, slotW - 4, slotH, 8);
        ctx.fillStyle = s.id === '#142' ? 'rgba(247,183,49,0.16)' : 'rgba(41,98,255,0.14)';
        ctx.fill();
        ctx.strokeStyle = s.id === '#142' ? COLORS.gold : COLORS.blue;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = s.id === '#142' ? COLORS.gold : '#93c5fd';
        ctx.font = '700 12px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.fillText('Slot ' + (idx + 1) + ' ← ' + s.id, sx + (slotW - 4) / 2, curY + 20);
        ctx.fillStyle = COLORS.text;
        ctx.font = '11px ' + FONT_MONO;
        ctx.fillText('ETF: ' + s.etf, sx + (slotW - 4) / 2, curY + 42);
        ctx.fillText('FUT: ' + s.fut, sx + (slotW - 4) / 2, curY + 60);
        ctx.fillText('OPT: ' + s.opt, sx + (slotW - 4) / 2, curY + 78);

        if (srcX > 0 && idx > 0 && state.slots[idx - 1].id === s.id) {
          drawBadge(ctx, '有放回重抽 ×2', sx + 8, slotY + slotH + 6, 'rgba(247,183,49,0.2)', COLORS.gold, COLORS.gold);
        }
      });
    }

    function drawTabB(ctx, W, H) {
      var scale = state.sigmaHat / 2.0; // relative to base 2.0%
      var relayObj = RELAY_TEMPLATES[state.relay];
      var cols = 3, rows = 2;
      var padX = 16, padY = 14;
      var cardW = (W - padX * (cols + 1)) / cols;
      var cardH = (H - padY * (rows + 1)) / rows;

      PATH_TEMPLATES.forEach(function (tpl, idx) {
        var r = Math.floor(idx / cols), c = idx % cols;
        var x = padX + c * (cardW + padX);
        var y = padY + r * (cardH + padY);

        roundRect(ctx, x, y, cardW, cardH, 8);
        ctx.fillStyle = '#131c2e';
        ctx.fill();
        ctx.strokeStyle = COLORS.border;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = COLORS.text;
        ctx.font = '700 11px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText(tpl.name + ' + ' + relayObj.label, x + 10, y + 16);

        // Compute 10-day prices starting at 100
        var rets = tpl.z.concat(relayObj.z).map(function (zv) { return zv * 0.008 * scale; });
        var prices = [100];
        for (var i = 0; i < 10; i++) {
          prices.push(prices[i] * Math.exp(rets[i]));
        }

        // Fixed Y range so stretching is visually unmistakable!
        var pLo = 82, pHi = 118;
        var plotX = x + 12, plotY = y + 26, plotW = cardW - 24, plotH = cardH - 38;
        function yOf(p) {
          return plotY + ((pHi - clamp(p, pLo, pHi)) / (pHi - pLo)) * plotH;
        }

        // Baseline 100
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(plotX, yOf(100));
        ctx.lineTo(plotX + plotW, yOf(100));
        ctx.stroke();
        ctx.setLineDash([]);

        // Period 2 background zone
        var p2X = plotX + plotW * 0.5;
        ctx.fillStyle = 'rgba(247, 183, 49, 0.06)';
        ctx.fillRect(p2X, plotY, plotW * 0.5, plotH);
        ctx.strokeStyle = 'rgba(247, 183, 49, 0.35)';
        ctx.beginPath();
        ctx.moveTo(p2X, plotY);
        ctx.lineTo(p2X, plotY + plotH);
        ctx.stroke();

        // Draw 10 candles
        var cw = Math.max(5, (plotW / 10) * 0.58);
        for (var d = 0; d < 10; d++) {
          var cx = plotX + (d + 0.5) * (plotW / 10);
          var o = prices[d], cl = prices[d + 1];
          var hi = Math.max(o, cl) + 0.7 * scale;
          var lo = Math.min(o, cl) - 0.7 * scale;
          var col = cl >= o ? COLORS.up : COLORS.down;
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cx, yOf(hi));
          ctx.lineTo(cx, yOf(lo));
          ctx.stroke();
          ctx.fillStyle = col;
          if (d >= 5) ctx.globalAlpha = 0.78;
          ctx.fillRect(cx - cw / 2, Math.min(yOf(o), yOf(cl)), cw, Math.max(2, Math.abs(yOf(cl) - yOf(o))));
          ctx.globalAlpha = 1;
        }

        // End return label
        var endRet = (prices[10] - 100);
        ctx.fillStyle = endRet >= 0 ? COLORS.up : COLORS.down;
        ctx.font = '700 10px ' + FONT_MONO;
        ctx.textAlign = 'right';
        ctx.fillText((endRet >= 0 ? '+' : '') + endRet.toFixed(1) + '%', x + cardW - 10, y + 16);
      });
    }

    function drawTabC(ctx, W, H, now) {
      var prog = easeOutCubic((now - state.itmAnimStart) / 600);
      var padL = 70, padR = 40, padT = 46, padB = 52;
      var plotW = W - padL - padR, plotH = H - padT - padB;

      // Strikes from Deep ITM Put (K=3.30) to ATM (K=2.85) to OTM (K=2.55)
      var strikes = ['3.30 (深度实值)', '3.15 (实值)', '3.00 (浅实值)', '2.85 (平值ATM)', '2.70 (虚值)', '2.55 (深度虚值)'];
      var baseIV = [141.0, 62.0, 38.0, 28.0, 31.0, 36.0];
      var multIV = baseIV.map(function (v) { return v * 1.10; }); // 141% * 1.10 = 155.1%
      var wrongIV = [96.8, 68.2, 41.8, 30.8, 34.1, 39.6]; // erroneous overwrite cliff at 96.8%

      var yMin = 20, yMax = 170;
      function yOf(v) { return padT + ((yMax - v) / (yMax - yMin)) * plotH; }
      function xOf(i) { return padL + (i / (strikes.length - 1)) * plotW; }

      // Grid
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;
      [30, 60, 90, 120, 150].forEach(function (yv) {
        ctx.beginPath();
        ctx.moveTo(padL, yOf(yv));
        ctx.lineTo(W - padR, yOf(yv));
        ctx.stroke();
        ctx.fillStyle = COLORS.muted;
        ctx.font = '11px ' + FONT_MONO;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(yv + '%', padL - 8, yOf(yv));
      });

      // Base curve (dashed)
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      baseIV.forEach(function (v, i) {
        if (i === 0) ctx.moveTo(xOf(i), yOf(v));
        else ctx.lineTo(xOf(i), yOf(v));
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // Animated target curve
      var target = state.itmMode === 'mult' ? multIV : wrongIV;
      var lineCol = state.itmMode === 'mult' ? COLORS.down : COLORS.up;
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      target.forEach(function (tv, i) {
        var curV = lerp(baseIV[i], tv, prog);
        if (i === 0) ctx.moveTo(xOf(i), yOf(curV));
        else ctx.lineTo(xOf(i), yOf(curV));
      });
      ctx.stroke();

      // Points & Deep ITM callout
      target.forEach(function (tv, i) {
        var curV = lerp(baseIV[i], tv, prog);
        var px = xOf(i), py = yOf(curV);
        ctx.fillStyle = i === 0 ? COLORS.gold : lineCol;
        ctx.beginPath();
        ctx.arc(px, py, i === 0 ? 6 : 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = COLORS.muted;
        ctx.font = '10px ' + FONT_SANS;
        ctx.textAlign = 'center';
        ctx.fillText(strikes[i], px, H - 20);
      });

      var cur0 = lerp(baseIV[0], target[0], prog);
      var msg = state.itmMode === 'mult'
        ? '✓ 乘性比例外推：141.0% × 1.10 = ' + cur0.toFixed(1) + '% (保持波动率微笑单调)'
        : '✗ 错误覆盖断崖：141.0% → ' + cur0.toFixed(1) + '% (跌破平值比例，触发无套利边界违约！)';
      drawBadge(ctx, msg, padL + 10, 12, state.itmMode === 'mult' ? 'rgba(38,166,154,0.2)' : 'rgba(239,83,80,0.22)', state.itmMode === 'mult' ? '#5eead4' : '#fca5a5', lineCol);
    }

    function render(now) {
      var dim = setupHiDPICanvas(canvas, 340);
      var ctx = dim.ctx, W = dim.w, H = dim.h;
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, W, H);

      if (state.tab === 'A') drawTabA(ctx, W, H, now);
      else if (state.tab === 'B') drawTabB(ctx, W, H);
      else drawTabC(ctx, W, H, now);

      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
  }

  // =========================================================================
  // Public entry point
  // =========================================================================
  window.initWidgetsCh2bFhs = function (data) {
    var src = data || window.ATLAS_DATA || {};
    injectStyles();
    mountRv5Close2Close(document.getElementById('w-rv5-close2close'), src);
    mountDay100105(document.getElementById('w-day100-105'));
    mountChronosAttention(document.getElementById('w-chronos-attention'), src);
    mountFhsKlineLab(document.getElementById('w-fhs-kline-lab'));
  };
})();
