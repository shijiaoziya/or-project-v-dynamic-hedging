/**
 * Scene 17 (#w-ewma-ghost): 20日等权均线的边界鬼影跳变与因果 EWMA 平滑衰减
 * Section 2.1.3 — 3-Act, 24.0s Textbook-Grade Animation
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): Cursor advances to 2020-02-03 (-8.97% crash); both MA20 and EWMA jump up.
 * Act 2 (p = 0.340..0.680): 20 trading days later, crash bar exits MA20 window, causing a 36.59% -> 21.59% cliff.
 * Act 3 (p = 0.680..1.010): EWMA (lambda=0.94, half-life 11.20d) smoothly decays to 29.05%, eliminating ghost drop.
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
      text: '当 $2020\\text{-}02\\text{-}03$ 出现 $-8.97\\%$ 单日急跌时，无论是 $20$ 日等权均值还是指数加权 $\\text{EWMA}\\;(\\lambda=0.94)$，都会立刻把这记冲击计入波动率。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '随着时间推移，$20$ 日等权窗口给每天分配固定的 $5\\%$ 权重；一旦那次暴跌滑出窗口左边界，即便当天风平浪静，$\\text{MA}_{20}$ 也会凭空从 $36.59\\%$ 断崖跌到 $21.59\\%$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '改用 $\\text{EWMA}$ 后，权重按 $0.06\\times 0.94^k$ 指数衰减（半衰期 $11.20$ 个交易日），历史冲击被平滑遗忘，波动率稳步回落至 $29.05\\%$，彻底消除边界鬼影。'
    }
  ];

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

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

  function resolveEwmaSeries(data) {
    var ewData = (data && data.ewma_real) ? data.ewma_real : data;
    if (ewData && Array.isArray(ewData.dates) && ewData.dates.length > 60) {
      return ewData;
    }
    var n = 85;
    var crashIdx = 59;
    var ghostIdx = 79;
    var dates = [];
    var rets = [];
    var ma20 = [];
    var ewma = [];
    for (var i = 0; i < n; i++) {
      dates.push('D' + (i + 1));
      var r = i === crashIdx ? -8.9735 : (i >= 57 && i <= 62 ? (i % 2 === 0 ? 1.1 : -1.4) : Math.sin(i * 1.4) * 0.8);
      rets.push(r);
    }
    var ewVar = 0.00018;
    for (var k = 0; k < n; k++) {
      var rk = rets[k] / 100;
      ewVar = 0.94 * ewVar + 0.06 * rk * rk;
      ewma.push(Math.sqrt(ewVar * 252) * 100);
      var sum2 = 0;
      var cnt = 0;
      for (var j = Math.max(0, k - 19); j <= k; j++) {
        var rj = rets[j] / 100;
        sum2 += rj * rj;
        cnt++;
      }
      ma20.push(Math.sqrt((sum2 / Math.max(1, cnt)) * 252) * 100);
    }
    return {
      dates: dates,
      ret_1d_pct: rets,
      ma20_ann_pct: ma20,
      ewma_ann_pct: ewma,
      crash_idx: crashIdx,
      ghost_drop_idx: ghostIdx
    };
  }

  function buildCandlesFromReturns(rets, crashIdx) {
    var candles = [];
    var prev = 2.95;
    for (var i = 0; i < rets.length; i++) {
      var r = rets[i] || 0;
      var c = prev * (1 + r / 100);
      var gap = (i === crashIdx) ? -0.022 : (((i % 3) - 1) * 0.0012);
      var o = prev * (1 + gap);
      var wick = (i === crashIdx) ? 0.012 : (0.007 + (i % 4) * 0.0025);
      candles.push({ o: o, h: Math.max(o, c) + wick, l: Math.min(o, c) - wick, c: c });
      prev = c;
    }
    return candles;
  }

  root.SCENE_STUDIO['w-ewma-ghost'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var ewData = resolveEwmaSeries(data);
    var dates = ewData.dates;
    var rets = ewData.ret_1d_pct || [];
    var ma20 = ewData.ma20_ann_pct || [];
    var ewma = ewData.ewma_ann_pct || [];
    var crashIdx = ewData.crash_idx != null ? ewData.crash_idx : 59;
    var ghostIdx = ewData.ghost_drop_idx != null ? ewData.ghost_drop_idx : 79;
    var n = dates.length;
    var candles = buildCandlesFromReturns(rets, crashIdx);
    var minP = 2.58;
    var maxP = 3.22;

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

        // Safe zone: x in [24, 756], y in [22, 418]
        var padL = 68;
        var padR = 592;
        var pw = padR - padL;
        var stepX = pw / n;

        var kTop = 32;
        var kH = 142;
        var kBot = kTop + kH;

        var wTop = kBot + 10;
        var wH = 48;
        var wBot = wTop + wH;

        var vTop = wBot + 14;
        var vH = 152;
        var vBot = vTop + vH;
        var maxVol = 45;

        function xOf(i) { return padL + (i + 0.5) * stepX; }
        function yVol(v) { return vTop + (1 - v / maxVol) * vH; }

        // 3-Act cursor timeline
        var curIdx;
        if (p < 0.34) {
          var p1 = easeOutCubic(seg(p, 0.02, 0.28));
          curIdx = Math.round(lerp(18, crashIdx, p1));
        } else if (p < 0.68) {
          var p2 = easeInOutCubic(seg(p, 0.36, 0.60));
          curIdx = Math.round(lerp(crashIdx, ghostIdx, p2));
        } else {
          var p3 = easeOutCubic(seg(p, 0.70, 0.88));
          curIdx = Math.round(lerp(ghostIdx, Math.min(n - 1, ghostIdx + 3), p3));
        }
        curIdx = clamp(curIdx, 0, n - 1);

        // 1. Grids & Y-axes
        ctx.save();
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        [2.60, 2.80, 3.00, 3.20].forEach(function (pv) {
          var ky = kTop + kH - ((pv - minP) / (maxP - minP)) * kH;
          ctx.beginPath();
          ctx.moveTo(padL, ky);
          ctx.lineTo(padR, ky);
          ctx.stroke();
          drawTag(ctx, pv.toFixed(2), padL - 8, ky, { size: 9.5, color: C.muted, align: 'right', mono: true });
        });

        [0, 0.06].forEach(function (wv) {
          var wy = wBot - (wv / 0.06) * wH;
          ctx.beginPath();
          ctx.moveTo(padL, wy);
          ctx.lineTo(padR, wy);
          ctx.stroke();
          drawTag(ctx, Math.round(wv * 100) + '%', padL - 8, wy, { size: 9, color: C.muted, align: 'right', mono: true });
        });

        [0, 15, 30, 45].forEach(function (vv) {
          var yy = yVol(vv);
          ctx.beginPath();
          ctx.moveTo(padL, yy);
          ctx.lineTo(padR, yy);
          ctx.stroke();
          drawTag(ctx, vv + '%', padL - 8, yy, { size: 9.5, color: C.muted, align: 'right', mono: true });
        });

        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(padL, kTop); ctx.lineTo(padL, vBot);
        ctx.moveTo(padL, kBot); ctx.lineTo(padR, kBot);
        ctx.moveTo(padL, wBot); ctx.lineTo(padR, wBot);
        ctx.moveTo(padL, vBot); ctx.lineTo(padR, vBot);
        ctx.stroke();
        ctx.restore();

        // 2. Top Pane K-Lines
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, candles, padL, kTop, pw, kH, {
            minP: minP, maxP: maxP, upColor: C.up, downColor: C.down
          });
        } else {
          var bw = Math.max(2, stepX * 0.62);
          for (var ci = 0; ci < n; ci++) {
            var cd = candles[ci];
            var cx = xOf(ci);
            var yHi = kTop + kH - ((cd.h - minP) / (maxP - minP)) * kH;
            var yLo = kTop + kH - ((cd.l - minP) / (maxP - minP)) * kH;
            var yOp = kTop + kH - ((cd.o - minP) / (maxP - minP)) * kH;
            var yCl = kTop + kH - ((cd.c - minP) / (maxP - minP)) * kH;
            var col = cd.c >= cd.o ? C.up : C.down;
            ctx.strokeStyle = col;
            ctx.beginPath();
            ctx.moveTo(cx, yHi);
            ctx.lineTo(cx, yLo);
            ctx.stroke();
            ctx.fillStyle = col;
            fillRectSafe(ctx, cx - bw * 0.5, Math.min(yOp, yCl), bw, Math.max(1.5, Math.abs(yCl - yOp)));
          }
        }

        // Crash bar highlight
        var crashX = xOf(crashIdx);
        ctx.save();
        ctx.fillStyle = 'rgba(239,83,80,0.14)';
        fillRectSafe(ctx, crashX - stepX * 0.5, kTop, stepX, vBot - kTop);
        ctx.restore();

        // 3. Middle Weight Strip (MA20 flat 5% vs EWMA 0.06 * 0.94^k)
        var winLeft = Math.max(0, curIdx - 19);
        ctx.save();
        ctx.fillStyle = 'rgba(248,250,252,0.06)';
        fillRectSafe(ctx, xOf(winLeft) - stepX * 0.5, wTop, (curIdx - winLeft + 1) * stepX, wH);
        ctx.strokeStyle = 'rgba(248,250,252,0.35)';
        ctx.lineWidth = 1;
        strokeRectSafe(ctx, xOf(winLeft) - stepX * 0.5, wTop, (curIdx - winLeft + 1) * stepX, wH);

        for (var wi = 0; wi <= curIdx; wi++) {
          var lag = curIdx - wi;
          var wx = xOf(wi);
          var barW = Math.max(1.8, stepX * 0.56);
          if (lag < 20) {
            var hMa = (0.05 / 0.06) * wH;
            ctx.fillStyle = 'rgba(248,250,252,0.28)';
            fillRectSafe(ctx, wx - barW * 0.5, wBot - hMa, barW, hMa);
          }
          var ewW = 0.06 * Math.pow(0.94, lag);
          var hEw = (ewW / 0.06) * wH;
          ctx.fillStyle = C.gold;
          fillRectSafe(ctx, wx - barW * 0.5, wBot - hEw, barW, hEw);
        }
        ctx.restore();

        // 4. Bottom Vol Curves (MA20 white vs EWMA gold)
        ctx.save();
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (var mi = 0; mi <= curIdx; mi++) {
          var vx = xOf(mi);
          var vy = yVol(ma20[mi]);
          if (mi === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.stroke();

        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (var ei = 0; ei <= curIdx; ei++) {
          var ex = xOf(ei);
          var ey = yVol(ewma[ei]);
          if (ei === 0) ctx.moveTo(ex, ey);
          else ctx.lineTo(ex, ey);
        }
        ctx.stroke();

        // Cursor vertical line
        var curX = xOf(curIdx);
        ctx.strokeStyle = 'rgba(56,189,248,0.65)';
        ctx.lineWidth = 1.4;
        setDashSafe(ctx, [4, 3]);
        ctx.beginPath();
        ctx.moveTo(curX, kTop);
        ctx.lineTo(curX, vBot);
        ctx.stroke();
        setDashSafe(ctx, []);

        // X-axis date ticks
        [
          { idx: 12, label: '19-12' },
          { idx: 35, label: '20-01' },
          { idx: crashIdx, label: '02-03' },
          { idx: ghostIdx, label: '03-02' }
        ].forEach(function (tk) {
          if (tk.idx < n) {
            drawTag(ctx, tk.label, xOf(tk.idx), vBot + 14, {
              size: 9.5,
              color: tk.idx === crashIdx ? C.up : (tk.idx === ghostIdx ? C.cyan : C.muted),
              mono: true
            });
          }
        });
        ctx.restore();

        // -----------------------------------------------------------------
        // OPAQUE PILLS DRAWN LAST
        // -----------------------------------------------------------------
        drawPillBox(ctx, padL + 8, kTop + 6, 138, 22, 'rgba(148,163,184,0.38)', 1);
        drawTag(ctx, '510880 日线 K', padL + 77, kTop + 17, { size: 10.5, color: C.ivory });

        drawPillBox(ctx, padL + 8, wTop + 4, 178, 20, 'rgba(247,183,49,0.45)', 1);
        drawMathSafe(ctx, '权重 $5\\%$ vs $0.06\\times 0.94^k$', padL + 97, wTop + 14, {
          size: 10, color: C.goldBright, align: 'center', baseline: 'middle'
        });

        // Right-side live readout cards (x: 604..748)
        var rx = 604;
        var rw = 144;
        var curMa = ma20[curIdx] != null ? ma20[curIdx] : 21.59;
        var curEw = ewma[curIdx] != null ? ewma[curIdx] : 29.05;

        drawPillBox(ctx, rx, 44, rw, 56, 'rgba(239,83,80,0.55)', 1);
        drawTag(ctx, '2020-02-03 冲击', rx + rw * 0.5, 60, { size: 10.2, color: '#fda4af' });
        drawTag(ctx, '-8.97%', rx + rw * 0.5, 82, { size: 14, color: C.up, mono: true });

        drawPillBox(ctx, rx, 246, rw, 62, 'rgba(248,250,252,0.42)', 1);
        drawMathSafe(ctx, '$\\text{MA}_{20}$ 等权波动', rx + rw * 0.5, 263, { size: 10.5, color: C.ivory, align: 'center' });
        drawTag(ctx, curMa.toFixed(2) + '%', rx + rw * 0.5, 289, { size: 15, color: C.ivory, mono: true });

        drawPillBox(ctx, rx, 322, rw, 62, 'rgba(247,183,49,0.62)', 1);
        drawMathSafe(ctx, '$\\text{EWMA}\\;(\\lambda=0.94)$', rx + rw * 0.5, 339, { size: 10.5, color: C.goldBright, align: 'center' });
        drawTag(ctx, curEw.toFixed(2) + '%', rx + rw * 0.5, 365, { size: 15, color: C.gold, mono: true });

        if (p >= 0.45 && p < 0.72) {
          var gA = seg(p, 0.46, 0.52) * (1 - seg(p, 0.66, 0.72));
          if (gA > 0.02) {
            var ghostPillX = Math.min(padR - 148, xOf(ghostIdx) - 72);
            var ghostPillY = vTop - 4;
            drawPillBox(ctx, ghostPillX, ghostPillY, 144, 24, 'rgba(239,83,80,0.82)', gA);
            ctx.save();
            ctx.globalAlpha = gA;
            drawTag(ctx, '边界滑出后骤降 15%', ghostPillX + 72, ghostPillY + 12, { size: 10.5, color: '#fecdd3' });
            ctx.restore();
          }
        }

        if (p >= 0.70) {
          var eA = easeOutCubic(seg(p, 0.70, 0.80));
          drawPillBox(ctx, padL + 8, vTop + 10, 196, 26, 'rgba(247,183,49,0.62)', eA);
          ctx.save();
          ctx.globalAlpha = eA;
          drawMathSafe(ctx, '半衰期 $t_{1/2} = 11.20$ 交易日', padL + 106, vTop + 23, {
            size: 10.5, color: C.goldBright, align: 'center', baseline: 'middle'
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
