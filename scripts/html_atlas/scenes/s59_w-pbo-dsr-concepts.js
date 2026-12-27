/**
 * Scene 59 (#w-pbo-dsr-concepts): 防过拟合统计量定义：多重检验偏差、CSCV-Logit 与折减夏普 (DSR)
 * Section 5.2 Opening Concept Foundation — 4-Act, 24.0s 3Blue1Brown Quantitative-Statistics Cinema
 * Mounts immediately BEFORE s42_w-cscv-pbo-shuffle.js.
 * Stage: 780x440, zoom = 1.0, dark canvas #060910, ZERO PPT boxes, ZERO top title bar.
 *
 * Act 1 (p = 0.00..0.24): Multiple-Testing Selection Bias
 *   - N = 28 zero-alpha candidate return paths fan out across In-Sample (IS) and Out-of-Sample (OOS).
 *   - The in-sample winner n* = arg max_n SR_n^{IS} surges purely by extreme-value noise, then
 *     reverts sharply downward in OOS; right mini-chart plots E[max_n SR_n] rising with N.
 *
 * Act 2 (p = 0.24..0.48): CSCV Combinatorially Symmetric Partitioning C(S, S/2)
 *   - Return matrix M in R^{T x N} slices horizontally into S = 4 equal contiguous time blocks
 *     (B_1..B_4), cycling through all C(4,2) = 6 symmetric IS (cyan) / OOS (amber) complements,
 *     then scales visually to production S = 16 blocks, C(16,8) = 12,870 partitions.
 *
 * Act 3 (p = 0.48..0.74): OOS Relative Rank r_c -> Logit omega_c & PBO
 *   - For partition c, tracks IS winner n* into its OOS rank percentile r_c in (0, 1) and maps
 *     through omega_c = ln(r_c / (1 - r_c)) onto the real Logit axis centered at r_c = 0.5 <-> omega_c = 0.
 *   - Contrasts red overfit region (omega_c < 0, r_c < 0.5) vs emerald robust region (omega_c >= 0, r_c >= 0.5)
 *     and defines PBO = P(omega_c < 0).
 *
 * Act 4 (p = 0.74..1.00): Deflated Sharpe Ratio (DSR) — Dual Haircut Calibration
 *   - Bailey & Lopez de Prado DSR formula with two visual haircuts on raw hat{SR}:
 *     (1) multiple-testing expected max noise SR_0(N); (2) skewness gamma_3 & kurtosis gamma_4
 *     variance inflation, mapped through Phi(z) to verified benchmark DSR = 0.6959 > 0.50
 *     (drawImpactFlash) + closing bridge pill to s42_w-cscv-pbo-shuffle.js.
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
    pillBg: 'rgba(6,9,16,0.90)',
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
      p0: 0.00, p1: 0.12,
      text: '多重检验偏差：在 $N$ 组零超额收益候选试验中，样本内最大夏普 $n^* = \\arg\\max_n \\text{SR}_n^{\\text{IS}}$ 往往仅凭随机极值冲顶。'
    },
    {
      p0: 0.12, p1: 0.24,
      text: '随着试验次数 $N$ 增大，噪声极值期望 $\\mathbb{E}[\\max_n \\text{SR}_n] \\approx \\sqrt{2\\ln N}$ 单调抬升，样本外表现随之均值回归崩溃。'
    },
    {
      p0: 0.24, p1: 0.36,
      text: 'CSCV 组合对称交叉验证：将收益矩阵 $M \\in \\mathbb{R}^{T \\times N}$ 沿时间轴等分为 $S$ 块，枚举全部 $C(S, S/2)$ 种等长对称划分。'
    },
    {
      p0: 0.36, p1: 0.48,
      text: '微型 $4$ 块对应 $C(4,2)=6$ 种互补切分；正式检验将 $1{,}995$ 日切为 $S=16$ 块，遍历全部 $C(16,8)=12{,}870$ 种样本内外组合。'
    },
    {
      p0: 0.48, p1: 0.61,
      text: '对划分 $c$，查询样本内冠军 $n^*$ 的样本外相对排名 $r_c \\in (0,1)$：跌破中位数（$r_c < 0.5$）则对数几率 $\\omega_c = \\ln\\frac{r_c}{1-r_c} < 0$。'
    },
    {
      p0: 0.61, p1: 0.74,
      text: 'Logit 变换以 $r_c = 0.5 \\leftrightarrow \\omega_c = 0$ 划分过拟合红区与稳健绿区；汇总全部切分得过拟合概率 $\\text{PBO} = P(\\omega_c < 0)$，越低越稳健。'
    },
    {
      p0: 0.74, p1: 0.87,
      text: '折减夏普比率 $\\text{DSR}$ 对原始 $\\hat{\\text{SR}}$ 施加双重统计校正：扣除 $N$ 次试错噪声基准 $\\text{SR}_0$，并按偏度 $\\gamma_3$ 与峰度 $\\gamma_4$ 校正抽样方差。'
    },
    {
      p0: 0.87, p1: 1.01,
      text: '经标准正态分布 $\\Phi(\\cdot)$ 映射，本项目合规池验证得 $\\text{DSR} = 0.6959 > 0.50$；下一幕将演练 $4$ 块与 $16$ 块全样本 CSCV-PBO 洗牌实测。'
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
      ctx.setLineDash(arr);
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 4, w * 0.5, h * 0.5);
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

  function drawMathBare(ctx, expr, x, y, opts) {
    var o = opts || {};
    var sz = o.size || 12.2;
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
      var padX = o.padX !== undefined ? o.padX : 5;
      var padY = o.padY !== undefined ? o.padY : 3;
      var bx = align === 'left'
        ? x - padX
        : (align === 'right' ? x - wEst - padX : x - wEst * 0.5 - padX);
      var by = baseline === 'top'
        ? y - padY
        : (baseline === 'bottom' ? y - hEst - padY : y - hEst * 0.5 - padY);
      ctx.fillStyle = o.backdropColor || C.pillBg;
      roundRectPath(ctx, bx, by, wEst + padX * 2, hEst + padY * 2, 5);
      ctx.fill();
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

  // Standard normal PDF & inverse-CDF (Acklam rational approximation) for exact extreme-value curve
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

  // Bailey & Lopez de Prado expected maximum of N standard normal trials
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
        // Pure zero-drift Brownian increments, lightly bounded to remain visually balanced
        var step = randn() * 0.145 - cur * 0.015;
        cur += step;
        cur = Math.max(-1.65, Math.min(1.62, cur));
        pts.push(cur);
      }
      paths.push(pts);
    }

    // Pin trial 7 as the exact extreme-value in-sample noise winner n* that collapses OOS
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

  // ---------------------------------------------------------------------------
  // Act 2 CSCV C(4,2) = 6 Symmetric Partitions & 4x4 Matrix Return Intensities
  // ---------------------------------------------------------------------------
  var CSCV_4_PARTITIONS = [
    { c: 1, is: [0, 1], oos: [2, 3], tag: '$(B_1,B_2) \\mid (B_3,B_4)$' },
    { c: 2, is: [0, 2], oos: [1, 3], tag: '$(B_1,B_3) \\mid (B_2,B_4)$' },
    { c: 3, is: [0, 3], oos: [1, 2], tag: '$(B_1,B_4) \\mid (B_2,B_3)$' },
    { c: 4, is: [1, 2], oos: [0, 3], tag: '$(B_2,B_3) \\mid (B_1,B_4)$' },
    { c: 5, is: [1, 3], oos: [0, 2], tag: '$(B_2,B_4) \\mid (B_1,B_3)$' },
    { c: 6, is: [2, 3], oos: [0, 1], tag: '$(B_3,B_4) \\mid (B_1,B_2)$' }
  ];

  var MATRIX_CELLS = [
    [ 0.62,  1.24,  0.35, -0.40],
    [ 0.58, -0.32,  0.48,  0.22],
    [ 0.74,  1.18,  0.28, -0.18],
    [ 0.52, -0.28,  0.44,  0.31]
  ];

  // 16-block symmetric sample split (8 IS = 1, 8 OOS = 0)
  var PROD_16_SPLIT = [1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 0];

  // ---------------------------------------------------------------------------
  // Act 3 Candidate Rank Showcase (5 strategies: IS winner collapses vs holds)
  // ---------------------------------------------------------------------------
  var ACT3_IS_BARS = [
    { id: '$n^*$', label: '$n^*$', sr: 1.42, isWinner: true },
    { id: '$n_2$', label: '$n_2$', sr: 0.96, isWinner: false },
    { id: '$n_3$', label: '$n_3$', sr: 0.72, isWinner: false },
    { id: '$n_4$', label: '$n_4$', sr: 0.51, isWinner: false },
    { id: '$n_5$', label: '$n_5$', sr: 0.28, isWinner: false }
  ];

  var ACT3_OOS_OVERFIT = [
    { label: '$n_2$', sr: 0.88, isWinner: false },
    { label: '$n_3$', sr: 0.64, isWinner: false },
    { label: '$n_4$', sr: 0.45, isWinner: false },
    { label: '$n^*$', sr: -0.24, isWinner: true },
    { label: '$n_5$', sr: -0.38, isWinner: false }
  ];

  var ACT3_OOS_ROBUST = [
    { label: '$n^*$', sr: 0.92, isWinner: true },
    { label: '$n_2$', sr: 0.74, isWinner: false },
    { label: '$n_3$', sr: 0.52, isWinner: false },
    { label: '$n_4$', sr: 0.34, isWinner: false },
    { label: '$n_5$', sr: 0.12, isWinner: false }
  ];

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
      title: '防过拟合统计量定义：多重检验偏差、CSCV-Logit 与折减夏普 (DSR)',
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

        // Uniform 780x440 full-bleed world fit (zoom = 1.0)
        var sc = Math.min(w / WORLD_W, h / WORLD_H);
        var ox = (w - WORLD_W * sc) * 0.5;
        var oy = (h - WORLD_H * sc) * 0.5;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(sc, sc);

        // Subtle radial ambient depth
        var bgGrad = ctx.createRadialGradient(390, 210, 45, 390, 210, 460);
        bgGrad.addColorStop(0, 'rgba(30,41,59,0.20)');
        bgGrad.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);

        // Impact flash timing for Act 4 DSR = 0.6959 lock (p = 0.885..0.930)
        var pDsrFlash = seg(p, 0.885, 0.930);
        var shake = null;
        if (pDsrFlash > 0.001 && pDsrFlash < 0.68 && typeof root.applyImpactShake === 'function') {
          var imp = Math.sin(clamp01(pDsrFlash / 0.68) * Math.PI) * 0.52;
          shake = root.applyImpactShake(ctx, imp, t, { maxAmp: 2.8, freq: 42 });
        }

        // =====================================================================
        // ACT 1 (p = 0.00..0.24): Multiple-Testing Selection Bias
        // =====================================================================
        var act1In = easeOutCubic(seg(p, 0.00, 0.025));
        var act1Out = 1 - easeInOutCubic(seg(p, 0.222, 0.240));
        var act1A = act1In * act1Out;

        if (act1A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act1A;

          var cX0 = 58;
          var cSplitX = 296;
          var cX1 = 478;
          var cY0 = 52;
          var cY1 = 360;
          var cZeroY = 224;

          // Subtle IS / OOS zone washes
          ctx.fillStyle = 'rgba(34,211,238,0.035)';
          ctx.fillRect(cX0, cY0, cSplitX - cX0, cY1 - cY0);
          ctx.fillStyle = 'rgba(245,158,11,0.035)';
          ctx.fillRect(cSplitX, cY0, cX1 - cSplitX, cY1 - cY0);

          // Subtle horizontal gridlines
          ctx.strokeStyle = C.grid;
          ctx.lineWidth = 1;
          for (var gy = 92; gy <= 356; gy += 44) {
            ctx.beginPath();
            ctx.moveTo(cX0, gy);
            ctx.lineTo(cX1, gy);
            ctx.stroke();
          }

          // Zero baseline & axes
          ctx.strokeStyle = 'rgba(148,163,184,0.34)';
          ctx.lineWidth = 1.1;
          setDashSafe(ctx, [4, 4]);
          ctx.beginPath();
          ctx.moveTo(cX0, cZeroY);
          ctx.lineTo(cX1, cZeroY);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Y-axis & X-axis lines
          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cX0, cY0);
          ctx.lineTo(cX0, cY1);
          ctx.lineTo(cX1, cY1);
          ctx.stroke();

          // Vertical IS/OOS split line
          ctx.strokeStyle = 'rgba(245,158,11,0.58)';
          ctx.lineWidth = 1.3;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          ctx.moveTo(cSplitX, cY0);
          ctx.lineTo(cSplitX, cY1);
          ctx.stroke();
          setDashSafe(ctx, []);

          // Zone headers
          drawMathBare(ctx, '样本内 (IS)', (cX0 + cSplitX) * 0.5, 34, {
            size: 11.8, color: C.cyanBright, align: 'center', weight: 'bold'
          });
          drawMathBare(ctx, '样本外 (OOS)', (cSplitX + cX1) * 0.5, 34, {
            size: 11.8, color: C.amberBright, align: 'center', weight: 'bold'
          });
          drawMathBare(ctx, '$R_t$', cX0 - 12, cY0 + 8, {
            size: 11.4, color: C.slate, align: 'right'
          });
          drawMathBare(ctx, '$0$', cX0 - 12, cZeroY, {
            size: 11.0, color: C.slate, align: 'right'
          });
          drawMathBare(ctx, '切分点', cSplitX, cY1 + 18, {
            size: 10.6, color: C.amberBright, align: 'center'
          });
          drawMathBare(ctx, '时间 $t$', cX1, cY1 + 18, {
            size: 10.8, color: C.slate, align: 'right'
          });

          // Animate IS draw (p = 0.01..0.095) then OOS reveal (p = 0.130..0.200)
          var pIsDraw = easeOutCubic(seg(p, 0.010, 0.095));
          var pOosDraw = easeOutCubic(seg(p, 0.130, 0.200));
          var pWinLock = easeOutCubic(seg(p, 0.088, 0.125));

          var maxStepToDraw = Math.floor(pIsDraw * IS_STEPS + pOosDraw * OOS_STEPS);
          var yScale = 72; // 1.0 unit -> 72px

          function stepToX(s) {
            if (s <= IS_STEPS) {
              return cX0 + (s / IS_STEPS) * (cSplitX - cX0);
            }
            return cSplitX + ((s - IS_STEPS) / OOS_STEPS) * (cX1 - cSplitX);
          }

          function valToY(v) {
            return cZeroY - v * yScale;
          }

          // Background N-1 zero-alpha candidate curves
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

          // Highlighted in-sample winner n* (IS in bright cyan/gold, OOS collapsing in crimson)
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

          // Winner peak node & annotation
          if (pWinLock > 0.05) {
            var peakX = stepToX(IS_STEPS);
            var peakY = valToY(wPts[IS_STEPS]);
            drawGlowDot(ctx, peakX, peakY, 4.2, C.goldPure, 0.55 * pWinLock);
            drawMathBare(ctx, '$n^* = \\arg\\max_n \\text{SR}_n^{\\text{IS}}$', 184, 72, {
              size: 11.8, color: C.goldPure, align: 'center', weight: 'bold',
              alpha: pWinLock, softBackdrop: true
            });
            drawMathBare(ctx, '$\\text{SR}_{n^*}^{\\text{IS}} = +2.14$', 184, 98, {
              size: 11.0, color: C.goldBright, align: 'center', alpha: pWinLock
            });
          }

          // OOS collapse node & annotation
          if (pOosDraw > 0.55) {
            var oosFade = easeOutCubic(seg(pOosDraw, 0.55, 1.0));
            var endX = stepToX(maxStepToDraw);
            var endY = valToY(wPts[maxStepToDraw]);
            drawGlowDot(ctx, endX, endY, 4.4, C.crimson, 0.6 * oosFade);
            drawMathBare(ctx, '$\\text{SR}_{n^*}^{\\text{OOS}} = -0.48$', 388, 336, {
              size: 11.6, color: C.crimsonBright, align: 'center', weight: 'bold',
              alpha: oosFade, softBackdrop: true
            });
          }

          // Right Analytical Column: Extreme-Value Bias E[max SR_n] vs N
          var rx1 = 514;
          drawMathBare(ctx, '多重检验选择偏差', rx1, 46, {
            size: 13.4, color: C.ivory, align: 'left', weight: 'bold'
          });
          drawMathBare(ctx, '零收益假设：$\\mu_n = 0\\;(n=1,\\ldots,N)$', rx1, 74, {
            size: 11.2, color: C.slate, align: 'left'
          });
          drawHairline(ctx, rx1, 756, 94, 'rgba(148,163,184,0.38)');

          // Mini chart: E[max_n SR_n] vs N in [1, 100]
          var mX0 = 524;
          var mX1 = 746;
          var mY0 = 132;
          var mY1 = 248;

          drawMathBare(ctx, '$\\mathbb{E}[\\max_n \\text{SR}_n]$', mX0, 114, {
            size: 11.4, color: C.goldBright, align: 'left'
          });

          ctx.strokeStyle = C.axis;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(mX0, mY0);
          ctx.lineTo(mX0, mY1);
          ctx.lineTo(mX1, mY1);
          ctx.stroke();

          // Plot exact extreme-value scaling curve up to current animated N
          var pCurve = easeOutCubic(seg(p, 0.085, 0.205));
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
            drawMathBare(ctx, '$N=' + nInt + '\\;\\rightarrow\\;+' + srVal.toFixed(2) + '$', 636, 224, {
              size: 11.0, color: C.goldPure, align: 'center', softBackdrop: true
            });
          }

          drawMathBare(ctx, '$N=1$', mX0 + 4, mY1 + 16, {
            size: 10.4, color: C.slate, align: 'left'
          });
          drawMathBare(ctx, '试验次数 $N=100$', mX1, mY1 + 16, {
            size: 10.4, color: C.slate, align: 'right'
          });

          drawHairline(ctx, rx1, 756, 284, 'rgba(247,183,49,0.40)');

          drawMathBare(ctx, '$\\mathbb{E}[\\max_n \\text{SR}_n] \\approx \\sqrt{2\\ln N}$', rx1, 312, {
            size: 13.0, color: C.goldPure, align: 'left', weight: 'bold'
          });
          drawMathBare(ctx, '试验次数 $N$ 越多，样本内极值虚高越强', rx1, 344, {
            size: 11.2, color: C.text, align: 'left'
          });
          drawMathBare(ctx, '原始 $\\text{SR}_{\\max}$ 存在显著向上选择偏差', rx1, 372, {
            size: 11.2, color: C.crimsonBright, align: 'left'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 2 (p = 0.24..0.48): CSCV Combinatorially Symmetric Partitioning
        // =====================================================================
        var act2In = easeOutCubic(seg(p, 0.242, 0.268));
        var act2Out = 1 - easeInOutCubic(seg(p, 0.462, 0.480));
        var act2A = act2In * act2Out;

        if (act2A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act2A;

          var pSlice = easeOutCubic(seg(p, 0.262, 0.305));
          var pCycle = seg(p, 0.305, 0.445);
          var activeIdx = Math.min(5, Math.floor(pCycle * 6));
          var activePart = CSCV_4_PARTITIONS[activeIdx];
          var pProd = easeOutCubic(seg(p, 0.405, 0.448));

          // Left Panel: Return Matrix M in R^{T x N} sliced into S = 4 blocks
          var matX = 82;
          var matW = 248;
          var colW = matW / 4;
          var baseY = 92;
          var blkH = 54;
          var blkGap = lerp(2, 14, pSlice);

          drawMathBare(ctx, '收益矩阵 $M \\in \\mathbb{R}^{T \\times N}$', matX + matW * 0.5, 40, {
            size: 13.2, color: C.ivory, align: 'center', weight: 'bold'
          });

          var colLabels = ['$n=1$', '$n=2$', '$\\cdots$', '$n=N$'];
          for (var cl = 0; cl < 4; cl++) {
            drawMathBare(ctx, colLabels[cl], matX + (cl + 0.5) * colW, 70, {
              size: 10.8, color: C.slate, align: 'center'
            });
          }

          for (var b = 0; b < 4; b++) {
            var by = baseY + b * (blkH + blkGap);
            var isBlockIS = activePart.is.indexOf(b) !== -1;
            var assignOn = pCycle > 0.01;
            var borderCol = !assignOn
              ? 'rgba(148,163,184,0.45)'
              : (isBlockIS ? C.cyan : C.amber);
            var washCol = !assignOn
              ? 'rgba(148,163,184,0.08)'
              : (isBlockIS ? 'rgba(34,211,238,0.16)' : 'rgba(245,158,11,0.16)');

            // Block outer frame
            roundRectPath(ctx, matX, by, matW, blkH, 6);
            ctx.fillStyle = washCol;
            ctx.fill();
            ctx.strokeStyle = borderCol;
            ctx.lineWidth = assignOn ? 1.8 : 1.2;
            ctx.stroke();

            // Internal 4 strategy cells showing block return magnitudes
            for (var j2 = 0; j2 < 4; j2++) {
              var cx0 = matX + j2 * colW + 5;
              var cy0 = by + 9;
              var cw = colW - 10;
              var ch = blkH - 18;
              var val = MATRIX_CELLS[b][j2];
              var mag = clamp01(Math.abs(val) / 1.35);
              ctx.fillStyle = val >= 0
                ? 'rgba(52,211,153,' + (0.14 + 0.28 * mag).toFixed(2) + ')'
                : 'rgba(239,83,80,' + (0.14 + 0.28 * mag).toFixed(2) + ')';
              roundRectPath(ctx, cx0, cy0, cw, ch, 3);
              ctx.fill();

              // Subtle internal time-series sparkline hint inside each cell
              ctx.strokeStyle = val >= 0 ? 'rgba(110,231,183,0.55)' : 'rgba(252,165,165,0.55)';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(cx0 + 4, cy0 + ch * (val >= 0 ? 0.72 : 0.30));
              ctx.lineTo(cx0 + cw * 0.45, cy0 + ch * (val >= 0 ? 0.48 : 0.56));
              ctx.lineTo(cx0 + cw - 4, cy0 + ch * (val >= 0 ? 0.24 : 0.78));
              ctx.stroke();
            }

            // Left block label B_1..B_4
            drawMathBare(ctx, '$B_' + (b + 1) + '$', 58, by + blkH * 0.5, {
              size: 12.0, color: assignOn ? borderCol : C.text, align: 'center', weight: 'bold'
            });

            // Right IS / OOS role badge
            if (assignOn) {
              drawMathBare(ctx, isBlockIS ? 'IS' : 'OOS', matX + matW + 14, by + blkH * 0.5, {
                size: 11.4, color: borderCol, align: 'left', weight: 'bold'
              });
            }
          }

          // Laser slicing highlight between blocks during split transition
          if (pSlice > 0.05 && pSlice < 0.95) {
            var laserA = Math.sin(pSlice * Math.PI) * 0.85;
            ctx.save();
            ctx.strokeStyle = 'rgba(103,232,249,' + laserA.toFixed(2) + ')';
            ctx.lineWidth = 1.6;
            setDashSafe(ctx, [6, 4]);
            for (var ls = 1; ls <= 3; ls++) {
              var ly = baseY + ls * blkH + (ls - 0.5) * blkGap;
              ctx.beginPath();
              ctx.moveTo(matX - 10, ly);
              ctx.lineTo(matX + matW + 10, ly);
              ctx.stroke();
            }
            setDashSafe(ctx, []);
            ctx.restore();
          }

          drawMathBare(ctx, '时间轴 $T = 1{,}995$ 日 $\\rightarrow$ 等分为 $S$ 个连续块', matX + matW * 0.5, 384, {
            size: 11.0, color: C.slate, align: 'center'
          });

          // Right Panel: All C(4,2) = 6 Symmetric Partitions + S = 16 Production Scale
          var rx2 = 406;
          drawMathBare(ctx, '组合对称划分 $C(S, S/2)$', rx2, 40, {
            size: 13.2, color: C.goldPure, align: 'left', weight: 'bold'
          });
          drawMathBare(ctx, '微型演示 $S=4 \\Rightarrow C(4,2)=6$ 种互补切分', rx2, 68, {
            size: 11.4, color: C.cyanBright, align: 'left'
          });

          var rowStartY = 104;
          var rowStep = 28;
          var miniX = 454;
          var miniW = 34;
          var miniH = 18;
          var miniGap = 6;

          for (var pi = 0; pi < CSCV_4_PARTITIONS.length; pi++) {
            var part = CSCV_4_PARTITIONS[pi];
            var ry = rowStartY + pi * rowStep;
            var isCur = (pi === activeIdx) && (pCycle > 0.01);

            if (isCur) {
              ctx.fillStyle = 'rgba(247,183,49,0.11)';
              roundRectPath(ctx, rx2 - 6, ry - 12, 354, 24, 5);
              ctx.fill();
              ctx.fillStyle = C.gold;
              ctx.fillRect(rx2 - 6, ry - 10, 3, 20);
            }

            drawMathBare(ctx, '$c=' + part.c + '$', rx2 + 2, ry, {
              size: 11.0, color: isCur ? C.goldPure : C.slate, align: 'left',
              weight: isCur ? 'bold' : 'normal'
            });

            for (var mb = 0; mb < 4; mb++) {
              var mx = miniX + mb * (miniW + miniGap);
              var mIS = part.is.indexOf(mb) !== -1;
              roundRectPath(ctx, mx, ry - miniH * 0.5, miniW, miniH, 3);
              ctx.fillStyle = mIS
                ? (isCur ? 'rgba(34,211,238,0.44)' : 'rgba(34,211,238,0.22)')
                : (isCur ? 'rgba(245,158,11,0.44)' : 'rgba(245,158,11,0.22)');
              ctx.fill();
              ctx.strokeStyle = mIS ? C.cyan : C.amber;
              ctx.lineWidth = isCur ? 1.4 : 0.9;
              ctx.stroke();

              drawMathBare(ctx, mIS ? 'IS' : 'OOS', mx + miniW * 0.5, ry, {
                size: 8.8, color: C.ivory, align: 'center', weight: isCur ? 'bold' : 'normal'
              });
            }

            drawMathBare(ctx, part.tag, 622, ry, {
              size: 10.6, color: isCur ? C.ivory : C.slate, align: 'left'
            });
          }

          drawHairline(ctx, rx2, 754, 278, 'rgba(247,183,49,0.42)');

          // Production Scale S = 16 micro-strip
          if (pProd > 0.02) {
            ctx.save();
            ctx.globalAlpha = act2A * pProd;

            var stripX = rx2;
            var stripY = 296;
            var stripW = 344;
            var cellW16 = stripW / 16;

            for (var k16 = 0; k16 < 16; k16++) {
              var sx16 = stripX + k16 * cellW16;
              var isIS16 = PROD_16_SPLIT[k16] === 1;
              roundRectPath(ctx, sx16 + 1, stripY, cellW16 - 2, 20, 2);
              ctx.fillStyle = isIS16 ? 'rgba(34,211,238,0.36)' : 'rgba(245,158,11,0.36)';
              ctx.fill();
              ctx.strokeStyle = isIS16 ? C.cyan : C.amber;
              ctx.lineWidth = 0.9;
              ctx.stroke();
            }

            drawMathBare(ctx, '正式实证：$S = 16 \\Rightarrow C(16,8) = 12{,}870$ 种切分', rx2, 344, {
              size: 12.2, color: C.goldPure, align: 'left', weight: 'bold'
            });
            drawMathBare(ctx, '等长互补（$8$ 块 IS + $8$ 块 OOS）：消除单向时间偏差', rx2, 374, {
              size: 11.2, color: C.text, align: 'left'
            });
            ctx.restore();
          }

          ctx.restore();
        }

        // =====================================================================
        // ACT 3 (p = 0.48..0.74): OOS Rank r_c -> Logit omega_c & PBO
        // =====================================================================
        var act3In = easeOutCubic(seg(p, 0.482, 0.508));
        var act3Out = 1 - easeInOutCubic(seg(p, 0.722, 0.740));
        var act3A = act3In * act3Out;

        if (act3A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act3A;

          // Sub-beat 3a (0.49..0.605): Overfit case (r_c = 0.25 -> omega_c = -1.10)
          // Sub-beat 3b (0.605..0.74): Robust case (r_c = 0.75 -> omega_c = +1.10) + full density
          var pOverfitIn = easeOutCubic(seg(p, 0.505, 0.560));
          var pSwitchRobust = easeInOutCubic(seg(p, 0.602, 0.638));
          var pDistReveal = easeOutCubic(seg(p, 0.648, 0.705));

          var showRobust = pSwitchRobust >= 0.5;
          var oosBars = showRobust ? ACT3_OOS_ROBUST : ACT3_OOS_OVERFIT;

          // Top Left: IS Ranking (x = 54..240, y = 34..172)
          drawMathBare(ctx, '划分 $c$：样本内 IS 排名', 148, 36, {
            size: 11.8, color: C.cyanBright, align: 'center', weight: 'bold'
          });

          var barBaseY = 62;
          var barPitch = 23;
          var isBarX = 82;
          var isBarMaxW = 148;

          for (var ib = 0; ib < ACT3_IS_BARS.length; ib++) {
            var item = ACT3_IS_BARS[ib];
            var by3 = barBaseY + ib * barPitch;
            var bw = (item.sr / 1.55) * isBarMaxW;
            var isW = item.isWinner;

            drawMathBare(ctx, item.label, 68, by3 + 7, {
              size: 11.0, color: isW ? C.goldPure : C.slate, align: 'right',
              weight: isW ? 'bold' : 'normal'
            });

            roundRectPath(ctx, isBarX, by3, bw, 14, 3);
            ctx.fillStyle = isW ? 'rgba(247,183,49,0.42)' : 'rgba(56,189,248,0.22)';
            ctx.fill();
            ctx.strokeStyle = isW ? C.gold : 'rgba(56,189,248,0.50)';
            ctx.lineWidth = isW ? 1.6 : 1.0;
            ctx.stroke();

            if (isW) {
              drawMathBare(ctx, '#1', isBarX + bw + 8, by3 + 7, {
                size: 10.6, color: C.goldPure, align: 'left', weight: 'bold'
              });
            }
          }

          // Center Transfer Arrow (IS winner -> OOS lookup)
          drawArrow(ctx, 256, 108, 326, 108, showRobust ? C.emerald : C.crimson, 2.2, 8,
            showRobust ? 'rgba(52,211,153,0.45)' : 'rgba(239,83,80,0.45)');
          drawMathBare(ctx, '查 OOS 秩', 291, 90, {
            size: 10.6, color: C.text, align: 'center'
          });

          // Top Middle: OOS Ranking (x = 344..544, y = 34..172)
          drawMathBare(ctx, '样本外 OOS 相对排序', 442, 36, {
            size: 11.8, color: C.amberBright, align: 'center', weight: 'bold'
          });

          var oosBarX = 378;
          var oosZeroX = 422;
          var oosWinY = barBaseY;
          for (var ob = 0; ob < oosBars.length; ob++) {
            var oItem = oosBars[ob];
            var oby = barBaseY + ob * barPitch;
            var obW = (oItem.sr / 1.05) * 98;
            var oIsW = oItem.isWinner;
            if (oIsW) oosWinY = oby + 7;

            var winColor = showRobust ? C.emerald : C.crimson;
            var winFill = showRobust ? 'rgba(52,211,153,0.40)' : 'rgba(239,83,80,0.42)';

            drawMathBare(ctx, oItem.label, 366, oby + 7, {
              size: 11.0, color: oIsW ? winColor : C.slate, align: 'right',
              weight: oIsW ? 'bold' : 'normal'
            });

            if (obW >= 0) {
              roundRectPath(ctx, oosZeroX, oby, Math.max(8, obW), 14, 3);
            } else {
              roundRectPath(ctx, oosZeroX + obW, oby, Math.max(8, -obW), 14, 3);
            }
            ctx.fillStyle = oIsW ? winFill : 'rgba(148,163,184,0.22)';
            ctx.fill();
            ctx.strokeStyle = oIsW ? winColor : 'rgba(148,163,184,0.45)';
            ctx.lineWidth = oIsW ? 1.6 : 1.0;
            ctx.stroke();

            if (oIsW) {
              drawMathBare(ctx, showRobust ? '$r_c=0.75$' : '$r_c=0.25$', 532, oby + 7, {
                size: 10.8, color: winColor, align: 'left', weight: 'bold'
              });
            }
          }

          // Subtle OOS zero hairline
          ctx.strokeStyle = 'rgba(148,163,184,0.35)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(oosZeroX, barBaseY - 4);
          ctx.lineTo(oosZeroX, barBaseY + 5 * barPitch - 6);
          ctx.stroke();

          // Top Right: Exact Logit Formula Anchor (x = 598..756)
          drawMathBare(ctx, 'Logit 对数几率映射', 600, 44, {
            size: 12.2, color: C.ivory, align: 'left', weight: 'bold'
          });
          drawMathBare(ctx, '$\\omega_c = \\ln\\frac{r_c}{1 - r_c}$', 600, 88, {
            size: 15.0, color: C.goldPure, align: 'left', weight: 'bold'
          });
          drawMathBare(ctx, '$r_c = 0.5 \\leftrightarrow \\omega_c = 0$', 600, 134, {
            size: 11.6, color: C.cyanBright, align: 'left'
          });
          drawMathBare(ctx, '$r_c \\in (0,1) \\rightarrow \\omega_c \\in (-\\infty,+\\infty)$', 600, 162, {
            size: 10.4, color: C.slate, align: 'left'
          });

          // Bottom Half: Crisp Logit Real Axis & Empirical Density (y = 202..392)
          var axX0 = 66;
          var axX1 = 714;
          var axMidX = 390; // omega = 0
          var axY = 318;
          var pxPerUnit = (axX1 - axX0) / 8; // omega in [-4, +4]

          function omegaToX(om) {
            return axMidX + om * pxPerUnit;
          }

          // Vertical median boundary at omega_c = 0
          ctx.strokeStyle = 'rgba(248,250,252,0.52)';
          ctx.lineWidth = 1.3;
          setDashSafe(ctx, [5, 4]);
          ctx.beginPath();
          ctx.moveTo(axMidX, 218);
          ctx.lineTo(axMidX, axY + 8);
          ctx.stroke();
          setDashSafe(ctx, []);

          drawMathBare(ctx, '中位数分界 $\\omega_c = 0$', axMidX, 202, {
            size: 11.4, color: C.ivory, align: 'center', weight: 'bold'
          });

          // Region captions cleanly above density curve
          drawMathBare(ctx, '$\\omega_c < 0\\;(r_c < 0.5)$：样本外跌破中位数 = 过拟合', 224, 228, {
            size: 11.0, color: C.crimsonBright, align: 'center', weight: 'bold'
          });
          drawMathBare(ctx, '$\\omega_c \\ge 0\\;(r_c \\ge 0.5)$：样本外稳居前半 = 稳健', 556, 228, {
            size: 11.0, color: C.emeraldBright, align: 'center', weight: 'bold'
          });

          // Empirical Logit density curve (mu = 0.53, sigma = 1.45 -> P(omega < 0) = 0.3571)
          if (pDistReveal > 0.02) {
            var muL = 0.531;
            var sigL = 1.45;
            var densH = 66 * pDistReveal;

            function logitDensY(om) {
              var z = (om - muL) / sigL;
              return axY - Math.exp(-0.5 * z * z) * densH;
            }

            // Left red shaded overfit area (omega < 0)
            ctx.beginPath();
            ctx.moveTo(omegaToX(-4), axY);
            for (var xl = -4; xl <= 0.001; xl += 0.1) {
              ctx.lineTo(omegaToX(xl), logitDensY(xl));
            }
            ctx.lineTo(axMidX, axY);
            ctx.closePath();
            ctx.fillStyle = 'rgba(239,83,80,0.30)';
            ctx.fill();

            // Right emerald shaded robust area (omega >= 0)
            ctx.beginPath();
            ctx.moveTo(axMidX, axY);
            for (var xr = 0; xr <= 4.001; xr += 0.1) {
              ctx.lineTo(omegaToX(xr), logitDensY(xr));
            }
            ctx.lineTo(omegaToX(4), axY);
            ctx.closePath();
            ctx.fillStyle = 'rgba(52,211,153,0.24)';
            ctx.fill();

            // Density outline
            ctx.strokeStyle = 'rgba(226,232,240,0.72)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (var xd = -4; xd <= 4.001; xd += 0.1) {
              var pxD = omegaToX(xd);
              var pyD = logitDensY(xd);
              if (xd === -4) ctx.moveTo(pxD, pyD);
              else ctx.lineTo(pxD, pyD);
            }
            ctx.stroke();
          }

          // Main horizontal Logit axis
          drawArrow(ctx, axX0, axY, axX1, axY, C.axis, 1.5, 8);

          // Axis ticks (well spaced: -3, -1.10, 0, +1.10, +3)
          var ticks = [
            { w: -3, lbl: '$-3$', col: C.slate },
            { w: 0, lbl: '$0$', col: C.ivory },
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
            drawMathBare(ctx, ticks[ti].lbl, tx, axY + 20, {
              size: 10.8, color: ticks[ti].col, align: 'center'
            });
          }

          // Projected points on Logit axis
          if (pOverfitIn > 0.05) {
            var negX = omegaToX(-1.0986);
            drawGlowDot(ctx, negX, axY, 4.8, C.crimson, 0.65 * pOverfitIn);
            drawMathBare(ctx, '$-1.10$', negX, axY + 20, {
              size: 11.2, color: C.crimsonBright, align: 'center', weight: 'bold', alpha: pOverfitIn
            });
          }

          if (pSwitchRobust > 0.45) {
            var robA = easeOutCubic(seg(pSwitchRobust, 0.45, 1.0));
            var posX = omegaToX(1.0986);
            drawGlowDot(ctx, posX, axY, 4.8, C.emerald, 0.65 * robA);
            drawMathBare(ctx, '$+1.10$', posX, axY + 20, {
              size: 11.2, color: C.emeraldBright, align: 'center', weight: 'bold', alpha: robA
            });
          }

          // Bottom Hero PBO Definition
          drawMathBare(ctx, '$\\text{PBO} = P(\\omega_c < 0)$　（过拟合概率，越低越稳健；实证门限 $< 0.50$）', 390, 378, {
            size: 13.0, color: C.goldPure, align: 'center', weight: 'bold'
          });

          ctx.restore();
        }

        // =====================================================================
        // ACT 4 (p = 0.74..1.00): Deflated Sharpe Ratio (DSR) Dual Haircuts
        // =====================================================================
        var act4In = easeOutCubic(seg(p, 0.742, 0.770));
        var act4A = act4In;

        if (act4A > 0.01) {
          ctx.save();
          ctx.globalAlpha = act4A;

          var pHaircut1 = easeOutCubic(seg(p, 0.778, 0.822));
          var pHaircut2 = easeOutCubic(seg(p, 0.822, 0.868));
          var pPhiSweep = easeOutCubic(seg(p, 0.848, 0.892));
          var pBridge = easeOutCubic(seg(p, 0.922, 0.960));

          // Top Hero Bailey & Lopez de Prado DSR Formula (centered at x = 390, y = 56)
          drawMathBare(
            ctx,
            '$\\text{DSR} = \\Phi\\!\\left(\\frac{(\\hat{\\text{SR}} - \\text{SR}_0)\\sqrt{T - 1}}{\\sqrt{1 - \\gamma_3\\hat{\\text{SR}} + \\frac{\\gamma_4 - 1}{4}\\hat{\\text{SR}}^2}}\\right)$',
            390, 56,
            { size: 15.2, color: C.ivory, align: 'center', weight: 'bold' }
          );

          drawHairline(ctx, 48, 732, 106, 'rgba(148,163,184,0.34)');

          // Middle Left: Two-Step Downward Haircuts Waterfall (x = 46..396, y = 122..328)
          drawMathBare(ctx, '对原始 $\\hat{\\text{SR}}$ 施加双重统计折减', 220, 126, {
            size: 12.2, color: C.cyanBright, align: 'center', weight: 'bold'
          });

          var wfX = 178;
          var wfFullW = 196;
          var barH4 = 20;

          // Row 1: Raw SR
          var r1Y = 160;
          drawMathBare(ctx, '原始估计 $\\hat{\\text{SR}}$', wfX - 12, r1Y + barH4 * 0.5, {
            size: 11.2, color: C.text, align: 'right'
          });
          roundRectPath(ctx, wfX, r1Y, wfFullW, barH4, 4);
          ctx.fillStyle = 'rgba(34,211,238,0.34)';
          ctx.fill();
          ctx.strokeStyle = C.cyan;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          drawMathBare(ctx, '$\\hat{\\text{SR}}$', wfX + wfFullW * 0.5, r1Y + barH4 * 0.5, {
            size: 10.6, color: C.ivory, align: 'center', weight: 'bold'
          });

          // Row 2: Haircut 1 — Multiple-Testing Benchmark -SR_0(N)
          var r2Y = 212;
          var keepW1 = lerp(wfFullW, 122, pHaircut1);
          var cutW1 = wfFullW - keepW1;

          drawMathBare(ctx, '折减 1：试验次数 $N$', wfX - 12, r2Y + barH4 * 0.5, {
            size: 11.0, color: C.crimsonBright, align: 'right'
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
            drawMathBare(ctx, '$\\hat{\\text{SR}}-\\text{SR}_0$', wfX + keepW1 * 0.5, r2Y + barH4 * 0.5, {
              size: 10.2, color: C.ivory, align: 'center', alpha: pHaircut1
            });
            drawMathBare(ctx, '$-\\text{SR}_0(N)$', wfX + keepW1 + cutW1 * 0.5, r2Y - 12, {
              size: 10.2, color: C.crimsonBright, align: 'center', alpha: pHaircut1
            });
          }

          // Row 3: Haircut 2 — Skewness gamma_3 & Kurtosis gamma_4 Variance Inflation
          var r3Y = 266;
          var keepW2 = lerp(keepW1, 86, pHaircut2);
          var cutW2 = keepW1 - keepW2;

          drawMathBare(ctx, '折减 2：偏度 $\\gamma_3$ 峰度 $\\gamma_4$', wfX - 12, r3Y + barH4 * 0.5, {
            size: 10.8, color: C.amberBright, align: 'right'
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
            drawMathBare(ctx, '$z_{\\text{DSR}}$', wfX + keepW2 * 0.5, r3Y + barH4 * 0.5, {
              size: 10.4, color: C.ivory, align: 'center', weight: 'bold', alpha: pHaircut2
            });
            drawMathBare(ctx, '尾部方差膨胀', wfX + keepW2 + cutW2 + 8, r3Y + barH4 * 0.5, {
              size: 10.2, color: C.amberBright, align: 'left', alpha: pHaircut2
            });
          }

          drawMathBare(ctx, '负偏度 $\\gamma_3<0$ 与厚尾 $\\gamma_4>3$ 放大分母方差', 216, 314, {
            size: 10.8, color: C.slate, align: 'center'
          });

          // Middle Right: Standard Normal CDF Phi(z) -> DSR = 0.6959 (x = 434..746, y = 122..328)
          var nX0 = 440;
          var nX1 = 740;
          var nMidX = 590; // z = 0
          var nBaseY = 258;
          var nPxPerZ = 50; // z in [-3, +3]
          var nPeakH = 92;
          var zStar = 0.51265; // Phi(0.51265) = 0.6959 exact

          function zToX(zv) {
            return nMidX + zv * nPxPerZ;
          }
          function zToY(zv) {
            return nBaseY - (normPdf(zv) / 0.39894) * nPeakH;
          }

          drawMathBare(ctx, '标准正态分布 $\\Phi(z_{\\text{DSR}})$ 显著性检验', nMidX, 126, {
            size: 12.2, color: C.goldBright, align: 'center', weight: 'bold'
          });

          // Filled cumulative area under phi(z) from -3 up to animated zCur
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

          // Bell curve outline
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

          // Baseline axis & z = 0 threshold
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

          // z* marker line + glowing climax readout DSR = 0.6959
          var zStarX = zToX(zCur);
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(zStarX, zToY(zCur));
          ctx.lineTo(zStarX, nBaseY);
          ctx.stroke();
          drawGlowDot(ctx, zStarX, nBaseY, 4.4, C.goldPure, 0.62);

          if (pDsrFlash > 0.005 && pDsrFlash < 0.995 && typeof root.drawImpactFlash === 'function') {
            root.drawImpactFlash(ctx, zToX(zStar), nBaseY, 42, pDsrFlash, { color: C.gold, sparks: 12 });
          }

          var dsrShow = lerp(0.50, 0.6959, easeOutCubic(seg(pPhiSweep, 0.35, 1.0)));
          var dsrHalo = ctx.createRadialGradient(nMidX, 310, 8, nMidX, 310, 125);
          dsrHalo.addColorStop(0, 'rgba(247,183,49,0.20)');
          dsrHalo.addColorStop(1, 'rgba(6,9,16,0)');
          ctx.fillStyle = dsrHalo;
          ctx.fillRect(nMidX - 130, 286, 260, 48);

          drawMathBare(ctx, '$\\text{DSR} = ' + dsrShow.toFixed(4) + ' > 0.50$', nMidX, 310, {
            size: 15.2, color: C.goldPure, align: 'center', weight: 'bold', softBackdrop: true
          });

          // Bottom Bridge Pill to s42_w-cscv-pbo-shuffle.js
          if (pBridge > 0.01) {
            ctx.save();
            ctx.globalAlpha = act4A * pBridge;
            var pillX = 96;
            var pillY = 352;
            var pillW = 588;
            var pillH = 50;

            roundRectPath(ctx, pillX, pillY, pillW, pillH, 24);
            ctx.fillStyle = 'rgba(247,183,49,0.09)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(247,183,49,0.38)';
            ctx.lineWidth = 1.25;
            ctx.stroke();

            drawMathBare(
              ctx,
              '下一步：观察 $4$ 块 $C(4,2)=6$ 与 $16$ 块全样本 CSCV-PBO 实测 $\\rightarrow$ 见下一幕',
              pillX + pillW * 0.5, pillY + pillH * 0.5,
              { size: 12.2, color: C.goldPure, align: 'center', weight: 'bold' }
            );
            ctx.restore();
          }

          ctx.restore();
        }

        // Subtle golden vignette pulse on Act 4 DSR benchmark lock
        if (pDsrFlash > 0.01 && pDsrFlash < 0.99 && typeof root.drawVignettePulse === 'function') {
          var vigI = Math.sin(pDsrFlash * Math.PI) * 0.45;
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
