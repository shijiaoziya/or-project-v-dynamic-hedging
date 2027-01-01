/**
 * Scene 05 Studio (#w-short-basis-drift) — 做空与基差漂移
 * Unified 2-Zone Connected Stage (zoom = 1.0, NO boxed sub-cards, full axes from t=0):
 *   - Beat 1 (0.00..0.34): Futures short TV K-line (510050 short hedge vs 510880 spot)
 *                          + 12% Margin Tank (1,200万 -> 1.00亿, 8.3×) prominently introduced.
 *   - Beat 2 (0.34..0.68): window.tweenTransform docks Margin Tank to left while diverging
 *                          510050 (+10%) & 510880 (-8%) TV K-lines expand on right; physical
 *                          drain pipe connects 18% divergence gap into Tank -> drains past 追保红线.
 *   - Beat 3 (0.68..1.00): Margin breach flash + forced liquidation arrow (强平) vs 虚值认沽 (限损底线).
 *
 * Registers: window.SCENE_STUDIO['w-short-basis-drift']
 */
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
    fut: '#38bdf8',
    put: '#a78bfa',
    up: '#ef5350',
    down: '#26a69a',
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
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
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

  function drawPill(ctx, x, y, w, h, fill, stroke, radius) {
    var r = radius || 4;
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
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Deterministic 28-candle GBM series (uses window.genBrownianCandles when available)
  function buildGbmReturnCandles(n, startRet, endRet, vol, seed) {
    var raw = null;
    if (typeof root.genBrownianCandles === 'function') {
      raw = root.genBrownianCandles(n, {
        start: 1.0 + startRet,
        end: 1.0 + endRet,
        vol: vol,
        seed: seed
      });
    } else {
      var s = seed >>> 0;
      function rnd() {
        s = (s + 0x6D2B79F5) >>> 0;
        var t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      function randn() {
        var u1 = Math.max(1e-7, rnd());
        var u2 = rnd();
        return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      }
      var logTarget = Math.log((1.0 + endRet) / (1.0 + startRet));
      var noise = [0];
      for (var i = 1; i <= n; i++) noise.push(noise[i - 1] + randn() * vol);
      raw = [];
      var prevC = 1.0 + startRet;
      for (var k = 0; k < n; k++) {
        var frac1 = (k + 1) / n;
        var bridge = noise[k + 1] - frac1 * noise[n];
        var c = (1.0 + startRet) * Math.exp(logTarget * frac1 + bridge);
        var o = k === 0 ? (1.0 + startRet) : prevC * Math.exp(randn() * vol * 0.12);
        var wick = Math.abs(randn()) * vol * 0.55 + Math.abs(c - o) * 0.25;
        raw.push({ o: o, h: Math.max(o, c) + wick, l: Math.min(o, c) - wick, c: c });
        prevC = c;
      }
    }
    var out = [];
    for (var j = 0; j < raw.length; j++) {
      var r = raw[j];
      out.push({ o: r.o - 1, h: r.h - 1, l: r.l - 1, c: r.c - 1 });
    }
    return out;
  }

  var C50_SERIES = buildGbmReturnCandles(9, 0.0, -0.004, 0.0055, 5011).concat(
    buildGbmReturnCandles(19, -0.004, 0.100, 0.0115, 5029)
  );
  var C880_SERIES = buildGbmReturnCandles(9, 0.0, -0.008, 0.0055, 8813).concat(
    buildGbmReturnCandles(19, -0.008, -0.080, 0.0105, 8837)
  );

  function drawMarginTank(ctx, rect, levelRatio, pIntro, breachPulse, dockP) {
    var tx = rect.x;
    var ty = rect.y;
    var tw = rect.w;
    var th = rect.h;

    // Physical tank scale: full height = 16% margin capacity so 12% sits clearly at 75% height,
    // and 4% 追保红线 sits cleanly at 25% height.
    var maxCap = 0.16;
    var fillRatio = clamp01(levelRatio / maxCap);
    var redlineRatio = 0.04 / maxCap; // 25% from bottom
    var yRedline = ty + th * (1 - redlineRatio);

    ctx.save();

    // Breach flash backdrop in Beat 3
    if (breachPulse > 0.01 && tw + 12 > 0.5 && th + 12 > 0.5) {
      ctx.fillStyle = 'rgba(239,83,80,' + (0.16 * breachPulse).toFixed(3) + ')';
      ctx.fillRect(tx - 6, ty - 6, tw + 12, th + 12);
    }

    // Tank outer glass wall
    if (tw > 0.5 && th > 0.5) {
      ctx.strokeStyle = breachPulse > 0.1 ? 'rgba(239,83,80,0.85)' : 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(tx, ty, tw, th);
    }

    // Liquid inside tank
    var curH = th * fillRatio * Math.max(0.15, pIntro);
    var curY = ty + th - curH;
    var isDanger = levelRatio <= 0.045;
    var grad = ctx.createLinearGradient(0, curY, 0, ty + th);
    grad.addColorStop(0, isDanger ? 'rgba(239,83,80,0.88)' : 'rgba(56,189,248,0.88)');
    grad.addColorStop(1, isDanger ? 'rgba(239,83,80,0.35)' : 'rgba(56,189,248,0.30)');
    var liqW = tw - 3;
    var liqH = Math.max(0, curH - 1.5);
    if (liqW > 0.5 && liqH > 0.5) {
      ctx.fillStyle = grad;
      ctx.fillRect(tx + 1.5, curY, liqW, liqH);
    }

    // Surface meniscus highlight
    if (curH > 3) {
      ctx.strokeStyle = isDanger ? '#fca5a5' : '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx + 2, curY);
      ctx.lineTo(tx + tw - 2, curY);
      ctx.stroke();
    }

    // 追保红线 (4% margin call line)
    ctx.strokeStyle = C.up;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(tx - 4, yRedline);
    ctx.lineTo(tx + tw + 6, yRedline);
    ctx.stroke();
    ctx.setLineDash([]);

    // Top label: 保证金池 + 8.3×
    drawTag(ctx, '保证金池', tx + tw * 0.5, ty - 26, { size: 11, color: C.fut });
    drawMathSafe(ctx, '8.3\\times', tx + tw * 0.5, ty - 11, { size: 11, color: C.spot });

    // Current % readout: keep strictly clear above 追保红线 when >4%, or at tank floor when <=4%
    var pctText = Math.max(0, Math.round(levelRatio * 100)) + '\\%';
    var pctY = levelRatio > 0.04
      ? Math.min(yRedline - 14, Math.max(ty + 14, curY + 14))
      : (ty + th - 14);
    drawMathSafe(ctx, pctText, tx + tw * 0.5, pctY, {
      size: 12,
      color: C.ivory,
      align: 'center',
      baseline: 'middle'
    });

    // Redline micro-tag cleanly below the 4% dashed line inside tank
    drawTag(ctx, '追保红线', tx + tw * 0.5, yRedline + 10, {
      size: 9.5,
      color: C.up
    });

    // Beat 1 prominent notional & margin callouts (fade cleanly as tank docks)
    if (dockP < 0.85) {
      var aFull = 1 - dockP / 0.85;
      ctx.save();
      ctx.globalAlpha *= aFull;
      drawTag(ctx, '名义空头', tx + tw + 12, ty + 20, { size: 10, color: C.muted, align: 'left' });
      drawMathSafe(ctx, '1.00\\text{ 亿}', tx + tw + 12, ty + 38, { size: 13, color: C.spot, align: 'left' });
      drawTag(ctx, '保证金', tx + tw + 12, ty + th - 36, { size: 10, color: C.muted, align: 'left' });
      drawMathSafe(ctx, '1,200\\text{ 万}', tx + tw + 12, ty + th - 18, { size: 12, color: C.fut, align: 'left' });
      ctx.restore();
    }

    ctx.restore();
  }

  function drawDrainPipe(ctx, xStart, yStart, xEnd, yEnd, flowProgress, timeSec) {
    if (flowProgress <= 0.02) return;
    ctx.save();

    var midX = lerp(xStart, xEnd, 0.45);

    // Pipe casing
    ctx.strokeStyle = 'rgba(239,83,80,0.28)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(xStart, yStart);
    ctx.lineTo(midX, yStart);
    ctx.lineTo(midX, yEnd);
    ctx.lineTo(xEnd, yEnd);
    ctx.stroke();

    // Animated inner drain stream
    var dashOffset = -(timeSec * 42) % 16;
    ctx.strokeStyle = C.up;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = dashOffset;
    ctx.globalAlpha *= flowProgress;
    ctx.beginPath();
    ctx.moveTo(xStart, yStart);
    ctx.lineTo(midX, yStart);
    ctx.lineTo(midX, yEnd);
    ctx.lineTo(xEnd, yEnd);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead entering Tank
    ctx.fillStyle = C.up;
    ctx.beginPath();
    ctx.moveTo(xEnd - 2, yEnd);
    ctx.lineTo(xEnd + 7, yEnd - 4.5);
    ctx.lineTo(xEnd + 7, yEnd + 4.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  root.SCENE_STUDIO['w-short-basis-drift'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var keyframes = [
      { p: 0.00, cx: 360, cy: 210, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 210, zoom: 1.0 }
    ];

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.340,
        text: '股指期货实行保证金杠杆制度，做空 $1$ 亿元名义价值的 $\\mathrm{IH}$ 期货只需占用 $12\\%$（即 $1{,}200$ 万元）保证金，对应约 $8.3\\times$ 杠杆；期初 $510050$ 期货与 $510880$ 现货走势基本同步。'
      },
      {
        p0: 0.340, p1: 0.680,
        text: '当市场风格突然反转时，$510050$ 上涨 $+10\\%$ 而 $510880$ 下跌 $-8\\%$，高达 $-18\\%$ 的跨品种双边亏损会迅速抽干保证金池，使剩余水位跌破 $4\\%$ 追保红线。'
      },
      {
        p0: 0.680, p1: 1.010,
        text: '一旦跌破追保红线便会触发强行平仓风险；此时必须搭配买入平值看跌期权设置限损底线，为极端逆向行情提供明确的下行缓冲。'
      }
    ];

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          var subText = SUBTITLES[SUBTITLES.length - 1].text;
          for (var sIdx = 0; sIdx < SUBTITLES.length; sIdx++) {
            if (p >= SUBTITLES[sIdx].p0 && p < SUBTITLES[sIdx].p1) {
              subText = SUBTITLES[sIdx].text;
              break;
            }
          }
          st.setSubtitle(subText);
        }

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Beat timing
        var pIntro = easeOutCubic(seg(p, 0.02, 0.28));
        var pDock = seg(p, 0.34, 0.46);
        var pDiv = easeOutCubic(seg(p, 0.38, 0.66));
        var pDrain = easeInOutCubic(seg(p, 0.42, 0.68));
        var pBeat3 = easeOutCubic(seg(p, 0.68, 0.88));

        // Impact FX timing: Margin breach at 追保红线 (0.66..0.84)
        var breachFlashP = seg(p, 0.66, 0.84);
        var breachShakeP = seg(p, 0.66, 0.76);
        var breachImpulse = (breachShakeP > 0 && breachShakeP < 1) ? Math.sin(breachShakeP * Math.PI) : 0;
        var shake = (typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, breachImpulse, t, { maxAmp: 4.0 })
          : null;

        // Tank level: 12% in Beat 1 -> drains -10% (futures loss) to 2% in Beat 2/3 (below 4% 追保红线)
        var tankLevel = lerp(0.12, 0.02, pDrain);
        var breachPulse = p >= 0.66 ? 0.55 + 0.45 * Math.sin(t * 7.0) : 0;

        // Dock Margin Tank via window.tweenTransform (leaves open gap clear of K-lines)
        var tankFrom = { x: 46, y: 74, w: 96, h: 280 };
        var tankTo = { x: 30, y: 90, w: 60, h: 236 };
        var curTankRect = root.tweenTransform(ctx, pDock, tankFrom, tankTo, function (c, rect, dp) {
          drawMarginTank(c, rect, tankLevel, pIntro, breachPulse, dp);
        });

        // Right Zone: Unified TV K-Line Pane + Aligned Sub-Pane (expands smoothly as tank docks)
        var chartX = lerp(258, 208, easeInOutCubic(pDock));
        var chartW = 742 - chartX;
        var paneY = 40;
        var paneH = 228;
        var subY = 286;
        var subH = 112;

        // Always-visible axes & gridlines from t = 0
        var minRet = -0.105;
        var maxRet = 0.125;
        function retToY(r) {
          return paneY + paneH - ((r - minRet) / (maxRet - minRet)) * paneH;
        }
        var yZero = retToY(0.0);

        // Y-axis ticks (+10%, 0%, -8%)
        drawMathSafe(ctx, '+10\\%', chartX - 6, retToY(0.10), { size: 9.5, color: C.up, align: 'right' });
        drawMathSafe(ctx, '0\\%', chartX - 6, yZero, { size: 9.5, color: C.title, align: 'right' });
        drawMathSafe(ctx, '-8\\%', chartX - 6, retToY(-0.08), { size: 9.5, color: C.down, align: 'right' });

        // X-axis ticks (T0..T27) always visible
        var nTotal = C50_SERIES.length;
        var stepX = chartW / nTotal;
        for (var xi = 0; xi < nTotal; xi += 6) {
          var txTick = chartX + (xi + 0.5) * stepX;
          drawTag(ctx, 'T' + xi, txTick, subY + subH + 12, { size: 9.5, color: C.muted, mono: true });
        }

        // 0% dashed baseline
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(chartX, yZero);
        ctx.lineTo(chartX + chartW, yZero);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Determine visible candles: Beat 1 shows T0..T8 (9 candles), Beat 2 expands T0..T27 (28 candles)
        var nVis = p < 0.34
          ? Math.max(2, Math.min(9, Math.ceil(Math.max(0.25, pIntro) * 9)))
          : Math.max(9, Math.min(nTotal, 9 + Math.ceil(pDiv * (nTotal - 9))));

        // Divergence gap fill between 510050 and 510880 in Beat 2+
        if (nVis > 9 && pDiv > 0.05) {
          ctx.save();
          ctx.fillStyle = 'rgba(239,83,80,0.12)';
          ctx.beginPath();
          ctx.moveTo(chartX + 8.5 * stepX, retToY(C50_SERIES[8].c));
          for (var g1 = 9; g1 < nVis; g1++) {
            ctx.lineTo(chartX + (g1 + 0.5) * stepX, retToY(C50_SERIES[g1].c));
          }
          for (var g2 = nVis - 1; g2 >= 9; g2--) {
            ctx.lineTo(chartX + (g2 + 0.5) * stepX, retToY(C880_SERIES[g2].c));
          }
          ctx.lineTo(chartX + 8.5 * stepX, retToY(C880_SERIES[8].c));
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Subtle full-width horizontal gridlines (always spanning full T0..T27 chartW)
        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var gi = 0; gi <= 3; gi++) {
          var gy = paneY + (paneH * gi) / 3;
          ctx.beginPath();
          ctx.moveTo(chartX, gy);
          ctx.lineTo(chartX + chartW, gy);
          ctx.stroke();
        }
        ctx.restore();

        // Draw authentic TV K-lines via window.drawTVCandles aligned 1:1 with T0..T27 X-axis
        var visChartW = (nVis / nTotal) * chartW;
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, C50_SERIES.slice(0, nVis), chartX, paneY, visChartW, paneH, {
            minPrice: minRet,
            maxPrice: maxRet,
            gridLines: 0,
            compactWhenSparse: false,
            upColor: C.up,
            downColor: C.down
          });
          root.drawTVCandles(ctx, C880_SERIES.slice(0, nVis), chartX, paneY, visChartW, paneH, {
            minPrice: minRet,
            maxPrice: maxRet,
            gridLines: 0,
            compactWhenSparse: false,
            upColor: C.up,
            downColor: C.down
          });
        }

        // Beat 1 micro-tag: 510880 ⇄ 510050 (fades completely before Beat 2 labels appear — zero collision)
        if (p < 0.34) {
          var aCross = p < 0.29 ? 1 : 1 - seg(p, 0.29, 0.34);
          ctx.save();
          ctx.globalAlpha *= aCross;
          drawPill(ctx, chartX + 8, paneY + 10, 128, 22, C.pillBg, 'rgba(247,183,49,0.45)', 4);
          drawMathSafe(ctx, '510880', chartX + 16, paneY + 21, { size: 10.5, color: C.spot, align: 'left' });
          drawTag(ctx, '⇄', chartX + 64, paneY + 21, { size: 11, color: C.up, align: 'left' });
          drawMathSafe(ctx, '510050', chartX + 78, paneY + 21, { size: 10.5, color: C.fut, align: 'left' });
          ctx.restore();
        }

        // Diverging asset labels (Beat 2+, fades in strictly after Beat 1 pill clears)
        if (p >= 0.35) {
          var aLbl = easeOutCubic(seg(p, 0.35, 0.43));
          ctx.save();
          ctx.globalAlpha *= aLbl;
          drawMathSafe(ctx, '510050\\;+10\\%', chartX + 10, paneY + 14, { size: 11.5, color: C.up, align: 'left' });
          drawTag(ctx, '空头亏', chartX + 104, paneY + 14, { size: 10.5, color: C.up, align: 'left' });

          drawMathSafe(ctx, '510880\\;-8\\%', chartX + 10, paneY + paneH - 14, { size: 11.5, color: C.down, align: 'left' });
          drawTag(ctx, '现货亏', chartX + 100, paneY + paneH - 14, { size: 10.5, color: C.down, align: 'left' });
          ctx.restore();
        }

        // Physical drain pipe strictly BELOW the K-line pane (along y = 268 gutter between K-lines and sub-pane)
        var gutterY = paneY + paneH + 7; // 269, strictly below K-lines (262) and above sub-pane (278)
        var pipeStartX = chartX + 13.5 * stepX;
        var pipeStartY = gutterY;
        var pipeEndX = curTankRect.x + curTankRect.w + 4;
        var pipeEndY = gutterY;
        drawDrainPipe(ctx, pipeStartX, pipeStartY, pipeEndX, pipeEndY, pDrain, t);

        // Aligned Sub-Pane: Basis-Drift Double-Loss Bars (-18%) & Beat 3 Put Floor
        var subZeroY = subY + 12;
        var subBarMaxH = subH - 22;

        drawTag(ctx, '基差双亏', chartX, subY + 2, { size: 10, color: C.title, align: 'left' });
        drawMathSafe(ctx, '0\\%', chartX - 6, subZeroY, { size: 9, color: C.muted, align: 'right' });
        drawMathSafe(ctx, '-18\\%', chartX - 6, subZeroY + subBarMaxH, { size: 9, color: C.up, align: 'right' });

        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(chartX, subZeroY);
        ctx.lineTo(chartX + chartW, subZeroY);
        ctx.stroke();

        var bw = Math.max(4, stepX * 0.68);
        for (var k = 0; k < nVis; k++) {
          var diff = Math.max(0.002, C50_SERIES[k].c - C880_SERIES[k].c);
          var bh = (diff / 0.18) * subBarMaxH;
          var bx = chartX + (k + 0.5) * stepX - bw * 0.5;
          if (bw > 0.5 && bh > 0.5) {
            ctx.fillStyle = k >= 9 ? 'rgba(239,83,80,0.78)' : 'rgba(148,163,184,0.35)';
            ctx.fillRect(bx, subZeroY, bw, bh);
          }
        }
        ctx.restore();

        if (pDrain > 0.15) {
          var drainExpr = '\\text{空头亏 }-10\\%\\text{ 抽干}';
          var measuredW = 92;
          if (typeof root.measureMath === 'function') {
            var m = root.measureMath(ctx, drainExpr, { size: 9.5 });
            if (m && typeof m.width === 'number' && isFinite(m.width)) measuredW = m.width;
          } else {
            ctx.save();
            ctx.font = '600 9.5px ' + SANS;
            measuredW = Math.max(measuredW, ctx.measureText('空头亏 -10% 抽干').width);
            ctx.restore();
          }
          var pillW = Math.max(106, Math.ceil(measuredW) + 18);
          var pillH = 20;
          var pillX = curTankRect.x + curTankRect.w + 4;
          var pillY = gutterY + 34;
          ctx.save();
          ctx.globalAlpha *= clamp01((pDrain - 0.15) / 0.3);
          drawPill(ctx, pillX, pillY, pillW, pillH, C.pillBg, 'rgba(239,83,80,0.65)', 4);
          drawMathSafe(ctx, drainExpr, pillX + pillW * 0.5, pillY + pillH * 0.5, {
            size: 9.5,
            color: C.up,
            align: 'center',
            baseline: 'middle'
          });
          ctx.restore();
        }

        // Beat 3: Margin Breach Forced Liquidation (强平) vs 平值认沽 Shield tethered to Margin Tank
        if (pBeat3 > 0.02) {
          ctx.save();
          ctx.globalAlpha *= pBeat3;

          // Forced liquidation arrow shooting down from breached tank
          var lx = curTankRect.x + curTankRect.w * 0.5;
          var ly1 = curTankRect.y + curTankRect.h + 4;
          var ly2 = ly1 + 36 * pBeat3;
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(lx, ly1);
          ctx.lineTo(lx, ly2);
          ctx.stroke();
          ctx.fillStyle = C.up;
          ctx.beginPath();
          ctx.moveTo(lx, ly2 + 6);
          ctx.lineTo(lx - 5, ly2 - 2);
          ctx.lineTo(lx + 5, ly2 - 2);
          ctx.closePath();
          ctx.fill();
          drawPill(ctx, lx - 22, ly2 + 10, 44, 18, C.pillBg, 'rgba(239,83,80,0.75)', 4);
          drawTag(ctx, '强平', lx, ly2 + 19, { size: 10.5, color: C.up });

          // Purple 平值认沽 限损底线 physically tethered to the Margin Tank 28px above 追保红线
          var yTankRed = curTankRect.y + curTankRect.h * 0.75;
          var yTankShield = yTankRed - 28; // 28px clear above 追保红线
          var pBounce = seg(p, 0.70, 0.94);
          var bounceOff = pBounce < 0.45
            ? 0
            : Math.abs(Math.exp(-5.0 * (pBounce - 0.45)) * Math.cos(14.0 * (pBounce - 0.45))) * 10;

          // Purple protected fluid cushion held above 限损底线 inside Tank
          var shieldTop = yTankShield - 16 - bounceOff;
          var shW = curTankRect.w - 4;
          var shH = yTankShield - shieldTop;
          if (shW > 0.5 && shH > 0.5) {
            ctx.fillStyle = 'rgba(167,139,250,0.38)';
            ctx.fillRect(curTankRect.x + 2, shieldTop, shW, shH);
          }

          // Glowing purple 限损底线 shield bar across the Tank
          ctx.strokeStyle = C.put;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(curTankRect.x - 4, yTankShield);
          ctx.lineTo(curTankRect.x + curTankRect.w + 4, yTankShield);
          ctx.stroke();

          // Upward rebound arrow inside Tank well above 追保红线
          if (pBounce > 0.35) {
            var rbx = curTankRect.x + curTankRect.w * 0.5;
            ctx.strokeStyle = '#c4b5fd';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(rbx, yTankShield - 4);
            ctx.lineTo(rbx, yTankShield - 20);
            ctx.stroke();
            ctx.fillStyle = '#c4b5fd';
            ctx.beginPath();
            ctx.moveTo(rbx, yTankShield - 24);
            ctx.lineTo(rbx - 4, yTankShield - 17);
            ctx.lineTo(rbx + 4, yTankShield - 17);
            ctx.closePath();
            ctx.fill();
          }

          // Tether line from shield to compact 平值认沽 pill strictly inside left margin [94..158], clear of K-lines & Y-ticks
          var shPillX = curTankRect.x + curTankRect.w + 10;
          var shPillY = yTankShield - 64;
          ctx.strokeStyle = 'rgba(167,139,250,0.75)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([3, 2]);
          ctx.beginPath();
          ctx.moveTo(curTankRect.x + curTankRect.w + 4, yTankShield);
          ctx.lineTo(shPillX + 16, shPillY + 34);
          ctx.stroke();
          ctx.setLineDash([]);

          drawPill(ctx, shPillX, shPillY, 64, 34, C.pillBg, 'rgba(167,139,250,0.75)', 4);
          drawTag(ctx, '看跌期权', shPillX + 32, shPillY + 10, { size: 10, color: C.put });
          drawTag(ctx, '限损底线', shPillX + 32, shPillY + 24, { size: 9.5, color: '#c4b5fd' });

          // Purple shield ripple flash when 平值认沽 catches the tank fluid
          var shieldFlashP = seg(p, 0.74, 0.86);
          if (typeof root.drawImpactFlash === 'function' && shieldFlashP > 0 && shieldFlashP < 1) {
            root.drawImpactFlash(ctx, curTankRect.x + curTankRect.w * 0.5, yTankShield, 34, shieldFlashP, {
              color: '#a78bfa',
              sparks: 6
            });
          }

          ctx.restore();
        }

        // Crimson radial impact flash + crisp concentric shockwave rings on 追保红线 breach
        if (p >= 0.66) {
          var breachCx = curTankRect.x + curTankRect.w * 0.5;
          var breachCy = curTankRect.y + curTankRect.h * 0.75;
          var breachAppear = easeOutCubic(seg(p, 0.66, 0.72));

          ctx.save();
          // Radial crimson bloom centered on redline break
          var bloomGrad = ctx.createRadialGradient(breachCx, breachCy, 2, breachCx, breachCy, 34);
          bloomGrad.addColorStop(0, 'rgba(252,165,165,' + (0.34 * breachAppear).toFixed(3) + ')');
          bloomGrad.addColorStop(0.45, 'rgba(239,83,80,' + (0.18 * breachAppear).toFixed(3) + ')');
          bloomGrad.addColorStop(1, 'rgba(239,83,80,0)');
          ctx.fillStyle = bloomGrad;
          ctx.beginPath();
          ctx.arc(breachCx, breachCy, 34, 0, Math.PI * 2);
          ctx.fill();

          // Crisp inner & outer concentric shockwave rings (always sharp throughout breach state)
          var ringBreath = 0.5 + 0.5 * Math.sin((p - 0.66) * Math.PI * 10);
          var rInner = 15 + 3.5 * ringBreath;
          var rOuter = 26 + 6.5 * (1 - ringBreath);
          ctx.strokeStyle = 'rgba(252,165,165,' + (0.85 * breachAppear).toFixed(3) + ')';
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.arc(breachCx, breachCy, rInner, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(239,83,80,' + (0.62 * breachAppear).toFixed(3) + ')';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(breachCx, breachCy, rOuter, 0, Math.PI * 2);
          ctx.stroke();

          // 8 crisp radial impact ticks bursting outward from the redline break
          ctx.strokeStyle = 'rgba(252,165,165,' + (0.78 * breachAppear).toFixed(3) + ')';
          ctx.lineWidth = 1.5;
          ctx.lineCap = 'round';
          for (var si = 0; si < 8; si++) {
            var sang = (si / 8) * Math.PI * 2 + 0.22;
            var sr0 = rInner + 3;
            var sr1 = sr0 + 7.5;
            ctx.beginPath();
            ctx.moveTo(breachCx + Math.cos(sang) * sr0, breachCy + Math.sin(sang) * sr0);
            ctx.lineTo(breachCx + Math.cos(sang) * sr1, breachCy + Math.sin(sang) * sr1);
            ctx.stroke();
          }
          ctx.restore();

          if (typeof root.drawImpactFlash === 'function' && breachFlashP > 0 && breachFlashP < 1) {
            root.drawImpactFlash(ctx, breachCx, breachCy, 46, breachFlashP, {
              color: '#ef5350',
              sparks: 10
            });
          }
        }

        if (shake) shake.restore(ctx);
        ctx.restore();

        if (typeof root.drawVignettePulse === 'function' && breachImpulse > 0.01) {
          root.drawVignettePulse(ctx, w, h, breachImpulse * 0.85, '#ef5350');
        }
      }
    });
  };
})(window);
