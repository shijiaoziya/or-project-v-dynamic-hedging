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
    put: '#c084fc',
    ivory: '#f8fafc',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.34)'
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
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.pill) {
      var m = ctx.measureText(text);
      var pw = m.width + 10;
      var ph = (o.size || 11) + 6;
      var px = o.align === 'left' ? x - 4 : (o.align === 'right' ? x - pw + 4 : x - pw * 0.5);
      ctx.fillStyle = o.pillBg || C.pillBg;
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
    if (o.pill && typeof root.measureMath === 'function') {
      var met = root.measureMath(ctx, expr, o);
      var pw = met.width + 10;
      var ph = Math.max(16, (o.size || 12) + 6);
      var px = o.align === 'left' ? x - 4 : (o.align === 'right' ? x - pw + 4 : x - pw * 0.5);
      ctx.save();
      ctx.fillStyle = o.pillBg || C.pillBg;
      ctx.beginPath();
      ctx.roundRect(px, y - ph * 0.5, pw, ph, 4);
      ctx.fill();
      ctx.restore();
    }
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, o);
    } else {
      drawTag(ctx, expr.replace(/[$\\{}]/g, ''), x, y, o);
    }
  }

  function drawOpenAxes(ctx, x, y, w, h, yTicks, xLabels, opts) {
    var o = opts || {};
    ctx.save();
    // Horizontal gridlines
    ctx.lineWidth = 1;
    for (var i = 0; i < yTicks.length; i++) {
      var yt = yTicks[i];
      var py = y + (1 - yt.norm) * h;
      ctx.strokeStyle = yt.norm === 0 ? C.axis : C.grid;
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.stroke();
      drawTag(ctx, yt.label, x - 6, py, {
        size: 10, color: yt.color || C.muted, align: 'right', mono: true, weight: '600'
      });
    }
    // Left vertical axis spine
    ctx.strokeStyle = C.axis;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + h);
    ctx.stroke();

    // X-axis ticks & labels
    if (xLabels && xLabels.length) {
      var n = xLabels.length;
      for (var j = 0; j < n; j++) {
        var xl = xLabels[j];
        var px = x + xl.norm * w;
        ctx.strokeStyle = xl.highlight ? C.spot : C.axis;
        ctx.beginPath();
        ctx.moveTo(px, y + h);
        ctx.lineTo(px, y + h + 4);
        ctx.stroke();
        drawTag(ctx, xl.label, px, y + h + 13, {
          size: 10,
          color: xl.highlight ? C.spot : C.title,
          mono: true,
          weight: xl.highlight ? 'bold' : '600'
        });
      }
    }
    ctx.restore();
  }

  // 33 GBM TV candles across T-10..T=0 (3 bars/day; T-5 centered at idx=16)
  function buildTopCandles() {
    if (typeof root.genBrownianCandles === 'function') {
      return root.genBrownianCandles(33, {
        start: 3.012,
        targetRet: -0.013,
        vol: 0.0065,
        seed: 1205,
        shocks: [{ idx: 18, ret: -0.009 }, { idx: 26, ret: -0.008 }]
      });
    }
    var arr = [], s = 1205, p = 3.012;
    for (var i = 0; i < 33; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      var r = ((s / 4294967296) - 0.52) * 0.014;
      var o = p, c = p * (1 + r);
      var hi = Math.max(o, c) * 1.003, lo = Math.min(o, c) * 0.997;
      arr.push({ o: o, h: hi, l: lo, c: c });
      p = c;
    }
    return arr;
  }

  // P(tau) for tau = 10..0: P(tau) = 0.0465 * sqrt(tau / 10)
  function pVal(tau) {
    return 0.0465 * Math.sqrt(Math.max(0, tau) / 10);
  }

  root.SCENE_STUDIO['w-t5-rollover-reset'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var TOP_CANDLES = buildTopCandles();
    var minC = Infinity, maxC = -Infinity;
    for (var ci = 0; ci < TOP_CANDLES.length; ci++) {
      if (TOP_CANDLES[ci].l < minC) minC = TOP_CANDLES[ci].l;
      if (TOP_CANDLES[ci].h > maxC) maxC = TOP_CANDLES[ci].h;
    }
    var padC = (maxC - minC) * 0.10 || 0.01;
    var kMinP = minC - padC;
    var kMaxP = maxC + padC;
    var kMidP = (kMinP + kMaxP) * 0.5;

    var keyframes = [
      { p: 0.00, cx: 360, cy: 215, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 215, zoom: 1.0 }
    ];

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.340,
        text: '平值认沽期权的时间价值按剩余期限平方根衰减，即 $P(\\tau)\\propto\\sqrt{\\tau}$，临近到期时 $\\text{Theta}$ 损耗沿 $1/\\sqrt{\\tau}$ 陡峭放大，故将到期前 $5$ 日划入换月集合 $\\mathcal{R}$。'
      },
      {
        p0: 0.340, p1: 0.680,
        text: '在正常交易日（$t\\notin\\mathcal{R}$），系统沿用上期有效持仓 $x^{\\text{eff}}=x_{t-1}$；而进入换月日（$t\\in\\mathcal{R}$）时，近月合约在 $T\\text{-}5$ 强制清零重置为 $x^{\\text{eff}}=0$。'
      },
      {
        p0: 0.680, p1: 1.010,
        text: '近月清零的同时建仓次月平值新合约（$K_{\\text{new}}=S_t$），并从新仓位顶部显式扣除相应的换月平仓成本 $-c_t|x_{t-1}|$。'
      }
    ];

    var state = root.createStudioStage(el, {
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
        ctx.translate(ox + 30 * sc, oy + 5 * sc);
        ctx.scale(sc, sc);

        // Cinematic Impact FX envelope:
        // 1) T-5 rollover reset slam (p=0.46..0.60)
        // 2) Friction cap -c||u||_1 slice (p=0.76..0.88)
        var resetShock = (p >= 0.46 && p <= 0.60) ? Math.sin(seg(p, 0.46, 0.60) * Math.PI) : 0;
        var fricShock = (p >= 0.76 && p <= 0.88) ? 0.65 * Math.sin(seg(p, 0.76, 0.88) * Math.PI) : 0;
        var shakeImpulse = Math.max(resetShock, fricShock);
        var shake = (typeof root.applyImpactShake === 'function' && shakeImpulse > 0.01)
          ? root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 3.4, freq: 44 })
          : null;

        // =====================================================================
        // TOP PANE: TV K-Line Strip + P(tau) Theta Cliff (T-10 -> T-5 -> T=0)
        // =====================================================================
        var topX = 56, topW = 628;
        var kY = 26, kH = 66;
        var pY = 100, pH = 80;
        var stepX = topW / 11;

        function idxToX(idx) {
          return topX + (idx + 0.5) * stepX;
        }
        function pToY(val) {
          return pY + pH - (val / 0.055) * pH;
        }

        // Top pane micro-headers
        drawTag(ctx, '510050 K线', topX, 14, { size: 11, color: C.title, align: 'left' });
        drawMathSafe(ctx, 'P(\\tau) \\propto \\sqrt{\\tau}', topX + topW * 0.48, 14, {
          size: 12, color: C.put, align: 'center'
        });
        drawTag(ctx, 'Theta 悬崖', idxToX(8), 14, { size: 11, color: C.up, align: 'center' });

        // T-5..T=0 danger zone backdrop across both top sub-bands
        var xT5 = idxToX(5);
        var xT0 = topX + topW;
        if (xT0 - xT5 > 0.5 && (pY + pH) - kY > 0.5) {
          ctx.save();
          ctx.fillStyle = 'rgba(239,83,80,0.10)';
          ctx.fillRect(xT5, kY, xT0 - xT5, (pY + pH) - kY);
          ctx.restore();
        }

        // K-line sub-band axes & tight 33-bar GBM candles
        drawOpenAxes(ctx, topX, kY, topW, kH, [
          { norm: 0.0, label: kMinP.toFixed(2) },
          { norm: 0.5, label: kMidP.toFixed(2) },
          { norm: 1.0, label: kMaxP.toFixed(2) }
        ], null);

        root.drawTVCandles(ctx, TOP_CANDLES, topX, kY, topW, kH, {
          minPrice: kMinP,
          maxPrice: kMaxP,
          gridLines: 0,
          highlightIdx: [15, 16, 17],
          highlightColor: 'rgba(247,183,49,0.16)'
        });

        // P(tau) sub-band axes
        var topXTicks = [];
        for (var ti = 0; ti < 11; ti += 1) {
          if (ti % 2 === 0 || ti === 5) {
            topXTicks.push({
              norm: (ti + 0.5) / 11,
              label: ti === 10 ? 'T=0' : 'T-' + (10 - ti),
              highlight: ti === 5
            });
          }
        }
        drawOpenAxes(ctx, topX, pY, topW, pH, [
          { norm: 0.0, label: '0.00' },
          { norm: 0.454, label: '0.025' },
          { norm: 0.909, label: '0.050' }
        ], topXTicks);

        // T-5 vertical dashed line
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xT5, kY);
        ctx.lineTo(xT5, pY + pH);
        ctx.stroke();
        ctx.restore();

        // Draw P(tau) decay curve (smooth 60-step sampling)
        ctx.save();
        ctx.strokeStyle = C.put;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (var s = 0; s <= 60; s++) {
          var frac = s / 60;
          var idxF = frac * 10;
          var tau = 10 - idxF;
          var cx = idxToX(idxF);
          var cy = pToY(pVal(tau));
          if (s === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        }
        ctx.stroke();
        ctx.restore();

        // Animated cursor sliding toward T-5 (Beat 1) and continuing into T=0
        var cursorIdx = p < 0.34
          ? lerp(0, 5, easeInOutCubic(seg(p, 0.02, 0.32)))
          : lerp(5, 9.5, easeOutCubic(seg(p, 0.34, 0.92)));
        var curX = idxToX(cursorIdx);
        var curTau = 10 - cursorIdx;
        var curY = pToY(pVal(curTau));

        ctx.save();
        ctx.strokeStyle = 'rgba(248,250,252,0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(curX, kY);
        ctx.lineTo(curX, pY + pH);
        ctx.stroke();

        // Glowing dot on P(tau)
        ctx.fillStyle = cursorIdx >= 4.9 ? C.spot : C.put;
        ctx.beginPath();
        ctx.arc(curX, curY, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        // =====================================================================
        // BOTTOM PANES: Aligned T-7 .. T-4 (Left: r_j=0 vs Right: r_j=1)
        // =====================================================================
        var bY = 248, bH = 144;
        var panW = 290;
        var leftX = 56, rightX = 394;
        var slotW = panW / 4;
        var bDays = [
          { norm: 0.125, label: 'T-7', highlight: false },
          { norm: 0.375, label: 'T-6', highlight: false },
          { norm: 0.625, label: 'T-5', highlight: true },
          { norm: 0.875, label: 'T-4', highlight: false }
        ];
        var bYTicks = [
          { norm: 0.0, label: '0' },
          { norm: 0.5, label: '0.5' },
          { norm: 1.0, label: '1.0' }
        ];

        // --- BOTTOM-LEFT: 正常交易日 t \notin R ---
        drawTag(ctx, '正常交易日', leftX, 224, { size: 11, color: C.down, align: 'left' });
        drawMathSafe(ctx, 't \\notin \\mathcal{R}', leftX + 64, 224, { size: 12, color: C.down, align: 'left' });
        drawOpenAxes(ctx, leftX, bY, panW, bH, bYTicks, bDays);

        // T-5 subtle reference line on left
        var lT5X = leftX + 2.5 * slotW;
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.beginPath();
        ctx.moveTo(lT5X, bY);
        ctx.lineTo(lT5X, bY + bH);
        ctx.stroke();
        ctx.restore();

        // Smooth glide across T-7..T-4
        var pGlide = easeInOutCubic(seg(p, 0.26, 0.56));
        var barW = 22;
        var fullBarH = bH * 0.72;
        var barBaseY = bY + bH;
        var barTopY = barBaseY - fullBarH;

        // Static baseline bars at T-7, T-6 (visible from t=0)
        for (var li = 0; li < 2; li++) {
          var lbx = leftX + (li + 0.5) * slotW - barW * 0.5;
          ctx.fillStyle = 'rgba(56,189,248,0.28)';
          ctx.fillRect(lbx, barTopY, barW, fullBarH);
          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(lbx, barTopY, barW, fullBarH);
        }

        // Gliding position token from T-6 (slot 1) across T-5 (slot 2) to T-4 (slot 3)
        var tokenSlot = lerp(1.0, 3.0, pGlide);
        var tokenX = leftX + (tokenSlot + 0.5) * slotW;

        // Trail bars appearing as token passes T-5 and T-4
        if (tokenSlot > 1.8) {
          var a5 = clamp01((tokenSlot - 1.8) / 0.4);
          ctx.save();
          ctx.globalAlpha = a5;
          ctx.fillStyle = 'rgba(38,166,154,0.28)';
          ctx.fillRect(leftX + 2.5 * slotW - barW * 0.5, barTopY, barW, fullBarH);
          ctx.strokeStyle = C.down;
          ctx.strokeRect(leftX + 2.5 * slotW - barW * 0.5, barTopY, barW, fullBarH);
          ctx.restore();
        }
        if (tokenSlot > 2.75) {
          var a4 = clamp01((tokenSlot - 2.75) / 0.25);
          ctx.save();
          ctx.globalAlpha = a4;
          ctx.fillStyle = 'rgba(38,166,154,0.28)';
          ctx.fillRect(leftX + 3.5 * slotW - barW * 0.5, barTopY, barW, fullBarH);
          ctx.strokeStyle = C.down;
          ctx.strokeRect(leftX + 3.5 * slotW - barW * 0.5, barTopY, barW, fullBarH);
          ctx.restore();
        }

        // Smooth horizontal glide line + glowing token
        ctx.save();
        ctx.strokeStyle = C.down;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(leftX + 1.5 * slotW, barTopY - 10);
        ctx.lineTo(tokenX, barTopY - 10);
        ctx.stroke();

        ctx.fillStyle = C.down;
        ctx.beginPath();
        ctx.arc(tokenX, barTopY - 10, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        if (pGlide > 0.35) {
          var lMsgA = easeOutCubic(seg(p, 0.36, 0.48));
          ctx.save();
          ctx.globalAlpha = lMsgA;
          drawMathSafe(ctx, 'x^{\\text{eff}} = x_{t-1}', leftX + 2.1 * slotW, bY + 14, {
            size: 12, color: C.ivory, align: 'center', pill: true
          });
          ctx.restore();
        }

        // --- BOTTOM-RIGHT: 强制换月日 t \in R ---
        drawTag(ctx, '强制换月日', rightX, 224, { size: 11, color: C.spot, align: 'left' });
        drawMathSafe(ctx, 't \\in \\mathcal{R}', rightX + 64, 224, { size: 12, color: C.spot, align: 'left' });
        drawOpenAxes(ctx, rightX, bY, panW, bH, bYTicks, bDays);

        var rT5X = rightX + 2.5 * slotW;
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(rT5X, bY);
        ctx.lineTo(rT5X, bY + bH);
        ctx.stroke();
        ctx.restore();

        // Glowing vertical trigger pulse from upper T-5 cursor -> r_j=1 reset explosion
        if (p >= 0.30 && p <= 0.62) {
          var pPulse = seg(p, 0.30, 0.50);
          var pulseAlpha = easeOutCubic(seg(p, 0.30, 0.35)) * (1 - seg(p, 0.52, 0.62));
          ctx.save();
          ctx.globalAlpha = pulseAlpha;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.2;
          ctx.shadowColor = C.spot;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.moveTo(xT5, pY + pH);
          ctx.lineTo(xT5, 204);
          ctx.lineTo(rT5X, 204);
          ctx.lineTo(rT5X, bY + bH * clamp01(pPulse));
          ctx.stroke();

          var headY = pPulse < 0.35
            ? lerp(pY + pH, 204, pPulse / 0.35)
            : (pPulse < 0.65 ? 204 : lerp(204, bY + bH, (pPulse - 0.65) / 0.35));
          var headX = pPulse < 0.35
            ? xT5
            : (pPulse < 0.65 ? lerp(xT5, rT5X, (pPulse - 0.35) / 0.30) : rT5X);
          ctx.fillStyle = C.ivory;
          ctx.beginPath();
          ctx.arc(headX, headY, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Reset shockwave ring + Impact Flash at r_j=1 T-5 base
        if (p >= 0.46 && p <= 0.68) {
          var pBurst = easeOutCubic(seg(p, 0.46, 0.68));
          ctx.save();
          ctx.globalAlpha = (1 - pBurst) * 0.85;
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(rT5X, bY + bH, 6 + 26 * pBurst, Math.PI, 0);
          ctx.stroke();
          ctx.restore();

          if (typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, rT5X, bY + bH, 38, seg(p, 0.46, 0.66), {
              color: C.spot,
              sparks: 8
            });
          }
        }

        // T-7, T-6 old position bars (purple, visible from t=0)
        for (var ri = 0; ri < 2; ri++) {
          var rbx = rightX + (ri + 0.5) * slotW - barW * 0.5;
          ctx.fillStyle = 'rgba(192,132,252,0.28)';
          ctx.fillRect(rbx, barTopY, barW, fullBarH);
          ctx.strokeStyle = C.put;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(rbx, barTopY, barW, fullBarH);
        }

        // Staggered Beat 1 (0.48..0.64): Old bar at T-5 physically drops vertically to 0
        var pDrop = easeInOutCubic(seg(p, 0.48, 0.64));
        var oldT5H = fullBarH * (1 - pDrop);
        var oldT5X = rT5X - barW * 0.5;
        if (oldT5H > 1) {
          ctx.save();
          ctx.fillStyle = 'rgba(192,132,252,0.32)';
          ctx.fillRect(oldT5X, barBaseY - oldT5H, barW, oldT5H);
          ctx.strokeStyle = C.put;
          ctx.lineWidth = 1.3;
          ctx.strokeRect(oldT5X, barBaseY - oldT5H, barW, oldT5H);
          ctx.restore();
        }

        // Vertical drop arrow + x^eff = 0
        if (p >= 0.48 && p < 0.78) {
          var dropArrowA = easeOutCubic(seg(p, 0.48, 0.55)) * (1 - seg(p, 0.72, 0.78));
          ctx.save();
          ctx.globalAlpha = dropArrowA;
          ctx.strokeStyle = C.put;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(rT5X, barTopY + 6);
          ctx.lineTo(rT5X, barBaseY - 8);
          ctx.lineTo(rT5X - 5, barBaseY - 15);
          ctx.moveTo(rT5X, barBaseY - 8);
          ctx.lineTo(rT5X + 5, barBaseY - 15);
          ctx.stroke();
          ctx.restore();
        }

        if (pDrop > 0.65 && p < 0.80) {
          var zeroA = easeOutCubic(seg(p, 0.58, 0.66)) * (1 - seg(p, 0.72, 0.80));
          ctx.save();
          ctx.globalAlpha = zeroA;
          drawMathSafe(ctx, 'x^{\\text{eff}} = 0', rightX + 1.55 * slotW, bY + 14, {
            size: 12, color: C.put, align: 'center', pill: true
          });
          ctx.restore();
        }

        // Staggered Beat 3 (0.70..0.94): New next-month gold bar u^+ (K=S_t) grows upward,
        // with crimson friction cap -c||u||_1 sliced off the TOP of the rebuilt T-5 bar (inside [0, 1.0])
        var pGrow = easeOutCubic(seg(p, 0.70, 0.86));
        var pFric = easeOutCubic(seg(p, 0.76, 0.90));
        if (pGrow > 0.01) {
          var capH = 14 * pFric;
          var newH = Math.max(0, fullBarH * pGrow - capH);
          ctx.save();
          if (barW > 0.5 && newH > 0.5) {
            ctx.fillStyle = 'rgba(247,183,49,0.34)';
            ctx.fillRect(oldT5X, barBaseY - newH, barW, newH);
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(oldT5X, barBaseY - newH, barW, newH);
          }

          // Glowing crimson friction cap sliced off top of T-5 bar (inside bY..bY+bH)
          if (pFric > 0.02 && capH > 0.5 && barW > 0.5) {
            var capY = barBaseY - fullBarH * pGrow - 4 * pFric;
            ctx.fillStyle = 'rgba(239,83,80,0.52)';
            ctx.fillRect(oldT5X, capY, barW, capH);
            ctx.strokeStyle = C.up;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(oldT5X, capY, barW, capH);

            // Clean leader line from crimson cap to -c||u||_1 label inside top-left of pane
            var lblX = rT5X - 18;
            var lblY = barTopY - 14;
            ctx.strokeStyle = C.up;
            ctx.lineWidth = 1.1;
            ctx.setLineDash([2, 2]);
            ctx.beginPath();
            ctx.moveTo(oldT5X, capY + capH * 0.5);
            ctx.lineTo(lblX + 4, lblY);
            ctx.stroke();
            ctx.setLineDash([]);

            drawMathSafe(ctx, '-c_t |x_{t-1}|', lblX, lblY, {
              size: 11, color: C.up, align: 'right', pill: true
            });

            if (p >= 0.76 && p <= 0.90 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, rT5X, capY + capH * 0.5, 28, seg(p, 0.76, 0.90), {
                color: C.up,
                sparks: 6
              });
            }
          }

          // Also carry forward to T-4
          var pT4 = easeOutCubic(seg(p, 0.82, 0.94));
          if (pT4 > 0.01) {
            var t4X = rightX + 3.5 * slotW - barW * 0.5;
            var t4H = (fullBarH - 14 * pFric) * pT4;
            if (barW > 0.5 && t4H > 0.5) {
              ctx.fillStyle = 'rgba(247,183,49,0.26)';
              ctx.fillRect(t4X, barBaseY - t4H, barW, t4H);
              ctx.strokeStyle = C.spot;
              ctx.lineWidth = 1.4;
              ctx.strokeRect(t4X, barBaseY - t4H, barW, t4H);
            }
          }

          if (pGrow > 0.55) {
            ctx.globalAlpha = easeOutCubic(seg(p, 0.78, 0.88));
            drawMathSafe(ctx, '\\text{新合约建仓}\\,(K_{\\text{new}}=S_t)', rightX + panW, barTopY - 14, {
              size: 11, color: C.spot, align: 'right', pill: true
            });
          }
          ctx.restore();
        }

        if (shake) shake.restore(ctx);
        ctx.restore();

        if (typeof root.drawVignettePulse === 'function') {
          if (resetShock > 0.01) {
            root.drawVignettePulse(ctx, w, h, resetShock * 0.75, C.spot);
          } else if (fricShock > 0.01) {
            root.drawVignettePulse(ctx, w, h, fricShock * 0.75, C.up);
          }
        }
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
