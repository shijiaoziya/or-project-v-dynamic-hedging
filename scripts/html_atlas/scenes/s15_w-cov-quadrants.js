(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    panel: 'rgba(15, 23, 42, 0.72)',
    panelBorder: 'rgba(148, 163, 184, 0.16)',
    spot: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    ivory: '#f8fafc',
    muted: '#64748b',
    label: '#94a3b8',
    text: '#e2e8f0',
    grid: 'rgba(148, 163, 184, 0.11)',
    axis: 'rgba(148, 163, 184, 0.36)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seg(t, a, b) {
    if (b <= a) return t >= b ? 1 : 0;
    return clamp01((t - a) / (b - a));
  }

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11.5) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts);
    }
    drawTag(ctx, expr.replace(/[$\\{}]/g, ''), x, y, opts);
    return { width: 60, height: 14 };
  }

  function drawPill(ctx, x, y, w, h, r, fill, stroke) {
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.rect(x, y, w, h);
    }
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function fallbackGenBrownianCandles(n, opts) {
    var o = opts || {};
    var seed = (o.seed || 1501) >>> 0;
    function rand() {
      seed += 0x6D2B79F5;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function randn() {
      var u1 = Math.max(1e-9, rand());
      var u2 = rand();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }
    var s0 = o.start || 3.0;
    var s1 = o.end || s0;
    var vol = o.vol || 0.015;
    var logPath = [0];
    for (var i = 1; i <= n; i++) {
      logPath.push(logPath[i - 1] + vol * randn());
    }
    var targetLog = Math.log(s1 / s0);
    var driftAdj = targetLog - logPath[n];
    var out = [];
    for (var k = 0; k < n; k++) {
      var cPrev = s0 * Math.exp(logPath[k] + driftAdj * (k / n));
      var cNext = s0 * Math.exp(logPath[k + 1] + driftAdj * ((k + 1) / n));
      var gap = cPrev * (0.15 * vol * randn());
      var open = cPrev + gap;
      var close = cNext;
      var hi = Math.max(open, close) * (1 + Math.abs(0.45 * vol * randn()));
      var lo = Math.min(open, close) * (1 - Math.abs(0.45 * vol * randn()));
      out.push({ o: open, h: hi, l: lo, c: close });
    }
    return out;
  }

  function makeGbmSeries(n, opts) {
    if (typeof root.genBrownianCandles === 'function') {
      return root.genBrownianCandles(n, opts);
    }
    return fallbackGenBrownianCandles(n, opts);
  }

  function lerpCandles(a, b, t) {
    var out = [];
    for (var i = 0; i < a.length; i++) {
      out.push({
        o: lerp(a[i].o, b[i].o, t),
        h: lerp(a[i].h, b[i].h, t),
        l: lerp(a[i].l, b[i].l, t),
        c: lerp(a[i].c, b[i].c, t)
      });
    }
    return out;
  }

  root.SCENE_STUDIO['w-cov-quadrants'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    // 24-candle tight GBM series for 510880 & 510050 across 3 correlation regimes
    var C880_B1 = makeGbmSeries(24, { start: 3.08, end: 2.82, vol: 0.015, seed: 1501 });
    var C050_B1 = makeGbmSeries(24, { start: 2.75, end: 2.48, vol: 0.016, seed: 1511 });
    var C880_B2 = makeGbmSeries(24, { start: 2.96, end: 2.98, vol: 0.014, seed: 1502 });
    var C050_B2 = makeGbmSeries(24, { start: 2.60, end: 2.58, vol: 0.014, seed: 1512 });
    var C880_B3 = makeGbmSeries(24, { start: 3.08, end: 2.81, vol: 0.015, seed: 1503 });
    var C050_B3 = makeGbmSeries(24, { start: 2.48, end: 2.74, vol: 0.016, seed: 1513 });

    var fhsData = data && data.fhs_6scenarios_real;
    var pts = (fhsData && Array.isArray(fhsData.scenarios) && fhsData.scenarios.length >= 6)
      ? fhsData.scenarios.slice(0, 6).map(function (s) {
          return { x: s.r5_spot * 100, y: s.r5_50 * 100 };
        })
      : [
          { x: 2.04, y: 1.67 },
          { x: -0.09, y: -0.16 },
          { x: 2.61, y: -1.71 },
          { x: -0.05, y: 1.47 },
          { x: -0.95, y: 2.73 },
          { x: -4.99, y: -6.70 }
        ];

    var mx = 0, my = 0;
    for (var k = 0; k < pts.length; k++) {
      mx += pts[k].x;
      my += pts[k].y;
    }
    mx /= pts.length;
    my /= pts.length;

    // Beat 2: Balanced zero-correlation points (rho ≈ 0, red/teal cancel out)
    var ptsZero = [
      { x: 2.3, y: 2.2 },
      { x: -2.3, y: 2.2 },
      { x: 2.3, y: -2.2 },
      { x: -2.3, y: -2.2 },
      { x: 1.0, y: -1.0 },
      { x: -1.0, y: -1.0 }
    ];

    // Beat 3: Negative correlation points (rho = -0.85, teal Q2/Q4 dominate)
    var ptsNeg = [
      { x: -3.8, y: 3.9 },
      { x: -2.0, y: 2.2 },
      { x: 2.5, y: -2.6 },
      { x: 3.9, y: -4.0 },
      { x: -1.1, y: 1.3 },
      { x: 1.4, y: -1.5 }
    ];

    var SUBTITLES = [
      { p0: 0.000, p1: 0.160, text: '交叉对冲到底靠不靠谱，关键看 $510880$ 和 $510050$ 的联动结构。把左侧两只 $\\mathrm{ETF}$ 的同步涨跌投射到右侧四象限：同涨同跌落进一、三象限红色正矩形，反向波动落进二、四象限青绿负矩形。' },
      { p0: 0.160, p1: 0.340, text: '在系统性大跌期，两只 $\\mathrm{ETF}$ 往往泥沙俱下，第三象限拉出面积最大的红色正矩形，$\\rho = +0.76$ 且 $\\text{Cov} > 0$——正是这种同跌共振，让做空上证 50 期货在危机里能够有效对冲红利底仓。' },
      { p0: 0.340, p1: 0.520, text: '但市场切回平静轮动期，两者的联动立刻变脸：高股息与大盘蓝筹各走各的，散点均匀分散到四个象限，相关系数滑落到 $\\rho \\approx 0$。' },
      { p0: 0.520, p1: 0.670, text: '看左下角的协方差净值条：一、三象限的红色正面积和二、四象限的青绿负面积互相抵消，$\\text{Cov}(X,Y) \\approx 0$。在这种低相关环境下强行做交叉对冲，不仅降不了风险，反而会引入基差噪声。' },
      { p0: 0.670, p1: 1.010, text: '再看反向分化状态：当两只 $\\mathrm{ETF}$ 一涨一跌、二四象限青绿矩形占主导时，$\\rho = -0.85$、$\\text{Cov} < 0$。正因为平静期与暴跌期的协同性剧烈切换，协方差绝不能静态写死，必须随行情动态估计。' }
    ];

    return root.createStudioStage(el, {
      height: 420,
      duration: 11.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var beat = p < 0.34 ? 1 : (p < 0.67 ? 2 : 3);

        var worldW = 800;
        var worldH = 420;
        ctx.save();
        var scale = Math.min(w / worldW, h / worldH);
        var offX = (w - worldW * scale) * 0.5;
        var offY = (h - worldH * scale) * 0.5;
        ctx.translate(offX, offY);
        ctx.scale(scale, scale);

        // Morph progress between Beat 1 -> Beat 2 -> Beat 3
        var pB2 = easeInOutCubic(seg(t, 3.30, 4.45));
        var pB3 = easeInOutCubic(seg(t, 7.00, 8.15));

        // -------------------------------------------------------------------
        // Left Panel: Two Open Synchronized Mini TV K-Lines (510880 & 510050)
        // (Zero PPT cards, zero extra text — only ticker labels + physical Cov bar)
        // -------------------------------------------------------------------
        var tvX = 16;
        var tvW = 192;
        var tvH = 104;
        var tv1Y = 20;
        var tv2Y = 136;

        var c880 = lerpCandles(lerpCandles(C880_B1, C880_B2, pB2), C880_B3, pB3);
        var c050 = lerpCandles(lerpCandles(C050_B1, C050_B2, pB2), C050_B3, pB3);

        // Mini TV 1: 510880 (open TV strip)
        drawTag(ctx, '510880', tvX + 4, tv1Y + 10, {
          size: 11.5, color: C.label, align: 'left', mono: true, weight: '700'
        });
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, c880, tvX + 2, tv1Y + 22, tvW - 4, tvH - 26, {
            upColor: C.up,
            downColor: C.down,
            gridLines: 2
          });
        }

        // Hairline TV pane divider
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tvX, tv2Y - 6);
        ctx.lineTo(tvX + tvW, tv2Y - 6);
        ctx.stroke();

        // Mini TV 2: 510050 (open TV strip)
        drawTag(ctx, '510050', tvX + 4, tv2Y + 10, {
          size: 11.5, color: C.label, align: 'left', mono: true, weight: '700'
        });
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, c050, tvX + 2, tv2Y + 22, tvW - 4, tvH - 26, {
            upColor: C.up,
            downColor: C.down,
            gridLines: 2
          });
        }

        // Live physical covariance balance bar (red '+' blocks vs teal '-' blocks)
        var statY = 262;
        var statCol = beat === 1 ? C.up : (beat === 2 ? C.spot : C.down);
        var covShort = beat === 1 ? '\\text{Cov} > 0' : (beat === 2 ? '\\text{Cov} \\approx 0' : '\\text{Cov} < 0');
        drawMathSafe(ctx, covShort, tvX + tvW * 0.5, statY + 10, {
          size: 12.5, color: statCol, align: 'center', baseline: 'middle'
        });

        var meterY = statY + 30;
        var meterMid = tvX + tvW * 0.5;
        var meterHalf = tvW * 0.46;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tvX + 4, meterY + 12);
        ctx.lineTo(tvX + tvW - 4, meterY + 12);
        ctx.moveTo(meterMid, meterY);
        ctx.lineTo(meterMid, meterY + 24);
        ctx.stroke();

        drawTag(ctx, '-', tvX + 6, meterY + 26, { size: 10.5, color: C.down, align: 'left', mono: true, weight: '700' });
        drawTag(ctx, '0', meterMid, meterY + 26, { size: 10, color: C.muted, align: 'center', mono: true });
        drawTag(ctx, '+', tvX + tvW - 6, meterY + 26, { size: 10.5, color: C.up, align: 'right', mono: true, weight: '700' });

        // -------------------------------------------------------------------
        // Right Main Plot: 4-Quadrant Covariance Geometry (-4% .. +4%)
        // -------------------------------------------------------------------
        var padL = 236;
        var padR = 32;
        var padT = 44;
        var padB = 34;
        var plotW = worldW - padL - padR;
        var plotH = worldH - padT - padB;
        var cx = padL + plotW * 0.50;
        var cy = padT + plotH * 0.50;
        var scaleX = plotW / 9.2;
        var scaleY = plotH / 9.2;

        function px(vx, curMx) { return cx + (vx - curMx) * scaleX; }
        function py(vy, curMy) { return cy - (vy - curMy) * scaleY; }

        // Subtle quadrant tinting
        ctx.fillStyle = 'rgba(239, 83, 80, 0.065)';
        ctx.fillRect(cx, padT, worldW - padR - cx, cy - padT); // Q1
        ctx.fillRect(padL, cy, cx - padL, worldH - padB - cy); // Q3

        ctx.fillStyle = 'rgba(38, 166, 154, 0.065)';
        ctx.fillRect(padL, padT, cx - padL, cy - padT); // Q2
        ctx.fillRect(cx, cy, worldW - padR - cx, worldH - padB - cy); // Q4

        // Subtle gridlines at -4, -2, +2, +4
        var ticks = [-4, -2, 2, 4];
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var ti = 0; ti < ticks.length; ti++) {
          var tv = ticks[ti];
          var gx = cx + tv * scaleX;
          var gy = cy - tv * scaleY;
          ctx.beginPath();
          ctx.moveTo(gx, padT);
          ctx.lineTo(gx, worldH - padB);
          ctx.moveTo(padL, gy);
          ctx.lineTo(worldW - padR, gy);
          ctx.stroke();
        }

        // Main X & Y Axes (ALWAYS visible)
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(padL, cy);
        ctx.lineTo(worldW - padR, cy);
        ctx.moveTo(cx, padT);
        ctx.lineTo(cx, worldH - padB);
        ctx.stroke();

        // Numeric -4%..+4% ticks
        ctx.fillStyle = C.muted;
        ctx.font = '500 10px ' + MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (var xi = 0; xi < ticks.length; xi++) {
          var txv = ticks[xi];
          var xx = cx + txv * scaleX;
          ctx.beginPath();
          ctx.moveTo(xx, cy - 3);
          ctx.lineTo(xx, cy + 3);
          ctx.stroke();
          ctx.fillText((txv > 0 ? '+' : '') + txv + '%', xx, cy + 6);
        }

        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        for (var yi = 0; yi < ticks.length; yi++) {
          var tyv = ticks[yi];
          var yy = cy - tyv * scaleY;
          ctx.beginPath();
          ctx.moveTo(cx - 3, yy);
          ctx.lineTo(cx + 3, yy);
          ctx.stroke();
          ctx.fillText((tyv > 0 ? '+' : '') + tyv + '%', cx - 7, yy);
        }

        // Bright #94a3b8 axis ETF labels with crisp dark pill backdrops (ALWAYS visible)
        drawPill(ctx, cx + 6, padT + 2, 54, 18, 4, 'rgba(11, 15, 25, 0.85)', null);
        drawTag(ctx, '510050', cx + 10, padT + 11, {
          size: 11.5, color: C.label, align: 'left', mono: true, weight: '700'
        });
        drawPill(ctx, worldW - padR - 56, cy - 22, 54, 18, 4, 'rgba(11, 15, 25, 0.85)', null);
        drawTag(ctx, '510880', worldW - padR - 4, cy - 13, {
          size: 11.5, color: C.label, align: 'right', mono: true, weight: '700'
        });

        // Quadrant polarity micro-tags anchored cleanly in top header margin (above padT, NEVER overlaps rectangles!)
        drawPill(ctx, padL, 8, 86, 24, 5, 'rgba(11, 15, 25, 0.88)', 'rgba(38, 166, 154, 0.45)');
        drawTag(ctx, 'Ⅱ/Ⅳ 反向(-)', padL + 43, 20, {
          size: 10.5, color: C.down, align: 'center', weight: '600'
        });
        drawPill(ctx, padL + 94, 8, 86, 24, 5, 'rgba(11, 15, 25, 0.88)', 'rgba(239, 83, 80, 0.45)');
        drawTag(ctx, 'Ⅰ/Ⅲ 同向(+)', padL + 137, 20, {
          size: 10.5, color: C.up, align: 'center', weight: '600'
        });

        // 6 Scatter points & signed x_i · y_i rectangles
        var curMx = lerp(mx, 0, Math.max(pB2, pB3));
        var curMy = lerp(my, 0, Math.max(pB2, pB3));

        var q3SpotPt = null;
        var q2AnchorPt = null;
        var posAreaSum = 0;
        var negAreaSum = 0;
        var posBlocks = [];
        var negBlocks = [];
        var ptScreen = [];

        // Launch phase within each beat (0..1 cycling smoothly so candle pairs launch dots into Q-I..IV)
        var beatLocalT = beat === 1 ? seg(t, 0.0, 2.8) : (beat === 2 ? seg(t, 3.6, 6.4) : seg(t, 7.3, 10.2));

        for (var i = 0; i < pts.length; i++) {
          var vx = lerp(lerp(pts[i].x, ptsZero[i].x, pB2), ptsNeg[i].x, pB3);
          var vy = lerp(lerp(pts[i].y, ptsZero[i].y, pB2), ptsNeg[i].y, pB3);
          var x1 = clamp(px(vx, curMx), padL + 8, worldW - padR - 8);
          var y1 = clamp(py(vy, curMy), padT + 8, worldH - padB - 8);
          var prod = (vx - curMx) * (vy - curMy);
          ptScreen.push({ x: x1, y: y1, prod: prod });

          if (prod >= 0) {
            posAreaSum += prod;
            posBlocks.push({ idx: i, val: prod, x: x1, y: y1 });
          } else {
            negAreaSum += Math.abs(prod);
            negBlocks.push({ idx: i, val: Math.abs(prod), x: x1, y: y1 });
          }

          var rx = Math.min(cx, x1);
          var ry = Math.min(cy, y1);
          var rw = Math.abs(x1 - cx);
          var rh = Math.abs(y1 - cy);

          ctx.save();
          ctx.fillStyle = prod >= 0 ? 'rgba(239, 83, 80, 0.24)' : 'rgba(38, 166, 154, 0.26)';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeStyle = prod >= 0 ? 'rgba(239, 83, 80, 0.48)' : 'rgba(38, 166, 154, 0.50)';
          ctx.lineWidth = 0.9;
          ctx.strokeRect(rx, ry, rw, rh);
          ctx.restore();

          // Candle-pair launch trajectory: glowing particle flying from mini TV K-lines to dot
          var launchP = clamp01((beatLocalT * 1.45) - i * 0.10);
          if (launchP > 0.02 && launchP < 0.98) {
            var srcX = tvX + tvW - 14;
            var srcY = (i % 2 === 0) ? (tv1Y + 64) : (tv2Y + 64);
            var ctrlX = (srcX + x1) * 0.48;
            var ctrlY = Math.min(srcY, y1) - 26;
            var u = easeInOutCubic(launchP);
            var inv = 1 - u;
            var pxFly = inv * inv * srcX + 2 * inv * u * ctrlX + u * u * x1;
            var pyFly = inv * inv * srcY + 2 * inv * u * ctrlY + u * u * y1;

            ctx.save();
            ctx.globalAlpha = Math.sin(u * Math.PI) * 0.72;
            ctx.strokeStyle = prod >= 0 ? C.up : C.down;
            ctx.lineWidth = 1.1;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(srcX, srcY);
            ctx.quadraticCurveTo(ctrlX, ctrlY, pxFly, pyFly);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = prod >= 0 ? C.up : C.down;
            ctx.beginPath();
            ctx.arc(pxFly, pyFly, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          var isCrisisPt = (beat === 1 && i === 5);
          ctx.fillStyle = isCrisisPt ? C.spot : C.ivory;
          ctx.beginPath();
          ctx.arc(x1, y1, isCrisisPt ? 5.2 : 4.0, 0, Math.PI * 2);
          ctx.fill();

          if (i === 5) q3SpotPt = { x: x1, y: y1 };
          if (i === 0) q2AnchorPt = { x: x1, y: y1 };
        }

        // Render sliding red (+) vs green (-) area blocks onto the bottom-left Cov balance bar
        var maxScaleArea = 42.0;
        var posCursor = meterMid;
        for (var pi = 0; pi < posBlocks.length; pi++) {
          var bwPos = clamp((posBlocks[pi].val / maxScaleArea) * meterHalf, 2, meterHalf - (posCursor - meterMid));
          if (bwPos > 1 && posCursor + bwPos <= tvX + tvW - 2) {
            ctx.fillStyle = 'rgba(239, 83, 80, 0.85)';
            ctx.fillRect(posCursor + 1, meterY + 4, Math.max(1, bwPos - 1.5), 14);
            posCursor += bwPos;
          }
        }
        var negCursor = meterMid;
        for (var ni = 0; ni < negBlocks.length; ni++) {
          var bwNeg = clamp((negBlocks[ni].val / maxScaleArea) * meterHalf, 2, meterHalf - (meterMid - negCursor));
          if (bwNeg > 1 && negCursor - bwNeg >= tvX + 2) {
            ctx.fillStyle = 'rgba(38, 166, 154, 0.85)';
            ctx.fillRect(negCursor - bwNeg + 0.5, meterY + 4, Math.max(1, bwNeg - 1.5), 14);
            negCursor -= bwNeg;
          }
        }

        // Subtle sliding-area connector from dominant quadrant rectangle to the Cov balance bar
        var domBlock = (posAreaSum >= negAreaSum && posBlocks.length)
          ? posBlocks[posBlocks.length - 1]
          : (negBlocks.length ? negBlocks[0] : null);
        if (domBlock) {
          var domRectCx = (cx + domBlock.x) * 0.5;
          var domRectCy = (cy + domBlock.y) * 0.5;
          var targetBarX = (posAreaSum >= negAreaSum) ? (meterMid + (posCursor - meterMid) * 0.5) : (meterMid - (meterMid - negCursor) * 0.5);
          ctx.save();
          ctx.globalAlpha = 0.38;
          ctx.strokeStyle = posAreaSum >= negAreaSum ? C.up : C.down;
          ctx.lineWidth = 1.0;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(domRectCx, domRectCy);
          ctx.lineTo(targetBarX, meterY + 11);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Beat 1: x_i · y_i > 0 cleanly inside Q3 red rectangle (away from origin & dot)
        var b1LabelAlpha = 1 - seg(t, 2.85, 3.45);
        if (b1LabelAlpha > 0.02 && q3SpotPt) {
          var lx1 = (cx + q3SpotPt.x) * 0.52;
          var ly1 = (cy + q3SpotPt.y) * 0.52;
          ctx.save();
          ctx.globalAlpha = b1LabelAlpha;
          drawPill(ctx, lx1 - 44, ly1 - 12, 88, 24, 5, 'rgba(11, 15, 25, 0.86)', 'rgba(247, 183, 49, 0.45)');
          drawMathSafe(ctx, 'x_i \\cdot y_i > 0', lx1, ly1, {
            size: 11, color: C.spot, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Beat 3: x_i · y_i < 0 cleanly in upper-right (Q1) open quadrant margin
        // so it NEVER touches the (-2%, +2%) white dot in Q2!
        var b3LabelAlpha = seg(t, 7.65, 8.35);
        if (b3LabelAlpha > 0.02 && q2AnchorPt) {
          var lx3 = cx + plotW * 0.25;
          var ly3 = cy - plotH * 0.26;
          var targetX = (cx + q2AnchorPt.x) * 0.58;
          var targetY = (cy + q2AnchorPt.y) * 0.62;
          ctx.save();
          ctx.globalAlpha = b3LabelAlpha;
          ctx.strokeStyle = 'rgba(38, 166, 154, 0.65)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(lx3 - 44, ly3);
          ctx.lineTo(targetX, targetY);
          ctx.stroke();
          ctx.setLineDash([]);

          drawPill(ctx, lx3 - 44, ly3 - 12, 88, 24, 5, 'rgba(11, 15, 25, 0.88)', 'rgba(38, 166, 154, 0.55)');
          drawMathSafe(ctx, 'x_i \\cdot y_i < 0', lx3, ly3, {
            size: 11, color: C.down, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        // Top-right live correlation & covariance formula (drawMath), clear of '||' button
        var rhoVal = beat === 1 ? '+0.76' : (beat === 2 ? '0.00' : '-0.85');
        var covExpr = beat === 1 ? '> 0' : (beat === 2 ? '\\approx 0' : '< 0');
        var rhoCol = beat === 1 ? C.up : (beat === 2 ? C.spot : C.down);
        drawPill(ctx, worldW - padR - 206, 8, 178, 26, 6, 'rgba(11, 15, 25, 0.88)', C.panelBorder);
        drawMathSafe(ctx, '\\rho = ' + rhoVal + ',\\ \\text{Cov} ' + covExpr, worldW - padR - 36, 21, {
          size: 12.5, color: rhoCol, align: 'right', baseline: 'middle'
        });

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
