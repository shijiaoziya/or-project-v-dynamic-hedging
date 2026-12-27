/**
 * Documentary Interactive HTML5 Canvas Widgets for Chapters 0 - 1
 * Exposes: window.initWidgetsCh0Ch1(data)
 *
 * Scenes (Document Order):
 *  - Scene 02 (#w-etf-treemap)      : 两只篮子的成分 (with whitelisted Year 2018-2026 slider)
 *  - Scene 03 (#w-exdiv-tr)         : 除息日的假暴跌
 *  - Scene 04 (#w-logret-add)       : 对数收益可相加
 *  - Scene 08 (#w-mtm-put-lab)      : 会弯的保护线
 *  - Scene 09 (#w-bs-iv-solver)     : 反解隐含波动率
 *  - Scene 11 (#w-orderbook-impact) : 盘口滑点与冲击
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
      '.cinema-ghost-btn:hover{opacity:1;background:rgba(30,41,59,0.85);}',
      '.cinema-slider{position:absolute;left:48px;right:84px;bottom:10px;height:14px;margin:0;padding:0;-webkit-appearance:none;appearance:none;background:transparent;cursor:pointer;z-index:5;}',
      '.cinema-slider:focus{outline:none;}',
      '.cinema-slider::-webkit-slider-runnable-track{height:2px;background:rgba(148,163,184,0.35);border-radius:1px;}',
      '.cinema-slider::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:12px;height:12px;border-radius:50%;background:#f7b731;margin-top:-5px;border:none;box-shadow:0 0 8px rgba(247,183,49,0.6);}',
      '.cinema-slider::-moz-range-track{height:2px;background:rgba(148,163,184,0.35);border-radius:1px;}',
      '.cinema-slider::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:#f7b731;border:none;box-shadow:0 0 8px rgba(247,183,49,0.6);}',
      '.cinema-slider-yr{position:absolute;right:32px;bottom:8px;font:600 11.5px ' + FONT_MONO + ';color:#f7b731;z-index:5;pointer-events:none;}'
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

  function applyCamSafe(ctx, w, h, worldW, worldH, keyframes, p) {
    if (typeof global.applyCamera === 'function') {
      return global.applyCamera(ctx, w, h, worldW, worldH, keyframes, p);
    }
    var safeW = Math.max(1, w - 24);
    var safeH = Math.max(1, h - 24);
    var scale = Math.min(safeW / Math.max(1, worldW), safeH / Math.max(1, worldH));
    return {
      cx: worldW * 0.5,
      cy: worldH * 0.5,
      zoom: 1.0,
      scale: scale,
      apply: function (c) {
        c.save();
        c.translate(w * 0.5, h * 0.5);
        c.scale(scale, scale);
        c.translate(-worldW * 0.5, -worldH * 0.5);
      },
      reset: function (c) { c.restore(); }
    };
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

  function normCdf(x) {
    var a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741;
    var a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
    var sign = x < 0 ? -1 : 1;
    var z = Math.abs(x) / Math.SQRT2;
    var t = 1.0 / (1.0 + p * z);
    var y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-z * z);
    return 0.5 * (1.0 + sign * y);
  }
  function normPdf(x) { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI); }
  function bsPut(spot, strike, rate, vol, t) {
    var safeT = Math.max(t, 1e-6);
    var sqrtT = Math.sqrt(safeT);
    var d1 = (Math.log(spot / strike) + (rate + 0.5 * vol * vol) * safeT) / (vol * sqrtT);
    var d2 = d1 - vol * sqrtT;
    var price = strike * Math.exp(-rate * safeT) * normCdf(-d2) - spot * normCdf(-d1);
    var delta = normCdf(d1) - 1;
    var gamma = normPdf(d1) / (spot * vol * sqrtT);
    var thetaYear = -(spot * normPdf(d1) * vol) / (2 * sqrtT) + rate * strike * Math.exp(-rate * safeT) * normCdf(-d2);
    return { price: price, delta: delta, gamma: gamma, thetaDay: thetaYear / 252 };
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
          (cfg.extraHtml || '') +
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
    return {
      stage: stage,
      box: box,
      canvas: canvas,
      state: state,
      render: render,
      pause: pausePlay,
      replay: function () { startPlay(true); }
    };
  }

  // =========================================================================
  // Scene 02: #w-etf-treemap · 两只篮子的成分 (with Year 2018-2026 slider)
  // =========================================================================
  function squarifyLayout(items, x, y, w, h) {
    var sorted = items.slice().sort(function (a, b) { return b.weight_pct - a.weight_pct; });
    var totalW = 0;
    for (var i = 0; i < sorted.length; i++) totalW += Math.max(sorted[i].weight_pct, 0.05);
    var totalArea = w * h;
    var nodes = sorted.map(function (it) {
      return { item: it, area: (Math.max(it.weight_pct, 0.05) / totalW) * totalArea };
    });
    var rects = [];
    function worstRatio(row, side) {
      if (!row.length || side <= 0) return Infinity;
      var sum = 0, maxA = 0, minA = Infinity;
      for (var k = 0; k < row.length; k++) {
        sum += row[k].area;
        if (row[k].area > maxA) maxA = row[k].area;
        if (row[k].area < minA) minA = row[k].area;
      }
      var s2 = sum * sum, l2 = side * side;
      return Math.max((l2 * maxA) / s2, s2 / (l2 * minA));
    }
    function layoutRow(row, rx, ry, rw, rh) {
      var sum = 0;
      for (var k = 0; k < row.length; k++) sum += row[k].area;
      if (rw >= rh) {
        var colW = rh > 0 ? sum / rh : 0, cy = ry;
        for (var k2 = 0; k2 < row.length; k2++) {
          var ch = colW > 0 ? row[k2].area / colW : 0;
          rects.push({ item: row[k2].item, x: rx, y: cy, w: colW, h: ch });
          cy += ch;
        }
        return { x: rx + colW, y: ry, w: rw - colW, h: rh };
      } else {
        var rowH = rw > 0 ? sum / rw : 0, cx = rx;
        for (var k3 = 0; k3 < row.length; k3++) {
          var cw = rowH > 0 ? row[k3].area / rowH : 0;
          rects.push({ item: row[k3].item, x: cx, y: ry, w: cw, h: rowH });
          cx += cw;
        }
        return { x: rx, y: ry + rowH, w: rw, h: rh - rowH };
      }
    }
    var rx = x, ry = y, rw = w, rh = h, row = [];
    for (var idx = 0; idx < nodes.length; idx++) {
      var cand = nodes[idx], side = Math.min(rw, rh);
      if (!row.length) row.push(cand);
      else if (worstRatio(row.concat([cand]), side) <= worstRatio(row, side)) row.push(cand);
      else {
        var rem = layoutRow(row, rx, ry, rw, rh);
        rx = rem.x; ry = rem.y; rw = rem.w; rh = rem.h;
        row = [cand];
      }
    }
    if (row.length) layoutRow(row, rx, ry, rw, rh);
    return rects;
  }

  function initEtfTreemap(el, etfData) {
    if (!el || !etfData || !etfData['510880']) return;
    var years = etfData['510880'].years || ['2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026'];
    var manualYearIdx = null;
    var cacheRects = {};

    function getYearRects(yr, x, y, w, h) {
      var key = yr + ':' + Math.round(w) + 'x' + Math.round(h);
      if (cacheRects[key]) return cacheRects[key];
      var snap = etfData['510880'].snapshots[yr];
      var added = {};
      (snap.added || []).forEach(function (a) { added[a.ticker] = true; });
      var list = squarifyLayout(snap.constituents, x, y, w, h);
      var map = {};
      list.forEach(function (r) {
        r.isNew = !!added[r.item.ticker];
        map[r.item.ticker] = r;
      });
      cacheRects[key] = { list: list, map: map, snap: snap };
      return cacheRects[key];
    }

    var SECTOR_PALETTE = [
      { key: 'bank', label: '银行金融', color: '#f7b731', rgb: '247, 183, 49' },
      { key: 'coal', label: '煤炭能源', color: '#22d3ee', rgb: '34, 211, 238' },
      { key: 'trans', label: '交运公用', color: '#60a5fa', rgb: '96, 165, 250' },
      { key: 'mach', label: '机械建筑', color: '#c084fc', rgb: '192, 132, 252' },
      { key: 'cons', label: '消费医药', color: '#34d399', rgb: '52, 211, 153' },
      { key: 'tech', label: '科技半导体', color: '#fb7185', rgb: '251, 113, 133' }
    ];

    function mapSectorStyle(rawSector) {
      if (rawSector === '银行' || rawSector === '非银金融') return SECTOR_PALETTE[0];
      if (rawSector === '煤炭' || rawSector === '石油石化') return SECTOR_PALETTE[1];
      if (rawSector === '交运航运' || rawSector === '公用事业') return SECTOR_PALETTE[2];
      if (rawSector === '建筑地产' || rawSector === '机械制造' || rawSector === '化工建材') return SECTOR_PALETTE[3];
      if (rawSector === '消费医药') return SECTOR_PALETTE[4];
      return SECTOR_PALETTE[5];
    }

    var compRows = [
      { name: '银行金融', s880: 38.87, s050: 31.87, hi: false, color: SECTOR_PALETTE[0].color },
      { name: '交运公用基建', s880: 30.32, s050: 5.55, hi: false, color: SECTOR_PALETTE[2].color },
      { name: '煤炭能源石化', s880: 18.67, s050: 6.24, hi: false, color: SECTOR_PALETTE[1].color },
      { name: '科技半导体', s880: 0.00, s050: 21.01, hi: true, color: SECTOR_PALETTE[5].color },
      { name: '消费医药', s880: 5.98, s050: 20.13, hi: false, color: SECTOR_PALETTE[4].color },
      { name: '机械建筑及其他', s880: 6.16, s050: 15.20, hi: false, color: SECTOR_PALETTE[3].color }
    ];

    var idx2019 = Math.max(0, years.indexOf('2019'));
    var idx2025 = years.indexOf('2025') >= 0 ? years.indexOf('2025') : years.length - 1;

    var ctrl = createCinemaScene(el, {
      sceneNum: 2,
      title: '两只篮子的成分',
      height: 390,
      duration: 8.5,
      extraHtml: '<input class="cinema-slider" type="range" min="0" max="' + (years.length - 1) + '" value="' + idx2019 + '" aria-label="年份"><span class="cinema-slider-yr">2019</span>',
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var worldW = 760, worldH = 390;
        var p = clamp(t / dur, 0, 1);
        var isManual = manualYearIdx !== null;
        var yrFloat = isManual
          ? manualYearIdx
          : lerp(idx2019, idx2025, seg(t, 1.5, 4.4, easeInOutCubic));
        var idx0 = Math.floor(yrFloat);
        var idx1 = Math.min(idx0 + 1, years.length - 1);
        var frac = yrFloat - idx0;
        var curYrStr = years[Math.round(yrFloat)];

        var dockProg = isManual ? 0 : seg(t, 4.6, 6.0, easeInOutCubic);
        var barsAlpha = isManual ? 0 : seg(t, 5.2, 6.2, easeOutCubic);
        var focusStage = isManual ? 0 : seg(t, 6.4, 7.6, easeOutCubic);

        if (!isManual && slider) slider.value = String(Math.round(yrFloat));
        if (yrLabel) yrLabel.textContent = p > 0.58 && !isManual ? '2026' : curYrStr;

        if (isManual) {
          setSubSafe(stage, '已切换至 $' + years[manualYearIdx] + '$ 年 510880 上证红利行业权重');
        } else if (t < 1.8) {
          setSubSafe(stage, '$2019$ 年 510880 上证红利：银行金融（金）与机械建筑（紫）占主导');
        } else if (t < 4.6) {
          setSubSafe(stage, '$2019 \\to 2025$ 年新陈代谢：煤炭（青）与交运（蓝）扩张，建筑收缩');
        } else if (t < 6.8) {
          setSubSafe(stage, '树图左泊并对比 510050：红利科技 $0.00\\%$ vs 上证50 $21.01\\%$');
        } else {
          setSubSafe(stage, '传统红利合计 $87.86\\%$ vs $41.14\\%$：必须跨篮对冲');
        }

        var camKfs = [{ p: 0.00, cx: 380, cy: 195, zoom: 1.00 }, { p: 1.00, cx: 380, cy: 195, zoom: 1.00 }];
        var cam = applyCamSafe(ctx, w, h, worldW, worldH, camKfs, p);
        cam.apply(ctx);

        // Compact 6-sector legend always visible at top-right
        var lx = 230;
        ctx.font = '500 10px ' + FONT_SANS;
        ctx.textAlign = 'left';
        for (var lj = 0; lj < SECTOR_PALETTE.length; lj++) {
          var itemL = SECTOR_PALETTE[lj];
          ctx.fillStyle = itemL.color;
          roundRect(ctx, lx, 22, 8, 8, 2);
          ctx.fill();
          ctx.fillStyle = C.text;
          ctx.fillText(itemL.label, lx + 11, 30);
          lx += 13 + ctx.measureText(itemL.label).width + 8;
        }

        ctx.fillStyle = C.spot;
        ctx.font = '600 12.5px ' + FONT_MONO;
        ctx.textAlign = 'left';
        ctx.fillText('510880 · ' + curYrStr, 24, 31);

        // Left/Center Treemap using tweenTransform shrink-and-dock
        var drawTree = function (c, rect) {
          var r0 = getYearRects(years[idx0], rect.x, rect.y, rect.w, rect.h);
          var r1 = getYearRects(years[idx1], rect.x, rect.y, rect.w, rect.h);
          for (var i = 0; i < r1.list.length; i++) {
            var t1 = r1.list[i];
            var t0 = r0.map[t1.item.ticker];
            var rx = t0 ? lerp(t0.x, t1.x, frac) : t1.x;
            var ry = t0 ? lerp(t0.y, t1.y, frac) : t1.y;
            var rw = t0 ? lerp(t0.w, t1.w, frac) : t1.w * frac;
            var rh = t0 ? lerp(t0.h, t1.h, frac) : t1.h * frac;
            if (rw < 2 || rh < 2) continue;

            var pad = 1.2;
            var x = rx + pad, y = ry + pad, bw = Math.max(0, rw - pad * 2), bh = Math.max(0, rh - pad * 2);
            var secStyle = mapSectorStyle(t1.item.sector);
            var wNorm = clamp(t1.item.weight_pct / 5.5, 0.22, 0.90);
            c.fillStyle = 'rgba(' + secStyle.rgb + ', ' + (0.18 + wNorm * 0.36).toFixed(2) + ')';
            roundRect(c, x, y, bw, bh, 3);
            c.fill();

            c.strokeStyle = (t1.isNew && frac > 0.25) ? '#ffffff' : 'rgba(' + secStyle.rgb + ', 0.55)';
            c.lineWidth = (t1.isNew && frac > 0.25) ? 1.5 : 0.8;
            c.stroke();

            if (bw > 34 && bh > 20) {
              c.fillStyle = C.text;
              c.font = '500 9.5px ' + FONT_SANS;
              c.textAlign = 'left';
              c.fillText(t1.item.name.slice(0, 4), x + 3, y + 12);
              if (bh > 29) {
                c.fillStyle = secStyle.color;
                c.font = '600 9.5px ' + FONT_MONO;
                c.fillText(t1.item.weight_pct.toFixed(1) + '%', x + 3, y + 23);
              }
            }
          }
        };

        var fromRect = { x: 24, y: 46, w: 712, h: 306 };
        var toRect = { x: 24, y: 54, w: 320, h: 294 };
        if (typeof global.tweenTransform === 'function') {
          global.tweenTransform(ctx, dockProg, fromRect, toRect, drawTree);
        } else {
          var eDock = easeInOutCubic(dockProg);
          drawTree(ctx, {
            x: lerp(fromRect.x, toRect.x, eDock),
            y: lerp(fromRect.y, toRect.y, eDock),
            w: lerp(fromRect.w, toRect.w, eDock),
            h: lerp(fromRect.h, toRect.h, eDock)
          });
        }

        // Right Zone: 510880 vs 510050 Sector Bars (glide in after treemap docks left)
        if (barsAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = barsAlpha;
          var rLeft = 368, rW = 368;
          var labelW = 98;
          var midX = rLeft + labelW + (rW - labelW) * 0.50;
          var barMax = (rW - labelW) * 0.34;

          ctx.fillStyle = C.spot;
          ctx.font = '600 11px ' + FONT_SANS;
          ctx.textAlign = 'right';
          ctx.fillText('510880 红利', midX - 10, 48);
          ctx.fillStyle = C.ref50;
          ctx.textAlign = 'left';
          ctx.fillText('510050 上证50', midX + 10, 48);

          var rowH = 46;
          for (var j = 0; j < compRows.length; j++) {
            var row = compRows[j];
            var ry = 60 + j * rowH;
            var dim = focusStage > 0.1 && !row.hi && j > 2 ? lerp(1, 0.35, focusStage) : 1;

            ctx.save();
            ctx.globalAlpha = barsAlpha * dim;
            ctx.fillStyle = row.color;
            roundRect(ctx, rLeft, ry + rowH * 0.5 - 4, 7, 7, 2);
            ctx.fill();

            ctx.fillStyle = row.hi ? '#ffffff' : C.text;
            ctx.font = (row.hi ? '600 ' : '400 ') + '10.5px ' + FONT_SANS;
            ctx.textAlign = 'left';
            ctx.fillText(row.name.slice(0, 6), rLeft + 11, ry + rowH * 0.55);

            var w880 = (row.s880 / 42) * barMax;
            ctx.fillStyle = row.color;
            roundRect(ctx, midX - 10 - w880, ry + 7, w880, rowH - 16, 3);
            ctx.fill();
            ctx.fillStyle = row.color;
            ctx.font = '600 9.5px ' + FONT_MONO;
            ctx.textAlign = 'right';
            ctx.fillText(row.s880.toFixed(1) + '%', midX - 14 - w880, ry + rowH * 0.55);

            var w050 = (row.s050 / 42) * barMax;
            ctx.fillStyle = row.hi ? row.color : 'rgba(125, 211, 252, 0.72)';
            roundRect(ctx, midX + 10, ry + 7, w050, rowH - 16, 3);
            ctx.fill();
            ctx.fillStyle = row.hi ? row.color : C.ref50;
            ctx.textAlign = 'left';
            ctx.fillText(row.s050.toFixed(1) + '%', midX + 14 + w050, ry + rowH * 0.55);
            ctx.restore();
          }

          drawMathSafe(ctx, '\\text{传统红利 } 87.86\\%\\ \\text{vs}\\ 41.14\\%', rLeft + rW, 364, {
            size: 11.5, color: C.spot, align: 'right', mathMode: true
          });
          ctx.restore();
        }

        cam.reset(ctx);
      }
    });

    var slider = ctrl.box.querySelector('.cinema-slider');
    var yrLabel = ctrl.box.querySelector('.cinema-slider-yr');
    if (slider) {
      slider.addEventListener('input', function () {
        manualYearIdx = parseInt(slider.value, 10);
        ctrl.pause();
        ctrl.render();
      });
      ctrl.box.querySelector('.cinema-ghost-btn').addEventListener('click', function () {
        if (!ctrl.state.playing) manualYearIdx = null;
      });
    }
  }

  // =========================================================================
  // Scene 03: #w-exdiv-tr · 除息日的假暴跌
  // =========================================================================
  function initExdivTr(el, exdivData) {
    if (!el || !exdivData || !exdivData.unit_nav) return;
    var rawUnit = exdivData.unit_nav;
    var rawTr = exdivData.nav;
    var u0 = rawUnit[0] || 1;
    var n0 = rawTr[0] || 1;
    var unitNav = rawUnit.map(function (v) { return v / u0; });
    var trNav = rawTr.map(function (v) { return v / n0; });
    var exIdx = exdivData.exdiv_idx || 17;
    var N = unitNav.length;
    var minV = 0.88, maxV = 1.02;

    createCinemaScene(el, {
      sceneNum: 3,
      title: '除息日的假暴跌',
      height: 380,
      duration: 7.5,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (t < 2.0) setSubSafe(stage, '两条曲线起点同归一至 $1.000$（2020-12-23），除息前走势几乎重合');
        else if (t < 3.5) setSubSafe(stage, '除息日裸价骤降 $-4.57\\%$（假暴跌），看似亏损实为现金分红除权');
        else if (t < 5.5) setSubSafe(stage, '还原分红再投资后，全收益净值 $N_t$ 当日微涨 $+0.59\\%$，稳居价格净值上方');
        else setSubSafe(stage, '全收益净值最终高出价格净值 $+5.16\\%$ 除息缺口：回测必须使用全收益净值');

        var worldW = 760, worldH = 380;
        var p = clamp(t / dur, 0, 1);
        var padL = 52, padR = 36, padT = 30, padB = 34;
        var plotW = worldW - padL - padR;
        var plotH = worldH - padT - padB;

        function xOf(i) { return padL + (i / (N - 1)) * plotW; }
        function yOf(v) { return padT + (1 - (v - minV) / (maxV - minV)) * plotH; }
        var exX = xOf(exIdx);

        var camKfs = [
          { p: 0.00, cx: 380, cy: 190, zoom: 1.00 },
          { p: 0.22, cx: exX + 10, cy: yOf(0.968), zoom: 1.42 },
          { p: 0.68, cx: exX + 20, cy: yOf(0.968), zoom: 1.42 },
          { p: 0.86, cx: 380, cy: 190, zoom: 1.00 }
        ];
        var cam = applyCamSafe(ctx, w, h, worldW, worldH, camKfs, p);
        cam.apply(ctx);

        var shakeX = 0, shakeY = 0;
        if (t >= 2.10 && t <= 2.22) {
          var sAmp = Math.sin(((t - 2.10) / 0.12) * Math.PI) * 3.5;
          shakeX = sAmp * Math.cos(t * 140);
          shakeY = sAmp * Math.sin(t * 170);
        }
        ctx.save();
        ctx.translate(shakeX, shakeY);

        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        ctx.font = '10.5px ' + FONT_MONO;
        ctx.textAlign = 'right';
        for (var gv = 0.90; gv <= 1.005; gv += 0.02) {
          var gy = yOf(gv);
          ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(worldW - padR, gy); ctx.stroke();
          ctx.fillStyle = C.muted;
          ctx.fillText(gv.toFixed(2), padL - 8, gy + 3);
        }

        ctx.fillStyle = C.muted;
        ctx.font = '10px ' + FONT_MONO;
        ctx.textAlign = 'left';
        ctx.fillText('2020-12-23 = 1.000', padL, worldH - 12);

        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath(); ctx.moveTo(exX, padT); ctx.lineTo(exX, worldH - padB); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = C.muted;
        ctx.font = '10.5px ' + FONT_MONO;
        ctx.textAlign = 'center';
        ctx.fillText('2021-01-18 除息日', exX, worldH - 12);

        var pUnitPre = seg(t, 0.2, 2.0, function (v) { return v; });
        var pUnitPost = seg(t, 2.1, 3.3, function (v) { return v; });
        var unitMaxIdx = t < 2.0 ? Math.floor(pUnitPre * (exIdx - 1)) : Math.floor(lerp(exIdx - 1, N - 1, pUnitPost));

        if (unitMaxIdx >= 1) {
          ctx.strokeStyle = 'rgba(226,232,240,0.65)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (var i = 0; i <= unitMaxIdx; i++) {
            var ux = xOf(i), uy = yOf(unitNav[i]);
            if (i === 0) ctx.moveTo(ux, uy); else ctx.lineTo(ux, uy);
          }
          ctx.stroke();
        }

        if (t >= 2.15) {
          ctx.save();
          ctx.globalAlpha = seg(t, 2.15, 2.6, easeOutCubic);
          var dropY = yOf(unitNav[exIdx]);
          ctx.fillStyle = C.down;
          ctx.beginPath();
          ctx.arc(exX, dropY, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '700 12.5px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.fillText('-4.57% (假)', exX, dropY + 24);
          ctx.restore();
        }

        var pTr = seg(t, 3.5, 5.4, function (v) { return v; });
        var trMaxIdx = Math.floor(pTr * (N - 1));
        if (trMaxIdx >= 1) {
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          for (var j = 0; j <= trMaxIdx; j++) {
            var tx = xOf(j), ty = yOf(trNav[j]);
            if (j === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
          }
          ctx.stroke();
        }

        if (trMaxIdx >= exIdx) {
          var trExY = yOf(trNav[exIdx]);
          ctx.fillStyle = C.up;
          ctx.beginPath();
          ctx.arc(exX, trExY, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '700 12.5px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.fillText('+0.59% (真)', exX, trExY - 14);
        }

        var pGap = seg(t, 5.5, 6.8, easeOutCubic);
        if (pGap > 0.01) {
          var endX = xOf(N - 1);
          var yU = yOf(unitNav[N - 1]);
          var yT = yOf(trNav[N - 1]);
          ctx.save();
          ctx.globalAlpha = pGap;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(endX - 6, yT); ctx.lineTo(endX - 6, yU);
          ctx.moveTo(endX - 10, yT); ctx.lineTo(endX - 2, yT);
          ctx.moveTo(endX - 10, yU); ctx.lineTo(endX - 2, yU);
          ctx.stroke();

          ctx.fillStyle = C.spot;
          ctx.font = '700 12.5px ' + FONT_MONO;
          ctx.textAlign = 'right';
          ctx.fillText('+5.16% 除息缺口', endX - 14, (yU + yT) * 0.5 + 4);
          ctx.restore();

          var coinP = seg(t, 5.6, 6.7, easeInOutCubic);
          if (coinP > 0 && coinP < 1) {
            var cx = lerp(exX, exX + 36, coinP);
            var cy = lerp(yOf(unitNav[exIdx - 1]), yOf(trNav[exIdx]), coinP);
            ctx.fillStyle = C.spot;
            ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
          }
        }

        ctx.restore();
        cam.reset(ctx);

        // Screen-space Legend AFTER cam.reset(ctx) so it NEVER disappears
        ctx.fillStyle = 'rgba(11, 15, 25, 0.72)';
        roundRect(ctx, 14, 8, 198, 22, 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(226,232,240,0.80)';
        ctx.fillRect(22, 18, 14, 2.5);
        ctx.font = '600 11px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('价格净值', 40, 22);
        ctx.fillStyle = C.spot;
        ctx.fillRect(104, 18, 14, 2.5);
        ctx.fillText('全收益净值', 122, 22);
      }
    });
  }

  // =========================================================================
  // Scene 04: #w-logret-add · 对数收益可相加
  // =========================================================================
  function initLogretAdd(el) {
    if (!el) return;
    createCinemaScene(el, {
      sceneNum: 4,
      title: '对数收益可相加',
      height: 400,
      duration: 7.5,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (t < 2.2) setSubSafe(stage, '先涨 $2\\%$ 再跌 $2\\%$：简单收益率相加为 $0$，本金却亏至 $99.96$ 元');
        else if (t < 4.8) setSubSafe(stage, '第②步对数累加 = 首尾相接：$+0.019803$ 与 $-0.020203$ 精确抵消为 $-0.000400$');
        else setSubSafe(stage, '第③步 5 日对数收益望远镜求和：中间项 $N_1, N_2, N_3, N_4$ 分子分母全部对消！');

        var worldW = 760, worldH = 430;
        var p = clamp(t / dur, 0, 1);
        var camKfs = [
          { p: 0.00, cx: 380, cy: 215, zoom: 1.00 },
          { p: 1.00, cx: 380, cy: 215, zoom: 1.00 }
        ];
        var cam = applyCamSafe(ctx, w, h, worldW, worldH, camKfs, p);
        cam.apply(ctx);

        var padL = 48, padR = 32, padT = 24;
        var plotW = worldW - padL - padR;

        var barY = padT + 34, barH = 24;
        var lineY = padT + 134;
        var chainY = padT + 272;
        var zeroX = padL + plotW * 0.36;

        ctx.fillStyle = C.muted;
        ctx.font = '11px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('① 复利陷阱 (100→102→99.96)', padL, barY - 10);

        var pBar1 = seg(t, 0.1, 1.0, easeOutCubic);
        var pBar2 = seg(t, 1.1, 2.0, easeOutCubic);
        var curVal = pBar2 > 0 ? lerp(102, 99.96, pBar2) : lerp(100, 102, pBar1);
        var baseW = plotW * 0.38;
        var visW = baseW + (curVal - 100) * 16;

        ctx.fillStyle = 'rgba(148,163,184,0.12)';
        roundRect(ctx, padL, barY, baseW + 40, barH, 4);
        ctx.fill();

        ctx.fillStyle = curVal >= 100 ? (pBar1 > 0 && pBar2 === 0 ? C.up : C.spot) : C.down;
        roundRect(ctx, padL, barY, Math.max(20, visW), barH, 4);
        ctx.fill();

        ctx.fillStyle = C.text;
        ctx.font = '700 12.5px ' + FONT_MONO;
        ctx.fillText(curVal.toFixed(2) + ' 元', padL + Math.max(20, visW) + 10, barY + 17);

        if (pBar2 > 0.6) {
          drawMathSafe(ctx, '+2.00\\% + (-2.00\\%) = 0.00\\% \\neq -0.04\\%', worldW - padR, barY + 17, {
            size: 12, color: C.text, align: 'right', mathMode: true
          });
        }

        ctx.fillStyle = C.muted;
        ctx.font = '11px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('② 对数数轴', padL, lineY - 30);

        ctx.strokeStyle = 'rgba(148,163,184,0.30)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(padL, lineY); ctx.lineTo(worldW - padR, lineY); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(zeroX, lineY - 6); ctx.lineTo(zeroX, lineY + 6); ctx.stroke();

        var pVec = seg(t, 2.2, 4.5, easeOutCubic);
        var scale = plotW * 15;
        var v1 = 0.019803 * clamp(pVec * 2, 0, 1);
        var v2 = -0.020203 * clamp((pVec - 0.5) * 2, 0, 1);
        var x1 = zeroX + v1 * scale;
        var x2 = x1 + v2 * scale;

        if (pVec > 0.01) {
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(zeroX, lineY - 12); ctx.lineTo(x1, lineY - 12); ctx.stroke();
          if (pVec > 0.35) {
            drawMathSafe(ctx, '+0.019803', (zeroX + x1) * 0.5, lineY - 22, { size: 11, color: C.up, align: 'center', mathMode: true });
          }
          if (pVec > 0.5) {
            ctx.strokeStyle = C.down;
            ctx.beginPath(); ctx.moveTo(x1, lineY + 12); ctx.lineTo(x2, lineY + 12); ctx.stroke();
            drawMathSafe(ctx, '-0.020203', (x1 + x2) * 0.5, lineY + 26, { size: 11, color: C.down, align: 'center', mathMode: true });
          }
          if (pVec > 0.90) {
            ctx.fillStyle = C.spot;
            ctx.beginPath(); ctx.arc(x2, lineY, 4.5, 0, Math.PI * 2); ctx.fill();
            drawMathSafe(ctx, '\\ln(0.9996) = -0.000400', x2 - 12, lineY - 2, { size: 11.5, color: C.spot, align: 'right', mathMode: true });
          }
        }

        ctx.fillStyle = C.muted;
        ctx.font = '11px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('③ 望远镜求和', padL, chainY - 52);

        ctx.strokeStyle = 'rgba(148,163,184,0.18)';
        ctx.beginPath(); ctx.moveTo(padL, chainY + 2); ctx.lineTo(padL + plotW * 0.92, chainY + 2); ctx.stroke();

        var pChain = seg(t, 4.8, 6.9, easeOutCubic);
        var segs = [
          { dx: 0.20, lbl: 'D1: \\ln(N_1/N_0)' },
          { dx: -0.08, lbl: 'D2: \\ln(N_2/N_1)' },
          { dx: 0.19, lbl: 'D3: \\ln(N_3/N_2)' },
          { dx: 0.21, lbl: 'D4: \\ln(N_4/N_3)' },
          { dx: 0.16, lbl: 'D5: \\ln(N_5/N_4)' }
        ];
        var curX = padL, totalW = plotW * 0.92;
        if (pChain > 0.01) {
          var count = Math.ceil(pChain * segs.length);
          for (var k = 0; k < count; k++) {
            var sObj = segs[k];
            var fracK = k === count - 1 ? clamp(pChain * segs.length - k, 0, 1) : 1;
            var dx = sObj.dx * totalW * fracK;
            var rowY = (k % 2 === 0) ? (chainY - 8) : (chainY + 12);
            var segColor = sObj.dx >= 0 ? C.up : C.down;

            ctx.strokeStyle = segColor;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(curX, rowY);
            ctx.lineTo(curX + dx, rowY);
            ctx.stroke();

            if (Math.abs(dx) > 8) {
              var dir = dx >= 0 ? 1 : -1;
              ctx.fillStyle = segColor;
              ctx.beginPath();
              ctx.moveTo(curX + dx, rowY);
              ctx.lineTo(curX + dx - dir * 5, rowY - 3.5);
              ctx.lineTo(curX + dx - dir * 5, rowY + 3.5);
              ctx.closePath();
              ctx.fill();
            }

            if (k < count - 1) {
              var nextRowY = ((k + 1) % 2 === 0) ? (chainY - 8) : (chainY + 12);
              ctx.save();
              ctx.setLineDash([2, 2]);
              ctx.strokeStyle = 'rgba(247, 183, 49, 0.55)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(curX + dx, rowY);
              ctx.lineTo(curX + dx, nextRowY);
              ctx.stroke();
              ctx.restore();
            }

            if (fracK > 0.5) {
              var lblY = (k % 2 === 0) ? (rowY - 14) : (rowY + 16);
              drawMathSafe(ctx, sObj.lbl, curX + dx * 0.5, lblY, {
                size: 10, color: segColor, align: 'center', mathMode: true
              });
            }
            curX += dx;
          }

          if (pChain > 0.65) {
            var spanAlpha = clamp((pChain - 0.65) / 0.35, 0, 1);
            ctx.save();
            ctx.globalAlpha = spanAlpha;
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(padL, chainY + 42);
            ctx.lineTo(curX, chainY + 42);
            ctx.stroke();
            ctx.fillStyle = C.spot;
            ctx.beginPath();
            ctx.moveTo(curX, chainY + 42);
            ctx.lineTo(curX - 6, chainY + 38.5);
            ctx.lineTo(curX - 6, chainY + 45.5);
            ctx.closePath();
            ctx.fill();

            drawMathSafe(ctx, 'N_1, N_2, N_3, N_4\\ \\text{分子分母对消}', worldW - padR, chainY - 52, {
              size: 10.5, color: C.spot, align: 'right', mathMode: true
            });
            drawMathSafe(ctx, 'r_t^{(5)} = \\ln(N_t / N_{t-5}) = \\sum_{k=0}^{4} r_{t-k}', padL, chainY + 66, {
              size: 12.5, color: C.spot, align: 'left', mathMode: true
            });
            ctx.restore();
          }
        }
        cam.reset(ctx);
      }
    });
  }

  // =========================================================================
  // Scene 08: #w-mtm-put-lab · 会弯的保护线
  // =========================================================================
  function initMtmPutLab(el) {
    if (!el) return;
    createCinemaScene(el, {
      sceneNum: 8,
      title: '会弯的保护线',
      height: 380,
      duration: 8.8,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (t < 2.2) {
          setSubSafe(stage, '期货空头是笔直的对称线：指数跌 $10\\%$ 赚 $+0.30$ 元，涨 $10\\%$ 亏 $-0.30$ 元');
        } else if (t < 4.4) {
          setSubSafe(stage, '看跌期权向右弯曲：大涨时最大亏损锁死在保费 $-0.08$ 元，不再无限失血');
        } else if (t < 6.4) {
          setSubSafe(stage, '标的大涨至 $3.30$ 元：期货空头亏 $-0.30$ 元，看跌期权仅亏 $-0.08$ 元封顶');
        } else {
          setSubSafe(stage, '标的暴跌至 $2.60$ 元：切线斜率 $\\Delta_P$ 越变越陡（$\\Gamma_P > 0$），跌得越狠保护越强');
        }

        var worldW = 760, worldH = 380;
        var p = clamp(t / dur, 0, 1);
        var padL = 62, padR = 32, padT = 30, padB = 34;
        var plotW = worldW - padL - padR;
        var plotH = worldH - padT - padB;

        var sMin = 2.55, sMax = 3.45;
        var pnlMin = -0.36, pnlMax = 0.44;
        var K = 3.00, r = 0.02, vol = 0.20, tau = 30 / 252;
        var P0 = bsPut(K, K, r, vol, tau).price;

        function xS(s) { return padL + ((s - sMin) / (sMax - sMin)) * plotW; }
        function yPnl(v) { return padT + (1 - (v - pnlMin) / (pnlMax - pnlMin)) * plotH; }

        var camKfs = [
          { p: 0.00, cx: 380, cy: 190, zoom: 1.00 },
          { p: 1.00, cx: 380, cy: 190, zoom: 1.00 }
        ];
        var cam = applyCamSafe(ctx, w, h, worldW, worldH, camKfs, p);
        cam.apply(ctx);

        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var pv = -0.30; pv <= 0.41; pv += 0.15) {
          var py = yPnl(pv);
          ctx.beginPath(); ctx.moveTo(padL, py); ctx.lineTo(worldW - padR, py); ctx.stroke();
          ctx.fillStyle = C.muted;
          ctx.font = '10.5px ' + FONT_MONO;
          ctx.textAlign = 'right';
          ctx.fillText((pv >= 0 ? '+' : '') + pv.toFixed(2), padL - 8, py + 3);
        }

        var y0 = yPnl(0);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(padL, y0); ctx.lineTo(worldW - padR, y0); ctx.stroke();

        var xK = xS(K);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(255,255,255,0.32)';
        ctx.beginPath(); ctx.moveTo(xK, padT); ctx.lineTo(xK, worldH - padB); ctx.stroke();
        ctx.restore();

        // Top-right clean legend (never collides with curves)
        ctx.fillStyle = C.fut;
        ctx.fillRect(worldW - padR - 170, 12, 12, 2.5);
        ctx.font = '600 11px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('期货空头', worldW - padR - 154, 17);
        ctx.fillStyle = C.put;
        ctx.fillRect(worldW - padR - 86, 12, 12, 2.5);
        ctx.fillText('看跌期权', worldW - padR - 70, 17);

        ctx.fillStyle = C.muted;
        ctx.font = '10.5px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('盈亏 (元)', padL - 44, 17);

        // Bottom x-axis labels (clean inside padB)
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'left';
        ctx.fillText('← 暴跌 (2.55)', padL, worldH - 12);
        ctx.textAlign = 'center';
        ctx.fillText('K = 3.00', xK, worldH - 12);
        ctx.textAlign = 'right';
        ctx.fillText('大涨 (3.45) →', worldW - padR, worldH - 12);

        // Beat 1: Cyan straight futures line (clipped to plot area)
        var pFut = seg(t, 0.1, 1.4, easeOutCubic);
        var sFutEnd = lerp(sMin, sMax, pFut);
        ctx.save();
        ctx.beginPath();
        ctx.rect(padL, padT, plotW, plotH);
        ctx.clip();
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(xS(sMin), yPnl(K - sMin));
        ctx.lineTo(xS(sFutEnd), yPnl(K - sFutEnd));
        ctx.stroke();
        ctx.restore();

        if (t >= 0.9 && t < 2.2) {
          var pDot = seg(t, 0.9, 2.1, easeInOutCubic);
          var sDot = pDot < 0.5 ? lerp(3.00, 2.70, pDot * 2) : lerp(2.70, 3.30, (pDot - 0.5) * 2);
          var pnlDot = K - sDot;
          ctx.fillStyle = pnlDot >= 0 ? C.up : C.down;
          ctx.beginPath(); ctx.arc(xS(sDot), yPnl(pnlDot), 5, 0, Math.PI * 2); ctx.fill();
        }

        // Beat 2: Purple Put curve + shaded loss cap
        var pPut = seg(t, 2.2, 3.8, easeOutCubic);
        if (pPut > 0.01) {
          var capAlpha = seg(t, 3.2, 4.2, easeOutCubic) * 0.16;
          if (capAlpha > 0.005) {
            ctx.fillStyle = 'rgba(192, 132, 252, ' + capAlpha.toFixed(3) + ')';
            ctx.fillRect(xK, y0, xS(sMax) - xK, yPnl(-P0) - y0);
            ctx.fillStyle = C.put;
            ctx.font = '600 11px ' + FONT_SANS;
            ctx.textAlign = 'right';
            ctx.fillText('保费封顶 -0.08', worldW - padR - 8, yPnl(-P0) + 18);
          }

          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(xS(sMin), yPnl(Math.max(K - sMin, 0) - P0));
          ctx.lineTo(xK, yPnl(-P0));
          ctx.lineTo(xS(sMax), yPnl(-P0));
          ctx.stroke();
          ctx.restore();

          var steps = 70;
          var maxS = Math.floor(pPut * steps);
          ctx.save();
          ctx.strokeStyle = C.put;
          ctx.lineWidth = 2.8;
          ctx.shadowColor = 'rgba(192, 132, 252, 0.55)';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          for (var i = 0; i <= maxS; i++) {
            var sv = lerp(sMin, sMax, i / steps);
            var pnlV = bsPut(sv, K, r, vol, tau).price - P0;
            if (i === 0) ctx.moveTo(xS(sv), yPnl(pnlV)); else ctx.lineTo(xS(sv), yPnl(pnlV));
          }
          ctx.stroke();
          ctx.restore();
        }

        // Beat 3: Probe sweeps RIGHT to 3.30
        if (t >= 4.4 && t < 6.4) {
          var pR = seg(t, 4.4, 5.4, easeInOutCubic);
          var sR = lerp(3.00, 3.30, pR);
          var futPnlR = K - sR;
          var putPnlR = bsPut(sR, K, r, vol, tau).price - P0;

          ctx.strokeStyle = 'rgba(255,255,255,0.4)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(xS(sR), yPnl(futPnlR)); ctx.lineTo(xS(sR), yPnl(putPnlR)); ctx.stroke();

          ctx.fillStyle = C.fut;
          ctx.beginPath(); ctx.arc(xS(sR), yPnl(futPnlR), 5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.put;
          ctx.beginPath(); ctx.arc(xS(sR), yPnl(putPnlR), 5, 0, Math.PI * 2); ctx.fill();

          if (pR > 0.6) {
            ctx.fillStyle = C.down;
            ctx.font = '600 11px ' + FONT_MONO;
            ctx.textAlign = 'right';
            ctx.fillText('期货 -0.30', xS(sR) - 10, yPnl(futPnlR) + 4);
            ctx.fillStyle = C.put;
            ctx.fillText('期权 -0.08', xS(sR) - 10, yPnl(putPnlR) - 8);
          }
        }

        // Beat 4: Probe sweeps LEFT to 2.60 -> Steepening tangent Δ_P + Γ_P > 0
        if (t >= 6.4) {
          var pL = seg(t, 6.4, 7.6, easeInOutCubic);
          var sL = lerp(3.00, 2.60, pL);
          var gL = bsPut(sL, K, r, vol, tau);
          var pnlL = gL.price - P0;

          var tx0 = Math.max(sMin, sL - 0.14), tx1 = Math.min(sMax, sL + 0.14);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(xS(tx0), yPnl(pnlL + gL.delta * (tx0 - sL)));
          ctx.lineTo(xS(tx1), yPnl(pnlL + gL.delta * (tx1 - sL)));
          ctx.stroke();

          ctx.fillStyle = C.spot;
          ctx.beginPath(); ctx.arc(xS(sL), yPnl(pnlL), 5.5, 0, Math.PI * 2); ctx.fill();

          drawMathSafe(ctx, '\\Delta_P = ' + gL.delta.toFixed(2), xS(sL) + 16, yPnl(pnlL) - 18, {
            size: 12.5, color: C.spot, align: 'left', mathMode: true
          });
          drawMathSafe(ctx, '\\Gamma_P > 0', xS(3.06), padT + 42, {
            size: 13, color: C.put, align: 'left', mathMode: true
          });
        }

        cam.reset(ctx);
      }
    });
  }

  // =========================================================================
  // Scene 09: #w-bs-iv-solver · 反解隐含波动率
  // =========================================================================
  function initBsIvSolver(el) {
    if (!el) return;
    var bisectionSteps = [
      { lo: 0.01, hi: 1.00, mid: 0.5050 },
      { lo: 0.01, hi: 0.5050, mid: 0.2575 },
      { lo: 0.01, hi: 0.2575, mid: 0.1338 },
      { lo: 0.1338, hi: 0.2575, mid: 0.1956 },
      { lo: 0.1956, hi: 0.2575, mid: 0.2266 },
      { lo: 0.1956, hi: 0.2266, mid: 0.2111 },
      { lo: 0.1956, hi: 0.2111, mid: 0.2034 },
      { lo: 0.1956, hi: 0.2034, mid: 0.1995 },
      { lo: 0.1995, hi: 0.2034, mid: 0.2014 },
      { lo: 0.1995, hi: 0.2014, mid: 0.2005 }
    ];

    createCinemaScene(el, {
      sceneNum: 9,
      title: '反解隐含波动率',
      height: 380,
      duration: 9.0,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (t < 2.0) setSubSafe(stage, '给定市场价格 $P_{\\text{mkt}} = 0.0790$，BS 定价函数随波动率 $\\sigma$ 严格单调递增');
        else if (t < 6.0) setSubSafe(stage, '二分法在 $[1\\%, 100\\%]$ 区间逐次折半，快速夹逼真实隐含波动率');
        else if (t < 7.5) setSubSafe(stage, '区间合拢于唯一解 $\\sigma_{\\text{IV}} = 20.00\\%$');
        else setSubSafe(stage, '切换至 $2024\\text{-}10\\text{-}11$ 真实市场恐慌报价：隐含波动率飙升至 $41.25\\%$');

        var worldW = 760, worldH = 380;
        var p = clamp(t / dur, 0, 1);
        var padL = 56, padR = 32, padT = 26, padB = 40;
        var plotW = worldW - padL - padR;
        var plotH = worldH - padT - padB;
        var tau = 30 / 252;

        function xVol(v) { return padL + ((v - 0.01) / 0.99) * plotW; }
        function yP(pv) { return padT + (1 - pv / 0.42) * plotH; }

        var camKfs = [
          { p: 0.00, cx: 380, cy: 190, zoom: 1.00 },
          { p: 1.00, cx: 380, cy: 190, zoom: 1.00 }
        ];
        var cam = applyCamSafe(ctx, w, h, worldW, worldH, camKfs, p);
        cam.apply(ctx);

        // Crisp axes + ticks
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        ctx.font = '10.5px ' + FONT_MONO;
        for (var gp = 0.10; gp <= 0.401; gp += 0.10) {
          var gy = yP(gp);
          ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(worldW - padR, gy); ctx.stroke();
          ctx.fillStyle = C.muted;
          ctx.textAlign = 'right';
          ctx.fillText(gp.toFixed(2), padL - 8, gy + 3);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.moveTo(padL, padT); ctx.lineTo(padL, worldH - padB); ctx.lineTo(worldW - padR, worldH - padB);
        ctx.stroke();

        ctx.textAlign = 'center';
        [0.01, 0.25, 0.50, 0.75, 1.00].forEach(function (vt) {
          ctx.fillStyle = C.muted;
          ctx.fillText(Math.round(vt * 100) + '%', xVol(vt), worldH - 22);
        });
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'left';
        ctx.fillText('期权价格 P', padL + 6, padT + 10);
        drawMathSafe(ctx, '\\text{波动率 } \\sigma', padL + plotW * 0.5, worldH - 6, {
          size: 11, color: C.muted, align: 'center', mathMode: true
        });

        var pCurve = seg(t, 0.1, 1.8, easeOutCubic);
        var maxIdx = Math.floor(pCurve * 80);
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (var i = 0; i <= maxIdx; i++) {
          var v = lerp(0.01, 1.00, i / 80);
          var pv = bsPut(3.0, 3.0, 0.02, v, tau).price;
          if (i === 0) ctx.moveTo(xVol(v), yP(pv)); else ctx.lineTo(xVol(v), yP(pv));
        }
        ctx.stroke();

        var isPanic = t >= 7.2;
        var targetP = isPanic ? bsPut(3.0, 3.0, 0.02, 0.4125, tau).price : 0.0790;
        var pLine = seg(t, 1.2, 2.0, easeOutCubic);
        if (pLine > 0.01) {
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = C.rule;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(worldW - padR, yP(targetP));
          ctx.lineTo(lerp(worldW - padR, padL, pLine), yP(targetP));
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = C.text;
          ctx.font = '600 11px ' + FONT_MONO;
          ctx.textAlign = 'left';
          ctx.fillText('报价 ' + targetP.toFixed(4), padL + 8, yP(targetP) - 8);
        }

        if (t >= 2.0 && t < 7.2) {
          var stepIdx = Math.min(bisectionSteps.length - 1, Math.floor(seg(t, 2.0, 5.8, function (v2) { return v2; }) * bisectionSteps.length));
          var st = bisectionSteps[stepIdx];
          var xLo = xVol(st.lo), xHi = xVol(st.hi), xMid = xVol(st.mid);
          var pMid = bsPut(3.0, 3.0, 0.02, st.mid, tau).price;

          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(xLo, padT + 10); ctx.lineTo(xLo, worldH - padB);
          ctx.moveTo(xHi, padT + 10); ctx.lineTo(xHi, worldH - padB);
          ctx.stroke();

          ctx.fillStyle = C.spot;
          ctx.beginPath(); ctx.arc(xMid, yP(pMid), 5, 0, Math.PI * 2); ctx.fill();

          ctx.fillStyle = C.text;
          ctx.font = '600 11.5px ' + FONT_MONO;
          ctx.textAlign = 'left';
          ctx.fillText('中点 ' + (st.mid * 100).toFixed(2) + '%', Math.min(xMid + 10, worldW - 130), yP(pMid) - 8);
        }

        if (t >= 5.8) {
          var x20 = xVol(0.20), y20 = yP(0.0790);
          ctx.fillStyle = C.spot;
          ctx.beginPath(); ctx.arc(x20, y20, 5.5, 0, Math.PI * 2); ctx.fill();
          drawMathSafe(ctx, '\\sigma_{\\text{IV}} = 20.00\\%', x20 + 10, y20 + 18, {
            size: 12.5, color: C.text, align: 'left', mathMode: true
          });
        }

        if (t >= 7.2) {
          var pPanic = seg(t, 7.2, 8.2, easeOutCubic);
          var vCur = lerp(0.20, 0.4125, pPanic);
          var pCur = bsPut(3.0, 3.0, 0.02, vCur, tau).price;
          ctx.fillStyle = C.up;
          ctx.beginPath(); ctx.arc(xVol(vCur), yP(pCur), 6, 0, Math.PI * 2); ctx.fill();
          drawMathSafe(ctx, '41.25\\%\\ \\text{恐慌}', xVol(vCur) + 12, yP(pCur) + 18, {
            size: 12.5, color: C.up, align: 'left', mathMode: true
          });
        }
        cam.reset(ctx);
      }
    });
  }

  // =========================================================================
  // Scene 11: #w-orderbook-impact · 盘口滑点与冲击
  // =========================================================================
  function initOrderbookImpact(el) {
    if (!el) return;
    createCinemaScene(el, {
      sceneNum: 11,
      title: '盘口滑点与冲击',
      height: 390,
      duration: 8.0,
      draw: function (ctx, w, h, t, dur, state, stage) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (t < 2.2) setSubSafe(stage, '主动吃单必须跨过买一卖一的半价差，产生 $0.00015$ 的基础滑点并消耗盘口深度');
        else if (t < 4.6) setSubSafe(stage, '$1.00$ 亿账户按 $30\\%$ 保证金上限：期货约 $3,000$ 万名义 $= 40$ 手（滑点 $3,450$ 元）；期权 $15\\%$ 名义 $= 500$ 张（$1,750$ 元）');
        else setSubSafe(stage, '大单扫穿盘口进入冲击区：$\\propto \\sqrt{Q/\\text{ADV}}$（订单翻倍冲击增 $1.41\\times$），严守 $10\\%$ 日均量红线');

        var worldW = 760, worldH = 390;
        var p = clamp(t / dur, 0, 1);
        var camKfs = [
          { p: 0.00, cx: 380, cy: 195, zoom: 1.00 },
          { p: 1.00, cx: 380, cy: 195, zoom: 1.00 }
        ];
        var cam = applyCamSafe(ctx, w, h, worldW, worldH, camKfs, p);
        cam.apply(ctx);

        var padL = 44, padR = 32, padT = 26, padB = 40;
        var plotW = worldW - padL - padR;
        var plotH = worldH - padT - padB;
        var leftW = plotW * 0.42;
        var rightX = padL + plotW * 0.52;
        var rightW = plotW * 0.48;

        var pBook = seg(t, 0.1, 1.3, easeOutCubic);
        var pSweep = seg(t, 1.3, 2.5, easeInOutCubic);
        var midY = padT + 92;

        ctx.fillStyle = C.down;
        ctx.font = '600 10.5px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('卖盘 Ask', padL, midY - 78);
        ctx.fillStyle = C.up;
        ctx.fillText('买盘 Bid', padL, midY + 84);

        var eatenLevels = pSweep * 3.2;
        for (var lvl = 0; lvl < 5; lvl++) {
          var askW = (52 + lvl * 22) * pBook;
          var bidW = (56 + lvl * 20) * pBook;
          var askY = midY - 16 - lvl * 13;
          var isEaten = lvl < eatenLevels;
          ctx.fillStyle = isEaten ? 'rgba(247, 183, 49, 0.65)' : 'rgba(38,166,154,0.35)';
          ctx.fillRect(padL, askY, askW, 9.5);
          if (isEaten) {
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1;
            ctx.strokeRect(padL, askY, askW, 9.5);
          }
          ctx.fillStyle = 'rgba(239,83,80,0.35)';
          ctx.fillRect(padL, midY + 7 + lvl * 13, bidW, 9.5);
        }
        ctx.strokeStyle = C.rule;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(padL + leftW, midY); ctx.stroke();

        if (pSweep > 0.05) {
          ctx.fillStyle = C.spot;
          ctx.font = '600 10.5px ' + FONT_MONO;
          ctx.textAlign = 'left';
          ctx.fillText('半价差 0.00015', padL + 128, midY - 5);
        }

        // Compact bottom-left visual budget bars (MUTE EXAM WORD DIET)
        var pCost = seg(t, 2.2, 4.4, easeOutQuart);
        if (pCost > 0.01) {
          var cy = padT + 206;
          ctx.save();
          ctx.globalAlpha = clamp(pCost * 1.4, 0, 1);

          ctx.fillStyle = C.text;
          ctx.font = '600 11px ' + FONT_SANS;
          ctx.textAlign = 'left';
          ctx.fillText('1亿建仓 · 30%保证金', padL, cy - 4);

          // Futures bar (3,450)
          var barMaxW = leftW - 12;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
          roundRect(ctx, padL, cy + 8, barMaxW * pCost, 22, 4);
          ctx.fill();
          ctx.fillStyle = C.fut;
          roundRect(ctx, padL, cy + 8, barMaxW * 0.68 * pCost, 22, 4);
          ctx.fill();
          ctx.fillStyle = '#0b0f19';
          ctx.font = '700 10.5px ' + FONT_MONO;
          ctx.fillText('期货40手', padL + 6, cy + 23);
          ctx.fillStyle = C.fut;
          ctx.fillText(Math.round(3450 * pCost).toLocaleString() + '元', padL + barMaxW * 0.68 * pCost + 8, cy + 23);

          // Option bar (1,750)
          ctx.fillStyle = 'rgba(192, 132, 252, 0.22)';
          roundRect(ctx, padL, cy + 38, barMaxW * 0.58 * pCost, 22, 4);
          ctx.fill();
          ctx.fillStyle = C.put;
          roundRect(ctx, padL, cy + 38, barMaxW * 0.42 * pCost, 22, 4);
          ctx.fill();
          ctx.fillStyle = '#0b0f19';
          ctx.fillText('期权500张', padL + 6, cy + 53);
          ctx.fillStyle = C.put;
          ctx.fillText(Math.round(1750 * pCost).toLocaleString() + '元', padL + barMaxW * 0.42 * pCost + 8, cy + 53);
          ctx.restore();
        }

        // Right-hand impact curve with numeric ticks: Q/ADV 0%..20%, Impact 0..20 bps
        var pCurve = seg(t, 4.4, 7.0, easeOutCubic);
        var chartTop = padT + 22;
        var chartBot = padT + plotH;
        var chartH = chartBot - chartTop;
        function xQ(q) { return rightX + (q / 0.20) * rightW; }
        function yImp(bp) { return chartBot - (bp / 20) * chartH; }

        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        ctx.font = '10px ' + FONT_MONO;
        for (var bv = 0; bv <= 20; bv += 5) {
          var gy = yImp(bv);
          ctx.beginPath(); ctx.moveTo(rightX, gy); ctx.lineTo(rightX + rightW, gy); ctx.stroke();
          ctx.fillStyle = C.muted;
          ctx.textAlign = 'right';
          ctx.fillText(String(bv), rightX - 6, gy + 3);
        }
        for (var qv = 0; qv <= 0.201; qv += 0.05) {
          var gx = xQ(qv);
          ctx.beginPath(); ctx.moveTo(gx, chartTop); ctx.lineTo(gx, chartBot); ctx.stroke();
          ctx.fillStyle = C.muted;
          ctx.textAlign = 'center';
          ctx.fillText(Math.round(qv * 100) + '%', gx, chartBot + 14);
        }

        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(rightX, chartTop); ctx.lineTo(rightX, chartBot);
        ctx.lineTo(rightX + rightW, chartBot);
        ctx.stroke();

        ctx.fillStyle = C.muted;
        ctx.font = '10.5px ' + FONT_SANS;
        ctx.textAlign = 'left';
        ctx.fillText('冲击 (bps)', rightX + 4, padT + 10);
        drawMathSafe(ctx, 'Q / \\text{ADV}', rightX + rightW, worldH - 8, {
          size: 10.5, color: C.muted, align: 'right', mathMode: true
        });

        if (pCurve > 0.01) {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(255,255,255,0.32)';
          ctx.beginPath();
          ctx.moveTo(xQ(0), yImp(0));
          ctx.lineTo(xQ(0.20 * pCurve), yImp(20 * pCurve));
          ctx.stroke();
          ctx.restore();

          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          var steps = 60;
          var maxS = Math.floor(pCurve * steps);
          for (var s = 0; s <= maxS; s++) {
            var q = (s / steps) * 0.18;
            var bp = 44 * Math.sqrt(q);
            if (s === 0) ctx.moveTo(xQ(q), yImp(bp)); else ctx.lineTo(xQ(q), yImp(bp));
          }
          ctx.stroke();

          var wx = xQ(0.10);
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(wx, chartTop); ctx.lineTo(wx, chartBot); ctx.stroke();
          ctx.fillStyle = C.up;
          ctx.font = '600 10.5px ' + FONT_MONO;
          ctx.textAlign = 'center';
          ctx.fillText('10% ADV 红线', wx, chartTop - 6);

          var qDot = 0.16 * pCurve;
          var bpDot = 44 * Math.sqrt(qDot);
          var dotX = xQ(qDot), dotY = yImp(bpDot);
          var startArrowX = padL + 75, startArrowY = midY - 36;
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(startArrowX, startArrowY);
          ctx.quadraticCurveTo((startArrowX + dotX) * 0.5, Math.min(startArrowY, dotY) - 24, dotX, dotY);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = C.spot;
          ctx.beginPath();
          ctx.arc(dotX, dotY, 4.5, 0, Math.PI * 2);
          ctx.fill();

          if (pCurve > 0.78) {
            drawMathSafe(ctx, '\\propto \\sqrt{Q / \\text{ADV}}\\ (2\\times \\to 1.41\\times)', rightX + 8, chartTop + 18, {
              size: 11, color: C.fut, align: 'left', mathMode: true
            });
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.font = '10px ' + FONT_SANS;
            ctx.textAlign = 'left';
            ctx.fillText('线性假设', rightX + 8, chartTop + 36);
          }
        }
        cam.reset(ctx);
      }
    });
  }

  global.initWidgetsCh0Ch1 = function (data) {
    injectStyles();
    var d = data || global.ATLAS_DATA || {};
    initEtfTreemap(document.getElementById('w-etf-treemap'), d.etf_constituents);
    initExdivTr(document.getElementById('w-exdiv-tr'), d.exdiv_real);
    initLogretAdd(document.getElementById('w-logret-add'));
    initMtmPutLab(document.getElementById('w-mtm-put-lab'));
    initBsIvSolver(document.getElementById('w-bs-iv-solver'));
    initOrderbookImpact(document.getElementById('w-orderbook-impact'));
  };
})(typeof window !== 'undefined' ? window : this);
