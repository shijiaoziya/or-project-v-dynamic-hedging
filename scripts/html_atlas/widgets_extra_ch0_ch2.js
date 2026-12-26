/**
 * Documentary Interactive HTML5 Canvas Widgets — Extra Scenes for Chapters 0 - 2
 * Exposes: window.initWidgetsExtraCh0Ch2(data)
 *
 * Scenes (Document Order):
 *  - Scene 01 (#w-dilemma-seesaw)         : 一亿元的两难 (Auto two-pass playback, Blocker #1 fixed)
 *  - Scene 05 (#w-short-basis-drift)      : 做空与基差漂移
 *  - Scene 07 (#w-backwardation-bleed)    : 贴水收敛的失血
 *  - Scene 13 (#w-crash-rescue-waterfall) : 暴跌中的救援
 *  - Scene 14 (#w-vol-cluster-causal)     : 波动率会扎堆
 *  - Scene 15 (#w-cov-quadrants)          : 协方差四象限
 *  - Scene 18 (#w-overlap-5x5)            : 重叠窗口的假相关
 *  - Scene 21 (#w-median-jensen-clamp)    : 中位数与截断护栏
 */
(function (global) {
  'use strict';

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',      // 510880 金
    up: '#ef5350',        // 上涨/盈利 A股红
    down: '#26a69a',      // 下跌/亏损 A股绿
    fut: '#38bdf8',       // 期货/对冲 青
    put: '#c084fc',       // 期权/护盾 紫
    port: '#f8fafc',      // 组合 象牙白
    ref50: '#7dd3fc',     // 510050 青灰
    rule: 'rgba(255,255,255,0.85)',
    grid: 'rgba(148,163,184,0.08)',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8'
  };

  var FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  var FONT_SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif';

  if (!global.STORY_BUS) {
    global.STORY_BUS = {
      _subs: {},
      state: {},
      on: function (ev, fn) {
        if (!this._subs[ev]) this._subs[ev] = [];
        this._subs[ev].push(fn);
        if (Object.prototype.hasOwnProperty.call(this.state, ev)) {
          try { fn(this.state[ev]); } catch (e) {}
        }
      },
      emit: function (ev, val) {
        this.state[ev] = val;
        var list = this._subs[ev] || [];
        for (var i = 0; i < list.length; i++) {
          try { list[i](val); } catch (e) {}
        }
      }
    };
  }

  if (typeof global.scrollToScene !== 'function') {
    global.scrollToScene = function (n) {
      if (typeof document === 'undefined') return;
      var pad = n < 10 ? '0' + n : String(n);
      var target = document.querySelector('[data-scene="' + n + '"]') ||
        document.querySelector('[data-scene="' + pad + '"]') ||
        document.getElementById('scene-' + n) ||
        document.getElementById('scene-' + pad);
      if (!target) {
        var frames = document.querySelectorAll('.scene-frame');
        if (frames && frames[n - 1]) target = frames[n - 1];
      }
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
  }

  var STYLE_INJECTED = false;
  function injectStyles() {
    if (STYLE_INJECTED || typeof document === 'undefined') return;
    STYLE_INJECTED = true;
    if (document.getElementById('cinema-stage-style')) return;
    var css = [
      '.scene-frame{margin:28px 0;font-family:' + FONT_SANS + ';box-sizing:border-box;position:relative;}',
      '.scene-frame *{box-sizing:border-box;}',
      '.cinema-title{font-size:13px;font-weight:500;color:#94a3b8;margin:0 0 8px 2px;letter-spacing:0.01em;}',
      '.cinema-stage{position:relative;width:100%;display:flex;flex-direction:column;border-radius:14px;overflow:hidden;background:#0b0f19;box-shadow:0 0 0 1px rgba(255,255,255,0.03),inset 0 1px 0 rgba(255,255,255,0.03);}',
      '.cinema-canvas-box{position:relative;width:100%;}',
      '.cinema-canvas-box canvas{display:block;width:100%;height:100%;}',
      '.cinema-ghost-btn{position:absolute;top:10px;right:10px;width:28px;height:28px;border-radius:7px;border:none;background:rgba(15,23,42,0.55);color:#e2e8f0;font-size:13px;line-height:28px;text-align:center;padding:0;cursor:pointer;opacity:0.35;transition:opacity 0.2s ease,background 0.2s ease;z-index:5;user-select:none;}',
      '.cinema-ghost-btn:hover{opacity:1;background:rgba(30,41,59,0.85);}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'cinema-stage-style';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOutQuart(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 4); }
  function seg(t, a, b, fn) {
    if (b <= a) return t >= b ? 1 : 0;
    var p = clamp((t - a) / (b - a), 0, 1);
    return (fn || easeInOutCubic)(p);
  }
  function prefersReducedMotion() {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof global.drawMath === 'function') {
      global.drawMath(ctx, expr, x, y, opts || {});
      return;
    }
    var o = opts || {};
    ctx.save();
    ctx.fillStyle = o.color || C.text;
    ctx.font = (o.weight ? o.weight + ' ' : '') + (o.size || 12) + 'px ' + FONT_MONO;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'alphabetic';
    ctx.fillText(String(expr).replace(/\$/g, ''), x, y);
    ctx.restore();
  }

  function setSubSafe(stage, text) {
    if (typeof global.setCinemaSubtitle === 'function') {
      global.setCinemaSubtitle(stage, text);
    }
  }

  function setupHiDPI(canvas, box, heightPx) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var w = Math.max(box.clientWidth || 720, 300);
    var h = heightPx;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    if (rr < 0) rr = 0;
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

  function createCinemaScene(el, cfg) {
    el.innerHTML = '';
    el.className = 'scene-frame';
    el.setAttribute('data-scene', String(cfg.sceneNum));
    el.innerHTML =
      '<div class="cinema-title">' + cfg.title + '</div>' +
      '<div class="cinema-stage">' +
        '<div class="cinema-canvas-box">' +
          '<canvas></canvas>' +
          '<button class="cinema-ghost-btn" type="button" aria-label="播放控制">↻</button>' +
        '</div>' +
      '</div>';

    var stage = el.querySelector('.cinema-stage');
    var box = el.querySelector('.cinema-canvas-box');
    var canvas = el.querySelector('canvas');
    var btn = el.querySelector('.cinema-ghost-btn');
    var heightPx = cfg.height || 380;
    var duration = cfg.duration || 8.0;

    var state = {
      t: prefersReducedMotion() ? duration : 0,
      playing: false,
      finished: prefersReducedMotion(),
      startedOnce: prefersReducedMotion(),
      visible: false,
      rafId: null,
      lastTs: 0
    };

    var hud = typeof global.attachCinemaSubAndProgress === 'function'
      ? global.attachCinemaSubAndProgress(stage, state, duration)
      : null;

    function updateBtn() { btn.textContent = state.playing ? '⏸' : '↻'; }
    function render() {
      var g = setupHiDPI(canvas, box, heightPx);
      cfg.draw(g.ctx, g.w, g.h, state.t, duration, state, stage);
      if (hud && typeof hud.setProgress === 'function') hud.setProgress(state.t);
    }

    if (hud && hud.progressEl) {
      hud.progressEl.addEventListener('pointerdown', function () {
        if (state.t < duration) state.finished = false;
        render();
      });
      hud.progressEl.addEventListener('pointermove', function (e) {
        if (e.buttons) render();
      });
    }

    if (typeof global.waitForMathFonts === 'function') {
      global.waitForMathFonts(render);
    }

    function tick(ts) {
      if (!state.playing || !state.visible) { state.rafId = null; return; }
      if (!state.lastTs) state.lastTs = ts;
      var dt = Math.min((ts - state.lastTs) / 1000, 0.05);
      state.lastTs = ts;
      state.t = Math.min(state.t + dt, duration);
      render();
      if (state.t >= duration) {
        state.playing = false;
        state.finished = true;
        state.rafId = null;
        updateBtn();
        return;
      }
      state.rafId = requestAnimationFrame(tick);
    }

    function startPlay(fromZero) {
      if (fromZero) { state.t = 0; state.finished = false; }
      if (prefersReducedMotion()) {
        state.t = duration; state.playing = false; state.finished = true;
        updateBtn(); render(); return;
      }
      state.startedOnce = true;
      state.playing = true;
      state.lastTs = 0;
      updateBtn();
      if (!state.rafId && state.visible) state.rafId = requestAnimationFrame(tick);
    }

    function pausePlay() {
      state.playing = false;
      if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }
      updateBtn();
    }

    btn.addEventListener('click', function () {
      if (state.playing) pausePlay();
      else if (state.finished || state.t >= duration) startPlay(true);
      else startPlay(false);
    });

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(function () { render(); }).observe(box);
    } else {
      global.addEventListener('resize', render);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            state.visible = true;
            if (!state.startedOnce) startPlay(true);
            else render();
          } else {
            state.visible = false;
            if (state.playing) pausePlay();
          }
        }
      }, { threshold: 0.55 });
      io.observe(el);
    } else {
      state.visible = true;
      startPlay(true);
    }

    updateBtn();
    render();
  }

  // =========================================================================
  // Scene 01: #w-dilemma-seesaw · 一亿元的两难
  // =========================================================================
  function initDilemmaSeesaw(el, btData) {
    if (!el || !btData || !btData.dates) return;
    var dates = btData.dates;
    var navSpot = btData.nav_spot;
    var navModel = btData.nav_model;
    var N = dates.length;

    var idx2018 = 0, min18 = Infinity;
    var idx2020 = 0, min20 = Infinity;
    for (var i = 0; i < N; i++) {
      var yr = dates[i].slice(0, 4);
      if (yr === '2018' && navSpot[i] < min18) { min18 = navSpot[i]; idx2018 = i; }
      if (yr === '2020' && dates[i] <= '2020-06-01' && navSpot[i] < min20) { min20 = navSpot[i]; idx2020 = i; }
    }

    var minNav = 0.72, maxNav = 2.08;
    createCinemaScene(el, {
      sceneNum: 1,
      title: '一亿元的两难',
      height: 400,
      duration: 9.0,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (t < 3.2) setSubSafe(stage, '第一遍：裸持 $1.00$ 亿红利底仓，$2018$ 年经历 $-23.63\\%$ 最大回撤（$1.08$ 亿 $\\to 0.83$ 亿）');
        else if (t < 5.4) setSubSafe(stage, '$2020$ 年初再遇 $-17.05\\%$ 急跌；八年裸持终值 $1.53$ 亿，夏普比率 $0.41$');
        else if (t < 8.4) setSubSafe(stage, '第二遍：开启期货与期权动态护航，$2020$ 年局部回撤压低至 $-9.28\\%$');
        else setSubSafe(stage, '八年护航终值 $1.94$ 亿（净增 $+4,100$ 万），夏普比率从 $0.41$ 跃升至 $0.61$');

        var padL = 48, padR = 64, padT = 30, padB = 34;
        var plotW = w - padL - padR;
        var plotH = h - padT - padB;
        function xOf(idx) { return padL + (idx / (N - 1)) * plotW; }
        function yOf(v) { return padT + (1 - (v - minNav) / (maxNav - minNav)) * plotH; }

        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var gv = 0.80; gv <= 2.01; gv += 0.40) {
          var gy = yOf(gv);
          ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(w - padR, gy); ctx.stroke();
          ctx.fillStyle = C.muted;
          ctx.font = '10.5px ' + FONT_MONO;
          ctx.textAlign = 'right';
          ctx.fillText(gv.toFixed(1) + '亿', padL - 8, gy + 3);
        }
        var seenY = {};
        ctx.textAlign = 'center';
        for (var k = 0; k < N; k++) {
          var yStr = dates[k].slice(0, 4);
          if (!seenY[yStr]) {
            seenY[yStr] = true;
            ctx.fillStyle = C.muted;
            ctx.fillText(yStr, xOf(k), h - 12);
          }
        }

        // Legend at top-center
        ctx.fillStyle = C.spot;
        ctx.fillRect(padL + 108, 13, 14, 2.5);
        ctx.font = '600 11px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('裸奔底仓 (510880)', padL + 128, 18);
        ctx.fillStyle = C.port;
        ctx.fillRect(padL + 248, 13, 14, 2.5);
        ctx.fillText('动态对冲护航', padL + 268, 18);

        var pSpot;
        if (t < 0.6) pSpot = 0;
        else if (t < 3.2) pSpot = lerp(0, idx2018 / (N - 1), seg(t, 0.6, 3.2, function (p) { return p; }));
        else if (t < 4.4) pSpot = lerp(idx2018 / (N - 1), idx2020 / (N - 1), seg(t, 3.2, 4.4, function (p) { return p; }));
        else pSpot = lerp(idx2020 / (N - 1), 1, seg(t, 4.4, 5.2, function (p) { return p; }));

        var spotMaxIdx = Math.floor(pSpot * (N - 1));
        var spotDim = t >= 5.2 ? lerp(1, 0.22, seg(t, 5.2, 5.7)) : 1;

        if (spotMaxIdx >= 1) {
          ctx.save();
          ctx.globalAlpha = spotDim;

          ctx.fillStyle = 'rgba(38, 166, 154, 0.20)';
          ctx.beginPath();
          var runPeak = navSpot[0];
          ctx.moveTo(xOf(0), yOf(runPeak));
          for (var i0 = 0; i0 <= spotMaxIdx; i0++) {
            if (navSpot[i0] > runPeak) runPeak = navSpot[i0];
            ctx.lineTo(xOf(i0), yOf(runPeak));
          }
          for (var i1 = spotMaxIdx; i1 >= 0; i1--) {
            ctx.lineTo(xOf(i1), yOf(navSpot[i1]));
          }
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (var s = 0; s <= spotMaxIdx; s++) {
            if (s === 0) ctx.moveTo(xOf(s), yOf(navSpot[s]));
            else ctx.lineTo(xOf(s), yOf(navSpot[s]));
          }
          ctx.stroke();

          if (spotMaxIdx >= idx2018) {
            ctx.fillStyle = C.down;
            ctx.font = '600 10.5px ' + FONT_MONO;
            ctx.textAlign = 'left';
            ctx.fillText('2018 回撤 -23.63% (1.08亿→0.83亿)', padL + 6, yOf(navSpot[idx2018]) + 24);
          }
          if (spotMaxIdx >= idx2020) {
            ctx.fillStyle = C.down;
            ctx.textAlign = 'left';
            ctx.fillText('-17.05%', xOf(idx2020) + 16, yOf(navSpot[idx2020]) + 14);
          }
          ctx.restore();
        }

        var pModel = seg(t, 5.6, 8.4, function (p) { return p; });
        var modelMaxIdx = Math.floor(pModel * (N - 1));
        if (modelMaxIdx >= 1) {
          if (modelMaxIdx >= idx2018 - 8) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
            ctx.fillRect(xOf(idx2018 - 10), yOf(navModel[idx2018]) + 4, 24, 10);
            ctx.fillStyle = 'rgba(192, 132, 252, 0.22)';
            ctx.fillRect(xOf(idx2018 - 10), yOf(navModel[idx2018]) + 15, 24, 7);
          }
          if (modelMaxIdx >= idx2020 - 8) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
            ctx.fillRect(xOf(idx2020 - 8), yOf(navModel[idx2020]) + 4, 20, 10);
            ctx.fillStyle = 'rgba(192, 132, 252, 0.22)';
            ctx.fillRect(xOf(idx2020 - 8), yOf(navModel[idx2020]) + 15, 20, 7);
          }

          ctx.save();
          ctx.strokeStyle = C.port;
          ctx.lineWidth = 2.5;
          ctx.shadowColor = 'rgba(247, 183, 49, 0.55)';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          for (var m = 0; m <= modelMaxIdx; m++) {
            if (m === 0) ctx.moveTo(xOf(m), yOf(navModel[m]));
            else ctx.lineTo(xOf(m), yOf(navModel[m]));
          }
          ctx.stroke();
          ctx.restore();

          if (modelMaxIdx >= idx2020) {
            ctx.fillStyle = C.port;
            ctx.font = '600 11px ' + FONT_MONO;
            ctx.textAlign = 'center';
            ctx.fillText('-9.28%', xOf(idx2020), yOf(navModel[idx2020]) - 12);
          }
        }

        var counterVal = 1.00;
        if (t < 0.6) counterVal = 1.00;
        else if (t < 5.2) counterVal = navSpot[spotMaxIdx];
        else if (t < 8.4) counterVal = lerp(1.53, 1.94, seg(t, 5.6, 8.4, easeOutQuart));
        else counterVal = 1.94;

        ctx.fillStyle = C.text;
        ctx.font = '700 18px ' + FONT_MONO;
        ctx.textAlign = 'left';
        ctx.fillText(counterVal.toFixed(2) + ' 亿', padL, 20);

        if (t >= 8.4) {
          var endX = xOf(N - 1) + 8;
          ctx.font = '700 12px ' + FONT_MONO;
          ctx.textAlign = 'left';
          ctx.fillStyle = C.port;
          ctx.fillText('1.94 亿', endX, yOf(navModel[N - 1]) + 4);
          ctx.fillStyle = C.spot;
          ctx.fillText('1.53 亿', endX, yOf(navSpot[N - 1]) + 4);

          ctx.fillStyle = C.muted;
          ctx.font = '600 11px ' + FONT_MONO;
          ctx.textAlign = 'right';
          ctx.fillText('夏普 0.41 → 0.61', w - padR, h - 32);
        }
      }
    });
  }

  // =========================================================================
  // Scene 05: #w-short-basis-drift · 做空与基差漂移
  // =========================================================================
  function initShortBasisDrift(el) {
    if (!el) return;
    createCinemaScene(el, {
      sceneNum: 5,
      title: '做空与基差漂移',
      height: 380,
      duration: 8.5,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (t < 2.0) setSubSafe(stage, '股指期货可先在 $3.00$ 卖出开空，再于 $2.70$ 低价买回平仓赚取 $+0.30$');
        else if (t < 4.0) setSubSafe(stage, '仅需 $12\\%$ 保证金（$240$ 万）即可撬动 $2,000$ 万名义空头，形成 $8.3\\times$ 杠杆');
        else if (t < 6.0) setSubSafe(stage, '$1,200$ 万保证金即可为 $1.00$ 亿红利底仓提供 $1:1$ 名义对冲');
        else setSubSafe(stage, '注意基差漂移：上证红利与上证50 行业错位，风格分化时对冲端可能反向偏离');

        var padL = 48, padR = 32, padT = 24;
        var plotW = w - padL - padR;

        // Top-left: Short trade path with explicit title & price axis
        ctx.fillStyle = C.muted;
        ctx.font = '600 11px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('① 期货做空路径（先卖后买）', padL, padT + 4);

        var pShort = seg(t, 0.2, 1.8, easeOutCubic);
        var topY = padT + 42;
        ctx.strokeStyle = C.grid;
        ctx.beginPath(); ctx.moveTo(padL, topY); ctx.lineTo(padL + plotW * 0.44, topY); ctx.stroke();

        var xSell = padL + 24, xBuy = padL + plotW * 0.34;
        var ySell = topY - 12, yBuy = topY + 26;
        var curX = lerp(xSell, xBuy, pShort), curY = lerp(ySell, yBuy, pShort);
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(xSell, ySell); ctx.lineTo(curX, curY); ctx.stroke();

        ctx.fillStyle = C.fut;
        ctx.beginPath(); ctx.arc(curX, curY, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.font = '600 11px ' + FONT_MONO;
        ctx.fillText('卖出 3.00', xSell, ySell - 8);
        if (pShort > 0.85) {
          ctx.fillStyle = C.up;
          ctx.fillText('买回 2.70 (+0.30)', xBuy - 24, yBuy + 16);
        }

        // Bottom-left: Margin tank with explicit title
        ctx.fillStyle = C.muted;
        ctx.font = '600 11px ' + FONT_SANS;
        ctx.fillText('② 保证金杠杆水箱 (12% = 8.3×)', padL, padT + 102);

        var pTank = seg(t, 2.0, 3.8, easeOutCubic);
        var tx = padL + 16, ty = padT + 114, tw = 88, th = 190;
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.4;
        roundRect(ctx, tx, ty, tw, th, 6);
        ctx.stroke();

        var fillH = th * 0.12 * Math.max(0.2, pTank);
        ctx.fillStyle = C.fut;
        ctx.fillRect(tx + 2, ty + th - fillH - 1, tw - 4, fillH);

        ctx.fillStyle = C.text;
        ctx.font = '600 11px ' + FONT_MONO;
        ctx.textAlign = 'left';
        ctx.fillText('名义本金 2,000 万', tx + tw + 12, ty + 20);
        ctx.fillStyle = C.fut;
        ctx.fillText('12% 保证金 240 万', tx + tw + 12, ty + th - 8);
        if (pTank > 0.7) {
          ctx.fillStyle = C.up;
          ctx.fillText('指数 ±10% → ±200 万', tx + tw + 12, ty + th * 0.5);
        }

        // Top-right: 1.00亿 vs 1,200万
        var pScale = seg(t, 4.0, 5.8, easeOutCubic);
        if (pScale > 0.01) {
          var rx = padL + plotW * 0.52;
          ctx.save();
          ctx.globalAlpha = pScale;
          ctx.fillStyle = 'rgba(247, 183, 49, 0.22)';
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.5;
          roundRect(ctx, rx, padT + 10, 120, 62, 6);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = C.spot;
          ctx.font = '600 11.5px ' + FONT_MONO;
          ctx.fillText('底仓 1.00 亿', rx + 14, padT + 45);

          ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.strokeStyle = C.fut;
          roundRect(ctx, rx + 138, padT + 38, 102, 34, 6);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = C.fut;
          ctx.fillText('1,200 万对冲', rx + 146, padT + 59);
          ctx.restore();
        }

        // Bottom-right: Sector divergence with clear legend
        var pDiv = seg(t, 6.0, 8.0, easeOutCubic);
        if (pDiv > 0.01) {
          var bx = padL + plotW * 0.52, by = padT + 114, bw = plotW * 0.44;
          ctx.save();
          ctx.globalAlpha = pDiv;

          // Legend
          ctx.fillStyle = C.spot;
          ctx.fillRect(bx, by - 4, 12, 8);
          ctx.font = '600 10.5px ' + FONT_SANS;
          ctx.fillText('510880 上证红利', bx + 16, by + 4);
          ctx.fillStyle = C.ref50;
          ctx.fillRect(bx + 126, by - 4, 12, 8);
          ctx.fillText('510050 上证50', bx + 142, by + 4);

          ctx.fillStyle = C.text;
          ctx.font = '600 11.5px ' + FONT_SANS;
          ctx.fillText('科技半导体：0.00% vs 21.01%', bx, by + 34);
          ctx.fillStyle = C.spot;
          ctx.fillRect(bx, by + 44, 3, 14);
          ctx.fillStyle = C.ref50;
          ctx.fillRect(bx, by + 64, bw * 0.65 * pDiv, 14);

          ctx.fillStyle = C.text;
          ctx.fillText('消费医药：5.98% vs 20.13%', bx, by + 110);
          ctx.fillStyle = C.spot;
          ctx.fillRect(bx, by + 120, bw * 0.18 * pDiv, 14);
          ctx.fillStyle = C.ref50;
          ctx.fillRect(bx, by + 140, bw * 0.62 * pDiv, 14);
          ctx.restore();
        }
      }
    });
  }

  // =========================================================================
  // Scene 07: #w-backwardation-bleed · 贴水收敛的失血
  // =========================================================================
  function initBackwardationBleed(el) {
    if (!el) return;
    createCinemaScene(el, {
      sceneNum: 7,
      title: '贴水收敛的失血',
      height: 380,
      duration: 8.5,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (t < 2.2) {
          setSubSafe(stage, '现货纹丝不动在 $3.00$ 元，期货却折价贴水在 $2.97$ 元（$-1.00\\%$）');
        } else if (t < 5.0) {
          setSubSafe(stage, '临近到期日 $T$，交割机制迫使期货从 $2.97$ 向上收敛至 $3.00$，空头被迫高价买回');
        } else if (t < 6.8) {
          setSubSafe(stage, '分红预期、套保空头与悲观情绪将期货压在理论价 $F = S e^{r_f \\tau}$ 下方');
        } else {
          setSubSafe(stage, '现货 $0$ 万 $+$ 期货白亏 $-100$ 万；若全年 $12$ 个月连续换月，年化贴水失血可达 $-3\\%\\sim -5\\%$');
        }

        var padL = 54, padR = 24, padT = 24, padB = 36;
        var totalW = w - padL - padR;
        var leftW = totalW * 0.64;
        var rightX = padL + totalW * 0.68;
        var rightW = totalW * 0.32;
        var plotH = h - padT - padB;

        function xT(u) { return padL + u * leftW; }
        function yP(v) { return padT + (1 - (v - 2.94) / 0.10) * plotH; }

        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var pv = 2.94; pv <= 3.041; pv += 0.02) {
          var gy = yP(pv);
          ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(padL + leftW, gy); ctx.stroke();
          ctx.fillStyle = C.muted;
          ctx.font = '10.5px ' + FONT_MONO;
          ctx.textAlign = 'right';
          ctx.fillText(pv.toFixed(2), padL - 8, gy + 3);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.moveTo(padL, padT); ctx.lineTo(padL, h - padB); ctx.lineTo(padL + leftW, h - padB);
        ctx.stroke();

        ctx.fillStyle = C.muted;
        ctx.font = '10.5px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('合约存续期 t=0', padL, h - 14);
        ctx.textAlign = 'right';
        ctx.fillText('到期交割日 T', padL + leftW, h - 14);

        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(xT(0), yP(3.00)); ctx.lineTo(xT(1), yP(3.00)); ctx.stroke();
        ctx.fillStyle = C.spot;
        ctx.font = '600 11px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('现货 S = 3.00 元', xT(0.02), yP(3.00) - 8);

        ctx.strokeStyle = C.down;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(xT(0.03), yP(3.00)); ctx.lineTo(xT(0.03), yP(2.97));
        ctx.stroke();
        ctx.fillStyle = C.down;
        ctx.font = '600 11px ' + FONT_MONO;
        ctx.fillText('贴水 -0.03 (-1.00%)', xT(0.05), yP(2.985));

        var pConv = seg(t, 1.4, 4.8, easeInOutCubic);
        if (pConv > 0.01) {
          ctx.fillStyle = 'rgba(38, 166, 154, 0.20)';
          ctx.beginPath();
          ctx.moveTo(xT(0), yP(3.00));
          ctx.lineTo(xT(pConv), yP(3.00));
          ctx.lineTo(xT(pConv), yP(lerp(2.97, 3.00, pConv)));
          ctx.lineTo(xT(0), yP(2.97));
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(xT(0), yP(2.97));
          ctx.lineTo(xT(pConv), yP(lerp(2.97, 3.00, pConv)));
          ctx.stroke();

          ctx.fillStyle = C.fut;
          ctx.beginPath(); ctx.arc(xT(0), yP(2.97), 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.font = '600 10.5px ' + FONT_SANS;
          ctx.textAlign = 'left';
          ctx.fillText('卖出开空 @ 2.97', xT(0.02), yP(2.97) + 16);

          if (pConv > 0.92) {
            ctx.fillStyle = C.down;
            ctx.beginPath(); ctx.arc(xT(1), yP(3.00), 4.5, 0, Math.PI * 2); ctx.fill();
            ctx.textAlign = 'right';
            // Placed cleanly below at yP(2.956), clear of cyan line & 情绪 pointer
            ctx.fillText('到期被迫买回 @ 3.00', xT(0.98), yP(2.956));
          }
        }

        var pTheo = seg(t, 4.8, 6.4, easeOutCubic);
        if (pTheo > 0.01) {
          ctx.save();
          ctx.globalAlpha = pTheo;
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = C.rule;
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(xT(0), yP(3.028)); ctx.lineTo(xT(1), yP(3.00)); ctx.stroke();
          ctx.restore();

          drawMathSafe(ctx, 'F = S e^{r_f \\tau}', xT(0.06), yP(3.033), { size: 11.5, color: C.text, mathMode: true });

          var causes = ['分红预期', '套保空头', '情绪'];
          var xs = [0.24, 0.50, 0.76];
          ctx.fillStyle = C.muted;
          ctx.font = '500 10.5px ' + FONT_SANS;
          ctx.textAlign = 'center';
          for (var i = 0; i < 3; i++) {
            var ax = xT(xs[i]);
            ctx.strokeStyle = 'rgba(255,255,255,0.40)';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(ax, yP(3.018)); ctx.lineTo(ax, yP(2.990)); ctx.stroke();
            ctx.fillText(causes[i], ax, yP(3.024));
          }
        }

        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        roundRect(ctx, rightX, padT, rightW, plotH, 8);
        ctx.fill();

        var bleedPct = -1.00 * pConv;
        var bleedWan = Math.round(-100 * pConv);
        ctx.fillStyle = C.muted;
        ctx.font = '600 11px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('空头账户实时失血', rightX + 12, padT + 22);

        ctx.fillStyle = C.spot;
        ctx.font = '11px ' + FONT_MONO;
        ctx.fillText('现货持仓:  0 万', rightX + 12, padT + 46);
        ctx.fillStyle = C.down;
        ctx.fillText('期货收敛: ' + bleedWan + ' 万', rightX + 12, padT + 66);

        ctx.fillStyle = C.down;
        ctx.font = '700 18px ' + FONT_MONO;
        ctx.fillText(bleedPct.toFixed(2) + '%', rightX + 12, padT + 96);

        var pSaw = seg(t, 6.2, 8.2, easeOutCubic);
        var sx = rightX + 12, sy = padT + 130, sw = rightW - 24, sh = plotH - 148;
        ctx.fillStyle = C.muted;
        ctx.font = '600 10.5px ' + FONT_SANS;
        ctx.fillText('12 个月连续换月锯齿', sx, sy - 6);

        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath(); ctx.moveTo(sx, sy + 8); ctx.lineTo(sx + sw, sy + 8); ctx.stroke();

        if (pSaw > 0.01) {
          var months = Math.ceil(pSaw * 12);
          ctx.strokeStyle = C.down;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          var curY = sy + 12;
          ctx.moveTo(sx, curY);
          for (var m = 1; m <= months; m++) {
            var mx1 = sx + (m / 12) * sw;
            var nextY = curY + (sh - 24) / 12;
            ctx.lineTo(mx1 - 2, nextY);
            ctx.lineTo(mx1, nextY);
            curY = nextY;
          }
          ctx.stroke();

          if (pSaw > 0.8) {
            ctx.fillStyle = C.down;
            ctx.font = '700 11.5px ' + FONT_MONO;
            ctx.fillText('年化失血 -3% ~ -5%', sx, sy + sh);
          }
        }
      }
    });
  }

  // =========================================================================
  // Scene 13: #w-crash-rescue-waterfall · 暴跌中的救援
  // =========================================================================
  function initCrashRescueWaterfall(el, crData) {
    if (!el) return;
    var d = crData || {
      h_spot_pct: -4.5, fut_contrib_pct: 2.0, put_contrib_pct: 0.7, portfolio_net_pct: -1.8, loss_reduction_pct: 60.0
    };

    createCinemaScene(el, {
      sceneNum: 13,
      title: '暴跌中的救援',
      height: 380,
      duration: 7.5,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (t < 2.0) setSubSafe(stage, '暴跌日底仓单独承受 $-4.50\\%$ 回撤（$-450$ 万）');
        else if (t < 3.5) setSubSafe(stage, '期货空头逆势盈利 $+2.00\\%$（$+200$ 万），填补近半亏损');
        else if (t < 5.0) setSubSafe(stage, '看跌期权凸性加速生效再补 $+0.70\\%$（$+70$ 万）');
        else setSubSafe(stage, '组合净损益收窄至 $-1.80\\%$（$-180$ 万），亏损减少 $60\\%$');

        var padL = 48, padR = 32, padT = 28, padB = 34;
        var plotW = w - padL - padR;
        var plotH = h - padT - padB;
        function yPct(p) { return padT + 26 + (-p / 5.5) * (plotH - 46); }

        var zeroY = yPct(0);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(padL, zeroY); ctx.lineTo(w - padR, zeroY); ctx.stroke();

        var bw = Math.min(72, plotW * 0.13);
        var xs = [padL + plotW * 0.12, padL + plotW * 0.34, padL + plotW * 0.56, padL + plotW * 0.78];

        var p1 = seg(t, 0.2, 1.8, easeOutCubic);
        if (p1 > 0.01) {
          var v1 = d.h_spot_pct * p1;
          ctx.fillStyle = C.down;
          roundRect(ctx, xs[0], zeroY, bw, yPct(v1) - zeroY, 4);
          ctx.fill();
          ctx.fillStyle = C.text;
          ctx.font = '700 12px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.fillText(v1.toFixed(2) + '%', xs[0] + bw * 0.5, yPct(v1) + 16);
          ctx.fillStyle = C.spot;
          ctx.fillText('底仓 -450 万', xs[0] + bw * 0.5, zeroY - 10);
        }

        var p2 = seg(t, 2.0, 3.4, easeOutCubic);
        if (p2 > 0.01) {
          var bot2 = yPct(d.h_spot_pct);
          var top2 = yPct(d.h_spot_pct + d.fut_contrib_pct * p2);
          ctx.fillStyle = C.fut;
          roundRect(ctx, xs[1], top2, bw, bot2 - top2, 4);
          ctx.fill();
          ctx.fillStyle = C.fut;
          ctx.font = '700 11.5px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.fillText('期货空头 +' + (d.fut_contrib_pct * p2).toFixed(2) + '%', xs[1] + bw * 0.5, top2 - 10);
        }

        var p3 = seg(t, 3.5, 4.9, easeOutCubic);
        if (p3 > 0.01) {
          var bot3 = yPct(d.h_spot_pct + d.fut_contrib_pct);
          var top3 = yPct(d.h_spot_pct + d.fut_contrib_pct + d.put_contrib_pct * p3);
          ctx.fillStyle = C.put;
          roundRect(ctx, xs[2], top3, bw, bot3 - top3, 4);
          ctx.fill();
          ctx.fillStyle = C.put;
          ctx.font = '700 11.5px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.fillText('看跌期权 +' + (d.put_contrib_pct * p3).toFixed(2) + '%', xs[2] + bw * 0.5, top3 - 10);
        }

        var p4 = seg(t, 5.0, 6.8, easeOutCubic);
        if (p4 > 0.01) {
          var v4 = d.portfolio_net_pct * p4;
          ctx.save();
          ctx.fillStyle = 'rgba(248, 250, 252, 0.90)';
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.6;
          roundRect(ctx, xs[3], zeroY, bw, yPct(v4) - zeroY, 4);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.strokeRect(xs[3], yPct(d.portfolio_net_pct), bw, yPct(d.h_spot_pct) - yPct(d.portfolio_net_pct));
          ctx.restore();

          // Placed cleanly above zeroY (zero overlap with dashed box!)
          ctx.fillStyle = C.port;
          ctx.font = '700 11.5px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.fillText('净损益 -1.80% (-180万)', xs[3] + bw * 0.5, zeroY - 10);

          ctx.fillStyle = C.spot;
          ctx.fillText('少亏 60%', xs[3] + bw * 0.5, (yPct(d.portfolio_net_pct) + yPct(d.h_spot_pct)) * 0.5 + 4);

          drawMathSafe(ctx, 'W = h + \\Sigma x', padL, padT + 14, {
            size: 13.5, color: C.text, align: 'left', mathMode: true
          });
        }
      }
    });
  }

  // =========================================================================
  // Scene 14: #w-vol-cluster-causal · 波动率会扎堆
  // =========================================================================
  function initVolClusterCausal(el, ewmaData) {
    if (!el || !ewmaData || !ewmaData.ret_1d_pct) return;
    var rets = ewmaData.ret_1d_pct;
    var crashIdx = ewmaData.crash_idx || 59;
    var N = rets.length;

    createCinemaScene(el, {
      sceneNum: 14,
      title: '波动率会扎堆',
      height: 380,
      duration: 8.0,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (t < 2.5) setSubSafe(stage, '85 个交易日涨跌方向看似杂乱无章，接近白噪声');
        else if (t < 5.0) setSubSafe(stage, '取绝对值 $|r_t|$ 后波动率扎堆清晰可见：暴跌前后高波动成簇出现');
        else setSubSafe(stage, '因果信息壁垒 $\\mathcal{F}_t$ 严格隔绝未来数据，条件分布预测随状态动态展宽');

        var padL = 52, padR = 32, padT = 28, padB = 34;
        var plotW = w - padL - padR;
        var plotH = h - padT - padB;
        var midY = padT + plotH * 0.55;
        var barW = Math.max(2, (plotW / N) - 1.5);

        // Y-axis ticks & labels
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        ctx.font = '10.5px ' + FONT_MONO;
        ctx.textAlign = 'right';
        [5, 0, -5].forEach(function (rv) {
          var yy = midY - (rv / 10) * (plotH * 0.45);
          ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(w - padR, yy); ctx.stroke();
          ctx.fillStyle = C.muted;
          ctx.fillText(rv + '%', padL - 8, yy + 3);
        });
        ctx.fillStyle = C.muted;
        ctx.font = '10.5px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('日收益率 / 绝对振幅', padL, padT - 10);
        ctx.fillText('2019-11-01', padL, h - 12);
        ctx.textAlign = 'right';
        ctx.fillText('85 个交易日', w - padR, h - 12);

        var pBars = seg(t, 0.1, 2.4, function (p) { return p; });
        var pFlip = seg(t, 2.5, 4.8, easeInOutCubic);
        var pWall = seg(t, 5.0, 7.2, easeInOutCubic);

        var maxCount = Math.floor(pBars * N);
        var wallX = padL + (crashIdx / N) * plotW;

        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(w - padR, midY); ctx.stroke();

        for (var i = 0; i <= maxCount; i++) {
          var r = rets[i];
          var bx = padL + (i / N) * plotW;
          var mag = (Math.abs(r) / 10) * (plotH * 0.45);
          var signedY = r >= 0 ? midY - mag : midY;
          var absY = midY - mag;
          var by = lerp(signedY, absY, pFlip);

          var isFuture = pWall > 0.05 && bx > lerp(padL, wallX, pWall);
          ctx.fillStyle = isFuture ? 'rgba(148,163,184,0.16)' : (pFlip > 0.5 ? C.text : (r >= 0 ? C.up : C.down));
          ctx.fillRect(bx, by, barW, mag);
        }

        if (pWall > 0.02) {
          var wx = lerp(padL, wallX, pWall);
          ctx.fillStyle = 'rgba(148,163,184,0.10)';
          ctx.fillRect(wx, padT, w - padR - wx, plotH);

          ctx.strokeStyle = C.rule;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(wx, padT); ctx.lineTo(wx, h - padB); ctx.stroke();

          // Placed cleanly to the left of the wall, inside plot area
          drawMathSafe(ctx, '\\mathcal{F}_t', wx - 16, padT + 22, {
            size: 14, color: C.text, align: 'right', mathMode: true
          });

          if (pWall > 0.85) {
            ctx.fillStyle = 'rgba(226,232,240,0.15)';
            ctx.beginPath();
            ctx.moveTo(wx, midY);
            ctx.lineTo(w - padR, midY - 75);
            ctx.lineTo(w - padR, midY + 75);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = C.text;
            ctx.font = '600 11px ' + FONT_MONO;
            ctx.textAlign = 'right';
            ctx.fillText('条件波动率 5.5%', w - padR - 8, midY - 52);
            ctx.fillStyle = C.muted;
            ctx.fillText('无条件波动率 2.5%', w - padR - 8, midY - 14);
          }
        }
      }
    });
  }

  // =========================================================================
  // Scene 15: #w-cov-quadrants · 协方差四象限
  // =========================================================================
  function initCovQuadrants(el, fhsData) {
    if (!el) return;
    var pts = (fhsData && fhsData.scenarios) ? fhsData.scenarios.map(function (s) {
      return { x: s.r5_spot * 100, y: s.r5_50 * 100 };
    }) : [
      { x: 2.04, y: 1.67 }, { x: -0.09, y: -0.16 }, { x: 2.61, y: -1.71 },
      { x: -0.05, y: 1.47 }, { x: -0.95, y: 2.73 }, { x: -4.99, y: -6.70 }
    ];
    var mx = 0, my = 0;
    pts.forEach(function (p) { mx += p.x; my += p.y; });
    mx /= pts.length; my /= pts.length;

    createCinemaScene(el, {
      sceneNum: 15,
      title: '协方差四象限',
      height: 380,
      duration: 8.5,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (t < 2.0) setSubSafe(stage, '以样本均值为原点划分四象限：一三象限为同向正贡献，二四象限为反向负贡献');
        else if (t < 5.0) setSubSafe(stage, '6 个真实 5 日情景依次落入象限，危机暴跌点在第三象限拉出最大红色正矩形');
        else if (t < 6.8) setSubSafe(stage, '正面积矩形压倒负面积矩形，两只标的呈正相关 $\\rho = +0.76$，$\\text{Cov}(X,Y) > 0$');
        else setSubSafe(stage, '相关性从 $\\rho = +1 \\to 0 \\to -1$ 连续演示后定格于真实分布');

        var padL = 56, padR = 32, padT = 28, padB = 34;
        var plotW = w - padL - padR;
        var plotH = h - padT - padB;
        var cx = padL + plotW * 0.56, cy = padT + plotH * 0.42;
        var scaleX = plotW * 0.088, scaleY = plotH * 0.068;

        function px(vx) { return cx + (vx - mx) * scaleX; }
        function py(vy) { return cy - (vy - my) * scaleY; }

        var pQuad = seg(t, 0.1, 1.8, easeOutCubic);
        ctx.save();
        ctx.globalAlpha = pQuad;
        ctx.fillStyle = 'rgba(239, 83, 80, 0.07)';
        ctx.fillRect(cx, padT, w - padR - cx, cy - padT);
        ctx.fillRect(padL, cy, cx - padL, h - padB - cy);
        ctx.fillStyle = 'rgba(38, 166, 154, 0.07)';
        ctx.fillRect(padL, padT, cx - padL, cy - padT);
        ctx.fillRect(cx, cy, w - padR - cx, h - padB - cy);

        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, cy); ctx.lineTo(w - padR, cy);
        ctx.moveTo(cx, padT); ctx.lineTo(cx, h - padB);
        ctx.stroke();

        // Axis ticks & quadrant explanations
        ctx.fillStyle = C.muted;
        ctx.font = '10.5px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('510050 5日收益 (%)', cx + 8, padT + 14);
        ctx.textAlign = 'right';
        ctx.fillText('510880 5日收益 (%)', w - padR, cy - 8);
        ctx.fillText('Ⅰ/Ⅲ 同向正贡献 (红)', w - padR, h - 12);
        ctx.textAlign = 'left';
        ctx.fillText('Ⅱ/Ⅳ 反向负贡献 (绿)', padL, h - 12);
        ctx.restore();

        var pPts = seg(t, 2.0, 4.8, easeOutCubic);
        var morphRho = t >= 6.8 && t < 8.0 ? Math.sin(seg(t, 6.8, 8.0, function (p) { return p; }) * Math.PI * 2) : 0;

        var showCount = Math.ceil(pPts * pts.length);
        for (var i = 0; i < showCount; i++) {
          var pt = pts[i];
          var vx = pt.x, vy = pt.y;
          if (Math.abs(morphRho) > 0.02) {
            vy = lerp(pt.y, morphRho > 0 ? pt.x : -pt.x, Math.abs(morphRho) * 0.7);
          }
          var x1 = clamp(px(vx), padL + 4, w - padR - 4);
          var y1 = clamp(py(vy), padT + 4, h - padB - 4);
          var prod = (vx - mx) * (vy - my);

          ctx.fillStyle = prod >= 0 ? 'rgba(239, 83, 80, 0.24)' : 'rgba(38, 166, 154, 0.24)';
          ctx.fillRect(Math.min(cx, x1), Math.min(cy, y1), Math.abs(x1 - cx), Math.abs(y1 - cy));

          ctx.fillStyle = i === 5 ? C.spot : C.text;
          ctx.beginPath(); ctx.arc(x1, y1, i === 5 ? 5.5 : 4, 0, Math.PI * 2); ctx.fill();
        }

        if (t >= 5.0) {
          var rhoDisp = Math.abs(morphRho) > 0.05 ? (morphRho > 0 ? 0.95 : -0.85) : 0.76;
          var covSign = rhoDisp < 0 ? '< 0' : '> 0';
          drawMathSafe(ctx, '\\rho = ' + (rhoDisp >= 0 ? '+' : '') + rhoDisp.toFixed(2) + ',\\ \\text{Cov}(X,Y) ' + covSign, w - padR, padT + 18, {
            size: 12.5, color: rhoDisp >= 0 ? C.up : C.down, align: 'right', mathMode: true
          });
        }
      }
    });
  }

  // =========================================================================
  // Scene 18: #w-overlap-5x5 · 重叠窗口的假相关
  // =========================================================================
  function initOverlap5x5(el) {
    if (!el) return;
    createCinemaScene(el, {
      sceneNum: 18,
      title: '重叠窗口的假相关',
      height: 380,
      duration: 8.5,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (t < 2.0) setSubSafe(stage, '相邻两日的 5 日滚动窗口错开 1 格，天然共享 4 天相同数据');
        else if (t < 5.0) setSubSafe(stage, '展开为 $5\\times 5$ 协方差矩阵：主对角线 $4$ 个共享日贡献 $\\sigma_0^2$，其余 $21$ 项为 $0$');
        else if (t < 6.5) setSubSafe(stage, '由此产生一阶伪自相关 $\\rho_1 = 4/5 = 0.80$，并非真实预测能力');
        else setSubSafe(stage, '训练与测试切分必须插入 Purge 剔除带与 Embargo 隔离带彻底切断泄漏');

        var padL = 48, padR = 32, padT = 22;
        var plotW = w - padL - padR;

        var pWin = seg(t, 0.1, 1.8, easeOutCubic);
        var cell = 28, ox = padL + 16, oy = padT + 14;
        ctx.fillStyle = C.spot;
        ctx.font = '600 10.5px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('窗口 t', ox + 5 * cell + 36, oy + 14);
        if (pWin > 0.4) {
          ctx.fillStyle = C.fut;
          ctx.fillText('窗口 t-1 (共享 4 日)', ox + 6 * cell + 8, oy + 40);
        }

        for (var i = 0; i < 5; i++) {
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(ox + i * cell, oy, cell - 3, 20);
          if (pWin > 0.4) {
            ctx.strokeStyle = C.fut;
            ctx.strokeRect(ox + (i + 1) * cell, oy + 26, cell - 3, 20);
          }
        }

        var pGrid = seg(t, 2.0, 4.8, easeOutCubic);
        if (pGrid > 0.01) {
          var gx = padL + 16, gy = padT + 86, gSize = 36;
          for (var r = 0; r < 5; r++) {
            for (var c = 0; c < 5; c++) {
              // Main diagonal (r === c) for the 4 shared days
              var isDiag = (r === c && r < 4);
              ctx.fillStyle = isDiag ? 'rgba(247, 183, 49, ' + (0.45 * pGrid).toFixed(2) + ')' : 'rgba(148,163,184,0.08)';
              ctx.fillRect(gx + c * gSize, gy + r * gSize, gSize - 3, gSize - 3);
              if (isDiag) {
                drawMathSafe(ctx, '\\sigma_0^2', gx + c * gSize + gSize * 0.46, gy + r * gSize + 21, {
                  size: 11, color: C.spot, align: 'center', mathMode: true
                });
              } else {
                ctx.fillStyle = C.muted;
                ctx.font = '600 11px ' + FONT_MONO;
                ctx.textAlign = 'center';
                ctx.fillText('0', gx + c * gSize + gSize * 0.46, gy + r * gSize + 21);
              }
            }
          }
        }

        var pRho = seg(t, 5.0, 6.4, easeOutQuart);
        if (pRho > 0.01) {
          var rx = padL + plotW * 0.48;
          drawMathSafe(ctx, '\\rho_1 = 4/5 = ' + (0.80 * pRho).toFixed(2), rx, padT + 130, {
            size: 17, color: C.spot, align: 'left', mathMode: true
          });
        }

        var pPurge = seg(t, 6.5, 8.2, easeOutCubic);
        if (pPurge > 0.01) {
          var tx = padL + plotW * 0.48, ty = padT + 190, tw = plotW * 0.48;
          ctx.fillStyle = 'rgba(247,183,49,0.28)';
          ctx.fillRect(tx, ty, tw * 0.45, 24);
          ctx.fillStyle = 'rgba(56,189,248,0.28)';
          ctx.fillRect(tx + tw * 0.55, ty, tw * 0.45, 24);

          ctx.fillStyle = C.spot;
          ctx.font = '600 10.5px ' + FONT_SANS;
          ctx.textAlign = 'center';
          ctx.fillText('训练集', tx + tw * 0.225, ty + 16);
          ctx.fillStyle = C.fut;
          ctx.fillText('测试集', tx + tw * 0.775, ty + 16);

          ctx.fillStyle = C.rule;
          ctx.fillRect(tx + tw * 0.45, ty, tw * 0.05 * pPurge, 24);
          ctx.fillStyle = C.muted;
          ctx.fillRect(tx + tw * 0.50, ty, tw * 0.05 * pPurge, 24);

          ctx.fillStyle = C.text;
          ctx.font = '600 11px ' + FONT_SANS;
          ctx.fillText('Purge / Embargo 隔离带', tx + tw * 0.50, ty + 42);
        }
      }
    });
  }

  // =========================================================================
  // Scene 21: #w-median-jensen-clamp · 中位数与截断护栏
  // =========================================================================
  function initMedianJensenClamp(el) {
    if (!el) return;
    createCinemaScene(el, {
      sceneNum: 21,
      title: '中位数与截断护栏',
      height: 380,
      duration: 7.5,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (t < 2.5) setSubSafe(stage, '加入 $20.0\\%$ 极端值后，均值被拖高至 $5.17\\%$，中位数仅微移至 $2.25\\%$');
        else if (t < 5.0) setSubSafe(stage, '右偏对数正态下 Jensen 均值 $\\mathbb{E}[e^u] > e^{\\mathbb{E}[u]}$，而中位数严格保序');
        else setSubSafe(stage, '最终输出经 $[0.5\\%, 25\\%]$ 护栏截断：$\\hat{\\sigma} = \\mathcal{T}(e^{q_{0.5}})$');

        var padL = 48, padR = 32, padT = 20;
        var plotW = w - padL - padR;

        var lineY = padT + 56;
        function xPct(v) { return padL + (v / 22) * plotW; }

        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(padL, lineY); ctx.lineTo(w - padR, lineY); ctx.stroke();

        [2.0, 2.1, 2.2, 2.3, 2.4].forEach(function (v) {
          ctx.fillStyle = C.text;
          ctx.beginPath(); ctx.arc(xPct(v), lineY, 4, 0, Math.PI * 2); ctx.fill();
        });

        var pOut = seg(t, 0.8, 2.2, easeOutCubic);
        if (pOut > 0.01) {
          ctx.fillStyle = C.up;
          ctx.beginPath(); ctx.arc(xPct(lerp(22, 20.0, pOut)), lineY, 5.5, 0, Math.PI * 2); ctx.fill();
        }

        var meanV = lerp(2.2, 5.17, pOut);
        var medV = lerp(2.2, 2.25, pOut);

        ctx.fillStyle = C.spot;
        ctx.font = '600 11.5px ' + FONT_MONO;
        ctx.textAlign = 'left';
        ctx.fillText('中位数 ' + medV.toFixed(2) + '%', xPct(medV) - 10, lineY - 16);
        ctx.fillStyle = C.text;
        ctx.fillText('均值 ' + meanV.toFixed(2) + '%', xPct(meanV), lineY + 22);

        var ex = padL, ey = padT + 124, ew = plotW * 0.45, eh = 138;
        ctx.strokeStyle = C.grid;
        ctx.strokeRect(ex, ey, ew, eh);

        var pExp = seg(t, 2.2, 4.8, easeOutCubic);
        ctx.fillStyle = 'rgba(192, 132, 252, 0.16)';
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ex, ey + eh);
        var steps = 50;
        var maxS = Math.max(2, Math.floor(pExp * steps));
        for (var s = 0; s <= maxS; s++) {
          var u = (s / steps) * 3.5 + 0.05;
          var pdf = Math.exp(-Math.pow(Math.log(u) + 0.1, 2) / 0.72) / (u * 0.85);
          var xx = ex + (s / steps) * ew;
          var yy = ey + eh - clamp(pdf * 1.15, 0, 0.92) * eh;
          ctx.lineTo(xx, yy);
        }
        ctx.stroke();
        ctx.lineTo(ex + (maxS / steps) * ew, ey + eh);
        ctx.closePath();
        ctx.fill();

        if (pExp > 0.5) {
          var xMed = ex + ew * 0.28, xMean = ex + ew * 0.46;
          ctx.strokeStyle = C.spot;
          ctx.beginPath(); ctx.moveTo(xMed, ey + 18); ctx.lineTo(xMed, ey + eh); ctx.stroke();
          ctx.strokeStyle = C.up;
          ctx.beginPath(); ctx.moveTo(xMean, ey + 42); ctx.lineTo(xMean, ey + eh); ctx.stroke();

          drawMathSafe(ctx, '\\mathbb{E}[e^u] > e^{\\mathbb{E}[u]}', ex + ew - 10, ey + 24, {
            size: 12, color: C.text, align: 'right', mathMode: true
          });
        }

        var gx = padL + plotW * 0.54, gy = padT + 190, gw = plotW * 0.42;
        var xLo = gx + gw * 0.15, xHi = gx + gw * 0.85;
        ctx.strokeStyle = C.grid;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.stroke();

        var pGuard = seg(t, 4.8, 7.0, easeOutCubic);
        ctx.strokeStyle = C.rule;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(xLo, gy - 32); ctx.lineTo(xLo, gy + 32);
        ctx.moveTo(xHi, gy - 32); ctx.lineTo(xHi, gy + 32);
        ctx.stroke();

        ctx.fillStyle = C.text;
        ctx.font = '600 11px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.fillText('0.5%', xLo, gy + 48);
        ctx.fillText('25.0%', xHi, gy + 48);

        if (pGuard > 0.1) {
          ctx.fillStyle = C.spot;
          ctx.beginPath(); ctx.arc(gx + gw * 0.34, gy, 5, 0, Math.PI * 2); ctx.fill();
          drawMathSafe(ctx, '\\hat{\\sigma} = \\mathcal{T}(e^{q_{0.5}})', gx + gw * 0.50, gy - 44, {
            size: 13.5, color: C.spot, align: 'center', mathMode: true
          });
        }
      }
    });
  }

  global.initWidgetsExtraCh0Ch2 = function (data) {
    injectStyles();
    var d = data || global.ATLAS_DATA || {};
    initDilemmaSeesaw(document.getElementById('w-dilemma-seesaw'), d.backtest_replay_real);
    initShortBasisDrift(document.getElementById('w-short-basis-drift'));
    initBackwardationBleed(document.getElementById('w-backwardation-bleed'));
    initCrashRescueWaterfall(document.getElementById('w-crash-rescue-waterfall'), d.crash_rescue_sync);
    initVolClusterCausal(document.getElementById('w-vol-cluster-causal'), d.ewma_real);
    initCovQuadrants(document.getElementById('w-cov-quadrants'), d.fhs_6scenarios_real);
    initOverlap5x5(document.getElementById('w-overlap-5x5'));
    initMedianJensenClamp(document.getElementById('w-median-jensen-clamp'));
  };
})(typeof window !== 'undefined' ? window : this);
