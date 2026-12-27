(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    panel: 'rgba(11,15,25,0.90)',
    spot: '#f7b731',
    hedged: '#f8fafc',
    down: '#26a69a',
    up: '#ef5350',
    muted: '#64748b',
    text: '#e2e8f0',
    title: '#94a3b8',
    grid: 'rgba(148,163,184,0.11)',
    axis: 'rgba(148,163,184,0.38)',
    dash: 'rgba(248,250,252,0.45)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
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

  function easeOutQuart(t) {
    var u = 1 - clamp01(t);
    return 1 - u * u * u * u;
  }

  function easeInOutCubic(t) {
    var x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts);
    }
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || 'normal') + ' ' + (o.size || 12) + 'px ' + SANS;
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    var clean = String(expr).replace(/[$\\{}]/g, '');
    ctx.fillText(clean, x, y);
    var w = ctx.measureText(clean).width;
    ctx.restore();
    return { width: w, height: (o.size || 12) * 1.2 };
  }

  function measureMathSafe(ctx, expr, opts) {
    if (typeof root.measureMath === 'function') {
      return root.measureMath(ctx, expr, opts);
    }
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || 'normal') + ' ' + (o.size || 12) + 'px ' + SANS;
    var w = ctx.measureText(String(expr).replace(/[$\\{}]/g, '')).width;
    ctx.restore();
    return { width: w, height: (o.size || 12) * 1.2 };
  }

  function drawPill(ctx, x, y, w, h, fill, stroke, radius) {
    var r = radius || 6;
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

  function drawMathPill(ctx, expr, x, y, opts) {
    var o = opts || {};
    var padX = o.padX != null ? o.padX : 8;
    var padY = o.padY != null ? o.padY : 4;
    var align = o.align || 'left';
    var box = measureMathSafe(ctx, expr, o);
    var pw = box.width + padX * 2;
    var ph = box.height + padY * 2;
    var px = x;
    if (align === 'center') px = x - pw / 2;
    else if (align === 'right') px = x - pw;
    var py = y - ph / 2;

    drawPill(
      ctx,
      px,
      py,
      pw,
      ph,
      o.pillFill || C.panel,
      o.pillStroke || 'rgba(148,163,184,0.22)',
      o.radius || 5
    );
    drawMathSafe(ctx, expr, x + (align === 'left' ? padX : (align === 'right' ? -padX : 0)), y, {
      size: o.size || 12,
      color: o.color || C.text,
      weight: o.weight || 'bold',
      align: align,
      baseline: 'middle'
    });
    return { x: px, y: py, width: pw, height: ph };
  }

  // Standard Normal PDF & CDF
  function normPdf(x) {
    return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  }

  function normCdf(x) {
    var t = 1 / (1 + 0.2316419 * Math.abs(x));
    var d = 0.3989422804014327 * Math.exp(-0.5 * x * x);
    var p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return x >= 0 ? 1 - p : p;
  }

  // Student-t (df = 4) PDF & exact closed-form CDF
  function t4Pdf(x) {
    return 0.375 * Math.pow(1 + (x * x) / 4, -2.5);
  }

  function t4Cdf(x) {
    var u = x / Math.sqrt(x * x + 4);
    return 0.5 + (3 * u - u * u * u) / 4;
  }

  root.SCENE_STUDIO['w-fat-tail-sim'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var SUBTITLES = [
      { p0: 0.000, p1: 0.220, text: '光有波动率还不够，还要看收益率分布的尾部形状。在线性密度坐标下，白色的正态钟形曲线和金色的 $t_4\\;(\\nu=4)$ 厚尾分布在中段几乎贴合，很多传统模型就顺手假设市场服从正态分布。' },
      { p0: 0.220, p1: 0.410, text: '把纵轴切换成对数尾概率、镜头推向左端暴跌尾区，真相瞬间拉开差距：正态曲线像断崖一样垂直下坠，而 $t_4$ 厚尾曲线依然高高悬在上方。' },
      { p0: 0.410, p1: 0.540, text: '先看 $z = -3$ 对应的 $3\\sigma$ 级别大跌：在普通投资者看来这已经不算稀奇，但正态分布对这段左尾概率的低估倍数已经达到 $14.8\\times$。' },
      { p0: 0.540, p1: 0.800, text: '继续往极端危机推进到 $z = -4$ 和 $z = -5$（$5\\sigma$ 级别暴跌）：正态分布把尾部风险整整低估了 $254.6\\times$ 乃至 $13,065\\times$。如果拿正态假设算对冲仓位，真正遇到股灾一定会严重欠保。' },
      { p0: 0.800, p1: 1.010, text: '看 $z = -5$ 处的实时模拟计数：正态认为要等 $348$ 万期才会撞见一次，计数始终为 $0$；而 $t_4$ 每 $267$ 期就真实爆发一次。所以我们放弃正态抽样，直接用标准化历史经验厚尾残差来刻画极端冲击。' }
    ];

    var stage = root.createStudioStage(el, {
      height: 410,
      duration: 10.5,
      subtitles: SUBTITLES,
      draw: function (ctx, W, H, t, p, st) {
        // Clear full canvas (zoom = 1.0 always)
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, W, H);

        // Animation phase timelines (normalized p in [0, 1], duration = 10.5s)
        var pCurve = easeOutCubic(seg(p, 0.00, 0.21));
        var pMorph = easeInOutCubic(seg(p, 0.22, 0.41));
        var p3 = easeOutCubic(seg(p, 0.40, 0.54));
        var p4 = easeOutCubic(seg(p, 0.53, 0.67));
        var p5 = easeOutCubic(seg(p, 0.66, 0.80));
        var pFreq = easeOutCubic(seg(p, 0.80, 0.96));

        var padL = 58;
        var padR = 46;
        var padT = 36;
        var padB = 46;
        var pw = W - padL - padR;
        var ph = H - padT - padB;
        var baseY = padT + ph;

        // X-axis morphs smoothly from full [-5.5, 5.5] to left tail [-5.6, -1.6]
        var xMin = lerp(-5.5, -5.6, pMorph);
        var xMax = lerp(5.5, -1.6, pMorph);
        function xOf(x) {
          return padL + ((x - xMin) / (xMax - xMin)) * pw;
        }

        // Y-axis morphs smoothly from Linear PDF [0, 0.46] to Log10 Tail Prob [-7.2, -0.4]
        var linMax = 0.46;
        var logFloor = -7.2;
        var logCeil = -0.4;

        function yLin(pdf) {
          return baseY - clamp(pdf / linMax, 0, 1) * ph;
        }

        function yLog(prob) {
          var lg = Math.log10(Math.max(prob, 1e-9));
          return baseY - clamp((lg - logFloor) / (logCeil - logFloor), 0, 1) * ph;
        }

        function yNorm(x) {
          return lerp(yLin(normPdf(x)), yLog(normCdf(x)), pMorph);
        }

        function yT4(x) {
          return lerp(yLin(t4Pdf(x)), yLog(t4Cdf(x)), pMorph);
        }

        // 1. Axes & Gridlines (always visible from t = 0)
        ctx.save();
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(padL, baseY);
        ctx.lineTo(W - padR, baseY);
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, baseY);
        ctx.stroke();

        // Linear Y-ticks (fade out during morph)
        if (pMorph < 0.99) {
          ctx.save();
          ctx.globalAlpha = 1 - pMorph;
          var linTicks = [0.1, 0.2, 0.3, 0.4];
          for (var lt = 0; lt < linTicks.length; lt++) {
            var lv = linTicks[lt];
            var ly = yLin(lv);
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padL, ly);
            ctx.lineTo(W - padR, ly);
            ctx.stroke();
            drawMathSafe(ctx, lv.toFixed(1), padL - 8, ly, {
              size: 10.5,
              color: C.muted,
              align: 'right',
              baseline: 'middle'
            });
          }
          drawMathSafe(ctx, '\\text{概率密度}', padL + 8, padT - 14, {
            size: 12,
            color: C.title,
            weight: 'bold',
            align: 'left',
            baseline: 'middle'
          });
          ctx.restore();
        }

        // Log Y-ticks (fade in during morph)
        if (pMorph > 0.01) {
          ctx.save();
          ctx.globalAlpha = pMorph;
          var logExps = [-1, -3, -5, -7];
          for (var le = 0; le < logExps.length; le++) {
            var ev = logExps[le];
            var ey = yLog(Math.pow(10, ev));
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padL, ey);
            ctx.lineTo(W - padR, ey);
            ctx.stroke();
            drawMathSafe(ctx, '10^{' + ev + '}', padL - 8, ey, {
              size: 10.5,
              color: C.muted,
              align: 'right',
              baseline: 'middle'
            });
          }
          drawMathSafe(ctx, '\\text{对数尾概率}', padL + 8, padT - 14, {
            size: 12,
            color: C.spot,
            weight: 'bold',
            align: 'left',
            baseline: 'middle'
          });
          ctx.restore();
        }

        // X-axis pure z-value ticks (no σ unit since std(t_4) = √2)
        var xTicks = [-5, -4, -3, -2, 0, 2, 4];
        for (var xi = 0; xi < xTicks.length; xi++) {
          var xv = xTicks[xi];
          if (xv < xMin + 0.05 || xv > xMax - 0.05) continue;
          var xx = xOf(xv);
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(xx, baseY);
          ctx.lineTo(xx, baseY + 4);
          ctx.stroke();
          var xLbl = String(xv);
          drawMathSafe(ctx, xLbl, xx, baseY + 17, {
            size: 11,
            color: xv <= -3 ? C.spot : '#cbd5e1',
            weight: xv <= -3 ? 'bold' : 'normal',
            align: 'center',
            baseline: 'middle'
          });
        }
        ctx.restore();

        // 2. Clipped Curve & Shaded Tail Region
        ctx.save();
        ctx.beginPath();
        ctx.rect(padL, padT, pw, ph);
        ctx.clip();

        // Left-tail area shading (from -5.6 to -3.0) when p3 > 0
        if (p3 > 0.02) {
          var sSteps = 120;
          var sStart = Math.max(xMin, -5.6);
          var sEnd = -3.0;

          ctx.save();
          ctx.globalAlpha = 0.24 * p3;
          ctx.fillStyle = C.down;
          ctx.beginPath();
          ctx.moveTo(xOf(sStart), baseY);
          for (var si = 0; si <= sSteps; si++) {
            var sx = lerp(sStart, sEnd, si / sSteps);
            ctx.lineTo(xOf(sx), yT4(sx));
          }
          ctx.lineTo(xOf(sEnd), baseY);
          ctx.closePath();
          ctx.fill();

          ctx.globalAlpha = 0.18 * p3;
          ctx.fillStyle = C.hedged;
          ctx.beginPath();
          ctx.moveTo(xOf(sStart), baseY);
          for (var sj = 0; sj <= sSteps; sj++) {
            var sxn = lerp(sStart, sEnd, sj / sSteps);
            ctx.lineTo(xOf(sxn), yNorm(sxn));
          }
          ctx.lineTo(xOf(sEnd), baseY);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Curves (Normal in ivory, t4 in gold)
        var maxDrawX = lerp(xMin, xMax, pCurve);
        var N = 220;
        if (pCurve > 0.01) {
          ctx.save();
          ctx.lineWidth = 2.1;
          ctx.strokeStyle = C.hedged;
          ctx.globalAlpha = lerp(0.95, 0.78, pMorph);
          ctx.beginPath();
          for (var k = 0; k <= N; k++) {
            var xk = lerp(xMin, maxDrawX, k / N);
            var yk = yNorm(xk);
            if (k === 0) ctx.moveTo(xOf(xk), yk);
            else ctx.lineTo(xOf(xk), yk);
          }
          ctx.stroke();

          ctx.lineWidth = 2.7;
          ctx.strokeStyle = C.spot;
          ctx.globalAlpha = 1;
          ctx.beginPath();
          for (var m = 0; m <= N; m++) {
            var xm = lerp(xMin, maxDrawX, m / N);
            var ym = yT4(xm);
            if (m === 0) ctx.moveTo(xOf(xm), ym);
            else ctx.lineTo(xOf(xm), ym);
          }
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore(); // end clip

        // 3. Top-Right Legend (far away from top-left Y-axis title and play button)
        var legRight = W - padR - 4;
        var legY = padT - 14;
        drawPill(ctx, legRight - 184, legY - 12, 184, 24, 'rgba(15,23,42,0.78)', 'rgba(148,163,184,0.20)', 6);
        ctx.save();
        ctx.fillStyle = C.hedged;
        ctx.fillRect(legRight - 174, legY - 1, 12, 2.2);
        drawMathSafe(ctx, '\\text{正态分布}', legRight - 158, legY, {
          size: 11,
          color: C.hedged,
          align: 'left',
          baseline: 'middle'
        });
        ctx.fillStyle = C.spot;
        ctx.fillRect(legRight - 94, legY - 1.2, 12, 2.6);
        drawMathSafe(ctx, 't_4\\;(\\nu=4)', legRight - 78, legY, {
          size: 11,
          color: C.spot,
          align: 'left',
          baseline: 'middle'
        });
        ctx.restore();

        // 4. Vertical Markers & Offset Multiplier Pills at -3σ, -4σ, -5σ
        var markers = [
          { z: -3, mult: 14.8, dec: 1, prog: p3, yMode: 'belowNorm' },
          { z: -4, mult: 254.6, dec: 1, prog: p4, yMode: 'mid' },
          { z: -5, mult: 13065, dec: 0, prog: p5, yMode: 'mid' }
        ];

        for (var mi = 0; mi < markers.length; mi++) {
          var mk = markers[mi];
          if (mk.prog <= 0.01) continue;
          var mx = xOf(mk.z);
          var yt = yT4(mk.z);
          var yn = yNorm(mk.z);

          ctx.save();
          ctx.globalAlpha = mk.prog;

          // Dashed vertical line
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = C.dash;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(mx, padT + 4);
          ctx.lineTo(mx, baseY);
          ctx.stroke();
          ctx.setLineDash([]);

          // Curve dots
          ctx.fillStyle = C.spot;
          ctx.beginPath();
          ctx.arc(mx, yt, 4.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = C.hedged;
          ctx.beginPath();
          ctx.arc(mx, yn, 3.6, 0, Math.PI * 2);
          ctx.fill();

          // Multiplier badge with dark pill backdrop, offset cleanly RIGHT of dashed line
          // Always display exact target value (no mid-frame mismatch like 254.4x)
          var multExpr = (mk.dec === 0
            ? mk.mult.toLocaleString('en-US')
            : mk.mult.toFixed(1)) + '\\times';
          var badgeY = mk.yMode === 'belowNorm'
            ? Math.min(baseY - 22, yn + 24)
            : (yt + yn) * 0.5;
          var popOffset = lerp(8, 0, mk.prog);

          drawMathPill(ctx, multExpr, mx + 10, badgeY + popOffset, {
            size: 13,
            color: C.down,
            weight: 'bold',
            align: 'left',
            padX: 8,
            padY: 4,
            pillFill: 'rgba(11,15,25,0.92)',
            pillStroke: 'rgba(38,166,154,0.45)'
          });

          ctx.restore();
        }

        // 5. Frequency Callouts & Live Odometer / Raindrop Ticker at -5σ
        if (pFreq > 0.01) {
          var x5 = xOf(-5);
          var yt5 = yT4(-5);
          var yn5 = yNorm(-5);

          ctx.save();
          ctx.globalAlpha = pFreq;

          // Live period odometer (0 -> 1,068 periods = 4 x 267)
          var simPeriods = Math.round(lerp(0, 1068, pFreq));
          var dropHits = Math.floor(simPeriods / 267);
          var phase267 = (simPeriods % 267) / 267;

          // Falling gold raindrop on the -5σ line hitting the t4 dot every 267 periods
          var dropStartY = Math.max(padT + 10, yt5 - 48);
          var dropY = lerp(dropStartY, yt5, phase267);
          ctx.fillStyle = C.spot;
          ctx.beginPath();
          ctx.arc(x5, dropY, 3.2, 0, Math.PI * 2);
          ctx.fill();

          // Expanding splash ring at (x5, yt5) whenever a 267-period drop lands
          if (dropHits > 0) {
            var ringR = 5 + phase267 * 18;
            ctx.save();
            ctx.globalAlpha = pFreq * (1 - phase267) * 0.85;
            ctx.strokeStyle = C.spot;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(x5, yt5, ringR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Compact live odometer pill cleanly at top-center (far clear of t4 dot & legend)
          drawMathPill(ctx, '\\text{模拟 } ' + simPeriods.toLocaleString('en-US') + '\\text{ 期}', padL + pw * 0.5, padT - 14, {
            size: 10.5,
            color: C.text,
            weight: 'bold',
            align: 'center',
            padX: 8,
            padY: 3,
            pillFill: 'rgba(11,15,25,0.90)',
            pillStroke: 'rgba(148,163,184,0.28)'
          });

          // t4 frequency pill cleanly ABOVE the gold t4 curve with live hit count
          drawMathPill(ctx, 't_4:\\;267\\text{ 期一遇} \\;(' + dropHits + '\\text{次})', x5 + 10, Math.max(padT + 20, yt5 - 26), {
            size: 11.5,
            color: C.spot,
            weight: 'bold',
            align: 'left',
            padX: 8,
            padY: 4,
            pillFill: 'rgba(11,15,25,0.92)',
            pillStroke: 'rgba(247,183,49,0.45)'
          });

          // Normal frequency pill cleanly right of -5σ line, just above the ivory dot (0 hits)
          drawMathPill(ctx, '\\text{正态: }348\\text{ 万期一遇} \\;(0\\text{次})', x5 + 10, Math.min(baseY - 20, yn5 - 20), {
            size: 11.5,
            color: C.hedged,
            weight: 'bold',
            align: 'left',
            padX: 8,
            padY: 4,
            pillFill: 'rgba(11,15,25,0.92)',
            pillStroke: 'rgba(248,250,252,0.32)'
          });

          ctx.restore();
        }
      }
    });

    return stage;
  };
})(typeof window !== 'undefined' ? window : globalThis);
