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
    up: '#ef5350',
    down: '#26a69a',
    bleed: '#f87171',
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
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 11.5) + 'px ' + (o.mono ? MONO : SANS);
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

  function drawBackdropPill(ctx, x, y, w, h, radius, alpha) {
    var r = radius || 4;
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= alpha;
    ctx.fillStyle = C.pillBg;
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
    ctx.fill();
    ctx.restore();
  }

  // 36-day 510050 TV K-line strip breathing naturally around 3.000 inside [2.9970, 3.0032]
  // with |c - o| >= 0.0005 on every bar and l > F_t(i) strictly (ZERO contango, ZERO flat dashes).
  function getSpotCandles() {
    var raw;
    if (typeof root.genBrownianCandles === 'function') {
      raw = root.genBrownianCandles(36, {
        start: 3.0000,
        end: 3.0008,
        vol: 0.00045,
        seed: 510050
      });
    } else {
      raw = [];
      var prev = 3.0000;
      for (var i = 0; i < 36; i++) {
        var cl = 3.0002 + Math.sin(i * 1.7) * 0.0014;
        raw.push({
          o: prev,
          h: Math.max(prev, cl) + 0.0006,
          l: Math.min(prev, cl) - 0.0006,
          c: cl
        });
        prev = cl;
      }
    }
    var out = [];
    for (var j = 0; j < raw.length; j++) {
      var k = raw[j];
      var fBar = 2.9895 + (j / 35) * (3.0000 - 2.9895);
      var floorJ = Math.max(2.9970, fBar + 0.0008);
      var ceilJ = 3.0034;

      var o = Math.max(floorJ + 0.0003, Math.min(ceilJ - 0.0003, k.o));
      var c = Math.max(floorJ + 0.0003, Math.min(ceilJ - 0.0003, k.c));

      if (Math.abs(c - o) < 0.0005) {
        var dir = (j % 2 === 0) ? 1 : -1;
        if (dir > 0 && o + 0.00055 <= ceilJ - 0.0002) {
          c = o + 0.00055;
        } else if (dir < 0 && o - 0.00055 >= floorJ + 0.0002) {
          c = o - 0.00055;
        } else {
          c = (o > (floorJ + ceilJ) * 0.5) ? o - 0.00055 : o + 0.00055;
        }
      }

      var h = Math.min(ceilJ, Math.max(o, c) + 0.0003 + Math.abs(k.h - Math.max(k.o, k.c)) * 0.5);
      var l = Math.max(floorJ, Math.min(o, c) - 0.0003 - Math.abs(Math.min(k.o, k.c) - k.l) * 0.5);
      out.push({ o: o, h: h, l: l, c: c });
    }
    return out;
  }

  var SPOT_CANDLES = null;

  // 12 monthly roll-bleed steps (12 x 0.35% = -4.20% annual inside [-3%, -5%])
  var MONTH_DROPS = [
    0.35, 0.35, 0.35, 0.35, 0.35, 0.35,
    0.35, 0.35, 0.35, 0.35, 0.35, 0.35
  ];

  root.SCENE_STUDIO['w-backwardation-bleed'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var spotCandles = SPOT_CANDLES || (SPOT_CANDLES = getSpotCandles());

    var keyframes = [
      { p: 0.00, cx: 360, cy: 205, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 205, zoom: 1.0 }
    ];

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.340,
        text: '按无套利理论，期货价格 $F=Se^{r\\tau}$ 本应略高于现货 $3.00$；但 A 股融券受限且套保空单集中，使 $\\mathrm{IH}$ 期货长期在 $2.9895$ 附近贴水 $-0.35\\%$。'
      },
      {
        p0: 0.340, p1: 0.680,
        text: '随着合约临近交割，基差逐步向现货价格 $3.00$ 收敛，空头被迫以更高价格买入平仓，单月就会承受 $-0.35\\%$（约 $-35$ 万元）的确定性贴水损耗。'
      },
      {
        p0: 0.680, p1: 1.010,
        text: '如果连续 $12$ 个月持续移仓展期，单月 $-0.35\\%$ 的收敛损耗就会逐月叠加，累计形成 $-4.2\\%$（通常为 $-3\\%$ 至 $-5\\%$）的年化展期失血。'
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
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Transition between Act 1 (Single Contract) and Act 2 (12-Month Rollover Chain)
        var pDock = seg(p, 0.54, 0.66);
        var act1From = { x: 64, y: 38, w: 676, h: 344 };
        var act1To   = { x: 64, y: 26, w: 132, h: 74 };
        var fullA = 1 - easeInOutCubic(pDock);
        // Fade out all Act 1 text/axis labels BEFORE docking starts
        var textA = 1 - easeOutCubic(seg(p, 0.48, 0.54));

        function drawAct1(c2d, rect) {
          var minP = 2.987;
          var maxP = 3.007;
          function x1(u) { return rect.x + u * rect.w; }
          function y1(val) {
            return rect.y + rect.h - ((val - minP) / (maxP - minP)) * rect.h;
          }

          // Top header micro-tags (Act 1 only; fade out before docking)
          if (textA > 0.02) {
            drawTag(c2d, '510050', rect.x + 4, rect.y - 12, {
              size: 11.5, color: C.spot, align: 'left', mono: true, alpha: textA
            });
            drawTag(c2d, '现货 3.00', rect.x + 60, rect.y - 12, {
              size: 11, color: C.title, align: 'left', alpha: textA
            });
          }

          // Y-axis ticks & horizontal grid (fade out before docking)
          if (textA > 0.02) {
            var yTicks1 = [2.988, 2.990, 2.995, 3.000, 3.005];
            for (var i = 0; i < yTicks1.length; i++) {
              var pv = yTicks1[i];
              var gy = y1(pv);
              c2d.save();
              c2d.globalAlpha *= textA;
              c2d.strokeStyle = Math.abs(pv - 3.00) < 1e-4 ? 'rgba(247,183,49,0.28)' : C.grid;
              c2d.lineWidth = Math.abs(pv - 3.00) < 1e-4 ? 1.2 : 1;
              c2d.beginPath();
              c2d.moveTo(rect.x, gy);
              c2d.lineTo(rect.x + rect.w, gy);
              c2d.stroke();
              c2d.restore();

              drawTag(c2d, pv.toFixed(3), rect.x - 6, gy, {
                size: 9.5,
                color: Math.abs(pv - 3.00) < 1e-4 ? C.spot : C.muted,
                align: 'right',
                mono: true,
                alpha: textA
              });
            }
          }

          // L-frame axes
          c2d.save();
          c2d.strokeStyle = C.axis;
          c2d.lineWidth = 1.1;
          c2d.beginPath();
          c2d.moveTo(rect.x, rect.y);
          c2d.lineTo(rect.x, rect.y + rect.h);
          c2d.lineTo(rect.x + rect.w, rect.y + rect.h);
          c2d.stroke();
          c2d.restore();

          if (textA > 0.02) {
            drawMathSafe(c2d, 't=0', rect.x + 4, rect.y + rect.h + 14, {
              size: 10.5, color: C.muted, align: 'left', alpha: textA
            });
            drawTag(c2d, '到期', rect.x + rect.w - 16, rect.y + rect.h + 14, {
              size: 10.5, color: C.muted, align: 'right', alpha: textA
            });
            drawMathSafe(c2d, 'T', rect.x + rect.w - 2, rect.y + rect.h + 14, {
              size: 10.5, color: C.ivory, align: 'right', alpha: textA
            });
          }

          // 510050 TV K-Lines (tightly clamped in [2.993, 3.007], visible from t=0)
          var kProg = lerp(0.25, 1.0, easeOutCubic(seg(p, 0.00, 0.22)));
          var visCount = Math.max(6, Math.round(spotCandles.length * kProg));
          var subCandles = spotCandles.slice(0, visCount);
          var candleDrawW = rect.w * (visCount / spotCandles.length);
          if (typeof root.drawTVCandles === 'function') {
            root.drawTVCandles(c2d, subCandles, rect.x, rect.y, candleDrawW, rect.h, {
              minPrice: minP,
              maxPrice: maxP,
              gridLines: 0,
              upColor: 'rgba(239,83,80,0.72)',
              downColor: 'rgba(38,166,154,0.72)',
              alpha: lerp(0.55, 1.0, fullA)
            });
          }

          // Spot reference line at 3.00
          c2d.save();
          c2d.strokeStyle = C.spot;
          c2d.lineWidth = lerp(1.4, 2.0, fullA);
          c2d.setLineDash([5, 4]);
          c2d.beginPath();
          c2d.moveTo(rect.x, y1(3.00));
          c2d.lineTo(rect.x + rect.w, y1(3.00));
          c2d.stroke();
          c2d.restore();

          // Theoretical F = S e^{r\tau} dashed curve + 3 downward pressure pointers (Act 1)
          if (textA > 0.02) {
            var theoAlpha = lerp(0.45, 1.0, easeOutCubic(seg(p, 0.03, 0.20))) * textA;
            c2d.save();
            c2d.globalAlpha *= theoAlpha;
            c2d.strokeStyle = 'rgba(226,232,240,0.55)';
            c2d.lineWidth = 1.5;
            c2d.setLineDash([4, 4]);
            c2d.beginPath();
            c2d.moveTo(x1(0), y1(3.0055));
            c2d.lineTo(x1(1), y1(3.000));
            c2d.stroke();
            c2d.restore();

            drawMathSafe(c2d, 'F = S e^{r\\tau}', x1(0.06), y1(3.0062), {
              size: 11.5, color: C.text, align: 'left', alpha: theoAlpha
            });

            var causeXs = [0.28, 0.48, 0.68];
            for (var cIdx = 0; cIdx < 3; cIdx++) {
              var cu = causeXs[cIdx];
              var cxPos = x1(cu);
              var fTheoY = y1(lerp(3.0055, 3.000, cu));
              var arrowBotY = fTheoY + 22;
              c2d.save();
              c2d.globalAlpha *= theoAlpha * 0.78;
              c2d.strokeStyle = 'rgba(148,163,184,0.52)';
              c2d.lineWidth = 1.2;
              c2d.beginPath();
              c2d.moveTo(cxPos, fTheoY + 3);
              c2d.lineTo(cxPos, arrowBotY);
              c2d.stroke();
              c2d.beginPath();
              c2d.moveTo(cxPos - 3, arrowBotY - 4);
              c2d.lineTo(cxPos, arrowBotY);
              c2d.lineTo(cxPos + 3, arrowBotY - 4);
              c2d.stroke();
              c2d.restore();
            }

            // Discount caliper at t=0 (3.000 vs 2.9895)
            c2d.save();
            c2d.globalAlpha *= textA;
            c2d.strokeStyle = C.down;
            c2d.lineWidth = 1.6;
            c2d.beginPath();
            c2d.moveTo(x1(0.015) - 4, y1(3.000));
            c2d.lineTo(x1(0.015), y1(3.000));
            c2d.lineTo(x1(0.015), y1(2.9895));
            c2d.lineTo(x1(0.015) - 4, y1(2.9895));
            c2d.stroke();
            c2d.restore();

            drawBackdropPill(c2d, x1(0.025), y1(2.9948) - 9, 88, 18, 4, textA);
            drawTag(c2d, '贴水', x1(0.032), y1(2.9948), {
              size: 11, color: C.down, align: 'left', alpha: textA
            });
            drawMathSafe(c2d, '-0.35\\%', x1(0.072), y1(2.9948), {
              size: 11, color: C.down, align: 'left', alpha: textA
            });
          }

          // Futures convergence curve: F_0 = 2.9895 -> 3.000 at T
          var pConv = easeInOutCubic(seg(p, 0.34, 0.50));
          var curU = Math.max(0.02, pConv);
          var curF = lerp(2.9895, 3.000, pConv);

          // Shaded bleed wedge between Spot 3.00 and Futures curve
          if (pConv > 0.01) {
            c2d.save();
            c2d.fillStyle = 'rgba(239, 83, 80, 0.20)';
            c2d.beginPath();
            c2d.moveTo(x1(0), y1(3.000));
            c2d.lineTo(x1(curU), y1(3.000));
            c2d.lineTo(x1(curU), y1(curF));
            c2d.lineTo(x1(0), y1(2.9895));
            c2d.closePath();
            c2d.fill();
            c2d.restore();
          }

          // Cyan futures line
          c2d.save();
          c2d.strokeStyle = C.fut;
          c2d.lineWidth = lerp(2.0, 2.8, fullA);
          c2d.beginPath();
          c2d.moveTo(x1(0), y1(2.9895));
          c2d.lineTo(x1(curU), y1(curF));
          c2d.stroke();
          c2d.restore();

          // F_0 dot
          c2d.fillStyle = C.fut;
          c2d.beginPath();
          c2d.arc(x1(0), y1(2.9895), lerp(2.8, 4.4, fullA), 0, Math.PI * 2);
          c2d.fill();

          if (textA > 0.02) {
            drawBackdropPill(c2d, x1(0.02), y1(2.9895) + 6, 146, 19, 4, textA);
            drawTag(c2d, 'F0 = 2.9895', x1(0.028), y1(2.9895) + 15.5, {
              size: 10.5, color: C.fut, align: 'left', mono: true, alpha: textA
            });
            drawTag(c2d, '卖 2.9895', x1(0.152), y1(2.9895) + 15.5, {
              size: 10, color: C.text, align: 'left', alpha: textA
            });
          }

          // Moving convergence head dot
          if (pConv > 0.01) {
            c2d.fillStyle = pConv > 0.94 ? C.up : C.fut;
            c2d.beginPath();
            c2d.arc(x1(curU), y1(curF), lerp(2.8, 4.5, fullA), 0, Math.PI * 2);
            c2d.fill();
          }

          // Impact flash at expiry T (p = 0.44..0.52)
          if (textA > 0.05 && p >= 0.43 && p <= 0.50 && typeof root.drawImpactFlash === 'function') {
            var impP = seg(p, 0.44, 0.50);
            root.drawImpactFlash(c2d, x1(1), y1(3.000), 22, impP, {
              color: C.up, sparks: 6
            });
          }

          // Expiry forced buyback label lifted cleanly above right-hand K-lines
          if (textA > 0.02 && pConv > 0.85) {
            var endA = seg(pConv, 0.85, 1.0) * textA;
            var buyLabelY = y1(3.0056);
            c2d.save();
            c2d.globalAlpha *= endA * 0.7;
            c2d.strokeStyle = C.up;
            c2d.lineWidth = 1;
            c2d.setLineDash([2, 2]);
            c2d.beginPath();
            c2d.moveTo(x1(0.995), buyLabelY + 9);
            c2d.lineTo(x1(0.995), y1(3.000) - 5);
            c2d.stroke();
            c2d.restore();
            drawBackdropPill(c2d, x1(0.875), buyLabelY - 9, 74, 17, 4, endA);
            drawTag(c2d, '迫买 3.00', x1(0.985), buyLabelY, {
              size: 10.5, color: C.up, align: 'right', alpha: endA
            });
          }

          if (textA > 0.02 && pConv > 0.35) {
            var gapA = easeOutCubic(seg(pConv, 0.35, 0.72)) * textA;
            var gapY = y1(2.9895);
            c2d.save();
            c2d.globalAlpha *= gapA * 0.65;
            c2d.strokeStyle = C.bleed;
            c2d.lineWidth = 1;
            c2d.setLineDash([2, 2]);
            c2d.beginPath();
            c2d.moveTo(x1(0.46), y1(2.997));
            c2d.lineTo(x1(0.54), gapY - 8);
            c2d.stroke();
            c2d.restore();
            drawBackdropPill(c2d, x1(0.48), gapY - 8, 128, 18, 4, gapA);
            drawMathSafe(c2d, '-0.35\\%\\;(-35\\text{万})', x1(0.58), gapY, {
              size: 11, color: C.bleed, align: 'center', alpha: gapA
            });
          }

          // Docked badge in Act 2
          if (pDock > 0.75) {
            var dockA = seg(pDock, 0.75, 1.0);
            drawTag(c2d, '×12月', rect.x + rect.w + 18, rect.y + rect.h * 0.5, {
              size: 11, color: C.fut, align: 'left', alpha: dockA
            });
          }
        }

        if (typeof root.tweenTransform === 'function') {
          root.tweenTransform(ctx, pDock, act1From, act1To, drawAct1);
        } else {
          drawAct1(ctx, pDock < 0.5 ? act1From : act1To);
        }

        // ---------------------------------------------------------------------
        // Act 2 (p = 0.52..1.00): 12-Month Rollover Chain & Bleed Staircase
        // ---------------------------------------------------------------------
        var act2A = easeOutCubic(seg(p, 0.52, 0.64));
        if (act2A > 0.01) {
          var P2 = { x: 64, y: 134, w: 676, h: 256 };
          var minPct = -5.2;
          var maxPct = 0.4;

          function y2(pct) {
            return P2.y + P2.h - ((pct - minPct) / (maxPct - minPct)) * P2.h;
          }

          ctx.save();
          ctx.globalAlpha *= act2A;

          // Connector arrow from docked single-contract wedge to Month 1
          ctx.save();
          ctx.strokeStyle = 'rgba(56,189,248,0.45)';
          ctx.lineWidth = 1.3;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(act1To.x + act1To.w * 0.5, act1To.y + act1To.h + 4);
          ctx.lineTo(P2.x + 12, P2.y - 2);
          ctx.stroke();
          ctx.restore();

          // Target annual bleed band (-3% to -5%)
          var bandTop = y2(-3.0);
          var bandBot = y2(-5.0);
          if (P2.w > 0.5 && bandBot - bandTop > 0.5) {
            ctx.fillStyle = 'rgba(239, 83, 80, 0.08)';
            ctx.fillRect(P2.x, bandTop, P2.w, bandBot - bandTop);
          }

          // Y-axis ticks for Pane 2
          var yTicks2 = [0, -1, -2, -3, -4, -5];
          for (var j = 0; j < yTicks2.length; j++) {
            var pct = yTicks2[j];
            var gy2 = y2(pct);
            ctx.strokeStyle = pct === 0 ? 'rgba(226,232,240,0.28)' : C.grid;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(P2.x, gy2);
            ctx.lineTo(P2.x + P2.w, gy2);
            ctx.stroke();

            drawTag(ctx, pct + '%', P2.x - 6, gy2, {
              size: 10,
              color: (pct <= -3) ? C.bleed : C.muted,
              align: 'right',
              mono: true
            });
          }

          // Pane 2 axes
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(P2.x, P2.y);
          ctx.lineTo(P2.x, P2.y + P2.h);
          ctx.lineTo(P2.x + P2.w, P2.y + P2.h);
          ctx.stroke();

          // Month 1..12 X-axis ticks
          var mStep = P2.w / 12;
          for (var m = 0; m < 12; m++) {
            var mx = P2.x + m * mStep;
            if (m > 0) {
              ctx.strokeStyle = 'rgba(148,163,184,0.08)';
              ctx.beginPath();
              ctx.moveTo(mx, P2.y);
              ctx.lineTo(mx, P2.y + P2.h);
              ctx.stroke();
            }
            drawTag(ctx, (m + 1) + '月', mx + mStep * 0.5, P2.y + P2.h + 14, {
              size: 10, color: C.muted
            });
          }

          // Animate 12-month rollover sawtooth & cumulative bleed staircase
          var rollProg = seg(p, 0.66, 0.96);
          var activeMonthsF = rollProg * 12;

          var cumBleed = 0;
          var stairPts = [{ x: P2.x, y: y2(0) }];
          var sawPts = [];

          for (var k = 0; k < 12; k++) {
            if (k >= activeMonthsF) break;
            var mFrac = clamp01(activeMonthsF - k);
            var drop = MONTH_DROPS[k];
            var xStart = P2.x + k * mStep;
            var xRoll = xStart + mStep * 0.16;
            var xEnd = xStart + mStep * mFrac;

            // Cyan monthly -0.35% roll-convergence sawtooth ramp
            var sawDropY = y2(-drop);
            var sawZeroY = y2(0);
            sawPts.push({ x: xStart, y: sawZeroY, move: true });
            sawPts.push({ x: xStart + 1.5, y: sawDropY, move: false });
            if (mFrac > 0.16) {
              var convPct = lerp(-drop, 0, clamp01((mFrac - 0.16) / 0.84));
              sawPts.push({ x: xEnd, y: y2(convPct), move: false });
            }

            // Cumulative equity-bleed staircase
            var nextCum = cumBleed - drop;
            stairPts.push({ x: xStart + 1.5, y: y2(cumBleed) });
            stairPts.push({ x: Math.min(xEnd, xRoll), y: y2(lerp(cumBleed, nextCum, clamp01(mFrac / 0.20))) });
            if (mFrac > 0.20) {
              stairPts.push({ x: xEnd, y: y2(nextCum) });
            }

            // Falling red bleed droplet from monthly sawtooth into staircase step
            if (mFrac >= 0.04 && mFrac <= 0.42) {
              var dT = clamp01((mFrac - 0.04) / 0.24);
              var dX = xStart + mStep * 0.16;
              var dY = lerp(sawDropY, y2(nextCum), dT * dT);
              ctx.fillStyle = C.up;
              ctx.beginPath();
              ctx.arc(dX, dY, 3.6, 0, Math.PI * 2);
              ctx.fill();
            }

            // Subtle impact flash on staircase step
            if (mFrac >= 0.22 && mFrac <= 0.55) {
              var impT = clamp01((mFrac - 0.22) / 0.33);
              if (typeof root.drawImpactFlash === 'function' && k % 2 === 0) {
                root.drawImpactFlash(ctx, xRoll, y2(nextCum), 12, impT, {
                  color: C.up, sparks: 4
                });
              } else {
                ctx.save();
                ctx.globalAlpha *= (1 - impT) * 0.8;
                ctx.strokeStyle = C.up;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.arc(xRoll, y2(nextCum), 3 + impT * 8, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }
            }

            cumBleed = nextCum;
          }

          // Draw cyan monthly sawtooth ramps
          if (sawPts.length > 1) {
            ctx.save();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (var s = 0; s < sawPts.length; s++) {
              if (sawPts[s].move) ctx.moveTo(sawPts[s].x, sawPts[s].y);
              else ctx.lineTo(sawPts[s].x, sawPts[s].y);
            }
            ctx.stroke();
            ctx.restore();
          }

          // Draw cumulative red equity-bleed staircase + shaded area
          if (stairPts.length > 1) {
            ctx.save();
            ctx.fillStyle = 'rgba(239, 83, 80, 0.18)';
            ctx.beginPath();
            ctx.moveTo(P2.x, y2(0));
            for (var q = 0; q < stairPts.length; q++) {
              ctx.lineTo(stairPts[q].x, stairPts[q].y);
            }
            var lastPt = stairPts[stairPts.length - 1];
            ctx.lineTo(lastPt.x, y2(0));
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = C.up;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            for (var q2 = 0; q2 < stairPts.length; q2++) {
              if (q2 === 0) ctx.moveTo(stairPts[q2].x, stairPts[q2].y);
              else ctx.lineTo(stairPts[q2].x, stairPts[q2].y);
            }
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = C.up;
            ctx.beginPath();
            ctx.arc(lastPt.x, lastPt.y, 4.0, 0, Math.PI * 2);
            ctx.fill();
          }

          // -0.35%/月 tag cleanly in open -1.5% lane below 1月–2月 sawtooth
          drawBackdropPill(ctx, P2.x + 10, y2(-1.55) - 9, 82, 18);
          drawMathSafe(ctx, '-0.35\\%/\\text{月}', P2.x + 15, y2(-1.55), {
            size: 10, color: C.fut, align: 'left'
          });

          // -4.2% endpoint readout + Annual bleed pill cleanly in bottom-left whitespace (Months 2-5, y ≈ -3.5%)
          if (rollProg >= 0.72) {
            var bandA = easeOutCubic(seg(rollProg, 0.72, 0.96));
            drawBackdropPill(ctx, P2.x + mStep * 1.4, y2(-3.55) - 10, 148, 20, 4, bandA);
            drawTag(ctx, '年化失血', P2.x + mStep * 1.4 + 6, y2(-3.55), {
              size: 10.5, color: C.bleed, align: 'left', alpha: bandA
            });
            drawMathSafe(ctx, '-3\\%\\sim -5\\%', P2.x + mStep * 1.4 + 62, y2(-3.55), {
              size: 10.5, color: C.ivory, align: 'left', alpha: bandA
            });
          }
          if (rollProg >= 0.94) {
            var endB = easeOutCubic(seg(rollProg, 0.94, 1.0));
            drawBackdropPill(ctx, P2.x + P2.w - 46, y2(-4.20) - 24, 44, 17, 4, endB);
            drawMathSafe(ctx, '-4.2\\%', P2.x + P2.w - 6, y2(-4.20) - 15.5, {
              size: 10.5, color: C.up, align: 'right', alpha: endB
            });
          }

          ctx.restore();
        }

        ctx.restore();
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
