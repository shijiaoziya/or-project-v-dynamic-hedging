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
    resize();
    return { state: state, render: render, pause: pause, play: play };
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
    createCinemaScene(el, '事前标尺防洗白', 8.5, 380, function (ctx, W, H, t, dur, st) {
      var pL = 52, pR = 36, pT = 30, pB = 56;
      var pw = W - pL - pR, ph = H - pT - pB;
      drawGrid(ctx, pL, pT, pw, ph, 5, 4);

      var pK = easeOutCubic(seg(t, 0.0, 1.8));
      var pExAnte = easeOutCubic(seg(t, 2.0, 3.8));
      var pWash = easeInOutCubic(seg(t, 4.0, 5.6));
      var pReal = easeOutCubic(seg(t, 6.2, 8.0));

      if (t < 2.0) st.setSubtitle('第 96–100 天连跌 $-10.0\\%$，暴跌前第 95 天的事前波动率标尺为 $2.0\\%$');
      else if (t < 4.0) st.setSubtitle('用事前标尺 $2.0\\%$ 度量暴跌：$-10.0\\% \\div 2.0\\% = -5.00\\sigma$，真实保留极端冲击强度');
      else if (t < 6.2) st.setSubtitle('若误用暴跌后被推高的事后标尺 $8.0\\%$：冲击被压缩成 $-1.25\\sigma$，危机严重性被洗白！');
      else st.setSubtitle('真实情景 6 检验：$-4.99\\% \\div 2.09\\% = -2.39\\sigma$，封装成标准信封进入历史池');

      var lx0 = pL + 16, lw = pw * 0.44;
      var baseY = pT + 34;
      var dayLabels = ['D95', 'D96', 'D97', 'D98', 'D99', 'D100'];
      for (var d = 0; d < 6; d++) {
        var dx = lx0 + d * (lw / 5.5);
        ctx.fillStyle = C.muted;
        ctx.font = '10px ' + MONO;
        ctx.textAlign = 'center';
        ctx.fillText(dayLabels[d], dx, pT + ph + 14);
        if (d > 0 && pK > d / 6) {
          ctx.fillStyle = C.down;
          var ky = baseY + d * 17;
          ctx.fillRect(dx - 5, ky, 10, 13);
        }
      }

      if (pK > 0.3) {
        ctx.save();
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(lx0, baseY); ctx.lineTo(lx0, baseY + 34); ctx.stroke();
        dm(ctx, '事前 2.0\\%', lx0, baseY - 12, { size: 11, color: C.spot, weight: 'bold', align: 'center' });
        ctx.restore();
      }

      var bx = pL + pw * 0.54, bw = 40;
      var fullH = ph * 0.70;
      var squash = (t >= 4.0 && t < 6.0) ? lerp(1.0, 0.25, pWash) : (t >= 6.0 ? lerp(0.25, 1.0, easeOutCubic(seg(t, 6.0, 6.5))) : 1.0);
      var zNow = -5.0 * squash;
      // Y-axis scale labels on left
      [0, -2, -4, -6].forEach(function (zv) {
        var zy = baseY + (Math.abs(zv) / 5.5) * fullH;
        dm(ctx, zv + '\\sigma', pL - 6, zy, { size: 10, color: C.muted, align: 'right', mathMode: true });
      });
      if (pExAnte > 0) {
        var barH = fullH * squash * pExAnte;
        ctx.fillStyle = (t >= 4.4 && t < 6.0) ? C.muted : C.down;
        ctx.fillRect(bx, baseY, bw, barH);
        dm(ctx, '未归一化冲击', bx + bw / 2, baseY - 12, { size: 10.5, color: C.down, weight: 'bold', align: 'center' });
        dm(ctx, zNow.toFixed(2) + '\\sigma', bx + bw + 12, baseY + barH * 0.5, { size: 14, color: C.text, weight: 'bold', align: 'left', mathMode: true });

        if (t >= 4.4 && t < 6.2) {
          dm(ctx, '事后 8.0% → 被洗白', bx + bw + 12, baseY + 20, { size: 11, color: C.thresh, align: 'left' });
          if (t >= 5.6) {
            ctx.strokeStyle = C.up;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(bx + bw + 10, baseY + 20); ctx.lineTo(bx + bw + 132, baseY + 20); ctx.stroke();
          }
        }
      }

      if (pReal > 0) {
        var rx = pL + pw * 0.85, ry = pT + ph * 0.36;
        ctx.save();
        ctx.globalAlpha = pReal;
        dm(ctx, 'z = r / \\hat{\\sigma}_{\\tau|\\tau-5}', rx, ry - 48, { size: 12, color: C.text, align: 'center', mathMode: true });
        dm(ctx, '归一化后（情景 6）', rx, ry - 26, { size: 11, color: C.spot, align: 'center' });
        dm(ctx, '-4.99\\% \\div 2.09\\% = -2.39\\sigma', rx, ry - 6, { size: 12, color: C.spot, weight: 'bold', align: 'center', mathMode: true });

        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.8;
        ctx.strokeRect(rx - 28, ry + 12, 56, 36);
        ctx.beginPath(); ctx.moveTo(rx - 28, ry + 12); ctx.lineTo(rx, ry + 32); ctx.lineTo(rx + 28, ry + 12); ctx.stroke();
        ctx.restore();
      }
    });
  }

  // =========================================================================
  // Scene 32 (#w-margin-l1-poly): 换手不对倒
  // =========================================================================
  function initMarginL1Poly(el) {
    createCinemaScene(el, '换手不对倒', 8.5, 380, function (ctx, W, H, t, dur, st) {
      var pL = 56, pR = 40, pT = 32, pB = 56;
      var pw = W - pL - pR, ph = H - pT - pB;

      if (t < 1.4) st.setSubtitle('可行域边界内：目标仓位需要从 $-0.20$ 调仓至 $-0.35$');
      else if (t < 4.0) st.setSubtitle('净调仓路径：直接单向卖出 $u^- = 0.15$，换手成本最低');
      else if (t < 6.5) st.setSubtitle('若先买后卖对倒：先买 $u^+ = 0.05$ 再卖 $u^- = 0.20$，白白多付双倍手续费');
      else st.setSubtitle('一阶最优性自动消去对倒分量：保证 $u^+ \\cdot u^- = 0$，只做最小净换手');

      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = C.spot;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pL + 40, pT + ph - 26);
      ctx.lineTo(pL + pw - 40, pT + ph - 26);
      ctx.lineTo(pL + pw - 40, pT + 36);
      ctx.lineTo(pL + pw * 0.45, pT + 36);
      ctx.lineTo(pL + 40, pT + ph * 0.35);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      function mapX(x) { return pL + ((x - (-0.42)) / (0.05 - (-0.42))) * pw; }

      var yClean = pT + ph * 0.68;
      var yWash = pT + ph * 0.34;
      ctx.strokeStyle = 'rgba(148,163,184,0.3)';
      ctx.beginPath(); ctx.moveTo(pL, yClean); ctx.lineTo(pL + pw, yClean); ctx.stroke();
      ctx.fillStyle = C.muted;
      ctx.font = '11px ' + MONO;
      ctx.textAlign = 'center';
      [-0.40, -0.35, -0.20, -0.15, 0.00].forEach(function (v) {
        ctx.fillText(v.toFixed(2), mapX(v), yClean + 20);
      });

      var pClean = easeOutCubic(seg(t, 1.4, 3.8));
      var pWash = easeOutCubic(seg(t, 4.0, 6.2));
      var pCancel = easeInOutCubic(seg(t, 6.5, 8.2));

      if (pClean > 0) {
        var xStart = mapX(-0.20), xEnd = mapX(-0.35);
        var xNow = lerp(xStart, xEnd, pClean);
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(xStart, yClean); ctx.lineTo(xNow, yClean); ctx.stroke();
        ctx.fillStyle = C.fut;
        ctx.beginPath(); ctx.moveTo(xNow, yClean - 6); ctx.lineTo(xNow - 10, yClean); ctx.lineTo(xNow, yClean + 6); ctx.fill();
        dm(ctx, '$u^- = 0.15$（净换手 $0.15$）', (xStart + xEnd) / 2, yClean - 18, { size: 12, color: C.fut, weight: 'bold', align: 'center' });
      }

      if (pWash > 0 && pCancel < 0.85) {
        ctx.save();
        ctx.globalAlpha = pCancel > 0.5 ? (1 - seg(pCancel, 0.5, 0.85)) : 0.95;
        var delta = 0.05 * pCancel;
        var uPlus = 0.05 - delta;
        var uMinus = 0.20 - delta;
        var x0 = mapX(-0.20), x1 = mapX(-0.20 + uPlus), x2 = mapX(-0.35);

        ctx.strokeStyle = C.up;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x0, yWash - 10); ctx.lineTo(lerp(x0, x1, Math.min(1, pWash * 2)), yWash - 10); ctx.stroke();

        if (pWash > 0.45) {
          var f2 = seg(pWash, 0.45, 1.0);
          ctx.strokeStyle = C.down;
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x1, yWash + 10); ctx.lineTo(lerp(x1, x2, f2), yWash + 10); ctx.stroke();
        }

        var cost = (uPlus + uMinus).toFixed(2);
        var extra = (2 * uPlus).toFixed(2);
        dm(ctx, '对倒成本 ' + cost + '（多付 ' + extra + '）', (x0 + x2) / 2, yWash - 24, { size: 12, color: C.text, weight: 'bold', align: 'center' });
        ctx.restore();
      }

      if (pCancel > 0.4) {
        ctx.save();
        ctx.globalAlpha = seg(pCancel, 0.4, 1.0);
        dm(ctx, 'u^+ \\cdot u^- = 0', W / 2, pT + 18, { size: 14, color: C.spot, weight: 'bold', align: 'center', mathMode: true });
        ctx.restore();
      }
    });
  }

  // =========================================================================
  // Scene 34 (#w-wasserstein-socp): 搬土距离与蛋筒
  // =========================================================================
  function initWassersteinSocp(el) {
    createCinemaScene(el, '搬土距离与蛋筒', 8.5, 380, function (ctx, W, H, t, dur, st) {
      var pSand = easeOutCubic(seg(t, 0.0, 2.3));
      var pCone = easeInOutCubic(seg(t, 5.0, 7.8));

      if (t < 2.4) st.setSubtitle('Wasserstein 距离：把经验分布的沙堆搬运成真实分布所需的最少总功');
      else if (t < 5.0) st.setSubtitle('对偶等价：最坏分布扰动 $\\delta$ 自动对齐仓位 $x$，额外风险封顶为 $\\rho\\|x\\|_2$');
      else st.setSubtitle('二阶锥约束（蛋筒）：$\\sqrt{x_1^2 + x_2^2} \\le t$，可由凸优化求解器毫秒级求解');

      if (t < 3.2) {
        ctx.save();
        ctx.globalAlpha = t < 2.4 ? 1 : 1 - seg(t, 2.4, 3.2);
        var sx1 = W * 0.28, sx2 = W * 0.72, sy = H * 0.62;
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath(); ctx.moveTo(sx1 - 60, sy); ctx.quadraticCurveTo(sx1, sy - 90, sx1 + 60, sy); ctx.fill();
        ctx.fillStyle = 'rgba(148,163,184,0.22)';
        ctx.beginPath(); ctx.moveTo(sx2 - 60, sy); ctx.quadraticCurveTo(sx2, sy - 90, sx2 + 60, sy); ctx.fill();

        for (var g = 0; g < 16; g++) {
          var u = clamp01((pSand * 1.4 - g * 0.03));
          var gx = lerp(sx1 + (g % 5 - 2) * 10, sx2 + (g % 5 - 2) * 10, easeInOutCubic(u));
          var gy = sy - 20 - Math.sin(u * Math.PI) * 55 - (g % 3) * 12;
          ctx.fillStyle = C.spot;
          ctx.beginPath(); ctx.arc(gx, gy, 3, 0, Math.PI * 2); ctx.fill();
        }
        dm(ctx, '经验分布 → 真实分布（总功 = 搬土距离）', W / 2, sy + 28, { size: 12, color: C.text, align: 'center' });
        ctx.restore();
      }

      if (t >= 2.4) {
        var cx = W * 0.50, cy = lerp(H * 0.48, H * 0.72, pCone);
        var R = 74;
        var tilt = lerp(1.0, 0.34, pCone);

        if (pCone > 0) {
          var topY = cy - 160 * pCone;
          var topR = R * 1.45;
          ctx.save();
          ctx.fillStyle = 'rgba(192,132,252,0.10)';
          ctx.strokeStyle = C.put;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx - topR, topY);
          ctx.ellipse(cx, topY, topR, topR * 0.34, 0, Math.PI, 0, true);
          ctx.lineTo(cx, cy);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = C.thresh;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.ellipse(cx, topY, topR, topR * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          dm(ctx, '\\sqrt{x_1^2 + x_2^2} \\le t', cx, topY - topR * 0.34 - 16, { size: 13, color: C.text, weight: 'bold', align: 'center', mathMode: true });
          dm(ctx, 't', cx + 10, (cy + topY) / 2, { size: 11, color: C.muted, align: 'left', mathMode: true });
          dm(ctx, 'x_{\\text{fut}}', cx + R + 12, cy + 12, { size: 11, color: C.fut, align: 'left', mathMode: true });
          dm(ctx, 'x_{\\text{put}}', cx - R - 12, cy + 12, { size: 11, color: C.put, align: 'right', mathMode: true });
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = lerp(1, 0.45, pCone);
        ctx.strokeStyle = C.thresh;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, cy, R, R * tilt, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        var xAng = -0.6;
        var xLen = R * 1.25;
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(xAng) * xLen, cy + Math.sin(xAng) * xLen * tilt);
        ctx.stroke();

        var dAng = lerp(xAng + Math.PI * 1.2, xAng, easeInOutCubic(seg(t, 2.8, 4.6)));
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(dAng) * R, cy + Math.sin(dAng) * R * tilt);
        ctx.stroke();

        if (pCone < 0.5) {
          dm(ctx, '\\delta^\\top x \\le \\rho\\|x\\|_2\\;(\\rho=0.05)', cx + R + 16, cy, { size: 12, color: C.spot, weight: 'bold', align: 'left', mathMode: true });
        }
        ctx.restore();
      }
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

    createCinemaScene(el, '水位线与回撤', 9.0, 380, function (ctx, W, H, t, dur, st) {
      var pNav = easeOutCubic(seg(t, 0.0, 3.0));
      var pTrough = easeOutCubic(seg(t, 3.0, 4.8));
      var pPairs = easeOutCubic(seg(t, 5.0, 6.8));
      var pAnn = easeOutCubic(seg(t, 7.0, 8.6));

      if (t < 3.0) st.setSubtitle('白色阶梯线记录历史最高水位线（HWM），绿色阴影是净值相对高点的回撤水深');
      else if (t < 5.0) st.setSubtitle('最大回撤 $-23.63\\%$ 后，必须上涨 $+30.94\\%$ 才能收复失地');
      else if (t < 7.0) st.setSubtitle('回撤与回本天然不对称：跌 $50\\%$ 需要涨 $100\\%$ 才能回本');
      else st.setSubtitle('业绩年化口径：日收益按交易日数 $\\times 252$，日波动率按 $\\times\\sqrt{252} = 15.87$ 缩放');

      var pL = 52, pR = 32, pT = 24, pB = 52;
      var pw = W - pL - pR, ph = H - pT - pB;
      var topH = ph * 0.54;
      drawGrid(ctx, pL, pT, pw, topH, 6, 3);

      var n = nav.length;
      var yMin = 0.78, yMax = 1.65;
      function mapX(i) { return pL + (i / (n - 1)) * pw; }
      function mapY(v) { return pT + topH - ((v - yMin) / (yMax - yMin)) * topH; }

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
      for (var j = lim - 1; j >= 0; j--) {
        ctx.lineTo(mapX(j), mapY(nav[j]));
      }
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
        dm(ctx, '-23.63\\%', tx + 8, tyBot + 14, { size: 11, color: C.down, weight: 'bold', align: 'left', mathMode: true });

        ctx.strokeStyle = C.up;
        ctx.beginPath(); ctx.moveTo(tx + 74, tyBot); ctx.lineTo(tx + 74, tyTop - (tyBot - tyTop) * 0.31); ctx.stroke();
        dm(ctx, '+30.94\\%', tx + 80, tyTop - 16, { size: 11, color: C.up, weight: 'bold', align: 'left', mathMode: true });
        ctx.restore();
      }

      var botY = pT + topH + 26;
      var botH = ph - topH - 26;
      if (pPairs > 0) {
        // Legend for paired bars
        ctx.fillStyle = C.down; ctx.fillRect(pL, botY - 12, 10, 8);
        dm(ctx, '回撤幅度', pL + 14, botY - 8, { size: 10, color: C.down, align: 'left' });
        ctx.fillStyle = C.up; ctx.fillRect(pL + 72, botY - 12, 10, 8);
        dm(ctx, '回本所需涨幅', pL + 86, botY - 8, { size: 10, color: C.up, align: 'left' });
        var pairs = [
          ['-10%', '+11.1%'], ['-20%', '+25.0%'], ['-30%', '+42.9%'], ['-50%', '+100%']
        ];
        var gw = (pw * 0.54) / 4;
        for (var p = 0; p < 4; p++) {
          var gx = pL + p * gw;
          var ddFrac = [0.1, 0.2, 0.3, 0.5][p];
          var recFrac = [0.111, 0.25, 0.429, 1.0][p];
          ctx.fillStyle = C.down;
          ctx.fillRect(gx + 6, botY + botH - ddFrac * botH * pPairs, 14, ddFrac * botH * pPairs);
          ctx.fillStyle = C.up;
          ctx.fillRect(gx + 24, botY + botH - recFrac * botH * pPairs, 14, recFrac * botH * pPairs);
          ctx.fillStyle = C.muted;
          ctx.font = '10px ' + MONO;
          ctx.textAlign = 'center';
          ctx.fillText(pairs[p][0] + '/' + pairs[p][1], gx + 22, botY + botH + 14);
        }
      }

      if (pAnn > 0) {
        var ax = pL + pw * 0.62, aw = pw * 0.36;
        ctx.save();
        ctx.globalAlpha = pAnn;
        dm(ctx, '年化收益：$\\times 252$', ax, botY + 20, { size: 11.5, color: C.text, align: 'left' });
        ctx.fillStyle = C.spot;
        ctx.fillRect(ax, botY + 30, aw * pAnn, 10);
        dm(ctx, '年化波动：$\\times\\sqrt{252} = 15.87$', ax, botY + 60, { size: 11.5, color: C.text, align: 'left' });
        ctx.fillStyle = C.fut;
        ctx.fillRect(ax, botY + 70, aw * 0.24 * pAnn, 10);
        ctx.restore();
      }
    });
  }

  // =========================================================================
  // Scene 41 (#w-qlike-cliff): QLIKE 不对称悬崖
  // =========================================================================
  function initQlikeCliff(el) {
    createCinemaScene(el, 'QLIKE 不对称悬崖', 8.0, 380, function (ctx, W, H, t, dur, st) {
      var pL = 52, pR = 140, pT = 28, pB = 56;
      var pw = W - pL - pR, ph = H - pT - pB;
      drawGrid(ctx, pL, pT, pw, ph, 5, 4);

      if (t < 2.3) st.setSubtitle('QLIKE 损失曲线 $f(r) = r - \\ln r - 1$：在准确预测点 $r = 1$ 处取最小值 $0$');
      else if (t < 5.3) st.setSubtitle('重罚低估、轻罚高估：高估 $50\\%$ 仅罚 $0.0721$，低估 $4\\times$ 惩罚飙升至 $22.4\\times$！');
      else st.setSubtitle('实证对比：Chronos-2 LoRA 平均 QLIKE $0.591$ 显著优于基线 $0.648$（DM 检验过 $\\pm 1.96$）');

      function mapX(r) { return pL + ((r - 0.3) / (4.5 - 0.3)) * pw; }
      function mapY(v) { return pT + ph - (v / 2.0) * ph; }

      var pCurve = easeOutCubic(seg(t, 0.0, 2.3));
      var pBalls = easeOutCubic(seg(t, 2.5, 5.2));
      var pBars = easeOutCubic(seg(t, 5.5, 7.6));

      ctx.strokeStyle = C.model;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      var N = 100, lim = Math.max(4, Math.floor(N * pCurve));
      for (var i = 0; i <= lim; i++) {
        var r = lerp(0.3, 4.5, i / N);
        var f = r - Math.log(r) - 1;
        if (i === 0) ctx.moveTo(mapX(r), mapY(f)); else ctx.lineTo(mapX(r), mapY(f));
      }
      ctx.stroke();

      dm(ctx, 'f(r) = r - \\ln r - 1', pL + 10, pT + 14, { size: 12, color: C.model, align: 'left', mathMode: true });

      if (pCurve > 0.2) {
        ctx.fillStyle = C.spot;
        ctx.beginPath(); ctx.arc(mapX(1), mapY(0), 5, 0, Math.PI * 2); ctx.fill();
        dm(ctx, 'r=1\\;(0)', mapX(1), mapY(0) + 16, { size: 11, color: C.spot, align: 'center', mathMode: true });
      }

      var balls = [
        { r: 0.6667, val: 0.0721, mult: '高估 50%', col: C.fut, at: 0.0 },
        { r: 2.0, val: 0.3069, mult: '4.3\\times', col: C.spot, at: 0.33 },
        { r: 4.0, val: 1.6137, mult: '22.4\\times', col: C.up, at: 0.66 }
      ];
      for (var b = 0; b < 3; b++) {
        var bp = clamp01((pBalls - balls[b].at) / 0.34);
        if (bp <= 0) continue;
        var bx = mapX(balls[b].r), by = mapY(balls[b].val * bp);
        ctx.fillStyle = balls[b].col;
        ctx.beginPath(); ctx.arc(bx, by, 5.5, 0, Math.PI * 2); ctx.fill();
        dm(ctx, (balls[b].val * bp).toFixed(4), bx, by - 14, { size: 11, color: balls[b].col, weight: 'bold', align: 'center', mathMode: true });
        if (bp > 0.7) {
          dm(ctx, balls[b].mult, bx, by - 28, { size: 11, color: balls[b].col, weight: 'bold', align: 'center', mathMode: b > 0 });
        }
      }

      if (pBars > 0) {
        var rx = W - 118, ry0 = pT + ph;
        ctx.save();
        ctx.globalAlpha = pBars;
        var h1 = (0.591 / 0.8) * (ph * 0.55) * pBars;
        var h2 = (0.648 / 0.8) * (ph * 0.55) * pBars;
        ctx.fillStyle = C.model;
        ctx.fillRect(rx, ry0 - h1, 26, h1);
        ctx.fillStyle = C.muted;
        ctx.fillRect(rx + 42, ry0 - h2, 26, h2);

        dm(ctx, '0.591', rx + 13, ry0 - h1 - 10, { size: 11, color: C.text, weight: 'bold', align: 'center', mathMode: true });
        dm(ctx, '0.648', rx + 55, ry0 - h2 - 10, { size: 11, color: C.text, weight: 'bold', align: 'center', mathMode: true });
        ctx.fillStyle = C.muted;
        ctx.font = '10px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText('LoRA', rx + 13, ry0 + 14);
        ctx.fillText('基准', rx + 55, ry0 + 14);
        dm(ctx, '\\text{DM }\\pm 1.96', rx + 34, pT + 20, { size: 11, color: C.muted, align: 'center', mathMode: true });
        ctx.restore();
      }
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

    createCinemaScene(el, '参数高原与容量', 9.0, 380, function (ctx, W, H, t, dur, st) {
      var pPlat = easeOutCubic(seg(t, 0.0, 3.2));
      var pCap = easeOutCubic(seg(t, 3.5, 6.8));
      var pZero = easeOutCubic(seg(t, 7.0, 8.6));

      if (t < 3.4) st.setSubtitle('参数稳健性：超参数在 $\\pm 20\\%$ 联合扰动下形成平坦高原，夏普稳居 $0.576$–$0.614$');
      else if (t < 7.0) st.setSubtitle('资金容量检验：保证金峰值仅 $11.46\\%$（远低于 $30\\%$ 红线），日均成交占比峰值 $2.86\\%$');
      else st.setSubtitle('$1.00$ 亿元规模下连续实盘模拟 $1,995$ 个交易日：$0$ 次保证金违约！');

      var lx0 = 42, lw = W * 0.38, ly0 = 50, lh = H - 114;
      drawGrid(ctx, lx0, ly0, lw, lh, 4, 3);
      dm(ctx, '$\\pm 20\\%$ 联合扰动高原', lx0, ly0 - 14, { size: 12, color: C.text, align: 'left' });

      if (pPlat > 0) {
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 3;
        ctx.beginPath();
        var pts = 40, lim = Math.max(2, Math.floor(pts * pPlat));
        for (var i = 0; i <= lim; i++) {
          var u = i / pts;
          var x = lx0 + u * lw;
          var sh = 0.6137 - 0.037 * Math.pow(Math.abs(u - 0.5) * 2, 2.2);
          var y = ly0 + lh - (sh / 0.80) * lh;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        dm(ctx, '-20\\%', lx0, ly0 + lh + 14, { size: 11, color: C.muted, align: 'left', mathMode: true });
        dm(ctx, '+20\\%', lx0 + lw, ly0 + lh + 14, { size: 11, color: C.muted, align: 'right', mathMode: true });
        dm(ctx, '\\text{Sharpe } 0.576\\text{–}0.614', lx0 + lw / 2, ly0 + 24, { size: 11.5, color: C.spot, weight: 'bold', align: 'center', mathMode: true });
      }

      if (pCap > 0) {
        var rx0 = W * 0.48, rw = W - rx0 - 36;
        var tank1W = rw * 0.62, tank2W = rw * 0.28;
        var ty0 = 50, th = H - 114;

        ctx.save();
        ctx.globalAlpha = pCap;
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.strokeRect(rx0, ty0, tank1W, th);
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = C.thresh;
        ctx.beginPath(); ctx.moveTo(rx0, ty0 + 4); ctx.lineTo(rx0 + tank1W, ty0 + 4); ctx.stroke();
        ctx.setLineDash([]);
        dm(ctx, '保证金上限 $30\\%$', rx0 + 6, ty0 + 18, { size: 11, color: C.thresh, align: 'left' });

        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        var mLim = Math.floor(margin.length * pCap);
        for (var m = 0; m < mLim; m++) {
          var mx = rx0 + (m / (margin.length - 1)) * tank1W;
          var my = ty0 + th - (Math.min(margin[m], 30) / 30) * th;
          if (m === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
        }
        ctx.stroke();
        dm(ctx, '峰值 $11.46\\%$ · 均值 $0.76\\%$', rx0 + 6, ty0 + 36, { size: 10.5, color: C.fut, align: 'left' });

        var tx2 = rx0 + tank1W + 18;
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.strokeRect(tx2, ty0, tank2W, th);
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = C.thresh;
        ctx.beginPath(); ctx.moveTo(tx2, ty0 + 4); ctx.lineTo(tx2 + tank2W, ty0 + 4); ctx.stroke();
        ctx.setLineDash([]);
        var advH = (2.86 / 10) * th * pCap;
        ctx.fillStyle = 'rgba(192,132,252,0.55)';
        ctx.fillRect(tx2 + 2, ty0 + th - advH, tank2W - 4, advH);
        dm(ctx, 'ADV 峰值', tx2 + tank2W / 2, ty0 + 18, { size: 10.5, color: C.put, align: 'center' });
        dm(ctx, '2.86\\%', tx2 + tank2W / 2, ty0 + th - advH - 10, { size: 11, color: C.put, weight: 'bold', align: 'center', mathMode: true });
        ctx.restore();
      }

      if (pZero > 0) {
        ctx.save();
        ctx.globalAlpha = pZero;
        dm(ctx, '$1.00$ 亿 · $0$ 次违约 / $1,995$ 日', W - 36, H - 36, { size: 12, color: C.model, weight: 'bold', align: 'right' });
        ctx.restore();
      }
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
