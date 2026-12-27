/*
 * Scene 19 (#w-rv5-close2close): 五日已实现波动率 (Close-to-Close RV5)
 * Canvas-Only MUTE Wordless Standard + Manim Motion + TV K-Lines:
 *   - Left Pane: 510880 5-day TV K-lines (drawTVCandles) + C_0 anchor + close-to-close return arrows r_1..r_5
 *   - Right Pane: Physical unfold from r_1..r_5 into proportionally-sized r_1^2..r_5^2 squares (72.6% dominates)
 *                 -> explicit sqrt radical step -> RV_5 = 5.3181% -> physical stretch x sqrt(252/5) -> 37.75%
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    grid: 'rgba(148, 163, 184, 0.12)',
    axis: 'rgba(148, 163, 184, 0.35)',
    ivory: '#f8fafc',
    gold: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    muted: '#94a3b8',
    dim: '#64748b',
    cyan: '#38bdf8',
    whiteDash: 'rgba(248, 250, 252, 0.55)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seg(t, a, b) {
    if (b <= a) return t >= b ? 1 : 0;
    return clamp((t - a) / (b - a), 0, 1);
  }

  function easeOutCubic(t) {
    var u = 1 - clamp(t, 0, 1);
    return 1 - u * u * u;
  }

  function easeInOutCubic(t) {
    var x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h);
    ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr);
    ctx.arcTo(x, y, x + rr, y, rr);
    ctx.closePath();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, opts);
    } else {
      var o = opts || {};
      ctx.save();
      ctx.font = (o.weight || 'normal') + ' ' + (o.size || 11) + 'px ' + SANS;
      ctx.fillStyle = o.color || C.ivory;
      ctx.textAlign = o.align || 'left';
      ctx.textBaseline = o.baseline || 'middle';
      ctx.fillText(String(expr).replace(/[$\\{}]/g, ''), x, y);
      ctx.restore();
    }
  }

  function drawPillMath(ctx, expr, x, y, opts) {
    var o = opts || {};
    var padX = o.padX != null ? o.padX : 5;
    var padY = o.padY != null ? o.padY : 3;
    var sz = o.size || 9.5;
    var m = (typeof root.measureMath === 'function')
      ? root.measureMath(ctx, expr, { size: sz, weight: o.weight || 'bold', mathMode: o.mathMode })
      : { width: String(expr).replace(/[$\\{}]/g, '').length * sz * 0.58, ascent: sz * 0.8, descent: sz * 0.2 };
    var w = m.width + padX * 2;
    var h = (m.ascent + m.descent) + padY * 2;
    var bx = x - w * 0.5;
    var by = y - h * 0.5;

    ctx.save();
    roundRect(ctx, bx, by, w, h, 4);
    ctx.fillStyle = 'rgba(11, 15, 25, 0.90)';
    ctx.fill();
    ctx.strokeStyle = o.border || 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    drawMathSafe(ctx, expr, x, y, {
      size: sz,
      color: o.color || C.ivory,
      weight: o.weight || 'bold',
      align: 'center',
      baseline: 'middle',
      mathMode: o.mathMode
    });
  }

  function drawArrowHead(ctx, x1, y1, x2, y2, size, color) {
    var ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(ang - 0.42), y2 - size * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - size * Math.cos(ang + 0.42), y2 - size * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  root.SCENE_STUDIO['w-rv5-close2close'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var rvData = (data && data.rv5_real_example) ? data.rv5_real_example : data;
    if (!rvData || !rvData.closes || rvData.closes.length < 5) return null;

    var ticker = rvData.ticker || '510880';
    var date0 = rvData.date_0 || '2022-04-22';
    var c0 = typeof rvData.C_0 === 'number' ? rvData.C_0 : 2.880431;
    var dates = rvData.dates || [];
    var opens = rvData.opens || [];
    var highs = rvData.highs || [];
    var lows = rvData.lows || [];
    var closes = rvData.closes || [];

    // Derive close-to-close log returns directly from C_0 and closes[0..4]
    var rLog = [];
    var rPct = [];
    var r2 = [];
    var sumR2 = 0;
    var prevC = c0;
    for (var i = 0; i < 5; i++) {
      var ri = Math.log(closes[i] / prevC);
      rLog.push(ri);
      rPct.push(ri * 100);
      var ri2 = ri * ri;
      r2.push(ri2);
      sumR2 += ri2;
      prevC = closes[i];
    }
    var rv5 = Math.sqrt(sumR2);
    var rv5Pct = rv5 * 100;
    var annFactor = Math.sqrt(252 / 5);
    var rvAnnPct = rv5Pct * annFactor;

    var candles = [];
    for (var k = 0; k < 5; k++) {
      candles.push({ o: opens[k], h: highs[k], l: lows[k], c: closes[k] });
    }

    var allPrices = [c0].concat(highs).concat(lows);
    var rawMin = Math.min.apply(null, allPrices);
    var rawMax = Math.max.apply(null, allPrices);
    var pPad = (rawMax - rawMin) * 0.22 || 0.04;
    var minP = rawMin - pPad;
    var maxP = rawMax + pPad;

    var maxR2 = Math.max.apply(null, r2);

    var ww = 760;
    var wh = 420;
    var keyframes = [
      { p: 0.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.0 },
      { p: 1.00, cx: ww * 0.5, cy: wh * 0.5, zoom: 1.0 }
    ];

    var r1Str = (rPct[0] >= 0 ? '+' : '') + rPct[0].toFixed(2);
    var r1ShareStr = (r2[0] / sumR2 * 100).toFixed(1);
    var SUBTITLES = [
      { p0: 0.000, p1: 0.240, text: '在正式训练神经网络预测波动率之前，先明确它的预测目标是什么。以今天 $t$ 为界：左侧是过去 $5$ 天真实走出来的事后已实现波动率 $\\text{RV}_5$，右侧是期权价格反推的未来事前隐含波动率 $\\text{IV}$。' },
      { p0: 0.240, p1: 0.383, text: '我们用 ' + ticker + ' 连续 $5$ 个真实交易日把 $\\text{RV}_5$ 一步步算出来。注意相邻两天之间的白色虚线隔夜跳空：如果只看日内涨跌，就会把跳空风险整个漏掉。' },
      { p0: 0.383, p1: 0.541, text: '所以必须采用收盘到收盘的对数收益 $r_i = \\ln(C_i / C_{i-1})$，从基准收盘价 $C_0$ 逐日首尾衔接到 $C_5$，把隔夜与盘中波动全部纳入；这周首日一笔 $r_1 = ' + r1Str + '\\%$ 的大跌主导了全局。' },
      { p0: 0.541, p1: 0.668, text: '把这 $5$ 根收益依次展开成面积成正比的平方块 $r_i^2$：平方运算会非线性放大单日大跌，第一天的跌势就占掉了整周方差和的 $' + r1ShareStr + '\\%$。' },
      { p0: 0.668, p1: 0.794, text: '把五个平方块相加再开平方根，就得到精确的 $5$ 日已实现波动率 $\\text{RV}_5 = ' + rv5Pct.toFixed(4) + '\\%$——这正是后续神经网络模型要直接预测的未来 $5$ 日波动率目标。' },
      { p0: 0.794, p1: 1.010, text: '最后乘以时间缩放因子 $\\sqrt{252/5}$，把 $5$ 日 $\\text{RV}_5 = ' + rv5Pct.toFixed(2) + '\\%$ 折算成年化 $' + rvAnnPct.toFixed(2) + '\\%$，这样就能和期权隐含波动率放在同一把年化标尺下直接对比。' }
    ];

    return root.createStudioStage(el, {
      height: wh,
      duration: 14.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var pMain = clamp((p - 0.24) / 0.76, 0, 1);
        var tMain = pMain * 9.6;

        var cam = root.applyTrackCamera(ctx, w, h, ww, wh, keyframes, p);
        cam.apply(ctx);

        // =================================================================
        // ACT 0 (p = 0.00..0.24): Ex-post RV_5 vs Ex-ante IV (strict alpha=0 at p>=0.24)
        // =================================================================
        if (p < 0.24) {
          var a0 = (p < 0.21) ? 1 : (1 - seg(p, 0.21, 0.24));
          var pLeft0 = easeOutCubic(seg(p, 0.00, 0.11));
          var pRight0 = easeOutCubic(seg(p, 0.06, 0.18));

          ctx.save();
          ctx.globalAlpha = a0;

          var tlY = 205;
          var midX0 = 380;

          // Center "今天 t" vertical divider
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(midX0, 68);
          ctx.lineTo(midX0, 344);
          ctx.stroke();
          ctx.setLineDash([]);

          drawPillMath(ctx, '今天 t', midX0, 48, {
            size: 11, color: C.ivory, border: 'rgba(248, 250, 252, 0.45)'
          });

          // Horizontal timeline axis
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(64, tlY);
          ctx.lineTo(696, tlY);
          ctx.stroke();
          drawArrowHead(ctx, 680, tlY, 698, tlY, 6, C.axis);

          // Left side: Past 5 days realized volatility (RV_5)
          if (pLeft0 > 0.01) {
            ctx.save();
            ctx.globalAlpha = a0 * pLeft0;
            drawMathSafe(ctx, '过去 5 天已发生', 212, 82, {
              size: 12, color: C.gold, weight: 'bold', align: 'center'
            });
            drawMathSafe(ctx, '\\text{RV}_5 = \\sqrt{\\sum_{k=0}^{4} r_{t-k}^2}', 212, 120, {
              size: 14.5, color: C.gold, weight: 'bold', align: 'center', mathMode: true
            });

            // 5 realized return bars along the past timeline
            var barXs = [104, 158, 212, 266, 320];
            for (var bi = 0; bi < 5; bi++) {
              var bReveal = clamp((pLeft0 * 5 - bi * 0.6), 0, 1);
              var bh = Math.max(8, Math.abs(rPct[bi]) * 9.5) * bReveal;
              var isPosB = rPct[bi] >= 0;
              ctx.fillStyle = bi === 0 ? C.gold : (isPosB ? C.up : C.down);
              ctx.fillRect(barXs[bi] - 7, isPosB ? (tlY - bh) : tlY, 14, bh);
            }

            drawMathSafe(ctx, '事后已实现波动率', 212, 272, {
              size: 12.5, color: C.ivory, weight: 'bold', align: 'center'
            });
            drawMathSafe(ctx, '由过去 5 天真实收盘涨跌幅算出的', 212, 298, {
              size: 10.5, color: C.muted, align: 'center'
            });
            drawMathSafe(ctx, '“已发生震幅”', 212, 320, {
              size: 11.5, color: C.gold, weight: 'bold', align: 'center'
            });
            ctx.restore();
          }

          // Right side: Future option market implied volatility (IV)
          if (pRight0 > 0.01) {
            ctx.save();
            ctx.globalAlpha = a0 * pRight0;
            drawMathSafe(ctx, '未来期权市场定价', 548, 82, {
              size: 12, color: C.cyan, weight: 'bold', align: 'center'
            });
            drawMathSafe(ctx, '\\text{IV}', 548, 120, {
              size: 16.5, color: C.cyan, weight: 'bold', align: 'center', mathMode: true
            });

            // Forward-looking IV uncertainty cone opening rightward from today t
            var coneEnd = lerp(midX0, 672, pRight0);
            var coneSpan = 46 * pRight0;
            ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
            ctx.beginPath();
            ctx.moveTo(midX0, tlY);
            ctx.lineTo(coneEnd, tlY - coneSpan);
            ctx.lineTo(coneEnd, tlY + coneSpan);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = C.cyan;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(midX0, tlY);
            ctx.lineTo(coneEnd, tlY - coneSpan);
            ctx.moveTo(midX0, tlY);
            ctx.lineTo(coneEnd, tlY + coneSpan);
            ctx.stroke();
            ctx.setLineDash([]);

            drawMathSafe(ctx, '事前隐含波动率', 548, 272, {
              size: 12.5, color: C.ivory, weight: 'bold', align: 'center'
            });
            drawMathSafe(ctx, '期权价格反推出的', 548, 298, {
              size: 10.5, color: C.muted, align: 'center'
            });
            drawMathSafe(ctx, '“未来恐慌预期”', 548, 320, {
              size: 11.5, color: C.cyan, weight: 'bold', align: 'center'
            });
            ctx.restore();
          }

          ctx.restore();
          cam.reset(ctx);
          return;
        }

        // Timeline phases (remapped to pMain in [0, 1] -> tMain in [0, 9.6])
        var pK = easeOutCubic(seg(tMain, 0.0, 1.8));
        var pArc = easeOutCubic(seg(tMain, 1.8, 3.8));
        var pSq = easeOutCubic(seg(tMain, 3.8, 5.4));
        var pRad = easeOutCubic(seg(tMain, 5.4, 7.0));
        var pAnn = easeInOutCubic(seg(tMain, 7.0, 9.0));

        // Layout coordinates (compact left K-line pane so 5d bars sit tight shoulder-to-shoulder)
        var leftX = 48;
        var leftW = 216;
        var kTop = 36;
        var kH = 318;
        var kBot = kTop + kH;
        var stepX = leftW / 6;

        function xDay(idx) { return leftX + (idx + 0.5) * stepX; }
        function yPrice(val) {
          var ratio = (val - minP) / Math.max(1e-9, maxP - minP);
          return kTop + kH - ratio * kH;
        }

        // -----------------------------------------------------------------
        // 1. Always-visible Grids, Y-Axes & X-Dates (t = 0 ready, zoom=1.0)
        // -----------------------------------------------------------------
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        var yTicks = 4;
        for (var gi = 0; gi <= yTicks; gi++) {
          var pv = minP + (maxP - minP) * (gi / yTicks);
          var gy = yPrice(pv);
          ctx.beginPath();
          ctx.moveTo(leftX, gy);
          ctx.lineTo(leftX + leftW, gy);
          ctx.stroke();
          drawMathSafe(ctx, pv.toFixed(2), leftX - 6, gy, {
            size: 9.5, color: C.muted, align: 'right', mathMode: true
          });
        }

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(leftX, kTop);
        ctx.lineTo(leftX, kBot);
        ctx.lineTo(leftX + leftW, kBot);
        ctx.stroke();

        // Single clean 0-4 char micro-tag on top-left (far from || pause icon)
        drawMathSafe(ctx, ticker, leftX + 4, 20, {
          size: 11, color: C.ivory, weight: 'bold', align: 'left'
        });

        // X-axis date labels (all 6 dates visible from t=0)
        var allDates = [date0].concat(dates);
        ctx.font = '10px ' + MONO;
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (var di = 0; di < allDates.length; di++) {
          var lbl = (allDates[di] || '').slice(5);
          ctx.fillText(lbl, xDay(di), kBot + 7);
        }

        // Vertical divider between left & right panes
        var divX = 282;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.20)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(divX, 20);
        ctx.lineTo(divX, wh - 20);
        ctx.stroke();

        // -----------------------------------------------------------------
        // 2. Left Pane: C_0 Anchor + 510880 TV K-Lines + Close-to-Close Arrows
        // -----------------------------------------------------------------
        var x0 = xDay(0);
        var y0 = yPrice(c0);
        ctx.save();
        ctx.strokeStyle = 'rgba(247, 183, 49, 0.28)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(x0, kTop);
        ctx.lineTo(x0, kBot);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.fillStyle = C.gold;
        ctx.beginPath();
        ctx.arc(x0, y0, 4.5, 0, Math.PI * 2);
        ctx.fill();
        drawPillMath(ctx, 'C_0=' + c0.toFixed(2), x0 + 6, y0 - 18, {
          size: 9.5, color: C.gold, border: 'rgba(247, 183, 49, 0.45)', mathMode: true
        });
        ctx.restore();

        var visCount = Math.max(1, Math.min(5, Math.ceil(pK * 5)));
        if (pK > 0.01 && typeof root.drawTVCandles === 'function') {
          var subCandles = candles.slice(0, visCount);
          root.drawTVCandles(ctx, subCandles, leftX + stepX, kTop, stepX * visCount, kH, {
            minPrice: minP,
            maxPrice: maxP,
            gridLines: 0,
            upColor: C.up,
            downColor: C.down
          });
        }

        // Overnight gap dashed lines (C_{i-1} -> O_i)
        var prevClose = c0;
        for (var gi2 = 0; gi2 < visCount; gi2++) {
          var xPrev = xDay(gi2);
          var xCur = xDay(gi2 + 1);
          ctx.save();
          ctx.globalAlpha = 0.48;
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = C.whiteDash;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(xPrev, yPrice(prevClose));
          ctx.lineTo(xCur, yPrice(opens[gi2]));
          ctx.stroke();
          ctx.restore();
          prevClose = closes[gi2];
        }

        // Close-to-Close return arrows r_1..r_5 (C_{i-1} -> C_i)
        var pts = [{ x: xDay(0), y: yPrice(c0) }];
        for (var j = 0; j < 5; j++) {
          pts.push({ x: xDay(j + 1), y: yPrice(closes[j]) });
        }

        if (pArc > 0.01) {
          var maxSeg = pArc * 5;
          for (var s = 0; s < 5; s++) {
            var f = clamp(maxSeg - s, 0, 1);
            if (f <= 0) break;
            var pA = pts[s];
            var pB = pts[s + 1];
            var nx = lerp(pA.x, pB.x, f);
            var ny = lerp(pA.y, pB.y, f);
            var isPos = rPct[s] >= 0;
            var arrowCol = s === 0 ? C.gold : (isPos ? C.up : C.down);

            ctx.save();
            ctx.strokeStyle = arrowCol;
            ctx.lineWidth = s === 0 ? 2.5 : 1.9;
            ctx.beginPath();
            ctx.moveTo(pA.x, pA.y);
            ctx.lineTo(nx, ny);
            ctx.stroke();

            if (f > 0.15) {
              drawArrowHead(ctx, pA.x, pA.y, nx, ny, 6.5, arrowCol);
            }

            // Place r_1..r_5 pills completely outside candle high/low envelope with leader lines
            if (f > 0.55) {
              var lblAlpha = clamp((f - 0.55) / 0.35, 0, 1);
              ctx.globalAlpha = lblAlpha;
              var midX = (pA.x + pB.x) * 0.5;
              var midY = (pA.y + pB.y) * 0.5;
              var placeBelow = (s % 2 === 0); // r1, r3, r5 below lows; r2, r4 above highs
              var envY;
              if (placeBelow) {
                var loVal = s === 0 ? Math.min(c0, lows[0]) : Math.min(lows[s - 1], lows[s]);
                envY = yPrice(loVal) + 20;
              } else {
                var hiVal = Math.max(highs[s - 1], highs[s]);
                envY = yPrice(hiVal) - 20;
              }
              envY = clamp(envY, kTop + 14, kBot - 14);

              ctx.strokeStyle = arrowCol;
              ctx.globalAlpha = lblAlpha * 0.55;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(midX, midY);
              ctx.lineTo(midX, envY);
              ctx.stroke();

              ctx.globalAlpha = lblAlpha;
              var rStr = 'r_' + (s + 1) + ' = ' + (isPos ? '+' : '') + rPct[s].toFixed(2) + '\\%';
              drawPillMath(ctx, rStr, midX, envY, {
                size: 9, color: arrowCol, border: arrowCol, mathMode: true
              });
            }
            ctx.restore();
          }
        }

        // -----------------------------------------------------------------
        // 3. Right Pane: Unfold r_i -> Proportional r_i^2 Squares -> sqrt -> Stretch
        // -----------------------------------------------------------------
        var rightX = 300;
        var rightW = 436;
        var sqBaseY = 134;
        var maxSide = 92;
        var gapSq = 16;
        var curX = rightX;

        // Precompute square positions for flying unfold trajectories
        var sqGeom = [];
        for (var q0 = 0; q0 < 5; q0++) {
          var fs = Math.sqrt(r2[q0] / maxR2) * maxSide;
          sqGeom.push({ x: curX, side: fs });
          curX += fs + gapSq;
        }

        // Baseline for squares (always visible from t=0)
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rightX, sqBaseY);
        ctx.lineTo(rightX + rightW, sqBaseY);
        ctx.stroke();

        // Physical flight + unfolding of each return segment into its r_i^2 square
        // Hidden (alpha = 0) until Beat 2 (pSq > 0.01) to prevent Frame 1 spoiler
        if (pSq > 0.01) {
          for (var q = 0; q < 5; q++) {
            var g = sqGeom[q];
            var fullSide = g.side;
            var isPosQ = rPct[q] >= 0;
            var strokeCol = q === 0 ? C.gold : (isPosQ ? C.up : C.down);
            var fillCol = q === 0
              ? 'rgba(247, 183, 49, 0.28)'
              : (isPosQ ? 'rgba(239, 83, 80, 0.36)' : 'rgba(38, 166, 154, 0.42)');

            // Staggered launch per day i=0..4
            var tLocal = clamp((pSq * 1.45) - q * 0.11, 0, 1);
            var flyT = clamp(tLocal / 0.45, 0, 1);
            var unfoldT = clamp((tLocal - 0.35) / 0.65, 0, 1);

            // Flying parcel from arrow midpoint to square center
            if (flyT > 0 && flyT < 1) {
              var srcX = (pts[q].x + pts[q + 1].x) * 0.5;
              var srcY = (pts[q].y + pts[q + 1].y) * 0.5;
              var dstX = g.x + fullSide * 0.5;
              var dstY = sqBaseY - fullSide * 0.5;
              var ctrlX = (srcX + dstX) * 0.5;
              var ctrlY = Math.min(srcY, dstY) - 42;
              var u = 1 - flyT;
              var fx = u * u * srcX + 2 * u * flyT * ctrlX + flyT * flyT * dstX;
              var fy = u * u * srcY + 2 * u * flyT * ctrlY + flyT * flyT * dstY;

              ctx.save();
              ctx.strokeStyle = strokeCol;
              ctx.globalAlpha = 0.35;
              ctx.setLineDash([3, 3]);
              ctx.beginPath();
              ctx.moveTo(srcX, srcY);
              ctx.quadraticCurveTo(ctrlX, ctrlY, fx, fy);
              ctx.stroke();
              ctx.globalAlpha = 0.95;
              ctx.fillStyle = strokeCol;
              ctx.beginPath();
              ctx.arc(fx, fy, 3.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }

            // Unfold: width grows first as 1D bar, then extrudes vertically into 2D square
            var curW = fullSide * clamp(unfoldT * 1.4, 0, 1);
            var curH = fullSide * clamp((unfoldT - 0.2) / 0.8, 0.06, 1);

            ctx.save();
            ctx.globalAlpha = clamp(unfoldT * 1.5, 0, 1);
            if (curW > 0.5) {
              ctx.fillStyle = fillCol;
              ctx.strokeStyle = strokeCol;
              ctx.lineWidth = 1.4;
              ctx.fillRect(g.x, sqBaseY - curH, curW, curH);
              ctx.strokeRect(g.x, sqBaseY - curH, curW, curH);
            }
            if (q === 0 && unfoldT > 0.5) {
              var share = (r2[0] / sumR2 * 100).toFixed(1) + '%';
              drawMathSafe(ctx, share, g.x + fullSide * 0.5, sqBaseY - fullSide * 0.5, {
                size: 11, color: C.gold, weight: 'bold', align: 'center'
              });
            }
            drawMathSafe(ctx, 'r_' + (q + 1) + '^2', g.x + fullSide * 0.5, sqBaseY + 13, {
              size: 10, color: strokeCol, weight: 'bold', align: 'center', mathMode: true
            });
            ctx.restore();

            if (q < 4 && unfoldT > 0.3) {
              ctx.save();
              ctx.globalAlpha = unfoldT * 0.7;
              drawMathSafe(ctx, '+', g.x + fullSide + gapSq * 0.5, sqBaseY - 10, {
                size: 11, color: C.muted, align: 'center'
              });
              ctx.restore();
            }
          }
        }

        // 3B. Explicit sqrt radical step: sum(r_i^2) = 0.00282817 -> sqrt(...) -> 5.3181%
        // >= 20px vertical clearance between r_1^2 (y=147), sum (y=176), sqrt (y=224), and RV_5 (y=272)
        var sumY = 176;
        var radY = 224;
        var rv5Y = 272;

        if (pSq > 0.25) {
          ctx.save();
          ctx.globalAlpha = clamp((pSq - 0.25) / 0.45, 0, 1);
          drawMathSafe(ctx, '\\sum_{i=1}^{5} r_i^2 = ' + sumR2.toFixed(8), rightX, sumY, {
            size: 12, color: C.ivory, weight: 'bold', align: 'left', mathMode: true
          });
          ctx.restore();
        }

        // Golden downward arrows aligned squarely with sqrt(0.00282817) -> RV_5, clear of i=1 under sum
        if (pRad > 0.01) {
          ctx.save();
          ctx.globalAlpha = clamp(pRad * 1.5, 0, 1);

          var arrX = rightX + 54;
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(arrX, sumY + 12);
          ctx.lineTo(arrX, radY - 15);
          ctx.stroke();
          drawArrowHead(ctx, arrX, sumY + 12, arrX, radY - 14, 5.0, C.gold);

          // Explicit sqrt radical step
          drawMathSafe(ctx, '\\sqrt{\\,' + sumR2.toFixed(8) + '\\,}', rightX, radY, {
            size: 13, color: C.cyan, weight: 'bold', align: 'left', mathMode: true
          });

          // Result RV_5 = 5.3181%
          var rv5Reveal = clamp((pRad - 0.35) / 0.65, 0, 1);
          if (rv5Reveal > 0.01) {
            ctx.globalAlpha = rv5Reveal;
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(arrX, radY + 14);
            ctx.lineTo(arrX, rv5Y - 15);
            ctx.stroke();
            drawArrowHead(ctx, arrX, radY + 14, arrX, rv5Y - 14, 5.0, C.gold);

            drawMathSafe(ctx, '\\text{RV}_5 = ' + rv5Pct.toFixed(4) + '\\%', rightX, rv5Y, {
              size: 13.5, color: C.gold, weight: 'bold', align: 'left', mathMode: true
            });
          }
          ctx.restore();
        }

        // 3C. Physical stretching bar: RV_5 (5.3181%) x sqrt(252/5) -> 37.75%
        var trackX = rightX;
        var trackW = 400;
        var maxScale = 40;
        var barY = 316;
        var barH = 14;
        var axisY = 342;

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(trackX, axisY);
        ctx.lineTo(trackX + trackW, axisY);
        ctx.stroke();

        [0, 10, 20, 30, 40].forEach(function (tv) {
          var tx = trackX + (tv / maxScale) * trackW;
          ctx.strokeStyle = C.axis;
          ctx.beginPath();
          ctx.moveTo(tx, axisY - 4);
          ctx.lineTo(tx, axisY + 4);
          ctx.stroke();
          drawMathSafe(ctx, tv + '\\%', tx, axisY + 14, {
            size: 9.5, color: C.muted, align: 'center', mathMode: true
          });
        });

        var rv5BarW = (rv5Pct / maxScale) * trackW;
        var annBarW = (rvAnnPct / maxScale) * trackW;
        var curBarW = lerp(rv5BarW, annBarW, pAnn);
        var curPctVal = lerp(rv5Pct, rvAnnPct, pAnn);

        if (pRad > 0.45 || pAnn > 0) {
          var barAlpha = pAnn > 0 ? 1 : clamp((pRad - 0.45) / 0.5, 0, 1);
          ctx.save();
          ctx.globalAlpha = barAlpha;

          // Ghost anchor of original 5-day RV_5
          ctx.fillStyle = 'rgba(247, 183, 49, 0.25)';
          ctx.fillRect(trackX, barY, rv5BarW, barH);

          // Active stretching bar
          ctx.fillStyle = pAnn > 0.05 ? C.cyan : C.gold;
          ctx.fillRect(trackX, barY, curBarW, barH);

          // Anchor tick at RV_5
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(trackX + rv5BarW, barY - 3);
          ctx.lineTo(trackX + rv5BarW, barY + barH + 3);
          ctx.stroke();

          // Moving tip multiplier badge & annualized readout (no duplicate RV_5 readout!)
          if (pAnn > 0.02) {
            drawMathSafe(ctx, '\\times\\sqrt{252/5}', Math.min(trackX + curBarW, trackX + trackW - 42), barY - 12, {
              size: 11, color: C.cyan, weight: 'bold', align: 'center', mathMode: true
            });
            drawMathSafe(ctx, '\\text{RV}_{\\text{ann}} = ' + curPctVal.toFixed(2) + '\\%', rightX, 382, {
              size: 13.5, color: C.ivory, weight: 'bold', align: 'left', mathMode: true
            });
          }

          ctx.restore();
        }

        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
