/**
 * Scene 27 (#w-deep-itm-iv): 深度实值合约隐含波动率乘性比例外推
 * 3-Act 3Blue1Brown Stage (zoom = 1.0, ONE focal point per beat, inactive context <= 0.15, ZERO PPT boxes/cards):
 *   Act 1 (0.00..0.30): 510050 tight GBM TV K-line plunges K=3.10 -> S_t=2.60 (深实值 ITM),
 *                       expanding Volatility Smile (K/S vs IV 0..200%) with ATM 88% vs Deep-ITM 141% (+53% 偏度溢价).
 *   Act 2 (0.30..0.64): K-line docks & dims (<= 0.15) via tweenTransform; T=0..T+5 IV evolution shows
 *                       market panic flat (Delta ln sigma = 0, IV_atm = 88%) while naive ATM overwrite drops
 *                       off a cliff 141% -> 88% (-53% 虚假骤降) with guarded applyImpactShake & drawImpactFlash.
 *   Act 3 (0.64..1.00): Center-top KaTeX formula with animated golden cancel slashes striking out 88%/88%,
 *                       proving Delta ln sigma = 0 stays flat at 141% and +15.37% shock (x1.166) lifts
 *                       88% -> 102.6% (purple panic K-line) and scales 141% -> 164.4% inside [5%, 200%].
 *
 * Registers: window.SCENE_STUDIO['w-deep-itm-iv']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    rail: 'rgba(148, 163, 184, 0.15)',
    axis: 'rgba(148, 163, 184, 0.42)',
    grid: 'rgba(148, 163, 184, 0.09)',
    gold: '#f7b731',
    up: '#ef5350',
    down: '#26a69a',
    cyan: '#38bdf8',
    ref: '#7dd3fc',
    put: '#c084fc',
    indigo: '#818cf8',
    errRed: '#f43f5e',
    okGreen: '#34d399',
    ivory: '#f8fafc',
    num: '#e2e8f0',
    title: '#94a3b8',
    muted: '#64748b',
    halo: 'rgba(11, 15, 25, 0.88)'
  };

  var FONT_UI = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  var FONT_MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seg(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp((p - a) / (b - a), 0, 1);
  }

  function easeOutCubic(t) {
    var u = 1 - clamp(t, 0, 1);
    return 1 - u * u * u;
  }

  function easeInOutCubic(t) {
    var x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr);
    }
  }

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11.5) + 'px ' + (o.mono ? FONT_MONO : FONT_UI);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    drawTag(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, opts);
    return { width: 54, height: 14 };
  }

  function measureMathSafe(ctx, expr, opts) {
    if (typeof root.measureMath === 'function') {
      return root.measureMath(ctx, expr, opts || {});
    }
    return { width: String(expr).length * 6.5, height: 18, ascent: 12, descent: 6 };
  }

  // Borderless dark halo backdrop behind floating numbers/tags (ZERO PPT card borders!)
  function drawHalo(ctx, cx, cy, w, h) {
    var r = Math.min(5, h * 0.45);
    var x = cx - w * 0.5;
    var y = cy - h * 0.5;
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
    ctx.fillStyle = C.halo;
    ctx.fill();
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 2) return;
    var ang = Math.atan2(dy, dx);
    var hl = headLen || 6.5;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(ang - 0.42), y2 - hl * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hl * Math.cos(ang + 0.42), y2 - hl * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawVerticalBracket(ctx, x, yTop, yBot, dir, color, lw) {
    var jaw = 7 * (dir >= 0 ? 1 : -1);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - jaw, yTop);
    ctx.lineTo(x, yTop);
    ctx.lineTo(x, yBot);
    ctx.lineTo(x - jaw, yBot);
    ctx.stroke();
    ctx.restore();
  }

  function tweenRectSafe(ctx, progress, fromRect, toRect, drawFn) {
    if (typeof root.tweenTransform === 'function') {
      return root.tweenTransform(ctx, progress, fromRect, toRect, drawFn);
    }
    var p = easeInOutCubic(clamp(progress, 0, 1));
    var cur = {
      x: lerp(fromRect.x, toRect.x, p),
      y: lerp(fromRect.y, toRect.y, p),
      w: lerp(fromRect.w, toRect.w, p),
      h: lerp(fromRect.h, toRect.h, p)
    };
    if (typeof drawFn === 'function') drawFn(ctx, cur, p);
    return cur;
  }

  // 28 realistic 510050 GBM candles via window.genBrownianCandles:
  // 10 calm days near strike K = 3.10 + 18 panic plunge days down to S_t = 2.60
  function buildSpotPlungeCandles() {
    if (typeof root.genBrownianCandles === 'function') {
      var calm = root.genBrownianCandles(10, {
        start: 3.115,
        end: 3.100,
        vol: 0.0085,
        seed: 2713
      });
      var crash = root.genBrownianCandles(18, {
        start: 3.100,
        end: 2.600,
        vol: 0.0175,
        seed: 2813,
        shocks: [
          { idx: 1, ret: -0.036 },
          { idx: 6, ret: -0.042 },
          { idx: 12, ret: -0.031 }
        ]
      });
      return calm.concat(crash);
    }
    var out = [];
    var prev = 3.11;
    for (var i = 0; i < 28; i++) {
      var target = i < 10 ? 3.10 + Math.sin(i * 0.9) * 0.016 : lerp(3.10, 2.60, (i - 9) / 18);
      var c = i === 9 ? 3.10 : (i === 27 ? 2.60 : target);
      out.push({ o: prev, h: Math.max(prev, c) + 0.016, l: Math.min(prev, c) - 0.016, c: c });
      prev = c;
    }
    return out;
  }

  // 25 tight-spaced panic-index IV shock candles (T=0 -> T+5): 88.0% -> 102.62% (Delta ln sigma = +15.37%, x1.166)
  function buildPanicIvCandles(startIv, endIv) {
    if (typeof root.genBrownianCandles === 'function') {
      var arr = root.genBrownianCandles(25, {
        start: startIv,
        end: endIv,
        vol: 0.0105,
        seed: 2788,
        shocks: [
          { idx: 5, ret: 0.028 },
          { idx: 13, ret: 0.034 },
          { idx: 20, ret: 0.025 }
        ]
      });
      arr[0].o = startIv;
      arr[arr.length - 1].c = endIv;
      return arr;
    }
    var out = [];
    var prev = startIv;
    for (var i = 0; i < 25; i++) {
      var c = lerp(startIv, endIv, (i + 1) / 25);
      out.push({ o: prev, h: Math.max(prev, c) + 1.1, l: Math.min(prev, c) - 0.9, c: c });
      prev = c;
    }
    return out;
  }

  root.SCENE_STUDIO['w-deep-itm-iv'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var K_STRIKE = 3.10;
    var S_DEEP = 2.60;
    var M_DEEP = K_STRIKE / S_DEEP;         // 1.1923077
    var IV_ATM = 88.0;                      // Market ATM IV (%)
    var IV_OPT = 141.0;                     // Held deep-ITM contract IV (%)
    var SKEW_PREM = IV_OPT - IV_ATM;        // +53.0%
    var DLOG_SHOCK = 0.1537;                // Scenario #6 crisis IV shock (+15.37%)
    var SHOCK_MULT = Math.exp(DLOG_SHOCK);  // 1.166141 (~ x1.166)
    var IV_ATM_SHOCK = IV_ATM * SHOCK_MULT; // 102.62%
    var IV_OPT_SHOCK = IV_OPT * SHOCK_MULT; // 164.43% (~ 164.4%)
    var IV_FLOOR = 5.0;
    var IV_CEIL = 200.0;

    var spotCandles = buildSpotPlungeCandles();
    var panicIvCandles = buildPanicIvCandles(IV_ATM, IV_ATM_SHOCK);

    // Volatility Smile / Skew curve in Act 1 (left-high deep ITM 141%, ATM 88%, right-low OTM)
    function smileAtMoneyness(m) {
      if (m >= 1.0) {
        return IV_ATM + SKEW_PREM * Math.pow((m - 1.0) / (M_DEEP - 1.0), 1.28);
      }
      return IV_ATM + 15.0 * Math.pow((1.0 - m) / 0.12, 1.5);
    }

    var BASE_W = 920;
    var BASE_H = 420;

    var RECT_KLINE_ACT1 = { x: 56, y: 54, w: 300, h: 300 };
    var RECT_KLINE_DOCK = { x: 38, y: 92, w: 174, h: 256 };

    var RECT_EVOL_ACT2 = { x: 274, y: 84, w: 594, h: 274 };
    var RECT_EVOL_ACT3 = { x: 274, y: 102, w: 594, h: 256 };

    var SUBTITLES = [
      { p0: 0.000, p1: 0.280, text: '对期权做情景重定价前，要先处理深实值合约的隐波偏度问题：当 $510050$ 暴跌至 $S_t = 2.60 \\ll K = 3.10$ 时，市场平值隐波是 $\\text{IV}_{\\text{atm}} = 88\\%$，但手持深实值认沽合约因为波动率微笑左偏，隐波高达 $\\sigma_{\\text{opt}} = 141\\%$，自带 $+53\\%$ 的偏度溢价。' },
      { p0: 0.280, p1: 0.620, text: '如果直接拿市场平值隐波 $88\\% \\cdot e^{\\Delta\\ln\\sigma}$ 覆盖合约隐波，就会踩进严重陷阱：哪怕市场恐慌完全没变（$\\Delta\\ln\\sigma = 0$），合约隐波也会凭空摔到 $88\\%$，制造出 $-53\\%$ 的虚假骤降，大幅低估期权的对冲价值。' },
      { p0: 0.620, p1: 0.770, text: '解法是乘性比例外推：$IV_{\\text{new}} = IV_t \\cdot (\\hat{\\sigma}/\\sigma)$。分子分母里的平值基准 $88\\%$ 恰好约掉，完整保住合约原本的 $141\\%$ 偏度起点——当 $\\Delta\\ln\\sigma = 0$ 时，合约隐波稳稳维持在 $141\\%$，零断层。' },
      { p0: 0.770, p1: 1.010, text: '一旦遇到暴跌期的恐慌飙升（$\\Delta\\ln\\sigma = +15.37\\%$，即放大 $\\times 1.166$），市场平值隐波从 $88\\%$ 冲上 $102.6\\%$，深实值合约也按同比例从 $141\\%$ 抬升到 $164.4\\%$，落在 $[5\\%,\\, 200\\%]$ 合理区间内，真实还原危机时的波动率微笑上翘。' }
    ];

    return root.createStudioStage(el, {
      height: 420,
      duration: 11.4,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, state) {
        // Background
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        // Uniform zoom = 1.0 viewport fit
        var scale = Math.min(w / BASE_W, h / BASE_H);
        var ox = (w - BASE_W * scale) * 0.5;
        var oy = (h - BASE_H * scale) * 0.5;

        // Guarded impact shake during Act 2 cliff crash (p in [0.455, 0.535])
        var cliffImpactT = seg(p, 0.455, 0.535);
        var shakeImpulse = (cliffImpactT > 0 && cliffImpactT < 1)
          ? Math.sin(cliffImpactT * Math.PI) * (1 - 0.55 * cliffImpactT)
          : 0;

        var shake = null;
        if (shakeImpulse > 0.01 && typeof root.applyImpactShake === 'function') {
          shake = root.applyImpactShake(ctx, shakeImpulse, t, { maxAmp: 4.2, freq: 46 });
        }

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(scale, scale);

        // Beat transitions
        var pDock = seg(p, 0.28, 0.36);            // Act 1 -> Act 2 stage dock
        var pAct3Shift = seg(p, 0.62, 0.69);       // Act 2 -> Act 3 hero formula shift
        var act1Alpha = 1.0 - easeInOutCubic(seg(p, 0.28, 0.35));
        var klineAlpha = lerp(1.0, 0.14, easeInOutCubic(pDock)); // Dimmed <= 0.15 in Acts 2 & 3!
        var evolAlpha = easeInOutCubic(seg(p, 0.30, 0.37));

        // =====================================================================
        // LEFT PANE: 510050 Tight GBM TV K-Line (Act 1 Hero -> Docked <= 0.15)
        // =====================================================================
        tweenRectSafe(ctx, pDock, RECT_KLINE_ACT1, RECT_KLINE_DOCK, function (c, kr) {
          var pMin = 2.48;
          var pMax = 3.24;
          function mapPY(val) {
            return kr.y + kr.h - ((val - pMin) / (pMax - pMin)) * kr.h;
          }

          var pPlunge = easeInOutCubic(seg(p, 0.01, 0.15));
          var nTot = spotCandles.length;
          var exactIdx = lerp(9, nTot - 1, pPlunge);
          var visCount = Math.max(10, Math.min(nTot, Math.floor(exactIdx) + 1));
          var frac = exactIdx - Math.floor(exactIdx);
          var activeCandles = [];
          for (var ci = 0; ci < visCount; ci++) {
            var sc = spotCandles[ci];
            if (ci === visCount - 1 && visCount < nTot && frac > 0.01) {
              var curClose = lerp(sc.o, sc.c, frac);
              activeCandles.push({
                o: sc.o,
                h: Math.max(sc.o, curClose, lerp(sc.o, sc.h, frac)),
                l: Math.min(sc.o, curClose, lerp(sc.o, sc.l, frac)),
                c: curClose
              });
            } else {
              activeCandles.push(sc);
            }
          }

          var lastC = activeCandles[activeCandles.length - 1];
          var spotCur = lastC.c;
          var stepC = kr.w / nTot;
          var activeCX = kr.x + (activeCandles.length - 0.5) * stepC;
          var yStrike = mapPY(K_STRIKE);
          var ySpot = mapPY(spotCur);

          c.save();
          c.globalAlpha = klineAlpha;

          // Header micro-tags
          drawTag(c, '510050', kr.x, kr.y - 22, { size: 12, color: C.cyan, weight: '700', mono: true });
          if (kr.w > 220) {
            drawTag(c, '暴跌入深实值', kr.x + 56, kr.y - 22, { size: 11, color: C.down, weight: '700' });
            drawMathSafe(c, 'S_t \\ll K', kr.x + kr.w, kr.y - 22, {
              size: 12, color: C.put, weight: 'bold', align: 'right', baseline: 'middle'
            });
          } else {
            drawMathSafe(c, 'S_t \\ll K', kr.x + kr.w, kr.y - 22, {
              size: 10.5, color: C.put, weight: 'bold', align: 'right', baseline: 'middle'
            });
          }

          // Price grid & Y ticks
          var pTicks = kr.w > 220 ? [2.50, 2.60, 2.80, 3.00, 3.10, 3.20] : [2.60, 3.10];
          for (var pti = 0; pti < pTicks.length; pti++) {
            var pv = pTicks[pti];
            var py = mapPY(pv);
            var isK = Math.abs(pv - K_STRIKE) < 0.001;
            c.strokeStyle = isK ? 'rgba(192,132,252,0.22)' : C.grid;
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(kr.x, py);
            c.lineTo(kr.x + kr.w, py);
            c.stroke();
            drawTag(c, pv.toFixed(2), kr.x - 6, py, {
              size: 9.5,
              color: isK ? C.put : C.muted,
              align: 'right',
              mono: true,
              weight: isK ? '700' : '500'
            });
          }

          // Axis spines
          c.strokeStyle = C.axis;
          c.lineWidth = 1.2;
          c.beginPath();
          c.moveTo(kr.x, kr.y);
          c.lineTo(kr.x, kr.y + kr.h);
          c.lineTo(kr.x + kr.w, kr.y + kr.h);
          c.stroke();

          // Day ticks
          if (kr.w > 220) {
            var dTicks = [0, 9, 18, 27];
            for (var dti = 0; dti < dTicks.length; dti++) {
              var di = dTicks[dti];
              drawMathSafe(c, 'D_{' + di + '}', kr.x + (di + 0.5) * stepC, kr.y + kr.h + 15, {
                size: 10, color: C.muted, align: 'center', baseline: 'middle'
              });
            }
          }

          // Translucent deep-ITM band between K = 3.10 and S_t
          if (spotCur < K_STRIKE - 0.02) {
            var itmGrad = c.createLinearGradient(0, yStrike, 0, ySpot);
            itmGrad.addColorStop(0, 'rgba(192, 132, 252, 0.05)');
            itmGrad.addColorStop(1, 'rgba(38, 166, 154, 0.16)');
            c.fillStyle = itmGrad;
            c.fillRect(kr.x + 10 * stepC, yStrike, Math.max(4, activeCX - (kr.x + 10 * stepC)), ySpot - yStrike);
          }

          // Tight TradingView candles (compactWhenSparse: false keeps shoulder-to-shoulder pitch)
          if (typeof root.drawTVCandles === 'function') {
            var sliceW = kr.w * (activeCandles.length / nTot);
            root.drawTVCandles(c, activeCandles, kr.x, kr.y, sliceW, kr.h, {
              gridLines: 0,
              compactWhenSparse: false,
              upColor: C.up,
              downColor: C.down,
              minPrice: pMin,
              maxPrice: pMax,
              highlightIdx: activeCandles.length - 1,
              highlightColor: 'rgba(192, 132, 252, 0.10)'
            });
          }

          // Dashed horizontal Strike Line K = 3.10
          setDashSafe(c, [5, 4]);
          c.strokeStyle = C.put;
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(kr.x, yStrike);
          c.lineTo(kr.x + kr.w, yStrike);
          c.stroke();
          setDashSafe(c, []);

          if (kr.w > 220) {
            drawHalo(c, kr.x + kr.w - 30, yStrike - 12, 56, 16);
            drawMathSafe(c, 'K = 3.10', kr.x + kr.w - 4, yStrike - 12, {
              size: 11, color: C.put, weight: 'bold', align: 'right', baseline: 'middle'
            });

            // Vertical deep-ITM plunge arrow
            if (spotCur < K_STRIKE - 0.08) {
              var arrX = kr.x + 10.6 * stepC;
              drawArrow(c, arrX, yStrike + 3, arrX, ySpot - 3, C.put, 1.5, 5.5);
              if (ySpot - yStrike > 42) {
                var midY = (yStrike + ySpot) * 0.5;
                drawHalo(c, arrX + 34, midY, 60, 16);
                drawTag(c, '深实值 ITM', arrX + 34, midY, { size: 10, color: C.put, weight: '700', align: 'center' });
              }
            }

            // Live spot dot & label
            c.fillStyle = C.down;
            c.beginPath();
            c.arc(activeCX, ySpot, 4.5, 0, Math.PI * 2);
            c.fill();
            c.strokeStyle = C.ivory;
            c.lineWidth = 1.4;
            c.stroke();

            var sTagX = clamp(activeCX - 18, kr.x + 36, kr.x + kr.w - 36);
            var sTagY = clamp(ySpot + 17, kr.y + 16, kr.y + kr.h - 12);
            drawHalo(c, sTagX, sTagY, 64, 17);
            drawMathSafe(c, 'S_t = ' + spotCur.toFixed(2), sTagX, sTagY, {
              size: 11, color: C.ivory, weight: 'bold', align: 'center', baseline: 'middle'
            });
          }

          c.restore();
        });

        // Subtle vertical hairline divider
        ctx.save();
        ctx.strokeStyle = C.rail;
        ctx.lineWidth = 1;
        var divX = lerp(374, 226, easeInOutCubic(pDock));
        ctx.beginPath();
        ctx.moveTo(divX, 24);
        ctx.lineTo(divX, 396);
        ctx.stroke();
        ctx.restore();

        // =====================================================================
        // ACT 1 RIGHT PANE (p = 0.00..0.35): Volatility Smile / Skew (141% vs 88%)
        // =====================================================================
        if (act1Alpha > 0.01) {
          var sx = 432, sy = 54, sw = 446, sh = 300;
          var mLeft = 1.25;
          var mRight = 0.87;
          function mapMX(m) {
            return sx + ((mLeft - m) / (mLeft - mRight)) * sw;
          }
          function mapSY(iv) {
            return sy + sh - (iv / 200.0) * sh;
          }

          var pSmileReveal = easeOutCubic(seg(p, 0.02, 0.16));
          var pAnchors = easeOutCubic(seg(p, 0.11, 0.21));
          var pBracket = easeOutCubic(seg(p, 0.16, 0.26));

          ctx.save();
          ctx.globalAlpha = act1Alpha;

          // Header
          drawTag(ctx, '波动率微笑偏度', sx, sy - 22, { size: 12.5, color: C.ivory, weight: '700' });
          drawMathSafe(ctx, 'K/S \\to \\text{IV}', sx + sw, sy - 22, {
            size: 11.5, color: C.title, align: 'right', baseline: 'middle'
          });

          // Y ticks (0%..200% always visible in Act 1)
          var sYTicks = [0, 50, 100, 150, 200];
          for (var syi = 0; syi < sYTicks.length; syi++) {
            var sv = sYTicks[syi];
            var syy = mapSY(sv);
            ctx.strokeStyle = sv === 200 ? 'rgba(52, 211, 153, 0.38)' : C.grid;
            ctx.lineWidth = sv === 200 ? 1.2 : 1;
            setDashSafe(ctx, sv === 200 ? [5, 4] : []);
            ctx.beginPath();
            ctx.moveTo(sx, syy);
            ctx.lineTo(sx + sw, syy);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawMathSafe(ctx, sv + '\\%', sx - 8, syy, {
              size: 10, color: sv === 200 ? C.okGreen : C.muted, align: 'right', baseline: 'middle'
            });
          }

          // X ticks (K/S)
          var sXTicks = [1.25, 1.19, 1.10, 1.00, 0.90];
          for (var sxi = 0; sxi < sXTicks.length; sxi++) {
            var mv = sXTicks[sxi];
            var mVal = Math.abs(mv - 1.19) < 0.001 ? M_DEEP : mv;
            var mx = mapMX(mVal);
            var isKeyM = (Math.abs(mv - 1.19) < 0.001 || Math.abs(mv - 1.00) < 0.001);
            ctx.strokeStyle = isKeyM ? 'rgba(148,163,184,0.22)' : C.grid;
            ctx.lineWidth = isKeyM ? 1.1 : 1;
            setDashSafe(ctx, isKeyM ? [4, 4] : []);
            ctx.beginPath();
            ctx.moveTo(mx, sy);
            ctx.lineTo(mx, sy + sh);
            ctx.stroke();
            setDashSafe(ctx, []);
            drawTag(ctx, mv.toFixed(2), mx, sy + sh + 15, {
              size: 10,
              color: Math.abs(mv - 1.19) < 0.001 ? C.gold : (Math.abs(mv - 1.00) < 0.001 ? C.cyan : C.muted),
              align: 'center',
              mono: true,
              weight: isKeyM ? '700' : '500'
            });
          }

          // Axis spines
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy + sh);
          ctx.lineTo(sx + sw, sy + sh);
          ctx.stroke();

          // X micro-tags
          drawTag(ctx, '深实值', mapMX(1.20), sy + sh + 34, { size: 10.5, color: C.gold, align: 'center', weight: '700' });
          drawTag(ctx, '平值', mapMX(1.00), sy + sh + 34, { size: 10.5, color: C.cyan, align: 'center', weight: '700' });
          drawMathSafe(ctx, 'K/S', sx + sw, sy + sh + 34, { size: 11, color: C.title, align: 'right', baseline: 'middle' });

          // Volatility Smile / Skew curve
          var smileGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
          smileGrad.addColorStop(0, C.gold);
          smileGrad.addColorStop(0.45, C.put);
          smileGrad.addColorStop(1, C.cyan);

          var nPts = 64;
          var drawPts = Math.max(2, Math.floor(nPts * pSmileReveal));
          ctx.strokeStyle = smileGrad;
          ctx.lineWidth = 2.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (var si = 0; si <= drawPts; si++) {
            var sm = lerp(0.88, 1.24, si / nPts);
            var sxx = mapMX(sm);
            var syy2 = mapSY(smileAtMoneyness(sm));
            if (si === 0) ctx.moveTo(sxx, syy2);
            else ctx.lineTo(sxx, syy2);
          }
          ctx.stroke();

          // Two unmistakable anchor points: Market ATM (88%) & Held Deep-ITM Put (141%)
          var xAtmS = mapMX(1.00);
          var yAtmS = mapSY(IV_ATM);
          var xOptS = mapMX(M_DEEP);
          var yOptS = mapSY(IV_OPT);

          if (pAnchors > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1Alpha * pAnchors;

            // Subtle dashed connector from plunged spot S_t = 2.60 on K-line -> 141% gold anchor
            setDashSafe(ctx, [4, 4]);
            ctx.strokeStyle = 'rgba(247, 183, 49, 0.36)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(RECT_KLINE_ACT1.x + RECT_KLINE_ACT1.w - 4, RECT_KLINE_ACT1.y + RECT_KLINE_ACT1.h * 0.84);
            ctx.bezierCurveTo(394, 300, 420, yOptS, xOptS - 7, yOptS);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Cyan ATM dot: IV_atm = 88% (K = S = 2.60)
            ctx.fillStyle = C.cyan;
            ctx.beginPath();
            ctx.arc(xAtmS, yAtmS, 5.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = C.ivory;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            drawHalo(ctx, xAtmS, yAtmS + 26, 98, 22);
            drawMathSafe(ctx, '\\text{IV}_{\\text{atm}} = 88\\%', xAtmS, yAtmS + 26, {
              size: 11.5, color: C.cyan, weight: 'bold', align: 'center', baseline: 'middle'
            });

            // Bright gold Deep-ITM dot: sigma_opt = 141% (K = 3.10)
            ctx.fillStyle = 'rgba(247, 183, 49, 0.25)';
            ctx.beginPath();
            ctx.arc(xOptS, yOptS, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = C.gold;
            ctx.beginPath();
            ctx.arc(xOptS, yOptS, 5.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = C.ivory;
            ctx.lineWidth = 1.6;
            ctx.stroke();

            drawHalo(ctx, xOptS + 52, yOptS - 24, 112, 22);
            drawMathSafe(ctx, '\\sigma_{\\text{opt}} = 141\\%', xOptS + 52, yOptS - 24, {
              size: 12, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
            });

            ctx.restore();
          }

          // Golden vertical skew premium bracket: +53% 偏度溢价 (in wide-open right air)
          if (pBracket > 0.01) {
            ctx.save();
            ctx.globalAlpha = act1Alpha * pBracket;
            var brX = sx + sw - 96; // x = 782, open space clear of curve
            var curTopY = lerp(yAtmS, yOptS, pBracket);

            // Horizontal dashed projection guides to the bracket
            setDashSafe(ctx, [4, 4]);
            ctx.strokeStyle = 'rgba(247, 183, 49, 0.45)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(xOptS + 8, yOptS);
            ctx.lineTo(brX, yOptS);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
            ctx.beginPath();
            ctx.moveTo(xAtmS + 8, yAtmS);
            ctx.lineTo(brX, yAtmS);
            ctx.stroke();
            setDashSafe(ctx, []);

            // Vertical golden caliper bracket
            drawVerticalBracket(ctx, brX, curTopY, yAtmS, 1, C.gold, 2.0);
            drawArrow(ctx, brX - 14, yAtmS - 4, brX - 14, curTopY + 4, C.gold, 1.5, 5.5);

            var midBrY = (yOptS + yAtmS) * 0.5;
            drawHalo(ctx, brX + 46, midBrY, 86, 32);
            drawMathSafe(ctx, '+53\\%', brX + 46, midBrY - 8, {
              size: 12.5, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
            });
            drawTag(ctx, '偏度溢价', brX + 46, midBrY + 9, {
              size: 10.5, color: C.gold, weight: '700', align: 'center'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 & ACT 3 HERO ARENA: T = 0 -> T + 5 IV Evolution (0%..200% Corridor)
        // =====================================================================
        if (evolAlpha > 0.01) {
          tweenRectSafe(ctx, pAct3Shift, RECT_EVOL_ACT2, RECT_EVOL_ACT3, function (c, er) {
            var ivMaxAxis = 205.0;
            function mapEY(iv) {
              return er.y + er.h - (iv / ivMaxAxis) * er.h;
            }
            var tStartX = er.x + 20;
            var tEndX = er.x + er.w - 64; // leave right lane inside arena for crisp endpoint callouts
            function mapTX(day) {
              return tStartX + (day / 5.0) * (tEndX - tStartX);
            }

            var y200 = mapEY(IV_CEIL);
            var y164 = mapEY(IV_OPT_SHOCK);
            var y141 = mapEY(IV_OPT);
            var y102 = mapEY(IV_ATM_SHOCK);
            var y88 = mapEY(IV_ATM);
            var y5 = mapEY(IV_FLOOR);

            var xT0 = mapTX(0);
            var xT1 = mapTX(1);
            var xT5 = mapTX(5);

            c.save();
            c.globalAlpha = evolAlpha;

            // Emerald [5%, 200%] physical guardrail corridor shading
            var act3Vis = easeInOutCubic(seg(p, 0.64, 0.72));
            c.fillStyle = act3Vis > 0.05 ? 'rgba(52, 211, 153, 0.045)' : 'rgba(148, 163, 184, 0.02)';
            c.fillRect(er.x, y200, er.w, y5 - y200);

            // Y-axis ticks & guardrails (5%, 50%, 88%, 141%, 200%)
            var eYTicks = [
              { v: 5,   col: C.okGreen, bound: true },
              { v: 50,  col: C.muted,   bound: false },
              { v: 88,  col: C.cyan,    bound: false },
              { v: 141, col: C.gold,    bound: false },
              { v: 200, col: C.okGreen, bound: true }
            ];
            for (var eyi = 0; eyi < eYTicks.length; eyi++) {
              var tk = eYTicks[eyi];
              var yy = mapEY(tk.v);
              c.strokeStyle = tk.bound ? 'rgba(52, 211, 153, 0.62)' : C.grid;
              c.lineWidth = tk.bound ? 1.4 : 1;
              setDashSafe(c, tk.bound ? [6, 4] : []);
              c.beginPath();
              c.moveTo(er.x, yy);
              c.lineTo(er.x + er.w, yy);
              c.stroke();
              setDashSafe(c, []);
              drawMathSafe(c, tk.v + '\\%', er.x - 8, yy, {
                size: 10,
                color: tk.col,
                align: 'right',
                baseline: 'middle',
                weight: (tk.bound || tk.v === 141 || tk.v === 88) ? 'bold' : 'normal'
              });
            }

            // X-axis T=0 .. T+5 vertical grid & ticks
            for (var d = 0; d <= 5; d++) {
              var xd = mapTX(d);
              c.strokeStyle = d === 0 ? 'rgba(148,163,184,0.22)' : C.grid;
              c.lineWidth = 1;
              c.beginPath();
              c.moveTo(xd, er.y);
              c.lineTo(xd, er.y + er.h);
              c.stroke();
              drawMathSafe(c, d === 0 ? 'T=0' : 'T+' + d, xd, er.y + er.h + 15, {
                size: 10, color: (d === 0 || d === 5) ? C.ivory : C.muted, align: 'center', baseline: 'middle'
              });
            }

            // Axis spines
            c.strokeStyle = C.axis;
            c.lineWidth = 1.2;
            c.beginPath();
            c.moveTo(er.x, er.y);
            c.lineTo(er.x, er.y + er.h);
            c.lineTo(er.x + er.w, er.y + er.h);
            c.stroke();

            // -----------------------------------------------------------------
            // ACT 2 (p = 0.30..0.64): Naive ATM Overwrite Cliff (141% -> 88%)
            // -----------------------------------------------------------------
            var act2Focus = 1.0 - easeInOutCubic(seg(p, 0.63, 0.70));
            var act2GhostAlpha = lerp(1.0, 0.13, easeInOutCubic(seg(p, 0.63, 0.70))); // dims <= 0.15 in Act 3!

            // Act 2 Header (fades cleanly out when Act 3 Hero Formula enters)
            if (act2Focus > 0.02) {
              c.save();
              c.globalAlpha = evolAlpha * act2Focus;
              drawTag(c, '陷阱：直接平值覆盖', er.x, 34, { size: 13, color: C.errRed, weight: '700' });
              drawMathSafe(c, '\\sigma_{\\text{错}} = 88\\% \\cdot e^{\\Delta\\ln\\sigma}', er.x + er.w, 34, {
                size: 13.5, color: C.errRed, weight: 'bold', align: 'right', baseline: 'middle'
              });
              c.restore();
            }

            // Flat Market ATM IV = 88% (Delta ln sigma = 0)
            var pFlatLine = easeOutCubic(seg(p, 0.34, 0.43));
            var pShockReveal = easeInOutCubic(seg(p, 0.77, 0.89));
            var flatAtmAlpha = lerp(1.0, 0.28, pShockReveal);
            if (pFlatLine > 0.01) {
              c.save();
              c.globalAlpha = evolAlpha * flatAtmAlpha;
              c.strokeStyle = C.cyan;
              c.lineWidth = 2.0;
              setDashSafe(c, pShockReveal > 0.1 ? [5, 4] : []);
              c.beginPath();
              c.moveTo(xT0, y88);
              c.lineTo(lerp(xT0, xT5, pFlatLine), y88);
              c.stroke();
              setDashSafe(c, []);

              // ATM start dot
              c.fillStyle = C.cyan;
              c.beginPath();
              c.arc(xT0, y88, 4.5, 0, Math.PI * 2);
              c.fill();

              if (act2Focus > 0.15 && pFlatLine > 0.75) {
                var midFlatX = mapTX(3.2);
                drawHalo(c, midFlatX, y88 + 20, 142, 18);
                drawMathSafe(c, '\\Delta\\ln\\sigma = 0\\;\\;(\\text{恐慌不变})', midFlatX, y88 + 20, {
                  size: 11, color: C.cyan, weight: 'bold', align: 'center', baseline: 'middle'
                });
              }
              c.restore();
            }

            // Naive overwrite cliff path: 141% at T=0 -> plummets to 88% at T+1 -> flat 88% to T+5
            var pDrop = easeInOutCubic(seg(p, 0.42, 0.49));
            var pTailRed = easeOutCubic(seg(p, 0.49, 0.56));
            if (pDrop > 0.01) {
              c.save();
              c.globalAlpha = evolAlpha * act2GhostAlpha;

              // Shaded phantom IV crush gap between 141% and 88%
              if (act2Focus > 0.05) {
                var redGrad = c.createLinearGradient(0, y141, 0, y88);
                redGrad.addColorStop(0, 'rgba(244, 63, 94, 0.05)');
                redGrad.addColorStop(1, 'rgba(244, 63, 94, 0.24)');
                c.fillStyle = redGrad;
                var fillEndX = lerp(xT1, xT5, pTailRed);
                c.fillRect(xT1, y141, Math.max(2, fillEndX - xT1), y88 - y141);
              }

              // Crimson cliff curve
              c.strokeStyle = C.errRed;
              c.lineWidth = act2Focus > 0.3 ? 3.0 : 1.6;
              setDashSafe(c, act2Focus > 0.3 ? [] : [5, 4]);
              c.beginPath();
              c.moveTo(xT0, y141);
              var dropX = lerp(xT0, xT1, pDrop);
              var dropY = lerp(y141, y88, Math.pow(pDrop, 1.55));
              c.lineTo(dropX, dropY);
              if (pTailRed > 0.01) {
                c.lineTo(lerp(xT1, xT5, pTailRed), y88);
              }
              c.stroke();
              setDashSafe(c, []);

              // Vertical crimson drop arrow & "-53% 虚假骤降 ❌" callout
              if (pDrop > 0.85 && act2Focus > 0.05) {
                drawArrow(c, xT1 + 14, y141 + 5, xT1 + 14, y88 - 5, C.errRed, 2.2, 7.0);
                var callX = mapTX(2.55);
                var callY = (y141 + y88) * 0.5;
                drawHalo(c, callX, callY, 134, 34);
                drawTag(c, '-53% 虚假骤降 ❌', callX, callY - 8, {
                  size: 12.5, color: C.errRed, weight: '700', align: 'center'
                });
                drawMathSafe(c, '88\\% \\cdot e^{0} = 88\\%', callX, callY + 10, {
                  size: 10.5, color: '#fda4af', align: 'center', baseline: 'middle'
                });
              }

              // Endpoint red dot at T+5
              if (pTailRed > 0.92 && act2Focus > 0.1) {
                c.fillStyle = C.errRed;
                c.beginPath();
                c.arc(xT5, y88, 5, 0, Math.PI * 2);
                c.fill();
                drawHalo(c, xT5 + 30, y88, 44, 17);
                drawMathSafe(c, '88\\%', xT5 + 30, y88, {
                  size: 11.5, color: C.errRed, weight: 'bold', align: 'center', baseline: 'middle'
                });
              }

              c.restore();

              // Crimson impact flash right at cliff bottom (T+1, 88%)
              var flashP = seg(p, 0.47, 0.56);
              if (flashP > 0 && flashP < 1 && typeof root.drawImpactFlash === 'function') {
                root.drawImpactFlash(c, xT1, y88, 38, flashP, { color: C.errRed, sparks: 10 });
              }
            }

            // -----------------------------------------------------------------
            // ACT 3 (p = 0.64..1.00): Multiplicative Ratio Scaling + Cancel Formula
            // -----------------------------------------------------------------
            if (act3Vis > 0.01) {
              var pCancel = easeOutCubic(seg(p, 0.68, 0.76));
              var pFlatGold = easeOutCubic(seg(p, 0.66, 0.77));
              var pLiftArrows = easeOutCubic(seg(p, 0.80, 0.90));
              var pGoldShock = easeInOutCubic(seg(p, 0.78, 0.90));

              // Center-Top Hero KaTeX Formula with animated golden cancel slashes on 88% / 88%
              c.save();
              c.globalAlpha = evolAlpha * act3Vis;
              var fCenterX = 568;
              var fCenterY = 44;
              var fSize = 15.5;
              var fullExpr = '\\sigma_{\\text{合约}} = \\mathcal{T}_{[5\\%,200\\%]}\\!\\left(141\\% \\cdot \\frac{88\\% \\cdot e^{\\Delta\\ln\\sigma}}{88\\%}\\right) = 141\\% \\cdot e^{\\Delta\\ln\\sigma}';
              var preExpr = '\\sigma_{\\text{合约}} = \\mathcal{T}_{[5\\%,200\\%]}\\!\\left(141\\% \\cdot ';
              var fracExpr = '\\frac{88\\% \\cdot e^{\\Delta\\ln\\sigma}}{88\\%}';

              drawMathSafe(c, fullExpr, fCenterX, fCenterY, {
                size: fSize, color: C.ivory, weight: 'bold', align: 'center', baseline: 'middle'
              });

              // Compute exact pixel centers of top 88% and bottom 88% for golden cancel slashes
              if (pCancel > 0.01) {
                var mFull = measureMathSafe(c, fullExpr, { size: fSize, weight: 'bold' });
                var mPre = measureMathSafe(c, preExpr, { size: fSize, weight: 'bold' });
                var mFrac = measureMathSafe(c, fracExpr, { size: fSize, weight: 'bold' });
                var m88 = measureMathSafe(c, '88\\%', { size: fSize * 0.78, weight: 'bold' });

                var fracLeft = (fCenterX - mFull.width * 0.5) + mPre.width;
                var fracMidX = fracLeft + mFrac.width * 0.5;
                var num88X = fracLeft + 3 + m88.width * 0.5;
                var num88Y = fCenterY - mFrac.height * 0.25;
                var den88X = fracMidX;
                var den88Y = fCenterY + mFrac.height * 0.25;
                var halfW = Math.max(10, m88.width * 0.55);
                var halfH = 6.5;

                c.strokeStyle = C.gold;
                c.lineWidth = 2.2;
                c.lineCap = 'round';

                // Top 88% golden cancel slash
                var s1 = clamp(pCancel * 1.35, 0, 1);
                c.beginPath();
                c.moveTo(num88X - halfW, num88Y + halfH);
                c.lineTo(lerp(num88X - halfW, num88X + halfW, s1), lerp(num88Y + halfH, num88Y - halfH, s1));
                c.stroke();

                // Bottom 88% golden cancel slash
                var s2 = clamp((pCancel - 0.25) / 0.75, 0, 1);
                if (s2 > 0) {
                  c.beginPath();
                  c.moveTo(den88X - halfW, den88Y + halfH);
                  c.lineTo(lerp(den88X - halfW, den88X + halfW, s2), lerp(den88Y + halfH, den88Y - halfH, s2));
                  c.stroke();
                }

                // Subtle micro-tag "消去" above the canceled 88%
                if (s2 > 0.7) {
                  drawTag(c, '消去', fracMidX, fCenterY - mFrac.height * 0.5 - 8, {
                    size: 9.5, color: C.gold, weight: '700', align: 'center'
                  });
                }
              }
              c.restore();

              // Step 3A: Delta ln sigma = 0 -> Stays flat at 141% (ZERO phantom cliff!)
              if (pFlatGold > 0.01) {
                c.save();
                c.globalAlpha = evolAlpha * act3Vis * lerp(1.0, 0.52, pShockReveal);
                c.strokeStyle = C.gold;
                c.lineWidth = pShockReveal > 0.2 ? 1.8 : 2.8;
                setDashSafe(c, pShockReveal > 0.2 ? [5, 4] : []);
                c.beginPath();
                c.moveTo(xT0, y141);
                c.lineTo(lerp(xT0, xT5, pFlatGold), y141);
                c.stroke();
                setDashSafe(c, []);

                if (pFlatGold > 0.72) {
                  var zeroTagX = mapTX(0.82);
                  var zeroTagY = y141 + 17;
                  drawHalo(c, zeroTagX, zeroTagY, 122, 17);
                  drawMathSafe(c, '\\Delta\\ln\\sigma = 0 \\Rightarrow 141\\%', zeroTagX, zeroTagY, {
                    size: 10.5, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
                  });
                }
                c.restore();
              }

              // Step 3B: +15.37% Crisis Shock (x1.166) -> Purple Panic K-line (88% -> 102.6%) + Gold Ribbon (141% -> 164.4%)
              if (pShockReveal > 0.01) {
                var nPanic = panicIvCandles.length;
                var visPanic = Math.max(2, Math.min(nPanic, Math.round(lerp(2, nPanic, pShockReveal))));
                var activePanic = panicIvCandles.slice(0, visPanic);
                var panicW = (xT5 - xT0) * (visPanic / nPanic);

                // Purple panic-index K-line mapped onto the exact same 0..205% IV axis!
                c.save();
                c.globalAlpha = evolAlpha * act3Vis * 0.82;
                if (typeof root.drawTVCandles === 'function') {
                  root.drawTVCandles(c, activePanic, xT0, er.y, panicW, er.h, {
                    gridLines: 0,
                    compactWhenSparse: false,
                    upColor: C.put,
                    downColor: C.indigo,
                    minPrice: 0,
                    maxPrice: ivMaxAxis
                  });
                }

                // Crisp glowing purple close ridge polyline along the panic-index K-line
                c.strokeStyle = C.put;
                c.lineWidth = 2.0;
                c.beginPath();
                for (var pi = 0; pi < activePanic.length; pi++) {
                  var px = xT0 + ((pi + 0.5) / nPanic) * (xT5 - xT0);
                  var py = mapEY(activePanic[pi].c);
                  if (pi === 0) c.moveTo(px, py);
                  else c.lineTo(px, py);
                }
                c.stroke();

                if (pShockReveal > 0.85) {
                  c.fillStyle = C.put;
                  c.beginPath();
                  c.arc(xT5, y102, 4.5, 0, Math.PI * 2);
                  c.fill();
                  drawHalo(c, xT5 + 32, y102, 54, 17);
                  drawMathSafe(c, '102.6\\%', xT5 + 32, y102, {
                    size: 10.5, color: C.put, weight: 'bold', align: 'center', baseline: 'middle'
                  });
                  drawHalo(c, mapTX(2.9), y88 + 20, 108, 17);
                  drawMathSafe(c, '\\Delta\\ln\\sigma = +15.37\\%', mapTX(2.9), y88 + 20, {
                    size: 10.5, color: C.put, weight: 'bold', align: 'center', baseline: 'middle'
                  });
                }
                c.restore();

                // Multiplier lift transfer arrows lifting ONLY x e^{Delta ln sigma} from 88% curve -> 141% curve
                if (pLiftArrows > 0.01) {
                  c.save();
                  c.globalAlpha = evolAlpha * act3Vis * pLiftArrows * 0.88;
                  var liftDays = [1.8, 3.2, 4.5];
                  for (var li = 0; li < liftDays.length; li++) {
                    var lDay = liftDays[li];
                    var lx = mapTX(lDay);
                    var fracL = lDay / 5.0;
                    var srcIv = lerp(IV_ATM, IV_ATM_SHOCK, fracL);
                    var dstIv = lerp(IV_OPT, IV_OPT_SHOCK, fracL);
                    var sySrc = mapEY(srcIv) - 8;
                    var syDst = mapEY(dstIv) + 10;
                    var curArrowTop = lerp(sySrc, syDst, pLiftArrows);
                    setDashSafe(c, [3, 3]);
                    drawArrow(c, lx, sySrc, lx, curArrowTop, C.put, 1.4, 5.2);
                    setDashSafe(c, []);
                  }
                  var multTagX = mapTX(4.5);
                  var multTagY = (y141 + y102) * 0.5 + 4;
                  drawHalo(c, multTagX + 28, multTagY, 52, 17);
                  drawMathSafe(c, '\\times 1.166', multTagX + 28, multTagY, {
                    size: 10.5, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
                  });
                  c.restore();
                }

                // Scaled Gold Deep-ITM Contract Path: 141% -> 164.4% inside [5%, 200%]
                if (pGoldShock > 0.01) {
                  c.save();
                  c.globalAlpha = evolAlpha * act3Vis;

                  // Translucent gold proportional-stretch ribbon between flat 141% and scaled 141% -> 164.4%
                  var nGold = Math.max(2, Math.round(lerp(2, nPanic, pGoldShock)));
                  var goldGrad = c.createLinearGradient(xT0, y164, xT5, y141);
                  goldGrad.addColorStop(0, 'rgba(247, 183, 49, 0.08)');
                  goldGrad.addColorStop(1, 'rgba(247, 183, 49, 0.28)');
                  c.fillStyle = goldGrad;
                  c.beginPath();
                  c.moveTo(xT0, y141);
                  for (var gi = 0; gi < nGold; gi++) {
                    var gx = xT0 + ((gi + 0.5) / nPanic) * (xT5 - xT0);
                    var ratioG = panicIvCandles[gi].c / IV_ATM;
                    var scaledIv = clamp(IV_OPT * ratioG, IV_FLOOR, IV_CEIL);
                    c.lineTo(gx, mapEY(scaledIv));
                  }
                  var lastGx = xT0 + ((nGold - 0.5) / nPanic) * (xT5 - xT0);
                  c.lineTo(lastGx, y141);
                  c.closePath();
                  c.fill();

                  // Crisp bright gold scaled trajectory
                  c.strokeStyle = C.gold;
                  c.lineWidth = 3.0;
                  c.lineCap = 'round';
                  c.lineJoin = 'round';
                  c.beginPath();
                  c.moveTo(xT0, y141);
                  for (var gj = 0; gj < nGold; gj++) {
                    var gxj = xT0 + ((gj + 0.5) / nPanic) * (xT5 - xT0);
                    var ratioGj = panicIvCandles[gj].c / IV_ATM;
                    var scaledIvJ = clamp(IV_OPT * ratioGj, IV_FLOOR, IV_CEIL);
                    c.lineTo(gxj, mapEY(scaledIvJ));
                  }
                  if (nGold === nPanic) c.lineTo(xT5, y164);
                  c.stroke();

                  // Final lock-in endpoint 164.4% + emerald corridor badge
                  if (pGoldShock > 0.88) {
                    c.fillStyle = C.gold;
                    c.beginPath();
                    c.arc(xT5, y164, 5.5, 0, Math.PI * 2);
                    c.fill();
                    c.strokeStyle = C.ivory;
                    c.lineWidth = 1.6;
                    c.stroke();

                    drawHalo(c, xT5 + 32, y164, 54, 18);
                    drawMathSafe(c, '164.4\\%', xT5 + 32, y164, {
                      size: 11.5, color: C.gold, weight: 'bold', align: 'center', baseline: 'middle'
                    });

                    drawHalo(c, mapTX(2.0), y200 + 18, 128, 18);
                    drawMathSafe(c, '[5\\%,\\, 200\\%]\\;\\text{安全护栏 ✓}', mapTX(2.0), y200 + 18, {
                      size: 10.5, color: C.okGreen, weight: 'bold', align: 'center', baseline: 'middle'
                    });
                  }
                  c.restore();

                  // Subtle emerald/gold lock flash at (T+5, 164.4%)
                  var lockFlashP = seg(p, 0.88, 0.96);
                  if (lockFlashP > 0 && lockFlashP < 1 && typeof root.drawImpactFlash === 'function') {
                    root.drawImpactFlash(c, xT5, y164, 30, lockFlashP, { color: C.okGreen, sparks: 8 });
                  }
                }
              }
            }

            // Always-visible T=0 Gold Contract Anchor Dot (141%) on top of lines
            c.fillStyle = C.gold;
            c.beginPath();
            c.arc(xT0, y141, 5.4, 0, Math.PI * 2);
            c.fill();
            c.strokeStyle = C.ivory;
            c.lineWidth = 1.5;
            c.stroke();

            c.restore();
          });
        }

        // Subtle crimson vignette pulse right on Act 2 cliff impact
        if (shakeImpulse > 0.05 && typeof root.drawVignettePulse === 'function') {
          root.drawVignettePulse(ctx, BASE_W, BASE_H, shakeImpulse * 0.75, C.errRed);
        }

        ctx.restore();
        if (shake && typeof shake.restore === 'function') {
          shake.restore(ctx);
        }
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
