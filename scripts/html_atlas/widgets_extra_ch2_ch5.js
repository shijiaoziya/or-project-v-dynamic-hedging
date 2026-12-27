/**
 * Project V — Documentary Cinema Widgets: Ch2-Ch5 Visuals
 * Exposes: window.initWidgetsExtraCh2Ch5(data)
 *
 * Scenes (by documentary_screenplay.md):
 *   25. #w-t5-norm-wash     : 事前标尺防洗白
 *   32. #w-margin-l1-poly   : 换手不对倒
 *   34. #w-wasserstein-socp : 搬土距离与蛋筒
 *   39. #w-hwm-drawdown-ann : 水位线与回撤
 *   41. #w-qlike-cliff      : QLIKE 不对称悬崖
 *   45. #w-plateau-capacity : 参数高原与容量 (缺口替代画法：平台剖面 + 真实保证金曲线)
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
      '.cw-ctrl-btn{position:absolute;top:10px;right:10px;width:28px;height:28px;border-radius:50%;border:none;background:rgba(255,255,255,0.06);color:#e2e8f0;font-size:12px;line-height:28px;text-align:center;padding:0;cursor:pointer;opacity:0.35;transition:opacity .2s,background .2s;z-index:3;}',
      '.cw-ctrl-btn:hover{opacity:1;background:rgba(255,255,255,0.14);}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function seg(t, a, b) { return b <= a ? (t >= b ? 1 : 0) : clamp01((t - a) / (b - a)); }
  function reducedMotion() {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function dm(ctx, expr, x, y, opts) {
    if (typeof global.drawMath === 'function') {
      global.drawMath(ctx, expr, x, y, opts || {});
      return;
    }
    opts = opts || {};
    ctx.save();
    ctx.font = (opts.weight ? opts.weight + ' ' : '') + (opts.size || 12) + 'px ' + SANS;
    ctx.fillStyle = opts.color || C.text;
    ctx.textAlign = opts.align || 'left';
    ctx.textBaseline = opts.baseline || 'middle';
    ctx.fillText(String(expr).replace(/\$/g, ''), x, y);
    ctx.restore();
  }

  function createCinemaScene(el, title, durationSec, heightPx, drawFn) {
    if (!el) return null;
    injectStyle();
    el.innerHTML = '';
    el.className = 'cw-stage';

    var hEl = document.createElement('div');
    hEl.className = 'cw-title';
    hEl.textContent = title;
    el.appendChild(hEl);

    var box = document.createElement('div');
    box.className = 'cw-box cinema-stage';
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
      setSubtitle: function (txt) {
        if (state._subCtrl) state._subCtrl.setSubtitle(txt);
        else if (typeof global.setCinemaSubtitle === 'function') global.setCinemaSubtitle(box, txt);
      }
    };

    if (typeof global.attachCinemaSubAndProgress === 'function') {
      state._subCtrl = global.attachCinemaSubAndProgress(box, state, durationSec);
      if (state._subCtrl && state._subCtrl.progressEl) {
        state._subCtrl.progressEl.addEventListener('pointerdown', function () {
          render();
        });
        window.addEventListener('pointermove', function () {
          if (!state.playing) render();
        });
      }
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
      drawFn(ctx, state.w, state.h, state.t, durationSec, state);
      if (state._subCtrl) state._subCtrl.setProgress(state.t);
      btn.textContent = state.playing ? '⏸' : '↻';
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

    if (typeof global.waitForMathFonts === 'function') {
      global.waitForMathFonts(render);
    }

    window.addEventListener('resize', resize);
    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () { resize(); });
      ro.observe(box);
    }
    resize();
    return { state: state, render: render, pause: pause, play: play };
  }

  function runCam(ctx, W, H, worldW, worldH, keyframes, p, fn) {
    if (typeof global.applyCamera === 'function') {
      var cam = global.applyCamera(ctx, W, H, worldW, worldH, keyframes, p);
      cam.apply(ctx);
      fn(worldW, worldH);
      cam.reset(ctx);
    } else {
      fn(W, H);
    }
  }

  function runTrackCam(ctx, W, H, worldW, worldH, keyframes, p, fn) {
    var api = typeof global.applyTrackCamera === 'function' ? global.applyTrackCamera : global.applyCamera;
    if (typeof api === 'function') {
      var cam = api(ctx, W, H, worldW, worldH, keyframes, p);
      cam.apply(ctx);
      fn(worldW, worldH);
      cam.reset(ctx);
    } else {
      fn(W, H);
    }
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
  // Scene 25 (#w-t5-norm-wash): 事前标尺防洗白
  // =========================================================================
  function initT5NormWash(el) {
    function roundRectPath(ctx, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    createCinemaScene(el, '事前标尺防洗白', 10.0, 440, function (ctx, viewW, viewH, t, dur, st) {
      var u = clamp01(t / dur);

      // Beat subtitles
      if (u < 0.32) {
        st.setSubtitle('错用事后标尺 $\\sigma_t$：暴跌把波动率从 $2.0\\%$ 撑大到 $10.0\\%$，$-10.0\\% \\div 10.0\\% = -1.0\\sigma$，灾难被洗白！');
      } else if (u < 0.68) {
        st.setSubtitle('改用事前标尺 $\\sigma_{t-5}$：锁定暴跌前第 $95$ 天标尺 $2.0\\%$，$-10.0\\% \\div 2.0\\% = -5.0\\sigma$，保留极端警报！');
      } else {
        st.setSubtitle('真实样本封存入池：情景 #28 按事前标尺算得 $-4.99\\% \\div 2.09\\% = -2.39\\sigma$，存入历史标准库待明日拉伸');
      }

      var kfs25 = [
        { p: 0.00, cx: 320, cy: 62, zoom: 1.65 },
        { p: 0.11, cx: 320, cy: 62, zoom: 1.65 },
        { p: 0.20, cx: 170, cy: 268, zoom: 1.65 },
        { p: 0.33, cx: 170, cy: 268, zoom: 1.65 },
        { p: 0.45, cx: 398, cy: 274, zoom: 1.65 },
        { p: 0.65, cx: 398, cy: 274, zoom: 1.65 },
        { p: 0.78, cx: 360, cy: 220, zoom: 1.00 },
        { p: 1.00, cx: 360, cy: 220, zoom: 1.00 }
      ];

      runCam(ctx, viewW, viewH, 720, 440, kfs25, u, function (W, H) {

      // ---------------------------------------------------------------------
      // 1. Top Timeline Strip (Always visible from t = 0)
      // ---------------------------------------------------------------------
      var stripX = 20, stripY = 10, stripW = W - 40, stripH = 96;
      ctx.save();
      roundRectPath(ctx, stripX, stripY, stripW, stripH, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.025)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();

      var pTopK = easeOutCubic(seg(u, 0.0, 0.07));
      var days = [
        { lbl: 'D95', o: 0.0, c: 0.1, hi: 0.5, lo: -0.4, calm: true },
        { lbl: 'D96', o: 0.0, c: -1.8, hi: 0.2, lo: -2.1 },
        { lbl: 'D97', o: -1.8, c: -3.9, hi: -1.5, lo: -4.2 },
        { lbl: 'D98', o: -3.9, c: -6.1, hi: -3.6, lo: -6.5 },
        { lbl: 'D99', o: -6.1, c: -8.2, hi: -5.8, lo: -8.5 },
        { lbl: 'D100', o: -8.2, c: -10.0, hi: -7.9, lo: -10.3 }
      ];
      var kAreaX = stripX + 18;
      var kAreaW = Math.min(stripW * 0.52, 360);
      var kStep = kAreaW / 6;
      var kTopY = stripY + 26;
      var kBotY = stripY + 72;
      function mapKY(pct) {
        return kTopY + ((0.5 - pct) / 11.0) * (kBotY - kTopY);
      }

      // Baseline 0% dashed line
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(kAreaX, mapKY(0));
      ctx.lineTo(kAreaX + kAreaW + 10, mapKY(0));
      ctx.stroke();
      ctx.setLineDash([]);

      for (var i = 0; i < days.length; i++) {
        var d = days[i];
        var cx = kAreaX + (i + 0.5) * kStep;
        var reveal = clamp01(pTopK * 6 - i * 0.65);

        ctx.fillStyle = d.calm ? C.spot : C.muted;
        ctx.font = '10px ' + MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(d.lbl, cx, stripY + 90);

        if (reveal > 0) {
          var yO = mapKY(d.o);
          var yC = mapKY(d.c);
          var yHi = mapKY(d.hi);
          var yLo = mapKY(d.lo);
          var col = d.calm ? C.spot : C.down;

          ctx.save();
          ctx.globalAlpha = reveal;
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cx, yHi);
          ctx.lineTo(cx, yLo);
          ctx.stroke();

          var bodyTop = Math.min(yO, yC);
          var bodyH = Math.max(Math.abs(yC - yO), 3);
          ctx.fillStyle = col;
          ctx.fillRect(cx - 7, bodyTop, 14, bodyH);
          ctx.restore();
        }
      }

      // D95 calm period badge
      var d95x = kAreaX + 0.5 * kStep;
      dm(ctx, 'D95 平静期 ($\\sigma = 2.0\\%$)', d95x - 6, stripY + 13, {
        size: 10.5, color: C.spot, weight: 'bold', align: 'left', baseline: 'middle'
      });

      // Cumulative -10.0% bracket spanning D96..D100
      var brX1 = kAreaX + 1.15 * kStep;
      var brX2 = kAreaX + 5.85 * kStep;
      var brY0 = mapKY(0.0);
      var brY1 = mapKY(-10.0);
      var brRight = kAreaX + kAreaW + 14;

      ctx.strokeStyle = C.down;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(brX1, brY0);
      ctx.lineTo(brRight, brY0);
      ctx.lineTo(brRight, brY1);
      ctx.lineTo(brX2, brY1);
      ctx.stroke();

      // Arrowhead at bottom of bracket
      ctx.fillStyle = C.down;
      ctx.beginPath();
      ctx.moveTo(brX2, brY1);
      ctx.lineTo(brX2 + 6, brY1 - 4);
      ctx.lineTo(brX2 + 6, brY1 + 4);
      ctx.closePath();
      ctx.fill();

      var callX = brRight + 14;
      dm(ctx, 'D96–D100 暴跌', callX, stripY + 34, {
        size: 12, color: C.text, weight: 'bold', align: 'left', baseline: 'middle'
      });
      dm(ctx, '累计 $-10.0\\%$', callX, stripY + 58, {
        size: 13.5, color: C.down, weight: 'bold', align: 'left', baseline: 'middle'
      });
      ctx.restore();

      // ---------------------------------------------------------------------
      // 2. Shared TRUE Consistent Y-Axis (0σ down to -6σ)
      // ---------------------------------------------------------------------
      var axisX = 56;
      var rightEdge = W - 20;
      var y0 = 160;
      var y6 = 400;
      var pxPerSigma = (y6 - y0) / 6;
      function yOfSigma(z) {
        // z is negative or zero, e.g. -5.0 -> y0 + 5.0 * pxPerSigma
        return y0 + Math.abs(z) * pxPerSigma;
      }

      // Draw Y-axis spine and exact 0σ .. -6σ gridlines
      ctx.save();
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(axisX, y0);
      ctx.lineTo(axisX, y6);
      ctx.stroke();

      for (var zv = 0; zv >= -6; zv--) {
        var zy = yOfSigma(zv);
        var isZero = zv === 0;
        var isMinus5 = zv === -5;
        ctx.strokeStyle = isZero
          ? 'rgba(226,232,240,0.35)'
          : (isMinus5 ? 'rgba(247,183,49,0.22)' : 'rgba(148,163,184,0.09)');
        ctx.lineWidth = isZero ? 1.2 : 1;
        ctx.beginPath();
        ctx.moveTo(axisX, zy);
        ctx.lineTo(rightEdge, zy);
        ctx.stroke();

        // Tick mark
        ctx.strokeStyle = isMinus5 ? C.spot : 'rgba(148,163,184,0.45)';
        ctx.beginPath();
        ctx.moveTo(axisX - 4, zy);
        ctx.lineTo(axisX, zy);
        ctx.stroke();

        dm(ctx, zv + '\\sigma', axisX - 7, zy, {
          size: 10.5,
          color: isMinus5 ? C.spot : (isZero ? C.text : C.muted),
          weight: isMinus5 ? 'bold' : 'normal',
          align: 'right',
          baseline: 'middle',
          mathMode: true
        });
      }
      ctx.restore();

      // ---------------------------------------------------------------------
      // 3. Three-Column Layout inside Comparison Area
      // ---------------------------------------------------------------------
      var colStart = axisX + 10;
      var availW = rightEdge - colStart;
      var colGap = 10;
      var colW1 = Math.floor(availW * 0.34);
      var colW2 = Math.floor(availW * 0.34);
      var colW3 = availW - colW1 - colW2 - colGap * 2;
      var x1 = colStart;
      var x2 = x1 + colW1 + colGap;
      var x3 = x2 + colW2 + colGap;
      var cardTop = 118;
      var cardBot = 424;

      // ---------------------------------------------------------------------
      // BEAT 1 (0..32%, visible at 18%): 左侧 ❌ 错用事后标尺 σ_t
      // ---------------------------------------------------------------------
      var p1In = easeOutCubic(seg(u, 0.00, 0.06));
      var p1Expand = easeInOutCubic(seg(u, 0.05, 0.15));
      var p1Stamp = easeOutCubic(seg(u, 0.12, 0.18));

      ctx.save();
      ctx.globalAlpha = p1In;
      roundRectPath(ctx, x1, cardTop, colW1, cardBot - cardTop, 8);
      ctx.fillStyle = 'rgba(239,83,80,0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(239,83,80,0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Header
      dm(ctx, '❌ 错用事后标尺 $\\sigma_t$', x1 + colW1 / 2, cardTop + 17, {
        size: 12, color: C.up, weight: 'bold', align: 'center', baseline: 'middle'
      });

      // Expanding ruler on the left of the bar
      var ruler1X = x1 + 24;
      var ruler1Top = y0 + 4;
      var ruler1H = lerp(16, 76, p1Expand);
      ctx.strokeStyle = C.up;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ruler1X, ruler1Top);
      ctx.lineTo(ruler1X, ruler1Top + ruler1H);
      ctx.stroke();
      // Ruler end caps + ticks
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ruler1X - 5, ruler1Top); ctx.lineTo(ruler1X + 5, ruler1Top);
      ctx.moveTo(ruler1X - 5, ruler1Top + ruler1H); ctx.lineTo(ruler1X + 5, ruler1Top + ruler1H);
      ctx.stroke();
      for (var tk = 1; tk < 4; tk++) {
        var ty = ruler1Top + (ruler1H * tk) / 4;
        ctx.beginPath(); ctx.moveTo(ruler1X - 3, ty); ctx.lineTo(ruler1X + 3, ty); ctx.stroke();
      }
      var sigmaNow = lerp(2.0, 10.0, p1Expand);
      dm(ctx, '$\\sigma_t: ' + sigmaNow.toFixed(1) + '\\%$', ruler1X + 8, ruler1Top + ruler1H / 2, {
        size: 10.5, color: C.up, weight: 'bold', align: 'left', baseline: 'middle'
      });

      // Ghost outline of original -5.0σ bar (shows how much it shrank!)
      var bar1X = x1 + Math.max(colW1 * 0.48, 96);
      var bar1W = 30;
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = 'rgba(239,83,80,0.32)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bar1X, y0, bar1W, 5.0 * pxPerSigma);
      ctx.restore();

      // Shrinking crash bar: -5.0σ -> -1.0σ
      var z1 = lerp(-5.0, -1.0, p1Expand);
      var bar1H = Math.abs(z1) * pxPerSigma;
      ctx.fillStyle = p1Expand > 0.5 ? 'rgba(239,83,80,0.72)' : C.down;
      ctx.fillRect(bar1X, y0, bar1W, bar1H);

      // Exact -1.0σ dot & label
      ctx.fillStyle = C.up;
      ctx.beginPath();
      ctx.arc(bar1X + bar1W / 2, y0 + bar1H, 3.5, 0, Math.PI * 2);
      ctx.fill();
      dm(ctx, z1.toFixed(1) + '\\sigma', bar1X + bar1W + 6, y0 + bar1H, {
        size: 12, color: C.up, weight: 'bold', align: 'left', baseline: 'middle', mathMode: true
      });

      // Live arithmetic + Stamp (in open space below -1.0σ)
      if (p1Stamp > 0) {
        ctx.save();
        ctx.globalAlpha = p1In * p1Stamp;
        var arith1Y = yOfSigma(-2.3);
        dm(ctx, '$\\sigma_t: 2.0\\% \\to 10.0\\%$', x1 + colW1 / 2, arith1Y - 18, {
          size: 10.5, color: C.title, align: 'center', baseline: 'middle'
        });
        dm(ctx, '$-10.0\\% \\div 10.0\\% = -1.0\\sigma$', x1 + colW1 / 2, arith1Y + 4, {
          size: 12.5, color: C.text, weight: 'bold', align: 'center', baseline: 'middle'
        });

        var st1W = colW1 - 18, st1H = 30, st1X = x1 + 9, st1Y = arith1Y + 28;
        roundRectPath(ctx, st1X, st1Y, st1W, st1H, 6);
        ctx.fillStyle = 'rgba(239,83,80,0.16)';
        ctx.fill();
        ctx.strokeStyle = C.up;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        dm(ctx, '❌ 灾难被洗白', x1 + colW1 / 2, st1Y + st1H / 2, {
          size: 11, color: '#fca5a5', weight: 'bold', align: 'center', baseline: 'middle'
        });
        ctx.restore();
      }
      ctx.restore();

      // ---------------------------------------------------------------------
      // BEAT 2 (32..68%, visible at 55%): 右侧 ✅ 改用事前标尺 σ_{t-5}
      // ---------------------------------------------------------------------
      var p2Active = easeOutCubic(seg(u, 0.32, 0.40));
      var p2Shoot = easeOutCubic(seg(u, 0.36, 0.50));
      var p2Stamp = easeOutCubic(seg(u, 0.46, 0.53));
      var alpha2 = lerp(0.16, 1.0, p2Active);

      ctx.save();
      ctx.globalAlpha = alpha2;
      roundRectPath(ctx, x2, cardTop, colW2, cardBot - cardTop, 8);
      ctx.fillStyle = 'rgba(247,183,49,0.04)';
      ctx.fill();
      ctx.strokeStyle = p2Active > 0.5 ? 'rgba(247,183,49,0.40)' : 'rgba(148,163,184,0.14)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Header
      dm(ctx, '✅ 改用事前标尺 $\\sigma_{t-5}$', x2 + colW2 / 2, cardTop + 17, {
        size: 12, color: C.spot, weight: 'bold', align: 'center', baseline: 'middle'
      });

      // Golden locked ruler (untouched by crash)
      var ruler2X = x2 + 20;
      var ruler2Top = y0 + 4;
      var ruler2H = 18;
      ctx.strokeStyle = C.spot;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ruler2X, ruler2Top);
      ctx.lineTo(ruler2X, ruler2Top + ruler2H);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ruler2X - 5, ruler2Top); ctx.lineTo(ruler2X + 5, ruler2Top);
      ctx.moveTo(ruler2X - 5, ruler2Top + ruler2H); ctx.lineTo(ruler2X + 5, ruler2Top + ruler2H);
      ctx.stroke();
      dm(ctx, '🔒 $2.0\\%$', ruler2X, ruler2Top + ruler2H + 14, {
        size: 10.5, color: C.spot, weight: 'bold', align: 'center', baseline: 'middle'
      });

      // Bar shooting down to exact -5.0σ
      var bar2X = x2 + 52;
      var bar2W = 30;
      var z2 = -5.0 * p2Shoot;
      var bar2H = Math.abs(z2) * pxPerSigma;
      if (bar2H > 1) {
        ctx.fillStyle = C.down;
        ctx.fillRect(bar2X, y0, bar2W, bar2H);
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bar2X, y0, bar2W, bar2H);
      }

      if (p2Shoot > 0.1) {
        var endY2 = y0 + bar2H;
        ctx.fillStyle = C.spot;
        ctx.beginPath();
        ctx.arc(bar2X + bar2W / 2, endY2, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Dashed alignment to -5σ line when landed
        if (p2Shoot > 0.92) {
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(axisX, yOfSigma(-5));
          ctx.lineTo(bar2X, yOfSigma(-5));
          ctx.stroke();
          ctx.restore();
        }
      }

      // Right-side callout inside Column 2 (zero overlap with bar!)
      var call2X = bar2X + bar2W + 10;
      var call2W = x2 + colW2 - call2X - 8;
      var call2CX = call2X + call2W / 2;
      if (p2Stamp > 0) {
        ctx.save();
        ctx.globalAlpha = alpha2 * p2Stamp;
        dm(ctx, 'D95 锁定', call2CX, y0 + 26, {
          size: 10.5, color: C.spot, weight: 'bold', align: 'center', baseline: 'middle'
        });
        dm(ctx, '$\\sigma_{t-5} = 2.0\\%$', call2CX, y0 + 44, {
          size: 11.5, color: C.spot, weight: 'bold', align: 'center', baseline: 'middle'
        });
        dm(ctx, '$-10.0\\% \\div 2.0\\%$', call2CX, y0 + 78, {
          size: 12, color: C.text, weight: 'bold', align: 'center', baseline: 'middle'
        });
        dm(ctx, '$= -5.0\\sigma$', call2CX, y0 + 100, {
          size: 15, color: C.spot, weight: 'bold', align: 'center', baseline: 'middle'
        });

        // Stamp pill
        var st2Y = y0 + 126, st2H = 44;
        roundRectPath(ctx, call2X, st2Y, call2W, st2H, 6);
        ctx.fillStyle = 'rgba(38,166,154,0.16)';
        ctx.fill();
        ctx.strokeStyle = C.down;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        dm(ctx, '✅ 保留 $-5.0\\sigma$', call2CX, st2Y + 14, {
          size: 10.5, color: '#5eead4', weight: 'bold', align: 'center', baseline: 'middle'
        });
        dm(ctx, '极端警报！', call2CX, st2Y + 31, {
          size: 10.5, color: '#5eead4', weight: 'bold', align: 'center', baseline: 'middle'
        });
        ctx.restore();
      }
      ctx.restore();

      // ---------------------------------------------------------------------
      // BEAT 3 (68..100%, visible at 90%): 真实样本封存入池 (情景 #28)
      // ---------------------------------------------------------------------
      var p3Active = easeOutCubic(seg(u, 0.68, 0.76));
      var p3Bar = easeOutCubic(seg(u, 0.72, 0.82));
      var p3Card = easeOutCubic(seg(u, 0.78, 0.87));
      var alpha3 = lerp(0.14, 1.0, p3Active);

      ctx.save();
      ctx.globalAlpha = alpha3;
      roundRectPath(ctx, x3, cardTop, colW3, cardBot - cardTop, 8);
      ctx.fillStyle = 'rgba(56,189,248,0.04)';
      ctx.fill();
      ctx.strokeStyle = p3Active > 0.5 ? 'rgba(56,189,248,0.40)' : 'rgba(148,163,184,0.14)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      dm(ctx, '📦 真实样本入池', x3 + colW3 / 2, cardTop + 17, {
        size: 11.5, color: C.fut, weight: 'bold', align: 'center', baseline: 'middle'
      });

      // Scenario #28 bar on the EXACT same true Y-axis (0σ -> -2.39σ)
      var bar3X = x3 + 16;
      var bar3W = 24;
      var z3 = -2.39 * p3Bar;
      var bar3H = Math.abs(z3) * pxPerSigma;
      if (bar3H > 1) {
        ctx.fillStyle = C.down;
        ctx.fillRect(bar3X, y0, bar3W, bar3H);
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bar3X, y0, bar3W, bar3H);
      }

      if (p3Bar > 0.2) {
        var endY3 = y0 + bar3H;
        ctx.fillStyle = C.fut;
        ctx.beginPath();
        ctx.arc(bar3X + bar3W / 2, endY3, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Arithmetic beside bar
      var info3CX = bar3X + bar3W + (x3 + colW3 - (bar3X + bar3W)) / 2;
      dm(ctx, '情景 #28', info3CX, y0 + 22, {
        size: 10.5, color: C.title, weight: 'bold', align: 'center', baseline: 'middle'
      });
      dm(ctx, '$-4.99\\% \\div 2.09\\%$', info3CX, y0 + 48, {
        size: 11, color: C.text, weight: 'bold', align: 'center', baseline: 'middle'
      });
      dm(ctx, '$= -2.39\\sigma$', info3CX, y0 + 70, {
        size: 13.5, color: C.spot, weight: 'bold', align: 'center', baseline: 'middle'
      });

      // Labeled Archive Card below
      if (p3Card > 0) {
        ctx.save();
        ctx.globalAlpha = alpha3 * p3Card;
        var arcX = x3 + 10;
        var arcW = colW3 - 20;
        var arcY = yOfSigma(-3.2) + (1 - p3Card) * 14;
        var arcH = cardBot - 14 - arcY;

        roundRectPath(ctx, arcX, arcY, arcW, arcH, 8);
        ctx.fillStyle = 'rgba(247,183,49,0.10)';
        ctx.fill();
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        dm(ctx, '🔒 历史标准库 #28', arcX + arcW / 2, arcY + 22, {
          size: 11.5, color: C.spot, weight: 'bold', align: 'center', baseline: 'middle'
        });
        dm(ctx, '$-2.39\\sigma$', arcX + arcW / 2, arcY + arcH * 0.54, {
          size: 17, color: C.text, weight: 'bold', align: 'center', baseline: 'middle'
        });
        dm(ctx, '待 $\\times\\hat{\\sigma}$ 拉伸', arcX + arcW / 2, arcY + arcH - 18, {
          size: 10.5, color: C.ref, align: 'center', baseline: 'middle'
        });
        ctx.restore();
      }
      ctx.restore();
      });
    });
  }

  // =========================================================================
  // Scene 32 (#w-margin-l1-poly): 换手不对倒
  // =========================================================================
  function initMarginL1Poly(el) {
    function roundRect32(ctx, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    }

    createCinemaScene(el, '换手不对倒', 9.0, 380, function (ctx, viewW, viewH, t, dur, st) {
      var u = clamp01(t / dur);

      if (u < 0.32) {
        st.setSubtitle('目标调仓：把仓位从 $-0.20$ 调整到 $-0.35$（净卖出需求 $0.15$）');
      } else if (u < 0.68) {
        st.setSubtitle('若先买后卖对倒：先向右买回 $+0.05$ 再向左卖出 $-0.20$，总换手 $0.25$（多付 $0.10$ 摩擦）！');
      } else {
        st.setSubtitle('LP 最小化成本 $c(u^+ + u^-)$：自动消去重叠反向箭头，只留 $u^+ = 0, u^- = 0.15$（$u^+ \\cdot u^- = 0$）');
      }

      var kfs32 = [
        { p: 0.00, cx: 360, cy: 190, zoom: 1.00 },
        { p: 1.00, cx: 360, cy: 190, zoom: 1.00 }
      ];

      runCam(ctx, viewW, viewH, 720, 380, kfs32, u, function (W, H) {
      var pL = 56, pR = 44, pT = 36;
      var pw = W - pL - pR;

      function mapX(x) { return pL + ((x - (-0.42)) / (0.04 - (-0.42))) * pw; }
      function drawArrow(xA, xB, y, col, lw) {
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(xA, y); ctx.lineTo(xB, y); ctx.stroke();
        var dir = xB >= xA ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(xB, y);
        ctx.lineTo(xB - dir * 9, y - 5);
        ctx.lineTo(xB - dir * 9, y + 5);
        ctx.closePath();
        ctx.fill();
      }

      // Shared 1D position number line at bottom
      var axisY = H - 64;
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(pL, axisY); ctx.lineTo(pL + pw, axisY); ctx.stroke();
      [-0.40, -0.35, -0.20, -0.15, 0.00].forEach(function (v) {
        var vx = mapX(v);
        ctx.strokeStyle = 'rgba(148,163,184,0.45)';
        ctx.beginPath(); ctx.moveTo(vx, axisY - 4); ctx.lineTo(vx, axisY + 4); ctx.stroke();
        dm(ctx, v.toFixed(2), vx, axisY + 18, { size: 11, color: (v === -0.20 || v === -0.35) ? C.text : C.muted, weight: (v === -0.20 || v === -0.35) ? 'bold' : 'normal', align: 'center', mathMode: true });
      });

      var xStart = mapX(-0.20), xMid = mapX(-0.15), xEnd = mapX(-0.35);
      // Vertical guide lines at -0.20 and -0.35
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(247,183,49,0.28)';
      ctx.beginPath(); ctx.moveTo(xStart, pT + 20); ctx.lineTo(xStart, axisY); ctx.stroke();
      ctx.strokeStyle = 'rgba(56,189,248,0.28)';
      ctx.beginPath(); ctx.moveTo(xEnd, pT + 20); ctx.lineTo(xEnd, axisY); ctx.stroke();
      ctx.restore();

      // Start & Target dots
      ctx.fillStyle = C.spot;
      ctx.beginPath(); ctx.arc(xStart, axisY, 5.5, 0, Math.PI * 2); ctx.fill();
      dm(ctx, '当前 $-0.20$', xStart, axisY + 34, { size: 10.5, color: C.spot, weight: 'bold', align: 'center' });

      ctx.fillStyle = C.fut;
      ctx.beginPath(); ctx.arc(xEnd, axisY, 5.5, 0, Math.PI * 2); ctx.fill();
      dm(ctx, '目标 $-0.35$', xEnd, axisY + 34, { size: 10.5, color: C.fut, weight: 'bold', align: 'center' });

      // Beat 1: net demand bracket above axis
      var p1 = easeOutCubic(seg(u, 0.02, 0.22));
      if (p1 > 0) {
        ctx.save();
        ctx.globalAlpha = p1;
        var brY = axisY - 22;
        ctx.strokeStyle = C.text;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xStart, brY + 6); ctx.lineTo(xStart, brY);
        ctx.lineTo(xEnd, brY); ctx.lineTo(xEnd, brY + 6);
        ctx.stroke();
        dm(ctx, '净需求 $-0.15$', (xStart + xEnd) / 2, brY - 12, { size: 11.5, color: C.text, weight: 'bold', align: 'center' });
        ctx.restore();
      }

      // Beat 2 (32..68%, visible at 55%): Wash-trade directed arrows
      var pWash = easeOutCubic(seg(u, 0.32, 0.50));
      var pCancel = easeInOutCubic(seg(u, 0.68, 0.84));
      if (pWash > 0) {
        ctx.save();
        ctx.globalAlpha = lerp(1.0, 0.22, pCancel);
        var track1Y = pT + 46;
        dm(ctx, '❌ 对倒路径', pL, track1Y - 22, { size: 12, color: C.up, weight: 'bold', align: 'left' });

        // Overlap highlight box [-0.20, -0.15]
        ctx.fillStyle = 'rgba(239,83,80,0.12)';
        ctx.fillRect(xStart, track1Y - 10, xMid - xStart, 42);
        ctx.strokeStyle = 'rgba(239,83,80,0.45)';
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(xStart, track1Y - 10, xMid - xStart, 42);
        ctx.setLineDash([]);

        var xBuyNow = lerp(xStart, xMid, clamp01(pWash * 1.8));
        drawArrow(xStart, xBuyNow, track1Y, C.up, 3);
        if (pWash > 0.3) {
          dm(ctx, '买 $+0.05$', (xStart + xMid) / 2, track1Y - 16, { size: 10.5, color: C.up, weight: 'bold', align: 'center' });
        }
        if (pWash > 0.45) {
          var fSell = seg(pWash, 0.45, 1.0);
          var xSellNow = lerp(xMid, xEnd, fSell);
          drawArrow(xMid, xSellNow, track1Y + 20, C.down, 3);
          dm(ctx, '卖 $u^- = -0.20$', (xMid + xEnd) / 2, track1Y + 38, { size: 11, color: C.down, weight: 'bold', align: 'center' });
        }
        if (pWash > 0.75) {
          dm(ctx, '换手 $0.25$（多付 $0.10$）', W - pR, track1Y + 8, { size: 11.5, color: '#fca5a5', weight: 'bold', align: 'right' });
        }
        ctx.restore();
      }

      // Beat 3 (68..100%, visible at 90%): LP Cost-Minimization collapses overlap
      var pOpt = easeOutCubic(seg(u, 0.68, 0.86));
      if (pOpt > 0) {
        ctx.save();
        ctx.globalAlpha = pOpt;
        var track2Y = pT + 148;
        dm(ctx, '✅ LP 最小化 $c(u^+ + u^-)$', pL, track2Y - 22, { size: 12, color: C.spot, weight: 'bold', align: 'left' });

        var xOptNow = lerp(xStart, xEnd, pOpt);
        drawArrow(xStart, xOptNow, track2Y + 4, C.fut, 3.8);
        dm(ctx, '$u^- = 0.15$（$u^+ = 0$）', (xStart + xEnd) / 2, track2Y + 24, { size: 11.5, color: C.fut, weight: 'bold', align: 'center' });

        var bdgW = 200, bdgH = 34, bdgX = W - pR - bdgW, bdgY = track2Y - 12;
        roundRect32(ctx, bdgX, bdgY, bdgW, bdgH, 7);
        ctx.fillStyle = 'rgba(247,183,49,0.12)';
        ctx.fill();
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        dm(ctx, '$u^+ \\cdot u^- = 0$（省 $0.10$）', bdgX + bdgW / 2, bdgY + bdgH / 2, { size: 11.5, color: C.spot, weight: 'bold', align: 'center' });
        ctx.restore();
      }
      });
    });
  }

  // =========================================================================
  // Scene 34 (#w-wasserstein-socp): 搬土距离与蛋筒
  // =========================================================================
  function initWassersteinSocp(el) {
    function roundRect34(ctx, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    }

    createCinemaScene(el, '搬土距离与蛋筒', 9.0, 400, function (ctx, viewW, viewH, t, dur, st) {
      var u = clamp01(t / dur);
      var p1 = easeOutCubic(seg(u, 0.02, 0.20));
      var pAlign = easeInOutCubic(seg(u, 0.10, 0.28));
      var pBridge = easeOutCubic(seg(u, 0.34, 0.52));
      var pCone = easeOutCubic(seg(u, 0.56, 0.84));

      if (u < 0.32) {
        st.setSubtitle('任意方向搬土偏移 $\\delta$（$\\|\\delta\\|_2 \\le \\rho$）：当 $\\delta$ 对齐仓位 $x$ 时，最坏风险达到 $\\rho\\|x\\|_2$');
      } else if (u < 0.68) {
        st.setSubtitle('引入辅助变量 $t$：令 $t \\ge \\rho\\|x\\|_2$，等价于二阶锥 $\\sqrt{x_1^2 + x_2^2} \\le t/\\rho$');
      } else {
        st.setSubtitle('二阶锥约束（蛋筒）：$\\sqrt{x_1^2 + x_2^2} \\le t/\\rho$，凸优化内点法可在毫秒级全局求解');
      }

      var kfs34 = [
        { p: 0.00, cx: 360, cy: 200, zoom: 1.00 },
        { p: 0.28, cx: 360, cy: 200, zoom: 1.00 },
        { p: 0.45, cx: 745, cy: 200, zoom: 1.00 },
        { p: 0.62, cx: 745, cy: 200, zoom: 1.00 },
        { p: 0.78, cx: 1140, cy: 200, zoom: 1.00 },
        { p: 1.00, cx: 1140, cy: 200, zoom: 1.00 }
      ];

      runTrackCam(ctx, viewW, viewH, 1500, 400, kfs34, u, function (W, H) {
      // Left Panel (Beat 1, always visible): Uncertainty Circle ||delta||_2 <= rho
      var cx1 = 270, cy1 = 195, R1 = 88;
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, p1);
      dm(ctx, '① 偏移球 $\\|\\delta\\|_2 \\le \\rho$', cx1, 32, { size: 14, color: C.spot, weight: 'bold', align: 'center' });

      ctx.strokeStyle = 'rgba(226,232,240,0.55)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx1, cy1, R1, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // Position vector x (blue)
      var xAng = -0.55;
      var xEndX = cx1 + Math.cos(xAng) * (R1 * 1.25);
      var xEndY = cy1 + Math.sin(xAng) * (R1 * 1.25);
      ctx.strokeStyle = C.fut;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(cx1, cy1); ctx.lineTo(xEndX, xEndY); ctx.stroke();
      ctx.fillStyle = C.fut;
      ctx.beginPath(); ctx.arc(xEndX, xEndY, 4.5, 0, Math.PI * 2); ctx.fill();
      dm(ctx, '$x$ 仓位', xEndX + 8, xEndY - 6, { size: 13, color: C.fut, weight: 'bold', align: 'left' });

      // Perturbation vector delta (gold) sweeping to align with x
      var dAng = lerp(xAng + Math.PI * 1.15, xAng, pAlign);
      var dEndX = cx1 + Math.cos(dAng) * R1;
      var dEndY = cy1 + Math.sin(dAng) * R1;
      ctx.strokeStyle = C.spot;
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(cx1, cy1); ctx.lineTo(dEndX, dEndY); ctx.stroke();
      ctx.fillStyle = C.spot;
      ctx.beginPath(); ctx.arc(dEndX, dEndY, 4.5, 0, Math.PI * 2); ctx.fill();
      dm(ctx, '$\\delta$ 偏移', dEndX - 6, dEndY + 18, { size: 12.5, color: C.spot, weight: 'bold', align: 'center' });

      dm(ctx, '$\\delta^\\top x \\le \\rho\\|x\\|_2$', cx1, cy1 + R1 + 30, { size: 15, color: C.text, weight: 'bold', align: 'center' });
      dm(ctx, '最坏同向', cx1, cy1 + R1 + 52, { size: 12, color: C.muted, align: 'center' });
      ctx.restore();

      // Middle Bridge (Beat 2, 32..68%, visible at 55%): Auxiliary variable t
      if (pBridge > 0) {
        ctx.save();
        ctx.globalAlpha = pBridge;
        var bx = 580, bw = 310, by = 112, bh = 166;
        roundRect34(ctx, bx, by, bw, bh, 10);
        ctx.fillStyle = 'rgba(247,183,49,0.08)';
        ctx.fill();
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        dm(ctx, '② 辅助变量 $t$', bx + bw / 2, by + 28, { size: 14, color: C.spot, weight: 'bold', align: 'center' });
        dm(ctx, '$t \\ge \\rho\\|x\\|_2$', bx + bw / 2, by + 68, { size: 16, color: C.text, weight: 'bold', align: 'center' });
        dm(ctx, '等价二阶锥', bx + bw / 2, by + 104, { size: 12.5, color: C.muted, align: 'center' });
        dm(ctx, '$\\sqrt{x_1^2 + x_2^2} \\le t/\\rho$', bx + bw / 2, by + 134, { size: 14.5, color: C.put, weight: 'bold', align: 'center' });

        // Arrow from Left Circle -> Bridge
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx1 + R1 + 24, cy1); ctx.lineTo(bx - 16, cy1); ctx.stroke();
        ctx.restore();
      }

      // Right Panel (Beat 2->3, visible at 90%): 3D Second-Order Cone
      if (pCone > 0) {
        ctx.save();
        ctx.globalAlpha = pCone;
        var cx3 = 1210, cy3 = 310;
        var coneH = 190 * pCone;
        var topY = cy3 - coneH;
        var topR = 102;

        dm(ctx, '③ 二阶锥蛋筒', cx3, 32, { size: 14, color: C.put, weight: 'bold', align: 'center' });

        // Arrow from Bridge -> Cone
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(905, 195); ctx.lineTo(cx3 - topR - 22, 195); ctx.stroke();

        ctx.fillStyle = 'rgba(192,132,252,0.12)';
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx3, cy3);
        ctx.lineTo(cx3 - topR, topY);
        ctx.ellipse(cx3, topY, topR, topR * 0.34, 0, Math.PI, 0, true);
        ctx.lineTo(cx3, cy3);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = C.thresh;
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.ellipse(cx3, topY, topR, topR * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        // Vertical axis t
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cx3, cy3); ctx.lineTo(cx3, topY - 12); ctx.stroke();
        dm(ctx, '$t/\\rho$', cx3 + 10, (cy3 + topY) / 2, { size: 13, color: C.spot, weight: 'bold', align: 'left' });
        dm(ctx, '$\\sqrt{x_1^2 + x_2^2} \\le t/\\rho$', cx3, topY - topR * 0.34 - 20, { size: 14.5, color: C.text, weight: 'bold', align: 'center' });
        dm(ctx, '$x_{\\text{fut}}$', cx3 + topR + 12, cy3 - 8, { size: 13, color: C.fut, align: 'left' });
        dm(ctx, '$x_{\\text{put}}$', cx3 - topR - 12, cy3 - 8, { size: 13, color: C.put, align: 'right' });
        ctx.restore();
      }
      });
    });
  }

  // =========================================================================
  // Scene 39 (#w-hwm-drawdown-ann): 水位线与回撤
  // =========================================================================
  function initHwmDrawdownAnn(el, data) {
    var bt = (data && data.backtest_replay_real) || {};
    var nav = bt.nav_spot || [];
    if (!nav.length) {
      for (var i = 0; i < 120; i++) nav.push(1.0 + 0.08 * Math.sin(i * 0.1) - (i > 15 && i < 35 ? 0.23 : 0) + i * 0.004);
    }

    createCinemaScene(el, '水位线与回撤', 9.0, 400, function (ctx, viewW, viewH, t, dur, st) {
      var u = clamp01(t / dur);
      var pNav = easeOutCubic(seg(u, 0.0, 0.30));
      var pTrough = easeOutCubic(seg(u, 0.32, 0.50));
      var pPairs = easeOutCubic(seg(u, 0.42, 0.62));
      var pHedge = easeOutCubic(seg(u, 0.68, 0.88));

      if (u < 0.32) {
        st.setSubtitle('白色阶梯线记录历史最高水位线（HWM），绿色阴影是净值相对高点的回撤水深');
      } else if (u < 0.68) {
        st.setSubtitle('最大回撤 $-23.63\\%$ 后必须涨 $+30.94\\%$ 才能回本；跌 $50\\%$ 更需要涨 $100\\%$！');
      } else {
        st.setSubtitle('动态对冲压平回撤：全样本最大回撤从 $-23.63\\%$ 降至 $-20.31\\%$（2020 仅 $-9.28\\%$，只需 $+10.23\\%$ 回本）');
      }

      var kfs39 = [
        { p: 0.00, cx: 360, cy: 200, zoom: 1.00 },
        { p: 1.00, cx: 360, cy: 200, zoom: 1.00 }
      ];

      runCam(ctx, viewW, viewH, 720, 400, kfs39, u, function (W, H) {
      var pL = 56, pR = 32, pT = 20, pB = 40;
      var pw = W - pL - pR, ph = H - pT - pB;
      var topH = ph * 0.52;
      drawGrid(ctx, pL, pT, pw, topH, 6, 4);

      var n = nav.length;
      var yMin = 0.78, yMax = 1.68;
      function mapX(i) { return pL + (i / (n - 1)) * pw; }
      function mapY(v) { return pT + topH - ((v - yMin) / (yMax - yMin)) * topH; }

      // Y-axis equity ticks (0.8亿 .. 1.6亿)
      [0.8, 1.0, 1.2, 1.4, 1.6].forEach(function (yv) {
        var yy = mapY(yv);
        dm(ctx, yv.toFixed(1) + '亿', pL - 6, yy, { size: 10, color: C.muted, align: 'right', baseline: 'middle' });
      });
      // X-axis year ticks
      [['2018', 0], ['2020', 0.25], ['2022', 0.5], ['2024', 0.75], ['2026', 1.0]].forEach(function (yr) {
        dm(ctx, yr[0], pL + yr[1] * pw, pT + topH + 12, { size: 10, color: C.muted, align: 'center', baseline: 'middle' });
      });

      var lim = Math.max(2, Math.floor(n * Math.max(0.05, pNav)));
      var hwm = nav[0];
      var maxDdIdx = 0, maxDd = 0, peakAtMax = nav[0];

      ctx.save();
      ctx.fillStyle = 'rgba(38,166,154,0.28)';
      ctx.beginPath();
      for (var i = 0; i < lim; i++) {
        if (nav[i] > hwm) hwm = nav[i];
        var dd = (nav[i] - hwm) / hwm;
        if (dd < maxDd) { maxDd = dd; maxDdIdx = i; peakAtMax = hwm; }
        if (i === 0) ctx.moveTo(mapX(i), mapY(hwm));
        else ctx.lineTo(mapX(i), mapY(hwm));
      }
      for (var j = lim - 1; j >= 0; j--) ctx.lineTo(mapX(j), mapY(nav[j]));
      ctx.closePath();
      ctx.fill();

      hwm = nav[0];
      ctx.strokeStyle = C.thresh;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (var k = 0; k < lim; k++) {
        if (nav[k] > hwm) hwm = nav[k];
        if (k === 0) ctx.moveTo(mapX(k), mapY(hwm));
        else ctx.lineTo(mapX(k), mapY(hwm));
      }
      ctx.stroke();

      ctx.strokeStyle = C.spot;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (var m = 0; m < lim; m++) {
        if (m === 0) ctx.moveTo(mapX(m), mapY(nav[m]));
        else ctx.lineTo(mapX(m), mapY(nav[m]));
      }
      ctx.stroke();
      ctx.restore();

      if (pTrough > 0) {
        var tx = mapX(maxDdIdx);
        var tyTop = mapY(peakAtMax), tyBot = mapY(nav[maxDdIdx]);
        ctx.save();
        ctx.globalAlpha = pTrough;
        ctx.strokeStyle = C.down;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(tx, tyTop); ctx.lineTo(tx, tyBot); ctx.stroke();
        dm(ctx, '-23.63\\%', tx + 8, tyBot + 10, { size: 11, color: C.down, weight: 'bold', align: 'left', mathMode: true });

        ctx.strokeStyle = C.up;
        ctx.beginPath(); ctx.moveTo(tx + 34, tyBot); ctx.lineTo(tx + 34, tyTop); ctx.stroke();
        dm(ctx, '回本 $+30.94\\%$', tx + 34, tyTop - 14, { size: 11, color: C.up, weight: 'bold', align: 'center' });
        ctx.restore();
      }

      // Bottom-left: Drawdown vs Recovery Asymmetry pairs
      var botY = pT + topH + 34;
      var botH = ph - topH - 34;
      if (pPairs > 0) {
        ctx.fillStyle = C.down; ctx.fillRect(pL, botY - 12, 10, 8);
        dm(ctx, '回撤', pL + 14, botY - 8, { size: 10, color: C.down, align: 'left' });
        ctx.fillStyle = C.up; ctx.fillRect(pL + 52, botY - 12, 10, 8);
        dm(ctx, '回本涨幅', pL + 66, botY - 8, { size: 10, color: C.up, align: 'left' });
        var pairs = [['-10%', '+11.1%'], ['-20%', '+25.0%'], ['-30%', '+42.9%'], ['-50%', '+100%']];
        var gw = (pw * 0.50) / 4;
        for (var p = 0; p < 4; p++) {
          var gx = pL + p * gw;
          var ddFrac = [0.1, 0.2, 0.3, 0.5][p];
          var recFrac = [0.111, 0.25, 0.429, 1.0][p];
          ctx.fillStyle = C.down;
          ctx.fillRect(gx + 6, botY + botH - ddFrac * (botH - 12) * pPairs, 13, ddFrac * (botH - 12) * pPairs);
          ctx.fillStyle = C.up;
          ctx.fillRect(gx + 22, botY + botH - recFrac * (botH - 12) * pPairs, 13, recFrac * (botH - 12) * pPairs);
          dm(ctx, pairs[p][0] + '/' + pairs[p][1], gx + 20, botY + botH + 10, { size: 9.5, color: C.muted, align: 'center' });
        }
      }

      // Bottom-right (Beat 3, 90%): Dynamic Hedging Drawdown Reduction
      if (pHedge > 0) {
        var hx = pL + pw * 0.54, hw = pw * 0.46;
        ctx.save();
        ctx.globalAlpha = pHedge;
        dm(ctx, '✅ 对冲降回撤', hx, botY - 8, { size: 11.5, color: C.spot, weight: 'bold', align: 'left' });

        // Row 1: Unhedged -23.63% -> +30.94%
        dm(ctx, '裸持 $-23.63\\%$ → $+30.94\\%$', hx, botY + 18, { size: 10.5, color: C.text, align: 'left' });
        ctx.fillStyle = 'rgba(239,83,80,0.45)';
        ctx.fillRect(hx, botY + 28, hw * 0.85 * pHedge, 10);

        // Row 2: Hedged -20.31% & 2020 -9.28% -> +10.23%
        dm(ctx, '对冲 $-20.31\\%$（2020 $-9.28\\% \\to +10.23\\%$）', hx, botY + 56, { size: 10.5, color: '#5eead4', weight: 'bold', align: 'left' });
        ctx.fillStyle = C.down;
        ctx.fillRect(hx, botY + 66, hw * 0.28 * pHedge, 10);
        dm(ctx, '回本降 $2/3$', hx + hw * 0.31, botY + 71, { size: 10.5, color: C.spot, weight: 'bold', align: 'left' });
        ctx.restore();
      }
      });
    });
  }

  // =========================================================================
  // Scene 41 (#w-qlike-cliff): QLIKE 不对称悬崖
  // =========================================================================
  function initQlikeCliff(el) {
    createCinemaScene(el, 'QLIKE 不对称悬崖', 9.0, 400, function (ctx, viewW, viewH, t, dur, st) {
      var u = clamp01(t / dur);

      if (u < 0.32) {
        st.setSubtitle('QLIKE 损失 $f(r) = r - \\ln r - 1$（$r = \\text{RV}^2 / \\hat{\\sigma}^2$）：$r=1$ 完美命中，$r>1$ 低估波动率');
      } else if (u < 0.68) {
        st.setSubtitle('重罚低估、轻罚高估：高估 $50\\%$ 仅罚 $0.0721$，低估 $50\\%$（$r=4$）惩罚飙升至 $22.4\\times$！');
      } else {
        st.setSubtitle('实证对比：LoRA 平均 QLIKE $0.591$ 显著优于基准 $0.648$（$\\text{DM} = -2.06, |\\text{DM}| > 1.96 \\implies p = 0.039$）');
      }

      var kfs41 = [
        { p: 0.00, cx: 360, cy: 200, zoom: 1.00 },
        { p: 1.00, cx: 360, cy: 200, zoom: 1.00 }
      ];

      runCam(ctx, viewW, viewH, 720, 400, kfs41, u, function (W, H) {
      var pL = 52, pR = 166, pT = 28, pB = 64;
      var pw = W - pL - pR, ph = H - pT - pB;
      drawGrid(ctx, pL, pT, pw, ph, 5, 4);

      function mapX(r) { return pL + ((r - 0.3) / (4.4 - 0.3)) * pw; }
      function mapY(v) { return pT + ph - (v / 2.0) * ph; }

      var pCurve = easeOutCubic(seg(u, 0.0, 0.24));
      var pBalls = easeOutCubic(seg(u, 0.32, 0.60));
      var pBars = easeOutCubic(seg(u, 0.68, 0.88));

      // X-axis ticks & region labels
      [0.5, 1.0, 2.0, 3.0, 4.0].forEach(function (rv) {
        var rx = mapX(rv);
        dm(ctx, rv.toFixed(1), rx, pT + ph + 14, { size: 10.5, color: rv === 1.0 ? C.spot : C.muted, align: 'center', mathMode: true });
      });
      dm(ctx, '$r = \\text{RV}^2 / \\hat{\\sigma}^2$（$r>1$ 低估危险）', pL + pw / 2, pT + ph + 36, { size: 11, color: C.title, align: 'center' });

      ctx.strokeStyle = C.model;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      var N = 100, lim = Math.max(4, Math.floor(N * pCurve));
      for (var i = 0; i <= lim; i++) {
        var r = lerp(0.3, 4.4, i / N);
        var f = r - Math.log(r) - 1;
        if (i === 0) ctx.moveTo(mapX(r), mapY(f)); else ctx.lineTo(mapX(r), mapY(f));
      }
      ctx.stroke();

      dm(ctx, '$f(r) = r - \\ln r - 1$', pL + 10, pT + 14, { size: 12, color: C.model, align: 'left' });

      if (pCurve > 0.2) {
        ctx.fillStyle = C.spot;
        ctx.beginPath(); ctx.arc(mapX(1), mapY(0), 5, 0, Math.PI * 2); ctx.fill();
        dm(ctx, '$r=1$ 命中 ($0$)', mapX(1), mapY(0) - 14, { size: 10.5, color: C.spot, weight: 'bold', align: 'center' });
      }

      var balls = [
        { r: 0.6667, val: 0.0721, mult: '高估 50%', col: C.fut, at: 0.0, dy: -28 },
        { r: 2.0, val: 0.3069, mult: '$4.3\\times$', col: C.spot, at: 0.33, dy: -26 },
        { r: 4.0, val: 1.6137, mult: '$22.4\\times$！', col: C.up, at: 0.66, dy: -26 }
      ];
      for (var b = 0; b < 3; b++) {
        var bp = clamp01((pBalls - balls[b].at) / 0.34);
        if (bp <= 0) continue;
        var bx = mapX(balls[b].r), by = mapY(balls[b].val * bp);
        ctx.fillStyle = balls[b].col;
        ctx.beginPath(); ctx.arc(bx, by, 5.5, 0, Math.PI * 2); ctx.fill();
        dm(ctx, (balls[b].val * bp).toFixed(4), bx, by - 12, { size: 10.5, color: balls[b].col, weight: 'bold', align: 'center', mathMode: true });
        if (bp > 0.7) {
          dm(ctx, balls[b].mult, bx, by + balls[b].dy, { size: 11, color: balls[b].col, weight: 'bold', align: 'center' });
        }
      }

      if (pBars > 0) {
        var rx0 = W - 144, ry0 = pT + ph;
        ctx.save();
        ctx.globalAlpha = pBars;
        var h1 = (0.591 / 0.8) * (ph * 0.50) * pBars;
        var h2 = (0.648 / 0.8) * (ph * 0.50) * pBars;
        ctx.fillStyle = C.model;
        ctx.fillRect(rx0 + 8, ry0 - h1, 28, h1);
        ctx.fillStyle = C.muted;
        ctx.fillRect(rx0 + 54, ry0 - h2, 28, h2);

        dm(ctx, '0.591', rx0 + 22, ry0 - h1 - 12, { size: 11, color: C.text, weight: 'bold', align: 'center', mathMode: true });
        dm(ctx, '0.648', rx0 + 68, ry0 - h2 - 12, { size: 11, color: C.text, weight: 'bold', align: 'center', mathMode: true });
        dm(ctx, 'LoRA', rx0 + 22, ry0 + 14, { size: 10.5, color: C.text, align: 'center' });
        dm(ctx, '基准', rx0 + 68, ry0 + 14, { size: 10.5, color: C.muted, align: 'center' });
        dm(ctx, '$\\text{DM} = -2.06$', rx0 + 45, pT + 18, { size: 11.5, color: C.spot, weight: 'bold', align: 'center' });
        dm(ctx, '$p = 0.039 < 0.05$', rx0 + 45, pT + 38, { size: 10.5, color: '#5eead4', weight: 'bold', align: 'center' });
        ctx.restore();
      }
      });
    });
  }

  // =========================================================================
  // Scene 45 (#w-plateau-capacity): 参数高原与容量
  // =========================================================================
  function initPlateauCapacity(el, data) {
    var bt = (data && data.backtest_replay_real) || {};
    var margin = bt.margin_pct || [];
    if (!margin.length) {
      for (var i = 0; i < 120; i++) margin.push(0.5 + (i === 25 || i === 55 || i === 95 ? 8.5 : 0.4));
    }

    createCinemaScene(el, '参数高原与容量', 9.0, 400, function (ctx, viewW, viewH, t, dur, st) {
      var u = clamp01(t / dur);
      var pPlat = easeOutCubic(seg(u, 0.0, 0.30));
      var pCap = easeOutCubic(seg(u, 0.32, 0.64));
      var pZero = easeOutCubic(seg(u, 0.68, 0.88));

      if (u < 0.32) {
        st.setSubtitle('参数稳健性：超参数在 $\\pm 20\\%$ 联合扰动下形成平坦高原，夏普稳居 $0.576$–$0.614$');
      } else if (u < 0.68) {
        st.setSubtitle('资金容量检验：保证金峰值 $11.46\\%$（远低于 $30\\%$ 红线），日均成交占比峰值 $2.86\\%$（远低于 $10\\%$ 上限）');
      } else {
        st.setSubtitle('$1.00$ 亿元规模实盘模拟 $1,995$ 日：$0$ 次保证金违约，可从容容纳 $3.5$ 亿–$9.6$ 亿资金！');
      }

      var kfs45 = [
        { p: 0.00, cx: 360, cy: 200, zoom: 1.00 },
        { p: 1.00, cx: 360, cy: 200, zoom: 1.00 }
      ];

      runCam(ctx, viewW, viewH, 720, 400, kfs45, u, function (W, H) {

      // Left: Parameter Plateau (with SR y-axis ticks & perturbation x-axis)
      var lx0 = 56, lw = W * 0.33, ly0 = 46, lh = H - 124;
      drawGrid(ctx, lx0, ly0, lw, lh, 4, 3);
      dm(ctx, '① 超参数扰动高原', lx0 + lw / 2, ly0 - 16, { size: 12, color: C.text, weight: 'bold', align: 'center' });
      [0.40, 0.50, 0.60, 0.70].forEach(function (sv) {
        var sy = ly0 + lh - ((sv - 0.40) / 0.30) * lh;
        dm(ctx, sv.toFixed(2), lx0 - 6, sy, { size: 10, color: C.muted, align: 'right', mathMode: true });
      });
      dm(ctx, 'SR', lx0 - 28, ly0 + 10, { size: 10, color: C.title, align: 'right', mathMode: true });

      if (pPlat > 0) {
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 3;
        ctx.beginPath();
        var pts = 40, lim = Math.max(2, Math.floor(pts * pPlat));
        for (var i = 0; i <= lim; i++) {
          var uu = i / pts;
          var x = lx0 + uu * lw;
          var sh = 0.6137 - 0.037 * Math.pow(Math.abs(uu - 0.5) * 2, 2.2);
          var y = ly0 + lh - ((sh - 0.40) / 0.30) * lh;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        dm(ctx, '$-20\\%$', lx0, ly0 + lh + 14, { size: 10.5, color: C.muted, align: 'left' });
        dm(ctx, '$0\\%$', lx0 + lw / 2, ly0 + lh + 14, { size: 10.5, color: C.spot, align: 'center' });
        dm(ctx, '$+20\\%$', lx0 + lw, ly0 + lh + 14, { size: 10.5, color: C.muted, align: 'right' });
        dm(ctx, '扰动幅度 $\\pm 20\\%$', lx0 + lw / 2, ly0 + lh + 32, { size: 10.5, color: C.title, align: 'center' });
        dm(ctx, '$\\text{SR } 0.576\\text{–}0.614$', lx0 + lw / 2, ly0 + 20, { size: 11.5, color: C.spot, weight: 'bold', align: 'center' });
      }

      // Middle & Right: Margin & ADV Capacity
      if (pCap > 0) {
        var rx0 = W * 0.46, rw = W - rx0 - 28;
        var tank1W = rw * 0.56, tank2W = rw * 0.34;
        var ty0 = 46, th = H - 124;

        ctx.save();
        ctx.globalAlpha = pCap;
        dm(ctx, '② 保证金占用率', rx0 + tank1W / 2, ty0 - 16, { size: 12, color: C.fut, weight: 'bold', align: 'center' });
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.strokeRect(rx0, ty0, tank1W, th);

        // Red 30% margin limit line
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = C.up;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(rx0, ty0 + 8); ctx.lineTo(rx0 + tank1W, ty0 + 8); ctx.stroke();
        ctx.setLineDash([]);
        dm(ctx, '$30\\%$ 保证金红线', rx0 + 6, ty0 + 22, { size: 10.5, color: C.up, weight: 'bold', align: 'left' });

        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        var mLim = Math.floor(margin.length * pCap);
        for (var m = 0; m < mLim; m++) {
          var mx = rx0 + (m / (margin.length - 1)) * tank1W;
          var my = ty0 + th - (Math.min(margin[m], 30) / 30) * (th - 8);
          if (m === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
        }
        ctx.stroke();
        dm(ctx, '峰值 $11.46\\%$ · 均值 $0.76\\%$', rx0 + tank1W / 2, ty0 + 44, { size: 10.5, color: C.fut, weight: 'bold', align: 'center' });
        dm(ctx, '2018', rx0, ty0 + th + 14, { size: 10, color: C.muted, align: 'left' });
        dm(ctx, '2022', rx0 + tank1W / 2, ty0 + th + 14, { size: 10, color: C.muted, align: 'center' });
        dm(ctx, '2026', rx0 + tank1W, ty0 + th + 14, { size: 10, color: C.muted, align: 'right' });

        // Right: ADV = 日均成交额占比
        var tx2 = rx0 + tank1W + 18;
        dm(ctx, '③ ADV=日均成交额', tx2 + tank2W / 2, ty0 - 16, { size: 11.5, color: C.put, weight: 'bold', align: 'center' });
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.strokeRect(tx2, ty0, tank2W, th);

        // Red 10% liquidity limit line at top
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = C.up;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(tx2, ty0 + 8); ctx.lineTo(tx2 + tank2W, ty0 + 8); ctx.stroke();
        ctx.setLineDash([]);
        dm(ctx, '$10\\%$ 流动性红线', tx2 + tank2W / 2, ty0 + 22, { size: 10, color: C.up, weight: 'bold', align: 'center' });

        var advH = (2.86 / 10) * (th - 8) * pCap;
        ctx.fillStyle = 'rgba(192,132,252,0.55)';
        ctx.fillRect(tx2 + 10, ty0 + th - advH, tank2W - 20, advH);
        dm(ctx, '$2.86\\%$ ≪ $10\\%$', tx2 + tank2W / 2, ty0 + th - advH - 14, { size: 11, color: C.put, weight: 'bold', align: 'center' });
        dm(ctx, '可容 $3.5$亿~$9.6$亿', tx2 + tank2W / 2, ty0 + th + 14, { size: 10.5, color: C.spot, weight: 'bold', align: 'center' });
        ctx.restore();
      }

      if (pZero > 0) {
        ctx.save();
        ctx.globalAlpha = pZero;
        dm(ctx, '✅ $1$ 亿 $1,995$ 日 · $0$ 违约 · 容量 $3.5$–$9.6$ 亿', W / 2, H - 18, { size: 12, color: C.model, weight: 'bold', align: 'center' });
        ctx.restore();
      }
      });
    });
  }

  global.initWidgetsExtraCh2Ch5 = function (data) {
    var d = data || global.ATLAS_DATA || {};
    initT5NormWash(document.getElementById('w-t5-norm-wash'));
    initMarginL1Poly(document.getElementById('w-margin-l1-poly'));
    initWassersteinSocp(document.getElementById('w-wasserstein-socp'));
    initHwmDrawdownAnn(document.getElementById('w-hwm-drawdown-ann'), d);
    initQlikeCliff(document.getElementById('w-qlike-cliff'));
    initPlateauCapacity(document.getElementById('w-plateau-capacity'), d);
  };
})(typeof window !== 'undefined' ? window : this);
