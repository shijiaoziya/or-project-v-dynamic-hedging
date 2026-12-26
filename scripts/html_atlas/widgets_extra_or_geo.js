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
      state.t += dt;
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
    resize();
    return { state: state, render: render, pause: pause, play: play, canvas: canvas, box: box };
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
    createCinemaScene(el, '连续复利的极限', 8.5, 380, function (ctx, W, H, t, dur, st, setSub) {
      var pL = 62, pR = 165, pT = 32, pB = 56;
      var pw = W - pL - pR, ph = H - pT - pB;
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

      ctx.fillStyle = C.muted;
      ctx.font = '11px ' + MONO;
      ctx.textAlign = 'right';
      [1.00, 1.01, 1.02, 1.03, 1.04].forEach(function (v) {
        ctx.fillText(v.toFixed(2), pL - 8, mapY(v) + 4);
      });
      mathText(ctx, '1 年本息和', pL + 6, pT - 12, { size: 11, color: C.muted, align: 'left' });
      mathText(ctx, '计息频率 $n=1,4,12,252\\to\\infty$', pL + pw / 2, pT + ph + 20, { size: 11, color: C.muted, align: 'center' });

      if (t < 2.0) setSub('按年计息 $n=1$：年利率 $4\\%$，年末本息和为 $1.040000$。');
      else if (t < 4.0) setSub('计息越频繁（月 $n=12 \\to$ 日 $n=252$），阶梯越细腻：$1.040742 \\to 1.040807$。');
      else if (t < 6.0) setSub('当 $n \\to \\infty$，台阶融合成光滑指数曲线 $e^{r_f \\tau}$，极限为 $e^{0.04}=1.040811$。');
      else setSub('连续复利满足指数可加性：$e^{r\\tau_1} \\cdot e^{r\\tau_2} = e^{r(\\tau_1+\\tau_2)}$。');

      var p1 = easeOutCubic(seg(t, 0.0, 1.8));
      var p3 = easeOutCubic(seg(t, 4.0, 5.8));
      var p4 = easeInOutCubic(seg(t, 6.0, 7.8));

      var nSteps = 1;
      if (t >= 2.0 && t < 3.0) nSteps = Math.round(lerp(1, 12, easeInOutCubic(seg(t, 2.0, 2.9))));
      else if (t >= 3.0) nSteps = Math.round(lerp(12, 252, easeInOutCubic(seg(t, 3.0, 3.8))));

      var stepAlpha = t < 4.0 ? 1 : lerp(1, 0.25, p3);
      ctx.save();
      ctx.globalAlpha = stepAlpha;
      ctx.strokeStyle = C.thresh;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      var maxTau = p1;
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

      // Continuous curve e^{r_f * tau}
      if (p3 > 0) {
        ctx.save();
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        var segs = 120, lim = Math.floor(segs * p3);
        for (var i = 0; i <= lim; i++) {
          var tau = i / segs;
          var x = mapX(tau), y = mapY(Math.exp(r * tau));
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (p4 > 0) {
        var xJoin = mapX(0.45), yJoin = mapY(Math.exp(r * 0.45));
        ctx.save();
        ctx.globalAlpha = p4;
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(xJoin, yJoin, 5, 0, Math.PI * 2); ctx.stroke();
        mathText(ctx, '$e^{r\\tau_1}\\cdot e^{r\\tau_2} = e^{r(\\tau_1+\\tau_2)}$', pL + 16, pT + 26, { size: 12, color: C.spot, align: 'left' });
        ctx.restore();
      }

      if (t >= 4.8) {
        var mAlpha = easeOutCubic(seg(t, 4.8, 5.5)) * (t > 6.5 ? 0.65 : 1);
        ctx.save();
        ctx.globalAlpha = mAlpha;
        var gx = mapX(1.0), gy = mapY(1.040811);
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(gx, gy, 13, 0, Math.PI * 2); ctx.stroke();
        mathText(ctx, '仅差 $0.000004$', gx - 18, gy - 14, { size: 11, color: C.spot, align: 'right' });
        ctx.restore();
      }

      // Right live comparison readout
      var rows = [
        { label: '年复利 $n=1$', val: '1.040000', show: t >= 0.8, col: C.muted },
        { label: '月复利 $n=12$', val: '1.040742', show: t >= 2.5, col: C.muted },
        { label: '日复利 $n=252$', val: '1.040807', show: t >= 3.4, col: C.text },
        { label: '连续 $e^{0.04}$', val: '1.040811', show: t >= 4.8, col: C.fut }
      ];
      for (var j = 0; j < rows.length; j++) {
        if (!rows[j].show) continue;
        var ry = pT + 26 + j * 36;
        mathText(ctx, rows[j].label, W - 150, ry, { size: 11, color: rows[j].col, align: 'left' });
        ctx.fillStyle = rows[j].col;
        ctx.font = 'bold 12px ' + MONO;
        ctx.textAlign = 'right';
        ctx.fillText(rows[j].val, W - 16, ry);
      }
    });
  }

  // =========================================================================
  // Scene 10 (#w-put-convexity-lab): 平值期权的凸性峰
  // =========================================================================
  function initPutConvexityLab(el) {
    createCinemaScene(el, '平值期权的凸性峰', 8.0, 380, function (ctx, W, H, t, dur, st, setSub) {
      var pL = 52, pR = 32, pT = 26, pB = 46;
      var pw = W - pL - pR;
      var topH = (H - pT - pB) * 0.52;
      var botY = pT + topH + 22;
      var botH = (H - pT - pB) - topH - 22;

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
        { K: 2.70, tag: '虚值', prem: '0.0050', delay: 0.0, note: '保费便宜，跌5%几乎不保' },
        { K: 3.00, tag: '平值', prem: '0.0790', delay: 0.7, note: '' },
        { K: 3.30, tag: '实值', prem: '0.3011', delay: 1.4, note: '像期货且占用10%资金' }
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
    });
  }

  // =========================================================================
  // Scene 12 (#w-t5-rollover-reset): T-5 换月归零
  // =========================================================================
  function initT5RolloverReset(el) {
    createCinemaScene(el, 'T-5 换月归零', 8.0, 380, function (ctx, W, H, t, dur, st, setSub) {
      var pL = 52, pR = 32, pT = 28, pB = 46;
      var pw = W - pL - pR, ph = H - pT - pB;

      var pts = [
        [30, 0.0790], [20, 0.0650], [10, 0.0465], [6, 0.0362],
        [5, 0.0331], [4, 0.0297], [3, 0.0258], [2, 0.0211], [1, 0.0150], [0, 0]
      ];
      var pMorph = easeInOutCubic(seg(t, 2.5, 3.8));
      var pCal = easeOutCubic(seg(t, 3.6, 5.0));
      var pPaths = easeOutCubic(seg(t, 5.2, 7.3));

      if (t < 2.5) setSub('期权临近到期最后 5 天，时间价值加速坍塌形成 $T-5$ 悬崖。');
      else if (t < 5.2) setSub('为避开悬崖，策略在 $T-5$ 强制将当月合约接力换入次月平值新约。');
      else setSub('换月日持仓先归零 $x^{\\text{eff}} = 0$ 并扣减成本 $c|x|$，再在新行权价 $K=S_t$ 重建。');

      var topH = ph * 0.44;
      function mapXT(d) { return pL + ((30 - d) / 30) * pw; }
      function mapYT(v) { return pT + topH - (v / 0.09) * topH; }

      ctx.save();
      ctx.globalAlpha = 1 - pMorph * 0.78;
      drawGrid(ctx, pL, pT, pw, topH, 6, 3);
      mathText(ctx, '时间价值 $P(\\tau)$', pL + 6, pT + 14, { size: 11, color: C.muted, align: 'left' });
      mathText(ctx, '剩余天数 $\\tau$: $30\\to 0$ 日', pL + pw / 2, pT + topH - 6, { size: 10, color: C.muted, align: 'center' });
      var x5 = mapXT(5), x0 = mapXT(0);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x5, pT, x0 - x5, topH);
      mathText(ctx, '$T-5$ 悬崖', (x5 + x0) / 2, pT + 16, { size: 11, color: C.thresh, align: 'center' });

      var pCurve = easeOutCubic(seg(t, 0.0, 2.2));
      ctx.strokeStyle = C.put;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var frac = i / (pts.length - 1);
        if (frac > pCurve && i > 0) break;
        var px = mapXT(pts[i][0]), py = mapYT(pts[i][1]);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      if (pCal > 0) {
        var cy = pT + topH * 0.42;
        ctx.save();
        ctx.globalAlpha = pCal;
        ctx.fillStyle = 'rgba(192,132,252,0.22)';
        ctx.fillRect(pL, cy, (x5 - pL) * Math.min(1, pCal * 1.3), 18);
        ctx.fillStyle = C.put;
        ctx.font = '11px ' + SANS;
        ctx.textAlign = 'left';
        ctx.fillText('当月合约', pL + 8, cy + 13);

        if (pCal > 0.5) {
          var nextProg = seg(pCal, 0.5, 1.0);
          ctx.fillStyle = 'rgba(192,132,252,0.45)';
          ctx.fillRect(x5, cy + 24, (pL + pw - x5) * nextProg, 18);
          mathText(ctx, '次月新约 ($K=S_t$)', x5 + 8, cy + 36, { size: 11, color: C.text, align: 'left' });
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x5, cy - 6); ctx.lineTo(x5, cy + 48); ctx.stroke();
        }
        ctx.restore();
      }

      if (pPaths > 0) {
        var by = pT + topH + 34;
        var bh = ph - topH - 34;
        var midX = pL + pw * 0.5;
        ctx.save();
        ctx.globalAlpha = easeOutCubic(seg(t, 5.2, 5.8));

        mathText(ctx, '非换月日：期货/未到期延续 $x^{\\text{eff}} = x_{t-1}$', pL, by + 12, { size: 11, color: C.text, align: 'left' });
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 2.5;
        var lx1 = pL + 20, lx2 = pL + (midX - pL - 36) * pPaths + 20;
        ctx.beginPath(); ctx.moveTo(lx1, by + bh * 0.56); ctx.lineTo(lx2, by + bh * 0.56); ctx.stroke();
        ctx.fillStyle = C.fut;
        ctx.beginPath(); ctx.arc(lx2, by + bh * 0.56, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.muted;
        ctx.font = '10px ' + SANS;
        ctx.textAlign = 'left';
        ctx.fillText('无到期衰减，持仓平移', lx1, by + bh * 0.56 + 18);

        var rx0 = midX + 16;
        mathText(ctx, '换月日：$T-5$ 强制展期归零 $x^{\\text{eff}} = 0$', rx0, by + 12, { size: 11, color: C.text, align: 'left' });
        var rMid = rx0 + (pw * 0.5 - 32) * 0.45;
        var rEnd = rx0 + (pw * 0.5 - 32) * 0.9;
        var baseY = by + bh * 0.74;
        var hiY = by + bh * 0.38;
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(rx0, hiY);
        if (pPaths < 0.5) {
          var f1 = pPaths / 0.5;
          ctx.lineTo(lerp(rx0, rMid, f1), lerp(hiY, baseY, f1));
        } else {
          ctx.lineTo(rMid, baseY);
          var f2 = (pPaths - 0.5) / 0.5;
          ctx.lineTo(lerp(rMid, rEnd, f2), lerp(baseY, hiY, f2));
        }
        ctx.stroke();

        if (pPaths >= 0.48) {
          mathText(ctx, '$-c|x|$', rMid, baseY + 14, { size: 11, color: C.down, align: 'center' });
        }
        ctx.restore();
      }
    });
  }

  // =========================================================================
  // Scene 23 (#w-engines-covariates): 三引擎与 11 协变量 (数据缺口：无刻度示意线)
  // =========================================================================
  function initEnginesCovariates(el) {
    createCinemaScene(el, '三引擎与 11 协变量', 8.0, 380, function (ctx, W, H, t, dur, st, setSub) {
      var p1 = easeOutCubic(seg(t, 0.0, 2.5));
      var pExpand = easeInOutCubic(seg(t, 3.0, 4.5));
      var pLines = easeOutCubic(seg(t, 4.2, 6.8));

      if (t < 3.0) setSub('对比三代预测引擎：只有多变量 LoRA 同时具备协变量感知、尺度自适应与本地微调。');
      else setSub('11 维市场协变量分为 6 组仪表块，实时刻画恐慌情绪与跨资产联动。');

      var engines = [
        { name: '历史抽样', dots: [0, 0, 0], x: W * 0.20, y: 66 },
        { name: '单变量零样本', dots: [0, 1, 0], x: W * 0.50, y: 174 },
        { name: '多变量 LoRA', dots: [1, 1, 1], x: W * 0.80, y: 282 }
      ];

      for (var i = 0; i < 3; i++) {
        var eng = engines[i];
        var ex = lerp(eng.x, W * 0.20, pExpand);
        var ey = lerp(H * 0.44, eng.y, pExpand);
        var alpha = i < 2 ? lerp(1, 0.45, pExpand) : 1;
        if (p1 <= i * 0.25) continue;

        ctx.save();
        ctx.globalAlpha = alpha * clamp01((p1 - i * 0.25) / 0.35);
        ctx.strokeStyle = i === 2 ? C.spot : C.muted;
        ctx.lineWidth = i === 2 ? 2 : 1.5;
        ctx.beginPath();
        ctx.roundRect(ex - 68, ey - 28, 136, 54, 8);
        ctx.stroke();

        ctx.fillStyle = i === 2 ? C.spot : C.text;
        ctx.font = '12px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText(eng.name, ex, ey - 2);

        for (var d = 0; d < 3; d++) {
          ctx.beginPath();
          ctx.arc(ex - 20 + d * 20, ey + 14, 4, 0, Math.PI * 2);
          if (eng.dots[d]) {
            ctx.fillStyle = i === 2 ? C.spot : C.fut;
            ctx.fill();
          } else {
            ctx.strokeStyle = C.muted;
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      if (pExpand > 0.1) {
        var groups = ['波动率水平', '偏度', '期限结构', '多空情绪', '基差利率', '跨标的联动'];
        var gx0 = W * 0.42, gy0 = 28, gw = (W - gx0 - 32) / 2 - 8, gh = (H - 76) / 3 - 10;

        for (var g = 0; g < 6; g++) {
          var col = g % 2, row = Math.floor(g / 2);
          var bx = gx0 + col * (gw + 12), by = gy0 + row * (gh + 12);
          ctx.save();
          ctx.globalAlpha = pExpand;
          ctx.fillStyle = 'rgba(255,255,255,0.03)';
          ctx.strokeStyle = 'rgba(148,163,184,0.18)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.roundRect(bx, by, gw, gh, 8); ctx.fill(); ctx.stroke();

          ctx.fillStyle = C.text;
          ctx.font = '11px ' + SANS;
          ctx.textAlign = 'left';
          ctx.fillText(groups[g], bx + 10, by + 18);

          if (pLines > 0) {
            ctx.strokeStyle = g === 0 ? C.put : C.ref;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            var pts = 24, lim = Math.floor(pts * pLines);
            for (var k = 0; k <= lim; k++) {
              var kx = bx + 10 + (gw - 20) * (k / pts);
              var ky = by + gh * 0.65 + Math.sin(k * (0.4 + g * 0.18) + g * 1.9) * (gh * 0.15) + Math.cos(k * 0.25 - g) * (gh * 0.06);
              if (k === 0) ctx.moveTo(kx, ky); else ctx.lineTo(kx, ky);
            }
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    });
  }

  // =========================================================================
  // Scene 24 (#w-q9-vs-s300): 9 个分位点不够用
  // =========================================================================
  function initQ9VsS300(el, cvar300Data) {
    var losses = (cvar300Data && cvar300Data.sorted_losses_pct) ? cvar300Data.sorted_losses_pct.slice() : null;
    if (!losses || !losses.length) {
      losses = [];
      for (var i = 0; i < 300; i++) losses.push(-18 + (i / 299) * 55);
    }
    var var95 = (cvar300Data && cvar300Data.var_95_pct) || 17.30;
    var cvar95 = (cvar300Data && cvar300Data.cvar_95_pct) || 23.99;

    createCinemaScene(el, '9 个分位点不够用', 9.0, 380, function (ctx, W, H, t, dur, st, setSub) {
      var pL = 52, pR = 130, pT = 30, pB = 46;
      var pw = W - pL - pR, ph = H - pT - pB;
      drawGrid(ctx, pL, pT, pw, ph, 5, 4);

      if (t < 2.5) setSub('仅有 $9$ 个分位点时，单点概率 $11.11\\% > 5\\%$，尾部退化为一个粗糙点。');
      else if (t < 5.5) setSub('扩展至 $S=300$ 条真实路径后，最差 $5\\%$ 尾部展开为 $15$ 根独立损失柱。');
      else if (t < 7.5) setSub('白色阈值切在 $\\text{VaR}_{95} = 17.30\\%$，尾部平均损失即 $\\text{CVaR}_{95} = 23.99\\%$。');
      else setSub('同日成对抽样保留了 510880 与 510050 暴跌时的同步共振。');

      var yZero = pT + ph * 0.56;
      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pL, yZero); ctx.lineTo(pL + pw, yZero); ctx.stroke();
      mathText(ctx, '损失 (%)', pL - 6, pT + 12, { size: 10, color: C.muted, align: 'right' });
      mathText(ctx, '情景排序 $1 \\to 300$', pL + pw / 2, pT + ph + 16, { size: 10, color: C.muted, align: 'center' });

      var pShatter = easeInOutCubic(seg(t, 2.5, 4.8));
      var pLaser = easeOutCubic(seg(t, 5.2, 6.8));
      var pPair = easeOutCubic(seg(t, 7.2, 8.6));

      if (pShatter < 1) {
        ctx.save();
        ctx.globalAlpha = 1 - pShatter;
        var bw = pw / 9 - 4;
        var pSlice5 = easeOutCubic(seg(t, 1.0, 2.2));
        for (var b = 0; b < 9; b++) {
          var bx = pL + b * (pw / 9) + 2;
          var bh = 36 + b * 12;
          ctx.fillStyle = b < 4 ? 'rgba(239,83,80,0.45)' : 'rgba(38,166,154,0.55)';
          ctx.fillRect(bx, yZero - bh, bw, bh);
          if (b === 8) {
            ctx.fillStyle = C.text;
            ctx.font = '10px ' + MONO;
            ctx.textAlign = 'center';
            ctx.fillText('11.11%', bx + bw / 2, yZero - bh - 6);
          }
        }
        if (pSlice5 > 0) {
          var lx = lerp(pL + pw, pL + pw - (pw / 9) * 0.45, pSlice5);
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = C.thresh;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(lx, pT); ctx.lineTo(lx, pT + ph); ctx.stroke();
          ctx.fillStyle = C.thresh;
          ctx.font = '11px ' + MONO;
          ctx.textAlign = 'right';
          ctx.fillText('5% 尾', lx - 6, pT + 14);
        }
        ctx.restore();
      }

      if (pShatter > 0) {
        var n = losses.length;
        var barW = Math.max(1, pw / n);
        var scaleY = (ph * 0.44) / 38;
        for (var k = 0; k < n; k++) {
          var v = losses[k];
          var isTail = k >= n - 15;
          var dim = pLaser > 0.5 && !isTail ? lerp(1, 0.22, seg(pLaser, 0.5, 1.0)) : 1;
          ctx.save();
          ctx.globalAlpha = pShatter * dim;
          ctx.fillStyle = v < 0 ? C.up : C.down;
          var hBar = Math.abs(v) * scaleY * pShatter;
          var xBar = pL + (k / n) * pw;
          if (v < 0) ctx.fillRect(xBar, yZero, barW, hBar);
          else ctx.fillRect(xBar, yZero - hBar, barW, hBar);
          ctx.restore();
        }

        if (pLaser > 0) {
          var vx = pL + ((n - 15) / n) * pw;
          ctx.save();
          ctx.globalAlpha = pLaser;
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = C.thresh;
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(vx, pT); ctx.lineTo(vx, yZero + 24); ctx.stroke();
          ctx.setLineDash([]);
          mathText(ctx, '$\\text{VaR}_{95}=' + var95.toFixed(2) + '\\%$', vx - 6, pT + 14, { size: 11, color: C.thresh, align: 'right', weight: 'bold' });

          var cvarH = cvar95 * scaleY;
          ctx.fillStyle = 'rgba(38,166,154,0.85)';
          ctx.fillRect(vx + 2, yZero - cvarH, pL + pw - vx - 2, 3);
          mathText(ctx, '$\\text{CVaR}=' + cvar95.toFixed(2) + '\\%$', vx - 6, yZero - cvarH - 8, { size: 11, color: C.down, align: 'right', weight: 'bold' });
          ctx.restore();
        }
      }

      if (pPair > 0) {
        var sx = W - 116, sy = pT + 36;
        ctx.save();
        ctx.globalAlpha = pPair;
        ctx.fillStyle = C.muted;
        ctx.font = '11px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText('同日成对暴跌', sx + 48, sy);
        ctx.fillStyle = C.spot;
        ctx.fillRect(sx + 14, sy + 14, 22, 44 * pPair);
        ctx.fillStyle = C.ref;
        ctx.fillRect(sx + 56, sy + 14, 22, 56 * pPair);
        ctx.fillStyle = C.text;
        ctx.font = '10px ' + MONO;
        ctx.fillText('510880  510050', sx + 48, sy + 86);
        ctx.restore();
      }
    });
  }

  // =========================================================================
  // Scene 31 (#w-constraint-sculptor): 庖丁解牛可行域 (440px)
  // =========================================================================
  function initConstraintSculptor(el) {
    createCinemaScene(el, '庖丁解牛可行域', 9.5, 440, function (ctx, W, H, t, dur, st, setSub) {
      var pL = 56, pR = 40, pT = 28, pB = 48;
      var pw = W - pL - pR, ph = H - pT - pB;

      var xMin = -1.4, xMax = 0.4, yMin = -0.4, yMax = 1.4;
      function mapX(x) { return pL + ((x - xMin) / (xMax - xMin)) * pw; }
      function mapY(y) { return pT + ph - ((y - yMin) / (yMax - yMin)) * ph; }

      drawGrid(ctx, pL, pT, pw, ph, 6, 6);

      if (t < 1.8) setSub('第一刀 C1：期货只能做空且不超过底仓，$-1 \\le x_{\\text{fut}} \\le 0$。');
      else if (t < 3.6) setSub('第二刀 C2：看跌期权纯多头上限，$0 \\le x_{\\text{put}} \\le 1$，切出单位正方形。');
      else if (t < 6.0) setSub('第三刀 C3：危机期期权权利金升至 $P/S=0.24$，保证金红线 $30\\%$ 切出五边形。');
      else if (t < 8.0) setSub('C8/C9：以现有仓位 $x^{\\text{eff}}$ 为中心刻出 $L_1$ 换手代价菱形等高线。');
      else setSub('C11：原点处浮现半径 $\\rho = 0.05$ 的静摩擦二阶锥圆盘，微小信号自动锁零。');

      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pL, mapY(0)); ctx.lineTo(pL + pw, mapY(0));
      ctx.moveTo(mapX(0), pT); ctx.lineTo(mapX(0), pT + ph);
      ctx.stroke();

      ctx.fillStyle = C.muted;
      ctx.font = '10px ' + MONO;
      ctx.textAlign = 'center';
      [-1, 0].forEach(function (v) { ctx.fillText(String(v), mapX(v), mapY(0) + 14); });
      ctx.textAlign = 'left';
      [1].forEach(function (v) { ctx.fillText('+' + v, mapX(0) + 6, mapY(v) + 4); });

      mathText(ctx, '$x_{\\text{fut}}$', pL + pw - 6, mapY(0) - 8, { size: 12, color: C.fut, align: 'right' });
      mathText(ctx, '$x_{\\text{put}}$', mapX(0) + 8, pT + 14, { size: 12, color: C.put, align: 'left' });

      var pC1 = easeOutCubic(seg(t, 0.0, 1.6));
      var pC2 = easeOutCubic(seg(t, 1.8, 3.4));
      var pC3Roll = easeInOutCubic(seg(t, 4.1, 5.8));
      var pL1 = easeOutCubic(seg(t, 6.0, 7.6));
      var pDisk = easeOutCubic(seg(t, 8.0, 9.2));

      var leftBound = pC1 > 0.5 ? -1.0 : xMin;
      var rightBound = pC1 > 0.5 ? 0.0 : xMax;
      var botBound = pC2 > 0.5 ? 0.0 : yMin;
      var topBound = pC2 > 0.5 ? 1.0 : yMax;
      var ps = t < 4.1 ? 0.03 : lerp(0.03, 0.24, pC3Roll);

      ctx.save();
      ctx.fillStyle = 'rgba(247,183,49,0.12)';
      ctx.strokeStyle = C.spot;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (t < 4.6) {
        ctx.moveTo(mapX(leftBound), mapY(botBound));
        ctx.lineTo(mapX(rightBound), mapY(botBound));
        ctx.lineTo(mapX(rightBound), mapY(topBound));
        ctx.lineTo(mapX(leftBound), mapY(topBound));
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

      if (pC1 > 0 && t < 2.4) {
        ctx.save();
        ctx.strokeStyle = C.thresh;
        ctx.lineWidth = 2;
        var ky = lerp(pT, pT + ph, pC1);
        ctx.beginPath(); ctx.moveTo(mapX(-1), pT); ctx.lineTo(mapX(-1), ky); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(mapX(0), pT); ctx.lineTo(mapX(0), ky); ctx.stroke();
        ctx.restore();
      }
      if (pC2 > 0 && t < 4.0) {
        ctx.save();
        ctx.strokeStyle = C.thresh;
        ctx.lineWidth = 2;
        var kx = lerp(pL, pL + pw, pC2);
        ctx.beginPath(); ctx.moveTo(pL, mapY(0)); ctx.lineTo(kx, mapY(0)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pL, mapY(1)); ctx.lineTo(kx, mapY(1)); ctx.stroke();
        ctx.restore();
      }

      if (t >= 3.6) {
        ctx.save();
        ctx.strokeStyle = C.up;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        var xA = -1.35, yA = (0.30 - 0.12 * Math.abs(xA)) / ps;
        var xB = 0.0, yB = 0.30 / ps;
        ctx.beginPath(); ctx.moveTo(mapX(xA), mapY(yA)); ctx.lineTo(mapX(xB), mapY(yB)); ctx.stroke();
        ctx.setLineDash([]);
        mathText(ctx, '$P/S=' + ps.toFixed(2) + '$' + (ps < 0.05 ? ' (满仓 15%)' : ''), pL + pw - 8, pT + 20, { size: 11, color: C.text, align: 'right' });
        ctx.restore();
      }

      if (t >= 5.6) {
        var vAlpha = easeOutCubic(seg(t, 5.6, 6.2));
        ctx.save();
        ctx.globalAlpha = vAlpha;
        ctx.fillStyle = C.spot;
        ctx.font = '11px ' + MONO;
        ctx.beginPath(); ctx.arc(mapX(-1), mapY(0.75), 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.textAlign = 'right';
        ctx.fillText('(-1, 0.75)', mapX(-1) - 8, mapY(0.75) + 4);

        ctx.beginPath(); ctx.arc(mapX(-0.5), mapY(1), 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillText('(-0.50, 1)', mapX(-0.5), mapY(1) - 10);
        ctx.restore();
      }

      if (pL1 > 0) {
        var cx = mapX(-0.20), cy = mapY(0);
        ctx.save();
        ctx.globalAlpha = pL1 * 0.65;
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
        ctx.fillStyle = C.text;
        ctx.font = '11px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText('换手代价', cx, mapY(0.36) - 8);
        ctx.restore();
      }

      if (pDisk > 0) {
        var ox = mapX(0), oy = mapY(0);
        var rad = (mapX(0.14) - ox) * (1 + 0.08 * Math.sin(t * 4));
        ctx.save();
        ctx.globalAlpha = pDisk;
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = C.thresh;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(ox, oy, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = C.thresh;
        ctx.font = '11px ' + SANS;
        ctx.textAlign = 'left';
        ctx.fillText('静摩擦圆盘', ox + rad + 10, oy - 12);
        ctx.restore();
      }
    });
  }

  // =========================================================================
  // Scene 35 (#w-socp-616-blueprint): 616 变量蓝图
  // =========================================================================
  function initSocp616Blueprint(el) {
    createCinemaScene(el, '616 变量蓝图', 8.5, 380, function (ctx, W, H, t, dur, st, setSub) {
      var pL = 96, pR = 54, pT = 52, pB = 46;
      var mw = W - pL - pR, mh = H - pT - pB;

      if (t < 2.0) setSub('两期优化器共包含 $616$ 个决策与辅助变量：持仓换手 $12$ 个、阈值半径 $4$ 个、情景松弛 $600$ 个。');
      else if (t < 5.0) setSub('对应 $608$ 条稀疏约束：两条 $300$ 维 $\\text{CVaR}$ 对角带、等式耦合与 $2$ 个二阶锥。');
      else if (t < 7.0) setSub('内点法中心路径沿稀疏结构高速收敛，毫秒级求得全局最优。');
      else setSub('求解器输出今日原始目标仓位 $x^{\\text{raw}}$，交由外层滞回带过滤。');

      var pCols = easeOutCubic(seg(t, 0.0, 2.0));
      var pRows = easeOutCubic(seg(t, 2.0, 5.0));
      var pPath = easeInOutCubic(seg(t, 5.0, 7.0));
      var pEmit = easeOutCubic(seg(t, 7.0, 8.2));

      var c1 = mw * 0.20, c2 = mw * 0.12, c3 = mw * 0.68;
      var colSpecs = [
        { x: pL, w: c1, col: C.fut, label: '$12\\,(x,u)$', start: 0.0 },
        { x: pL + c1, w: c2, col: C.thresh, label: '$4\\,(\\eta,t)$', start: 0.3 },
        { x: pL + c1 + c2, w: c3, col: C.down, label: '$600\\,(z_1,z_{10})$', start: 0.55 }
      ];

      ctx.strokeStyle = 'rgba(148,163,184,0.18)';
      ctx.strokeRect(pL, pT, mw, mh);

      for (var i = 0; i < colSpecs.length; i++) {
        var cs = colSpecs[i];
        var a = clamp01((pCols - cs.start) / 0.35);
        if (a <= 0) continue;
        ctx.save();
        ctx.globalAlpha = a;
        mathText(ctx, cs.label, cs.x + cs.w / 2, pT - 10, { size: 11, color: cs.col, align: 'center', weight: 'bold' });
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.beginPath(); ctx.moveTo(cs.x + cs.w, pT); ctx.lineTo(cs.x + cs.w, pT + mh); ctx.stroke();
        ctx.restore();
      }

      var varCount = Math.round(616 * easeOutQuart(pCols));
      var conCount = Math.round(608 * easeOutQuart(pRows));
      ctx.fillStyle = C.text;
      ctx.font = 'bold 12px ' + MONO;
      ctx.textAlign = 'left';
      ctx.fillText('变量 ' + varCount, pL, pT - 28);
      ctx.textAlign = 'right';
      ctx.fillText('约束 ' + conCount, pL + mw - 42, pT - 28);

      if (pRows > 0) {
        var hEq = mh * 0.12, hMarg = mh * 0.08, hZ = mh * 0.33, hCone = mh * 0.14;
        ctx.fillStyle = 'rgba(56,189,248,0.45)';
        ctx.fillRect(pL + 4, pT + 4, (c1 - 8) * Math.min(1, pRows * 3), hEq - 6);
        if (pRows > 0.25) {
          ctx.fillStyle = 'rgba(239,83,80,0.45)';
          ctx.fillRect(pL + 4, pT + hEq + 2, (c1 - 8) * seg(pRows, 0.25, 0.5), hMarg - 4);
        }
        var zip1 = seg(pRows, 0.2, 0.75);
        var zip2 = seg(pRows, 0.4, 0.95);
        var zY1 = pT + hEq + hMarg;
        var zY2 = zY1 + hZ;
        ctx.strokeStyle = C.down;
        ctx.lineWidth = 3;
        if (zip1 > 0) {
          ctx.beginPath();
          ctx.moveTo(pL + c1 + c2 + 6, zY1 + 4);
          ctx.lineTo(pL + c1 + c2 + 6 + (c3 * 0.48) * zip1, zY1 + (hZ - 6) * zip1);
          ctx.stroke();
        }
        if (zip2 > 0) {
          ctx.beginPath();
          ctx.moveTo(pL + c1 + c2 + c3 * 0.5, zY2 + 4);
          ctx.lineTo(pL + c1 + c2 + c3 * 0.5 + (c3 * 0.48) * zip2, zY2 + (hZ - 6) * zip2);
          ctx.stroke();
        }
        if (pRows > 0.75) {
          var cAlpha = seg(pRows, 0.75, 1.0);
          ctx.fillStyle = 'rgba(192,132,252,' + (0.45 * cAlpha) + ')';
          ctx.fillRect(pL + 4, zY2 + hZ + 4, c1 + c2 - 8, hCone - 8);
        }

        mathText(ctx, '$4$ 等式', pL - 8, pT + hEq * 0.65, { size: 11, color: C.muted, align: 'right' });
        mathText(ctx, '$2$ 保证金', pL - 8, pT + hEq + hMarg * 0.7, { size: 11, color: C.muted, align: 'right' });
        mathText(ctx, '$300\\,z_1$', pL - 8, zY1 + hZ * 0.55, { size: 11, color: C.muted, align: 'right' });
        mathText(ctx, '$300\\,z_{10}$', pL - 8, zY2 + hZ * 0.55, { size: 11, color: C.muted, align: 'right' });
        mathText(ctx, '$2$ 二阶锥', pL - 8, zY2 + hZ + hCone * 0.65, { size: 11, color: C.muted, align: 'right' });
      }

      if (pPath > 0) {
        ctx.save();
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 2.6;
        ctx.shadowColor = 'rgba(247,183,49,0.5)';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        var steps = 40, lim = Math.floor(steps * pPath);
        for (var s = 0; s <= lim; s++) {
          var u = s / steps;
          var px = lerp(pL + mw * 0.55, pL + 16, u);
          var py = lerp(pT + mh * 0.5, pT + 14, u) - Math.sin(u * Math.PI) * 32;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (pEmit > 0) {
        var ex = lerp(pL + 16, pL + mw + 24, pEmit);
        var ey = pT + 14;
        ctx.fillStyle = C.fut;
        ctx.beginPath(); ctx.arc(ex - 4, ey, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.put;
        ctx.beginPath(); ctx.arc(ex + 4, ey, 5, 0, Math.PI * 2); ctx.fill();
        mathText(ctx, '$x^{\\text{raw}}$', ex, ey - 14, { size: 11, color: C.text, align: 'center', weight: 'bold' });
      }
    });
  }

  // =========================================================================
  // Scene 40 (#w-sharpe-cvar-gauge): 夏普仪表与尾部 (数据缺口：示意钟形轮廓)
  // =========================================================================
  function initSharpeCvarGauge(el) {
    createCinemaScene(el, '夏普仪表与尾部', 8.0, 380, function (ctx, W, H, t, dur, st, setSub) {
      var leftW = W * 0.46;
      var cx = leftW * 0.52, cy = H * 0.62, R = Math.min(leftW * 0.36, H * 0.42);

      if (t < 3.2) setSub('全样本夏普比率从无对冲 $0.412$ 跃升至完整模型 $0.614$，样本外更达 $0.887$。');
      else setSub('右侧分布尾部显示：日度 $\\text{VaR}_{95} = -1.47\\%$，$\\text{CVaR}_{95} = -2.26\\%$。');

      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, Math.PI * 2); ctx.stroke();

      var sharpeNow = 0.4124;
      if (t < 1.2) sharpeNow = lerp(0, 0.4124, easeOutCubic(seg(t, 0.0, 1.0)));
      else if (t < 2.2) sharpeNow = lerp(0.4124, 0.4609, easeInOutCubic(seg(t, 1.2, 2.0)));
      else sharpeNow = lerp(0.4609, 0.6137, easeInOutCubic(seg(t, 2.2, 3.0)));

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

      // Scale ticks 0.0, 0.5, 1.0 on gauge arc
      ctx.fillStyle = C.muted;
      ctx.font = '10px ' + MONO;
      ctx.textAlign = 'center';
      [0.0, 0.5, 1.0].forEach(function (sv) {
        var sang = Math.PI + sv * Math.PI;
        ctx.fillText(sv.toFixed(1), cx + Math.cos(sang) * (R + 18), cy + Math.sin(sang) * (R + 18) + 4);
      });

      var nAng = Math.PI + sharpeNow * Math.PI;
      ctx.save();
      ctx.strokeStyle = C.model;
      ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(247,183,49,0.5)';
      ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(nAng) * (R - 14), cy + Math.sin(nAng) * (R - 14)); ctx.stroke();
      ctx.restore();

      var oosVal = lerp(0.7927, 0.8867, easeInOutCubic(seg(t, 1.5, 3.0)));
      mathText(ctx, '$\\text{SR} = ' + sharpeNow.toFixed(3) + '$', cx, cy + 32, { size: 18, color: C.model, align: 'center', weight: 'bold' });
      mathText(ctx, '样本外 $\\text{SR} = ' + oosVal.toFixed(3) + '$', cx, cy + 54, { size: 11, color: C.spot, align: 'center' });

      // Right: Schematic bell silhouette (NO fake histogram bars!)
      var rx0 = leftW + 18, rw = W - rx0 - 32, ry0 = 48, rh = H - 108;
      drawGrid(ctx, rx0, ry0, rw, rh, 4, 3);
      var pBell = easeOutCubic(seg(t, 3.0, 6.2));
      if (pBell > 0) {
        ctx.save();
        ctx.globalAlpha = pBell;
        ctx.strokeStyle = C.muted;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (var k = 0; k <= 80; k++) {
          var z = lerp(-3.5, 3.5, k / 80);
          var x = rx0 + (k / 80) * rw;
          var y = ry0 + rh - Math.exp(-0.5 * z * z) * (rh * 0.82);
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        var xVar = rx0 + ((-1.47 + 3.5) / 7.0) * rw;
        var xCvar = rx0 + ((-2.26 + 3.5) / 7.0) * rw;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = C.thresh;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(xVar, ry0 + 14); ctx.lineTo(xVar, ry0 + rh); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(xCvar, ry0 + 14); ctx.lineTo(xCvar, ry0 + rh); ctx.stroke();
        ctx.setLineDash([]);

        mathText(ctx, '$\\text{VaR}_{95}=-1.47\\%$', xVar + 6, ry0 + 26, { size: 11, color: C.thresh, align: 'left' });
        mathText(ctx, '$\\text{CVaR}_{95}=-2.26\\%$', xCvar - 6, ry0 + 50, { size: 11, color: C.down, align: 'right' });

        ctx.fillStyle = C.muted;
        ctx.font = '10px ' + MONO;
        ctx.textAlign = 'center';
        [[-3.0, '-3%'], [0.0, '0%'], [3.0, '+3%']].forEach(function (tk) {
          ctx.fillText(tk[1], rx0 + ((tk[0] + 3.5) / 7.0) * rw, ry0 + rh + 16);
        });
        ctx.restore();
      }
    });
  }

  // =========================================================================
  // Scene 44 (#w-ablation-vss-regimes): 消融阶梯与四周期
  // =========================================================================
  function initAblationVssRegimes(el) {
    createCinemaScene(el, '消融阶梯与四周期', 8.5, 380, function (ctx, W, H, t, dur, st, setSub) {
      var pLadder = easeOutCubic(seg(t, 0.0, 2.8));
      var pSlide = easeInOutCubic(seg(t, 3.0, 4.0));
      var pBars = easeOutCubic(seg(t, 3.8, 6.8));
      var pVss = easeOutCubic(seg(t, 7.0, 8.2));

      if (t < 3.0) setSub('消融阶梯：无对冲 $0.412 \\to$ 单步 $\\text{DRO}\\,0.461 \\to$ 两期滞回 $0.614$（样本外 $0.887$）。');
      else if (t < 7.0) setSub('四大市场周期对比：2020 疫情期间模型收益 $+14.29\\%$，回撤几乎减半至 $-9.28\\%$。');
      else setSub('2020 年随机规划价值 $\\text{VSS} = +0.63\\%$，证明前瞻两期结构在危机中真实兑现。');

      var ladX0 = lerp(W * 0.22, 36, pSlide);
      var ladW = lerp(W * 0.56, W * 0.26, pSlide);
      var ladY0 = H - 64;
      var steps = [
        { lbl: '无对冲', v: 0.4124, col: C.spot },
        { lbl: '单步DRO', v: 0.4609, col: C.fut },
        { lbl: '两期+滞回', v: 0.6137, col: C.model }
      ];
      var bw = ladW / 3 - 8;
      for (var i = 0; i < 3; i++) {
        var frac = clamp01((pLadder - i * 0.25) / 0.45);
        if (frac <= 0) continue;
        var bh = (steps[i].v / 0.95) * (H - 140) * frac;
        var bx = ladX0 + i * (ladW / 3);
        ctx.fillStyle = steps[i].col;
        ctx.fillRect(bx, ladY0 - bh, bw, bh);
        ctx.fillStyle = C.text;
        ctx.font = 'bold 11px ' + MONO;
        ctx.textAlign = 'center';
        ctx.fillText((steps[i].v * frac).toFixed(3), bx + bw / 2, ladY0 - bh - 6);
        ctx.fillStyle = C.muted;
        ctx.font = '10px ' + SANS;
        ctx.fillText(steps[i].lbl, bx + bw / 2, ladY0 + 16);
      }

      if (pLadder > 0.75) {
        var oAlpha = seg(pLadder, 0.75, 1.0);
        var ox = ladX0 + 2 * (ladW / 3) + bw / 2;
        var baseBh = (0.6137 / 0.95) * (H - 140);
        var oosBh = (0.8867 / 0.95) * (H - 140);
        ctx.save();
        ctx.globalAlpha = oAlpha;
        ctx.fillStyle = 'rgba(247,183,49,0.28)';
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.5;
        ctx.fillRect(ox - bw / 2, ladY0 - oosBh, bw, oosBh - baseBh);
        ctx.strokeRect(ox - bw / 2, ladY0 - oosBh, bw, oosBh - baseBh);
        mathText(ctx, '样本外 $0.887$', ox, ladY0 - oosBh - 8, { size: 11, color: C.spot, align: 'center', weight: 'bold' });
        ctx.restore();
      }

      if (pBars > 0) {
        var rx0 = W * 0.36, rw = W - rx0 - 28;
        var rZero = H * 0.48;
        var regimes = [
          { name: '2018 熊市', sRet: -15.24, sDd: -23.63, mRet: -11.41, mDd: -20.31 },
          { name: '2020 疫情', sRet: 0.42, sDd: -17.05, mRet: 14.29, mDd: -9.28 },
          { name: '22-23 红利', sRet: 10.04, sDd: -11.10, mRet: 11.26, mDd: -11.10 },
          { name: '24-26 样本外', sRet: 28.07, sDd: -13.61, mRet: 31.32, mDd: -13.61 }
        ];
        ctx.strokeStyle = 'rgba(148,163,184,0.25)';
        ctx.beginPath(); ctx.moveTo(rx0, rZero); ctx.lineTo(rx0 + rw, rZero); ctx.stroke();

        ctx.fillStyle = C.muted;
        ctx.font = '11px ' + SANS;
        ctx.textAlign = 'right';
        ctx.fillText('区间累计收益(上) / 最大回撤(下)', rx0 + rw - 44, 24);
        ctx.fillStyle = C.spot;
        ctx.fillRect(rx0, 14, 10, 10);
        ctx.fillStyle = C.text;
        ctx.textAlign = 'left';
        ctx.fillText('现货', rx0 + 14, 23);
        ctx.fillStyle = C.model;
        ctx.fillRect(rx0 + 48, 14, 10, 10);
        ctx.fillStyle = C.text;
        ctx.fillText('模型', rx0 + 62, 23);

        var scaleR = (H * 0.32) / 34;
        var gw = rw / 4;
        for (var r = 0; r < 4; r++) {
          var rg = regimes[r];
          var gx = rx0 + r * gw + gw * 0.16;
          var pwBar = gw * 0.28;
          var dim = (t >= 5.5 && r !== 1) ? 0.45 : 1.0;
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

          ctx.fillStyle = C.text;
          ctx.font = '10px ' + SANS;
          ctx.textAlign = 'center';
          ctx.fillText(rg.name, gx + pwBar + 2, H - 46);

          if (r === 1 && pVss > 0) {
            mathText(ctx, '$\\text{VSS}\\,+0.63\\%$', gx + pwBar + 2, rZero - mrH - 10, { size: 11, color: C.spot, align: 'center', weight: 'bold' });
          }
          ctx.restore();
        }
      }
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
