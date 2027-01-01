/**
 * Scene 59 (#w-pbo-dsr-concepts): 防过拟合统计量定义：多重检验偏差、CSCV-Logit 与折减夏普 (DSR)
 * Section 5.2.3–5.2.4 — 3-Act, 24.0s 3Blue1Brown Quantitative-Statistics Cinema
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.000..0.340): Multiple-Testing Selection Bias
 *   - N = 28 zero-alpha paths fan across IS and OOS; winner n* surges IS (+2.14) then collapses OOS (-0.48)
 *   - Right chart plots E[max_n SR_n] ~ sqrt(2 ln N) climbing with trials N
 * Act 2 (p = 0.340..0.680): CSCV Symmetric Partitioning + Logit omega_c & PBO
 *   - Top row: Return matrix sliced into S = 4 blocks cycling C(4,2) = 6 splits, scaling to S = 16 -> C(16,8) = 12,870
 *   - Bottom half: OOS relative rank r_c -> omega_c = ln(r_c / (1 - r_c)) density (red overfit vs emerald robust), PBO = 0.3571 < 0.50
 * Act 3 (p = 0.680..1.010): Deflated Sharpe Ratio (DSR) — Dual Haircuts & Normal CDF
 *   - Bailey & Lopez de Prado formula: haircut 1 (-SR_0(N)) + haircut 2 (skewness gamma_3, kurtosis gamma_4)
 *   - Mapped through Phi(z_DSR) to verified DSR = 0.6959 > 0.50 + closing bridge pill
 *
 * Registers: window.SCENE_STUDIO['w-pbo-dsr-concepts']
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
    axis: 'rgba(148,163,184,0.48)',
    cyan: '#22d3ee',
    cyanBright: '#67e8f9',
    blue: '#38bdf8',
    amber: '#f59e0b',
    amberBright: '#fcd34d',
    gold: '#f7b731',
    goldBright: '#fde68a',
    goldPure: '#fef08a',
    crimson: '#ef5350',
    crimsonBright: '#fca5a5',
    emerald: '#34d399',
    emeraldBright: '#6ee7b7',
    ivory: '#f8fafc',
    text: '#e2e8f0',
    slate: '#94a3b8',
    muted: '#64748b'
  };

  var SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';

  var SUBTITLES = [
    {
      p0: 0.000, p1: 0.340,
      text: '多重检验选择偏差：即使 $N$ 组候选策略真实超额收益均为零，样本内极值夏普仍会随试错次数按 $\\sqrt{2\\ln N}$ 虚高攀升，样本内冠军 $n^{*}$ 转入样本外后迅速均值回归。'
    },
    {
      p0: 0.340, p1: 0.680,
      text: '策略端防线一（CSCV-PBO）：将时序等分为 $S$ 块并遍历 $C(S, S/2)$ 种对称划分（实证 $S=16$、$C(16,8)=12{,}870$ 次切分），把样本外相对排名 $r_{c}$ 经 $\\omega_{c}=\\ln\\frac{r_{c}}{1-r_{c}}$ 映射至实轴，测得 $\\mathrm{PBO}=0.3571<0.50$。'
    },
    {
      p0: 0.680, p1: 1.010,
      text: '策略端防线二（DSR）：Bailey–López de Prado 校准夏普对原始估计施加双重折减——先扣除多次试错门槛 $\\mathrm{SR}_{0}(N)$，再按负偏度 $\\gamma_{3}$ 与厚尾峰度 $\\gamma_{4}$ 校正方差，经标准正态分布得 $\\mathrm{DSR}=0.6959>0.50$。'
    }
  ];

  // ---------------------------------------------------------------------------
  // Pure Math & Easing Helpers
  // ---------------------------------------------------------------------------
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

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 5, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawPill(ctx, x, y, w, h, stroke, r, alpha) {
    ctx.save();
    if (typeof alpha === 'number') ctx.globalAlpha *= clamp01(alpha);
    roundRectPath(ctx, x, y, w, h, r || 6);
    ctx.fillStyle = C.pillBg;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMathBare(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 12.0;
    var align = o.align || 'center';
    var baseline = o.baseline || 'middle';
    var color = o.color || C.text;

    ctx.save();
    if (typeof o.alpha === 'number') ctx.globalAlpha *= clamp01(o.alpha);

    if (o.softBackdrop) {
      var wEst = sz * 2.8;
      var hEst = sz * 1.32;
      if (typeof root.measureMath === 'function') {
        var m = root.measureMath(ctx, expr, { size: sz, weight: o.weight || 'normal' });
        if (m && typeof m.width === 'number' && isFinite(m.width)) {
          wEst = m.width;
          if (typeof m.height === 'number' && isFinite(m.height) && m.height > 0) {
            hEst = Math.max(hEst, m.height);
          }
        }
      }
      var padX = o.padX !== undefined ? o.padX : 6;
      var padY = o.padY !== undefined ? o.padY : 4;
      var bx = align === 'left'
        ? x - padX
        : (align === 'right' ? x - wEst - padX : x - wEst * 0.5 - padX);
      var by = baseline === 'top'
        ? y - padY
        : (baseline === 'bottom' ? y - hEst - padY : y - hEst * 0.5 - padY);
      ctx.fillStyle = o.backdropColor || C.pillBg;
      roundRectPath(ctx, bx, by, wEst + padX * 2, hEst + padY * 2, 5);
      ctx.fill();
      if (o.borderColor) {
        ctx.strokeStyle = o.borderColor;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }

    if (typeof root.drawMath === 'function') {
      root.drawMath(ctx, expr, x, y, {
        size: sz,
        color: color,
        align: align,
        baseline: baseline,
        weight: o.weight || 'normal'
      });
    } else {
      ctx.font = (o.weight === 'bold' ? '700 ' : '600 ') + sz + 'px ' + SANS;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = baseline;
      ctx.fillText(String(expr).replace(/[$\\{}]/g, ''), x, y);
    }
    ctx.restore();
  }

  function drawHairline(ctx, x1, x2, y, colorRgba) {
    ctx.save();
    var grad = ctx.createLinearGradient(x1, y, x2, y);
    grad.addColorStop(0, 'rgba(148,163,184,0)');
    grad.addColorStop(0.16, colorRgba || 'rgba(148,163,184,0.38)');
    grad.addColorStop(0.84, colorRgba || 'rgba(148,163,184,0.38)');
    grad.addColorStop(1, 'rgba(148,163,184,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth, headLen, glowColor) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1.5) return;
    var ux = dx / len;
    var uy = dy / len;
    var hl = Math.min(headLen || 8, len * 0.42);
    var hw = hl * 0.44;
    var sx = x2 - ux * hl * 0.72;
    var sy = y2 - uy * hl * 0.72;

    ctx.save();
    if (glowColor) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 9;
    }
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth || 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * hl - uy * hw, y2 - uy * hl + ux * hw);
    ctx.lineTo(x2 - ux * hl + uy * hw, y2 - uy * hl - ux * hw);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGlowDot(ctx, x, y, r, color, haloAlpha) {
    ctx.save();
    var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.0);
    g.addColorStop(0, color);
    g.addColorStop(0.42, color);
    g.addColorStop(1, 'rgba(6,9,16,0)');
    ctx.globalAlpha *= (haloAlpha !== undefined ? haloAlpha : 0.42);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function normPdf(z) {
    return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
  }

  function normInv(p) {
    var pp = Math.max(1e-6, Math.min(1 - 1e-6, p));
    var a1 = -39.69683028665376, a2 = 220.9460984245205, a3 = -275.9285104469687;
    var a4 = 138.3577518672690, a5 = -30.66479806614716, a6 = 2.506628277459239;
    var b1 = -54.47609879822406, b2 = 161.5858368580409, b3 = -155.6989798598866;
    var b4 = 66.80131188771972, b5 = -13.28068155288572;
    var c1 = -0.007784894002430293, c2 = -0.3223964580411365, c3 = -2.400758277161838;
    var c4 = -2.549732539343734, c5 = 4.374664141464968, c6 = 2.938163982698783;
    var d1 = 0.007784695709041462, d2 = 0.3224671290700398, d3 = 2.445134137142996;
    var d4 = 3.754408661907416;
    var pLow = 0.02425;
    var pHigh = 1 - pLow;
    var q, r;
    if (pp < pLow) {
      q = Math.sqrt(-2 * Math.log(pp));
      return (((((c1 * q + c2) * q + c3) * q + c4) * q + c5) * q + c6) /
        ((((d1 * q + d2) * q + d3) * q + d4) * q + 1);
    }
    if (pp <= pHigh) {
      q = pp - 0.5;
      r = q * q;
      return (((((a1 * r + a2) * r + a3) * r + a4) * r + a5) * r + a6) * q /
        (((((b1 * r + b2) * r + b3) * r + b4) * r + b5) * r + 1);
    }
    q = Math.sqrt(-2 * Math.log(1 - pp));
    return -(((((c1 * q + c2) * q + c3) * q + c4) * q + c5) * q + c6) /
      ((((d1 * q + d2) * q + d3) * q + d4) * q + 1);
  }

  var EULER_GAMMA = 0.5772156649;
  function expectedMaxSR(nTrials) {
    if (nTrials <= 1.05) return 0;
    var z1 = normInv(1 - 1 / nTrials);
    var z2 = normInv(1 - 1 / (nTrials * Math.E));
    return (1 - EULER_GAMMA) * z1 + EULER_GAMMA * z2;
  }

  // ---------------------------------------------------------------------------
  // Act 1 Deterministic Zero-Alpha Random Walks (28 candidate trials)
  // ---------------------------------------------------------------------------
  var N_TRIALS = 28;
  var IS_STEPS = 44;
  var OOS_STEPS = 30;
  var TOTAL_STEPS = IS_STEPS + OOS_STEPS;

  function buildCandidatePaths() {
    var seed = 59202611;
    function rand() {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function randn() {
      var u1 = Math.max(1e-7, rand());
      var u2 = rand();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }

    var paths = [];
    for (var k = 0; k < N_TRIALS; k++) {
      var pts = [0];
      var cur = 0;
      for (var s = 1; s <= TOTAL_STEPS; s++) {
        var step = randn() * 0.145 - cur * 0.015;
        cur += step;
        cur = Math.max(-1.65, Math.min(1.62, cur));
        pts.push(cur);
      }
      paths.push(pts);
    }

    var winPts = [0];
    var v = 0;
    for (var j = 1; j <= IS_STEPS; j++) {
      var frac = j / IS_STEPS;
      var wave = Math.sin(j * 0.52) * 0.085 + Math.cos(j * 0.91) * 0.055;
      v = 1.98 * Math.pow(frac, 0.88) + wave * (1 - 0.35 * frac);
      winPts.push(v);
    }
    var peakVal = winPts[IS_STEPS];
    for (var m = 1; m <= OOS_STEPS; m++) {
      var oFrac = m / OOS_STEPS;
      var oWave = Math.sin(m * 0.68 + 0.5) * 0.105 + Math.cos(m * 1.15) * 0.06;
      v = peakVal - 2.96 * Math.pow(oFrac, 0.92) + oWave * Math.sin(oFrac * Math.PI);
      winPts.push(v);
    }
    paths[7] = winPts;
    return { paths: paths, winIdx: 7 };
  }

  // Act 2 CSCV C(4,2) = 6 Partitions + 16-block production split
  var CSCV_4_PARTITIONS = [
    { c: 1, is: [0, 1], oos: [2, 3], overfit: false, rc: 0.75, om: '+1.10' },
    { c: 2, is: [0, 2], oos: [1, 3], overfit: true,  rc: 0.25, om: '-1.10' },
    { c: 3, is: [0, 3], oos: [1, 2], overfit: false, rc: 0.75, om: '+1.10' },
    { c: 4, is: [1, 2], oos: [0, 3], overfit: false, rc: 0.75, om: '+1.10' },
    { c: 5, is: [1, 3], oos: [0, 2], overfit: false, rc: 0.50, om: '0.00'  },
    { c: 6, is: [2, 3], oos: [0, 1], overfit: false, rc: 0.75, om: '+1.10' }
  ];

  var PROD_16_SPLIT = [1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 0];

  // ---------------------------------------------------------------------------
  // Main Scene Registration
  // ---------------------------------------------------------------------------
  root.SCENE_STUDIO['w-pbo-dsr-concepts'] = function (el) {
    var factory = typeof root.createStudioStage === 'function'
      ? root.createStudioStage
      : (typeof root.createStudioCanvas === 'function' ? root.createStudioCanvas : null);
    if (!el || !factory) return null;

    var simData = buildCandidatePaths();

    return factory(el, {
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

        var bgGrad = ctx.createRadialGradient(390, 210, 45, 390, 210, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Impact flash timing for Act 3 DSR = 0.6959 lock (p = 0.885..0.935)
        var pDsrFlash = seg(p, 0.885, 0.935);
        var shake = null;
        if (pDsrFlash > 0.001 && pDsrFlash < 0.68 && typeof root.applyImpactShake === 'function') {
          var imp = Math.sin(clamp01(pDsrFlash / 0.68) * Math.PI) * 0.48;
          shake = root.applyImpactShake(ctx, imp, t, { maxAmp: 2.4, freq: 42 });
        }

        // =====================================================================
        // ACT 1 (p = 0.000..0.340): Multiple-Testing Selection Bias
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.000, 0.030));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.318, 0.340));
        var act1A = act1In * act1Out;

        if (act1A > 0.01 && p < 0.342) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var cX0 = 56;
          var cSplitX = 294;
          var cX1 = 476;
          var cY0 = 56;
          var cY1 = 360;
          var cZeroY = 224;

          ctx.fillStyle = 'rgba(34,211,238,0.035)';
          ctx.fillRect(cX0, cY0, cSplitX - cX0, cY1 - cY0);
          ctx.fillStyle = 'rgba(245,158,11,0.035)';
          ctx.fillRect(cSplitX, cY0, cX1 - cSplitX, cY1 - cY0);

          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var gy = 92; gy <= 356; gy += 44) {
            ctx.beginPath();
            ctx.moveTo(cX0, gy);
            ctx.lineTo(cX1, gy);
            ctx.stroke();
          }

          ctx.strokeStyle = 'rgba(148,163,184,0.34)';
          ctx.lineWidth = 1.1;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          ctx.moveTo(cX0, cZeroY);
          ctx.lineTo(cX1, cZeroY);
          ctx.stroke();
          setDashSafe(ctx, []);

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cX0, cY0);
          ctx.lineTo(cX0, cY1);
          ctx.lineTo(cX1, cY1);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(245,158,11,0.58)';
          ctx.lineWidth = 1.3;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          ctx.moveTo(cSplitX, cY0);
          ctx.lineTo(cSplitX, cY1);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawMathBare(ctx, '样本内 (IS)', (cX0 + cSplitX) * 0.5, 36, {
            size: 11.8, color: C.cyanBright, align: 'center', weight: 'bold'
          });
          drawMathBare(ctx, '样本外 (OOS)', (cSplitX + cX1) * 0.5, 36, {
            size: 11.8, color: C.amberBright, align: 'center', weight: 'bold'
          });
          drawMathBare(ctx, '$R_{t}$', cX0 - 10, cY0 + 8, {
            size: 11.4, color: C.slate, align: 'right'
          });
          drawMathBare(ctx, '$0$', cX0 - 10, cZeroY, {
            size: 11.0, color: C.slate, align: 'right'
          });
          drawMathBare(ctx, '切分点', cSplitX, cY1 + 18, {
            size: 10.6, color: C.amberBright, align: 'center'
          });
          drawMathBare(ctx, '时间 $t$', cX1, cY1 + 18, {
            size: 10.8, color: C.slate, align: 'right'
          });

          var pIsDraw = easeOutCubic(seg(p, 0.015, 0.130));
          var pWinLock = easeOutCubic(seg(p, 0.120, 0.165));
          var pOosDraw = easeOutCubic(seg(p, 0.170, 0.275));

          var maxStepToDraw = Math.floor(pIsDraw * IS_STEPS + pOosDraw * OOS_STEPS);
          var yScale = 70;

          function stepToX(s) {
            if (s <= IS_STEPS) {
              return cX0 + (s / IS_STEPS) * (cSplitX - cX0);
            }
            return cSplitX + ((s - IS_STEPS) / OOS_STEPS) * (cX1 - cSplitX);
          }

          function valToY(v) {
            return cZeroY - v * yScale;
          }

          var paths = simData.paths;
          var winIdx = simData.winIdx;
          var bgAlpha = lerp(0.32, 0.15, pWinLock);
          ctx.lineWidth = 1.05;
          for (var k = 0; k < N_TRIALS; k++) {
            if (k === winIdx) continue;
            var pts = paths[k];
            ctx.strokeStyle = 'rgba(56,189,248,' + bgAlpha.toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(stepToX(0), valToY(pts[0]));
            for (var s = 1; s <= maxStepToDraw; s++) {
              ctx.lineTo(stepToX(s), valToY(pts[s]));
            }
            ctx.stroke();
          }

          var wPts = paths[winIdx];
          var isEnd = Math.min(maxStepToDraw, IS_STEPS);
          if (isEnd >= 1) {
            ctx.save();
            ctx.shadowColor = 'rgba(247,183,49,0.55)';
            ctx.shadowBlur = 9 * pWinLock;
            ctx.strokeStyle = pWinLock > 0.1 ? C.gold : C.cyan;
            ctx.lineWidth = lerp(1.5, 2.7, pWinLock);
            ctx.beginPath();
            ctx.moveTo(stepToX(0), valToY(wPts[0]));
            for (var si2 = 1; si2 <= isEnd; si2++) {
              ctx.lineTo(stepToX(si2), valToY(wPts[si2]));
            }
            ctx.stroke();
            ctx.restore();
          }

          if (maxStepToDraw > IS_STEPS) {
            ctx.save();
            ctx.shadowColor = 'rgba(239,83,80,0.58)';
            ctx.shadowBlur = 10;
            ctx.strokeStyle = C.crimson;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(stepToX(IS_STEPS), valToY(wPts[IS_STEPS]));
            for (var so = IS_STEPS + 1; so <= maxStepToDraw; so++) {
              ctx.lineTo(stepToX(so), valToY(wPts[so]));
            }
            ctx.stroke();
            ctx.restore();
          }

          // Opaque badges drawn AFTER curves
          if (pWinLock > 0.05) {
            var peakX = stepToX(IS_STEPS);
            var peakY = valToY(wPts[IS_STEPS]);
            drawGlowDot(ctx, peakX, peakY, 4.2, C.goldPure, 0.55 * pWinLock);
            drawPill(ctx, 62, 56, 170, 46, 'rgba(247,183,49,0.55)', 6, pWinLock);
            drawMathBare(ctx, '$n^{*} = \\arg\\max_{n} \\mathrm{SR}_{n}^{\\mathrm{IS}}$', 147, 70, {
              size: 11.2, color: C.goldPure, align: 'center', weight: 'bold', alpha: pWinLock
            });
            drawMathBare(ctx, '$\\mathrm{SR}_{n^{*}}^{\\mathrm{IS}} = +2.14$', 147, 90, {
              size: 10.6, color: C.goldBright, align: 'center', alpha: pWinLock
            });
          }

          if (pOosDraw > 0.55) {
            var oosFade = easeOutCubic(seg(pOosDraw, 0.55, 1.0));
            var endX = stepToX(maxStepToDraw);
            var endY = valToY(wPts[maxStepToDraw]);
            drawGlowDot(ctx, endX, endY, 4.4, C.crimson, 0.6 * oosFade);
            drawPill(ctx, 318, 322, 142, 26, 'rgba(239,83,80,0.65)', 6, oosFade);
            drawMathBare(ctx, '$\\mathrm{SR}_{n^{*}}^{\\mathrm{OOS}} = -0.48$', 389, 335, {
              size: 11.2, color: C.crimsonBright, align: 'center', weight: 'bold', alpha: oosFade
            });
          }

          // Right Analytical Column: Extreme-Value Bias E[max SR_n] vs N
          var rx1 = 508;
          drawMathBare(ctx, '多重检验选择偏差', rx1, 44, {
            size: 13.4, color: C.ivory, align: 'left', weight: 'bold'
          });
          drawMathBare(ctx, '零收益假设：$\\mu_{n} = 0\\;(n=1,\\ldots,N)$', rx1, 70, {
            size: 11.0, color: C.slate, align: 'left'
          });
          drawHairline(ctx, rx1, 750, 90, 'rgba(148,163,184,0.38)');

          var mX0 = 518;
          var mX1 = 744;
          var mY0 = 130;
          var mY1 = 248;

          drawMathBare(ctx, '$\\mathbb{E}[\\max_{n} \\mathrm{SR}_{n}]$', mX0, 112, {
            size: 11.4, color: C.goldBright, align: 'left'
          });

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(mX0, mY0);
          ctx.lineTo(mX0, mY1);
          ctx.lineTo(mX1, mY1);
          ctx.stroke();

          var pCurve = easeOutCubic(seg(p, 0.110, 0.280));
          var nCur = 1 + 99 * pCurve;
          var yMaxSR = 2.8;

          function nToX(nv) {
            return mX0 + ((nv - 1) / 99) * (mX1 - mX0);
          }
          function srToY(sv) {
            return mY1 - (sv / yMaxSR) * (mY1 - mY0);
          }

          if (pCurve > 0.02) {
            ctx.save();
            ctx.strokeStyle = C.amber;
            ctx.lineWidth = 2.3;
            ctx.shadowColor = 'rgba(245,158,11,0.45)';
            ctx.shadowBlur = 7;
            ctx.beginPath();
            var steps = 48;
            for (var ci = 0; ci <= steps; ci++) {
              var nv = 1 + (nCur - 1) * (ci / steps);
              var px = nToX(nv);
              var py = srToY(expectedMaxSR(nv));
              if (ci === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
            ctx.restore();

            var dotX = nToX(nCur);
            var dotY = srToY(expectedMaxSR(nCur));
            drawGlowDot(ctx, dotX, dotY, 4.0, C.goldPure, 0.55);

            var nInt = Math.round(nCur);
            var srVal = expectedMaxSR(nCur);
            drawPill(ctx, 566, 212, 134, 24, 'rgba(247,183,49,0.55)', 5);
            drawMathBare(ctx, '$N=' + nInt + '\\;\\to\\;+' + srVal.toFixed(2) + '$', 633, 224, {
              size: 10.8, color: C.goldPure, align: 'center', weight: 'bold'
            });
          }

          drawMathBare(ctx, '$N=1$', mX0 + 4, mY1 + 16, {
            size: 10.2, color: C.slate, align: 'left'
          });
          drawMathBare(ctx, '试验次数 $N=100$', mX1, mY1 + 16, {
            size: 10.2, color: C.slate, align: 'right'
          });

          drawHairline(ctx, rx1, 750, 282, 'rgba(247,183,49,0.40)');

          drawMathBare(ctx, '$\\mathbb{E}[\\max_{n} \\mathrm{SR}_{n}] \\approx \\sqrt{2\\ln N}$', rx1, 312, {
            size: 12.8, color: C.goldPure, align: 'left', weight: 'bold'
          });
          drawMathBare(ctx, '试验次数 $N$ 越多，样本内极值虚高越强', rx1, 344, {
            size: 11.0, color: C.text, align: 'left'
          });
          drawMathBare(ctx, '原始极值夏普存在显著向上选择偏差', rx1, 372, {
            size: 11.0, color: C.crimsonBright, align: 'left'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.340..0.680): CSCV Symmetric Partitioning + Logit & PBO
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.342, 0.372));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.658, 0.680));
        var act2A = act2In * act2Out;

        if (act2A > 0.01 && p >= 0.340 && p < 0.682) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var pCycle = seg(p, 0.365, 0.560);
          var activeIdx = Math.min(5, Math.floor(pCycle * 6));
          var activePart = CSCV_4_PARTITIONS[activeIdx];
          var pDistReveal = easeOutCubic(seg(p, 0.490, 0.610));
          var pPboLock = easeOutCubic(seg(p, 0.585, 0.640));

          // TOP-LEFT (x = 36..412, y = 28..188): S = 4 -> C(4,2) = 6 & S = 16 -> C(16,8) = 12,870
          drawMathBare(ctx, '① 组合对称交叉验证 $C(S, S/2)$', 36, 36, {
            size: 12.8, color: C.cyanBright, align: 'left', weight: 'bold'
          });

          var bx0 = 38;
          var bW = 76;
          var bGap = 10;
          var bY = 58;
          var bH = 32;
          for (var b = 0; b < 4; b++) {
            var xBlk = bx0 + b * (bW + bGap);
            var isIS = activePart.is.indexOf(b) !== -1;
            roundRectPath(ctx, xBlk, bY, bW, bH, 5);
            ctx.fillStyle = isIS ? 'rgba(34,211,238,0.22)' : 'rgba(245,158,11,0.22)';
            ctx.fill();
            ctx.strokeStyle = isIS ? C.cyan : C.amber;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            drawMathBare(ctx, '$B_{' + (b + 1) + '}$ · ' + (isIS ? 'IS' : 'OOS'), xBlk + bW * 0.5, bY + bH * 0.5, {
              size: 10.6, color: isIS ? C.cyanBright : C.amberBright, align: 'center', weight: 'bold'
            });
          }

          drawMathBare(
            ctx,
            '微型演示 $S=4$（第 $' + activePart.c + '/6$ 组）：$r_{c}=' + activePart.rc.toFixed(2) + '\\;\\to\\;\\omega_{c}=' + activePart.om + '$',
            38, 108,
            { size: 10.8, color: activePart.overfit ? C.crimsonBright : C.emeraldBright, align: 'left', weight: 'bold' }
          );

          // 16-block production micro-strip
          var stripX = 38;
          var stripY = 128;
          var stripW = 336;
          var cellW16 = stripW / 16;
          for (var k16 = 0; k16 < 16; k16++) {
            var sx16 = stripX + k16 * cellW16;
            var isIS16 = PROD_16_SPLIT[k16] === 1;
            roundRectPath(ctx, sx16 + 1, stripY, cellW16 - 2, 18, 2);
            ctx.fillStyle = isIS16 ? 'rgba(34,211,238,0.34)' : 'rgba(245,158,11,0.34)';
            ctx.fill();
            ctx.strokeStyle = isIS16 ? C.cyan : C.amber;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
          drawMathBare(ctx, '实证框架：$S=16 \\Rightarrow C(16,8) = 12{,}870$ 种对称切分', 38, 164, {
            size: 11.2, color: C.goldBright, align: 'left', weight: 'bold'
          });

          // TOP-RIGHT (x = 428..748, y = 28..184): Exact Logit Mapping Definition
          drawMathBare(ctx, '② 样本外相对秩 $r_{c}$ 与 Logit 映射', 432, 36, {
            size: 12.6, color: C.goldPure, align: 'left', weight: 'bold'
          });
          drawPill(ctx, 432, 56, 316, 114, 'rgba(148,163,184,0.28)', 7);
          drawMathBare(ctx, '$r_{c} = \\frac{\\mathrm{rank}_{c}}{N + 1} \\in (0, 1)$', 450, 82, {
            size: 12.6, color: C.cyanBright, align: 'left', weight: 'bold'
          });
          drawMathBare(ctx, '$\\omega_{c} = \\ln\\frac{r_{c}}{1 - r_{c}}$', 610, 82, {
            size: 14.0, color: C.goldPure, align: 'left', weight: 'bold'
          });
          drawMathBare(ctx, '$r_{c} = 0.5 \\leftrightarrow \\omega_{c} = 0$（样本外中位数分界）', 450, 122, {
            size: 10.8, color: C.ivory, align: 'left'
          });
          drawMathBare(ctx, '$r_{c}=0.25 \\to \\omega_{c}=-1.10$　|　$r_{c}=0.75 \\to \\omega_{c}=+1.10$', 450, 150, {
            size: 10.4, color: C.slate, align: 'left'
          });

          drawHairline(ctx, 42, 742, 188, 'rgba(148,163,184,0.30)');

          // BOTTOM HALF (y = 204..414): Logit Empirical Density & PBO = 0.3571
          var axX0 = 62;
          var axX1 = 718;
          var axMidX = 390;
          var axY = 330;
          var pxPerUnit = (axX1 - axX0) / 8;

          function omegaToX(om) {
            return axMidX + om * pxPerUnit;
          }

          ctx.strokeStyle = 'rgba(248,250,252,0.52)';
          ctx.lineWidth = 1.3;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          ctx.moveTo(axMidX, 224);
          ctx.lineTo(axMidX, axY + 8);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawMathBare(ctx, '中位数分界 $\\omega_{c} = 0$', axMidX, 208, {
            size: 11.2, color: C.ivory, align: 'center', weight: 'bold'
          });

          drawMathBare(ctx, '$\\omega_{c} < 0\\;(r_{c} < 0.5)$：跌破中位数 = 过拟合', 208, 232, {
            size: 10.8, color: C.crimsonBright, align: 'center', weight: 'bold'
          });
          drawMathBare(ctx, '$\\omega_{c} \\ge 0\\;(r_{c} \\ge 0.5)$：稳居前半区 = 稳健', 572, 232, {
            size: 10.8, color: C.emeraldBright, align: 'center', weight: 'bold'
          });

          // Empirical Logit density (mu = 0.531, sigma = 1.45 => P(omega < 0) = 0.3571)
          if (pDistReveal > 0.02) {
            var muL = 0.531;
            var sigL = 1.45;
            var densH = 74 * pDistReveal;

            function logitDensY(om) {
              var z = (om - muL) / sigL;
              return axY - Math.exp(-0.5 * z * z) * densH;
            }

            ctx.beginPath();
            ctx.moveTo(omegaToX(-4), axY);
            for (var xl = -4; xl <= 0.001; xl += 0.1) {
              ctx.lineTo(omegaToX(xl), logitDensY(xl));
            }
            ctx.lineTo(axMidX, axY);
            ctx.closePath();
            ctx.fillStyle = 'rgba(239,83,80,0.32)';
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(axMidX, axY);
            for (var xr = 0; xr <= 4.001; xr += 0.1) {
              ctx.lineTo(omegaToX(xr), logitDensY(xr));
            }
            ctx.lineTo(omegaToX(4), axY);
            ctx.closePath();
            ctx.fillStyle = 'rgba(52,211,153,0.24)';
            ctx.fill();

            ctx.strokeStyle = 'rgba(226,232,240,0.78)';
            ctx.lineWidth = 1.65;
            ctx.beginPath();
            for (var xd = -4; xd <= 4.001; xd += 0.1) {
              var pxD = omegaToX(xd);
              var pyD = logitDensY(xd);
              if (xd === -4) ctx.moveTo(pxD, pyD);
              else ctx.lineTo(pxD, pyD);
            }
            ctx.stroke();
          }

          drawArrow(ctx, axX0, axY, axX1, axY, C.axis, 1.5, 8);

          var ticks = [
            { w: -3, lbl: '$-3$', col: C.slate },
            { w: -1.10, lbl: '$-1.10$', col: C.crimsonBright },
            { w: 0, lbl: '$0$', col: C.ivory },
            { w: 1.10, lbl: '$+1.10$', col: C.emeraldBright },
            { w: 3, lbl: '$+3$', col: C.slate }
          ];
          for (var ti = 0; ti < ticks.length; ti++) {
            var tx = omegaToX(ticks[ti].w);
            ctx.strokeStyle = C.axis;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(tx, axY - 4);
            ctx.lineTo(tx, axY + 4);
            ctx.stroke();
            drawMathBare(ctx, ticks[ti].lbl, tx, axY + 18, {
              size: 10.6, color: ticks[ti].col, align: 'center',
              weight: (Math.abs(ticks[ti].w) === 1.10) ? 'bold' : 'normal'
            });
          }

          drawGlowDot(ctx, omegaToX(-1.0986), axY, 4.4, C.crimson, 0.58);
          drawGlowDot(ctx, omegaToX(1.0986), axY, 4.4, C.emerald, 0.58);

          // Opaque PBO verdict pill drawn AFTER axis/density (y = 374..408)
          if (pPboLock > 0.02) {
            drawPill(ctx, 114, 372, 552, 34, 'rgba(247,183,49,0.62)', 8, pPboLock);
            drawMathBare(
              ctx,
              '$\\mathrm{PBO} = P(\\omega_{c} < 0) = 0.3571 < 0.50$（实证 $12{,}870$ 次切分通过防过拟合检验）',
              390, 389,
              { size: 12.2, color: C.goldPure, align: 'center', weight: 'bold', alpha: pPboLock }
            );
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.680..1.010): Deflated Sharpe Ratio (DSR) Dual Haircuts
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.682, 0.715));
        if (act3In > 0.01 && p >= 0.680) {
          ctx.save();
          ctx.globalAlpha = act3In;

          var pHaircut1 = easeOutCubic(seg(p, 0.720, 0.785));
          var pHaircut2 = easeOutCubic(seg(p, 0.785, 0.850));
          var pPhiSweep = easeOutCubic(seg(p, 0.825, 0.895));
          var pBridge = easeOutCubic(seg(p, 0.915, 0.960));

          // Top Hero DSR Formula (NO \widehat, clean \hat{\mathrm{SR}})
          drawMathBare(
            ctx,
            '$\\mathrm{DSR} = \\Phi\\!\\left(\\frac{(\\hat{\\mathrm{SR}} - \\mathrm{SR}_{0})\\sqrt{T - 1}}{\\sqrt{1 - \\gamma_{3}\\hat{\\mathrm{SR}} + \\frac{\\gamma_{4} - 1}{4}\\hat{\\mathrm{SR}}^{2}}}\\right)$',
            390, 56,
            { size: 15.0, color: C.ivory, align: 'center', weight: 'bold' }
          );

          drawHairline(ctx, 48, 732, 104, 'rgba(148,163,184,0.34)');

          // Middle Left: Two-Step Downward Haircuts Waterfall
          drawMathBare(ctx, '对原始 $\\hat{\\mathrm{SR}}$ 施加双重统计折减', 220, 124, {
            size: 12.0, color: C.cyanBright, align: 'center', weight: 'bold'
          });

          var wfX = 178;
          var wfFullW = 196;
          var barH4 = 22;

          // Row 1: Raw SR
          var r1Y = 156;
          drawMathBare(ctx, '原始估计 $\\hat{\\mathrm{SR}}$', wfX - 12, r1Y + barH4 * 0.5, {
            size: 11.0, color: C.text, align: 'right'
          });
          roundRectPath(ctx, wfX, r1Y, wfFullW, barH4, 4);
          ctx.fillStyle = 'rgba(34,211,238,0.34)';
          ctx.fill();
          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          drawMathBare(ctx, '$\\hat{\\mathrm{SR}}$', wfX + wfFullW * 0.5, r1Y + barH4 * 0.5, {
            size: 10.6, color: C.ivory, align: 'center', weight: 'bold'
          });

          // Row 2: Haircut 1 — Multiple-Testing Benchmark -SR_0(N)
          var r2Y = 208;
          var keepW1 = lerp(wfFullW, 120, pHaircut1);
          var cutW1 = wfFullW - keepW1;

          drawMathBare(ctx, '折减 1：试验次数 $N$', wfX - 12, r2Y + barH4 * 0.5, {
            size: 10.8, color: C.crimsonBright, align: 'right'
          });
          roundRectPath(ctx, wfX, r2Y, keepW1, barH4, 4);
          ctx.fillStyle = 'rgba(34,211,238,0.30)';
          ctx.fill();
          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 1.3;
          ctx.stroke();

          if (cutW1 > 2) {
            roundRectPath(ctx, wfX + keepW1 + 2, r2Y, Math.max(2, cutW1 - 2), barH4, 4);
            ctx.fillStyle = 'rgba(239,83,80,0.30)';
            ctx.fill();
            ctx.strokeStyle = C.crimson;
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [3, 2]);
            ctx.stroke();
            setDashSafe(ctx, []);
          }

          if (pHaircut1 > 0.35) {
            drawMathBare(ctx, '$\\hat{\\mathrm{SR}}-\\mathrm{SR}_{0}$', wfX + keepW1 * 0.5, r2Y + barH4 * 0.5, {
              size: 10.0, color: C.ivory, align: 'center', alpha: pHaircut1
            });
            drawMathBare(ctx, '$-\\mathrm{SR}_{0}(N)$', wfX + keepW1 + cutW1 * 0.5, r2Y - 12, {
              size: 10.0, color: C.crimsonBright, align: 'center', alpha: pHaircut1
            });
          }

          // Row 3: Haircut 2 — Skewness gamma_3 & Kurtosis gamma_4 Variance Inflation
          var r3Y = 262;
          var keepW2 = lerp(keepW1, 86, pHaircut2);
          var cutW2 = keepW1 - keepW2;

          drawMathBare(ctx, '折减 2：偏度 $\\gamma_{3}$ 峰度 $\\gamma_{4}$', wfX - 12, r3Y + barH4 * 0.5, {
            size: 10.6, color: C.amberBright, align: 'right'
          });
          roundRectPath(ctx, wfX, r3Y, keepW2, barH4, 4);
          ctx.fillStyle = 'rgba(52,211,153,0.34)';
          ctx.fill();
          ctx.strokeStyle = C.emerald;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          if (cutW2 > 2) {
            roundRectPath(ctx, wfX + keepW2 + 2, r3Y, Math.max(2, cutW2 - 2), barH4, 4);
            ctx.fillStyle = 'rgba(245,158,11,0.30)';
            ctx.fill();
            ctx.strokeStyle = C.amber;
            ctx.lineWidth = 1.2;
            setDashSafe(ctx, [3, 2]);
            ctx.stroke();
            setDashSafe(ctx, []);
          }

          if (pHaircut2 > 0.35) {
            drawMathBare(ctx, '$z_{\\mathrm{DSR}}$', wfX + keepW2 * 0.5, r3Y + barH4 * 0.5, {
              size: 10.4, color: C.ivory, align: 'center', weight: 'bold', alpha: pHaircut2
            });
            drawMathBare(ctx, '尾部方差膨胀', wfX + keepW2 + cutW2 + 8, r3Y + barH4 * 0.5, {
              size: 10.0, color: C.amberBright, align: 'left', alpha: pHaircut2
            });
          }

          drawMathBare(ctx, '负偏度 $\\gamma_{3}<0$ 与厚尾 $\\gamma_{4}>3$ 放大分母方差', 216, 314, {
            size: 10.6, color: C.slate, align: 'center'
          });

          // Middle Right: Standard Normal CDF Phi(z) -> DSR = 0.6959
          var nX0 = 442;
          var nX1 = 740;
          var nMidX = 591;
          var nBaseY = 256;
          var nPxPerZ = 49;
          var nPeakH = 90;
          var zStar = 0.51265;

          function zToX(zv) {
            return nMidX + zv * nPxPerZ;
          }
          function zToY(zv) {
            return nBaseY - (normPdf(zv) / 0.39894) * nPeakH;
          }

          drawMathBare(ctx, '标准正态分布 $\\Phi(z_{\\mathrm{DSR}})$ 显著性检验', nMidX, 124, {
            size: 12.0, color: C.goldBright, align: 'center', weight: 'bold'
          });

          var zCur = lerp(-2.6, zStar, pPhiSweep);
          if (pPhiSweep > 0.01) {
            ctx.beginPath();
            ctx.moveTo(zToX(-3), nBaseY);
            for (var zs = -3; zs <= zCur; zs += 0.08) {
              ctx.lineTo(zToX(zs), zToY(zs));
            }
            ctx.lineTo(zToX(zCur), zToY(zCur));
            ctx.lineTo(zToX(zCur), nBaseY);
            ctx.closePath();

            var cdfGrad = ctx.createLinearGradient(nX0, nBaseY - nPeakH, zToX(zCur), nBaseY);
            cdfGrad.addColorStop(0, 'rgba(52,211,153,0.34)');
            cdfGrad.addColorStop(1, 'rgba(247,183,49,0.40)');
            ctx.fillStyle = cdfGrad;
            ctx.fill();
          }

          ctx.strokeStyle = 'rgba(226,232,240,0.78)';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          for (var zb = -3; zb <= 3.001; zb += 0.08) {
            var pxB = zToX(zb);
            var pyB = zToY(zb);
            if (zb === -3) ctx.moveTo(pxB, pyB);
            else ctx.lineTo(pxB, pyB);
          }
          ctx.stroke();

          drawArrow(ctx, nX0, nBaseY, nX1, nBaseY, C.axis, 1.3, 7);
          ctx.strokeStyle = 'rgba(148,163,184,0.45)';
          ctx.lineWidth = 1.1;
          setDashSafe(ctx, [4, 3]);
          ctx.beginPath();
          ctx.moveTo(nMidX, nBaseY - nPeakH - 6);
          ctx.lineTo(nMidX, nBaseY);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawMathBare(ctx, '$-2$', zToX(-2), nBaseY + 16, { size: 10.2, color: C.slate, align: 'center' });
          drawMathBare(ctx, '$0$', nMidX, nBaseY + 16, { size: 10.6, color: C.ivory, align: 'center' });
          drawMathBare(ctx, '$+2$', zToX(2), nBaseY + 16, { size: 10.2, color: C.slate, align: 'center' });

          var zStarX = zToX(zCur);
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(zStarX, zToY(zCur));
          ctx.lineTo(zStarX, nBaseY);
          ctx.stroke();
          drawGlowDot(ctx, zStarX, nBaseY, 4.4, C.goldPure, 0.62);

          if (pDsrFlash > 0.005 && pDsrFlash < 0.995 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, zToX(zStar), nBaseY, 40, pDsrFlash, { color: C.gold, sparks: 12 });
          }

          // Opaque DSR readout pill drawn AFTER curve/axis
          var dsrShow = lerp(0.50, 0.6959, easeOutCubic(seg(pPhiSweep, 0.35, 1.0)));
          drawPill(ctx, nMidX - 110, 296, 220, 32, 'rgba(247,183,49,0.72)', 7);
          drawMathBare(ctx, '$\\mathrm{DSR} = ' + dsrShow.toFixed(4) + ' > 0.50$', nMidX, 312, {
            size: 14.2, color: C.goldPure, align: 'center', weight: 'bold'
          });

          // Bottom Bridge Pill (drawn LAST, strictly inside y <= 418, NO \rightarrow)
          if (pBridge > 0.01) {
            drawPill(ctx, 88, 362, 604, 42, 'rgba(247,183,49,0.52)', 18, pBridge);
            drawMathBare(
              ctx,
              '下一步：观察 $16$ 块 $C(16,8)=12{,}870$ 次组合洗牌如何生成经验 Logit 分布 $\\to$',
              390, 383,
              { size: 11.8, color: C.goldPure, align: 'center', weight: 'bold', alpha: pBridge }
            );
          }

          ctx.restore();
        }

        if (pDsrFlash > 0.01 && pDsrFlash < 0.99 && typeof root.drawVignettePulse === 'function') {
          var vigI = Math.sin(pDsrFlash * Math.PI) * 0.40;
          root.drawVignettePulse(ctx, WORLD_W, WORLD_H, vigI, C.gold);
        }

        if (shake && typeof shake.restore === 'function') {
          shake.restore(ctx);
        }

        ctx.restore();
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
