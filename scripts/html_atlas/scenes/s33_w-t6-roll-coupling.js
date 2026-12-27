/**
 * Scene 33 (#w-t6-roll-coupling): T-6 短视的双倍费 vs 两期前瞻展期耦合
 * Unified Open-Axis Connected Stage (zoom = 1.0, ZERO static PPT boxes)
 * Real 510050 OHLC (28 tight TradingView candles around Oct-2022 T-6/T-5/T-4 expiry)
 * with window.genBrownianCandles fallback.
 *
 * Registers: window.SCENE_STUDIO['w-t6-roll-coupling']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    spot: '#f7b731',
    spotGlow: 'rgba(247,183,49,0.28)',
    up: '#ef5350',
    upGlow: 'rgba(239,83,80,0.28)',
    down: '#26a69a',
    downGlow: 'rgba(38,166,154,0.25)',
    fut: '#38bdf8',
    put: '#c084fc',
    ivory: '#f8fafc',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.36)',
    pill: 'rgba(11,15,25,0.90)'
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

  function easeOutBack(t) {
    var x = clamp01(t);
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function quadPoint(x0, y0, cx, cy, x1, y1, u) {
    var inv = 1 - u;
    return {
      x: inv * inv * x0 + 2 * inv * u * cx + u * u * x1,
      y: inv * inv * y0 + 2 * inv * u * cy + u * u * y1
    };
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.pill) {
      var m = ctx.measureText(text);
      var pw = m.width + 10;
      var ph = (o.size || 11) + 6;
      var px = o.align === 'left' ? x - 5 : (o.align === 'right' ? x - pw + 5 : x - pw * 0.5);
      ctx.fillStyle = o.pillBg || C.pill;
      ctx.beginPath();
      ctx.roundRect(px, y - ph * 0.5, pw, ph, 4);
      ctx.fill();
    }
    ctx.fillStyle = o.color || C.text;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    var drawOpts = {
      size: o.size || 12,
      color: o.color || C.text,
      align: o.align || 'center',
      baseline: o.baseline || 'middle',
      weight: o.weight || 'normal'
    };
    if (o.pill) {
      var mw = 60;
      if (typeof root.measureMath === 'function') {
        var met = root.measureMath(ctx, expr, drawOpts);
        mw = met && typeof met.width === 'number' ? met.width : 60;
      } else {
        ctx.save();
        ctx.font = drawOpts.size + 'px ' + MONO;
        mw = ctx.measureText(String(expr).replace(/[$\\{}]/g, '')).width;
        ctx.restore();
      }
      var pw = mw + 12;
      var ph = Math.max(18, drawOpts.size + 7);
      var px = drawOpts.align === 'left' ? x - 5 : (drawOpts.align === 'right' ? x - pw + 5 : x - pw * 0.5);
      ctx.save();
      ctx.fillStyle = o.pillBg || C.pill;
      ctx.beginPath();
      ctx.roundRect(px, y - ph * 0.5, pw, ph, 4);
      ctx.fill();
      ctx.restore();
    }
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, drawOpts);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, {
        size: drawOpts.size,
        color: drawOpts.color,
        align: drawOpts.align,
        baseline: drawOpts.baseline,
        mono: true
      });
    }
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

  function drawOpenAxes(ctx, x, y, w, h, yTicks, xTicks) {
    ctx.save();
    ctx.lineWidth = 1;
    for (var i = 0; i < yTicks.length; i++) {
      var yt = yTicks[i];
      var py = y + (1 - yt.norm) * h;
      ctx.strokeStyle = yt.dashed ? (yt.lineColor || 'rgba(148,163,184,0.24)') : (yt.norm === 0 ? C.axis : C.grid);
      if (yt.dashed) ctx.setLineDash([4, 3]);
      else ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.stroke();
      ctx.setLineDash([]);
      if (yt.label) {
        drawTag(ctx, yt.label, x - 6, py, {
          size: 10,
          color: yt.color || C.muted,
          align: 'right',
          mono: true,
          weight: '600'
        });
      }
    }
    ctx.strokeStyle = C.axis;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + h);
    ctx.stroke();

    if (xTicks && xTicks.length) {
      for (var j = 0; j < xTicks.length; j++) {
        var xt = xTicks[j];
        var px = x + xt.norm * w;
        ctx.strokeStyle = xt.highlight ? C.spot : C.axis;
        ctx.beginPath();
        ctx.moveTo(px, y + h);
        ctx.lineTo(px, y + h + 4);
        ctx.stroke();
        drawTag(ctx, xt.label, px, y + h + 13, {
          size: 10,
          color: xt.color || (xt.highlight ? C.spot : C.title),
          mono: true,
          weight: xt.highlight ? 'bold' : '600'
        });
      }
    }
    ctx.restore();
  }

  // Dynamic moving physical friction block (not a static PPT card)
  function drawFrictionBlock(ctx, cx, cy, bw, bh, fill, stroke, label, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(cx - bw * 0.5, cy - bh * 0.5, bw, bh, 4);
    ctx.fill();
    ctx.stroke();
    drawTag(ctx, label, cx, cy, {
      size: 10,
      color: C.ivory,
      align: 'center',
      weight: 'bold'
    });
    ctx.restore();
  }

  // Extract 28 REAL 510050 daily OHLC candles around Oct-2022 option expiry
  // (idx 13 = 2022-10-18 T-6 dip -1.05%, idx 14 = 2022-10-19 T-5 roll -2.00%,
  //  idx 15 = 2022-10-20 T-4, idx 19 = 2022-10-26 T=0 4th Wednesday expiry).
  // Falls back to window.genBrownianCandles(28, ...) if real bundle not passed.
  function buildRollCandles(data) {
    var real = [];
    var eps = data && data.second_half_gating_real && data.second_half_gating_real.episodes;
    if (Array.isArray(eps)) {
      var ep = null;
      for (var i = 0; i < eps.length; i++) {
        if (eps[i] && eps[i].id === 'ep3_2022oct_hyst_block') {
          ep = eps[i];
          break;
        }
      }
      if (!ep && eps.length > 2) ep = eps[2];
      var kw = ep && ep.kline_window;
      if (kw && Array.isArray(kw.o_50) && kw.o_50.length >= 30) {
        for (var k = 2; k < 30; k++) {
          real.push({
            o: kw.o_50[k],
            h: kw.h_50[k],
            l: kw.l_50[k],
            c: kw.c_50[k]
          });
        }
      }
    }
    if (real.length === 28) {
      return { candles: real, isReal: true };
    }
    if (typeof root.genBrownianCandles === 'function') {
      return {
        candles: root.genBrownianCandles(28, {
          start: 0.99,
          end: 0.925,
          vol: 0.014,
          seed: 20221019,
          shocks: [
            { idx: 13, ret: -0.011 },
            { idx: 14, ret: -0.020 },
            { idx: 15, ret: -0.005 },
            { idx: 17, ret: -0.032 }
          ]
        }),
        isReal: false
      };
    }
    // Minimal GBM fallback if loaded standalone without math_canvas helper
    var out = [];
    var px = 0.99;
    var s = 20221019;
    for (var j = 0; j < 28; j++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      var u = ((s / 4294967296) - 0.5) * 0.024;
      var ret = j === 13 ? -0.011 : (j === 14 ? -0.020 : (j === 15 ? -0.005 : u));
      var op = px;
      var cl = px * (1 + ret);
      var hi = Math.max(op, cl) * 1.006;
      var lo = Math.min(op, cl) * 0.994;
      out.push({ o: op, h: hi, l: lo, c: cl });
      px = cl;
    }
    return { candles: out, isReal: false };
  }

  var BOTTOM_DAYS = ['T-8', 'T-7', 'T-6', 'T-5', 'T-4', 'T-3', 'T-2'];

  root.SCENE_STUDIO['w-t6-roll-coupling'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var candleBundle = buildRollCandles(data);
    var CANDLES = candleBundle.candles;
    var nCandles = CANDLES.length; // 28 tight TradingView candles

    // Compute clean price bounds once
    var pMinRaw = Infinity;
    var pMaxRaw = -Infinity;
    for (var ci = 0; ci < nCandles; ci++) {
      if (CANDLES[ci].l < pMinRaw) pMinRaw = CANDLES[ci].l;
      if (CANDLES[ci].h > pMaxRaw) pMaxRaw = CANDLES[ci].h;
    }
    var minP = Math.floor((pMinRaw - 0.012) * 50) / 50;
    var maxP = Math.ceil((pMaxRaw + 0.012) * 50) / 50;
    if (maxP <= minP) { minP = 0.84; maxP = 1.02; }

    var W = 720;
    var H = 440;
    var keyframes = [
      { p: 0.00, cx: 360, cy: 220, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 220, zoom: 1.0 }
    ];

    var state = root.createStudioStage(el, {
      title: 'T-6 短视的双倍费',
      height: H,
      duration: 10.5,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        if (st && typeof st.setSubtitle === 'function') {
          if (p < 0.25) {
            st.setSubtitle('$T\\text{-}6$ 突发回撤信号：短视单期盲目建仓 $-25\\%$ 空头，立刻付出首笔 $1.15\\text{ bps}$ 交易摩擦。');
          } else if (p < 0.58) {
            st.setSubtitle('次日 $T\\text{-}5$ 撞上强制展期闸门 ($r_j=1$)：旧仓归零被迫重开，两块 $1.15\\text{ bps}$ 红块正面碰撞堆至 $2.30\\text{ bps}$！');
          } else if (p < 0.80) {
            st.setSubtitle('两期前瞻开启 $w_{10d}=0.75$ 金色耦合桥：提前看穿 $T\\text{-}5$ 闸门，将仓位权重直接拉向第 2 期。');
          } else {
            st.setSubtitle('$x_2=(1-r)\\odot x_1+u^+-u^-$：跳过 $T\\text{-}6$ 无效建仓，仅在 $T\\text{-}5$ 一步到位开新约，总摩擦压缩 $50\\%$ 至 $1.15\\text{ bps}$。');
          }
        }

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, W, H, keyframes, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // =====================================================================
        // UNIFIED COORDINATE SYSTEM (720 x 440, zoom = 1.0)
        // Top K-Line: 28 tight candles (stepX = 15px, bodyW = 11.1px)
        // Bottom Mechanism: Expanded [T-8..T-2] aligned dead-center on T-5!
        // =====================================================================
        var tlX = 56;
        var tlW = 420;
        var kStep = tlW / nCandles; // 15px tight TV pitch

        function kIdxToX(idx) {
          return tlX + (idx + 0.5) * kStep;
        }

        // Exact T-6=13, T-5=14, T-4=15, T=0=19 on the 28-candle real strip
        var kT6Idx = 13;
        var kT5Idx = 14;
        var kT4Idx = 15;
        var kT0Idx = 19;

        var xT5 = kIdxToX(kT5Idx); // 273.5 — shared dead-vertical Roll Gate spine!

        // Expanded bottom timeline centered on xT5 (bStep = 60px -> T-8..T-2 span 93.5..453.5)
        var bStep = 60;
        function bIdxToX(bIdx) {
          // bIdx: 0=T-8, 1=T-7, 2=T-6, 3=T-5, 4=T-4, 5=T-3, 6=T-2
          return xT5 + (bIdx - 3) * bStep;
        }

        var xT6 = bIdxToX(2); // 213.5
        var xT4 = bIdxToX(4); // 333.5
        var xT3 = bIdxToX(5); // 393.5

        // Continuous monotonic trading-day coordinate (in relative T-offset: -6 = T-6, -5 = T-5, -4 = T-4)
        // p=0.00 -> -6.50 (approaching T-6)
        // p=0.18 -> -5.96 (passing T-6 dip trigger)
        // p=0.36 -> -5.00 (crossing T-5 roll gate r_j=1)
        // p=0.55 -> -4.42 (past T-5, red collision peak)
        // p=0.72 -> -3.95 (at T-4, golden bridge pulling weight)
        // p=0.90 -> -3.32 (Period 2 settled, 1.15 bps compression complete)
        var relDay;
        if (p < 0.55) {
          relDay = lerp(-6.50, -4.42, easeInOutCubic(seg(p, 0.00, 0.55)));
        } else {
          relDay = lerp(-4.42, -3.18, easeInOutCubic(seg(p, 0.55, 0.96)));
        }
        var curTopX = kIdxToX(kT5Idx + (relDay + 5));
        var curBotX = bIdxToX(3 + (relDay + 5));

        // Phase timelines (strictly staggered so Frame 2 at p=0.55 and Frame 3 at p=0.90 are unmistakably distinct!)
        var pOpen1 = easeOutCubic(seg(p, 0.10, 0.24));        // T-6 myopic open + Block 1
        var pRollHit = easeInOutCubic(seg(p, 0.30, 0.44));    // T-5 roll gate shear + Block 2
        var pCollide = easeOutCubic(seg(p, 0.38, 0.52));      // Head-on red block collision -> 2.30 bps
        var pShock = seg(p, 0.40, 0.58);                      // Impact flash & shockwave
        var pBridge = easeInOutCubic(seg(p, 0.60, 0.80));     // w_10d=0.75 golden bridge arcs over T-5
        var pPull = easeOutCubic(seg(p, 0.68, 0.86));         // Period 2 gold hedge + single 1.15 bps block
        var pCompress = easeOutCubic(seg(p, 0.76, 0.92));     // Right meter compression 2.30 -> 1.15 (-50%)

        // =====================================================================
        // TOP PANE: Live Tight 28-Candle Real 510050 TV K-Line (y = 28..118)
        // =====================================================================
        var kY = 28;
        var kH = 90;

        drawTag(ctx, '510050 真实K线', tlX, 14, { size: 11, color: C.title, align: 'left' });
        drawTag(ctx, '到期前 6/5/4 日', xT5, 14, { size: 11, color: C.spot, align: 'center' });
        drawTag(ctx, '前瞻权重', 614, 14, { size: 11, color: C.title, align: 'center' });

        // Spotlight tint on the 3-day [T-6, T-5, T-4] roll window inside the 28-day K-line
        var winL = tlX + kT6Idx * kStep;
        var winR = tlX + (kT4Idx + 1) * kStep;
        ctx.save();
        ctx.fillStyle = 'rgba(247,183,49,0.12)';
        ctx.fillRect(winL, kY, winR - winL, kH);
        ctx.strokeStyle = 'rgba(247,183,49,0.45)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(winL, kY);
        ctx.lineTo(winL, kY + kH);
        ctx.moveTo(winR, kY);
        ctx.lineTo(winR, kY + kH);
        ctx.stroke();
        ctx.restore();

        // Clean Y-ticks and non-colliding X-ticks on the 28-day K-line
        var midP1 = lerp(minP, maxP, 0.333);
        var midP2 = lerp(minP, maxP, 0.667);
        drawOpenAxes(ctx, tlX, kY, tlW, kH, [
          { norm: 0.0, label: minP.toFixed(2) },
          { norm: 0.333, label: midP1.toFixed(2) },
          { norm: 0.667, label: midP2.toFixed(2) },
          { norm: 1.0, label: maxP.toFixed(2) }
        ], [
          { norm: (0 + 0.5) / nCandles, label: 'T-19', color: C.muted },
          { norm: (6 + 0.5) / nCandles, label: 'T-13', color: C.muted },
          { norm: (kT5Idx + 0.5) / nCandles, label: 'T-5', highlight: true, color: C.spot },
          { norm: (kT0Idx + 0.5) / nCandles, label: 'T=0', color: C.title },
          { norm: (26 + 0.5) / nCandles, label: 'T+7', color: C.muted }
        ]);

        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, CANDLES, tlX, kY, tlW, kH, {
            minPrice: minP,
            maxPrice: maxP,
            gridLines: 0,
            highlightIdx: kT5Idx,
            highlightColor: 'rgba(247,183,49,0.20)'
          });
        }

        // Top-right connected Horizon Weight Gauge (open horizontal axis, zero bordered card)
        var hwX = 540;
        var hwY = 36;
        var hwW = 148;
        var hwH = 74;
        drawOpenAxes(ctx, hwX, hwY, hwW, hwH, [
          { norm: 0.0, label: '' },
          { norm: 1.0, label: '' }
        ], [
          { norm: 0.0, label: '0', color: C.muted },
          { norm: 0.5, label: '0.5', color: C.muted },
          { norm: 1.0, label: '1.0', color: C.muted }
        ]);

        var w5Bar = lerp(1.0, 0.25, pBridge);
        var w10Bar = lerp(0.0, 0.75, pBridge);
        ctx.save();
        ctx.fillStyle = 'rgba(239,83,80,0.14)';
        ctx.fillRect(hwX, hwY + 12, hwW, 18);
        ctx.fillStyle = pBridge > 0.5 ? 'rgba(239,83,80,0.58)' : C.up;
        ctx.fillRect(hwX, hwY + 12, hwW * w5Bar, 18);
        drawMathSafe(ctx, '$w_{5d}$', hwX - 6, hwY + 21, { size: 10.5, color: C.up, align: 'right' });
        if (w5Bar > 0.68) {
          drawTag(ctx, w5Bar.toFixed(2), hwX + hwW * w5Bar - 6, hwY + 21, {
            size: 10, color: C.ivory, mono: true, align: 'right'
          });
        } else {
          drawTag(ctx, w5Bar.toFixed(2), hwX + hwW * w5Bar + 6, hwY + 21, {
            size: 10, color: C.up, mono: true, align: 'left'
          });
        }

        ctx.fillStyle = 'rgba(247,183,49,0.12)';
        ctx.fillRect(hwX, hwY + 44, hwW, 18);
        if (w10Bar > 0.01) {
          ctx.fillStyle = C.spot;
          ctx.fillRect(hwX, hwY + 44, hwW * w10Bar, 18);
        }
        drawMathSafe(ctx, '$w_{10d}$', hwX - 6, hwY + 53, { size: 10.5, color: C.spot, align: 'right' });
        drawTag(ctx, w10Bar.toFixed(2), hwX + hwW * w10Bar + 6, hwY + 53, {
          size: 10, color: w10Bar > 0.1 ? C.spot : C.muted, mono: true, align: 'left'
        });
        ctx.restore();

        // =====================================================================
        // OPTICAL ZOOM FUNNEL: [T-6..T-4] K-Line Window -> Expanded Bottom Stage
        // =====================================================================
        var trackATop = 186;
        var trackAH = 72;
        var trackABase = trackATop + trackAH; // 258

        var trackBTop = 318;
        var trackBH = 74;
        var trackBBase = trackBTop + trackBH; // 392

        // Subtle golden perspective lens rays linking [T-6..T-4] on top K-line to bottom tracks
        ctx.save();
        ctx.fillStyle = 'rgba(247,183,49,0.035)';
        ctx.beginPath();
        ctx.moveTo(winL, kY + kH);
        ctx.lineTo(winR, kY + kH);
        ctx.lineTo(xT4 + bStep * 0.5, trackATop);
        ctx.lineTo(xT6 - bStep * 0.5, trackATop);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(247,183,49,0.22)';
        ctx.lineWidth = 1.0;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(winL, kY + kH);
        ctx.lineTo(xT6 - bStep * 0.5, trackATop);
        ctx.moveTo(winR, kY + kH);
        ctx.lineTo(xT4 + bStep * 0.5, trackATop);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Continuous dead-vertical T-5 Roll Gate spine (r_j = 1) from K-line top to Track B base
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = pRollHit > 0.05 ? C.spot : 'rgba(247,183,49,0.55)';
        ctx.lineWidth = pRollHit > 0.05 ? 1.8 : 1.3;
        ctx.beginPath();
        ctx.moveTo(xT5, kY);
        ctx.lineTo(xT5, trackBBase);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Roll gate badge r_j = 1 on K-line top edge
        drawMathSafe(ctx, '$r_j=1$', xT5, kY + 12, {
          size: 10.5,
          color: C.spot,
          align: 'center',
          pill: true
        });

        // Connected live timeline cursor: sweeps smoothly across K-line [T-6 -> T-5 -> T-4]
        // and continues through optical funnel into expanded Track A & Track B!
        ctx.save();
        var cursorColor = pBridge > 0.25 ? C.spot : (pOpen1 > 0.05 ? C.up : C.ivory);
        ctx.strokeStyle = cursorColor;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(curTopX, kY);
        ctx.lineTo(curTopX, kY + kH);
        ctx.lineTo(curBotX, trackATop);
        ctx.lineTo(curBotX, trackBBase);
        ctx.stroke();

        // Glowing cursor diamond at top of K-line
        ctx.globalAlpha = 1;
        ctx.fillStyle = cursorColor;
        ctx.beginPath();
        ctx.moveTo(curTopX, kY - 4);
        ctx.lineTo(curTopX + 5, kY + 1);
        ctx.lineTo(curTopX, kY + 6);
        ctx.lineTo(curTopX - 5, kY + 1);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Coupling equation bridge sitting cleanly between Top K-Line and Track A
        var eqGlow = Math.max(0.55, pRollHit * 0.8 + pBridge * 0.2);
        ctx.save();
        ctx.globalAlpha = eqGlow;
        drawMathSafe(ctx, '$x_2 = (1 - r) \\odot x_1 + u^+ - u^-$', xT5, 155, {
          size: 12,
          color: pBridge > 0.25 ? C.spot : C.text,
          align: 'center',
          pill: true
        });
        ctx.restore();

        // =====================================================================
        // BOTTOM TRACK A: MYOPIC SINGLE-PERIOD (Colliding Red Double-Friction)
        // =====================================================================
        drawTag(ctx, '短视单期', tlX + 2, trackATop - 11, {
          size: 11,
          color: C.up,
          align: 'left'
        });

        drawOpenAxes(ctx, tlX, trackATop, tlW, trackAH, [
          { norm: 0.0, label: '0%' },
          { norm: 0.5, label: '12.5%' },
          { norm: 1.0, label: '25%' }
        ], null);

        var posBarW = 24;
        var fullPosH = trackAH * 0.84;

        // T-6 myopic short position bar (grows on pOpen1, then gets sheared at T-5!)
        if (pOpen1 > 0.01) {
          var hT6 = fullPosH * pOpen1;
          ctx.save();
          ctx.fillStyle = 'rgba(239,83,80,0.24)';
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 1.4;
          ctx.fillRect(xT6 - posBarW * 0.5, trackABase - hT6, posBarW, hT6);
          ctx.strokeRect(xT6 - posBarW * 0.5, trackABase - hT6, posBarW, hT6);
          if (pOpen1 > 0.65) {
            drawMathSafe(ctx, '$x_1$', xT6, trackABase - hT6 - 10, {
              size: 10.5, color: C.up, align: 'center', pill: true
            });
          }
          ctx.restore();
        }

        // T-5 shear drop indicator + forced reopen at T-4
        if (pRollHit > 0.01) {
          var shearY = lerp(trackABase - fullPosH, trackABase, pRollHit);
          ctx.save();
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(xT5, trackABase - fullPosH);
          ctx.lineTo(xT5, shearY);
          ctx.stroke();

          var reopenH = fullPosH * easeOutCubic(seg(p, 0.36, 0.48));
          if (reopenH > 1) {
            ctx.fillStyle = 'rgba(239,83,80,0.20)';
            ctx.strokeStyle = 'rgba(239,83,80,0.85)';
            ctx.lineWidth = 1.3;
            ctx.fillRect(xT4 - posBarW * 0.5, trackABase - reopenH, posBarW, reopenH);
            ctx.strokeRect(xT4 - posBarW * 0.5, trackABase - reopenH, posBarW, reopenH);
          }
          ctx.restore();
        }

        // COLLIDING RED FRICTION BLOCKS (Block 1: 加仓 1.15 -> <- Block 2: 展期 1.15)
        var blkW = 54;
        var blkH = 22;
        var blkY = trackABase - 20;

        var b1X = lerp(xT6 - 24, xT5 - blkW * 0.5 - 2, easeInOutCubic(seg(p, 0.14, 0.42)));
        var b1Alpha = easeOutCubic(seg(p, 0.12, 0.20));
        var impactShake = (pShock > 0.05 && pShock < 0.70)
          ? Math.sin(pShock * Math.PI * 10) * (1 - pShock) * 2.6
          : 0;

        var b2X = lerp(xT4 + 26, xT5 + blkW * 0.5 + 2, easeInOutCubic(seg(p, 0.32, 0.45)));
        var b2Alpha = easeOutCubic(seg(p, 0.30, 0.38));

        drawFrictionBlock(ctx, b1X - impactShake, blkY, blkW, blkH,
          'rgba(239,83,80,0.72)', C.up, '加仓 1.15', b1Alpha);
        drawFrictionBlock(ctx, b2X + impactShake, blkY, blkW, blkH,
          'rgba(220,38,38,0.85)', '#fca5a5', '展期 1.15', b2Alpha);

        // Collision sparks & shockwave ring right at T-5 seam (xT5, blkY)
        if (pShock > 0.01 && pShock < 0.99) {
          var sAlpha = Math.sin(pShock * Math.PI);
          ctx.save();
          ctx.globalAlpha = sAlpha * 0.9;
          ctx.strokeStyle = '#fca5a5';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(xT5, blkY, 6 + pShock * 26, 0, Math.PI * 2);
          ctx.stroke();

          for (var sp = 0; sp < 8; sp++) {
            var ang = (sp / 8) * Math.PI * 2 + 0.35;
            var r0 = 5 + pShock * 8;
            var r1 = 12 + pShock * 22;
            ctx.strokeStyle = sp % 2 === 0 ? C.up : C.spot;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(xT5 + Math.cos(ang) * r0, blkY + Math.sin(ang) * r0);
            ctx.lineTo(xT5 + Math.cos(ang) * r1, blkY + Math.sin(ang) * r1);
            ctx.stroke();
          }
          ctx.restore();
        }

        if (pCollide > 0.25) {
          ctx.save();
          ctx.globalAlpha = easeOutCubic(seg(p, 0.42, 0.50));
          drawTag(ctx, '碰撞 2.30 bps', xT5, trackATop + 8, {
            size: 10.5, color: '#fca5a5', align: 'center', pill: true
          });
          ctx.restore();
        }

        // =====================================================================
        // BOTTOM TRACK B: 2-PERIOD LOOKAHEAD (w_{10d}=0.75 Golden Bridge)
        // =====================================================================
        drawTag(ctx, '两期前瞻', tlX + 2, trackBTop - 16, {
          size: 11,
          color: pBridge > 0.05 ? C.spot : C.muted,
          align: 'left'
        });

        // Bottom X-axis ticks aligned directly to bIdxToX(0..6) = T-8..T-2
        var botXTicks = [];
        for (var bi = 0; bi < BOTTOM_DAYS.length; bi++) {
          botXTicks.push({
            norm: (bIdxToX(bi) - tlX) / tlW,
            label: BOTTOM_DAYS[bi],
            highlight: bi === 3,
            color: (bi === 2 || bi === 4) ? C.text : (bi === 3 ? C.spot : C.muted)
          });
        }

        drawOpenAxes(ctx, tlX, trackBTop, tlW, trackBH, [
          { norm: 0.0, label: '0%' },
          { norm: 0.5, label: '12.5%' },
          { norm: 1.0, label: '25%' }
        ], botXTicks);

        // Baseline ghost outline at T-6 showing "skipped" (x_1 = 0)
        if (pBridge > 0.02) {
          ctx.save();
          ctx.globalAlpha = pBridge;
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = C.down;
          ctx.lineWidth = 1.3;
          ctx.strokeRect(xT6 - posBarW * 0.5, trackBBase - fullPosH, posBarW, fullPosH);
          ctx.setLineDash([]);
          drawTag(ctx, '跳过 0', xT6, trackBBase - 14, {
            size: 10, color: C.down, align: 'center', pill: true
          });
          ctx.restore();

          // THE GOLDEN BRIDGE (w_{10d}=0.75): smoothly arcs from T-6 OVER T-5 onto Period 2 (T-4)
          var brX0 = xT6;
          var brY0 = trackBBase - 32;
          var brCX = xT5;
          var brCY = trackBTop - 26;
          var brX1 = xT4;
          var brY1 = trackBBase - fullPosH;

          ctx.save();
          ctx.strokeStyle = C.spotGlow;
          ctx.lineWidth = 9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          var steps = 36;
          var maxStep = Math.max(1, Math.floor(steps * pBridge));
          for (var bs = 0; bs <= maxStep; bs++) {
            var u = bs / steps;
            var pt = quadPoint(brX0, brY0, brCX, brCY, brX1, brY1, u);
            if (bs === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();

          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.8;
          ctx.stroke();

          if (pBridge > 0.15) {
            var uTip = maxStep / steps;
            var uPrev = Math.max(0, uTip - 0.06);
            var ptPrev = quadPoint(brX0, brY0, brCX, brCY, brX1, brY1, uPrev);
            var ptTip = quadPoint(brX0, brY0, brCX, brCY, brX1, brY1, uTip);
            drawArrowHead(ctx, ptPrev.x, ptPrev.y, ptTip.x, ptTip.y, 7.5, C.spot);
          }

          for (var bd = 0; bd < 4; bd++) {
            var beadU = ((p * 2.4 + bd * 0.25) % 1.0) * pBridge;
            var bpt = quadPoint(brX0, brY0, brCX, brCY, brX1, brY1, beadU);
            ctx.fillStyle = C.ivory;
            ctx.beginPath();
            ctx.arc(bpt.x, bpt.y, 3.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }

          if (pBridge > 0.35) {
            ctx.globalAlpha = easeOutCubic(seg(p, 0.66, 0.76));
            drawMathSafe(ctx, '$w_{10d}=0.75$', xT5, trackBTop - 16, {
              size: 11.5, color: C.spot, align: 'center', pill: true
            });
          }
          ctx.restore();
        }

        // Period 2 gold hedge bars built cleanly at T-5 (new contract open) & T-4 (seamless carry)
        if (pPull > 0.01) {
          var p2H = fullPosH * easeOutBack(Math.min(1, pPull)) * 0.96;
          p2H = Math.min(fullPosH, Math.max(0, p2H));
          ctx.save();
          ctx.fillStyle = 'rgba(247,183,49,0.32)';
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.6;
          ctx.fillRect(xT5 - posBarW * 0.5, trackBBase - p2H, posBarW, p2H);
          ctx.strokeRect(xT5 - posBarW * 0.5, trackBBase - p2H, posBarW, p2H);

          var p4H = fullPosH * easeOutCubic(seg(p, 0.74, 0.86));
          if (p4H > 1) {
            ctx.fillStyle = 'rgba(247,183,49,0.22)';
            ctx.strokeStyle = 'rgba(247,183,49,0.82)';
            ctx.fillRect(xT4 - posBarW * 0.5, trackBBase - p4H, posBarW, p4H);
            ctx.strokeRect(xT4 - posBarW * 0.5, trackBBase - p4H, posBarW, p4H);
          }

          if (pPull > 0.55) {
            drawMathSafe(ctx, '$x_2$', xT4, trackBBase - fullPosH - 12, {
              size: 10.5, color: C.spot, align: 'center', pill: true
            });
          }

          // Single clean golden friction block (1.15 bps) gliding into open space at T-3..T-2
          var gBlkX = lerp(xT4 + 36, xT3 + 24, easeOutCubic(seg(p, 0.72, 0.86)));
          drawFrictionBlock(ctx, gBlkX, trackBBase - 20, 56, 22,
            'rgba(247,183,49,0.72)', C.spot, '新约 1.15', pPull);
          ctx.restore();
        }

        // =====================================================================
        // RIGHT CONNECTED MECHANISM: TOTAL FRICTION COMPRESSION AXIS (bps)
        // =====================================================================
        var fmX = 540;
        var fmY = 186;
        var fmW = 148;
        var fmH = 206;

        drawTag(ctx, '总摩擦 (bps)', fmX + fmW * 0.5, fmY - 11, {
          size: 11, color: C.title, align: 'center'
        });

        var maxBps = 2.60;
        function bpsToY(val) {
          return fmY + fmH - (val / maxBps) * fmH;
        }

        drawOpenAxes(ctx, fmX, fmY, fmW, fmH, [
          { norm: 0.0, label: '0.00' },
          { norm: 1.15 / maxBps, label: '1.15', dashed: true, color: C.spot, lineColor: 'rgba(247,183,49,0.30)' },
          { norm: 2.30 / maxBps, label: '2.30', dashed: true, color: C.up, lineColor: 'rgba(239,83,80,0.30)' }
        ], [
          { norm: 0.27, label: '短视', color: C.up },
          { norm: 0.73, label: '两期', color: C.spot }
        ]);

        var colW = 38;
        var myoX = fmX + fmW * 0.27;
        var twoX = fmX + fmW * 0.73;

        // Connected curved energy conduit: Track A red collision -> Myopic red bar
        if (pOpen1 > 0.08) {
          ctx.save();
          ctx.globalAlpha = 0.45 * pOpen1;
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(xT5 + blkW + 6, blkY);
          ctx.quadraticCurveTo(498, blkY, myoX - colW * 0.5 - 2, bpsToY(pCollide > 0.1 ? 1.72 : 0.60));
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Myopic column: Segment 1 (0..1.15 bps) + Segment 2 (1.15..2.30 bps)
        var myoSeg1 = 1.15 * easeOutCubic(seg(p, 0.14, 0.26));
        var myoSeg2 = 1.15 * pCollide;
        var myoTot = myoSeg1 + myoSeg2;

        if (myoSeg1 > 0.01) {
          var y1Top = bpsToY(myoSeg1);
          ctx.save();
          ctx.fillStyle = 'rgba(239,83,80,0.58)';
          ctx.fillRect(myoX - colW * 0.5, y1Top, colW, (fmY + fmH) - y1Top);
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(myoX - colW * 0.5, y1Top, colW, (fmY + fmH) - y1Top);

          if (myoSeg2 > 0.01) {
            var y2Top = bpsToY(myoTot);
            ctx.fillStyle = 'rgba(220,38,38,0.88)';
            ctx.fillRect(myoX - colW * 0.5, y2Top, colW, y1Top - y2Top);
            ctx.strokeStyle = '#fca5a5';
            ctx.strokeRect(myoX - colW * 0.5, y2Top, colW, y1Top - y2Top);
          }

          drawTag(ctx, myoTot.toFixed(2), myoX, bpsToY(myoTot) - 11, {
            size: 11, color: '#fca5a5', mono: true, weight: 'bold', pill: true
          });
          ctx.restore();
        }

        // Connected golden conduits: Top-right w_{10d}=0.75 weight -> Lookahead column + Track B link
        if (pPull > 0.05) {
          ctx.save();
          ctx.globalAlpha = 0.55 * pPull;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(twoX, hwY + 66);
          ctx.lineTo(twoX, fmY - 22);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(xT3 + 54, trackBBase - 20);
          ctx.quadraticCurveTo(494, trackBBase - 20, 502, bpsToY(0.58));
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Lookahead column: smoothly rises ONLY to 1.15 bps in Beat 3
        var twoVal = 1.15 * easeOutCubic(seg(p, 0.70, 0.86));
        if (twoVal > 0.01) {
          var yTwoTop = bpsToY(twoVal);
          ctx.save();
          ctx.fillStyle = 'rgba(247,183,49,0.52)';
          ctx.fillRect(twoX - colW * 0.5, yTwoTop, colW, (fmY + fmH) - yTwoTop);
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(twoX - colW * 0.5, yTwoTop, colW, (fmY + fmH) - yTwoTop);

          drawTag(ctx, twoVal.toFixed(2), twoX, yTwoTop - 11, {
            size: 11, color: C.spot, mono: true, weight: 'bold', pill: true
          });
          ctx.restore();
        }

        // Physical Compression Bracket (-50%: 2.30 -> 1.15 bps) above Lookahead column
        if (pCompress > 0.02) {
          var yHi = bpsToY(2.30);
          var yLo = bpsToY(1.15);
          var yCur = lerp(yHi + 6, yLo - 28, pCompress);
          ctx.save();
          ctx.globalAlpha = pCompress;

          ctx.fillStyle = 'rgba(38,166,154,0.12)';
          ctx.fillRect(twoX - colW * 0.5, yHi, colW, yLo - yHi);
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = C.down;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(twoX - colW * 0.5, yHi, colW, yLo - yHi);
          ctx.setLineDash([]);

          ctx.strokeStyle = C.down;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(twoX, yHi + 6);
          ctx.lineTo(twoX, yCur);
          ctx.stroke();
          drawArrowHead(ctx, twoX, yHi + 6, twoX, yCur + 2, 6.5, C.down);

          if (pCompress > 0.45) {
            drawTag(ctx, '省 50%', twoX, (yHi + yLo - 20) * 0.5, {
              size: 10.5, color: C.down, align: 'center', weight: 'bold', pill: true
            });
          }
          ctx.restore();
        }

        cam.reset(ctx);
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
