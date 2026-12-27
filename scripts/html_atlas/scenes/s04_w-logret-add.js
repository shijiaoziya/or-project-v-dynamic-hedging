(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    ivory: '#f8fafc',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.35)'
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
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 12) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, opts);
    } else {
      drawTag(ctx, expr.replace(/[$\\{}]/g, ''), x, y, opts);
    }
  }

  function drawCaliper(ctx, x, y1, y2, side, color, alpha, jawW) {
    if (alpha <= 0.01) return;
    var top = Math.min(y1, y2);
    var bot = Math.max(y1, y2);
    var dir = side === 'left' ? -1 : 1;
    var j = jawW || 6;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + dir * j, top);
    ctx.lineTo(x, top);
    ctx.lineTo(x, bot);
    ctx.lineTo(x + dir * j, bot);
    ctx.stroke();
    ctx.restore();
  }

  // 2n = 6 alternating +20% / -20% candles:
  // 100 -> 120 -> 96 -> 115.2 -> 92.16 -> 110.592 -> 88.4736
  var RAW_PRICES = [100, 120, 96, 115.2, 92.16, 110.592, 88.4736];
  var CANDLES = [];
  for (var i = 0; i < 6; i++) {
    var op = RAW_PRICES[i];
    var cl = RAW_PRICES[i + 1];
    var hi = Math.max(op, cl) * 1.008;
    var lo = Math.min(op, cl) * 0.992;
    CANDLES.push({
      idx: i,
      o: op,
      c: cl,
      h: hi,
      l: lo,
      isUp: cl >= op,
      diff: cl - op,
      logRet: Math.log(cl / op)
    });
  }

  root.SCENE_STUDIO['w-logret-add'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var keyframes = [
      { p: 0.00, cx: 360, cy: 210, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 210, zoom: 1.0 }
    ];

    var SUBTITLES = [
      { p0: 0.000, p1: 0.380, text: '看左边线性坐标：资产连续交替涨 $+20\\%$、跌 $-20\\%$，但 K 线像素高度却越走越短——先涨 $+20$、再跌 $-24$，六天后净值漂移到 $88.47$，简单百分比既不等高也无法直接相加。' },
      { p0: 0.380, p1: 0.500, text: '切换到右边对数坐标 $\\ln P$：所有 $+20\\%$ 的阳线立刻变成完全等高的位移 $\\ln(1.2) \\approx +0.1823$，不再受基准价格高低影响。' },
      { p0: 0.500, p1: 0.695, text: '同理，所有 $-20\\%$ 的阴线也严格等高，对应 $\\ln(0.8) \\approx -0.2231$——在对数尺度下，等比例涨跌就是等长位移，跌幅绝对值更大也解释了为何先涨后跌会净亏损。' },
      { p0: 0.695, p1: 0.900, text: '更关键的是时间可加性：我们把前 $5$ 根 K 线的对数收益 $r_1 \\dots r_5$ 依次平移到右侧首尾相接，多日累计变动直接变成向量相加。' },
      { p0: 0.900, p1: 1.010, text: '拼接终点与 $C_5$ 严丝合缝对齐：$\\ln(N_t / N_{t-5}) = \\sum r_k$。多日风险建模必须用对数收益而不是简单百分比，因为只有可加的日收益，才能把单日波动率与尾部情景准确聚合成五日风险。' }
    ];

    var state = root.createStudioStage(el, {
      height: 420,
      duration: 11.5,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var cam = root.applyTrackCamera(ctx, w, h, 720, 420, keyframes, p);
        cam.apply(ctx);

        var minP = 84;
        var maxP = 126;
        var lnMin = Math.log(minP);
        var lnMax = Math.log(maxP);

        // Left chart: Linear Y (compact tightly-packed candle cluster inside plot)
        var L = { x: 54, y: 50, w: 274, h: 326 };
        // Right chart: Log Y (leaves right margin 620..710 for Beat 3 stack)
        var R = { x: 404, y: 50, w: 212, h: 326 };

        var lStep = 28;
        var lBodyW = 20; // 20/28 = 0.714 TradingView tight pitch
        var lClusterX0 = L.x + (L.w - 6 * lStep) * 0.42;

        var rStep = 25;
        var rBodyW = 18; // 18/25 = 0.720 TradingView tight pitch
        var rClusterX0 = R.x + (R.w - 6 * rStep) * 0.50;

        function linY(val) {
          return L.y + L.h - ((val - minP) / (maxP - minP)) * L.h;
        }
        function logY(val) {
          return R.y + R.h - ((Math.log(val) - lnMin) / (lnMax - lnMin)) * R.h;
        }

        var linAlpha = p < 0.38 ? 1.0 : lerp(1.0, 0.15, easeInOutCubic(seg(p, 0.38, 0.45)));
        var logAlpha = lerp(0.15, 1.0, easeInOutCubic(seg(p, 0.36, 0.44)));
        var c6DimInBeat3 = lerp(1.0, 0.16, easeInOutCubic(seg(p, 0.70, 0.76)));

        // Vertical divider
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(352, 22);
        ctx.lineTo(352, 396);
        ctx.stroke();
        ctx.restore();

        // ---------------------------------------------------------------------
        // Chart Headers (0-4 char tags + drawMath)
        // ---------------------------------------------------------------------
        ctx.save();
        ctx.globalAlpha = linAlpha;
        drawTag(ctx, '线性坐标', L.x + L.w * 0.5 - 16, 26, { size: 13, color: C.text, align: 'right' });
        drawMathSafe(ctx, 'P', L.x + L.w * 0.5 - 8, 26, { size: 13, color: C.fut, align: 'left' });
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = logAlpha;
        drawTag(ctx, '对数坐标', R.x + R.w * 0.5 - 18, 26, { size: 13, color: C.text, align: 'right' });
        drawMathSafe(ctx, '\\ln P', R.x + R.w * 0.5 - 10, 26, { size: 13, color: C.spot, align: 'left' });
        ctx.restore();

        // ---------------------------------------------------------------------
        // Axes & Gridlines (ALWAYS visible!)
        // ---------------------------------------------------------------------
        var ticks = [85, 90, 95, 100, 105, 110, 115, 120, 125];

        function drawChartAxes(rect, clusterX0, stepX, yFn, alpha, isLog) {
          ctx.save();
          ctx.globalAlpha *= alpha;
          // Y axis & X axis
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(rect.x, rect.y);
          ctx.lineTo(rect.x, rect.y + rect.h);
          ctx.lineTo(rect.x + rect.w, rect.y + rect.h);
          ctx.stroke();

          for (var ti = 0; ti < ticks.length; ti++) {
            var tv = ticks[ti];
            var gy = yFn(tv);
            var isBase = tv === 100;
            ctx.strokeStyle = isBase ? 'rgba(247,183,49,0.28)' : C.grid;
            ctx.lineWidth = isBase ? 1.1 : 1.0;
            if (isBase) ctx.setLineDash([4, 3]);
            else ctx.setLineDash([]);
            ctx.beginPath();
            ctx.moveTo(rect.x, gy);
            ctx.lineTo(rect.x + rect.w, gy);
            ctx.stroke();
            ctx.setLineDash([]);

            if (!isLog || tv === 85 || tv === 90 || tv === 100 || tv === 110 || tv === 120 || tv === 125) {
              drawTag(ctx, String(tv), rect.x - 6, gy, {
                size: 10,
                color: isBase ? C.spot : C.muted,
                align: 'right',
                mono: true,
                weight: isBase ? 'bold' : 'normal'
              });
            }
          }

          // X ticks C_1 .. C_6
          for (var k = 0; k < 6; k++) {
            var cx = clusterX0 + (k + 0.5) * stepX;
            var tickAlpha = (isLog && k === 5) ? c6DimInBeat3 : 1.0;
            ctx.save();
            ctx.globalAlpha *= tickAlpha;
            ctx.strokeStyle = C.axis;
            ctx.beginPath();
            ctx.moveTo(cx, rect.y + rect.h);
            ctx.lineTo(cx, rect.y + rect.h + 4);
            ctx.stroke();
            drawMathSafe(ctx, 'C_' + (k + 1), cx, rect.y + rect.h + 15, {
              size: 10.5,
              color: C.muted,
              align: 'center'
            });
            ctx.restore();
          }
          ctx.restore();
        }

        drawChartAxes(L, lClusterX0, lStep, linY, linAlpha, false);
        drawChartAxes(R, rClusterX0, rStep, logY, logAlpha, true);

        // ---------------------------------------------------------------------
        // Render 6 Alternating TradingView K-Lines simultaneously (0..0.24)
        // ---------------------------------------------------------------------
        function drawAnimatedCandles(clusterX0, stepX, yFn, bodyW, alpha, isLog) {
          ctx.save();
          ctx.globalAlpha *= alpha;
          for (var k = 0; k < 6; k++) {
            var cStart = k * 0.036;
            var cEnd = cStart + 0.052;
            var cp = easeOutCubic(seg(p, cStart, cEnd));
            if (cp <= 0.005) continue;

            var c = CANDLES[k];
            var curC = lerp(c.o, c.c, cp);
            var curH = lerp(c.o, c.h, cp);
            var curL = lerp(c.o, c.l, cp);
            var col = c.isUp ? C.up : C.down;
            var cx = clusterX0 + (k + 0.5) * stepX;

            var yOp = yFn(c.o);
            var yCl = yFn(curC);
            var yHi = yFn(curH);
            var yLo = yFn(curL);

            ctx.save();
            if (isLog && k === 5) ctx.globalAlpha *= c6DimInBeat3;

            ctx.strokeStyle = col;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(cx, Math.min(yHi, yLo));
            ctx.lineTo(cx, Math.max(yHi, yLo));
            ctx.stroke();

            var bTop = Math.min(yOp, yCl);
            var bH = Math.max(2, Math.abs(yCl - yOp));
            ctx.fillStyle = col;
            ctx.fillRect(cx - bodyW * 0.5, bTop, bodyW, bH);
            ctx.restore();
          }
          ctx.restore();
        }

        drawAnimatedCandles(lClusterX0, lStep, linY, lBodyW, linAlpha, false);
        drawAnimatedCandles(rClusterX0, rStep, logY, rBodyW, logAlpha, true);

        // ---------------------------------------------------------------------
        // BEAT 1 (0.16..0.38): Linear Y Unequal Heights + Downward Drift
        // ---------------------------------------------------------------------
        var pB1 = easeOutCubic(seg(p, 0.18, 0.30));
        if (pB1 > 0.01) {
          ctx.save();
          ctx.globalAlpha *= pB1 * linAlpha;

          // Calipers & delta labels placed cleanly above (Red) / below (Green) each tight candle
          var b1Labels = ['+20', '-24', '+19.2', '-23.0'];
          for (var k1 = 0; k1 < 4; k1++) {
            var c1 = CANDLES[k1];
            var cx1 = lClusterX0 + (k1 + 0.5) * lStep;
            var y1a = linY(c1.o);
            var y1b = linY(c1.c);
            var col1 = c1.isUp ? C.up : C.down;
            drawCaliper(ctx, cx1 + lBodyW * 0.5 + 2, y1a, y1b, 'left', col1, 0.95, 3.5);
            var baseLblY = c1.isUp ? Math.min(y1a, y1b) - 11 : Math.max(y1a, y1b) + 12;
            drawTag(ctx, b1Labels[k1], cx1, baseLblY, {
              size: 9.5, color: col1, align: 'center', mono: true
            });
            if (k1 === 0 || k1 === 1) {
              drawTag(ctx, k1 === 0 ? '(+20%)' : '(-20%)', cx1, k1 === 0 ? baseLblY - 10 : baseLblY + 10, {
                size: 8.5, color: C.muted, align: 'center', mono: true
              });
            }
          }

          // Final close C_6 = 88.47 drift indicator
          var yEnd6 = linY(CANDLES[5].c);
          var cx6 = lClusterX0 + 5.5 * lStep;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(cx6, yEnd6);
          ctx.lineTo(L.x + L.w - 4, yEnd6);
          ctx.stroke();
          ctx.setLineDash([]);
          drawTag(ctx, '88.47', L.x + L.w - 4, yEnd6 + 11, {
            size: 10, color: C.spot, align: 'right', mono: true
          });

          // Micro-tags: 每步等比例 ±20% (left) & 不等高 (right)
          drawTag(ctx, '每步等比例 ±20%', L.x + 4, L.y - 2, {
            size: 11, color: C.spot, align: 'left'
          });
          drawTag(ctx, '不等高', L.x + L.w - 8, L.y - 2, {
            size: 11.5, color: C.up, align: 'right'
          });
          ctx.restore();
        }

        // ---------------------------------------------------------------------
        // BEAT 2 (0.38..0.70): Log Y Equal Proportional Heights + Calipers
        // ---------------------------------------------------------------------
        var pB2In = easeOutCubic(seg(p, 0.38, 0.48));
        var pB2Green = easeOutCubic(seg(p, 0.50, 0.60));
        var pB2FadeOut = 1 - easeInOutCubic(seg(p, 0.69, 0.75));
        var b2Alpha = pB2In * pB2FadeOut;

        if (b2Alpha > 0.01) {
          // Red +20% candles (idx 0, 2, 4) -> identical pixel height (+0.1823)
          for (var kr = 0; kr < 6; kr += 2) {
            var cr = CANDLES[kr];
            var cxr = rClusterX0 + (kr + 0.5) * rStep;
            var yra = logY(cr.o);
            var yrb = logY(cr.c);
            drawCaliper(ctx, cxr + rBodyW * 0.5 + 2, yra, yrb, 'left', C.up, b2Alpha, 3.5);
            if (kr === 0 || kr === 4) {
              var topCandleY = Math.min(yra, yrb);
              var labelY = kr === 0 ? (topCandleY - 14) : (logY(115.2) - 12);
              if (kr === 4) {
                ctx.save();
                ctx.globalAlpha *= b2Alpha * 0.65;
                ctx.strokeStyle = C.up;
                ctx.lineWidth = 1;
                ctx.setLineDash([2, 2]);
                ctx.beginPath();
                ctx.moveTo(cxr, topCandleY - 4);
                ctx.lineTo(cxr, labelY + 8);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();
              }
              drawMathSafe(ctx, '+0.1823', cxr, labelY, {
                size: 10, color: C.up, align: 'center', alpha: b2Alpha
              });
            }
          }

          // Green -20% candles (idx 1, 3, 5) -> identical pixel height (-0.2231)
          if (pB2Green > 0.01) {
            var gAlpha = pB2Green * pB2FadeOut;
            for (var kg = 1; kg < 6; kg += 2) {
              var cg = CANDLES[kg];
              var cxg = rClusterX0 + (kg + 0.5) * rStep;
              var yga = logY(cg.o);
              var ygb = logY(cg.c);
              drawCaliper(ctx, cxg + rBodyW * 0.5 + 2, yga, ygb, 'left', C.down, gAlpha, 3.5);
              if (kg === 1 || kg === 5) {
                drawMathSafe(ctx, '-0.2231', cxg, Math.max(yga, ygb) + 15, {
                  size: 10, color: C.down, align: 'center', alpha: gAlpha
                });
              }
            }

            // Micro-tag: 等比例 = 等高！
            ctx.save();
            ctx.globalAlpha *= gAlpha;
            drawTag(ctx, '等比例 = 等高！', R.x + R.w - 4, R.y - 2, {
              size: 11.5, color: C.spot, align: 'right'
            });
            ctx.restore();
          }
        }

        // ---------------------------------------------------------------------
        // BEAT 3 (0.70..1.00): Stack r_1..r_5 head-to-tail along right margin
        // ---------------------------------------------------------------------
        var pB3 = seg(p, 0.70, 1.00);
        if (pB3 > 0.005) {
          var yC0 = logY(RAW_PRICES[0]); // 100
          var yC5 = logY(RAW_PRICES[5]); // 110.592

          // Baseline C_0 = 100 guide to right margin
          var pBaseGuide = easeOutCubic(seg(p, 0.70, 0.76));
          ctx.save();
          ctx.globalAlpha *= pBaseGuide;
          ctx.strokeStyle = 'rgba(247,183,49,0.45)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(R.x, yC0);
          ctx.lineTo(690, yC0);
          ctx.stroke();
          ctx.setLineDash([]);
          drawMathSafe(ctx, 'C_0', 626, yC0 + 11, { size: 10, color: C.spot, align: 'left' });
          ctx.restore();

          // Physically translate r_1 .. r_5 head-to-tail onto right margin cascade
          var stackBaseX = 632;
          var stackStepX = 9;
          var curStackY = yC0;

          for (var ks = 0; ks < 5; ks++) {
            var cs = CANDLES[ks];
            var yOp = logY(cs.o);
            var yCl = logY(cs.c);
            var dy = yCl - yOp; // signed pixel displacement!

            var targetYStart = curStackY;
            var targetYEnd = curStackY + dy;
            curStackY = targetYEnd;

            var tStart = 0.72 + ks * 0.036;
            var tEnd = tStart + 0.065;
            var tp = easeInOutCubic(seg(p, tStart, tEnd));
            if (tp <= 0.005) continue;

            var srcX = rClusterX0 + (ks + 0.5) * rStep;
            var dstX = stackBaseX + ks * stackStepX;
            var curX = lerp(srcX, dstX, tp);
            var curY1 = lerp(yOp, targetYStart, tp);
            var curY2 = lerp(yCl, targetYEnd, tp);
            var colS = cs.isUp ? C.up : C.down;

            ctx.save();
            // Highlight source candle lightly while translating
            ctx.fillStyle = colS;
            ctx.fillRect(curX - 3.5, Math.min(curY1, curY2), 7, Math.max(2, Math.abs(curY2 - curY1)));

            // Head-to-tail connector dot at landed joint
            if (tp > 0.85) {
              ctx.globalAlpha = (tp - 0.85) / 0.15;
              ctx.fillStyle = C.ivory;
              ctx.beginPath();
              ctx.arc(dstX, targetYEnd, 2.2, 0, Math.PI * 2);
              ctx.fill();

              // Tiny r_k label above/below segment
              drawMathSafe(ctx, 'r_' + (ks + 1), dstX, cs.isUp ? Math.min(targetYStart, targetYEnd) - 10 : Math.max(targetYStart, targetYEnd) + 10, {
                size: 9.5, color: colS, align: 'center'
              });
            }
            ctx.restore();
          }

          // Final alignment: C_5 -> landed tip yC5 + net bracket + formula
          var pLand = easeOutCubic(seg(p, 0.90, 0.97));
          if (pLand > 0.01) {
            ctx.save();
            ctx.globalAlpha *= pLand;

            var cx5 = rClusterX0 + 4.5 * rStep;
            ctx.strokeStyle = C.ivory;
            ctx.lineWidth = 1.3;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(cx5, yC5);
            ctx.lineTo(690, yC5);
            ctx.stroke();
            ctx.setLineDash([]);

            // Net displacement bracket (C_0 -> C_5)
            drawCaliper(ctx, 686, yC5, yC0, 'left', C.spot, 1.0, 6);
            drawMathSafe(ctx, 'C_5', 693, yC5, { size: 10.5, color: C.ivory, align: 'left' });

            // Micro-tag + formula
            drawTag(ctx, '首尾相接', 662, R.y + 14, { size: 11.5, color: C.spot, align: 'center' });
            drawMathSafe(ctx, '\\ln(N_t / N_{t-5}) = \\sum r_k', 558, R.y + 34, {
              size: 11.5, color: C.ivory, align: 'center'
            });
            ctx.restore();
          }
        }
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
