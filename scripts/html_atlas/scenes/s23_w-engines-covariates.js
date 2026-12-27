/**
 * Scene 23 (#w-engines-covariates): 三引擎演进与 11 维真实市场信号
 * Ultra-wide 2600x420 3B1B Cinema Panorama (zoom = 1.0, >= 56px safe margins)
 * Uses math_canvas.js primitives: createStudioStage, applyTrackCamera,
 * drawTVCandles, drawMath, cam.reset(ctx).
 *
 * Registers: window.SCENE_STUDIO['w-engines-covariates']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    panel: '#0f1626',
    spot: '#f7b731',   // 510880 / Chronos-2 LoRA gold
    up: '#ef5350',     // Bolt-Tiny / crash red
    down: '#26a69a',   // TV down / calm green
    fut: '#38bdf8',    // 历史抽样 (SAA) / Basis cyan
    put: '#c084fc',    // IV purple
    ivory: '#f8fafc',
    text: '#e2e8f0',
    title: '#94a3b8',
    muted: '#64748b',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.36)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = '"JetBrains Mono",ui-monospace,Consolas,monospace';

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seg(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp01((p - a) / (b - a));
  }

  function easeOutCubic(t) {
    var u = 1 - clamp01(t);
    return 1 - u * u * u;
  }

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r || 6, w * 0.5, h * 0.5);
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

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '700') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, opts || {});
    } else {
      var o = opts || {};
      drawTag(ctx, expr.replace(/\\text\{([^}]*)\}/g, '$1').replace(/[$\\{}]/g, ''), x, y, {
        size: o.size || 11,
        color: o.color || C.text,
        align: o.align || 'left',
        baseline: o.baseline || 'middle',
        mono: true
      });
    }
  }

  function drawGrid(ctx, x, y, w, h, cols, rows) {
    ctx.save();
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    for (var i = 0; i <= cols; i++) {
      var gx = x + (w * i) / cols;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
    for (var j = 0; j <= rows; j++) {
      var gy = y + (h * j) / rows;
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }
    ctx.restore();
  }

  function resolveCandles510880(data) {
    var src = null;
    if (data && data.ewma_real) src = data.ewma_real;
    else if (root.ATLAS_DATA && root.ATLAS_DATA.ewma_real) src = root.ATLAS_DATA.ewma_real;

    var rets = [];
    var dates = [];
    var startIdx = 36;
    var count = 28;
    if (src && Array.isArray(src.ret_1d_pct) && src.ret_1d_pct.length >= startIdx + count) {
      for (var k = startIdx; k < startIdx + count; k++) {
        rets.push(src.ret_1d_pct[k]);
        dates.push((src.dates && src.dates[k]) || ('D' + k));
      }
    } else {
      var fb = [
        0.32, -0.18, 0.45, 0.12, -0.25, 0.28, -0.10, 0.19, -0.34, 0.41,
        -0.15, 0.22, -0.08, 0.30, -0.42, -0.35, -0.68, -1.15, -1.85, -2.40,
        -3.10, -8.97, 1.45, -3.65, -2.10, 1.12, -1.80, 0.65
      ];
      for (var i = 0; i < fb.length; i++) {
        rets.push(fb[i]);
        dates.push('D' + (i + 1));
      }
    }

    var candles = [];
    var price = 3.05;
    var minP = price;
    var maxP = price;
    for (var j = 0; j < rets.length; j++) {
      var r = rets[j];
      var op = price;
      var cl = op * (1 + r / 100);
      var body = Math.abs(cl - op);
      var wick = Math.max(0.008, body * 0.30);
      var hi = Math.max(op, cl) + wick * (0.45 + 0.25 * Math.abs(Math.sin(j * 1.4)));
      var lo = Math.min(op, cl) - wick * (0.45 + 0.25 * Math.abs(Math.cos(j * 1.7)));
      candles.push({ o: op, h: hi, l: lo, c: cl, r: r, date: dates[j] });
      if (hi > maxP) maxP = hi;
      if (lo < minP) minP = lo;
      price = cl;
    }
    var pad = (maxP - minP) * 0.08 || 0.05;
    return {
      candles: candles,
      minPrice: minP - pad,
      maxPrice: maxP + pad,
      crashIdx: Math.min(candles.length - 4, 21)
    };
  }

  root.SCENE_STUDIO['w-engines-covariates'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var market510880 = resolveCandles510880(data);
    var nC = market510880.candles.length;

    // Pre-computed aligned TV indicator series for Zone 2 (28 bars)
    var ivSeries = [];
    var skewSeries = [];
    var basisSeries = [];
    for (var idx = 0; idx < nC; idx++) {
      var u = idx / Math.max(1, nC - 1);
      var preRamp = easeInOutCubic(seg(u, 0.38, 0.78));
      var spike = Math.exp(-Math.pow((u - 0.78) / 0.14, 2));
      ivSeries.push(13.5 + preRamp * 21.5 + spike * 7.8 + Math.sin(idx * 1.3) * 0.8);
      skewSeries.push(1.05 + preRamp * 0.62 + spike * 0.18 + Math.cos(idx * 1.7) * 0.04);
      basisSeries.push(-0.22 - preRamp * 0.68 - spike * 0.16 + Math.sin(idx * 0.9) * 0.05);
    }

    // 2600x420 panorama with zoom = 1.0 and >= 56px safe margins inside every zone
    var keyframes = [
      { p: 0.00, cx: 360,  cy: 210, zoom: 1.0 },
      { p: 0.28, cx: 360,  cy: 210, zoom: 1.0 },
      { p: 0.38, cx: 1300, cy: 210, zoom: 1.0 },
      { p: 0.68, cx: 1300, cy: 210, zoom: 1.0 },
      { p: 0.78, cx: 2240, cy: 210, zoom: 1.0 },
      { p: 1.00, cx: 2240, cy: 210, zoom: 1.0 }
    ];

    var rvPts = [
      [0.00, 11.2], [0.15, 10.6], [0.30, 10.4], [0.45, 9.9], [0.60, 10.3],
      [0.70, 10.13], [0.75, 24.0], [0.82, 37.5], [0.92, 41.2], [1.00, 39.8]
    ];

    function evalPiecewise(pts, u) {
      if (u <= pts[0][0]) return pts[0][1];
      for (var k = 1; k < pts.length; k++) {
        if (u <= pts[k][0]) {
          var t = (u - pts[k - 1][0]) / Math.max(1e-6, pts[k][0] - pts[k - 1][0]);
          return lerp(pts[k - 1][1], pts[k][1], t);
        }
      }
      return pts[pts.length - 1][1];
    }

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.280,
        text: '为什么一定要引入外部市场信号？如果只看历史价格，无论是轻量预训练时序底座 $\\text{Chronos Bolt-Tiny}$（误差 $0.648$），还是历史样本平均基线 $\\text{SAA}$（$0.594$），在 $t_0$ 突袭后都会严重滞后，撕开大片红色误差带。'
      },
      {
        p0: 0.280, p1: 0.480,
        text: '转到同步行情面板：除了 $510880$ 本身的 K 线，我们引入隐含波动率（$\\text{IV}$）、期权偏度（$\\text{Skew}$，即虚值认沽相对认购的恐慌溢价）与期货贴水（$\\text{Basis}$）等 $11$ 维实时市场信号。'
      },
      {
        p0: 0.480, p1: 0.680,
        text: '时间游标往前推进到 $t_0$ 暴跌之前，期权和期货盘面就已经先一步异动——隐波抬头、偏度飙升、贴水走阔，瞬间触发 $11$ 路彩色信号粒子向右发射。'
      },
      {
        p0: 0.680, p1: 1.010,
        text: '这 $11$ 路前瞻信号注入 $\\text{Chronos-2 LoRA}$ 后，金色预测线在 $t_0$ 之前就提前 $\\Delta t$ 抬升；最终 $\\text{QLIKE}$ 波动率预测损失压到全场最低的 $0.591$（越低越准），稳压 $\\text{SAA}$ 与 $\\text{Bolt-Tiny}$。'
      }
    ];

    var state = root.createStudioStage(el, {
      subtitles: SUBTITLES,
      height: 420,
      duration: 10.0,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = root.applyTrackCamera(ctx, w, h, 2600, 420, keyframes, p);
        var crashPulseZ1 = seg(p, 0.08, 0.24);
        var shakeImp = crashPulseZ1 > 0 && crashPulseZ1 < 1 ? Math.sin(crashPulseZ1 * Math.PI) * 0.65 : 0;
        var shake = (typeof root.applyImpactShake === 'function' && shakeImp > 0.02)
          ? root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 3.0 })
          : null;
        cam.apply(ctx);

        function qlikeBarW(val, maxW) {
          return maxW * (val / 0.70);
        }

        var pZ1 = easeOutCubic(seg(p, 0.00, 0.22));
        var pZ2 = easeOutCubic(seg(p, 0.30, 0.50));
        var pZ3 = easeOutCubic(seg(p, 0.70, 0.86));
        var pPulse = seg(p, 0.32, 1.00);

        // ===================================================================
        // ZONE 1 (view [0..720], safe [56..664], y [56..364]):
        // Error Area Growth -> Particle Pumping QLIKE Bars
        // ===================================================================
        var z1L = 88, z1T = 58, z1W = 370, z1H = 276;
        drawGrid(ctx, z1L, z1T, z1W, z1H, 6, 4);

        function z1X(u) { return z1L + u * z1W; }
        function z1Y(vol) { return z1T + z1H - ((vol - 5) / 45) * z1H; }

        [10, 20, 30, 40].forEach(function (v) {
          drawMathSafe(ctx, v + '\\%', z1L - 8, z1Y(v), {
            size: 10, color: C.muted, align: 'right', baseline: 'middle', mathMode: true
          });
        });

        drawTag(ctx, 't-20', z1X(0.04), 350, { size: 9.5, color: C.muted, mono: true, align: 'left' });
        drawTag(ctx, 't0',   z1X(0.70), 350, { size: 9.5, color: C.up,    mono: true, align: 'center' });
        drawTag(ctx, 't+5',  z1X(0.96), 350, { size: 9.5, color: C.muted, mono: true, align: 'right' });

        // Crash cliff dashed line at u = 0.70
        var cliffX = z1X(0.70);
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(239,83,80,0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cliffX, z1T);
        ctx.lineTo(cliffX, z1T + z1H);
        ctx.stroke();
        ctx.restore();

        // Growing Red Error Area between True RV & Bolt-Tiny forecast after t0
        var errGrow = easeOutCubic(seg(p, 0.04, 0.24));
        if (errGrow > 0.02) {
          var uEnd = lerp(0.70, 0.96, errGrow);
          ctx.save();
          ctx.fillStyle = 'rgba(239,83,80,0.26)';
          ctx.beginPath();
          ctx.moveTo(z1X(0.70), z1Y(evalPiecewise(rvPts, 0.70)));
          for (var eu = 0.70; eu <= uEnd + 0.001; eu += 0.03) {
            var cu = Math.min(uEnd, eu);
            ctx.lineTo(z1X(cu), z1Y(evalPiecewise(rvPts, cu)));
          }
          for (var bu = uEnd; bu >= 0.70 - 0.001; bu -= 0.03) {
            var cbu = Math.max(0.70, bu);
            var boltY = lerp(12.2, 13.0, (cbu - 0.04) / 0.92);
            ctx.lineTo(z1X(cbu), z1Y(boltY));
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // True RV curve
        ctx.save();
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (var i = 0; i < rvPts.length; i++) {
          var rx = z1X(rvPts[i][0]), ry = z1Y(rvPts[i][1]);
          if (i === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
        ctx.restore();

        // Bolt-Tiny (red dashed) & SAA (cyan dashed) lagging flat across the cliff
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.65 * pZ1;
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = C.up;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(z1X(0.04), z1Y(12.2));
        ctx.lineTo(z1X(0.96), z1Y(13.0));
        ctx.stroke();

        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = C.fut;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(z1X(0.04), z1Y(11.0));
        ctx.lineTo(z1X(0.70), z1Y(10.5));
        ctx.lineTo(z1X(0.96), z1Y(17.5));
        ctx.stroke();
        ctx.setLineDash([]);

        // Concise inline curve labels on Zone 1 chart
        drawTag(ctx, '真实波动 RV', z1X(0.84), z1Y(43.8), { size: 9.5, color: C.ivory, align: 'center' });
        drawTag(ctx, 'Bolt-Tiny 滞后', z1X(0.32), z1Y(16.0), { size: 9.5, color: C.up, align: 'center' });
        drawTag(ctx, '历史抽样 (SAA)', z1X(0.32), z1Y(7.0), { size: 9.5, color: C.fut, align: 'center' });
        ctx.restore();

        // Right-side QLIKE bars pumped by error particles (x = 476..664, exact same bw1=188 scale as Frame 3!)
        var bx1 = 476, bw1 = 188;
        var bar1W = qlikeBarW(0.648, bw1) * (0.25 + 0.75 * pZ1);
        var bar2W = qlikeBarW(0.594, bw1) * (0.25 + 0.75 * pZ1);

        // Impact flash right at the t0 crash cliff
        if (typeof root.drawImpactFlash === 'function' && crashPulseZ1 > 0.02 && crashPulseZ1 < 0.98) {
          root.drawImpactFlash(ctx, cliffX, z1Y(24.0), 34, crashPulseZ1, { color: C.up, sparks: 8 });
        }

        // Particles converting red error area into QLIKE bars (strictly >= 10px clear of "历史抽样" at y=184!)
        if (errGrow > 0.05) {
          ctx.save();
          for (var ep = 0; ep < 6; ep++) {
            var euP = (p * 3.8 + ep * 0.17) % 1;
            var srcU = 0.74 + (ep % 3) * 0.07;
            var srcX = z1X(srcU);
            var isTopBar = ep % 2 === 0;
            var srcY = isTopBar
              ? z1Y(lerp(28.0, evalPiecewise(rvPts, srcU), 0.65))
              : z1Y(lerp(13.0, 20.0, 0.35));
            var tgtBarY = isTopBar ? 116 : 208;
            var tgtBarX = bx1 + (isTopBar ? bar1W : bar2W) * 0.55;
            var pxE = lerp(srcX, tgtBarX, easeInOutCubic(euP));
            var ctrlYE = isTopBar
              ? Math.min(srcY, tgtBarY) - 24
              : Math.max(srcY, 224) + 24;
            var pyE = (1 - euP) * (1 - euP) * srcY + 2 * (1 - euP) * euP * ctrlYE + euP * euP * tgtBarY;
            ctx.globalAlpha = Math.sin(euP * Math.PI) * 0.9;
            ctx.fillStyle = isTopBar ? C.up : C.fut;
            ctx.beginPath();
            ctx.arc(pxE, pyE, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Clean single-label error bars (NO ①②, no premature QLIKE!)
        drawTag(ctx, '预测误差 ↓', bx1, 66, { size: 10.5, color: C.title, align: 'left' });
        drawTag(ctx, 'Bolt-Tiny', bx1, 92, { size: 10.5, color: C.ivory, align: 'left', mono: true });
        ctx.fillStyle = C.up;
        roundRectPath(ctx, bx1, 108, bar1W, 16, 4);
        ctx.fill();
        drawMathSafe(ctx, '0.648', bx1 + bar1W, 92, {
          size: 10.5, color: C.up, align: 'right', baseline: 'middle', mathMode: true
        });

        drawTag(ctx, '历史抽样 (SAA)', bx1, 184, { size: 10.5, color: C.ivory, align: 'left' });
        ctx.fillStyle = C.fut;
        roundRectPath(ctx, bx1, 200, bar2W, 16, 4);
        ctx.fill();
        drawMathSafe(ctx, '0.594', bx1 + bar2W, 184, {
          size: 10.5, color: C.fut, align: 'right', baseline: 'middle', mathMode: true
        });

        // ===================================================================
        // ZONE 2 (view [940..1660], safe [996..1604], y [56..356]):
        // Synchronized Vertical Time Cursor sweeping 510880, IV, Skew, Basis
        // -> firing 11 colored particles along tethers when anomalies hit
        // ===================================================================
        var tvX = 1072, tvW = 282;
        var p1Y = 56,  p1H = 98;    // 510880 TV K-lines
        var p2Y = 162, p2H = 58;    // IV sub-pane
        var p3Y = 228, p3H = 58;    // Skew sub-pane
        var p4Y = 294, p4H = 58;    // Basis sub-pane

        ctx.save();
        ctx.globalAlpha = Math.max(0.32, pZ2);

        [
          { y: p1Y, h: p1H },
          { y: p2Y, h: p2H },
          { y: p3Y, h: p3H },
          { y: p4Y, h: p4H }
        ].forEach(function (pn) {
          roundRectPath(ctx, tvX, pn.y, tvW, pn.h, 4);
          ctx.fillStyle = 'rgba(15,22,38,0.85)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(148,163,184,0.14)';
          ctx.lineWidth = 1;
          ctx.stroke();
        });

        // 1. Authentic 510880 TV K-lines
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, market510880.candles, tvX + 4, p1Y + 6, tvW - 8, p1H - 12, {
            minPrice: market510880.minPrice,
            maxPrice: market510880.maxPrice,
            gridLines: 3,
            highlightIdx: market510880.crashIdx
          });
        }
        drawTag(ctx, '510880', tvX - 10, p1Y + p1H * 0.5, { size: 11, color: C.spot, align: 'right', mono: true });

        // 2. Aligned IV Sub-Pane
        drawGrid(ctx, tvX, p2Y, tvW, p2H, 4, 2);
        drawTag(ctx, 'IV 隐波', tvX - 10, p2Y + p2H * 0.5, { size: 10.5, color: C.put, align: 'right' });
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (var ivI = 0; ivI < nC; ivI++) {
          var ivx = tvX + 6 + (ivI / (nC - 1)) * (tvW - 12);
          var ivy = p2Y + p2H - 8 - ((ivSeries[ivI] - 10) / 36) * (p2H - 16);
          if (ivI === 0) ctx.moveTo(ivx, ivy); else ctx.lineTo(ivx, ivy);
        }
        ctx.stroke();

        // 3. Aligned Skew Sub-Pane
        drawGrid(ctx, tvX, p3Y, tvW, p3H, 4, 2);
        drawTag(ctx, 'Skew 偏度', tvX - 10, p3Y + p3H * 0.5, { size: 10.5, color: C.up, align: 'right' });
        var stepBar = (tvW - 12) / nC;
        for (var skI = 0; skI < nC; skI++) {
          var skH = ((skewSeries[skI] - 0.95) / 1.0) * (p3H - 14);
          var skX = tvX + 6 + skI * stepBar;
          ctx.fillStyle = skewSeries[skI] > 1.4 ? 'rgba(239,83,80,0.75)' : 'rgba(247,183,49,0.45)';
          ctx.fillRect(skX, p3Y + p3H - 6 - Math.max(2, skH), Math.max(2, stepBar * 0.65), Math.max(2, skH));
        }

        // 4. Aligned Basis Sub-Pane
        drawGrid(ctx, tvX, p4Y, tvW, p4H, 4, 2);
        drawTag(ctx, 'Basis 基差', tvX - 10, p4Y + p4H * 0.5, { size: 10.5, color: C.fut, align: 'right' });
        for (var baI = 0; baI < nC; baI++) {
          var baH = (Math.abs(basisSeries[baI]) / 1.2) * (p4H - 18);
          var baX = tvX + 6 + baI * stepBar;
          ctx.fillStyle = 'rgba(56,189,248,0.62)';
          ctx.fillRect(baX, p4Y + 10, Math.max(2, stepBar * 0.65), Math.max(2, baH));
        }

        // Faint t0 dashed reference across all 4 panes
        var t0U = market510880.crashIdx / Math.max(1, nC - 1);
        var t0X2 = tvX + 6 + t0U * (tvW - 12);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(239,83,80,0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(t0X2, p1Y);
        ctx.lineTo(t0X2, p4Y + p4H);
        ctx.stroke();
        ctx.restore();
        drawTag(ctx, 't0', t0X2, p4Y + p4H + 11, { size: 9, color: C.up, align: 'center', mono: true });

        // ONE synchronized vertical time cursor sweeping across all 4 sub-panes
        var sweepU = lerp(0.16, 0.84, easeInOutCubic(seg(p, 0.34, 0.66)));
        var curX2 = tvX + 6 + sweepU * (tvW - 12);
        var anomalyActive = sweepU >= 0.40;
        ctx.save();
        ctx.strokeStyle = anomalyActive ? C.spot : 'rgba(248,250,252,0.55)';
        ctx.lineWidth = anomalyActive ? 2.0 : 1.4;
        ctx.beginPath();
        ctx.moveTo(curX2, p1Y);
        ctx.lineTo(curX2, p4Y + p4H);
        ctx.stroke();

        if (anomalyActive) {
          var curIdx = Math.min(nC - 1, Math.max(0, Math.round(sweepU * (nC - 1))));
          var ivDotY = p2Y + p2H - 8 - ((ivSeries[curIdx] - 10) / 36) * (p2H - 16);
          var skDotY = p3Y + p3H - 6 - ((skewSeries[curIdx] - 0.95) / 1.0) * (p3H - 14);
          var baDotY = p4Y + 10 + (Math.abs(basisSeries[curIdx]) / 1.2) * (p4H - 18);
          [
            { y: p1Y + p1H * 0.5, col: C.spot },
            { y: ivDotY, col: C.put },
            { y: skDotY, col: C.up },
            { y: baDotY, col: C.fut }
          ].forEach(function (dot) {
            ctx.fillStyle = dot.col;
            ctx.beginPath();
            ctx.arc(curX2, dot.y, 4.0, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        ctx.restore();
        ctx.restore();

        // 11 Colored Signal Tethers & Particles inside Zone 2 (strictly <= 1584 <= 1604)
        var z2EmitterX = 1584, z2EmitterY = 204;
        var threadSpecs = [
          { sy: p1Y + 26, col: C.spot },
          { sy: p1Y + 68, col: C.spot },
          { sy: p2Y + 14, col: C.put },
          { sy: p2Y + 29, col: C.put },
          { sy: p2Y + 44, col: C.spot },
          { sy: p3Y + 12, col: C.up },
          { sy: p3Y + 24, col: C.up },
          { sy: p3Y + 36, col: C.spot },
          { sy: p3Y + 48, col: C.spot },
          { sy: p4Y + 18, col: C.fut },
          { sy: p4Y + 40, col: C.fut }
        ];

        ctx.save();
        var startBeamX = tvX + tvW + 4;
        var burstStrength = anomalyActive ? 1.0 : 0.28;
        for (var th = 0; th < 11; th++) {
          var ts = threadSpecs[th];
          var endY2 = z2EmitterY + (th - 5) * 3.0;
          ctx.strokeStyle = ts.col;
          ctx.globalAlpha = Math.max(0.18, pZ2 * 0.55 * burstStrength);
          ctx.lineWidth = anomalyActive ? 1.6 : 1.0;
          ctx.beginPath();
          ctx.moveTo(startBeamX, ts.sy);
          ctx.bezierCurveTo(startBeamX + 75, ts.sy, z2EmitterX - 75, endY2, z2EmitterX, endY2);
          ctx.stroke();

          if (anomalyActive) {
            var uP2 = (pPulse * 2.2 + th * 0.09) % 1;
            var px2 = lerp(startBeamX, z2EmitterX, uP2);
            var py2 = lerp(ts.sy, endY2, easeInOutCubic(uP2));
            ctx.globalAlpha = Math.max(0.5, pZ2);
            ctx.fillStyle = ts.col;
            ctx.beginPath();
            ctx.arc(px2, py2, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.globalAlpha = Math.max(0.35, pZ2 * burstStrength);
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(z2EmitterX, z2EmitterY, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // ===================================================================
        // ZONE 3 (view [1880..2600], safe [1936..2544], y [56..364]):
        // Peel + Shockwave + Physical Caliper + Slide-Reordering QLIKE Bars
        // ===================================================================
        var z3L = 1998, z3T = 58, z3W = 336, z3H = 276;
        drawGrid(ctx, z3L, z3T, z3W, z3H, 5, 4);

        function z3X(u) { return z3L + u * z3W; }
        function z3Y(vol) { return z3T + z3H - ((vol - 5) / 45) * z3H; }

        [10, 20, 30, 40].forEach(function (v) {
          drawMathSafe(ctx, v + '\\%', z3L - 8, z3Y(v), {
            size: 10, color: C.muted, align: 'right', baseline: 'middle', mathMode: true
          });
        });

        drawTag(ctx, 't-20', z3X(0.04), 350, { size: 9.5, color: C.muted, mono: true, align: 'left' });
        drawTag(ctx, 't0',   z3X(0.68), 350, { size: 9.5, color: C.up,    mono: true, align: 'center' });
        drawTag(ctx, 't+5',  z3X(0.96), 350, { size: 9.5, color: C.muted, mono: true, align: 'right' });

        ctx.save();
        ctx.globalAlpha = Math.max(0.28, pZ3);

        // Dashed t0 line (no text box)
        var cliff3X = z3X(0.68);
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(239,83,80,0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cliff3X, z3T);
        ctx.lineTo(cliff3X, z3T + z3H);
        ctx.stroke();
        ctx.setLineDash([]);

        // Ghost true RV curve
        ctx.strokeStyle = 'rgba(226,232,240,0.42)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (var j = 0; j < rvPts.length; j++) {
          var r3x = z3X(rvPts[j][0]), r3y = z3Y(rvPts[j][1]);
          if (j === 0) ctx.moveTo(r3x, r3y); else ctx.lineTo(r3x, r3y);
        }
        ctx.stroke();

        // Gold Chronos-2 LoRA curve peeling away from gray RV BEFORE t0
        var pPeel = easeOutCubic(seg(p, 0.72, 0.88));
        var loraPts = [
          [0.00, 11.5], [0.25, 11.2], [0.42, 14.8], [0.54, 24.5], [0.64, 34.0],
          [0.72, 39.5], [0.85, 41.0], [1.00, 40.2]
        ];
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        for (var l = 0; l < loraPts.length; l++) {
          var lu = loraPts[l][0];
          var baseRv = evalPiecewise(rvPts, lu);
          var peeledVol = lerp(baseRv, loraPts[l][1], pPeel);
          var lx3 = z3X(lu), ly3 = z3Y(peeledVol);
          if (l === 0) ctx.moveTo(lx3, ly3); else ctx.lineTo(lx3, ly3);
        }
        ctx.stroke();

        var peelStartX = z3X(0.42);
        var warnX = z3X(0.54);
        var warnY = z3Y(lerp(evalPiecewise(rvPts, 0.54), 24.5, pPeel));

        // 11 Colored Particles emitting from z3InX = 1944 (>= 56px from 1880) into warnX/warnY
        var z3InX = 1944, z3InY = 210;
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(z3InX, z3InY, 7, 0, Math.PI * 2);
        ctx.stroke();

        for (var th3 = 0; th3 < 11; th3++) {
          var col3 = threadSpecs[th3].col;
          var startY3 = z3InY + (th3 - 5) * 3.0;
          ctx.strokeStyle = col3;
          ctx.globalAlpha = Math.max(0.24, pZ3) * 0.40;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(z3InX, startY3);
          ctx.quadraticCurveTo((z3InX + warnX) * 0.5, startY3 + (th3 - 5) * 4.0, warnX, warnY);
          ctx.stroke();

          var uP3 = (pPulse * 2.0 + th3 * 0.09) % 1;
          var px3 = lerp(z3InX, warnX, uP3);
          var ctrlY = startY3 + (th3 - 5) * 4.0;
          var py3 = (1 - uP3) * (1 - uP3) * startY3 + 2 * (1 - uP3) * uP3 * ctrlY + uP3 * uP3 * warnY;
          ctx.globalAlpha = Math.max(0.55, pZ3);
          ctx.fillStyle = col3;
          ctx.beginPath();
          ctx.arc(px3, py3, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Shockwave ring at peel point (warnX, warnY)
        if (pPeel > 0.15) {
          var shockR = 7 + ((p * 4.0) % 1) * 20;
          var shockA = (1 - ((p * 4.0) % 1)) * 0.75 * pPeel;
          ctx.globalAlpha = shockA;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(warnX, warnY, shockR, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.globalAlpha = Math.max(0.35, pZ3);
        ctx.fillStyle = C.spot;
        ctx.beginPath();
        ctx.arc(warnX, warnY, 5.2, 0, Math.PI * 2);
        ctx.fill();

        // Physical Caliper measuring lead days (peelStartX -> cliff3X), replacing 提前预警 pill
        if (pPeel > 0.20) {
          var calY = z3T + 22;
          var curCalX = lerp(cliff3X, peelStartX, pPeel);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(curCalX, calY - 6);
          ctx.lineTo(curCalX, calY + 6);
          ctx.moveTo(cliff3X, calY - 6);
          ctx.lineTo(cliff3X, calY + 6);
          ctx.moveTo(curCalX, calY);
          ctx.lineTo(cliff3X, calY);
          ctx.stroke();
          drawMathSafe(ctx, '\\Delta t', (curCalX + cliff3X) * 0.5, calY + 14, {
            size: 10.5, color: C.spot, align: 'center', baseline: 'middle', mathMode: true
          });
        }

        // Concise inline curve labels on Zone 3 left chart (dark-haloed, clear of Δt & particle fan)
        ctx.save();
        ctx.globalAlpha = Math.max(0.35, pZ3);
        ctx.font = '700 10px ' + SANS;
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = C.bg;

        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        var lblGoldX = z3X(0.56);
        var lblGoldY = z3Y(34.5);
        ctx.strokeText('Chronos-2+协变量', lblGoldX, lblGoldY);
        ctx.fillStyle = C.spot;
        ctx.fillText('Chronos-2+协变量', lblGoldX, lblGoldY);

        ctx.textAlign = 'center';
        var lblLagX = z3X(0.34);
        var lblLagY = z3Y(6.9);
        ctx.strokeText('历史抽样/滞后', lblLagX, lblLagY);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText('历史抽样/滞后', lblLagX, lblLagY);
        ctx.restore();

        // Far-right 3-engine QLIKE bars: 1 true linear scale (0..0.70), strictly spaced rows
        // (rowStep = 52px, zero Y-collision at any progress p) with crisp right-aligned values:
        // Chronos-2 + LoRA (0.591) -> 历史抽样 (SAA) (0.594) -> Bolt-Tiny (0.648)
        var fx = 2354, fw = 188;
        drawTag(ctx, '预测误差最低 ↓', fx, 66, { size: 10.5, color: C.spot, align: 'left' });

        var baseY = 104;
        var rowStep = 52;
        var bars = [
          { name: 'Chronos-2 + LoRA', val: '0.591', w: qlikeBarW(0.591, fw), col: C.spot, mono: true,  isWinner: true  },
          { name: '历史抽样 (SAA)',    val: '0.594', w: qlikeBarW(0.594, fw), col: C.fut,  mono: false, isWinner: false },
          { name: 'Bolt-Tiny',        val: '0.648', w: qlikeBarW(0.648, fw), col: C.up,   mono: true,  isWinner: false }
        ];

        bars.forEach(function (b, idx) {
          var rowY = baseY + idx * rowStep;
          var barGrow = easeOutCubic(seg(p, 0.70 + idx * 0.03, 0.80 + idx * 0.03));
          var drawW = Math.max(4, b.w * (0.30 + 0.70 * barGrow));
          var barH = b.isWinner ? 17 : 14;

          drawTag(ctx, b.name, fx, rowY, {
            size: b.isWinner ? 10 : 9.8,
            color: b.col,
            align: 'left',
            mono: b.mono
          });
          drawMathSafe(ctx, b.val, fx + fw, rowY, {
            size: b.isWinner ? 11 : 10,
            color: b.col,
            align: 'right',
            baseline: 'middle',
            mathMode: true
          });

          // Subtle full-width track behind each bar for clean alignment
          ctx.fillStyle = 'rgba(148,163,184,0.10)';
          roundRectPath(ctx, fx, rowY + 12, fw, barH, 4);
          ctx.fill();

          ctx.fillStyle = b.isWinner ? C.spot : (b.col === C.up ? 'rgba(239,83,80,0.52)' : 'rgba(56,189,248,0.52)');
          roundRectPath(ctx, fx, rowY + 12, drawW, barH, 4);
          ctx.fill();
        });

        ctx.restore();
        cam.reset(ctx);
        if (shake) shake.restore(ctx);
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
