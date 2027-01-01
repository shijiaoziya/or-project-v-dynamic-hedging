/**
 * Scene 14 (#w-vol-cluster-causal): 波动率聚集性与严格因果信息墙 F_t
 * Section 2.0 — 3-Act, 24.0s Textbook-Grade Animation
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): 85-day 510880 K-line + signed daily log returns r_t.
 * Act 2 (p = 0.340..0.680): Fold negative bars upward into |r_t|, revealing calm vs turbulent clusters.
 * Act 3 (p = 0.680..1.010): Causal wall F_t at 2020-02-03 (-8.97%), masking future data and lifting
 *   conditional forecast \hat{\sigma}_{t+5|t} from 2.5% to 5.5%.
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
    gold: '#f7b731',
    goldBright: '#fde68a',
    up: '#ef5350',
    down: '#26a69a',
    cyan: '#38bdf8',
    ivory: '#f8fafc',
    muted: '#64748b',
    slate: '#94a3b8',
    text: '#e2e8f0',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.42)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '单看每日涨跌幅 $r_t$，红绿柱围绕零轴上下随机跳动，很难直观看出风险何时聚集；先把 $510880$ 最近 $85$ 个交易日的 K 线与日收益率摆在同一条时间轴上。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '把负收益柱向上翻折成绝对波动 $|r_t|$ 后，平静期与剧烈震荡期立刻成群显现；尤其是 $2020\\text{-}02\\text{-}03$ 的 $-8.97\\%$ 急跌之后，连续数日余震不断。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '在今日收盘时刻立起因果信息墙 $\\mathcal{F}_t$ 并严格屏蔽未来数据，仅凭墙内历史波动聚集信号，条件预期 $\\hat{\\sigma}_{t+5\\mid t}$ 便从常态均值 $2.5\\%$ 及时上调至 $5.5\\%$。'
    }
  ];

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

  function fillRectSafe(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.fillRect(x, y, w, h);
    }
  }

  function strokeRectSafe(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.strokeRect(x, y, w, h);
    }
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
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
      return root.drawMath(ctx, expr, x, y, opts);
    }
    var o = opts || {};
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    return { width: 60, height: 14 };
  }

  function drawPillBox(ctx, x, y, w, h, borderCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01 || w <= 0.5 || h <= 0.5) return;
    var r = Math.min(7, w * 0.5, h * 0.5);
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
    ctx.strokeStyle = borderCol || 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function resolveEwmaData(data) {
    var src = null;
    if (data && Array.isArray(data.dates) && Array.isArray(data.ret_1d_pct)) {
      src = data;
    } else if (data && data.ewma_real && Array.isArray(data.ewma_real.dates)) {
      src = data.ewma_real;
    } else if (root.ATLAS_DATA && root.ATLAS_DATA.ewma_real) {
      src = root.ATLAS_DATA.ewma_real;
    }

    if (!src) {
      var fbDates = [];
      var fbRets = [];
      for (var k = 0; k < 85; k++) {
        fbDates.push('D' + (k + 1));
        fbRets.push(k === 59 ? -8.9735 : (k >= 57 && k <= 64 ? (k % 2 === 0 ? 2.1 : -2.9) : Math.sin(k * 1.7) * 0.85));
      }
      src = { ticker: '510880', crash_date: '2020-02-03', crash_idx: 59, dates: fbDates, ret_1d_pct: fbRets };
    }

    var dates = src.dates;
    var rets = src.ret_1d_pct;
    var crashIdx = typeof src.crash_idx === 'number' ? src.crash_idx : 59;
    var crashDate = src.crash_date || (dates[crashIdx] || '2020-02-03');

    var candles = [];
    var price = 100.0;
    var minP = price;
    var maxP = price;
    for (var i = 0; i < rets.length; i++) {
      var r = rets[i];
      var op = price;
      var cl = op * (1 + r / 100);
      var body = Math.abs(cl - op);
      var wick = Math.max(0.18, body * 0.28);
      var hi = Math.max(op, cl) + wick * (0.45 + 0.25 * Math.abs(Math.sin(i * 1.3)));
      var lo = Math.min(op, cl) - wick * (0.45 + 0.25 * Math.abs(Math.cos(i * 1.7)));
      candles.push({ o: op, h: hi, l: lo, c: cl, r: r, date: dates[i] });
      if (hi > maxP) maxP = hi;
      if (lo < minP) minP = lo;
      price = cl;
    }
    var padP = (maxP - minP) * 0.08 || 1.0;

    return {
      ticker: src.ticker || '510880',
      dates: dates,
      rets: rets,
      candles: candles,
      crashIdx: crashIdx,
      crashDate: crashDate,
      minPrice: minP - padP,
      maxPrice: maxP + padP
    };
  }

  root.SCENE_STUDIO['w-vol-cluster-causal'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var ewma = resolveEwmaData(data);
    var nDays = ewma.rets.length;
    var crashIdx = ewma.crashIdx;

    var dateTicks = [
      { idx: 0, label: '19-11' },
      { idx: 21, label: '19-12' },
      { idx: 43, label: '20-01' },
      { idx: crashIdx, label: '20-02-03' },
      { idx: Math.min(nDays - 1, 79), label: '20-03' }
    ];

    var state = root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        fillRectSafe(ctx, 0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          var subText = SUBTITLES[SUBTITLES.length - 1].text;
          for (var si = 0; si < SUBTITLES.length; si++) {
            if (p >= SUBTITLES[si].p0 && p < SUBTITLES[si].p1) {
              subText = SUBTITLES[si].text;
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

        // Phase timelines across 3 acts
        var pReveal = easeOutCubic(seg(p, 0.02, 0.26));
        var pFold = easeInOutCubic(seg(p, 0.36, 0.54));
        var pCluster = easeOutCubic(seg(p, 0.45, 0.54));
        var pWall = easeOutCubic(seg(p, 0.68, 0.78));
        var pMask = easeInOutCubic(seg(p, 0.74, 0.84));
        var pBeam = easeOutCubic(seg(p, 0.80, 0.94));

        // Safe zone geometry: x in [24, 756], y in [22, 418]
        var chartX = 68;
        var chartW = 668;
        var stepX = chartW / nDays;
        var barW = Math.max(2.6, Math.min(7.5, stepX * 0.66));
        var wallX = chartX + (crashIdx + 1) * stepX;

        var topPane = { x: chartX, y: 34, w: chartW, h: 146 };
        var botPane = { x: chartX, y: 206, w: chartW, h: 176 };

        // -----------------------------------------------------------------
        // Top Pane: 510880 Daily K-Lines
        // -----------------------------------------------------------------
        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var g = 0; g <= 3; g++) {
          var gy = topPane.y + (topPane.h * g) / 3;
          ctx.beginPath();
          ctx.moveTo(topPane.x, gy);
          ctx.lineTo(topPane.x + topPane.w, gy);
          ctx.stroke();
          var pVal = lerp(ewma.maxPrice, ewma.minPrice, g / 3);
          drawTag(ctx, pVal.toFixed(0), topPane.x - 8, gy, {
            size: 9.5, color: C.muted, align: 'right', mono: true
          });
        }
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(topPane.x, topPane.y);
        ctx.lineTo(topPane.x, topPane.y + topPane.h);
        ctx.lineTo(topPane.x + topPane.w, topPane.y + topPane.h);
        ctx.stroke();

        var visCount = Math.max(2, Math.round(lerp(18, nDays, pReveal)));
        var visibleCandles = ewma.candles.slice(0, visCount);
        if (typeof root.drawTVCandles === 'function') {
          var subW = (visCount / nDays) * topPane.w;
          root.drawTVCandles(ctx, visibleCandles, topPane.x, topPane.y, subW, topPane.h, {
            minP: ewma.minPrice,
            maxP: ewma.maxPrice,
            upColor: C.up,
            downColor: C.down
          });
        } else {
          for (var ci = 0; ci < visCount; ci++) {
            var cd = ewma.candles[ci];
            var cx = topPane.x + (ci + 0.5) * stepX;
            var yHi = topPane.y + ((ewma.maxPrice - cd.h) / (ewma.maxPrice - ewma.minPrice)) * topPane.h;
            var yLo = topPane.y + ((ewma.maxPrice - cd.l) / (ewma.maxPrice - ewma.minPrice)) * topPane.h;
            var yOp = topPane.y + ((ewma.maxPrice - cd.o) / (ewma.maxPrice - ewma.minPrice)) * topPane.h;
            var yCl = topPane.y + ((ewma.maxPrice - cd.c) / (ewma.maxPrice - ewma.minPrice)) * topPane.h;
            var col = cd.c >= cd.o ? C.up : C.down;
            ctx.strokeStyle = col;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cx, yHi);
            ctx.lineTo(cx, yLo);
            ctx.stroke();
            ctx.fillStyle = col;
            fillRectSafe(ctx, cx - barW * 0.4, Math.min(yOp, yCl), barW * 0.8, Math.max(1.5, Math.abs(yCl - yOp)));
          }
        }
        ctx.restore();

        // -----------------------------------------------------------------
        // Bottom Pane: Signed r_t -> Folded |r_t| + Vol Clusters + F_t Beam
        // -----------------------------------------------------------------
        var zeroY = lerp(botPane.y + botPane.h * 0.50, botPane.y + botPane.h - 14, pFold);
        var maxRet = 10.0;
        var scaleUp = (botPane.h - 24) / maxRet;
        var scaleSign = (botPane.h * 0.44) / maxRet;
        var curScale = lerp(scaleSign, scaleUp, pFold);

        // Cluster highlight bands (Act 2+)
        if (pCluster > 0.01) {
          ctx.save();
          // Calm band [10..42]
          ctx.fillStyle = 'rgba(38,166,154,' + (0.09 * pCluster).toFixed(3) + ')';
          fillRectSafe(ctx, chartX + 10 * stepX, botPane.y + 8, 32 * stepX, botPane.h - 22);
          // Turbulent cluster band [56..72]
          ctx.fillStyle = 'rgba(239,83,80,' + (0.11 * pCluster).toFixed(3) + ')';
          fillRectSafe(ctx, chartX + 56 * stepX, botPane.y + 8, 16 * stepX, botPane.h - 22);
          ctx.restore();
        }

        // Grid & axes
        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        var yPcts = pFold < 0.5 ? [-8, -4, 0, 4, 8] : [0, 3, 6, 9];
        for (var yi = 0; yi < yPcts.length; yi++) {
          var pv = yPcts[yi];
          var py = zeroY - pv * curScale;
          if (py >= botPane.y && py <= botPane.y + botPane.h) {
            ctx.beginPath();
            ctx.moveTo(botPane.x, py);
            ctx.lineTo(botPane.x + botPane.w, py);
            ctx.stroke();
            drawTag(ctx, (pv > 0 ? '+' : '') + pv + '%', botPane.x - 8, py, {
              size: 9.5, color: C.muted, align: 'right', mono: true
            });
          }
        }
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(botPane.x, botPane.y);
        ctx.lineTo(botPane.x, botPane.y + botPane.h);
        ctx.lineTo(botPane.x + botPane.w, botPane.y + botPane.h);
        ctx.stroke();

        // Zero axis line
        ctx.strokeStyle = 'rgba(148,163,184,0.34)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(botPane.x, zeroY);
        ctx.lineTo(botPane.x + botPane.w, zeroY);
        ctx.stroke();

        // Return bars (smoothly folding upward)
        for (var i = 0; i < visCount; i++) {
          var r = ewma.rets[i];
          var absR = Math.abs(r);
          var bx = chartX + (i + 0.5) * stepX - barW * 0.5;
          var signedH = r * curScale;
          var absH = absR * curScale;
          var isFuture = i > crashIdx;
          var futDim = isFuture ? lerp(1.0, 0.14, pMask) : 1.0;

          ctx.save();
          ctx.globalAlpha = futDim;
          if (r >= 0) {
            ctx.fillStyle = pFold > 0.55 ? C.gold : C.up;
            fillRectSafe(ctx, bx, zeroY - absH, barW, absH);
          } else {
            // Interpolate bar from downward (-r) to upward (+|r|)
            var topPos = lerp(zeroY, zeroY - absH, pFold);
            var hBar = Math.max(1.5, absH);
            ctx.fillStyle = i === crashIdx ? C.up : (pFold > 0.55 ? C.gold : C.down);
            fillRectSafe(ctx, bx, topPos, barW, hBar);
          }
          ctx.restore();
        }

        // X-axis date ticks
        for (var ti = 0; ti < dateTicks.length; ti++) {
          var tk = dateTicks[ti];
          var tx = chartX + (tk.idx + 0.5) * stepX;
          drawTag(ctx, tk.label, tx, botPane.y + botPane.h + 13, {
            size: 9.5,
            color: tk.idx === crashIdx ? C.up : C.muted,
            mono: true
          });
        }
        ctx.restore();

        // -----------------------------------------------------------------
        // Act 3: Future Mask Curtain + Causal Wall F_t + Expectation Beams
        // -----------------------------------------------------------------
        if (pMask > 0.01) {
          var maskW = (chartX + chartW) - wallX;
          ctx.save();
          ctx.fillStyle = 'rgba(6,9,16,' + (0.76 * pMask).toFixed(3) + ')';
          fillRectSafe(ctx, wallX, topPane.y, maskW, topPane.h);
          fillRectSafe(ctx, wallX, botPane.y, maskW, botPane.h);
          ctx.restore();
        }

        if (pWall > 0.01) {
          ctx.save();
          ctx.globalAlpha = pWall;
          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 2.2;
          setDashSafe(ctx, [6, 4]);
          ctx.beginPath();
          ctx.moveTo(wallX, topPane.y - 4);
          ctx.lineTo(wallX, botPane.y + botPane.h);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();
        }

        if (pBeam > 0.01) {
          var beamEndX = chartX + chartW - 10;
          var yUncond = zeroY - 2.5 * curScale;
          var yCond = zeroY - 5.5 * curScale;

          ctx.save();
          ctx.globalAlpha = pBeam;

          // Unconditional E[sigma] = 2.5%
          ctx.strokeStyle = C.slate;
          ctx.lineWidth = 1.6;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          ctx.moveTo(wallX, yUncond);
          ctx.lineTo(lerp(wallX, beamEndX, pBeam), yUncond);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Conditional E[sigma | F_t] = 5.5% fan + line
          var xEnd = lerp(wallX, beamEndX, pBeam);
          var fanGrad = ctx.createLinearGradient(wallX, 0, xEnd, 0);
          fanGrad.addColorStop(0, 'rgba(247,183,49,0.34)');
          fanGrad.addColorStop(1, 'rgba(247,183,49,0.06)');
          ctx.fillStyle = fanGrad;
          ctx.beginPath();
          ctx.moveTo(wallX, yCond);
          ctx.lineTo(xEnd, yCond - 18);
          ctx.lineTo(xEnd, yCond + 18);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(wallX, yCond);
          ctx.lineTo(xEnd, yCond);
          ctx.stroke();
          ctx.restore();
        }

        // -----------------------------------------------------------------
        // OPAQUE PILLS DRAWN LAST (Always after curves, bars & axes)
        // -----------------------------------------------------------------
        // Top-left pane pill
        drawPillBox(ctx, topPane.x + 8, topPane.y + 6, 152, 24, 'rgba(148,163,184,0.36)', 1);
        drawTag(ctx, ewma.ticker + ' 日线 K（85 日）', topPane.x + 84, topPane.y + 18, {
          size: 10.5, color: C.ivory
        });

        // Bottom-left pane pill
        drawPillBox(ctx, botPane.x + 8, botPane.y + 6, 166, 24, pFold > 0.5 ? 'rgba(247,183,49,0.45)' : 'rgba(148,163,184,0.36)', 1);
        drawMathSafe(ctx, pFold < 0.5 ? '日对数收益 $r_t$' : '绝对波动 $|r_t|$ 聚集', botPane.x + 91, botPane.y + 18, {
          size: 10.8, color: pFold > 0.5 ? C.goldBright : C.ivory, align: 'center', baseline: 'middle'
        });

        // Act 2 cluster badges (opaque dark pills drawn after bars)
        if (pCluster > 0.05 && pWall < 0.5) {
          var cAlpha = pCluster * (1 - seg(p, 0.66, 0.72));
          if (cAlpha > 0.02) {
            drawPillBox(ctx, chartX + 16 * stepX, botPane.y + 38, 108, 24, 'rgba(52,211,153,0.85)', cAlpha);
            ctx.save();
            ctx.globalAlpha = cAlpha;
            drawTag(ctx, '平静低波区', chartX + 16 * stepX + 54, botPane.y + 50, { size: 10.5, color: '#a7f3d0' });
            ctx.restore();

            drawPillBox(ctx, chartX + 40 * stepX, botPane.y + 8, 130, 24, 'rgba(239,83,80,0.85)', cAlpha);
            ctx.save();
            ctx.globalAlpha = cAlpha;
            drawTag(ctx, '02-03 暴跌 -8.97%', chartX + 40 * stepX + 65, botPane.y + 20, { size: 10.5, color: '#fecdd3' });
            ctx.restore();
          }
        }

        // Act 3 causal wall & forecast pills (drawn after K-lines & cyan dashed line)
        if (pWall > 0.05) {
          drawPillBox(ctx, wallX - 74, topPane.y - 10, 148, 24, 'rgba(56,189,248,0.88)', pWall);
          ctx.save();
          ctx.globalAlpha = pWall;
          drawMathSafe(ctx, '因果信息墙 $\\mathcal{F}_t$', wallX, topPane.y + 2, {
            size: 11, color: '#e0f2fe', align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        if (pMask > 0.15) {
          var futCx = wallX + ((chartX + chartW) - wallX) * 0.5;
          drawPillBox(ctx, futCx - 66, topPane.y + 60, 132, 26, 'rgba(148,163,184,0.40)', pMask);
          ctx.save();
          ctx.globalAlpha = pMask;
          drawTag(ctx, '未来信息已屏蔽', futCx, topPane.y + 73, { size: 10.5, color: C.slate });
          ctx.restore();
        }

        if (pBeam > 0.15) {
          var futX = wallX + ((chartX + chartW) - wallX) * 0.52;
          var yCondP = zeroY - 5.5 * curScale;
          var yUncP = zeroY - 2.5 * curScale;
          drawPillBox(ctx, futX - 78, yCondP - 34, 156, 26, 'rgba(247,183,49,0.65)', pBeam);
          ctx.save();
          ctx.globalAlpha = pBeam;
          drawMathSafe(ctx, '$\\hat{\\sigma}_{t+5\\mid t} = 5.5\\%$', futX, yCondP - 21, {
            size: 11.2, color: C.goldBright, align: 'center', baseline: 'middle'
          });
          ctx.restore();

          drawPillBox(ctx, futX - 74, yUncP + 10, 148, 24, 'rgba(148,163,184,0.45)', pBeam);
          ctx.save();
          ctx.globalAlpha = pBeam;
          drawMathSafe(ctx, '常态均值 $2.5\\%$', futX, yUncP + 22, {
            size: 10.5, color: C.slate, align: 'center', baseline: 'middle'
          });
          ctx.restore();
        }

        ctx.restore();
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
