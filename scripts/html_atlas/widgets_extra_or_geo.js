/**
 * Project V — Documentary Cinema Widgets: OR Geometry & Ch0-Ch5 Visuals
 * Exposes: window.initWidgetsExtraOrGeo(data)
 *
 * Scenes (by documentary_screenplay.md):
 *   06. #w-cont-compound       : 连续复利的极限
 *   10. #w-put-convexity-lab   : 平值期权的凸性峰
 *   12. #w-t5-rollover-reset   : T-5 换月归零
 *   23. #w-engines-covariates  : 三引擎与 11 协变量 (缺口替代画法：无刻度示意线)
 *   24. #w-q9-vs-s300          : 9 个分位点不够用
 *   31. #w-constraint-sculptor : 庖丁解牛可行域 (440px)
 *   35. #w-socp-616-blueprint  : 616 变量蓝图
 *   40. #w-sharpe-cvar-gauge   : 夏普仪表与尾部 (缺口替代画法：示意钟形轮廓)
 *   44. #w-ablation-vss-regimes: 消融阶梯与四周期
 */
(function (global) {
  'use strict';

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    put: '#c084fc',
    model: '#f8fafc',
    ref: '#7dd3fc',
    thresh: 'rgba(255,255,255,0.85)',
    grid: 'rgba(148,163,184,0.08)',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8'
  };
  var MONO = 'ui-monospace,Consolas,monospace';
  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  var STYLE_ID = 'cw-cinema-style';
  function injectStyle() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '.cw-stage{margin:28px 0;font-family:' + SANS + ';}',
      '.cw-title{font-size:13px;color:#94a3b8;margin:0 0 8px 2px;font-weight:500;letter-spacing:0.2px;}',
      '.cw-box{position:relative;width:100%;background:#0b0f19;border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,0.03),inset 0 1px 0 rgba(255,255,255,0.03);}',
      '.cw-box canvas{display:block;width:100%;height:100%;touch-action:none;}',
      '.cw-ctrl-btn{position:absolute;top:10px;right:10px;width:28px;height:28px;border-radius:50%;border:none;background:rgba(255,255,255,0.06);color:#e2e8f0;font-size:12px;line-height:28px;text-align:center;padding:0;cursor:pointer;opacity:0.35;transition:opacity .2s,background .2s;z-index:4;}',
      '.cw-ctrl-btn:hover{opacity:1;background:rgba(255,255,255,0.14);}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOutQuart(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 4); }
  function seg(t, a, b) { return b <= a ? (t >= b ? 1 : 0) : clamp01((t - a) / (b - a)); }
  function reducedMotion() {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function mathText(ctx, expr, x, y, opts) {
    if (typeof global.drawMath === 'function') {
      global.drawMath(ctx, expr, x, y, opts);
    } else {
      ctx.save();
      ctx.fillStyle = (opts && opts.color) || C.text;
      ctx.font = ((opts && opts.weight) ? opts.weight + ' ' : '') + ((opts && opts.size) || 12) + 'px ' + MONO;
      ctx.textAlign = (opts && opts.align) || 'left';
      ctx.textBaseline = (opts && opts.baseline) || 'alphabetic';
      ctx.fillText(String(expr).replace(/\$/g, ''), x, y);
      ctx.restore();
    }
  }

  function normCDF(x) {
    var s = x < 0 ? -1 : 1;
    var a = Math.abs(x) / Math.SQRT2;
    var t = 1 / (1 + 0.3275911 * a);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
    return 0.5 * (1 + s * y);
  }
  function normPDF(x) { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI); }
  function bsPut(S, K, tau, r, sig) {
    if (tau <= 1e-6) return Math.max(K - S, 0);
    var sq = Math.sqrt(tau);
    var d1 = (Math.log(S / K) + (r + 0.5 * sig * sig) * tau) / (sig * sq);
    var d2 = d1 - sig * sq;
    return K * Math.exp(-r * tau) * normCDF(-d2) - S * normCDF(-d1);
  }
  function bsGamma(S, K, tau, r, sig) {
    if (tau <= 1e-6) return 0;
    var sq = Math.sqrt(tau);
    var d1 = (Math.log(S / K) + (r + 0.5 * sig * sig) * tau) / (sig * sq);
    return normPDF(d1) / (S * sig * sq);
  }

  function createCinemaScene(el, title, durationSec, heightPx, drawFn) {
    if (!el) return null;
    injectStyle();
    el.innerHTML = '';
    el.className = 'cw-stage cinema-stage';

    var hEl = document.createElement('div');
    hEl.className = 'cw-title';
    hEl.textContent = title;
    el.appendChild(hEl);

    var box = document.createElement('div');
    box.className = 'cw-box';
    box.style.height = heightPx + 'px';
    el.appendChild(box);

    var canvas = document.createElement('canvas');
    box.appendChild(canvas);

    var btn = document.createElement('button');
    btn.className = 'cw-ctrl-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', '播放控制');
    btn.textContent = '⏸';
    box.appendChild(btn);

    var state = {
      t: reducedMotion() ? durationSec : 0,
      playing: false,
      playedOnce: reducedMotion(),
      raf: null,
      lastTs: 0,
      w: 720,
      h: heightPx
    };

    var subCtrl = typeof global.attachCinemaSubAndProgress === 'function'
      ? global.attachCinemaSubAndProgress(box, state, durationSec)
      : null;

    function setSub(txt) {
      if (subCtrl) subCtrl.setSubtitle(txt);
      else if (typeof global.setCinemaSubtitle === 'function') global.setCinemaSubtitle(box, txt);
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      var w = Math.max(box.clientWidth || 720, 300);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(heightPx * dpr);
      state.w = w;
      state.h = heightPx;
      var ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render();
    }

    function render() {
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, state.w, state.h);
      drawFn(ctx, state.w, state.h, state.t, durationSec, state, setSub);
      btn.textContent = state.playing ? '⏸' : '↻';
    }

    if (subCtrl && subCtrl.progressEl) {
      subCtrl.progressEl.addEventListener('pointerdown', function () { render(); });
      window.addEventListener('pointermove', function (e) { if (e.buttons) render(); });
    }
    if (typeof global.waitForMathFonts === 'function') {
      global.waitForMathFonts(render);
    }

    function tick(ts) {
      if (!state.playing) return;
      if (!state.lastTs) state.lastTs = ts;
      var dt = Math.min((ts - state.lastTs) / 1000, 0.05);
      state.lastTs = ts;
      state.t += dt * (global.CINEMA_PACE || 0.48);
      if (state.t >= durationSec) {
        state.t = durationSec;
        state.playing = false;
        state.playedOnce = true;
      }
      render();
      if (state.playing) state.raf = requestAnimationFrame(tick);
    }

    function play() {
      if (state.playing) return;
      if (state.t >= durationSec) state.t = 0;
      state.playing = true;
      state.lastTs = 0;
      state.raf = requestAnimationFrame(tick);
      btn.textContent = '⏸';
    }

    function pause() {
      state.playing = false;
      if (state.raf) cancelAnimationFrame(state.raf);
      state.raf = null;
      btn.textContent = '↻';
    }

    btn.addEventListener('click', function () {
      if (state.playing) pause();
      else {
        if (state.t >= durationSec - 0.02) state.t = 0;
        play();
      }
    });

    if (typeof IntersectionObserver !== 'undefined') {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            if (!state.playedOnce && !reducedMotion()) play();
          } else {
            if (state.playing) pause();
          }
        }
      }, { threshold: 0.55 });
      io.observe(box);
    } else if (!reducedMotion()) {
      play();
    }

    window.addEventListener('resize', resize);
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resize).observe(box);
    }
    resize();
    return { state: state, render: render, pause: pause, play: play, canvas: canvas, box: box };
  }

  function useCam(ctx, W, H, worldW, worldH, keyframes, p) {
    if (typeof global.applyCamera === 'function') {
      return global.applyCamera(ctx, W, H, worldW, worldH, keyframes, p);
    }
    return { apply: function () {}, reset: function () {} };
  }

  function useTrackCam(ctx, W, H, worldW, worldH, keyframes, p) {
    if (typeof global.applyTrackCamera === 'function') {
      return global.applyTrackCamera(ctx, W, H, worldW, worldH, keyframes, p);
    }
    return useCam(ctx, W, H, worldW, worldH, keyframes, p);
  }

  function drawGrid(ctx, x0, y0, pw, ph, nx, ny) {
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    for (var i = 0; i <= nx; i++) {
      var x = x0 + (pw * i) / nx;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + ph); ctx.stroke();
    }
    for (var j = 0; j <= ny; j++) {
      var y = y0 + (ph * j) / ny;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + pw, y); ctx.stroke();
    }
  }

  // =========================================================================
  // Scene 06 (#w-cont-compound): 连续复利的极限
  // =========================================================================
  function initContCompound(el) {
    createCinemaScene(el, '连续复利的极限', 10.0, 400, function (ctx, W, H, t, dur, st, setSub) {
      var p = t / dur;
      var pBeat1 = easeOutCubic(seg(p, 0.00, 0.14));
      var pBeat2 = easeOutCubic(seg(p, 0.32, 0.48));
      var pBeat3 = easeOutCubic(seg(p, 0.68, 0.84));

      var wW = 720, wH = 400;
      var cam = useCam(ctx, W, H, wW, wH, [
        { p: 0.00, cx: 360, cy: 200, zoom: 1.0 },
        { p: 1.00, cx: 360, cy: 200, zoom: 1.0 }
      ], p);
      cam.apply(ctx);

      var pL = 62, pR = 175, pT = 34, pB = 64;
      var pw = wW - pL - pR, ph = wH - pT - pB;
      drawGrid(ctx, pL, pT, pw, ph, 4, 4);

      var r = 0.04;
      function mapX(tau) { return pL + (tau / 1.0) * pw; }
      function mapY(v) { return pT + ph - ((v - 0.998) / 0.048) * ph; }

      // Axes drawn immediately at t=0
      ctx.strokeStyle = 'rgba(148,163,184,0.3)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pL, pT); ctx.lineTo(pL, pT + ph); ctx.lineTo(pL + pw, pT + ph);
      ctx.stroke();

      [1.00, 1.01, 1.02, 1.03, 1.04].forEach(function (v) {
        mathText(ctx, '$' + v.toFixed(2) + '$', pL - 8, mapY(v) + 4, { size: 10, color: C.muted, align: 'right' });
      });
      [0, 0.25, 0.50, 0.75, 1.0].forEach(function (tauTick) {
        var tx = mapX(tauTick);
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.beginPath(); ctx.moveTo(tx, pT + ph); ctx.lineTo(tx, pT + ph + 4); ctx.stroke();
        mathText(ctx, '$' + tauTick.toFixed(2) + '$', tx, pT + ph + 16, { size: 10, color: C.muted, align: 'center' });
      });
      mathText(ctx, '本息和', pL + 6, pT - 12, { size: 11, color: C.muted, align: 'left' });
      mathText(ctx, '真实时间 $\\tau \\in [0, 1\\text{ 年}]$', pL + pw / 2, pT + ph + 32, { size: 11, color: C.muted, align: 'center' });

      if (p < 0.32) {
        setSub('按年 ($n=1$)、按季 ($n=4$)、按月 ($n=12$) 计息：一年内分步越多，离散阶梯越逼近光滑指数曲线。');
      } else if (p < 0.68) {
        setSub('当计息频率 $n=252 \\to \\infty$，阶梯融合成光滑指数曲线 $e^{r\\tau}$，年末极限为 $e^{0.04} = 1.040811$。');
      } else {
        setSub('连续复利满足指数可加性：先乘 $e^{r\\tau_1}$ ($\\tau_1=0.4$年) 再乘 $e^{r\\tau_2}$ ($\\tau_2=0.6$年) 等于 $e^{r(\\tau_1+\\tau_2)}$。');
      }

      function drawStaircase(nSteps, maxTau, col, width, alpha) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = col;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (var k = 0; k < nSteps; k++) {
          var t0 = k / nSteps, t1 = (k + 1) / nSteps;
          if (t0 > maxTau) break;
          var val = Math.pow(1 + r / nSteps, k);
          var valNext = Math.pow(1 + r / nSteps, k + 1);
          var xA = mapX(t0), xB = mapX(Math.min(t1, maxTau));
          if (k === 0) ctx.moveTo(xA, mapY(val));
          ctx.lineTo(xB, mapY(val));
          if (t1 <= maxTau) ctx.lineTo(xB, mapY(valNext));
        }
        ctx.stroke();
        ctx.restore();
      }

      // Beat 1: discrete steps n=1, n=4, n=12
      var stepFade = pBeat2 > 0 ? lerp(1, 0.25, pBeat2) : 1;
      drawStaircase(1, pBeat1, C.muted, 1.4, pBeat1 * stepFade);
      drawStaircase(4, pBeat1, C.put, 1.6, pBeat1 * stepFade);
      drawStaircase(12, pBeat1, C.thresh, 1.8, pBeat1 * (pBeat2 > 0 ? lerp(1, 0.35, pBeat2) : 1));

      // Beat 2: n=252 + continuous curve e^{r * tau}
      if (pBeat2 > 0.01) {
        drawStaircase(252, pBeat2, 'rgba(226,232,240,0.55)', 1.2, pBeat2 * 0.5);

        ctx.save();
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        var segs = 120, lim = Math.floor(segs * pBeat2);
        for (var i = 0; i <= lim; i++) {
          var tau = i / segs;
          var x = mapX(tau), y = mapY(Math.exp(r * tau));
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Limit endpoint callout
        var gx = mapX(1.0), gy = mapY(1.040811);
        ctx.globalAlpha = pBeat2 * lerp(1, 0.65, pBeat3);
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(gx, gy, 9, 0, Math.PI * 2); ctx.stroke();
        mathText(ctx, '日复利仅差 $0.000004$', gx - 14, gy - 14, { size: 10, color: C.spot, align: 'right' });
        ctx.restore();
      }

      // Beat 3: Explicit tau_1 = 0.4年 and tau_2 = 0.6年 split with multiplicative brackets
      if (pBeat3 > 0.01) {
        var tauSplit = 0.4;
        var x0 = mapX(0), xSplit = mapX(tauSplit), x1 = mapX(1.0);
        var ySplit = mapY(Math.exp(r * tauSplit));
        var yBase = pT + ph;

        ctx.save();
        ctx.globalAlpha = pBeat3;

        // Vertical split dashed line at tau_1 = 0.4
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(xSplit, pT + 14); ctx.lineTo(xSplit, yBase); ctx.stroke();
        ctx.setLineDash([]);

        // Highlight join dot
        ctx.fillStyle = C.spot;
        ctx.beginPath(); ctx.arc(xSplit, ySplit, 5.5, 0, Math.PI * 2); ctx.fill();

        // Bracket 1: [0, 0.4]
        var bY1 = yBase - 22;
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x0 + 2, bY1 - 5); ctx.lineTo(x0 + 2, bY1); ctx.lineTo(xSplit - 3, bY1); ctx.lineTo(xSplit - 3, bY1 - 5);
        ctx.stroke();
        mathText(ctx, '$\\tau_1 = 0.4\\text{年}\\;(\\times e^{r\\tau_1})$', (x0 + xSplit) / 2, bY1 - 8, { size: 10, color: C.spot, align: 'center', weight: 'bold' });

        // Bracket 2: [0.4, 1.0]
        ctx.strokeStyle = C.fut;
        ctx.beginPath();
        ctx.moveTo(xSplit + 3, bY1 - 5); ctx.lineTo(xSplit + 3, bY1); ctx.lineTo(x1 - 2, bY1); ctx.lineTo(x1 - 2, bY1 - 5);
        ctx.stroke();
        mathText(ctx, '$\\tau_2 = 0.6\\text{年}\\;(\\times e^{r\\tau_2})$', (xSplit + x1) / 2, bY1 - 8, { size: 10, color: C.fut, align: 'center', weight: 'bold' });

        // Multiplicative additivity banner
        mathText(ctx, '$e^{r\\tau_1} \\cdot e^{r\\tau_2} = e^{r(\\tau_1+\\tau_2)}$', pL + 14, pT + 26, { size: 12, color: C.spot, align: 'left', weight: 'bold' });
        ctx.restore();
      }

      // Right live comparison readout
      var rows = [
        { label: '年复利 $n=1$', val: '$1.040000$', show: pBeat1 > 0.2, col: C.muted },
        { label: '季复利 $n=4$', val: '$1.040604$', show: pBeat1 > 0.5, col: C.put },
        { label: '月复利 $n=12$', val: '$1.040742$', show: pBeat1 > 0.8, col: C.thresh },
        { label: '日复利 $n=252$', val: '$1.040807$', show: pBeat2 > 0.3, col: C.text },
        { label: '连续 $e^{0.04}$', val: '$1.040811$', show: pBeat2 > 0.7, col: C.fut }
      ];
      for (var j = 0; j < rows.length; j++) {
        if (!rows[j].show) continue;
        var ry = pT + 24 + j * 34;
        mathText(ctx, rows[j].label, wW - 162, ry, { size: 10, color: rows[j].col, align: 'left' });
        mathText(ctx, rows[j].val, wW - 14, ry, { size: 11, color: rows[j].col, align: 'right', weight: 'bold' });
      }
      cam.reset(ctx);
    });
  }

  // =========================================================================
  // Scene 10 (#w-put-convexity-lab): 平值期权的凸性峰
  // =========================================================================
  function initPutConvexityLab(el) {
    createCinemaScene(el, '平值期权的凸性峰', 10.0, 400, function (ctx, W, H, t, dur, st, setSub) {
      var p = t / dur;
      var wW = 720, wH = 400;
      var cam = useCam(ctx, W, H, wW, wH, [
        { p: 0.00, cx: 360, cy: 200, zoom: 1.00 },
        { p: 1.00, cx: 360, cy: 200, zoom: 1.00 }
      ], p);
      cam.apply(ctx);

      var pL = 52, pR = 32, pT = 26, pB = 46;
      var pw = wW - pL - pR;
      var topH = (wH - pT - pB) * 0.52;
      var botY = pT + topH + 22;
      var botH = (wH - pT - pB) - topH - 22;

      var sMin = 2.55, sMax = 3.45, tau = 30 / 252, r = 0.02, sig = 0.20;
      function mapX(s) { return pL + ((s - sMin) / (sMax - sMin)) * pw; }
      function mapYP(p) { return pT + topH - (p / 0.55) * topH; }
      function mapYG(g) { return botY + botH - (g / 2.2) * botH; }

      drawGrid(ctx, pL, pT, pw, topH, 4, 3);
      drawGrid(ctx, pL, botY, pw, botH, 4, 2);

      // Axes ticks & labels
      ctx.fillStyle = C.muted;
      ctx.font = '10px ' + MONO;
      ctx.textAlign = 'right';
      [0.0, 0.25, 0.50].forEach(function (v) { ctx.fillText(v.toFixed(2), pL - 6, mapYP(v) + 3); });
      [0.0, 1.0, 2.0].forEach(function (g) { ctx.fillText(g.toFixed(1), pL - 6, mapYG(g) + 3); });
      mathText(ctx, '期权价格 $P(S)$', pL + 6, pT + 14, { size: 11, color: C.muted, align: 'left' });
      mathText(ctx, '凸性 $\\Gamma(S)$', pL + 6, botY + 14, { size: 11, color: C.muted, align: 'left' });
      mathText(ctx, '虚值 $K=2.70$ / 平值 $K=3.00$ / 实值 $K=3.30$', pL + pw - 6, pT + 34, { size: 10, color: C.put, align: 'right' });

      if (t < 2.5) setSub('比较虚值 ($K=2.70$)、平值 ($K=3.00$) 与实值 ($K=3.30$) 认沽期权的价格曲线。');
      else if (t < 5.0) setSub('下方凸性曲线显示：平值期权在现价 $S=3.00$ 处拥有最高的 $\\Gamma = 1.9225$。');
      else setSub('平值认沽仅需 $2.63\\%$ 保费，却在暴跌时提供最强的加速保护。');

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.moveTo(mapX(3.0), pT); ctx.lineTo(mapX(3.0), botY + botH); ctx.stroke();
      ctx.restore();

      var strikes = [
        { K: 2.70, tag: '虚值', prem: '0.0050', delay: 0.0, note: '虚值便宜' },
        { K: 3.00, tag: '平值', prem: '0.0790', delay: 0.7, note: '' },
        { K: 3.30, tag: '实值', prem: '0.3011', delay: 1.4, note: '实值似期货' }
      ];

      var pSpot = easeOutCubic(seg(t, 5.0, 5.5));
      for (var idx = 0; idx < strikes.length; idx++) {
        var sItem = strikes[idx];
        var progP = easeOutCubic(seg(t, sItem.delay, sItem.delay + 1.1));
        var progG = easeOutCubic(seg(t, 2.5 + idx * 0.4, 4.2 + idx * 0.3));
        var alpha = idx === 1 ? 1.0 : lerp(0.75, 0.45, pSpot);

        if (progP > 0) {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = C.put;
          ctx.lineWidth = idx === 1 ? 2.6 : 1.5;
          ctx.beginPath();
          var N = 80, lim = Math.floor(N * progP);
          for (var i = 0; i <= lim; i++) {
            var s = lerp(sMin, sMax, i / N);
            var x = mapX(s), y = mapYP(bsPut(s, sItem.K, tau, r, sig));
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();

          if (progP > 0.6) {
            var yAt3 = mapYP(bsPut(3.0, sItem.K, tau, r, sig));
            ctx.fillStyle = idx === 1 ? C.put : C.text;
            ctx.beginPath(); ctx.arc(mapX(3.0), yAt3, idx === 1 ? 4.5 : 3, 0, Math.PI * 2); ctx.fill();
            ctx.font = '11px ' + MONO;
            ctx.textAlign = 'left';
            ctx.fillText(sItem.tag + ' ' + sItem.prem, mapX(3.0) + 8, yAt3 + (idx === 0 ? -12 : -4));
          }
          ctx.restore();
        }

        if (progG > 0) {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = idx === 1 ? C.put : C.muted;
          ctx.lineWidth = idx === 1 ? 2.4 : 1.4;
          ctx.beginPath();
          var NG = 80, limG = Math.floor(NG * progG);
          for (var j = 0; j <= limG; j++) {
            var sg = lerp(sMin, sMax, j / NG);
            var xg = mapX(sg), yg = mapYG(bsGamma(sg, sItem.K, tau, r, sig));
            if (j === 0) ctx.moveTo(xg, yg); else ctx.lineTo(xg, yg);
          }
          ctx.stroke();
          ctx.restore();
        }

        if (sItem.note && t >= 5.0 && t <= 7.0) {
          var nAlpha = t < 5.5 ? seg(t, 5.0, 5.4) : (1 - seg(t, 6.2, 6.9)) * 0.85;
          ctx.save();
          ctx.globalAlpha = nAlpha;
          ctx.fillStyle = C.text;
          ctx.font = '11px ' + SANS;
          ctx.textAlign = 'left';
          var ny = idx === 0 ? mapYP(0.02) - 10 : mapYP(0.32) - 10;
          ctx.fillText(sItem.note, mapX(2.60), ny);
          ctx.restore();
        }
      }

      if (t >= 3.2) {
        var gRoll = easeOutQuart(seg(t, 3.2, 4.8));
        mathText(ctx, '$\\Gamma_{\\max} = ' + (1.9225 * gRoll).toFixed(4) + '$', mapX(3.0), mapYG(1.9225) - 10, { size: 12, color: C.put, align: 'center', weight: 'bold' });
      }

      if (t >= 6.5) {
        ctx.save();
        ctx.globalAlpha = easeOutCubic(seg(t, 6.5, 7.2));
        mathText(ctx, '平值权利金 $2.63\\%$', pL + pw - 8, pT + 18, { size: 12, color: C.text, align: 'right' });
        ctx.restore();
      }

      ctx.fillStyle = C.muted;
      ctx.font = '11px ' + MONO;
      ctx.textAlign = 'center';
      [2.70, 3.00, 3.30].forEach(function (k) { ctx.fillText(k.toFixed(2), mapX(k), botY + botH + 15); });
      cam.reset(ctx);
    });
  }

  // =========================================================================
  // Scene 12 (#w-t5-rollover-reset): T-5 换月归零
  // =========================================================================
  function initT5RolloverReset(el) {
    createCinemaScene(el, 'T-5 强制展期与换月归零', 10.0, 410, function (ctx, W, H, t, dur, st, setSub) {
      var p = t / dur;
      var pBeat1 = easeOutCubic(seg(p, 0.00, 0.14));
      var pBeat2 = easeOutCubic(seg(p, 0.32, 0.48));
      var pBeat3 = easeOutCubic(seg(p, 0.68, 0.84));

      var wW = 720, wH = 410;
      var cam = useCam(ctx, W, H, wW, wH, [
        { p: 0.00, cx: 360, cy: 205, zoom: 1.00 },
        { p: 1.00, cx: 360, cy: 205, zoom: 1.00 }
      ], p);
      cam.apply(ctx);

      var pL = 52, pR = 24, pT = 26, pB = 48;
      var pw = wW - pL - pR, ph = wH - pT - pB;

      var pts = [
        [30, 0.0790], [20, 0.0650], [10, 0.0465], [6, 0.0362],
        [5, 0.0331], [4, 0.0297], [3, 0.0258], [2, 0.0211], [1, 0.0150], [0, 0]
      ];

      if (p < 0.32) {
        setSub('期权临近到期最后 5 天，时间价值加速坍塌形成 $T-5$ 悬崖；因此必须在 $T-5$ 接力换入次月新约。');
      } else if (p < 0.68) {
        setSub('对比统一时间轴：非换月日持仓平滑延续；$T-5$ 换月日旧约垂直归零 $x^{\\text{eff}} = 0$ 并扣减换仓成本 $-c\\|u\\|_1$。');
      } else {
        setSub('旧约归零并扣除成本后，立即在 $T-5$ 按新行权价 $K=S_t$ 重建次月平值新约 $u^+$，完成无缝展期。');
      }

      // Top panel: Time value decay & T-5 rollover schedule
      var topH = ph * 0.38;
      function mapXT(d) { return pL + ((30 - d) / 30) * pw; }
      function mapYT(v) { return pT + topH - (v / 0.09) * topH; }

      ctx.save();
      ctx.globalAlpha = lerp(1, 0.72, pBeat2);
      drawGrid(ctx, pL, pT, pw, topH, 6, 3);
      mathText(ctx, '时间价值 $P(\\tau)$', pL + 6, pT + 14, { size: 10, color: C.muted, align: 'left' });
      mathText(ctx, '剩余天数 $\\tau$: $30 \\to 0$ 日', pL + pw - 8, pT + 14, { size: 10, color: C.muted, align: 'right' });

      var x5 = mapXT(5), x0 = mapXT(0);
      ctx.fillStyle = 'rgba(239,83,80,0.12)';
      ctx.fillRect(x5, pT, x0 - x5, topH);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.spot;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x5, pT); ctx.lineTo(x5, pT + topH); ctx.stroke();
      ctx.setLineDash([]);
      mathText(ctx, '$T-5$ 悬崖', (x5 + x0) / 2, pT + 28, { size: 10, color: C.up, align: 'center', weight: 'bold' });

      ctx.strokeStyle = C.put;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var frac = i / (pts.length - 1);
        if (frac > pBeat1 && i > 0) break;
        var px = mapXT(pts[i][0]), py = mapYT(pts[i][1]);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Contract rollover bars
      var barY = pT + topH + 8;
      ctx.fillStyle = 'rgba(192,132,252,0.22)';
      ctx.beginPath(); ctx.roundRect(pL, barY, (x5 - pL) * pBeat1, 16, 3); ctx.fill();
      ctx.fillStyle = C.put;
      ctx.font = '10px ' + SANS;
      ctx.textAlign = 'left';
      ctx.fillText('当月合约持有期', pL + 8, barY + 12);

      if (pBeat1 > 0.35) {
        ctx.fillStyle = 'rgba(56,189,248,0.26)';
        ctx.beginPath(); ctx.roundRect(x5, barY, (x0 - x5) * pBeat1, 16, 3); ctx.fill();
        ctx.fillStyle = C.fut;
        ctx.font = '10px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText('次月新约', (x5 + x0) / 2, barY + 12);
      }
      ctx.restore();

      // Bottom two panels aligned to SAME time axis: T-7 -> T-6 -> T-5 换月日 -> T-4
      var by = pT + topH + 40;
      var bh = ph - topH - 40;
      var gap = 22;
      var panW = (pw - gap) / 2;
      var days = ['T-7', 'T-6', 'T-5 换月', 'T-4'];

      function drawPanelAxis(px0, titleExpr, badgeCol) {
        ctx.fillStyle = 'rgba(255,255,255,0.025)';
        ctx.strokeStyle = 'rgba(148,163,184,0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(px0, by, panW, bh, 8); ctx.fill(); ctx.stroke();

        mathText(ctx, titleExpr, px0 + 10, by + 18, { size: 11, color: badgeCol, align: 'left', weight: 'bold' });

        var axL = px0 + 22;
        var axR = px0 + panW - 18;
        var yZero = by + bh * 0.66;
        ctx.strokeStyle = 'rgba(148,163,184,0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(axL, yZero); ctx.lineTo(axR, yZero); ctx.stroke();
        mathText(ctx, '$0$', axL - 6, yZero + 3, { size: 9, color: C.muted, align: 'right' });

        for (var d = 0; d < 4; d++) {
          var dx = axL + (d / 3) * (axR - axL);
          ctx.strokeStyle = d === 2 ? 'rgba(247,183,49,0.35)' : 'rgba(148,163,184,0.12)';
          ctx.beginPath(); ctx.moveTo(dx, by + 28); ctx.lineTo(dx, yZero + 18); ctx.stroke();
          ctx.fillStyle = d === 2 ? C.spot : C.muted;
          ctx.font = (d === 2 ? 'bold ' : '') + '9px ' + SANS;
          ctx.textAlign = 'center';
          ctx.fillText(days[d], dx, by + bh - 6);
        }
        return { axL: axL, axR: axR, yZero: yZero, yHold: by + bh * 0.36 };
      }

      if (pBeat2 > 0.01) {
        ctx.save();
        ctx.globalAlpha = pBeat2;

        // Left: 非换月日 (r_j = 0, flat pass-through)
        var leftAx = drawPanelAxis(pL, '非换月日 ($r_j=0$)：持仓平移', C.fut);
        var lxEnd = lerp(leftAx.axL, leftAx.axR, pBeat2);
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(leftAx.axL, leftAx.yHold);
        ctx.lineTo(lxEnd, leftAx.yHold);
        ctx.stroke();

        ctx.fillStyle = C.fut;
        ctx.beginPath(); ctx.arc(lxEnd, leftAx.yHold, 4, 0, Math.PI * 2); ctx.fill();
        mathText(ctx, '$x^{\\text{eff}} = x_{t-1}$', (leftAx.axL + leftAx.axR) / 2, leftAx.yHold - 10, { size: 10, color: C.fut, align: 'center', weight: 'bold' });
        ctx.fillStyle = C.muted;
        ctx.font = '10px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText('零换仓损耗，直接延续', (leftAx.axL + leftAx.axR) / 2, leftAx.yZero + 14);

        // Right: T-5 换月日 (r_j = 1, vertical drop to 0 + cost bar -c||u||_1 + rebuild u^+)
        var rx0 = pL + panW + gap;
        var rightAx = drawPanelAxis(rx0, '$T-5$ 换月日 ($r_j=1$)：归零重建', C.spot);
        var xT5 = rightAx.axL + (2 / 3) * (rightAx.axR - rightAx.axL);

        // Step 1: Old contract holding T-7 -> T-5, then VERTICAL DROP to 0
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(rightAx.axL, rightAx.yHold);
        ctx.lineTo(xT5, rightAx.yHold);
        ctx.lineTo(xT5, rightAx.yZero);
        ctx.stroke();

        // Zero reset dot + label
        ctx.fillStyle = C.up;
        ctx.beginPath(); ctx.arc(xT5, rightAx.yZero, 4.5, 0, Math.PI * 2); ctx.fill();
        mathText(ctx, '$x^{\\text{eff}}=0$', xT5 - 6, rightAx.yZero - 8, { size: 10, color: C.up, align: 'right', weight: 'bold' });

        // Transaction cost bar below 0 at T-5
        var costH = 20 * pBeat2;
        ctx.fillStyle = C.up;
        ctx.beginPath(); ctx.roundRect(xT5 - 8, rightAx.yZero + 2, 16, costH, [0, 0, 3, 3]); ctx.fill();
        mathText(ctx, '$-c\\|u\\|_1$', xT5 - 12, rightAx.yZero + 16, { size: 9, color: C.up, align: 'right', weight: 'bold' });

        // Step 2 (Beat 3): Rebuild new next-month contract u^+ (K = S_t)
        if (pBeat3 > 0.01) {
          var rebuildX = xT5 + 3;
          var rebuildY = lerp(rightAx.yZero, rightAx.yHold, pBeat3);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(rebuildX, rightAx.yZero);
          ctx.lineTo(rebuildX, rebuildY);
          if (pBeat3 > 0.45) {
            ctx.lineTo(lerp(rebuildX, rightAx.axR, seg(pBeat3, 0.45, 1.0)), rebuildY);
          }
          ctx.stroke();

          if (pBeat3 > 0.5) {
            mathText(ctx, '重建 $u^+\\;(K=S_t)$', (rebuildX + rightAx.axR) / 2 + 8, rightAx.yHold - 10, { size: 10, color: C.spot, align: 'center', weight: 'bold' });
          }
        }
        ctx.restore();
      }
      cam.reset(ctx);
    });
  }

  // =========================================================================
  // Scene 23 (#w-engines-covariates): 2600x420 因果横移长卷
  // =========================================================================
  function initEnginesCovariates(el) {
    createCinemaScene(el, '三引擎演进与 11 维真实市场信号', 10.0, 420, function (ctx, W, H, t, dur, st, setSub) {
      var p = t / dur;
      var pZ1 = easeOutCubic(seg(p, 0.00, 0.14));
      var pZ2 = easeOutCubic(seg(p, 0.30, 0.50));
      var pZ3 = easeOutCubic(seg(p, 0.70, 0.86));
      var pPulse = seg(p, 0.40, 1.00);

      var wW = 2600, wH = 420;
      var cam = useTrackCam(ctx, W, H, wW, wH, [
        { p: 0.00, cx: 390, cy: 210, zoom: 1.0 },
        { p: 0.28, cx: 390, cy: 210, zoom: 1.0 },
        { p: 0.38, cx: 1300, cy: 210, zoom: 1.0 },
        { p: 0.68, cx: 1300, cy: 210, zoom: 1.0 },
        { p: 0.78, cx: 2210, cy: 210, zoom: 1.0 },
        { p: 1.00, cx: 2210, cy: 210, zoom: 1.0 }
      ], p);
      cam.apply(ctx);

      if (p < 0.32) {
        setSub('第一站：暴跌前夜 RV 平静（10.13%），只看历史价格的引擎 ① ② 对即将到来的悬崖完全“失明”。');
      } else if (p < 0.68) {
        setSub('第二站：暴跌前夜期权与期货早已拉响警报！11 路真实信号从盘面剥离并汇成 11 芯光缆向右传输。');
      } else {
        setSub('第三站：11 路信号接入多变量 LoRA（引擎 ③），预测线在悬崖前提前抬升，QLIKE 降至最优 0.591（p = 0.039）。');
      }

      // Continuous ground timeline across all 3 zones (x = 40..2560)
      ctx.save();
      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(40, 386); ctx.lineTo(2560, 386); ctx.stroke();
      ctx.restore();

      // =====================================================================
      // ZONE 1 (x = 0..780): 暴跌前夜为什么旧引擎会“失明”
      // =====================================================================
      var z1L = 56, z1T = 48, z1W = 480, z1H = 290;
      drawGrid(ctx, z1L, z1T, z1W, z1H, 6, 4);

      function z1X(u) { return z1L + u * z1W; }
      function z1Y(vol) { return z1T + z1H - ((vol - 5) / 45) * z1H; }

      // Y-axis ticks (10% .. 45%)
      [10, 20, 30, 40].forEach(function (v) {
        mathText(ctx, '$' + v + '\\%$', z1L - 8, z1Y(v) + 4, { size: 10, color: C.muted, align: 'right' });
      });

      // Crash cliff vertical marker at u = 0.72
      var cliffX = z1X(0.72);
      ctx.save();
      ctx.fillStyle = 'rgba(239,83,80,0.10)';
      ctx.fillRect(cliffX, z1T, z1L + z1W - cliffX, z1H);
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = C.up;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cliffX, z1T); ctx.lineTo(cliffX, z1T + z1H); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.up;
      ctx.font = 'bold 11px ' + SANS;
      ctx.textAlign = 'center';
      ctx.fillText('暴跌悬崖', cliffX + 42, z1T + 18);
      ctx.restore();

      // True RV curve: calm ~10.13% before cliff, then shoots to 41%+
      var rvPts = [
        [0.00, 11.2], [0.15, 10.6], [0.30, 10.4], [0.45, 9.9], [0.60, 10.3],
        [0.70, 10.13], [0.75, 24.0], [0.82, 37.5], [0.92, 41.2], [1.00, 39.8]
      ];
      ctx.save();
      ctx.strokeStyle = C.text;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var i = 0; i < rvPts.length; i++) {
        var rx = z1X(rvPts[i][0]), ry = z1Y(rvPts[i][1]);
        if (i === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
      }
      ctx.stroke();
      mathText(ctx, '$\\text{RV }10.13\\%$', z1X(0.56), z1Y(10.13) - 12, { size: 10, color: C.text, align: 'center', weight: 'bold' });
      ctx.restore();

      // Engine 1 (历史抽样 0.648) & Engine 2 (Bolt-Tiny 0.619) lagging flat across the cliff
      if (pZ1 > 0.05) {
        ctx.save();
        ctx.globalAlpha = pZ1;
        // Engine 1 flat red dashed
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = C.up;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(z1X(0.05), z1Y(12.2));
        ctx.lineTo(z1X(0.95), z1Y(13.0));
        ctx.stroke();

        // Engine 2 slightly curved blue
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(z1X(0.05), z1Y(11.0));
        ctx.lineTo(z1X(0.72), z1Y(10.5));
        ctx.lineTo(z1X(0.95), z1Y(17.5));
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = C.up;
        ctx.font = 'bold 11px ' + SANS;
        ctx.textAlign = 'left';
        ctx.fillText('只看价格 → 失明', cliffX + 10, z1Y(15.5));

        // Compact QLIKE comparison bars on right of Zone 1 (x = 560..760)
        var bx1 = 566, bw1 = 180;
        ctx.fillStyle = C.title;
        ctx.font = 'bold 11px ' + SANS;
        ctx.fillText('旧引擎误差', bx1, 76);

        // Engine 1 bar
        ctx.fillStyle = C.up;
        ctx.beginPath(); ctx.roundRect(bx1, 98, bw1 * 0.92 * pZ1, 16, 4); ctx.fill();
        ctx.fillStyle = C.text; ctx.font = '10px ' + SANS;
        ctx.fillText('① 历史抽样', bx1, 92);
        mathText(ctx, '$\\text{QLIKE }0.648$', bx1, 130, { size: 10, color: C.up, align: 'left', weight: 'bold' });

        // Engine 2 bar
        ctx.fillStyle = C.fut;
        ctx.beginPath(); ctx.roundRect(bx1, 166, bw1 * 0.78 * pZ1, 16, 4); ctx.fill();
        ctx.fillStyle = C.text; ctx.font = '10px ' + SANS;
        ctx.fillText('② Bolt-Tiny', bx1, 160);
        mathText(ctx, '$\\text{QLIKE }0.619$', bx1, 198, { size: 10, color: C.fut, align: 'left', weight: 'bold' });
        ctx.restore();
      }

      // =====================================================================
      // ZONE 2 (x = 780..1820): 市场在暴跌前早已在期权与期货里拉响警报！
      // =====================================================================
      var z2TopY = 48, z2BotY = 224, z2H = 136;

      // Left-Zone 2 (x = 810..1240): Option Volatility Smile + Term Structure + PCR
      var smX = 820, smW = 390;
      drawGrid(ctx, smX, z2TopY, smW, z2H, 4, 3);
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, pZ2);
      ctx.fillStyle = C.spot;
      ctx.font = 'bold 11px ' + SANS;
      ctx.textAlign = 'left';
      ctx.fillText('期权提前预警', smX, z2TopY - 10);

      // Asymmetric Put-heavy smile curve
      ctx.strokeStyle = C.put;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var s = 0; s <= 30; s++) {
        var u = s / 30;
        var sx = smX + u * smW;
        var syV = 0.88 * Math.pow(Math.max(0, 0.58 - u) / 0.58, 1.5) + 0.25 * Math.pow(Math.max(0, u - 0.58) / 0.42, 1.6);
        var sy = z2TopY + z2H - 16 - syV * (z2H - 28);
        if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // ATM IV 41.25% >> RV 10.13% & Left-tail Put wing & Term inversion & PCR 1.78
      ctx.fillStyle = C.up;
      ctx.beginPath(); ctx.arc(smX + 12, z2TopY + 18, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillText('左尾抢保险', smX + 22, z2TopY + 22);
      mathText(ctx, '$\\text{ATM IV }41.25\\% \\gg \\text{RV }10.13\\%$', smX + smW - 8, z2TopY + 22, { size: 10, color: C.put, align: 'right', weight: 'bold' });
      mathText(ctx, '近月倒挂 · $\\text{PCR}=1.78$', smX + smW - 8, z2TopY + z2H - 10, { size: 10, color: C.spot, align: 'right', weight: 'bold' });
      ctx.restore();

      // Bottom-Left Zone 2: Futures Deep Discount (-1.0%) + 510050 dragging 510880 (rho=0.86)
      var fuX = 820, fuW = 390;
      drawGrid(ctx, fuX, z2BotY, fuW, z2H, 4, 3);
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, pZ2);
      ctx.fillStyle = C.fut;
      ctx.font = 'bold 11px ' + SANS;
      ctx.textAlign = 'left';
      ctx.fillText('期指贴水与跨标的', fuX, z2BotY - 10);

      // Dual crash lead-lag trajectories: 510050 spikes first, 510880 follows
      var p050 = [0.18, 0.25, 0.42, 0.72, 0.88, 0.84, 0.92];
      var p880 = [0.15, 0.17, 0.22, 0.45, 0.70, 0.78, 0.86];
      ctx.strokeStyle = C.ref;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (var k1 = 0; k1 < p050.length; k1++) {
        var kx1 = fuX + (k1 / 6) * fuW;
        var ky1 = z2BotY + z2H - 14 - p050[k1] * (z2H - 30);
        if (k1 === 0) ctx.moveTo(kx1, ky1); else ctx.lineTo(kx1, ky1);
      }
      ctx.stroke();

      ctx.strokeStyle = C.spot;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (var k2 = 0; k2 < p880.length; k2++) {
        var kx2 = fuX + (k2 / 6) * fuW;
        var ky2 = z2BotY + z2H - 14 - p880[k2] * (z2H - 30);
        if (k2 === 0) ctx.moveTo(kx2, ky2); else ctx.lineTo(kx2, ky2);
      }
      ctx.stroke();

      mathText(ctx, '贴水 $-1.0\\%$ · 利率 $2.1\\%$', fuX + 8, z2BotY + 20, { size: 10, color: C.up, align: 'left', weight: 'bold' });
      mathText(ctx, '$510050 \\to 510880\\;(\\rho=0.86)$', fuX + fuW - 8, z2BotY + z2H - 10, { size: 10, color: C.spot, align: 'right', weight: 'bold' });
      ctx.restore();

      // 11 Glowing Colored Signal Threads peeling OFF Zone 2 charts and braiding into an 11-channel cable -> Zone 3!
      var cableHubX = 1600, cableHubY = 200;
      var plugX = 1920, plugY = 200;
      var threadSpecs = [
        { sy: z2TopY + 24, col: C.put, lbl: '波动率 (2维)' },
        { sy: z2TopY + 46, col: C.put, lbl: '' },
        { sy: z2TopY + 68, col: C.up, lbl: '偏度 (2维)' },
        { sy: z2TopY + 88, col: C.up, lbl: '' },
        { sy: z2TopY + 110, col: C.spot, lbl: '期限 (1维)' },
        { sy: z2TopY + 128, col: C.spot, lbl: '情绪 (2维)' },
        { sy: z2BotY + 24, col: C.fut, lbl: '' },
        { sy: z2BotY + 46, col: C.fut, lbl: '贴水利率 (2维)' },
        { sy: z2BotY + 72, col: C.ref, lbl: '' },
        { sy: z2BotY + 98, col: C.spot, lbl: '跨标的 (2维)' },
        { sy: z2BotY + 122, col: C.ref, lbl: '' }
      ];

      ctx.save();
      ctx.globalAlpha = Math.max(0.25, pZ2);
      for (var th = 0; th < 11; th++) {
        var ts = threadSpecs[th];
        var startX = 1215;
        var startY = ts.sy;
        var endY = cableHubY + (th - 5) * 3.2;

        ctx.strokeStyle = ts.col;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(startX + 140, startY, cableHubX - 120, endY, cableHubX, endY);
        ctx.lineTo(plugX, plugY + (th - 5) * 3.2);
        ctx.stroke();

        if (ts.lbl) {
          ctx.fillStyle = ts.col;
          ctx.font = 'bold 10px ' + SANS;
          ctx.textAlign = 'left';
          ctx.fillText(ts.lbl, startX + 16, startY - 4);
        }

        // Animated pulse traveling along the 11-channel cable
        var uP = (pPulse * 1.6 + th * 0.09) % 1;
        var pxP = lerp(startX, plugX, uP);
        var pyP = uP < 0.5 ? lerp(startY, endY, easeInOutCubic(uP * 2)) : endY;
        ctx.fillStyle = '#fff8dc';
        ctx.beginPath(); ctx.arc(pxP, pyP, 3.0, 0, Math.PI * 2); ctx.fill();
      }

      // Cable bundler collar
      ctx.fillStyle = 'rgba(247,183,49,0.20)';
      ctx.strokeStyle = C.spot;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(cableHubX - 42, cableHubY - 26, 84, 52, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.spot;
      ctx.font = 'bold 11px ' + SANS;
      ctx.textAlign = 'center';
      ctx.fillText('11 维光缆', cableHubX, cableHubY + 4);
      ctx.restore();

      // =====================================================================
      // ZONE 3 (x = 1820..2600): 11 路信号接入 Engine 3 提前拉响警报
      // =====================================================================
      var z3L = 1920, z3T = 54, z3W = 420, z3H = 260;
      drawGrid(ctx, z3L, z3T, z3W, z3H, 5, 4);

      function z3X(u) { return z3L + u * z3W; }
      function z3Y(vol) { return z3T + z3H - ((vol - 5) / 45) * z3H; }

      ctx.save();
      ctx.globalAlpha = Math.max(0.25, pZ3);

      // Engine 3 plug socket
      ctx.fillStyle = 'rgba(247,183,49,0.16)';
      ctx.strokeStyle = C.spot;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(z3L - 6, plugY - 24, 12, 48, 4); ctx.fill(); ctx.stroke();

      // Cliff in Zone 3
      var cliff3X = z3X(0.68);
      ctx.fillStyle = 'rgba(239,83,80,0.10)';
      ctx.fillRect(cliff3X, z3T, z3L + z3W - cliff3X, z3H);
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = C.up;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cliff3X, z3T); ctx.lineTo(cliff3X, z3T + z3H); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.up;
      ctx.font = 'bold 10px ' + SANS;
      ctx.textAlign = 'center';
      ctx.fillText('暴跌悬崖', cliff3X + 36, z3T + 16);

      // Real RV curve in Zone 3
      ctx.strokeStyle = 'rgba(226,232,240,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var j = 0; j < rvPts.length; j++) {
        var r3x = z3X(rvPts[j][0]), r3y = z3Y(rvPts[j][1]);
        if (j === 0) ctx.moveTo(r3x, r3y); else ctx.lineTo(r3x, r3y);
      }
      ctx.stroke();

      // Gold LoRA Engine 3 forecast curve LIFTING BEFORE THE CLIFF!
      var loraPts = [
        [0.00, 11.5], [0.25, 11.2], [0.42, 14.8], [0.54, 24.5], [0.64, 34.0],
        [0.72, 39.5], [0.85, 41.0], [1.00, 40.2]
      ];
      ctx.strokeStyle = C.spot;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      for (var l = 0; l < loraPts.length; l++) {
        var lx3 = z3X(loraPts[l][0]), ly3 = z3Y(loraPts[l][1]);
        if (l === 0) ctx.moveTo(lx3, ly3); else ctx.lineTo(lx3, ly3);
      }
      ctx.stroke();

      ctx.fillStyle = C.spot;
      ctx.beginPath(); ctx.arc(z3X(0.54), z3Y(24.5), 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.font = 'bold 11px ' + SANS;
      ctx.textAlign = 'right';
      ctx.fillText('提前预警！', z3X(0.52), z3Y(26.5));

      // Final QLIKE comparison ladder on far right (x = 2365..2565)
      var fx = 2365, fw = 190;
      ctx.fillStyle = C.spot;
      ctx.font = 'bold 11px ' + SANS;
      ctx.textAlign = 'left';
      ctx.fillText('③ LoRA 最优', fx, 78);

      // 0.648 ghost
      ctx.fillStyle = 'rgba(239,83,80,0.35)';
      ctx.beginPath(); ctx.roundRect(fx, 98, fw * 0.92, 14, 4); ctx.fill();
      mathText(ctx, '$0.648$', fx + fw * 0.92, 92, { size: 9, color: C.up, align: 'right' });

      // 0.619 ghost
      ctx.fillStyle = 'rgba(56,189,248,0.35)';
      ctx.beginPath(); ctx.roundRect(fx, 130, fw * 0.78, 14, 4); ctx.fill();
      mathText(ctx, '$0.619$', fx + fw * 0.78, 124, { size: 9, color: C.fut, align: 'right' });

      // 0.591 glowing gold winner!
      ctx.fillStyle = C.spot;
      ctx.beginPath(); ctx.roundRect(fx, 168, fw * lerp(0.78, 0.56, pZ3), 20, 4); ctx.fill();
      mathText(ctx, '$\\text{QLIKE}=0.591$', fx, 210, { size: 12, color: C.spot, align: 'left', weight: 'bold' });
      mathText(ctx, '$\\text{最优}\\;(p=0.039)$', fx, 230, { size: 11, color: C.text, align: 'left', weight: 'bold' });
      ctx.restore();

      cam.reset(ctx);
    });
  }

  // =========================================================================
  // Scene 24 (#w-q9-vs-s300): 九分位压缩 vs S=300 联合情景
  // =========================================================================
  function initQ9VsS300(el, cvar300Data) {
    // Normalize losses so positive number = downward loss % (e.g. 24.99 means -24.99% loss)
    var losses = (cvar300Data && cvar300Data.sorted_losses_pct) ? cvar300Data.sorted_losses_pct.slice() : null;
    if (!losses || !losses.length) {
      losses = [];
      for (var i = 0; i < 300; i++) {
        var frac = i / 299;
        // Realistic sorted loss curve from +3% (slight gain) down to -30% tail loss
        var lossVal = -3.0 + Math.pow(frac, 2.2) * 33.0;
        losses.push(lossVal);
      }
    } else {
      // Ensure sorted from best (smallest loss) to worst (largest loss)
      losses.sort(function (a, b) { return a - b; });
    }
    var var95 = (cvar300Data && cvar300Data.var_95_pct) || 17.30;
    var cvar95 = (cvar300Data && cvar300Data.cvar_95_pct) || 23.99;

    createCinemaScene(el, '九分位压缩 vs S=300 联合情景', 10.0, 410, function (ctx, W, H, t, dur, st, setSub) {
      var p = t / dur;
      var pBeat1 = easeOutCubic(seg(p, 0.00, 0.14));
      var pExpand = easeInOutCubic(seg(p, 0.32, 0.48));
      var pTailAnnot = easeOutCubic(seg(p, 0.42, 0.52));
      var pBeat3 = easeOutCubic(seg(p, 0.68, 0.84));

      var wW = 740, wH = 410;
      var cam = useCam(ctx, W, H, wW, wH, [
        { p: 0.00, cx: 370, cy: 205, zoom: 1.00 },
        { p: 1.00, cx: 370, cy: 205, zoom: 1.00 }
      ], p);
      cam.apply(ctx);

      if (p < 0.32) {
        setSub('9 个分位数里，最差 $5\\%$ 尾部只能抓到粗糙的 1 根柱子（$1/9 = 11.11\\%$ 颗粒太粗！）。');
      } else if (p < 0.68) {
        setSub('展开为 $S = 300$ 根排序情景柱：最差 15 根（$15/300 = 5\\%$）精确切出 $\\text{VaR}_{95} = 17.30\\%$ 与 $\\text{CVaR}_{95} = 23.99\\%$。');
      } else {
        setSub('放大最差尾部情景 #28 并拆解：510880（$-24.99\\%$）、510050（$-29.04\\%$）与 IV（$+15.37\\%$）同日联动暴跌。');
      }

      var pL = 56;
      var pR = lerp(24, 240, pBeat3);
      var pT = 34;
      var pB = 64;
      var pw = wW - pL - pR;
      var ph = wH - pT - pB;

      // Consistent downward y-axis across ALL 3 frames: +4% at top -> 0% -> -32% at bottom
      var yMaxGain = 4;
      var yMaxLoss = 32;
      function mapLossY(lossPct) {
        // lossPct > 0 means downward loss (-lossPct); lossPct < 0 means slight gain
        return pT + ((lossPct + yMaxGain) / (yMaxGain + yMaxLoss)) * ph;
      }
      var yZero = mapLossY(0);

      drawGrid(ctx, pL, pT, pw, ph, 5, 4);

      // Consistent y-axis ticks: 0%, -10%, -20%, -30%
      ctx.save();
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pL, pT); ctx.lineTo(pL, pT + ph);
      ctx.moveTo(pL, yZero); ctx.lineTo(pL + pw, yZero);
      ctx.stroke();

      [0, 10, 20, 30].forEach(function (lv) {
        var yy = mapLossY(lv);
        ctx.strokeStyle = 'rgba(148,163,184,0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pL, yy); ctx.lineTo(pL + pw, yy); ctx.stroke();
        var lbl = lv === 0 ? '$0\\%$' : ('$-' + lv + '\\%$');
        mathText(ctx, lbl, pL - 8, yy + 3, { size: 10, color: C.muted, align: 'right' });
      });
      ctx.fillStyle = C.muted;
      ctx.font = '10px ' + SANS;
      ctx.textAlign = 'left';
      ctx.fillText('亏损幅度（向下）', pL + 6, pT + 12);
      ctx.restore();

      // Beat 1: 9 discrete quantile bars (q10..q90) hanging DOWNWARD from 0%
      if (pExpand < 0.99) {
        ctx.save();
        ctx.globalAlpha = pBeat1 * (1 - pExpand);
        var qLosses = [1.5, 3.2, 5.0, 7.2, 9.8, 12.6, 15.8, 19.5, 25.0];
        var qLabels = ['q_{90}', 'q_{80}', 'q_{70}', 'q_{60}', 'q_{50}', 'q_{40}', 'q_{30}', 'q_{20}', 'q_{10}'];
        var slotW = pw / 9;
        var bw = slotW - 10;

        // Highlight worst 1 bar (5% tail zone)
        var tailX = pL + 8 * slotW;
        ctx.fillStyle = 'rgba(239,83,80,0.12)';
        ctx.fillRect(tailX, pT, slotW, ph);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = C.up;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(tailX, pT); ctx.lineTo(tailX, pT + ph); ctx.stroke();
        ctx.setLineDash([]);

        for (var b = 0; b < 9; b++) {
          var bx = pL + b * slotW + 5;
          var barLoss = qLosses[b] * pBeat1;
          var bBottom = mapLossY(barLoss);
          var bh = bBottom - yZero;
          ctx.fillStyle = b === 8 ? C.up : 'rgba(148,163,184,0.45)';
          ctx.beginPath();
          ctx.roundRect(bx, yZero, bw, Math.max(2, bh), [0, 0, 4, 4]);
          ctx.fill();

          mathText(ctx, '$' + qLabels[b] + '$', bx + bw / 2, pT + ph + 16, {
            size: 10,
            color: b === 8 ? C.up : C.muted,
            align: 'center'
          });
        }

        // Crude 1/9 = 11.11% callout
        mathText(ctx, '$1/9 = 11.11\\%\\;(\\text{颗粒太粗！})$', tailX - 8, pT + 22, {
          size: 11,
          color: C.up,
          align: 'right',
          weight: 'bold'
        });
        ctx.fillStyle = C.text;
        ctx.font = 'bold 11px ' + SANS;
        ctx.textAlign = 'right';
        ctx.fillText('最差 5% 尾部只有这 1 根', tailX - 8, pT + 40);
        ctx.restore();
      }

      // Beat 2 & 3: 300 sorted scenario bars (hanging downward for loss)
      if (pExpand > 0.01) {
        var n = losses.length;
        var tailStart = n - 15;
        var scen28Idx = n - 7; // Representative scenario #28 inside the 15-bar worst tail
        var barW = Math.max(1.2, pw / n);

        for (var k = 0; k < n; k++) {
          var lv = losses[k];
          var isTail = k >= tailStart;
          var is28 = k === scen28Idx;
          var barAlpha = pExpand;
          if (pBeat3 > 0.2 && !isTail) barAlpha *= lerp(1, 0.28, pBeat3);
          if (pBeat3 > 0.4 && isTail && !is28) barAlpha *= lerp(1, 0.55, pBeat3);

          ctx.save();
          ctx.globalAlpha = barAlpha;
          ctx.fillStyle = is28 && pBeat3 > 0.15 ? C.spot : (isTail ? C.up : (lv > 0 ? 'rgba(148,163,184,0.48)' : C.down));
          var xBar = pL + (k / n) * pw;
          var yVal = mapLossY(lv * pExpand);
          if (lv >= 0) {
            ctx.fillRect(xBar, yZero, is28 && pBeat3 > 0.15 ? Math.max(3.5, barW * 2.2) : barW, Math.max(1, yVal - yZero));
          } else {
            ctx.fillRect(xBar, yVal, barW, Math.max(1, yZero - yVal));
          }
          ctx.restore();
        }

        // VaR95 & CVaR95 lines (Beat 2 & dimmed in Beat 3)
        if (pTailAnnot > 0.01) {
          var vx = pL + (tailStart / n) * pw;
          var yVar = mapLossY(var95);
          var yCvar = mapLossY(cvar95);

          ctx.save();
          ctx.globalAlpha = pTailAnnot * lerp(1, 0.72, pBeat3);

          // Shaded worst 15 bars zone
          ctx.fillStyle = 'rgba(239,83,80,0.10)';
          ctx.fillRect(vx, pT, pL + pw - vx, ph);

          // Vertical 5% cut
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = C.thresh;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(vx, pT); ctx.lineTo(vx, pT + ph); ctx.stroke();

          // Horizontal VaR_95 line
          ctx.strokeStyle = C.thresh;
          ctx.beginPath(); ctx.moveTo(pL, yVar); ctx.lineTo(pL + pw, yVar); ctx.stroke();
          ctx.setLineDash([]);

          mathText(ctx, '$\\text{VaR}_{95} = 17.30\\%$', vx - 8, yVar - 6, {
            size: 11,
            color: C.thresh,
            align: 'right',
            weight: 'bold'
          });

          // Horizontal CVaR_95 average across worst 15 bars
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(vx, yCvar); ctx.lineTo(pL + pw, yCvar); ctx.stroke();
          mathText(ctx, '$\\text{CVaR}_{95} = 23.99\\%$', vx - 8, yCvar + 4, {
            size: 11,
            color: C.spot,
            align: 'right',
            weight: 'bold'
          });

          mathText(ctx, '$15/300 = 5\\%\\;(\\text{最差}\\,15\\,\\text{根})$', pL + pw - 4, pT + 14, {
            size: 10,
            color: C.up,
            align: 'right',
            weight: 'bold'
          });
          ctx.restore();
        }

        // X-axis label for S=300
        ctx.save();
        ctx.globalAlpha = pExpand;
        mathText(ctx, '$S = 300\\;\\text{排序情景柱}\\;(1 \\to 300)$', pL + pw / 2, pT + ph + 16, {
          size: 10,
          color: C.muted,
          align: 'center'
        });
        ctx.restore();
      }

      // Beat 3: Zoom into Scenario #28 and split into paired crash (510880, 510050, IV)
      if (pBeat3 > 0.01) {
        var n3 = losses.length;
        var s28X = pL + ((n3 - 7) / n3) * pw;
        var s28Y = mapLossY(losses[n3 - 7]);
        var cardX = wW - 218;
        var cardY = 34;
        var cardW = 204;
        var cardH = ph;

        ctx.save();
        ctx.globalAlpha = pBeat3;

        // Zoom connector lines from Scenario #28 bar to right detail card
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(s28X + 2, yZero + 12);
        ctx.lineTo(cardX, cardY + 24);
        ctx.moveTo(s28X + 2, s28Y);
        ctx.lineTo(cardX, cardY + cardH - 24);
        ctx.stroke();
        ctx.setLineDash([]);

        // Detail card
        ctx.fillStyle = 'rgba(247,183,49,0.06)';
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(cardX, cardY, cardW, cardH, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = C.spot;
        ctx.font = 'bold 11px ' + SANS;
        ctx.textAlign = 'left';
        ctx.fillText('情景 #28 拆解：同日成对暴跌', cardX + 12, cardY + 20);

        // Card internal 0% baseline (consistent downward for negative returns, upward for IV spike)
        var cZeroY = cardY + cardH * 0.44;
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cardX + 14, cZeroY);
        ctx.lineTo(cardX + cardW - 14, cZeroY);
        ctx.stroke();
        mathText(ctx, '$0\\%$', cardX + cardW - 14, cZeroY - 4, { size: 9, color: C.muted, align: 'right' });

        var pairItems = [
          { name: '510880', val: -24.99, txt: '$-24.99\\%$', col: C.spot, sub: '红利ETF' },
          { name: '510050', val: -29.04, txt: '$-29.04\\%$', col: C.ref, sub: '上证50' },
          { name: 'IV 飙升', val: 15.37, txt: '$+15.37\\%$', col: C.put, sub: '恐慌波动率' }
        ];
        var scaleC = (cardH * 0.40) / 30;
        for (var j = 0; j < pairItems.length; j++) {
          var item = pairItems[j];
          var ix = cardX + 26 + j * 56;
          var ibw = 32;
          var ih = Math.abs(item.val) * scaleC * pBeat3;

          ctx.fillStyle = item.col;
          if (item.val < 0) {
            ctx.beginPath();
            ctx.roundRect(ix, cZeroY, ibw, ih, [0, 0, 4, 4]);
            ctx.fill();
            mathText(ctx, item.txt, ix + ibw / 2, cZeroY + ih + 13, { size: 9, color: item.col, align: 'center', weight: 'bold' });
          } else {
            ctx.beginPath();
            ctx.roundRect(ix, cZeroY - ih, ibw, ih, [4, 4, 0, 0]);
            ctx.fill();
            mathText(ctx, item.txt, ix + ibw / 2, cZeroY - ih - 6, { size: 9, color: item.col, align: 'center', weight: 'bold' });
          }

          ctx.fillStyle = C.text;
          ctx.font = 'bold 10px ' + MONO;
          ctx.textAlign = 'center';
          ctx.fillText(item.name, ix + ibw / 2, cardY + cardH - 22);
          ctx.fillStyle = C.muted;
          ctx.font = '9px ' + SANS;
          ctx.fillText(item.sub, ix + ibw / 2, cardY + cardH - 9);
        }
        ctx.restore();
      }
      cam.reset(ctx);
    });
  }

  // =========================================================================
  // Scene 31 (#w-constraint-sculptor): 庖丁解牛可行域 (440px)
  // =========================================================================
  function initConstraintSculptor(el) {
    createCinemaScene(el, '庖丁解牛可行域', 10.0, 440, function (ctx, W, H, t, dur, st, setSub) {
      var p = t / dur;
      var pC12 = easeOutCubic(seg(p, 0.00, 0.14));
      var pC3 = easeInOutCubic(seg(p, 0.32, 0.48));
      var pL1Disk = easeOutCubic(seg(p, 0.68, 0.84));

      var wW = 720, wH = 440;
      var cam = useCam(ctx, W, H, wW, wH, [
        { p: 0.00, cx: 360, cy: 220, zoom: 1.00 },
        { p: 1.00, cx: 360, cy: 220, zoom: 1.00 }
      ], p);
      cam.apply(ctx);

      var pL = 60, pR = 44, pT = 30, pB = 50;
      var pw = wW - pL - pR, ph = wH - pT - pB;

      var xMin = -1.4, xMax = 0.4, yMin = -0.4, yMax = 1.4;
      function mapX(x) { return pL + ((x - xMin) / (xMax - xMin)) * pw; }
      function mapY(y) { return pT + ph - ((y - yMin) / (yMax - yMin)) * ph; }

      drawGrid(ctx, pL, pT, pw, ph, 6, 6);

      if (p < 0.32) {
        setSub('第一、二刀：C1 限制期货仅做空 ($-1 \\le x_{\\text{fut}} \\le 0$)，C2 限制看跌期权纯多头 ($0 \\le x_{\\text{put}} \\le 1$)，切出单位正方形。');
      } else if (p < 0.68) {
        setSub('第三刀 C3：危机期期权权利金升至 $P/S = 0.24$，保证金约束 $0.12|x_{\\text{fut}}| + 0.24 x_{\\text{put}} \\le 0.30$ 切掉左上角形成五边形。');
      } else {
        setSub('C8 刻出 $L_1$ 换手代价菱形，C11 在原点浮现静摩擦圆盘 $\\|g\\|_2 \\le \\rho$：微弱梯度向量 $g$ 落入盘内即自动锁零！');
      }

      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pL, mapY(0)); ctx.lineTo(pL + pw, mapY(0));
      ctx.moveTo(mapX(0), pT); ctx.lineTo(mapX(0), pT + ph);
      ctx.stroke();

      [-1, 0].forEach(function (v) { mathText(ctx, '$' + v + '$', mapX(v), mapY(0) + 14, { size: 10, color: C.muted, align: 'center' }); });
      mathText(ctx, '$+1$', mapX(0) + 8, mapY(1) + 4, { size: 10, color: C.muted, align: 'left' });
      mathText(ctx, '$x_{\\text{fut}}$', pL + pw - 6, mapY(0) - 8, { size: 12, color: C.fut, align: 'right' });
      mathText(ctx, '$x_{\\text{put}}$', mapX(0) + 8, pT + 14, { size: 12, color: C.put, align: 'left' });

      var ps = lerp(0.03, 0.24, pC3);

      // Feasible polygon: unit square in Beat 1, pentagon once C3 cuts in Beat 2+
      ctx.save();
      ctx.globalAlpha = pC12;
      ctx.fillStyle = 'rgba(247,183,49,0.12)';
      ctx.strokeStyle = C.spot;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (pC3 < 0.35) {
        ctx.moveTo(mapX(-1), mapY(0));
        ctx.lineTo(mapX(0), mapY(0));
        ctx.lineTo(mapX(0), mapY(1));
        ctx.lineTo(mapX(-1), mapY(1));
      } else {
        var yAtNeg1 = Math.min(1.0, (0.30 - 0.12) / ps);
        var xAt1 = Math.max(-1.0, -(0.30 - ps) / 0.12);
        ctx.moveTo(mapX(-1), mapY(0));
        ctx.lineTo(mapX(0), mapY(0));
        ctx.lineTo(mapX(0), mapY(1));
        if (yAtNeg1 < 1.0) {
          ctx.lineTo(mapX(xAt1), mapY(1));
          ctx.lineTo(mapX(-1), mapY(yAtNeg1));
        } else {
          ctx.lineTo(mapX(-1), mapY(1));
        }
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Beat 1 labels: C1 & C2
      if (pC12 > 0.01) {
        ctx.save();
        ctx.globalAlpha = pC12 * lerp(1, 0.55, pC3);
        mathText(ctx, '$C_1:\\,-1 \\le x_{\\text{fut}} \\le 0$', mapX(-0.82), mapY(0) + 28, { size: 10, color: C.fut, align: 'center', weight: 'bold' });
        mathText(ctx, '$C_2:\\,0 \\le x_{\\text{put}} \\le 1$', mapX(0) + 12, mapY(0.55), { size: 10, color: C.put, align: 'left', weight: 'bold' });
        ctx.restore();
      }

      // Beat 2: C3 margin cut line & pentagon vertices
      if (pC3 > 0.01) {
        ctx.save();
        ctx.globalAlpha = pC3;
        ctx.strokeStyle = C.up;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 4]);
        var xA = -1.30, yA = (0.30 - 0.12 * Math.abs(xA)) / ps;
        var xB = 0.0, yB = 0.30 / ps;
        ctx.beginPath(); ctx.moveTo(mapX(xA), mapY(yA)); ctx.lineTo(mapX(xB), mapY(yB)); ctx.stroke();
        ctx.setLineDash([]);

        mathText(ctx, '$C_3:\\,0.12|x_{\\text{fut}}| + 0.24 x_{\\text{put}} \\le 0.30$', pL + 8, pT + 18, { size: 10, color: C.up, align: 'left', weight: 'bold' });
        mathText(ctx, '危机权利金 $P/S = ' + ps.toFixed(2) + '$', pL + 8, pT + 35, { size: 10, color: C.text, align: 'left' });

        if (pC3 > 0.6) {
          ctx.fillStyle = C.spot;
          ctx.beginPath(); ctx.arc(mapX(-1), mapY(0.75), 4.5, 0, Math.PI * 2); ctx.fill();
          mathText(ctx, '$(-1,\\,0.75)$', mapX(-1) - 8, mapY(0.75) + 4, { size: 10, color: C.spot, align: 'right', weight: 'bold' });

          ctx.beginPath(); ctx.arc(mapX(-0.5), mapY(1), 4.5, 0, Math.PI * 2); ctx.fill();
          mathText(ctx, '$(-0.50,\\,1)$', mapX(-0.5), mapY(1) - 10, { size: 10, color: C.spot, align: 'center', weight: 'bold' });
        }
        ctx.restore();
      }

      // Beat 3: C8 L1 turnover diamond + C11 friction disk with gradient vector g inside
      if (pL1Disk > 0.01) {
        var cx = mapX(-0.20), cy = mapY(0);
        ctx.save();
        ctx.globalAlpha = pL1Disk * 0.78;
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = C.thresh;
        ctx.lineWidth = 1.2;
        [0.12, 0.24, 0.36].forEach(function (rL1) {
          ctx.beginPath();
          ctx.moveTo(mapX(-0.20 + rL1), cy);
          ctx.lineTo(cx, mapY(rL1));
          ctx.lineTo(mapX(-0.20 - rL1), cy);
          ctx.lineTo(cx, mapY(-rL1));
          ctx.closePath();
          ctx.stroke();
        });
        ctx.setLineDash([]);
        ctx.fillStyle = C.fut;
        ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
        mathText(ctx, '$C_8:\\,L_1\\text{ 换手菱形}$', cx - 10, mapY(0.36) - 10, { size: 10, color: C.text, align: 'center', weight: 'bold' });

        // C11 friction disk at origin (0,0)
        var ox = mapX(0), oy = mapY(0);
        var rad = mapX(0.14) - ox;
        ctx.globalAlpha = pL1Disk;
        ctx.fillStyle = 'rgba(247,183,49,0.16)';
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(ox, oy, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Small gradient vector g landing INSIDE the friction disk
        var gx = mapX(-0.07), gy = mapY(0.06);
        ctx.strokeStyle = C.up;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(gx, gy); ctx.stroke();
        ctx.fillStyle = C.up;
        ctx.beginPath(); ctx.arc(gx, gy, 3.5, 0, Math.PI * 2); ctx.fill();

        mathText(ctx, '$C_{11}:\\,\\|g\\|_2 \\le \\rho$', pL + pw - 4, mapY(0.29), { size: 10, color: C.spot, align: 'right', weight: 'bold' });
        ctx.fillStyle = C.spot;
        ctx.font = 'bold 10px ' + SANS;
        ctx.textAlign = 'right';
        ctx.fillText('静摩擦圆盘', pL + pw - 4, mapY(0.20));
        mathText(ctx, '微弱 $g$ 落入 $\\to$ 锁零', pL + pw - 4, mapY(0.10), { size: 10, color: C.up, align: 'right', weight: 'bold' });
        ctx.restore();
      }
      cam.reset(ctx);
    });
  }

  // =========================================================================
  // Scene 35 (#w-socp-616-blueprint): 616 变量蓝图
  // =========================================================================
  function initSocp616Blueprint(el) {
    createCinemaScene(el, '616 变量 × 608 约束凸优化蓝图', 10.0, 390, function (ctx, W, H, t, dur, st, setSub) {
      var p = t / dur;
      var pBeat1 = easeOutCubic(seg(p, 0.00, 0.14));
      var pBeat2 = easeOutCubic(seg(p, 0.32, 0.48));
      var pBeat3 = easeOutCubic(seg(p, 0.68, 0.84));

      var wW = 720, wH = 390;
      var cam = useCam(ctx, W, H, wW, wH, [
        { p: 0.00, cx: 360, cy: 195, zoom: 1.00 },
        { p: 1.00, cx: 360, cy: 195, zoom: 1.00 }
      ], p);
      cam.apply(ctx);

      var pL = 96, pR = 128, pT = 56, pB = 46;
      var mw = wW - pL - pR, mh = wH - pT - pB;

      if (p < 0.32) {
        setSub('两期优化器总蓝图：616 个变量（$12$ 持仓换手 + $4$ 耦合阈值 $(\\eta, t)$ + $600$ 情景松弛）× 608 条稀疏约束。');
      } else if (p < 0.68) {
        setSub('矩阵稀疏块逐层点亮：$4$ 等式与 $2$ 保证金 + 两条 $300$ 维 $\\text{CVaR}$ 对角带 + $2$ 个二阶锥，耦合列 $(\\eta,t)$ 串联全局。');
      } else {
        setSub('内点法求解器沿稀疏结构毫秒级收敛，输出今日原始目标仓位 $x^{\\text{raw}}$ 交由滞回带过滤。');
      }

      var c1 = mw * 0.22, c2 = mw * 0.14, c3 = mw * 0.64;
      var colSpecs = [
        { x: pL, w: c1, col: C.fut, label: '$12\\,(x,u)$' },
        { x: pL + c1, w: c2, col: C.spot, label: '$4\\,(\\eta,t)$' },
        { x: pL + c1 + c2, w: c3, col: C.down, label: '$600\\,(z_1,z_{10})$' }
      ];

      ctx.save();
      ctx.globalAlpha = pBeat1;
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.strokeRect(pL, pT, mw, mh);

      mathText(ctx, '$616$ 变量 $\\times$ $608$ 约束（稀疏 $\\text{SOCP}$ 矩阵）', pL + mw / 2, pT - 32, { size: 12, color: C.text, align: 'center', weight: 'bold' });

      for (var i = 0; i < colSpecs.length; i++) {
        var cs = colSpecs[i];
        mathText(ctx, cs.label, cs.x + cs.w / 2, pT - 10, { size: 11, color: cs.col, align: 'center', weight: 'bold' });
        ctx.strokeStyle = 'rgba(148,163,184,0.18)';
        ctx.beginPath(); ctx.moveTo(cs.x + cs.w, pT); ctx.lineTo(cs.x + cs.w, pT + mh); ctx.stroke();
      }
      ctx.restore();

      var hEq = mh * 0.13, hMarg = mh * 0.09, hZ = mh * 0.32, hCone = mh * 0.14;
      var zY1 = pT + hEq + hMarg;
      var zY2 = zY1 + hZ;

      // Row labels always visible from Beat 1
      ctx.save();
      ctx.globalAlpha = pBeat1;
      mathText(ctx, '$4$ 等式', pL - 8, pT + hEq * 0.65, { size: 10, color: C.muted, align: 'right' });
      mathText(ctx, '$2$ 保证金', pL - 8, pT + hEq + hMarg * 0.7, { size: 10, color: C.muted, align: 'right' });
      mathText(ctx, '$300\\,z_1$', pL - 8, zY1 + hZ * 0.55, { size: 10, color: C.muted, align: 'right' });
      mathText(ctx, '$300\\,z_{10}$', pL - 8, zY2 + hZ * 0.55, { size: 10, color: C.muted, align: 'right' });
      mathText(ctx, '$2$ 二阶锥', pL - 8, zY2 + hZ + hCone * 0.65, { size: 10, color: C.muted, align: 'right' });
      ctx.restore();

      // Beat 2: Sparsity blocks + active (eta, t) coupling column
      var blockAlpha = pBeat2 > 0 ? pBeat2 : 0.22 * pBeat1;
      ctx.save();
      ctx.globalAlpha = blockAlpha;
      // 4 eq + 2 margin in (x,u)
      ctx.fillStyle = 'rgba(56,189,248,0.52)';
      ctx.fillRect(pL + 4, pT + 4, c1 - 8, hEq - 6);
      ctx.fillStyle = 'rgba(239,83,80,0.52)';
      ctx.fillRect(pL + 4, pT + hEq + 2, c1 - 8, hMarg - 4);

      // CVaR 300 z_1 & 300 z_10: (x,u) dense link + (eta,t) coupling column + z diagonal
      ctx.fillStyle = 'rgba(56,189,248,0.28)';
      ctx.fillRect(pL + 4, zY1 + 3, c1 - 8, hZ - 6);
      ctx.fillRect(pL + 4, zY2 + 3, c1 - 8, hZ - 6);

      // Middle (eta, t) coupling column populated cleanly!
      ctx.fillStyle = 'rgba(247,183,49,0.52)';
      ctx.fillRect(pL + c1 + 4, zY1 + 3, c2 * 0.42, hZ - 6);
      ctx.fillRect(pL + c1 + c2 * 0.52, zY2 + 3, c2 * 0.42, hZ - 6);
      ctx.fillRect(pL + c1 + 4, zY2 + hZ + 4, c2 - 8, hCone - 8);

      // Diagonal CVaR slack bands
      ctx.strokeStyle = C.down;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pL + c1 + c2 + 6, zY1 + 4);
      ctx.lineTo(pL + c1 + c2 + c3 * 0.48, zY1 + hZ - 4);
      ctx.moveTo(pL + c1 + c2 + c3 * 0.50, zY2 + 4);
      ctx.lineTo(pL + c1 + c2 + c3 - 6, zY2 + hZ - 4);
      ctx.stroke();

      // 2 SOCP cone rows
      ctx.fillStyle = 'rgba(192,132,252,0.52)';
      ctx.fillRect(pL + 4, zY2 + hZ + 4, c1 - 8, hCone - 8);
      ctx.restore();

      // Beat 3: Interior-point solver box -> x^{raw}
      if (pBeat3 > 0.01) {
        var sx = pL + mw + 16;
        var sy = pT + mh * 0.28;
        var sw = 98;
        var sh = 104;
        ctx.save();
        ctx.globalAlpha = pBeat3;

        // Arrow from matrix to solver
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pL + mw + 2, sy + sh * 0.5);
        ctx.lineTo(sx - 2, sy + sh * 0.5);
        ctx.stroke();

        ctx.fillStyle = 'rgba(247,183,49,0.10)';
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 8); ctx.fill(); ctx.stroke();

        ctx.fillStyle = C.spot;
        ctx.font = 'bold 11px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText('内点法求解器', sx + sw / 2, sy + 24);
        ctx.fillStyle = C.muted;
        ctx.font = '10px ' + SANS;
        ctx.fillText('全局唯一最优解', sx + sw / 2, sy + 42);

        ctx.fillStyle = C.spot;
        ctx.font = 'bold 12px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText('↓', sx + sw / 2, sy + 60);
        mathText(ctx, '$x^{\\text{raw}}$', sx + sw / 2, sy + 82, { size: 14, color: C.text, align: 'center', weight: 'bold' });
        ctx.restore();
      }
      cam.reset(ctx);
    });
  }

  // =========================================================================
  // Scene 40 (#w-sharpe-cvar-gauge): 夏普仪表与尾部
  // =========================================================================
  function initSharpeCvarGauge(el) {
    createCinemaScene(el, '夏普比率与尾部 CVaR 仪表盘', 10.0, 400, function (ctx, W, H, t, dur, st, setSub) {
      var p = t / dur;
      var pBeat1 = easeOutCubic(seg(p, 0.00, 0.14));
      var pBeat2 = easeInOutCubic(seg(p, 0.32, 0.48));
      var pBeat3 = easeOutCubic(seg(p, 0.68, 0.84));

      var wW = 720, wH = 400;
      var cam = useCam(ctx, W, H, wW, wH, [
        { p: 0.00, cx: 360, cy: 200, zoom: 1.00 },
        { p: 1.00, cx: 360, cy: 200, zoom: 1.00 }
      ], p);
      cam.apply(ctx);

      var leftW = wW * 0.46;
      var cx = leftW * 0.52, cy = wH * 0.54, R = Math.min(leftW * 0.36, wH * 0.38);

      if (p < 0.32) {
        setSub('基线无对冲夏普比率 $\\text{SR} = 0.412$（样本外 $0.793$），收益分布左尾暴露明显。');
      } else if (p < 0.68) {
        setSub('加入动态对冲后全样本夏普跃升至 $\\text{SR} = 0.614$；右侧分布切出最差 $5\\%$ 左尾（$\\text{VaR}_{95} = -1.47\\%$，$\\text{CVaR}_{95} = -2.26\\%$）。');
      } else {
        setSub('样本外真实检验：完整模型样本外夏普达到 $\\text{OOS SR} = 0.887$，显著优于裸持现货 $0.793$。');
      }

      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, Math.PI * 2); ctx.stroke();

      // Beat 1 locks at exact 0.412; Beat 2 animates to 0.614
      var sharpeNow = lerp(0.4124, 0.6137, pBeat2);
      var ticks = [
        { v: 0.4124, col: C.spot },
        { v: 0.4609, col: C.muted },
        { v: 0.6137, col: C.model }
      ];
      for (var i = 0; i < ticks.length; i++) {
        var ang = Math.PI + ticks[i].v * Math.PI;
        ctx.strokeStyle = ticks[i].col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * (R - 10), cy + Math.sin(ang) * (R - 10));
        ctx.lineTo(cx + Math.cos(ang) * (R + 10), cy + Math.sin(ang) * (R + 10));
        ctx.stroke();
      }

      [0.0, 0.5, 1.0].forEach(function (sv) {
        var sang = Math.PI + sv * Math.PI;
        mathText(ctx, '$' + sv.toFixed(1) + '$', cx + Math.cos(sang) * (R + 18), cy + Math.sin(sang) * (R + 18) + 4, { size: 10, color: C.muted, align: 'center' });
      });

      var nAng = Math.PI + sharpeNow * Math.PI;
      ctx.save();
      ctx.globalAlpha = pBeat1;
      ctx.strokeStyle = pBeat2 > 0.5 ? C.model : C.spot;
      ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(247,183,49,0.5)';
      ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(nAng) * (R - 14), cy + Math.sin(nAng) * (R - 14)); ctx.stroke();
      ctx.restore();

      var oosVal = lerp(0.7927, 0.8867, pBeat2);
      mathText(ctx, '$\\text{SR} = ' + sharpeNow.toFixed(3) + '$', cx, cy + 30, { size: 18, color: C.model, align: 'center', weight: 'bold' });
      mathText(ctx, '样本外 $\\text{SR} = ' + oosVal.toFixed(3) + '$', cx, cy + 52, { size: 11, color: C.spot, align: 'center' });

      // Beat 3: Distinct OOS summary badge
      if (pBeat3 > 0.01) {
        ctx.save();
        ctx.globalAlpha = pBeat3;
        var bx = 22, by = cy + 68, bw = leftW - 36, bh = 38;
        ctx.fillStyle = 'rgba(247,183,49,0.12)';
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 8); ctx.fill(); ctx.stroke();
        mathText(ctx, '样本外 $\\text{OOS SR} = 0.887\\;(\\text{vs 裸持 }0.793)$', bx + bw / 2, by + 23, { size: 11, color: C.spot, align: 'center', weight: 'bold' });
        ctx.restore();
      }

      // Right: Distribution with SHADED 5% left tail
      var rx0 = leftW + 18, rw = wW - rx0 - 28, ry0 = 42, rh = wH - 112;
      drawGrid(ctx, rx0, ry0, rw, rh, 4, 3);
      var pBell = pBeat2 > 0 ? pBeat2 : 0.25 * pBeat1;
      ctx.save();
      ctx.globalAlpha = pBell;

      // Shaded 5% left tail (z <= -1.47)
      var xVar = rx0 + ((-1.47 + 3.5) / 7.0) * rw;
      var xCvar = rx0 + ((-2.26 + 3.5) / 7.0) * rw;
      ctx.fillStyle = 'rgba(239,83,80,0.32)';
      ctx.beginPath();
      ctx.moveTo(rx0, ry0 + rh);
      for (var kt = 0; kt <= 40; kt++) {
        var zt = lerp(-3.5, -1.47, kt / 40);
        var xt = rx0 + ((zt + 3.5) / 7.0) * rw;
        var yt = ry0 + rh - Math.exp(-0.5 * zt * zt) * (rh * 0.82);
        ctx.lineTo(xt, yt);
      }
      ctx.lineTo(xVar, ry0 + rh);
      ctx.closePath();
      ctx.fill();

      // Bell silhouette
      ctx.strokeStyle = C.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var k = 0; k <= 80; k++) {
        var z = lerp(-3.5, 3.5, k / 80);
        var x = rx0 + (k / 80) * rw;
        var y = ry0 + rh - Math.exp(-0.5 * z * z) * (rh * 0.82);
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (pBeat2 > 0.2) {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = C.thresh;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(xVar, ry0 + 14); ctx.lineTo(xVar, ry0 + rh); ctx.stroke();
        ctx.strokeStyle = C.up;
        ctx.beginPath(); ctx.moveTo(xCvar, ry0 + 36); ctx.lineTo(xCvar, ry0 + rh - 22); ctx.stroke();
        ctx.setLineDash([]);

        mathText(ctx, '$\\text{VaR}_{95}=-1.47\\%$', xVar + 6, ry0 + 24, { size: 11, color: C.thresh, align: 'left', weight: 'bold' });
        mathText(ctx, '$\\text{CVaR}_{95}=-2.26\\%$', xVar - 6, ry0 + 24, { size: 11, color: C.up, align: 'right', weight: 'bold' });
        ctx.fillStyle = C.up;
        ctx.font = 'bold 10px ' + SANS;
        ctx.textAlign = 'left';
        ctx.fillText('最差 5% 左尾', rx0 + 6, ry0 + rh - 8);
      }

      [[-3.0, '$-3\\%$'], [0.0, '$0\\%$'], [3.0, '$+3\\%$']].forEach(function (tk) {
        mathText(ctx, tk[1], rx0 + ((tk[0] + 3.5) / 7.0) * rw, ry0 + rh + 16, { size: 10, color: C.muted, align: 'center' });
      });
      ctx.restore();
      cam.reset(ctx);
    });
  }

  // =========================================================================
  // Scene 44 (#w-ablation-vss-regimes): 消融阶梯与四周期
  // =========================================================================
  function initAblationVssRegimes(el) {
    createCinemaScene(el, '消融阶梯与四周期检验', 10.0, 410, function (ctx, W, H, t, dur, st, setSub) {
      var p = t / dur;
      var pLadder = easeOutCubic(seg(p, 0.00, 0.16));
      var pSlide = easeInOutCubic(seg(p, 0.30, 0.42));
      var pBars = easeOutCubic(seg(p, 0.36, 0.52));
      var pVss = easeOutCubic(seg(p, 0.68, 0.84));

      var wW = 740, wH = 410;
      var cam = useCam(ctx, W, H, wW, wH, [
        { p: 0.00, cx: 370, cy: 205, zoom: 1.00 },
        { p: 1.00, cx: 370, cy: 205, zoom: 1.00 }
      ], p);
      cam.apply(ctx);

      if (p < 0.32) {
        setSub('消融阶梯：无对冲 ($0.412$) $\\to$ 单步 DRO（单期分布鲁棒，$0.461$）$\\to$ 两期+滞回（前瞻+死区，$0.614$，样本外 $0.887$）。');
      } else if (p < 0.68) {
        setSub('四大市场周期对比：2020 疫情期间模型收益 $+14.29\\%$（现货仅 $+0.42\\%$），最大回撤减半至 $-9.28\\%$。');
      } else {
        setSub('2020 年随机规划价值 $\\text{VSS} = +0.63\\%$，证明前瞻两期结构在危机中真实兑现。');
      }

      var ladX0 = lerp(wW * 0.22, 46, pSlide);
      var ladW = lerp(wW * 0.56, wW * 0.25, pSlide);
      var ladY0 = wH - 72;
      var ladH = wH - 150;

      // Left chart Y-axis & ticks
      ctx.save();
      ctx.globalAlpha = pLadder;
      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ladX0 - 6, ladY0 - ladH); ctx.lineTo(ladX0 - 6, ladY0); ctx.lineTo(ladX0 + ladW, ladY0); ctx.stroke();
      [0.0, 0.3, 0.6, 0.9].forEach(function (sv) {
        var yy = ladY0 - (sv / 0.95) * ladH;
        mathText(ctx, '$' + sv.toFixed(1) + '$', ladX0 - 10, yy + 3, { size: 9, color: C.muted, align: 'right' });
      });
      ctx.fillStyle = C.muted;
      ctx.font = 'bold 10px ' + SANS;
      ctx.textAlign = 'left';
      ctx.fillText('全样本夏普比率 SR', ladX0, ladY0 - ladH - 12);
      ctx.restore();

      var steps = [
        { lbl: '无对冲', sub: '裸持现货', v: 0.4124, col: C.spot },
        { lbl: '单步 DRO', sub: '单期鲁棒', v: 0.4609, col: C.fut },
        { lbl: '两期+滞回', sub: '前瞻+死区', v: 0.6137, col: C.model }
      ];
      var bw = ladW / 3 - 8;
      for (var i = 0; i < 3; i++) {
        var bh = (steps[i].v / 0.95) * ladH * pLadder;
        var bx = ladX0 + i * (ladW / 3);
        ctx.fillStyle = steps[i].col;
        ctx.fillRect(bx, ladY0 - bh, bw, bh);
        mathText(ctx, '$' + steps[i].v.toFixed(3) + '$', bx + bw / 2, ladY0 - bh - 6, { size: 10, color: C.text, align: 'center', weight: 'bold' });
        ctx.fillStyle = C.text;
        ctx.font = '10px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText(steps[i].lbl, bx + bw / 2, ladY0 + 14);
        ctx.fillStyle = C.muted;
        ctx.font = '9px ' + SANS;
        ctx.fillText(steps[i].sub, bx + bw / 2, ladY0 + 27);
      }

      if (pLadder > 0.4) {
        var ox = ladX0 + 2 * (ladW / 3) + bw / 2;
        var baseBh = (0.6137 / 0.95) * ladH;
        var oosBh = (0.8867 / 0.95) * ladH;
        ctx.save();
        ctx.globalAlpha = pLadder;
        ctx.fillStyle = 'rgba(247,183,49,0.28)';
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.5;
        ctx.fillRect(ox - bw / 2, ladY0 - oosBh, bw, oosBh - baseBh);
        ctx.strokeRect(ox - bw / 2, ladY0 - oosBh, bw, oosBh - baseBh);
        mathText(ctx, '样本外 $0.887$', ox, ladY0 - oosBh - 8, { size: 10, color: C.spot, align: 'center', weight: 'bold' });
        ctx.restore();
      }

      // Right: 4-regime chart with Y-axis ticks & exact bar values
      if (pBars > 0.01) {
        var rx0 = wW * 0.39, rw = wW - rx0 - 20;
        var rZero = wH * 0.48;
        var regimes = [
          { name: '2018 熊市', sRet: -15.24, sDd: -23.63, mRet: -11.41, mDd: -20.31 },
          { name: '2020 疫情', sRet: 0.42, sDd: -17.05, mRet: 14.29, mDd: -9.28 },
          { name: '22-23 红利', sRet: 10.04, sDd: -11.10, mRet: 11.26, mDd: -11.10 },
          { name: '24-26 样本外', sRet: 28.07, sDd: -13.61, mRet: 31.32, mDd: -13.61 }
        ];
        var scaleR = (wH * 0.30) / 34;

        ctx.save();
        ctx.globalAlpha = pBars;
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.beginPath();
        ctx.moveTo(rx0, rZero - 32 * scaleR); ctx.lineTo(rx0, rZero + 26 * scaleR);
        ctx.moveTo(rx0, rZero); ctx.lineTo(rx0 + rw, rZero);
        ctx.stroke();

        [-30, -15, 0, 15, 30].forEach(function (rv) {
          var ry = rZero - rv * scaleR;
          mathText(ctx, (rv > 0 ? '$+' : '$') + rv + '\\%$', rx0 - 4, ry + 3, { size: 9, color: C.muted, align: 'right' });
        });

        ctx.fillStyle = C.spot; ctx.fillRect(rx0 + 6, 14, 10, 10);
        ctx.fillStyle = C.text; ctx.font = '10px ' + SANS; ctx.textAlign = 'left'; ctx.fillText('现货', rx0 + 20, 23);
        ctx.fillStyle = C.model; ctx.fillRect(rx0 + 52, 14, 10, 10);
        ctx.fillStyle = C.text; ctx.fillText('模型', rx0 + 66, 23);
        ctx.fillStyle = C.muted; ctx.textAlign = 'right';
        ctx.fillText('累计收益(上) / 最大回撤(下)', rx0 + rw, 23);
        ctx.restore();

        var gw = rw / 4;
        for (var r = 0; r < 4; r++) {
          var rg = regimes[r];
          var gx = rx0 + r * gw + gw * 0.16;
          var pwBar = gw * 0.28;
          var dim = (pVss > 0.2 && r !== 1) ? lerp(1, 0.42, pVss) : 1.0;
          ctx.save();
          ctx.globalAlpha = pBars * dim;

          var srH = Math.abs(rg.sRet) * scaleR * pBars;
          ctx.fillStyle = rg.sRet >= 0 ? C.spot : C.down;
          ctx.fillRect(gx, rg.sRet >= 0 ? rZero - srH : rZero, pwBar, srH);
          var sdH = Math.abs(rg.sDd) * scaleR * pBars;
          ctx.fillStyle = 'rgba(38,166,154,0.45)';
          ctx.fillRect(gx, rZero, pwBar, sdH);

          var mx = gx + pwBar + 4;
          var mrH = Math.abs(rg.mRet) * scaleR * pBars;
          ctx.fillStyle = rg.mRet >= 0 ? C.model : C.down;
          ctx.fillRect(mx, rg.mRet >= 0 ? rZero - mrH : rZero, pwBar, mrH);
          var mdH = Math.abs(rg.mDd) * scaleR * pBars;
          ctx.fillStyle = 'rgba(38,166,154,0.85)';
          ctx.fillRect(mx, rZero, pwBar, mdH);

          // Exact numeric labels on bars
          var retTxt = (rg.mRet >= 0 ? '$+' : '$') + rg.mRet.toFixed(2) + '\\%$';
          mathText(ctx, retTxt, mx + pwBar / 2, (rg.mRet >= 0 ? rZero - mrH - 6 : rZero - 6), { size: 9, color: C.model, align: 'center', weight: 'bold' });
          mathText(ctx, '$' + rg.mDd.toFixed(2) + '\\%$', mx + pwBar / 2, rZero + mdH + 11, { size: 9, color: C.down, align: 'center' });

          ctx.fillStyle = C.text;
          ctx.font = '10px ' + SANS;
          ctx.textAlign = 'center';
          ctx.fillText(rg.name, gx + pwBar + 2, wH - 56);

          if (r === 1 && pVss > 0.01) {
            ctx.globalAlpha = pVss;
            mathText(ctx, '$\\text{VSS}=+0.63\\%$', gx + pwBar + 2, rZero - mrH - 20, { size: 10, color: C.spot, align: 'center', weight: 'bold' });
          }
          ctx.restore();
        }
      }
      cam.reset(ctx);
    });
  }

  global.initWidgetsExtraOrGeo = function (data) {
    var d = data || global.ATLAS_DATA || {};
    initContCompound(document.getElementById('w-cont-compound'));
    initPutConvexityLab(document.getElementById('w-put-convexity-lab'));
    initT5RolloverReset(document.getElementById('w-t5-rollover-reset'));
    initEnginesCovariates(document.getElementById('w-engines-covariates'));
    initQ9VsS300(document.getElementById('w-q9-vs-s300'), d.cvar_300_real);
    initConstraintSculptor(document.getElementById('w-constraint-sculptor'));
    initSocp616Blueprint(document.getElementById('w-socp-616-blueprint'));
    initSharpeCvarGauge(document.getElementById('w-sharpe-cvar-gauge'));
    initAblationVssRegimes(document.getElementById('w-ablation-vss-regimes'));
  };
})(typeof window !== 'undefined' ? window : this);
