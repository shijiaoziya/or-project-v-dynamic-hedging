/**
 * Scene 41 (#w-qlike-cliff) — QLIKE 非对称损失悬崖与 DM 显著性检验
 * Section 5.2.1 & 5.2.2 — 3-Act, 24.0s Gold Standard Quantitative Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): QLIKE convexity f(r) = r - ln(r) - 1, unique minimum r* = 1 (0.0000)
 *                           & mild +50% over-forecast slope r = 0.6667 (0.0721).
 * Act 2 (p = 0.340..0.680): Steep under-forecast cliff: -50% r = 2.00 (0.3069, 4.3x) ->
 *                           crisis -75% r = 4.00 (1.6137, 22.4x).
 * Act 3 (p = 0.680..1.010): Empirical verification — Chronos-2 LoRA 0.591 vs Benchmark 0.648
 *                           (-0.057) with 5-day overlap HAC Diebold-Mariano test DM = -2.06 (p = 0.039).
 *
 * Registers: window.SCENE_STUDIO['w-qlike-cliff']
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
    grid: 'rgba(148,163,184,0.085)',
    axis: 'rgba(148,163,184,0.46)',
    over: '#38bdf8',
    overBright: '#7dd3fc',
    exact: '#f7b731',
    exactBright: '#fde68a',
    warn: '#fb923c',
    warnBright: '#fdba74',
    cliff: '#ef5350',
    cliffBright: '#fca5a5',
    lora: '#34d399',
    loraBright: '#6ee7b7',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  var MONO = '"JetBrains Mono","SFMono-Regular",Consolas,monospace';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '令方差比 $r = \\text{RV}^{2} / \\hat{\\sigma}^{2} > 0$，拟似然损失函数 $\\text{QLIKE}(r) = r - \\ln r - 1$ 严格凸（$f\'\'(r) = 1/r^{2} > 0$），在完美命中 $r = 1.0000$ 处取得唯一零损失 $0.0000$；高估方差 $50\\%$（$r = 0.6667$）仅落在左侧缓坡上，损失仅 $0.0721$。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '当模型低估波动率时，损失沿右侧陡崖急剧攀升：低估 $50\\%$（$r = 2.0000$）损失跃升至 $0.3069$，为高估 $50\\%$ 惩罚的 $4.3$ 倍；危机期低估 $75\\%$（$r = 4.0000$）损失骤升至 $1.6137$，高达高估惩罚的 $22.4$ 倍，严厉防堵尾部漏报。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '在统一主回测窗口上，多变量 Chronos-2 LoRA 将平均 QLIKE 损失由传统基准的 $0.648$ 降至 $0.591$（下降 $0.057$）；经 $5$ 日重叠窗口 Newey–West HAC 标准误修正后，Diebold–Mariano 统计量达到 $\\text{DM} = -2.06$（$p = 0.039 < 0.05$），统计显著占优。'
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

  function setDashSafe(ctx, arr) {
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash(arr || []);
    }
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

  function drawTag(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.save();
    ctx.font = (o.weight || '600') + ' ' + (o.size || 11) + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || C.text;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawMathSafe(ctx, expr, x, y, opts) {
    if (typeof root.drawMath === 'function') {
      return root.drawMath(ctx, expr, x, y, opts || {});
    }
    var o = opts || {};
    var clean = String(expr).replace(/[$\\{}]/g, '');
    drawTag(ctx, clean, x, y, o);
    return { width: clean.length * ((o.size || 11) * 0.58), height: (o.size || 11) * 1.2 };
  }

  function measureMathSafe(ctx, expr, opts) {
    if (typeof root.measureMath === 'function') {
      return root.measureMath(ctx, expr, opts || {});
    }
    var o = opts || {};
    var clean = String(expr).replace(/[$\\{}]/g, '');
    return { width: clean.length * ((o.size || 11) * 0.58), height: (o.size || 11) * 1.2 };
  }

  function drawPillBox(ctx, x, y, w, h, fill, stroke, radius, lw) {
    var r = Math.min(radius || 6, w * 0.5, h * 0.5);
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
      ctx.lineWidth = lw || 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawOpaquePill(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 11;
    var padX = o.padX != null ? o.padX : 8;
    var padY = o.padY != null ? o.padY : 4;
    var align = o.align || 'center';
    var box = measureMathSafe(ctx, expr, { size: sz, weight: o.weight || 'bold' });
    var tagH = o.tag ? 13 : 0;
    var tagW = 0;
    if (o.tag) {
      ctx.save();
      ctx.font = '700 10px ' + SANS;
      tagW = ctx.measureText(o.tag).width;
      ctx.restore();
    }
    var pw = Math.max(box.width, tagW) + padX * 2;
    var ph = Math.max(box.height, sz) + tagH + padY * 2;
    var px = align === 'center' ? x - pw * 0.5 : (align === 'right' ? x - pw : x);
    var py = y - ph * 0.5;

    drawPillBox(ctx, px, py, pw, ph, o.fill || C.pillBg, o.stroke || 'rgba(148,163,184,0.40)', o.radius || 6, o.lw || 1.2);

    var cx = px + pw * 0.5;
    if (o.tag) {
      drawTag(ctx, o.tag, cx, py + padY + 5, {
        size: 10, weight: '700', color: o.tagColor || o.color || C.slate, align: 'center'
      });
      drawMathSafe(ctx, expr, cx, py + padY + tagH + Math.max(box.height, sz) * 0.5, {
        size: sz, color: o.color || C.ivory, weight: o.weight || 'bold', align: 'center', baseline: 'middle'
      });
    } else {
      drawMathSafe(ctx, expr, cx, y, {
        size: sz, color: o.color || C.ivory, weight: o.weight || 'bold', align: 'center', baseline: 'middle'
      });
    }
    return { x: px, y: py, w: pw, h: ph };
  }

  function drawGlowNode(ctx, x, y, r, color) {
    ctx.save();
    var grad = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.0);
    grad.addColorStop(0, color);
    grad.addColorStop(0.45, color);
    grad.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha = 0.48;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    var core = ctx.createRadialGradient(x - r * 0.28, y - r * 0.28, r * 0.1, x, y, r);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.45, color);
    core.addColorStop(1, '#0f172a');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248,250,252,0.78)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  function cubicBezierPt(p0, p1, p2, p3, t) {
    var u = 1 - t;
    var uu = u * u;
    var tt = t * t;
    return {
      x: uu * u * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + tt * t * p3.x,
      y: uu * u * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + tt * t * p3.y
    };
  }

  // Probe slides smoothly across Acts 1 -> 2 -> 3
  function evalProbeR(p) {
    var stops = [
      { p: 0.00, r: 0.42 },
      { p: 0.12, r: 1.00 },
      { p: 0.20, r: 1.00 },
      { p: 0.28, r: 2 / 3 },
      { p: 0.34, r: 2 / 3 },
      { p: 0.46, r: 2.00 },
      { p: 0.52, r: 2.00 },
      { p: 0.63, r: 4.00 },
      { p: 1.00, r: 4.00 }
    ];
    if (p <= stops[0].p) return stops[0].r;
    if (p >= stops[stops.length - 1].p) return stops[stops.length - 1].r;
    for (var i = 0; i < stops.length - 1; i++) {
      var a = stops[i];
      var b = stops[i + 1];
      if (p >= a.p && p <= b.p) {
        var u = b.p > a.p ? easeInOutCubic((p - a.p) / (b.p - a.p)) : 1;
        return Math.exp(lerp(Math.log(a.r), Math.log(b.r), u));
      }
    }
    return 4.0;
  }

  root.SCENE_STUDIO['w-qlike-cliff'] = function (el) {
    if (!el || typeof root.createStudioStage !== 'function') return null;

    // Left Main Plot: x in [68, 486], y in [58, 356]
    var pL = 68;
    var pR = 486;
    var pT = 58;
    var pB = 356;
    var pw = pR - pL;
    var ph = pB - pT;

    var rMin = 0.35;
    var rMax = 5.10;
    var lnMin = Math.log(rMin);
    var lnMax = Math.log(rMax);
    var fMax = 2.00;

    function mapX(r) {
      var u = (Math.log(clamp(r, rMin, rMax)) - lnMin) / (lnMax - lnMin);
      return pL + u * pw;
    }

    function mapY(f) {
      return pB - (clamp(f, 0, fMax) / fMax) * ph;
    }

    // Right Empirical Zone: x in [524, 748]
    var barBaseY = 222;
    var barTopY = 104;
    var barHMax = barBaseY - barTopY;
    var barQMax = 0.76;
    var benchCX = 584;
    var loraCX = 686;
    var barW = 44;

    function mapBarY(q) {
      return barBaseY - (clamp(q, 0, barQMax) / barQMax) * barHMax;
    }

    var dmL = 532;
    var dmR = 738;
    var dmY = 320;
    function mapDmX(z) {
      return dmL + ((clamp(z, -3.0, 0.5) - (-3.0)) / 3.5) * (dmR - dmL);
    }

    return root.createStudioStage(el, {
      height: WORLD_H,
      duration: DURATION,
      subtitles: SUBTITLES,
      draw: function (ctx, w, h, t, p, st) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, w, h);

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

        // Ambient radial depth
        var bgGrad = ctx.createRadialGradient(340, 220, 30, 340, 220, 480);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.22)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Subtle vertical divider between Left Curve & Right Empirical Panel
        var rightReveal = easeOutCubic(seg(p, 0.68, 0.76));
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,' + lerp(0.10, 0.22, rightReveal).toFixed(3) + ')';
        ctx.lineWidth = 1.0;
        setDashSafe(ctx, [4, 5]);
        ctx.beginPath();
        ctx.moveTo(506, 36);
        ctx.lineTo(506, 404);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        // =====================================================================
        // LAYER 1: Left Axes, Gridlines & Curve Fill/Stroke (ALWAYS drawn before pills!)
        // =====================================================================
        var yTicks = [0.0, 0.5, 1.0, 1.5, 2.0];
        for (var yi = 0; yi < yTicks.length; yi++) {
          var yv = yTicks[yi];
          var gy = mapY(yv);
          ctx.strokeStyle = yv === 0 ? C.axis : C.grid;
          ctx.lineWidth = yv === 0 ? 1.3 : 1.0;
          ctx.beginPath();
          ctx.moveTo(pL, gy);
          ctx.lineTo(pR, gy);
          ctx.stroke();

          drawMathSafe(ctx, '$' + yv.toFixed(1) + '$', pL - 9, gy, {
            size: 10.5, color: yv === 0 ? C.text : C.muted, align: 'right', baseline: 'middle'
          });
        }

        // Left vertical axis spine
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(pL, pT);
        ctx.lineTo(pL, pB);
        ctx.stroke();

        // X ticks (log-spaced)
        var xTicks = [
          { r: 0.5, lbl: '0.5', col: C.over },
          { r: 2 / 3, lbl: '0.67', col: C.overBright },
          { r: 1.0, lbl: '1', col: C.exact },
          { r: 2.0, lbl: '2', col: C.warn },
          { r: 4.0, lbl: '4', col: C.cliff }
        ];
        for (var xi = 0; xi < xTicks.length; xi++) {
          var tk = xTicks[xi];
          var tx = mapX(tk.r);
          ctx.save();
          if (tk.r === 1.0) {
            setDashSafe(ctx, [4, 4]);
            ctx.strokeStyle = 'rgba(247,183,49,0.42)';
            ctx.lineWidth = 1.2;
          } else {
            ctx.strokeStyle = C.grid;
            ctx.lineWidth = 1.0;
          }
          ctx.beginPath();
          ctx.moveTo(tx, pT);
          ctx.lineTo(tx, pB);
          ctx.stroke();
          setDashSafe(ctx, []);

          ctx.strokeStyle = tk.r === 1.0 ? C.exact : C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(tx, pB);
          ctx.lineTo(tx, pB + 5);
          ctx.stroke();
          ctx.restore();

          drawMathSafe(ctx, '$' + tk.lbl + '$', tx, pB + 17, {
            size: 10.5,
            color: tk.col,
            weight: (tk.r === 1.0 || tk.r === 4.0) ? 'bold' : 'normal',
            align: 'center',
            baseline: 'middle'
          });
        }

        // Region headers above plot
        var x1 = mapX(1.0);
        drawTag(ctx, '高估缓坡 (r < 1)', (pL + x1) * 0.5, 36, {
          size: 11.2, weight: '700', color: C.overBright, align: 'center'
        });
        drawTag(ctx, '低估悬崖 (r > 1)', (x1 + pR) * 0.5, 36, {
          size: 11.2, weight: '700', color: C.cliffBright, align: 'center'
        });

        // Formula block top-left inside plot clear zone
        drawMathSafe(ctx, '$f(r) = r - \\ln r - 1$', pL + 14, pT + 18, {
          size: 13.5, color: C.ivory, weight: 'bold', align: 'left', baseline: 'middle'
        });
        drawMathSafe(ctx, '$f\'(1) = 0,\\; f\'\'(r) = 1/r^{2} > 0$', pL + 14, pT + 40, {
          size: 10.5, color: C.slate, align: 'left', baseline: 'middle'
        });

        // X-axis label
        drawMathSafe(ctx, '方差比 $r = \\text{RV}^{2} / \\hat{\\sigma}^{2}$', pL + pw * 0.5, 396, {
          size: 11.5, color: C.text, align: 'center', baseline: 'middle'
        });
        drawMathSafe(ctx, '$\\text{QLIKE}$', pL - 8, pT - 18, {
          size: 10.8, color: C.slate, align: 'right', baseline: 'middle', weight: 'bold'
        });

        // QLIKE Curve & asymmetric fills
        var N = 160;
        var curveProg = 0.25 + 0.75 * easeOutCubic(seg(p, 0.00, 0.14));
        var lim = Math.max(6, Math.floor(N * curveProg));

        // Faint full reference ghost
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.18)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (var g = 0; g <= N; g++) {
          var rg = Math.exp(lerp(lnMin, Math.log(4.55), g / N));
          var gx = mapX(rg);
          var gy2 = mapY(qlike(rg));
          if (g === 0) ctx.moveTo(gx, gy2); else ctx.lineTo(gx, gy2);
        }
        ctx.stroke();
        ctx.restore();

        // Left mild over-forecast fill (r <= 1)
        ctx.save();
        ctx.beginPath();
        var startedL = false;
        var lastLX = pL;
        for (var iL = 0; iL <= lim; iL++) {
          var rL = Math.exp(lerp(lnMin, Math.log(4.55), iL / N));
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
          ctx.fillStyle = 'rgba(56,189,248,0.13)';
          ctx.fill();
        }
        ctx.restore();

        // Right cliff fill (r >= 1)
        var cliffBoost = 0.14 + 0.18 * easeOutCubic(seg(p, 0.36, 0.64));
        ctx.save();
        ctx.beginPath();
        var startedR = false;
        var lastRX = x1;
        for (var iR = 0; iR <= lim; iR++) {
          var rR = Math.exp(lerp(lnMin, Math.log(4.55), iR / N));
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
          rGrad.addColorStop(0.48, 'rgba(251,146,60,' + (cliffBoost * 0.72).toFixed(3) + ')');
          rGrad.addColorStop(1, 'rgba(239,83,80,' + cliffBoost.toFixed(3) + ')');
          ctx.fillStyle = rGrad;
          ctx.fill();
        }
        ctx.restore();

        // Main luminous QLIKE curve stroke
        ctx.save();
        var strokeGrad = ctx.createLinearGradient(pL, pB, pR, pT);
        strokeGrad.addColorStop(0.00, C.over);
        strokeGrad.addColorStop(0.38, C.exact);
        strokeGrad.addColorStop(0.68, C.warn);
        strokeGrad.addColorStop(1.00, C.cliff);

        ctx.strokeStyle = strokeGrad;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 6.0;
        ctx.globalAlpha = 0.18;
        ctx.beginPath();
        for (var k = 0; k <= lim; k++) {
          var rk = Math.exp(lerp(lnMin, Math.log(4.55), k / N));
          var kx = mapX(rk);
          var ky = mapY(qlike(rk));
          if (k === 0) ctx.moveTo(kx, ky); else ctx.lineTo(kx, ky);
        }
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.lineWidth = 2.7;
        ctx.stroke();
        ctx.restore();

        // Animated probe on curve
        var rNow = evalProbeR(p);
        var fNow = qlike(rNow);
        var px = mapX(rNow);
        var py = mapY(fNow);
        var pCol = curveColorForR(rNow);

        // Subtle crosshair drop lines
        ctx.save();
        ctx.strokeStyle = pCol;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1.0;
        setDashSafe(ctx, [3, 3]);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, pB);
        ctx.moveTo(pL, py);
        ctx.lineTo(px, py);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        drawGlowNode(ctx, px, py, 5.8, pCol);

        // =====================================================================
        // LAYER 2: Right Empirical Zone (Bars + DM HAC Gauge — drawn before pills!)
        // =====================================================================
        var rightAlpha = lerp(0.16, 1.0, rightReveal);
        var barProg = easeOutCubic(seg(p, 0.70, 0.84));
        var dmProg = easeInOutCubic(seg(p, 0.78, 0.92));

        ctx.save();
        ctx.globalAlpha = rightAlpha;

        // Top-right section micro-header
        drawTag(ctx, '实证 QLIKE 均值对比', 635, 36, {
          size: 11.2, weight: '700', color: C.loraBright, align: 'center'
        });

        // Subtle horizontal gridlines for bar chart
        [0.0, 0.25, 0.50, 0.75].forEach(function (qv) {
          var by = mapBarY(qv);
          ctx.strokeStyle = qv === 0 ? C.axis : C.grid;
          ctx.lineWidth = qv === 0 ? 1.2 : 1.0;
          ctx.beginPath();
          ctx.moveTo(542, by);
          ctx.lineTo(734, by);
          ctx.stroke();
          drawMathSafe(ctx, '$' + qv.toFixed(2) + '$', 536, by, {
            size: 9.5, color: C.muted, align: 'right', baseline: 'middle'
          });
        });

        // Benchmark bar (0.648) & Chronos-2 LoRA bar (0.591)
        var benchVal = 0.648 * barProg;
        var loraVal = 0.591 * barProg;
        var benchTop = mapBarY(benchVal);
        var loraTop = mapBarY(loraVal);

        if (benchVal > 0.01) {
          var bGrad = ctx.createLinearGradient(0, benchTop, 0, barBaseY);
          bGrad.addColorStop(0, C.cliff);
          bGrad.addColorStop(1, 'rgba(239,83,80,0.30)');
          ctx.fillStyle = bGrad;
          ctx.fillRect(benchCX - barW * 0.5, benchTop, barW, barBaseY - benchTop);
          ctx.strokeStyle = C.cliffBright;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(benchCX - barW * 0.5, benchTop, barW, barBaseY - benchTop);
        }

        if (loraVal > 0.01) {
          var lGrad = ctx.createLinearGradient(0, loraTop, 0, barBaseY);
          lGrad.addColorStop(0, C.lora);
          lGrad.addColorStop(1, 'rgba(52,211,153,0.28)');
          ctx.fillStyle = lGrad;
          ctx.fillRect(loraCX - barW * 0.5, loraTop, barW, barBaseY - loraTop);
          ctx.strokeStyle = C.loraBright;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(loraCX - barW * 0.5, loraTop, barW, barBaseY - loraTop);
        }

        drawTag(ctx, '传统基准', benchCX, barBaseY + 16, { size: 10.5, color: C.cliffBright, weight: '600' });
        drawTag(ctx, 'Chronos-2 LoRA', loraCX, barBaseY + 16, { size: 10.5, color: C.loraBright, weight: '700' });

        // Bezier penalty conduit pulses flowing from r=4 cliff -> Benchmark bar in Act 3
        if (p >= 0.69) {
          var cAlpha = easeOutCubic(seg(p, 0.69, 0.77));
          var cp0 = { x: mapX(4.0), y: mapY(qlike(4.0)) };
          var cp1 = { x: 486, y: 78 };
          var cp2 = { x: 544, y: 74 };
          var cp3 = { x: benchCX, y: mapBarY(0.648) - 22 };
          ctx.save();
          ctx.globalAlpha = cAlpha * 0.34;
          ctx.strokeStyle = C.cliff;
          ctx.lineWidth = 1.3;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          ctx.moveTo(cp0.x, cp0.y);
          ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, cp3.x, cp3.y);
          ctx.stroke();
          setDashSafe(ctx, []);

          for (var pi = 0; pi < 3; pi++) {
            var uPulse = ((t * 0.55 + pi / 3) % 1);
            var pt = cubicBezierPt(cp0, cp1, cp2, cp3, uPulse);
            ctx.globalAlpha = cAlpha * Math.sin(uPulse * Math.PI) * 0.9;
            ctx.fillStyle = C.cliffBright;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Bottom-right Diebold-Mariano HAC Test Gauge (y = 266..404)
        drawTag(ctx, '5 日重叠 HAC · DM 显著性检验', 635, 276, {
          size: 10.8, weight: '700', color: C.text, align: 'center'
        });

        var xCrit = mapDmX(-1.96);
        var xZero = mapDmX(0.0);
        var dmValNow = lerp(0.0, -2.06, dmProg);
        var xDmNow = mapDmX(dmValNow);

        // 5% rejection zone shading (z < -1.96)
        ctx.fillStyle = 'rgba(52,211,153,0.16)';
        ctx.fillRect(dmL, dmY - 12, xCrit - dmL, 24);
        drawTag(ctx, '5% 显著区', (dmL + xCrit) * 0.5, dmY - 22, {
          size: 9.5, weight: '700', color: C.loraBright, align: 'center'
        });

        // Main DM axis bar
        ctx.strokeStyle = C.axis;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(dmL, dmY);
        ctx.lineTo(dmR, dmY);
        ctx.stroke();

        // Critical threshold line z = -1.96
        ctx.save();
        setDashSafe(ctx, [3, 3]);
        ctx.strokeStyle = C.ivory;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xCrit, dmY - 16);
        ctx.lineTo(xCrit, dmY + 16);
        ctx.stroke();
        setDashSafe(ctx, []);
        ctx.restore();

        // Zero tick
        ctx.strokeStyle = C.muted;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(xZero, dmY - 7);
        ctx.lineTo(xZero, dmY + 7);
        ctx.stroke();

        drawMathSafe(ctx, '$-1.96$', xCrit, dmY + 26, { size: 10, color: C.ivory, align: 'center', baseline: 'middle' });
        drawMathSafe(ctx, '$0$', xZero, dmY + 26, { size: 10, color: C.muted, align: 'center', baseline: 'middle' });

        // Active trace from 0 to current DM needle
        ctx.strokeStyle = dmValNow <= -1.96 ? C.lora : C.exact;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(xZero, dmY);
        ctx.lineTo(xDmNow, dmY);
        ctx.stroke();

        drawGlowNode(ctx, xDmNow, dmY, 5.2, dmValNow <= -1.96 ? C.loraBright : C.exact);

        // Impact flash when DM locks past -1.96 at -2.06
        var flashU = seg(p, 0.90, 0.96);
        if (flashU > 0.01 && flashU < 0.99 && typeof root.drawImpactFlash === 'function') {
          root.drawImpactFlash(ctx, xDmNow, dmY, 24, flashU, { color: C.loraBright, sparks: 7 });
        }

        ctx.restore();

        // =====================================================================
        // LAYER 3: ALL Opaque Status Pills & Leader Callouts (DRAWN LAST!)
        //          Fill = 'rgba(8,13,24,0.96)', ZERO crossings with curves/bars!
        // =====================================================================
        function drawAnchorDot(ax, ay, col, alpha) {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(ax, ay, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = C.ivory;
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.restore();
        }

        function drawLeader(x0, y0, x1p, y1p, col, alpha) {
          ctx.save();
          ctx.globalAlpha = alpha * 0.85;
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.25;
          setDashSafe(ctx, [3, 2.5]);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1p, y1p);
          ctx.stroke();
          setDashSafe(ctx, []);
          ctx.restore();
        }

        // 1) r = 1.0000 -> 0.0000 (Act 1)
        var a10 = easeOutCubic(seg(p, 0.10, 0.17));
        if (a10 > 0.01) {
          var x10 = mapX(1.0);
          var y10 = mapY(0.0);
          drawLeader(x10, y10, x10, 314, C.exact, a10);
          drawAnchorDot(x10, y10, C.exact, a10);
          ctx.save();
          ctx.globalAlpha = a10;
          drawOpaquePill(ctx, '$f(1) = 0.0000$', x10, 294, {
            size: 10.8, color: C.exactBright, tag: '完美命中', tagColor: C.exact,
            stroke: 'rgba(247,183,49,0.68)', padX: 8, padY: 3.5
          });
          ctx.restore();
        }

        // 2) r = 0.6667 -> 0.0721 (Act 1)
        var a067 = easeOutCubic(seg(p, 0.24, 0.31));
        if (a067 > 0.01) {
          var x67 = mapX(2 / 3);
          var y67 = mapY(qlike(2 / 3));
          drawLeader(x67, y67, 140, 248, C.over, a067);
          drawAnchorDot(x67, y67, C.over, a067);
          ctx.save();
          ctx.globalAlpha = a067;
          drawOpaquePill(ctx, '$0.0721$', 140, 226, {
            size: 11.2, color: C.overBright, tag: '高估 50%', tagColor: C.over,
            stroke: 'rgba(56,189,248,0.68)', padX: 9, padY: 4
          });
          ctx.restore();
        }

        // 3) r = 2.0000 -> 0.3069 (4.3x) (Act 2)
        var a20 = easeOutCubic(seg(p, 0.42, 0.50));
        if (a20 > 0.01) {
          var x20 = mapX(2.0);
          var y20 = mapY(qlike(2.0));
          drawLeader(x20, y20, 304, 234, C.warn, a20);
          drawAnchorDot(x20, y20, C.warn, a20);
          ctx.save();
          ctx.globalAlpha = a20;
          drawOpaquePill(ctx, '$0.3069\\;(4.3\\times)$', 304, 212, {
            size: 10.8, color: C.warnBright, tag: '低估 50%', tagColor: C.warn,
            stroke: 'rgba(251,146,60,0.70)', padX: 8, padY: 4
          });
          ctx.restore();
        }

        // 4) r = 4.0000 -> 1.6137 (22.4x) (Act 2)
        var a40 = easeOutCubic(seg(p, 0.58, 0.66));
        if (a40 > 0.01) {
          var x40 = mapX(4.0);
          var y40 = mapY(qlike(4.0));
          drawLeader(x40, y40, 368, 128, C.cliff, a40);
          drawAnchorDot(x40, y40, C.cliff, a40);
          ctx.save();
          ctx.globalAlpha = a40;
          drawOpaquePill(ctx, '$1.6137\\;(22.4\\times)$', 300, 128, {
            size: 11.4, color: C.cliffBright, tag: '危机漏报低估 75%', tagColor: C.cliff,
            stroke: 'rgba(239,83,80,0.78)', padX: 9, padY: 4.5
          });
          ctx.restore();
        }

        // 5) Right Empirical Pills (Act 3, strictly clear above bars & below DM axis)
        if (barProg > 0.72) {
          var pBarLbl = easeOutCubic(seg(barProg, 0.72, 1.0)) * rightAlpha;
          ctx.save();
          ctx.globalAlpha = pBarLbl;
          drawOpaquePill(ctx, '$0.648$', benchCX, mapBarY(0.648) - 20, {
            size: 11.0, color: C.cliffBright, stroke: 'rgba(239,83,80,0.68)', padX: 7, padY: 3
          });
          drawOpaquePill(ctx, '$0.591$', loraCX, mapBarY(0.591) - 20, {
            size: 11.0, color: C.loraBright, stroke: 'rgba(52,211,153,0.72)', padX: 7, padY: 3
          });
          drawOpaquePill(ctx, '$\\Delta = -0.057$', 635, 68, {
            size: 10.6, color: C.loraBright, stroke: 'rgba(52,211,153,0.55)', padX: 8, padY: 3
          });
          ctx.restore();
        }

        if (dmProg > 0.72) {
          var pDmLbl = easeOutCubic(seg(dmProg, 0.72, 1.0)) * rightAlpha;
          ctx.save();
          ctx.globalAlpha = pDmLbl;
          drawOpaquePill(ctx, '$\\text{DM} = -2.06\\;(p = 0.039)$', 635, 384, {
            size: 11.0, color: C.loraBright, stroke: 'rgba(52,211,153,0.78)', padX: 9, padY: 4.5
          });
          ctx.restore();
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
