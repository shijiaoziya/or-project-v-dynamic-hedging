/**
 * Project V — Documentary Cinema Widgets: Ch3-Ch5 Main Scenes
 * Exposes: window.initWidgetsCh3Ch5(data)
 *
 * Scenes (by documentary_screenplay.md):
 *   29. #w-convex-marble     : 碗与搓衣板
 *   30. #w-cvar-laser        : CVaR 激光切片 (白名单 η 滑块)
 *   33. #w-t6-roll-coupling  : T-6 短视的双倍费
 *   36. #w-kkt-hysteresis    : 静摩擦与滞回带 (白名单 g 向量拖动)
 *   37. #w-vss-umbrella      : 带伞决策的价值
 *   38. #w-mtm-ledger-3day   : 三日盯市台账
 *   42. #w-cscv-pbo-shuffle  : 过拟合概率检验 (缺口替代画法：比例条)
 *   43. #w-backtest-replay   : 八年全周期回放 (440px)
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
      '.cw-ctrl-btn:hover{opacity:1;background:rgba(255,255,255,0.14);}',
      '.cw-slider{position:absolute;left:56px;right:56px;bottom:36px;height:14px;margin:0;-webkit-appearance:none;appearance:none;background:transparent;cursor:pointer;z-index:4;}',
      '.cw-slider::-webkit-slider-runnable-track{height:2px;background:rgba(255,255,255,0.24);border-radius:2px;}',
      '.cw-slider::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;border-radius:50%;background:#f7b731;margin-top:-5px;border:none;}',
      '.cw-slider::-moz-range-track{height:2px;background:rgba(255,255,255,0.24);border-radius:2px;}',
      '.cw-slider::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:#f7b731;border:none;}'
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
      h: heightPx,
      custom: {}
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
        state.custom.manual = false;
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

  function applyCam(ctx, viewW, viewH, worldW, worldH, keyframes, p) {
    if (typeof global.applyCamera === 'function') {
      return global.applyCamera(ctx, viewW, viewH, worldW, worldH, keyframes, p);
    }
    var baseScale = Math.min((viewW - 24) / worldW, (viewH - 24) / worldH);
    return {
      scale: baseScale,
      apply: function (c) {
        c.save();
        c.translate(viewW * 0.5, viewH * 0.5);
        c.scale(baseScale, baseScale);
        c.translate(-worldW * 0.5, -worldH * 0.5);
      },
      reset: function (c) { c.restore(); }
    };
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
  // Scene 29 (#w-convex-marble): 碗与搓衣板
  // =========================================================================
  function initConvexMarble(el) {
    function fBowl(x) { return 0.52 * x * x; }
    function fWash(x) { return 0.22 * x * x + 0.24 * (1 - Math.cos(6.5 * x)); }

    createCinemaScene(el, '碗与搓衣板', 8.0, 380, function (ctx, viewW, viewH, t, dur, st, setSub) {
      var W = 760, H = 380;
      var halfW = W * 0.5;
      var pL = 36, pR = 24, pT = 36, pB = 56;
      var pw = halfW - pL - pR, ph = H - pT - pB;

      if (t < 2.2) setSub('左侧是光滑的凸优化碗，右侧是布满坑洼的非凸搓衣板。');
      else if (t < 5.6) setSub('从 4 个不同起点同时放手：凸碗里的弹珠全部滚向唯一谷底，非凸则各自卡死。');
      else setSub('凸函数任意两点连线永远在曲线上方，保证局部最优即全局最优。');

      var cam = applyCam(ctx, viewW, viewH, W, H, [
        { p: 0.00, cx: 380, cy: 190, zoom: 1.00 },
        { p: 1.00, cx: 380, cy: 190, zoom: 1.00 }
      ], clamp01(t / dur));
      cam.apply(ctx);

      var pDraw = easeOutCubic(seg(t, 0.0, 2.0));
      var pRoll = easeInOutCubic(seg(t, 2.2, 5.4));
      var pChord = easeInOutCubic(seg(t, 5.6, 7.6));

      function drawPanel(ox, fn, isLeft) {
        drawGrid(ctx, ox, pT, pw, ph, 4, 4);
        function mapX(x) { return ox + ((x + 1.6) / 3.2) * pw; }
        function mapY(y) { return pT + ph - (y / 1.55) * ph; }

        ctx.strokeStyle = isLeft ? C.model : C.muted;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        var N = 90, lim = Math.floor(N * pDraw);
        for (var i = 0; i <= lim; i++) {
          var x = lerp(-1.55, 1.55, i / N);
          var px = mapX(x), py = mapY(fn(x));
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.fillStyle = isLeft ? C.spot : C.down;
        ctx.font = '12px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText(isLeft ? '凸优化碗：唯一谷底' : '非凸搓衣板：局部陷阱', ox + pw / 2, pT + ph + 20);

        if (t >= 2.0) {
          var starts = [-1.35, -0.55, 0.65, 1.35];
          var washTargets = [-0.96, -0.02, 0.02, 0.96];
          for (var m = 0; m < 4; m++) {
            var xEnd = isLeft ? 0 : washTargets[m];
            var xm = lerp(starts[m], xEnd, pRoll);
            var ym = fn(xm);
            ctx.fillStyle = isLeft ? C.spot : C.down;
            ctx.beginPath(); ctx.arc(mapX(xm), mapY(ym) - 5, 5, 0, Math.PI * 2); ctx.fill();
          }
          if (pRoll > 0.85 && isLeft) {
            ctx.fillStyle = C.spot;
            ctx.beginPath(); ctx.arc(mapX(0), mapY(0) - 5, 8, 0, Math.PI * 2); ctx.fill();
          }
        }

        if (isLeft && pChord > 0) {
          var x1 = -1.25, x2 = 1.15;
          var y1 = fn(x1), y2 = fn(x2);
          ctx.save();
          ctx.globalAlpha = pChord;
          ctx.strokeStyle = C.thresh;
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(mapX(x1), mapY(y1)); ctx.lineTo(mapX(x2), mapY(y2)); ctx.stroke();
          var lx = lerp(x1, x2, pChord), ly = lerp(y1, y2, pChord);
          ctx.fillStyle = C.thresh;
          ctx.beginPath(); ctx.arc(mapX(lx), mapY(ly), 4, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      drawPanel(pL, fBowl, true);
      drawPanel(halfW + 16, fWash, false);
      cam.reset(ctx);
    });
  }

  // =========================================================================
  // Scene 30 (#w-cvar-laser): CVaR 激光切片 (白名单 η 滑块)
  // =========================================================================
  function initCvarLaser(el, data) {
    var toy = (data && data.cvar_20_toy && data.cvar_20_toy.sorted_losses_pct) ||
      [-4, -3, -2, -2, -1, -1, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 9, 12];
    var real = (data && data.cvar_300_real && data.cvar_300_real.sorted_losses_pct) || null;
    if (!real || !real.length) {
      real = [];
      for (var i = 0; i < 300; i++) real.push(-18 + (i / 299) * 55);
    }

    var ctrl = createCinemaScene(el, 'CVaR 激光切片', 9.5, 380, function (ctx, viewW, viewH, t, dur, st, setSub) {
      var W = 760, H = 380;
      var pL = 56, pR = 32, pT = 24, pB = 64;
      var pw = W - pL - pR, ph = H - pT - pB;

      var manualEta = st.custom.manual ? st.custom.eta : null;
      var use300 = !st.custom.manual && t >= 7.0;
      var losses = use300 ? real : toy;
      var n = losses.length;

      var cam = applyCam(ctx, viewW, viewH, W, H, [
        { p: 0.00, cx: 380, cy: 190, zoom: 1.00 },
        { p: 1.00, cx: 380, cy: 190, zoom: 1.00 }
      ], clamp01(t / dur));
      cam.apply(ctx);

      if (manualEta !== null) {
        setSub('拖动门槛 $\\eta = ' + manualEta.toFixed(1) + '\\%$：谷底斜率 $1-k=0$ 处锁定 $\\text{VaR}$ 与 $\\text{CVaR}$（$k$ 为尾部超额占比$/5\\%$）。');
      } else if (t < 2.0) {
        setSub('左侧盈利、右侧亏损排序：红色 $5\\%$ 尾部亏损最大，白色激光 $\\eta$ 开始扫描超额亏损 $z_s=(-w_s-\\eta)^+$。');
      } else if (t < 7.0) {
        setSub('激光切出超额亏损 $z_s=(-w_s-\\eta)^+$ 叠加成凸函数 $F(\\eta)$，斜率 $1-k=0$ 锁定 $\\text{VaR}=9\\%$、$\\text{CVaR}=12\\%$。');
      } else {
        setSub('扩展到 $300$ 真实情景：$F(\\eta)$ 谷底锁定 $\\text{VaR}_{95}=17.30\\%$，尾部 $15$ 根超额均值 $\\text{CVaR}_{95}=23.99\\%$。');
      }

      var topH = ph * 0.32;
      var barY0 = pT + topH + 22;
      var barH = ph - topH - 22;
      var yZero = use300 ? (barY0 + barH * 0.68) : (barY0 + barH * 0.72);
      var scaleY = use300 ? (barH * 0.62) / 38 : (barH * 0.64) / 13;

      drawGrid(ctx, pL, barY0, pw, barH, 5, 3);
      ctx.strokeStyle = 'rgba(148,163,184,0.32)';
      ctx.beginPath(); ctx.moveTo(pL, yZero); ctx.lineTo(pL + pw, yZero); ctx.stroke();

      // Highlight rightmost 5% tail zone
      var tailX0 = pL + pw * 0.95;
      ctx.fillStyle = 'rgba(239,83,80,0.10)';
      ctx.fillRect(tailX0, barY0, pw * 0.05, barH);
      ctx.fillStyle = C.up;
      ctx.font = '10px ' + SANS;
      ctx.textAlign = 'right';
      ctx.fillText('最差 5% 尾部', pL + pw, barY0 + 11);

      // Y-axis ticks for loss (-w_s)
      ctx.fillStyle = C.muted;
      ctx.font = '10px ' + MONO;
      ctx.textAlign = 'right';
      var yTicks = use300 ? [-15, 0, 15, 30] : [-4, 0, 6, 12];
      for (var ti = 0; ti < yTicks.length; ti++) {
        var tv = yTicks[ti];
        var ty = yZero - tv * scaleY;
        if (ty >= barY0 && ty <= barY0 + barH) {
          ctx.fillText(tv + '%', pL - 6, ty + 3);
        }
      }
      mathText(ctx, '损失 $-w_s$', pL - 6, barY0 + 10, { size: 10, color: C.muted, align: 'right' });

      var eta = 17.30;
      if (manualEta !== null) eta = manualEta;
      else if (t < 2.0) eta = lerp(-4, 4, easeOutCubic(seg(t, 0.5, 2.0)));
      else if (t < 5.5) {
        var stops = [5, 7, 9, 12];
        var idx = Math.min(3, Math.floor(seg(t, 2.0, 5.5) * 4));
        eta = stops[idx];
      } else if (t < 7.0) eta = 9;
      else eta = 17.30;

      var etaY = yZero - eta * scaleY;
      var bw = Math.max(1.2, pw / n - (use300 ? 0 : 3));

      for (var i = 0; i < n; i++) {
        var v = losses[i];
        var bx = pL + (i / n) * pw;
        var h = Math.abs(v) * scaleY;
        if (v < 0) {
          ctx.fillStyle = 'rgba(38,166,154,0.72)';
          ctx.fillRect(bx, yZero, bw, h);
        } else {
          ctx.fillStyle = v > eta ? C.up : 'rgba(239,83,80,0.42)';
          ctx.fillRect(bx, yZero - h, bw, h);
          if (v > eta) {
            ctx.fillStyle = C.spot;
            ctx.fillRect(bx, yZero - h, bw, (v - eta) * scaleY);
          }
        }
      }

      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = C.thresh;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(pL, etaY); ctx.lineTo(pL + pw, etaY); ctx.stroke();
      ctx.setLineDash([]);
      mathText(ctx, '$\\eta = ' + eta.toFixed(use300 ? 2 : 1) + '\\%$', pL + 8, etaY - 8, { size: 11, color: C.thresh, align: 'left', weight: 'bold' });
      mathText(ctx, '$z_s = (-w_s - \\eta)^+$', pL + pw * 0.72, etaY - 8, { size: 10.5, color: C.spot, align: 'right', weight: 'bold' });
      ctx.restore();

      // X-axis label
      mathText(ctx, '盈利 ($-w_s < 0$)', pL, barY0 + barH + 14, { size: 10, color: C.down, align: 'left' });
      ctx.fillStyle = C.muted;
      ctx.font = '10px ' + SANS;
      ctx.textAlign = 'center';
      ctx.fillText('横轴：情景亏损排序 → 最差 5% 尾部', pL + pw / 2, barY0 + barH + 14);

      // Top panel: convex F(eta) curve (kept visible in both toy and 300-scenario Frame 3!)
      function calcF(e) {
        var sum = 0, cnt = 0;
        for (var j = 0; j < n; j++) {
          if (losses[j] > e) { sum += (losses[j] - e); cnt++; }
        }
        var denom = 0.05 * n;
        return { F: e + sum / denom, k: cnt / denom };
      }
      var eMin = use300 ? -15 : -4;
      var eMax = use300 ? 35 : 14;
      var fMin = use300 ? 20 : 10;
      var fMax = use300 ? 55 : 32;
      function mapEX(e) { return pL + ((e - eMin) / (eMax - eMin)) * pw; }
      function mapFY(f) { return pT + topH - clamp01((f - fMin) / (fMax - fMin)) * topH; }

      drawGrid(ctx, pL, pT, pw, topH, 5, 2);
      ctx.strokeStyle = C.spot;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      var step = use300 ? 1.0 : 0.5;
      for (var e = eMin; e <= eMax; e += step) {
        var res = calcF(e);
        var fx = mapEX(e), fy = mapFY(res.F);
        if (e === eMin) ctx.moveTo(fx, fy); else ctx.lineTo(fx, fy);
      }
      ctx.stroke();

      var cur = calcF(eta);
      var cx = mapEX(eta), cy = mapFY(cur.F);
      ctx.fillStyle = C.spot;
      ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();

      if (!use300) {
        mathText(ctx, '$F(\\eta)=' + cur.F.toFixed(2) + '\\%$  斜率 $1-k=' + (1 - cur.k).toFixed(2) + '$ ($k$ 尾部占比$/5\\%$)' + (Math.abs(cur.k - 1) < 0.01 ? ' → $\\text{VaR}=9\\%,\\,\\text{CVaR}=12\\%$' : ''), pL + pw - 6, pT + 14, { size: 10.5, color: C.spot, align: 'right', weight: 'bold' });
      } else {
        var pRoll = easeOutQuart(seg(t, 7.2, 9.0));
        mathText(ctx, '$F(\\eta)$ 凸函数谷底 ($1-k=0$)：$\\text{VaR}_{95}=17.30\\%$   $\\text{CVaR}_{95}=' + (23.99 * pRoll).toFixed(2) + '\\%$', pL + pw - 6, pT + 16, { size: 10.5, color: C.spot, align: 'right', weight: 'bold' });
      }
      cam.reset(ctx);
    });

    if (ctrl) {
      var slider = document.createElement('input');
      slider.type = 'range';
      slider.className = 'cw-slider';
      slider.min = '-4';
      slider.max = '14';
      slider.step = '0.5';
      slider.value = '9';
      slider.setAttribute('aria-label', 'CVaR 阈值 η');
      slider.addEventListener('input', function () {
        ctrl.pause();
        ctrl.state.custom.manual = true;
        ctrl.state.custom.eta = parseFloat(slider.value);
        ctrl.render();
      });
      ctrl.box.appendChild(slider);
    }
  }

  // =========================================================================
  // Scene 33 (#w-t6-roll-coupling): T-6 短视的双倍费
  // =========================================================================
  function initT6RollCoupling(el) {
    createCinemaScene(el, 'T-6 短视的双倍费', 9.0, 380, function (ctx, viewW, viewH, t, dur, st, setSub) {
      var W = 760, H = 380;
      var pL = 44, pR = 36, pT = 28, pB = 46;
      var pw = W - pL - pR;

      var cam = applyCam(ctx, viewW, viewH, W, H, [
        { p: 0.00, cx: 380, cy: 190, zoom: 1.00 },
        { p: 1.00, cx: 380, cy: 190, zoom: 1.00 }
      ], clamp01(t / dur));
      cam.apply(ctx);

      if (t < 2.0) setSub('换月前一天 $T-6$ 持仓 $x_1$ 将在 $T-5$ ($r=1$) 强行清零，短视单期仍盲目建仓。');
      else if (t < 4.5) setSub('短视单期：$T-6$ 开仓 $+1.15\\text{ bps}$，次日 $T-5$ 换月重开 $+1.15\\text{ bps}$，合计 $2.30\\text{ bps}$ 双倍摩擦！');
      else if (t < 7.0) setSub('两期前瞻（$w_{10d}=0.75$）：看穿 $T-5$ 换月闸门，跳过 $T-6$ 忍到 $T-5$ 再开新约，仅付 $1.15\\text{ bps}$。');
      else setSub('跨期耦合方程 $x_2 = (1-r)\\odot x_1 + u^+ - u^-$：$r=1$ 逐元素($\\odot$)清零旧仓 $x_1$，直接推导出新仓 $x_2$。');

      var pCal = easeOutCubic(seg(t, 0.0, 1.8));
      var pMyopic = easeOutCubic(seg(t, 1.4, 4.4));
      var pTwo = easeOutCubic(seg(t, 4.5, 7.0));
      var pGate = easeOutCubic(seg(t, 7.0, 8.6));

      var xT6 = pL + pw * 0.22;
      var xT5 = pL + pw * 0.50;
      var xBar = pL + pw * 0.68;
      var maxBarW = pw * 0.28;

      // Top equation banner tying x_1, x_2, r, \odot to T-6 / T-5
      ctx.save();
      ctx.globalAlpha = Math.max(0.45, pGate);
      mathText(ctx, '跨期耦合：$x_2 = (1 - r) \\odot x_1 + u^+ - u^-$  ($T-5$ 换月格 $r=1 \\implies$ 旧仓 $x_1$ 归零)', W / 2, pT + 14, { size: 11.5, color: C.text, align: 'center', weight: 'bold' });
      ctx.restore();

      // Track 1 (Top): 短视单期
      var yTop = pT + 88;
      ctx.save();
      ctx.globalAlpha = pCal;
      ctx.fillStyle = C.up;
      ctx.font = 'bold 12px ' + SANS;
      ctx.textAlign = 'left';
      ctx.fillText('短视单期', pL, yTop - 26);

      // T-6 box
      ctx.fillStyle = 'rgba(239,83,80,0.14)';
      ctx.strokeStyle = C.up;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(xT6 - 52, yTop - 16, 104, 48, 6); ctx.fill(); ctx.stroke();
      mathText(ctx, '$T-6$ ($x_1$)', xT6, yTop + 2, { size: 11, color: C.text, align: 'center', weight: 'bold' });
      mathText(ctx, '开仓 $+1.15\\text{ bps}$', xT6, yTop + 20, { size: 10, color: C.up, align: 'center' });

      // Arrow T-6 -> T-5
      ctx.strokeStyle = 'rgba(148,163,184,0.5)';
      ctx.beginPath(); ctx.moveTo(xT6 + 56, yTop + 8); ctx.lineTo(xT5 - 58, yTop + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xT5 - 64, yTop + 4); ctx.lineTo(xT5 - 56, yTop + 8); ctx.lineTo(xT5 - 64, yTop + 12); ctx.stroke();

      // T-5 box
      ctx.fillStyle = 'rgba(239,83,80,0.14)';
      ctx.strokeStyle = C.up;
      ctx.beginPath(); ctx.roundRect(xT5 - 52, yTop - 16, 104, 48, 6); ctx.fill(); ctx.stroke();
      mathText(ctx, '$T-5$ 换月 ($r=1,x_2$)', xT5, yTop + 2, { size: 10.5, color: C.text, align: 'center', weight: 'bold' });
      mathText(ctx, '重开 $+1.15\\text{ bps}$', xT5, yTop + 20, { size: 10, color: C.up, align: 'center' });
      ctx.restore();

      // Top Cost Bar (2.30 bps)
      if (pMyopic > 0) {
        ctx.save();
        ctx.globalAlpha = pMyopic;
        var w1 = maxBarW * 0.5 * pMyopic;
        ctx.fillStyle = 'rgba(239,83,80,0.65)';
        ctx.fillRect(xBar, yTop - 6, w1, 26);
        ctx.fillStyle = C.up;
        ctx.fillRect(xBar + w1, yTop - 6, w1, 26);
        mathText(ctx, '$2.30\\text{ bps}$ 双倍摩擦', xBar + maxBarW * 0.5, yTop + 36, { size: 11, color: C.up, align: 'center', weight: 'bold' });
        ctx.restore();
      }

      // Track 2 (Bottom): 两期前瞻
      var yBot = pT + 206;
      if (pTwo > 0) {
        ctx.save();
        ctx.globalAlpha = pTwo;
        ctx.fillStyle = C.spot;
        ctx.font = 'bold 12px ' + SANS;
        ctx.textAlign = 'left';
        mathText(ctx, '两期前瞻 ($w_{10d}=0.75$)', pL, yBot - 24, { size: 12, color: C.spot, align: 'left', weight: 'bold' });

        // T-6 box (skipped)
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = C.muted;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(xT6 - 52, yBot - 16, 104, 48, 6); ctx.stroke();
        ctx.setLineDash([]);
        mathText(ctx, '$T-6$ ($x_1=0$)', xT6, yBot + 2, { size: 11, color: C.muted, align: 'center', weight: 'bold' });
        mathText(ctx, '跳过不开 $0\\text{ bps}$', xT6, yBot + 20, { size: 10, color: C.down, align: 'center' });

        // Dashed arrow T-6 -> T-5
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = C.spot;
        ctx.beginPath(); ctx.moveTo(xT6 + 56, yBot + 8); ctx.lineTo(xT5 - 58, yBot + 8); ctx.stroke();
        ctx.setLineDash([]);

        // T-5 box (open new)
        ctx.fillStyle = 'rgba(247,183,49,0.14)';
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(xT5 - 52, yBot - 16, 104, 48, 6); ctx.fill(); ctx.stroke();
        mathText(ctx, '$T-5$ 换月 ($r=1,x_2$)', xT5, yBot + 2, { size: 10.5, color: C.text, align: 'center', weight: 'bold' });
        mathText(ctx, '直接开新约 $+1.15$', xT5, yBot + 20, { size: 10, color: C.spot, align: 'center' });

        // Bottom Cost Bar (1.15 bps)
        var w2 = maxBarW * 0.5 * pTwo;
        ctx.fillStyle = C.spot;
        ctx.fillRect(xBar, yBot - 6, w2, 26);
        mathText(ctx, '仅 $1.15\\text{ bps}$ (省 $50\\%$)', xBar + maxBarW * 0.5, yBot + 36, { size: 11, color: C.spot, align: 'center', weight: 'bold' });
        ctx.restore();
      }
      cam.reset(ctx);
    });
  }

  // =========================================================================
  // Scene 36 (#w-kkt-hysteresis): 静摩擦与滞回带 (白名单 g 向量拖动)
  // =========================================================================
  function initKktHysteresis(el) {
    var ctrl = createCinemaScene(el, '静摩擦与滞回带', 9.5, 380, function (ctx, viewW, viewH, t, dur, st, setSub) {
      var W = 760, H = 380;
      var leftW = W * 0.44;
      var cx = leftW * 0.50, cy = H * 0.50, R = Math.min(leftW * 0.32, 88);

      var cam = applyCam(ctx, viewW, viewH, W, H, [
        { p: 0.00, cx: 380, cy: 190, zoom: 1.00 },
        { p: 1.00, cx: 380, cy: 190, zoom: 1.00 }
      ], clamp01(t / dur));
      cam.apply(ctx);

      drawGrid(ctx, 24, 28, leftW - 36, H - 72, 4, 4);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.thresh;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      mathText(ctx, '$\\rho = 0.05$ 静摩擦圆盘', cx, cy + R + 20, { size: 11, color: C.muted, align: 'center' });

      var gx, gy;
      if (st.custom.dragging || st.custom.manualG) {
        gx = st.custom.gx;
        gy = st.custom.gy;
      } else if (t < 3.0) {
        var f1 = easeOutCubic(seg(t, 0.8, 2.5));
        gx = -0.0144 * f1; gy = 0.0108 * f1;
      } else {
        var f2 = easeInOutCubic(seg(t, 3.0, 4.3));
        gx = lerp(-0.0144, -0.0576, f2);
        gy = lerp(0.0108, 0.0432, f2);
      }

      var scaleG = R / 0.05;
      var px = cx + gx * scaleG, py = cy - gy * scaleG;
      var normG = Math.sqrt(gx * gx + gy * gy);
      var active = normG > 0.05;

      st.custom.cx = cx; st.custom.cy = cy; st.custom.scaleG = scaleG;

      if (st.custom.manualG) {
        setSub('拖动梯度向量 $\\|g\\|_2 = ' + normG.toFixed(4) + '$：' + (active ? '冲出 $\\rho=0.05$ 圆盘，再经右侧滞回带过滤！' : '留在圆盘内，仓位锁死在零。'));
      } else if (t < 3.0) {
        setSub('内层静摩擦：梯度 $\\|g\\|_2 = 0.0180 < \\rho = 0.05$，被圆盘锁死在零仓位。');
      } else if (t < 4.5) {
        setSub('冲破圆盘：$\\|g\\|_2 = 0.0720 > 0.05$ 触发开仓，并传给右侧滞回带防止来回倒手。');
      } else {
        setSub('微弱梯度先被圆盘过滤，再经滞回带（退出 $0.03$ / 入场 $0.15$）消除倒手：$D5$ 处于死区保持 $0.28$！');
      }

      ctx.strokeStyle = active ? C.spot : C.thresh;
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
      ctx.fillStyle = active ? C.spot : C.thresh;
      ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();

      mathText(ctx, '$\\|g\\|_2 = ' + normG.toFixed(4) + '$' + (active ? '  → 冲破圆盘开仓' : '  → 锁零'), cx, 42, { size: 12, color: active ? C.spot : C.text, align: 'center', weight: 'bold' });
      ctx.restore();

      // Right: Act 2 outer hysteresis 6-day sequence
      var rx0 = leftW + 46, rw = W - rx0 - 28, ry0 = 46, rh = H - 104;
      var pAct2 = easeOutCubic(seg(t, 4.5, 9.0));
      if (pAct2 > 0 || st.custom.manualG) {
        var prog = st.custom.manualG ? 1 : pAct2;

        // Visual bridge connecting left friction disk to right hysteresis chart
        ctx.save();
        ctx.strokeStyle = 'rgba(247,183,49,0.65)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(cx + R + 6, cy); ctx.lineTo(rx0 - 12, cy); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = C.spot;
        ctx.beginPath(); ctx.moveTo(rx0 - 18, cy - 4); ctx.lineTo(rx0 - 10, cy); ctx.lineTo(rx0 - 18, cy + 4); ctx.fill();
        ctx.font = '10px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText('先过滤→再滞回', (cx + R + rx0) / 2, cy - 10);
        ctx.restore();

        drawGrid(ctx, rx0, ry0, rw, rh, 5, 3);
        function mapDY(v) { return ry0 + rh - (Math.abs(v) / 0.34) * rh; }
        function mapDX(i) { return rx0 + (i / 5) * rw; }

        ctx.save();
        ctx.fillStyle = C.muted;
        ctx.font = '10px ' + MONO;
        ctx.textAlign = 'right';
        [0.00, 0.15, 0.30].forEach(function (tv) { ctx.fillText(tv.toFixed(2), rx0 - 6, mapDY(tv) + 3); });
        mathText(ctx, '仓位幅度 $|x|$', rx0 + 4, ry0 - 8, { size: 10.5, color: C.muted, align: 'left' });
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'right';
        ctx.fillText('灰线:原始信号  蓝线:实际持仓', rx0 + rw, ry0 - 8);

        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(255,255,255,0.40)';
        ctx.beginPath(); ctx.moveTo(rx0, mapDY(0.03)); ctx.lineTo(rx0 + rw, mapDY(0.03)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx0, mapDY(0.15)); ctx.lineTo(rx0 + rw, mapDY(0.15)); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = C.muted;
        ctx.font = '10px ' + MONO;
        ctx.textAlign = 'right';
        ctx.fillText('退出 0.03', rx0 + rw - 4, mapDY(0.03) - 4);
        ctx.fillText('入场 0.15', rx0 + rw - 4, mapDY(0.15) - 4);

        var raw = [-0.10, -0.22, -0.28, -0.20, -0.06, -0.02];
        var exec = [0.00, -0.22, -0.28, -0.28, -0.28, 0.00];
        var maxIdx = Math.min(5, Math.floor(prog * 5.99));

        ctx.strokeStyle = C.muted;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (var i = 0; i <= maxIdx; i++) {
          if (i === 0) ctx.moveTo(mapDX(i), mapDY(raw[i]));
          else ctx.lineTo(mapDX(i), mapDY(raw[i]));
        }
        ctx.stroke();

        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (var j = 0; j <= maxIdx; j++) {
          if (j === 0) ctx.moveTo(mapDX(j), mapDY(exec[j]));
          else {
            ctx.lineTo(mapDX(j), mapDY(exec[j - 1]));
            ctx.lineTo(mapDX(j), mapDY(exec[j]));
          }
        }
        ctx.stroke();

        for (var k = 0; k <= maxIdx; k++) {
          ctx.strokeStyle = C.muted;
          ctx.beginPath(); ctx.arc(mapDX(k), mapDY(raw[k]), 4, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = C.fut;
          ctx.beginPath(); ctx.arc(mapDX(k), mapDY(exec[k]), 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.muted;
          ctx.font = '10px ' + MONO;
          ctx.textAlign = 'center';
          ctx.fillText('D' + (k + 1), mapDX(k), ry0 + rh + 16);
        }
        if (maxIdx >= 4) {
          ctx.fillStyle = C.fut;
          ctx.font = '10px ' + SANS;
          ctx.textAlign = 'center';
          ctx.fillText('死区保持 0.28', mapDX(4), mapDY(0.28) - 10);
        }
        ctx.restore();
      }
      cam.reset(ctx);
    });

    if (ctrl) {
      var cvs = ctrl.canvas;
      function updateG(e) {
        var rect = cvs.getBoundingClientRect();
        var mx = e.clientX - rect.left, my = e.clientY - rect.top;
        var baseScale = Math.min((rect.width - 24) / 760, (rect.height - 24) / 380);
        var wx = (mx - rect.width * 0.5) / baseScale + 380;
        var wy = (my - rect.height * 0.5) / baseScale + 190;
        var st = ctrl.state.custom;
        if (!st.scaleG) return;
        st.gx = (wx - st.cx) / st.scaleG;
        st.gy = -(wy - st.cy) / st.scaleG;
        st.manualG = true;
        ctrl.render();
      }
      cvs.addEventListener('pointerdown', function (e) {
        var rect = cvs.getBoundingClientRect();
        if (e.clientX - rect.left < rect.width * 0.46) {
          ctrl.pause();
          ctrl.state.custom.dragging = true;
          updateG(e);
        }
      });
      window.addEventListener('pointermove', function (e) {
        if (ctrl.state.custom.dragging) updateG(e);
      });
      window.addEventListener('pointerup', function () {
        ctrl.state.custom.dragging = false;
      });
    }
  }

  // =========================================================================
  // Scene 37 (#w-vss-umbrella): 带伞决策的价值
  // =========================================================================
  function initVssUmbrella(el) {
    createCinemaScene(el, '带伞决策的价值', 9.0, 380, function (ctx, viewW, viewH, t, dur, st, setSub) {
      var W = 760, H = 380;
      var pL = 54, pR = 220, pT = 32, pB = 48;
      var pw = W - pL - pR, ph = H - pT - pB;

      var cam = applyCam(ctx, viewW, viewH, W, H, [
        { p: 0.00, cx: 380, cy: 190, zoom: 1.00 },
        { p: 1.00, cx: 380, cy: 190, zoom: 1.00 }
      ], clamp01(t / dur));
      cam.apply(ctx);
      drawGrid(ctx, pL, pT, pw, ph, 5, 4);

      if (t < 2.0) setSub('暴跌情景 $L_1$ 与反弹情景 $L_2$ 构成白色上包络线（最坏情况目标）。');
      else if (t < 4.0) setSub('$\\text{EEV}$（只看均值）忽略尾部波动，实证损失高达 $6.03\\%$。');
      else if (t < 6.5) setSub('$\\text{RP}$（两期随机规划/带伞决策）在 $x^*=-0.82$ 处将实证损失降至 $5.87\\%$。');
      else setSub('$\\text{WS}=-0.62\\%$（事后开天眼反手赚 $0.62\\%$）$< \\text{RP}=5.87\\% < \\text{EEV}=6.03\\%$，带伞价值 $\\text{VSS}=0.16\\%$。');

      function mapX(x) { return pL + ((x + 1.0) / 1.0) * pw; }
      function mapY(v) { return pT + ph - ((v + 0.09) / 0.22) * ph; }

      function L1(x) { return 0.10 + 0.12 * x; }
      function L2(x) { return -0.08 - 0.10 * x; }
      function J(x) { return Math.max(L1(x), L2(x)) - 0.02 * x; }

      // Axes labels & color-coded legend
      ctx.fillStyle = C.muted;
      ctx.font = '10px ' + MONO;
      ctx.textAlign = 'center';
      [-1.0, -0.5, 0.0].forEach(function (xv) { ctx.fillText(xv.toFixed(1), mapX(xv), pT + ph + 14); });
      mathText(ctx, '对冲仓位 $x$', pL + pw / 2, pT + ph + 28, { size: 10, color: C.muted, align: 'center' });
      mathText(ctx, '损失 $J(x)$', pL + 6, pT + 14, { size: 10, color: C.muted, align: 'left' });

      // Legend swatches
      ctx.strokeStyle = C.down; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(pL + pw - 160, pT + 10); ctx.lineTo(pL + pw - 144, pT + 10); ctx.stroke();
      mathText(ctx, '$L_1$ 暴跌情景', pL + pw - 140, pT + 14, { size: 10, color: C.down, align: 'left' });
      ctx.strokeStyle = C.up; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(pL + pw - 74, pT + 10); ctx.lineTo(pL + pw - 58, pT + 10); ctx.stroke();
      mathText(ctx, '$L_2$ 反弹情景', pL + pw - 54, pT + 14, { size: 10, color: C.up, align: 'left' });

      var pLines = easeOutCubic(seg(t, 0.0, 2.0));
      var pEEV = easeOutCubic(seg(t, 2.0, 4.0));
      var pRP = easeInOutCubic(seg(t, 4.0, 6.0));
      var pLadder = easeOutCubic(seg(t, 6.8, 8.6));

      ctx.strokeStyle = C.down; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(mapX(-1), mapY(L1(-1))); ctx.lineTo(mapX(lerp(-1, 0, pLines)), mapY(L1(lerp(-1, 0, pLines)))); ctx.stroke();
      ctx.strokeStyle = C.up; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(mapX(-1), mapY(L2(-1))); ctx.lineTo(mapX(lerp(-1, 0, pLines)), mapY(L2(lerp(-1, 0, pLines)))); ctx.stroke();

      if (pLines > 0.6) {
        ctx.strokeStyle = C.model; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(mapX(-1), mapY(J(-1)));
        ctx.lineTo(mapX(-9 / 11), mapY(J(-9 / 11)));
        ctx.lineTo(mapX(0), mapY(J(0)));
        ctx.stroke();
      }

      if (pEEV > 0) {
        ctx.fillStyle = C.up;
        ctx.beginPath(); ctx.arc(mapX(0), mapY(0.10), 5.5, 0, Math.PI * 2); ctx.fill();
        mathText(ctx, '$\\text{EEV}$ (只看均值) $6.03\\%$', mapX(0) - 8, mapY(0.10) - 8, { size: 10.5, color: C.up, align: 'right', weight: 'bold' });
      }

      if (pRP > 0) {
        var rx = lerp(0, -9 / 11, pRP);
        ctx.fillStyle = C.spot;
        ctx.beginPath(); ctx.arc(mapX(rx), mapY(J(rx)), 6, 0, Math.PI * 2); ctx.fill();
        if (pRP > 0.7) {
          mathText(ctx, '$\\text{RP}$ (两期随机规划) $5.87\\%\\;(x^*=-0.82)$', mapX(-9 / 11) + 8, mapY(0.0182) + 18, { size: 10, color: C.spot, align: 'left', weight: 'bold' });
        }
      }

      if (pLadder > 0) {
        var lx = W - 196, zeroY = pT + ph - 34;
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.beginPath(); ctx.moveTo(lx - 6, zeroY); ctx.lineTo(lx + 174, zeroY); ctx.stroke();

        var bars = [
          { lbl: 'WS', desc: '事后开天眼', v: -0.62, col: C.fut },
          { lbl: 'RP', desc: '两期规划', v: 5.87, col: C.spot },
          { lbl: 'EEV', desc: '只看均值', v: 6.03, col: C.up }
        ];
        for (var b = 0; b < 3; b++) {
          var bh = (Math.abs(bars[b].v) / 7.5) * (ph * 0.56) * pLadder;
          var bx = lx + b * 56;
          ctx.fillStyle = bars[b].col;
          if (bars[b].v >= 0) {
            ctx.fillRect(bx, zeroY - bh, 30, bh);
            ctx.fillStyle = C.text;
            ctx.font = '10px ' + MONO;
            ctx.textAlign = 'center';
            ctx.fillText(bars[b].v.toFixed(2) + '%', bx + 15, zeroY - bh - 5);
          } else {
            ctx.fillRect(bx, zeroY, 30, Math.max(8, bh));
            ctx.fillStyle = C.fut;
            ctx.font = '10px ' + MONO;
            ctx.textAlign = 'center';
            ctx.fillText(bars[b].v.toFixed(2) + '%', bx + 15, zeroY - 6);
          }
          ctx.fillStyle = C.text;
          ctx.font = 'bold 10px ' + MONO;
          ctx.textAlign = 'center';
          ctx.fillText(bars[b].lbl, bx + 15, zeroY + 26);
          ctx.fillStyle = C.muted;
          ctx.font = '9.5px ' + SANS;
          ctx.fillText(bars[b].desc, bx + 15, zeroY + 38);
        }
        mathText(ctx, '$\\text{VSS} = \\text{EEV} - \\text{RP} = 0.16\\%$', lx + 82, pT + 14, { size: 11, color: C.spot, align: 'center', weight: 'bold' });
        ctx.fillStyle = C.fut;
        ctx.font = '10px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText('天眼反手赚 0.62%', lx + 82, pT + 30);
      }
      cam.reset(ctx);
    });
  }

  // =========================================================================
  // Scene 38 (#w-mtm-ledger-3day): 三日盯市台账
  // =========================================================================
  function initMtmLedger3Day(el, data) {
    var realDays = (data && data.ledger_3day_real && data.ledger_3day_real.days) || [
      { date: '2024-10-16', gross_ret_pct: 1.415, cost_bps: 0.624, net_ret_pct: 1.4087, end_equity_rmb: 101408732.07 },
      { date: '2024-10-17', gross_ret_pct: -0.7821, cost_bps: 0.632, net_ret_pct: -0.7884, end_equity_rmb: 100609201.73 },
      { date: '2024-10-18', gross_ret_pct: 0.2246, cost_bps: 0.0, net_ret_pct: 0.2246, end_equity_rmb: 100835143.06 }
    ];
    var pass1 = [
      { date: '第 1 日', gross: 0.35, costBps: 0.0, net: 0.35, eq: 100350000.00 },
      { date: '第 2 日', gross: -2.05, costBps: 0.35, net: -2.0535, eq: 98289312.75 },
      { date: '第 3 日', gross: 0.40, costBps: 1.225, net: 0.3878, eq: 98670429.56 }
    ];

    createCinemaScene(el, '三日盯市台账', 9.0, 380, function (ctx, viewW, viewH, t, dur, st, setSub) {
      var W = 760, H = 380;
      var isReal = t >= 6.0;
      var pPass = isReal ? easeOutCubic(seg(t, 6.0, 8.8)) : easeOutCubic(seg(t, 0.4, 5.6));
      var activeDay = Math.min(2, Math.floor(pPass * 3));

      var cam = applyCam(ctx, viewW, viewH, W, H, [
        { p: 0.00, cx: 380, cy: 190, zoom: 1.00 },
        { p: 1.00, cx: 380, cy: 190, zoom: 1.00 }
      ], clamp01(t / dur));
      cam.apply(ctx);

      var items = isReal ? realDays.map(function (d) {
        return { date: d.date, gross: d.gross_ret_pct, costBps: d.cost_bps, net: d.net_ret_pct, eq: d.end_equity_rmb };
      }) : pass1;

      var curItem = items[activeDay];
      if (!isReal) {
        if (activeDay === 0) {
          setSub('教材算例 第 1 日：按「盯市结算 → 展期归零 → 调仓扣费」顺序，毛收益 $+0.35\\%$、无摩擦，净值升至 $100,350,000.00$ 元。');
        } else if (activeDay === 1) {
          setSub('教材算例 第 2 日：毛收益 $-2.05\\%$ 叠加 $0.35\\text{ bps}$ 展期摩擦，净收益 $-2.05\\%$，净值回落至 $98,289,312.75$ 元。');
        } else {
          setSub('教材算例 第 3 日：毛收益 $+0.40\\%$ 扣减 $1.23\\text{ bps}$ 调仓摩擦，净收益 $+0.39\\%$，三日终值 $98,670,429.56$ 元。');
        }
      } else {
        setSub('真实 2024-10-16 至 18 日台账复核：逐日严格满足 $R^{\\text{net}} = R^{\\text{gross}} - C^{\\text{total}}$。');
      }

      // Left Panel: 3-step settlement ledger card (replaces static 15:00 clock)
      var lx = 24, lw = W * 0.28, ly = 36, lh = H - 86;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.beginPath(); ctx.roundRect(lx, ly, lw, lh, 10); ctx.fill(); ctx.stroke();

      ctx.fillStyle = C.text;
      ctx.font = 'bold 12px ' + SANS;
      ctx.textAlign = 'left';
      ctx.fillText('逐日结算三步账 (' + curItem.date + ')', lx + 14, ly + 24);

      var steps = [
        { title: '1. 盯市毛收益', expr: '$R^{\\text{gross}} = ' + (curItem.gross >= 0 ? '+' : '') + curItem.gross.toFixed(2) + '\\%$', col: curItem.gross >= 0 ? C.up : C.down },
        { title: '2. 展期/调仓摩擦', expr: '$C^{\\text{total}} = ' + curItem.costBps.toFixed(2) + '\\text{ bps}$', col: C.spot },
        { title: '3. 扣费净收益', expr: '$R^{\\text{net}} = ' + (curItem.net >= 0 ? '+' : '') + curItem.net.toFixed(2) + '\\%$', col: C.fut }
      ];
      for (var s = 0; s < 3; s++) {
        var sy = ly + 50 + s * 64;
        ctx.fillStyle = 'rgba(148,163,184,0.06)';
        ctx.beginPath(); ctx.roundRect(lx + 12, sy, lw - 24, 52, 6); ctx.fill();
        ctx.fillStyle = C.muted;
        ctx.font = '10.5px ' + SANS;
        ctx.fillText(steps[s].title, lx + 20, sy + 18);
        mathText(ctx, steps[s].expr, lx + 20, sy + 38, { size: 11.5, color: steps[s].col, align: 'left', weight: 'bold' });
      }
      ctx.restore();

      // Right Panel: Grouped bars for R^gross, -C^total, R^net
      var rx0 = lx + lw + 34, rw = W - rx0 - 28, ry0 = 64, rh = H - 134;
      var yZero = ry0 + rh * 0.48;
      drawGrid(ctx, rx0, ry0, rw, rh, 3, 4);
      ctx.strokeStyle = 'rgba(148,163,184,0.32)';
      ctx.beginPath(); ctx.moveTo(rx0, yZero); ctx.lineTo(rx0 + rw, yZero); ctx.stroke();

      var eqNow = curItem.eq;
      ctx.fillStyle = C.model;
      ctx.font = 'bold 16px ' + MONO;
      ctx.textAlign = 'right';
      ctx.fillText(eqNow.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' 元', rx0 + rw, 36);
      ctx.fillStyle = C.muted;
      ctx.font = '11px ' + SANS;
      ctx.textAlign = 'left';
      ctx.fillText(isReal ? '真实台账 (2024-10)' : '教材三日算例', rx0, 36);

      // Legend for gross vs cost vs net
      mathText(ctx, '粗柱: $R^{\\text{gross}}$ 毛收益   黄块: $C^{\\text{total}}$ 摩擦   细柱: $R^{\\text{net}}$ 净收益', rx0, 54, { size: 10, color: C.muted, align: 'left' });

      var gw = rw / 3;
      for (var d = 0; d < 3; d++) {
        var dp = clamp01((pPass * 3 - d) / 0.75);
        if (dp <= 0) continue;
        var it = items[d];
        var g = it.gross;
        var nVal = it.net;
        var bhG = (Math.abs(g) / 2.2) * (rh * 0.46) * dp;
        var bhN = (Math.abs(nVal) / 2.2) * (rh * 0.46) * dp;
        var gx = rx0 + d * gw + gw * 0.14;
        var bw = gw * 0.30;
        var nx = gx + bw + 6;

        // Gross bar
        ctx.fillStyle = g >= 0 ? 'rgba(239,83,80,0.72)' : 'rgba(38,166,154,0.72)';
        ctx.fillRect(gx, g >= 0 ? yZero - bhG : yZero, bw, bhG);

        // Cost notch (amber)
        if (it.costBps > 0) {
          var costH = Math.max(5, (it.costBps / 100 / 2.2) * (rh * 0.46)) * dp;
          ctx.fillStyle = C.spot;
          ctx.fillRect(gx + bw * 0.15, (g >= 0 ? yZero - bhG : yZero + bhG) - costH / 2, bw * 0.7, costH);
        }

        // Net bar
        ctx.fillStyle = nVal >= 0 ? C.up : C.down;
        ctx.fillRect(nx, nVal >= 0 ? yZero - bhN : yZero, bw, bhN);

        ctx.fillStyle = C.text;
        ctx.font = '10px ' + MONO;
        ctx.textAlign = 'center';
        ctx.fillText((g >= 0 ? '+' : '') + g.toFixed(2) + '%', gx + bw / 2, g >= 0 ? yZero - bhG - 6 : yZero + bhG + 12);
        ctx.fillStyle = C.fut;
        ctx.fillText((nVal >= 0 ? '+' : '') + nVal.toFixed(2) + '%', nx + bw / 2, nVal >= 0 ? yZero - bhN - 18 : yZero + bhN + 24);
        if (it.costBps > 0) {
          ctx.fillStyle = C.spot;
          ctx.font = '9.5px ' + MONO;
          ctx.fillText('-' + it.costBps.toFixed(2) + 'bps', gx + bw + 3, yZero + (g >= 0 ? 12 : -6));
        }

        ctx.fillStyle = C.muted;
        ctx.font = '10.5px ' + MONO;
        ctx.fillText(it.date, rx0 + d * gw + gw * 0.5, ry0 + rh + 18);
      }

      mathText(ctx, '$R^{\\text{net}} = R^{\\text{gross}} - C^{\\text{total}}$', rx0 + rw * 0.5, H - 40, { size: 12, color: C.text, align: 'center', weight: 'bold' });
      cam.reset(ctx);
    });
  }

  // =========================================================================
  // Scene 42 (#w-cscv-pbo-shuffle): 过拟合概率检验 (缺口替代画法：比例条)
  // =========================================================================
  function initCscvPboShuffle(el) {
    createCinemaScene(el, '过拟合概率检验', 8.5, 380, function (ctx, viewW, viewH, t, dur, st, setSub) {
      var W = 760, H = 380;
      var pL = 52, pR = 40, pT = 26, pB = 48;
      var pw = W - pL - pR;

      var cam = applyCam(ctx, viewW, viewH, W, H, [
        { p: 0.00, cx: 380, cy: 190, zoom: 1.00 },
        { p: 1.00, cx: 380, cy: 190, zoom: 1.00 }
      ], clamp01(t / dur));
      cam.apply(ctx);

      if (t < 2.0) setSub('在切分 $(B_1, B_3)$ 中，策略 B 样本内第一（$1.35$）但样本外垫底（$-0.25$）$\\to$ 过拟合！');
      else if (t < 5.5) setSub('用 $C(4,2)=6$ 种样本内外切分交叉检验策略 A 与策略 B 是否发生样本外反转。');
      else setSub('扩展到 $16$ 块共 $12,870$ 次切分：过拟合概率 $\\text{PBO}=0.3571<0.50$，夏普置信度 $\\text{DSR}=0.6959>0.50$。');

      var pBlocks = easeOutCubic(seg(t, 0.0, 1.5));
      var pSplits = seg(t, 2.0, 5.6);
      var pFinal = easeInOutCubic(seg(t, 5.6, 8.2));

      // Default Frame 1 shows split [0, 2] = (B1, B3) vs (B2, B4) so 策略 A vs 策略 B match!
      var splits = [[0, 2], [0, 1], [0, 3], [1, 2], [1, 3], [2, 3]];
      var sIdx = t < 2.0 ? 0 : Math.min(5, Math.floor(pSplits * 6));
      var curSplit = splits[sIdx];
      var bw = (pw - 36) / 4;
      for (var b = 0; b < 4; b++) {
        var bx = pL + b * (bw + 12);
        var isIS = (b === curSplit[0] || b === curSplit[1]);
        ctx.save();
        ctx.globalAlpha = Math.max(0.5, pBlocks);
        ctx.fillStyle = isIS ? 'rgba(247,183,49,0.22)' : 'rgba(56,189,248,0.10)';
        ctx.strokeStyle = isIS ? C.spot : 'rgba(56,189,248,0.35)';
        ctx.beginPath(); ctx.roundRect(bx, pT, bw, 46, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = isIS ? C.spot : C.fut;
        ctx.font = 'bold 12px ' + MONO;
        ctx.textAlign = 'center';
        ctx.fillText('B' + (b + 1) + (isIS ? ' (样本内 IS)' : ' (样本外 OOS)'), bx + bw / 2, pT + 27);
        ctx.restore();
      }

      // Competing strategies A vs B comparison panel (always visible in Frame 1 & 2)
      var cy0 = pT + 62;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.strokeStyle = 'rgba(148,163,184,0.18)';
      ctx.beginPath(); ctx.roundRect(pL, cy0, pw, 86, 8); ctx.fill(); ctx.stroke();

      var isOverfitSplit = (sIdx === 0 || sIdx === 4);
      var aIS = 0.85, aOOS = 0.72;
      var bIS = isOverfitSplit ? 1.35 : 0.92;
      var bOOS = isOverfitSplit ? -0.25 : 0.61;

      function drawStratRow(ry, name, isVal, oosVal, col, tag) {
        ctx.fillStyle = col;
        ctx.font = 'bold 12px ' + SANS;
        ctx.textAlign = 'left';
        ctx.fillText(name, pL + 14, ry + 4);

        var barX = pL + 95;
        ctx.fillStyle = C.spot;
        ctx.fillRect(barX, ry - 9, Math.max(8, isVal * 90), 12);
        mathText(ctx, '样本内 $\\text{SR}=' + isVal.toFixed(2) + '$', barX + 135, ry + 2, { size: 10.5, color: C.spot, align: 'left' });

        var oosX = pL + pw * 0.50;
        ctx.fillStyle = oosVal >= 0 ? C.down : C.up;
        ctx.fillRect(oosX, ry - 9, Math.max(8, Math.abs(oosVal) * 90), 12);
        mathText(ctx, '样本外 $\\text{SR}=' + oosVal.toFixed(2) + '$  ' + tag, oosX + 85, ry + 2, { size: 10.5, color: oosVal >= 0 ? C.down : C.up, align: 'left', weight: 'bold' });
      }

      drawStratRow(cy0 + 28, '策略 A', aIS, aOOS, C.down, '(稳健)');
      drawStratRow(cy0 + 62, '策略 B', bIS, bOOS, isOverfitSplit ? C.up : C.text, isOverfitSplit ? '→ 过拟合!' : '(正常)');
      ctx.restore();

      if (t >= 1.8) {
        var my = cy0 + 106;
        var cumOverfit = sIdx >= 4 ? 2 : 1;
        mathText(ctx, '切分 ' + (sIdx + 1) + ' / 6：$(B_' + (curSplit[0] + 1) + ',B_' + (curSplit[1] + 1) + ')$  累计过拟合 $\\text{PBO} = ' + cumOverfit + ' / 6$', pL, my, { size: 11.5, color: isOverfitSplit ? C.up : C.text, align: 'left' });
      }

      if (pFinal > 0) {
        var by = H - 134;
        var splitsTotal = Math.round(12870 * easeOutQuart(pFinal));
        var overfitTotal = Math.round(4596 * easeOutQuart(pFinal));
        mathText(ctx, '$16$ 块 $\\cdot\\; C(16,8) = ' + splitsTotal.toLocaleString('en-US') + '$ 次切分（过拟合 ' + overfitTotal.toLocaleString('en-US') + ' 次）：', pL, by, { size: 12.5, color: C.text, align: 'left', weight: 'bold' });

        var barY = by + 16, barH = 26;
        var pboW = pw * 0.3571 * pFinal;
        ctx.fillStyle = C.up;
        ctx.fillRect(pL, barY, pboW, barH);
        ctx.fillStyle = 'rgba(38,166,154,0.35)';
        ctx.fillRect(pL + pboW, barY, pw * pFinal - pboW, barH);

        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = C.thresh;
        ctx.beginPath(); ctx.moveTo(pL + pw * 0.5, barY - 6); ctx.lineTo(pL + pw * 0.5, barY + barH + 6); ctx.stroke();
        ctx.setLineDash([]);

        mathText(ctx, '过拟合概率 $\\text{PBO} = 0.3571 < 0.50$ (通过)', pL, barY + barH + 20, { size: 11, color: C.model, align: 'left', weight: 'bold' });
        mathText(ctx, '夏普置信度 $\\text{DSR} = 0.6959 > 0.50$', pL + pw, barY + barH + 20, { size: 11, color: C.down, align: 'right', weight: 'bold' });
      }
      cam.reset(ctx);
    });
  }

  // =========================================================================
  // Scene 43 (#w-backtest-replay): 八年全周期回放 (440px)
  // =========================================================================
  function initBacktestReplay(el, data) {
    var bt = (data && data.backtest_replay_real) || {};
    var spot = bt.nav_spot || [];
    var model = bt.nav_model || [];
    var xFut = bt.x_fut || [];
    var xPut = bt.x_put || [];
    var margin = bt.margin_pct || [];
    var oosIdx = bt.oos_start_sampled_idx || 387;
    if (!spot.length) {
      for (var i = 0; i < 100; i++) {
        spot.push(1 + i * 0.005);
        model.push(1 + i * 0.009);
        xFut.push(i === 20 || i === 50 ? -0.45 : 0);
        xPut.push(i === 20 || i === 50 ? 0.30 : 0);
        margin.push(i === 20 || i === 50 ? 7.4 : 0.4);
      }
      oosIdx = 74;
    }
    var n = spot.length;

    createCinemaScene(el, '八年全周期回放', 8.5, 440, function (ctx, viewW, viewH, t, dur, st, setSub) {
      var W = 760, H = 440;
      var pL = 54, pR = 115, pT = 26, pB = 50;
      var pw = W - pL - pR;
      var navH = 192, ribH = 76, marH = 50;
      var navY0 = pT, ribY0 = navY0 + navH + 16, marY0 = ribY0 + ribH + 14;

      if (t < 1.0) setSub('2018 至 2026 年全周期回放：黄线为 510880 裸持，白线为动态对冲组合。');
      else if (t < 7.0) setSub('平时仓位近乎休眠（均值保证金 $0.76\\%$），仅在 2018、2020、2024 暴跌时精准出击。');
      else setSub('全样本年化 $5.74\\% \\to +8.73\\%$（$\\text{SR}\\,0.614$，成本 $0.28\\%$），样本外 $538$ 日 $\\text{SR}\\,0.887$。');

      var pSweep = easeInOutCubic(seg(t, 1.0, 7.0));
      var pOOS = easeOutCubic(seg(t, 7.0, 8.2));
      var lim = t < 1.0 ? n : Math.max(2, Math.floor(n * pSweep));

      function mapX(i) { return pL + (i / (n - 1)) * pw; }
      function mapNavY(v) { return navY0 + navH - ((v - 0.75) / 1.35) * navH; }

      var cam = applyCam(ctx, viewW, viewH, W, H, [
        { p: 0.00, cx: 380, cy: 220, zoom: 1.00 },
        { p: 1.00, cx: 380, cy: 220, zoom: 1.00 }
      ], clamp01(t / dur));
      cam.apply(ctx);

      drawGrid(ctx, pL, navY0, pw, navH, 8, 4);

      // Legend on top-left of main nav chart
      ctx.fillStyle = C.model;
      ctx.fillRect(pL + 8, navY0 + 10, 14, 3);
      ctx.font = 'bold 10.5px ' + SANS;
      ctx.textAlign = 'left';
      ctx.fillText('白色：动态对冲组合 1.94亿', pL + 26, navY0 + 15);
      ctx.fillStyle = C.spot;
      ctx.fillRect(pL + 8, navY0 + 26, 14, 3);
      ctx.fillText('黄色：510880 裸持 1.53亿', pL + 26, navY0 + 31);

      // Y-axis ticks on nav chart
      ctx.fillStyle = C.muted;
      ctx.font = '10px ' + MONO;
      ctx.textAlign = 'right';
      [0.8, 1.2, 1.6, 2.0].forEach(function (nv) {
        ctx.fillText(nv.toFixed(1) + '亿', pL - 6, mapNavY(nv) + 3);
      });

      // X-axis year ticks (2018..2026)
      var years = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
      ctx.fillStyle = C.muted;
      ctx.font = '10px ' + MONO;
      ctx.textAlign = 'center';
      for (var yi = 0; yi < years.length; yi++) {
        var yx = pL + (yi / (years.length - 1)) * pw;
        ctx.fillText(String(years[yi]), yx, marY0 + marH + 14);
      }

      if (pOOS > 0) {
        var ox = mapX(oosIdx);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.06 * pOOS) + ')';
        ctx.fillRect(ox, navY0, pL + pw - ox, navH + ribH + marH + 30);
        ctx.fillStyle = C.thresh;
        ctx.font = '11px ' + SANS;
        ctx.textAlign = 'left';
        ctx.fillText('样本外 538 日', ox + 6, navY0 + 16);
      }

      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = C.spot; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var i = 0; i < n; i++) {
        if (i === 0) ctx.moveTo(mapX(i), mapNavY(spot[i])); else ctx.lineTo(mapX(i), mapNavY(spot[i]));
      }
      ctx.stroke();
      ctx.strokeStyle = C.model; ctx.lineWidth = 2;
      ctx.beginPath();
      for (var j = 0; j < n; j++) {
        if (j === 0) ctx.moveTo(mapX(j), mapNavY(model[j])); else ctx.lineTo(mapX(j), mapNavY(model[j]));
      }
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = C.spot; ctx.lineWidth = 2;
      ctx.beginPath();
      for (var a = 0; a < lim; a++) {
        if (a === 0) ctx.moveTo(mapX(a), mapNavY(spot[a])); else ctx.lineTo(mapX(a), mapNavY(spot[a]));
      }
      ctx.stroke();

      ctx.save();
      ctx.strokeStyle = C.model; ctx.lineWidth = 2.5;
      ctx.shadowColor = 'rgba(247,183,49,0.5)'; ctx.shadowBlur = 6;
      ctx.beginPath();
      for (var b = 0; b < lim; b++) {
        if (b === 0) ctx.moveTo(mapX(b), mapNavY(model[b])); else ctx.lineTo(mapX(b), mapNavY(model[b]));
      }
      ctx.stroke();
      ctx.restore();

      var ribMid = ribY0 + ribH * 0.50;
      var ribScale = ribH * 0.45;
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.beginPath(); ctx.moveTo(pL, ribMid); ctx.lineTo(pL + pw, ribMid); ctx.stroke();
      var barW = Math.max(1.2, pw / n);
      for (var k = 0; k < lim; k++) {
        var fx = mapX(k);
        if (xPut[k] > 0.005) {
          ctx.fillStyle = C.put;
          ctx.fillRect(fx, ribMid - xPut[k] * ribScale, barW, xPut[k] * ribScale);
        }
        if (xFut[k] < -0.005) {
          ctx.fillStyle = C.fut;
          ctx.fillRect(fx, ribMid, barW, Math.abs(xFut[k]) * ribScale);
        }
      }
      // Y-axis ticks for x_put (0..1.0) and x_fut (-1.0..0)
      ctx.fillStyle = C.muted;
      ctx.font = '9.5px ' + MONO;
      ctx.textAlign = 'right';
      ctx.fillText('+1.0', pL - 6, ribMid - ribScale + 4);
      ctx.fillText('0.0', pL - 6, ribMid + 3);
      ctx.fillText('-1.0', pL - 6, ribMid + ribScale);
      mathText(ctx, '$x_{\\text{put}}$', pL - 28, ribY0 + 14, { size: 10, color: C.put, align: 'right' });
      mathText(ctx, '$x_{\\text{fut}}$', pL - 28, ribY0 + ribH - 8, { size: 10, color: C.fut, align: 'right' });

      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.thresh;
      ctx.beginPath(); ctx.moveTo(pL, marY0 + 4); ctx.lineTo(pL + pw, marY0 + 4); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.muted;
      ctx.font = '10px ' + MONO;
      ctx.textAlign = 'right';
      ctx.fillText('30%', pL - 6, marY0 + 8);
      ctx.fillText('0%', pL - 6, marY0 + marH);
      ctx.textAlign = 'left';
      ctx.fillText('保证金上限 30%', pL + 4, marY0 + 16);
      ctx.strokeStyle = C.fut; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var m = 0; m < lim; m++) {
        var my = marY0 + marH - (Math.min(margin[m], 30) / 30) * marH;
        if (m === 0) ctx.moveTo(mapX(m), my); else ctx.lineTo(mapX(m), my);
      }
      ctx.stroke();

      if (t >= 1.0 && t < 7.0) {
        var px = mapX(lim - 1);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.moveTo(px, navY0); ctx.lineTo(px, marY0 + marH); ctx.stroke();
      }

      ctx.fillStyle = C.model;
      ctx.font = 'bold 13px ' + MONO;
      ctx.textAlign = 'left';
      ctx.fillText('1.94 亿', pL + pw + 10, mapNavY(1.94));
      ctx.fillStyle = C.spot;
      ctx.fillText('1.53 亿', pL + pw + 10, mapNavY(1.53));
      mathText(ctx, '年化 $+8.73\\%$', pL + pw + 8, navY0 + navH - 14, { size: 11, color: C.model, align: 'left' });
      mathText(ctx, '$\\text{SR}\\,0.614\\;(\\text{OOS}\\,0.887)$', pL + pw + 8, navY0 + navH + 2, { size: 10, color: C.spot, align: 'left' });
      cam.reset(ctx);
    });
  }

  global.initWidgetsCh3Ch5 = function (data) {
    var d = data || global.ATLAS_DATA || {};
    initConvexMarble(document.getElementById('w-convex-marble'));
    initCvarLaser(document.getElementById('w-cvar-laser'), d);
    initT6RollCoupling(document.getElementById('w-t6-roll-coupling'));
    initKktHysteresis(document.getElementById('w-kkt-hysteresis'));
    initVssUmbrella(document.getElementById('w-vss-umbrella'));
    initMtmLedger3Day(document.getElementById('w-mtm-ledger-3day'), d);
    initCscvPboShuffle(document.getElementById('w-cscv-pbo-shuffle'));
    initBacktestReplay(document.getElementById('w-backtest-replay'), d);
  };
})(typeof window !== 'undefined' ? window : this);
