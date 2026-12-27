/**
 * Documentary Canvas Widgets for Chapter 2 (Volatility & Chronos-2 + LoRA)
 * Exposes: window.initWidgetsCh2Vol(data)
 *
 * Scenes (matching documentary_screenplay.md):
 *  - Scene 16 (#w-fat-tail-sim)    : 厚尾里的黑天鹅 (Normal vs Student-t4 Left Tail)
 *  - Scene 17 (#w-ewma-ghost)      : 均线的幽灵跳变 (85-day MA20 Ghost-Drop vs Causal EWMA)
 *  - Scene 19 (#w-rv5-close2close) : 五日已实现波动率 (2022-04-22..29 Close-to-Close RV5 = 5.3181%)
 *  - Scene 20 (#w-day100-105)      : 第 5 步才是纯未来 (Sliding Window & Causal Wall, k=1..5 slider)
 *  - Scene 22 (#w-chronos-nn)      : Chronos-2 神经网络 (5-Layer Many-to-Many, median σ̂ = 10.45%)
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
    st.id = 'c2v-cinema-styles';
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
  function easeOutQuart(t) { var x = clamp(t, 0, 1); return 1 - Math.pow(1 - x, 4); }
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

  function camEval(ctx, viewW, viewH, worldW, worldH, keyframes, p) {
    if (typeof global.applyCamera === 'function') {
      return global.applyCamera(ctx, viewW, viewH, worldW, worldH, keyframes, p);
    }
    return {
      cx: worldW * 0.5,
      cy: worldH * 0.5,
      zoom: 1.0,
      scale: 1.0,
      apply: function (c) { (c || ctx).save(); },
      reset: function (c) { (c || ctx).restore(); }
    };
  }

  function trackCamEval(ctx, viewW, viewH, worldW, worldH, keyframes, p) {
    if (typeof global.applyTrackCamera === 'function') {
      return global.applyTrackCamera(ctx, viewW, viewH, worldW, worldH, keyframes, p);
    }
    return camEval(ctx, viewW, viewH, worldW, worldH, keyframes, p);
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

  function createCinemaStage(el, title, heightPx, durationSec, opts) {
    opts = opts || {};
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
      ambientLoop: !!opts.ambientLoop,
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
      ctrl.t += dt * (global.CINEMA_PACE || 0.48);
      if (!ctrl.ambientLoop && ctrl.t >= ctrl.duration) {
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
      if (ctrl.finished && !ctrl.ambientLoop) return;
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

  // =========================================================================
  // SCENE 16 (#w-fat-tail-sim): 厚尾里的黑天鹅
  // =========================================================================
  function mountFatTailSim(el) {
    if (!el) return;
    var ctrl = createCinemaStage(el, '厚尾里的黑天鹅', 380, 8.2);

    function normPdf(x) {
      return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
    }
    function t4Pdf(x) {
      var s = Math.SQRT2;
      var z = x * s;
      return s * 0.375 * Math.pow(1 + (z * z) / 4, -2.5);
    }

    ctrl.onDraw = function (ctx, w, h, t) {
      var padL = 52, padR = 32, padT = 24, padB = 56;
      var pw = w - padL - padR;
      var ph = h - padT - padB;

      var pCurve = segOut(t, 0.0, 2.0);
      var pZoom = seg(t, 2.0, 3.4);
      var p3 = segOut(t, 3.2, 4.2);
      var p4 = segOut(t, 4.2, 5.2);
      var p5 = segOut(t, 5.2, 6.2);
      var pFreq = segOut(t, 6.2, 7.6);

      if (t < 2.0) ctrl.setSubtitle('中间看似重合：正态钟形曲线与真实 $t_4$ 厚尾分布几乎贴在一起');
      else if (t < 4.2) ctrl.setSubtitle('切换对数刻度放大左尾：$-3\\sigma$ 极端下跌时，$t_4$ 概率已是正态的 $14.8\\times$');
      else if (t < 6.2) ctrl.setSubtitle('深入左尾 $-4\\sigma$ 至 $-5\\sigma$：黑天鹅风险被正态低估 $254.6\\times$ 与 $13,065\\times$');
      else ctrl.setSubtitle('$-5\\sigma$ 暴跌：正态认为 $348$ 万期一遇，真实市场 $t_4$ 每 $267$ 期就会出现');

      var xMin = lerp(-5.5, -5.8, pZoom);
      var xMax = lerp(5.5, -1.6, pZoom);
      function xOf(x) { return padL + ((x - xMin) / (xMax - xMin)) * pw; }

      var logFloor = -7.0;
      function yLin(pdf) { return padT + ph - (clamp(pdf, 0, 0.56) / 0.56) * ph; }
      function yLog(pdf) {
        var lg = Math.log10(Math.max(pdf, 1e-8));
        return padT + ph - clamp((lg - logFloor) / (0 - logFloor), 0, 1) * ph;
      }
      function yOf(pdf) { return lerp(yLin(pdf), yLog(pdf), pZoom); }

      // Labeled axes from t=0
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      var baseLineY = padT + ph;
      ctx.beginPath(); ctx.moveTo(padL, baseLineY); ctx.lineTo(w - padR, baseLineY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, baseLineY); ctx.stroke();

      if (pZoom > 0.1) {
        ctx.save();
        ctx.globalAlpha = pZoom;
        [-1, -3, -5, -7].forEach(function (e) {
          var yy = yOf(Math.pow(10, e));
          ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(w - padR, yy); ctx.stroke();
          dm(ctx, '10^{' + e + '}', padL - 6, yy, { size: 10, color: C.muted, align: 'right', mathMode: true });
        });
        dm(ctx, '对数刻度', padL + 8, padT + 12, { size: 11, color: C.muted, align: 'left' });
        ctx.restore();
      } else {
        dm(ctx, '概率密度', padL + 8, padT + 12, { size: 11, color: C.muted, align: 'left' });
      }

      // X-axis ticks
      [-5, -4, -3, -2, 0, 2, 4].forEach(function (xv) {
        if (xv < xMin || xv > xMax) return;
        var lbl = xv === 0 ? '0' : xv + '\\sigma';
        dm(ctx, lbl, xOf(xv), baseLineY + 14, { size: 10.5, color: C.muted, align: 'center', mathMode: true });
      });

      // Left tail shaded areas
      if (p3 > 0.02) {
        var steps = 140;
        var startX = Math.max(xMin, -5.8);
        var endX = -3.0;
        ctx.save();
        ctx.globalAlpha = 0.28 * p3;
        ctx.fillStyle = C.down;
        ctx.beginPath();
        ctx.moveTo(xOf(startX), baseLineY);
        for (var i = 0; i <= steps; i++) {
          var xv = lerp(startX, endX, i / steps);
          ctx.lineTo(xOf(xv), yOf(t4Pdf(xv)));
        }
        ctx.lineTo(xOf(endX), baseLineY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = 0.22 * p3;
        ctx.fillStyle = C.ivory;
        ctx.beginPath();
        ctx.moveTo(xOf(startX), baseLineY);
        for (var j = 0; j <= steps; j++) {
          var xvn = lerp(startX, endX, j / steps);
          ctx.lineTo(xOf(xvn), yOf(normPdf(xvn)));
        }
        ctx.lineTo(xOf(endX), baseLineY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Draw Normal & t4 curves
      var maxDrawX = lerp(xMin, xMax, pCurve);
      var N = 220;
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = C.ivory;
      ctx.globalAlpha = lerp(0.95, 0.72, pZoom);
      ctx.beginPath();
      for (var k = 0; k <= N; k++) {
        var xk = lerp(xMin, maxDrawX, k / N);
        var yk = yOf(normPdf(xk));
        if (k === 0) ctx.moveTo(xOf(xk), yk);
        else ctx.lineTo(xOf(xk), yk);
      }
      ctx.stroke();

      ctx.lineWidth = 2.6;
      ctx.strokeStyle = C.gold;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      for (var m = 0; m <= N; m++) {
        var xm = lerp(xMin, maxDrawX, m / N);
        var ym = yOf(t4Pdf(xm));
        if (m === 0) ctx.moveTo(xOf(xm), ym);
        else ctx.lineTo(xOf(xm), ym);
      }
      ctx.stroke();
      ctx.restore();

      // Legend
      var legY = padT + (pZoom > 0.2 ? 26 : 12);
      ctx.fillStyle = C.ivory;
      ctx.fillRect(padL + 8, legY - 1, 14, 2);
      dm(ctx, '正态分布', padL + 26, legY, { size: 11.5, color: C.ivory, align: 'left' });
      ctx.fillStyle = C.gold;
      ctx.fillRect(padL + 92, legY - 1, 14, 2.5);
      dm(ctx, '$t_4$ 厚尾', padL + 110, legY, { size: 11.5, color: C.gold, align: 'left' });

      // Vertical markers at -3σ, -4σ, -5σ
      var markers = [
        { z: -3, mult: 14.8, dec: 1, p: p3 },
        { z: -4, mult: 254.6, dec: 1, p: p4 },
        { z: -5, mult: 13065, dec: 0, p: p5 }
      ];
      markers.forEach(function (mk) {
        if (mk.p <= 0.01) return;
        var xx = xOf(mk.z);
        var yt = yOf(t4Pdf(mk.z));
        var yn = yOf(normPdf(mk.z));
        ctx.save();
        ctx.globalAlpha = mk.p;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = C.whiteDash;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(xx, padT + 18);
        ctx.lineTo(xx, baseLineY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = C.gold;
        ctx.beginPath(); ctx.arc(xx, yt, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.ivory;
        ctx.beginPath(); ctx.arc(xx, yn, 3.5, 0, Math.PI * 2); ctx.fill();

        var val = lerp(1, mk.mult, easeOutQuart(mk.p));
        var txt = mk.dec === 0 ? Math.round(val).toLocaleString('en-US') + '\\times' : val.toFixed(1) + '\\times';
        dm(ctx, txt, xx, Math.max(padT + 30, yt - 14), { size: 13, color: C.down, weight: 'bold', align: 'center', mathMode: true });
        ctx.restore();
      });

      if (pFreq > 0.01) {
        var x5 = xOf(-5);
        ctx.save();
        ctx.globalAlpha = pFreq;
        dm(ctx, '$t_4$: 267 期一遇', x5 + 8, yOf(t4Pdf(-5)) + 4, { size: 11, color: C.down, weight: 'bold', align: 'left' });
        dm(ctx, '正态: 348 万期一遇', x5 + 8, Math.min(baseLineY - 12, yOf(normPdf(-5)) - 6), { size: 11, color: C.ivory, weight: 'bold', align: 'left' });
        ctx.restore();
      }
    };
  }

  // =========================================================================
  // SCENE 17 (#w-ewma-ghost): 均线的幽灵跳变
  // =========================================================================
  function mountEwmaGhost(el, ewData) {
    if (!el || !ewData || !ewData.dates) return;
    var dates = ewData.dates;
    var rets = ewData.ret_1d_pct;
    var ma20 = ewData.ma20_ann_pct;
    var ewma = ewData.ewma_ann_pct;
    var crashIdx = ewData.crash_idx != null ? ewData.crash_idx : 59;
    var ghostIdx = ewData.ghost_drop_idx != null ? ewData.ghost_drop_idx : 79;
    var n = dates.length;

    var ctrl = createCinemaStage(el, '均线的幽灵跳变', 380, 8.6);

    ctrl.onDraw = function (ctx, w, h, t) {
      var ww = 860, wh = 380;
      var padL = 48, padR = 32, padT = 24, padB = 52;
      var pw = ww - padL - padR;
      var topH = Math.round((wh - padT - padB) * 0.60);
      var botTop = padT + topH + 18;
      var botH = wh - padB - botTop;
      var maxVol = 45;

      function xOf(i) { return padL + (i / (n - 1)) * pw; }
      function yVol(v) { return padT + (1 - v / maxVol) * topH; }
      function yRet(r) { return botTop + botH * 0.5 - (r / 10) * (botH * 0.45); }

      if (t < 2.0) ctrl.setSubtitle('85 个交易日：白色 20 日均线与金色 EWMA 同步追踪市场波动');
      else if (t < 3.8) ctrl.setSubtitle('2020-02-03 单日暴跌 $-8.97\\%$，两条波动率曲线同时跳升，白框锁住这根暴跌柱');
      else if (t < 6.5) ctrl.setSubtitle('第 20 天暴跌柱滑出窗口：均线骤降 $36.59\\% \\to 21.59\\%$（幽灵跳变），EWMA 平滑稳在 $29.05\\%$');
      else ctrl.setSubtitle('指数衰减权重 $0.06 \\times 0.94^k$：半衰期 $11.20$ 日，近 5 日权重占 $26.61\\%$');

      var p = clamp(t / 8.6, 0, 1);
      var pInit = segOut(t, 0.0, 2.0);
      var pSlide = seg(t, 3.8, 6.5);
      var pDecay = segOut(t, 6.5, 8.5);

      var curIdx;
      if (t < 2.0) curIdx = Math.round(lerp(0, crashIdx - 1, pInit));
      else if (t < 3.8) curIdx = crashIdx;
      else curIdx = Math.round(lerp(crashIdx, n - 1, pSlide));
      curIdx = clamp(curIdx, 0, n - 1);

      var cam = camEval(ctx, w, h, ww, wh, [
        { p: 0.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.00 },
        { p: 1.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.00 }
      ], p);
      cam.apply(ctx);

      // Grid & axes from t=0
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      [0, 15, 30, 45].forEach(function (v) {
        var yy = yVol(v);
        ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(ww - padR, yy); ctx.stroke();
        dm(ctx, v + '\\%', padL - 6, yy, { size: 10, color: C.muted, align: 'right', mathMode: true });
      });

      // 20-day window box
      var winStart = Math.max(0, curIdx - 19);
      var wx1 = xOf(winStart) - 2, wx2 = xOf(curIdx) + 2;
      ctx.save();
      ctx.strokeStyle = C.whiteDash;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1.2;
      ctx.fillRect(wx1, botTop, wx2 - wx1, botH);
      ctx.strokeRect(wx1, botTop, wx2 - wx1, botH);
      ctx.restore();

      // Crash & Ghost dashed lines
      ctx.save();
      ctx.setLineDash([4, 4]);
      if (curIdx >= crashIdx) {
        ctx.strokeStyle = 'rgba(38,166,154,0.55)';
        ctx.beginPath(); ctx.moveTo(xOf(crashIdx), padT); ctx.lineTo(xOf(crashIdx), wh - padB); ctx.stroke();
      }
      if (curIdx >= ghostIdx) {
        ctx.strokeStyle = C.whiteDash;
        ctx.beginPath(); ctx.moveTo(xOf(ghostIdx), padT); ctx.lineTo(xOf(ghostIdx), wh - padB); ctx.stroke();
      }
      ctx.restore();

      // Daily return bars (always crisp, never overlapped by weights)
      var zeroY = yRet(0);
      var barW = Math.max(pw / n - 1.5, 2);
      ctx.save();
      for (var b = 0; b <= curIdx; b++) {
        ctx.globalAlpha = b === crashIdx ? 1 : 0.85;
        var bx = xOf(b) - barW / 2;
        var by = yRet(rets[b]);
        ctx.fillStyle = rets[b] >= 0 ? C.up : C.down;
        ctx.fillRect(bx, Math.min(by, zeroY), barW, Math.max(Math.abs(by - zeroY), 1.5));
      }
      ctx.restore();

      // Inset weight box in empty upper-left area with its own 0..6% mini y-axis
      if (pDecay > 0.01) {
        ctx.save();
        ctx.globalAlpha = pDecay;
        var boxX = padL + 14;
        var boxY = padT + 26;
        var boxW = Math.min(220, pw * 0.34);
        var boxH = 86;
        roundRect(ctx, boxX, boxY, boxW, boxH, 7);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
        ctx.strokeStyle = 'rgba(247, 183, 49, 0.42)';
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();

        dm(ctx, '$0.06\\times 0.94^k$ · 半衰 11.20日 · 近5日 26.61%', boxX + 8, boxY + 11, { size: 9.5, color: C.gold, align: 'left' });

        var inL = boxX + 28, inR = boxX + boxW - 10, inT = boxY + 23, inB = boxY + boxH - 15;
        var inW = inR - inL, inH = inB - inT;
        var maxW = 0.06;

        [0, 0.03, 0.06].forEach(function (wv) {
          var wy = inB - (wv / maxW) * inH;
          ctx.strokeStyle = 'rgba(148,163,184,0.16)';
          ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(inL, wy); ctx.lineTo(inR, wy); ctx.stroke();
          dm(ctx, Math.round(wv * 100) + '\\%', inL - 4, wy, { size: 8.5, color: C.muted, align: 'right', mathMode: true });
        });

        var wCount = 24;
        var wBarW = Math.max(inW / wCount - 1.2, 2);
        for (var k = 0; k < wCount; k++) {
          var wt = 0.06 * Math.pow(0.94, k);
          var bh = (wt / maxW) * inH;
          var kx = inR - (k + 0.5) * (inW / wCount) - wBarW / 2;
          ctx.fillStyle = k < 5 ? C.gold : 'rgba(247,183,49,0.55)';
          ctx.fillRect(kx, inB - bh, wBarW, bh);
        }

        var hlX = inR - (11.20 + 0.5) * (inW / wCount);
        ctx.setLineDash([2, 2]);
        ctx.strokeStyle = C.whiteDash;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(hlX, inT); ctx.lineTo(hlX, inB); ctx.stroke();
        ctx.setLineDash([]);

        dm(ctx, 'k=23', inL, inB + 10, { size: 8.5, color: C.muted, align: 'left', mathMode: true });
        dm(ctx, 'k=0\\text{ (今日)}', inR, inB + 10, { size: 8.5, color: C.muted, align: 'right', mathMode: true });
        ctx.restore();
      }

      // 20-day MA & EWMA lines
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = C.ivory;
      ctx.beginPath();
      for (var i = 0; i <= curIdx; i++) {
        if (i === 0) ctx.moveTo(xOf(i), yVol(ma20[i]));
        else ctx.lineTo(xOf(i), yVol(ma20[i]));
      }
      ctx.stroke();

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = C.gold;
      ctx.beginPath();
      for (var j = 0; j <= curIdx; j++) {
        if (j === 0) ctx.moveTo(xOf(j), yVol(ewma[j]));
        else ctx.lineTo(xOf(j), yVol(ewma[j]));
      }
      ctx.stroke();

      if (curIdx >= crashIdx) {
        dm(ctx, '02-03 (-8.97%)', xOf(crashIdx) - 8, padT + 12, { size: 10.5, color: C.down, weight: 'bold', align: 'right' });
      }
      if (curIdx >= ghostIdx) {
        var gx = xOf(ghostIdx);
        var yMa = yVol(ma20[ghostIdx]);
        var yEw = yVol(ewma[ghostIdx]);
        ctx.fillStyle = C.ivory;
        ctx.beginPath(); ctx.arc(gx, yMa, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.gold;
        ctx.beginPath(); ctx.arc(gx, yEw, 4.5, 0, Math.PI * 2); ctx.fill();

        dm(ctx, '均线暴跌 36.59%→21.59%', gx - 10, yMa + 20, { size: 11, color: C.ivory, weight: 'bold', align: 'right' });
        ctx.save();
        ctx.strokeStyle = 'rgba(247,183,49,0.55)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.beginPath(); ctx.moveTo(gx, yEw - 5); ctx.lineTo(gx, padT + 18); ctx.stroke();
        ctx.restore();
        dm(ctx, 'EWMA 29.05%', ww - padR, padT + 10, { size: 11, color: C.gold, weight: 'bold', align: 'right' });
      }

      // Legend
      ctx.fillStyle = C.ivory; ctx.fillRect(padL + 6, padT + 8, 12, 2);
      dm(ctx, '20日均线', padL + 22, padT + 9, { size: 11, color: C.ivory, align: 'left' });
      ctx.fillStyle = C.gold; ctx.fillRect(padL + 84, padT + 8, 12, 2.5);
      dm(ctx, 'EWMA ($\\lambda=0.94$)', padL + 100, padT + 9, { size: 11, color: C.gold, align: 'left' });

      // X-axis dates
      ctx.fillStyle = C.muted;
      ctx.font = '10px ' + FONT_MONO;
      ctx.textAlign = 'left'; ctx.fillText(dates[0], padL, wh - padB + 16);
      ctx.textAlign = 'right'; ctx.fillText(dates[n - 1], ww - padR, wh - padB + 16);
      cam.reset(ctx);
    };
  }

  // =========================================================================
  // SCENE 19 (#w-rv5-close2close): 五日已实现波动率
  // =========================================================================
  function mountRv5Close2Close(el, rvData) {
    if (!el || !rvData || !rvData.closes) return;
    var dates = rvData.dates || [];
    var opens = rvData.opens || [];
    var highs = rvData.highs || [];
    var lows = rvData.lows || [];
    var closes = rvData.closes || [];
    var c0 = rvData.C_0 || 2.880431;
    var rPct = rvData.r_i_pct || [-4.5311, -1.2275, 1.4100, 1.5676, 1.3410];
    var r2 = rvData.r_i2 || [0.00205311, 0.00015068, 0.00019881, 0.00024575, 0.00017982];

    var ctrl = createCinemaStage(el, '五日已实现波动率', 380, 8.6);

    ctrl.onDraw = function (ctx, w, h, t) {
      var ww = 860, wh = 380;
      var padL = 48, padR = 32, padT = 24, padB = 54;
      var pw = ww - padL - padR;
      var ph = wh - padT - padB;

      var p = clamp(t / 8.6, 0, 1);
      var pK = segOut(t, 0.0, 2.0);
      var pArc = segOut(t, 2.0, 3.8);
      var pSq = segOut(t, 3.8, 4.65);
      var pAnn = segOut(t, 6.8, 8.0);
      var liveRv5 = lerp(0, 5.3181, pSq);

      if (t < 2.0) ctrl.setSubtitle('连续 5 个交易日 K 线：白色虚线标出隔夜跳空缺口，必须纳入计算');
      else if (t < 3.8) ctrl.setSubtitle('金色弧线按昨日收盘到今日收盘计算 $r_i = \\ln(C_i / C_{i-1})$');
      else if (t < 6.8) ctrl.setSubtitle('将 5 日对数收益平方成面积相加并开方：$\\text{RV}_5 = \\sqrt{\\sum_{i=1}^5 r_i^2} = ' + liveRv5.toFixed(4) + '\\%$');
      else ctrl.setSubtitle('乘以年化因子 $\\sqrt{252/5}$，折算为年化波动率 $37.75\\%$');

      var leftW = pw * 0.54;
      var rightX = padL + leftW + 24;
      var rightW = pw - leftW - 24;

      var cam = camEval(ctx, w, h, ww, wh, [
        { p: 0.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.00 },
        { p: 1.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.00 }
      ], p);
      cam.apply(ctx);

      var allP = [c0].concat(highs).concat(lows);
      var minP = Math.min.apply(null, allP) * 0.995;
      var maxP = Math.max.apply(null, allP) * 1.005;
      function xDay(i) { return padL + ((i + 0.5) / 6) * leftW; }
      function yPrice(p) { return padT + (1 - (p - minP) / (maxP - minP)) * (ph * 0.78); }

      // Axes baseline from t=0
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, padT + ph * 0.80); ctx.lineTo(padL + leftW, padT + ph * 0.80); ctx.stroke();

      // C_0 anchor dot
      ctx.save();
      ctx.globalAlpha = lerp(1, 0.25, pSq);
      ctx.fillStyle = C.gold;
      ctx.beginPath(); ctx.arc(xDay(0), yPrice(c0), 4, 0, Math.PI * 2); ctx.fill();
      dm(ctx, '$C_0$ ' + c0.toFixed(3), xDay(0), yPrice(c0) + 16, { size: 10.5, color: C.gold, align: 'center' });

      var prevClose = c0;
      for (var i = 0; i < 5; i++) {
        var appear = clamp((pK * 5 - i), 0, 1);
        if (appear <= 0) break;
        var xx = xDay(i + 1);
        var isUp = closes[i] >= opens[i];
        var col = isUp ? C.up : C.down;

        ctx.save();
        ctx.globalAlpha *= appear * 0.75;
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = C.whiteDash;
        ctx.beginPath();
        ctx.moveTo(xDay(i), yPrice(prevClose));
        ctx.lineTo(xx, yPrice(opens[i]));
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.globalAlpha *= appear;
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xx, yPrice(highs[i]));
        ctx.lineTo(xx, yPrice(lows[i]));
        ctx.stroke();
        var topY = Math.min(yPrice(opens[i]), yPrice(closes[i]));
        var bh = Math.max(2, Math.abs(yPrice(closes[i]) - yPrice(opens[i])));
        ctx.fillRect(xx - 7, topY, 14, bh);

        ctx.font = '10px ' + FONT_MONO;
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'center';
        ctx.fillText((dates[i] || '').slice(5), xx, padT + ph * 0.88);
        ctx.restore();
        prevClose = closes[i];
      }

      if (pArc > 0.01) {
        var pts = [{ x: xDay(0), y: yPrice(c0) }];
        for (var j = 0; j < 5; j++) pts.push({ x: xDay(j + 1), y: yPrice(closes[j]) });

        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        var maxSeg = pArc * 5;
        ctx.moveTo(pts[0].x, pts[0].y);
        for (var s = 0; s < 5; s++) {
          var f = clamp(maxSeg - s, 0, 1);
          if (f <= 0) break;
          var nx = lerp(pts[s].x, pts[s + 1].x, f);
          var ny = lerp(pts[s].y, pts[s + 1].y, f);
          ctx.lineTo(nx, ny);
          if (f > 0.6) {
            ctx.font = '600 10.5px ' + FONT_MONO;
            ctx.fillStyle = rPct[s] >= 0 ? C.up : C.down;
            ctx.textAlign = 'center';
            ctx.fillText((rPct[s] >= 0 ? '+' : '') + rPct[s].toFixed(2) + '%', (pts[s].x + pts[s + 1].x) / 2, Math.min(pts[s].y, pts[s + 1].y) - 10);
          }
        }
        ctx.stroke();

        if (pArc < 0.45) {
          ctx.save();
          ctx.globalAlpha = 1 - pArc / 0.45;
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 1.5;
          var ox = xDay(1), oy1 = yPrice(opens[0]), oy2 = yPrice(closes[0]);
          ctx.beginPath(); ctx.moveTo(ox - 10, oy1); ctx.lineTo(ox + 10, oy2); ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();

      // Right side: 5 squares -> sum -> RV5 -> Annualized
      if (pSq > 0.01) {
        ctx.save();
        ctx.globalAlpha = pSq;
        var sqBaseY = padT + 20;
        var maxSide = Math.min(rightW * 0.40, 72);
        var sumR2 = 0.00282817;
        var curX = rightX;
        for (var q = 0; q < 5; q++) {
          var side = Math.sqrt(r2[q] / sumR2) * maxSide * 1.12;
          ctx.fillStyle = rPct[q] >= 0 ? 'rgba(239,83,80,0.45)' : 'rgba(38,166,154,0.55)';
          ctx.strokeStyle = rPct[q] >= 0 ? C.up : C.down;
          ctx.lineWidth = 1.2;
          ctx.fillRect(curX, sqBaseY, side, side);
          ctx.strokeRect(curX, sqBaseY, side, side);
          dm(ctx, 'r_' + (q + 1) + '^2', curX + side / 2, sqBaseY + side + 12, { size: 10.5, color: rPct[q] >= 0 ? C.up : C.down, align: 'center', mathMode: true });
          curX += side + 10;
        }

        var barY = sqBaseY + maxSide + 46;
        dm(ctx, '\\sum_{i=1}^{5} r_i^2 = 0.00282817', rightX, barY - 14, { size: 12, color: C.num, align: 'left', mathMode: true });

        var rv5W = rightW * 0.28 * Math.max(0.08, pSq);
        ctx.fillStyle = C.gold;
        ctx.fillRect(rightX, barY, rv5W, 6);
        dm(ctx, '\\text{RV}_5 = ' + liveRv5.toFixed(4) + '\\%', rightX, barY + 24, { size: 13, color: C.gold, weight: 'bold', align: 'left', mathMode: true });

        if (pAnn > 0.01) {
          var annY = barY + 52;
          var annW = lerp(rv5W, rightW * 0.90, pAnn);
          ctx.fillStyle = C.ivory;
          ctx.fillRect(rightX, annY, annW, 6);
          dm(ctx, '\\text{年化 }\\times\\sqrt{252/5} = ' + lerp(5.32, 37.75, pAnn).toFixed(2) + '\\%', rightX, annY + 24, { size: 13, color: C.ivory, weight: 'bold', align: 'left', mathMode: true });
        }
        ctx.restore();
      }
      cam.reset(ctx);
    };
  }

  // =========================================================================
  // SCENE 20 (#w-day100-105): 第 5 步才是纯未来
  // =========================================================================
  function mountDay100105(el) {
    if (!el) return;
    var ctrl = createCinemaStage(el, '第 5 步才是纯未来', 380, 8.0);

    var dock = document.createElement('div');
    dock.className = 'c2-slider-dock';
    var slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '1';
    slider.max = '5';
    slider.step = '1';
    slider.value = '5';
    dock.appendChild(slider);
    ctrl.stage.appendChild(dock);

    var userK = null;
    slider.addEventListener('input', function () {
      ctrl.pause();
      ctrl.finished = true;
      userK = parseInt(slider.value, 10);
      ctrl.redraw();
    });

    var dragging = false;
    ctrl.canvas.addEventListener('pointerdown', function (e) {
      dragging = true;
      ctrl.pause();
      ctrl.finished = true;
      updateFromPointer(e);
    });
    global.addEventListener('pointermove', function (e) {
      if (dragging) updateFromPointer(e);
    });
    global.addEventListener('pointerup', function () { dragging = false; });

    function updateFromPointer(e) {
      var rect = ctrl.canvas.getBoundingClientRect();
      var padL = 48, padR = 32;
      var pw = rect.width - padL - padR;
      var relX = (e.clientX - rect.left - padL) / pw;
      var dayPos = 95 + relX * 12;
      var k = clamp(Math.round(dayPos - 98), 1, 5);
      userK = k;
      slider.value = String(k);
      ctrl.redraw();
    }

    var origReplay = ctrl.replay;
    ctrl.replay = function () {
      userK = null;
      origReplay();
    };

    ctrl.onDraw = function (ctx, w, h, t) {
      var ww = 860, wh = 380;
      var padL = 48, padR = 32, padT = 24, padB = 64;
      var pw = ww - padL - padR;
      var ph = wh - padT - padB;

      var kInt;
      if (userK !== null) {
        kInt = userK;
      } else if (t < 1.2) {
        kInt = 0;
      } else if (t < 6.4) {
        kInt = clamp(Math.floor(((t - 1.2) / 5.2) * 5) + 1, 1, 5);
        slider.value = String(kInt);
      } else {
        kInt = 5;
        slider.value = '5';
      }

      var overlap = Math.max(0, 5 - kInt);
      var overlapPct = overlap * 20;

      if (kInt === 0) ctrl.setSubtitle('站在第 100 天（因果墙）：窗口 $[96..100]$ 全部是已知历史');
      else if (kInt < 5) ctrl.setSubtitle('向未来滑出第 $' + kInt + '$ 步：仍有 $' + overlap + '$ 天（$' + overlapPct + '\\%$）与历史重叠，存在未来信息泄露');
      else ctrl.setSubtitle('第 $5$ 步 $[101..105]$ 彻底跨过因果墙：重合 $0$ 天，才是纯粹的未来 $\\text{RV}_{5,105}$');

      var nCells = 12;
      var cellW = pw / nCells;
      var cellH = 66;
      var cy = padT + ph * 0.42;

      function xDay(d) { return padL + (d - 95) * cellW; }

      var p = clamp(t / 8.0, 0, 1);
      var cam = camEval(ctx, w, h, ww, wh, [
        { p: 0.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.00 },
        { p: 1.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.00 }
      ], userK !== null ? 1.0 : p);
      cam.apply(ctx);

      dm(ctx, '$k = ' + kInt + '$ · 重合 ' + overlap + ' 天 / ' + overlapPct + '%', padL, padT + 18, { size: 14, color: overlap === 0 ? C.ivory : C.gold, weight: 'bold', align: 'left' });

      for (var d = 95; d <= 106; d++) {
        var cx = xDay(d);
        var inWin = d >= 96 + kInt && d <= 100 + kInt;
        var isHist = d <= 100;
        ctx.save();
        roundRect(ctx, cx + 3, cy, cellW - 6, cellH, 6);
        if (inWin) {
          ctx.fillStyle = isHist ? 'rgba(247,183,49,0.28)' : 'rgba(248,250,252,0.22)';
          ctx.strokeStyle = isHist ? C.gold : C.ivory;
          ctx.lineWidth = kInt === 5 ? 2.2 : 1.5;
        } else {
          ctx.fillStyle = 'rgba(148,163,184,0.06)';
          ctx.strokeStyle = 'rgba(148,163,184,0.16)';
          ctx.lineWidth = 1;
        }
        ctx.fill();
        ctx.stroke();

        ctx.font = '600 11px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.fillStyle = inWin ? (isHist ? C.gold : C.ivory) : C.muted;
        ctx.fillText('D' + d, cx + cellW / 2, cy + cellH / 2 + 4);
        ctx.restore();
      }

      var wx = xDay(96 + kInt) + 2;
      var ww = 5 * cellW - 4;
      ctx.save();
      if (kInt === 5) {
        ctx.shadowColor = C.ivory;
        ctx.shadowBlur = 12;
      }
      ctx.strokeStyle = kInt === 5 ? C.ivory : C.gold;
      ctx.lineWidth = 2.2;
      roundRect(ctx, wx, cy - 8, ww, cellH + 16, 9);
      ctx.stroke();
      ctx.restore();

      if (kInt === 5) {
        dm(ctx, '\\text{RV}_{5,105}\\text{（纯未来）}', wx + ww / 2, cy - 20, { size: 12, color: C.ivory, weight: 'bold', align: 'center', mathMode: true });
      }

      var wallX = xDay(101);
      ctx.save();
      ctx.strokeStyle = C.whiteDash;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(wallX, padT + 34); ctx.lineTo(wallX, cy + cellH + 34); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '600 11px ' + FONT_UI;
      ctx.fillStyle = C.muted;
      ctx.textAlign = 'right'; ctx.fillText('← 历史已知', wallX - 8, padT + 46);
      ctx.textAlign = 'left'; ctx.fillStyle = C.ivory; ctx.fillText('未来未知 →', wallX + 8, padT + 46);
      ctx.restore();
      cam.reset(ctx);
    };
  }

  // =========================================================================
  // SCENE 22 (#w-chronos-nn): Chronos-2 + LoRA 3200x440 Ultra-Wide Neural Panorama
  // =========================================================================
  function mountChronosNN(el, chronosData, fhsData) {
    if (!el || !chronosData || !chronosData.rv_5d_pct) return;
    var bus = ensureStoryBus();
    var rvSeries = chronosData.rv_5d_pct;
    var nDays = rvSeries.length;
    var targetMedian = (fhsData && fhsData.sigma_hat_spot) ? fhsData.sigma_hat_spot * 100 : 10.4505;
    bus.emit('sigma_hat', targetMedian / 100);

    var dur = 12.0;
    var ctrl = createCinemaStage(el, 'Chronos-2 + LoRA 神经网络', 440, dur);

    function nY(idx, total, yTop, yBot) {
      return total <= 1 ? (yTop + yBot) * 0.5 : yTop + (idx / (total - 1)) * (yBot - yTop);
    }

    ctrl.onDraw = function (ctx, w, h, t) {
      var ww = 3200, wh = 440;
      var padT = 24, padB = 46;
      var p = clamp(t / dur, 0, 1);

      if (p < 0.22) {
        ctrl.setSubtitle('Zone 1 输入嵌入：252 日 $\\text{RV}_5$（末值 $10.13\\%$）切分 $P_1\\dots P_T$，与 $11$ 维市场信号汇入 $8$ 维嵌入神经元');
      } else if (p < 0.44) {
        ctrl.setSubtitle('Zone 2 自注意力：$Q/K/V$ 投影生成 $T\\times T$ 注意力矩阵，向历史恐慌片段射出高权重金线（$0.42, 0.36$）');
      } else if (p < 0.66) {
        ctrl.setSubtitle('Zone 3 冻结主干 vs LoRA：上路 $W_0\\;(8\\times 8)$ $99\\%$ 冻结，下路 $8\\to r=8\\to 8$ 金色瓶颈（$<1\\%$ 微调）在 ⊕ 汇合');
      } else if (p < 0.82) {
        ctrl.setSubtitle('Zone 4 前馈网络：$8\\to 14\\;(\\text{GELU})\\to 8$ 隐藏层脉冲激活，叠加顶部残差跳跃弧');
      } else {
        ctrl.setSubtitle('Zone 5 九分位输出：$q_{10}\\dots q_{90}$ 展开概率密度分布，锁定 $\\hat{\\sigma} = q_{0.5} = 10.45\\%$（护栏 $[0.5\\%, 25\\%]$）');
      }

      var cam = trackCamEval(ctx, w, h, ww, wh, [
        { p: 0.00, cx: 390, cy: 220, zoom: 1.0 },
        { p: 0.18, cx: 390, cy: 220, zoom: 1.0 },
        { p: 0.28, cx: 1020, cy: 220, zoom: 1.0 },
        { p: 0.44, cx: 1020, cy: 220, zoom: 1.0 },
        { p: 0.52, cx: 1690, cy: 220, zoom: 1.0 },
        { p: 0.66, cx: 1690, cy: 220, zoom: 1.0 },
        { p: 0.74, cx: 2320, cy: 220, zoom: 1.0 },
        { p: 0.82, cx: 2320, cy: 220, zoom: 1.0 },
        { p: 0.90, cx: 2810, cy: 220, zoom: 1.0 },
        { p: 1.00, cx: 2810, cy: 220, zoom: 1.0 }
      ], p);
      cam.apply(ctx);

      // Subtle vertical stage markers along the 3200px continuous panorama
      var dividers = [640, 1340, 2040, 2600];
      ctx.save();
      ctx.strokeStyle = 'rgba(148,163,184,0.10)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      for (var dv = 0; dv < dividers.length; dv++) {
        ctx.beginPath();
        ctx.moveTo(dividers[dv], padT);
        ctx.lineTo(dividers[dv], wh - padB);
        ctx.stroke();
      }
      ctx.restore();

      var zoneTags = [
        { x: 320, label: '① 输入嵌入' },
        { x: 990, label: '② Q/K/V 自注意力' },
        { x: 1690, label: '③ 冻结 W₀ vs LoRA' },
        { x: 2320, label: '④ 前馈 8→14→8' },
        { x: 2900, label: '⑤ 九分位 + 护栏' }
      ];
      ctx.save();
      ctx.font = '600 12px ' + FONT_UI;
      ctx.fillStyle = C.muted;
      ctx.textAlign = 'center';
      for (var zt = 0; zt < zoneTags.length; zt++) {
        ctx.fillText(zoneTags[zt].label, zoneTags[zt].x, 16);
      }
      ctx.restore();

      // -----------------------------------------------------------------------
      // ZONE 1 (x=0..640): 252d RV -> Patches + 11 Covariates -> 8 Embed Neurons
      // -----------------------------------------------------------------------
      var rvL = 24, rvW = 320, rvY = 38, rvH = 152;
      var nPatch = 6, pGap = 4;
      var patchW = (rvW - pGap * (nPatch - 1)) / nPatch;
      var patchCenters = [];
      for (var pc = 0; pc < nPatch; pc++) {
        var px = rvL + pc * (patchW + pGap);
        var isLast = pc === nPatch - 1;
        roundRect(ctx, px, rvY, patchW, rvH, 5);
        ctx.fillStyle = isLast ? 'rgba(247,183,49,0.14)' : 'rgba(56,189,248,0.05)';
        ctx.strokeStyle = isLast ? C.gold : 'rgba(148,163,184,0.24)';
        ctx.lineWidth = isLast ? 1.6 : 1;
        ctx.fill();
        ctx.stroke();
        dm(ctx, isLast ? 'P_T' : 'P_' + (pc + 1), px + patchW * 0.5, rvY + rvH - 11, {
          size: 10, color: isLast ? C.gold : C.muted, weight: isLast ? 'bold' : 'normal', align: 'center', mathMode: true
        });
        patchCenters.push({ x: px + patchW, y: rvY + rvH * 0.5 });
      }

      var maxRv = 12.5, cTop = rvY + 24, cH = rvH - 44;
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var i = 0; i < nDays; i++) {
        var rx = rvL + 3 + (i / (nDays - 1)) * (rvW - 6);
        var ry = cTop + cH - (clamp(rvSeries[i], 0, maxRv) / maxRv) * cH;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.stroke();

      var endX = rvL + rvW - 4, endY = cTop + cH - (10.129 / maxRv) * cH;
      ctx.fillStyle = C.gold;
      ctx.beginPath(); ctx.arc(endX, endY, 4, 0, Math.PI * 2); ctx.fill();
      ctx.font = '600 10.5px ' + FONT_MONO;
      ctx.fillStyle = C.gold;
      ctx.textAlign = 'left'; ctx.fillText('252日 RV', rvL + 4, rvY + 13);
      ctx.textAlign = 'right'; ctx.fillText('10.13%', endX - 8, rvY + 13);

      // 11 covariate input nodes below
      var covNames = ['IV 41.25%', '偏度', '期限', '情绪', '基差', '跨标的', '成交量', 'PCR', '利率', '动量', '日历'];
      var covNodes = [];
      for (var cv = 0; cv < 11; cv++) {
        var cy = nY(cv, 11, 214, 378);
        var cx = 250;
        covNodes.push({ x: cx, y: cy });
        ctx.fillStyle = cv === 0 ? C.gold : C.fut;
        ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
        ctx.font = '9.5px ' + FONT_UI;
        ctx.fillStyle = cv === 0 ? C.gold : C.num;
        ctx.textAlign = 'right';
        ctx.fillText(covNames[cv], cx - 10, cy + 3);
      }

      // 8-neuron Patch Embedding column (x=490)
      var embX = 490, embNodes = [];
      for (var e = 0; e < 8; e++) {
        embNodes.push({ x: embX, y: nY(e, 8, 62, 356) });
      }
      ctx.save();
      ctx.lineWidth = 0.8;
      for (var pc2 = 0; pc2 < nPatch; pc2++) {
        var pPt = patchCenters[pc2];
        for (var e2 = 0; e2 < 8; e2++) {
          ctx.strokeStyle = pc2 === 5 ? 'rgba(247,183,49,0.35)' : 'rgba(56,189,248,0.14)';
          ctx.beginPath(); ctx.moveTo(pPt.x, pPt.y); ctx.lineTo(embNodes[e2].x, embNodes[e2].y); ctx.stroke();
        }
      }
      for (var cv2 = 0; cv2 < 11; cv2++) {
        for (var e3 = 0; e3 < 8; e3++) {
          ctx.strokeStyle = cv2 === 0 ? 'rgba(247,183,49,0.22)' : 'rgba(125,211,252,0.10)';
          ctx.beginPath(); ctx.moveTo(covNodes[cv2].x, covNodes[cv2].y); ctx.lineTo(embNodes[e3].x, embNodes[e3].y); ctx.stroke();
        }
      }
      ctx.restore();
      for (var e4 = 0; e4 < 8; e4++) {
        ctx.fillStyle = C.gold;
        ctx.beginPath(); ctx.arc(embNodes[e4].x, embNodes[e4].y, 5.5, 0, Math.PI * 2); ctx.fill();
      }
      dm(ctx, '\\text{Patch 嵌入 (8)}', embX, 382, { size: 10, color: C.gold, align: 'center', mathMode: true });

      // -----------------------------------------------------------------------
      // ZONE 2 (x=640..1340): Q / K / V Columns + T x T Matrix + Spike Arcs
      // -----------------------------------------------------------------------
      var qkvX = 700;
      var qNodes = [], kNodes = [], vNodes = [];
      for (var qk = 0; qk < 6; qk++) {
        qNodes.push({ x: qkvX, y: nY(qk, 6, 52, 132) });
        kNodes.push({ x: qkvX, y: nY(qk, 6, 166, 246) });
        vNodes.push({ x: qkvX, y: nY(qk, 6, 280, 360) });
      }
      ctx.save();
      ctx.lineWidth = 0.7;
      for (var e5 = 0; e5 < 8; e5++) {
        for (var qk2 = 0; qk2 < 6; qk2++) {
          ctx.strokeStyle = 'rgba(247,183,49,0.14)';
          ctx.beginPath(); ctx.moveTo(embX, embNodes[e5].y); ctx.lineTo(qkvX, qNodes[qk2].y); ctx.stroke();
          ctx.strokeStyle = 'rgba(56,189,248,0.12)';
          ctx.beginPath(); ctx.moveTo(embX, embNodes[e5].y); ctx.lineTo(qkvX, kNodes[qk2].y); ctx.stroke();
          ctx.strokeStyle = 'rgba(192,132,252,0.12)';
          ctx.beginPath(); ctx.moveTo(embX, embNodes[e5].y); ctx.lineTo(qkvX, vNodes[qk2].y); ctx.stroke();
        }
      }
      ctx.restore();
      for (var qk3 = 0; qk3 < 6; qk3++) {
        ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(qkvX, qNodes[qk3].y, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.fut; ctx.beginPath(); ctx.arc(qkvX, kNodes[qk3].y, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.put; ctx.beginPath(); ctx.arc(qkvX, vNodes[qk3].y, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      dm(ctx, 'Q', qkvX - 18, 92, { size: 12, color: C.gold, weight: 'bold', align: 'right', mathMode: true });
      dm(ctx, 'K', qkvX - 18, 206, { size: 12, color: C.fut, weight: 'bold', align: 'right', mathMode: true });
      dm(ctx, 'V', qkvX - 18, 320, { size: 12, color: C.put, weight: 'bold', align: 'right', mathMode: true });

      // T x T Attention Heatmap Matrix (6x6)
      var matX = 830, matY = 74, cellS = 28;
      var attnRow = [0.06, 0.42, 0.03, 0.13, 0.36, 0.00];
      for (var mr = 0; mr < 6; mr++) {
        for (var mc = 0; mc < 6; mc++) {
          var isCausal = mc > mr;
          var val = isCausal ? 0 : (mr === 5 ? attnRow[mc] : (mr === mc ? 0.30 : 0.08));
          var isHot = mr === 5 && (mc === 1 || mc === 4);
          ctx.fillStyle = isCausal ? 'rgba(15,23,42,0.4)' : (isHot ? 'rgba(247,183,49,0.85)' : 'rgba(56,189,248,' + (0.12 + val * 0.8) + ')');
          ctx.strokeStyle = 'rgba(148,163,184,0.16)';
          ctx.lineWidth = 0.8;
          ctx.fillRect(matX + mc * cellS, matY + mr * cellS, cellS - 2, cellS - 2);
          ctx.strokeRect(matX + mc * cellS, matY + mr * cellS, cellS - 2, cellS - 2);
        }
      }
      dm(ctx, 'T\\times T\\text{ 注意力矩阵}', matX + 3 * cellS, matY - 14, { size: 10.5, color: C.num, align: 'center', mathMode: true });

      // Weighted arcs from P_T back to P_2 (0.42) & P_5 (0.36) below matrix
      var arcY = 330, arcW = 240, arcX0 = 815;
      var pLabs = ['P_1', 'P_2', 'P_3', 'P_4', 'P_5', 'P_T'];
      function aSlot(idx) { return arcX0 + (idx + 0.5) * (arcW / 6); }
      for (var as = 0; as < 6; as++) {
        var ax = aSlot(as);
        var isHiA = as === 1 || as === 4 || as === 5;
        roundRect(ctx, ax - 14, arcY, 28, 22, 4);
        ctx.fillStyle = isHiA ? 'rgba(247,183,49,0.20)' : 'rgba(148,163,184,0.08)';
        ctx.strokeStyle = isHiA ? C.gold : 'rgba(148,163,184,0.25)';
        ctx.fill(); ctx.stroke();
        dm(ctx, pLabs[as], ax, arcY + 11, { size: 9.5, color: isHiA ? C.gold : C.muted, align: 'center', mathMode: true });
      }
      var qSrcX = aSlot(5);
      for (var aa = 0; aa < 5; aa++) {
        var dstAx = aSlot(aa);
        var wAA = attnRow[aa];
        var hiAA = wAA > 0.25;
        ctx.save();
        ctx.strokeStyle = hiAA ? C.gold : C.fut;
        ctx.lineWidth = hiAA ? 3.2 : 1.0;
        ctx.globalAlpha = hiAA ? 0.92 : 0.25;
        ctx.beginPath();
        ctx.moveTo(qSrcX, arcY);
        ctx.quadraticCurveTo((qSrcX + dstAx) * 0.5, arcY - (18 + (5 - aa) * 10), dstAx, arcY);
        ctx.stroke();
        ctx.restore();
      }
      ctx.font = '600 10px ' + FONT_MONO;
      ctx.fillStyle = C.gold;
      ctx.textAlign = 'center';
      ctx.fillText('0.42', aSlot(1), arcY + 36);
      ctx.fillText('0.36', aSlot(4), arcY + 36);

      // 8-neuron Attention Output column (x=1220)
      var attOutX = 1220, attOutNodes = [];
      for (var ao = 0; ao < 8; ao++) attOutNodes.push({ x: attOutX, y: nY(ao, 8, 62, 356) });
      ctx.save();
      ctx.lineWidth = 0.8;
      for (var vv = 0; vv < 6; vv++) {
        for (var ao2 = 0; ao2 < 8; ao2++) {
          ctx.strokeStyle = 'rgba(192,132,252,0.14)';
          ctx.beginPath(); ctx.moveTo(qkvX, vNodes[vv].y); ctx.lineTo(attOutX, attOutNodes[ao2].y); ctx.stroke();
        }
      }
      ctx.restore();
      for (var ao3 = 0; ao3 < 8; ao3++) {
        ctx.fillStyle = C.put;
        ctx.beginPath(); ctx.arc(attOutX, attOutNodes[ao3].y, 5.5, 0, Math.PI * 2); ctx.fill();
      }

      // -----------------------------------------------------------------------
      // ZONE 3 (x=1340..2040): Upper Frozen W_0 (8x8) vs Lower LoRA A x B (8->r=8->8) -> ⊕
      // -----------------------------------------------------------------------
      // Upper Road: Frozen 8x8 W_0
      var w0InX = 1440, w0OutX = 1720;
      var w0In = [], w0Out = [];
      for (var u = 0; u < 8; u++) {
        w0In.push({ x: w0InX, y: nY(u, 8, 48, 184) });
        w0Out.push({ x: w0OutX, y: nY(u, 8, 48, 184) });
      }
      ctx.save();
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = 'rgba(148,163,184,0.18)';
      for (var u0 = 0; u0 < 8; u0++) {
        ctx.beginPath(); ctx.moveTo(attOutX, attOutNodes[u0].y); ctx.lineTo(w0InX, w0In[u0].y); ctx.stroke();
        for (var u1 = 0; u1 < 8; u1++) {
          ctx.beginPath(); ctx.moveTo(w0InX, w0In[u0].y); ctx.lineTo(w0OutX, w0Out[u1].y); ctx.stroke();
        }
      }
      ctx.restore();
      for (var u2 = 0; u2 < 8; u2++) {
        ctx.fillStyle = C.muted;
        ctx.beginPath(); ctx.arc(w0InX, w0In[u2].y, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(w0OutX, w0Out[u2].y, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      roundRect(ctx, 1525, 86, 110, 56, 7);
      ctx.fillStyle = 'rgba(15,23,42,0.88)';
      ctx.strokeStyle = 'rgba(148,163,184,0.45)';
      ctx.fill(); ctx.stroke();
      dm(ctx, 'W_0', 1580, 105, { size: 15, color: C.ivory, weight: 'bold', align: 'center', mathMode: true });
      ctx.font = '600 10px ' + FONT_UI;
      ctx.fillStyle = C.muted; ctx.textAlign = 'center';
      ctx.fillText('🔒 99% 冻结', 1580, 128);

      // Lower Road: 8 -> r=8 (3 bottleneck nodes) -> 8
      var lInX = 1440, lMidX = 1580, lOutX = 1720;
      var lIn = [], lMid = [], lOut = [];
      for (var li = 0; li < 8; li++) {
        lIn.push({ x: lInX, y: nY(li, 8, 232, 368) });
        lOut.push({ x: lOutX, y: nY(li, 8, 232, 368) });
      }
      for (var lm = 0; lm < 3; lm++) lMid.push({ x: lMidX, y: nY(lm, 3, 278, 322) });

      ctx.save();
      ctx.lineWidth = 1.0;
      ctx.strokeStyle = 'rgba(247,183,49,0.32)';
      for (var li2 = 0; li2 < 8; li2++) {
        ctx.beginPath(); ctx.moveTo(attOutX, attOutNodes[li2].y); ctx.lineTo(lInX, lIn[li2].y); ctx.stroke();
        for (var lm2 = 0; lm2 < 3; lm2++) {
          ctx.beginPath(); ctx.moveTo(lInX, lIn[li2].y); ctx.lineTo(lMidX, lMid[lm2].y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(lMidX, lMid[lm2].y); ctx.lineTo(lOutX, lOut[li2].y); ctx.stroke();
        }
      }
      ctx.restore();
      for (var li3 = 0; li3 < 8; li3++) {
        ctx.fillStyle = C.gold;
        ctx.beginPath(); ctx.arc(lInX, lIn[li3].y, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(lOutX, lOut[li3].y, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      for (var lm3 = 0; lm3 < 3; lm3++) {
        ctx.fillStyle = C.gold;
        ctx.beginPath(); ctx.arc(lMidX, lMid[lm3].y, 5.5, 0, Math.PI * 2); ctx.fill();
      }
      dm(ctx, 'A', 1510, 384, { size: 11, color: C.gold, weight: 'bold', align: 'center', mathMode: true });
      dm(ctx, 'r=8\\;(<1\\%\\text{微调})', 1580, 384, { size: 10, color: C.gold, align: 'center', mathMode: true });
      dm(ctx, 'B', 1650, 384, { size: 11, color: C.gold, weight: 'bold', align: 'center', mathMode: true });

      // Merge at ⊕ -> 8 Merged Neurons (x=1980)
      var plusX = 1850, plusY = 210;
      var mrgX = 1980, mrgNodes = [];
      for (var mg = 0; mg < 8; mg++) mrgNodes.push({ x: mrgX, y: nY(mg, 8, 62, 356) });

      ctx.strokeStyle = 'rgba(148,163,184,0.45)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(w0OutX, 116); ctx.lineTo(plusX - 16, plusY - 4); ctx.stroke();
      ctx.strokeStyle = C.gold; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(lOutX, 300); ctx.lineTo(plusX - 16, plusY + 4); ctx.stroke();

      ctx.fillStyle = C.bg; ctx.strokeStyle = C.gold; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(plusX, plusY, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      dm(ctx, '⊕', plusX, plusY, { size: 18, color: C.gold, weight: 'bold', align: 'center' });

      ctx.save();
      ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(247,183,49,0.28)';
      for (var mg2 = 0; mg2 < 8; mg2++) {
        ctx.beginPath(); ctx.moveTo(plusX + 16, plusY); ctx.lineTo(mrgX, mrgNodes[mg2].y); ctx.stroke();
      }
      ctx.restore();
      for (var mg3 = 0; mg3 < 8; mg3++) {
        ctx.fillStyle = C.gold;
        ctx.beginPath(); ctx.arc(mrgX, mrgNodes[mg3].y, 5.5, 0, Math.PI * 2); ctx.fill();
      }

      // -----------------------------------------------------------------------
      // ZONE 4 (x=2040..2600): 8 -> 14 (GELU) -> 8 MLP + Top Residual Skip Arc
      // -----------------------------------------------------------------------
      var mlpHidX = 2260, mlpOutX = 2540;
      var mlpHid = [], mlpOut = [];
      for (var mh = 0; mh < 14; mh++) mlpHid.push({ x: mlpHidX, y: nY(mh, 14, 52, 366) });
      for (var mo = 0; mo < 8; mo++) mlpOut.push({ x: mlpOutX, y: nY(mo, 8, 62, 356) });

      ctx.save();
      ctx.lineWidth = 0.7;
      for (var m1 = 0; m1 < 8; m1++) {
        for (var m2 = 0; m2 < 14; m2++) {
          ctx.strokeStyle = 'rgba(56,189,248,0.13)';
          ctx.beginPath(); ctx.moveTo(mrgX, mrgNodes[m1].y); ctx.lineTo(mlpHidX, mlpHid[m2].y); ctx.stroke();
        }
      }
      for (var m3 = 0; m3 < 14; m3++) {
        for (var m4 = 0; m4 < 8; m4++) {
          ctx.strokeStyle = 'rgba(192,132,252,0.13)';
          ctx.beginPath(); ctx.moveTo(mlpHidX, mlpHid[m3].y); ctx.lineTo(mlpOutX, mlpOut[m4].y); ctx.stroke();
        }
      }
      ctx.restore();

      // Animated firing pulses in Zone 4
      var pulsePhase = (t * 0.7) % 1;
      for (var fp = 0; fp < 6; fp++) {
        var phs = (pulsePhase + fp / 6) % 1;
        var px1 = lerp(mrgX, mlpOutX, phs);
        var py1 = phs < 0.5
          ? lerp(mrgNodes[fp % 8].y, mlpHid[(fp * 2) % 14].y, phs * 2)
          : lerp(mlpHid[(fp * 2) % 14].y, mlpOut[(fp + 1) % 8].y, (phs - 0.5) * 2);
        ctx.fillStyle = C.gold;
        ctx.beginPath(); ctx.arc(px1, py1, 3.2, 0, Math.PI * 2); ctx.fill();
      }

      for (var mh2 = 0; mh2 < 14; mh2++) {
        ctx.fillStyle = C.fut;
        ctx.beginPath(); ctx.arc(mlpHidX, mlpHid[mh2].y, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      for (var mo2 = 0; mo2 < 8; mo2++) {
        ctx.fillStyle = C.put;
        ctx.beginPath(); ctx.arc(mlpOutX, mlpOut[mo2].y, 5.5, 0, Math.PI * 2); ctx.fill();
      }
      dm(ctx, '\\text{GELU (14)}', mlpHidX, 386, { size: 10, color: C.fut, align: 'center', mathMode: true });

      // Top Residual Skip Arc
      ctx.save();
      ctx.strokeStyle = C.whiteDash;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(mrgX, 56);
      ctx.quadraticCurveTo((mrgX + mlpOutX) * 0.5, 18, mlpOutX, 56);
      ctx.stroke();
      ctx.restore();
      ctx.font = '600 10px ' + FONT_UI;
      ctx.fillStyle = C.ivory;
      ctx.textAlign = 'center';
      ctx.fillText('残差跳跃', (mrgX + mlpOutX) * 0.5, 34);

      // -----------------------------------------------------------------------
      // ZONE 5 (x=2600..3200): 9 Quantile Output Neurons + Bell + Guardrails
      // -----------------------------------------------------------------------
      var qOutX = 2740, qOutNodes = [];
      for (var qo = 0; qo < 9; qo++) qOutNodes.push({ x: qOutX, y: nY(qo, 9, 64, 354) });

      ctx.save();
      ctx.lineWidth = 0.8;
      for (var mo3 = 0; mo3 < 8; mo3++) {
        for (var qo2 = 0; qo2 < 9; qo2++) {
          ctx.strokeStyle = qo2 === 4 ? 'rgba(247,183,49,0.28)' : 'rgba(192,132,252,0.14)';
          ctx.beginPath(); ctx.moveTo(mlpOutX, mlpOut[mo3].y); ctx.lineTo(qOutX, qOutNodes[qo2].y); ctx.stroke();
        }
      }
      ctx.restore();

      for (var qo3 = 0; qo3 < 9; qo3++) {
        var isMedQ = qo3 === 4;
        ctx.fillStyle = isMedQ ? C.gold : C.put;
        ctx.beginPath(); ctx.arc(qOutX, qOutNodes[qo3].y, isMedQ ? 6 : 4, 0, Math.PI * 2); ctx.fill();
      }

      // Probability distribution bell & guardrails [0.5%, 25%]
      var distL = 2840, distR = 3150;
      var distT = 46, distB = 368, distH = distB - distT;
      var maxPct = 28;
      function yVolPct(v) { return distB - (clamp(v, 0, maxPct) / maxPct) * distH; }

      var yUpper = yVolPct(25), yLower = yVolPct(0.5);
      ctx.save();
      ctx.strokeStyle = C.whiteDash;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(distL - 8, yUpper); ctx.lineTo(distR, yUpper);
      ctx.moveTo(distL - 8, yLower); ctx.lineTo(distR, yLower);
      ctx.stroke();
      ctx.restore();

      ctx.font = '600 10.5px ' + FONT_UI;
      ctx.fillStyle = C.ivory;
      ctx.textAlign = 'right';
      ctx.fillText('25% 上限', distR, yUpper - 7);
      ctx.fillText('0.5% 下限', distR, yLower + 14);

      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(distL, distT); ctx.lineTo(distL, distB); ctx.stroke();

      var bellMaxW = (distR - distL) * 0.65;
      var sigBell = 3.2;
      ctx.beginPath();
      ctx.moveTo(distL, yVolPct(22));
      for (var v = 22; v >= 2; v -= 0.4) {
        var dens = Math.exp(-0.5 * Math.pow((v - targetMedian) / sigBell, 2));
        ctx.lineTo(distL + dens * bellMaxW, yVolPct(v));
      }
      ctx.lineTo(distL, yVolPct(2));
      ctx.closePath();
      ctx.fillStyle = 'rgba(192,132,252,0.16)';
      ctx.fill();
      ctx.strokeStyle = C.put;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      var qVals = [5.2, 6.8, 8.1, 9.3, targetMedian, 11.7, 13.2, 15.0, 17.4];
      for (var q = 0; q < 9; q++) {
        var qv = qVals[q];
        var qy = yVolPct(qv);
        var isMed = q === 4;
        var densQ = Math.exp(-0.5 * Math.pow((qv - targetMedian) / sigBell, 2));
        var barLen = densQ * bellMaxW;

        ctx.strokeStyle = isMed ? C.gold : 'rgba(192,132,252,0.75)';
        ctx.lineWidth = isMed ? 3.0 : 1.2;
        ctx.beginPath(); ctx.moveTo(distL, qy); ctx.lineTo(distL + barLen, qy); ctx.stroke();

        ctx.fillStyle = isMed ? C.gold : C.put;
        ctx.beginPath(); ctx.arc(distL + barLen, qy, isMed ? 5 : 2.6, 0, Math.PI * 2); ctx.fill();

        // Connect output neuron to quantile bar
        ctx.save();
        ctx.strokeStyle = isMed ? 'rgba(247,183,49,0.55)' : 'rgba(192,132,252,0.22)';
        ctx.lineWidth = isMed ? 1.8 : 0.8;
        ctx.beginPath(); ctx.moveTo(qOutX, qOutNodes[q].y); ctx.lineTo(distL, qy); ctx.stroke();
        ctx.restore();

        dm(ctx, 'q_{' + ((q + 1) * 10) + '}', distL - 8, qy, {
          size: isMed ? 11 : 9.5,
          color: isMed ? C.gold : C.muted,
          weight: isMed ? 'bold' : 'normal',
          align: 'right',
          mathMode: true
        });
      }

      var medY = yVolPct(targetMedian);
      dm(ctx, '\\hat{\\sigma} = q_{0.5} = ' + targetMedian.toFixed(2) + '\\%', distR, medY - 14, {
        size: 13.5,
        color: C.gold,
        weight: 'bold',
        align: 'right',
        mathMode: true
      });

      cam.reset(ctx);
    };
  }

  function initWidgetsCh2Vol(data) {
    injectStyles();
    ensureStoryBus();
    var d = data || {};
    mountFatTailSim(document.getElementById('w-fat-tail-sim'));
    mountEwmaGhost(document.getElementById('w-ewma-ghost'), d.ewma_real);
    mountRv5Close2Close(document.getElementById('w-rv5-close2close'), d.rv5_real_example);
    mountDay100105(document.getElementById('w-day100-105'));
    mountChronosNN(document.getElementById('w-chronos-nn'), d.chronos_252d_real, d.fhs_6scenarios_real);
  }

  global.initWidgetsCh2Vol = initWidgetsCh2Vol;
})(typeof window !== 'undefined' ? window : this);
