/**
 * Scene 41 Studio (#w-qlike-cliff) — QLIKE 不对称悬崖
 * ANTI-PPT Connected Geometry Standard (zoom = 1.0, duration = 15.0s):
 *   0) Act 0 (p = 0.00..0.24): Clean open-canvas definition of Variance Ratio
 *      r = sigma_real^2 / sigma_hat^2 (r < 1 over-forecast, r = 1 exact, r > 1 under-forecast)
 *      and Diebold-Mariano significance metric DM = d_bar / SE_HAC(d) (DM < -1.96).
 *      Strictly alpha = 0 for p >= 0.24 (zero ghosting into Main Acts).
 *   1) Left/Main zone (p = 0.24..1.00): Asymmetric QLIKE cliff f(r) = r - ln(r) - 1 on log-r axis
 *      (r = sigma_real^2 / sigma_hat^2) with an animated glowing probe sliding along
 *      r = 0.5 (0.193) -> r = 0.67 (0.0721) -> r = 1.0 (0) -> r = 2.0 (0.3069)
 *      -> r = 4.0 (1.6137, 22.4x) -> r = 10.0 (6.697 cliff!).
 *   2) Crisp leader lines + dark pills keep 0.0721 and 1.6137 completely clear of curve.
 *   3) Right connected zone: As the probe climbs the under-forecast cliff (r > 1),
 *      physical crimson penalty pulses stream across Bezier conduits into the
 *      Bolt-Tiny bar (0.648) while LoRA stays shielded at 0.591, driving the live
 *      DM test needle past -1.96 to DM = -2.06 (p = 0.039).
 *
 * Registers: window.SCENE_STUDIO['w-qlike-cliff']
 */
(function (root) {
  'use strict';

  root.SCENE_STUDIO = root.SCENE_STUDIO || {};

  var C = {
    bg: '#0b0f19',
    panel: 'rgba(11,15,25,0.92)',
    grid: 'rgba(148,163,184,0.09)',
    axis: 'rgba(148,163,184,0.42)',
    over: '#38bdf8',
    exact: '#f7b731',
    warn: '#fb923c',
    cliff: '#ef5350',
    lora: '#26a69a',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    muted: '#94a3b8',
    dim: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';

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

  function qlike(r) {
    var rr = Math.max(0.05, r);
    return rr - Math.log(rr) - 1;
  }

  function curveColorForR(r) {
    if (r < 0.96) return C.over;
    if (r < 1.35) return C.exact;
    if (r < 2.8) return C.warn;
    return C.cliff;
  }

  function cubicBezierPt(p0, p1, p2, p3, t) {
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

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.muted;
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
    var clean = String(expr).replace(/[$\\{}]/g, '');
    drawTag(ctx, clean, x, y, o);
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11.5) + 'px ' + SANS;
    var w = ctx.measureText(clean).width;
    ctx.restore();
    return { width: w, height: (o.size || 11.5) * 1.2 };
  }

  function measureMathSafe(ctx, expr, opts) {
    if (typeof root.measureMath === 'function') {
      return root.measureMath(ctx, expr, opts);
    }
    var o = opts || {};
    var clean = String(expr).replace(/[$\\{}]/g, '');
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11.5) + 'px ' + SANS;
    var w = ctx.measureText(clean).width;
    ctx.restore();
    return { width: w, height: (o.size || 11.5) * 1.2 };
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
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMathPill(ctx, expr, x, y, opts) {
    var o = opts || {};
    var padX = o.padX != null ? o.padX : 7;
    var padY = o.padY != null ? o.padY : 4;
    var align = o.align || 'center';
    var box = measureMathSafe(ctx, expr, {
      size: o.size || 11,
      weight: o.weight || 'bold'
    });
    var subH = o.tag ? 13 : 0;
    var tagW = 0;
    if (o.tag) {
      ctx.save();
      ctx.font = '600 10px ' + SANS;
      tagW = ctx.measureText(o.tag).width;
      ctx.restore();
    }
    var contentW = Math.max(box.width, tagW);
    var pw = contentW + padX * 2;
    var ph = box.height + subH + padY * 2;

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
      o.pillStroke || 'rgba(148,163,184,0.28)',
      o.radius || 5
    );

    var cx = px + pw * 0.5;
    if (o.tag) {
      drawTag(ctx, o.tag, cx, py + padY + 5, {
        size: 10,
        weight: '700',
        color: o.tagColor || o.color || C.muted,
        align: 'center'
      });
      drawMathSafe(ctx, expr, cx, py + padY + subH + box.height * 0.5, {
        size: o.size || 11,
        color: o.color || C.text,
        weight: o.weight || 'bold',
        align: 'center',
        baseline: 'middle'
      });
    } else {
      drawMathSafe(ctx, expr, cx, y, {
        size: o.size || 11,
        color: o.color || C.text,
        weight: o.weight || 'bold',
        align: 'center',
        baseline: 'middle'
      });
    }
    return { x: px, y: py, w: pw, h: ph };
  }

  function drawGlowingNode(ctx, x, y, r, color, glowScale) {
    ctx.save();
    var gs = glowScale || 2.4;
    var grad = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * gs);
    grad.addColorStop(0, color);
    grad.addColorStop(0.45, color);
    grad.addColorStop(1, 'rgba(11,15,25,0)');
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r * gs, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    var core = ctx.createRadialGradient(x - r * 0.28, y - r * 0.28, r * 0.1, x, y, r);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.42, color);
    core.addColorStop(1, '#0f172a');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(248,250,252,0.75)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  // Piecewise smooth trajectory for the animated probe along ln(r)
  function evalProbeR(p) {
    var stops = [
      { p: 0.00, r: 0.44 },
      { p: 0.09, r: 0.50 },
      { p: 0.16, r: 0.6667 },
      { p: 0.22, r: 0.6667 },
      { p: 0.30, r: 1.00 },
      { p: 0.34, r: 1.00 },
      { p: 0.42, r: 2.00 },
      { p: 0.45, r: 2.00 },
      { p: 0.54, r: 4.00 },
      { p: 0.59, r: 4.00 },
      { p: 0.74, r: 10.00 },
      { p: 1.00, r: 10.00 }
    ];
    if (p <= stops[0].p) return stops[0].r;
    if (p >= stops[stops.length - 1].p) return stops[stops.length - 1].r;
    for (var i = 0; i < stops.length - 1; i++) {
      var a = stops[i];
      var b = stops[i + 1];
      if (p >= a.p && p <= b.p) {
        var u = (b.p > a.p) ? easeInOutCubic((p - a.p) / (b.p - a.p)) : 1;
        var lnR = lerp(Math.log(a.r), Math.log(b.r), u);
        return Math.exp(lnR);
      }
    }
    return 10.0;
  }

  root.SCENE_STUDIO['w-qlike-cliff'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    var W = 740;
    var H = 410;
    var keyframes = [
      { p: 0.00, cx: W * 0.5, cy: H * 0.5, zoom: 1.00 },
      { p: 1.00, cx: W * 0.5, cy: H * 0.5, zoom: 1.00 }
    ];

    // Left / Main Zone geometry (log-r X axis, linear f(r) Y axis)
    var pL = 54;
    var pR = 468;
    var pw = pR - pL;
    var pT = 44;
    var pB = 340;
    var ph = pB - pT;

    var rMin = 0.32;
    var rMax = 10.8;
    var lnMin = Math.log(rMin);
    var lnMax = Math.log(rMax);
    var fMax = 7.2;

    function mapX(r) {
      var u = (Math.log(Math.max(rMin, r)) - lnMin) / (lnMax - lnMin);
      return pL + u * pw;
    }

    function mapY(f) {
      return pB - (clamp(f, 0, fMax) / fMax) * ph;
    }

    // Right Connected Zone geometry (aligned on yBase = pB = 340)
    var barAxisX = 556;
    var barAreaR = 716;
    var barTopY = 160;
    var barBaseY = pB;
    var barHMax = barBaseY - barTopY; // 180px for QLIKE in [0, 0.75]
    var barQMax = 0.75;

    function mapBarY(q) {
      return barBaseY - (clamp(q, 0, barQMax) / barQMax) * barHMax;
    }

    var zeroCX = 594;
    var loraCX = 678;
    var barW = 40;

    // DM Track geometry (top right)
    var dmL = 552;
    var dmR = 710;
    var dmY = 82;
    function mapDmX(z) {
      return dmL + ((clamp(z, -3.0, 1.0) - (-3.0)) / 4.0) * (dmR - dmL);
    }

    function drawLeftAxes(ctx) {
      // Subtle horizontal gridlines + Y ticks (visible from t = 0)
      for (var yv = 0; yv <= 7; yv++) {
        var gy = mapY(yv);
        ctx.save();
        ctx.strokeStyle = yv === 0 ? C.axis : C.grid;
        ctx.lineWidth = yv === 0 ? 1.3 : 1;
        ctx.beginPath();
        ctx.moveTo(pL, gy);
        ctx.lineTo(pR, gy);
        ctx.stroke();

        // Tick mark
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pL - 4, gy);
        ctx.lineTo(pL, gy);
        ctx.stroke();
        ctx.restore();

        drawMathSafe(ctx, '$' + yv + '$', pL - 8, gy, {
          size: 10.5,
          color: yv === 0 ? C.text : C.muted,
          align: 'right',
          baseline: 'middle'
        });
      }

      // Vertical axis spine
      ctx.save();
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(pL, pT);
      ctx.lineTo(pL, pB);
      ctx.stroke();
      ctx.restore();

      // Log-spaced X ticks + vertical guides (visible from t = 0)
      var xTicks = [
        { r: 0.5, lbl: '0.5', col: C.over },
        { r: 1.0, lbl: '1', col: C.exact },
        { r: 2.0, lbl: '2', col: C.muted },
        { r: 4.0, lbl: '4', col: C.warn },
        { r: 10.0, lbl: '10', col: C.cliff }
      ];
      for (var i = 0; i < xTicks.length; i++) {
        var tk = xTicks[i];
        var tx = mapX(tk.r);
        ctx.save();
        if (tk.r === 1.0) {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(247,183,49,0.42)';
          ctx.lineWidth = 1.2;
        } else {
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
        }
        ctx.beginPath();
        ctx.moveTo(tx, pT);
        ctx.lineTo(tx, pB);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = tk.r === 1.0 ? C.exact : C.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tx, pB);
        ctx.lineTo(tx, pB + 4);
        ctx.stroke();
        ctx.restore();

        drawMathSafe(ctx, '$' + tk.lbl + '$', tx, pB + 15, {
          size: 10.5,
          color: tk.col,
          weight: tk.r === 1.0 || tk.r === 10.0 ? 'bold' : 'normal',
          align: 'center',
          baseline: 'middle'
        });
      }

      // Region micro-tags (0-4 字) above plot top
      var x1 = mapX(1.0);
      drawTag(ctx, '高估缓坡', (pL + x1) * 0.5, 24, {
        size: 11,
        weight: '700',
        color: C.over,
        align: 'center'
      });
      drawTag(ctx, '低估悬崖', (x1 + pR) * 0.5, 24, {
        size: 11,
        weight: '700',
        color: C.cliff,
        align: 'center'
      });

      // Math labels
      drawMathSafe(ctx, '$f(r) = r - \\ln r - 1$', pL + 12, pT + 18, {
        size: 13.5,
        color: C.ivory,
        weight: 'bold',
        align: 'left',
        baseline: 'middle'
      });
      drawMathSafe(ctx, '$f\'\'(r) = 1/r^2 > 0$', pL + 12, pT + 38, {
        size: 10.5,
        color: C.muted,
        align: 'left',
        baseline: 'middle'
      });
      drawMathSafe(ctx, '$r = \\sigma_{\\text{real}}^2 / \\hat{\\sigma}^2$', pL + pw * 0.5, 383, {
        size: 11.5,
        color: C.text,
        align: 'center',
        baseline: 'middle'
      });
    }

    function drawQlikeCurve(ctx, p) {
      var N = 160;
      var drawProg = 0.25 + 0.75 * easeOutCubic(seg(p, 0.00, 0.14));

      // Faint full reference ghost from t = 0 so geometry is immediately legible
      ctx.save();
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var g = 0; g <= N; g++) {
        var rg = Math.exp(lerp(lnMin, Math.log(10.4), g / N));
        var gx = mapX(rg);
        var gy = mapY(qlike(rg));
        if (g === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
      ctx.restore();

      // Under-curve asymmetric gradient fills (cool left mild slope vs fiery right cliff)
      var lim = Math.max(4, Math.floor(N * drawProg));
      var x1 = mapX(1.0);

      // Left mild fill (r <= 1)
      ctx.save();
      ctx.beginPath();
      var startedL = false;
      var lastLX = pL;
      for (var i = 0; i <= lim; i++) {
        var rL = Math.exp(lerp(lnMin, Math.log(10.4), i / N));
        if (rL > 1.0) break;
        var lx = mapX(rL);
        var ly = mapY(qlike(rL));
        if (!startedL) {
          ctx.moveTo(lx, pB);
          ctx.lineTo(lx, ly);
          startedL = true;
        } else {
          ctx.lineTo(lx, ly);
        }
        lastLX = lx;
      }
      if (startedL) {
        ctx.lineTo(lastLX, pB);
        ctx.closePath();
        ctx.fillStyle = 'rgba(56,189,248,0.12)';
        ctx.fill();
      }
      ctx.restore();

      // Right cliff fill (r >= 1)
      var cliffIntensity = 0.16 + 0.18 * easeOutCubic(seg(p, 0.45, 0.75));
      ctx.save();
      ctx.beginPath();
      var startedR = false;
      var lastRX = x1;
      for (var j = 0; j <= lim; j++) {
        var rR = Math.exp(lerp(lnMin, Math.log(10.4), j / N));
        if (rR < 1.0) continue;
        var rx = mapX(rR);
        var ry = mapY(qlike(rR));
        if (!startedR) {
          ctx.moveTo(x1, pB);
          ctx.lineTo(rx, ry);
          startedR = true;
        } else {
          ctx.lineTo(rx, ry);
        }
        lastRX = rx;
      }
      if (startedR) {
        ctx.lineTo(lastRX, pB);
        ctx.closePath();
        var rGrad = ctx.createLinearGradient(x1, pB, pR, pT);
        rGrad.addColorStop(0, 'rgba(247,183,49,0.06)');
        rGrad.addColorStop(0.45, 'rgba(251,146,60,' + (cliffIntensity * 0.7).toFixed(3) + ')');
        rGrad.addColorStop(1, 'rgba(239,83,80,' + cliffIntensity.toFixed(3) + ')');
        ctx.fillStyle = rGrad;
        ctx.fill();
      }
      ctx.restore();

      // Main luminous curve stroke with horizontal color gradient
      ctx.save();
      var strokeGrad = ctx.createLinearGradient(pL, pB, pR, pT);
      strokeGrad.addColorStop(0.00, C.over);
      strokeGrad.addColorStop(0.32, C.exact);
      strokeGrad.addColorStop(0.55, C.warn);
      strokeGrad.addColorStop(0.78, C.cliff);
      strokeGrad.addColorStop(1.00, '#ff4d6d');

      // Outer subtle glow
      ctx.strokeStyle = strokeGrad;
      ctx.lineWidth = 6.0;
      ctx.globalAlpha = 0.18;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (var k = 0; k <= lim; k++) {
        var rk = Math.exp(lerp(lnMin, Math.log(10.4), k / N));
        var kx = mapX(rk);
        var ky = mapY(qlike(rk));
        if (k === 0) ctx.moveTo(kx, ky); else ctx.lineTo(kx, ky);
      }
      ctx.stroke();

      // Crisp inner stroke
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    }

    function drawLeaderCallout(ctx, ptX, ptY, elbowX, elbowY, endX, endY, col, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([3, 2.5]);
      ctx.beginPath();
      ctx.moveTo(ptX, ptY);
      ctx.lineTo(elbowX, elbowY);
      if (elbowX !== endX || elbowY !== endY) {
        ctx.lineTo(endX, endY);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Small anchor ring on curve
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(ptX, ptY, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = C.ivory;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    }

    function drawMilestoneCallouts(ctx, p) {
      // 1) r = 0.5 -> 0.193 subtle anchor dot on left slope (live readout carried by probe; dot persists lightly)
      var a05 = easeOutCubic(seg(p, 0.04, 0.12));
      if (a05 > 0.01) {
        var x05 = mapX(0.5);
        var y05 = mapY(qlike(0.5));
        ctx.save();
        ctx.globalAlpha = a05 * 0.85;
        ctx.fillStyle = C.over;
        ctx.beginPath();
        ctx.arc(x05, y05, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // 2) r = 0.6667 -> 0.0721 (over-forecast 50% — sits completely clear of curve)
      var a067 = easeOutCubic(seg(p, 0.12, 0.18));
      if (a067 > 0.01) {
        var x67 = mapX(2 / 3);
        var y67 = mapY(qlike(2 / 3));
        drawLeaderCallout(ctx, x67, y67, x67, 200, 154, 200, C.over, a067);
        ctx.save();
        ctx.globalAlpha = a067;
        drawMathPill(ctx, '$0.0721$', 154, 200, {
          size: 11.5,
          color: C.over,
          tag: '高估50%',
          tagColor: '#7dd3fc',
          align: 'left',
          pillStroke: 'rgba(56,189,248,0.65)',
          padX: 8,
          padY: 4
        });
        ctx.restore();
      }

      // 3) r = 1.0 -> 0 (exact hit global min)
      var a10 = easeOutCubic(seg(p, 0.25, 0.32));
      if (a10 > 0.01) {
        var x10 = mapX(1.0);
        var y10 = mapY(0);
        drawLeaderCallout(ctx, x10, y10, 197, 294, 197, 294, C.exact, a10);
        ctx.save();
        ctx.globalAlpha = a10;
        drawMathPill(ctx, '$f(1)=0$', 197, 294, {
          size: 11,
          color: C.exact,
          align: 'left',
          pillStroke: 'rgba(247,183,49,0.55)',
          padX: 6,
          padY: 3.5
        });
        ctx.restore();
      }

      // 4) r = 2.0 -> 0.3069 (4.3x)
      var a20 = easeOutCubic(seg(p, 0.37, 0.44));
      if (a20 > 0.01) {
        var x20 = mapX(2.0);
        var y20 = mapY(qlike(2.0));
        drawLeaderCallout(ctx, x20, y20, x20, 268, x20, 268, C.warn, a20);
        ctx.save();
        ctx.globalAlpha = a20;
        drawMathPill(ctx, '$0.3069\\;(4.3\\times)$', x20, 254, {
          size: 10.5,
          color: C.warn,
          align: 'center',
          pillStroke: 'rgba(251,146,60,0.50)',
          padX: 6,
          padY: 3.5
        });
        ctx.restore();
      }

      // 5) r = 4.0 -> 1.6137 (22.4x — HERO callout completely clear of curve!)
      var a40 = easeOutCubic(seg(p, 0.49, 0.56));
      if (a40 > 0.01) {
        var x40 = mapX(4.0);
        var y40 = mapY(qlike(4.0));
        drawLeaderCallout(ctx, x40, y40, x40, 150, 336, 150, C.cliff, a40);
        ctx.save();
        ctx.globalAlpha = a40;
        drawMathPill(ctx, '$1.6137\\;(22.4\\times)$', 336, 150, {
          size: 11.5,
          color: '#fca5a5',
          tag: '低估75%',
          tagColor: C.cliff,
          align: 'right',
          pillStroke: 'rgba(239,83,80,0.72)',
          padX: 8,
          padY: 4
        });
        ctx.restore();
      }

      // 6) r = 10.0 -> 6.697 (Cliff peak!)
      var a100 = easeOutCubic(seg(p, 0.67, 0.76));
      if (a100 > 0.01) {
        var x100 = mapX(10.0);
        var y100 = mapY(qlike(10.0));
        drawLeaderCallout(ctx, x100, y100, 412, y100, 412, y100, '#ff4d6d', a100);
        ctx.save();
        ctx.globalAlpha = a100;
        drawMathPill(ctx, '$r=10 \\to 6.697$', 412, y100, {
          size: 11.5,
          color: '#fecdd3',
          tag: '悬崖暴罚',
          tagColor: '#ff4d6d',
          align: 'right',
          pillStroke: 'rgba(255,77,109,0.78)',
          padX: 8,
          padY: 4
        });
        ctx.restore();
      }
    }

    function drawAnimatedProbe(ctx, p, t) {
      var rNow = evalProbeR(p);
      // Subtle alive shimmer at peak hold
      if (p > 0.78) {
        rNow = 10.0 - 0.14 * (0.5 - 0.5 * Math.cos((p - 0.78) * Math.PI * 10));
      }
      var fNow = qlike(rNow);
      var px = mapX(rNow);
      var py = mapY(fNow);
      var col = curveColorForR(rNow);

      // Luminous wake trailing behind probe along curve
      ctx.save();
      var trailSteps = 18;
      var lnNow = Math.log(rNow);
      for (var s = 0; s < trailSteps; s++) {
        var frac = s / trailSteps;
        var lnPrev = Math.max(lnMin, lnNow - 0.36 * (1 - frac));
        var rPrev = Math.exp(lnPrev);
        var tx = mapX(rPrev);
        var ty = mapY(qlike(rPrev));
        ctx.fillStyle = col;
        ctx.globalAlpha = frac * frac * 0.45;
        ctx.beginPath();
        ctx.arc(tx, ty, 1.5 + frac * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Subtle crosshair drops to X & Y axes
      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1;
      ctx.setLineDash([2.5, 3]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, pB);
      ctx.moveTo(pL, py);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Pulsing outer alert ring when in cliff danger zone (r > 3)
      if (rNow > 2.5) {
        var pulse = ((t * 1.4) % 1);
        ctx.save();
        ctx.strokeStyle = col;
        ctx.globalAlpha = (1 - pulse) * 0.6;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px, py, 7 + pulse * 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Main glowing probe orb
      drawGlowingNode(ctx, px, py, 6.4, col, 2.8);

      // Probe carries its own live floating readout ONLY when moving between locked milestones
      // (yields cleanly whenever resting on an anchored callout so zero duplicate pills appear)
      var lockedAnchors = [2 / 3, 1.0, 2.0, 4.0, 10.0];
      var nearAnchor = 0;
      for (var ai = 0; ai < lockedAnchors.length; ai++) {
        var dLog = Math.abs(Math.log(rNow) - Math.log(lockedAnchors[ai]));
        if (dLog < 0.14) {
          nearAnchor = Math.max(nearAnchor, 1 - dLog / 0.14);
        }
      }
      var liveAlpha = clamp01(1 - nearAnchor * 1.35);
      if (liveAlpha > 0.04) {
        var rStr = rNow >= 9.95 ? '10.0' : rNow.toFixed(2);
        var fStr = fNow < 0.0005 ? '0.000' : (fNow < 1 ? fNow.toFixed(3) : fNow.toFixed(2));
        var badgeX = clamp(px - 10, pL + 58, pR - 64);
        var badgeY = clamp(py - 26, pT + 22, pB - 28);
        ctx.save();
        ctx.globalAlpha = liveAlpha;
        drawMathPill(ctx, '$r=' + rStr + '\\;\\to\\;' + fStr + '$', badgeX, badgeY, {
          size: 10.5,
          color: col,
          align: rNow > 3.0 ? 'right' : 'center',
          pillFill: 'rgba(11,15,25,0.92)',
          pillStroke: col === C.cliff ? 'rgba(239,83,80,0.60)' : 'rgba(148,163,184,0.34)',
          padX: 6,
          padY: 3
        });
        ctx.restore();
      }

      return { r: rNow, f: fNow, x: px, y: py, col: col };
    }

    function drawConnectedRightZone(ctx, p, t, probe) {
      // Right-zone QLIKE bar Y-axis & ticks (visible from t = 0)
      var barTicks = [0.0, 0.2, 0.4, 0.6];
      for (var i = 0; i < barTicks.length; i++) {
        var qv = barTicks[i];
        var by = mapBarY(qv);
        ctx.save();
        ctx.strokeStyle = qv === 0 ? C.axis : C.grid;
        ctx.lineWidth = qv === 0 ? 1.3 : 1;
        ctx.beginPath();
        ctx.moveTo(barAxisX, by);
        ctx.lineTo(barAreaR, by);
        ctx.stroke();

        ctx.strokeStyle = C.axis;
        ctx.beginPath();
        ctx.moveTo(barAxisX - 3, by);
        ctx.lineTo(barAxisX, by);
        ctx.stroke();
        ctx.restore();

        drawMathSafe(ctx, '$' + qv.toFixed(1) + '$', barAxisX - 6, by, {
          size: 9.5,
          color: C.muted,
          align: 'right',
          baseline: 'middle'
        });
      }

      // Vertical bar axis spine
      ctx.save();
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(barAxisX, barTopY);
      ctx.lineTo(barAxisX, barBaseY);
      ctx.stroke();
      ctx.restore();

      // Compact bar zone header (no box!)
      drawTag(ctx, '实证均值', barAxisX + (barAreaR - barAxisX) * 0.5, barTopY - 16, {
        size: 11,
        weight: '700',
        color: C.muted,
        align: 'center'
      });

      // Bar heights driven physically by probe progress & cliff penalty pulses
      var baseRise = easeOutCubic(seg(p, 0.00, 0.16));
      var cliffPulseDrive = easeInOutCubic(seg(p, 0.48, 0.84));

      var loraVal = lerp(0.18, 0.591, baseRise);
      var zeroBaseVal = lerp(0.18, 0.591, baseRise);
      var zeroExcess = 0.057 * cliffPulseDrive; // 0.591 + 0.057 = 0.648
      var zeroTotalVal = zeroBaseVal + zeroExcess;

      var loraTopY = mapBarY(loraVal);
      var zeroBaseTopY = mapBarY(zeroBaseVal);
      var zeroTopY = mapBarY(zeroTotalVal);

      // 1) Physical Penalty Pulse Streams (Cliff -> Zero-Shot bar!)
      var pulseStream1 = seg(p, 0.46, 0.58);
      var pulseStream2 = seg(p, 0.64, 0.78);

      function renderPulseConduit(startPt, ctrl1, ctrl2, endPt, strength, col, phaseOffset, count) {
        if (strength <= 0.01) return;
        ctx.save();
        // Faint glowing curved conduit
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.22 * strength;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(startPt.x, startPt.y);
        ctx.bezierCurveTo(ctrl1.x, ctrl1.y, ctrl2.x, ctrl2.y, endPt.x, endPt.y);
        ctx.stroke();

        // Traveling glowing energy beads
        for (var b = 0; b < count; b++) {
          var prog = ((p * 3.8 + phaseOffset + b / count) % 1);
          var pt = cubicBezierPt(startPt, ctrl1, ctrl2, endPt, prog);
          var fade = Math.sin(prog * Math.PI);
          ctx.globalAlpha = fade * strength * 0.92;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 2.8 + 1.4 * fade, 0, Math.PI * 2);
          ctx.fill();

          // Bright white hot core
          ctx.globalAlpha = fade * strength * 0.95;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.3, 0, Math.PI * 2);
          ctx.fill();

          // Short motion trail
          var prevPt = cubicBezierPt(startPt, ctrl1, ctrl2, endPt, Math.max(0, prog - 0.05));
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.2;
          ctx.globalAlpha = fade * strength * 0.45;
          ctx.beginPath();
          ctx.moveTo(prevPt.x, prevPt.y);
          ctx.lineTo(pt.x, pt.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      var targetImpact = { x: zeroCX, y: zeroTopY };
      // Stream 1 from r = 4.0 (1.6137) -> cleanly into Zero-Shot bar (left bar cx=598)
      renderPulseConduit(
        { x: mapX(4.0), y: mapY(qlike(4.0)) },
        { x: 465, y: 262 },
        { x: 525, y: 210 },
        targetImpact,
        pulseStream1,
        C.warn,
        0.0,
        4
      );
      // Stream 2 from r = 10.0 (6.697 cliff peak) -> cleanly through gutter left of DM track into Zero-Shot
      renderPulseConduit(
        { x: mapX(10.0), y: mapY(qlike(10.0)) },
        { x: 500, y: 108 },
        { x: 535, y: 150 },
        targetImpact,
        pulseStream2,
        C.cliff,
        0.37,
        5
      );

      // 2) Draw LoRA Bar (0.591, calm teal-ivory gradient + glowing top rim shield)
      ctx.save();
      var loraGrad = ctx.createLinearGradient(0, loraTopY, 0, barBaseY);
      loraGrad.addColorStop(0, '#5eead4');
      loraGrad.addColorStop(0.35, C.lora);
      loraGrad.addColorStop(1, 'rgba(38,166,154,0.28)');
      ctx.fillStyle = loraGrad;
      ctx.fillRect(loraCX - barW * 0.5, loraTopY, barW, barBaseY - loraTopY);

      ctx.strokeStyle = 'rgba(94,234,212,0.75)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(loraCX - barW * 0.5, loraTopY, barW, barBaseY - loraTopY);

      // Clean luminous top rim on LoRA bar when cliff pulses are active (never blocks labels!)
      if (cliffPulseDrive > 0.05) {
        ctx.strokeStyle = '#5eead4';
        ctx.globalAlpha = 0.85 * cliffPulseDrive;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(loraCX - barW * 0.5 - 2, loraTopY);
        ctx.lineTo(loraCX + barW * 0.5 + 2, loraTopY);
        ctx.stroke();
      }
      ctx.restore();

      // 3) Draw Zero-Shot Bar (0.591 base + crimson cliff-penalty excess -> 0.648)
      ctx.save();
      var baseGrad = ctx.createLinearGradient(0, zeroBaseTopY, 0, barBaseY);
      baseGrad.addColorStop(0, '#94a3b8');
      baseGrad.addColorStop(1, 'rgba(100,116,139,0.28)');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(zeroCX - barW * 0.5, zeroBaseTopY, barW, barBaseY - zeroBaseTopY);

      if (zeroExcess > 0.001) {
        var penGrad = ctx.createLinearGradient(0, zeroTopY, 0, zeroBaseTopY);
        penGrad.addColorStop(0, '#ff4d6d');
        penGrad.addColorStop(1, C.cliff);
        ctx.fillStyle = penGrad;
        ctx.fillRect(zeroCX - barW * 0.5, zeroTopY, barW, zeroBaseTopY - zeroTopY);

        // Impact ripple glow on Zero-Shot cap
        var rip = ((t * 1.8) % 1);
        ctx.strokeStyle = C.cliff;
        ctx.globalAlpha = (1 - rip) * 0.65 * cliffPulseDrive;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(zeroCX, zeroTopY, barW * (0.45 + rip * 0.55), 3 + rip * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      ctx.strokeStyle = cliffPulseDrive > 0.2 ? 'rgba(239,83,80,0.8)' : 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(zeroCX - barW * 0.5, zeroTopY, barW, barBaseY - zeroTopY);
      ctx.restore();

      // Dashed horizontal step reference from LoRA top across to Zero-Shot + caliper arrow
      if (cliffPulseDrive > 0.15) {
        ctx.save();
        ctx.globalAlpha = cliffPulseDrive;
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(94,234,212,0.65)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(zeroCX + barW * 0.5, loraTopY);
        ctx.lineTo(loraCX - barW * 0.5, loraTopY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Crisp vertical difference caliper between the two bars
        var calX = (zeroCX + loraCX) * 0.5;
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(calX, zeroTopY);
        ctx.lineTo(calX, loraTopY);
        ctx.stroke();
        // Tiny top/bottom ticks on caliper
        ctx.beginPath();
        ctx.moveTo(calX - 4, zeroTopY);
        ctx.lineTo(calX + 4, zeroTopY);
        ctx.moveTo(calX - 4, loraTopY);
        ctx.lineTo(calX + 4, loraTopY);
        ctx.stroke();
        ctx.restore();
      }

      // Crisp bar value labels: Zero-Shot cleanly ABOVE bar; LoRA cleanly INSIDE bar with dark pill
      // (100% clear of the I-caliper bracket between bars and the top rim!)
      if (baseRise > 0.35) {
        drawMathSafe(ctx, '$' + zeroTotalVal.toFixed(3) + '$', zeroCX, zeroTopY - 13, {
          size: 11.5,
          color: cliffPulseDrive > 0.3 ? '#fca5a5' : C.muted,
          weight: 'bold',
          align: 'center',
          baseline: 'middle'
        });
        drawMathPill(ctx, '$' + loraVal.toFixed(3) + '$', loraCX, loraTopY + 21, {
          size: 10.5,
          color: '#5eead4',
          weight: 'bold',
          align: 'center',
          pillFill: 'rgba(11,15,25,0.82)',
          pillStroke: 'rgba(94,234,212,0.45)',
          padX: 3.5,
          padY: 2.5,
          radius: 4
        });
      }

      // Bar X-axis category labels
      drawTag(ctx, 'LoRA', loraCX, barBaseY + 15, {
        size: 11,
        weight: '700',
        color: C.ivory,
        align: 'center'
      });
      drawTag(ctx, 'Bolt-Tiny', zeroCX, barBaseY + 15, {
        size: 10.5,
        weight: '600',
        color: C.muted,
        align: 'center'
      });

      // Bottom delta summary math aligned cleanly at y = 383
      if (cliffPulseDrive > 0.25) {
        ctx.save();
        ctx.globalAlpha = clamp01((cliffPulseDrive - 0.25) / 0.5);
        drawMathSafe(ctx, '$\\Delta = -0.057$', (loraCX + zeroCX) * 0.5, 383, {
          size: 11.5,
          color: '#5eead4',
          weight: 'bold',
          align: 'center',
          baseline: 'middle'
        });
        ctx.restore();
      }

      // 4) Top-Right Live DM Test Significance Gauge (no PPT box!)
      var dmDrive = easeInOutCubic(seg(p, 0.50, 0.86));
      var dmVal = lerp(0.0, -2.06, dmDrive);
      var xCrit = mapDmX(-1.96);
      var xZero = mapDmX(0.0);
      var xNeedle = mapDmX(dmVal);
      var sigReached = dmVal <= -1.96;

      // Rejection zone left of -1.96
      ctx.save();
      ctx.fillStyle = sigReached ? 'rgba(38,166,154,0.22)' : 'rgba(148,163,184,0.08)';
      ctx.fillRect(dmL, dmY - 9, xCrit - dmL, 18);

      // Horizontal spine
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(dmL, dmY);
      ctx.lineTo(dmR, dmY);
      ctx.stroke();

      // Active travel trail from 0 to current DM
      ctx.strokeStyle = sigReached ? '#5eead4' : C.exact;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(xZero, dmY);
      ctx.lineTo(xNeedle, dmY);
      ctx.stroke();

      // Critical threshold dashed line at -1.96
      ctx.setLineDash([3, 2.5]);
      ctx.strokeStyle = 'rgba(248,250,252,0.78)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(xCrit, dmY - 14);
      ctx.lineTo(xCrit, dmY + 14);
      ctx.stroke();
      ctx.setLineDash([]);

      // Zero tick
      ctx.strokeStyle = C.muted;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(xZero, dmY - 6);
      ctx.lineTo(xZero, dmY + 6);
      ctx.stroke();
      ctx.restore();

      // Live glowing DM needle node
      drawGlowingNode(ctx, xNeedle, dmY, 5.2, sigReached ? '#5eead4' : C.exact, 2.4);

      // DM readout above track
      drawMathPill(ctx, '$\\text{DM} = ' + dmVal.toFixed(2) + '$', (dmL + dmR) * 0.5, 48, {
        size: 12,
        color: sigReached ? '#5eead4' : C.exact,
        align: 'center',
        pillStroke: sigReached ? 'rgba(94,234,212,0.62)' : 'rgba(247,183,49,0.40)',
        padX: 8,
        padY: 3.5
      });

      // Track ticks below
      drawMathSafe(ctx, '$-1.96$', xCrit, dmY + 21, {
        size: 9.5,
        color: C.ivory,
        align: 'center',
        baseline: 'middle'
      });
      drawMathSafe(ctx, '$0$', xZero, dmY + 21, {
        size: 9.5,
        color: C.muted,
        align: 'center',
        baseline: 'middle'
      });

      // Significance confirmation pill once |DM| > 1.96
      var pSig = easeOutCubic(seg(p, 0.78, 0.90));
      if (pSig > 0.01) {
        ctx.save();
        ctx.globalAlpha = pSig;
        drawMathSafe(ctx, '$p = 0.039 < 0.05$', (dmL + dmR) * 0.5, dmY + 38, {
          size: 10.5,
          color: '#5eead4',
          weight: 'bold',
          align: 'center',
          baseline: 'middle'
        });
        ctx.restore();
      }
    }

    function drawAct0Definitions(ctx, p) {
      // Strict alpha = 0 at p >= 0.24 so ZERO ghosting into Main Acts
      if (p >= 0.24) return;
      var fadeOut = 1 - easeInOutCubic(seg(p, 0.21, 0.24));
      var actAlpha = clamp01(fadeOut);
      if (actAlpha <= 0.001) return;

      var railReveal = 0.35 + 0.65 * easeOutCubic(seg(p, 0.00, 0.09));
      var dmReveal = easeOutCubic(seg(p, 0.05, 0.13));
      var dmSlide = easeInOutCubic(seg(p, 0.09, 0.18));

      ctx.save();
      ctx.globalAlpha = actAlpha;

      // --- Part 1: Variance Ratio r = sigma_real^2 / sigma_hat^2 on crisp open ratio rail ---
      drawMathSafe(ctx, '$r = \\sigma_{\\text{real}}^2 / \\hat{\\sigma}^2$', W * 0.5, 50, {
        size: 16,
        color: C.ivory,
        weight: 'bold',
        align: 'center',
        baseline: 'middle'
      });

      var railL = 78;
      var railR = 662;
      var railMid = W * 0.5; // 370
      var railY = 120;
      var halfSpan = (railMid - railL) * railReveal;

      // Cool cyan left span (r < 1) & fiery coral right span (r > 1)
      ctx.save();
      var leftGrad = ctx.createLinearGradient(railL, railY, railMid, railY);
      leftGrad.addColorStop(0, 'rgba(56,189,248,0.32)');
      leftGrad.addColorStop(1, 'rgba(56,189,248,0.88)');
      ctx.strokeStyle = leftGrad;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(railMid - halfSpan, railY);
      ctx.lineTo(railMid, railY);
      ctx.stroke();

      var rightGrad = ctx.createLinearGradient(railMid, railY, railR, railY);
      rightGrad.addColorStop(0, 'rgba(247,183,49,0.88)');
      rightGrad.addColorStop(0.45, 'rgba(251,146,60,0.92)');
      rightGrad.addColorStop(1, 'rgba(239,83,80,0.96)');
      ctx.strokeStyle = rightGrad;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(railMid, railY);
      ctx.lineTo(railMid + halfSpan, railY);
      ctx.stroke();

      // Arrowheads at left/right tips of the open ratio rail
      if (railReveal > 0.5) {
        var arrA = clamp01((railReveal - 0.5) / 0.5);
        ctx.globalAlpha = actAlpha * arrA;
        ctx.fillStyle = C.over;
        ctx.beginPath();
        ctx.moveTo(railMid - halfSpan - 6, railY);
        ctx.lineTo(railMid - halfSpan + 3, railY - 5);
        ctx.lineTo(railMid - halfSpan + 3, railY + 5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = C.cliff;
        ctx.beginPath();
        ctx.moveTo(railMid + halfSpan + 6, railY);
        ctx.lineTo(railMid + halfSpan - 3, railY - 5);
        ctx.lineTo(railMid + halfSpan - 3, railY + 5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Golden anchor orb at r = 1
      drawGlowingNode(ctx, railMid, railY, 6.2, C.exact, 2.6);

      // Left / Center / Right semantic regions (spaced 156px apart, zero boxes)
      var leftX = 214;
      var rightX = 526;

      drawMathSafe(ctx, '$r < 1$', leftX, railY - 25, {
        size: 13.5,
        color: C.over,
        weight: 'bold',
        align: 'center',
        baseline: 'middle'
      });
      drawTag(ctx, '高估波动率 · 保守安全', leftX, railY + 28, {
        size: 11.5,
        weight: '700',
        color: '#7dd3fc',
        align: 'center'
      });
      drawMathSafe(ctx, '$\\hat{\\sigma}^2 > \\sigma_{\\text{real}}^2$', leftX, railY + 52, {
        size: 11,
        color: C.muted,
        align: 'center',
        baseline: 'middle'
      });

      drawMathSafe(ctx, '$r = 1$', railMid, railY - 25, {
        size: 13.5,
        color: C.exact,
        weight: 'bold',
        align: 'center',
        baseline: 'middle'
      });
      drawTag(ctx, '精确预测 · 零损失', railMid, railY + 28, {
        size: 11.5,
        weight: '700',
        color: C.exact,
        align: 'center'
      });
      drawMathSafe(ctx, '$f(1) = 0$', railMid, railY + 52, {
        size: 11,
        color: '#fde68a',
        align: 'center',
        baseline: 'middle'
      });

      drawMathSafe(ctx, '$r > 1$', rightX, railY - 25, {
        size: 13.5,
        color: C.cliff,
        weight: 'bold',
        align: 'center',
        baseline: 'middle'
      });
      drawTag(ctx, '低估波动率 · 尾部缺口!', rightX, railY + 28, {
        size: 11.5,
        weight: '700',
        color: '#fca5a5',
        align: 'center'
      });
      drawMathSafe(ctx, '$\\hat{\\sigma}^2 < \\sigma_{\\text{real}}^2$', rightX, railY + 52, {
        size: 11,
        color: C.muted,
        align: 'center',
        baseline: 'middle'
      });

      // Subtle hairline horizon separator (NOT a box)
      ctx.save();
      ctx.globalAlpha = actAlpha * dmReveal * 0.22;
      ctx.strokeStyle = C.muted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(96, 206);
      ctx.lineTo(W - 96, 206);
      ctx.stroke();
      ctx.restore();

      // --- Part 2: Diebold-Mariano significance metric ---
      if (dmReveal > 0.01) {
        ctx.save();
        ctx.globalAlpha = actAlpha * dmReveal;

        // Left side: exact DM formula & daily loss difference d_t
        var dmFormulaX = 228;
        drawMathSafe(ctx, '$\\text{DM} = \\bar{d} / \\text{SE}_{\\text{HAC}}(d)$', dmFormulaX, 250, {
          size: 14,
          color: C.ivory,
          weight: 'bold',
          align: 'center',
          baseline: 'middle'
        });
        drawMathSafe(ctx, '$d_t = \\text{QLIKE}_{\\text{model}} - \\text{QLIKE}_{\\text{bench}}$', dmFormulaX, 286, {
          size: 11.5,
          color: C.muted,
          align: 'center',
          baseline: 'middle'
        });

        // Right side: open mini DM threshold track (-3 .. +1) showing DM < -1.96 rejection zone
        var tL = 434;
        var tR = 648;
        var tY = 266;
        function mapMiniDm(z) {
          return tL + ((clamp(z, -3.0, 1.0) + 3.0) / 4.0) * (tR - tL);
        }
        var xCrit0 = mapMiniDm(-1.96);
        var xZero0 = mapMiniDm(0.0);
        var zNow = lerp(0.0, -2.06, dmSlide);
        var xDot0 = mapMiniDm(zNow);

        // Teal rejection zone left of -1.96
        ctx.fillStyle = 'rgba(38,166,154,0.20)';
        ctx.fillRect(tL, tY - 10, xCrit0 - tL, 20);

        // Spine
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tL, tY);
        ctx.lineTo(tR, tY);
        ctx.stroke();

        // Active teal travel bar
        ctx.strokeStyle = zNow <= -1.96 ? '#5eead4' : C.exact;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(xZero0, tY);
        ctx.lineTo(xDot0, tY);
        ctx.stroke();

        // Dashed -1.96 threshold line
        ctx.setLineDash([3, 2.5]);
        ctx.strokeStyle = 'rgba(248,250,252,0.82)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(xCrit0, tY - 15);
        ctx.lineTo(xCrit0, tY + 15);
        ctx.stroke();
        ctx.setLineDash([]);

        // Zero tick
        ctx.strokeStyle = C.muted;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(xZero0, tY - 6);
        ctx.lineTo(xZero0, tY + 6);
        ctx.stroke();

        drawGlowingNode(ctx, xDot0, tY, 5.0, zNow <= -1.96 ? '#5eead4' : C.exact, 2.3);

        drawMathSafe(ctx, '$-1.96$', xCrit0, tY + 25, {
          size: 10.5,
          color: C.ivory,
          align: 'center',
          baseline: 'middle'
        });
        drawMathSafe(ctx, '$0$', xZero0, tY + 25, {
          size: 10.5,
          color: C.muted,
          align: 'center',
          baseline: 'middle'
        });
        drawTag(ctx, '5% 显著区', (tL + xCrit0) * 0.5, tY - 22, {
          size: 10,
          weight: '700',
          color: '#5eead4',
          align: 'center'
        });

        // Bottom unified takeaway line (clean borderless math + tag)
        drawMathSafe(ctx, '$\\text{DM} < -1.96$', W * 0.5 - 66, 346, {
          size: 13,
          color: '#5eead4',
          weight: 'bold',
          align: 'right',
          baseline: 'middle'
        });
        drawTag(ctx, '5% 统计显著占优', W * 0.5 - 52, 346, {
          size: 12,
          weight: '700',
          color: C.text,
          align: 'left'
        });

        ctx.restore();
      }

      ctx.restore();
    }

    var SUBTITLES = [
      {
        p0: 0.000, p1: 0.115,
        text: '如何评判波动率预测的优劣？我们先看方差比 $r = \\sigma_{\\text{real}}^2 / \\hat{\\sigma}^2$ 与拟似然损失 $\\text{QLIKE} = r - \\ln r - 1$——它是真实方差与预测方差比值的非对称损失，高估时（$r<1$）仅轻度惩罚，一旦低估暴跌风险（$r>1$）就会招致极重惩罚。'
      },
      {
        p0: 0.115, p1: 0.240,
        text: '为了确认模型优势是不是统计巧合，我们引入 Diebold–Mariano（DM）检验 $\\text{DM} = \\bar{d} / \\text{SE}_{\\text{HAC}}(d)$，其中 $\\text{SE}_{\\text{HAC}}$ 是针对 $5$ 日重叠窗口自相关修正后的稳健标准误；只要 $\\text{DM} < -1.96$，就达到 $5\\%$ 统计显著。'
      },
      {
        p0: 0.240, p1: 0.500,
        text: '切入实证主图，看探针沿 $\\text{QLIKE}$ 曲线滑动：在左侧高估缓坡上，就算把方差高估 $50\\%$（$r=0.67$），损失也只有 $0.0721$；落到精准预测点 $r=1$ 时，损失恰好归零 $f(1)=0$。'
      },
      {
        p0: 0.500, p1: 0.690,
        text: '但只要越过 $r=1$ 进入低估区，曲线立刻变成陡峭悬崖：$r=2$ 时损失跳到 $0.3069$（$4.3\\times$），当真实方差达到预测的 $4$ 倍（$r=4$、低估 $75\\%$），损失暴涨到 $1.6137$，足足是同等高估罚分的 $22.4$ 倍。'
      },
      {
        p0: 0.690, p1: 0.835,
        text: '极端冲击下 $r=10$ 的单日损失飙升至 $6.697$；这些剧烈惩罚脉冲不断推高右侧基准模型 Bolt-Tiny 的平均 QLIKE 至 $0.648$，而微调后的 LoRA 避开了低估悬崖，稳守在 $0.591$（$\\Delta = -0.057$）。'
      },
      {
        p0: 0.835, p1: 1.010,
        text: '看右上角的 Diebold–Mariano（DM）检验仪表：指针果断跨过 $-1.96$ 临界线、定格在 $\\text{DM} = -2.06$，对应 $p = 0.039 < 0.05$，证明 LoRA 超越基准绝非运气。'
      }
    ];

    return root.createStudioStage(el, {
      height: H,
      duration: 15.0,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

        var act0End = 0.24;
        var pm = clamp01((p - act0End) / (1 - act0End));

        var cam = typeof root.applyTrackCamera === 'function'
          ? root.applyTrackCamera(ctx, w, h, W, H, keyframes, p)
          : { apply: function () {}, reset: function () {} };
        cam.apply(ctx);

        if (p < act0End) {
          // Act 0 (0.00..0.24): Crisp opening definition beat (strict alpha=0 for p >= 0.24)
          drawAct0Definitions(ctx, p);
        } else {
          // Remapped Main Animation (0.24..1.00 -> pm in 0.00..1.00)
          var mainFade = 0.35 + 0.65 * easeOutCubic(seg(p, act0End, act0End + 0.03));
          var tMain = Math.max(0, t - act0End * 15.0);
          ctx.save();
          ctx.globalAlpha = mainFade;

          // 1. Full axes & ticks visible immediately upon entering Main Act
          drawLeftAxes(ctx);

          // 2. Asymmetric QLIKE cliff curve
          drawQlikeCurve(ctx, pm);

          // 3. Milestone callouts (0.0721, f(1)=0, 0.3069, 1.6137, 6.697)
          drawMilestoneCallouts(ctx, pm);

          // 4. Animated glowing probe sliding along the curve
          var probe = drawAnimatedProbe(ctx, pm, tMain);

          // 5. Connected physical penalty pulses -> Bolt-Tiny vs LoRA bars & live DM gauge
          drawConnectedRightZone(ctx, pm, tMain, probe);

          ctx.restore();
        }

        cam.reset(ctx);
      }
    });
  };
})(typeof window !== 'undefined' ? window : this);
