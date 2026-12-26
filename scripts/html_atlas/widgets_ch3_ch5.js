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
  // Scene 29 (#w-convex-marble): 碗与搓衣板
  // =========================================================================
  function initConvexMarble(el) {
    function fBowl(x) { return 0.52 * x * x; }
    function fWash(x) { return 0.22 * x * x + 0.24 * (1 - Math.cos(6.5 * x)); }

    createCinemaScene(el, '碗与搓衣板', 8.0, 380, function (ctx, W, H, t, dur, st, setSub) {
      var halfW = W * 0.5;
      var pL = 36, pR = 24, pT = 36, pB = 56;
      var pw = halfW - pL - pR, ph = H - pT - pB;

      if (t < 2.2) setSub('左侧是光滑的凸优化碗，右侧是布满坑洼的非凸搓衣板。');
      else if (t < 5.6) setSub('从 4 个不同起点同时放手：凸碗里的弹珠全部滚向唯一谷底，非凸则各自卡死。');
      else setSub('凸函数任意两点连线永远在曲线上方，保证局部最优即全局最优。');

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
        ctx.fillText(isLeft ? '凸优化碗：唯一全局谷底' : '非凸搓衣板：局部陷阱', ox + pw / 2, pT + ph + 20);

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

    var ctrl = createCinemaScene(el, 'CVaR 激光切片', 9.5, 380, function (ctx, W, H, t, dur, st, setSub) {
      var pL = 52, pR = 36, pT = 26, pB = 62;
      var pw = W - pL - pR, ph = H - pT - pB;

      var manualEta = st.custom.manual ? st.custom.eta : null;
      var use300 = !st.custom.manual && t >= 7.0;
      var losses = use300 ? real : toy;
      var n = losses.length;

      if (manualEta !== null) {
        setSub('拖动门槛 $\\eta = ' + manualEta.toFixed(1) + '\\%$：谷底斜率 $1-k=0$ 处正好锁定 $\\text{VaR}$ 与 $\\text{CVaR}$。');
      } else if (t < 2.0) {
        setSub('20 个情景的损失柱从左到右排列，白色激光 $\\eta$ 线开始向右扫描。');
      } else if (t < 7.0) {
        setSub('激光切出尾部超额部分并叠加成凸函数 $F(\\eta)$，斜率 $1-k=0$ 锁定 $\\text{VaR}=9\\%$、$\\text{CVaR}=12\\%$。');
      } else {
        setSub('扩展到 $300$ 真实情景：激光停在 $\\text{VaR}_{95}=17.30\\%$，尾部 $15$ 根松弛量 $z_s$ 均值即 $23.99\\%$。');
      }

      var topH = use300 ? 0 : ph * 0.34;
      var barY0 = pT + topH + (use300 ? 0 : 18);
      var barH = ph - topH - (use300 ? 0 : 18);
      var yZero = barY0 + barH * 0.72;
      var scaleY = use300 ? (barH * 0.68) / 38 : (barH * 0.65) / 13;

      drawGrid(ctx, pL, barY0, pw, barH, 5, 3);
      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.beginPath(); ctx.moveTo(pL, yZero); ctx.lineTo(pL + pw, yZero); ctx.stroke();

      var eta = 17.30;
      if (manualEta !== null) eta = manualEta;
      else if (t < 2.0) eta = lerp(-4, 6, easeOutCubic(seg(t, 0.5, 2.0)));
      else if (t < 5.5) {
        var stops = [6, 7, 9, 10, 12];
        var idx = Math.min(4, Math.floor(seg(t, 2.0, 5.5) * 5));
        eta = stops[idx];
      } else if (t < 7.0) eta = 9;
      else eta = 17.30;

      var etaY = yZero - eta * scaleY;
      var bw = Math.max(1.2, pw / n - (use300 ? 0 : 3));

      for (var i = 0; i < n; i++) {
        var v = losses[i];
        var bx = pL + (i / n) * pw;
        var h = Math.abs(v) * scaleY;
        ctx.fillStyle = v < 0 ? C.up : (v > eta ? C.down : 'rgba(38,166,154,0.45)');
        if (v < 0) ctx.fillRect(bx, yZero, bw, h);
        else {
          ctx.fillRect(bx, yZero - h, bw, h);
          if (v > eta) {
            ctx.fillStyle = C.thresh;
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
      mathText(ctx, '$\\eta = ' + eta.toFixed(use300 ? 2 : 1) + '\\%$', pL + 8, etaY - 10, { size: 11, color: C.thresh, align: 'left', weight: 'bold' });
      ctx.restore();

      if (!use300) {
        function calcF(e) {
          var sum = 0, k = 0;
          for (var j = 0; j < toy.length; j++) {
            if (toy[j] > e) { sum += (toy[j] - e); k++; }
          }
          return { F: (e + sum / (0.05 * 20)) / 100, k: k };
        }
        function mapEX(e) { return pL + ((e + 4) / 18) * pw; }
        function mapFY(f) { return pT + topH - ((f - 0.10) / 0.22) * topH; }

        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (var e = -4; e <= 14; e += 0.5) {
          var res = calcF(e);
          var fx = mapEX(e), fy = mapFY(res.F);
          if (e === -4) ctx.moveTo(fx, fy); else ctx.lineTo(fx, fy);
        }
        ctx.stroke();

        var cur = calcF(eta);
        var cx = mapEX(eta), cy = mapFY(cur.F);
        ctx.fillStyle = C.spot;
        ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
        mathText(ctx, '$F(\\eta)=' + cur.F.toFixed(2) + '$  斜率 $1-k=' + (1 - cur.k) + '$' + (cur.k === 1 ? ' ($\\text{VaR}=9\\%,\\,\\text{CVaR}=12\\%$)' : ''), pL + 6, pT + 14, { size: 11, color: C.spot, align: 'left', weight: 'bold' });
      } else {
        var pRoll = easeOutQuart(seg(t, 7.2, 9.0));
        mathText(ctx, '$\\text{VaR}_{95}=17.30\\%$   $\\text{CVaR}_{95}=' + (23.99 * pRoll).toFixed(2) + '\\%$', pL + 6, pT + 18, { size: 12, color: C.down, align: 'left', weight: 'bold' });
      }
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
    createCinemaScene(el, 'T-6 短视的双倍费', 9.0, 380, function (ctx, W, H, t, dur, st, setSub) {
      var pL = 56, pR = 40, pT = 36, pB = 50;
      var pw = W - pL - pR, ph = H - pT - pB;

      if (t < 2.0) setSub('日历来到换月前一天 $T-6$：5 日短视探照灯只看眼前，10 日长灯能照到 $T-5$ 闸门。');
      else if (t < 4.5) setSub('短视单期在 $T-6$ 建仓付 $1.15\\text{ bps}$，次日 $T-5$ 被迫平仓再付 $1.15\\text{ bps}$，共 $2.30\\text{ bps}$。');
      else if (t < 7.0) setSub('两期前瞻优化器（$w_{10d}=0.75$）提前看到展期归零，直接跳过无效建仓，仅付一次 $1.15\\text{ bps}$。');
      else setSub('跨期耦合方程 $x_2 = (1-r)\\odot x_1 + u^+ - u^-$ 自动在换月格 $r=1$ 处清零旧仓。');

      var pCal = easeOutCubic(seg(t, 0.0, 1.8));
      var pMyopic = easeOutCubic(seg(t, 2.0, 4.4));
      var pTwo = easeOutCubic(seg(t, 4.5, 7.0));
      var pGate = easeOutCubic(seg(t, 7.0, 8.6));

      var yCal = pT + ph * 0.58;
      var xT6 = pL + pw * 0.28, xT5 = pL + pw * 0.58;

      ctx.save();
      ctx.globalAlpha = pCal;
      ctx.strokeStyle = 'rgba(148,163,184,0.45)';
      ctx.strokeRect(xT6 - 42, yCal - 22, 84, 44);
      ctx.strokeStyle = C.thresh;
      ctx.lineWidth = 2;
      ctx.strokeRect(xT5 - 42, yCal - 22, 84, 44);
      mathText(ctx, '$T-6$', xT6, yCal + 4, { size: 12, color: C.text, align: 'center', weight: 'bold' });
      mathText(ctx, '$T-5$ 换月', xT5, yCal + 4, { size: 12, color: C.text, align: 'center', weight: 'bold' });
      ctx.restore();

      if (pCal > 0.4) {
        ctx.fillStyle = 'rgba(56,189,248,0.12)';
        ctx.beginPath();
        ctx.moveTo(xT6, pT + 42);
        ctx.lineTo(xT6 - 38, yCal - 22);
        ctx.lineTo(xT6 + 38, yCal - 22);
        ctx.closePath();
        ctx.fill();

        if (pTwo > 0) {
          ctx.fillStyle = 'rgba(247,183,49,' + (0.14 * pTwo) + ')';
          ctx.beginPath();
          ctx.moveTo(xT6 + 40, pT + 42);
          ctx.lineTo(xT6 - 42, yCal - 22);
          ctx.lineTo(xT5 + 95, yCal - 22);
          ctx.closePath();
          ctx.fill();
        }
      }

      if (pMyopic > 0) {
        ctx.save();
        ctx.globalAlpha = t >= 4.5 ? 0.65 : pMyopic;
        mathText(ctx, '短视单期: $1.15 + 1.15 = 2.30\\text{ bps}$', xT6 + 60, yCal + 48, { size: 12, color: C.up, align: 'center', weight: 'bold' });
        ctx.restore();
      }

      if (pTwo > 0) {
        ctx.save();
        ctx.globalAlpha = pTwo;
        mathText(ctx, '两期前瞻 ($w_{10d}=0.75$): 仅付 $1.15\\text{ bps}$', xT5 + 20, yCal + 76, { size: 12, color: C.spot, align: 'center', weight: 'bold' });
        ctx.restore();
      }

      if (pGate > 0) {
        ctx.save();
        ctx.globalAlpha = pGate;
        mathText(ctx, '$x_2 = (1 - r) \\odot x_1 + u^+ - u^-$  (展期格 $r=1$ 归零)', W / 2, pT + 14, { size: 12, color: C.text, align: 'center' });
        ctx.restore();
      }
    });
  }

  // =========================================================================
  // Scene 36 (#w-kkt-hysteresis): 静摩擦与滞回带 (白名单 g 向量拖动)
  // =========================================================================
  function initKktHysteresis(el) {
    var ctrl = createCinemaScene(el, '静摩擦与滞回带', 9.5, 380, function (ctx, W, H, t, dur, st, setSub) {
      var leftW = W * 0.44;
      var cx = leftW * 0.50, cy = H * 0.50, R = Math.min(leftW * 0.32, 88);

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
        setSub('拖动梯度向量 $\\|g\\|_2 = ' + normG.toFixed(4) + '$：' + (active ? '冲出 $\\rho=0.05$ 圆盘，仓位打开！' : '留在圆盘内，仓位锁死在零。'));
      } else if (t < 3.0) {
        setSub('平静期梯度 $\\|g\\|_2 = 0.0180 < \\rho = 0.05$，被静摩擦圆盘完全锁死在零仓位。');
      } else if (t < 4.5) {
        setSub('危机期梯度升至 $\\|g\\|_2 = 0.0720 > 0.05$，冲破圆盘边界，立即开启护航仓位！');
      } else {
        setSub('外层滞回带（退出 $0.03$ / 入场 $0.15$）将抖动的原始信号过滤为干净的阶梯执行轨迹。');
      }

      ctx.strokeStyle = active ? C.spot : C.thresh;
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
      ctx.fillStyle = active ? C.spot : C.thresh;
      ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();

      mathText(ctx, '$\\|g\\|_2 = ' + normG.toFixed(4) + '$' + (active ? '  → 开仓' : '  → 锁零'), cx, 42, { size: 12, color: active ? C.spot : C.text, align: 'center', weight: 'bold' });
      ctx.restore();

      // Right: Act 2 outer hysteresis 6-day sequence
      var rx0 = leftW + 46, rw = W - rx0 - 28, ry0 = 46, rh = H - 104;
      var pAct2 = easeOutCubic(seg(t, 4.5, 9.0));
      if (pAct2 > 0 || st.custom.manualG) {
        var prog = st.custom.manualG ? 1 : pAct2;
        drawGrid(ctx, rx0, ry0, rw, rh, 5, 3);
        function mapDY(v) { return ry0 + rh - (Math.abs(v) / 0.34) * rh; }
        function mapDX(i) { return rx0 + (i / 5) * rw; }

        ctx.save();
        ctx.fillStyle = C.muted;
        ctx.font = '10px ' + MONO;
        ctx.textAlign = 'right';
        [0.00, 0.15, 0.30].forEach(function (tv) { ctx.fillText(tv.toFixed(2), rx0 - 6, mapDY(tv) + 3); });
        ctx.textAlign = 'left';
        ctx.fillText('仓位幅度 |x|', rx0 + 4, ry0 - 8);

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
        var exec = [0.00, -0.22, -0.28, -0.28, -0.06, 0.00];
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
        ctx.restore();
      }
    });

    if (ctrl) {
      var cvs = ctrl.canvas;
      function updateG(e) {
        var rect = cvs.getBoundingClientRect();
        var mx = e.clientX - rect.left, my = e.clientY - rect.top;
        var st = ctrl.state.custom;
        if (!st.scaleG) return;
        st.gx = (mx - st.cx) / st.scaleG;
        st.gy = -(my - st.cy) / st.scaleG;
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
    createCinemaScene(el, '带伞决策的价值', 9.0, 380, function (ctx, W, H, t, dur, st, setSub) {
      var pL = 56, pR = 165, pT = 32, pB = 48;
      var pw = W - pL - pR, ph = H - pT - pB;
      drawGrid(ctx, pL, pT, pw, ph, 5, 4);

      if (t < 2.0) setSub('暴跌情景 $L_1$ 与反弹情景 $L_2$ 构成白色上包络线（最坏情况目标）。');
      else if (t < 4.0) setSub('均值确定性方案未考虑波动，实证损失 $\\text{EEV} = 6.03\\%$。');
      else if (t < 6.5) setSub('两期随机规划（带伞决策）将实证损失降至 $\\text{RP} = 5.87\\%$。');
      else setSub('三级台阶 $\\text{WS}=-0.62\\% < \\text{RP}=5.87\\% < \\text{EEV}=6.03\\%$：$\\text{VSS} = 0.16\\%$。');

      function mapX(x) { return pL + ((x + 1.0) / 1.0) * pw; }
      function mapY(v) { return pT + ph - ((v + 0.09) / 0.22) * ph; }

      function L1(x) { return 0.10 + 0.12 * x; }
      function L2(x) { return -0.08 - 0.10 * x; }
      function J(x) { return Math.max(L1(x), L2(x)) - 0.02 * x; }

      // Axes labels & legend
      ctx.fillStyle = C.muted;
      ctx.font = '10px ' + MONO;
      ctx.textAlign = 'center';
      [-1.0, -0.5, 0.0].forEach(function (xv) { ctx.fillText(xv.toFixed(1), mapX(xv), pT + ph + 14); });
      mathText(ctx, '对冲仓位 $x$', pL + pw / 2, pT + ph + 28, { size: 10, color: C.muted, align: 'center' });
      mathText(ctx, '损失 $J(x)$', pL + 6, pT + 14, { size: 10, color: C.muted, align: 'left' });
      mathText(ctx, '$L_1$ 暴跌  /  $L_2$ 反弹', pL + pw - 6, pT + 14, { size: 10, color: C.text, align: 'right' });

      var pLines = easeOutCubic(seg(t, 0.0, 2.0));
      var pEEV = easeOutCubic(seg(t, 2.0, 4.0));
      var pRP = easeInOutCubic(seg(t, 4.0, 6.0));
      var pLadder = easeOutCubic(seg(t, 7.2, 8.8));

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
        mathText(ctx, '$\\text{EEV}\\,6.03\\%$', mapX(0) - 8, mapY(0.10) - 8, { size: 11, color: C.up, align: 'right', weight: 'bold' });
      }

      if (pRP > 0) {
        var rx = lerp(0, -9 / 11, pRP);
        ctx.fillStyle = C.spot;
        ctx.beginPath(); ctx.arc(mapX(rx), mapY(J(rx)), 6, 0, Math.PI * 2); ctx.fill();
        if (pRP > 0.7) {
          mathText(ctx, '$\\text{RP}\\,5.87\\%\\;(x^*=-0.82)$', mapX(-9 / 11) + 8, mapY(0.0182) + 16, { size: 11, color: C.spot, align: 'left', weight: 'bold' });
        }
      }

      if (pLadder > 0) {
        var lx = W - 138, baseY = pT + ph - 12;
        var bars = [
          { lbl: 'WS', v: -0.62, col: C.fut },
          { lbl: 'RP', v: 5.87, col: C.spot },
          { lbl: 'EEV', v: 6.03, col: C.up }
        ];
        for (var b = 0; b < 3; b++) {
          var absV = Math.max(0.6, Math.abs(bars[b].v));
          var bh = (absV / 7.5) * (ph * 0.65) * pLadder;
          var bx = lx + b * 40;
          ctx.fillStyle = bars[b].col;
          ctx.fillRect(bx, baseY - bh, 26, bh);
          ctx.fillStyle = C.text;
          ctx.font = '10px ' + MONO;
          ctx.textAlign = 'center';
          ctx.fillText(bars[b].v.toFixed(2) + '%', bx + 13, baseY - bh - 6);
          ctx.fillStyle = C.muted;
          ctx.fillText(bars[b].lbl, bx + 13, baseY + 14);
        }
        mathText(ctx, '$\\text{VSS} = 0.16\\%$', lx + 54, pT + 20, { size: 11, color: C.spot, align: 'center', weight: 'bold' });
        mathText(ctx, '2020 年 $= 0.63\\%$', lx + 54, pT + 38, { size: 11, color: C.muted, align: 'center' });
      }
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
      { date: '第 1 日', gross: 0.35, cost: 0.0, eq: 100350000.00 },
      { date: '第 2 日', gross: -2.05, cost: 0.35, eq: 98289312.75 },
      { date: '第 3 日', gross: 0.40, cost: 1.225, eq: 98670429.56 }
    ];

    createCinemaScene(el, '三日盯市台账', 9.0, 380, function (ctx, W, H, t, dur, st, setSub) {
      if (t < 1.5) setSub('每日收盘 15:00 严格按三步顺序结算：先盯市结算、再展期归零、最后调仓扣费。');
      else if (t < 6.0) setSub('教材三日算例：从 $1.00$ 亿起步，逐日扣减调仓与展期成本后净值收于 $98,670,429.56$ 元。');
      else setSub('真实 2024-10-16 至 18 日台账复核：严格满足 $R^{\\text{net}} = R^{\\text{gross}} - C^{\\text{total}}$。');

      var cx = W * 0.20, cy = H * 0.44, R = 64;
      var pClock = easeOutCubic(seg(t, 0.0, 1.5));
      ctx.strokeStyle = 'rgba(148,163,184,0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

      var pCols = [C.spot, C.put, C.fut];
      for (var p = 0; p < 3; p++) {
        var a0 = -Math.PI / 2 + p * (Math.PI * 2 / 3);
        var a1 = a0 + (Math.PI * 2 / 3) * clamp01((pClock - p * 0.3) / 0.4);
        ctx.strokeStyle = pCols[p];
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(cx, cy, R, a0, a1); ctx.stroke();
      }
      ctx.fillStyle = C.text;
      ctx.font = 'bold 14px ' + MONO;
      ctx.textAlign = 'center';
      ctx.fillText('15:00', cx, cy + 5);
      ctx.fillStyle = C.muted;
      ctx.font = '11px ' + SANS;
      ctx.fillText('结算 → 展期 → 调仓', cx, cy + R + 24);

      var isReal = t >= 6.0;
      var pPass = isReal ? easeOutCubic(seg(t, 6.0, 8.8)) : easeOutCubic(seg(t, 1.5, 5.8));
      var rx0 = W * 0.38, rw = W - rx0 - 36, ry0 = 60, rh = H - 132;
      var yZero = ry0 + rh * 0.46;
      drawGrid(ctx, rx0, ry0, rw, rh, 3, 4);
      ctx.strokeStyle = 'rgba(148,163,184,0.3)';
      ctx.beginPath(); ctx.moveTo(rx0, yZero); ctx.lineTo(rx0 + rw, yZero); ctx.stroke();

      var items = isReal ? realDays.map(function (d) {
        return { date: d.date, gross: d.gross_ret_pct, eq: d.end_equity_rmb };
      }) : pass1;

      var activeDay = Math.min(2, Math.floor(pPass * 3));
      var eqNow = items[activeDay].eq;
      ctx.fillStyle = C.model;
      ctx.font = 'bold 16px ' + MONO;
      ctx.textAlign = 'right';
      ctx.fillText(eqNow.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' 元', rx0 + rw, 36);
      ctx.fillStyle = C.muted;
      ctx.font = '11px ' + SANS;
      ctx.textAlign = 'left';
      ctx.fillText(isReal ? '真实台账 (2024-10)' : '教材算例', rx0, 36);

      var gw = rw / 3;
      for (var d = 0; d < 3; d++) {
        var dp = clamp01((pPass * 3 - d) / 0.8);
        if (dp <= 0) continue;
        var g = items[d].gross;
        var bh = (Math.abs(g) / 2.2) * (rh * 0.46) * dp;
        var bx = rx0 + d * gw + gw * 0.25;
        var bw = gw * 0.5;
        ctx.fillStyle = g >= 0 ? C.up : C.down;
        ctx.fillRect(bx, g >= 0 ? yZero - bh : yZero, bw, bh);
        ctx.fillStyle = C.text;
        ctx.font = '11px ' + MONO;
        ctx.textAlign = 'center';
        ctx.fillText((g >= 0 ? '+' : '') + g.toFixed(2) + '%', bx + bw / 2, g >= 0 ? yZero - bh - 6 : yZero + bh + 14);
        ctx.fillStyle = C.muted;
        ctx.fillText(items[d].date, bx + bw / 2, ry0 + rh + 18);
      }

      mathText(ctx, '$R^{\\text{net}} = R^{\\text{gross}} - C^{\\text{total}}$', W * 0.68, H - 42, { size: 12, color: C.text, align: 'center' });
    });
  }

  // =========================================================================
  // Scene 42 (#w-cscv-pbo-shuffle): 过拟合概率检验 (缺口替代画法：比例条)
  // =========================================================================
  function initCscvPboShuffle(el) {
    createCinemaScene(el, '过拟合概率检验', 8.5, 380, function (ctx, W, H, t, dur, st, setSub) {
      var pL = 52, pR = 40, pT = 32, pB = 48;
      var pw = W - pL - pR;

      if (t < 2.0) setSub('将历史切成 4 个时间块，用 $C(4,2)=6$ 种组合交叉检验策略是否过拟合。');
      else if (t < 5.5) setSub('在切分 $(B_1, B_3)$ 中，策略 B 样本内夺冠（$1.35$）却在样本外垫底（$-0.25$），记 1 次过拟合。');
      else setSub('扩展到 $16$ 块共 $12,870$ 次切分：$\\text{PBO}=0.3571 < 0.50$，$\\text{DSR}=0.6959 > 0.50$，通过检验。');

      var pBlocks = easeOutCubic(seg(t, 0.0, 2.0));
      var pSplits = seg(t, 2.0, 5.4);
      var pFinal = easeOutCubic(seg(t, 5.5, 8.2));

      var splits = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
      var sIdx = Math.min(5, Math.floor(pSplits * 6));
      var curSplit = splits[sIdx];
      var bw = (pw - 36) / 4;
      for (var b = 0; b < 4; b++) {
        var bx = pL + b * (bw + 12);
        var isIS = t >= 2.0 && (b === curSplit[0] || b === curSplit[1]);
        ctx.save();
        ctx.globalAlpha = pBlocks;
        ctx.fillStyle = isIS ? 'rgba(247,183,49,0.22)' : 'rgba(255,255,255,0.06)';
        ctx.strokeStyle = isIS ? C.spot : 'rgba(148,163,184,0.25)';
        ctx.beginPath(); ctx.roundRect(bx, pT, bw, 56, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = isIS ? C.spot : C.text;
        ctx.font = 'bold 12px ' + MONO;
        ctx.textAlign = 'center';
        ctx.fillText('块 ' + (b + 1) + (t >= 2.0 ? (isIS ? ' (样本内)' : ' (样本外)') : ''), bx + bw / 2, pT + 32);
        ctx.restore();
      }

      if (t >= 1.5) {
        var my = pT + 86;
        var isFail = t >= 2.0 && sIdx === 1;
        mathText(ctx, isFail ? '切分 $(B_1,B_3)$：B 样本内夺冠 $(1.35)\\to$ 样本外垫底 $(-0.25)$，过拟合 $1/6$' : '切分 $' + (sIdx + 1) + ' / 6$ ：$\\text{PBO} = 1 / 6$', pL, my, { size: 12, color: isFail ? C.down : C.text, align: 'left' });
      }

      if (pFinal > 0) {
        var by = H - 158;
        var splitsTotal = Math.round(12870 * easeOutQuart(pFinal));
        mathText(ctx, '$16$ 块 $\\cdot\\; C(16,8) = ' + splitsTotal.toLocaleString('en-US') + '$ 次切分', pL, by, { size: 13, color: C.text, align: 'left', weight: 'bold' });

        var barY = by + 24, barH = 30;
        var pboW = pw * 0.3571 * pFinal;
        ctx.fillStyle = C.down;
        ctx.fillRect(pL, barY, pboW, barH);
        ctx.fillStyle = 'rgba(248,250,252,0.22)';
        ctx.fillRect(pL + pboW, barY, pw * pFinal - pboW, barH);

        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = C.thresh;
        ctx.beginPath(); ctx.moveTo(pL + pw * 0.5, barY - 8); ctx.lineTo(pL + pw * 0.5, barY + barH + 8); ctx.stroke();
        ctx.setLineDash([]);

        mathText(ctx, '$\\text{PBO} = 0.3571 < 0.50$', pL, barY + barH + 22, { size: 12, color: C.model, align: 'left', weight: 'bold' });
        mathText(ctx, '$\\text{DSR} = 0.6959 > 0.50$', pL + pw, barY + barH + 22, { size: 12, color: C.model, align: 'right', weight: 'bold' });
      }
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

    createCinemaScene(el, '八年全周期回放', 8.5, 440, function (ctx, W, H, t, dur, st, setSub) {
      var pL = 52, pR = 115, pT = 26, pB = 46;
      var pw = W - pL - pR;
      var navH = 198, ribH = 78, marH = 52;
      var navY0 = pT, ribY0 = navY0 + navH + 16, marY0 = ribY0 + ribH + 14;

      if (t < 1.0) setSub('2018 至 2026 年全周期回放：金线为 510880 现货，白线为护航组合。');
      else if (t < 7.0) setSub('平时仓位近乎休眠（均值保证金 $0.76\\%$），仅在 2018、2020、2024 暴跌时精准出击。');
      else setSub('全样本年化 $5.74\\% \\to +8.73\\%$（$\\text{SR}\\,0.614$，成本 $0.28\\%$），样本外 $538$ 日 $\\text{SR}\\,0.887$。');

      var pSweep = easeInOutCubic(seg(t, 1.0, 7.0));
      var pOOS = easeOutCubic(seg(t, 7.0, 8.2));
      var lim = t < 1.0 ? n : Math.max(2, Math.floor(n * pSweep));

      function mapX(i) { return pL + (i / (n - 1)) * pw; }
      function mapNavY(v) { return navY0 + navH - ((v - 0.75) / 1.35) * navH; }

      drawGrid(ctx, pL, navY0, pw, navH, 8, 4);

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

      var ribMid = ribY0 + ribH * 0.45;
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.beginPath(); ctx.moveTo(pL, ribMid); ctx.lineTo(pL + pw, ribMid); ctx.stroke();
      var barW = Math.max(1.2, pw / n);
      for (var k = 0; k < lim; k++) {
        var fx = mapX(k);
        if (xPut[k] > 0.005) {
          ctx.fillStyle = C.put;
          ctx.fillRect(fx, ribMid - xPut[k] * (ribH * 0.8), barW, xPut[k] * (ribH * 0.8));
        }
        if (xFut[k] < -0.005) {
          ctx.fillStyle = C.fut;
          ctx.fillRect(fx, ribMid, barW, Math.abs(xFut[k]) * (ribH * 0.8));
        }
      }
      mathText(ctx, '$x_{\\text{put}}$', pL - 6, ribY0 + 14, { size: 10, color: C.put, align: 'right' });
      mathText(ctx, '$x_{\\text{fut}}$', pL - 6, ribY0 + ribH - 8, { size: 10, color: C.fut, align: 'right' });

      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.thresh;
      ctx.beginPath(); ctx.moveTo(pL, marY0 + 4); ctx.lineTo(pL + pw, marY0 + 4); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.muted;
      ctx.font = '10px ' + MONO;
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
