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
    axis: 'rgba(148,163,184,0.36)'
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
    var x = clamp01(t) - 1;
    return 1 + 2.4 * x * x * x + 1.4 * x * x;
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, o);
    } else {
      drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    }
    ctx.restore();
  }

  function applyCamSafe(ctx, w, h, worldW, worldH, keyframes, p) {
    if (typeof root.applyTrackCamera === 'function') {
      return root.applyTrackCamera(ctx, w, h, worldW, worldH, keyframes, p);
    }
    var scale = Math.min(w / worldW, h / worldH);
    return {
      apply: function (c) {
        c.save();
        c.translate(w * 0.5, h * 0.5);
        c.scale(scale, scale);
        c.translate(-worldW * 0.5, -worldH * 0.5);
      },
      reset: function (c) {
        c.restore();
      }
    };
  }

  function quadPt(x0, y0, cx, cy, x1, y1, u) {
    var inv = 1 - u;
    return {
      x: inv * inv * x0 + 2 * inv * u * cx + u * u * x1,
      y: inv * inv * y0 + 2 * inv * u * cy + u * u * y1
    };
  }

  function drawArrowHead(ctx, x, y, angle, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size, -size * 0.55);
    ctx.lineTo(-size * 0.72, 0);
    ctx.lineTo(-size, size * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Order book depth ladder (linearly growing marginal depth -> exact sqrt cumulative impact)
  // Ask: 卖1..卖5 (index 0..4 moving upward from mid)
  // Bid: 买1..买5 (index 0..4 moving downward from mid)
  var ASK_LEVELS = [
    { label: '卖1', w: 48, price: 3.0002 },
    { label: '卖2', w: 78, price: 3.0006 },
    { label: '卖3', w: 110, price: 3.0012 },
    { label: '卖4', w: 142, price: 3.0020 },
    { label: '卖5', w: 174, price: 3.0030 }
  ];

  // Cumulative Q/ADV for smashing Bid levels 1..5: q_k = 0.012 * k(k+1)/2
  // Concave impact: ΔP(q) = 44 * sqrt(q) bps (matches study_guide.md & 10% ADV redline)
  var IMPACT_K = 44.0;
  function impactBps(q) {
    return IMPACT_K * Math.sqrt(Math.max(0, q));
  }

  var BID_LEVELS = [
    { label: '买1', w: 48,  q: 0.012, price: 2.9998, tagDx: 14,  tagDy: 10 },
    { label: '买2', w: 80,  q: 0.036, price: 2.9990, tagDx: -10, tagDy: -15 },
    { label: '买3', w: 112, q: 0.072, price: 2.9980, tagDx: -10, tagDy: -15 },
    { label: '买4', w: 144, q: 0.120, price: 2.9968, tagDx: -4,  tagDy: -16 },
    { label: '买5', w: 176, q: 0.180, price: 2.9954, tagDx: -18, tagDy: -13 }
  ];

  var SMALL_Q = 0.0048; // 1亿 order slice (~0.48% ADV) -> ~3.05 bps low slippage

  root.SCENE_STUDIO['w-orderbook-impact'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var keyframes = [
      { p: 0.00, cx: 360, cy: 210, zoom: 1.0 },
      { p: 1.00, cx: 360, cy: 210, zoom: 1.0 }
    ];

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.340,
        text: '在交易所买卖盘口中，主动下单无法按中间价 $P_{\\text{mid}}$ 零滑点成交，小单需跨越半价差（约 $0.00015$ 元），我们用近 $20$ 日日均成交额 $\\text{ADV}$ 与基点 $\\text{bps}$ 衡量市场承载力。'
      },
      {
        p0: 0.340, p1: 0.680,
        text: '当 $1\\text{–}5$ 亿元常规订单接入时仅轻触买一档，滑点约 $3\\,\\text{bps}$；而百亿级大单会依次击穿买一至买五盘口，持续推高成交冲击。'
      },
      {
        p0: 0.680, p1: 1.010,
        text: '大单穿透盘口后，冲击成本按平方根律 $\\Delta P\\propto\\sigma\\sqrt{Q/\\text{ADV}}$ 攀升至 $18.7\\,\\text{bps}$ 并越过 $10\\%$ 红线，因此必须显式计入交易成本 $c_t$。'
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
        ctx.translate(ox + 30 * sc, oy + 10 * sc);
        ctx.scale(sc, sc);

        // =====================================================================
        // ACT 0 (p = 0.00..0.34): Order-Book & Cost Vocabulary
        // =====================================================================
        if (p < 0.34) {
          var p0 = p / 0.34;
          var act0Exit = 1 - easeOutCubic(seg(p0, 0.89, 1.00));
          if (act0Exit <= 0.005) {
            ctx.restore();
            return;
          }

          ctx.save();
          ctx.globalAlpha = act0Exit;

          // --- Top Band: Open Horizontal Price Ladder (Bid-1 / P_mid / Ask-1 / Half-Spread) ---
          var topIn = lerp(0.75, 1.0, easeOutCubic(seg(p, 0.00, 0.045)));
          var spreadIn = lerp(0.55, 1.0, easeOutCubic(seg(p, 0.02, 0.075)));
          var yAxis = 152;
          var xMin = 62;
          var xMax = 658;
          var xBid = 252;
          var xMid = 360;
          var xAsk = 468;

          // Mid-price hero definition cleanly centered above the ladder
          drawMathSafe(ctx, 'P_{\\text{mid}} = \\frac{\\text{Bid-1} + \\text{Ask-1}}{2}', xMid, 46, {
            size: 15, color: C.ivory, align: 'center', baseline: 'middle', alpha: topIn
          });
          drawTag(ctx, '中间价', xMid, 77, {
            size: 11.5, color: C.spot, align: 'center', weight: 'bold', alpha: topIn
          });

          // Subtle dashed vertical drop line from 中间价 down through ladder to caliper
          ctx.save();
          ctx.globalAlpha = act0Exit * topIn * 0.55;
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(xMid, 90);
          ctx.lineTo(xMid, 194);
          ctx.stroke();
          ctx.restore();

          // Open horizontal price axis line
          ctx.save();
          ctx.globalAlpha = act0Exit * topIn;
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(xMin, yAxis);
          ctx.lineTo(xMax, yAxis);
          ctx.stroke();
          drawArrowHead(ctx, xMax + 2, yAxis, 0, 6.5, C.axis);

          // Price axis micro-ticks (left = lower Bid prices, right = higher Ask prices)
          for (var tk = -3; tk <= 3; tk++) {
            var tx = xMid + tk * 90;
            if (tx < xMin + 12 || tx > xMax - 12) continue;
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(tx, yAxis - 5);
            ctx.lineTo(tx, yAxis + 5);
            ctx.stroke();
          }

          // Translucent Bid queue steps (left of Bid-1) & Ask queue steps (right of Ask-1)
          var qHeights = [14, 20, 26];
          for (var qi = 0; qi < 3; qi++) {
            var qh = qHeights[qi];
            var qGap = 44;
            // Bid block (leftward from Bid-1)
            var bx = xBid - 6 - (qi + 1) * qGap + 6;
            ctx.fillStyle = qi === 0 ? 'rgba(239,83,80,0.42)' : 'rgba(239,83,80,' + (0.28 - qi * 0.06).toFixed(2) + ')';
            ctx.fillRect(bx, yAxis - qh * 0.5, qGap - 6, qh);
            // Ask block (rightward from Ask-1)
            var ax = xAsk + 6 + qi * qGap;
            ctx.fillStyle = qi === 0 ? 'rgba(38,166,154,0.42)' : 'rgba(38,166,154,' + (0.28 - qi * 0.06).toFixed(2) + ')';
            ctx.fillRect(ax, yAxis - qh * 0.5, qGap - 6, qh);
          }

          // Crisp Bid-1 and Ask-1 vertical walls + glowing anchor dots
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(xBid, yAxis - 16);
          ctx.lineTo(xBid, yAxis + 16);
          ctx.stroke();

          ctx.strokeStyle = C.down;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(xAsk, yAxis - 16);
          ctx.lineTo(xAsk, yAxis + 16);
          ctx.stroke();

          ctx.fillStyle = C.up;
          ctx.beginPath();
          ctx.arc(xBid, yAxis, 5.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.fillStyle = C.down;
          ctx.beginPath();
          ctx.arc(xAsk, yAxis, 5.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.fillStyle = C.spot;
          ctx.beginPath();
          ctx.arc(xMid, yAxis, 4.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.3;
          ctx.stroke();
          ctx.restore();

          // Bid-1 & Ask-1 labels cleanly above their anchor walls
          drawTag(ctx, 'Bid-1', xBid, 108, {
            size: 13, color: C.up, align: 'center', mono: true, weight: 'bold', alpha: topIn
          });
          drawTag(ctx, '买一价', xBid, 126, {
            size: 11, color: C.text, align: 'center', weight: '600', alpha: topIn
          });

          drawTag(ctx, 'Ask-1', xAsk, 108, {
            size: 13, color: C.down, align: 'center', mono: true, weight: 'bold', alpha: topIn
          });
          drawTag(ctx, '卖一价', xAsk, 126, {
            size: 11, color: C.text, align: 'center', weight: '600', alpha: topIn
          });

          drawTag(ctx, '价格', xMax - 4, yAxis - 14, {
            size: 10, color: C.muted, align: 'right', weight: '600', alpha: topIn
          });

          // Half-Spread caliper & active order crossing cues
          if (spreadIn > 0.01) {
            var calY = 186;
            ctx.save();
            ctx.globalAlpha = act0Exit * spreadIn;

            // Left Half-Spread caliper: Bid-1 <-> P_mid
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.9;
            ctx.beginPath();
            ctx.moveTo(xBid, calY - 5);
            ctx.lineTo(xBid, calY + 5);
            ctx.moveTo(xBid, calY);
            ctx.lineTo(xMid, calY);
            ctx.moveTo(xMid, calY - 5);
            ctx.lineTo(xMid, calY + 5);
            ctx.stroke();
            drawArrowHead(ctx, xBid + 2, calY, Math.PI, 5.5, C.spot);
            drawArrowHead(ctx, xMid - 2, calY, 0, 5.5, C.spot);

            // Mirror Right Half-Spread caliper: P_mid <-> Ask-1 (subtle teal)
            ctx.setLineDash([4, 3]);
            ctx.strokeStyle = 'rgba(38,166,154,0.72)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(xMid, calY);
            ctx.lineTo(xAsk, calY);
            ctx.setLineDash([]);
            ctx.moveTo(xAsk, calY - 5);
            ctx.lineTo(xAsk, calY + 5);
            ctx.stroke();
            ctx.restore();

            drawTag(ctx, '主动卖', (xBid + xMid) * 0.5, yAxis - 12, {
              size: 10, color: C.up, align: 'center', weight: '600', alpha: spreadIn * 0.9
            });
            drawTag(ctx, '主动买', (xMid + xAsk) * 0.5, yAxis - 12, {
              size: 10, color: C.down, align: 'center', weight: '600', alpha: spreadIn * 0.9
            });

            drawTag(ctx, '半价差 Half-Spread', (xBid + xMid) * 0.5 - 6, 210, {
              size: 12, color: C.spot, align: 'center', weight: 'bold', alpha: spreadIn
            });
            drawTag(ctx, '单边滑点 ≈ 0.00015 元', (xMid + xAsk) * 0.5 + 24, 210, {
              size: 11, color: C.title, align: 'center', weight: '600', alpha: spreadIn
            });
          }

          // Subtle horizontal hairline divider between Top Ladder and Bottom Units
          var divIn = easeOutCubic(seg(p, 0.05, 0.10));
          if (divIn > 0.01) {
            ctx.save();
            ctx.globalAlpha = act0Exit * divIn * 0.16;
            ctx.strokeStyle = C.text;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(56, 242);
            ctx.lineTo(664, 242);
            ctx.moveTo(360, 260);
            ctx.lineTo(360, 386);
            ctx.stroke();
            ctx.restore();
          }

          // --- Bottom-Left: 1 bps = 0.01% = 10^{-4} ---
          var bpsIn = easeOutCubic(seg(p, 0.06, 0.125));
          if (bpsIn > 0.01) {
            var blX = 56;
            drawTag(ctx, '滑点度量单位', blX, 268, {
              size: 11, color: C.fut, align: 'left', weight: 'bold', alpha: bpsIn
            });
            drawMathSafe(ctx, '1\\,\\text{bps} = 0.01\\% = 10^{-4}', blX, 302, {
              size: 14.5, color: C.ivory, align: 'left', baseline: 'middle', alpha: bpsIn
            });
            drawTag(ctx, '万分之一基点：1 亿单 1 bps = 1 万元', blX, 334, {
              size: 11.5, color: C.title, align: 'left', weight: 'normal', alpha: bpsIn
            });

            // Open micro-scale ruler for bps (0..20 bps, highlighting 1 bps hair)
            var rY = 368;
            var rW = 264;
            ctx.save();
            ctx.globalAlpha = act0Exit * bpsIn;
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(blX, rY);
            ctx.lineTo(blX + rW, rY);
            ctx.stroke();

            // Glowing 1 bps segment
            var oneBpsW = rW / 20;
            ctx.fillStyle = C.fut;
            ctx.fillRect(blX, rY - 5, oneBpsW, 10);

            var bpsTicks = [0, 5, 10, 15, 20];
            for (var bti = 0; bti < bpsTicks.length; bti++) {
              var btv = bpsTicks[bti];
              var btx = blX + (btv / 20) * rW;
              ctx.strokeStyle = C.axis;
              ctx.beginPath();
              ctx.moveTo(btx, rY - 4);
              ctx.lineTo(btx, rY + 4);
              ctx.stroke();
              drawTag(ctx, btv === 20 ? '20 bps' : String(btv), btx, rY + 16, {
                size: 10, color: C.muted, align: btv === 20 ? 'right' : 'center', mono: true, weight: 'normal'
              });
            }
            ctx.restore();
          }

          // --- Bottom-Right: ADV (20-Day Average Daily Volume / Liquidity Capacity) ---
          var advIn = easeOutCubic(seg(p, 0.085, 0.145));
          if (advIn > 0.01) {
            var brX = 388;
            drawTag(ctx, '盘口承载力标尺', brX, 268, {
              size: 11, color: C.spot, align: 'left', weight: 'bold', alpha: advIn
            });
            drawMathSafe(ctx, '\\text{ADV} = \\text{近 20 日日均成交额}', brX, 302, {
              size: 14, color: C.ivory, align: 'left', baseline: 'middle', alpha: advIn
            });
            drawTag(ctx, '衡量盘口流动性上限，单日占比严守 10%', brX, 334, {
              size: 11.5, color: C.title, align: 'left', weight: 'normal', alpha: advIn
            });

            // Open capacity rail showing 10% ADV redline vs 100% ADV
            var cY = 368;
            var cW = 264;
            var redCut = brX + cW * 0.25; // visual callout notch for 10% ADV threshold
            ctx.save();
            ctx.globalAlpha = act0Exit * advIn;
            ctx.fillStyle = 'rgba(148,163,184,0.14)';
            ctx.fillRect(brX, cY - 5, cW, 10);

            ctx.fillStyle = 'rgba(38,166,154,0.58)';
            ctx.fillRect(brX, cY - 5, redCut - brX, 10);

            ctx.strokeStyle = C.up;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(redCut, cY - 10);
            ctx.lineTo(redCut, cY + 10);
            ctx.stroke();
            ctx.restore();

            drawTag(ctx, '安全区', (brX + redCut) * 0.5, cY + 16, {
              size: 10, color: C.down, align: 'center', weight: '600', alpha: advIn
            });
            drawTag(ctx, '10%红线', redCut + 34, cY + 16, {
              size: 10, color: C.up, align: 'center', weight: 'bold', alpha: advIn
            });
            drawMathSafe(ctx, 'Q / \\text{ADV}', brX + cW, cY + 16, {
              size: 10.5, color: C.muted, align: 'right', baseline: 'middle', alpha: advIn
            });
          }

          ctx.restore();
          ctx.restore();
          return;
        }

        // =====================================================================
        // MAIN ANIMATION (p = 0.34..1.00 -> remapped cleanly to pm = 0.00..1.00)
        // =====================================================================
        var pm = clamp01((p - 0.34) / 0.66);

        // =====================================================================
        // LAYOUT COORDINATES (World: 720 x 420, zoom = 1.0, ZERO cards/boxes)
        // =====================================================================
        var L = { x: 64, y: 54, w: 192, bot: 346, midY: 192 };
        var R = { x: 396, y: 54, w: 292, h: 292, bot: 346 };

        function askY(i) { return L.midY - 20 - i * 26; } // 172, 146, 120, 94, 68
        function bidY(i) { return L.midY + 20 + i * 26; } // 212, 238, 264, 290, 316
        function xQ(q) { return R.x + (q / 0.20) * R.w; }
        function yImp(bp) { return R.bot - (bp / 20.0) * R.h; }

        // =====================================================================
        // PHASE TIMING:
        //   Beat 1 (0.04..0.28): 1亿 small order nibbles 买1 & plots safe dot
        //   Heal   (0.28..0.33): 买1 depth restores as 100亿 boulder arrives
        //   Beat 2 (0.34..0.76): 100亿 boulder smashes 买1 -> 买5 sequentially
        //   Beat 3 (0.76..1.00): Sqrt curve & 1-5亿 vs 百亿级 contrast finale
        // =====================================================================
        var pSmallDrop = easeOutCubic(seg(pm, 0.04, 0.13));
        var pSmallNibble = easeInOutCubic(seg(pm, 0.11, 0.22));
        var pSmallFade = 1 - seg(pm, 0.27, 0.33);
        var pHeal = easeInOutCubic(seg(pm, 0.28, 0.33));

        var smashStarts = [0.340, 0.424, 0.508, 0.592, 0.676];
        var smashDur = 0.084;
        var smashProg = [];
        var shakeImpulse = 0;
        var vigImpulse = 0;
        for (var si = 0; si < 5; si++) {
          var sp = clamp01((pm - smashStarts[si]) / smashDur);
          smashProg.push(sp);
          if (sp > 0.005 && sp < 0.72) {
            var levelImp = Math.pow(1 - (sp - 0.005) / 0.715, 2.0) * (0.68 + 0.08 * si);
            if (levelImp > shakeImpulse) shakeImpulse = levelImp;
            if (si >= 3 && levelImp * 0.58 > vigImpulse) vigImpulse = levelImp * 0.58;
          }
        }

        var shake = (typeof root.applyImpactShake === 'function' && shakeImpulse > 0.005)
          ? root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 4.5, freq: 44 })
          : null;

        var boulderAppear = easeOutCubic(seg(pm, 0.29, 0.34));
        var redlineBreach = easeOutCubic(seg(pm, 0.61, 0.68));
        var finaleProg = easeOutCubic(seg(pm, 0.76, 0.90));

        // =====================================================================
        // LEFT ZONE: OPEN PRICE & DEPTH AXES (ALWAYS VISIBLE FROM t = 0)
        // =====================================================================
        drawTag(ctx, '盘口深度', L.x, 25, { size: 12, color: C.text, align: 'left' });
        drawTag(ctx, '卖盘', L.x + 174, 44, { size: 10.5, color: C.down, align: 'right' });
        drawTag(ctx, '买盘', L.x + 174, 336, { size: 10.5, color: C.up, align: 'right' });

        // Left open L-axes
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(L.x, L.y);
        ctx.lineTo(L.x, L.bot);
        ctx.lineTo(L.x + L.w, L.bot);
        ctx.stroke();

        // Subtle vertical depth gridlines
        ctx.strokeStyle = C.grid;
        ctx.lineWidth = 1;
        for (var gx = 60; gx <= 180; gx += 60) {
          ctx.beginPath();
          ctx.moveTo(L.x + gx, L.y);
          ctx.lineTo(L.x + gx, L.bot);
          ctx.stroke();
        }
        ctx.restore();

        drawTag(ctx, '0', L.x, L.bot + 14, { size: 10, color: C.muted, mono: true, weight: 'normal' });
        drawTag(ctx, '深度', L.x + L.w, L.bot + 14, { size: 10, color: C.muted, align: 'right', weight: '600' });

        // Mid-price dashed reference line
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(248,250,252,0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(L.x, L.midY);
        ctx.lineTo(L.x + 216, L.midY);
        ctx.stroke();
        ctx.restore();

        drawMathSafe(ctx, 'P_{\\text{mid}}', L.x - 7, L.midY, {
          size: 11, color: C.ivory, align: 'right', baseline: 'middle'
        });

        // Subtle live breathing Ask depth staircase (卖1..卖5)
        var barH = 16;
        for (var ai = 0; ai < ASK_LEVELS.length; ai++) {
          var al = ASK_LEVELS[ai];
          var ay = askY(ai);
          var jitterA = Math.sin(t * 2.3 + ai * 1.9) * 2.4;
          var aw = Math.max(20, al.w + jitterA);

          var aGrad = ctx.createLinearGradient(L.x, ay, L.x + aw, ay);
          aGrad.addColorStop(0, 'rgba(38,166,154,0.46)');
          aGrad.addColorStop(1, 'rgba(38,166,154,0.16)');
          if (aw > 0.5 && barH > 0.5) {
            ctx.fillStyle = aGrad;
            ctx.fillRect(L.x + 1, ay - barH * 0.5, aw, barH);
            ctx.fillStyle = C.down;
            ctx.fillRect(L.x + 1 + aw - 2.5, ay - barH * 0.5, 2.5, barH);
          }

          drawTag(ctx, al.label, L.x - 8, ay, {
            size: 10.5, color: C.down, align: 'right', weight: '600'
          });
        }

        // Live Bid depth staircase (买1..买5) with nibble + boulder knock-flat physics
        for (var bi = 0; bi < BID_LEVELS.length; bi++) {
          var bl = BID_LEVELS[bi];
          var by = bidY(bi);
          var spB = smashProg[bi];
          var jitterB = (spB > 0.01) ? 0 : Math.sin(t * 2.5 + bi * 2.1 + 1.0) * 2.4;
          var origW = bl.w + jitterB;

          // Ghost outline showing original liquidity depth once nibbled or smashed
          var showGhost = (bi === 0 && pSmallNibble > 0.02 && pHeal < 0.99) || spB > 0.02;
          if (showGhost) {
            ctx.save();
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = spB > 0.02 ? 'rgba(239,83,80,0.26)' : 'rgba(56,189,248,0.30)';
            ctx.lineWidth = 1;
            ctx.strokeRect(L.x + 1, by - barH * 0.5, bl.w, barH);
            ctx.restore();
          }

          if (spB > 0.01) {
            // Physically knocked flat! Height squashes to a thin 3.5px crushed ribbon,
            // width compresses inward with glowing amber-red impact flash
            var flatEase = easeOutCubic(clamp01(spB * 1.45));
            var curH = lerp(barH, 3.5, flatEase);
            var curW = lerp(origW, Math.max(16, bl.w * 0.14), flatEase);
            var bottomY = by + barH * 0.5;
            var topY = bottomY - curH;

            ctx.save();
            var sGrad = ctx.createLinearGradient(L.x, topY, L.x + curW, topY);
            sGrad.addColorStop(0, spB < 0.5 ? 'rgba(247,183,49,0.88)' : 'rgba(239,83,80,0.62)');
            sGrad.addColorStop(1, 'rgba(239,83,80,0.22)');
            if (curW > 0.5 && curH > 0.5) {
              ctx.fillStyle = sGrad;
              ctx.fillRect(L.x + 1, topY, curW, curH);
            }

            // Brief impact shockwave line + kinetic debris sparks
            if (spB < 0.85) {
              var sparkT = clamp01(spB / 0.85);
              var sparkAlpha = (1 - sparkT) * 0.9;
              ctx.globalAlpha = sparkAlpha;

              // Horizontal shockwave streak
              ctx.strokeStyle = C.spot;
              ctx.lineWidth = 1.6 * (1 - sparkT);
              ctx.beginPath();
              ctx.moveTo(L.x + 8, by);
              ctx.lineTo(L.x + origW + 24 * sparkT, by);
              ctx.stroke();

              // 5 deterministic splinter particles shooting rightward & down
              for (var pk = 0; pk < 5; pk++) {
                var seed = (bi + 1) * 13 + pk * 7;
                var vx = 34 + (seed % 5) * 18;
                var vy = -22 + (pk - 2) * 11;
                var sx = L.x + lerp(origW * 0.45, origW, pk / 4) + vx * sparkT;
                var sy = by + vy * sparkT + 38 * sparkT * sparkT;
                var sr = Math.max(1.2, (3.2 - sparkT * 2.2));
                ctx.fillStyle = pk % 2 === 0 ? C.spot : C.up;
                ctx.beginPath();
                ctx.arc(sx, sy, sr, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            ctx.restore();

            // Deterministic orange impact flash & radial sparks on each level smash
            if (spB < 0.92 && typeof root.drawImpactFlash === 'function') {
              root.drawImpactFlash(ctx, L.x + 36, by, 30 + bi * 3.5, spB / 0.92, {
                color: bi >= 3 ? '#f97316' : '#fb923c',
                sparks: 8 + bi
              });
            }
          } else {
            // Unsmashed Bid bar (with tiny clean nibble on 买1 during Beat 1)
            var nibbleFrac = (bi === 0) ? (0.34 * pSmallNibble * (1 - pHeal)) : 0;
            var curBidW = origW * (1 - nibbleFrac);

            var bGrad = ctx.createLinearGradient(L.x, by, L.x + curBidW, by);
            bGrad.addColorStop(0, 'rgba(239,83,80,0.52)');
            bGrad.addColorStop(1, 'rgba(239,83,80,0.20)');
            if (curBidW > 0.5 && barH > 0.5) {
              ctx.fillStyle = bGrad;
              ctx.fillRect(L.x + 1, by - barH * 0.5, curBidW, barH);

              ctx.fillStyle = C.up;
              ctx.fillRect(L.x + 1 + curBidW - 2.5, by - barH * 0.5, 2.5, barH);
            }

            // Highlight the tiny nibbled chip on 买1 during Beat 1
            if (bi === 0 && nibbleFrac > 0.02) {
              var chipW = origW * nibbleFrac;
              if (chipW > 0.5 && barH > 0.5) {
                ctx.save();
                ctx.fillStyle = 'rgba(56,189,248,0.45)';
                ctx.fillRect(L.x + 1 + curBidW, by - barH * 0.5, chipW, barH);
                ctx.restore();
              }
            }
          }

          drawTag(ctx, bl.label, L.x - 8, by, {
            size: 10.5,
            color: spB > 0.35 ? C.spot : C.up,
            align: 'right',
            weight: spB > 0.35 ? 'bold' : '600'
          });
        }

        // =====================================================================
        // BEAT 1: SMALL 1亿 ORDER ORB NIBBLING 买1
        // =====================================================================
        if (pm >= 0.03 && pSmallFade > 0.01) {
          var orbX = L.x + lerp(48, 36, pSmallNibble);
          var orbY = lerp(L.midY - 10, bidY(0), pSmallDrop);
          ctx.save();
          ctx.globalAlpha = pSmallFade;

          // Subtle cyan halo
          var sGlow = ctx.createRadialGradient(orbX, orbY, 1, orbX, orbY, 14);
          sGlow.addColorStop(0, 'rgba(56,189,248,0.85)');
          sGlow.addColorStop(1, 'rgba(56,189,248,0.00)');
          ctx.fillStyle = sGlow;
          ctx.beginPath();
          ctx.arc(orbX, orbY, 14, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = C.fut;
          ctx.beginPath();
          ctx.arc(orbX, orbY, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          drawTag(ctx, '1亿', orbX + 26, orbY, {
            size: 11, color: C.fut, align: 'left', weight: 'bold'
          });

          if (pSmallNibble > 0.25) {
            drawTag(ctx, '半价差', L.x + 172, L.midY - 8, {
              size: 10, color: C.fut, align: 'right', alpha: clamp01((pSmallNibble - 0.25) * 2)
            });
          }
          ctx.restore();
        }

        // =====================================================================
        // BEAT 2: GIANT 100亿 MARKET-ORDER BOULDER SMASHING 买1 -> 买5
        // =====================================================================
        var execPriceY = L.midY;
        if (pm < 0.32) {
          execPriceY = lerp(L.midY, bidY(0) - 4, pSmallNibble * (1 - pHeal));
        }

        var boulderX = L.x + 36;
        var boulderY = L.midY - 26;
        var boulderR = 17.5;

        if (boulderAppear > 0.01) {
          // Compute boulder vertical descent through levels 1..5 with brief crunch hesitation per bar
          if (pm < smashStarts[0]) {
            boulderY = lerp(L.midY - 38, L.midY - 6, boulderAppear);
          } else if (pm < 0.76) {
            var totalSpan = 0.76 - smashStarts[0];
            var uTotal = clamp01((pm - smashStarts[0]) / totalSpan) * 5;
            var lvlIdx = Math.min(4, Math.floor(uTotal));
            var localU = uTotal - lvlIdx;
            var fromY = lvlIdx === 0 ? (L.midY - 6) : bidY(lvlIdx - 1);
            var toY = bidY(lvlIdx);
            // Accelerating plunge then slight crush recoil
            var stepE = easeInOutCubic(localU);
            boulderY = lerp(fromY, toY, stepE);
          } else {
            boulderY = bidY(4) + 6;
          }

          execPriceY = Math.max(L.midY, Math.min(bidY(4) + 8, boulderY + boulderR * 0.42));

          // Motion trail above the falling boulder
          if (pm >= smashStarts[0] && pm < 0.78) {
            var trailTop = Math.max(L.midY - 8, boulderY - 62);
            var trGrad = ctx.createLinearGradient(boulderX, trailTop, boulderX, boulderY);
            trGrad.addColorStop(0, 'rgba(247,183,49,0.00)');
            trGrad.addColorStop(1, 'rgba(239,83,80,0.42)');
            ctx.save();
            ctx.fillStyle = trGrad;
            ctx.beginPath();
            ctx.moveTo(boulderX - boulderR * 0.55, trailTop);
            ctx.lineTo(boulderX + boulderR * 0.55, trailTop);
            ctx.lineTo(boulderX + boulderR * 0.92, boulderY);
            ctx.lineTo(boulderX - boulderR * 0.92, boulderY);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Subtle physical squash on impact
          var impactPulse = 0;
          for (var ii = 0; ii < 5; ii++) {
            if (smashProg[ii] > 0.05 && smashProg[ii] < 0.55) {
              impactPulse = Math.max(impactPulse, Math.sin(((smashProg[ii] - 0.05) / 0.50) * Math.PI));
            }
          }
          var rx = boulderR * (1 + 0.10 * impactPulse);
          var ry = boulderR * (1 - 0.09 * impactPulse);

          ctx.save();
          ctx.globalAlpha = boulderAppear;

          // Heavy radial glow
          var bGlow = ctx.createRadialGradient(boulderX, boulderY, 4, boulderX, boulderY, boulderR * 2.1);
          bGlow.addColorStop(0, 'rgba(247,183,49,0.65)');
          bGlow.addColorStop(0.55, 'rgba(239,83,80,0.28)');
          bGlow.addColorStop(1, 'rgba(239,83,80,0.00)');
          ctx.fillStyle = bGlow;
          ctx.beginPath();
          ctx.arc(boulderX, boulderY, boulderR * 2.1, 0, Math.PI * 2);
          ctx.fill();

          // Molten boulder core
          var coreGrad = ctx.createRadialGradient(boulderX - 5, boulderY - 5, 2, boulderX, boulderY, boulderR);
          coreGrad.addColorStop(0, '#fef08a');
          coreGrad.addColorStop(0.45, C.spot);
          coreGrad.addColorStop(1, '#dc2626');
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.ellipse(boulderX, boulderY, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(254,240,138,0.85)';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Crisp micro-tag inside boulder
          drawTag(ctx, '100亿', boulderX, boulderY + 0.5, {
            size: 10, color: '#0b0f19', weight: 'bold', mono: true
          });
          ctx.restore();
        }

        // =====================================================================
        // LIVE EXECUTION PRICE DRAG NEEDLE & ΔP SLIPPAGE CALIPER (Right edge of Left Zone)
        // =====================================================================
        var calX = 276;
        var dropDist = execPriceY - L.midY;
        if (dropDist > 3) {
          var isHuge = pm >= 0.34;
          var calColor = isHuge ? C.up : C.fut;

          // Dashed horizontal execution price line from book to caliper
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = isHuge ? 'rgba(247,183,49,0.72)' : 'rgba(56,189,248,0.68)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(L.x, execPriceY);
          ctx.lineTo(calX, execPriceY);
          ctx.stroke();
          ctx.restore();

          // Vertical ΔP caliper spine from P_mid down to execPriceY
          ctx.save();
          ctx.strokeStyle = calColor;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(calX - 5, L.midY);
          ctx.lineTo(calX + 5, L.midY);
          ctx.moveTo(calX, L.midY);
          ctx.lineTo(calX, execPriceY);
          ctx.moveTo(calX - 5, execPriceY);
          ctx.lineTo(calX + 5, execPriceY);
          ctx.stroke();

          // Downward arrowhead at bottom of caliper
          if (dropDist > 16) {
            drawArrowHead(ctx, calX, execPriceY, Math.PI * 0.5, 6.5, calColor);
          }
          ctx.restore();

          // ΔP label + 成交价 micro-tag
          if (dropDist > 22) {
            drawMathSafe(ctx, '\\Delta P', calX + 10, (L.midY + execPriceY) * 0.5, {
              size: 12, color: calColor, align: 'left', baseline: 'middle'
            });
          }
          drawTag(ctx, '成交价', calX + 10, Math.min(L.bot - 6, execPriceY + 2), {
            size: 10, color: isHuge ? C.spot : C.fut, align: 'left', weight: '600'
          });
        }

        // =====================================================================
        // RIGHT ZONE: CONCAVE SQUARE-ROOT IMPACT CURVE (OPEN AXES FROM t = 0)
        // =====================================================================
        // Top formula & axis units cleanly above top gridline
        drawMathSafe(ctx, '\\Delta P \\propto \\sigma \\sqrt{Q / \\text{ADV}}', R.x + 2, 25, {
          size: 13.5, color: C.ivory, align: 'left', baseline: 'middle'
        });
        drawTag(ctx, '冲击 (bps)', R.x + 2, 43, {
          size: 10, color: C.title, align: 'left', weight: '600'
        });

        // Subtle calm safe-zone wash (1-5亿, Q/ADV in 0%..4%) — visible as a quiet floor cue
        var safeRightX = xQ(0.042);
        ctx.save();
        var safeGrad = ctx.createLinearGradient(R.x, R.bot, safeRightX, R.bot);
        safeGrad.addColorStop(0, 'rgba(38,166,154,0.16)');
        safeGrad.addColorStop(1, 'rgba(38,166,154,0.03)');
        if (safeRightX - R.x > 0.5) {
          ctx.fillStyle = safeGrad;
          ctx.fillRect(R.x, R.bot - 18, safeRightX - R.x, 18);
        }
        ctx.restore();

        // Danger zone wash right of 10% ADV redline (intensifies when breached)
        var xRed = xQ(0.10);
        if (redlineBreach > 0.01) {
          ctx.save();
          ctx.globalAlpha = redlineBreach;
          ctx.beginPath();
          ctx.moveTo(xRed, R.bot);
          var nDanger = 32;
          for (var di = 0; di <= nDanger; di++) {
            var qd = lerp(0.10, 0.20, di / nDanger);
            ctx.lineTo(xQ(qd), yImp(impactBps(qd)));
          }
          ctx.lineTo(xQ(0.20), R.bot);
          ctx.closePath();
          var dGrad = ctx.createLinearGradient(0, R.y, 0, R.bot);
          dGrad.addColorStop(0, 'rgba(239,83,80,0.22)');
          dGrad.addColorStop(1, 'rgba(239,83,80,0.03)');
          ctx.fillStyle = dGrad;
          ctx.fill();
          ctx.restore();
        }

        // Gridlines & ticks (ALWAYS visible from t = 0)
        ctx.save();
        ctx.lineWidth = 1;
        for (var bv = 0; bv <= 20; bv += 5) {
          var gyR = yImp(bv);
          ctx.strokeStyle = bv === 0 ? C.axis : C.grid;
          ctx.beginPath();
          ctx.moveTo(R.x, gyR);
          ctx.lineTo(R.x + R.w, gyR);
          ctx.stroke();
          drawTag(ctx, String(bv), R.x - 8, gyR, {
            size: 10, color: C.muted, align: 'right', mono: true, weight: 'normal'
          });
        }
        for (var qv = 0; qv <= 0.201; qv += 0.05) {
          var gxR = xQ(qv);
          var isRed = Math.abs(qv - 0.10) < 0.001;
          ctx.strokeStyle = isRed ? 'rgba(239,83,80,0.38)' : C.grid;
          ctx.beginPath();
          ctx.moveTo(gxR, R.y);
          ctx.lineTo(gxR, R.bot);
          ctx.stroke();
          drawTag(ctx, Math.round(qv * 100) + '%', gxR, R.bot + 14, {
            size: 10,
            color: isRed ? C.up : C.muted,
            mono: true,
            weight: isRed ? 'bold' : 'normal'
          });
        }

        // Open L-axis spines
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(R.x, R.y);
        ctx.lineTo(R.x, R.bot);
        ctx.lineTo(R.x + R.w, R.bot);
        ctx.stroke();
        ctx.restore();

        drawMathSafe(ctx, 'Q / \\text{ADV}', R.x + R.w, R.bot + 32, {
          size: 11, color: C.title, align: 'right', baseline: 'middle'
        });

        // 10% ADV Redline (always visible, flares vividly upon breach)
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = redlineBreach > 0.05 ? C.up : 'rgba(239,83,80,0.52)';
        ctx.lineWidth = lerp(1.3, 2.2, redlineBreach);
        if (redlineBreach > 0.1) {
          ctx.shadowColor = 'rgba(239,83,80,0.65)';
          ctx.shadowBlur = 8 * redlineBreach;
        }
        ctx.beginPath();
        ctx.moveTo(xRed, R.y);
        ctx.lineTo(xRed, R.bot);
        ctx.stroke();
        ctx.restore();

        drawTag(ctx, '10%红线', xRed, 43, {
          size: 10.5,
          color: redlineBreach > 0.1 ? C.up : 'rgba(239,83,80,0.82)',
          weight: 'bold'
        });

        // Subtle dashed linear reference chord (0,0) -> (20%, 20 bps)
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(148,163,184,0.26)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(xQ(0), yImp(0));
        ctx.lineTo(xQ(0.20), yImp(20));
        ctx.stroke();
        ctx.restore();

        drawTag(ctx, '线性', xQ(0.165), yImp(14.5), {
          size: 10, color: C.muted, align: 'left', weight: '600'
        });

        // Ghost guide of the full concave sqrt curve (always softly visible from t=0)
        ctx.save();
        ctx.strokeStyle = 'rgba(56,189,248,0.16)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (var gs = 0; gs <= 80; gs++) {
          var qg = (gs / 80) * 0.20;
          var xG = xQ(qg);
          var yG = yImp(impactBps(qg));
          if (gs === 0) ctx.moveTo(xG, yG);
          else ctx.lineTo(xG, yG);
        }
        ctx.stroke();
        ctx.restore();

        // Active illuminated concave sqrt curve (grows smoothly as levels are smashed)
        var maxPlottedQ = 0;
        if (pSmallNibble > 0.05) {
          maxPlottedQ = Math.max(maxPlottedQ, SMALL_Q * clamp01(pSmallNibble * 1.4));
        }
        for (var ci = 0; ci < 5; ci++) {
          var sc = smashProg[ci];
          if (sc > 0.15) {
            var prevQ = ci === 0 ? SMALL_Q : BID_LEVELS[ci - 1].q;
            var segU = easeOutCubic(clamp01((sc - 0.15) / 0.70));
            maxPlottedQ = Math.max(maxPlottedQ, lerp(prevQ, BID_LEVELS[ci].q, segU));
          }
        }
        if (pm >= 0.76) {
          maxPlottedQ = lerp(BID_LEVELS[4].q, 0.195, finaleProg);
        }

        if (maxPlottedQ > 0.001) {
          ctx.save();
          var cGrad = ctx.createLinearGradient(R.x, R.bot, R.x + R.w, R.y);
          cGrad.addColorStop(0.00, C.down);
          cGrad.addColorStop(0.28, C.fut);
          cGrad.addColorStop(0.58, C.spot);
          cGrad.addColorStop(1.00, C.up);
          ctx.strokeStyle = cGrad;
          ctx.lineWidth = 2.8;
          ctx.shadowColor = 'rgba(247,183,49,0.35)';
          ctx.shadowBlur = 7;
          ctx.beginPath();
          var nSteps = 90;
          for (var k = 0; k <= nSteps; k++) {
            var qk = (k / nSteps) * maxPlottedQ;
            var px = xQ(qk);
            var py = yImp(impactBps(qk));
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        }

        // =====================================================================
        // CONNECTED PHYSICAL ENERGY ARCS + GLOWING POINTS ON RIGHT CURVE
        // =====================================================================
        // 1) Small 1亿 nibble connection arc & persistent calm dot
        var smallArcU = easeOutCubic(seg(pm, 0.13, 0.25));
        var sx1 = xQ(SMALL_Q);
        var sy1 = yImp(impactBps(SMALL_Q));

        if (smallArcU > 0.01 && pSmallFade > 0.01) {
          var sStartX = L.x + BID_LEVELS[0].w;
          var sStartY = bidY(0);
          var sCtrlX = (sStartX + sx1) * 0.5;
          var sCtrlY = Math.min(sStartY, sy1) - 34;

          ctx.save();
          ctx.globalAlpha = pSmallFade * 0.85;
          ctx.strokeStyle = C.fut;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          var sSegs = 24;
          for (var m = 0; m <= sSegs; m++) {
            var mu = (m / sSegs) * smallArcU;
            var pt = quadPt(sStartX, sStartY, sCtrlX, sCtrlY, sx1, sy1, mu);
            if (m === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();

          var sHead = quadPt(sStartX, sStartY, sCtrlX, sCtrlY, sx1, sy1, smallArcU);
          ctx.setLineDash([]);
          ctx.fillStyle = C.ivory;
          ctx.beginPath();
          ctx.arc(sHead.x, sHead.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Persistent 1亿 point once plotted
        if (smallArcU > 0.85) {
          var sDotA = clamp01((smallArcU - 0.85) / 0.15);
          ctx.save();
          ctx.globalAlpha = sDotA;
          ctx.fillStyle = C.fut;
          ctx.beginPath();
          ctx.arc(sx1, sy1, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
        }

        // 2) Five smashed Bid depth levels -> 5 luminous beams & glowing points along sqrt curve
        for (var li = 0; li < BID_LEVELS.length; li++) {
          var lv = BID_LEVELS[li];
          var spL = smashProg[li];
          if (spL <= 0.08) continue;

          var bx0 = L.x + lv.w * 0.65;
          var by0 = bidY(li);
          var tx = xQ(lv.q);
          var ty = yImp(impactBps(lv.q));
          var ctrlX = lerp(bx0, tx, 0.48);
          var ctrlY = Math.min(by0, ty) - (26 + li * 4);

          var beamU = easeOutCubic(clamp01((spL - 0.08) / 0.58));
          var isRedSide = lv.q >= 0.10;
          var ptColor = isRedSide ? C.up : C.spot;

          // Active flying beam during smash window, then settles into a faint connective hair
          var beamAlpha = spL < 0.98
            ? lerp(0.95, 0.20, clamp01((spL - 0.55) / 0.43))
            : (li === 4 ? 0.24 : 0.10);

          if (beamAlpha > 0.02) {
            ctx.save();
            ctx.globalAlpha = beamAlpha;
            ctx.strokeStyle = ptColor;
            ctx.lineWidth = spL < 0.90 ? 1.8 : 1.0;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            var bSteps = 26;
            for (var bs = 0; bs <= bSteps; bs++) {
              var bu = (bs / bSteps) * beamU;
              var bp2 = quadPt(bx0, by0, ctrlX, ctrlY, tx, ty, bu);
              if (bs === 0) ctx.moveTo(bp2.x, bp2.y);
              else ctx.lineTo(bp2.x, bp2.y);
            }
            ctx.stroke();

            if (beamU < 0.99) {
              var headPt = quadPt(bx0, by0, ctrlX, ctrlY, tx, ty, beamU);
              ctx.setLineDash([]);
              ctx.fillStyle = C.ivory;
              ctx.beginPath();
              ctx.arc(headPt.x, headPt.y, 3.6, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // Glowing point locks onto concave sqrt curve when beam arrives
          if (beamU > 0.78) {
            var popU = clamp01((beamU - 0.78) / 0.22);
            var rPop = 5.0 * easeOutBack(popU);

            ctx.save();
            // Expanding arrival ripple
            if (spL < 0.95) {
              var ripU = clamp01((spL - 0.50) / 0.45);
              ctx.globalAlpha = (1 - ripU) * 0.7;
              ctx.strokeStyle = ptColor;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(tx, ty, 5 + ripU * 14, 0, Math.PI * 2);
              ctx.stroke();
            }

            // Soft glow halo
            ctx.globalAlpha = 0.85;
            var pGlow = ctx.createRadialGradient(tx, ty, 1, tx, ty, 13);
            pGlow.addColorStop(0, isRedSide ? 'rgba(239,83,80,0.75)' : 'rgba(247,183,49,0.72)');
            pGlow.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = pGlow;
            ctx.beginPath();
            ctx.arc(tx, ty, 13, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = 1.0;
            ctx.fillStyle = ptColor;
            ctx.beginPath();
            ctx.arc(tx, ty, Math.max(2.5, rPop), 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = C.ivory;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Clean micro-tag 买1..买5 positioned in verified collision-free offset
            drawTag(ctx, lv.label, tx + lv.tagDx, ty + lv.tagDy, {
              size: 10, color: ptColor, weight: 'bold'
            });
            ctx.restore();
          }
        }

        // =====================================================================
        // REGIME CONTRAST ANNOTATIONS: 1-5亿 低滑点 vs 百亿级 爆发 (NO CARDS!)
        // =====================================================================
        var safeTagA = clamp01(seg(pm, 0.16, 0.26));
        if (safeTagA > 0.01) {
          drawTag(ctx, '1-5亿', R.x + 30, R.bot - 9, {
            size: 9.5, color: C.down, weight: 'bold', mono: true, alpha: safeTagA
          });
          drawTag(ctx, '低滑点', xQ(0.044), yImp(4.2), {
            size: 10.5, color: C.fut, align: 'left', weight: 'bold', alpha: safeTagA
          });
        }

        if (redlineBreach > 0.05) {
          var expX = xQ(0.155);
          drawTag(ctx, '百亿级', expX, yImp(7.6), {
            size: 12, color: C.up, weight: 'bold', alpha: redlineBreach
          });
          drawTag(ctx, '高冲击', expX, yImp(6.0), {
            size: 10.5, color: C.spot, weight: '600', alpha: redlineBreach
          });
          if (finaleProg > 0.05) {
            drawMathSafe(ctx, '18.7\\,\\text{bps}', expX, yImp(4.2), {
              size: 11.5, color: C.ivory, align: 'center', baseline: 'middle', alpha: finaleProg
            });
          }
        }

        if (shake) shake.restore(ctx);
        ctx.restore();

        if (vigImpulse > 0.01 && typeof root.drawVignettePulse === 'function') {
          root.drawVignettePulse(ctx, w, h, vigImpulse, '#ef5350');
        }
      }
    });

    return state;
  };
})(typeof window !== 'undefined' ? window : globalThis);
