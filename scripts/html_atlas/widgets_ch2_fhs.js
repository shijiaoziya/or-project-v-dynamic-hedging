/**
 * Documentary Canvas Widgets for Chapter 2B (Paired FHS, Deep-ITM IV & Batch BS Repricing)
 * Exposes: window.initWidgetsCh2Fhs(data)
 *
 * Scenes:
 *  - Scene 26 (#w-fhs-pipeline-6scen) : 四站式连续情景生成流水线 (440px + σ̂ slider)
 *  - Scene 27 (#w-deep-itm-iv)        : 深度实值期权隐含波动率乘性比例外推 (390px)
 *  - Scene 28 (#w-bs-repricing-matrix): 情景转化为两期优化矩阵 (410px)
 */
(function (global) {
  'use strict';

  var C = {
    bg: '#0b0f19',
    panel: 'rgba(15,23,42,0.78)',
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
  // SCENE 26 (#w-fhs-pipeline-6scen): 四站式连续情景生成流水线 (440px + σ̂ slider)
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

    ctrl.onDraw = function (ctx, w, h, t) {
      var padL = 36, padR = 28, padT = 16, padB = 64;
      var pw = w - padL - padR;
      var ph = h - padT - padB;

      var p = clamp(t / 10.0, 0, 1);
      var sig = sigmaPct / 100;
      var scaleRatio = sig / baseSigma;

      var activeStation = p < 0.32 ? 1 : (p < 0.70 ? 2 : 4);

      if (p < 0.32) {
        ctrl.setSubtitle('① 历史成对抽样：从 $500$ 日池同日捆绑 $(510880 + 510050 + \\text{IV})$ 有放回抽取 $300$ 组真实片段');
      } else if (p < 0.70) {
        ctrl.setSubtitle('② 去量纲与 ③ 重标度：情景 #28 先 $\\div 2.09\\% = -2.39\\sigma$，再 $\\times\\hat{\\sigma}=' + sigmaPct.toFixed(2) + '\\%$ 拉伸');
      } else {
        ctrl.setSubtitle('④ 乱序拼 $10$ 日路径：第 $1$ 期至 Day-5 展期节点（剩余 $8\\to 3$ 天换月），经 $\\pi(s)$ 随机配对第 $2$ 期');
      }

      // -----------------------------------------------------------------------
      // TOP PROGRESS RAIL (Always visible: ① → ② → ③ → ④)
      // -----------------------------------------------------------------------
      var railY = padT + 4;
      var railH = 26;
      var sigmaBoxW = 104;
      var railTotalW = pw - sigmaBoxW - 10;
      var stW = (railTotalW - 36) / 4;
      var stations = [
        { num: 1, label: '① 历史成对抽样' },
        { num: 2, label: '② $\\div$旧尺去量纲' },
        { num: 3, label: '③ $\\times$今日尺 $\\hat{\\sigma}$' },
        { num: 4, label: '④ 乱序拼 10 日路径' }
      ];

      for (var st = 0; st < 4; st++) {
        var sx = padL + st * (stW + 12);
        var isCurrent = (activeStation === 1 && st === 0) ||
                        (activeStation === 2 && (st === 1 || st === 2)) ||
                        (activeStation === 4 && st === 3);
        var isDone = (activeStation === 2 && st === 0) ||
                     (activeStation === 4 && st < 3);

        roundRect(ctx, sx, railY, stW, railH, 6);
        ctx.fillStyle = isCurrent
          ? 'rgba(247,183,49,0.16)'
          : (isDone ? 'rgba(38,166,154,0.12)' : 'rgba(148,163,184,0.06)');
        ctx.strokeStyle = isCurrent
          ? C.gold
          : (isDone ? C.down : 'rgba(148,163,184,0.18)');
        ctx.lineWidth = isCurrent ? 1.5 : 1;
        ctx.fill();
        ctx.stroke();

        dm(ctx, stations[st].label, sx + stW / 2, railY + railH / 2, {
          size: 10.5,
          color: isCurrent ? C.gold : (isDone ? C.down : C.muted),
          weight: isCurrent ? 'bold' : 'normal',
          align: 'center'
        });

        if (st < 3) {
          drawArrow(ctx, sx + stW + 2, railY + railH / 2, sx + stW + 10, railY + railH / 2,
            isDone || isCurrent ? C.gold : C.muted, 1.3);
        }
      }

      // Live sigma_hat badge on top-right
      roundRect(ctx, padL + railTotalW + 10, railY, sigmaBoxW, railH, 6);
      ctx.fillStyle = 'rgba(247,183,49,0.14)';
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 1.2;
      ctx.fill();
      ctx.stroke();
      dm(ctx, '\\hat{\\sigma} = ' + sigmaPct.toFixed(2) + '\\%', padL + railTotalW + 10 + sigmaBoxW / 2, railY + railH / 2, {
        size: 11, color: C.gold, weight: 'bold', align: 'center', mathMode: true
      });

      // -----------------------------------------------------------------------
      // BEAT 1 (0..32%, visible at 18%): Station ① 6 real 5-day K-line cards
      // -----------------------------------------------------------------------
      var b1Alpha = segOut(p, 0.0, 0.04) * (1 - seg(p, 0.30, 0.33));
      if (b1Alpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = b1Alpha;

        // Clear bundle tag & pool counter
        var tagY = railY + railH + 14;
        roundRect(ctx, padL, tagY, 276, 22, 6);
        ctx.fillStyle = 'rgba(56,189,248,0.12)';
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();
        dm(ctx, '同日捆绑 $(510880 + 510050 + \\text{IV})$', padL + 138, tagY + 11, {
          size: 10.5, color: C.fut, weight: 'bold', align: 'center'
        });

        roundRect(ctx, w - padR - 230, tagY, 230, 22, 6);
        ctx.fillStyle = 'rgba(247,183,49,0.12)';
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();
        dm(ctx, '$500$ 日池 $\\to$ 有放回抽 $300$ 组', w - padR - 115, tagY + 11, {
          size: 10.5, color: C.gold, weight: 'bold', align: 'center'
        });

        var cardW = (pw - 50) / 6;
        var cardY = tagY + 32;
        var cardH = 196;
        var cardReveal = segOut(p, 0.01, 0.14);

        for (var sIdx = 0; sIdx < 6; sIdx++) {
          var sc = scenarios[sIdx];
          var isCrisis = sIdx === 5;
          var cx = padL + sIdx * (cardW + 10);

          roundRect(ctx, cx, cardY, cardW, cardH, 8);
          ctx.fillStyle = isCrisis ? 'rgba(38,166,154,0.10)' : 'rgba(148,163,184,0.06)';
          ctx.strokeStyle = isCrisis ? C.gold : 'rgba(148,163,184,0.20)';
          ctx.lineWidth = isCrisis ? 1.8 : 1;
          ctx.fill();
          ctx.stroke();

          // #idx badge
          var badgeW = 42;
          roundRect(ctx, cx + (cardW - badgeW) / 2, cardY + 8, badgeW, 16, 4);
          ctx.fillStyle = isCrisis ? 'rgba(247,183,49,0.22)' : 'rgba(148,163,184,0.14)';
          ctx.fill();
          dm(ctx, '\\#' + sc.idx_in_pool, cx + cardW / 2, cardY + 16, {
            size: 10, color: isCrisis ? C.gold : C.num, weight: 'bold', align: 'center', mathMode: true
          });

          // Clean label
          dm(ctx, SHORT_LABELS[sIdx], cx + cardW / 2, cardY + 34, {
            size: 11, color: C.ivory, weight: 'bold', align: 'center'
          });

          // 5-day candlesticks
          var closes = sc.closes_spot || [3, 3, 3, 3, 3];
          var opens = sc.opens_spot || closes;
          var highs = sc.highs_spot || closes;
          var lows = sc.lows_spot || closes;
          var allV = highs.concat(lows);
          var mn = Math.min.apply(null, allV);
          var mx = Math.max.apply(null, allV);
          var span = Math.max(mx - mn, 0.01);

          var nCandles = Math.max(1, Math.round(5 * cardReveal));
          for (var d = 0; d < nCandles; d++) {
            var kx = cx + 14 + d * ((cardW - 28) / 4);
            var yO = cardY + 48 + (1 - clamp((opens[d] - mn) / span, 0, 1)) * 96;
            var yC = cardY + 48 + (1 - clamp((closes[d] - mn) / span, 0, 1)) * 96;
            var yH = cardY + 48 + (1 - clamp((highs[d] - mn) / span, 0, 1)) * 96;
            var yL = cardY + 48 + (1 - clamp((lows[d] - mn) / span, 0, 1)) * 96;
            var isUp = closes[d] >= opens[d];
            ctx.strokeStyle = isUp ? C.up : C.down;
            ctx.fillStyle = isUp ? C.up : C.down;
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(kx, yH); ctx.lineTo(kx, yL); ctx.stroke();
            ctx.fillRect(kx - 3.5, Math.min(yO, yC), 7, Math.max(2.5, Math.abs(yC - yO)));
          }

          var retStr = (sc.r5_spot >= 0 ? '+' : '') + (sc.r5_spot * 100).toFixed(2) + '\\%';
          dm(ctx, retStr, cx + cardW / 2, cardY + cardH - 26, {
            size: 11.5, color: sc.r5_spot >= 0 ? C.up : C.down, weight: 'bold', align: 'center', mathMode: true
          });

          var ivStr = '\\text{IV}: ' + (sc.dlog_iv >= 0 ? '+' : '') + (sc.dlog_iv * 100).toFixed(1) + '\\%';
          dm(ctx, ivStr, cx + cardW / 2, cardY + cardH - 11, {
            size: 9.5, color: C.put, align: 'center', mathMode: true
          });
        }

        // Bottom 500-day pool filmstrip
        var stripY = padT + ph - 26;
        ctx.fillStyle = 'rgba(148,163,184,0.10)';
        roundRect(ctx, padL, stripY, pw, 18, 4);
        ctx.fill();
        for (var e = 0; e < 64; e++) {
          var ex = padL + (e / 63) * (pw - 8) + 4;
          ctx.fillStyle = e === 4 ? C.gold : 'rgba(148,163,184,0.28)';
          ctx.fillRect(ex, stripY + 3, 2, 12);
        }
        dm(ctx, '2022-09-14', padL, stripY + 28, { size: 10, color: C.title, align: 'left' });
        dm(ctx, '2024-10-11 (500日历史池)', w - padR, stripY + 28, { size: 10, color: C.title, align: 'right' });

        ctx.restore();
      }

      // -----------------------------------------------------------------------
      // BEAT 2 (32..70%, visible at 55%): Station ② & ③ Live #28 Trace + 6 Bars
      // -----------------------------------------------------------------------
      var b2Alpha = seg(p, 0.30, 0.34) * (1 - seg(p, 0.68, 0.72));
      if (b2Alpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = b2Alpha;

        var pDeDim = segOut(p, 0.32, 0.42);
        var pStretch = segOut(p, 0.40, 0.52);

        var traceY = railY + railH + 14;
        var traceH = 104;
        var boxW = (pw - 36) / 3;

        // Box 1: Raw Scenario #28
        roundRect(ctx, padL, traceY, boxW, traceH, 8);
        ctx.fillStyle = C.panel;
        ctx.strokeStyle = C.down;
        ctx.lineWidth = 1.4;
        ctx.fill();
        ctx.stroke();
        dm(ctx, '情景 \\#28 原始 5 日冲击', padL + boxW / 2, traceY + 18, { size: 11, color: C.ivory, weight: 'bold', align: 'center' });
        dm(ctx, '510880: -4.99\\%', padL + boxW / 2, traceY + 46, { size: 13, color: C.down, weight: 'bold', align: 'center', mathMode: true });
        dm(ctx, '事前旧尺\\;\\sigma_{t-5} = 2.09\\%', padL + boxW / 2, traceY + 74, { size: 11, color: C.title, align: 'center', mathMode: true });

        drawArrow(ctx, padL + boxW + 3, traceY + traceH / 2, padL + boxW + 15, traceY + traceH / 2, C.gold, 1.8);

        // Box 2: Station ② ÷ 旧尺 去量纲
        var b2X = padL + boxW + 18;
        roundRect(ctx, b2X, traceY, boxW, traceH, 8);
        ctx.fillStyle = C.panel;
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 1.5;
        ctx.fill();
        ctx.stroke();
        dm(ctx, '② $\\div$ 旧尺去量纲标准化', b2X + boxW / 2, traceY + 18, { size: 11, color: C.fut, weight: 'bold', align: 'center' });
        dm(ctx, '-4.99\\% \\div 2.09\\% = -2.39\\sigma', b2X + boxW / 2, traceY + 50, { size: 12.5, color: C.gold, weight: 'bold', align: 'center', mathMode: true });
        dm(ctx, '剥离波动率后的纯冲击', b2X + boxW / 2, traceY + 78, { size: 10, color: C.title, align: 'center' });

        drawArrow(ctx, b2X + boxW + 3, traceY + traceH / 2, b2X + boxW + 15, traceY + traceH / 2, C.gold, 1.8);

        // Box 3: Station ③ × 今日预测尺 σ̂
        var b3X = b2X + boxW + 18;
        roundRect(ctx, b3X, traceY, boxW, traceH, 8);
        ctx.fillStyle = 'rgba(247,183,49,0.08)';
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.6;
        ctx.fill();
        ctx.stroke();
        dm(ctx, '③ $\\times$ 今日尺 $\\hat{\\sigma} = ' + sigmaPct.toFixed(2) + '\\%$', b3X + boxW / 2, traceY + 18, { size: 11, color: C.gold, weight: 'bold', align: 'center' });

        var r880 = (-2.3911 * sig * 100).toFixed(2);
        var r050 = (-2.7788 * sig * 100).toFixed(2);
        var rIv  = (+1.4707 * sig * 100).toFixed(2);
        dm(ctx, '510880: ' + r880 + '\\%', b3X + boxW / 2, traceY + 42, { size: 11.5, color: C.down, weight: 'bold', align: 'center', mathMode: true });
        dm(ctx, '510050: ' + r050 + '\\%', b3X + boxW / 2, traceY + 62, { size: 11.5, color: C.fut, weight: 'bold', align: 'center', mathMode: true });
        dm(ctx, '\\text{IV}: +' + rIv + '\\%', b3X + boxW / 2, traceY + 82, { size: 11.5, color: C.put, weight: 'bold', align: 'center', mathMode: true });

        // Bottom Panel: All 6 representative bars stretching proportionally
        var barAreaY = traceY + traceH + 18;
        var barAreaH = (padT + ph) - barAreaY - 8;
        var midY = barAreaY + barAreaH * 0.50;

        roundRect(ctx, padL, barAreaY, pw, barAreaH, 8);
        ctx.fillStyle = 'rgba(148,163,184,0.04)';
        ctx.strokeStyle = C.panelBorder;
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();

        dm(ctx, '6 个代表情景等比例拉伸对比 ($z \\to z \\times \\hat{\\sigma}$)', padL + 12, barAreaY + 14, {
          size: 10.5, color: C.title, align: 'left'
        });

        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(padL + 14, midY); ctx.lineTo(w - padR - 14, midY); ctx.stroke();

        var maxRet = 0.30;
        var maxPx = barAreaH * 0.34;
        var colSpan = (pw - 40) / 6;

        for (var k = 0; k < 6; k++) {
          var sck = scenarios[k];
          var bx = padL + 20 + (k + 0.5) * colSpan;
          var isC = k === 5;
          // Before stretch: standardized z * 2.09% (or scaled visual unit); after stretch: z * sig
          var effScale = lerp(0.025, sig, pStretch);
          var retVal = sck.z_spot * effScale;
          var barPx = clamp((retVal / maxRet) * maxPx, -maxPx, maxPx);

          // Ghost unstretched bar (z * 0.025)
          var ghostPx = clamp((sck.z_spot * 0.025 / maxRet) * maxPx, -maxPx, maxPx);
          ctx.fillStyle = 'rgba(148,163,184,0.18)';
          ctx.fillRect(bx - 14, midY - Math.max(0, ghostPx), 28, Math.max(2, Math.abs(ghostPx)));

          // Stretched bar
          ctx.fillStyle = sck.z_spot >= 0 ? C.up : (isC ? C.gold : C.down);
          ctx.fillRect(bx - 14, midY - Math.max(0, barPx), 28, Math.max(3, Math.abs(barPx)));

          var lblY = barPx >= 0 ? midY - barPx - 12 : midY - barPx + 12;
          var dispStr = pStretch < 0.3
            ? ((sck.z_spot >= 0 ? '+' : '') + sck.z_spot.toFixed(2) + '\\sigma')
            : ((retVal >= 0 ? '+' : '') + (retVal * 100).toFixed(1) + '\\%');
          dm(ctx, dispStr, bx, lblY, {
            size: 10.5, color: isC ? C.gold : (sck.z_spot >= 0 ? C.up : C.down), weight: 'bold', align: 'center', mathMode: true
          });

          dm(ctx, '\\#' + sck.idx_in_pool + ' ' + SHORT_LABELS[k], bx, barAreaY + barAreaH - 12, {
            size: 9.5, color: isC ? C.gold : C.title, weight: isC ? 'bold' : 'normal', align: 'center'
          });
        }

        ctx.restore();
      }

      // -----------------------------------------------------------------------
      // BEAT 3 (70..100%, visible at 90%): Station ④ Two-Period 10-Day Paths
      // -----------------------------------------------------------------------
      var b3Alpha = seg(p, 0.68, 0.72);
      if (b3Alpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = b3Alpha;

        var pPath1 = segOut(p, 0.70, 0.79);
        var pPerm  = segOut(p, 0.76, 0.84);
        var pPath2 = segOut(p, 0.81, 0.90);

        var fieldY = railY + railH + 28;
        var fieldH = (padT + ph) - fieldY - 14;
        var xStart = padL + 42;
        var xRoll  = padL + pw * 0.46;
        var xPermR = padL + pw * 0.56;
        var xEnd   = w - padR - 42;

        // Period headers
        dm(ctx, '第 1 期 ($D_0 \\to D_5$)', (xStart + xRoll) / 2, fieldY - 12, {
          size: 11.5, color: C.fut, weight: 'bold', align: 'center'
        });
        dm(ctx, '第 2 期 ($D_5 \\to D_{10}$)', (xPermR + xEnd) / 2, fieldY - 12, {
          size: 11.5, color: C.put, weight: 'bold', align: 'center'
        });

        var sMin = 1.85, sMax = 3.65;
        function yVal(v) {
          return fieldY + fieldH - clamp((v - sMin) / (sMax - sMin), 0, 1) * fieldH;
        }

        // Baseline S0 = 2.794
        var yBase = yVal(2.794);
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(xStart, yBase); ctx.lineTo(xEnd, yBase); ctx.stroke();

        // Day-5 Roll Node vertical line
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(xRoll, fieldY + 18); ctx.lineTo(xRoll, fieldY + fieldH); ctx.stroke();
        ctx.restore();

        // Roll node badge
        roundRect(ctx, xRoll - 92, fieldY + 2, 184, 34, 6);
        ctx.fillStyle = 'rgba(192,132,252,0.14)';
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 1.2;
        ctx.fill();
        ctx.stroke();
        dm(ctx, 'Day-5 展期节点', xRoll, fieldY + 12, { size: 10.5, color: C.put, weight: 'bold', align: 'center' });
        dm(ctx, '剩余 $8 \\to 3$ 天，触发 T-5 换月新约', xRoll, fieldY + 26, { size: 9.5, color: C.ivory, align: 'center' });

        // Permutation label between xRoll and xPermR
        if (pPerm > 0.05) {
          dm(ctx, '\\pi(s)', (xRoll + xPermR) / 2, fieldY + fieldH - 38, {
            size: 12, color: C.gold, weight: 'bold', align: 'center', mathMode: true
          });
          dm(ctx, '随机配对第 2 期', (xRoll + xPermR) / 2, fieldY + fieldH - 14, {
            size: 9.5, color: C.gold, align: 'center'
          });
        }

        // Draw 6 clean Period 1 -> Perm -> Period 2 paths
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
          ctx.lineWidth = isCrisisP ? 2.6 : 1.7;
          ctx.globalAlpha = isCrisisP ? 1.0 : 0.72;

          // Period 1 segment
          ctx.beginPath();
          ctx.moveTo(xStart, yBase);
          ctx.lineTo(lerp(xStart, xRoll, pPath1), lerp(yBase, yVal(v1), pPath1));
          ctx.stroke();

          // Clean permutation connector (6 readable curves, NOT a dense mesh)
          if (pPerm > 0.02) {
            var yP1End = yVal(v1);
            var yP2Start = yVal(v1 + (permMap[rp] - 2.5) * 0.04);
            ctx.beginPath();
            ctx.setLineDash([3, 3]);
            ctx.moveTo(xRoll, yP1End);
            ctx.lineTo(lerp(xRoll, xPermR, pPerm), lerp(yP1End, yP2Start, pPerm));
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Period 2 segment
          if (pPath2 > 0.02) {
            var yP2S = yVal(v1 + (permMap[rp] - 2.5) * 0.04);
            ctx.beginPath();
            ctx.moveTo(xPermR, yP2S);
            ctx.lineTo(lerp(xPermR, xEnd, pPath2), lerp(yP2S, yVal(v2), pPath2));
            ctx.stroke();

            if (pPath2 > 0.8 && (rp === 0 || rp === 4 || rp === 5)) {
              dm(ctx, v2.toFixed(2), xEnd + 6, yVal(v2), {
                size: 10.5, color: colP, weight: 'bold', align: 'left', mathMode: true
              });
            }
          }
          ctx.restore();
        }

        // Start & End labels
        ctx.fillStyle = C.ivory;
        ctx.beginPath(); ctx.arc(xStart, yBase, 4, 0, Math.PI * 2); ctx.fill();
        dm(ctx, '2.794', xStart - 6, yBase, { size: 10.5, color: C.ivory, weight: 'bold', align: 'right', mathMode: true });

        dm(ctx, 'S = 300\\text{ 条 }10\\text{ 日路径}', w - padR, fieldY + fieldH - 6, {
          size: 11, color: C.gold, weight: 'bold', align: 'right', mathMode: true
        });

        ctx.restore();
      }
    };
  }

  // =========================================================================
  // SCENE 27 (#w-deep-itm-iv): 深度实值期权隐含波动率乘性比例外推 (390px)
  // =========================================================================
  function initDeepItmIv(data) {
    var root = document.getElementById('w-deep-itm-iv');
    if (!root) return;
    var ctrl = createCinemaStage(root, '深度实值期权隐含波动率乘性比例外推', 390, 7.8);

    ctrl.onDraw = function (ctx, w, h, t) {
      var padL = 56, padR = 36, padT = 46, padB = 56;
      var pw = w - padL - padR;
      var ph = h - padT - padB;

      var p = clamp(t / 7.8, 0, 1);

      // Beats:
      // Beat 1: 0..32% -> Calm smile (平值 75%, K=3.10 120%)
      // Beat 2: 32..68% -> Crash: ATM 75%->88%, dashed red error collapses K=3.10 to 88%
      // Beat 3: 68..100% -> Solid gold/purple correct path: × e^{Δln IV} = ×1.17 -> 141%
      var pSmile   = segOut(p, 0.0, 0.16);
      var pError   = seg(p, 0.32, 0.50);
      var pCorrect = seg(p, 0.68, 0.86);

      if (p < 0.32) {
        ctrl.setSubtitle('平静期看跌期权微笑：平值 $S=2.60$ 隐波 $75\\%$，深度实值 $K=3.10$ 隐波 $120\\%$');
      } else if (p < 0.68) {
        ctrl.setSubtitle('错误做法：暴跌时平值升至 $88\\%$，若直接覆盖 $K=3.10$，曲线塌陷到 $88\\%$（暴跌反而降波，出现套利漏洞！）');
      } else {
        ctrl.setSubtitle('正确做法：整条曲线乘以 $e^{\\Delta\\ln\\text{IV}} = \\times 1.17$，$K=3.10$ 同步升至 $141\\%$，无套利！');
      }

      // Explicit top title inside canvas
      dm(ctx, '看跌期权波动率微笑 (行权价 $K = 3.10 >$ 现价 $S = 2.60 \\to$ 深度实值)', w / 2, 18, {
        size: 12, color: C.ivory, weight: 'bold', align: 'center'
      });

      function xOf(k) { return padL + ((k - 2.40) / 0.90) * pw; }
      function yIv(iv) { return padT + ph - ((iv - 50) / 110) * ph; }

      // Grid & axes
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      [60, 80, 100, 120, 140, 160].forEach(function (v) {
        var yy = yIv(v);
        ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(w - padR, yy); ctx.stroke();
        dm(ctx, v + '\\%', padL - 8, yy, { size: 10, color: C.muted, align: 'right', mathMode: true });
      });

      var xAtm = xOf(2.60), xItm = xOf(3.10);
      ctx.beginPath(); ctx.moveTo(xAtm, padT); ctx.lineTo(xAtm, padT + ph); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xItm, padT); ctx.lineTo(xItm, padT + ph); ctx.stroke();

      dm(ctx, 'S = 2.60\\;(\\text{平值})', xAtm, padT + ph + 16, { size: 10.5, color: C.ivory, align: 'center', mathMode: true });
      dm(ctx, 'K = 3.10\\;(\\text{深度实值})', xItm, padT + ph + 16, { size: 10.5, color: C.put, weight: 'bold', align: 'center', mathMode: true });

      // Calm smile: 75% at K=2.60, 120% at K=3.10
      function calmSmile(k) {
        if (k >= 2.60) return 75 + 45 * Math.pow((k - 2.60) / 0.50, 1.25);
        return 75 + 14 * Math.pow((2.60 - k) / 0.20, 1.4);
      }

      // Draw calm smile (fades to reference after Beat 1)
      ctx.save();
      ctx.globalAlpha = lerp(1.0, 0.35, Math.max(pError, pCorrect));
      if (pError > 0.05 || pCorrect > 0.05) ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.ref;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      var maxK = lerp(2.42, 3.25, Math.max(0.08, pSmile));
      for (var i = 0; i <= 60; i++) {
        var kk = lerp(2.42, maxK, i / 60);
        if (i === 0) ctx.moveTo(xOf(kk), yIv(calmSmile(kk)));
        else ctx.lineTo(xOf(kk), yIv(calmSmile(kk)));
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Calm dots
      if (pSmile > 0.6) {
        ctx.fillStyle = C.ref;
        ctx.beginPath(); ctx.arc(xAtm, yIv(75), 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(xItm, yIv(120), 4.5, 0, Math.PI * 2); ctx.fill();
        if (pError < 0.2 && pCorrect < 0.2) {
          dm(ctx, '平值\\;75\\%', xAtm, yIv(75) + 16, { size: 11.5, color: C.ref, weight: 'bold', align: 'center', mathMode: true });
          dm(ctx, 'K=3.10:\\;120\\%', xItm, yIv(120) - 16, { size: 11.5, color: C.ref, weight: 'bold', align: 'center', mathMode: true });
        }
      }
      ctx.restore();

      // Beat 2: Red dashed error path (ATM jumps 75% -> 88%, naive overwrite collapses K=3.10 to 88%)
      if (pError > 0.02) {
        var errAlpha = lerp(1.0, 0.28, pCorrect);
        ctx.save();
        ctx.globalAlpha = errAlpha;

        // Error curve from K=2.42 to 3.25: rises on left, then flattens/collapses to 88% for K >= 2.60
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
          dm(ctx, '平值\\;75\\% \\to 88\\%\\;(\\Delta\\ln\\text{IV}=+0.16)', xAtm - 10, yIv(88) - 18, {
            size: 11, color: C.ivory, weight: 'bold', align: 'center', mathMode: true
          });
          dm(ctx, '覆盖为\\;88\\%', xItm, yErrItm + 16, {
            size: 11, color: C.errRed, weight: 'bold', align: 'center', mathMode: true
          });
          roundRect(ctx, xItm - 92, yErrItm + 28, 184, 24, 5);
          ctx.fillStyle = 'rgba(244,63,94,0.16)';
          ctx.strokeStyle = C.errRed;
          ctx.lineWidth = 1.2;
          ctx.fill();
          ctx.stroke();
          dm(ctx, '❌ 暴跌反而降波？套利漏洞！', xItm, yErrItm + 40, {
            size: 10.5, color: C.errRed, weight: 'bold', align: 'center'
          });
        }
        ctx.restore();
      }

      // Beat 3: Solid gold/purple correct multiplicative extrapolation (×1.17 -> 88% & 141%)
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

        dm(ctx, '平值\\;88\\%', xAtm, yGoldAtm - 16, { size: 11.5, color: C.ivory, weight: 'bold', align: 'center', mathMode: true });
        dm(ctx, '120\\% \\times 1.17 = 141\\%', xItm - 12, yGoldItm - 16, { size: 11.5, color: C.gold, weight: 'bold', align: 'center', mathMode: true });

        roundRect(ctx, padL + 8, padT + 6, 260, 26, 6);
        ctx.fillStyle = 'rgba(247,183,49,0.14)';
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.2;
        ctx.fill();
        ctx.stroke();
        dm(ctx, '✅ 乘性外推 $\\times e^{\\Delta\\ln\\text{IV}} = \\times 1.17$ (无套利)', padL + 138, padT + 19, {
          size: 11, color: C.gold, weight: 'bold', align: 'center'
        });
        ctx.restore();
      }
    };
  }

  // =========================================================================
  // SCENE 28 (#w-bs-repricing-matrix): 情景转化为两期优化矩阵 (410px)
  // =========================================================================
  function initBsRepricingMatrix(data) {
    var root = document.getElementById('w-bs-repricing-matrix');
    if (!root) return;
    var ctrl = createCinemaStage(root, '情景转化为两期优化矩阵', 410, 8.4);

    // Scenario #28 exact 6-column values:
    // Period 1: h1 = -24.99%, Σ1,期 = -29.04%, Σ1,权 = +18.40%
    // Period 2: h2 = +15.71%, Σ2,期 = +14.20%, Σ2,权 = -8.65%
    var row28Vals = [-24.99, -29.04, 18.40, 15.71, 14.20, -8.65];

    ctrl.onDraw = function (ctx, w, h, t) {
      var padL = 36, padR = 28, padT = 18, padB = 54;
      var pw = w - padL - padR;
      var ph = h - padT - padB;

      // Beats:
      // Beat 1: 0..35% (0..2.94s, 18% = 1.51s) -> Trace Scenario #28 through 2 calculators
      // Beat 2: 35..70% (2.94..5.88s, 55% = 4.62s) -> Slide into Row #28 of 300×6 table with plain headers
      // Beat 3: 70..100% (5.88..8.40s, 90% = 7.56s) -> Populate all 300 rows & frame Period 1 + Period 2
      if (t < 2.94) {
        ctrl.setSubtitle('情景 #28 进入两个定价器：现货直接损益 $h_1=-24.99\\%$，期货 $-29.04\\%$、BS 看跌期权赔付 $+18.40\\%$');
      } else if (t < 5.88) {
        ctrl.setSubtitle('计算结果填入 $300 \\times 6$ 优化矩阵第 #28 行（注：$\\Sigma$ 表示单位合约盈亏表，非协方差矩阵）');
      } else {
        ctrl.setSubtitle('全部 $300$ 行填满，框出第 $1$ 期与第 $2$ 期完整输入矩阵 $300 \\times 6\\;(h, \\Sigma)$，送入凸优化求解器');
      }

      // -----------------------------------------------------------------------
      // BEAT 1 (0..2.94s, visible at 18%): Scenario #28 -> Two Calculators
      // -----------------------------------------------------------------------
      var b1Alpha = segOut(t, 0.0, 0.35) * (1 - seg(t, 2.75, 3.15));
      if (b1Alpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = b1Alpha;

        var pCalc = segOut(t, 0.3, 1.4);
        var boxY = padT + 42;
        var boxH = ph - 76;
        var leftW = pw * 0.28;
        var midW  = pw * 0.34;
        var rightW = pw * 0.26;

        // Left: Scenario #28 Input
        roundRect(ctx, padL, boxY + 24, leftW, boxH - 48, 8);
        ctx.fillStyle = C.panel;
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.5;
        ctx.fill();
        ctx.stroke();

        dm(ctx, '情景 \\#28 市场冲击', padL + leftW / 2, boxY + 48, { size: 12, color: C.gold, weight: 'bold', align: 'center' });
        dm(ctx, '510880: -24.99\\%', padL + leftW / 2, boxY + 92, { size: 12.5, color: C.down, weight: 'bold', align: 'center', mathMode: true });
        dm(ctx, '510050: -29.04\\%', padL + leftW / 2, boxY + 124, { size: 12.5, color: C.fut, weight: 'bold', align: 'center', mathMode: true });
        dm(ctx, '\\text{IV}: +15.37\\%', padL + leftW / 2, boxY + 156, { size: 12.5, color: C.put, weight: 'bold', align: 'center', mathMode: true });

        // Middle: Two Calculators
        var midX = padL + leftW + pw * 0.06;
        var c1H = (boxH - 18) * 0.44;
        var c2H = (boxH - 18) * 0.56;

        drawArrow(ctx, padL + leftW + 4, boxY + c1H * 0.65, midX - 4, boxY + c1H * 0.5, C.down, 1.8);
        drawArrow(ctx, padL + leftW + 4, boxY + boxH * 0.68, midX - 4, boxY + c1H + 18 + c2H * 0.5, C.put, 1.8);

        // Calculator 1: Spot direct PnL
        roundRect(ctx, midX, boxY, midW, c1H, 8);
        ctx.fillStyle = 'rgba(38,166,154,0.10)';
        ctx.strokeStyle = C.down;
        ctx.lineWidth = 1.4;
        ctx.fill();
        ctx.stroke();
        dm(ctx, '计算器 A：现货直接损益', midX + midW / 2, boxY + 24, { size: 11.5, color: C.down, weight: 'bold', align: 'center' });
        dm(ctx, '\\text{直接读取 } 510880 \\text{ 跌幅}', midX + midW / 2, boxY + 56, { size: 10.5, color: C.title, align: 'center' });

        // Calculator 2: Futures / BS Option Repricing
        var c2Y = boxY + c1H + 18;
        roundRect(ctx, midX, c2Y, midW, c2H, 8);
        ctx.fillStyle = 'rgba(192,132,252,0.10)';
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 1.4;
        ctx.fill();
        ctx.stroke();
        dm(ctx, '计算器 B：期货 / BS 期权重定价', midX + midW / 2, c2Y + 24, { size: 11.5, color: C.put, weight: 'bold', align: 'center' });
        dm(ctx, '期货：按 510050 持有成本定损益', midX + midW / 2, c2Y + 58, { size: 10.5, color: C.fut, align: 'center' });
        dm(ctx, '期权：输入 $(S, \\sigma+\\Delta\\text{IV})$ BS 重定价', midX + midW / 2, c2Y + 86, { size: 10.5, color: C.put, align: 'center' });

        // Right: Output values
        var outX = midX + midW + pw * 0.06;
        if (pCalc > 0.05) {
          drawArrow(ctx, midX + midW + 4, boxY + c1H * 0.5, outX - 4, boxY + c1H * 0.5, C.down, 1.8);
          drawArrow(ctx, midX + midW + 4, c2Y + c2H * 0.5, outX - 4, c2Y + c2H * 0.5, C.put, 1.8);

          roundRect(ctx, outX, boxY, rightW, c1H, 8);
          ctx.fillStyle = C.panel;
          ctx.strokeStyle = C.down;
          ctx.lineWidth = 1.4;
          ctx.fill();
          ctx.stroke();
          dm(ctx, 'h_1 = -24.99\\%', outX + rightW / 2, boxY + c1H / 2, { size: 13, color: C.down, weight: 'bold', align: 'center', mathMode: true });

          roundRect(ctx, outX, c2Y, rightW, c2H, 8);
          ctx.fillStyle = C.panel;
          ctx.strokeStyle = C.put;
          ctx.lineWidth = 1.4;
          ctx.fill();
          ctx.stroke();
          dm(ctx, '\\Sigma_{1,\\text{期}} = -29.04\\%', outX + rightW / 2, c2Y + c2H * 0.34, { size: 12.5, color: C.fut, weight: 'bold', align: 'center', mathMode: true });
          dm(ctx, '\\Sigma_{1,\\text{权}} = +18.40\\%', outX + rightW / 2, c2Y + c2H * 0.68, { size: 12.5, color: C.up, weight: 'bold', align: 'center', mathMode: true });
        }

        dm(ctx, '第 2 期同理计算 $(h_2, \\Sigma_{2,\\text{期}}, \\Sigma_{2,\\text{权}})$', w / 2, padT + ph - 6, {
          size: 11, color: C.title, align: 'center'
        });

        ctx.restore();
      }

      // -----------------------------------------------------------------------
      // BEAT 2 & 3 (2.94..8.40s, visible at 55% & 90%): 300 × 6 Optimization Table
      // -----------------------------------------------------------------------
      var b23Alpha = seg(t, 2.85, 3.30);
      if (b23Alpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = b23Alpha;

        var pAllRows = segOut(t, 5.88, 7.35);
        var pFrame   = segOut(t, 7.0, 8.1);

        var matX = padL + 54;
        var matW = pw - 64;
        var matY = padT + 72;
        var matH = ph - 102;
        var nRows = 12;
        var colW = matW / 6;
        var rowH = matH / nRows;

        // Period 1 & Period 2 brackets (always clear, emphasized in Beat 3)
        var p1Col = pFrame > 0.2 ? C.fut : C.title;
        var p2Col = pFrame > 0.2 ? C.put : C.title;
        dm(ctx, '第 1 期 (D0→D5)', matX + matW * 0.25, padT + 14, { size: 11.5, color: p1Col, weight: 'bold', align: 'center' });
        dm(ctx, '第 2 期 (D5→D10)', matX + matW * 0.75, padT + 14, { size: 11.5, color: p2Col, weight: 'bold', align: 'center' });

        // Plain-Chinese + Symbol Column Headers (2 clean lines)
        var zhHeaders = ['现货损益', '期货每份损益', '期权每份损益', '第2期现货', '第2期期货', '第2期期权'];
        var symHeaders = ['h_1', '\\Sigma_{1,\\text{期}}', '\\Sigma_{1,\\text{权}}', 'h_2', '\\Sigma_{2,\\text{期}}', '\\Sigma_{2,\\text{权}}'];
        for (var cn = 0; cn < 6; cn++) {
          var hx = matX + (cn + 0.5) * colW;
          dm(ctx, zhHeaders[cn], hx, padT + 36, { size: 10, color: C.ivory, weight: 'bold', align: 'center' });
          dm(ctx, symHeaders[cn], hx, padT + 54, { size: 11, color: cn < 3 ? C.fut : C.put, weight: 'bold', align: 'center', mathMode: true });
        }

        // Row #28 index (always visible in Beat 2 & 3)
        var sampleRow = 3;
        var visCount = pAllRows > 0.02 ? Math.ceil(nRows * pAllRows) : 0;

        for (var r = 0; r < nRows; r++) {
          var isSample = r === sampleRow;
          if (!isSample && r >= visCount) continue;

          var ry = matY + r * rowH;
          if (isSample) {
            dm(ctx, '情景 \\#28', matX - 8, ry + rowH / 2, { size: 10, color: C.gold, weight: 'bold', align: 'right' });
          } else if (r === 0) {
            dm(ctx, '\\#1', matX - 8, ry + rowH / 2, { size: 9.5, color: C.muted, align: 'right', mathMode: true });
          } else if (r === nRows - 1) {
            dm(ctx, '\\#300', matX - 8, ry + rowH / 2, { size: 9.5, color: C.muted, align: 'right', mathMode: true });
          }

          for (var c = 0; c < 6; c++) {
            var val = isSample
              ? row28Vals[c]
              : Math.sin((r + 1) * 3.7 + c * 1.9) * 14.0;
            var intensity = clamp(Math.abs(val) / 28.0, 0.14, 0.72);
            ctx.fillStyle = val >= 0
              ? 'rgba(239,83,80,' + intensity.toFixed(2) + ')'
              : 'rgba(38,166,154,' + intensity.toFixed(2) + ')';
            ctx.fillRect(matX + c * colW + 1.5, ry + 1.5, colW - 3, rowH - 3);

            if (isSample) {
              ctx.strokeStyle = C.gold;
              ctx.lineWidth = 1.2;
              ctx.strokeRect(matX + c * colW + 1.5, ry + 1.5, colW - 3, rowH - 3);
              var txt = (val >= 0 ? '+' : '') + val.toFixed(2) + '\\%';
              dm(ctx, txt, matX + (c + 0.5) * colW, ry + rowH / 2, {
                size: 10, color: C.ivory, weight: 'bold', align: 'center', mathMode: true
              });
            }
          }
        }

        // Explicit legend note: Σ = 单位合约盈亏表 (not covariance!)
        dm(ctx, '注：$\\Sigma =$ 单位合约盈亏表（非协方差矩阵）', matX, matY + matH + 16, {
          size: 10.5, color: C.gold, weight: 'bold', align: 'left'
        });

        // Beat 3 gold outer frame & 300 × 6 (h, Σ) badge
        if (pFrame > 0.05) {
          ctx.save();
          ctx.globalAlpha = pFrame;
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2;
          roundRect(ctx, matX - 3, matY - 3, matW + 6, matH + 6, 8);
          ctx.stroke();

          // Divider between Period 1 and Period 2
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(matX + matW / 2, matY - 6); ctx.lineTo(matX + matW / 2, matY + matH + 6); ctx.stroke();
          ctx.setLineDash([]);

          dm(ctx, '300 \\times 6\\;(h, \\Sigma) \\to \\text{凸优化求解器}', matX + matW, matY + matH + 16, {
            size: 11.5, color: C.gold, weight: 'bold', align: 'right', mathMode: true
          });
          ctx.restore();
        }

        ctx.restore();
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
