/**
 * Documentary Canvas Widgets for Chapter 2B (Paired FHS, Deep-ITM IV & Batch BS Repricing)
 * Exposes: window.initWidgetsCh2Fhs(data)
 *
 * Scenes (matching documentary_screenplay.md):
 *  - Scene 26 (#w-fhs-pipeline-6scen) : 六情景生成管线 (440px, continuous 5-shot tracking camera + σ̂ slider)
 *  - Scene 27 (#w-deep-itm-iv)        : 深度实值的波动率 (141% vs 88% Multiplicative Extrapolation)
 *  - Scene 28 (#w-bs-repricing-matrix): 情景变成矩阵 (300×6 Repricing Matrix [h1, Σ1fut, Σ1put, h2, Σ2fut, Σ2put])
 */
(function (global) {
  'use strict';

  var C = {
    bg: '#0b0f19',
    gold: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    ref: '#7dd3fc',
    put: '#c084fc',
    ivory: '#f8fafc',
    whiteDash: 'rgba(255,255,255,0.85)',
    grid: 'rgba(148,163,184,0.08)',
    muted: '#64748b',
    title: '#94a3b8',
    num: '#e2e8f0'
  };

  var FONT_UI = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif';
  var FONT_MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

  function ensureStoryBus() {
    if (!global.STORY_BUS || typeof global.STORY_BUS.on !== 'function') {
      var listeners = {};
      var state = { sigma_hat: 0.104505 };
      global.STORY_BUS = {
        state: state,
        on: function (ev, fn) {
          if (!listeners[ev]) listeners[ev] = [];
          listeners[ev].push(fn);
          if (Object.prototype.hasOwnProperty.call(state, ev)) {
            try { fn(state[ev]); } catch (e) {}
          }
          return function () {
            listeners[ev] = (listeners[ev] || []).filter(function (f) { return f !== fn; });
          };
        },
        emit: function (ev, val) {
          state[ev] = val;
          var list = listeners[ev] || [];
          for (var i = 0; i < list.length; i++) {
            try { list[i](val); } catch (e) {}
          }
        },
        get: function (ev) { return state[ev]; }
      };
    }
    return global.STORY_BUS;
  }

  var STYLE_DONE = false;
  function injectStyles() {
    if (STYLE_DONE || typeof document === 'undefined') return;
    STYLE_DONE = true;
    if (document.getElementById('c2v-cinema-styles')) return;
    var st = document.createElement('style');
    st.id = 'c2f-cinema-styles';
    st.textContent = [
      '.c2-scene{margin:28px 0;font-family:' + FONT_UI + ';box-sizing:border-box;}',
      '.c2-scene *{box-sizing:border-box;}',
      '.c2-title{font-size:13px;color:#94a3b8;margin:0 0 8px 2px;font-weight:500;letter-spacing:0.2px;}',
      '.c2-stage{position:relative;width:100%;background:#0b0f19;border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,0.03),inset 0 1px 0 rgba(255,255,255,0.03);}',
      '.c2-stage canvas{display:block;width:100%;}',
      '.c2-ghost-btn{position:absolute;top:10px;right:10px;width:28px;height:28px;border-radius:7px;border:none;background:rgba(15,23,42,0.55);color:#e2e8f0;font-size:13px;line-height:28px;text-align:center;padding:0;cursor:pointer;opacity:0.35;transition:opacity .18s ease,background .18s ease;z-index:4;user-select:none;}',
      '.c2-ghost-btn:hover{opacity:1;background:rgba(30,41,59,0.85);}',
      '.c2-slider-dock{position:absolute;left:48px;right:32px;bottom:34px;height:20px;display:flex;align-items:center;gap:10px;z-index:4;}',
      '.c2-slider-dock input[type=range]{-webkit-appearance:none;appearance:none;flex:1;height:2px;background:rgba(148,163,184,0.28);border-radius:2px;outline:none;cursor:pointer;}',
      '.c2-slider-dock input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:12px;height:12px;border-radius:50%;background:#f7b731;border:2px solid #0b0f19;box-shadow:0 0 6px rgba(247,183,49,0.65);cursor:pointer;}',
      '.c2-slider-dock input[type=range]::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:#f7b731;border:2px solid #0b0f19;cursor:pointer;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { var x = clamp(t, 0, 1); return 1 - Math.pow(1 - x, 3); }
  function easeInOutCubic(t) { var x = clamp(t, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function seg(t, a, b) { return b <= a ? 1 : easeInOutCubic(clamp((t - a) / (b - a), 0, 1)); }
  function segOut(t, a, b) { return b <= a ? 1 : easeOutCubic(clamp((t - a) / (b - a), 0, 1)); }

  function dm(ctx, expr, x, y, opts) {
    if (typeof global.drawMath === 'function') {
      global.drawMath(ctx, expr, x, y, opts || {});
      return;
    }
    opts = opts || {};
    ctx.save();
    ctx.font = (opts.weight ? opts.weight + ' ' : '') + (opts.size || 12) + 'px ' + FONT_UI;
    ctx.fillStyle = opts.color || C.num;
    ctx.textAlign = opts.align || 'left';
    ctx.textBaseline = opts.baseline || 'middle';
    ctx.fillText(String(expr).replace(/\$/g, ''), x, y);
    ctx.restore();
  }

  function prefersReducedMotion() {
    return typeof global.matchMedia === 'function' && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function setupHiDPI(canvas, heightPx) {
    var parent = canvas.parentElement;
    var dpr = Math.min(global.devicePixelRatio || 1, 2.5);
    var w = Math.max((parent && parent.clientWidth) || 760, 320);
    var h = heightPx;
    var tw = Math.round(w * dpr);
    var th = Math.round(h * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, Math.max(0, w / 2), Math.max(0, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function createCinemaStage(el, title, heightPx, durationSec) {
    el.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'c2-scene';
    var titleEl = document.createElement('div');
    titleEl.className = 'c2-title';
    titleEl.textContent = title;
    var stage = document.createElement('div');
    stage.className = 'c2-stage cinema-stage';
    var canvas = document.createElement('canvas');
    var btn = document.createElement('button');
    btn.className = 'c2-ghost-btn';
    btn.type = 'button';
    btn.textContent = '⏸';
    stage.appendChild(canvas);
    stage.appendChild(btn);
    wrap.appendChild(titleEl);
    wrap.appendChild(stage);
    el.appendChild(wrap);

    var reduced = prefersReducedMotion();
    var ctrl = {
      canvas: canvas,
      stage: stage,
      btn: btn,
      t: reduced ? durationSec : 0,
      duration: durationSec,
      playing: false,
      finished: reduced,
      hasPlayedOnce: reduced,
      visible: false,
      rafId: null,
      lastTs: 0,
      onDraw: null,
      setSubtitle: function (txt) {
        if (ctrl._subCtrl) ctrl._subCtrl.setSubtitle(txt);
        else if (typeof global.setCinemaSubtitle === 'function') global.setCinemaSubtitle(stage, txt);
      }
    };

    if (typeof global.attachCinemaSubAndProgress === 'function') {
      ctrl._subCtrl = global.attachCinemaSubAndProgress(stage, ctrl, durationSec);
      if (ctrl._subCtrl && ctrl._subCtrl.progressEl) {
        ctrl._subCtrl.progressEl.addEventListener('pointerdown', function () {
          ctrl.finished = ctrl.t >= ctrl.duration;
          renderFrame();
        });
        global.addEventListener('pointermove', function () {
          if (!ctrl.playing && ctrl.visible) renderFrame();
        });
      }
    }

    function updateBtn() {
      btn.textContent = ctrl.playing ? '⏸' : '↻';
    }

    function renderFrame() {
      var g = setupHiDPI(canvas, heightPx);
      g.ctx.fillStyle = C.bg;
      g.ctx.fillRect(0, 0, g.w, g.h);
      if (ctrl.onDraw) ctrl.onDraw(g.ctx, g.w, g.h, ctrl.t);
      if (ctrl._subCtrl) ctrl._subCtrl.setProgress(ctrl.t);
    }

    function tick(ts) {
      if (!ctrl.playing || !ctrl.visible) {
        ctrl.rafId = null;
        return;
      }
      if (!ctrl.lastTs) ctrl.lastTs = ts;
      var dt = Math.min((ts - ctrl.lastTs) / 1000, 0.05);
      ctrl.lastTs = ts;
      ctrl.t += dt;
      if (ctrl.t >= ctrl.duration) {
        ctrl.t = ctrl.duration;
        ctrl.playing = false;
        ctrl.finished = true;
        updateBtn();
      }
      renderFrame();
      if (ctrl.playing && ctrl.visible) {
        ctrl.rafId = global.requestAnimationFrame(tick);
      } else {
        ctrl.rafId = null;
      }
    }

    ctrl.start = function () {
      if (reduced) {
        ctrl.t = ctrl.duration;
        ctrl.playing = false;
        ctrl.finished = true;
        updateBtn();
        renderFrame();
        return;
      }
      if (ctrl.finished) return;
      ctrl.playing = true;
      ctrl.lastTs = 0;
      updateBtn();
      if (!ctrl.rafId && ctrl.visible) {
        ctrl.rafId = global.requestAnimationFrame(tick);
      }
    };

    ctrl.pause = function () {
      ctrl.playing = false;
      updateBtn();
      if (ctrl.rafId) {
        global.cancelAnimationFrame(ctrl.rafId);
        ctrl.rafId = null;
      }
    };

    ctrl.replay = function () {
      ctrl.t = 0;
      ctrl.finished = false;
      ctrl.hasPlayedOnce = true;
      ctrl.playing = true;
      ctrl.lastTs = 0;
      updateBtn();
      renderFrame();
      if (!ctrl.rafId && ctrl.visible) {
        ctrl.rafId = global.requestAnimationFrame(tick);
      }
    };

    ctrl.redraw = renderFrame;

    btn.addEventListener('click', function () {
      if (ctrl.playing) ctrl.pause();
      else ctrl.replay();
    });

    if (typeof IntersectionObserver !== 'undefined') {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            ctrl.visible = true;
            if (!ctrl.hasPlayedOnce) {
              ctrl.hasPlayedOnce = true;
              ctrl.start();
            } else if (ctrl.playing && !ctrl.rafId) {
              ctrl.lastTs = 0;
              ctrl.rafId = global.requestAnimationFrame(tick);
            } else {
              renderFrame();
            }
          } else {
            ctrl.visible = false;
            if (ctrl.rafId) {
              global.cancelAnimationFrame(ctrl.rafId);
              ctrl.rafId = null;
            }
          }
        }
      }, { threshold: 0.55 });
      io.observe(stage);
    } else {
      ctrl.visible = true;
      ctrl.hasPlayedOnce = true;
      ctrl.start();
    }

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(function () { renderFrame(); }).observe(stage);
    } else {
      global.addEventListener('resize', renderFrame);
    }

    if (typeof global.waitForMathFonts === 'function') {
      global.waitForMathFonts(renderFrame);
    }

    updateBtn();
    return ctrl;
  }

  var SHORT_LABELS = ['慢牛连阳', '缩量横盘', '风格分化', '冲高回落', '深V反转', '危机暴跌'];

  var FALLBACK_SCENS = [
    { label: '慢牛连阳', idx_in_pool: 112, c0_spot: 2.9869, opens_spot:[2.996,3.000,2.996,3.022,3.030], highs_spot:[3.009,3.011,3.031,3.050,3.055], lows_spot:[2.975,2.986,2.989,3.015,3.018], closes_spot:[2.992,3.000,3.018,3.034,3.048], r5_spot: 0.020352, sigma_ex_spot: 0.015941, z_spot: 1.2767, dlog_iv: -0.0659, p2_r_spot: 0.181785 },
    { label: '缩量横盘', idx_in_pool: 286, c0_spot: 3.0795, opens_spot:[3.080,3.054,3.090,3.084,3.070], highs_spot:[3.088,3.095,3.097,3.102,3.088], lows_spot:[3.062,3.036,3.068,3.054,3.056], closes_spot:[3.068,3.082,3.082,3.072,3.077], r5_spot: -0.000923, sigma_ex_spot: 0.014052, z_spot: -0.0657, dlog_iv: 0.0029, p2_r_spot: -0.013763 },
    { label: '风格分化', idx_in_pool: 380, c0_spot: 3.1200, opens_spot:[3.125,3.140,3.155,3.175,3.190], highs_spot:[3.148,3.162,3.182,3.198,3.215], lows_spot:[3.112,3.128,3.142,3.160,3.178], closes_spot:[3.138,3.152,3.174,3.188,3.202], r5_spot: 0.026130, sigma_ex_spot: 0.018353, z_spot: 1.4238, dlog_iv: 0.0422, p2_r_spot: -0.1301 },
    { label: '冲高回落', idx_in_pool: 470, c0_spot: 3.3179, opens_spot:[3.325,3.356,3.366,3.382,3.352], highs_spot:[3.370,3.366,3.409,3.398,3.368], lows_spot:[3.315,3.347,3.359,3.327,3.309], closes_spot:[3.350,3.354,3.387,3.344,3.316], r5_spot: -0.000512, sigma_ex_spot: 0.015021, z_spot: -0.0341, dlog_iv: 0.0450, p2_r_spot: -0.015341 },
    { label: '深V反转', idx_in_pool: 332, c0_spot: 3.0978, opens_spot:[3.086,3.077,3.059,2.956,2.983], highs_spot:[3.102,3.085,3.071,3.007,3.083], lows_spot:[3.060,3.035,2.951,2.939,2.975], closes_spot:[3.076,3.055,2.962,2.997,3.069], r5_spot: -0.009473, sigma_ex_spot: 0.016118, z_spot: -0.5878, dlog_iv: -0.0453, p2_r_spot: 0.356213 },
    { label: '危机暴跌', idx_in_pool: 28, c0_spot: 2.9047, opens_spot:[2.906,2.852,2.844,2.815,2.819], highs_spot:[2.917,2.868,2.855,2.829,2.831], lows_spot:[2.830,2.813,2.791,2.806,2.753], closes_spot:[2.844,2.824,2.805,2.818,2.763], r5_spot: -0.049865, sigma_ex_spot: 0.020855, z_spot: -2.3911, dlog_iv: 0.1537, p2_r_spot: 0.157102 }
  ];

  // =========================================================================
  // SCENE 26 (#w-fhs-pipeline-6scen): 六情景生成管线 (440px + σ̂ slider)
  // =========================================================================
  function initFhsPipeline6Scen(data) {
    var root = document.getElementById('w-fhs-pipeline-6scen');
    if (!root) return;
    var bus = ensureStoryBus();
    var fhs = (data && data.fhs_6scenarios_real && data.fhs_6scenarios_real.scenarios)
      ? data.fhs_6scenarios_real
      : { sigma_hat_spot: 0.104505, scenarios: FALLBACK_SCENS };
    var scenarios = fhs.scenarios || FALLBACK_SCENS;
    var baseSigma = fhs.sigma_hat_spot || 0.104505;

    var ctrl = createCinemaStage(root, '六情景生成管线', 440, 10.5);

    var dock = document.createElement('div');
    dock.className = 'c2-slider-dock';
    var slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0.5';
    slider.max = '25.0';
    slider.step = '0.05';
    slider.value = ((bus.get('sigma_hat') || baseSigma) * 100).toFixed(2);
    dock.appendChild(slider);
    ctrl.stage.appendChild(dock);

    var sigmaPct = parseFloat(slider.value);
    bus.on('sigma_hat', function (val) {
      if (typeof val === 'number' && !isNaN(val)) {
        sigmaPct = clamp(val * 100, 0.5, 25.0);
        slider.value = sigmaPct.toFixed(2);
        ctrl.redraw();
      }
    });

    slider.addEventListener('input', function () {
      ctrl.pause();
      ctrl.finished = true;
      ctrl.t = ctrl.duration;
      sigmaPct = parseFloat(slider.value);
      bus.emit('sigma_hat', sigmaPct / 100);
      ctrl.redraw();
    });

    var zPool = [];
    var s50Paths = [
      [2.794, 3.015, 3.401],
      [2.794, 2.765, 2.770],
      [2.794, 2.498, 2.829],
      [2.794, 3.131, 3.152],
      [2.794, 3.237, 3.748],
      [2.794, 2.090, 2.463]
    ];
    for (var i = 0; i < 300; i++) {
      var u1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
      var u2 = Math.sin(i * 78.233 + 4.56) * 19341.123;
      var f1 = u1 - Math.floor(u1);
      var f2 = u2 - Math.floor(u2);
      var z1 = clamp((f1 - 0.5) * 3.4, -2.5, 2.2);
      var z2 = clamp((f2 - 0.5) * 3.2, -2.4, 2.3);
      zPool.push({ z1: z1, z2: z2, realIdx: -1, dup: (i === 142) });
    }
    var realSlots = [42, 95, 148, 195, 238, 282];
    for (var r = 0; r < 6; r++) {
      zPool[realSlots[r]] = {
        z1: scenarios[r].z_spot,
        z2: (scenarios[r].p2_r_spot || 0) / baseSigma,
        realIdx: r,
        dup: r === 0
      };
    }

    ctrl.onDraw = function (ctx, w, h, t) {
      var padL = 48, padR = 32, padT = 24, padB = 64;
      var pw = w - padL - padR;
      var ph = h - padT - padB;

      var p1 = segOut(t, 0.0, 2.0);
      var p2 = seg(t, 2.0, 4.0);
      var p3 = seg(t, 4.0, 6.0);
      var p4 = seg(t, 6.0, 8.0);
      var p5 = segOut(t, 8.0, 10.5);

      var sig = sigmaPct / 100;
      var scaleRatio = sig / baseSigma;

      if (t < 2.0) ctrl.setSubtitle('① 历史 $500$ 日信封池：抽取 $6$ 个典型 5 日真实 K 线片段');
      else if (t < 4.0) ctrl.setSubtitle('② 除以事前波动率 $\\sigma_{t-5}$，剥离波动机制，锁定标准冲击 $(z_{880}, z_{050}, \\Delta\\ln\\text{IV})$');
      else if (t < 6.0) ctrl.setSubtitle('③ $500 \\to 300$ 有放回抽样：相同信封可重复入选（标 $\\times 2$）');
      else if (t < 8.0) ctrl.setSubtitle('④ 乘以今日预测尺度 $\\hat{\\sigma} = ' + sigmaPct.toFixed(2) + '\\%$，将 $300$ 根 $z$ 柱整体拉伸还原');
      else ctrl.setSubtitle('⑤ 通过置换 $\\pi(s)$ 串联第 2 期，生成 $300$ 条 10 日成对路径（拖动底部滑块可实时缩放 $\\hat{\\sigma}$）');

      var shotExpr = t < 2 ? '① 历史 500 日信封池' :
                     t < 4 ? '② $\\div\\sigma_{t-5}$ 事前标准化' :
                     t < 6 ? '③ $500 \\to 300$ 有放回抽样' :
                     t < 8 ? '④ $\\times\\hat{\\sigma}$ 拉伸还原' : '⑤ $300 \\to 300\\;\\pi(s)$ 两期串联';
      dm(ctx, shotExpr, padL, padT + 14, { size: 12, color: C.gold, weight: 'bold', align: 'left' });
      dm(ctx, '\\hat{\\sigma} = ' + sigmaPct.toFixed(2) + '\\%', w - padR, padT + 14, { size: 12, color: C.gold, weight: 'bold', align: 'right', mathMode: true });

      // Bottom filmstrip
      var stripY = padT + ph - 26;
      var stripAlpha = lerp(1, 0.22, p3);
      ctx.save();
      ctx.globalAlpha = stripAlpha * p1;
      ctx.fillStyle = 'rgba(148,163,184,0.12)';
      roundRect(ctx, padL, stripY, pw, 20, 4);
      ctx.fill();
      for (var e = 0; e < 60; e++) {
        var ex = padL + (e / 59) * (pw - 6) + 3;
        ctx.fillStyle = 'rgba(148,163,184,0.28)';
        ctx.fillRect(ex, stripY + 4, 2, 12);
      }
      ctx.font = '10.5px ' + FONT_MONO;
      ctx.fillStyle = C.title;
      ctx.textAlign = 'left'; ctx.fillText('2022-09-14', padL, stripY + 34);
      ctx.textAlign = 'right'; ctx.fillText('2024-10-11 (500日)', w - padR, stripY + 34);
      ctx.restore();

      // Shots 1-2: 6 cards with compact #idx badge ABOVE short clean title (zero overlap!)
      var miniAlpha = p1 * (1 - p3);
      if (miniAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = miniAlpha;
        var cardW = (pw - 50) / 6;
        var cardY = padT + 36;
        var cardH = 152;
        for (var sIdx = 0; sIdx < 6; sIdx++) {
          var sc = scenarios[sIdx];
          var cx = padL + sIdx * (cardW + 10);
          roundRect(ctx, cx, cardY, cardW, cardH, 8);
          ctx.fillStyle = 'rgba(148,163,184,0.06)';
          ctx.strokeStyle = sIdx === 5 ? C.down : 'rgba(148,163,184,0.18)';
          ctx.lineWidth = 1;
          ctx.fill();
          ctx.stroke();

          // Compact badge pill (#112 etc.)
          var badgeW = 36;
          roundRect(ctx, cx + (cardW - badgeW) / 2, cardY + 6, badgeW, 15, 4);
          ctx.fillStyle = sIdx === 5 ? 'rgba(38,166,154,0.22)' : 'rgba(247,183,49,0.16)';
          ctx.fill();
          ctx.font = '700 9.5px ' + FONT_MONO;
          ctx.fillStyle = sIdx === 5 ? C.down : C.gold;
          ctx.textAlign = 'center';
          ctx.fillText('#' + sc.idx_in_pool, cx + cardW / 2, cardY + 17);

          // Short clean title below badge (fits comfortably inside cardW - 8)
          ctx.font = '600 10.5px ' + FONT_UI;
          ctx.fillStyle = C.ivory;
          ctx.fillText(SHORT_LABELS[sIdx], cx + cardW / 2, cardY + 32);

          // Mini 5-day candlesticks
          var closes = sc.closes_spot || [3, 3, 3, 3, 3];
          var opens = sc.opens_spot || closes;
          var highs = sc.highs_spot || closes;
          var lows = sc.lows_spot || closes;
          var allV = highs.concat(lows);
          var mn = Math.min.apply(null, allV);
          var mx = Math.max.apply(null, allV);
          var span = Math.max(mx - mn, 0.01);
          var scaleMult = lerp(1, 0.72 / Math.max(sc.sigma_ex_spot / 0.016, 0.6), p2);

          for (var d = 0; d < 5; d++) {
            var kx = cx + 14 + d * ((cardW - 28) / 4);
            var normO = 0.5 + ((opens[d] - (mn + mx) / 2) / span) * scaleMult;
            var normC = 0.5 + ((closes[d] - (mn + mx) / 2) / span) * scaleMult;
            var normH = 0.5 + ((highs[d] - (mn + mx) / 2) / span) * scaleMult;
            var normL = 0.5 + ((lows[d] - (mn + mx) / 2) / span) * scaleMult;
            var yO = cardY + 46 + (1 - clamp(normO, 0, 1)) * 68;
            var yC = cardY + 46 + (1 - clamp(normC, 0, 1)) * 68;
            var yH = cardY + 46 + (1 - clamp(normH, 0, 1)) * 68;
            var yL = cardY + 46 + (1 - clamp(normL, 0, 1)) * 68;
            var isUp = closes[d] >= opens[d];
            ctx.strokeStyle = isUp ? C.up : C.down;
            ctx.fillStyle = isUp ? C.up : C.down;
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(kx, yH); ctx.lineTo(kx, yL); ctx.stroke();
            ctx.fillRect(kx - 3, Math.min(yO, yC), 6, Math.max(2, Math.abs(yC - yO)));
          }

          if (p2 > 0.05) {
            ctx.fillStyle = C.gold;
            ctx.fillRect(cx + 8, cardY + 40, (cardW - 16) * p2, 2);
          }

          var valExpr = p2 < 0.5
            ? ((sc.r5_spot >= 0 ? '+' : '') + (sc.r5_spot * 100).toFixed(2) + '\\%')
            : ((sc.z_spot >= 0 ? '+' : '') + sc.z_spot.toFixed(2) + '\\sigma');
          dm(ctx, valExpr, cx + cardW / 2, cardY + cardH - 14, { size: 11, color: sc.r5_spot >= 0 ? C.up : C.down, weight: 'bold', align: 'center', mathMode: true });
        }
        ctx.restore();
      }

      // Shots 3-5: 300-slot Period 1 bars + Permutation web + Period 2 paths
      if (p3 > 0.02) {
        var fieldTop = padT + 42;
        var fieldH = stripY - fieldTop - 16;
        var midY = fieldTop + fieldH * 0.52;
        var p1W = p5 > 0.01 ? pw * 0.44 : pw;
        var p2X = padL + pw * 0.56;
        var p2W = pw * 0.44;

        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(padL + p1W, midY); ctx.stroke();

        var stretch = lerp(1, sig / 0.04, p4);
        var maxRetVis = 0.35;

        for (var b = 0; b < 300; b++) {
          var item = zPool[b];
          var isReal = item.realIdx >= 0;
          var bx = padL + (b / 299) * p1W;
          var rawH = item.z1 * 0.03 * stretch;
          var barPx = clamp((rawH / maxRetVis) * (fieldH * 0.46), -fieldH * 0.46, fieldH * 0.46);
          var dropY = lerp(stripY - midY, 0, p3);

          ctx.save();
          ctx.globalAlpha = p5 > 0.3 ? (isReal ? 1.0 : 0.22) : (isReal ? 1.0 : 0.45 * p3);
          ctx.fillStyle = item.z1 >= 0 ? C.up : C.down;
          var bw = isReal ? 3.2 : Math.max(1.2, p1W / 300);
          ctx.fillRect(bx - bw / 2, midY + dropY - Math.max(0, barPx), bw, Math.max(2, Math.abs(barPx)));

          if (item.dup && isReal && p3 > 0.5 && p5 < 0.5) {
            dm(ctx, '\\times 2', bx, midY - barPx - 8, { size: 9.5, color: C.gold, weight: 'bold', align: 'center', mathMode: true });
          }
          ctx.restore();
        }

        if (p5 > 0.02) {
          var gapX1 = padL + p1W + 6;
          var gapX2 = p2X - 6;
          ctx.save();
          for (var pwIdx = 0; pwIdx < 300; pwIdx += 3) {
            var permDst = (pwIdx * 73 + 41) % 300;
            var y1 = fieldTop + (pwIdx / 299) * fieldH;
            var y2 = fieldTop + (permDst / 299) * fieldH;
            ctx.strokeStyle = 'rgba(125,211,252,0.10)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(gapX1, y1);
            ctx.lineTo(lerp(gapX1, gapX2, p5), lerp(y1, y2, p5));
            ctx.stroke();
          }
          ctx.restore();

          var sMin = 1.6, sMax = 4.2;
          function yS50(v) { return fieldTop + fieldH - clamp((v - sMin) / (sMax - sMin), 0, 1) * fieldH; }
          var x0 = p2X + 10, x1 = p2X + p2W * 0.5, x2 = p2X + p2W - 10;

          ctx.strokeStyle = C.grid;
          ctx.beginPath();
          ctx.moveTo(x0, yS50(2.794)); ctx.lineTo(x2, yS50(2.794));
          ctx.stroke();

          for (var rp = 0; rp < 6; rp++) {
            var pts = s50Paths[rp];
            var v1 = 2.794 + (pts[1] - 2.794) * scaleRatio;
            var v2 = v1 + (pts[2] - pts[1]) * scaleRatio;
            var isCrisis = rp === 5;
            ctx.save();
            ctx.strokeStyle = isCrisis ? C.down : (rp === 0 ? C.up : C.ref);
            ctx.lineWidth = isCrisis ? 2.6 : 1.8;
            ctx.beginPath();
            ctx.moveTo(x0, yS50(2.794));
            var pSeg1 = clamp(p5 * 2, 0, 1);
            ctx.lineTo(lerp(x0, x1, pSeg1), lerp(yS50(2.794), yS50(v1), pSeg1));
            if (p5 > 0.5) {
              var pSeg2 = clamp((p5 - 0.5) * 2, 0, 1);
              ctx.lineTo(lerp(x1, x2, pSeg2), lerp(yS50(v1), yS50(v2), pSeg2));
            }
            ctx.stroke();

            if (p5 > 0.9 && (rp === 0 || rp === 5)) {
              ctx.font = '700 10.5px ' + FONT_MONO;
              ctx.fillStyle = isCrisis ? C.down : C.up;
              ctx.textAlign = 'right';
              ctx.fillText(v2.toFixed(2), x2 - 2, yS50(v2) - 6);
            }
            ctx.restore();
          }

          dm(ctx, 'tte: $8 \\to 3 \\to$ 次月', x1, fieldTop + 12, { size: 10.5, color: C.put, weight: 'bold', align: 'center' });
          dm(ctx, 'S = 300', w - padR, stripY - 10, { size: 11, color: C.num, weight: 'bold', align: 'right', mathMode: true });
        }
      }
    };
  }

  // =========================================================================
  // SCENE 27 (#w-deep-itm-iv): 深度实值的波动率
  // =========================================================================
  function initDeepItmIv(data) {
    var root = document.getElementById('w-deep-itm-iv');
    if (!root) return;
    var ctrl = createCinemaStage(root, '深度实值的波动率', 380, 7.6);

    ctrl.onDraw = function (ctx, w, h, t) {
      var padL = 48, padR = 32, padT = 24, padB = 56;
      var pw = w - padL - padR;
      var ph = h - padT - padB;

      var pSmile = segOut(t, 0.0, 2.0);
      var pWrong = seg(t, 2.0, 4.3);
      var pCorrect = seg(t, 4.5, 7.0);

      if (t < 2.0) ctrl.setSubtitle('紫色波动率微笑曲线：平值 $S=2.60$ 隐波 $88\\%$，深度实值 $K=3.10$ 隐波高达 $141\\%$');
      else if (t < 4.4) ctrl.setSubtitle('错误做法：若用平值 $88\\%$ 直接覆盖实值合约，期权估值会虚假骤降');
      else ctrl.setSubtitle('正确做法：按 $\\times\\exp(\\Delta\\ln\\text{IV})$ 乘性外推，整条微笑曲线等比平移，偏度形状完整保留');

      function xOf(k) { return padL + ((k - 2.40) / 0.90) * pw; }
      function yIv(iv) { return padT + ph * 0.74 - ((iv - 40) / 145) * (ph * 0.65); }

      // Labeled axes from t=0
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, padT + ph * 0.74); ctx.lineTo(w - padR, padT + ph * 0.74); ctx.stroke();
      [60, 100, 140, 180].forEach(function (v) {
        var yy = yIv(v);
        ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(w - padR, yy); ctx.stroke();
        dm(ctx, v + '\\%', padL - 6, yy, { size: 10, color: C.muted, align: 'right', mathMode: true });
      });

      function smileBase(k) {
        if (k >= 2.60) return 88 + 53 * Math.pow((k - 2.60) / 0.50, 1.25);
        return 88 + 18 * Math.pow((2.60 - k) / 0.20, 1.4);
      }

      var mult = lerp(1.0, Math.exp(0.1537), pCorrect);

      if (pCorrect > 0.05) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (var gi = 0; gi <= 60; gi++) {
          var gk = lerp(2.42, 3.25, gi / 60);
          if (gi === 0) ctx.moveTo(xOf(gk), yIv(smileBase(gk)));
          else ctx.lineTo(xOf(gk), yIv(smileBase(gk)));
        }
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.strokeStyle = C.put;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      var maxK = lerp(2.42, 3.25, Math.max(0.08, pSmile));
      for (var i = 0; i <= 60; i++) {
        var kk = lerp(2.42, maxK, i / 60);
        var iv = clamp(smileBase(kk) * mult, 5, 200);
        if (i === 0) ctx.moveTo(xOf(kk), yIv(iv));
        else ctx.lineTo(xOf(kk), yIv(iv));
      }
      ctx.stroke();
      ctx.restore();

      var xAtm = xOf(2.60), xItm = xOf(3.10);
      var yAtm = yIv(88 * mult), yItm = yIv(141 * mult);

      if (pSmile > 0.7) {
        ctx.fillStyle = C.ivory;
        ctx.beginPath(); ctx.arc(xAtm, yAtm, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.put;
        ctx.beginPath(); ctx.arc(xItm, yItm, 5.5, 0, Math.PI * 2); ctx.fill();

        dm(ctx, '平值 ' + (88 * mult).toFixed(0) + '\\%', xAtm, yAtm + 16, { size: 12, color: C.ivory, weight: 'bold', align: 'center' });
        dm(ctx, '实值 ' + (141 * mult).toFixed(0) + '\\%', xItm, yItm - 14, { size: 12, color: C.put, weight: 'bold', align: 'center' });
      }

      var wrongFade = pWrong * (1 - clamp(pCorrect * 2.5, 0, 1));
      if (wrongFade > 0.02) {
        ctx.save();
        ctx.globalAlpha = wrongFade;
        var yDrop = lerp(yIv(141), yIv(88), pWrong);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = C.whiteDash;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(xItm, yIv(141));
        ctx.lineTo(xItm, yDrop);
        ctx.stroke();
        ctx.setLineDash([]);

        var barY = padT + ph * 0.80;
        var barW = lerp(160, 82, pWrong);
        ctx.fillStyle = C.down;
        ctx.fillRect(xItm - barW / 2, barY, barW, 12);
        dm(ctx, '平值覆盖 → 虚假骤降', xItm, barY + 24, { size: 11, color: C.down, weight: 'bold', align: 'center' });
        ctx.restore();
      }

      if (pCorrect > 0.1) {
        ctx.save();
        ctx.globalAlpha = pCorrect;
        dm(ctx, '乘性外推 $\\times\\exp(\\Delta\\ln\\text{IV})$ · 偏度保持', padL + 8, padT + 16, { size: 12, color: C.gold, weight: 'bold', align: 'left' });
        ctx.restore();
      }

      dm(ctx, 'S = 2.60', xAtm, padT + ph + 14, { size: 10.5, color: C.muted, align: 'center', mathMode: true });
      dm(ctx, 'K = 3.10', xItm, padT + ph + 14, { size: 10.5, color: C.muted, align: 'center', mathMode: true });
    };
  }

  // =========================================================================
  // SCENE 28 (#w-bs-repricing-matrix): 情景变成矩阵
  // =========================================================================
  function initBsRepricingMatrix(data) {
    var root = document.getElementById('w-bs-repricing-matrix');
    if (!root) return;
    var ctrl = createCinemaStage(root, '情景变成矩阵', 380, 8.2);

    var sampleVals = [-4.50, -5.00, +4.25, -1.80, -2.10, +1.65];

    ctrl.onDraw = function (ctx, w, h, t) {
      var padL = 48, padR = 32, padT = 24, padB = 56;
      var pw = w - padL - padR;
      var ph = h - padT - padB;

      var pIn = segOut(t, 0.0, 2.5);
      var pMat = segOut(t, 2.5, 5.5);
      var pFold = seg(t, 5.5, 8.0);

      if (t < 2.5) ctrl.setSubtitle('300 条两期未来路径依次进入中央定价引擎：期货按持有成本，期权按 BS 定价');
      else if (t < 5.5) ctrl.setSubtitle('逐行输出 $300 \\times 6$ 损益矩阵：红正绿负，第 1 期现货 $-4.50\\%$、期货 $-5.00\\%$、看跌期权 $+4.25\\%$');
      else ctrl.setSubtitle('汇集成两期优化输入矩阵 $(h, \\Sigma)$，直接送入下一章的凸优化求解器');

      var machX = padL + pw * 0.34;
      var machY = padT + ph * 0.50;

      var preFade = 1 - clamp(pMat * 4, 0, 1);
      if (preFade > 0.01) {
        ctx.save();
        ctx.globalAlpha = preFade;
        for (var i = 0; i < 18; i++) {
          var py = padT + 20 + (i / 17) * (ph - 40);
          var px = lerp(padL + 10, machX - 36, Math.max(0.08, pIn));
          ctx.strokeStyle = i % 3 === 0 ? C.down : C.ref;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(padL, py);
          ctx.lineTo(px, lerp(py, machY, pIn * 0.6));
          ctx.stroke();
        }
        var angle = t * 1.8;
        function drawGear(gx, gy, r, col, dir) {
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(angle * dir);
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
          for (var k = 0; k < 8; k++) {
            var a = (k / 8) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
            ctx.lineTo(Math.cos(a) * (r + 5), Math.sin(a) * (r + 5));
            ctx.stroke();
          }
          ctx.restore();
        }
        drawGear(machX, machY - 26, 20, C.fut, 1);
        drawGear(machX, machY + 26, 20, C.put, -1);
        dm(ctx, '持有成本', machX, machY - 56, { size: 10.5, color: C.fut, weight: 'bold', align: 'center' });
        dm(ctx, 'BS 定价', machX, machY + 58, { size: 10.5, color: C.put, weight: 'bold', align: 'center' });
        ctx.restore();
      }

      if (pMat > 0.02) {
        var matX = lerp(padL + pw * 0.48, padL + pw * 0.25, pFold);
        var matW = lerp(pw * 0.52, pw * 0.50, pFold);
        var matY = padT + 38;
        var matH = ph - 54;
        var nRows = 16;
        var colW = matW / 6;
        var rowH = matH / nRows;

        var visRows = Math.ceil(nRows * pMat);
        for (var r = 0; r < visRows; r++) {
          var isSample = r === 4;
          for (var c = 0; c < 6; c++) {
            var val = isSample
              ? sampleVals[c]
              : Math.sin(r * 3.7 + c * 1.9) * 5.0;
            var intensity = clamp(Math.abs(val) / 6.0, 0.15, 0.85);
            ctx.fillStyle = val >= 0
              ? 'rgba(239,83,80,' + intensity.toFixed(2) + ')'
              : 'rgba(38,166,154,' + intensity.toFixed(2) + ')';
            ctx.fillRect(matX + c * colW + 1, matY + r * rowH + 1, colW - 2, rowH - 2);

            if (isSample) {
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1;
              ctx.strokeRect(matX + c * colW + 1, matY + r * rowH + 1, colW - 2, rowH - 2);
              ctx.font = '700 10px ' + FONT_MONO;
              ctx.fillStyle = C.ivory;
              ctx.textAlign = 'center';
              ctx.fillText((val >= 0 ? '+' : '') + val.toFixed(2) + '%', matX + (c + 0.5) * colW, matY + (r + 0.72) * rowH);
            }
          }
        }

        var colExprs = ['h_1', '\\Sigma_{1,\\text{期}}', '\\Sigma_{1,\\text{权}}', 'h_2', '\\Sigma_{2,\\text{期}}', '\\Sigma_{2,\\text{权}}'];
        for (var cn = 0; cn < 6; cn++) {
          dm(ctx, colExprs[cn], matX + (cn + 0.5) * colW, matY - 10, { size: 10.5, color: C.num, weight: 'bold', align: 'center', mathMode: true });
        }

        if (pFold > 0.1) {
          ctx.save();
          ctx.globalAlpha = pFold;
          dm(ctx, '第 1 期', matX + matW * 0.25, matY - 26, { size: 11, color: C.fut, weight: 'bold', align: 'center' });
          dm(ctx, '第 2 期', matX + matW * 0.75, matY - 26, { size: 11, color: C.put, weight: 'bold', align: 'center' });

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2;
          roundRect(ctx, matX - 4, matY - 4, matW + 8, matH + 8, 8);
          ctx.stroke();

          dm(ctx, '300 \\times 6\\;(h, \\Sigma)', matX + matW, matY + matH + 16, { size: 13, color: C.gold, weight: 'bold', align: 'right', mathMode: true });
          ctx.restore();
        }
      }
    };
  }

  function initWidgetsCh2Fhs(data) {
    injectStyles();
    ensureStoryBus();
    initFhsPipeline6Scen(data);
    initDeepItmIv(data);
    initBsRepricingMatrix(data);
  }

  global.initWidgetsCh2Fhs = initWidgetsCh2Fhs;
})(typeof window !== 'undefined' ? window : this);
