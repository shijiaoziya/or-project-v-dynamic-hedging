(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var WORLD_W = 780;
  var WORLD_H = 440;
  var DURATION = 24.0;

  var C = {
    bg: '#060910',
    pillBg: 'rgba(8,13,24,0.96)',
    spot: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    fut: '#38bdf8',
    ivory: '#f8fafc',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.09)',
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

  function safeFillRect(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.fillRect(x, y, w, h);
    }
  }

  function drawPill(ctx, x, y, w, h, borderCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01 || w <= 0.5 || h <= 0.5) return;
    var r = Math.min(6, w * 0.5, h * 0.5);
    ctx.save();
    ctx.globalAlpha *= a;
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
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    if (borderCol) {
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();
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
      { p: 0.00, cx: 390, cy: 220, zoom: 1.0 },
      { p: 1.00, cx: 390, cy: 220, zoom: 1.0 }
    ];

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.340,
        text: '在线性价格坐标下，资产交替涨跌 $\\pm 20\\%$ 会因为基数变化而从 $100$ 衰减至 $88.47$，每一步的柱高各不相同，说明简单收益率无法直接跨日相加。'
      },
      {
        p0: 0.340, p1: 0.680,
        text: '改用右侧对数坐标 $\\ln P$ 后，每次上涨 $+20\\%$ 对应 $+0.1823$、每次下跌 $-20\\%$ 对应 $-0.2231$，卡尺量出的等比例涨跌在纵轴上高度完全一致。'
      },
      {
        p0: 0.680, p1: 1.010,
        text: '把前 $5$ 天的对数收益率 $r_1$ 到 $r_5$ 平移到右侧首尾相接，总位移恰好等于 $\\ln(N_t/N_{t-5})=\\sum r_k$，严格满足跨日加法分解，适合多日风险建模。'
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

        var minP = 84;
        var maxP = 126;
        var lnMin = Math.log(minP);
        var lnMax = Math.log(maxP);

        // Left chart: Linear Y; Right chart: Log Y (inside safe zone x=[24,756], y=[22,418])
        var L = { x: 64, y: 58, w: 280, h: 326 };
        var R = { x: 422, y: 58, w: 226, h: 326 };

        var lStep = 30;
        var lBodyW = 21;
        var lClusterX0 = L.x + (L.w - 6 * lStep) * 0.42;

        var rStep = 26;
        var rBodyW = 19;
        var rClusterX0 = R.x + (R.w - 6 * rStep) * 0.50;

        function linY(val) {
          return L.y + L.h - ((val - minP) / (maxP - minP)) * L.h;
        }
        function logY(val) {
          return R.y + R.h - ((Math.log(val) - lnMin) / (lnMax - lnMin)) * R.h;
        }

        var linAlpha = p < 0.34 ? 1.0 : lerp(1.0, 0.16, easeInOutCubic(seg(p, 0.34, 0.42)));
        var logAlpha = lerp(0.16, 1.0, easeInOutCubic(seg(p, 0.32, 0.40)));
        var c6DimInBeat3 = lerp(1.0, 0.16, easeInOutCubic(seg(p, 0.68, 0.74)));

        // Vertical divider
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(368, 24);
        ctx.lineTo(368, 404);
        ctx.stroke();
        ctx.restore();

        // ---------------------------------------------------------------------
        // Chart Header Pills (inside safe zone, no top title bar)
        // ---------------------------------------------------------------------
        drawPill(ctx, L.x + L.w * 0.5 - 64, 24, 128, 24, 'rgba(56,189,248,0.50)', linAlpha);
        ctx.save();
        ctx.globalAlpha = linAlpha;
        drawTag(ctx, '线性坐标', L.x + L.w * 0.5 - 10, 36, { size: 12, color: C.text, align: 'right' });
        drawMathSafe(ctx, 'P', L.x + L.w * 0.5 - 2, 36, { size: 12, color: C.fut, align: 'left' });
        ctx.restore();

        drawPill(ctx, R.x + R.w * 0.5 - 68, 24, 136, 24, 'rgba(247,183,49,0.55)', logAlpha);
        ctx.save();
        ctx.globalAlpha = logAlpha;
        drawTag(ctx, '对数坐标', R.x + R.w * 0.5 - 14, 36, { size: 12, color: C.text, align: 'right' });
        drawMathSafe(ctx, '\\ln P', R.x + R.w * 0.5 - 6, 36, { size: 12, color: C.spot, align: 'left' });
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
            safeFillRect(ctx, cx - bodyW * 0.5, bTop, bodyW, bH);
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
        // BEAT 2 (0.34..0.68): Log Y Equal Proportional Heights + Calipers
        // ---------------------------------------------------------------------
        var pB2In = easeOutCubic(seg(p, 0.34, 0.45));
        var pB2Green = easeOutCubic(seg(p, 0.47, 0.58));
        var pB2FadeOut = 1 - easeInOutCubic(seg(p, 0.66, 0.72));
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
        // BEAT 3 (0.68..1.01): Stack r_1..r_5 head-to-tail along right margin
        // ---------------------------------------------------------------------
        var pB3 = seg(p, 0.68, 1.00);
        if (pB3 > 0.005) {
          var yC0 = logY(RAW_PRICES[0]); // 100
          var yC5 = logY(RAW_PRICES[5]); // 110.592

          // Baseline C_0 = 100 guide to right margin
          var pBaseGuide = easeOutCubic(seg(p, 0.68, 0.74));
          ctx.save();
          ctx.globalAlpha *= pBaseGuide;
          ctx.strokeStyle = 'rgba(247,183,49,0.45)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(R.x, yC0);
          ctx.lineTo(724, yC0);
          ctx.stroke();
          ctx.setLineDash([]);
          drawMathSafe(ctx, 'C_0', 658, yC0 + 11, { size: 10, color: C.spot, align: 'left' });
          ctx.restore();

          // Physically translate r_1 .. r_5 head-to-tail onto right margin cascade
          var stackBaseX = 666;
          var stackStepX = 9.5;
          var curStackY = yC0;

          for (var ks = 0; ks < 5; ks++) {
            var cs = CANDLES[ks];
            var yOp = logY(cs.o);
            var yCl = logY(cs.c);
            var dy = yCl - yOp; // signed pixel displacement!

            var targetYStart = curStackY;
            var targetYEnd = curStackY + dy;
            curStackY = targetYEnd;

            var tStart = 0.70 + ks * 0.036;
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
            ctx.fillStyle = colS;
            safeFillRect(ctx, curX - 3.5, Math.min(curY1, curY2), 7, Math.max(2, Math.abs(curY2 - curY1)));

            if (tp > 0.85) {
              ctx.globalAlpha = (tp - 0.85) / 0.15;
              ctx.fillStyle = C.ivory;
              ctx.beginPath();
              ctx.arc(dstX, targetYEnd, 2.2, 0, Math.PI * 2);
              ctx.fill();

              drawMathSafe(ctx, 'r_' + (ks + 1), dstX, cs.isUp ? Math.min(targetYStart, targetYEnd) - 10 : Math.max(targetYStart, targetYEnd) + 10, {
                size: 9.5, color: colS, align: 'center'
              });
            }
            ctx.restore();
          }

          // Final alignment: C_5 -> landed tip yC5 + net bracket + opaque formula pill
          var pLand = easeOutCubic(seg(p, 0.88, 0.96));
          if (pLand > 0.01) {
            ctx.save();
            ctx.globalAlpha *= pLand;

            var cx5 = rClusterX0 + 4.5 * rStep;
            ctx.strokeStyle = C.ivory;
            ctx.lineWidth = 1.3;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(cx5, yC5);
            ctx.lineTo(724, yC5);
            ctx.stroke();
            ctx.setLineDash([]);

            drawCaliper(ctx, 720, yC5, yC0, 'left', C.spot, 1.0, 6);
            drawMathSafe(ctx, 'C_5', 727, yC5, { size: 10.5, color: C.ivory, align: 'left' });

            drawPill(ctx, 646, R.y + 4, 96, 22, 'rgba(247,183,49,0.65)', 1);
            drawTag(ctx, '首尾相接', 694, R.y + 15, { size: 11, color: C.spot, align: 'center' });

            drawPill(ctx, 486, R.y + 32, 174, 26, 'rgba(248,250,252,0.45)', 1);
            drawMathSafe(ctx, '\\ln(N_t / N_{t-5}) = \\sum r_k', 573, R.y + 45, {
              size: 11, color: C.ivory, align: 'center'
            });
            ctx.restore();
          }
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
