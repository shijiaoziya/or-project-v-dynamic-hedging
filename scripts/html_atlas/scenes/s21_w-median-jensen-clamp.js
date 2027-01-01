/**
 * Scene 21 Studio (#w-median-jensen-clamp) — 中位数与截断护栏
 * 3-Act Single-Focal-Point 3B1B Choreography (<= 1 active stage per beat):
 *   Act 1 (0.00..0.34): Centered number line [2.0, 2.1, 2.2, 2.3, 2.4] + 20.0%
 *     outlier tilting physical lever (Mean 5.17% past 5% tick, Median bolted at 2.25%).
 *     tweenTransform shrinks & dims Act 1 (<=0.15) to top strip.
 *   Act 2 (0.34..0.68): Dual-axis real PDF transformation u = ln(sigma) -> sigma = e^u
 *     with mu_u = ln(0.1045) = -2.2586, s_u = 0.45. Symmetric Gaussian p(u) (50%/50%
 *     split at q_{0.5}) projects off convex e^u onto vertical right-skewed Log-Normal
 *     p(sigma), showing E[e^u] = 11.56% > e^{E[u]} = 10.45% = e^{q_{0.5}}.
 *     tweenTransform docks & dims Act 2 (<=0.15) to left strip.
 *   Act 3 (0.68..1.00): Full-stage [0.5%, 25.0%] Guardrail Corridor WITH real shaded
 *     Log-Normal PDF p(sigma) on [0%, 40%]. Extreme tails bounce off steel walls
 *     (0.1%->0.5%, 38.0%->25.0%) with Impact FX, while e^{q_{0.5}} locks at 10.45%.
 *
 * Registers: window.SCENE_STUDIO['w-median-jensen-clamp']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#060910',
    panel: 'rgba(8,13,24,0.96)',
    spot: '#f7b731',
    fut: '#38bdf8',
    put: '#a78bfa',
    up: '#ef5350',
    down: '#26a69a',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#94a3b8',
    dim: '#64748b',
    grid: 'rgba(148,163,184,0.11)',
    axis: 'rgba(148,163,184,0.42)'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';
  var SQRT2PI = Math.sqrt(2 * Math.PI);

  // Exact consistent log-normal parameters
  var MU_U = Math.log(0.1045); // -2.25856...
  var S_U = 0.45;
  var MEAN_SIGMA = Math.exp(MU_U + 0.5 * S_U * S_U); // 0.11564... (11.56%)
  var MED_SIGMA = Math.exp(MU_U); // 0.1045 (10.45%)

  function gaussPdf(u, mu, s) {
    var z = (u - mu) / s;
    return Math.exp(-0.5 * z * z) / (s * SQRT2PI);
  }

  function logNormPdf(sig, mu, s) {
    if (sig <= 1e-6) return 0;
    var z = (Math.log(sig) - mu) / s;
    return Math.exp(-0.5 * z * z) / (sig * s * SQRT2PI);
  }

  function fillRectSafe(ctx, x, y, w, h) {
    if (w > 0.5 && h > 0.5) {
      ctx.fillRect(x, y, w, h);
    }
  }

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

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts);
    }
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 12) + 'px ' + SANS;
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
    ctx.font = (o.weight || '600') + ' ' + (o.size || 12) + 'px ' + SANS;
    var w = ctx.measureText(String(expr).replace(/[$\\{}]/g, '')).width;
    ctx.restore();
    return { width: w, height: (o.size || 12) * 1.2 };
  }

  function drawPill(ctx, x, y, w, h, fill, stroke, radius) {
    var r = Math.min(radius || 5, w * 0.5, h * 0.5);
    if (w <= 0 || h <= 0) return;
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
    var padX = o.padX != null ? Math.max(8, o.padX) : 9;
    var padY = o.padY != null ? Math.max(4, o.padY) : 5;
    var align = o.align || 'left';
    var sz = o.size || 11.5;
    var wt = o.weight || 'bold';
    var measureOpts = {
      size: sz,
      weight: wt,
      mathMode: o.mathMode
    };
    var box = measureMathSafe(ctx, expr, measureOpts);
    var pw = box.width + padX * 2;
    var ph = Math.max(box.height, sz * 1.25) + padY * 2;
    var px = x;
    if (align === 'center') px = x - pw * 0.5;
    else if (align === 'right') px = x - pw;
    var py = y - ph * 0.5;

    drawPill(
      ctx,
      px,
      py,
      pw,
      ph,
      o.pillFill || C.panel,
      o.pillStroke || 'rgba(148,163,184,0.26)',
      o.radius || 5
    );
    drawMathSafe(
      ctx,
      expr,
      x + (align === 'left' ? padX : (align === 'right' ? -padX : 0)),
      y,
      {
        size: sz,
        color: o.color || C.text,
        weight: wt,
        align: align,
        baseline: 'middle',
        mathMode: o.mathMode
      }
    );
    return { x: px, y: py, width: pw, height: ph };
  }

  function drawHaloCallout(ctx, expr, x, y, opts) {
    var o = opts || {};
    var align = o.align || 'left';
    var sz = o.size || 11.5;
    var wt = o.weight || 'bold';
    var box = measureMathSafe(ctx, expr, { size: sz, weight: wt, mathMode: o.mathMode });
    var px = align === 'center' ? x - box.width * 0.5 : (align === 'right' ? x - box.width : x);
    var py = y - box.height * 0.5;
    drawPill(ctx, px - 6, py - 3, box.width + 12, box.height + 6, 'rgba(8,13,24,0.96)', null, 4);
    drawMathSafe(ctx, expr, x, y, {
      size: sz,
      color: o.color || C.text,
      weight: wt,
      align: align,
      baseline: 'middle',
      mathMode: o.mathMode
    });
    return { x: px - 6, y: py - 3, width: box.width + 12, height: box.height + 6 };
  }

  function drawArrowHead(ctx, x, y, angle, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size, -size * 0.45);
    ctx.lineTo(-size, size * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function cubicPt(p0, p1, p2, p3, t) {
    var u = 1 - t;
    var tt = t * t;
    var uu = u * u;
    var uuu = uu * u;
    var ttt = tt * t;
    return {
      x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
      y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y
    };
  }

  root.SCENE_STUDIO['w-median-jensen-clamp'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var W = 780;
    var H = 440;
    var DURATION = 24.0;
    var keyframes = [
      { p: 0.00, cx: W * 0.5, cy: H * 0.5, zoom: 1.0 },
      { p: 1.00, cx: W * 0.5, cy: H * 0.5, zoom: 1.0 }
    ];

    var baseSamples = [2.0, 2.1, 2.2, 2.3, 2.4];

    function drawAct1(ctx, rect, gp, p) {
      var actAlpha = lerp(1.0, 0.0, gp);
      if (actAlpha <= 0.01) return;
      var axL = rect.x + 28;
      var axR = rect.x + rect.w - 28;
      var lineY = rect.y + rect.h * 0.44;
      var scale = clamp(rect.h / 220, 0.35, 1.0);

      function xVal(v) {
        return axL + (clamp(v, 0, 21) / 21) * (axR - axL);
      }

      ctx.save();
      ctx.globalAlpha = actAlpha;

      // Subtle vertical reference hairlines for visual structure on wide canvas
      if (gp < 0.35) {
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.08)';
        ctx.lineWidth = 1;
        [0, 5, 10, 15, 20].forEach(function (gv) {
          var gvx = xVal(gv);
          ctx.beginPath();
          ctx.moveTo(gvx, lineY - 56);
          ctx.lineTo(gvx, lineY + 86);
          ctx.stroke();
        });
        // Subtle calm normal-cluster zone highlight around [1.6%, 2.8%]
        ctx.fillStyle = 'rgba(56,189,248,0.06)';
        fillRectSafe(ctx, xVal(1.5), lineY - 14, xVal(2.9) - xVal(1.5), 28);
        ctx.restore();
      }

      // Number line axis (visible from t=0)
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = lerp(1.6, 1.1, gp);
      ctx.beginPath();
      ctx.moveTo(axL, lineY);
      ctx.lineTo(axR, lineY);
      ctx.stroke();

      // Ticks below axis: 0%, 5%, 10%, 15%, 20%
      var ticks = [0, 5, 10, 15, 20];
      ctx.font = '600 ' + (gp > 0.5 ? 9 : 10.5) + 'px ' + MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (var ti = 0; ti < ticks.length; ti++) {
        var tv = ticks[ti];
        var tx = xVal(tv);
        ctx.strokeStyle = 'rgba(148,163,184,0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tx, lineY - 4);
        ctx.lineTo(tx, lineY + 4);
        ctx.stroke();
        ctx.fillStyle = tv === 5 ? C.ivory : C.muted;
        ctx.fillText(tv + '%', tx, lineY + 7);
      }

      // 5 normal samples: [2.0, 2.1, 2.2, 2.3, 2.4]
      var dotR = lerp(5.2, 3.0, gp);
      for (var ni = 0; ni < baseSamples.length; ni++) {
        ctx.fillStyle = C.fut;
        ctx.beginPath();
        ctx.arc(xVal(baseSamples[ni]), lineY, dotR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outlier sliding from 2.4% -> 20.0% (settled by p = 0.16 so Frame 1 p=0.18 shows 20.0% & 5.17%)
      var pSlide = easeOutCubic(seg(p, 0.04, 0.16));
      var outVal = lerp(2.4, 20.0, pSlide);
      var xOut = xVal(outVal);

      // Exact running Mean & Median
      var meanVal = pSlide > 0.005 ? (11.0 + outVal) / 6 : 2.20;
      var medVal = lerp(2.20, 2.25, easeOutCubic(seg(p, 0.04, 0.11)));
      var xMed = xVal(medVal);
      var xMean = xVal(meanVal);

      // Physical balance lever + bolted Median anchor (cleanly beneath beam, fades as docked)
      var leverAlpha = 1 - seg(gp, 0.0, 0.50);
      if (leverAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = actAlpha * leverAlpha;

        var leverBaseY = lineY + 50;
        var leverLeftX = xVal(1.4);
        var leverRightX = Math.max(xVal(6.8), xOut);
        var tiltAngle = lerp(0.0, 0.12, pSlide);
        var fulcrumX = xMean;
        var fulcrumY = leverBaseY + 14;

        // Ground baseline
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(xVal(0), fulcrumY + 18);
        ctx.lineTo(xVal(20.5), fulcrumY + 18);
        ctx.stroke();

        // Tilted lever beam pivoting on Mean fulcrum
        var lx1 = leverLeftX;
        var ly1 = leverBaseY - Math.sin(tiltAngle) * (fulcrumX - lx1) * 0.48;
        var lx2 = leverRightX;
        var ly2 = leverBaseY + Math.sin(tiltAngle) * (lx2 - fulcrumX) * 0.36;
        var beamAtMed = lerp(ly1, ly2, clamp01((xMed - lx1) / Math.max(1, lx2 - lx1)));
        var beamAtFulcrum = lerp(ly1, ly2, clamp01((fulcrumX - lx1) / Math.max(1, lx2 - lx1)));

        // Bolted golden anchor at Median (2.25%) — anchors strictly beneath the beam!
        ctx.strokeStyle = 'rgba(247,183,49,0.65)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(xMed, beamAtMed + 3);
        ctx.lineTo(xMed, fulcrumY + 18);
        ctx.stroke();
        ctx.fillStyle = C.spot;
        ctx.beginPath();
        ctx.arc(xMed, fulcrumY + 18, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = C.bg;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xMed - 3, fulcrumY + 18);
        ctx.lineTo(xMed + 3, fulcrumY + 18);
        ctx.stroke();

        // Lever beam
        ctx.strokeStyle = 'rgba(226,232,240,0.72)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(lx1, ly1);
        ctx.lineTo(lx2, ly2);
        ctx.stroke();

        // Mean fulcrum triangle
        ctx.fillStyle = C.up;
        ctx.beginPath();
        ctx.moveTo(fulcrumX, beamAtFulcrum + 2);
        ctx.lineTo(fulcrumX - 8, fulcrumY + 18);
        ctx.lineTo(fulcrumX + 8, fulcrumY + 18);
        ctx.closePath();
        ctx.fill();

        // Crisp captions beneath lever ground line so Act 1 reads effortlessly from frame 1
        if (gp < 0.25) {
          ctx.save();
          ctx.font = '600 10px ' + SANS;
          ctx.textBaseline = 'top';
          ctx.textAlign = 'right';
          ctx.fillStyle = C.spot;
          ctx.fillText('中位锚栓（抗干扰）', xMed - 8, fulcrumY + 25);
          ctx.textAlign = 'left';
          ctx.fillStyle = C.up;
          ctx.fillText('均值支点（易被拉偏）', Math.max(fulcrumX + 10, xMed + 12), fulcrumY + 25);
          if (pSlide < 0.08) {
            ctx.textAlign = 'center';
            ctx.fillStyle = C.dim;
            ctx.fillText('正常样本 [2.0% ~ 2.4%]', xVal(10.5), lineY - 34);
          }
          ctx.restore();
        }

        // Heavy 20.0% weight block pulling down right end
        if (pSlide > 0.03) {
          ctx.strokeStyle = 'rgba(239,83,80,0.55)';
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(xOut, lineY + dotR + 2);
          ctx.lineTo(xOut, ly2 - 6);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = C.up;
          ctx.beginPath();
          ctx.arc(xOut, ly2, 6.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Slam flash when 20.0% locks
        var slamP = seg(p, 0.15, 0.23);
        if (slamP > 0 && slamP < 1 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, xOut, ly2, 34, slamP, { color: C.up, sparks: 8 });
        }

        ctx.restore();
      }

      // Elastic pull tether from Mean marker to sliding Outlier
      if (pSlide > 0.03) {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(239,83,80,0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(xMean + 6, lineY);
        ctx.lineTo(xOut - 7, lineY);
        ctx.stroke();
        drawArrowHead(ctx, xMean + 18, lineY, 0, 5 * scale, C.up);
        ctx.restore();
      }

      // Outlier dot & label
      if (pSlide > 0.01) {
        ctx.fillStyle = 'rgba(239,83,80,0.22)';
        ctx.beginPath();
        ctx.arc(xOut, lineY, dotR * 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.up;
        ctx.beginPath();
        ctx.arc(xOut, lineY, dotR * 1.15, 0, Math.PI * 2);
        ctx.fill();

        if (gp < 0.70) {
          drawMathPill(ctx, outVal.toFixed(1) + '\\%', xOut, lineY - 28 * scale, {
            size: lerp(11.5, 9.5, gp),
            color: C.up,
            align: 'center',
            pillStroke: 'rgba(239,83,80,0.48)',
            padX: 9,
            padY: 4
          });
        }
      }

      // Median marker (anchored at 2.20% -> 2.25%) — clean borderless haloed callout angled UP-LEFT
      var triH = lerp(8, 5.5, gp);
      ctx.fillStyle = C.spot;
      ctx.beginPath();
      ctx.moveTo(xMed, lineY - 4);
      ctx.lineTo(xMed - triH * 0.65, lineY - 4 - triH);
      ctx.lineTo(xMed + triH * 0.65, lineY - 4 - triH);
      ctx.closePath();
      ctx.fill();

      var medLabelY = lineY - lerp(32, 16, gp);
      var medStemEndX = xMed - lerp(12, 4, gp);
      ctx.strokeStyle = 'rgba(247,183,49,0.72)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(xMed, lineY - 4 - triH);
      ctx.lineTo(medStemEndX, medLabelY);
      ctx.stroke();

      drawHaloCallout(ctx, '\\text{中位 } ' + medVal.toFixed(2) + '\\%', medStemEndX - 4, medLabelY, {
        size: lerp(11.5, 9.5, gp),
        color: C.spot,
        align: 'right'
      });

      // Mean marker (2.20% -> pulled past 5% tick to 5.17%) — clean borderless haloed callout angled UP-RIGHT
      // Separates cleanly right even at t=0 when xMean === xMed so stems NEVER stack!
      ctx.fillStyle = C.up;
      ctx.beginPath();
      ctx.arc(xMean, lineY, dotR * 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = C.ivory;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      var meanStemTop = lineY - lerp(32, 16, gp);
      var meanSpread = Math.max(0, 18 - (xMean - xMed));
      var meanStemEndX = xMean + Math.max(8, meanSpread);
      ctx.strokeStyle = 'rgba(239,83,80,0.78)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(xMean + (meanSpread > 4 ? 3 : 0), lineY - dotR - 1);
      ctx.lineTo(meanStemEndX, meanStemTop);
      ctx.stroke();

      drawHaloCallout(ctx, '\\text{均值 } ' + meanVal.toFixed(2) + '\\%', meanStemEndX + 5, meanStemTop, {
        size: lerp(11.5, 9.5, gp),
        color: C.up,
        align: 'left'
      });

      ctx.restore();
    }

    function drawAct2(ctx, rect, gp, p, enterAlpha) {
      var dockAlpha = lerp(1.0, 0.0, gp);
      var alpha = enterAlpha * dockAlpha;
      if (alpha <= 0.01) return null;

      ctx.save();
      ctx.globalAlpha = alpha;

      // Dual-axis layout inside rect:
      // Left strip: vertical Log-Normal PDF p(sigma)
      // Main quadrant: (u, sigma) with convex curve sigma = e^u
      // Bottom strip: horizontal Gaussian PDF p(u)
      var qx = rect.x + rect.w * 0.24;
      var qw = rect.w * 0.72;
      var qy = rect.y + 16;
      var qh = rect.h * 0.58;
      var uBaseY = rect.y + rect.h - 18;
      var uPdfH = Math.max(24, uBaseY - (qy + qh) - 22);
      var sigPdfW = Math.max(24, qx - rect.x - 14);

      var uMin = -3.7, uMax = -1.06;
      var sigMax = 0.35; // 35% (exp(-1.06) = 34.65% < 35%, avoids top-right clamp)

      function pxU(u) { return qx + ((u - uMin) / (uMax - uMin)) * qw; }
      function pyS(sig) { return qy + qh - (clamp(sig, 0, sigMax) / sigMax) * qh; }

      // Subtle quadrant grid
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      for (var gi = 1; gi <= 3; gi++) {
        var gyy = qy + (qh * gi) / 4;
        ctx.beginPath(); ctx.moveTo(qx, gyy); ctx.lineTo(qx + qw, gyy); ctx.stroke();
      }

      // Main quadrant axes
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(qx, qy);
      ctx.lineTo(qx, qy + qh);
      ctx.lineTo(qx + qw, qy + qh);
      ctx.stroke();

      // Bottom u-axis for Gaussian PDF p(u)
      ctx.beginPath();
      ctx.moveTo(qx, uBaseY);
      ctx.lineTo(qx + qw, uBaseY);
      ctx.stroke();

      if (gp < 0.45) {
        drawMathSafe(ctx, 'u=\\ln\\sigma', qx + qw, uBaseY + 11, {
          size: 10.5, color: C.muted, align: 'right', mathMode: true
        });
        drawMathSafe(ctx, '\\sigma=e^u', qx + 6, qy + 8, {
          size: 10.5, color: C.spot, align: 'left', mathMode: true
        });
        // Y ticks
        ctx.font = '600 9.5px ' + MONO;
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        [10, 20, 30].forEach(function (sv) {
          ctx.fillText(sv + '%', qx - 5, pyS(sv / 100));
        });
      }

      // (a) Real Symmetric Gaussian PDF p(u) on horizontal u-axis (72 sample points > 40)
      var N_PDF = 72;
      var maxGauss = gaussPdf(MU_U, MU_U, S_U);
      var pPdfU = easeOutCubic(seg(p, 0.35, 0.46));

      function fillGaussHalf(uStart, uEnd, fillCol, strokeCol) {
        ctx.beginPath();
        ctx.moveTo(pxU(uStart), uBaseY);
        for (var i = 0; i <= N_PDF; i++) {
          var u = lerp(uStart, uEnd, i / N_PDF);
          var g = gaussPdf(u, MU_U, S_U) * pPdfU;
          ctx.lineTo(pxU(u), uBaseY - (g / maxGauss) * uPdfH);
        }
        ctx.lineTo(pxU(uEnd), uBaseY);
        ctx.closePath();
        ctx.fillStyle = fillCol;
        ctx.fill();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (var j = 0; j <= N_PDF; j++) {
          var u2 = lerp(uStart, uEnd, j / N_PDF);
          var g2 = gaussPdf(u2, MU_U, S_U) * pPdfU;
          var xx = pxU(u2);
          var yy = uBaseY - (g2 / maxGauss) * uPdfH;
          if (j === 0) ctx.moveTo(xx, yy);
          else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
      }

      if (pPdfU > 0.01) {
        fillGaussHalf(uMin, MU_U, 'rgba(38,166,154,0.34)', C.down);
        fillGaussHalf(MU_U, uMax, 'rgba(247,183,49,0.34)', C.spot);

        var xMedU = pxU(MU_U);
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(xMedU, uBaseY);
        ctx.lineTo(xMedU, uBaseY - uPdfH);
        ctx.stroke();
        ctx.restore();

        if (gp < 0.45) {
          drawMathSafe(ctx, '50\\% \\mid 50\\%', xMedU, uBaseY - uPdfH * 0.42, {
            size: 10, color: C.ivory, align: 'center'
          });
          drawMathSafe(ctx, 'q_{0.5}=-2.26', xMedU, uBaseY + 11, {
            size: 10, color: C.down, align: 'center', mathMode: true
          });
        }
      }

      // (b) Glowing gold convex curve sigma = e^u
      var pCurve = easeOutCubic(seg(p, 0.39, 0.52));
      var maxS = Math.max(2, Math.floor(pCurve * N_PDF));
      ctx.strokeStyle = C.spot;
      ctx.lineWidth = lerp(2.4, 1.5, gp);
      ctx.beginPath();
      for (var si = 0; si <= maxS; si++) {
        var uC = lerp(uMin, uMax, si / N_PDF);
        var sC = Math.exp(uC);
        var cxP = pxU(uC);
        var cyP = pyS(sC);
        if (si === 0) ctx.moveTo(cxP, cyP);
        else ctx.lineTo(cxP, cyP);
      }
      ctx.stroke();

      // (c) Projection rays from p(u) off sigma = e^u onto vertical Log-Normal PDF p(sigma)
      var pRays = easeOutCubic(seg(p, 0.44, 0.60));
      var rayUs = [-2.95, -2.55, MU_U, -1.90, -1.45];
      if (pRays > 0.02 && gp < 0.55) {
        ctx.save();
        for (var ri = 0; ri < rayUs.length; ri++) {
          var ru = rayUs[ri];
          var rx = pxU(ru);
          var ry = pyS(Math.exp(ru));
          var isMedRay = Math.abs(ru - MU_U) < 1e-4;
          ctx.setLineDash(isMedRay ? [] : [3, 3]);
          ctx.strokeStyle = isMedRay ? C.down : (ru < MU_U ? 'rgba(38,166,154,0.45)' : 'rgba(247,183,49,0.50)');
          ctx.lineWidth = isMedRay ? 1.8 : 1.1;
          ctx.beginPath();
          // Vertical leg: uBaseY -> curve
          var leg1 = clamp01(pRays * 2.0);
          var curY = lerp(uBaseY, ry, leg1);
          ctx.moveTo(rx, uBaseY);
          ctx.lineTo(rx, curY);
          // Horizontal leg: curve -> vertical sigma-axis
          if (pRays > 0.5) {
            var leg2 = clamp01((pRays - 0.5) * 2.0);
            ctx.lineTo(lerp(rx, qx, leg2), ry);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // Vertical right-skewed Log-Normal PDF p(sigma) along left of qx (72 points > 40)
      var pLogNorm = easeOutCubic(seg(p, 0.48, 0.60));
      var modeSig = Math.exp(MU_U - S_U * S_U);
      var maxLN = logNormPdf(modeSig, MU_U, S_U);

      function fillLogNormHalf(sStart, sEnd, fillCol, strokeCol) {
        ctx.beginPath();
        ctx.moveTo(qx, pyS(sStart));
        for (var i = 0; i <= N_PDF; i++) {
          var sv = lerp(sStart, sEnd, i / N_PDF);
          var pdf = logNormPdf(sv, MU_U, S_U) * pLogNorm;
          ctx.lineTo(qx - (pdf / maxLN) * sigPdfW, pyS(sv));
        }
        ctx.lineTo(qx, pyS(sEnd));
        ctx.closePath();
        ctx.fillStyle = fillCol;
        ctx.fill();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (var j = 0; j <= N_PDF; j++) {
          var sv2 = lerp(sStart, sEnd, j / N_PDF);
          var pdf2 = logNormPdf(sv2, MU_U, S_U) * pLogNorm;
          var xx = qx - (pdf2 / maxLN) * sigPdfW;
          var yy = pyS(sv2);
          if (j === 0) ctx.moveTo(xx, yy);
          else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
      }

      if (pLogNorm > 0.01) {
        fillLogNormHalf(0.005, MED_SIGMA, 'rgba(38,166,154,0.34)', C.down);
        fillLogNormHalf(MED_SIGMA, sigMax, 'rgba(247,183,49,0.34)', C.spot);
      }

      // Jensen gap: E[e^u] = 11.56% > e^{E[u]} = e^{q_{0.5}} = 10.45%
      var yMedS = pyS(MED_SIGMA);
      var yMeanS = pyS(MEAN_SIGMA);
      var xMedCurve = pxU(MU_U);

      var pGap = easeOutCubic(seg(p, 0.54, 0.65));
      if (pGap > 0.02) {
        var calX = pxU(MU_U) - 24;
        // Horizontal dashed lines for E[e^u] = 11.56% and e^{E[u]} = 10.45%
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = C.up;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(qx - sigPdfW * 0.6, yMeanS);
        ctx.lineTo(lerp(qx, pxU(-1.90), pGap), yMeanS);
        ctx.stroke();

        ctx.strokeStyle = C.down;
        ctx.beginPath();
        ctx.moveTo(qx, yMedS);
        ctx.lineTo(lerp(qx, xMedCurve, pGap), yMedS);
        ctx.stroke();
        ctx.restore();

        // Median dot e^{q_{0.5}} on curve & axis
        ctx.fillStyle = C.down;
        ctx.beginPath();
        ctx.arc(xMedCurve, yMedS, lerp(4.5, 3.0, gp), 0, Math.PI * 2);
        ctx.fill();

        if (gp < 0.45) {
          // Clean crimson leader stem from 11.56% line up to pill (avoids colliding arrowheads in 5.8px gap)
          ctx.strokeStyle = 'rgba(239,83,80,0.85)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(calX, yMeanS);
          ctx.lineTo(calX, yMeanS - 13);
          ctx.stroke();

          ctx.fillStyle = C.up;
          ctx.beginPath();
          ctx.arc(calX, yMeanS, 3.2, 0, Math.PI * 2);
          ctx.fill();

          drawMathPill(ctx, 'e^{\\mathbb{E}[u]} < \\mathbb{E}[e^u]=11.56\\%', calX - 16, yMeanS - 24, {
            size: 11, color: C.up, align: 'center', pillStroke: 'rgba(239,83,80,0.45)', padX: 12, padY: 4
          });
          ctx.save();
          ctx.font = '600 10.5px ' + SANS;
          ctx.fillStyle = C.up;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('凸曲线拉高均值', calX - 16, yMeanS - 44);
          ctx.restore();

          drawMathPill(ctx, 'e^{q_{0.5}}=10.45\\%', xMedCurve + 10, yMedS + 16, {
            size: 11, color: C.down, align: 'left', pillStroke: 'rgba(38,166,154,0.45)', padX: 9, padY: 3
          });
          ctx.save();
          ctx.font = '600 10px ' + SANS;
          ctx.fillStyle = C.down;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('中位数不变', xMedCurve + 12, yMedS + 34);
          ctx.restore();
        }
      }

      ctx.restore();
      return { x: qx, y: yMedS };
    }

    function drawAct3(ctx, p, act2Anchor) {
      var pEnter = easeOutCubic(seg(p, 0.67, 0.74));
      if (pEnter <= 0.01) return;

      ctx.save();
      ctx.globalAlpha = pEnter;

      // Full-stage centered corridor (clean left margin for 0.1%->0.5% callout, zero ghost clutter)
      var gx = 166;
      var gw = 532;
      var baseY = 354;
      var pdfH = 196;
      var sigMin = 0.0;
      var sigMax = 0.40; // 40%

      function xSig(pctVal) {
        return gx + (clamp(pctVal / 100, sigMin, sigMax) / sigMax) * gw;
      }

      var xLo = xSig(0.5);
      var xHi = xSig(25.0);
      var x1045 = xSig(10.45);

      // Safe corridor & danger tail bands
      ctx.fillStyle = 'rgba(38,166,154,0.06)';
      fillRectSafe(ctx, xLo, baseY - pdfH - 14, xHi - xLo, pdfH + 14);
      ctx.fillStyle = 'rgba(239,83,80,0.06)';
      fillRectSafe(ctx, gx, baseY - pdfH - 14, xLo - gx, pdfH + 14);
      fillRectSafe(ctx, xHi, baseY - pdfH - 14, gx + gw - xHi, pdfH + 14);

      // Real Shaded Log-Normal PDF p(sigma) on [0%, 40%] (96 points > 40)
      var N_LN = 96;
      var modeSig = Math.exp(MU_U - S_U * S_U);
      var maxLN = logNormPdf(modeSig, MU_U, S_U);

      function fillPdfBand(sA, sB, fillCol, strokeCol) {
        ctx.beginPath();
        ctx.moveTo(xSig(sA * 100), baseY);
        for (var i = 0; i <= N_LN; i++) {
          var sv = lerp(sA, sB, i / N_LN);
          var pdf = logNormPdf(sv, MU_U, S_U);
          ctx.lineTo(xSig(sv * 100), baseY - (pdf / maxLN) * pdfH);
        }
        ctx.lineTo(xSig(sB * 100), baseY);
        ctx.closePath();
        ctx.fillStyle = fillCol;
        ctx.fill();

        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (var j = 0; j <= N_LN; j++) {
          var sv2 = lerp(sA, sB, j / N_LN);
          var pdf2 = logNormPdf(sv2, MU_U, S_U);
          var xx = xSig(sv2 * 100);
          var yy = baseY - (pdf2 / maxLN) * pdfH;
          if (j === 0) ctx.moveTo(xx, yy);
          else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
      }

      fillPdfBand(0.0005, 0.005, 'rgba(239,83,80,0.48)', C.up);
      fillPdfBand(0.005, MED_SIGMA, 'rgba(38,166,154,0.32)', C.down);
      fillPdfBand(MED_SIGMA, 0.25, 'rgba(247,183,49,0.28)', C.spot);
      fillPdfBand(0.25, 0.40, 'rgba(239,83,80,0.48)', C.up);

      // Axis line & ticks
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gx, baseY);
      ctx.lineTo(gx + gw, baseY);
      ctx.stroke();

      ctx.font = '600 10px ' + MONO;
      ctx.fillStyle = C.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      [0, 10, 20, 30, 40].forEach(function (tv) {
        var tx = xSig(tv);
        ctx.strokeStyle = 'rgba(148,163,184,0.4)';
        ctx.beginPath(); ctx.moveTo(tx, baseY); ctx.lineTo(tx, baseY + 5); ctx.stroke();
        ctx.fillText(tv + '%', tv === 0 ? tx - 2 : tx, baseY + 8);
      });

      // Steel bumper walls at 0.5% and 25.0%
      ctx.strokeStyle = C.ivory;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(xLo, baseY - pdfH - 18); ctx.lineTo(xLo, baseY + 4);
      ctx.moveTo(xHi, baseY - pdfH - 18); ctx.lineTo(xHi, baseY + 4);
      ctx.stroke();

      // Cleanly aligned title: 安全截断 \mathcal{T}_{[0.5%, 25.0%]} with tight crisp subscript
      (function () {
        var cxTitle = (xLo + xHi) * 0.5;
        var cyTitle = 76;
        var mLead = measureMathSafe(ctx, '\\text{安全截断 }', { size: 13, weight: 'bold' });
        var mCal = measureMathSafe(ctx, '\\mathcal{T}', { size: 14, weight: 'bold', mathMode: true });
        ctx.save();
        ctx.font = '700 10px ' + MONO;
        var wSub = ctx.measureText('[0.5%, 25.0%]').width;
        ctx.restore();
        var totW = mLead.width + mCal.width + 2 + wSub;
        var xCur = cxTitle - totW * 0.5;

        drawMathSafe(ctx, '\\text{安全截断 }', xCur, cyTitle, {
          size: 13, weight: 'bold', color: C.ivory, align: 'left', baseline: 'middle'
        });
        xCur += mLead.width;
        drawMathSafe(ctx, '\\mathcal{T}', xCur, cyTitle, {
          size: 14, weight: 'bold', color: C.ivory, align: 'left', baseline: 'middle', mathMode: true
        });
        xCur += mCal.width + 2;
        ctx.save();
        ctx.font = '700 10px ' + MONO;
        ctx.fillStyle = '#cbd5e1';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('[0.5%, 25.0%]', xCur, cyTitle + 3.5);
        ctx.restore();
      })();

      ctx.font = '600 10.5px ' + MONO;
      ctx.fillStyle = C.ivory;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('0.5%', xLo + 10, baseY - pdfH - 30);
      ctx.fillText('25.0%', xHi, baseY - pdfH - 30);

      // Rogue 38.0% & 0.1% wall bounce with Impact FX
      var pRogue = easeOutCubic(seg(p, 0.72, 0.79));
      var pBounce = easeOutCubic(seg(p, 0.79, 0.87));
      var dimRogue = 1 - 0.75 * easeOutCubic(seg(p, 0.86, 0.92));
      var labelFade = 1 - easeOutCubic(seg(p, 0.83, 0.88));

      if (pRogue > 0.02) {
        ctx.save();
        ctx.globalAlpha = pEnter * dimRogue;

        var x38 = xSig(lerp(25.5, 38.0, pRogue));
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(239,83,80,0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(x38, baseY, 5, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        if (pBounce > 0.02) {
          var xBounced = lerp(x38, xHi, pBounce);
          ctx.strokeStyle = C.up;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(x38, baseY - 6);
          ctx.quadraticCurveTo((x38 + xHi) * 0.5, baseY - 46, xBounced, baseY - 6);
          ctx.stroke();

          ctx.fillStyle = C.spot;
          ctx.beginPath(); ctx.arc(xBounced, baseY, 5.5, 0, Math.PI * 2); ctx.fill();

          if (pBounce > 0.75 && typeof root.drawImpactFlash === 'function') {
            var hitP = clamp01((pBounce - 0.75) / 0.25);
            root.drawImpactFlash(ctx, xHi, baseY - 6, 36, hitP, { color: C.up, sparks: 8 });
          }
        }

        // Low rogue 0.1% -> 0.5% lifted 11px above axis (100% clear of 0% tick & cyan curve!)
        var xLow = xSig(lerp(0.4, 0.1, pRogue));
        var lowDotY = baseY - 11;
        ctx.fillStyle = C.up;
        ctx.beginPath(); ctx.arc(xLow, lowDotY, 4.2, 0, Math.PI * 2); ctx.fill();
        if (pBounce > 0.2) {
          var xLowBounced = lerp(xLow, xLo, clamp01((pBounce - 0.2) / 0.8));
          ctx.strokeStyle = C.spot;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(xLow, lowDotY); ctx.lineTo(xLowBounced, lowDotY); ctx.stroke();
          ctx.fillStyle = C.spot;
          ctx.beginPath(); ctx.arc(xLowBounced, lowDotY, 4.5, 0, Math.PI * 2); ctx.fill();
        }

        if (labelFade > 0.01) {
          ctx.save();
          ctx.globalAlpha = pEnter * labelFade;
          ctx.font = '700 10.5px ' + MONO;
          ctx.fillStyle = C.up;
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'center';
          ctx.fillText('38.0%→25.0%', (x38 + xHi) * 0.5, baseY - 56);

          // Red 0.1%->0.5% placed cleanly LEFT & ABOVE the 0.5% wall / cyan curve with short leader arrow
          var lowLblX = xLo - 18;
          var lowLblY = baseY - 54;
          ctx.textAlign = 'right';
          ctx.fillText('0.1%→0.5%', lowLblX, lowLblY);

          var lStartX = lowLblX + 4;
          var lStartY = lowLblY + 7;
          var lEndX = xLow - 3;
          var lEndY = lowDotY - 6;
          ctx.strokeStyle = 'rgba(239,83,80,0.85)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(lStartX, lStartY);
          ctx.lineTo(lEndX, lEndY);
          ctx.stroke();
          drawArrowHead(ctx, lEndX, lEndY, Math.atan2(lEndY - lStartY, lEndX - lStartX), 5, C.up);
          ctx.restore();
        }

        ctx.restore();
      }

      // Smooth descending emerald median marker onto 10.45% (replaces ghost-dock wire)
      var pWire = easeOutCubic(seg(p, 0.78, 0.87));
      var wireFade = 1 - easeOutCubic(seg(p, 0.85, 0.90));
      if (pWire > 0.01 && wireFade > 0.01) {
        var yPeakW = baseY - (logNormPdf(MED_SIGMA, MU_U, S_U) / maxLN) * pdfH;
        var yStartW = yPeakW - 24;
        var yCurW = lerp(yStartW, baseY, pWire);
        ctx.save();
        ctx.globalAlpha = pEnter * wireFade;
        ctx.strokeStyle = 'rgba(38,166,154,0.32)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x1045, yStartW);
        ctx.lineTo(x1045, yCurW);
        ctx.stroke();
        ctx.strokeStyle = C.down;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        if (pWire < 0.99) {
          ctx.fillStyle = C.spot;
          ctx.beginPath(); ctx.arc(x1045, yCurW, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Hero 10.45% lock on the Log-Normal PDF median
      var pLock = easeOutCubic(seg(p, 0.88, 0.97));
      if (pLock > 0.02) {
        var yPeak1045 = baseY - (logNormPdf(MED_SIGMA, MU_U, S_U) / maxLN) * pdfH;
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = C.spot;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x1045, baseY);
        ctx.lineTo(x1045, yPeak1045);
        ctx.stroke();
        ctx.restore();

        if (pLock < 0.95 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, x1045, baseY, 30, pLock, { color: C.spot, sparks: 6 });
        }

        ctx.fillStyle = C.spot;
        ctx.beginPath();
        ctx.arc(x1045, baseY, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        drawMathPill(ctx, '\\hat{\\sigma} = \\mathcal{T}(e^{q_{0.5}}) = 10.45\\%', (xLo + xHi) * 0.54, baseY - pdfH * 0.62, {
          size: 12,
          color: C.spot,
          align: 'center',
          pillStroke: 'rgba(247,183,49,0.55)',
          padX: 12,
          padY: 4
        });
      }

      ctx.restore();
    }

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.340,
        text: '假设样本为 $\\{2.0\\%,2.1\\%,2.2\\%,2.3\\%,2.4\\%\\}$，中位数与均值同为 $2.2\\%$；若第 $6$ 个样本出现 $20.0\\%$ 极端值，算术均值立刻被拉偏至 $5.17\\%$，而中位数仅微移至 $2.25\\%$。'
      },
      {
        p0: 0.340, p1: 0.680,
        text: '从对数空间 $u=\\ln\\sigma$ 还原到原始尺度 $\\sigma=e^u$ 时，指数函数为严格下凸函数，琴生不等式导致 $e^{\\mathbb{E}[u]}<\\mathbb{E}[e^u]$（$10.45\\%<11.56\\%$）；而中位数满足严格单调等变性，$e^{q_{0.5}}=10.45\\%$ 精确无偏。'
      },
      {
        p0: 0.680, p1: 1.010,
        text: '最后施加区间截断算子 $\\mathcal{T}_{[a,b]}(u)$ 安全护栏：教学示意区间 $[0.5\\%,25.0\\%]$ 将极端尾部预测钳位至边界（主模型采用更宽的 $[0.1\\%,50.0\\%]$），同时完整保留安全区内的 $e^{q_{0.5}}=10.45\\%$。'
      }
    ];

    var state = root.createStudioStage(el, {
      subtitles: SUBTITLES,
      height: H,
      duration: DURATION,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        fillRectSafe(ctx, 0, 0, w, h);

        // Camera + guarded Impact Shake on Act 1 slam (0.15..0.21) & Act 3 wall bounce (0.83..0.88)
        var shakeImp = 0;
        if (p >= 0.15 && p <= 0.21) shakeImp = Math.sin(seg(p, 0.15, 0.21) * Math.PI) * 0.85;
        else if (p >= 0.83 && p <= 0.88) shakeImp = Math.sin(seg(p, 0.83, 0.88) * Math.PI) * 0.75;

        var shake = (shakeImp > 0.01 && typeof root.applyImpactShake === 'function')
          ? root.applyImpactShake(ctx, shakeImp, t, { maxAmp: 3.0, freq: 44 })
          : null;

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, W, H, keyframes, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        // Act 1: Centered Lever -> shrinks & dims to top strip (safe zone y >= 22)
        var pDock1 = seg(p, 0.30, 0.40);
        var from1 = { x: 78, y: 102, w: 624, h: 224 };
        var to1   = { x: 74, y: 22,  w: 632, h: 62 };
        if (typeof root.tweenTransform === 'function') {
          root.tweenTransform(ctx, pDock1, from1, to1, function (c, rect, gp) {
            drawAct1(c, rect, gp, p);
          });
        } else {
          var gp1 = easeInOutCubic(pDock1);
          drawAct1(ctx, {
            x: lerp(from1.x, to1.x, gp1), y: lerp(from1.y, to1.y, gp1),
            w: lerp(from1.w, to1.w, gp1), h: lerp(from1.h, to1.h, gp1)
          }, gp1, p);
        }

        // Act 2: Dual-Axis Real PDF Transformation -> docks & dims to left <=22% width
        var pEnter2 = easeOutCubic(seg(p, 0.34, 0.43));
        var pDock2 = seg(p, 0.66, 0.76);
        var from2 = { x: 72, y: 92, w: 636, h: 312 };
        var to2   = { x: 34, y: 94, w: 146, h: 296 };
        var act2Anchor = null;
        if (pEnter2 > 0.01) {
          if (typeof root.tweenTransform === 'function') {
            root.tweenTransform(ctx, pDock2, from2, to2, function (c, rect, gp) {
              act2Anchor = drawAct2(c, rect, gp, p, pEnter2);
            });
          } else {
            var gp2 = easeInOutCubic(pDock2);
            act2Anchor = drawAct2(ctx, {
              x: lerp(from2.x, to2.x, gp2), y: lerp(from2.y, to2.y, gp2),
              w: lerp(from2.w, to2.w, gp2), h: lerp(from2.h, to2.h, gp2)
            }, gp2, p, pEnter2);
          }
        }

        // Act 3: Full-stage Guardrail Corridor WITH Real Shaded Log-Normal PDF
        drawAct3(ctx, p, act2Anchor);

        cam.reset(ctx);
        if (shake && typeof shake.restore === 'function') {
          shake.restore();
        }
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
})(typeof window !== 'undefined' ? window : this);
