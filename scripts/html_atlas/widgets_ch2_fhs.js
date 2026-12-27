/**
 * Documentary Canvas Widgets for Chapter 2B (Paired FHS, Deep-ITM IV & Batch BS Repricing)
 * Exposes: window.initWidgetsCh2Fhs(data)
 *
 * Step 2 Pan-and-Zoom + Minimal Text Upgrade:
 *  - Scene 26 (#w-fhs-pipeline-6scen) : 1900x440 4-Station Factory World + σ̂ slider
 *  - Scene 27 (#w-deep-itm-iv)        : 760x390 Deep-ITM Put Smile Zoom World
 *  - Scene 28 (#w-bs-repricing-matrix): 1200x410 Pricers -> 300x6 Matrix World
 */
(function (global) {
  'use strict';

  var C = {
    bg: '#0b0f19',
    panel: 'rgba(15,23,42,0.82)',
    panelBorder: 'rgba(148,163,184,0.18)',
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
    num: '#e2e8f0',
    errRed: '#f43f5e'
  };

  var FONT_UI = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif';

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
    if (document.getElementById('c2f-cinema-styles')) return;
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

  function getCam(ctx, w, h, worldW, worldH, keyframes, p) {
    if (typeof global.applyCamera === 'function') {
      return global.applyCamera(ctx, w, h, worldW, worldH, keyframes, p);
    }
    var safeW = Math.max(1, w - 24);
    var safeH = Math.max(1, h - 24);
    var scale = Math.min(safeW / worldW, safeH / worldH);
    return {
      apply: function (c) {
        c.save();
        c.translate(w * 0.5, h * 0.5);
        c.scale(scale, scale);
        c.translate(-worldW * 0.5, -worldH * 0.5);
      },
      reset: function (c) { c.restore(); }
    };
  }

  function getTrackCam(ctx, w, h, worldW, worldH, keyframes, p) {
    if (typeof global.applyTrackCamera === 'function') {
      return global.applyTrackCamera(ctx, w, h, worldW, worldH, keyframes, p);
    }
    var scale = Math.max(1, h) / Math.max(1, worldH);
    var cx = worldW * 0.5;
    if (keyframes && keyframes.length) {
      cx = keyframes[0].cx;
      for (var i = 0; i < keyframes.length - 1; i++) {
        if (p >= keyframes[i].p && p <= keyframes[i + 1].p) {
          var u = (keyframes[i + 1].p > keyframes[i].p) ? (p - keyframes[i].p) / (keyframes[i + 1].p - keyframes[i].p) : 1;
          cx = lerp(keyframes[i].cx, keyframes[i + 1].cx, easeInOutCubic(u));
          break;
        }
      }
      if (p >= keyframes[keyframes.length - 1].p) cx = keyframes[keyframes.length - 1].cx;
    }
    return {
      apply: function (c) {
        c.save();
        c.translate(w * 0.5, h * 0.5);
        c.scale(scale, scale);
        c.translate(-cx, -worldH * 0.5);
      },
      reset: function (c) { c.restore(); }
    };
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

  function drawArrow(ctx, x1, y1, x2, y2, color, lw) {
    var dx = x2 - x1, dy = y2 - y1;
    var ang = Math.atan2(dy, dx);
    var head = 7;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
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
          ctrl.pause();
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
      ctrl.t += dt * (global.CINEMA_PACE || 0.48);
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

  var SHORT_LABELS = ['慢牛', '横盘', '分化', '回落', '深V', '危机'];

  var FALLBACK_SCENS = [
    { label: '慢牛连阳', idx_in_pool: 112, c0_spot: 2.9869, opens_spot:[2.996,3.000,2.996,3.022,3.030], highs_spot:[3.009,3.011,3.031,3.050,3.055], lows_spot:[2.975,2.986,2.989,3.015,3.018], closes_spot:[2.992,3.000,3.018,3.034,3.048], r5_spot: 0.020352, sigma_ex_spot: 0.015941, z_spot: 1.2767, dlog_iv: -0.0659, p2_r_spot: 0.181785 },
    { label: '缩量横盘', idx_in_pool: 286, c0_spot: 3.0795, opens_spot:[3.080,3.054,3.090,3.084,3.070], highs_spot:[3.088,3.095,3.097,3.102,3.088], lows_spot:[3.062,3.036,3.068,3.054,3.056], closes_spot:[3.068,3.082,3.082,3.072,3.077], r5_spot: -0.000923, sigma_ex_spot: 0.014052, z_spot: -0.0657, dlog_iv: 0.0029, p2_r_spot: -0.013763 },
    { label: '风格分化', idx_in_pool: 380, c0_spot: 3.1200, opens_spot:[3.125,3.140,3.155,3.175,3.190], highs_spot:[3.148,3.162,3.182,3.198,3.215], lows_spot:[3.112,3.128,3.142,3.160,3.178], closes_spot:[3.138,3.152,3.174,3.188,3.202], r5_spot: 0.026130, sigma_ex_spot: 0.018353, z_spot: 1.4238, dlog_iv: 0.0422, p2_r_spot: -0.1301 },
    { label: '冲高回落', idx_in_pool: 470, c0_spot: 3.3179, opens_spot:[3.325,3.356,3.366,3.382,3.352], highs_spot:[3.370,3.366,3.409,3.398,3.368], lows_spot:[3.315,3.347,3.359,3.327,3.309], closes_spot:[3.350,3.354,3.387,3.344,3.316], r5_spot: -0.000512, sigma_ex_spot: 0.015021, z_spot: -0.0341, dlog_iv: 0.0450, p2_r_spot: -0.015341 },
    { label: '深V反转', idx_in_pool: 332, c0_spot: 3.0978, opens_spot:[3.086,3.077,3.059,2.956,2.983], highs_spot:[3.102,3.085,3.071,3.007,3.083], lows_spot:[3.060,3.035,2.951,2.939,2.975], closes_spot:[3.076,3.055,2.962,2.997,3.069], r5_spot: -0.009473, sigma_ex_spot: 0.016118, z_spot: -0.5878, dlog_iv: -0.0453, p2_r_spot: 0.356213 },
    { label: '危机暴跌', idx_in_pool: 28, c0_spot: 2.9047, opens_spot:[2.906,2.852,2.844,2.815,2.819], highs_spot:[2.917,2.868,2.855,2.829,2.831], lows_spot:[2.830,2.813,2.791,2.806,2.753], closes_spot:[2.844,2.824,2.805,2.818,2.763], r5_spot: -0.049865, sigma_ex_spot: 0.020855, z_spot: -2.3911, dlog_iv: 0.1537, p2_r_spot: 0.157102 }
  ];

  // =========================================================================
  // SCENE 26 (#w-fhs-pipeline-6scen): 1900x440 4-Station Factory World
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

    var ctrl = createCinemaStage(root, '四站式连续情景生成流水线', 440, 10.0);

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

    var s50Paths = [
      [2.794, 3.015, 3.401],
      [2.794, 2.765, 2.770],
      [2.794, 2.498, 2.829],
      [2.794, 3.131, 3.152],
      [2.794, 3.237, 3.395],
      [2.794, 2.090, 2.463]
    ];

    var WORLD_W = 2200;
    var WORLD_H = 440;
    var CAM_KFS = [
      { p: 0.00, cx: 385,  cy: 220, zoom: 1.00 },
      { p: 0.26, cx: 385,  cy: 220, zoom: 1.00 },
      { p: 0.32, cx: 920,  cy: 220, zoom: 1.00 },
      { p: 0.52, cx: 920,  cy: 220, zoom: 1.00 },
      { p: 0.55, cx: 1380, cy: 220, zoom: 1.00 },
      { p: 0.72, cx: 1380, cy: 220, zoom: 1.00 },
      { p: 0.78, cx: 1815, cy: 220, zoom: 1.00 },
      { p: 1.00, cx: 1815, cy: 220, zoom: 1.00 }
    ];

    ctrl.onDraw = function (ctx, w, h, t) {
      var p = clamp(t / 10.0, 0, 1);
      var sig = sigmaPct / 100;
      var scaleRatio = sig / baseSigma;

      if (p < 0.28) {
        ctrl.setSubtitle('① 成对抽样：$500$ 日池同日捆绑 $(510880+510050+\\text{IV})$ 有放回抽 $300$ 组');
      } else if (p < 0.54) {
        ctrl.setSubtitle('② 去量纲：情景 #28 $\\div 2.09\\% = -2.39\\sigma$');
      } else if (p < 0.75) {
        ctrl.setSubtitle('③ 重标度：$-2.39\\sigma \\times \\hat{\\sigma} = ' + sigmaPct.toFixed(2) + '\\%$');
      } else {
        ctrl.setSubtitle('④ 拼路径：Day-5 展期换月 $\\to \\pi(s)$ 随机配对 $\\to S=300$ 条 $10$ 日路径');
      }

      var cam = getTrackCam(ctx, w, h, WORLD_W, WORLD_H, CAM_KFS, p);
      cam.apply(ctx);

      var topY = 20;
      var bodyY = 66;
      var bodyH = 310;

      // ---------------------------------------------------------------------
      // STATION ① (x: 30..700) — 6 K-line cards + 同日捆绑 + 500->300
      // ---------------------------------------------------------------------
      roundRect(ctx, 30, topY, 670, bodyH + 46, 12);
      ctx.fillStyle = 'rgba(148,163,184,0.04)';
      ctx.strokeStyle = p < 0.28 ? C.gold : C.panelBorder;
      ctx.lineWidth = p < 0.28 ? 2 : 1.2;
      ctx.fill();
      ctx.stroke();

      dm(ctx, '① 成对抽样', 50, topY + 22, { size: 14, color: C.gold, weight: 'bold', align: 'left' });
      dm(ctx, '🔗 同日捆绑', 365, topY + 22, { size: 12.5, color: C.fut, weight: 'bold', align: 'center' });
      dm(ctx, '500 \\to 300\\text{组}', 682, topY + 22, { size: 12.5, color: C.gold, weight: 'bold', align: 'right', mathMode: true });

      var cardW = (636 - 40) / 6;
      for (var sIdx = 0; sIdx < 6; sIdx++) {
        var sc = scenarios[sIdx];
        var isCrisis = sIdx === 5;
        var cx = 47 + sIdx * (cardW + 8);
        var cy = bodyY + 6;
        var ch = bodyH - 18;

        roundRect(ctx, cx, cy, cardW, ch, 7);
        ctx.fillStyle = isCrisis ? 'rgba(38,166,154,0.12)' : 'rgba(15,23,42,0.72)';
        ctx.strokeStyle = isCrisis ? C.gold : 'rgba(148,163,184,0.22)';
        ctx.lineWidth = isCrisis ? 2 : 1;
        ctx.fill();
        ctx.stroke();

        dm(ctx, '\\#' + sc.idx_in_pool, cx + cardW / 2, cy + 16, {
          size: 11, color: isCrisis ? C.gold : C.num, weight: 'bold', align: 'center', mathMode: true
        });
        dm(ctx, SHORT_LABELS[sIdx], cx + cardW / 2, cy + 35, {
          size: 11.5, color: C.ivory, weight: 'bold', align: 'center'
        });

        var closes = sc.closes_spot || [3, 3, 3, 3, 3];
        var opens = sc.opens_spot || closes;
        var highs = sc.highs_spot || closes;
        var lows = sc.lows_spot || closes;
        var allV = highs.concat(lows);
        var mn = Math.min.apply(null, allV);
        var mx = Math.max.apply(null, allV);
        var span = Math.max(mx - mn, 0.01);

        for (var d = 0; d < 5; d++) {
          var kx = cx + 14 + d * ((cardW - 28) / 4);
          var yO = cy + 52 + (1 - clamp((opens[d] - mn) / span, 0, 1)) * 136;
          var yC = cy + 52 + (1 - clamp((closes[d] - mn) / span, 0, 1)) * 136;
          var yH = cy + 52 + (1 - clamp((highs[d] - mn) / span, 0, 1)) * 136;
          var yL = cy + 52 + (1 - clamp((lows[d] - mn) / span, 0, 1)) * 136;
          var isUp = closes[d] >= opens[d];
          ctx.strokeStyle = isUp ? C.up : C.down;
          ctx.fillStyle = isUp ? C.up : C.down;
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(kx, yH); ctx.lineTo(kx, yL); ctx.stroke();
          ctx.fillRect(kx - 3.5, Math.min(yO, yC), 7, Math.max(2.5, Math.abs(yC - yO)));
        }

        dm(ctx, (sc.r5_spot >= 0 ? '+' : '') + (sc.r5_spot * 100).toFixed(2) + '\\%', cx + cardW / 2, cy + ch - 30, {
          size: 11.5, color: sc.r5_spot >= 0 ? C.up : C.down, weight: 'bold', align: 'center', mathMode: true
        });
        dm(ctx, '\\text{IV}:' + (sc.dlog_iv >= 0 ? '+' : '') + (sc.dlog_iv * 100).toFixed(1) + '\\%', cx + cardW / 2, cy + ch - 13, {
          size: 10, color: C.put, align: 'center', mathMode: true
        });
      }

      // Connector ① -> ②
      drawArrow(ctx, 704, 210, 742, 210, C.gold, 2.5);

      // ---------------------------------------------------------------------
      // STATION ② (x: 746..1110) — ÷ 旧尺去量纲
      // ---------------------------------------------------------------------
      roundRect(ctx, 746, topY, 364, bodyH + 46, 12);
      ctx.fillStyle = 'rgba(148,163,184,0.04)';
      ctx.strokeStyle = (p >= 0.28 && p < 0.54) ? C.fut : C.panelBorder;
      ctx.lineWidth = (p >= 0.28 && p < 0.54) ? 2 : 1.2;
      ctx.fill();
      ctx.stroke();

      dm(ctx, '② ÷旧尺去量纲', 764, topY + 22, { size: 14, color: C.fut, weight: 'bold', align: 'left' });
      dm(ctx, '\\sigma_{t-5}=2.09\\%', 1092, topY + 22, { size: 12, color: C.title, align: 'right', mathMode: true });

      // #28 Equation Box
      roundRect(ctx, 764, bodyY + 6, 328, 82, 8);
      ctx.fillStyle = C.panel;
      ctx.strokeStyle = C.fut;
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
      dm(ctx, '\\#28:\\; -4.99\\% \\div 2.09\\% = -2.39\\sigma', 928, bodyY + 34, {
        size: 14, color: C.gold, weight: 'bold', align: 'center', mathMode: true
      });
      dm(ctx, '标准化冲击\\;z', 928, bodyY + 64, { size: 12, color: C.fut, align: 'center', mathMode: true });

      // 6 standardized z bars
      var zMidY = bodyY + 206;
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(764, zMidY); ctx.lineTo(1092, zMidY); ctx.stroke();

      for (var zk = 0; zk < 6; zk++) {
        var scz = scenarios[zk];
        var zbx = 794 + zk * 54;
        var zPx = clamp((scz.z_spot / 2.6) * 82, -82, 82);
        var isCz = zk === 5;
        ctx.fillStyle = scz.z_spot >= 0 ? C.up : (isCz ? C.gold : C.down);
        ctx.fillRect(zbx - 12, zMidY - Math.max(0, zPx), 24, Math.max(3, Math.abs(zPx)));
        dm(ctx, (scz.z_spot >= 0 ? '+' : '') + scz.z_spot.toFixed(1) + '\\sigma', zbx, zPx >= 0 ? zMidY - zPx - 12 : zMidY - zPx + 12, {
          size: 10, color: isCz ? C.gold : C.num, weight: 'bold', align: 'center', mathMode: true
        });
        dm(ctx, SHORT_LABELS[zk], zbx, bodyY + bodyH - 12, { size: 10.5, color: isCz ? C.gold : C.title, align: 'center' });
      }

      // Connector ② -> ③
      drawArrow(ctx, 1114, 210, 1152, 210, C.gold, 2.5);

      // ---------------------------------------------------------------------
      // STATION ③ (x: 1156..1570) — × 今日尺 σ̂
      // ---------------------------------------------------------------------
      roundRect(ctx, 1156, topY, 414, bodyH + 46, 12);
      ctx.fillStyle = 'rgba(247,183,49,0.05)';
      ctx.strokeStyle = (p >= 0.54 && p < 0.75) ? C.gold : C.panelBorder;
      ctx.lineWidth = (p >= 0.54 && p < 0.75) ? 2 : 1.2;
      ctx.fill();
      ctx.stroke();

      dm(ctx, '③ ×今日尺', 1174, topY + 22, { size: 14, color: C.gold, weight: 'bold', align: 'left' });
      dm(ctx, '\\hat{\\sigma} = ' + sigmaPct.toFixed(2) + '\\%', 1552, topY + 22, {
        size: 13.5, color: C.gold, weight: 'bold', align: 'right', mathMode: true
      });

      // Live #28 output box
      roundRect(ctx, 1174, bodyY + 6, 378, 82, 8);
      ctx.fillStyle = C.panel;
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 1.6;
      ctx.fill();
      ctx.stroke();

      var r880 = (-2.3911 * sig * 100).toFixed(2);
      var r050 = (-2.7788 * sig * 100).toFixed(2);
      var rIv  = (+1.4707 * sig * 100).toFixed(2);
      dm(ctx, '\\#28:\\; -2.39\\sigma \\times ' + sigmaPct.toFixed(2) + '\\%', 1363, bodyY + 28, {
        size: 13.5, color: C.gold, weight: 'bold', align: 'center', mathMode: true
      });
      dm(ctx, '510880: ' + r880 + '\\%', 1240, bodyY + 62, { size: 11.5, color: C.down, weight: 'bold', align: 'center', mathMode: true });
      dm(ctx, '510050: ' + r050 + '\\%', 1372, bodyY + 62, { size: 11.5, color: C.fut, weight: 'bold', align: 'center', mathMode: true });
      dm(ctx, '\\text{IV}: +' + rIv + '\\%', 1492, bodyY + 62, { size: 11.5, color: C.put, weight: 'bold', align: 'center', mathMode: true });

      // 6 stretched return bars
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(1174, zMidY); ctx.lineTo(1552, zMidY); ctx.stroke();

      for (var sk = 0; sk < 6; sk++) {
        var scs = scenarios[sk];
        var sbx = 1208 + sk * 61;
        var retVal = scs.z_spot * sig;
        var sPx = clamp((retVal / 0.30) * 82, -82, 82);
        var isCs = sk === 5;
        ctx.fillStyle = scs.z_spot >= 0 ? C.up : (isCs ? C.gold : C.down);
        ctx.fillRect(sbx - 13, zMidY - Math.max(0, sPx), 26, Math.max(3, Math.abs(sPx)));
        dm(ctx, (retVal >= 0 ? '+' : '') + (retVal * 100).toFixed(1) + '\\%', sbx, sPx >= 0 ? zMidY - sPx - 12 : zMidY - sPx + 12, {
          size: 10.5, color: isCs ? C.gold : (scs.z_spot >= 0 ? C.up : C.down), weight: 'bold', align: 'center', mathMode: true
        });
        dm(ctx, SHORT_LABELS[sk], sbx, bodyY + bodyH - 12, { size: 10.5, color: isCs ? C.gold : C.title, align: 'center' });
      }

      // Connector ③ -> ④
      drawArrow(ctx, 1574, 210, 1612, 210, C.gold, 2.5);

      // ---------------------------------------------------------------------
      // STATION ④ (x: 1616..2170) — 乱序拼 10 日路径
      // ---------------------------------------------------------------------
      roundRect(ctx, 1616, topY, 554, bodyH + 46, 12);
      ctx.fillStyle = 'rgba(148,163,184,0.04)';
      ctx.strokeStyle = p >= 0.75 ? C.put : C.panelBorder;
      ctx.lineWidth = p >= 0.75 ? 2 : 1.2;
      ctx.fill();
      ctx.stroke();

      dm(ctx, '④ 拼10日路径', 1636, topY + 22, { size: 14, color: C.put, weight: 'bold', align: 'left' });
      dm(ctx, 'S = 300', 2150, topY + 22, { size: 13, color: C.gold, weight: 'bold', align: 'right', mathMode: true });

      var xStart = 1672, xRoll = 1865, xPermR = 1925, xEnd = 2116;
      var pTop = bodyY + 34, pH = bodyH - 58;
      var sMin = 1.85, sMax = 3.65;
      function yVal(v) { return pTop + pH - clamp((v - sMin) / (sMax - sMin), 0, 1) * pH; }
      var yBase = yVal(2.794);

      dm(ctx, '第1期 D_0\\to D_5', (xStart + xRoll) / 2, bodyY + 14, { size: 12, color: C.fut, weight: 'bold', align: 'center' });
      dm(ctx, '第2期 D_5\\to D_{10}', (xPermR + xEnd) / 2, bodyY + 14, { size: 12, color: C.put, weight: 'bold', align: 'center' });

      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(xStart, yBase); ctx.lineTo(xEnd, yBase); ctx.stroke();

      // Day-5 Roll Node
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = C.put;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(xRoll, pTop + 26); ctx.lineTo(xRoll, pTop + pH); ctx.stroke();
      ctx.restore();

      roundRect(ctx, xRoll - 82, pTop - 4, 164, 30, 6);
      ctx.fillStyle = 'rgba(192,132,252,0.16)';
      ctx.strokeStyle = C.put;
      ctx.lineWidth = 1.2;
      ctx.fill();
      ctx.stroke();
      dm(ctx, 'Day-5 展期 (8\\to 3天)', xRoll, pTop + 11, { size: 11, color: C.ivory, weight: 'bold', align: 'center' });

      dm(ctx, '\\pi(s)', (xRoll + xPermR) / 2, pTop + pH - 26, { size: 12.5, color: C.gold, weight: 'bold', align: 'center', mathMode: true });
      dm(ctx, '随机配对', (xRoll + xPermR) / 2, pTop + pH - 8, { size: 10, color: C.gold, align: 'center' });

      var permMap = [3, 0, 4, 1, 5, 2];
      for (var rp = 0; rp < 6; rp++) {
        var pts = s50Paths[rp];
        var v1 = 2.794 + (pts[1] - 2.794) * scaleRatio;
        var p2Pts = s50Paths[permMap[rp]];
        var v2 = v1 + (p2Pts[2] - p2Pts[1]) * scaleRatio;
        var isCrisisP = rp === 5;
        var colP = isCrisisP ? C.gold : (rp === 0 ? C.up : C.ref);

        ctx.save();
        ctx.strokeStyle = colP;
        ctx.lineWidth = isCrisisP ? 2.8 : 1.7;
        ctx.globalAlpha = isCrisisP ? 1.0 : 0.74;

        ctx.beginPath();
        ctx.moveTo(xStart, yBase);
        ctx.lineTo(xRoll, yVal(v1));
        ctx.stroke();

        var yP2S = yVal(v1 + (permMap[rp] - 2.5) * 0.04);
        ctx.beginPath();
        ctx.setLineDash([3, 3]);
        ctx.moveTo(xRoll, yVal(v1));
        ctx.lineTo(xPermR, yP2S);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.moveTo(xPermR, yP2S);
        ctx.lineTo(xEnd, yVal(v2));
        ctx.stroke();

        if (rp === 0 || rp === 4 || rp === 5) {
          dm(ctx, v2.toFixed(2), xEnd + 6, yVal(v2), { size: 11.5, color: colP, weight: 'bold', align: 'left', mathMode: true });
        }
        ctx.restore();
      }

      ctx.fillStyle = C.ivory;
      ctx.beginPath(); ctx.arc(xStart, yBase, 4, 0, Math.PI * 2); ctx.fill();
      dm(ctx, '2.794', xStart - 6, yBase, { size: 11, color: C.ivory, weight: 'bold', align: 'right', mathMode: true });

      cam.reset(ctx);
    };
  }

  // =========================================================================
  // SCENE 27 (#w-deep-itm-iv): 760x390 Deep-ITM Put Smile Zoom World
  // =========================================================================
  function initDeepItmIv(data) {
    var root = document.getElementById('w-deep-itm-iv');
    if (!root) return;
    var ctrl = createCinemaStage(root, '深度实值期权隐含波动率乘性比例外推', 390, 7.8);

    var WORLD_W = 760;
    var WORLD_H = 390;
    var CAM_KFS = [
      { p: 0.00, cx: 380, cy: 195, zoom: 1.00 },
      { p: 1.00, cx: 380, cy: 195, zoom: 1.00 }
    ];

    ctrl.onDraw = function (ctx, w, h, t) {
      var p = clamp(t / 7.8, 0, 1);

      var pError   = seg(p, 0.32, 0.52);
      var pCorrect = seg(p, 0.68, 0.88);

      if (p < 0.32) {
        ctrl.setSubtitle('平静期看跌微笑：平值 $S=2.60$ 隐波 $75\\%$，实值 $K=3.10$ 隐波 $120\\%$');
      } else if (p < 0.68) {
        ctrl.setSubtitle('错误做法：平值升至 $88\\%$ 时直接覆盖 $K=3.10$，曲线塌陷至 $88\\%$（套利漏洞！）');
      } else {
        ctrl.setSubtitle('正确做法：整条微笑乘以 $e^{\\Delta\\ln\\text{IV}} = \\times 1.17$，$K=3.10$ 升至 $141\\%$');
      }

      var cam = getCam(ctx, w, h, WORLD_W, WORLD_H, CAM_KFS, p);
      cam.apply(ctx);

      var padL = 62, padR = 40, padT = 46, padB = 56;
      var pw = WORLD_W - padL - padR;
      var ph = WORLD_H - padT - padB;

      dm(ctx, '看跌微笑 $K = 3.10 > S = 2.60$', WORLD_W / 2, 20, {
        size: 13, color: C.ivory, weight: 'bold', align: 'center'
      });

      function xOf(k) { return padL + ((k - 2.40) / 0.90) * pw; }
      function yIv(iv) { return padT + ph - ((iv - 50) / 110) * ph; }

      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      [60, 80, 100, 120, 140, 160].forEach(function (v) {
        var yy = yIv(v);
        ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(WORLD_W - padR, yy); ctx.stroke();
        dm(ctx, v + '\\%', padL - 8, yy, { size: 10.5, color: C.muted, align: 'right', mathMode: true });
      });

      var xAtm = xOf(2.60), xItm = xOf(3.10);
      ctx.beginPath(); ctx.moveTo(xAtm, padT); ctx.lineTo(xAtm, padT + ph); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xItm, padT); ctx.lineTo(xItm, padT + ph); ctx.stroke();

      dm(ctx, 'S = 2.60\\;(\\text{平值})', xAtm, padT + ph + 18, { size: 11, color: C.ivory, align: 'center', mathMode: true });
      dm(ctx, 'K = 3.10\\;(\\text{深实值})', xItm, padT + ph + 18, { size: 11, color: C.put, weight: 'bold', align: 'center', mathMode: true });

      function calmSmile(k) {
        if (k >= 2.60) return 75 + 45 * Math.pow((k - 2.60) / 0.50, 1.25);
        return 75 + 14 * Math.pow((2.60 - k) / 0.20, 1.4);
      }

      // Calm smile
      ctx.save();
      ctx.globalAlpha = lerp(1.0, 0.35, Math.max(pError, pCorrect));
      if (pError > 0.05 || pCorrect > 0.05) ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.ref;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (var i = 0; i <= 60; i++) {
        var kk = lerp(2.42, 3.25, i / 60);
        if (i === 0) ctx.moveTo(xOf(kk), yIv(calmSmile(kk)));
        else ctx.lineTo(xOf(kk), yIv(calmSmile(kk)));
      }
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = C.ref;
      ctx.beginPath(); ctx.arc(xAtm, yIv(75), 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(xItm, yIv(120), 4.5, 0, Math.PI * 2); ctx.fill();
      if (pError < 0.2 && pCorrect < 0.2) {
        dm(ctx, '75\\%', xAtm, yIv(75) + 16, { size: 11.5, color: C.ref, weight: 'bold', align: 'center', mathMode: true });
        dm(ctx, '120\\%', xItm, yIv(120) - 16, { size: 11.5, color: C.ref, weight: 'bold', align: 'center', mathMode: true });
      }
      ctx.restore();

      // Red dashed error collapse
      if (pError > 0.02) {
        ctx.save();
        ctx.globalAlpha = lerp(1.0, 0.28, pCorrect);
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = C.errRed;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (var ei = 0; ei <= 60; ei++) {
          var ek = lerp(2.42, 3.25, ei / 60);
          var eIv = ek < 2.60
            ? calmSmile(ek) * (88 / 75)
            : lerp(calmSmile(ek), 88, pError);
          if (ei === 0) ctx.moveTo(xOf(ek), yIv(eIv));
          else ctx.lineTo(xOf(ek), yIv(eIv));
        }
        ctx.stroke();
        ctx.setLineDash([]);

        var yErrItm = lerp(yIv(120), yIv(88), pError);
        drawArrow(ctx, xItm, yIv(120) + 4, xItm, yErrItm - 4, C.errRed, 2.0);
        ctx.fillStyle = C.errRed;
        ctx.beginPath(); ctx.arc(xAtm, yIv(88), 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(xItm, yErrItm, 5, 0, Math.PI * 2); ctx.fill();

        if (pCorrect < 0.3) {
          dm(ctx, '88\\%', xAtm - 12, yIv(88) - 16, { size: 11.5, color: C.ivory, weight: 'bold', align: 'center', mathMode: true });
          dm(ctx, '❌ 88\\% 降波套利', xItm, yErrItm + 20, { size: 11.5, color: C.errRed, weight: 'bold', align: 'center' });
        }
        ctx.restore();
      }

      // Gold multiplicative lift
      if (pCorrect > 0.02) {
        ctx.save();
        ctx.globalAlpha = pCorrect;
        var mult = lerp(1.0, 1.1735, pCorrect);

        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (var ci = 0; ci <= 60; ci++) {
          var ck = lerp(2.42, 3.25, ci / 60);
          var cIv = calmSmile(ck) * mult;
          if (ci === 0) ctx.moveTo(xOf(ck), yIv(cIv));
          else ctx.lineTo(xOf(ck), yIv(cIv));
        }
        ctx.stroke();

        var yGoldAtm = yIv(75 * mult);
        var yGoldItm = yIv(120 * mult);
        drawArrow(ctx, xAtm, yIv(75) - 4, xAtm, yGoldAtm + 4, C.gold, 1.8);
        drawArrow(ctx, xItm, yIv(120) - 4, xItm, yGoldItm + 4, C.gold, 2.0);

        ctx.fillStyle = C.gold;
        ctx.beginPath(); ctx.arc(xAtm, yGoldAtm, 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(xItm, yGoldItm, 5.5, 0, Math.PI * 2); ctx.fill();

        dm(ctx, '88\\%', xAtm, yGoldAtm - 16, { size: 11.5, color: C.ivory, weight: 'bold', align: 'center', mathMode: true });
        dm(ctx, '✅ \\times 1.17 = 141\\%', xItm - 14, yGoldItm - 18, { size: 12, color: C.gold, weight: 'bold', align: 'center', mathMode: true });
        ctx.restore();
      }

      cam.reset(ctx);
    };
  }

  // =========================================================================
  // SCENE 28 (#w-bs-repricing-matrix): 1200x410 Pricers -> 300x6 Matrix World
  // =========================================================================
  function initBsRepricingMatrix(data) {
    var root = document.getElementById('w-bs-repricing-matrix');
    if (!root) return;
    var ctrl = createCinemaStage(root, '情景转化为两期优化矩阵', 410, 8.4);

    var row28Vals = [-24.99, -29.04, 18.40, 15.71, 14.20, -8.65];

    var WORLD_W = 1500;
    var WORLD_H = 410;
    var CAM_KFS = [
      { p: 0.00, cx: 385,  cy: 205, zoom: 1.00 },
      { p: 0.30, cx: 385,  cy: 205, zoom: 1.00 },
      { p: 0.40, cx: 820,  cy: 205, zoom: 1.00 },
      { p: 0.65, cx: 820,  cy: 205, zoom: 1.00 },
      { p: 0.75, cx: 1115, cy: 205, zoom: 1.00 },
      { p: 1.00, cx: 1115, cy: 205, zoom: 1.00 }
    ];

    ctrl.onDraw = function (ctx, w, h, t) {
      var p = clamp(t / 8.4, 0, 1);

      if (p < 0.35) {
        ctrl.setSubtitle('情景 #28 经现货损益 ($h_1=-24.99\\%$) 与期货/BS重定价 ($\\Sigma_{1,\\text{期}}=-29.04\\%$, $\\Sigma_{1,\\text{权}}=+18.40\\%$)');
      } else if (p < 0.70) {
        ctrl.setSubtitle('填入 $300 \\times 6$ 矩阵第 #28 行（$\\Sigma = $ 单位合约盈亏表）');
      } else {
        ctrl.setSubtitle('$300 \\times 6\\;(h, \\Sigma)$ 两期矩阵填满，送入凸优化求解器');
      }

      var cam = getTrackCam(ctx, w, h, WORLD_W, WORLD_H, CAM_KFS, p);
      cam.apply(ctx);

      // ---------------------------------------------------------------------
      // LEFT ZONE (x: 30..260): Scenario #28 Input
      // ---------------------------------------------------------------------
      roundRect(ctx, 30, 96, 230, 210, 10);
      ctx.fillStyle = C.panel;
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 1.6;
      ctx.fill();
      ctx.stroke();

      dm(ctx, '情景 \\#28', 145, 126, { size: 14, color: C.gold, weight: 'bold', align: 'center' });
      dm(ctx, '510880: -24.99\\%', 145, 174, { size: 13.5, color: C.down, weight: 'bold', align: 'center', mathMode: true });
      dm(ctx, '510050: -29.04\\%', 145, 214, { size: 13.5, color: C.fut, weight: 'bold', align: 'center', mathMode: true });
      dm(ctx, '\\text{IV}: +15.37\\%', 145, 254, { size: 13.5, color: C.put, weight: 'bold', align: 'center', mathMode: true });

      // ---------------------------------------------------------------------
      // CENTER ZONE (x: 310..620): Two Pricers
      // ---------------------------------------------------------------------
      drawArrow(ctx, 264, 165, 306, 130, C.down, 2.2);
      drawArrow(ctx, 264, 235, 306, 265, C.put, 2.2);

      // Pricer 1: Spot
      roundRect(ctx, 310, 68, 310, 114, 10);
      ctx.fillStyle = 'rgba(38,166,154,0.10)';
      ctx.strokeStyle = C.down;
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
      dm(ctx, '现货直接损益', 465, 96, { size: 13.5, color: C.down, weight: 'bold', align: 'center' });
      dm(ctx, 'h_1 = -24.99\\%', 465, 140, { size: 15.5, color: C.ivory, weight: 'bold', align: 'center', mathMode: true });

      // Pricer 2: Futures / BS
      roundRect(ctx, 310, 206, 310, 136, 10);
      ctx.fillStyle = 'rgba(192,132,252,0.10)';
      ctx.strokeStyle = C.put;
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
      dm(ctx, '期货 / BS 重定价', 465, 232, { size: 13.5, color: C.put, weight: 'bold', align: 'center' });
      dm(ctx, '\\Sigma_{1,\\text{期}} = -29.04\\%', 465, 272, { size: 14.5, color: C.fut, weight: 'bold', align: 'center', mathMode: true });
      dm(ctx, '\\Sigma_{1,\\text{权}} = +18.40\\%', 465, 308, { size: 14.5, color: C.up, weight: 'bold', align: 'center', mathMode: true });

      // Arrows into Matrix Row #28
      drawArrow(ctx, 624, 160, 728, 174, C.gold, 2.4);
      drawArrow(ctx, 624, 260, 728, 186, C.gold, 2.4);

      // ---------------------------------------------------------------------
      // RIGHT ZONE (x: 740..1460): 300 x 6 Matrix
      // ---------------------------------------------------------------------
      var matX = 750, matW = 710, matY = 86, matH = 264;
      var nRows = 12, colW = matW / 6, rowH = matH / nRows;

      dm(ctx, '第1期', matX + matW * 0.25, 24, { size: 13, color: C.fut, weight: 'bold', align: 'center' });
      dm(ctx, '第2期', matX + matW * 0.75, 24, { size: 13, color: C.put, weight: 'bold', align: 'center' });

      var zhHeaders = ['现货', '期货', '期权', '2期现货', '2期期货', '2期期权'];
      var symHeaders = ['h_1', '\\Sigma_{1,\\text{期}}', '\\Sigma_{1,\\text{权}}', 'h_2', '\\Sigma_{2,\\text{期}}', '\\Sigma_{2,\\text{权}}'];
      for (var cn = 0; cn < 6; cn++) {
        var hx = matX + (cn + 0.5) * colW;
        dm(ctx, zhHeaders[cn], hx, 48, { size: 11, color: C.ivory, weight: 'bold', align: 'center' });
        dm(ctx, symHeaders[cn], hx, 68, { size: 12, color: cn < 3 ? C.fut : C.put, weight: 'bold', align: 'center', mathMode: true });
      }

      var sampleRow = 3;
      var pAllRows = segOut(p, 0.58, 0.85);
      var visCount = pAllRows > 0.02 ? Math.ceil(nRows * pAllRows) : 0;

      for (var r = 0; r < nRows; r++) {
        var isSample = r === sampleRow;
        if (!isSample && r >= visCount) continue;

        var ry = matY + r * rowH;
        if (isSample) {
          dm(ctx, '\\#28', matX - 8, ry + rowH / 2, { size: 11, color: C.gold, weight: 'bold', align: 'right', mathMode: true });
        } else if (r === 0) {
          dm(ctx, '\\#1', matX - 8, ry + rowH / 2, { size: 10, color: C.muted, align: 'right', mathMode: true });
        } else if (r === nRows - 1) {
          dm(ctx, '\\#300', matX - 8, ry + rowH / 2, { size: 10, color: C.muted, align: 'right', mathMode: true });
        }

        for (var c = 0; c < 6; c++) {
          var val = isSample ? row28Vals[c] : Math.sin((r + 1) * 3.7 + c * 1.9) * 14.0;
          var intensity = clamp(Math.abs(val) / 28.0, 0.14, 0.72);
          ctx.fillStyle = val >= 0
            ? 'rgba(239,83,80,' + intensity.toFixed(2) + ')'
            : 'rgba(38,166,154,' + intensity.toFixed(2) + ')';
          ctx.fillRect(matX + c * colW + 1.5, ry + 1.5, colW - 3, rowH - 3);

          if (isSample) {
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.4;
            ctx.strokeRect(matX + c * colW + 1.5, ry + 1.5, colW - 3, rowH - 3);
            var txt = (val >= 0 ? '+' : '') + val.toFixed(2) + '\\%';
            dm(ctx, txt, matX + (c + 0.5) * colW, ry + rowH / 2, {
              size: 10.5, color: C.ivory, weight: 'bold', align: 'center', mathMode: true
            });
          }
        }
      }

      // Outer gold frame + legend
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2;
      roundRect(ctx, matX - 3, matY - 3, matW + 6, matH + 6, 8);
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.ivory;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(matX + matW / 2, matY - 6); ctx.lineTo(matX + matW / 2, matY + matH + 6); ctx.stroke();
      ctx.restore();

      dm(ctx, '\\Sigma = \\text{单位合约盈亏表}', matX, matY + matH + 22, {
        size: 11.5, color: C.gold, weight: 'bold', align: 'left', mathMode: true
      });
      dm(ctx, '300 \\times 6\\;(h, \\Sigma) \\to \\text{凸优化}', matX + matW, matY + matH + 22, {
        size: 12, color: C.gold, weight: 'bold', align: 'right', mathMode: true
      });

      cam.reset(ctx);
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
