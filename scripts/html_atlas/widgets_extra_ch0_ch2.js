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
      state.t = Math.min(state.t + dt * (global.CINEMA_PACE || 0.48), duration);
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
      height: 410,
      duration: 9.0,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var pct = t / dur;
        var beat = pct < 0.32 ? 1 : (pct < 0.68 ? 2 : 3);

        if (beat === 1) {
          setSubSafe(stage, '两难困境：不能卖红利底仓（要吃高股息），但裸持 $1.00$ 亿在 $2018$ 年暴跌 $-23.63\\%$（$1.08$ 亿 $\\to 0.83$ 亿）');
        } else if (beat === 2) {
          setSubSafe(stage, '开启期货 + 期权动态护航：$2020$ 年急跌回撤从 $-17.05\\%$ 压低至 $-9.28\\%$，保住底仓不卖！');
        } else {
          setSubSafe(stage, '八年动态护航终值 $1.94$ 亿（夏普 $0.614$），比裸持 $1.53$ 亿（夏普 $0.412$）净增 $+4,100$ 万');
        }

        var padL = 52, padR = 74, padT = 46, padB = 34;
        var plotW = w - padL - padR;
        var plotH = h - padT - padB;
        function xOf(idx) { return padL + (idx / (N - 1)) * plotW; }
        function yOf(v) { return padT + (1 - (v - minNav) / (maxNav - minNav)) * plotH; }

        // Grid & axes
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

        // Legend at top-right of plot
        ctx.fillStyle = C.spot;
        ctx.fillRect(padL + 150, 15, 14, 2.5);
        drawMathSafe(ctx, '裸持底仓 (510880)', padL + 168, 20, { size: 11, weight: '600', color: C.spot });
        ctx.fillStyle = C.port;
        ctx.fillRect(padL + 294, 15, 14, 2.5);
        drawMathSafe(ctx, '期货+期权护航', padL + 312, 20, { size: 11, weight: '600', color: C.port });

        // Pass 1 (Spot): finishes by t = 3.0s (so 18% = 1.62s is right at 2018 trough!)
        var pSpot;
        if (t < 0.25) pSpot = 0;
        else if (t < 1.85) pSpot = lerp(0, idx2018 / (N - 1), seg(t, 0.25, 1.55, easeOutCubic));
        else pSpot = lerp(idx2018 / (N - 1), 1, seg(t, 1.85, 3.05, function (p) { return p; }));

        var spotMaxIdx = Math.floor(pSpot * (N - 1));
        var spotDim = beat >= 2 ? lerp(1, 0.28, seg(t, 2.95, 3.45)) : 1;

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
            ctx.textAlign = 'center';
            ctx.fillText('2018 -23.63%', xOf(idx2018), yOf(navSpot[idx2018]) + 18);
          }
          if (spotMaxIdx >= idx2020) {
            ctx.fillStyle = C.down;
            ctx.font = '600 10.5px ' + FONT_MONO;
            ctx.textAlign = 'left';
            ctx.fillText('2020 -17.05%', xOf(idx2020) + 8, yOf(navSpot[idx2020]) + 18);
          }
          ctx.restore();
        }

        // Pass 2 (Model): Beat 2 (3.1s .. 6.8s) -> 55% (4.95s) is past 2020!
        var pModel = seg(t, 3.10, 6.80, function (p) { return p; });
        var modelMaxIdx = Math.floor(pModel * (N - 1));
        if (modelMaxIdx >= 1) {
          // Glowing cyan/purple hedging shield gap at 2018 & 2020 crashes
          if (modelMaxIdx >= idx2018) {
            var x18 = xOf(idx2018);
            var yTop18 = yOf(navModel[idx2018]), yBot18 = yOf(navSpot[idx2018]);
            var grad18 = ctx.createLinearGradient(0, yTop18, 0, yBot18);
            grad18.addColorStop(0, 'rgba(56,189,248,0.34)');
            grad18.addColorStop(1, 'rgba(192,132,252,0.34)');
            ctx.fillStyle = grad18;
            ctx.fillRect(x18 - 10, yTop18, 20, Math.max(4, yBot18 - yTop18));
            ctx.strokeStyle = C.put;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x18 - 6, yTop18); ctx.lineTo(x18 - 12, yTop18);
            ctx.lineTo(x18 - 12, yBot18); ctx.lineTo(x18 - 6, yBot18);
            ctx.stroke();
          }
          if (modelMaxIdx >= idx2020) {
            var x20 = xOf(idx2020);
            var yTop20 = yOf(navModel[idx2020]), yBot20 = yOf(navSpot[idx2020]);
            var grad20 = ctx.createLinearGradient(0, yTop20, 0, yBot20);
            grad20.addColorStop(0, 'rgba(56,189,248,0.36)');
            grad20.addColorStop(1, 'rgba(192,132,252,0.36)');
            ctx.fillStyle = grad20;
            ctx.fillRect(x20 - 10, yTop20, 20, Math.max(4, yBot20 - yTop20));
            ctx.strokeStyle = C.fut;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x20 + 6, yTop20); ctx.lineTo(x20 + 12, yTop20);
            ctx.lineTo(x20 + 12, yBot20); ctx.lineTo(x20 + 6, yBot20);
            ctx.stroke();
            drawMathSafe(ctx, '衍生品护盾赔付（保底仓吃股息）', x20 + 16, (yTop20 + yBot20) * 0.5 + 4, {
              size: 10.5, weight: '600', color: C.put, align: 'left'
            });
          }

          ctx.save();
          ctx.strokeStyle = C.port;
          ctx.lineWidth = 2.5;
          ctx.shadowColor = 'rgba(247, 183, 49, 0.50)';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          for (var m = 0; m <= modelMaxIdx; m++) {
            if (m === 0) ctx.moveTo(xOf(m), yOf(navModel[m]));
            else ctx.lineTo(xOf(m), yOf(navModel[m]));
          }
          ctx.stroke();
          ctx.restore();

          if (modelMaxIdx >= idx2020) {
            drawMathSafe(ctx, '护航压缩回撤至 -9.28%', xOf(idx2020) - 8, yOf(navModel[idx2020]) - 24, {
              size: 11, weight: '600', color: C.fut, align: 'center'
            });
          }
        }

        // Live equity counter matched EXACTLY to the active curve head!
        var activeIdx = beat === 1 ? spotMaxIdx : modelMaxIdx;
        var counterVal = beat === 1
          ? (spotMaxIdx > 0 ? navSpot[spotMaxIdx] : 1.00)
          : (modelMaxIdx > 0 ? navModel[modelMaxIdx] : 1.00);
        var curYear = dates[clamp(activeIdx, 0, N - 1)].slice(0, 4);

        ctx.fillStyle = beat === 1 ? C.spot : C.port;
        ctx.font = '700 17px ' + FONT_MONO;
        ctx.textAlign = 'left';
        ctx.fillText(counterVal.toFixed(2) + ' 亿 (' + curYear + ')', padL, 22);

        if (beat === 3 && pModel >= 0.98) {
          ctx.font = '700 11.5px ' + FONT_MONO;
          ctx.textAlign = 'right';
          ctx.fillStyle = C.port;
          ctx.fillText('1.94亿 (SR 0.614)', w - 16, yOf(navModel[N - 1]) - 6);
          ctx.fillStyle = C.spot;
          ctx.fillText('1.53亿 (SR 0.412)', w - 16, yOf(navSpot[N - 1]) + 14);

          drawMathSafe(ctx, '净增 +4,100万 · 夏普 0.412 → 0.614', w - padR, h - 42, {
            size: 11.5, weight: '600', color: C.down, align: 'right'
          });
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
      height: 410,
      duration: 9.0,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var pct = t / dur;
        var beat = pct < 0.32 ? 1 : (pct < 0.68 ? 2 : 3);

        if (beat === 1) {
          setSubSafe(stage, '期货先卖后买赚差价，且仅需 $12\\%$ 保证金（$1,200$ 万撬动 $1.00$ 亿名义空头，$8.3\\times$ 杠杆）');
        } else if (beat === 2) {
          setSubSafe(stage, '市场没有红利 $510880$ 期货！只能借道上证50（$510050$）期货交叉对冲，两只篮子行业严重错位');
        } else {
          setSubSafe(stage, '风格分化时基差反向漂移：红利 $510880$ 下跌同时上证50 $510050$ 上涨，现货空头双向失血！');
        }

        var padL = 36, padR = 36;
        var cardX = padL - 12;
        var cardW = w - padL - padR + 24;
        var gap = 14;
        var leftW = Math.floor((cardW - gap) * 0.44);
        var rightX = cardX + leftW + gap;
        var rightW = cardW - leftW - gap;

        // Top Beat Rail
        var rail = ['① 做空与12%杠杆', '② 只能用510050交叉对冲', '③ 基差反向漂移双亏'];
        var pillW = (cardW - 20) / 3;
        for (var bi = 0; bi < 3; bi++) {
          var px = cardX + bi * (pillW + 10);
          var isAct = beat === bi + 1;
          var isDone = beat > bi + 1;
          roundRect(ctx, px, 10, pillW, 22, 6);
          ctx.fillStyle = isAct ? 'rgba(56,189,248,0.14)' : (isDone ? 'rgba(38,166,154,0.08)' : 'rgba(255,255,255,0.025)');
          ctx.fill();
          ctx.strokeStyle = isAct ? C.fut : (isDone ? 'rgba(38,166,154,0.45)' : 'rgba(148,163,184,0.15)');
          ctx.lineWidth = isAct ? 1.4 : 1;
          ctx.stroke();
          drawMathSafe(ctx, rail[bi], px + pillW / 2, 21, {
            size: 11, weight: isAct ? '600' : '400', color: isAct ? C.fut : (isDone ? C.down : C.muted),
            align: 'center', baseline: 'middle'
          });
        }

        // Left Panel (Beat 1): Short trade + 12% Margin Tank
        ctx.save();
        roundRect(ctx, cardX, 42, leftW, 354, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.02)';
        ctx.fill();
        ctx.strokeStyle = beat === 1 ? 'rgba(56,189,248,0.45)' : 'rgba(148,163,184,0.14)';
        ctx.stroke();

        drawMathSafe(ctx, '① 期货先卖后买 + 12% 保证金杠杆', cardX + 12, 60, { size: 12, weight: '600', color: C.text });

        var pShort = seg(t, 0.2, 1.35, easeOutCubic);
        var xSell = cardX + 28, xBuy = cardX + leftW - 76;
        var ySell = 86, yBuy = 132;
        var curX = lerp(xSell, xBuy, pShort), curY = lerp(ySell, yBuy, pShort);
        ctx.strokeStyle = C.grid;
        ctx.beginPath(); ctx.moveTo(cardX + 20, 109); ctx.lineTo(cardX + leftW - 20, 109); ctx.stroke();
        ctx.strokeStyle = C.fut; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(xSell, ySell); ctx.lineTo(curX, curY); ctx.stroke();
        ctx.fillStyle = C.fut;
        ctx.beginPath(); ctx.arc(curX, curY, 4.5, 0, Math.PI * 2); ctx.fill();
        drawMathSafe(ctx, '卖出 3.00', xSell, ySell - 8, { size: 10.5, color: C.text });
        if (pShort > 0.7) {
          drawMathSafe(ctx, '买回 2.70 (+0.30)', xBuy - 22, yBuy + 14, { size: 10.5, weight: '600', color: C.up });
        }

        // Margin Tank
        var pTank = seg(t, 0.5, 1.55, easeOutCubic);
        var tx = cardX + 22, ty = 178, tw = 74, th = 190;
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.4;
        roundRect(ctx, tx, ty, tw, th, 6);
        ctx.stroke();
        var fillH = th * 0.12 * Math.max(0.25, pTank);
        ctx.fillStyle = C.fut;
        ctx.fillRect(tx + 2, ty + th - fillH - 1, tw - 4, fillH);

        drawMathSafe(ctx, '名义空头 1.00 亿', tx + tw + 14, ty + 24, { size: 12, weight: '600', color: C.spot });
        drawMathSafe(ctx, '8.3× 杠杆效应', tx + tw + 14, ty + 96, { size: 12, weight: '600', color: C.text });
        drawMathSafe(ctx, '仅需 12% 保证金', tx + tw + 14, ty + th - 26, { size: 11.5, weight: '600', color: C.fut });
        drawMathSafe(ctx, '= 1,200 万元', tx + tw + 14, ty + th - 8, { size: 11.5, weight: '600', color: C.fut });
        ctx.restore();

        // Top-Right Panel (Beat 2): No 510880 futures! Cross-hedge contrast
        ctx.save();
        ctx.globalAlpha = beat === 1 ? 0.30 : 1.0;
        roundRect(ctx, rightX, 42, rightW, 158, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.02)';
        ctx.fill();
        ctx.strokeStyle = beat === 2 ? 'rgba(247,183,49,0.50)' : 'rgba(148,163,184,0.14)';
        ctx.stroke();

        drawMathSafe(ctx, '② 无红利期货！只能用上证50 (510050) 交叉对冲', rightX + 12, 60, { size: 11.5, weight: '600', color: C.text });
        drawMathSafe(ctx, '❌ 市场无 510880 期货合约 → 行业成分严重错位', rightX + 12, 80, { size: 11, weight: '600', color: C.up });

        var pBar = beat >= 2 ? seg(t, 2.95, 4.30, easeOutCubic) : 0;
        var bwMax = rightW - 140;
        drawMathSafe(ctx, '510880 红利', rightX + 12, 108, { size: 11, weight: '600', color: C.spot });
        ctx.fillStyle = C.spot;
        ctx.fillRect(rightX + 98, 97, bwMax * 0.88 * pBar, 13);
        drawMathSafe(ctx, '88% 传统高股息 · 科技 0%', rightX + 104, 124, { size: 10, color: C.muted });

        drawMathSafe(ctx, '510050 上证50', rightX + 12, 154, { size: 11, weight: '600', color: C.ref50 });
        ctx.fillStyle = C.ref50;
        ctx.fillRect(rightX + 98, 143, bwMax * 0.41 * pBar, 13);
        ctx.fillStyle = C.up;
        ctx.fillRect(rightX + 98 + bwMax * 0.41 * pBar, 143, bwMax * 0.41 * pBar, 13);
        drawMathSafe(ctx, '科技 21% + 消费 20%（风格完全不同）', rightX + 104, 172, { size: 10, color: C.up });
        ctx.restore();

        // Bottom-Right Panel (Beat 3): Animated Diverging NAV Curves!
        ctx.save();
        ctx.globalAlpha = beat < 3 ? 0.30 : 1.0;
        roundRect(ctx, rightX, 212, rightW, 184, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.02)';
        ctx.fill();
        ctx.strokeStyle = beat === 3 ? 'rgba(239,83,80,0.55)' : 'rgba(148,163,184,0.14)';
        ctx.stroke();

        drawMathSafe(ctx, '③ 风格分化：基差反向漂移导致双向失血', rightX + 12, 232, { size: 11.5, weight: '600', color: C.text });

        var cxL = rightX + 24, cxR = rightX + rightW - 24;
        var cyMid = 306;
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(cxL, cyMid); ctx.lineTo(cxR, cyMid); ctx.stroke();
        ctx.setLineDash([]);

        var pDiv = beat === 3 ? seg(t, 6.15, 7.65, easeOutCubic) : 0;
        if (pDiv > 0.02) {
          var endX = lerp(cxL, rightX + rightW - 154, pDiv);
          var y50 = cyMid - 42 * pDiv;
          var yDiv = cyMid + 42 * pDiv;

          // Shaded divergence wedge
          ctx.fillStyle = 'rgba(239,83,80,0.16)';
          ctx.beginPath();
          ctx.moveTo(cxL, cyMid); ctx.lineTo(endX, y50); ctx.lineTo(endX, yDiv); ctx.closePath();
          ctx.fill();

          // 510050 rising (short leg loses!)
          ctx.strokeStyle = C.ref50; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(cxL, cyMid);
          ctx.quadraticCurveTo((cxL + endX) / 2, cyMid - 10 * pDiv, endX, y50); ctx.stroke();
          drawMathSafe(ctx, '510050 涨 +10% (空头亏)', rightX + rightW - 14, y50 + 4, {
            size: 10.5, weight: '600', color: C.ref50, align: 'right'
          });

          // 510880 falling (spot loses!)
          ctx.strokeStyle = C.spot; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(cxL, cyMid);
          ctx.quadraticCurveTo((cxL + endX) / 2, cyMid + 10 * pDiv, endX, yDiv); ctx.stroke();
          drawMathSafe(ctx, '510880 跌 -8% (现货亏)', rightX + rightW - 14, yDiv + 4, {
            size: 10.5, weight: '600', color: C.spot, align: 'right'
          });

          drawMathSafe(ctx, '⚠️ 现货跌 + 空头亏 = 基差漂移双亏！', rightX + rightW / 2, 380, {
            size: 11.5, weight: '600', color: C.up, align: 'center'
          });
        }
        ctx.restore();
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
      height: 400,
      duration: 9.0,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var pct = t / dur;
        var beat = pct < 0.32 ? 1 : (pct < 0.68 ? 2 : 3);

        if (beat === 1) {
          setSubSafe(stage, '暴跌日红利底仓单独承受 $-4.50\\%$ 回撤（$-450$ 万），急需对冲工具救援');
        } else if (beat === 2) {
          setSubSafe(stage, '期货空头 $+2.00\\%$（$+200$ 万）与看跌期权 $+0.70\\%$（$+70$ 万）接力止损，净损益收窄至 $-1.80\\%$');
        } else {
          setSubSafe(stage, '总损益 $W = h + \\Sigma x = -1.80\\%$（$-180$ 万），比裸持少亏 $60\\%$（$+270$ 万被救回！）');
        }

        var padL = 56, padR = 32, padT = 42, padB = 34;
        var plotW = w - padL - padR;
        var plotH = h - padT - padB;
        function yPct(p) { return padT + 22 + (-p / 5.4) * (plotH - 34); }

        // Top formula & plain Chinese definition
        drawMathSafe(ctx, 'W = h + \\Sigma x', padL, 24, { size: 13.5, color: C.spot, mathMode: true });
        drawMathSafe(ctx, '（总损益 = 现货 + 对冲）', padL + 86, 24, { size: 11.5, color: C.text });

        // Y-axis ticks & crisp zero baseline
        var zeroY = yPct(0);
        ctx.font = '500 10.5px ' + FONT_MONO;
        ctx.textAlign = 'right';
        [0, -1, -2, -3, -4, -5].forEach(function (yv) {
          var yy = yPct(yv);
          ctx.strokeStyle = yv === 0 ? 'rgba(255,255,255,0.45)' : C.grid;
          ctx.lineWidth = yv === 0 ? 1.5 : 1;
          ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(w - padR, yy); ctx.stroke();
          ctx.fillStyle = yv === 0 ? C.text : C.muted;
          ctx.fillText(yv + '%', padL - 8, yy + 3.5);
        });

        var bw = Math.min(76, plotW * 0.14);
        var xs = [padL + plotW * 0.10, padL + plotW * 0.34, padL + plotW * 0.58, padL + plotW * 0.80];

        // Beat 1 (0..32%, 18%=1.62s): Bar 1 Spot -4.50%
        var p1 = seg(t, 0.20, 1.30, easeOutCubic);
        if (p1 > 0.01) {
          var v1 = d.h_spot_pct * p1;
          ctx.fillStyle = C.down;
          roundRect(ctx, xs[0], zeroY, bw, yPct(v1) - zeroY, 4);
          ctx.fill();
          ctx.fillStyle = C.text;
          ctx.font = '700 11.5px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.fillText(v1.toFixed(2) + '%', xs[0] + bw * 0.5, yPct(v1) + 16);
          drawMathSafe(ctx, '底仓 -450 万', xs[0] + bw * 0.5, zeroY - 10, {
            size: 11.5, weight: '600', color: C.spot, align: 'center'
          });
        }

        // Beat 2 (32..68%, 55%=4.95s): Bar 2 Futures (+2.00%) & Bar 3 Put (+0.70%)
        var p2 = beat >= 2 ? seg(t, 2.95, 3.85, easeOutCubic) : 0;
        if (p2 > 0.01) {
          var bot2 = yPct(d.h_spot_pct);
          var top2 = yPct(d.h_spot_pct + d.fut_contrib_pct * p2);
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.beginPath(); ctx.moveTo(xs[0] + bw, bot2); ctx.lineTo(xs[1], bot2); ctx.stroke();
          ctx.restore();

          ctx.fillStyle = C.fut;
          roundRect(ctx, xs[1], top2, bw, bot2 - top2, 4);
          ctx.fill();
          drawMathSafe(ctx, '期货 +' + (d.fut_contrib_pct * p2).toFixed(2) + '%', xs[1] + bw * 0.5, top2 - 10, {
            size: 11.5, weight: '600', color: C.fut, align: 'center'
          });
        }

        var p3 = beat >= 2 ? seg(t, 3.90, 4.75, easeOutCubic) : 0;
        if (p3 > 0.01) {
          var bot3 = yPct(d.h_spot_pct + d.fut_contrib_pct);
          var top3 = yPct(d.h_spot_pct + d.fut_contrib_pct + d.put_contrib_pct * p3);
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.beginPath(); ctx.moveTo(xs[1] + bw, bot3); ctx.lineTo(xs[2], bot3); ctx.stroke();
          ctx.restore();

          ctx.fillStyle = C.put;
          roundRect(ctx, xs[2], top3, bw, bot3 - top3, 4);
          ctx.fill();
          drawMathSafe(ctx, '期权 +' + (d.put_contrib_pct * p3).toFixed(2) + '%', xs[2] + bw * 0.5, top3 - 10, {
            size: 11.5, weight: '600', color: C.put, align: 'center'
          });
        }

        // Beat 3 (68..100%, 90%=8.10s): Bar 4 Net Portfolio -1.80% & Rescue Bracket
        var p4 = beat === 3 ? seg(t, 6.15, 7.20, easeOutCubic) : 0;
        if (p4 > 0.01) {
          var v4 = d.portfolio_net_pct * p4;
          ctx.save();
          ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.6;
          roundRect(ctx, xs[3], zeroY, bw, yPct(v4) - zeroY, 4);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = 'rgba(247,183,49,0.55)';
          ctx.strokeRect(xs[3], yPct(d.portfolio_net_pct), bw, yPct(d.h_spot_pct) - yPct(d.portfolio_net_pct));
          ctx.restore();

          drawMathSafe(ctx, '净损益 -1.80% (-180万)', xs[3] + bw * 0.5, zeroY - 10, {
            size: 11.5, weight: '600', color: C.port, align: 'center'
          });
          drawMathSafe(ctx, '少亏 60%', xs[3] + bw * 0.5, (yPct(d.portfolio_net_pct) + yPct(d.h_spot_pct)) * 0.5 - 6, {
            size: 11.5, weight: '700', color: C.spot, align: 'center'
          });
          drawMathSafe(ctx, '(+270万被救回)', xs[3] + bw * 0.5, (yPct(d.portfolio_net_pct) + yPct(d.h_spot_pct)) * 0.5 + 12, {
            size: 10, color: C.text, align: 'center'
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

    // Beat 2 uncorrelated pts & Beat 3 negative correlation pts
    var ptsZero = [
      { x: 2.4, y: 2.2 }, { x: -2.2, y: 2.0 }, { x: 2.2, y: -2.2 },
      { x: -2.4, y: -2.0 }, { x: 1.0, y: 1.1 }, { x: -1.0, y: -1.1 }
    ];
    var ptsNeg = [
      { x: -3.8, y: 4.0 }, { x: -2.1, y: 2.4 }, { x: 2.5, y: -2.6 },
      { x: 3.9, y: -4.1 }, { x: -1.1, y: 1.3 }, { x: 1.4, y: -1.5 }
    ];

    createCinemaScene(el, {
      sceneNum: 15,
      title: '协方差四象限',
      height: 400,
      duration: 9.0,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var pct = t / dur;
        var beat = pct < 0.32 ? 1 : (pct < 0.68 ? 2 : 3);

        if (beat === 1) {
          setSubSafe(stage, '真实 $6$ 情景落入四象限：面积 $= x_i \\cdot y_i$，危机暴跌点在第三象限拉出最大红色正矩形（$\\rho = +0.76,\\ \\text{Cov} > 0$）');
        } else if (beat === 2) {
          setSubSafe(stage, '当相关性降为 $\\rho = 0$ 时，四个象限红绿矩形面积相互抵消，$\\text{Cov}(X,Y) \\approx 0$');
        } else {
          setSubSafe(stage, '同跌变反向！负相关 $\\rho = -0.85,\\ \\text{Cov}(X,Y) < 0$ 时第二、四象限青绿矩形主导（对冲最理想）');
        }

        var padL = 60, padR = 36, padT = 40, padB = 38;
        var plotW = w - padL - padR;
        var plotH = h - padT - padB;
        var cx = padL + plotW * 0.54, cy = padT + plotH * 0.46;
        var scaleX = plotW * 0.085, scaleY = plotH * 0.064;

        function px(vx, curMx) { return cx + (vx - curMx) * scaleX; }
        function py(vy, curMy) { return cy - (vy - curMy) * scaleY; }

        // Quadrant fills
        ctx.fillStyle = 'rgba(239, 83, 80, 0.07)';
        ctx.fillRect(cx, padT, w - padR - cx, cy - padT);
        ctx.fillRect(padL, cy, cx - padL, h - padB - cy);
        ctx.fillStyle = 'rgba(38, 166, 154, 0.07)';
        ctx.fillRect(padL, padT, cx - padL, cy - padT);
        ctx.fillRect(cx, cy, w - padR - cx, h - padB - cy);

        // Axes + numeric ticks
        ctx.strokeStyle = 'rgba(255,255,255,0.30)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(padL, cy); ctx.lineTo(w - padR, cy);
        ctx.moveTo(cx, padT); ctx.lineTo(cx, h - padB);
        ctx.stroke();

        ctx.fillStyle = C.muted;
        ctx.font = '500 10px ' + FONT_MONO;
        ctx.textAlign = 'center';
        [-4, -2, 2, 4].forEach(function (txv) {
          var xx = cx + txv * scaleX;
          if (xx > padL + 14 && xx < w - padR - 14) {
            ctx.beginPath(); ctx.moveTo(xx, cy - 3); ctx.lineTo(xx, cy + 3); ctx.stroke();
            ctx.fillText((txv > 0 ? '+' : '') + txv + '%', xx, cy + 14);
          }
        });
        ctx.textAlign = 'right';
        [-4, -2, 2, 4].forEach(function (tyv) {
          var yy = cy - tyv * scaleY;
          if (yy > padT + 14 && yy < h - padB - 14) {
            ctx.beginPath(); ctx.moveTo(cx - 3, yy); ctx.lineTo(cx + 3, yy); ctx.stroke();
            ctx.fillText((tyv > 0 ? '+' : '') + tyv + '%', cx - 6, yy + 3);
          }
        });

        drawMathSafe(ctx, '510050 5日收益 (%)', cx + 8, padT + 14, { size: 10.5, color: C.muted });
        drawMathSafe(ctx, '510880 5日收益 (%)', w - padR, cy - 10, { size: 10.5, color: C.muted, align: 'right' });
        drawMathSafe(ctx, 'Ⅰ/Ⅲ 同向正贡献 (红)', w - padR, h - 12, { size: 10.5, color: C.up, align: 'right' });
        drawMathSafe(ctx, 'Ⅱ/Ⅳ 反向负贡献 (青)', padL, h - 12, { size: 10.5, color: C.down, align: 'left' });

        // Morph cleanly across Beat 1 (+0.76) -> Beat 2 (0.00) -> Beat 3 (-0.85)
        var pB2 = seg(t, 2.95, 4.10, easeInOutCubic);
        var pB3 = seg(t, 6.15, 7.35, easeInOutCubic);
        var curMx = lerp(mx, 0, Math.max(pB2, pB3));
        var curMy = lerp(my, 0, Math.max(pB2, pB3));

        for (var i = 0; i < pts.length; i++) {
          var vx = lerp(lerp(pts[i].x, ptsZero[i].x, pB2), ptsNeg[i].x, pB3);
          var vy = lerp(lerp(pts[i].y, ptsZero[i].y, pB2), ptsNeg[i].y, pB3);
          var x1 = clamp(px(vx, curMx), padL + 6, w - padR - 6);
          var y1 = clamp(py(vy, curMy), padT + 6, h - padB - 6);
          var prod = (vx - curMx) * (vy - curMy);

          ctx.fillStyle = prod >= 0 ? 'rgba(239, 83, 80, 0.26)' : 'rgba(38, 166, 154, 0.28)';
          ctx.fillRect(Math.min(cx, x1), Math.min(cy, y1), Math.abs(x1 - cx), Math.abs(y1 - cy));

          ctx.fillStyle = (beat === 1 && i === 5) ? C.spot : C.text;
          ctx.beginPath(); ctx.arc(x1, y1, (beat === 1 && i === 5) ? 5.5 : 4, 0, Math.PI * 2); ctx.fill();

          // Label area = x_i * y_i on the dominant rectangle
          if (i === 5 && beat === 1) {
            drawMathSafe(ctx, '面积 = x_i \\cdot y_i > 0', (cx + x1) / 2, (cy + y1) / 2, {
              size: 11, color: C.spot, align: 'center'
            });
          } else if (i === 0 && beat === 3) {
            drawMathSafe(ctx, '面积 = x_i \\cdot y_i < 0', (cx + x1) / 2, (cy + y1) / 2, {
              size: 11, color: C.down, align: 'center'
            });
          }
        }

        // Top-right correlation badge
        var rhoVal = beat === 1 ? '+0.76' : (beat === 2 ? '0.00' : '-0.85');
        var covExpr = beat === 1 ? '> 0' : (beat === 2 ? '\\approx 0' : '< 0');
        var col = beat === 1 ? C.up : (beat === 2 ? C.muted : C.down);
        drawMathSafe(ctx, '\\rho = ' + rhoVal + ',\\ \\text{Cov}(X,Y) ' + covExpr, w - padR, 24, {
          size: 13.5, color: col, align: 'right', mathMode: true
        });
        if (beat === 2) {
          drawMathSafe(ctx, '红绿面积相互抵消！', padL, 24, { size: 12, weight: '600', color: C.spot });
        } else if (beat === 3) {
          drawMathSafe(ctx, '同跌变反向！对冲最理想', padL, 24, { size: 12, weight: '600', color: C.down });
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
      height: 410,
      duration: 9.0,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var pct = t / dur;
        var beat = pct < 0.32 ? 1 : (pct < 0.68 ? 2 : 3);

        if (beat === 1) {
          setSubSafe(stage, '相邻两日的 $5$ 日滚动窗口错开 $1$ 格，天然共享 $r_{t-1}..r_{t-4}$ 共 $4$ 天相同数据');
        } else if (beat === 2) {
          setSubSafe(stage, '展开为 $5\\times 5$ 协方差矩阵：错位对角线 $4$ 个共享日贡献 $\\sigma_0^2$，一阶伪自相关 $\\rho_1 = 4/5 = 0.80$');
        } else {
          setSubSafe(stage, '训练与测试切分必须插入 Purge 剔除带与 Embargo 隔离带，彻底切断重叠窗口泄漏');
        }

        var padL = 48, padR = 32, padT = 20;
        var plotW = w - padL - padR;

        // Beat 1: Overlapping 5-day windows
        var pWin = seg(t, 0.15, 1.35, easeOutCubic);
        var cell = 34, ox = padL + 28, oy = padT + 8;
        var rowLabelsT = ['r_t', 'r_{t-1}', 'r_{t-2}', 'r_{t-3}', 'r_{t-4}'];
        var colLabelsT1 = ['r_{t-1}', 'r_{t-2}', 'r_{t-3}', 'r_{t-4}', 'r_{t-5}'];

        drawMathSafe(ctx, '窗口 $t$：', ox - 44, oy + 14, { size: 11, color: C.spot });
        if (pWin > 0.35) {
          drawMathSafe(ctx, '窗口 $t-1$：', ox - 56, oy + 44, { size: 11, color: C.fut });
          drawMathSafe(ctx, '共享 4 天相同收益！', ox + 6 * cell + 14, oy + 28, {
            size: 11.5, weight: '600', color: C.spot
          });
        }

        for (var i = 0; i < 5; i++) {
          var isSharedTop = i >= 1;
          ctx.fillStyle = isSharedTop && pWin > 0.35 ? 'rgba(247,183,49,0.16)' : 'rgba(255,255,255,0.03)';
          ctx.fillRect(ox + i * cell, oy, cell - 3, 22);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(ox + i * cell, oy, cell - 3, 22);
          drawMathSafe(ctx, rowLabelsT[i], ox + i * cell + (cell - 3) / 2, oy + 15, {
            size: 10.5, color: C.spot, align: 'center', mathMode: true
          });

          if (pWin > 0.35) {
            var isSharedBot = i < 4;
            ctx.fillStyle = isSharedBot ? 'rgba(247,183,49,0.16)' : 'rgba(56,189,248,0.06)';
            ctx.fillRect(ox + (i + 1) * cell, oy + 30, cell - 3, 22);
            ctx.strokeStyle = C.fut;
            ctx.strokeRect(ox + (i + 1) * cell, oy + 30, cell - 3, 22);
            drawMathSafe(ctx, colLabelsT1[i], ox + (i + 1) * cell + (cell - 3) / 2, oy + 45, {
              size: 10.5, color: C.fut, align: 'center', mathMode: true
            });
          }
        }

        // Beat 2: 5x5 Covariance Matrix with off-diagonal (r === c + 1)
        var pGrid = beat >= 2 ? seg(t, 2.95, 4.35, easeOutCubic) : 0;
        var gx = padL + 44, gy = padT + 104, gSize = 40;
        if (pGrid > 0.01) {
          for (var i2 = 0; i2 < 5; i2++) {
            drawMathSafe(ctx, rowLabelsT[i2], gx - 8, gy + i2 * gSize + 24, {
              size: 10.5, color: C.spot, align: 'right', mathMode: true
            });
            drawMathSafe(ctx, colLabelsT1[i2], gx + i2 * gSize + (gSize - 3) / 2, gy - 8, {
              size: 10.5, color: C.fut, align: 'center', mathMode: true
            });
          }

          for (var r = 0; r < 5; r++) {
            for (var c = 0; c < 5; c++) {
              // Off-diagonal r === c + 1 matches identical day r_{t-1}..r_{t-4}!
              var isSameDay = (r === c + 1);
              ctx.fillStyle = isSameDay ? 'rgba(247, 183, 49, ' + (0.42 * pGrid).toFixed(2) + ')' : 'rgba(148,163,184,0.08)';
              ctx.fillRect(gx + c * gSize, gy + r * gSize, gSize - 3, gSize - 3);
              if (isSameDay) {
                drawMathSafe(ctx, '\\sigma_0^2', gx + c * gSize + (gSize - 3) * 0.5, gy + r * gSize + 24, {
                  size: 11.5, color: C.spot, align: 'center', mathMode: true
                });
              } else {
                ctx.fillStyle = C.muted;
                ctx.font = '600 11px ' + FONT_MONO;
                ctx.textAlign = 'center';
                ctx.fillText('0', gx + c * gSize + (gSize - 3) * 0.5, gy + r * gSize + 24);
              }
            }
          }

          var rx = padL + plotW * 0.52;
          drawMathSafe(ctx, '\\rho_1 = \\frac{4\\sigma_0^2}{5\\sigma_0^2} = 0.80', rx, padT + 148, {
            size: 16, color: C.spot, align: 'left', mathMode: true
          });
          drawMathSafe(ctx, '4 个错位共享日 → 伪自相关高达 0.80', rx, padT + 178, {
            size: 11.5, color: C.text, align: 'left'
          });
        }

        // Beat 3: Purge + Embargo Timeline
        var pPurge = beat === 3 ? seg(t, 6.15, 7.60, easeOutCubic) : 0;
        if (pPurge > 0.01) {
          var tx = padL + plotW * 0.50, ty = padT + 228, tw = plotW * 0.48;
          ctx.fillStyle = 'rgba(247,183,49,0.25)';
          ctx.fillRect(tx, ty, tw * 0.40, 28);
          ctx.fillStyle = 'rgba(56,189,248,0.25)';
          ctx.fillRect(tx + tw * 0.60, ty, tw * 0.40, 28);

          drawMathSafe(ctx, '训练集', tx + tw * 0.20, ty + 18, { size: 11, weight: '600', color: C.spot, align: 'center' });
          drawMathSafe(ctx, '测试集', tx + tw * 0.80, ty + 18, { size: 11, weight: '600', color: C.fut, align: 'center' });

          ctx.fillStyle = 'rgba(239,83,80,0.45)';
          ctx.fillRect(tx + tw * 0.40, ty, tw * 0.10 * pPurge, 28);
          ctx.fillStyle = 'rgba(148,163,184,0.45)';
          ctx.fillRect(tx + tw * 0.50, ty, tw * 0.10 * pPurge, 28);

          drawMathSafe(ctx, 'Purge 剔除带 + Embargo 隔离带（防偷看）', tx + tw * 0.50, ty + 48, {
            size: 11, weight: '600', color: C.up, align: 'center'
          });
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
      height: 410,
      duration: 9.0,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var pct = t / dur;
        var beat = pct < 0.32 ? 1 : (pct < 0.68 ? 2 : 3);

        if (beat === 1) {
          setSubSafe(stage, '加入极端异常值 $19.52\\%$ 后，均值被拖至 $5.17\\%$，中位数仍稳在 $2.25\\%$；对数正态下 $\\mathbb{E}[e^u] > e^{\\mathbb{E}[u]}$');
        } else if (beat === 2) {
          setSubSafe(stage, '安全护栏 $\\mathcal{T}_{[0.5\\%,\\,25.0\\%]}$：极端失控预测 $38.0\\%$ 被弹回 $25.0\\%$，$0.1\\%$ 被拉回 $0.5\\%$');
        } else {
          setSubSafe(stage, 'Chronos-2 LoRA 真实中位数输出 $\\hat{\\sigma} = \\mathcal{T}_{[0.5\\%,\\,25\\%]}(e^{q_{0.5}}) = 10.45\\%$，安全送入 FHS 管线');
        }

        var padL = 36, padR = 36;
        var cardX = padL - 12;
        var cardW = w - padL - padR + 24;

        // -----------------------------------------------------------------
        // 0. Top Beat Progress Rail
        // -----------------------------------------------------------------
        var railLabels = [
          '① 抗异常值与 Jensen 偏差',
          '② 安全护栏 [0.5%, 25.0%]',
          '③ 真实输出 10.45%'
        ];
        var pillGap = 10;
        var pillW = (cardW - pillGap * 2) / 3;
        for (var bi = 0; bi < 3; bi++) {
          var px = cardX + bi * (pillW + pillGap);
          var isAct = (beat === bi + 1);
          var isDone = (beat > bi + 1);
          ctx.save();
          roundRect(ctx, px, 10, pillW, 22, 6);
          ctx.fillStyle = isAct ? 'rgba(247,183,49,0.14)' : (isDone ? 'rgba(38,166,154,0.08)' : 'rgba(255,255,255,0.025)');
          ctx.fill();
          ctx.strokeStyle = isAct ? C.spot : (isDone ? 'rgba(38,166,154,0.45)' : 'rgba(148,163,184,0.15)');
          ctx.lineWidth = isAct ? 1.4 : 1;
          ctx.stroke();
          drawMathSafe(ctx, railLabels[bi], px + pillW / 2, 21, {
            size: 11,
            weight: isAct ? '600' : '400',
            color: isAct ? C.spot : (isDone ? C.down : C.muted),
            align: 'center',
            baseline: 'middle'
          });
          ctx.restore();
        }

        // -----------------------------------------------------------------
        // 1. Top Panel (Beat 1): 1% .. 10% Number Line (Median vs Mean)
        // -----------------------------------------------------------------
        var topY = 40, topH = 126;
        ctx.save();
        roundRect(ctx, cardX, topY, cardW, topH, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.02)';
        ctx.fill();
        ctx.strokeStyle = beat === 1 ? 'rgba(247,183,49,0.35)' : 'rgba(148,163,184,0.12)';
        ctx.lineWidth = beat === 1 ? 1.3 : 1;
        ctx.stroke();

        drawMathSafe(ctx, '为什么用中位数而非均值：5 个正常预测 vs 1 个极端异常值', cardX + 14, topY + 18, {
          size: 12, weight: '600', color: C.text
        });

        var axL = cardX + 28, axR = cardX + cardW - 28;
        var lineY = topY + 68;
        function xTop(v) { return axL + (clamp(v, 0, 20) / 20) * (axR - axL); }

        ctx.strokeStyle = 'rgba(255,255,255,0.30)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(axL, lineY); ctx.lineTo(axR, lineY); ctx.stroke();

        ctx.font = '500 10px ' + FONT_MONO;
        ctx.textAlign = 'center';
        [0, 5, 10, 15, 20].forEach(function (tv) {
          var tx = xTop(tv);
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.beginPath(); ctx.moveTo(tx, lineY - 4); ctx.lineTo(tx, lineY + 4); ctx.stroke();
          ctx.fillStyle = C.muted;
          ctx.fillText(tv + '%', tx, lineY + 16);
        });

        // 5 normal forecasts + 1 outlier (19.52%) => exact mean = 31.02 / 6 = 5.17%, median = 2.25%
        var normals = [1.90, 2.10, 2.20, 2.30, 3.00];
        for (var ni = 0; ni < normals.length; ni++) {
          ctx.fillStyle = C.fut;
          ctx.beginPath(); ctx.arc(xTop(normals[ni]), lineY, 4.0, 0, Math.PI * 2); ctx.fill();
        }

        // Outlier flying in to 19.52%
        var pOut = seg(t, 0.25, 1.15, easeOutCubic);
        var outX = xTop(lerp(20.0, 19.52, pOut));
        if (pOut > 0.02) {
          ctx.fillStyle = 'rgba(239,83,80,0.22)';
          ctx.beginPath(); ctx.arc(outX, lineY, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.up;
          ctx.beginPath(); ctx.arc(outX, lineY, 5.5, 0, Math.PI * 2); ctx.fill();
          drawMathSafe(ctx, '极端异常值 19.52%', outX, lineY - 15, {
            size: 11, weight: '600', color: C.up, align: 'right'
          });
        }

        var medV = lerp(2.20, 2.25, pOut);
        var meanV = lerp(2.30, 5.17, pOut);
        var xMedTop = xTop(medV);
        var xMeanTop = xTop(meanV);

        // Median marker on axis (gold triangle above)
        ctx.fillStyle = C.spot;
        ctx.beginPath();
        ctx.moveTo(xMedTop, lineY - 5);
        ctx.lineTo(xMedTop - 5, lineY - 13);
        ctx.lineTo(xMedTop + 5, lineY - 13);
        ctx.closePath();
        ctx.fill();
        drawMathSafe(ctx, '中位数 ' + medV.toFixed(2) + '%（稳如磐石）', xMedTop - 6, lineY - 22, {
          size: 11.5, weight: '600', color: C.spot, align: 'left'
        });

        // Mean marker ON the axis (coral dot + downward leader to label)
        ctx.fillStyle = C.up;
        ctx.beginPath(); ctx.arc(xMeanTop, lineY, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = C.up;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(xMeanTop, lineY + 5); ctx.lineTo(xMeanTop, lineY + 28); ctx.stroke();

        // Pull arrow from median to mean when outlier pulls it right
        if (pOut > 0.25) {
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = 'rgba(239,83,80,0.65)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(xMedTop + 6, lineY + 23);
          ctx.lineTo(xMeanTop - 6, lineY + 23);
          ctx.stroke();
          ctx.restore();
        }
        drawMathSafe(ctx, '均值 ' + meanV.toFixed(2) + '%（被异常值拖偏）', xMeanTop, lineY + 42, {
          size: 11.5, weight: '600', color: C.up, align: 'center'
        });
        ctx.restore();

        // -----------------------------------------------------------------
        // 2. Bottom-Left Panel (Beat 1): Smooth Unclipped Log-Normal Curve
        // -----------------------------------------------------------------
        var botY = 176, botH = 222;
        var gapW = 14;
        var leftW = Math.floor((cardW - gapW) * 0.47);
        var rightX = cardX + leftW + gapW;
        var rightW = cardW - leftW - gapW;

        ctx.save();
        roundRect(ctx, cardX, botY, leftW, botH, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.02)';
        ctx.fill();
        ctx.strokeStyle = beat === 1 ? 'rgba(192,132,252,0.40)' : 'rgba(148,163,184,0.12)';
        ctx.lineWidth = beat === 1 ? 1.3 : 1;
        ctx.stroke();

        drawMathSafe(ctx, '对数空间 $u = \\ln\\sigma$ 还原到 $e^u$（右偏长尾）', cardX + 12, botY + 18, {
          size: 11.5, weight: '600', color: C.text
        });

        var gx = cardX + 16, gy = botY + 34, gw = leftW - 32, gh = 112;
        var muLN = -0.25, sigLN = 0.78, xMaxDom = 3.0;
        var steps = 80;
        var maxPdf = 0;
        for (var si = 1; si <= steps; si++) {
          var xv = (si / steps) * xMaxDom;
          var pv = Math.exp(-Math.pow(Math.log(xv) - muLN, 2) / (2 * sigLN * sigLN)) / (xv * sigLN * Math.sqrt(2 * Math.PI));
          if (pv > maxPdf) maxPdf = pv;
        }

        // Baseline
        ctx.strokeStyle = 'rgba(255,255,255,0.20)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();

        var pCurve = seg(t, 0.30, 1.35, easeOutCubic);
        var maxS = Math.max(2, Math.floor(pCurve * steps));

        ctx.fillStyle = 'rgba(192, 132, 252, 0.16)';
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(gx, gy + gh);
        for (var s = 1; s <= maxS; s++) {
          var u = (s / steps) * xMaxDom;
          var pdf = Math.exp(-Math.pow(Math.log(u) - muLN, 2) / (2 * sigLN * sigLN)) / (u * sigLN * Math.sqrt(2 * Math.PI));
          var xx = gx + (s / steps) * gw;
          var yy = gy + gh - (pdf / maxPdf) * (gh * 0.78); // 22% headroom: NEVER clipped!
          ctx.lineTo(xx, yy);
        }
        ctx.stroke();
        ctx.lineTo(gx + (maxS / steps) * gw, gy + gh);
        ctx.closePath();
        ctx.fill();

        if (pCurve > 0.55) {
          var xMedVal = Math.exp(muLN); // 0.779
          var xMeanVal = Math.exp(muLN + 0.5 * sigLN * sigLN); // 1.056
          var pxMed = gx + (xMedVal / xMaxDom) * gw;
          var pxMean = gx + (xMeanVal / xMaxDom) * gw;

          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(pxMed, gy + 14); ctx.lineTo(pxMed, gy + gh); ctx.stroke();
          ctx.strokeStyle = C.up;
          ctx.beginPath(); ctx.moveTo(pxMean, gy + 32); ctx.lineTo(pxMean, gy + gh); ctx.stroke();
          ctx.restore();

          drawMathSafe(ctx, 'e^{q_{0.5}}', pxMed - 4, gy + 14, {
            size: 11, color: C.spot, align: 'right', mathMode: true
          });
          drawMathSafe(ctx, '\\mathbb{E}[e^u]', pxMean + 4, gy + 32, {
            size: 11, color: C.up, align: 'left', mathMode: true
          });
        }

        drawMathSafe(ctx, '\\mathbb{E}[e^u] > e^{\\mathbb{E}[u]}', cardX + leftW / 2, botY + 174, {
          size: 13.5, color: C.spot, align: 'center', mathMode: true
        });
        drawMathSafe(ctx, '取指数后均值系统性高估，中位数 $q_{0.5}$ 才无偏', cardX + leftW / 2, botY + 198, {
          size: 11, color: C.text, align: 'center'
        });
        ctx.restore();

        // -----------------------------------------------------------------
        // 3. Bottom-Right Panel (Beats 2 & 3): Guardrail [0.5%, 25.0%] & 10.45%
        // -----------------------------------------------------------------
        ctx.save();
        var rightAlpha = beat === 1 ? 0.35 : 1.0;
        ctx.globalAlpha = rightAlpha;
        roundRect(ctx, rightX, botY, rightW, botH, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.02)';
        ctx.fill();
        ctx.strokeStyle = beat === 2 ? 'rgba(239,83,80,0.45)' : (beat === 3 ? 'rgba(38,166,154,0.55)' : 'rgba(148,163,184,0.12)');
        ctx.lineWidth = beat >= 2 ? 1.4 : 1;
        ctx.stroke();

        drawMathSafe(ctx, '安全护栏 $\\mathcal{T}_{[0.5\\%,\\,25.0\\%]}$：截断失控预测', rightX + 12, botY + 18, {
          size: 11.5, weight: '600', color: C.text
        });

        var gL = rightX + 20, gR = rightX + rightW - 20;
        var guardY = botY + 114;
        function xGuard(v) { return gL + ((clamp(v, -2, 40) + 2) / 42) * (gR - gL); }
        var xLo = xGuard(0.5), xHi = xGuard(25.0);

        // Safe zone & danger zones
        ctx.fillStyle = 'rgba(38,166,154,0.09)';
        ctx.fillRect(xLo, guardY - 36, xHi - xLo, 72);
        ctx.fillStyle = 'rgba(239,83,80,0.07)';
        ctx.fillRect(xHi, guardY - 36, gR - xHi, 72);
        ctx.fillRect(gL, guardY - 36, xLo - gL, 72);

        // Axis line
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(gL, guardY); ctx.lineTo(gR, guardY); ctx.stroke();

        // Crisp white guardrail walls
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(xLo, guardY - 38); ctx.lineTo(xLo, guardY + 34);
        ctx.moveTo(xHi, guardY - 38); ctx.lineTo(xHi, guardY + 34);
        ctx.stroke();

        ctx.fillStyle = C.text;
        ctx.font = '600 10.5px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.fillText('0.5% 下限', xLo + 10, guardY + 50);
        ctx.fillText('25.0% 上限', xHi, guardY + 50);

        // Beat 2: Rogue 38.0% bouncing back to 25.0%, and 0.1% clamping to 0.5%
        var pRogue = seg(t, 2.90, 3.70, easeOutCubic);
        var pBounce = seg(t, 3.70, 4.65, easeOutCubic);
        var fadeB2 = beat === 3 ? lerp(1, 0.22, seg(t, 6.12, 6.75, easeOutCubic)) : 1;

        if (pRogue > 0.02) {
          ctx.save();
          ctx.globalAlpha = rightAlpha * fadeB2;

          // High rogue 38.0% -> 25.0%
          var x38 = xGuard(lerp(28, 38.0, pRogue));
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(239,83,80,0.65)';
          ctx.beginPath(); ctx.arc(x38, guardY, 5.5, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
          drawMathSafe(ctx, '极端失控预测 38.0%', x38, guardY - 44, {
            size: 10.5, weight: '600', color: C.up, align: 'right'
          });

          if (pBounce > 0.02) {
            var xClampHi = lerp(x38, xHi, pBounce);
            // Curved bounce arc above axis
            ctx.strokeStyle = C.up;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(x38, guardY - 7);
            ctx.quadraticCurveTo((x38 + xHi) / 2, guardY - 34, xClampHi, guardY - 8);
            ctx.stroke();

            // Clamped dot at 25.0%
            ctx.fillStyle = C.spot;
            ctx.beginPath(); ctx.arc(xClampHi, guardY, 5.5, 0, Math.PI * 2); ctx.fill();

            if (beat === 2) {
              drawMathSafe(ctx, '撞墙弹回 25.0%：防止后续场景被吹爆！', rightX + rightW / 2, botY + 46, {
                size: 11.5, weight: '600', color: C.up, align: 'center'
              });
            }
          }

          // Low rogue 0.1% -> 0.5%
          var xLow = xGuard(-1.2);
          ctx.fillStyle = 'rgba(239,83,80,0.75)';
          ctx.beginPath(); ctx.arc(xLow, guardY, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.up;
          ctx.font = '600 10px ' + FONT_MONO;
          ctx.textAlign = 'left';
          ctx.fillText('0.1%→0.5%', xLo + 8, guardY - 16);
          if (pBounce > 0.3) {
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(xLow + 5, guardY); ctx.lineTo(xLo - 3, guardY); ctx.stroke();
            ctx.fillStyle = C.spot;
            ctx.beginPath(); ctx.arc(xLo, guardY, 4.5, 0, Math.PI * 2); ctx.fill();
          }

          if (beat === 2) {
            drawMathSafe(ctx, '$\\mathcal{T}_{[0.5\\%,\\,25\\%]}$：越界预测一律拉回安全边界', rightX + rightW / 2, botY + 198, {
              size: 11, color: C.text, align: 'center'
            });
          }
          ctx.restore();
        }

        // Beat 3: Real Chronos-2 LoRA median output = 10.45%
        var pHero = seg(t, 6.15, 7.20, easeOutCubic);
        if (pHero > 0.02) {
          var xHero = xGuard(lerp(2.0, 10.45, pHero));
          ctx.fillStyle = 'rgba(247,183,49,0.24)';
          ctx.beginPath(); ctx.arc(xHero, guardY, 13 * pHero, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.spot;
          ctx.beginPath(); ctx.arc(xHero, guardY, 6.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          drawMathSafe(ctx, '\\hat{\\sigma} = \\mathcal{T}_{[0.5\\%,\\,25\\%]}(e^{q_{0.5}}) = 10.45\\%', rightX + rightW / 2, botY + 46, {
            size: 12.5, color: C.spot, align: 'center', mathMode: true
          });
          drawMathSafe(ctx, 'Chronos-2 真实预测安全落位 → 送入 FHS 管线', rightX + rightW / 2, botY + 198, {
            size: 11.5, weight: '600', color: C.down, align: 'center'
          });
        }
        ctx.restore();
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
