/**
 * Scene 27 (#w-deep-itm-iv): 深度实值合约隐含波动率乘性比例外推
 * 3-Act, 24.0s Mathematical Documentary Cinema (780x440, #060910, click-to-pause)
 *
 * Act 1 (0.000..0.340): 510050 plunges from K = 3.10 to S_t = 2.60 (deep ITM put);
 *   Volatility Smile shows 88% ATM vs 141% Deep-ITM (+53% skew premium).
 * Act 2 (0.340..0.680): K-line docks left; under zero panic change (Delta ln sigma = 0),
 *   naive ATM overwrite drops 141% -> 88% (-53% phantom IV crush).
 * Act 3 (0.680..1.010): Multiplicative ratio formula cancels 88% / 88%, holding 141% steady
 *   when Delta ln sigma = 0 and lifting 141% -> 164.4% under +15.37% shock inside [5%, 200%].
 *
 * Registers: window.SCENE_STUDIO['w-deep-itm-iv']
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
    grid: 'rgba(148,163,184,0.10)',
    axis: 'rgba(148,163,184,0.42)',
    gold: '#f7b731',
    goldBright: '#fde68a',
    up: '#ef5350',
    down: '#26a69a',
    cyan: '#38bdf8',
    put: '#c084fc',
    errRed: '#fb7185',
    okGreen: '#34d399',
    ivory: '#f8fafc',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = 'ui-monospace,Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '当 $510050$ 跌至 $S_t=2.60$、远低于行权价 $K=3.10$ 时，已持有的深度实值认沽期权受波动率偏度影响，自身隐含波动率达 $141\\%$，较平值基准 $88\\%$ 高出 $+53\\%$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '若直接拿市场平值情景 $88\\%$ 覆盖重定价，即使未来 $5$ 日市场恐慌度毫无变化（$\\Delta\\ln\\sigma=0$），模型也会凭空从 $141\\%$ 跌落至 $88\\%$，制造 $-53\\%$ 的虚假波动率骤降。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '改用乘性比例外推精确消去平值基数后，零冲击时合约波动率稳守 $141\\%$；若遭遇 $+15.37\\%$ 危机冲击（$\\times 1.166$），则在 $[5\\%,200\\%]$ 护栏内同比例抬升至 $164.4\\%$。'
    }
  ];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(p, a, b) { return b <= a ? (p >= b ? 1 : 0) : clamp01((p - a) / (b - a)); }
  function easeOutCubic(t) { var u = 1 - clamp01(t); return 1 - u * u * u; }
  function easeInOutCubic(t) { var x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  function setDash(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash(arr || []);
  }

  function drawPill(ctx, x, y, w, h, borderCol, alpha) {
    var a = clamp01(alpha === undefined ? 1 : alpha);
    if (a <= 0.01 || w <= 0.5 || h <= 0.5) return;
    var r = Math.min(8, w * 0.5, h * 0.5);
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
    ctx.strokeStyle = borderCol || 'rgba(148,163,184,0.38)';
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.restore();
  }

  function drawText(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= o.alpha;
    ctx.font = (o.weight || 'bold') + ' ' + (o.size || 10.5) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.ivory;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    var o = opts || {};
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, o);
    }
    drawText(ctx, String(expr).replace(/[$\\{}]/g, ''), x, y, o);
    return null;
  }

  function drawGlowDot(ctx, x, y, r, color) {
    ctx.save();
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.0);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function buildSpotPlungeCandles() {
    if (typeof root.genBrownianCandles === 'function') {
      var calm = root.genBrownianCandles(10, { start: 3.115, end: 3.100, vol: 0.0085, seed: 2713 });
      var crash = root.genBrownianCandles(18, {
        start: 3.100, end: 2.600, vol: 0.0175, seed: 2813,
        shocks: [{ idx: 1, ret: -0.036 }, { idx: 6, ret: -0.042 }, { idx: 12, ret: -0.031 }]
      });
      return calm.concat(crash);
    }
    var out = [], prev = 3.11;
    for (var i = 0; i < 28; i++) {
      var target = i < 10 ? 3.10 + Math.sin(i * 0.9) * 0.016 : lerp(3.10, 2.60, (i - 9) / 18);
      var c = i === 9 ? 3.10 : (i === 27 ? 2.60 : target);
      out.push({ o: prev, h: Math.max(prev, c) + 0.016, l: Math.min(prev, c) - 0.016, c: c });
      prev = c;
    }
    return out;
  }

  root.SCENE_STUDIO['w-deep-itm-iv'] = function (el, data) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var K_STRIKE = 3.10;
    var S_DEEP = 2.60;
    var M_DEEP = K_STRIKE / S_DEEP;
    var IV_ATM = 88.0;
    var IV_OPT = 141.0;
    var SKEW_PREM = IV_OPT - IV_ATM;
    var IV_OPT_SHOCK = IV_OPT * Math.exp(0.1537); // 164.43%
    var spotCandles = buildSpotPlungeCandles();

    function smileAtMoneyness(m) {
      if (m >= 1.0) return IV_ATM + SKEW_PREM * Math.pow((m - 1.0) / (M_DEEP - 1.0), 1.28);
      return IV_ATM + 15.0 * Math.pow((1.0 - m) / 0.12, 1.5);
    }

    var stage = root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, tSec, p, st) {
        if (st) st.duration = DURATION;
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        var dockT = easeInOutCubic(seg(p, 0.32, 0.42));
        var act2In = easeOutCubic(seg(p, 0.34, 0.42));
        var act3In = easeOutCubic(seg(p, 0.67, 0.76));

        // 1. Spot K-line (left): full in Act 1, docks compactly left in Act 2 & 3
        var kx = lerp(52, 42, dockT);
        var ky = lerp(74, 92, dockT);
        var kw = lerp(266, 152, dockT);
        var kh = lerp(296, 260, dockT);
        var kAlpha = lerp(1.0, 0.32, dockT);

        ctx.save();
        ctx.globalAlpha *= kAlpha;
        var kRev = easeOutCubic(seg(p, 0.02, 0.22));
        var kCount = Math.max(4, Math.round(kRev * spotCandles.length));
        if (typeof root.drawTVCandles === 'function') {
          root.drawTVCandles(ctx, spotCandles.slice(0, kCount), kx, ky, kw * (kCount / spotCandles.length), kh, {
            minPrice: 2.52, maxPrice: 3.18, gridLines: 3, compactWhenSparse: false,
            upColor: C.up, downColor: C.down
          });
        }
        // Strike K=3.10 & Spot S_t=2.60 dashed lines
        function kPy(v) { return ky + kh - ((v - 2.52) / (3.18 - 2.52)) * kh; }
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.2;
        setDash(ctx, [4, 3]);
        ctx.beginPath();
        ctx.moveTo(kx, kPy(K_STRIKE));
        ctx.lineTo(kx + kw, kPy(K_STRIKE));
        ctx.stroke();
        setDash(ctx, []);
        drawText(ctx, 'K=3.10', kx + kw - 4, kPy(K_STRIKE) - 10, { size: 8.6, color: C.goldBright, align: 'right', mono: true });
        // Opaque dark backdrop for S=2.60 so it never collides with bottom candle bodies/wicks
        var sTagW = 46, sTagH = 16;
        var sTagX = kx + kw - sTagW - 2;
        var sTagY = kPy(S_DEEP) + 3;
        ctx.save();
        ctx.globalAlpha = 1.0;
        ctx.fillStyle = C.pillBg;
        ctx.fillRect(sTagX, sTagY, sTagW, sTagH);
        ctx.restore();
        drawPill(ctx, sTagX, sTagY, sTagW, sTagH, 'rgba(56,189,248,0.45)', 1);
        drawText(ctx, 'S=2.60', sTagX + sTagW * 0.5, sTagY + sTagH * 0.5, { size: 8.6, color: C.cyan, align: 'center', mono: true });
        ctx.restore();

        // 2. Act 1 Right: Volatility Smile (K/S vs IV)
        var smileAlpha = 1 - dockT;
        if (smileAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha *= smileAlpha;
          var sx = 376, sy = 74, sw = 356, sh = 296;
          function smX(m) { return sx + ((m - 0.88) / (1.24 - 0.88)) * sw; }
          function smY(iv) { return sy + sh - ((iv - 40) / (180 - 40)) * sh; }

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          [60, 88, 120, 141, 160].forEach(function (iv) {
            var yy = smY(iv);
            ctx.beginPath();
            ctx.moveTo(sx, yy);
            ctx.lineTo(sx + sw, yy);
            ctx.stroke();
            drawText(ctx, iv + '%', sx - 8, yy, { size: 8.8, color: C.muted, align: 'right', mono: true });
          });

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy + sh);
          ctx.lineTo(sx + sw, sy + sh);
          ctx.stroke();

          var smRev = easeOutCubic(seg(p, 0.08, 0.28));
          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          var steps = 48;
          for (var si = 0; si <= Math.round(steps * smRev); si++) {
            var m = lerp(0.90, 1.22, si / steps);
            var px = smX(m);
            var py = smY(smileAtMoneyness(m));
            if (si === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          drawGlowDot(ctx, smX(1.0), smY(IV_ATM), 4.5, C.cyan);
          drawGlowDot(ctx, smX(M_DEEP), smY(IV_OPT), 5.0, C.gold);

          // Opaque tags AFTER smile curve
          drawPill(ctx, smX(1.0) - 42, smY(IV_ATM) + 12, 84, 22, C.cyan, 1);
          drawMathSafe(ctx, '平值 $88\\%$', smX(1.0), smY(IV_ATM) + 23, { size: 9.8, color: C.cyan, align: 'center', baseline: 'middle' });

          drawPill(ctx, smX(M_DEEP) - 64, smY(IV_OPT) - 34, 114, 24, C.gold, 1);
          drawMathSafe(ctx, '深实值 $141\\%$', smX(M_DEEP) - 7, smY(IV_OPT) - 22, { size: 10.2, color: C.goldBright, align: 'center', baseline: 'middle' });

          drawPill(ctx, 376, 28, 250, 26, 'rgba(247,183,49,0.55)', 1);
          drawMathSafe(ctx, '波动率微笑偏度溢价 $+53\\%$', 501, 41, { size: 10.4, color: C.goldBright, align: 'center', baseline: 'middle' });
          ctx.restore();
        }

        // 3. Act 2 & Act 3 Right: T=0 -> T+5 Evolution Stage
        if (act2In > 0.01) {
          ctx.save();
          ctx.globalAlpha *= act2In;
          var ex = 248, ey = 96, ew = 490, eh = 278;
          function evX(u) { return ex + u * ew; }
          function evY(iv) { return ey + eh - (iv / 200) * eh; }

          // [5%, 200%] guardrail shading
          ctx.strokeStyle = 'rgba(52,211,153,0.45)';
          ctx.lineWidth = 1.1;
          setDash(ctx, [4, 3]);
          ctx.beginPath();
          ctx.moveTo(ex, evY(200));
          ctx.lineTo(ex + ew, evY(200));
          ctx.moveTo(ex, evY(5));
          ctx.lineTo(ex + ew, evY(5));
          ctx.stroke();
          setDash(ctx, []);

          // Gridlines
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          [88, 141, 164.4].forEach(function (iv) {
            var yy = evY(iv);
            ctx.beginPath();
            ctx.moveTo(ex, yy);
            ctx.lineTo(ex + ew, yy);
            ctx.stroke();
            drawText(ctx, iv.toFixed(iv === 164.4 ? 1 : 0) + '%', ex - 8, yy, { size: 8.8, color: C.slate, align: 'right', mono: true });
          });

          // Axes
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(ex, ey);
          ctx.lineTo(ex, ey + eh);
          ctx.lineTo(ex + ew, ey + eh);
          ctx.stroke();
          drawText(ctx, 'T = 0', ex + 12, ey + eh + 14, { size: 9.2, color: C.slate, mono: true });
          drawText(ctx, 'T + 5', ex + ew - 14, ey + eh + 14, { size: 9.2, color: C.slate, mono: true });

          // Market ATM baseline (88% flat in Act 2, lifts to 102.6% in Act 3 shock)
          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 1.8;
          setDash(ctx, [5, 4]);
          ctx.beginPath();
          ctx.moveTo(evX(0), evY(IV_ATM));
          ctx.lineTo(evX(1), evY(IV_ATM));
          ctx.stroke();
          setDash(ctx, []);

          // Act 2: Naive ATM overwrite cliff (141% -> 88%)
          var cliffP = easeInOutCubic(seg(p, 0.40, 0.58));
          var cliffAlpha = lerp(1.0, 0.25, act3In);
          ctx.save();
          ctx.globalAlpha *= cliffAlpha;
          ctx.strokeStyle = C.errRed;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(evX(0), evY(IV_OPT));
          ctx.lineTo(evX(lerp(0, 1, cliffP)), evY(lerp(IV_OPT, IV_ATM, cliffP)));
          ctx.stroke();
          if (cliffP > 0.2) {
            drawGlowDot(ctx, evX(cliffP), evY(lerp(IV_OPT, IV_ATM, cliffP)), 4.2, C.errRed);
          }
          ctx.restore();

          // Act 3: Multiplicative ratio extrapolation (flat 141% + shock 164.4%)
          if (act3In > 0.01) {
            var multP = easeOutCubic(seg(p, 0.72, 0.90));
            ctx.save();
            ctx.globalAlpha *= act3In;

            // Zero-shock path: stays flat at 141%
            ctx.strokeStyle = C.okGreen;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(evX(0), evY(IV_OPT));
            ctx.lineTo(evX(multP), evY(IV_OPT));
            ctx.stroke();

            // Crisis shock path (+15.37% -> x1.166 -> 164.4%)
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(evX(0), evY(IV_OPT));
            ctx.lineTo(evX(multP), evY(lerp(IV_OPT, IV_OPT_SHOCK, multP)));
            ctx.stroke();
            drawGlowDot(ctx, evX(multP), evY(lerp(IV_OPT, IV_OPT_SHOCK, multP)), 4.8, C.goldBright);
            ctx.restore();
          }

          // --- OPAQUE PILLS DRAWN AFTER CURVES ---
          drawPill(ctx, ex + 8, evY(200) - 11, 136, 22, 'rgba(52,211,153,0.48)', 1);
          drawMathSafe(ctx, '安全护栏 $[5\\%, 200\\%]$', ex + 76, evY(200), { size: 9.2, color: C.okGreen, align: 'center', baseline: 'middle' });

          var act2TitleFade = 1 - easeInOutCubic(seg(p, 0.63, 0.675));
          if (act2TitleFade > 0.01) {
            drawPill(ctx, 248, 28, 344, 28, 'rgba(251,113,133,0.55)', act2TitleFade);
            drawMathSafe(ctx, '直接平值覆盖引发 $-53\\%$ 虚假骤降', 420, 42, {
              size: 10.6, color: C.errRed, align: 'center', baseline: 'middle', alpha: act2TitleFade
            });
          }

          if (act3In > 0.1) {
            drawPill(ctx, 248, 28, 490, 32, 'rgba(247,183,49,0.58)', act3In);
            drawMathSafe(ctx, '$\\sigma_{\\text{contract}}=141\\% \\cdot \\exp(\\Delta\\ln\\sigma_{50})$（平值基数 $88\\%$ 精确抵消）', 493, 44, {
              size: 10.2, color: C.goldBright, align: 'center', baseline: 'middle', alpha: act3In
            });

            drawPill(ctx, ex + ew - 166, evY(IV_OPT) + 8, 160, 22, 'rgba(52,211,153,0.55)', act3In);
            drawMathSafe(ctx, '$\\Delta\\ln\\sigma=0 \\implies 141\\%$', ex + ew - 86, evY(IV_OPT) + 19, {
              size: 9.6, color: C.okGreen, align: 'center', baseline: 'middle', alpha: act3In
            });

            drawPill(ctx, ex + ew - 186, evY(IV_OPT_SHOCK) - 28, 180, 24, 'rgba(247,183,49,0.62)', act3In);
            drawMathSafe(ctx, '$+15.37\\% \\implies 164.4\\%$', ex + ew - 96, evY(IV_OPT_SHOCK) - 16, {
              size: 10.0, color: C.goldBright, align: 'center', baseline: 'middle', alpha: act3In
            });
          }

          ctx.restore();
        }

        // Act 1 left header pill
        if (smileAlpha > 0.15) {
          drawPill(ctx, 52, 28, 220, 26, 'rgba(56,189,248,0.48)', smileAlpha);
          drawMathSafe(ctx, '510050 下跌 $3.10 \\to 2.60$', 162, 41, {
            size: 10.2, color: C.cyan, align: 'center', baseline: 'middle', alpha: smileAlpha
          });
        }

        ctx.restore();
      }
    });

    if (stage) {
      stage.duration = DURATION;
      var threeBeats = SUBTITLES.map(function (sb, idx) {
        return {
          idx: idx,
          p0: sb.p0,
          p1: sb.p1,
          t0: sb.p0 * DURATION,
          t1: Math.min(1.0, sb.p1) * DURATION,
          text: sb.text
        };
      });
      stage.learningBeats = threeBeats;
      stage.beats = threeBeats;
      stage.learningSubCues = threeBeats;
      stage.subCues = threeBeats;
    }

    return stage;
  };
})(typeof window !== 'undefined' ? window : globalThis);
