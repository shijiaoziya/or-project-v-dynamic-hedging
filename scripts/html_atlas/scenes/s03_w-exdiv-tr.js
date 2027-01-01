(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    pillBg: 'rgba(8,13,24,0.96)',
    panelBg: 'rgba(15,23,42,0.55)',
    spot: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    grey: '#94a3b8',
    ivory: '#f8fafc',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.38)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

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

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 11.5) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function safeFillRect(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.fillRect(x, y, w, h);
    }
  }

  function drawPill(ctx, x, y, w, h, fill, stroke, radius) {
    if (w <= 0.5 || h <= 0.5) return;
    var r = radius || 5;
    ctx.save();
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
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, opts);
    } else {
      drawTag(ctx, expr.replace(/[$\\{}]/g, ''), x, y, opts);
    }
  }

  function buildCandles(arr, exIdx, isPriceOnly) {
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var prev = i === 0 ? arr[0] : arr[i - 1];
      var cl = arr[i];
      var op = prev;
      if (isPriceOnly && i === exIdx) {
        // Explicit ex-div gap down on open so the -4.57% gap is unmistakable
        op = cl + 0.0022;
      }
      var bodySpan = Math.abs(cl - op);
      var r1 = ((i * 9301 + 49297) % 233280) / 233280;
      var r2 = ((i * 7919 + 17389) % 233280) / 233280;
      var upWick = 0.0008 + bodySpan * (0.18 + 0.42 * r1);
      var loWick = 0.0008 + bodySpan * (0.18 + 0.42 * r2);
      var hi = Math.max(op, cl) + upWick;
      var lo = Math.min(op, cl) - loWick;
      out.push({
        idx: i,
        o: op,
        c: cl,
        h: hi,
        l: lo,
        isUp: cl >= op
      });
    }
    return out;
  }

  function drawSingleCandle(ctx, c, cx, bodyW, yFn, upCol, downCol, alpha) {
    if (alpha <= 0.01) return;
    var col = c.isUp ? upCol : downCol;
    var yHi = yFn(c.h);
    var yLo = yFn(c.l);
    var yOp = yFn(c.o);
    var yCl = yFn(c.c);
    var top = Math.min(yOp, yCl);
    var bh = Math.max(1.8, Math.abs(yCl - yOp));

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(1.1, Math.min(2.0, bodyW * 0.2));
    ctx.beginPath();
    ctx.moveTo(cx, yHi);
    ctx.lineTo(cx, yLo);
    ctx.stroke();

    ctx.fillStyle = col;
    safeFillRect(ctx, cx - bodyW * 0.5, top, bodyW, bh);
    ctx.restore();
  }

  function drawMiniCandleIcon(ctx, x, y, upCol, downCol) {
    ctx.save();
    ctx.strokeStyle = upCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 5);
    ctx.lineTo(x - 4, y + 5);
    ctx.stroke();
    ctx.fillStyle = upCol;
    ctx.fillRect(x - 6, y - 3, 4, 6);

    ctx.strokeStyle = downCol;
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 5);
    ctx.lineTo(x + 4, y + 5);
    ctx.stroke();
    ctx.fillStyle = downCol;
    ctx.fillRect(x + 2, y - 2, 4, 5);
    ctx.restore();
  }

  function drawGlowingArrow(ctx, x1, y1, x2, y2, prog, color) {
    if (prog <= 0.01) return;
    var curX = lerp(x1, x2, prog);
    var curY = lerp(y1, y2, prog);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(x1 - 14, (y1 + curY) * 0.5, curX, curY);
    ctx.stroke();

    if (prog > 0.25) {
      var headAlpha = clamp01((prog - 0.25) / 0.35);
      ctx.globalAlpha *= headAlpha;
      var angle = Math.atan2(curY - (y1 + curY) * 0.5, curX - (x1 - 14));
      var headLen = 7.5;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(curX, curY);
      ctx.lineTo(curX - headLen * Math.cos(angle - 0.45), curY - headLen * Math.sin(angle - 0.45));
      ctx.lineTo(curX - headLen * Math.cos(angle + 0.45), curY - headLen * Math.sin(angle + 0.45));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  root.SCENE_STUDIO['w-exdiv-tr'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var exdivData = (data && data.exdiv_real) ? data.exdiv_real : data;
    if (!exdivData || !exdivData.unit_nav || !exdivData.nav) return null;

    var rawUnit = exdivData.unit_nav;
    var rawTr = exdivData.nav;
    var u0 = rawUnit[0] || 1;
    var n0 = rawTr[0] || 1;
    var unitNav = rawUnit.map(function (v) { return v / u0; });
    var trNav = rawTr.map(function (v) { return v / n0; });
    var exIdx = typeof exdivData.exdiv_idx === 'number' ? exdivData.exdiv_idx : 17;
    var N = unitNav.length;

    var unitCandles = buildCandles(unitNav, exIdx, true);
    var trCandles = buildCandles(trNav, exIdx, false);

    // Cumulative dividend gap (%) for aligned bottom sub-pane: 0% before ex-div -> ~5.16%-5.40% after
    var gapSeries = [];
    for (var gi = 0; gi < N; gi++) {
      if (gi < exIdx) {
        gapSeries.push(Math.max(0, (trNav[gi] - unitNav[gi]) * 100));
      } else {
        gapSeries.push(Math.max(0, (trNav[gi] / unitNav[gi] - 1) * 100));
      }
    }

    var keyframes = [
      { p: 0.00, cx: 390, cy: 220, zoom: 1.0 },
      { p: 1.00, cx: 390, cy: 220, zoom: 1.0 }
    ];

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.340,
        text: '高股息红利 ETF 每年都会派发现金分红。以 $510880$ 在 $2021\\text{-}01\\text{-}18$ 除息日为例，当日除息裸价从 $2.7302$ 下调至 $2.6054$，账面看似暴跌 $-4.57\\%$，其实只是派发现金造成的基准下调。'
      },
      {
        p0: 0.340, p1: 0.680,
        text: '把每股约 $0.1409$ 元的现金分红加回并按收盘价买回再投资，构造连续的全收益净值 $\\mathrm{TR}$ 后，除息日实际反而上涨 $+0.59\\%$，彻底消除了除息跳空的假象。'
      },
      {
        p0: 0.680, p1: 1.010,
        text: '下方柱状图记录了价格净值与全收益净值的差距，仅这一次分红就拉开了 $+5.16\\%$ 的累积除息缺口，因此全书建模统一采用全收益净值 $N_t$ 作为基准。'
      }
    ];

    var state = root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = root.applyTrackCamera(ctx, w, h, WORLD_W, WORLD_H, keyframes, p);
        cam.apply(ctx);

        var dropProgress = seg(p, 0.18, 0.32);
        var dropFlashP = seg(p, 0.18, 0.34);
        var shakeImpulse = (dropProgress > 0 && dropProgress < 1) ? Math.sin(dropProgress * Math.PI) : 0;
        var shake = (shakeImpulse > 0.001 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 2.5 })
          : null;

        // 2-Pane TradingView Layout strictly inside safe zone x=[24, 756], y=[22, 418]
        var topPane = { x: 64, y: 52, w: 660, h: 214 };
        var botPane = { x: 64, y: 288, w: 660, h: 104 };

        var minP = 0.88;
        var maxP = 1.02;
        var maxGap = 6.0;

        var stepX = topPane.w / N;
        var bodyW = Math.max(4, Math.min(14, stepX * 0.72));

        function xOf(i) {
          return topPane.x + (i + 0.5) * stepX;
        }
        function yTop(val) {
          return topPane.y + topPane.h - ((val - minP) / (maxP - minP)) * topPane.h;
        }
        function yBot(gapPct) {
          return botPane.y + botPane.h - (gapPct / maxGap) * botPane.h;
        }

        var exX = xOf(exIdx);

        // ---------------------------------------------------------------------
        // Top & Bottom Pane Frames + Gridlines + Y-Axes (ALWAYS visible)
        // ---------------------------------------------------------------------
        drawPill(ctx, topPane.x, topPane.y, topPane.w, topPane.h, 'rgba(15,23,42,0.42)', 'rgba(148,163,184,0.16)', 4);
        drawPill(ctx, botPane.x, botPane.y, botPane.w, botPane.h, 'rgba(15,23,42,0.42)', 'rgba(148,163,184,0.16)', 4);

        var yTicksTop = [0.88, 0.92, 0.96, 1.00, 1.02];
        ctx.save();
        for (var ti = 0; ti < yTicksTop.length; ti++) {
          var tv = yTicksTop[ti];
          var gy = yTop(tv);
          var isOne = Math.abs(tv - 1.0) < 1e-6;
          ctx.strokeStyle = isOne ? 'rgba(247,183,49,0.28)' : C.grid;
          ctx.lineWidth = isOne ? 1.2 : 1.0;
          ctx.beginPath();
          ctx.moveTo(topPane.x, gy);
          ctx.lineTo(topPane.x + topPane.w, gy);
          ctx.stroke();

          drawTag(ctx, tv.toFixed(2), topPane.x - 8, gy, {
            size: 10,
            mono: true,
            color: isOne ? C.spot : C.grey,
            align: 'right'
          });
        }

        // Bottom pane Y-ticks (0%, 2%, 4%, 6%)
        var yTicksBot = [0, 2, 4, 6];
        for (var bi = 0; bi < yTicksBot.length; bi++) {
          var bv = yTicksBot[bi];
          var bgy = yBot(bv);
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(botPane.x, bgy);
          ctx.lineTo(botPane.x + botPane.w, bgy);
          ctx.stroke();

          drawTag(ctx, bv + '%', botPane.x - 8, bgy, {
            size: 10,
            mono: true,
            color: C.grey,
            align: 'right'
          });
        }
        ctx.restore();

        // Axis borders
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(topPane.x, topPane.y);
        ctx.lineTo(topPane.x, topPane.y + topPane.h);
        ctx.lineTo(topPane.x + topPane.w, topPane.y + topPane.h);
        ctx.moveTo(botPane.x, botPane.y);
        ctx.lineTo(botPane.x, botPane.y + botPane.h);
        ctx.lineTo(botPane.x + botPane.w, botPane.y + botPane.h);
        ctx.stroke();
        ctx.restore();

        // ---------------------------------------------------------------------
        // Vertical Ex-Div Marker & X-Axis Dates (ALWAYS visible)
        // ---------------------------------------------------------------------
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(247,183,49,0.42)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(exX, topPane.y);
        ctx.lineTo(exX, botPane.y + botPane.h);
        ctx.stroke();
        ctx.restore();

        // Highlight column on ex-div day
        ctx.save();
        ctx.fillStyle = 'rgba(247,183,49,0.08)';
        safeFillRect(ctx, exX - stepX * 0.5, topPane.y, stepX, topPane.h);
        safeFillRect(ctx, exX - stepX * 0.5, botPane.y, stepX, botPane.h);
        ctx.restore();

        // Always visible X-axis date ticks
        drawTag(ctx, '2020-12-23', xOf(0), botPane.y + botPane.h + 15, {
          size: 10,
          mono: true,
          color: C.grey,
          align: 'left'
        });
        drawTag(ctx, '2021-01-18', exX, botPane.y + botPane.h + 15, {
          size: 10.5,
          mono: true,
          color: C.spot,
          align: 'center'
        });
        drawTag(ctx, '2021-02', xOf(N - 1), botPane.y + botPane.h + 15, {
          size: 10,
          mono: true,
          color: C.grey,
          align: 'right'
        });

        // ---------------------------------------------------------------------
        // Top Compact Legend Pills (no top title bar, shifted right of exX)
        // ---------------------------------------------------------------------
        drawPill(ctx, topPane.x, 22, 134, 22, C.pillBg, 'rgba(247,183,49,0.45)', 5);
        drawTag(ctx, '510880 · N_0 = 1.000', topPane.x + 67, 33, { size: 10.5, mono: true, color: C.spot, align: 'center' });

        var legX1 = 468;
        drawMiniCandleIcon(ctx, legX1, 33, '#94a3b8', C.down);
        drawTag(ctx, '价格净值', legX1 + 14, 33, { size: 10.5, color: C.grey, align: 'left' });

        var legX2 = 556;
        drawMiniCandleIcon(ctx, legX2, 33, C.up, C.down);
        drawTag(ctx, '全收益净值', legX2 + 14, 33, { size: 10.5, color: C.text, align: 'left' });

        var legX3 = 656;
        ctx.save();
        ctx.fillStyle = C.spot;
        safeFillRect(ctx, legX3 - 5, 28, 10, 10);
        ctx.restore();
        drawTag(ctx, '除息缺口', legX3 + 11, 33, { size: 10.5, color: C.spot, align: 'left' });

        // ---------------------------------------------------------------------
        // Beat Progress Calculations (3 Beats: 0..0.34, 0.34..0.68, 0.68..1.01)
        // ---------------------------------------------------------------------
        var pPre = easeOutCubic(seg(p, 0.00, 0.18));
        var pGap = easeOutCubic(seg(p, 0.18, 0.32));
        var pRelay = easeInOutCubic(seg(p, 0.34, 0.48));
        var pTrPost = easeOutCubic(seg(p, 0.42, 0.66));
        var pBars = easeOutCubic(seg(p, 0.68, 0.92));

        // Frame 1 guarantee: at least first 3 candles visible at t=0, plus faint silhouette
        var preCount = Math.max(3, Math.round(lerp(3, exIdx, pPre)));
        var unitPostCount = p > 0.22 ? Math.round(lerp(exIdx, N, pGap)) : preCount;
        var trPostCount = p > 0.44 ? Math.round(lerp(exIdx, N, pTrPost)) : preCount;

        // 1) Draw 裸价 K 线 (价格净值) - Grey/Green
        for (var i = 0; i < N; i++) {
          var cx = xOf(i);
          var isVisibleU = i < unitPostCount;
          var uAlpha = isVisibleU ? (i >= exIdx ? 0.85 : 0.48) : 0.10;
          var uUpCol = i >= exIdx ? '#94a3b8' : '#64748b';
          var uDownCol = i >= exIdx ? C.down : '#475569';
          drawSingleCandle(ctx, unitCandles[i], cx - 1.0, bodyW * 0.96, yTop, uUpCol, uDownCol, uAlpha);
        }

        // Crisp radial impact ring & burst on 2021-01-18 -4.57% (假) ex-div gap-down candle
        if (p > 0.22 && p < 0.46) {
          var impIn = easeOutCubic(seg(p, 0.22, 0.27));
          var impOut = 1 - easeOutCubic(seg(p, 0.38, 0.46));
          var impAlpha = clamp01(impIn * impOut);
          var impCx = exX - 1.0;
          var impCy = yTop(unitNav[exIdx]);

          if (impAlpha > 0.01) {
            ctx.save();
            // Soft radial teal glow around the gap-down candle
            var impGrad = ctx.createRadialGradient(impCx, impCy, 2, impCx, impCy, 32);
            impGrad.addColorStop(0, 'rgba(94,234,212,' + (0.34 * impAlpha).toFixed(3) + ')');
            impGrad.addColorStop(0.5, 'rgba(38,166,154,' + (0.16 * impAlpha).toFixed(3) + ')');
            impGrad.addColorStop(1, 'rgba(38,166,154,0)');
            ctx.fillStyle = impGrad;
            ctx.beginPath();
            ctx.arc(impCx, impCy, 32, 0, Math.PI * 2);
            ctx.fill();

            // Crisp concentric shockwave rings
            var impPulse = 0.5 + 0.5 * Math.sin((p - 0.22) * Math.PI * 12);
            var ring1R = 13 + 3.0 * impPulse;
            var ring2R = 23 + 5.0 * (1 - impPulse);
            ctx.strokeStyle = 'rgba(94,234,212,' + (0.90 * impAlpha).toFixed(3) + ')';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(impCx, impCy, ring1R, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(38,166,154,' + (0.62 * impAlpha).toFixed(3) + ')';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(impCx, impCy, ring2R, 0, Math.PI * 2);
            ctx.stroke();

            // 8 crisp radial impact ticks
            ctx.strokeStyle = 'rgba(94,234,212,' + (0.78 * impAlpha).toFixed(3) + ')';
            ctx.lineWidth = 1.4;
            ctx.lineCap = 'round';
            for (var sp = 0; sp < 8; sp++) {
              var sAng = (sp / 8) * Math.PI * 2 + 0.25;
              var rA = ring1R + 3.0;
              var rB = rA + 6.5;
              ctx.beginPath();
              ctx.moveTo(impCx + Math.cos(sAng) * rA, impCy + Math.sin(sAng) * rA);
              ctx.lineTo(impCx + Math.cos(sAng) * rB, impCy + Math.sin(sAng) * rB);
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        // Ex-div gap-down callout on 价格净值 (-4.57% 假)
        if (p > 0.23) {
          var dropAlpha = easeOutCubic(seg(p, 0.23, 0.32));
          var uPrevY = yTop(unitNav[exIdx - 1]);
          var uDropY = yTop(unitNav[exIdx]);
          ctx.save();
          ctx.globalAlpha *= dropAlpha;
          // Dashed connector showing the artificial gap
          ctx.strokeStyle = C.down;
          ctx.lineWidth = 1.3;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(xOf(exIdx - 1), uPrevY);
          ctx.lineTo(exX, uDropY);
          ctx.stroke();
          ctx.setLineDash([]);

          var pillW = 86;
          var pillH = 20;
          var pillX = exX - pillW - 18;
          var pillY = uDropY + 6;
          drawPill(ctx, pillX, pillY, pillW, pillH, C.pillBg, 'rgba(38,166,154,0.72)', 5);
          drawMathSafe(ctx, '-4.57\\%\\;(\\text{假})', pillX + pillW * 0.5, pillY + pillH * 0.5, {
            size: 11,
            color: C.down,
            align: 'center'
          });
          ctx.restore();
        }

        // 2) Draw 红绿全收益 K 线 (全收益净值)
        for (var j = 0; j < trPostCount; j++) {
          var tcx = xOf(j);
          var tAlpha = j >= exIdx ? 1.0 : 0.92;
          drawSingleCandle(ctx, trCandles[j], tcx + 1.0, bodyW * 0.96, yTop, C.up, C.down, tAlpha);
        }

        // Glowing Cash Dividend Relay Arrow lifting from -4.57% gap up to TR candle
        if (p > 0.36) {
          var yFrom = yTop(unitNav[exIdx]) - 2;
          var yTo = yTop(trNav[exIdx]) + 3;
          drawGlowingArrow(ctx, exX - 2, yFrom, exX + 2, yTo, pRelay, C.spot);

          if (pRelay > 0.45) {
            var lblA = easeOutCubic(seg(pRelay, 0.45, 0.85));
            ctx.save();
            ctx.globalAlpha *= lblA;
            drawPill(ctx, exX + 12, (yFrom + yTo) * 0.5 - 10, 46, 20, C.pillBg, 'rgba(247,183,49,0.55)', 5);
            drawTag(ctx, '+分红', exX + 35, (yFrom + yTo) * 0.5, { size: 10.5, color: C.spot, align: 'center' });
            ctx.restore();
          }
        }

        // +0.59% (真) callout cleanly right of the dashed ex-div line
        if (p > 0.45) {
          var trCallA = easeOutCubic(seg(p, 0.45, 0.56));
          var trExY = yTop(trNav[exIdx]);
          ctx.save();
          ctx.globalAlpha *= trCallA;
          var tpW = 86;
          var tpH = 20;
          var tpX = exX + 36;
          var tpY = trExY - 26;
          drawPill(ctx, tpX, tpY, tpW, tpH, C.pillBg, 'rgba(239,83,80,0.70)', 5);
          drawMathSafe(ctx, '+0.59\\%\\;(\\text{真})', tpX + tpW * 0.5, tpY + tpH * 0.5, {
            size: 11,
            color: C.up,
            align: 'center'
          });
          ctx.restore();
        }

        // End-of-window +5.16% Gap Caliper Bracket between TR and Price-Only
        if (p > 0.64) {
          var brA = easeOutCubic(seg(p, 0.64, 0.78));
          var endX = xOf(N - 1) + 7;
          var yUend = yTop(unitNav[N - 1]);
          var yTend = yTop(trNav[N - 1]);
          ctx.save();
          ctx.globalAlpha *= brA;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(endX - 5, yTend);
          ctx.lineTo(endX, yTend);
          ctx.lineTo(endX, yUend);
          ctx.lineTo(endX - 5, yUend);
          ctx.stroke();

          // Place +5.16% 缺口 pill in empty top-right sky (clear of all candles, wicks & 1.00 line)
          var gpW = 104;
          var gpH = 21;
          var gpX = endX - gpW - 16;
          var gpY = topPane.y + 6; // y=52..73: above 1.00 line (77.4) and 44px clear above right-side candles
          var gpMidY = gpY + gpH * 0.5;

          // Clean dashed elbow leader running outside the last candle to the top caliper jaw
          ctx.strokeStyle = 'rgba(247,183,49,0.72)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 2]);
          ctx.beginPath();
          ctx.moveTo(gpX + gpW, gpMidY);
          ctx.lineTo(endX, gpMidY);
          ctx.lineTo(endX, yTend);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = C.spot;
          ctx.beginPath();
          ctx.arc(endX, yTend, 2.4, 0, Math.PI * 2);
          ctx.fill();

          drawPill(ctx, gpX, gpY, gpW, gpH, C.pillBg, 'rgba(247,183,49,0.70)', 5);
          drawMathSafe(ctx, '+5.16\\%\\;\\text{缺口}', gpX + gpW * 0.5, gpMidY, {
            size: 11,
            color: C.spot,
            align: 'center'
          });
          ctx.restore();
        }

        // Opaque ex-div marker pill inside topPane upper sky (clear of top legend & candles)
        drawPill(ctx, exX - 27, topPane.y + 5, 54, 20, C.pillBg, 'rgba(247,183,49,0.60)', 5);
        drawTag(ctx, '除息日', exX, topPane.y + 15, { size: 10.5, color: C.spot, align: 'center' });

        // ---------------------------------------------------------------------
        // Bottom Aligned TV Sub-Pane: Growing Green/Gold Cumulative Gap Bars
        // ---------------------------------------------------------------------
        var baseLineY = yBot(0);
        for (var k = 0; k < N; k++) {
          var gv = gapSeries[k];
          if (gv <= 0.02) continue;
          var barProg = k < exIdx ? 1.0 : clamp01((pBars * (N - exIdx) - (k - exIdx)) * 0.55 + (pBars > 0 ? 0.15 : 0));
          if (p <= 0.68) barProg = k === exIdx ? easeOutCubic(seg(p, 0.38, 0.58)) * 0.35 : 0;
          if (barProg <= 0.01) continue;

          var barH = (baseLineY - yBot(gv)) * barProg;
          var bx = xOf(k) - bodyW * 0.48;
          var bw = bodyW * 0.96;
          var grad = ctx.createLinearGradient(0, baseLineY - barH, 0, baseLineY);
          grad.addColorStop(0, C.spot);
          grad.addColorStop(1, C.down);
          ctx.save();
          ctx.fillStyle = grad;
          safeFillRect(ctx, bx, baseLineY - barH, bw, barH);
          ctx.restore();
        }

        // Bottom pane pill label (drawn AFTER bars)
        drawPill(ctx, botPane.x + 8, botPane.y + 6, 74, 18, C.pillBg, 'rgba(247,183,49,0.42)', 4);
        drawTag(ctx, '除息缺口', botPane.x + 45, botPane.y + 15, { size: 10.5, color: C.spot, align: 'center' });

        if (p > 0.72) {
          var subA = easeOutCubic(seg(p, 0.72, 0.85));
          ctx.save();
          ctx.globalAlpha *= subA;
          var tagW = 120;
          var tagH = 22;
          var tagRightX = exX - stepX * 0.5 - 10;
          var tagX = tagRightX - tagW * 0.5;
          var tagY = yBot(3.0);
          drawPill(ctx, tagX - tagW * 0.5, tagY - tagH * 0.5, tagW, tagH, C.pillBg, 'rgba(247,183,49,0.72)', 5);
          drawMathSafe(ctx, '\\text{累积除息}\\;+5.16\\%', tagX, tagY, {
            size: 10.5,
            color: C.spot,
            align: 'center'
          });

          var barEdgeX = xOf(exIdx) - bodyW * 0.48 - 2;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(tagRightX + 1, tagY);
          ctx.lineTo(barEdgeX - 3, tagY);
          ctx.stroke();
          ctx.fillStyle = C.spot;
          ctx.beginPath();
          ctx.moveTo(barEdgeX, tagY);
          ctx.lineTo(barEdgeX - 5, tagY - 3.2);
          ctx.lineTo(barEdgeX - 5, tagY + 3.2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        if (dropFlashP > 0 && dropFlashP < 1 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, exX - 1.0, yTop(unitNav[exIdx]), 36, dropFlashP, {
            color: '#2dd4bf',
            sparks: 8
          });
        }

        if (shake && typeof shake.restore === 'function') {
          shake.restore(ctx);
        }
        cam.reset(ctx);
      }
    });

    if (state) {
      var customBeats = SUBTITLES.map(function (s, idx) {
        return {
          idx: idx,
          p0: s.p0,
          p1: s.p1,
          t0: s.p0 * DURATION,
          t1: s.p1 * DURATION,
          text: s.text
        };
      });
      state.duration = DURATION;
      state.learningSubCues = customBeats;
      state.learningBeats = customBeats;
      state.subCues = customBeats;
      state.beats = customBeats;
      if (typeof state.setPresentationMode === 'function') {
        state.setPresentationMode(false);
      }
    }

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
